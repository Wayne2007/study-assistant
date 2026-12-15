// Perspective archive grid, using the Rhine Music Database camera and height field. Each sleeve has a top, a printed spine and a cover.
// Cache each print separately so motion only composites the visible sleeves.
window.CourseShelf = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {ArchiveField,DetailScene}=window.RhineArchive;
  const view=new DetailScene();
  const width=50,depth=359,height=416; // print coordinates
  let field,cinema=null,drive,turnover=null,showBack,portraitBounds;
  const cache=new Map(),covers=new Map();
  let current=null, book, gestures, frame=0, observer, selected=0, direction=0;
  function print(index,focus,course) {
    const data=focus?CoursePrint.entries(course,state.library):null;
    const key=index<0?'plain':JSON.stringify([index,course.name,data]);
    const pool=focus?covers:cache;
    if(pool.has(key))return pool.get(key);
    const texture={hasMap:!!data?.map};
    function surface(key,w,h){
      const surface=texture[key]=document.createElement('canvas');
      surface.width=w;surface.height=h;
      return surface.getContext('2d');
    }
    let c=surface('front',focus?1500:359,focus?1110:416);
    const box=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    function gradient(x1,y1,x2,y2,...stops){
      const g=c.createLinearGradient(x1,y1,x2,y2);
      stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
      return g;
    }
    function type(text,x,y,font,color,max=330){
      c.fillStyle=color;c.font=font;c.fillText(text,x,y,max);
    }
    // Course labels stay separate from the upstream scene math.
    if(focus){
      CoursePrint.draw(c,course,index,data);
      CoursePrint.draw(surface('back',1500,1110),course,index,data,true);
    }
    else {
      box(gradient(0,0,34,145,'#eadcc9','#c7a98a','#9c795b'),0,0,depth,height);
      box('#fff8',depth-3,1,2,height);
      box('#63462717',depth-5,4,1,height);
      c.fillStyle='#fcf6ebd9';c.beginPath();
      c.ellipse(depth-9,17,4,8,0,0,Math.PI*2);c.fill();
      c.strokeStyle='#fff6';c.lineWidth=1.3;c.beginPath();c.moveTo(6,0);
      c.lineTo(6,19);c.lineTo(27,19);c.lineTo(27,0);c.stroke();
    }
    c=surface('spine',width*2,height*2);c.scale(2,2);
    box(gradient(0,0,width,0,'#d2bda7','#f0e4d3','#f8eddb','#ecdec9','#e6d4bb'),0,0,width,height);
    box('#fff8',2,0,1.3,height);box('#a98d7040',width-2,0,1,height);
    box('#fff7',0,2,width,1);
    const ink=index<0?'#c6b9aa':CoursePrint.ink(course.name);
    if(index<0){
      box('#b199755e',7,21,36,2);box('#b1997548',7,26,36,1);
      box('#fff9',10,37,5,13);
    }else{
      box(ink,7,21,36,300);box('#fff4',8,22,1,298);
      box('#ffb655',7,21,36,33);
      type(String(index+1).padStart(2,'0'),14,44,'bold 19px Arial','#282c26',24);
      const letters=Array.from(course.name);
      if(/[a-z]{3}/i.test(course.name)){
        c.save();c.translate(16,66);c.rotate(Math.PI/2);
        type(course.name,0,0,'bold 22px Arial, Microsoft YaHei','#fff9e9',245);
        c.restore();
      }else{
        letters.slice(0,8).forEach((letter,i)=>type(letter,12,90+i*29,'bold 24px Microsoft YaHei','#fff9e9',26));
      }
    }
    box('#bba88d',7,335,36,1);box('#bba88d',7,339,36,1);
    if(index>=0&&!focus){
      // A neutral cloth print retains the same volume number and lettering.
      c=surface('muted',width*2,height*2);
      c.drawImage(texture.spine,0,0);
      c.globalCompositeOperation='color';
      box('#957b61',14,42,72,600);
      c.globalCompositeOperation='source-over';
      box('#dfc9ab50',14,42,72,600);
    }
    c=surface('top',depth,width);
    box('#f4ede4',0,0,depth,width);box('#e6d6be',0,0,2,width);
    box('#e9d7bd',26,width-5,2,5);
    box('#fff9',0,0,depth,2);box('#fff9',0,width-2,depth,2);
    box('#e3d3bb',depth-4,2,2,width-4);
    if(focus){
      for(const [name,w,h] of [['edge',82,740],['top',82,1000],['bottom',82,1000]]){
        c=surface(name,name==='edge'?w:h,name==='edge'?h:w);
        if(name!=='edge'){c.translate(h,0);c.rotate(Math.PI/2)}
        box(ink,0,0,w,h);box('#f1e7cf',5,0,w-10,h);
        for(let x=8;x<w-5;x+=6)box('#937b5433',x,0,1,h);
        box('#66441130',5,0,6,h);box('#fff7',w-9,0,4,h);
      }
    }
    // Limit high-resolution jackets separately from the repeating shelf textures.
    if(pool.size>=(focus?4:40))pool.delete(pool.keys().next().value);
    pool.set(key,texture);
    return texture;
  }
  function mount(canvas,index,change,inside){
    showBack=null;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    gestures?.abort();
    if(canvas&&current!==canvas)book=CourseBook.mount(canvas);
    const delta=current ? direction||index-selected : 0;
    selected=index;direction=0;current=canvas;
    if(!canvas)return;
    field ||= new ArchiveField();
    const switched=inside!==view.inside;
    // A settled detail page stops requesting frames. Do not apply the sleeping
    // interval to the first frame of a new return or drag.
    if(switched)field.time=performance.now()/1000;
    if(delta&&inside)view.unlock=0;
    if(delta||!inside){turnover=null;view.reset();}
    if(!view.inside||!inside)field.select(delta);
    else if(delta)field.select(0);
    view.inside=inside;
    const terminal=canvas.closest('.terminal');
    const near=terminal.querySelector('.shelf-near');
    const rearCtx=canvas.getContext('2d'),nearCtx=near.getContext('2d');
    canvas.onpointerdown=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=canvas.ondblclick=null;
    canvas.style.cursor='';
    delete terminal.dataset.face;
    if(!inside){
      canvas.removeAttribute('tabindex');
      canvas.removeAttribute('title');
      canvas.removeAttribute('role');
      canvas.removeAttribute('aria-label');
      canvas.removeAttribute('aria-keyshortcuts');
      canvas.setAttribute('aria-hidden','true');
    }
    let bounds=null;
    const frost=terminal.querySelector('.frost');
    // Resolve each jacket once per render, independent of the number of repetitions.
    const textures=new Map();
    function jacket(slot,focus){
      const key=slot*2+Number(focus);
      if(!textures.has(key))textures.set(key,print(slot,focus,state.library.courses[slot]));
      return textures.get(key);
    }
    let w,h,dpr,last=-100,activeLeft,activeRight,dragWidth,settled=false;
    const spines=[];
    let topLimit=0,bottomLimit=Infinity;
    const reducedMotion=()=>reduced.matches;
    function resize(){
      w=canvas.clientWidth;h=terminal.clientHeight;
      if(w/h<1.05&&h>580&&inside){
        const rect=terminal.getBoundingClientRect();
        topLimit=terminal.querySelector('.mast').getBoundingClientRect().bottom-rect.top+4;
        const pane=terminal.querySelector('.detail-pane');
        bottomLimit=pane.offsetParent.offsetTop+pane.offsetTop-5;
        portraitBounds={w,h,topLimit,bottomLimit};
      }else if(!inside&&portraitBounds?.w===w&&portraitBounds.h===h){
        ({topLimit,bottomLimit}=portraitBounds);
      }else{
        topLimit=h*.16;bottomLimit=h*.835;
      }
      dpr=Math.min(2,devicePixelRatio);
      const width=Math.floor(w*dpr),height=Math.floor(canvas.clientHeight*dpr);
      for(const layer of [canvas,near]){
        if(layer.width!==width)layer.width=width;
        if(layer.height!==height)layer.height=height;
      }
      draw(performance.now(),true);
    }
    // Origin is the front, upper left corner. All three axes come from
    // the same world-space body and camera, including during interruptions.
    let shot=null;
    const preview=inside?new DetailScene():null;
    const previewField=inside?new ArchiveField():null;
    function cassette(pos,slot,row,isActor,ctx){
      const project=shot?shot.project:view.project;
      const lift=shot?(isActor?shot.lift:0):field.lifts.get(row)?.value||0;
      const {ink,cover}=slot<0?{ink:1,cover:0}:RhineArchive.jacketBlend(row-field.rail.value,lift);
      if(isActor&&!shot){
        const vertices=CourseBook.corners(project,pos,view.rotation,view.pitch);
        const center=project(pos.x,pos.y+1.85,pos.z);
        dragWidth=center.scale*5;
        // Keep the projected diagonal clear of the header and the editor.
        if(view.detail>.98){
          const maxHeight=Math.max(60,Math.min(center.y-topLimit,bottomLimit-center.y));
          const extent=Math.max(...vertices.map(v=>Math.abs(v.y-center.y)));
          const fit=1-(1-Math.min(1,maxHeight/extent))*RhineArchive.smooth((view.detail-.98)/.02);
          for(const v of vertices){
            v.x=center.x+(v.x-center.x)*fit;
            v.y=center.y+(v.y-center.y)*fit;
          }
        }
        bounds=vertices;
        const [a,b,,bottom,back]=vertices;
        activeLeft=back.x;activeRight=b.x;
        if(!inside)spines.push({slot,left:back.x,right:a.x,top:back.y,bottom:bottom.y});
        book.draw(jacket(slot,true),vertices,view.unlock,jacket(slot,false),cover,ink,view.detail);
        return;
      }
      const tilt=pos.tilt*(shot?1:1-view.detail)*(1-cover);
      const corner=(x,y,z)=>project(pos.x+x,pos.y+y-z*tilt,pos.z+z+y*tilt);
      const a=corner(-2.5,3.7,.206);
      if(a.scale<=0||a.y>h+(shot?5:.22)*a.scale||a.y+4*a.scale<0||a.x-1.1*a.scale>w||a.x+5.4*a.scale<0)return;
      const b=corner(2.5,3.7,.206),back=corner(-2.5,3.7,-.206),bottom=corner(-2.5,0,.206);
      const dx=b.x-a.x,dy=b.y-a.y,vx=bottom.x-a.x,vy=bottom.y-a.y;
      const zx=back.x-a.x,zy=back.y-a.y;
      if(isActor){
        activeLeft=back.x;activeRight=b.x;
      }
      if(!inside&&slot>=0)spines.push({slot,left:back.x,right:a.x,top:back.y,bottom:bottom.y});
      const texture=jacket(slot,false);
      const jacketInk=cover>0?jacket(slot,true):null;
      function face(image,x,y,ux,uy,wx,wy){
        ctx.setTransform(dpr*ux/image.width,dpr*uy/image.width,dpr*wx/image.height,dpr*wy/image.height,dpr*x,dpr*y);
        ctx.drawImage(image,0,0);
      }
      function layer(base,print,opacity,x,y,u,v,r,s){
        if(opacity<1)face(base,x,y,u,v,r,s);
        if(opacity>0){
          ctx.globalAlpha=opacity;
          face(print,x,y,u,v,r,s);
          ctx.globalAlpha=1;
        }
      }
      if(dx*zy-dy*zx<0)layer(texture.top,jacketInk?.top,cover,back.x,back.y,dx,dy,-zx,-zy);
      if(zx*vy-zy*vx<0)layer(texture.muted,texture.spine,ink,back.x,back.y,-zx,-zy,vx,vy);
      else layer(texture.muted,texture.spine,ink,b.x,b.y,zx,zy,vx,vy);
      if(dx*vy-dy*vx>0)layer(texture.front,jacketInk?.front,cover,a.x,a.y,dx,dy,vx,vy);
      else if(shot){
        const far=corner(2.5,3.7,-.206),low=corner(-2.5,0,-.206);
        face(texture.front,back.x,back.y,far.x-back.x,far.y-back.y,low.x-back.x,low.y-back.y);
      }
    }
    function draw(now,force=false){
      if(!canvas.isConnected||!w||!h)return;
      if(!force&&!reducedMotion()&&now-last<(inside||now/1000-field.lastInteraction<3.2?12:30))return;
      last=now;
      if(cinema!==null){
        field.idleGain=0;
        field.lastInteraction=now/1000;
      }
      // Animate yaw and pitch in the rigid body's coordinates. A half-turn
      // eases into a level reading pose and can be interrupted by dragging.
      if(turnover){
        const {start,yaw,pitch,goal}=turnover;
        const t=reducedMotion()?1:Math.min(1,Math.max(0,(now-start)/680));
        const amount=t*t*(3-2*t);
        view.rotation=view.targetRotation=yaw+(goal-yaw)*amount;
        view.pitch=view.targetPitch=pitch*(1-amount)-.105*Math.sin(Math.PI*t);
        if(t===1){view.rotation=view.targetRotation=goal;view.pitch=view.targetPitch=0;turnover=null;}
      }
      view.advance(field,now/1000,inside,reducedMotion(),w,h);
      if(cinema!==null&&preview)preview.advance(previewField,now/1000,false,true,w,h);
      shot=cinema===null?null:RhineArchive.entryFrame(cinema,w,h,field,preview?.project||view.project);
      const d=shot?0:view.detail;
      if(shot)book.hide();
      terminal.style.setProperty('--rack-blur',2.3*RhineArchive.smooth((d-.18)/.82));
      const face=Math.cos(view.rotation+.18)<0?'back':'front';
      if(terminal.dataset.face!==face){
        terminal.dataset.face=face;
        if(inside){
          const label=face==='back'?'单击翻回封面':course().coverMap?'单击查看封底导图':'单击查看课程目录';
          canvas.setAttribute('aria-label',course().name+' · '+label);
          canvas.title=label+'，拖动旋转，双击复位'+(course().coverMap?'，M 查看全图':'');
        }
      }
      if(settled&&!force&&inside&&d===1){
        cassette(field.position(field.selected,2),index,field.selected,true);
        return;
      }
      settled=inside&&d===1&&view.unlock===5.44;
      terminal.style.setProperty('--detail',d);
      terminal.dataset.scene=d===1?'detail':d===0&&!inside?'archive':'moving';
      const ctx=rearCtx;
      nearCtx.setTransform(1,0,0,1,0,0);
      nearCtx.clearRect(0,0,near.width,near.height);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const g=ctx.createLinearGradient(0,0,w,h*.8);
      g.addColorStop(0,'#cecac8');g.addColorStop(1,'#e5e0db');
      ctx.fillStyle=shot?'#f8f7f3':g;ctx.fillRect(0,0,w,h);
      const center=Math.round(field.rail.value);
      // The focal point travels with the spring, not the new menu index.
      const focalRow=field.rail.value;
      const focus=shot?shot.position(focalRow,2):field.position(focalRow,2);
      // Distribute focus height across both moving volumes during a handoff.
      if(!shot){
        focus.y-=field.lifts.get(focalRow)?.value||0;
        for(const lift of field.lifts.values())focus.y+=lift.value;
      }
      const point=(shot?shot.project:view.project)(-2.5,focus.y+2.85,focus.z+.206);
      frost.style.setProperty('--fx',point.x+'px');
      frost.style.setProperty('--fy',point.y+'px');
      frost.style.setProperty('--span',point.scale*7+'px');
      spines.length=0;
      const visibleRows=shot?.reach??Math.ceil(16*Math.max(1,w/h));
      for(let lane=6;lane>=-2;lane--){
        if(lane===2&&d>0){
          // Depth haze conceals distant racks as the camera approaches.
          ctx.setTransform(dpr,0,0,dpr,0,0);
          ctx.globalAlpha=RhineArchive.smooth((d-.24)/.76);
          ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
          ctx.globalAlpha=1;
        }
        // Near side-on, books to the camera's right show their reverse.
        // Draw those from the opposite end, so they occlude in depth order.
        const lastRow=center+visibleRows;
        const split=shot?Math.max(center-visibleRows-1,Math.min(lastRow,Math.floor(shot.eyeRow))):lastRow;
        for(let i=center-visibleRows;i<=lastRow;i++){
          const row=i<=split?i:lastRow-(i-split-1);
          const offset=row-field.selected;
          const slot=lane===2?CoursePrint.slot(index,offset,state.library.courses.length):-1;
          // Split the painter's order at the selected book. The front rack
          // naturally masks the cover as it slides back into the same gap.
          const inFront=!shot&&(lane<2||(lane===2&&offset>0));
          cassette(shot?shot.position(row,lane):field.position(row,lane),slot,row,offset===0&&lane===2,inFront?nearCtx:ctx);
        }
      }
      if(d>.64||reducedMotion())terminal.classList.remove('arriving');
    }
    function tick(now){
      if(!canvas.isConnected||cinema!==null)return;
      draw(now);
      if(!reducedMotion()&&(!inside||view.detail<1||view.unlock<5.44||view.turning||turnover))
        frame=requestAnimationFrame(tick);
    }
    function resume(){
      cancelAnimationFrame(frame);last=-100;tick(performance.now());
    }
    if(switched&&inside&&!view.initial&&!reducedMotion())terminal.classList.add('arriving');
    drive=time=>{
      if(time===null&&cinema===null)return;
      cinema=time;
      cancelAnimationFrame(frame);
      if(time===null)resume();
      else draw(performance.now(),true);
    };
    reduced.onchange=resume;
    observer=new ResizeObserver(resize);observer.observe(canvas);
    resize();resume();
    let start=null;
    const ready=()=>inside&&view.detail>.98;
    function flipTo(back){
      const start=performance.now();
      field.time=start/1000;
      view.reset(back);
      turnover={start,yaw:view.rotation,pitch:view.pitch,goal:view.targetRotation};
      resume();
    }
    if(inside){
      showBack=()=>flipTo(true);
      const reset=()=>flipTo(false);
      canvas.ondblclick=reset;
      gestures=new AbortController();
      CourseBookGesture(canvas,{signal:gestures.signal,
        ready,vertices:()=>bounds,view,dragWidth:()=>dragWidth,reset,
        resume:()=>{turnover=null;resume();},
        flip:()=>flipTo(turnover ? turnover.goal===0 : terminal.dataset.face==='front'),
        inspect:()=>CourseRoom.showMap(course().coverMap,true)
      });
      return;
    }
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      start={x:e.clientX,id:e.pointerId};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.pointerId===start?.id)start=null};
    canvas.onpointerup=e=>{
      if(start?.id!==e.pointerId)return;
      const dx=e.clientX-start.x;start=null;
      const spine=spines.findLast(s=>e.clientX>=s.left&&e.clientX<=s.right&&e.clientY>=s.top&&e.clientY<=s.bottom);
      if(Math.abs(dx)>30)change(dx<0?1:-1);
      else if(spine&&spine.slot!==index){
        const n=state.library.courses.length;
        const forward=(spine.slot-index+n)%n;
        change(spine.left<activeLeft?forward-n:forward);
      }
      else if(spine)document.querySelector('.enter-course')?.click();
      else if(e.clientX<activeLeft)change(-1);
      else if(e.clientX>activeRight)change(1);
      else document.querySelector('.enter-course')?.click();
    };
  }
  return {mount,showBack:()=>showBack?.(),step:sign=>direction=sign,cinema:time=>drive?.(time)};
})();
