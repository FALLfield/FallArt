// Model the visible surface as welded lumps of clay. All dimensions are in stage units.
function sculpt(random) {
  const {sin, cos, sqrt, max, min, hypot} = Math;
  const surface = document.createElement('canvas');
  const scale = 3, w = surface.width = 420 * scale, h = surface.height = 376 * scale;
  const ctx = surface.getContext('2d'), pixels = ctx.createImageData(w,h);
  const relief = new Float32Array(w*h), mask = new Float32Array(w*h);
  const field = Float32Array.from({length:65536}, () => random()-.5);
  function noise(x,y) {
    const i = Math.floor(x), j = Math.floor(y), k = (i + j*256)&65535;
    let a = x-i, b = y-j;
    a *= a*(3-2*a); b *= b*(3-2*b);
    return (1-b)*((1-a)*field[k]+a*field[(k+1)&65535])
         + b*((1-a)*field[(k+256)&65535]+a*field[(k+257)&65535]);
  }

  // Blend squared heights before taking the root to keep rounded silhouettes.
  mask.fill(-1e5);
  function lump(x,y,rx,ry,angle,z,blend) {
    const r = max(rx,ry)+24, a=cos(angle), b=sin(angle);
    for(let j=max(0,Math.floor((y+188-r)*scale));j<min(h,(y+188+r)*scale);j++) {
      const dy=j/scale-188-y;
      for(let i=max(0,Math.floor((x+210-r)*scale));i<min(w,(x+210+r)*scale);i++) {
        const dx=i/scale-210-x, u=(dx*a+dy*b)/rx, v=(dy*a-dx*b)/ry;
        const prev=mask[j*w+i], next=z*z*(1-u*u-v*v);
        const k=max(0,blend-Math.abs(next-prev));
        mask[j*w+i]=max(prev,next)+k*k/(4*blend);
      }
    }
  }
  lump(0,-4,121,113,-.1,88,2000);
  lump(-57,-94,48,81,-.42,54,4000);
  lump(54,-85,51,73,.56,52,3700);
  lump(114,-6,79,44,.24,49,3600);
  lump(75,77,50,77,-.62,50,3400);
  lump(-37,90,55,67,.51,50,3600);
  lump(-114,18,78,48,-.32,51,3500);

  // Small pressed hollows and elongated tool marks.
  for(let k=0;k<660;k++) {
    const cx=random()*w, cy=random()*h, r=2+random()**4*40, strength=random()**2*r*.069;
    const tilt=random()*2-1;
    for(let j=max(0,Math.floor(cy-r));j<min(h,cy+r);j++) {
      for(let i=max(0,Math.floor(cx-r*2));i<min(w,cx+r*2);i++) {
        const u=(j-cy)/r, v=(i-cx)/r+tilt*u;
        const d=max(0,1-u*u-v*v);
        relief[j*w+i]-=strength*d*d;
      }
    }
  }

  // Different pads leave broken, slightly dragged loops in local patches.
  for(const [x,y,angle,r] of [[-54,-140,-.4,34],[138,-8,-1,36],[-134,32,.75,43],
      [73,87,-.9,39],[-36,103,.6,38],[39,-107,.8,28],[-62,39,-.5,33],[91,4,.6,29]]) {
    for(let j=max(0,Math.floor((y+188-r*1.4)*scale));j<min(h,(y+188+r*1.4)*scale);j++) {
      for(let i=max(0,Math.floor((x+210-r*1.4)*scale));i<min(w,(x+210+r*1.4)*scale);i++) {
        const dx=i/scale-210-x,dy=j/scale-188-y;
        const u=dx*cos(angle)+dy*sin(angle),v=dy*cos(angle)-dx*sin(angle);
        const d=hypot(u+.012*v*v, .66*v)+.36*noise(u/6,v/6);
        relief[j*w+i]+= .194*max(0,1-(d/r)**2)*sin(2.52*d+.025*v);
      }
    }
  }

  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const k=j*w+i;
    if(mask[k]<-620) continue;
    const x=i/scale,y=j/scale, n=noise(x/21,y/21), f=noise(x/6,y/6);
    mask[k]+=n*590+f*160+noise(x,y)*56;
    relief[k]+=sqrt(max(0,mask[k])) + 3.4*n+.77*f+.136*noise(x/2,y/2)+.046*noise(i*.82,j*.82);
  }
  // Raking softbox, warm light transmitted at thin edges, cold bounce on the underside.
  for(let k=w;k<w*(h-1);k++) {
    if(mask[k]<=0) continue;
    const x=(relief[k-1]-relief[k+1])*scale*.5, y=(relief[k-w]-relief[k+w])*scale*.5;
    const z=1/sqrt(1+x*x+y*y);
    const light=(-.48*x-.73*y+.51)*z, top=max(0,light);
    const shine=max(0,(-.29*x-.43*y+.85)*z);
    const gloss=shine**22*38 + shine**85*19;
    const edge=max(0,1-z)**3, bounce=max(0,y*z);
    const d=.38+.68*top+.23*light, grain=(random()-.5)*14;
    pixels.data[4*k]=67+189*d+gloss+edge*90+grain;
    pixels.data[4*k+1]=6+56*d*d+gloss*1.35+edge*56+grain;
    pixels.data[4*k+2]=17+16*d+gloss*.85+edge*29+bounce*31+grain;
    pixels.data[4*k+3]=min(255,mask[k]*6);
  }
  ctx.putImageData(pixels,0,0);
  return surface;
}
