const {app,BrowserWindow,ipcMain,dialog,safeStorage,Menu}=require('electron');
const fs=require('node:fs'),path=require('node:path'),c=require('node:crypto');
let win,pending,ready=false,keys;
function dataFile(name){return path.join(app.getPath('userData'),name)}
function recipient(){
 if(keys)return keys;
 if(!safeStorage.isEncryptionAvailable()||(process.platform==='linux'&&safeStorage.getSelectedStorageBackend()==='basic_text'))throw Error('Unlock your operating system keyring, then reopen Fieldwork.');
 const file=dataFile('recipient.key');
 if(!fs.existsSync(file)){
 const pair=c.generateKeyPairSync('rsa',{modulusLength:3072});
 fs.writeFileSync(file,safeStorage.encryptString(pair.privateKey.export({format:'pem',type:'pkcs8'})),{mode:0o600,flag:'wx'});
 }
 const key=c.createPrivateKey(safeStorage.decryptString(fs.readFileSync(file)));
 keys={key,spki:c.createPublicKey(key).export({format:'der',type:'spki'}).toString('base64')};return keys;
}
async function unlock(p){
 const m=JSON.parse(Buffer.from(p.lic,'base64'));
 if(!Number.isSafeInteger(m.expires)||Date.now()>=m.expires)throw Error('Licence expired');
 const trust=path.join(__dirname,'trusted-issuer.pem');
 if(!m.wrapped)throw Error('This package was issued for a browser or another online client. Request an offline Fieldwork Viewer copy.');
 if(!fs.existsSync(trust)||!c.verify(null,Buffer.from(p.lic),fs.readFileSync(trust),Buffer.from(p.sig,'base64')))throw Error('Licence signature rejected');
 const wrapped=m.wrapped;
 const {key,spki}=recipient();
 if(spki!==m.spki)throw Error('This package belongs to another key');
 const raw=c.privateDecrypt({key,oaepHash:'sha256'},Buffer.from(wrapped,'base64'));
 try{const aes=c.createDecipheriv('aes-256-gcm',raw,Buffer.from(m.iv,'base64'));aes.setAuthTag(Buffer.from(m.tag,'base64'));
 const bytes=Buffer.concat([aes.update(Buffer.from(p.data,'base64')),aes.final()]);
 if(Date.now()>=m.expires)throw Error('Licence expired');
 return {name:m.name,display:m.display||m.name.split('.').pop(),expires:m.expires,bytes};
 }finally{raw.fill(0)}
}
const localFormats=new Set('jpg jpeg png bmp gif webp svg avif ico wav mp3 flac ogg m4a mp4 webm mov txt csv tsv json xml log md html obj stl dxf'.split(' '));
async function fromFile(file){
 const display=path.extname(file).slice(1).toLowerCase();
 if(display!=='fieldpack'&&!localFormats.has(display))throw Error('Preview unavailable for this file type.');
 if(fs.statSync(file).size>(display==='fieldpack'?8e6:100e6))throw Error('This file exceeds the viewer size limit.');
 const bytes=fs.readFileSync(file);
 if(display==='fieldpack')return unlock(JSON.parse(bytes.toString('utf8')));
 return {name:path.basename(file),display,bytes};
}
function opened(file){if(!file)return;pending=file;if(win&&ready){win.show();win.webContents.send('package-ready')}}
app.on('open-file',(e,file)=>{e.preventDefault();opened(file)});
if(!app.requestSingleInstanceLock())app.quit();
else{
app.on('second-instance',(_,argv)=>{opened(argv.find(x=>x.toLowerCase().endsWith('.fieldpack')));win?.focus()});
pending=process.argv.find(x=>x.toLowerCase().endsWith('.fieldpack'))||pending;
app.whenReady().then(async()=>{
 Menu.setApplicationMenu(null);
 win=new BrowserWindow({width:940,height:720,webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false,partition:'fieldwork-memory'}});
 win.setContentProtection(true);win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 win.webContents.session.on('will-download',e=>e.preventDefault());
 win.webContents.session.setPermissionRequestHandler((_,__,cb)=>cb(false));
 win.webContents.on('before-input-event',(e,i)=>{if((i.control||i.meta)&&['p','s','c','x'].includes(i.key.toLowerCase()))e.preventDefault()});
 ipcMain.handle('init',()=>{ready=true;return {pending:!!pending}});
 ipcMain.handle('export-public-key',async()=>{
   const pick=await dialog.showSaveDialog(win,{defaultPath:'fieldwork-public-key.txt'});
   if(pick.canceled)return false;
   fs.writeFileSync(pick.filePath,recipient().spki+'\n');
   return true;
 });
 ipcMain.handle('open',async(_,external)=>{let f;if(external){f=pending;pending=null}else{const pick=await dialog.showOpenDialog(win,{filters:[{name:'Supported files',extensions:['fieldpack',...localFormats]},{name:'All files',extensions:['*']}],properties:['openFile']});f=pick.filePaths[0]}if(f)return fromFile(f)});
 win.loadFile(path.join(__dirname,'viewer.html'));
});
app.on('window-all-closed',()=>app.quit());
}
