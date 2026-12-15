const { contextBridge, ipcRenderer } = require('electron');
const channels = ['delete-preview','delete-item','trash-restore','regenerate-material','regenerate-exercise','regenerate-knowledge','regenerate-chapter-notes','window-state','window-command','bootstrap', 'library', 'guide-seen', 'settings-save', 'settings-test', 'patch-exercise', 'cancel', 'open-data', 'import', 'drop-begin', 'drop-chunk', 'drop-finish', 'drop-cancel', 'render-material', 'asset', 'analyze', 'analyze-all', 'summarize', 'ask','restore-exercise','deepen-exercise','difficulty-feedback','review-attempt','chapter-create','chapter-edit','chapter-merge','chapter-undo','chapter-restore','knowledge-edit','compact-knowledge','knowledge-restore','verify','verification-plan','content-map','content-map-edit','notes-material','group-similar','group-representative','group-undo','export'];
const api = {};
channels.push('course-map','lecture-stop','lecture-bili','lecture-service','transcript-save','course-preview','course-related','course-edit','course-generate','course-save','model-select','search-all','read-source','recognize-image','rename-item','source-preview','planner-estimate','bridge-check','assistant-state','course-create','note-save','note-restore','note-export','document-import','note-generate','planner-save','planner-import','planner-generate','planner-done','planner-chat','planner-export','planner-restore','video-settings-save','open-video','extension-open','bridge-install','assistant-backup','assistant-restore','legacy-import','open-resource','open-bilibili');
for (const channel of channels) api[channel] = async (...args) => {
  const result = await ipcRenderer.invoke(channel, ...args);
  if (!result.ok) throw new Error(result.error);
  return result.data;
};
api.onProgress = callback => { const listener = (_event, value) => callback(value); ipcRenderer.on('job-progress', listener); return () => ipcRenderer.removeListener('job-progress', listener); };
api.onUsage = callback => { const listener = (_event, value) => callback(value); ipcRenderer.on('usage-update', listener); return () => ipcRenderer.removeListener('usage-update', listener); };
api.onWindowState = callback => { const listener = (_event, value) => callback(value); ipcRenderer.on('window-state', listener); return () => ipcRenderer.removeListener('window-state', listener); };
api.onAssistantUpdate = callback => {const listener=(_e,value)=>callback(value);ipcRenderer.on('assistant-update',listener);return()=>ipcRenderer.removeListener('assistant-update',listener)};
contextBridge.exposeInMainWorld('notebook', api);
