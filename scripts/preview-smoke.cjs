'use strict';
const { _electron,chromium }=require('playwright');
const {spawn} = require('node:child_process');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const executablePath=path.join(root,'release/学习助手-体验版/学习助手.exe');
const dir=path.join(root,'.test-artifacts','preview-'+Date.now());
fs.mkdirSync(dir,{recursive:true});
const env={...process.env,SHITI_TEST_DATA:path.join(dir,'data')};
delete env.ELECTRON_RUN_AS_NODE;
async function waitExit(proc) {
  if(proc.exitCode!==null)return proc.exitCode;
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('Instance did not exit '+proc.pid)),8000);
    proc.once('exit',code=>{clearTimeout(timeout);resolve(code)});
  });
}
(async()=>{
  let app, page, browser;
  const errors=[];
  try{
    for(let i=0;i<2;i++){
      app=await _electron.launch({executablePath,env,timeout:13000});
      page=await app.firstWindow();
      page.setDefaultTimeout(7000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
      await page.waitForSelector('.gear');
      if(await page.locator('#opening[open]').count()){
        await page.click('#skip-opening');
        await page.waitForSelector('#opening[open][data-phase="array"]',{timeout:2500});
        await page.keyboard.press('Space');
        await page.waitForSelector('#opening[open][data-phase="select"]');
        await page.waitForSelector('#opening',{state:'hidden'});
        assert.equal(await page.locator('html.array-entry').count(),0);
        console.log('Skip retained shelf entrance and selection');
      }
      await page.emulateMedia({reducedMotion:'reduce'});
      console.log('Launch',i+1,page.url(),app.process().pid);
      assert.equal((await page.evaluate(()=>notebook.bootstrap())).version,'0.4.0');
      if (i===0) {
        const duplicate=spawn(executablePath,[],{env,windowsHide:true,stdio:'ignore'});
        await waitExit(duplicate);
        assert.equal(app.windows().length,1);
        console.log('Second launch reused window');
        browser=await chromium.launch({channel:'msedge',headless:true});
        const fixture=await browser.newPage();
        await fixture.setContent('<h1>preview sample</h1>');
        const pdf=await fixture.pdf();
        await browser.close();browser=null;
        const chooser=page.waitForEvent('filechooser');
        const result=page.evaluate(()=>notebook.import('calculus'));
        await (await chooser).setFiles({name:'preview.pdf',mimeType:'application/pdf',buffer:pdf});
        const imported=await result;
        assert.equal(imported.imported,1,JSON.stringify(imported.failures));
        await page.evaluate(async()=>{
          const lib=await notebook.library();
          await notebook['course-map']({courseId:'calculus', keys:['material:'+lib.materials[0].id]});
        });
        await page.click('[data-page="notes"]');
        await page.click('[data-assistant="note-new"]');
        await page.fill('#note-title','close-save');
        await page.fill('#note-content','only on this device');
      } else {
        const lib=await page.evaluate(()=>notebook.library());
        assert.equal(lib.materials.length,1);
        const note=await page.evaluate(id=>notebook['read-source']('note',id),lib.assistant.notes[0].id);
        assert.equal(note.content,'only on this device');
        assert.equal(lib.courses.find(c=>c.id==='calculus').coverMap.title,'preview.pdf');
        await page.evaluate(()=>Promise.all(['天文学','海洋生物学','植物学'].map(name=>CoursePrint.prepare(name).decode())));
        await page.click('.mast [data-page="materials"]');
        await page.focus('#shelf');
        await page.keyboard.press('Enter');
        await page.click('.book-enlarge');
        assert.match(await page.textContent('#desk-modal svg'),/preview sample/);
        await page.keyboard.press('Escape');
        console.log('Restored jacket and local plates OK');
        await page.click('.gear');
        assert.equal(await page.locator('[data-model-preset]').count(),5);
        await page.click('[data-model-preset="0"]');
        assert.equal(await page.inputValue('#model-name'),'deepseek-flash');
        const image=await app.evaluate(async({BrowserWindow})=>{
          const win=BrowserWindow.getAllWindows()[0];
          const shot=await win.webContents.capturePage(undefined,{stayHidden:true});
          return shot.toPNG().toString('base64');
        });
        if(image)fs.writeFileSync(path.join(dir,'preview.png'),Buffer.from(image,'base64'));
        console.log('PDF, pending note and presets OK');
      }
      const processHandle=app.process();
      await app.evaluate(({BrowserWindow})=>{BrowserWindow.getAllWindows()[0].close()}).catch(()=>{});
      assert.equal(await waitExit(processHandle),0);
      app=null;
      console.log('Window and process closed');
    }
    assert.deepEqual(errors,[]);
  }catch(e){
    console.error(dir,errors,(await page?.locator('body').innerText({timeout:1200}).catch(()=>'')||'').slice(-300));
    throw e;
  }finally{
    if(app)await app.evaluate(({app})=>app.exit(1)).catch(()=>{});
    if(browser)await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
