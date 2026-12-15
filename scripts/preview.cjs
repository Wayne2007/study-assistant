'use strict';
// Standalone window for the same dist/ used on the competition site.
const { app, BrowserWindow, dialog, Menu, protocol, shell } = require('electron');
const path = require('node:path'), fs = require('node:fs');
const root = path.join(__dirname,'..','dist');
const start = 'study://preview/';
const profile = process.env.SHITI_TEST_DATA || path.join(app.getPath('appData'),'StudyAssistantPreview');
app.setName('学习助手 · 体验版');
app.setPath('userData',profile);
protocol.registerSchemesAsPrivileged([{
  scheme:'study',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}
}]);
const types = {'.png':'image/png','.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.svg':'image/svg+xml','.wasm':'application/wasm'};
function serveSite() {
  const assets = new Map(fs.readdirSync(root,{recursive:true}).filter(n=>fs.lstatSync(path.join(root,n)).isFile())
    .map(n=>['/'+n.replaceAll('\\','/'),path.join(root,n)]));
  if (!assets.has('/index.html')) throw Error('缺少网页资源，请重新构建体验版。');
  protocol.handle('study',async request=>{
    const url = new URL(request.url);
    const file = assets.get(url.pathname==='/'?'/index.html':url.pathname);
    if (request.method!=='GET'||url.host!=='preview'||!file) return new Response(null,{status:404});
    return new Response(await fs.promises.readFile(file),{headers:{
      'Content-Type':types[path.extname(file)]||'application/octet-stream',
      'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'
    }});
  });
}
function restrictContents(contents, allowPrint=false) {
  contents.on('will-navigate',(event,url)=>{
    if (url.split('#')[0]!==start) event.preventDefault();
  });
  contents.setWindowOpenHandler(({url})=>{
    if (allowPrint && url==='about:blank') return {action:'allow', overrideBrowserWindowOptions:{
      autoHideMenuBar:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}
    }};
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url).catch(()=>{});
    return {action:'deny'};
  });
  contents.on('did-create-window',child=>restrictContents(child.webContents));
}
let win, saving=false, closed=false;
function ask(message,detail,exitLabel) {
  return dialog.showMessageBoxSync(win,{type:'warning',buttons:['返回',exitLabel],defaultId:0,cancelId:0,message,detail})===1;
}
async function onClose(event) {
  event.preventDefault();
  if (saving) return;
  saving=true;
  try {
    const contents=win.webContents;
    if (!contents.isCrashed() && !contents.isLoadingMainFrame()) {
      const busy=await contents.executeJavaScript('window.studyPreviewBusy?.()');
      if (busy && !ask('任务还在运行','退出会中止当前任务，已保存的资料会保留。','停止并退出')) return;
      await contents.executeJavaScript('window.finishStudyPreview?.()');
    }
  } catch {
    if (!ask('未能确认最后一次保存','请返回页面检查笔记或导出备份。','放弃未保存的修改并退出')) return;
  } finally { saving=false; }
  // The data transaction has finished. Bypass the web page's duplicate unload
  // prompt and also close any print window that belongs to this instance.
  win.destroy();
}
async function open() {
  Menu.setApplicationMenu(null);
  serveSite();
  win = new BrowserWindow({width:1440,height:940,minWidth:390,minHeight:540,
    show:false,backgroundColor:'#f3eee5',title:'学习助手 · 体验版',
    webPreferences:{preload:path.join(__dirname,"preview-preload.cjs"),sandbox:true,contextIsolation:true,nodeIntegration:false}});
  require('./lecture.cjs').install(win,start);
  restrictContents(win.webContents,true);
  win.webContents.session.setPermissionRequestHandler((_wc,_name,reply)=>reply(false));
  win.on('page-title-updated',event=>event.preventDefault());
  win.once('ready-to-show',()=>{if(!process.env.SHITI_TEST_DATA)win.show();});
  win.on('close',onClose);
  win.once('closed',()=>{
    closed=true;
    win=null;
    for (const child of BrowserWindow.getAllWindows()) child.destroy();
    app.quit();
  });
  await win.loadURL(start);
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance',()=>{
    if (!win || process.env.SHITI_TEST_DATA) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
  app.whenReady().then(open).catch(error=>{
    if(closed) return;
    if(!process.env.SHITI_TEST_DATA)dialog.showErrorBox('体验版启动失败',error.message);
    else console.error(error);
    app.exit(1);
  });
}
