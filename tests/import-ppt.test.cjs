const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {inspectPresentation,preparePresentation,convertLegacyPpt,removeUncommittedImport}=require('../src/core/import-ppt.cjs');
const {fixture}=require('./helpers.cjs');
function root(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ppt-import-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;}
test('import accepts legacy PPT extensions, enforces the existing size bound and hashes original bytes',t=>{
  const dir=root(t),file=path.join(dir,'中文 大写.PPT'),bytes=Buffer.from('d0cf11e0a1b11ae1','hex');fs.writeFileSync(file,bytes);const info=inspectPresentation(file);assert.equal(info.extension,'.ppt');assert.equal(info.hash,crypto.createHash('sha256').update(bytes).digest('hex'));assert.throws(()=>inspectPresentation(path.join(dir,'unsupported.doc')),/请选择/);
  fs.truncateSync(file,150*1024*1024+1);assert.throws(()=>inspectPresentation(file),/150 MB/);
});
test('legacy import keeps the original and extracts the converted copy while retaining original provenance',async t=>{
  const dir=root(t),file=path.join(dir,'lecture.ppt'),bytes=Buffer.from('original binary content');fs.writeFileSync(file,bytes);const out=path.join(dir,'out');let calls=0;
  const result=await preparePresentation(file,out,{convert:async(input,output,assetDir)=>{calls++;assert.deepEqual(fs.readFileSync(input),bytes);assert.equal(path.basename(input),'original.ppt');fixture(output);fs.writeFileSync(path.join(assetDir,'slide-1.png'),'synthetic preview');}});
  assert.equal(calls,1);assert.equal(result.sourceFile,'source.pptx');assert.equal(result.originalFile,'original.ppt');assert.equal(result.convertedFrom,'ppt');assert.equal(result.slides.length,2);assert.equal(result.slides[0].preview,'slide-1.png');assert.equal(result.slides[1].notes,'先看抵消阶数');assert.equal(result.hash,inspectPresentation(file).hash);assert.notEqual(result.hash,inspectPresentation(path.join(out,'source.pptx')).hash);assert.deepEqual(fs.readFileSync(file),bytes);assert.deepEqual(fs.readFileSync(path.join(out,'original.ppt')),bytes);
});
test('PPTX and PPTM import bypasses legacy conversion without changing the source',async t=>{
  const dir=root(t);for(const ext of ['pptx','pptm']){const file=fixture(path.join(dir,'lesson.'+ext)),before=fs.readFileSync(file);const result=await preparePresentation(file,path.join(dir,ext),{convert:()=>{throw Error('must not run conversion');}});assert.equal(result.sourceFile,'source.'+ext);assert.equal(result.slides.length,2);assert.equal(result.originalFile,undefined);assert.deepEqual(fs.readFileSync(file),before);}
});
test('PowerPoint errors are actionable and do not echo subprocess output or original paths',async t=>{
  const dir=root(t),output=path.join(dir,'source.pptx');
  for(const [stdout,expected] of [['BUSY',/正在使用/],['MISSING',/PowerPoint 自动化接口/],['PAGE_LIMIT',/500 页/],['FAILED private-path-secret',/转换未完成/],['OK',/转换未完成/]]){
    let count=0;await assert.rejects(()=>convertLegacyPpt('copied.ppt',output,dir,{script:'script.ps1',execute:(_exe,args,options,callback)=>{count++;assert.equal(options.windowsHide,true);assert.ok(args.includes('-File'));callback(null,stdout);}}),error=>expected.test(error.message)&&!error.message.includes('private-path-secret'));assert.equal(count,1);
  }
});
test('conversion cancellation uses a cooperative marker and removes it after the worker exits',async t=>{
  const dir=root(t),controller=new AbortController();await assert.rejects(()=>convertLegacyPpt('input.ppt',path.join(dir,'source.pptx'),dir,{script:'script.ps1',signal:controller.signal,execute:(_exe,args,_options,callback)=>{controller.abort();const marker=args[args.indexOf('-CancelFile')+1];assert.equal(fs.readFileSync(marker,'utf8'),'cancel');callback(null,'CANCELED');}}),/取消/);assert.ok(!fs.existsSync(path.join(dir,'conversion-cancel.request')));
  await assert.rejects(()=>preparePresentation('input.ppt',path.join(dir,'uncreated'),{signal:controller.signal}),/取消/);assert.ok(!fs.existsSync(path.join(dir,'uncreated')));
});
test('failed staging cleanup is restricted to a single UUID directory inside material storage',t=>{
  const dir=root(t),staging=path.join(dir,'materials',crypto.randomUUID());fs.mkdirSync(staging,{recursive:true});fs.writeFileSync(path.join(staging,'partial.pptx'),'partial');assert.throws(()=>removeUncommittedImport(dir,dir),/校验失败/);assert.throws(()=>removeUncommittedImport(dir,path.join(dir,'materials')),/校验失败/);assert.throws(()=>removeUncommittedImport(dir,path.join(dir,crypto.randomUUID())),/校验失败/);assert.ok(fs.existsSync(staging));removeUncommittedImport(dir,staging);assert.ok(!fs.existsSync(staging));assert.ok(fs.existsSync(dir));
});
