/* Where the beats and the bar lines are.
   The network is Beat This! small (Foscarin, Schlüter and Widmer, ISMIR 2024, MIT, bp/beat.bin). It hears 30 seconds at a time and says, 50 times a second,
   how likely a beat is and how likely the first beat of a bar is. steady() then finds the steadiest row of beats through the whole song, and bars() counts them in threes or fours.
   BEAT.make(tf, header, weights).run(x, {progress, alive}) takes mono sound at 22050 Hz and gives {times, meter, downs}: downs are the numbers of the beats that are a 1. */
(function(root){
const SR=22050,HOP=441,WIN=1024,MEL=128,FPS=50,CHUNK=1500,EDGE=6;
/* Mel bands on the Slaney scale, without area normalisation, as in the original. */
function bands(){const fsp=200/3,mls=1000/fsp,step=Math.log(6.4)/27,mel=f=>f<1000?f/fsp:mls+Math.log(f/1000)/step,hz=m=>m<mls?m*fsp:1000*Math.exp(step*(m-mls)),a=mel(30),b=mel(11000),p=Array.from({length:MEL+2},(_,i)=>hz(a+(b-a)*i/(MEL+1)));
 return Array.from({length:MEL},(_,m)=>{const out=[];for(let k=0;k<=WIN/2;k++){const f=k*(SR/2)/(WIN/2),v=Math.max(0,Math.min((f-p[m])/(p[m+1]-p[m]),(p[m+2]-f)/(p[m+2]-p[m+1])));if(v>0)out.push([k,v])}return out})}
function spectrum(x){const n=Math.floor(x.length/HOP)+1,fft=root.TRACK.plan(WIN),B=bands(),re=new Float64Array(WIN),im=new Float64Array(WIN),win=Float64Array.from({length:WIN},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/WIN)),out=new Float32Array(n*MEL),L=x.length,at=i=>{if(i<0)i=-i;if(i>=L)i=2*L-2-i;return x[i]||0};const mag=new Float64Array(WIN/2+1);
 for(let f=0;f<n;f+=2){const o=f*HOP-WIN/2;for(let i=0;i<WIN;i++){re[i]=at(o+i)*win[i];im[i]=f+1<n?at(o+HOP+i)*win[i]:0}fft(re,im);// two moments in one transform
  for(let s=0;s<2&&f+s<n;s++){for(let k=0;k<=WIN/2;k++){const j=(WIN-k)%WIN;mag[k]=s?Math.hypot((im[k]+im[j])/2,(re[j]-re[k])/2):Math.hypot((re[k]+re[j])/2,(im[k]-im[j])/2)}for(let m=0;m<MEL;m++){let v=0;for(const [k,w] of B[m])v+=w*mag[k];out[(f+s)*MEL+m]=Math.log1p(1000*v/32)}}}
 return {out,n}}
function make(tf,H,bin){
 const G={},g=n=>{if(G[n])return G[n];const t=H.t[n],size=t.s.reduce((a,b)=>a*b,1);let v;if(t.q!=null){const q=new Int8Array(bin,t.q,size),L=t.s[t.s.length-1],k=new Float32Array(bin,t.k,L);v=new Float32Array(size);for(let i=0;i<size;i++)v[i]=q[i]*k[i%L]}else v=new Float32Array(bin,t.o,size);return G[n]=tf.keep(tf.tensor(v,t.s))};
 const step=f=>(...a)=>tf.tidy(()=>f(...a)),settle=async h=>{const s=tf.tidy(()=>tf.slice(tf.reshape(h,[h.size]),[0],[1]));await s.data();s.dispose()};
 const gelu=x=>tf.mul(tf.mul(x,.5),tf.add(1,tf.erf(tf.mul(x,Math.SQRT1_2)))),norm=(x,n)=>{const D=x.shape[x.shape.length-1];return tf.mul(tf.mul(x,tf.rsqrt(tf.add(tf.mean(tf.square(x),-1,true),1e-12))),tf.reshape(g(n),[D]))};
 // the turning of each pair of numbers by an angle that grows with the place in time
 const turns={};const turn=L=>{if(turns[L])return turns[L];const c=new Float32Array(L*32),s=new Float32Array(L*32);for(let t=0;t<L;t++)for(let i=0;i<16;i++){const a=t*Math.pow(10000,-i/16);c[t*32+2*i]=c[t*32+2*i+1]=Math.cos(a);s[t*32+2*i]=-Math.sin(a);s[t*32+2*i+1]=Math.sin(a)}return turns[L]=[tf.keep(tf.tensor2d(c,[L,32])),tf.keep(tf.tensor2d(s,[L,32]))]};
 const swap=x=>{const s=x.shape,y=tf.reshape(x,[-1,2]);return tf.reshape(tf.reverse(y,1),s)};
 const attn=step((x0,n)=>{const [B,L,D]=x0.shape,h=D/32,x=norm(x0,n+'.n'),[c,s]=turn(L),all=tf.matMul(x,g(n+'.q')),part=i=>tf.transpose(tf.reshape(tf.slice(all,[0,0,i*D],[B,L,D]),[B,L,h,32]),[0,2,1,3]),rot=q=>tf.add(tf.mul(q,c),tf.mul(swap(q),s)),a=tf.softmax(tf.mul(tf.matMul(rot(part(0)),rot(part(1)),false,true),1/Math.sqrt(32))),gate=tf.expandDims(tf.transpose(tf.sigmoid(tf.add(tf.matMul(x,g(n+'.g')),g(n+'.gb'))),[0,2,1]),3);return tf.add(x0,tf.matMul(tf.reshape(tf.transpose(tf.mul(tf.matMul(a,part(2)),gate),[0,2,1,3]),[B,L,D]),g(n+'.o')))});
 const ff=step((x,n)=>tf.add(x,tf.add(tf.matMul(gelu(tf.add(tf.matMul(norm(x,n+'.n'),g(n+'.a')),g(n+'.ab'))),g(n+'.b')),g(n+'.bb'))));
 const both=step((x,n)=>ff(attn(x,n),n+'f'));
 const conv=step((x,i)=>gelu(tf.add(tf.conv2d(tf.pad(x,[[0,0],[0,0],[1,1],[0,0]]),g('c'+i),[i?2:4,1],'valid'),g('c'+i+'b'))));
 /* One stretch: [frames, 128] to the two rows of scores. */
 async function look(data,L){let h=tf.tidy(()=>{const x=tf.tensor2d(data,[L,MEL]),y=tf.add(tf.mul(tf.mul(tf.sub(x,g('bn.running_mean')),tf.rsqrt(tf.add(g('bn.running_var'),1e-5))),g('bn.weight')),g('bn.bias'));return conv(tf.reshape(tf.transpose(y),[1,MEL,L,1]),0)});await settle(h);
  for(let b=0;b<3;b++){const [,F,,D]=h.shape;let y=tf.tidy(()=>tf.transpose(both(tf.transpose(tf.squeeze(h,[0]),[1,0,2]),`f${b}F`),[1,0,2]));h.dispose();await settle(y);
   const size=b?4:8,rows=[];for(let f=0;f<F;f+=size){const r=tf.tidy(()=>both(tf.slice(y,[f,0,0],[Math.min(size,F-f),L,D]),`f${b}T`));await settle(r);rows.push(r)}y.dispose();h=tf.tidy(()=>conv(tf.expandDims(tf.concat(rows,0),0),b+1));rows.forEach(r=>r.dispose());await settle(h)}
  let z=tf.tidy(()=>tf.add(tf.matMul(tf.reshape(tf.transpose(h,[0,2,3,1]),[1,L,1024]),g('lin')),g('linb')));h.dispose();for(let l=0;l<6;l++){const n=both(z,'t'+l);z.dispose();z=n;await settle(z)}
  const o=tf.tidy(()=>tf.add(tf.matMul(norm(z,'norm'),g('head')),g('headb')));z.dispose();const d=await o.data();o.dispose();return d}
 async function scores(x,{progress=()=>{},alive=()=>true}={}){const {out,n}=spectrum(x),beat=new Float32Array(n).fill(-9),down=new Float32Array(n).fill(-9),starts=[];for(let s=-EDGE;s<n-EDGE;s+=CHUNK-2*EDGE)starts.push(s);if(starts.length>1)starts[starts.length-1]=n-(CHUNK-EDGE);
  for(let i=starts.length-1;i>=0;i--){const s=starts[i],L=Math.min(CHUNK,n-s+EDGE),d=new Float32Array(L*MEL);for(let f=0;f<L;f++)if(s+f>=0&&s+f<n)d.set(out.subarray((s+f)*MEL,(s+f+1)*MEL),f*MEL);const o=await look(d,L);if(!alive())return null;for(let f=EDGE;f<L-EDGE;f++)if(s+f>=0&&s+f<n){down[s+f]=o[f*2+1];beat[s+f]=o[f*2]+o[f*2+1]}progress((starts.length-i)/starts.length);await new Promise(r=>setTimeout(r,0))}
  return {beat,down}}
 return {scores,look,spectrum,async run(x,o){const s=await scores(x,o);return s&&grid(s,x.length/SR)}}}
const clampTo=(v,a,b)=>v<a?a:v>b?b:v;
/* The steadiest row of beats. Every beat earns its score, and the time between beats may change only a little from one beat to the next; a sudden new speed costs JUMP. */
function steady(beat,{K=120,JUMP=9,LOW=-2.5,lo=14,hi=75}={}){const n=beat.length,S=hi-lo+1,D=new Float32Array(n*S).fill(-1e9),from=new Int16Array(n*S).fill(-1),best=new Float32Array(n).fill(-1e9),bi=new Int16Array(n),cost=[];
 for(let i=0;i<S;i++){const r=Math.max(1,Math.round((lo+i)*.12)),row=[];for(let j=Math.max(0,i-r);j<=Math.min(S-1,i+r);j++)row.push([j,K*Math.log((lo+i)/(lo+j))**2]);cost.push(row)}
 for(let t=0;t<n;t++){const u=clampTo(beat[t],LOW,5);for(let i=0;i<S;i++){const p=t-lo-i;let v,f=-1;if(p<0)v=u+(t/(lo+i))*LOW*.5;else{v=best[p]-JUMP;f=bi[p];for(const [j,c] of cost[i]){const w=D[p*S+j]-c;if(w>v){v=w;f=j}}v+=u}D[t*S+i]=v;from[t*S+i]=f;if(v>best[t]){best[t]=v;bi[t]=i}}}
 let e=n-1,top=-1e9;for(let t=n-1;t>=Math.max(0,n-hi);t--){const i=bi[t],v=best[t]+((n-1-t)/(lo+i))*LOW*.5;if(v>top){top=v;e=t}}
 const out=[];let t=e,i=bi[e];while(t>=0){out.push(t);const f=from[t*S+i];t-=lo+i;if(f<0)break;i=f}return out.reverse()}
/* A beat falls between two of the 50 looks a second: the top of the curve through the scores around it. */
const exact=(beat,t)=>{let k=t;for(const d of [-1,1,-2,2])if(beat[t+d]>beat[k]&&beat[t+d]>-1)k=t+d;const a=beat[k-1],b=beat[k],c=beat[k+1],q=a-2*b+c;return (k+(b>-1&&q<-1e-6?clampTo(.5*(a-c)/q,-.5,.5):0))/FPS};
/* Counts the beats in bars of three or four. A bar that is too short or too long is allowed, because songs have them, but it costs BREAK. */
function bars(score,{BREAK=6}={}){let out=null;for(const m of [4,3]){const n=score.length,D=[],P=[];let prev=new Float64Array(m).fill(0);for(let i=0;i<n;i++){const d=new Float64Array(m),p=new Int8Array(m);let b=0;for(let k=1;k<m;k++)if(prev[k]>prev[b])b=k;for(let k=0;k<m;k++){const w=(k+m-1)%m,on=k===0?clampTo(score[i],-4,5):0;let v=i?prev[w]:0,f=w;if(k===0&&i&&prev[b]-BREAK>v){v=prev[b]-BREAK;f=b}d[k]=v+on;p[k]=f}D.push(d);P.push(p);prev=d}
  let k=0;for(let j=1;j<m;j++)if(prev[j]>prev[k])k=j;const total=prev[k],downs=[];for(let i=n-1;i>=0;i--){if(k===0)downs.push(i);k=P[i][k]}const v=total-(m===3?.02*n:0);if(!out||v>out.v)out={v,meter:m,downs:downs.reverse()}}return out}
function grid({beat,down},len,o){const T=steady(beat,o);if(T.length<2)return null;const times=T.map(t=>exact(beat,t)),sc=T.map(t=>{let v=-9;for(let d=-2;d<=2;d++)v=Math.max(v,down[t+d]??-9);return v});
 const b=bars(sc,o);return {times,meter:b.meter,downs:b.downs}}
const api={make,grid,steady,bars,FPS};if(typeof module!=='undefined'&&module.exports){root.TRACK=root.TRACK||require('./track.js');module.exports=api}else root.BEAT=api;
})(typeof window!=='undefined'?window:globalThis);
