const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {Store}=require('../src/core/store.cjs');const {GUIDE_VERSION,readGuide,guideState,markGuideSeen}=require('../src/core/guide.cjs');
function root(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'guide-unit-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;}
test('first launch guide state persists separately without seeding lessons or changing settings',t=>{
  const dir=root(t),store=new Store(dir),before=fs.readFileSync(store.file);fs.writeFileSync(path.join(dir,'settings.json'),'{"model":"existing-model"}');const settings=fs.readFileSync(path.join(dir,'settings.json'));
  assert.equal(guideState(dir).seen,false);assert.deepEqual(store.data.exercises,[]);assert.deepEqual(store.data.materials,[]);assert.deepEqual(store.data.knowledge,[]);
  assert.equal(markGuideSeen(dir).seen,true);assert.equal(guideState(dir).seen,true);assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'guide-state.json'),'utf8')).seenVersion,GUIDE_VERSION);assert.deepEqual(fs.readFileSync(store.file),before);assert.deepEqual(fs.readFileSync(path.join(dir,'settings.json')),settings);assert.ok(!fs.existsSync(path.join(dir,'guide-state.json.tmp')));
});
test('missing, malformed or older guide state reopens help without touching the library',t=>{
  const dir=root(t),s=new Store(dir),before=fs.readFileSync(s.file),file=path.join(dir,'guide-state.json');
  for(const value of ['broken','null','{}',JSON.stringify({seenVersion:0})]){fs.writeFileSync(file,value);assert.equal(guideState(dir).seen,false);assert.deepEqual(fs.readFileSync(s.file),before);}
  markGuideSeen(dir);assert.equal(guideState(dir).seen,true);
});
test('the bundled guide explains the real workflow, costs and recovery without built-in lesson prompts',()=>{
  const content=readGuide();assert.equal((content.match(/^## [1-6]\. /gm)||[]).length,6);for(const term of ['保存配置','PPT / PPTX / PPTM / PDF','识别整题与笔记','校对内容范围','计算复核','独立作答','PDF','HTML','Markdown','可能收费','使用指南'])assert.ok(content.includes(term),term);assert.ok(!content.includes('先翻翻示例'));assert.ok(!fs.existsSync(path.join(__dirname,'../src/core/demo.cjs')));
});
