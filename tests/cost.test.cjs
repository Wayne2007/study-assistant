const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {reasoningOptions,ResponseCache,validatedRequest}=require('../src/core/cost.cjs');
const {requestBody,analysisMessage,parseResults}=require('../src/core/ai.cjs');
const {parseModelJSON}=require('../src/core/json.cjs');
const {normalizeUsage,emptyUsage,accumulateUsage}=require('../src/core/jobs.cjs');
const {aiExercise}=require('./helpers.cjs');
const settings={baseUrl:'https://api.deepseek.com/v1',model:'deepseek-flash',thinkingMode:'economy',reasoningAdapter:'auto'};
function cache(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'shiti-cost-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));return new ResponseCache(root);}
test('economy disables thinking for extraction and uses low effort for mathematical explanations',()=>{
 for(const task of ['map','map_merge','knowledge','verification_plan','connection','json_repair'])assert.deepEqual(reasoningOptions(settings,{task}),{thinking:{type:'disabled'}});
 assert.deepEqual(reasoningOptions(settings,{task:'exercise'}),{thinking:{type:'enabled'},reasoning_effort:'low'});
 assert.equal(reasoningOptions(settings,{task:'ask',deep:true}).reasoning_effort,'high');
 assert.equal(reasoningOptions({...settings,thinkingMode:'quality'},{task:'exercise'}).reasoning_effort,'high');
 assert.equal(reasoningOptions({...settings,thinkingMode:'quality'},{task:'map'}).thinking.type,'disabled');
});
test('unknown endpoints receive no provider-specific parameters unless explicitly configured',()=>{
 const custom={...settings,baseUrl:'https://api.deepseek.com.untrusted.example/v1'};assert.deepEqual(reasoningOptions(custom,{task:'map'}),{});
 assert.equal(reasoningOptions({...custom,reasoningAdapter:'deepseek'},{task:'exercise'}).reasoning_effort,'low');
 assert.deepEqual(reasoningOptions({...settings,thinkingMode:'provider'},{task:'exercise'}),{});
 const glm=reasoningOptions({...settings,baseUrl:'https://open.bigmodel.cn/api/paas/v4',model:'glm-4.6v-flash'},{task:'exercise'});assert.deepEqual(glm,{thinking:{type:'enabled'}});
});
test('known DeepSeek JSON requests use structured output without adding token limits',()=>{
 const body=requestBody(settings,[{role:'user',content:'只返回JSON'}],{json:true,task:'map'});assert.deepEqual(body.response_format,{type:'json_object'});assert.equal('max_tokens'in body,false);assert.equal('max_completion_tokens'in body,false);
 const generic=requestBody({...settings,baseUrl:'https://example.org/v1'},[],{json:true,task:'map'});assert.equal('response_format'in generic,false);
});
test('mapping and knowledge prompts contain no competing exercise generation schema and retain original pages',()=>{
 const m={courseName:'高数',name:'课件',slides:Array.from({length:100},(_,i)=>({page:i+1,title:'独立标题'+(i+1),text:'原页条件'+(i+1),images:[]}))};
 const batch=m.slides.slice(49,52),full=analysisMessage(m,batch,'.',{vision:false}),map=analysisMessage(m,batch,'.',{vision:false},{task:'map'}),notes=analysisMessage(m,batch,'.',{vision:false},{task:'knowledge'});
 for(const msg of [map,notes]){const text=msg.content[0].text;assert.doesNotMatch(text,/"exercises"|完整计算推导/);assert.ok(text.includes('原页条件50')&&text.includes('原页条件52'));assert.ok(!text.includes('独立标题1\n'));assert.ok(text.length<full.content[0].text.length);}
});
test('complete JSON wrapped in explanatory prose is extracted without fabricating truncated content',()=>{
 const raw=JSON.stringify({exercises:[aiExercise()]});assert.equal(parseResults('以下是结果：\n'+raw+'\n整理完成。',[1,2]).length,1);
 assert.throws(()=>parseModelJSON(raw.slice(0,-15)),e=>e.code==='INVALID_JSON');
});
test('malformed JSON receives only one non-thinking format repair and must still pass full validation',async()=>{
 let calls=0;const validate=raw=>parseResults(raw,[1,2]);const valid=JSON.stringify({exercises:[aiExercise({approach:'原思路\n说明'})]}),broken=valid.replace('原思路\\n说明','原思路\n说明');
 const result=await validatedRequest(settings,[],{task:'exercise',json:true,validate},async(_s,m,o)=>{calls++;if(calls===1)return broken;assert.equal(o.task,'json_repair');assert.equal(o.deep,false);assert.equal(m.length,1);assert.ok(typeof m[0].content==='string');return valid;});assert.equal(validate(result).length,1);assert.equal(calls,2);
 calls=0;await assert.rejects(()=>validatedRequest(settings,[],{task:'exercise',json:true,validate},async()=>{calls++;return broken;}));assert.equal(calls,2);
 calls=0;await assert.rejects(()=>validatedRequest(settings,[],{task:'exercise',json:true,validate},async()=>{calls++;return '{"exercises":[';}));assert.equal(calls,1);
});
test('valid JSON with missing required mathematics fields is never repaired into invented content',async()=>{
 let calls=0;await assert.rejects(()=>validatedRequest(settings,[],{task:'exercise',validate:r=>parseResults(r,[1,2])},async()=>{calls++;return '{"exercises":[{"title":"未完整识别"}]}';}));assert.equal(calls,1);
});
test('valid identical requests reuse local responses and model, credentials or effort changes invalidate the cache key',async t=>{
 const c=cache(t),body=requestBody(settings,[],{task:'summary'}),key=c.key(settings,body);let calls=0,hits=0;
 for(let i=0;i<2;i++)assert.equal(await c.run({key,onHit:()=>hits++},async()=>{calls++;return '结果';}),'结果');assert.equal(calls,1);assert.equal(hits,1);
 for(const changed of [{...settings,model:'different'},{...settings,apiKey:'different'},{...settings,thinkingMode:'quality'}])assert.notEqual(c.key(changed,requestBody(changed,[],{task:'summary'})),key);
});
test('failed validation is not cached, cancelled tasks do not call the service, and explicit bypass runs fresh',async t=>{
 const c=cache(t);let calls=0;const validate=s=>parseModelJSON(s),request=async()=>{calls++;return '{broken';};for(let i=0;i<2;i++)await assert.rejects(()=>c.run({key:'a'.repeat(64),validate},request));assert.equal(calls,2);
 const ac=new AbortController();ac.abort();await assert.rejects(()=>c.run({key:'b'.repeat(64),signal:ac.signal},request),/取消/);assert.equal(calls,2);
 for(let i=0;i<2;i++)await c.run({key:'c'.repeat(64),enabled:false},async()=>{calls++;return 'fresh';});assert.equal(calls,4);
});
test('reasoning and cached input are reported as subsets and never added again to total usage',()=>{
 const raw=normalizeUsage({prompt_tokens:100,completion_tokens:80,total_tokens:180,prompt_cache_hit_tokens:60,completion_tokens_details:{reasoning_tokens:50}}),total=emptyUsage();accumulateUsage(total,raw);assert.equal(total.total,180);assert.equal(total.reasoning,50);assert.equal(total.cachedPrompt,60);assert.equal(total.reasoningRequests,1);
 accumulateUsage(total,normalizeUsage({prompt_tokens:10,completion_tokens:5,total_tokens:15}));assert.equal(total.total,195);assert.equal(total.reasoningRequests,1);
});
