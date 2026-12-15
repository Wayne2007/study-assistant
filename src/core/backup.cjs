'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto'),
  AdmZip = require('adm-zip');
const { ensure } = require('./assistant.cjs');
function validateLibrary(raw) {
  if (
    !raw ||
    raw.schema !== 1 ||
    !['courses', 'materials', 'chapters', 'exercises'].every((k) => Array.isArray(raw[k]))
  )
    throw Error('题库结构无效。');
  for (const key of ['courses', 'materials', 'chapters', 'exercises']) {
    const ids = new Set();
    for (const item of raw[key]) {
      if (!item || typeof item.id !== 'string' || !/^[A-Za-z0-9_-]{1,150}$/.test(item.id) || ids.has(item.id))
        throw Error('资料存在无效或重复标识。');
      ids.add(item.id);
    }
  }
  const courses = new Set(raw.courses.map((c) => c.id));
  const label = node => typeof node?.title === 'string' && node.title.length <= 160;
  const branch = (node, limit) => label(node) && Array.isArray(node.children) &&
    node.children.length > 0 && node.children.length <= limit;
  for (const c of raw.courses) {
    if (typeof c.name !== 'string' || !c.name.trim()) throw Error('课程名称无效。');
    if (c.coverMap && (!branch(c.coverMap,24) || c.coverMap.children.some(group =>
      !branch(group,12) || group.children.some(leaf => !label(leaf) || leaf.children))))
      throw Error('封底导图格式无效。');
  }
  for (const list of ['materials', 'chapters', 'exercises'])
    for (const x of raw[list]) if (!courses.has(x.courseId)) throw Error('资料引用不存在的课程。');
  for (const m of raw.materials) {
    if (
      typeof m.sourceFile !== 'string' ||
      m.sourceFile !== path.basename(m.sourceFile) ||
      m.sourceFile.includes('\\') ||
      !Array.isArray(m.slides)
    )
      throw Error('课件路径或页面清单无效。');
    for (const s of m.slides)
      for (const n of [s.preview, ...(s.images || [])].filter(Boolean))
        if (typeof n !== 'string' || n !== path.basename(n) || n.includes('\\'))
          throw Error('课件图片路径无效。');
  }
  return raw;
}
function requireFiles(raw, names) {
  for (const m of [...raw.materials, ...(raw.trash || []).flatMap((t) => t.bundle?.materials || [])]) {
    const paths = [
      m.sourceFile,
      ...(m.originalFile ? [m.originalFile] : []),
      ...m.slides.flatMap((s) => [s.preview, ...(s.images || [])].filter(Boolean)),
    ];
    if (paths.some((file) => !file || !names.has('materials/' + m.id + '/' + file)))
      throw Error('备份校验失败，课件原件或图片缺失。');
  }
  for (const table of ['notes', 'documents'])
    for (const item of raw.assistant?.[table] || [])
      if (!raw.courses.some((c) => c.id === item.courseId)) throw Error('笔记或文档缺少所属课程。');
}
function makeBackup(store, destination) {
  const zip = new AdmZip();
  zip.addFile('library.json', Buffer.from(JSON.stringify(store.data), 'utf8'));
  const dir = path.join(store.root, 'materials');
  if (fs.existsSync(dir)) {
    const walk = (p, prefix) => {
      for (const d of fs.readdirSync(p, { withFileTypes: true })) {
        if (d.isSymbolicLink()) throw Error('资料目录包含链接，未导出。');
        const file = path.join(p, d.name),
          name = prefix + '/' + d.name;
        if (d.isDirectory()) walk(file, name);
        else zip.addFile(name, fs.readFileSync(file));
      }
    };
    walk(dir, 'materials');
  }
  const hashes = {};
  for (const entry of zip.getEntries())
    hashes[entry.entryName] = crypto.createHash('sha256').update(entry.getData()).digest('hex');
  requireFiles(store.data, new Set(Object.keys(hashes)));
  zip.addFile(
    'manifest.json',
    Buffer.from(JSON.stringify({ format: 'study-assistant-backup', version: 1, hashes }), 'utf8')
  );
  zip.writeZip(destination);
  return destination;
}
function inspectBackup(file) {
  const zip = new AdmZip(file),
    entries = zip.getEntries();
  if (entries.length > 50000) throw Error('备份文件条目过多。');
  let size = 0;
  const names = new Set(),
    folded = new Set();
  for (const e of entries) {
    const n = e.entryName;
    if (
      folded.has(n.toLowerCase()) ||
      n.includes('\\') ||
      n.startsWith('/') ||
      n.split('/').some((p) => p === '..' || p.includes(':')) ||
      (!['manifest.json', 'library.json'].includes(n) &&
        !/^materials\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(n))
    )
      throw Error('备份包含不允许的路径或重复条目。');
    names.add(n);
    folded.add(n.toLowerCase());
    size += e.header.size;
    if (size > 2 * 1024 ** 3) throw Error('备份展开后超过2GB，请拆分资料。');
  }
  const manifest = JSON.parse(zip.readAsText('manifest.json'));
  if (manifest.format !== 'study-assistant-backup' || manifest.version !== 1)
    throw Error('不是学习助手完整备份。');
  for (const e of entries)
    if (
      e.entryName !== 'manifest.json' &&
      manifest.hashes?.[e.entryName] !== crypto.createHash('sha256').update(e.getData()).digest('hex')
    )
      throw Error('备份校验失败。');
  if (
    !names.has('library.json') ||
    Object.keys(manifest.hashes || {}).some((n) => !names.has(n) || n === 'manifest.json')
  )
    throw Error('备份校验失败，清单文件缺失。');
  const raw = validateLibrary(JSON.parse(zip.readAsText('library.json')));
  const a = ensure({ data: raw });
  if (
    !raw.courses.length ||
    !Array.isArray(a.planner?.profile?.attachments) ||
    !Array.isArray(a.planner.chat) ||
    a.notes.some((n) => !Array.isArray(n.revisions) || typeof n.content !== 'string') ||
    a.documents.some((d) => typeof d.text !== 'string')
  )
    throw Error('备份中的课程、笔记或规划数据不完整。');
  requireFiles(raw, names);
  return { zip, raw };
}
function prepareRestore(root, file) {
  const { zip, raw } = inspectBackup(file);
  const tag = Date.now() + '-' + crypto.randomUUID(),
    stage = path.join(root, 'restore-' + tag);
  fs.mkdirSync(stage);
  for (const e of zip.getEntries()) {
    if (e.entryName === 'manifest.json') continue;
    const dest = path.join(stage, ...e.entryName.split('/'));
    if (!dest.startsWith(stage + path.sep)) throw Error('恢复路径无效。');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, e.getData());
  }
  return { tag, stage, raw };
}
function restoreBackup(store, file, prepared = prepareRestore(store.root, file)) {
  const { tag, stage, raw } = prepared;
  const old = store.data,
    materials = path.join(store.root, 'materials'),
    before = path.join(store.root, 'materials-before-' + tag);
  let moved = false,
    installed = false;
  fs.mkdirSync(path.join(store.root, 'backups'), { recursive: true });
  if (process.platform === 'browser') fs.writeFileSync(path.join(store.root,'backups','before-restore-'+tag+'.json'), JSON.stringify(old));
  else fs.copyFileSync(store.file, path.join(store.root, 'backups', 'before-restore-' + tag + '.sqlite'));
  try {
    if (fs.existsSync(materials)) {
      fs.renameSync(materials, before);
      moved = true;
    }
    if (fs.existsSync(path.join(stage, 'materials'))) {
      fs.renameSync(path.join(stage, 'materials'), materials);
      installed = true;
    }
    store.data = raw;
    store.save();
    return true;
  } catch (e) {
    store.data = old;
    if (installed) fs.renameSync(materials, path.join(stage, 'failed-materials'));
    if (moved) fs.renameSync(before, materials);
    throw e;
  }
}
module.exports = { prepareRestore, validateLibrary, makeBackup, inspectBackup, restoreBackup };
