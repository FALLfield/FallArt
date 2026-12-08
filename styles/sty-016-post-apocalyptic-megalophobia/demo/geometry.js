"use strict";

const TAU = 2 * Math.PI;
const add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const mul = (a, k) => [a[0]*k, a[1]*k, a[2]*k];
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a, 1/(Math.hypot(...a) || 1));
const mix = (a,b,t) => a+(b-a)*t;
const clamp = (x, lo=0, hi=1) => Math.max(lo,Math.min(hi,x));
function randomStream(seed) {
  return function () {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function basis(axis) {
  const ref = Math.abs(axis[1]) > .91 ? [0,0,1] : [0,1,0];
  const u = unit(cross(ref,axis));
  return [u,unit(cross(axis,u))];
}
class Mesh {
  constructor(seed) { this.tris=[]; this.random=randomStream(seed); }
  rand(lo=0,hi=1) { return mix(lo,hi,this.random()); }
  face(pts, material, tone=1, curved=null) {
    const n = unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
    for (let i=2;i<pts.length;i++) {
      this.tris.push({a:pts[0],b:pts[i-1],c:pts[i],n,material,tone,curved});
    }
  }
  block(c, u, v, w, mat, tone=1) {
    const p=[];
    for(let i=0;i<8;i++) p.push(add(add(add(c,mul(u,i&1?1:-1)),mul(v,i&2?1:-1)),mul(w,i&4?1:-1)));
    for(const f of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]]) {
      this.face(f.map(i=>p[i]),mat,tone);
    }
  }
  box(x,y,z,w,h,d,mat,tone=1) {
    this.block([x,y,z],[w/2,0,0],[0,h/2,0],[0,0,d/2],mat,tone);
  }
  beam(a,b,w,h,mat,tone=1) {
    const d=sub(b,a), [u,v]=basis(unit(d));
    this.block(mul(add(a,b),.5),mul(u,w/2),mul(v,h/2),mul(d,.5),mat,tone);
  }
  tube(a,b,r,mat,sides=16,rEnd=r,caps=true,tone=1) {
    const axis=unit(sub(b,a)), [u,v]=basis(axis), lo=[], hi=[];
    const smooth = sides>=12 && r===rEnd ? {a,axis} : null;
    for(let i=0;i<sides;i++){
      const angle=TAU*i/sides, d=add(mul(u,Math.cos(angle)),mul(v,Math.sin(angle)));
      lo.push(add(a,mul(d,r))); hi.push(add(b,mul(d,rEnd)));
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      this.face([lo[i],lo[j],hi[j],hi[i]],mat,tone,smooth);
    }
    if(caps){this.face(lo,mat,tone); this.face(hi,mat,tone);}
  }
  // A swept path keeps the outer and inner radii continuous around a bend.
  sweep(points,r,mat,sides=12,tone=1) {
    let last, u;
    for(let i=0;i<points.length;i++){
      const tangent=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
      u = u ? unit(sub(u,mul(tangent,dot(u,tangent)))) : basis(tangent)[0];
      const v=unit(cross(tangent,u));
      const ring=Array.from({length:sides},(_,j)=>add(points[i],add(mul(u,r*Math.cos(TAU*j/sides)),mul(v,r*Math.sin(TAU*j/sides)))));
      if(last) for(let j=0;j<sides;j++){const k=(j+1)%sides;this.face([last[j],last[k],ring[k],ring[j]],mat,tone);}
      last=ring;
    }
  }
  wire(a,b,sag,r=.014,mat="wire",side=0) {
    const pts=Array.from({length:19},(_,i)=>{
      const t=i/18, bend=4*t*(1-t);
      return [mix(a[0],b[0],t)+side*bend,mix(a[1],b[1],t)-sag*bend,mix(a[2],b[2],t)];
    });
    this.sweep(pts,r,mat,5);
  }
  debris(x,y,z,size,mat,tone=1) {
    const n=Math.floor(this.rand(4,8)), lo=[],hi=[], phase=this.rand(0,TAU);
    const sx=size*this.rand(.7,1.6), sz=size*this.rand(.45,1.15), h=size*this.rand(.35,.91);
    for(let i=0;i<n;i++) {
      const a=phase+TAU*(i+this.rand(-.18,.18))/n, k=this.rand(.72,1.16);
      const dx=Math.cos(a)*sx*k, dz=Math.sin(a)*sz*k;
      lo.push([x+dx,y,z+dz]);
      hi.push([x+dx*.8+size*.12,y+h*this.rand(.28,1.15),z+dz*.82]);
    }
    const peak=[x+.12*sx,y+h*1.2,z-.09*sz];
    for(let i=0;i<n;i++){const j=(i+1)%n;this.face([lo[i],lo[j],hi[j],hi[i]],mat,tone);this.face([hi[i],hi[j],peak],mat,tone);}
  }
}

