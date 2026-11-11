'use strict';
// 仅验证离线设计样稿。通过环境变量指定已有 Playwright；不下载依赖。
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const root = __dirname;
const checks = [];
const mark = name => checks.push(name);
function luminance(hex) {
  let digits=hex.replace('#','');
  if(digits.length===3)digits=digits.split('').map(x=>x+x).join('');
  const v = digits.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*v[0]+.7152*v[1]+.0722*v[2];
}
function contrast(a,b) { const x=luminance(a), y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
(async()=>{
  const executablePath = process.env.BROWSER_EXECUTABLE || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
  const browser = await chromium.launch({ executablePath, headless:true });
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1040},deviceScaleFactor:1,reducedMotion:'reduce'});
    const errors=[], remote=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
    const url=pathToFileURL(path.join(root,'index.html')).href;
    await page.goto(url);
    for(const theme of ['clear','editorial','studio']) {
      await page.locator(`[data-set-theme="${theme}"]`).click();
      assert.equal(await page.locator('.window').getAttribute('data-theme'),theme);
      assert.equal(await page.locator(`[data-set-theme="${theme}"]`).getAttribute('aria-pressed'),'true');
      mark(`${theme} 主题切换与选择状态`);
      const tokens=await page.locator('.window').evaluate(el=>{const c=getComputedStyle(el);return Object.fromEntries(['bg','panel','ink','muted','accent','soft','on-accent'].map(k=>[k,c.getPropertyValue('--'+k).trim()]))});
      for(const [a,b] of [['ink','bg'],['muted','bg'],['accent','soft'],['on-accent','accent']]) assert.ok(contrast(tokens[a],tokens[b])>=4.5,`${theme} ${a}/${b} 对比度不足`);
      mark(`${theme} 四组正文颜色对比度 ≥4.5:1`);
      for(const scene of ['home','reader','video']) {
        await page.locator(`[data-scene="${scene}"]`).click();
        assert.equal(await page.locator('[data-view]:visible').getAttribute('data-view'),scene);
        assert.equal(await page.locator(`[data-scene="${scene}"]`).getAttribute('aria-pressed'),'true');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${scene} 桌面横向溢出`);
        mark(`${theme}/${scene} 场景与桌面布局`);
        await page.locator('.window').screenshot({path:path.join(root,`${theme}-${scene}.png`)});
      }
    }
    await page.locator('[data-scene="reader"]').click();
    await page.locator('#explain').click();
    assert.equal(await page.locator('#sample-answer').isVisible(),true);
    await page.locator('#explain').click();
    assert.equal(await page.locator('#sample-answer').isVisible(),false);
    mark('阅读页示例解释展开与收起');
    await page.locator('[data-scene="video"]').click();
    await page.locator('#save').click();
    assert.equal(await page.locator('#save').getAttribute('aria-pressed'),'true');
    await page.locator('#save').click();
    assert.equal(await page.locator('#save').getAttribute('aria-pressed'),'false');
    mark('视频示例保存标记与撤销');
    await page.locator('#question').fill('交换选择会怎样？');
    await page.locator('#send').click();
    assert.match(await page.locator('#toast').innerText(),/尚未连接/);
    mark('发送操作明确显示离线样稿状态');
    await page.keyboard.press('Control+k');
    assert.equal(await page.locator('#search').evaluate(el=>el===document.activeElement),true);
    await page.locator('#search').fill('大学物理');
    assert.equal(await page.locator('.resource:visible').count(),1);
    await page.locator('#search').fill('');
    assert.equal(await page.locator('.resource:visible').count(),3);
    mark('键盘搜索入口与示例资料筛选');
    for(const width of [1000,375]) {
      await page.setViewportSize({width,height:920});
      for(const theme of ['clear','editorial','studio']) {
        await page.locator(`[data-set-theme="${theme}"]`).click();
        for(const scene of ['home','reader','video']) {
          await page.locator(`[data-scene="${scene}"]`).click();
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}/${theme}/${scene} 横向溢出`);
        }
      }
      mark(`${width}px 下三主题×三场景无页面横向溢出`);
    }
    await page.screenshot({path:path.join(root,'compact-video.png'),fullPage:true});
    await page.setViewportSize({width:1680,height:760});
    await page.goto(pathToFileURL(path.join(root,'comparison.html')).href);
    await page.locator('img').evaluateAll(els=>Promise.all(els.map(el=>el.decode())));
    assert.equal(await page.locator('img').count(),3);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:path.join(root,'comparison.png'),fullPage:true});
    mark('三套实际渲染截图的并排对比页');
    assert.deepEqual(errors,[]);
    assert.deepEqual(remote,[]);
    mark('全部检查无页面脚本错误、无 HTTP/HTTPS 请求');
    fs.writeFileSync(path.join(root,'qa-results.json'),JSON.stringify({version:'0.1',passed:checks.length,checks,realAiRequests:0,realVideoCapture:false},null,2),'utf8');
    console.log(JSON.stringify({passed:checks.length,checks},null,2));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
