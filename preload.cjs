const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('runner',{
  exportPublicKey:()=>ipcRenderer.invoke('export-public-key'),
  init:()=>ipcRenderer.invoke('init'),
  open:external=>ipcRenderer.invoke('open',external),
  whenOpened:cb=>ipcRenderer.on('package-ready',()=>cb())
});
