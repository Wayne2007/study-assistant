const fs=require('node:fs'),path=require('node:path'),{_electron}=require('playwright');
const {renderDocument}=require('../src/core/export.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.test-artifacts','export-visual-qa');fs.mkdirSync(out,{recursive:true});
const host=path.join(root,'.build','export-visual-host.cjs');fs.mkdirSync(path.dirname(host),{recursive:true});
fs.writeFileSync(host,"const {app,BrowserWindow}=require('electron');app.whenReady().then(()=>{const w=new BrowserWindow({show:false,width:420,height:900,useContentSize:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});global.qaExport=require('../src/core/export.cjs').exportLearning;w.loadURL('data:text/html,<html><body>QA</body></html>');});app.on('window-all-closed',()=>app.quit());");
async function main(){const report=JSON.parse(fs.readFileSync(path.join(root,'.test-artifacts',process.argv[2]||`ui-report-${require('../package.json').version}.json`),'utf8'));const app=await _electron.launch({executablePath:require('electron'),args:[host],timeout:60000});try{const page=await app.firstWindow({timeout:15000}),network=[];page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});await page.goto(require('node:url').pathToFileURL(report.exports.html).href);await page.evaluate(()=>document.fonts.ready);const metrics=await page.evaluate(()=>({viewport:innerWidth,width:document.documentElement.scrollWidth,katex:document.querySelectorAll('.katex').length,images:document.images.length,loadedImages:[...document.images].every(i=>i.complete&&i.naturalWidth>0)}));if(metrics.width>metrics.viewport||!metrics.katex||!metrics.loadedImages||network.length)throw Error(JSON.stringify({metrics,network}));
const capture=async name=>{const data=await app.evaluate(async({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];return(await w.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64');});fs.writeFileSync(path.join(out,name),Buffer.from(data,'base64'));};await capture('mobile.png');
const math=String.raw`# 线性代数与高数 · 排版检查

## 矩阵与逆矩阵

$$A=\begin{pmatrix}1&2&3\\4&5&6\\7&8&10\end{pmatrix},\quad A^{-1}=\begin{pmatrix}-2/3&-4/3&1\\-2/3&11/3&-2\\1&-2&1\end{pmatrix}.$$

下面的推导须完整显示所有列，长公式在手机上可以横向滚动。

$$\lim_{x\to0}\frac{e^x-1-x-x^2/2}{x^3}=\lim_{x\to0}\frac{x^3/6+o(x^3)}{x^3}=\frac16.$$

$$S=\frac{1}{1+x}+\frac{2}{1+x^2}+\frac{3}{1+x^3}+\frac{4}{1+x^4}+\frac{5}{1+x^5}+\frac{6}{1+x^6}+\frac{7}{1+x^7}+\frac{8}{1+x^8}+\frac{9}{1+x^9}.$$

## 分段条件

$$f(x)=\begin{cases}\frac{\sin x}{x},&x\ne0,\\1,&x=0.\end{cases}$$

中文说明与数学符号应清楚显示，不能遮挡、裁去矩阵边缘。`;
const html=path.join(out,'math.html');fs.writeFileSync(html,renderDocument(math,{pageSize:'A5'}),'utf8');await page.goto(require('node:url').pathToFileURL(html).href);await page.evaluate(()=>document.fonts.ready);await capture('mobile-math.png');const sample={version:require('../package.json').version,courses:[{id:'linear',name:'线性代数'}],chapters:[{id:'c',courseId:'linear',name:'矩阵与长公式',notes:math}],exercises:[],knowledge:[],similarGroups:[],materials:[]};await app.evaluate(async({BrowserWindow},{data,root,file})=>global.qaExport({data,root,options:{courseId:'linear',format:'pdf',pageSize:'A5'},destination:file,BrowserWindow}),{data:sample,root:out,file:path.join(out,'math.pdf')});const learningRoot=path.join(path.dirname(report.exports.pdf),'data');const learningData=JSON.parse(fs.readFileSync(path.join(learningRoot,'library.json'),'utf8'));await app.evaluate(async({BrowserWindow},{data,root,file})=>global.qaExport({data,root,options:{courseId:'calculus',format:'pdf',pageSize:'A5',includeSources:true,includeExcluded:true,includeHistory:true},destination:file,BrowserWindow}),{data:learningData,root:learningRoot,file:path.join(out,'full-course.pdf')});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({metrics,networkRequests:network.length},null,2));console.log(JSON.stringify({metrics,networkRequests:network.length,output:out}));}finally{await app.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
