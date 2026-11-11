const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),http=require('node:http');
const {_electron}=require('playwright'),{Store}=require('../src/core/store.cjs'),{markGuideSeen}=require('../src/core/guide.cjs'),{aiExercise}=require('../tests/helpers.cjs');
const root=path.resolve(__dirname,'..'),version=require('../package.json').version,dir=path.join(root,'.test-artifacts'),fixtures=path.join(dir,'pdf-fixtures-0.2.7');
fs.mkdirSync(dir,{recursive:true});const data=fs.mkdtempSync(path.join(dir,'pdf-import-'));new Store(data);markGuideSeen(data);
const report={version,data,checks:[],errors:[],requests:[],rendererErrors:[]};let app,page,server;
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const library=()=>page.evaluate(()=>window.notebook.library());
async function check(name,fn){await fn();report.checks.push(name);console.log('PASS',name);}
async function choose(names,wait=true){
  await app.evaluate(({dialog},files)=>{dialog.showOpenDialog=async(_w,options)=>{globalThis.pdfImportExtensions=options.filters[0].extensions;return {canceled:false,filePaths:files};};},names.map(n=>path.join(fixtures,n)));
  await page.getByRole('button',{name:'导入课件',exact:true}).click();
  if(wait)await page.waitForFunction(()=>!state.busy&&!document.querySelector('.jobbar'),null,{timeout:90000});
}
async function call(channel,...args){return page.evaluate(async({channel,args})=>{try{return {ok:true,data:await window.notebook[channel](...args)};}catch(e){return {ok:false,error:e.message};}},{channel,args});}
function mockServer(){
  server=http.createServer(async(req,res)=>{try{
    const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=JSON.parse(Buffer.concat(chunks)),text=body.messages.map(m=>typeof m.content==='string'?m.content:m.content.filter(c=>c.type==='text').map(c=>c.text).join('\n')).join('\n');
    const images=body.messages.flatMap(m=>Array.isArray(m.content)?m.content.filter(c=>c.type==='image_url'):[]).map(c=>crypto.createHash('sha256').update(Buffer.from(c.image_url.url.split(',')[1],'base64')).digest('hex'));
    const kind=text.includes('任务：CONTENT_MAP')?'map':text.includes('任务：COMPLETE_EXERCISE')?'exercise':'summary';report.requests.push({kind,images});
    let content=kind==='map'?JSON.stringify({units:[{kind:'exercise',title:'三阶抵消极限',chapter:'第一章 极限',startPage:1,endPage:2,uncertainty:''}]}):kind==='exercise'?JSON.stringify({exercises:[aiExercise({title:'三阶抵消极限',chapter:'第一章 极限',problem:'求 $\\lim_{x\\to0}\\frac{\\sin x-x}{x^3}$，实变量、弧度制。',answer:'$-\\frac16$',approach:'分子一阶项抵消，使用三阶泰勒公式。',steps:[{title:'三阶展开',content:'$\\sin x=x-x^3/6+o(x^3)$。',reason:'正弦函数在零点附近可作三阶泰勒展开。'},{title:'代入并约去因子',content:'$(\\sin x-x)/x^3=-1/6+o(1)\\to-1/6$。',reason:'去心邻域内 $x\\ne0$，余项除以 $x^3$ 后趋于零。'}],method:'先判断抵消阶数，再展开到首个非零项。'})]}):'分子出现一阶抵消时，展开至三阶；在去心邻域约分，参考三阶抵消极限。';
    res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({choices:[{message:{content},finish_reason:'stop'}],usage:{prompt_tokens:20,completion_tokens:30,total_tokens:50}}));
  }catch(e){res.writeHead(500);res.end(e.message);}});
  return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(`http://127.0.0.1:${server.address().port}/v1`)));
}
async function main(){
  assert.ok(fs.existsSync(path.join(fixtures,'lecture.pdf')),'Generate the PDF fixtures first; see README.');const originalHash=hash(path.join(fixtures,'lecture.pdf'));
  app=await _electron.launch({executablePath:process.env.SHITI_PACKAGED_EXE||require('electron'),args:process.env.SHITI_PACKAGED_EXE?[]:[root],env:{...process.env,SHITI_TEST_DATA:data},timeout:60000});page=await app.firstWindow();page.setDefaultTimeout(20000);page.on('pageerror',e=>report.errors.push(e.message));await page.waitForSelector('.shell');
  await app.evaluate(({app,session})=>{globalThis.pdfDiagnostics=[];globalThis.pdfExternalRequests=[];session.defaultSession.webRequest.onBeforeRequest((details,callback)=>{const external=/^https?:/.test(details.url)&&new URL(details.url).hostname!=='127.0.0.1';if(external)globalThis.pdfExternalRequests.push(details.url);callback({cancel:external});});app.on('browser-window-created',(_event,w)=>{w.webContents.on('console-message',(_e,details,message)=>{if(typeof details==='object'){if(['error','warning'].includes(details.level))globalThis.pdfDiagnostics.push(details.message);}else if(details>=2)globalThis.pdfDiagnostics.push(message);});w.webContents.on('did-fail-load',(_e,code,message)=>globalThis.pdfDiagnostics.push(`${code}: ${message}`));});});
  let mid,scan;
  await check('text PDF imports locally with Chinese text, ordered pages and complete PNG previews',async()=>{
    await choose(['lecture.pdf']);const d=await library();assert.equal(d.materials.length,1,await page.locator('#toast').innerText());const m=d.materials[0];mid=m.id;assert.equal(m.type,'pdf');assert.equal(m.sourceFile,'source.pdf');assert.deepEqual(m.slides.map(s=>s.page),[1,2]);assert.ok(m.slides[0].text.includes('第一章'));assert.ok(m.slides[1].text.includes('Answer: -1/6'));assert.equal(m.scannedPages,0);assert.deepEqual(await app.evaluate(()=>globalThis.pdfImportExtensions),['ppt','pptx','pptm','pdf']);
    for(const s of m.slides){const file=path.join(data,'materials',mid,s.preview),png=fs.readFileSync(file);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.ok(png.length>1000);}report.textPreview=path.join(data,'materials',mid,'slide-1.png');assert.equal(hash(path.join(data,'materials',mid,'source.pdf')),originalHash);assert.equal(hash(path.join(fixtures,'lecture.pdf')),originalHash);
  });
  await check('original PDF pages display inside the app with accurate source labels',async()=>{
    await page.locator(`[data-action="material-source"][data-id="${mid}"]`).click();await page.locator('#source-dialog img').first().waitFor();assert.match(await page.locator('#source-dialog .source-caption').innerText(),/PDF 完整原页/);await page.locator('#source-dialog [data-action="source-next"]').click();await page.waitForFunction(()=>document.querySelector('#source-dialog .source-nav').innerText.includes('2 / 2'));await page.locator('#close-source').click();
  });
  await check('duplicate PDFs are detected before creating any additional staging directory',async()=>{await choose(['lecture.pdf']);assert.equal((await library()).materials.length,1);assert.equal(fs.readdirSync(path.join(data,'materials')).length,1);assert.match(await page.locator('#toast').innerText(),/已导入/);});
  await check('password, invalid and 501-page PDFs fail clearly while the following scan still imports',async()=>{
    await choose(['locked.pdf','invalid.pdf','overlimit.pdf','scan.pdf']);const d=await library();assert.equal(d.materials.length,2);scan=d.materials.find(m=>m.name==='scan.pdf');assert.ok(scan);assert.equal(scan.slides[0].text,'');assert.equal(scan.scannedPages,1);assert.ok(scan.slides[0].preview);assert.equal(fs.readdirSync(path.join(data,'materials')).length,2);const toast=await page.locator('#toast').innerText();assert.match(toast,/密码/);assert.match(toast,/损坏|有效的 PDF/);assert.match(toast,/500/);report.scanPreview=path.join(data,'materials',scan.id,'slide-1.png');
  });
  await check('cancelling during page rendering removes partial files and destroys the hidden PDF window',async()=>{
    await page.evaluate(()=>{window.pdfCancelObserved=false;const off=window.notebook.onProgress(value=>{if(value.message?.includes('PDF 原页 1/40')){window.pdfCancelObserved=true;document.querySelector('[data-action="cancel"]').click();off();}});});await choose(['long.pdf']);assert.equal(await page.evaluate(()=>window.pdfCancelObserved),true);assert.equal((await library()).materials.length,2);assert.equal(fs.readdirSync(path.join(data,'materials')).length,2);assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length),1);
  });
  const baseUrl=await mockServer();
  await check('PDF analysis and manual range detection reject text-only mode before any paid request',async()=>{
    assert.equal((await call('settings-save',{baseUrl,model:'local-test-vision',vision:false})).ok,true);
    for(const channel of ['analyze','content-map','notes-material']){const r=await call(channel,mid);assert.equal(r.ok,false);assert.match(r.error,/视觉/);}assert.equal(report.requests.length,0);
  });
  await check('cross-page PDF analysis sends both original images and saves one complete explained exercise',async()=>{
    assert.equal((await call('settings-save',{baseUrl,model:'local-test-vision',vision:true})).ok,true);const result=await call('analyze',mid);assert.equal(result.ok,true,result.error);const d=await library(),ex=d.exercises.filter(e=>e.materialId===mid);assert.equal(ex.length,1);assert.deepEqual(ex[0].sourcePages,[1,2]);assert.equal(ex[0].steps.length,2);assert.equal(ex[0].answer,'$-\\frac16$');assert.equal(d.materials.find(m=>m.id===mid).status,'ready');
    const expected=[1,2].map(p=>hash(path.join(data,'materials',mid,`slide-${p}.png`)));assert.deepEqual(report.requests.map(r=>r.kind),['map','exercise','summary']);for(const req of report.requests.filter(r=>r.kind!=='summary'))assert.deepEqual(req.images,expected);
    const {analysisMessage}=require('../src/core/ai.cjs');assert.equal(analysisMessage(scan,scan.slides,path.join(data,'materials',scan.id),{vision:true}).content.filter(c=>c.type==='image_url').length,1);
  });
  await check('missing original images fail before a request and regenerate without Office or losing exercises',async()=>{
    const file=path.join(data,'materials',mid,'slide-1.png'),backup=file+'.test-backup';fs.renameSync(file,backup);try{const r=await call('deepen-exercise',(await library()).exercises[0].id);assert.equal(r.ok,false);assert.match(r.error,/预览/);assert.equal(report.requests.length,3);await page.locator(`[data-action="render-material"][data-id="${mid}"]`).click();await page.waitForFunction(()=>!state.busy&&!document.querySelector('.jobbar'));assert.ok(fs.existsSync(file));assert.match(await page.locator('#toast').innerText(),/2.*页/);assert.equal((await library()).exercises.length,1);assert.equal(hash(path.join(data,'materials',mid,'source.pdf')),originalHash);}finally{fs.unlinkSync(backup);}
  });
  await check('the narrow desktop retains recovery controls, without external requests or leaked windows',async()=>{
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1000,700));assert.ok(await page.locator(`[data-action="render-material"][data-id="${mid}"]`).isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.evaluate(()=>document.fonts.ready);
    await app.evaluate(async({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true}));const png=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64'));report.interfacePreview=path.join(dir,`v${version}-pdf-${process.env.SHITI_PACKAGED_EXE?'packaged':'source'}.png`);fs.writeFileSync(report.interfacePreview,Buffer.from(png,'base64'));
    assert.deepEqual(report.errors,[]);assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length),1);report.rendererErrors=await app.evaluate(()=>globalThis.pdfDiagnostics);report.externalRequests=await app.evaluate(()=>globalThis.pdfExternalRequests);assert.deepEqual(report.rendererErrors,[]);assert.deepEqual(report.externalRequests,[]);
  });
  console.log('PDF UI checks passed:',report.checks.length);
}
main().catch(e=>{report.error=e.stack;console.error(e);process.exitCode=1;}).finally(async()=>{if(app){try{await call('cancel');report.rendererErrors=await app.evaluate(()=>globalThis.pdfDiagnostics);}catch{}await app.close();}if(server)await new Promise(r=>server.close(r));fs.writeFileSync(path.join(dir,`pdf-import-${process.env.SHITI_PACKAGED_EXE?'packaged':'source'}-${version}.json`),JSON.stringify(report,null,2),'utf8');});
