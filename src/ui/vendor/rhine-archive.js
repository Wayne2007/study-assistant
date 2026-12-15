/*
 * Rhine Music Database, commit 9812dcc2225fab0bb1da50bc38540d14ed9a3722
 * Copyright (c) 2026 LBEILC
 * Copyright (c) 2026 MikeQu223, Aibeto and tangjiewei0336
 * MIT, see Rhine-Music-Database-LICENSE.txt.
 *
 * Browser port of archive and detail, with RhineLabUI array entry.
 * Qt/src/SceneMotion.cpp, NativeSceneCamera.cpp and NativeSceneUpdate.cpp.
 * Time in seconds. All dimensions here are world units, not CSS pixels.
 */
window.RhineArchive = (() => {
  const {sin, cos, sqrt, exp, hypot, abs, PI, min, max} = Math;
  const clamp = (x,lo,hi) => min(hi,max(lo,x));
  function smooth(value) {
    value = clamp(value,0,1);
    return value*value*value*(10+value*(-15+6*value));
  }
  const bell = (value,width) => exp(-.5*(value/width)**2);
  function settlingWave(distance, time) {
    const age = time-25.05-abs(distance)*.065;
    const envelope = max(-.42,2.15-.17*(sqrt(distance*distance+1)-1));
    const ring = age>0 ? sin(age*5.1)*exp(-age*1.3) : 0;
    return envelope*(smooth(age/.62)+.18*ring*smooth(age/.16));
  }
  class Spring {
    constructor(value){this.value=value;this.velocity=0}
    damp(target,rate,seconds){
      const delta=this.value-target;
      const impulse=this.velocity+rate*delta;
      const decay=exp(-rate*seconds);
      this.value=target+(delta+impulse*seconds)*decay;
      this.velocity=(this.velocity-rate*impulse*seconds)*decay;
    }
  }
  class ArchiveField {
    constructor(){
      this.rail=new Spring(12);
      this.shoulder=new Spring(12);
      this.selected=12;
      this.lifts=new Map([[12,new Spring(0)]]);
      this.pulses=[];
      this.idleGain=0;
      this.time=this.lastInteraction=performance.now()/1000;
    }
    select(delta){
      this.selected+=delta;
      this.lastInteraction=performance.now()/1000;
      if(delta)this.pulses.push({row:this.selected,lane:2,time:this.lastInteraction});
      if(!this.lifts.has(this.selected))this.lifts.set(this.selected,new Spring(0));
    }
    update(time,reduced,inside=false,hold=false){
      const seconds=max(0,time-this.time);
      this.time=time;
      this.rail.damp(this.selected,3.7,reduced?30:seconds);
      this.shoulder.damp(this.selected,5,reduced?30:seconds);
      for(const [row,lift] of this.lifts){
        const target=row===this.selected ? (inside?4.05:.70) : 0;
        if(hold&&row===this.selected){lift.velocity=0;continue;}
        lift.damp(target,4.2,reduced?30:seconds);
        if(!target&&lift.value<.0005&&abs(lift.velocity)<.0005)this.lifts.delete(row);
      }
      const idle=!inside&&!reduced&&time-this.lastInteraction>2.5;
      this.idleGain=reduced?0:this.idleGain+(Number(idle)-this.idleGain)*(1-exp(-seconds*(idle ? .8 : 4)));
      this.pulses=reduced?[]:this.pulses.filter(p=>time-p.time<3.2).slice(-6);
    }
    sample(row,lane){
      const strength=.25+.75*bell(lane-2,.55);
      const breathing=(.075*sin(this.time*PI*2/8+row*.3-lane*.45)
        +.027*sin(this.time*PI*2/13-row*.17+lane*.3))*this.idleGain;
      let ripple=0;
      for(const pulse of this.pulses){
        const age=this.time-pulse.time;
        if(age<0||age>3.2)continue;
        const distance=hypot(row-pulse.row,(lane-pulse.lane)*2.2);
        const phase=distance-age*8;
        ripple+=.8*smooth(age/.2)*exp(-age*1.15)*cos(phase*.58)*bell(phase,3.4);
      }
      return settlingWave(row-this.shoulder.value,26.56)*strength+breathing+clamp(ripple,-.6,.6);
    }
    position(row,lane){
      const lift=lane===2 ? .28+(this.lifts.get(row)?.value||0):0;
      return {x:(lane-2)*5.2,y:-4.6+this.sample(row,lane)+lift,z:-2.17+(row-this.rail.value)*.62,
        tilt:(this.sample(row+.5,lane)-this.sample(row-.5,lane))*.024};
    }
  }
  const yaw=59*PI/180, elevation=19*PI/180;
  const sx=sin(yaw),cx=cos(yaw),sy=sin(elevation),cy=cos(elevation);
  function camera(width,height) {
    const aspect=width/height,portrait=aspect<1;
    const span=portrait?max(7.33,8.4/aspect):max(7.33,7.33*(16/9)/aspect);
    const pixelScale=height/span;
    function project(x,y,z) {
      const right=cx*x+sx*z;
      const up=sx*sy*x+cy*y-cx*sy*z;
      const distance=140+sx*cy*x-sy*y-cx*cy*z;
      const scale=pixelScale*140/distance;
      return {x:width*.42+right*scale,y:height*.60-up*scale,scale};
    }
    return pos => {
      // Project the top, left-hand corner of the visible spine.
      const x=pos.x-2.5,y=pos.y+3.7,z=pos.z-.206+3.7*pos.tilt;
      if(portrait){
        const p=project(x,y-(-4.6+settlingWave(0,26.56)+.4+1.85),z+2.17);
        p.y-=height*.34-34;
        return p;
      }
      return project(x+1.091,y+.045,z-.481);
    };
  }
  // Projected axes of the original 5 × 3.7 × 0.412 archive cassette.
  const sleeve={width:.412*sx*100,drop:.412*cx*sy*100,depth:5*cx*100,
    rise:5*sx*sy*100,height:3.7*cy*100};
  // NativeSceneUpdate::update and NativeSceneCamera::updateCamera.
  // The same spring, camera and orientation survive DOM replacement and quick reversals.
  const mix=(a,b,t)=>a+(b-a)*t;
  const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  function unit(v){const l=hypot(...v);return v.map(x=>x/l)}
  const upAxis=[0,1,0], archiveDirection=[-sx*cy,sy,cx*cy];
  // LBEILC/RhineLabUI 12cc5e4, motion.ts and scene.ts. Copyright (c) 2026
  // LBEILC. MIT, see RhineLabUI-LICENSE.txt. Shot time starts at video 5 s.
  function archiveWave(row,lane,time){
    const t=time-22;
    if(t<=0||t>=4.35)return 0;
    const phase=row+(lane-2)*.65;
    const packet=d=>2.5*bell(d,3.8)-.58*bell(d-6,3.5);
    const first=3+t*19,returning=32-(t-2.3)*24;
    return smooth(t/.32)*(packet(phase-first)*(1-smooth((t-2.15)/.65))+
      packet(phase-returning)*smooth((t-2.17)/.32)*(1-smooth((t-3.5)/.85)));
  }
  function entryFrame(time,width,height,field,restProject){
    const orbit=smooth((time-22.6)/1.6),settle=smooth((time-24.25)/2.25);
    const pan=smooth((time-25.4)/1.05);
    const handoff=smooth((time-24.95)/.45),selection=smooth((time-25.4)/.95);
    const shoulderTime=time+.3*handoff*(1-selection);
    // Extend the front edge for wide screens without introducing new rows
    // mid-shot. This keeps the first visible edge at the original position.
    const reach=max(26,Math.ceil(16*max(1,width/height)));
    const entryZ=-(23+.62*(reach-19))*(1-clamp((time-21.92)/.75,0,1))**2;
    const lift=.7*smooth((time-25.58)/.82);
    const center=field.selected;
    function sample(row,lane){
      const strength=mix(1,.25+.75*bell(lane-2,.55),selection);
      return archiveWave(row-center+12,lane,time)*(1-handoff)+
        settlingWave(row-center,shoulderTime)*strength;
    }
    function position(row,lane){
      // The study shelf has a raised middle lane and a taller resting book.
      const height=lane===2 ? .28*selection+(row===center?lift:0):0;
      return {x:(lane-2)*5.2,y:-4.6+sample(row,lane)+height,
        z:-2.17+(row-center)*.62+entryZ,
        tilt:(sample(row+.5,lane)-sample(row-.5,lane))*.024};
    }
    const yaw=(89-22*orbit-8*settle)*PI/180;
    const elevation=(3+40*smooth((time-21.96)/.22)-8*orbit-16*settle)*PI/180;
    const direction=[-sin(yaw)*cos(elevation),sin(elevation),cos(yaw)*cos(elevation)];
    const right=unit(cross(upAxis,direction)),up=cross(direction,right);
    const distance=mix(28+7*orbit,140,settle);
    // Avoid pulling back far enough to expose the end of the rack on phones.
    const span=mix(mix(10.8,10.3,orbit),7.33,settle)/clamp(width/height/(16/9),.65,1);
    let aim=[-1.091,mix(-2.55+.4*orbit,-.045,settle),mix(2.48,.481,settle)];
    aim=add(aim,right,-2.05*(1-selection)*smooth((time-24.2)/.8));
    const actor=position(center,2);
    let target=[actor.x-2.5,actor.y+3.7,actor.z];
    target=add(target,right,(.5-mix(840,518,pan)/1920)*width/height*span);
    target=add(target,up,(mix(340,288,pan)/1080-.5)*span);
    aim=lerp(aim,target,smooth((time-25.05)/.35));
    const eye=add(aim,direction,distance);
    const focal=height*distance/span;
    const land=smooth((time-25.40)/1.16);
    function project(x,y,z){
      const v=[x-eye[0],y-eye[1],z-eye[2]];
      const scale=-focal/dot(v,direction);
      const p={x:width*.5+scale*dot(v,right),y:height*.5-scale*dot(v,up),scale};
      if(!land)return p;
      // Match the interactive lens shift (including portrait framing) before
      // releasing the timeline. No new scene is mounted at the cut.
      const end=restProject(x,y,z);
      return {x:mix(p.x,end.x,land),y:mix(p.y,end.y,land),scale:mix(scale,end.scale,land)};
    }
    return {position,project,selection,lift,entryZ,reach,eyeRow:center+(eye[2]+2.17-entryZ)/.62};
  }
  // Tint and jacket visibility follow the rails continuously, even if a spring
  // is added or retired in the middle of a rapid reversal.
  function jacketBlend(distance,lift){
    const focus=exp(-1.24*distance*distance);
    const raised=smooth(lift/.7);
    return {ink:.06+.94*focus,cover:raised*(.45+.55*focus)};
  }

  class DetailScene {
    constructor(){
      this.detail=0;
      this.rotation=this.targetRotation=0;
      this.pitch=this.targetPitch=0;
      this.unlock=0;
      this.initial=true;
    }
    turn(yaw,pitch=0){
      this.targetRotation=yaw;
      this.targetPitch=clamp(pitch,-1.28,1.05);
    }
    get turning(){return this.rotation!==this.targetRotation||this.pitch!==this.targetPitch}
    // Pick the closest equivalent yaw, including after several full turns.
    reset(back=false){
      this.rotation-=2*PI*Math.round(this.rotation/(2*PI));
      this.turn(back?(this.rotation<0?-PI:PI):0);
    }
    advance(field,now,inside,reduced,width,height){
      const dt=max(0,now-field.time);
      const instant=reduced||(this.initial&&inside);
      this.initial=false;
      if(!inside&&(this.targetRotation||this.targetPitch))this.reset();
      const speed=inside?14:8;
      const approach=(n,goal)=>instant||abs(goal-n)<.0005?goal:mix(n,goal,1-exp(-speed*dt));
      this.rotation=approach(this.rotation,this.targetRotation);
      this.pitch=approach(this.pitch,this.targetPitch);
      const rotating=!!(this.rotation||this.pitch);
      field.update(now,instant,inside,rotating&&!inside);
      const lift=field.lifts.get(field.selected).value;
      // Use the actual spring travel in both directions. A second camera
      // spring lags behind a reversal and can send the cover past the header.
      let travel=max(0,lift-.70);
      // A fast course change can leave the previous volume higher for a few frames.
      for(const other of field.lifts.values())travel=max(travel,other.value-.70);
      this.detail=clamp(travel/(4.05-.70),0,1);
      if(abs(this.detail-Number(inside))<.0005)this.detail=Number(inside);
      if(!inside&&this.detail===0)this.unlock=0;
      else if(instant)this.unlock=5.44;
      else if(inside&&this.detail>.78&&lift>3.3)this.unlock=min(5.44,this.unlock+dt*1.5);
      const actor=field.position(field.selected,2);
      const d=this.detail,aspect=width/height,portrait=aspect<1.05;
      const distance=mix(140,34,d),baseSpan=mix(7.33,6.35,d);
      const portraitDetail=max(6.3/aspect,3.7*height/max(100,.54*height-156));
      const span=portrait?max(baseSpan,mix(8.4/aspect,portraitDetail,d)):max(baseSpan,baseSpan*16/9/aspect);
      const detailDirection=portrait?[-.10,.09,.99]:[-.18,.16,.97];
      const direction=unit(lerp(archiveDirection,detailDirection,d));
      const right=unit(cross(upAxis,direction)),up=unit(cross(direction,right));

      const ax=portrait ? .5:width<1100 ? .27:550/1920;
      const ay=portrait ? .27+34/height:width<1100 ? .49:560/1080;
      const anchor=[actor.x,actor.y+1.85-travel,actor.z];
      let aim=portrait?add([0,-4.6+settlingWave(0,26.56)+.4+1.85,-2.17],up,((aspect<1 ? .26:.36)-.5)*span):[-1.091,-.045,.481];
      // Lens shift puts the optical axis through the book even in split view.
      aim=lerp(aim,anchor,d);
      // Track the book vertically and leave a small arc as it clears the row.
      aim[1]+=travel*(.74+.26*d);
      const origin=add(aim,direction,distance);
      const focal=height*distance/span;
      const ox=width*mix(.42,ax,d),oy=height*mix(.60,ay,d);
      this.project=(x,y,z)=>{
        const v=[x-origin[0],y-origin[1],z-origin[2]];
        const scale=-focal/dot(v,direction);
        return {x:ox+scale*dot(v,right),y:oy-scale*dot(v,up),scale};
      };
    }
  }
  // SceneMotion::track and Decryption::sample, with the original cue times.
  // Use the reveal progress as the scan label.
  const grow=[[34.24,0],[34.4,.19],[34.64,.57],[34.96,.79],[35.28,.92],[35.6,.973],[36.04,1]];
  const retract=[[37.72,1],[37.88,.72],[38,.38],[38.12,.22],[38.24,.14],[38.4,.075],[38.64,.024],[38.84,0]];
  const reveal=[[38.84,0],[38.92,.28],[39,.51],[39.16,.74],[39.32,.94],[39.56,1]];
  function track(keys,time){
    const last=keys.length-1;
    if(time<=keys[0][0])return keys[0][1];
    if(time>=keys[last][0])return keys[last][1];
    const span=i=>keys[i+1][0]-keys[i][0];
    const slope=i=>(keys[i+1][1]-keys[i][1])/span(i);
    const tangent=i=>{
      if(i===0||i===last)return 0;
      const a=slope(i-1),b=slope(i);
      if(a*b<=0)return 0;
      const w0=2*span(i)+span(i-1),w1=span(i)+2*span(i-1);
      return (w0+w1)/(w0/a+w1/b);
    };
    const j=keys.findIndex(key=>key[0]>=time),i=j-1;
    const u=(time-keys[i][0])/span(i),v=u*u,w=v*u;
    return (2*w-3*v+1)*keys[i][1]+(w-2*v+u)*span(i)*tangent(i)
      +(-2*w+3*v)*keys[j][1]+(w-v)*span(i)*tangent(j);
  }
  function scan(ctx,elapsed){
    const t=34.12+elapsed;
    const growth=track(grow,t),remaining=track(retract,t);
    const markers=smooth((t-34.2)/.12)*(1-smooth((t-37.76)/.56));
    const label=smooth((t-34.32)/.36)*(1-smooth((t-37.68)/.24));
    const point=smooth((t-38.58)/.2)*(1-smooth((t-39.08)/.22));
    ctx.save();
    // Sweep over the illustration, keeping the course heading unobstructed.
    const x=72+856*track(reveal,t);
    ctx.fillStyle='rgba(240,226,202,'+(.095*smooth(elapsed/.45)*(1-track(reveal,t)))+')';
    ctx.fillRect(x,250,928-x,364);
    ctx.fillStyle='#ffd18a';ctx.globalAlpha=markers;
    for(const x of [72,916])ctx.fillRect(x,599,12,12);
    ctx.globalAlpha=smooth(elapsed/.28);
    if(t<36.04){
      ctx.fillRect(78,604,422*growth,2);ctx.fillRect(922,604,-422*growth,2);
    }else ctx.fillRect(500-422*remaining,604,844*remaining,2);
    ctx.globalAlpha=point;ctx.fillRect(493,598,14,14);
    ctx.globalAlpha=label;ctx.font='bold 14px Arial';ctx.textAlign='right';
    ctx.fillText('SCAN  /  '+Math.round(100*smooth((t-35.64)/.56))+'%',920,586);
    ctx.restore();
  }
  return {ArchiveField,DetailScene,camera,sleeve,smooth,scan,entryFrame,jacketBlend};
})();
