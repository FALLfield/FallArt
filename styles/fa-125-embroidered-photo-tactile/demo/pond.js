// A silver print in two exposures: the pond bed and fish, then the reflecting surface.
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', {alpha:false});
const W = canvas.width, H = canvas.height;
const {sin,cos,abs,sqrt,PI,floor,exp,min,max} = Math;
const tau = 2*PI;
let seed = 125;
function rand() {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
const jitter = () => rand()*2-1;
const mix = (a,b,t) => a+(b-a)*t;
const sat = t => min(1,max(0,t));
const smooth = t => t*t*(3-2*t);
const ramp = (a,b,t) => smooth(sat((t-a)/(b-a)));
const lattice = Float32Array.from({length:65536}, jitter);
function n(x,y) {
  const i=floor(x), j=floor(y), a=smooth(x-i), b=smooth(y-j);
  const k=(i+317*j)&65535;
  return mix(mix(lattice[k],lattice[(k+1)&65535],a),
             mix(lattice[(k+317)&65535],lattice[(k+318)&65535],a),b);
}
function fb(x,y) {
  return n(x,y)+.52*n(1.77*x+y,1.77*y-x)+.26*n(x*4.1,y*4.1)+.12*n(8.3*x,8.3*y);
}
function layer() {
  const c=document.createElement('canvas');
  c.width=W; c.height=H;
  return c.getContext('2d',{willReadFrequently:true});
}
const fish=layer();
const angle=.57;
function pond(x,y) {
  return [540+x*cos(angle)-y*sin(angle),960+y*cos(angle)+x*sin(angle)];
}
function oval(g,x,y,w,h,color,a=0) {
  g.beginPath(); g.ellipse(x,y,w,h,a,0,tau); g.fillStyle=color; g.fill();
}
function line(g,path,color,width) {
  g.strokeStyle=color; g.lineWidth=width; g.stroke(path);
}

// Local coordinates follow the spine from snout to caudal peduncle.
const spine = y => 17-58*cos((y+196)*.0065);
const sections=[[-500,0],[-495,24],[-470,53],[-410,88],[-340,108],
  [-225,127],[-120,125],[0,108],[125,77],[214,46],[284,32],[310,28]];
function girth(y) {
  let k=1;
  while(k<sections.length-1 && sections[k][0]<y) k++;
  const [a,w]=sections[k-1], [b,v]=sections[k];
  const u=(y-a)/(b-a);
  return mix(w,v,k===1?sqrt(u):u);
}

function fins(g) {
  // The membrane and rays fan out from a common joint.
  function fan(a,b,c,d,count,opacity) {
    for(let i=0;i<count;i++) {
      const f=i/count, t=f+.009*jitter();
      const p=new Path2D();
      p.moveTo(...a(t));
      p.bezierCurveTo(...b(t),...c(t),...d(t));
      const light=.67+.29*cos(2*f)+.11*jitter();
      line(g,p,`rgba(245,224,182,${opacity*.19*light})`,4.2);
      line(g,p,`rgba(255,248,215,${opacity*(i%5===0?.52:.14)*light})`,i%5===0?2.1:1);
    }
  }
  for(const s of [-1,1]) {
    fan(t=>[-40+72*s,-278+82*t], t=>[-40+s*(194-60*t),-293+154*t],
        t=>[-40+s*(248-94*t),-199+162*t],
        t=>[-40+s*(256-114*t+19*sin(PI*t))+6*jitter(),-126+115*sin(2.1*t)+7*jitter()],107,.76);
    fan(t=>[spine(60)+s*49,50+40*t],t=>[spine(109)+s*107,104+25*t],
        t=>[spine(126)+s*(137-57*t),161],
        t=>[spine(130)+s*(143-76*t),179-18*t+5*jitter()],56,.49);
    fan(t=>[spine(240)+s*24*(1-t),240],
        t=>[spine(290)+s*(22-16*t),345],
        t=>[100+s*98*(1-t),474+41*sin(t*PI)],
        t=>[167+s*124*(1-t)-55*t+8*jitter(),668-151*t-45*s*(1-t)+12*sin(t*5)+10*jitter()],144,.45);
  }
}
function koi() {
  const g=fish;
  g.save(); g.translate(540,960); g.rotate(angle);
  fins(g);
  g.restore();
  const im=g.getImageData(0,0,W,H), pixels=im.data;
  // Mosaic of pigments under a translucent layer of overlapping cycloid scales.
  for(let j=300;j<1380;j++) for(let i=70;i<1010;i++) {
    const y=(j-960)*cos(angle)-(i-540)*sin(angle);
    if(y< -500 || y>310) continue;
    const x=(i-540)*cos(angle)+(j-960)*sin(angle)-spine(y), u=x/girth(y);
    if(abs(u)>1) continue;
    const row=(y+5*cos(u*2))/22;
    const sx=Math.asin(u)*5.1+floor(row)*.5, a=sx-floor(sx)-.5;
    const edge=row-floor(row)-.93+1.32*a*a;
    const scales=ramp(-360,-280,y);
    const p=x+.6*scales*(floor(sx)-sx)*16;
    const q=y-.5*scales*edge*20;
    const mottling=fb(p/63,q/75);
    const red=ramp(.05,.22,.4*mottling+.62*cos((q+417)*.026+p*.012)
      +.36*cos(p*.032-q*.014)+.25-.00003*max(0,-q-437)**2);
    const ink=ramp(.42,.62,.7*fb(p/45+17,q/50)+.24*cos(q/61)-.18);
    const slope=sqrt(1-u*u);
    const scaleLight=(.105*exp(-edge*edge*235)-.12*exp(-((edge+.13)**2)*48)
      +.085*n(floor(sx),floor(row))+.04*cos(PI*a))*scales;
    const l=(.46+.55*slope-.13*u+scaleLight+.035*mottling+.025*jitter())*
      (.8+.2*ramp(310,212,y))*(.86+.14*ramp(-500,-446,y));
    const glint=18*exp(-((u+.32)**2)*9)*(.65+.35*cos(y/65));
    const k=4*(j*W+i);
    pixels[k]=mix(mix(249,244,red),23,ink)*l+glint;
    pixels[k+1]=mix(mix(228,65+24*mottling,red),24,ink)*l+glint;
    pixels[k+2]=mix(mix(197,10,red),21,ink)*l+glint;
    pixels[k+3]=255;
  }
  g.putImageData(im,0,0);
  g.save(); g.translate(540,960); g.rotate(angle);
  for(const s of [-1,1]) {
    const x=spine(-419)+s*71;
    oval(g,x,-419,12,18,'#9e4927',s*.33);
    oval(g,x,-419,9,14,'#cd913e',s*.33);
    oval(g,x-1,-419,7,11,'#151113',s*.33);
    oval(g,x-4,-425,3,4,'#faf0d8');
    oval(g,spine(-465)+s*32,-465,3.5,6,'#712915',s*.46);
    const lip=new Path2D();
    lip.moveTo(spine(-483)+30*s,-483);
    lip.quadraticCurveTo(spine(-483)+98*s,-474,spine(-483)+103*s,-435);
    line(g,lip,'#f0c599ad',3);
    for(let i=0;i<21;i++) {
      const p=new Path2D();
      p.moveTo(spine(-321)+s*6,-321+i);
      p.quadraticCurveTo(spine(-329)+s*84,-304+i,spine(-346)+s*98,-370+i);
      line(g,p,i<10?'#641c110d':'#fff5ce0e',4);
    }
  }
  for(let y=-216;y<120;y+=2) {
    const p=new Path2D(), h=sin((y+216)*PI/336);
    p.moveTo(spine(y),y);
    p.quadraticCurveTo(spine(y+35)+17*h,y+29,spine(y+78)+h*24,y+78);
    line(g,p,y%10===0?'#fff4ce88':'#ffdfad47',1.7);
    oval(g,spine(y)+24*h,y,11*h,4,'#542c160e');
  }
  g.restore();
}

// These expanding rings are common to the photographic emulsion and the thread.
const rings = [
  [...pond(spine(-493),-493), .83, 81],
  [290,1420, .77, 143],
  [205,212, .79, 48]
];
function surface(x,y) {
  let wave=0;
  for(let i=0;i<rings.length;i++) {
    const [cx,cy,ratio,r]=rings[i], dx=x-cx, dy=(y-cy)/ratio;
    const d=sqrt(dx*dx+dy*dy)-r;
    wave+=cos(.11*d+.00012*d*d)*ramp(-58,0,d)*ramp(279,5,d)*1.05;
  }
  return wave;
}
function photograph() {
  koi();
  const g=layer();
  g.filter='blur(0.8px)';
  g.drawImage(fish.canvas,0,0);
  const f=g.getImageData(0,0,W,H).data;
  g.clearRect(0,0,W,H);
  g.filter="blur(31px)";
  g.drawImage(fish.canvas,0,0);
  const shadeMap=g.getImageData(0,0,W,H).data;
  const print=ctx.createImageData(W,H), p=print.data;
  // Dark submerged stones, pale skylight in the gaps between tree reflections.
  for(let y=0,j=0;y<H;y++) for(let x=0;x<W;x++,j+=4) {
    const grain=(jitter()+jitter()+jitter())*4.6;
    p[j+3]=255;
    if(x<43 || x>=W-43 || y<44 || y>=H-44) {
      const paper=grain*.58+1.6*fb(x/23,y/23)-y/285;
      p[j]=237+paper; p[j+1]=235+paper; p[j+2]=228+paper;
      continue;
    }
    const a=fb(x/126,y/91), b=fb(x/111+11,y/49);
    const u=x+25*a, v=y+10*b+7*a;
    const fine=fb(u/46,v/18);
    const ripple=surface(x+6*a,y+4*b);
    const slope=.7*b+.57*fine+.93*ripple+.082*n(u/10,v/4)+.035*n(u/4,v/1.8);
    const X=x+3*slope+3*a, Y=y+2.5*fine+1.2*ripple;
    const shade=fb(X/252+6,Y/243)+.17*fb(X/38,Y/36);
    const pebble=abs(fb(X/97,Y/92));
    const depth=.5+.5*fb(X/700+8,Y/830);
    const l=sat(.145+.205*shade+.088*pebble+.27*depth-.033*exp(-pebble*4));
    let r=7+18*l+23*depth*l, green=27+89*l+24*depth*l, blue=32+81*l;
    const k=4*(W*floor(Y)+floor(X)), alpha=f[k+3]/255;
    const shadow=shadeMap[max(0,k-4*(W*58+41))+3]/255;
    if(shadow>0) {
      r*=1-.51*shadow; green*=1-.49*shadow; blue*=1-.45*shadow;
    }
    if(alpha>0) {
      const c=.94+.035*shade+.042*fine;
      r=mix(r,f[k]*c,alpha);
      green=mix(green,12+f[k+1]*c,alpha);
      blue=mix(blue,16+f[k+2]*c,alpha);
    }
    const canopy=fb((x+82*slope)/346,(y+161*slope)/311);
    const reflection=ramp(992,1780,y)*ramp(370,960,x);
    const sky=reflection*2.18+.31-.0013*y+.00105*x+.25*a+.52*slope+.50*canopy;
    const sun=.36*ramp(.6,.9,sky)+.48*ramp(.94,1.04,sky)+.14*ramp(1.52,1.9,sky);
    const glimmer=ramp(.74,1.52,slope+.34*a);
    const spec=.062+.094*slope+.055*canopy+sun+.035*fine+.105*glimmer+.42*ramp(1.39,1.52,slope);
    const light=sat(spec)*(.9+.1*a)*(1-.38*reflection);
    const vig=1-.13*((x-540)**2/310000+(y-960)**2/930000);
    p[j]=10+vig*mix(r,133+77*sun,light)+grain;
    p[j+1]=9+vig*mix(green,175+52*sun,light)+grain;
    p[j+2]=9+vig*mix(blue,183+48*sun,light)+grain;
  }
  ctx.putImageData(print,0,0);
  return print;
}
const photo=photograph();
