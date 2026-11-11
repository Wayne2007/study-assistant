const { test } = require('node:test');
const assert = require('node:assert/strict');
const { completion } = require('../src/core/ai.cjs');
const { normalizeUsage, emptyUsage, accumulateUsage, usageMilestone, processTasks, runQueue } = require('../src/core/jobs.cjs');
const settings = { baseUrl: 'http://127.0.0.1:1234/v1', model: 'test', maxTokens: 12000 };
test('legacy output caps are never sent, even when old settings contain maxTokens', async () => {
  let body;
  const answer = await completion(settings, [{ role: 'user', content: '完整解释' }], {
    fetchImpl: async (_url, options) => {
      body = JSON.parse(options.body);
      return { ok: true, json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: '完整讲解' } }] }) };
    }
  });
  assert.equal(answer, '完整讲解');
  assert.equal('max_tokens' in body, false);
  assert.equal('max_completion_tokens' in body, false);
});
test('provider-reported usage is recorded even when its own output limit truncates a response', async () => {
  const reported = [];
  await assert.rejects(() => completion(settings, [], {
    onUsage: usage => reported.push(usage),
    fetchImpl: async () => ({ ok: true, json: async () => ({ usage: { prompt_tokens: 20000, completion_tokens: 40000, total_tokens: 60000 }, choices: [{ finish_reason: 'length', message: { content: '未完成' } }] }) })
  }), /长度上限/);
  assert.deepEqual(reported, [{ prompt: 20000, completion: 40000, total: 60000, reported: true }]);
});
test('missing usage is explicitly unknown, not recorded as a free request', () => {
  const totals = emptyUsage(); accumulateUsage(totals, normalizeUsage());
  assert.equal(totals.unknownRequests, 1); assert.equal(totals.reportedRequests, 0);
  assert.deepEqual(normalizeUsage({ input_tokens: 90000, output_tokens: 30000 }), { prompt: 90000, completion: 30000, total: 120000, reported: true });
  assert.equal(normalizeUsage({ total_tokens: -1 }).reported, false);
});
test('usage milestones notify without enforcing a task budget or repeating the same threshold', () => {
  assert.equal(usageMilestone(49999, 50000, 50000), 50000);
  assert.equal(usageMilestone(50000, 51000, 50000), null);
  assert.equal(usageMilestone(51000, 175000, 50000), 150000);
  const totals = emptyUsage(); for (let i = 0; i < 20; i++) accumulateUsage(totals, { prompt: 10000, completion: 100000, total: 110000, reported: true });
  assert.equal(totals.total, 2200000); assert.equal(totals.reportedRequests, 20);
});
test('requests have no application-imposed deadline and remain manually cancellable', async () => {
  const controller = new AbortController(); let received;
  await completion(settings, [], { signal: controller.signal, fetchImpl: async (_u, options) => {
    received = options.signal; return { ok: true, json: async () => ({ choices: [{ message: { content: 'done' } }] }) };
  } });
  assert.equal(received, controller.signal);
});
test('model output limits shrink batches finitely and preserve every page', async () => {
  const material = { completedBatches: [] }, completed = [], attempts = [];
  await processTasks(material, { batches: [[1,2,3,4,5,6].map(page=>({page}))], runBatch: async pages => {
    attempts.push(pages); if (pages.length > 2) throw Object.assign(new Error('provider length'), { code: 'OUTPUT_TRUNCATED' });
    completed.push(...pages); return 1;
  } });
  assert.deepEqual([...new Set(completed)].sort((a,b)=>a-b), [1,2,3,4,5,6]);
  assert.ok(attempts.length < 20); assert.ok(material.analysisTasks.every(t=>t.done)); assert.deepEqual(material.completedBatches,[0]);
});
test('retry after adaptive splitting resumes the child checkpoint instead of repeating saved work', async () => {
  const material = { completedBatches: [] }, batches = [[{page:1},{page:2},{page:3}]], calls=[];
  await assert.rejects(()=>processTasks(material,{batches,runBatch:async pages=>{
    calls.push(pages.join(','));
    if(pages.length===3) throw Object.assign(new Error('context'),{code:'CONTEXT_LIMIT'});
    if(pages[0]===2) throw new Error('temporary failure'); return 1;
  }}),/temporary failure/);
  const restored=JSON.parse(JSON.stringify(material)), retry=[];
  await processTasks(restored,{batches,runBatch:async pages=>{retry.push(pages.join(','));return 1;}});
  assert.deepEqual(retry,['2,3']); assert.deepEqual(restored.completedBatches,[0]);
});
test('existing 0.1.0 completed batch indices migrate without reprocessing', async () => {
  const material={completedBatches:[0]},calls=[];
  await processTasks(material,{batches:[[{page:1},{page:2}],[{page:2},{page:3}]],runBatch:async pages=>{calls.push(pages);return 0;}});
  assert.deepEqual(calls,[[2,3]]); assert.deepEqual(material.completedBatches,[0,1]);
});
test('one file hitting a single-page limit does not stop remaining files', async () => {
  const called=[];
  const result=await runQueue(['too-large','next-file'],async name=>{
    called.push(name); return processTasks({completedBatches:[]},{batches:[[{page:1}]],runBatch:async()=>{
      if(name==='too-large') throw Object.assign(new Error('single page exceeds provider'),{code:'OUTPUT_TRUNCATED'}); return 2;
    }});
  });
  assert.deepEqual(called,['too-large','next-file']); assert.equal(result.failures.length,1); assert.equal(result.results[0].id,'next-file');
});
test('cancel stops the multi-file queue without starting another file',async()=>{
  const controller=new AbortController(),calls=[];
  const result=await runQueue(['one','two','three'],async id=>{calls.push(id);controller.abort();return true;},{signal:controller.signal});
  assert.deepEqual(calls,['one']); assert.equal(result.canceled,true); assert.equal(result.remaining,2);
});
test('provider context limit is recognized without echoing its response into user errors',async()=>{
  await assert.rejects(()=>completion(settings,[],{fetchImpl:async()=>({ok:false,status:400,json:async()=>({error:{code:'context_length_exceeded',message:'private upstream trace'}})})}),error=>error.code==='CONTEXT_LIMIT'&&!error.message.includes('private'));
});
