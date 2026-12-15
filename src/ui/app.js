const api = window.notebook;
const $ = s => document.querySelector(s);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const inlineMath=value=>NotebookMath.inline(value);
const paths = { book: '<path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4z"/><path d="M20 4h-4a3 3 0 0 0-3 3v14a4 4 0 0 1 4-2h3z"/>', layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>', folder: '<path d="M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v11H3z"/>', pen: '<path d="m14 4 6 6-10 10H4v-6zM12 6l6 6M4 20h16"/>', check: '<path d="m5 12 4 4L19 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>', settings: '<path d="M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z"/><circle cx="12" cy="12" r="3"/>', arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>', file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6"/>', leaf: '<path d="M20 3C8 2 2 8 6 16c8 4 14-2 14-13zM4 20 15 9"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12"/><circle cx="12" cy="12" r="3"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' };
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.book}</svg>`;
const state = { library: null, settings: {}, usage: {}, taskUsage: null, usageNotice: null, queueReport: null, course: 'calculus', page: 'home', chapter: 'all', exercise: null, tab: 'problem', filter: 'all', difficultyMin:1, difficultyMax:10, query: '', guide: null, job: null, busy: false, sourcePage: 1 };
const pendingNotes = new Map();
function rich(text) {
  const math = [];
  let raw = String(text || '').replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g, (_all, a,b,c,d) => {
    let output;
    try { output = katex.renderToString(a || b || c || d, { displayMode: !!(a || b), throwOnError: false, trust: false, strict: 'ignore', maxExpand: 500 }); }
    catch { output = escapeHtml(_all); }
    const i = math.push(output) - 1;
    return `@@MATH${i}@@`;
  });
  let html = escapeHtml(raw).split(/\n\s*\n/).map(p => {
    if (/^#{1,4} /.test(p)) { const lines = p.split('\n'); return '<h3>' + lines.shift().replace(/^#{1,4} /, '') + '</h3>' + (lines.length ? '<p>' + lines.join('<br>') + '</p>' : ''); }
    return '<p>' + p.split('\n').map(line => /^[-*] /.test(line) ? '<span class="bullet" style="display:block">' + line.slice(2) + '</span>' : line).join('<br>') + '</p>';
  }).join('').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/@@MATH(\d+)@@/g, (_, i) => math[i] || '');
  return `<div class="rich">${html}</div>`;
}
function toast(message, error = false) {
  const node = $('#toast'); node.textContent = message; node.className = 'show' + (error ? ' error' : '');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => node.className = '', error ? 10000 : 5000);
}
const course = () => state.library.courses.find(c => c.id === state.course);
const chapterItems = () => state.library.chapters.filter(c => c.courseId === state.course && !c.archived);
function courseExerciseItems() {
  return state.library.exercises.filter(e => e.courseId === state.course &&
    (state.filter === 'all' || (state.filter === 'excluded' ? !e.included : e.included)) && StudyFormat.level(e)>=state.difficultyMin && StudyFormat.level(e)<=state.difficultyMax && (state.filter !== 'review' || (window.features?.isDue(e)??e.mastery==='review')));
}
function sidebarChapters() {
  const chapters=chapterItems();
  if(!['library','review'].includes(state.page))return chapters;
  const populated=new Set(courseExerciseItems().map(e=>e.chapterId));
  return chapters.filter(c=>populated.has(c.id));
}
function exerciseItems() {
  return courseExerciseItems().filter(e => (state.chapter === 'all' || e.chapterId === state.chapter) &&
    (!state.query || [e.title, e.problem, e.notes, ...e.tags].join(' ').toLowerCase().includes(state.query.toLowerCase())));
}
const selectedExercise = () => state.library.exercises.find(e => e.id === state.exercise);
const badge = e => `<span class="badge ${e.difficulty === '偏难' ? 'hard' : e.difficulty === '简单' ? 'simple' : ''}">难度 ${StudyFormat.level(e)}/10${e.difficultyEstimated || e.difficultyLevel==null ? ' · 参考' : ''}</span>`;
const busyAttr = () => state.busy ? 'disabled' : '';
function sidebar() {
  if(window.Assistant)return window.Assistant.sidebar();
  const navs = [['library','book','我的例题集'], ['materials','folder','课件资料'], ['knowledge','pen','章节笔记'], ['methods','layers','章节方法'], ['groups','layers','相似与变式'], ['review','clock','待复习']];
  return `<aside class="sidebar"><div class="brand"><div class="brand-symbol">${icon('pen')}</div><div><span class="brand-name">拾题</span><span class="brand-sub">把思路写进每一道题</span></div></div>
    <nav class="nav" aria-label="主要导航">${navs.map(([key, ico, text]) => `<button data-action="nav" data-page="${key}" class="${state.page === key ? 'active' : ''}" ${state.page === key ? 'aria-current="page"' : ''}>${icon(ico)}${text}</button>`).join('')}</nav>
    <div class="side-label">章节目录 <button data-action="chapter-manager" class="manage-chapters" aria-label="管理章节">管理</button></div><nav class="chapter-nav" aria-label="章节"><button class="chapter-link ${state.chapter === 'all' ? 'active' : ''}" data-action="chapter" data-id="all">${icon('book')}<span>全部章节</span></button>${sidebarChapters().map((c,i) => `<button class="chapter-link ${state.chapter === c.id ? 'active' : ''}" data-action="chapter" data-id="${c.id}" data-drop-chapter="${c.id}"><span>${String(i+1).padStart(2,'0')}</span><span>${inlineMath(c.name)}${c.demo ? ' · 演示' : ''}</span><span class="count">${(['library','review'].includes(state.page)?courseExerciseItems():state.library.exercises.filter(e=>e.courseId===state.course&&e.included)).filter(e=>e.chapterId===c.id).length}</span></button>`).join('') || '<div class="empty-list">当前暂无可显示的章节，<br>可切换筛选或导入课件。</div>'}</nav>
    <div class="side-footer"><button data-action="open-trash">${icon('folder')}　回收站</button><button data-action="open-guide">${icon('book')}　使用指南</button><button data-action="nav" data-page="settings">${icon('settings')}　AI 与设置</button><small><span class="status-dot"></span>本地保存 · v${escapeHtml(state.version || '0.1.0')}</small></div></aside>`;
}
function render() {
  if (!state.library) return;
  const motionMeta={page:state.page,course:state.course,plannerTab:window.Assistant?.currentPlannerTab()};
  window.Terminal?.beforeRender(motionMeta);
  window.StudyMotion?.beforeRender(motionMeta);
  if(state.chapter!=='all'&&!chapterItems().some(c=>c.id===state.chapter))state.chapter='all';
  if(['library','review'].includes(state.page)&&state.chapter!=='all'&&!sidebarChapters().some(c=>c.id===state.chapter))state.chapter='all';
  const pageName = ({home:'最近打开',room:'课程资料',shelf:'收藏与收集箱',planner:'规划顾问',notes:'课程笔记',extension:'浏览器扩展',library:'我的例题集',materials:'课件资料',knowledge:'课件知识点',groups:'相似与变式',methods:'章节方法',review:'自主复习',settings:'AI 与设置'})[state.page]||'学习助手';
  if(window.Terminal)Terminal.paint($('#app'));
  else $('#app').innerHTML = `<div class="shell">${sidebar()}<div class="content-shell"><header class="topbar"><div class="breadcrumb">${escapeHtml(course().name)} <span>/</span> <b>${pageName}</b></div><div class="top-actions"><select id="course-select" class="course-select" aria-label="选择课程">${state.library.courses.map(c => `<option value="${c.id}" ${state.course === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select><button class="button primary" data-action="import" ${busyAttr()}>${icon('plus')}导入课件</button></div></header><div id="usage-region"></div><div class="main-viewport"><main id="main" class="main" tabindex="-1">${pageContent()}</main></div><div id="job-region"></div></div></div>`;
  const actions=window.Terminal?null:document.querySelector('.top-actions');
  if(window.StudyDesk&&actions)actions.insertAdjacentHTML('afterbegin',StudyDesk.searchButton());if(window.features&&actions)actions.insertAdjacentHTML('afterbegin','<button class="button" data-action="export-open">导出</button>');
  renderJob();
  renderUsage();
  window.NotebookReader?.mount();
  if(window.CourseRoom){const kind=state.page==='notes'?'note':state.page==='library'?'exercise':null;const id=kind==='note'?$('#related-items')?.dataset.id:state.exercise;if(kind&&id)CourseRoom.related(kind,id)}
  if ((state.page === 'library' || state.page === 'review') && state.exercise && state.tab === 'source') loadSource();
  window.StudyMotion?.rendered(motionMeta);
  window.Terminal?.mounted(motionMeta);
}
function pageContent() {
  if(state.page==='room')return CourseRoom.page();if(state.page==='shelf')return CourseRoom.shelf();
  if(window.Assistant&&['home','planner','notes','extension'].includes(state.page))return window.Assistant.page(state.page);
  if (state.page === 'settings') return (window.Terminal&&!state.settings.profiles?.length?'':window.StudyDesk?.profiles()||'')+settingsPage()+(window.Assistant?.backupHtml()||'');
  if (state.page === 'materials') return materialsPage();
  if (state.page === 'methods') return methodsPage();
  if (['knowledge','groups'].includes(state.page)) return window.features?.page(state.page)||'';
  return libraryPage();
}
function heading(eyebrow, title, description, note = '') {
  return `<div class="page-heading"><div>${window.Terminal?'<div class="eyebrow">'+escapeHtml(eyebrow)+'</div>':''}<h1>${title}</h1><p class="page-description">${description}</p></div></div>`;
}
function libraryPage() {
  const items = exerciseItems();
  if (!items.some(e => e.id === state.exercise)) state.exercise = items[0]?.id || null;
  const total = courseExerciseItems().length,label=state.filter==='excluded'?'暂停复习':state.filter==='review'?'待复习':state.filter==='all'?'全部':'参与复习';
  const ch = chapterItems().find(c => c.id === state.chapter);
  if (window.Terminal && !state.library.exercises.some(e=>e.courseId===state.course)) return emptyState();
  return heading('MY NOTEBOOK', state.page === 'review' ? '自主复习' : ch ? inlineMath(ch.name) : '我的例题集', `${label} ${total} 道例题 · ${sidebarChapters().length} 个章节`, '不只记答案，也记下为什么。') +
    `<div class="filters"><button data-action="filter" data-filter="all" class="filter-button ${state.filter === 'all' ? 'active' : ''}">全部题目</button><button data-action="filter" data-filter="included" class="filter-button ${state.filter === 'included' ? 'active' : ''}">参与复习</button><button data-action="filter" data-filter="review" class="filter-button ${state.filter === 'review' ? 'active' : ''}">待复习</button><button data-action="filter" data-filter="excluded" class="filter-button ${state.filter === 'excluded' ? 'active' : ''}">暂停复习</button><div class="difficulty-range"><label>难度从 <select id="difficulty-min" aria-label="最低难度">${Array.from({length:10},(_,i)=>`<option value="${i+1}" ${state.difficultyMin===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label><label>到 <select id="difficulty-max" aria-label="最高难度">${Array.from({length:10},(_,i)=>`<option value="${i+1}" ${state.difficultyMax===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label><span>级</span></div><div class="search-wrap">${icon('search')}<input id="search" aria-label="搜索题目、知识点和笔记" placeholder="搜索题目、知识点、笔记" value="${escapeHtml(state.query)}"></div></div>` +
    (items.length && window.NotebookReader?.enabled() ? window.NotebookReader.html(items) : items.length ? `<div class="exercise-workspace"><section aria-label="例题列表"><div class="list-topline"><span>${state.filter === 'excluded' ? '暂停复习的题，可随时恢复' : '可将题目拖到左侧章节'}</span><span>${items.length} 道</span></div>${items.map((e,i) => `<button draggable="true" data-drag-exercise="${e.id}" class="exercise-card ${state.exercise === e.id ? 'selected' : ''}" data-action="select" data-id="${e.id}" ${state.exercise === e.id ? 'aria-pressed="true"' : 'aria-pressed="false"'}><span class="card-number">EXAMPLE ${String(i+1).padStart(2,'0')}${e.demo ? ' / 演示' : ''}</span><span class="card-title">${inlineMath(e.title)}</span><div class="card-tags">${e.tags.slice(0,2).map(escapeHtml).join(' · ')}</div><div class="card-bottom">${badge(e)}<span>${({new:'尚未学习',review:'待复习',mastered:'已掌握'})[e.mastery]}</span></div></button>`).join('')}</section><article id="exercise-paper" class="paper study-paper">${exercisePaper(selectedExercise())}</article></div>` : emptyState());
}
function emptyState() {
  const hasData = state.library.exercises.some(e => e.courseId === state.course);
  if (hasData) return `<div class="empty"><h2>这里暂时没有题目</h2><p>试着切换章节、筛选条件或清空搜索词。</p><button class="button" data-action="reset-filter">查看全部题目</button></div>`;
  if (window.Terminal) return '<div class="empty"><h2>这门课还没有例题</h2><p>在「课件资料」整理课件后，提取的例题会显示在这里。</p></div>';
  return `<div class="empty"><h2>这门课还没有例题</h2><p>导入课件后，可从原页提取例题。</p><div class="empty-actions"><button class="button primary" data-action="import" ${busyAttr()}>${icon('plus')}导入 ${window.studyBrowser?'':'PPT / '}PPTX / PPTM / PDF</button><button class="button" data-action="open-guide">查看使用指南</button></div><p style="margin-top:20px;font-size:11px">首次使用可先配置 AI，导入课件后再开始整理。</p></div>`;
}
function exercisePaper(e) {
  if (!e) return '';
  window.features?.observeTab(e,state.tab);
  const material = state.library.materials.find(m => m.id === e.materialId);
  const chapter = state.library.chapters.find(c => c.id === e.chapterId);
  const tabs = [['problem','题目与提示'],['practice','独立作答'],['solution','思路与推导'],['source','原课件'],['notes','笔记与追问'],['edit','校对编辑'],['verify','计算复核']];
  return `<div class="paper-header"><div class="paper-meta">${badge(e)}<span>${inlineMath(chapter?.name || '')}</span>${e.demo ? '<span class="badge hard">内置演示</span>' : ''}</div><h2 class="paper-title">${inlineMath(e.title)}</h2><p class="paper-source">${material ? `${escapeHtml(material.name)} · 第 ${e.sourcePages.join('、')} 页` : '手动整理 · 暂无课件来源'}</p></div>
  <div class="paper-toolbar"><select id="mastery-select" aria-label="掌握状态"><option value="new" ${e.mastery === 'new' ? 'selected' : ''}>尚未学习</option><option value="review" ${e.mastery === 'review' ? 'selected' : ''}>标记待复习</option><option value="mastered" ${e.mastery === 'mastered' ? 'selected' : ''}>已经掌握</option></select><div class="content-tools"><button class="button small" data-action="regenerate-exercise" data-id="${e.id}" ${busyAttr()}>重新整理</button><button class="button text small danger" data-action="delete-content" data-kind="exercise" data-id="${e.id}" ${busyAttr()}>删除</button><button class="button text small" data-action="toggle-included">${e.included ? '暂停复习此题' : '恢复参与复习'}</button><select id="chapter-move" aria-label="调整所属章节">${state.library.chapters.filter(c => c.courseId === e.courseId&&!c.archived).map(c => `<option value="${c.id}" ${c.id === e.chapterId ? 'selected' : ''}>${escapeHtml(c.name)}${c.demo ? ' · 演示' : ''}</option>`).join('')}</select></div></div>${window.features?.feedbackHtml(e)||''}
  <div class="tabs" role="tablist" aria-label="例题内容">${tabs.map(([key,label]) => `<button id="tab-${key}" role="tab" aria-selected="${state.tab === key}" aria-controls="paper-body" class="tab ${state.tab === key ? 'active' : ''}" data-action="tab" data-tab="${key}">${label}</button>`).join('')}</div><section class="paper-body" id="paper-body" role="tabpanel" aria-labelledby="tab-${state.tab}">${paperBody(e)}<div id="related-items"></div></section>`;
}
function paperBody(e) {
  if(['edit','verify','practice'].includes(state.tab))return window.features?.body(e,state.tab)||'';
  const warning = e.uncertainty ? `<div class="callout warning"><strong>需要核对</strong>${rich(e.uncertainty)}</div>` : '';
  if (state.tab === 'problem') return `${warning}<div class="section-label">题目 / PROBLEM</div>${rich(e.problem)}<div class="callout green"><strong>难度与考查要点</strong>${rich(e.selectionReason)}</div><details class="hint"><summary>还没有思路？展开一个提示</summary>${rich(e.hint)}</details><button class="button" data-action="tab" data-tab="solution">我想好了，看看推导 ${icon('arrow')}</button>`;
  if (state.tab === 'solution') return `${warning}${window.features?.deepButton(e)||''}<div class="selection-ask"><button class="button small" data-action="ask-selection">针对选中文字追问</button><span class="muted">选中公式或推导后使用</span></div><div class="section-label">从哪里入手 / APPROACH</div>${rich(e.approach)}<div class="section-label" style="margin-top:12px">解 / SOLUTION</div>${solutionSteps(e)}<div class="callout"><strong>容易绕进去的地方</strong>${e.pitfalls.map(p => rich('· ' + p)).join('')}</div><div class="callout green"><strong>把这一题变成一种方法</strong>${rich(e.method)}</div><div class="paper-source">${escapeHtml(e.verification)}</div>`;
  if (state.tab === 'source') return e.materialId ? '<div id="source-view" aria-live="polite">正在读取来源页…</div>' : '<div class="empty"><h2>这道题暂无课件来源</h2><p>导入真实课件后，这里会显示对应原页及来源文字。</p></div>';
  return `<div class="notes-label"><label for="notes">我的理解与卡点</label><span id="notes-status" class="muted">本地保存</span></div><textarea id="notes" class="notes-area" placeholder="用自己的话，写下这道题最关键的一步…">${escapeHtml(e.notes)}</textarea><div class="section-label" style="margin-top:29px">问清楚这一步 / ASK AI</div>${window.features?.askContextHtml(e)||''}<p class="muted" style="font-size:12px">针对当前题目和讲解追问；启用视觉输入时一并发送引用原页。</p><div class="ask-row"><textarea id="ask-input" aria-label="向 AI 提问" placeholder="例如：第二步为什么可以交换求导和积分？"></textarea><button class="button primary" data-action="ask" ${busyAttr()}>追问 AI ${icon('arrow')}</button></div>${(e.chats || []).map(c => `<div class="chat">${c.context?.stepIndex!=null?`<small>针对第 ${c.context.stepIndex+1} 步</small>`:''}${c.context?.selection?`<blockquote>${escapeHtml(c.context.selection)}</blockquote>`:''}<div class="chat-question">我的问题：${escapeHtml(c.question)}</div><div class="chat-answer">${rich(c.answer)}</div></div>`).join('')}`;
}
function materialNotices(m) {
  const notices=[...(m.contentMap?.warnings||[])],skipped=m.contentMap?.units?.filter(u=>u.skipped).length||0;
  if(skipped)notices.push(`${skipped} 个概念范围未提取到独立知识点，未生成笔记；可在“校对内容范围”查看并重新处理。`);
  const retained=(m.contentMap?.units||[]).reduce((n,u)=>n+(u.retainedOldItems||0),0);
  if(retained)notices.push(`重新整理未返回的 ${retained} 条旧内容已保留，请对照原页校对。`);
  return notices;
}
function materialsPage() {
  const materials = state.library.materials.filter(m => m.courseId === state.course);
  const documents = state.library.assistant.documents.filter(d => d.courseId === state.course);
  const pending = materials.filter(m => !m.contentMap?.fullDone).length;
  const statuses = {imported:'待 AI 整理',analyzing:'处理中',partial:'部分完成，可继续',error:'处理失败，可重试',ready:'已整理'};
  const terminal = !!window.Terminal;
  const head = terminal ? '' : heading('COURSE MATERIALS','课件资料','原课件留在本机，题目与讲解始终可以追溯。');
  const queue = terminal
    ? `<div class="queue-toolbar compact">${pending > 1 ? `<button class="button small" data-action="analyze-all" ${busyAttr()}>批量识别整题与笔记（${pending} 份）</button>` : ''}</div>${queueReportHtml()}`
    : `<div class="queue-toolbar"><p class="info-line">导入仅做本地读取与原页预览。开始整理后，所需课件文字${state.settings.vision ? '和图片' : ''}才会发送至你配置的服务。<br>软件不设置输出 token 上限；多份课件依次处理，单份失败会记录原因并继续。</p><button class="button primary" data-action="analyze-all" ${busyAttr()} ${!pending ? 'disabled' : ''}>批量识别整题与笔记（${pending} 份）</button></div>${queueReportHtml()}`;
  if (terminal) {
    const materialRows = materials.map(m => {
      const fullDone = m.contentMap?.fullDone;
      const units = m.contentMap?.units;
      const unitsDone = units ? units.filter(u => u.done).length : 0;
      const someDone = units?.some(u => u.done);
      const notesDone = m.contentMap?.notesDone;
      const exercises = state.library.exercises.filter(e => e.materialId === m.id && e.included).length;
      const previews = m.slides.filter(s => s.preview).length;
      const extraRegenerate = !fullDone && someDone
        ? `<button type="button" class="button small" data-action="regenerate-material" data-id="${m.id}" ${busyAttr()}>重新整理全部</button>`
        : '';
      const renderPreview = m.type === 'pdf' || (!window.studyBrowser && m.slides.some(s => !s.preview))
        ? `<button type="button" class="button small" data-action="render-material" data-id="${m.id}" ${busyAttr()}>重新生成预览</button>`
        : '';
      return `<article class="material material-row">
        <button type="button" class="material-open" data-action="material-source" data-id="${m.id}" title="${escapeHtml(m.name)}">${icon('file')}<span>${escapeHtml(m.name)}</span></button>
        <button type="button" class="button small material-summarize" data-room="summarize" data-key="material:${m.id}">智能整理</button>
        <details class="material-more">
          <summary class="button small" aria-controls="more-${m.id}">更多</summary>
        </details>
          <div class="material-more-panel" id="more-${m.id}">
            <button type="button" class="button small" data-action="${fullDone ? 'regenerate-material' : 'analyze'}" data-id="${m.id}" ${busyAttr()}>${fullDone ? '重新整理全部' : someDone ? '继续整题整理' : '识别整题与笔记'}</button>
            <button type="button" class="button small" data-action="content-map" data-id="${m.id}" ${busyAttr()}>校对内容范围</button>
            <button type="button" class="button small" data-action="${notesDone ? 'regenerate-material-notes' : 'notes-material'}" data-id="${m.id}" ${busyAttr()}>${notesDone ? '重新整理笔记' : '整理知识笔记'}</button>
            ${extraRegenerate}${renderPreview}
            <button type="button" class="button small text danger" data-action="delete-content" data-kind="material" data-id="${m.id}" ${busyAttr()}>删除课件</button>
          </div>
        <div class="material-info-block">
          <div class="material-meta">
            <span class="badge">${escapeHtml(statuses[m.status] || m.status)}</span>
            <span>${m.slides.length} 页${m.type === 'pdf' ? ' · PDF 原页识别' : ''}${m.convertedFrom === 'ppt' ? ' · 旧版 PPT 已转换' : ''}</span>
            ${exercises ? `<span>已收录 ${exercises} 题</span>` : ''}
            ${previews !== m.slides.length ? `<span>原页预览 ${previews} / ${m.slides.length} 页</span>` : ''}
            ${units ? `<span>完成 ${unitsDone}/${units.length} 个内容单元</span>` : ''}
            <span>${new Date(m.importedAt).toLocaleDateString('zh-CN')}</span>
          </div>
          ${m.previewWarning ? `<p class="material-warning">${escapeHtml(m.previewWarning)}</p>` : ''}
          ${m.lastError ? `<p class="material-warning">${escapeHtml(m.lastError)}</p>` : ''}
          ${materialNotices(m).length ? `<p class="material-warning" role="status">整理提醒：${materialNotices(m).map(escapeHtml).join('；')}</p>` : ''}
        </div>
      </article>`;
    }).join('');
    const documentRows = documents.map(d => {
      const title = d.title || d.name || '未命名文档';
      return `<article class="material material-row material-row-doc">
        <button type="button" class="material-open" data-desk="open" data-kind="document" data-id="${escapeHtml(d.id)}" title="${escapeHtml(title)}">${icon('file')}<span>${escapeHtml(title)}</span></button>
        <button type="button" class="button small material-summarize" data-room="summarize" data-key="document:${escapeHtml(d.id)}">智能整理</button>
        <div class="material-info-block">
          <div class="material-meta"><span class="badge">文档</span></div>
        </div>
      </article>`;
    }).join('');
    const list = materials.length || documents.length
      ? `<section class="material-list" aria-label="课件与文档">${materialRows}${documentRows}</section>`
      : '<p class="material-empty-note">还没有课件或文档，点上方「导入资料」添加，或直接拖入文件。</p>';
    return head + queue + list;
  }
  const empty = terminal
    ? `<div class="empty material-empty"><h2>还没有课件或文档</h2><p>用上方「导入资料」添加课件、文档或视频转写。</p></div>`
    : `<div class="empty"><div class="notebook-mark"><span>π</span></div><h2>老师的课件，从这里整理</h2><p>${window.studyBrowser?'支持 PDF、PPTX 和 PPTM。需要完整原页时，请先另存为 PDF。':'支持 PPT、PPTX、PPTM 和 PDF。旧版 PPT 会在本机自动转换。'}先识别整题和知识点范围，再整理讲解与章节笔记。</p><button class="button primary" data-action="import" ${busyAttr()}>${icon('plus')}选择课件</button></div>`;
  const docs = documents.length ? `<section class="doc-list"><div class="section-line"><h2>文档 <small>${documents.length}</small></h2></div>${documents.map(d => `<div class="shelf-row doc-row"><button type="button" class="file-row" data-desk="open" data-kind="document" data-id="${escapeHtml(d.id)}">${icon('file')}<span>${escapeHtml(d.title || d.name || '未命名文档')}</span><small>${escapeHtml(course().name)}</small><small>文档</small></button><button type="button" class="button small" data-room="summarize" data-key="document:${escapeHtml(d.id)}">智能整理</button></div>`).join('')}</section>` : '';
  return head + queue +
    (materials.length ? `<div class="materials-grid">${materials.map(m => `<article class="material"><div class="material-heading"><div class="material-icon">${icon('file')}</div><div><h3>${escapeHtml(m.name)}</h3><small>${m.slides.length} 页${m.type==='pdf'?' · PDF 原页识别':''}${m.convertedFrom==='ppt'?' · 旧版 PPT 已转换':''} · ${new Date(m.importedAt).toLocaleDateString('zh-CN')}</small></div></div><div class="material-info"><span class="badge">${statuses[m.status] || m.status}</span>　已收录 ${state.library.exercises.filter(e => e.materialId === m.id && e.included).length} 题<br>原页预览 ${m.slides.filter(s => s.preview).length} / ${m.slides.length} 页${m.contentMap?.units?` · 完成 ${m.contentMap.units.filter(u=>u.done).length}/${m.contentMap.units.length} 个内容单元`:''}</div>${m.previewWarning ? `<p class="material-warning">${escapeHtml(m.previewWarning)}</p>` : ''}${m.lastError ? `<p class="material-warning">${escapeHtml(m.lastError)}</p>` : ''}${materialNotices(m).length?`<p class="material-warning" role="status">整理提醒：${materialNotices(m).map(escapeHtml).join('；')}</p>`:''}
<div class="material-actions"><button class="button primary small" data-action="${m.contentMap?.fullDone?'regenerate-material':'analyze'}" data-id="${m.id}" ${busyAttr()}>${m.contentMap?.fullDone ? '重新整理全部' : m.contentMap?.units.some(u=>u.done)?'继续整题整理':'识别整题与笔记'}</button><button class="button small" data-room="summarize" data-key="material:${m.id}">智能整理</button><button class="button small" data-action="content-map" data-id="${m.id}" ${busyAttr()}>校对内容范围</button><button class="button small" data-action="${m.contentMap?.notesDone?'regenerate-material-notes':'notes-material'}" data-id="${m.id}" ${busyAttr()}>${m.contentMap?.notesDone?'重新整理笔记':'整理知识笔记'}</button>${!m.contentMap?.fullDone&&m.contentMap?.units.some(u=>u.done)?`<button class="button small" data-action="regenerate-material" data-id="${m.id}" ${busyAttr()}>重新整理全部</button>`:''}<button class="button small text danger" data-action="delete-content" data-kind="material" data-id="${m.id}" ${busyAttr()}>删除课件</button><button class="button small" data-action="material-source" data-id="${m.id}">查看原页</button>${m.type==='pdf'||(!window.studyBrowser && m.slides.some(s => !s.preview)) ? `<button class="button text small" data-action="render-material" data-id="${m.id}" ${busyAttr()}>重新生成预览</button>` : ''}</div></article>`).join('')}</div>` : '') + docs + (materials.length || documents.length ? '' : empty);
}
function methodsPage() {
  const chapters = chapterItems().filter(c => state.chapter === 'all' || c.id === state.chapter);
  return heading('METHODS & CONNECTIONS','章节方法','从题目特征出发，知道何时用、为什么用，以及哪里容易出错。') + `<div class="methods-layout">${chapters.length ? chapters.map(c => {
    const ex = state.library.exercises.filter(e => e.chapterId === c.id && e.included);
    const stale = [...ex.map(e=>e.id)].sort().join(',') !== [...(c.summaryBasis || [])].sort().join(',')||ex.some(e=>c.summaryBasisVersions&&c.summaryBasisVersions[e.id]!==e.contentVersion);
    return `<article class="paper method-paper"><div class="method-header"><div><div class="eyebrow">${c.demo ? 'DEMO / 内置演示' : 'CHAPTER NOTES'}</div><h2>${inlineMath(c.name)}</h2><small>${ex.length} 道收录例题</small></div><button class="button small" data-action="summarize" data-id="${c.id}" ${busyAttr()}>${c.methods ? '更新方法总结' : 'AI 归纳方法'}</button></div>${c.methods ? rich(c.methods) : '<p class="muted">先收录本章例题，再让 AI 从实际题目中归纳方法。</p>'}${stale && c.methods ? '<div class="callout">本章收录题目已改变，建议更新方法总结。</div>' : ''}<div class="method-links">${ex.map(e => `<button class="button text small" data-action="jump-exercise" data-id="${e.id}">${inlineMath(e.title)} ${icon('arrow')}</button>`).join('')}</div></article>`;
  }).join('') : '<div class="empty"><h2>还没有章节方法</h2><p>导入课件并完成 AI 整理后，就可以开始整理。</p></div>'}</div>`;
}
const modelPresets = [
  ['DeepSeek', 'https://api.deepseek.com', 'deepseek-flash'],
  ['Qwen · 通义千问', 'https://dashscope.aliyuncs.com/compatible-mode/v1', 'qwen4-max'],
  ['Kimi', 'https://api.moonshot.cn/v1', 'kimi-k3.1-pro'],
  ['豆包', 'https://ark.cn-beijing.volces.com/api/v3', 'doubao-seed-2-1-pro-260628'],
  ['自定义', '', ''],
];
function markPreset() {
  const current = modelPresets.findIndex(([,url,model]) =>
    url === $('#base-url').value.trim() && model === $('#model-name').value.trim());
  document.querySelectorAll('[data-model-preset]').forEach((button,index) =>
    button.setAttribute('aria-pressed', String(index === (current < 0 ? modelPresets.length - 1 : current))));
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-model-preset]');
  if (!button) return;
  const [,url,model] = modelPresets[Number(button.dataset.modelPreset)];
  if (url !== $('#base-url').value.trim()) $('#api-key').value = '';
  $('#base-url').value = url;
  $('#model-name').value = model;
  $('#reasoning-adapter').value = 'auto';
  $('#clear-key').checked = false;
  markPreset();
  $(url ? '#api-key' : '#base-url').focus();
});
document.addEventListener('input',event=>{
  if (event.target.id === 'base-url') $('#api-key').value = '';
  if (['base-url','model-name'].includes(event.target.id)) markPreset();
});
function settingsPage() {
  const s = state.settings;
  const selected = modelPresets.findIndex(([,url,model])=>url===s.baseUrl && model===s.model);
  const presets = modelPresets.map(([name],i)=>
    `<button type="button" class="button small" data-model-preset="${i}" aria-pressed="${i===(selected<0?modelPresets.length-1:selected)}">${name}</button>`).join('');
  return heading('PREFERENCES','AI 与设置','让 AI 负责解释，让你的笔记留在本机。') + `<div class="settings-layout"><form id="settings-form" class="settings-sheet"><h2>连接你的 AI 服务</h2><p class="view-description">${window.studyBrowser?'默认离线。保存配置不会联网。每次 AI 任务经你确认后，浏览器才将密钥和所需资料直接发送给指定服务。需支持 Chat Completions 和跨域调用。':'支持兼容 Chat Completions 的接口。建议使用能读取图片、擅长数学推理的模型。'}</p><div class="model-presets" role="group" aria-label="接口预设">${presets}</div><div class="form-grid"><div class="field wide"><label for="base-url">服务地址（Base URL）</label><input id="base-url" type="url" required placeholder="https://你的服务地址/v1" value="${escapeHtml(s.baseUrl)}"><small>填写到 /v1 等接口前缀即可，软件会补上 /chat/completions；也支持完整接口地址。</small></div><div class="field"><label for="model-name">模型名称</label><input id="model-name" required placeholder="填写服务商提供的模型 ID" value="${escapeHtml(s.model)}"></div><div class="field"><label for="api-key">API 密钥</label><input id="api-key" type="password" autocomplete="off" placeholder="${s.hasKey ? '同一来源可留空，换服务需重新填写' : '填写密钥；本地免密服务可留空'}"><small>${window.studyBrowser?'在本浏览器加密保存，完整备份不包含密钥。':'使用系统加密保存，不会显示原密钥。'}</small></div><div class="field"><label for="token-notify-step">每累计多少 token 提醒一次</label><input id="token-notify-step" type="number" min="1" step="1" required value="${s.tokenNotifyStep || 50000}"><small>默认本轮任务每累计 5 万 token 提醒，达到 10 万、15 万等继续提醒；只通知，不暂停、不截断。</small></div><div class="field"><label class="inline-check" style="margin-top:29px"><input type="checkbox" id="vision" ${s.vision ? 'checked' : ''}>发送原页或嵌入图片</label><small>需要支持视觉输入的模型。图片有助于识别公式、矩阵和示意图。</small></div><div class="field wide"><label for="thinking-mode">AI 思考策略</label><select id="thinking-mode"><option value="economy" ${s.thinkingMode==='economy'?'selected':''}>按任务省费（推荐）</option><option value="quality" ${s.thinkingMode==='quality'?'selected':''}>数学深入</option><option value="provider" ${s.thinkingMode==='provider'?'selected':''}>跟随服务默认</option></select><small>省费：整理任务关闭深度思考，DeepSeek 解题使用低强度；推导仍完整输出。重要难题可在题目内点“深入重讲”。降低思考强度可能影响难题准确性。</small></div><details class="field wide"><summary>服务商思考参数（高级）</summary><label for="reasoning-adapter">参数兼容方式</label><select id="reasoning-adapter">${[['auto','自动识别官方地址'],['deepseek','DeepSeek 兼容格式'],['glm','智谱兼容格式'],['none','不发送思考参数']].map(([key,label])=>`<option value="${key}" ${s.reasoningAdapter===key?'selected':''}>${label}</option>`).join('')}</select><small>自动仅识别 DeepSeek、智谱官方地址。中转平台需按其文档选择兼容方式；参数不被支持时选“不发送”。智谱仅控制思考开关，不能保证低强度。</small></details></div><div class="callout green"><strong>输出长度由模型服务决定</strong><p>软件不发送 token 上限，也不在等待 3 分钟时中断。达到模型自身容量时自动缩小分析批次；你可以随时取消。</p></div><label class="inline-check" style="margin-top:20px"><input id="clear-key" type="checkbox">清除已保存的密钥</label><div class="settings-actions"><button type="submit" class="button primary" ${busyAttr()}>保存配置</button><button type="button" class="button" data-action="test-ai" ${busyAttr()}>保存并测试连接</button></div><p class="settings-status" id="settings-status" role="status"></p><hr class="settings-separator"><h3>已报告的 AI 用量</h3><p class="settings-note" id="total-token-counter">${usageText()}</p><small>仅统计服务返回的 usage；未返回用量或中断的请求不推算费用，也不能当作零消耗。</small><details class="usage-history"><summary>最近的用量提醒</summary><div id="usage-history">${usageHistory()}</div></details><hr class="settings-separator"><h3>数据与阅读</h3><p class="settings-note">课件、题目、笔记和问答记录保存在本机。导入不会自动调用 AI，整理、追问和方法总结会调用服务并可能产生费用。使用文字与图片的方式由上述设置决定。<br>AI 讲解会标注“未独立验算”；发现条件或识别有疑问时，请结合原课件核对。<br>使用菜单“视图”或 Ctrl + / Ctrl - 调整阅读大小。</p>${window.studyBrowser?'':`<button type="button" class="button" data-action="open-data">${icon('folder')}打开本地数据目录</button>`}</form></div>`;
}
function usageText() {
  const u = state.usage;
  return `累计已报告 ${(u.total || 0).toLocaleString('zh-CN')} token（输入 ${(u.prompt || 0).toLocaleString('zh-CN')} / 输出 ${(u.completion || 0).toLocaleString('zh-CN')}），${u.unknownRequests || 0} 次返回未报告用量。已从本地复用 ${u.localCacheHits||0} 次（未重新调用服务）。${u.reasoningRequests?`已报告思考 ${u.reasoning||0} token（包含在输出中）；未报告部分未知。`:""}${u.cachedPromptRequests?`服务缓存命中输入 ${u.cachedPrompt||0} token（包含在输入中）。`:""}`;
}
function usageHistory() { return (state.usage.notices || []).slice().reverse().map(n => `<p>${escapeHtml(new Date(n.at).toLocaleString('zh-CN'))} · ${escapeHtml(n.message)}</p>`).join('') || '<p>还没有达到提醒档位。</p>'; }
function renderUsage() {
  const region = $('#usage-region');
  if (region) region.innerHTML = state.usageNotice ? `<div class="usage-banner" role="status"><span>${escapeHtml(state.usageNotice.message)}</span><button class="button text small" data-action="dismiss-usage">知道了</button></div>` : '';
  if ($('#total-token-counter')) $('#total-token-counter').textContent = usageText();
  if ($('#usage-history')) $('#usage-history').innerHTML = usageHistory();
}
function queueReportHtml() {
  const r = state.queueReport;
  if (!r || r.courseId !== state.course) return '';
  const notices=r.results.flatMap(result=>{const m=state.library.materials.find(m=>m.id===result.id);return m?materialNotices(m).map(message=>({name:m.name,message})):[];});
  return `<section class="queue-report" role="status"><strong>${r.canceled ? '批量任务已取消' : '本轮批量整理结束'}</strong><p>完成 ${r.results.length} 份，失败 ${r.failures.length} 份，尚未开始 ${r.remaining} 份。</p>${r.failures.length ? `<details open><summary>失败课件可单独重试，已完成进度会保留</summary>${r.failures.map(f => `<p>${escapeHtml(f.name)}：${escapeHtml(f.error)}</p>`).join('')}</details>` : ''}${notices.length?`<details open><summary>整理已继续，以下范围请核对</summary>${notices.map(n=>`<p>${escapeHtml(n.name)}：${escapeHtml(n.message)}</p>`).join('')}</details>`:''}${r.summaryFailures.length ? `<details open><summary>部分方法总结未完成，可在“章节方法”重试</summary>${r.summaryFailures.map(f => `<p>${escapeHtml(f.chapter)}：${escapeHtml(f.error)}</p>`).join('')}</details>` : ''}</section>`;
}
function renderJob() {
  const node = $('#job-region'); if (!node) return;
  node.innerHTML = state.job ? `<div class="jobbar" role="status"><div class="loader" aria-hidden="true"></div><span>${escapeHtml(state.job.message || '正在处理…')}${state.taskUsage ? ` · 已报告 ${state.taskUsage.total.toLocaleString('zh-CN')} token` : ''}</span>${state.job.total ? `<progress value="${state.job.current}" max="${state.job.total}" aria-label="AI 处理批次"></progress>` : ''}<button class="button small" data-action="cancel">取消任务</button></div>` : '';
}
async function loadSource(mid, page, target = '#source-view') {
  const e = selectedExercise();
  mid ||= e?.materialId;
  if (!mid || !$(target)) return;
  const material = state.library.materials.find(m => m.id === mid);
  page ||= e?.sourcePages[0] || 1;
  state.sourcePage = page;window.StudyDesk?.remember('material',mid,page);
  const holder=$(target);holder.innerHTML = '正在读取来源页…';
  const result = await api.asset(mid, page);
  if ($(target)!==holder || state.sourcePage !== page) return;
  $(target).innerHTML = `<div class="source-nav"><span style="font-size:12px">${escapeHtml(material.name)}</span><div><button class="button small" data-action="source-prev" data-mid="${mid}" data-target="${target}" ${page <= 1 ? 'disabled' : ''}>上一页</button> <span style="font-size:12px">${page} / ${material.slides.length}</span> <button class="button small" data-action="source-next" data-mid="${mid}" data-target="${target}" ${page >= material.slides.length ? 'disabled' : ''}>下一页</button></div></div><p class="source-caption">${result.slide.preview ? material.type==='pdf'?'PDF 完整原页预览，点击图片可放大；文字层仅作辅助。':'PowerPoint／WPS 生成的原页预览，点击图片可放大。' : '当前只有提取文字或局部嵌入图片，不能替代完整原页。'}</p><div class="source-images">${result.images.map((url,i) => `<img src="${url}" alt="第 ${page} 页${result.slide.preview ? '完整预览' : `嵌入图片 ${i+1}`}" data-action="zoom-image" tabindex="0" role="button">`).join('')}</div><details class="source-extracted"><summary>查看提取文字和老师备注</summary><div>${escapeHtml(result.slide.text || '未提取到可读文字。')}\n\n${escapeHtml(result.slide.notes ? '老师备注：\n' + result.slide.notes : '')}</div></details>`;
  if(target==='#dialog-source'||material.type==='pdf')window.PageMarks?.attach(holder,material,result.slide);
}
async function saveNote(eid) {
  const record = pendingNotes.get(eid); if (!record) return;
  clearTimeout(record.timer); pendingNotes.delete(eid);
  let updated;
  try { updated = await api['patch-exercise'](eid, { notes: record.value }); }
  catch(error) { if(!pendingNotes.has(eid))pendingNotes.set(eid,record);throw error; }
  const i = state.library.exercises.findIndex(e => e.id === eid); state.library.exercises[i] = updated;
  if (state.exercise === eid && $('#notes-status')) $('#notes-status').textContent = '已保存';
}
async function flushNotes() { await Promise.all([...pendingNotes.keys()].map(saveNote)); }
window.flushPendingNotes = flushNotes;
async function refreshLibrary() { state.library = await api.library(); }
async function runTask(fn) {
  if (state.busy) { toast('已有任务正在处理，请等待或取消。'); return; }
  await window.flushPendingNotes(); state.busy = true; render();
  try { await fn(); }
  finally { state.busy = false; state.job = null; await refreshLibrary(); render(); }
}
function ensureAI() {
  if (!state.settings.baseUrl || !state.settings.model) { state.page = 'settings'; render(); toast('先填写 AI 服务地址、模型和密钥，再开始处理。'); return false; }
  return true;
}
async function saveSettings() {
  const form = $('#settings-form');
  if (!form.reportValidity()) throw new Error('请补全有效的服务地址和模型名称。');
  const input = { baseUrl: $('#base-url').value.trim(), model: $('#model-name').value.trim(), apiKey: $('#api-key').value.trim(), tokenNotifyStep: Number($('#token-notify-step').value), vision: $('#vision').checked,thinkingMode:$('#thinking-mode').value,reasoningAdapter:$('#reasoning-adapter').value, clearKey: $('#clear-key').checked };
  state.settings = await api['settings-save'](input);
  $('#api-key').value = ''; $('#clear-key').checked = false;
  return state.settings;
}
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]'); if (!button || button.disabled) return;
  const action = button.dataset.action;
  try {
    if (['nav','chapter','select','tab','filter','jump-exercise','reset-filter','import'].includes(action)) await window.flushPendingNotes();
    if (action === 'nav') { state.page = button.dataset.page; if (state.page === 'review') state.filter = 'review'; else if (state.filter === 'review') state.filter = 'all'; render(); }
    if (action === 'chapter') { state.chapter = button.dataset.id; if(!['library','review','knowledge','methods','groups'].includes(state.page)){state.page='library';state.filter='all';} state.query = ''; render(); }
    if (action === 'select') { window.StudyDesk?.remember('exercise',button.dataset.id); state.exercise = button.dataset.id; state.tab = 'problem'; render(); }
    if (action === 'tab') { window.features?.observeTab(selectedExercise(),button.dataset.tab);const from=state.tab,to=button.dataset.tab,order=[...document.querySelectorAll('#exercise-paper .tabs [data-tab]')].map(n=>n.dataset.tab);const commit=()=>{state.tab=to;$('#exercise-paper').innerHTML=exercisePaper(selectedExercise())};if(window.PageMotion)PageMotion.swapPanel({from,to,order},commit,()=>$('#paper-body'));else commit();if(state.tab==='source')await loadSource();else $(`#tab-${state.tab}`)?.focus({preventScroll:true}); }
    if (action === 'filter') { state.filter = button.dataset.filter; state.page = state.page === 'review' ? 'library' : state.page; render(); }
    if (action === 'reset-filter') { state.filter='all'; state.difficultyMin=1; state.difficultyMax=10; state.chapter='all'; state.query=''; render(); }
    if (action === 'toggle-included') { const e=selectedExercise(); await api['patch-exercise'](e.id,{included:!e.included}); await refreshLibrary(); render(); }
    if (action === 'import') await runTask(async () => { const result=await api.import(state.course); state.library=result.library; if (result.imported) { state.page='materials'; toast(`已导入 ${result.imported} 份课件，点击文件名查看原页。`); } if(result.failures?.length) toast(result.failures.join('\n'),true); });
    if (action === 'analyze' && ensureAI()) await runTask(async () => { const result=await api.analyze(button.dataset.id); state.library=result.library; state.queueReport=null; toast(result.message || `处理完成，新增 ${result.added} 道题。可在“我的例题集”查看。`); });
    if (action === 'analyze-all' && ensureAI()) await runTask(async () => { const courseId = state.course; const result = await api['analyze-all'](courseId); state.library = result.library; state.queueReport = { ...result, courseId }; toast(`批量${result.canceled ? '已取消' : '结束'}：完成 ${result.results.length} 份，失败 ${result.failures.length} 份。`); });
    if (action === 'dismiss-usage') { state.usageNotice = null; renderUsage(); }
    if (action === 'render-material') await runTask(async () => { const result=await api['render-material'](button.dataset.id); state.library=result.library; toast(`已生成 ${result.count} 页原页预览。`); });
    if (action === 'summarize' && ensureAI()) await runTask(async () => { state.library=await api.summarize(button.dataset.id); toast('本章方法总结已保存。'); });
    if (action === 'jump-exercise') { const e=state.library.exercises.find(e=>e.id===button.dataset.id); state.exercise=e.id; state.course=e.courseId; state.chapter=e.chapterId; state.page='library'; state.tab='solution'; window.NotebookReader?.setEnabled(false); state.difficultyMin=1; state.difficultyMax=10; state.filter='all'; state.query=''; render(); }
    if (action === 'ask' && ensureAI()) { const eid=state.exercise, question=$('#ask-input').value.trim(),context=window.features?.getAskContext()||{}; if(!question) { toast('先写下你想问的问题。'); return; } await runTask(async()=>{ const e=await api.ask(eid,question,context); state.library.exercises[state.library.exercises.findIndex(x=>x.id===eid)]=e; toast('解释已保存到这道题。'); }); }
    if (action === 'cancel') { await api.cancel(); toast('已请求取消；当前原页预览完成后会停止，AI 请求会中止。'); }
    if (action === 'test-ai') { await saveSettings(); await runTask(async()=>{ const reply=await api['settings-test'](); toast('连接成功：'+reply); }); }
    if (action === 'open-data') await api['open-data']();
    if (action === 'material-source') { $('#source-dialog-content').innerHTML='<h2 id="dialog-title">原课件</h2><div id="dialog-source" style="margin-top:18px"></div>'+(window.StudyDesk?.linked(button.dataset.id)||''); $('#source-dialog').showModal(); await loadSource(button.dataset.id,Number(button.dataset.page)||1,'#dialog-source'); }
    if (action === 'source-prev' || action === 'source-next') await loadSource(button.dataset.mid,state.sourcePage+(action === 'source-prev' ? -1:1),button.dataset.target);
    if (action === 'zoom-image') { const img=button; $('#source-dialog-content').innerHTML=`<h2 id="dialog-title">原页放大</h2><img src="${img.src}" alt="${escapeHtml(img.alt)}">`; if(!$('#source-dialog').open) $('#source-dialog').showModal(); }
  } catch(e) { toast(e.message,true); }
});
document.addEventListener('input', event => {
  if (event.target.id === 'notes') {
    const eid=state.exercise, value=event.target.value; clearTimeout(pendingNotes.get(eid)?.timer);
    const record={value,timer:setTimeout(()=>saveNote(eid).catch(e=>toast(e.message,true)),500)}; pendingNotes.set(eid,record); $('#notes-status').textContent='正在保存…';
  }
  if (event.target.id === 'search') { const caret=event.target.selectionStart; state.query=event.target.value; render(); $('#search').focus(); $('#search').setSelectionRange(caret,caret); }
});
document.addEventListener('change', async event => {
  try {
    if (event.target.id === 'course-select') { await window.flushPendingNotes(); state.course=event.target.value; state.chapter='all'; state.exercise=null; state.query=''; window.Assistant?.resetNote();render(); }
    if (['difficulty-min','difficulty-max'].includes(event.target.id)) { await flushNotes(); const value=Number(event.target.value); if(event.target.id==='difficulty-min'){state.difficultyMin=value;state.difficultyMax=Math.max(value,state.difficultyMax);}else{state.difficultyMax=value;state.difficultyMin=Math.min(value,state.difficultyMin);} render(); }
    if (event.target.id === 'mastery-select') { await api['patch-exercise'](state.exercise,{mastery:event.target.value}); await refreshLibrary(); render(); }
    if (event.target.id === 'chapter-move') { await api['patch-exercise'](state.exercise,{chapterId:event.target.value}); await refreshLibrary(); render(); }
  } catch(e) { toast(e.message,true); }
});
document.addEventListener('submit', async event => { if(event.target.id !== 'settings-form') return; event.preventDefault(); try{await saveSettings();render(); $('#settings-status').textContent=state.settings.hasKey?'配置已保存，密钥已在本机加密。':'配置已保存，当前未保存密钥。'; toast('AI 配置已保存。');}catch(e){toast(e.message,true);} });
document.addEventListener('keydown', event => {
  if (event.target.matches('img[data-action="zoom-image"]') && ['Enter',' '].includes(event.key)) { event.preventDefault(); event.target.click(); }
  if (event.target.getAttribute('role') === 'tab' && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) { event.preventDefault(); const tabs=[...document.querySelectorAll('[role="tab"]')]; const i=tabs.indexOf(event.target); tabs[event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length].click(); }
});
$('#close-source').addEventListener('click',()=>$('#source-dialog').close());
$('#source-dialog').addEventListener('close',()=>$('#source-dialog-content').replaceChildren());
api.onProgress(value=>{ if (value.message === '正在开始任务…') state.taskUsage=null; state.job=value.done?null:value; renderJob(); });
api.onUsage(value=>{ state.usage=value.usage; state.taskUsage=value.task; if(value.notice) state.usageNotice=value.notice; renderUsage(); renderJob(); });
api.bootstrap().then(async result=>{ state.library=result.library;state.course=state.library.courses[0]?.id||'calculus'; state.settings=result.settings; state.usage=result.usage || {}; state.version=result.version; state.guide=result.guide;await window.Assistant?.initialize(); window.Terminal?.init(); render(); window.NotebookGuide?.initialize(window.Terminal ? {...result.guide,seen:true} : result.guide); }).catch(e=>{ $('#app').textContent='启动失败：'+e.message; });
