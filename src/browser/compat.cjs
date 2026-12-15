const {sha256}=require('@noble/hashes/sha2.js');
module.exports = {
  randomUUID:()=>globalThis.crypto.randomUUID(),
  createHash(algorithm) {
    if (algorithm !== 'sha256') throw Error('不支持的摘要算法。');
    const hash=sha256.create();
    return {update(value){ hash.update(typeof value==='string'?Buffer.from(value):value); return this; },
      digest(encoding){ return Buffer.from(hash.digest()).toString(encoding); }};
  },
  setTimeout(ms){ return new Promise(resolve=>setTimeout(resolve,ms)); },
  Worker:class {
    constructor(file,{workerData}){
      if (!file.endsWith('/math-worker.cjs')) throw Error('不支持的后台任务。');
      this.worker = new Worker('./math.js');
      this.worker.postMessage(workerData);
    }
    on(name,callback){ this.worker.addEventListener(name,event=>callback(event.data)); }
    terminate(){this.worker.terminate();}
  }
};
