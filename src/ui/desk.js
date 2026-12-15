'use strict';
window.StudyDesk = (() => {
  const E = escapeHtml,
    types = {
      note: '课程笔记',
      document: '文字资料',
      material: '课件',
      exercise: '例题',
      knowledge: '知识点',
      video: '视频问答',
      clip: '摘录',
    };
  const button = (action, label, attrs = '') =>
    `<button type="button" class="button small" data-desk="${action}" ${attrs}>${label}</button>`;
  function searchButton() {
    return button('search', '搜索 <kbd>Ctrl K</kbd>', 'aria-label="全局搜索"');
  }
  function profiles() {
    const p = state.settings.profiles || [];
    return `<section class="assistant-card model-switch"><strong>回答模型</strong>${p.length ? `<select id="model-profiles" aria-label="已保存的模型">${p.map((x, i) => `<option value="${i}">${E(x.model)} · ${E(x.baseUrl)}</option>`).join('')}</select>${button('switch', '切换')}${button('remove', '移除')}` : '<span>首次使用请填写下方配置</span>'}<small>按地址和模型保存。更换服务来源后请重新填写密钥。</small></section>`;
  }
  function item(kind, id) {
    const lib = state.library;
    return {
      clip: lib.courses.flatMap((c) => c.clips || []),
      video: lib.assistant.videoAnswers,
      document: lib.assistant.documents,
      note: lib.assistant.notes,
      material: lib.materials,
      knowledge: lib.knowledge,
      exercise: lib.exercises,
    }[kind]?.find((x) => x.id === id);
  }
  function readRecent() {
    try {
      return JSON.parse(localStorage.getItem('study-recent-v1') || '[]');
    } catch {
      return [];
    }
  }
  function remember(kind, id, page = 1) {
    if (!item(kind, id)) return;
    const r = { kind, id, page, at: Date.now() };
    try {
      localStorage.setItem(
        'study-recent-v1',
        JSON.stringify([r, ...readRecent().filter((x) => x.id !== id || x.kind !== kind)].slice(0, 30))
      );
    } catch {}
  }
  function recent() {
    const merged = [
      ...readRecent(),
      ...state.library.assistant.videoAnswers.map((v) => ({ kind: 'video', id: v.id, at: Date.parse(v.at) })),
      ...state.library.assistant.notes.map((n) => ({ id: n.id, kind: 'note', at: Date.parse(n.updatedAt) })),
    ].sort((a, b) => b.at - a.at);
    return merged
      .filter(
        (x, i) => merged.findIndex((y) => y.id === x.id && y.kind === x.kind) === i && item(x.kind, x.id)
      )
      .slice(0, 6)
      .map((x) => {
        const row = item(x.kind, x.id);
        return { ...x, title: row.name || row.title, courseId: row.courseId };
      });
  }
  function row(x) {
    const course = state.library.courses.find((c) => c.id === x.courseId);
    return `<button type="button" class="desk-result" data-desk="open" data-kind="${E(x.kind)}" data-id="${E(x.id)}" data-page="${x.page || 1}"><span><strong>${E(x.title)}</strong><small>${E(course?.name || '')} · ${types[x.kind]}${x.kind === 'material' ? ' · 第 ' + Number(x.page || 1) + ' 页' : ''}</small>${x.excerpt ? `<span>${E(x.excerpt)}</span>` : ''}</span><span aria-hidden="true">↗</span></button>`;
  }
  function edit(kind, id) {
    return button('rename', '重命名', `data-kind="${kind}" data-id="${E(id)}"`) + remove(kind, id);
  }
  function remove(kind, id) {
    return `<button type="button" class="button small" data-action="delete-content" data-kind="${kind}" data-id="${E(id)}">移入回收站</button>`;
  }
  function sources() {
    return [
      ...state.library.materials
        .filter((m) => m.courseId === state.course)
        .map((x) => ({ ...x, kind: 'material' })),
      ...state.library.assistant.documents
        .filter((d) => d.courseId === state.course)
        .map((x) => ({ ...x, kind: 'document' })),
    ];
  }
  function linked(id) {
    const notes = state.library.assistant.notes.filter(
      (n) => n.source?.id === id || n.source?.refs?.some((r) => r.id === id)
    );
    return notes.length
      ? `<h3>来自这份资料的笔记</h3>${notes.map((n) => row({ ...n, kind: 'note' })).join('')}`
      : '';
  }
  function modal(html) {
    const d = $('#desk-modal') || document.createElement('dialog');
    d.id = 'desk-modal';
    d.className = 'assistant-dialog';
    if (!d.isConnected) document.body.append(d);
    d.innerHTML = `<div class="desk-close">${button('close', '关闭')}</div>` + html;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
    return d;
  }
  function headerSearch() {
    return `<div class="header-search" role="search" aria-label="全部课程">
      <div class="search-track">
        <button class="global-search" data-desk="search" title="全局搜索 (Ctrl K)" aria-label="全局搜索" aria-expanded="false" aria-controls="desk-results">${icon('search')}</button>
        <input id="desk-query" aria-label="搜索全部课程" placeholder="搜索课程中的笔记、课件、例题…" autocomplete="off" spellcheck="false" inert>
        <button class="search-dismiss" data-desk="dismiss" aria-label="关闭搜索" inert><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      </div>
      <div class="search-panel" inert>
        <div class="search-label"></div>
        <div id="desk-results" aria-live="polite"></div>
      </div>
    </div>`;
  }
  let seq = 0, searchTimer;
  function closeSearch(restoreFocus = false) {
    const box = $('.header-search.is-open');
    if (!box) return;
    ++seq;
    clearTimeout(searchTimer);
    const trigger = box.querySelector('.global-search');
    box.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus({preventScroll:true});
    for (const el of box.querySelectorAll('input,.search-dismiss,.search-panel')) el.inert = true;
    box.closest('.mast').querySelector('nav').inert = false;
  }
  async function search() {
    if (document.querySelector('dialog[open]')) return;
    const box = $('.header-search');
    if (box?.classList.contains('is-open')) {
      $('#desk-query').select();
      return;
    }
    if (box) {
      box.classList.add('is-open');
      box.querySelector('.global-search').setAttribute('aria-expanded','true');
      box.closest('.mast').querySelector('nav').inert = true;
      for (const el of box.querySelectorAll('input,.search-dismiss,.search-panel')) el.inert = false;
      // Do not hold the header animation behind disk writes.
      window.flushPendingNotes().catch(fail);
    } else {
      await window.flushPendingNotes();
      modal(`<h2>搜索全部课程</h2><label class="assistant-field"><input id="desk-query" placeholder="笔记、课件、例题、知识点或视频问答" aria-label="搜索关键词" autofocus></label><div id="desk-results" aria-live="polite"></div>`);
    }
    const input = $('#desk-query'), list = $('#desk-results');
    function show(rows, q) {
      if (box) {
        box.querySelector('.search-label').textContent = q ? '搜索结果 · ' + rows.length : '最近打开';
        box.classList.toggle('has-results', !!q || rows.length > 0);
      }
      list.innerHTML = rows.map(row).join('') || (q ? '<p>没有匹配的内容</p>' : '');
      list.scrollTop = 0;
    }
    input.value = '';
    input.focus({preventScroll:true});
    show(recent(), '');
    input.oninput = () => {
      clearTimeout(searchTimer);
      const id = ++seq, q = input.value.trim();
      if (!q) return show(recent(), '');
      list.replaceChildren();
      searchTimer = setTimeout(async () => {
        try {
          const rows = await api['search-all'](q);
          if (id === seq && list.isConnected) show(rows,q);
        } catch (e) {
          if (id !== seq) return;
          show([],q);
          list.textContent = e.message;
        }
      }, 120);
    };
  }
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('.header-search')) closeSearch();
  }, true);
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.header-search')) closeSearch();
  });
  document.addEventListener('keydown', e => {
    if (e.isComposing || !e.target.closest('.header-search.is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch(true);
      return;
    }
    const results = [...document.querySelectorAll('#desk-results .desk-result')];
    if (!results.length) return;
    if (e.key === 'Enter' && e.target.id === 'desk-query') {
      e.preventDefault();
      results[0].click();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const options = [$('#desk-query'), ...results], index = options.indexOf(e.target);
      options[(index + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus();
    }
  });
  async function open(kind, id, page = 1, part = 0) {
    await window.flushPendingNotes();
    const x = item(kind, id);
    if (kind === 'document' || kind === 'video') {
      const v = await api['read-source'](kind, id, part);
      remember(kind, id);
      modal(
        kind === 'video'
          ? `<h2>${E(v.question)}</h2>${rich(v.answer)}${CourseRoom.references(v)}${button('video-link', '回到视频', 'data-id="' + E(id) + '"')}`
          : `<h2>${E(v.name)}</h2>${linked(id)}<pre class="desk-text">${E(v.text)}</pre>`
      );
      if (v.focus && kind === 'document') {
        const { start, length } = v.focus;
        const mark = document.createElement('mark');
        mark.textContent = v.text.slice(start, start + length);
        $('#desk-modal .desk-text').replaceChildren(
          v.text.slice(0, start),
          mark,
          v.text.slice(start + length)
        );
        mark.scrollIntoView({ block: 'start' });
      }
      return;
    }
    if (!x) throw Error('内容已移入回收站或不可用。');
    $('#desk-modal')?.close();
    remember(kind, id, page);
    if (kind === 'material') {
      $('#source-dialog-content').innerHTML =
        `<h2 id="dialog-title">课件原页</h2><div id="dialog-source"></div>${linked(id)}`;
      $('#source-dialog').showModal();
      await loadSource(id, page, '#dialog-source');
      return;
    }
    if (kind === 'clip') {
      modal('<h2>摘录</h2><pre class="desk-text">' + E(x.text) + '</pre>');
      return;
    }
    if (kind === 'knowledge') {
      modal(
        `<h2>${E(x.title)}</h2>${rich([x.statement, x.conditions, x.explanation, x.misconceptions].filter(Boolean).join('\n\n'))}<div id="knowledge-related"></div>${x.materialId ? button('open', '查看原页', `data-kind="material" data-id="${E(x.materialId)}" data-page="${Number(x.sourcePages?.[0] || 1)}"`) : ''}`
      );
      const box = $('#knowledge-related');
      const links = await api['course-related'](x.courseId, kind + ':' + id);
      if (box?.isConnected && links.length) box.innerHTML = '<h3>相关内容</h3>' + links.map(row).join('');
      return;
    }
    if (kind === 'note') {
      await Assistant.openNote(id);
      return;
    }
    if (kind === 'exercise') {
      window.NotebookReader?.setEnabled(false);
      Assistant.resetNote();
      Object.assign(state, {
        course: x.courseId,
        filter: 'all',
        difficultyMin: 1,
        difficultyMax: 10,
        chapter: 'all',
        query: '',
        page: 'library',
        exercise: id,
        tab: 'problem',
      });
      render();
    }
  }
  async function handle(b) {
    const { desk, kind, id, page } = b.dataset;
    if (desk === 'search') return search();
    if (desk === 'dismiss') return closeSearch(true);
    if (desk === 'open') {
      closeSearch();
      $('#source-dialog')?.close();
      return open(kind, id, Number(page) || 1, Number(b.dataset.part) || 0);
    }
    if (desk === 'video-link') return api['open-video']((await api['read-source']('video', id)).meta);
    if (desk === 'close') $('#desk-modal').close();
    if (desk === 'switch' || desk === 'remove') {
      if (desk === 'remove' && !confirm('移除选中的配置及其密钥？')) return;
      state.settings = await api['model-select'](Number($('#model-profiles').value), desk === 'remove');
      render();
      toast('配置已更新。');
    }
    if (desk === 'rename') {
      const x = kind === 'course' ? course() : item(kind, id);
      await window.flushPendingNotes();
      modal(
        `<h2>重命名</h2><form id="desk-rename"><label class="assistant-field"><input name="name" value="${E(x.name)}" required maxlength="80" autofocus></label><div class="actions"><button class="button primary">保存名称</button></div></form>`
      );
      $('#desk-rename').onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api['rename-item'](kind, id, new FormData(e.target).get('name'));
          await refreshLibrary();
          $('#desk-modal').close();
          render();
        } catch (err) {
          toast(err.message, true);
        }
      };
    }
    if (desk === 'check') {
      const status = await api['bridge-check']();
      $('#bridge-report').textContent = status;
    }
    if (desk === 'image') $('#desk-image').click();
  }
  async function recognize(file) {
    if (!file || state.busy) return;
    if (file.size > 8 * 1024 ** 2) throw Error('图片最大 8 MB。');
    if (!state.settings.vision || !state.settings.model)
      throw Error('请先在设置里配置视觉模型并启用发送图片。');
    if (!confirm('将这张图片发送给 ' + state.settings.model + ' 识别文字，可能产生费用。继续吗？')) return;
    const url = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(Error('图片读取失败'));
      r.readAsDataURL(file);
    });
    const editor = $('#note-content'),
      start = editor?.selectionStart,
      end = editor?.selectionEnd;
    const courseId = state.course;
    await window.flushPendingNotes();
    const original = $('#note-content')?.value;
    let text;
    await runTask(async () => {
      text = await api['recognize-image'](url);
    });
    if (!text) return;
    const target = $('#note-content');
    if (!target || original !== target.value || state.course !== courseId) {
      await api['note-save']({ title: '截图识别', courseId, content: text });
      await refreshLibrary();
      render();
      toast('已保存为独立笔记。');
      return;
    }
    target.setRangeText(text, start, end, 'end');
    target.dispatchEvent(new Event('input', { bubbles: true }));
    await window.flushPendingNotes();
    target.focus();
    toast('已插入识别结果，请核对公式。');
  }
  const fail = (e) => toast(e.message, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-desk]');
    if (b && !b.disabled) handle(b).catch(fail);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      search().catch(fail);
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'desk-image') {
      recognize(e.target.files[0]).catch(fail);
      e.target.value = '';
    }
  });
  document.addEventListener('paste', (e) => {
    if (state.page !== 'notes' || document.querySelector('dialog[open],.header-search.is-open')) return;
    const image = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
    if (image) {
      e.preventDefault();
      recognize(image).catch(fail);
    }
  });
  return {
    modal,
    searchButton,
    headerSearch,
    profiles,
    remember,
    recent,
    row,
    open,
    sources,
    edit,
    remove,
    linked,
    button,
  };
})();
