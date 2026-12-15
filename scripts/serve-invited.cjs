'use strict';
// Behind a dedicated HTTPS endpoint only. Never point a tunnel at the owner's port.
const http = require('node:http');
const {randomBytes} = require('node:crypto');
const {createServer} = require('./serve-static.cjs');
const token = () => randomBytes(24).toString('base64url');
const cookieName = '__Host-study';
const page = `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>受邀体验 · 学习助手</title>
<style>
body{background:#efece4;color:#20352e;margin:0;display:grid;place-items:center;min-height:100svh;font:15px system-ui}
main{background:#faf9f2;border-top:3px solid #ed9d32;padding:clamp(20px,5vw,44px);width:min(78vw,355px)}
small{letter-spacing:.15em;font-weight:bold}h1{font-size:30px;margin:10px 0 30px}
input,button{box-sizing:border-box;width:100%;padding:12px;font:inherit}
input{border:1px solid #acae9f;margin:8px 0 18px}button{background:#20352e;border:0;color:white;cursor:pointer}
p{color:#616a62;font-size:13px;line-height:1.6;margin:18px 0 0}
</style>
<main><small>STUDY ASSISTANT &nbsp; / &nbsp; PREVIEW</small><h1>学习助手</h1>
<form method="post" action="/join"><label>一次性邀请码<input name="invite" type="password" autocomplete="off" maxlength="32" required></label>
<button>进入体验　→</button></form><p>请在自己的浏览器中使用。资料保存在本机，试用结束前请导出备份。</p></main></html>`;
function invitedServer(origin, seats=2) {
  const address = new URL(origin);
  if (address.origin !== origin || address.protocol !== 'https:' || ![1,2].includes(seats))
    throw Error('需要独立的 HTTPS 站点和 1 或 2 个名额。');
  const site = createServer({cacheControl:'private, no-store'});
  const invites = new Set(Array.from({length: seats},token));
  const sessions = new Set();
  const assets = require('./guest-assets.cjs')();
  const server = http.createServer(async (req,res) => {
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('Referrer-Policy','same-origin');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    const end = (status,body='') => {
      res.writeHead(status,{'Content-Type':'text/html; charset=utf-8'});
      res.end(body);
    };
    if (req.headers.host !== address.host || req.headers['x-forwarded-proto']!=='https') return end(403);
    if (req.method==='POST' && req.url==='/join') {
      if(req.headers.origin!==origin || req.headers['content-type']!=='application/x-www-form-urlencoded') return end(403);
      if(!Number(req.headers['content-length']) || Number(req.headers['content-length'])>100) return end(400);
      let body='';
      try {for await (const chunk of req){body+=chunk;if(body.length>100)return end(413)}}catch{return end(400)}
      const code=new URLSearchParams(body).get('invite');
      if(!invites.delete(code)) return end(403,page.replace('一次性邀请码','邀请码无效或已使用，请重新输入'));
      const id=token();
      sessions.add(id);
      res.setHeader('Set-Cookie',cookieName+'='+id+'; Path=/; Secure; HttpOnly; SameSite=Strict');
      res.setHeader('Location','/');
      return end(303);
    }
    if(!['HEAD','GET'].includes(req.method)) return end(405);
    const authorized=(req.headers.cookie||'').split(';').some(v=>{
      const [name,value]=v.trim().split('=');
      return name===cookieName && sessions.has(value);
    });
    if(!authorized) return req.url==='/'?end(200,page):end(403);
    // Do not create a persistent offline app shell for a temporary guest.
    if(req.url.split('?')[0]==='/sw.js'||req.headers['service-worker']==='script')return end(404);
    if(!assets(req,res)) site.emit('request',req,res);
  });
  return {server,codes:[...invites]};
}
if(require.main===module){
  const origin=process.argv[2];
  const {server,codes}=invitedServer(origin,Number(process.argv[3]||2));
  server.listen(8788,'127.0.0.1',()=>{
    console.log(origin);
    codes.forEach((code,i)=>console.log('访客 '+(i+1)+'  '+code));
  });
}
module.exports={invitedServer};
