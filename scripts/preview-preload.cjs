'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('localLecture',{
  available:()=>ipcRenderer.invoke('lecture-local'),
  resolve:link=>ipcRenderer.invoke('lecture-bili',link),
  recognize:samples=>ipcRenderer.invoke('lecture-asr',samples),
  cancel:()=>ipcRenderer.invoke('lecture-stop')
});
