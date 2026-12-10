"use strict";

const PlateWorld = (() => {
  const W = 540, H = 960, TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  function rng(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const random = rng(59059);
  const noiseTable = Float32Array.from({length:65536}, () => random());
  function noise(x, y) {
    const ax = Math.floor(x), ay = Math.floor(y);
    let u = x-ax, v = y-ay;
    u = u*u*(3-2*u); v = v*v*(3-2*v);
    const i = (ay & 255) << 8, j = ((ay+1) & 255) << 8;
    return mix(mix(noiseTable[i+(ax&255)],noiseTable[i+((ax+1)&255)],u),
      mix(noiseTable[j+(ax&255)],noiseTable[j+((ax+1)&255)],u),v);
  }
  function fbm(x, y) {
    return noise(x,y)*.51 + noise(x*2.03+8,y*2.03-5)*.27 +
      noise(x*4.12-19,y*4.12+2)*.14 + noise(x*8.6,y*8.6)*.08;
  }
  function canvas(w,h) {
    const c = document.createElement("canvas"); c.width=w; c.height=h; return c;
  }
  function gradient(ctx,x,y,r,colors) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    for (const [stop,color] of colors) g.addColorStop(stop,color);
    ctx.fillStyle=g; ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function path(ctx,points) {
    ctx.beginPath(); ctx.moveTo(points[0][0],points[0][1]);
    for(let j=1;j<points.length;j++) ctx.lineTo(points[j][0],points[j][1]);
    ctx.closePath();
  }
  // A continuous turbulence field, painted once for the sky and its reflection.
  const sky = canvas(432,768), skyCtx = sky.getContext("2d");
  const skyPixels = skyCtx.createImageData(sky.width,sky.height);
  for (let j=0;j<sky.height;j++) for(let i=0;i<sky.width;i++) {
    const x=i/sky.width-.5, y=j/sky.height, horizon=.448;
    const dy=horizon-y, d=Math.abs(dy), stretch=Math.sqrt(d+.006);
    const a=fbm(x/(stretch+.19)*2.3+7,stretch*6.7);
    const f=fbm(x*3.8+2.8*a,stretch*11+4*a);
    const curls=fbm(x*9+6*f,stretch*16+5*a);
    const ridge=Math.pow(clamp(1-Math.abs(f-.56)*5.2),2);
    const glow=Math.exp(-d*7.5)*(.3+.7*(1-Math.min(1,Math.abs(x))));
    const lit=clamp((f-.24)*2.2)*(.35+.65*ridge);
    const grain=(random()-.5)*4;
    let r,g,b;
    if(dy>=0) {
      r=22+lit*167+glow*(72+65*curls); g=8+lit*33+glow*(15+18*ridge);
      b=26+22*curls+30*(1-lit)+glow*8;
    } else {
      const ribbon=Math.exp(-Math.abs(x-.028*Math.sin(d*16))/(d*.36+.04));
      const glint=ribbon*(.2+.8*ridge)*Math.exp(-d*2.8);
      r=19+glow*101+glint*94+curls*14; g=12+glow*13+glint*30;
      b=32+glow*37+glint*69+f*17;
    }
    const k=(j*sky.width+i)*4;
    skyPixels.data[k]=r+grain;skyPixels.data[k+1]=g+grain;skyPixels.data[k+2]=b+grain;skyPixels.data[k+3]=255;
  }
  skyCtx.putImageData(skyPixels,0,0);

  // Faceted polyhedra retain their world-space depth as the camera passes them.
  function stone(seed,rings=5,sides=9) {
    const rand=rng(seed), v=[[0,1,0]], faces=[];
    for(let j=1;j<rings;j++) {
      const lat=Math.PI*j/rings;
      for(let i=0;i<sides;i++) {
        const ang=TAU*(i+(j%2)*.36+rand()*.19)/sides, radius=.82+rand()*.28;
        v.push([Math.cos(ang)*Math.sin(lat)*radius,Math.cos(lat)*(.91+.15*rand()),Math.sin(ang)*Math.sin(lat)*radius]);
      }
    }
    const bottom=v.push([.05,-1,.03])-1;
    for(let i=0;i<sides;i++) {
      const next=(i+1)%sides;
      faces.push([0,1+i,1+next]);
      for(let j=0;j<rings-2;j++) {
        const k=1+j*sides;
        faces.push([k+i,k+sides+i,k+next],[k+next,k+sides+i,k+sides+next]);
      }
      faces.push([bottom,bottom-sides+next,bottom-sides+i]);
    }
    // Sphere strips were assembled inward. Use outward winding for visibility.
    for(const f of faces) [f[1],f[2]]=[f[2],f[1]];
    return {v,faces};
  }
  const rocks=Array.from({length:8},(_,i)=>stone(124+i*31,i%3===0?3:5,i%3===0?6:9));
  const cube={v:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],faces:[[0,2,1],[0,3,2],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7]]};
  const palette={basalt:[41,29,63], edge:[69,42,92], ruby:[149,44,75], amber:[225,132,88], frost:[118,139,195],blue:[38,175,218]};
  const objects=[];
  function put(mesh,x,y,z,sx,sy,sz,color,rx,ry,rz,kind) {
    objects.push({mesh,x,y,z,sx,sy,sz,color,rx,ry,rz,kind,seed:random()*TAU});
  }
  for(let z=490;z<19000;z+=790+random()*280) {
    const side=random()>.5?1:-1, cx=95*Math.sin(z*.001), skew=(random()-.5)*.26;
    // A three-piece, fractured lintel frames the flight path.
    for(const k of [-1,1]) put(cube,cx+k*250,-58,z,37+random()*18,224,57,"basalt",.06,skew,k*.13+skew*.27,"gate");
    put(cube,cx,162,z,284,48,64,"edge",.045,skew,skew*.7,"gate");
    // A palm and tapering, jointed fingers emerging from the side wall.
    const bx=side*(450+random()*130), by=-30+random()*130;
    put(rocks[3],bx,by,z+380,137,116,96,"basalt",.3,.6,side*.62,"hand");
    put(rocks[1],bx+side*147,by-110,z+413,91,178,117,"edge",.16,.34,side*.75,"hand");
    for(let i=0;i<4;i++) {
      const finger=(i-1.5)*37, reach=125+Math.sin((i+1)*.8)*34;
      put(rocks[2],bx-side*(105+i*4),by+finger+30,z+336+finger*.87,reach*.70,22,22,"edge",.05,.14,side*(-.43+i*.09),"finger");
      put(rocks[2],bx-side*(165+reach*.25),by+finger+51,z+318+finger*.87,48,15,19,"basalt",.05,-.36,side*.32,"finger");
    }
    for(let i=0;i<13;i++) {
      const sign=i%2===0?1:-1, size=18+random()**2*104;
      put(rocks[i%8],sign*(140+random()*920),-170+random()*740,z+random()*780,
        size*(.68+random()),size*(.8+random()),size,
        i%7===0?"amber":i%5===0?"frost":i%3===0?"ruby":"basalt",random()*2,random()*4,random()*3,"float");
    }
  }
  const stars=Array.from({length:360},()=>[random()*2-1,random(),random(),random()]);
  const ground=Array.from({length:720},()=>[(random()-.5)*3200,random()*4400,random(),random()]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function drawMesh(ctx,o,cam,t) {
    const drift=o.kind==="float", spin=drift?Math.sin(t*.55+o.seed)*.48:0;
    const ax=o.rx+spin*.5, ay=o.ry+spin, az=o.rz+spin*.25;
    const ca=Math.cos(ax),sa=Math.sin(ax),cb=Math.cos(ay),sb=Math.sin(ay),cc=Math.cos(az),sc=Math.sin(az);
    const verts=[], projected=[];
    const z0=o.z-cam.z, x0=o.x-cam.x, y0=o.y-cam.y+(drift?Math.sin(t+o.seed)*20:0);
    for(const p of o.mesh.v) {
      const x=p[0]*o.sx, y=p[1]*o.sy*ca-p[2]*o.sz*sa,z=p[1]*o.sy*sa+p[2]*o.sz*ca;
      const xx=x*cb+z*sb,zz=-x*sb+z*cb+z0, px=xx*cc-y*sc+x0,py=xx*sc+y*cc+y0;
      verts.push([px,py,zz]);projected.push([cam.vx+cam.f*px/zz,cam.vy-cam.f*py/zz]);
    }
    const base=palette[o.color],fog=clamp((z0-650)/5300)*.86;
    const translucent=o.color==="amber"||o.color==="frost";
    const faces=o.mesh.faces.map((f,i)=>({f,i,z:verts[f[0]][2]+verts[f[1]][2]+verts[f[2]][2]})).sort((a,b)=>b.z-a.z);
    for(const face of faces) {
      const [a,b,c]=face.f, A=verts[a], B=verts[b], C=verts[c];
      if(Math.min(A[2],B[2],C[2])<22) continue;
      const pts=[projected[a],projected[b],projected[c]];
      if(pts.every(p=>p[0]<-5)||pts.every(p=>p[0]>W+5)||pts.every(p=>p[1]<-5)||pts.every(p=>p[1]>H+5))continue;
      const n=cross([B[0]-A[0],B[1]-A[1],B[2]-A[2]],[C[0]-A[0],C[1]-A[1],C[2]-A[2]]);
      const inv=1/(Math.hypot(...n)||1);
      if(n[0]*A[0]+n[1]*A[1]+n[2]*A[2]>=0)continue;
      const hot=clamp((-.53*n[0]+.58*n[1]+.62*n[2])*inv);
      const light=.45+.66*hot+Math.abs(n[0]*inv)*.29+(face.i%8)*.017;
      const rgb=base.map((ch,k)=>Math.round(mix(ch*light+hot**3*[109,27,42][k],[106,49,84][k],fog)));
      path(ctx,pts);ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.fill();
      ctx.strokeStyle=translucent?'rgba(255,216,193,.32)':ctx.fillStyle;ctx.lineWidth=translucent?.95:.55;ctx.stroke();
      if ((face.i%19===5 || face.i%37===17) && (o.kind==="hand"||o.kind==="gate"||o.color==="ruby")) {
        const A2=pts[0],B2=pts[1],C2=pts[2];
        ctx.beginPath();ctx.moveTo(...A2);
        ctx.lineTo(A2[0]*.45+B2[0]*.4+C2[0]*.15,A2[1]*.45+B2[1]*.4+C2[1]*.15);
        ctx.lineTo(B2[0]*.64+C2[0]*.36,B2[1]*.64+C2[1]*.36);
        ctx.strokeStyle='rgba(255,87,103,'+(.63-fog*.52)+')';ctx.lineWidth=clamp(570/z0,.5,2);ctx.stroke();
      }
    }
  }
  function paintWorld(ctx,t,travel,heat) {
    const z=14400*travel, vx=W*.5+Math.sin(travel*8+.4)*15, vy=H*.446+Math.sin(travel*9)*12;
    const cam={x:72*Math.sin(z*.00069),y:18*Math.sin(travel*10+.7),z,vx,vy,f:490};
    ctx.save();
    ctx.drawImage(sky,-9+Math.sin(travel*8)*8,vy-H*.446-14,W+18,H+30);
    for(const [x,y,b,s] of stars){
      const px=(x*.5+.5)*W,py=y*vy;
      ctx.fillStyle='rgba(255,197,213,'+(.1+.3*b)+')';ctx.fillRect(px,py,s*1.3+.3,s*1.3+.3);
    }
    const sx=vx+22*Math.cos(travel*7), sy=vy-102;
    gradient(ctx,sx,sy,116,[[0,'rgba(255,153,109,.82)'],[.39,'rgba(255,120,89,.26)'],[.55,'rgba(255,133,93,.48)'],[.7,'rgba(255,104,97,.11)'],[1,'rgba(255,102,81,0)']]);
    const disc=ctx.createRadialGradient(sx-5,sy+8,13,sx,sy,58);
    disc.addColorStop(0,"#482343");disc.addColorStop(.65,"#68314c");disc.addColorStop(.97,"#d15a59");disc.addColorStop(1,"#ffa17d");
    ctx.fillStyle=disc;ctx.beginPath();ctx.arc(sx,sy,56,0,TAU);ctx.fill();
    // Broken brow and eyes appear against the hot corona.
    const head={mesh:rocks[1],x:cam.x+(sx-vx)*1.7,y:cam.y+(vy-sy)*1.7,z:z+835,sx:68,sy:80,sz:55,color:"basalt",rx:-.12,ry:.16,rz:-.12,kind:"head",seed:0};
    drawMesh(ctx,head,cam,t);
    for(const side of [-1,1])gradient(ctx,sx+side*12,sy+3,8,[[0,"#fff0dc"],[.24,"#ff9b87"],[1,"rgba(247,69,101,0)"]]);
    // Ground particles and lane lines have their own z, including a trailing endpoint.
    for(let i=-8;i<=8;i++) {
      ctx.beginPath();
      for(let d=5100;d>=80;d-=85) {
        const wx=i*130+46*Math.sin((d+z)*.0008+i*.43);
        const px=vx+(wx-cam.x)*cam.f/d,py=vy+(207+cam.y)*cam.f/d;
        if(d===5100)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.lineWidth=i%3===0?.9:.45;ctx.strokeStyle='rgba(251,151,213,.24)';ctx.stroke();
    }
    for(const [x,d,b,s] of ground) {
      const depth=((d-z)%4400+4400)%4400+41;
      const px=vx+(x-cam.x)*cam.f/depth, py=vy+(207+cam.y)*cam.f/depth;
      if(px<0||px>W||py>H)continue;
      const k=clamp(580/depth,.3,5);
      ctx.fillStyle='rgba(255,190,228,'+(.16+.57*b)+')';ctx.fillRect(px,py,k*(.4+s),k*(1+3*s));
    }
    const visible=objects.filter(o=>o.z>z-120&&o.z<z+5300 &&
      Math.abs(o.x-cam.x)<(o.z-z)*.66+Math.max(o.sx,o.sy)*1.6).sort((a,b)=>b.z-a.z);
    for(const o of visible)drawMesh(ctx,o,cam,t);
    // A shed piece of the specimen leads the descent.
    const fx=vx+31*Math.sin(t*1.7),fy=H*.706+10*Math.cos(t*2.3);
    ctx.save();ctx.translate(fx,fy);ctx.rotate(.10*Math.sin(t*1.9));
    const tail=ctx.createLinearGradient(0,0,0,150);
    tail.addColorStop(0,"rgba(106,231,255,.71)");tail.addColorStop(.41,"rgba(97,142,255,.16)");tail.addColorStop(1,"rgba(75,92,249,0)");
    ctx.fillStyle=tail;ctx.beginPath();ctx.moveTo(-14,-5);ctx.quadraticCurveTo(-6,76,-22,153);ctx.lineTo(24,153);ctx.quadraticCurveTo(4,75,14,-5);ctx.fill();ctx.restore();
    gradient(ctx,fx,fy,46,[[0,"rgba(100,220,255,.61)"],[.6,"rgba(76,156,255,.1)"],[1,"rgba(75,111,255,0)"]]);
    drawMesh(ctx,{mesh:rocks[0],x:cam.x+(fx-vx)*.49,y:cam.y+(vy-fy)*.49,z:z+240,sx:8,sy:18,sz:10,color:"blue",rx:.46,ry:t*.9,rz:.2,kind:"pilot",seed:0},cam,t);
    ctx.strokeStyle='rgba(255,185,222,'+(.07+heat*.08)+')';
    for(let i=0;i<79;i++) {
      const a=stars[i][1]*TAU,frac=(stars[i][2]+travel*(1.1+stars[i][3]))%1;
      const r=60+frac*frac*660,len=1+Math.pow(frac,4)*(34+heat*86);
      ctx.beginPath();ctx.moveTo(vx+Math.cos(a)*r,vy+Math.sin(a)*r);
      ctx.lineTo(vx+Math.cos(a)*(r+len),vy+Math.sin(a)*(r+len));ctx.stroke();
    }
    ctx.restore();
  }
  return {W,H,TAU,clamp,mix,smooth,rng,noise,fbm,canvas,gradient,path,paintWorld};
})();
