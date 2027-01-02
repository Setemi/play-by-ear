/* One line at a time: the pitch of a voice or a bass that stands alone, and the notes it makes.
   Pure functions on a mono Float32Array at 22050 Hz; no browser needed.
   pitch()  probabilistic YIN (Mauch and Dixon 2014): several guesses for every moment, and the smoothest path through them.
   notes()  turns that path into notes, so that vibrato and slides do not become extra notes. */
(function(root){
const SR=22050,HOP=512,FPS=SR/HOP,Q=3;// Q = steps in a semitone
function plan(N){const c=new Float64Array(N/2),s=new Float64Array(N/2),rev=new Uint32Array(N);for(let i=0;i<N/2;i++){c[i]=Math.cos(2*Math.PI*i/N);s[i]=-Math.sin(2*Math.PI*i/N)}let b=Math.log2(N);for(let i=0;i<N;i++){let r=0;for(let k=0;k<b;k++)if(i>>k&1)r|=1<<(b-1-k);rev[i]=r}
 return (re,im)=>{for(let i=0;i<N;i++){const j=rev[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let len=2;len<=N;len<<=1){const h=len>>1,st=N/len;for(let i=0;i<N;i+=len)for(let j=0,k=0;j<h;j++,k+=st){const a=i+j,d=a+h,tr=re[d]*c[k]-im[d]*s[k],ti=re[d]*s[k]+im[d]*c[k];re[d]=re[a]-tr;im[d]=im[a]-ti;re[a]+=tr;im[a]+=ti}}}}
/* The chance that the YIN threshold is above v, for thresholds spread as Beta(2,18). */
const above=v=>v>=1?0:Math.pow(1-v,18)*(1+18*v);
const midi=hz=>69+12*Math.log2(hz/440);
function rmsOf(x,n,w=1024){const out=new Float32Array(n);for(let f=0;f<n;f++){const a=Math.max(0,f*HOP-w),b=Math.min(x.length,f*HOP+w);let s=0;for(let i=a;i<b;i++)s+=x[i]*x[i];out[f]=Math.sqrt(s/(2*w))}return out}
/* x = the line, ref = the whole recording (to tell a real note from what leaked through). Gives {m: pitch for every frame or 0, rms}. */
function pitch(x,{lo,hi,win,ref,gate=.06,voicing=.5}){
 const W=win,N=2*W*2,half=W,fftN=plan(N),n=Math.floor(x.length/HOP)+1,tmin=Math.floor(SR/440/Math.pow(2,(hi-69)/12)),tmax=Math.min(half-2,Math.ceil(SR/440/Math.pow(2,(lo-69)/12)));
 const P=(hi-lo)*Q+1,re=new Float64Array(N),im=new Float64Array(N),d=new Float64Array(tmax+2),cm=new Float64Array(tmax+2);
 const rms=rmsOf(x,n),all=ref?rmsOf(ref,n):rms;let tot=0;for(const v of all)tot+=v*v;const floor=gate*Math.sqrt(tot/n);
 const obs=[];
 for(let f=0;f<n;f++){const o=f*HOP-W;const e=new Float32Array(P+1);obs.push(e);
  if(rms[f]<floor){e[P]=1;continue}
  // correlation of the first half with the whole window: re = window, im = first half
  const at=i=>{const j=o+i;return j>=0&&j<x.length?x[j]:0};
  for(let i=0;i<N;i++){re[i]=i<2*W?at(i):0;im[i]=i<W?at(i):0}
  fftN(re,im);
  // cross spectrum of two real signals packed in one transform
  const cr=new Float64Array(N),ci=new Float64Array(N);for(let k=0;k<N;k++){const j=(N-k)%N,ar=(re[k]+re[j])/2,ai=(im[k]-im[j])/2,br=(im[k]+im[j])/2,bi=(re[j]-re[k])/2;cr[k]=ar*br+ai*bi;ci[k]=-(ai*br-ar*bi)}
  fftN(cr,ci);// forward transform of the conjugate gives the real inverse
  let e0=0,et=0;for(let i=0;i<W;i++){const v=at(i);e0+=v*v}et=e0;let sum=0;cm[0]=1;
  for(let t=1;t<=tmax+1;t++){const a=at(t-1),b=at(t+W-1);et+=b*b-a*a;d[t]=Math.max(0,e0+et-2*cr[t]/N);sum+=d[t];cm[t]=sum>0?d[t]*t/sum:1}
  let left=1,got=0,best=1,bt=0;const c=[];for(let t=Math.max(2,tmin);t<=tmax;t++){if(cm[t]<cm[t-1]&&cm[t]<=cm[t+1]){const den=cm[t-1]-2*cm[t]+cm[t+1],s=den?Math.max(-.5,Math.min(.5,.5*(cm[t-1]-cm[t+1])/den)):0;c.push([t+s,cm[t]]);if(cm[t]<best){best=cm[t];bt=t+s}}}
  // each threshold belongs mostly to the first dip below it; a little goes to later and deeper dips
  let run=1;for(const [t,v] of c){const p=above(v);if(p<=0)continue;const k=Math.round((midi(SR/t)-lo)*Q);if(k<0||k>=P)continue;const fresh=Math.max(0,p-got),w=.85*fresh+.15*p/ (c.length||1);got=Math.max(got,p);e[k]+=w}
  if(bt&&got<.01){const k=Math.round((midi(SR/bt)-lo)*Q);if(k>=0&&k<P)e[k]+=.01}
  let s=0;for(let k=0;k<P;k++)s+=e[k];if(s>1)for(let k=0;k<P;k++)e[k]/=s;e[P]=1-Math.min(1,s)}
 // smoothest path; states 0..P-1 sounding, P..2P-1 silent at a remembered pitch
 const R=Math.round(5*Q),jump=new Float32Array(R+1);{let s=0;for(let i=-R;i<=R;i++)s+=R+1-Math.abs(i);for(let i=0;i<=R;i++)jump[i]=Math.log((R+1-i)/s)}
 const stay=Math.log(.99),sw=Math.log(.01),back=new Int16Array(n*2*P);let dv=new Float32Array(2*P).fill(-Math.log(2*P)),nv=new Float32Array(2*P);
 for(let f=0;f<n;f++){const e=obs[f],lu=Math.log(e[P]/P*2*(1-voicing)+1e-12);let mx=-Infinity;
  for(let k=0;k<P;k++){let bv=-Infinity,bi=k,bu=-Infinity,bj=k;if(f){const a=Math.max(0,k-R),b=Math.min(P-1,k+R);for(let j=a;j<=b;j++){const t=jump[j<k?k-j:j-k],v=dv[j]+t,u=dv[j+P]+t;if(v>bv){bv=v;bi=j}if(u>bu){bu=u;bj=j}}}else{bv=dv[k];bu=dv[k+P]}
   // spread each guess to its neighbours, because a guess falls between steps
   const em=e[k]+.5*((k?e[k-1]:0)+(k<P-1?e[k+1]:0)),lv=Math.log(em*2*voicing+1e-7);
   if(bv+stay>=bu+sw){nv[k]=bv+stay+lv;back[f*2*P+k]=bi}else{nv[k]=bu+sw+lv;back[f*2*P+k]=bj+P}
   if(bu+stay>=bv+sw){nv[k+P]=bu+stay+lu;back[f*2*P+k+P]=bj+P}else{nv[k+P]=bv+sw+lu;back[f*2*P+k+P]=bi}
   if(nv[k]>mx)mx=nv[k];if(nv[k+P]>mx)mx=nv[k+P]}
  for(let k=0;k<2*P;k++)nv[k]-=mx;[dv,nv]=[nv,dv]}
 let s=0;for(let k=1;k<2*P;k++)if(dv[k]>dv[s])s=k;const m=new Float32Array(n);for(let f=n-1;f>=0;f--){m[f]=s<P?lo+s/Q:0;s=back[f*2*P+s]}
 return {m,rms,all}}
/* How far the recording sits from A = 440, in semitones, from -.5 to .5. */
function tuning(m){let c=0,s=0;for(const v of m)if(v>0){const a=2*Math.PI*v;c+=Math.cos(a);s+=Math.sin(a)}return Math.atan2(s,c)/(2*Math.PI)}
/* From a path of pitches to notes. A change of note must be worth its cost, so vibrato, slides and single wrong frames stay inside a note.
   The same note played again is cut where the sound dips and comes back. */
function notes(x,tr,{tune=0,change=3,min=.07,again=5,gap=3}={}){
 const {m,rms}=tr,n=m.length,out=[];let f=0;
 while(f<n){if(!m[f]){f++;continue}let g=f;while(g<n&&(m[g]||m.slice(g,g+gap).some(v=>v)))g++;// one stretch of sound, bridging very short holes
  const a=f,b=g;f=g;const vals=[];for(let i=a;i<b;i++)if(m[i])vals.push(m[i]-tune);let lo=Infinity,hi=-Infinity;for(const v of vals){lo=Math.min(lo,v);hi=Math.max(hi,v)}lo=Math.floor(lo)-1;const P=Math.ceil(hi)+1-lo+1;
  let D=new Float64Array(P),B=[];for(let i=a;i<b;i++){let bj=0;for(let k=1;k<P;k++)if(D[k]<D[bj])bj=k;const bk=new Int16Array(P),N=new Float64Array(P);for(let k=0;k<P;k++){const c=i>a&&D[bj]+change<D[k]?(bk[k]=bj,D[bj]+change):(bk[k]=k,D[k]);const e=m[i]?Math.abs(m[i]-tune-lo-k):.5;N[k]=c+Math.min(2,e*e*2)}B.push(bk);D=N}
  let k=0;for(let j=1;j<P;j++)if(D[j]<D[k])k=j;const path=new Array(b-a);for(let i=b-a-1;i>=0;i--){path[i]=k+lo;k=B[i][k]}
  let st=0;for(let i=1;i<=path.length;i++)if(i===path.length||path[i]!==path[st]){out.push({m:path[st],a:a+st,b:a+i});st=i}}
 // cut repeated notes, with a finer look at the loudness (every 128 samples)
 const H=128,w=256,cut=[];for(const o of out){const s0=Math.max(0,Math.round((o.a*HOP-HOP/2)/H)),s1=Math.round(Math.min(x.length,o.b*HOP-HOP/2)/H),E=[];for(let i=s0;i<s1;i++){let s=0;for(let j=i*H-w;j<i*H+w;j++){const v=x[j]||0;s+=v*v}E.push(10*Math.log10(s/(2*w)+1e-9))}
  let last=0,low=Infinity,lowAt=0;const marks=[];for(let i=1;i<E.length;i++){let mn=Infinity,at=i;for(let j=Math.max(last,i-10);j<i;j++)if(E[j]<mn){mn=E[j];at=j}
   if(E[i]-mn>again&&i-last>16&&at-last>6){let pk=i;while(pk+1<E.length&&E[pk+1]>E[pk])pk++;marks.push(at);last=pk;i=pk}}
  let from=s0;for(const k of [...marks.map(q=>q+s0),s1]){cut.push({m:o.m,t:from*H/SR,d:(k-from)*H/SR});from=k}}
 const top=Math.max(1e-9,...rms);return cut.filter(o=>o.d>=min).map(o=>{const a=Math.floor(o.t*FPS),b=Math.max(a+1,Math.ceil((o.t+o.d)*FPS));let s=0;for(let i=a;i<b&&i<n;i++)s=Math.max(s,rms[i]);return {...o,a:Math.min(1,.25+.75*Math.sqrt(s/top))}})}
/* The tune and the bass of a piece without a singer, out of all the notes heard at once.
   Each note is worth its length and loudness, less when a stronger note sounds on the outer side of it, and a line pays for leaps and for holes.
   The best line from start to end is kept. dir = 1 looks for the top line, -1 for the bass. */
function outer(all,dir,{from=0,to=128,leap=.045,cover=.75}={}){
 const N=all.filter(n=>n.m>=from&&n.m<=to).sort((a,b)=>a.t-b.t);if(!N.length)return [];
 const w=N.map(n=>{let c=0;for(const o of N){if(o.t>n.t+n.d)break;if(o===n||(o.m-n.m)*dir<=0||o.a<.55*n.a)continue;c+=Math.max(0,Math.min(n.t+n.d,o.t+o.d)-Math.max(n.t,o.t))}return n.a*Math.sqrt(Math.min(n.d,1.5))*(1-cover*Math.min(1,c/n.d))});
 const S=[],B=[];let end=0;for(let i=0;i<N.length;i++){let bs=0,bi=-1;for(let j=i-1;j>=0&&N[i].t-N[j].t<8;j--){const gap=N[i].t-N[j].t;if(gap<.05)continue;const over=Math.max(0,N[j].t+N[j].d-N[i].t)/N[j].d;const v=S[j]-leap*Math.max(0,Math.abs(N[i].m-N[j].m)-4)-.25*over*w[j];if(v>bs){bs=v;bi=j}}S.push(w[i]+bs);B.push(bi);if(S[i]>S[end])end=i}
 const L=[];for(let i=end;i>=0;i=B[i])L.push(N[i]);L.reverse();return L.map((n,i)=>({...n,d:L[i+1]?Math.min(n.d,L[i+1].t-n.t):n.d}))}
const meet=(a,b)=>Math.max(0,Math.min(a.t+a.d,b.t+b.d)-Math.max(a.t,b.t));
const share=(x,y)=>{let a=0,b=0;for(let i=0;i<x.length;i++){a+=x[i]*x[i];b+=y[i]*y[i]}return b?Math.sqrt(a/b):0};
const heard=r=>{let c=0;for(const v of r.m)if(v)c++;return c/r.m.length};
/* The parts of a recording as notes. parts = {voice,bass,rest,mix} from split.js; poly(x) = every note in a sound (Basic Pitch).
   Each note: m pitch, t start, d length, a loudness, h hand, p part: 't' the tune, 'b' the bass, 'm' everything between them.
   A singer is there when the voice is loud enough for long enough; a piano or a string section leaves almost nothing in the voice. */
/* lead(x, notes) = the tune when nobody sings (melody.js), or null. It fills the song between the sung lines, and all of a song without a singer. */
const inGaps=(add,own,near=.12)=>{const L=[...own].sort((a,b)=>a.t-b.t),busy=[];for(const n of L){const p=busy[busy.length-1];if(p&&n.t-p[1]<1)p[1]=Math.max(p[1],n.t+n.d);else busy.push([n.t,n.t+n.d])}
 const free=add.filter(n=>!busy.some(([a,b])=>n.t<b+near&&n.t+Math.min(n.d,.3)>a-near)).sort((a,b)=>a.t-b.t).map(n=>{const nx=busy.find(b=>b[0]>n.t);return nx&&n.t+n.d>nx[0]?{...n,d:nx[0]-n.t}:n}),out=[];
 // a tune is more than a stray note: keep only what goes on for a while
 let run=[];const end=()=>{const len=run.length?run[run.length-1].t+run[run.length-1].d-run[0].t:0;if(run.length>=3&&len>1||len>2.5)out.push(...run);run=[]};for(const n of free){if(run.length&&n.t-run[run.length-1].t-run[run.length-1].d>1.5)end();run.push(n)}end();return out};
/* The top line of a band. Notes struck together are a chord behind the tune, so they count for little. (On a piano alone the tune is often struck with its chord.) */
const behind=all=>outer(all.map(n=>{let c=0;for(const o of all)if(o!==n&&Math.abs(o.t-n.t)<.035)c++;return {...n,a:n.a*(c>1?.35:1),a0:n.a}}),1,{from:55,cover:.5,leap:.1}).map(n=>({...n,a:n.a0}));
const COVER=.25;
const spread=L=>L.reduce((s,n)=>s+n.d,0);
async function parts({voice,bass,rest,mix},poly,lead=null){
 const rv=pitch(voice,{lo:40,hi:84,win:512,ref:mix,gate:.08,voicing:.7}),rb=pitch(bass,{lo:23,hi:64,win:1024,ref:mix,gate:.1,voicing:.7});
 const sung=heard(rv)>=.1&&share(voice,mix)>=.17,low=notes(bass,rb,{tune:tuning(rb.m)});let tune,base,all;
 if(sung){tune=slides(notes(voice,rv,{tune:tuning(rv.m)}));const own=heard(rb)>=.2;const x=new Float32Array(rest.length);for(let i=0;i<x.length;i++)x[i]=rest[i]+(own?0:bass[i]);all=await poly(x);{const L=lead&&await lead(mix,all)||behind(all);tune=[...tune,...inGaps(L,tune).map(n=>({...n,i:1}))].sort((a,b)=>a.t-b.t)}base=own?low:outer(all,-1,{to:59,leap:.03,cover:1})}
 else{all=await poly(mix);base=outer(all,-1,{to:59,leap:.03,cover:1});
  // a bass player repeats what the lowest line of the whole already says; a pianist's left hand does not survive being taken out
  let dur=0,hit=0;for(const n of base){dur+=n.d;for(const o of low)if(o.m===n.m)hit+=meet(n,o)}const band=dur&&hit/dur>=.6;if(band)base=low;
  const len=mix.length/SR,L=lead?await lead(mix,all):null;tune=L&&spread(L)>.05*len?inGaps(L,[]):[];
  // where the tune finder is not sure, the piano part keeps to the base chord: that is better than a wrong tune
  if(!band&&spread(tune)<COVER*len)tune=outer(all,1,{from:55});else if(!L)tune=behind(all);
  tune=tune.filter(n=>!base.some(o=>o.m===n.m&&Math.abs(o.t-n.t)<.06))}
 // a low voice is written an octave higher, where the right hand plays it, as in printed songs
 const ms=tune.filter(n=>!n.i).map(n=>n.m).sort((a,b)=>a-b),up=sung&&ms.length&&ms[ms.length>>1]<60?12:0;
 const same=(n,L)=>L.some(o=>(o.m===n.m||Math.abs(o.t-n.t)<.07&&[12,19,24].includes(n.m-o.m)&&n.a<.5)&&meet(n,o)>.4*n.d);
 const mid=all.filter(n=>!same(n,tune)&&!same(n,base));
 return {sung,up,notes:[...tune.map(n=>({...n,m:n.m+(n.i?0:up),h:'R',p:'t',...(up&&!n.i?{u:1}:{})})),...base.map(n=>({...n,h:'L',p:'b'})),...mid.map(n=>({...n,h:n.m<60?'L':'R',p:'m'}))].sort((a,b)=>a.t-b.t)}}
/* A singer slides into a note and off it. A short note one key away, joined to a longer one, is that slide, not a note of the tune. */
function slides(L){const out=[];for(const n of L){const p=out[out.length-1],near=p&&n.t-(p.t+p.d)<.03&&Math.abs(n.m-p.m)===1;
  if(near&&p.d<.12&&n.d>1.3*p.d)out[out.length-1]={...n,t:p.t,d:n.t+n.d-p.t,a:Math.max(n.a,p.a)};else if(near&&n.d<.12&&p.d>1.3*n.d)p.d=n.t+n.d-p.t;else out.push({...n})}return out}
/* The same parts for a piano alone, out of all its notes: the top line is the tune and the lowest line is the bass. */
function pianoParts(all){const t=new Set(outer(all.map((n,i)=>({...n,i})),1,{from:55}).map(n=>n.i)),b=new Set(outer(all.map((n,i)=>({...n,i})),-1,{to:59,leap:.03,cover:1}).map(n=>n.i));
 return all.map((n,i)=>t.has(i)&&!(b.has(i)&&n.m<60)?{...n,h:'R',p:'t'}:b.has(i)?{...n,h:'L',p:'b'}:{...n,h:n.m<60?'L':'R',p:'m'})}
const api={parts,pianoParts,slides,outer,plan,pitch,notes,tuning,FPS,HOP};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TRACK=api;
})(typeof window!=='undefined'?window:globalThis);
