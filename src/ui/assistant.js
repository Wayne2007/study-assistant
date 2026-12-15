(() => {
  'use strict';
  const E = escapeHtml,
    C = PlannerCore,
    D = C.D;
  let extra = {},
    noteId = null,
    noteDraft = null,
    noteDirty = false,
    noteSaveChain = Promise.resolve(),
    plannerTab = 'profile',
    resourceQuery = '';
  const data = () => state.library.assistant;
  const btn = (text, action, attrs = '', primary = false) =>
    `<button type="button" class="button ${primary ? 'primary' : ''}" data-assistant="${action}" ${attrs}>${text}</button>`;
  const field = (label, name, value = '', type = 'text') =>
    `<label class="assistant-field"><span>${E(label)}</span><input name="${E(name)}" type="${type}" value="${E(value)}"></label>`;
  const help = (text, label) =>
    `<button type="button" class="assistant-tip" aria-label="${E(label)}" data-tip="${E(text)}">?</button>`;
  const { plannerPage, extensionPage } = assistantPages({
    data,
    field,
    btn,
    help,
    getTab: () => plannerTab,
    getQuery: () => resourceQuery,
    getExtra: () => extra,
  });
  async function reload() {
    state.library = await api.library();
    extra = await api['assistant-state']();
  }
  function sidebar() {
    const nav = [
      ['home', 'clock', '最近打开'],
      ['room', 'layers', '课程资料'],
      ['shelf', 'folder', '收藏与收集箱'],
      ['planner', 'leaf', '规划顾问'],
      ['notes', 'pen', '笔记'],
      ['library', 'book', '例题'],
      ['materials', 'folder', '课件'],
      ['extension', 'eye', '浏览器扩展'],
    ];
    return `<aside class="sidebar"><nav class="nav" aria-label="主要导航">${nav.map(([key, ico, label]) => `<button data-action="nav" data-page="${key}" class="${state.page === key ? 'active' : ''}" ${state.page === key ? 'aria-current="page"' : ''}>${icon(ico)}${label}</button>`).join('')}</nav><div class="side-label">我的课程</div><nav class="chapter-nav" aria-label="课程">${state.library.courses.map((c) => `<button class="side-course" data-assistant="course-select" data-id="${E(c.id)}" aria-current="${state.course === c.id}"><span class="course-dot"></span>${E(c.name)}</button>`).join('')}<button class="side-course" data-assistant="course-add">＋ 添加课程</button>${
      ['library', 'knowledge', 'methods', 'groups', 'review'].includes(state.page)
        ? `<div class="side-label">本课工具</div>${[
            ['knowledge', '课件知识点'],
            ['methods', '章节方法'],
            ['groups', '相似与变式'],
            ['review', '自主复习'],
          ]
            .map(([k, l]) => `<button class="side-course" data-action="nav" data-page="${k}">${l}</button>`)
            .join(
              ''
            )}<button class="side-course" data-action="chapter-manager">管理章节</button><button class="chapter-link" data-action="chapter" data-id="all">全部章节</button>${sidebarChapters()
            .map(
              (c) =>
                `<button class="chapter-link" data-action="chapter" data-id="${E(c.id)}">${inlineMath(c.name)}</button>`
            )
            .join('')}`
        : ''
    }</nav><div class="side-footer"><button data-action="nav" data-page="settings">${icon('settings')}　设置与备份</button><button data-action="open-trash">${icon('folder')}　回收站</button><button data-action="open-guide">${icon('book')}　使用指南</button><small>本机保存 · v${E(state.version || '0.1.0')}</small></div></aside>`;
  }
  const home = CourseRoom.home;
  function notes() {
    const notes = data().notes.filter((n) => n.courseId === state.course);
    return NotebookView({ notes, n: noteDraft || notes.find((x) => x.id === noteId), dirty: noteDirty, btn });
  }
  let autoSaveTimer,
    profileTimer,
    profileChain = Promise.resolve();
  async function openNote(id) {
    await window.flushPendingNotes();
    const n = await api['read-source']('note', id);
    if (!n) throw Error('笔记不存在。');
    state.course = n.courseId;
    state.page = 'notes';
    noteId = n.id;
    noteDraft = structuredClone(n);
    noteDirty = false;
    StudyDesk.remember('note', id);
    render();
  }
  function backupHtml() {
    return `<section class="assistant-card"><h2>完整备份与迁移</h2><p>完整备份包含课件原件、题库、课程笔记、规划与视频问答；不包含模型密钥和本机连接令牌。备份可能包含私人学习资料，请自行保管。</p><div class="actions">${btn('导出完整备份', 'backup')}${btn('恢复完整备份', 'restore')}${window.studyBrowser?'':btn('从旧拾题复制导入', 'legacy-import')}</div><p class="assistant-muted">${window.studyBrowser?'资料绑定当前浏览器和本站地址。清除站点数据或退出隐私窗口前，请先导出备份。共用电脑请分开使用浏览器用户配置。':'旧题库仅在新资料库导入。旧规划请在规划顾问中导入 JSON。原项目和原数据保持原位。'}</p></section>`;
  }
  function openDialog(html) {
    let d = $('#assistant-dialog');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'assistant-dialog';
      d.className = 'assistant-dialog';
      document.body.append(d);
    }
    d.innerHTML = html;
    d.showModal();
  }
  function addCourseDialog() {
    const existing = new Set(state.library.courses.map(c => c.name));
    const option = name => {
      const added = existing.has(name);
      return `<label class="course-option">
        <input type="radio" name="preset" value="${E(name)}" required ${added ? 'disabled' : ''}>
        <span ${added ? 'title="已添加"' : ''}>${E(name)}${added ? '<small aria-label="已添加">✓</small>' : ''}</span>
      </label>`;
    };
    const groups = CoursePrint.presets.map(({label,names},i) =>
      `<fieldset><legend><b>0${i+1}</b> ${label}</legend><div class="subject-grid">${names.map(option).join('')}</div></fieldset>`
    ).join('');
    openDialog(`<form id="course-add-form">
      <header><div><div class="course-kicker">COURSE ARCHIVE &nbsp; / &nbsp; NEW</div><h2>添加课程</h2></div>
        <span>✓ 已添加</span></header>
      <div class="subject-list">${groups}
        <div class="custom-course">
          <label class="course-option"><input type="radio" name="preset" value="" required><span>＋ 自定义</span></label>
          <input name="name" type="text" required maxlength="80" placeholder="输入课程名称" aria-label="自定义课程名称" autocomplete="off" disabled hidden>
        </div>
      </div>
      <footer>
        <label class="course-mode">整理方式<select name="mode"><option value="general">通用学科 AI 整理</option><option value="math">数学深度整理</option></select></label>
        <div class="actions"><button class="button" type="button" data-assistant="dialog-close">取消</button><button class="button primary" type="submit" disabled>添加</button></div>
      </footer>
      <div class="course-error" role="alert"></div>
    </form>`);
    const form = $('#course-add-form');
    const custom = form.elements.namedItem('name');
    const mode = form.elements.namedItem('mode');
    const submit = form.querySelector('[type="submit"]');
    const error = form.querySelector('.course-error');
    let manual = false;
    function sync() {
      const name = form.elements.namedItem('preset').value || custom.value.trim();
      if (!manual) mode.value = CoursePrint.modeFor(name);
      error.textContent = existing.has(name) ? '已有同名课程，请换一个名称。' : '';
      submit.disabled = !name || existing.has(name);
    }
    form.addEventListener('change', event => {
      if (event.target === mode) manual = true;
      if (event.target.name !== 'preset') return;
      custom.hidden = custom.disabled = !!event.target.value;
      manual = false;
      sync();
      if (!custom.hidden) custom.focus();
    });
    custom.addEventListener('input',sync);
  }
  async function saveCurrentNote() {
    clearTimeout(autoSaveTimer);
    if (!noteDirty || !noteDraft) return;
    noteSaveChain = noteSaveChain
      .catch(() => {})
      .then(async () => {
        if (!noteDirty || !noteDraft) return;
        const draft = { ...noteDraft };
        const saved = await api['note-save'](draft);
        noteId = saved.id;
        if ($('#note-files') && !$('#note-files').children.length)
          $('#note-files').innerHTML = btn('导出 Markdown', 'note-export') + StudyDesk.remove('note', noteId);
        if (noteDraft && noteDraft.content === draft.content && noteDraft.title === draft.title) {
          noteDraft = saved;
          noteDirty = false;
        } else if (noteDraft) {
          noteDraft.id = saved.id;
          noteDraft.version = saved.version;
        }
        await refreshLibrary();
        StudyDesk.remember('note', noteId);
        const status = $('#note-status');
        if (status) status.textContent = noteDirty ? '还有新修改尚未保存' : '已保存到本机';
        return saved;
      });
    return noteSaveChain;
  }
  async function persistProfile() {
    clearTimeout(profileTimer);
    const f = $('#planner-profile');
    if (!f) return;
    const p = { ...data().planner.profile },
      form = new FormData(f);
    for (const key of ['name', 'major', 'grade', 'schoolName', 'gpa', 'rank', 'level', 'note'])
      p[key] = form.get(key) || '';
    p.hours = Number(form.get('hours'));
    p.schoolMode = p.schoolName ? 'name' : 'none';
    p.routes = form.getAll('route');
    const ids = new Set(form.getAll('document'));
    p.attachments = [...ids].map((id) => ({ id }));
    profileChain = profileChain
      .catch(() => {})
      .then(async () => {
        await api['planner-save'](p);
        await reload();
      });
    return profileChain;
  }
  document.addEventListener('click', async (event) => {
    const b = event.target.closest('[data-assistant]');
    if (!b || b.disabled) return;
    const act = b.dataset.assistant;
    try {
      if (state.busy && ['note-new', 'note-open', 'course-add', 'course-select'].includes(act))
        throw Error('请等待当前任务完成。');
      if (act.startsWith('nav-')) {
        await window.flushPendingNotes();
        state.page = act.slice(4);
        render();
        return;
      }
      if (act === 'course-select') {
        await window.flushPendingNotes();
        state.course = b.dataset.id;
        state.chapter = 'all';
        state.exercise = null;
        noteDraft = null;
        noteId = null;
        state.query = '';
        render();
      }
      if (act === 'course-add') addCourseDialog();
      if (act === 'dialog-close') $('#assistant-dialog').close();
      if (act === 'import-material') document.querySelector('[data-action="import"]').click();
      if (act === 'note-new') {
        await saveCurrentNote();
        noteId = null;
        noteDraft = { courseId: state.course, title: '未命名笔记', content: '', version: 0 };
        noteDirty = true;
        render();
      }
      if (act === 'note-open') await openNote(b.dataset.id);
      if (act === 'note-save') {
        await saveCurrentNote();
        render();
        toast('笔记已保存。');
      }
      if (act === 'note-export') {
        await saveCurrentNote();
        await api['note-export'](noteId);
      }
      if (act === 'note-preview') {
        $('#note-preview').innerHTML = rich(noteDraft?.content || '');
        $('#note-preview').scrollIntoView({ block: 'nearest' });
      }
      if (act === 'note-source') await api['open-video'](noteDraft.source);
      if (act === 'note-restore') {
        await saveCurrentNote();
        if (!confirm('恢复此版本？当前内容会保留为历史版本。')) return;
        const n = await api['note-restore'](noteId, Number(b.dataset.index));
        await reload();
        noteDraft = n;
        noteDirty = false;
        render();
      }
      if (act === 'document-import') {
        await saveCurrentNote();
        const imported = await api['document-import'](state.course);
        if (!Number(imported)) return;
        await reload();
        if (window.Terminal && !['room', 'notes'].includes(state.page)) state.page = 'materials';
        toast(`已导入 ${imported} 份文档。`);
        render();
      }
      if (act === 'note-generate' && ensureAI()) {
        if (!$('#note-source').value) throw Error('请先选择可读取的资料。');
        const sourceId = $('#note-source').value,
          courseId = state.course,
          style = b.dataset.style;
        const preview = await api['source-preview']({ courseId, sourceId });
        if (!confirm(preview.coverage + '。预计调用 ' + preview.calls + ' 次，按服务商费率收费。继续整理？'))
          return;
        await saveCurrentNote();
        await runTask(async () => {
          const n = await api['note-generate']({ courseId, sourceId, style });
          await reload();
          noteDraft = n;
          noteId = n.id;
          noteDirty = false;
          state.page = 'notes';
          toast('课程笔记已整理并保存。');
        });
      }
      if (act === 'planner-tab') {
        if (plannerTab === 'profile') await persistProfile();
        plannerTab = b.dataset.tab;
        render();
      }
      if (act === 'planner-courses') {
        await persistProfile();
        const p = {
          ...data().planner.profile,
          subjects: state.library.courses.map((c) => ({
            id: c.id,
            name: c.name,
            cat: 'major',
            credit: 3,
            difficulty: 'mid',
            manual: true,
          })),
          subjectsEdited: true,
        };
        await api['planner-save'](p);
        await reload();
        render();
        toast('已采用课程清单，默认每门3学分，可继续在顾问中说明实际情况。');
      }
      if (act === 'planner-import') {
        await window.flushPendingNotes();
        await api['planner-import']();
        await reload();
        render();
      }
      if (act === 'planner-export') await api['planner-export']();
      if (act === 'planner-restore') {
        if (!confirm('恢复这份方案和勾选？当前方案也会保留为历史。')) return;
        await api['planner-restore'](Number(b.dataset.index));
        await reload();
        render();
      }
      if (['planner-generate', 'planner-retry'].includes(act) && ensureAI()) {
        const estimate = await api['planner-estimate'](b.dataset.stage);
        const price = Number($('#planner-rate')?.value);
        const priceHint =
          price > 0
            ? ' 按每字符约 1 token 粗估输入 ¥' + ((price * estimate.chars) / 1000000).toFixed(3) + '。'
            : '';
        if (
          !confirm(
            '预计调用 ' +
              estimate.calls +
              ' 次，输入约 ' +
              estimate.chars.toLocaleString() +
              ' 字符。' +
              priceHint +
              '重试和输出另计，按服务商费率收费。旧方案保留。是否继续？'
          )
        )
          return;
        await runTask(async () => {
          await api['planner-generate'](act === 'planner-retry' ? b.dataset.stage : undefined);
          await reload();
          toast('阶段建议已保存。');
        });
      }
      if (act === 'planner-chat' && ensureAI()) {
        const question = $('#planner-question').value.trim();
        if (!question) throw Error('先写下你的问题。');
        await runTask(async () => {
          await api['planner-chat'](question);
          await reload();
        });
      }
      if (act === 'open-resource') await api['open-resource'](b.dataset.id);
      if (act === 'bridge-install') {
        await api['bridge-install']();
        toast('本机连接已安装。接着在浏览器加载扩展文件夹。');
      }
      if (act === 'copy-extension-id') {
        await navigator.clipboard.writeText(extra.extensionId || '');
        toast('扩展标识已复制。');
      }
      if (act === 'extension-open') await api['extension-open']();
      if (act === 'open-bilibili') await api['open-bilibili']();
      if (['backup', 'restore', 'legacy-import', 'planner-export'].includes(act))
        await window.flushPendingNotes();
      if (act === 'backup') {
        const result = await api['assistant-backup']();
        if (!result.canceled) toast('完整备份已导出。');
      }
      if (act === 'restore') await api['assistant-restore']();
      if (act === 'legacy-import') await api['legacy-import']();
    } catch (e) {
      toast(e.message, true);
    }
  });
  document.addEventListener('input', (event) => {
    if (event.target.closest('#planner-profile')) {
      clearTimeout(profileTimer);
      profileTimer = setTimeout(() => persistProfile().catch((e) => toast(e.message, true)), 1100);
    }
    if (['note-title', 'note-content'].includes(event.target.id) && noteDraft) {
      noteDraft.title = $('#note-title').value;
      noteDraft.content = $('#note-content').value;
      noteDirty = true;
      clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(() => saveCurrentNote().catch((e) => toast(e.message, true)), 1100);
      if ($('#note-status')) $('#note-status').textContent = '尚未保存';
    }
    if (event.target.id === 'resource-search') {
      resourceQuery = event.target.value;
      const at = event.target.selectionStart;
      render();
      $('#resource-search').focus();
      $('#resource-search').setSelectionRange(at, at);
    }
  });
  document.addEventListener('change', async (event) => {
    if (event.target.dataset.plannerDone) {
      try {
        await api['planner-done'](event.target.dataset.plannerDone, event.target.checked);
        await reload();
      } catch (e) {
        toast(e.message, true);
      }
    }
  });
  document.addEventListener('submit', async (event) => {
    if (!['course-add-form', 'planner-profile', 'video-settings-form'].includes(event.target.id)) return;
    event.preventDefault();
    try {
      if (event.target.id === 'course-add-form') {
        const form = event.target, submit = form.querySelector('[type="submit"]');
        if (submit.disabled) return;
        const f = new FormData(form);
        submit.disabled = true;
        let c;
        try {
          await window.flushPendingNotes();
          c = await api['course-create']({name:f.get('preset') || f.get('name'), mode:f.get('mode')});
        } catch (error) {
          form.querySelector('.course-error').textContent = error.message;
          submit.disabled = false;
          return;
        }
        await reload();
        state.course = c.id;
        state.page = window.Terminal ? 'recent' : 'notes';
        noteDraft = null;
        noteId = null;
        noteDirty = false;
        $('#assistant-dialog').close();
        render();
        toast('课程已添加。');
      }
      if (event.target.id === 'planner-profile') {
        await persistProfile();
        toast('档案已保存到本机。');
      }
      if (event.target.id === 'video-settings-form') {
        extra.videoSettings = await api['video-settings-save']({
          asr: {
            baseUrl: $('#asr-base').value,
            model: $('#asr-model').value,
            language: $('#asr-language').value,
            apiKey: $('#asr-key').value,
            clearKey: $('#asr-clear-key').checked,
          },
        });
        render();
        toast('视频配置已保存，密钥由系统加密。');
      }
    } catch (e) {
      toast(e.message, true);
    }
  });
  const oldFlush = window.flushPendingNotes;
  window.flushPendingNotes = async () => {
    await oldFlush?.();
    await saveCurrentNote();
    if ($('#planner-profile')) await persistProfile();
  };
  window.Assistant = {
    openNote,
    sidebar,
    currentPlannerTab: () => plannerTab,
    page: (key) => ({ home, notes, planner: plannerPage, extension: extensionPage })[key](),
    backupHtml,
    resetNote: () => {
      noteId = null;
      noteDraft = null;
      noteDirty = false;
    },
    initialize: async () => {
      extra = await api['assistant-state']();
      api.onAssistantUpdate((library) => {
        state.library = library;
        if (['home','recent','shelf','room'].includes(state.page) && !state.busy) render();
      });
    },
  };
})();
