/* Transcribe a recording inside Play by ear.
   Chords, key, beat and bars come from the sound itself (chords.js: chromagram, beat tracking, smoothed chord choice).
   Notes for the score, the falling notes and the tune come from Spotify's Basic Pitch model (Apache 2.0, bp/bp.js).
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
function spellPc(pc,key){const h=key.home,iv=(pc-h+12)%12,hl=LETTERS.indexOf((sharpKey(key)?SHARP:NAME)[h][0]);let deg=SCALE.indexOf(iv);if(deg<0)deg={1:1,3:2,6:3,8:key.minor?4:5,10:6}[iv];const li=(hl+deg)%7,letter=LETTERS[li];const alter=(pc-NATPC[li]+18)%12-6;return {letter,alter}}
const ACCS={'-2':'𝄫','-1':'♭','0':'','1':'♯','2':'𝄪'},ACCW={'-2':' double flat','-1':' flat','0':'','1':' sharp','2':' double sharp'};
function pcName(pc,key){const s=spellPc(pc,key);return s.letter+ACCS[s.alter]}
function wordName(pc,key){const s=spellPc(pc,key);return s.letter+ACCW[s.alter]}
function chordName(c,key){return pcName(c.r,key)+(c.minor?' minor':'')}
function chordShort(c,key){return pcName(c.r,key)+(c.minor?'m':'')}
function degreeOf(c,key){const iv=(c.r-key.home+12)%12,M={0:1,2:2,4:3,5:4,7:5,9:6};if(!c.minor&&iv===4)return 13;if(c.minor&&[2,4,9].includes(iv))return M[iv];if(!c.minor&&[0,5,7].includes(iv))return M[iv];return null}
function nearestDegree(c,key,prev){const iv=(c.r-key.home+12)%12,byRoot={0:1,2:2,4:c.minor?3:13,5:4,7:5,9:6};if(byRoot[iv]!=null)return byRoot[iv];if(iv===11)return 5;if(iv===10)return 5;if(iv===8)return 4;const tones=[c.r,(c.r+(c.minor?3:4))%12,(c.r+7)%12];let best=null;for(const d of [1,2,3,13,4,5,6]){const dv={1:0,2:2,3:4,13:4,4:5,5:7,6:9}[d],mn=[2,3,6].includes(d),r=(key.home+dv)%12,tt=[r,(r+(mn?3:4))%12,(r+7)%12];let s=tt.filter(x=>tones.includes(x)).length+(d===prev?.1:0);if(!best||s>best.s)best={d,s}}return best.d}
function degLabel(d){return d===13?'3 major':String(d)}
const degOrNear=(boxes,key)=>boxes.map((x,i,arr)=>{const d=degreeOf(x,key);return d!==null?d:nearestDegree(x,key,i?degreeOf(arr[i-1],key):1)});
const LAB='ABCDEFGHJKLMNPQRSTUVWXYZ';
/* ---------- analysis ---------- */
function analyse(audio,len,notes,opt={}){const ch=CH.analyse(audio,opt);const key=ch.key,G=grid(ch.times);const unit=ch.bars.some(x=>x.beats===2)?2:4;const st=CH.structure(ch.bars,unit);
 // a phrase that sits on one chord is a vamp, not a progression: list it after the real ones
 const distinct=g=>new Set(g.boxes.map(x=>x.r+(x.minor?'m':''))).size;st.progressions.sort((x,y)=>((distinct(y)>1)-(distinct(x)>1))||y.count-x.count||x.where[0]-y.where[0]);
 const a={audio,len,notes,key,bpm:Math.round(ch.bpm),beat:ch.beat,times:ch.times,down:ch.down,bars:ch.bars,unit,st,G,pi:0,rot:0};
 a.shape=st.phrases.map(p=>{const gi=st.progressions.findIndex(g=>g.key===p.key);return LAB[gi]||'?'});
 pickLoop(a,0,0);return a}
function pickLoop(a,pi,rot){a.pi=pi;a.rot=rot;const g=a.st.progressions[pi];if(!g){a.loop=null;a.mel=[];return}const L=g.boxes.length;const boxes=g.boxes.map((_,i)=>g.boxes[(i+rot)%L]);
 // the loudest time the phrase comes round, for the tune on top
 const occ=g.where.map(ph=>{const start=a.st.phrases[ph].start+rot,bx=a.st.boxes[start],b0=bx?a.G.bOf(bx.t):0,b1=b0+L*a.unit,t0=a.G.tOf(b0),t1=a.G.tOf(b1);return {b0,b1,t0,t1,en:a.notes.filter(n=>n.m>=60&&n.t>=t0&&n.t<t1).reduce((s,n)=>s+n.a*n.d,0)}}).sort((x,y)=>y.en-x.en)[0];
 const mel=[];if(occ){const hi=a.notes.filter(n=>n.m>=60&&n.t>=occ.t0-.1&&n.t<occ.t1),aMax=Math.max(.001,amax(hi,n=>n.a));
  hi.filter(n=>n.a>.3*aMax).forEach(n=>{const q=Math.round((a.G.bOf(n.t)-occ.b0)*2)/2;if(q<0||q>=L*a.unit)return;const other=hi.find(o=>o!==n&&o.t<n.t+n.d*.5&&o.t+o.d>n.t+.02&&o.m>n.m&&o.a>.7*n.a);if(other)return;const last=mel[mel.length-1];if(last&&last[1]===q){if(n.a>last[2]){last[0]=n.m;last[2]=n.a;last[3]=n.t+n.d}return}if(last&&last[0]===n.m&&q-last[1]<=1&&last[3]>n.t-.12*a.beat){last[3]=Math.max(last[3],n.t+n.d);return}mel.push([n.m,q,n.a,n.t+n.d])})}
 a.loop={boxes,deg:degOrNear(boxes,a.key),count:g.count,occ};a.mel=mel.map(([m,q])=>[m,q])}
/* ---------- MusicXML ---------- */
const PIECES=[[16,'whole',0],[12,'half',1],[8,'half',0],[6,'quarter',1],[4,'quarter',0],[3,'eighth',1],[2,'eighth',0],[1,'16th',0]];
function pieces(n){const out=[];while(n>0){const p=PIECES.find(([v])=>v<=n);out.push(p);n-=p[0]}return out}
function spell(m,key){const s=spellPc(pcOf(m),key);const nat=m-s.alter;const oct=Math.floor(nat/12)-1;return {step:s.letter,alter:s.alter,oct}}
function musicXML(a,title){const key=a.key,div=4,BAR=16,fifths=FIFTHS[key.home]??0;const xmlEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const firstBeat=a.bars.length?a.bars[0].beat:0,nBars=Math.max(1,Math.ceil((a.G.bOf(a.len)-firstBeat)/4));
 const q=n=>{const b0=a.G.bOf(n.t),b1=a.G.bOf(n.t+n.d);return {s:Math.round((b0-firstBeat)*div),d:Math.max(1,Math.round((b1-b0)*div)),m:n.m}};
 const hands=[a.notes.filter(n=>n.m>=60).map(q).filter(n=>n.s>=0),a.notes.filter(n=>n.m<60).map(q).filter(n=>n.s>=0)];
 const chordAt=[];a.bars.forEach(x=>chordAt[x.beat-firstBeat]=x);
 let out=`<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd"><score-partwise version="4.0"><work><work-title>${xmlEsc(title)}</work-title></work><identification><encoding><software>Play by ear</software></encoding></identification><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">`;
 for(let bar=0;bar<nBars;bar++){const b0=bar*BAR,b1=b0+BAR;out+=`<measure number="${bar+1}">`;
  if(bar===0)out+=`<attributes><divisions>${div}</divisions><key><fifths>${fifths}</fifths><mode>${key.minor?'minor':'major'}</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes><direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${a.bpm}</per-minute></metronome></direction-type><sound tempo="${a.bpm}"/></direction>`;
  hands.forEach((H,hi)=>{const staff=hi+1,voice=hi+1;const inBar=H.filter(n=>n.s>=b0&&n.s<b1);const starts=[...new Set(inBar.map(n=>n.s))].sort((x,y)=>x-y);let pos=b0;const emitted=new Set();
   const harmony=tick=>{const c=chordAt[tick/div];if(hi===0&&c&&!emitted.has(tick)){emitted.add(tick);const sp=spellPc(c.r,key);return `<harmony><root><root-step>${sp.letter}</root-step>${sp.alter?`<root-alter>${sp.alter}</root-alter>`:''}</root><kind>${c.minor?'minor':'major'}</kind></harmony>`}return ''};
   const harmUpTo=(from,to)=>{let s='';for(let t=from;t<=to;t++)if(t%div===0&&t<b1)s+=harmony(t);return s};
   const rest=n=>pieces(n).map(([v,type,dot])=>`<note><rest/><duration>${v}</duration><voice>${voice}</voice><type>${type}</type>${dot?'<dot/>':''}<staff>${staff}</staff></note>`).join('');
   starts.forEach((s,si)=>{if(s>pos){out+=harmUpTo(pos,s-1);out+=rest(s-pos);pos=s}
    out+=harmUpTo(s,s);
    const group=inBar.filter(n=>n.s===s).sort((x,y)=>x.m-y.m),next=starts[si+1]??b1,dur=Math.max(1,Math.min(next-s,b1-s,amax(group,n=>n.d)));
    const cuts=[];for(let tk=s+1;tk<s+dur;tk++)if(tk%div===0&&chordAt[tk/div])cuts.push(tk);const segs=[];let from=s;for(const c of [...cuts,s+dur]){if(c>from)segs.push([from,c-from]);from=c}
    const ps=[];segs.forEach(([st,ln],gi)=>{if(gi>0)ps.push(['H',st]);pieces(ln).forEach(x=>ps.push(x))});const nNotes=ps.filter(x=>x[0]!=='H').length;let pi=0;
    ps.forEach(x=>{if(x[0]==='H'){out+=harmony(x[1]);return}const [v,type,dot]=x;group.forEach((n,ni)=>{const sp=spell(n.m,key);out+=`<note>${ni?'<chord/>':''}<pitch><step>${sp.step}</step>${sp.alter?`<alter>${sp.alter}</alter>`:''}<octave>${sp.oct}</octave></pitch><duration>${v}</duration>${nNotes>1&&pi<nNotes-1?'<tie type="start"/>':''}${nNotes>1&&pi>0?'<tie type="stop"/>':''}<voice>${voice}</voice><type>${type}</type>${dot?'<dot/>':''}<staff>${staff}</staff>${nNotes>1?`<notations>${pi>0?'<tied type="stop"/>':''}${pi<nNotes-1?'<tied type="start"/>':''}</notations>`:''}</note>`});pi++});pos=s+dur});
   if(pos<b1){out+=harmUpTo(pos,b1-1);out+=rest(b1-pos)}
   if(hi===0)out+=`<backup><duration>${BAR}</duration></backup>`});
  out+='</measure>'}
 return out+'</part></score-partwise>'}
function midiFile(a){const {Midi}=BP;const m=new Midi();m.header.setTempo(a.bpm);const L=m.addTrack(),R=m.addTrack();L.name='Left hand';R.name='Right hand';a.notes.forEach(n=>(n.m<60?L:R).addNote({midi:n.m,time:n.t,duration:n.d,velocity:Math.min(1,n.a)}));return new Blob([m.toArray()],{type:'audio/midi'})}
/* ---------- drawing ---------- */
const isBarStart=(a,bar)=>bar.beats===4||(bar.beat-a.down)%4===0;
function roll(cv,a,at){const W=cv.width=cv.clientWidth*devicePixelRatio,H=cv.height=cv.clientHeight*devicePixelRatio,g=cv.getContext('2d'),lo=Math.max(24,amin(a.notes,n=>n.m)-1),hi=Math.min(96,amax(a.notes,n=>n.m)+1),px=W/a.len,py=H/(hi-lo+1);g.clearRect(0,0,W,H);
 g.fillStyle='#e4ecf5';for(let m=lo;m<=hi;m++)if([1,3,6,8,10].includes(pcOf(m)))g.fillRect(0,H-(m-lo+1)*py,W,py);
 g.strokeStyle='rgba(15,36,56,.25)';g.lineWidth=1;g.font=`${10*devicePixelRatio}px "Instrument Sans",sans-serif`;a.bars.forEach(bar=>{if(!isBarStart(a,bar))return;g.beginPath();g.moveTo(bar.t*px,0);g.lineTo(bar.t*px,H);g.stroke();g.fillStyle='rgba(15,36,56,.7)';g.fillText(chordShort(bar,a.key),bar.t*px+2,10*devicePixelRatio)});
 const line=H-(60-lo)*py;g.strokeStyle='#cf5a33';g.setLineDash([4,4]);g.beginPath();g.moveTo(0,line);g.lineTo(W,line);g.stroke();g.setLineDash([]);
 a.notes.forEach(n=>{g.fillStyle=n.m<60?'#4f9bd9':'#b8740a';g.globalAlpha=.45+.55*Math.min(1,n.a);g.fillRect(n.t*px,H-(n.m-lo+1)*py,Math.max(2,n.d*px),Math.max(2,py-1))});g.globalAlpha=1;
 if(at!=null){g.strokeStyle='#1d5a86';g.lineWidth=2*devicePixelRatio;g.beginPath();g.moveTo(at*px,0);g.lineTo(at*px,H);g.stroke()}}
let fallCv=null,fallRaf=0;
function fallStart(){if(!fallCv){fallCv=document.createElement('canvas');fallCv.id='txfall';fallCv.style.cssText='position:fixed;pointer-events:none;z-index:30;border-radius:12px 12px 0 0;background:rgba(15,29,43,.92)';document.body.appendChild(fallCv)}fallCv.style.display='block'}
function fallStop(){cancelAnimationFrame(fallRaf);if(fallCv)fallCv.style.display='none';lit.clear();litL.clear();paint()}
function fallDraw(a,tSec,secAhead){const dock=document.getElementById('dock'),kbEl=document.getElementById('kb');if(!dock||dock.hidden||!fallCv||!kbEl)return;const kb=kbEl.getBoundingClientRect(),dr=dock.getBoundingClientRect(),h=Math.min(260,Math.max(140,dr.top*.45));
 fallCv.style.left=kb.left+'px';fallCv.style.width=kb.width+'px';fallCv.style.top=(dr.top-h)+'px';fallCv.style.height=h+'px';const W=fallCv.width=Math.round(kb.width*devicePixelRatio),H=fallCv.height=Math.round(h*devicePixelRatio),g=fallCv.getContext('2d');g.clearRect(0,0,W,H);
 const pps=H/secAhead;g.font=`${11*devicePixelRatio}px "Instrument Sans",sans-serif`;
 a.bars.forEach(bar=>{if(!isBarStart(a,bar))return;const y=H-(bar.t-tSec)*pps;if(y<0||y>H)return;g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();g.fillStyle='rgba(255,255,255,.75)';g.textAlign='left';g.fillText(chordShort(bar,a.key),6*devicePixelRatio,y-4*devicePixelRatio)});
 for(const n of a.notes){const y1=H-(n.t-tSec)*pps,y0=H-(n.t+n.d-tSec)*pps;if(y0>H||y1<0)continue;const k=KE[Math.min(HI,Math.max(LO,n.m))];if(!k)continue;const r=k.getBoundingClientRect(),x=(r.left-kb.left)*devicePixelRatio,w=r.width*devicePixelRatio,black=[1,3,6,8,10].includes(pcOf(n.m));g.fillStyle=n.m<60?'#4f9bd9':'#f2b552';g.globalAlpha=n.m<LO||n.m>HI?.35:.9;const pad=(black?1:2)*devicePixelRatio;rr(g,x+pad,Math.max(0,y0),w-2*pad,Math.min(H,y1)-Math.max(0,y0),4*devicePixelRatio);g.fill();g.globalAlpha=1}}
function rr(g,x,y,w,h,r){if(h<1)h=1;r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
/* ---------- the page ---------- */
let A=null,src=null,srcUrl=null,rec=null,stream=null,osmd=null,rate=1,playing=null;
function stopAll(){hush();if(src){src.pause();src=null}playing=null;fallStop();if(osmd&&osmd.cursor)try{osmd.cursor.hide()}catch(e){}const b=document.getElementById('txpt');if(b)b.textContent='Play the transcription';const o=document.getElementById('txpo');if(o)o.textContent='Play the original'}
function page(){A=null;stopAll();
 const canTab=!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia);
 V.innerHTML=`<h1>Transcribe a recording</h1><p>Give the app a recording and it listens the way you are learning to: it finds the beat and the key, hears the chord under every bar from the harmonic colour of the sound, works out which progressions repeat and how the song is built from them, and picks out the notes for a score and for the tune on top. Then it plays it back with falling notes on the keyboard, and saves the progression you choose as one of your songs, so that it joins the usual seven steps.</p>
 <p><b>What to expect.</b> The chords and the key are read from the whole sound, so they hold up on full band recordings as well as on piano covers. The written-out notes are a different matter: on a full mix the note detector hears a cloud, so the score and the tune are reliable for a piano or a solo instrument and only a sketch for a band. Treat everything as a good first draft, and trust your ears over the app where they disagree.</p>
 <h2>1. Choose the recording</h2>
 <div class="row"><label style="display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:12px;cursor:pointer;background:var(--act);color:#fff;font-weight:700">Upload an audio file<input type="file" id="txf" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" style="display:none"></label><button id="txm">Record through the microphone</button>${canTab?'<button id="txt">Record a browser tab</button>':''}</div>
 <p class="mut sm">MP3, M4A, WAV, OGG or FLAC, up to seven minutes. ${canTab?'To transcribe a YouTube or streaming track on this computer, paste its link below and open it, then press “Record a browser tab”, choose that tab and tick “Share tab audio”. Press play there, and stop the recording here when the song ends.':'On a phone or tablet the browser cannot record another app, so play the song on a speaker nearby and use the microphone.'}</p>
 ${canTab?'<div class="row"><input type="url" id="txu" placeholder="https://music.youtube.com/watch?v=…" style="flex:1;min-width:240px;min-height:46px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;color:inherit;background:var(--panel)"><button id="txo">Open the link in a new tab</button></div>':''}
 <div id="txs" role="status" style="margin-top:10px;min-height:1.5em"></div><div id="txp" style="height:8px;background:var(--soft);border-radius:4px;overflow:hidden;display:none"><div id="txb" style="height:100%;width:0;background:var(--act);transition:width .3s"></div></div>
 <div id="txr"></div>`;
 const say=t=>{const e=document.getElementById('txs');if(e)e.innerHTML=t};
 const fileIn=document.getElementById('txf');fileIn.onchange=()=>{if(fileIn.files[0])run(fileIn.files[0],fileIn.files[0].name.replace(/\.[^.]+$/,''))};
 const o=document.getElementById('txo');if(o)o.onclick=()=>{const u=(document.getElementById('txu').value||'').trim();if(!/^https:\/\/(www\.|music\.|m\.)?(youtube\.com|youtu\.be)\//.test(u)){say('Paste a YouTube or YouTube Music link first.');return}window.open(u,'_blank','noopener')};
 const startRec=async(getStream,label)=>{try{stream=await getStream()}catch(e){say('The browser did not allow that. '+(e.message||''));return}
  const tracks=stream.getAudioTracks();if(!tracks.length){say('That source has no sound. For a browser tab, tick “Share tab audio” when you choose it.');stream.getTracks().forEach(t=>t.stop());return}
  stream.getVideoTracks().forEach(t=>t.stop());const ms=new MediaStream(tracks);rec=new MediaRecorder(ms);const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);const t0=Date.now();
  const tick=setInterval(()=>{if(rec&&rec.state==='recording'){say(`Recording ${label}: ${Math.round((Date.now()-t0)/1000)} s. <button id="txstop" class="go">Stop and transcribe</button>`);const b=document.getElementById('txstop');if(b)b.onclick=()=>rec.stop()}},500);
  rec.onstop=()=>{clearInterval(tick);tracks.forEach(t=>t.stop());const blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});rec=null;if(Date.now()-t0<4000){say('That recording was too short. Try again and let the song play.');return}run(blob,'Recording '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))};
  rec.start(1000);say(`Recording ${label}… <button id="txstop" class="go">Stop and transcribe</button>`);document.getElementById('txstop').onclick=()=>rec.stop()};
 document.getElementById('txm').onclick=()=>startRec(()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}),'from the microphone');
 const tb=document.getElementById('txt');if(tb)tb.onclick=()=>startRec(()=>navigator.mediaDevices.getDisplayMedia({video:true,audio:true,selfBrowserSurface:'exclude',systemAudio:'include'}),'the tab');
 async function run(file,title){stopAll();const prog=document.getElementById('txp'),bar=document.getElementById('txb');prog.style.display='block';bar.style.width='2%';document.getElementById('txr').innerHTML='';
  try{say('Reading the recording…');audio();const ab=await file.arrayBuffer();const buf=await ac.decodeAudioData(ab.slice(0));if(buf.duration>420){say('That recording is longer than seven minutes. Please trim it, or record just the part you want to learn.');prog.style.display='none';return}
   if(srcUrl)URL.revokeObjectURL(srcUrl);srcUrl=URL.createObjectURL(file);
   const data=await toMono22k(buf);
   say('Loading the note-detection model (about 2 MB, once)…');await loadBP();say(`Listening for notes in ${esc(title)}. A three-minute song takes about a minute on a computer and a few minutes on a tablet.`);
   const notes=await detectNotes(data,p=>{bar.style.width=(5+p*85)+'%'});
   bar.style.width='92%';say('Finding the beat, the key and the chords…');await new Promise(r=>setTimeout(r,30));
   A=analyse(data,buf.duration,notes);A.title=title;
   say('Writing the score…');await loadOSMD();bar.style.width='100%';setTimeout(()=>prog.style.display='none',600);say('');await show()}catch(e){console.error(e);say('Something went wrong: '+(e.message||e)+'. Try an MP3 or WAV file.');prog.style.display='none'}}
 async function show(){const a=A,key=a.key,R=document.getElementById('txr'),kn=key.minor?pcName(key.tonic,key)+' minor':pcName(key.home,key)+' major',homeN=pcName(key.home,key),k2=key.second,k2n=k2?(k2.minor?pcName(k2.tonic,k2)+' minor':pcName(k2.home,k2)+' major'):'',close2=k2&&!key.forced&&key.s-k2.s<.06&&!(k2.home===key.home&&k2.minor===key.minor);
  const lp=a.loop,progs=a.st.progressions;
  const outside=lp?lp.boxes.map((x,i)=>degreeOf(x,key)===null?`${chordName(x,key)} is outside the key, so box ${i+1} is written as chord ${degLabel(lp.deg[i])}, its nearest relative.`:'').filter(Boolean):[];
  R.innerHTML=`<h2>2. What the app heard</h2>
  <div class="item"><p><b>Key: ${kn}.</b> ${key.minor?`A minor key keeps its partner major’s numbers, so the chords are numbered from ${homeN}, and the music rests on chord 6, ${pcName(key.tonic,key)} minor.`:`The chords are numbered from ${homeN}, so chord 1 is ${homeN}.`}${close2?` It was a close call with ${k2n}: <button id="txk2" style="min-height:36px;padding:2px 10px">Call it ${k2n} instead</button>`:''} <b>Speed:</b> ${a.bpm} beats a minute, measured from the recording, counted in fours (the app assumes four beats to a bar). <b>Notes picked out:</b> ${a.notes.length}, over ${Math.round(a.len)} seconds.</p>
  <p class="mut sm">If the speed looks like half or double what you would count, that is the usual slip of a beat tracker. Use the buttons to correct it; the app then works the bars and chords out again at the new speed.</p><div class="row"><button id="txhalf">Half the speed</button><button id="txdbl">Double the speed</button><button id="txshift">Move the bar line one beat</button></div></div>
  <h2>3. The chords, as a by-ear player hears them</h2>
  <p>The song’s shape in four-bar phrases: <b style="letter-spacing:.15em">${a.shape.join(' ')}</b>. Each letter is one progression; the same letter means the same chords again.</p>
  <div class="list">${progs.map((g,i)=>{const deg=degOrNear(g.boxes,key);return `<div class="item" ${i===a.pi?'style="border:2px solid var(--act)"':''}><b>${LAB[i]||'?'}: ${g.count>1?`comes round ${g.count} times`:'heard once'}</b><p style="margin:6px 0 0" data-prog="${i}">${g.boxes.map((x,j)=>`<span role="button" tabindex="0" data-ch="${x.r},${x.minor?1:0}" title="Tap to hear this chord" style="display:inline-block;min-width:54px;text-align:center;margin:2px 4px 2px 0;padding:4px 2px;border-radius:8px;cursor:pointer"><b style="font-size:20px">${degLabel(deg[j])}</b><br><small>${chordName(x,key)}</small></span>`).join('')}</p><div class="end"><button data-hear="${i}">Hear it</button>${i!==a.pi?`<button data-pi="${i}">Learn this one</button>`:''}</div></div>`}).join('')}</div>
  <p class="mut sm">“Hear it” plays the progression the way the song pages do, <span class="lh">root in the left hand</span> and the chord in root position on top, at the song’s speed. Tap any chord to hear it on its own.</p>
  ${lp?`<h3>The loop you will learn: ${LAB[a.pi]}</h3><p class="mut sm">${a.unit} beats in each box. Tap a box to make it the first one, because the app cannot tell where a phrase begins as surely as your ear can; most songs start their loop on chord 1 or on chord 6.</p>
  <div class="slots" id="txsl">${lp.boxes.map((x,i)=>`<div data-rot="${i}" role="button" tabindex="0" style="cursor:pointer">${degLabel(lp.deg[i])}<small>${chordName(x,key)}</small></div>`).join('')}</div>
  ${outside.length?`<p class="mut sm">${outside.join(' ')}</p>`:''}
  <div class="row"><button id="txh">Hear the loop as the song pages play it</button></div><p class="mut sm"><span class="lh">The root of each chord in the left hand</span>, the chord in root position, and on top the <span class="rh">highest notes picked out above middle C</span> in the loudest time this phrase comes round${a.mel.length?` (${a.mel.length} notes)`:' (none clear enough to keep)'}. That is often the tune and sometimes the top of the accompaniment, so check it by ear.</p>`:'<p class="mut">No repeated phrase was found, so there is no loop to save yet.</p>'}
  <h2>4. The score</h2><p class="mut sm">Chord names sit over the bars. The score is written as if the <span class="rh">right hand</span> plays everything from middle C up and the <span class="lh">left hand</span> everything below it, so swap hands where that feels wrong. Notes are rounded to the nearest sixteenth and cut where the next note in that hand begins, so some rhythms look busier, and some held notes shorter, than they sound. Anything before the first full bar is left out of the score but kept in the MIDI file.</p>
  <div class="row" style="align-items:center"><button class="go" id="txpt">Play the transcription</button><button id="txpo">Play the original</button><label for="txsp" style="margin:0 0 0 8px">Speed</label><input type="range" id="txsp" min="40" max="120" value="${Math.round(rate*100)}" step="5" style="width:160px"><b id="txspv">${Math.round(rate*100)}%</b></div>
  <div id="txscore" style="background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px;overflow:auto;max-height:70vh"></div>
  <h3>Piano roll</h3><p class="mut sm"><span class="lh">Blue</span> notes sit below middle C and belong to the left hand; <span class="rh">amber</span> notes sit above it. The dashed line is middle C, the thin lines are bars, and the chord the app heard is written at each bar.</p><canvas id="txc" style="width:100%;height:220px;border:1px solid var(--line);border-radius:10px;background:var(--panel)"></canvas>
  <h3>Every bar</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${a.bars.map(x=>`<span style="border:1px solid var(--line);border-radius:8px;padding:4px 8px;font-size:14px;background:var(--panel)" title="${Math.round(x.t)} s">${chordName(x,key)}${x.beats<4?' <small class="mut">½</small>':''}</span>`).join('')}</div>
  <h2>5. Keep it</h2><div class="row"><input type="text" id="txn" value="${esc(a.title)}" maxlength="80" style="flex:1;min-width:200px;min-height:46px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;color:inherit;background:var(--panel)" aria-label="Song name">${lp?'<button class="go" id="txsave">Save as one of my songs</button>':''}<button id="txd">Download MIDI</button><button id="txx">Download MusicXML</button></div><p class="mut sm">Saved, it appears under Songs with the usual seven steps, in this key, at this speed, with the chosen loop and the notes picked out on top already recorded for step 7, where you can replace them. The other progressions are kept in the song’s notes. MusicXML opens in MuseScore and most notation apps.</p>`;
  const cv=document.getElementById('txc');roll(cv,a);
  const xml=musicXML(a,a.title);try{osmd=new opensheetmusicdisplay.OpenSheetMusicDisplay(document.getElementById('txscore'),{autoResize:true,drawTitle:false,drawPartNames:false,drawingParameters:'compacttight'});await osmd.load(xml);osmd.render();osmd.cursor.hide()}catch(e){console.error(e);document.getElementById('txscore').innerHTML='<p class="mut">The score could not be drawn for this recording. The MIDI and MusicXML downloads still work.</p>';osmd=null}
  const spEl=document.getElementById('txsp');spEl.oninput=()=>{rate=+spEl.value/100;document.getElementById('txspv').textContent=spEl.value+'%';if(src)src.playbackRate=rate};
  const reanalyse=force=>{stopAll();const n=analyse(a.audio,a.len,a.notes,force);n.title=a.title;A=n;show()};
  const fk=key.forced?{tonic:key.tonic,minor:key.minor}:null;document.getElementById('txhalf').onclick=()=>reanalyse({bpm:a.bpm/2,key:fk});document.getElementById('txdbl').onclick=()=>reanalyse({bpm:a.bpm*2,key:fk});document.getElementById('txshift').onclick=()=>reanalyse({bpm:a.bpm,down:(a.down+1)%4,key:fk});const kb2=document.getElementById('txk2');if(kb2)kb2.onclick=()=>reanalyse({bpm:a.bpm,down:a.down,key:{tonic:k2.tonic,minor:k2.minor}});
  R.querySelectorAll('[data-pi]').forEach(b=>b.onclick=()=>{stopAll();pickLoop(a,+b.dataset.pi,0);show()});
  R.querySelectorAll('[data-hear]').forEach(b=>b.onclick=async()=>{stopAll();const i=+b.dataset.hear,g=progs[i],spans=[...R.querySelectorAll(`[data-prog="${i}"] span`)];b.textContent='Stop';const ev=progEvents(g.boxes,a.unit);const ok=await play(ev,a.bpm,{beat:k=>{const n=Math.floor(k/a.unit);spans.forEach((s,j)=>s.style.background=j===n?'var(--soft)':'')}});spans.forEach(s=>s.style.background='');b.textContent='Hear it'});
  R.querySelectorAll('[data-ch]').forEach(s=>{const f=e=>{e.stopPropagation();hush();const [r,mn]=s.dataset.ch.split(',').map(Number),root=60+r;play([{m:48+r,t:0,d:2,v:.6,h:'L'},...[root,root+(mn?3:4),root+7].map(m=>({m,t:0,d:2,v:.5}))],80)};s.onclick=f;s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f(e)}}});
  R.querySelectorAll('#txsl [data-rot]').forEach(d=>{const f=()=>{stopAll();pickLoop(a,a.pi,(a.rot+ +d.dataset.rot)%lp.boxes.length);show().then(()=>document.getElementById('txsl')?.scrollIntoView({block:'center'}))};d.onclick=f;d.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}}});
  const firstBeat=a.bars.length?a.bars[0].beat:0;
  const follow=tSec=>{if(!osmd||!osmd.cursor)return;const ts=(a.G.bOf(tSec)-firstBeat)/4;try{const it=osmd.cursor.iterator;let guard=0;while(!it.EndReached&&it.currentTimeStamp.RealValue<ts-1e-6&&guard++<64)osmd.cursor.next();osmd.cursor.show()}catch(e){}};
  const cursorReset=()=>{if(osmd&&osmd.cursor)try{osmd.cursor.reset();osmd.cursor.show()}catch(e){}};
  document.getElementById('txpt').onclick=async()=>{if(playing==='tx'){stopAll();return}stopAll();playing='tx';document.getElementById('txpt').textContent='Stop';cursorReset();fallStart();
   const bpm=Math.max(20,Math.round(a.bpm*rate)),b=60/bpm,b00=a.G.bOf(0);const ev=a.notes.map(n=>{const s=a.G.bOf(n.t);return {m:n.m,t:s-b00,d:Math.max(.25,a.G.bOf(n.t+n.d)-s),v:Math.min(1,.35+n.a*.6),h:n.m<60?'L':undefined}});
   let anchor=null;const beat=i=>{anchor={i,t:performance.now()}};
   const draw=()=>{if(playing!=='tx')return;if(anchor){const beats=anchor.i+(performance.now()-anchor.t)/1000/b,tSec=a.G.tOf(beats+b00);fallDraw(a,tSec,4*a.beat/rate);roll(cv,a,tSec);follow(tSec)}fallRaf=requestAnimationFrame(draw)};draw();
   await play(ev,bpm,{beat});if(playing==='tx')stopAll();roll(cv,a)};
  document.getElementById('txpo').onclick=()=>{if(playing==='orig'){stopAll();return}stopAll();playing='orig';document.getElementById('txpo').textContent='Stop';cursorReset();fallStart();src=new Audio(srcUrl);src.playbackRate=rate;src.play();
   const draw=()=>{if(playing!=='orig'||!src)return;if(src.ended){stopAll();roll(cv,a);return}const tSec=src.currentTime;fallDraw(a,tSec,4*a.beat/rate);roll(cv,a,tSec);follow(tSec);litFrom(a,tSec);fallRaf=requestAnimationFrame(draw)};draw()};
  const hb=document.getElementById('txh');if(hb)hb.onclick=async()=>{stopAll();const ev=loopEvents(a);await play(ev,a.bpm,{beat:i=>{const n=Math.floor(i/a.unit);document.querySelectorAll('#txsl>div').forEach((d,j)=>d.classList.toggle('now',j===n))}});document.querySelectorAll('#txsl>div').forEach(d=>d.classList.remove('now'))};
  document.getElementById('txd').onclick=()=>download(midiFile(a),(a.title||'transcription')+'.mid');
  document.getElementById('txx').onclick=()=>download(new Blob([xml],{type:'application/vnd.recordare.musicxml+xml'}),(a.title||'transcription')+'.musicxml');
  const sv=document.getElementById('txsave');if(sv)sv.onclick=()=>{const t=document.getElementById('txn').value.trim()||a.title||'My recording';const id='x'+Date.now().toString(36),h=key.home,tr=h>6?h-12:h,keyStr=key.minor?wordName(h,key)+', resting on '+wordName(key.tonic,key)+' minor':wordName(h,key);
   const others=progs.map((g,i)=>`${LAB[i]||'?'} (${g.count}×): ${degOrNear(g.boxes,key).map(degLabel).join(' ')} = ${g.boxes.map(x=>chordName(x,key)).join(', ')}`).join('; ');
   S.songs[id]={id,t,url:'',home:h,l:lp.deg,key:keyStr,tr,bpm:a.bpm,bp:a.unit,by:'Transcribed from your recording by the app',n:'Transcribed. Key '+kn+', '+a.bpm+' beats a minute. Shape: '+a.shape.join(' ')+'. Progressions: '+others,at:Date.now(),tx:1};saveSong(id);
   const p=P();p.mel=p.mel||{};p.mel[id]=a.mel.map(([m,q])=>[m,q]);save();stopAll();go('song',id)}}}
function litFrom(a,tSec){lit.clear();litL.clear();for(const n of a.notes){if(n.t<=tSec&&n.t+n.d*.9>tSec)(n.m<60?litL:lit).set(n.m,1)}paint()}
function progEvents(boxes,unit){const ev=[];boxes.forEach((x,i)=>{const tb=i*unit,root=60+x.r,tones=[root,root+(x.minor?3:4),root+7],bs=48+x.r;ev.push({m:bs,t:tb,d:unit,v:.6,h:'L'});for(let k=0;k<unit;k+=2)tones.forEach(m=>ev.push({m,t:tb+k,d:Math.min(2,unit-k)*.95,v:.45}))});return ev}
function loopEvents(a){const ev=progEvents(a.loop.boxes,a.unit);a.mel.forEach(([m,q],i)=>ev.push({m,t:q,d:Math.max(.5,(a.mel[i+1]?a.mel[i+1][1]:q+1)-q)*.9,v:.8}));return ev}
function download(blob,name){const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
SCREENS.tx=page;
const go0=go;go=function(v,...a){if(view==='tx'&&v!=='tx')stopAll();return go0(v,...a)};
window.TX={analyse,pickLoop,degreeOf,nearestDegree,detectNotes,toMono22k,loadBP,musicXML,clean,get A(){return A}};
})();
