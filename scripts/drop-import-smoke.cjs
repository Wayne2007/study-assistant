'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const AdmZip = require('adm-zip');
const { chromium } = require('playwright');
const { createServer } = require('./serve-static.cjs');
const { fixture } = require('../tests/helpers.cjs');
const dir = path.resolve('.test-artifacts', 'drop-' + Date.now());
fs.mkdirSync(dir, { recursive: true });

function docx(file, text) {
  const zip = new AdmZip();
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  zip.addFile(
    'word/document.xml',
    Buffer.from(
      '<?xml version="1.0" encoding="UTF-8"?>' +
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
        '<w:body><w:p><w:r><w:t>' +
        esc(text) +
        '</w:t></w:r></w:p></w:body></w:document>'
    )
  );
  fs.mkdirSync(path.dirname(file), { recursive: true });
  zip.writeZip(file);
  return file;
}
const fromFile = (file, mimeType) => ({
  name: path.basename(file),
  mimeType,
  base64: fs.readFileSync(file).toString('base64'),
});
const fromText = (name, text, mimeType) => ({
  name,
  mimeType,
  base64: Buffer.from(text).toString('base64'),
});

(async () => {
  const site = createServer();
  await new Promise(resolve => site.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + site.address().port;
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 940 }, serviceWorkers: 'block' });
  const invoke = (name, ...args) => page.evaluate(([name, args]) => window.notebook[name](...args), [name, args]);
  const errors = [],
    choosers = [],
    external = [];
  page.on('pageerror', error => {
    errors.push(error.message);
    console.error(error.message);
  });
  page.on('dialog', d => d.accept());
  page.on('filechooser', () => choosers.push(true));
  page.on('request', request => {
    const url = request.url();
    if (!url.startsWith(base) && !/^(?:data|blob|about):/.test(url)) external.push(url);
  });
  page.setDefaultTimeout(12000);
  async function open() {
    await page.goto(base + '/');
    await page.waitForSelector('.gear');
    await page.evaluate(() => document.querySelector('#skip-opening')?.click());
    await page.waitForSelector('#opening', { state: 'hidden' }).catch(() => {});
    await page.waitForSelector('.selection');
  }
  async function waitLibrary(predicate, message = '等待资料库更新超时') {
    const started = Date.now();
    for (;;) {
      const library = await invoke('library');
      if (predicate(library)) return library;
      if (Date.now() - started > 15000) throw Error(message);
      await page.waitForTimeout(100);
    }
  }
  const idle = () => page.waitForFunction(() => !state.busy);
  const drag = (files, action) =>
    page.evaluate(
      ({ files, action }) => {
        const makeDT = () => {
          const dt = new DataTransfer();
          for (const f of files) {
            const binary = atob(f.base64),
              bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            dt.items.add(new File([bytes], f.name, { type: f.mimeType || '' }));
          }
          return dt;
        };
        const target = document.querySelector('#main') || document.querySelector('#app') || document.body;
        const fire = (type, dt) => {
          const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt });
          target.dispatchEvent(event);
          return event.defaultPrevented;
        };
        const zoneInfo = () => {
          const zone = document.querySelector('#drop-zone');
          if (!zone) return { exists: false, visible: false, text: '', state: '' };
          const style = getComputedStyle(zone);
          return {
            exists: true,
            visible: !zone.hidden && style.display !== 'none' && style.visibility !== 'hidden',
            text: zone.innerText || zone.textContent || '',
            state: zone.dataset.state || '',
          };
        };
        if (action === 'zone') return { zone: zoneInfo() };
        if (action === 'nonfile') {
          const dt = new DataTransfer();
          dt.setData('text/plain', 'exercise-id');
          const event = new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt });
          target.dispatchEvent(event);
          return { prevented: event.defaultPrevented, zone: zoneInfo() };
        }
        if (action === 'enterOnly') {
          const dt = makeDT();
          return { prevented: fire('dragenter', dt), zone: zoneInfo() };
        }
        if (action === 'enter') {
          const dt = makeDT();
          return { prevented: fire('dragover', dt), zone: zoneInfo() };
        }
        if (action === 'leave') {
          const event = new DragEvent('dragleave', { bubbles: true, cancelable: true, dataTransfer: new DataTransfer(), relatedTarget: null });
          target.dispatchEvent(event);
          return { zone: zoneInfo() };
        }
        if (action === 'drop') {
          const dt = makeDT();
          fire('dragenter', dt);
          fire('dragover', dt);
          return { prevented: fire('drop', dt), zone: zoneInfo() };
        }
        throw Error('unknown drag action');
      },
      { files, action }
    );

  try {
    await open();
    await page.getByRole('heading', { name: '高等数学' }).waitFor();
    const pptx = fixture(path.join(dir, '极限.pptx'));
    const docxFile = docx(path.join(dir, '线性代数.docx'), '线性代数：矩阵的秩与线性方程组。');
    const payloads = {
      pptx: fromFile(pptx, 'application/vnd.openxmlformats-officedocument.presentationml.presentation'),
      txt: fromText('补充.txt', '夹逼定理：当上下界的极限相同，中间的函数有相同极限。', 'text/plain'),
      md: fromText('复习.md', '# 复习\n极限与连续', 'text/markdown'),
      docx: fromFile(docxFile, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
      ppt: fromText('旧版课件.ppt', 'legacy', 'application/vnd.ms-powerpoint'),
      exe: fromText('安装程序.exe', 'nope', 'application/octet-stream'),
      workspace: fromText('课程资料.txt', '线性代数课程笔记：向量空间与线性映射。', 'text/plain'),
    };

    // Internal app drags (text/plain only) are not intercepted.
    let result = await drag([], 'nonfile');
    assert.equal(result.prevented, false);
    assert.equal(result.zone.visible, false);

    // The soft drop zone names the current course and follows drag enter/leave.
    result = await drag([payloads.pptx], 'enterOnly');
    assert.equal(result.prevented, true);
    assert.equal(result.zone.visible, true);
    assert.equal(result.zone.state, 'ready');
    assert.match(result.zone.text, /高等数学/);
    assert.match(result.zone.text, /PPTX/);
    assert.match(result.zone.text, /不会自动调用 AI/);
    await page.screenshot({ path: path.join(dir, 'drop-zone.png') });
    result = await drag([], 'leave');
    assert.equal(result.zone.visible, false);

    result = await drag([payloads.pptx], 'enterOnly');
    assert.equal(result.zone.visible, true);
    await page.keyboard.press('Escape');
    result = await drag([], 'zone');
    assert.equal(result.zone.visible, false);

    // Mixed drop on the home page: presentations and documents go straight into the current course.
    const before = await invoke('library');
    const chooserCount = choosers.length;
    result = await drag([payloads.pptx, payloads.txt, payloads.md, payloads.docx, payloads.ppt, payloads.exe], 'drop');
    assert.equal(result.prevented, true);
    assert.equal(result.zone.visible, false);
    const after = await waitLibrary(
      library =>
        library.materials.length === before.materials.length + 1 &&
        library.assistant.documents.length === before.assistant.documents.length + 3
    );
    assert.equal(after.materials[0].name, '极限.pptx');
    assert.equal(after.materials[0].courseId, 'calculus');
    const documentNames = after.assistant.documents.map(d => d.name);
    for (const name of ['补充.txt', '复习.md', '线性代数.docx']) assert(documentNames.includes(name), name);
    assert(after.assistant.documents.every(d => d.courseId === 'calculus'));
    assert.equal(choosers.length, chooserCount);
    await idle();
    await page.waitForFunction(() => /已导入 4 份资料/.test(document.querySelector('#toast')?.textContent || ''));
    const mixedToast = await page.textContent('#toast');
    await page.waitForURL('**/#materials');
    assert.equal(await page.locator('.material-row').count(),4);
    const more = page.locator('.material-more summary');
    await page.setViewportSize({width:390,height:844});
    await more.click();
    const panel = await page.locator('.material-more-panel').boundingBox();
    const name = await page.locator('[data-action="material-source"]').first().boundingBox();
    assert.ok(panel && name && panel.y >= name.y + name.height - 1);
    await more.click();
    await page.setViewportSize({width:1440,height:900});
    assert.match(mixedToast, /旧版课件\.ppt/);
    assert.match(mixedToast, /旧版 PPT 另存为 PPTX 或 PDF/);
    assert.match(mixedToast, /安装程序\.exe/);
    assert.match(mixedToast, /仅支持 PPTX、PPTM、PDF 与 TXT、MD、DOCX/);

    // Switch to the other preinstalled course, then drop in its workspace.
    const linear = (await invoke('library')).courses.find(c => c.name === '线性代数');
    assert.ok(linear);
    await open();
    await page.selectOption('#course-select', { label: '线性代数' });
    await page.getByRole('heading', { name: '线性代数' }).waitFor();
    await page.click('.mast [data-page="materials"]');
    await page.waitForURL('**/#materials');
    await page.waitForSelector('.context .import-menu summary');
    result = await drag([payloads.txt], 'enterOnly');
    assert.equal(result.zone.visible, true);
    assert.match(result.zone.text, /线性代数/);
    await page.keyboard.press('Escape');
    const beforeWorkspace = await invoke('library');
    result = await drag([payloads.workspace], 'drop');
    assert.equal(result.prevented, true);
    const afterWorkspace = await waitLibrary(library =>
      library.assistant.documents.some(d => d.name === '课程资料.txt' && d.courseId === linear.id)
    );
    assert(afterWorkspace.assistant.documents.some(d => d.name === '课程资料.txt' && d.courseId === linear.id));
    assert.equal(afterWorkspace.materials.length, beforeWorkspace.materials.length);
    await idle();

    // Only unsupported files: explain instead of importing.
    await page.evaluate(() => {
      const t = document.querySelector('#toast');
      t.textContent = '';
      t.className = '';
    });
    const beforeUnsupported = await invoke('library');
    result = await drag([payloads.ppt], 'drop');
    assert.equal(result.prevented, true);
    await page.waitForFunction(() => /旧版课件\.ppt/.test(document.querySelector('#toast')?.textContent || ''));
    assert.match(await page.textContent('#toast'), /旧版 PPT 另存为 PPTX 或 PDF/);
    await idle();
    const afterUnsupported = await waitLibrary(() => true);
    assert.equal(afterUnsupported.materials.length, beforeUnsupported.materials.length);
    assert.equal(afterUnsupported.assistant.documents.length, beforeUnsupported.assistant.documents.length);

    // An open modal dialog suppresses the drop zone and the import.
    await page.click('.dock [data-action="open-guide"]');
    await page.waitForSelector('#guide-dialog[open]');
    await page.evaluate(() => {
      const t = document.querySelector('#toast');
      t.textContent = '';
      t.className = '';
    });
    const beforeDialog = await invoke('library');
    result = await drag([payloads.pptx], 'enterOnly');
    assert.equal(result.zone.visible, false);
    result = await drag([payloads.pptx], 'drop');
    assert.equal(result.prevented, true);
    await page.waitForFunction(() => /请先关闭当前弹窗/.test(document.querySelector('#toast')?.textContent || ''));
    const afterDialog = await waitLibrary(() => true);
    assert.equal(afterDialog.materials.length, beforeDialog.materials.length);
    await page.click('#guide-dialog [data-action="guide-close"]');
    await page.waitForSelector('#guide-dialog', { state: 'hidden' });

    // Busy task: show the blocked state and ignore the release.
    await page.evaluate(() => {
      state.busy = true;
      render();
    });
    result = await drag([payloads.pptx], 'enter');
    assert.equal(result.zone.visible, true);
    assert.equal(result.zone.state, 'blocked');
    assert.match(result.zone.text, /已有任务正在处理/);
    await page.evaluate(() => {
      const t = document.querySelector('#toast');
      t.textContent = '';
      t.className = '';
    });
    const beforeBusy = await invoke('library');
    result = await drag([payloads.pptx], 'drop');
    assert.equal(result.prevented, true);
    assert.equal(result.zone.visible, false);
    await page.waitForFunction(() => /已有任务正在处理/.test(document.querySelector('#toast')?.textContent || ''));
    const afterBusy = await waitLibrary(() => true);
    assert.equal(afterBusy.materials.length, beforeBusy.materials.length);
    await page.evaluate(() => {
      state.busy = false;
      render();
    });

    assert.equal(choosers.length, chooserCount);
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    console.log('Drop import OK', dir);
  } catch (error) {
    console.error((await page.locator('body').innerText().catch(() => '')).slice(-500));
    await page.screenshot({ path: path.join(dir, 'failure.png') }).catch(() => {});
    throw error;
  } finally {
    await browser.close();
    site.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
