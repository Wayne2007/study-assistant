'use strict';
window.PageMarks = {
  attach(root, m, slide) {
    if (!root || !slide || !m) return;
    const E = escapeHtml,
      text = slide.text || '',
      page = slide.page;
    const marks = (m.annotations || []).filter(
      (x) => x.page === page && text.slice(x.start, x.end) === x.quote
    );
    const points = [...new Set([0, text.length, ...marks.flatMap((x) => [x.start, x.end])])].sort(
      (a, b) => a - b
    );
    const marked = points
      .slice(1)
      .map((end, i) => {
        const start = points[i],
          active = marks.filter((x) => x.start <= start && x.end >= end),
          s = E(text.slice(start, end));
        return active.length ? `<mark title="${E(active.map((x) => x.text).join(' / '))}">${s}</mark>` : s;
      })
      .join('');
    const box = document.createElement('div');
    box.className = 'source-columns';
    const images = root.querySelector('.source-images');
    if (images?.children.length) box.append(images);
    else box.classList.add('text-only');
    root.querySelector('.source-extracted')?.remove();
    root.append(box);
    const panel = document.createElement('section');
    panel.className = 'mark-panel';
    panel.innerHTML = `<h3>第 ${page} 页 · 文字与批注</h3>
 <div class="page-copy" tabindex="0">${marked || '本页没有文字层。可在笔记页粘贴截图识字。'}</div>
 ${slide.notes ? `<p class="quiet">教师备注 · ${E(slide.notes)}</p>` : ''}
 ${
   text.trim()
     ? `<small class="picked">在上方选中文字</small><textarea placeholder="批注（可留空）" aria-label="批注" maxlength="2000"></textarea>
 <div><button class="button small" data-mark="save">划线并保存</button> <button class="button small" data-mark="ask">引用提问</button></div>`
     : ''
 }
 ${marks.map((x) => `<article><button class="button small" data-mark="remove" data-id="${E(x.id)}">移除</button><q>${E(x.quote)}</q><p>${E(x.text)}</p></article>`).join('')}`;
    box.append(panel);
    const copy = panel.querySelector('.page-copy'),
      status = panel.querySelector('.picked');
    let selected;
    function capture() {
      const s = window.getSelection();
      if (!status || s.rangeCount !== 1 || s.isCollapsed) return;
      const range = s.getRangeAt(0);
      if (!copy.contains(range.commonAncestorContainer)) return;
      const before = range.cloneRange();
      before.selectNodeContents(copy);
      before.setEnd(range.startContainer, range.startOffset);
      const start = before.toString().length,
        quote = range.toString();
      selected = quote.trim() && quote.length <= 4000 ? { quote, start, end: start + quote.length } : null;
      status.textContent = selected
        ? '已选 ' + quote.length + ' 字 · ' + quote.slice(0, 36)
        : '请选取 1 至 4000 字。';
    }
    copy.onmouseup = capture;
    copy.onkeyup = capture;
    panel.onclick = async (e) => {
      const b = e.target.closest('[data-mark]');
      if (!b) return;
      try {
        const op = b.dataset.mark;
        if (op !== 'remove' && !selected) {
          status.textContent = '请先选取本页文字。';
          return;
        }
        if (op === 'ask') {
          await window.flushPendingNotes();
          $('#source-dialog')?.close();
          CourseRoom.quote(m.courseId, m.id, page, selected.quote);
          return;
        }
        if (op === 'remove' && !confirm('移除这条划线和批注？')) return;
        await api['course-edit'](m.courseId, op === 'remove' ? 'unmark' : 'mark', {
          id: m.id,
          page,
          markId: b.dataset.id,
          text: panel.querySelector('textarea')?.value || '',
          ...selected,
        });
        await refreshLibrary();
        if (box.isConnected) {
          root.append(box.querySelector('.source-images') || document.createElement('span'));
          box.remove();
          PageMarks.attach(
            root,
            state.library.materials.find((x) => x.id === m.id),
            slide
          );
        }
      } catch (err) {
        if (status) status.textContent = err.message;
        else toast(err.message, true);
      }
    };
  },
};
