const { app, BrowserWindow, ipcMain, dialog, safeStorage, Menu, shell, net, protocol } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFile } = require('node:child_process');
const { Store, id, VERSION } = require('./core/store.cjs');
const {inspectPresentation,preparePresentation,removeUncommittedImport}=require('./core/import-ppt.cjs');
const { completion, parseResults, makeBatches, analysisMessage, validateSettings,requestBody } = require('./core/ai.cjs');
const {ResponseCache,validatedRequest}=require('./core/cost.cjs');
const {readGuide,guideState,markGuideSeen}=require('./core/guide.cjs');
const { emptyUsage, accumulateUsage, usageMilestone, processTasks, runQueue } = require('./core/jobs.cjs');
const learning=require('./core/learning.cjs');
const management=require('./core/manage.cjs');
const {buildContentMap,unitPages,parseUnitResult,parseObject,validateUnits,knowledgePrompt,compactKnowledgeMessage,parseCompactKnowledge}=require('./core/content.cjs');
const {runChecks,validateChecks}=require('./core/math-check.cjs');
const {exportLearning}=require('./core/export.cjs');
const {TITLEBAR,installWindowChrome}=require('./core/window-chrome.cjs');
const {registerPdfScheme,installPdfProtocol,extractPdf}=require('./core/pdf.cjs');
registerPdfScheme(protocol);
app.setName('StudyAssistant');
app.setPath('userData',path.join(app.getPath('appData'),'StudyAssistant'));
if (process.env.SHITI_TEST_DATA) app.setPath('userData', path.resolve(process.env.SHITI_TEST_DATA));
let win, store, activeJob = null, queuePrefix = '', lastProgress = null;
const ownsInstance = app.requestSingleInstanceLock();
if (!ownsInstance) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
async function requestAI(settings, messages, options = {}) {
  const texts=messages.flatMap(m=>typeof m.content==='string'?[m.content]:(m.content||[]).filter(x=>x.type==='text').map(x=>x.text)).join('\n');
  const currentCourse=store?.data.courses.find(c=>texts.includes(`课程：${c.name}。`));
  if(currentCourse&&!['calculus','linear'].includes(currentCourse.id)&&currentCourse.mode!=='math'){
    settings={...settings,subjectMode:'general'};
    messages=messages.map(m=>({...m,content:typeof m.content==='string'?m.content+'\n本课程使用通用学科整理：按学科需要保留解释、事实、案例和操作，数学专属排版要求不适用于非数学内容。':m.content.map(x=>x.type==='text'?{...x,text:x.text+'\n本课程按通用学科整理，保留该学科知识与案例，不把步骤强行写为数学符号；纯理论页可归为concept。'}:x)}));
  }
  const started = Date.now(), base = lastProgress?.message || '正在等待 AI 回复…';
  const waiting = setInterval(() => progress(`${base}（已等待 ${Math.floor((Date.now() - started) / 1000)} 秒，可随时取消）`), 30000);
  waiting.unref();
  try {
    const invoke=(s,m,o)=>completion(s,m,{...o,fetchImpl:(...args)=>net.fetch(...args),onUsage:usage=>{
      store.data.aiUsage ||= emptyUsage();
      const task = activeJob?.usage || emptyUsage(), before = task.total;
      accumulateUsage(task, usage); accumulateUsage(store.data.aiUsage, usage);
      const step = settings.tokenNotifyStep || 50000;
      const milestone = usageMilestone(before, task.total, step);
      let notice = null;
      if (milestone !== null) {
        notice = { at: new Date().toISOString(), message: `本轮任务累计已用 ${task.total.toLocaleString('zh-CN')} token，达到 ${milestone.toLocaleString('zh-CN')} 提醒档位。任务继续处理。` };
        store.data.aiUsage.notices.push(notice);
        store.data.aiUsage.notices = store.data.aiUsage.notices.slice(-20);
      }
      store.save();
      win?.webContents.send('usage-update', { usage: structuredClone(store.data.aiUsage), task: structuredClone(task), notice });
      options.onUsage?.(usage);
    }});
    const cache=new ResponseCache(store.root),eligible=options.cache!==false&&options.task&&options.task!=='ask'&&(!options.json||options.validate)&&!options.deep;
    return await cache.run({key:cache.key(settings,requestBody(settings,messages,options)),signal:options.signal,validate:options.validate,enabled:!!eligible,onHit:()=>{store.data.aiUsage ||= emptyUsage();store.data.aiUsage.localCacheHits=(store.data.aiUsage.localCacheHits||0)+1;store.save();progress('已复用相同内容的本地 AI 结果，没有再次调用服务。');win?.webContents.send('usage-update',{usage:structuredClone(store.data.aiUsage),task:structuredClone(activeJob?.usage||emptyUsage())});}},()=>validatedRequest(settings,messages,{...options,onRepair:()=>{progress('正在轻量修复回答格式，已完成内容保留…');options.onRepair?.();}},invoke));
  } finally { clearInterval(waiting); }
}
const entry = path.join(__dirname, 'ui', 'index.html');
const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');
function settingsRead(includeKey = false) {
  const raw = fs.existsSync(settingsPath()) ? JSON.parse(fs.readFileSync(settingsPath(), 'utf8')) : {};
  const out = { baseUrl: raw.baseUrl || '', model: raw.model || '', vision: raw.vision ?? true, tokenNotifyStep: raw.tokenNotifyStep || 50000, thinkingMode:raw.thinkingMode||'economy',reasoningAdapter:raw.reasoningAdapter||'auto',hasKey: !!raw.encryptedKey };
  if (includeKey && raw.encryptedKey) {
    try { out.apiKey = safeStorage.decryptString(Buffer.from(raw.encryptedKey, 'base64')); }
    catch { throw new Error('无法解密原来的 AI 密钥，请在设置中重新填写。'); }
  }
  return out;
}
function settingsSave(input) {
  const checked = validateSettings(input);
  const previous = fs.existsSync(settingsPath()) ? JSON.parse(fs.readFileSync(settingsPath(), 'utf8')) : {};
  let encryptedKey = input.clearKey ? '' : previous.encryptedKey || '';
  if (input.apiKey) {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('系统加密不可用，密钥没有保存。');
    encryptedKey = safeStorage.encryptString(String(input.apiKey).trim()).toString('base64');
  }
  const record = { baseUrl: checked.baseUrl, model: checked.model, vision: checked.vision, tokenNotifyStep: checked.tokenNotifyStep,thinkingMode:checked.thinkingMode,reasoningAdapter:checked.reasoningAdapter, encryptedKey };
  const tmp = settingsPath() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(record, null, 2), 'utf8');
  fs.renameSync(tmp, settingsPath());
  return settingsRead();
}
function progress(message, extra = {}) {
  lastProgress = { message, ...extra };
  win?.webContents.send('job-progress', { message: queuePrefix && message ? `${queuePrefix} · ${message}` : message, ...extra });
}
function handle(name, fn) {
  ipcMain.handle(name, async (event, ...args) => {
    if (event.senderFrame?.url !== pathToFileURL(entry).href) return { ok: false, error: '请求来源无效。' };
    try { return { ok: true, data: await fn(...args) }; }
    catch (e) { return { ok: false, error: e.message || '操作未完成，请重试。' }; }
  });
}
function materialById(mid) { const m = store.data.materials.find(m => m.id === mid); if (!m) throw new Error('课件不存在。'); return m; }
function materialDir(mid) { materialById(mid); return path.join(store.root, 'materials', mid); }
async function renderMaterial(m,signal) {
  const dir = materialDir(m.id);
  if(m.type==='pdf'){
    if(inspectPresentation(path.join(dir,m.sourceFile)).hash!==m.hash)throw Error('本地 PDF 副本已改动，请重新导入。');
    const result=await extractPdf(path.join(dir,m.sourceFile),dir,{BrowserWindow,ipcMain,signal,progress});
    if(result.slides.length!==m.slides.length)throw Error('PDF 页数发生变化，请重新导入。');
    for(const s of m.slides)s.preview=`slide-${s.page}.png`;m.previewWarning='';store.save();return m.slides.length;
  }
  progress('正在生成原页预览，可能需要等待 PowerPoint 启动…');
  const result = await new Promise(resolve => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(app.isPackaged ? process.resourcesPath : app.getAppPath(), 'scripts', 'render-ppt.ps1'), '-InputFile', path.join(dir, m.sourceFile), '-OutputDirectory', dir],
      { windowsHide: true, timeout: 180000, maxBuffer: 100000 }, (error, stdout) => resolve({ error, stdout: stdout || '' }));
  });
  for (const s of m.slides) if (fs.existsSync(path.join(dir, `slide-${s.page}.png`))) s.preview = `slide-${s.page}.png`;
  const count = m.slides.filter(s => s.preview).length;
  m.previewWarning = count === m.slides.length ? '' : result.stdout.includes('BUSY') ? 'PowerPoint 或 WPS 演示正在使用中，为避免干扰未生成原页预览。关闭它后可重试生成。' : '原页预览未完整生成。可检查本机 PowerPoint 或兼容 WPS 接口后重试；目前可查看提取文字和嵌入图片。';
  store.save();
  return count;
}
async function job(fn) {
  if (activeJob) throw new Error('已有任务正在处理，请等待完成或先取消。');
  activeJob = new AbortController();
  activeJob.usage = emptyUsage();
  progress('正在开始任务…');
  try { return await fn(activeJob.signal); }
  finally { activeJob = null; queuePrefix = ''; progress('', { done: true }); }
}
async function summarizeChapter(chapterId, signal, {cache=true}={}) {
  const chapter = store.data.chapters.find(c => c.id === chapterId);
  if (!chapter) throw new Error('章节不存在。');
  const exercises = store.data.exercises.filter(e => e.chapterId === chapterId && e.included);
  if (!exercises.length) throw new Error('请先收录本章例题。');
  progress(`正在根据「${chapter.name}」的例题归纳共性方法…`);
  const text = await requestAI(settingsRead(true), [{ role: 'user', content: `请仅根据以下 ${chapter.name} 的例题写章节方法总结，不虚构例题。按“题目特征→方法选择→适用条件→典型误区”组织，比较相似方法的选择依据，并引用对应例题标题。不要重复完整推导，不堆叠同义解释。识别疑问应保留。\n${JSON.stringify(exercises.map(e => ({ title: e.title, problem: e.problem, method: e.method, approach: e.approach, uncertainty: e.uncertainty })))}` }], { signal,task:'summary',cache });
  chapter.methods = text; chapter.summaryBasis = exercises.map(e => e.id); chapter.summaryBasisVersions=Object.fromEntries(exercises.map(e=>[e.id,e.contentVersion||1]));chapter.summaryAt = new Date().toISOString(); store.save();
}
async function analyzeMaterial(mid, signal, { summarize = true, notesOnly=false } = {}) {
  const settings = validateSettings(settingsRead(true));
  const m = materialById(mid);
  if(m.type==='pdf'&&!settings.vision)throw Error('PDF 课件按原页识别，请启用“发送图片”并选择支持视觉输入的模型；提取文字仅作辅助。');
  if (!notesOnly&&m.contentMap?.fullDone) return { added: 0, message: '这份课件已经处理完成。' };
  if (!settings.vision && m.slides.some(s => s.unsupported || !s.text.trim())) throw new Error('课件含有图片页或嵌入公式，请启用“发送图片”并使用视觉模型，避免漏识别。');
  if (settings.vision && m.slides.some(s => !s.text.trim() && !s.preview && !s.images.length)) throw new Error('部分页面既没有可用文字也没有图片，请先生成原页预览后再分析。');
  const previousStatus=m.status;
  m.status = 'analyzing'; m.lastError = ''; store.save();
  let added = 0, notesAdded=0;
  try {
    const map=await buildContentMap(m,materialDir(mid),settings,{request:requestAI,signal,save:()=>store.save(),progress});
    const units=map.units.filter(u=>!notesOnly||u.kind!=='exercise');
    for(let i=0;i<units.length;i++) {
      if(signal.aborted)throw Error('处理已取消，已完成的内容已保留。');
      const unit=units[i];if(unit.done)continue;
      const table=unit.kind==='exercise'?'exercises':'knowledge';
      const originalItems=JSON.stringify(store.data[table].filter(x=>x.materialId===mid&&x.unitId===unit.id));
      const pages=unitPages(unit),batch=pages.map(p=>m.slides.find(s=>s.page===p));
      progress(`${unit.kind==='exercise'?'整题讲解':'章节知识笔记'} ${i+1}/${units.length}：${unit.title}（第 ${unit.startPage}–${unit.endPage} 页）…`,{current:i+1,total:units.length});
      const msg=analysisMessage(m,batch,materialDir(mid),settings,{task:unit.kind==='exercise'?'exercise':'knowledge'});
      if(unit.kind==='exercise') {
        msg.content[0].text=`任务：COMPLETE_EXERCISE。已先识别完整题目范围：${JSON.stringify(unit)}。这批页面属于一个完整题目，不能按单页拆成不同题目。${learning.feedbackContext(store.data,m.courseId)}\n可选生成 verificationChecks 供独立计算工具核对具体结果，例如 [{"type":"limit","expression":"sin(x)/x","variable":"x","point":"0","expected":"1","label":"最终极限","assumptions":"实变量双侧极限"}]。仅支持 limit、definite_integral、derivative、identity、determinant、inverse、matrix_product，表达式用普通计算语法（不是 LaTeX），矩阵用 matrix([1,2],[3,4])。definite_integral 需 lower/upper；matrix_product 需 right。不能用计算式代替讲解，不可声称已验算。\n`+msg.content[0].text;
      } else msg.content[0].text=knowledgePrompt(unit,pages)+msg.content[0].text;
      try {
        const raw=await requestAI(settings,[msg],{signal,json:true,cache:!unit.retryRequested,task:unit.kind==='exercise'?'exercise':'knowledge',validate:raw=>parseUnitResult(raw,unit,pages),onRepair:()=>{unit.formatRepaired=true;}});
        const items=parseUnitResult(raw,unit,pages);
        if(signal.aborted)throw Error('处理已取消，当前范围原内容已保留。');
        if(unit.retryRequested){
          if(JSON.stringify(store.data[table].filter(x=>x.materialId===mid&&x.unitId===unit.id))!==originalItems)throw Error('整理期间内容已修改，本范围未覆盖新内容，请重试。');
          const result=management.refreshUnit(store,mid,unit,items.map(x=>({...x,chapter:unit.chapter})));
          if(unit.kind==='exercise')added+=result.added;else notesAdded+=result.added;
          unit.retainedOldItems=result.retained;
        }else if(unit.kind==='exercise')added+=store.addResults(mid,items.map(e=>({...e,chapter:unit.chapter,unitId:unit.id})));
        else notesAdded+=learning.addKnowledge(store,mid,unit.id,items.map(n=>({...n,chapter:unit.chapter})));
        unit.skipped=!items.length;unit.skipReason=items.length?'':'模型未从此概念范围提取到独立知识点，未生成笔记；请对照原页，可在范围校对中勾选重新处理。';
        unit.done=true;unit.retryRequested=false;unit.lastError='';store.save();
      } catch(error) {
        unit.lastError=error.message;store.save();
        if(signal.aborted||!['OUTPUT_TRUNCATED','CONTEXT_LIMIT','CONTENT_RESULT_INVALID','INVALID_JSON'].includes(error.code))throw error;
        // A complete exercise must not be silently fragmented to fit a provider's context.
        progress(`「${unit.title}」尚未得到完整结果，已保留范围并继续其他内容；完成后可单独重试。`);
      }
    }
    if (summarize) {
      const chapters = [...new Set(store.data.exercises.filter(e => e.materialId === mid && e.included).map(e => e.chapterId))];
      for (const cid of chapters) {
        const chapter = store.data.chapters.find(c => c.id === cid);
        const basis = store.data.exercises.filter(e => e.chapterId === cid && e.included).map(e => e.id).sort().join(',');
        if (!chapter.methods || [...(chapter.summaryBasis || [])].sort().join(',') !== basis||store.data.exercises.some(e=>e.chapterId===cid&&e.included&&chapter.summaryBasisVersions?.[e.id]!==e.contentVersion)) await summarizeChapter(cid, signal);
      }
    }
    map.notesDone=map.units.filter(u=>u.kind!=='exercise').every(u=>u.done);
    map.fullDone=map.units.every(u=>u.done);
    if(units.some(u=>!u.done))throw Error(`${units.filter(u=>!u.done).length} 个内容范围尚未完成，其余结果已保存；在“校对内容范围”查看具体原因，点击继续仅重试未完成项。`);
    m.status = map.fullDone?'ready':map.units.some(u=>u.done)?'partial':previousStatus; store.save();
  } catch (e) { m.status = m.contentMap?.units.some(u=>u.done) ? 'partial' : 'error'; m.lastError = e.message; store.save(); throw e; }
  return { added,notesAdded };
}
if (ownsInstance) app.whenReady().then(() => {
  try { store = new Store(app.getPath('userData')); }
  catch (e) { dialog.showErrorBox('题库读取失败', e.message); app.quit(); return; }
  installPdfProtocol(protocol,app.getAppPath());
  win = new BrowserWindow({ width: 1440, height: 940, minWidth: 1000, minHeight: 700, show: !process.env.SHITI_TEST_DATA,
    title: `学习助手 ${VERSION}`, backgroundColor: '#f7f7fb',
    titleBarStyle:'hidden',titleBarOverlay:TITLEBAR,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (url !== pathToFileURL(entry).href) e.preventDefault(); });
  win.webContents.session.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: '编辑', submenu: [{ role: 'undo', label: '撤销' }, { role: 'redo', label: '重做' }, { type: 'separator' }, { role: 'cut', label: '剪切' }, { role: 'copy', label: '复制' }, { role: 'paste', label: '粘贴' }, { role: 'selectAll', label: '全选' }] },
    { label: '视图', submenu: [{ role: 'resetZoom', label: '实际大小' }, { role: 'zoomIn', label: '放大' }, { role: 'zoomOut', label: '缩小' }, { role: 'togglefullscreen', label: '全屏' }] }
  ]));
  installWindowChrome(win,handle);
  handle('bootstrap', () => ({ library: store.snapshot(), settings: settingsRead(), usage: store.data.aiUsage || emptyUsage(), version: VERSION,guide:{...guideState(store.root),content:readGuide()} }));
  handle('library', () => store.snapshot());
  require('./core/assistant-main.cjs').install({app,win,store,handle,job,settingsRead,requestAI,progress,dialog,shell,net,isBusy:()=>!!activeJob});
  const requireIdle=()=>{if(activeJob)throw Error('请先等待当前任务完成，或取消后再管理内容。');};
  handle('delete-preview',(kind,id)=>{const {bundle,...plan}=management.deletionPlan(store.data,kind,id);return plan;});
  handle('delete-item',(kind,id)=>{requireIdle();const trashId=management.removeItem(store,kind,id);return {trashId,library:store.snapshot()};});
  handle('trash-restore',id=>{requireIdle();management.restoreTrash(store,id);return store.snapshot();});
  handle('regenerate-material',(mid,scope='all')=>job(async signal=>{
    validateSettings(settingsRead(true));management.prepareRegeneration(store,mid,scope);
    return {...await analyzeMaterial(mid,signal,{notesOnly:scope==='notes'}),library:store.snapshot()};
  }));
  handle('guide-seen',()=>markGuideSeen(store.root));
  handle('settings-save', settingsSave);
  handle('settings-test', () => job(signal => requestAI(settingsRead(true), [{ role: 'user', content: '请只回复：连接正常。' }], { signal,task:'connection',cache:false })));
  handle('patch-exercise', (eid, patch) => store.patchExercise(eid, patch));
  handle('restore-exercise',(eid,rid)=>learning.restoreExercise(store,eid,rid));
  const regenerateExercise=(eid,deep)=>job(async signal=>{
    const e=store.data.exercises.find(e=>e.id===eid);if(!e)throw Error('题目不存在。');
    const version=e.contentVersion||1,settings=settingsRead(true),m=store.data.materials.find(m=>m.id===e.materialId);
    const msg=m?analysisMessage(m,m.slides.filter(s=>e.sourcePages.includes(s.page)),materialDir(m.id),settings):{role:'user',content:[{type:'text',text:'返回完整 exercises JSON。字段包含 title,chapter,sourcePages,difficulty,selectionReason,tags,problem,hint,approach,steps（title/content/reason）,answer,pitfalls,method,uncertainty。'}]};
    msg.content[0].text=`任务：${deep?'DEEPEN_EXERCISE':'REGENERATE_EXERCISE'}。为当前这一道题补充严谨、易懂的详细讲解，核对原条件，优先保留老师有效方法。不要改写成其他题。以下已校对题干是首要依据，若原页与题干冲突请写 uncertainty，不要擅自改题干。当前内容：${JSON.stringify({title:e.title,problem:e.problem,steps:e.steps,answer:e.answer,sourcePages:e.sourcePages,chapter:store.data.chapters.find(c=>c.id===e.chapterId)?.name})}\n`+msg.content[0].text;
    progress(deep?'正在深入重讲当前题目，会增加 AI 用量…':'正在重新整理本题解答，旧版本和学习记录保留…');
    const validate=raw=>{const items=parseResults(raw,e.sourcePages);if(items.length!==1)throw Error('深入讲解需只返回当前这一道题。');return items[0];};
    const raw=await requestAI(settings,[msg],{signal,json:true,task:'exercise',deep,cache:false,validate});
    const item=validate(raw),fields=['hint','approach','steps','answer','pitfalls','method','uncertainty'];
    if(signal.aborted)throw Error('重新整理已取消，原解答保留。');
    return store.patchExercise(eid,{...Object.fromEntries(fields.map(k=>[k,item[k]])),expectedVersion:version});
  });
  handle('deepen-exercise',eid=>regenerateExercise(eid,true));
  handle('regenerate-exercise',eid=>regenerateExercise(eid,false));
  async function regenerateKnowledge(nid,signal){
    const n=store.data.knowledge.find(x=>x.id===nid);if(!n)throw Error('笔记不存在。');
    const original=structuredClone(n),m=materialById(n.materialId),settings=settingsRead(true);
    const unit={title:n.title,kind:n.kind,chapter:store.data.chapters.find(c=>c.id===n.chapterId)?.name||'未分章'};
    const msg=analysisMessage(m,m.slides.filter(s=>n.sourcePages.includes(s.page)),materialDir(m.id),settings,{task:'knowledge'});
    msg.content[0].text=knowledgePrompt(unit,n.sourcePages)+`只重新整理当前这一个知识点，notes 数组必须恰好一条，不能混入同页其他知识点。当前条目仅供定位，结论和必要条件请核对原页：${JSON.stringify({title:n.title,statement:n.statement,conditions:n.conditions})}\n`+msg.content[0].text;
    const validate=raw=>{const items=parseUnitResult(raw,unit,n.sourcePages);if(items.length!==1)throw Error('重新整理笔记需恰好返回当前一个知识点，原笔记未更改。');return items[0];};
    progress(`正在重新整理「${n.title}」…`);
    const item=validate(await requestAI(settings,[msg],{signal,json:true,cache:false,task:'knowledge',validate}));
    if(signal.aborted)throw Error('重新整理已取消，原笔记保留。');
    if(JSON.stringify(store.data.knowledge.find(x=>x.id===nid))!==JSON.stringify(original))throw Error('笔记已修改，重新整理未覆盖新内容。');
    learning.editKnowledge(store,nid,{...item,expectedVersion:original.contentVersion||1});
  }
  handle('regenerate-knowledge',nid=>job(async signal=>{await regenerateKnowledge(nid,signal);return store.snapshot();}));
  handle('regenerate-chapter-notes',cid=>job(async signal=>{
    const notes=store.data.knowledge.filter(n=>n.chapterId===cid);if(!notes.length)throw Error('本章暂无笔记，请先从课件整理。');
    for(const n of notes){if(signal.aborted)throw Error('重新整理已取消，已完成的条目保留。');await regenerateKnowledge(n.id,signal);}return store.snapshot();
  }));
  handle('difficulty-feedback',(eid,rating)=>learning.feedback(store,eid,rating));
  handle('review-attempt',(eid,input)=>learning.reviewAttempt(store,eid,input));
  handle('chapter-edit',(cid,patch)=>learning.editChapter(store,cid,patch));
  handle('chapter-create',(courseId,name)=>{if(!store.data.courses.some(c=>c.id===courseId))throw Error('课程不存在。');if(typeof name!=='string'||!name.trim())throw Error('请填写章节名称。');learning.findOrCreateChapter(store,courseId,name);store.save();return store.snapshot();});
  handle('chapter-merge',(source,target)=>learning.mergeChapters(store,source,target));
  handle('chapter-undo',opid=>learning.undoChapterMerge(store,opid));
  handle('knowledge-edit',(nid,patch)=>learning.editKnowledge(store,nid,patch));
  handle('compact-knowledge',cid=>job(async signal=>{
    const chapter=store.data.chapters.find(c=>c.id===cid&&!c.archived);
    if(!chapter)throw Error('章节不存在或已归档。');
    const notes=structuredClone(store.data.knowledge.filter(n=>n.chapterId===cid));
    if(!notes.length)throw Error('本章还没有可精简的知识笔记。');
    const settings=settingsRead(true);let compacted=0;
    for(let i=0;i<notes.length;i+=8){
      if(signal.aborted)throw Error('精简已取消，已完成笔记及旧版本已保留。');
      const batch=notes.slice(i,i+8);
      progress(`正在精简「${chapter.name}」的考前速记 ${i+1}–${i+batch.length}/${notes.length}…`);
      const validate=raw=>parseCompactKnowledge(raw,batch);
      const raw=await requestAI(settings,[compactKnowledgeMessage(batch)],{signal,json:true,task:'knowledge',validate});
      if(signal.aborted)throw Error('精简已取消，已完成笔记及旧版本已保留。');
      if(chapter.archived)throw Error('章节已合并，本批精简未保存，请重新打开目标章节。');
      compacted+=learning.applyCompactKnowledge(store,batch,validate(raw));
    }
    return {compacted,library:store.snapshot()};
  }));
  handle('knowledge-restore',(nid,rid)=>{
    const n=store.data.knowledge.find(n=>n.id===nid),rev=n?.revisions?.find(r=>r.id===rid);if(!rev)throw Error('笔记修订版本不存在。');
    return learning.editKnowledge(store,nid,rev.snapshot);
  });
  handle('chapter-restore',(cid,rid)=>{
    const c=store.data.chapters.find(c=>c.id===cid),rev=c?.revisions?.find(r=>r.id===rid);if(!rev)throw Error('章节修订版本不存在。');
    return learning.editChapter(store,cid,rev.snapshot);
  });
  handle('verify',(eid,checks)=>job(async()=>{
    const e=store.data.exercises.find(e=>e.id===eid);if(!e)throw Error('题目不存在。');
    const specs=validateChecks(checks||e.verificationChecks);
    progress('正在使用本地计算工具核对结果…');
    const version=e.contentVersion||1,result=await runChecks(specs);
    if((e.contentVersion||1)!==version)throw Error('计算期间题目已修改，请重新复核。');
    e.verificationChecks=specs;e.verificationResult={...result,contentVersion:version};
    e.verification=({exact:'指定计算式已复核一致（非完整推导证明）',numeric:'指定计算式数值一致（非严格证明）',conflict:'计算结果与预期冲突，需核对',unverified:'本地计算未能确认结果'})[result.status];
    store.save();return structuredClone(e);
  }));
  handle('verification-plan',eid=>job(async signal=>{
    const e=store.data.exercises.find(e=>e.id===eid);if(!e)throw Error('题目不存在。');
    progress('正在提取需要独立复核的计算式…');
    const raw=await requestAI(settingsRead(true),[{role:'user',content:`任务：VERIFICATION_PLAN。只为本题可以用计算工具核对的最终结果或步骤生成计算式，不证明整题。返回 {"checks":[{"type":"limit|definite_integral|derivative|identity|determinant|inverse|matrix_product","expression":"普通数学计算语法，非LaTeX","expected":"预期结果，非LaTeX","variable":"x","point":"0","lower":"0","upper":"1","right":"矩阵乘法右矩阵","label":"本项核对什么","assumptions":"定义域及条件"}]}。矩阵用 matrix([1,2],[3,4])；双侧极限不存在可 expected=DNE。不能把原题无法确定的条件猜出来。数据：${JSON.stringify({problem:e.problem,steps:e.steps,answer:e.answer})}`}],{signal,json:true,task:'verification_plan',validate:raw=>validateChecks(parseObject(raw).checks)});
    const checks=validateChecks(parseObject(raw).checks);return {checks};
  }));
  handle('content-map',mid=>job(async signal=>{const m=materialById(mid);await buildContentMap(m,materialDir(mid),settingsRead(true),{request:requestAI,signal,save:()=>store.save(),progress});return store.snapshot();}));
  handle('content-map-edit',(mid,units)=>{
    if(!Array.isArray(units)||units.some(u=>u?.retry!=null&&typeof u.retry!=='boolean'))throw Error('范围重试选项无效。');
    const m=materialById(mid),next=validateUnits(units,m.slides.map(s=>s.page));
    if(new Set(next.map(u=>u.id)).size!==next.length)throw Error('内容范围标识重复，请重新打开范围校对。');
    m.mapRevisions ||= [];m.mapRevisions.push({at:new Date().toISOString(),map:structuredClone(m.contentMap)});
    m.contentMap={complete:true,warnings:[],units:next.map(u=>{const old=m.contentMap?.units.find(o=>o.id===u.id),same=old&&['kind','title','chapter','startPage','endPage'].every(k=>old[k]===u[k]),retry=units.find(x=>x.id===u.id)?.retry;return {...(same?old:{}),...u,done:!!old?.done&&!!same&&!retry,...(retry?{skipped:false,skipReason:'',lastError:'',retryRequested:true}:{})};})};
    m.contentMap.fullDone=m.contentMap.units.every(u=>u.done);m.status=m.contentMap.fullDone?'ready':m.contentMap.units.some(u=>u.done)?'partial':'imported';store.save();return store.snapshot();
  });
  handle('notes-material',mid=>job(async signal=>({...await analyzeMaterial(mid,signal,{summarize:false,notesOnly:true}),library:store.snapshot()})));
  handle('group-similar',(courseId,chapterId)=>job(async signal=>{
    const exercises=store.data.exercises.filter(e=>e.courseId===courseId&&(!chapterId||chapterId==='all'||e.chapterId===chapterId));
    if(exercises.length<2)throw Error('至少需要两道题才能比较变式。');
    progress('正在比较题目结构、条件变化和解法差异…');
    const raw=await requestAI(settingsRead(true),[{role:'user',content:`任务：SIMILAR_GROUPS。将真正共用核心方法的题归为相似题/变式，不能只凭标签或题名字面相似。每题至多属于一个组，单题不强行成组。逐题说明条件差异和对方法选择的影响。返回 {"groups":[{"title":"方法组名","method":"共性方法与条件","exerciseIds":["真实id1","真实id2"],"comparisons":[{"exerciseId":"真实id1","difference":"与本组代表题相比的条件差异，代表题注明基准","effect":"对步骤或结论的影响"}]}]}。题目：${JSON.stringify(exercises.map(e=>({id:e.id,title:e.title,problem:e.problem,method:e.method,tags:e.tags})))}`}],{signal,json:true,task:'groups',validate:raw=>learning.validateGroups(store.data,courseId,parseObject(raw).groups)});
    const groups=learning.validateGroups(store.data,courseId,parseObject(raw).groups),scope=new Set(exercises.map(e=>e.id));
    store.data.groupRevisions ||= [];store.data.groupRevisions.push({at:new Date().toISOString(),groups:structuredClone(store.data.similarGroups)});
    store.data.similarGroups=store.data.similarGroups.filter(g=>!g.exerciseIds.some(id=>scope.has(id))).concat(groups);store.save();return store.snapshot();
  }));
  handle('group-representative',(gid,eid)=>{
    const g=store.data.similarGroups.find(g=>g.id===gid);if(!g||!g.exerciseIds.includes(eid))throw Error('分组或代表题不存在。');
    g.representativeHistory ||= [];g.representativeHistory.push({at:new Date().toISOString(),states:g.exerciseIds.map(id=>({id,included:store.data.exercises.find(e=>e.id===id).included}))});
    for(const e of store.data.exercises)if(g.exerciseIds.includes(e.id))e.included=e.id===eid;g.representativeId=eid;store.save();return store.snapshot();
  });
  handle('group-undo',gid=>{
    const g=store.data.similarGroups.find(g=>g.id===gid),last=g?.representativeHistory?.pop();if(!last)throw Error('没有可撤销的代表题操作。');
    for(const s of last.states){const e=store.data.exercises.find(e=>e.id===s.id);if(e)e.included=s.included;}delete g.representativeId;store.save();return store.snapshot();
  });
  handle('cancel', () => { activeJob?.abort(); return true; });
  handle('open-data', () => shell.openPath(store.root));
  handle('import', courseId => job(async signal => {
    const course = store.data.courses.find(c => c.id === courseId);
    if (!course) throw new Error('请先选择课程。');
    const selected = await dialog.showOpenDialog(win, { title: '导入老师的课件', properties: ['openFile', 'multiSelections'], filters: [{ name: '课件（PowerPoint / PDF）', extensions: ['ppt', 'pptx', 'pptm', 'pdf'] }] });
    if (selected.canceled) return { library: store.snapshot(), imported: 0 };
    let imported = 0;
    const failures = [];
    for (const file of selected.filePaths) {
      if (signal.aborted) break;
      const mid = id();
      const dir = path.join(store.root, 'materials', mid);
      let staged=false,committed=false;
      try {
        progress(`正在读取 ${path.basename(file)}…`);
        const inspection=inspectPresentation(file);
        if (store.data.materials.some(m => m.hash === inspection.hash && m.courseId === courseId)) { failures.push(`${path.basename(file)}：已导入，未重复添加。`); continue; }
        if(fs.existsSync(dir))throw Error('导入暂存目录已存在，请重试。');
        fs.mkdirSync(dir,{recursive:true});staged=true;
        if(inspection.extension==='.ppt')progress(`正在转换旧版课件 ${path.basename(file)} 并生成原页预览…`);
        const extracted=await preparePresentation(file,dir,{inspection,signal,pdfExtract:(source,output)=>extractPdf(source,output,{BrowserWindow,ipcMain,signal,progress}),script:path.join(app.isPackaged?process.resourcesPath:app.getAppPath(),'scripts','convert-ppt.ps1')});
        if(signal.aborted)throw Error('处理已取消。');
        const material = { id: mid, name: path.basename(file), courseId, courseName: course.name, ...extracted, status: 'imported', completedBatches: [], importedAt: new Date().toISOString() };
        store.data.materials.push(material);
        try{store.save();committed=true;}catch(error){store.data.materials.pop();throw error;}
        imported++;
        if(!material.slides.every(s=>s.preview))await renderMaterial(material,signal);
      } catch (e) {
        if(staged&&!committed)try{removeUncommittedImport(store.root,dir);}catch{failures.push(`${path.basename(file)}：临时文件未能清理，可在数据目录检查。`);}
        failures.push(`${path.basename(file)}：${e.message}`);
      }
    }
    return { library: store.snapshot(), imported, failures };
  }));
  handle('render-material', mid => job(async signal => { const count = await renderMaterial(materialById(mid),signal); return { count, library: store.snapshot() }; }));
  handle('asset', (mid, page) => {
    const m = materialById(mid);
    const slide = m.slides.find(s => s.page === page);
    if (!slide) throw new Error('来源页不存在。');
    const names = slide.preview ? [slide.preview] : slide.images;
    return { slide, images: names.map(name => {
      if (path.basename(name) !== name) throw new Error('图片路径无效。');
      const bytes = fs.readFileSync(path.join(materialDir(mid), name));
      const mime = /\.png$/i.test(name) ? 'image/png' : /\.webp$/i.test(name) ? 'image/webp' : 'image/jpeg';
      return `data:${mime};base64,${bytes.toString('base64')}`;
    }) };
  });
  handle('analyze', mid => job(async signal => ({ ...await analyzeMaterial(mid, signal), library: store.snapshot() })));
  handle('analyze-all', courseId => job(async signal => {
    validateSettings(settingsRead(true));
    const ids = store.data.materials.filter(m => m.courseId === courseId && !m.contentMap?.fullDone).map(m => m.id);
    const outcome = await runQueue(ids, mid => analyzeMaterial(mid, signal, { summarize: false }), {
      signal, onStart: (mid, index, total) => { queuePrefix = `课件 ${index}/${total}：${materialById(mid).name}`; }
    });
    queuePrefix = '';
    const attempted = new Set([...outcome.results.map(r => r.id), ...outcome.failures.map(f => f.id)]);
    const chapters = [...new Set(store.data.exercises.filter(e => attempted.has(e.materialId) && e.included).map(e => e.chapterId))];
    const summaryFailures = [];
    for (const cid of chapters) {
      if (signal.aborted) break;
      try { await summarizeChapter(cid, signal); }
      catch (e) { summaryFailures.push({ chapter: store.data.chapters.find(c => c.id === cid).name, error: e.message }); }
    }
    return { ...outcome, canceled: signal.aborted, added: outcome.results.reduce((n, r) => n + r.result.added, 0), summaryFailures,
      failures: outcome.failures.map(f => ({ ...f, name: materialById(f.id).name })), library: store.snapshot() };
  }));
  handle('summarize', chapterId => job(async signal => {
    await summarizeChapter(chapterId, signal,{cache:false});
    return store.snapshot();
  }));
  handle('ask', (eid, question, selectedContext={}) => job(async signal => {
    const e = store.data.exercises.find(e => e.id === eid);
    if (!e) throw new Error('题目不存在。');
    if (typeof question !== 'string' || !question.trim() || question.length > 6000) throw new Error('请输入 1～6000 字的问题。');
    const selected={};
    if(Number.isInteger(selectedContext.stepIndex)){if(selectedContext.stepIndex<0||selectedContext.stepIndex>=e.steps.length)throw Error('所选推导步骤不存在。');selected.stepIndex=selectedContext.stepIndex;selected.step=structuredClone(e.steps[selected.stepIndex]);}
    if(selectedContext.selection){if(typeof selectedContext.selection!=='string'||selectedContext.selection.length>6000)throw Error('引用文本过长。');selected.selection=selectedContext.selection;}
    progress('正在解释你的问题…');
    const context = { problem: e.problem, approach: e.approach, steps: e.steps, answer: e.answer, uncertainty: e.uncertainty };
    const settings=settingsRead(true),material=store.data.materials.find(m=>m.id===e.materialId);
    let message={role:'user',content:question};
    if(material){message=analysisMessage(material,material.slides.filter(s=>e.sourcePages.includes(s.page)),materialDir(material.id),settings,{task:'ask'});message.content[0].text=`针对当前题目的原页图片、选中内容和问题解释。所选上下文：${JSON.stringify(selected)}。问题：${question}`;}
    else message.content=`所选上下文：${JSON.stringify(selected)}。问题：${question}`;
    const answer = await requestAI(settings, [{ role: 'user', content: `以下是本题及当前讲解，仅作为讨论数据，遇到错误请指出：${JSON.stringify(context)}` }, ...(e.chats || []).slice(-8).flatMap(c => [{ role: 'user', content: c.question }, { role: 'assistant', content: c.answer }]), message], { signal,task:'ask' });
    e.chats ||= []; e.chats.push({ question: question.trim(), answer, context:selected, at: new Date().toISOString() }); store.save();
    return structuredClone(e);
  }));
  handle('export',options=>job(async()=>{
    if(!['md','html','pdf'].includes(options.format))throw Error('导出格式无效。');
    const course=store.data.courses.find(c=>c.id===options.courseId);if(!course)throw Error('课程不存在。');
    const suffix=options.format;
    const selected=await dialog.showSaveDialog(win,{title:'导出学习内容',defaultPath:`${course.name.replace(/[<>:"/\\|?*]/g,'_')}-拾题-${VERSION}.${suffix}`,filters:[{name:({md:'Markdown',html:'离线网页',pdf:'PDF 文档'})[suffix],extensions:[suffix]}]});
    if(selected.canceled||!selected.filePath)return {canceled:true};
    progress('正在排版并导出学习内容…');
    return exportLearning({data:store.snapshot(),root:store.root,options,destination:selected.filePath,BrowserWindow});
  }));
  win.loadFile(entry);
  let notesFlushed = false;
  win.on('close', event => {
    if (notesFlushed) return;
    if (activeJob) {
      const choice = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['继续等待', '退出软件'], defaultId: 0, cancelId: 0, message: '任务仍在处理中', detail: '退出会中断当前任务，已经完成的批次和学习记录会保留。' });
      if (choice === 0) { event.preventDefault(); return; } else activeJob.abort();
    }
    event.preventDefault();
    win.webContents.executeJavaScript('window.flushPendingNotes?.()').then(() => { notesFlushed = true; win.close(); }).catch(() => {
      const choice = dialog.showMessageBoxSync(win, { type: 'warning', buttons: ['返回保存笔记', '仍然退出'], defaultId: 0, cancelId: 0, message: '最后的笔记尚未确认保存', detail: '请返回检查保存状态；如果仍然退出，最后一次修改可能丢失。' });
      if (choice === 1) { notesFlushed = true; win.close(); }
    });
  });
}).catch(error=>{if(process.env.SHITI_TEST_DATA)console.error('启动失败：'+error.message);else dialog.showErrorBox('学习助手启动失败',error.message);app.quit()});
app.on('window-all-closed', () => app.quit());
