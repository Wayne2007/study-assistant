'use strict';
const fs = require('node:fs'), path = require('node:path'), esbuild = require('esbuild');
const {createHash}=require('node:crypto');
const root = path.resolve(__dirname,'..');
const dist = path.join(root,'dist');
const browser = file=>path.join(root,'src/browser',file);
const copy = (source,dest)=>fs.cpSync(path.join(root,source),path.join(dist,dest),{recursive:true});
const read = name=>fs.readFileSync(path.join(root,name),'utf8');
const write = (name,contents)=>fs.writeFileSync(path.join(dist,name),contents);
const katex='node_modules/katex/dist/',pdf='node_modules/pdfjs-dist/';
const base = {bundle:true,platform:'browser',target:'es2022',minify:true,legalComments:'eof'};
const adapter = {name:'browser-platform',setup(build){
  const map = {
    'electron':'runtime.cjs','./web-server.cjs':'runtime.cjs','./database.cjs':'storage.cjs',
    './core/pdf.cjs':'pdf.cjs','adm-zip':'zip.cjs','node:crypto':'compat.cjs',
    'node:worker_threads':'compat.cjs','node:timers/promises':'compat.cjs'
  };
  build.onResolve({filter:/.*/},({path:id})=>{
    if (Object.hasOwn(map,id)) return {path:browser(map[id])};
    if (id==='node:path') return {path:require.resolve('path-browserify')};
    if (id==='./pdfjs/build/pdf.mjs') return {path:id,external:true};
    if (['node:fs','node:net','node:child_process','node:url','node:vm','katex','katex-inline-css'].includes(id))
      return {namespace:'local',path:id};
  });
  build.onLoad({filter:/.*/,namespace:'local'},({path:id})=>{
    let contents='module.exports={}';
    if(id==='node:fs') contents="module.exports=require('./storage.cjs').fs";
    if(id==='katex') contents='module.exports=window.katex';
    if(id==='katex-inline-css'){
      const css=read(katex+'katex.min.css').replace(/url\((fonts\/[^)]+)\)/g,(_,file)=>
        'url(data:font/'+path.extname(file).slice(1)+';base64,'+fs.readFileSync(path.join(root,katex,file)).toString('base64')+')');
      contents='module.exports='+JSON.stringify(css);
    }
    return {contents,resolveDir:browser('.')};
  });
}};
async function build(){
  fs.rmSync(dist,{recursive:true,force:true});
  fs.mkdirSync(dist,{recursive:true});
  const html=read('src/ui/web.html')
    .replaceAll('/mark.svg','./mark.svg')
    .replaceAll('../../node_modules/katex/dist/','katex/')
    .replaceAll('../planner/','planner/')
    .replace("connect-src 'self';","connect-src 'self' https: http://localhost:* http://127.0.0.1:*; worker-src 'self' blob:;")
    .replace('正在连接本机学习资料库','正在打开浏览器资料库')
    .replace('  <script src="web-client.js" defer></script>','')
    .replace('  <script src="app.js" defer></script>','')
    .replace('  <script src="planner/catalog.js" defer></script>','')
    .replace('  <script src="planner/core.js" defer></script>','')
    .replace('  <script src="reader.js"',[
      '  <meta name="referrer" content="no-referrer">',
      ...['planner/catalog.js','planner/core.js','browser.js','app.js'].map(file=>'  <script src="'+file+'" defer></script>'),
      '  <script src="reader.js"'
    ].join('\n'));
  write('index.html',html);
  for (const [,file] of html.matchAll(/(?:href|src)="([-\w./]+\.(?:js|css|svg))"/g)){
    if(file==='browser.js') continue;
    const source = file.startsWith('planner/')?'src/':file.startsWith('katex/')?'node_modules/katex/dist/':'src/ui/';
    copy(source+(file.startsWith('katex/')?file.slice(6):file),file);
  }
  copy('src/ui/plates','plates');
  copy(katex+'fonts','katex/fonts');
  for(const name of ['build/pdf.mjs','build/pdf.worker.mjs','cmaps','iccs','standard_fonts','wasm','LICENSE']) copy(pdf+name,'pdfjs/'+name);
  for(const file of fs.readdirSync(path.join(root,'src/ui/vendor')).filter(n=>/\.(txt|md)$/i.test(n))) copy('src/ui/vendor/'+file,'vendor/'+file);
  for(const dep of ['katex','fflate','path-browserify','buffer','@noble/hashes','@xmldom/xmldom','nerdamer','base64-js','ieee754']) {
    const dir='node_modules/'+dep;
    for(const name of fs.readdirSync(path.join(root,dir)).filter(n=>/^licen[cs]e/i.test(n)))copy(dir+'/'+name,'licenses/'+dep+'/'+name);
  }
  await esbuild.build({...base,entryPoints:[path.join(root,'src/main.cjs')],outfile:path.join(dist,'browser.js'),
    inject:[browser('globals.mjs')],plugins:[adapter],loader:{'.md':'text'},
    define:{__dirname:'"/app"',__filename:'"/app/main.cjs"','process.platform':'"browser"'}});
  await esbuild.build({...base,stdin:{contents:"self.onmessage=e=>{self.job=e.data;require('./src/core/math-worker.cjs')}",resolveDir:root},
    outfile:path.join(dist,'math.js'),plugins:[{name:'math',setup(b){
      b.onResolve({filter:/^node:worker_threads$/},()=>({path:'worker',namespace:'local'}));
      b.onLoad({filter:/.*/,namespace:'local'},()=>({contents:"module.exports={parentPort:self,workerData:self.job}"}));
    }}]});
  const items = fs.readdirSync(dist,{recursive:true}).filter(n=>fs.statSync(path.join(dist,n)).isFile()).map(n=>n.replaceAll('\\','/'));
  const hash=createHash('sha256');
  for (const file of items) hash.update(file).update(fs.readFileSync(path.join(dist,file)));
  const cached = items.filter(n=>!n.startsWith('licenses/') && !/\.(txt|md|woff|ttf)$/.test(n));
  const sw=read('src/browser/offline.js');
  write('sw.js','const version="'+hash.update(sw).digest('hex').slice(0,16)+'", assets='+JSON.stringify(cached)+';\n'+sw);
  copy('LICENSE','LICENSE');
  const Zip=require('adm-zip'), archive=new Zip();
  archive.addLocalFolder(dist);
  const release=path.join(root,'release');
  fs.mkdirSync(release,{recursive:true});
  archive.writeZip(path.join(release,'学习助手-静态站点-'+require('../package.json').version+'.zip'));
  console.log('Static site ready:',dist);
}
build().catch(e=>{console.error(e.message);process.exitCode=1});
