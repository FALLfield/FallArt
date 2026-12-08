(() => {
  'use strict';
  const {W,H,clamp,mix,smooth}=Paint;
  const period=13.8;
  const canvas=document.getElementById('plate');
  const ctx=canvas.getContext('2d',{alpha:false});
  const dissolve=Paint.canvas(1,1), second=dissolve.getContext('2d',{alpha:false});
  const skies=[], models=[];
  const emulsion=Paint.paper(),grain=ctx.createPattern(emulsion,'repeat');
  const planet=Paint.eclipsed(83),moon=Paint.eclipsed(23,true);
  let lastTime=0;

  function fit() {
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(2.5,Math.max(1,window.devicePixelRatio||1)*rect.width/W);
    const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale));
    if(w!==canvas.width || h!==canvas.height || w!==dissolve.width || h!==dissolve.height) {
      canvas.width=dissolve.width=w;
      canvas.height=dissolve.height=h;
    }
  }
  function setup(g) {
    g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    g.globalAlpha=1;
    g.imageSmoothingEnabled=true;
    g.imageSmoothingQuality='high';
  }
  function sky(g,id,zoom,x,y) {
    g.drawImage(skies[id],(1-zoom)*W/2+x,(1-zoom)*H/2+y,W*zoom,H*zoom);
  }
  function plate(g,id,x,y,size,angle,wheelPhase=0) {
    const p=models[id];
    g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
    if(wheelPhase) {
      // Rotate in the wheel's inclined plane, in projection.
      const slant=-.81,foreshortening=Math.cos(1.025);
      g.rotate(slant);g.scale(1,foreshortening);g.rotate(wheelPhase);
      g.scale(1,1/foreshortening);g.rotate(-slant);
    }
    g.drawImage(p.c,p.left,p.top,p.width,p.height);
    g.restore();
  }
  function disc(g,c,x,y,zoom) {
    const size=c.width*.5*zoom;
    g.drawImage(c,x-size/2,y-size/2,size,size);
  }
  function closePass(g,t) {
    const p=clamp(t/4.75,-.14,1),drift=Math.sin(p*Math.PI);
    sky(g,0,1.095-.035*p,-6+12*p,10-15*p);
    // The small escort slips under the nearer workshop on a separate trajectory.
    plate(g,3,66+99*p,637-49*p,.29+.06*p,-.36+.08*p);
    plate(g,0,224+63*p,488-62*p-5*drift,1.38-.31*p,-.074+.135*p);
  }
  function wheelPass(g,t) {
    const p=clamp((t-4.15)/5.28);
    sky(g,1,1.105-.039*p,9-17*p,-9+18*p);
    const x=292-39*p,y=456-37*p,zoom=1.20-.22*p,roll=.05-.104*p;
    // A tender traverses the tilted orbital ellipse and crosses behind the hub plane.
    const orbit=-2.58+3.60*p;
    const a=236*Math.cos(orbit),b=91*Math.sin(orbit),tilt=-.81+roll;
    const shuttle=()=>plate(g,3,x+zoom*(a*Math.cos(tilt)-b*Math.sin(tilt)),
      y+zoom*(a*Math.sin(tilt)+b*Math.cos(tilt)),.40-.105*Math.cos(orbit),-.64+.51*p);
    if(orbit>0)shuttle();
    plate(g,1,x,y,zoom,roll,-.13+.29*p);
    if(orbit<=0)shuttle();
  }
  function farPass(g,t) {
    const p=clamp((t-8.85)/4.95);
    sky(g,2,1.105-.049*p,3-7*p,-7+12*p);
    disc(g,planet,291-13*p,255+11*p,1.09-.093*p);
    disc(g,moon,259+8*p,364-10*p,1.06-.09*p);
    const k=1.22-.34*p,x=271-10*p,y=544-23*p;
    plate(g,2,x,y,k,.035-.04*p);
    plate(g,3,x-12+6*p,y+133-63*p,.63-.20*p,-1.27-.035*p);
  }
  const scenes=[closePass,wheelPass,farPass];
  function view(g,id,t) {setup(g);scenes[id](g,t);}
  function draw(t) {
    let id=0,next=-1,a=0;
    if(t>=13.23) {id=2;next=0;a=smooth(13.23,period,t);}
    else if(t>=9.43) id=2;
    else if(t>=8.85) {id=1;next=2;a=smooth(8.85,9.43,t);}
    else if(t>=4.75) id=1;
    else if(t>=4.15) {next=1;a=smooth(4.15,4.75,t);}
    view(ctx,id,t);
    if(next>=0) {
      view(second,next,next===0?t-period:t);
      ctx.globalAlpha=a;ctx.drawImage(dissolve,0,0,W,H);ctx.globalAlpha=1;
    }
    // A static, fine grain ties the separate paint and metal passes together.
    ctx.save();ctx.scale(.52,.52);ctx.fillStyle=grain;
    ctx.fillRect(0,0,W/.52,H/.52);ctx.restore();
  }
  fit();
  for(let i=0;i<3;i++) {
    skies[i]=Paint.background(i);
    models[i]=Station.plate(i);
  }
  models[3]=Station.plate(3);
  draw(0);
  const origin=performance.now();
  function frame(stamp) {
    lastTime=(Math.max(0,stamp-origin)*.001)%period;
    draw(lastTime);
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize',()=>{fit();draw(lastTime);});
  requestAnimationFrame(frame);
})();
