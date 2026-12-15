'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium,_electron} = require('playwright');
const {inspectBackup} = require('../src/core/backup.cjs');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'.test-artifacts','web-'+Date.now());
const data=path.join(out,'data');
fs.mkdirSync(data,{recursive:true});
const mock=require('node:http').createServer((req,res)=>{
  req.resume();
  res.setHeader('Content-Type','application/json');
  res.end(JSON.stringify({choices:[{message:{content:'先学习静电场。'}}],usage:{total_tokens:30}}));
});
async function run(){
  let app,browser,page;
  const exe=process.env.STUDY_WEB_EXE;
  const errors=[];
  try{
    await new Promise(resolve=>mock.listen(0,'127.0.0.1',resolve));
    app=await _electron.launch({executablePath:exe||require('electron'),args:exe?[]:[root,'--web'],
      env:{...process.env,ELECTRON_RUN_AS_NODE:undefined,SHITI_TEST_DATA:data},timeout:15000});
    const url=await app.evaluate(async({app})=>{
      await app.whenReady();
      for(let i=0;i<100;i++){
        const server=process._getActiveHandles().find(s=>s.constructor.name==='Server'&&s.address()?.address==='127.0.0.1');
        if(server)return 'http://127.0.0.1:'+server.address().port;
        await new Promise(r=>setTimeout(r,50));
      }
      throw Error('Local server did not start');
    });
    console.log('Web',url);
    const blocked=await fetch(url+'/invoke/bootstrap',{method:'POST',headers:{origin:'https://example.org','content-type':'application/json','x-study':'1'},body:'[]'});
    assert.equal(blocked.status,403);
    assert.equal((await fetch(url+'/library.json')).status,404);
    browser=await chromium.launch({channel:'msedge',headless:true});
    page=await browser.newPage({viewport:{width:1440,height:900}});
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('dialog',d=>d.accept());
    const click=sel=>page.locator(sel).first().click();
    const wait=sel=>page.waitForSelector(sel);
    const nav=async key=>{
      await click('.mast [data-page="'+key+'"]');
      await page.waitForURL('**/#'+key);
    };
    const shot=file=>page.screenshot({path:path.join(out,file+'.png')});
    await page.goto(url);
    await wait('#opening[open]');
    await page.keyboard.press('ArrowRight');
    for(const phase of ['access','auth','scan','welcome']){
      await wait('#opening[data-phase="'+phase+'"]');
      await page.waitForTimeout(phase==='welcome'?1300:phase==='access'?500:860);
      await shot('opening-'+phase);
    }
    await wait('#opening[data-phase="array"]');
    await page.waitForTimeout(610);
    await shot('array');
    await wait('#opening[data-phase="select"]');
    await page.waitForSelector('#opening',{state:'hidden'});
    assert.equal(await page.locator('html.array-entry').count(),0);
    await wait('.selection');
    await page.getByRole('heading',{name:'高等数学'}).waitFor();
    await page.waitForTimeout(1300);
    await shot('home');
    await page.keyboard.press('ArrowRight');
    await page.getByRole('heading',{name:'线性代数'}).waitFor();
    await page.waitForTimeout(850);
    await shot('linear');
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(180);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(170);
    await shot('reversal');
    await page.getByRole('heading',{name:'线性代数'}).waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await click('[data-step="-1"]');
    await page.getByRole('heading',{name:'高等数学'}).waitFor();
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(150);
    await shot('mobile');
    await page.setViewportSize({width:1440,height:900});
    await page.emulateMedia({reducedMotion:'no-preference'});
    // Real scene transitions: interrupted entry, idle return, drag and reduced motion.
    const originalBook=await page.evaluateHandle(()=>{
      const stage=document.querySelector('.archive-stage');
      const book=stage.querySelector('.course-book');
      const cover=book.querySelector('.book-front canvas');
      const scene={stage,book,cover,removed:false};
      const observer=new MutationObserver(records=>{
        for(const r of records)for(const node of r.removedNodes){
          if(node.contains(stage)||node.contains(book)||node.contains(cover))scene.removed=true;
        }
      });
      observer.observe(document.querySelector('#app'),{subtree:true,childList:true});
      scene.observer=observer;
      return scene;
    });
    const sameBook=async()=>assert.ok(await originalBook.evaluate(({stage,book,cover,removed})=>
      !removed && stage===document.querySelector('.archive-stage') && book===stage.querySelector('.course-book') &&
      cover===book.querySelector('.book-front canvas') && !book.hidden && getComputedStyle(book).opacity==='1' &&
      stage.querySelectorAll('.course-book').length===1 && !!(book.compareDocumentPosition(stage.querySelector('.shelf-near')) & Node.DOCUMENT_POSITION_FOLLOWING)
    ),'Active book and its texture must stay connected throughout the transition');
    await sameBook();
    const scene=()=>page.locator('.terminal').evaluate(el=>Number(el.style.getPropertyValue('--detail')));
    await click('.enter-course');
    await page.waitForFunction(()=>Number(document.querySelector('.terminal').style.getPropertyValue('--detail'))>.16);
    assert.ok(await scene()<1);
    await sameBook();
    await nav('home');
    await wait('.terminal[data-scene="archive"]');
    await click('.enter-course');
    await wait('.terminal[data-scene="detail"]');
    await page.waitForTimeout(2600);
    await sameBook();
    await shot('detail');
    const testPoint=await page.evaluate(()=>document.elementFromPoint(360,430).id);
    assert.equal(testPoint,'shelf');
    const cover=()=>page.locator('.book-front').evaluate(el=>el.style.transform);
    const beforeDrag=await cover();
    await page.mouse.move(360,430);await page.mouse.down();
    await page.mouse.move(490,430,{steps:10});await page.waitForTimeout(370);
    assert.notEqual(await cover(),beforeDrag);
    const horizontal=await cover();
    await page.mouse.move(490,319,{steps:10});await page.waitForTimeout(540);
    assert.notEqual(await cover(),horizontal);
    await page.mouse.up();
    await shot('angled');
    assert.equal(await page.locator('.inspect,[data-flip]').count(),0);
    await page.mouse.move(155,350);
    await page.mouse.down();
    await page.mouse.move(520,350,{steps:14});
    await page.mouse.up();
    await wait('.book-back:not([hidden])');
    await page.waitForTimeout(550);await shot('back');
    await page.mouse.dblclick(360,430);
    await wait('.book-front:not([hidden])');
    await click('[data-expand]');
    await wait('.terminal.expanded');
    await page.keyboard.press('Escape');
    await wait('.terminal:not(.expanded)');
    await page.waitForTimeout(3600);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(480);
    const returning=await scene();
    await sameBook();
    assert.ok(returning>0&&returning<1,'return after idle: '+returning);
    await wait('.terminal[data-scene="archive"]');
    await page.emulateMedia({reducedMotion:'reduce'});
    await click('.enter-course');
    await wait('.inside');
    assert.equal(await scene(),1);
    await nav('home');
    assert.equal(await scene(),0);
    await sameBook();
    await originalBook.evaluate(s=>s.observer.disconnect());
    await originalBook.dispose();
    await page.emulateMedia({reducedMotion:'no-preference'});
    await click('[data-assistant="course-add"]');
    await click('#course-add-form [value="大学物理"] + span');
    await click('#course-add-form button[type=submit]');
    await page.waitForURL('**/#recent');
    await nav('notes');
    await click('[data-assistant="note-new"]');
    await page.fill('#note-title','静电场');
    await page.fill('#note-content','电场强度 $E=F/q$');
    await click('[data-expand]');
    assert.equal(await page.inputValue('#note-title'),'静电场');
    await click('[data-expand]');
    await click('[data-assistant="note-preview"]');
    await wait('#note-preview .katex');
    await click('[data-assistant="note-save"]');
    await wait('[data-assistant="note-export"]');
    await shot('notes');
    const doc=path.join(out,'test.txt'),pdf=path.join(out,'lecture.pdf'),backup=path.join(out,'test.studyzip');
    fs.writeFileSync(doc,'电场强度与电势。');
    const fixture=await browser.newPage();
    await fixture.setContent('<h1>Physics 101</h1>');
    await fixture.pdf({path:pdf});
    await fixture.close();
    await app.evaluate(({dialog},{doc,pdf,backup})=>{
      dialog.showOpenDialog=async opts=>({canceled:false,filePaths:[opts.filters[0].extensions.includes('pdf')?pdf:doc]});
      dialog.showSaveDialog=async()=>({canceled:false,filePath:backup});
    },{doc,pdf,backup});
    await click('.import-menu summary');
    await click('[data-assistant="document-import"]');
    await page.waitForFunction(()=>document.querySelector('#note-source')?.textContent.includes('test.txt'));
    assert.match(await page.locator('#note-source').textContent(),/test.txt/);
    await nav('recent');
    await page.fill('#scratch','整理电势差');
    await click('[data-room="clip"]');
    await page.getByText('已存入本课收集箱。').waitFor();
    await shot('recent');
    await click('.subnav [data-page="shelf"]');
    await page.getByText('整理电势差',{exact:true}).first().waitFor();
    await nav('materials');
    await click('.subnav [data-page="room"]');
    if(!await page.isVisible('[data-room="all"]')) await click('.source-drawer summary');
    await click('[data-room="all"]');
    await page.waitForFunction(()=>document.querySelectorAll('[data-source]:checked').length>=2);
    await shot('room');
    await page.keyboard.press('Control+k');
    await page.fill('#desk-query','静电场');
    await wait('#desk-results [data-kind="note"]');
    assert.equal(await page.locator('#desk-modal[open]').count(),0);
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.kind),'note');
    await page.keyboard.press('Escape');
    await wait('.global-search[aria-expanded="false"]');
    await click('.import-menu summary');
    await click('.context [data-action="import"]');
    await wait('.material');
    await shot('material');
    await click('[data-action="material-source"]');
    await wait('#source-dialog img');
    await click('#close-source');
    await nav('settings');
    await click('[data-replay]');
    await wait('#opening[open]');
    await page.keyboard.press('Escape');
    await wait('#opening[open][data-phase="array"]');
    await page.keyboard.press('Enter');
    await wait('#opening[open][data-phase="select"]');
    await page.waitForSelector('#opening',{state:'hidden'});
    await click('[data-replay]');
    await click('#skip-opening');
    await wait('#opening[open][data-phase="array"]');
    await wait('#opening[open][data-phase="select"]');
    await page.waitForSelector('#opening',{state:'hidden'});
    await page.fill('#base-url','http://127.0.0.1:'+mock.address().port+'/v1');
    await page.fill('#model-name','mock-model');
    await page.fill('#api-key','fake-test-key');
    await click('#settings-form button[type=submit]');
    await wait('#settings-status:not(:empty)');
    await nav('notes');
    if(!await page.locator('#note-source').isVisible())await click('.notebook-list summary');
    await page.locator('#note-source').selectOption({label:await page.locator('#note-source option').filter({hasText:'test.txt'}).first().textContent()});
    await click('[data-style="brief"]');
    await page.waitForFunction(()=>document.querySelector('#note-content')?.value.includes('先学习静电场'));
    await nav('planner');
    await page.fill('[name="major"]','物理学');
    await click('[data-tab="chat"]');
    await page.fill('#planner-question','怎么开始？');
    await click('[data-assistant="planner-chat"]');
    await page.getByText('先学习静电场。',{exact:true}).waitFor();
    await click('[data-tab="resources"]');
    await wait('#resource-search');
    assert.equal(await page.locator('.assistant-resource').count(),77);
    await page.emulateMedia({reducedMotion:'reduce'});
    await nav('library');
    for(const key of ['knowledge','methods','groups','review','library']){
      await click('.subnav [data-page="'+key+'"]');
      await page.waitForURL('**/#'+key);
    }
    await nav('extension');
    await wait('#asr-base');
    await nav('settings');
    await click('[data-assistant="backup"]');
    await page.getByText('完整备份已导出。').waitFor();
    const {raw}=inspectBackup(backup);
    assert.equal(raw.assistant.notes.length,2);
    assert.equal(raw.materials.length,1);
    assert.equal(raw.assistant.planner.profile.major,'物理学');
    assert.ok(!JSON.stringify(raw).includes('fake-test-key'));
    await nav('home');
    await page.reload();
    await wait('.selection');
    assert.equal(await page.locator('#course-select option').count(),3);
    await page.setViewportSize({width:390,height:844});
    for(const key of ['recent','notes','planner','extension','library','materials','settings']){
      await nav(key);
      const width=await page.locator('main').evaluate(node=>node.scrollWidth-node.clientWidth);
      assert.ok(width<=2,key+' horizontal overflow '+width);
    }
    await nav('notes');
    await shot('portrait');
    const face=await page.locator('.book-front').boundingBox();
    assert.ok(face.x>=0&&face.x+face.width<=390);
    await page.mouse.move(195,245);await page.mouse.down();
    await page.mouse.move(150,296,{steps:8});await page.mouse.up();
    await shot('portrait-drag');
    const limits=await page.evaluate(()=>{
      const boxes=Array.from(document.querySelectorAll('.course-book>div:not([hidden])'),el=>el.getBoundingClientRect());
      return boxes.every(box=>box.top>=document.querySelector('.mast').getBoundingClientRect().bottom
        &&box.bottom<=document.querySelector('.detail-pane').getBoundingClientRect().top);
    });
    assert.ok(limits,'portrait drag must clear controls and panel');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.evaluate(()=>window.playStudyOpening(3));
    await wait('#opening[data-phase="auth"]');
    await page.waitForTimeout(700);
    await shot('opening-mobile');
    await wait('#opening[data-phase="array"]');
    await page.waitForTimeout(500);
    await shot('array-mobile');
    assert.ok(await page.locator('#skip-opening').isDisabled());
    await page.keyboard.press('Space');
    await wait('#opening[open][data-phase="select"]');
    await page.waitForSelector('#opening',{state:'hidden'});
    await wait('.terminal[data-scene="detail"]');
    assert.equal(await page.locator('html.array-entry').count(),0);
    await nav('home');
    await page.reload();
    await wait('.selection');
    assert.equal(await page.locator('#opening').isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log('Passed. Screenshots in',out);
  } catch(e){
    if(page){console.error(errors,(await page.locator('body').innerText()).slice(-520));await page.screenshot({path:path.join(out,'failed.png')})}
    throw e;
  } finally{
    await browser?.close();
    await app?.close();
    mock.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
