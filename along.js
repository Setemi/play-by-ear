'use strict';
/* Play along: one full-screen player for every recording, whether the app transcribed it or it is the excerpt of a song in Your music (excerpts.js).
   The current chord, the next one, the count, the bars and the controls fit on one screen above the keys, so nothing has to be scrolled while playing.
   Chords, count, loop and takes follow the recording's own clock (src.currentTime), never the wall clock, so a source that buffers stays in step.

   ALONG.open(model). The model:
     title, by, note (one line under the title, HTML), link [text, url]
     bars [{t, beat, beats, r, minor}]   chord of each bar: t in seconds, beat on the grid, r = root 0 to 11
     times [seconds of every beat]; len; meter (beats in a bar); down (the beat that is a 1); key {home, minor, tonic}
     makeSrc()  an object with currentTime, playbackRate, muted, ended, paused, play(), pause(). An Audio element fits.
     again      true when the recording should go round by itself (short excerpts)
     notes      optional, the notes the app heard; draw(t) lights them, called on every frame while "heard notes" is chosen
     ref        {k:'ex'|'rec', id} so that a take can find its recording again
     onClose()  */
const ALONG=(()=>{
const LS=(k,d)=>{try{return localStorage.getItem('pbe-al-'+k)??d}catch(e){return d}},SV=(k,v)=>{try{localStorage.setItem('pbe-al-'+k,v)}catch(e){}};
const PC=m=>((m%12)+12)%12;
let M=null,el=null,src=null,mode=null,raf=0,rate=1,loop=null,half=null,pass=0,cur=-1,marks=[],seen=new Set,recent=[],G=null,clicked='',cin=null,rest=null,take=null,sent=new Set,lastBeat='',run=0;
const opt={click:LS('click','1')==='1',chords:LS('chords','')===''?null:LS('chords','')==='1',song:true,show:'chord'};
const q=s=>el&&el.querySelector(s);
/* The beat grid: beat number at a time, and the time of a beat. */
function grid(times){const n=times.length,per=n>1?(times[n-1]-times[0])/(n-1):.5;
 return {per,b(t){if(t<times[0])return (t-times[0])/per;if(t>=times[n-1])return n-1+(t-times[n-1])/per;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(times[m]<=t)lo=m;else hi=m}return lo+(t-times[lo])/(times[hi]-times[lo])},
  t(b){if(b<=0)return times[0]+b*per;if(b>=n-1)return times[n-1]+(b-n+1)*per;const i=Math.floor(b);return times[i]+(b-i)*(times[i+1]-times[i])}}}
const same=(a,b)=>!!a&&!!b&&a.r===b.r&&!!a.minor===!!b.minor;
const name=x=>TX.pcName(x.r,M.key),full=x=>name(x)+(x.minor?' minor':'');
const tri=x=>[60+x.r,60+x.r+(x.minor?3:4),67+x.r],pcs=x=>tri(x).map(PC);
const num=x=>{const d=TX.degreeOf(x,M.key);return d==null?'outside the key':'chord '+(d===13?'3 made major':d)};
const spell=x=>`<span class="lh">Left: ${name(x)}</span><span class="rh">Right: ${tri(x).map(m=>TX.pcName(PC(m),M.key)).join(' ')}</span>`;
const endOf=i=>M.bars[i+1]?M.bars[i+1].t:Math.min(M.len,G.t(M.bars[i].beat+(M.bars[i].beats||M.meter)));
/* Where the music goes round: the bars the player chose, or the whole excerpt. */
const ring=()=>loop||(M.again?[0,M.bars.length-1]:null);
const after=i=>{const r=ring();return r&&i===r[1]?r[0]:i+1};
/* ---------- the screen ---------- */
const chip=(id,t,on,title)=>`<button id="${id}" class="tg" aria-pressed="${!!on}" title="${title}">${t}</button>`;
function draw0(){
 el.innerHTML=`<header><button id="alx" aria-label="Leave the play-along">${IC.x}</button><div class="alt"><b>${esc(M.title)}</b><span>${M.note||esc(M.by||'')}</span></div>${M.link?`<a href="${esc(M.link[1])}" target="_blank" rel="noopener">${esc(M.link[0])}</a>`:''}</header>
 <div class="alm"><div id="alvid"></div>
  <section class="alnow" aria-label="The chord to play now"><span class="eyebrow" id="alv">First chord, play on 1</span><b id="alc"></b><small id="ald"></small></section>
  <section class="alnext" aria-label="The next chord"><span class="eyebrow" id="alw">Next</span><b id="aln"></b><small id="alnd"></small></section></div>
 <div id="alb" aria-label="The count" style="--n:${M.meter}">${[...Array(M.meter)].map((_,i)=>`<i>${i+1}</i>`).join('')}</div>
 <div id="albars" role="group" aria-label="The bars. Tap one to start a loop, and another to end it.">${M.bars.map((x,i)=>`<button class="bc" data-b="${i}"><b>${TX.chordShort(x,M.key)}</b><small>bar ${i+1}</small></button>`).join('')}</div>
 <p id="als" role="status"></p>
 <footer><button class="go" id="alp">Play</button><button id="alrec"><i></i>Record me</button>
  <span class="altempo"><button id="alsl" aria-label="Slower">−</button><b id="alsp"></b><button id="alfa" aria-label="Faster">+</button></span>
  ${chip('tgc','Click',opt.click,'A click on every beat, higher on 1')}${chip('tgs','Song',true,'The recording itself')}${chip('tgh','Chords',opt.chords,'The app plays each chord with you')}
  ${M.notes?chip('tgn','Heard notes',false,'Light the notes the app heard instead of the chord'):''}
  <button id="altk" hidden>My recordings</button></footer>
 <div id="alpanel" hidden></div>`;
 q('#alx').onclick=close;q('#alp').onclick=()=>mode?halt():start('play');q('#alrec').onclick=()=>{if(mode==='rec')halt();else{halt();start('rec')}};
 const sp=d=>{const list=M.rates||[.4,.5,.6,.7,.75,.8,.9,1,1.1,1.2],i=list.reduce((b,x,j)=>Math.abs(x-rate)<Math.abs(list[b]-rate)?j:b,0);rate=list[Math.max(0,Math.min(list.length-1,i+d))];if(src)src.playbackRate=rate;speed()};q('#alsl').onclick=()=>sp(-1);q('#alfa').onclick=()=>sp(1);
 const tg=(id,f)=>{const b=q('#'+id);if(b)b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);f(on)}};
 tg('tgc',on=>{opt.click=on;SV('click',on?1:0)});tg('tgs',on=>{opt.song=on;if(src)src.muted=!on});tg('tgh',on=>{opt.chords=on;SV('chords',on?1:0)});
 tg('tgn',on=>{opt.show=on?'notes':'chord';lit.clear();litL.clear();paint();if(!on&&M.bars[cur])light(M.bars[cur])});
 q('#albars').onclick=e=>{const b=e.target.closest('[data-b]');if(b)pick(+b.dataset.b)};
 q('#altk').onclick=()=>{const p=q('#alpanel');if(p.hidden)takes();else p.hidden=true};
 speed();face(ring()?ring()[0]:0,-1);chips();status();count()}
const speed=()=>{q('#alsp').innerHTML=`${Math.round(rate*100)}%<small>${Math.round(60/G.per*rate)} beats a minute</small>`};
/* A tap starts a loop, a second tap ends it, and a third begins again. */
function pick(i){if(half!=null&&i>=half){loop=[half,i];half=null}else{half=i;loop=null}chips();status();if(!mode)face(loop?loop[0]:i,-1)}
function chips(){const r=loop||(half!=null?[half,half]:null);q('#albars').querySelectorAll('.bc').forEach((c,i)=>{c.classList.toggle('in',!!r&&i>=r[0]&&i<=r[1]);c.classList.toggle('cur',i===cur);['ok','near','miss'].forEach(k=>c.classList.toggle(k,marks[i]===k))})}
function status(t){const s=q('#als');if(!s)return;if(t){s.innerHTML=t;return}
 const m=marks.filter(Boolean),got=m.length?` You played the whole chord in ${m.filter(x=>x==='ok').length} of ${m.length} bars. Green means the whole chord, amber means part of it, and red means none of it.`:'';
 s.innerHTML=mode==='rec'?`<span class="recd"></span>Recording what you play${midi?' on the piano':'. Without the cable, only the keys on this screen are recorded'}. Press Stop recording when you have finished.`:mode==='take'?'This is your own playing with the song.'
  :half!=null?`The loop starts at bar ${half+1}. Now tap the bar where it should end.`:loop?`Looping ${loop[0]===loop[1]?'bar '+(loop[0]+1):'bars '+(loop[0]+1)+' to '+(loop[1]+1)}.${got} <button class="sm" id="alall">Play all of it</button>`:`To repeat a part, tap its first bar, then its last bar.${got}`;
 const b=q('#alall');if(b)b.onclick=()=>{loop=half=null;chips();status()}}
/* The two chords, and how long until the change. */
function face(i,b){const x=M.bars[i];if(!x){q('#alc').textContent='';q('#ald').textContent='';q('#aln').textContent=M.bars[0]?full(M.bars[0]):'';return}
 q('#alc').textContent=full(x);q('#ald').innerHTML=`<em>${num(x)}</em>${spell(x)}`;
 let n=after(i),bars=1,guard=0;while(M.bars[n]&&same(M.bars[n],x)&&guard++<M.bars.length){n=after(n);bars++}
 const y=M.bars[n]&&!same(M.bars[n],x)?M.bars[n]:null;el._next=y?{n,bars}:null;
 q('#aln').textContent=y?full(y):M.bars[after(i)]?'Same chord':'The end';q('#alnd').innerHTML=y?`<em>${num(y)}</em>${spell(y)}`:'';
 const box=q('#albars'),c=box.children[i];if(c)box.scrollTo({left:c.offsetLeft-box.offsetLeft-c.offsetWidth-8,behavior:b<0?'auto':'smooth'})}
function count(k,left){const cells=q('#alb').children;for(let i=0;i<cells.length;i++){cells[i].className=i===k?'on':i<k?'past':''}
 const soon=left!=null&&left<=1;if(soon&&cells[k])cells[k].classList.add('last');q('.alnext').classList.toggle('soon',!!soon);
 const nx=el._next;q('.alnow').classList.toggle('soon',!!cin&&k===M.meter-1);q('#alv').textContent=mode&&!cin?'Play now':cin?'First chord, play on '+(PC2(M.bars[cin.i].beat-M.down)+1):'First chord';
 q('#alw').textContent=left==null||!nx?'Next':soon?`Move now, play on ${PC2(M.bars[nx.n].beat-M.down)+1}`:left===2&&M.meter>2?'Decide now':left<=M.meter?`Next, in ${left} beats`:`Next, at bar ${nx.n+1}`}
function light(x){lit.clear();litL.clear();tri(x).forEach(m=>lit.set(m,1));litL.set(48+x.r,1);paint()}
/* ---------- playing ---------- */
const lag=()=>ac?(ac.outputLatency||ac.baseLatency||0):0;
function clickAt(sec,hi){idle(4);click(ac.currentTime+Math.max(0,sec-lag()),hi)}
async function start(what,tk){const me=++run;hush();audio();take=tk||null;marks=[];seen=new Set;pass=0;cur=-1;clicked='';sent=new Set;rest=null;
 if(tk){loop=tk.along.loop||null;half=null;rate=tk.along.rate||1;if(src)src.playbackRate=rate;speed()}
 if(half!=null){loop=[half,half];half=null}
 mode=what;el.classList.toggle('rec',what==='rec');el.classList.add('run');q('#alp').textContent='Stop';q('#alrec').lastChild.textContent=what==='rec'?'Stop recording':'Record me';q('#alpanel').hidden=true;chips();status();
 const i0=ring()?ring()[0]:0,at=M.bars[i0]?M.bars[i0].t:0;
 try{if(!src)src=M.makeSrc();src.playbackRate=rate;src.muted=true;const p=src.play();if(p&&p.then)await p;src.pause()}catch(e){if(me!==run)return;if(M.retry&&!M.tried){M.tried=true;status('Fetching the recording again…');try{await M.retry();src=null;if(me===run){mode=null;start(what,tk)}return}catch(x){}}halt();status(M.failed||'The browser could not play this recording. Check the connection, and press Play again.');return}
 if(me!==run)return;src.currentTime=at;
 if(what==='rec')TAKES.start(M.title,clock);
 recent=[];let before=[];setKeys(ms=>{ms.forEach(m=>{seen.add(PC(m));if(!before.includes(m))recent.push([PC(m),performance.now()])});before=[...ms];recent=recent.slice(-12)});
 face(i0,-1);if(opt.show==='chord'&&!take&&M.bars[i0])light(M.bars[i0]);
 /* One bar of counting before the song comes in. */
 await ready();if(me!==run)return;const b=G.per/rate,n=M.meter,t0=performance.now()+120;cin={end:t0+n*b*1000,at,i:i0};for(let k=0;k<n;k++)clickAt(.12+k*b,k===0);
 const tick=()=>{if(me!==run)return;const now=performance.now();if(now<cin.end-15){const k=Math.max(0,Math.min(n-1,Math.floor((now-t0)/1000/b)));const s='c'+k;if(s!==lastBeat){lastBeat=s;count(k,null)}raf=requestAnimationFrame(tick);return}
  cin=null;src.muted=!opt.song;src.playbackRate=rate;const p=src.play();if(p&&p.catch)p.catch(()=>{});raf=requestAnimationFrame(frame.bind(null,me))};raf=requestAnimationFrame(tick)}
/* A new bar begins with the keys still held, and with the notes struck in the half beat before it, because a chord is often a little early. */
const carry=()=>new Set([...[...held].map(PC),...recent.filter(x=>performance.now()-x[1]<G.per*500/rate).map(x=>x[0])]);
/* The place in the song, for a take: how many times round, and the second of the recording. */
const clock=()=>({p:pass,s:cin?cin.at-Math.max(0,cin.end-performance.now())/1000*rate:src?src.currentTime:0});
function judge(i){if(i<0||!M.bars[i]||!MIDI.n||mode==='take')return;const n=pcs(M.bars[i]).filter(p=>seen.has(p)).length;marks[i]=n===3?'ok':n?'near':'miss'}
function frame(me){if(me!==run||!src)return;raf=requestAnimationFrame(frame.bind(null,me));const r=ring(),t=src.currentTime;
 if(src.ended&&!r){halt();return}
 if(r){const A=M.bars[r[0]].t,Z=endOf(r[1]);if(src.ended||t>=Z-.015||t<A-.3){if(t>=Z-.015||src.ended){judge(cur);pass++;if(take&&pass>take.along.passes){halt();return}}seen=carry();cur=-1;src.currentTime=A;if(src.paused||src.ended){const p=src.play();if(p&&p.catch)p.catch(()=>{})}chips();return}}
 let i=-1;for(let j=0;j<M.bars.length;j++){if(M.bars[j].t<=t+.04&&!(r&&j>r[1]))i=j;else break}
 if(i!==cur){judge(cur);seen=carry();cur=i;const x=M.bars[i];if(x){face(i,0);if(!take&&opt.show==='chord')light(x);sound(x,i)}chips();if(mode==='play')status()}
 const b=G.b(t+.04),fb=Math.floor(b),x=M.bars[i];
 if(x){const k=PC2(fb-M.down);let left=null;const nx=el._next;if(nx){const r2=ring(),Zb=r2?G.b(endOf(r2[1])):0;left=nx.n>i?M.bars[nx.n].beat-fb:Math.round(Zb)-fb+(M.bars[nx.n].beat-M.bars[r2[0]].beat)}const s=i+'.'+fb;if(s!==lastBeat){lastBeat=s;count(k,left)}}
 if(opt.click){const nb=Math.ceil(G.b(t)+.02),tb=G.t(nb),Z=r?endOf(r[1]):M.len,id=pass+'.'+nb,wait=(tb-t)/rate;if(wait<.16+lag()&&clicked!==id){clicked=id;if(tb<Z+.03){const d=tb>=Z-.03&&r?0:PC2(nb-M.down);clickAt(wait,d===0)}}}
 if(take)mine(t);if(M.draw&&opt.show==='notes'&&!take)M.draw(t);
 if(take&&!r&&t>take.along.end+1.5)halt()}
const PC2=k=>((k%M.meter)+M.meter)%M.meter;
function sound(x,i){const on=opt.chords==null?MIDI.outs.length>0:opt.chords;if(!on||take)return;const d=Math.max(.6,(endOf(i)-x.t)/rate*.92),at=ac.currentTime+.02;tone(48+x.r,at,d,.5,'L');tri(x).forEach(m=>tone(m,at,d,.4,'R'))}
/* The player's own notes, placed where they were played. */
function mine(t){for(const n of take.notes){if(n.p!==pass||n.s==null)continue;const w=(n.s-t)/rate,id=n.p+'.'+n.s+'.'+n.m;if(w>.3||w<-.25||sent.has(id))continue;sent.add(id);const wait=Math.max(0,w),d=Math.max(.08,(n.sd||.3)/rate);tone(n.m,ac.currentTime+Math.max(.005,wait-lag()),d,.35+.6*(n.v||.6),n.m<60?'L':'R');
  const S=n.m<60?litL:lit;timers.push(setTimeout(()=>{S.set(n.m,(S.get(n.m)||0)+1);paint()},wait*1000),setTimeout(()=>{const c=(S.get(n.m)||1)-1;c>0?S.set(n.m,c):S.delete(n.m);paint()},(wait+d)*1000))}}
function halt(){const was=mode;run++;cancelAnimationFrame(raf);mode=null;cin=null;lastBeat='';if(src)src.pause();hush();setKeys(null);if(was&&was!=='take')judge(cur);if(was==='take'){opt.song=true;const b=q('#tgs');if(b)b.setAttribute('aria-pressed',true)}
 const mine1=take;take=null;if(el){el.classList.remove('rec','run');q('#alp').textContent='Play';q('#alrec').lastChild.textContent='Record me';chips();count();status()}
 if(was==='rec'){const L=loop&&[...loop],R=rate,m=M;TAKES.stop(t=>({along:{...M.ref,loop:L,rate:R,passes:Math.max(0,...t.notes.map(n=>n.p||0)),end:Math.max(0,...t.notes.map(n=>(n.s||0)+(n.sd||0)))}})).then(t=>{if(M!==m||!el)return;if(t)takes(t);else status('Nothing was played, so no recording was kept. Play on the piano with the cable in, or on the keys below.')}).catch(()=>{if(M===m&&el)status('The recording could not be kept on this device.')})}
 else if(was==='take'&&mine1&&el)takes(mine1)}
/* ---------- takes ---------- */
const forMe=async()=>(await TAKES.all()).filter(t=>t.along&&t.along.k===M.ref.k&&t.along.id===M.ref.id);
async function takes(fresh){const m=M,L=await forMe();if(M!==m||!el)return;q('#altk').hidden=!L.length;q('#altk').textContent=`My recordings (${L.length})`;if(fresh===0)return;const p=q('#alpanel');p.hidden=!L.length;if(!L.length)return;
 const row=t=>`<div class="tk ${fresh&&t.id===fresh.id?'new':''}"><div><b>${fresh&&t.id===fresh.id?'Latest recording':new Date(t.at).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</b><small>${t.along.loop?`Bars ${t.along.loop[0]+1} to ${t.along.loop[1]+1}`:'From the beginning'}, ${Math.round(t.along.rate*100)}% speed, ${t.notes.length} notes</small></div><button class="go" data-w="${t.id}">Hear it with the song</button><button data-o="${t.id}">Hear only my piano</button><button data-d="${t.id}">Delete</button></div>`;
 if(fresh)L.sort((a,b)=>(b.id===fresh.id)-(a.id===fresh.id));
 p.innerHTML=`<div class="tkh"><h2>Your recordings of this song</h2><button id="tkx" aria-label="Close">${IC.x}</button></div><div class="tks">${L.map(row).join('')}</div>`;q('#tkx').onclick=()=>{p.hidden=true};
 const by=id=>L.find(t=>t.id===id),go1=(id,song)=>{halt();opt.song=song;q('#tgs').setAttribute('aria-pressed',song);start('take',by(id))};
 p.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>go1(b.dataset.w,true));p.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>go1(b.dataset.o,false));p.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{await TAKES.del(b.dataset.d);takes()})}
/* ---------- in and out ---------- */
function open(model){if(el)shut();M=model;G=grid(M.times);M.meter=M.meter||4;M.down=M.down||0;loop=half=null;marks=[];cur=-1;src=null;rate=1;opt.song=true;opt.show='chord';
 const main=$('#main'),top=main.scrollTop;main.scrollTop=0;el=document.createElement('div');el.id='al';el._top=top;main.appendChild(el);document.body.classList.add('alongon');focusOn(true,M.title);$('#dock').hidden=false;T=home(M.key.home);relabel();dockSet(false);centre();draw0();takes(0);setLeave(()=>{const f=M&&M.onGone;shut();f&&f()})}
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
SCREENS.along=id=>{const m=excerpt(id);if(!m)return go('song',id);V.innerHTML='';open(m)};
/* A take from the Piano page, heard with its song. */
async function openTake(t){if(t.along.k==='ex')go('along',t.along.id);else go('tx',t.along.id,'along')}
const button=(id,cls='go')=>EX(id)?`<button class="${cls}" data-go="along" data-a="${id}">Play along with the original</button>`:'';
return {open,close,excerpt,button,openTake,has:id=>!!EX(id),get state(){return {mode,rate,loop,pass,cur,marks,src,take,M,cin}}}})();
window.ALONG=ALONG;
