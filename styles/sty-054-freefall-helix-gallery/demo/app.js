'use strict';

(() => {
  const {group,part,skin,TAU}=Model;
  const canvas=document.getElementById('world'), renderer=GalleryGL.create(canvas);
  const root=group(null),figure=Figure.build(root),prints=Prints.editions.map((_,i)=>Prints.create(i));
  const paper=skin('#f4f3ed',.8,.05), edges=skin('#666568',.77,.04);
  const mod=(n,d)=>((n%d)+d)%d;
  function ease(a,b,x) { const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v); }
  const cards=[];
  function hang(layer,edition,seed,azimuth,width,side=1) {
    const rig=group(root);rig.dynamic=true;
    const ratio=prints[edition].height/prints[edition].width;
    part(rig,'box',edges,[0,0,-.018],[width,width*ratio,.019]);
    const front=part(rig,'card',paper,[0,0,0],[width,width*ratio,1]);
    front.print=prints[edition];
    const color=skin(Prints.editions[edition][0]);
    cards.push({layer,edition,seed,azimuth,width,side,rig,color,ratio});
  }
  for(let i=0;i<9;i++)hang(0,(i*3+5)%10,mod(.08+i/9,1),i*2.399,.82+.36*(i%4)/3);
  for(let i=0;i<6;i++)hang(1,(i*7+3)%10,mod(.07+i/6,1),i*2.72+.55,1.01+.37*(i%3)/2);
  hang(2,0,.552,-.24,1.69,-1);
  hang(2,2,.246,-1.97,1.86,1);
  hang(2,1,.790,1.06,1.77,1);
  const reflected={
    center:new Float32Array(18),ink:new Float32Array(18),right:new Float32Array(18),
    up:new Float32Array(18),tile:new Float32Array(12)
  };
  function spiral(t) {
    const phase=t/12;
    for(let i=0;i<cards.length;i++) {
      const c=cards[i],u=mod(phase+c.seed,1), a=TAU*u+c.azimuth+.18*Math.sin(phase*TAU);
      let x,y,z,yaw,tilt;
      if(c.layer===2) {
        // The closest three travel on outer arcs, grazing the edge of the lens.
        const theta=c.side*(1.68+.83*Math.sin(TAU*phase+c.azimuth));
        x=2.43*Math.sin(theta);z=-.15+2.48*Math.cos(theta);
        y=(u-.5)*10.0;
        yaw=-c.side*.32+.36*Math.cos(a);tilt=.115*Math.sin(a+.4)-c.side*.027;
      } else {
        const far=c.layer===0;
        x=(far?3.59:2.85)*Math.sin(a);
        y=(u-.5)*(far?12.45:10.56)+.24*Math.sin(a);
        z=(far?-5.15:-2.25)+(far?1.14:1.54)*Math.cos(a);
        yaw=-.72*Math.sin(a)+.53*Math.sin(TAU*phase+c.azimuth);
        tilt=.126*Math.sin(a+1.5);
      }
      c.rig.p=[x,y,z];c.rig.r=[.075*Math.sin(a+.57),yaw,tilt];
      const scale=.008+.992*ease(.005,.057,u)*(1-ease(.971,.995,u));
      c.rig.s=[scale,scale,scale];
    }
  }
  function reflections() {
    // A ray hit in the card's physical plane maps back to its printed plate.
    for(let k=0;k<6;k++) {
      const c=cards[cards.length-1-k],m=c.rig.world,scale=c.rig.s[0];
      reflected.center.set(c.rig.p,k*3);
      for(let j=0;j<3;j++) {
        reflected.ink[k*3+j]=c.color[j]*scale;
        reflected.right[k*3+j]=m[j]/(scale*scale*c.width);
        reflected.up[k*3+j]=m[4+j]/(scale*scale*c.width*c.ratio);
      }
      reflected.tile.set([c.edition%5,1-Math.floor(c.edition/5)],k*2);
    }
  }
  renderer.prepare(root,prints);
  const chamber=canvas.parentNode, grid=document.createElement('canvas');
  grid.setAttribute('aria-hidden','true');grid.className='space-grid';chamber.prepend(grid);
  const gridCtx=grid.getContext('2d');
  function room(t) {
    const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
    if(grid.width!==w||grid.height!==h){grid.width=w;grid.height=h;}
    if(!w||!h)return;
    const g=gridCtx;g.setTransform(w,0,0,w,0,0);g.clearRect(0,0,1,h/w);
    const H=h/w, drift=t*TAU/12;
    g.lineWidth=.001;g.strokeStyle='#ededef';
    for(let i=-2;i<=2;i++){
      const x=.5+i*.284+.015*Math.sin(drift);
      g.beginPath();g.moveTo(x-.012,0);g.quadraticCurveTo(x+.008,H*.53,x,H);g.stroke();
    }
    const off=mod(t/12,1)*.328;
    for(let j=-1;j<7;j++){
      const y=j*.328-off,curve=(y-H*.50)*.115;
      g.beginPath();g.moveTo(-.02,y-curve);g.quadraticCurveTo(.5,y+curve,1.02,y-curve);g.stroke();
    }
  }
  const key=document.getElementById('orbit-key'), diagram=key.getContext('2d');
  function orbitKey(t) {
    const g=diagram,w=key.width,h=key.height,phase=t*TAU/12;
    g.clearRect(0,0,w,h);g.save();g.translate(w*.5,h*.52);g.rotate(-.31);
    // Orthographic construction lines from three perpendicular great circles.
    for(let j=0;j<3;j++) {
      const pts=[];
      for(let i=0;i<=96;i++) {
        const a=TAU*i/96, c=Math.cos(a),s=Math.sin(a);
        const coords=[[c,s,0],[c,0,s],[0,c,s]][j];
        const [x,y,z]=coords,B=.49+.26*Math.sin(phase);
        const X=x*Math.cos(B)+z*Math.sin(B),Z=-x*Math.sin(B)+z*Math.cos(B);
        pts.push([X*46,(-y*.57+Z*.82)*46]);
      }
      g.beginPath();pts.forEach(([x,y],i)=>{if(i)g.lineTo(x,y);else g.moveTo(x,y);});
      g.lineWidth=1.8;g.strokeStyle='#242429';g.stroke();
    }
    g.beginPath();g.moveTo(-64,0);g.lineTo(65,0);g.lineWidth=1.3;g.strokeStyle='#95959c';g.stroke();
    g.fillStyle='#ff295e';g.beginPath();g.arc(46*Math.cos(phase+.7),22*Math.sin(phase+.7),5,0,TAU);g.fill();g.restore();
  }
  const button=document.getElementById('play'),scrub=document.getElementById('scrub'),cursor=document.getElementById('cursor');
  const clock=document.getElementById('clock'),counter=document.getElementById('phase-count'),name=document.getElementById('phase-name');
  const names=['Suspension','Rotation','Drift'];
  const head=document.querySelector('.heading'),transport=document.querySelector('.transport');
  const query=new URLSearchParams(location.search),requested=(query.get('t')||'').trim();
  const seeked=requested!=='' && Number.isFinite(parseFloat(requested)) && parseFloat(requested)>=0;
  const reduced=!requested && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const held=seeked||reduced;
  if(held) { button.disabled=true;button.classList.add('paused','still');button.setAttribute('aria-label','Fixed frame');button.title='Fixed frame'; }
  function render(time) {
    const t=mod(time,12);
    figure.pose(t);spiral(t);Model.update(root);reflections();room(t);renderer.draw(reflected);orbitKey(t);
    const chapter=mod(t+.5,12),index=Math.floor(chapter/4),local=chapter-index*4;
    const closing=1-ease(3.82,3.98,local);
    const labelIn=ease(.08,.40,local),counterIn=ease(.02,.25,local);
    name.textContent=names[index];counter.textContent='0'+(index+1)+' / 03';
    name.style.opacity=labelIn*closing;counter.style.opacity=counterIn*closing;
    name.style.transform='translateY('+((1-labelIn)*.65-(1-closing)*.48)+'cqw)';
    cursor.style.left=(t/12*100)+'%';scrub.value=t;
    clock.textContent='00:'+String(Math.floor(t)).padStart(2,'0');
    return t;
  }
  let playing=true,offset=0,origin=performance.now(),position=0;
  const loaded=origin;
  function toggle() {
    if(held)return;
    playing=!playing;button.classList.toggle('paused',!playing);
    button.setAttribute('aria-label',playing?'Pause':'Play');button.title=playing?'Pause':'Play';
    if(playing){offset=position;origin=performance.now();pending=requestAnimationFrame(schedule);}
    else cancelAnimationFrame(pending);
  }
  button.addEventListener('click',toggle);
  scrub.addEventListener('input',()=>{
    offset=Math.min(11.999,Number(scrub.value));origin=performance.now();position=render(offset);
  });
  let pending;
  // Keep a single scheduled callback across rapid pause / resume operations.
  function schedule(now) {
    if(!playing)return;
    position=render(offset+(now-origin)*.001);
    const age=Math.max(0,(now-loaded)*.001);
    if(age<.72 || !schedule.entered) {
      head.style.transform='translateY('+((1-ease(.025,.33,age))*.64)+'cqw)';
      chamber.style.opacity=.82+.18*ease(.13,.46,age);
      transport.style.opacity=.45+.55*ease(.23,.57,age);
      transport.style.transform='translateY('+((1-ease(.23,.57,age))*.75)+'cqw)';
      schedule.entered=age>=.72;
    }
    if (!held) pending=requestAnimationFrame(schedule);
  }
  // The scene is analytic, so a still frame can be drawn directly at its requested time.
  if (held) {
    const stillTime = seeked ? parseFloat(requested) : Number(document.documentElement.dataset.reducedMotionT);
    schedule(origin + stillTime * 1000);
  } else {
    render(0);
    pending=requestAnimationFrame(schedule);
  }
  window.addEventListener('resize',()=>render(position));
})();
