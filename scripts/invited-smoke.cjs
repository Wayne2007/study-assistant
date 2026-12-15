'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {invitedServer}=require('./serve-invited.cjs');
const http=require('node:http');
(async()=>{
 const origin='https://study.test';
 const {server,codes}=invitedServer(origin,2);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const request=(path,cookie='',code,overrides={})=>new Promise((resolve,reject)=>{
   const body=code?'invite='+code:'';
   const req=http.request({hostname:'127.0.0.1',port:server.address().port,path,method:body?'POST':'GET',
     headers:{host:'study.test','x-forwarded-proto':'https',origin,cookie,'content-type':'application/x-www-form-urlencoded','content-length':Buffer.byteLength(body),...overrides}},res=>{
     let data=''; res.setEncoding('utf8');res.on('data',c=>data+=c);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,data}));
   });
   req.on('error',reject);req.end(body);
 });
 try {
   assert.match((await request('/')).data,/一次性邀请码/);
   for(const file of ['/index.html','/app.js','/guest-bundle.js','/browser.js','/sw.js','/src/main.cjs','/package.json'])assert.equal((await request(file)).status,403);
   assert.equal((await request('/join','','invalid')).status,403);
   assert.equal((await request('/join','',codes[0],{origin:'https://other.test'})).status,403);
   assert.equal((await request('/join','',codes[0],{'x-forwarded-proto':'http'})).status,403);
   assert.equal((await request('/join','',codes[0],{host:'other.test'})).status,403);
   for(const code of codes){
     const result=await Promise.all([request('/join','',code),request('/join','',code)]);
     assert.deepEqual(result.map(x=>x.status).sort(),[303,403]);
     const raw=result.find(x=>x.status===303).headers['set-cookie'][0];
     assert.match(raw,/Secure; HttpOnly; SameSite=Strict/);
     const cookie=raw.split(';')[0];
     const home=await request('/',cookie);
     assert.match(home.data,/guest-bundle.css/);
     assert.equal(home.headers['cache-control'],'private, no-store');
     assert.equal((await request('/app.js',cookie)).status,200);
     assert.equal((await request('/sw.js',cookie)).status,404);
     assert.equal((await request('/src/main.cjs',cookie)).status,404);
   }
   console.log('Two guests, concurrent invite reuse, origin restriction and static-only routes OK');
 } finally {server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
