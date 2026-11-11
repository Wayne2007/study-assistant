const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {execFileSync,execFile}=require('node:child_process'),{_electron}=require('playwright');
const {Store}=require('../src/core/store.cjs'),{markGuideSeen}=require('../src/core/guide.cjs');
const root=path.resolve(__dirname,'..'),version=require('../package.json').version,dir=path.join(root,'.test-artifacts');fs.mkdirSync(dir,{recursive:true});const run=fs.mkdtempSync(path.join(dir,'legacy-ppt-')),data=path.join(run,'data'),legacy=path.join(run,"旧版 课件 ' $;.PPT");new Store(data);markGuideSeen(data);
const report={version,checks:[],errors:[],networkRequests:0,fixture:'PowerPoint-generated genuine binary PPT, eight slides'};
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');let app,page,officeDone,officeRelease;
async function check(name,fn){await fn();report.checks.push(name);console.log('PASS',name);}
const library=()=>page.evaluate(()=>window.notebook.library());
async function choose(files){await app.evaluate(({dialog},filePaths)=>{dialog.showOpenDialog=async(_w,options)=>{globalThis.legacyImportExtensions=options.filters[0].extensions;return {canceled:false,filePaths};};},files);await page.getByRole('button',{name:'导入课件',exact:true}).click();await page.waitForFunction(()=>!state.busy&&!document.querySelector('.jobbar'));}
async function holdOffice(){
  const ready=path.join(run,'office-ready'),release=path.join(run,'office-release'),script=path.join(run,'hold-office.ps1');officeRelease=release;
  fs.writeFileSync(script,`param([string]$Ready,[string]$Release)\n$ErrorActionPreference='Stop'\nif(Get-Process -Name POWERPNT,wpp -ErrorAction SilentlyContinue){throw 'PowerPoint is already in use'}\n$heldApp=New-Object -ComObject PowerPoint.Application\ntry{[System.IO.File]::WriteAllText($Ready,'ready');while(-not(Test-Path -LiteralPath $Release)){Start-Sleep -Milliseconds 100}}finally{if($heldApp.Presentations.Count -eq 0){$heldApp.Quit()};[void][Runtime.InteropServices.Marshal]::ReleaseComObject($heldApp);[GC]::Collect();[GC]::WaitForPendingFinalizers()}\n`,'utf8');
  officeDone=new Promise(resolve=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,'-Ready',ready,'-Release',release],{windowsHide:true,timeout:30000},(error)=>resolve(error)));
  const until=Date.now()+15000;while(!fs.existsSync(ready)){if(Date.now()>until)throw Error('PowerPoint hold fixture did not become ready');await new Promise(r=>setTimeout(r,100));}
}
async function main(){
  execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'make-fixture.ps1'),'-OutputFile',legacy,'-Legacy'],{windowsHide:true,timeout:90000});
  assert.equal(fs.readFileSync(legacy).subarray(0,8).toString('hex'),'d0cf11e0a1b11ae1');const originalHash=hash(legacy);
  app=await _electron.launch({executablePath:process.env.SHITI_PACKAGED_EXE||require('electron'),args:process.env.SHITI_PACKAGED_EXE?[]:[root],env:{...process.env,SHITI_TEST_DATA:data},timeout:60000});page=await app.firstWindow();page.on('pageerror',e=>report.errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))report.networkRequests++;});await page.waitForSelector('.shell');
  let mid;
  await check('a genuine binary PPT imports through the real PowerPoint converter and the picker accepts all four formats',async()=>{
    await choose([legacy]);const d=await library();assert.equal(d.materials.length,1);const m=d.materials[0];mid=m.id;assert.equal(m.convertedFrom,'ppt');assert.equal(m.slides.length,8);assert.deepEqual(await app.evaluate(()=>globalThis.legacyImportExtensions),['ppt','pptx','pptm','pdf']);assert.ok(m.slides[0].text.includes('Chapter 1 - Limits'));assert.ok(m.slides[1].text.includes('higher order limit'));assert.equal(m.name,path.basename(legacy));
  });
  await check('conversion preserves the original file, stores both formats and generates all eight previews',async()=>{
    const m=(await library()).materials[0],assets=path.join(data,'materials',mid);assert.equal(hash(legacy),originalHash);assert.equal(m.hash,originalHash);assert.equal(hash(path.join(assets,m.originalFile)),originalHash);assert.equal(m.sourceFile,'source.pptx');assert.equal(fs.readFileSync(path.join(assets,m.sourceFile)).subarray(0,2).toString(),'PK');assert.ok(m.slides.every(s=>s.preview));for(const s of m.slides){const bytes=fs.readFileSync(path.join(assets,s.preview));assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.ok(bytes.length>1000);}report.originalHash=originalHash;report.firstPreview=path.join(assets,'slide-1.png');
  });
  await check('the imported PPT shows original pages inside the application without requiring AI',async()=>{
    await page.locator(`[data-action="material-source"][data-id="${mid}"]`).click();await page.locator('#source-dialog img').first().waitFor();await page.locator('#close-source').click();assert.ok((await page.locator('.materials-grid').innerText()).includes('旧版 PPT 已转换'));assert.equal(report.networkRequests,0);
  });
  await check('reimporting the same binary PPT is deduplicated before conversion and creates no extra staging folder',async()=>{
    const folders=fs.readdirSync(path.join(data,'materials')).length;await choose([legacy]);assert.equal((await library()).materials.length,1);assert.equal(fs.readdirSync(path.join(data,'materials')).length,folders);assert.ok((await page.locator('#toast').innerText()).includes('已导入'));assert.equal(hash(legacy),originalHash);
  });
  await check('a busy PowerPoint leaves its session running, cleans failed staging and still imports the next PPTX',async()=>{
    const busy=path.join(run,'busy.ppt'),modern=path.join(run,'mixed-modern.pptx');fs.writeFileSync(busy,'synthetic unique content used only to trigger busy guard');fs.copyFileSync(path.join(data,'materials',mid,'source.pptx'),modern);await holdOffice();await choose([busy,modern]);const d=await library();assert.equal(d.materials.length,2);assert.ok(d.materials.some(m=>m.name==='mixed-modern.pptx'));assert.ok(!d.materials.some(m=>m.name==='busy.ppt'));assert.equal(fs.readdirSync(path.join(data,'materials')).length,2);const toast=await page.locator('#toast').innerText();assert.ok(toast.includes('正在使用中'),toast);assert.ok(!fs.existsSync(officeRelease));fs.writeFileSync(officeRelease,'release');assert.equal(await officeDone,null);officeDone=null;
  });
  await check('cancelled import selection and the final library remain consistent without AI requests',async()=>{
    await app.evaluate(({dialog})=>{dialog.showOpenDialog=async()=>({canceled:true,filePaths:[]});});await page.getByRole('button',{name:'导入课件',exact:true}).click();await page.waitForFunction(()=>!state.busy);assert.equal((await library()).materials.length,2);assert.deepEqual(report.errors,[]);assert.equal(report.networkRequests,0);
  });
  console.log('Legacy PPT UI checks passed:',report.checks.length);
}
main().catch(error=>{report.error=error.stack;console.error(error);process.exitCode=1;}).finally(async()=>{if(officeRelease&&!fs.existsSync(officeRelease))fs.writeFileSync(officeRelease,'release');if(officeDone)await officeDone;if(app)await app.close();fs.writeFileSync(path.join(dir,`legacy-ppt-${process.env.SHITI_PACKAGED_EXE?'packaged':'source'}-${version}.json`),JSON.stringify(report,null,2),'utf8');});
