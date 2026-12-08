'use strict';

(() => {
  const {W,H,C,surface,path,stroke,rect,oval,grain,random,type,wall} = Print;
  const canvas=document.getElementById('print');
  const g=canvas.getContext('2d',{alpha:false});
  const period=12.8, step=.4;
  const accents=[[0,1],[.75,.53],[1.5,.83],[2.75,.94],[3.25,.50],[4,1],[5.25,.72],[5.875,.54],[7.125,.92]];
  function kick(time) {
    const bar=(time/step)%8;
    let v=0;
    for(const [start,velocity] of accents) {
      const age=(bar-start+8)%8;
      // A short pickup anticipates each hit and joins its exponential release.
      const hit=age>7.84?(age-7.84)/.16:Math.exp(-age*4.8);
      v=Math.max(v,velocity*hit);
    }
    return v;
  }
  const stock=surface(W,H,ctx=>{
    rect(ctx,0,0,W,H,'#141116');
    const r=random(34032);
    for(let i=0;i<38;i++){
      const x=r()*W,y=r()*H,radius=70+r()*180;
      const bloom=ctx.createRadialGradient(x,y,0,x,y,radius);
      bloom.addColorStop(0,i%2?'rgba(90,45,44,.16)':'rgba(8,8,17,.26)');
      bloom.addColorStop(1,'rgba(18,12,21,0)');
      rect(ctx,x-radius,y-radius,2*radius,2*radius,bloom);
    }
    // Pinholes and old fibre marks on an otherwise quiet pasteboard.
    for(let i=0;i<1580;i++){
      const x=r()*W,y=r()*H;
      oval(ctx,x,y,.2+r()**5*1.35,.28+r()*.63,'rgba(190,168,146,.19)',r()*3);
    }
    grain(ctx,0,0,W,H,.62);
  });
  function cutLetter(k,x,y,w,h,angle=0) {
    const m=new DOMMatrix().translate(x,y).rotate(angle).scale(w/100,h/120);
    const p=new Path2D();p.addPath(type(k),m);return p;
  }
  // The dot pair is cut from the same sheet as the first row.
  const top=new Path2D();
  top.addPath(cutLetter('Z',0,6,299,314,1.0));
  top.addPath(cutLetter('O',303,0,325,320,-.70));
  top.addPath(new Path2D('M390 -51 L445 -54 444 -15 389 -12Z M474 -54 L529 -55 529 -16 474 -15Z'));
  const middle=new Path2D();
  middle.addPath(cutLetter('V',0,2,201,305,-.55));
  middle.addPath(cutLetter('R',206,-1,208,307,.32));
  middle.addPath(cutLetter('A',415,-5,221,307,.80));
  const bottom=new Path2D();
  bottom.addPath(cutLetter('K',0,1,318,307,.56));
  bottom.addPath(cutLetter('E',319,-1,304,305,-.44));
  const rows=[
    {p:top,x:46,y:193,sx:46,sy:91,sw:780,sh:481,accent:'#ebbe71',dir:1},
    {p:middle,x:40,y:517,sx:139,sy:525,sw:744,sh:436,accent:'#f7cfae',dir:-1},
    {p:bottom,x:48,y:831,sx:37,sy:993,sw:817,sh:476,accent:'#94c7bf',dir:1}
  ];
  function overture(ctx,t,b) {
    ctx.drawImage(stock,0,0);
    ctx.save();
    ctx.translate(360,648);
    const breathe=1+.012*Math.sin(t*2.02)+.013*b;
    ctx.scale(breathe,breathe);ctx.rotate(-.055+.009*Math.sin(t*2.7));
    ctx.translate(-360,-648);
    rows.forEach(({p,x,y,sx,sy,sw,sh,accent,dir},i)=>{
      const punch=kick(t+.07*i);
      ctx.save();
      ctx.translate(x+dir*(9*punch+4*Math.sin(t*2.17+i)),y+(i-1)*4*b);
      ctx.transform(1,0,-.012*dir*punch,1+.008*punch,0,-2*punch);
      ctx.lineJoin='round';
      ctx.save();ctx.translate(4.3,7);path(ctx,p,'#291e2a','#201822',4);ctx.restore();
      ctx.save();ctx.translate(-2.4,-1.5);path(ctx,p,accent,accent,1.3);ctx.restore();
      path(ctx,p,C.night,'#0e0e14',3);
      ctx.save();ctx.clip(p,'evenodd');
      // Ink and cutter have independent movement. Crops are selected from
      // three different regions of the large, continuous painted wall.
      ctx.drawImage(wall,sx+19*Math.sin(t*1.64+.8*i)+dir*11*punch,sy+14*Math.cos(t*1.91-i),sw,sh,
        -6,-58,650,387);
      ctx.restore();
      stroke(ctx,p,'rgba(255,232,181,.46)',.94);
      ctx.restore();
    });
    ctx.restore();
  }

  // A torn diagonal moving edge briefly exposes the next complete scene.
  // Its irregularities stay registered to the sheet throughout each cut.
  const edgeNoise=Array.from({length:101},(_,i)=>3.6*Math.sin(i*6.8)+2.4*Math.sin(i*13.17)+1.5*Math.cos(i*31.43));
  function tear(ctx,f,reverse,paint) {
    const q=f*f*(3-2*f);
    const edge=new Path2D(),region=new Path2D();
    region.moveTo(reverse?W+30:-30,-25);
    for(let i=0;i<=100;i++){
      const y=-25+(H+50)*i/100;
      let x=-460+q*1650+y*.31+edgeNoise[i];
      if(reverse)x=W-x;
      if(i===0)edge.moveTo(x,y);else edge.lineTo(x,y);
      region.lineTo(x,y);
    }
    region.lineTo(reverse?W+30:-30,H+26);region.closePath();
    ctx.save();ctx.clip(region);paint();ctx.restore();
    stroke(ctx,edge,'#201326',8);stroke(ctx,edge,'#ffe8bc',2.9);
  }
  function frame(t) {
    const b=kick(t);
    if(t<3.6)overture(g,t,b);
    else if(t<3.84){
      overture(g,t,b);
      tear(g,(t-3.6)/.24,false,()=>Mouth.draw(g,t,b));
    } else if(t<8.8)Mouth.draw(g,t,b);
    else if(t<9.04){
      Mouth.draw(g,t,b);
      tear(g,(t-8.8)/.24,true,()=>Concert.draw(g,t,b));
    } else if(t<12.48)Concert.draw(g,t,b);
    else {
      Concert.draw(g,t,b);
      // Continue the title's phase from just before zero across the loop.
      const pickup=t-period;
      tear(g,(t-12.48)/.32,false,()=>overture(g,pickup,kick(pickup+period)));
    }
  }
  function dimensions() {
    const bounds=canvas.getBoundingClientRect();
    const scale=Math.min(1.8,Math.max(.5,bounds.width*(window.devicePixelRatio||1)/W));
    canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
    g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    g.imageSmoothingEnabled=true;
  }
  const start=performance.now();
  let lastTime=0;
  function tick(now) {
    lastTime=Math.max(0,(now-start)/1000)%period;
    frame(lastTime);requestAnimationFrame(tick);
  }
  dimensions();frame(0);
  window.addEventListener('resize',()=>{dimensions();frame(lastTime);});
  requestAnimationFrame(tick);
})();
