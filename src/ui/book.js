// Rigid book geometry. Corner depth is retained for perspective-correct texture
// sampling. Each face uses the very same projected vertices as its neighbours.
window.CourseBook=(()=>{
  function corners(project,pos,yaw,pitch) {
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
    function vertex(x,y,z){
      const depth=-x*sy+z*cy;
      return project(pos.x+x*cy+z*sy,pos.y+1.85+y*cx-depth*sx,pos.z+y*sx+depth*cx);
    }
    return [ .206,-.206 ].flatMap(z=>[
      vertex(-2.5,1.85,z),vertex(2.5,1.85,z),vertex(2.5,-1.85,z),vertex(-2.5,-1.85,z)
    ]);
  }
  // Projective matrix for the upper left, upper right and lower left vertices.
  // W is proportional to camera depth, so the fourth corner projects exactly.
  function matrix(a,b,c,width,height) {
    const u=a.scale/b.scale,v=a.scale/c.scale;
    return [(b.x*u-a.x)/width,(b.y*u-a.y)/width,0,(u-1)/width,
      (c.x*v-a.x)/height,(c.y*v-a.y)/height,0,(v-1)/height,
      0,0,1,0,a.x,a.y,0,1];
  }
  const faces={front:[0,1,3],back:[5,4,6],spine:[4,0,7],edge:[1,5,2],top:[4,5,0],bottom:[3,2,7]};
  function mount(canvas){
    const group=document.createElement('div');
    group.className='course-book';
    const open=document.createElement('button');
    open.type='button';open.className='book-enlarge';
    open.textContent='查看全图    ↗';
    open.onclick=()=>CourseRoom.showMap(course().coverMap,true);
    canvas.after(group);
    const panels={};
    for(const name in faces){
      const panel=document.createElement('div');
      panel.className='book-'+name;
      panels[name]=panel;
      group.append(panel);
    }
    const scan=document.createElement('canvas');
    scan.width=1000;scan.height=740;
    const ink=scan.getContext('2d');
    function draw(texture,vertices,unlock,sleeve,cover,spineInk,coverProgress){
      group.hidden=false;
      for(const [name,[i,j,k]] of Object.entries(faces)){
        const a=vertices[i],b=vertices[j],c=vertices[k],panel=panels[name];
        panel.hidden=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<=0;
        if(panel.hidden)continue;
        const image=texture[name];
        if(panel.firstChild!==image){
          panel.replaceChildren(image);
          const neutral=name==='spine'?sleeve.muted:sleeve[name];
          if(neutral)panel.append(neutral);
          if(name==='front')panel.append(scan);
          if(name==='back'&&texture.hasMap)panel.append(open);
          panel.style.width=image.width+'px';
          panel.style.height=image.height+'px';
        }
        if(name==='spine')sleeve.muted.style.opacity=String(1-spineInk);
        if(name==='top'||name==='front')sleeve[name].style.opacity=String(1-cover);
        panel.style.transform='matrix3d('+matrix(a,b,c,image.width,image.height).join(',')+')';
        if(name==='front'){
          scan.hidden=unlock<=0||unlock>=5.44;
          if(!scan.hidden){
            scan.style.opacity=String(RhineArchive.smooth((coverProgress-.72)/.25));
            ink.clearRect(0,0,1000,740);
            RhineArchive.scan(ink,unlock);
          }
        }
      }
    }
    return {draw,hide(){group.hidden=true}};
  }
  return {mount,corners,matrix};
})();

window.CourseBookGesture = function attach(canvas, { ready, vertices, view, dragWidth, resume, flip, reset, inspect, signal }) {
  const listen=(type,handler)=>canvas.addEventListener(type,handler,{signal});
  const FACES = [[0,1,2,3], [5,4,7,6], [4,0,3,7], [1,5,6,2], [4,5,1,0], [3,2,6,7]], LIMIT = 6;
  let active = null;

  if (!canvas.hasAttribute('tabindex')) canvas.tabIndex = 0;
  canvas.removeAttribute('aria-hidden');
  canvas.setAttribute('role','button');
  canvas.setAttribute('aria-keyshortcuts','Enter Space Home M');

  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function hit(e) {
    if (!ready() || !vertices()) return false;
    const p = point(e), v = vertices();
    return FACES.some((face) => {
      let sign = 0;
      for (let i = 0; i < 4; i++) {
        const a = v[face[i]], b = v[face[(i + 1) % 4]];
        const c = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
        const s = Math.sign(c);
        if (!s) continue;
        if (sign && s !== sign) return false;
        sign = s;
      }
      return sign !== 0;
    });
  }

  const hover = (e) => { canvas.style.cursor = hit(e) ? 'pointer' : ''; };

  function release(e, captured) {
    const a = active;
    if (!a || e.pointerId !== a.id) return;
    active = null;
    if (!captured) {
      if(canvas.hasPointerCapture(a.id)) canvas.releasePointerCapture(a.id);
    }
    if (e.pointerType === 'mouse') hover(e);
    else canvas.style.cursor = '';
  }

  listen('pointerdown', (e) => {
    // Dragging in the margin still works when the book is almost edge-on.
    if (!e.isPrimary || e.button !== 0 || active || !ready()) return;
    const a = active = {
      id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false, onBook: hit(e),
      yaw: view.rotation, pitch: view.pitch,
      gain: Math.PI / Math.max(170, dragWidth() * 0.72)
    };
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(a.id);
    canvas.style.cursor = 'grabbing';
  });

  listen('pointermove', (e) => {
    const a = active;
    if (!a) return hover(e);
    if (e.pointerId !== a.id || !ready()) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!a.dragged && Math.hypot(dx, dy) >= LIMIT) a.dragged = true;
    if (!a.dragged) return;
    canvas.style.cursor = 'grabbing';
    view.turn(a.yaw + dx * a.gain, a.pitch + dy * a.gain);
    resume();
  });

  listen('pointerup', (e) => {
    const a = active;
    if (!a || e.pointerId !== a.id) return;
    const click = a.onBook && !a.dragged && Math.hypot(e.clientX - a.x, e.clientY - a.y) < LIMIT;
    release(e, false);
    if (click && ready()) flip();
  });

  listen('pointercancel', (e) => release(e, false));
  listen('lostpointercapture', (e) => release(e, true));
  listen('pointerleave', () => { if (!active) canvas.style.cursor = ''; });

  listen('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !ready()) return;
    const key = e.key;
    const action = key === 'Enter' || key === ' ' || key === 'Space' || e.code === 'Space' ? flip
      : key === 'Home' ? reset
      : key === 'm' || key === 'M' ? inspect : null;
    if (!action) return;
    e.preventDefault();
    action();
  });
};
