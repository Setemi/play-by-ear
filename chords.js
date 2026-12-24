/* Chords from the sound itself.
   Reads the harmonic colour of the recording beat by beat (a chromagram), tracks the beat from the
   onset energy, and chooses one chord per beat with a smoothing pass, so that a chord holds until the
   music really changes. Pure functions on a mono Float32Array at 22050 Hz; no browser needed. */
(function(root){
const SR=22050;
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let len=2;len<=n;len<<=1){const ang=-2*Math.PI/len,wr=Math.cos(ang),wi=Math.sin(ang);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const a=i+j,b=a+len/2,tr=re[b]*cr-im[b]*ci,ti=re[b]*ci+im[b]*cr;re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
function stft(x,N,hop){const win=new Float32Array(N);for(let i=0;i<N;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/N);const frames=Math.max(1,Math.floor((x.length-N)/hop)+1),half=N/2,out=[];const re=new Float64Array(N),im=new Float64Array(N);
 for(let f=0;f<frames;f++){const o=f*hop;for(let i=0;i<N;i++){re[i]=(x[o+i]||0)*win[i];im[i]=0}fft(re,im);const mag=new Float32Array(half);for(let k=0;k<half;k++)mag[k]=Math.hypot(re[k],im[k]);out.push(mag)}return out}
/* Onset envelope from spectral flux at ~21.5 frames a second. */
function onsets(x){const N=2048,hop=1024,S=stft(x,N,hop),fps=SR/hop,env=new Float32Array(S.length);let prev=null;for(let f=0;f<S.length;f++){const m=S[f];let s=0;if(prev)for(let k=2;k<m.length/4;k++){const d=Math.log1p(m[k]*20)-Math.log1p(prev[k]*20);if(d>0)s+=d}env[f]=s;prev=m}
 // remove the local mean so steady tones do not count
 const out=new Float32Array(env.length);for(let i=0;i<env.length;i++){let s=0,c=0;for(let j=Math.max(0,i-8);j<=Math.min(env.length-1,i+8);j++){s+=env[j];c++}out[i]=Math.max(0,env[i]-s/c)}let sd=0;for(const v of out)sd+=v*v;sd=Math.sqrt(sd/out.length)||1;for(let i=0;i<out.length;i++)out[i]/=sd;return {env:out,fps}}
/* Tempo by autocorrelation with a gentle preference for 70-150, then beats by dynamic programming (Ellis). */
function beats(x,forceBpm){const {env,fps}=onsets(x);const N=env.length;
 const track=bpm=>{const period=60*fps/bpm,alpha=100,score=new Float32Array(N),back=new Int32Array(N).fill(-1),w0=Math.round(period/2),w1=Math.round(period*2);for(let i=0;i<N;i++){let best=0,bi=-1;for(let p=i-w1;p<=i-w0;p++){if(p<0)continue;const v=score[p]-alpha*Math.pow(Math.log((i-p)/period),2);if(v>best){best=v;bi=p}}score[i]=env[i]+best;back[i]=bi}let end=0;for(let i=Math.max(0,N-Math.round(period*1.5));i<N;i++)if(score[i]>score[end])end=i;const bt=[];for(let i=end;i>=0;i=back[i]){bt.push(i);if(back[i]<0)break}bt.reverse();return bt};
 let cands=[];if(forceBpm)cands=[{bpm:forceBpm}];else{const ac=lag=>{let s=0;for(let i=lag;i<N;i++)s+=env[i]*env[i-lag];return s};const lo=Math.round(fps*60/220),hi=Math.round(fps*60/40),R=[];for(let l=lo;l<=3*hi+1;l++)R[l]=ac(l);
  for(let l=lo+1;l<hi;l++)if(R[l]>=R[l-1]&&R[l]>=R[l+1]){const ym=R[l-1],y0=R[l],yp=R[l+1],den=ym-2*y0+yp,frac=den?Math.max(-.5,Math.min(.5,.5*(ym-yp)/den)):0,lag=l+frac,bpm=60*fps/lag,comb=R[l]+.5*(R[2*l]||0)+.33*(R[3*l]||0);cands.push({bpm,w:comb*Math.exp(-((Math.log(bpm/110)/.6)**2))})}
  cands.sort((a,b)=>b.w-a.w);cands=cands.slice(0,4);if(!cands.length)cands=[{bpm:100}]}
 // the beat level: among the candidates between 70 and 150, the one whose beats land on the most onset energy
 let best=null;for(const c of cands){const bt=track(c.bpm);if(bt.length<2)continue;const sal=bt.reduce((s,i)=>s+env[i],0)/bt.length,inRange=c.bpm>=70&&c.bpm<=150;const sc=sal*(inRange?1:.6);if(!best||sc>best.sc)best={sc,bt,bpm:c.bpm}}
 const bt=best.bt;const times=bt.map(i=>i/fps);const per=times.length>1?(times[times.length-1]-times[0])/(times.length-1):60/best.bpm;while(times[0]-per>0)times.unshift(times[0]-per);while(times[times.length-1]+per<x.length/SR)times.push(times[times.length-1]+per);
 return {bpm:60/per,beat:per,times}}
/* Chromagram at ~10.8 frames a second: 12 pitch classes for the chords, 12 for the bass. */
function chroma(x){const N=8192,hop=2048,S=stft(x,N,hop),fps=SR/hop,C=[],B=[];const binHz=SR/N;
 for(const m of S){const semi=new Float32Array(120);for(let k=Math.ceil(50/binHz);k<Math.floor(2200/binHz);k++){const v=m[k];if(v<=0)continue;const mi=Math.round(69+12*Math.log2(k*binHz/440));if(mi<24||mi>=108)continue;semi[mi]+=v}
  // take away the overtones of lower notes, so that a bass note does not vote for its own fifth and third
  const s2=Float32Array.from(semi);for(let n=24;n<108;n++){const e=semi[n];if(e<=0)continue;for(const [d,a] of [[12,.5],[19,.3],[24,.2],[28,.1]])if(n+d<108)s2[n+d]=Math.max(0,s2[n+d]-a*e)}
  const c=new Float32Array(12),b=new Float32Array(12);for(let n=24;n<108;n++){const w=n<84?1:.5;c[n%12]+=s2[n]*w;if(n<=52)b[n%12]+=semi[n]}C.push(c);B.push(b)}return {C,B,fps}}
/* Average the frames inside each beat. */
function beatSync(frames,fps,times){return times.map((t,i)=>{const t1=times[i+1]??t+(t-(times[i-1]??t-.5));const a=Math.floor(t*fps),b=Math.max(a+1,Math.floor(t1*fps));const out=new Float32Array(12);let c=0;for(let f=a;f<b&&f<frames.length;f++){for(let k=0;k<12;k++)out[k]+=frames[f][k];c++}if(c)for(let k=0;k<12;k++)out[k]/=c;return out})}
const TEMPL=[];for(let r=0;r<12;r++){const M=new Float32Array(12),m=new Float32Array(12);M[r]=1;M[(r+4)%12]=.9;M[(r+7)%12]=.8;m[r]=1;m[(r+3)%12]=.9;m[(r+7)%12]=.8;TEMPL.push({r,minor:false,v:M},{r,minor:true,v:m})}
const cos=(a,b)=>{let s=0,na=0,nb=0;for(let i=0;i<12;i++){s+=a[i]*b[i];na+=a[i]*a[i];nb+=b[i]*b[i]}return na&&nb?s/Math.sqrt(na*nb):0};
const MAJP=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MINP=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
function key(sumChroma){const corr=(a,b)=>{const ma=a.reduce((s,x)=>s+x,0)/12,mb=b.reduce((s,x)=>s+x,0)/12;let num=0,da=0,db=0;for(let i=0;i<12;i++){num+=(a[i]-ma)*(b[i]-mb);da+=(a[i]-ma)**2;db+=(b[i]-mb)**2}return num/Math.sqrt(da*db||1)};const all=[];for(let k=0;k<12;k++){const rot=p=>p.map((_,i)=>p[(i-k+12)%12]);all.push({s:corr(sumChroma,rot(MAJP)),tonic:k,minor:false},{s:corr(sumChroma,rot(MINP)),tonic:k,minor:true})}all.sort((a,b)=>b.s-a.s);const best={...all[0]};best.home=best.minor?(best.tonic+3)%12:best.tonic;best.second={...all[1]};best.second.home=best.second.minor?(best.second.tonic+3)%12:best.second.tonic;return best}
/* One chord per beat: emission = template fit plus a bass bonus; a change costs, so chords hold. */
function viterbi(BC,BB,keyInfo,changeCost=.18){const n=BC.length,S=TEMPL.length,em=[];for(let i=0;i<n;i++){const row=new Float32Array(S);const bass=BB[i];let bmax=0,bpc=-1;for(let k=0;k<12;k++)if(bass[k]>bmax){bmax=bass[k];bpc=k}
  for(let s=0;s<S;s++){const T=TEMPL[s];let e=cos(BC[i],T.v);if(bpc>=0){if(bpc===T.r)e+=.12;else if(bpc===(T.r+7)%12||bpc===(T.r+(T.minor?3:4))%12)e+=.04}
   if(keyInfo){const iv=(T.r-keyInfo.home+12)%12,dia=T.minor?[2,4,9].includes(iv):[0,5,7].includes(iv)||(keyInfo.minor&&iv===4);if(dia)e+=.06}row[s]=e*8}em.push(row)}
 const D=[],P=[];D[0]=em[0];P[0]=null;for(let i=1;i<n;i++){const d=new Float32Array(S),p=new Int16Array(S);let bestPrev=-Infinity,bi=0;for(let s=0;s<S;s++)if(D[i-1][s]>bestPrev){bestPrev=D[i-1][s];bi=s}
  for(let s=0;s<S;s++){const stay=D[i-1][s],move=bestPrev-changeCost*8;if(stay>=move){d[s]=stay+em[i][s];p[s]=s}else{d[s]=move+em[i][s];p[s]=bi}}D.push(d);P.push(p)}
 let s=0;for(let k=0;k<S;k++)if(D[n-1][k]>D[n-1][s])s=k;const path=new Array(n);for(let i=n-1;i>=0;i--){path[i]=s;if(i>0)s=P[i][s]}return path.map(i=>TEMPL[i])}
/* The whole analysis. */
function analyse(x,opt={}){const bt=beats(x,opt.bpm);const {C,B,fps}=chroma(x);const BC=beatSync(C,fps,bt.times),BB=beatSync(B,fps,bt.times);
 const sum=new Float32Array(12);BC.forEach(c=>{for(let k=0;k<12;k++)sum[k]+=c[k]});let K=key(Array.from(sum));if(opt.key){K={...K,tonic:opt.key.tonic,minor:opt.key.minor,home:opt.key.minor?(opt.key.tonic+3)%12:opt.key.tonic,forced:true}}
 let seq=viterbi(BC,BB,K);
 // a second key estimate from the chords themselves, which is steadier than raw chroma
 const hist=new Array(12).fill(0);seq.forEach(c=>{hist[c.r]+=1;hist[(c.r+(c.minor?3:4))%12]+=.5;hist[(c.r+7)%12]+=.5});if(!opt.key){const K2=key(hist.map((v,i)=>v+sum[i]/Math.max(1,Math.max(...sum))));if(K2.tonic!==K.tonic||K2.minor!==K.minor){K={...K2};seq=viterbi(BC,BB,K)}}
 // bars: four beats; the bar line is where chords change most often and the bass lands
 const same=(a,b)=>a.r===b.r&&a.minor===b.minor,n=seq.length;let down=opt.down??0;if(opt.down==null){let best=-1;for(let d=0;d<4;d++){let s=0;for(let i=d;i<n;i+=4){if(i>0&&!same(seq[i],seq[i-1]))s+=1;const bass=BB[i];let bmax=0;for(let k=0;k<12;k++)bmax=Math.max(bmax,bass[k]);s+=.15*bmax/(Math.max(1e-6,Math.max(...BB.map(b=>Math.max(...b)))))}if(s>best){best=s;down=d}}}
 const bars=[];for(let s=down-4;s<n;s+=4){if(s+4<=0)continue;const idx=[0,1,2,3].map(k=>s+k).filter(i=>i>=0&&i<n);if(!idx.length)continue;const count=new Map();idx.forEach(i=>{const k=seq[i].r+(seq[i].minor?'m':'');count.set(k,(count.get(k)||0)+1)});
  const first=idx.filter(i=>i-s<2),secondHalf=idx.filter(i=>i-s>=2),ch=i=>seq[i];const c1=first.length?ch(first[0]):null,c2=secondHalf.length?ch(secondHalf[0]):null;
  const t=bt.times[Math.max(0,s)]-(s<0?-s*bt.beat:0);
  if(c1&&c2&&!same(c1,c2)&&first.every(i=>same(seq[i],c1))&&secondHalf.every(i=>same(seq[i],c2)))bars.push({t,beat:s,beats:2,r:c1.r,minor:c1.minor},{t:t+2*bt.beat,beat:s+2,beats:2,r:c2.r,minor:c2.minor});
  else{let top=null;for(const [k,v] of count)if(!top||v>top[1])top=[k,v];const c=seq[idx.find(i=>seq[i].r+(seq[i].minor?'m':'')===top[0])];bars.push({t,beat:s,beats:4,r:c.r,minor:c.minor})}}
 return {bpm:Math.round(bt.bpm*10)/10,beat:bt.beat,times:bt.times,key:K,seq,bars,down,sum:Array.from(sum)}}
/* Song structure: cut the bars into 4-bar phrases, trying each of the four possible phrase starts, and group phrases that
   match in at least three quarters of their boxes, so that a small variation does not make a new progression. */
function structure(bars,unitBeats){const boxes=[];bars.forEach(x=>{for(let k=0;k<x.beats/unitBeats;k++)boxes.push({...x,first:k===0})});const perBar=4/unitBeats,L=4*perBar;const sig=x=>x.r+(x.minor?'m':'');
 const build=off=>{const phrases=[];for(let i=off*perBar;i+L<=boxes.length;i+=L)phrases.push({start:i,boxes:boxes.slice(i,i+L),sigs:boxes.slice(i,i+L).map(sig)});
  const groups=[];phrases.forEach((p,i)=>{let g=groups.find(g=>g.sigs.filter((s,k)=>s===p.sigs[k]).length>=Math.ceil(L*.75));if(!g){g={sigs:p.sigs,boxes:p.boxes,count:0,where:[],members:[]};groups.push(g)}g.count++;g.where.push(i);g.members.push(p);p.group=g});
  // the group's chords are the most common chord in each box across its members
  groups.forEach(g=>{g.boxes=g.boxes.map((_,k)=>{const c={};g.members.forEach(m=>{const s=m.sigs[k];c[s]=(c[s]||0)+1});const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0];return g.members.map(m=>m.boxes[k]).find(b=>sig(b)===top)});g.sigs=g.boxes.map(sig);g.key=g.sigs.join(' ')});
  const score=groups.reduce((s,g)=>s+g.count*g.count,0);return {off,phrases,groups,score}};
 let best=null;for(let off=0;off<4;off++){const r=build(off);if(!best||r.score>best.score)best=r}
 const progressions=best.groups.sort((a,b)=>b.count-a.count||a.where[0]-b.where[0]);best.phrases.forEach(p=>{p.key=p.group.key});
 return {boxes,phrases:best.phrases,progressions,off:best.off}}
const api={analyse,structure,beats,chroma,key,viterbi,TEMPL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CH=api;
})(typeof window!=='undefined'?window:globalThis);
