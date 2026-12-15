'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),Zip=require('adm-zip');
const root=path.resolve(__dirname,'..'),pkg=require('../package.json'),folder=process.argv[2]||`学习助手-${pkg.version}-win-x64`,dir=path.join(root,'release',folder),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const edition=folder.startsWith('学习助手-Web-')?'Web-':'';
 const report=JSON.parse(fs.readFileSync(path.join(root,'release',folder+'-checksums.json'),'utf8')),zipPath=path.join(root,'release',folder+'.zip'),suffix=folder.replace(`学习助手-${edition}${pkg.version}-win-x64`,''),extensionPath=path.join(root,'release',`学习助手浏览器扩展-${edition}${pkg.version}${suffix}.zip`);
 assert.equal(hash(fs.readFileSync(zipPath)),report.zipSha256);assert.equal(hash(fs.readFileSync(extensionPath)),report.extensionZipSha256);
 const archive=path.join(dir,'resources/app.asar');assert.equal(hash(fs.readFileSync(archive)),report.asarSha256);
 const asar=await import('@electron/asar');assert.equal(JSON.parse(asar.extractFile(archive,'package.json').toString()).version,pkg.version);
 const bundle=new Zip(zipPath),entries=new Map(bundle.getEntries().map(e=>[e.entryName.replaceAll('\\','/'),e])),selected=[`学习助手-${pkg.version}.exe`,'resources/app.asar','resources/extension/manifest.json','resources/extension/content.js','resources/extension/motion.js','resources/extension/floating.css','resources/extension/vendor/gsap-3.15.0.min.js','resources/native-host/StudyAssistantBridge.exe','使用说明.md','更新记录.md'];
 for(const file of selected){const entry=entries.get(folder+'/'+file);assert.ok(entry,file);assert.equal(hash(entry.getData()),hash(fs.readFileSync(path.join(dir,file))),file)}
 const extension=new Zip(extensionPath);let externalFiles=0,sourceFiles=0;
 function verifyExtension(d,prefix=''){for(const e of fs.readdirSync(d,{withFileTypes:true})){const rel=prefix+e.name,file=path.join(d,e.name);if(e.isDirectory())verifyExtension(file,rel+'/');else{const data=fs.readFileSync(file);assert.equal(hash(data),hash(fs.readFileSync(path.join(dir,'resources/extension',rel))));assert.equal(hash(data),hash(extension.readFile(rel)));externalFiles++}}}
 function verifySource(d,prefix='src'){for(const e of fs.readdirSync(d,{withFileTypes:true})){const rel=prefix+'/'+e.name,file=path.join(d,e.name);if(e.isDirectory())verifySource(file,rel);else{assert.equal(hash(fs.readFileSync(file)),hash(asar.extractFile(archive,path.normalize(rel))),rel);sourceFiles++}}}
 verifyExtension(path.join(root,'extension'));verifySource(path.join(root,'src'));
 const result={version:pkg.version,folder,sourceFiles,externalFiles,zipFilesCompared:selected.length,checksumsMatch:true,packagedVersionMatch:true};fs.writeFileSync(path.join(root,'docs',`产物校验-${edition}${pkg.version}.json`),JSON.stringify(result,null,2),'utf8');console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
