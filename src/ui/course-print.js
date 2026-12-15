// One catalogue drives the name shortcuts, cover artwork and spine colour.
// No artwork IDs are needed in a user's library or backup.
window.CoursePrint=(()=>{
  const groups = [
    ['数理基础', [
      ['高等数学','calculus','CALCULUS','#143f3a','#386860',/高数|微积分|高等数学|数学分析|calculus/i],
      ['线性代数','algebra','LINEAR ALGEBRA','#203653','#47658e',/线性代数|线代|矩阵|代数|linear algebra/i],
      ['概率论与数理统计','statistics','PROBABILITY & STATISTICS','#3b354d','#6c5d84',/概率|统计|随机过程|statistics|probability/i],
      ['离散数学','discrete','DISCRETE MATHEMATICS','#2e3a54','#57747e',/离散|图论|组合数学|discrete math/i],
      ['大学物理','physics','PHYSICS','#563627','#91583e',/物理|电磁|力学|光学|量子|physics/i],
      ['大学化学','chemistry','CHEMISTRY','#294741','#547561',/化学|化工|分子|chemistry/i]
    ]],
    ['工程技术', [
      ['计算机基础','computer','COMPUTER SCIENCE','#1d3e49','#4c7480',/计算机|软件|程序设计|编程|操作系统|网络|数据库|computer|python|java|c\+\+|c语言/i],
      ['数据结构','structure','DATA STRUCTURES','#28433b','#5a7863',/算法|数据结构|数据分析|data structures?|algorithm/i],
      ['人工智能','neural','ARTIFICIAL INTELLIGENCE','#373558','#746796',/人工智能|机器学习|深度学习|神经网络|大模型|智能系统|\bai\b|machine learning/i],
      ['电路原理','circuit','ELECTRICAL ENGINEERING','#163e43','#377579',/电路|电气|电子|数电|模电|通信|自动控制|信号|circuit/i],
      ['机械设计','gears','MECHANICAL DESIGN','#33424d','#687989',/机械|工程制图|制造|机电|mechanical/i],
      ['建筑学','building','ARCHITECTURE','#644335','#a16d53',/建筑|土木|城市规划|结构设计|architecture/i]
    ]],
    ['生命与社会', [
      ['生物学','biology','BIOLOGY','#21452f','#638855',/生物|基因|遗传|生态|植物|biology/i],
      ['基础医学','medicine','MEDICINE','#6a3335','#a15d5d',/医学|药学|解剖|生理|护理|临床|medicine/i],
      ['心理学','mind','PSYCHOLOGY','#49344b','#856686',/心理|认知|神经科学|psychology/i],
      ['经济学','economics','ECONOMICS','#233d39','#497568',/经济|金融|证券|投资|财务|会计|economics|finance/i],
      ['管理学','management','MANAGEMENT','#474435','#827b59',/管理|营销|商务|运营|management/i],
      ['法学','law','LAW','#4d3031','#855044',/法学|法律|民法|刑法|宪法|商法|诉讼|\blaw\b/i]
    ]],
    ['人文与艺术', [
      ['语文','literature','CHINESE LITERATURE','#583732','#975043',/语文|文学|中文|汉语|中国古代|诗词|写作|国学|literature/i],
      ['大学英语','languages','ENGLISH','#523443','#975566',/英语|英文|外语|翻译|雅思|托福|english|ielts|toefl/i],
      ['中国近现代史','history','HISTORY','#57452d','#90754c',/历史|近现代史|中国史|古代史|世界史|史纲|考古|history/i],
      ['地理学','geography','GEOGRAPHY','#1f4350','#528098',/地理|地球|地质|气象|环境|海洋|geography/i],
      ['艺术设计','design','ART & DESIGN','#624023','#a37539',/美术|设计|绘画|艺术|摄影|色彩|design/i],
      ['音乐鉴赏','music','MUSIC','#352f4e','#785976',/音乐|乐理|声乐|钢琴|作曲|music/i]
    ]],
    ['自然科学与信息技术', [
      ['天文学','astronomy','ASTRONOMY','#182c46','#344970',/天文|星系|行星|宇宙学|天体物理|astronomy|astrophysics/i],
      ['海洋生物学','marine','MARINE BIOLOGY','#103d49','#206977',/海洋生物|海洋生态|海洋科学|水生生物|marine biology|oceanography/i],
      ['植物学','botany','BOTANY','#263e31','#63764b',/植物学|植物生理|园艺|植物分类|botany|botanical/i],
      ['通信原理','telecom','COMMUNICATION SYSTEMS','#3a284b','#795770',/通信原理|数字通信|信息论|信号与系统|telecom|communication systems/i],
      ['操作系统','systems','OPERATING SYSTEMS','#263544','#41667a',/操作系统|系统编程|操作系統|operating systems?|\blinux\b/i],
      ['材料科学基础','crystal','MATERIALS SCIENCE','#603329','#996140',/材料科学|晶体|材料物理|材料化学|结晶学|materials science|crystallography/i]
    ]]
  ];
  const catalogue=groups.flatMap(([,rows])=>rows.map(([name,id,en,dark,light,match])=>({name,id,en,dark,light,match})));
  // Specific disciplines take precedence over general names such as 数学 or 设计.
  const priorities=['astronomy','marine','botany','telecom','systems','crystal','discrete','statistics','algebra','history','neural','structure','gears','building','music','medicine','circuit','economics'];
  const ordered=[...priorities.map(id=>catalogue.find(s=>s.id===id)),...catalogue.filter(s=>!priorities.includes(s.id))];
  const presets=groups.map(([label,rows])=>({label,names:rows.map(([name])=>name)}));
  function identify(raw) {
    const name=raw.trim();
    const known=catalogue.find(s=>s.name===name)||ordered.find(s=>s.match.test(name));
    if(known)return known;
    if(/数学|mathematics/i.test(name))return {...catalogue[0],en:'MATHEMATICS'};
    let seed=2166136261;
    for(const ch of name)seed=Math.imul(seed^ch.codePointAt(0),16777619)>>>0;
    // Preserve the palette assigned to an existing custom name when presets grow.
    const {dark,light}=catalogue[(seed>>>8)%24];
    return {id:['waves','orbits','folds','rose'][seed%4],en:'INDEPENDENT STUDIES',dark,light,seed};
  }
  // Load only the plates used in this library. The cloth colour comes through
  // the black ink mask when the engraving is printed in screen mode.
  const plates=new Map(), plateIds=new Set(['astronomy','marine','botany']);
  const pending=new WeakMap();
  function prepare(name) {
    const {id}=identify(name);
    if(!plateIds.has(id))return;
    if(!plates.has(id)){
      const image=new Image();
      image.src='plates/'+id+'.png';
      plates.set(id,image);
    }
    return plates.get(id);
  }
  function modeFor(name) {
    return ['calculus','algebra','statistics','discrete'].includes(identify(name).id)?'math':'general';
  }
  const number=n=>String(n).padStart(2,'0'),paper='#f8f1dc',accent='#ffb655';
  function entries(course,lib){
    const mine=items=>items.filter(n=>n.courseId===course.id&&!n.archived);
    const notes=mine(lib.assistant.notes).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
    const chapters=mine(lib.chapters),materials=mine(lib.materials);
    const contents=[...chapters.map(c=>['章节',c.name]),...notes.map(n=>['笔记',n.title]),...materials.map(m=>['课件',m.name])];
    return {map:course.coverMap,counts:[materials.length,notes.length,mine(lib.exercises).length,mine(lib.knowledge||[]).length],contents:contents.slice(0,5)};
  }
  function type(c,text,x,y,size,color=paper,max=840,weight=600,family='Arial, "Microsoft YaHei"'){
    c.fillStyle=color;c.font=weight+' '+size+'px '+family;
    c.fillText(text,x,y,max);
  }
  function line(c,color,width,points){
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;
    for(const p of points)c.lineTo(...p);
    c.stroke();
  }
  const curve=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n));
  // Illustrations share the same 870 × 360 drafting area, without text overlays.
  function illustration(c,subject) {
    const {id,dark,seed=0}=subject, tau=2*Math.PI, {cos,sin}=Math;
    const ink='#fff5d9c9',dim='#fff5d975',faint='#fff5d945';
    const path=(points,color=ink,width=1.8)=>line(c,color,width,points);
    const trace=(point,color=ink,width=1.6,n=160)=>path(curve(n,point),color,width);
    const polar=(x,y,r,a)=>[x+r*cos(a),y+r*sin(a)];
    function oval(x,y,rx,ry,color=ink,width=2,rotation=0,fill=null) {
      c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,tau);
      if(fill){c.fillStyle=fill;c.fill()}
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    const dot=(x,y,r=5,color=accent)=>oval(x,y,r,r,color,1,0,color);
    function box(x,y,w,h,color=ink,width=2,fill=null) {
      if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
      c.lineWidth=width;c.strokeStyle=color;c.strokeRect(x,y,w,h);
    }
    function ticks(x,y,r,count){
      for(let k=0;k<count;k++){
        const a=tau*k/count;
        path([polar(x,y,r,a),polar(x,y,r+(k%5?5:12),a)],k%5?dim:accent,1.6);
      }
    }
    c.save();c.translate(505,435);
    switch(id) {
      case 'telecom': {
        // Carrier and modulation envelope, shown as a stack of phase slices.
        for(let i=-10;i<=10;i++){
          trace(t=>[t*744-372+i*3, i*8+(50+33*cos(3*tau*t))*sin(tau*8*t+i*.14)],
            i===0?accent:Math.abs(i)%5===0?ink:dim,i===0?3.6:1.35,420);
        }
        for(const side of [-1,1]){
          trace(t=>[t*744-372,side*(50+33*cos(3*tau*t))],accent,1.6);
          for(let i=0;i<=3;i++) dot(i*248-372,side*83,4);
        }
        break;
      }
      case 'systems': {
        // Exploded memory planes and the connections between address blocks.
        const p=(x,y,z)=>[(x-y)*205,(x+y)*44+z*62];
        for(const z of [1,0,-1]){
          path([p(-1,-.76,z),p(1,-.76,z),p(1,.76,z),p(-1,.76,z),p(-1,-.76,z)],paper,2.2);
          for(let i=0;i<8;i++)for(let j=0;j<6;j++){
            const u=-.98+i/4,v=-.74+j/4;
            const active=(i+3*j+z+2)%9===0;
            const a=p(u,v,z);
            if(active&&z<1)path([a,p(u,v,1)],accent,1.6);
            path([a,p(u+.20,v,z),p(u+.20,v+.2,z),p(u,v+.2,z),a],active?accent:dim,active?2.7:1.3);
          }
        }
        break;
      }
      case 'crystal': {
        // A body-centred lattice. The highlighted unit cell sits in the middle.
        const p=(i,j,k)=>[142*i-76*j,20*i+46*j-79*k];
        for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
          const a=p(i,j,k);
          if(i<2)path([a,p(i+1,j,k)],dim);
          if(j<1)path([a,p(i,j+1,k)],ink);
          if(k<1)path([a,p(i,j,k+1)],ink);
          if(i<2&&j<1&&k<1){
            const mid=p(i+.5,j+.5,k+.5);
            for(const u of [i,i+1])for(const v of [j,j+1])for(const w of [k,k+1])
              path([mid,p(u,v,w)],i===0&&j===0&&k===0?accent:faint,1.6);
            dot(...mid,6);
          }
          oval(...a,10,10,paper,2,0,dark);dot(a[0]-2,a[1]-2,3,paper);
        }
        break;
      }
      case 'discrete': {
        // Two interlocking cycles of a graph, joined by alternating diagonals.
        const node=(i,r=1)=>[290*r*cos(i*tau/16),150*r*sin(i*tau/16)];
        for(let i=0;i<16;i++){
          path([node(i),node(i+1),node(i+4,.56),node(i)],dim);
          path([node(i,.56),node(i+5,.56)],ink);
          path([node(i),node(i,.56)],accent,2.5);
        }
        for(let i=0;i<16;i++){dot(...node(i),7);dot(...node(i,.56),5,paper)}
        break;
      }
      case 'chemistry': {
        // Fused aromatic rings with alternating double bonds.
        for(let i=-2;i<=2;i++){
          const x=i*124,y=i%2?-36:36;
          const at=(j,r=83)=>polar(x,y,r,j*tau/6);
          for(let j=0;j<6;j++){
            path([at(j),at(j+1)],ink,3);
            if((j+i)%2===0)path([at(j,69),at(j+1,69)],ink,2);
            dot(...at(j),5,paper);
          }
          const p=at(i%2?4:1,139);
          path([at(i%2?4:1),p],accent,3);dot(...p,10);oval(...p,19,19,accent);
        }
        break;
      }
      case 'computer': {
        for(const s of [-1,1]) for(let i=-8;i<=8;i++){
          const y=12*i,x=s*(175+(8-Math.abs(i))*15),end=s*(385-12*(Math.abs(i)%3));
          path([[s*130,y],[x,y],[x+s*62,1.68*y],[end,1.68*y]],i%4?dim:accent,2);
          dot(end,1.68*y,4,i%4?paper:accent);
          path([[i*14,s*113],[i*14,s*165]],ink,4);
        }
        box(-133,-115,266,230,paper,3,dark); box(-116,-98,232,196,dim);
        for(let i=0;i<4;i++)for(let j=0;j<4;j++)
          box(-98+i*51,-82+j*43,44,36,i===j?accent:dim,2,i===j?'#ffb65550':null);
        break;
      }
      case 'structure': {
        const at=(i,j)=>[(j+.5)*716/2**i-358,-139+92*i];
        for(let i=0;i<3;i++)for(let j=0;j<2**i;j++){
          const [x,y]=at(i,j);
          for(const side of [0,1]){
            const q=at(i+1,j*2+side);
            path([[x,y],[x,y+45],[q[0],y+45],q],j===0&&!side?accent:ink,3);
          }
        }
        for(let i=0;i<4;i++)for(let j=0;j<2**i;j++){
          const p=at(i,j);
          oval(...p,20,20,j?paper:accent,3,0,dark);dot(...p,6,j?paper:accent);
        }
        break;
      }
      case 'neural': {
        const layers=[4,7,9,7,4].map((n,i)=>Array.from({length:n},(_,j)=>[(i-2)*153,39*(j-(n-1)/2)]));
        layers.slice(1).forEach((layer,i)=>layer.forEach(p=>layers[i].forEach(q=>path([p,q],faint,1.4))));
        path(layers.map((layer,i)=>layer[[1,4,2,3,2][i]]),accent,4);
        for(const layer of layers)for(const p of layer)oval(...p,9,9,paper,2.2,0,dark);
        break;
      }
      case 'circuit': {
        const wire=[[-346,106],[-346,-106],[-236,-106]];
        for(let i=0;i<9;i++)wire.push([-224+19*i,-106+(i%2?24:-24)]);
        wire.push([-58,-106],[346,-106],[346,106],[-346,106]);
        path(wire,paper,3.5);
        for(const x of [76,225]){
          for(const s of [-1,1]){
            path([[x,106*s],[x,11*s]],paper,3);
            path([[x-39,11*s],[x+39,11*s]],accent,5);
            dot(x,106*s,6);
          }
        }
        oval(-346,0,42,42,accent,3,0,dark);
        trace(t=>[-374+56*t,13*sin(t*tau)],paper,3);
        for(let i=0;i<6;i++)trace(t=>[-252+244*t,24+i*7+(40-i*3)*sin(2*t*tau)],i===0?accent:dim,2);
        break;
      }
      case 'gears': {
        function gear(x,y,r,n,phase) {
          const at=(k,d)=>polar(x,y,d,phase+tau*k/n), teeth=[];
          for(let i=0;i<n;i++)for(const [t,d] of [[0,-8],[.13,9],[.48,9],[.61,-8]]) teeth.push(at(i+t,r+d));
          path([...teeth,teeth[0]],paper,2.8);
          for(const d of [r-17,r-24,r*.34,r*.24])oval(x,y,d,d,ink);
          for(let j=0;j<6;j++)oval(...at(j*n/6,r*.57),r*.12,r*.12,accent,2.5);
          path([[x-r-32,y],[x+r+32,y]],dim);path([[x,y-r-22],[x,y+r+22]],dim);
        }
        gear(-49,8,135,24,0);gear(172,-33,90,16,.14);gear(-248,42,67.5,12,.2);
        break;
      }
      case 'building': {
        // Parallel perspective sections, with a lantern above the atrium.
        const pt=(x,y,z)=>[x*37-y*30,49+x*10+y*13-z*22];
        for(let j=0;j<3;j++){
          const x=-5+j*3.5,h=[4,7,5][j];
          const roof=[pt(x,-4,h),pt(x+3,-4,h),pt(x+3,2,h),pt(x,2,h),pt(x,-4,h)];
          path(roof,paper,3);
          for(let k=0;k<=h;k++)path([pt(x,2,k),pt(x+3,2,k),pt(x+3,-4,k)],k===h?accent:ink,2);
          for(let k=0;k<=12;k++){
            path([pt(x+k/4,2,0),pt(x+k/4,2,h)],dim);
            path([pt(x+3,2-k/2,0),pt(x+3,2-k/2,h)],dim);
          }
        }
        break;
      }
      case 'biology': {
        const strand=(t,s)=>[-382+t*764,s*113*sin(t*tau*1.6-.8)];
        for(let j=0;j<=54;j++){
          const t=j/54;
          path([strand(t,1),strand(t,-1)],j%4?dim:accent,2.5);
          for(const s of [-1,1])dot(...strand(t,s),3,paper);
        }
        for(const s of [-1,1])for(let i=-5;i<=5;i++)
          trace(t=>[strand(t,s)[0],strand(t,s)[1]+i*4],i===0?accent:ink,i===0?4:1.2);
        break;
      }
      case 'medicine': {
        for(let i=0;i<9;i++){
          const w=48-i*3,r=149-i*4;
          path([[-w,-r],[w,-r],[w,-w],[r,-w],[r,w],[w,w],[w,r],[-w,r],[-w,w],[-r,w],[-r,-w],[-w,-w],[-w,-r]],dim,1.6);
        }
        const pulse=[[-382,0],[-272,0],[-246,-31],[-214,0],[-76,0],[-53,29],[-12,-117],[22,91],[50,-22],[78,0],[189,0],[220,-39],[259,0],[382,0]];
        path(pulse,dark,10);path(pulse,accent,4);dot(-382,0);dot(382,0);
        break;
      }
      case 'mind': {
        for(const s of [-1,1])for(let k=0;k<24;k++){
          const r=1-k*.038;
          trace(t=>{
            const a=t*tau, lobe=1+.052*cos(10*a)+.032*sin(7*a);
            return [s*(120+102*r*lobe*cos(a)),151*r*lobe*sin(a)];
          },k===9?accent:ink,k===9?3:1.3);
        }
        for(let i=-3;i<=3;i++)path([[-22,i*20],[22,i*20]],dim);
        dot(-120,0,7);dot(120,0,7);
        break;
      }
      case 'economics': {
        const y=i=>105-i*10+31*sin(i*.7)+19*cos(i*1.4);
        for(let i=0;i<23;i++){
          const x=i*32-352,a=y(i),b=y(i+1),color=a>b?accent:paper;
          path([[x,a+35],[x,b-35]],color,2);
          box(x-9,Math.min(a,b),18,Math.abs(a-b)+4,color,2,a>b?accent:dark);
        }
        trace(t=>[-379+758*t,97-208*t+29*sin(5*tau*t/2)],ink,2.6);
        break;
      }
      case 'management': {
        for(let j=0;j<7;j++){
          const x=-350+j*92,y=-139+j*43,w=[175,235,115,198,277,125,151][j];
          box(x,y,w,22,j%3?ink:accent,2);
          for(let i=8;i<w-8;i+=8)path([[x+i,y+20],[x+i+7,y+2]],j%3?dim:accent,1.4);
          if(j<6)path([[x+w,y+11],[x+w+21,y+11],[x+w+21,y+32],[x+92,y+32],[x+92,y+43]],dim);
        }
        path([[72,-164],[72,164]],accent,2);dot(72,-164);
        break;
      }
      case 'law': {
        path([[-112,145],[-85,127],[-16,127],[0,-148],[16,127],[85,127],[112,145],[-112,145]],paper,3);
        for(const s of [-1,1]){
          const x=s*234;
          path([[0,-116],[x,-88],[0,-99]],accent,3);dot(x,-88);
          for(let j=-4;j<=4;j++)path([[x,-88],[x+j*26,64]],j%4?dim:paper,2);
          for(let k=1;k<=8;k++)trace(t=>[x-106*cos(Math.PI*t),64+k*6*sin(t*Math.PI)],k===8?accent:ink,2);
          path([[x-106,64],[x+106,64]],paper,3);
        }
        oval(0,-116,17,17,accent,3,0,dark);dot(0,-116);
        break;
      }
      case 'literature': {
        // A landscape built from engraved contours and a rising sun.
        const sunX=155;
        for(let i=-55;i<=55;i+=4){
          const w=Math.sqrt(56*56-i*i);
          path([[sunX-w,-88+i],[sunX+w,-88+i]],accent,2.7);
        }
        for(let i=0;i<37;i++){
          const k=i/36;
          trace(t=>{
            const x=t*820-410;
            const peak=(at,w)=>Math.exp(-(((x-at)/w)**2));
            const h=(1-k)*(149*peak(-166,112)+88*peak(282,85)+31*peak(6,65));
            const ridge=(sin(.053*x+3*k)*9+sin(.17*x-2*k)*3+sin(.31*x+k)*2)*(1-k);
            return [x,42+108*k-h+ridge-31*k*sin(x/103+k*3)];
          },i===0||i===18?paper:ink,1.45,360);
        }
        break;
      }
      case 'languages': {
        // Fountain pen nib and flowing strokes.
        for(let i=0;i<12;i++)trace(t=>[-350+440*t+54*sin(t*tau*2),92+43*cos(t*tau*2)+i*3*(1-t)-95*t],ink,1.4);
        c.translate(90,40);c.rotate(-.49);
        path([[0,0],[126,-87],[244,-71],[244,71],[126,87],[0,0]],paper,3);
        path([[0,0],[140,0]],accent,3);oval(147,0,10,10,accent,3);
        for(const s of [-1,1])for(let i=0;i<7;i++)
          path([[44+i*12,s*(14+i*7)],[138+i*5,s*(65-i*8)],[225,s*(53-i*5)]],dim);
        for(let x=256;x<315;x+=7)path([[x,-72],[x,72]],x===256?accent:ink,3);
        break;
      }
      case 'history': {
        for(const s of [-1,1]) {
          for(let i=0;i<5;i++){
            const x=s*(43+46*i);
            box(x-6,-5,12,127,ink,2);
            box(x-12,94,24,24,dim);
          }
          for(let k=0;k<2;k++){
            const w=k?326:235,h=k?-57:-149;
            for(let j=0;j<=12;j++)trace(t=>[s*w*t,h+j*4+62*Math.sin(2.1*t)-29*t**8],j===0?accent:ink,1.65);
            path([[0,h+100],[s*w*.9,h+100]],paper,3);
          }
        }
        for(let i=0;i<4;i++)path([[-310-14*i,122+i*9],[310+14*i,122+i*9]],paper,2);
        break;
      }
      case 'geography': {
        c.rotate(-.28);
        for(let i=-7;i<=7;i++){
          const a=i*Math.PI/16;
          oval(0,0,Math.max(1,Math.abs(sin(a)*150)),150,dim,1.5);
          oval(0,150*sin(a),150*cos(a),17*cos(a),ink,1.4);
        }
        oval(0,0,151,151,paper,3);ticks(0,0,161,80);
        oval(0,0,337,61,accent,2.4);dot(337,0,7);
        break;
      }
      case 'design': {
        for(let j=0;j<3;j++)for(let i=0;i<20;i++){
          const r=145-i*5,theta=i*.026+j*.35;
          const p=Array.from({length:4+j},(_,k)=>polar((j-1)*211,0,r,theta+tau*k/(3+j)));
          path(p,j===1?accent:ink,1.7);
        }
        break;
      }
      case 'music': {
        for(let i=-2;i<=2;i++)trace(t=>[754*t-377,53*sin(t*tau+.5)+i*26],dim,2);
        for(let i=-67;i<=67;i++){
          const x=i*5.7,h=6+102*Math.exp(-((i/48)**2))*Math.abs(cos(i*.164))*Math.abs(sin(i*.57));
          const y=53*sin((x/754+.5)*tau+.5);
          path([[x,y-h],[x,y+h]],Math.abs(i)<16?accent:ink,3);
        }
        break;
      }
      case 'orbits':
        for(let i=0;i<39;i++)oval(0,0,311,55+(seed%49),i===20?accent:ink,1.4,(i-19)*.023);
        break;
      case 'folds':
        for(let i=0;i<=38;i++) {
          const x=i*3.1,d=i*4.8;
          path([[-381+x,-123+d],[0,-66+d-x],[381-x,-123+d],[0,39+d*.4],[-381+x,-123+d]],i===19?accent:ink,1.4);
        }
        break;
      case 'rose':
        trace(t=>[246*cos(t*tau*19)+99*cos(t*tau*(seed%7+2)),105*sin(t*tau*19)+52*sin(t*tau*(seed%7+2))],paper,1.7,2400);
        oval(0,0,149,53,accent,2);
        break;
      default:
        for(let i=0;i<42;i++)trace(t=>[790*t-395,67*sin(t*tau*(1.1+seed%4/6)+.065*i)+i*4-82],i===20?accent:ink,1.5);
    }
    c.restore();
  }
  function art(c,subject){
    c.save();c.beginPath();c.rect(65,245,873,375);c.clip();
    const fine='#ecf4da42';
    for(let x=75;x<940;x+=40)line(c,fine,.8,[[x,255],[x,613]]);
    for(let y=255;y<=615;y+=40)line(c,fine,.8,[[75,y],[930,y]]);
    const {id}=subject;
    const plate=plates.get(id);
    if(plate?.naturalWidth){
      c.globalCompositeOperation='screen';
      c.imageSmoothingQuality='high';
      const scale=Math.min(860/plate.naturalWidth,360/plate.naturalHeight);
      const w=plate.naturalWidth*scale,h=plate.naturalHeight*scale;
      c.drawImage(plate,501-w/2,433-h/2,w,h);
    }else if(id==='calculus'){
      // A surface of revolution with highlighted meridian and cross section.
      const surface=(x,y)=>[540+x*266-y*151,445+64*x+74*y-164*Math.exp(-3.8*(x*x+y*y))];
      for(let i=-24;i<=24;i++){
        const t=i/24;
        line(c,'#e6f4d9b5',1.35,curve(88,u=>surface(t,u*2-1)));
        line(c,'#e6f4d9b5',1.35,curve(88,u=>surface(u*2-1,t)));
      }
      line(c,accent,3.8,curve(88,u=>surface(u*2-1,0)));
      line(c,accent,2.4,curve(88,u=>surface(0,u*2-1)));
      line(c,paper,1.6,[[540,274],[540,247]]);
      c.fillStyle=accent;c.fillRect(534,275,12,12);
    }else if(id==='algebra'){
      const point=(x,y,z)=>[446+209*x-130*y,429+49*x+73*y-157*z];
      for(let k=0;k<=10;k++){
        const d=k/10;
        for(const f of [(a,b)=>point(a*1.5,b*1.5,1),(a,b)=>point(a*1.5,1.5,b),(a,b)=>point(1.5,a*1.5,b)])
          for(const p of [v=>f(d,v),v=>f(v,d)])line(c,'#ddebffb5',1.7,[p(0),p(1)]);
      }
      for(const [a,b] of [[1.5,0],[0,1.5],[1.5,1.5]]){
        const q=point(a,b,1);
        line(c,accent,4,[point(0,0,1),q]);c.fillStyle=accent;c.fillRect(q[0]-6,q[1]-6,12,12);
      }
    }else if(id==='physics'){
      for(let k=-12;k<=12;k++){
        line(c,k===0?accent:'#fdf1d8bc',2,curve(100,t=>[330+408*t,444+k*26*Math.sin(Math.PI*t)]));
        if(k)for(const x of [-1,1])line(c,'#fdf1d8a3',1.5,curve(50,t=>[534+x*(204+t*280),444+k*t*37]));
      }
      for(const x of [330,738]){
        c.fillStyle=accent;c.beginPath();c.arc(x,444,22,0,Math.PI*2);c.fill();
        line(c,subject.dark,4,[[x-10,444],[x+10,444]]);
        if(x===330)line(c,subject.dark,4,[[x,434],[x,454]]);
      }
    }else if(id==='statistics'){
      for(let i=0;i<=16;i++)line(c,i===8?accent:'#fffaddbb',2,curve(160,t=>[100+800*t,592-320*Math.exp(-((t-.3-i*.025)**2)*40)]));
    }else illustration(c,subject);
    c.restore();
  }
  // A print-size overview keeps the type legible even for a many-page map.
  // The full tree is available through the embedded magnifier on the jacket.
  function backMap(c,tree,subject,courseName){
    const {dark}=subject;
    const clip=(label,n)=>{
      const chars=Array.from(label);
      return chars.length>n?chars.slice(0,n-1).join('')+'…':label;
    };
    const rows=tree.children;
    const source=rows.length===1?rows[0].children:rows;
    const visible=source.slice(0,5);
    const total=source.length;
    type(c,'MIND  MAP    /    思维导图',77,146,24,accent);
    type(c,clip(courseName,29),74,208,45,paper,830,700);
    c.fillStyle=paper;c.fillRect(70,240,840,368);
    c.save();c.translate(70,240);
    for(let y=12;y<368;y+=18)for(let x=12;x<840;x+=18){
      c.fillStyle='#43391624';c.fillRect(x,y,1.5,1.5);
    }
    const mid=184,step=Math.min(122,321/Math.max(1,visible.length));
    const trunk=rows.length===1?rows[0].title:tree.title===courseName?'课程资料':tree.title;
    const split=Array.from(clip(trunk,12));
    const rootLines=[split.slice(0,6),split.slice(6)].filter(x=>x.length);
    visible.forEach((node,i)=>{
      const y=mid+(i-(visible.length-1)/2)*step;
      c.beginPath();c.moveTo(210,mid);c.bezierCurveTo(264,mid,234,y,300,y);
      c.strokeStyle=dark;c.lineWidth=2.5;c.stroke();
      c.fillStyle='#dc8428';c.fillRect(295,y-5,10,10);
      const child=node.children?.[0];
      type(c,clip(node.title,24),323,y+(child?-4:9),25,dark,491,700);
      if(child)type(c,clip(child.title,29),324,y+20,19,'#495b53',484,500);
    });
    c.fillStyle=dark;c.fillRect(26,mid-57,184,114);
    c.fillStyle=accent;c.fillRect(26,mid-57,6,114);
    c.textAlign='center';
    rootLines.forEach((chars,i)=>type(c,chars.join(''),119,mid+9+(i-(rootLines.length-1)/2)*30,25,paper,154,700));
    c.restore();
    type(c,number(visible.length)+'  /  '+number(total)+'     '+(total>5?'节选':'概览')+'     ·     单击书面翻回',74,671,22,paper,510);
  }
  function draw(c,course,index,data,back=false){
    const subject=identify(course.name),{en,dark,light}=subject;
    const vol=number(index+1);
    pending.delete(c.canvas);
    const plate=!back&&prepare(course.name);
    if(plate&&!plate.complete){
      pending.set(c.canvas,plate);
      plate.addEventListener('load',()=>{
        if(pending.get(c.canvas)===plate)draw(c,course,index,data);
      },{once:true});
    }
    c.save();c.scale(c.canvas.width/1000,c.canvas.height/740);
    const g=c.createLinearGradient(0,740,800,0);
    g.addColorStop(0,dark);g.addColorStop(1,light);
    c.fillStyle=g;c.fillRect(0,0,1000,740);
    c.fillStyle='#fff7d905';
    for(let i=0;i<1000;i+=6)c.fillRect(i,0,1,740);
    c.fillStyle='#10181608';
    for(let i=0;i<740;i+=6)c.fillRect(0,i,1000,1);
    c.strokeStyle='#ffefd790';c.lineWidth=1.5;c.strokeRect(25,24,950,692);
    const seam=back?956:44;
    c.fillStyle='#19181238';c.fillRect(seam-7,0,8,740);
    c.fillStyle='#fff7d93b';c.fillRect(seam+1,0,3,740);
    type(c,'SA    /    COURSE  ARCHIVE',77,73,20);
    type(c,!back&&data.map?'翻面查看导图   ↻':'STUDY  ASSISTANT',614,73,18, !back&&data.map?accent:paper);
    c.fillStyle=accent;c.fillRect(843,0,92,91);
    type(c,vol,860,65,43,dark,60,800);
    line(c,'#ffefd7ae',1.6,[[76,91],[935,91]]);
    if(back && data.map?.children?.length){backMap(c,data.map,subject,course.name);c.restore();return;}
    const name=Array.from(course.name);
    type(c,name.length>18?name.slice(0,17).join('')+'…':course.name,72,171,80,paper,850,800);
    type(c,back?'CONTENTS    /    课程目录':en,78,218,24,accent);
    if(back){
      data.contents.forEach(([kind,title],i)=>{
        const y=308+i*67;
        type(c,number(i+1)+'    /    '+kind,81,y,21,accent);
        type(c,[...title].length>23?[...title].slice(0,22).join('')+'…':title,263,y,27,paper,654);
        line(c,'#ffffde58',1,[[78,y+22],[924,y+22]]);
      });
      if(!data.contents.length)type(c,'导入课件或新建笔记后，这里会显示课程目录。',80,329,29);
    }else{
      art(c,subject);
    }
    c.fillStyle=paper;c.fillRect(65,630,875,68);
    ['课件','笔记','例题','知识点'].forEach((label,i)=>{
      const x=99+i*213;
      type(c,label,x,673,22,dark);type(c,number(data.counts[i]),x+91,675,32,dark,72);
      if(i<3)line(c,'#21352952',1.5,[[x+185,647],[x+185,680]]);
    });
    c.restore();
  }
  function slot(index,offset,count){
    return ((index+offset)%count+count)%count;
  }
  return {draw,prepare,entries,slot,presets,modeFor,identify,ink:name=>identify(name).dark};
})();
