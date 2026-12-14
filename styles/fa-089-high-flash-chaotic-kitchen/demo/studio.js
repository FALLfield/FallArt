"use strict";
function createStudio() {
  // FA-089 · centimetre-scale sets in an orthographic camera. Z is height above the worktop.
  const PI=Math.PI, TAU=PI*2,{sin,cos,sqrt,abs,floor,max,min,pow,exp}=Math;
  function sat(x){return x<0?0:x>1?1:x}
  function smooth(x){x=sat(x);return x*x*(3-2*x)}
  function mix(a,b,t){return a+(b-a)*t}
  function signed(x,p){return Math.sign(x)*pow(abs(x),p)}
  function generator(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
  let random=generator(89);
  function rand(a=0,b=1){return a+(b-a)*random()}
  function pick(a){return a[floor(random()*a.length)]}
  function surface(w,h){if(typeof document==='undefined')return new OffscreenCanvas(w,h);let c=document.createElement('canvas');c.width=w;c.height=h;return c}
  const field=Float32Array.from({length:65536},()=>random());
  function noise(x,y){
   let a=floor(x),b=floor(y),i=(a+131*b)&65535;
   x-=a;y-=b;x*=x*(3-2*x);y*=y*(3-2*y);
   return mix(mix(field[i],field[(i+1)&65535],x),mix(field[(i+131)&65535],field[(i+132)&65535],x),y)
  }
  function fb(x,y){
   return noise(x,y)*.48+noise(x*2.12+y*.38,y*2.12-x*.38)*.27+noise(x*5.4,y*5.4)*.16+noise(y*12,x*12)*.09
  }
  function rgb(h){let n=parseInt(h,16);return [n>>16,(n>>8)&255,n&255]}
  let paints=[];
  function paint(h,kind='',gloss=.12,rough=.015,extra=0){
   paints.push([...rgb(h),kind,gloss,rough,extra]);return paints.length-1
  }
  paint('100e0b');
  const W=880,H=1460,CX=W/2,TOP=90,SW=1560,SH=2048;
  const depth=new Float32Array(W*H),ids=new Uint16Array(W*H),shadows=new Float32Array(SW*SH);
  let mat,el,ce,cy,baseCount=0;
  function start(e,center,seed){
   el=sin(e);ce=cos(e);cy=center+TOP;
   mat=[1,0,0,0,1,0,0,0,1,0,0,0];
   depth.fill(-4000);ids.fill(0);shadows.fill(-4000);
   random=generator(seed);if(baseCount)paints.length=baseCount
  }
  function point(x,y,z){
   let m=mat;
   return [m[0]*x+m[1]*y+m[2]*z+m[9],m[3]*x+m[4]*y+m[5]*z+m[10],m[6]*x+m[7]*y+m[8]*z+m[11]]
  }
  function group(x,y,z,yaw,pitch,roll,fn){
   let m=mat,o=point(x,y,z),a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll);
   let r=[a*e-b*d*f,-b*c,a*f+b*d*e,b*e+a*d*f,a*c,b*f-a*d*e,-c*f,d,c*e];
   mat=[];
   for(let i=0;i<9;i+=3)for(let j=0;j<3;j++)mat.push(m[i]*r[j]+m[i+1]*r[j+3]+m[i+2]*r[j+6]);
   mat.push(...o);fn();mat=m
  }
  function vertex(x,y,z){
   let p=point(x,y,z),a=p[0],b=p[1],c=p[2];
   return [CX+a,cy-el*b-ce*c,-ce*b+el*c,780+a+.54*c,1024+b+.87*c,c]
  }
  // Scan-convert the same surface for the eye and the flash. No face culling on open vessels.
  function tri(a,b,c,id,k){
   let w=k?SW:W,h=k?SH:H,buf=k?shadows:depth;
   let ax=a[k],ay=a[k+1],az=a[k+2],bx=b[k],by=b[k+1],cx=c[k],yy=c[k+1];
   let y0=max(0,Math.ceil(min(ay,by,yy))),y1=min(h-1,floor(max(ay,by,yy)));
   if(y0>y1)return;
   let dx=bx-ax,dy=by-ay,ex=cx-ax,ey=yy-ay,det=dx*ey-dy*ex;
   if(abs(det)<1e-7)return;
   let u=b[k+2]-az,v=c[k+2]-az,s=(u*ey-v*dy)/det,t=(v*dx-u*ex)/det;
   for(let y=y0;y<=y1;y++){
    let l=1e5,r=-1e5;
    if((ay<=y&&y<=by||by<=y&&y<=ay)&&dy){l=r=ax+dx*((y-ay)/dy)}
    if((ay<=y&&y<=yy||yy<=y&&y<=ay)&&ey){let x=ax+ex*((y-ay)/ey);l=min(l,x);r=max(r,x)}
    if((by<=y&&y<=yy||yy<=y&&y<=by)&&yy!==by){let x=bx+(cx-bx)*((y-by)/(yy-by));l=min(l,x);r=max(r,x)}
    let low=max(0,Math.ceil(l-1e-5)),high=min(w-1,floor(r+1e-5));
    let z=az+(low-ax)*s+(y-ay)*t,i=y*w+low;
    for(let x=low;x<=high;x++,i++,z+=s)if(z>buf[i]){buf[i]=z;if(!k)ids[i]=id}
   }
  }
  function grid(id,n,m,fn,cast=true){
   let last=[];
   for(let j=0;j<=m;j++){
    let row=[];
    for(let i=0;i<=n;i++){
     let a=fn(i/n,j/m,i,j),q=vertex(a[0],a[1],a[2]);row.push(q);
     if(i&&j){
      let p=row[i-1],b=last[i-1],c=last[i],h=typeof id==='function'?id((i-.5)/n,(j-.5)/m,i,j):id;
      tri(p,b,c,h,0);tri(p,c,q,h,0);
      if(cast){tri(p,b,c,h,3);tri(p,c,q,h,3)}
     }
    }
    last=row
   }
  }
  function ball(id,x,y,z,a,b=a,c=a,n=18,f=0){
   grid(id,n,n>>1,(u,v)=>{
    u*=TAU;v=(v-.5)*PI;
    let r=1+f*(sin(5*u+v)*cos(v)+.45*cos(9*v-3*u)*cos(v)+.25*sin(13*u)*cos(v));
    return [x+r*a*cos(u)*cos(v),y+r*b*sin(u)*cos(v),z+r*c*sin(v)]
   })
  }
  function lathe(id,pts,n=72,wobble=0){
   grid(id,n,pts.length-1,(u,v,i,j)=>{
    let [r,z]=pts[j],a=u*TAU;r*=1+wobble*(sin(a*5)+.34*cos(a*11));
    return [r*cos(a),r*sin(a),z]
   })
  }
  function disc(id,x,y,z,r,h,n=60){
   group(x,y,z,0,0,0,()=>lathe(id,[[0,0],[r,0],[r,h],[0,h]],n))
  }
  function ring(id,x,y,z,r,t,n=80){
   grid(id,n,10,(u,v)=>{u*=TAU;v*=TAU;return [x+cos(u)*(r+cos(v)*t),y+sin(u)*(r+cos(v)*t),z+sin(v)*t]})
  }
  // Rounded cuboids with true flat faces and tangent fillets.
  function box(id,x,y,z,a,b,c,r=0,k=4){
   a/=2;b/=2;c/=2;r=min(r,a,b,c);
   const dim=[a,b,c];
   for(let d=0;d<3;d++)for(let s of [-1,1]){
    let n=r?2*k+1:1;
    function edge(i,l){return r?(i<=k?-l+r*i/k:l-r*(n-i)/k):i?l:-l}
    grid(id,n,n,(u,v,i,j)=>{
     let p=[0,0,0],q=(d+1)%3,t=(d+2)%3;
     p[d]=s*dim[d];p[q]=edge(i,dim[q]);p[t]=edge(j,dim[t]);
     if(r){
      let h=p.map((v,l)=>Math.sign(v)*max(0,abs(v)-dim[l]+r)),len=Math.hypot(...h);
      for(let l=0;l<3;l++)p[l]+=h[l]*(r/len-1)
     }
     return [x+p[0],y+p[1],z+p[2]]
    })
   }
  }
  function tube(id,pts,n=10){
   let rings=[],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   let norm=v=>{let f=Math.hypot(...v)||1;return v.map(x=>x/f)},side;
   for(let i=0;i<pts.length;i++){
    let p=pts[max(0,i-1)],q=pts[min(pts.length-1,i+1)],d=norm([q[0]-p[0],q[1]-p[1],q[2]-p[2]]);
    let a=norm(cross(d,side|| (abs(d[2])>.9?[1,0,0]:[0,0,1])));
    side=norm(cross(a,d));rings.push([a,side])
   }
   grid(id,n,pts.length-1,(u,v,i,j)=>{
    let p=pts[j],[a,b]=rings[j],ang=u*TAU;
    return a.map((v,l)=>p[l]+p[3]*(v*cos(ang)+b[l]*sin(ang)))
   })
  }
  function curve(id,num,f,n=10){tube(id,Array.from({length:num+1},(_,i)=>f(i/num)),n)}
  function grad(i,k,z){
   let a=z-depth[i-k],b=depth[i+k]-z;
   return abs(a-b)<1.7?(a+b)*.5:abs(a)<abs(b)?a:b
  }
  const aoOffsets=[];
  for(let j=0;j<22;j++){
   let a=j*2.4,r=3+j*j*.19,dx=Math.round(cos(a)*r),dy=Math.round(sin(a)*r);
   aoOffsets.push([dx+W*dy,dx,dy,r])
  }
  function shade(alpha=false){
   const canvas=surface(W,H),ctx=canvas.getContext('2d'),im=ctx.createImageData(W,H),out=im.data;
   const rng=generator(7364);
   for(let j=0,i=0;j<H;j++)for(let col=0;col<W;col++,i++){
    if(alpha&&!ids[i])continue;
    let z=depth[i],h=paints[ids[i]],kind=h[3],r=h[0],g=h[1],b=h[2],gl=h[4],rough=h[5],code=h[6];
    let x=col-CX,dy=cy-j,y=dy*el-ce*z,ht=dy*ce+el*z;
    let fx=grad(i,1,z)||0,fy=grad(i,W,z)||0,inv=1/sqrt(1+fx*fx+fy*fy);
    let nx=-fx*inv,ny=(el*fy-ce)*inv,nz=(ce*fy+el)*inv;
    let ao=0,step=(y>450||y< -470)?2:1;
    for(let k=0;k<22;k+=step){
     let a=aoOffsets[k],d=depth[i+a[0]]-z;
     if(d> -a[3]&&d<a[3]*6){
      let s=(nx*a[1]+fy*inv*-a[2]+d*inv)/sqrt(a[3]*a[3]+d*d);
      if(s>.055)ao+=(s-.055)*(1-a[3]*.004)
     }
    }
    ao=max(.27,1-ao*.108*step);
    let nl=(-.54*nx-.87*ny+nz)*.698;
    let px=x+.54*ht+780,py=y+.87*ht+1024,idx=floor(px+.5)+floor(py+.5)*SW;
    let bias=ht+1.25/max(.14,nl),lit=1;
    if(px>1&&px<SW-2&&py>1&&py<SH-2){
     let dx=px%1<.5?1:-1,dd=py%1<.5?SW:-SW;
     lit=1-((shadows[idx]>bias)*.46+(shadows[idx+dx]>bias+.65)*.21+(shadows[idx+dd]>bias+.65)*.21+(shadows[idx+dx+dd]>bias+1)*.12)
    }
    let grain=rng()+rng()+rng()-1.5,dust=rng()-.5;
    let u=x+.37*ht+11,v=y-.79*ht+520,small=noise(u*.36,v*.36),fine=noise(u*.87,v*.87);
    let tone=1,trans=0;
    if(kind==='wood'){
     let a=x+.2*y,c=y-.2*x-ht*1.2;
     if(code===1){a=x;c=ht*1.3-y*.34}
     c+=noise(a*.004,c*.014)*9+3*sin(a*.019+c*.035);
     let stripe=fb(a*.007,c*.19),crack=noise(a*.021,c*.67);
     tone=.65+.54*stripe+.23*crack+.18*(noise(a*.011,c*.031)-.5)+grain*.076;
     if(stripe<.29)tone*=.63+stripe;
     if(crack<.2)tone*=.7+crack;
    }else if(kind==='cloth'||kind==='plaid'){
     let a=x*.91+y*.416+ht*.42,bx=y*.91-x*.416-ht*.28;
     a+=5*sin(bx*.013)+3*sin(.022*a);bx+=6*cos(.018*a);
     let d=kind==='plaid'?85:110;
     let q=abs((a+2200*d)%d-d/2),p=abs((bx+2200*d)%d-d/2);
     let dye=kind==='plaid'?.48*((q<20)+(p<20))+.65*((q<3||abs(q-29)<1.6)+(p<3||abs(p-29)<1.6)):q<24||abs(q-29)<1.2?1:0;
     dye=sat(dye+grain*.08);
     r=mix(245,r,dye);g=mix(230,g,dye);b=mix(207,b,dye);
     tone=.97+.057*sin(a*2.51)*cos(bx*2.47)+grain*.117+fine*.05;
    }else if(kind==='stone'||kind==='char'){
     tone=.79+.21*fb(u*.04,v*.04)+.13*small+.12*grain;
     if(kind==='char'){
      let burnt=fb(u*.026,v*.026)+small*.18+grain*.095;
      tone*=.5+1.1*burnt;r+=max(0,burnt-.6)*124;g+=max(0,burnt-.6)*41
     }
    }else if(kind==='tile'){
     tone=.94+.085*noise(u*.018,v*.018);
    }else if(kind==='dough'||kind==='flour'){
     let n=fb(u*.037,v*.037);
     tone=.83+n*.24+.1*small+grain*.052;
     if(kind==='dough'){
      let fl=smooth((n+.21*small+.11*grain+.17*nz-.81)*6);
      r+=fl*11;g+=fl*39;b+=fl*68;rough+=fl*.12;trans=.14;
      if(fine*.5+small*.5>.86)tone*=.78
     }else{tone+=.12*grain}
    }else if(kind==='toast'||kind==='crust'||kind==='bake'){
     let coarse=fb(u*.024,v*.024),pore=fb(u*.21,v*.21),m=small*.34+fine*.22+pore*.44;
     let brown=sat(.47+(coarse-.5)*1.67+(pore-.5)*.68+grain*.12+code);
     if(kind==='crust')brown=sat(brown+.27+.1*sin(ht*1.7+coarse*9));
     if(kind==='bake')brown=sat(brown-.06-.33*nz);
     r=mix(255,79,brown*brown);g=mix(218,27,brown);b=mix(139,7,sqrt(brown));
     let holes=smooth((.37-m)*6.1);
     tone=(1.1+.14*grain+.2*(fine-.5))*(1-.7*holes);
     if(kind==='toast'){
      let large=smooth((.36-fb(x*.075,y*.075)-.14*(fine-.48))*10);
      tone*=1-.72*large;
      // Open cells, with a charred back wall and a thin illuminated inner lip.
      let X=x*.071,Y=y*.073,ix=floor(X),iy=floor(Y);
      let nearest=4,rim=0;
      for(let sy=iy-1;sy<=iy+1;sy++)for(let sx=ix-1;sx<=ix+1;sx++){
       let k=(((sx+221)*1577)^((sy+333)*3853))&65535;
       let dx=X-sx-field[k],dy=Y-sy-field[(k+512)&65535];
       let rad=.083+.338*field[(k+91)&65535]**3;
       let d=(dx*dx+dy*dy*1.46)/(rad*rad);
       if(d<nearest){nearest=d;rim=dy/rad}
      }
      if(nearest<1.55){
       tone*=.32+.68*smooth((nearest-.48)*1.17)+max(0,-rim)*.52;
       rough+=.17
      }
      tone+=.19*max(0,1-abs(m-.405)*14);
     }
     rough+=holes*.16;gl+=max(0,small-.69)*1.27;trans=.085
    }else if(kind==='butter'){
     let churn=fb(u*.083,v*.035);
     tone=.961+.062*churn+.016*sin(2.2*v+churn*6)+grain*.016;
     let thin=abs((u*.33+v+.5*churn+5000)%48-21);
     if(thin<1.3)tone*=.91+thin*.069;
     let scrape=noise(u*.058+v*.0011,1.78*v+.19*u);
     tone*=.963+.046*(scrape-.5);
     g-=10*(1-nz*.55);b-=6*(1-nz*.55);
     trans=.19;
    }else if(kind==='sauce'||kind==='tomato'||kind==='honey'){
     let meat=fb(u*.06,v*.06);
     tone=.84+.26*meat+.078*small;trans=.28;
     if(kind==='sauce'){g+=meat*24;b+=meat*6;rough+=.07*small;g+=max(0,meat-.6)*148}
    }else if(kind==='leaf'){
     tone=.56+.67*fb(u*.09,v*.09)+.22*small;trans=.13;
    }else if(kind==='glass'){
     tone=.57+.65*noise(x*.19,ht*.015)+.12*small;
    }else if(kind==='steel'){
     tone=.83+.16*fine+grain*.12
    }else if(kind==='foam'){
     tone=.88+.22*small+grain*.06;trans=.22
    }else tone+=.018*grain+.021*(small-.5);
    // Light grazing the microrelief and a point-flash reflection.
    let du=(small-.5)*1.6+grain*.43,dv=(fine-.5)*1.45+dust*.49;
    let bx=nx+du*rough,by=ny+dv*rough,bz=nz-(du+dv)*rough*.62;
    let iv=1/sqrt(bx*bx+by*by+bz*bz);bx*=iv;by*=iv;bz*=iv;
    let dot=(-.54*bx-.87*by+bz)*.698;
    let eye=max(.001,-by*ce+bz*el);
    let fall=1/(1+.0000016*x*x+.0000014*(j-775)*(j-775)+max(y-220,0)*.00138);
    let light=sat(dot*(1-trans)+trans);
    let intensity=(.26+.13*nz+.06*inv+1.03*lit*light)*fall;
    let refl=2*eye*bz-el,rx=2*eye*bx,ry=2*eye*by+ce;
    let windowLight=ry<-.24&&refl>-.26&&refl<.76&&(rx<-.42||rx>.58)?1:0;
    let strip=abs(rx+.39+refl*.06)<.04||abs(rx-.72)<.027||abs(rx+.83)<.055;
    let env=(refl>.65?.5:refl>.27?.16:refl>.12?.049:refl>-.36?.24:.08)+windowLight*.84+(strip?.87:0);
    if(refl<-.55)env+=.15*noise(rx*5,ry*4);
    let fres=pow(1-sat(eye),4);
    let spec=sat(dot*eye*2-(-.87*-ce+el)*.698);
    let shine=gl*((1.6*pow(spec,138)+.31*pow(spec,19))*lit+(fres*.75+.068)*env);
    let val=255*shine*fall*ao;
    if(kind==='steel'||kind==='glass'){
     intensity=(.12+env*(kind==='steel'?1.53:.89)+lit*light*.19)*fall;
     val+=fall*(kind==='steel'?28:54)*env*env
    }
    let mult=tone*intensity*ao;
    let film=grain*8+3*dust;
    let warm=1-lit*light;
    let red=r*mult*(1.025+.06*warm)+val+film;
    let green=g*mult+val+film;
    let blue=b*mult*.966+val*.985+film+warm*5;
    // Gentle highlight shoulder, black point and cool shadow floor.
    let k=i*4;
    out[k]=red>220?220+min(35,(red-220)*.53):red*1.04-9;
    out[k+1]=green>220?220+min(35,(green-220)*.59):green*1.04-9;
    out[k+2]=blue>220?220+min(35,(blue-220)*.63):blue*1.015-3;
    out[k+3]=255
   }
   if(!alpha)lens(out);
   ctx.putImageData(im,0,0);return canvas
  }

  // Short-focus optics on distant tiles, cabinet hardware and the nearest table edge.
  // Sampling happens before film grain, and only once per cached view.
  function lens(pixels){
   const src=new Uint8ClampedArray(pixels);
   for(let j=6;j<H-6;j++)for(let col=6,i=j*W+6;col<W-6;col++,i++){
    let y=(cy-j)*el-ce*depth[i],d=smooth((abs(y)-348)/487);
    if(d<.02)continue;
    let k=4*i,offset=d>.58?8:4,amp=.92*d;
    for(let c=0;c<3;c++,k++){
     let a=k+(c-1)*4*(d>.66?1:0);
     let v=src[a]*2+src[a-offset]+src[a+offset]+src[a-W*offset]+src[a+W*offset];
     let w=src[a-offset*(W+1)]+src[a+offset*(W+1)]+src[a+offset*(W-1)]+src[a-offset*(W-1)];
     pixels[k]=mix(src[k],v*.112+w*.082,amp)
    }
   }
  }
  return { PI,TAU,sin,cos,sqrt,abs,floor,max,min,pow,exp,
    ball,box,curve,disc,fb,generator,grid,group,lathe,mix,noise,paint,pick,rand,ring,shade,signed,smooth,start,tube,
    surface,sat,random:()=>random(),sealPalette(){baseCount=paints.length} };
}
