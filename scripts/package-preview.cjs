'use strict';
const fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const dest=path.join(root,'release','学习助手-体验版');
const pkg=require('../package.json');
const runtime=path.join(path.dirname(require.resolve('electron')),'dist');
if(process.platform!=='win32'||!fs.existsSync(path.join(runtime,'electron.exe'))) throw Error('请在 Windows 安装开发依赖后打包。');
const app=path.join(dest,'resources','app');
fs.mkdirSync(path.join(app,'scripts'),{recursive:true});
for(const file of fs.readdirSync(runtime)){
  fs.cpSync(path.join(runtime,file),path.join(dest,file==='electron.exe'?'学习助手.exe':file),{recursive:true});
}
for(const file of ['preview.cjs','lecture.cjs','preview-preload.cjs'])
  fs.copyFileSync(path.join(__dirname,file),path.join(app,'scripts',file));
for(const dep of ['sherpa-onnx-node','sherpa-onnx-win-x64'])
  fs.cpSync(path.join(root,'node_modules',dep),path.join(app,'node_modules',dep),{recursive:true});
fs.cpSync(path.join(root,'dist'),path.join(app,'dist'),{recursive:true});
fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({
  name:'study-assistant-preview',productName:'学习助手 · 体验版',version:pkg.version,main:'scripts/preview.cjs'
}));
console.log(path.join(dest,'学习助手.exe'));
