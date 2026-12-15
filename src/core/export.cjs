const fs=require('node:fs');
const path=require('node:path');
const katex=require('katex');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function markdownHtml(input) {
  const maths=[];
  const value=String(input||'').replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g,(all,a,b,c,d)=>{
    const i=maths.push(katex.renderToString(a||b||c||d,{displayMode:!!(a||b),throwOnError:false,trust:false,strict:'ignore',maxExpand:500}))-1;return `@@M${i}@@`;
  });
  return esc(value).replace(/\n(?=#{1,6} )/g,'\n\n').replace(/^(#{1,6} [^\n]+)\n(?!\n)/gm,'$1\n\n').split(/\n\s*\n/).map(p=>{
    const lines=p.split('\n');if(/^#{1,6} /.test(lines[0])){const line=lines.shift(),level=Math.min(6,line.match(/^#+/)[0].length);return `<h${level}>${line.replace(/^#+ /,'')}</h${level}>`+(lines.length?`<p>${lines.join('<br>')}</p>`:'');}
    return `<p>${lines.map(l=>/^[-*] /.test(l)?'• '+l.slice(2):l).join('<br>')}</p>`;
  }).join('').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/@@M(\d+)@@/g,(_,i)=>maths[i]||'');
}
function inlineMathCss() {
  if (process.platform === 'browser') return require('katex-inline-css');
  const root=path.dirname(require.resolve('katex/package.json'));
  return fs.readFileSync(path.join(root,'dist','katex.min.css'),'utf8').replace(/url\(([^)]+)\)/g,(_all,url)=>{
    const relative=url.replace(/["']/g,'');if(!relative.startsWith('fonts/'))return 'url()';
    const file=path.join(root,'dist',relative);if(!fs.existsSync(file))return 'url()';
    const type=relative.endsWith('.woff2')?'font/woff2':relative.endsWith('.woff')?'font/woff':'font/ttf';
    return `url(data:${type};base64,${fs.readFileSync(file).toString('base64')})`;
  });
}
function selectContent(data,options) {
  const o={scope:'course',includeSolutions:true,includePersonal:true,includeExcluded:false,includeHistory:false,includeSources:false,includeKnowledgeDetails:false,...options};
  if(!['course','chapter','exercise','notes','review'].includes(o.scope))throw Error('导出范围无效。');
  const course=data.courses.find(c=>c.id===o.courseId);if(!course)throw Error('请选择课程。');
  let chapters=data.chapters.filter(c=>c.courseId===course.id&&!c.archived);
  if(o.scope==='chapter'){chapters=chapters.filter(c=>c.id===o.chapterId);if(!chapters.length)throw Error('请选择有效章节。');}
  let exercises=data.exercises.filter(e=>e.courseId===course.id&&(o.includeExcluded||e.included));
  if(o.scope==='exercise'){exercises=exercises.filter(e=>e.id===o.exerciseId);if(!exercises.length)throw Error('请选择题目，或勾选包含暂停复习的题。');chapters=chapters.filter(c=>exercises.some(e=>e.chapterId===c.id));}
  if(o.scope==='chapter')exercises=exercises.filter(e=>e.chapterId===o.chapterId);
  if(o.scope==='notes')exercises=[];
  if(o.scope==='review'){exercises=exercises.filter(e=>e.attempts?.length||e.mastery==='review'||e.review);chapters=chapters.filter(c=>exercises.some(e=>e.chapterId===c.id));}
  const knowledge=(data.knowledge||[]).filter(n=>chapters.some(c=>c.id===n.chapterId)&&o.scope!=='exercise'&&o.scope!=='review');
  const groups=(data.similarGroups||[]).filter(g=>g.courseId===course.id&&g.exerciseIds.filter(id=>exercises.some(e=>e.id===id)).length>=2);
  return {options:o,course,chapters,exercises,knowledge,groups,materials:data.materials};
}
function sourceText(data,item) {
  const m=data.materials.find(m=>m.id===item.materialId);return m?`${m.name} · 第 ${(item.sourcePages||[]).join('、')} 页`:item.demo?'内置演示内容':'手动整理';
}
function buildMarkdown(data,options,{sourceImage=()=>[]}={}) {
  const s=selectContent(data,options),o=s.options,lines=[`# ${s.course.name} · 学习笔记`, '',`导出日期：${new Date().toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'})} · 拾题 ${data.version}`, ''];
  if(o.scope==='course'&&o.includePersonal)for(const n of data.assistant?.notes||[]){
 if(n.courseId!==s.course.id)continue;
 lines.push('## '+n.title,'',n.content,'');
 if(n.source)lines.push('来源 · '+n.source.title+(n.source.kind==='video'?' '+n.source.url+'&t='+Math.floor(n.source.position):'')+require('./course-library.cjs').referenceText(n.source),'');
 if(o.includeHistory)for(const r of n.revisions||[])lines.push('### 历史版本 '+r.version,r.content,'');
 }
  for(const c of s.chapters) {
    lines.push(`## ${c.name}`,'');
    if(o.scope!=='exercise'&&o.scope!=='review') {
      const items=s.knowledge.filter(n=>n.chapterId===c.id);
      if(items.length||c.notes)lines.push('### 章节考前速记','');
      for(const n of items) {
        lines.push(`#### ${n.title}`,`类型：${({definition:'定义',theorem:'定理',property:'性质',formula:'公式',concept:'概念'})[n.kind]||'知识点'}`,`来源：${sourceText(data,n)}`,'',n.statement,'');
        for(const [key,label]of[['conditions','适用条件'],['misconceptions','易错提醒'],...(o.includeKnowledgeDetails?[['explanation','理解与说明'],['connections','概念联系']]:[])])if(n[key])lines.push(`**${label}**`,n[key],'');
        if(o.includeSources)lines.push(...sourceImage(n).map(src=>`![${n.title} 的引用原页](${src})`),'');
        if(o.includeHistory&&n.revisions?.length)for(const r of n.revisions){lines.push(`##### 笔记旧版本 ${r.at}`,r.snapshot.title||'','');for(const key of ['statement','conditions','explanation','connections','misconceptions'])if(r.snapshot[key])lines.push(r.snapshot[key],'');}
      }
      if(c.notes&&o.includePersonal)lines.push('#### 我的章节笔记',c.notes,'');
      if(c.methods&&o.includeSolutions)lines.push('### 章节解题方法',c.methods,'');
      if(o.includeHistory)for(const r of c.revisions||[]){lines.push(`#### 章节旧版本 ${r.at}`,r.snapshot.name||'','');if(o.includePersonal&&r.snapshot.notes)lines.push(r.snapshot.notes,'');if(o.includeSolutions&&r.snapshot.methods)lines.push(r.snapshot.methods,'');}
    }
    for(const e of s.exercises.filter(e=>e.chapterId===c.id)) {
      lines.push(`### ${e.title}`,`难度：${require('../ui/study-format.js').level(e)}/10${e.difficultyEstimated||e.difficultyLevel==null?'（旧评级参考）':''} · ${e.included?'参与复习':'暂停复习'} · 标签：${(e.tags||[]).join('、')}`,`来源：${sourceText(data,e)}`,'','#### 题目',e.problem,'');
      if(e.uncertainty)lines.push('**需要核对**',e.uncertainty,'');
      if(o.includeSolutions) {
        lines.push('#### 解题入口',e.hint||'','',e.approach||'','');
        for(const [i,step]of(e.steps||[]).entries())lines.push(`#### 第 ${i+1} 步：${step.title}`,step.content,'','##### 说明与依据',step.reason,'');
        lines.push('#### 结果',e.answer,'','#### 易错点',...(e.pitfalls||[]).map(p=>'- '+p),'','#### 方法提炼',e.method||'','');
        lines.push('#### 计算复核状态',e.verification||'仅 AI 推导，未计算复核','');
        if(e.verificationResult) {
          lines.push(e.verificationResult.message||'','');
          for(const check of e.verificationResult.checks||[])lines.push(`- ${check.label||check.type}：${check.expression}；预期 ${check.expected}；工具结果 ${check.actual||'未确认'}；状态 ${check.status}；${check.assumptions||''} ${check.detail||''}`);
          lines.push('');
        }
      }
      if(o.includePersonal) {
        if(e.notes)lines.push('#### 我的笔记',e.notes,'');
        if(e.selfAnswer)lines.push('#### 我的作答',e.selfAnswer,'');
        if(o.includeSolutions)for(const chat of e.chats||[])lines.push('#### 追问',chat.context?.selection?`引用：${chat.context.selection}`:'',chat.context?.stepIndex!=null?`针对第 ${chat.context.stepIndex+1} 步`:'',`问：${chat.question}`,'',chat.answer,'');
        if(e.attempts?.length){lines.push('#### 复习记录','');for(const a of e.attempts)lines.push(`- ${a.at}：${({independent:'独立做出',hinted:'提示后做出',failed:'没做出'})[a.result]}；错误原因：${a.errorReason||'未填写'}；下次复习：${a.nextDue}`,a.answer?`作答：${a.answer}`:'');lines.push('');}
      }
      if(o.includeHistory)for(const r of e.revisions||[]) {lines.push(`#### 修订前版本 ${r.at}`,r.snapshot.problem||'','');if(o.includeSolutions)lines.push(r.snapshot.approach||'',...(r.snapshot.steps||[]).flatMap(step=>[step.title,step.content,step.reason]),r.snapshot.answer||'','');}
      if(o.includeSources)lines.push(...sourceImage(e).map(src=>`![${e.title} 的引用原页](${src})`),'');
    }
  }
  if(s.groups.length&&o.includeSolutions) {
    lines.push('## 相似题与变式','');
    for(const g of s.groups){lines.push(`### ${g.title}`,g.method,'');for(const row of g.comparisons||[]){const e=s.exercises.find(e=>e.id===row.exerciseId);if(e)lines.push(`#### ${e.title}`,`条件差异：${row.difference}`,`方法影响：${row.effect}`,'');}}
  }
  return lines.filter(x=>x!==undefined).join('\n');
}
function renderDocument(markdown,{title='学习笔记',pageSize='A5'}={}) {
  const images=[];
  const text=markdown.replace(/!\[([^\]]*)\]\((data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+)\)/g,(_,alt,src)=>{const i=images.push(`<figure><img src="${src}" alt="${esc(alt)}"><figcaption>${esc(alt)}</figcaption></figure>`)-1;return `\n\n@@IMG${i}@@\n\n`;});
  const html=markdownHtml(text).replace(/<p>(@@IMG\d+@@)<\/p>/g,'$1').replace(/@@IMG(\d+)@@/g,(_,i)=>images[i]||'');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; base-uri 'none'"><title>${esc(title)}</title><style>${inlineMathCss()}\n:root{color-scheme:light}*{box-sizing:border-box}body{margin:0 auto;padding:25px 20px;max-width:760px;background:#fffdf7;color:#302f2a;font:16px/1.85 'Microsoft YaHei','Noto Sans CJK SC',sans-serif;overflow-wrap:anywhere}h1{font-size:27px;line-height:1.45;border-bottom:1px solid #c7ccb9;padding-bottom:15px}h2{font-size:23px;margin-top:35px;color:#3e5c4d}h3{font-size:19px;margin-top:25px}h4,h5,h6{font-size:16px;margin:20px 0 10px}p{margin:9px 0 14px}strong{color:#4d5e43}.katex-display{margin:17px 0;max-width:100%}.katex{font-size:1.1em}figure{margin:18px 0;break-inside:avoid}img{display:block;max-width:100%;max-height:155mm;object-fit:contain;margin:auto}figcaption{font-size:11px;color:#716d62;text-align:center}h1,h2,h3,h4{break-after:avoid}p{orphans:3;widows:3}@page{size:${pageSize==='A4'?'A4':'A5'};margin:13mm 12mm 16mm}@media print{body{max-width:none;padding:0;background:#fff;font-size:11pt;line-height:1.7}h1{font-size:21pt}h2{font-size:17pt;break-before:page}h3{font-size:14pt}h4,h5,h6{font-size:11pt}a{color:inherit}figure{max-width:100%}.katex-display{white-space:normal}}@media(max-width:480px){body{padding:18px 16px;font-size:16px}h1{font-size:24px}h2{font-size:21px}.katex-display{overflow-x:auto;overflow-y:hidden;padding:8px 0}}</style></head><body>${html}</body></html>`;
}
function sourceAssets(data,root,item) {
  const m=data.materials.find(m=>m.id===item.materialId);if(!m)return [];
  return (item.sourcePages||[]).flatMap(page=>{const slide=m.slides.find(s=>s.page===page);return(slide?.preview?[slide.preview]:slide?.images||[]).map(name=>{
    if(path.basename(name)!==name)throw Error('来源图片路径无效。');
    const file=path.join(root,'materials',m.id,name);if(!fs.existsSync(file))return null;
    return {name:`${m.id}-${name}`,file,mime:/\.png$/i.test(name)?'image/png':/\.webp$/i.test(name)?'image/webp':'image/jpeg'};
  }).filter(Boolean);});
}
async function exportLearning({data,root,options,destination,BrowserWindow}) {
  const format=options.format;if(!['md','html','pdf'].includes(format))throw Error('请选择 Markdown、HTML 或 PDF。');
  const used=new Map(),assetDir=path.basename(destination,path.extname(destination))+'-assets';
  const markdown=buildMarkdown(data,options,{sourceImage:item=>sourceAssets(data,root,item).map(asset=>{
    used.set(asset.name,asset);return format==='md'?`${encodeURIComponent(assetDir)}/${encodeURIComponent(asset.name)}`:`data:${asset.mime};base64,${fs.readFileSync(asset.file).toString('base64')}`;
  })});
  if(format==='md') {
    if(used.size){fs.mkdirSync(path.join(path.dirname(destination),assetDir),{recursive:true});for(const asset of used.values())fs.copyFileSync(asset.file,path.join(path.dirname(destination),assetDir,asset.name));}
    fs.writeFileSync(destination,markdown,'utf8');return {path:destination,assets:used.size,format};
  }
  const html=renderDocument(markdown,{title:data.courses.find(c=>c.id===options.courseId)?.name,pageSize:options.pageSize});
  if(format==='html'){fs.writeFileSync(destination,html,'utf8');return {path:destination,format};}
  if(process.platform==='browser') return BrowserWindow.printDocument(html,destination);
  const tempDir=path.join(root,'export-temp');fs.mkdirSync(tempDir,{recursive:true});const tempFile=path.join(tempDir,`export-${Date.now()}.html`);fs.writeFileSync(tempFile,html,'utf8');
  const window=new BrowserWindow({show:false,width:900,height:1000,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
  try {
    window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    await window.loadFile(tempFile);
    const printableWidth=((options.pageSize==='A4'?210:148)-24)*96/25.4;
    await window.webContents.executeJavaScript(`(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=r;i.onerror=r})));for(const node of document.querySelectorAll('.katex-display')){const inner=node.querySelector('.katex');if(!inner)continue;inner.style.width='max-content';inner.style.margin='0 auto';const available=Math.min(document.body.clientWidth,${printableWidth});const width=inner.getBoundingClientRect().width;if(width>available)inner.style.fontSize=(1.1*available/width)+'em';}return true;})()`);
    const pdf=await window.webContents.printToPDF({printBackground:true,pageSize:options.pageSize==='A4'?'A4':'A5',preferCSSPageSize:true,generateTaggedPDF:true,generateDocumentOutline:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font-size:8px;text-align:center;width:100%;color:#777"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',margins:{top:0.45,bottom:0.55,left:0.4,right:0.4}});
    fs.writeFileSync(destination,pdf);return {path:destination,format,bytes:pdf.length};
  } finally {window.destroy();fs.unlinkSync(tempFile);}
}
module.exports={esc,markdownHtml,selectContent,buildMarkdown,renderDocument,exportLearning};
