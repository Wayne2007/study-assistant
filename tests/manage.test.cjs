const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Store}=require('../src/core/store.cjs'),{aiExercise}=require('./helpers.cjs'),M=require('../src/core/manage.cjs');
function setup(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'manage-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const s=new Store(root);
 s.data.chapters=[{id:'c',name:'极限',courseId:'calculus',notes:'个人章节笔记',contentVersion:1},{id:'other',name:'其他章节',courseId:'calculus',contentVersion:1}];
 s.data.materials=[{id:'m',courseId:'calculus',name:'测试课件',slides:[{page:1}],status:'ready',contentMap:{fullDone:true,notesDone:true,units:[{id:'u',kind:'exercise',title:'例题',done:true},{id:'n',kind:'theorem',title:'定理',done:true}]}}];
 s.data.exercises=[{...aiExercise({sourcePages:[1]}),id:'q',chapterId:'c',courseId:'calculus',materialId:'m',unitId:'u',included:true,contentVersion:1,revisions:[],notes:'不能丢的笔记',selfAnswer:'个人作答',chats:[{question:'为何成立'}],attempts:[{result:'independent'}],review:{streak:3}}];
 s.data.knowledge=[{id:'k',materialId:'m',unitId:'n',chapterId:'c',courseId:'calculus',title:'定理',statement:'$a=b$',conditions:'原条件',sourcePages:[1],contentVersion:1,revisions:[]}];
 s.data.similarGroups=[{id:'g',courseId:'calculus',title:'组',exerciseIds:['q'],comparisons:[]}];s.save();return s;
}
test('deleting material removes its children and groups while preserving chapter notes and all restorable history',t=>{
 const s=setup(t),before=structuredClone(s.data.exercises[0]);const p=M.deletionPlan(s.data,'material','m');assert.equal(p.counts.exercises,1);assert.equal(p.counts.knowledge,1);
 const tid=M.removeItem(s,'material','m');assert.equal(s.data.exercises.length,0);assert.equal(s.data.knowledge.length,0);assert.equal(s.data.similarGroups.length,0);assert.equal(s.data.chapters[0].notes,'个人章节笔记');
 assert.ok(fs.readdirSync(path.join(s.root,'backups')).some(x=>x.startsWith('before-delete-')));
 M.restoreTrash(s,tid);assert.deepEqual(s.data.exercises[0],before);assert.equal(s.data.similarGroups.length,1);assert.equal(s.data.materials.length,1);
});
test('chapter deletion spans materials but does not delete the imported source, and restore survives restart',t=>{
 const s=setup(t),tid=M.removeItem(s,'chapter','c');assert.equal(s.data.materials.length,1);assert.equal(s.data.chapters.length,1);assert.equal(s.data.exercises.length,0);
 const reloaded=new Store(s.root);M.restoreTrash(reloaded,tid);assert.equal(reloaded.data.chapters.length,2);assert.equal(reloaded.data.knowledge[0].id,'k');
});
test('restore refuses missing parents and collisions without losing the recycle entry',t=>{
 const s=setup(t),qid=M.removeItem(s,'exercise','q'),mid=M.removeItem(s,'material','m');
 assert.throws(()=>M.restoreTrash(s,qid),/先.*恢复/);assert.equal(s.data.trash.length,2);M.restoreTrash(s,mid);M.restoreTrash(s,qid);assert.equal(s.data.exercises[0].id,'q');
 const cid=M.removeItem(s,'chapter','c');s.data.chapters.push({id:'collision',name:'极限',courseId:'calculus'});assert.throws(()=>M.restoreTrash(s,cid),/同名/);assert.equal(s.data.trash.length,1);
});
test('reprocessing updates the original question and note, retains personal records, and stores revisions',t=>{
 const s=setup(t),personal=structuredClone(s.data.exercises[0]);
 const u=s.data.materials[0].contentMap.units[0],item=aiExercise({problem:'新的题干',title:'新题名',sourcePages:[1],chapter:'极限'});
 M.prepareRegeneration(s,'m');assert.equal(u.done,false);assert.equal(u.retryRequested,true);
 const r=M.refreshUnit(s,'m',u,[item]);assert.equal(r.updated,1);assert.equal(r.added,0);assert.equal(s.data.exercises.length,1);
 const q=s.data.exercises[0];assert.equal(q.id,'q');assert.equal(q.problem,'新的题干');for(const k of ['notes','selfAnswer','chats','attempts','review','chapterId'])assert.deepEqual(q[k],personal[k]);assert.equal(q.revisions[0].snapshot.problem,personal.problem);
 M.refreshUnit(s,'m',s.data.materials[0].contentMap.units[1],[{title:'定理',statement:'$a=c$',conditions:'新条件'}]);assert.equal(s.data.knowledge.length,1);assert.equal(s.data.knowledge[0].revisions[0].snapshot.conditions,'原条件');
});
test('deleted content stays deleted during regeneration and AI omission never removes another old item',t=>{
 const s=setup(t),old=structuredClone(s.data.exercises[0]);M.removeItem(s,'exercise','q');M.prepareRegeneration(s,'m');assert.equal(s.data.materials[0].contentMap.units[0].done,true);
 const r=M.refreshUnit(s,'m',{id:'u',kind:'exercise'},[old]);assert.equal(r.added,0);assert.equal(s.data.exercises.length,0);
 M.restoreTrash(s,s.data.trash[0].id);const omitted=M.refreshUnit(s,'m',{id:'u',kind:'exercise'},[]);assert.equal(omitted.retained,1);assert.equal(s.data.exercises.length,1);
});
test('ambiguous replacement is atomic and cannot assign one question another question’s learning history',t=>{
 const s=setup(t);s.data.exercises.push({...structuredClone(s.data.exercises[0]),id:'q2',title:'another',problem:'another'});const before=JSON.stringify(s.data);
 assert.throws(()=>M.refreshUnit(s,'m',{id:'u',kind:'exercise'},[aiExercise({title:'unknown',problem:'unknown',sourcePages:[1]})]),/对应关系/);assert.equal(JSON.stringify(s.data),before);
});
test('partially deleted units cannot recreate deleted notes under a different AI title',t=>{
 const s=setup(t);s.data.knowledge.push({...structuredClone(s.data.knowledge[0]),id:'k2',title:'保留的定理'});M.removeItem(s,'knowledge','k');
 const r=M.refreshUnit(s,'m',{id:'n',kind:'theorem'},[{title:'保留的定理',statement:'$1=1$'},{title:'已删除定理的新名字',statement:'$a=b$'}]);assert.equal(r.added,0);assert.equal(s.data.knowledge.length,1);assert.equal(s.data.knowledge[0].id,'k2');
});
test('restoring separate deleted questions eventually restores their shared group regardless of restore order',t=>{
 const s=setup(t);s.data.exercises.push({...structuredClone(s.data.exercises[0]),id:'q2'});s.data.similarGroups[0].exerciseIds.push('q2');
 const first=M.removeItem(s,'exercise','q'),second=M.removeItem(s,'exercise','q2');M.restoreTrash(s,first);assert.equal(s.data.similarGroups.length,0);assert.equal(s.data.pendingGroupRestores.length,1);M.restoreTrash(s,second);assert.equal(s.data.similarGroups.length,1);assert.equal(s.data.pendingGroupRestores.length,0);
});
test('restoring a material cannot silently duplicate an already reimported copy',t=>{
 const s=setup(t);s.data.materials[0].hash='same';const tid=M.removeItem(s,'material','m');s.data.materials.push({id:'new',hash:'same',courseId:'calculus'});assert.throws(()=>M.restoreTrash(s,tid),/重新导入/);assert.equal(s.data.trash.length,1);
});
