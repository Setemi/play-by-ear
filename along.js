'use strict';
/* Play along: one full-screen player for every recording, whether the app transcribed it or it is the excerpt of a song in Your music (excerpts.js).
   While the song plays, the screen shows the chord now, the chord after it (smaller and grey), the beat, and the piano part falling onto the keys: blue for the left hand, amber for the right (part.js; Temi asked for both hands on 2 January 2027). No other labels, frames or instructions while playing. The one signal is the beat before a change, which turns amber. Bars, notes about the song and everything else wait until the music stops.
   Chords, count, loop and takes follow the recording's own clock (src.currentTime), never the wall clock, so a source that buffers stays in step.

   ALONG.open(model). The model:
     title, by, note (one line under the title, HTML), link [text, url]
     bars [{t, beat, beats, r, minor}]   chord of each bar: t in seconds, beat on the grid, r = root 0 to 11
     times [seconds of every beat]; len; meter (beats in a bar); down (the beat that is a 1); key {home, minor, tonic}
     makeSrc()  an object with currentTime, playbackRate, muted, ended, paused, play(), pause(). An Audio element fits.
     again      true when the recording should go round by itself (short excerpts)
     notes      optional, the notes the app heard; the tune among them goes into the piano part
     ref        {k:'ex'|'rec', id} so that a take can find its recording again
     onClose()  */
const ALONG=(()=>{
const LS=(k,d)=>{try{return localStorage.getItem('pbe-al-'+k)??d}catch(e){return d}},SV=(k,v)=>{try{localStorage.setItem('pbe-al-'+k,v)}catch(e){}};
const PC=m=>((m%12)+12)%12;
let M=null,el=null,src=null,mode=null,raf=0,rate=1,loop=null,half=null,pass=0,cur=-1,marks=[],seen=new Set,recent=[],G=null,clicked='',cin=null,rest=null,take=null,sent=new Set,lastBeat='',run=0,draft=null,part=[],paused=false,due=0,done=new Set,shown='';
const yes=(k,d)=>LS(k,'')===''?d:LS(k,'')==='1';
/* What is heard: the song, and the piano part hand by hand. */
const opt={click:LS('click','1')==='1',song:true,R:null,L:null,fall:LS('fall','1')==='1'};
const hears=h=>opt[h]==null?MIDI.outs.length>0:opt[h];
const q=s=>el&&el.querySelector(s);
/* The beat grid: beat number at a time, and the time of a beat. */
function grid(times){const n=times.length,per=n>1?(times[n-1]-times[0])/(n-1):.5;
 return {per,b(t){if(t<times[0])return (t-times[0])/per;if(t>=times[n-1])return n-1+(t-times[n-1])/per;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(times[m]<=t)lo=m;else hi=m}return lo+(t-times[lo])/(times[hi]-times[lo])},
  t(b){if(b<=0)return times[0]+b*per;if(b>=n-1)return times[n-1]+(b-n+1)*per;const i=Math.floor(b);return times[i]+(b-i)*(times[i+1]-times[i])}}}
const same=(a,b)=>!!a&&!!b&&a.r===b.r&&!!a.minor===!!b.minor;
const name=x=>TX.pcName(x.r,M.key,x),full=x=>name(x)+(x.minor?' minor':'');
const tri=x=>[60+x.r,60+x.r+(x.minor?3:4),67+x.r],pcs=x=>tri(x).map(PC);
const endOf=i=>M.bars[i+1]?M.bars[i+1].t:Math.min(M.len,G.t(M.bars[i].beat+(M.bars[i].beats||M.meter)));
/* Where the music goes round: the bars the player chose, or the whole excerpt. */
const ring=()=>loop||(M.again?[0,M.bars.length-1]:null);
const after=i=>{const r=ring();return r&&i===r[1]?r[0]:i+1};
/* ---------- the screen ---------- */
const chip=(id,t,on,title)=>`<button id="${id}" class="tg" aria-pressed="${!!on}" title="${title}">${t}</button>`;
function draw0(){
 el.innerHTML=`<header><button id="alx" aria-label="Leave the play-along">${IC.x}</button><div class="alt"><b>${esc(M.title)}</b><span>${M.note||esc(M.by||'')}</span></div>${M.act?`<button id="alact">${esc(M.act[0])}</button>`:''}${M.link?`<a href="${esc(M.link[1])}" target="_blank" rel="noopener">${esc(M.link[0])}</a>`:''}</header>
 <div class="alm"><div id="alvid"></div><div class="alch"><b id="alc" aria-label="The chord now"></b><b id="aln" aria-label="The next chord"></b></div></div>
 <div id="alb" aria-label="The beat">${[...Array(M.meter)].map((_,i)=>`<i>${i+1}</i>`).join('')}</div>
 <div id="albars" role="group" aria-label="The bars. Tap one to start a loop, and another to end it.">${M.bars.map((x,i)=>`<button class="bc" data-b="${i}"><b>${TX.chordShort(x,M.key)}</b><small>bar ${i+1}</small></button>`).join('')}</div>
 <p id="als" role="status"></p>
 <canvas id="alf" aria-hidden="true"></canvas>
 <footer><button class="go" id="alp">Play</button><button id="alstop">Stop</button><button id="alrec"><i></i><span>Record me</span></button>
  <span class="altempo"><button id="alsl" aria-label="Slower">−</button><b id="alsp"></b><button id="alfa" aria-label="Faster">+</button></span>
  <span class="alhear" role="group" aria-label="What you hear"><small>Hear</small>${chip('tgs','Song',opt.song,'The recording itself')}${chip('tgL','Left hand',hears('L'),'The app plays the left hand of the piano part')}${chip('tgR','Right hand',hears('R'),'The app plays the right hand of the piano part')}</span>
  <button id="altk" hidden>My recordings</button><button id="alo" aria-expanded="false" aria-controls="alopt">Options</button></footer>
 <div id="alopt" hidden>${chip('tgc','Click on each beat',opt.click,'Higher on 1')}${chip('tgf','Falling notes',opt.fall,'The piano part falls onto the keys')}</div>
 <div id="alpanel" hidden></div>`;
 q('#alo').onclick=()=>{const o=q('#alopt');o.hidden=!o.hidden;q('#alo').setAttribute('aria-expanded',!o.hidden);q('#alpanel').hidden=true};
 q('#alx').onclick=close;if(M.act)q('#alact').onclick=()=>{const f=M.act[1];setLeave(null);shut();T=60;relabel();f()};q('#alp').onclick=()=>mode?(mode==='rec'?halt():pause()):start('play');q('#alstop').onclick=()=>halt();q('#alrec').onclick=()=>{halt();start('rec')};
 const sp=d=>{const list=M.rates||[.4,.5,.6,.7,.75,.8,.9,1,1.1,1.2],i=list.reduce((b,x,j)=>Math.abs(x-rate)<Math.abs(list[b]-rate)?j:b,0);rate=list[Math.max(0,Math.min(list.length-1,i+d))];if(src)src.playbackRate=rate;speed()};q('#alsl').onclick=()=>sp(-1);q('#alfa').onclick=()=>sp(1);
 const tg=(id,f)=>{const b=q('#'+id);if(b)b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);f(on)}};
 tg('tgc',on=>{opt.click=on;SV('click',on?1:0)});tg('tgs',on=>{opt.song=on;if(src)src.muted=!on});for(const h of ['L','R'])tg('tg'+h,on=>{opt[h]=on;SV('hear'+h,on?1:0);if(!on)hush();due=src?src.currentTime:0});
 tg('tgf',on=>{opt.fall=on;SV('fall',on?1:0);el.classList.toggle('fall',on);size();fall(src?src.currentTime:0)});
 q('#albars').onclick=e=>{const b=e.target.closest('[data-b]');if(b)pick(+b.dataset.b)};
 q('#altk').onclick=()=>{const p=q('#alpanel');q('#alopt').hidden=true;q('#alo').setAttribute('aria-expanded',false);if(p.hidden)takes(draft);else p.hidden=true};
 speed();face(ring()?ring()[0]:0,-1);chips();status();count()}
const speed=()=>{q('#alsp').innerHTML=`${Math.round(rate*100)}%<small>${Math.round(60/G.per*rate)} beats a minute</small>`};
/* A tap starts a loop, a second tap ends it, and a third begins again. */
function pick(i){if(half!=null&&i>=half){loop=[half,i];half=null}else{half=i;loop=null}chips();status();if(!mode)face(loop?loop[0]:i,-1)}
function chips(){const r=loop||(half!=null?[half,half]:null);q('#albars').querySelectorAll('.bc').forEach((c,i)=>{c.classList.toggle('in',!!r&&i>=r[0]&&i<=r[1]);c.classList.toggle('cur',i===cur);['ok','near','miss'].forEach(k=>c.classList.toggle(k,marks[i]===k))})}
function status(t){const s=q('#als');if(!s)return;if(t){s.innerHTML=t;return}
 const m=marks.filter(Boolean),got=m.length?` You played the whole chord in ${m.filter(x=>x==='ok').length} of ${m.length} bars. Green means the whole chord, amber means part of it, and red means none of it.`:'';
 s.innerHTML=mode?''
  :half!=null?`The loop starts at bar ${half+1}. Now tap the bar where it should end.`:loop?`Looping ${loop[0]===loop[1]?'bar '+(loop[0]+1):'bars '+(loop[0]+1)+' to '+(loop[1]+1)}.${got} <button class="sm" id="alall">Play all of it</button>`:`To repeat a part, tap its first bar, then its last bar.${got}`;
 const b=q('#alall');if(b)b.onclick=()=>{loop=half=null;chips();status()}}
/* The chord now and the next different one. */
function face(i,b){const x=M.bars[i];if(!x){q('#alc').textContent='';q('#aln').textContent=M.bars[0]?full(M.bars[0]):'';return}
 let n=after(i),guard=0;while(M.bars[n]&&same(M.bars[n],x)&&guard++<M.bars.length)n=after(n);
 const y=M.bars[n]&&!same(M.bars[n],x)?M.bars[n]:null;el._next=y?{n}:null;q('#alc').textContent=full(x);q('#aln').textContent=y?full(y):'';
 if(mode)return;const box=q('#albars'),c=box.children[i];if(c)box.scrollTo({left:c.offsetLeft-box.offsetLeft-c.offsetWidth-8,behavior:b<0?'auto':'smooth'})}
/* The beat. On the last one before a change it turns amber. While the app counts in, the first chord waits in grey. */
function count(k,left){const soon=left!=null&&left<=1;[...q('#alb').children].forEach((c,i)=>{c.className=i===k?(soon?'on last':'on'):''});q('.alch').classList.toggle('soon',soon);q('.alch').classList.toggle('wait',!!cin)}
/* The keys of the piano part at this moment, each in the colour of its hand. */
function light(t){const on=[];for(const n of part){if(n.t>t+.03)break;if(n.t+Math.max(.09,n.d*.94)>t)on.push(n)}const s=on.map(n=>n.h+n.m).join();if(s===shown)return;shown=s;lit.clear();litL.clear();on.forEach(n=>(n.h==='L'?litL:lit).set(n.m,1));paint()}
/* The piano part falling onto the keys. The lower edge of the picture is now. */
let cv=null,keysAt=null;
/* The keys on the screen are the ones the part needs. */
function reach(){const w=$('#kw'),L=part.map(n=>n.m);if(!w||!L.length||w.scrollWidth<=w.clientWidth)return;const a=KE[Math.max(LO,Math.min(...L))],b=KE[Math.min(HI,Math.max(...L))];if(a&&b)w.scrollLeft=(a.offsetLeft+b.offsetLeft+b.offsetWidth-w.clientWidth)/2}
function size(){cv=q('#alf');keysAt=null;if(!cv||!opt.fall||!mode)return;reach();cv.width=Math.round(cv.clientWidth*devicePixelRatio);cv.height=Math.round(cv.clientHeight*devicePixelRatio);const o=cv.getBoundingClientRect();keysAt={};for(const m in KE){const r=KE[m].getBoundingClientRect();keysAt[m]=[(r.left-o.left)*devicePixelRatio,r.width*devicePixelRatio]}}
function fall(t){if(!cv||!keysAt||!opt.fall||!mode)return;const W=cv.width,H=cv.height,g=cv.getContext('2d'),px=devicePixelRatio,css=getComputedStyle(document.body),secs=G.per*M.meter*1.5,pps=H/secs;g.clearRect(0,0,W,H);
 const b0=Math.ceil(G.b(t)),r=ring();g.textAlign='left';for(let b=b0;G.t(b)<t+secs;b++){const y=H-(G.t(b)-t)*pps,one=bars1.has(b);g.fillStyle=css.getPropertyValue('--line');g.globalAlpha=one?1:.45;g.fillRect(0,y-(one?1:.5)*px,W,(one?2:1)*px)}g.globalAlpha=1;
 g.font=`700 ${13*px}px "Instrument Sans",sans-serif`;g.textAlign='center';
 for(const n of part){if(n.t>t+secs)break;const end=n.t+Math.max(.12,n.d*.94);if(end<t)continue;if(r&&(n.t>=endOf(r[1])-.02||n.t<M.bars[r[0]].t-.05))continue;const k=keysAt[n.m];if(!k)continue;const y1=Math.min(H,H-(n.t-t)*pps),y0=Math.max(0,H-(end-t)*pps),pad=(n.p==='t'?1:2)*px,x=k[0]+pad,w=k[1]-2*pad,now=n.t<=t+.03;
  g.fillStyle=n.h==='L'?'#4f9bd9':'#f2b552';g.globalAlpha=now?1:n.p==='t'?.95:.62;g.beginPath();g.roundRect(x,y0,w,Math.max(3*px,y1-y0-px),Math.min(7*px,w/2));g.fill();g.globalAlpha=1;
  if(y1-y0>17*px){g.fillStyle='#0f1d2b';g.fillText(TX.pcName(PC(n.m),M.key,barAt(n.b)),x+w/2,y1-6*px)}}}
let bars1=new Set;const barAt=b=>{let x=null;for(const y of M.bars){if(y.beat<=b+.01)x=y;else break}return x||undefined};
/* The app plays the hands that are switched on, a little ahead of time so that they land with the song. */
function playPart(t){if(take)return;const ahead=(.18+lag())*rate;for(const n of part){if(n.t>t+ahead)break;if(n.t<t-.03||n.t<due-.03)continue;const id=pass+'.'+n.h+n.m+'.'+n.b;if(done.has(id))continue;const r=ring();if(r&&(n.t>=endOf(r[1])-.02||n.t<M.bars[r[0]].t-.05))continue;done.add(id);if(!hears(n.h))continue;tone(n.m,ac.currentTime+Math.max(.005,(n.t-t)/rate-lag()),Math.max(.12,n.d/rate*.95),n.p==='t'?.72:.34,n.h)}}
/* ---------- playing ---------- */
const lag=()=>outLag();
function clickAt(sec,hi){idle(4);click(ac.currentTime+Math.max(0,sec-lag()),hi)}
/* Pause holds the place; Play goes on from there. While the app is still counting in, Play counts again. */
function pause(){if(!mode)return;if(paused){paused=false;el.classList.remove('paused');q('#alp').textContent='Pause';if(cin||!src){const m=mode,t=take;run++;cin=null;start(m,t);return}due=src.currentTime;clicked='';src.playbackRate=rate;const p=src.play();if(p&&p.catch)p.catch(()=>{});const me=run;raf=requestAnimationFrame(frame.bind(null,me));return}
 paused=true;cancelAnimationFrame(raf);if(src)src.pause();hush();el.classList.add('paused');q('#alp').textContent='Play';done=new Set;if(cin){lastBeat='';count()}else if(src){shown='';light(src.currentTime);fall(src.currentTime)}}
async function start(what,tk){const me=++run;paused=false;el.classList.remove('paused');hush();audio();take=tk||null;marks=[];seen=new Set;pass=0;cur=-1;clicked='';sent=new Set;rest=null;
 if(tk){loop=tk.along.loop||null;half=null;rate=tk.along.rate||1;if(src)src.playbackRate=rate;speed()}
 if(half!=null){loop=[half,half];half=null}
 mode=what;el.classList.toggle('rec',what==='rec');el.classList.add('run');q('#alp').textContent=what==='rec'?'Stop':'Pause';done=new Set;due=0;shown='';requestAnimationFrame(()=>{if(me===run){size();fall(M.bars[ring()?ring()[0]:0]?.t||0)}});q('#alopt').hidden=true;q('#alo').setAttribute('aria-expanded',false);q('#alpanel').hidden=true;chips();status();
 const i0=ring()?ring()[0]:0,at=M.bars[i0]?M.bars[i0].t:0;
 try{if(!src)src=M.makeSrc();src.playbackRate=rate;src.muted=true;const p=src.play();if(p&&p.then)await p;src.pause()}catch(e){if(me!==run)return;if(M.retry&&!M.tried){M.tried=true;status('Fetching the recording again…');try{await M.retry();src=null;if(me===run){mode=null;start(what,tk)}return}catch(x){}}halt();status(M.failed||'The browser could not play this recording. Check the connection, and press Play again.');return}
 if(me!==run)return;src.currentTime=at;
 if(what==='rec')TAKES.start(M.title,clock);
 recent=[];let before=[];setKeys(ms=>{ms.forEach(m=>{seen.add(PC(m));if(!before.includes(m))recent.push([PC(m),performance.now()])});before=[...ms];recent=recent.slice(-12)});
 face(i0,-1);if(!take&&M.bars[i0])light(at+.02);
 /* One bar of counting before the song comes in. */
 await ready();if(me!==run)return;const b=G.per/rate,n=M.meter,t0=performance.now()+120;cin={end:t0+n*b*1000,at,i:i0};for(let k=0;k<n;k++)clickAt(.12+k*b,k===0);
 const tick=()=>{if(me!==run)return;const now=performance.now();if(now<cin.end-15){const k=Math.max(0,Math.min(n-1,Math.floor((now-t0)/1000/b)));const s='c'+k;if(s!==lastBeat){lastBeat=s;count(k,null)}fall(at-(cin.end-now)/1000*rate);raf=requestAnimationFrame(tick);return}
  cin=null;src.muted=!opt.song;src.playbackRate=rate;const p=src.play();if(p&&p.catch)p.catch(()=>{});raf=requestAnimationFrame(frame.bind(null,me))};raf=requestAnimationFrame(tick)}
/* A new bar begins with the keys still held, and with the notes struck in the half beat before it, because a chord is often a little early. */
const carry=()=>new Set([...[...held].map(PC),...recent.filter(x=>performance.now()-x[1]<G.per*500/rate).map(x=>x[0])]);
/* The place in the song, for a take: how many times round, and the second of the recording. */
const clock=()=>({p:pass,s:cin?cin.at-Math.max(0,cin.end-performance.now())/1000*rate:src?src.currentTime:0});
function judge(i){if(i<0||!M.bars[i]||!MIDI.n||mode==='take')return;const n=pcs(M.bars[i]).filter(p=>seen.has(p)).length;marks[i]=n===3?'ok':n?'near':'miss'}
function frame(me){if(me!==run||!src)return;raf=requestAnimationFrame(frame.bind(null,me));const r=ring(),t=src.currentTime;
 if(src.ended&&!r){halt();return}
 if(r){const A=M.bars[r[0]].t,Z=endOf(r[1]);if(src.ended||t>=Z-.015||t<A-.3){if(t>=Z-.015||src.ended){judge(cur);pass++;if(take&&pass>take.along.passes){halt();return}}seen=carry();cur=-1;done=new Set;due=A;src.currentTime=A;if(src.paused||src.ended){const p=src.play();if(p&&p.catch)p.catch(()=>{})}chips();return}}
 let i=-1;for(let j=0;j<M.bars.length;j++){if(M.bars[j].t<=t+.04&&!(r&&j>r[1]))i=j;else break}
 if(i!==cur){judge(cur);seen=carry();cur=i;const x=M.bars[i];if(x)face(i,0);chips();if(mode==='play')status()}
 const b=G.b(t+.04),fb=Math.floor(b),x=M.bars[i];
 if(x){const k=inBar(x,fb);let left=null;const nx=el._next;if(nx){const r2=ring(),Zb=r2?G.b(endOf(r2[1])):0;left=nx.n>i?M.bars[nx.n].beat-fb:Math.round(Zb)-fb+(M.bars[nx.n].beat-M.bars[r2[0]].beat)}const s=i+'.'+fb;if(s!==lastBeat){lastBeat=s;count(k,left)}}
 if(opt.click){const nb=Math.ceil(G.b(t)+.02),tb=G.t(nb),Z=r?endOf(r[1]):M.len,id=pass+'.'+nb,wait=(tb-t)/rate;if(wait<.16+lag()&&clicked!==id){clicked=id;if(tb<Z+.03){const d=tb>=Z-.03&&r?0:bars1.has(nb)?0:1;clickAt(wait,d===0)}}}
 if(take)mine(t);else light(t);fall(t);playPart(t);
 if(take&&!r&&t>take.along.end+1.5)halt()}
/* Which beat of its bar. A chord that comes in the middle of a bar knows its place (at); older recordings count from the first 1. */
const inBar=(x,fb)=>{const k=x.at!=null?fb-x.beat+x.at:fb-M.down;return ((k%M.meter)+M.meter)%M.meter};
/* The player's own notes, placed where they were played. */
function mine(t){for(const n of take.notes){if(n.p!==pass||n.s==null)continue;const w=(n.s-t)/rate,id=n.p+'.'+n.s+'.'+n.m;if(w>.3||w<-.25||sent.has(id))continue;sent.add(id);const wait=Math.max(0,w),d=Math.max(.08,(n.sd||.3)/rate);tone(n.m,ac.currentTime+Math.max(.005,wait-lag()),d,.35+.6*(n.v||.6),n.m<60?'L':'R');
  const S=n.m<60?litL:lit;timers.push(setTimeout(()=>{S.set(n.m,(S.get(n.m)||0)+1);paint()},wait*1000),setTimeout(()=>{const c=(S.get(n.m)||1)-1;c>0?S.set(n.m,c):S.delete(n.m);paint()},(wait+d)*1000))}}
function halt(){const was=mode;run++;paused=false;cancelAnimationFrame(raf);mode=null;cin=null;lastBeat='';if(src)src.pause();hush();setKeys(null);if(was&&was!=='take')judge(cur);if(was==='take'){opt.song=true;const b=q('#tgs');if(b)b.setAttribute('aria-pressed',true)}
 const mine1=take;take=null;if(el){el.classList.remove('rec','run','paused');q('#alp').textContent='Play';face(Math.max(0,cur),-1);chips();count();status()}
 if(was==='rec'){const L=loop&&[...loop],R=rate,m=M;TAKES.stop(t=>({along:{...M.ref,loop:L,rate:R,passes:Math.max(0,...t.notes.map(n=>n.p||0)),end:Math.max(0,...t.notes.map(n=>(n.s||0)+(n.sd||0)))}}),true).then(t=>{if(M!==m||!el)return;if(t){draft=t;takes(t)}else status('Nothing was played, so no recording was kept. Play on the piano with the cable in, or on the keys below.')}).catch(()=>{if(M===m&&el)status('The recording could not be kept on this device.')})}
 else if(was==='take'&&mine1&&el)takes(mine1)}
/* ---------- takes ---------- */
const forMe=async()=>(await TAKES.all()).filter(t=>t.along&&t.along.k===M.ref.k&&t.along.id===M.ref.id);
/* What was just played is heard at once, and is kept only when the player says so. fresh = a take to put first; 0 = only count them. */
async function takes(fresh){const m=M,kept=await forMe();if(M!==m||!el)return;q('#altk').hidden=!kept.length&&!draft;q('#altk').textContent=kept.length?`My recordings (${kept.length})`:'My recording';if(fresh===0)return;
 const L=draft?[draft,...kept]:kept,p=q('#alpanel');p.hidden=!L.length;if(!L.length)return;if(fresh&&!draft)L.sort((a,b)=>(b.id===fresh.id)-(a.id===fresh.id));
 const row=t=>`<div class="tk"><div><b>${t===draft?'What you just played':new Date(t.at).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</b><small>${t.along.loop?`Bars ${t.along.loop[0]+1} to ${t.along.loop[1]+1}`:'From the beginning'}, ${Math.round(t.along.rate*100)}% speed</small></div><button data-w="${t.id}">Hear it with the song</button><button data-o="${t.id}">Hear only my piano</button>${t===draft?'<button class="go" id="tkk">Keep</button><button id="tkn">Discard</button>':`<button data-d="${t.id}">Delete</button>`}</div>`;
 p.innerHTML=`<div class="tkh"><h2>${draft?'Keep this recording?':'Your recordings of this song'}</h2><button id="tkx" aria-label="Close">${IC.x}</button></div><div class="tks">${L.map(row).join('')}</div>`;q('#tkx').onclick=()=>{p.hidden=true};
 const k=q('#tkk');if(k){k.onclick=async()=>{const t=draft;try{await TAKES.put(t);draft=null;takes(t)}catch(e){status('The recording could not be kept on this device.')}};q('#tkn').onclick=()=>{draft=null;p.hidden=true;takes(0)}}
 const by=id=>L.find(t=>t.id===id),go1=(id,song)=>{const t=by(id);halt();opt.song=song;q('#tgs').setAttribute('aria-pressed',song);start('take',t)};
 p.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>go1(b.dataset.w,true));p.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>go1(b.dataset.o,false));p.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{await TAKES.del(b.dataset.d);takes()})}
/* ---------- in and out ---------- */
function open(model){if(el)shut();M=model;G=grid(M.times);M.meter=M.meter||4;M.down=M.down||0;loop=half=null;marks=[];cur=-1;src=null;rate=1;draft=null;opt.song=true;for(const h of ['L','R'])opt[h]=yes('hear'+h,LS('chords','')===''?null:LS('chords','')==='1');
 part=HANDPART.make(M);bars1=new Set(M.bars.filter(x=>x.at!=null?x.at===0:(x.beat-M.down)%M.meter===0).map(x=>x.beat));
 const main=$('#main'),top=main.scrollTop;main.scrollTop=0;el=document.createElement('div');el.id='al';if(opt.fall)el.className='fall';el._top=top;main.appendChild(el);document.body.classList.add('alongon');focusOn(true,M.title);$('#dock').hidden=false;T=home(M.key.home);relabel();dockSet(false);centre();draw0();reach();takes(0);setLeave(()=>{const f=M&&M.onGone;shut();f&&f()})}
function shut(){if(!el)return;halt();src=null;const top=el._top;el.remove();el=null;M=null;document.body.classList.remove('alongon');$('#main').scrollTop=top}
function close(){const f=M&&M.onClose;setLeave(null);shut();T=60;relabel();f?f():back()}
/* ---------- the songs of Your music ---------- */
const EX=id=>window.EXCERPTS&&EXCERPTS[id];
function excerpt(id){const e=EX(id),s=SONGS.find(x=>x.id===id)||PROJ.find(x=>x.id===id);if(!e||!s)return null;let url=e.u;
 return {title:s.t,by:s.by,key:e.key,bars:e.bars.map(([t,beat,beats,r,minor])=>({t,beat,beats,r,minor:!!minor})),times:e.times,len:e.len,meter:e.meter,down:e.down,again:true,ref:{k:'ex',id},
  note:`The original recording, ${Math.round(e.len)}-second excerpt. ${e.by==='chart'?'Chords from the song page.':'Chords heard by the app, so check them with your ear.'}`,link:['Full song on Apple Music',e.v],
  makeSrc(){const a=new Audio();a.preload='auto';a.src=url;return a},
  /* Apple renames its previews now and then: ask for the current address once. */
  async retry(){const r=await fetch('https://itunes.apple.com/lookup?country=CA&id='+e.id),j=await r.json(),u=j.results&&j.results[0]&&j.results[0].previewUrl;if(!u)throw new Error('none');url=u},
  failed:'The excerpt could not be loaded. It streams from Apple, so the tablet has to be online. Press Play to try again.'}}
/* 'rec:' and the id of a transcribed recording opens that song with its own sound (tx.js). */
SCREENS.along=id=>{if(/^rec:/.test(id))return TX.openRec(id.slice(4));const m=excerpt(id);if(!m)return go('song',id);V.innerHTML='';open(m)};
/* A take from the Piano page, heard with its song. */
async function openTake(t){if(t.along.k==='ex')go('along',t.along.id);else go('along','rec:'+t.along.id)}
const button=(id,cls='go')=>EX(id)?`<button class="${cls}" data-go="along" data-a="${id}">Play along with the original</button>`:'';
addEventListener('resize',()=>{if(el&&mode){size();fall(src?src.currentTime:0)}});
addEventListener('keydown',e=>{if(el&&mode&&mode!=='rec'&&e.code==='Space'&&!/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)){e.preventDefault();pause()}});
return {open,close,excerpt,button,openTake,has:id=>!!EX(id),get state(){return {part,paused,opt,mode,rate,loop,pass,cur,marks,src,take,M,cin}}}})();
window.ALONG=ALONG;
