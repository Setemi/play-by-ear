'use strict';
/* Quick recall: a two-minute daily drill that turns what a lesson taught into something the player simply knows.
   It asks for notes, chords, inversions and short chord moves by number, in one key after another, and times each answer.
   Loaded before app.js, whose helpers (T, nn, tri, play, heard and so on) are used only when a function here runs. */
const QUICK=(()=>{
/* The four kinds of question, in the order in which each key is learned, with the time that counts as quick (seconds). */
const LV=[['n','Notes',3],['c','Chords',5],['r','Naming',5],['i','Inversions',6],['m','Moves',16]],LIMIT=Object.fromEntries(LV.map(x=>[x[0],x[2]])),
 /* Through the microphone a chord is played one note at a time, so it needs longer. */
 MIC={n:.5,c:2,r:0,i:2,m:8};
const limit=l=>LIMIT[l]+(mic&&!midi?MIC[l]:0);
const LEN=120,KNOWN=3,NEWGROUPS=2,NEWITEMS=8,GAP=[0,1,2,5,12,30,60];
const LOOPS=[[1,4,5,1],[1,5,6,4],[6,4,1,5],[2,5,1,6],[6,2,13,6]];
/* A question belongs to a lesson: it is asked only when that lesson has been seen. */
const chords=()=>[1,4,5,...(knows('Meet chord 6')?[6]:[]),...(knows('Chords 2 and 3')?[2,3]:[]),...(knows('The raised note in minor keys')?[13]:[]),...(knows('Chord 7, the squeezed chord')?[7]:[])];
const nums=l=>l==='n'?[5,3,2,4,...(knows('Notes 6 and 7')?[6,7]:[])]:l==='i'?chords().filter(c=>c!==7).flatMap(c=>[c+'-1',c+'-2']):l==='m'?LOOPS.filter(x=>x.every(c=>chords().includes(c))).map(x=>x.join('-')):chords();
const taught=(l,k)=>l==='n'?knows('Use numbers for the notes')&&(!k||knows('Know a key without counting')):l==='c'||l==='r'?knows('Move the same shape')&&(!k||knows('Chords that use a black key')):knows('See the root in any shape');
/* The keys that the course has reached, in the order of RING, so that each new key is close to one already known. */
const reached=()=>{const st=P().stage,s=new Set([0]);STAGES.forEach((x,i)=>{if(i<st||i===st&&seenN(i)>=x.kf)x.keys.forEach(k=>s.add(k))});return RING.filter(k=>s.has(k))};
const id=(k,l,n)=>k+l+n,rec=x=>P().qr[x],str=x=>rec(x)?.[0]||0;
const items=(k,l)=>nums(l).map(n=>l==='i'?{k,l,n,c:+n.split('-')[0],inv:+n.slice(-1),id:id(k,l,n)}:{k,l,n,c:n,id:id(k,l,n)});
const done=(k,l,s=1)=>items(k,l).every(x=>str(x.id)>=s),begun=(k,l)=>items(k,l).some(x=>rec(x.id));
/* In each key the notes come first, then the chords, then naming a chord that is shown, then the inversions, then the moves. A new key opens when every earlier one has been answered at a steady pace. only is a key the player chose, which is always open. */
const open=only=>{const o=[];LV.forEach(([l],i)=>{let ok=true;for(const k of only!=null?[only]:reached()){if(!taught(l,k)||!begun(k,l)&&(!ok||i&&!done(k,LV[i-1][0])))continue;o.push(...items(k,l));ok=ok&&done(k,l)}});return o};
/* The course has something to ask once the numbers have been taught. */
const ready=()=>knows('Use numbers for the notes');
/* [strength, day last asked, day of the last rise, seconds]. A right answer at a steady pace, within twice the limit, gives strength 1, which is enough to go on to new work. Above that, strength rises only for a quick answer and at most once a day. A miss sends it back to the start. */
function mark(x,ok,sec){const p=P(),d=today(),r=p.qr[x.id]||(p.qr[x.id]=[0,0,0,0]),fast=ok&&sec<=limit(x.l);if(!ok)r[0]=0;else if(fast){if(r[2]!==d||!r[0]){r[0]=Math.min(6,r[0]+1);r[2]=d}}else r[0]=sec<=2*limit(x.l)?(r[0]>1?r[0]-1:1):Math.min(r[0],1);r[1]=d;r[3]=Math.round(sec*10)/10;return fast}
/* How many new groups, such as the chords of G, have been started today. */
const groups=()=>{const q=P().qd;return q&&q[0]===today()?q[1]:0},start=()=>{P().qd=[today(),groups()+1]};
/* A chord that is known also proves the note it is built on, and an inversion proves its chord, so the easier question need not come back. */
const covered=x=>x.l==='n'?str(id(x.k,'c',x.n))>=KNOWN:x.l==='c'&&x.n!==7&&[1,2].every(v=>str(id(x.k,'i',x.n+'-'+v))>=KNOWN);
/* Choose the next question: missed or slow ones first, then those due for review, with something new after every two of them. */
function choose(only,log,prev){const d=today(),recent=log.slice(-2).map(x=>x.id),n=x=>log.filter(y=>y.id===x.id).length,all=open(only).filter(x=>!recent.includes(x.id)&&n(x)<(str(x.id)?3:4));
 const rank=x=>!str(x.id)?0:str(x.id)>1?1:2,order1=x=>RING.indexOf(x.k)*2+'ncrim'.indexOf(x.l),again=all.filter(x=>n(x)&&!log.findLast(y=>y.id===x.id).fast),since=log.length-1-log.findLastIndex(x=>x.fresh);
 /* Missed answers come first, and then those that are becoming secure. The rest are worked on in the order of the course, so that a few become quick before the many. */
 /* The daily practice adds nothing new while many answers are still unsettled. */
 const unsettled=open(only).filter(x=>rec(x.id)&&str(x.id)<2&&!covered(x)).length;
 const due=all.filter(x=>rec(x.id)&&!n(x)&&!covered(x)&&d-rec(x.id)[1]>=GAP[str(x.id)]).sort((a,b)=>rank(a)-rank(b)||order1(a)-order1(b)||rec(a.id)[1]-rec(b.id)[1]);
 const fresh=log.filter(x=>x.fresh).length>=NEWITEMS?[]:all.filter(x=>!rec(x.id)&&(only!=null||begun(x.k,x.l)||groups()<NEWGROUPS));
 /* New work alternates between the notes and chords of this stage's keys, which the songs of the stage use, and going deeper in the first keys, with their inversions and moves. */
 const wide=log.filter(x=>x.fresh).length%2===0,at=x=>RING.indexOf(x.k)+(wide?('nc'.includes(x.l)?0:20):-6*'ncrim'.indexOf(x.l));fresh.sort((a,b)=>at(a)-at(b));const old=[...again,...due];let c=fresh.length&&again.length<4&&(only!=null||unsettled<14)&&(!old.length||since>=2)?fresh:old.length?old:all.filter(x=>str(x.id)).sort((a,b)=>n(a)-n(b)||str(a.id)-str(b.id)||rec(a.id)[1]-rec(b.id)[1]);
 if(!c.length)return null;if(c===fresh)return{...c[0],fresh:1};
 /* Stay in one key for up to four questions, then move. */
 const run=log.slice(-4),stay=prev&&!(run.length===4&&run.every(x=>x.k===prev.k)),same=c.filter(x=>x.k===prev?.k);if(stay&&same.length)return same[0];if(prev&&!stay){const o=c.find(x=>x.k!==prev.k);if(o)return o}return c[0]}
const count=(ks,l,s=KNOWN)=>{const a=ks.flatMap(k=>items(k,l));return[a.filter(x=>str(x.id)>=s).length,a.length]};
/* What a stage asks for: every chord it has taught, in each of its keys, answered quickly at least once. Stage 1 asks for the notes of C and G. */
const goal=si=>si?STAGES[si].keys.filter((k,i,a)=>a.indexOf(k)===i):[0,7],stageDone=si=>goal(si).filter(k=>done(k,si?'c':'n')).length;

/* ---- one question, answered on the screen, by cable or through the microphone ---- */
const rnd=a=>a[Math.floor(Math.random()*a.length)],pc=m=>mod(m,12),qual=c=>c===7?'diminished':[2,3,6].includes(c)?'minor':'major';
const chordPcs=c=>{const r=pc(T+SC[rt(c)-1]);return[r,(r+(qual(c)==='major'?4:3))%12,(r+(c===7?6:7))%12]};
/* The three notes in close position, with pcs[i] at the bottom, near the middle of the keyboard. */
const shape=(p,i,from=60)=>{const a=from+mod(p[i]-from,12),b=a+mod(p[(i+1)%3]-p[i],12);return[a,b,b+mod(p[(i+2)%3]-p[(i+1)%3],12)]};
/* Keep a shown chord on the screen keyboard. */
const fitted=v=>v[2]>HI?v.map(m=>m-12):v;
const dist=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0);
/* The position of the next chord that moves the fingers least. */
const nearest=(prev,p)=>[0,1,2].flatMap(i=>[-24,-12,0,12,24].map(o=>shape(p,i).map(m=>m+o))).sort((a,b)=>dist(prev,a)-dist(prev,b))[0];
/* Each part is {p: pitch classes, low: index of the note at the bottom, near: 1 for the closest position}. cb gets whether every part was right first time, and the seconds taken. */
function ask(parts,cb,o={}){let i=0,got=new Map,at=new Map,ok=true,help=false,prev=null,last=0,lastAt=0,over=false;const t0=performance.now(),tk=token;
 const target=()=>{const q=parts[i];return q.p.length!==3||q.any?q.p.map(x=>60+mod(x,12)):q.near&&prev?nearest(prev,q.p):fitted(shape(q.p,q.low||0,q.start?55:60))};
 const showIt=()=>{help=true;got.clear();const t=target();play(t.map((m,j)=>({m,t:j*.35,d:1.4+(t.length-j)*.35,v:.6})),84);near.clear();t.forEach(m=>near.add(m));paint()};
 const miss=(m,why)=>{ok=false;showIt();o.miss?.(m,i,why,target())};
 onNote=(m,src)=>{if(tk!==token||over)return;const now=performance.now();if(src==='mic'&&m===last&&now-lastAt<1200)return;last=m;lastAt=now;const q=parts[i],h=q.p.findIndex(x=>pc(x)===pc(m));
  if(h<0){if(!help)miss(m,'note');return}/* By cable a chord arrives almost at once, so a note touched well before the others is not part of it. */if(src==='midi'&&(q.low!=null||q.near))for(const[j,t]of at)if(now-t>2500){got.delete(j);at.delete(j)}if(got.has(h))return;got.set(h,m);at.set(h,now);if(got.size<q.p.length)return;
  const v=[...got.values()].sort((a,b)=>a-b);
  if(q.p.length===3&&(q.low!=null||q.near)){const wide=v[2]-v[0]>11,low=q.low!=null&&pc(v[0])!==pc(q.p[q.low]),far=q.near&&prev&&!wide&&dist(prev,v)>dist(prev,nearest(prev,q.p));
   if(wide||low||far){if(help){got.clear();o.again?.(i,wide?'wide':low?'low':'far')}else miss(v[0],wide?'wide':low?'low':'far');return}}
  prev=v;got=new Map;at.clear();help=false;near.clear();paint();if(++i<parts.length){o.part?.(i);return}
  over=true;onNote=null;cb(ok,(performance.now()-t0)/1000)};
 return{help(){if(!help&&!over)miss(null,'asked')}}}

/* ---- the words ---- */
const N=n=>nn(deg(n));
const FINGER=['','thumb','index finger','middle finger','ring finger','little finger'];
/* Before the lessons on steps and anchors, a hint uses only the hand position the player knows. */
const near1=n=>knows('Know a key without counting')?({2:`Note 2 is one whole step above 1, which is ${N(1)}.`,4:`Note 4 is one whole step below 5, which is ${N(5)}.`,6:`Note 6 is one whole step above 5, which is ${N(5)}.`,7:`Note 7 is one half step below high 1, which is ${N(8)}.`})[n]||`Notes 1, 3 and 5 are your anchors. Here they are ${N(1)}, ${N(3)} and ${N(5)}.`:n<6?`With your right thumb on 1, note ${n} is under your ${FINGER[n]}.`:n===6?'Note 6 is the next note above 5.':'Note 7 is the note just below home.';
/* Some keys need a white key to have a sharp name. */
const ODD={'E♯':'F','B♯':'C','F♯♯':'G','C♯♯':'D','G♯♯':'A','C♭':'B','F♭':'E'},odd=a=>a.filter(x=>ODD[x]).map(x=>` ${x} is the key usually called ${ODD[x]}.`).join('');
const names=c=>chordPcs(c).map(nn),cname=c=>names(c)[0]+' '+qual(c);
const POS=['root position','first inversion','second inversion'],WHERE_ROOT=['with the root at the bottom','with the root on top','with the root in the middle'];
const order=(c,i)=>{const a=names(c);return[a[i],a[(i+1)%3],a[(i+2)%3]].join(' ')};
const words=x=>x.l==='n'?[`Play note ${x.n}`,'Play it anywhere on the piano.']:x.l==='c'?[`Play chord ${rt(x.n)}${x.n===13?', made major':''}`,'Play its three notes in any order.']:x.l==='r'?['Which chord is this?','Choose its number in this key.']:x.l==='i'?[`Play chord ${rt(x.c)}${x.c===13?', made major,':''} in ${POS[x.inv]}`,`Three notes close together, ${WHERE_ROOT[x.inv]}.`]:[`Play ${String(x.n).split('-').map(c=>rt(+c)).join(', ')}`,`Start with chord ${rt(+x.n.split('-')[0])} in root position, near middle C. Then go to the closest position of each chord. Use your right hand alone for this one.${x.n.includes('13')?' Chord 3 is major here.':''}`];
const parts=x=>x.l==='n'?[{p:[deg(x.n)]}]:x.l==='c'?[{p:chordPcs(x.n)}]:x.l==='i'?[{p:chordPcs(x.c),low:x.inv}]:x.n.split('-').map((c,i)=>i?{p:chordPcs(+c),near:1}:{p:chordPcs(+c),low:0,start:1});
const answer=(x,i=0)=>x.l==='n'?`Note ${x.n} is ${N(x.n)}.${odd([N(x.n)])}`:x.l==='c'||x.l==='r'?`Chord ${rt(x.n)} is ${cname(x.n)}: ${names(x.n).join(' ')}.${odd(names(x.n))}`:x.l==='i'?`${cname(x.c)} in ${POS[x.inv]} is ${order(x.c,x.inv)}.${odd(names(x.c))}`:`Chord ${rt(+x.n.split('-')[i])} is ${cname(+x.n.split('-')[i])}: ${names(+x.n.split('-')[i]).join(' ')}.${odd(names(+x.n.split('-')[i]))}`;
const INV='First inversion starts on the middle note of the chord, and second inversion starts on its top note.',MOVE='Keep any note that the two chords share, and move the other fingers to the nearest notes. If they share none, move all three fingers as little as you can, so that each one lands on a different note of the new chord.';
const why=x=>x.l==='n'?near1(x.n):x.l==='c'||x.l==='r'?(x.n===13?'Chord 3 is normally minor. Here its middle note is raised by one key.':`It is built on note ${x.n}, and chord ${x.n} is always ${qual(x.n)}.`):x.l==='i'?INV:MOVE;
const slip=(x,m,w,i,t)=>w==='note'?`That was ${nn(m)}.${odd([nn(m)])} ${answer(x,i)}`:w==='asked'?answer(x,i):w==='wide'?`Those are the right notes, but they are spread too far apart. Play ${t.map(nn).join(' ')} close together.`:w==='low'?`Those are the right notes, with ${nn(m)} at the bottom. ${x.l==='i'?answer(x):`Start from ${t.map(nn).join(' ')}.`}`:`That is the right chord, but there is a closer position. Play ${t.map(nn).join(' ')}.`;

/* ---- the screens ---- */
/* On a narrow screen, bring middle C and the octave above it into view. */
const middle=()=>{const w=$('#kw');if(w.scrollWidth>w.clientWidth)w.scrollLeft=KE[60].offsetLeft-8};
const inKey=k=>{T=home(k);close=false;relabel()};
function table(ks,l,done2){return`<div class="scroll"><table class="qt"><tr><th>Key</th>${l.map(([,t])=>`<th>${t}</th>`).join('')}</tr>${ks.map(k=>`<tr><th><button class="sm" data-qk="${k}">${MAJ[k]}</button></th>${l.map(([a])=>{const[g,n]=count([k],a);return`<td class="${n&&g===n?'full':''}"><span>${n?g+' of '+n:'–'}</span><i><b style="width:${n?100*g/n:0}%"></b></i></td>`}).join('')}</tr>`).join('')}</table></div>`}
function menu(only){const p=P();focusOn(!!flow,'Quick recall');if(!flow){shell('quick');$('#dock').hidden=true}K=null;T=60;quiz=true;relabel();const ls=LV.filter(([l])=>taught(l,0)),ks=[...new Set([...reached(),...RING.filter(k=>LV.some(([l])=>begun(k,l)))])].sort((a,b)=>RING.indexOf(a)-RING.indexOf(b)),tot=ls.map(([l,t])=>[l==='r'?'chords to name':t.toLowerCase(),...count(ks,l)]),more=RING.filter(k=>!ks.includes(k));
 V.innerHTML=`<h1>Quick recall</h1>${COURSE.map.line('quick',null)}<p>The app names a key and a number, and you play the note or the chord. It times each answer, brings back the slow ones more often, and asks less often for the ones you know.</p><p><b>Why this helps.</b> Experienced players do not count up the scale. They have found the same notes so many times that the answer comes at once. A few quick answers every day build that, and a long session once a week does not.</p>
 <div class="row"><button class="go" id="qs">${only!=null?'Start two minutes in '+MAJ[only]:'Start two minutes'}</button>${only!=null?'<button id="qa">Use every key instead</button>':''}</div>
 <details class="how"><summary><b>How to find an answer without counting</b><span>${knows('See the root in any shape')?'For notes, chords and inversions.':knows('Move the same shape')?'For notes and chords.':'For notes.'}</span></summary><ol><li><b>Notes.</b> ${knows('Know a key without counting')?'Learn notes 1, 3 and 5 of a key first. Every other note sits beside one of them: 2 is a whole step above 1, 4 is a whole step below 5, 6 is a whole step above 5, and 7 is a half step below high 1.':'With your thumb on 1, each finger has its own number. Let the finger answer before you count.'}</li>${knows('Move the same shape')?`<li><b>Chords.</b> The number gives you the lowest note. Chords 1, 4 and 5 are always major${knows('Chords 2 and 3')?', and 2, 3 and 6 are always minor':knows('Meet chord 6')?', and chord 6 is always minor':''}.</li>`:''}${knows('See the root in any shape')?'<li><b>Inversions.</b> '+INV+' To check, find the wider gap between two notes: in both inversions, the root is the upper note of it.</li><li><b>Moves.</b> '+MOVE+'</li>':''}</ol></details>
 <h2>What you know</h2><p>An answer counts as known when you have given it quickly on three different days. Quickly means within ${ls.map(([l,t])=>`${limit(l)} seconds for ${({n:'a note',c:'a chord',r:'naming a chord',i:'an inversion',m:'a move of four chords'})[l]}`).join(', ').replace(/, ([^,]*)$/,' and $1')}. A steady pace means within twice that time, and it is enough to open the next kind of question. So far you know ${tot.map(([t,g,n])=>`${g} of ${n} ${t}`).join(', ').replace(/, ([^,]*)$/,' and $1')} in the keys you have met.</p>
 ${table(ks,ls)}<p class="mut sm">Press a key to practise only that one.</p>${more.length&&knows('Know a key without counting')?`<p class="mut">The daily practice will bring in the other keys as the course reaches them. You can also start one now:</p><div class="row">${more.map(k=>`<button class="sm" data-qk="${k}">${MAJ[k]}</button>`).join('')}</div>`:''}`;
 on('qs',()=>drill(only));on('qa',()=>menu());V.querySelectorAll('[data-qk]').forEach(b=>b.onclick=()=>{menu(+b.dataset.qk);$('#main').scrollTop=0})}

/* Before the first question of a kind in a key, show what will be asked. */
function meet(x,go2){inKey(x.k);const k=x.k,L=nums(x.l),nt=[1,2,3,4,5,...(L.includes(7)?[6,7]:[])];
 const inv=c=>POS.map((t,i)=>`<li>${t[0].toUpperCase()+t.slice(1)}, ${WHERE_ROOT[i]}: <b>${order(c,i)}</b></li>`).join('');
 const body=x.l==='n'?`<p>${k?`In ${MAJ[k]} major, notes 1, 3 and 5 are <b>${[1,3,5].map(N).join(', ')}</b>. Learn those three first.</p><p>The others sit beside them: ${nt.filter(n=>![1,3,5].includes(n)).map(n=>`${n} is <b>${N(n)}</b>`).join(', ')}.${odd(nt.map(N))}`:`In C major, ${nt.map(n=>`${n} is <b>${N(n)}</b>`).join(', ')}.`}</p>`
 :x.l==='r'?`<p>This time the app shows you a chord on the keyboard, and you choose its number. You need this when a chord chart gives you letters. In ${MAJ[k]} major the chords are:</p><ul class="todo">${L.map(c=>`<li>${cname(c)} is chord ${rt(c)}${c===13?', made major':''}</li>`).join('')}</ul>`
 :x.l==='c'?`<p>These are the chords you will be asked for in ${MAJ[k]} major.</p><ul class="todo">${L.map(c=>`<li>Chord ${rt(c)}${c===13?', made major,':''} is ${cname(c)}: <b>${names(c).join(' ')}</b>${odd(names(c))}</li>`).join('')}</ul>`
 :x.l==='i'?`<p>You know the chords of ${MAJ[k]} major. Now you will be asked for them in first and second inversion. ${INV} Here is chord 1 in its three positions.</p><ul class="todo">${inv(1)}</ul>`
 :`<p>Now you will join the chords of ${MAJ[k]} major. Play the first chord in root position. ${MOVE}</p>`;
 V.innerHTML=`<p class="eyebrow violet">New: ${LV.find(y=>y[0]===x.l)[1].toLowerCase()} in ${MAJ[k]} major</p><h1>First, look and listen</h1>${body}<div class="row"><button id="mh">Hear them</button><button class="go" id="mg">I am ready</button></div><p class="mut">Play them on your piano a few times before you go on. The clock is not running.</p>`;
 on('mh',()=>{const ev=[];let t=0;const add=(ms,d)=>{ms.forEach(m=>ev.push({m,t,d,v:.6}));t+=d};if(x.l==='n')nt.forEach(n=>add([deg(n)],1));else if(x.l==='c'||x.l==='r')L.forEach(c=>add(fitted(shape(chordPcs(c),0)),2));else if(x.l==='i')[0,1,2].forEach(i=>add(fitted(shape(chordPcs(1),i)),2));else{let v=null;x.n.split('-').forEach(c=>{v=v?nearest(v,chordPcs(+c)):shape(chordPcs(+c),0,55);add(v,2)})}play(ev,88)});
 on('mg',go2)}

function drill(only){const p=P(),log=[],tk=token,met=new Set;let left=LEN,prev=null;focusOn(true,'Quick recall');$('#dock').hidden=false;quiz=true;audio();middle();
 const finish=all=>{quiz=false;relabel();const right=log.filter(x=>x.ok).length,fast=log.filter(x=>x.fast).length,slow=[...new Map(log.filter(x=>!x.fast).map(x=>[x.id,x])).values()].slice(0,4);save();did('quick');
  end('That was your quick recall for today.',`You answered ${log.length} ${log.length===1?'question':'questions'}, with ${right} right first time and ${fast} quick.${slow.length?' These will come back soon: '+slow.map(x=>x.say).join('; ')+'.':' You had no slow answers.'}${all===true?' That is everything for today. More questions arrive as you take the lessons and as your answers become quicker.':''}`,'quick')};
 const next1=()=>{if(tk!==token)return;hush();if(left<=0&&log.length)return finish();const x=choose(only,log,prev);if(!x)return log.length?finish(true):menu(only);if(!rec(x.id)&&!begun(x.k,x.l)&&!met.has(x.k+x.l)){met.add(x.k+x.l);start();save();return meet(x,()=>put(x))}put(x)};
 const put=x=>{hush();inKey(x.k);const[w,sub]=words(x),t0=performance.now(),cs=x.l==='m'?x.n.split('-'):null;let q;
  V.innerHTML=`<div class="qbar" aria-hidden="true"><i style="width:${100*Math.max(0,left)/LEN}%"></i></div><div class="qz ${w.length<17?'big':'mid'}"><p class="qkey">${MAJ[x.k]} major</p><h1>${w}</h1><p class="mut">${sub}${mic&&!midi&&!['n','r'].includes(x.l)?' Play the notes one after another, so that the microphone can follow.':''}</p>${cs?'<div class="slots" id="qsl"></div>':''}${x.l==='r'?`<p class="qkey" id="qsh"></p><div class="row ans">${chords().sort((a,b)=>rt(a)-rt(b)).map(c=>`<button data-n="${c}">${rt(c)}${c===13?'<small>made major</small>':''}</button>`).join('')}</div>`:''}<div id="say" role="status"></div><div class="act"><button id="qh">Show me</button><button id="qx" class="quiet">Finish now</button></div></div>`;const tint=c=>{$('#say').className=c},mk=(v,c)=>V.querySelectorAll('[data-n]').forEach(b=>{if(b.dataset.n===String(v))b.classList.add(c)});
  const slots=i=>{if(cs)$('#qsl').innerHTML=cs.map((c,j)=>`<div class="${j===i?'cur':''}">${rt(+c)}${j<i?'<small>'+cname(+c)+'</small>':''}</div>`).join('')};slots(0);
  const answered=(ok,sec)=>{const fast=mark(x,ok,sec);left-=(performance.now()-t0)/1000;kdone('quick',x.k);save();log.push({...x,ok,fast,say:`${x.l==='n'?'note '+x.n:x.l==='m'?x.n.split('-').map(c=>rt(+c)).join(' '):(x.l==='r'?'naming ':'')+'chord '+rt(x.c)+(x.c===13?' made major':'')+(x.l==='i'?' in '+POS[x.inv]:'')} in ${MAJ[x.k]}`});prev=x;slots(9);
   const s=sec.toFixed(1)+' seconds';tint('y');$('#say').innerHTML=!ok?`<span class="good">That is it.</span> ${why(x)} It will come back soon.`:fast?`<span class="good">Yes.</span> ${x.l==='m'?'Every chord went to its closest position.':answer(x)} ${s}.`:`<span class="good">Right.</span> ${x.l==='m'?'':answer(x)} That took ${s}, so it will come back soon. ${why(x)}`;
   /* A quick answer leads straight on. After a slip or a slow answer the player reads the reason and chooses when to go on, and the clock waits. */
   if(fast){left-=1.1;setTimeout(()=>{if(tk===token&&$('#qx'))next1()},1100)}else{const h=$('#qh');h.textContent='Next question';h.className='go';h.onclick=next1;h.focus({preventScroll:true})}};
  if(x.l==='r'){let ok=true;const i=knows('See the root in any shape')?rnd([0,1,2]):0,v=fitted(shape(chordPcs(x.n),i));v.forEach(m=>near.add(m));paint();$('#qsh').textContent=v.map(nn).join(' ');const miss=y=>{ok=false;tint('n');if(y)mk(y,'wrong');$('#say').textContent=(y?`That would be ${cname(y)}. `:'')+answer(x)+' Now choose it.'};q={help:()=>miss()};
   V.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{const y=+b.dataset.n;if(y===x.n){V.querySelectorAll('[data-n]').forEach(z=>z.disabled=true);mk(y,'right');answered(ok,(performance.now()-t0)/1000)}else miss(y)})}
  else q=ask(parts(x),answered,{miss:(m,i,w2,t)=>{slots(i);tint('n');$('#say').textContent=slip(x,m,w2,i,t)+' '+(x.l==='m'?'Play it, and carry on.':'Now play it.')},part:i=>{slots(i);$('#say').textContent='';tint('')},again:(i,w2)=>{$('#say').textContent=w2==='wide'?'Those are the right notes. Bring them close together, as the outlined keys show.':'Those are the right notes in a different position. Follow the outlined keys.'}});
  if(!$('#qh').onclick)on('qh',()=>q.help());on('qx',()=>log.length?finish():menu(only))};
 next1()}

/* ---- three questions at the end of the Foundations task ---- */
function foundQ(sec){const r=Math.floor(Math.random()*12),ks=reached(),k=rnd(ks);const at=(k,f)=>{inKey(k);return f()};
 if(sec==='steps'){const h=rnd([1,2]);return at(0,()=>{const m=60+r;return{w:`Play the key one ${h===1?'half':'whole'} step above ${nn(m)}`,parts:[{p:[m+h]}],a:`It is ${nn(m+h)}.`}})}
 if(sec==='scale'&&Math.random()<.34&&ks.some(k=>k)){const k2=rnd(ks.filter(k=>k));return at(k2,()=>{const b=[1,2,3,4,5,6,7].map(deg).filter(m=>NAME[mod(m,12)][1]);return{w:`Play every black key that ${MAJ[k2]} major uses`,s:`There ${b.length===1?'is one':'are '+['','','two','three','four','five'][b.length]}. Play them in any order.`,parts:[{p:b,any:1}],a:`${b.length===1?'It is':'They are'} ${b.map(nn).join(', ')}.`}})}
 if(sec==='scale'){const n=rnd(knows('Notes 6 and 7')?[2,3,4,5,6,7]:[2,3,4,5]);return at(k,()=>({w:`Play note ${n} of ${MAJ[k]} major`,parts:[{p:[deg(n)]}],a:`It is ${N(n)}.${odd([N(n)])} ${near1(n)}`}))}
 if(sec==='int'){const[t,h]=rnd([['a second',2],['a major third',4],['a fifth',7],['a minor third',3],...(knows('Fourths, sixths and sevenths')?[['a fourth',5],['a major sixth',9],['a major seventh',11]]:[])]),x=h===3?r:r;return at(h===3?(x+3)%12:x,()=>({w:`Play the note ${t} above ${nn(60+x)}`,parts:[{p:[60+x+h]}],a:`It is ${nn(60+x+h)}, which is ${h} half steps higher.`}))}
 if(sec==='chord'){const mi=knows('Turn major into minor')?rnd([0,1]):0,x=r;return at(mi?(x+3)%12:x,()=>{const c=mi?6:1;return{w:`Play the chord of ${cname(c)}`,parts:[{p:chordPcs(c)}],a:`It is ${names(c).join(' ')}.${odd(names(c))} From the root, go up ${mi?'three half steps, and then four':'four half steps, and then three'}.`}})}
 if(sec==='key'){const c=rnd(chords().filter(c=>c<13));return at(k,()=>({w:`Play chord ${c} of ${MAJ[k]} major`,parts:[{p:chordPcs(c)}],a:`It is ${cname(c)}: ${names(c).join(' ')}.${odd(names(c))} Chord ${c} is always ${qual(c)}.`}))}
 if(sec==='inv'){const i=rnd([1,2]),c=rnd([1,4,5]);return at(k,()=>({w:`Play ${cname(c)} in ${POS[i]}`,s:`Three notes close together, ${WHERE_ROOT[i]}.`,parts:[{p:chordPcs(c),low:i}],a:`It is ${order(c,i)}.${odd(names(c))}`}))}
 const way=rnd(knows('Every major key has a minor partner')?['up','down','minor']:['up','down']);return at(k,()=>way==='minor'?{w:`Play the home note of the minor partner of ${MAJ[k]} major`,parts:[{p:[deg(6)]}],a:`It is ${N(6)}, which is note 6.`}:{w:`Play the home note of the key one step ${way==='up'?'clockwise':'anticlockwise'} from ${MAJ[k]}`,s:'Think of the circle of fifths.',parts:[{p:[deg(way==='up'?5:4)]}],a:`It is ${N(way==='up'?5:4)}, because note ${way==='up'?5:4} of ${MAJ[k]} is the next home in that direction.${MAJ[pc(deg(way==='up'?5:4))]!==N(way==='up'?5:4)?` This app calls that key ${MAJ[pc(deg(way==='up'?5:4))]}.`:''}`})}
function check(sec,fin){let i=0,right=0,last='';const tk=token;quiz=true;middle();
 const next1=()=>{if(tk!==token)return;hush();if(i===3){quiz=false;T=60;relabel();return fin(right)}let q;do q=foundQ(sec);while(q.w===last);last=q.w;i++;
  V.innerHTML=`<div class="qz mid"><p class="eyebrow violet">Question ${i} of 3</p><h1>${q.w}</h1><p class="mut">${q.s||'Take your time. This one is not timed.'}</p><div id="say" role="status"></div><div class="act"><button id="qh">Show me</button><button class="go" id="qn" hidden>${i===3?'Finish':'Next'}</button></div></div>`;
  const h=ask(q.parts,ok=>{if(ok)right++;$('#say').className='y';$('#say').innerHTML=`<span class="good">${ok?'Yes.':'That is it.'}</span> ${q.a}`;$('#qh').hidden=true;$('#qn').hidden=false},{miss:(m,_,w)=>{$('#say').className='n';$('#say').textContent=(w==='note'?`That was ${nn(m)}.${odd([nn(m)])} `:w==='asked'?'':'Those are the right notes in a different position. ')+q.a+' Now play it.'},again:()=>{$('#say').textContent='Those are the right notes. Follow the outlined keys.'}});
  on('qh',()=>h.help());on('qn',next1)};
 next1()}
/* The slowest answer, or one that went wrong, for the Practice page. */
const weak=()=>{const L=reached().flatMap(k=>LV.filter(([l])=>l!=='m'&&taught(l,k)).flatMap(([l])=>items(k,l))).filter(x=>rec(x.id)).map(x=>({x,r:rec(x.id),lim:limit(x.l)})).filter(({r,lim})=>!r[0]||r[3]>lim).sort((a,b)=>!!a.r[0]-!!b.r[0]||b.r[3]/b.lim-a.r[3]/a.lim),w=L[0];if(!w)return null;const{x,r,lim}=w,t=x.l==='n'?'Note '+x.n:(x.l==='r'?'Naming chord ':'Chord ')+rt(x.c)+(x.l==='i'?' in '+POS[x.inv]:'');return{t:`${t} in ${MAJ[x.k]} major`,x:r[0]||r[3]>lim?`It is slow. Last time it took ${Math.round(r[3])} seconds, and the aim is ${lim}.`:'You missed it last time.',m:2,go:['quickd',x.k]}};
return{weak,menu,drill,ask,ready,check,goal,stageDone,count,reached,open,choose,mark,items,LV,nearest,shape,limit,chords}})();
