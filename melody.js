/* Which instrument has the tune when nobody sings.
   A small network (bp/melody.bin, trained for this app on songs of Slakh2100 by Manilow, Wichern, Seetharaman and Le Roux, CC BY 4.0) looks at the whole sound, 43 times a second,
   and gives every key from C2 to D♯7 a score for carrying the tune, and one score for "nobody has it". path() takes the smoothest way through the scores.
   It was shown lead instruments inside full bands, so chords played behind the tune do not count as the tune.
   MELODY.make(tf, header, weights).notes(x, all) takes mono sound at 22050 Hz and the notes of Basic Pitch (only for exact starts). */
(function(root){
const SR=22050,N=4096,HOP=512,LO=24,NB=324,PL=36,NP=64,HS=[-36,0,36,57,72,84],FPS=SR/HOP;
function bank(){const f=i=>440*Math.pow(2,(LO+(i-1)/3-69)/12),B=[];for(let i=0;i<NB;i++){const a=f(i),c=f(i+1),w=Math.max(c-a,SR/N),row=[];let s=0;for(let k=Math.max(0,Math.floor((c-w)*N/SR));k<=Math.min(N/2,Math.ceil((c+w)*N/SR));k++){const v=Math.max(0,1-Math.abs(k*SR/N-c)/w);if(v>0){row.push([k,v]);s+=v}}for(const r of row)r[1]/=s||1;B.push(row)}return B}
/* Loudness on a scale of three steps in a semitone. */
function look(x){const n=Math.floor(x.length/HOP)+1,out=new Float32Array(n*NB),fft=root.TRACK.plan(N),B=bank(),re=new Float64Array(N),im=new Float64Array(N),w=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),mag=new Float64Array(N/2+1);let e=0;for(let i=0;i<x.length;i++)e+=x[i]*x[i];const g=400/((Math.sqrt(e/x.length)+1e-6)*N);
 for(let f=0;f<n;f+=2){const o=f*HOP-N/2;for(let i=0;i<N;i++){re[i]=(x[o+i]||0)*w[i];im[i]=f+1<n?(x[o+HOP+i]||0)*w[i]:0}fft(re,im);for(let s=0;s<2&&f+s<n;s++){for(let k=0;k<=N/2;k++){const j=(N-k)%N;mag[k]=s?Math.hypot((im[k]+im[j])/2,(re[j]-re[k])/2):Math.hypot((re[k]+re[j])/2,(im[k]-im[j])/2)}for(let b=0;b<NB;b++){let v=0;for(const [k,q] of B[b])v+=q*mag[k];out[(f+s)*NB+b]=Math.log1p(v*g)}}}return {X:out,n}}
function make(tf,H,bin){const G={},g=n=>{if(G[n])return G[n];const t=H.t[n],size=t.s.reduce((a,b)=>a*b,1);return G[n]=tf.keep(tf.tensor(new Float32Array(bin,t.o,size),t.s))};
 const conv=(h,n,s=1,d=1,p=null)=>{const k=g(n).shape,q=p||[((k[0]-1)*d)/2,(k[1]-1)/2];return tf.add(tf.conv2d(tf.pad(h,[[0,0],[q[0],q[0]],[q[1],q[1]],[0,0]]),g(n),s,'valid','NHWC',[d,1]),g(n+'b'))};
 async function part(X,a,n){const d=new Float32Array(n*NP*3*6),b0=(PL-LO)*3-1;for(let t=0;t<n;t++)for(let c=0;c<6;c++){const o=b0+HS[c];for(let f=0;f<NP*3;f++){const i=o+f;if(i>=0&&i<NB)d[(t*NP*3+f)*6+c]=X[(a+t)*NB+i]}}
  const o=tf.tidy(()=>{let h=tf.add(tf.mul(tf.tensor4d(d,[1,n,NP*3,6]),g('in')),g('inb'));h=tf.relu(conv(h,'c1'));h=tf.relu(conv(h,'c2'));h=tf.relu(conv(h,'c3',[1,3],1,[1,0]));[1,2,4,8].forEach((k,i)=>{h=tf.add(h,tf.relu(conv(h,'d'+i,1,k)))});
   const q=tf.add(tf.depthwiseConv2d(tf.pad(h,[[0,0],[0,0],[12,12],[0,0]]),g('fr'),1,'valid'),g('frb'));h=tf.add(h,tf.relu(conv(q,'pw')));const o=tf.reshape(conv(h,'o'),[n,NP]),z=tf.concat([tf.mean(h,2),tf.max(h,2)],2),v=tf.reshape(conv(tf.relu(conv(tf.expandDims(z,2),'v1')),'v2'),[n,1]);return tf.logSoftmax(tf.concat([o,v],1))});const r=await o.data();o.dispose();return r}
 async function scores(x,{progress=()=>{},alive=()=>true}={}){const {X,n}=look(x),out=new Float32Array(n*(NP+1)),L=512,E=40;for(let a=0;a<n;a+=L-2*E){const s=Math.max(0,a-E),m=Math.min(n-s,L),r=await part(X,s,m);for(let t=Math.max(a,s);t<Math.min(n,s+m,a+L-2*E+(a===0?0:0));t++)out.set(r.subarray((t-s)*(NP+1),(t-s+1)*(NP+1)),t*(NP+1));if(!alive())return null;progress(Math.min(1,(a+L)/n))}return {P:out,n}}
 return {scores,look,async notes(x,all,o={}){const s=await scores(x,o);return s&&path(s,all,o)}}}
/* The smoothest way through the scores, as notes. none = how much to favour silence; move = what a new note costs. */
function path({P,n},all=[],{none=-1,move=6,min=.09,sure=.35}={}){const K=NP+1,back=new Int16Array(n*K);let D=new Float64Array(K),V=new Float64Array(K);for(let t=0;t<n;t++){let b=0;for(let k=1;k<K;k++)if(D[k]>D[b])b=k;for(let k=0;k<K;k++){const hop=D[b]-move*(k===NP||b===NP?.6:1);if(D[k]>=hop){V[k]=D[k];back[t*K+k]=k}else{V[k]=hop;back[t*K+k]=b}V[k]+=Math.max(-12,P[t*K+k])+(k===NP?none:0)}[D,V]=[V,D]}
 let k=0;for(let j=1;j<K;j++)if(D[j]>D[k])k=j;const way=new Int16Array(n);for(let t=n-1;t>=0;t--){way[t]=k;k=back[t*K+k]}
 const out=[];for(let a=0;a<n;){let b=a;while(b<n&&way[b]===way[a])b++;if(way[a]<NP){const m=way[a]+PL,t0=a/FPS,t1=b/FPS;let c=0;for(let t=a;t<b;t++)c+=Math.exp(P[t*K+way[a]]);if(c/(b-a)<sure){a=b;continue}
   // starts and repeated notes from the notes of Basic Pitch on the same key, where it heard them
   const same=all.filter(q=>q.m===m&&q.t>t0-.09&&q.t<t1-.08).sort((x,y)=>x.t-y.t),st=[];let s=t0;if(same[0]&&Math.abs(same[0].t-t0)<.09)s=same.shift().t;st.push(s);for(const q of same)if(q.t-st[st.length-1]>.14)st.push(q.t);
   st.forEach((s,i)=>{const e=st[i+1]??t1;if(e-s>=min)out.push({m,t:Math.max(0,s),d:e-s,a:Math.min(1,.35+.5*c/(b-a))})})}a=b}return out}
const api={make,path,look,FPS};if(typeof module!=='undefined'&&module.exports){root.TRACK=root.TRACK||require('./track.js');module.exports=api}else root.MELODY=api;
})(typeof window!=='undefined'?window:globalThis);
