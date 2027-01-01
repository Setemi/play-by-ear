'use strict';
/* Scales, hand by hand: all 12 major and 12 minor scales, each hand alone and then both, over one octave and then two.
   One player is used everywhere: the scale of the day, the scales inside the lessons, and the drill on the Practice page.
   Loaded after examples.js and practice.js and before app.js, whose helpers are used only when a function here runs. */
const SCALES=(()=>{
const GAP=[0,1,2,5,12,30,60],KNOWN=3,FAST={R:100,L:100,B:80},LOW=40,HIGH=144;
const HAND={R:'right hand',L:'left hand',B:'both hands'},OCT={1:'one octave',2:'two octaves'};
/* The six steps of every scale, in the order they are learned. */
const STEPS=[['R',1],['L',1],['R',2],['L',2],['B',1],['B',2]];
const it=(k,mi,h,o=1)=>({k,mi,h,o,id:k+(mi?'m':'M')+h+(o===2?'2':'')});
const parse=s=>{const[,k,q,h,o]=/^(\d+)([mM])([RLB])(2?)$/.exec(s);return it(+k,q==='m'?1:0,h,o?2:1)};
/* A record is [strength, day last practised, day of the last clean round, speed, best clean speed, 1 if the last day's rounds were not clean]. Strength counts the different days with a clean round, and it never falls: a round that was not clean only brings the scale back the next day. */
const rec=x=>P().scl[x.id],str=x=>rec(x)?.[0]||0,best=x=>rec(x)?.[4]||0;
const ever=x=>str(x)>0||best(x)>0,known=x=>str(x)>=KNOWN,mastered=x=>known(x)&&best(x)>=FAST[x.h];
function mark(x,ok,bpm,spd){const p=P(),d=today(),r=p.scl[x.id]||(p.scl[x.id]=[0,0,0,60]);r[4]??=0;r[5]??=0;
 if(ok){if(r[2]!==d){r[0]=Math.min(6,r[0]+1);r[2]=d}r[4]=Math.max(r[4],spd);r[5]=0}else if(r[2]!==d)r[5]=1;
 r[1]=d;r[3]=bpm;if(ok)kdone(x.mi?'minor':'scale',x.k);save();return r}
const key=x=>(x.mi?MIN:MAJ)[x.k]+(x.mi?' minor':' major'),full=x=>`${key(x)}, ${HAND[x.h]}, ${OCT[x.o]}`;
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];

/* ---- what comes next ---- */
const minorOk=()=>knows('The raised note in minor keys'),micOnly=()=>!!mic&&!midi;
/* Two octaves come when one octave is known, and both hands come when each hand is known alone. A step that has been started stays open. */
const may=x=>{const a=(h,o)=>known(it(x.k,x.mi,h,o));if(rec(x))return true;if(x.h!=='B')return x.o===1?!x.mi||['R','L'].every(h=>ever(it(x.k,0,h))):a(x.h,1);return x.o===1?a('R',1)&&a('L',1):a('B',1)&&a('R',2)&&a('L',2)};
const open=all=>(all?RING:QUICK.reached()).flatMap(k=>(minorOk()?[0,1]:[0]).flatMap(mi=>STEPS.map(([h,o])=>it(k,mi,h,o)))).filter(x=>may(x)&&!(x.h==='B'&&micOnly()));
/* Repeats and new steps take turns, until several are still unsettled. */
function choose(skip,all){const p=P();p.sclN??=0;const d=today(),a=open(all).filter(x=>x.id!==skip),seen=a.filter(rec),due=seen.filter(x=>rec(x)[1]<d&&d-rec(x)[1]>=(rec(x)[5]?1:GAP[str(x)])).sort((x,y)=>str(x)-str(y)||rec(x)[1]-rec(y)[1]),fresh=a.find(x=>!rec(x)),weak=seen.filter(x=>str(x)<2&&rec(x)[1]<d).length;
 return fresh&&weak<=4&&(!due[0]||p.sclN%2)?fresh:due[0]||fresh||seen.sort((x,y)=>rec(x)[1]-rec(y)[1]||str(x)-str(y))[0]||it(0,0,'R')}

/* ---- the notes ---- */
const MAJS=[0,2,4,5,7,9,11],HMIN=[0,2,3,5,7,8,11];
/* The right hand begins between the G below middle C and the F sharp above it, and the left hand one octave lower. */
const first=(x,h)=>{const pc=mod(x.k+(x.mi?9:0),12);return(pc<=6?60+pc:48+pc)-(h==='L'?12:0)};
const up=x=>[...Array(x.o)].flatMap((_,o)=>(x.mi?HMIN:MAJS).map(s=>s+12*o)).concat(12*x.o);
const hands=x=>x.h==='B'?['R','L']:[x.h];
const where=m=>{const n=nn(m),i=Math.ceil((60-m)/12);return m===60?'middle C':m>60?`the ${n} above middle C`:i===1?`the ${n} below middle C`:`the second ${n} below middle C`};
/* The places where the hand moves: in the right hand the thumb passes under, and in the left hand a finger crosses over. */
const moves=(x,h)=>{const f=BLOCKS.fingers(x.k,x.mi,x.o,h);return[...f].map((c,i)=>i).filter(i=>i&&(h==='R'?f[i]==='1':f[i-1]==='1'))};
/* A note met a second time is called the higher one going up, and the lower one coming down. */
const again=(a,w)=>a.map((n,i)=>a.indexOf(n)<i?`the ${w} ${n}`:n);
const moveText=(x,h)=>{const f=BLOCKS.fingers(x.k,x.mi,x.o,h),u=up(x),s=first(x,h),a=moves(x,h),d=[...a].reverse(),nm=i=>nn(s+u[i]),under=(l,w)=>again(l.map(nm),w).join(', then '),over=(l,g,w)=>again(l.map(nm),w).map((n,q)=>`finger ${f[g[q]]} ${q?'':'over your thumb '}onto ${n}`).join(', then ');
 const b=d.map(i=>i-1);return h==='R'?`Going up, pass your thumb under onto ${under(a,'higher')}. Coming down, bring ${over(b,b,'lower')}.`:`Going up, bring ${over(a,a,'higher')}. Coming down, pass your thumb under onto ${under(b,'lower')}.`};

/* ---- worked examples, shown before the first scale of each kind ---- */
const ex=(k,mi,f)=>{const T0=T;T=home(k);try{return{k,num:1,...f()}}finally{T=T0}};
const run1=(a,h,d=1)=>a.map((m,i)=>({m,t:i*d,d:i===a.length-1?1.8:d*.97,v:.68,h:h==='L'?'L':undefined}));
const S=(x,ev,lit)=>({x,ev,lit});
function part(x,h){const s=first(x,h),a=up(x).map(i=>s+i);return{a,f:BLOCKS.fingers(x.k,x.mi,x.o,h),ev:(i,j)=>run1(a.slice(i,j+1),h),dn:(i,j)=>run1(a.slice(j,i+1).reverse(),h),all:()=>run1([...a,...a.slice(0,-1).reverse()],h)}}
const EX={
R1:()=>[ex(0,0,()=>{const p=part(it(0,0,'R'),'R');return{q:'C major, right hand',s:[
 S('Put your right thumb on middle C. Play C, D and E with fingers 1, 2 and 3.',p.ev(0,2),p.a.slice(0,3)),
 S('While finger 3 still holds E, slide your thumb underneath it and play F.',p.ev(2,3),[p.a[3]]),
 S('Your hand now has five fingers ready for the last five notes. Play F, G, A, B and C with fingers 1, 2, 3, 4 and 5.',p.ev(3,7),p.a.slice(3)),
 S('To come down, play back to F, where your thumb is. Then bring finger 3 over your thumb and onto E.',p.dn(7,2),[p.a[2]]),
 S('Here is the whole scale, up and down, with one note for each count. Listen to how each note joins the next, even where the hand moves. That is what you are aiming for.',p.all())]}}),
 ex(5,0,()=>{const p=part(it(5,0,'R'),'R');return{q:'F major, right hand',s:[
 S('Many scales use the same fingers as C major, but some need different ones. F major has a black key, B♭, as its fourth note. In a scale the thumb plays only white keys, so finger 4 takes the B♭.',p.ev(0,3),p.a.slice(0,4)),
 S('Now pass your thumb under onto C, the next white key.',p.ev(3,4),[p.a[4]]),
 S('Carry on with fingers 1, 2, 3 and 4. This scale ends on finger 4, not on finger 5.',p.ev(4,7),p.a.slice(4)),
 S('Here is the whole scale. The finger table on the next page shows you where your hand moves in every scale.',p.all())]}})],
L1:()=>[ex(0,0,()=>{const p=part(it(0,0,'L'),'L');return{q:'C major, left hand',s:[
 S('Put your left little finger, finger 5, on the C below middle C. Play C, D, E, F and G with fingers 5, 4, 3, 2 and 1.',p.ev(0,4),p.a.slice(0,5)),
 S('Your thumb is on G. Keep it there, and bring finger 3 over it and onto A.',p.ev(4,5),[p.a[5]]),
 S('Finish with fingers 2 and 1, on B and middle C.',p.ev(5,7),p.a.slice(5)),
 S('To come down, play C, B and A. Then pass your thumb under finger 3 and onto G, and carry on down to finger 5.',p.dn(7,0),[p.a[4]]),
 S('Here is the whole scale, up and down. In the left hand a finger crosses over going up, and the thumb passes under coming down. The right hand does the opposite.',p.all())]}}),
 ex(10,0,()=>{const p=part(it(10,0,'L'),'L');return{q:'B♭ major, left hand',s:[
 S('Here is a scale that begins on a black key. The thumb stays on the white keys, so the left hand begins with finger 3 on B♭. Then fingers 2 and 1 play C and D.',p.ev(0,2),p.a.slice(0,3)),
 S('Bring finger 4 over your thumb and onto E♭.',p.ev(2,3),[p.a[3]]),
 S('Fingers 3, 2 and 1 play F, G and A. Then finger 3 crosses over onto B♭.',p.ev(3,7),p.a.slice(3)),
 S('Here is the whole scale. You do not need to remember this fingering now. When you reach this scale, the table will show it to you.',p.all())]}})],
R2:()=>[ex(0,0,()=>{const p=part(it(0,0,'R',2),'R');return{q:'C major over two octaves, right hand',s:[
 S('The first seven notes are the same as before: fingers 1, 2, 3, and then 1, 2, 3, 4.',p.ev(0,6),p.a.slice(0,7)),
 S('In one octave, finger 5 played the next C. Now there is more to come, so pass your thumb under finger 4 and onto C.',p.ev(6,7),[p.a[7]]),
 S('From here the same fingers begin again. Finger 5 plays only the very top note.',p.ev(7,14),p.a.slice(7)),
 S('To come down from the second octave, play back to the C that your thumb took. Then bring finger 4 over your thumb and onto B. After that, finger 3 comes over onto E, as it did before. So coming down, the crossing finger is 3, then 4, then 3.',p.dn(8,2),[p.a[6]]),
 S('Here are both octaves, up and down. In some scales the home note in the middle takes a different finger from the first one. In B♭ major, finger 2 plays the lowest B♭ and finger 4 plays the next. The table shows you this.',p.all())]}})],
L2:()=>[ex(0,0,()=>{const p=part(it(0,0,'L',2),'L');return{q:'C major over two octaves, left hand',s:[
 S('The first eight notes are the same as before: fingers 5, 4, 3, 2, 1, and then 3, 2, 1.',p.ev(0,7),p.a.slice(0,8)),
 S('Your thumb is on middle C, and there is more to come. Bring finger 4 over your thumb and onto D.',p.ev(7,8),[p.a[8]]),
 S('Play D, E, F and G with fingers 4, 3, 2 and 1. Then finger 3 crosses over onto A, as it did before.',p.ev(8,14),p.a.slice(8)),
 S('So in C the crossing finger takes turns: 3, then 4, then 3. In some other scales finger 4 crosses first. Here are both octaves, up and down.',p.all())]}})],
B1:()=>[ex(0,0,()=>{const x=it(0,0,'B'),r=part(x,'R'),l=part(x,'L'),two=(i,j)=>[...r.ev(i,j),...l.ev(i,j)],pair=i=>[r.a[i],l.a[i]];return{q:'C major, both hands',s:[
 S('Each hand already knows its own part. First the right hand, and then the left.',[...r.ev(0,7),...l.ev(0,7).map(e=>({...e,t:e.t+9}))]),
 S('The difficulty is that your hands move at different moments. Play the first three notes together, and stop on E. Finger 3 of both hands is there.',two(0,2),pair(2)),
 S('Now only the right hand moves. Its thumb passes under onto F, while the left hand simply goes on to finger 2.',two(2,3),pair(3)),
 S('After G, only the left hand moves. Its finger 3 crosses over onto A. Finger 3 of the right hand is there too, so both third fingers meet again.',two(4,5),pair(5)),
 S('Use those two meetings as landmarks: both third fingers on E, and both third fingers on A. In G, D, A and E major the third fingers also meet on notes 3 and 6. Other scales have different landmarks.',two(0,7),[...pair(2),...pair(5)]),
 S('Coming down, the left hand moves first. Its thumb passes under onto G. Two notes later, the right hand brings finger 3 over onto E.',[...r.dn(7,2),...l.dn(7,2)],[...pair(4),...pair(2)]),
 S('Here is the whole scale, up and down, slowly.',[...r.all(),...l.all()])]}}),
 ex(1,0,()=>{const x=it(1,0,'B'),r=part(x,'R'),l=part(x,'L'),two=(i,j)=>[...r.ev(i,j),...l.ev(i,j)],pair=i=>[r.a[i],l.a[i]];return{q:'D♭ major, both hands',s:[
 S('In D♭ major your thumbs always play together, because the scale has only two white keys. Begin with finger 2 of the right hand and finger 3 of the left.',two(0,1),pair(0)),
 S('Both thumbs meet on F.',two(0,2),pair(2)),
 S('They meet again on C. Use these two notes as your landmarks.',two(2,6),pair(6)),
 S('Here is the whole scale. You do not need to remember it now. The finger table shows you where your hands meet in every scale.',[...r.all(),...l.all()])]}})],
B2:()=>[ex(0,0,()=>{const x=it(0,0,'B',2),r=part(x,'R'),l=part(x,'L'),two=(i,j)=>[...r.ev(i,j),...l.ev(i,j)],pair=i=>[r.a[i],l.a[i]];return{q:'C major over two octaves, both hands',s:[
 S('The first octave is almost the one you know. The only change is at C: your right thumb passes under finger 4 to play it, where finger 5 played it before. Both thumbs play this C together.',two(0,7),pair(7)),
 S('One note later, only the left hand moves. It brings finger 4 over the thumb and onto D, while the right hand simply goes on to finger 2.',two(7,8),pair(8)),
 S('In the second octave your third fingers meet on E and on A again.',two(8,14),[...pair(9),...pair(12)]),
 S('Here are both octaves, up and down, slowly.',[...r.all(),...l.all()])]}})],
RB:()=>[ex(10,0,()=>{const p=part(it(10,0,'R'),'R');return{q:'B♭ major, right hand',s:[
 S('This scale begins on a black key, so finger 2 plays B♭, and your thumb passes under at once onto C.',p.ev(0,1),p.a.slice(0,2)),
 S('Fingers 2 and 3 play D and E♭. Then your thumb passes under onto F.',p.ev(1,4),[p.a[4]]),
 S('Fingers 2, 3 and 4 play G, A and B♭.',p.ev(4,7),p.a.slice(4)),
 S('Here is the whole scale, up and down.',p.all())]}})],
m:()=>[ex(0,1,()=>{const p=part(it(0,1,'R'),'R');return{q:'A minor, and its raised note',s:[
 S('A minor uses the keys of C major, but it begins and ends on A, which is note 6 of C major. Your fingers are the same as in C major. Here are its first six notes.',p.ev(0,5),p.a.slice(0,6)),
 S('The next note is raised from G to G♯. G is note 5 of C major, so the course calls the raised note sharp 5. Hear how it leans towards A.',p.ev(6,7),[p.a[6],p.a[7]]),
 S('From F to G♯ is three half steps, which is the widest step in the scale. Let your hand open a little there, and do not twist your wrist.',p.ev(5,6),[p.a[5],p.a[6]]),
 S('Here is the whole scale, up and down. In this scale the raised note stays raised when you come down.',p.all())]}})]};
const KIND={R1:'Scales with the right hand',L1:'Scales with the left hand',R2:'Two octaves, right hand',L2:'Two octaves, left hand',B1:'Scales with both hands',B2:'Two octaves, both hands',RB:'Right-hand scales that begin on a black key',m:'Minor scales'};
const todo=x=>[x.h+x.o,...(x.h!=='L'&&BLOCKS.fingers(x.k,x.mi,1,'R')[0]!=='1'?['RB']:[]),...(x.mi?['m']:[])].find(k=>!WORKED.done('scale.'+k));
const sample=(k,go)=>{token++;near.clear();WORKED.show({t:KIND[k],ex:EX[k](),id:'scale.'+k,col:'teal',lead:'Listen and watch the keys. The app plays this one for you, and nothing is marked.',lead2:'Here is another one, which works a little differently.',skip:'Go straight to the scale',label:'Now you: play the scale',go})};

/* ---- marking a round with the clicks ---- */
/* plan is a list of {h, i, m, t}: hand, place in the scale, key and time. got is a list of [key, time]. Each hand may play in any octave, and then it must stay there. */
function judge(plan,got,b){const hs=[...new Set(plan.map(e=>e.h))],win=Math.min(.45*b,.35),t0=Math.min(...plan.map(e=>e.t)),t1=Math.max(...plan.map(e=>e.t)),H=got.filter(([,t])=>t>t0-.5*b&&t<t1+.6*b),low={};hs.forEach(h=>low[h]=plan.find(e=>e.h===h).m);
 const tryIt=sh=>{const used=new Set,r={ok:0,early:0,late:0,miss:0,n:plan.length,bad:[]};for(const e of plan){let bi=-1,bd=win;H.forEach(([m,t],j)=>{const d=Math.abs(t-e.t);if(!used.has(j)&&m===e.m+sh[e.h]&&d<bd){bd=d;bi=j}});if(bi<0){r.miss++;r.bad.push({...e,w:'miss'});continue}used.add(bi);const d=H[bi][1]-e.t,w=Math.abs(d)<=.11?'ok':d<0?'early':'late';r[w]++;if(w!=='ok')r.bad.push({...e,w})}r.extra=H.length-used.size;return r};
 let top=null,ts=-1e9;const O=[0,12,-12,24,-24,36,-36];for(const a of O)for(const c of hs.length>1?O:[0]){const sh={[hs[0]]:a};if(hs.length>1){sh[hs[1]]=c;if(low.R+sh.R<=low.L+sh.L)continue}const r=tryIt(sh),s=(r.n-r.miss)-Math.abs(a)/1e3-Math.abs(c)/1e3;if(s>ts){ts=s;top=r}}return top}
/* A round is clean when every note was played, nearly all of them were on time, and hardly any extra key was touched. */
const clean=r=>r.miss===0&&r.extra<=Math.max(1,Math.floor(r.n/20))&&r.ok>=r.n*.8;
/* What to work on next, in one or two sentences. */
function say(x,r,n){const both=x.h==='B',u=up(x),nm=e=>nn(first(x,e.h)+u[e.i<n?e.i:2*(n-1)-e.i]),way=e=>e.i===n-1?'at the top':e.i<n?'on the way up':'on the way down',who=e=>both?`Your ${HAND[e.h]} `:'You ';
 const miss=r.bad.filter(e=>e.w==='miss'),off=r.bad.filter(e=>e.w!=='miss');
 if(miss.length>r.n/4)return'Many notes were missed, so go slower. Play it once without the clicks first.';
 if(miss.length){const e=miss[0];if(e.i<2)return`${who(e)}missed ${nm(e)} at the start. Have your hand in place during the four clicks, and play only the first three notes a few times.`;return`${who(e)}missed ${nm(e)} ${way(e)}. Play only that note and the two before it a few times, and then the whole scale.`}
 if(r.ok>=r.n*.8)return'There were extra notes. Play slowly without the clicks, and notice where a finger touches the key next door. Then check the finger table at that place.';
 /* Late or early notes that fall where the hand moves need a different remedy from a pulse that drifts. */
 const at=off.filter(e=>{const mv=moves(x,e.h),p=e.i<n?e.i:2*(n-1)-e.i;return mv.some(i=>e.i<n?p===i||p===i+1:p===i-1||p===i-2)});
 if(at.length&&at.length>=off.length*.6)return`${both?`Your ${HAND[at[0].h]} loses`:'You lose'} the beat where the hand moves, near ${nm(at[0])}. Practise only the notes just before and after that move, slowly, and then the whole scale.`;
 return advice({...r,early:r.early,late:r.late,miss:0,extra:0})}

/* ---- the player ---- */
/* c says where the scale comes from: {day:1} the scale of the day, {run:[...], i, unit} a set of scales, or nothing for one scale on its own. */
function player(x,c={}){const k0=todo(x);if(k0)return sample(k0,()=>player(x,c));
 const p=P(),k=x.k;K=null;close=false;quiz=false;labels=true;T=home(k);relabel();hush();
 const u=up(x),n=u.length,path=[...u.keys(),...[...Array(n-1).keys()].reverse()],N=path.length,hs=hands(x),F=Object.fromEntries(hs.map(h=>[h,BLOCKS.fingers(k,x.mi,x.o,h)])),S0=Object.fromEntries(hs.map(h=>[h,first(x,h)])),at=(h,j)=>S0[h]+u[path[j]],nm=j=>nn(at(hs[0],j));
 const st={bpm:rec(x)?.[3]||(x.h==='B'?48:60),fails:0,wins:0};let run=false,tried=false,help=!ever(x);const tk=token;
 const nx=()=>c.run&&c.run[c.i+1],names=u.map(s=>nn(S0[hs[0]]+s)),odd=[['E♯','E sharp','F'],['B♯','B sharp','C'],['F♯♯','F double sharp','G'],['C♯♯','C double sharp','D']].filter(z=>names.includes(z[0]));
 V.innerHTML=`<p class="eyebrow teal">${c.day?'Scale of the day':c.run?`Scale ${c.i+1} of ${c.run.length}`:'Scales, hand by hand'}</p><h1>${key(x)}, ${HAND[x.h]}</h1>
 <p class="scp"><b>${OCT[x.o][0].toUpperCase()+OCT[x.o].slice(1)}, up and back down.</b> Put finger ${F[hs[0]][0]}${hs.length>1?' of your right hand':''} on ${where(S0[hs[0]])}${hs.length>1?`, and finger ${F.L[0]} of your left hand on the ${nn(S0.L)} one octave lower`:''}.</p>
 ${hs.map(h=>`<p class="scp">${hs.length>1?`<b>${h==='R'?'Right':'Left'} hand.</b> `:''}${moveText(x,h)}</p>`).join('')}
 ${BLOCKS.ftable(k,x.mi,x.o,hs,BLOCKS.notes(k,x.mi,x.o))}
 <div id="say" role="status">Play it slowly, without the clicks. The app follows you note by note.</div>
 <div class="transport"><button id="hear">Hear it</button><button class="go" id="st">Play with the clicks</button><span class="tempo"><button id="m1" aria-label="Slower">−</button><b id="bp"></b><button id="m2" aria-label="Faster">+</button></span>${c.run?`<button id="nxs">${nx()?'Skip to the next scale':'Finish the set'}</button>`:`<button id="ot">Another scale</button>`}<button id="fi">${c.run?'Stop here':'Finish'}</button></div>
 <label class="ck1"><input type="checkbox" id="hp" ${help?'checked':''}> Show me the next key on the keyboard</label>
 <div id="prog"></div>
 ${x.mi?`<p>The note just below ${names[0]}, where the scale begins and ends, is raised. The course calls it sharp 5, and here it is ${nn(S0[hs[0]]+11)}. The step up to it, from ${nn(S0[hs[0]]+8)}, is three half steps wide.</p>`:''}${odd.length?`<p>${odd.map(z=>`In this scale, ${z[1]} is the white key we normally call ${z[2]}.`).join(' ')}</p>`:''}
 <h2>The keys of this scale</h2><p class="mut">The numbers here are the notes of the scale, not fingers. ${x.mi?`They are counted from ${MAJ[k]} major, its major partner, so the scale begins on 6. Yellow and blue show the two blocks of ${MAJ[k]} major, and the red key is the raised note.`:'Yellow shows the block of three, notes 1, 2 and 3. Blue shows the block of four, notes 4, 5, 6 and 7.'}</p>${BLOCKS.scaleSvg(k,x.mi,x.o)}
 ${c.unit?COURSE.map.line('scales',c.unit):COURSE.map.line('scale',null)}<p class="mut">The app can hear your notes, but it cannot see your fingers. Say the finger numbers aloud the first few times. If the clicks are too quiet or too loud, open Keys and sound and change Clicks.</p><p><button class="sm" id="we">See the worked example again</button> <button class="sm" data-go="scales">All the scales</button></p>`;
 const show=()=>{$('#bp').innerHTML=st.bpm+'<small>notes a minute</small>'},prog=()=>{const s=Math.min(KNOWN,str(x));$('#prog').innerHTML=`<p><span class="pips" aria-hidden="true">${pips(x)}</span> ${mastered(x)?'<b>Mastered.</b> It will still come back from time to time.':`Clean on ${s} of ${KNOWN} days. ${best(x)?`Your best clean speed is ${best(x)}.`:''} A round is clean when you miss no notes, nearly all of them fall on the clicks, and you touch hardly any extra keys. The scale is mastered when you have played it cleanly on three different days and have reached ${FAST[x.h]} notes a minute.`}</p>`};
 const rows=()=>[...V.querySelectorAll('.fgt tr')],cell=i=>rows().map(r=>r.querySelectorAll('td')[i]).filter(Boolean),cur=j=>{V.querySelectorAll('.fgt td.cur').forEach(e=>e.classList.remove('cur'));cell(path[j]??0).forEach(e=>e.classList.add('cur'))};
 /* ---- without the clicks: the app follows note by note ---- */
 let j=0,slip=0,sh={},got=new Set,ts=[],lastM=null;
 const lightNext=()=>{near.clear();if(help&&!run)hs.forEach(h=>near.add(at(h,j)+(sh[h]||0)));paint()},reset=()=>{j=slip=0;sh={};got=new Set;ts=[];lastM=null;cur(0);lightNext()};
 const next=()=>`Next is ${nm(j)}, with ${hs.map(h=>(hs.length>1?(h==='R'?'right ':'left '):'')+'finger '+F[h][path[j]]).join(' and ')}.`;
 const stop=()=>{run=false;hush();$('#st').textContent='Play with the clicks';reset()};
 const good=t=>`<span class="good">${t}</span> `;
 const done=()=>{prog();const b=$('#nxs');if(b){b.textContent=nx()?`Next: ${key(nx())}, ${HAND[nx().h]}`:'Finish the set';b.classList.add('go');$('#st').classList.remove('go')}};
 const advance=()=>{ts.push(performance.now());if(++j<N){got=new Set;cur(j);lightNext();$('#say').textContent=next();return}
  tried=true;const g=ts.slice(1).map((t,i)=>t-ts[i]),med=[...g].sort((a,b)=>a-b)[g.length>>1],gap=g.findIndex(d=>d>2.2*med),spd=Math.min(HIGH,Math.round(60*g.length/((ts[ts.length-1]-ts[0])/1000))),s=slip,one=micOnly(),pj=gap<0?'':nm(gap+1);reset();
  if(one&&s<=1&&gap<0){mark(x,true,st.bpm,spd);done();$('#say').innerHTML=good(s?'All but one of the notes were right, and they were even.':'Every note was right, and the notes were even.')+`You played about ${spd} notes a minute. That counts as a clean round.`;return}
  $('#say').innerHTML=s>(one?1:0)?`You reached the end, with ${s===1?'one wrong note':s+' wrong notes'} on the way. Play it once more, slowly.`:gap>=0?good('Every note was right.')+`There was a pause before ${pj}. Play it again at a speed where you do not need to stop there.`:good('Every note was right, up and down.')+'Now play it with the clicks.'};
 const wrong=(m,same)=>{if(!j&&!got.size){$('#say').textContent=`That was ${nn(m)}. Begin on ${nm(0)}.`;return}slip++;$('#say').textContent=same?`That was ${nn(m)}, but in another octave. ${next()}`:`That was ${nn(m)}. ${next()}`};
 onNote=(m,src)=>{if(run)return;
  if(src==='mic'){if(midi)return;if(hs.length>1){$('#say').textContent='The microphone cannot tell your hands apart. Connect your piano by cable, and the app will mark both hands.';return}
   if(mod(m-at(hs[0],j),12)===0){lastM=m;return advance()}if(lastM!=null&&mod(m-lastM,12)===0)return;return wrong(m)}
  const pc=mod(m-at(hs[0],j),12)===0;
  if(!j&&!Object.keys(sh).length){if(!pc)return wrong(m);if(hs.length<2){sh[hs[0]]=m-at(hs[0],0);return advance()}got.add(m);if(got.size<2){$('#say').textContent='Now add the other hand, on the same note in another octave.';return}const[a,b]=[...got].sort((a,b)=>a-b).slice(-2);sh={L:a-S0.L,R:b-S0.R};return advance()}
  const h=hs.find(h=>m===at(h,j)+sh[h]);if(h){got.add(h);if(got.size===hs.length)advance();return}
  /* Going back to the first note begins the scale again. */
  const h0=hs.find(h=>m===S0[h]+sh[h]);if(h0&&j>1){reset();onNote(m,src);$('#say').textContent='You have begun again. '+(hs.length>1?'':next());return}
  wrong(m,pc)};
 const ev=()=>path.flatMap((s,t)=>hs.map(h=>({m:S0[h]+u[s],t,d:t===N-1?2:.96,v:.62,h:h==='L'?'L':undefined})));
 on('hear',async()=>{stop();near.clear();paint();if(await play(ev(),st.bpm,{beat:b=>b<N&&cur(b)})&&tk===token)reset()});
 on('m1',()=>{stop();st.bpm=Math.max(LOW,st.bpm-4);show()});on('m2',()=>{stop();st.bpm=Math.min(HIGH,st.bpm+4);show()});$('#hp').onchange=e=>{help=e.target.checked;lightNext()};
 /* The speed flashes with each click, so that the beat can also be seen. */
 const beat=()=>{const b=$('#bp');if(!b)return;b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),130)};
 /* ---- with the clicks: one note for each click ---- */
 on('st',async()=>{if(run)return stop();stop();run=true;near.clear();paint();$('#st').textContent='Stop';$('#say').textContent=micOnly()?'The microphone cannot mark you while the clicks are sounding. Use this round to practise keeping time.':'';if(!micOnly())$('#say').innerHTML='<b>Count: <span id="cnt">…</span></b> Wait for four clicks. Then play one note on each click, up and back down. Play the top note only once.';audio();const H=hits=[];
  if(!await play([0,1,2,3].map(i=>({k:i?1:2,t:i,d:1})),st.bpm,{keep:1,beat:i=>{if(i<4&&run&&$('#cnt')){$('#cnt').textContent=i+1;beat()}}})||!run||tk!==token)return;const t0=nextAt,b=60/st.bpm;
  if(!await play([...Array(N)].map((_,i)=>({k:i%4?1:2,t:i,d:1})),st.bpm,{keep:1,beat:i=>{if(i<N){cur(i);beat()}}}))return;await sleep(350);if(!run||tk!==token)return;
  const r=judge(path.flatMap((s,i)=>hs.map(h=>({h,i,m:S0[h]+u[s],t:t0+i*b}))),H,b);stop();
  if(!H.length){$('#say').textContent=micOnly()?'That was a round for keeping time. To have the notes checked, play the scale without the clicks.':'No notes were heard. Connect your piano by cable, or play on the keys below.';return}
  if(r.miss===r.n){$('#say').textContent='The app heard notes, but not this scale. Check your starting note, and try once more.';return}
  tried=true;const ok=clean(r),at0=st.bpm;if(ok){st.fails=0;if(++st.wins>=2){st.wins=0;st.bpm=Math.min(HIGH,st.bpm+4)}}else if(st.wins=0,++st.fails>=2){st.fails=0;st.bpm=Math.max(LOW,st.bpm-8)}
  mark(x,ok,st.bpm,at0);show();prog();if(ok){if(help){help=false;$('#hp').checked=false;lightNext()}done()}
  const slower=!ok&&st.bpm<at0;$('#say').innerHTML=(ok?good(timed(r)):`<b>${timed(r)}</b> `)+(ok?`That was a clean round at ${at0} notes a minute. ${st.bpm>at0?'The next one is a little faster.':at0<HIGH?'Play it cleanly once more at this speed, and then it will go a little faster.':''}`:say(x,r,n)+(slower?' The clicks are now a little slower.':''));
  r.bad.forEach(e=>{const row=rows()[1+hs.indexOf(e.h)];row?.querySelectorAll('td')[path[e.i]]?.classList.add('off')});setTimeout(()=>tk===token&&V.querySelectorAll('.fgt td.off').forEach(e=>e.classList.remove('off')),9000)});
 const turn=()=>{if(!p.scl[x.id])p.scl[x.id]=[0,today(),0,st.bpm,0,0];p.sclN=(p.sclN||0)+1;save()};
 const swap=(y,d)=>{stop();token++;player(y,d);$('#main').scrollTop=0};
 const leave=()=>{stop();if(c.day||flow?.length||c.unit){did('scale');end(c.run?'Your set of scales is done for now.':tried?'Your scale is done for today.':'You have not played this scale yet.',c.run?setLine(c.run):!tried?'It will come back another day.':`Next time the app will choose the scale that needs you most.${known(x)?` You know ${key(x)} with ${x.h==='B'?'both hands':'your '+HAND[x.h]}.`:''}`,c.day?'scale':'scales')}else{if(tried)did('scale');go('scales')}};
 on('ot',()=>{if(c.day&&!tried)turn();swap(choose(x.id,!c.day),c)});on('nxs',()=>nx()?swap(nx(),{...c,i:c.i+1}):leave());
 /* A scale that could not be marked still takes its turn, so that the next one can come. */
 on('fi',()=>{if(c.day)turn();leave()});on('we',()=>{const k=x.h+x.o;sample(k,()=>player(x,c))});
 show();prog();reset();const kw=$('#kw');if(kw.scrollWidth>kw.clientWidth)kw.scrollLeft=Math.max(0,KE[Math.min(...hs.map(h=>S0[h]))].offsetLeft-24)}
const setLine=r=>{const a=r.filter(x=>rec(x)?.[2]===today()).length;return a===r.length?`You played ${r.length===1?'it':'all '+r.length+' of them'} cleanly today.`:`You played ${a} of ${r.length} cleanly today. The others will be waiting for you.`};
/* The scale whose last rounds were not clean, for the Practice page. */
const weak=()=>{const x=Object.entries(P().scl).filter(([,r])=>r[5]).sort((a,b)=>b[1][1]-a[1][1])[0];if(!x)return null;const s=parse(x[0]);return{t:`${key(s)}, ${HAND[s.h]}`,x:'Your last round of this scale was not clean.',m:2,go:['scalex',s.k,s.mi,s.h,s.o]}};
const pips=x=>mastered(x)?'★':[0,1,2].map(i=>i<str(x)?'●':'○').join('');

/* ---- ways in ---- */
const day=()=>player(choose(),{day:1});
/* One scale. Without a hand, the first step of that scale that is not yet known. */
const one=(k,mi,h,o)=>player(h?it(+k,+mi||0,h,+o||1):STEPS.map(([a,b])=>it(+k,+mi||0,a,b)).find(x=>!known(x)&&!(x.h==='B'&&micOnly()))||it(+k,+mi||0,'R',2));
/* A set, written as "7MR,7ML". Scales already played cleanly are left out, unless all of them have been. */
function set(ids,unit){const all=ids.split(',').map(parse),a=unit?all.filter(x=>!ever(x)):all;player((a[0]?a:all)[0],{run:a[0]?a:all,i:0,unit:unit?ids:null})}
const col=(h,o,mi)=>RING.map(k=>it(k,mi,h,o));
const setName=ids=>{const a=ids.split(',').map(parse);return`${list([...new Set(a.map(key))])}, ${new Set(a.map(x=>x.h)).size>1?'each hand':HAND[a[0].h]}${a[0].o===2?', two octaves':''}`};
function board(){const p=P(),s={h:'R',o:1,mi:0,...p.sclSet},A=[0,1].flatMap(mi=>RING.flatMap(k=>STEPS.map(([h,o])=>it(k,mi,h,o)))),sc=(k,mi)=>A.filter(x=>x.k===k&&x.mi===mi),nk=A.filter(known).length,ns=[0,1].flatMap(mi=>RING.map(k=>sc(k,mi))),whole=ns.filter(a=>a.every(mastered)).length,nx=choose(null,true),first0=knows('Play a whole scale');T=60;
 const tb=mi=>`<h2>${mi?'Minor':'Major'} scales</h2>${mi?`<p>These are the harmonic minor scales. In each one, the note just below the note it is named after is raised. ${minorOk()?'':'The course explains that note in stage 5, and you can play them before then.'}</p>`:''}<div class="scroll"><table class="sct"><thead><tr><th rowspan="2">Scale</th><th colspan="2">Right hand</th><th colspan="2">Left hand</th><th colspan="2">Both hands</th></tr><tr>${[1,2,3].map(()=>'<th>1 octave</th><th>2 octaves</th>').join('')}</tr></thead><tbody>${RING.map(k=>`<tr><th>${(mi?MIN:MAJ)[k]}</th>${['R','L','B'].flatMap(h=>[1,2].map(o=>{const x=it(k,mi,h,o);return`<td><button class="${mastered(x)?'mas':known(x)?'kn':''}" data-x="${x.id}" aria-label="${full(x)}. ${mastered(x)?'Mastered':`Clean on ${Math.min(3,str(x))} of 3 days`}">${pips(x)}</button></td>`})).join('')}</tr>`).join('')}</tbody></table></div>`;
 const seg=(nm,opts)=>`<div class="row segs" role="group" aria-label="${nm}">${opts.map(([v,t])=>`<button data-sg="${nm}" data-v="${v}">${t}</button>`).join('')}</div>`;
 V.innerHTML=`<h1>Scales, hand by hand</h1><p class="lead">All 24 scales: 12 major and 12 minor. Your right hand alone, your left hand alone, and then both together, over one octave and then two.</p>
 <p><b>Why you practise them.</b> Most of the notes in a song come from the scale of its key. When your hands know that scale, they find those notes more easily, and they know how to travel along the keys without a gap. Each hand works alone first because the two hands move at different moments.</p>${COURSE.map.line('scale',null)}
 ${first0?'':`<p class="sblk" style="padding:14px 18px">If scales are new to you, take the lesson “Play a whole scale” first. It is in stage 1. You can still look around here, and C major is the one to begin with.</p>`}
 <section class="sblk now"><header><div><h2>Your next scale: ${full(nx)}</h2><p>The app brings back what is due, and adds something new when the earlier parts are settled.</p></div><button class="go" id="cn">Practise it</button></header></section>
 <h2>Play all twelve scales, one after another</h2><p>Choose a hand, and the app takes you through every key. It starts with any that you have not played cleanly yet.</p>${seg('h',[['R','Right hand'],['L','Left hand'],['B','Both hands']])}${seg('o',[[1,'One octave'],[2,'Two octaves']])}${seg('mi',[[0,'Major scales'],[1,'Minor scales']])}<div class="row"><button class="go" id="dr">Start the drill</button><span class="mut" id="dt"></span></div><p class="mut" id="dn"></p>
 <h2>Your progress</h2><p>Each scale has six parts: the right hand, the left hand and both hands, each over one octave and then two. You know ${nk} of the ${A.length} parts, and you have mastered ${whole} of the 24 scales.</p><p>Each circle is a day on which you played that part cleanly, and after three days you know it. A star means that you have also played it cleanly at ${FAST.R} notes a minute, or at ${FAST.B} with both hands. Press any box to practise that one.</p>${tb(0)}${tb(1)}`;
 const order=()=>{const a=col(s.h,+s.o,+s.mi),c=x=>ever(x)?rec(x)?.[2]===today()?2:1:0;return a.sort((x,y)=>c(x)-c(y)||(c(x)?rec(x)[1]-rec(y)[1]:0)||RING.indexOf(x.k)-RING.indexOf(y.k))};
 const draw=()=>{V.querySelectorAll('[data-sg]').forEach(b=>{const y=String(s[b.dataset.sg])===b.dataset.v;b.classList.toggle('sel',y);b.setAttribute('aria-pressed',y)});const a=order();$('#dt').textContent=`Begins with ${key(a[0])}. ${a.filter(ever).length} of 12 played cleanly so far.`;const B=s.h==='B';$('#dn').textContent=B?'Play each hand alone before you put them together. The app can mark both hands through the cable or on the screen keys, but not through the microphone.':+s.o===2&&!a.some(x=>ever(it(x.k,x.mi,x.h,1)))?'It is easier to begin with one octave.':''};
 draw();V.querySelectorAll('[data-sg]').forEach(b=>b.onclick=()=>{s[b.dataset.sg]=b.dataset.sg==='h'?b.dataset.v:+b.dataset.v;p.sclSet={...s};save();draw()});
 const op=x=>{flow=null;go('scalex',x.k,x.mi,x.h,x.o)};on('cn',()=>op(nx));on('dr',()=>{flow=null;go('scalerun',order().map(x=>x.id).join(','))});V.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>op(parse(b.dataset.x)))}
return{day,one,set,board,choose,open,it,parse,rec,ever,known,mastered,judge,clean,mark,setName,STEPS,EX,moves,first,up,say}})();
