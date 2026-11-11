const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Store}=require('../src/core/store.cjs'),{aiExercise}=require('./helpers.cjs'),{parseResults}=require('../src/core/ai.cjs');
const F=require('../src/ui/study-format.js');
test('consolidating a scan cannot silently swallow a different exercise sharing the same page',()=>{
  const {reconcileContentMap}=require('../src/core/content.cjs');
  const a={kind:'exercise',title:'例1 求极限',chapter:'极限',startPage:2,endPage:2},b={...a,title:'例2 连续性'};
  const result=reconcileContentMap([a,b],[a]);assert.ok(result.units.some(u=>u.title===b.title));assert.equal(result.units.length,2);
});
test('all difficulty levels are collected, with overlapping retries deduplicated but separate occurrences retained',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'study-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const s=new Store(root);s.data.materials.push({id:'m',courseId:'linear',slides:[{page:1},{page:2},{page:3},{page:4}]});
  s.addResults('m',[aiExercise({difficulty:'简单',difficultyLevel:1})]);assert.equal(s.data.exercises[0].included,true);
  assert.equal(s.addResults('m',[aiExercise({difficulty:'简单',difficultyLevel:1})]),0);
  assert.equal(s.addResults('m',[aiExercise({difficultyLevel:3,sourcePages:[3,4]})]),1);
  assert.equal(s.addResults('m',[aiExercise({problem:'同页不同参数 $ax=2$。',difficultyLevel:4})]),1);
});
test('AI accepts 1–10 integer levels and rejects invalid numeric ratings',()=>{
  for(let i=1;i<=10;i++) assert.equal(parseResults(JSON.stringify({exercises:[aiExercise({difficultyLevel:i})]}),[1,2])[0].difficultyLevel,i);
  for(const v of [0,11,4.5,'5'])assert.throws(()=>parseResults(JSON.stringify({exercises:[aiExercise({difficultyLevel:v})]}),[1,2]),/难度/);
  assert.equal(F.normalize(aiExercise()).difficultyEstimated,true);
});
test('editing and restoring difficulty preserves version history and personal data',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'rating-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const s=new Store(root);
  s.data.materials.push({id:'m',courseId:'linear',slides:[{page:1},{page:2}]});s.addResults('m',[aiExercise({difficultyLevel:2})]);const e=s.data.exercises[0];
  s.patchExercise(e.id,{difficultyLevel:9,notes:'我的笔记'});assert.equal(e.difficultyLevel,9);assert.equal(e.difficulty,'偏难');assert.equal(e.difficultyEstimated,false);
  require('../src/core/learning.cjs').restoreExercise(s,e.id,e.revisions[0].id);assert.equal(e.difficultyLevel,2);assert.equal(e.notes,'我的笔记');
  assert.throws(()=>s.patchExercise(e.id,{difficultyLevel:0}),/难度/);
});
test('old mixed explanations retain every condition and formula; clean derivations stay mathematical',()=>{
  const mixed=String.raw`当 $a=0$ 时无解；当 $a\ne0$ 时，$$x=1/a$$`;
  assert.equal(F.splitStep(mixed).explanation,mixed);
  const clean=String.raw`$$\begin{aligned}\because\quad &a\ne0\\\therefore\quad &x=1/a\end{aligned}$$`;
  assert.equal(F.splitStep(clean).math,clean);assert.equal(F.splitStep(clean).explanation,'');
});

test('standalone inline working uses full-size limits without changing prose, conditions or display matrices',()=>{
  const inline=String.raw`∵ $a\ne0$
∴ $x=\frac1a$。`;
  assert.equal(F.derivationContent(inline),String.raw`$$\because\quad a\ne0$$
$$\therefore\quad x=\frac1a。$$`);
  for(const s of [String.raw`当 $a=0$ 时无解；当 $a\ne0$ 时，$$x=1/a$$`,String.raw`$$\begin{pmatrix}
1 & 0\\
0 & 1
\end{pmatrix}$$`,String.raw`\[\begin{aligned}I&=1\\&=1\end{aligned}\]`]) assert.equal(F.derivationContent(s),s);
});
