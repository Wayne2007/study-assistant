(() => {
  'use strict';
  if (globalThis.__studyAssistantInstalled) return;
  globalThis.__studyAssistantInstalled = true;
  let host,
    shadow,
    panel,
    launcher,
    position,
    busy = false,
    currentAnswer = null,
    requestId,
    contextTimer,
    drag = null,
    videoElement,
    lastKey = '',
    history = [],
    statusTimer = null;
  const q = (s) => shadow.querySelector(s);
  const format = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const send = async (message) => {
    const result = await chrome.runtime.sendMessage(message);
    if (!result?.ok) throw Error(result?.error || '无法连接学习助手。');
    return result.result;
  };
  function context() {
    const candidates = [...document.querySelectorAll('video')].filter(
      (v) => v.getBoundingClientRect().width > 100
    );
    videoElement = candidates.find((v) => !v.paused) || candidates[0];
    if (!videoElement) throw Error('尚未找到视频播放器，请先打开并播放视频。');
    const u = new URL(location.href),
      bvid = u.pathname.split('/')[2],
      part = Number(u.searchParams.get('p')) || 1;
    return {
      url: `https://www.bilibili.com/video/${bvid}/?p=${part}`,
      bvid,
      part,
      title: (document.querySelector('h1')?.textContent || document.title).trim().slice(0, 300),
      position: videoElement.currentTime,
      duration: Number.isFinite(videoElement.duration) ? videoElement.duration : 0,
      paused: videoElement.paused,
      playbackRate: videoElement.playbackRate,
      videoKey: bvid + ':' + part,
    };
  }
  function build() {
    if (host) return;
    host = document.createElement('div');
    host.id = 'study-assistant-root';
    host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
    shadow = host.attachShadow({ mode: 'closed' });
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = chrome.runtime.getURL('floating.css');
    css.onload = () => {
      if (panel && !panel.hidden) place(innerWidth - panel.offsetWidth - 20, 105);
    };
    shadow.append(css);
    const math = document.createElement('link');
    math.rel = 'stylesheet';
    math.href = chrome.runtime.getURL('vendor/katex.min.css');
    shadow.append(math);
    const container = document.createElement('div');
    container.innerHTML = `<section class="panel" style="pointer-events:auto" aria-label="学习助手视频浮窗"><div class="header" tabindex="0" aria-label="拖动或用方向键移动浮窗"><span class="logo">学</span><span class="title">视频助手<span class="hint">拖动这里</span></span><button class="icon" id="minimize" aria-label="收起浮窗">−</button><button class="icon" id="close" aria-label="关闭浮窗并停止采集">×</button></div><div class="body"><div class="status" id="status" role="status">正在连接桌面软件…</div><div class="context"><strong id="video-title"></strong><br>当前播放 <span id="time"></span><span id="anchored"></span></div><div class="actions"><button class="button" id="summarize">总结最近片段</button><button class="button" id="reconnect">重连桌面</button></div><div class="course-link"><select id="course" aria-label="课程资料与收藏"></select><label><input type="checkbox" id="combine"> 结合本课课件</label></div><div class="clip-line"><button id="segments">分段总结</button><button id="forget">清空临时转写</button></div><div id="response"><div class="empty">在不懂的地方问一句。先播放几秒，让助手取得这段讲解的声音。</div></div><div class="save-row" id="save-row" hidden><button class="button" id="save">存入课程笔记</button></div><label for="question">就着当前内容，继续问 <span class="key-hint">Ctrl + Enter 发送</span></label><textarea id="question" maxlength="6000" placeholder="比如：这里为什么能这样变形？"></textarea><div class="send-row"><button class="button" id="cancel" hidden>停止回答</button><button class="button primary" id="ask">发送</button></div><div class="feedback" id="feedback" role="status"></div><details class="history"><summary>这个视频的问答记录</summary><div id="history"></div></details></div><footer class="footer"><span>仅提问时转写 · 关闭清空</span><div><button id="dock-left">靠左</button> <button id="dock-right">靠右</button></div></footer></section><button class="launcher" style="pointer-events:auto" hidden>问问这里</button>`;
    shadow.append(container);
    document.documentElement.append(host);
    panel = q('.panel');
    launcher = q('.launcher');
    q('#minimize').onclick = () => {
      panel.hidden = true;
      launcher.hidden = false;
      launcher.focus();
    };
    launcher.onclick = () => {
      panel.hidden = false;
      launcher.hidden = true;
      clamp();
      q('#question').focus();
    };
    q('#close').onclick = async () => {
      if (busy) {
        await cancel();
      }
      await send({ type: 'stop' }).catch(() => {});
      panel.hidden = true;
      launcher.hidden = true;
      clearInterval(contextTimer);
    };
    q('#dock-left').onclick = () => place(16, 105);
    q('#dock-right').onclick = () => place(innerWidth - panel.offsetWidth - 20, 105);
    const handle = q('.header');
    handle.onpointerdown = (e) => {
      if (e.target.closest('button') || e.button !== 0) return;
      const r = panel.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, left: r.x, top: r.y };
      handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove = (e) => {
      if (drag) place(drag.left + e.clientX - drag.x, drag.top + e.clientY - drag.y);
    };
    handle.onpointerup = handle.onpointercancel = () => (drag = null);
    handle.onkeydown = (e) => {
      if (e.target !== handle) return;
      const move = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
      if (move) {
        e.preventDefault();
        const r = panel.getBoundingClientRect();
        place(r.x + move[0], r.y + move[1]);
      }
    };
    q('#segments').onclick = () =>
      ask('将本次已转写的各个片段按时间范围分段总结，去掉重叠，跳过未收到的部分。');
    q('#forget').onclick = async () => {
      try {
        await send({ type: 'forget' });
        q('#feedback').textContent = '临时转写已清空，已保存的问答仍可查看。';
      } catch (e) {
        q('#feedback').textContent = e.message;
      }
    };
    q('#ask').onclick = () => ask(q('#question').value);
    q('#summarize').onclick = () =>
      ask('请总结当前收到的最近片段，整理核心概念、方法和必要条件。不推测未收到的整集内容。');
    q('#cancel').onclick = cancel;
    q('#course').onchange = () => {
      q('#combine').checked = false;
    };
    q('#reconnect').onclick = connect;
    q('#save').onclick = save;
    q('#question').onkeydown = (e) => {
      if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault();
        ask(q('#question').value);
      }
    };
    panel.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        panel.hidden = true;
        launcher.hidden = false;
      }
    };
    window.addEventListener('resize', clamp);
    place(innerWidth - panel.offsetWidth - 20, 105);
    globalThis.StudyFloatingMotion?.mount(shadow);
  }
  function place(x, y) {
    x = Math.max(8, Math.min(x, innerWidth - panel.offsetWidth - 8));
    y = Math.max(8, Math.min(y, innerHeight - panel.offsetHeight - 8));
    panel.style.right = 'auto';
    panel.style.left = x + 'px';
    panel.style.top = y + 'px';
    position = { x, y };
  }
  function clamp() {
    if (!panel.hidden) {
      const r = panel.getBoundingClientRect();
      place(r.x, r.y);
    }
  }
  function renderMath(node, text) {
    node.replaceChildren();
    const pattern = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;
    let last = 0;
    for (const m of text.matchAll(pattern)) {
      node.append(document.createTextNode(text.slice(last, m.index)));
      const span = document.createElement('span');
      try {
        katex.render(m[1] || m[2] || m[3] || m[4], span, {
          displayMode: !!(m[1] || m[2]),
          throwOnError: false,
          trust: false,
          maxExpand: 500,
        });
      } catch {
        span.textContent = m[0];
      }
      node.append(span);
      last = m.index + m[0].length;
    }
    node.append(document.createTextNode(text.slice(last)));
  }
  function showAnswer(answer) {
    currentAnswer = answer;
    const root = q('#response');
    root.replaceChildren();
    const question = document.createElement('p');
    question.className = 'question';
    question.textContent = answer.question;
    const body = document.createElement('div');
    body.className = 'answer';
    renderMath(body, answer.answer);
    const anchor = document.createElement('button');
    anchor.className = 'anchor';
    anchor.textContent = '回到提问位置 · ' + format(answer.meta.position);
    anchor.onclick = () => {
      if (context().videoKey !== answer.videoKey) {
        q('#feedback').textContent = '该回答来自另一个分集，请返回对应分集查看。';
        return;
      }
      videoElement.currentTime = answer.meta.position;
    };
    const basis = document.createElement('div');
    basis.className = 'answer-basis';
    basis.textContent =
      answer.inputMode === 'transcript' ? '依据语音识别文字 · 未读取画面' : '依据提供的声音与画面';
    root.append(question, basis, body, anchor);
    if (answer.segments?.length) basis.textContent += ' · ' + answer.segments.length + ' 段';
    if (answer.courseId && !answer.refs?.length) basis.textContent += ' · 未标注课件引用';
    for (const r of answer.refs || []) {
      const ref = document.createElement('details'),
        title = document.createElement('summary');
      title.textContent = '[' + r.num + '] ' + r.title + (r.page ? ' · 第 ' + r.page + ' 页' : '');
      ref.append(title, document.createTextNode(r.excerpt));
      root.append(ref);
    }
    q('#anchored').textContent = ' · 提问 ' + format(answer.meta.position);
    q('#save-row').hidden = false;
    q('#save').disabled = false;
    delete q('#save').dataset.state;
    q('#save').textContent = '存入课程笔记';
    clamp();
  }
  function setBusy(value) {
    busy = value;
    q('#feedback').dataset.busy = String(value);
    q('#ask').disabled = q('#summarize').disabled = value;
    q('#cancel').hidden = !value;
    q('#question').disabled = value;
    for (const id of ['#forget', '#combine', '#segments', '#course']) q(id).disabled = value;
  }
  async function ask(question) {
    if (busy) return;
    question = String(question || '').trim();
    if (!question) {
      q('#feedback').textContent = '先写下你想问的问题。';
      return;
    }
    let meta;
    try {
      meta = context();
    } catch (e) {
      q('#feedback').textContent = e.message;
      return;
    }
    setBusy(true);
    requestId = crypto.randomUUID();
    const id = requestId;
    q('#feedback').textContent = '正在识别最近片段的声音，可以停止。';
    const poll = setInterval(async () => {
      if (id !== requestId || !busy) return;
      try {
        const current = await send({ type: 'request-status', requestId: id });
        if (id !== requestId || !busy) return;
        const stages = {
          preparing: '正在准备最近片段…',
          transcribing: '正在把最近片段的声音转成文字，可以停止。',
          answering: '声音已识别，正在由文字模型回答，可以停止。',
        };
        if (stages[current?.stage]) q('#feedback').textContent = stages[current.stage];
      } catch {}
    }, 800);
    statusTimer = poll;
    try {
      const answer = await send({
        type: 'ask',
        question,
        meta,
        requestId: id,
        courseId: q('#combine').checked ? q('#course').value : undefined,
      });
      if (id !== requestId || context().videoKey !== meta.videoKey || answer.videoKey !== meta.videoKey)
        return;
      showAnswer(answer);
      q('#question').value = '';
      history.push(answer);
      renderHistory();
      q('#feedback').textContent = '回答已留在该视频记录中。内容可按需存入课程笔记。';
    } catch (e) {
      if (id === requestId) q('#feedback').textContent = e.message;
    } finally {
      clearInterval(poll);
      if (statusTimer === poll) statusTimer = null;
      if (id === requestId) setBusy(false);
    }
  }
  async function cancel() {
    clearInterval(statusTimer);
    statusTimer = null;
    const id = requestId;
    requestId = crypto.randomUUID();
    setBusy(false);
    q('#feedback').textContent = '已请求停止。';
    if (id) await send({ type: 'cancel', requestId: id }).catch(() => {});
  }
  async function save() {
    if (!currentAnswer) return;
    const button = q('#save');
    button.disabled = true;
    button.dataset.state = 'saving';
    button.textContent = '正在存入…';
    try {
      await send({ type: 'save', id: currentAnswer.id, courseId: q('#course').value });
      button.dataset.state = 'saved';
      button.textContent = '已存入课程笔记';
      q('#feedback').textContent = '可以回桌面软件的课程笔记查看，原视频时间点已保留。';
    } catch (e) {
      q('#feedback').textContent = e.message;
      button.disabled = false;
      delete button.dataset.state;
      button.textContent = '存入课程笔记';
    }
  }
  function renderHistory() {
    const list = q('#history');
    list.replaceChildren();
    for (const answer of history.slice(-10).reverse()) {
      const b = document.createElement('button');
      b.className = 'button';
      b.textContent = format(answer.meta.position) + ' · ' + answer.question;
      b.onclick = () => showAnswer(answer);
      list.append(b);
    }
  }
  async function connect() {
    q('#combine').checked = false;
    q('#status').textContent = '正在连接桌面软件…';
    try {
      const status = await send({ type: 'status' });
      q('#status').textContent = status.recording
        ? '桌面已连接 · 当前视频声音采集中'
        : '桌面已连接 · 点击浏览器工具栏图标启用采集';
      q('#status').textContent += ' · 语音转文字';
      const select = q('#course'),
        selected = select.value;
      select.replaceChildren();
      for (const c of status.courses) {
        const option = document.createElement('option');
        option.value = c.id;
        option.textContent = c.name;
        select.append(option);
      }
      if (status.courses.some((c) => c.id === selected)) select.value = selected;
      if (select.value !== selected) q('#combine').checked = false;
      const meta = context(),
        list = await send({ type: 'history', meta });
      if (context().videoKey === meta.videoKey) {
        history = list;
        renderHistory();
      }
    } catch (e) {
      q('#status').textContent = e.message;
    }
  }
  function tick() {
    try {
      const meta = context();
      q('#video-title').textContent = meta.title;
      q('#time').textContent = format(meta.position);
      if (meta.videoKey !== lastKey) {
        if (busy) void cancel();
        send({ type: 'forget' }).catch(() => {});
        q('#combine').checked = false;
        lastKey = meta.videoKey;
        history = [];
        renderHistory();
        currentAnswer = null;
        q('#save-row').hidden = true;
        q('#anchored').textContent = '';
        q('#response').textContent = '已切换分集。请播放几秒，等待新片段缓存。';
        connect();
      }
      send({ type: 'context', meta }).catch((e) => {
        q('#status').textContent = e.message;
      });
    } catch (e) {
      q('#status').textContent = e.message;
    }
  }
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg.type === 'capture-stopped') {
      if (host) {
        q('#status').textContent = msg.reason || '采集已停止。';
        clearInterval(contextTimer);
      }
      reply(true);
      return false;
    }
    if (msg.type === 'get-context') {
      try {
        reply(context());
      } catch (e) {
        reply({ error: e.message });
      }
      return false;
    }
    if (msg.type === 'open-assistant') {
      build();
      panel.hidden = false;
      launcher.hidden = true;
      clearInterval(contextTimer);
      try {
        lastKey = context().videoKey;
        tick();
        contextTimer = setInterval(tick, 700);
        connect();
      } catch (e) {
        q('#feedback').textContent = e.message;
      }
      if (msg.error) q('#feedback').textContent = msg.error;
      reply(true);
    }
    return false;
  });
})();
