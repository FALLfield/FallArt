'use strict';

const TAU = Math.PI * 2;
const V = {
  add: (a,b) => a.map((n,i) => n+b[i]),
  sub: (a,b) => a.map((n,i) => n-b[i]),
  mul: (a,s) => a.map(n => n*s),
  dot: (a,b) => a.reduce((s,n,i) => s+n*b[i],0),
  cross: (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  unit: a => { const l = Math.hypot(...a) || 1; return a.map(n => n/l); }
};
const M = {
  eye: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
  translate: (x,y,z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1],
  rx: a => [1,0,0,0, 0,Math.cos(a),Math.sin(a),0, 0,-Math.sin(a),Math.cos(a),0, 0,0,0,1],
  ry: a => [Math.cos(a),0,-Math.sin(a),0, 0,1,0,0, Math.sin(a),0,Math.cos(a),0, 0,0,0,1],
  rz: a => [Math.cos(a),Math.sin(a),0,0, -Math.sin(a),Math.cos(a),0,0, 0,0,1,0, 0,0,0,1],
  product(a,b) {
    return b.map((_,i) => { const c = i-i%4, r=i%4;
      return a[r]*b[c]+a[r+4]*b[c+1]+a[r+8]*b[c+2]+a[r+12]*b[c+3];
    });
  },
  chain(...items) { return items.reduce(M.product); },
  pt(m,p,w=1) { return [0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[12+i]*w); },
  look(eye,aim) {
    const z=V.unit(V.sub(eye,aim)), x=V.unit(V.cross([0,1,0],z)), y=V.cross(z,x);
    return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,eye),-V.dot(y,eye),-V.dot(z,eye),1];
  },
  perspective(deg,ratio,near,far) {
    const f=1/Math.tan(deg*Math.PI/360);
    return [f/ratio,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  },
  ortho(r,near,far) { return [1/r,0,0,0, 0,1/r,0,0, 0,0,-2/(far-near),0, 0,0,-(far+near)/(far-near),1]; }
};

function seedRandom(seed) {
  return () => { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; };
}

// Each rigid group is uploaded once. The motion callback changes its local frame.
class Casting {
  constructor(move=null) { this.chunks=[]; this.count=0; this.blockSize=13*8192; this.frame=M.eye(); this.move=move; }
  at(x,y,z,rx,ry,rz,fn) {
    this.inFrame(M.chain(M.translate(x,y,z),M.rz(rz),M.ry(ry),M.rx(rx)),fn);
  }
  inFrame(m,fn) { const saved=this.frame; this.frame=M.product(saved,m); fn(); this.frame=saved; }
  vertex(p,n,mat,edge=0,uv=[0,0]) {
    return [...M.pt(this.frame,p), ...M.pt(this.frame,n,0), ...mat.rgb, mat.kind, edge, ...uv];
  }
  triangle(a,b,c) { for(const vertex of [a,b,c]){
      const offset=this.count*13%this.blockSize;
      if(offset===0) this.chunks.push(new Float32Array(this.blockSize));
      this.chunks[this.chunks.length-1].set(vertex,offset);
      this.count++;
    } }
  quad(a,b,c,d) { this.triangle(a,b,c); this.triangle(a,c,d); }

  // A closed cross section revolved about Y. Low-sided profiles give milled hexagons.
  lathe(x,y,z,profile,mat,count=48,faceted=false) {
    const circle=Array.from({length:count+1},(_,i)=>[Math.cos(TAU*i/count),Math.sin(TAU*i/count)]);
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1], b=profile[j], dy=b[0]-a[0], dr=b[1]-a[1];
      const len=Math.hypot(dy,dr);
      if(len===0) continue;
      const ring=(i,v,surface)=>{
        const c=circle[i], normal=[dy/len*surface[0],-dr/len,dy/len*surface[1]];
        return this.vertex([x+v[1]*c[0],y+v[0],z+v[1]*c[1]],normal,mat,v[2] || 0);
      };
      for(let i=0;i<count;i++){
        const flat=faceted ? V.unit(V.add(circle[i],circle[i+1])) : null;
        this.quad(ring(i,a,flat||circle[i]),ring(i,b,flat||circle[i]),ring(i+1,b,flat||circle[i+1]),ring(i+1,a,flat||circle[i+1]));
      }
    }
  }
  cyl(x,y,z,r,h,mat,count=40,b=.012) {
    b=Math.min(b,r*.25,h*.27);
    this.lathe(x,y,z,[[-h/2,0],[-h/2,r-b,.8],[-h/2+b,r,.7],[h/2-b,r,.45],[h/2,r-b,1],[h/2,0]],mat,count,count<=8);
  }
  disc(x,y,z,r,h,mat,count=48,b=.012) {
    this.at(x,y,z,Math.PI/2,0,0,()=>this.cyl(0,0,0,r,h,mat,count,b));
  }
  box(x,y,z,w,h,d,mat,rad=.04,bevel=.018){
    const r=Math.max(.0001,Math.min(rad,w*.49,h*.49)), b=Math.min(d*.3,w*.09,h*.09,bevel,r*.85);
    const loop=(inset,depth,side,front)=>{
      const points=[];
      for(let k=0;k<4;k++){
        const cx=(k===0||k===3 ? 1:-1)*(w/2-r), cy=(k<2 ? 1:-1)*(h/2-r);
        for(let i=0;i<=5;i++){
          const a=(k+i/5)*Math.PI/2, c=Math.cos(a), s=Math.sin(a);
          points.push(this.vertex([x+cx+c*(r-inset),y+cy+s*(r-inset),z+depth],V.unit([side*c,side*s,front]),mat,front&&side?.95:0));
        }
      }
      return points;
    };
    // Face and bevel rings have independent normals for a crisp machined lip.
    const front=loop(b,d/2,0,1), back=loop(b,-d/2,0,-1);
    const f1=loop(b,d/2,.45,1), f2=loop(0,d/2-b,1,.3), b1=loop(0,-d/2+b,1,-.3), b2=loop(b,-d/2,.45,-1);
    const cr=this.vertex([x,y,z+d/2],[0,0,1],mat), cb=this.vertex([x,y,z-d/2],[0,0,-1],mat);
    for(let i=0;i<front.length;i++){
      const n=(i+1)%front.length;
      this.triangle(cr,front[i],front[n]); this.triangle(cb,back[n],back[i]);
      this.quad(f1[i],f2[i],f2[n],f1[n]); this.quad(f2[i],b1[i],b1[n],f2[n]); this.quad(b1[i],b2[i],b2[n],b1[n]);
    }
  }
  tube(points,r,mat,count=12) {
    const rings=[]; let previous;
    for(let i=0;i<points.length;i++){
      const dir=V.unit(V.sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
      let u=previous ? V.sub(previous,V.mul(dir,V.dot(previous,dir))) : V.cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0]);
      u=V.unit(u); const v=V.cross(dir,u); previous=u;
      const ring=[];
      for(let j=0;j<count;j++){
        const a=j*TAU/count, n=V.add(V.mul(u,Math.cos(a)),V.mul(v,Math.sin(a)));
        ring.push(this.vertex(V.add(points[i],V.mul(n,typeof r==='number'?r:r[i])),n,mat));
      }
      rings.push(ring);
    }
    for(let i=1;i<rings.length;i++) for(let j=0;j<count;j++){
      const k=(j+1)%count;
      this.quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k]);
    }
  }
  pipe(points,r,mat,steps=8,sides=16) {
    const path=[];
    for(let i=0;i<points.length-1;i++){
      const a=points[Math.max(0,i-1)], b=points[i], c=points[i+1], d=points[Math.min(i+2,points.length-1)];
      for(let j=0;j<steps;j++){
        const t=j/steps;
        path.push(b.map((v,k)=>.5*((2*v)+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t)));
      }
    }
    path.push(points[points.length-1]); this.tube(path,r,mat,sides);
  }
  // Planar connecting rods and spokes, with a rolled highlight along the edge.
  blade(points,depth,mat,bevel=.025) {
    const center=points.reduce((p,q)=>V.add(p,q),[0,0]).map(x=>x/points.length);
    const inset=points.map(p=>V.add(p,V.mul(V.unit(V.sub(center,p)),bevel)));
    for(let j=0;j<points.length;j++){
      const k=(j+1)%points.length, p=points[j],q=points[k],a=inset[j],b=inset[k];
      let n=V.unit([q[1]-p[1],p[0]-q[0],0]);
      if(V.dot(n,[p[0]-center[0],p[1]-center[1],0])<0) n=V.mul(n,-1);
      const v=(p,z,n,e=0)=>this.vertex([...p,z],n,mat,e);
      const front=[0,0,1], back=[0,0,-1],lip=V.unit(V.add(n,front));
      this.triangle(v(center,depth/2,front),v(a,depth/2,front),v(b,depth/2,front));
      this.triangle(v(center,-depth/2,back),v(q,-depth/2,back),v(p,-depth/2,back));
      this.quad(v(a,depth/2,lip,1),v(p,depth/2-bevel,lip,.6),v(q,depth/2-bevel,lip,.6),v(b,depth/2,lip,1));
      this.quad(v(p,depth/2-bevel,n,.5),v(p,-depth/2,n),v(q,-depth/2,n),v(q,depth/2-bevel,n,.5));
    }
  }
  print(x,y,z,w,h,id,mat,round=false) {
    const ver=(a,b)=>this.vertex([x+a*w,y+b*h,z],[0,0,1],mat,0,[(id%4+.5+a*.992)/4,(Math.floor(id/4)+.5-b*.992)/4]);
    if(round){
      for(let i=0;i<72;i++){
        const a=i*TAU/72,b=(i+1)*TAU/72;
        this.triangle(ver(0,0),ver(.5*Math.cos(a),.5*Math.sin(a)),ver(.5*Math.cos(b),.5*Math.sin(b)));
      }
    } else this.quad(ver(-.5,-.5),ver(.5,-.5),ver(.5,.5),ver(-.5,.5));
  }
}
