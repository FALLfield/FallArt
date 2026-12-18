// The needle works directly on the pixels of the print. Every crossing
// occludes the previous stroke, including the shadow of its raised centre.
const pixels = photo.data;
const paper = layer();
paper.putImageData(photo,0,0);
const original = new Uint8ClampedArray(pixels);
const floss = {
  claret:[160,41,24], vermilion:[235,65,25], coral:[255,109,49],
  honey:[255,179,28], lemon:[255,220,76], shell:[231,202,161],
  milk:[255,245,213], ink:[29,42,49], cobalt:[42,95,184],
  lake:[27,110,122], jade:[42,148,140], mist:[140,202,194],
  pine:[19,71,76], sky:[90,175,202]
};
function dye(i,r,g,b,t) {
  pixels[i]+=t*(r-pixels[i]);
  pixels[i+1]+=t*(g-pixels[i+1]);
  pixels[i+2]+=t*(b-pixels[i+2]);
}
function puncture(x,y,r) {
  for(let j=floor(y-r*2);j<y+r*2;j++) for(let i=floor(x-r*2);i<x+r*2;i++) {
    const u=(i-x)/r, v=(j-y)/r, d=sqrt(u*u+v*v);
    const k=(j*W+i)*4;
    dye(k,255,231,200,.35*sat(u+v)*ramp(1.65,.85,d));
    dye(k,13,12,14,.68*ramp(1.08,.25,d));
  }
}
const queue=[];
function stitch(t,x,y,X,Y,width,name) {
  if(min(x,X)<53 || max(x,X)>W-53 || min(y,Y)<54 || max(y,Y)>H-54) return;
  queue.push({t,x,y,X,Y,r:width*.5,color:floss[name],phase:rand()*tau,bow:jitter()});
}
function sew({x,y,X,Y,r,color,phase,bow}) {
  const dx=X-x, dy=Y-y, len=Math.hypot(dx,dy);
  const a=dx/len, b=dy/len, [red,green,blue]=color;
  const x0=floor(min(x,X)-12), x1=max(x,X)+13;
  const y0=floor(min(y,Y)-12), y1=max(y,Y)+13;
  const tilt=a*.83-b*.55;
  puncture(x,y,r*.79);
  puncture(X,Y,r*.79);
  for(let j=y0;j<y1;j++) for(let i=x0;i<x1;i++) {
    const k=(j*W+i)*4;
    const u=a*(i-x)+b*(j-y), v=a*(j-y)-b*(i-x);
    const arch=sat(4*u*(len-u)/(len*len));
    const h=bow*arch-.28*sin(u*.38+phase);
    const radius=r*(.62+.4*sqrt(arch)+.056*sin(.81*u+phase));
    const s=u-(1.5*a+2.8*b)*arch;
    const d=abs(v-h-(2.8*a-1.5*b)*arch);
    if(s>0 && s<len) {
      const shadow=.32*ramp(radius+2.8,radius-1,d)+.13*ramp(radius+6,radius,d);
      dye(k,14,8,12,shadow);
    }
    if(u<0 || u>len) continue;
    const z=(v-h)/radius;
    const w=u*.68+z*2.6+phase;
    const fuzz=n(i*.73,j*.73);
    const coverage=sat(radius*(1-abs(z))+.48+1.1*fuzz+.12*cos(w));
    if(!coverage) continue;
    const normal=sqrt(sat(1-z*z));
    const filament=.101*sin(14*z+2.1*sin(.52*u+phase)+phase)+.093*fuzz;
    const groove=.087*cos(w)+.03*cos(2*w);
    const l=(.62+.36*normal-.21*tilt*z+groove+filament)*(.79+.22*sqrt(arch));
    const shine=32*sat(normal-.4*tilt*z)*sat(.64+groove*2.8+filament*4)*arch;
    dye(k,l*red+shine,l*green+shine,l*blue+shine,coverage);
  }
}
function cross(t,x,y,size,color) {
  const w=size*(.424+.023*jitter()), h=size*.5;
  stitch(t,x-h+jitter(),y+h,x+h,y-h+jitter(),w,color);
  stitch(t+.027,x-h,y-h+jitter(),x+h+jitter(),y+h,w*1.04,color);
}
function sample(x,y) {
  const i=(floor(y)*W+floor(x))*4;
  const r=original[i], g=original[i+1], b=original[i+2];
  if(r>g*1.45) return g<55?'claret':g<90?'vermilion':g<125?'coral':'honey';
  if(g>140 && r>b) return r>215?'milk':'shell';
  if(r>g || g<51) return 'ink';
  return g<81?'pine':g<109?'lake':g<152?'jade':'mist';
}
function scales() {
  for(let y=514;y<1420;y+=19) for(let x=198;x<933;x+=19) {
    const q=(y-960)*cos(angle)-(x-540)*sin(angle);
    if(q< -344 || q>315) continue;
    const p=(x-540)*cos(angle)+(y-960)*sin(angle)-spine(q);
    const d=abs(p)-girth(q);
    const m=q-.48*p;
    const fill=ramp(-308,-202,m)*ramp(263,190,m);
    const prob=fill*ramp(22,1,d)+.22*ramp(187,12,d)*ramp(-360,-215,m);
    if(rand()>prob) continue;
    const color=sample(x,y);
    const order=1.02+(m+310)*.008+.0013*p;
    cross(max(.95,order+.15*jitter()+max(0,d)*.009),x+jitter(),y+jitter(),19,color);
  }
}

// Broken arcs of running stitch. Occasional satin stitches cross two courses.
function current(id,delta,from,to,colors,start,end,thickness,step=30) {
  const [cx,cy,ratio,base]=rings[id], R=base+delta;
  const count=Math.ceil(abs(to-from)*R/step);
  function point(t,dr) {
    const a=mix(from,to,t), r=R+dr+5*sin(5*a+id)+3*sin(8*a);
    return [cx+cos(a)*r+jitter(),cy+ratio*sin(a)*r+jitter()];
  }
  for(let i=0;i<count;i++) {
    const t=i/count, at=mix(start,end,t);
    const c=colors[min(colors.length-1,floor(sat(t+.048*jitter())*colors.length))];
    const strands=1+floor(thickness*sin(PI*t)**.72);
    for(let s=0;s<strands;s++) {
      const d=6.8*s;
      const l=t+.23*s/count;
      stitch(at+.061*s,...point(l,d),...point(l+1/count,d),6.4+.55*jitter(),c);
    }
    if(rand()<.61) {
      const [x,y]=point(t,24+rand()*77+strands*5);
      cross(at+.23,x,y,15,rand()<.67?sample(x,y):c);
    }
  }
}
function silk(from,to,bend,colors,start,duration,rows) {
  const [ax,ay]=from, [bx,by]=to;
  const count=Math.ceil(Math.hypot(ax-bx,ay-by)/42);
  function pos(t,k) {
    const u=1-t, wave=sin(t*PI);
    return [u*u*ax+2*u*t*bend[0]+t*t*bx+k*(.22+.78*wave)+jitter(),
            u*u*ay+2*u*t*bend[1]+t*t*by+k*.42+jitter()];
  }
  for(let row=0;row<rows;row++) {
    const k=6*(row-(rows-1)*.5);
    for(let i=0;i<count;i++) {
      const t=i/count;
      stitch(start+duration*t+.08*row,...pos(t,k),...pos(t+1/count,k),
             5.9+.44*jitter(),colors[row%colors.length]);
    }
  }
}
scales();
current(0,-6,3.99,7.18,['mist','milk','lemon','honey'],.85,2.5,3);
current(0,48,6.98,3.31,['vermilion','coral','honey','milk','mist'],1.81,4.38,4);
current(0,100,3.01,5.56,['lake','sky','cobalt','lake','mist'],3.28,5.4,2);
current(0,157,4.85,3.6,['milk','lemon','honey'],3.76,5.29,1);
current(2,0,1.28,5.21,['jade','mist','milk'],5,6.2,1,22);
current(2,56,-1,2.57,['honey','coral','vermilion','honey'],5.31,6.92,2,25);
current(2,107,.35,-1.9,['cobalt','sky','mist'],6.4,7.3,1);
current(1,-52,4.34,1,['lemon','milk','sky'],5.11,6.39,2);
current(1,0,5.1,8.16,['honey','coral','vermilion','coral','honey','milk'],5.28,7.48,4);
current(1,53,5.14,2.27,['jade','sky','mist','milk','lemon'],6.41,8.06,3);
current(1,103,1.38,-.83,['mist','lake','cobalt','sky'],7.07,8.63,3);
current(1,158,-.22,1.83,['lemon','honey','coral','vermilion'],7.75,9,2);
silk([733,779],[672,1021],[820,902],['honey','milk','lemon','coral'],3,1.46,4);
silk([738,841],[641,1036],[771,946],['milk','shell'],3.22,1.6,2);
silk([490,666],[337,797],[391,605],['coral','honey','milk'],2.74,1.22,3);
silk([436,1267],[209,1559],[300,1368],['honey','milk','coral','vermilion'],5.62,2,5);
silk([450,1280],[433,1637],[397,1455],['shell','lemon','milk','honey'],5.85,2,4);
// Satin bars fan out across the pale tips of the two fins.
for(let i=0;i<19;i++) {
  const t=i/18, len=13+47*sin(t*PI);
  const x=343+58*t, y=790+51*t;
  stitch(3.44+.055*i,x+jitter(),y+jitter(),x+len*.67,y-len,5.5,
         t<.3?'honey':t<.55?'lemon':'milk');
  const u=659+93*t, v=1032-32*t-22*t*t;
  stitch(4.07+.07*i,u,v,u+len*.27+jitter(),v-len,5.9,
         t<.15?'coral':t<.4?'honey':t<.6?'lemon':'milk');
}
queue.sort((a,b)=>a.t-b.t);

let next=0, lastTime=0;
const start=performance.now();
function frame(now) {
  const t=((now-start)/1000)%12;
  if(t<lastTime && next) {
    pixels.set(original);
    ctx.putImageData(photo,0,0);
    next=0;
  }
  lastTime=t;
  const prev=next;
  while(next<queue.length && queue[next].t<=t) sew(queue[next++]);
  if(prev!==next) ctx.putImageData(photo,0,0);
  if(t>10.62) {
    ctx.putImageData(photo,0,0);
    ctx.globalAlpha=ramp(10.62,11.97,t);
    ctx.drawImage(paper.canvas,0,0);
    ctx.globalAlpha=1;
  }
  if(!still) requestAnimationFrame(frame);
}
// Paint the completed work immediately while the shared clock advances
// offscreen for reduced motion. Explicit seek times still have priority.
const still=matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !(new URLSearchParams(location.search).get('t') || '').trim();
if(still) frame(start+1000*Number(document.documentElement.dataset.reducedMotionT));
else requestAnimationFrame(frame);
