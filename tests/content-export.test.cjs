const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const os=require('node:os');
const {validateUnits,mergeUnits,parseKnowledge,buildContentMap}=require('../src/core/content.cjs');const {Store}=require('../src/core/store.cjs');const {addDemo}=require('./fixtures/demo.cjs');const {buildMarkdown,renderDocument,selectContent}=require('../src/core/export.cjs');
test('content map rejects out-of-range and enormous spans before allocating page arrays',()=>{
  const unit={title:'跨页例题',chapter:'第一章',kind:'exercise',startPage:2,endPage:4};assert.equal(validateUnits([unit],[1,2,3,4])[0].endPage,4);assert.throws(()=>validateUnits([{...unit,endPage:1e9}],[1,2,3,4]),/超过/);assert.throws(()=>validateUnits([{...unit,startPage:0}],[1,2,3,4]),/超过/);
});
test('overlapping scans merge the same exercise but preserve distinct examples sharing a slide',()=>{
  const units=mergeUnits([{id:'a',title:'例1 跨页题',chapter:'第一章',kind:'exercise',startPage:8,endPage:12},{id:'b',title:'例1 跨页题',chapter:'第一章',kind:'exercise',startPage:10,endPage:14},{id:'c',title:'例2 其他题',chapter:'第一章',kind:'exercise',startPage:12,endPage:14}]);assert.equal(units.length,2);assert.equal(units[0].startPage,8);assert.equal(units[0].endPage,14);
});
test('knowledge extraction requires real source pages and an explicit statement',()=>{
  const result=parseKnowledge(JSON.stringify({notes:[{title:'定理',kind:'theorem',statement:'若条件满足，则结论成立。',sourcePages:[2],conditions:'需要条件'}]}),[2,3],'第一章');assert.equal(result[0].conditions,'需要条件');assert.throws(()=>parseKnowledge(JSON.stringify({notes:[{title:'编造',statement:'结论',sourcePages:[99]}]}),[2,3],'第一章'),/来源页/);
});
test('long-deck mapping unifies a seven-page exercise across scan windows without fragmentation',async()=>{
  const m={id:'m',name:'test.pptx',courseName:'高数',slides:Array.from({length:18},(_,i)=>({page:i+1,title:'标题',text:'课件文字',images:[]}))};let merges=0;
  const request=async(_settings,messages)=>{const msg=messages[0].content,text=typeof msg==='string'?msg:msg[0].text;if(text.includes('MERGE_CONTENT_MAP')){merges++;return JSON.stringify({units:[{title:'跨页题',kind:'exercise',chapter:'第一章',startPage:8,endPage:14}]});}const pages=[...text.matchAll(/--- 第 (\d+) 页 ---/g)].map(m=>Number(m[1]));return JSON.stringify({units:[{title:pages[0]===1?'跨页题（题干）':'跨页题（解答）',kind:'exercise',chapter:'第一章',startPage:Math.max(8,pages[0]),endPage:Math.min(14,pages.at(-1))}]});};
  const result=await buildContentMap(m,'.',{vision:false},{request,signal:new AbortController().signal,save:()=>{},progress:()=>{}});assert.equal(merges,1);assert.equal(result.units.length,1);assert.equal(result.units[0].startPage,8);assert.equal(result.units[0].endPage,14);
});
function data(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'shiti-export-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const s=new Store(root);addDemo(s);const c=s.data.chapters[0];c.notes='我的章节备注';s.data.knowledge.push({id:'k',courseId:'calculus',chapterId:c.id,title:'重要定理',kind:'theorem',statement:'定理公式 $x^2$。',conditions:'先满足条件',sourcePages:[]});const e=s.data.exercises[0];e.notes='个人笔记';e.chats=[{question:'为什么',answer:'解释内容',context:{stepIndex:0}}];e.attempts=[{at:'2026-10-20T00:00:00Z',result:'failed',errorReason:'漏条件',nextDue:'2026-10-20T00:10:00Z',answer:'自己的过程'}];s.data.encryptedKey='SECRET_MUST_NOT_EXPORT';return s.data;}
test('course export includes theorem conditions, methods, solutions, personal notes and review history without settings',t=>{
  const d=data(t),md=buildMarkdown(d,{courseId:'calculus'});for(const term of ['重要定理','先满足条件','我的章节备注','个人笔记','解释内容','漏条件','泰勒'])assert.match(md,new RegExp(term));assert.doesNotMatch(md,/SECRET_MUST_NOT_EXPORT|encryptedKey/);
});
test('scoped exports exclude other courses and archived chapters',t=>{
  const d=data(t),c=d.chapters[0];const selected=selectContent(d,{courseId:'calculus',scope:'chapter',chapterId:c.id});assert.ok(selected.exercises.every(e=>e.chapterId===c.id));c.archived=true;assert.throws(()=>selectContent(d,{courseId:'calculus',scope:'chapter',chapterId:c.id}),/有效章节/);
});
test('offline HTML embeds math and fonts, escapes untrusted markup and uses no CDN',t=>{
  const html=renderDocument('# 学习笔记\n\n<script>bad()</script>\n\n$$\\frac{x^2}{2}$$');assert.equal(html.includes('data:font/woff2'),true);assert.equal(html.includes('katex'),true);assert.equal(/<script>|(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:/i.test(html),false);assert.equal(html.includes('&lt;script&gt;'),true);
});
test('solution and personal export switches cover chapter methods and AI answers',t=>{
  const d=data(t),c=d.chapters[0];c.methods='METHOD_SHOULD_HIDE';c.revisions=[{at:'old',snapshot:{name:'原章名',notes:'OLD_PERSONAL',methods:'OLD_METHOD'}}];
  const md=buildMarkdown(d,{courseId:'calculus',includeSolutions:false,includePersonal:false,includeHistory:true});
  assert.doesNotMatch(md,/METHOD_SHOULD_HIDE|解释内容|个人笔记|我的章节备注|OLD_PERSONAL|OLD_METHOD/);assert.match(md,/原章名/);
  const personal=buildMarkdown(d,{courseId:'calculus',includeSolutions:false});assert.doesNotMatch(personal,/METHOD_SHOULD_HIDE|解释内容/);assert.match(personal,/个人笔记/);
});
test('mapping does not merge equal titles across chapters or accept untrusted identifiers',()=>{
  const a={kind:'exercise',title:'例1',chapter:'第一章',startPage:1,endPage:2};assert.equal(mergeUnits([a,{...a,chapter:'第二章'}]).length,2);assert.throws(()=>validateUnits([{...a,id:'\" onclick=bad'}],[1,2]),/标识/);
});
test('adjacent independent examples with the same generic title remain separate candidates',()=>{
  const a={kind:'exercise',title:'例题',chapter:'第一章',startPage:1,endPage:1};assert.equal(mergeUnits([a,{...a,startPage:2,endPage:2}]).length,2);
});
test('knowledge history exports the complete explanation and conditions',t=>{
  const d=data(t);d.knowledge[0].revisions=[{at:'old',snapshot:{title:'旧定理',statement:'旧陈述',conditions:'旧条件',explanation:'旧直觉',connections:'旧联系',misconceptions:'旧误用'}}];const md=buildMarkdown(d,{courseId:'calculus',includeHistory:true});for(const word of ['旧定理','旧陈述','旧条件','旧直觉','旧联系','旧误用'])assert.ok(md.includes(word));
});
test('export parses Markdown headings without requiring blank lines in AI text',()=>{
  const html=renderDocument('### 第一节\n说明文字\n#### 条件\n先满足条件');assert.ok(html.includes('<h3>第一节</h3>'));assert.ok(html.includes('<h4>条件</h4>'));assert.ok(!html.includes('###'));
});
test('source images are standalone figures without invalid paragraph wrappers',()=>{
  const html=renderDocument('文字\n\n![图1](data:image/png;base64,AAAA)\n![图2](data:image/png;base64,AAAA)\n\n## 下一章');assert.equal((html.match(/<figure>/g)||[]).length,2);assert.doesNotMatch(html,/<p>\s*<figure>|<\/figure>\s*<\/p>/);
});
