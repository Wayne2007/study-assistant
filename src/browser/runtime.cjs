'use strict';
const storage = require('./storage.cjs');
const {fs,files} = storage;
const {zipSync} = require('fflate');
const channels = new Map(), listeners = new EventTarget();
const ready = Promise.withResolvers();
let restart = false, busy, picking = false, dropping = false, dropped = null;
window.studyBrowser = true;
const api = {};
for (const [name,event] of Object.entries({onProgress:'job-progress',onUsage:'usage-update',onAssistantUpdate:'assistant-update'})) {
  api[name] = callback => {
    const listener = e => callback(e.detail);
    listeners.addEventListener(event,listener);
    return () => listeners.removeEventListener(event,listener);
  };
}
const blocked = new Set(['shutdown','legacy-import','video-settings-save','open-data']);
function createWebServer(options) {
  busy = options.busy;
  return {
    register:(name,fn) => { if (!blocked.has(name)) channels.set(name,fn); },
    send:(event,detail) => listeners.dispatchEvent(new CustomEvent(event,{detail:structuredClone(detail)})),
    async start() { await storage.flush(); ready.resolve(); return 'local'; },
    close(){}
  };
}
function download(name, bytes) {
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function saveOutput() {
  const entries = [...files].filter(([path])=>path.startsWith('/out/'));
  if (!entries.length) return;
  if (entries.length === 1) download(entries[0][0].slice(5), entries[0][1]);
  else download('学习资料.zip',zipSync(Object.fromEntries(entries.map(([name,bytes])=>[name.slice(5),bytes]))));
}
const fileActions = new Set(['import','document-import','assistant-restore','assistant-backup','planner-import','planner-export','note-export','export']);
async function invoke(name,args,owned = false) {
  await ready.promise;
  const handle = channels.get(name);
  if (!handle) throw Error('此功能需要本机客户端。');
  const isFile = fileActions.has(name);
  if (isFile && (picking || (dropping && !owned))) throw Error('请等待当前文件操作结束。');
  if (isFile) picking = true;
  try {
    const result = await handle(...structuredClone(args));
    if (isFile) saveOutput();
    return structuredClone(result);
  } finally {
    if (isFile) {
      fs.rmSync('/pick');
      fs.rmSync('/out');
      picking = false;
    }
    await storage.flush();
    if (restart) location.reload();
  }
}
window.notebook = new Proxy(api,{get:(target,name) => target[name] ?? ((...args)=>invoke(name,args))});
window.clearStudyData = async () => {
  if (busy() || picking || dropping) throw Error('请先结束当前任务。');
  if (!confirm('永久删除此浏览器中本站的全部课程、课件、笔记、规划和密钥？请先导出完整备份。')) return;
  await window.flushPendingNotes();
  await storage.reset();
};
const noop = () => {};
const app = {
  getPath:()=>'/local',getAppPath:()=>'/app',setPath:noop,setName:noop,on:noop,
  requestSingleInstanceLock:()=>true, whenReady:storage.open,
  relaunch:()=>{restart=true;},exit:noop,quit:()=>ready.reject(Error('浏览器资料库未能打开。'))
};
const uploadLimit = 256*1024**2;
const dialog = {
  showErrorBox:(_,text)=>ready.reject(Error(text)),
  async showOpenDialog({properties,filters}) {
    if (dropped) {
      const filePaths = dropped;
      dropped = null;
      return {canceled:!filePaths.length,filePaths};
    }
    const input = document.createElement('input');
    input.type='file';
    input.multiple=properties.includes('multiSelections');
    input.accept=filters.flatMap(group=>group.extensions).filter(x=>x!=='ppt').map(ext=>'.'+ext).join(',');
    const selected = await new Promise(resolve=>{
      input.onchange=()=>resolve([...input.files]);
      input.oncancel=()=>resolve([]);
      input.click();
    });
    const filePaths = [];
    for (const file of selected) {
      if (file.size > uploadLimit) throw Error('网页版单个文件最大为 256 MB，请拆分后再试。');
      const name='/pick/'+filePaths.length+'/'+String(file.name || '未命名文件').replace(/[\\/]/g,'_');
      fs.writeFileSync(name,new Uint8Array(await file.arrayBuffer()));
      filePaths.push(name);
    }
    return {canceled:!filePaths.length,filePaths};
  },
  async showSaveDialog({defaultPath}) {
    return {canceled:false,filePath:'/out/'+defaultPath.replace(/[\\/]/g,'_')};
  },
  async showMessageBox({message}) {
    return {response:confirm(message+'\n建议先导出完整备份。已保存的模型配置会保留。')?1:0};
  }
};
const presentationPattern = /\.(pptx|pptm|pdf)$/i,
  documentPattern = /\.(txt|md|docx)$/i,
  legacyPptHint = '请将旧版 PPT 另存为 PPTX 或 PDF 后导入。',
  droppedFormatHint = '仅支持 PPTX、PPTM、PDF 与 TXT、MD、DOCX 资料。';
async function runStaged(channel, courseId, selected, failures) {
  fs.rmSync('/pick');
  const filePaths = [];
  for (const [index, file] of selected.entries()) {
    const name = String(file.name || '未命名文件');
    try {
      const target = '/pick/' + index + '/' + name.replace(/[\\/]/g, '_');
      fs.writeFileSync(target, new Uint8Array(await file.arrayBuffer()));
      filePaths.push(target);
    } catch (error) {
      failures.push(`${name}：${error.message}`);
    }
  }
  if (!filePaths.length) return null;
  dropped = filePaths;
  try {
    return await invoke(channel, [courseId], true);
  } finally {
    dropped = null;
    fs.rmSync('/pick');
  }
}
api.importDropped = async (courseId, fileList) => {
  if (dropping || picking) throw Error('请等待当前文件操作结束。');
  if (busy?.()) throw Error('已有任务正在处理，请等待完成或先取消。');
  if (typeof courseId !== 'string' || !courseId) throw Error('请先选择课程。');
  const selected = Array.from(fileList || []);
  if (!selected.length) throw Error('没有可导入的文件。');
  dropping = true;
  try {
    const presentations = [], documents = [], failures = [];
    for (const file of selected) {
      const name = String(file?.name || '未命名文件');
      if (typeof file?.arrayBuffer !== 'function') {
        failures.push(`${name}：无法读取此文件。`);
      } else if (file.size > uploadLimit) {
        failures.push(`${name}：网页版单个文件最大为 256 MB，请拆分后再试。`);
      } else if (presentationPattern.test(name)) {
        presentations.push(file);
      } else if (documentPattern.test(name)) {
        documents.push(file);
      } else if (/\.ppt$/i.test(name)) {
        failures.push(`${name}：${legacyPptHint}`);
      } else {
        failures.push(`${name}：${droppedFormatHint}`);
      }
    }
    let imported = 0;
    if (presentations.length) {
      try {
        const result = await runStaged('import', courseId, presentations, failures);
        if (result) {
          imported += Number(result.imported) || 0;
          if (Array.isArray(result.failures)) failures.push(...result.failures);
        }
      } catch (error) {
        failures.push(`课件导入失败：${error.message}`);
      }
    }
    for (const file of documents) {
      try {
        const count = await runStaged('document-import', courseId, [file], failures);
        imported += Number(count) || 0;
      } catch (error) {
        failures.push(`${String(file.name || '未命名文件')}：${error.message}`);
      }
    }
    const library = await invoke('library', []);
    return { library, imported, failures };
  } finally {
    dropped = null;
    fs.rmSync('/pick');
    dropping = false;
  }
};
// The synchronous profile interface holds bytes in memory only. The entire
// settings record (including historical profiles) is sealed by storage.flush().
const safeStorage = {
  isEncryptionAvailable:()=>!!crypto.subtle,
  encryptString:s=>Buffer.from(s,'utf8'), decryptString:bytes=>bytes.toString('utf8')
};
const shell = {openExternal(url) {
  const link = new URL(url);
  if (!/^https?:$/.test(link.protocol) || !confirm('离开本地学习空间，在新标签页打开 '+link.origin+'？')) return;
  window.open(link.href,'_blank','noopener,noreferrer');
}};
const decisions = new WeakMap();
const net = {
  async requestModel(url,init,job,task) {
    const target = new URL(url);
    if (target.origin === location.origin || (target.hostname.replace(/\.$/,'') === location.hostname.replace(/\.$/,'') && !['localhost','127.0.0.1','[::1]'].includes(target.hostname)))
      throw Error('禁止向本站发送密钥或资料。请配置独立的模型服务地址。');
    if (!job || job.signal.aborted) throw Error('任务已停止。');
    const {model} = JSON.parse(init.body);
    const fingerprint = JSON.stringify([target.href,model,init.headers.Authorization]);
    let decision = decisions.get(job);
    if (decision?.fingerprint !== fingerprint) {
      const content = task==='connection' ? '测试提示词' : '本次任务所需的提问、资料文字、图片或规划信息';
      const allowed = confirm('允许本次任务联网吗？\n\n模型  '+model+'\n服务  '+target.href+
        '\n\n浏览器会将'+content+'及已配置的密钥直接发送给该服务，可能产生费用。授权包含本次任务的所有分批请求及重试，任务结束后失效。取消将保持离线。');
      decision = {fingerprint,allowed};
      decisions.set(job,decision);
    }
    if (!decision.allowed) {
      job.abort();
      throw Object.assign(Error('已取消联网，未发送请求。'), {offline:true});
    }
    try {
      return await fetch(target,{...init,mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'});
    } catch {
      throw Error('浏览器直连失败。请检查网络、地址及服务是否允许本站跨域访问（CORS）。本站不提供中转。');
    }
  }
};
const BrowserWindow = {printDocument(html,destination) {
  const tab = window.open('','_blank');
  if (!tab) throw Error('请允许打印弹窗，或导出 HTML 后打印。');
  tab.opener=null;
  tab.document.write(html);
  tab.document.close();
  tab.document.fonts.ready.then(()=>tab.print());
  return {path:destination,format:'pdf'};
}};
module.exports = {app, dialog, safeStorage, net, shell, BrowserWindow, createWebServer};
if (location.protocol === 'study:') {
  window.studyPreviewBusy = () => !!busy?.() || picking || dropping || !!window.lectureBusy;
  window.finishStudyPreview = async () => {
    if (busy?.()) await invoke('cancel',[]);
    await window.flushPendingNotes?.();
    await storage.flush();
  };
} else if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('离线缓存不可用。'));
