window.Terminal = (() => {
  const pages={home:'课程总览',recent:'学习中心',materials:'资料库',notes:'课程笔记',library:'例题集',planner:'规划顾问',extension:'视频答疑',settings:'设置与备份'};
  const center={recent:'最近打开',shelf:'收藏与收集箱'};
  const archive={materials:'全部资料',room:'智能整理'};
  const tools={library:'例题集',knowledge:'课件知识点',methods:'章节方法',groups:'相似与变式',review:'自主复习'};
  const sectionFor=page=>Object.hasOwn(center,page)?'recent':Object.hasOwn(archive,page)?'materials':Object.hasOwn(tools,page)?'library':page;
  const E=s=>escapeHtml(s),num=n=>String(n).padStart(2,'0');
  const logo='<svg class="sigil" viewBox="0 0 52 48" fill="currentColor" aria-hidden="true"><path d="M1 7 23 0v9L1 16zm0 13 22-7v9L1 29zm0 13 22-7v9L1 42zm26-23L49 3v32l-22 8z"/><path d="M31 30 45 12v13L31 36z" fill="#f1eee4"/></svg>';
  const glyph=path=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  let expanded=false, last, oldBar, scrolling=0,dirty=false,timer,revision=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function link(key,label,active=false){
    return '<button data-action="nav" data-page="'+key+'" '+(active?'aria-current="page"':'')+'>'+label+'</button>';
  }
  function header(){
    const section=sectionFor(state.page);
    return '<header class="mast"><button class="wordmark" data-action="nav" data-page="home">'+logo+
      '<span>学习助手<small>STUDY ASSISTANT</small></span></button><nav aria-label="主要导航">'+
      Object.entries(pages).slice(0,-1).map(([k,l])=>link(k,l,k===section)).join('')+
      '</nav>'+StudyDesk.headerSearch()+'<button class="gear" data-action="nav" data-page="settings" aria-label="设置与备份" title="设置与备份">'+icon('settings')+'</button></header>';
  }
  function picker(){
    return '<select id="course-select" aria-label="选择课程" class="course-select">'+state.library.courses.map(c=>'<option value="'+E(c.id)+'" '+(state.course===c.id?'selected':'')+'>'+E(c.name)+'</option>').join('')+'</select>';
  }
  function importMenu(){
    const formats=window.studyBrowser?'PDF / PPTX / PPTM':'PPT / PPTX / PPTM / PDF';
    return '<details class="import-menu"><summary class="button primary">'+icon('plus')+'导入资料</summary><div class="import-panel" role="menu" aria-label="导入资料">'+
      '<button type="button" role="menuitem" data-action="import" '+busyAttr()+'>'+icon('file')+'<b>课件</b><small>'+formats+' · 原页预览与整理</small></button>'+
      '<button type="button" role="menuitem" data-assistant="document-import">'+icon('pen')+'<b>文档</b><small>TXT / Markdown / DOCX · 文字资料</small></button>'+
      '<button type="button" role="menuitem" data-video-import>'+icon('eye')+'<b>视频转写</b><small>B 站链接 / 本机音视频</small></button>'+
      '</div></details>';
  }
  function toolbar(){
    if (['settings','planner','extension'].includes(state.page)) return '';
    const allowImport=['materials','recent','room','shelf','notes','library'].includes(state.page);
    return '<div class="context"><div>'+picker()+'</div>'+
      (allowImport?'<div class="top-actions">'+importMenu()+'</div>':'')+'</div>';
  }
  function home(){
    const lib=state.library, c=course(), index=lib.courses.indexOf(c), count=list=>list.filter(n=>n.courseId===c.id).length;
    const stats=[['materials','课件',count(lib.materials)],['notes','笔记',count(lib.assistant.notes)],['library','例题',count(lib.exercises)],['knowledge','知识点',count(lib.knowledge||[])]];
    return '<section class="selection" aria-live="polite"><div class="micro"><i></i> COURSE ARCHIVE &nbsp; / &nbsp; 课程档案 &nbsp; ↗</div>'+
      '<h1 title="'+E(c.name)+'">'+E(c.name)+'</h1><div class="measure"></div><div class="stats">'+stats.map(([k,l,n])=>link(k,l+' <b>'+num(n)+'</b>')).join('')+'</div>'+
      '<div class="course-ops"><button class="enter-course" data-action="nav" data-page="recent">进入课程 '+icon('arrow')+'</button>'+
      '<button data-action="import" '+busyAttr()+'>'+icon('plus')+' 导入课件</button></div></section>'+
      '<div class="reel"><div><span class="micro">COURSE &nbsp;/&nbsp; SELECT</span><div class="counter"><b>'+num(index+1)+'</b><span>/</span>'+num(lib.courses.length)+'</div></div>'+
      '<div class="switches"><button aria-label="上一门课程" data-step="-1">'+glyph('M20 12H4m7-7-7 7 7 7')+'</button><button aria-label="下一门课程" data-step="1">'+icon('arrow')+'</button></div>'+
      '<button class="add" data-assistant="course-add">'+icon('plus')+' 添加课程</button></div>'+
      '<div class="index-pick">'+picker()+'</div>';
  }
  function footer(){
    const note=state.library.assistant.notes.filter(n=>n.courseId===state.course).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];
    const recent=note&&!['notes','recent'].includes(state.page)?'<button class="recent" data-assistant="note-open" data-id="'+E(note.id)+'">'+icon('pen')+'<span><small>RECENT NOTE &nbsp; / &nbsp; 最近笔记</small><b>'+E(note.title)+'</b></span>'+icon('arrow')+'</button>':
      '<div class="recent">'+icon('layers')+'<span><small>CURRENT COURSE &nbsp; / &nbsp; 当前课程</small><b>'+E(course().name)+'</b></span></div>';
    return '<footer class="dock">'+recent+'<div class="quick">'+(state.page in tools?'':link('review',icon('clock')+'自主复习'))+
      '<button data-action="export-open">'+glyph('M12 15V3m-5 5 5-5 5 5M4 13v7h16v-7')+'导出</button>'+
      '<button data-action="open-trash">'+glyph('M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7')+'回收站</button>'+
      '<button data-action="open-guide">'+icon('book')+'使用指南</button></div>'+
      '<div class="local"><i></i> '+(window.studyBrowser?'本浏览器 · 默认离线':'本机存储')+' <small>V'+E(state.version)+'</small></div></footer>';
  }
  function workspace(){
    const isStudy=state.page in tools;
    const chapters=isStudy?'<aside class="chapters"><div class="micro">CHAPTERS / 章节</div><button data-action="chapter-manager">'+icon('layers')+'管理章节</button>'+
      [{id:'all',name:'全部章节'},...sidebarChapters()].map(c=>'<button data-action="chapter" data-id="'+E(c.id)+'" '+(c.id!=='all'?'data-drop-chapter="'+E(c.id)+'"':'')+(c.id===state.chapter?' aria-current="true"':'')+'>'+inlineMath(c.name)+'</button>').join('')+'</aside>':'';
    const group=isStudy?tools:Object.hasOwn(center,state.page)?center:Object.hasOwn(archive,state.page)?archive:null;
    const tabs=group?'<nav class="subnav">'+Object.entries(group).map(([k,label])=>link(k,label,k===state.page)).join('')+'</nav>':'';
    return tabs+'<div class="desk">'+chapters+'<section class="document">'+(state.page==='recent'?CourseRoom.home():pageContent())+
      (state.page==='settings'?'<button class="button" data-replay>原速重播开场</button> '+(window.studyBrowser?'<button class="button" data-clear-local>清除本站资料</button>':'<button class="button" data-stop>关闭本机服务</button>'):'')+'</section></div>';
  }
  function paint(root){
    const front=state.page==='home';
    if(front)expanded=false;
    const section=sectionFor(state.page);
    const index=Object.keys(pages).indexOf(section);
    const pane='<div class="detail-pane"><div class="panel-strip"><span><b>'+num(index)+'</b> '+pages[section]+'</span>'+
      '<button data-expand aria-pressed="'+expanded+'">'+glyph('M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6')+
      '<span>'+(expanded?'收起工作区':'展开工作区')+'</span></button></div>'+toolbar()+
      '<main class="main" id="main" tabindex="-1">'+(front?'':workspace())+'</main></div>';
    // Keep the stage connected. Only the controls around it change routes.
    let shell=root.querySelector(':scope > .terminal');
    if(!shell){
      shell=document.createElement('div');
      shell.innerHTML='<div class="archive-stage"><canvas id="shelf" aria-hidden="true"></canvas><canvas class="shelf-near" aria-hidden="true"></canvas><div class="frost"></div><div class="haze"></div></div>';
      root.replaceChildren(shell);
    }
    const stage=shell.firstElementChild;
    shell.className='terminal '+(front?'front':'inside')+(expanded?' expanded':'');
    shell.dataset.section=section;
    while(stage.nextSibling)stage.nextSibling.remove();
    shell.insertAdjacentHTML('beforeend',header()+'<div id="usage-region"></div>'+(front?'<main class="main" id="main" tabindex="-1">'+home()+'</main>':
      '<div class="detail-view">'+pane+'</div>')+'<div id="job-region"></div>'+footer());
  }
  function step(sign) {
    const list=state.library.courses;
    if(list.length<=1)return;
    CourseShelf.step(sign);
    const select=$('#course-select');
    select.selectedIndex=(list.indexOf(course())+sign+list.length)%list.length;
    select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function beforeRender(meta) {
    const bar=$('.mast nav [aria-current]');
    oldBar=bar?.getBoundingClientRect();
  }
  function mounted(meta) {
    CourseShelf.mount($('#shelf'),state.library.courses.indexOf(course()),step,meta.page!=='home');
    const changed=last?.page!==meta.page, switched=last?.course!==meta.course;
    const tab=last?.plannerTab!==meta.plannerTab;
    if(!reduced.matches&&(changed||switched||tab)){
      const bar=$('.mast nav [aria-current]');
      if(changed&&bar&&oldBar){
        const dest=bar.getBoundingClientRect();
        bar.animate([{transform:'translateX('+(oldBar.left-dest.left)+'px)'},{transform:'none'}],
          {pseudoElement:'::after',duration:480,easing:'cubic-bezier(.22,1,.36,1)'});
      }
      const target=meta.page==='home'?$('.selection'):tab&&!changed?$('#planner-pane'):$('.desk');
      const x=meta.page==='home'?0:8;
      if(tab&&!changed){
        const active=$('.assistant-tabs [aria-pressed=true]');
        const old=$('.assistant-tabs [data-tab="'+last.plannerTab+'"]');
        if(active&&old) $('.tab-indicator')?.animate([{transform:'translateX('+(old.offsetLeft-active.offsetLeft)+'px)'},{transform:'none'}],{duration:430,easing:'cubic-bezier(.22,1,.36,1)'});
      }
      target?.animate([{opacity:0,transform:'translate('+x+'px,15px)'},{opacity:1,transform:'none'}],{duration:550,easing:'cubic-bezier(.22,1,.36,1)'});
      $('.counter b')?.animate([{transform:'translateY(80%)',opacity:0},{transform:'none',opacity:1}],{duration:530,easing:'cubic-bezier(.22,1,.36,1)'});
    }
    const headings={
      notes:['COURSE NOTES','课程笔记'],extension:['VIDEO ASSISTANT','视频答疑'],
      planner:['STUDY PLANNER','规划顾问'],settings:['PREFERENCES','设置与备份'],
      review:['SELF REVIEW','自主复习'],library:['EXERCISES','例题集'],knowledge:['KNOWLEDGE','课件知识点'],
      methods:['METHODS','章节方法'],groups:['VARIANTS','相似与变式'],materials:['COURSE FILES','资料库'],room:['SMART ORGANIZE','智能整理']
    };
    if(headings[meta.page]&&!(meta.page==='library'&&state.chapter!=='all')&&$('.page-heading h1')){
      if($('.page-heading .eyebrow'))$('.page-heading .eyebrow').textContent=headings[meta.page][0];
      $('.page-heading h1').textContent=headings[meta.page][1];
    }
    if(meta.page==='notes'&&$('#note-source')&&!$('#note-source').value){
      for(const button of document.querySelectorAll('[data-assistant="note-generate"]')){
        button.disabled=true;
        button.title='先导入文字、Word 或课件';
      }
    }
    const descriptions={
      notes:'从资料生成笔记，或直接开始书写。',planner:'保存个人档案，咨询顾问或生成阶段规划。',
      extension:'连接浏览器，在 B 站课程旁提问并收藏解答。',settings:'管理模型连接、本机数据和备份。',
      materials:'课件与文档保存在本机，可一键带入智能整理。'
    };
    if(descriptions[meta.page]&&$('.page-description'))$('.page-description').textContent=descriptions[meta.page];
    if(meta.page==='materials'&&$('.queue-toolbar .info-line')){
      $('.queue-toolbar .info-line').textContent='仅在开始整理后，才会将所需课件文字'+(state.settings.vision?'和图片':'')+'发送至已配置的模型。';
    }
    const route='#'+meta.page;
    if(location.hash!==route)history.pushState(null,'',route);
    if(history.state?.course!==meta.course)history.replaceState({course:meta.course},'',route);
    if(changed||switched)dirty=false;
    last=meta;
    document.title=(center[meta.page]||archive[meta.page]||tools[meta.page]||pages[meta.page])+' · 学习助手';
  }
  function route(){
    const key=location.hash.slice(1);
    return Object.hasOwn(pages,key)||Object.hasOwn(center,key)||Object.hasOwn(archive,key)||Object.hasOwn(tools,key)?key:'home';
  }
  function restoreCourse(){
    const saved=history.state?.course;
    if(saved!==state.course&&state.library.courses.some(c=>c.id===saved)){
      state.course=saved;state.chapter='all';state.exercise=null;state.query='';
      window.Assistant?.resetNote();
    }
  }
  function init(){
    if (window.studyBrowser) delete pages.extension;
    restoreCourse();
    state.page=route();
    if(state.page==='review')state.filter='review';
    if(!location.hash)history.replaceState(null,'','#home');
    window.addEventListener('hashchange',async()=>{
      try{
        await window.flushPendingNotes();
        restoreCourse();
        state.page=route();
        if(state.page==='review')state.filter='review';
        else if(state.filter==='review')state.filter='all';
        render();
      }catch(e){toast(e.message,true)}
    });
  }
  document.addEventListener('click',e=>{
    const menu=e.target.closest('.import-menu');
    document.querySelectorAll('.import-menu[open]').forEach(m=>{if(m!==menu)m.open=false});
    if(menu&&e.target.closest('.import-panel button'))menu.open=false;
    const b=e.target.closest('button');
    if(b?.hasAttribute('data-expand')){
      expanded=!expanded;
      $('.terminal').classList.toggle('expanded',expanded);
      b.setAttribute('aria-pressed',String(expanded));
      b.querySelector('span').textContent=expanded?'收起工作区':'展开工作区';
    }
    if(b?.dataset.step)step(Number(b.dataset.step));
    if(b?.hasAttribute('data-replay'))window.playStudyOpening(1);
    if(b?.hasAttribute('data-clear-local'))window.clearStudyData().catch(e=>toast(e.message,true));
    if(b?.hasAttribute('data-stop')&&confirm('保存当前内容并关闭本机学习助手？'))stopStudyService().catch(e=>toast(e.message,true));
  });
  document.addEventListener('keydown',e=>{
    const menu=$('.import-menu[open]');
    if(e.key==='Escape'&&menu&&!document.querySelector('dialog[open]')){e.preventDefault();menu.open=false;menu.querySelector('summary')?.focus();return;}
    if(e.target.closest('.header-search.is-open') || e.defaultPrevented)return;
    if(e.key==='Escape'&&state.page!=='home'&&!document.querySelector('dialog[open]')&&!e.target.closest('input,textarea,select,[contenteditable]')){
      $(expanded?'[data-expand]':'.mast .wordmark')?.click();
      return;
    }
    if(state.page!=='home'||document.querySelector('dialog[open]')||e.target.closest('input,select,textarea')||e.altKey||e.ctrlKey)return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
  });
  document.addEventListener('wheel',e=>{
    if(state.page!=='home'||e.ctrlKey||e.target.closest('dialog,select,nav,.header-search')||document.querySelector('.header-search.is-open')||innerWidth<700||performance.now()<scrolling)return;
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(Math.abs(delta)>15){scrolling=performance.now()+650;step(Math.sign(delta))}
  },{passive:true});
  // A browser cannot block closing until a native async write finishes.
  async function save(){
    if(!dirty)return;
    const start=revision;
    try{await window.flushPendingNotes();if(start===revision)dirty=false}
    catch(e){toast(e.message,true)}
  }
  document.addEventListener('input',e=>{
    if(!e.target.matches('#note-content,#note-title,#notes,#planner-profile :is(input,textarea,select)'))return;
    dirty=true;revision++;clearTimeout(timer);timer=setTimeout(save,1600);
  });
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
  return {paint,beforeRender,mounted,init};
})();
