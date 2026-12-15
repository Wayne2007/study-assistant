'use strict';
// Opt-in offline acceptance with a local SenseVoice installation and a WAV fixture.
// The first run uses a local file. The second replaces only the Bilibili network.
const { _electron }=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=path.resolve('.test-artifacts','lecture-'+Date.now());
const audio=path.resolve(process.argv[2]||'.build/lecture.wav');
const match=process.argv[3]||'高等数学';
const executablePath=path.resolve('release/学习助手-体验版/学习助手.exe');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const app=await _electron.launch({executablePath,env:{...process.env,SHITI_TEST_DATA:dir}});
 const p=await app.firstWindow();
 const capture=async file=>{
   const png=await app.evaluate(async ({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'));
   fs.writeFileSync(path.join(dir,file),Buffer.from(png,'base64'));
 };
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(12000);
 try {
   await p.waitForSelector('.gear');
   await p.evaluate(()=>document.querySelector('#skip-opening')?.click());
   await p.emulateMedia({reducedMotion:'reduce'});
   await p.click('.mast [data-page="materials"]');
   await p.click('.import-menu summary');
   await p.click('[data-video-import]');
   await p.waitForSelector('#voice-cloud');
   await capture('dialog.png');
   await p.setInputFiles('#lecture-file',audio);
   await p.waitForSelector('#lecture-save',{timeout:30000});
   const text=await p.inputValue('#lecture-text');
   console.log('Local ASR',text.slice(0,125));
   assert.ok(text.includes(match));
   await p.click('#lecture-save');
   await p.waitForSelector('[data-source]:checked');
   await p.click('[data-mode="map"]');
   await p.click('[data-room="generate"]');
   await p.waitForSelector('.map-canvas svg');
   assert.ok((await p.textContent('.map-canvas svg')).includes(match));
   await capture('map.png');
   await p.click('[data-room="save"]');
   await p.waitForSelector('#note-title');
   await p.click('.mast [data-page="materials"]');
   await p.click('.import-menu summary');
   await p.click('[data-video-import]');
   await p.fill('#lecture-link','https://www.bilibili.com/video/BV1GJ411x7h7/?p=2');
   await app.evaluate(({net},base64)=>{
     const audio=Uint8Array.from(atob(base64),x=>x.charCodeAt(0));
     net.fetch=async url=>{
       if(url.includes('/view?bvid=')) return Response.json({code:0,data:{title:'课堂试验',pages:[{page:1,cid:1},{page:2,cid:77,part:'导数'}]}});
       if(url.includes('&cid=77&')) return Response.json({code:0,data:{dash:{audio:[{codecs:'mp4a.40.2',baseUrl:'https://fixture.bilivideo.com/test'}]}}});
       if(url==='https://fixture.bilivideo.com/test') return new Response(audio);
       throw Error('unexpected request');
     };
   },fs.readFileSync(audio).toString('base64'));
   p.once('dialog',d=>d.accept());
   await p.click('[data-input="link"]');
   await p.waitForSelector('#lecture-save',{timeout:30000});
   assert.match(await p.inputValue('#lecture-name'),/导数/);
   assert.ok((await p.inputValue('#lecture-text')).includes(match));
   await p.click('#lecture-save');
   await p.waitForSelector('[data-source]:checked');
   const lib=await p.evaluate(()=>notebook.library());
   assert.equal(lib.assistant.documents.length,2);
   assert.equal(lib.assistant.notes.length,1);
   assert.deepEqual(errors,[]);
   console.log('Local WAV → transcript → map → note and simulated Bilibili P2 → real ASR → document passed',dir);
 } catch(e) {console.error(await p.locator('body').innerText().then(s=>s.slice(-320)));throw e;}
 finally {await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
