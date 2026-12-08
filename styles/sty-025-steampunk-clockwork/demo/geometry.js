'use strict';
// Millimetre-like model coordinates. Outward loops run counterclockwise.
const Model = (() => {
  const TAU = Math.PI * 2;
  const mix = (a,b,t) => a + (b-a)*t;
  const unit2 = (x,y) => { const l = Math.hypot(x,y) || 1; return [x/l,y/l]; };
  const circle = (x,y,r,n=72) => Array.from({length:n}, (_,i) => {
    const a=TAU*i/n;
    return [x+r*Math.cos(a), y+r*Math.sin(a)];
  });
  const ellipse = (x,y,rx,ry,n=60) => circle(0,0,1,n).map(([u,v])=>[x+u*rx,y+v*ry]);
  // Commands with six coordinates are cubic Beziers.
  function outline(start, commands) {
    const pts=[start];
    for (const c of commands) {
      if (c.length===2) { pts.push(c); continue; }
      const [x,y]=pts[pts.length-1];
      const length=Math.hypot(c[0]-x,c[1]-y)+Math.hypot(c[2]-c[0],c[3]-c[1])+Math.hypot(c[4]-c[2],c[5]-c[3]);
      const n=Math.max(5, Math.min(35,Math.ceil(length/1.5)));
      for(let i=1;i<=n;i++) {
        const t=i/n, s=1-t;
        pts.push([s*s*s*x+3*s*s*t*c[0]+3*s*t*t*c[2]+t*t*t*c[4],
                  s*s*s*y+3*s*s*t*c[1]+3*s*t*t*c[3]+t*t*t*c[5]]);
      }
    }
    if(Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<1e-5) pts.pop();
    return pts;
  }
  function place(points,x,y,angle=0,sx=1,sy=sx) {
    const c=Math.cos(angle),s=Math.sin(angle);
    return points.map(([u,v])=>[x+c*u*sx-s*v*sy,y+s*u*sx+c*v*sy]);
  }
  class Mesh {
    constructor(scene,pose) {
      this.scene=scene; this.pose=pose; this.length=0;
      this.data=new Float32Array(24576);
      scene.parts.push(this);
    }
    vertex(x,y,z,nx,ny,nz,mat,shade) {
      if(this.length+8>this.data.length) {
        const bigger=new Float32Array(this.data.length*2);
        bigger.set(this.data); this.data=bigger;
      }
      let i=this.length; const d=this.data;
      d[i++]=x; d[i++]=y; d[i++]=z; d[i++]=nx; d[i++]=ny; d[i++]=nz; d[i++]=mat; d[i++]=shade;
      this.length=i;
    }
    tri(a,b,c) { this.vertex(...a);this.vertex(...b);this.vertex(...c); }
    quad(a,b,c,d) { this.tri(a,b,c);this.tri(a,c,d); }
  }
  // A turned part is described by its actual radial section from bottom to top.
  function turn(m,x,y,section,mat,n=112) {
    let prior;
    for(let j=1;j<section.length;j++) {
      const [r0,z0]=section[j-1], [r1,z1,override]=section[j];
      const [nr,nz]=unit2(z1-z0,r0-r1);
      const id=override??mat;
      for(let i=0;i<=n;i++){
        const a=TAU*i/n,c=Math.cos(a),s=Math.sin(a);
        const col=[[x+r0*c,y+r0*s,z0,nr*c,nr*s,nz,id,1],[x+r1*c,y+r1*s,z1,nr*c,nr*s,nz,id,1]];
        if(i) m.quad(prior[0],col[0],col[1],prior[1]);
        prior=col;
      }
    }
  }
  function disk(m,x,y,z,r,h,mat,b=.32,n=80) {
    b=Math.min(b,r*.24,h*.7);
    turn(m,x,y,[[r-b,z],[r,z+b*.5],[r,z+h-b],[r-b*.32,z+h-b*.24],[r-b,z+h],[0,z+h]],mat,n);
  }
  function bead(m,x,y,r,z,w,h,mat,n=128) {
    const sec=[];
    for(let i=0;i<=10;i++){
      const a=Math.PI*i/10;
      sec.push([r+w*Math.cos(a),z+h*Math.sin(a)]);
    }
    turn(m,x,y,sec,mat,n);
  }
  function signedArea(l) {
    let a=0;
    l.forEach(([x,y],i)=>{ const p=l[(i+1)%l.length]; a+=x*p[1]-y*p[0]; });
    return a/2;
  }
  // Fill horizontal trapezoids between every pair of crossings, including bores.
  function cap(m,loops,z,mat) {
    const edges=[],ys=[];
    for(const l of loops) l.forEach((p,i)=>{
      const q=l[(i+1)%l.length]; ys.push(p[1]);
      if(Math.abs(p[1]-q[1])>1e-8) edges.push([p,q,(q[0]-p[0])/(q[1]-p[1])]);
    });
    ys.sort((a,b)=>a-b);
    const xv=(e,y)=>e[0][0]+(y-e[0][1])*e[2];
    for(let j=1;j<ys.length;j++){
      const a=ys[j-1],b=ys[j];
      if(b-a<1e-7) continue;
      const y=(a+b)*.5;
      const active=edges.filter(([p,q])=>(p[1]>y)!==(q[1]>y)).sort((u,v)=>xv(u,y)-xv(v,y));
      const v=(e,h)=>[xv(e,h),h,z,0,0,1,mat,1];
      for(let k=1;k<active.length;k+=2) m.quad(v(active[k-1],a),v(active[k],a),v(active[k],b),v(active[k-1],b));
    }
  }
  function plate(m,outer,holes,z,h,b,mat) {
    const tops=[];
    [outer,...holes].forEach((raw,j)=>{
      const l=((signedArea(raw)>0)===(j===0))?raw:raw.slice().reverse();
      const normals=l.map((p,i)=>{
        const u=l[(i+l.length-1)%l.length],v=l[(i+1)%l.length];
        const a=unit2(p[1]-u[1],u[0]-p[0]),d=unit2(v[1]-p[1],p[0]-v[0]);
        const n=unit2(a[0]+d[0],a[1]+d[1]);
        return [...n,1/Math.max(.5,n[0]*a[0]+n[1]*a[1])];
      });
      const ring=(ins,height,rad,up,shade)=>l.map(([x,y],i)=>{
        const [nx,ny,k]=normals[i];
        return [x-ins*nx*k,y-ins*ny*k,height,nx*rad,ny*rad,up,mat,shade];
      });
      const rings=[ring(0,z,1,0,.63),ring(0,z+h-b,1,0,.97),ring(b*.23,z+h-b*.38,.77,.64,1),ring(b,z+h,.32,.95,1)];
      for(let k=1;k<rings.length;k++) for(let i=0;i<l.length;i++){
        const v=(i+1)%l.length;
        m.quad(rings[k-1][i],rings[k-1][v],rings[k][v],rings[k][i]);
      }
      tops.push(rings.at(-1).map(v=>v.slice(0,2)));
    });
    cap(m,tops,z+h,mat);
  }
  // Half-round moulding. Radius can vary along the curve, as on cast foliage.
  function wire(m,line,z,r,mat,h=r) {
    let prev;
    line.forEach((p,i)=>{
      const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
      const [nx,ny]=unit2(b[1]-a[1],a[0]-b[0]);
      const f=typeof r==='function'?r(i/(line.length-1)):r;
      const ht=typeof h==='function'?h(i/(line.length-1)):h;
      const row=[];
      for(let k=0;k<=6;k++){
        const t=Math.PI*k/6, c=Math.cos(t),s=Math.sin(t);
        row.push([p[0]+nx*c*f,p[1]+ny*c*f,z+s*ht,nx*c,ny*c,s,mat,1]);
        if(prev && k) m.quad(prev[k-1],row[k-1],row[k],prev[k]);
      }
      prev=row;
    });
  }
  return {TAU,mix,circle,ellipse,outline,place,Mesh,turn,disk,bead,plate,wire,cap,unit2};
})();
