function solutionSteps(e,{reader=false,interactive=true}={}) {
  const steps=e.steps||[];
  return `<div class="solution-manuscript"><div class="derivation-flow" aria-label="完整数学过程">${steps.map((s,i)=>`<div class="derivation-line" data-line="${i}"><button class="margin-ref" data-action="margin-note" data-step="${i}" aria-label="查看第 ${i+1} 处批注">${i+1}</button><div class="step-equations">${rich(StudyFormat.derivationContent(s.content))}</div></div>`).join('')}<div class="solution-result"><span class="result-label">答</span>${rich(e.answer)}</div></div><aside class="solution-margin" aria-label="页边批注"><div class="margin-label">页边批注</div>${steps.map((s,i)=>`<section class="step-comment" data-note="${i}" tabindex="-1"><h3 class="step-title"><span class="margin-number">${i+1}</span>${inlineMath(s.title)}</h3>${rich(s.reason)}${interactive?`<div class="margin-actions"><button class="button text small" data-action="${reader?'reader-ask':'ask-step'}" ${reader?`data-id="${e.id}"`:''} data-step="${i}">追问此处</button>${!reader?`<button class="button text small" data-action="ask-theorem" data-step="${i}">定理依据</button>`:''}</div>`:''}</section>`).join('')}</aside></div>`;
}
(() => {
  let reading=false,showSolutions=true,showDetails=false,observer=null,items=[],loaded=0,returnTarget=null;
  try { reading=localStorage.getItem('study-continuous')==='true';showSolutions=localStorage.getItem('study-solutions')!=='false'; } catch {}
  const save=(key,value)=>{try{localStorage.setItem(key,String(value));}catch{}};
  function setEnabled(value){reading=value;save('study-continuous',value);}
  function article(e,i) {
    const c=state.library.chapters.find(c=>c.id===e.chapterId),m=state.library.materials.find(m=>m.id===e.materialId);
    return `<article class="paper study-paper reading-paper" data-reading-id="${e.id}" aria-label="第 ${i+1} 题"><div class="paper-header"><div class="paper-meta"><span>例题 ${i+1}</span>${badge(e)}<span>${inlineMath(c?.name||'')}</span></div><h2 class="paper-title">${inlineMath(e.title)}</h2><p class="paper-source">${m?`${escapeHtml(m.name)} · 第 ${e.sourcePages.join('、')} 页`:'已保存的例题'}</p></div><div class="paper-body"><div class="section-label">题目</div>${rich(e.problem)}${e.uncertainty?`<div class="callout warning"><strong>需要核对</strong>${rich(e.uncertainty)}</div>`:''}<div class="reader-actions"><button class="button small" data-action="regenerate-exercise" data-id="${e.id}" ${busyAttr()}>重新整理</button><button class="button small text danger" data-action="delete-content" data-kind="exercise" data-id="${e.id}" ${busyAttr()}>删除</button><button class="button small" data-action="reader-open" data-id="${e.id}" data-tab="practice">独立作答</button><button class="button small" data-action="reader-open" data-id="${e.id}" data-tab="edit">校对题目与难度</button><button class="button small" data-action="reader-open" data-id="${e.id}" data-tab="source">对照原页</button><button class="button small" data-action="reader-open" data-id="${e.id}" data-tab="notes">笔记与追问</button></div><div class="reader-solution" ${showSolutions?'':'hidden'}><section class="reader-approach"><div class="section-label">思路</div>${rich(e.approach)}</section><div class="section-label">数学推导</div>${solutionSteps(e,{reader:true})}<div class="callout"><strong>易错点</strong>${(e.pitfalls||[]).map(rich).join('')}</div><div class="callout green"><strong>方法</strong>${rich(e.method)}</div>${e.notes?`<section><div class="section-label">我的笔记</div>${rich(e.notes)}</section>`:''}<p class="paper-source">${escapeHtml(e.verification||'仅 AI 推导，未计算复核')}</p></div></div></article>`;
  }
  function html(list) {
    items=list;loaded=Math.min(Math.max(4,items.findIndex(e=>e.id===returnTarget)+1),items.length);
    return `<div class="reading-feed">${items.slice(0,loaded).map(article).join('')}</div><div class="reader-more"><button class="button" data-action="reader-more" ${loaded>=items.length?'hidden':''}>继续阅读后面的题目</button><p class="muted" role="status">${loaded>=items.length?'已到本次筛选的末尾':'向下滚动会自动接着显示后面的题目'}</p></div>`;
  }
  function append(){
    const feed=$('.reading-feed');if(!feed||loaded>=items.length)return;
    const end=Math.min(loaded+4,items.length);feed.insertAdjacentHTML('beforeend',items.slice(loaded,end).map((e,i)=>article(e,loaded+i)).join(''));loaded=end;
    if(loaded>=items.length){observer?.disconnect();$('.reader-more button').hidden=true;$('.reader-more p').textContent='已到本次筛选的末尾';}
  }
  function mount(){
    observer?.disconnect();observer=null;
    if(['library','review'].includes(state.page)){
      $('.filters')?.insertAdjacentHTML('afterend',`<div class="reader-toolbar"><div role="group" aria-label="阅读方式"><button class="button small" data-action="reading-mode" data-mode="single" aria-pressed="${!reading}">单题学习</button><button class="button small" data-action="reading-mode" data-mode="continuous" aria-pressed="${reading}">连续阅读</button></div>${reading?`<label><input id="reader-solutions" type="checkbox" ${showSolutions?'checked':''}>显示推导与笔记</label><span>滚轮连续阅读，自动接上下一题</span>`:'<span>切到连续阅读，即可用滚轮浏览题目和推导</span>'}<small>旧评级参考：简单 2 · 中等 5 · 偏难 8，可在校对中调整</small></div>`);
      if(reading&&$('.reader-more')&&loaded<items.length){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))append();},{root:$('#main'),rootMargin:'600px'});observer.observe($('.reader-more'));}
      if(reading&&returnTarget){const target=returnTarget;returnTarget=null;requestAnimationFrame(()=>[...document.querySelectorAll('[data-reading-id]')].find(el=>el.dataset.readingId===target)?.scrollIntoView({block:'start'}));}
    }
    if(state.page==='knowledge'){
      $('.knowledge-layout')?.insertAdjacentHTML('beforebegin',`<div class="reader-toolbar"><span>滚轮连续阅读全部章节；左侧目录可定位章节</span><label><input id="reader-note-details" type="checkbox" ${showDetails?'checked':''}>展开全部补充说明</label></div>`);
      document.querySelectorAll('.knowledge-more').forEach(el=>el.open=showDetails);
    }
  }
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-action]');if(!button||button.disabled)return;
    try{
      if(button.dataset.action==='margin-note'){
        const note=[...button.closest('.solution-manuscript').querySelectorAll('[data-note]')].find(el=>el.dataset.note===button.dataset.step);
        note?.focus({preventScroll:true});note?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      }
      if(button.dataset.action==='reading-mode'){await flushNotes();await window.features?.flushDrafts();setEnabled(button.dataset.mode==='continuous');render();}
      if(button.dataset.action==='reader-more')append();
      if(['reader-open','reader-ask'].includes(button.dataset.action)){
        await flushNotes();returnTarget=button.dataset.id;state.exercise=button.dataset.id;state.tab=button.dataset.tab||'solution';setEnabled(false);render();
        if(button.dataset.action==='reader-ask')document.querySelector(`[data-action="ask-step"][data-step="${button.dataset.step}"]`)?.click();
      }
    }catch(error){toast(error.message,true);}
  });
  document.addEventListener('change',event=>{
    if(event.target.id==='reader-solutions'){showSolutions=event.target.checked;save('study-solutions',showSolutions);document.querySelectorAll('.reader-solution').forEach(el=>el.hidden=!showSolutions);}
    if(event.target.id==='reader-note-details'){showDetails=event.target.checked;document.querySelectorAll('.knowledge-more').forEach(el=>el.open=showDetails);}
  });
  // Let an ordinary vertical wheel scroll overflowing tab strips; keep browser zoom
  // and horizontal gestures intact. Main reading areas use native scrolling.
  document.addEventListener('wheel',event=>{
    const tabs=event.target.closest('.tabs');if(!tabs||event.ctrlKey||event.shiftKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||tabs.scrollWidth<=tabs.clientWidth)return;
    const before=tabs.scrollLeft;tabs.scrollLeft+=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?tabs.clientWidth:1);if(tabs.scrollLeft!==before)event.preventDefault();
  },{passive:false});
  window.NotebookReader={enabled:()=>reading,setEnabled,html,mount};
})();
