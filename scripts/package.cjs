const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root=path.resolve(__dirname,'..');
const pkg=require('../package.json');
async function main() {
  const runtime=path.join(root,'node_modules','electron','dist');
  if(!fs.existsSync(path.join(runtime,'electron.exe'))) throw Error('Electron 运行时尚未下载完成。');
  const stem=`拾题-${pkg.version}-win-x64`;
  const release=path.join(root,'release');fs.mkdirSync(release,{recursive:true});
  let name=stem,index=2;while(fs.existsSync(path.join(release,name)))name=`${stem}-build${index++}`;
  const out=path.join(release,name),stage=path.join(root,'.build',name);
  if(!out.startsWith(release+path.sep)||!stage.startsWith(root+path.sep))throw Error('打包路径校验失败。');
  fs.mkdirSync(stage,{recursive:true});
  fs.cpSync(path.join(root,'src'),path.join(stage,'src'),{recursive:true});
  fs.mkdirSync(path.join(stage,'scripts'),{recursive:true});
  for(const file of ['render-ppt.ps1','convert-ppt.ps1'])fs.copyFileSync(path.join(root,'scripts',file),path.join(stage,'scripts',file));
  fs.writeFileSync(path.join(stage,'package.json'),JSON.stringify({name:pkg.name,productName:pkg.productName,version:pkg.version,main:pkg.main,description:pkg.description},null,2),'utf8');
  const deps=Object.keys(pkg.dependencies),seen=new Set();
  while(deps.length){const dep=deps.shift();if(seen.has(dep))continue;seen.add(dep);const source=path.join(root,'node_modules',dep);fs.cpSync(source,path.join(stage,'node_modules',dep),{recursive:true});const metadata=JSON.parse(fs.readFileSync(path.join(source,'package.json'),'utf8'));deps.push(...Object.keys(metadata.dependencies||{}));}
  fs.cpSync(runtime,out,{recursive:true});
  fs.renameSync(path.join(out,'electron.exe'),path.join(out,`拾题-${pkg.version}.exe`));
  const asar=await import('@electron/asar');
  const archive=path.join(out,'resources','app.asar');
  await asar.createPackage(stage,archive);
  const verify=['src/core/manage.cjs','src/ui/manage.js','src/main.cjs','src/preload.cjs','src/ui/app.js','src/ui/study-format.js','src/ui/reader.js','src/ui/solution-layout.css','src/ui/math-text.js','src/ui/window-chrome.js','src/ui/window-chrome.css','src/ui/user-guide.js','src/ui/user-guide.css','src/ui/user-guide.md','src/core/guide.cjs','src/core/pdf.cjs','src/pdf-preload.cjs','src/ui/pdf-import.html','src/ui/pdf-import.mjs','src/ui/pdf-utils.mjs','src/core/ppt.cjs','src/core/import-ppt.cjs','src/core/window-chrome.cjs','src/ui/index.html','src/ui/styles.css','src/ui/usage.css','src/ui/features.js','src/ui/features.css','src/core/ai.cjs','src/core/cost.cjs','src/core/json.cjs','src/core/jobs.cjs','src/core/learning.cjs','src/core/store.cjs','src/core/content.cjs','src/core/math-check.cjs','src/core/math-worker.cjs','src/core/export.cjs','scripts/render-ppt.ps1','scripts/convert-ppt.ps1'];
  const hash=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
  for(const file of verify)if(hash(fs.readFileSync(path.join(root,file)))!==hash(asar.extractFile(archive,path.normalize(file))))throw Error(`打包内容不一致：${file}`);
  // PowerShell must read its script from the real filesystem, outside ASAR.
  fs.mkdirSync(path.join(out,'resources','scripts'),{recursive:true});
  for(const file of ['render-ppt.ps1','convert-ppt.ps1'])fs.copyFileSync(path.join(root,'scripts',file),path.join(out,'resources','scripts',file));
  fs.copyFileSync(path.join(root,'docs','使用说明.md'),path.join(out,'使用说明.md'));
  fs.copyFileSync(path.join(root,'src','ui','user-guide.md'),path.join(out,'使用指南.md'));
  if(fs.existsSync(path.join(stage,'src','core','demo.cjs')))throw Error('程序包不应包含内置案例。');
  fs.writeFileSync(path.join(out,'版本信息.txt'),`拾题 ${pkg.version}\r\nWindows x64 免安装版\r\n请双击 拾题-${pkg.version}.exe；请勿单独移动 exe。\r\napp.asar SHA256: ${hash(fs.readFileSync(archive))}\r\n`,'utf8');
  console.log(out);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
