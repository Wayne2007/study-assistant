'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), path=require('node:path'),fs=require('node:fs');
const {createServer}=require('./serve-static.cjs');
const out=path.resolve('.test-artifacts','covers-'+Date.now());
fs.mkdirSync(out,{recursive:true});
console.log(out);
(async()=>{
  const s=createServer().listen(0,'127.0.0.1');
  const b=await chromium.launch({channel:'msedge'});
  const page=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.setDefaultTimeout(5000);
  const open=()=>page.click('[data-assistant=course-add]');
  const form=page.locator('#course-add-form');
  const pick=name=>form.locator('[value="'+name+'"] + span').click();
  const submit=()=>form.locator('[type=submit]').click();
  const shot=name=>page.screenshot({path:path.join(out,name+'.png')});
  try{
    await page.goto('http://127.0.0.1:'+s.address().port);
    await page.waitForSelector('.selection');
    const sheet=await page.evaluate(async()=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      canvas.width=1440;canvas.height=9*268;
      ctx.fillStyle='#f6f1e8';ctx.fillRect(0,0,canvas.width,canvas.height);
      const names=CoursePrint.presets.flatMap(group=>group.names);
      await Promise.all(names.map(name=>CoursePrint.prepare(name)?.decode()));
      const samples=[];
      for(let k=0;k<100&&samples.length<4;k++){
        const name='专题选修 '+k;
        if(!samples.some(n=>CoursePrint.identify(n).id===CoursePrint.identify(name).id))samples.push(name);
      }
      const cover=document.createElement('canvas');cover.width=1000;cover.height=740;
      const paint=cover.getContext('2d');
      const text=paint.fillText.bind(paint);
      paint.fillText=(str,x,y,...rest)=>{
        if(y>240 && y<620)throw Error('Unexpected central text '+str);
        text(str,x,y,...rest);
      };
      names.concat(samples).forEach((name,i)=>{
        CoursePrint.draw(paint,{name},i,{contents:[['笔记','不应该出现的标题']],counts:[0,0,0,0]});
        ctx.drawImage(cover,i%4*360+6,Math.floor(i/4)*268+5,348,258);
      });
      return canvas.toDataURL();
    });
    fs.writeFileSync(path.join(out,'sheet.png'),Buffer.from(sheet.split(',')[1],'base64'));
    const samples=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=1620;canvas.height=828;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#f1eee5';ctx.fillRect(0,0,canvas.width,canvas.height);
      const names=CoursePrint.presets.at(-1).names;
      const cover=document.createElement('canvas');cover.width=1500;cover.height=1110;
      names.forEach((name,i)=>{
        CoursePrint.draw(cover.getContext('2d'),{name},24+i,{counts:[0,0,0,0],contents:[]});
        ctx.drawImage(cover,26+532*(i%3),28+396*Math.floor(i/3),504,373);
      });
      return canvas.toDataURL();
    });
    fs.writeFileSync(path.join(out,'new-covers.png'),Buffer.from(samples.split(',')[1],'base64'));
    await open();
    assert.equal(await form.locator('input[name=preset]').count(),31);
    assert.equal(await form.locator('input[name=preset]:disabled').count(),2);
    await pick('离散数学');
    assert.equal(await form.locator('select').inputValue(),'math');
    await pick('语文');
    assert.equal(await form.locator('select').inputValue(),'general');
    await shot('chooser');
    await submit();
    await page.waitForURL('**/#recent');
    await shot('literature');
    await page.click('.wordmark');
    await page.setViewportSize({width:390,height:844});
    await open();
    assert(await form.locator('[value="语文"]').isDisabled());
    await pick('');
    await form.locator('[name=name]').fill('语文');
    assert(await form.locator('[type=submit]').isDisabled());
    await form.locator('[name=name]').fill('科研方法专题');
    assert(await form.evaluate(el=>el.scrollWidth<=el.clientWidth));
    await shot('custom');
    await submit();
    await page.waitForURL('**/#recent');
    await page.reload();
    await page.waitForSelector('.inside');
    const courses=await page.evaluate(async()=>(await notebook.library()).courses);
    assert.deepEqual(courses.map(row=>row.name),['高等数学','线性代数','语文','科研方法专题']);
    assert.deepEqual(errors,[]);
    console.log('Subject names, jacket graphics, custom input, duplicate detection, storage OK');
  } catch(e) {
    await shot('failure');
    throw e;
  } finally {await b.close();s.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
