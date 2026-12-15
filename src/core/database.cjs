'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const schema = 1;
const base = ['courses', 'materials', 'chapters', 'exercises', 'knowledge', 'similarGroups', 'trash'];
const extra = ['documents', 'notes', 'videoAnswers', 'videoThreads'];
function rows(data) {
  const { assistant, ...root } = data;
  const shell = { ...root },
    groups = [];
  for (const k of base)
    if (Array.isArray(root[k])) {
      groups.push([k, root[k]]);
      shell[k] = [];
    }
  if (assistant) {
    shell.assistant = { ...assistant };
    for (const k of extra) {
      if (!Array.isArray(assistant[k])) continue;
      groups.push(['assistant.' + k, assistant[k]]);
      shell.assistant[k] = [];
    }
    if (assistant.planner) {
      shell.assistant.planner = {};
      for (const [key, value] of Object.entries(assistant.planner))
        if (value !== undefined) groups.push(['planner.' + key, [value]]);
    }
  }
  const records = new Map();
  function add(kind, id, index, course, item) {
    const key = JSON.stringify([kind, id]);
    if (records.has(key)) throw Error('资料标识重复，未覆盖原数据。');
    records.set(key, { kind, index, course, json: JSON.stringify(item) });
  }
  add('root', 'root', 0, null, shell);
  for (const [kind, items] of groups)
    items.forEach((item, i) => add(kind, item?.id ?? item?.key ?? i, i, item?.courseId ?? null, item));
  return records;
}
function unpack(records) {
  const data = JSON.parse(records.get('["root","root"]').json);
  for (const { kind, json } of records.values()) {
    if (kind === 'root') continue;
    const [parent, k] = kind.split('.');
    if (parent === 'planner') data.assistant.planner[k] = JSON.parse(json);
    else (k ? data.assistant[k] : data[kind]).push(JSON.parse(json));
  }
  return data;
}
function load(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    if (db.prepare('PRAGMA user_version').get().user_version !== schema) throw Error('数据库版本不兼容');
    if (db.prepare('PRAGMA quick_check').get().quick_check !== 'ok') throw Error('数据库完整性检查失败');
    const saved = new Map();
    for (const { key, kind, pos, course, json } of db
      .prepare('SELECT * FROM records ORDER BY kind,pos')
      .all())
      saved.set(key, { kind, index: pos, course, json });
    return { data: unpack(saved), saved };
  } finally {
    db.close();
  }
}
function persist(file, data, previous = new Map(), record) {
  const next = record ? new Map(previous) : rows(data);
  if (record) next.set(record.key, record.value);
  const delta = [...next].filter(
    ([key, r]) => r.json !== previous.get(key)?.json || r.index !== previous.get(key)?.index
  );
  const removed = [...previous.keys()].filter((k) => !next.has(k));
  if (!delta.length && !removed.length) return previous;
  const db = new DatabaseSync(file);
  try {
    db.exec('PRAGMA busy_timeout=3000; BEGIN IMMEDIATE');
    if (!previous.size)
      db.exec(
        'CREATE TABLE records(key TEXT PRIMARY KEY, kind TEXT NOT NULL,pos INTEGER NOT NULL,course TEXT,json TEXT NOT NULL);CREATE INDEX course_items ON records(course,kind); PRAGMA user_version=1'
      );
    const drop = db.prepare('DELETE FROM records WHERE key=?');
    const upsert = db.prepare('INSERT OR REPLACE INTO records VALUES (?,?,?,?,?)');
    for (const key of removed) drop.run(key);
    for (const [key, r] of delta) upsert.run(key, r.kind, r.index, r.course, r.json);
    db.exec('COMMIT');
    return next;
  } finally {
    db.close();
  }
}
function initialize(store, emptyLibrary, version) {
  const file = (store.file = path.join(store.root, 'library.sqlite'));
  try {
    if (fs.existsSync(file)) {
      const result = load(file);
      store.data = result.data;
      store.saved = result.saved;
      if (store.data.version !== version) checkpoint(store.root, file, version);
    } else {
      const legacy = path.join(store.root, 'library.json');
      if (fs.existsSync(legacy)) {
        store.data = JSON.parse(fs.readFileSync(legacy, 'utf8'));
        checkpoint(store.root, legacy, version);
      } else store.data = emptyLibrary();
    }
    const data = store.data;
    if (data.schema !== 1 || !base.slice(0, 4).every((k) => Array.isArray(data[k])))
      throw Error('资料库结构无效');
    require('./learning.cjs').initializeLearning(data);
    if (data.assistant) require('./assistant.cjs').ensure(store);
    data.version = version;
    if (!store.saved) {
      const stage = file + '.' + require('crypto').randomUUID() + '.tmp';
      persist(stage, data);
      const result = load(stage);
      require('node:assert/strict').deepEqual(result.data, JSON.parse(JSON.stringify(data)));
      fs.renameSync(stage, file);
      store.saved = result.saved;
    } else store.save();
  } catch (e) {
    throw Error('资料库无法读取或迁移，没有覆盖原数据。请检查备份。' + e.message.slice(0, 90));
  }
}
function checkpoint(root, file, version) {
  const dir = path.join(root, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(
    file,
    path.join(dir, 'before-' + version + '-' + Date.now() + path.extname(file)),
    fs.constants.COPYFILE_EXCL
  );
}
module.exports = { initialize, persist, load, unpack };
