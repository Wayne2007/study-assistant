const fs=require('node:fs'),path=require('node:path');
const PDF_URL='shiti-pdf://local/ui/pdf-import.html',contexts=new Map(),ipcInstalled=new WeakSet();
const messages={PDF_PASSWORD:'PDF 设置了密码，请先解除密码后再导入。',PDF_INVALID:'无法读取 PDF，文件可能损坏或不是有效的 PDF。',PDF_LIMIT:'PDF 页数为空或超过 500 页，请拆分后导入。',PDF_RENDER:'PDF 原页处理失败，请检查文件后重试。'};
function registerPdfScheme(protocol){protocol.registerSchemesAsPrivileged([{scheme:'shiti-pdf',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);}
function pdfResourcePath(url,appRoot,pdfRoot){
  const u=new URL(url);if(u.protocol!=='shiti-pdf:'||u.hostname!=='local'||u.username||u.password)throw Error('PDF 资源地址无效。');
  const name=decodeURIComponent(u.pathname);if(name.includes('\\')||name.includes('\0'))throw Error('PDF 资源路径无效。');
  if(['/ui/pdf-import.html','/ui/pdf-import.mjs','/ui/pdf-utils.mjs'].includes(name))return path.join(appRoot,'src',name.slice(1));
  if(!name.startsWith('/pdfjs/'))throw Error('PDF 资源不存在。');
  const file=path.resolve(pdfRoot,name.slice('/pdfjs/'.length));if(!file.startsWith(path.resolve(pdfRoot)+path.sep))throw Error('PDF 资源路径无效。');return file;
}
function installPdfProtocol(protocol,appRoot){
  const pdfRoot=path.dirname(require.resolve('pdfjs-dist/package.json'));
  protocol.handle('shiti-pdf',request=>{try{
    const file=pdfResourcePath(request.url,appRoot,pdfRoot),ext=path.extname(file).toLowerCase();
    const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.wasm':'application/wasm','.ttf':'font/ttf','.otf':'font/otf','.css':'text/css'}[ext]||'application/octet-stream';
    return new Response(fs.readFileSync(file),{headers:{'Content-Type':mime}});
  }catch{return new Response('Not found',{status:404});}});
}
function validatePdfPage(value,next,total){
  if(!value||value.page!==next||!Number.isInteger(value.page)||value.page<1||value.page>total||typeof value.text!=='string'||value.text.length>500000)throw Error('PDF 页面顺序或文字无效。');
  const png=Buffer.from(value.png||[]);
  if(png.length<24||png.length>12*1024*1024||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('PDF 原页图片无效或过大。');
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20);if(width<1||height<1||width>4096||height>4096||width*height>3000000)throw Error('PDF 原页尺寸无效或过大。');
  return png;
}
function installPdfIpc(ipcMain){
  if(ipcInstalled.has(ipcMain))return;ipcInstalled.add(ipcMain);
  const handle=(name,fn)=>ipcMain.handle('pdf-import:'+name,async(event,...args)=>{
    const ctx=contexts.get(event.sender.id);if(!ctx||event.senderFrame?.url!==PDF_URL)throw Error('PDF 读取请求来源无效。');
    try{return fn(ctx,...args);}catch(error){ctx.fail(error);throw Error(error.message);}
  });
  handle('read',ctx=>new Uint8Array(fs.readFileSync(ctx.file)));
  handle('begin',(ctx,total)=>{if(!Number.isInteger(total)||total<1||total>500)throw Error(messages.PDF_LIMIT);if(ctx.total)throw Error('PDF 页数重复初始化。');ctx.total=total;ctx.progress(`正在读取 PDF，共 ${total} 页…`);});
  handle('page',(ctx,data)=>{
    if(!ctx.total)throw Error('PDF 页数尚未初始化。');const png=validatePdfPage(data,ctx.slides.length+1,ctx.total),preview=`slide-${data.page}.png`;fs.writeFileSync(path.join(ctx.dir,preview),png);
    ctx.slides.push({page:data.page,title:data.text.split('\n').find(s=>s.trim())?.slice(0,100)||`第 ${data.page} 页`,text:data.text,notes:'',images:[],preview,unsupported:true,sourceType:'pdf',scanned:!data.text.trim()});ctx.progress(`正在读取 PDF 原页 ${data.page}/${ctx.total}…`);
  });
  handle('finish',(ctx,error)=>{
    if(error){ctx.fail(Error(messages[error]||messages.PDF_RENDER));return;}
    if(!ctx.total||ctx.slides.length!==ctx.total)throw Error('PDF 原页不完整，未保存此课件。');ctx.done({slides:ctx.slides,type:'pdf',scannedPages:ctx.slides.filter(s=>s.scanned).length});
  });
}
async function extractPdf(file,dir,{BrowserWindow,ipcMain,signal,progress=()=>{}}={}){
  if(signal?.aborted)throw Error('PDF 处理已取消。');
  const fd=fs.openSync(file,'r'),header=Buffer.alloc(1024);let n;try{n=fs.readSync(fd,header,0,header.length,0);}finally{fs.closeSync(fd);}
  if(!header.subarray(0,n).includes(Buffer.from('%PDF-')))throw Error(messages.PDF_INVALID);
  fs.mkdirSync(dir,{recursive:true});installPdfIpc(ipcMain);
  const window=new BrowserWindow({show:false,width:800,height:1000,webPreferences:{preload:path.join(__dirname,'..','pdf-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));window.webContents.on('will-navigate',event=>event.preventDefault());
  let settled=false,ctx;const completion=new Promise((resolve,reject)=>{ctx={file,dir,total:0,slides:[],progress,fail:error=>{if(!settled){settled=true;reject(error);}},done:value=>{if(!settled){settled=true;resolve(value);}}};});
  const wid=window.webContents.id;contexts.set(wid,ctx);const cancel=()=>ctx.fail(Error('PDF 处理已取消，已完成的其他课件会保留。'));
  signal?.addEventListener('abort',cancel,{once:true});window.on('closed',()=>ctx.fail(Error(messages.PDF_RENDER)));window.webContents.on('render-process-gone',()=>ctx.fail(Error(messages.PDF_RENDER)));
  try{
    if(signal?.aborted)cancel();else window.loadURL(PDF_URL).catch(()=>ctx.fail(Error(messages.PDF_RENDER)));
    return await completion;
  }finally{signal?.removeEventListener('abort',cancel);contexts.delete(wid);if(!window.isDestroyed())window.destroy();}
}
module.exports={registerPdfScheme,installPdfProtocol,pdfResourcePath,validatePdfPage,extractPdf};
