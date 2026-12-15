'use strict';
window.CourseRoom = (() => {
  const E = escapeHtml,
    D = StudyDesk;
  const names = {
    material: '课件',
    document: '文档',
    note: '笔记',
    exercise: '例题',
    knowledge: '知识点',
    clip: '摘录',
    video: '视频',
  };
  const modes = { summary: 'AI 总结', map: '思维导图', ask: '资料问答', merge: '合并整理', review: '复习手册' };
  const hints = {
    summary: '提炼所选资料的重点，可存入课程笔记或导出。',
    map: '按标题、页码与时间点生成导图，新导图会替换封底预览。',
    ask: '按关键词匹配原文，引用编号可回看来源。',
    merge: '把多份资料合并为一份结构化整理。',
    review: '生成覆盖考点、例题与易错点的复习手册。',
  };
  const placeholders = {
    ask: '根据已选资料提问…',
    summary: '可选填总结要求，例如重点梳理定义与例题…',
    merge: '想重点比较哪些知识？可留空',
    review: '可填写考试范围、题型或薄弱章节…',
  };
  const rooms = new Map(),
    scratch = new Map();
  const action = (name, label, attrs = '') =>
    `<button type="button" class="button small" data-room="${name}" ${attrs}>${label}</button>`;
  function room() {
    if (!rooms.has(state.course))
      rooms.set(state.course, {
        mode: 'summary',
        question: '',
        teacher: false,
        keys: new Set(),
        answer: null,
        filter: '',
        drafts: {},
        sourcesOpen: true,
      });
    return rooms.get(state.course);
  }
  function items(c = course()) {
    const lib = state.library,
      rows = [];
    for (const [kind, list] of Object.entries({
      material: lib.materials,
      document: lib.assistant.documents,
      note: lib.assistant.notes,
      knowledge: lib.knowledge,
      exercise: lib.exercises,
      clip: c.clips || [],
    })) {
      for (const x of list)
        if (x.courseId === c.id)
          rows.push({
            kind,
            id: x.id,
            courseId: c.id,
            key: kind + ':' + x.id,
            title: x.title || x.name,
            pinned: c.pins?.includes(kind + ':' + x.id),
            page: 1,
          });
    }
    return rows;
  }
  function openAttrs(x) {
    return `data-desk="open" data-kind="${E(x.kind)}" data-id="${E(x.id)}" data-page="${Number(x.page) || 1}" data-part="${Number(x.part) || 0}"`;
  }
  function pin(x) {
    return `<button class="pin" title="${x.pinned ? '取消收藏' : '收藏'}" aria-pressed="${!!x.pinned}" data-room="pin" data-key="${E(x.key)}" data-course="${E(x.courseId)}">${x.pinned ? '★' : '☆'}</button>`;
  }
  const symbol = (k) =>
    icon(
      { note: 'pen', clip: 'pen', material: 'file', exercise: 'book', knowledge: 'layers', video: 'eye' }[
        k
      ] || 'file'
    );
  function line(x) {
    const c = state.library.courses.find((c) => c.id === x.courseId);
    return `<button class="file-row" ${openAttrs(x)}>${symbol(x.kind)}<span>${E(x.title)}</span><small>${E(c?.name || '浏览器')}</small><small>${names[x.kind]}${x.kind === 'material' ? ' · 第 ' + Number(x.page || 1) + ' 页' : ''}</small></button>`;
  }
  function scratchPad() {
    return `<section class="scratch"><div class="scratch-head"><h2>随手记</h2>${action('write', '新建笔记')}</div><textarea id="scratch" maxlength="20000" placeholder="粘贴一段话，或记下一个还没想明白的问题…">${E(scratch.get(state.course) || '')}</textarea><footer><small>${E(course().name)}</small>${action('clip', '存入收集箱')}</footer></section>`;
  }
  function courseRecent() {
    const rows = items(),
      byKey = new Map(rows.map((x) => [x.kind + ':' + x.id, x])),
      seen = new Set(),
      out = [];
    const add = (kind, id, at = 0, page = 1) => {
      const key = kind + ':' + id,
        x = byKey.get(key);
      if (!x || seen.has(key)) return;
      seen.add(key);
      out.push({ ...x, page: Number(page) || 1, at: Number(at) || 0 });
    };
    let stored = [];
    try {
      stored = JSON.parse(localStorage.getItem('study-recent-v1') || '[]');
    } catch {}
    if (Array.isArray(stored)) for (const r of stored) if (r && r.kind && r.id) add(r.kind, r.id, r.at, r.page);
    for (const n of state.library.assistant.notes
      .filter((n) => n.courseId === course().id)
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))))
      add('note', n.id, Date.parse(n.updatedAt) || 0);
    return out.sort((a, b) => b.at - a.at).slice(0, 8);
  }
  function home() {
    const recent = courseRecent(),
      pinned = items().filter((x) => x.pinned);
    const intro = window.Terminal
      ? ''
      : `<div class="assistant-home-intro"><h1>最近打开</h1>
 <div class="assistant-tools">${[
   ['pen', '写笔记', 'write'],
   ['book', '看笔记', 'nav-notes'],
   ['layers', '问资料', 'nav-room'],
 ]
   .map(
     ([ico, label, act]) =>
       `<button class="assistant-tool" ${act === 'write' ? 'data-room="write"' : 'data-assistant="' + act + '"'}>${icon(ico)}${label}</button>`
   )
   .join('')}</div></div>`;
    return `${intro}
 <div class="desk-columns"><section class="home-recent">
 ${window.Terminal ? '' : '<div class="section-line"><h2>本课最近</h2></div>'}
 ${recent.length ? '<div class="file-head"><span>名称</span><span>课程</span><span>类型</span></div>' : ''}
 ${recent.length ? recent.map(line).join('') : `<div class="first-file">${icon('file')}<div><strong>还没有打开过资料</strong><p>用上方「导入资料」添加课件、文档或视频转写，或从一篇笔记开始。</p></div>${window.Terminal ? '' : `<button class="button small" data-action="import">选择文件</button>`}</div>`}
 </section><aside>${scratchPad()}<div class="section-line"><h2>本课收藏</h2>${window.Terminal ? '' : action('shelf', '查看全部')}</div>
 ${pinned.slice(0, 6).map(D.row).join('') || '<p class="quiet">在智能整理的资料列表里点 ☆ 收藏。</p>'}
 </aside></div>`;
  }
  function shelf() {
    const c = course(),
      pinned = items().filter((x) => x.pinned),
      clips = items().filter((x) => x.kind === 'clip');
    return `${window.Terminal ? '' : `<div class="section-line first"><h1>收藏与收集箱</h1>${action('browse', '管理课程资料')}</div>`}<div class="desk-columns"><section><h2>本课收藏</h2>
 ${pinned.map((x) => `<div class="shelf-row">${line(x)}${pin(x)}</div>`).join('') || '<p class="quiet">收藏的课件、文档、例题和笔记会集中在这里。</p>'}
 <div class="section-line"><h2>${E(c.name)} · 收集箱</h2></div>
 ${clips.map((x) => `<div class="shelf-row">${line(x)}${pin(x)}</div>`).join('') || '<p class="quiet">随手记保存在当前课程，可勾选后参与资料问答。</p>'}</section>
 <aside>${scratchPad()}</aside></div>`;
  }
  function picker() {
    const r = room(),
      all = items().filter((x) => x.title.toLowerCase().includes(r.filter.toLowerCase()));
    return (
      all
        .map(
          (x) =>
            `<div class="source-row"><label><input type="checkbox" data-source="${E(x.key)}" ${r.keys.has(x.key) ? 'checked' : ''}><span title="${E(x.title)}">${E(x.title)}<small>${names[x.kind]}</small></span></label><button class="peek" title="打开资料" ${openAttrs(x)}>↗</button>${pin(x)}</div>`
        )
        .join('') || '<p class="quiet">没有匹配的资料。</p>'
    );
  }
  function references(source) {
    if (!source?.refs?.length) return '';
    return `<div class="references"><h3>${source.cited === false ? '检索片段 · 回答未标注具体出处' : '引用原文'}</h3>${source.refs.map((x) => `<button ${openAttrs(x)}><b>[${Number(x.num)}]</b> ${E(x.title)} · ${x.page ? '第 ' + Number(x.page) + ' 页' : '第 ' + Number(x.part) + ' 段'} ↗<small>${E(x.excerpt)}</small></button>`).join('')}</div>`;
  }
  function cited(result) {
    const box = document.createElement('div');
    box.innerHTML = rich(result.content);
    function convert(node) {
      if (node.nodeType === 3) {
        const parts = node.textContent.split(/(\[\d{1,6}\])/g);
        if (parts.length > 1)
          node.replaceWith(
            ...parts.map((p, i) => {
              if (!(i % 2)) return p;
              const x = result.refs.find((r) => r.num === Number(p.slice(1, -1)));
              if (!x) return p;
              const b = document.createElement('button');
              b.className = 'inline-ref';
              b.dataset.desk = 'open';
              b.dataset.kind = x.kind;
              b.dataset.id = x.id;
              b.dataset.page = x.page || 1;
              b.dataset.part = x.part || 0;
              b.textContent = p;
              b.title = x.title;
              return b;
            })
          );
      } else if (!node.classList?.contains('katex')) for (const child of [...node.childNodes]) convert(child);
    }
    convert(box);
    return box.innerHTML;
  }
  function showMap(tree, cover=false) {
    if (!tree) return;
    const actions = cover ? '<div class="map-ops">'+action('download-cover','下载 SVG')+
      action('clear-cover','恢复封底目录')+'</div>' : '';
    const dialog = D.modal(actions+'<div class="map-canvas"></div>');
    dialog.classList.add('map-full');
    dialog.querySelector('.map-canvas').append(MindMap.render(tree));
  }
  function mapView(answer) {
    const svg = MindMap.render(answer.tree);
    return `<div class="map-ops">${action('expand','放大查看')}${action('svg','下载 SVG')}
      <small>引用 ${answer.refs.length} / ${answer.info.total} 段</small></div>
      <div class="map-canvas">${svg.outerHTML}</div>
      <details class="map-outline"><summary>阅读文字提纲</summary>
      ${answer.tree.children.map(branch => `<h3>${E(branch.title)}</h3><ul>${branch.children.map(item => `<li>${E(item.title)}</li>`).join('')}</ul>`).join('')}</details>`;
  }
  function selectedLabel() {
    const picked = items().filter((x) => room().keys.has(x.key));
    if (!picked.length) return '选择本课资料';
    return picked[0].title + (picked.length > 1 ? ' 等 ' + picked.length + ' 份' : '');
  }
  function page() {
    const r = room();
    const currentKeys = new Set(items().map((x) => x.key));
    for (const k of r.keys) if (!currentKeys.has(k)) r.keys.delete(k);
    const a = r.answer;
    const head = window.Terminal
      ? ''
      : `<div class="section-line first"><h1>课程资料</h1><div class="actions"><button class="button small" data-assistant="document-import">导入文本 / Word</button><button class="button small" data-video-import>视频转写</button>${action('settings', '整理偏好')}</div></div>`;
    const submit = { ask: '提问', summary: '生成总结', merge: '合并整理', review: '生成手册' }[r.mode] || '生成';
    return `${head}<div class="course-grid">
 <aside class="source-pane" aria-label="资料选择"><details class="source-drawer" ${r.sourcesOpen === false ? '' : 'open'}>
  <summary><span id="source-count">已选 ${r.keys.size} 份</span><small id="source-summary">${E(selectedLabel())}</small></summary>
  <div class="source-body"><div class="source-tools"><input id="source-filter" aria-label="筛选本课资料" placeholder="筛选本课资料" value="${E(r.filter)}">${action('all', '全选 / 清空')}</div>
  <div id="source-list">${picker()}</div></div>
 </details></aside>
 <section class="course-reading">
  <nav class="study-tabs" role="group" aria-label="整理方式">${Object.entries(modes)
    .map(([k, v]) => `<button type="button" data-room="mode" data-mode="${k}" aria-pressed="${r.mode === k}">${v}</button>`)
    .join('')}</nav>
  <div class="room-top"><p class="mode-hint">${hints[r.mode] || ''}</p>${window.Terminal ? action('settings', '整理偏好') : ''}</div>
  ${r.quote ? `<blockquote><header>第 ${Number(r.page)} 页 · 仅使用本页${action('unquote', '取消引用')}</header>${E(r.quote)}</blockquote>` : ''}
  ${r.mode === 'map'
    ? `<div class="map-head"><button type="button" class="button primary" data-room="generate" ${busyAttr()}>生成导图</button></div>`
    : `<textarea id="room-question" maxlength="4000" aria-label="整理要求" placeholder="${placeholders[r.mode] || ''}">${E(r.question)}</textarea>
  <div class="room-submit"><label><input type="checkbox" id="teacher" ${r.teacher ? 'checked' : ''}> 优先沿用老师的解法</label><button type="button" class="button primary" data-room="generate" ${busyAttr()}>${submit}</button></div>`}
  ${a ? `<article class="room-answer"><div class="section-line"><h2>${E(a.title)}</h2>${a.saved ? action('saved', '打开笔记') : action('save', a.tree ? '保存提纲' : '存入课程笔记')}</div>${a.tree ? mapView(a) : cited(a)}${references(a)}</article>` : ''}
 </section></div>`;
  }
  function related(kind, id) {
    const box = $('#related-items');
    if (!box) return;
    const courseId = state.course;
    api['course-related'](courseId, kind + ':' + id)
      .then((rows) => {
        if (!box.isConnected || !rows.length) return;
        box.innerHTML = '<h3>相关内容</h3>' + rows.map((x) => D.row({ ...x, excerpt: x.reason })).join('');
      })
      .catch(() => {});
  }
  function go(dest) {
    state.page = dest;
    render();
  }
  function revealAnswer() {
    requestAnimationFrame(() => {
      if (state.page === 'room') $('.room-answer')?.scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    });
  }
  async function act(b) {
    const { room: op, mode, key, course: cid } = b.dataset,
      r = room(),
      courseId = state.course;
    if (state.busy) throw Error('请等待当前任务完成。');
    if (op === 'summarize') summarize(key || undefined);
    if (op === 'write') {
      await window.flushPendingNotes();
      go('notes');
      $('[data-assistant="note-new"]').click();
    }
    if (op === 'browse' || op === 'shelf') go(op === 'browse' ? 'room' : 'shelf');
    if (op === 'expand') showMap(r.answer.tree);
    if (op === 'clear-cover' && confirm('从本课封底移除导图并恢复目录？已保存的笔记和原始资料会保留。')) {
      await api['course-edit'](courseId,'clear-cover',{});
      $('#desk-modal').close();
      await refreshLibrary();
      render();
    }
    if (op === 'svg' || op === 'download-cover') {
      const tree = op === 'svg' ? r.answer.tree : course().coverMap;
      const svg = new XMLSerializer().serializeToString(MindMap.render(tree));
      const link = document.createElement('a');
      link.download = (tree.title + " · 思维导图").replace(/[\\/:*?"<>|]/g,'-') + '.svg';
      link.href = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml;charset=utf-8'}));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }
    if (op === 'mode' && r.mode !== mode) {
      r.drafts[r.mode] = { question: r.question, answer: r.answer };
      clearQuote(r);
      r.mode = mode;
      Object.assign(r, r.drafts[mode] || { question: '', answer: null });
      render();
    }
    if (op === 'all') {
      clearQuote(r);
      const visible = [...document.querySelectorAll('[data-source]')],
        clear = visible.every((x) => x.checked);
      for (const x of visible) clear ? r.keys.delete(x.dataset.source) : r.keys.add(x.dataset.source);
      changed();
    }
    if (op === 'unquote') {
      r.quote = '';
      r.page = undefined;
      render();
    }
    if (op === 'settings') {
      const modal = D.modal(
        `<h2>${E(course().name)} · 整理偏好</h2><label class="assistant-field">这门课的符号、术语与书写习惯<textarea id="course-pref" maxlength="800" rows="6" placeholder="例如，沿用课件中的符号，先列适用条件再写推导。">${E(course().preference)}</textarea></label><div class="actions">${action('apply', '保存本课偏好')}</div>`
      );
      modal.dataset.course = courseId;
    }
    if (op === 'apply' || op === 'clip' || op === 'pin') {
      await window.flushPendingNotes();
      const input =
        op === 'clip'
          ? { text: $('#scratch').value }
          : op === 'apply'
            ? { text: $('#course-pref').value }
            : { key };
      await api['course-edit'](cid || courseId, op === 'apply' ? 'preference' : op, input);
      if (op === 'apply') $('#desk-modal').close();
      if (op === 'clip') {
        scratch.delete(courseId);
        toast('已存入本课收集箱。');
      }
      await refreshLibrary();
      if (op === 'pin' && state.page === 'room') changed();
      else render();
    }
    if (op === 'generate') {
      const input = {
        mode: r.mode,
        question: r.question,
        teacher: r.teacher,
        courseId,
        keys: [...r.keys],
        quote: r.quote,
        page: r.page,
      };
      if (
        r.filter &&
        r.keys.size > document.querySelectorAll('[data-source]:checked').length &&
        !confirm('已勾选的资料中有部分被筛选条件隐藏。仍要一并使用吗？')
      )
        return;
      if (r.mode === 'map') {
        const answer = await api['course-map'](input);
        if (answer.info.missing.length || answer.info.skipped)
          toast('已略过空白页或没有正文的资料。');
        r.answer = answer;
        await refreshLibrary();
        if (state.course !== courseId || state.page !== 'room' || r.mode !== 'map') return;
        render();
        window.CourseShelf?.showBack();
        revealAnswer();
        return;
      }
      const preview = await api['course-preview'](input);
      const warning =
        (preview.skipped ? '无文字页 ' + preview.skipped + ' 页。' : '') +
        (preview.missing.length ? '无正文的资料将跳过 ' + preview.missing.join('、') + '。' : '');
      if (
        !confirm(
          '将发送 ' +
            preview.selected +
            ' / ' +
            preview.total +
            ' 段，约 ' +
            preview.chars +
            ' 字至 ' +
            (state.settings.model || '未配置的模型') +
            '。' +
            warning +
            '预计至少调用 ' +
            preview.calls +
            ' 次，可能收费。继续吗？'
        )
      )
        return;
      if (!ensureAI()) return;
      await runTask(async () => {
        r.answer = await api['course-generate'](input);
      });
      revealAnswer();
    }
    if (op === 'save' || op === 'saved') {
      if (!r.answer.saved) r.answer.saved = await api['course-save'](courseId, r.answer.id, r.mode);
      await refreshLibrary();
      await Assistant.openNote(r.answer.saved);
    }
  }
  function changed() {
    const list = $('#source-list');
    if (!list) return;
    list.innerHTML = picker();
    const count = $('#source-count');
    if (count) count.textContent = '已选 ' + room().keys.size + ' 份';
    const summary = $('#source-summary');
    if (summary) summary.textContent = selectedLabel();
  }
  function clearQuote(r) {
    r.quote = '';
    r.page = undefined;
    $('.course-reading blockquote')?.remove();
  }
  function quote(courseId, id, page, text) {
    state.course = courseId;
    Assistant.resetNote();
    const r = room();
    if (r.mode !== 'ask') r.drafts[r.mode] = { question: r.question, answer: r.answer };
    const prompt = r.mode === 'ask' ? r : r.drafts.ask;
    Object.assign(r, {
      mode: 'ask',
      keys: new Set(['material:' + id]),
      filter: '',
      sourcesOpen: true,
      quote: text,
      page,
      question: prompt?.answer ? '' : prompt?.question || '',
      answer: null,
    });
    go('room');
    $('#room-question').focus();
  }
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'room-question') room().question = el.value;
    if (el.id === 'scratch') scratch.set(state.course, el.value);
    if (el.id === 'source-filter') {
      room().filter = el.value;
      changed();
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'teacher') room().teacher = el.checked;
    if (el.dataset.source) {
      const r = room();
      clearQuote(r);
      el.checked ? r.keys.add(el.dataset.source) : r.keys.delete(el.dataset.source);
      changed();
    }
  });
  document.addEventListener(
    'toggle',
    (e) => {
      if (e.target.matches?.('.source-drawer') && e.target.isConnected) room().sourcesOpen = e.target.open;
    },
    true
  );
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-room]');
    if (b) act(b).catch((err) => toast(err.message, true));
  });
  function summarize(key) {
    const r = room();
    if (r.mode !== 'summary') r.drafts[r.mode] = {question:r.question,answer:r.answer};
    clearQuote(r);
    const draft = r.mode === 'summary' ? r : r.drafts.summary;
    Object.assign(r, {mode:'summary',filter:'',question:key ? '' : draft?.question || '',answer:key ? null : draft?.answer || null});
    if (key && items().some((x) => x.key === key)) { r.keys = new Set([key]); r.sourcesOpen = !window.matchMedia('(max-width: 699px)').matches; }
    go('room');
  }
  return { showMap, summarize, page, home, shelf, related, references, quote };
})();
