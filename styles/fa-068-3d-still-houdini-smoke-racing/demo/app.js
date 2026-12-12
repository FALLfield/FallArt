"use strict";
const period = 12;
function render(seconds){
  const t=seconds%period;
  c.setTransform(dpi,0,0,dpi,0,0);
  c.lineCap='round';c.lineJoin='round';
  c.save();
  if(t<3.15)gallery(t);
  else if(t<7.65)overhead(t);
  else if(t<9.55)carbon(t);
  else cockpit(t);
  c.restore();
  finish(t,t<3.15?.77:.53);
}
if(still){
  // No intermediate drawing or accumulated state during virtual-clock fast-forward.
  render(stopAt);
}else{
  const zero=performance.now();
  function frame(now){
    render(Math.max(0,now-zero)/1000);
    requestAnimationFrame(frame);
  }
  render(0);
  requestAnimationFrame(frame);
}
