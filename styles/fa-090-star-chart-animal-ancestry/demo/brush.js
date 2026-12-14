// All coordinates are in the 900 by 1600 drawing space.
const Studio = (() => {
  'use strict';
  const W = 900, H = 1600, S = 1.5, TAU = Math.PI * 2;
  const {sin, cos, floor, sqrt, abs, min, max} = Math;
  const sat = t => t < 0 ? 0 : t > 1 ? 1 : t;
  const mix = (a,b,t) => a + (b-a)*t;
  const ease = t => t*t*(3-2*t);
  const ramp = (a,b,x) => ease(sat((x-a)/(b-a)));
  let state = 90;
  function seed(s) { state = s | 0; }
  function rand() {
    let x = state;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    state = x;
    return (x >>> 0) / 4294967296;
  }
  const range = (a,b) => a + (b-a)*rand();
  const lattice = new Float32Array(65536);
  for (let i=0;i<lattice.length;i++) lattice[i] = 2*rand()-1;
  function grain(x,y) {
    const a = floor(x), b = floor(y), u = ease(x-a), v = ease(y-b);
    const j = a + b*257;
    return mix(mix(lattice[j&65535],lattice[(j+1)&65535],u),
               mix(lattice[(j+257)&65535],lattice[(j+258)&65535],u),v);
  }
  const byte = n => n < 0 ? 0 : n > 255 ? 255 : n | 0;
  const rgb = (r,g,b) => 'rgb('+byte(r)+','+byte(g)+','+byte(b)+')';
  function tint(hex) {
    const n = parseInt(hex,16);
    return [(n>>16)&255,(n>>8)&255,n&255];
  }
  function sheet(x=0,y=0,w=W,h=H,s=S) {
    const el = document.createElement('canvas');
    el.width = Math.ceil(w*s); el.height = Math.ceil(h*s);
    const c = el.getContext('2d');
    c.setTransform(s,0,0,s,-x*s,-y*s);
    c.box = [x,y,w,h];
    c.lineJoin='round'; c.lineCap='round';
    return c;
  }
  function stamp(c,layer,opacity=1) {
    if (opacity<=0) return;
    c.globalAlpha = min(1,opacity);
    c.drawImage(layer.canvas,...layer.box);
    c.globalAlpha = 1;
  }
  const path = d => typeof d==='string' ? new Path2D(d) : d;
  function fill(c,d,color,a=1) {
    c.fillStyle=color; c.globalAlpha=sat(a); c.fill(path(d)); c.globalAlpha=1;
  }
  function line(c,d,color,width=1,a=1) {
    c.strokeStyle=color; c.lineWidth=width; c.globalAlpha=sat(a);
    c.stroke(path(d)); c.globalAlpha=1;
  }
  function oval(c,x,y,rx,ry,color,alpha=1,tilt=0) {
    c.fillStyle=color; c.globalAlpha=sat(alpha);
    c.beginPath(); c.ellipse(x,y,rx,ry,tilt,0,TAU); c.fill(); c.globalAlpha=1;
  }
  function glow(c,x,y,rx,ry,col,alpha,angle=0) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col); g.addColorStop(0.52,col+'88'); g.addColorStop(1,col+'00');
    c.globalAlpha=sat(alpha); c.fillStyle=g; c.fillRect(-1,-1,2,2); c.restore();
  }
  function gradient(c,x,y,X,Y,...colors) {
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  // A single pointed, slightly asymmetric brush mark. Bend is measured across the chord.
  function stroke(c,x,y,dx,dy,bend,width,color,alpha=1) {
    const k=1/(sqrt(dx*dx+dy*dy)||1), nx=-dy*k, ny=dx*k;
    const mx=x+dx*.44+nx*bend, my=y+dy*.44+ny*bend;
    c.beginPath(); c.moveTo(x-nx*width*.23,y-ny*width*.23);
    c.quadraticCurveTo(mx-nx*width*.78,my-ny*width*.78,x+dx,y+dy);
    c.quadraticCurveTo(mx+nx*width*.78,my+ny*width*.78,x+nx*width*.23,y+ny*width*.23);
    c.closePath(); c.fillStyle=color; c.globalAlpha=sat(alpha); c.fill();
  }
  function bez(p,t) {
    const v=1-t,a=v*v*v,b=3*t*v*v,d=3*v*t*t,e=t*t*t;
    return [p[0]*a+p[2]*b+p[4]*d+p[6]*e, p[1]*a+p[3]*b+p[5]*d+p[7]*e];
  }
  // Flatten our own absolute cubic outlines for scanline seeding of bristles.
  function outline(d) {
    const points=[], tokens=d.match(/[MLQCZ]|-?(?:\d*\.)?\d+/g);
    let i=0,x=0,y=0;
    const n=()=>Number(tokens[i++]);
    while (i<tokens.length) {
      const op=tokens[i++];
      if(op==='Z') break;
      if(op==='M'||op==='L') { x=n(); y=n(); points.push([x,y]); continue; }
      if(op!=='C' && op!=='Q') throw new Error('Outline requires absolute segments');
      const ax=n(),ay=n(),bx=n(),by=n();
      const p = op==='Q' ? [x,y,(x+2*ax)/3,(y+2*ay)/3,(bx+2*ax)/3,(by+2*ay)/3,bx,by]
        : [x,y,ax,ay,bx,by,n(),n()];
      const count=Math.ceil((Math.hypot(ax-x,ay-y)+Math.hypot(bx-ax,by-ay)+Math.hypot(p[6]-bx,p[7]-by))/4)+3;
      for(let j=1;j<=count;j++) points.push(bez(p,j/count));
      x=p[6]; y=p[7];
    }
    return points;
  }
  function spans(points,y) {
    const xs=[];
    for(let a=points.length-1,b=0;b<points.length;a=b++) {
      const p=points[a], q=points[b];
      if((p[1]>y)!==(q[1]>y)) xs.push(p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]));
    }
    return xs.sort((a,b)=>a-b);
  }
  return {W,H,S,TAU,sat,mix,ease,ramp,seed,rand,range,grain,rgb,tint,sheet,stamp,path,
          fill,line,oval,glow,gradient,stroke,bez,outline,spans};
})();
