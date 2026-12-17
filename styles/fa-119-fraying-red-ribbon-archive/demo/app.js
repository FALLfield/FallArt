const frame = document.querySelector('canvas').getContext('2d', {alpha:false});
const plates = [];
const grain = noiseField(randomStream(510), 713, 1141);
const gate = surface();
gate.drawImage(grain,0,0,W,H);
const specks=randomStream(119);
for(let i=0;i<670;i++){
  gate.fillStyle=gray(specks()>.5?255:0);
  gate.fillRect(specks()*W,specks()*H,1+specks()*6,2+specks()*4);
}

function expose(c,t) {
  const jitter = randomStream(1+floor(t*24));
  const dx=(jitter()-.5)*3, dy=(jitter()-.5)*4;
  function plate(i,opacity) {
    if(!opacity)return;
    plates[i] ||= negative(i);
    c.globalAlpha=opacity;
    const f=(t-i*4)/4;
    const w=W*(1.065+f*.075);
    c.drawImage(plates[i],(W-w)*.5+dx+18*sin(t*1.1),(H-w*H/W)*.5+dy+28*sin(t*.64),w,w*H/W);
  }
  const b=smooth(3.54,4.05,t), d=smooth(7.46,7.95,t);
  if(b<1)plate(0,1);
  if(d<1)plate(1,b);
  plate(2,d);
  c.globalAlpha=1;
  drawRibbon(c,t);
  c.globalAlpha=.106;
  c.drawImage(gate.canvas,-jitter()*280,-jitter()*370,W+280,H+370);
  c.globalAlpha=1;
  // Short overexposure between reels.
  const flash=exp(-(((t-3.82)/.117)**2))+exp(-(((t-7.74)/.12)**2));
  c.fillStyle=gray(255,flash*.23+jitter()*.019);
  c.fillRect(0,0,W,H);
}

const query=new URLSearchParams(location.search);
const requested=parseFloat(query.get('t'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const stop=Number.isFinite(requested)&&requested>=0 ? requested :
  reduced ? Number(document.documentElement.dataset.reducedMotionT) : NaN;
let leader;
function render(t) {
  expose(frame,t);
  if(t>11.55){
    if(!leader) {
      leader=surface();
      expose(leader,0);
    }
    frame.globalAlpha=smooth(11.55,12,t);
    frame.drawImage(leader.canvas,0,0);
    frame.globalAlpha=1;
  }
}
// Develop all three plates before starting the clock. A seek only needs
// the plate(s) visible at its requested exposure.
if(!Number.isFinite(stop)){
  for(let i=0;i<3;i++) plates[i]=negative(i);
  render(0);
}
const startMs=performance.now();
function tick(now) {
  const elapsed=max(0,now-startMs)/1000;
  if(Number.isFinite(stop)){
    if(elapsed+1e-6>=stop) {
      render(stop%period);
      return;
    }
  } else render(elapsed%period);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
