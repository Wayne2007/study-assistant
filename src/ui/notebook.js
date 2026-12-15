'use strict';
window.NotebookView = function ({ notes, n, dirty, btn }) {
  const D = StudyDesk,
    E = escapeHtml,
    sources = D.sources();
  const toolbar = `<div class="assistant-actions-line">${btn('新建笔记', 'note-new', '', true)}${window.Terminal?'':btn('导入文字 / Word', 'document-import')}${D.button('image', '截图识字')}<input hidden type="file" accept="image/png,image/jpeg,image/webp" id="desk-image">${window.Terminal?'':btn('查看课件知识点', 'nav-knowledge')}</div>`;
  const generate = window.Terminal && !sources.length ? '' : `<details class="assistant-card" ${n ? '' : 'open'}><summary>从资料整理</summary>
 <label class="assistant-field"><span>按提取到的文字分段处理</span><select id="note-source">${sources.map((s) => `<option value="${E(s.id)}">${E(s.name)}</option>`).join('') || '<option value="">请先导入资料</option>'}</select></label>
 <div class="actions">${btn('简明速记', 'note-generate', 'data-style="brief"')}${btn('详细笔记', 'note-generate', 'data-style="detailed"')}</div></details>`;
  const left = `<section class="notebook-list">
 ${generate}
 <div class="assistant-section-head"><h2>笔记 · ${notes.length}</h2></div>
 ${notes.map((x) => `<button type="button" class="desk-result" data-assistant="note-open" data-id="${E(x.id)}" aria-pressed="${n?.id === x.id}"><span><strong>${E(x.title)}</strong><small>${E(x.source?.title || '个人笔记')} · v${x.version}</small></span></button>`).join('') || '<small>还没有课程笔记</small>'}
 <details class="desk-manage"><summary>资料与课程管理</summary><h3>${E(course().name)}</h3>${D.edit('course', state.course)}
 ${sources.map((x) => `<div>${D.row({ ...x, title: x.name })}${x.kind === 'document' ? D.edit(x.kind, x.id) : ''}</div>`).join('')}</details></section>`;
  const src = n?.source;
  const source =
    src?.kind === 'collection'
      ? CourseRoom.references(src)
      : src
        ? `<div class="assistant-source">来源 · ${E(src.title)}<br>${src.kind === 'video' ? `${Math.floor(src.position / 60)}:${String(Math.floor(src.position % 60)).padStart(2, '0')} ${btn('浏览器中回看 ↗', 'note-source')}` : `${E(src.coverage)} ${D.button('open', '查看原文', `data-kind="${E(src.kind)}" data-id="${E(src.id)}" data-page="${Number(src.page || 1)}"`)}`}</div>`
        : '';
  const editor = n
    ? `<article class="assistant-card notebook-paper">
 <input class="assistant-note-title" id="note-title" aria-label="笔记标题" maxlength="200" value="${E(n.title)}">
 <textarea class="assistant-editor" id="note-content" aria-label="笔记正文" placeholder="写下你的想法，或粘贴截图识别文字…" ${state.busy ? 'readonly' : ''}>${E(n.content)}</textarea>
 <div class="assistant-status" id="note-status">${dirty ? '尚未保存' : '已保存到本机'} · 自动保存 · Markdown 与 LaTeX</div>
 <div class="actions">${btn('保存', 'note-save', '', true)}${btn('预览排版', 'note-preview')}<span id="note-files">${n.id ? btn('导出 Markdown', 'note-export') + D.remove('note', n.id) : ''}</span></div>
 <div id="note-preview"></div>${source}${src?.kind === 'video' ? CourseRoom.references(src) : ''}<div id="related-items" data-id="${E(n.id)}"></div>
 ${
   n.revisions?.length
     ? `<details><summary>历史版本（${n.revisions.length}）</summary>${n.revisions
         .map(
           (r, i) =>
             `<p>版本 ${r.version} · ${new Date(r.at).toLocaleString('zh-CN')} ${btn('恢复', 'note-restore', `data-index="${i}"`)}</p>`
         )
         .reverse()
         .join('')}</details>`
     : ''
 }</article>`
    : `<div class="assistant-empty notebook-empty"><h2>从一份笔记开始</h2><p>选择左侧笔记继续编辑，或按 Ctrl + V 粘贴截图识别文字。</p></div>`;
  return (
    heading('COURSE NOTES', '课程笔记', '记录想法，整理资料，随时回到原文。') +
    toolbar +
    `<div class="notebook-grid">${left}<section>${editor}</section></div>`
  );
};
