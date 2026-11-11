function parseModelJSON(raw) {
  if(typeof raw!=='string')throw invalid();
  const source=raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  try{return JSON.parse(source);}catch{}
  // Only extract an already complete object; never invent missing brackets or content.
  const start=source.indexOf('{');let depth=0,quoted=false,escape=false;
  for(let i=start;i>=0&&i<source.length;i++){
    const ch=source[i];if(quoted){if(escape)escape=false;else if(ch==='\\')escape=true;else if(ch==='"')quoted=false;continue;}
    if(ch==='"')quoted=true;else if(ch==='{')depth++;else if(ch==='}'&&--depth===0){try{return JSON.parse(source.slice(start,i+1));}catch{break;}}
  }
  throw invalid();
}
function invalid(){const e=Error('AI 返回的 JSON 格式不完整，本单元未保存。已完成内容保留，可以继续重试。');e.code='INVALID_JSON';return e;}
function completeObject(raw){
  const start=raw.indexOf('{');if(start<0)return false;const stack=[];let quoted=false,escape=false;
  for(let i=start;i<raw.length;i++){const c=raw[i];if(quoted){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quoted=false;continue;}if(c==='"')quoted=true;else if(c==='{'||c==='[')stack.push(c);else if(c==='}'||c===']'){if(stack.pop()!==(c==='}'?'{':'['))return false;if(!stack.length)return true;}}
  return false;
}
module.exports={parseModelJSON,completeObject};
