const { Worker } = require('node:worker_threads');
const path = require('node:path');
const TYPES=['limit','definite_integral','derivative','identity','determinant','inverse','matrix_product'];
function validateChecks(checks) {
  if(!Array.isArray(checks)||!checks.length||checks.length>20)throw new Error('请提供 1～20 个计算复核项目。');
  return checks.map(c=>{
    if(!TYPES.includes(c.type))throw new Error('暂不支持该计算类型。');
    const out={type:c.type};
    for(const key of ['expression','expected','variable','point','lower','upper','right','label','assumptions'])if(key in c){if(typeof c[key]!=='string'||c[key].length>10000)throw new Error('计算配置需使用文本表达式。');out[key]=c[key];}
    if(!out.expression?.trim()||!out.expected?.trim())throw new Error('请填写计算式与预期结果。');
    if(['limit','definite_integral','derivative'].includes(c.type)&&!/^[a-zA-Z]$/.test(out.variable||''))throw new Error('计算变量需为一个英文字母。');
    for(const k of c.type==='limit'?['point']:c.type==='definite_integral'?['lower','upper']:c.type==='matrix_product'?['right']:[])if(!out[k]?.trim())throw new Error('计算参数不完整。');
    return out;
  });
}
function runChecks(checks,{timeout=12000}={}) {
  const safe=validateChecks(checks);
  return new Promise(resolve=>{
    const worker=new Worker(path.join(__dirname,'math-worker.cjs'),{workerData:safe,resourceLimits:{maxOldGenerationSizeMb:192,stackSizeMb:8}});
    let finished=false;
    const finish=result=>{if(finished)return;finished=true;clearTimeout(timer);worker.terminate();resolve(result);};
    const timer=setTimeout(()=>finish({status:'unverified',checks:[],message:'本地计算超时，没有将本题标记为复核通过。',at:new Date().toISOString()}),timeout);
    worker.on('message',finish);worker.on('error',()=>finish({status:'unverified',checks:[],message:'本地计算未完成，未确认结果。',at:new Date().toISOString()}));
    worker.on('exit',code=>{if(code!==0&&!finished)finish({status:'unverified',checks:[],message:'计算进程退出，未确认结果。',at:new Date().toISOString()});});
  });
}
module.exports={TYPES,validateChecks,runChecks};
