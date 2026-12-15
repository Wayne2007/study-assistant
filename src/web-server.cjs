'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const types = {png:'image/png',svg:'image/svg+xml',html:'text/html; charset=utf-8', css:'text/css', js:'text/javascript', woff2:'font/woff2', woff:'font/woff', ttf:'font/ttf'};
function asset(url) {
  if (/^\/plates\/[a-z]+\.png$/.test(url)) return path.join(__dirname,'ui',url);
  if (url === '/mark.svg') return path.join(__dirname,'ui/mark.svg');
  if (url === '/' || url === '/index.html') return path.join(__dirname,'ui/web.html');
  if (/^\/(?:vendor\/)?[\w.-]+\.(js|css)$/.test(url)) return path.join(__dirname,'ui',url);
  if (/^\/planner\/(catalog|core)\.js$/.test(url)) return path.join(__dirname,url);
  if (/^\/node_modules\/katex\/dist\/(katex\.min\.(js|css)|fonts\/[\w-]+\.(woff2?|ttf))$/.test(url))
    return path.join(__dirname,'..',url);
}

function createWebServer({quit,busy}) {
  const handlers = new Map(), streams = new Set();
  let origin, idleTimer, pending = 0, connected = false, closing = false;
  function checkIdle() {
    clearTimeout(idleTimer);
    if (!closing && !streams.size) idleTimer = setTimeout(() => {
      if (busy() || pending) checkIdle();
      else quit();
    }, connected ? 2000 : 90000);
  }
  const server = http.createServer(async (req,res) => {
    const reject = status => { res.writeHead(status); res.end(); };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"frame-ancestors 'none'");
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Referrer-Policy','no-referrer');
    if ('http://'+req.headers.host !== origin) return reject(403);
    const url = req.url;
    if (req.method === 'GET') {
      if (url === '/events') {
        if (req.headers['sec-fetch-site'] !== 'same-origin') return reject(403);
        res.writeHead(200,{'Content-Type':'text/event-stream'});
        res.write(': connected\n\n');
        connected = true;
        streams.add(res);
        checkIdle();
        res.once('close',()=>{streams.delete(res);checkIdle()});
        return;
      }
      const file = asset(url);
      if (!file || !fs.existsSync(file)) return reject(404);
      res.setHeader('Content-Type',types[path.extname(file).slice(1)]);
      fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
      return;
    }
    if (req.method !== 'POST' || req.headers.origin !== origin ||
        req.headers['content-type'] !== 'application/json' || req.headers['x-study'] !== '1') return reject(403);
    const handler = url.startsWith('/invoke/') && handlers.get(url.slice(8));
    if (!handler) return reject(404);
    pending++;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        if ((size+=chunk.length)>64*1024*1024) return reject(413);
        chunks.push(chunk);
      }
      const args = JSON.parse(Buffer.concat(chunks).toString());
      if (!Array.isArray(args) || args.length>12) return reject(400);
      res.setHeader('Content-Type','application/json');
      res.end(JSON.stringify({ok:true,data:await handler(...args)}));
    } catch (e) {
      res.end(JSON.stringify({ok:false,error:e.message || '请求失败'}));
    } finally { pending--; }
  });
  return {
    register(name,fn){handlers.set(name,fn)},
    send(name,value){
      const msg='event: '+name+'\ndata: '+JSON.stringify(value)+'\n\n';
      for(const client of streams) client.write(msg);
    },
    start(){
      return new Promise((resolve,reject)=>{
        server.once('error',reject);
        server.listen(0,'127.0.0.1',()=>{
          origin='http://127.0.0.1:'+server.address().port;
          checkIdle();
          resolve(origin);
        });
      });
    },
    close(){
      closing = true;
      clearTimeout(idleTimer);
      for(const client of streams) client.end();
      server.close();
    }
  };
}
module.exports = {createWebServer};
