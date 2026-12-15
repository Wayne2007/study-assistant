'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function archive(){
  const sandbox={window:{},performance:{now:()=>0}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui/vendor/rhine-archive.js'),'utf8'),sandbox);
  return sandbox.window.RhineArchive;
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b);

test('资料库常规视图使用上游的高度曲线与相机锚点',()=>{
  const {ArchiveField,camera}=archive(),field=new ArchiveField();
  field.update(0,true);
  close(field.sample(12,2),2.2037141825);
  close(field.sample(12,3),.8674290535);
  close(field.sample(19,2),1.0778397648);
  const top=camera(1300,816)(field.position(12,2));
  close(top.x,228.14115333);
  close(top.y,260.54373410);
  for(let d=1;d<14;d++) {
    close(field.sample(12+d,2),field.sample(12-d,2));
    assert.ok(field.sample(12+d,2)<field.sample(11+d,2));
  }
});

test('快速切课可中断回弹，减少动态效果时立即归位',()=>{
  const {ArchiveField}=archive(),field=new ArchiveField();
  field.update(0,true);
  field.select(1);
  field.update(.21,false);
  assert.ok(field.rail.value>12&&field.rail.value<13);
  field.select(-1);
  field.update(.22,true);
  close(field.rail.value,12);
  close(field.lifts.get(12).value,.7);
  assert.equal(field.lifts.size,1);
  assert.equal(field.pulses.length,0);
});

test('二级页抽出、推进和反向归位保留镜头与抬升的连续性',()=>{
  const {ArchiveField,DetailScene}=archive(),field=new ArchiveField(),view=new DetailScene();
  const tick=(frame,detail)=>view.advance(field,frame/60,detail,false,1440,900);
  for(let i=0;i<150;i++)tick(i,false);
  const before=view.project(0,0,-2.17);
  for(let i=150;i<180;i++)tick(i,true);
  assert.ok(view.detail>0&&view.detail<1);
  const lift=field.lifts.get(12).value;
  assert.ok(lift>.70&&lift<4.05);
  tick(180,false);
  assert.ok(Math.abs(lift-field.lifts.get(12).value)<.15);
  for(let i=181;i<520;i++)tick(i,true);
  close(view.detail,1);close(view.unlock,5.44);
  close(field.lifts.get(12).value,4.05);
  const pos=field.position(12,2);
  const center=view.project(pos.x,pos.y+1.85,pos.z);
  assert.ok(Math.abs(center.x-1440*550/1920)<.1);
  assert.ok(Math.abs(center.y-900*560/1080)<.1);
  view.turn(3);tick(520,true);
  assert.ok(view.rotation>0&&view.rotation<.8);
  for(let i=521;i<880;i++)tick(i,false);
  close(view.detail,0);close(view.rotation,0);
  const after=view.project(0,0,-2.17);
  assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<.1);
});
test('减少动态效果时详情和书架直接就位',()=>{
  const {ArchiveField,DetailScene}=archive(),field=new ArchiveField(),view=new DetailScene();
  view.advance(field,0,false,true,390,844);
  view.advance(field,.1,true,true,390,844);
  close(view.detail,1);close(view.unlock,5.44);
  view.advance(field,.2,false,true,390,844);
  close(view.detail,0);close(field.lifts.get(12).value,.7);
});

function component(filename,key){
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/ui/'+filename),'utf8'),context);
  return context.window[key];
}

test('封面在横竖屏和不同旋转角度下共享投影顶点，第四角与实际景深一致',()=>{
  const {corners,matrix}=component('book.js','CourseBook');
  const {ArchiveField,DetailScene}=archive();
  for(const [w,h] of [[1440,900],[390,844]]){
    const view=new DetailScene(),field=new ArchiveField();
    view.advance(field,0,true,true,w,h);
    const pos=field.position(12,2);
    const axis=view.project(pos.x,pos.y+1.85,pos.z);
    for(const [yaw,pitch] of [[0,0],[.9,-.5],[-1,.7],[Math.PI,.3],[4.5,1]]){
      view.turn(yaw,pitch);
      view.advance(field,1,true,true,w,h);
      const center=view.project(pos.x,pos.y+1.85,pos.z);
      close(center.x,axis.x);close(center.y,axis.y);
      const v=corners(view.project,pos,yaw,pitch);
      for(const [a,b,c,d] of [[0,1,3,2],[5,4,6,7],[4,0,7,3],[1,5,2,6],[4,5,0,1],[3,2,7,6]]){
        const m=matrix(v[a],v[b],v[c],1000,740);
        const depth=m[3]*1000+m[7]*740+1;
        close((m[0]*1000+m[4]*740+m[12])/depth,v[d].x);
        close((m[1]*1000+m[5]*740+m[13])/depth,v[d].y);
      }
    }
  }
});

test('单门课程铺满全排，多门课程循环且跨首尾切换时同一书脊保持一致',()=>{
  const {slot}=component('course-print.js','CoursePrint');
  for(const count of [1,2,3,20]){
    for(let i=0;i<count;i++){
      for(let r=-45;r<=45;r++){
        const original=slot(i,r,count);
        assert.ok(original>=0&&original<count);
        for(const delta of [-1,1])assert.equal(original,slot(slot(i,delta,count),r-delta,count));
      }
    }
  }
});

test('英文开场保留启动、标志、状态、扫描和欢迎时间点',()=>{
  const {bootMotion}=component('vendor/rhine-opening.js','RhineOpening');
  assert.equal(bootMotion(3).access,'ACCESSING COURSE ARCHIVE');
  assert.equal(bootMotion(5.7).logoLetters,'STUDY ASSISTANT');
  assert.equal(bootMotion(9).auth,'PROFILE : LOCAL USER');
  assert.ok(bootMotion(15.8).scanVisible);
  assert.ok(bootMotion(20.9).welcomeVisible);
  assert.equal(bootMotion(21.93).exit,1);
});

test('书阵横移后波峰折返，收尾与横竖屏的可操作书架对齐',()=>{
  const {ArchiveField,DetailScene,entryFrame}=archive();
  for(const [w,h] of [[1440,900],[390,844],[2560,1080]]){
    const field=new ArchiveField(),scene=new DetailScene();
    scene.advance(field,0,false,true,w,h);
    const shot=time=>entryFrame(time,w,h,field,scene.project);
    assert.ok(shot(21.92).entryZ < shot(22.3).entryZ);
    close(shot(22.67).entryZ,0);
    const peak=time=>{
      const frame=shot(time);
      return Array.from({length:39},(_,i)=>i).sort((a,b)=>frame.position(b,2).y-frame.position(a,2).y)[0];
    };
    assert.ok(peak(22.6)<peak(23.45));
    assert.ok(peak(24.65)>peak(25));
    const end=shot(26.56);
    for(const lane of [0,1,2,3,4]){
      for(let row=0;row<32;row++){
        const p=end.position(row,lane),q=field.position(row,lane);
        for(const key of ['x','y','z','tilt'])close(p[key],q[key]);
        const a=end.project(p.x,p.y,p.z),b=scene.project(q.x,q.y,q.z);
        for(const key of ['x','y','scale'])close(a[key],b[key]);
      }
    }
  }
});

test('书脊颜色随距离衰减，正面贴图在快速折返和结束回弹时无跳变',()=>{
  const {ArchiveField,jacketBlend}=archive(),field=new ArchiveField();
  for(let d=0;d<=5;d+=.1){
    close(jacketBlend(d,.35).ink,jacketBlend(-d,.35).ink);
    assert.ok(jacketBlend(d,.35).ink>=jacketBlend(d+.1,.35).ink);
  }
  close(jacketBlend(0,.7).cover,1);close(jacketBlend(0,0).cover,0);
  field.update(0,true);
  const sample=()=>jacketBlend(12-field.rail.value,field.lifts.get(12)?.value||0);
  let previous=sample();
  for(let i=1;i<=600;i++){
    if(i===1||i===26)field.select(1);
    if(i===17)field.select(-1);
    field.update(i/120,false);
    const next=sample();
    for(const key of ['ink','cover'])assert.ok(Math.abs(previous[key]-next[key])<.04);
    previous=next;
  }
  close(previous.cover,0);
});

test('30 个课程名称具有独立的封面图案，常用别名自动匹配且数学模式可推断',()=>{
  const print=component('course-print.js','CoursePrint');
  const names=print.presets.flatMap(group=>group.names);
  assert.equal(names.length,30);
  assert.equal(new Set(names.map(name=>print.identify(name).id)).size,30);
  for(const [name,preset] of [['植物分类学','植物学'],['天体物理学','天文学'],['海洋生态学','海洋生物学'],['Linux 操作系统','操作系统'],['材料物理','材料科学基础'],['大学语文','语文'],['离散数学（上）','离散数学'],['机械设计基础','机械设计'],['数据结构与算法','数据结构'],['中国近现代史纲要','中国近现代史'],['大学英语四级','大学英语']]){
    assert.equal(print.identify(name).id,print.identify(preset).id);
    assert.equal(print.ink(name),print.identify(preset).dark);
  }
  assert.equal(print.modeFor('概率论与数理统计'),'math');
  assert.equal(print.modeFor('计算机基础'),'general');
});

test('自定义科目按名称稳定生成不同配色和图案',()=>{
  const print=component('course-print.js','CoursePrint');
  const names=Array.from({length:20},(_,i)=>'专题选修 '+i);
  assert.equal(new Set(names.map(name=>print.identify(name).id)).size,4);
  assert.ok(new Set(names.map(print.ink)).size>4);
  for(const name of names)assert.deepEqual(print.identify(name),print.identify('  '+name+'  '));
});

test('快速进出课程时书顶不越界，书本平稳穿过前排书的遮挡边界',()=>{
  const {ArchiveField,DetailScene}=archive();
  const {corners}=component('book.js','CourseBook');
  for(const [w,h] of [[1440,900],[2136,1350],[1280,720],[390,844]])for(const fps of [30,60]){
    const field=new ArchiveField(),scene=new DetailScene();
    scene.advance(field,0,false,true,w,h);
    const top=()=>corners(scene.project,field.position(field.selected,2),0,0);
    const start=top();
    let sawOverlap=false, sawFree=false, previous=start;
    for(let i=1;i<=fps*8;i++){
      const t=i/fps;
      const enter=t<.75||(t>=1.35&&t<4.5);
      scene.advance(field,t,enter,false,w,h);
      const book=top();
      assert.ok(Math.min(...book.map(v=>v.y))>0,'cover escaped '+w+'x'+h+' t='+t);
      const next=corners(scene.project,field.position(field.selected+1,2),0,0);
      // Compare both ends of the seam between the book bottom and its neighbour.
      if(book[3].y>next[4].y || book[2].y>next[5].y)sawOverlap=true;
      else sawFree=true;
      for(let k=0;k<8;k++){
        const distance=Math.hypot(book[k].x-previous[k].x,book[k].y-previous[k].y);
        assert.ok(distance<h*1.6/fps,'corner jumped '+distance+'px at '+t);
      }
      previous=book;
    }
    assert.ok(sawOverlap&&sawFree);
    close(scene.detail,0);
    // After settling, the only permitted displacement is the shelf's idle wave.
    const end=top();
    for(let k=0;k<8;k++)assert.ok(Math.hypot(end[k].x-start[k].x,end[k].y-start[k].y)<h*.015);
  }
});
