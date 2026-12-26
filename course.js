'use strict';
/* The course as one path. Every lesson is a unit: learn it, practise exactly the things it teaches, and pass a check before the next lesson opens.
   Loaded before app.js, whose helpers are used only when a function here runs. */
const COURSE=(()=>{
/* What each lesson practises. Each entry is a kind and its details; the kinds are defined in REF below. g:0 means the item is offered but not required to pass. */
const LINK={
'Every song has a home':[['ear','0.0']],
'Sit well and shape your hand':[],
'Find middle C':[['turn'],['room','key.0']],
'Use numbers for the notes':[['turn'],['room','mel.0'],['quick',0,'n']],
'How to find a note by ear':[['room','find.0'],['room','home.0']],
'Join the notes together':[['tune','clair']],
'Count the beat':[['turn']],
'Give your left hand one job':[['left','a'],['loop',0,0]],
'Most songs have three layers':[['apart',0],['listen',0,1,0]],
'Meet the black keys':[['turn'],['room','key.1']],
'Pass your thumb under':[['turn']],
'Notes 6 and 7':[['turn'],['room','find.1'],['quick',0,'n']],
'Count in threes':[['turn'],['song','inter',0]],
'Music as a language':[],
'Half steps and whole steps':[['turn'],['found','steps']],
'All seven notes, from any home':[['turn'],['found','scale']],
'Play a whole scale':[['turn'],['scale',0,0,'R'],['scale',0,0,'L']],
'The same five notes in a new home':[['turn'],['tune','ode',7]],
'Know a key without counting':[['quick',7,'n']],
'Intervals':[['room','iv.0'],['room','kiv.0'],['room','wider.0'],['found','int']],
'Build a chord':[['turn'],['found','chord']],
'Move the same shape':[['turn'],['quick',0,'c'],['ear','1.0']],
'Listen to the lowest note':[['ear','1.1'],['room','prog.0']],
'Put your hands together':[['left','s'],['loop',1,0]],
'Chords that use a black key':[['turn'],['quick',7,'c']],
'Turn major into minor':[['room','chq.0'],['room','kch.0']],
'The seven chords of a key':[['found','key']],
'Name any chord in any key':[['quick',0,'r'],['quick',7,'r']],
'Put a low note under a tune':[['tune','ode',0,0]],
'A pulse that never stops':[['left','pulse']],
'Hear what changes':[],
'Slow down to speed up':[['loop',1,7],['song','yellow',0]],
'Meet chord 6':[['turn'],['ear','2.0'],['quick',0,'c']],
'One loop, many songs':[['loop',2,0],['room','prog.1']],
'Find home in a recording':[['room','home.1'],['listen',2,2,0]],
'Play along with the real recording':[['song','scientist']],
'Notes below home':[['turn'],['tune','amazing']],
'The circle of fifths':[['found','cof'],['room','sig.0']],
'Every major key has a minor partner':[['room','scq.0'],['room','ksc.0'],['ear','2.1']],
'Move your hand less':[['found','inv']],
'Fourths, sixths and sevenths':[['turn'],['room','iv.1'],['room','kiv.1']],
'See the root in any shape':[['room','inv.0'],['room','kch.1'],['quick',0,'i']],
'The method, in order':[['apart',2]],
'Put chords under a tune':[['song','viva']],
'A tune on black keys only':[['tune','amazing',6]],
'The same chords in a new order':[['drill',[1,6,4,5]]],
'Let the tune be the loudest part':[['song','free']],
'Three ways to play a chord':[['song','inter']],
'Travel with one chord':[],
'Let the pedal join the chords':[['pedal',0]],
'The cello spread':[['left','spread']],
'Split a beat into three':[['turn'],['song','nuvole']],
'How chord shapes feel':[['quick',2,'c'],['quick',9,'c']],
'How minor chords feel':[['room','kch.1']],
'Keep the notes, change the chord':[],
'A beginning and an ending':[['song','sky']],
'When 6 feels like home':[['ear','4.0'],['room','home.2']],
'High notes above home':[['turn'],['tune','elise']],
'Chords 2 and 3':[['turn'],['quick',0,'c'],['room','prog.3']],
'The raised note in minor keys':[['drill',[6,2,13,6]],['room','scq.1']],
'The floating third':[['left','float']],
'Two notes can be a theme':[['listen',4,2,0]],
'Loops that begin away from home':[['ear','4.1'],['room','prog.2']],
'From minor to major in a moment':[['song','got']],
'How many film scores grow':[['song','time']],
'Build a film score from one loop':[['loop',4,0]],
'The same six chords in every key':[['quick',9,'c'],['quick',9,'r'],['room','sig.2']],
'Chord 7, the squeezed chord':[['room','chq.1'],['found','key']],
'The bass ladder':[['left','ladder']],
'Does the bass step or jump?':[['room','step.0']],
'Chords that sound alike':[['ear','5.1']],
'When 5 feels like home':[['song','clocks'],['room','home.2']],
'Hands in the black keys':[['turn'],['scale',1,0,'R'],['quick',1,'c']],
'One key, two names':[['turn'],['scale',6,0,'R'],['room','sig.2']],
'Lift the whole loop':[['loop',6,0],['song','arrival']],
'Change speed together':[['loop',7,0]],
'Your own arrangement':[['own']]};
const LVL={n:'the notes',c:'the chords',r:'naming the chords',i:'the inversions',m:'the chord changes'};
const roomT=id=>{const[a,b]=id.split('.'),e=ROOM.EX.find(x=>x.id===a);return e?[e.t+': '+e.lv[+b].t,a+b]:['',id]};
const songT=id=>(SONGS.find(s=>s.id===id)||S.songs[id]||{}).t||id;
/* Each kind: a title, how to open it, whether it is done, and the words of the check. */
const REF={
turn:(u)=>({t:'Your turn, in the lesson',w:'Play the lesson’s own example correctly.',go:['learn',u.si,'one',u.j],done:()=>!!P().ly?.[u.si+'.'+u.j]}),
room:(u,id)=>{const[t,k]=roomT(id);return{t,w:'Two stars or more in one round.',go:['room',id],done:()=>(P().room[k]?.[0]||0)>=2,min:3}},
quick:(u,k,l)=>({t:`Quick recall: ${LVL[l]} of ${MAJ[k]} major`,w:'Every answer in this group at a steady pace, at least once.',go:['quickd',k],done:()=>{const[a,b]=QUICK.count([k],l,1);return b>0&&a===b},min:2}),
tune:(u,id,k,g)=>({t:'Find a tune: '+TUNES[id].t+(k!=null?' in '+MAJ[k]+' major':''),w:'Find every phrase by ear.',go:['tunek',id,k],done:()=>k!=null?!!P().kd[k]?.[id]:!!P().plays[id],min:4,g}),
left:(u,id)=>({t:'Left hand: '+({a:'held notes',s:'the five-finger drill',pulse:'a pulse that never stops',spread:'the cello spread, broken',float:'floating thirds',ladder:'the bass ladder'})[id],w:'Every note right, up to speed with the clicks.',go:['left',id],done:()=>!!P().ld?.[id],min:3}),
loop:(u,st,k)=>({t:(st?'Chord loop':'Bass loop')+' in '+MAJ[k]+' major',w:'Three correct rounds in a row.',go:['loopk',k],done:()=>!!P().sk[st]?.[k],min:4}),
drill:(u,l)=>({t:'Practise '+l.map(rt).join(' '),w:'Three correct rounds in a row.',go:['drill',l],done:()=>(P().sc['g'+l.join('')]?.best||0)>0,min:4}),
ear:(u,set)=>{const[si,j]=set.split('.').map(Number),E=STAGES[si].ear[j];return{t:'Ear: '+({note:'which number is this note',chord:'which chord is this',mm:'major or minor',loop:'where does the bass go'})[E.k],w:'Four of five right at the first try.',go:['ear','stage'],done:()=>(P().pool[si]||0)>j||(j===STAGES[si].ear.length-1&&(P().best[si]||0)>0),min:2}},
apart:(u,st)=>({t:'Take a piece apart',w:'Find the bass, the chords and the tune.',go:['apart'],done:()=>!!P().ap?.[st],min:4}),
listen:(u,st,n,g)=>({t:'Listen: '+LISTEN[st][n][0],w:'Listen for the one thing it asks.',go:['listen',st,n],done:()=>(P().ls[st]||0)>n,min:2,g}),
found:(u,sec)=>({t:'Foundations: '+({steps:'half and whole steps',scale:'the major scale',int:'intervals',chord:'how chords are built',key:'the chords of a key',inv:'inversions',cof:'the circle of fifths'})[sec],w:'Three questions, at least two right.',go:['foundq',sec],done:()=>(P().fq?.[sec]||0)>=2,min:3}),
scale:(u,k,mi,h)=>({t:`Scale: ${MAJ[k]} major, ${({R:'right hand',L:'left hand',B:'both hands'})[h]}`,w:'One clean round with the clicks.',go:['scalex',k,mi,h],done:()=>(P().scl[k+(mi?'m':'M')+h]?.[0]||0)>=1,min:2}),
pedal:(u,lv)=>({t:'The pedal, step '+(lv+1),w:'Seven of eight changes clean.',go:['pedal',lv],done:()=>(P().ped[lv]?.[0]||0)>=1,min:3}),
song:(u,id,g)=>({t:'Song: '+songT(id),w:'Find its chords by ear, and reach step 3, hands together.',go:['song',id],done:()=>!!P().plays[id]||(P().ss?.[id]||0)>=3,min:5,g}),
own:(u)=>({t:'Your own arrangement, saved on the Songs page',w:'Save one song of your own.',go:['edit'],done:()=>Object.values(S.songs).some(s=>!s.gone&&s.l?.length),min:6})};
const refs=(si,j)=>{const l=STAGES[si].learn[j],L=LINK[l.t]||[];return L.map(([k,...a],n)=>{const r=REF[k]({si,j},...a);r.id=si+'.'+j+'.'+n;r.min??=2;r.k=k;return r})};
/* A unit is passed when its lesson has been seen and every required item is done. */
const seen=(si,j)=>!!P().seen[si+'.'+j];
/* A stage already left behind counts as passed, so that the path starts from where the player is. */
const passed=(si,j)=>si<P().stage||seen(si,j)&&refs(si,j).every(r=>r.g===0||r.done());
/* The first lessons of a stage are taught together on day one; after that, each lesson opens when the one before it is passed. A lesson already seen stays open. */
const open=(si,j)=>{const f=STAGES[si].first;if(seen(si,j))return true;if(si>P().stage)return false;if(j===0)return true;if(!seen(si,j-1))return false;return j<f||passed(si,j-1)};
const state=(si,j)=>!open(si,j)?'locked':!seen(si,j)?'ready':passed(si,j)?'passed':'practising';
const units=si=>STAGES[si].learn.map((l,j)=>({si,j,l,st:state(si,j),refs:refs(si,j)}));
/* The unit to work on today: the first that is open and not passed. */
const current=()=>{const si=P().stage;return units(si).find(u=>u.st!=='passed'&&u.st!=='locked')||null};
const left1=si=>units(si).filter(u=>u.st!=='passed').length;
return{LINK,refs,passed,open,state,units,current,left1}})();
/* ---- the mind map: why a thing is learned, where it sits, and what it builds towards ---- */
const MAP=(()=>{
const strandOf=si=>STAGES[si].learn;
const node=t=>SKILLS.find(k=>k.l[1]===t);
const down=id=>LINKS.filter(([a])=>a===id).map(([,b])=>SKILLS.find(k=>k.id===b));
const up=id=>LINKS.filter(([,b])=>b===id).map(([a])=>SKILLS.find(k=>k.id===a));
/* The lessons around a lesson: the earlier and later ones of the same strand, across stages. */
const strandList=st=>STAGES.flatMap((s,i)=>s.learn.map((l,j)=>({si:i,j,l})).filter(x=>x.l.st===st));
function around(si,j){const l=STAGES[si].learn[j],L=strandList(l.st),i=L.findIndex(x=>x.si===si&&x.j===j),before=L.slice(Math.max(0,i-2),i),after=L.slice(i+1,i+3),n=node(l.t);
 const needs=[...new Set([...before.map(x=>x.l.t),...(n?up(n.id).map(k=>k.t):[])])].slice(0,3),leads=[...new Set([...(n?down(n.id).map(k=>k.t):[]),...after.map(x=>x.l.t)])].slice(0,3);
 return{l,needs,leads,skill:n?n.t:null,goal:STAGES[si].can.replace(/^You can /,'')}}
/* A small diagram: what comes before, this lesson, what it leads to, and the practice under it. */
const box=(x,y,w,h,t,cls)=>`<g class="mb ${cls||''}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/><foreignObject x="${x+6}" y="${y+4}" width="${w-12}" height="${h-8}"><div xmlns="http://www.w3.org/1999/xhtml" class="mbt">${esc(t)}</div></foreignObject></g>`;
const arrow=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1} C ${(x1+x2)/2} ${y1}, ${(x1+x2)/2} ${y2}, ${x2} ${y2}" fill="none" stroke="var(--mut)" stroke-width="1.6" marker-end="url(#mar)"/>`;
function svg(a,practice){const W=760,colW=200,H=Math.max(a.needs.length,a.leads.length,1)*54+20+(practice.length?54:0);const cy=(n,i)=>20+i*54+(Math.max(a.needs.length,a.leads.length,1)-n)*27;
 let o=`<svg viewBox="0 0 ${W} ${H+8}" class="mindmap" role="img" aria-label="Where this sits in the course"><defs><marker id="mar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10z" fill="var(--mut)"/></marker></defs>`;
 const midY=10+(Math.max(a.needs.length,a.leads.length,1)*54)/2-22;
 a.needs.forEach((t,i)=>{const y=cy(a.needs.length,i);o+=box(0,y,colW,44,t,'pre')+arrow(colW,y+22,280,midY+22)});
 o+=box(280,midY,colW,44,a.l.t,'me');
 a.leads.forEach((t,i)=>{const y=cy(a.leads.length,i);o+=arrow(480,midY+22,560,y+22)+box(560,y,colW,44,t,'post')});
 if(practice.length){const y=H-44;o+=`<path d="M380 ${midY+44}V${y}" stroke="var(--mut)" stroke-width="1.6" stroke-dasharray="4 4"/>`;const w=Math.min(colW,(W-10*(practice.length-1))/practice.length),x0=380-(practice.length*w+10*(practice.length-1))/2;practice.forEach((t,i)=>o+=box(Math.max(0,x0+i*(w+10)),y,w,44,t,'prac'))}
 return o+'</svg>'}
/* The panel shown with a lesson, and with anything that practises it. */
function panel(si,j,o={}){const a=around(si,j),refs=COURSE.refs(si,j),prac=refs.map(r=>r.t.replace(/^[^:]*: /,'')).slice(0,4),st=STRAND[a.l.st]||['Lesson'];
 return`<section class="why"><h2>${o.title||'Why this, and where it leads'}</h2><div class="whyg"><div><p class="eyebrow ${st[1]||'accent'}">Why you learn it</p><p>${esc(a.l.w)}</p></div><div><p class="eyebrow ${st[1]||'accent'}">Where it sits</p><p>Stage ${si+1}, unit ${j+1} of ${STAGES[si].learn.length}, in the ${st[0].toLowerCase()} strand.${a.skill?` It is the skill “${a.skill}” on the map.`:''} By the end of this stage, you can ${esc(a.goal)}</p></div><div><p class="eyebrow ${st[1]||'accent'}">What it builds</p><p>${a.leads.length?`It leads to ${a.leads.map(t=>'“'+esc(t)+'”').join(', ')}.`:'It is one of the last steps of the course.'}${prac.length?` You make it automatic with ${prac.map(t=>esc(t.toLowerCase())).join(', ')}.`:''}</p></div></div>${svg(a,prac)}${o.link!==false?`<p class="sm"><button class="sm" data-go="map">See the whole path</button>${o.lesson?` <button class="sm" data-go="learn" data-a="${si}" data-one="${j}">Open the lesson</button>`:''}</p>`:''}</section>`}
/* Which lesson a piece of practice belongs to. */
function owner(kind,id){for(const t in COURSE.LINK){const L=COURSE.LINK[t];if(L.some(([k,...a])=>k===kind&&(id==null||String(a[0])===String(id)||(kind==='room'&&String(a[0]).split('.')[0]===String(id).split('.')[0])))){const w=WHERE[t];if(w)return{si:w[0],j:w[1],t}}}return null}
const line=(kind,id,fallback)=>{const o=owner(kind,id);if(!o)return fallback||'';const l=STAGES[o.si].learn[o.j];return`<details class="tip why1"><summary>Why this, and where it sits</summary><p><b>It belongs to unit ${o.j+1} of stage ${o.si+1}, “${esc(o.t)}”.</b> ${esc(l.w)}</p>${panel(o.si,o.j,{title:'',lesson:1})}</details>`};
return{around,panel,owner,line,svg}})();
COURSE.map=MAP;
