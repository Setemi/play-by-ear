'use strict';
/* Takes: your own playing, recorded through the cable or the screen keys, kept on the device, played back and compared. app.js calls on, off and tap; the Piano page, Play along and the score's clicks rounds start and stop a take. */
const TAKES=(()=>{
let cur=null;const open=new Map;
const DB=()=>new Promise((res,rej)=>{const q=indexedDB.open('pbe-takes',1);q.onupgradeneeded=()=>q.result.createObjectStore('t',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
const all=async()=>{try{const d=await DB();return await new Promise((res,rej)=>{const q=d.transaction('t').objectStore('t').getAll();q.onsuccess=()=>res((q.result||[]).sort((a,b)=>b.at-a.at));q.onerror=()=>rej(q.error)})}catch(e){return[]}};
const put=async t=>{const d=await DB();return new Promise((res,rej)=>{const x=d.transaction('t','readwrite');x.objectStore('t').put(t);x.oncomplete=res;x.onerror=()=>rej(x.error)})};
const del=async id=>{const d=await DB();return new Promise((res,rej)=>{const x=d.transaction('t','readwrite');x.objectStore('t').delete(id);x.oncomplete=res;x.onerror=()=>rej(x.error)})};
const now=()=>(performance.now()-cur.t0)/1000;
/* With a song, clock() gives the place in it, {p: times round, s: second of the recording}, and each note keeps it. */
function start(title,clock){cur={id:'t'+Date.now().toString(36),title:title||'Take',at:Date.now(),notes:[],t0:performance.now(),clock};open.clear();document.body.classList.add('rec')}
function on(m,v){if(!cur)return;open.set(m,{m,t:now(),v:(v||80)/127,c:cur.clock&&cur.clock()})}
function off(m){if(!cur)return;const o=open.get(m);if(!o)return;open.delete(m);cur.notes.push({m:o.m,t:+o.t.toFixed(3),d:+Math.max(.05,now()-o.t).toFixed(3),v:+o.v.toFixed(2),...place(o.c)})}
function place(c){if(!c)return {};const e=cur.clock();return {p:c.p,s:+c.s.toFixed(3),sd:+Math.max(.06,e.p===c.p?e.s-c.s:.5).toFixed(3)}}
/* Through the microphone the song itself would be written down, so only the cable and the screen keys count while one plays. */
function tap(m){if(!cur||cur.clock)return;on(m,70);setTimeout(()=>off(m),400)}
/* hold = give the take back without keeping it, so that the player can decide. */
async function stop(extra,hold){if(!cur)return null;[...open.keys()].forEach(off);const t=cur;cur=null;document.body.classList.remove('rec');if(t.notes.length<2)return null;delete t.t0;delete t.clock;t.notes.sort((a,b)=>a.t-b.t);const first=t.notes[0].t;t.notes.forEach(n=>n.t=+(n.t-first).toFixed(3));t.len=+t.notes.reduce((s,n)=>Math.max(s,n.t+n.d),0).toFixed(2);Object.assign(t,(typeof extra==='function'?extra(t):extra)||{});if(!hold)await put(t);return t}
const recording=()=>!!cur;
const ev=t=>t.notes.map(n=>({m:n.m,t:n.t,d:n.d,v:.3+.6*(n.v||.6),h:n.m<60?'L':undefined}));
const stats=t=>{const n=t.notes.length,len=t.len||1,gaps=t.notes.slice(1).map((x,i)=>x.t-t.notes[i].t).filter(g=>g>.03),mean=gaps.length?gaps.reduce((s,g)=>s+g,0)/gaps.length:0,sd=gaps.length>1?Math.sqrt(gaps.reduce((s,g)=>s+(g-mean)**2,0)/gaps.length):0;return {n,len,rate:n/len,even:mean?Math.max(0,1-sd/mean):0}};
const when=at=>{const d=new Date(at),t=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});return d.toLocaleDateString()+' '+t};
const line=t=>{const s=stats(t);return `${s.n} notes in ${Math.round(s.len)} s, ${s.rate.toFixed(1)} a second, ${Math.round(s.even*100)}% even${t.mark?'. '+esc(t.mark):''}`};
/* The list of takes, with play, compare and remove. */
async function list(el,o={}){const takes=(await all()).slice(0,o.max||30);if(!el)return;if(!takes.length){el.innerHTML=o.empty||'';return}
 el.innerHTML=`<div class="list">${takes.map(t=>`<div class="item"><b>${esc(t.title)}</b><p class="mut">${when(t.at)}. ${line(t)}.</p><div class="end"><label class="sm" style="display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-cmp="${t.id}">Compare</label>${t.along?`<button class="go sm" data-song="${t.id}">With the song</button>`:''}<button class="go sm" data-play="${t.id}">Play</button><button class="sm" data-del="${t.id}">Remove</button></div></div>`).join('')}</div><div class="row" id="tkcmp" hidden><button class="go sm" id="tkboth">Hear the two one after the other</button><span class="mut sm" id="tkdiff"></span></div>`;
 const byId=id=>takes.find(t=>t.id===id);
 el.querySelectorAll('[data-play]').forEach(b=>b.onclick=async()=>{hush();b.textContent='Stop';const t=byId(b.dataset.play);const ok=await play(ev(t),60);b.textContent='Play'});
 el.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>ALONG.openTake(byId(b.dataset.song)));
 el.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{await del(b.dataset.del);list(el,o)});
 const cmp=()=>{const ids=[...el.querySelectorAll('[data-cmp]:checked')].map(x=>x.dataset.cmp);el.querySelector('#tkcmp').hidden=ids.length!==2;if(ids.length===2){const [p,q]=ids.map(byId),[a,b]=p.at<=q.at?[p,q]:[q,p],sa=stats(a),sb=stats(b),d=sb.even-sa.even;el.querySelector('#tkdiff').textContent=`Earlier (${when(a.at)}) against later (${when(b.at)}): ${sa.rate.toFixed(1)} and ${sb.rate.toFixed(1)} notes a second, ${Math.round(sa.even*100)}% and ${Math.round(sb.even*100)}% even${Math.abs(d)>=.05?' (the '+(d>0?'later':'earlier')+' one is steadier)':' (about the same)'}.`}};
 el.querySelectorAll('[data-cmp]').forEach(c=>c.onchange=()=>{const on=[...el.querySelectorAll('[data-cmp]:checked')];if(on.length>2){c.checked=false}cmp()});
 el.querySelector('#tkboth').onclick=async()=>{const [p,q]=[...el.querySelectorAll('[data-cmp]:checked')].map(x=>byId(x.dataset.cmp));if(!p||!q)return;const [a,b]=p.at<=q.at?[p,q]:[q,p];hush();const e=[...ev(a),...ev(b).map(x=>({...x,t:x.t+a.len+1.5}))];await play(e,60)}}
return {start,stop,on,off,tap,recording,all,put,del,ev,stats,list,line}})();

window.TAKES=TAKES;
