/* Runs in the extension isolated world; scoped to its closed shadow root. */
(()=>{'use strict';
globalThis.StudyFloatingMotion={mount(root){
 const g=globalThis.gsap;if(!g)return;let reduced=true,press=null,tipOwner=null,timer;const active=new Set(),panel=root.querySelector('.panel');
 function animate(target,vars){let t;t=g.to(target,{duration:.22,ease:'power3.out',overwrite:'auto',...vars,onInterrupt(){active.delete(t)},onComplete(){active.delete(t);vars.onComplete?.()}});active.add(t);return t}
 function reveal(nodes){if(reduced)return;nodes=[...nodes].filter(n=>n.getClientRects().length);if(!nodes.length)return;g.set(nodes,{y:6,opacity:.2});animate(nodes,{y:0,opacity:1,stagger:.035,duration:.28,clearProps:'transform,opacity'})}
 const mm=g.matchMedia();mm.add({all:'all',reduce:'(prefers-reduced-motion: reduce)'},ctx=>{reduced=ctx.conditions.reduce;return()=>{for(const t of active){t.kill();g.set(t.targets(),{clearProps:'transform,opacity'})}active.clear();press=null}});
 const tips={minimize:'收起后继续保留当前会话与采集。',close:'关闭浮窗，同时停止当前视频的声音和画面采集。',summarize:'只总结最近约 24 秒已取得的片段。',reconnect:'桌面软件打开后，重新连接。',save:'保存解释和来源时间点，回到桌面软件可继续整理。','dock-left':'移到浏览器左侧。','dock-right':'移到浏览器右侧。',ask:'发送问题 · Ctrl + Enter'};
 for(const [id,text]of Object.entries(tips)){const b=root.getElementById(id);if(b)b.dataset.tip=text}
 const tip=document.createElement('div');tip.className='floating-tooltip';tip.id='floating-tip';tip.setAttribute('role','tooltip');tip.hidden=true;root.append(tip);
 function hide(){clearTimeout(timer);if(tipOwner)tipOwner.removeAttribute('aria-describedby');tipOwner=null;if(!tip.hidden)tip.hidden=true}
 function show(b,immediate=false){hide();tipOwner=b;timer=setTimeout(()=>{if(!b.isConnected||!b.getClientRects().length)return hide();tip.textContent=b.dataset.tip;tip.hidden=false;b.setAttribute('aria-describedby',tip.id);const r=b.getBoundingClientRect(),box=tip.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(r.left+(r.width-box.width)/2,innerWidth-box.width-8))+'px';tip.style.top=Math.max(8,r.top>box.height+12?r.top-box.height-8:r.bottom+8)+'px';if(!reduced)reveal([tip])},immediate?0:480)}
 const button=e=>e.target instanceof Element?e.target.closest('button:not(:disabled)'):null;
 root.addEventListener('pointerover',e=>{const b=button(e);if(b?.dataset.tip&&!b.contains(e.relatedTarget))show(b)});
 root.addEventListener('pointerout',e=>{const b=button(e);if(b&&!b.contains(e.relatedTarget)){if(tipOwner===b)hide();if(b===press){animate(b,{scale:1});press=null}}});
 root.addEventListener('focusin',e=>{if(e.target.dataset.tip)show(e.target,true)});root.addEventListener('focusout',hide);
 root.addEventListener('pointerdown',e=>{hide();const b=button(e);if(!b||reduced||e.button!==0)return;press=b;animate(b,{scale:.96,duration:.1})});
 function release(){if(press){animate(press,{scale:1,duration:.24,ease:'back.out(1.5)'});press=null}}
 root.addEventListener('pointerup',release);root.addEventListener('pointercancel',release);window.addEventListener('blur',()=>{hide();release()});root.addEventListener('scroll',hide,true);root.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});window.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 root.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&e.target.open)reveal([root.querySelector('#history')])},true);
 new MutationObserver(records=>{for(const r of records){if(r.attributeName==='hidden'&&(r.target===panel||r.target.classList?.contains('launcher'))){if(r.target.hidden)hide();else if(r.target===panel)reveal([root.querySelector('.header'),root.querySelector('.body')]);else reveal([r.target])}if(r.type==='childList'&&r.target.id==='response')reveal(r.target.children)}}).observe(root,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
 reveal([root.querySelector('.header'),root.querySelector('.body')]);
}};
})();
