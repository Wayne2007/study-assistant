'use strict';
const http = require('node:http'), path = require('node:path'), fs = require('node:fs');
const root = path.join(__dirname,'..','dist');
const types = {'.png':'image/png','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.wasm':'application/wasm'};
function createServer({cacheControl='no-cache'}={}){
  if(!fs.existsSync(path.join(root,'index.html'))) throw Error('请先执行 npm run build:site');
  const allowed = new Set(fs.readdirSync(root,{recursive:true}).filter(n=>fs.lstatSync(path.join(root,n)).isFile()).map(n=>n.replaceAll('\\','/')));
  return http.createServer((req,res)=>{
    const fail = code=>{res.writeHead(code);res.end();};
    if (!['GET','HEAD'].includes(req.method)) return fail(405);
    let file;
    try {file=decodeURIComponent(req.url.split('?')[0].slice(1)) || 'index.html';} catch {return fail(400);}
    if (!allowed.has(file)) return fail(404);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':cacheControl,
      'Content-Security-Policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'none'"});
    if(req.method==='HEAD') return res.end();
    fs.createReadStream(path.join(root,file)).on('error',()=>res.destroy()).pipe(res);
  });
}
if(require.main===module){
  const port=Number(process.env.PORT || 8080);
  createServer().listen(port,process.env.HOST||'0.0.0.0',()=>console.log('Study Assistant http://localhost:'+port));
}
module.exports = {createServer};
