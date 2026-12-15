'use strict';
const { Worker, parentPort, workerData } = require('node:worker_threads'),
  fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
function documents({ courseId, filePaths }) {
  const imported = [];
  for (const file of filePaths) {
    if (fs.statSync(file).size > 12 * 1024 ** 2) throw Error('单份文字资料限12MB。');
    let content;
    if (/\.docx$/i.test(file)) {
      const Zip = require('adm-zip'),
        { DOMParser } = require('@xmldom/xmldom'),
        zip = new Zip(file);
      if (zip.getEntries().reduce((n, e) => n + e.header.size, 0) > 24 * 1024 ** 2)
        throw Error('DOCX 解压内容过大。');
      content = zip
        .getEntries()
        .filter((e) => /^word\/(document|header\d+|footer\d+)\.xml$/.test(e.entryName))
        .map((e) => {
          const doc = new DOMParser().parseFromString(e.getData().toString('utf8'), 'application/xml');
          return [...doc.getElementsByTagName('w:p')]
            .map((p) => [...p.getElementsByTagName('w:t')].map((x) => x.textContent).join(''))
            .join('\n');
        })
        .join('\n');
    } else content = fs.readFileSync(file, 'utf8');
    if (!content.trim()) throw Error('资料中没有可读取文字。');
    const d = {
      id: crypto.randomUUID(),
      courseId,
      name: path.basename(file),
      text: content,
      at: new Date().toISOString(),
    };
    imported.push(d);
  }
  return imported;
}
function run(type, input) {
  if (process.platform === 'browser') {
    if (type === 'documents') return documents(input);
    if (type === 'ppt') return require('./ppt.cjs').extractPpt(input.file, input.dir);
    if (type === 'inspect') {
      const info = require('./import-ppt.cjs').inspectPresentation(input.file);
      if (info.extension === '.ppt') throw Error('请将旧版 PPT 另存为 PPTX 或 PDF 后导入。');
      return info;
    }
    if (type === 'backup') {
      const B = require('./backup.cjs');
      B.makeBackup({root:input.root, data:require('./database.cjs').load().data},input.file);
      B.inspectBackup(input.file);
      return true;
    }
    if (type === 'stage') return require('./backup.cjs').prepareRestore(input.root, input.file);
    throw Error('未知文件任务。');
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData: { type, input } });
    worker.once('message', (r) => (r.error ? reject(Error(r.error)) : resolve(r.result)));
    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (code) reject(Error('文件任务已中断。'));
    });
  });
}
if (parentPort && workerData?.type) {
  const { type, input } = workerData;
  try {
    const B = require('./backup.cjs');
    let result;
    if (type === 'documents') result = documents(input);
    else if (type === 'backup') {
      const { data } = require('./database.cjs').load(path.join(input.root, 'library.sqlite'));
      const tmp = input.file + '.' + crypto.randomUUID() + '.tmp';
      B.makeBackup({ root: input.root, data }, tmp);
      B.inspectBackup(tmp);
      fs.renameSync(tmp, input.file);
      result = true;
    } else if (type === 'stage') result = B.prepareRestore(input.root, input.file);
    else if (type === 'ppt') result = require('./ppt.cjs').extractPpt(input.file, input.dir);
    else if (type === 'inspect') result = require('./import-ppt.cjs').inspectPresentation(input.file);
    else throw Error('未知文件任务。');
    parentPort.postMessage({ result });
  } catch (e) {
    parentPort.postMessage({ error: e.message });
  }
}
module.exports = { run, documents };
