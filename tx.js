/* Transcribe a recording inside Play by ear.
   Chords, key, beat and bars come from the sound itself (chords.js: chromagram, beat tracking, smoothed chord choice).
   The voice and the bass are taken out of the recording first (split.js) and followed one note at a time (track.js): that gives the tune and the bass line.
   A piano on its own can be given to Transkun instead (transkun.js, MIT); the user chooses.
   Every other note comes from Spotify's Basic Pitch model (Apache 2.0, bp/bp.js).
   The score is drawn by OpenSheetMusicDisplay (BSD, bp/osmd.js) from MusicXML written here. */
(function(){
const NAME=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'],SHARP=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const SHARPKEYS=[7,2,9,4,11,6];// G D A E B F♯ major are written with sharps
const FIFTHS={0:0,7:1,2:2,9:3,4:4,11:5,6:6,5:-1,10:-2,3:-3,8:-4,1:-5};
let bpModel=null,bpLoad=null,osmdLoad=null;
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error(src+' could not be loaded.'));document.head.appendChild(s)});
function loadBP(){if(window.BP)return Promise.resolve();return bpLoad||(bpLoad=loadScript('bp/bp.js'))}
function loadOSMD(){if(window.opensheetmusicdisplay)return Promise.resolve();return osmdLoad||(osmdLoad=loadScript('bp/osmd.js'))}
async function toMono22k(buf){const n=Math.ceil(buf.duration*22050);try{const oc=new OfflineAudioContext(1,n,22050);const src=oc.createBufferSource();src.buffer=buf;src.connect(oc.destination);src.start();return (await oc.startRendering()).getChannelData(0)}catch(e){const ch=buf.numberOfChannels,L=buf.length,mono=new Float32Array(L);for(let c=0;c<ch;c++){const d=buf.getChannelData(c);for(let i=0;i<L;i++)mono[i]+=d[i]/ch}const r=buf.sampleRate/22050,out=new Float32Array(n);for(let i=0;i<n;i++){const x=i*r,j=Math.floor(x),f=x-j;out[i]=(mono[j]||0)*(1-f)+(mono[j+1]||0)*f}return out}}
/* Every note of the recording, with its part and its hand. Falls back to one look at the whole sound when this device cannot separate the parts. */
const ENG={bp:{n:'Basic Pitch',w:'Songs with a singer, a band or other instruments.'},tk:{n:'Transkun',w:'Piano on its own. It hears far more of the notes of a piano, and nothing else.'}};
let engine='bp';try{if(localStorage.getItem('pbe-engine')==='tk')engine='tk'}catch(e){}
const setEngine=e=>{engine=e;try{localStorage.setItem('pbe-engine',e)}catch(x){}};
let tkNet=null;
async function hearPiano(buf,{prog,alive}){const tf=BP.tf;await tf.ready();if(tf.getBackend()==='cpu')return null;tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD',2e8);// give memory back to the tablet instead of keeping it for later
 if(!tkNet){const H=await (await fetch('bp/transkun.json')).json(),w=await (await SPLIT.fetchKept('bp/transkun.bin?v=1')).arrayBuffer();tkNet=TRANSKUN.make(tf,H,w)}
 const N=await tkNet.run((a,b)=>SPLIT.piece(buf,a,b),Math.ceil(buf.duration*44100),{progress:prog,alive});return N&&TRACK.pianoParts(N)}
/* Gives {notes, eng}: eng is the engine that did the work, which is Basic Pitch when this device is too slow for Transkun. */
async function hear(buf,data,{eng=engine,prog=()=>{},say=()=>{},alive=()=>true}={}){await loadBP();
 if(eng==='tk'){let N=null;say('piano');try{N=await hearPiano(buf,{prog,alive})}catch(e){console.error(e)}if(!alive())return null;if(N)return {notes:N,eng:'tk'}}
 const r=await hearSong(buf,data,{prog,say,alive});return r&&{...r,eng:'bp'}}
/* The beats and the bar lines (beat.js). null when this device cannot run the network: then chords.js finds the beat by itself. */
let beatNet=null;
async function hearBeat(data,{prog=()=>{},alive=()=>true}={}){try{await loadBP();const tf=BP.tf;await tf.ready();if(tf.getBackend()==='cpu')return null;tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD',2e8);
  if(!beatNet){const H=await (await fetch('bp/beat.json')).json(),w=await (await SPLIT.fetchKept('bp/beat.bin?v=1')).arrayBuffer();beatNet=BEAT.make(tf,H,w)}return await beatNet.run(data,{progress:prog,alive})}catch(e){console.error(e);return null}}
/* The tune of a passage without a singer (melody.js). */
let tuneNet=null;
async function hearTune(x,all,o){try{const tf=BP.tf;if(!tuneNet){const H=await (await fetch('bp/melody.json')).json(),w=await (await SPLIT.fetchKept('bp/melody.bin?v=1')).arrayBuffer();tuneNet=MELODY.make(tf,H,w)}return await tuneNet.notes(x,all,o)}catch(e){console.error(e);return null}}
async function hearSong(buf,data,{prog,say,alive}){let P=null;
 try{say('split');P=await SPLIT.run(buf,{progress:p=>prog(p*.6),alive})}catch(e){console.error(e)}
 if(!alive())return null;
 if(!P){say('notes');return {notes:TRACK.pianoParts(await detectNotes(data,prog))}}
 say('notes');await new Promise(r=>setTimeout(r,30));const r=await TRACK.parts(P,x=>detectNotes(x,p=>prog(.6+p*.25)),(x,all)=>hearTune(x,all,{prog:p=>prog(.85+p*.15),alive}));if(!alive())return null;const harm=new Float32Array(P.rest.length);for(let i=0;i<harm.length;i++)harm[i]=P.rest[i]+P.bass[i];return {notes:r.notes,harm}}
const hand=n=>n.h||(n.m<60?'L':'R'),hasParts=a=>a.notes.some(n=>n.p==='t'||n.p==='b');
/* What the score, the falling notes and the downloads show: the piano part (part.js), or every note that was heard. */
let every=false,openScore=false,hearHand='B';const shown=a=>every?a.notes:a.part;
async function detectNotes(data,prog){await loadBP();const {BasicPitch,outputToNotesPoly,addPitchBendsToNoteEvents,noteFramesToTime}=BP;if(!bpModel)bpModel=new BasicPitch('bp/model.json');const fr=[],on=[],ct=[];
 await bpModel.evaluateModel(data,(f,o,c)=>{fr.push(...f);on.push(...o);ct.push(...c)},p=>prog(p));
 const notes=noteFramesToTime(addPitchBendsToNoteEvents(ct,outputToNotesPoly(fr,on,.5,.3,11,true,null,null,true)));
 return clean(notes.map(n=>({m:n.pitchMidi,t:n.startTimeSeconds,d:n.durationSeconds,a:n.amplitude})).filter(n=>n.m>=24&&n.m<=96&&n.d>.04).sort((a,b)=>a.t-b.t))}
function clean(notes){return notes.filter(n=>!notes.some(o=>o!==n&&Math.abs(o.t-n.t)<.04&&[12,19,24,28].includes(n.m-o.m)&&o.a>1.15*n.a))}
const pcOf=m=>((m%12)+12)%12;const amax=(arr,f)=>arr.reduce((s,x)=>Math.max(s,f(x)),-Infinity),amin=(arr,f)=>arr.reduce((s,x)=>Math.min(s,f(x)),Infinity);
/* ---------- the beat grid: real beat times, with fractional beats either side ---------- */
function grid(times){const n=times.length,per=n>1?(times[n-1]-times[0])/(n-1):.5;
 const bOf=t=>{if(t<times[0])return (t-times[0])/per;if(t>=times[n-1])return n-1+(t-times[n-1])/per;let lo=0,hi=n-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(times[mid]<=t)lo=mid;else hi=mid}return lo+(t-times[lo])/(times[hi]-times[lo])};
 const tOf=b=>{if(b<0)return times[0]+b*per;if(b>=n-1)return times[n-1]+(b-(n-1))*per;const i=Math.floor(b),f=b-i;return times[i]+f*(times[i+1]-times[i])};return {bOf,tOf,per}}
/* ---------- names and spelling ---------- */
const sharpKey=key=>SHARPKEYS.includes(key.home);
const LETTERS=['C','D','E','F','G','A','B'],NATPC=[0,2,4,5,7,9,11],SCALE=[0,2,4,5,7,9,11];
/* Spelling by the key, as a musician would write it. F flat, C flat, E sharp, B sharp and double signs appear only where the key itself has that note, or where the major chord on 5 of a minor key needs it (E sharp in a C sharp major chord in F sharp minor). Anything else is written as the plain key. */
const accOf=(pc,li)=>(pc-NATPC[li]+18)%12-6,odd=(letter,alter)=>Math.abs(alter)>1||['F-1','C-1','E1','B1'].includes(letter+alter);
function spellPc(pc,key,chord){const h=key.home,iv=(pc-h+12)%12,hl=LETTERS.indexOf((sharpKey(key)?SHARP:NAME)[h][0]);
 const plain=()=>{const li=NATPC.indexOf(pc);if(li>=0)return {letter:LETTERS[li],alter:0};const n=(sharpKey(key)?SHARP:NAME)[pc];return {letter:n[0],alter:n[1]==='♯'?1:-1}};
 // a note of the chord that is sounding takes its letter from the chord: E major is E, G sharp, B in every key
 if(chord&&pc===chord.r){const r=spellPc(pc,key);return odd(r.letter,r.alter)?plain():r}
 if(chord){const gap=(pc-chord.r+12)%12,st=gap===(chord.minor?3:4)?2:gap===7?4:0;if(st){const r=spellPc(chord.r,key,chord),li=(LETTERS.indexOf(r.letter)+st)%7,alter=accOf(pc,li),five=key.minor&&!chord.minor&&(chord.r-h+12)%12===4||(k=>odd(k.letter,k.alter))(spellPc(pc,key));if(!odd(LETTERS[li],alter)||five&&alter===1)return {letter:LETTERS[li],alter}}}
 let deg=SCALE.indexOf(iv);const inKey=deg>=0;if(!inKey)deg={1:1,3:2,6:3,8:key.minor?4:5,10:6}[iv];const li=(hl+deg)%7,letter=LETTERS[li],alter=accOf(pc,li);return !inKey&&odd(letter,alter)?plain():{letter,alter}}
const ACCS={'-2':'𝄫','-1':'♭','0':'','1':'♯','2':'𝄪'},ACCW={'-2':' double flat','-1':' flat','0':'','1':' sharp','2':' double sharp'};
function pcName(pc,key,chord){const s=spellPc(pc,key,chord);return s.letter+ACCS[s.alter]}
function wordName(pc,key){const s=spellPc(pc,key);return s.letter+ACCW[s.alter]}
function chordName(c,key){return pcName(c.r,key,c)+(c.minor?' minor':'')}
function chordShort(c,key){return pcName(c.r,key,c)+(c.minor?'m':'')}
function degreeOf(c,key){const iv=(c.r-key.home+12)%12,M={0:1,2:2,4:3,5:4,7:5,9:6};if(!c.minor&&iv===4)return 13;if(c.minor&&[2,4,9].includes(iv))return M[iv];if(!c.minor&&[0,5,7].includes(iv))return M[iv];return null}
function nearestDegree(c,key,prev){const iv=(c.r-key.home+12)%12,byRoot={0:1,2:2,4:c.minor?3:13,5:4,7:5,9:6};if(byRoot[iv]!=null)return byRoot[iv];if(iv===11)return 5;if(iv===10)return 5;if(iv===8)return 4;const tones=[c.r,(c.r+(c.minor?3:4))%12,(c.r+7)%12];let best=null;for(const d of [1,2,3,13,4,5,6]){const dv={1:0,2:2,3:4,13:4,4:5,5:7,6:9}[d],mn=[2,3,6].includes(d),r=(key.home+dv)%12,tt=[r,(r+(mn?3:4))%12,(r+7)%12];let s=tt.filter(x=>tones.includes(x)).length+(d===prev?.1:0);if(!best||s>best.s)best={d,s}}return best.d}
function degLabel(d){return d===13?'3 major':String(d)}
const degOrNear=(boxes,key)=>boxes.map((x,i,arr)=>{const d=degreeOf(x,key);return d!==null?d:nearestDegree(x,key,i?degreeOf(arr[i-1],key):1)});
const LAB='ABCDEFGHJKLMNPQRSTUVWXYZ';
/* ---------- analysis ---------- */
function analyse(audio,len,notes,opt={}){const ch=CH.analyse(opt.harm||audio,{...opt,seq:opt.seq&&opt.grid&&opt.seq.length===opt.grid.times.length?opt.seq.map(c=>({r:c%12,minor:c>11})):null});const key=ch.key,G=grid(ch.times),meter=ch.meter;const unit=meter===4&&ch.bars.some(x=>x.beats===2)?2:meter;const st=CH.structure(ch.bars,unit,meter);
 // a phrase that sits on one chord is a vamp, not a progression: list it after the real ones
 const distinct=g=>new Set(g.boxes.map(x=>x.r+(x.minor?'m':''))).size;st.progressions.sort((x,y)=>((distinct(y)>1)-(distinct(x)>1))||y.count-x.count||x.where[0]-y.where[0]);
 const a={audio,len,notes,key,bpm:Math.round(ch.bpm),beat:ch.beat,times:ch.times,down:ch.down,bars:ch.bars,unit,st,G,pi:0,rot:0,meter,harm:opt.harm,grid:opt.grid?{times:ch.times,meter,downs:ch.downs}:null,seq:ch.seq.map(c=>c.r+(c.minor?12:0))};a.part=HANDPART.make(a);
 a.shape=st.phrases.map(p=>{const gi=st.progressions.findIndex(g=>g.key===p.key);return LAB[gi]||'?'});
 pickLoop(a,0,0);return a}
function pickLoop(a,pi,rot){a.pi=pi;a.rot=rot;const g=a.st.progressions[pi];if(!g){a.loop=null;a.mel=[];return}const L=g.boxes.length;const boxes=g.boxes.map((_,i)=>g.boxes[(i+rot)%L]);
 // the loudest time the phrase comes round, for the tune on top
 const tp=a.notes.some(n=>n.p==='t'),hiN=tp?a.notes.filter(n=>n.p==='t'):a.notes.filter(n=>n.m>=60);const occ=g.where.map(ph=>{const start=a.st.phrases[ph].start+rot,bx=a.st.boxes[start],b0=bx?a.G.bOf(bx.t):0,b1=b0+L*a.unit,t0=a.G.tOf(b0),t1=a.G.tOf(b1);return {b0,b1,t0,t1,en:hiN.filter(n=>n.t>=t0&&n.t<t1).reduce((s,n)=>s+n.a*n.d,0)}}).sort((x,y)=>y.en-x.en)[0];
 const own=(a.part||[]).filter(n=>n.p==='t'),mel=[];if(occ&&own.length)own.forEach(n=>{const q=n.b-occ.b0;if(q>=0&&q<L*a.unit)mel.push([n.m<60?n.m+12*Math.ceil((60-n.m)/12):n.m,q])});else if(occ){const hi=hiN.filter(n=>n.t>=occ.t0-.1&&n.t<occ.t1),aMax=Math.max(.001,amax(hi,n=>n.a));
  hi.filter(n=>tp||n.a>.3*aMax).forEach(n=>{const q=Math.round((a.G.bOf(n.t)-occ.b0)*2)/2;if(q<0||q>=L*a.unit)return;const other=hi.find(o=>o!==n&&o.t<n.t+n.d*.5&&o.t+o.d>n.t+.02&&o.m>n.m&&o.a>.7*n.a);if(other)return;const last=mel[mel.length-1];if(last&&last[1]===q){if(n.a>last[2]){last[0]=n.m;last[2]=n.a;last[3]=n.t+n.d}return}if(last&&last[0]===n.m&&q-last[1]<=1&&last[3]>n.t-.12*a.beat){last[3]=Math.max(last[3],n.t+n.d);return}mel.push([n.m,q,n.a,n.t+n.d])})}
 a.loop={boxes,deg:degOrNear(boxes,a.key),count:g.count,occ};a.mel=mel.map(([m,q])=>[m,q])}
/* ---------- MusicXML ---------- */
const PIECES=[[16,'whole',0],[12,'half',1],[8,'half',0],[6,'quarter',1],[4,'quarter',0],[3,'eighth',1],[2,'eighth',0],[1,'16th',0]];
function pieces(n){const out=[];while(n>0){const p=PIECES.find(([v])=>v<=n);out.push(p);n-=p[0]}return out}
function spell(m,key,chord){const s=spellPc(pcOf(m),key,chord);const nat=m-s.alter;const oct=Math.floor(nat/12)-1;return {step:s.letter,alter:s.alter,oct}}
function musicXML(a,title){const key=a.key,div=4,fifths=FIFTHS[key.home]??0;const xmlEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const firstBeat=a.bars.length?a.bars[0].beat:0,M=a.meter||4,last=Math.ceil((a.G.bOf(a.len)-firstBeat)*div);
 // where each bar begins: most are as long as the time signature says, and a song may have one that is not
 const edges=a.bars.filter(x=>x.at!=null?x.at===0:true).map(x=>(x.beat-firstBeat)*div).filter((x,i,A)=>a.bars[0].at!=null||x%(M*div)===0);if(!edges.length)edges.push(0);while(edges[edges.length-1]+M*div<last)edges.push(edges[edges.length-1]+M*div);const nBars=edges.length;
 /* Starts go to the nearest half beat unless they are clearly a quarter of a beat away, as people write a tune down. */
 const snap=x=>{const h=Math.round(x*2)/2;return Math.round((Math.abs(x-h)<.18?h:x)*div)};
 const q=n=>{if(n.b!=null)return {s:Math.round((n.b-firstBeat)*div),d:Math.max(1,Math.round(n.l*div)),m:n.m};const b0=a.G.bOf(n.t),b1=a.G.bOf(n.t+n.d);return {s:snap(b0-firstBeat),d:Math.max(1,Math.round((b1-b0)*div)),m:n.m}};
 const N=shown(a);
 const hands=['R','L'].map(h=>{const H=N.filter(n=>hand(n)===h).map(q).filter(n=>n.s>=0);return H});
 const spread=[];a.bars.forEach(x=>{for(let k=0;k<x.beats;k++)spread[x.beat-firstBeat+k]=x});const chordOf=tick=>spread[Math.floor(tick/div)];
 const chordAt=[];a.bars.forEach(x=>chordAt[x.beat-firstBeat]=x);
 let out=`<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd"><score-partwise version="4.0"><work><work-title>${xmlEsc(title)}</work-title></work><identification><encoding><software>Play by ear</software></encoding></identification><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">`;
 let sign=M;for(let bar=0;bar<nBars;bar++){const b0=edges[bar],BAR=(edges[bar+1]??b0+M*div)-b0,b1=b0+BAR;out+=`<measure number="${bar+1}">`;if(bar&&BAR/div!==sign){sign=BAR/div;out+=`<attributes><time><beats>${sign}</beats><beat-type>4</beat-type></time></attributes>`}
  if(bar===0)out+=`<attributes><divisions>${div}</divisions><key><fifths>${fifths}</fifths><mode>${key.minor?'minor':'major'}</mode></key><time><beats>${sign=(edges[1]??M*div)/div}</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes><direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${a.bpm}</per-minute></metronome></direction-type><sound tempo="${a.bpm}"/></direction>`;
  hands.forEach((H,hi)=>{const staff=hi+1,voice=hi+1;const inBar=H.filter(n=>n.s>=b0&&n.s<b1);const starts=[...new Set(inBar.map(n=>n.s))].sort((x,y)=>x-y);let pos=b0;const emitted=new Set();
   const harmony=tick=>{const c=chordAt[tick/div];if(hi===0&&c&&!emitted.has(tick)){emitted.add(tick);const sp=spellPc(c.r,key,c);return `<harmony><root><root-step>${sp.letter}</root-step>${sp.alter?`<root-alter>${sp.alter}</root-alter>`:''}</root><kind>${c.minor?'minor':'major'}</kind></harmony>`}return ''};
   const harmUpTo=(from,to)=>{let s='';for(let t=from;t<=to;t++)if(t%div===0&&t<b1)s+=harmony(t);return s};
   const rest=n=>pieces(n).map(([v,type,dot])=>`<note><rest/><duration>${v}</duration><voice>${voice}</voice><type>${type}</type>${dot?'<dot/>':''}<staff>${staff}</staff></note>`).join('');
   starts.forEach((s,si)=>{if(s>pos){out+=harmUpTo(pos,s-1);out+=rest(s-pos);pos=s}
    out+=harmUpTo(s,s);
    const group=inBar.filter(n=>n.s===s).sort((x,y)=>x.m-y.m),next=starts[si+1]??b1,dur=Math.max(1,Math.min(next-s,b1-s,amax(group,n=>n.d)));
    const cuts=[];for(let tk=s+1;tk<s+dur;tk++)if(tk%div===0&&chordAt[tk/div])cuts.push(tk);const segs=[];let from=s;for(const c of [...cuts,s+dur]){if(c>from)segs.push([from,c-from]);from=c}
    const ps=[];segs.forEach(([st,ln],gi)=>{if(gi>0)ps.push(['H',st]);pieces(ln).forEach(x=>ps.push(x))});const nNotes=ps.filter(x=>x[0]!=='H').length;let pi=0;
    ps.forEach(x=>{if(x[0]==='H'){out+=harmony(x[1]);return}const [v,type,dot]=x;group.forEach((n,ni)=>{const sp=spell(n.m,key,chordOf(n.s));out+=`<note>${ni?'<chord/>':''}<pitch><step>${sp.step}</step>${sp.alter?`<alter>${sp.alter}</alter>`:''}<octave>${sp.oct}</octave></pitch><duration>${v}</duration>${nNotes>1&&pi<nNotes-1?'<tie type="start"/>':''}${nNotes>1&&pi>0?'<tie type="stop"/>':''}<voice>${voice}</voice><type>${type}</type>${dot?'<dot/>':''}<staff>${staff}</staff>${nNotes>1?`<notations>${pi>0?'<tied type="stop"/>':''}${pi<nNotes-1?'<tied type="start"/>':''}</notations>`:''}</note>`});pi++});pos=s+dur});
   if(pos<b1){out+=harmUpTo(pos,b1-1);out+=rest(b1-pos)}
   if(hi===0)out+=`<backup><duration>${BAR}</duration></backup>`});
  out+='</measure>'}
 return out+'</part></score-partwise>'}
function midiFile(a){const {Midi}=BP;const m=new Midi();m.header.setTempo(a.bpm);const L=m.addTrack(),R=m.addTrack();L.name='Left hand';R.name='Right hand';shown(a).forEach(n=>(hand(n)==='L'?L:R).addNote({midi:n.m,time:n.t,duration:n.d,velocity:Math.min(1,n.a)}));return new Blob([m.toArray()],{type:'audio/midi'})}
/* ---------- drawing ---------- */
const isBarStart=(a,bar)=>bar.at!=null?bar.at===0:bar.beats===4||(bar.beat-a.down)%4===0;
function roll(cv,a,at){const W=cv.width=cv.clientWidth*devicePixelRatio,H=cv.height=cv.clientHeight*devicePixelRatio,g=cv.getContext('2d'),lo=Math.max(24,amin(a.notes,n=>n.m)-1),hi=Math.min(96,amax(a.notes,n=>n.m)+1),px=W/a.len,py=H/(hi-lo+1);g.clearRect(0,0,W,H);
 g.fillStyle='#e4ecf5';for(let m=lo;m<=hi;m++)if([1,3,6,8,10].includes(pcOf(m)))g.fillRect(0,H-(m-lo+1)*py,W,py);
 g.strokeStyle='rgba(15,36,56,.25)';g.lineWidth=1;g.font=`${10*devicePixelRatio}px "Instrument Sans",sans-serif`;a.bars.forEach(bar=>{if(!isBarStart(a,bar))return;g.beginPath();g.moveTo(bar.t*px,0);g.lineTo(bar.t*px,H);g.stroke();g.fillStyle='rgba(15,36,56,.7)';g.fillText(chordShort(bar,a.key),bar.t*px+2,10*devicePixelRatio)});
 const line=H-(60-lo)*py;g.strokeStyle='#cf5a33';g.setLineDash([4,4]);g.beginPath();g.moveTo(0,line);g.lineTo(W,line);g.stroke();g.setLineDash([]);
 shown(a).forEach(n=>{g.fillStyle=hand(n)==='L'?'#4f9bd9':'#b8740a';g.globalAlpha=.45+.55*Math.min(1,n.a);g.fillRect(n.t*px,H-(n.m-lo+1)*py,Math.max(2,n.d*px),Math.max(2,py-1))});g.globalAlpha=1;
 if(at!=null){g.strokeStyle='#1d5a86';g.lineWidth=2*devicePixelRatio;g.beginPath();g.moveTo(at*px,0);g.lineTo(at*px,H);g.stroke()}}
let fallCv=null,fallRaf=0;
function fallStart(){if(!fallCv){fallCv=document.createElement('canvas');fallCv.id='txfall';fallCv.style.cssText='position:fixed;pointer-events:none;z-index:30;border-radius:12px 12px 0 0;background:rgba(15,29,43,.92)';document.body.appendChild(fallCv)}fallCv.style.display='block'}
function fallStop(){cancelAnimationFrame(fallRaf);if(fallCv)fallCv.style.display='none';lit.clear();litL.clear();paint()}
function fallDraw(a,tSec,secAhead){const dock=document.getElementById('dock'),kbEl=document.getElementById('kb');if(!dock||dock.hidden||!fallCv||!kbEl)return;const kb=kbEl.getBoundingClientRect(),dr=dock.getBoundingClientRect(),h=Math.min(260,Math.max(140,dr.top*.45));
 fallCv.style.left=kb.left+'px';fallCv.style.width=kb.width+'px';fallCv.style.top=(dr.top-h)+'px';fallCv.style.height=h+'px';const W=fallCv.width=Math.round(kb.width*devicePixelRatio),H=fallCv.height=Math.round(h*devicePixelRatio),g=fallCv.getContext('2d');g.clearRect(0,0,W,H);
 const pps=H/secAhead;g.font=`${11*devicePixelRatio}px "Instrument Sans",sans-serif`;
 a.bars.forEach(bar=>{if(!isBarStart(a,bar))return;const y=H-(bar.t-tSec)*pps;if(y<0||y>H)return;g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();g.fillStyle='rgba(255,255,255,.75)';g.textAlign='left';g.fillText(chordShort(bar,a.key),6*devicePixelRatio,y-4*devicePixelRatio)});
 for(const n of shown(a)){const y1=H-(n.t-tSec)*pps,y0=H-(n.t+n.d-tSec)*pps;if(y0>H||y1<0)continue;const k=KE[Math.min(HI,Math.max(LO,n.m))];if(!k)continue;const r=k.getBoundingClientRect(),x=(r.left-kb.left)*devicePixelRatio,w=r.width*devicePixelRatio,black=[1,3,6,8,10].includes(pcOf(n.m));g.fillStyle=hand(n)==='L'?'#4f9bd9':'#f2b552';g.globalAlpha=n.m<LO||n.m>HI?.35:.9;const pad=(black?1:2)*devicePixelRatio;rr(g,x+pad,Math.max(0,y0),w-2*pad,Math.min(H,y1)-Math.max(0,y0),4*devicePixelRatio);g.fill();g.globalAlpha=1}}
function rr(g,x,y,w,h,r){if(h<1)h=1;r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
/* ---------- how much of the recording to keep ---------- */
const MAXLEN=420,MINLEN=15,clock=t=>{const s=Math.round(t);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
let runId=0;const SLOW='This device is too slow for Transkun, so Basic Pitch wrote the notes.';
/* The kept part becomes a recording of its own (stereo WAV, 32 kHz to keep it small), so that playing along, looping and reopening all start from its first second. */
async function cut(buf,from,to){const R=32000,ch=Math.min(2,buf.numberOfChannels),oc=new OfflineAudioContext(ch,Math.round((to-from)*R),R),s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start(0,from);const out=await oc.startRendering();return {buf:out,blob:wav(out)}}
function wav(b){const ch=b.numberOfChannels,n=b.length,v=new DataView(new ArrayBuffer(44+n*ch*2)),str=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
 str(0,'RIFF');v.setUint32(4,36+n*ch*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,b.sampleRate,true);v.setUint32(28,b.sampleRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*ch*2,true);
 const pcm=new Int16Array(v.buffer,44);for(let c=0;c<ch;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)pcm[i*ch+c]=Math.max(-1,Math.min(1,d[i]))*32767}return new Blob([v.buffer],{type:'audio/wav'})}
/* Resolves to null for the full song, or to {from,to} in seconds. */
const engineChips=()=>`<div class="chipbar" id="tre0" role="group" aria-label="The engine" style="margin-bottom:6px">${Object.entries(ENG).map(([k,e])=>`<button data-eng="${k}" aria-pressed="${k===engine}">${e.n}</button>`).join('')}</div><p class="mut sm" id="trew">${ENG[engine].w}</p>`;
const wireEngine=R=>R.querySelectorAll('[data-eng]').forEach(b=>b.onclick=()=>{setEngine(b.dataset.eng);R.querySelectorAll('[data-eng]').forEach(x=>x.setAttribute('aria-pressed',x===b));R.querySelector('#trew').textContent=ENG[engine].w});
/* Asks which engine to use, and for a longer recording how much of it to keep. */
function chooseLength(buf,title,length){return new Promise(done=>{const D=buf.duration,end=Math.floor(D),long=D>MAXLEN,R=document.getElementById('txr');
 const presets=[['Full song',D],['First half',D/2],['First quarter',D/4],['First seven minutes',long?MAXLEN:0]].filter(([,t])=>t>=MINLEN&&t<=MAXLEN);
 let from=0,to=long?MAXLEN:D;
 if(!length){R.innerHTML=`<h2>Which engine should write down the notes?</h2><div class="item" style="display:block">${engineChips()}<div class="row"><button class="go" id="trgo">Transcribe the recording</button></div></div>`;wireEngine(R);document.getElementById('trgo').onclick=()=>done(null);R.scrollIntoView({block:'start'});return}
 R.innerHTML=`<h2>Which engine should write down the notes?</h2><div class="item" style="display:block">${engineChips()}</div><h2>How much of the song do you want to keep?</h2><div class="item" style="display:block"><p><b>${esc(title)}</b> is ${clock(D)} long. ${long?'The app works on up to seven minutes at a time, so choose the part you want to learn.':'A shorter part is ready sooner, and a song that repeats its chords often has most of them in the first half.'}</p>
 <div class="chipbar" id="trp" style="flex-wrap:wrap">${presets.map(([n,t],i)=>`<button data-i="${i}">${n} <small>${clock(t)}</small></button>`).join('')}</div>
 <canvas id="trc" aria-hidden="true" style="display:block;width:100%;height:84px;border-radius:10px;background:var(--soft)"></canvas>
 ${[['trs','Start'],['tre','End']].map(([id,n])=>`<div style="display:flex;align-items:center;gap:12px;margin-top:8px"><label for="${id}" style="margin:0;width:44px">${n}</label><input type="range" id="${id}" min="0" max="${end}" step="1" style="accent-color:var(--act);flex:1;min-width:0;min-height:44px"><b id="${id}v" style="width:48px;text-align:right"></b></div>`).join('')}
 <p class="mut sm">Press a button above, or slide the start and the end to keep any part, such as one verse and one chorus.</p>
 <div class="row"><button class="go" id="trgo"></button><button id="trh">Hear this part</button></div></div>`;
 wireEngine(R);const $i=id=>document.getElementById(id),s=$i('trs'),e=$i('tre'),cv=$i('trc'),h=$i('trh');
 const d=buf.getChannelData(0),N=240,peaks=Array.from({length:N},(_,i)=>{const a=Math.floor(i*d.length/N),b=Math.floor((i+1)*d.length/N),st=Math.max(1,Math.floor((b-a)/400));let m=0;for(let j=a;j<b;j+=st)m=Math.max(m,Math.abs(d[j]));return m}),top=Math.max(...peaks,.01);
 const draw=at=>{const W=cv.width=cv.clientWidth*devicePixelRatio,H=cv.height=cv.clientHeight*devicePixelRatio,g=cv.getContext('2d'),css=getComputedStyle(document.documentElement),w=W/N;peaks.forEach((p,i)=>{const t=(i+.5)*D/N,y=Math.max(2,p/top*H*.86);const on=t>=from&&t<=to;g.globalAlpha=on?1:.35;g.fillStyle=css.getPropertyValue(on?'--act':'--mut');g.fillRect(i*w+w*.15,(H-y)/2,w*.7,y)});g.globalAlpha=1;if(at!=null){g.fillStyle=css.getPropertyValue('--amber');g.fillRect(at/D*W-devicePixelRatio,0,2*devicePixelRatio,H)}};
 const whole=()=>from<.5&&to>D-1;
 const paint=()=>{s.value=from;e.value=to;$i('trsv').textContent=clock(from);$i('trev').textContent=clock(to);s.setAttribute('aria-valuetext',clock(from));e.setAttribute('aria-valuetext',clock(to));R.querySelectorAll('#trp button').forEach(b=>b.setAttribute('aria-pressed',from===0&&Math.abs(to-presets[+b.dataset.i][1])<.5));$i('trgo').textContent=whole()?'Transcribe the full song':`Transcribe this part (${clock(to-from)})`;draw()};
 const set=(a,b)=>{if(playing==='trim')stopAll();from=a;to=b;paint()};
 R.querySelectorAll('#trp button').forEach(b=>b.onclick=()=>set(0,presets[+b.dataset.i][1]));
 s.oninput=()=>{const a=Math.min(+s.value,end-MINLEN);set(a,Math.min(Math.max(to,a+MINLEN),a+MAXLEN))};
 e.oninput=()=>{const b=Math.max(+e.value>=end?D:+e.value,MINLEN);set(Math.max(Math.min(from,b-MINLEN),Math.ceil(b-MAXLEN),0),b)};
 h.onclick=()=>{if(playing==='trim'){stopAll();return}stopAll();audio();playing='trim';h.textContent='Stop';const n=ac.createBufferSource(),t0=ac.currentTime,a=from;n.buffer=buf;n.connect(ac.destination);let raf=0;
  src={pause(){n.onended=null;try{n.stop()}catch(x){}cancelAnimationFrame(raf);h.textContent='Hear this part';if(cv.isConnected)draw()}};
  n.onended=()=>{if(playing==='trim')stopAll()};n.start(0,a,to-a);idle(to-a+4);const tick=()=>{draw(a+ac.currentTime-t0);raf=requestAnimationFrame(tick)};tick()};
 $i('trgo').onclick=()=>{stopAll();done(whole()?null:{from,to})};
 paint();R.scrollIntoView({block:'start'})})}
/* ---------- play along (the player itself is along.js) ---------- */
/* After a jump (a loop, a start in the middle, a pause) a browser plays many MP3 files from a place up to half a minute away from where it says it is.
   An uncompressed copy jumps exactly, and it starts at the same moment as the sound that was analysed. So playing along always uses such a copy. */
let exactOf=null;
async function exact(blob,buf){if(exactOf&&exactOf.blob===blob)return exactOf.url;let wavBlob=blob;if(!/wav/.test(blob.type)){audio();const b=buf||await ac.decodeAudioData((await blob.arrayBuffer()).slice(0));wavBlob=(await cut(b,0,b.duration)).blob}if(exactOf)URL.revokeObjectURL(exactOf.url);exactOf={blob,url:URL.createObjectURL(wavBlob)};return exactOf.url}
const slim=a=>({key:{home:a.key.home,minor:!!a.key.minor,tonic:a.key.tonic},bars:a.bars.map(({t,beat,beats,at,r,minor})=>({t,beat,beats,at,r,minor:!!minor})),times:[...a.times],len:a.len,down:a.down,meter:a.meter||4});
/* a = {title, yt, id, notes, key, bars, times, len, down}; url = the sound kept on this device; mine = use that sound even when there is a video. */
function player(a,url,mine,onClose){const video=a.yt&&a.yt.from!=null&&!mine;let vs=null;ALONG.open({title:a.title,note:'Chords heard by the app, so check them with your ear.',...(video?{rates:YTP.RATES,failed:'The video could not be played. Check the internet connection, and press Play again.'}:{}),key:a.key,bars:a.bars,times:a.times,len:a.len,meter:a.meter||4,down:a.down,notes:a.notes,...(a.act?{act:a.act}:{}),ref:{k:'rec',id:a.id},makeSrc:()=>vs||new Audio(url),...(onClose?{onClose}:{})});
  /* The song plays from its own video, which is on the screen before Play is pressed. */
  if(video)vs=YTP.source(document.getElementById('alvid'),a.yt,a.len)}
async function playAlong(mine){const a=A;if(!a)return;stopAll();let url=srcUrl;const b=document.getElementById('alopen'),t=b&&b.textContent;try{if(b){b.disabled=true;b.textContent='Opening…'}url=await exact(lastFile)}catch(e){console.error(e)}if(b){b.disabled=false;b.textContent=t}if(A!==a||view!=='tx')return;player({...slim(a),title:a.title,yt:a.yt,id:a.savedId,notes:a.notes},url,mine===true,()=>{focusOn(false);shell(view)})}
/* ---------- every song that was ever transcribed, with its sound ----------
   Best sound first: 0 an audio file, 1 a video, 2 the sound of a tab, 3 the microphone. */
const rank=r=>r.yt?(r.yt.from!=null?1:r.yt.mic?3:2):r.mic?3:/^Recording \d/.test(r.title||'')?2:0;
const plain=t=>(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/\(\d+:\d\d to \d+:\d\d\)/g,' ');
const NOISE=new Set('official audio video music lyrics lyric hd hq 4k remaster remastered feat ft mp3 from the original motion picture soundtrack score and by'.split(' '));
const words=(t,by)=>{const b=new Set(plain(by).split(/[^a-z0-9]+/));return plain(t).split(/[^a-z0-9]+/).filter(w=>w&&!NOISE.has(w)&&!b.has(w)&&!/^(0\d|(19|20)\d\d)$/.test(w)).join(' ')};
/* The same file can be stored twice, once as a recording and once with the song saved from it. */
async function library(){const seen=new Map;for(const r of (await allRec()).filter(r=>r.blob).sort((x,y)=>(y.at||0)-(x.at||0))){const k=r.yt?r.id:r.blob.size+'|'+r.blob.type,o=seen.get(k);if(!o||/^[xm]/.test(r.id)&&!/^[xm]/.test(o.id))seen.set(k,r)}return [...seen.values()]}
/* The best sound there is for a song: its own recording, or any transcribed recording with the same name. */
async function forSong(id){const s=S.songs[id]||SONGS.find(x=>x.id===id)||PROJ.find(x=>x.id===id);if(!s)return null;const own=[s.rec,id,'yt-'+id].filter(Boolean),name=s.t.split(',')[0].split('(')[0],w=words(name,s.by),L=(await library()).filter(r=>own.includes(r.id)||w&&words(r.title,s.by)===w);
 L.sort((x,y)=>rank(x)-rank(y)||own.includes(y.id)-own.includes(x.id));return L[0]?{id:L[0].id,title:L[0].title,mic:rank(L[0])===3}:null}
async function openRec(id){V.innerHTML='<p role="status" class="lead" id="opn">Opening the song…</p>';const me=token,r=await getRec(id);if(me!==token)return;const fail=t=>{$('#dock').hidden=true;V.innerHTML=`<h1>${esc(r?.title||'This song')}</h1><p>${t}</p><div class="row"><button class="go" data-go="tx">Choose the recording again</button><button data-go="songs">Songs</button></div>`};
 if(!r||!r.blob)return fail('The recording of this song is no longer on this device.');
 try{let an=r.an;if(!an){/* transcribed before the bars were kept: work them out once */audio();const buf=await ac.decodeAudioData((await r.blob.arrayBuffer()).slice(0)),d=await toMono22k(buf);an=slim(analyse(d,buf.duration,r.notes||[],r.opt||{}));if(me!==token)return;putRec({...r,an}).catch(()=>{})}
  const url=r.yt&&r.yt.from!=null?URL.createObjectURL(r.blob):await exact(r.blob);if(me!==token)return;V.innerHTML='';player({...an,title:r.title,yt:r.yt,id,notes:r.notes||[],...(r.opt&&r.opt.grid?{}:{act:['Find the melody and the beat again',()=>go('tx',id,'again')]})},url)}catch(e){console.error(e);if(me===token)fail('The recording could not be opened: '+esc(e.message||String(e))+'.')}}
/* ---------- the page ---------- */
let quietSave=false,pending=null,A=null,src=null,srcUrl=null,rec=null,stream=null,osmd=null,rate=1,playing=null,lastFile=null;
/* Recordings are kept on the device, in the browser's own store, so that a saved song can be played along with again. */
const DB=()=>new Promise((res,rej)=>{const q=indexedDB.open('pbe-audio',1);q.onupgradeneeded=()=>q.result.createObjectStore('rec',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
const putRec=async r=>{const d=await DB();return new Promise((res,rej)=>{const t=d.transaction('rec','readwrite');t.objectStore('rec').put(r);t.oncomplete=res;t.onerror=()=>rej(t.error)})};
const getRec=async id=>{try{const d=await DB();return await new Promise((res,rej)=>{const q=d.transaction('rec').objectStore('rec').get(id);q.onsuccess=()=>res(q.result||null);q.onerror=()=>rej(q.error)})}catch(e){return null}};
const allRec=async()=>{try{const d=await DB();return await new Promise((res,rej)=>{const q=d.transaction('rec').objectStore('rec').getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)})}catch(e){return[]}};
const delRec=async id=>{const d=await DB();return new Promise((res,rej)=>{const t=d.transaction('rec','readwrite');t.objectStore('rec').delete(id);t.oncomplete=res;t.onerror=()=>rej(t.error)})};
const fileId=f=>'f'+(f.name||'rec').replace(/[^a-z0-9]/gi,'').slice(0,40)+'-'+(f.size||0);
window.hasRec=getRec;window.allRec=allRec;window.delRec=delRec;window.putRec=putRec;
function stopAll(){hush();if(src){src.pause();src=null}playing=null;fallStop();setKeys(null);if(osmd&&osmd.cursor)try{osmd.cursor.hide()}catch(e){}const b=document.getElementById('txpt');if(b)b.textContent=every?'Play the notes':'Play the piano part';const o=document.getElementById('txpo');if(o)o.textContent='Play the original'}
function page(openId,openTo){A=null;stopAll();
 const canTab=!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia);
 V.innerHTML=`<div id="txin"><h1>Transcribe a recording</h1><p class="lead">Give the app a song. It finds the beat, the key and the chords, and then you can play along.</p>
 <div class="row"><label style="display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:12px;cursor:pointer;background:var(--act);color:#fff;font-weight:700">Upload an audio file<input type="file" id="txf" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" style="display:none"></label><button id="txm">Record through the microphone</button>${canTab?'<button id="txt">Record a browser tab</button>':''}</div>
 <details class="tip"><summary>What works, and what to expect</summary><p>MP3, M4A, WAV, OGG or FLAC, any length. You choose how much of the song to keep, up to seven minutes. ${canTab?'For a YouTube or streaming track on this computer, paste its link below and open it. Then press “Record a browser tab”, choose that tab and tick “Share tab audio”. Press play there, and stop the recording here when the song ends.':'On a phone or tablet the browser cannot record another app, so play the song on a speaker nearby and use the microphone.'}</p><p>The chords and the key are read from the whole sound, so they hold up well on a full band and on a piano. For a song with a singer, the app takes the voice and the bass out of the recording and writes each one down on its own. For music without a singer, the tune is the clearest line on top. Before it starts, the app asks which engine to use: Basic Pitch for songs and bands, or Transkun for a piano on its own. Both are good first drafts, and fast or quiet passages will have mistakes. Trust your ears where they disagree with the app.</p></details>
 ${canTab?'<div class="row"><input type="url" id="txu" placeholder="https://music.youtube.com/watch?v=…" style="flex:1;min-width:240px;min-height:46px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;color:inherit;background:var(--panel)"><button id="txo">Open the link in a new tab</button></div>':''}
 <div id="txlist"></div></div>
 <div id="txs" role="status" style="margin-top:10px;min-height:1.5em"></div><div id="txp" style="height:8px;background:var(--soft);border-radius:4px;overflow:hidden;display:none"><div id="txb" style="height:100%;width:0;background:var(--act);transition:width .3s"></div></div>
 <div id="txr"></div>`;
 const say=t=>{const e=document.getElementById('txs');if(e)e.innerHTML=t};
 const fileIn=document.getElementById('txf');fileIn.onchange=()=>{const f=fileIn.files[0];fileIn.value='';if(f)run(f,f.name.replace(/\.[^.]+$/,''),true)};
 const o=document.getElementById('txo');if(o)o.onclick=()=>{const u=(document.getElementById('txu').value||'').trim();if(!/^https:\/\/(www\.|music\.|m\.)?(youtube\.com|youtu\.be)\//.test(u)){say('Paste a YouTube or YouTube Music link first.');return}window.open(u,'_blank','noopener')};
 const startRec=async(getStream,label)=>{try{stream=await getStream()}catch(e){say('The browser did not allow that. '+(e.message||''));return}
  const tracks=stream.getAudioTracks();if(!tracks.length){say('That source has no sound. For a browser tab, tick “Share tab audio” when you choose it.');stream.getTracks().forEach(t=>t.stop());return}
  stream.getVideoTracks().forEach(t=>t.stop());const ms=new MediaStream(tracks);rec=new MediaRecorder(ms);const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);const t0=Date.now();
  const tick=setInterval(()=>{if(rec&&rec.state==='recording'){say(`Recording ${label}: ${Math.round((Date.now()-t0)/1000)} s. <button id="txstop" class="go">Stop and transcribe</button>`);const b=document.getElementById('txstop');if(b)b.onclick=()=>rec.stop()}},500);
  rec.onstop=()=>{clearInterval(tick);tracks.forEach(t=>t.stop());const blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});rec=null;if(Date.now()-t0<4000){say('That recording was too short. Try again and let the song play.');return}run(blob,'Recording '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),false,{mic:/microphone/.test(label)})};
  rec.start(1000);say(`Recording ${label}… <button id="txstop" class="go">Stop and transcribe</button>`);document.getElementById('txstop').onclick=()=>rec.stop()};
 document.getElementById('txm').onclick=()=>startRec(()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}),'from the microphone');
 const tb=document.getElementById('txt');if(tb)tb.onclick=()=>startRec(()=>navigator.mediaDevices.getDisplayMedia({video:true,audio:true,selfBrowserSurface:'exclude',systemAudio:'include'}),'the tab');
 const list=async()=>{const el=document.getElementById('txlist');if(!el)return;const all=(await allRec()).filter(r=>r.blob).sort((a,b)=>(b.at||0)-(a.at||0));el.innerHTML=all.length?`<h2>Your recordings</h2><div class="list">${all.map(r=>`<div class="item"><b>${esc(r.title||'Recording')}</b><p class="mut">${r.blob&&r.blob.size?Math.round(r.blob.size/1024/102.4)/10+' MB':''}${r.at?', '+new Date(r.at).toLocaleDateString():''}${r.song?', saved as a song':''}.</p><div class="end"><button class="go" data-go="along" data-a="rec:${r.id}">Play along</button><button data-openrec="${r.id}">Open</button><button class="sm" data-delrec="${r.id}">Remove</button></div></div>`).join('')}</div>`:'';el.querySelectorAll('[data-openrec]').forEach(b=>b.onclick=()=>restore(b.dataset.openrec));el.querySelectorAll('[data-delrec]').forEach(b=>b.onclick=async()=>{await delRec(b.dataset.delrec);list()})};list();window.txList=list;
 if(openId)setTimeout(()=>restore(openId),0);else if(pending){const q=pending;pending=null;setTimeout(()=>run(q.file,q.title,!!q.ask,q),0)}
 async function restore(id){const r=await getRec(id);if(!r){say('The recording for this song is not on this device any more. Choose it again above.');return}const prog=document.getElementById('txp'),bar=document.getElementById('txb');prog.style.display='block';bar.style.width='20%';try{say('Opening your recording…');audio();lastFile=r.blob;const buf=await ac.decodeAudioData((await r.blob.arrayBuffer()).slice(0));if(srcUrl)URL.revokeObjectURL(srcUrl);srcUrl=URL.createObjectURL(r.blob);const data=await toMono22k(buf);bar.style.width='70%';A=analyse(data,buf.duration,r.notes,r.opt||{});A.title=r.title;A.eng=r.eng;A.yt=r.yt||null;A.mic=!!r.mic;pickLoop(A,r.pi||0,r.rot||0);A.savedId=id;lastFile=r.blob;bar.style.width='100%';setTimeout(()=>prog.style.display='none',600);say('');await show();if(openTo==='along')playAlong();else if(openTo==='again')again(A.eng||'bp')}catch(e){console.error(e);say('The recording could not be opened: '+(e.message||e));prog.style.display='none'}}
 const hearSay=title=>k=>say(k==='piano'?`Transkun is writing down every note of the piano in ${esc(title)}. Keep this page open.`:k==='split'?`Taking the voice and the bass out of ${esc(title)}, so that each can be followed on its own. This is the longest step. Keep this page open.`:`Writing down the notes of ${esc(title)}.`);
 /* A song that was transcribed before the voice and the bass were followed on their own: listen again, and keep everything else. */
 async function again(eng){const a=A,me=++runId;if(!a||!lastFile)return;stopAll();const prog=document.getElementById('txp'),bar=document.getElementById('txb'),b=document.getElementById('txagain');if(b)b.disabled=true;const ob=document.getElementById('txother');if(ob)ob.disabled=true;prog.style.display='block';bar.style.width='2%';document.getElementById('txs').scrollIntoView({block:'center'});
  try{say(eng==='tk'?'Loading Transkun (about 16 MB, the first time only)…':'Loading the listening models (about 22 MB, the first time only)…');audio();const buf=await ac.decodeAudioData((await lastFile.arrayBuffer()).slice(0)),r=await hear(buf,a.audio,{eng,prog:p=>{bar.style.width=(5+p*90)+'%'},say:hearSay(a.title),alive:()=>me===runId&&view==='tx'&&A===a});if(!r||A!==a)return;
   const g=a.grid||await hearBeat(a.audio,{alive:()=>me===runId&&view==='tx'&&A===a});if(A!==a||me!==runId)return;
   const n=analyse(a.audio,a.len,r.notes,{grid:g,harm:r.harm,...(a.key.forced?{key:{tonic:a.key.tonic,minor:a.key.minor}}:{})});Object.assign(n,{title:a.title,savedId:a.savedId,yt:a.yt,mic:a.mic,eng:r.eng});A=n;say(r.eng!==eng?SLOW:hasParts(n)?'':'This device is too slow to separate the voice and the bass, so the notes are as before.');prog.style.display='none';await show()}catch(e){console.error(e);say('Something went wrong: '+(e.message||e)+'.');prog.style.display='none';if(b)b.disabled=false;if(ob)ob.disabled=false}}
 async function run(file,title,ask,from){const me=++runId;stopAll();const prog=document.getElementById('txp'),bar=document.getElementById('txb');prog.style.display='block';bar.style.width='2%';document.getElementById('txr').innerHTML='';document.getElementById('txin').hidden=false;
  try{say('Reading the recording…');audio();const ab=await file.arrayBuffer();let buf=await ac.decodeAudioData(ab.slice(0));if(me!==runId||view!=='tx')return;
   {prog.style.display='none';say('');const c=await chooseLength(buf,title,buf.duration>MAXLEN||(ask&&buf.duration>=40));if(me!==runId||view!=='tx')return;prog.style.display='block';document.getElementById('txr').innerHTML='';
    if(c){say('Cutting the recording…');const t=await cut(buf,c.from,c.to);buf=t.buf;file=new File([t.blob],`${Math.round(c.from)}to${Math.round(c.to)} ${file.name||title}.wav`,{type:'audio/wav'});if(!from)title=`${title} (${clock(c.from)} to ${clock(c.to)})`}}
   lastFile=file;
   if(srcUrl)URL.revokeObjectURL(srcUrl);srcUrl=URL.createObjectURL(file);
   const data=await toMono22k(buf);
   say(engine==='tk'?'Loading Transkun (about 16 MB, the first time only)…':'Loading the listening models (about 22 MB, the first time only)…');
   const want=engine,hr=await hear(buf,data,{eng:want,prog:p=>{bar.style.width=(5+p*85)+'%'},say:hearSay(title),alive:()=>me===runId&&view==='tx'});if(!hr)return;const notes=hr.notes;
   say('Finding the beat and the bar lines…');const beatGrid=await hearBeat(data,{prog:p=>{bar.style.width=(88+p*8)+'%'},alive:()=>me===runId&&view==='tx'});if(me!==runId||view!=='tx')return;say('Finding the key and the chords…');await new Promise(r=>setTimeout(r,30));
   A=analyse(data,buf.duration,notes,{grid:beatGrid,harm:hr.harm});A.title=title;A.eng=hr.eng;A.yt=from?.yt||null;A.mic=!!from?.mic;
   A.savedId=from?.id||fileId(file);putRec({id:A.savedId,blob:file,title,notes,eng:hr.eng,opt:{grid:A.grid,seq:A.seq},pi:0,rot:0,at:Date.now(),...(A.yt?{yt:A.yt}:{}),...(A.mic?{mic:1}:{})}).then(()=>window.txList&&txList()).catch(()=>{});
   bar.style.width='100%';setTimeout(()=>prog.style.display='none',600);say(hr.eng!==want?SLOW:'');await show();/* A song that was brought in from the search is saved at once, because it already has its place under Songs. */if(A.yt&&S.songs[A.yt.song]?.find&&document.getElementById('txsave')){quietSave=true;document.getElementById('txsave').click()}}catch(e){console.error(e);say('Something went wrong: '+(e.message||e)+'. Try an MP3 or WAV file.');prog.style.display='none'}}
 async function show(){const a=A,key=a.key,R=document.getElementById('txr'),kn=key.minor?pcName(key.tonic,key)+' minor':pcName(key.home,key)+' major',homeN=pcName(key.home,key),k2=key.second,k2n=k2?(k2.minor?pcName(k2.tonic,k2)+' minor':pcName(k2.home,k2)+' major'):'',close2=k2&&!key.forced&&key.s-k2.s<.06&&!(k2.home===key.home&&k2.minor===key.minor);
  const lp=a.loop,progs=a.st.progressions;
  const outside=lp?lp.boxes.map((x,i)=>degreeOf(x,key)===null?`${chordName(x,key)} is outside the key, so box ${i+1} is written as chord ${degLabel(lp.deg[i])}, the closest chord in the key.`:'').filter(Boolean):[];
  document.getElementById('txin').hidden=true;
  R.innerHTML=`<div class="lhead"><h1>${esc(a.title)}</h1><button class="sm" id="txnew">Another recording</button></div>
  <p class="lead"><b>${kn}</b>, ${a.bpm} beats a minute${a.meter===3?', counted in threes':''}.${key.minor?` Chords are numbered from ${homeN}, so the music rests on chord 6.`:''}</p>
  <div class="row"><button class="go big1" id="alopen">Play along</button>${a.yt&&a.yt.from!=null?'<button id="alrec1">Play along with the sound the app recorded</button>':''}${lp?'<button id="txsave">Save as one of my songs</button>':''}</div><p id="txdone" class="mut sm" role="status"></p>
  <h2>The chords</h2>
  <div class="list">${progs.map((g,i)=>{const deg=degOrNear(g.boxes,key);return `<div class="item" ${i===a.pi?'style="border:2px solid var(--act)"':''}><p data-prog="${i}"><span class="mut sm">Part ${LAB[i]||'?'}, played ${g.count>1?`${g.count} times`:'once'}</span><br>${g.boxes.map((x,j)=>`<span role="button" tabindex="0" data-ch="${x.r},${x.minor?1:0}" title="Tap to hear this chord" style="display:inline-block;min-width:54px;text-align:center;margin:2px 4px 2px 0;padding:4px 2px;border-radius:8px;cursor:pointer"><b style="font-size:20px">${chordShort(x,key)}</b><br><small>${degLabel(deg[j])}</small></span>`).join('')}</p><div class="end"><button data-hear="${i}">Hear it</button>${i!==a.pi?`<button data-pi="${i}">Learn this one</button>`:''}</div></div>`}).join('')}</div>
  ${a.shape.length>1?`<p class="mut sm" style="margin-top:10px">The order in the song, in four-bar phrases: <b style="letter-spacing:.15em">${a.shape.join(' ')}</b></p>`:''}
  ${lp?`<details class="how"><summary><b>The loop you will learn: ${LAB[a.pi]}</b><span>Choose which box comes first.</span></summary><p class="mut sm" style="margin-top:10px">${a.unit} beats in each box. Tap a box to make it the first one. Many songs start their loop on chord 1 or chord 6, but some start on chord 4.</p>
  <div class="slots" id="txsl">${lp.boxes.map((x,i)=>`<div data-rot="${i}" role="button" tabindex="0" style="cursor:pointer">${degLabel(lp.deg[i])}<small>${chordName(x,key)}</small></div>`).join('')}</div>
  ${outside.length?`<p class="mut sm">${outside.join(' ')}</p>`:''}
  <div class="row"><button id="txh">Hear the loop</button></div><p class="mut sm"><span class="lh">The root of each chord in the left hand</span>, the chord in root position, and on top <span class="rh">${hasParts(a)?'the tune':'the highest notes picked out above middle C'}</span>${a.mel.length?` (${a.mel.length} notes)`:' (none clear enough to keep)'}.${hasParts(a)?'':' That is often the tune, and sometimes the top of the accompaniment.'}</p></details>`:'<p class="mut">No repeated phrase was found, so there is no loop to save yet.</p>'}
  <details class="how" id="txfix"><summary><b>Does the speed, the “1” or the key sound wrong?</b><span>Correct it here.</span></summary><p style="margin-top:10px">If the clicks come twice as fast or half as fast as you would count, change the speed. If the song goes round in threes, such as a waltz, count in threes. If the “1” comes at the wrong moment, press “Make the next beat the 1”. The app then works out the bars and the chords again.</p><div class="row"><button id="txhalf">Half the speed</button><button id="txdbl">Double the speed</button><button id="txshift">Make the next beat the 1</button>${a.grid?`<button id="txmet">Count in ${a.meter===3?'fours':'threes'}</button>`:''}${close2?`<button id="txk2">Call the key ${k2n}</button>`:''}</div></details>
  <details class="how" id="txsc"${openScore?' open':''}><summary><b>The score and the notes</b><span>The piano part for two hands, or every note the app heard.</span></summary>
  <div class="chipbar" id="txev" style="margin-top:10px"><button data-ev="0" aria-pressed="${!every}">The piano part</button><button data-ev="1" aria-pressed="${every}">Every note heard</button></div>
  <p class="mut sm" style="margin-top:10px">${every?'These are all the notes the app heard, from every instrument. They are useful for finding a detail, and too many to play.':`The <span class="rh">right hand</span> plays the tune, and the <span class="lh">left hand</span> plays the base chord of each bar. Where the tune lies low, the hands change places. Where there is no tune, the right hand plays the chord. Chords from other instruments are left out.${a.notes.some(n=>n.u)?' The singer has a low voice, so the tune is written one octave higher than it is sung.':''}`} Check the tune with your ear, because fast and quiet notes are the ones the app misses.</p>
  ${hasParts(a)&&a.grid?`<p class="mut sm" style="margin-bottom:4px">${a.eng==='tk'?'Transkun wrote these notes. It knows only the piano.':'Basic Pitch wrote these notes. For a piano on its own, Transkun hears far more of them.'} Trying the other engine keeps your corrections.</p><div class="row" style="margin-top:0"><button id="txother">Try ${ENG[a.eng==='tk'?'bp':'tk'].n} instead</button></div>`
  :`<div class="row"><button class="go" id="txagain">Find the tune and the beat again</button></div><p class="mut sm">This song was transcribed with an older version. The app listens again, finds more of the tune, and puts the bars in step with the song.</p>`}
  <div class="row" style="align-items:center"><button class="go" id="txpt">Play the ${every?'notes':'piano part'}</button><button id="txpo">Play the original</button><label for="txsp" style="margin:0 0 0 8px">Speed</label><input type="range" id="txsp" min="40" max="120" value="${Math.round(rate*100)}" step="5" style="width:160px"><b id="txspv">${Math.round(rate*100)}%</b></div>
  <div class="chipbar" id="txhands" role="group" aria-label="Which hand you hear" style="margin:10px 0 14px">${[['B','Both hands'],['R','Right hand only'],['L','Left hand only']].map(([k,n])=>`<button data-hand="${k}" aria-pressed="${k===hearHand}">${n}</button>`).join('')}</div>
  <div id="txscore" style="background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px;overflow:auto;max-height:70vh"></div>
  <canvas id="txc" aria-label="The notes over time. Blue is the left hand, amber the right." style="width:100%;height:220px;border:1px solid var(--line);border-radius:10px;background:var(--panel);margin-top:12px"></canvas></details>
  <details class="how"><summary><b>Name and downloads</b><span>MIDI and MusicXML.</span></summary><div class="row"><input type="text" id="txn" value="${esc(a.title)}" maxlength="80" style="flex:1;min-width:200px;min-height:46px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;color:inherit;background:var(--panel)" aria-label="Song name"><button id="txd">Download MIDI</button><button id="txx">Download MusicXML</button></div><p class="mut sm">A saved song appears under Songs with the usual seven steps, in this key and at this speed.</p></details>`;
  document.getElementById('txnew').onclick=()=>go('tx');document.getElementById('alopen').onclick=()=>playAlong();{const b=document.getElementById('alrec1');if(b)b.onclick=()=>playAlong(true)}
  const cv=document.getElementById('txc');roll(cv,a);
  /* The score is heavy to draw, so it waits until its section is opened. */
  const xml=musicXML(a,a.title);osmd=null;let drawn=false;{const ag=document.getElementById('txagain');if(ag)ag.onclick=()=>{openScore=true;again('bp')};const ot=document.getElementById('txother');if(ot)ot.onclick=()=>{openScore=true;again(a.eng==='tk'?'bp':'tk')}}R.querySelectorAll('[data-hand]').forEach(b=>b.onclick=()=>{hearHand=b.dataset.hand;R.querySelectorAll('[data-hand]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(playing==='tx'){stopAll();document.getElementById('txpt').click()}});R.querySelectorAll('[data-ev]').forEach(b=>b.onclick=()=>{stopAll();every=b.dataset.ev==='1';openScore=true;const y=scrollY;show().then(()=>scrollTo(0,y))});openScore=false;document.getElementById('txsc').ontoggle=async()=>{const d=document.getElementById('txsc');if(!d||!d.open||drawn)return;drawn=true;roll(cv,a);try{await loadOSMD();const o=new opensheetmusicdisplay.OpenSheetMusicDisplay(document.getElementById('txscore'),{autoResize:true,drawTitle:false,drawPartNames:false,drawingParameters:'compacttight'});await o.load(xml);o.render();o.cursor.hide();osmd=o}catch(e){console.error(e);const el=document.getElementById('txscore');if(el)el.innerHTML='<p class="mut">The score could not be drawn for this recording. The MIDI and MusicXML downloads still work.</p>';osmd=null}};
  const spEl=document.getElementById('txsp');spEl.oninput=()=>{rate=+spEl.value/100;document.getElementById('txspv').textContent=spEl.value+'%';if(src)src.playbackRate=rate};
  const keepRec=extra=>{if(!a.savedId||!lastFile)return;getRec(a.savedId).then(r=>putRec({...(r||{}),id:a.savedId,blob:lastFile,title:a.title,notes:a.notes,eng:a.eng,opt:{...(a.grid?{grid:a.grid,seq:a.seq}:{bpm:a.bpm,down:a.down}),key:fk},pi:a.pi,rot:a.rot,an:slim(a),at:Date.now(),...(extra||{})})).catch(()=>{})};keepRec();
  /* A correction by hand. With a beat grid the grid itself is changed: twice or half as many beats, another beat as the 1, or bars of three instead of four. */
  const regrid=(op,x)=>{const g=a.grid,T=g.times,M=op==='meter'?x:g.meter;let times=T,downs=g.downs;if(op==='half'){const o=(downs[0]||0)%2;times=T.filter((_,i)=>i%2===o);downs=[];for(let i=0;i<times.length;i+=M)downs.push(i)}
   else if(op==='double'){times=T.flatMap((t,i)=>i<T.length-1?[t,(t+T[i+1])/2]:[t]);const f=(downs[0]||0)*2%M;downs=[];for(let i=f;i<times.length;i+=M)downs.push(i)}
   else if(op==='shift'){downs=downs.map(d=>d+1).filter(d=>d<T.length);if(downs[0]-M>=0)downs.unshift(downs[0]-M)}
   else if(op==='meter'){const f=(downs[0]||0)%M;downs=[];for(let i=f;i<T.length;i+=M)downs.push(i)}
   return {times,downs,meter:M}};
  const reanalyse=force=>{stopAll();const n=analyse(a.audio,a.len,a.notes,{harm:a.harm,...force});n.title=a.title;n.savedId=a.savedId;n.eng=a.eng;n.yt=a.yt;n.mic=a.mic;A=n;show()};
  const fk=key.forced?{tonic:key.tonic,minor:key.minor}:null;const fix=(id,op,old,x)=>{const b=document.getElementById(id);if(b)b.onclick=()=>reanalyse({...(a.grid?{grid:regrid(op,x)}:old),key:fk})};fix('txhalf','half',{bpm:a.bpm/2});fix('txdbl','double',{bpm:a.bpm*2});fix('txshift','shift',{bpm:a.bpm,down:(a.down+1)%4});fix('txmet','meter',{},a.meter===3?4:3);const kb2=document.getElementById('txk2');if(kb2)kb2.onclick=()=>reanalyse({...(a.grid?{grid:a.grid,seq:a.seq}:{bpm:a.bpm,down:a.down}),key:{tonic:k2.tonic,minor:k2.minor}});
  R.querySelectorAll('[data-pi]').forEach(b=>b.onclick=()=>{stopAll();pickLoop(a,+b.dataset.pi,0);show()});
  R.querySelectorAll('[data-hear]').forEach(b=>b.onclick=async()=>{stopAll();const i=+b.dataset.hear,g=progs[i],spans=[...R.querySelectorAll(`[data-prog="${i}"] span`)];b.textContent='Stop';const ev=progEvents(g.boxes,a.unit);const ok=await play(ev,a.bpm,{beat:k=>{const n=Math.floor(k/a.unit);spans.forEach((s,j)=>s.style.background=j===n?'var(--soft)':'')}});spans.forEach(s=>s.style.background='');b.textContent='Hear it'});
  R.querySelectorAll('[data-ch]').forEach(s=>{const f=e=>{e.stopPropagation();hush();const [r,mn]=s.dataset.ch.split(',').map(Number),root=60+r;play([{m:48+r,t:0,d:2,v:.6,h:'L'},...[root,root+(mn?3:4),root+7].map(m=>({m,t:0,d:2,v:.5}))],80)};s.onclick=f;s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f(e)}}});
  R.querySelectorAll('#txsl [data-rot]').forEach(d=>{const f=()=>{stopAll();pickLoop(a,a.pi,(a.rot+ +d.dataset.rot)%lp.boxes.length);show().then(()=>document.getElementById('txsl')?.scrollIntoView({block:'center'}))};d.onclick=f;d.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}}});
  const firstBeat=a.bars.length?a.bars[0].beat:0;
  const follow=tSec=>{if(!osmd||!osmd.cursor)return;const ts=(a.G.bOf(tSec)-firstBeat)/4;try{const it=osmd.cursor.iterator;let guard=0;while(!it.EndReached&&it.currentTimeStamp.RealValue<ts-1e-6&&guard++<64)osmd.cursor.next();osmd.cursor.show()}catch(e){}};
  const cursorReset=()=>{if(osmd&&osmd.cursor)try{osmd.cursor.reset();osmd.cursor.show()}catch(e){}};
  document.getElementById('txpt').onclick=async()=>{if(playing==='tx'){stopAll();return}stopAll();playing='tx';document.getElementById('txpt').textContent='Stop';cursorReset();fallStart();
   const bpm=Math.max(20,Math.round(a.bpm*rate)),b=60/bpm,b00=a.G.bOf(0);const ev=shown(a).filter(n=>hearHand==='B'||hand(n)===hearHand).map(n=>{const s=a.G.bOf(n.t);return {m:n.m,t:s-b00,d:Math.max(.25,a.G.bOf(n.t+n.d)-s),v:Math.min(1,.35+n.a*.6),h:hand(n)==='L'?'L':undefined}});
   let anchor=null;const beat=i=>{anchor={i,t:performance.now()}};
   const draw=()=>{if(playing!=='tx')return;if(anchor){const beats=anchor.i+(performance.now()-anchor.t)/1000/b,tSec=a.G.tOf(beats+b00);fallDraw(a,tSec,4*a.beat/rate);roll(cv,a,tSec);follow(tSec)}fallRaf=requestAnimationFrame(draw)};draw();
   await play(ev,bpm,{beat});if(playing==='tx')stopAll();roll(cv,a)};
  document.getElementById('txpo').onclick=()=>{if(playing==='orig'){stopAll();return}stopAll();playing='orig';document.getElementById('txpo').textContent='Stop';cursorReset();fallStart();src=new Audio(srcUrl);src.playbackRate=rate;src.play();
   const draw=()=>{if(playing!=='orig'||!src)return;if(src.ended){stopAll();roll(cv,a);return}const tSec=src.currentTime;fallDraw(a,tSec,4*a.beat/rate);roll(cv,a,tSec);follow(tSec);litFrom(a,tSec);fallRaf=requestAnimationFrame(draw)};draw()};
  const hb=document.getElementById('txh');if(hb)hb.onclick=async()=>{stopAll();const ev=loopEvents(a);await play(ev,a.bpm,{beat:i=>{const n=Math.floor(i/a.unit);document.querySelectorAll('#txsl>div').forEach((d,j)=>d.classList.toggle('now',j===n))}});document.querySelectorAll('#txsl>div').forEach(d=>d.classList.remove('now'))};
  document.getElementById('txd').onclick=()=>download(midiFile(a),(a.title||'transcription')+'.mid');
  document.getElementById('txx').onclick=()=>download(new Blob([xml],{type:'application/vnd.recordare.musicxml+xml'}),(a.title||'transcription')+'.musicxml');
  const sv=document.getElementById('txsave');if(sv)sv.onclick=()=>{const t=document.getElementById('txn').value.trim()||a.title||'My recording';const proj=a.yt&&PROJ.some(x=>x.id===a.yt.song)&&(!S.songs['m'+a.yt.song]||S.songs['m'+a.yt.song].gone||S.songs['m'+a.yt.song].tx),mine=a.yt&&S.songs[a.yt.song]?.find&&!S.songs[a.yt.song].gone?S.songs[a.yt.song]:null,id=proj?'m'+a.yt.song:mine?a.yt.song:'x'+Date.now().toString(36),h=key.home,tr=h>6?h-12:h,keyStr=key.minor?wordName(h,key)+', resting on '+wordName(key.tonic,key)+' minor':wordName(h,key);
   const others=progs.map((g,i)=>`${LAB[i]||'?'} (${g.count}×): ${degOrNear(g.boxes,key).map(degLabel).join(' ')} = ${g.boxes.map(x=>chordName(x,key)).join(', ')}`).join('; ');
   S.songs[id]={id,t,url:a.yt?.v?'https://www.youtube.com/watch?v='+a.yt.v:mine?.url||'',...(mine?{find:1}:{}),...(a.yt?{rec:a.savedId}:{}),home:h,l:lp.deg,key:keyStr,tr,bpm:a.bpm,bp:a.unit,by:mine?.by?mine.by:a.yt?'Heard by the app from the video':'Transcribed from your recording by the app',n:'Transcribed. Key '+kn+', '+a.bpm+' beats a minute. Shape: '+a.shape.join(' ')+'. Progressions: '+others,at:Date.now(),tx:1};saveSong(id);
   const p=P();p.mel=p.mel||{};p.mel[id]=a.mel.map(([m,q])=>[m,q]);save();if(lastFile&&!a.yt)putRec({id,blob:lastFile,title:t,notes:a.notes,eng:a.eng,opt:{...(a.grid?{grid:a.grid,seq:a.seq}:{bpm:a.bpm,down:a.down}),key:fk},pi:a.pi,rot:a.rot,an:slim(a),...(a.mic?{mic:1}:{}),at:Date.now(),song:1}).catch(()=>{});keepRec({song:1,title:t});if(quietSave){quietSave=false;sv.outerHTML=`<button data-go="song" data-a="${id}">Learn it in seven steps</button>`;const d=document.getElementById('txdone');if(d)d.textContent='Saved in Songs, under “Your own”.';return}stopAll();go('song',id)}}}
function litFrom(a,tSec){lit.clear();litL.clear();for(const n of a.notes){if(n.t<=tSec&&n.t+n.d*.9>tSec)(hand(n)==='L'?litL:lit).set(n.m,1)}paint()}
function progEvents(boxes,unit){const ev=[];boxes.forEach((x,i)=>{const tb=i*unit,root=60+x.r,tones=[root,root+(x.minor?3:4),root+7],bs=48+x.r;ev.push({m:bs,t:tb,d:unit,v:.6,h:'L'});for(let k=0;k<unit;k+=2)tones.forEach(m=>ev.push({m,t:tb+k,d:Math.min(2,unit-k)*.95,v:.45}))});return ev}
function loopEvents(a){const ev=progEvents(a.loop.boxes,a.unit);a.mel.forEach(([m,q],i)=>ev.push({m,t:q,d:Math.max(.5,(a.mel[i+1]?a.mel[i+1][1]:q+1)-q)*.9,v:.8}));return ev}
function download(blob,name){const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
SCREENS.tx=page;
const go0=go;go=function(v,...a){if(view==='tx'&&v!=='tx')stopAll();return go0(v,...a)};
window.TX={hear,spellPc,set every(v){every=v},library,forSong,openRec,rank,wav,open(q){pending=q;go('tx')},chordShort,pcName,playAlong,analyse,pickLoop,degreeOf,nearestDegree,detectNotes,toMono22k,loadBP,musicXML,clean,get A(){return A},get src(){return src}};
})();
