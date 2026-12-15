const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Store } = require('../src/core/store.cjs');
const { extractPpt, math, xml } = require('../src/core/ppt.cjs');
const { parseResults, makeBatches, completion, validateSettings } = require('../src/core/ai.cjs');
const { addDemo } = require('./fixtures/demo.cjs');
const { fixture, aiExercise } = require('./helpers.cjs');
function temp(t) { const root=fs.mkdtempSync(path.join(os.tmpdir(),'shiti-unit-')); t.after(()=>fs.rmSync(root,{recursive:true,force:true})); return root; }
test('PPT follows presentation order, extracts math, notes, embedded images and provenance', t => {
  const root=temp(t); const result=extractPpt(fixture(path.join(root,'lesson.pptx')),path.join(root,'assets'));
  assert.equal(result.slides.length,2); assert.equal(result.slides[0].text,'第一章：极限');
  assert.equal(result.slides[1].page,2); assert.match(result.slides[1].text,/\\frac\{x\}\{2\}/); assert.equal(result.slides[1].notes,'先看抵消阶数');
  assert.equal(result.slides[1].images.length,1); assert.ok(fs.existsSync(path.join(root,'assets',result.slides[1].images[0]))); assert.equal(result.hash.length,64);
});
test('PPTM is parsed as data without executing macro contents', t => {
  const root=temp(t); const file=fixture(path.join(root,'lesson.pptm')); const AdmZip=require('adm-zip'); const zip=new AdmZip(file);zip.addFile('ppt/vbaProject.bin',Buffer.from('DO NOT EXECUTE'));zip.writeZip(file);
  assert.equal(extractPpt(file,path.join(root,'out')).slides.length,2);
});
test('Corrupt, unsupported, and entity-bearing files are rejected', t=>{
  const root=temp(t);const file=path.join(root,'bad.pptx');fs.writeFileSync(file,'not a zip');
  assert.throws(()=>extractPpt(file,path.join(root,'out')),/无法读取/);assert.throws(()=>extractPpt('bad.ppt',root),/仅支持/);assert.throws(()=>xml('<!DOCTYPE x [<!ENTITY a "bad">]><x/>'),/实体/);
});
test('Office Math preserves roots, powers and matrix cell boundaries',()=>{
  const doc=xml('<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><m:rad><m:e><m:sSup><m:e><m:r><m:t>x</m:t></m:r></m:e><m:sup><m:r><m:t>2</m:t></m:r></m:sup></m:sSup></m:e></m:rad><m:m><m:mr><m:e><m:r><m:t>1</m:t></m:r></m:e><m:e><m:r><m:t>2</m:t></m:r></m:e></m:mr></m:m></m:oMath>');
  assert.equal(math(doc.documentElement),'\\sqrt{{x}^{2}}\\begin{matrix}1&2\\end{matrix}');
});
test('AI result rejects fictitious pages, incomplete steps, and invalid levels before saving',()=>{
  assert.equal(parseResults(JSON.stringify({exercises:[aiExercise()]}),[1,2])[0].difficulty,'中等');
  assert.throws(()=>parseResults(JSON.stringify({exercises:[aiExercise({sourcePages:[999]})]}),[1,2]),/来源页/);
  assert.throws(()=>parseResults(JSON.stringify({exercises:[aiExercise({steps:[{title:'略',content:'略'}]})]}),[1,2]),/完整步骤/);
  assert.throws(()=>parseResults(JSON.stringify({exercises:[aiExercise({difficulty:'未知'})]}),[1,2]),/难度/);
  assert.throws(()=>parseResults('{"exercises":[',[1]),/JSON/);
});
test('Batches overlap without dropping or duplicating the trailing range',()=>{
  for(let n=1;n<=30;n++) { const slides=Array.from({length:n},(_,i)=>({page:i+1}));const batches=makeBatches(slides);assert.deepEqual([...new Set(batches.flat().map(s=>s.page))],slides.map(s=>s.page));assert.ok(batches.every(b=>b.length<=6));if(batches.length>1) assert.equal(batches[0].at(-1).page,batches[1][0].page); }
});
test('Library survives restart and preserves notes, mastery, exclusions and backup',t=>{
  const root=temp(t),store=new Store(root);store.data.materials.push({id:'m1',courseId:'linear'});store.addResults('m1',[aiExercise(),aiExercise({title:'基础题',problem:'计算 $1+1$。',difficulty:'简单'})]);
  const e=store.data.exercises[0];store.patchExercise(e.id,{notes:'参数不能随便除。',mastery:'review'});
  const reload=new Store(root);assert.equal(reload.data.exercises[0].notes,'参数不能随便除。');assert.equal(reload.data.exercises[0].mastery,'review');assert.equal(reload.data.exercises[1].included,true);assert.equal(fs.readFileSync(path.join(root,'library.sqlite')).subarray(0,15).toString(),'SQLite format 3');
});
test('Rerun deduplicates overlapping results and preserves personal changes',t=>{
  const store=new Store(temp(t));store.data.materials.push({id:'m',courseId:'linear'});assert.equal(store.addResults('m',[aiExercise()]),1);const e=store.data.exercises[0];store.patchExercise(e.id,{included:false,notes:'自己的理解'});assert.equal(store.addResults('m',[aiExercise()]),0);assert.equal(e.included,false);assert.equal(e.notes,'自己的理解');
});
test('Invalid chapter changes and unreadable databases do not overwrite existing records',t=>{
  const root=temp(t),s=new Store(root);addDemo(s);assert.throws(()=>s.patchExercise(s.data.exercises[0].id,{chapterId:'absent'}),/章节不存在/);fs.writeFileSync(s.file,'broken');assert.throws(()=>new Store(root),/没有覆盖/);assert.equal(fs.readFileSync(s.file,'utf8'),'broken');
});
test('Demo stays explicitly marked and simple exercises remain excluded',t=>{
  const s=new Store(temp(t));addDemo(s);addDemo(s);assert.equal(s.data.exercises.length,5);assert.ok(s.data.exercises.every(e=>e.demo && !e.materialId));assert.equal(s.data.exercises.filter(e=>!e.included).length,1);
});
test('AI connection validates HTTPS and builds a compatible request without exposing credentials',async()=>{
  assert.throws(()=>validateSettings({baseUrl:'http://online.example/v1',model:'m'}),/HTTPS/);
  assert.throws(()=>validateSettings({baseUrl:'https://user:pass@online.example/v1',model:'m'}),/密码/);
  let request;const reply=await completion({baseUrl:'http://127.0.0.1:1234/v1',model:'test',apiKey:'private-key'},[{role:'user',content:'测试'}],{fetchImpl:async(url,options)=>{request={url,options};return {ok:true,json:async()=>({choices:[{message:{content:'连接正常'}}]})};}});
  assert.equal(reply,'连接正常');assert.equal(request.url,'http://127.0.0.1:1234/v1/chat/completions');assert.equal(request.options.headers.Authorization,'Bearer private-key');assert.equal(JSON.parse(request.options.body).stream,false);
});
test('AI reports auth, truncation and cancellation with actionable errors',async()=>{
  const settings={baseUrl:'https://example.invalid/v1',model:'test'};
  await assert.rejects(()=>completion(settings,[],{fetchImpl:async()=>({ok:false,status:401})}),/密钥无效/);
  await assert.rejects(()=>completion(settings,[],{fetchImpl:async()=>({ok:true,json:async()=>({choices:[{finish_reason:'length',message:{content:'partial'}}]})})}),/长度上限/);
  const controller=new AbortController();controller.abort();await assert.rejects(()=>completion(settings,[],{signal:controller.signal,fetchImpl:async()=>{throw Error('cancelled');}}),/取消/);
});
