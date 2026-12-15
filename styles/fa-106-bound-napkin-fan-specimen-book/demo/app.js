'use strict';

(() => {
  const canvas=document.querySelector('canvas');
  const ctx=canvas.getContext('2d',{alpha:false});
  const times=[0,.70,1.40,2.10,2.80,3.50,4.24];
  const duration=8, start=performance.now();
  let previous=-1;
  function frame(now) {
    const t=(Math.max(0,now-start)/1000)%duration;
    const day=times.reduce((slot,edge,index)=>t>=edge?index:slot,0);
    const state=t<=4.65 ? day : Math.min(t,7.18)+7;
    if(state!==previous) {
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,1080,1920);
      if(t<=4.65) Press.flat(ctx,day);
      else Binding.draw(ctx,Math.min(7.18,t));
      previous=state;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
