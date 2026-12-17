// Cloth space travels through the shot. Ink, snags and broken picks share it.
const speed = 268, period = 12;
const clothW = 4608, clothH = 256;
const stills = [1.6, 5.9, 10.2];

function makeCloth() {
  const r = randomStream(193);
  const ink = surface(clothW,clothH);
  ink.font = '600 98px "Barlow Condensed", sans-serif';
  ink.letterSpacing = '5px';
  ink.textAlign = 'center';
  const words = ['HOLD FAST', 'THIN THREAD', 'STILL HERE'];
  stills.forEach((t,i)=>ink.fillText(words[i],600+t*speed,162,531));
  const letters = ink.getImageData(0,0,clothW,clothH).data;
  const weave = new Float32Array(clothW*clothH);
  const strength = new Float32Array(weave.length);
  const warps = Array.from({length:clothH},()=>r());
  for(let u=0;u<clothW;u++) {
    const weft = (r()-.5)*.12;
    for(let v=0;v<clothH;v++){
      const k = v*clothW+u;
      const selvedge = min(v,255-v);
      const fuzz = warps[v]-.5;
      const crossing = sin(v*1.45+sin(u*.041)*.43+u*.79);
      const rib = cos(v*.87+.23*sin(u*.1));
      const fiber = 1 + fuzz*.22 + weft + rib*.066 + crossing*.094 +
        .051*sin(u*2.7) + (r()-.5)*.24 + (selvedge < 7 ? sin(v*1.8)*.2+.08 : 0);
      const dye = 1 - letters[k*4+3]/255*(.61+r()*.3);
      weave[k] = fiber*dye;
      strength[k] = fuzz*.115 + (r()-.5)*.05 + sin(u*.09+v*.12)*.035 +
        sin(u*.024+v*.47)*.045 + sin(u*.049-v*.08)*.033;
    }
  }
  return {weave,strength};
}

const cloth = makeCloth();
const band = surface(W,960);
const clothPixels = band.createImageData(W,960);
const fibers = randomStream(1317);
const ends = Array.from({length:340},(_,i)=>({
  side:i%2===0?1:-1, u:fibers()*clothW, length:26+fibers()**2*307,
  curl:fibers()*2-1, phase:fibers()*PI*2, width:.45+fibers()**3*2.9,
  tint:fibers(), seed:fibers()
}));

// Horizontal warp cuts taper into the fabric. Each one travels with the ink.
// The two tips open at different speeds, keeping some fibers under tension.
const cuts = [
  [1830,-.89,237,.29,.21], [2400,.91,316,.4,.31], [2360,-.46,220,.17,.37],
  [2790,.07,356,.19,.49], [3010,-.66,436,.35,.53], [3213,.69,494,.31,.55],
  [3800,-.11,351,.31,.62], [3820,-.82,456,.42,.62], [3920,.75,407,.44,.62],
  [4160,.19,512,.35,.65]
];

function section(x,t,wear) {
  const s=x/W, drift=t*1.28;
  const roll=sin(t*1.08+.23);
  const crest=sin(s*4.9-t*.98+.71);
  const center=944 + 110*sin(t*1.48-1.5) + 107*crest +
    (s-.5)*195*sin(drift+1) + 14*sin(10*s+drift);
  // Twist the cross section through edge-on. The projected width changes
  // sign at a turn, and the receding face falls into shadow.
  const left=exp(-(((s+.085-.09*sin(drift))/.234)**2));
  const right=exp(-(((s-1.02+.052*cos(drift))/.194)**2));
  const angle=.36*sin(5.9*s-drift)+.17*sin(12*s+.5*t)
    + left*(1.22+1.09*roll) - right*(1.24-1.14*roll);
  const z=sin(s*6-t*1.7);
  const radius=124 + z*17 + 14*sin(t*1.2+.7) + wear*28;
  const wave=sin(s*14-t*3.7);
  const curl=(.12 + wave*.18)*cos(angle);
  const occlusion=(1-.17*wear)*(1-.53*exp(-(((s-.78+.24*sin(t))/.115)**2)));
  const exposure=(.96+.15*z+.18*sin(s*8+t*2.1)) * occlusion;
  return {center,radius,angle,curl,exposure,crest,wave};
}

function projected(section,v) {
  const {center,radius,angle,curl,wave}=section;
  return center+radius*v*(cos(angle)-curl*v*sin(angle)) + wave*v*v*4;
}

function drawRibbon(ctx,t) {
  const wear = smooth(1.95,11,t);
  const travel = speed*t;
  const columns=Array.from({length:W},(_,x)=>section(x,t,wear));
  const buf=clothPixels.data;
  const offset=464;
  const {weave,strength} = cloth;
  const holes=new Float32Array(cuts.length);
  buf.fill(0);
  // Rasterize the ruled surface one vertical span at a time. Local normals
  // include both the wide roll and shallow ridges between bundles of yarn.
  for(let x=0;x<W;x++) {
    const p=columns[x], u=x+travel, s=x/W;
    const {radius,angle,curl,exposure,wave,crest}=p;
    const sheen=sin(s*14+t*1.3);
    const ca=cos(angle), sa=sin(angle);
    const slope=sin(s*4.9-t*.98+2.28)*.61;
    const edgeLoss=wear*(.07+.06*sin(u*.031)+.04*sin(u*.087)+wear*.095);
    for(let n=0;n<cuts.length;n++){
      const [center,,halfWidth,opening,start]=cuts[n];
      const dx=abs((u-center)/halfWidth);
      holes[n]=opening*smooth(start,start+.24,wear)*max(0,1-dx*dx);
    }
    let y0=projected(p,-1)-offset;
    const slices=48;
    for(let j=0;j<slices;j++) {
      const v=(j+.5)*2/slices-1;
      const y1=projected(p,v+1/slices)-offset;
      const lo=max(0,Math.ceil(min(y0,y1))), hi=min(960,Math.ceil(max(y0,y1)));
      if(lo===hi){ y0=y1; continue; }
      const fold=sin(v*6+s*3+t*2.4)+.41*sin(v*15-5*s+t*1.7);
      const normal=angle+2*curl*v+fold*.087+.036*sin(v*24+u*.004);
      const facing=cos(normal);
      const diffuse=.71*abs(facing)+sin(normal)*.35;
      const reflection=exp(-(((normal-.38+.18*sheen)/.27)**2));
      const gloss=reflection*(.17+.1*sheen);
      const light=exposure*(.27+diffuse+.07*fold+gloss)*(.95+.06*crest);
      const back=ca < 0 ? .57 : 1;
      const red=24+back*max(0,light)*(123+19*reflection);
      const green=8+light*23+gloss*105;
      const blue=11+light*21+gloss*86;
      const shear=v*radius*(slope*.54+.12*sa);
      const texX=floor(u+shear+6*wave*v*v);
      let torn=-2;
      for(let n=0;n<cuts.length;n++) {
        if(!holes[n])continue;
        const axis=cuts[n][1]+.038*sin(u*.023+n)+.045*sin(u*.009);
        torn=max(torn,min(holes[n]-abs(v-axis),holes[n]*1.7-.085));
      }
      for(let y=lo;y<hi;y++) {
        const h=(j+(y-y0)/(y1-y0))*2/slices-1;
        const row=min(255,max(0,floor((h+1)*128)));
        const k=row*clothW+min(clothW-1,max(0,texX));
        const nick=(strength[k]+.047*sin(texX*.067))*wear;
        const core = abs(h-.023*sin(u*.033));
        const missing=min(max(abs(h)-1+edgeLoss,torn)+nick,core-.029);
        if(missing>.007)continue;
        const fuzz=missing>-.028?1.18:1;
        const pigment=weave[k]*fuzz;
        const at=4*(x+W*y);
        buf[at]=red*pigment;
        buf[at+1]=green*pigment+2;
        buf[at+2]=blue*pigment+3;
        buf[at+3]=255*clamp((.007-missing)*82);
      }
      y0=y1;
    }
  }
  band.putImageData(clothPixels,0,0);
  ctx.drawImage(band.canvas,0,offset+.35);
  if(wear>.01) unravel(ctx,columns,travel,t,wear);
}

function unravel(c,cols,travel,t,wear) {
  function filament(start,len,v,curl,tint,width,phase,bridge) {
    if(start>W || start+len<0)return;
    const grad=c.createLinearGradient(start,0,start+len,0);
    const color=(k,a)=>`rgba(${floor(k*(80+tint*135))},${floor(k*(9+tint*30))},${floor(k*(12+tint*26))},${a})`;
    grad.addColorStop(0,color(.61,0));
    grad.addColorStop(.16,color(.78,.75));
    grad.addColorStop(.46,color(1.13,.97));
    grad.addColorStop(.78,color(.73,.77));
    grad.addColorStop(1,color(.82,bridge ? 0 : .31));
    c.strokeStyle=grad;
    c.lineWidth=width;
    c.beginPath();
    const steps=Math.ceil(len/6);
    for(let i=0;i<=steps;i++) {
      const f=i/steps, x=start+f*len;
      const p=cols[max(0,min(W-1,Math.round(x)))];
      const lift=bridge?sin(PI*f):f*f;
      // Tuck the roots beneath the torn edge, including both ends of a bridge.
      const root=bridge ? sin(PI*f) : smooth(0,.3,f);
      const y=projected(p,v*(.63+.37*root))+sin(phase*89)*2+lift*curl*(.66+.48*sin(phase+t*3+f*5))+
        lift*7*sin(phase+t*4+f*13);
      c.lineTo(x,y);
    }
    c.stroke();
  }
  for(const e of ends) {
    if(e.seed>wear*1.27)continue;
    const span=e.length*(.48+.74*wear);
    const v=e.side*(.95-wear*.27-.11*e.seed);
    filament(e.u-travel,span,v,e.side*span*wear*(.31+.4*e.curl),
      e.tint,e.width,e.phase,false);
  }
  for(const [u,v,halfWidth,,start] of cuts) {
    const open=smooth(start,start+.28,wear);
    if(!open)continue;
    for(let i=0;i<24;i++){
      const phase=floor(i/4)*72.19+u+i*.027;
      const len=halfWidth*(1.6+.38*cos(phase));
      filament(u-travel-len*.5,len,v+sin(phase)*.14,open*sin(phase*5)*len*.098,
        .44+.34*cos(phase),.64+1.7*sin(phase*3)**4,phase,true);
    }
  }
}
