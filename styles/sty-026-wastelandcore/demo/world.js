// Geometry is in metres. UV distances are also in metres, including the ribs,
// folded sheet edges and the narrow exposed edges of split boards.
const Geo = (() => {
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,k)=>a.map(v=>v*k);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  function random(seed){
    return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);
      t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  }
  function heightNoise(x,z){
    const hash=(a,b)=>{let v=Math.imul(a,374761393)+Math.imul(b,668265263)|0;
      v=Math.imul(v^v>>>13,1274126177);return ((v^v>>>16)>>>0)/4294967296;};
    const i=Math.floor(x),j=Math.floor(z);
    let u=x-i,v=z-j;u*=u*(3-2*u);v*=v*(3-2*v);
    return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
  }
  return {add,sub,mul,dot,cross,unit,random,heightNoise};
})();
const {add,sub,mul,dot,cross,unit,random,heightNoise}=Geo;
const M=Surface, TAU=Math.PI*2;
class Mesh {
  constructor(){
    this.chunks=[];
    this.used=0;
    this.count=0;
    this.block=null;
  }
  vertex(point,normal,uv,material,variation){
    if(!this.block || this.used===this.block.length){
      this.block=new Float32Array(30720);
      this.chunks.push(this.block);
      this.used=0;
    }
    const i=this.used,buf=this.block;
    buf[i]=point[0];buf[i+1]=point[1];buf[i+2]=point[2];
    buf[i+3]=normal[0];buf[i+4]=normal[1];buf[i+5]=normal[2];
    buf[i+6]=uv[0];buf[i+7]=uv[1];buf[i+8]=material;buf[i+9]=variation;
    this.used+=10;this.count++;
  }
  packed(){
    const out=new Float32Array(this.count*10);
    let at=0;
    for(const chunk of this.chunks){
      const length=Math.min(chunk.length,out.length-at);
      out.set(chunk.subarray(0,length),at);at+=length;
    }
    return out;
  }
  tri(a,b,c,mat,seed=.5,normal=null,uv=null){
    const n=normal || unit(cross(sub(b,a),sub(c,a)));
    const flat=p=>Math.abs(n[1])>.65?[p[0],p[2]]:(Math.abs(n[2])>.55?[p[0],p[1]]:[p[2],p[1]]);
    [a,b,c].forEach((p,i)=>this.vertex(p,n,uv?uv[i]:flat(p),mat,seed));
  }
  quad(a,b,c,d,mat,seed=.5,normal=null,uv=null){
    this.tri(a,b,c,mat,seed,normal,uv&&[uv[0],uv[1],uv[2]]);
    this.tri(a,c,d,mat,seed,normal,uv&&[uv[0],uv[2],uv[3]]);
  }
  skin(points,normals,uv,mat,seed){
    for(const i of [0,1,2,0,2,3])this.vertex(points[i],normals[i],uv[i],mat,seed);
  }
  box(x0,y0,z0,x1,y1,z1,mat,seed=.5){
    const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y1,z0],d=[x0,y1,z0];
    const e=[x0,y0,z1],f=[x1,y0,z1],g=[x1,y1,z1],h=[x0,y1,z1];
    this.quad(e,f,g,h,mat,seed,[0,0,1]);this.quad(b,a,d,c,mat,seed,[0,0,-1]);
    this.quad(a,e,h,d,mat,seed,[-1,0,0]);this.quad(f,b,c,g,mat,seed,[1,0,0]);
    this.quad(d,h,g,c,mat,seed,[0,1,0]);this.quad(a,b,f,e,mat,seed,[0,-1,0]);
  }
  // Eight-sided cross section preserves a glint along both arrises.
  beam(start,end,width,depth,mat,seed=.5,face=[0,0,1],bevel=.008){
    const axis=unit(sub(end,start)),side=unit(cross(axis,face)),front=unit(cross(side,axis));
    const w=width/2,h=depth/2,r=Math.min(bevel,w*.42,h*.42),len=Math.hypot(...sub(end,start));
    const ring=[[-w+r,-h],[w-r,-h],[w,-h+r],[w,h-r],[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r]];
    const at=(o,p)=>add(o,add(mul(side,p[0]),mul(front,p[1])));
    ring.forEach((p,i)=>{
      const v=ring[(i+1)%8],delta=[v[0]-p[0],v[1]-p[1]],norm=unit(add(mul(side,delta[1]),mul(front,-delta[0])));
      const uv1=i===0||i===4?p[0]:p[1],uv2=i===0||i===4?v[0]:v[1];
      this.quad(at(start,p),at(end,p),at(end,v),at(start,v),mat,seed,norm,[[0,uv1],[len,uv1],[len,uv2],[0,uv2]]);
      this.tri(start,at(start,p),at(start,v),mat,seed,mul(axis,-1));
      this.tri(end,at(end,v),at(end,p),mat,seed,axis);
    });
  }
  tube(start,end,r0,r1,mat,seed=.5,count=12,cap=true){
    const axis=unit(sub(end,start)),side=unit(cross(axis,Math.abs(axis[1])>.94?[0,0,1]:[0,1,0]));
    const front=unit(cross(axis,side)),len=Math.hypot(...sub(end,start));
    const rad=i=>add(mul(side,Math.cos(i*TAU/count)),mul(front,Math.sin(i*TAU/count)));
    for(let i=0;i<count;i++){
      const n=rad(i),m=rad(i+1),a=add(start,mul(n,r0)),b=add(start,mul(m,r0)),c=add(end,mul(m,r1)),d=add(end,mul(n,r1));
      const s=i*TAU*r0/count,t=(i+1)*TAU*r0/count;
      this.skin([a,b,c,d],[n,m,m,n],[[s,0],[t,0],[t,len],[s,len]],mat,seed);
      if(cap){this.tri(start,b,a,mat,seed,mul(axis,-1));this.tri(end,d,c,mat,seed,axis);}
    }
  }
}
function perimeter(l,w,r){
  const arr=[];
  for(const [cx,cz,theta] of [[l-r,w-r,Math.PI/2],[l-r,-w+r,0],[-l+r,-w+r,-Math.PI/2],[-l+r,w-r,-Math.PI]]){
    for(let i=0;i<=8;i++){
      const a=theta-i*Math.PI/16;
      arr.push([cx+r*Math.cos(a),cz+r*Math.sin(a),Math.cos(a),Math.sin(a)]);
    }
  }
  return arr;
}
function shellBand(mesh,lower,upper,mat,seed,cornerOnly=false){
  const a=perimeter(...lower.slice(0,3)),b=perimeter(...upper.slice(0,3));
  const slope=upper[4]||0;
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    if(cornerOnly && (i%9===8))continue;
    const points=[[a[i][0],lower[3],a[i][1]],[a[j][0],lower[3],a[j][1]],[b[j][0],upper[3],b[j][1]],[b[i][0],upper[3],b[i][1]]];
    const norm=k=>unit([a[k][2],slope,a[k][3]]);
    const skinUV=(p,k,y)=>[Math.abs(a[k][3])>.7?p[0]:p[2],y];
    const uv=points.map((p,k)=>skinUV(p,k===0||k===3?i:j,p[1]+(mat===M.ivory?(1.16-Math.abs(p[2]))*.7:0)));
    mesh.skin(points,[norm(i),norm(j),norm(j),norm(i)],uv,mat,seed);
  }
}
function busWindow(g,origin,along,out,w,h,corner,seed,vent){
  const pt=(u,v,z=0)=>add(origin,add(mul(along,u),add([0,v,0],mul(out,z))));
  const gap=.028,inset=.038,top=.064;
  const x0=inset,x1=w-inset,y0=gap,y1=h-top;
  const points=[],outer=[];
  for(const [cx,cy,ang,ox,oy] of [[x1-corner,y1-corner,0,w,h],[x0+corner,y1-corner,Math.PI/2,0,h],[x0+corner,y0+corner,Math.PI,0,0],[x1-corner,y0+corner,Math.PI*1.5,w,0]]){
    for(let i=0;i<=7;i++){
      const a=ang+i*Math.PI/14;
      points.push([cx+corner*Math.cos(a),cy+corner*Math.sin(a)]);outer.push([ox,oy]);
    }
  }
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length,a=points[i],b=points[j],d=outer[i],c=outer[j];
    g.quad(pt(...a),pt(...b),pt(...c),pt(...d),M.ivory,seed,out,[a,b,c,d]);
    const rim=m=>[w*.5+(m[0]-w*.5)*.984,h*.5+(m[1]-h*.5)*.987];
    const aa=rim(a),bb=rim(b);
    g.quad(pt(...a,.001),pt(...b,.001),pt(...bb,.004),pt(...aa,.004),M.welt,seed,out);
    g.quad(pt(...aa,.004),pt(...bb,.004),pt(...bb,-.042),pt(...aa,-.042),M.oxide,seed);
  }
  if(vent) g.beam(pt(.046,.73,-.014),pt(w-.046,.727,-.014),.024,.024,M.rail,seed,out,.004);
}
function buildBus(g){
  const rnd=random(26026), l=4.22,w=1.16,r=.256,zside=w;
  const axes=[-2.68,2.63], ybase=.23, sill=1.467, head=2.49;
  const shell=(wide,high)=>[l,wide,r,high];
  for(const sign of [-1,1]){
    const z=sign*zside,normal=[0,0,sign],xs=[-l+r,l-r];
    for(let i=0;i<43;i++)xs.push(-l+r+(2*l-2*r)*i/42);
    for(const x of axes)for(let j=0;j<=32;j++)xs.push(x-.553*Math.cos(j*Math.PI/32));
    xs.sort((a,b)=>a-b);
    const bottom=x=>{let y=ybase+.016*Math.sin(x*5.1);
      for(const axle of axes){const dx=x-axle;if(Math.abs(dx)<.554)y=Math.max(y,.22+Math.sqrt(Math.max(0,.554**2-dx**2)));}
      return y;};
    for(let i=1;i<xs.length;i++){
      const x=xs[i-1],xx=xs[i],b=bottom(x),bb=bottom(xx);
      g.quad([x,b,z],[xx,bb,z],[xx,sill,z],[x,sill,z],M.green,.39,normal);
      g.beam([x,b+.01,z],[xx,bb+.01,z],.024,.045,M.oxide,.42,normal,.003);
    }
    for(const y of [1.462,1.321,.855]){
      g.beam([-l+r,y,z],[l-r,y,z],y===1.462?.042:.018,.033,y===1.321?M.rail:M.oxide,.63,normal,.004);
    }
    for(const x of [-3.85,-2.67,-1.53,-.39,.75,1.89,3.03,3.89]){
      const lo=bottom(x)+.028;
      g.beam([x,lo,z+.002*sign],[x,sill-.02,z+.002*sign],.010,.008,M.oxide,.49,normal,.002);
      for(let y=lo+.08;y<sill-.04;y+=.19){
        g.tube([x+.019,y,z],[x+.019,y,z+.013*sign],.013,.009,M.bolt,rnd(),7);
      }
    }
    const edges=[-l+r,-3.19,-2.20,-1.16,-.08,.99,2.08,3.10,l-r];
    edges.slice(1).forEach((x,i)=>busWindow(g,[edges[i],sill,z],[1,0,0],normal,x-edges[i],head-sill,i===0?.092:.087,.31+i*.057,i%4!==2));
    // Two long rub rails end at the missing wheel-skirt panels.
    for(const [a,b] of [[-3.93,-3.27],[-2.07,2.01],[3.24,3.95]]){
      for(const y of [.302,.401])g.beam([a,y,z],[b,y-.008,z],.03,.034,M.rail,.713,normal,.004);
    }
    for(const x of axes){
      const zz=sign*1.04;
      g.tube([x,.225,zz-.138*sign],[x,.225,zz+.070*sign],.479,.479,M.tyre,.58,48);
      g.tube([x,.225,zz+.070*sign],[x,.225,zz+.108*sign],.479,.415,M.tyre,.29,44);
      g.tube([x,.225,zz+.108*sign],[x,.225,zz+.116*sign],.319,.296,M.oxide,.31,40);
      g.tube([x,.225,zz+.117*sign],[x,.225,zz+.131*sign],.224,.162,M.dark,.27,24);
      g.tube([x,.225,zz+.133*sign],[x,.225,zz+.164*sign],.103,.079,M.oxide,.22,20);
      for(let i=0;i<8;i++){
        const a=i*TAU/8,cx=x+.126*Math.cos(a),y=.225+.126*Math.sin(a);
        g.tube([cx,y,zz+.128*sign],[cx,y,zz+.15*sign],.02,.019,M.bolt,.18,6);
      }
    }
  }
  shellBand(g,shell(w,ybase),shell(w,head),M.ivory,.57,true);
  shellBand(g,shell(w+.003,ybase),shell(w+.003,sill),M.green,.39,true);
  shellBand(g,shell(w+.012,1.314),shell(w+.012,1.337),M.rail,.4,true);
  // Elliptical roof shoulders, from drip edge to the shallow crown.
  let old=shell(w,head);
  for(let i=1;i<=18;i++){
    const angle=Math.PI*.5*i/18,shrink=1-Math.cos(angle);
    const next=[l-.285*shrink,Math.max(.016,w*Math.cos(angle)),Math.max(.008,r*Math.cos(angle)),head+.388*Math.sin(angle),2.99*Math.tan(angle-.033)];
    shellBand(g,old,next,M.ivory,.57);old=next;
  }
  g.box(-old[0],old[3]-.007,-.017,old[0],old[3],.017,M.ivory,.57);
  shellBand(g,shell(w+.032,head-.012),shell(w+.032,head+.017),M.oxide,.5);
  // Thin raised transverse seams in the sheet-metal roof.
  for(const x of [-3.24,-1.9,-.55,.8,2.15,3.53]){
    for(let i=0;i<28;i++){
      const path=k=>[x,head+.392*Math.sin(Math.PI*k/28),1.163*Math.cos(Math.PI*k/28)];
      g.tube(path(i),path(i+1),.009,.009,M.rail,.21,5,false);
    }
  }
  for(const sign of [-1,1]){
    const x=l*sign,out=[sign,0,0],endw=w-r;
    g.quad([x,ybase,-endw],[x,ybase,endw],[x,sill,endw],[x,sill,-endw],M.green,.39,out);
    for(let i=0;i<2;i++)busWindow(g,[x,sill,-endw+i*endw],[0,0,1],out,endw,head-sill,.125,.52+i*.12,false);
    g.beam([x,1.33,-endw],[x,1.33,endw],.036,.046,M.rail,.64,out);
    g.beam([x+.03*sign,.295,-1.14],[x+.03*sign,.274,1.14],.168,.125,M.oxide,.32,out,.027);
    for(const z of [-.778,.778]){
      for(const [off,rad,mat] of [[.013,.094,M.oxide],[.036,.073,M.welt],[.050,.054,M.red]]){
        g.tube([x+sign*(off-.012),.523,z],[x+sign*off,.523,z],rad,rad*.95,mat,.39,22);
      }
      g.tube([x-.035*sign,2.56,z],[x+.012*sign,2.56,z],.055,.047,M.amber,.49,16);
    }
    for(let i=0;i<9;i++){
      const y=.622+i*.043;
      g.beam([x,y,-.354],[x,y,.348],.020,.038,M.dark,.47,out,.006);
      g.beam([x+.012*sign,y+.010,-.354],[x+.012*sign,y+.010,.348],.014,.037,M.green,.43,out,.003);
    }
    for(const z of [-.555,.555])g.beam([x,.43,z],[x,1.23,z],.012,.014,M.oxide,.58,out,.002);
    g.beam([x,1.14,-.09],[x,1.14,.09],.022,.054,M.rail,.5,out);
  }
  // Interior silhouettes sit behind the open windows on both visible faces.
  g.box(-3.96,.544,-1.09,3.96,.604,1.09,M.dark,.62);
  g.box(-3.65,.12,-.78,3.79,.322,.78,M.oxide,.67);
  for(const x of [-2.62,-1.55,-.42,.75,1.9,3.02]){
    for(const z of [-.68,.67]){
      if(x===1.9&&z>.5)continue;
      g.box(x-.24,.77,z-.285,x+.21,.837,z+.285,M.inside,.29);
      g.beam([x-.20,1.056,z-.288],[x-.20,1.056,z+.288],.43,.071,M.inside,rnd(),[1,.17,0],.025);
      for(const k of [-.27,.27])g.tube([x-.18,.61,z+k],[x-.21,1.31,z+k],.015,.014,M.oxide,.6,7);
    }
  }
  // A battered folding door, dropped slightly out of the jamb.
  const zx=w+.025;
  for(const x of [-3.91,-3.57,-3.23])g.beam([x-.026,.145,zx+.092],[x,2.413,zx],.040,.034,M.ivory,.45,[0,0,1]);
  g.quad([-3.926,.167,zx+.093],[-3.21,.159,zx+.09],[-3.22,1.50,zx],[-3.92,1.50,zx],M.green,.72,[0,0,1]);
  for(let j=0;j<12;j++)g.beam([-3.90,.21+j*.029,zx+.09],[-3.25,.205+j*.029,zx+.09],.015,.023,M.oxide,.39);
  g.tube([-3.32,1.08,zx+.05],[-3.32,1.29,zx+.05],.014,.014,M.rail,.1,7);
}

function drum(g,x,z,r,h,tilt,mat,seed){
  const axis=unit([tilt,1,.027]),base=[x,.012+Math.abs(tilt)*r,z];
  const at=y=>add(base,mul(axis,y*h));
  const profile=[[0,.966],[.012,1.016],[.027,1.026],[.041,.983],
    [.254,.993],[.269,1.027],[.281,1.046],[.295,1.033],[.31,.991],
    [.641,.985],[.657,1.025],[.669,1.042],[.682,1.034],[.696,.994],
    [.959,.994],[.975,1.01],[.985,1.025],[1,1.018]];
  const ux=unit(cross(axis,[0,0,1])),uz=unit(cross(ux,axis));
  const pos=(row,j)=>{
    const t=TAU*j/64,d=add(mul(ux,Math.cos(t)),mul(uz,Math.sin(t)));
    const dent=1-.037*Math.exp(-((Math.sin(t-.81)*3.5)**2)-((row[0]-.47)*5.2)**2);
    return add(at(row[0]),mul(d,r*row[1]*dent));
  };
  for(let i=0;i<profile.length-1;i++){
    const a=profile[i],b=profile[i+1],slope=-(b[1]-a[1])*r/((b[0]-a[0])*h);
    for(let j=0;j<64;j++){
      const norm=k=>unit(add(add(mul(ux,Math.cos(k*TAU/64)),mul(uz,Math.sin(k*TAU/64))),mul(axis,slope)));
      const s=j/64*TAU*r,t=(j+1)/64*TAU*r;
      g.skin([pos(a,j),pos(a,j+1),pos(b,j+1),pos(b,j)],[norm(j),norm(j+1),norm(j+1),norm(j)],
        [[s,a[0]*h],[t,a[0]*h],[t,b[0]*h],[s,b[0]*h]],(i===1||i===profile.length-2)?M.oxide:mat,seed);
    }
  }
  g.tube(at(.968),at(.984),r*.989,r*.989,M.oxide,seed,64);
  for(const [d,rad] of [[.68,.047],[-.71,.028]]){
    const o=add(at(.985),mul(ux,r*d));
    g.tube(o,add(o,mul(axis,.012)),rad,rad,M.rail,.37,14);
    g.tube(add(o,mul(axis,.012)),add(o,mul(axis,.016)),rad*.72,rad*.70,M.oxide,.82,8);
  }
}
function buildHut(g){
  const rnd=random(17061),left=-4.7,right=1.035,z=.26,back=-2.83;
  const x0=-1.04,x1=.42,y0=.94,y1=2.255;
  // Lapped grey boards. The lower edge stands proud and catches the light.
  function siding(a,b,lo,hi,i,variation){
    const dz=.049,m=(a+b)*.5,bow=.013*Math.sin(i*2.7);
    const p=(x,y,depth)=>[x,y,depth+z];
    const face=unit([0,.14,1]);
    for(const [l,r,bl,br] of [[a,m,0,bow],[m,b,bow,0]]){
      g.quad(p(l,lo,bl+dz),p(r,lo,br+dz),p(r,hi,br+.004),p(l,hi,bl+.004),M.board,variation,face,
        [[l,0],[r,0],[r,hi-lo],[l,hi-lo]]);
      g.quad(p(l,lo,bl-.005),p(r,lo,br-.005),p(r,lo,br+dz),p(l,lo,bl+dz),M.board,variation,[0,-1,0]);
    }
    for(let xx=a+.035;xx<b-.02;xx+=.68){
      const yy=lo+.051+.007*rnd(),zz=z+.049;
      g.tube([xx,yy,zz-.009],[xx,yy,zz+.008],.010,.007,M.oxide,.37,7);
    }
  }
  const levels=[.035,.252,.479,.707,y0,1.16,1.377,1.597,1.818,2.038,y1,2.486,2.71,2.945,3.14];
  for(let i=1;i<levels.length;i++){
    const lo=levels[i-1],hi=levels[i]-.004,seed=rnd();
    if(lo>=y0&&lo<y1){siding(left,x0,lo,hi,i,seed);siding(x1,right-.008*rnd(),lo,hi,i,seed);}
    else siding(left,right-.012*rnd(),lo,hi,i,seed);
  }
  // Thick reveals and the deep, shaded cavity behind the missing rear siding.
  g.box(left,0,back,left+.12,3.12,z,M.timber,.52);
  g.box(left,0,back,x0+.27,3.06,back+.08,M.timber,.28);
  g.box(left,.035,back,right,.092,z,M.timber,.44);
  for(const x of [left+.10,x0-.064,x1+.066,right-.071]){
    g.beam([x,.025,z-.065],[x,3.08,z-.065],.115,.134,M.timber,.71);
    g.beam([x,.033,back],[x,3.00,back],.102,.10,M.timber,.47);
  }
  for(let i=0;i<7;i++)g.beam([right-.01,i*.227+.10,back],[right-.01,i*.227+.10,z-.024],.222,.052,M.board,rnd(),[1,0,0]);
  for(const y of [y0-.028,y1+.036])g.beam([x0-.086,y,z+.066],[x1+.091,y-.004,z+.066],.115,.101,M.shutter,rnd());
  for(const x of [x0-.023,x1+.023])g.beam([x,y0,z+.059],[x+.003,y1,z+.059],.091,.102,M.brightWood,rnd());
  g.beam([x0-.098,y0-.079,z+.087],[x1+.113,y0-.084,z+.09],.064,.157,M.timber,.55);
  const mid=(x0+x1)*.5+.058;
  g.beam([mid,y0+.024,z-.033],[mid+.009,y1-.008,z-.033],.038,.045,M.shutter,.43);
  // Individual tilted louvres include exposed end grain at broken ends.
  const blade=(a,b,y,i,broken)=>{
    const pitch=.037+.021*Math.sin(i*1.7),depth=.126;
    const ends=[a,(a+b)*.51,b],sag=[0,-.007*(1+i%3),broken?.015:0];
    for(let j=0;j<2;j++){
      const l=ends[j],r=ends[j+1],yl=y+sag[j],yr=y+sag[j+1],front=z+.045,backZ=front-depth;
      const lr=broken&&j===1?r-.052:r,variance=.2+i*.039;
      g.quad([l,yl,front],[lr,yr,front],[r,yr+pitch,backZ],[l,yl+pitch,backZ],M.shutter,variance,unit([0,1,pitch/depth]),
        [[l,0],[lr,0],[r,depth],[l,depth]]);
      g.quad([l,yl-.017,front],[lr,yr-.017,front],[lr,yr,front],[l,yl,front],M.shutter,variance,[0,0,1]);
      g.quad([l,yl-.017,front],[lr,yr-.017,front],[r,yr+pitch-.017,backZ],[l,yl+pitch-.017,backZ],M.shutter,variance,[0,-1,-.25]);
      if(j===1)g.quad([lr,yr,front],[lr,yr-.017,front],[r,yr+pitch-.017,backZ],[r,yr+pitch,backZ],M.brightWood,.72,[1,0,0]);
    }
  };
  for(let i=0;i<14;i++){
    const y=y0+.078+i*.0895;
    if(i===9||i===10)blade(x0+.013,mid+(i===9?.16:.035),y,i,true);
    else if(i===4){blade(x0+.013,mid-.19,y,i,true);blade(mid-.039,x1-.016,y+.006,i,false);}
    else blade(x0+.012,x1-.011,y,i,false);
    g.tube([mid,y,z+.041],[mid,y,z+.055],.008,.007,M.oxide,rnd(),6);
  }
  // Corrugated roof, with a thin corrugated fascia visible against the sky.
  const top=(x,zz)=>3.12-.031*x-.105*(zz-z)+.019*Math.cos(TAU*x/.122);
  const roofL=left-.26,roofR=right+.27,bz=back-.25,fz=z+.371;
  const count=Math.ceil((roofR-roofL)/.020);
  for(let i=0;i<count;i++){
    const a=roofL+(roofR-roofL)*i/count,b=roofL+(roofR-roofL)*(i+1)/count;
    const A=[a,top(a,bz),bz],B=[a,top(a,fz),fz],C=[b,top(b,fz),fz],D=[b,top(b,bz),bz];
    g.quad(A,B,C,D,M.zinc,.45);
    g.quad(B,C,add(C,[0,-.012,0]),add(B,[0,-.012,0]),M.oxide,.81,[0,0,1]);
  }
  for(const zz of [z+.24,.07,-.91,-2.05])g.beam([roofL+.03,top(roofL,zz)-.077,zz],[roofR-.015,top(roofR,zz)-.077,zz],.127,.09,M.timber,.64);
  for(let x=left;x<right+.12;x+=.55)g.beam([x,top(x,bz)-.103,bz],[x,top(x,fz)-.087,fz],.105,.078,M.timber,.58,[1,0,0]);
  // A length of oxidised duct and its brackets, just above the bottom board.
  g.tube([.54,.518,z+.035],[.54,.518,z+.246],.067,.060,M.oxide,.61,19);
  g.tube([.54,.518,z+.24],[1.18,.489,z+.24],.071,.064,M.zinc,.28,24);
  for(const x of [.592,.972])g.tube([x,.51,z+.24],[x+.019,.51,z+.24],.078,.077,M.oxide,.42,20);
  drum(g,1.37,-.82,.276,.85,-.023,M.blueDrum,.58);
  drum(g,2.065,-.58,.292,.873,.085,M.drum,.36);
}

function buildWindows(g){
  const rng=random(91035);
  const bottom=.315,top=2.915,z=0;
  const uprights=[-3.26,-1.804,-.688,.565,1.724,3.005];
  // The deep sill, thin beads and stepped mouldings have different sun angles.
  g.box(-3.45,.01,-.13,3.28,bottom-.085,.15,M.rock,.57);
  function horizontal(x0,x1,y,depth,width,thick,mat,seed){
    g.beam([x0,y,depth],[x1,y,depth],width,thick,mat,seed,[0,0,1],.008);
  }
  horizontal(-3.43,3.26,bottom-.012,.021,.117,.204,M.timber,.34);
  horizontal(-3.43,3.26,bottom+.048,.084,.026,.127,M.brightWood,.58);
  horizontal(-3.43,3.26,top,.005,.157,.197,M.timber,.36);
  horizontal(-3.43,3.26,top-.09,.065,.034,.103,M.brightWood,.57);
  for(const x of uprights){
    g.beam([x,bottom+.014,z],[x+.006,top-.04,z],.104,.17,M.timber,rng(),[0,0,1],.008);
    for(const side of [-1,1]){
      const s=x+side*.047;
      g.beam([s,bottom+.061,.081],[s,top-.05,.081],.019,.038,M.brightWood,rng(),[0,0,1],.005);
    }
    for(const y of [.496,1.372,2.726])g.tube([x+.011,y,.083],[x+.011,y,.091],.009,.006,M.oxide,.41,7);
  }
  const bottomPane=.644,div=1.584,transom=2.433;
  for(let i=0;i<uprights.length-1;i++){
    const a=uprights[i]+.052,b=uprights[i+1]-.052;
    const open=i===2;
    horizontal(a,b,transom,0,open?.045:.074,.093,M.timber,.38);
    horizontal(a,b,transom-.032,.038,.014,.036,M.brightWood,.43);
    for(let j=1;j<3;j++){
      const x=a+(b-a)*j/3;
      g.beam([x,transom+.029,-.021],[x+.004,top-.064,-.021],.019,.034,M.timber,rng());
    }
    if(open)continue;
    for(const y of [bottomPane,div,transom-.088]){
      horizontal(a,b,y,.015,y===div?.047:.082,.093,M.timber,.53);
      horizontal(a,b,y+.030,.062,.018,.032,M.brightWood,rng());
      horizontal(a,b,y-.031,.054,.012,.03,M.timber,rng());
    }
    for(const x of [a+.036,b-.036])g.beam([x,bottomPane+.018,.017],[x,transom-.073,.017],.069,.098,M.timber,rng());
    for(let j=1;j<=2;j++){
      const x=a+(b-a)*j/3;
      g.beam([x,bottomPane+.041,-.005],[x+.002,div-.017,-.005],.017,.03,M.timber,rng());
      g.beam([x,bottom+.051,-.024],[x,bottomPane-.046,-.024],.016,.027,M.timber,rng());
    }
    horizontal(a+.066,b-.065,1.105,-.005,.019,.031,M.timber,.49);
    const lock=(a+b)*.5;
    g.box(lock-.031,div+.024,.028,lock+.031,div+.041,.077,M.oxide,.31);
    g.beam([lock-.019,div+.044,.057],[lock+.043,div+.053,.069],.013,.021,M.rail,.88);
  }
  // Short broken sections along the cornice; solid side walls frame the room.
  for(const x of [-2.26,-.958,.954,2.07]){
    g.beam([x-.12,top-.022,-.049],[x,top-.188,-.093],.061,.056,M.timber,.43);
    g.tri([x,top-.17,-.064],[x+.018,top-.272,-.095],[x+.026,top-.158,-.064],M.brightWood,.61);
  }
  g.box(-3.51,0,-.24,-3.33,2.98,4.61,M.timber,.42);
  g.box(3.20,0,-.20,3.38,3.01,4.61,M.timber,.56);
  for(const x of [-3.2,-2.35,-1.24,-.18,.89,1.95,3.01])
    g.beam([x,3.02,-.28],[x,3.075,4.25],.142,.106,M.timber,rng(),[1,0,0]);
  g.box(-3.4,3.092,1.12,3.29,3.155,4.24,M.timber,.47);
  g.beam([-1.44,.038,.78],[-.61,.061,.99],.069,.036,M.brightWood,.49,[0,1,0]);
}

function stone(g,x,z,width,height,seed){
  const rnd=random(seed),ring=[],count=6+Math.floor(rnd()*3),phi=rnd()*TAU;
  const ratio=.52+rnd()*.66,shift=(rnd()-.5)*width*.39;
  const top=[x+shift,height,z+(rnd()-.5)*width*.19],v=rnd();
  for(let i=0;i<count;i++){
    const a=phi+TAU*(i+.17*rnd())/count,r=width*(.72+.32*rnd());
    ring.push([[x+Math.cos(a)*r,-.018,z+Math.sin(a)*r*ratio],
      [x+Math.cos(a)*r*(.49+.31*rnd())+shift*.45,height*(.34+rnd()*.46),z+Math.sin(a)*r*ratio*.77]]);
  }
  for(let i=0;i<count;i++){
    const a=ring[i],b=ring[(i+1)%count];
    g.quad(a[0],a[1],b[1],b[0],M.rock,v);
    g.tri(a[1],top,b[1],M.rock,v);
  }
}
function shrub(g,x,z,size,rng,grass){
  const tuft=Math.round((grass?10:8)+rng()*15),v=rng();
  function stem(a,b,r,mat){
    const direction=sub(b,a),side=unit(cross(direction,[.35,.04,1]));
    g.quad(sub(a,mul(side,r)),add(a,mul(side,r)),add(b,mul(side,r*.43)),sub(b,mul(side,r*.43)),mat,v,[.2,.95,.14],[[0,0],[.1,0],[.1,1],[0,1]]);
  }
  for(let i=0;i<tuft;i++){
    const a=TAU*rng(),r=size*(.16+.86*rng()),h=size*(.37+.89*rng());
    const base=[x+.19*r*Math.cos(a),.002,z+.19*r*Math.sin(a)];
    const tip=[x+Math.cos(a)*r+.14*size,h,z+Math.sin(a)*r],mid=[x+Math.cos(a)*r*.56,h*.49,z+Math.sin(a)*r*.56];
    stem(base,mid,size*(grass?.013:.022),M.straw);
    stem(mid,tip,size*(grass?.009:.014),grass?M.straw:M.leaf);
    if(grass)continue;
    for(let j=0;j<4;j++){
      const k=.14+j*.22,p=add(mid,mul(sub(tip,mid),k)),angle=a+(j%2===0?1:-1)*(.48+rng()*.90);
      const b=add(p,[Math.cos(angle)*size*.26,size*(.07+rng()*.19),Math.sin(angle)*size*.26]);
      stem(p,b,size*.013,M.straw);
      const s=mul(unit([Math.sin(angle),.25,-Math.cos(angle)]),size*(.063+.045*rng()));
      const t=add(b,[.066*size,.16*size,.045*size]);
      g.tri(sub(b,s),add(b,s),t,M.leaf,.7*v+.3*rng(),[0,.85,.5],[[0,0],[.1,.4],[.06,1]]);
      g.tri(p,sub(b,s),t,M.leaf,v,[.7,.6,.16],[[0,0],[.1,.6],[.05,1]]);
    }
  }
}
const shots=[
  {duration:4.8,axis:unit([-.54,0,-.85]),sun:unit([.34,.79,.51]),focus:[0,1,0],shadowSize:13.5},
  {duration:4.0,axis:unit([.37,0,-.93]),sun:unit([-.56,.72,.43]),focus:[0,1,0],shadowSize:7.5},
  {duration:4.7,axis:unit([-.085,0,-1]),sun:unit([-.59,.64,-.50]),focus:[0,1,0],shadowSize:7.5}
];
function terrain(g,shot){
  const f=shots[shot].axis,right=[-f[2],0,f[0]],off=shot*72.37;
  function ridge(range,depth,span,reach,amplitude){
    const nx=241,nz=32,rows=[];
    for(let i=0;i<=nx;i++){
      const s=(i/nx-.5)*span,ss=s+off+range*51.9;
      const wav=heightNoise(ss*.041,3.83)*4.5+heightNoise(ss*.085,7.34)*2.6;
      const spine=.46+.21*heightNoise(ss*.069,6.3);
      let crest=.16+.65*heightNoise(ss*.046,off+range*6.1)+.19*heightNoise(ss*.14,28.45);
      if(shot===0 && range===0){
        // A low saddle behind the coach, with a closer eroded bluff to the right.
        crest*=.32+.95/(1+Math.exp(-(s-8)*.17))+.28*Math.exp(-((s+28)**2)/180);
      }
      const row=[];
      for(let j=0;j<=nz;j++){
        const t=j/nz,zz=depth+t*reach+wav;
        const flank=t<spine?t/spine:(1-t)/(1-spine);
        const lift=Math.pow(Math.max(0,flank),t<spine?.87:.73);
        const wash=heightNoise(ss*.24+4.*t,t*4.6+range);
        const gully=Math.abs(2*heightNoise(ss*.33+t*3.5,t*3.9+off)-1);
        const crag=heightNoise(ss*.70,zz*.79)*.4+heightNoise(ss*1.66,zz*1.43)*.17;
        const y=Math.max(-.27,amplitude*(crest*lift+(wash-.44)*.22*lift+.095*gully*lift)+crag*lift-.27);
        row.push([f[0]*zz+right[0]*s,y,f[2]*zz+right[2]*s]);
      }
      rows.push(row);
    }
    // Blend vertex normals at small-scale talus. The silhouette stays broken.
    const normals=rows.map((row,i)=>row.map((p,j)=>{
      const across=sub(rows[Math.min(nx,i+1)][j],rows[Math.max(0,i-1)][j]);
      const away=sub(row[Math.min(nz,j+1)],row[Math.max(0,j-1)]);
      return unit(cross(across,away));
    }));
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],pts=corners.map(([ii,jj])=>rows[ii][jj]);
      const face=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
      g.skin(pts,corners.map(([ii,jj])=>unit(add(mul(normals[ii][jj],.73),mul(face,.27)))),pts.map(p=>[p[0],p[2]]),M.ridge,.24+range*.2);
    }
  }
  if(shot===0){ridge(2,106,310,37,22);ridge(1,58,230,30,13.4);ridge(0,31,163,24,12.4);}
  else if(shot===1){ridge(2,122,320,31,14.8);ridge(1,83,228,22,7.25);}
  else {ridge(2,138,360,37,13.5);ridge(1,90,248,23,5.1);}
}
function buildWorld(shot){
  const g=new Mesh(),rng=random(26042+shot*265);
  if(shot===0)buildBus(g);
  if(shot===1)buildHut(g);
  if(shot===2)buildWindows(g);
  const extent=shot===0?28:18;
  for(let i=0;i<(shot===0?1320:700);i++){
    const x=(rng()-.5)*extent*1.8,z=(rng()-.46)*extent*1.8;
    const r=(.011+.122*rng()**3)*(shot===0?1:.61);
    stone(g,x,z,r,r*(.28+.75*rng()),i+shot*10000);
  }
  if(shot===0){
    for(const [x,z,r,h] of [[4.65,3.45,.64,.34],[4.86,3.93,.27,.15],[-3.5,4.65,.32,.115],[-4.89,-2,.51,.28],[1.68,1.52,.17,.07]])
      stone(g,x,z,r,h,Math.round(21000+r*1000));
  }
  const f=shots[shot].axis,side=[-f[2],0,f[0]];
  for(let i=0;i<(shot===0?125:565);i++){
    const d=3+rng()**1.1*85,s=(rng()-.5)*(11+d*1.18),x=f[0]*d+side[0]*s,z=f[2]*d+side[2]*s;
    if(shot===1&&x<1.4&&z>-3.65&&x>-5)continue;
    const size=shot===0?.05+rng()*.15:.105+.35*rng()**1.9;
    shrub(g,x,z,size,rng,shot===0||rng()<.44);
  }
  if(shot===2){
    for(const [x,z,r] of [[1.19,-2.16,.27],[-1.24,-3.38,.30],[.18,-9.37,.25],[1.84,-5.42,.19]])
      shrub(g,x,z,r,rng,true);
  }
  const shadowCount=g.count;
  g.quad([-235,-.008,235],[235,-.008,235],[235,-.008,-235],[-235,-.008,-235],M.sand,.5,[0,1,0]);
  terrain(g,shot);
  return {vertices:g.packed(),shadowCount};
}
