"use strict";
// World units on the film gate. Every layer, including the lens pass, samples the same clock.
const W = 900, H = 1600, film = document.querySelector('canvas');
const rawTime = (new URLSearchParams(location.search).get('t') || '').trim();
const timeValue = parseFloat(rawTime);
const stopAt = rawTime ? (Number.isFinite(timeValue) && timeValue>=0 ? timeValue : null) :
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ?
  +document.documentElement.dataset.reducedMotionT : null;
const still = stopAt !== null;
const dpi = still ? 1.2 : .9;
film.width = W*dpi; film.height = H*dpi;
const c = film.getContext('2d',{alpha:false});
const PI = Math.PI, TAU = PI*2, {sin,cos,abs,pow,min,max} = Math;
const sat = n=>max(0,min(1,n));
const smooth = (a,b,x)=>{const f=sat((x-a)/(b-a));return f*f*(3-2*f)};
function randomStream(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}
function sheet(w,h) {
  const cvs=document.createElement('canvas');cvs.width=w;cvs.height=h;return cvs;
}
function pixelMap(size,proc) {
  const cv=sheet(size,size),ctx=cv.getContext('2d'),im=ctx.createImageData(size,size),r=randomStream(7269);
  for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k+=4){
    let g=proc(i,j,r);im.data[k]=g;im.data[k+1]=g;im.data[k+2]=g;im.data[k+3]=255;
  }
  ctx.putImageData(im,0,0);return cv;
}
function ramp(g,arr) {
  for(let k=0;k<arr.length;k++){
    let s=arr[k]; if(Array.isArray(s))g.addColorStop(s[0],s[1]);else g.addColorStop(k/(arr.length-1),s);
  }return g;
}
const lin=(x,y,u,v,...a)=>ramp(c.createLinearGradient(x,y,u,v),a);
const rad=(x,y,r,...a)=>ramp(c.createRadialGradient(x,y,0,x,y,r),a);
const path=p=>typeof p==='string'?new Path2D(p):p;
function fill(p,col) {c.fillStyle=col;c.fill(path(p))}
function line(p,col,w=1) {c.strokeStyle=col;c.lineWidth=w;c.stroke(path(p))}
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function el(x,y,rx,ry,col,theta=0){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,theta,0,TAU);c.fill();
}
function ring(x,y,rx,ry,col,w=1,theta=0){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(x,y,rx,ry,theta,0,TAU);c.stroke();
}
function at(x,y,angle=0,s=1,sy=s){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,sy)}
function end(){c.restore()}
function cut(p){c.save();c.clip(path(p))}
function opacity(a,mode='source-over'){c.save();c.globalAlpha*=sat(a);c.globalCompositeOperation=mode}
function fog(x,y,rx,ry,col,theta=0) {
  at(x,y,theta,rx,ry);box(-1,-1,2,2,rad(0,0,1,col,'rgba(0,0,0,0)'));end();
}
function glint(x,y,size,angle=0,col='#fffefa') {
  opacity(.72,'screen');fog(x,y,size,size,col);
  fog(x,y,size*2.5,size*.07,col,angle);end();
  el(x,y,size*.19,size*.047,col,angle);
}
function bolt(x,y,r,angle=0){
  at(x,y,angle,r); el(0,0,1.23,1.23,'#020305');el(0,0,1,1,lin(-.3,1,.4,-1,'#1d2025','#a4acb0','#17191b','#fff'));
  el(0,0,.57,.57,'#08090b');line('M-.35 .02L.36 -.1','#545b61',.15);end();
}
const grain=pixelMap(512,(i,j,r)=>128+55*(r()+r()+r()-1.5));
const concrete=pixelMap(512,(i,j,r)=>{
  let a=r()+r()+r()-1.5;
  return 127+45*a+sin(i*1.21+j*.27)*6+(r()>.987?(r()-.7)*260:0);
});
const twill=pixelMap(256,(i,j,r)=>{
  let u=i/8,v=j/8;
  const a=(Math.floor(u)-Math.floor(v)+32)%4;
  let x=a<2?u:v,y=a<2?v:u;
  return (a<2?85:141)+41*sin(PI*(x%1)) + 11*cos(6*PI*x) - 14*cos(PI*y*.5)+19*(r()-.5);
});
function surface(p,tex,a,scale,theta=0,stretch=1,blend='overlay') {
  cut(p);opacity(a,blend);c.rotate(theta);c.scale(scale,scale*stretch);
  c.fillStyle=c.createPattern(tex,'repeat');
  c.fillRect(-3200/scale,-3200/(scale*stretch),6400/scale,6400/(scale*stretch));end();end();
}
function weave(p,scale,angle,a=.58,str=1){
  surface(p,twill,a,scale,angle,str,'overlay');
}
function lacquer(p,paint,edge,width=1.3) {
  fill(p,paint);if(edge)line(p,edge,width);
}
function strut(d,w,shine='#989ea3'){
  line(d,'#030406',w);line(d,'#141619',w*.66);
  c.save();c.translate(0,-w*.31);line(d,shine,w*.104);c.restore();
}
const half=sheet(270,480),hc=half.getContext('2d');
const grainPattern=c.createPattern(grain,'repeat');
function finish(t,vignette=.6) {
  // Re-image only the hot reflections into a soft optical halo.
  hc.filter='none';hc.drawImage(film,0,0,270,480);
  opacity(.19,'screen');
  c.filter='blur(7px) brightness(67%) contrast(185%)';
  c.drawImage(half,0,0,W,H);end();
  box(0,0,W,H,rad(465,765,1000,[0,'#02040600'],[.42,'#02040700'],[1,'rgba(0,1,4,'+vignette+')']));
  opacity(.105,'overlay');c.scale(1/dpi,1/dpi);
  c.translate(-Math.floor(t*24)%11*31,-Math.floor(t*24)%13*23);
  box(0,0,film.width+512,film.height+512,grainPattern);end();
  opacity(.047,'soft-light');box(0,0,W,H,grainPattern);end();
}
