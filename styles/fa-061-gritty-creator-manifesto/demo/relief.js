'use strict';

// The sitter is a closed sculpted surface. The lighting plate, including the
// shadow cast by the nose, is calculated before the surface is screened.
const Relief = (() => {
  const {clamp, TAU, sheet} = Press;
  const G = (x, y, w, h) => Math.exp(-(x*x/(w*w)+y*y/(h*h)));
  const ease = x => { x=clamp(x); return x*x*(3-2*x); };
  const headRings = [
    // height, half breadth, depth, forward displacement
    [-.97,.025,.07,.16],[-.91,.22,.26,.14],[-.80,.37,.42,.06],
    [-.62,.51,.52,-.01],[-.38,.61,.60,-.025],[-.12,.674,.64,-.008],
    [.12,.698,.669,.008],[.38,.71,.70,-.005],[.63,.72,.696,-.026],
    [.82,.674,.65,-.042],[.99,.55,.55,-.054],[1.12,.36,.372,-.06],
    [1.20,.165,.169,-.06],[1.224,.008,.01,-.06]
  ];
  function profile(y, table, i) {
    let b=1;
    while(b<table.length-1 && y>table[b][0]) b++;
    const a=b-1, low=table[a], high=table[b], d=high[0]-low[0];
    const prev=table[Math.max(0,a-1)], next=table[Math.min(table.length-1,b+1)];
    const t=clamp((y-low[0])/d), u=1-t;
    const m=(high[i]-prev[i])/(high[0]-prev[0]);
    const n=(next[i]-low[i])/(next[0]-low[0]);
    return u*u*(1+2*t)*low[i]+u*u*t*d*m+t*t*(3-2*t)*high[i]-t*t*u*d*n;
  }
  function head(u, v, o) {
    const y=-.97+2.194*v, sn=Math.sin(u), cs=Math.cos(u);
    let x=profile(y,headRings,1)*sn;
    const a=Math.abs(x), ex=a-o.eyeSpace;
    let z=profile(y,headRings,3)+profile(y,headRings,2)*Math.sign(cs)*Math.abs(cs)**.79;
    let tone=1;
    if(cs>0) {
      const front=ease(cs/.50);
      const side=clamp(ex/.198,-1.2,1.2);
      const lidY=.079+.029*side+.038*(1-side*side) + (x>0?.008:0);
      const span=Math.exp(-((ex/.182)**4));
      const seam=y-lidY;
      let f=.062*G(x,y-.48,.49,.35);                      // frontal eminence
      f-=.148*G(ex,y-.125,.23,.157);                       // orbit
      f+=.130*G(ex,y-(.267+.028*side-.028*side*side),.237,.083);
      f+=.124*G(ex,y-.103-.018*side,.181,.087);             // lid over globe
      f-=.032*span*Math.exp(-((seam/.016)**2));
      f+=.036*span*Math.exp(-(((seam+.043)/.028)**2));
      f-=.025*span*Math.exp(-(((seam-.071)/.018)**2));
      tone-=.47*span*Math.exp(-((seam/.016)**2));
      tone-=.10*G(ex,y-.19,.205,.077);
      f+=.131*G(a-.406,y+.107,.195,.158);                   // malar plane
      f-=.064*G(a-.43,y+.36,.169,.21);
      f+=.076*G(x,y-.204,.108,.119);
      const bridge=.094+o.nose*.013;
      f+=o.nose*.255*G(x-.009,y-.009,bridge,.290);
      f+=o.nose*.248*G(x-.014,y+.156,.111,.099);
      f+=.122*G(a-.116,y+.188,.069,.058);
      const nostril=G(a-.098,y+.215-.14*(a-.093),.041,.019);
      f-=.054*nostril; tone-=.62*nostril;
      f-=.042*G(x,y+.240,.135,.032);
      const fold=.164+clamp((-y-.19)/.4)*.125;
      f-=.035*G(a-fold,y+.36,.032,.14);
      f+=.083*G(x,y+.405,.314,.174);
      f+=.024*G(a-.043,y+.327,.025,.059);
      const mx=x/.259, lipSpan=Math.exp(-(mx**4));
      const mouthY=-.448+.023*mx*mx+.011*Math.cos(mx*5.2)+o.smile*.018*mx*mx;
      const mouth=y-mouthY;
      f+=.061*lipSpan*Math.exp(-(((mouth-.038-.012*Math.sin(a*38))/.031)**2));
      f+=.091*Math.exp(-((x/.217)**4)-(((mouth+.045)/.039)**2));
      f-=.035*lipSpan*Math.exp(-((mouth/.012)**2));
      tone-=.53*lipSpan*Math.exp(-((mouth/.012)**2));
      f-=.043*G(x,y+.587,.202,.041);
      f+=.133*G(x,y+.755,.26,.161);
      z+=f*front;
      // One broad tool pass planes off the temple. Smaller oblique cuts end
      // inside the cheek, so the scratches follow the cast from every angle.
      const bevel=ease((a-.31)/.28)*ease((.78-y)/.20)*ease((y+.84)/.26);
      z-=.83*bevel*Math.max(0,z-(.838-.66*a+.035*y));
      const scarX=x+(o.yaw<0?.427:-.427);
      const scratch=y+.064-.71*scarX-.014*Math.cos(scarX*36+o.part);
      const nick=G(scarX,scratch,.098,.009)+.64*G(scarX+.015,scratch+.038,.068,.008);
      z-=.018*nick;
      tone-=.14*nick;
    }
    // A crown of swept gouges changes its part, height and pitch between casts.
    const hairline=.68 + .055*Math.sin(u*2.0+o.part)-.51*(1-cs)*.6
      -.126*Math.exp(-(((Math.abs(u)-1.31)/.26)**2));
    const cap=ease((y-hairline+.018)/.066);
    const wave=u*(o.flutes+1.3*Math.sin(y*2))+o.part+6.8*y+2.0*Math.sin(2*u+4*y);
    const groove=(.5+.5*Math.cos(wave))**4;
    const cut=(.5+.5*Math.cos(2.2*wave+.52))**8;
    const shell=cap*(o.cap+.053*groove-.013*cut)*ease((1.224-y)/.08);
    x+=sn*shell; z+=cs*shell;
    tone*=1-cap*(.12+.20*(1-groove)+.09*cut);
    return [x*o.wide, y*o.tall+.042*cap*groove*ease((1.224-y)/.12),z,tone];
  }
  const torsoRings=[
    [-1.77,.78,.388],[-1.70,.99,.45],[-1.62,1.025,.467],
    [-1.48,.86,.424],[-1.32,.52,.323],[-1.19,.355,.294],
    [-1.00,.323,.29],[-.73,.341,.32],[-.48,.363,.314]
  ];
  function torso(u,v,o) {
    const y=-1.77+1.29*v, sn=Math.sin(u), cs=Math.cos(u);
    let r=profile(y,torsoRings,1), depth=profile(y,torsoRings,2);
    const x=r*sn;
    const tendon=Math.abs(x)-(.105+clamp((y+1.32)/.57)*.20);
    const lig=.061*G(tendon,y+1.09,.042,.32);
    const clav=.055*G(y+1.49-.104*Math.abs(sn),x,.048,.83);
    const chisel=ease((-y-1.31)/.25)*.011*Math.cos(u*35+y*16);
    const rim=ease((-y-1.65)/.018)*ease((y+1.76)/.03);
    return [x*o.shoulder,y,cs*(depth+chisel)-.138+Math.max(0,cs)*(lig+clav),.91-.21*rim];
  }
  function ear(u,v,o,sign) {
    const a=(v-.5)*Math.PI, c=Math.cos(a), s=Math.sin(a);
    const localZ=c*Math.cos(u), localX=c*Math.sin(u);
    const basin=G(localZ+.04,s-.02,.63,.62);
    const helix=Math.exp(-(((Math.hypot(localZ*1.20,s*1.10)-.84)/.125)**2));
    const ridge=G(localZ+.10-.26*s,s-.06,.16,.57);
    const model=(.072*helix-.058*basin+.040*ridge)*Math.max(0,sign*Math.sin(u));
    return [sign*(.679*o.wide+model)+.147*localX+.036*sign*s,
      (-.017+.236*s)*o.tall,.004+.158*localZ-.052*s,.95-.25*basin];
  }
  const L=[-.59,.57,Math.sqrt(1-.59**2-.57**2)];
  const length=Math.hypot(L[0],L[2]);
  const U=[L[2]/length,0,-L[0]/length];
  const V=[L[1]*U[2],length,-L[1]*U[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function mesh(surface, nu, nv, o, vertices, faces) {
    const start=vertices.length;
    const yaw=o.yaw, tilt=o.tilt, pitch=o.pitch;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
    const cp=Math.cos(pitch),sp=Math.sin(pitch);
    for(let j=0;j<=nv;j++) {
      for(let i=0;i<nu;i++) {
        const m=surface((i/nu-.5)*TAU,j/nv,o);
        const a=cy*m[0]+sy*m[2], b=cy*m[2]-sy*m[0], c=cp*m[1]-sp*b;
        vertices.push([ct*a-st*c,st*a+ct*c,sp*m[1]+cp*b,m[3],0]);
      }
    }
    for(let j=0;j<=nv;j++) {
      const base=start+j*nu;
      for(let i=0;i<nu;i++) {
        const cur=base+i, right=base+(i+1)%nu, left=base+(i+nu-1)%nu;
        const hi=j===nv?cur:cur+nu,lo=j===0?cur:cur-nu;
        const a=vertices[right],b=vertices[left],c=vertices[hi],d=vertices[lo];
        const dx=a[0]-b[0],dy=a[1]-b[1],dz=a[2]-b[2];
        const ex=c[0]-d[0],ey=c[1]-d[1],ez=c[2]-d[2];
        const nx=dy*ez-dz*ey, ny=dz*ex-dx*ez, nz=dx*ey-dy*ex;
        const len=Math.hypot(nx,ny,nz)||1, p=vertices[cur];
        const light=(nx*L[0]+ny*L[1]+nz*L[2])/len;
        const bounce=Math.max(0,(.75*nx-.33*ny+.34*nz)/len);
        p[4]=p[3]*(.178+.80*Math.max(0,light)+.096*bounce);
        if(j<nv) { faces.push(cur,right,cur+nu,right,right+nu,cur+nu); }
      }
    }
  }
  // Scan each triangle into an orthographic depth plate; the nearest layer wins.
  function raster(verts, faces, width,height, depth, tones) {
    for(let i=0;i<faces.length;i+=3) {
      const a=verts[faces[i]],b=verts[faces[i+1]],c=verts[faces[i+2]];
      const x0=a[0],y0=a[1],bx=b[0]-x0,cx=c[0]-x0,by=b[1]-y0,cy=c[1]-y0;
      const det=bx*cy-by*cx;
      if(det>=-.00001) continue;
      const xmin=Math.max(0,Math.ceil(Math.min(x0,b[0],c[0]))), xmax=Math.min(width-1,Math.floor(Math.max(x0,b[0],c[0])));
      const ymin=Math.max(0,Math.ceil(Math.min(y0,b[1],c[1]))), ymax=Math.min(height-1,Math.floor(Math.max(y0,b[1],c[1])));
      const bz=b[2]-a[2],cz=c[2]-a[2],bt=b[3]-a[3],ct=c[3]-a[3];
      for(let y=ymin;y<=ymax;y++) {
        const v=y-y0;
        for(let x=xmin;x<=xmax;x++) {
          const u=x-x0, s=(cy*u-cx*v)/det, t=(bx*v-by*u)/det;
          if(s<-.0001||t<-.0001||s+t>1.0001) continue;
          const z=a[2]+s*bz+t*cz, k=y*width+x;
          if(z>depth[k]) { depth[k]=z; if(tones) tones[k]=a[3]+s*bt+t*ct; }
        }
      }
    }
  }
  const palettes={
    rose: [[27,19,29],[255,218,222],[221,106,174]],
    ember: [[124,28,25],[255,207,71],[252,106,34]],
    carbon: [[23,23,23],[232,229,213],[150,148,143]]
  };
  function make(options, width, color, seed) {
    const o=Object.assign({wide:1,tall:1,eyeSpace:.307,nose:1,smile:0,part:0,cap:.04,
      flutes:19,shoulder:1,yaw:.31,tilt:0,pitch:-.025},options);
    const big=width>300, verts=[], faces=[];
    mesh(torso, big?100:66, big?90:43,o,verts,faces);
    mesh((u,v,p)=>ear(u,v,p,-1),48,40,o,verts,faces);
    mesh((u,v,p)=>ear(u,v,p,1),48,40,o,verts,faces);
    mesh(head,big?256:144,big?204:117,o,verts,faces);
    const sw=256, ss=sw/3.85, shadow=new Float32Array(sw*sw).fill(-9);
    const lp=verts.map(p=>[sw*.5+ss*dot(p,U),sw*.49-ss*dot(p,V),dot(p,L),0]);
    raster(lp,faces,sw,sw,shadow,null);
    const scale=width/2.51, height=Math.ceil(3.29*scale), ox=width*.5, oy=1.40*scale;
    const vp=verts.map(p=>[ox+scale*p[0],oy-scale*p[1],p[2],p[4]]);
    const depth=new Float32Array(width*height).fill(-9), tone=new Float32Array(width*height);
    raster(vp,faces,width,height,depth,tone);
    const c=sheet(width,height),ctx=c.getContext('2d'), im=ctx.createImageData(width,height), data=im.data;
    const [ink,stock,tint]=palettes[color], pitch=big?5.15:3.25;
    const cosScreen=new Float32Array(1024);
    for(let i=0;i<1024;i++) cosScreen[i]=Math.cos(TAU*i/1024);
    const rand=Press.rng(seed);
    for(let y=0;y<height;y++) {
      const py=(oy-y)/scale;
      for(let x=0;x<width;x++) {
        const k=y*width+x, z=depth[k];
        if(z===-9) continue;
        const px=(x-ox)/scale;
        const lx=Math.round(sw*.5+ss*(px*U[0]+z*U[2]));
        const ly=Math.round(sw*.49-ss*(px*V[0]+py*V[1]+z*V[2]));
        const lightZ=px*L[0]+py*L[1]+z*L[2];
        const block=ease((shadow[ly*sw+lx]-lightZ-.034)/.093);
        let l=clamp(tone[k]*(1-.68*block),.018,1);
        const grit=rand(), fiber=rand();
        const uv=.950*x+.312*y, vv=.950*y-.312*x;
        const phase=(z*.8+.20*Math.sin(y*.051))*1024/pitch;
        const d=.5+.25*cosScreen[(uv*1024/pitch+phase)&1023]+.25*cosScreen[(vv*1024/pitch)&1023];
        // A second, broken, curved burin line follows the relief in its half-shadows.
        const hatch=cosScreen[((.72*y+.28*x+z*22)*1024/(pitch*1.55))&1023];
        const cover=clamp(1.03-1.12*l + .080*clamp((.80-l)*3)*ease((hatch-.80)/.18));
        let density=clamp((cover-d+(grit-.5)*.046)*8+.5);
        if(fiber>.993) density*=.44+.32*grit;
        const second=clamp((.82-l)*1.64+.105*cosScreen[((uv+vv*.04)*1024/6.51)&1023]);
        const k4=k*4;
        for(let j=0;j<3;j++) {
          const base=stock[j]+second*(tint[j]-stock[j]);
          data[k4+j]=base+(ink[j]-base)*density+(grit-.5)*7;
        }
        data[k4+3]=255;
      }
    }
    ctx.putImageData(im,0,0);
    return c;
  }
  return {make};
})();
