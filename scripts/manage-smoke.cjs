const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{_electron}=require('playwright');
const {Store}=require('../src/core/store.cjs'),{markGuideSeen}=require('../src/core/guide.cjs'),{aiExercise}=require('../tests/helpers.cjs');
const root=path.resolve(__dirname,'..'),version=require('../package.json').version,out=path.join(root,'.test-artifacts');fs.mkdirSync(out,{recursive:true});
const data=fs.mkdtempSync(path.join(out,'manage-ui-')),store=new Store(data);
store.data.chapters=[{id:'c',courseId:'calculus',name:'极限',notes:'个人章节笔记',contentVersion:1}];
store.data.materials=[{id:'m',courseId:'calculus',name:'合成测试课件',type:'pptx',sourceFile:'source.pptx',importedAt:new Date().toISOString(),status:'ready',slides:[{page:1,text:'例题：求极限；定理：极限法则',title:'极限',images:[],notes:''}],contentMap:{complete:true,fullDone:true,notesDone:true,units:[{id:'u',kind:'exercise',chapter:'极限',title:'求极限',startPage:1,endPage:1,done:true},{id:'n',kind:'theorem',chapter:'极限',title:'极限法则',startPage:1,endPage:1,done:true}]}}];
store.data.exercises=[{...aiExercise({title:'求极限',chapter:'极限',sourcePages:[1],difficultyLevel:5}),id:'q',materialId:'m',unitId:'u',courseId:'calculus',chapterId:'c',included:true,notes:'保留我的笔记',selfAnswer:'保留我的作答',chats:[{question:'原追问',answer:'原回答'}],attempts:[{result:'independent'}],review:{streak:2},contentVersion:1,revisions:[],mastery:'new'}];
store.data.knowledge=[{id:'k',materialId:'m',unitId:'n',chapterId:'c',courseId:'calculus',title:'极限法则',kind:'theorem',statement:'$a=b$',conditions:'原条件',sourcePages:[1],contentVersion:1,revisions:[]}];store.save();markGuideSeen(data);
const report={version,checks:[],errors:[],requests:0};let app,page,server,fail=false;
const exercise=aiExercise({title:'求极限',chapter:'极限',sourcePages:[1],difficultyLevel:5,steps:[{title:'连续性',content:String.raw`$$\because\ f\text{ 连续},\quad\therefore\ \lim_{x\to0}f(x)=f(0).$$`,reason:'按定义计算。'}]});
const note={title:'极限法则',kind:'theorem',sourcePages:[1],statement:'$$\\lim_{x\\to0}x=0$$',conditions:'实变量',misconceptions:'注意趋近点'};
async function check(name,fn){await fn();report.checks.push(name);console.log('PASS',name);}
const library=()=>page.evaluate(()=>window.notebook.library());
async function nav(name){await page.locator(`.nav [data-page="${name}"]`).click();}
async function confirm(){await page.locator('#manage-dialog [data-action="manage-apply"]').click();await page.waitForFunction(()=>!document.querySelector('#manage-dialog').open&&!state.busy);}
async function capture(name){await page.evaluate(()=>document.fonts.ready);const b=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64'));fs.writeFileSync(path.join(out,`v${version}-manage-${name}.png`),Buffer.from(b,'base64'));}
async function main(){
 server=http.createServer(async(req,res)=>{let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw),text=body.messages.at(-1).content,question=typeof text==='string'?text:text[0].text;report.requests++;res.setHeader('Content-Type','application/json');
  if(fail){res.statusCode=503;res.end(JSON.stringify({error:'Synthetic service failure'}));return;}
  let content;if(question.includes('KNOWLEDGE_NOTES'))content=JSON.stringify({notes:[note]});else if(question.includes('exercises')||question.includes('EXERCISE'))content=JSON.stringify({exercises:[exercise]});else content='从连续性入手，检查极限条件。';res.end(JSON.stringify({choices:[{message:{content},finish_reason:'stop'}],usage:{prompt_tokens:10,completion_tokens:10,total_tokens:20}}));
 });await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 app=await _electron.launch({executablePath:process.env.SHITI_PACKAGED_EXE||require('electron'),args:process.env.SHITI_PACKAGED_EXE?[]:[root],env:{...process.env,SHITI_TEST_DATA:data},timeout:60000});page=await app.firstWindow();page.on('pageerror',e=>report.errors.push(e.message));await page.waitForSelector('.paper-title');
 await page.evaluate(async baseUrl=>{state.settings=await window.notebook['settings-save']({baseUrl,model:'synthetic-test',vision:false,tokenNotifyStep:50000});render();},`http://127.0.0.1:${server.address().port}/v1`);
 await check('completed material exposes regeneration and deletion, and confirmation defaults to cancel',async()=>{
  await nav('materials');assert.equal(await page.locator('[data-action="regenerate-material"]').count(),1);assert.equal(await page.locator('[data-action="delete-content"][data-kind="material"]').count(),1);
  await page.locator('[data-action="delete-content"][data-kind="material"]').click();assert.match(await page.locator('#manage-dialog').innerText(),/1 道题、1 条笔记/);assert.equal(await page.locator('[data-action="manage-cancel"]').evaluate(el=>el===document.activeElement),true);await capture('delete-confirmation');await page.keyboard.press('Escape');assert.equal((await library()).materials.length,1);
 });
 await check('whole-material regeneration replaces original items, keeps personal data and records revisions without duplicates',async()=>{
  await page.locator('[data-action="regenerate-material"]').click();assert.match(await page.locator('#manage-dialog').innerText(),/可能产生费用/);await confirm();const d=await library();assert.equal(d.exercises.length,1);assert.equal(d.knowledge.length,1);assert.equal(d.exercises[0].id,'q');assert.equal(d.exercises[0].notes,'保留我的笔记');assert.equal(d.exercises[0].selfAnswer,'保留我的作答');assert.equal(d.exercises[0].attempts.length,1);assert.equal(d.exercises[0].chats.length,1);assert.equal(d.exercises[0].review.streak,2);assert.ok(d.exercises[0].revisions.length);assert.ok(d.knowledge[0].revisions.length);assert.equal(d.materials[0].contentMap.fullDone,true);
 });
 await check('per-question regeneration makes a fresh request and service failure leaves the old content intact',async()=>{
  await nav('library');const before=(await library()).exercises[0];const requests=report.requests;await page.locator('[data-action="regenerate-exercise"]').click();await confirm();assert.ok(report.requests>requests);const success=(await library()).exercises[0];assert.equal(success.problem,before.problem);assert.equal(success.notes,before.notes);
  fail=true;await page.locator('[data-action="regenerate-exercise"]').click();await confirm();fail=false;assert.deepEqual((await library()).exercises[0],success);assert.match(await page.locator('#toast').innerText(),/503/);
 });
 await check('notes support individual and chapter regeneration and deletion with complete restoration',async()=>{
  await nav('knowledge');await page.locator('[data-action="regenerate-knowledge"]').click();await confirm();await page.locator('[data-action="regenerate-chapter-notes"]').click();await confirm();assert.equal((await library()).knowledge.length,1);
  await page.locator('[data-action="delete-content"][data-kind="knowledge"]').click();await confirm();assert.equal((await library()).knowledge.length,0);await page.locator('[data-action="open-trash"]').click();await page.locator('[data-action="restore-trash"]').click();await page.waitForFunction(()=>state.library.knowledge.length===1);await page.locator('[data-action="manage-cancel"]').click();
 });
 await check('deleting a question hides it, full-material regeneration does not resurrect it, and restoration keeps review data',async()=>{
  await nav('library');await page.locator('[data-action="delete-content"][data-kind="exercise"]').click();await confirm();assert.equal((await library()).exercises.length,0);
  await nav('materials');await page.locator('[data-action="regenerate-material"]').click();await confirm();assert.equal((await library()).exercises.length,0);
  await page.locator('[data-action="open-trash"]').click();await page.locator('[data-action="restore-trash"]').click();await page.waitForFunction(()=>state.library.exercises.length===1);assert.equal((await library()).exercises[0].attempts.length,1);await page.locator('[data-action="manage-cancel"]').click();
 });
 await check('chapter deletion cascades through questions and notes while preserving source material, with restoration from the bin',async()=>{
  await nav('knowledge');await page.evaluate(()=>{state.chapter='c';render();});await page.getByRole('button',{name:'管理章节',exact:true}).click();await page.locator('.chapter-manager-row [data-action="delete-content"][data-kind="chapter"]').click();await confirm();let d=await library();assert.equal(d.chapters.length,0);assert.equal(d.exercises.length,0);assert.equal(d.knowledge.length,0);assert.equal(d.materials.length,1);assert.equal(await page.evaluate(()=>state.chapter),'all');
  await page.locator('[data-action="open-trash"]').click();await page.locator('[data-action="restore-trash"]').click();await page.waitForFunction(()=>state.library.chapters.length===1);await page.locator('[data-action="manage-cancel"]').click();
 });
 await check('material deletion survives a reload and restoration recovers related records',async()=>{
  await nav('materials');await page.locator('[data-action="delete-content"][data-kind="material"]').click();await confirm();assert.equal((await library()).materials.length,0);await page.reload();await page.waitForSelector('[data-action="open-trash"]');await page.locator('[data-action="open-trash"]').click();await page.locator('[data-action="restore-trash"]').click();await page.waitForFunction(()=>state.library.materials.length===1);await capture('recycle-bin');await page.locator('[data-action="manage-cancel"]').click();assert.equal((await library()).exercises[0].notes,'保留我的笔记');
 });
 await check('minimum desktop width keeps management buttons inside the page and has no renderer errors',async()=>{
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1000,700));await nav('library');assert.ok(await page.evaluate(()=>document.querySelector('#main').scrollWidth<=document.querySelector('#main').clientWidth+1));await capture('narrow');assert.deepEqual(report.errors,[]);
 });
 console.log('Management UI checks passed:',report.checks.length);
}
main().catch(e=>{console.error(e);report.error=e.stack;process.exitCode=1;}).finally(async()=>{if(app)await app.close();if(server)await new Promise(resolve=>server.close(resolve));fs.writeFileSync(path.join(out,`manage-${process.env.SHITI_PACKAGED_EXE?'packaged':'source'}-${version}.json`),JSON.stringify(report,null,2),'utf8');});
