const $=s=>document.querySelector(s),api=window.runner;
let blob,timer,seq=0,zoom=1,rotation=0;
function transform(){const image=$('#view img');if(image)image.style.transform='scale('+zoom+') rotate('+rotation+'deg)'}
$('#smaller').onclick=()=>{zoom=Math.max(.25,zoom-.25);transform()};
$('#larger').onclick=()=>{zoom=Math.min(4,zoom+.25);transform()};
$('#rotate').onclick=()=>{rotation=(rotation+90)%360;transform()};
$('#reset').onclick=()=>{zoom=1;rotation=0;transform()};
const status=s=>$('#status').textContent=s;
function message(e){
 const text=e.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'');
 if(text.includes('Licence signature rejected'))return 'This file was issued for a different viewer or its licence was changed. Ask the file provider for a supported copy.';
 if(text.includes('another key'))return 'This copy belongs to another installation. Ask the file provider for a copy issued to this device.';
 return text;
}
function clear(){seq++;clearInterval(timer);$('#view').replaceChildren();if(blob)URL.revokeObjectURL(blob);blob=null;$('article').hidden=true}
const types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',bmp:'image/bmp',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',webm:'video/webm',wav:'audio/wav',mp3:'audio/mpeg',flac:'audio/flac',avif:'image/avif',ico:'image/x-icon',ogg:'audio/ogg',m4a:'audio/mp4',mp4:'video/mp4',mov:'video/quicktime'};
async function show(load){
 clear();const id=seq;status('Checking access…');
 try{const p=await load();if(id!==seq)return;if(!p){status('');return}
 const mime=types[p.display];let el;
 if(mime){el=document.createElement(mime.startsWith('image')?'img':mime.split('/')[0]);el.alt=p.name;el.controls=true;el.setAttribute('controlsList','nodownload');el.draggable=false;blob=URL.createObjectURL(new Blob([p.bytes],{type:mime}));el.onerror=()=>{if(id===seq)status('This file could not be decoded. It may use an unsupported codec or be damaged.')};el.src=blob}
 else{el=document.createElement('pre');el.textContent=new TextDecoder().decode(p.bytes)}
 $('#view').append(el);$('#title').textContent=p.name;$('article').hidden=false;zoom=1;rotation=0;$('#tools').hidden=el.tagName!=='IMG';status(p.expires?'Protected · expires '+new Date(p.expires).toLocaleString():'Local file');
 if(!p.expires)return;
 const expire=()=>{if(Date.now()>=p.expires){clear();status('Licence expired.')}};timer=setInterval(expire,250);expire();
 }catch(e){if(id===seq)status(message(e))}
}
$('#open').onclick=()=>show(()=>api.open(false));$('#close').onclick=()=>{clear();status('Closed.')};document.oncontextmenu=e=>e.preventDefault();
api.whenOpened(()=>show(()=>api.open(true)));
api.init().then(state=>{if(state.pending)show(()=>api.open(true))});

$('#export-key').onclick=async()=>{try{if(await api.exportPublicKey())status('Public key saved. Send it to the file issuer.')}catch(e){status(message(e))}};
