'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {gzipSync} = require('node:zlib');

// Keep the order of the static build's deferred scripts and root stylesheets.
// Nested stylesheets (KaTeX) keep their original location for relative fonts.
module.exports = function guestAssets() {
  const read = file => fs.readFileSync(path.join(__dirname,'../dist',file),'utf8');
  const scripts = [], styles = [];
  const html = read('index.html')
    .replace(/<script src="([\w./-]+\.js)" defer><\/script>/g,(_,file)=>{
      scripts.push(read(file));
      return scripts.length===1?'<script src="guest-bundle.js" defer></script>':'';
    })
    .replace(/<link rel="stylesheet" href="([\w.-]+\.css)">/g,(_,file)=>{
      styles.push(read(file));
      return styles.length===1?'<link rel="stylesheet" href="guest-bundle.css">':'';
    });
  const assets = new Map();
  for (const [name,type,text] of [
    ['/index.html','text/html',html],
    ['/guest-bundle.js','text/javascript',scripts.join('\n;\n')],
    ['/guest-bundle.css','text/css',styles.join('\n')]
  ]) {
    const bytes = Buffer.from(text);
    assets.set(name,{type,bytes,gzip:gzipSync(bytes)});
  }
  return (req,res)=>{
    const name = req.url.split('?')[0];
    const asset = assets.get(name==='/'?'/index.html':name);
    if(!asset)return false;
    const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    const body = gzip?asset.gzip:asset.bytes;
    if(gzip)res.setHeader('Content-Encoding','gzip');
    res.setHeader('Vary','Accept-Encoding');
    res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Type',asset.type+'; charset=utf-8');
    res.setHeader('Content-Length',body.length);
    res.end(req.method==='HEAD'?undefined:body);
    return true;
  };
};
