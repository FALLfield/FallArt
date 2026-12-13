'use strict';
(() => {
  const {W,H,D,TAU,layer,paste,path,oval,glow,line,random,sat,mix,smooth,build}=Atelier;
  const {sin,cos,abs,min,max,sqrt,pow,PI}=Math;
  const stage=document.getElementById('stage'), c=stage.getContext('2d',{alpha:false});
  c.setTransform(D,0,0,D,0,0);
  const period=12;
  // seconds, blossom x/y, width/height multipliers, roll, root x, lift,
  // lateral stem bow, opening of the whorl, leaf drop, tension
  const beats=[
    [0,    422,569,1,1,  -.08,450,0,  37, .00, .01,0],
    [.25,  444,576,1,1,   .02,451,0,  41,-.01,-.04,.03],
    [.60,  517,652,.88,1, .25,451,0, -79,-.10,-.39,.25],
    [.87,  529,658,.90,.96,.28,452,0,-102,-.08,-.42,.29],
    [1.53, 398,513,1,1.01,-.17,433,24,66,.03,.31,.28],
    [1.91, 374,482,.99,1.03,-.23,418,83,65,.05,.15,.41],
    [2.13, 389,503,1.01,.97,-.15,423,64,45,.03,-.09,.29],
    [2.42, 474,648,1.08,.80,.19,457,0,-102,.04,-.54,.12],
    [2.78, 488,566,.96,1.03,.12,452,0,-78,-.01,.26,.08],
    [3.25, 424,594,1.01,.96,-.08,450,0,33,.04,-.04,.02],
    [3.88, 357,646,.90,.94,-.28,446,0,147,-.08,-.30,.31],
    [4.16, 350,653,.89,.92,-.27,442,0,158,-.09,-.34,.43],
    [4.66, 453,515,.93,1.06,.06,473,53,-50,-.04,.45,.50],
    [5.32, 500,411,.98,1.01,.12,514,179,-82,.03,.26,.72],
    [5.88, 534,326,1,.98,.22,549,296,-84,.04,.11,.98],
    [6.14, 532,320,1,.97,.22,558,303,-70,.05,-.02,1],
    [6.53, 501,392,1.03,.94,.07,521,232,-34,.07,-.24,.77],
    [7.12, 392,440,.95,1.04,-.24,397,167,109,-.02,.08,.56],
    [7.49, 341,421,.93,1.06,-.33,366,196,114,-.03,.34,.73],
    [8.08, 372,343,.99,1,-.18,346,275,47,.06,.14,.91],
    [8.44, 392,320,1.02,.95,-.09,358,307,-4,.08,-.13,.98],
    [8.88, 401,359,1.03,.97,.01,410,263,-57,.03,.01,.82],
    [9.27, 452,343,.97,1.02,.18,457,283,-61,-.01,.22,.92],
    [9.68, 494,390,.94,1.05,.25,464,226,-64,-.04,-.12,.78],
    [10.09,529,342,.98,1.01,.21,522,264,-96,.02,.36,.97],
    [10.35,511,313,1.01,.96,.14,526,313,-72,.07,.03,1],
    [10.49,485,345,1,1,.05,497,256,-51,.05,-.26,1],
    [10.68,398,649,.93,1.08,-.19,451,12,150,-.06,-.76,.42],
    [10.80,372,792,1.045,.64,-.32,439,0,241,.045,-.22,.13],
    [10.91,364,751,1.02,.74,-.35,443,0,210,.055,.49,.07],
    [11.14,402,520,.92,1.063,-.08,456,8,29,-.04,.37,.16],
    [11.31,454,503,.96,1.04,.09,457,0,-42,-.03,.14,.09],
    [11.56,459,611,1.04,.94,.12,450,0,-52,.035,-.21,.03],
    [11.83,417,573,.99,1,-.1,449,0,38,.0,.06,0],
    [12,   422,569,1,1,  -.08,450,0,  37, .00, .01,0]
  ];
  const N=beats.length-1;
  const slopes=beats.map((row,i)=>row.map((value,k)=>{
    const before=beats[(i-1+N)%N],after=beats[(i+1)%N];
    const a=(value-before[k])/((row[0]-before[0]+period)%period);
    const b=(after[k]-value)/((after[0]-row[0]+period)%period);
    return a*b<=0?0:2*a*b/(a+b);
  }));
  // Periodic, monotone cubic interpolation also works for delayed joints at t=0.
  function pose(sec) {
    const t=(sec%period+period)%period;
    let k=0;
    while(k<N-1 && beats[k+1][0]<t)k++;
    const a=beats[k],b=beats[k+1],d=b[0]-a[0],f=(t-a[0])/d;
    const A=f*f*(3-2*f), B=d*f*(1-f);
    const value=i=>mix(a[i],b[i],A)+B*((1-f)*slopes[k][i]-f*slopes[k+1][i]);
    const strain=value(11);
    return {x:value(1)+strain*2.8*sin(TAU*3*t), y:value(2)+strain*1.7*sin(TAU*4*t),wide:value(3),
      tall:value(4),roll:value(5),rx:value(6),lift:value(7),bow:value(8),open:value(9),drop:value(10),strain};
  }

  // Sugar fan. Surface coordinates run from the root collar (0) to the soil (1).
  // All the films, split ends and beads sample the same moving attachment curve.
  function sugar(g,p,t) {
    const stretch=p.lift, top=1087-stretch, tight=sat(stretch/310);
    const wet=smooth(0,34,stretch), cx=448;
    glow(g,456,1095,148,23,'#160805cf');
    const bed=line(g,0,1073,0,1104,[0,'#d47357'],[.31,'#ffca9d'],[.58,'#f19a79'],[1,'#973728']);
    path(g,'M327 1091 Q334 1081 374 1085 C406 1090 413 1072 450 1073 C482 1074 508 1091 539 1083 Q559 1081 572 1092 C556 1107 527 1089 503 1099 S451 1094 424 1101 Q398 1101 388 1096 T327 1091',bed);
    for(let i=0;i<13;i++) {
      const x=337+i*18.7+6*cos(i*5.4), y=1088+sin(i*14.18)*7;
      const w=12+9*cos(i*1.8),r=3.4+cos(i*5.21)*2;
      oval(g,x+4,y+3,w+2,r+1,'#341109ac');
      oval(g,x,y,w,r,line(g,x,y-r,x,y+r,[0,'#ffdeb0'],[.28,'#ffb48c'],[.65,'#ec7c69'],[1,'#89382d']));
      oval(g,x-5,y-r*.55,w*.41,.9,'#fff0c5bc');
    }
    function soilEdge(){
      const grit=random(669);
      for(let i=0;i<53;i++) {
        const x=325+grit()*250,y=1093+grit()*13, r=.45+grit()**2*5;
        oval(g,x,y,r,.65*r,i%3?'#522d20':'#81462e',grit()-.5);
        oval(g,x-r*.3,y-r*.26,r*.59,r*.17,'#e89f677a');
      }
    }
    if(stretch<.5){soilEdge();return;}
    g.save(); g.globalAlpha=wet;
    const sag=sin(t*PI*2)*9*(1-tight*.67);
    function coord(u,v) {
      const ax=mix(p.rx,cx,u)+sin(u*PI)*(sag+4*sin(u*TAU+t*PI*2))*(1-tight*.53);
      const waist=mix(51,24,tight);
      const span=waist+(34-waist)*(1-u)**5+(104-waist)*u**5;
      // Curved contact patches follow the root collar and settle into the soil.
      const collar=(13*v*v-2)*(1-u)**5;
      const puddle=(7*(1-v*v)+3.1*sin(10*v)+1.4*sin(17*v))*u**8;
      return [ax+v*span,top+u*(stretch+1)+collar+puddle];
    }
    function traces(fn,count=40) {
      const pts=[];
      for(let i=0;i<=count;i++)pts.push(fn(i/count));
      return pts;
    }
    function loop(pts) {
      const f=new Path2D();
      pts.forEach(([x,y],i)=>i?f.lineTo(x,y):f.moveTo(x,y));
      return f;
    }
    function thread(fn,r,col,branch=false) {
      const points=traces(fn,32);
      const edge=(sign)=>points.map(([x,y],i)=>{
        const u=i/32;
        const base=branch?smooth(0,.16,u):1;
        return [x+sign*r*base*(.96+.31*sin(PI*u*3)+1.3*(1-u)**9+2.15*u**11),y];
      });
      const outline=loop(edge(-1).concat(edge(1).reverse()));
      outline.closePath(); path(g,outline,col);
      const [tx,ty]=points[32];
      oval(g,tx,ty,r*3.11,r*1.72,col);
      if(!branch)oval(g,points[0][0],points[0][1],r*2.26,r*1.6,col);
      path(g,loop(edge(-.53)),'#fff6cecf',max(.58,r*.56));
    }
    // Loose spun threads, rooted in pairs. A bifurcation has a shared junction.
    for(let i=0;i<16;i++){
      const sign=i%2===0?1:-1;
      const v=sign*(.29+.69*abs(sin(i*5.48)));
      const x0=p.rx+v*(23+7*cos(4*i)), x1=cx+sign*(43+73*abs(cos(2.28*i)));
      const y0=top+7+6*abs(v),y1=1086+sin(i*3.24)*6;
      const bow=(9+sin(i*4.11)*29)*(1-tight*.77);
      const strand=u=>[mix(x0,x1,u)+sin(u*PI)*(bow+6*sin(4*u+t*PI+2*i)*(1-tight*.74)),mix(y0,y1,u)];
      const r=(.51+1.71*abs(sin(i*1.16)))*(1.42-.71*tight);
      thread(strand,r,i%3?'#f49a78da':'#ce6252e5');
      const split=.57+.15*sin(i*2);
      if(i%3!==0) {
        const tip=split>.6?1:0;
        thread(u=>{
          const pos=strand(mix(split,tip,u));
          return [pos[0]+sign*u*u*(tip===0?-10:(i%2?12:-14)),pos[1]];
        },r*.5,'#ffc994cf',true);
      }
      if(i%4===2) {
        const [x,y]=strand(.53+.23*sin(i+PI*t));
        oval(g,x,y,2,4,'#f49577'); oval(g,x-.6,y-1,.76,1.84,'#fff4d5');
      }
    }
    const film=loop(traces(u=>coord(u,-1)).concat(
      traces(f=>coord(1,2*f-1)),traces(u=>coord(1-u,1)),traces(f=>coord(0,1-2*f))));
    film.closePath();
    const pores=[[-.68,.47,.156,.39],[-.24,.54,.196,.36],[.29,.402,.215,.321],[.739,.53,.135,.406],[.19,.855,.19,.098]];
    const holes=[];
    for(let i=0;i<pores.length;i++) {
      const [x,y,rx,ry]=pores[i];
      const hole=loop(traces(u=>{
        const a=TAU*u;
        return coord(y+sin(a)*ry,x+cos(a)*rx*(.92+.19*sin(a))*(.55+.45*tight)+.041*sin(t*PI+i)*cos(2*a));
      },56));
      hole.closePath(); holes.push(hole); film.addPath(hole);
    }
    g.fillStyle=line(g,p.rx,top,cx,1094,[0,'#d05a48'],[.076,'#ffbc8cef'],[.3,'#ff9e72ad'],[.58,'#ffd39c9c'],[.89,'#ff997ad6'],[1,'#db6c57']);
    g.fill(film,'evenodd');
    for(const hole of holes) {
      path(g,hole,'#e571597e',3.3-1.7*tight);
      g.save(); g.translate(-.78,0); path(g,hole,'#ffefbded',1.27);g.restore();
    }
    for(const [v,r] of [[-1,3.3],[-.48,2.1],[.02,3.05],[.58,1.46],[1,2.18]]){
      thread(u=>coord(u,v+.037*sin(PI*u*2)),r*(1.63-.86*tight),'#f4876cc9');
    }
    // Pendant membrane and fine offshoots at the root neck.
    const neck=new Path2D();
    neck.moveTo(p.rx-10,top-20);
    neck.bezierCurveTo(p.rx-19,top+7,p.rx-40,top-6,...coord(.12,-1));
    neck.quadraticCurveTo(...coord(.026,-.41),...coord(.18,-.29));
    neck.quadraticCurveTo(...coord(.034,.15),...coord(.15,.7));
    neck.quadraticCurveTo(...coord(.058,.68),...coord(.11,1));
    neck.quadraticCurveTo(p.rx+22,top-3,p.rx+6,top-19); neck.closePath();
    path(g,neck,line(g,p.rx-33,top,p.rx+39,top+6,[0,'#ffb783'],[.3,'#ffe0ac'],[.6,'#ef926c'],[.86,'#c95f48'],[1,'#ffc990']));
    for(let i=-2;i<3;i++){
      const root=loop(traces(u=>[p.rx+u*i*15+3*sin(u*6+i),top-18+u*(32+7*cos(i*4))],16));
      path(g,root,'#8d4829b2',3.3); path(g,root,'#ffbf72',1.45);
    }
    g.restore();
    soilEdge();
  }

  const decor=build(), plant=Botany.grow();
  const actor=layer(), shadow=layer(W,1460,.20), blur=layer(W,1460,.20);
  const leafOrder=[
    // stem position, side, length, inclination, blade breadth, behind stem
    [.19,-1,149,-.53,.72,1],
    [.12, 1,112,-.26,.80,0],
    [.39,-1,189,-.59,.92,1],
    [.285,1,193,-.60,1.06,0],
    [.48, 1,139,-.17,.91,1],
    [.53,-1,124,.37,.79,0],
    [.49,-1,194,-.22,1.06,0],
    [.65,1,180,-.41,.96,0],
    [.725,-1,149,-.79,.82,1],
    [.27,-1,126,.18,.7,0],
    [.61,1,199,-.84,.8,1],
    [.57,1,121,.25,.7,0]
  ];
  function shoot(g,p,t) {
    const a=[p.rx,1088-p.lift],b=[p.rx+p.bow*.38,a[1]-97+p.drop*12];
    const e=[p.x-99*sin(p.roll),p.y+99*cos(p.roll)];
    const d=[mix(p.rx,e[0],.66)+p.bow,e[1]+95];
    function point(u) {
      const v=1-u;
      return a.map((x,i)=>x*v**3+3*b[i]*v*v*u+3*d[i]*v*u*u+e[i]*u**3);
    }
    const stem=new Path2D(); stem.moveTo(...a); stem.bezierCurveTo(...b,...d,...e);
    g.lineCap='round';
    const lagged=pose(t-.088), older=pose(t-.154);
    const inertia=(lagged.y-p.y)*.0024+(older.y-p.y)*.00117;
    const swing=(lagged.x-p.x)*.0021;
    function leaves(back) {
      for(let i=0;i<leafOrder.length;i++) {
        const [s,side,len,angle,breadth,z]=leafOrder[i]; if(z!==back)continue;
        const [x,y]=point(s);
        const phase=i*2.4;
        const drag=mix(lagged.drop,older.drop,.5+.49*sin(phase));
        const dist=.83+.17*sin(phase+2);
        const tip=angle+drag*dist+inertia*(.88+.12*cos(phase))+swing*side
          +sin(phase+TAU*t/3)*.056+sin(phase+TAU*t*2)*.084*p.strain;
        const shove=.56*(p.bow/245)*side;
        const rotation=tip-shove;
        const w=len*(1+.073*sin(phase+t*TAU/4))+side*p.bow*.055;
        const yscale=(.76+sin(t*TAU/6+phase)*.11+.12*cos(drag*2+phase))*breadth;
        g.save(); g.translate(x,y); g.scale(side,1);
        const end=[18+9*cos(phase),-12+drag*16+6*sin(phase)];
        const twig=new Path2D(); twig.moveTo(-1,2); twig.quadraticCurveTo(10,-17,...end);
        path(g,twig,'#203016',5.8);
        g.save(); g.translate(0,-1.55); path(g,twig,z?'#617135':'#92994e',1.6); g.restore();
        g.translate(...end); g.rotate(rotation); g.scale(w/220,yscale);
        paste(g,plant.leaves[i],-7,-85);
        g.restore();
      }
    }
    leaves(1);
    const underground=line(g,0,a[1]+2,0,a[1]-115,[0,'#a86c31'],[.14,'#7a702f'],[.43,'#304924'],[1,'#293814']);
    path(g,stem,'#20250e',15);
    g.save();g.translate(-1,0);path(g,stem,underground,12);
    g.translate(-3,0);path(g,stem,'#8d9d44',3);
    g.translate(-1,0);path(g,stem,'#ffda733b',1.2);
    g.restore();
    for(let i=0;i<8;i++) {
      const [x,y]=point(.084+i*.107);
      oval(g,x,y,8.3,6.1,'#2b3918',sin(i)*.45);
      oval(g,x-3,y-1,3.2,4.9,'#687832',-.1);
    }
    leaves(0);
    g.save(); g.globalCompositeOperation='source-atop';
    glow(g,p.x+69,p.y+196*p.tall,343,204,'#1e120ede',.13,'#151a0c60');
    glow(g,352,1050,188,104,'#ffa65f28'); g.restore();
    plant.crown(g,t,p,pose);
  }

  // Cast the soft silhouette down and right on the more distant wall.
  function cast(p) {
    shadow.clearRect(0,0,W,1460);
    const x=178+p.lift*.20;
    shadow.globalCompositeOperation='source-over';
    paste(shadow,actor,x,95,950,1632);
    shadow.globalCompositeOperation='source-in';
    shadow.fillStyle=line(shadow,0,310,0,1390,[0,'#68403245'],[.62,'#522e1c52'],[1,'#33291613']);
    shadow.fillRect(0,0,W,1460);
    blur.clearRect(0,0,W,1460);
    if('filter' in blur){
      blur.filter='blur(7px)'; paste(blur,shadow); blur.filter='none';
    } else {
      blur.globalAlpha=.047;
      for(let i=0;i<28;i++)paste(blur,shadow,38*sin(i*2.4)*sqrt(i/28),38*cos(i*2.4)*sqrt(i/28));
      blur.globalAlpha=1;
    }
    paste(c,blur);
  }
  function render(t) {
    const p=pose(t);
    actor.clearRect(0,0,W,H);
    shoot(actor,p,t);
    paste(c,decor.base);
    cast(p);
    paste(c,decor.pot.back,150,1020);
    const sx=mix(p.rx,461,.52);
    glow(c,sx+22,1097,148+42*(1-p.strain),33,'rgba(52,21,8,'+(.41-p.strain*.25)+')',.02);
    sugar(c,p,t);
    paste(c,decor.pot.front,150,1020);
    glow(c,511+p.bow*.24,1129,191,78,'rgba(47,15,4,'+(.19*(1-p.strain)+.035)+')',.15);
    paste(c,actor);
    paste(c,decor.grain);
    c.fillStyle=decor.vignette;c.fillRect(0,0,W,H);
  }

  // Oscillators supply weight and spring. Air is band-limited synthetic noise.
  const cues=[
    [.08,'air',.72,410,1180,.054],[.56,'pull',.85,162,292,.023],
    [1.39,'air',.69,1010,520,.04],[1.75,'pull',.29,307,525,.018],
    [2.30,'air',.21,850,290,.07],[2.41,'land',.35,187,68,.105],
    [2.69,'pull',.24,143,245,.03],[3.22,'air',1,330,1130,.059],
    [4.04,'pull',2.02,123,369,.028],[4.26,'air',1.55,600,1540,.055],
    [5.38,'pull',.79,309,535,.015],[5.95,'pull',.51,460,184,.024],
    [6.24,'air',.96,920,373,.051],[7.15,'pull',1.43,167,411,.027],
    [7.46,'air',1.22,380,1207,.05],[8.31,'pull',.48,524,337,.018],
    [8.74,'air',.72,991,501,.032],[9.05,'pull',.57,243,393,.02],
    [9.63,'pull',.82,186,591,.031],[9.74,'air',.68,430,1550,.045],
    [10.36,'pull',.37,604,108,.036],[10.51,'air',.35,1580,293,.105],
    [10.76,'land',.55,222,56,.174],[10.90,'pull',.27,118,316,.037],
    [11.28,'air',.51,820,322,.039],[11.53,'land',.26,133,74,.053]
  ];
  let audio,master,airBuffer,sound=false,sent=-1;
  function toggle() {
    const Engine=window.AudioContext||window.webkitAudioContext;
    if(!Engine)return;
    if(!audio) {
      audio=new Engine();
      master=audio.createGain(); master.gain.value=0; master.connect(audio.destination);
      airBuffer=audio.createBuffer(1,Math.ceil(2.4*audio.sampleRate),audio.sampleRate);
      const data=airBuffer.getChannelData(0),rand=random(805);
      for(let i=0;i<data.length;i++)data[i]=rand()*2-1;
    }
    sound=!sound;
    if(sound)audio.resume();
    const now=audio.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(sound?.72:0,now,.023);
    stage.setAttribute('aria-pressed',String(sound));
  }
  stage.addEventListener('click',toggle);
  stage.addEventListener('keydown',evt=>{
    if((evt.key==='Enter'||evt.key===' ')&&!evt.repeat){evt.preventDefault();toggle();}
  });
  function voice(type,dur,lo,hi,volume,time) {
    const end=time+dur,amp=audio.createGain();
    amp.gain.setValueAtTime(0,time);
    amp.gain.linearRampToValueAtTime(volume,time+(type==='land'?.014:dur*.36));
    amp.gain.exponentialRampToValueAtTime(.00005,end);
    amp.connect(master);
    if(type==='air'){
      const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
      source.buffer=airBuffer; filter.type='bandpass'; filter.Q.value=.93;
      filter.frequency.setValueAtTime(lo,time); filter.frequency.exponentialRampToValueAtTime(hi,end);
      source.connect(filter); filter.connect(amp); source.start(time); source.stop(end);
    } else {
      const osc=audio.createOscillator();
      osc.type='sine'; osc.frequency.setValueAtTime(lo,time);
      if(type==='land'){
        osc.frequency.exponentialRampToValueAtTime(hi,time+dur*.29);
        osc.frequency.exponentialRampToValueAtTime(hi*1.78,end);
        voice('air',.098,1250,207,volume*.59,time);
      } else {
        const wobble=audio.createOscillator(),depth=audio.createGain();
        wobble.frequency.value=7.6; depth.gain.value=lo*.026;
        wobble.connect(depth);depth.connect(osc.frequency);wobble.start(time);wobble.stop(end);
        osc.frequency.exponentialRampToValueAtTime(hi,end);
      }
      osc.connect(amp); osc.start(time);osc.stop(end);
    }
  }
  function score(seconds) {
    const horizon=seconds+.07;
    if(audio&&sound&&audio.state==='running'&&!document.hidden){
      const n=Math.floor(seconds/period);
      for(let lap=n;lap<=n+1;lap++)for(const [position,...cue] of cues) {
        const when=lap*period+position;
        if(when>sent&&when>=seconds-.045&&when<=horizon)
          voice(...cue,audio.currentTime+max(0,when-seconds));
      }
    }
    sent=horizon;
  }

  // The supplied clock advances through intermediate callbacks when seeking.
  // The pose is analytic, so only the requested still needs a full paint.
  const request=(new URLSearchParams(location.search).get('t')||'').trim();
  const time=parseFloat(request);
  const reduced=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target=request!==''?(Number.isFinite(time)&&time>=0?time:null):
    reduced?Number(document.documentElement.dataset.reducedMotionT):null;
  render(0);
  const epoch=performance.now();
  function frame(ts) {
    const seconds=Math.max(0,(ts-epoch)*.001);
    if(target===null||seconds+.000001>=target) {
      render(seconds%period);
      if(target===null)score(seconds);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
