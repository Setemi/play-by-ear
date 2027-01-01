/* Takes the voice and the bass out of a full recording, on this device.
   The networks are the voice and the bass of Spleeter 4 stems (Deezer, MIT, bp/split.bin), run with the TensorFlow.js that comes with Basic Pitch (BP.tf).
   Each network looks at 12 seconds of both channels (up to 11 kHz) and says how much of every moment and pitch belongs to its part.
   SPLIT.run(AudioBuffer, {progress, alive}) gives {voice, bass, rest, mix}: mono at 22050 Hz, or null when this device is too slow for it. */
(function(){
const N=4096,HOP=1024,F=1024,T=512,M=2048,MH=512;// M, MH: the same window and step at half the sample rate, which is all that 11 kHz needs
const SLOWEST=900;// seconds; a longer wait than this is not worth it
let nets=null;
async function fetchKept(url){let c=null;try{c=await caches.open('pbe-models');const r=await c.match(url);if(r)return r}catch(e){}const r=await fetch(url);if(!r.ok)throw new Error(url+' could not be loaded.');if(c)try{await c.put(url,r.clone())}catch(e){}return r}
async function load(){if(nets)return nets;const tf=BP.tf,H=await (await fetch('bp/split.json')).json(),b=await (await fetchKept('bp/split.bin?v=1')).arrayBuffer();
 const vec=v=>tf.tensor1d(new Float32Array(b,v.o,v.n)),ker=k=>{const size=k.shape.reduce((s,x)=>s*x,1),q=new Int8Array(b,k.q,size),s=new Float32Array(b,k.s,k.shape[k.axis]),out=new Float32Array(size),inner=k.shape.slice(k.axis+1).reduce((p,x)=>p*x,1),L=k.shape[k.axis];for(let i=0;i<size;i++)out[i]=q[i]*s[Math.floor(i/inner)%L];return tf.tensor4d(out,k.shape)};
 return nets=H.nets.map(n=>({conv:n.conv.map(c=>[ker(c.k),vec(c.b)]),up:n.up.map(c=>[ker(c.k),vec(c.b)]),bn:n.bn.map(x=>x.map(vec))}))}
/* x: [1,T,F,2] sizes of the sound. Gives the share of it, from 0 to 1, that belongs to this part. */
function mask(n,x){const tf=BP.tf,bn=(h,i)=>tf.batchNorm(h,...n.bn[i],.001),C=[];let h=x;
 for(let i=0;i<6;i++){const c=tf.add(tf.conv2d(h,n.conv[i][0],2,'same'),n.conv[i][1]);C.push(c);if(i<5)h=tf.elu(bn(c,i))}
 let u=C[5];for(let i=0;i<6;i++){const k=n.up[i][0],[,a,b]=u.shape,o=bn(tf.elu(tf.add(tf.conv2dTranspose(u,k,[1,a*2,b*2,k.shape[2]],2,'same'),n.up[i][1])),6+i);u=i===5?o:tf.concat([C[4-i],o],3)}
 return tf.sigmoid(tf.add(tf.conv2d(u,n.conv[6][0],1,'same','NHWC',2),n.conv[6][1]))}
const hann=n=>Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n));
/* Both channels at 44100 Hz from sample a to sample b, silence outside the recording. */
async function piece(buf,a,b){const n=b-a,out=[new Float32Array(n),new Float32Array(n)],r=buf.sampleRate;
 if(r===44100)for(let c=0;c<2;c++){const d=buf.getChannelData(Math.min(c,buf.numberOfChannels-1)),s=Math.max(0,a),e=Math.min(d.length,b);if(e>s)out[c].set(d.subarray(s,e),s-a)}
 else{const pad=441*4,from=Math.max(0,a-pad),oc=new OfflineAudioContext(2,b-from,44100),s=oc.createBufferSource();const i0=Math.floor(from/44100*r),cnt=Math.min(buf.length,Math.ceil(b/44100*r)+64)-i0;if(cnt>0){const part=oc.createBuffer(buf.numberOfChannels,cnt,r);for(let c=0;c<buf.numberOfChannels;c++)part.copyToChannel(buf.getChannelData(c).subarray(i0,i0+cnt),c);s.buffer=part;s.connect(oc.destination);s.start(0);const o=await oc.startRendering(),sh=a-from;for(let c=0;c<2;c++){const d=o.getChannelData(c);if(a>=from)out[c].set(d.subarray(sh,sh+n));else out[c].set(d.subarray(0,b-from),from-a)}}}
 return out}
async function run(buf,{progress=()=>{},alive=()=>true}={}){const tf=BP.tf;await tf.ready();if(tf.getBackend()==='cpu')return null;const NN=await load();
 const len=Math.ceil(buf.duration*44100),frames=Math.ceil(len/HOP)+1,n22=Math.ceil(buf.duration*22050),out={voice:new Float32Array(n22),bass:new Float32Array(n22),rest:new Float32Array(n22),mix:new Float32Array(n22)};
 const f1=TRACK.plan(N),f2=TRACK.plan(M),w=hann(N),w2=hann(M),t0=performance.now(),K=Math.ceil(frames/T);let rested=performance.now();const breathe=async()=>{if(performance.now()-rested>40){await new Promise(r=>setTimeout(r,0));rested=performance.now()}};
 for(let seg=0;seg<K;seg++){const first=seg*T,cnt=Math.min(T,frames-first),base=first*HOP-N/2,[L,R]=await piece(buf,base,base+(cnt-1)*HOP+N);
  const mag=new Float32Array(T*F*2),spec=new Float32Array(cnt*F*4),re=new Float64Array(N),im=new Float64Array(N);
  for(let f=0;f<cnt;f++){const o=f*HOP;for(let i=0;i<N;i++){re[i]=L[o+i]*w[i];im[i]=R[o+i]*w[i]}f1(re,im);
   for(let k=0;k<F;k++){const j=(N-k)%N,lr=(re[k]+re[j])/2,li=(im[k]-im[j])/2,rr=(im[k]+im[j])/2,ri=(re[j]-re[k])/2,s=(f*F+k)*4,m=(f*F+k)*2;spec[s]=lr;spec[s+1]=li;spec[s+2]=rr;spec[s+3]=ri;mag[m]=Math.hypot(lr,li);mag[m+1]=Math.hypot(rr,ri)}await breathe()}
  const masks=[];for(const net of NN){const t=tf.tidy(()=>mask(net,tf.tensor4d(mag,[1,T,F,2])));masks.push(await t.data());t.dispose();if(!alive())return null}
  if(seg===0&&K>1&&(performance.now()-t0)/1000*K>SLOWEST)return null;
  // back to sound: voice and bass in one transform, the rest and the whole in another
  const a=new Float64Array(M),b=new Float64Array(M),c=new Float64Array(M),d=new Float64Array(M),g=1/(1.5*N);// 1.5 = what overlapping squared windows add up to; the FFT of 2048 of a 4096 spectrum halves itself
  for(let f=0;f<cnt;f++){a.fill(0);b.fill(0);c.fill(0);d.fill(0);
   for(let k=1;k<F;k++){const s=(f*F+k)*4,m=(f*F+k)*2,v0=masks[0][m],v1=masks[0][m+1],b0=masks[1][m],b1=masks[1][m+1],xr=spec[s]+spec[s+2],xi=spec[s+1]+spec[s+3];
    const vr=spec[s]*v0+spec[s+2]*v1,vi=spec[s+1]*v0+spec[s+3]*v1,br=spec[s]*b0+spec[s+2]*b1,bi=spec[s+1]*b0+spec[s+3]*b1,rr=xr-vr-br,ri=xi-vi-bi,j=M-k;
    // the inverse is a forward transform of the conjugate; real parts come out as voice and bass
    a[k]=vr+bi;b[k]=-vi+br;a[j]=vr-bi;b[j]=vi+br;c[k]=rr+xi;d[k]=-ri+xr;c[j]=rr-xi;d[j]=ri+xr}
   f2(a,b);f2(c,d);const at=(first+f)*MH-M/2;for(let i=0;i<M;i++){const p=at+i;if(p<0||p>=n22)continue;const q=w2[i]*g/2;out.voice[p]+=a[i]*q;out.bass[p]+=b[i]*q;out.rest[p]+=c[i]*q;out.mix[p]+=d[i]*q}await breathe()}
  progress((seg+1)/K)}
 return out}
window.SPLIT={run,load,piece,fetchKept};
})();
