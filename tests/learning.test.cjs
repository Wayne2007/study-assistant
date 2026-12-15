const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const {Store}=require('../src/core/store.cjs');const L=require('../src/core/learning.cjs');const {addDemo}=require('./fixtures/demo.cjs');
function store(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'shiti-learning-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const s=new Store(root);addDemo(s);return s;}
test('content edits preserve the complete prior content and restoring does not overwrite personal learning records',t=>{
  const s=store(t),e=s.data.exercises[0],original=e.problem;s.patchExercise(e.id,{notes:'自己的笔记',mastery:'review'});s.patchExercise(e.id,{problem:'修改后的 $x^2$ 题干',tags:['已校对'],steps:[{title:'新步骤',content:'新推导',reason:'新依据'}]});
  assert.equal(e.revisions.length,1);assert.equal(e.revisions[0].snapshot.problem,original);assert.equal(e.contentVersion,2);
  L.restoreExercise(s,e.id,e.revisions[0].id);assert.equal(e.problem,original);assert.equal(e.notes,'自己的笔记');assert.equal(e.mastery,'review');assert.equal(e.revisions.length,2);assert.equal(e.contentVersion,3);
});
test('invalid multi-field edits are atomic and stale editor versions cannot overwrite newer content',t=>{
  const s=store(t),e=s.data.exercises[0],before=structuredClone(e);assert.throws(()=>s.patchExercise(e.id,{title:'不应写入',chapterId:'missing'}),/章节/);assert.deepEqual(e,before);
  s.patchExercise(e.id,{answer:'新答案',expectedVersion:1});assert.throws(()=>s.patchExercise(e.id,{answer:'旧窗口答案',expectedVersion:1}),/编辑期间/);assert.equal(e.answer,'新答案');
});
test('editing a verified exercise invalidates the verification instead of preserving a misleading badge',t=>{
  const s=store(t),e=s.data.exercises[0];e.verificationResult={status:'exact',checks:[]};s.patchExercise(e.id,{answer:'修改答案'});assert.equal(e.verificationResult.status,'stale');assert.match(e.verification,/重新复核/);
});
test('difficulty feedback reaches future prompts and is isolated by course',t=>{
  const s=store(t),e=s.data.exercises[0];L.feedback(s,e.id,'easy');assert.match(L.feedbackContext(s.data,'calculus'),/太简单/);assert.doesNotMatch(L.feedbackContext(s.data,'linear'),/抵消之后/);assert.equal(e.feedbackHistory.length,1);
});
test('review schedules use independent performance and reject revealed-answer claims',t=>{
  const s=store(t),e=s.data.exercises[0],date=new Date('2026-10-20T02:00:00Z');
  L.reviewAttempt(s,e.id,{result:'independent',answer:'自己的作答'},date);assert.equal(e.review.nextDue,'2026-10-21T02:00:00.000Z');
  L.reviewAttempt(s,e.id,{result:'independent'},date);assert.equal(e.review.nextDue,'2026-10-23T02:00:00.000Z');
  assert.throws(()=>L.reviewAttempt(s,e.id,{result:'independent',solutionOpened:true},date),/已查看/);
  L.reviewAttempt(s,e.id,{result:'failed',errorReason:'漏条件'},date);assert.equal(e.review.nextDue,'2026-10-20T02:10:00.000Z');assert.equal(e.review.streak,0);assert.equal(L.isDue(e,date),false);assert.equal(L.isDue(e,new Date('2026-10-20T02:11:00Z')),true);
});
test('equivalent Chinese chapter numbering merges on import without mixing demo and real chapters',t=>{
  const s=store(t),a=L.findOrCreateChapter(s,'calculus','第一章 · 极限'),b=L.findOrCreateChapter(s,'calculus','第1章：极限');assert.equal(a.id,b.id);assert.equal(L.chapterKey('第十二章：重积分'),'第12章重积分');
  const demo=L.findOrCreateChapter(s,'calculus','第一章 · 极限',{demo:true});assert.notEqual(demo.id,a.id);
});
test('chapter merge moves exercises and knowledge, archives source, and can undo exactly before later edits',t=>{
  const s=store(t),src=s.data.chapters[0],target=L.findOrCreateChapter(s,'calculus','目标章节');src.notes='原章笔记';target.notes='目标笔记';s.data.knowledge.push({id:'knowledge',chapterId:src.id,courseId:'calculus'});
  const eid=s.data.exercises.find(e=>e.chapterId===src.id).id,beforeSrc=structuredClone(src),beforeTarget=structuredClone(target);
  const op=L.mergeChapters(s,src.id,target.id);assert.equal(src.archived,true);assert.equal(s.data.exercises.find(e=>e.id===eid).chapterId,target.id);assert.equal(s.data.knowledge[0].chapterId,target.id);assert.match(target.notes,/原章笔记/);
  L.undoChapterMerge(s,op.operationId);assert.deepEqual(src,beforeSrc);assert.deepEqual(target,beforeTarget);assert.equal(s.data.exercises.find(e=>e.id===eid).chapterId,src.id);assert.equal(s.data.knowledge[0].chapterId,src.id);
});
test('undoing a merge preserves notes edited after the merge',t=>{
  const s=store(t),src=s.data.chapters[0],target=L.findOrCreateChapter(s,'calculus','目标章节'),op=L.mergeChapters(s,src.id,target.id);L.editChapter(s,target.id,{notes:'合并后新增的笔记'});L.undoChapterMerge(s,op.operationId);assert.equal(target.notes,'合并后新增的笔记');assert.equal(src.archived,undefined);
});
test('merge undo rejects a reused chapter name without mutating ownership',t=>{
  const s=store(t),src=L.findOrCreateChapter(s,'calculus','源章节'),target=L.findOrCreateChapter(s,'calculus','目标章节'),op=L.mergeChapters(s,src.id,target.id);L.findOrCreateChapter(s,'calculus','新建章节').name='源章节';const before=structuredClone(s.data);assert.throws(()=>L.undoChapterMerge(s,op.operationId),/其他章节/);assert.deepEqual(s.data,before);
});
test('duplicate attempt submission does not advance the review interval twice',t=>{
  const s=store(t),e=s.data.exercises[0],input={attemptId:'one-attempt',result:'independent',answer:'自己的过程'};L.reviewAttempt(s,e.id,input);L.reviewAttempt(s,e.id,input);assert.equal(e.attempts.length,1);assert.equal(e.review.streak,1);
});
test('knowledge note edits keep restorable versions',t=>{
  const s=store(t);s.data.materials.push({id:'m',courseId:'calculus'});L.addKnowledge(s,'m','u',[{title:'连续性',kind:'definition',chapter:'第一章',statement:'原陈述',conditions:'原条件',sourcePages:[1]}]);const n=s.data.knowledge[0];L.editKnowledge(s,n.id,{statement:'校对后的陈述',conditions:'校对后的条件'});assert.equal(n.revisions[0].snapshot.statement,'原陈述');assert.equal(n.statement,'校对后的陈述');
});
test('semantic groups must contain real same-course IDs and explain each variant',t=>{
  const s=store(t),ids=s.data.exercises.filter(e=>e.courseId==='calculus').slice(0,2).map(e=>e.id);const group={title:'共同方法',method:'方法条件',exerciseIds:ids,comparisons:ids.map(id=>({exerciseId:id,difference:'条件变化',effect:'改变步骤'}))};assert.equal(L.validateGroups(s.data,'calculus',[group]).length,1);assert.throws(()=>L.validateGroups(s.data,'linear',[group]),/真实题目/);assert.throws(()=>L.validateGroups(s.data,'calculus',[{...group,comparisons:[]}]),/每道变式/);
});
test('upgrading old libraries creates a private recoverable original before schema additions',t=>{
  const s=store(t);
  s.data.version='0.0.0-legacy-fixture';
  const legacy=path.join(s.root,'library.json');
  const original=JSON.stringify(s.data);
  fs.writeFileSync(legacy,original);
  fs.unlinkSync(s.file); // Remove only the temporary fixture's new SQLite database.
  const loaded=new Store(s.root);
  const backups=fs.readdirSync(path.join(s.root,'backups'));
  assert.equal(fs.readFileSync(path.join(s.root,'backups',backups[0]),'utf8'),original);
  assert.ok(Array.isArray(loaded.data.knowledge));
});
