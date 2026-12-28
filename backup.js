'use strict';
/* Back up and restore: progress for every player and the settings go into one small file; everything, with the kept recordings, scores and takes, goes into one zip. Both can be restored on this or another device. Uses S, PK, local, allRec, putRec, SCORE_ALL, SCORE_PUT, TAKES from the other scripts. */
const BACKUP=(()=>{
const PREFS=['pbe-click','pbe-mic','pbe-out','pbe-sens','pbe-split','pbe-voice','pbe-inv'];
const stamp=()=>new Date().toISOString().slice(0,10);
const progress=()=>({kind:'pbe-backup',v:1,at:Date.now(),state:JSON.parse(JSON.stringify(S)),prefs:Object.fromEntries(PREFS.map(k=>[k,localStorage.getItem(k)]).filter(x=>x[1]!=null))});
const download=(blob,name)=>{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();setTimeout(()=>{l.remove();URL.revokeObjectURL(u)},4000)};
/* ---- a zip writer that stores files as they are: no compression, so nothing passes through memory twice ---- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c}return t})();
async function crc32(blob,on){let c=0xFFFFFFFF;const CH=1<<20;for(let o=0;o<blob.size;o+=CH){const u=new Uint8Array(await blob.slice(o,o+CH).arrayBuffer());for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);on&&on(Math.min(1,(o+CH)/blob.size))}return (c^0xFFFFFFFF)>>>0}
const le16=n=>[n&255,(n>>8)&255],le32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255];
async function zip(entries,on){const parts=[],cd=[];let off=0;const enc=new TextEncoder,now=new Date,dt=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1))&0xFFFF,dd=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())&0xFFFF;
 for(let i=0;i<entries.length;i++){const [name,data]=entries[i],blob=data instanceof Blob?data:new Blob([typeof data==='string'?enc.encode(data):data]),nm=enc.encode(name),crc=await crc32(blob,p=>on&&on((i+p)/entries.length)),sz=blob.size;
  const lh=new Uint8Array([0x50,0x4b,3,4,20,0,0,8,0,0,...le16(dt),...le16(dd),...le32(crc),...le32(sz),...le32(sz),...le16(nm.length),0,0]);parts.push(lh,nm,blob);
  cd.push(new Uint8Array([0x50,0x4b,1,2,20,0,20,0,0,8,0,0,...le16(dt),...le16(dd),...le32(crc),...le32(sz),...le32(sz),...le16(nm.length),0,0,0,0,0,0,0,0,0,0,0,0,...le32(off)]),nm);off+=lh.length+nm.length+sz}
 const cdStart=off,cdLen=cd.reduce((s,x)=>s+x.length,0),eocd=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...le16(entries.length),...le16(entries.length),...le32(cdLen),...le32(cdStart),0,0]);
 return new Blob([...parts,...cd,eocd],{type:'application/zip'})}
/* ---- what goes in ---- */
async function all(on){const entries=[['progress.json',JSON.stringify(progress())]],recs=window.allRec?(await allRec()).filter(r=>r.blob):[],scs=window.SCORE_ALL?await SCORE_ALL():[],takes=window.TAKES?await TAKES.all():[];
 recs.forEach(r=>{const {blob,...meta}=r;entries.push([`recordings/${r.id}.json`,JSON.stringify(meta)],[`recordings/${r.id}.bin`,blob])});
 scs.forEach(r=>{const {file,rec,...meta}=r;entries.push([`scores/${r.id}.json`,JSON.stringify(meta)]);if(file)entries.push([`scores/${r.id}.score`,file]);if(rec)entries.push([`scores/${r.id}.rec`,rec])});
 if(takes.length)entries.push(['takes.json',JSON.stringify(takes)]);
 return zip(entries,on)}
/* ---- reading a backup ---- */
async function unzip(ab){const dv=new DataView(ab),u8=new Uint8Array(ab);let e=ab.byteLength-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('This is not a zip file.');const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
 for(let i=0;i<n;i++){if(dv.getUint32(p,true)!==0x02014b50)break;const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true),name=new TextDecoder().decode(u8.subarray(p+46,p+46+nl)),lnl=dv.getUint16(off+26,true),lel=dv.getUint16(off+28,true),s=off+30+lnl+lel;files[name]={method,data:u8.subarray(s,s+csize)};p+=46+nl+el+cl}
 const read=async(f,asText)=>{let d=f.data;if(f.method===8){const ds=new DecompressionStream('deflate-raw'),w=ds.writable.getWriter();w.write(d);w.close();d=new Uint8Array(await new Response(ds.readable).arrayBuffer())}return asText?new TextDecoder().decode(d):new Blob([d])};
 return {names:Object.keys(files),read:(name,asText)=>read(files[name],asText)}}
function applyProgress(b){if(!b||b.kind!=='pbe-backup'||!b.state||!b.state.p)throw new Error('This is not a Play by ear backup.');const x=b.state;S.who=x.who||null;S.synced=x.synced||0;S.songs=x.songs||{};for(const k of PK)S.p[k]=x.p[k]?pl({...blank(),...x.p[k]}):blank();local();for(const k in b.prefs||{})try{localStorage.setItem(k,b.prefs[k])}catch(e){}return Object.values(S.p).filter(p=>p.name).length}
async function restore(file,say){const name=(file.name||'').toLowerCase();let players=0,recs=0,scores=0,takes=0;
 if(name.endsWith('.json')){players=applyProgress(JSON.parse(await file.text()))}
 else{say('Reading the backup…');const z=await unzip(await file.arrayBuffer());if(!z.names.includes('progress.json'))throw new Error('No progress.json was found in the zip.');players=applyProgress(JSON.parse(await z.read('progress.json',true)));
  for(const nm of z.names.filter(x=>/^recordings\/.*\.json$/.test(x))){const meta=JSON.parse(await z.read(nm,true)),bin=nm.replace(/\.json$/,'.bin');if(z.names.includes(bin)&&window.putRec){await putRec({...meta,blob:await z.read(bin)});recs++;say(`Restored ${recs} recording${recs>1?'s':''}…`)}}
  for(const nm of z.names.filter(x=>/^scores\/.*\.json$/.test(x))){const meta=JSON.parse(await z.read(nm,true)),sf=nm.replace(/\.json$/,'.score'),rf=nm.replace(/\.json$/,'.rec');if(window.SCORE_PUT){await SCORE_PUT({...meta,file:z.names.includes(sf)?await z.read(sf):null,rec:z.names.includes(rf)?await z.read(rf):null});scores++}}
  if(z.names.includes('takes.json')&&window.TAKES){const t=JSON.parse(await z.read('takes.json',true));for(const x of t){await TAKES.put(x);takes++}}}
 return {players,recs,scores,takes}}
/* ---- the panel on the Your files page ---- */
function panel(){return `<h2>Back up</h2><p>Progress and files live only in this browser. Clearing Chrome’s data, or moving to another tablet, would lose them, so keep a backup. <b>Progress</b> is a small file with every player’s path, songs and settings. <b>Everything</b> is one zip that also holds the kept recordings, scores and takes; it can be large.</p>
 <div class="row"><button class="go" id="bkp">Back up progress</button><button id="bka">Back up everything</button><label style="display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:12px;cursor:pointer;background:var(--panel);border:1.5px solid var(--line);font-weight:600">Restore from a backup<input type="file" id="bkr" accept=".json,.zip,application/json,application/zip" hidden></label></div><div id="bks" role="status" class="mut sm" style="min-height:1.4em;margin-top:8px"></div>`}
function wire(){const say=t=>{const e=$('#bks');if(e)e.innerHTML=t};
 $('#bkp').onclick=()=>{download(new Blob([JSON.stringify(progress())],{type:'application/json'}),`play-by-ear-progress-${stamp()}.json`);say('Progress saved as a file. Keep it somewhere safe, such as your cloud drive.')};
 $('#bka').onclick=async()=>{const b=$('#bka');b.disabled=true;try{say('Gathering everything…');const z=await all(p=>say(`Packing… ${Math.round(p*100)}%`));download(z,`play-by-ear-everything-${stamp()}.zip`);say(`Everything saved as one file of ${Math.round(z.size/1024/1024*10)/10} MB.`)}catch(e){say('The backup failed: '+esc(e.message||String(e)))}b.disabled=false};
 $('#bkr').onchange=()=>{const f=$('#bkr').files[0];if(!f)return;say(`<b>Restore from ${esc(f.name)}?</b> This replaces the progress of every player on this device with the backup’s. Kept recordings and scores are added, not removed. <button class="go sm" id="bkgo">Restore now</button> <button class="sm" id="bkno">Cancel</button>`);$('#bkno').onclick=()=>{say('');$('#bkr').value=''};
  $('#bkgo').onclick=async()=>{try{const r=await restore(f,say);say(`<span class="good">Restored.</span> ${r.players} player${r.players===1?'':'s'}${r.recs?', '+r.recs+' recording'+(r.recs>1?'s':''):''}${r.scores?', '+r.scores+' score'+(r.scores>1?'s':''):''}${r.takes?', '+r.takes+' take'+(r.takes>1?'s':''):''}. The app will reload.`);setTimeout(()=>location.reload(),1800)}catch(e){say('The restore failed: '+esc(e.message||String(e)))}}}}
return {progress,all,restore,panel,wire,zip,unzip}})();
