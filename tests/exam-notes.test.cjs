const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {Store}=require('../src/core/store.cjs');
const {editKnowledge,applyCompactKnowledge}=require('../src/core/learning.cjs');
const {knowledgePrompt,compactKnowledgeMessage,parseCompactKnowledge}=require('../src/core/content.cjs');
const {buildMarkdown,renderDocument}=require('../src/core/export.cjs');
const formula=String.raw`$\lim_{x\to a}\frac{f(x)}{g(x)}=\lim_{x\to a}\frac{f'(x)}{g'(x)}$`;
function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'exam-notes-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const s=new Store(dir);s.data.chapters=[{id:'c',courseId:'calculus',name:'极限',notes:'个人补充'}];
  s.data.knowledge=[{id:'a',chapterId:'c',courseId:'calculus',materialId:'m',unitId:'u',sourcePages:[2,3],title:'洛必达法则',kind:'theorem',statement:'原定理与完整公式。',conditions:'原适用条件',explanation:'旧版长解释',connections:'旧版概念联系',misconceptions:'旧易错',contentVersion:2,revisions:[]},{id:'b',chapterId:'c',courseId:'calculus',title:'等价无穷小',statement:'原第二条',sourcePages:[4],contentVersion:1,revisions:[]}];s.save();return s;
}
const result=()=>[{id:'a',statement:formula,conditions:'0/0 或 ∞/∞ 型；去心邻域可导；分母导数不为零；导数比极限存在或为无穷。',misconceptions:'不可直接用于非未定式。'},{id:'b',statement:String.raw`$\sin x\sim x$`,conditions:'$x\to0$',misconceptions:'不能在加减中直接替换。'}];
test('exam note prompts preserve mathematical conditions and exclude proof-style generation',()=>{
  const prompt=knowledgePrompt({title:'定理',kind:'theorem',chapter:'第一章 "极限"'},[2,3]);
  assert.ok(prompt.includes('考前速查'));assert.ok(prompt.includes('不为凑字数省略条件'));assert.ok(prompt.includes('证明、推导、例题'));
  const schema=JSON.parse(prompt.slice(prompt.indexOf('返回 ')+3,prompt.lastIndexOf('。')));assert.deepEqual(schema.notes[0].sourcePages,[2,3]);assert.equal(schema.notes[0].explanation,'');
  const message=compactKnowledgeMessage([{id:'a',title:'洛必达',statement:formula,revisions:[{snapshot:'HISTORY_MUST_NOT_BE_SENT'}]}]);assert.ok(message.content.includes(formula.replaceAll('\\','\\\\')));assert.ok(!message.content.includes('HISTORY_MUST_NOT_BE_SENT'));
});
test('compaction requires every original ID once and complete fields without accepting blank mathematics',()=>{
  const notes=[{id:'a'},{id:'b'}],parse=items=>parseCompactKnowledge(JSON.stringify({notes:items}),notes);
  assert.equal(parse(result().reverse())[0].id,'b');
  for(const items of [[result()[0]],[result()[0],result()[0]],[result()[0],{...result()[1],id:'foreign'}],[result()[0],{...result()[1],statement:''}],[result()[0],{...result()[1],conditions:null}]])assert.throws(()=>parse(items));
});
test('compaction preserves source metadata, personal chapter notes, full previous content and restorable versions',t=>{
  const s=fixture(t),old=structuredClone(s.data.knowledge);assert.equal(applyCompactKnowledge(s,old,result()),2);
  const n=s.data.knowledge[0];assert.equal(n.statement,formula);assert.equal(n.contentVersion,3);assert.deepEqual(n.sourcePages,[2,3]);assert.equal(n.materialId,'m');assert.equal(n.unitId,'u');assert.equal(n.title,old[0].title);assert.equal(s.data.chapters[0].notes,'个人补充');assert.equal(n.explanation,'');
  assert.equal(n.revisions[0].snapshot.explanation,'旧版长解释');editKnowledge(s,n.id,n.revisions[0].snapshot);assert.equal(n.statement,old[0].statement);assert.equal(n.explanation,old[0].explanation);assert.equal(n.revisions.length,2);
});
test('a concurrent edit or chapter move rejects the entire compaction batch before any mutation',t=>{
  const s=fixture(t),old=structuredClone(s.data.knowledge);editKnowledge(s,'b',{statement:'刚刚手动修正'});let before=JSON.stringify(s.data);assert.throws(()=>applyCompactKnowledge(s,old,result()),/已更新/);assert.equal(JSON.stringify(s.data),before);
  const next=structuredClone(s.data.knowledge);s.data.knowledge[1].chapterId='moved';before=JSON.stringify(s.data);assert.throws(()=>applyCompactKnowledge(s,next,result()),/已更新/);assert.equal(JSON.stringify(s.data),before);
});
test('invalid later items and stale manual editors cannot partially overwrite notes',t=>{
  const s=fixture(t),old=structuredClone(s.data.knowledge),before=JSON.stringify(s.data);assert.throws(()=>applyCompactKnowledge(s,old,[result()[0],{...result()[1],statement:''}]));assert.equal(JSON.stringify(s.data),before);
  assert.throws(()=>editKnowledge(s,'a',{statement:'陈旧编辑内容',expectedVersion:1}),/已更新/);assert.equal(JSON.stringify(s.data),before);
});
test('quick exports retain formulas, full conditions and pitfalls while extra prose is opt-in',t=>{
  const s=fixture(t);applyCompactKnowledge(s,structuredClone(s.data.knowledge),result());editKnowledge(s,'a',{explanation:'按需长解释',connections:'按需概念联系'});
  const md=buildMarkdown(s.data,{courseId:'calculus',scope:'notes'});assert.ok(md.includes(formula));assert.ok(md.includes('分母导数不为零'));assert.ok(md.includes('不可直接用于非未定式'));assert.ok(!md.includes('按需长解释'));assert.ok(!md.includes('按需概念联系'));
  const full=buildMarkdown(s.data,{courseId:'calculus',scope:'notes',includeKnowledgeDetails:true});assert.ok(full.includes('按需长解释'));assert.ok(full.includes('按需概念联系'));
  const history=buildMarkdown(s.data,{courseId:'calculus',scope:'notes',includeHistory:true});assert.ok(history.includes('旧版长解释'));const html=renderDocument(md);assert.ok(html.includes('class="katex"'));assert.ok(!html.includes('按需长解释'));
});
