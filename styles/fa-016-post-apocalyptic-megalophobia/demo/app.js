"use strict";

(() => {
  const canvas=document.getElementById("stage"),ctx=canvas.getContext("2d",{alpha:false});
  const LOOP=12, SHOT=4;
  const w=9*clamp(Math.ceil(canvas.clientWidth*Math.min(devicePixelRatio||1,2)/9),80,96),h=w*16/9;
  canvas.width=w;canvas.height=h;
  const archives=[], makers=[hall,alley,machinery];
  function plate(index){
    if(!archives[index])archives[index]=photo(makers[index](),w,h);
    return archives[index];
  }
  const rng=randomStream(1609);
  const motes=Array.from({length:117},()=>({x:rng(),y:rng(),r:.25+rng()**3*1.23,v:.55+rng(),p:rng()*TAU}));
  const steam=[];
  for(let k=0;k<5;k++){
    const s=document.createElement("canvas"),size=160;
    s.width=s.height=size;
    const sc=s.getContext("2d"),img=sc.createImageData(size,size),buf=img.data;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(x+y*size)*4,u=(x+.5)/size*2-1,v=(y+.5)/size*2-1;
      const curl=field(u*2.4+k*4.2,v*2.3-.6);
      const mist=field(1.85*u+curl*.67+k*3.7,2.1*v+curl*.82)+.30*field(u*5.2+k,v*5.4);
      const envelope=clamp(1-u*u-v*v);
      const density=envelope**1.42*clamp(.38+mist*1.16+curl*.38);
      buf[i]=219+mist*18;buf[i+1]=189+mist*20;buf[i+2]=165+mist*23;buf[i+3]=density*205;
    }
    sc.putImageData(img,0,0);steam.push(s);
  }
  function vapor(c,t){
    ctx.save();
    for(let j=0;j<27;j++){
      const age=fract(t*.196+j/27),noise=Math.sin(age*8.6+Math.sin(t*.85))*.14;
      const x=-.27-1.48*age-.40*age*age+noise*age;
      const y=3.70+2.20*age+.16*Math.sin(age*TAU)*age;
      const z=4.72+.64*age+.13*Math.sin(age*7.4);
      const [px,py,depth]=project([x,y,z],c);
      const rad=(.074+.44*age+.27*age*age)*c.f/depth;
      ctx.save();ctx.translate(px,py);ctx.rotate(.71+age*1.15+Math.sin(j*2.7+t*.34)*.43);
      ctx.globalAlpha=.325*Math.sin(Math.PI*age)**.72;
      ctx.drawImage(steam[j%5],-rad*1.3,-rad,rad*2.6,rad*2);
      ctx.restore();
    }
    // Slow condensation hanging behind the pipes, in the spill from the back window.
    for(let j=0;j<8;j++){
      const age=fract(t*.041+j/8),p=project([-3.15+age*3.4,2.97+.24*Math.sin(age*8),11.83],c);
      const rad=c.f*(.55+age*.27)/p[2];
      ctx.globalAlpha=.088*Math.sin(Math.PI*age);
      ctx.drawImage(steam[j%5],p[0]-rad*1.9,p[1]-rad,3.8*rad,rad*2);
    }
    ctx.restore();
  }
  function air(index,t){
    ctx.save();
    ctx.fillStyle=index===2?"#eed0b9":index===0?"#e8e7d9":"#c4c2b3";
    const count=index===1?34:index===2?77:motes.length;
    for(let j=0;j<count;j++){
      const a=motes[j];
      const x=fract(a.x+t*.004*a.v+Math.sin(t*.37+a.p)*.0039);
      const y=fract(a.y+t*(index===2?-.005:.0024)*a.v);
      const lit=index===0?clamp(1-Math.abs(x-(.85-.54*y))*2.8):clamp(1-Math.abs(x-.36)*1.6);
      ctx.globalAlpha=(.025+lit*.24)*(.68+.32*Math.sin(t*.71+a.p));
      const rad=a.r*w/720;
      ctx.beginPath();ctx.ellipse(x*w,y*h,rad,rad*.81,-.34,0,TAU);ctx.fill();
    }
    ctx.restore();
  }
  function litter(c,t){
    ctx.save();
    for(let j=0;j<3;j++){
      const age=t/4,theta=t*(2.1+j*.44)+1.61*j;
      const x=-2.61+j*1.54+age*(.52+j*.085);
      const z=9.38+j*2.78+.64*age;
      const lift=.035+.25*Math.sin(theta)**2;
      const p=project([x,lift,z],c),ground=project([x+.04,.015,z+.01],c);
      const r=c.f*(.083-.011*j)/p[2];
      ctx.fillStyle="rgba(45,44,37,.20)";ctx.beginPath();ctx.ellipse(ground[0],ground[1],r*1.3,r*.21,0,0,TAU);ctx.fill();
      ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(-.33+Math.sin(theta)*.51);
      ctx.scale(r,r*(.19+.7*Math.abs(Math.cos(theta))));
      ctx.fillStyle=j===1?"#7e7b70":"#b2afa1";
      ctx.beginPath();ctx.moveTo(-1.1,-.24);ctx.lineTo(-.06,-.58);ctx.lineTo(.97,.05);ctx.lineTo(.52,.41);ctx.lineTo(-.48,.35);ctx.closePath();ctx.fill();
      ctx.fillStyle="rgba(52,49,42,.34)";ctx.beginPath();ctx.moveTo(-.06,-.58);ctx.lineTo(.52,.41);ctx.lineTo(.97,.05);ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  function draw(seconds){
    const time=((seconds%LOOP)+LOOP)%LOOP,index=Math.floor(time/SHOT),t=time-index*SHOT;
    const s=plate(index),u=t/SHOT;
    const eased=u*u*(3-2*u),travel=.69*u+.31*eased;
    const zoom=[1.034+.080*travel,1.044+.112*travel,1.051+.064*travel][index];
    const dx=[.005-.020*travel,-.014+.043*travel,-.010+.026*travel][index];
    const dy=[.010-.032*travel,.004+.008*travel,-.009+.022*travel][index];
    const roll=.0019*Math.sin(t*.87+index*2.42);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.translate(w*(.5+dx),h*(.5+dy));ctx.rotate(roll);ctx.scale(zoom,zoom);ctx.translate(-w*.5,-h*.5);
    ctx.drawImage(s.back,0,0);
    if(index===1)litter(s.c,t);
    if(index===2){
      vapor(s.c,t);
      ctx.save();
      const parallax=1+.028*travel;
      ctx.translate(w*(.76-.015*travel),h*.51);ctx.scale(parallax,parallax);ctx.translate(-w*.76,-h*.51);
      ctx.drawImage(s.front,0,0);ctx.restore();
    }
    air(index,t);
    ctx.setTransform(1,0,0,1,0,0);
  }
  // Finishing the first plate precedes the clock origin. Both supplied clock
  // shims supply zero here and feed the same rAF callback a fixed timestamp.
  draw(0);
  const origin=performance.now();
  function frame(stamp){draw(Math.max(0,(stamp-origin)/1000));requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
  // Prepare the later locations once; the per-frame path only composites canvases.
  function warm(index){
    if(index>=makers.length)return;
    const work=()=>{plate(index);warm(index+1);};
    if("requestIdleCallback" in window)window.requestIdleCallback(work,{timeout:1600});
    else setTimeout(work,80);
  }
  warm(1);
})();

