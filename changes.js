'use strict';
/* Chord changes: progressions played from one chord to the nearest position of the next, with each hand, from all three positions, in every key, slowly, against the clock or with the beat.
   The idea that runs through it: the distance between two roots says how many notes the chords share, and so how many fingers have to move.
   Loaded after scales.js and before app.js, whose helpers are used only when a function here runs. */
const CHANGES=(()=>{
const KNOWN=3,FAST=2,GAP=[0,1,2,5,12,30,60],HAND={R:'right hand',L:'left hand',B:'both hands'};
const WORD=['none','one','two','three'],cap=t=>t[0].toUpperCase()+t.slice(1),list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const pc=m=>mod(m,12),sum=a=>a.reduce((x,y)=>x+y,0);

/* ---- the progressions ---- */
/* Chords are written with the numbers of the major key: 13 is chord 3 made major, and m1 is chord 1 made minor. M12 and m12 are all twelve major or minor chords, each a fourth above the one before. */
const PROGS=[
{g:'move',id:'1-6-4-2-7-5-3-1',t:'One note at a time',x:'Each root is a third below the one before, so two notes stay and one note changes. It visits all seven chords of the key, and it ends one position higher than it began.'},
{g:'move',id:'1-4-7-3-6-2-5-1',t:'Two notes at a time',x:'Each root is a fourth above the one before, so one note stays and two notes change. It visits all seven chords of the key, and classical composers use it again and again.'},
{g:'move',id:'4-5-6-5',t:'Three notes at a time',x:'The roots are neighbours, so no note stays and all three notes change together. Interstellar is built on these chords.'},
{g:'move',id:'1-6-1-3-1-m1-1',t:'The one-note family',x:'Three minor chords differ from every major chord by only one note. Go out to each of them and come back.'},
{g:'maj',id:'1-4-5-1',t:'1 4 5 1',x:'Away from home and back. It ends countless classical pieces, and many folk, blues and pop songs use it.'},
{g:'maj',id:'1-5-6-4',t:'1 5 6 4',x:'The best-known pop loop. With or Without You repeats it almost all the way through.'},
{g:'maj',id:'1-6-4-5',t:'1 6 4 5',x:'Perfect and Stand by Me use these chords in this order.'},
{g:'maj',id:'6-4-1-5',t:'6 4 1 5',x:'The same four chords, beginning on the minor one, as in Nuvole Bianche and All of Me.'},
{g:'maj',id:'2-5-1-6',t:'2 5 1 6',x:'Every root is a fourth or a third from the next. Jazz and older popular songs are full of it.'},
{g:'maj',id:'1-5-6-3-4-1-4-5',t:'1 5 6 3 4 1 4 5',x:'The eight chords of Pachelbel’s Canon.'},
{g:'min',id:'6-2-3-6',t:'6 2 3 6',x:'The minor partner of 1 4 5 1, using only the notes of the key.'},
{g:'min',id:'6-2-13-6',t:'6 2 3 6, with chord 3 made major',x:'The raised note gives chord 3 a strong pull back to the minor home. Classical pieces in minor keys often end this way.'},
{g:'min',id:'6-5-4-13',t:'6 5 4 3, with chord 3 made major',x:'The roots go down through four neighbouring notes. In A minor they are A, G, F and E. Flamenco music often uses it, and musicians call it the Andalusian cadence.'},
{g:'min',id:'6-2-5-1-4-7-13-6',t:'The long way round a minor key',x:'Each root is a fourth above the one before, through all seven chords. Composers of the early 1700s, such as Vivaldi, used it often.'},
{g:'all',id:'M12',t:'All twelve major chords',x:'Each chord is a fourth above the one before. One note stays, two notes change, and after twelve changes you are back on C.'},
{g:'all',id:'m12',t:'All twelve minor chords',x:'The same journey through the minor chords, beginning on A minor.'}];
const chain=s=>s==='M12'||s==='m12',info=s=>PROGS.find(x=>x.id===s),minorP=s=>s==='m12'||(info(s)?info(s).g==='min':!chain(s)&&s.split('-').includes('13'));
/* The lessons that teach the chords of a progression. */
const needs=s=>{if(chain(s))return[s==='M12'?'How chord shapes feel':'How minor chords feel'];const t=s.split('-'),o=[];if(t.includes('6'))o.push('Meet chord 6');if(t.includes('2')||t.includes('3'))o.push('Chords 2 and 3');if(t.includes('13'))o.push('The raised note in minor keys');if(t.includes('7'))o.push('Chord 7, the squeezed chord');return o};
/* A song's loop, with a chord that is simply repeated counted once. A loop that is one of the progressions above shares its record. */
const open1=s=>s.replace(/^([^-]+)(-.*)-\1$/,'$1$2'),loopOf=l=>{const s=open1(l.filter((c,i)=>c!==l[i-1]).join('-'));return PROGS.find(x=>open1(x.id)===s)?.id||s};
const songKey=s=>mod(s.tr,12);

/* ---- the notes ---- */
/* Spell a chord by letters: root, third and fifth are always two letters apart. */
function spell(root,q){const i=LET.indexOf(root[0]),r=NAT[i]+[...root.slice(1)].reduce((a,c)=>a+(c==='♯'?1:-1),0),at=(d,h)=>{const l=(i+d)%7;return LET[l]+(ACC[mod(r+h-NAT[l]+6,12)-6]??'')};return{r:mod(r,12),pcs:[0,q==='M'?4:3,q==='d'?6:7].map(h=>mod(r+h,12)),nm:[root,at(2,q==='M'?4:3),at(4,q==='d'?6:7)]}}
const QW={M:'major',m:'minor',d:'diminished'};
const mk=(root,q,n)=>({...spell(root,q),q,n,name:root+' '+QW[q]});
/* The chords of a progression in a key. A loop that does not end where it began goes back to its first chord, so that the last change is practised too. */
function chordsOf(s,k){if(chain(s)){const M=s==='M12',R=M?['C','F','B♭','E♭','A♭','D♭','G♭','B','E','A','D','G','C']:['A','D','G','C','F','B♭','E♭','G♯','C♯','F♯','B','E','A'];return R.map(r=>mk(r,M?'M':'m',''))}
 const T0=T;T=home(k);try{const t=s.split('-');if(t[t.length-1]!==t[0])t.push(t[0]);return t.map(c=>c==='m1'?mk(nn(deg(1)),'m','1 minor'):mk(nn(deg(c==='13'?3:+c)),c==='13'||['1','4','5'].includes(c)?'M':c==='7'?'d':'m',c==='13'?'3 major':c))}finally{T=T0}}
const keyName=(s,k)=>s==='M12'?'all twelve keys':s==='m12'?'all twelve keys':minorP(s)?MIN[k]+' minor':MAJ[k]+' major';

/* ---- the route: every chord in the position that moves the fingers least ---- */
const dist=(a,b)=>sum(a.map((x,i)=>Math.abs(x-b[i]))),mean=v=>sum(v)/3;
const close1=(p,i,from)=>{const a=from+mod(p[i]-from,12),b=a+mod(p[(i+1)%3]-p[i],12);return[a,b,b+mod(p[(i+2)%3]-p[(i+1)%3],12)]};
const invOf=(c,v)=>c.pcs.indexOf(pc(v[0]));
/* The shortest way from a position through the remaining chords. Among equal ways, the one that comes back to its starting position wins, and then the one that stays in the same part of the keyboard. */
function route(v0,rest,goal){let L=[{v:v0,c:0,path:[]}];const m0=mean(goal||v0);rest.forEach((ch,i)=>{const end=i===rest.length-1,N=[];for(let inv=0;inv<3;inv++)for(const o of[-24,-12,0,12,24]){const v=close1(ch.pcs,inv,48).map(m=>m+o+12);let best=null;for(const a of L){const d=dist(a.v,v);if(d>14)continue;const c=a.c+d+.01*Math.abs(mean(v)-m0)+(end&&goal&&dist(goal,v)?.5:0);if(!best||c<best.c)best={v,c,path:[...a.path,v]}}if(best)N.push(best)}L=N});return L.reduce((a,b)=>b.c<a.c?b:a).path}
function plan(ch,pos,h){const s=close1(ch[0].pcs,pos,60),p=[s,...route(s,ch.slice(1),ch[ch.length-1].r===ch[0].r?s:null)],aim=h==='L'?54:64.5,avg=sum(p.map(mean))/p.length;let o=0,b=1e9;for(const x of[-36,-24,-12,0,12]){const e=Math.abs(avg+x-aim);if(e<b-.01){b=e;o=x}}return p.map(v=>v.map(m=>m+o))}
/* The low notes of the left hand when both hands play: each root in the place nearest to the one before, below the right hand. */
const lows=(ch,p)=>{const o=[];ch.forEach((c,i)=>{const a=[-12,0,12,24].map(x=>24+mod(c.r,12)+x).filter(m=>m>=33&&m<p[i][0]),aim=i?o[i-1]:44;o.push(a.sort((x,y)=>Math.abs(x-aim)-Math.abs(y-aim)||x-y)[0])});return o};
/* What stays and what moves between two positions. */
function diff(a,b,ca,cb,h){const nmA=m=>ca.nm[ca.pcs.indexOf(pc(m))],nmB=m=>cb.nm[cb.pcs.indexOf(pc(m))],keep=a.filter(m=>b.includes(m)),x=a.filter(m=>!b.includes(m)),y=b.filter(m=>!a.includes(m));
 const fa=BLOCKS.CF[invOf(ca,a)][h==='L'?1:0].split(' '),fb=BLOCKS.CF[invOf(cb,b)][h==='L'?1:0].split(' ');
 return{keep,x,y,fg:h?keep.filter(m=>fa[a.indexOf(m)]!==fb[b.indexOf(m)]).map(m=>`finger ${fb[b.indexOf(m)]} now plays ${nmB(m)}`):[],kn:keep.map(m=>nmA(m)===nmB(m)?nmB(m):`${nmA(m)}, which is now called ${nmB(m)}`),from:x.map(nmA),to:y.map(nmB),up:y.every((m,i)=>m>x[i])?1:y.every((m,i)=>m<x[i])?-1:0}}
function moveText(d){const n=d.x.length,way=d.up>0?'up ':d.up<0?'down ':'';return`${d.keep.length?`Keep ${list(d.kn)}. `:''}${n===1?`Only ${d.from[0]} moves, ${way}to ${d.to[0]}.`:`${n===3?'All three notes move: ':''}${list(d.from)} go ${way}to ${list(d.to)}.`}${d.fg.length?' '+cap(list(d.fg))+'.':''}`}
const SHARE=['The roots are neighbours, so the chords share no notes.','The roots are a fourth or a fifth apart, so the chords share one note.','The roots are a third apart, so the chords share two notes.'];
const shareText=(a,b,d)=>{const g=mod(b.r-a.r,12);return a.r===b.r?'The root stays the same, and only the middle note changes.':[3,4,8,9].includes(g)&&d.keep.length===1?'The roots are a third apart, but the raised note belongs to only one of these chords, so they share one note instead of two.':SHARE[d.keep.length]};
/* White keys that take a sharp or flat name in some keys. */
const ODD={'E♯':'F','B♯':'C','F♯♯':'G','C♯♯':'D','G♯♯':'A','D♯♯':'E','A♯♯':'B','C♭':'B','F♭':'E'},oddText=ch=>{const a=[...new Set(ch.flatMap(c=>c.nm))].filter(x=>ODD[x]);return a.length?`<p class="mut sm">${a.map(x=>`${x} is the key usually called ${ODD[x]}.`).join(' ')}</p>`:''};
const named=()=>knows('See the root in any shape');
const POS=['Root position','First inversion','Second inversion'],ROOT=['root at the bottom','root on top','root in the middle'],posT=i=>named()?`${POS[i]}, ${ROOT[i]}`:cap(ROOT[i]),posS=i=>named()?POS[i]:cap(ROOT[i]);
const FG=(i,h)=>BLOCKS.CF[i][h==='L'?1:0].replace(/ /g,'\u00a0');
const noteNames=(c,v)=>v.map(m=>c.nm[c.pcs.indexOf(pc(m))]);

/* The route as pictures: notes that stay are green, and notes that move are yellow. */
function pics(ch,p,h){const lo=Math.min(...p.flat()),hi=Math.max(...p.flat()),n=ch.length;
 return`<p class="mut sm"><span class="dotk" style="background:#0d8578"></span> stays from the chord before. <span class="dotk" style="background:#f2b552"></span> has moved. The square is the root.</p><div class="chgp">${ch.map((c,i)=>{const d=i?diff(p[i-1],p[i],ch[i-1],c,h):null,iv=invOf(c,p[i]);return`<figure class="fig"><b>${i+1}. ${c.name}${c.n?` <span class="mut">chord ${c.n}</span>`:''}</b>${BLOCKS.draw(p[i].map((m,j)=>({m,n:noteNames(c,p[i])[j],sq:pc(m)===c.r,fill:d&&d.keep.includes(m)?'#0d8578':'#f2b552',ink:d&&d.keep.includes(m)?'#fff':'#0f1d2b'})),0,{also:[lo,hi],pad:0,names:false,label:c.name+': '+noteNames(c,p[i]).join(' ')})}<figcaption>${d?moveText(d):posT(iv)+'.'} Fingers ${FG(iv,h)}.${h==='B'?` Left hand: low ${c.nm[0]}.`:''}</figcaption></figure>`}).join('')}</div>${oddText(ch)}`}

/* ---- records ---- */
/* [strength, day last practised, day of the last clean round, seconds for a change as an average that favours recent rounds, 1 if the last day's rounds were not clean, day of the last clean round with the beat]. Strength counts the different days with a clean round and never falls. */
const rid=(s,k,h,pos)=>[s,chain(s)?0:k,h,pos].join('.'),rec=x=>P().chg[x],str=x=>rec(x)?.[0]||0;
const tri3=(s,k,h)=>[0,1,2].map(i=>rid(s,k,h,i)),ever=(s,k,h)=>tri3(s,k,h).every(x=>str(x)>0),known=x=>str(x)>=KNOWN,mastered=x=>known(x)&&rec(x)[3]>0&&rec(x)[3]<=FAST&&!!rec(x)[5];
function mark(x,ok,sec){const d=today(),r=P().chg[x]||(P().chg[x]=[0,0,0,0,0]);if(ok){if(r[2]!==d){r[0]=Math.min(6,r[0]+1);r[2]=d}if(sec)r[3]=Math.round((r[3]?.6*r[3]+.4*sec:sec)*100)/100;r[4]=0}else if(r[2]!==d)r[4]=1;r[1]=d;save()}
const pips=x=>mastered(x)?'★':[0,1,2].map(i=>i<str(x)?'●':'○').join('');
const ready=()=>knows('Count the shared notes');
/* Today's progression: what is due, and something new when the earlier ones are settled. */
function choose(){const d=today(),p=P(),ks=QUICK.reached(),G=PROGS.filter(x=>needs(x.id).every(knows)).flatMap(x=>(chain(x.id)?[0]:ks).flatMap(k=>['R','L','B'].map(h=>({s:x.id,k,h})))),st=g=>Math.min(...tri3(g.s,g.k,g.h).map(str)),last=g=>Math.max(...tri3(g.s,g.k,g.h).map(x=>rec(x)?.[1]||0)),bad=g=>tri3(g.s,g.k,g.h).some(x=>rec(x)?.[4]);
 const seen=G.filter(last),due=seen.filter(g=>last(g)<d&&d-last(g)>=(bad(g)?1:GAP[st(g)])).sort((a,b)=>st(a)-st(b)||last(a)-last(b)),ORD=['1-4-5-1','1-5-6-4','1-6-4-5','6-2-13-6','6-4-1-5','2-5-1-6'],o=g=>{const i=ORD.indexOf(g.s);return(i<0?9:i)+ks.indexOf(g.k)*1.5+'RLB'.indexOf(g.h)*1.2};
 const fresh=G.filter(g=>!last(g)&&(g.h!=='B'||!(mic&&!midi)&&ever(g.s,g.k,'R'))).sort((a,b)=>o(a)-o(b))[0],weak=seen.filter(g=>st(g)<2).length;
 return fresh&&weak<=3&&(!due[0]||p.chgN%2)?fresh:due[0]||fresh||seen.sort((a,b)=>last(a)-last(b))[0]||{s:'1-4-5-1',k:0,h:'R'}}

/* ---- worked examples ---- */
function example(s,k,h,pos){const ch=chordsOf(s,k),p=plan(ch,pos,h),lw=lows(ch,p),hl=h==='L'?'L':undefined,N=Math.min(ch.length,chain(s)?5:9),ev=(i,t=0,d=2)=>[...p[i].map(m=>({m,t,d,v:.6,h:hl})),...(h==='B'?[{m:lw[i],t,d,v:.6,h:'L'}]:[])],lit=i=>[...p[i],...(h==='B'?[lw[i]]:[])],st=[];
 st.push({x:`${cap(ROOT[pos])}: ${ch[0].name} is ${noteNames(ch[0],p[0]).join(' ')}. Use fingers ${FG(pos,h)} of your ${h==='L'?'left':'right'} hand.${h==='B'?` Your left hand plays one low note, the root, which is ${ch[0].nm[0]}.`:''}`,ev:ev(0),lit:lit(0)});
 for(let i=1;i<N;i++){const d=diff(p[i-1],p[i],ch[i-1],ch[i],h);st.push({x:`${ch[i].n?`Chord ${ch[i].n} is ${ch[i].name}.`:`Next is ${ch[i].name}.`} ${shareText(ch[i-1],ch[i],d)} ${moveText(d)}${h==='B'?` Your left hand goes to ${ch[i].nm[0]}.`:''}`,ev:[...ev(i-1,0,1.9),...ev(i,2,2.4)],lit:lit(i)})}
 st.push({x:chain(s)?'The same change repeats until you are back where you began. Here is the whole journey.':'Here is the whole progression. Watch how little the hand travels.',ev:ch.flatMap((_,i)=>ev(i,i*2,i===ch.length-1?3:1.95))});
 return{q:`${chain(s)?info(s).t:`Play ${ch.map(c=>c.n).join(', ')} in ${keyName(s,k)}`}, ${HAND[h]}`,k:chain(s)?0:k,s:st}}
const exId=(s,h)=>'chg.'+s+'.'+h;
const sample=(s,k,h,f)=>{token++;near.clear();WORKED.show({t:'Chord changes',ex:[example(s,k,h,0),...(s.length<10&&!chain(s)?[example(s,k,h,1)]:[])],id:exId(s,h),col:'teal',lead:'The app plays this one for you and says what each finger does. Nothing is marked.',lead2:'Here are the same chords from another starting position. Try to say what stays before each step appears.',skip:'Go straight to the drill',label:'Now you: open the drill',go:f})};

/* ---- the page of one progression ---- */
const opt=()=>({min:2,order:'one',help:0,see:'both',...P().chgO}),setOpt=o=>{P().chgO={...opt(),...o};save()};
const seg=(nm,v,o)=>`<div class="row segs" role="group" aria-label="${nm}">${o.map(([x,t])=>`<button data-sg="${nm}" data-v="${x}" class="${String(x)===String(v)?'sel':''}" aria-pressed="${String(x)===String(v)}">${t}</button>`).join('')}</div>`;
const headOf=(s,k,sg)=>chain(s)?info(s).t:(info(s)?.g==='move'&&!sg?info(s).t:chordsOf(s,k).slice(0,s===open1(s)?-1:undefined).map(c=>c.n).join(' '))+' in '+keyName(s,k);
const micOnly=()=>!!mic&&!midi;
/* c: {song, unit, day} says where the player came from. */
function look(s,k,h,c={}){if(!WORKED.done(exId(s,h)))return sample(s,k,h,()=>look(s,k,h,c));token++;focusOn(true,'Chord changes');$('#dock').hidden=false;hush();near.clear();lit.clear();onNote=null;setKeys(null);T=home(chain(s)?0:k);quiz=true;relabel();paint();
 const o=opt(),I=info(s),ch=chordsOf(s,k),nd=needs(s).filter(t=>!knows(t)),sg=c.song&&SONGS.find(x=>x.id===c.song),first=!ever(s,k,h);let pos=0;
 const again=(a,b,d)=>look(a,b,d,c);
 V.innerHTML=`<p class="eyebrow teal">Chord changes${sg?' from '+esc(sg.t):''}</p><h1>${headOf(s,k,sg)}</h1><p>${sg?`The chords of ${esc(sg.t)}, in the key of the recording.`:I?I.x:'One change, backwards and forwards, until your hand finds it at once.'}</p>
 ${nd.length?`<p class="sblk" style="padding:12px 18px">This uses something you have not met yet, from the lesson “${nd[0]}”. You can still play it, because the app shows you every note.</p>`:''}
 <div class="chgo"><div><label>Hand</label>${seg('h',h,[['R','Right'],['L','Left'],['B','Both']])}</div>${chain(s)?'':`<div><label for="ck">Key</label><select id="ck">${RING.map(x=>`<option value="${x}" ${x===k?'selected':''}>${minorP(s)?MIN[x]+' minor':MAJ[x]+' major'}</option>`).join('')}</select></div>`}</div>
 ${h==='B'?'<p class="mut">Your left hand plays the root of each chord, one low note, and your right hand plays the chord in its nearest position. This is how most pop songs are accompanied.</p>':''}
 <div class="tiles chgm"><button class="tile ${first?'pri':''}" id="m0"><span><b>1. Learn it slowly</b><small>No clock. First with the keys shown, then with only the notes that stay, and then with nothing shown.</small></span></button><button class="tile ${first?'':'pri'}" id="m1"><span><b>2. Against the clock</b><small>Play round after round. The app times every change and finds your slowest one.</small></span></button><button class="tile" id="m2"><span><b>3. With the beat</b><small>The clicks keep going, as they do in a song, and each chord has to arrive in time.</small></span></button></div>
 <details class="how" ${first?'':'open'}><summary><b>Settings for the clock</b><span id="ss"></span></summary><div class="chgo"><div><label>Time</label>${seg('min',o.min,[[1,'1 min'],[2,'2 min'],[3,'3 min'],[5,'5 min']])}</div>${chain(s)?'':`<div><label>Keys</label>${seg('order',o.order,[['one','This key'],['circle','Round the circle'],['shape','By shape'],['mixed','Mixed up']])}</div>`}<div><label>Show on the keys</label>${seg('help',o.help,[[0,'Nothing'],[1,'The notes that stay']])}</div>${chain(s)?'':`<div><label>Read</label>${seg('see',o.see,[['both','Names and numbers'],['name','Names only'],['num','Numbers only']])}</div>`}</div><p class="mut sm">A new round begins from the next starting position. “Round the circle” moves to a neighbouring key after three rounds. “By shape” keeps keys together whose home chord has the same pattern of black and white keys. “Mixed up” is the hardest, because you cannot prepare for the next key. Rounds with the notes that stay shown are good practice, but only rounds with nothing shown count towards your circles.</p></details>
 <h2>The route of your hand</h2><p>Each chord is in the position closest to the one before. Three starting positions give you every chord in all its positions.</p>${seg('pos',0,[0,1,2].map(i=>[i,posS(i)]))}<div id="pp"></div><div class="row"><button id="hear">Hear it</button><button id="we">See the worked example again</button>${sg?'<button id="al">Play along with the recording</button>':''}</div>
 <h2>Your progress${chain(s)?'':' in this progression'}</h2>${table(s,h)}${c.unit?COURSE.map.line('chg',s):COURSE.map.line('chg',s,COURSE.map.line('chg',null))}<div class="row"><button id="fi">${flow?.length?'Skip to the next part':'Finish'}</button></div>`;
 const lab=()=>{const q=opt();$('#ss').textContent=`${q.min} ${q.min>1?'minutes':'minute'}${chain(s)?'':', '+({one:'one key',circle:'round the circle',shape:'by shape',mixed:'keys mixed up'})[q.order]}.`},draw=()=>{const c2=chordsOf(s,k);$('#pp').innerHTML=pics(c2,plan(c2,pos,h),h)};lab();draw();
 V.querySelectorAll('[data-sg]').forEach(b=>b.onclick=()=>{const g=b.dataset.sg,v=b.dataset.v;if(g==='h')return again(s,k,v);if(g==='pos'){pos=+v;draw()}else{setOpt({[g]:g==='min'||g==='help'?+v:v});lab()}V.querySelectorAll(`[data-sg=${g}]`).forEach(y=>{const on1=y===b;y.classList.toggle('sel',on1);y.setAttribute('aria-pressed',on1)})});
 const ck=$('#ck');if(ck)ck.onchange=()=>again(s,+ck.value,h);V.querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>{again(s,+b.dataset.cx,h);$('#main').scrollTop=0});
 on('hear',()=>{const p=plan(ch,pos,h),lw=lows(ch,p);hush();play(ch.flatMap((x,i)=>[...p[i].map(m=>({m,t:i*2,d:i===ch.length-1?3:1.95,v:.6,h:h==='L'?'L':undefined})),...(h==='B'?[{m:lw[i],t:i*2,d:1.95,v:.6,h:'L'}]:[])]),84)});
 on('we',()=>sample(s,k,h,()=>look(s,k,h,c)));on('al',()=>go('along',sg.id));
 const noB=f=>()=>{if(h==='B'&&micOnly()){$('#m0').closest('.chgm').insertAdjacentHTML('afterend','<p class="sblk" style="padding:12px 18px" role="status">The microphone cannot tell your hands apart. Connect your piano by cable for both hands, or choose one hand.</p>');return}f()};
 on('m0',noB(()=>drill(s,k,h,'learn',c)));on('m1',noB(()=>drill(s,k,h,'clock',c)));on('m2',noB(()=>beat(s,k,h,c)));on('fi',()=>leave(c,false))}
function table(s,h){const ks=chain(s)?[0]:RING;return`<p>Each circle is a day on which you played that round cleanly with no keys shown. After three days you know it. A star means three things: you know it, your changes take ${FAST} seconds or less, and you have played it in time with the beat. The app can time your changes and hear you with the beat only through the cable or on the screen keys.</p><div class="scroll"><table class="sct"><thead><tr><th>${chain(s)?'':'Key'}</th>${[0,1,2].map(i=>`<th>${cap(ROOT[i])}</th>`).join('')}<th>Quickest position</th></tr></thead><tbody>${ks.map(k=>{const b=tri3(s,k,h).map(x=>rec(x)?.[3]).filter(Boolean);return`<tr><th>${chain(s)?cap(HAND[h]):(minorP(s)?MIN:MAJ)[k]}</th>${tri3(s,k,h).map((x,i)=>`<td><button class="${mastered(x)?'mas':known(x)?'kn':''}" data-cx="${k}" aria-label="${keyName(s,k)}, ${ROOT[i]}. ${mastered(x)?'Mastered':`Clean on ${Math.min(3,str(x))} of 3 days`}">${pips(x)}</button></td>`).join('')}<td>${b.length?Math.min(...b).toFixed(1)+' s':'–'}</td></tr>`}).join('')}</tbody></table></div>`}
function leave(c,tried){hush();setKeys(null);onNote=null;if(c.day){P().chgN=(P().chgN||0)+1;save()}if(tried||c.day)did('change');if(flow?.length)return next();flow=null;c.song?go('song',c.song):c.day||c.unit?go('home'):go('changes')}

/* ---- following the player, chord by chord ---- */
/* R: {ch, p, h}. One listener for a round. f.chord(i, seconds, slipped) after each chord, f.slip(i, why, note) for a mistake, f.wait() when only the low note is missing. */
function follow(R,f){const{ch,h}=R;let p=R.p,i=0,sh=null,prev=null,buf=new Map,slipped=false,t0=performance.now(),lw=lows(ch,R.p),last=0,lastAt=0;
 const target=()=>p[i].map(m=>m+(sh||0));
 const fin=v=>{const now=performance.now(),s=(now-t0)/1000;t0=now;if(i&&dist(v,target()))p=[...p.slice(0,i),v.map(m=>m-sh),...route(v.map(m=>m-sh),ch.slice(i+1),ch.at(-1).r===ch[0].r?p[0]:null)];if(!i)sh=v[0]-p[0][0];prev=v;buf=new Map;const was=slipped;slipped=false;const j=i++;f.chord(j,s,was)};
 const slip=(why,m)=>{const a=slipped;slipped=true;f.slip(i,why,m,a)};
 onNote=(m,src)=>{if(i>=ch.length)return;const now=performance.now(),c=ch[i];if(src==='mic'){if(midi||m===last&&now-lastAt<1200)return;last=m;lastAt=now}
  if(!c.pcs.includes(pc(m))){/* A finger that is still leaving the last chord is not a mistake. */if(prev&&now-t0<250)return;return slip('note',m)}
  buf.set(m,now);if(src==='midi')for(const[x,t]of buf)if(now-t>2500&&!held.has(x))buf.delete(x);
  const U=new Map(buf);/* A note that stays may simply be held down. */if(src!=='mic')held.forEach(x=>{if(c.pcs.includes(pc(x))&&!U.has(x))U.set(x,0)});const ns=[...U.keys()].sort((a,b)=>a-b);
  if(src==='mic'){const q=new Map;[...buf].forEach(([x])=>{q.set(pc(x),x)});if(q.size<3)return;const v=[...q.values()].sort((a,b)=>a-b),w=invOf(c,p[i]);if(pc(v[0])!==c.pcs[w]){buf=new Map;return slip('pos',m)}if(sh==null)sh=12*Math.round((v[0]-p[0][0])/12);return fin(target())}
  if(sh!=null&&target().every(x=>U.has(x))){if(h==='B'&&!ns.some(x=>x<target()[0]&&pc(x)===c.r))return f.wait(c);return fin(target())}
  /* With both hands, the lowest note is the left hand's. */
  let up=ns;if(h==='B'){if(ns.length<4||pc(ns[0])!==c.r)return;up=ns.slice(1)}
  const q=new Map;[...up].sort((a,b)=>U.get(a)-U.get(b)).forEach(x=>q.set(pc(x),x));if(q.size<3)return;const v=[...q.values()].sort((a,b)=>a-b);
  if(sh==null){if(v[2]-v[0]<12&&pc(v[0])===pc(p[0][0])){return fin(v)}buf=new Map;return slip('pos',m)}
  if(v[2]-v[0]<12&&dist(prev,v)<=dist(prev,target()))return fin(v);buf=new Map;slip('pos',m)};
 return{target,prev:()=>prev,get i(){return i},show(help){near.clear();if(i<ch.length&&help){const t=target();(help>1?t:prev?t.filter(m=>prev.includes(m)):[]).forEach(m=>near.add(m));if(help>1&&h==='B'){let m=lw[i]+(sh||0);if(m>=t[0])m-=12;near.add(m)}}paint()}}}

/* ---- learning slowly, and playing against the clock ---- */
const SHAPES=[0,5,7,2,4,9,1,3,8,10,11,6],shapeKeys=s=>minorP(s)?[9,2,4,0,5,7,1,6,8,10,11,3].map(r=>mod(r+3,12)):SHAPES,CIRCLE=[0,5,10,3,8,1,6,11,4,9,2,7];
function keysFrom(s,k,order){if(order==='one'||chain(s))return[k];if(order==='mixed'){const a=RING.filter(x=>x!==k);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return[k,...a]}const a=order==='shape'?shapeKeys(s):CIRCLE,i=a.indexOf(k);return[...a.slice(i),...a.slice(0,i)]}
const cols=ch=>ch.length<8?ch.length:Math.ceil(ch.length/2);
const clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function drill(s,k,h,mode,c){hush();focusOn(true,'Chord changes');quiz=true;const o=opt(),tk=token,learn=mode==='learn',KS=keysFrom(s,k,learn?'one':o.order),log=[],rounds=[],timeUp=()=>!learn&&t0&&performance.now()-t0>=o.min*6e4;let n=0,t0=0,tick=null,pos=0,stepI=0,tries=0,F=null,over=false,cleanup=()=>{clearInterval(tick);near.clear();paint()};setLeave(cleanup);audio();
 /* Learning goes: all the keys shown, then only the notes that stay, then nothing until it is clean, for each starting position. */
 const cur=()=>learn?{k,pos,help:2-stepI}:{k:KS[Math.floor(n/3)%KS.length],pos:n%3,help:o.help};
 const stop=()=>{if(over)return;over=true;cleanup();onLeave=null;onNote=null;result(s,k,h,mode,c,log,rounds,t0?(performance.now()-t0)/1000:0)};
 const begin=()=>{const q=cur(),ch=chordsOf(s,q.k),p=plan(ch,q.pos,h),see=chain(s)?'name':learn?'both':o.see;T=home(chain(s)?0:q.k);relabel();let slips=0,sec=[];
  V.innerHTML=`${learn?'':`<div class="chgt"><div class="qbar" aria-hidden="true"><i id="tb" style="width:100%"></i></div><p><b id="tm">${clock(o.min*60)}</b><span id="av"></span></p></div>`}<p class="eyebrow teal">${learn?`${['With the keys shown','With only the notes that stay shown','With nothing shown'][stepI]} · starting position ${q.pos+1} of 3`:`Round ${n+1}`}</p><h1 class="chgh">${chain(s)?info(s).t:keyName(s,q.k)}, ${HAND[h]}</h1><div class="chgb" style="--c:${cols(ch)}" id="bx">${ch.map((x,i)=>`<div data-b="${i}">${see==='num'?`<b>${x.n}</b>`:`<b>${x.name.replace(/ .*/,'')}<i>${{M:'',m:' minor',d:' dim.'}[x.q]}</i></b>`}<small>${see==='both'?'chord '+x.n:''}</small></div>`).join('')}</div><div id="say" role="status"></div><div class="row chgr"><button id="sk">Show me</button>${learn?'<button id="nx1">Next position</button>':'<button id="rn">Start this round again</button>'}<button id="fi">${learn?'Finish':'Stop the clock'}</button></div>`;
  const first=()=>`Start with ${ch[0].name}, ${ROOT[q.pos]}: <b>${noteNames(ch[0],p[0]).join(' ')}</b>.${h==='B'?` Your left hand plays a low ${ch[0].nm[0]}.`:''}${micOnly()?' Play the notes one after another, and include the notes that stay.':''}${!learn&&!t0?' The clock starts when you play it.':''}`;
  const box=()=>V.querySelectorAll('[data-b]').forEach((b,j)=>{b.className=j<F.i?'past':j===F.i?'cur':j===F.i+1?'nxt':''}),help=()=>{F.show(Math.max(q.help,F.i?0:q.help?2:0))};
  const hint=()=>{const i=F.i;if(!i)return first();const t=F.target(),a=lastV,d=diff(a,t,ch[i-1],ch[i],h);return q.help>1?moveText(d)+(h==='B'?` Left hand: ${ch[i].nm[0]}.`:''):q.help?(d.keep.length?`Keep ${list(d.kn)}.`:'All three notes move.'):''};let lastV=p[0];
  F=follow({ch,p,h},{chord(i,sc,was){if(tk!==token)return;if(!learn&&!t0){t0=performance.now()}if(was)slips++;if(i){sec.push(sc);log.push({a:ch[i-1],b:ch[i],k:q.k,s,sc,ok:!was})}lastV=F.prev();
    if(i<ch.length-1){box();help();$('#say').innerHTML=hint();av();return}
    /* the round is over */
    const ok=!slips&&!q.help,id=rid(s,q.k,h,q.pos),m=sum(sec)/sec.length;if(tracked(s))mark(id,ok,micOnly()?0:m);rounds.push({ok,m,k:q.k,pos:q.pos,help:q.help});box();near.clear();paint();onNote=null;n++;
    if(learn){let done=false;if(stepI<2){stepI++;tries=0}else if(ok||++tries>=3){stepI=0;tries=0;if(++pos>2)done=true}$('#say').innerHTML=`<span class="good">${ok||q.help?'You reached the end.':'You reached the end, with a mistake on the way.'}</span> ${done?'':stepI===1?'Play it again. This time only the notes that stay are outlined.':stepI===2?q.help?'Now play it with nothing outlined.':'Try the same one again.':'Now from the next starting position.'}`;if(!ok&&!q.help&&!done&&!stepI)$('#say').innerHTML+=' The last one will come back another day.';setTimeout(()=>{if(tk!==token||over)return;done?stop():begin()},1300);return}
    av();if(timeUp())return stop();setTimeout(()=>{if(tk===token&&!over)begin()},450)},
   slip(i,why,m){if(tk!==token)return;const t=F.target(),x=ch[i],nm=noteNames(x,t).join(' ');F.show(2);$('#say').innerHTML=(why==='note'?`That was ${m==null?'':loud(m,q.k)}. ${x.name} is <b>${nm}</b>.`:i?`Those are the notes of ${x.name}, but there is a closer place for them. Play <b>${nm}</b>, as the outlined keys show.`:`Those are the right notes in another order. Begin with the ${ROOT[q.pos]}: <b>${nm}</b>.`)+(h==='B'?` Left hand: ${x.nm[0]}.`:'')},
   wait(x){$('#say').innerHTML=`Your right hand is correct. Add the low ${x.nm[0]} with your left hand.`}});
  box();help();$('#say').innerHTML=first();
  on('sk',()=>{slips++;F.show(2);const t=F.target();play(t.map((m,j)=>({m,t:j*.3,d:1.6,v:.6})),84);$('#say').innerHTML=`${ch[F.i].name} is <b>${noteNames(ch[F.i],t).join(' ')}</b>. Play it, and carry on.`});
  on('rn',begin);on('nx1',()=>{stepI=0;tries=0;if(++pos>2)return stop();begin()});on('fi',()=>{if(log.length)return stop();over=true;cleanup();onLeave=null;look(s,k,h,c)});av()};
 const av=()=>{const e=$('#av');if(!e)return;const a=log.slice(-12);e.textContent=a.length?`${(sum(a.map(x=>x.sc))/a.length).toFixed(1)} seconds a change`:''};
 tick=setInterval(()=>{const e=$('#tm');if(!e||!t0||tk!==token)return;const L=Math.max(0,o.min*60-(performance.now()-t0)/1000);e.textContent=L?clock(Math.ceil(L)):'Finish this round';$('#tb').style.width=100*L/(o.min*60)+'%'},250);
 begin();const kw=$('#kw');if(kw.scrollWidth>kw.clientWidth){const t=F.target();kw.scrollLeft=Math.max(0,(KE[h==='B'?t[0]-12:t[0]].offsetLeft+KE[t[2]].offsetLeft)/2-kw.clientWidth/2)}}
const loud=(m,k)=>{const T0=T;T=home(k);const n=nn(m);T=T0;return n};
/* Only the progressions of this page and of the songs are kept in the record. */
const tracked=s=>!!info(s)||SONGS.some(x=>loopOf(x.l)===s);

/* ---- how it went ---- */
const pairName=x=>`${x.a.name} to ${x.b.name}`;
function result(s,k,h,mode,c,log,rounds,secs){const learn=mode==='learn',L=log.filter(x=>x.sc<30),avg=L.length?sum(L.map(x=>x.sc))/L.length:0,ok=rounds.filter(r=>r.ok).length,by=new Map;L.forEach(x=>{const key=pairName(x),y=by.get(key)||{x,t:[],bad:0};y.t.push(x.sc);if(!x.ok)y.bad++;by.set(key,y)});
 const slow=[...by.values()].map(y=>({...y,m:sum(y.t)/y.t.length+(y.bad?1.5*y.bad/y.t.length:0),r:sum(y.t)/y.t.length})).sort((a,b)=>b.m-a.m)[0],p=P();let best=null;
 if(!learn&&secs>=opt().min*55){const key=[s,h,opt().min,chain(s)?'one':opt().order,chain(s)||opt().order!=='one'?'':k].join('.'),old=(p.chgB??={})[key]||0,now=log.filter(x=>x.ok).length;best=[old,now];if(now>old)p.chgB[key]=now;save()}
 near.clear();paint();const d=slow&&diff(...(()=>{const a=plan([slow.x.a,slow.x.b],0,h);return[a[0],a[1],slow.x.a,slow.x.b,h]})());
 const shuttle=slow&&pairOf(slow.x);
 V.innerHTML=`<p class="eyebrow teal">Chord changes</p><h1>${learn?(ok?'You have played it with no keys shown.':'You have played it through with help.'):`${log.length} ${log.length===1?'change':'changes'} in ${clock(secs)}`}</h1><p>${learn?`${new Set(rounds.filter(r=>r.ok).map(r=>r.pos)).size} of 3 starting positions were clean with no keys shown.${ever(s,k,h)?' Now try it against the clock.':' Come back to the others, because a position becomes easy only when you have found it yourself.'}`:`On average, a change took you ${avg.toFixed(1)} seconds. ${avg<=FAST?'That is quick enough for a song at 120 beats a minute, if each chord lasts four beats.':`Aim for ${FAST} seconds. At 80 beats a minute, a chord of four beats lasts three seconds.`} ${ok} of ${rounds.length} rounds were clean.`}</p>
 ${best?`<p>${!best[0]?`You played ${best[1]} changes correctly at the first try. That is your first score for these settings.`:best[1]>best[0]?`<span class="good">That is your best so far.</span> You played ${best[1]} changes correctly at the first try, and your best before was ${best[0]}.`:`You played ${best[1]} changes correctly at the first try. Your best is ${best[0]}.`}</p>`:''}
 ${slow&&L.length>2?`<section class="sblk now" style="padding:14px 18px"><h2>The change to work on: ${pairName(slow.x)}</h2><p>It took about ${slow.r.toFixed(1)} seconds${slow.bad?', and you made a mistake in it '+(slow.bad===1?'once':slow.bad+' times'):''}. ${shareText(slow.x.a,slow.x.b,d)} ${moveText(d)} Play only these two chords, backwards and forwards, and then go back to the whole progression.</p>${shuttle?'<button class="go" id="sh">Practise this change</button>':''}</section>`:''}
 <div class="row"><button class="${slow&&L.length>2?'':'go'}" id="ag">${learn?'Play it against the clock':'Do that again'}</button><button id="bt">Play it with the beat</button><button id="lk">Change the settings</button><button id="fi">${flow?.length?'Next: '+flowName(flow[0]):'Finish'}</button></div><p class="mut">A change is timed from the moment one chord is complete to the moment the next one is. The jump to a new starting position is not counted.</p>`;
 on('sh',()=>look2(shuttle,h,c));on('ag',()=>drill(s,k,h,'clock',c));on('bt',()=>beat(s,k,h,c));on('lk',()=>look(s,k,h,c));on('fi',()=>leave(c,true));$('#main').scrollTop=0}
/* Two chords as a drill of their own, in a key that holds both. */
function pairOf(x){if(x.a.n){const t=y=>y==='3 major'?'13':y==='1 minor'?'m1':y;const a=t(x.a.n),b=t(x.b.n);return{s:[a,b,a,b,a].join('-'),k:x.k}}return x.a.q==='M'?{s:'1-4-1-4-1',k:x.a.r}:{s:'6-2-6-2-6',k:mod(x.a.r+3,12)}}
const look2=(y,h,c)=>{(P().wx??={})[exId(y.s,h)]=1;drill(y.s,y.k,h,'learn',c)};

/* ---- with the beat ---- */
/* Each chord must be down, in its position, when its beat arrives. A note that stays may be held, so the app watches which keys are down and not only which are struck. */
const LATE=.2;
function judgeBeat(p0,log,t0,len,ch,h){const roots=h==='B'?ch.map(x=>x.r):null;let p=p0,was=null;const win=Math.min(.45*len,.9),out=[];let sh=null;const has=(H,v,i)=>v.every(m=>H.includes(m))&&(!roots||H.some(m=>m<v[0]&&pc(m)===roots[i]));
 p.forEach((v,i)=>{const s=t0+i*len,a=s-win,b=s+len-win;let r={w:'miss'};v=p[i];for(let j=0;j<log.length;j++){const[t,H]=log[j],e=log[j+1]?.[0]??1e9;if(e<=a||t>=b||H.length<3)continue;const pcs=v.map(pc);let hit=null;if(sh!=null){if(has(H,v.map(m=>m+sh),i))hit=sh}else for(const o of[0,-12,12,-24,24])if(has(H,v.map(m=>m+o),i)){hit=o;break}
   /* Another position counts too when it is just as close. */if(hit==null&&was){const u=H.filter(m=>pcs.includes(pc(m))&&(!roots||m!==Math.min(...H)));if(u.length===3&&new Set(u.map(pc)).size===3&&u[2]-u[0]<12&&dist(was,u)<=dist(was,v.map(m=>m+sh))&&has(H,u,i)){const w=u.map(m=>m-sh);p=[...p.slice(0,i),w,...route(w,ch.slice(i+1),null)];v=w;hit=sh}}
   if(hit!=null){sh=hit;was=v.map(m=>m+sh);const d=t-s;r={w:d>LATE?'late':d<-Math.max(LATE,.3*len)?'early':'ok',d};break}if(r.w==='miss'&&pcs.every(x=>H.some(m=>pc(m)===x)))r={w:'pos',d:t-s}}out.push(r)});return out}
function beat(s,k,h,c){hush();focusOn(true,'Chord changes');quiz=true;T=home(chain(s)?0:k);relabel();near.clear();onNote=null;const sg=c.song&&SONGS.find(x=>x.id===c.song),tk=token,bk=(c.song||s)+'.'+h,B=P().chgT??={},base=sg?Math.max(40,Math.round(sg.bpm*.6/4)*4):60,st={bpm:B[bk]?.[0]||base,nb:B[bk]?.[1]||(sg?.bp&&sg.bp<5?sg.bp:4)};let pos=0,run=false,wins=0,fails=0,tried=false;const ch=chordsOf(s,k);
 V.innerHTML=`<p class="eyebrow teal">With the beat${sg?' · '+esc(sg.t):''}</p><h1 class="chgh">${chain(s)?info(s).t:keyName(s,k)}, ${HAND[h]}</h1>${seg('pos',0,[0,1,2].map(i=>[i,posS(i)]))}<div class="chgb" style="--c:${cols(ch)}" id="bx">${ch.map((x,i)=>`<div data-b="${i}"><b>${x.name.replace(/ .*/,'')}<i>${{M:'',m:' minor',d:' dim.'}[x.q]}</i></b><small>${x.n?'chord '+x.n:''}</small></div>`).join('')}</div><div class="bt chgd" id="bd"></div><div id="say" role="status"></div><div class="transport"><button class="go" id="st">Start</button><span class="tempo"><button id="b1" aria-label="Slower">−</button><b id="bp"></b><button id="b2" aria-label="Faster">+</button></span><select id="nb" aria-label="Beats for each chord">${[4,3,2].map(x=>`<option value="${x}" ${x===st.nb?'selected':''}>${x} beats a chord</option>`).join('')}</select>${sg?'<button id="al">With the recording</button>':''}<button id="fi">Finish</button></div>`;
 const bx=i=>V.querySelectorAll('[data-b]').forEach((b,j)=>{b.className=j===i?'cur':j===i+1?'nxt':''}),dots=i=>{$('#bd').innerHTML=[...Array(st.nb)].map((_,j)=>`<i class="${j<=i?'y':''}"></i>`).join('')},shw=()=>{$('#bp').innerHTML=st.bpm+'<small>beats a minute</small>';B[bk]=[st.bpm,st.nb];save()},route1=()=>plan(ch,pos,h),intro=()=>{const p=route1();near.clear();p[0].forEach(m=>near.add(m));if(h==='B')near.add(lows(ch,p)[0]);paint();bx(0);dots(-1);$('#say').innerHTML=`Put your hand on <b>${noteNames(ch[0],p[0]).join(' ')}</b>, with the ${ROOT[pos]}.${h==='B'?` Your left hand plays a low ${ch[0].nm[0]}.`:h==='R'?' The app plays the low notes.':''} Decide on the next chord while you hold this one.`};
 const stop=()=>{run=false;hush();setKeys(null);$('#st').textContent='Start'};
 const start=async()=>{if(run){stop();return intro()}if(micOnly()){$('#say').innerHTML='The microphone cannot hear you while the clicks are sounding, so this round is not marked. Use it to practise keeping time.'}run=true;near.clear();paint();$('#st').textContent='Stop';if(!micOnly())$('#say').textContent='Wait for the count. Then play one chord on the first beat of each box, and hold it.';audio();const p=route1(),lw=lows(ch,p),nb=st.nb,q=60/st.bpm,log=[[0,[]]],N=ch.length;
  setKeys(ms=>log.push([ac.currentTime-(ac.outputLatency||ac.baseLatency||0),ms]));
  if(!await play([...Array(nb)].map((_,i)=>({k:i?1:2,t:i,d:1})),st.bpm,{keep:1,beat:i=>dots(i)})||!run||tk!==token)return;const t0=nextAt;
  const ev=ch.flatMap((x,i)=>[...[...Array(nb)].map((_,j)=>({k:j?1:2,t:i*nb+j,d:1})),...(h==='R'&&!micOnly()?[{m:lw[i],t:i*nb,d:nb*.96,v:.5,h:'L'}]:[])]);
  if(!await play(ev,st.bpm,{keep:1,beat:i=>{if(i<N*nb){bx(Math.floor(i/nb));dots(i%nb)}}}))return;await sleep(350);if(!run||tk!==token)return;stop();if(micOnly())return;
  if(!log.some(x=>x[1].length)){$('#say').textContent='No notes were heard. Connect your piano by cable, or play on the keys below.';return}
  const r=judgeBeat(p,log,t0,nb*q,ch,h),good=r.filter(x=>x.w==='ok').length,i0=r.findIndex(x=>x.w!=='ok'),x0=r[i0],at=st.bpm,ok=good>=N-(N>5?1:0)&&!r.some(x=>x.w==='miss');tried=true;if(ok&&tracked(s)){const x=rid(s,k,h,pos);(P().chg[x]||(P().chg[x]=[0,0,0,0,0]))[5]=today();P().chg[x][1]=today()}
  if(ok){fails=0;if(++wins>=2){wins=0;st.bpm=Math.min(160,st.bpm+6)}}else{wins=0;if(++fails>=2){fails=0;st.bpm=Math.max(36,st.bpm-8)}}shw();
  V.querySelectorAll('[data-b]').forEach((b,j)=>b.className=r[j].w==='ok'?'yes':'no');
  const why=!x0?'':`${x0.w==='pos'?`You played ${ch[i0].name} in another position`:`${i0?`The change from ${ch[i0-1].name} to ${ch[i0].name}`:'The first chord'} ${({late:'was late',early:'came early',miss:'was not complete'})[x0.w]}`}. ${x0.w==='late'&&i0?'Look at that box sooner, and choose the notes that stay before the beat arrives.':x0.w==='miss'&&i0?moveText(diff(p[i0-1],p[i0],ch[i0-1],ch[i0],h)):x0.w==='pos'?`Play ${noteNames(ch[i0],p[i0]).join(' ')}.`:''}`;
  $('#say').innerHTML=(ok?`<span class="good">${good} of ${N} chords arrived on the beat.</span> `:`<b>${good} of ${N} chords arrived on the beat.</b> `)+why+(st.bpm>at?' The clicks are now a little faster.':st.bpm<at?' The clicks are now a little slower.':ok?' Try the next starting position, or play it once more to speed it up.':'')};
 on('st',start);on('b1',()=>{stop();st.bpm=Math.max(36,st.bpm-4);shw();intro()});on('b2',()=>{stop();st.bpm=Math.min(160,st.bpm+4);shw();intro()});$('#nb').onchange=e=>{stop();st.nb=+e.target.value;shw();intro()};on('al',()=>{stop();go('along',sg.id)});
 V.querySelectorAll('[data-sg]').forEach(b=>b.onclick=()=>{stop();pos=+b.dataset.v;V.querySelectorAll('[data-sg]').forEach(y=>{y.classList.toggle('sel',y===b);y.setAttribute('aria-pressed',y===b)});intro()});
 on('fi',()=>{stop();leave(c,tried)});shw();intro()}

/* ---- the page of all the chord changes ---- */
function board(){const nx=choose(),p=P(),card=x=>{const R=['R','L'].reduce((a,h)=>a+(chain(x.id)?[0]:RING).filter(k=>ever(x.id,k,h)).length,0),n=chain(x.id)?2:24;return`<button class="tile" data-pg="${x.id}"><span><b>${x.t}</b><small>${x.x}</small><small class="cpn">${R?`${R} of ${n} ${chain(x.id)?'hands':'keys and hands'} played cleanly`:'Not played yet'}</small></span></button>`},sec=g=>`<div class="tiles">${PROGS.filter(x=>x.g===g).map(card).join('')}</div>`;T=60;
 const shape=(t,a,x)=>`<li><b>${t}</b> ${a}. ${x}</li>`,songs=[...SONGS].sort((a,b)=>a.s-b.s);
 V.innerHTML=`<h1>Chord changes</h1><p class="lead">Go from chord to chord by the shortest way, with each hand, from every position and in every key. There is a clock, and a beat to play with.</p>
 <p><b>Why you practise them.</b> In a song, you almost always come to a chord from another chord, and some of the next one is often already under your fingers. When you know what stays, you only have to find what moves.</p>${COURSE.map.line('chg','1-4-5-1')}
 ${ready()?'':'<p class="sblk" style="padding:14px 18px">The course explains this in stage 3, in “Move your hand less” and the lessons after it. You can begin here now with 1 4 5 1, because the app shows you every note.</p>'}
 <section class="sblk now"><header><div><h2>Your next one: ${chain(nx.s)?info(nx.s).t:`${info(nx.s).t} in ${keyName(nx.s,nx.k)}`}, ${HAND[nx.h]}</h2><p>The app brings back what is due, and adds something new when the earlier ones are settled.</p></div><button class="go" id="cn">Practise it</button></header></section>
 <h2>The shortcut: three kinds of change</h2><p>Count from one root to the other by the shorter way, up or down. The distance tells you how many notes change. This works in every key, when both chords use only the notes of the key.</p><div class="scroll"><table class="chgk"><tr><th>Roots</th><th>Shared notes</th><th>What you do</th><th>For example</th></tr><tr><th>A third apart</th><td>Two</td><td>Change one note</td><td>1 to the 6 below it, 4 to the 2 below it</td></tr><tr><th>A fourth or a fifth apart</th><td>One</td><td>Keep one note and change two</td><td>1 to 4, 1 to 5, 2 to 5</td></tr><tr><th>Next to each other</th><td>None</td><td>Change all three notes</td><td>4 to 5, 5 to 6</td></tr></table></div>${sec('move')}
 <h2>Progressions in major keys</h2>${sec('maj')}<h2>Progressions in minor keys</h2><p>The numbers are still those of the major partner, so the minor home is chord 6.</p>${sec('min')}
 <h2>Families of chords that share a shape</h2><p>Nine of the twelve major chords fall into three families, and each family is chords 1, 4 and 5 of one key. Play 1 4 5 1 in those three keys, and you have practised nine major chords with only three shapes.</p><ul class="todo">${shape('All white keys:','C, F and G','They are chords 1, 4 and 5 of C major.')}${shape('A black key in the middle:','A, D and E','They are chords 1, 4 and 5 of A major.')}${shape('A white key in the middle:','A♭, D♭ and E♭','They are chords 1, 4 and 5 of A♭ major.')}${shape('On their own:','B♭, B and F♯','Each has its own shape.')}</ul><div class="row">${[0,9,8].map(k=>`<button data-fm="1-4-5-1.${k}">1 4 5 1 in ${MAJ[k]}</button>`).join('')}</div>
 <p>The minor chords do the same, as chords 6, 2 and 3 of a major key. A, D and E minor are all white keys. C, F and G minor have a black key in the middle. C♯, F♯ and G♯ minor have a white key in the middle. B♭, B and E♭ minor each have their own shape.</p><div class="row">${[0,3,4].map(k=>`<button data-fm="6-2-3-6.${k}">6 2 3 6 in ${MIN[k]} minor</button>`).join('')}</div>
 <h2>All twelve in a row</h2>${sec('all')}
 <h2>From your songs</h2><p>The chords of a song, in the key of the recording. Learn the changes here, and then play along.</p><div class="chips">${songs.map(s=>`<button data-sn="${s.id}">${esc(s.t)}</button>`).join('')}</div>`;
 const op=(s,k,h)=>{flow=null;go('change',s,k,h)};on('cn',()=>op(nx.s,nx.k,nx.h));V.querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{const s=b.dataset.pg,l=Object.keys(p.chg).filter(x=>x.startsWith(s+'.')).sort((a,b)=>p.chg[b][1]-p.chg[a][1])[0]?.split('.');op(s,l?+l[1]:0,l?l[2]:'R')});V.querySelectorAll('[data-fm]').forEach(b=>b.onclick=()=>{const[s,k]=b.dataset.fm.split('.');op(s,+k,'R')});V.querySelectorAll('[data-sn]').forEach(b=>b.onclick=()=>{flow=null;go('changesong',b.dataset.sn)})}
/* ---- ways in ---- */
const one=(s,k,h,unit)=>look(s,+k||0,h||'R',{unit:!!unit});
const day=()=>{const x=choose();look(x.s,x.k,x.h,{day:1})};
const song=id=>{const s=SONGS.find(x=>x.id===id);s?look(loopOf(s.l),songKey(s),'B',{song:id}):go('changes')};
const title=(s,k,h)=>`${info(s)?.t||s.split('-').join(' ')}${chain(s)?'':' in '+keyName(s,k)}, ${HAND[h]}`;
return{board,one,day,song,ever,ready,title,PROGS,chordsOf,plan,diff,moveText,judgeBeat,loopOf,choose,tri3,rec,route,example,keyName,needs,invOf,lows,keysFrom}})();
