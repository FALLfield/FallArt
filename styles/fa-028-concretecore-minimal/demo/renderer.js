"use strict";
// A scanline rasterizer for a 2D canvas. Positions, material coordinates and lights
// are stored in world space. Every frame has a new camera and a fresh depth buffer.
const Drawing = (() => {
  const near=.16;
  const {mats,clamp}=Stock;
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
  function scene(shade,sky,fog,haze){
    return {verts:[],faces:[],lamps:[],shade,sky,fog,haze};
  }
  function vertex(s,p,uv,n,mat,tint){
    const light=s.shade(p,n,mat);
    const rgb=typeof tint==="number"?[tint,tint,tint]:tint;
    const v={wx:p[0],wy:p[1],wz:p[2],u:uv[0],v:uv[1],r:light[0]*rgb[0],g:light[1]*rgb[1],b:light[2]*rgb[2],
      nx:n[0],ny:n[1],nz:n[2],cx:0,cy:0,z:0,x:0,y:0,iz:0,flag:0};
    s.verts.push(v);return v;
  }
  function face(s,a,b,c,name){
    const nx=(a.nx+b.nx+c.nx)/3,ny=(a.ny+b.ny+c.ny)/3,nz=(a.nz+b.nz+c.nz)/3;
    const twoSided=name.startsWith("spray")||name==="grass";
    s.faces.push({a,b,c,t:mats[name],nx,ny,nz,plane:nx*a.wx+ny*a.wy+nz*a.wz,twoSided});
  }
  function panel(s,a,b,c,d,n,name,tint=1,cols=1,rows=1,customUV=null){
    const tex=mats[name], grid=[];
    const normalAxis=Math.abs(n[1])>.7?1:Math.abs(n[0])>.7?0:2;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const t=i/cols,h=j/rows;
      const p=a.map((v,k)=>(v+(b[k]-v)*t)*(1-h)+(d[k]+(c[k]-d[k])*t)*h);
      let uv=customUV?customUV(t,h,p):[
        (normalAxis===0?p[2]:p[0])/tex.repeat[0],
        (normalAxis===1?p[2]:p[1])/tex.repeat[1]
      ];
      grid.push(vertex(s,p,uv,n,name,tint));
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=j*(cols+1)+i;
      face(s,grid[k],grid[k+1],grid[k+cols+2],name);
      face(s,grid[k],grid[k+cols+2],grid[k+cols+1],name);
    }
  }
  function box(s,x0,y0,z0,x1,y1,z1,mat,tint=1){
    const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y1,z0],d=[x0,y1,z0];
    const e=[x0,y0,z1],f=[x1,y0,z1],g=[x1,y1,z1],h=[x0,y1,z1];
    panel(s,a,b,c,d,[0,0,-1],mat,tint); panel(s,f,e,h,g,[0,0,1],mat,tint);
    panel(s,e,a,d,h,[-1,0,0],mat,tint);panel(s,b,f,g,c,[1,0,0],mat,tint);
    panel(s,d,c,g,h,[0,1,0],mat,tint);panel(s,e,f,b,a,[0,-1,0],mat,tint);
  }
  function floor(s,x0,z0,x1,z1,y,mat,tint=1,cols=1,rows=1) {
    panel(s,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,1,0],mat,tint,cols,rows);
  }
  // A revolved section. Several heights allow bevels, drip grooves and tapered caps.
  function lathe(s,x,z,rings,name,tint=1,sides=40,rx=1,rz=1){
    const tex=mats[name];
    for(let h=0;h<rings.length-1;h++){
      const [r0,y0]=rings[h], [r1,y1]=rings[h+1];
      const verts=[];
      for(let i=0;i<=sides;i++){
        const a=i/sides*Math.PI*2,co=Math.cos(a),si=Math.sin(a);
        const n=unit([co*(y1-y0)/rx,r0-r1,si*(y1-y0)/rz]);
        for(const [r,y] of [[r0,y0],[r1,y1]]){
          const p=[x+r*rx*co,y,z+r*rz*si];
          verts.push(vertex(s,p,[i/sides*Math.PI*2*(rx+rz)*.5*rings[0][0]/tex.repeat[0]+x*.41,y/tex.repeat[1]+z*.17],n,name,tint));
        }
      }
      for(let i=0;i<sides;i++){
        const k=i*2;face(s,verts[k],verts[k+1],verts[k+3],name);face(s,verts[k],verts[k+3],verts[k+2],name);
      }
    }
  }
  function rod(s,a,b,r0,r1,name,tint=1,sides=6){
    const v=unit(b.map((x,i)=>x-a[i])), u=unit(Math.abs(v[1])>.9?[0,-v[2],v[1]]:[-v[2],0,v[0]]);
    const w=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]];
    const vtx=[];
    for(let i=0;i<=sides;i++){
      const t=i/sides*2*Math.PI,n=u.map((k,j)=>k*Math.cos(t)+w[j]*Math.sin(t));
      for(const [p,r,y] of [[a,r0,0],[b,r1,1]])
        vtx.push(vertex(s,p.map((k,j)=>k+r*n[j]),[i/sides,y],n,name,tint));
    }
    for(let i=0;i<sides;i++){const k=i*2;face(s,vtx[k],vtx[k+1],vtx[k+3],name);face(s,vtx[k],vtx[k+3],vtx[k+2],name);}
  }
  function card(s,x,y,z,w,h,angle,mat,tint=1,lean=0){
    const dx=Math.cos(angle)*w*.5,dz=Math.sin(angle)*w*.5;
    if(s.shadowCards)s.shadowCards.push({x,y,z,dx,dz,h,lean,mat});
    panel(s,[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx+lean,y+h,z+dz],[x-dx+lean,y+h,z-dz],
      [0,.55,-.7],mat,tint,1,1,(u,v)=>[u,1-v]);
  }
  function renderer(canvas){
    const ctx=canvas.getContext("2d",{alpha:false});
    let W,H,pixels,depth,im,vignette,dust;
    let focal,ox,oy,cam,cos,sin;
    function size(w){
      W=canvas.width=w;H=canvas.height=Math.round(w*16/9);
      im=ctx.createImageData(W,H);
      pixels=new Uint32Array(im.data.buffer);depth=new Float32Array(W*H);
      vignette=ctx.createRadialGradient(W*.49,H*.49,H*.18,W*.49,H*.49,H*.65);
      vignette.addColorStop(0,"rgba(6,10,9,0)");vignette.addColorStop(.71,"rgba(6,10,9,.035)");
      vignette.addColorStop(1,"rgba(4,8,7,.24)");
      const grain=document.createElement("canvas");grain.width=grain.height=128;
      const g=grain.getContext("2d"), gi=g.createImageData(128,128);
      let grainSeed=0x4019;
      for(let k=0;k<gi.data.length;k+=4){
        grainSeed=(Math.imul(1664525,grainSeed)+1013904223)>>>0;
        gi.data[k]=gi.data[k+1]=gi.data[k+2]=(grainSeed>>>31)?253:4;
        gi.data[k+3]=(grainSeed>>>15)&7;
      }
      g.putImageData(gi,0,0);dust=ctx.createPattern(grain,"repeat");
    }
    function project(v){
      const x=v.wx-cam.x,z=v.wz-cam.z;
      v.cx=x*cos-z*sin;v.cy=v.wy-cam.y;v.z=x*sin+z*cos;
      finishProject(v);
    }
    function finishProject(v){
      v.iz=1/Math.max(v.z,near);
      v.x=ox+focal*v.cx*v.iz;v.y=oy-focal*v.cy*v.iz;
      v.flag=(v.z<near?16:0)|(v.x<0?1:v.x>=W?2:0)|(v.y<0?4:v.y>=H?8:0);
    }
    function intersect(a,b){
      const t=(near-a.z)/(b.z-a.z),v={z:near};
      for(const key of ["cx","cy","u","v","r","g","b"])v[key]=a[key]+t*(b[key]-a[key]);
      finishProject(v);return v;
    }
    function clip(s,f){
      const orig=[f.a,f.b,f.c],out=[];
      let prev=orig[2];
      for(const v of orig){
        if((prev.z<near)!==(v.z<near))out.push(intersect(prev,v));
        if(v.z>=near)out.push(v);
        prev=v;
      }
      for(let i=1;i<out.length-1;i++)tri(s,out[0],out[i],out[i+1],f.t);
    }
    function tri(s,a,b,c,texture){
      if((a.flag&b.flag&c.flag)!==0)return;
      // Scanline endpoints are evaluated at pixel centres (shared-edge fill rule).
      if(a.y>b.y){const t=a;a=b;b=t;} if(b.y>c.y){const t=b;b=c;c=t;} if(a.y>b.y){const t=a;a=b;b=t;}
      const y0=Math.max(0,Math.ceil(a.y-.5)),y1=Math.min(H,Math.ceil(c.y-.5));
      if(y0>=y1)return;
      const x10=b.x-a.x,x20=c.x-a.x,y10=b.y-a.y,y20=c.y-a.y;
      const det=x10*y20-x20*y10;
      if(Math.abs(det)<.0001)return;
      const inv=1/det, ax=y20*inv,bx=-y10*inv,ay=-x20*inv,by=x10*inv;
      const q0=a.iz,q1=b.iz,q2=c.iz, qx=(q1-q0)*ax+(q2-q0)*bx,qy=(q1-q0)*ay+(q2-q0)*by;
      const u0=a.u*q0,u1=b.u*q1-u0,u2=c.u*q2-u0,v0=a.v*q0,v1=b.v*q1-v0,v2=c.v*q2-v0;
      const ux=u1*ax+u2*bx,uy=u1*ay+u2*by,vx=v1*ax+v2*bx,vy=v1*ay+v2*by;
      const avgQ=(q0+q1+q2)/3, avgU=(3*u0+u1+u2)/(3*avgQ),avgV=(3*v0+v1+v2)/(3*avgQ);
      const density=Math.max(Math.abs(ux-avgU*qx),Math.abs(uy-avgU*qy),Math.abs(vx-avgV*qx),Math.abs(vy-avgV*qy))*texture.levels[0].size/avgQ;
      const level=texture.levels[Math.min(texture.levels.length-1,Math.max(0,Math.floor(Math.log2(Math.max(1,density*.83)))))];
      const S=level.size, mask=level.mask, shift=level.shift,tex=level.data;
      const r0=a.r*q0,g0=a.g*q0,b0=a.b*q0;
      const r1=b.r*q1-r0,r2=c.r*q2-r0,g1=b.g*q1-g0,g2=c.g*q2-g0,l1=b.b*q1-b0,l2=c.b*q2-b0;
      const rx=r1*ax+r2*bx,ry=r1*ay+r2*by,gx=g1*ax+g2*bx,gy=g1*ay+g2*by,bx0=l1*ax+l2*bx,by0=l1*ay+l2*by;
      const sl=x20/y20, su=y10!==0?x10/y10:0, sd=c.y!==b.y?(c.x-b.x)/(c.y-b.y):0;
      const haze=s.haze,fr=s.fog[0],fg=s.fog[1],fb=s.fog[2];
      for(let y=y0;y<y1;y++){
        const dy=y+.5-a.y, xa=a.x+dy*sl, xb=y+.5<b.y?a.x+dy*su:b.x+(y+.5-b.y)*sd;
        const from=Math.max(0,Math.ceil(Math.min(xa,xb)-.5)),to=Math.min(W,Math.ceil(Math.max(xa,xb)-.5));
        const dx=from+.5-a.x;
        let q=q0+qx*dx+qy*dy,u=(u0+ux*dx+uy*dy)*S,v=(v0+vx*dx+vy*dy)*S;
        let r=r0+rx*dx+ry*dy,g=g0+gx*dx+gy*dy,bv=b0+bx0*dx+by0*dy;
        const us=ux*S,vs=vx*S;
        let idx=y*W+from;
        for(let x=from;x<to;x++,idx++,q+=qx,u+=us,v+=vs,r+=rx,g+=gx,bv+=bx0){
          if(q<=depth[idx])continue;
          const z=1/q;
          const color=tex[((Math.floor(v*z)&mask)<<shift)+(Math.floor(u*z)&mask)];
          if((color>>>24)<106)continue;
          const fog=Math.min(.88,z*haze),light=z*(1-fog);
          const R=Math.min(255,(color&255)*r*light+fr*fog),G=Math.min(255,((color>>>8)&255)*g*light+fg*fog),B=Math.min(255,((color>>>16)&255)*bv*light+fb*fog);
          pixels[idx]=0xff000000|((B|0)<<16)|((G|0)<<8)|(R|0);depth[idx]=q;
        }
      }
    }
    function paint(s,camera){
      cam=camera;cos=Math.cos(cam.yaw);sin=Math.sin(cam.yaw);focal=H*cam.f;ox=W*cam.center;oy=H*cam.horizon;
      for(let y=0;y<H;y++){
        const t=clamp(y/(H*.68)),col=s.sky[0].map((v,i)=>v+(s.sky[1][i]-v)*t);
        pixels.fill(0xff000000|((col[2]|0)<<16)|((col[1]|0)<<8)|(col[0]|0),y*W,(y+1)*W);
      }
      depth.fill(0);
      for(const v of s.verts)project(v);
      for(const f of s.faces){
        if(f.a.flag&f.b.flag&f.c.flag)continue;
        if(!f.twoSided && cam.x*f.nx+cam.y*f.ny+cam.z*f.nz<f.plane-.025)continue;
        if((f.a.flag|f.b.flag|f.c.flag)&16)clip(s,f);
        else tri(s,f.a,f.b,f.c,f.t);
      }
      ctx.putImageData(im,0,0);
      ctx.save();ctx.globalCompositeOperation="screen";
      for(const lamp of s.lamps){
        const p={wx:lamp[0],wy:lamp[1],wz:lamp[2]};project(p);
        if(p.z<near || p.flag)continue;
        if(depth[(p.y|0)*W+(p.x|0)]>p.iz*1.07)continue;
        const radius=focal*lamp[3]/p.z;
        const light=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);
        light.addColorStop(0,"rgba(255,249,220,.98)");light.addColorStop(.065,"rgba(255,239,200,.86)");
        light.addColorStop(.19,"rgba(253,218,167,.33)");light.addColorStop(.55,"rgba(233,207,163,.07)");light.addColorStop(1,"rgba(224,208,185,0)");
        ctx.fillStyle=light;ctx.fillRect(p.x-radius,p.y-radius,radius*2,radius*2);
      }
      ctx.restore();ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);ctx.fillStyle=dust;ctx.fillRect(0,0,W,H);
    }
    return {size,paint};
  }
  return {unit,scene,vertex,face,panel,box,floor,lathe,rod,card,renderer};
})();
