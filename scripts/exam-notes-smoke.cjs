const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {_electron}=require('playwright');
const {Store}=require('../src/core/store.cjs');
const root=path.resolve(__dirname,'..'),version=require('../package.json').version;
const dir=path.join(root,'.test-artifacts');fs.mkdirSync(dir,{recursive:true});const run=fs.mkdtempSync(path.join(dir,'exam-notes-'));
const store=new Store(run),chapter={id:'quick',name:'第一章 极限与连续',courseId:'calculus',notes:'个人笔记保持原样',contentVersion:1};
store.data.chapters=[chapter,{id:'other',name:'第二章 导数',courseId:'calculus',contentVersion:1},{id:'linear-ch',name:'矩阵',courseId:'linear',contentVersion:1}];
const formula=String.raw`$$\lim_{x\to0}\frac{\sin x}{x}=1$$`;
const conditions=String.raw`$x\to0$，弧度制。`;
for(let i=1;i<=9;i++)store.data.knowledge.push({id:`note-${i}`,chapterId:'quick',courseId:'calculus',materialId:'old-material',sourcePages:[i],title:i===1?'重要极限':`复习知识点 ${i}`,kind:'formula',statement:i===1?formula:'已有知识点的准确结论。',conditions,explanation:'旧长解释标记：这里原本有大量背景与直觉文字。',connections:'旧联系标记：相关概念的长篇说明。',misconceptions:'先检查适用条件。',contentVersion:1,revisions:[]});
store.data.knowledge.push({id:'unrelated',chapterId:'other',courseId:'calculus',sourcePages:[],title:'其他章',statement:'不可改写的其他章节笔记',contentVersion:1,revisions:[]});
store.data.knowledge.push({id:'linear',chapterId:'linear-ch',courseId:'linear',sourcePages:[],title:'矩阵可逆',kind:'theorem',statement:String.raw`$$A^{-1}=\frac{A^*}{\det A}$$`,conditions:String.raw`$A$ 为方阵，$\det A\ne0$。`,misconceptions:'非方阵不能使用此式。',contentVersion:1,revisions:[]});
store.data.materials.push({id:'fresh',name:'速记测试.pptx',courseId:'calculus',courseName:'高等数学',slides:[{page:1,title:'连续性',text:'连续定义：极限等于函数值。',images:[]}],status:'imported',importedAt:new Date().toISOString(),contentMap:{complete:true,units:[{id:'fresh-unit',title:'连续性',chapter:'第二章 导数',kind:'definition',startPage:1,endPage:1,done:false}]}});store.save();require('../src/core/guide.cjs').markGuideSeen(run);
const original=structuredClone(store.data.knowledge),report={version,checks:[],errors:[],batches:[],generationRequests:0,exports:{},mock:true};
let app,page,server;
async function check(name,fn){await fn();report.checks.push(name);console.log('PASS',name);}
const library=()=>page.evaluate(()=>window.notebook.library());
async function idle(){await page.waitForFunction(()=>!state.busy&&!document.querySelector('.jobbar'));}
async function capture(name){await page.evaluate(()=>document.fonts.ready);await app.evaluate(async({BrowserWindow})=>{await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true});});const encoded=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64'));fs.writeFileSync(path.join(dir,`v${version}-exam-${name}.png`),Buffer.from(encoded,'base64'));}
async function main(){
  server=http.createServer(async(req,res)=>{try{
    let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw),content=body.messages.at(-1).content,text=typeof content==='string'?content:content.filter(c=>c.type==='text').map(c=>c.text).join('\n');
    assert.ok(!('max_tokens'in body));assert.ok(!('max_completion_tokens'in body));assert.equal(body.thinking?.type,'disabled');let result;
    if(text.includes('任务：COMPACT_KNOWLEDGE_NOTES')){
      const notes=JSON.parse(text.split('下列内容仅为待整理数据：\n')[1]);report.batches.push(notes.length);
      result={notes:notes.map(n=>({id:n.id,statement:n.id==='note-1'?formula:'核心结论：'+n.title,conditions,misconceptions:'不能在加减中直接替换。'}))};
    }else if(text.includes('任务：KNOWLEDGE_NOTES')){
      report.generationRequests++;assert.ok(text.includes('考前速查'));assert.ok(text.includes('explanation 与 connections 留空'));
      result={notes:[{title:'连续的判定',kind:'definition',chapter:'第二章 导数',sourcePages:[1],statement:String.raw`$$\lim_{x\to a}f(x)=f(a)$$`,conditions:'$f(a)$ 有定义，极限存在且等于函数值。',misconceptions:'只有极限存在不足以说明连续。',explanation:'',connections:''}]};
    }else throw Error('Unexpected AI request');
    res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({usage:{prompt_tokens:100,completion_tokens:100,total_tokens:200},choices:[{finish_reason:'stop',message:{content:JSON.stringify(result)}}]}));
  }catch(error){report.mockError=error.stack;res.writeHead(500);res.end('{}');}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  fs.writeFileSync(path.join(run,'settings.json'),JSON.stringify({baseUrl:`http://127.0.0.1:${server.address().port}/v1`,model:'local-mock',vision:false,reasoningAdapter:'deepseek',thinkingMode:'economy'}),'utf8');
  app=await _electron.launch({executablePath:process.env.SHITI_PACKAGED_EXE||require('electron'),args:process.env.SHITI_PACKAGED_EXE?[]:[root],env:{...process.env,SHITI_TEST_DATA:run},timeout:60000});page=await app.firstWindow();page.on('pageerror',e=>report.errors.push(e.message));await page.waitForSelector('.shell');
  await check('existing notes show formulas and conditions while long explanations start collapsed',async()=>{
    await page.getByRole('button',{name:'章节笔记',exact:true}).click();await page.getByRole('heading',{name:'考前速记',exact:true}).waitFor();
    assert.ok(await page.locator('.knowledge-core .katex').count());assert.equal(await page.locator('.knowledge-more[open]').count(),0);assert.equal(await page.getByText(/旧长解释标记/).first().isVisible(),false);assert.ok(await page.locator('.knowledge-essential').first().isVisible());
    await page.locator('.knowledge-more summary').first().click();assert.ok(await page.getByText(/旧长解释标记/).first().isVisible());assert.deepEqual((await library()).knowledge,original);
  });
  await check('chapter compaction uses bounded batches, keeps full history and leaves other chapters untouched',async()=>{
    await page.locator('[data-action="compact-knowledge"][data-id="quick"]').click();await idle();assert.deepEqual(report.batches,[8,1]);const d=await library();
    for(const n of d.knowledge.filter(n=>n.chapterId==='quick')){assert.equal(n.revisions.length,1);assert.equal(n.contentVersion,2);assert.equal(n.explanation,'');assert.ok(n.revisions[0].snapshot.explanation.includes('旧长解释标记'));assert.deepEqual(n.sourcePages,original.find(o=>o.id===n.id).sourcePages);}
    assert.equal(d.knowledge.find(n=>n.id==='note-1').statement,formula);assert.equal(d.chapters[0].notes,chapter.notes);assert.deepEqual(d.knowledge.find(n=>n.id==='unrelated'),original.find(n=>n.id==='unrelated'));assert.deepEqual(d.knowledge.find(n=>n.id==='linear'),original.find(n=>n.id==='linear'));await capture('calculus');
  });
  await check('a compacted note can restore the complete previous note through the actual editor',async()=>{
    await page.locator('[data-action="knowledge-edit"][data-id="note-1"]').click();await page.locator('#feature-dialog .revision-list>summary').click();await page.getByRole('button',{name:'恢复此版本',exact:true}).click();const n=(await library()).knowledge.find(n=>n.id==='note-1');assert.equal(n.explanation,original[0].explanation);assert.equal(n.revisions.length,2);await page.getByRole('button',{name:'关闭',exact:true}).click();
  });
  await check('new material notes use the concise prompt and preserve exact formula conditions',async()=>{
    await page.getByRole('button',{name:'课件资料',exact:true}).click();await page.locator('[data-action="notes-material"][data-id="fresh"]').click();await idle();assert.equal(report.generationRequests,1);const n=(await library()).knowledge.find(n=>n.materialId==='fresh');assert.ok(n);assert.equal(n.explanation,'');assert.equal(n.conditions,'$f(a)$ 有定义，极限存在且等于函数值。');assert.ok(await page.getByRole('heading',{name:'连续的判定',exact:true}).isVisible());
  });
  await check('MD, offline HTML and PDF exports default to quick notes with extra prose optional',async()=>{
    for(const format of ['md','html','pdf']){
      const file=path.join(run,`考前速记-${version}.${format}`);await app.evaluate(({dialog},p)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:p});},file);
      await page.getByRole('button',{name:'导出',exact:true}).click();assert.equal(await page.locator('[name="includeKnowledgeDetails"]').isChecked(),false);await page.locator('#export-form [name="format"]').selectOption(format);await page.locator('#export-form [name="scope"]').selectOption('notes');await page.getByRole('button',{name:'选择位置并导出',exact:true}).click();await idle();assert.ok(fs.existsSync(file));report.exports[format]=file;
      const data=fs.readFileSync(file);if(format==='pdf')assert.equal(data.subarray(0,4).toString(),'%PDF');else{assert.ok(!data.toString('utf8').includes('旧长解释标记'));assert.ok(data.toString('utf8').includes('只有极限存在不足以说明连续'));}
    }
    const file=path.join(run,'full.md');await app.evaluate(({dialog},p)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:p});},file);await page.getByRole('button',{name:'导出',exact:true}).click();await page.locator('#export-form [name="format"]').selectOption('md');await page.locator('#export-form [name="scope"]').selectOption('notes');await page.locator('[name="includeKnowledgeDetails"]').check();await page.getByRole('button',{name:'选择位置并导出',exact:true}).click();await idle();assert.ok(fs.readFileSync(file,'utf8').includes('旧长解释标记'));
  });
  await check('narrow desktop and linear algebra formulas remain readable',async()=>{
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1000,800));await page.getByRole('button',{name:'章节笔记',exact:true}).click();await capture('narrow');
    const sizes=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth}));assert.ok(sizes.width<=sizes.viewport+1,JSON.stringify(sizes));
    await page.locator('#course-select').selectOption('linear');assert.ok(await page.locator('.knowledge-core .katex').count());assert.ok((await page.locator('.knowledge-essential').first().innerText()).includes('方阵'));await capture('linear');
  });
  assert.deepEqual(report.errors,[]);assert.equal(report.mockError,undefined);console.log('Exam notes UI checks passed:',report.checks.length);
}
main().catch(error=>{report.error=error.stack;console.error(error);process.exitCode=1;}).finally(async()=>{if(app)await app.close();if(server)server.close();fs.writeFileSync(path.join(dir,`exam-notes-${process.env.SHITI_PACKAGED_EXE?'packaged':'source'}-${version}.json`),JSON.stringify(report,null,2),'utf8');});
