/* Every note of a piano recording, with Transkun 2.0 (Yujia Yan, MIT, bp/transkun.bin), run on this device with TensorFlow.js.
   The network hears 16 seconds at a time, in steps of 13 seconds (the original uses 8; 13 is as accurate and much less work), and gives a score to every possible note (this key, from this moment to that one).
   The best set of notes that do not overlap on a key is then chosen exactly (the semi-Markov decoding of the paper, in plain JavaScript below).
   TRANSKUN.make(tf, header, weights) gives {run(read, length, {progress, alive})}; read(a, b) gives [left, right] at 44100 Hz. */
(function(root){
const FS=44100,HOP=1024,WIN=4096,SEG=16*FS,T=691,LAST=689,STEP=560,PADN=SEG-560*HOP,MEL=229,NW=6,DT=HOP/FS,KEYS=Array.from({length:88},(_,i)=>21+i),OUT=[-64,-67,...KEYS];
/* Mel bands as torchaudio makes them (HTK scale, no area normalisation). */
function bands(){const mel=f=>2595*Math.log10(1+f/700),hz=m=>700*(Math.pow(10,m/2595)-1),a=mel(30),b=mel(8000),p=Array.from({length:MEL+2},(_,i)=>hz(a+(b-a)*i/(MEL+1)));return Array.from({length:MEL},(_,m)=>{const w=[],lo=p[m],c=p[m+1],hi=p[m+2];let first=-1;for(let k=0;k<=WIN/2;k++){const f=k*(FS/2)/(WIN/2),v=Math.max(0,Math.min((f-lo)/(c-lo),(hi-f)/(hi-c)));if(v>0){if(first<0)first=k;w[k-first]=v}}return {first:Math.max(0,first),w:Float64Array.from(w,v=>v||0)}})}
const sig=x=>1/(1+Math.exp(-x));
/* The mean of a continuous Bernoulli with this logit: where inside its frame a note begins or ends. */
const inFrame=l=>{const p=sig(l);const m=Math.abs(p-.5)<1e-3?.5+(p-.5)/3:p/(2*p-1)+1/(2*Math.atanh(1-2*p));return Math.max(-.5,Math.min(.5,(m-.5)/.99))};
function decode(S,at,start){// S: scores [end, begin] of one key, at = where it begins; returns [[begin, end], …] from frame `start`
 const q=new Float64Array(T),ptr=new Int16Array(T),diag=b=>S[at+b*T+b];q[T-1]=Math.max(0,diag(T-1));
 for(let b=T-2;b>=0;b--){let best=q[b+1],sel=-1;for(let e=b+1,o=at+(b+1)*T+b;e<T;e++,o+=T){const v=q[e]+S[o]*(e-b);if(v>best){best=v;sel=e}}ptr[b]=sel;q[b]=best+Math.max(0,diag(b))}
 const out=[];let j=start;while(j<T-1){if(diag(j)>0)out.push([j,j]);if(ptr[j]<0)j++;else{out.push([j,ptr[j]]);j=ptr[j]}}if(diag(T-1)>0)out.push([T-1,T-1]);return out}
function make(tf,H,bin){
 const W={};for(const [n,t] of Object.entries(H.t)){const size=t.s.reduce((a,b)=>a*b,1);let v;if(t.q!=null){const q=new Int8Array(bin,t.q,size),L=t.s[t.s.length-1],k=new Float32Array(bin,t.k,L);v=new Float32Array(size);for(let i=0;i<size;i++)v[i]=q[i]*k[i%L]}else v=new Float32Array(bin,t.o,size);W[n]={v,s:t.s}}
 const G={};const g=n=>G[n]||(G[n]=tf.keep(tf.tensor(W[n].v,W[n].s.length?W[n].s:[1])));
 // every step lets go of its working memory at once, because a tablet has little
 const step=f=>(...a)=>tf.tidy(()=>f(...a)),then=async(h,...fs)=>{for(const f of fs){const y=f(h);h.dispose();h=y;await settle(h)}return h};
 // waits until the graphics chip has really finished, so that work and memory do not pile up behind it
 const settle=async h=>{const s=tf.tidy(()=>tf.slice(tf.reshape(h,[h.size]),[0],[1]));await s.data();s.dispose()};
 const gelu=step(x=>tf.mul(tf.mul(x,.5),tf.add(1,tf.erf(tf.mul(x,Math.SQRT1_2))))),lin=step((x,n)=>tf.add(tf.matMul(x,g(n+'.weight')),g(n+'.bias'))),norm=step(x=>tf.mul(x,tf.rsqrt(tf.add(tf.mean(tf.square(x),-1,true),1e-6))));
 // positions: the cosines are worked out here in full precision, because a tablet's graphics chip would round them
 const pos=(name,coords)=>{const w=W[name+'.proj.weight'],b=W[name+'.proj.bias'].v,D=w.s[1],C=w.s[0],out=new Float32Array(coords.length*D);coords.forEach((c,i)=>{for(let d=0;d<D;d++){let p=b[d];for(let j=0;j<C;j++)p+=w.v[j*D+d]*c[j];out[i*D+d]=Math.cos(p)/Math.sqrt(D/2)}});return tf.tidy(()=>lin(gelu(lin(tf.tensor2d(out,[coords.length,D]),name+'.mlp.0')),name+'.mlp.3'))};
 const FD=58,TD=88;let P=null;
 function ready(){if(P)return P;const grid=(a,b)=>a.flatMap(x=>b.map(y=>[x,y])),n=k=>Array.from({length:k},(_,i)=>i);return P={f:pos('posEmbedBuilder',n(MEL).map(f=>[f])),tf:pos('posEmbedBuilderAttnTF',grid(n(TD+1),n(FD+1))),te:pos('posEmbedBuilderAttnTE',grid(n(TD+1),OUT))}}
 const gn=step((h,n)=>{const [,a,b,c]=h.shape,x=tf.reshape(h,[a*b,4,c/4]),m=tf.mean(x,[0,2],true),d=tf.sub(x,m),v=tf.mean(tf.square(d),[0,2],true);return tf.add(tf.mul(tf.reshape(tf.mul(d,tf.rsqrt(tf.add(v,1e-5))),[1,a,b,c]),g(n+'.weight')),g(n+'.bias'))});
 const conv=step((h,n,s,pt=[1,1],pf=[1,1])=>tf.add(tf.conv2d(tf.pad(h,[[0,0],pt,pf,[0,0]]),g(n+'.weight'),s,'valid'),g(n+'.bias')));
 /* Asks with x and answers from mem, which is what came into the layer (as in the original, mem is not normalised). */
 const attn=step((x,mem,n)=>{const [B,L,D]=x.shape,hd=k=>tf.transpose(tf.reshape(tf.matMul(k==='q'?x:mem,g(n+'.'+k+'_proj_weight')),[B,L,8,D/8]),[0,2,1,3]),a=tf.softmax(tf.mul(tf.matMul(hd('q'),hd('k'),false,true),1/Math.sqrt(D/8)));return lin(tf.reshape(tf.transpose(tf.matMul(a,hd('v')),[0,2,1,3]),[B,L,D]),n+'.out_proj')});
 const block=step((x,mem,n)=>{let h=tf.add(x,tf.mul(attn(norm(x),mem,n.replace('#','mhaBlock')),g(n.replace('#','mhaBlock')+'.scale')));const f=n.replace('#','fnnBlock');return tf.add(h,tf.mul(lin(gelu(lin(norm(h),f+'.0')),f+'.3'),g(f+'.scale')))});
 /* One stretch of sound, as loudness in bands, to a description of every key at every moment. */
 async function network(mel,breathe){const p=ready();let h=await then(tf.tensor4d(mel,[1,T,MEL,NW]),x=>conv(x,'inputConv',1),x=>tf.add(x,p.f),x=>conv(x,'downConv.1',[2,1],[5,4],[3,2]),x=>gn(x,'downConv.2'),gelu,x=>conv(x,'downConv.5',[2,2]),x=>gn(x,'downConv.6'),gelu,x=>conv(x,'downConv.9',[2,2]),x=>gn(x,'downConv.10'),gelu,x=>conv(x,'downConv.13',1),x=>gn(x,'downConv.14'),
   x=>tf.tidy(()=>tf.concat([tf.add(tf.pad(tf.squeeze(x,[0]),[[1,0],[1,0],[0,0]]),tf.reshape(p.tf,[TD+1,FD+1,256])),tf.reshape(p.te,[TD+1,OUT.length,256])],1)));await breathe();
  for(let l=0;l<6;l++){const t=step(x=>tf.transpose(x,[1,0,2])),a=block(h,h,`encoderLayers.${l}.#F`);await settle(a);const n=tf.tidy(()=>t(block(t(a),t(h),`encoderLayers.${l}.#T`)));a.dispose();h.dispose();h=n;await settle(h);await breathe()}
  const ctx=tf.tidy(()=>{const k=tf.slice(h,[1,FD+1+2,0],[TD,88,256]);/* the two pedals are left out */const u=tf.matMul(tf.reshape(tf.transpose(k,[1,0,2]),[88*TD,256]),g('upConv1dSkip.weight'));const r=tf.reshape(tf.transpose(tf.reshape(u,[88*TD,256,8]),[0,2,1]),[88,TD*8,256]);return tf.slice(tf.add(r,g('upConv1dSkip.bias')),[0,0,0],[88,T,256])});h.dispose();return ctx}
 const B=bands();let plan=null;
 function loudness(L,R){plan=plan||root.TRACK.plan(WIN);const n=SEG,hop=HOP,half=WIN/2,sg=W['winGen.sigma'].v,ce=W['winGen.center'].v;
  const wins=[Float64Array.from({length:WIN},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/WIN)),...Array.from({length:5},(_,w)=>{const s=sig(sg[w])*WIN/2,c=sig(ce[w])*WIN;return Float64Array.from({length:WIN},(_,i)=>Math.exp(-.5*((i-c)/s)**2))})];
  // the level is measured over all the overlapping frames, as the network was trained
  let sum=0,sq=0;for(let i=0;i<n;i++){const a=Math.max(0,Math.ceil((i+half-WIN+1)/hop)),b=Math.min(T-1,Math.floor((i+half)/hop)),c=b-a+1;if(c<=0)continue;sum+=c*(L[i]+R[i]);sq+=c*(L[i]*L[i]+R[i]*R[i])}
  const N=2*T*WIN,mean=sum/N,sd=Math.sqrt(Math.max(0,(sq-N*mean*mean)/(N-1)))+1e-8;
  const out=new Float32Array(T*MEL*NW),re=new Float64Array(WIN),im=new Float64Array(WIN),pw=new Float64Array(half+1),base=Math.log(1e-5),quiet=sd<1e-6;
  return {out,frame(f){if(quiet)return;const o=f*hop-half;for(let w=0;w<NW;w++){const win=wins[w];for(let i=0;i<WIN;i++){const j=o+i,ins=j>=0&&j<n;re[i]=((ins?L[j]:0)-mean)/sd*win[i];im[i]=((ins?R[j]:0)-mean)/sd*win[i]}plan(re,im);
    for(let k=0;k<=half;k++){const j=(WIN-k)%WIN;pw[k]=(re[k]*re[k]+im[k]*im[k]+re[j]*re[j]+im[j]*im[j])/4/WIN}// mean power of the two channels
    for(let m=0;m<MEL;m++){const b=B[m];let s=0;for(let k=0;k<b.w.length;k++)s+=b.w[k]*pw[b.first+k];out[(f*MEL+m)*NW+w]=(Math.log(s+1e-5)-base)/-base}}}}}
 async function run(read,length,{progress=()=>{},alive=()=>true,slowest=900}={}){const pad=PADN,total=length+2*pad,step=STEP*HOP,K=Math.ceil(total/step),by=KEYS.map(()=>[]);let start=new Int32Array(88).fill(Math.floor(pad/HOP)),rested=Date.now();const t0=Date.now();
  const breathe=async()=>{if(Date.now()-rested>40){await new Promise(r=>setTimeout(r,0));rested=Date.now()}};
  for(let i=0;i<K;i++){const from=i*step,begin=(from-pad)/FS;const [L,R]=await read(from-pad,from-pad+SEG),M=loudness(L,R);for(let f=0;f<T;f++){M.frame(f);await breathe()}if(!alive())return null;
   const ctx=await network(M.out,breathe),paths=[];
   for(let k=0;k<88;k+=8){const s=tf.tidy(()=>{const c=tf.slice(ctx,[k,0,0],[8,T,256]),m=tf.add(tf.matMul(c,g('scorer.map.0.weight')),g('scorer.map.0.bias')),q=tf.slice(m,[0,0,0],[8,T,256]),kk=tf.slice(m,[0,0,256],[8,T,256]),d=tf.slice(m,[0,0,512],[8,T,1]);return [tf.matMul(tf.mul(q,1/16),kk,false,true),d]});const S=await s[0].data(),D=await s[1].data();s.forEach(x=>x.dispose());
    for(let j=0;j<8;j++){const at=j*T*T;for(let t=0;t<T;t++)S[at+t*T+t]=D[j*T+t];paths.push(decode(S,at,start[k+j]));await breathe()}}
   const flat=paths.flatMap((p,k)=>p.map(([a,b])=>[k,a,b]));start=new Int32Array(88);
   if(flat.length){const o=tf.tidy(()=>{const c=tf.reshape(ctx,[88*T,256]),a=tf.gather(c,tf.tensor1d(flat.map(([k,a])=>k*T+a),'int32')),b=tf.gather(c,tf.tensor1d(flat.map(([k,,b])=>k*T+b),'int32')),x=tf.concat([a,b,tf.mul(a,b)],1);return [tf.argMax(lin(gelu(lin(x,'velocityPredictor.0')),'velocityPredictor.3'),1),lin(gelu(lin(x,'refinedOFPredictor.0')),'refinedOFPredictor.3')]});const V=await o[0].data(),O=await o[1].data();o.forEach(x=>x.dispose());
    let lastKey=-1,end=0;flat.forEach(([k,a,b],n)=>{if(k!==lastKey){lastKey=k;end=0}const on=a>0||O[n*4+2]>0,off=b<LAST||O[n*4+3]>0;let s=Math.max((a+inFrame(O[n*4]))*DT,end),e=Math.max((b+inFrame(O[n*4+1]))*DT,s+1e-8);end=e;if(off)start[k]=Math.max(b-STEP,0);
     const ev={s:Math.max(0,s+begin),e:0,v:V[n],on,off};ev.e=Math.max(e+begin,ev.s);const list=by[k],p=list[list.length-1];
     // the same note seen from two stretches is one note
     if(p&&ev.s<p.e){if(on)list[list.length-1]=ev;else{p.off=off;p.e=Math.max(p.e,ev.e)}}else if(on)list.push(ev)})}
   ctx.dispose();if(!alive())return null;progress((i+1)/K);if(i===0&&(Date.now()-t0)/1000*K>slowest)return null}
  const out=[];by.forEach((list,k)=>{if(list.length)list[list.length-1].off=true;const L=list.filter(n=>n.off);L.forEach((n,i)=>{const e=L[i+1]?Math.min(n.e,L[i+1].s):n.e;if(e>n.s)out.push({m:KEYS[k],t:n.s,d:e-n.s,a:n.v/127})})});return out.sort((a,b)=>a.t-b.t||a.m-b.m)}
 return {run,loudness,network}}
const api={make};if(typeof module!=='undefined'&&module.exports){root.TRACK=root.TRACK||require('./track.js');module.exports=api}else root.TRANSKUN=api;
})(typeof window!=='undefined'?window:globalThis);
