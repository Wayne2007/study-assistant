const {test}=require('node:test'),assert=require('node:assert/strict');
const {parseKnowledge,parseUnitResult,reconcileContentMap,buildContentMap}=require('../src/core/content.cjs');
function material(){return {id:'recovery',name:'lecture.pptx',courseName:'高数',slides:Array.from({length:18},(_,i)=>({page:i+1,title:'课件页',text:'原页内容',images:[]})),mapProgress:{candidates:[{kind:'theorem',title:'夹逼准则',chapter:'极限',startPage:2,endPage:3},{kind:'exercise',title:'例1 求极限',chapter:'极限',startPage:10,endPage:12}],completedBatches:[0,1],analysisTasks:[{id:'b0',root:0,pages:Array.from({length:12},(_,i)=>i+1),done:true},{id:'b1',root:1,pages:Array.from({length:9},(_,i)=>i+10),done:true}]}};}
test('a title page with an explicit empty notes array does not abort the following mathematics',()=>{
  assert.deepEqual(parseKnowledge('{"notes":[]}',[1],'极限'),[]);
  for(const raw of ['{}','{"notes":null}','{"notes":""}'])assert.throws(()=>parseKnowledge(raw,[1],'极限'));
});
test('empty theorems and examples remain retryable while empty concepts can be recorded without fabrication',()=>{
  assert.deepEqual(parseUnitResult('{"notes":[]}',{kind:'concept'},[1]),[]);
  for(const [kind,raw]of [['theorem','{"notes":[]}'],['exercise','{"exercises":[]}'],['property','{"notes":[null]}']])assert.throws(()=>parseUnitResult(raw,{kind},[1]),e=>e.code==='CONTENT_RESULT_INVALID');
  assert.throws(()=>parseUnitResult('{broken',{kind:'theorem'},[1]),e=>e.code==='INVALID_JSON');
});
test('merge recovery ignores unsupported additions and never replaces a separately scanned exercise with knowledge',()=>{
  const candidates=material().mapProgress.candidates,result=reconcileContentMap(candidates,[{kind:'concept',title:'没有原始依据的类别',chapter:'极限',startPage:10,endPage:12}]);
  assert.deepEqual(result.units.map(u=>u.kind),['theorem','exercise']);assert.ok(result.warnings.length);assert.ok(result.units.every(u=>u.recovered&&u.uncertainty));
});
test('recovery keeps distinct identifiers when an AI reclassification reuses an omitted candidate ID',()=>{
  const a={id:'7d0ed51d-a4ae-4d4a-af20-311f0b4481bb',kind:'property',title:'性质',chapter:'极限',startPage:2,endPage:3},b={...a,id:'c214fe35-f014-4c31-9729-78881ee407ac',kind:'concept',title:'概念'};
  const result=reconcileContentMap([a,b],[{...a,kind:'concept'}]);assert.equal(new Set(result.units.map(u=>u.id)).size,result.units.length);assert.equal(a.id,'7d0ed51d-a4ae-4d4a-af20-311f0b4481bb');
});
test('an incomplete cross-window merge retains every scanned candidate without rescanning',async()=>{
  const m=material();let calls=0;const result=await buildContentMap(m,'.',{vision:false},{request:async(_s,_messages,options)=>{calls++;assert.equal(options.task,'map_merge');return JSON.stringify({units:[m.mapProgress.candidates[0]]});},signal:new AbortController().signal,save:()=>{},progress:()=>{}});
  assert.equal(calls,1);assert.ok(result.units.some(u=>u.title==='例1 求极限'&&u.startPage===10&&u.endPage===12));assert.ok(result.units.some(u=>u.title==='夹逼准则'));assert.ok(result.warnings?.length);
});
