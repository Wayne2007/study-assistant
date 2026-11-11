const crypto = require('node:crypto');
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const StudyFormat = require('../ui/study-format.js');
const CONTENT_FIELDS = ['title','problem','hint','approach','steps','answer','pitfalls','method','tags','difficulty','difficultyLevel','difficultyEstimated','selectionReason','uncertainty','sourcePages','verificationChecks'];
function text(value, label, { empty = true } = {}) {
  if (typeof value !== 'string' || value.length > 500000 || (!empty && !value.trim())) throw new Error(`${label}需填写有效文本。`);
  return value;
}
function snapshotExercise(e) { return Object.fromEntries([...CONTENT_FIELDS,'verificationResult','verification','contentVersion'].filter(k=>k in e).map(k=>[k,structuredClone(e[k])])); }
function initializeLearning(data) {
  data.knowledge ||= []; data.similarGroups ||= []; data.chapterOperations ||= [];
  for (const e of data.exercises) { e.contentVersion ||= 1; e.revisions ||= []; e.attempts ||= []; Object.assign(e,StudyFormat.normalize(e)); }
  for (const c of data.chapters) c.contentVersion ||= 1;
}
function validateExercisePatch(data, e, patch) {
  const next = {};
  for (const key of ['notes','mastery','included','chapterId','selfAnswer',...CONTENT_FIELDS]) {
    if (!(key in patch)) continue;
    const value = patch[key];
    if (key === 'mastery') { if (!['new','review','mastered'].includes(value)) throw new Error('掌握状态无效。'); }
    else if (key === 'included') { if (typeof value !== 'boolean') throw new Error('收录状态无效。'); }
    else if (key === 'chapterId') { if (!data.chapters.some(c=>c.id===value && c.courseId===e.courseId && !c.archived)) throw new Error('目标章节不存在或不属于当前课程。'); }
    else if (key === 'difficulty') { if (!['简单','中等','偏难'].includes(value)) throw new Error('难度无效。'); }
    else if (key === 'difficultyLevel') { if (!Number.isInteger(value)||value<1||value>10) throw new Error('难度等级须为 1–10 的整数。'); }
    else if (key === 'difficultyEstimated') { if(typeof value!=='boolean')throw Error('难度参考标记无效。'); }
    else if (key === 'steps') {
      if (!Array.isArray(value) || !value.length || !value.every(s=>s && ['title','content','reason'].every(k=>typeof s[k]==='string'))) throw new Error('解答步骤需包含标题、推导与依据。');
      next[key] = value.map(s=>({title:text(s.title,'步骤标题'),content:text(s.content,'步骤推导'),reason:text(s.reason,'步骤依据')})); continue;
    } else if (['tags','pitfalls'].includes(key)) { if (!Array.isArray(value) || !value.every(s=>typeof s==='string' && s.length<10000)) throw new Error(`${key}格式无效。`); }
    else if (key === 'sourcePages') {
      const material=data.materials.find(m=>m.id===e.materialId);
      if (!Array.isArray(value) || !value.every(p=>Number.isInteger(p)&&p>0&&material?.slides.some(s=>s.page===p))) throw new Error('来源页超出原课件范围。');
    } else if (key === 'verificationChecks') { if (!Array.isArray(value) || value.length>20 || !value.every(c=>c&&typeof c==='object')) throw new Error('计算复核配置无效。'); }
    else text(value,key,{empty:!['title','problem'].includes(key)});
    next[key]=structuredClone(value);
  }
  if ('difficultyLevel' in next) Object.assign(next,StudyFormat.normalize({...next,difficultyEstimated:next.difficultyEstimated??false}));
  else if ('difficulty' in next) Object.assign(next,StudyFormat.normalize({difficulty:next.difficulty}));
  return next;
}
function updateExercise(store, eid, patch, action = 'edit') {
  const e=store.data.exercises.find(e=>e.id===eid); if(!e) throw new Error('题目不存在。');
  if(patch.expectedVersion!=null&&patch.expectedVersion!==(e.contentVersion||1))throw new Error('题目在编辑期间发生了变化，请重新打开编辑页，避免覆盖新内容。');
  const next=validateExercisePatch(store.data,e,patch);
  const changed=CONTENT_FIELDS.some(k=>k in next && JSON.stringify(next[k])!==JSON.stringify(e[k]));
  if(changed) {
    e.revisions ||= []; e.revisions.push({id:uid(),at:now(),action,snapshot:snapshotExercise(e)});
    e.contentVersion=(e.contentVersion||1)+1;
    if(e.verificationResult) e.verificationResult={...e.verificationResult,status:'stale'};
    e.verification='内容已修改，需重新复核';
  }
  Object.assign(e,next); e.updatedAt=now();
  if('mastery' in next) e.forceReview=next.mastery==='review';
  store.save(); return structuredClone(e);
}
function restoreExercise(store,eid,revisionId) {
  const e=store.data.exercises.find(e=>e.id===eid), revision=e?.revisions?.find(r=>r.id===revisionId);
  if(!revision) throw new Error('修订版本不存在。');
  return updateExercise(store,eid,Object.fromEntries(CONTENT_FIELDS.filter(k=>k in revision.snapshot).map(k=>[k,revision.snapshot[k]])),'restore');
}
function feedback(store,eid,rating) {
  if(!['easy','fit','hard'].includes(rating)) throw new Error('请选择太简单、合适或太难。');
  const e=store.data.exercises.find(e=>e.id===eid); if(!e) throw new Error('题目不存在。');
  e.feedbackHistory ||= []; e.feedbackHistory.push({at:now(),rating}); e.difficultyFeedback=rating;
  store.save(); return structuredClone(e);
}
function feedbackContext(data,courseId) {
  const labels={easy:'太简单',fit:'合适',hard:'太难'};
  const samples=data.exercises.filter(e=>e.courseId===courseId&&e.difficultyFeedback).slice(-12).map(e=>({title:e.title,problem:e.problem.slice(0,1600),tags:e.tags,rating:labels[e.difficultyFeedback],previousDifficulty:e.difficulty}));
  return samples.length ? `用户的基础反馈（只校准 1–10 难度评分与讲解深度，不改变题目事实和收录范围）：${JSON.stringify(samples)}。所有题目都收录；太简单的同类题可降低评分；太难的题提高评分并补充先修知识。` : '尚无个人难度反馈，以大学课程通常基础评定 1–10 级难度，所有题目都收录。';
}
function reviewAttempt(store,eid,input,date=new Date()) {
  const e=store.data.exercises.find(e=>e.id===eid); if(!e) throw new Error('题目不存在。');
  if(input.attemptId&&e.attempts?.some(a=>a.attemptId===input.attemptId))return structuredClone(e);
  if(!['independent','hinted','failed'].includes(input.result)) throw new Error('请选择本次做题结果。');
  const answer=text(input.answer||'','作答'),errorReason=text(input.errorReason||'','错误原因');
  if(input.result==='independent' && (input.hintOpened||input.solutionOpened)) throw new Error('本次已查看提示或解答，请选择“提示后做出”或重新开始独立尝试。');
  const streak=input.result==='independent'?(e.review?.streak||0)+1:0;
  const days=[1,3,7,14,30,60];
  const delay=input.result==='failed'?10*60*1000:input.result==='hinted'?86400000:days[Math.min(streak-1,days.length-1)]*86400000;
  const attempt={id:uid(),attemptId:typeof input.attemptId==='string'?input.attemptId.slice(0,100):uid(),at:date.toISOString(),result:input.result,answer,errorReason,hintOpened:!!input.hintOpened,solutionOpened:!!input.solutionOpened,nextDue:new Date(date.getTime()+delay).toISOString()};
  e.attempts ||= []; e.attempts.push(attempt); e.selfAnswer=answer; e.review={streak,nextDue:attempt.nextDue,lastResult:input.result};
  e.forceReview=false; e.mastery=streak>=3?'mastered':'new'; store.save(); return structuredClone(e);
}
function isDue(e,date=new Date()) { return e.forceReview || (e.review?.nextDue ? Date.parse(e.review.nextDue)<=date.getTime() : e.mastery==='review'); }
function numberChinese(s) {
  const d={'零':0,'〇':0,'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
  if(/^\d+$/.test(s)) return Number(s); let result=0,unit=0;
  for(const c of s) { if(c==='十'){result+=(unit||1)*10;unit=0;}else if(c==='百'){result+=(unit||1)*100;unit=0;}else if(c in d)unit=d[c];else return s; }
  return result+unit;
}
function chapterKey(name) { return name.normalize('NFKC').trim().replace(/第([零〇一二两三四五六七八九十百\d]+)章/g,(_,n)=>`第${numberChinese(n)}章`).replace(/[\s·•:：、.．—-]/g,'').toLowerCase(); }
function findOrCreateChapter(store,courseId,name,{demo=false}={}) {
  const key=chapterKey(name||'未分章');
  const candidates=store.data.chapters.filter(c=>c.courseId===courseId&&!c.archived&&!!c.demo===demo);
  let c=candidates.find(c=>chapterKey(c.name)===key)||candidates.find(c=>c.aliases?.some(a=>chapterKey(a)===key));
  if(!c){c={id:uid(),courseId,name:name.trim()||'未分章',demo,methods:'',summaryBasis:[],contentVersion:1};store.data.chapters.push(c);}return c;
}
function editChapter(store,cid,patch) {
  const c=store.data.chapters.find(c=>c.id===cid&&!c.archived); if(!c)throw new Error('章节不存在。');
  if(patch.expectedVersion!=null&&patch.expectedVersion!==(c.contentVersion||1))throw new Error('章节已发生变化，请重新打开后保存。');
  const next={};
  if('name'in patch){next.name=text(patch.name,'章节名称',{empty:false}).trim();if(store.data.chapters.some(x=>x.id!==cid&&x.courseId===c.courseId&&!x.archived&&chapterKey(x.name)===chapterKey(next.name)))throw new Error('已有同名章节，请使用合并功能。');}
  if('notes'in patch)next.notes=text(patch.notes,'章节笔记');
  if('methods'in patch)next.methods=text(patch.methods,'方法总结');
  c.revisions ||= [];c.revisions.push({id:uid(),at:now(),snapshot:{name:c.name,notes:c.notes||'',methods:c.methods||''}});
  if(next.name&&next.name!==c.name)c.aliases=[...new Set([...(c.aliases||[]),c.name])];
  Object.assign(c,next);c.contentVersion=(c.contentVersion||1)+1;store.save();return store.snapshot();
}
function mergeChapters(store,sourceId,targetId) {
  if(sourceId===targetId)throw new Error('请选择不同的目标章节。');
  const source=store.data.chapters.find(c=>c.id===sourceId&&!c.archived),target=store.data.chapters.find(c=>c.id===targetId&&!c.archived);
  if(!source||!target||source.courseId!==target.courseId)throw new Error('只能合并同一课程内的有效章节。');
  const moved=store.data.exercises.filter(e=>e.chapterId===sourceId).map(e=>e.id),knowledge=store.data.knowledge.filter(n=>n.chapterId===sourceId).map(n=>n.id);
  const operation={id:uid(),kind:'merge',at:now(),source:structuredClone(source),target:structuredClone(target),moved,knowledge};
  source.archived=true;source.mergedInto=targetId;
  for(const e of store.data.exercises)if(e.chapterId===sourceId)e.chapterId=targetId;
  for(const n of store.data.knowledge)if(n.chapterId===sourceId)n.chapterId=targetId;
  if(source.notes)target.notes=[target.notes||'',`## ${source.name}（合并笔记）\n${source.notes}`].filter(Boolean).join('\n\n');
  if(source.methods)target.methods=[target.methods||'',`## ${source.name}（合并前方法）\n${source.methods}`].filter(Boolean).join('\n\n');
  target.contentVersion=(target.contentVersion||1)+1;operation.afterVersion=target.contentVersion;
  operation.addedAliases=[source.name,...(source.aliases||[])].filter(a=>!(target.aliases||[]).includes(a));
  target.aliases=[...new Set([...(target.aliases||[]),source.name,...(source.aliases||[])])];
  store.data.chapterOperations.push(operation);store.save();return {operationId:operation.id,library:store.snapshot()};
}
function undoChapterMerge(store,operationId) {
  const op=store.data.chapterOperations.find(o=>o.id===operationId&&!o.undone);if(!op)throw new Error('合并记录不存在或已撤销。');
  const s=store.data.chapters.find(c=>c.id===op.source.id),t=store.data.chapters.find(c=>c.id===op.target.id);
  if(!s||!t||!s.archived||s.mergedInto!==op.target.id||t.archived)throw new Error('章节已删除或后续又有合并，请先恢复章节或撤销后续合并。');
  if(chapterKey(t.name)===chapterKey(op.source.name))throw new Error('目标章节名称与待恢复章节冲突，请先重命名目标章节。');
  if(store.data.chapters.some(c=>c.id!==s.id&&!c.archived&&c.courseId===s.courseId&&chapterKey(c.name)===chapterKey(op.source.name)))throw new Error('待恢复名称已被其他章节使用，请先重命名该章节。');
  Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,structuredClone(op.source));
  if(t.contentVersion===op.afterVersion){Object.keys(t).forEach(k=>delete t[k]);Object.assign(t,structuredClone(op.target));}
  else if(t.aliases)t.aliases=t.aliases.filter(a=>!op.addedAliases?.includes(a));
  for(const e of store.data.exercises)if(op.moved.includes(e.id)&&e.chapterId===op.target.id)e.chapterId=op.source.id;
  for(const n of store.data.knowledge)if(op.knowledge.includes(n.id)&&n.chapterId===op.target.id)n.chapterId=op.source.id;
  op.undone=true;op.undoneAt=now();store.save();return store.snapshot();
}
function addKnowledge(store,materialId,unitId,items) {
  const m=store.data.materials.find(m=>m.id===materialId);if(!m)throw new Error('课件不存在。');
  let added=0;
  for(const item of items){
    if(store.data.knowledge.some(n=>n.materialId===materialId&&n.unitId===unitId&&n.title===item.title))continue;
    const chapter=findOrCreateChapter(store,m.courseId,item.chapter);
    store.data.knowledge.push({...item,id:uid(),materialId,unitId,chapterId:chapter.id,courseId:m.courseId,contentVersion:1,revisions:[],createdAt:now()});added++;
  }store.save();return added;
}
function editKnowledge(store,nid,patch) {
  const n=store.data.knowledge.find(n=>n.id===nid);if(!n)throw new Error('笔记条目不存在。');
  if(patch.expectedVersion!=null&&patch.expectedVersion!==(n.contentVersion||1))throw new Error('笔记已更新，请重新打开校对后再保存。');
  const next={};for(const key of ['title','statement','conditions','explanation','connections','misconceptions'])if(key in patch)next[key]=text(patch[key],key,{empty:key!=='title'&&key!=='statement'});
  n.revisions ||= [];n.revisions.push({id:uid(),at:now(),snapshot:Object.fromEntries(['title','statement','conditions','explanation','connections','misconceptions'].map(k=>[k,n[k]||'']))});
  Object.assign(n,next);n.contentVersion=(n.contentVersion||1)+1;store.save();return store.snapshot();
}
function applyCompactKnowledge(store,originals,items) {
  if(!Array.isArray(items)||items.length!==originals.length||new Set(items.map(n=>n?.id)).size!==originals.length)throw Error('精简结果遗漏或重复了知识点。');
  const changes=originals.map(old=>{
    const current=store.data.knowledge.find(n=>n.id===old.id),item=items.find(n=>n?.id===old.id);
    if(!current||JSON.stringify(current)!==JSON.stringify(old))throw Error('笔记或章节已更新，本批精简未覆盖新内容，请重试。');
    if(!item)throw Error('精简结果遗漏了知识点。');
    const next={explanation:'',connections:''};
    for(const key of ['statement','conditions','misconceptions'])next[key]=text(item[key],key,{empty:key!=='statement'});
    return {current,next};
  });
  for(const {current:n,next} of changes){
    n.revisions ||= [];n.revisions.push({id:uid(),at:now(),snapshot:Object.fromEntries(['title','statement','conditions','explanation','connections','misconceptions'].map(k=>[k,n[k]||'']))});
    Object.assign(n,next);n.contentVersion=(n.contentVersion||1)+1;
  }
  store.save();return changes.length;
}
function validateGroups(data,courseId,groups) {
  if(!Array.isArray(groups))throw new Error('相似题分组格式无效。');
  const seen=new Set();
  return groups.map(g=>{
    text(g.title,'分组标题',{empty:false});text(g.method,'共性方法');
    if(!Array.isArray(g.exerciseIds)||new Set(g.exerciseIds).size<2||!g.exerciseIds.every(id=>data.exercises.some(e=>e.id===id&&e.courseId===courseId)))throw new Error('相似组必须关联同一课程的至少两道真实题目。');
    if(!Array.isArray(g.comparisons)||!g.exerciseIds.every(id=>g.comparisons.some(c=>c.exerciseId===id&&typeof c.difference==='string'&&typeof c.effect==='string')))throw new Error('每道变式需说明条件差异及其影响。');
    for(const id of g.exerciseIds){if(seen.has(id))throw new Error('同一题在本次结果中重复分组，请重新归纳。');seen.add(id);}
    return {id:uid(),courseId,title:g.title,method:g.method,exerciseIds:[...new Set(g.exerciseIds)],comparisons:g.comparisons.filter(c=>g.exerciseIds.includes(c.exerciseId)).map(c=>({exerciseId:c.exerciseId,difference:c.difference,effect:c.effect})),basisVersions:Object.fromEntries(g.exerciseIds.map(id=>[id,data.exercises.find(e=>e.id===id).contentVersion||1])),createdAt:now()};
  });
}
module.exports={CONTENT_FIELDS,snapshotExercise,initializeLearning,updateExercise,restoreExercise,feedback,feedbackContext,reviewAttempt,isDue,chapterKey,findOrCreateChapter,editChapter,mergeChapters,undoChapterMerge,addKnowledge,editKnowledge,applyCompactKnowledge,validateGroups};
