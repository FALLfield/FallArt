'use strict';
const {PI, cos, sin, exp, abs, sqrt, floor, min, max, pow} = Math;
const tau = PI*2;
const clamp = x => max(0,min(1,x));
const mix = (a,b,x) => a+(b-a)*x;
function sequence(seed) {
  return () => ((seed = (Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296);
}
function layer(w,h=w) {
  const el = document.createElement('canvas');
  el.width=w; el.height=h;
  return el.getContext('2d');
}
const field = Float32Array.from({length:65536},sequence(155));
function noise(x,y) {
  const ix=floor(x), iy=floor(y), a=ix&255, b=(ix+1)&255;
  const u=(iy&255)<<8, v=((iy+1)&255)<<8;
  x-=ix; y-=iy;
  x*=x*(3-2*x); y*=y*(3-2*y);
  return mix(mix(field[u+a],field[u+b],x),mix(field[v+a],field[v+b],x),y)-.5;
}
function rock(x,y) {
  let sum=0, a=1;
  for(let i=0;i<7;i++) {
    sum+=a*noise(x,y);
    const t=1.84*x+1.09*y;
    y=1.84*y-1.09*x+13; x=t; a*=.58;
  }
  return sum;
}
function flare(c,x,y,size) {
  c.save(); c.translate(x,y); c.scale(size,size);
  const glow=c.createRadialGradient(0,0,0,0,0,1);
  ['#fff','#e0edff88','#adcbff23','#96bcff00'].forEach((color,i)=>glow.addColorStop([0,.085,.32,1][i],color));
  c.fillStyle=glow; c.fillRect(-1,-1,2,2);
  c.fillStyle='#fff';
  for(let i=0;i<4;i++) {
    c.rotate(PI/2);
    c.beginPath(); c.moveTo(-.025,0); c.lineTo(0,i%2?.72:1.45); c.lineTo(.025,0); c.fill();
  }
  c.restore();
}

// Inverse stereographic projection. The same valley widens at its mouth
// and curls back around the edge of the spherical image.
function landscape() {
  const N=1240, c=layer(N), rng=sequence(988), im=c.createImageData(N,N);
  const rim=new Float32Array(N*5);
  for(let i=0;i<N;i++) {
    const x=(i-N/2)/500;
    for(let k=0;k<5;k++) {
      const d=abs(x+.095-.047*k);
      rim[i*5+k]=.072+.09*k-d*(.92-.124*k+rock(x*5,11*k+3)*.69)-x*.145;
    }
  }
  for(let j=0,p=0;j<N;j++) {
    const y=(j-N/2)/500;
    for(let i=0;i<N;i++,p+=4) {
      const x=(i-N/2)/500, r2=x*x+y*y;
      if(r2>1.49) continue;
      const z=1-.68*r2, u=x/(1+.52*r2), v=y/(1+.52*r2);
      // A folded lane of dust crosses the zenith. Different angular
      // frequencies break the lane into knots and narrow dark rifts.
      const f=rock(u*5+2,v*6+4);
      const l=u+.09+.51*v-.48*v*v+f*.166;
      const fine=rock(u*20+f*.72,v*19);
      const dust=exp(-abs(l)*4.3);
      let light=11+93*dust+110*(f+.53*fine)*(.4+dust)+183*exp(-abs(l+.07*fine)*14);
      light+=135*exp(-abs(l-.104)*32)*(1+fine)-200*exp(-abs(l+.02+fine*.047)*45);
      const d=abs(x+.085);
      // Successive escarpments expose different facets to the white sun.
      for(let k=0;k<5;k++) {
        const h=y-.12*z-rim[i*5+k];
        if(h<0) continue;
        const s=(x+.11)/(1+.85*y)+.022*f;
        const seams=rock(s*32+19*k,y*4+f*.15);
        const fault=abs(seams+.32*fine);
        light=116-23*k+32*f+14*fine+105*exp(-h*39)
          + (100*fine+122*seams+105*exp(-fault*17))*exp(-3*h);
      }
      const depth=y-.14*z-.26*d*d-.048*f;
      if(depth>0) {
        const a=(x+.09)/(depth+.045), b=1/(depth+.06);
        const ripples=rock(2*a,4*b);
        const path=exp(-abs(a+.21+.7*f)*2.7);
        light=23+41*f+78*ripples+(1+f+fine)*36
          +path*245*(.8+ripples)-25*depth;
        if(abs(noise(a*17,b*3))<.014) light+=105;
      }
      const sx=x+.09, sy=y-.105;
      light+=210*exp(-sqrt(sx*sx+sy*sy)*7)+100*exp(-abs(sy)*50-abs(sx)*6);
      // Stochastic halftone, with larger grains near the viewer.
      const grain=rng();
      let val=light*(.09+.39*grain)+(grain<light/330 ? 93+120*rng() : 0);
      if(rng()<.009) val+=rng()*180;
      im.data[p]=val*.91; im.data[p+1]=val*.955; im.data[p+2]=val*1.075; im.data[p+3]=255;
    }
  }
  c.putImageData(im,0,0);
  c.translate(N/2,N/2);
  for(let i=0;i<4600;i++) {
    const x=(rng()-.5)*1200, y=(rng()-.5)*1200;
    const s=.38+pow(rng(),9)*1.87;
    if(y<10-abs(x)*.57 && s>2.21 && rng()<.12) flare(c,x,y,4+10*rng());
    c.fillStyle='rgba(245,250,255,'+(.22+.78*rng())+')';
    c.beginPath(); c.arc(x,y,s,0,tau); c.fill();
  }
  flare(c,-45,52,82);
  // Sparse foreground samples trace the projection of a receding grid.
  for (let j=0;j<115;j++) {
    const z=1/(1+j*.068);
    for (let i=-380;i<380;i++) {
      const x=(i+.45*rng())*.021*z;
      if(abs(x)>1.24) continue;
      const y=(.159+z+.25*x*x+.008*rng()+.054*noise(x*7,z*13))/(1+.45*x*x);
      const v=clamp(.35+noise(x*5,z*14)+noise(x*23,z*43));
      if (v<.22 || rng()<.23) continue;
      c.fillStyle='rgba(228,237,255,'+v*.75+')';
      c.beginPath(); c.arc(500*x-39,500*y,.28+2.9*z*rng(),0,tau); c.fill();
    }
  }
  // Loose stellar associations on the near and far banks of the lane.
  for (const [cx,cy,n] of [[-243,-248,760],[242,-122,500],[82,-315,360],[-201,100,210]]) {
    for(let i=0;i<n;i++) {
      const a=rng()*tau, d=pow(rng(),1.7)*78, x=cos(a)*d, y=sin(a)*d*.46;
      c.fillStyle='rgba(245,250,255,'+(.23+rng()*.77)+')';
      c.beginPath(); c.arc(cx+x,cy+y-.24*x,.36+pow(rng(),6)*3,0,tau); c.fill();
    }
    flare(c,cx,cy,13);
  }
  return c.canvas;
}
