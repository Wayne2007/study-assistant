const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFile}=require('node:child_process');
const {extractPpt}=require('./ppt.cjs');
function inspectPresentation(file){
  if(!/\.(?:ppt(?:x|m)?|pdf)$/i.test(file))throw Error('请选择 .ppt、.pptx、.pptm 或 .pdf 课件。');
  const stat=fs.statSync(file);if(!stat.isFile())throw Error('请选择课件文件。');
  if(stat.size>150*1024*1024)throw Error('单份课件上限为 150 MB，请先拆分课件。');
  return {extension:path.extname(file).toLowerCase(),hash:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
}
function canceled(){throw Error('处理已取消，已完成导入的课件会保留。');}
async function convertLegacyPpt(input,output,dir,{script,signal,execute=execFile}={}){
  if(signal?.aborted)canceled();
  const marker=path.join(dir,'conversion-cancel.request');
  const onAbort=()=>{try{fs.writeFileSync(marker,'cancel','utf8');}catch{}};
  signal?.addEventListener('abort',onAbort,{once:true});
  try{
    const result=await new Promise(resolve=>execute('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,'-InputFile',input,'-OutputFile',output,'-OutputDirectory',dir,'-CancelFile',marker],{windowsHide:true,timeout:180000,maxBuffer:100000},(error,stdout)=>resolve({error,stdout:String(stdout||'')})));
    if(signal?.aborted||/\bCANCELED\b/.test(result.stdout))canceled();
    if(/\bBUSY\b/.test(result.stdout))throw Error('PowerPoint 或 WPS 演示正在使用中，请先关闭对应软件，再重新导入这份 .ppt。其他课件会继续处理。');
    if(/\bMISSING\b/.test(result.stdout))throw Error('读取旧版 .ppt 需要可用的 PowerPoint 自动化接口（Microsoft PowerPoint 或提供兼容接口的 WPS 演示）；也可先将课件另存为 .pptx 后导入。');
    if(/\bPAGE_LIMIT\b/.test(result.stdout))throw Error('课件页数为空或超过 500 页，请拆分后导入。');
    if(result.error||!/^OK\s*$/m.test(result.stdout)||!fs.existsSync(output))throw Error('旧版 .ppt 转换未完成。请确认本机演示软件能正常打开此课件；加密、损坏或需要交互确认的文件需先另存为 .pptx。');
  }finally{signal?.removeEventListener('abort',onAbort);if(fs.existsSync(marker))fs.unlinkSync(marker);}
}
async function preparePresentation(file,dir,{signal,convert=convertLegacyPpt,script,inspection,pdfExtract}={}){
  if(signal?.aborted)canceled();
  const info=inspection||inspectPresentation(file);fs.mkdirSync(dir,{recursive:true});
  if(info.extension==='.pdf'){
    if(!pdfExtract)throw Error('PDF 读取组件尚未初始化。');
    const sourceFile='source.pdf';fs.copyFileSync(file,path.join(dir,sourceFile));
    const extracted=await pdfExtract(path.join(dir,sourceFile),dir);
    if(signal?.aborted)canceled();return {...extracted,hash:info.hash,sourceFile,type:'pdf'};
  }
  const legacy=info.extension==='.ppt',originalFile=legacy?'original.ppt':null,sourceFile=legacy?'source.pptx':'source'+info.extension;
  fs.copyFileSync(file,path.join(dir,originalFile||sourceFile));
  if(legacy)await convert(path.join(dir,originalFile),path.join(dir,sourceFile),dir,{script,signal});
  if(signal?.aborted)canceled();
  const extracted=await require('./files.cjs').run('ppt',{file:path.join(dir,sourceFile),dir});
  if(legacy)for(const s of extracted.slides)if(fs.existsSync(path.join(dir,`slide-${s.page}.png`)))s.preview=`slide-${s.page}.png`;
  return {...extracted,hash:info.hash,sourceFile,...(legacy?{originalFile,convertedFrom:'ppt'}:{})};
}
function removeUncommittedImport(root,dir){
  const parent=path.resolve(root,'materials'),target=path.resolve(dir);
  if(path.dirname(target)!==parent||!/^[-a-f0-9]{36}$/i.test(path.basename(target)))throw Error('临时导入目录校验失败，未清理。');
  fs.rmSync(target,{recursive:true,force:true});
}
module.exports={inspectPresentation,convertLegacyPpt,preparePresentation,removeUncommittedImport};
