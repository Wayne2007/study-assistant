'use strict';
// Exercise the projected cover and its persisted map in a fresh profile.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const out=path.resolve('.test-artifacts','jackets-'+Date.now());
fs.mkdirSync(out,{recursive:true});
console.log(out);
(async()=>{
  const server=require('./serve-static.cjs').createServer().listen(0,'127.0.0.1');
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7000);
  const shot=name=>page.screenshot({path:path.join(out,name+'.png')});
  const face=side=>page.waitForSelector('.book-'+side+':not([hidden])');
  const tap=async(side,touch=false)=>{
    const box=await page.locator('.book-'+side).boundingBox();
    const point=[box.x+box.width/2,box.y+box.height/2];
    if(touch)await page.touchscreen.tap(...point);
    else await page.mouse.click(...point);
  };
  const reload=async()=>{
    await page.reload();await page.waitForSelector('.gear');
    await page.evaluate(()=>document.querySelector('#skip-opening')?.click());
  };
  try {
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.waitForSelector('.gear');
    await page.evaluate(async()=>{
      await notebook['course-create']({name:'天文学',mode:'general'});
      const courseId=(await notebook.library()).courses.find(c=>c.name==='天文学').id;
      const id=await notebook['transcript-save'](courseId,'行星与卫星',
        '# 轨道运动\n行星沿椭圆轨道运行。\n# 行星环\n由大量冰粒与岩石组成。\n# 卫星系统\n潮汐力会改变轨道。\n# 光谱观测\n吸收线可用于辨别大气成分。');
      await notebook['course-map']({courseId,keys:['document:'+id]});
    });
    await reload();
    await page.click('.mast [data-page="materials"]');
    await page.selectOption('#course-select',{label:'天文学'});
    await face('front');
    await page.evaluate(()=>CoursePrint.prepare('天文学').decode());
    await page.waitForSelector('#shelf[title*="导图"]');
    await shot('astronomy');
    await page.mouse.click(33,345);
    await face('front');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await tap('front');
    await page.waitForTimeout(270);
    await shot('turn');
    await face('back');
    await page.waitForTimeout(520);
    await shot('back');
    await page.click('.book-enlarge');
    assert.match(await page.textContent('#desk-modal svg'),/光谱观测/);
    await page.keyboard.press('Escape');
    await page.emulateMedia({reducedMotion:'reduce'});
    await tap('back');
    await face('front');
    await page.focus('#shelf');
    await page.keyboard.press('Enter');
    await face('back');
    await page.keyboard.press('Home');
    await face('front');
    await page.mouse.move(420,460);
    await page.mouse.down();
    await page.mouse.move(490,495,{steps:5});
    await page.mouse.move(420,460,{steps:5});
    await page.mouse.up();
    await face('front');
    await page.selectOption('#course-select',{label:'线性代数'});
    await tap('front');await face('back');
    assert.equal(await page.locator('.book-enlarge').count(),0);
    await page.selectOption('#course-select',{label:'天文学'});
    await face('front');
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(240);
    await tap('front',true);await face('back');
    await shot('mobile');
    await page.tap('.book-enlarge');
    page.once('dialog',d=>d.accept());
    await page.click('[data-room="clear-cover"]');
    await page.waitForSelector('#desk-modal',{state:'hidden'});
    assert.equal(await page.evaluate(async()=>(await notebook.library()).courses.some(c=>c.coverMap)),false);
    assert.deepEqual(errors,[]);
    console.log('Restored map, animated flip, drag threshold, keyboard, isolation, tap, full view, restore contents OK');
  } catch(e) { console.error(errors);await shot('failed');throw e; }
  finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
