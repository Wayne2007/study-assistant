function emptyUsage() { return { prompt: 0, completion: 0, total: 0, reportedRequests: 0, unknownRequests: 0, notices: [],reasoning:0,reasoningRequests:0,cachedPrompt:0,cachedPromptRequests:0,localCacheHits:0 }; }
function normalizeUsage(raw) {
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
  const prompt = count(raw?.prompt_tokens ?? raw?.input_tokens);
  const completion = count(raw?.completion_tokens ?? raw?.output_tokens);
  const total = count(raw?.total_tokens) ?? (prompt !== null && completion !== null ? prompt + completion : null);
  const reasoning=count(raw?.completion_tokens_details?.reasoning_tokens??raw?.reasoning_tokens),cached=count(raw?.prompt_cache_hit_tokens??raw?.prompt_tokens_details?.cached_tokens??raw?.input_tokens_details?.cached_tokens);
  return { prompt: prompt ?? 0, completion: completion ?? 0, total: total ?? 0, reported: total !== null,...(reasoning!==null?{reasoning}:{}),...(cached!==null?{cachedPrompt:cached}:{}) };
}
function accumulateUsage(target, usage) {
  target.prompt += usage.prompt; target.completion += usage.completion; target.total += usage.total;
  if (usage.reported) target.reportedRequests++; else target.unknownRequests++;
  if(usage.reasoning!==undefined){target.reasoning=(target.reasoning||0)+usage.reasoning;target.reasoningRequests=(target.reasoningRequests||0)+1;}
  if(usage.cachedPrompt!==undefined){target.cachedPrompt=(target.cachedPrompt||0)+usage.cachedPrompt;target.cachedPromptRequests=(target.cachedPromptRequests||0)+1;}
}
function usageMilestone(before, after, step) { return Math.floor(after / step) > Math.floor(before / step) ? Math.floor(after / step) * step : null; }
function initializeTasks(material, batches) {
  material.completedBatches ||= [];
  if (!material.analysisTasks) material.analysisTasks = batches.map((batch, i) => ({ id: `b${i}`, root: i, pages: batch.map(s => s.page), done: (material.completedBatches || []).includes(i) }));
  return material.analysisTasks;
}
function splitTask(task) {
  if (task.pages.length < 2) return null;
  const mid = Math.ceil(task.pages.length / 2);
  const offset = task.pages.length > 2 ? mid - 1 : mid;
  return [task.pages.slice(0, mid), task.pages.slice(offset)].map((pages, i) => ({ id: `${task.id}.${i}`, root: task.root, pages, done: false }));
}
async function processTasks(material, options) {
  const { batches, signal, runBatch, save = () => {}, progress = () => {} } = options;
  const tasks = initializeTasks(material, batches);
  let added = 0;
  for (let i = 0; i < tasks.length;) {
    if (signal?.aborted) throw new Error('处理已取消，已完成的题目已保留。');
    const task = tasks[i];
    if (task.done) { i++; continue; }
    progress(task, tasks.filter(t => t.done).length + 1, tasks.length);
    try {
      added += await runBatch(task.pages);
      task.done = true;
      const siblings = tasks.filter(t => t.root === task.root);
      if (siblings.every(t => t.done) && !material.completedBatches.includes(task.root)) material.completedBatches.push(task.root);
      save(); i++;
    } catch (error) {
      if (signal?.aborted) throw error;
      const children = ['OUTPUT_TRUNCATED', 'CONTEXT_LIMIT'].includes(error.code) ? splitTask(task) : null;
      if (!children) throw error;
      tasks.splice(i, 1, ...children); save();
      options.onSplit?.(task, children, error);
    }
  }
  return added;
}
async function runQueue(ids, runOne, { signal, onStart = () => {} } = {}) {
  const results = [], failures = [];
  for (let i = 0; i < ids.length; i++) {
    if (signal?.aborted) break;
    onStart(ids[i], i + 1, ids.length);
    try { results.push({ id: ids[i], result: await runOne(ids[i]) }); }
    catch (error) { failures.push({ id: ids[i], error: error.message }); if (signal?.aborted) break; }
  }
  return { results, failures, canceled: !!signal?.aborted, remaining: ids.length - results.length - failures.length };
}
module.exports = { emptyUsage, normalizeUsage, accumulateUsage, usageMilestone, initializeTasks, splitTask, processTasks, runQueue };
