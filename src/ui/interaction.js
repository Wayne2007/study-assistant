/* Local GSAP only. Render hooks keep animations out of editor keystrokes. */
(()=>{'use strict';
const motion=window.gsap,query=s=>document.querySelector(s),tweens=new Set();
let reduced=true,previousNav=null,previousTab=null,pressed=null;
function stop(){for(const t of tweens){const targets=t.targets();t.kill();motion.set(targets,{clearProps:'transform,opacity,visibility'})}tweens.clear();document.querySelectorAll('.interaction-ink').forEach(n=>n.remove());pressed=null}
function tween(node,vars){if(!motion||!node)return;let t;t=motion.to(node,{duration:.22,ease:'power3.out',overwrite:'auto',...vars,onInterrupt(){tweens.delete(t)},onComplete(){tweens.delete(t);vars.onComplete?.()}});tweens.add(t);return t}
function reveal(nodes){nodes=[...nodes].filter(n=>n&&n.getClientRects().length);if(reduced||!nodes.length)return;motion.set(nodes,{y:9,opacity:.25});tween(nodes,{y:0,opacity:1,duration:.36,stagger:{each:.045,amount:Math.min(.16,nodes.length*.045)},clearProps:'transform,opacity'})}
const media=motion?.matchMedia();media?.add({all:'all',reduce:'(prefers-reduced-motion: reduce)'},ctx=>{reduced=ctx.conditions.reduce;return stop});
const tips={
 'course-add':'添加任意学科；高数、线代可以使用数学深度整理。',
 'note-save':'保存到本机。切换页面时，也会保存当前修改。',
 'note-preview':'查看公式与段落排版，原文仍可继续编辑。',
 'note-export':'导出 Markdown，方便备份或在其他软件阅读。',
 'document-import':'导入文字或 Word 文档，供课程笔记和规划参考。',
 'bridge-install':'安装当前用户的浏览器连接，随后在浏览器加载扩展。',
 'extension-open':'打开扩展目录，在 Chrome 或 Edge 中选择这个文件夹。',
 'planner-courses':'把左侧课程清单放入规划档案，供顾问参考。',
 'note-source':'在外部浏览器打开来源视频，并回到提问时间。',
 'backup':'导出课件、笔记、题库与规划；模型密钥不会放进备份。'
};
function describe(){const status=query('#note-status');if(status)status.dataset.saved=String(status.textContent.includes('已保存'));for(const b of document.querySelectorAll('[data-assistant]')){if(!b.dataset.tip&&tips[b.dataset.assistant])b.dataset.tip=tips[b.dataset.assistant]}
 for(const b of document.querySelectorAll('.side-course[data-assistant="course-select"]'))b.dataset.tip='切换到'+b.textContent.trim()+'的课程资料与笔记。';
 const guide=query('[data-action="open-guide"]');if(guide)guide.dataset.tip='查看课件整理、课程笔记与视频浮窗的使用方法。';
 const trash=query('[data-action="open-trash"]');if(trash)trash.dataset.tip='找回之前移入回收站的内容。';
}
let tooltip=null,tipOwner=null,tipTimer=null;
function hideTip(){clearTimeout(tipTimer);if(tipOwner){const ids=(tipOwner.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!=='interaction-tip');if(ids.length)tipOwner.setAttribute('aria-describedby',ids.join(' '));else tipOwner.removeAttribute('aria-describedby')}tipOwner=null;if(tooltip){if(tooltip.matches(':popover-open'))tooltip.hidePopover();tooltip.hidden=true}}
function showTip(owner,instant=false){if(!owner?.dataset.tip)return;hideTip();tipOwner=owner;tipTimer=setTimeout(()=>{if(!owner.isConnected||!owner.getClientRects().length)return hideTip();if(!tooltip){tooltip=document.createElement('div');tooltip.id='interaction-tip';tooltip.className='interaction-tooltip';tooltip.setAttribute('role','tooltip');tooltip.setAttribute('popover','manual');document.body.append(tooltip)}tooltip.textContent=owner.dataset.tip;tooltip.hidden=false;tooltip.showPopover();const old=owner.getAttribute('aria-describedby')||'';owner.setAttribute('aria-describedby',(old+' interaction-tip').trim());const r=owner.getBoundingClientRect(),box=tooltip.getBoundingClientRect();const left=r.left<220?r.right+10:r.left+(r.width-box.width)/2;const top=r.bottom+box.height+12<innerHeight?r.bottom+8:r.top-box.height-8;tooltip.style.left=Math.max(8,Math.min(left,innerWidth-box.width-8))+'px';tooltip.style.top=Math.max(8,Math.min(top,innerHeight-box.height-8))+'px';if(!reduced){motion.set(tooltip,{y:3,opacity:0});tween(tooltip,{y:0,opacity:1,duration:.16,clearProps:'transform,opacity'})}},instant?0:480)}
const target=e=>e.target instanceof Element?e.target:null;
const control=e=>target(e)?.closest('button:not(:disabled),a[href],summary');
function hover(node,on){if(reduced||!node)return;if(node.classList.contains('assistant-tool'))tween(node,{y:on?-4:0,scale:1,duration:on?.25:.3});}
document.addEventListener('pointerover',e=>{const el=target(e),b=control(e);if(b&&!b.contains(e.relatedTarget))hover(b,true);const tip=el?.closest('[data-tip]');if(tip&&!tip.contains(e.relatedTarget))showTip(tip)});
document.addEventListener('pointerout',e=>{const b=control(e);if(b&&!b.contains(e.relatedTarget)){hover(b,false);if(pressed===b){tween(b,{scale:1,y:0});pressed=null}}const tip=target(e)?.closest('[data-tip]');if(tip&&!tip.contains(e.relatedTarget)&&tipOwner===tip)hideTip()});
document.addEventListener('focusin',e=>{const tip=target(e)?.closest('[data-tip]');if(tip)showTip(tip,true)});
document.addEventListener('focusout',hideTip);
document.addEventListener('pointerdown',e=>{hideTip();const b=control(e);if(reduced||!b||e.button!==0||b.matches('summary'))return;pressed=b;tween(b,{scale:b.classList.contains('assistant-tool')?.985:.97,duration:.1});const r=b.getBoundingClientRect(),ink=document.createElement('span');ink.className='interaction-ink';ink.setAttribute('aria-hidden','true');ink.style.setProperty('--ink-x',(e.clientX-r.left)+'px');ink.style.setProperty('--ink-y',(e.clientY-r.top)+'px');b.append(ink);tween(ink,{scale:Math.max(r.width,r.height)/38,opacity:0,duration:.5,onComplete:()=>ink.remove()})});
document.addEventListener('pointerup',()=>{if(pressed){tween(pressed,{scale:1,duration:.24,ease:'back.out(1.7)'});pressed=null}});
document.addEventListener('pointercancel',()=>{if(pressed)tween(pressed,{scale:1,y:0});pressed=null});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});document.addEventListener('scroll',hideTip,true);window.addEventListener('blur',()=>{hideTip();if(pressed)tween(pressed,{scale:1,y:0});pressed=null});
document.addEventListener('click',e=>{const tip=target(e)?.closest('.assistant-tip');if(tip){if(tipOwner===tip&&tooltip&&!tooltip.hidden)hideTip();else showTip(tip,true)}});
document.addEventListener('toggle',e=>{if(e.target instanceof HTMLDetailsElement&&e.target.open)reveal([...e.target.children].filter(n=>n.tagName!=='SUMMARY'))},true);
new MutationObserver(records=>{for(const r of records){if(r.target.matches?.('dialog[open]')&&r.attributeName==='open')reveal(r.target.children);if(r.target.id==='toast'&&r.attributeName==='class'&&r.target.classList.contains('show')&&!reduced){motion.set(r.target,{y:7,opacity:.3});tween(r.target,{y:0,opacity:1,duration:.22,clearProps:'opacity'})}if(r.target.id==='note-status'){const saved=r.target.textContent.includes('已保存');r.target.dataset.saved=String(saved)}}}).observe(document.body,{attributes:true,attributeFilter:['open','class'],childList:true,subtree:true});
window.StudyMotion={
 beforeRender(meta){hideTip();previousNav=query('.nav-indicator')?.getBoundingClientRect();previousTab=query('.tab-indicator')?.getBoundingClientRect();stop();window.PageMotion?.beforeRender(meta)},
 rendered(meta){describe();const nav=query('.nav'),selected=nav?.querySelector('button.active');let indicator,tabIndicator;if(selected){indicator=document.createElement('span');indicator.className='nav-indicator';indicator.setAttribute('aria-hidden','true');indicator.style.top=selected.offsetTop+'px';indicator.style.height=selected.offsetHeight+'px';nav.append(indicator)}
 const tab=query('.assistant-tabs [aria-pressed=true]');if(tab){tabIndicator=document.createElement('span');tabIndicator.className='tab-indicator';tabIndicator.setAttribute('aria-hidden','true');Object.assign(tabIndicator.style,{left:tab.offsetLeft+'px',top:tab.offsetTop+'px',width:tab.offsetWidth+'px',height:tab.offsetHeight+'px'});tab.parentElement.append(tabIndicator)}
 window.PageMotion?.rendered(meta,{nav:indicator,navFrom:previousNav,tab:tabIndicator,tabFrom:previousTab});
 },reveal,nodeSaved:node=>{if(node)node.dataset.saved='true'}
};
})();
