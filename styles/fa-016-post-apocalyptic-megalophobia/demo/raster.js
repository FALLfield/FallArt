"use strict";

// The visibility pass stores inverse depth and a triangle index. Material samples
// use reconstructed world positions, so brick courses and stains follow perspective.
function camera(eye,aim,fov,w,h) {
  const forward=unit(sub(aim,eye)),right=unit(cross([0,1,0],forward)),up=cross(forward,right);
  return {eye,forward,right,up,w,h,f:h/(2*Math.tan(fov*Math.PI/360)),ortho:false};
}
function toView(p,c) {
  const d=sub(p,c.eye);
  return [dot(d,c.right),dot(d,c.up),dot(d,c.forward)];
}
function project(p,c) {
  const v=toView(p,c),scale=c.ortho?c.f:c.f/v[2];
  return [c.w*.5+v[0]*scale,c.h*.5-v[1]*scale,v[2]];
}
function sunCamera(s,n){
  const dir=unit(s.light),forward=mul(dir,-1),right=unit(cross([0,1,0],forward)),up=cross(forward,right);
  const pts=s.m.tris;
  let left=Infinity,rightmost=-Infinity,bottom=Infinity,top=-Infinity,nearest=Infinity;
  for(const t of pts) for(const v of [t.a,t.b,t.c]){
    const x=dot(v,right),y=dot(v,up);
    left=Math.min(left,x);rightmost=Math.max(rightmost,x);bottom=Math.min(bottom,y);top=Math.max(top,y);
    nearest=Math.min(nearest,dot(v,forward));
  }
  const eye=add(add(mul(right,(left+rightmost)*.5),mul(up,(bottom+top)*.5)),mul(forward,nearest-2));
  return {eye,forward,right,up,w:n,h:n,f:n/(Math.max(rightmost-left,top-bottom)+1),ortho:true};
}
function rasterize(tris,c,accept,storeIds) {
  const {w,h}=c, depth=new Float32Array(w*h), ids=storeIds?new Int32Array(w*h):null;
  if(ids)ids.fill(-1);
  const cache=new WeakMap(), near=.075;
  function vertex(p){
    let v=cache.get(p);
    if(!v){v=toView(p,c);cache.set(p,v);}
    return v;
  }
  function screen(p){
    const inv=1/p[2],scale=c.f*(c.ortho?1:inv);
    return [w*.5+p[0]*scale,h*.5-p[1]*scale,c.ortho?1024-p[2]:inv];
  }
  function fill(a,b,d,id){
    if(a[1]>b[1]){const t=a;a=b;b=t;}
    if(b[1]>d[1]){const t=b;b=d;d=t;}
    if(a[1]>b[1]){const t=a;a=b;b=t;}
    if(d[1]<=0 || a[1]>=h || d[1]-a[1]<1e-7)return;
    const ix=(d[0]-a[0])/(d[1]-a[1]),iz=(d[2]-a[2])/(d[1]-a[1]);
    for(let part=0;part<2;part++){
      const p=part?b:a,q=part?d:b;
      const y0=Math.max(0,Math.ceil(p[1]-.5)), y1=Math.min(h,Math.ceil(q[1]-.5));
      if(y1<=y0)continue;
      const jx=(q[0]-p[0])/(q[1]-p[1]),jz=(q[2]-p[2])/(q[1]-p[1]);
      for(let y=y0;y<y1;y++){
        const t=y+.5;
        let xl=a[0]+(t-a[1])*ix,xr=p[0]+(t-p[1])*jx,zl=a[2]+(t-a[1])*iz,zr=p[2]+(t-p[1])*jz;
        if(xl>xr){let k=xl;xl=xr;xr=k;k=zl;zl=zr;zr=k;}
        const begin=Math.max(0,Math.ceil(xl-.5)),end=Math.min(w,Math.ceil(xr-.5));
        if(begin>=end)continue;
        const step=(zr-zl)/(xr-xl);
        let z=zl+(begin+.5-xl)*step,at=y*w+begin;
        for(let x=begin;x<end;x++,at++,z+=step){
          if(z>depth[at]){depth[at]=z;if(ids)ids[at]=id;}
        }
      }
    }
  }
  for(let id=0;id<tris.length;id++){
    const t=tris[id];
    if(accept && !accept(t))continue;
    const a=vertex(t.a),b=vertex(t.b),d=vertex(t.c);
    if(a[2]>=near && b[2]>=near && d[2]>=near)fill(screen(a),screen(b),screen(d),id);
    else if(a[2]>=near || b[2]>=near || d[2]>=near){
      const poly=[],v=[a,b,d];
      for(let j=0;j<3;j++){
        const p=v[j],q=v[(j+1)%3];
        if(p[2]>=near)poly.push(p);
        if((p[2]>=near)!==(q[2]>=near)){
          const k=(near-p[2])/(q[2]-p[2]);poly.push([mix(p[0],q[0],k),mix(p[1],q[1],k),near]);
        }
      }
      for(let j=2;j<poly.length;j++)fill(screen(poly[0]),screen(poly[j-1]),screen(poly[j]),id);
    }
  }
  return {depth,ids};
}
function shadowAt(map,c,x,y,z,bias) {
  const dx=x-c.eye[0],dy=y-c.eye[1],dz=z-c.eye[2];
  const depth=dx*c.forward[0]+dy*c.forward[1]+dz*c.forward[2];
  if(depth<.1)return 1;
  const scale=c.ortho?c.f:c.f/depth;
  const u=c.w*.5+(dx*c.right[0]+dy*c.right[1]+dz*c.right[2])*scale;
  const v=c.h*.5-(dx*c.up[0]+dy*c.up[1]+dz*c.up[2])*scale;
  const ix=Math.floor(u-.5),iy=Math.floor(v-.5);
  if(ix<0||iy<0||ix>=c.w-1||iy>=c.h-1)return .94;
  const at=iy*c.w+ix, threshold=c.ortho?1024-depth+bias:1/Math.max(.01,depth-bias);
  const a=+(map[at]<threshold),b=+(map[at+1]<threshold),d=+(map[at+c.w]<threshold),e=+(map[at+c.w+1]<threshold);
  return mix(mix(a,b,u-.5-ix),mix(d,e,u-.5-ix),v-.5-iy);
}
const occlusionTaps=[[.12,.19],[-.15,.29],[-.28,-.17],[.33,-.09],[-.63,.07],[.65,.44],[-.34,-.72],[.23,-.92]];
function contact(buffer,c,ix,iy,d,normalView,dirX,dirY) {
  let occ=0;
  const radius=Math.min(c.f*.84/d,c.w*.11),w=c.w,h=c.h;
  for(let i=0;i<occlusionTaps.length;i++){
    const tap=occlusionTaps[i],px=Math.round(ix+tap[0]*radius),py=Math.round(iy+tap[1]*radius);
    if(px<0||py<0||px>=w||py>=h)continue;
    const other=buffer[py*w+px];
    if(!other)continue;
    const od=1/other,dz=od-d;
    if(Math.abs(dz)>1.1)continue;
    const dx=(px-ix)*od/c.f+dirX*dz, dy=(iy-py)*od/c.f+dirY*dz;
    const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(dist<.012)continue;
    const angle=(dx*normalView[0]+dy*normalView[1]+dz*normalView[2])/dist;
    occ+=clamp((angle-.09)*1.66)*clamp(1-dist/1.19);
  }
  return 1-.082*occ;
}
function photo(scene,width,height){
  const {m,type}=scene,tris=m.tris,c=camera(scene.eye,scene.aim,scene.fov,width,height);
  const light=unit(scene.light),lamp=[-3.54,3.82,1.18];
  const sc=type===2?camera(lamp,[.27,2.58,6.83],133,1184,1184):sunCamera(scene,1408);
  const shadows=rasterize(tris,sc,t=>t.material!=="milkglass" && t.material!=="pane",false).depth;
  for(const t of tris){
    const n=dot(t.n,sub(c.eye,t.a))>=0?t.n:mul(t.n,-1);
    t.visibleNormal=n;
    t.normalView=[dot(n,c.right),dot(n,c.up),dot(n,c.forward)];
  }
  const visible=rasterize(tris,c,null,true);
  let under;
  if(type===2)under=rasterize(tris,c,t=>!t.foreground,true);
  const back=document.createElement("canvas");
  back.width=width;back.height=height;
  const bctx=back.getContext("2d",{alpha:false}),pixels=bctx.createImageData(width,height);
  let front,frontPixels,frontCtx;
  if(under){
    front=document.createElement("canvas");front.width=width;front.height=height;
    frontCtx=front.getContext("2d");frontPixels=frontCtx.createImageData(width,height);
  }
  const rng=randomStream(781+type),fog=scene.fog;
  const rays=Array.from({length:width},(_,x)=>(x+.5-width*.5)/c.f);
  const nv=[0,0,0];
  for(let y=0;y<height;y++){
    const sy=(height*.5-y-.5)/c.f;
    for(let x=0;x<width;x++){
      const i=y*width+x,sx=rays[x],j=i*4;
      const rx=c.forward[0]+c.right[0]*sx+c.up[0]*sy;
      const ry=c.forward[1]+c.right[1]*sx+c.up[1]*sy;
      const rz=c.forward[2]+c.right[2]*sx+c.up[2]*sy;
      const grainValue=(rng()-.5)*4.0+(rng()-.5)*2.5;
      const hasFore=under && visible.ids[i]>=0 && tris[visible.ids[i]].foreground;
      for(let layer=0;layer<=(hasFore?1:0);layer++){
        const buf=hasFore && !layer?under:visible, out=layer?frontPixels.data:pixels.data;
        const id=buf.ids[i];
        if(id<0){
          // Luminous overcast sky, gently textured, with a brighter horizon.
          const cloud=field(rx*3.4,ry*4.8)+field(rx*12+4,ry*9)*.21;
          const sky=232-18*clamp(ry)+cloud*10+grainValue;
          out[j]=sky;out[j+1]=sky+.8;out[j+2]=sky-1.7;out[j+3]=255;continue;
        }
        const t=tris[id],d=1/buf.depth[i],xx=c.eye[0]+rx*d,yy=c.eye[1]+ry*d,zz=c.eye[2]+rz*d;
        let [nx,ny,nz]=t.visibleNormal;
        let normalView=t.normalView;
        if(t.curved){
          const a=t.curved.a,axis=t.curved.axis,dx=xx-a[0],dy=yy-a[1],dz=zz-a[2],k=dx*axis[0]+dy*axis[1]+dz*axis[2];
          nx=dx-axis[0]*k;ny=dy-axis[1]*k;nz=dz-axis[2]*k;
          const s=(nx*rx+ny*ry+nz*rz>0?-1:1)/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
          nx*=s;ny*=s;nz*=s;
          nv[0]=nx*c.right[0]+ny*c.right[1]+nz*c.right[2];
          nv[1]=nx*c.up[0]+ny*c.up[1]+nz*c.up[2];nv[2]=nx*c.forward[0]+ny*c.forward[1]+nz*c.forward[2];
          normalView=nv;
        }
        const color=surface(t,xx,yy,zz,nx,ny,nz,d/c.f,type);
        const ao=contact(buf.depth,c,x,y,d,normalView,sx,sy);
        const shade=shadowAt(shadows,sc,xx+nx*.024,yy+ny*.024,zz+nz*.024,.034+d*.00049);
        let r,g,b;
        if(type<2){
          const dl=Math.max(0,nx*light[0]+ny*light[1]+nz*light[2]);
          let illum;
          if(type===0){
            const wallWash=.10*clamp(yy/13)+.055*clamp((23-zz)/12);
            illum=(.73+ny*.13+Math.max(0,nx)*.13+wallWash)*ao+.35*dl*shade;
          }else{
            const alleyBounce=.05*clamp(yy/8)+.047*Math.max(0,-nx);
            illum=(.76+.13*ny+alleyBounce)*ao+.46*dl*shade;
          }
          if(t.material==="milkglass")illum=1.085;
          r=color[0]*illum;g=color[1]*illum;b=color[2]*illum;
          const gray=r*.26+g*.57+b*.17,sat=type===0?.19:.29;
          r=mix(gray,r,sat)+.6;g=mix(gray,g,sat)+.6;b=mix(gray,b,sat);
        }else{
          const lx=lamp[0]-xx,ly=lamp[1]-yy,lz=lamp[2]-zz,l2=lx*lx+ly*ly+lz*lz;
          const li=1/Math.sqrt(l2),nl=Math.max(0,(nx*lx+ny*ly+nz*lz)*li);
          const direct=2.08*nl*shade/(1+l2*.028);
          const kx=-1.6-xx,ky=4.03-yy,kz=12.65-zz,k2=kx*kx+ky*ky+kz*kz;
          const cool=1.45*Math.max(0,(nx*kx+ny*ky+nz*kz)/Math.sqrt(k2+.001))/(1+k2*.057);
          const ambient=(.41+.11*ny)*ao;
          const skin=t.material;
          let shine=0;
          if(skin==="pipe" || skin==="iron" || skin==="flange" || skin==="cut" || skin==="zinc" || skin==="rust"){
            const vi=1/Math.sqrt(1+sx*sx+sy*sy),hx=lx*li-rx*vi,hy=ly*li-ry*vi,hz=lz*li-rz*vi;
            const nh=Math.max(0,(nx*hx+ny*hy+nz*hz)/Math.sqrt(hx*hx+hy*hy+hz*hz+.0001));
            const polished=skin==="cut"||skin==="zinc";
            shine=(polished?49:28)*Math.pow(nh,polished?33:16)*shade/(1+.022*l2);
          }
          r=color[0]*(ambient*.92+direct*1.17+cool*.55)+shine*1.14;
          g=color[1]*(ambient*1.02+direct*.88+cool*.93)+shine*.88;
          b=color[2]*(ambient*1.09+direct*.80+cool*1.06)+shine*.80;
          const silver=r*.26+g*.57+b*.17;
          r=mix(silver,r,.80);g=mix(silver,g,.80);b=mix(silver,b,.80);
        }
        const haze=1-Math.exp(-d*scene.fogRate), darkRoom=type===2;
        const rad=((x/width-.50)**2*.84+(y/height-.49)**2*.95);
        const vignette=1-(darkRoom?.30:.13)*rad;
        out[j]=mix(r,fog[0],haze)*vignette+grainValue;
        out[j+1]=mix(g,fog[1],haze)*vignette+grainValue;
        out[j+2]=mix(b,fog[2],haze)*vignette+grainValue;
        out[j+3]=255;
      }
    }
  }
  bctx.putImageData(pixels,0,0);
  if(front)frontCtx.putImageData(frontPixels,0,0);
  return {back,front,c};
}

