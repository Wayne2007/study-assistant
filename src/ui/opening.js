// The original 6.76–31.56 s timeline is sampled against a monotonic clock.
(()=>{
  const dialog=document.getElementById('opening');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const el=selector=>dialog.querySelector(selector);
  const {bootMotion,BootScan}=window.RhineOpening;
  const scan=new BootScan(dialog);
  const strokes=el('.boot-logo svg').children;
  const brand=el('.intro-brand').children;
  const opacity=(selector,n)=>el(selector).style.opacity=Number(n);
  const setText=(selector,text)=>{
    const target=el(selector);
    if(target.textContent!==text)target.textContent=text;
  };
  const entryTime=21.9, endTime=26.56, fadeMs=180;
  const skipButton=el('#skip-opening');
  let raf=0, skippedAt=null;
  function skipIntro(){
    if(!dialog.open||skipButton.disabled)return;
    skippedAt=performance.now();
    skipButton.disabled=true;
  }
  function render(s){
    const narrow=innerWidth<=560;
    const designWidth=narrow?780:Math.min(1920,Math.max(1130,innerWidth/innerHeight*1080));
    dialog.style.setProperty('--zoom',Math.min(innerWidth/designWidth,innerHeight/860));
    dialog.dataset.phase=s.step;
    setText('.access-text',s.access);
    opacity('.access-text',s.accessOpacity);
    opacity('.boot-logo',s.logoOpacity);
    el('.boot-logo').style.transform='translateX('+(narrow?293:s.logo.offsetX)+'px)';
    for(const [i,path] of Array.from(strokes).entries()){
      const length=i===2?s.logo.symbolScale:Math.min(1,s.logo.length*1.03);
      path.style.strokeDasharray=length+' '+(1-length);
      path.style.strokeDashoffset=i===2?'0':String(-s.logo.start);
      path.style.strokeWidth=i===2?17:s.logo.strokeWidth*.88;
    }
    setText('.boot-logo span',s.logoLetters);
    opacity('.auth-status',s.authOpacity);
    setText('.auth-status span',s.auth);
    s.brand.forEach(({opacity,x},i)=>{
      brand[i].style.opacity=opacity;
      brand[i].style.transform='translateX('+x+'px)';
    });
    el('.intro-powered').style.opacity=s.poweredLetters?'var(--intro-ink,1)':'0';
    el('.intro-powered').style.clipPath='inset(0 '+100*(1-s.poweredLetters/19)+'% 0 0)';
    opacity('.scan',s.scanVisible);
    if(s.scanVisible){
      scan.renderScan(s);
      opacity('.scan > span',s.permissionOpacity);
      el('.scan > span').style.letterSpacing=s.scanTracking+'px';
      el('.scan > span').style.fontSize=s.scanFont+'px';
    }
    opacity('.welcome',s.welcomeVisible?s.welcomeOpacity:0);
    el('.welcome').style.transform='scale('+s.welcomeScale+')';
    el('.welcome').style.filter='blur('+s.exitBlur+'px)';
    opacity('.welcome-panel',s.welcomePanel);
    el('.welcome-heading').style.color=s.welcomeInk>.5?'#111410':'#f6f6ef';
    opacity('.welcome-company',s.companyVisible?(s.companyMask ? .65 : 1):0);
    el('.welcome-highlight').style.clipPath='inset(0 '+100*(1-s.highlight)+'% 0 0)';
    opacity('.welcome-database',s.databaseOpacity);
    opacity('.welcome img',s.welcomeLogo);
    el('.boot-background svg').style.transform='translate('+Math.sin(s.t*.16)*18+'px,'+(-(s.t-6)*5)+'px) scale(1.08)';
    el('.boot-background').style.opacity=1-s.white;
    el('.intro-stage').style.opacity=1-s.white;
  }
  // The same clock drives the welcome lettering, array and final menu.
  function enter(time){
    const {smooth}=RhineArchive;
    const replay=!!document.querySelector('.terminal.inside');
    const ui=smooth((time-25.68)/.88);
    const phase=time<25.05?'array':'select';
    dialog.dataset.phase=phase;
    const brandIn=skippedAt===null?1:smooth((time-entryTime)/.32);
    dialog.style.setProperty('--intro-ink',brandIn*(1-smooth((time-25.15)/.50)));
    dialog.style.setProperty('--veil',replay?smooth((time-26.15)/.41):0);
    const root=document.documentElement;
    root.style.setProperty('--intro-ui',replay?0:ui);
    root.style.setProperty('--intro-glass',smooth((time-24.38)/1.85));
    root.style.setProperty('--intro-entry',smooth((time-entryTime)/.13));
    el('.intro-array').style.opacity=smooth((time-entryTime)/.15)*(1-smooth((time-25.28)/.52));
    el('.intro-array i').style.transform='scaleX('+smooth((time-22.08)/.9)+')';
    setText('.intro-array span','SELECTING COURSES...'.slice(0,Math.max(0,Math.floor((time-21.94)*18))));
    CourseShelf.cinema(time);
  }
  function finish(){
    cancelAnimationFrame(raf);
    document.documentElement.classList.remove('array-entry');
    for(const prop of ['--intro-ui','--intro-glass','--intro-entry'])document.documentElement.style.removeProperty(prop);
    if(dialog.open)dialog.close();
    window.CourseShelf?.cinema(null);
  }
  window.playStudyOpening=(speed=2)=>{
    if(dialog.open)return;
    skippedAt=null;
    skipButton.disabled=false;
    dialog.style.removeProperty('--intro-ink');
    dialog.style.removeProperty('--veil');
    el('.intro-array').style.opacity=0;
    const start=performance.now();
    const frame=now=>{
      if(!dialog.open)return;
      // Fade the current boot frame into the original shelf entrance. Never
      // rewind or bypass an entrance that has already started.
      const normal=1.76+Math.max(0,now-start)*speed/1000;
      const elapsed=skippedAt===null?0:Math.max(0,now-skippedAt);
      const time=elapsed<fadeMs?normal:Math.max(normal,entryTime+(elapsed-fadeMs)*speed/1000);
      if(time>=endTime)return finish();
      try{
        if(time<entryTime){
          const state=bootMotion(time);
          if(skippedAt!==null){
            const fade=RhineArchive.smooth(elapsed/fadeMs);
            state.white+=fade*(1-state.white);
            dialog.style.setProperty('--intro-ink',1-fade);
          }
          render(state);
        }else{
          if(!document.documentElement.classList.contains('array-entry')){
            skipButton.disabled=true;
            document.documentElement.classList.add('array-entry');
            render(bootMotion(21.92));
          }
          enter(time);
        }
        raf=requestAnimationFrame(frame);
      }catch(error){finish();console.error(error)}
    };
    dialog.showModal();
    frame(start);
  };
  skipButton.onclick=skipIntro;
  dialog.oncancel=e=>{e.preventDefault();skipIntro()};
  reduced.addEventListener('change',()=>{if(reduced.matches)finish()});
  for(const event of ['wheel','keydown'])window.addEventListener(event,e=>{
    if(!dialog.open)return;
    e.stopPropagation();
    if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();skipIntro()}
  },true);
  if(!reduced.matches&&(!location.hash||location.hash==='#home')){
    let seen=false;
    try{
      seen=sessionStorage.getItem('opening')==='played';
      sessionStorage.setItem('opening','played');
    }catch{}
    if(!seen)window.playStudyOpening();
  }
})();
