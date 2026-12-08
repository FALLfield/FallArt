// A tiny, fixed-camera software renderer. Geometry, yarn, glass and light are generated here.
const Room = (() => {
  'use strict';
  const W = 432, H = 768, N = W * H;
  const TAU = Math.PI * 2;
  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, n) => { const t = clamp((n - a) / (b - a)); return t * t * (3 - 2 * t); };
  const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x/l); };
  const sub = (a,b) => a.map((v,k) => v-b[k]);
  const fract = n => n - Math.floor(n);
  const lattice = new Float32Array(65536);
  let state = 384901;
  const random = () => { state = (Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296; };
  for (let i=0; i<lattice.length; i++) lattice[i] = random();
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y), a=i&255, b=(j&255)<<8;
    let f=x-i, g=y-j; f=f*f*(3-2*f); g=g*g*(3-2*g);
    const c=(i+1)&255, d=((j+1)&255)<<8;
    return mix(mix(lattice[b+a],lattice[b+c],f),mix(lattice[d+a],lattice[d+c],f),g);
  }
  function cloudNoise(x,y) {
    return .51*noise(x,y)+.26*noise(1.96*x-7,2.17*y+3)+.13*noise(4.2*x+1,4.4*y)+.067*noise(8.5*x,8.8*y-2)+.033*noise(17*x,18*y);
  }

  const eye=[1.18,1.61,4.5], target=[-.27,1.15,-.46];
  const forward=unit(sub(target,eye)), right=unit(cross(forward,[0,1,0])), up=cross(right,forward);
  const lens=H*.5/Math.tan(29*Math.PI/180);
  function project(p) {
    const v=sub(p,eye), z=dot(v,forward);
    return [W*.5+dot(v,right)*lens/z, H*.5-dot(v,up)*lens/z, z];
  }
  const M={wall:1, plaster:2, ceiling:3, rug:4, water:5, wood:6, oak:7, trim:8,
    black:10, silver:11, screen:12, grille:13, cloth:14, brass:16,
    sill:17, slat:18, outside:19, tape:20, label:21, seam:22, dial:23, seatSide:24};
  const depth=new Float32Array(N), material=new Uint8Array(N), item=new Uint8Array(N);
  const normal=new Float32Array(N*3), local=new Float32Array(N*3), rays=new Float32Array(N*3);
  const leftWall=-2.18, backWall=-1.71, ceiling=3.66;
  const lamp=unit([-.64,1,.63]), lightX=unit(cross([0,1,0],lamp)), lightY=cross(lamp,lightX);
  const shadowSize=640, shadowScale=89, shadow=new Float32Array(shadowSize*shadowSize);
  shadow.fill(1e4);
  function shadowPoint(p) {return [320+shadowScale*dot(p,lightX),365-shadowScale*dot(p,lightY),-dot(p,lamp)];}
  function setPlanes() {
    for(let y=0; y<H; y++) for(let x=0; x<W; x++) {
      const i=y*W+x, k=i*3, u=(x+.5-W*.5)/lens, v=(H*.5-y-.5)/lens;
      for(let j=0;j<3;j++) rays[k+j]=forward[j]+right[j]*u+up[j]*v;
      const dx=rays[k],dy=rays[k+1],dz=rays[k+2];
      let d=(backWall-eye[2])/dz, m=M.wall, n=2, sign=1;
      const wallD=(leftWall-eye[0])/dx, floorD=-eye[1]/dy, ceilD=(ceiling-eye[1])/dy;
      if(wallD>0 && wallD<d){d=wallD;m=M.plaster;n=0;}
      if(ceilD>0 && ceilD<d){d=ceilD;m=M.ceiling;n=1;sign=-1;}
      if(floorD>0 && floorD<d) {
        d=floorD; n=1; sign=1;
        const wx=eye[0]+dx*d, wz=eye[2]+dz*d;
        const bank=.67-.28*wz+.24*Math.sin(wz*2.2)+.23*noise(wx*5,wz*3)+.12*noise(wx*28,wz*19);
        m=wx>bank ? M.water:M.rug;
      }
      depth[i]=d; material[i]=m; normal[k+n]=sign;
    }
  }

  // Each model vertex carries world position, a smooth normal, and normalized local coordinates.
  // Shadows and the photograph share triangles, so even the TV aerial casts a shadow.
  const identity=p=>p;
  let place=identity, groupId=0, castsShadow=true;
  function group(pos, yaw, pitch, fn) {
    const parent=place, c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
    place=p=>{
      const y=p[1]*a-p[2]*b, z=p[1]*b+p[2]*a;
      return parent([pos[0]+p[0]*c+z*s,pos[1]+y,pos[2]+z*c-p[0]*s]);
    };
    fn(); place=parent;
  }
  function vertex(p,n,uv) {
    const world=place(p);
    const tip=place(p.map((a,j)=>a+n[j]));
    return {p:project(world), s:shadowPoint(world), n:unit(sub(tip,world)), uv};
  }
  function triangle(a,b,c,mat) {
    if(castsShadow) scan(a,b,c,mat,true);
    scan(a,b,c,mat,false);
  }
  function scan(a,b,c,mat,light) {
    const pa=light?a.s:a.p,pb=light?b.s:b.p,pc=light?c.s:c.p;
    if(!light && Math.min(pa[2],pb[2],pc[2])<.04) return;
    const w=light?shadowSize:W,h=light?shadowSize:H;
    const x0=Math.max(0,Math.ceil(Math.min(pa[0],pb[0],pc[0])-.5));
    const x1=Math.min(w-1,Math.floor(Math.max(pa[0],pb[0],pc[0])-.5));
    const y0=Math.max(0,Math.ceil(Math.min(pa[1],pb[1],pc[1])-.5));
    const y1=Math.min(h-1,Math.floor(Math.max(pa[1],pb[1],pc[1])-.5));
    if(x0>x1 || y0>y1) return;
    const ax=pa[0],ay=pa[1],bx=pb[0],by=pb[1],cx=pc[0],cy=pc[1];
    const denom=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(denom)<.00001)return;
    const da=(by-cy)/denom,db=(cy-ay)/denom, ea=(cx-bx)/denom,eb=(ax-cx)/denom;
    for(let y=y0;y<=y1;y++){
      let u=da*(x0+.5-cx)+ea*(y+.5-cy),v=db*(x0+.5-cx)+eb*(y+.5-cy);
      for(let x=x0;x<=x1;x++,u+=da,v+=db){
        let t=1-u-v;
        if(u<-.000001 || v<-.000001 || t<-.000001)continue;
        const i=y*w+x;
        if(light){const z=u*pa[2]+v*pb[2]+t*pc[2]; if(z<shadow[i])shadow[i]=z;continue;}
        let U=u/pa[2],V=v/pb[2],T=t/pc[2];
        const z=1/(U+V+T);
        if(z>=depth[i])continue;
        depth[i]=z; material[i]=mat;item[i]=groupId;
        U*=z;V*=z;T*=z;
        for(let j=0;j<3;j++){
          normal[i*3+j]=a.n[j]*U+b.n[j]*V+c.n[j]*T;
          local[i*3+j]=a.uv[j]*U+b.uv[j]*V+c.uv[j]*T;
        }
      }
    }
  }

  const faces=[
    [[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],
    [[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],
    [[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]
  ];
  function box(pos,size,mat,power=0,subdiv=1,warp=null) {
    const half=size.map(v=>v*.5);
    for(const [axis,u,v] of faces) {
      const grid=[];
      function sample(a,b) {
        let q=axis.map((n,j)=>n+u[j]*a+v[j]*b);
        if(power){const length=Math.pow(q.reduce((sum,n)=>sum+Math.pow(Math.abs(n),power),0),1/power);
          q=q.map(n=>n/length);}
        if(warp) q=warp(q);
        return q;
      }
      for(let j=0;j<=subdiv;j++) for(let i=0;i<=subdiv;i++){
        const a=i*2/subdiv-1,b=j*2/subdiv-1, q=sample(a,b);
        let n=axis;
        if(power){
          const q1=sample(a+.0006,b),q2=sample(a,b+.0006);
          n=unit(cross(sub(q1,q).map((s,k)=>s*half[k]),sub(q2,q).map((s,k)=>s*half[k])));
        }
        grid.push(vertex(pos.map((s,k)=>s+q[k]*half[k]),n,q));
        if(i && j) {const d=grid.length-1, c=d-1, b=d-subdiv-1, a=b-1;
          triangle(grid[a],grid[b],grid[d],mat); triangle(grid[a],grid[d],grid[c],mat);}
      }
    }
  }
  function pipe(points,radius,mat,sides=8) {
    let last=null;
    for(let j=0;j<points.length;j++){
      const p=points[j], t=unit(sub(points[Math.min(points.length-1,j+1)],points[Math.max(0,j-1)]));
      const a=unit(cross(t,Math.abs(t[1])>.95?[0,0,1]:[0,1,0])), b=cross(t,a),ring=[];
      const r=Array.isArray(radius)?radius[j]:radius;
      for(let i=0;i<sides;i++){
        const f=i*TAU/sides, n=a.map((x,k)=>x*Math.cos(f)+b[k]*Math.sin(f));
        ring.push(vertex(p.map((x,k)=>x+n[k]*r),n,[Math.cos(f),j/(points.length-1),Math.sin(f)]));
      }
      if(last)for(let i=0;i<sides;i++){const k=(i+1)%sides;
        triangle(last[i],last[k],ring[k],mat);triangle(last[i],ring[k],ring[i],mat);}
      last=ring;
    }
  }
  function windowUnit(cx,bottom,width,height) {
    group([cx,bottom,backWall+.036],0,0,()=>{
      box([0,height/2,0],[width,height,.07],M.outside);
      for(const s of [-1,1]){
        box([s*(width/2+.021),height/2,.02],[.052,height+.09,.09],M.sill);
        box([0,(s+1)*height/2,.03],[width+.09,.046,.09],M.sill);
      }
      box([0,0,.061],[width+.145,.047,.19],M.sill);
      box([0,height-.024,.081],[width+.028,.064,.117],M.slat);
      const count=Math.floor(height/.049);
      for(let i=1;i<count;i++) {
        group([0,i*height/count,.079],0,-.53+.075*Math.sin(i*2.6),()=>{
          box([0,0,0],[width-.021,.009,.058],M.slat);
        });
      }
      for(const s of [-1,1])pipe([[s*width*.31,.018,.09],[s*width*.315,height-.015,.096]],.0041,M.sill,5);
      const px=width*.43;
      pipe([[px,height-.03,.12],[px+.008,.27,.12],[px+.013,.24,.119]],.0036,M.trim,5);
      box([px+.013,.22,.119],[.022,.045,.019],M.sill,4,3);
    });
  }
  function architecture() {
    groupId=1;castsShadow=false;
    windowUnit(.68,1.51,.79,1.92);
    windowUnit(2.29,1.51,.66,1.92);
    box([.6,.065,backWall+.021],[5.6,.13,.043],M.trim);
    box([.6,.135,backWall+.026],[5.6,.018,.055],M.sill);
    box([leftWall+.019,.07,1.65],[.04,.14,6.7],M.trim);
    box([.6,ceiling-.022,backWall+.009],[5.62,.045,.026],M.plaster);
    castsShadow=true;
  }
  function television() {
    groupId=2;
    group([-.8,0,-.72],.085,0,()=>{
      // Tapered legs, two shelves, taped cassettes and a loose mains lead.
      for(const x of [-.71,.71])for(const z of [-.27,.27])
        pipe([[x*1.08,.012,z*1.1],[x,.62,z]],[.025,.042],M.oak,9);
      box([0,.623,0],[1.65,.058,.71],M.oak,18,4);
      box([0,.216,0],[1.51,.036,.59],M.oak);
      for(let i=0;i<3;i++)group([-.21+i*.019,.254+i*.049,.073],.06-i*.08,0,()=>{
        box([0,0,0],[.48,.045,.24],M.tape);
        box([-.022,.001,.122],[.31,.020,.002],M.label);
      });
      for(const x of [-.49,.48])box([x,.676,0],[.14,.056,.44],M.black);
      // Veneer case, stepped front moulding and a curved phosphor face.
      box([0,1.144,-.03],[1.49,.934,.68],M.wood,15,10);
      box([0,1.145,.296],[1.421,.858,.044],M.trim,18,7);
      box([-.146,1.155,.332],[1.064,.785,.076],M.silver,8,9);
      box([-.146,1.154,.355],[1.025,.745,.092],M.black,6.6,10);
      box([-.146,1.151,.384],[.948,.663,.121],M.screen,4.9,14);
      box([.518,1.15,.331],[.258,.781,.042],M.grille,20,6);
      for(let k=0;k<2;k++){
        const y=1.419-k*.209;
        pipe([[.514,y,.343],[.514,y,.364],[.514,y,.375]],[.091,.091,.086],M.silver,36);
        pipe([[.514,y,.37],[.514,y,.395],[.514,y,.402],[.514,y,.403]],[.077,.077,.068,.0005],M.dial,36);
        group([.514,y,.405],0,0,()=>{
          pipe([[-.012,-.026,0],[.024,.047,0]],.0045,M.sill,5);
        });
        for(let j=0;j<11;j++){
          const a=j*.43-2.13;
          box([.514+.103*Math.sin(a),y+.101*Math.cos(a),.356],[.009,.006,.003],M.label);
        }
      }
      box([.51,.823,.358],[.119,.021,.012],M.black);
      box([.565,.825,.365],[.007,.008,.007],M.brass);
      for(let j=0;j<9;j++)box([.739,1.256-j*.027,-.053],[.008,.009,.381],M.black);
      box([-.12,1.616,-.145],[.24,.053,.135],M.black,4,5);
      const antennas=[
        [[-.17,1.621,-.14],[-.47,1.959,-.14],[-.66,2.181,-.142]],
        [[-.08,1.621,-.14],[.14,2.024,-.17],[.262,2.252,-.195]]
      ];
      for(const a of antennas){pipe(a,[.008,.005,.003],M.silver,6);box(a[2],[.012,.018,.012],M.black);}
      pipe([[.39,.98,-.32],[.50,.40,-.38],[.60,.026,-.32],[.85,.014,-.18],[.94,.012,.16],[1.12,.012,.19]],.008,M.black);
    });
  }

  function padding(q,seat) {
    const [x,y,z]=q;
    if(seat) {
      const dip=.095*Math.exp(-2.8*(x*x+z*z))*Math.max(0,y);
      return [x,y-dip,z];
    }
    let dent=0;
    for(const c of [-.48,.46]){
      const dx=x-c,dy=y-.04-.06*c, r=Math.sqrt(dx*dx+dy*dy);
      dent+=.19*Math.exp(-r*r*78)+.027*Math.exp(-r*3.8)*Math.cos(5*Math.atan2(dy,dx)+r*10);
    }
    dent+=.018*Math.sin(x*23+y*2)*Math.pow(Math.abs(y),5);
    return [x+.011*Math.sin(y*7+x*4),y,z-dent*Math.pow(Math.max(0,z),3)];
  }
  function cushion(pos,size,seat) {
    const pow=3.8,warp=q=>padding(q,seat);
    box(pos,size,M.cloth,pow,18,warp);
    const contour=[],fixed=.87, r=Math.pow(1-Math.pow(fixed,pow),1/pow);
    const edge=a=>Math.sign(a)*Math.pow(Math.abs(a),2/pow)*r;
    for(let i=0;i<=88;i++){
      const a=i*TAU/88, b=edge(Math.cos(a)),c=edge(Math.sin(a));
      const q=warp(seat?[b,fixed,c]:[b,c,fixed]);
      contour.push(q.map((n,j)=>pos[j]+n*size[j]*.5));
    }
    pipe(contour,.006,M.seam,6);
  }
  function seat(position,yaw,width,id) {
    groupId=id;
    group(position,yaw,0,()=>{
      for(const x of [-1,1])for(const z of [-1,1]){
        pipe([[x*(width*.5-.14),.007,z*.34],[x*(width*.5-.14),.167,z*.335]],[.040,.068],M.oak);
      }
      box([0,.17,0],[width-.125,.088,.82],M.oak,12,5);
      box([0,.336,.01],[width-.052,.32,.91],M.seatSide,7,8);
      box([0,.67,-.348],[width-.08,.838,.252],M.cloth,5.5,10);
      for(const side of [-1,1]){
        const xx=side*(width*.5-.107);
        box([xx,.535,.018],[.235,.53,.95],M.seatSide,4.4,12);
        group([xx,.74,.035],0,-.076,()=>{
          box([0,0,0],[.285,.241,1.03],M.cloth,3.3,13);
          const rim=[];
          for(let j=0;j<=56;j++){
            const a=j*TAU/56;
            rim.push([.119*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.66),
                      .100*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.66),.441]);
          }
          pipe(rim,.0045,M.seam,6);
        });
      }
      const count=width>1.6?2:1,inner=width-.398, stride=inner/count;
      for(let j=0;j<count;j++){
        const x=(j-(count-1)*.5)*stride;
        cushion([x,.539,.101],[stride-.017,.208,.739],true);
        group([x,.867,-.218],j*.026-.014,-.155-.021*j,()=>{
          cushion([0,0,0],[stride+.054,.564,.267],false);
        });
      }
    });
  }
  // A cloud photograph substitute made from a height field with a displaced light sample.
  const skyW=384,skyH=240,sky=new Uint8ClampedArray(skyW*skyH*3);
  function buildSky(){
    for(let y=0;y<skyH;y++)for(let x=0;x<skyW;x++){
      const u=x/skyW,v=y/skyH,k=(y*skyW+x)*3;
      const h=cloudNoise(u*4.4+15,v*5.2+3.8);
      const edge=.48+.14*Math.cos(v*8.1+.7)+.08*Math.sin(u*6.3+.2);
      const cloud=smooth(edge-.039,edge+.035,h);
      const high=clamp(.46+(h-cloudNoise(u*4.4+15.06,v*5.2+3.94))*4.3+(h-.5)*1.35);
      sky[k]=mix(24+68*v,108+133*high,cloud);
      sky[k+1]=mix(93+78*v,137+108*high,cloud);
      sky[k+2]=mix(173+44*v,158+89*high,cloud);
    }
  }
  function skyAt(u,v){
    return (clamp(Math.floor(v*skyH),0,skyH-1)*skyW+clamp(Math.floor(u*skyW),0,skyW-1))*3;
  }
  const surfaceMask=new Uint8Array(N);
  const aoTaps=[[-5,2],[6,3],[-2,-6],[1,7],[-11,5],[10,-7]];
  function nearbyDepth(x,y){return depth[clamp(y,0,H-1)*W+clamp(x,0,W-1)];}
  function ambient(i,x,y) {
    let ao=0,d=depth[i];
    for(const delta of aoTaps){
      const dd=d-nearbyDepth(x+delta[0],y+delta[1]);
      if(dd>.015 && dd<.49) ao+=Math.min(1,dd*10)*Math.max(0,1-dd*1.9);
    }
    return 1-ao*.052;
  }
  function shadeImage(){
    const out=new ImageData(W,H), pixels=out.data;
    for(let iy=0;iy<H;iy++)for(let ix=0;ix<W;ix++){
      const i=iy*W+ix,k=i*3,m=material[i],d=depth[i];
      const x=eye[0]+d*rays[k],y=eye[1]+d*rays[k+1],z=eye[2]+d*rays[k+2];
      const nx=normal[k],ny=normal[k+1],nz=normal[k+2];
      const u=local[k],v=local[k+1],w=local[k+2];
      const grit=lattice[((ix*19+iy*811+iy*ix*11)^((ix+iy)<<7))&65535]-.5;
      let r=100,g=100,b=100,emit=0,shine=0;
      let nl=Math.max(0,nx*lamp[0]+ny*lamp[1]+nz*lamp[2]);
      // Broad key illumination and a smaller, warm shaft projected through a blind.
      const sx=Math.round(320+shadowScale*(x*lightX[0]+y*lightX[1]+z*lightX[2]));
      const sy=Math.round(365-shadowScale*(x*lightY[0]+y*lightY[1]+z*lightY[2]));
      let lit=1;
      if(sx>2 && sx<shadowSize-3 && sy>2 && sy<shadowSize-3 && nl>0){
        const sd=-x*lamp[0]-y*lamp[1]-z*lamp[2]-.024, si=sy*shadowSize+sx;
        lit=1-.25*((sd>shadow[si-2])+(sd>shadow[si+2])+(sd>shadow[si-shadowSize])+(sd>shadow[si+shadowSize]));
      }
      const distance=z-backWall, winX=x+.28*distance,winY=y+.726*distance;
      const sunWindow=smooth(.45,.34,Math.abs(winX-.68))*smooth(1.48,1.58,winY)*smooth(3.54,3.4,winY);
      const slats=smooth(.13,.7,Math.sin(winY*TAU/.049+z*.24))*.69+.16;
      const sun=sunWindow*slats*(.33+.67*clamp(ny+.27*nx));
      const ao=ambient(i,ix,iy);
      let light=(.59+.13*ny+.43*nl*(.24+.76*lit))*ao;
      switch(m){
        case M.wall:{
          const mottled=noise(x*2.5,y*1.9)*7+6*noise(x*10,y*9)+grit*3;
          const spill=24*Math.exp(-((x-.7)**2*1.6+(y-2.3)**2*.5));
          r=11+mottled*.45+spill*.28;g=14+mottled*.53+spill*.47;b=112+mottled+spill;
          // A torn strip of cloud crosses the painted plaster, below the writing.
          const drift=1.50+.265*x+.12*Math.sin(x*2.9);
          const field=cloudNoise(x*2.2+13,y*7.9+5);
          const torn=smooth(.68,.76,field+.29*(1-clamp(Math.abs(y-drift)/.43)));
          const bank=torn*smooth(.54,.13,Math.abs(y-drift))*.89;
          const sk=skyAt(fract(x*.27+.43),clamp(.51+(y-drift)*1.9));
          r=mix(r,sky[sk]*.66,bank);g=mix(g,sky[sk+1]*.85,bank);b=mix(b,sky[sk+2],bank);
          const corner=smooth(0,.37,Math.min(x-leftWall,y,ceiling-y));
          light=(.82+.08*corner+.1*lit);break;
        }
        case M.plaster:{
          const stain=noise(z*1.7,y*1.3)*14+noise(z*22,y*25)*2.8;
          const corner=clamp((z-backWall)*1.9,.69,1);
          r=(189+stain)*corner;g=(157+stain)*corner;b=(127+stain)*corner;
          light=.78+.10*y+noise(z*.69,y*.5)*.10; break;
        }
        case M.ceiling:{
          const joint=Math.min(Math.abs(fract(x/.61)-.5),Math.abs(fract(z/1.22)-.5));
          const pores=Math.max(0,noise(x*72,z*66)-.66)*30;
          const stucco=noise(x*110,z*93)*7+noise(x*2,z*2)*11-pores-12*smooth(.008,0,joint);
          r=154+stucco;g=145+stucco;b=130+stucco;
          light=.85+.11*noise(x,z);break;
        }
        case M.rug:{
          const yarn=noise(x*451,z*393)*38+noise(x*187,z*114)*26+20*noise(x*21,z*19);
          const worn=13*noise(x*2.8,z*2.1)+9*Math.cos(x*47+z*1.7);
          r=68+yarn+worn;g=64+yarn*.93+worn;b=47+yarn*.82+worn;
          light*=.91;break;
        }
        case M.water:{
          const tide=noise(x*2+1,z*5.9)+.28*noise(x*5,z*17);
          const ripple=Math.sin(z*13+1.7*Math.sin(x*5+z*2.8)+5.7*tide);
          const du=x+.26+.032*ripple+.028*Math.sin(z*11+x*8);
          const dv=z-.11+.040*Math.sin(z*9+x*3+4*tide);
          const line=Math.min(Math.abs(fract(du/.29)-.5),Math.abs(fract(dv/.29)-.5));
          const joint=smooth(.051,.009,line);
          const wave=Math.sin(du*11.3+2.9*Math.sin(dv*9.4))+Math.sin(dv*16.4+3.2*tide);
          const net=(1-smooth(.035,.25,Math.abs(wave-.21)))*smooth(.29,.8,tide);
          const deep=clamp((x*.15+z*.18+.4));
          r=19+11*ripple+27*net+10*deep;g=102+53*deep+12*ripple+45*net;b=137+56*deep+9*ripple+38*net;
          r-=joint*14;g-=joint*23;b-=joint*19;
          light=.82+.18*lit;surfaceMask[i]=1;break;
        }
        case M.oak: case M.wood:{
          const woodX=nx*nx>.65?z:x;
          const grain=(ny>.6?z:y)*102+3.8*noise(woodX*2.4,y*8+z*9)+.42*Math.sin(woodX*17);
          const rings=.5+.5*Math.sin(grain+4.4*Math.sin(grain*.19));
          const fiber=noise(woodX*6.1,(y+z)*157);
          const amber=(m===M.wood?1:.72);
          r=(91+27*rings+31*fiber)*amber;g=(54+21*rings+23*fiber)*amber;b=(31+11*rings+17*fiber)*amber;
          shine=.16;break;
        }
        case M.cloth: case M.seatSide: case M.seam:{
          // Alternating warp and weft, broken ochre diamonds, rubbed pile, tuft creases.
          const s=(Math.abs(nx)>.64?z:x)*18.4, t=(Math.abs(ny)>.66?z:y)*19.2;
          const warp=noise(s*10,t*5.1), weft=noise(s*4.6,t*11.1);
          const a=fract(s+Math.floor(t)*.5)-.5, bb=fract(t)-.5;
          const sprig=Math.exp(-Math.pow((Math.abs(a)+Math.abs(bb)*.68-.23)*13,2))*
            (.35+.65*noise(s*2,t*2));
          const pile=13*noise(x*2+z*3,y*4)+10*noise(s*.85,t*.87)+19*warp+11*weft+sprig*14;
          const fold=3.7*Math.sin(v*11+5*u)+4.1*Math.sin(u*28+v*2.8)*Math.pow(Math.abs(v),3);
          const fade=.65+.35*Math.max(0,ny);
          const side=m===M.seatSide?.88:m===M.seam?.74:1;
          const near=item[i]===4;
          r=((near?61:79)+pile+fold+fade*17)*side;
          g=((near?46:48)+pile*.83+fold+fade*11)*side;
          b=((near?23:30)+pile*.64+fold+fade*7)*side;
          const recess=Math.max(0,.82-w)*smooth(.95,.70,Math.abs(u))*smooth(.91,.67,Math.abs(v))*Math.max(0,nz);
          light*=1-.16*recess;
          shine=.045;break;
        }
        case M.screen:{
          const uu=.5+u*.515, vv=.50-v*.515;
          const sk=skyAt(uu,vv);
          const falloff=1-.24*Math.pow(Math.min(1,u*u*.52+v*v*.71),1.4);
          const phosphor=(.94+.06*Math.sin(iy*2.92))*(.977+.023*Math.cos(ix*2.07));
          r=sky[sk]*falloff*phosphor*.97;g=sky[sk+1]*falloff*phosphor;b=sky[sk+2]*falloff*phosphor;
          const glint=Math.exp(-((u+.64)**2*23+(v-.73)**2*66));
          const reflectedBlind=Math.exp(-((u-.64+.06*v)**2*75+(v-.52)**2*26))*
            (.32+.68*smooth(-.4,.4,Math.sin((v-u*u*.08)*92)));
          r+=glint*22+reflectedBlind*28;g+=glint*23+reflectedBlind*26;b+=glint*18+reflectedBlind*20;
          emit=.99;surfaceMask[i]=2;break;
        }
        case M.outside:{
          const haze=noise(x*8,y*11)*20;
          r=220+haze;g=218+haze;b=199+haze;emit=1;break;
        }
        case M.slat: case M.sill:{
          const patina=noise(x*27,z*17+y*29)*12+(1-clamp(y/3.4))*7;
          r=230-patina;g=220-patina;b=195-patina;light=.57+.17*ny+.26*(1+Math.sin(y*31))*.5;
          if(m===M.slat)light+=.15*(nz*.7+ny);shine=.18;break;
        }
        case M.grille:{
          const holes=Math.cos(u*22*Math.PI)*Math.cos(v*78*Math.PI);
          const metal=holes>.02?22:47;
          r=metal+7;g=metal+5;b=metal;shine=.16;break;
        }
        case M.dial:{
          const ridge=Math.cos(Math.atan2(w,u)*26)>0?12:0;
          r=43+ridge;g=42+ridge;b=36+ridge;shine=.7;break;
        }
        case M.black: case M.tape:{
          r=m===M.tape?39:32;g=r-2;b=r-6;shine=.19;break;
        }
        case M.trim:r=72;g=65;b=51;shine=.2;break;
        case M.silver:r=166;g=160;b=140;shine=1;break;
        case M.label:r=174;g=162;b=132;break;
        case M.brass:r=251;g=101;b=45;emit=.8;break;
        default:r=44;g=40;b=33;
      }
      let spec=0;
      if(shine){
        const specDir=unit([lamp[0]-rays[k],lamp[1]-rays[k+1],lamp[2]-rays[k+2]]);
        spec=shine*107*Math.pow(Math.max(0,nx*specDir[0]+ny*specDir[1]+nz*specDir[2]),13)*lit;
      }
      if(m===M.rug || m===M.water){
        const cabinetShade=Math.exp(-((x+.8)**2*2.8+(z+.72)**2*6.3));
        const chairShade=Math.exp(-((x-.83)**2*2.7+(z+.04)**2*3.9));
        const sofaShade=Math.exp(-((x+.38)**2*3.4+(z-2.34)**2*1.5));
        light*=1-.38*Math.max(cabinetShade,chairShade,sofaShade);
      }
      light=mix(light,1,emit);
      const daylight=(1-emit)*sun*lit;
      const luma=(r+g+b)/3, vignette=1-.115*((ix/W-.47)**2*3+(iy/H-.44)**2*2);
      const film=grit*(4.7+.013*luma)+noise(ix*.05,iy*.054)*1.6;
      const p=i*4;
      pixels[p]=(r*(light+.34*daylight)+spec+2.4)*vignette+film;
      pixels[p+1]=(g*(light+.29*daylight)+spec*.97+2)*vignette+film;
      pixels[p+2]=(b*(light+.14*daylight)+spec*.92+3.7+3*(1-lit))*vignette+film;
      pixels[p+3]=255;
    }
    return out;
  }

  function finishPhoto(photo){
    const src=photo.data, result=new ImageData(W,H), dst=result.data;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=y*W+x,k=i*3,p=i*4;
      let r=src[p],g=src[p+1],b=src[p+2];
      if(material[i]===M.water){
        // Reflect the actual photographed TV, chair or far wall in the liquid floor.
        const d=depth[i],wx=eye[0]+rays[k]*d,wz=eye[2]+rays[k+2]*d;
        let rz=backWall,dist=(rz-wz)/rays[k+2];
        const candidates=[[-.34,-1.61,-.06,1.62],[.31,.12,1.49,1.14]];
        for(const [z,x1,x2,top] of candidates){
          const hit=(z-wz)/rays[k+2],xx=wx+hit*rays[k],yy=-hit*rays[k+1];
          if(hit>0 && hit<dist && xx>x1 && xx<x2 && yy<top && yy>.16){dist=hit;rz=z;}
        }
        const sample=project([wx+dist*rays[k],-dist*rays[k+1],rz]);
        const wiggle=noise(wx*9,wz*18)-.5;
        const xx=clamp(Math.round(sample[0]+wiggle*5),0,W-1);
        const yy=clamp(Math.round(sample[1]+wiggle*11+1.6*Math.sin(wz*45)),0,H-1);
        const q=(yy*W+xx)*4,f=.16+.17*clamp((2.7-wz)*.37);
        r=mix(r,src[q]*.7,f);g=mix(g,src[q+1]*.92,f);b=mix(b,src[q+2]+19,f);
      }
      const left=(y*W+Math.max(0,x-2))*4, right=(y*W+Math.min(W-1,x+1))*4;
      dst[p]=r*.87+src[left]*.13;dst[p+1]=g;dst[p+2]=b*.78+src[right+2]*.22;dst[p+3]=255;
    }
    return result;
  }
  function make(){
    buildSky();setPlanes();architecture();television();
    seat([.83,0,-.04],-.41,1.31,3);
    seat([-.38,0,2.34],1.16,1.88,4);
    const photo=finishPhoto(shadeImage());
    return {photo,material,item,surfaceMask,noise,wood:M.wood};
  }
  return {make,W,H};
})();
