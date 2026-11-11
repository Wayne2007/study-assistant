/* Spatial navigation: one content surface moves with the selected destination. */
(()=>{'use strict';
const gs=window.gsap;if(!gs)return;
const duration=.42,ease='power2.inOut',scrollPositions=new Map();
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
let reduced=motionPreference.matches,last=null,pending=null,active=null;
const q=s=>document.querySelector(s);
const routeKey=meta=>meta.page+':'+meta.course;
function finish(){if(active){const current=active;active=null;current.timeline.kill();current.clean()}}
motionPreference.addEventListener('change',event=>{reduced=event.matches;if(reduced)finish()});
window.addEventListener('resize',finish);

function rank(page){
 const order=[...document.querySelectorAll('.sidebar .nav [data-page]')].map(n=>n.dataset.page);
 const index=order.indexOf(page);if(index>=0)return index;
 if(page==='settings')return order.length;
 const nested=['knowledge','methods','groups','review'].indexOf(page),library=order.indexOf('library');
 return nested>=0&&library>=0?library+(nested+1)/10:null;
}
function intent(from,to){
 if(!from)return null;
 if(from.page!==to.page){const a=rank(from.page),b=rank(to.page);return a!==null&&b!==null&&a!==b?{axis:'y',sign:Math.sign(b-a),kind:'page',from:from.page,to:to.page}:null}
 if(from.page==='planner'&&from.plannerTab!==to.plannerTab){const tabs=[...document.querySelectorAll('.assistant-tabs [data-tab]')].map(n=>n.dataset.tab),a=tabs.indexOf(from.plannerTab),b=tabs.indexOf(to.plannerTab);if(a>=0&&b>=0&&a!==b)return {axis:'x',sign:Math.sign(b-a),kind:'planner-tab',from:from.plannerTab,to:to.plannerTab}}
 return null;
}

function snapshot(element){
 if(!element)return null;
 const clone=element.cloneNode(true),originals=[element,...element.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
 // The outgoing surface is visual only: no duplicate IDs, action selectors or focus targets.
 for(let i=0;i<copies.length;i++){
  const node=copies[i],source=originals[i];
  if(source instanceof HTMLInputElement){node.value=source.value;node.checked=source.checked}
  if(source instanceof HTMLTextAreaElement)node.value=source.value;
  if(source instanceof HTMLSelectElement)node.selectedIndex=source.selectedIndex;
  if(source instanceof HTMLCanvasElement){try{node.getContext('2d')?.drawImage(source,0,0)}catch{/* A protected canvas can stay empty in the transient outgoing view. */}}
  for(const a of [...node.attributes])if(a.name==='id'||a.name==='name'||a.name==='for'||a.name==='autofocus'||a.name==='contenteditable'||a.name.startsWith('data-'))node.removeAttribute(a.name);
 }
 clone.setAttribute('aria-hidden','true');clone.inert=true;clone.classList.add('motion-outgoing');clone.removeAttribute('tabindex');
 return {node:clone,scrollTop:element.scrollTop,scrollLeft:element.scrollLeft,height:element.getBoundingClientRect().height};
}

function indicators(timeline,handles){
 for(const [node,previous]of [[handles?.nav,handles?.navFrom],[handles?.tab,handles?.tabFrom]]){
  if(!node||!previous||reduced)continue;
  const now=node.getBoundingClientRect();gs.set(node,{x:previous.left-now.left,y:previous.top-now.top});
  timeline.to(node,{x:0,y:0,clearProps:'transform'},0);
 }
}

function animate(captured,incoming,move,handles){
 if(reduced||!captured||!incoming||!move){
  if(!reduced){const tl=gs.timeline({defaults:{duration,ease}});indicators(tl,handles);active={timeline:tl,clean:()=>{for(const node of [handles?.nav,handles?.tab])if(node)gs.set(node,{clearProps:'transform'})}};tl.eventCallback('onComplete',()=>{if(active?.timeline===tl){active.clean();active=null}})}
  return;
 }
 const main=move.kind==='page',old=captured.node;
 let stage,temporary=false;
 if(main)stage=incoming.parentElement;
 else{
  stage=document.createElement('div');stage.className='content-motion-stage';incoming.before(stage);stage.append(incoming);temporary=true;
  const paper=incoming.closest('.paper');if(paper)stage.style.setProperty('--motion-surface',getComputedStyle(paper).backgroundColor);
  // Hold the visible content band while panels of different heights exchange places.
  const available=Math.max(80,(q('#main')?.getBoundingClientRect().bottom||innerHeight)-stage.getBoundingClientRect().top);
  stage.style.minHeight=Math.min(available,Math.max(captured.height,incoming.getBoundingClientRect().height))+'px';
 }
 stage.classList.add('motion-stage-active');stage.dataset.motionAxis=move.axis;stage.dataset.motionDirection=move.sign>0?'forward':'backward';stage.dataset.motionFrom=move.from;stage.dataset.motionTo=move.to;
 incoming.classList.add('motion-incoming');old.classList.add(main?'motion-old-page':'motion-old-panel');stage.append(old);old.scrollTop=captured.scrollTop;old.scrollLeft=captured.scrollLeft;
 const distance=move.axis==='y'?stage.clientHeight:stage.clientWidth,offset=move.sign*distance;
 const clean=()=>{old.remove();gs.set(incoming,{clearProps:'transform'});incoming.classList.remove('motion-incoming');stage.classList.remove('motion-stage-active');for(const key of ['motionAxis','motionDirection','motionFrom','motionTo'])delete stage.dataset[key];if(temporary){stage.before(incoming);stage.remove()}for(const node of [handles?.nav,handles?.tab])if(node)gs.set(node,{clearProps:'transform'})};
 gs.set(incoming,{[move.axis]:offset});gs.set(old,{[move.axis]:0});
 const tl=gs.timeline({id:'content-navigation',defaults:{duration,ease},onComplete(){clean();if(active?.timeline===tl)active=null}});
 active={timeline:tl,clean};
 tl.to(incoming,{[move.axis]:0},0).to(old,{[move.axis]:-offset},0);indicators(tl,handles);
}

window.PageMotion={
 beforeRender(next){
  reduced=motionPreference.matches;
  const current=q('#main');if(last&&current)scrollPositions.set(routeKey(last),current.scrollTop);
  finish();const move=intent(last,next);
  pending={move,captured:!reduced&&move?snapshot(q(move.kind==='page'?'#main':'#planner-pane')):null};
 },
 rendered(next,handles){
  const main=q('#main');if(main)main.scrollTop=scrollPositions.get(routeKey(next))||0;
  const job=pending;pending=null;last={...next};
  animate(job?.captured,q(job?.move?.kind==='planner-tab'?'#planner-pane':'#main'),job?.move,handles);
 },
 swapPanel({from,to,order},commit,locate){
  finish();const a=order.indexOf(from),b=order.indexOf(to),captured=!reduced&&a>=0&&b>=0&&a!==b?snapshot(locate()):null;
  commit();animate(captured,locate(),a>=0&&b>=0&&a!==b?{axis:'x',sign:Math.sign(b-a),kind:'exercise-tab',from,to}:null);
 },
 finish
};
})();
