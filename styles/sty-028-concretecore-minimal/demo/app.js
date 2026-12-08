"use strict";
(() => {
  const canvas=document.getElementById("film");
  const view=Drawing.renderer(canvas);
  const DURATION=12,SHOT=4,FRAME_MS=1000/30;
  const scenes=[];
  Stock.stock();
  // The controllers own the clock. During their virtual fast-forward, intermediate
  // rasterizations can be skipped. The requested exposure is visible from first paint.
  const raw=new URLSearchParams(location.search).get("t");
  const requested=raw!==null && raw.trim()!==""?parseFloat(raw):NaN;
  const reduced=(raw===null || raw.trim()==="") && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const still=Number.isFinite(requested) && requested>=0?requested:reduced?Number(document.documentElement.dataset.reducedMotionT):null;
  let quality=1,width=0,last=-Infinity,lastShot=-1,slowFrames=0;
  function resize(){
    const cssWidth=canvas.getBoundingClientRect().width;
    const preferred=Math.min(still===null?648:720,Math.max(360,cssWidth*Math.min(devicePixelRatio||1,1.7)));
    const next=Math.round(preferred*quality/9)*9;
    if(next!==width){width=next;view.size(next);}
  }
  function camera(shot,p){
    // A nearly constant dolly speed with gentler acceleration at the ends of each take.
    const t=.69*p+.31*p*p*(3-2*p);
    if(shot===0)return {x:-.21+.16*t,y:.66+.027*t,z:.08+2.16*t,yaw:.012-.009*t,f:.82,center:.492,horizon:.606-.009*t};
    if(shot===1)return {x:-1.61+.15*t,y:1.59-.025*t,z:.36+2.58*t,yaw:.009+.006*t,f:.84,center:.462,horizon:.479+.005*t};
    return {x:2.76-.75*t,y:1.54+.028*t,z:-4.05+.82*t,yaw:-.185+.087*t,f:.86,center:.495,horizon:.584-.011*t};
  }
  function loadScene(shot){
    if(!scenes[shot]){
      const s=Architecture[shot]();
      // Nearer surfaces usually win the depth test first.
      s.faces.sort((a,b)=>(a.a.wz+a.b.wz+a.c.wz)-(b.a.wz+b.b.wz+b.c.wz));
      scenes[shot]=s;
    }
    return scenes[shot];
  }
  function draw(seconds){
    const local=((seconds%DURATION)+DURATION)%DURATION;
    const shot=Math.min(2,Math.floor(local/SHOT)),p=(local-shot*SHOT)/SHOT;
    const scene=loadScene(shot),cam=camera(shot,p);
    if(scene.prepare)scene.prepare(cam);
    const start=performance.now();
    view.paint(scene,cam);
    if(still===null && shot===lastShot){
      const elapsed=performance.now()-start;
      slowFrames=elapsed>46?slowFrames+1:Math.max(0,slowFrames-1);
      if(slowFrames>=5 && quality>.75){
        quality=Math.max(.75,quality-.125);slowFrames=0;resize();
        view.paint(scene,cam);
      }
    }
    lastShot=shot;
  }
  resize();
  draw(still===null?0:still);
  let origin=performance.now();
  let displayed=still===null?0:still;
  function tick(now){
    const seconds=(now-origin)/1000;
    if(still!==null){
      if(seconds+.000001<still)requestAnimationFrame(tick);
      else {displayed=seconds;draw(displayed);}
      return;
    }
    if(now-last>=FRAME_MS-.65){
      displayed=seconds;draw(displayed);
      last=now-((now-origin)%FRAME_MS);
    }
    requestAnimationFrame(tick);
  }
  window.addEventListener("resize",()=>{resize();draw(displayed);});
  if(still===null){
    // Present the first exposure, then prepare the other sets before starting the
    // twelve-second clock. Construction never interrupts either cut.
    requestAnimationFrame(()=>setTimeout(()=>{
      loadScene(1);loadScene(2);origin=performance.now();
      requestAnimationFrame(tick);
    },0));
  }else{
    requestAnimationFrame(tick);
  }
})();
