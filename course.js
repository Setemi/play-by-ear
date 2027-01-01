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
'Count in threes':[['turn'],['song','inter',3,0]],
'Music as a language':[],
'Half steps and whole steps':[['turn'],['found','steps']],
'All seven notes, from any home':[['turn'],['found','scale'],['room','blk.0']],
'Play a whole scale':[['turn'],['scale',0,0,'R'],['scale',0,0,'L']],
'The same five notes in a new home':[['turn'],['tune','ode',7],['scales','7MR,7ML']],
'Know a key without counting':[['quick',7,'n'],['room','blk.1']],
'Intervals':[['room','iv.0'],['room','kiv.0'],['room','wider.0'],['found','int']],
'Build a chord':[['turn'],['found','chord']],
'Move the same shape':[['turn'],['quick',0,'c'],['ear','1.0']],
'Listen to the lowest note':[['ear','1.1'],['room','prog.0']],
'Put your hands together':[['left','s'],['loop',1,0]],
'Chords that use a black key':[['turn'],['quick',7,'c'],['scales','2MR,2ML,5MR,5ML']],
'Turn major into minor':[['room','chq.0'],['room','kch.0']],
'The seven chords of a key':[['found','key']],
'Name any chord in any key':[['quick',0,'r'],['quick',7,'r']],
'Put a low note under a tune':[['tune','ode',0]],
'A pulse that never stops':[['left','pulse']],
'Hear what changes':[['ear','1.1']],
'Slow down to speed up':[['loop',1,7],['song','birds'],['scales','0MR2,0ML2']],
'Meet chord 6':[['turn'],['ear','2.0'],['quick',0,'c']],
'One loop, many songs':[['loop',2,0],['room','prog.1']],
'Find home in a recording':[['room','home.1'],['listen',2,2,0]],
'Play along with the real recording':[['song','scientist']],
'Notes below home':[['turn'],['tune','amazing']],
'The circle of fifths':[['found','cof'],['room','sig.0',0],['scales','9MR,9ML,10MR,10ML']],
'Every major key has a minor partner':[['room','scq.0'],['room','ksc.0']],
'Move your hand less':[['song','letitbe',6]],
'Fourths, sixths and sevenths':[['turn'],['room','iv.1'],['room','kiv.1']],
'See the root in any shape':[['found','inv'],['room','inv.0'],['room','kch.1'],['quick',0,'i']],
'Count the shared notes':[['turn'],['chg','1-4-5-1',0,'R'],['chg','1-5-6-4',0,'R'],['chg','1-5-6-4',0,'B',0]],
'The method, in order':[['apart',2]],
'Put chords under a tune':[['song','letitbe'],['chg','1-4-5-1',0,'L']],
'A tune on black keys only':[['tune','amazing',6],['scale',0,0,'B',0]],
'The same chords in a new order':[['drill',[1,6,4,5]],['chg','1-6-4-5',0,'R']],
'Let the tune be the loudest part':[['song','free']],
'Three ways to play a chord':[['song','inter',4]],
'Travel with one chord':[['turn']],
'Let the pedal join the chords':[['pedal',0]],
'The cello spread':[['left','spread'],['pedal',1,0]],
'Split a beat into three':[['turn'],['song','perfect',4,0]],
'How chord shapes feel':[['quick',2,'c'],['quick',9,'c'],['scales','4MR,4ML'],['chg','1-4-5-1',9,'R'],['chg','1-4-5-1',9,'L'],['chg','1-4-5-1',8,'R',0]],
'How minor chords feel':[['quick',4,'c'],['quick',10,'c'],['scales','3MR,3ML']],
'Keep the notes, change the chord':[['turn']],
'A beginning and an ending':[['song','wowy',5],['pedal',2,0]],
'When 6 feels like home':[['ear','4.0'],['room','home.2']],
'High notes above home':[['turn'],['tune','elise']],
'Chords 2 and 3':[['turn'],['quick',0,'c'],['room','prog.3'],['chg','2-5-1-6',0,'R'],['chg','1-6-1-3-1-m1-1',0,'R',0]],
'The raised note in minor keys':[['drill',[6,2,13,6]],['room','scq.1'],['scales','0mR,0mL'],['chg','6-2-13-6',0,'R'],['chg','6-2-13-6',0,'L']],
'The floating third':[['left','float']],
'Two notes can be a theme':[['listen',4,2,0]],
'Loops that begin away from home':[['ear','4.1'],['room','prog.2'],['scales','7mR,7mL,5mR,5mL']],
'From minor to major in a moment':[['song','got'],['scales','3mR,3mL,10mR,10mL']],
'How many film scores grow':[['song','time']],
'Build a film score from one loop':[['loop',4,0],['scales','2mR,2mL']],
'The same six chords in every key':[['quick',9,'c'],['quick',9,'r'],['room','sig.2'],['scales','8MR,8ML'],['chg','1-5-6-4',9,'R'],['chg','1-5-6-4',9,'L']],
'Chord 7, the squeezed chord':[['room','chq.1'],['quick',0,'c'],['quick',9,'c'],['scales','9mR,9mL'],['chg','1-6-4-2-7-5-3-1',0,'R'],['chg','1-4-7-3-6-2-5-1',0,'R',0]],
'The bass ladder':[['left','ladder'],['scales','4mR,4mL']],
'Does the bass step or jump?':[['room','step.0'],['scales','8mR,8mL']],
'Chords that sound alike':[['ear','5.1']],
'When 5 feels like home':[['drill',[5,2,1,1]],['song','clocks']],
'Hands in the black keys':[['turn'],['scales','1MR,1ML'],['quick',1,'c'],['song','sky'],['chg','1-4-5-1',1,'R']],
'One key, two names':[['turn'],['room','blk.2'],['scale',6,0,'R'],['scale',6,0,'L'],['quick',6,'c'],['scales','11MR,11ML'],['chg','1-4-5-1',1,'L']],
'Lift the whole loop':[['loop',6,0],['song','arrival'],['scales','11mR,11mL,1mR,1mL'],['chg','M12',0,'R'],['chg','M12',0,'L',0]],
'Change speed together':[['song','time',5],['scales','6mR,6mL'],['allscales',0],['chg','m12',0,'R'],['chg','m12',0,'L',0]],
'Your own arrangement':[['own']]};
const LVL={n:'the notes',c:'the chords',r:'naming the chords',i:'the inversions',m:'the chord changes'};
const roomT=id=>{const[a,b]=id.split('.'),e=ROOM.EX.find(x=>x.id===a);return e?[e.t+': '+e.lv[+b].t,a+b]:['',id]};
const songT=id=>(SONGS.find(s=>s.id===id)||S.songs[id]||{}).t||id;
/* Each kind: a title, how to open it, whether it is done, and the words of the check. */
const REF={
turn:(u)=>{const c=STAGES[u.si].learn[u.j],has=c.y||c.yc||c.yk||c.tap;return{t:has?'Your turn, in the lesson':'Listen and watch, in the lesson',w:has?'Play the lesson’s own example correctly.':'Hear the example through once.',go:['learn',u.si,'one',u.j],done:()=>!!P().ly?.[u.si+'.'+u.j]}},
room:(u,id)=>{const[t,k]=roomT(id);return{t,w:'Two stars or more in one round.',go:['room',id],done:()=>(P().room[k]?.[0]||0)>=2,min:3}},
quick:(u,k,l)=>({t:`Quick recall: ${LVL[l]} of ${MAJ[k]} major`,w:'Every answer in this group at a steady pace, at least once.',go:['quickd',k],done:()=>{const[a,b]=QUICK.count([k],l,1);return b>0&&a===b},min:2}),
tune:(u,id,k,g)=>({t:'Find a tune: '+TUNES[id].t+(k!=null?' in '+MAJ[k]+' major':''),w:'Find every phrase by ear.',go:['tunek',id,k],done:()=>k!=null?!!P().kd[k]?.[id]:!!P().plays[id],min:4,g}),
left:(u,id)=>({t:'Left hand: '+({a:'held notes',s:'the five-finger drill',pulse:'a pulse that never stops',spread:'the cello spread, broken',float:'floating thirds',ladder:'the bass ladder'})[id],w:'Every note right, up to speed with the clicks.',go:['left',id],done:()=>!!P().ld?.[id],min:3}),
loop:(u,st,k)=>({t:st===6?'Chord loop that moves to a new key':st===7?'Chord loop with the last chords hidden':(st?'Chord loop':'Bass loop')+' in '+MAJ[k]+' major',w:'Three correct rounds in a row.',go:['loopk',k],done:()=>!!P().sk[st]?.[k],min:4}),
drill:(u,l)=>({t:'Practise '+l.map(rt).join(' '),w:'Three correct rounds in a row.',go:['drill',l],done:()=>(P().sc['g'+l.join('')]?.best||0)>0,min:4}),
ear:(u,set)=>{const[si,j]=set.split('.').map(Number),E=STAGES[si].ear[j];return{t:'Ear: '+({note:'which number is this note',chord:'which chord is this',mm:'major or minor',loop:'where does the bass go'})[E.k],w:E.k==='loop'?'Two of three loops right at the first try.':'Four of five right at the first try.',go:['ear','stage'],done:()=>(P().pool[si]||0)>j||(j===STAGES[si].ear.length-1&&(P().best[si]||0)>0),min:2}},
apart:(u,st)=>({t:'Take a piece apart',w:'Find the bass, the chords and the tune.',go:['apart'],done:()=>!!P().ap?.[st],min:4}),
listen:(u,st,n,g)=>({t:'Listen: '+LISTEN[st][n][0],w:'Listen for the one thing it asks.',go:['listen',st,n],done:()=>(P().ls[st]||0)>n,min:2,g}),
found:(u,sec)=>({t:'Foundations: '+({steps:'half and whole steps',scale:'the major scale',int:'intervals',chord:'how chords are built',key:'the chords of a key',inv:'inversions',cof:'the circle of fifths'})[sec],w:'Three questions, at least two right.',go:['foundq',sec],done:()=>(P().fq?.[sec]||0)>=2,min:3}),
/* Two hands together, and the pedal with the hands, can be checked only through the cable, so they are offered but never required. */
scale:(u,k,mi,h,g)=>({t:`Scale: ${(mi?MIN:MAJ)[k]} ${mi?'minor':'major'}, ${({R:'right hand',L:'left hand',B:'both hands'})[h]}`,w:g===0?'One clean round with the clicks. The app can check both hands only through the cable or on the screen keys.':'One clean round with the clicks. If you use the microphone, play it without the clicks, evenly and without a pause.',go:['scalex',k,mi,h],done:()=>SCALES.ever(SCALES.it(k,mi,h)),min:2,g}),
/* A set of scales, each hand alone: one clean round of every one. */
scales:(u,ids,g)=>{const a=ids.split(',').map(SCALES.parse),n=a.filter(SCALES.ever).length;return{t:'Scales: '+SCALES.setName(ids),w:`One clean round of each with the clicks, ${a.length} in all. If you use the microphone, play them without the clicks, evenly and without a pause.${n&&n<a.length?` You have done ${n}.`:''}`,go:['scalerun',ids,1],done:()=>a.every(SCALES.ever),min:Math.max(2,Math.min(6,a.length-n)),g}},
allscales:(u,g)=>({t:'All 24 scales, each hand over two octaves',w:'Reach the star on as many as you like. Nothing waits for this.',go:['scales'],done:()=>RING.every(k=>[0,1].every(mi=>['R','L'].every(h=>SCALES.mastered(SCALES.it(k,mi,h,2))))),min:3,g}),
/* A progression by the shortest way: one clean round from each of the three starting positions. */
chg:(u,s,k,h,g)=>{const n=CHANGES.tri3(s,k,h).filter(x=>CHANGES.rec(x)?.[0]>0).length;return{t:'Chord changes: '+CHANGES.title(s,k,h),w:`One clean round from each of the three starting positions, with no keys shown.${n&&n<3?` You have done ${n}.`:''}`,go:['change',s,k,h,1],done:()=>CHANGES.ever(s,k,h),min:3,g}},
pedal:(u,lv,g)=>({t:'The pedal, step '+(lv+1),w:'Seven of eight changes clean.'+(g===0?' The app can check your hands and foot together only through the cable.':''),go:['pedal',lv],done:()=>(P().ped[lv]?.[0]||0)>=1,min:3,g}),
song:(u,id,step=3,g)=>({t:'Song: '+songT(id)+(step>3?', to step '+step:''),w:step>3?`Reach step ${step}, ${['','','','','a pattern instead of plain chords','the speed of the recording','smooth changes'][step]}.`:'Find its chords by ear, and reach step 3, hands together.',go:['song',id],done:()=>(P().ss?.[id]||0)>=step||step<=3&&!!P().plays[id],min:5,g}),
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
/* What each lesson rests on and what it leads to, written by hand. Strand neighbours are the fallback. */
const TIES={
'Every song has a home':[[],['Use numbers for the notes','How to find a note by ear','Find home in a recording']],
'Sit well and shape your hand':[[],['Join the notes together','Give your left hand one job']],
'Find middle C':[[],['Use numbers for the notes','Meet the black keys']],
'Use numbers for the notes':[['Every song has a home','Find middle C'],['How to find a note by ear','Notes 6 and 7','Build a chord']],
'How to find a note by ear':[['Every song has a home','Use numbers for the notes'],['Join the notes together','Find home in a recording','The method, in order']],
'Join the notes together':[['Sit well and shape your hand','Use numbers for the notes'],['Pass your thumb under','Put a low note under a tune']],
'Count the beat':[[],['Give your left hand one job','Count in threes','A pulse that never stops']],
'Give your left hand one job':[['Sit well and shape your hand','Count the beat'],['Put your hands together','Put a low note under a tune']],
'Most songs have three layers':[['Every song has a home'],['Listen to the lowest note','The method, in order']],
'Meet the black keys':[['Find middle C'],['Half steps and whole steps','Chords that use a black key','Hands in the black keys']],
'Pass your thumb under':[['Join the notes together'],['Notes 6 and 7','Play a whole scale']],
'Notes 6 and 7':[['Use numbers for the notes','Pass your thumb under'],['All seven notes, from any home','Meet chord 6','Notes below home']],
'Count in threes':[['Count the beat'],['Split a beat into three']],
'Music as a language':[['Every song has a home'],['Build a chord','One loop, many songs']],
'Half steps and whole steps':[['Meet the black keys'],['All seven notes, from any home','Intervals','Build a chord']],
'All seven notes, from any home':[['Half steps and whole steps','Notes 6 and 7'],['Play a whole scale','The same five notes in a new home','The seven chords of a key']],
'Play a whole scale':[['Pass your thumb under','All seven notes, from any home'],['Know a key without counting','Hands in the black keys']],
'The same five notes in a new home':[['All seven notes, from any home'],['Know a key without counting','The circle of fifths']],
'Know a key without counting':[['All seven notes, from any home','The same five notes in a new home'],['Name any chord in any key','The same six chords in every key']],
'Intervals':[['Half steps and whole steps'],['Build a chord','Turn major into minor','Fourths, sixths and sevenths']],
'Build a chord':[['Use numbers for the notes','Intervals'],['Move the same shape','Turn major into minor','The seven chords of a key']],
'Move the same shape':[['Build a chord'],['Listen to the lowest note','Put your hands together','Chords that use a black key']],
'Listen to the lowest note':[['Most songs have three layers','Move the same shape'],['Put your hands together','Find home in a recording','Does the bass step or jump?']],
'Put your hands together':[['Give your left hand one job','Move the same shape'],['Put a low note under a tune','One loop, many songs']],
'Chords that use a black key':[['Meet the black keys','Move the same shape'],['Name any chord in any key','How chord shapes feel']],
'Turn major into minor':[['Intervals','Build a chord'],['The seven chords of a key','Meet chord 6','How minor chords feel']],
'The seven chords of a key':[['All seven notes, from any home','Turn major into minor'],['Name any chord in any key','Meet chord 6','Chords 2 and 3','Chord 7, the squeezed chord']],
'Name any chord in any key':[['Know a key without counting','The seven chords of a key'],['The same six chords in every key','One key, two names']],
'Put a low note under a tune':[['Join the notes together','Put your hands together'],['Put chords under a tune','Let the tune be the loudest part']],
'A pulse that never stops':[['Count the beat','Give your left hand one job'],['Three ways to play a chord','The cello spread']],
'Hear what changes':[['Listen to the lowest note'],['Find home in a recording','Chords that sound alike']],
'Slow down to speed up':[['Put your hands together'],['Play along with the real recording','Change speed together']],
'Meet chord 6':[['Turn major into minor','The seven chords of a key'],['One loop, many songs','When 6 feels like home']],
'One loop, many songs':[['Put your hands together','Meet chord 6'],['Play along with the real recording','The same chords in a new order','Loops that begin away from home']],
'Find home in a recording':[['Every song has a home','How to find a note by ear'],['The method, in order','When 6 feels like home','When 5 feels like home']],
'Play along with the real recording':[['Slow down to speed up','One loop, many songs'],['The method, in order','Change speed together']],
'Notes below home':[['Notes 6 and 7'],['High notes above home','Put chords under a tune']],
'The circle of fifths':[['The same five notes in a new home'],['Every major key has a minor partner','The same six chords in every key','Lift the whole loop']],
'Every major key has a minor partner':[['The circle of fifths','Meet chord 6'],['When 6 feels like home','The raised note in minor keys']],
'Move your hand less':[['Build a chord','Move the same shape'],['See the root in any shape','The bass ladder']],
'Fourths, sixths and sevenths':[['Intervals'],['The cello spread','The floating third']],
'See the root in any shape':[['Move your hand less','Name any chord in any key'],['Count the shared notes','The bass ladder','Chords that sound alike']],
'Count the shared notes':[['Move your hand less','See the root in any shape','Meet chord 6'],['How chord shapes feel','Chords 2 and 3','The same six chords in every key']],
'The method, in order':[['How to find a note by ear','Most songs have three layers','Find home in a recording'],['Put chords under a tune','Your own arrangement']],
'Put chords under a tune':[['Put a low note under a tune','Build a chord'],['Let the tune be the loudest part','Your own arrangement']],
'A tune on black keys only':[['Meet the black keys','Notes below home'],['Hands in the black keys']],
'The same chords in a new order':[['One loop, many songs'],['Loops that begin away from home','Does the bass step or jump?']],
'Let the tune be the loudest part':[['Put chords under a tune'],['Three ways to play a chord','Your own arrangement']],
'Three ways to play a chord':[['A pulse that never stops','One loop, many songs'],['The cello spread','How many film scores grow']],
'Travel with one chord':[['Move the same shape'],['Lift the whole loop']],
'Let the pedal join the chords':[['Put your hands together'],['The cello spread','The floating third']],
'The cello spread':[['Fourths, sixths and sevenths','Let the pedal join the chords'],['The floating third','The bass ladder']],
'Split a beat into three':[['Count the beat','Count in threes'],['Change speed together']],
'How chord shapes feel':[['Chords that use a black key'],['How minor chords feel','Hands in the black keys']],
'How minor chords feel':[['Turn major into minor','How chord shapes feel'],['The same six chords in every key']],
'Keep the notes, change the chord':[['Move your hand less'],['Two notes can be a theme','From minor to major in a moment']],
'A beginning and an ending':[['Three ways to play a chord'],['Build a film score from one loop','Your own arrangement']],
'When 6 feels like home':[['Meet chord 6','Every major key has a minor partner'],['The raised note in minor keys','Loops that begin away from home']],
'High notes above home':[['Notes below home'],['Two notes can be a theme']],
'Chords 2 and 3':[['The seven chords of a key'],['The same six chords in every key','Chords that sound alike']],
'The raised note in minor keys':[['When 6 feels like home','Every major key has a minor partner'],['From minor to major in a moment','Chord 7, the squeezed chord']],
'The floating third':[['The cello spread','Fourths, sixths and sevenths'],['The bass ladder']],
'Two notes can be a theme':[['High notes above home','Keep the notes, change the chord'],['How many film scores grow']],
'Loops that begin away from home':[['One loop, many songs','When 6 feels like home'],['When 5 feels like home']],
'From minor to major in a moment':[['Turn major into minor','The raised note in minor keys'],['Chords that sound alike']],
'How many film scores grow':[['Three ways to play a chord','Two notes can be a theme'],['Build a film score from one loop']],
'Build a film score from one loop':[['How many film scores grow','A beginning and an ending'],['Your own arrangement']],
'The same six chords in every key':[['Name any chord in any key','Chords 2 and 3'],['Hands in the black keys','Lift the whole loop']],
'Chord 7, the squeezed chord':[['The seven chords of a key','The raised note in minor keys'],['Chords that sound alike']],
'The bass ladder':[['The cello spread','See the root in any shape'],['Your own arrangement']],
'Does the bass step or jump?':[['Listen to the lowest note','The same chords in a new order'],['Chords that sound alike']],
'Chords that sound alike':[['Chords 2 and 3','Does the bass step or jump?'],['When 5 feels like home']],
'When 5 feels like home':[['Find home in a recording','Loops that begin away from home'],['Your own arrangement']],
'Hands in the black keys':[['Meet the black keys','How chord shapes feel'],['One key, two names']],
'One key, two names':[['Hands in the black keys','Name any chord in any key'],['Lift the whole loop']],
'Lift the whole loop':[['The circle of fifths','The same six chords in every key'],['Change speed together']],
'Change speed together':[['Slow down to speed up','Split a beat into three'],['Your own arrangement']],
'Your own arrangement':[['The method, in order','Put chords under a tune','The bass ladder'],[]]};
function around(si,j){const l=STAGES[si].learn[j],T=TIES[l.t],L=strandList(l.st),i=L.findIndex(x=>x.si===si&&x.j===j),n=node(l.t);
 const needs=T?T[0]:L.slice(Math.max(0,i-2),i).map(x=>x.l.t),leads=T?T[1]:L.slice(i+1,i+3).map(x=>x.l.t);
 return{l,needs:needs.slice(0,3),leads:leads.slice(0,3),skill:n?n.t:null,goal:STAGES[si].can.replace(/^You can /,'')}}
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
 return'<div class="scroll">'+o+'</svg></div>'}
/* The panel shown with a lesson, and with anything that practises it. */
function panel(si,j,o={}){const a=around(si,j),refs=COURSE.refs(si,j),prac=refs.map(r=>r.t).slice(0,4),st=STRAND[a.l.st]||['Lesson'];
 return`<section class="why"><h2>${o.title||'Why this, and where it leads'}</h2><div class="whyg">${o.noWhy?'':`<div><p class="eyebrow ${st[1]||'accent'}">Why you learn it</p><p>${esc(a.l.w)}</p></div>`}<div><p class="eyebrow ${st[1]||'accent'}">Where it sits</p><p>Stage ${si+1}, unit ${j+1} of ${STAGES[si].learn.length}, in the ${st[0].toLowerCase()} strand.${a.skill?` It is the skill “${a.skill}” on the map.`:''} By the end of this stage, you can ${esc(a.goal)}</p></div><div><p class="eyebrow ${st[1]||'accent'}">What it builds</p><p>${a.leads.length?`It leads to ${a.leads.map(t=>'“'+esc(t)+'”').join(', ')}.`:'It is one of the last steps of the course.'}${prac.length?` You make it automatic with: ${prac.map(esc).join('; ')}.`:''}</p></div></div>${o.noWhy?'':''}${svg(a,prac)}<p class="mut sm mleg">Grey boxes are what this unit rests on. The blue box is this unit. Amber boxes are how you practise it. The boxes on the right are what it leads to.</p>${o.link!==false?`<p class="sm"><button class="sm" data-go="map">See the whole path</button>${o.lesson?` <button class="sm" data-go="learn" data-a="${si}" data-one="${j}">Open the lesson</button>`:''}</p>`:''}</section>`}
/* Which lesson a piece of practice belongs to. */
function owner(kind,id){for(const t in COURSE.LINK){const L=COURSE.LINK[t];if(L.some(([k,...a])=>k===kind&&(id==null||String(a[0])===String(id)||(kind==='room'&&String(a[0]).split('.')[0]===String(id).split('.')[0])))){const w=WHERE[t];if(w)return{si:w[0],j:w[1],t}}}return null}
const line=(kind,id,fallback)=>{const o=owner(kind,id);if(!o)return fallback||'';const l=STAGES[o.si].learn[o.j];return`<details class="tip why1"><summary>Why this, and where it sits</summary><p><b>It belongs to unit ${o.j+1} of stage ${o.si+1}, “${esc(o.t)}”.</b> ${esc(l.w)}</p>${panel(o.si,o.j,{title:'',lesson:1,noWhy:1})}</details>`};
return{around,panel,owner,line,svg}})();
COURSE.map=MAP;
