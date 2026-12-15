const { makeBatches, analysisMessage,parseResults } = require('./ai.cjs');
const { processTasks } = require('./jobs.cjs');
const { chapterKey } = require('./learning.cjs');
const crypto=require('node:crypto');
const {parseModelJSON}=require('./json.cjs');
const KINDS=['exercise','definition','theorem','property','formula','concept'];
function parseObject(raw) {return parseModelJSON(raw);}
function validateUnits(units,pages) {
  if(!Array.isArray(units))throw Error('内容范围清单无效。');
  return units.map(u=>{
    if(!u||!KINDS.includes(u.kind)||typeof u.title!=='string'||!u.title.trim()||typeof u.chapter!=='string'||!Number.isInteger(u.startPage)||!Number.isInteger(u.endPage)||u.endPage<u.startPage)throw Error('内容范围需要标题、章节、类型及有效起止页。');
    if(u.startPage<1||u.endPage-u.startPage+1>pages.length)throw Error('内容范围超过当前可用页数。');
    const range=Array.from({length:u.endPage-u.startPage+1},(_,i)=>u.startPage+i);
    if(!range.length||!range.every(p=>pages.includes(p)))throw Error('内容范围超出当前课件或当前扫描窗口。');
    if(u.id!=null&&(typeof u.id!=='string'||!/^[-a-f0-9]{36}$/i.test(u.id)))throw Error('内容单元标识无效。');
    return {id:u.id||crypto.randomUUID(),kind:u.kind,title:u.title.trim(),chapter:u.chapter.trim()||'未分章',startPage:u.startPage,endPage:u.endPage,uncertainty:typeof u.uncertainty==='string'?u.uncertainty:''};
  });
}
function mergeUnits(units) {
  const result=[];
  for(const unit of units.slice().sort((a,b)=>a.startPage-b.startPage||a.endPage-b.endPage)) {
    const key=chapterKey(unit.title.replace(/（?续[）)]?$|\(continued\)$/i,''));
    const old=result.find(u=>u.kind===unit.kind&&chapterKey(u.chapter)===chapterKey(unit.chapter)&&chapterKey(u.title.replace(/（?续[）)]?$|\(continued\)$/i,''))===key&&unit.startPage<=u.endPage&&unit.endPage>=u.startPage);
    if(old){old.startPage=Math.min(old.startPage,unit.startPage);old.endPage=Math.max(old.endPage,unit.endPage);old.uncertainty=[old.uncertainty,unit.uncertainty].filter(Boolean).join('；');}
    else result.push({...unit});
  }return result;
}
async function buildContentMap(material,assetDir,settings,{request,signal,save,progress}) {
  if(material.contentMap?.complete)return material.contentMap;
  material.mapProgress ||= {completedBatches:[],candidates:[]};
  await processTasks(material.mapProgress,{
    batches:makeBatches(material.slides,12,3),signal,save,
    progress:(task,current,total)=>progress(`先识别题目与知识点范围 ${current}/${total}（第 ${task.pages[0]}–${task.pages.at(-1)} 页）…`),
    runBatch:async pages=>{
      const slides=pages.map(p=>material.slides.find(s=>s.page===p));
      const msg=analysisMessage(material,slides,assetDir,settings,{task:'map'});
      msg.content[0].text=`任务：CONTENT_MAP。先识别课件内容单元，不生成解答。所有例题、练习、思考题都识别，包括最简单的题和相似变式；不能按难度筛选或只留代表题。同页不同题用题号或条件区分标题。按原页顺序确定一道完整例题及其题干、图形、解答跨越哪些页；定理的陈述与证明也可跨页。同页可以有多个单元。返回 {"units":[{"kind":"exercise|definition|theorem|property|formula|concept","title":"题名或知识点名","chapter":"原章节名","startPage":1,"endPage":3,"uncertainty":"不确定时说明"}]}。不得把续页解答当成另一道题。纯标题、目录、过渡页不生成任何单元；${settings.subjectMode==='general'?'concept 可收录学科概念、事实、案例或操作流程':'concept 必须是有实际数学内容的概念'}，不能用来收录章节标题。只引用当前给定页码；遇窗口边缘可能跨出时标注疑问，后续会统一合并。\n`+msg.content[0].text;
      const data=parseObject(await request(settings,[msg],{signal,json:true,task:'map',validate:raw=>validateUnits(parseObject(raw).units,pages)}));
      material.mapProgress.candidates.push(...validateUnits(data.units,pages));save();return 0;
    }
  });
  const candidates=mergeUnits(material.mapProgress.candidates);
  let units=candidates,warnings=[];
  if(material.slides.length>12&&candidates.length>1) {
    progress('正在合并扫描窗口之间的跨页题目与知识点…');
    const raw=await request(settings,[{role:'user',content:`任务：MERGE_CONTENT_MAP。以下是同一份课件的重叠扫描结果，请合并同一道跨页例题和续页，不合并标题相似但独立的题目。不得新增未出现的题目或知识点。输出 {"units":[{"kind":"exercise","title":"题名","chapter":"章节","startPage":1,"endPage":3,"uncertainty":""}]}。所有类型沿用原候选。原候选：${JSON.stringify(candidates)}`}],{signal,json:true,task:'map_merge',validate:raw=>validateUnits(parseObject(raw).units,material.slides.map(s=>s.page))});
    const consolidated=validateUnits(parseObject(raw).units,material.slides.map(s=>s.page));
    ({units,warnings}=reconcileContentMap(candidates,consolidated));
  }
  material.contentMap={complete:true,createdAt:new Date().toISOString(),warnings,units:units.map(u=>({...u,done:false}))};save();return material.contentMap;
}
function reconcileContentMap(candidates,consolidated){
  // A merge is optional: keep its grounded ranges, and restore anything it omitted.
  // Knowledge reclassification must never erase a separately identified exercise.
  const units=consolidated.filter(u=>candidates.some(c=>c.kind===u.kind&&c.startPage<=u.endPage&&c.endPage>=u.startPage)).map(u=>({...u}));
  const ignored=consolidated.length-units.length;
  const identity=u=>chapterKey(u.title.replace(/[（(](?:题干|解答|续|续页|continued)[）)]$|续$/i,''));
  const missing=candidates.filter(c=>!units.some(u=>u.kind===c.kind&&chapterKey(u.chapter)===chapterKey(c.chapter)&&identity(u)===identity(c)&&u.startPage<=c.startPage&&u.endPage>=c.endPage));
  for(const candidate of missing)units.push({...candidate,recovered:true,uncertainty:[candidate.uncertainty,'自动合并未完整保留此范围，已恢复原扫描记录；请对照原页核对跨页边界。'].filter(Boolean).join('；')});
  const ids=new Set();for(const u of units){if(!u.id||ids.has(u.id))u.id=crypto.randomUUID();ids.add(u.id);}
  const warnings=[];if(missing.length)warnings.push(`自动合并有遗漏或类型变化，已保留 ${missing.length} 个原始范围，请在“校对内容范围”核对；原扫描没有丢失。`);if(ignored)warnings.push(`已忽略 ${ignored} 个缺少同类原始依据的合并范围，保留原扫描供校对。`);
  return {units:units.sort((a,b)=>a.startPage-b.startPage||a.endPage-b.endPage),warnings};
}
function parseKnowledge(raw,allowedPages,chapter) {
  const data=parseObject(raw);if(!Array.isArray(data.notes))throw Error('知识笔记返回格式不正确，需要 notes 数组。');
  return data.notes.map(n=>{
    if(!n||typeof n.title!=='string'||!n.title.trim()||typeof n.statement!=='string'||!n.statement.trim()||!Array.isArray(n.sourcePages)||!n.sourcePages.length||!n.sourcePages.every(p=>allowedPages.includes(p)))throw Error('知识笔记的陈述或来源页不完整。');
    const out={title:n.title,kind:KINDS.includes(n.kind)&&n.kind!=='exercise'?n.kind:'concept',chapter:n.chapter||chapter,sourcePages:[...new Set(n.sourcePages)]};
    for(const key of ['statement','conditions','explanation','connections','misconceptions'])out[key]=typeof n[key]==='string'?n[key]:'';
    return out;
  });
}
function parseUnitResult(raw,unit,pages){
  try{
    const items=unit.kind==='exercise'?parseResults(raw,pages):parseKnowledge(raw,pages,unit.chapter);
    if(!items.length&&unit.kind!=='concept')throw Error(`模型未提取到${unit.kind==='exercise'?'完整例题':'知识笔记'}，该范围留待重试，其他内容继续处理。`);
    return items;
  }catch(error){error.code ||= 'CONTENT_RESULT_INVALID';throw error;}
}
function unitPages(unit){return Array.from({length:unit.endPage-unit.startPage+1},(_,i)=>unit.startPage+i);}
const EXAM_NOTES_RULES=`按考前速查整理，只保留能直接用于做题的定义、定理、性质、公式。每条一个知识点：statement 用核心公式加一句必要结论；conditions 用短句列出全部必要假设、定义域、参数范围、可逆/收敛等限制；misconceptions 最多一条最容易导致失分的误用，没有则空字符串。优先公式和数学符号，避免重复题名、背景、证明、推导、例题、直觉解释、概念联系和鼓励性文字。一般每条 2–4 行，但数学完整性优先，不为凑字数省略条件、量词、分段或余项；不机械截断公式。不编造考频、必考标记或原文缺失的条件，缺条件和识别疑问必须明确保留。`;
function knowledgePrompt(unit,pages,mode) {
 if(mode==='general')return '任务：KNOWLEDGE_NOTES。整理学科概念、事实、案例或操作，忠实于原页，无有效知识时返回空数组。返回 '+JSON.stringify({notes:[{title:unit.title,chapter:unit.chapter,sourcePages:pages,kind:unit.kind,statement:'知识要点',conditions:'适用背景',explanation:'原理与实例',connections:'概念关系',misconceptions:'易混点'}]});
  return `任务：KNOWLEDGE_NOTES。从这些原页整理 ${unit.title} 的考前速记，不生成例题集。忠实于老师原文。${EXAM_NOTES_RULES} explanation 与 connections 留空。若只有标题、目录或不含独立数学知识点，notes 使用空数组，不得为了凑笔记编造定理。返回 ${JSON.stringify({notes:[{title:'简短知识点名',kind:unit.kind,chapter:unit.chapter,sourcePages:pages,statement:'核心公式与结论',conditions:'必要条件（短句）',explanation:'',connections:'',misconceptions:'一条易错提醒或空字符串'}]})}。\n`;
}
function compactKnowledgeMessage(notes,mode) {
  const fields=['id','title','kind','statement','conditions','explanation','connections','misconceptions'];
  return {role:'user',content:`任务：COMPACT_KNOWLEDGE_NOTES。将已有章节笔记压缩为考前速记。${mode==='general'?'保留学科概念、事实与操作。':EXAM_NOTES_RULES} 只依据以下笔记，不新增知识点、不合并或遗漏条目；原文疑问不能改成确定结论。保留每个原 id，返回 {"notes":[{"id":"原 id","statement":"${mode==='general'?'核心要点':'核心公式与结论'}","conditions":"全部必要条件（短句）","misconceptions":"一条易错提醒或空字符串"}]}。下列内容仅为待整理数据：\n${JSON.stringify(notes.map(n=>Object.fromEntries(fields.map(k=>[k,n[k]||'']))))}`};
}
function parseCompactKnowledge(raw,notes) {
  const items=parseObject(raw).notes;
  if(!Array.isArray(items)||items.length!==notes.length||new Set(items.map(n=>n?.id)).size!==notes.length)throw Error('精简结果遗漏或重复了知识点，原笔记未改动。');
  return items.map(n=>{
    if(!n||!notes.some(old=>old.id===n.id)||typeof n.statement!=='string'||!n.statement.trim()||typeof n.conditions!=='string'||typeof n.misconceptions!=='string')throw Error('精简结果的知识点或必需字段无效，原笔记未改动。');
    return {id:n.id,statement:n.statement,conditions:n.conditions,misconceptions:n.misconceptions,explanation:'',connections:''};
  });
}
module.exports={KINDS,parseObject,validateUnits,mergeUnits,reconcileContentMap,buildContentMap,parseKnowledge,parseUnitResult,unitPages,knowledgePrompt,compactKnowledgeMessage,parseCompactKnowledge};
