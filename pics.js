'use strict';
/* Pictures of how to sit and how to hold the hands. Drawn as SVG in the app's own colours, shared with the children's app. */
const PICS=(()=>{
const limb=(d,w,fill)=>'<path d="'+d+'" fill="none" stroke="var(--ink)" stroke-width="'+(w+5)+'" stroke-linecap="round" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="'+fill+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const SKIN='#c98f63',SHIRT='color-mix(in srgb,var(--act) 22%,var(--panel))',TROUSERS='color-mix(in srgb,var(--ink) 38%,var(--panel))',IVORY='#fdfaf8';
/* An adult at the piano, from the side. part: 'seat', 'feet', 'arms' or 'back' is marked. */
function sit(part){
  const mark=p=>part===p?'var(--act)':'none',lit=p=>part===p?'var(--act)':'var(--ink)';
  return '<svg viewBox="0 0 480 330" class="pic" role="img" aria-label="Sitting well at the piano, seen from the side">'+
    '<path d="M14 312H466" stroke="var(--line)" stroke-width="4" stroke-linecap="round"/>'+
    '<path d="M414 186V312M444 186V312" stroke="var(--ink)" stroke-width="9"/><path d="M322 164H458V192H330Q322 192 322 184Z" fill="var(--ink)"/><rect x="322" y="154" width="98" height="13" rx="3" fill="#fdfaf8" stroke="var(--ink)" stroke-width="3"/><rect x="352" y="146" width="66" height="9" rx="3" fill="var(--ink)"/><path d="M420 104H458V170H420Z" fill="var(--ink)"/><path d="M412 60L426 104" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>'+
    '<path d="M62 232V312M184 232V312" stroke="var(--ink)" stroke-width="8"/><rect x="44" y="218" width="158" height="17" rx="7" fill="var(--panel)" stroke="var(--ink)" stroke-width="4"/>'+(part==='seat'?'<path d="M124 218H195Q202 218 202 225V228Q202 235 195 235H124Z" fill="var(--act)" stroke="var(--act)" stroke-width="4"/>':'')+
    (part==='feet'?'<path d="M236 320H306" stroke="var(--act)" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round"/>':'')+
    limb('M172 200L254 204L254 296',30,TROUSERS)+limb('M250 304L292 304',17,'var(--ink)')+
    limb('M170 194Q158 150 172 104',46,SHIRT)+
    limb('M176 84V72',16,SKIN)+'<circle cx="184" cy="46" r="30" fill="'+SKIN+'" stroke="var(--ink)" stroke-width="3"/><path d="M154 46Q152 12 186 12Q212 14 214 36Q196 30 182 36Q176 44 170 52Q164 68 158 66Q154 58 154 46Z" fill="var(--ink)"/><circle cx="202" cy="46" r="3.2" fill="var(--ink)"/><path d="M199 60Q205 63 210 59" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>'+
    limb('M174 108L204 157L296 153',19,SKIN)+limb('M174 108L198 151',23,SHIRT)+limb('M298 151Q318 134 330 148',12,SKIN)+
    '<path d="M206 156H420" stroke="'+mark('arms')+'" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round"/><path d="M126 206V22" stroke="'+mark('back')+'" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round"/><path d="M116 32L126 18L136 32" fill="none" stroke="'+mark('back')+'" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
/* The hand from the side: round, with room for a small ball, or flat. */
function curve(round,ball){
  const keys='<path d="M12 190H308" stroke="var(--ink)" stroke-width="3"/><rect x="96" y="190" width="212" height="24" rx="4" fill="#fdfaf8" stroke="var(--ink)" stroke-width="3"/>';
  const body=round?(ball?'<circle cx="168" cy="150" r="33" fill="color-mix(in srgb,var(--act) 16%,var(--panel))" stroke="var(--act)" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/>':'')+limb('M150 88Q206 70 232 104Q244 130 240 177',19,SKIN)+limb('M22 106L104 100Q140 92 172 86',40,SKIN)+limb('M160 86Q214 82 222 122Q226 150 220 178',19,SKIN)+limb('M118 118Q146 140 152 179',19,SKIN)
    :limb('M22 128L104 164Q140 172 172 172',40,SKIN)+limb('M168 172L286 180',19,SKIN)+limb('M116 176L170 182',19,SKIN);
  return '<svg viewBox="0 0 320 224" class="pic half" role="img" aria-label="'+(round?'A round hand, with room for a small ball':'A flat hand, which is not right')+'">'+keys+body+(round?'<circle cx="282" cy="40" r="24" fill="var(--ok)"/><path d="M271 41l8 9 15-18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>':'<circle cx="282" cy="40" r="24" fill="var(--panel)" stroke="var(--mut)" stroke-width="4"/><path d="M273 31l18 18M291 31l-18 18" stroke="var(--mut)" stroke-width="5" stroke-linecap="round"/>')+'</svg>'}
/* A hand resting on five keys, seen from above. The palm is over the white keys, the fingers are curved, and their tips rest just in front of the black keys. */
function place(side,f){
  const R=side==='right',X=x=>R?x:290-x,K=[0,1,2,3,4],tips=[[2,100,160,92,100],[3,146,154,145,90],[4,192,158,198,96],[5,232,172,251,112]];
  const finger=([n,x1,y1,x2,y2],w)=>limb('M'+X(x1)+' '+y1+'L'+X(x2)+' '+y2,w,f===n?'var(--act)':SKIN),num=(n,x,y)=>'<text x="'+X(x)+'" y="'+(y+8)+'" text-anchor="middle" style="font:700 22px Instrument Sans,sans-serif;fill:'+(f===n?'#fff':'#0f1d2b')+'">'+n+'</text>';
  return '<svg viewBox="0 -28 290 326" class="pic half" role="img" aria-label="The '+side+' hand on five keys, with the finger numbers">'+
    K.map(i=>{const on=f&&(R?i+1:5-i)===f;return '<rect x="'+(10+i*54)+'" y="4" width="54" height="216" rx="6" fill="'+(on?'var(--hit)':'#fdfaf8')+'" stroke="var(--ink)" stroke-width="2.5"/>'}).join('')+[0,1,3].map(i=>'<rect x="'+(48+i*54)+'" y="4" width="32" height="66" rx="4" fill="var(--ink)"/>').join('')+'<path d="M280 4V70h-14V4z" fill="var(--ink)"/>'+
    finger([1,92,204,42,146],30)+
    '<path d="M'+X(82)+' 170Q'+X(86)+' 148 '+X(112)+' 146Q'+X(168)+' 136 '+X(222)+' 152Q'+X(250)+' 160 '+X(248)+' 184Q'+X(240)+' 232 '+X(208)+' 258V296H'+X(120)+'V258Q'+X(84)+' 222 '+X(82)+' 170Z" fill="'+SKIN+'" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>'+
    tips.map(t=>finger(t,30)).join('')+num(1,42,146)+tips.map(([n,,,x,y])=>num(n,x,y)).join('')+
    K.map(i=>'<text x="'+(37+i*54)+'" y="-7" text-anchor="middle" style="font:700 21px Instrument Sans,sans-serif;fill:#0f1d2b">'+'CDEFG'[i]+'</text>').join('')+'</svg>'}
const cap=(svg,t)=>'<figure class="fig">'+svg+'<figcaption>'+t+'</figcaption></figure>';
/* The pictures a lesson shows, by lesson title. */
const FOR={
'Sit well and shape your hand':()=>'<div class="figs">'+cap(sit('back'),'Sit on the front half of the seat, back upright, shoulders down.')+cap(sit('arms'),'Forearms level with the keys, elbows a little in front of you.')+cap(sit('feet'),'Both feet flat on the floor.')+'</div><div class="figs">'+cap(curve(true,true),'The hand stays round, as if it held a small ball.')+cap(curve(false),'A flat hand with a collapsed wrist tires quickly. Not like this.')+'</div>',
'Use numbers for the notes':()=>'<div class="figs">'+cap(place('right',1),'Right thumb on middle C: thumb 1, then one finger for each key up to G.')+'</div>',
'Give your left hand one job':()=>'<div class="figs">'+cap(place('left',5),'The left hand mirrors the right: the little finger is 5, on the lowest key.')+'</div>'};
return{sit,curve,place,FOR}})();
