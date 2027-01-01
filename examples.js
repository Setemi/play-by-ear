'use strict';
/* Worked examples: before the first question of any exercise, the app answers two or three questions of the same kind itself, one step at a time, and says how it got there.
   Loaded after room.js and before app.js, whose helpers are used only when a function here runs.
   An example is {q: the question, k: home key, num: 1 to show the numbers on the keys, s: steps}. A step is {x: text, ev: what to play, lit: keys that stay lit, staff: a picture, hide: 1 to hide the names of the keys}. */
const WORKED=(()=>{
const {mk,midiOf,nameOf,IV,CH,SCL,staff}=ROOM;
const S=(x,ev,o={})=>({x,ev,...o});
const WORD=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const seq=(a,d=1,h=1.6)=>a.map((m,i)=>({m,t:i*d,d:i===a.length-1?h:d*.98,v:.7})),both=(a,t=0,d=2.4)=>a.map(m=>({m,t,d,v:.55}));
/* Join several passages, with a short rest between them. */
const then=(...L)=>{let t=0;return L.flatMap(ev=>{const o=ev.map(e=>({...e,t:e.t+t}));t=Math.max(...o.map(e=>e.t+e.d))+.6;return o})};
const an1=t=>an(t),steps=n=>`${WORD[n]} half ${n===1?'step':'steps'}`,list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const cap=t=>t[0].toUpperCase()+t.slice(1),nmM=m=>nn(m);

/* ---- by ear ---- */
const wider=l=>{const [a,b]=l.gap===4?[['P5','M2'],['M3','P8']]:l.gap===2?[['P4','M6'],['P5','M3']]:[['m3','M3'],['M6','m6']];
 const one=([x,y],r1,r2)=>{const h=v=>IV[v][2],w=h(x)>h(y),A=seq([r1,r1+h(x)],1.1),B=seq([r2,r2+h(y)],1.1);
  return{q:'Which pair of notes is further apart?',s:[
   S('Here is the first pair. Sing the two notes, and notice how far your voice has to move.',A),
   S('Here is the second pair. Sing it in the same way.',B),
   S(l.gap===1?`These two are close, so listen to them once more, one straight after the other. Your voice reaches a little further in the ${w?'first':'second'} pair.`:`Now compare them. Your voice makes the bigger jump in the ${w?'first':'second'} pair.`,then(A,B)),
   S(`<b>The answer is the ${w?'first':'second'} pair.</b> The first was ${an1(IV[x][0])}, which is ${steps(h(x))}. The second was ${an1(IV[y][0])}, which is ${steps(h(y))}.`)]}};
 return[one(a,60,62),one(b,62,60)]};

const MAJLIKE={M2:2,M3:3,P4:4,P5:5,M6:6,M7:7,P8:8},NEAR={m3:'M3',m6:'M6',m7:'M7',m2:'M2'},ivMaj=[0,2,4,5,7,9,11,12];
const ivOne=(x,way,m=60)=>{const h=IV[x][2],name=an1(IV[x][0]),pair=way==='together'?both([m,m+h]):way==='down'?seq([m+h,m],1.1):seq([m,m+h],1.1),n=MAJLIKE[x],s=[];
 s.push(S(way==='together'?'Here are two notes, played together.':`Here are two notes. The second is ${way==='down'?'lower':'higher'} than the first.`,pair));
 if(way==='together')s.push(S('Pull them apart. Hum the lower note, and then the higher one.',seq([m,m+h],1.1)));
 if(way==='down')s.push(S('Begin from the lower note, because we always count from there. Hum the lower note, and then the higher one.',seq([m,m+h],1.1)));
 if(n)s.push(S(`Fill the gap with the major scale. Call the lower note 1 and sing up until you reach the higher one: ${list(ivMaj.slice(0,n).map((_,i)=>i===7?'high 1':''+(i+1)))}.`,seq(ivMaj.slice(0,n).map(z=>m+z),.7)));
 else if(x==='TT')s.push(S('Sing up the major scale from the lower note: 1, 2, 3, 4, 5. Our higher note comes between 4 and 5. You will hear 1 and 4, then our two notes, and then 1 and 5. Ours sounds the most restless.',then(seq([m,m+5],.9),seq([m,m+6],.9),seq([m,m+7],.9))));
 else{const M=NEAR[x];const u=MAJLIKE[M];s.push(S(`Sing up the major scale from the lower note: ${list(ivMaj.slice(0,u).map((_,i)=>''+(i+1)))}. Our higher note comes between ${u-1} and ${u}, one half step below ${u}. You will hear the scale, and then our two notes again.`,then(seq(ivMaj.slice(0,u).map(z=>m+z),.7),seq([m,m+h],1))))}
 s.push(S(`<b>It is ${name}.</b> ${n===8?'You reached high 1, which is the eighth note.':n?`You reached note ${n}, and that gives the interval its name.`:x==='TT'?'It is six half steps, which is half of an octave.':`A minor interval is always one half step smaller than the major one.`}${x==='TT'?'':` It is ${steps(h)}.`}`,pair));
 return{q:'How far apart are these notes?',s}};
const iv=(l,i,own)=>{const d=l.way?.length>1?null:l.way?.[0]||'up',P=l.p,W=own?P.slice(0,2):P.includes('M2')&&P.includes('P5')&&P.length<5?['M2','P5']:i===2?['P5','M3']:i===3?['P8','m3']:i===4?['TT','m7']:P.includes('P4')&&P.includes('M6')?['P4','M6','m3']:P.slice(0,2);
 return W.map((x,j)=>ivOne(x,d||['up','down','together'][j%3]))};

/* What to listen for in each chord, and a chord to compare it with. */
const TELL={maj:['min','To check without a second chord, call the lowest note 1 and sing 1, 2, 3 of a major scale. The middle note of our chord matches 3, so the chord is major. Many people hear it as bright.'],min:['maj','To check without a second chord, call the lowest note 1 and sing 1, 2, 3 of a major scale. The middle note of our chord is one half step below 3, so the chord is minor. Many people hear it as darker.'],
 dim:['min','The top note is one half step lower than in a minor chord, so the whole chord sounds squeezed.'],aug:['maj','The top note is one half step higher than in a major chord, so the whole chord sounds stretched.'],
 sus2:['maj','The middle note has been replaced by the second, which is only two half steps above the root. Without its third, the chord is neither major nor minor.'],sus4:['maj','The middle note has been replaced by the fourth, which is five half steps above the root. It wants to move down one half step and become a major chord.'],
 dom7:['maj','It is a major chord with one more note on top, a minor seventh above the root. That top note is a whole step below the next root, and it gives the chord a strong pull towards home.'],maj7:['maj','It is a major chord with one more note on top, a major seventh above the root. That note is one half step below the next root, so it sounds close and dreamy.'],min7:['min','It is a minor chord with one more note on top, a minor seventh above the root. That top note is a whole step below the next root. The chord sounds soft, and it does not hurry home.']};
const chEv=(x,m)=>{const a=CH[x][1].map(z=>m+z[1]);return[...both(a,0,2),...seq(a,.6,1.4).map(e=>({...e,t:e.t+2.3}))]};
const chOne=(x,m=60)=>{const[c,why]=TELL[x],other=CH[c][0];return{q:'What kind of chord is this?',s:[
 S('Here is a chord. First you will hear it whole, and then one note at a time.',chEv(x,m)),
 S(`Compare it with ${an1(other)} chord on the same root. The ${other} chord comes first, and then ours.`,then(both(CH[c][1].map(z=>m+z[1]),0,2),both(CH[x][1].map(z=>m+z[1]),0,2.4))),
 S(why,x==='maj'||x==='min'?then(seq([m,m+2,m+4],.8),seq([m,m+CH[x][1][1][1]],.9)):seq(CH[x][1].map(z=>m+z[1]),.8)),
 S(`<b>It is ${an1(CH[x][0])} chord.</b>`,both(CH[x][1].map(z=>m+z[1]))) ]}};
const ch=l=>{const fresh=l.p.filter(x=>x!=='maj'&&x!=='min');return(fresh.length?fresh:l.p).slice(0,3).map(x=>chOne(x))};

const POS=['root position','first inversion','second inversion'],posOne=(name,h,i,m)=>{const a=[0,1,2].map(j=>m+h[(i+j)%3]+(i+j>2?12:0)),r=a.find(z=>mod(z-m,12)===0),snd=[...both(a,0,2),...seq(a,.8,1.4).map(e=>({...e,t:e.t+2.4}))];
 return{q:'Which position is this chord in?',s:[
  S('Here is a chord, and then its three notes from the lowest to the highest.',snd),
  S(`Listen to the two jumps between the notes. ${['They are nearly the same size','The second jump is wider than the first','The first jump is wider than the second'][i]}.`,then(seq([a[0],a[1]],.9),seq([a[1],a[2]],.9))),
  S(`${['When the jumps are nearly the same, the root is at the bottom','The root is always the upper note of the wider jump, so here it is on top','The root is always the upper note of the wider jump, so here it is in the middle'][i]}. This is the root alone, and then the chord again.`,then([{m:r,t:0,d:1.6,v:.8}],both(a))),
  S(`<b>The chord is in ${POS[i]}.</b> It is ${name}: ${a.map(nmM).join(' ')}.`,both(a),{lit:a})]}};
const inv=l=>l.p.includes('min')?[posOne('A minor',[0,3,7],0,57),posOne('A minor',[0,3,7],1,57),posOne('A minor',[0,3,7],2,57)]:[posOne('C major',[0,4,7],0,60),posOne('C major',[0,4,7],1,60),posOne('C major',[0,4,7],2,60)];

const SCT={maj:[60,'C','The third note is four half steps above the first, and the seventh note is one half step below the top. Those two together tell you that the scale is major.',3],min:[57,'A','The third note is only three half steps above the first, so the scale is minor. Near the top there is a whole step before the last note. A major scale has a half step there.',3],
 har:[57,'A','The beginning is minor, because the third note is low. Near the top there is a wide gap of three half steps, and then a half step to the last note. Of the scales in this exercise, only the harmonic minor has that gap there.',3],
 pma:[60,'C','There are only five different notes, so you hear gaps. The third note is four half steps above the first, so it is the major one.',3],pmi:[57,'A','There are only five different notes, so you hear gaps. It begins with a jump of three half steps, so it is the minor one.',2],
 dor:[62,'D','The beginning is minor, because the third note is low. The sixth note is one half step higher than in a natural minor scale, and that gives it more light.',3],mix:[67,'G','The beginning is major, because the third note is high. The seventh note is a whole step below the top, instead of a half step, so the end sounds relaxed.',3]};
const PARTS={maj:[[0,1,2],[5,6,7]],min:[[0,1,2],[5,6,7]],har:[[0,1,2],[5,6,7]],pma:[[0,1,2],[3,4,5]],pmi:[[0,1],[3,4,5]],dor:[[0,1,2],[4,5,6]],mix:[[0,1,2],[5,6,7]]};
const scOne=x=>{const[m,r,why]=SCT[x],a=SCL[x][1].map(z=>m+z[1]),[p,q]=PARTS[x];return{q:'Which scale is this?',s:[
 S('Here is a scale, from its lowest note to its highest.',seq(a,.6)),
 S(x==='dor'?'Listen to two parts of it, the beginning and then notes 5, 6 and 7.':'Listen to two parts of it, the beginning and then the end.',then(seq(p.map(i=>a[i]),.8),seq(q.map(i=>a[i]),.8))),
 S(why,seq(a,.6)),
 S(`<b>It is the ${SCL[x][0]} scale.</b> This one begins on ${r}, and its notes are ${a.map(z=>NAME[mod(z,12)]).join(' ')}.`,null,{lit:a})]}};
const scNew=l=>{const f=l.p.filter(x=>x!=='maj'&&x!=='min');return f.length===1?['min',...f]:f.length?f:l.p.slice(0,2)};
const sc=l=>scNew(l).map(scOne);

/* From one note of a tune to the next, counted along the scale. */
const move=(a,b)=>{const d=Math.abs(a-b),up=b>a,run=[];for(let n=a;up?n<=b:n>=b;n+=up?1:-1)run.push(n);return{run,x:d===1?`The next note is the neighbour just ${up?'above':'below'}, so it is ${nm(b)}.`:`The next note is a jump ${up?'higher':'lower'}. Count along the scale until it matches: ${list(run.map(nm))}. It is ${nm(b)}.`}};
const melOne=(k,a)=>({q:'Play back what you hear',k,num:1,s:(()=>{T=home(k);const ms=a.map(deg),s=[S(`Listen to the whole tune once, and hum it back. It has ${WORD[a.length]} notes, and it begins on ${nm(a[0])}, which is ${nn(ms[0])}.`,seq(ms))];
 for(let i=1;i<a.length;i+=a.length>4?2:1){const js=a.length>4?[i,i+1].filter(j=>j<a.length):[i];s.push(S(js.map((j,q)=>{const t=move(a[j-1],a[j]).x;return q?t.replace('The next note','The note after that'):t}).join(' '),then(...js.map(j=>seq(move(a[j-1],a[j]).run.map(deg),.7)))))}
 s.push(S(`<b>The tune is ${a.map(nm).join(', ')}.</b> On the keys that is ${ms.map(nn).join(' ')}. Play it through, and check that it matches what you hummed.`,seq(ms)));return s})()});
const mel=(l,i)=>[[[1,3,2],[1,2,3]],[[1,2,3,5],[1,3,2,1]],[[1,5,4,2],[1,3,5,1]],[[1,3,4,6,5],[1,5,6,8,7]],[[1,2,3,5,6,5,8],[1,5,6,5,3,4,2]]][i].map((a,j)=>melOne(i>1&&j?7:0,a));

const find=(l,i)=>{const one=(m,tries)=>({q:'Find the note you hear',s:[
  S('First you hear middle C, and then the note to find. Hum the second note and keep it in your voice.',[{m:60,t:0,d:1.2,v:.55},{m,t:1.8,d:2,v:.8}],{dark:1}),
  ...tries.map(t=>S(`Try ${t===72?'the C above middle C':NAME[t%12]}${NAME[t%12][1]?', the black key between them':''}. ${t===m?'It matches the note you are humming.':`It sounds ${t<m?'lower':'higher'} than the note you are humming, so ${Math.abs(t-m)>3?'move well to the':'move a little to the'} ${t<m?'right':'left'}.`}`,then([{m,t:0,d:1.2,v:.5,x:1}],[{m:t,t:0,d:1.6,v:.8}]))),
  S(`<b>The note is ${NAME[m%12]}${FLT1[m%12]?', which is also '+FLT1[m%12]:''}.</b>`,[{m,t:0,d:2,v:.8}],{lit:[m]})]});
 return i===2?[one(66,[65,67,66]),one(70,[69,71,70])]:i===1?[one(69,[65,69]),one(71,[72,71])]:[one(64,[62,64]),one(67,[64,67])]};

/* Home is found by a test: end the same music on one key at a time, and ask whether it could stop there for good. */
const homeTest=(k,c,t,mi,first,pool)=>{T=home(k);const r=mi?6:1,h=deg(r),H=mod(h,12),ev=ROOM.homeEv(c,t),last=ev[ev.length-1].m,end=(p,f=0)=>ROOM.endOn(ev,p,f),nmP=p=>{T=home(k);return SC.includes(mod(p-k,12))?nn(60+p):['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][p]},other=p=>ROOM.RESTS(mod(p-H,12),mi),s=[];
 s.push(S(first?'Listen to the music. It stops one note too soon, like a sentence without its last word. You do not need to know the missing note. Just notice that the music is not finished.':'Listen to the music. It stops one note too soon.',ev));
 let cand;if(pool){cand=pool.filter(p=>p!==H);s.push(S(first?'Home is one of four keys here: C, D, F or G. You will hear the same music four times, ended on a different key each time. Ask one question each time: could the music stop here for good? When the last note fades, wait for a moment in the silence. If you want to hear another note, that key is not home. If you want nothing more, it may be home.':'Test the four keys again. Each answer appears after the music has ended, so decide for yourself first.',null,{lit:pool.map(p=>60+p)}))}
 else{const L=last-2,U=last+1;cand=[mod(L,12)===H?mod(U,12):mod(L,12)];s.push(S(`Find the last note of the tune on your keys. Here it is alone. It is ${nn(last)}.`,[{m:last,t:0,d:2,v:.85}],{lit:[last]}),S(`In this exercise the tune always stops very close to home. So home is either two half steps to the left of ${nn(last)}, which is ${nmP(mod(L,12))}, or one half step to the right, which is ${nmP(mod(U,12))}. You need to test only those two keys.`,seq([L,U],1.2),{lit:[L,U]}))}
 cand.forEach(p=>s.push(S(`Test ${nmP(p)}. Could the music stop here for good?`,end(p,pool&&!first||!pool?2:0),{after:`${other(p)} ${nmP(p)} is not home.`})));
 s.push(S(`Test ${nmP(H)}. Could the music stop here for good?`,end(H,pool&&!first||!pool?2:0),{after:'Yes. Everything settles, and nothing needs to follow.'}));
 const rival=cand.find(p=>mod(p-H,12)===7)??cand[0];
 s.push(S(`Compare ${pool?'the best two':'the two keys'}, one straight after the other. This time you hear only the last chord before each ending. First the music ends on ${nmP(rival)}, and then on ${nmP(H)}. ${mod(rival-H,12)===7?`${nmP(rival)} is steady, so it is the one most easily mistaken for home. But after ${nmP(rival)} you are still waiting, and after ${nmP(H)} you are not.`:`After ${nmP(rival)} you want one more note. After ${nmP(H)} you do not.`}`,(()=>{const a=end(rival,4);return[...a,...end(H,4).map(e=>({...e,t:e.t+6.5}))]})()));
 s.push(S(`<b>Home is ${nmP(H)}.</b> ${mi?`The chord built on ${nmP(H)} in this music is ${MIN[k]} minor, so this is a minor home. In this course we count from the partner major key, ${MAJ[k]} major, so ${nmP(H)} is note 6.`:`That makes ${nmP(H)} note 1.`}${first?' In the questions you test the keys yourself. Testing is free, and only your final answer is marked.':''}`,[{m:h,t:0,d:2.4,v:.85}],{lit:[h],num:1}));
 return{q:'Which note is home?',k,s}};
const homeX=(l,i)=>i===2?[homeTest(0,[6,4,13],[6,8,7],1,1),homeTest(5,[1,2,5],[3,4,2],0,0)]:i===1?[homeTest(9,[1,4,5],[5,4,2],0,1),homeTest(3,[1,4,5],[3,2,-7],0,0)]:[homeTest(0,[1,4,5],[3,4,2],0,1,l.pool),homeTest(7,[1,4,5],[5,4,2],0,0,l.pool)];

const stepX=l=>{T=home(0);const E=(x,t)=>[{m:bass(x),t,d:1.9,v:.8,h:'L'},...(l.full?tri(x).map(m=>({m,t,d:1.9,v:.35})):[])],one=(a,b)=>{T=home(0);const st=Math.abs(a-b)===1,run=[];for(let n=a;a<b?n<=b:n>=b;n+=a<b?1:-1)run.push(n);return{q:'Does the bass step or jump?',k:0,num:1,s:[
  S(`Here are two ${l.full?'chords. Follow only the lowest note of each one':'bass notes'}.`,[...E(a,0),...E(b,2)]),
  ...(l.full?[S('Here are the two lowest notes without their chords.',seq([bass(a),bass(b)],1.4))]:[]),
  S(st?'Sing from the first to the second. There is no other note of the scale between them, so they are neighbours.':`Sing the scale from the first to the second. You pass ${list(run.slice(1,-1).map(nm))} on the way, so they are not neighbours.`,seq(run.map(bass),.8)),
  S(`<b>The bass ${st?'steps':'jumps'}.</b> It went from ${a} to ${b}.`,[...E(a,0),...E(b,2)])]}};return l.full?[one(1,2),one(5,3)]:[one(6,5),one(4,6)]};

/* Name a chord by its lowest note, counted up from home. */
const count=n=>[1,2,3,4,5,6,7].slice(0,rt(n)),under=c=>bass(c)<bass(1),upTo=c=>under(c)?` The note you hear is lower than home, so count up to the ${nn(bass(c))} above home. It is the same note an octave higher:`:' Count up the scale from home until you reach it:';
const progOne=(k,a,l)=>{T=home(k);const full=[{m:bass(1),t:0,d:1.6,v:.55,h:'L'},...both(tri(1),0,1.6),...a.flatMap((c,i)=>[{m:bass(c),t:2.4+i*2,d:1.9,v:.75,h:'L'},...tri(c).map(m=>({m,t:2.4+i*2,d:1.9,v:.4}))])];
 return{q:`Name the ${WORD[a.length]} chords`,k,num:1,s:[
  S(`Chord 1 sounds first, on its own, so that you know where home is. Then come the ${WORD[a.length]} chords. The key is ${MAJ[k]} major.`,full),
  S('Follow only the lowest note of each chord. Here is home, and then those low notes alone.',then(seq([bass(1)],1,1.6),seq(a.map(bass),1.4))),
  ...a.map((c,i)=>S(rt(c)===1?`${['The first','The second','The third','The fourth'][i]} low note is the same as home, so this is chord 1.`:`Now find the ${['first','second','third','fourth'][i]} low note.${upTo(c)} ${list(count(c).map(String))}. This is chord ${rt(c)}.`,then(seq(count(c).map(n=>bass(1)+SC[n-1]),.6),both([bass(c),...tri(c)],0,2)))),
  S(`<b>The chords are ${a.map(rt).join(', ')}.</b> In ${MAJ[k]} major they are ${list(a.map(c=>label(c,1)))}.`,full)]}};
const prog=(l,i)=>i===0?[progOne(0,[1,5,4]),progOne(7,[1,4,5])]:i===1?[progOne(0,[1,6,4,5]),progOne(7,[1,5,6,4])]:i===2?[progOne(2,[6,4,1,5])]:[progOne(0,[2,5,3,6]),progOne(5,[4,2,5,1])];

/* ---- on the keyboard ---- */
const WHERE_K={0:'It is just to the left of a group of two black keys. That is always C.',2:'The white keys are named A, B, C, D, E, F and G, and then A again. C is just to the left of a group of two black keys. Our key is the next white key after C, so it is D.',4:'It is just to the right of a group of two black keys. That is always E.',5:'It is just to the left of a group of three black keys. That is always F.',7:'It is between the first and the second black key of a group of three. F is just to the left of that group, and G comes after F.',9:'It is between the second and the third black key of a group of three. F is just to the left of that group. Count up from there: F, G, and then A, because the letters begin again after G.',11:'It is just to the right of a group of three black keys. The next white key is C, so this one is B.',
 1:'It is the first of a group of two black keys. The white key on its left is C, and the white key on its right is D.',3:'It is the second of a group of two black keys. The white key on its left is D, and the white key on its right is E.',6:'It is the first of a group of three black keys. The white key on its left is F, and the white key on its right is G.',8:'It is the middle one of a group of three black keys. The white key on its left is G, and the white key on its right is A.',10:'It is the last of a group of three black keys. The white key on its left is A, and the white key on its right is B.'};
const FLT1=['','D♭','','E♭','','','G♭','','A♭','','B♭'];
const keyOne=m=>{const p=m%12,b=!!NAME[p][1];return{q:'What is this key called?',s:[
 S('One key is lit, and its name is hidden.',null,{lit:[m],hide:1}),
 S('Do not count from the end of the piano. Look at the black keys around it.',null,{lit:[m],hide:1}),
 S(WHERE_K[p],null,{lit:[m],hide:1}),
 S(`<b>It is ${b?`${NAME[p]}, and it is also ${FLT1[p]}`:NAME[p]}.</b>${b?' Sharp means one key to the right of the white key it is named after, and flat means one key to the left.':''}`,[{m,t:0,d:2,v:.7}],{lit:[m]})]}};
const keyX=(l,i)=>(i===0?[62,57]:i===1?[66,63]:[59,68]).map(keyOne);

const kivOne=(x,r,first)=>{const lo=midiOf(r),h=IV[x][2],up=lo+h;return{q:'How far apart are these keys?',s:[
 S('Two keys are lit.',null,{lit:[lo,up]}),
 S(`Start on the lower key and count every key after it, black and white, until you reach the higher one. Do not count the key you start on. There are ${steps(h)}.`,seq(Array.from({length:h+1},(_,i)=>lo+i),.45,1),{lit:[lo,up]}),
 S(`<b>${cap(steps(h))} make ${an1(IV[x][0])}.</b>${first?' Look at the shape for a moment, so that next time you know it without counting.':''}`,seq([lo,up],1),{lit:[lo,up]})]}};
const kiv=(l,i)=>i===1?[kivOne('P4',mk(3,4),1),kivOne('M6',mk(4,3)),kivOne('M7',mk(0,4))]:i===2?[kivOne('TT',mk(3,4),1),kivOne('m7',mk(4,3)),kivOne('m6',mk(2,4))]:[kivOne('M3',mk(1,4),1),kivOne('m3',mk(1,4)),kivOne('P5',mk(4,3))];

const gapsOf=a=>a.slice(1).map((m,i)=>m-a[i]);
const SHAPE={maj:'Four and then three is major',min:'Three and then four is minor',dim:'Three and then three is diminished',aug:'Four and then four is augmented',sus2:'Two and then five is a suspended second',sus4:'Five and then two is a suspended fourth',dom7:'Four, three and three is a dominant seventh',maj7:'Four, three and four is a major seventh',min7:'Three, four and three is a minor seventh'};
const notesOn=(r,x)=>CH[x][1].map(([st,h])=>{const p=r.i+st,i=mod(p,7),o=r.o+Math.floor(p/7);return mk(i,o,midiOf(r)+h-(12*(o+1)+NAT[i]))});
const kchOne=(r,x,i=0,any=0)=>{const n=notesOn(r,x),a=n.map(midiOf),v=a.map((m,j)=>j<i?m+12:m).sort((p,q)=>p-q),sp=v.map(m=>nameOf(n.find(z=>mod(midiOf(z)-m,12)===0))),root=nameOf(n[0]),g=gapsOf(a),s=[];
 s.push(S(`${cap(WORD[v.length])} keys are lit: ${sp.join(' ')}.`,null,{lit:v}));
 if(i)s.push(S(`Count the half steps in each gap. If one gap is five, the chord is an inversion, and the root is the upper note of that gap. Here the gap of five is between ${i===1?sp[1]+' and '+sp[2]:sp[0]+' and '+sp[1]}, so the root is ${root}.`,both(v),{lit:v}),S(`Put the root at the bottom again, and the chord is ${n.map(nameOf).join(' ')}.`,both(a),{lit:a}));
 else s.push(S(any?`Count the half steps in each gap. They are ${list(g.map(z=>WORD[z]))}. There is no gap of five, so the chord is in root position, and the lowest key is the root. It is ${root}.`:`At this level every chord is in root position, so the lowest key is the root. It is ${root}.${x==='sus2'||x==='sus4'?' The rule about the gap of five works only for major and minor chords.':''}`,[{m:a[0],t:0,d:1.6,v:.7}],{lit:v}));
 s.push(S(`Count the half steps from the root to the next note, and from there to the next. They are ${list(g.map(z=>WORD[z]))}. ${SHAPE[x]}.`,seq(a,.8),{lit:a}));
 s.push(S(`<b>The chord is ${root} ${CH[x][0]}.</b>`,both(v),{lit:v}));return{q:'Which chord is this?',s}};
const kch=(l,i)=>i===0?[kchOne(mk(1,4),'maj'),kchOne(mk(5,3),'min')]:i===1?[kchOne(mk(0,4),'maj',1),kchOne(mk(1,4),'min',2),kchOne(mk(3,4),'maj',0,1)]:i===2?[kchOne(mk(6,3),'dim'),kchOne(mk(0,4),'aug'),kchOne(mk(1,4),'sus2'),kchOne(mk(1,4),'sus4')]:[kchOne(mk(4,3),'dom7'),kchOne(mk(0,4),'maj7'),kchOne(mk(1,4),'min7')];

const blkOne=(k,which)=>{T=home(k);const a=[1,2,3,4,5,6,7,8].map(deg),A=a.slice(0,3),B=a.slice(3,7),j=z=>z.map(nn).join(' '),key=MAJ[k]+' major',s=[];
 s.push(S(`${nn(a[0])} is note 1 of ${key}, so the block of three begins there.`,[{m:a[0],t:0,d:1.4,v:.7}],{lit:[a[0]]}));
 s.push(S(`Go up a whole step, and then another whole step.${which?` The block of three is ${j(A)}.`:''}`,seq(A,.8),{lit:A}));
 if(which)s.push(S(`Now go up one half step, to the very next key. That is ${nn(B[0])}, and the block of four begins there.`,seq([A[2],B[0]],.9),{lit:[...A,B[0]]}),S(`Go up three whole steps from ${nn(B[0])}. The block of four is ${j(B)}.`,seq(B,.8),{lit:B}));
 s.push(S(which===0?`<b>The block of three is ${j(A)}.</b> Its keys are notes 1, 2 and 3.`:`${which===2?`<b>The two blocks are ${j(A)} and then ${j(B)}.</b>`:`<b>The block of four is ${j(B)}.</b>`} To check, go up one more half step from ${nn(B[3])}. You arrive on ${nn(a[7])}, which is note 1 again.`,seq(which===0?A:which===1?[...B,a[7]]:a,.6),{lit:which===0?A:which===1?B:a}));
 return{q:which===2?`Play the scale of ${key} as two blocks`:`Play the block of ${which?'four':'three'} in ${key}`,k,num:1,s}};
const blk=(l,i)=>i===0?[blkOne(7,0),blkOne(7,1)]:i===1?[blkOne(0,2),blkOne(5,2)]:[blkOne(3,2)];

const DW={1:'half',2:'whole',3:'three half steps'},kscOne=x=>{const[m,r]=SCT[x],a=SCL[x][1].map(z=>m+z[1]),g=gapsOf(a),har=x==='har',pent=x[0]==='p',n=har?8:pent?6:4;
 return{q:'Which kind of scale is this?',s:[
 S(`All the notes of a scale are lit. It begins on ${r}.`,null,{lit:a}),
 S(pent?`There are only five different notes, so the scale is pentatonic. Now look at the first distance. It is ${x==='pma'?'a whole step':'three half steps'}.`:har?'Read the first three distances. They are whole, half, whole, so the scale is minor. Now look at the last three distances.':`Read the first three distances from the left. They are ${g.slice(0,3).map(z=>DW[z]).join(', ')}.`,seq(a.slice(0,pent?2:4),.8),{lit:a.slice(0,pent?2:4)}),
 ...(har?[S('They are half, then a wide gap of three half steps, then half. Of the scales in this exercise, only the harmonic minor has that gap near the top.',seq(a.slice(4),.8),{lit:a.slice(4)})]:[]),
 S(`<b>It is ${r} ${SCL[x][0]}.</b> ${har?'':pent?(x==='pma'?'The major pentatonic scale begins with two whole steps.':'The minor pentatonic scale begins with a jump of three half steps.'):x==='maj'?'A major scale begins whole, whole, half.':'A natural minor scale begins whole, half, whole.'}`,seq(a,.5),{lit:a})]}};
const ksc=l=>scNew(l).map(kscOne);

/* ---- on the staff ---- */
/* p counts letters from C0, as the staff does. */
const at=(p,a=0)=>mk(mod(p,7),Math.floor(p/7),a),full=n=>nameOf(n)+n.o,LANDW={32:'G4 is on the line that the curl of the treble clef wraps round',24:'F3 is on the line between the two dots of the bass clef',35:'C5 is in the third space from the bottom of the treble staff',28:'Middle C, which is C4, is on a short line of its own',21:'C3 is in the second space from the bottom of the bass staff'};
const lett=(L,p)=>{const o=[];for(let q=L;L<p?q<=p:q>=p;q+=L<p?1:-1)o.push(LET[mod(q,7)]+Math.floor(q/7));return o};
const readOne=(c,p,L,a=0)=>{const n=at(p,a),plainN=at(p),d=Math.abs(p-L),up=p>L,o=lett(L,p);return{q:'Play this note',s:[
 S(`This is the ${c==='g'?'treble':'bass'} clef. Look for the nearest landmark that you know.`,null,{staff:staff(c,[n])}),
 S(`${LANDW[L]}. Here is that landmark, with our note beside it.`,[{m:midiOf(at(L)),t:0,d:1.6,v:.7}],{staff:staff(c,[{...at(L),t:full(at(L))},{...n,t:'?'}])}),
 S(d?`Count every line and every space from the landmark to the note. Go ${up?'up':'down'} ${d===1?'one place':WORD[d]+' places'}: ${o.join(', ')}.${a?` The ${a>0?'sharp':'flat'} in front of the note moves it one key to the ${a>0?'right':'left'}, so ${full(plainN)} becomes ${full(n)}.`:''}`:'The note is the landmark itself.',seq(lett(L,p).map((_,j)=>midiOf(at(L+(up?j:-j)))),.6),{staff:staff(c,[{...at(L),t:full(at(L))},{...n,t:full(n)}])}),
 S(`<b>The note is ${full(n)}.</b> This is its key.`,[{m:midiOf(n),t:0,d:2,v:.8}],{staff:staff(c,[{...n,t:full(n)}]),lit:[midiOf(n)]})]}};
const read=(l,i)=>[[['g',33,32],['g',30,32]],[['g',36,35],['g',37,35]],[['f',25,24],['f',22,21]],[['f',19,21],['f',26,28]],[['g',34,35],['f',23,24]],[['g',31,32,1],['f',27,28,-1]]][i].map(x=>readOne(...x));
const writeOne=(c,p,L,a=0)=>{const n=at(p,a),d=Math.abs(p-L),up=p>L;return{q:`Write ${nameOf(n)} on the staff`,s:[
 S(`Begin from the nearest landmark. ${LANDW[L]}.`,[{m:midiOf(at(L)),t:0,d:1.6,v:.7}],{staff:staff(c,[{...at(L),t:full(at(L))}])}),
 S(`Move ${up?'up':'down'} one line or space for each letter: ${lett(L,p).join(', ')}. That is ${d===1?'one move':WORD[d]+' moves'}.${a?` Then add the ${a>0?'sharp':'flat'}.`:''}`,seq(lett(L,p).map((_,j)=>midiOf(at(L+(up?j:-j)))),.6),{staff:staff(c,lett(L,p).map((t,j)=>({...at(L+(up?j:-j)),t})))}),
 S(`<b>This is ${full(n)}.</b> Any other ${nameOf(n)} on the staff would be right too. In a question, move the note there and press Check.`,[{m:midiOf(n),t:0,d:2,v:.8}],{staff:staff(c,[{...n,t:full(n)}]),lit:[midiOf(n)]})]}};
const write=(l,i)=>[[['g',34,32],['g',30,32]],[['f',25,24],['f',20,21]],[['g',31,32,1],['f',27,28,-1]]][i].map(x=>writeOne(...x));

const SO='FCGDAEB',sigOne=(x,minor)=>{const n=Math.abs(x),names=(x>0?[...SO]:[...SO].reverse()).slice(0,n).map(z=>z+(x>0?'♯':'♭')),M=ROOM.SGJ[x],m=ROOM.SGN[x],pic=staff('g',[],x,{w:180}),s=[
 S(`Count the signs. There are ${WORD[n]} ${x>0?'sharps':'flats'}: ${list(names)}.`,null,{staff:pic}),
 S(x>0?`Take the last sharp, ${names[n-1]}. It is note 7 of the major key, so home is one half step above it. That is ${M}.`:`Take the flat before the last one, ${names[n-2]}. With two or more flats, that flat is home. The key is ${M}.`,x>0?seq([deg0(M,-1),deg0(M,0)],1):[{m:deg0(M,0),t:0,d:2,v:.7}],{staff:pic})];
 if(minor)s.push(S(`The question asks for the minor key. It shares the same signature, and its home is note 6 of ${M} major. The quickest way there is three half steps down from ${M}. That is ${m}.`,seq([0,-1,-2,-3].map(h=>deg0(M,h)),.7),{staff:pic}));
 s.push(S(`<b>This is the signature of ${minor?m+' minor':M+' major'}.</b>`,both([0,minor?3:4,7].map(h=>deg0(M,h-(minor?3:0)))),{staff:pic}));
 return{q:'Which key has this signature?',s}};
const sigNames=x=>(x>0?[...SO]:[...SO].reverse()).slice(0,Math.abs(x)).map(z=>z+(x>0?'♯':'♭'));
const sigPlain=()=>({q:'Which key has this signature?',s:[S('There is only one flat, B♭. With one flat there is no flat before the last one, so learn this key by heart. It is always F major.',[{m:65,t:0,d:2,v:.7}],{staff:staff('g',[],-1,{w:180})}),S('There are no sharps and no flats here. That is always C major.',[{m:60,t:0,d:2,v:.7}],{staff:staff('g',[],0,{w:180})}),S('<b>One flat is F major, and no sharps or flats is C major.</b>',null)]});
/* The question the other way round: from the name of the key to its signature. */
const sigRev=(x,minor)=>{const M=ROOM.SGJ[x],m=ROOM.SGN[x],N1=sigNames(x),last=N1[N1.length-1],n=N1.length,key=minor?m+' minor':M+' major',s=[];
 if(minor)s.push(S(`Find the major partner first. It is three half steps above ${m}, and that is ${M}. The two keys share one signature.`,seq([-3,-2,-1,0].map(h=>deg0(M,h)),.7)));
 s.push(x>0?S(`${M} is ${minor?'the major home':'home'}. Note 7 is one half step below it, which is ${last}. That is the last sharp.`,seq([deg0(M,0),deg0(M,-1)],1)):S(`${M} is home. With two or more flats, home is the flat before the last one, so one more flat comes after ${M}.`,[{m:deg0(M,0),t:0,d:2,v:.7}]));
 s.push(S(`${x>0?'Sharps':'Flats'} always come in the order ${(x>0?[...SO]:[...SO].reverse()).join(', ')}. ${x>0?`Stop when you reach ${last}`:`Count until you reach ${M}, and take one more`}: ${list(N1)}.`,null,{staff:staff('g',[],x,{w:180})}));
 s.push(S(`<b>The signature of ${key} is ${WORD[n]} ${x>0?'sharps':'flats'}: ${list(N1)}.</b>`,both([0,minor?3:4,7].map(h=>deg0(M,h-(minor?3:0)))),{staff:staff('g',[],x,{w:180})}));return{q:`Which signature belongs to ${key}?`,s}};
const deg0=(name,h)=>60+mod(NAT[LET.indexOf(name[0])]+(name[1]==='♯'?1:name[1]==='♭'?-1:0),12)+h;
const sig=(l,i)=>[...(i===0?[2,-2]:i===1?[3,-3]:i===2?[5,-5]:[2,-3]).map(x=>sigOne(x,l.minor)),...(i===0?[sigPlain(),sigRev(2)]:[sigRev([0,-3,4,2][i],l.minor)])];

const ORD=['','','second','third','fourth','fifth','sixth','seventh','octave'];
const sivOne=(c,p,q,ql)=>{const a=at(p),b=at(q),n=q-p+1,h=midiOf(b)-midiOf(a),nmI=Object.values(IV).find(v=>v[2]===h&&v[1]===n-1)[0],pic=staff(c,[[a,b]]);return{q:'Which interval is written here?',s:[
 S(`Two notes are written, one above the other. The lower one is ${nameOf(a)}.`,null,{staff:pic}),
 S(`Count the letters from the lower note to the higher one, and count both ends: ${lett(p,q).map(t=>t[0]).join(', ')}. That is ${WORD[n]} letters, so it is ${an1(ORD[n])}.`,seq(lett(p,q).map((_,j)=>midiOf(at(p+j))),.6),{staff:staff(c,lett(p,q).map((t,j)=>({...at(p+j),t:t[0]})))}),
 ...(ql?[S(`Now count the half steps on the keys. This time, do not count the note you start on. There are ${WORD[h]}. ${n===3?'A minor third has three half steps, and a major third has four.':'A minor sixth has eight half steps, and a major sixth has nine.'}`,seq([midiOf(a),midiOf(b)],1),{staff:pic,lit:[midiOf(a),midiOf(b)]})]:[]),
 S(`<b>It is ${an1(ql?nmI:ORD[n])}.</b>`,both([midiOf(a),midiOf(b)]),{staff:pic,lit:[midiOf(a),midiOf(b)]})]}};
const siv=(l,i)=>i?[sivOne('g',29,31,1),sivOne('f',21,26,1)]:[sivOne('g',30,32),sivOne('f',21,25)];

const schOne=(c,r,x,i=0)=>{const n0=notesOn(r,x),n=n0.map((z,j)=>j<i?mk(z.i,z.o+1,z.a):z).sort((a,b)=>midiOf(a)-midiOf(b)),ms=n.map(midiOf),g=gapsOf(n0.map(midiOf)),root=nameOf(n0[0]),pic=staff(c,[n]),four=n0.length===4,line=mod(n0[0].o*7+n0[0].i-(c==='g'?30:18),2)===0;return{q:'Which chord is written here?',s:[
 S(i?'Look at the shape first. If the notes are all on lines, or all on spaces, the chord is in root position. Here there are both, so it is an inversion.':`Look at the shape first. The notes sit on ${WORD[n0.length]} ${line?'lines':'spaces'} in a row, so the chord is in root position.`,null,{staff:pic}),
 S(i?`One gap on the staff is wider than the other, and the root is the upper note of the wider gap. That gap is between ${i===1?nameOf(n[1])+' and '+nameOf(n[2]):nameOf(n[0])+' and '+nameOf(n[1])}, so the root is ${root}. From the root, the chord is ${n0.map(nameOf).join(' ')}.`:`The lowest note is the root. It is ${root}, and the chord is ${n0.map(nameOf).join(' ')}.`,seq(n0.map(midiOf),.8),{staff:i?staff(c,[n,n0]):pic}),
 S(`Count the half steps from the root upwards. They are ${list(g.map(z=>WORD[z]))}. ${SHAPE[x]}.`,seq(n0.map(midiOf),.8),{staff:pic,lit:n0.map(midiOf)}),
 S(`<b>The chord is ${root} ${CH[x][0]}.</b>`,both(ms),{staff:pic,lit:ms})]}};
const sch=(l,i)=>i===0?[schOne('g',mk(3,4),'maj'),schOne('g',mk(1,4),'maj'),schOne('f',mk(5,2),'min')]:i===1?[schOne('g',mk(0,4),'maj',1),schOne('f',mk(3,2),'maj',2)]:[schOne('g',mk(4,4),'dom7'),schOne('g',mk(3,4),'maj7'),schOne('f',mk(1,3),'min7')];
const sscOne=(c,r,x)=>{const n=SCL[x][1].map(([st,h])=>{const p=r.i+st,i=mod(p,7),o=r.o+Math.floor(p/7);return mk(i,o,midiOf(r)+h-(12*(o+1)+NAT[i]))}),ms=n.map(midiOf),g=gapsOf(ms),pic=staff(c,n,0,{gap:34}),har=x==='har';return{q:'Which kind of scale is written here?',s:[
 S(`The scale begins on ${nameOf(r)}. Its notes are ${n.map(nameOf).join(' ')}.`,null,{staff:pic}),
 S(`Read the first three distances. They are ${g.slice(0,3).map(z=>DW[z]).join(', ')}. ${x==='maj'?'That is how a major scale begins.':'That is how a minor scale begins.'}`,seq(ms.slice(0,4),.8),{staff:pic,lit:ms.slice(0,4)}),
 ...(x==='maj'?[]:[S(har?`Now look near the top. From ${nameOf(n[5])} to ${nameOf(n[6])} is three half steps, because the seventh note has been raised.`:`Now look near the top. From ${nameOf(n[5])} to ${nameOf(n[6])} is a whole step. A major scale has a half step there.`,seq(ms.slice(5),.8),{staff:pic,lit:ms.slice(5)})]),
 S(`<b>It is ${nameOf(r)} ${SCL[x][0]}.</b>`,seq(ms,.5),{staff:pic,lit:ms})]}};
const ssc=(l,i)=>i?[sscOne('g',mk(5,3),'min'),sscOne('f',mk(5,2),'har')]:[sscOne('g',mk(4,4),'maj'),sscOne('f',mk(5,2),'min')];

/* Finding the bass of a piece, bar by bar. It needs only the numbers from 1 to 5. */
const bassEx=()=>{T=home(0);const a=[1,5,4],B=(c,t=0,d=1.8)=>({m:bass(c),t,d,v:.8,h:'L'}),all=a.map((c,i)=>B(c,i*2));return[{q:'Find the bass notes in order',k:0,num:1,s:[
 S('Here are three low notes, one for each bar. Hum along with them, and notice where they move.',all),
 S(`Begin with home, so that you have something to measure from. Home is ${nn(deg(1))}. The first low note is the same, so its number is 1.`,[B(1),B(a[0],2.4)]),
 S('The second low note is higher. Count up from home until you reach the note you are humming: 1, 2, 3, 4 and 5. Its number is 5.',then(seq([1,2,3,4,5].map(n=>bass(1)+SC[n-1]),.6),[B(5)])),
 S('The third low note is a little lower than the second. Its neighbour below 5 is 4, and it matches.',then([B(5)],[B(4)])),
 S('<b>The bass is 1, 5, 4.</b> When a guess is wrong, the app tells you whether the bass is higher or lower, so use that to choose again.',all)]}]};

const FOR={wider,iv,ch,inv,sc,mel,find,home:homeX,step:stepX,prog,key:keyX,kiv,kch,blk,ksc,read,write,sig,siv,sch,ssc};
/* The examples of a level in the Practice room. i is -1 for an exercise the player made. */
const room=(e,l,i)=>FOR[e.g||e.id](l,i<0?0:i,i<0);

/* ---- the ear warm-up ---- */
const noteOne=(k,n,intro)=>{T=home(k);const up=n>5,run=up?Array.from({length:9-n},(_,i)=>n+i):Array.from({length:n},(_,i)=>n-i);return{q:'Which number is this note?',k,num:1,s:[
 ...(intro?[S(`Every note has a number, counted from home. Here home is ${nn(deg(1))}, so ${nn(deg(1))} is 1, ${nn(deg(2))} is 2, ${nn(deg(3))} is 3, ${nn(deg(4))} is 4 and ${nn(deg(5))} is 5.`,seq([1,2,3,4,5].map(deg),.8))]:[]),
 S(`First you hear home, which is ${nn(deg(1))}. Then you hear one note. Hum that second note.`,[{m:deg(1),t:0,d:1.6,v:.6},{m:deg(n),t:2.2,d:2.4,v:.8}]),
 S(up?`From this note, the high 1 above is closer than the home you heard. Hum up the scale until the music rests, and count your moves. ${run.length===2?'There is one':'There are '+WORD[run.length-1]}.`:`Hum your way back down the scale to home, and count the notes as you go. You sing ${WORD[n]} notes: ${list(run.map(nm))}.`,seq(run.map(deg),.8)),
 S(`<b>The note was ${n}.</b> ${up?`Count back ${run.length===2?'one note':WORD[run.length-1]+' notes'} from high 1: ${n===7?'7':'7, and then 6'}.`:`You counted ${WORD[n]} notes, and that is its number.`} Here it is ${nn(deg(n))}.`,[{m:deg(1),t:0,d:1.6,v:.6},{m:deg(n),t:2.2,d:2.4,v:.8}])]}};
const chordOne=(k,c)=>{T=home(k);const hc=(x,t,d)=>[{m:bass(x),t,d,v:.7,h:'L'},...tri(x).map(m=>({m,t,d,v:.4}))];return{q:'Which chord is this?',k,num:1,s:[
 S('First you hear chord 1, and then another chord.',[...hc(1,0,2),...hc(c,2.5,3)]),
 S('Listen to the lowest note of each one. Hum the second low note.',[{m:bass(1),t:0,d:2,v:.8,h:'L'},{m:bass(c),t:2.5,d:3,v:.8,h:'L'}]),
 S(`Now find its number.${upTo(c)} ${list(count(c).map(String))}.`,seq(count(c).map(n=>bass(1)+SC[n-1]),.7)),
 S(`<b>It is chord ${rt(c)}, ${label(c,1)}.</b> ${({4:'It feels as if the music has stepped away from home.',5:'It pulls back towards home.',6:'It is a minor chord, and many people hear it as darker than chord 1.',2:'It is a minor chord, and it often leads on to chord 5.',3:'It is a minor chord, and it shares two of its notes with chord 1.'})[c]||''}`,[...hc(1,0,2),...hc(c,2.5,3)])]}};
const NTH=['first','second','third','fourth'];
const loopOne=(k,a)=>{T=home(k);const full=[...both([bass(1),...tri(1)],0,2),...loopEv(a).map(e=>({...e,t:e.t+3}))];return{q:'Where does the bass go?',k,num:1,s:[
 S(`First you hear home, which is ${nn(deg(1))}. Then you hear four chords. Follow only their lowest notes.`,full),
 S('Here is the low note of home, and then the four low notes without their chords. Hum them.',then([{m:bass(1),t:0,d:1.8,v:.8,h:'L'}],seq(a.map(bass),1.6))),
 ...a.map((c,i)=>S(rt(c)===1?`The ${NTH[i]} low note is home, so its number is 1.`:`Now find the ${NTH[i]} low note.${upTo(c)} ${list(count(c).map(String))}. Its number is ${rt(c)}.${c===13?` Chord 3 is normally ${nn(deg(3))} minor. Here its middle note is raised to ${nn(tri(13)[1])}, so it is major.`:''}`,then(seq(count(c).map(n=>bass(1)+SC[n-1]),.6),[{m:bass(c),t:0,d:1.8,v:.8,h:'L'}]))),
 S(`<b>The bass goes ${a.map(rt).join(', ')}.</b> In ${MAJ[k]} major the chords are ${list(a.map(c=>label(c,1)))}.`,full)]}};
const ear=(e,k)=>{const p=e.pool;return e.k==='note'?(p.includes(7)?[noteOne(k,6),noteOne(k,7)]:p.includes(4)?[noteOne(k,2,1),noteOne(k,4)]:[noteOne(k,3,1),noteOne(k,5)]):e.k==='chord'?(p.includes(3)?[3,2]:p.includes(2)?[2,5]:p.includes(6)?(p.length>2?[6,4]:[6]):p.includes(4)?[4,5]:[5]).map(c=>chordOne(k,c)):e.k==='loop'?[loopOne(k,p[0])]:e.k==='mm'?(p.includes('diminished')?['dim','min']:['maj','min']).map(x=>chOne(x)):e.k==='int'?(p.length>5?['P4','M6']:['M2','P5']).map(x=>ivOne(x,'up')):inv({p:['maj']})};

/* ---- the Foundations questions ---- */
const found=sec=>{const Q=(q,s,k=0,num=1)=>({q,s,k,num}),mv=(k,f)=>{T=home(k);return f()};
 if(sec==='steps')return[Q('Play the key one whole step above E',[S('Start on E.',[{m:64,t:0,d:1.4,v:.7}],{lit:[64]}),S('A whole step is two half steps. The first half step takes you to the very next key. After E that is F, because there is no black key between them.',seq([64,65],.9),{lit:[64,65]}),S('The second half step takes you to the next key again. That is F♯.',seq([65,66],.9),{lit:[64,66]}),S('<b>The answer is F♯.</b> Count keys, not letters, and you will include the black keys when you need them.',seq([64,66],1),{lit:[66]})],0,0)];
 if(sec==='scale')return[mv(5,()=>Q('Play note 4 of F major',[S('Start on F, which is note 1.',[{m:deg(1),t:0,d:1.4,v:.7}],{lit:[deg(1)]}),S('Go up the major scale: whole, whole, half. That takes you to G, then A, and then the next key, which is B♭.',seq([1,2,3,4].map(deg),.8),{lit:[1,2,3,4].map(deg)}),S('<b>Note 4 of F major is B♭.</b>',[{m:deg(4),t:0,d:2,v:.7}],{lit:[deg(4)]})],5))];
 if(sec==='int')return[Q('Play the note a fifth above D',[S('Start on D.',[{m:62,t:0,d:1.4,v:.7}],{lit:[62]}),S('Learn these five distances: a second is two half steps, a minor third is three, a major third is four, a fifth is seven and an octave is twelve.',null,{lit:[62]}),S('So a fifth is seven half steps. Count seven keys to the right, black and white, and do not count D itself.',seq([62,63,64,65,66,67,68,69],.5),{lit:[62,69]}),S('Check it with the letters: D, E, F, G, A. That is five letters, so it is a fifth.',seq([62,69],1),{lit:[62,69]}),S('<b>The answer is A.</b>',[{m:69,t:0,d:2,v:.7}],{lit:[69]})],0,0)];
 if(sec==='chord')return[Q('Play the chord of E major',[S('The root is E.',[{m:64,t:0,d:1.4,v:.7}],{lit:[64]}),S('For a major chord, go up four half steps. You arrive on G♯.',seq([64,65,66,67,68],.5),{lit:[64,68]}),S('Then go up three more. You arrive on B.',seq([68,69,70,71],.5),{lit:[64,68,71]}),S('<b>E major is E G♯ B.</b>',both([64,68,71]),{lit:[64,68,71]})],4,0),...(knows('Turn major into minor')?[Q('Play the chord of D minor',[S('The root is D. For a minor chord, go up three half steps first. You arrive on F.',seq([62,63,64,65],.5),{lit:[62,65]}),S('Then go up four more. You arrive on A.',seq([65,66,67,68,69],.5),{lit:[62,65,69]}),S('<b>D minor is D F A.</b>',both([62,65,69]),{lit:[62,65,69]})],0,0)]:[])];
 if(sec==='key')return[mv(5,()=>Q('Play chord 5 of F major',[S('The number tells you which note to build on. Note 5 of F major is C, so C is the root.',seq([1,2,3,4,5].map(deg),.6),{lit:[deg(5)]}),S('The number also tells you the kind of chord. Chords 1, 4 and 5 are always major.',both(tri(5)),{lit:tri(5)}),S(`<b>Chord 5 of F major is C major: ${tri(5).map(nn).join(' ')}.</b>`,both(tri(5)),{lit:tri(5)})],5))];
 if(sec==='inv')return[mv(5,()=>Q('Play F major in first inversion',[S('Begin with the chord in root position: F A C.',both([65,69,72]),{lit:[65,69,72]}),S('First inversion puts the root on top. Take the F from the bottom and play the next F above.',seq([65,77],1),{lit:[69,72,77]}),S('<b>F major in first inversion is A C F.</b>',both([69,72,77]),{lit:[69,72,77]})],5)),mv(5,()=>Q('Play F major in second inversion',[S('Begin from first inversion: A C F.',both([69,72,77]),{lit:[69,72,77]}),S('Do the same again. Take the A from the bottom and play the next A above.',seq([69,81],1),{lit:[72,77,81]}),S('<b>F major in second inversion is C F A.</b> The root, F, is in the middle.',both([72,77,81]),{lit:[72,77,81]})],5))];
 if(sec==='cof')return[mv(2,()=>Q('Play the home note of the key one step clockwise from D',[S('Start from D, which is home.',[{m:deg(1),t:0,d:1.4,v:.7}],{lit:[deg(1)]}),S('One step clockwise makes note 5 the new home. Count up the scale of D to note 5.',seq([1,2,3,4,5].map(deg),.7),{lit:[deg(1),deg(5)]}),S('<b>The next home is A.</b> One step the other way would make note 4 the new home, and that is G.',seq([deg(1),deg(5)],1),{lit:[deg(5)]})],2))];
 return null};
/* One phrase of a tune, found by ear. */
const tune=()=>[{...melOne(0,[1,3,2,1]),q:'Find a short phrase by ear'}];

/* ---- the page. o: t title, ex examples, id for the record, go to begin the questions, label for the button ---- */
const done=id=>!!P().wx?.[id];
function show(o){const E=o.ex,tk=token;let i=0,j=0;const col=o.col||'violet';
 const quit=()=>{hush();onNote=null;labels=true;T=60;quiz=false;relabel();(P().wx??={})[o.id]=1;save();o.go()};
 const page=()=>{const e=E[i];j=0;V.innerHTML=`<p class="eyebrow ${col}">${o.t} · worked example ${E.length>1?`${i+1} of ${E.length}`:''}</p><h1>${e.q}</h1><p class="mut">${i?o.lead2||'Here is another one. Try to answer before each step appears.':o.lead||(o.x?o.x+' ':'')+'The app answers this one for you and shows you how. Nothing is marked.'}</p><ol class="wx" id="wx"></ol><div id="wst"></div><div class="row wxr"><button class="go" id="wn"></button><button id="wh">Hear this step again</button><button id="wq">${o.skip||'Go straight to the questions'}</button></div>`;
  on('wh',()=>sound());on('wq',quit);on('wn',()=>{tell();if(j<e.s.length-1){j++;step()}else if(i<E.length-1){i++;page();$('#main').scrollTop=0}else quit()});step()};
 const light=s=>{near.clear();(s.lit||[]).forEach(m=>lit.set(m,1));paint()};
 /* The keys named in a step stay lit after its sound has finished. */
 const sound=()=>{const s=E[i].s[j];hush();if(s.ev&&s.ev.length){if(s.lit&&s.staff)light(s);play(s.ev,84,s.dark?{dark:1}:{}).then(ok=>{if(ok&&tk===token&&E[i]?.s[j]===s){light(s);tell()}})}else light(s)};
 /* A step may hold back its answer until the music has ended, or until the player moves on. */
 const tell=()=>{const a=E[i].s[j].after,l=$('#wx')?.lastElementChild;if(a&&l&&!l.dataset.t){l.dataset.t=1;l.firstChild.insertAdjacentHTML('beforeend',' <b>'+a+'</b>');$('#wn').parentElement.scrollIntoView({block:'nearest'})}};
 const step=()=>{const e=E[i],s=e.s[j],last=j===e.s.length-1;T=home(e.k||0);close=false;quiz=!(e.num||s.num);labels=!s.hide;relabel();
  $('#wx').insertAdjacentHTML("beforeend",`<li class="cur"><span>${s.x}</span></li>`);[...$('#wx').children].slice(0,-1).forEach(x=>x.classList.remove('cur'));$('#wst').innerHTML=s.staff||'';$('#wh').hidden=!s.ev;$('#wn').textContent=!last?'Next step':i<E.length-1?'Next example':o.label||'Now you: start the questions';$('#wq').hidden=last&&i===E.length-1;
  const ks=[...(s.lit||[]),...(s.ev||[]).map(z=>z.lm||z.m).filter(Boolean)],w=$('#kw');if(ks.length&&w.scrollWidth>w.clientWidth){const a=Math.min(...ks),b=Math.max(...ks);w.scrollLeft=Math.max(0,(KE[a].offsetLeft+KE[b].offsetLeft)/2-w.clientWidth/2)}
  /* Keep the buttons in reach as the steps add up. */$('#wn').parentElement.scrollIntoView({block:'nearest'});sound()};
 page()}
return{room,ear,found,tune,bass:bassEx,show,done,FOR}})();
