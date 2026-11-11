const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{_electron}=require('playwright');
const {Store}=require('../src/core/store.cjs');
const root=path.resolve(__dirname,'..'),version=require('../package.json').version,dir=path.join(root,'.test-artifacts');fs.mkdirSync(dir,{recursive:true});const data=fs.mkdtempSync(path.join(dir,'user-guide-'));new Store(data);
const report={version,checks:[],errors:[],networkRequests:0};let app,page;
const launch=()=>_electron.launch({executablePath:process.env.SHITI_PACKAGED_EXE||require('electron'),args:process.env.SHITI_PACKAGED_EXE?[]:[root],env:{...process.env,SHITI_TEST_DATA:data},timeout:60000});
async function start(){app=await launch();page=await app.firstWindow();page.on('pageerror',e=>report.errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))report.networkRequests++;});await page.waitForSelector('.shell');}
async function check(name,fn){await fn();report.checks.push(name);console.log('PASS',name);}
const library=()=>page.evaluate(()=>window.notebook.library());
async function capture(name){await page.evaluate(()=>document.fonts.ready);await app.evaluate(async({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true}));const encoded=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64'));fs.writeFileSync(path.join(dir,`v${version}-guide-${name}.png`),Buffer.from(encoded,'base64'));}
async function main(){
  await start();
  await check('a clean first launch automatically displays the complete guide without sample data or AI calls',async()=>{
    await page.locator('#guide-dialog').waitFor({state:'visible'});assert.equal(await page.locator('#guide-copy h3').count(),7);for(const key of ['materials','chapters','exercises','knowledge','similarGroups'])assert.equal((await library())[key].length,0);assert.equal(await page.evaluate(()=>typeof window.notebook.demo),'undefined');assert.equal(await page.locator('[data-action="demo"]').count(),0);assert.equal(report.networkRequests,0);await capture('first');
  });
  await check('the minimum desktop size keeps the guide readable, scrollable and its controls visible',async()=>{
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1000,700));const sizes=await page.evaluate(()=>{const d=document.querySelector('#guide-dialog').getBoundingClientRect(),b=document.querySelector('#guide-copy'),f=document.querySelector('.guide-footer').getBoundingClientRect();return {top:d.top,bottom:d.bottom,height:innerHeight,width:innerWidth,docWidth:document.documentElement.scrollWidth,footerBottom:f.bottom,scroll:b.scrollHeight,client:b.clientHeight};});assert.ok(sizes.top>=0&&sizes.bottom<=sizes.height+1,JSON.stringify(sizes));assert.ok(sizes.docWidth<=sizes.width+1);assert.ok(sizes.footerBottom<=sizes.height);assert.ok(sizes.scroll>sizes.client);await page.locator('#guide-copy').evaluate(n=>n.scrollTop=n.scrollHeight);assert.ok(await page.getByRole('button',{name:'开始使用',exact:true}).isVisible());await capture('narrow');
  });
  await check('guide keyboard input does not open background application menus and start remembers the dismissal',async()=>{
    await page.keyboard.press('Alt+v');assert.equal(await page.locator('[data-window-menu="view"]').getAttribute('aria-expanded'),'false');await page.getByRole('button',{name:'开始使用',exact:true}).click();await page.locator('#guide-dialog').waitFor({state:'hidden'});assert.equal(JSON.parse(fs.readFileSync(path.join(data,'guide-state.json'),'utf8')).seenVersion,1);assert.ok(await page.getByRole('heading',{name:'从老师的一份课件开始',exact:true}).isVisible());assert.equal((await library()).exercises.length,0);
  });
  await check('help stays available and the setup action navigates without configuring or charging anything',async()=>{
    await page.locator('.side-footer [data-action="open-guide"]').click();await page.getByRole('button',{name:'去配置 AI',exact:true}).click();await page.locator('#settings-form').waitFor();assert.equal(await page.locator('#base-url').inputValue(),'');assert.equal(await page.locator('#model-name').inputValue(),'');assert.ok(!fs.existsSync(path.join(data,'settings.json')));assert.equal(report.networkRequests,0);
    await page.locator('.side-footer [data-action="open-guide"]').click();await page.keyboard.press('Escape');await page.locator('#guide-dialog').waitFor({state:'hidden'});
  });
  await check('restart retains an empty library and does not automatically repeat the acknowledged guide',async()=>{
    await app.close();app=null;await start();assert.equal(await page.locator('#guide-dialog').isVisible(),false);for(const key of ['materials','chapters','exercises','knowledge','similarGroups'])assert.equal((await library())[key].length,0);assert.equal(await page.locator('[data-action="demo"]').count(),0);
  });
  await check('corrupt guide preferences show the guide again and can be repaired by closing it',async()=>{
    await app.close();app=null;fs.writeFileSync(path.join(data,'guide-state.json'),'broken');await start();await page.locator('#guide-dialog').waitFor({state:'visible'});await page.getByRole('button',{name:'关闭使用指南',exact:true}).click();await page.locator('#guide-dialog').waitFor({state:'hidden'});assert.equal(JSON.parse(fs.readFileSync(path.join(data,'guide-state.json'),'utf8')).seenVersion,1);
  });
  await check('the running program bundles the guide and excludes the former demo module',async()=>{
    const base=await app.evaluate(({app})=>app.getAppPath());let bundled;if(base.endsWith('.asar')){const asar=await import('@electron/asar'),files=asar.listPackage(base).map(f=>f.replaceAll('\\','/'));bundled={guide:files.includes('/src/ui/user-guide.md'),demo:files.includes('/src/core/demo.cjs')};}else bundled={guide:fs.existsSync(path.join(base,'src/ui/user-guide.md')),demo:fs.existsSync(path.join(base,'src/core/demo.cjs'))};assert.equal(bundled.guide,true);assert.equal(bundled.demo,false);assert.deepEqual(report.errors,[]);assert.equal(report.networkRequests,0);
  });
  console.log('User guide UI checks passed:',report.checks.length);
}
main().catch(error=>{report.error=error.stack;console.error(error);process.exitCode=1;}).finally(async()=>{if(app)await app.close();fs.writeFileSync(path.join(dir,`user-guide-${process.env.SHITI_PACKAGED_EXE?'packaged':'source'}-${version}.json`),JSON.stringify(report,null,2),'utf8');});
