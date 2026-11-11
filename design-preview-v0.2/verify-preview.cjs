'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=__dirname,checks=[];const mark=s=>checks.push(s);
const file=name=>pathToFileURL(path.join(root,name)).href;
(async()=>{
const executablePath=process.env.BROWSER_EXECUTABLE||['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const browser=await chromium.launch({executablePath,headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1,reducedMotion:'reduce'}),page=await context.newPage(),errors=[],remote=[];
 context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));page.on('pageerror',e=>errors.push(e.message));context.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
 await page.goto(file('index.html'));
 assert.equal(await page.locator('.window').getAttribute('data-theme'),'clear');mark('桌面采用已选 A 风格');
 assert.equal(await page.locator('[data-view="video"],.video-board,.assistant-panel').count(),0);mark('桌面 DOM 中没有视频播放器或视频答疑页');
 assert.ok((await page.locator('.sidebar a[href="browser.html"]').getAttribute('target')).length>0);mark('桌面浏览器扩展入口指向独立页面');
 await page.locator('.window').screenshot({path:path.join(root,'desktop-home.png')});
 await page.locator('[data-scene="reader"]').click();assert.equal(await page.locator('[data-view="reader"]').isVisible(),true);await page.locator('#explain').click();assert.equal(await page.locator('#sample-answer').isVisible(),true);mark('桌面阅读与示例解释正常');
 await page.locator('.window').screenshot({path:path.join(root,'desktop-reader.png')});
 await page.goto(file('browser.html'));
 assert.equal(await page.locator('.sidebar,.app,.window-bar').count(),0);assert.equal(await page.locator('#assistant').isVisible(),true);mark('浏览器浮窗场景不含桌面软件外壳');
 assert.equal(await page.locator('#assistant').evaluate(el=>getComputedStyle(el).position),'absolute');mark('助手浮在网页上而非嵌入播放器布局');
 const board=await page.locator('.video-board').boundingBox(),panel=await page.locator('#assistant').boundingBox();assert.ok(panel.x>=board.x+board.width);mark('桌面宽度下浮窗初始位置位于播放器旁');
 await page.locator('#browser-window').screenshot({path:path.join(root,'browser-float.png')});
 const before=await page.locator('#assistant').boundingBox(),handle=await page.locator('#drag-handle').boundingBox();await page.mouse.move(handle.x+145,handle.y+22);await page.mouse.down();await page.mouse.move(handle.x+65,handle.y+62,{steps:6});await page.mouse.up();const after=await page.locator('#assistant').boundingBox();assert.ok(after.x<before.x-30&&after.y>before.y+10);mark('鼠标拖动确实移动浮窗');
 await page.locator('#drag-handle').focus();const keyboardBefore=await page.locator('#assistant').boundingBox();await page.keyboard.press('ArrowLeft');const keyboardAfter=await page.locator('#assistant').boundingBox();assert.ok(keyboardAfter.x<keyboardBefore.x);mark('方向键可替代拖动');
 await page.locator('#dock-left').click();const left=await page.locator('#assistant').boundingBox();await page.locator('#dock-right').click();const right=await page.locator('#assistant').boundingBox();assert.ok(right.x>left.x);mark('靠左靠右按钮可替代拖动');
 await page.locator('#minimize').click();assert.equal(await page.locator('#assistant').isVisible(),false);assert.equal(await page.locator('#launcher').isVisible(),true);mark('收起后保留小入口');
 await page.locator('#browser-window').screenshot({path:path.join(root,'browser-collapsed.png')});
 await page.locator('#launcher').click();assert.equal(await page.locator('#assistant').isVisible(),true);mark('小入口可展开浮窗');
 await page.locator('#close').click();assert.equal(await page.locator('#assistant').isVisible(),false);assert.equal(await page.locator('#launcher').isVisible(),false);await page.locator('#extension-toggle').click();assert.equal(await page.locator('#assistant').isVisible(),true);mark('关闭后可以通过扩展按钮重开');
 await page.locator('#time-slider').evaluate(el=>{el.value='800';el.dispatchEvent(new Event('input',{bubbles:true}))});await page.locator('#question').fill('交换选择会怎样？');await page.locator('#send').click();assert.equal(await page.locator('#anchor-time').innerText(),'13:20');await page.locator('#time-slider').evaluate(el=>{el.value='900';el.dispatchEvent(new Event('input',{bubbles:true}))});assert.equal(await page.locator('#context-time').innerText(),'15:00');assert.equal(await page.locator('#anchor-time').innerText(),'13:20');mark('播放位置变化不会改变上一条提问锚点');
 await page.locator('#evidence').click();assert.equal(await page.locator('#context-time').innerText(),'13:20');mark('时间锚点可以跳回对应位置');
 await page.locator('#toggle-connection').click();assert.equal(await page.locator('#save').isDisabled(),true);assert.equal(await page.locator('#question-bubble').innerText(),'交换选择会怎样？');await page.locator('#toggle-connection').click();assert.equal(await page.locator('#save').isEnabled(),true);mark('模拟断连保留对话并明确限制收藏');
 await page.locator('#save').click();assert.equal(await page.locator('#save').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#saved-link').isVisible(),true);const [desktop]=await Promise.all([context.waitForEvent('page'),page.locator('#saved-link').click()]);await desktop.waitForLoadState();assert.equal(await desktop.locator('#video-note').isVisible(),true);assert.match(await desktop.locator('#video-note a').innerText(),/13:20/);assert.equal(await desktop.locator('.video-board').count(),0);mark('收藏入口另开桌面笔记，带回时间锚点且不搬入播放器');
 await desktop.locator('.window').screenshot({path:path.join(root,'desktop-saved-note.png')});
 const [back]=await Promise.all([context.waitForEvent('page'),desktop.locator('#video-note a').click()]);await back.waitForLoadState();assert.equal(await back.locator('#context-time').innerText(),'13:20');mark('桌面来源链接能返回浏览器场景对应时间');await back.close();await desktop.close();
 await page.locator('#save').click();assert.equal(await page.locator('#save').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#saved-link').isVisible(),false);mark('收藏示意可以撤销');
 for(const width of [1000,375]){await page.setViewportSize({width,height:1100});await page.locator('#dock-right').click();const fits=await page.locator('#assistant').evaluate(el=>{const p=el.getBoundingClientRect(),h=document.querySelector('#viewport').getBoundingClientRect();return p.left>=h.left&&p.right<=h.right+1&&p.bottom<=h.bottom+1});assert.ok(fits);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.goto(file('index.html'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.goto(file('browser.html'));mark(`${width}px 下浮窗约束与页面宽度正常`)}
 await page.setViewportSize({width:1440,height:1100});await page.goto(file('browser.html'));await page.locator('#browser-window').screenshot({path:path.join(root,'browser-float.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);mark('无页面脚本错误、无 HTTP/HTTPS 页面请求');
 const oldRoot=path.join(root,'..','design-preview-v0.1');const crypto=require('node:crypto');const hash=name=>crypto.createHash('sha256').update(fs.readFileSync(path.join(oldRoot,name))).digest('hex').toUpperCase();assert.equal(hash('index.html'),'6BBDB21E70019D87BA5C912970110082B073C741C1EE2CB717DDF97B5ECE0660');assert.equal(hash('comparison.png'),'E842EAC6DAC7E7F525A0D39A5369CE116AC83E8C7D2C96DC9FA7C1CD5339F13B');mark('v0.1 原入口与对比图 SHA256 保持不变');
 fs.writeFileSync(path.join(root,'qa-results.json'),JSON.stringify({version:'0.2',passed:checks.length,checks,realAiRequests:0,realExtensionInstalled:false,nativeMessagingImplemented:false},null,2),'utf8');console.log(JSON.stringify({passed:checks.length,checks},null,2));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
