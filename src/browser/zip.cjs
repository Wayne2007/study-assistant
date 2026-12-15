'use strict';
const {unzipSync,zipSync} = require('fflate');
const {fs} = require('./storage.cjs');
module.exports = class Zip {
  entries = new Map();
  constructor(file) {
    if (!file) return;
    const names = new Set();
    let size = 0;
    const limit = /\.docx$/i.test(file) ? 24 : 600;
    const parts = unzipSync(fs.readFileSync(file), {filter:entry=>{
      size += entry.originalSize;
      if (size > limit*1024**2 || names.size > 50000) throw Error('解压内容过大，请拆分文件。');
      if (names.has(entry.name) || ['__proto__','constructor','prototype'].includes(entry.name))
        throw Error('压缩文件含无效或重复条目。');
      names.add(entry.name);
      return true;
    }});
    for (const [name,value] of Object.entries(parts)) this.addFile(name,Buffer.from(value.buffer,value.byteOffset,value.byteLength));
  }
  addFile(entryName,data) { this.entries.set(entryName,{entryName,header:{size:data.length},getData:()=>data}); }
  getEntries(){ return [...this.entries.values()]; }
  getEntry(name){ return this.entries.get(name); }
  readAsText(name){ return this.getEntry(name)?.getData().toString('utf8') || ''; }
  writeZip(file){
    const payload = Object.fromEntries(this.getEntries().map(e=>[e.entryName,e.getData()]));
    fs.writeFileSync(file,zipSync(payload,{level:3}));
  }
};
