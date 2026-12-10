(() => {
  "use strict";
  const stage = document.getElementById("stage");
  const ctx = stage.getContext("2d", { alpha: false });
  const T = Surfaces;
  const W=540, H=960, PERIOD=12, CUT_A=4.2, CUT_B=8;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  const rad=d=>d*Math.PI/180;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/Math.hypot(...a));
  const sun=unit([-.55,.77,.47]);
  let cam, models=[], currentTime=0;
  function camera(eye, target, focal, ox, oy, roll=0) {
    const forward=unit(sub(target,eye)), right=unit(cross(forward,[0,1,0])), up=cross(right,forward);
    const c=Math.cos(rad(roll)),s=Math.sin(rad(roll));
    cam={eye,forward,right:add(mul(right,c),mul(up,s)),up:sub(mul(up,c),mul(right,s)),focal,ox,oy};
  }
  function project(p) {
    const d=sub(p,cam.eye),z=dot(d,cam.forward);
    return [cam.ox+cam.focal*dot(d,cam.right)/z,cam.oy-cam.focal*dot(d,cam.up)/z,z];
  }
  function atScreen(x,y,depth) {
    const r=(x-cam.ox)*depth/cam.focal,u=(cam.oy-y)*depth/cam.focal;
    return add(add(cam.eye,mul(cam.forward,depth)),add(mul(cam.right,r),mul(cam.up,u)));
  }
  function model(pos,yaw,pitch=0,length=5.76) {
    const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const m={pos,a:length/2,b:1.24,c:1.215};
    m.world=([x,y,z])=>[pos[0]+c*x+s*(sp*y+cp*z),pos[1]+cp*y-sp*z,pos[2]-s*x+c*(sp*y+cp*z)];
    m.corners=[];
    for(const x of [-m.a,m.a]) for(const y of [-m.b,m.b]) for(const z of [-m.c,m.c])
      m.corners.push(m.world([x,y,z]));
    return m;
  }
  // UV corners are top left, top right, bottom right, bottom left as seen from outside.
  function boxFaces(x0,x1,y0,y1,z0,z1) {
    return [
      [[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[x0,y0,z1]],
      [[x1,y1,z0],[x0,y1,z0],[x0,y0,z0],[x1,y0,z0]],
      [[x0,y1,z0],[x0,y1,z1],[x0,y0,z1],[x0,y0,z0]],
      [[x1,y1,z1],[x1,y1,z0],[x1,y0,z0],[x1,y0,z1]],
      [[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],
      [[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]]
    ];
  }
  function outline(points) {
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
    ctx.closePath();
  }
  function polygon(points,color) {
    outline(points);ctx.fillStyle=color;ctx.fill();
  }
  function bboxVisible(pp) {
    return !pp.every(p=>p[0]<-3) && !pp.every(p=>p[0]>W+3) &&
      !pp.every(p=>p[1]<-3) && !pp.every(p=>p[1]>H+3);
  }
  function triangle(tex, a,b,c, other, sx,sy,sw,sh) {
    const cx=(a[0]+b[0]+c[0])/3,cy=(a[1]+b[1]+c[1])/3;
    ctx.save();
    // Subpixel bleed joins triangles without a bright line along the diagonal.
    const path=[a,b,c].map(p=>{
      const dx=p[0]-cx,dy=p[1]-cy,k=.72/(Math.hypot(dx,dy)||1);
      return [p[0]+dx*k,p[1]+dy*k];
    });
    outline(path);ctx.clip();
    const m=other?-1:1,ux=m*(b[0]-a[0]),uy=m*(b[1]-a[1]);
    const vx=m*(c[0]-a[0]),vy=m*(c[1]-a[1]);
    const ox=other?a[0]-ux-vx:a[0],oy=other?a[1]-uy-vy:a[1];
    ctx.transform(ux/sw,uy/sw,vx/sh,vy/sh,ox,oy);
    const l=Math.min(2,sx),t=Math.min(2,sy);
    const r=Math.min(2,tex.width-sx-sw),bt=Math.min(2,tex.height-sy-sh);
    ctx.drawImage(tex,sx-l,sy-t,sw+l+r,sh+t+bt,-l,-t,sw+l+r,sh+t+bt);
    ctx.restore();
  }
  function mapTexture(tex,p,pp) {
    const u=sub(p[1],p[0]),v=sub(p[3],p[0]);
    const count=(a,b)=>clamp(Math.ceil(Math.sqrt(Math.abs(a[2]-b[2])/Math.min(a[2],b[2])*
      Math.hypot(a[0]-b[0],a[1]-b[1])/3)),1,12);
    const nx=Math.max(count(pp[0],pp[1]),count(pp[3],pp[2]));
    const ny=Math.max(count(pp[0],pp[3]),count(pp[1],pp[2]));
    const sw=tex.width/nx,sh=tex.height/ny;
    const grid=[];
    for(let j=0;j<=ny;j++) {
      const row=[],start=add(p[0],mul(v,j/ny));
      for(let i=0;i<=nx;i++)row.push(project(add(start,mul(u,i/nx))));
      grid.push(row);
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1];
      if(!bboxVisible([a,b,c,d]))continue;
      triangle(tex,a,b,c,false,i*sw,j*sh,sw,sh);
      triangle(tex,d,c,b,true,i*sw,j*sh,sw,sh);
    }
  }
  function hull(points) {
    points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    function half(seq) {
      const out=[];
      for(const p of seq){
        while(out.length>1&&turn(out[out.length-2],out[out.length-1],p)<=0)out.pop();
        out.push(p);
      }
      out.pop();return out;
    }
    return half(points).concat(half(points.slice().reverse()));
  }
  function shadows(receiver,p,n) {
    const den=dot(n,sun);
    if(den<.055)return;
    for(const caster of models) {
      if(caster===receiver)continue;
      const pts=[],dist=caster.corners.map(v=>dot(sub(v,p[0]),n));
      for(let i=0;i<8;i++) {
        if(dist[i]<=0)continue;
        const a=caster.corners[i];
        const q=project(sub(a,mul(sun,dist[i]/den)));
        if(q[2]>.1)pts.push(q);
        for(const bit of [1,2,4]) {
          const j=i^bit;
          if(dist[j]>=0)continue;
          const k=dist[i]/(dist[i]-dist[j]);
          const it=project(add(a,mul(sub(caster.corners[j],a),k)));
          if(it[2]>.1)pts.push(it);
        }
      }
      if(pts.length<3||!bboxVisible(pts))continue;
      const poly=hull(pts);
      ctx.save();ctx.shadowBlur=2.8*stage.width/W;ctx.shadowColor="rgba(47,66,76,.32)";
      polygon(poly,"rgba(40,62,81,.45)");ctx.restore();
    }
  }
  function face(m,corners,material,{light=true,cast=false,back=false,tint=null}={}) {
    const p=corners.map(m.world);
    let n=unit(cross(sub(p[3],p[0]),sub(p[1],p[0])));
    const front=dot(n,sub(cam.eye,p[0]))>0;
    if(!front && !back)return false;
    if(!front)n=mul(n,-1);
    const pp=p.map(project);
    if(!bboxVisible(pp)||pp.some(v=>v[2]<=0))return false;
    ctx.save();outline(pp);ctx.clip();
    if(typeof material==="string")polygon(pp,material);
    else {
      // The base color also covers the subpixel silhouette of the final triangle.
      polygon(pp,"#d9d5ca");mapTexture(material,p,pp);
    }
    if(light) {
      const bias=clamp((.64-dot(sun,n))*.52,0,.55);
      if(bias>.002){
        const bounce=n[1]<-.65?"98,91,85":"45,62,74";
        polygon(pp,"rgba("+bounce+","+bias+")");
      }
    }
    if(tint)polygon(pp,tint);
    if(cast)shadows(m,p,n);
    ctx.restore();return true;
  }
  function solid(m,x0,x1,y0,y1,z0,z1,color) {
    for(const f of boxFaces(x0,x1,y0,y1,z0,z1))face(m,f,color);
  }
  function serviceBay(m) {
    // Translate the condenser behind the perimeter rail. Oblique views expose its four sheet-metal returns.
    const local=(u,v,depth)=>[-m.a+depth,m.b*(1-2*v/672),m.c*(2*u/672-1)];
    const windowUV=[[31,31],[641,31],[641,641],[31,641]];
    const rim=windowUV.map(([u,v])=>local(u,v,0));
    const inner=windowUV.map(([u,v])=>local(u,v,.16));
    const normal=unit(sub(m.world([-1,0,0]),m.pos)),incidence=dot(sun,normal);
    const plane=m.world(inner[0]);
    const shadowPoint=q=>sub(q,mul(sun,dot(sub(q,plane),normal)/incidence));
    ctx.save();outline(rim.map(m.world).map(project));ctx.clip();
    face(m,inner,T.serviceCore,{cast:true});
    if(incidence>.12) {
      const front=rim.map(m.world);
      ctx.save();outline(inner.map(m.world).map(project));ctx.clip();
      for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        polygon([front[i],front[j],shadowPoint(front[j]),shadowPoint(front[i])].map(project),"rgba(39,58,68,.28)");
      }
      ctx.restore();
    }
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(m,[rim[i],rim[j],inner[j],inner[i]],"#bdbbae",{back:true});
    }
    for(const [x,y,xx,yy] of [[45,194,282,609],[625,194,474,609]]) {
      const length=Math.hypot(xx-x,yy-y),dx=9.4*(yy-y)/length,dy=-9.4*(xx-x)/length;
      const edges=[[x+dx,y+dy],[xx+dx,yy+dy],[xx-dx,yy-dy],[x-dx,y-dy]];
      const front=edges.map(([u,v])=>local(u,v,.018)),rear=edges.map(([u,v])=>local(u,v,.063));
      if(incidence>.12){
        ctx.save();outline(inner.map(m.world).map(project));ctx.clip();
        polygon(front.map(m.world).map(shadowPoint).map(project),"rgba(46,62,69,.34)");ctx.restore();
      }
      for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        face(m,[front[i],front[j],rear[j],rear[i]],"#c2bdaf",{back:true});
      }
      face(m,front,"#e9e2d4",{back:true});
      for(const [u,v] of [[x,y+3],[xx,yy-3]]) {
        const head=[];
        for(let k=0;k<6;k++){
          const a=k*Math.PI/3;
          head.push(project(m.world(local(u+3.4*Math.cos(a),v+3.4*Math.sin(a),.015))));
        }
        polygon(head,"#7e8178");
      }
    }
    ctx.restore();
  }
  function presswork(m,corners) {
    // Raised 14 mm folds interrupt both the printed legend and the enamel reflection.
    const p=corners.map(m.world),u=unit(sub(p[1],p[0])),v=unit(sub(p[3],p[0]));
    const axis=unit(cross(v,u)),span=2*m.a,h=2*m.b;
    const point=(x,y,relief)=>project(add(add(p[0],mul(u,x)),add(mul(v,y),mul(axis,relief))));
    for(let x=62;x<1504;x+=78) {
      const x0=x/1536*span,x1=(x+5)/1536*span,x2=(x+11)/1536*span;
      const top=.092,bt=h-.1;
      polygon([point(x0,top,0),point(x1,top,.014),point(x1,bt,.014),point(x0,bt,0)],"rgba(245,242,228,.27)");
      polygon([point(x1,top,.014),point(x2,top,0),point(x2,bt,0),point(x1,bt,.014)],"rgba(74,78,76,.17)");
    }
  }
  function cornerPlates(m,corners) {
    const u=sub(corners[1],corners[0]),v=sub(corners[3],corners[0]);
    const sx=.155/Math.hypot(...u),sy=.128/Math.hypot(...v);
    const n=mul(unit(cross(v,u)),.007);
    const origin=add(corners[0],n);
    const at=(x,y)=>add(origin,add(mul(u,x),mul(v,y)));
    for(const x of [0,1-sx])for(const y of [0,1-sy]) {
      face(m,[at(x,y),at(x+sx,y),at(x+sx,y+sy),at(x,y+sy)],T.fitting);
    }
  }
  const shellMaterials=[T.side,T.side,T.service,T.doors,T.roof,T.bottom];
  function container(m,open=false) {
    const {a,b,c}=m;
    const faces=boxFaces(-a,a,-b,b,-c,c);
    for(let i=0;i<faces.length;i++) {
      if(open&&i===3)continue;
      const visible=face(m,faces[i],shellMaterials[i],{cast:true});
      if(!visible)continue;
      if(i===2)serviceBay(m);
      if(i<2)presswork(m,faces[i]);
      cornerPlates(m,faces[i]);
      if(i===5){
        // Physical underfloor crossmembers: the web, lower flange and its end are visible from below.
        const n=Math.round(2*a/.75),pitch=(2*a-.20)/n;
        const beams=Array.from({length:n+1},(_,j)=>-a+.1+j*pitch)
          .sort((q,r)=>project(m.world([r,-b,0]))[2]-project(m.world([q,-b,0]))[2]);
        for(const x of beams){
          solid(m,x-.062,x+.062,-b-.083,-b+.003,-c+.055,c-.055,"#c7bca9");
          solid(m,x-.094,x+.094,-b-.103,-b-.081,-c+.045,c-.045,"#d7cbb8");
        }
      }
    }
  }
  function drawFleet() {
    const fleet=models.slice().sort((a,b)=>project(b.pos)[2]-project(a.pos)[2]);
    for(const m of fleet)container(m);
  }
  function sky(warm) {
    const c=T.make(W*1.5,H*1.5),g=c.getContext("2d");
    const bg=g.createLinearGradient(0,0,c.width*.85,c.height);
    const colors=warm?["#81a8c4","#b1cadd","#d8dfe6","#f0e7df"]:
      ["#729fca","#91b9d9","#b7d5e9","#cddfe8"];
    [0,.38,.73,1].forEach((p,i)=>bg.addColorStop(p,colors[i]));
    g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
    const glow=g.createRadialGradient(c.width*1.04,c.height*.46,8,c.width*1.04,c.height*.46,c.width*1.3);
    glow.addColorStop(0,"rgba(239,248,250,.24)");glow.addColorStop(1,"rgba(239,248,250,0)");
    g.fillStyle=glow;g.fillRect(0,0,c.width,c.height);return T.grain(c,2.6);
  }
  const blueSky=sky(false),paleSky=sky(true);
  function caption(x,y,first,second,alpha=1,size=32) {
    ctx.save();ctx.globalAlpha=alpha;ctx.textBaseline="alphabetic";
    ctx.fillStyle="#f7fbfc";ctx.font='300 '+(size-2)+'px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(first,x,y);
    ctx.font='440 '+size+'px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(second,x,y+size*1.18);ctx.restore();
  }
  function suspended(t) {
    const p=t/CUT_A,e=smooth(p);
    ctx.drawImage(blueSky,0,0,W,H);
    camera([-8.3+.95*e,-4.1-.32*e,8.3+.24*e],[0,0,0],1120,335-14*e,486-22*e,-18+4*e);
    const main=model([0,.12+.22*e,0],rad(-4+12*e),rad(-2+3*e));
    const lower=model([.75-.56*e,-3.50+.39*e,-.66+.22*e],rad(27-17*e),rad(2-4*e));
    const above=model(atScreen(584-13*e,-123+13*e,13.2),rad(16+4*e),rad(-4));
    models=[main,lower,above];drawFleet();
    caption(34,143,"Thermal reserve","in suspension.",1,31);
  }
  function array(t) {
    const p=(t-CUT_A)/(CUT_B-CUT_A),e=smooth(p);
    ctx.drawImage(blueSky,0,0,W,H);
    const track=mix(-1.75,1.55,e);
    camera([2.4-.9*e,track-7.15,16.8-.50*e],[0,track,0],1060,270,501,-115+9*e);
    models=[];
    for(let i=-5;i<=6;i++) {
      const phase=i*.58+.40+p*.92;
      const yaw=.63*Math.sin(phase);
      const x=.52*Math.cos(i*.61+.53+p*.48);
      const z=-.49*Math.pow(i*.46,2)+.37*Math.sin(phase);
      const spread=(1-e)*.40;
      models.push(model([x,i*(2.55+spread),z],yaw,rad(1.35*Math.sin(phase)),7.1));
    }
    drawFleet();
  }
  function groundPlate() {
    const c=T.make(810,480),g=c.getContext("2d");
    const gr=g.createLinearGradient(0,0,0,c.height);
    [[0,"#d8d9d4"],[.035,"#bac3c4"],[.16,"#91a3ab"],[.5,"#748c9b"],[1,"#627e90"]]
      .forEach(([p,col])=>gr.addColorStop(p,col));
    g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
    for(let i=0;i<30500;i++) {
      const x=T.random()*810,y=T.random()*480;
      g.fillStyle=i%3===0?"rgba(224,229,225,.10)":"rgba(49,75,87,.065)";
      g.fillRect(x,y,.5+T.random()*(y/290),.38+y/660);
    }
    return T.grain(c,3.2);
  }
  const ground=groundPlate();
  // Continuous optical density field. Domain warping folds the edge of the spill back into itself.
  function mistSheet(seed) {
    const w=600,h=212,c=T.make(w,h),g=c.getContext("2d"),im=g.createImageData(w,h);
    const n=128,lattice=new Float32Array(n*n);
    for(let i=0;i<lattice.length;i++)lattice[i]=T.random();
    function noise(x,y) {
      const ix=Math.floor(x),iy=Math.floor(y);
      const fx=smooth(x-ix),fy=smooth(y-iy);
      const v=(i,j)=>lattice[(i&127)+(j&127)*n];
      return mix(mix(v(ix,iy),v(ix+1,iy),fx),mix(v(ix,iy+1),v(ix+1,iy+1),fx),fy);
    }
    function fbm(x,y) {
      return .55*noise(x,y)+.27*noise(x*2.1+9,y*2.1)+.13*noise(x*4.25,y*4.25+13)+.05*noise(x*8.6,y*8.6);
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/(w-1),y=j/(h-1);
      const drift=fbm(x*4+seed,y*2.7+8);
      const v=y+(drift-.5)*.56;
      const u=x+.055*Math.sin(v*12+drift*7+seed);
      const f=fbm(u*12+seed,v*5+drift*3);
      const curl=fbm(27*u+5*f,10*v-4*f+seed);
      const center=.61+.11*x+.048*Math.sin(x*12+seed);
      const height=(.09+.20*Math.sin(Math.PI*Math.pow(x,.69))+.08*(1-x))*(1.25-.55*x);
      const profile=1-Math.pow((v-center)/height,2);
      const density=smooth((profile*.73+(f-.51)*2.8+(curl-.5)*1.01-.16)*1.14);
      const edge=smooth(x/.11)*smooth((1-x)/.125)*smooth(y/.16)*smooth((1-y)/.12);
      const scatter=clamp(.45+.76*(f-.3)+.27*(curl-.5)-.34*(y-.53),0,1);
      const k=(j*w+i)*4;
      im.data[k]=mix(158,246,scatter);im.data[k+1]=mix(189,251,scatter);
      im.data[k+2]=mix(207,255,scatter);im.data[k+3]=255*density*edge;
    }
    g.putImageData(im,0,0);return c;
  }
  const mist=[mistSheet(5),mistSheet(23),mistSheet(47)];
  function layer(tex,x,y,w,h,alpha) {
    ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(tex,x,y,w,h);ctx.restore();
  }
  function groundShadow(m) {
    const y=-m.b-.108;
    // Clip the hull in camera space before projecting points near the lens.
    const base=m.corners.map(p=>sub(p,mul(sun,(p[1]-y)/sun[1])));
    const pts=[],dd=base.map(p=>dot(sub(p,cam.eye),cam.forward)-.12);
    for(let i=0;i<8;i++)if(dd[i]>0){
      pts.push(project(base[i]));
      for(const bit of [1,2,4]){
        const j=i^bit;
        if(dd[j]<0)pts.push(project(add(base[i],mul(sub(base[j],base[i]),dd[i]/(dd[i]-dd[j])))));
      }
    }
    if(pts.length<3)return;
    ctx.save();ctx.shadowBlur=10*stage.width/W;ctx.shadowColor="rgba(57,79,95,.25)";
    polygon(hull(pts),"rgba(48,73,92,.30)");ctx.restore();
  }
  function chamber(m,t) {
    const {a,b,c}=m, d=.115, z=c-d, y=b-d, rear=-a+.55;
    const aperture=[[a,y,z],[a,y,-z],[a,-y,-z],[a,-y,z]].map(m.world).map(project);
    ctx.save();outline(aperture);ctx.clip();
    polygon(aperture,"#d4e7ee");
    face(m,[[rear,y,z],[rear,y,-z],[rear,-y,-z],[rear,-y,z]],T.bulkhead,{light:false});
    const inner=boxFaces(rear,a,-y,y,-z,z);
    for(const f of [inner[0],inner[1],inner[4]])face(m,f,T.liner,{light:false,back:true});
    face(m,[[rear,-y,z],[rear,-y,-z],[a,-y,-z],[a,-y,z]],T.floor,{back:true,light:false});
    for(const side of [-1,1]) {
      const lineZ=side*(z-.14);
      face(m,[[rear,y-.008,lineZ],[a,y-.008,lineZ],[a,y-.008,lineZ+.024],[rear,y-.008,lineZ+.024]],"#fbffff",{back:true,light:false});
      // Thin sidewall rub rail and lower aluminium kick plate.
      const lineWall=side*(z-.009);
      face(m,[[rear,-y+.19,lineWall],[a,-y+.19,lineWall],[a,-y+.03,lineWall],[rear,-y+.03,lineWall]],"#bacdd4",{back:true,light:false});
    }
    const top=aperture[0][1],bottom=aperture[3][1];
    const glow=ctx.createLinearGradient(0,top,0,bottom);
    glow.addColorStop(0,"rgba(247,255,255,.05)");glow.addColorStop(.67,"rgba(231,249,255,.19)");
    glow.addColorStop(1,"rgba(229,248,255,.83)");polygon(aperture,glow);
    layer(mist[2],aperture[3][0]-130,bottom-137,590,170,.45+.09*Math.sin(t));
    ctx.restore();
  }
  function leaf(m,right,angle) {
    const {a,b,c}=m,side=right?-1:1,hinge=side*(c-.098),height=b-.103;
    const cs=Math.cos(rad(angle)),sn=Math.sin(rad(angle));
    // Local z measures width from the hinge. u measures insulated door thickness.
    const doorPoint=(u,y,z)=>[a+.03+sn*z+cs*u,y,hinge-side*cs*z+side*sn*u];
    const z0=right?c-.09:0,z1=right?0:c-.09;
    const front=[doorPoint(.006,height,z0),doorPoint(.006,height,z1),
      doorPoint(.006,-height,z1),doorPoint(.006,-height,z0)];
    const rear=front.map((p,i)=>doorPoint(-.075,i<2?height:-height,[z0,z1,z1,z0][i]));
    const fm=right?T.right:T.left;
    // Only one skin faces the lens. The gasket joins both skins along the leading edge.
    face(m,front,fm,{tint:"rgba(41,70,85,.14)"});
    face(m,[rear[1],rear[0],rear[3],rear[2]],T.insideDoor,{light:false,tint:"rgba(94,130,148,.14)"});
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(m,[front[j],front[i],rear[i],rear[j]],i===0?"#cbd4d4":"#485b63");
    }
  }
  function release(t) {
    const local=t-CUT_B,p=local/(PERIOD-CUT_B),e=smooth(p);
    const m=model([0,0,0],0);
    camera([7.73-.61*e,-.94+.06*e,1.54+.24*e],[2.84,.04,0],830,213-20*e,514+6*e);
    ctx.drawImage(paleSky,0,0,W,H);
    const horizon=cam.oy+cam.focal*cam.forward[1]/Math.hypot(cam.forward[0],cam.forward[2]);
    ctx.drawImage(ground,0,horizon,W,H-horizon);
    const air=ctx.createLinearGradient(0,horizon-17,0,horizon+14);
    air.addColorStop(0,"rgba(229,225,217,0)");air.addColorStop(.49,"rgba(229,225,217,.85)");
    air.addColorStop(1,"rgba(213,215,211,0)");ctx.fillStyle=air;ctx.fillRect(0,horizon-17,W,31);
    models=[m];groundShadow(m);chamber(m,local);container(m,true);
    const {a,b,c}=m;
    solid(m,a-.045,a+.02,-b,b,c-.092,c,"#dadacb");
    solid(m,a-.045,a+.02,-b,b,-c,-c+.092,"#dadacb");
    solid(m,a-.05,a+.024,b-.096,b,-c+.09,c-.09,"#e5e1d5");
    solid(m,a-.04,a+.032,-b,-b+.10,-c+.09,c-.09,"#afbfc3");
    leaf(m,true,21+79*smooth(p/.83));leaf(m,false,4+8*e);
    const sill=project(m.world([a,-b+.02,-.49]));
    const flow=.4+.6*smooth((p+.08)/.7);
    layer(mist[1],sill[0]-199+9*e,sill[1]-79,403+42*e,116,.61*flow);
    layer(mist[0],sill[0]-151+6*local,sill[1]-57,328+112*e,120+11*e,.84*flow);
    layer(mist[2],sill[0]-359-13*e,sill[1]-49+4*local,560+43*e,158,.60*flow);
    caption(286,141,"Controlled","atmosphere.",1,30);
  }
  function draw(time) {
    currentTime=time;
    ctx.setTransform(stage.width/W,0,0,stage.height/H,0,0);
    if(time<CUT_A)suspended(time);
    else if(time<CUT_B)array(time);
    else release(time);
  }
  function resize() {
    const box=stage.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const w=Math.max(1,Math.min(1080,Math.round(box.width*dpr)));
    const h=Math.max(1,Math.round(w*H/W));
    if(stage.width!==w || stage.height!==h){stage.width=w;stage.height=h;}
    ctx.imageSmoothingQuality="medium";
    draw(currentTime);
  }
  const epoch=performance.now();
  function frame(stamp) {
    draw(Math.max(0,(stamp-epoch)*.001)%PERIOD);
    requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener("resize",resize);
  requestAnimationFrame(frame);
})();
