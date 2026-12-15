'use strict';
// One retry only for explicit throttling. Never replay an ambiguous timeout.
async function scheduled(invoke, { signal, timeout = 120000 } = {}) {
  const deadline = AbortSignal.timeout(timeout);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (combined.aborted) throw Error('请求已取消。');
    try {
      const value = await invoke(combined);
      if (combined.aborted) throw Error('请求已取消。');
      return value;
    } catch (e) {
      if (deadline.aborted) throw Error('等待服务超时，已停止本机请求。请检查服务后重试。');
      if (combined.aborted || e.status !== 429 || attempt) throw e;
      await require('node:timers/promises')
        .setTimeout(1000, undefined, { signal: combined })
        .catch(() => {});
    }
  }
}
function subject(course) {
  return course && (course.mode === 'math' || ['linear', 'calculus'].includes(course.id))
    ? 'math'
    : 'general';
}
module.exports = { scheduled, subject };
