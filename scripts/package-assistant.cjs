'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),pkg=require('../package.json'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function main(){
const web=process.argv.includes('--web');
const buildRoot=path.join(root,'.build');
fs.mkdirSync(buildRoot,{recursive:true});
const hostPath=path.join(buildRoot,'StudyAssistantBridge.exe');
const runtime=path.join(root,'node_modules','electron','dist');if(!fs.existsSync(path.join(runtime,'electron.exe')))throw Error('Electron运行时缺失。');
execFileSync(path.join(process.env.WINDIR||'C:\\Windows','Microsoft.NET','Framework64','v4.0.30319','csc.exe'),['/nologo','/target:exe','/platform:x64','/reference:System.Web.Extensions.dll','/out:'+hostPath,path.join(root,'native-host','Bridge.cs')],{windowsHide:true});
const release=path.join(root,'release'),stem=`学习助手-${web?'Web-':''}${pkg.version}-win-x64`;fs.mkdirSync(release,{recursive:true});let name=stem,index=2;while(fs.existsSync(path.join(release,name)))name=stem+`-build${index++}`;
const out=path.join(release,name),stage=path.join(root,'.build',name);fs.mkdirSync(stage,{recursive:true});fs.cpSync(path.join(root,'src'),path.join(stage,'src'),{recursive:true});fs.writeFileSync(path.join(stage,'package.json'),JSON.stringify({name:pkg.name,productName:pkg.productName,version:pkg.version,main:pkg.main,webDefault:web},null,2),'utf8');
const dependencies=Object.keys(pkg.dependencies),seen=new Set();while(dependencies.length){const dep=dependencies.shift();if(seen.has(dep))continue;seen.add(dep);const src=path.join(root,'node_modules',dep);fs.cpSync(src,path.join(stage,'node_modules',dep),{recursive:true});dependencies.push(...Object.keys(JSON.parse(fs.readFileSync(path.join(src,'package.json'),'utf8')).dependencies||{}))}
fs.cpSync(runtime,out,{recursive:true});const exe=`学习助手-${pkg.version}.exe`;fs.renameSync(path.join(out,'electron.exe'),path.join(out,exe));const asar=await import('@electron/asar'),archive=path.join(out,'resources','app.asar');await asar.createPackage(stage,archive);
const verified=[];function verify(dir,prefix){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name),rel=prefix+'/'+entry.name;if(entry.isDirectory())verify(file,rel);else{if(hash(fs.readFileSync(file))!==hash(asar.extractFile(archive,path.normalize(rel))))throw Error('ASAR内容不一致：'+rel);verified.push(rel)}}}verify(path.join(root,'src'),'src');
for(const dir of ['extension','native-host']){fs.mkdirSync(path.join(out,'resources',dir),{recursive:true});if(dir==='native-host')fs.copyFileSync(hostPath,path.join(out,'resources',dir,'StudyAssistantBridge.exe'));else fs.cpSync(path.join(root,dir),path.join(out,'resources',dir),{recursive:true})}
fs.mkdirSync(path.join(out,'resources','scripts'),{recursive:true});for(const file of ['render-ppt.ps1','convert-ppt.ps1','install-bridge.ps1'])fs.copyFileSync(path.join(root,'scripts',file),path.join(out,'resources','scripts',file));
fs.copyFileSync(path.join(root,'docs','使用说明.md'),path.join(out,'使用说明.md'));fs.copyFileSync(path.join(root,'docs','浏览器扩展安装.md'),path.join(out,'浏览器扩展安装.md'));fs.writeFileSync(path.join(out,'版本信息.txt'),`学习助手 ${pkg.version}\r\nWindows x64 免安装试用版\r\n运行 ${exe}，保留全部文件。\r\n语音识别服务与统一文字模型需自行配置；真实模型效果尚未付费验证。\r\nASAR SHA256: ${hash(fs.readFileSync(archive))}\r\n`,'utf8');
for(const relative of ['resources/native-host/StudyAssistantBridge.exe','resources/extension/manifest.json']){const data=fs.readFileSync(path.join(out,relative));const source=relative.startsWith('resources/native-host')?hostPath:path.join(root,'extension','manifest.json');if(hash(data)!==hash(fs.readFileSync(source)))throw Error('外置组件不一致：'+relative)}
const externalVerified=[];function checkExternal(dir,prefix){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name),rel=prefix+'/'+entry.name;if(entry.isDirectory())checkExternal(file,rel);else{if(hash(fs.readFileSync(file))!==hash(fs.readFileSync(path.join(out,'resources',rel))))throw Error('外置文件不一致：'+rel);externalVerified.push(rel)}}}checkExternal(path.join(root,'extension'),'extension');
fs.copyFileSync(path.join(root,'CHANGELOG.md'),path.join(out,'更新记录.md'));
fs.copyFileSync(path.join(root,'LICENSE'),path.join(out,'项目许可.txt'));
for(const file of ['NOTICE.md','Rhine-Music-Database-LICENSE.txt','RhineLabUI-LICENSE.txt'])
  fs.copyFileSync(path.join(root,'src','ui','vendor',file),path.join(out,file));
if(web)fs.copyFileSync(path.join(root,'docs','网页版.md'),path.join(out,'网页版.md'));
const zip=path.join(release,name+'.zip');execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(root,'scripts','package-zip.ps1'),'-Source',out,'-Destination',zip],{windowsHide:true,stdio:'pipe'});
const extensionZip=path.join(release,`学习助手浏览器扩展-${web?'Web-':''}${pkg.version}${index>2?'-build'+(index-1):''}.zip`);const AdmZip=require('adm-zip'),ez=new AdmZip();ez.addLocalFolder(path.join(root,'extension'));ez.writeZip(extensionZip);
const report={version:pkg.version,folder:name,sourceFilesVerified:verified.length,externalFilesVerified:externalVerified.length,asarSha256:hash(fs.readFileSync(archive)),zipSha256:hash(fs.readFileSync(zip)),extensionZipSha256:hash(fs.readFileSync(extensionZip))};fs.writeFileSync(path.join(release,name+'-checksums.json'),JSON.stringify(report,null,2),'utf8');console.log(JSON.stringify(report,null,2));console.log(out);
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
