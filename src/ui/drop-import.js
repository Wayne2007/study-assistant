(() => {
  'use strict';
  let zone = null,
    courseNode = null,
    statusNode = null,
    dragDepth = 0,
    active = false,
    importing = false;
  const arrow =
    '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 9v30m0 0L21 28m11 11 11-11M10 45v10h44V45"/></svg>';

  function runtimeDrop() {
    const api = window.notebook;
    if (!!api && Object.prototype.hasOwnProperty.call(api, 'importDropped') && typeof api.importDropped === 'function')
      return (courseId, files) => api.importDropped(courseId, files);
    if (!window.studyBrowser && api && typeof window.createDropImporter === 'function')
      return window.createDropImporter((channel, args) => api[channel](...args));
    return null;
  }
  function hasRuntimeDrop() {
    return !!runtimeDrop();
  }
  function isFileDrag(event) {
    const types = event.dataTransfer?.types;
    if (!types) return false;
    try {
      return Array.from(types).includes('Files');
    } catch {
      return false;
    }
  }
  function dialogOpen() {
    return !!document.querySelector('dialog[open]');
  }
  function currentCourseName() {
    const id = state.course;
    return state.library?.courses?.find((c) => c.id === id)?.name || '当前课程';
  }
  function blockedReason() {
    if (!hasRuntimeDrop()) return '当前客户端暂不支持拖拽导入，请使用“导入课件”按钮选择文件。';
    if (importing) return '正在导入上一批资料，请稍候。';
    if (state.busy) return '已有任务正在处理，请等待完成或取消后再拖入资料。';
    if (dialogOpen()) return '请先关闭当前弹窗，再拖入资料。';
    if (!state.course || !state.library?.courses?.some((c) => c.id === state.course)) return '请先选择课程。';
    return '';
  }
  function ensureZone() {
    if (zone) return;
    zone = document.createElement('div');
    zone.id = 'drop-zone';
    zone.hidden = true;
    zone.setAttribute('aria-hidden', 'true');
    zone.innerHTML = `<div class="drop-card" role="status" aria-live="polite">
      <div class="drop-kicker"><span>LOCAL ARCHIVE / 本机导入</span><span>DROP TO IMPORT</span></div>
      <div class="drop-mark">${arrow}</div>
      <h2 class="drop-title"><small>释放后直接导入当前课程</small><span class="drop-course"></span></h2>
      <div class="drop-rule" aria-hidden="true"></div>
      <p class="drop-copy">无需再弹出文件选择框，资料只在本机读取与保存。</p>
      <p class="drop-formats">${window.studyBrowser ? '' : '<span>PPT</span>'}<span>PPTX</span><span>PPTM</span><span>PDF</span><i>/</i><span>TXT</span><span>MD</span><span>DOCX</span></p>
      <p class="drop-privacy">支持混合拖入 · 其他格式会提示 · 不会自动调用 AI</p>
      <p class="drop-state" hidden></p>
    </div>`;
    document.body.append(zone);
    courseNode = zone.querySelector('.drop-course');
    statusNode = zone.querySelector('.drop-state');
  }
  function show(reason) {
    ensureZone();
    const name = currentCourseName();
    if (courseNode.textContent !== name) courseNode.textContent = name;
    statusNode.textContent = reason || '';
    statusNode.hidden = !reason;
    zone.dataset.state = reason ? 'blocked' : 'ready';
    if (!active) {
      active = true;
      zone.hidden = false;
      zone.setAttribute('aria-hidden', 'false');
    }
  }
  function hide() {
    dragDepth = 0;
    if (!active || !zone) return;
    active = false;
    zone.hidden = true;
    zone.setAttribute('aria-hidden', 'true');
    zone.removeAttribute('data-state');
    statusNode.textContent = '';
    statusNode.hidden = true;
  }
  function onDragEnter(event) {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    dragDepth++;
    if (dialogOpen()) {
      hide();
      return;
    }
    show(blockedReason());
  }
  function onDragOver(event) {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    const reason = blockedReason();
    if (event.dataTransfer) event.dataTransfer.dropEffect = reason ? 'none' : 'copy';
    if (dialogOpen()) {
      hide();
      return;
    }
    show(reason);
  }
  function onDragLeave(event) {
    if (!active) return;
    if (!event.relatedTarget) {
      hide();
      return;
    }
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) hide();
  }
  function onDragEnd() {
    hide();
  }
  function onDrop(event) {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const files = Array.from(event.dataTransfer?.files || []);
    const reason = blockedReason();
    hide();
    if (reason) {
      toast(reason, true);
      return;
    }
    if (!files.length) {
      toast('没有可导入的文件。', true);
      return;
    }
    importFiles(files);
  }
  async function importFiles(files) {
    if (importing) {
      toast('正在导入上一批资料，请稍候。', true);
      return;
    }
    const reason = blockedReason();
    if (reason) {
      toast(reason, true);
      return;
    }
    const target = state.course,
      name = currentCourseName(),
      drop = runtimeDrop();
    if (!drop) {
      toast('当前客户端暂不支持拖拽导入，请使用“导入课件”按钮选择文件。', true);
      return;
    }
    importing = true;
    try {
      await window.flushPendingNotes?.();
      await runTask(async () => {
        const result = await drop(target, files);
        if (result?.library) state.library = result.library;
        const imported = Number(result?.imported) || 0,
          failures = Array.isArray(result?.failures) ? result.failures : [];
        if (imported && window.Terminal && ['home','recent','shelf'].includes(state.page) && state.course === target) state.page = 'materials';
        if (failures.length) {
          toast((imported ? `已导入 ${imported} 份资料到「${name}」。\n` : '') + failures.join('\n'), true);
        } else if (imported) {
          toast(`已导入 ${imported} 份资料到「${name}」`);
        } else {
          toast('没有可导入的资料。', true);
        }
      });
    } catch (error) {
      toast(error.message, true);
    } finally {
      importing = false;
    }
  }
  for (const [type, handler] of [
    ['dragenter', onDragEnter],
    ['dragover', onDragOver],
    ['dragleave', onDragLeave],
    ['drop', onDrop],
    ['dragend', onDragEnd],
  ]) window.addEventListener(type, handler, true);
  window.addEventListener('blur', hide);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hide();
  });
})();
