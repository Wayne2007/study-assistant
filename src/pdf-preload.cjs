const {contextBridge,ipcRenderer}=require('electron');
// Report startup failures even if the renderer cannot call finish itself.
for(const name of ['error','unhandledrejection'])window.addEventListener(name,()=>{ipcRenderer.invoke('pdf-import:finish','PDF_RENDER').catch(()=>{});});
contextBridge.exposeInMainWorld('pdfImport',{
  read:()=>ipcRenderer.invoke('pdf-import:read'),begin:total=>ipcRenderer.invoke('pdf-import:begin',total),
  page:value=>ipcRenderer.invoke('pdf-import:page',value),finish:error=>ipcRenderer.invoke('pdf-import:finish',error)
});
