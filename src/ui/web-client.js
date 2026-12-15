(() => {
  const events = new EventSource('/events');
  const api = {};
  for (const [method, channel] of Object.entries({
    onProgress:'job-progress', onUsage:'usage-update', onAssistantUpdate:'assistant-update'
  })) {
    api[method] = callback => {
      const listener = event => callback(JSON.parse(event.data));
      events.addEventListener(channel, listener);
      return () => events.removeEventListener(channel, listener);
    };
  }
  events.onerror = () => {
    document.body.classList.add('offline');
    document.getElementById('connection').hidden = false;
  };
  events.onopen = () => {
    document.body.classList.remove('offline');
    document.getElementById('connection').hidden = true;
  };
  async function invoke(channel, args) {
    let response;
    try {
      response = await fetch('/invoke/' + encodeURIComponent(channel), {
        method:'POST', headers:{'Content-Type':'application/json','X-Study':'1'},
        body:JSON.stringify(args)
      });
    } catch { throw Error('本机服务已断开，请重新启动学习助手。'); }
    if (!response.ok) throw Error(response.status===413?'提交的资料过大。':'无法连接本机学习助手。');
    const result = await response.json();
    if (!result.ok) throw Error(result.error);
    return result.data;
  }
  if (typeof window.createDropImporter === 'function')
    api.importDropped = window.createDropImporter((channel, args) => invoke(channel, args));
  window.notebook = new Proxy(api, {
    get(target, key) { return target[key] ?? ((...args) => invoke(key,args)); }
  });
  window.stopStudyService = async () => {
    await window.flushPendingNotes();
    await invoke('shutdown', []);
    events.close();
    document.getElementById('app').innerHTML='<div class="boot">已关闭本机服务，可以安全关闭此标签页。</div>';
  };
})();
