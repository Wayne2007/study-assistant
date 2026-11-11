const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {completeObject}=require('./json.cjs');
const LIGHT_TASKS=new Set(['map','map_merge','knowledge','verification_plan','connection','json_repair']);
async function validatedRequest(settings,messages,options,request) {
  const text=await request(settings,messages,options);
  try{options.validate?.(text);return text;}catch(error){
    if(error.code!=='INVALID_JSON'||options.signal?.aborted||!completeObject(text))throw error;
    options.onRepair?.();
    const fixed=await request(settings,[{role:'user',content:`任务：JSON_FORMAT_REPAIR。只修复下列回答的 JSON 语法和转义，去除外围说明。不得新编题干、条件、步骤或结论；如果原内容截断而无法恢复，返回 {"repairFailed":true}。只输出 JSON。原回答：\n${text}`}],{...options,task:'json_repair',deep:false,json:true});
    options.validate(fixed);return fixed;
  }
}
function reasoningOptions(settings,{task='general',deep=false}={}) {
  if(settings.thinkingMode==='provider'&&!deep)return {};
  let adapter=settings.reasoningAdapter||'auto';
  if(adapter==='auto') {
    const host=new URL(settings.baseUrl).hostname;
    adapter=host==='api.deepseek.com'?'deepseek':host==='open.bigmodel.cn'&&/^glm-(?:4\.[5-9]|[5-9])/i.test(settings.model)?'glm':'none';
  }
  if(adapter==='none')return {};
  const intense=deep||settings.thinkingMode==='quality';
  if(!deep&&LIGHT_TASKS.has(task))return {thinking:{type:'disabled'}};
  return {thinking:{type:'enabled'},...(adapter==='deepseek'?{reasoning_effort:intense?'high':'low'}:{})};
}
class ResponseCache {
  constructor(root){this.root=path.join(root,'ai-cache-v1');}
  key(settings,body){return crypto.createHash('sha256').update(JSON.stringify({endpoint:settings.baseUrl,auth:crypto.createHash('sha256').update(settings.apiKey||'').digest('hex'),body})).digest('hex');}
  async run({key,signal,validate,enabled=true,onHit=()=>{}},request) {
    if(signal?.aborted)throw Error('处理已取消。');
    if(!enabled)return request();
    const file=path.join(this.root,key+'.json');
    let cached;
    try {
      const item=JSON.parse(fs.readFileSync(file,'utf8'));
      if(item.at>Date.now()-30*86400000&&typeof item.text==='string') {
        validate?.(item.text);
        cached=item.text;
      }
    }catch{/* Invalid or unreadable cache entries never prevent a fresh request. */}
    if(signal?.aborted)throw Error('处理已取消。');
    if(cached!==undefined){onHit();return cached;}
    const result=await request();validate?.(result);
    if(signal?.aborted)throw Error('处理已取消。');
    // The cache is optional: disk failure must not discard an otherwise valid AI result.
    try {
      if(Buffer.byteLength(result,'utf8')<=16*1024*1024){fs.mkdirSync(this.root,{recursive:true});const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify({at:Date.now(),text:result}),'utf8');fs.renameSync(tmp,file);}
      const entries=fs.readdirSync(this.root).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).map(n=>({name:n,time:fs.statSync(path.join(this.root,n)).mtimeMs})).sort((a,b)=>b.time-a.time);
      for(const entry of entries.slice(200))fs.unlinkSync(path.join(this.root,entry.name));
    }catch{}
    return result;
  }
}
module.exports={reasoningOptions,ResponseCache,validatedRequest};
