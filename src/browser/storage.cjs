'use strict';
// One logical library and its binary attachments. Only modified files are
// written back. /pick and /out are temporary and never reach IndexedDB.
const files = new Map(), changed = new Set();
const databaseName = 'study-assistant-local';
let database, key, data, openingSnapshot, revision = 0, pending = Promise.resolve(), dirty = false;
const isSettings = name => /^\/local\/(video-)?settings\.json$/.test(name);
const asBuffer = value => Buffer.isBuffer(value) ? value : Buffer.from(value);
const request = op => new Promise((resolve, reject) => {
  op.onsuccess = () => resolve(op.result);
  op.onerror = () => reject(op.error);
});
async function open() {
  if (!isSecureContext || !crypto.subtle) throw Error('请通过 HTTPS 或 localhost 打开，以便在本机安全保存密钥。');
  const opening = indexedDB.open(databaseName, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore('records');
  database = await request(opening);
  database.onversionchange = () => database.close();
  const records = database.transaction('records').objectStore('records');
  const [names, values] = await Promise.all([request(records.getAllKeys()), request(records.getAll())]);
  const saved = new Map(names.map((name, i) => [name, values[i]]));
  revision = saved.get('revision') || 0;
  data = saved.get('library');
  openingSnapshot = data && JSON.stringify(data);
  key = saved.get('key') || await crypto.subtle.generateKey({name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
  for (let [name, bytes] of saved) {
    if (!name.startsWith('/local/')) continue;
    if (isSettings(name)) bytes = await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.iv}, key, bytes.ciphertext);
    files.set(name, asBuffer(bytes));
  }
}
async function commit() {
  if (!dirty && !changed.size) return;
  const writes = new Map([...changed].map(name => [name, files.get(name)]));
  changed.clear();
  const library = dirty ? structuredClone(data) : null;
  dirty = false;
  try {
    for (const [name, bytes] of writes) {
      if (bytes && isSettings(name)) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);
        writes.set(name,{iv,ciphertext});
      }
    }
    await new Promise((resolve,reject) => {
      const tx = database.transaction('records','readwrite'), records = tx.objectStore('records');
      tx.oncomplete = () => { revision++; resolve(); };
      tx.onabort = () => reject(tx.error || Error('其他标签页已修改资料。请先复制未保存的内容，再刷新本页。'));
      const version = records.get('revision');
      version.onsuccess = () => {
        if ((version.result || 0) !== revision) return tx.abort();
        records.put(revision+1,'revision');
        if (!revision) records.put(key,'key');
        if (library) records.put(library,'library');
        for (const [name,value] of writes) {
          if (value === undefined) records.delete(name);
          else records.put(value,name);
        }
      };
    });
  } catch (err) {
    dirty = true;
    for (const name of writes.keys()) changed.add(name);
    if (err.name === 'QuotaExceededError') throw Error('浏览器本机空间不足，未保存。请先导出备份并释放空间。');
    throw err;
  }
}
function flush() {
  pending = pending.catch(() => {}).then(commit);
  return pending;
}
const touch = name => { if (name.startsWith('/local/')) changed.add(name); };
const children = path => [...files.keys()].filter(name => name === path || name.startsWith(path + '/'));
function readFileSync(path, encoding) {
  const bytes = files.get(path);
  if (!bytes) throw Error('找不到本机文件。');
  return encoding ? bytes.toString(encoding) : bytes;
}
function writeFileSync(path, value) {
  files.set(path,asBuffer(value));
  touch(path);
}
function unlinkSync(path) { files.delete(path); touch(path); }
function rmSync(path) { children(path).forEach(unlinkSync); }
function renameSync(source,target) {
  for (const name of children(source)) {
    writeFileSync(target + name.slice(source.length),files.get(name));
    unlinkSync(name);
  }
}
function readdirSync(path, options) {
  const names = new Set(children(path).map(name => name.slice(path.length+1).split('/')[0]));
  return [...names].map(name => options?.withFileTypes ? {
    name, isSymbolicLink:() => false, isDirectory:() => !files.has(path+'/'+name)
  } : name);
}
const fs = {
  readFileSync, writeFileSync, renameSync, rmSync, unlinkSync, readdirSync,
  existsSync:path => files.has(path) || !!children(path).length,
  statSync:path => ({size:readFileSync(path).length, isFile:()=>true,mtimeMs:0}),
  mkdirSync(){}, copyFileSync:(from,to) => writeFileSync(to,readFileSync(from))
};
function initialize(store, emptyLibrary, version) {
  data ||= emptyLibrary();
  if (data.schema !== 1) throw Error('资料库格式不受支持，已保留原数据。');
  require('../core/learning.cjs').initializeLearning(data);
  data.version = version;
  store.data = data;
  store.saved = new Map();
}
function persist(_,value) {
  // Opening an unchanged library in another tab must not advance its revision.
  if (!openingSnapshot || openingSnapshot !== JSON.stringify(value)) dirty = true;
  openingSnapshot = null;
  data = value;
  return new Map();
}
async function reset() {
  await pending.catch(()=>{});
  database.close();
  const op = indexedDB.deleteDatabase(databaseName);
  op.onblocked = () => alert('请关闭其他学习助手标签页后继续。');
  await request(op);
  for (const name of ['study-recent-v1','study-continuous','study-solutions']) localStorage.removeItem(name);
  location.reload();
}
module.exports = {open, flush, reset, fs, files, initialize, persist, load:()=>({data})};
