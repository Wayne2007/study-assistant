const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{_electron}=require('playwright');
const {Store}=require('../src/core/store.cjs'),{markGuideSeen}=require('../src/core/guide.cjs'),{aiExercise}=require('../tests/helpers.cjs');
const root=path.resolve(__dirname,'..'),version=require('../package.json').version,dir=path.join(root,'.test-artifacts');fs.mkdirSync(dir,{recursive:true});const data=fs.mkdtempSync(path.join(dir,'study-')),store=new Store(data);
store.data.chapters=[{id:'math',name:'参数与极限',courseId:'calculus'},{id:'empty',name:'空章节',courseId:'calculus'},{id:'notes',name:'只有笔记',courseId:'calculus'}];
store.data.exercises=Array.from({length:18},(_,i)=>({...aiExercise({title:`练习 ${i+1}`,problem:`求解第 ${i+1} 题：$ax=1$。`,sourcePages:[],difficultyLevel:i%10+1,steps:[{title:'参数非零',content:String.raw`$$\begin{aligned}\because\quad &a\ne0\\\therefore\quad &x=\frac1a\end{aligned}$$`,reason:'仅在参数非零时才能两边同除以参数。'},{title:'参数为零',content:'$$a=0 \\implies 0=1$$',reason:'出现矛盾，故此分支无解。'}]}),id:`q${i}`,chapterId:'math',courseId:'calculus',included:i!==0,mastery:'new',notes:'个人理解',contentVersion:1,revisions:[],attempts:[],chats:[]}));
store.data.exercises[4].forceReview=true;
store.data.knowledge=Array.from({length:12},(_,i)=>({id:`n${i}`,chapterId:'notes',courseId:'calculus',title:`公式 ${i+1}`,kind:'formula',statement:String.raw`$$\lim_{x\to0}\frac{\sin x}{x}=1$$`,conditions:'弧度制。',explanation:'按需阅读的补充解释。',sourcePages:[]}));store.save();markGuideSeen(data);
const report={version,checks:[],errors:[],networkRequests:0};let app,page;
async function check(name,fn){await fn();report.checks.push(name);console.log('PASS',name);}
async function capture(name){await app.evaluate(async({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true}));const b=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64'));fs.writeFileSync(path.join(dir,`v${version}-study-${name}.png`),Buffer.from(b,'base64'));}
async function main(){
 app=await _electron.launch({executablePath:process.env.SHITI_PACKAGED_EXE||require('electron'),args:process.env.SHITI_PACKAGED_EXE?[]:[root],env:{...process.env,SHITI_TEST_DATA:data},timeout:60000});page=await app.firstWindow();page.on('pageerror',e=>report.errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))report.networkRequests++;});await page.waitForSelector('.paper-title');
 await check('all saved questions including formerly excluded easy questions appear; empty chapters remain hidden',async()=>{
  assert.equal(await page.locator('.exercise-card').count(),18);assert.equal(await page.locator('.chapter-link[data-id="empty"],.chapter-link[data-id="notes"]').count(),0);assert.match(await page.locator('.paper-meta .badge').innerText(),/1\/10/);
 });
 await check('inclusive numeric ranges combine with search and empty filters can be reset',async()=>{
  await page.locator('#difficulty-min').selectOption('5');await page.locator('#difficulty-max').selectOption('7');assert.equal(await page.locator('.exercise-card').count(),6);await page.locator('#search').fill('练习 15');assert.equal(await page.locator('.exercise-card').count(),1);
  await page.locator('#search').fill('不存在');assert.equal(await page.locator('.exercise-card').count(),0);await page.locator('[data-action="reset-filter"]').click();assert.equal(await page.locator('.exercise-card').count(),18);
  await page.locator('#difficulty-min').selectOption('9');await page.locator('#difficulty-max').selectOption('3');assert.equal(await page.locator('#difficulty-min').inputValue(),'3');assert.equal(await page.locator('.exercise-card').count(),2);await page.evaluate(()=>{state.difficultyMin=1;state.difficultyMax=10;render();});
 });
 await check('continuous reader shows aligned formulas and separate Chinese explanations without invalid math',async()=>{
  await page.locator('[data-mode="continuous"]').click();assert.equal(await page.locator('.reading-paper').count(),4);assert.ok(await page.locator('.step-equations .katex').count());assert.equal(await page.locator('.step-equations .katex-error').count(),0);await page.locator('.step-comment').first().scrollIntoViewIfNeeded();assert.match(await page.locator('.step-comment').first().innerText(),/参数非零/);assert.match(await page.locator('.step-equations .katex-html').first().innerText(),/∵/);await page.evaluate(()=>document.fonts.ready);await page.locator('.solution-manuscript').first().evaluate(el=>el.scrollIntoView({block:'center'}));await page.waitForTimeout(200);await capture('wide');
 });
 await check('ordinary wheel movement progresses through questions and loads following batches',async()=>{
  const main=await page.locator('#main').boundingBox();await page.mouse.move(main.x+main.width/2,main.y+main.height/2);
  await page.mouse.wheel(0,600);await page.waitForFunction(()=>document.querySelector('#main').scrollTop>100);
  // Keep the wheel over the feed; no next-page button or scripted scroll is used.
  for(let i=0;i<20 && await page.locator('.reading-paper').count()===4;i++){await page.mouse.wheel(0,1200);await page.waitForTimeout(80);}
  assert.ok(await page.locator('.reading-paper').count()>4);assert.equal(await page.locator('[data-reading-id="q0"]').count(),1);
 });
 await check('hide answers applies to current and lazily appended questions and single-question actions target the right item',async()=>{
  await page.locator('#reader-solutions').uncheck();assert.equal(await page.locator('.reader-solution:not([hidden])').count(),0);
  await page.locator('[data-action="reader-more"]').click();assert.equal(await page.locator('.reader-solution:not([hidden])').count(),0);
  await page.locator('[data-reading-id="q5"] [data-tab="edit"]').click();assert.equal(await page.locator('#exercise-edit-form [name="title"]').inputValue(),'练习 6');
  await page.locator('#exercise-edit-form [name="difficultyLevel"]').selectOption('10');await page.locator('#exercise-edit-form button[type="submit"]').click();await page.waitForFunction(()=>state.library.exercises.find(e=>e.id==='q5').difficultyLevel===10);assert.equal((await page.evaluate(()=>window.notebook.library())).exercises.find(e=>e.id==='q5').revisions.length,1);
 });
 await check('notes scroll without chapter switching and supplementary explanations expand together',async()=>{
  await page.locator('.nav [data-page="knowledge"]').click();assert.equal(await page.locator('.knowledge-item').count(),12);await page.locator('#reader-note-details').check();assert.equal(await page.locator('.knowledge-more[open]').count(),12);
  const main=await page.locator('#main').boundingBox();await page.mouse.move(main.x+main.width/2,main.y+main.height/2);await page.mouse.wheel(0,800);await page.waitForFunction(()=>document.querySelector('#main').scrollTop>100);
 });
 await check('minimum desktop width keeps formulas and commentary inside the page',async()=>{
  await page.locator('.nav [data-page="library"]').click();await page.locator('[data-mode="continuous"]').click();await page.locator('#reader-solutions').check();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1000,700));await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#main').scrollWidth<=document.querySelector('#main').clientWidth+1));assert.ok(await page.locator('.step-comment').count());await page.locator('.solution-manuscript').first().scrollIntoViewIfNeeded();await page.locator('.solution-manuscript').first().evaluate(el=>el.scrollIntoView({block:'center'}));await page.waitForTimeout(200);await capture('narrow');
 });
 await check('reading preference survives a reload without modifying learning data or making network calls',async()=>{
  await page.reload();await page.waitForSelector('.reading-paper');const d=await page.evaluate(()=>window.notebook.library());assert.equal(d.exercises.length,18);assert.equal(d.knowledge.length,12);assert.equal(d.exercises[0].included,false);assert.deepEqual(report.errors,[]);assert.equal(report.networkRequests,0);
 });
 await check('six mathematical steps stay continuous while long marginal notes cannot stretch the derivation',async()=>{
  const result=await page.evaluate(()=>{
   const e=state.library.exercises[0];const old=e.steps;e.steps=Array.from({length:6},(_,i)=>({title:`说明 ${i+1}`,content:`$$x_{${i+1}}=${i+1}$$`,reason:'依据原题条件进行运算。'}));render();
   const inspect=()=>{const flow=document.querySelector('.derivation-flow'),margin=document.querySelector('.solution-margin'),r=flow.getBoundingClientRect(),m=margin.getBoundingClientRect();return {height:r.height,right:r.right,marginLeft:m.left,headings:flow.querySelectorAll('h3,.step-title,.step-comment').length,gaps:[...flow.querySelectorAll('.derivation-line')].slice(1).map(el=>el.getBoundingClientRect().top-el.previousElementSibling.getBoundingClientRect().bottom),backgrounds:[...flow.querySelectorAll('.step-equations')].map(el=>getComputedStyle(el).backgroundColor)};};
   const before=inspect();e.steps[0].reason='这是很长的页边说明，应该只占据页边栏，不应该把中间的数学过程撑开。'.repeat(30);render();const after=inspect();e.steps=old;
   return {before,after};
  });
  assert.ok(result.before.height<400,JSON.stringify(result));assert.equal(result.after.height,result.before.height);assert.ok(result.after.marginLeft>result.after.right);assert.equal(result.before.headings,0);assert.ok(result.before.gaps.every(g=>g<=2));assert.ok(result.before.backgrounds.every(bg=>bg==='rgba(0, 0, 0, 0)'));await page.evaluate(()=>render());
 });
 await check('single-question solution also keeps annotations at the side at minimum window size',async()=>{
  await page.locator('[data-mode="single"]').click();await page.getByRole('tab',{name:'思路与推导',exact:true}).click();
  const geometry=await page.locator('.solution-manuscript').evaluate(el=>{const flow=el.querySelector('.derivation-flow').getBoundingClientRect(),aside=el.querySelector('.solution-margin').getBoundingClientRect();return {flowRight:flow.right,asideLeft:aside.left,page:document.querySelector('#main').scrollWidth,viewport:document.querySelector('#main').clientWidth};});
  assert.ok(geometry.asideLeft>geometry.flowRight);assert.ok(geometry.page<=geometry.viewport+1);await page.locator('.margin-ref').first().click();assert.equal(await page.locator('.step-comment').first().evaluate(el=>el===document.activeElement),true);await capture('single');assert.deepEqual(report.errors,[]);
 });
 await check('textbook continuity proof keeps symbols, short Chinese clauses and limit subscripts in a continuous manuscript',async()=>{
  await page.evaluate(()=>{
   const proof=String.raw`$$\begin{aligned}
&\because\ f\text{ 在 }x_0\text{ 连续},\quad \lim_{x\to x_0}f(x)=f(x_0),\\
&\text{且 }0\le\bigl||f(x)|-|f(x_0)|\bigr|\le|f(x)-f(x_0)|,\\
&\therefore\ \lim_{x\to x_0}|f(x)|=|f(x_0)|,\\
&\lim_{x\to x_0}f^2(x)=\bigl[\lim_{x\to x_0}f(x)\bigr]^2=f^2(x_0),\\
&\text{故 }|f|,\ f^2\text{ 在 }x_0\text{ 都连续}.
\end{aligned}$$`;
   document.querySelector('.solution-manuscript').outerHTML=solutionSteps({steps:[{title:'连续性与极限',content:proof,reason:'由连续性转为极限。反三角不等式与夹逼定理给出绝对值函数的极限；乘积极限法则给出平方的极限。'}],answer:'$|f|$ 与 $f^2$ 在 $x_0$ 连续。'});
  });
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1380,900));await page.evaluate(()=>document.fonts.ready);
  const manuscript=page.locator('.solution-manuscript');assert.equal(await manuscript.locator('.katex-error').count(),0);assert.equal(await manuscript.locator('.derivation-line').count(),1);
  const text=await manuscript.locator('.katex-html').first().innerText();for(const token of ['∵','∴','且','故','连续'])assert.ok(text.includes(token));
  await manuscript.scrollIntoViewIfNeeded();await capture('textbook');
 });
 console.log('Study UI checks passed:',report.checks.length);
}
main().catch(e=>{report.error=e.stack;console.error(e);process.exitCode=1;}).finally(async()=>{if(app)await app.close();fs.writeFileSync(path.join(dir,`study-${process.env.SHITI_PACKAGED_EXE?'packaged':'source'}-${version}.json`),JSON.stringify(report,null,2),'utf8');});
