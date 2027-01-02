/* One piano part for a song: what to play, with which hand, on which beat.
   It is built from two things only: the base chord of every bar and the tune. Nothing that other instruments add gets in.
   Passage by passage:
     the tune is high   the right hand plays it, and the left hand holds the chord below middle C
     the tune is low    the left hand plays it, and the right hand holds the chord from middle C up
     there is no tune   the right hand plays the chord, and the left hand plays its root
   Every start lies on the beat grid, on a beat, half a beat or a quarter of a beat.
   HANDPART.make({notes, bars, times, len, meter}) gives [{m, t, d, h, p, b, l}]: t and d in seconds of the recording, h 'L' or 'R', p 't' tune, 'c' chord, 'b' root; b and l are the start and the length in beats. */
(function(root){
function grid(times){const n=times.length,per=n>1?(times[n-1]-times[0])/(n-1):.5;
 return {per,b(t){if(t<times[0])return (t-times[0])/per;if(t>=times[n-1])return n-1+(t-times[n-1])/per;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(times[m]<=t)lo=m;else hi=m}return lo+(t-times[lo])/(times[hi]-times[lo])},
  t(b){if(b<=0)return times[0]+b*per;if(b>=n-1)return times[n-1]+(b-n+1)*per;const i=Math.floor(b);return times[i]+(b-i)*(times[i+1]-times[i])}}}
/* People write a tune on beats and half beats; a quarter of a beat only when the note is clearly there. */
const snap=x=>{const h=Math.round(x*2)/2;return Math.abs(x-h)<.17?h:Math.round(x*4)/4};
/* The tune as one line on the grid: one note at a time, each held to the next unless there is a real rest. */
function line(notes,G){const L=[];for(const n of notes.filter(n=>n.p==='t').sort((a,b)=>a.t-b.t)){const b=snap(G.b(n.t)),e=G.b(n.t+n.d),p=L[L.length-1],q={m:n.m,b,e:Math.max(b+.25,e),a:n.a};if(p&&b<=p.b){if(q.e-q.b>p.e-p.b)L[L.length-1]={...q,b:p.b};continue}if(p&&p.e>b-.5)p.e=b;L.push(q)}
 return L.map(n=>({...n,e:Math.max(n.b+.25,Math.round(n.e*4)/4)}))}
const mid=a=>{const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
function make({notes,bars,times,len,meter=4}){const G=grid(times),T=line(notes||[],G),out=[],ends=bars.map((x,i)=>bars[i+1]?bars[i+1].beat:Math.min(x.beat+(x.beats||meter),Math.max(x.beat+1,G.b(len))));
 // the tune in breaths: notes with less than a bar of rest between them stay in the same hand
 const runs=[];for(const n of T){const r=runs[runs.length-1],p=r&&r[r.length-1];if(p&&n.b-p.e<meter&&Math.abs(n.m-p.m)<24)r.push(n);else runs.push([n])}
 for(const r of runs){const m=mid(r.map(n=>n.m)),low=m<55,up=!low&&m<60?12:0;for(const n of r){n.h=low?'L':'R';n.m+=up}}
 T.forEach(n=>out.push({m:n.m,b:n.b,l:n.e-n.b,h:n.h,p:'t',a:n.a}));
 bars.forEach((x,i)=>{const s=x.beat,e=ends[i];if(e<=s)return;let R=0,L=0;for(const n of T){const o=Math.min(e,n.e)-Math.max(s,n.b);if(o>0){if(n.h==='L')L+=o;else R+=o}}const third=x.minor?3:4,add=(ms,h,p)=>ms.forEach(m=>out.push({m,b:s,l:e-s,h,p,a:.5}));
  if(Math.max(R,L)<Math.min(1,(e-s)/4)){const busy=T.some(n=>n.h==='R'&&n.b<e&&n.e>s);add([48+x.r],'L','b');if(!busy)add([60+x.r,60+x.r+third,67+x.r],'R','c')}
  else if(L>R)add([60+x.r,60+x.r+third,67+x.r],'R','c');
  else{const over=T.filter(n=>n.b<e&&n.e>s);let r=48+x.r>55?36+x.r:48+x.r;if(r-12>=40&&over.some(n=>n.m<=r+7))r-=12;const used=new Set(over.map(n=>n.m));add([r,r+third,r+7].filter(m=>!used.has(m)),'L','c')}});
 return out.map(n=>{const t=G.t(n.b);return {...n,t,d:Math.max(.05,G.t(n.b+n.l)-t)}}).filter(n=>n.t<len&&n.t>-.5).sort((a,b)=>a.t-b.t||a.m-b.m)}
const api={make,grid,snap,line};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HANDPART=api;
})(typeof window!=='undefined'?window:globalThis);
