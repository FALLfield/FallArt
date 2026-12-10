"use strict";

const PlateOptics = (() => {
  const {clamp,fbm,rng,W,H,path} = PlateWorld;
  // Outward normals and offsets of the cuts in a slightly melted ellipsoid.
  const planes = [
    [-.92,.11,.24,.835],[.96,-.17,.21,.832],[-.08,1,.11,1.037],
    [.11,-1,.24,1.055],[-.14,.22,.97,.734],[.18,-.08,-1,.71],
    [-.57,.72,.42,.939],[.59,.61,.52,.91],[-.61,-.64,.44,.957],
    [.52,-.61,.67,.902],[-.71,.01,.72,.836],[.76,.23,.63,.839],
    [.31,.86,-.36,.944],[-.42,-.76,-.47,.949],[.19,-.84,.49,.958]
  ].map(([x,y,z,h])=>{const n=Math.hypot(x,y,z);return [x/n,y/n,z/n,h];});

  function rotation(ax,ay,az) {
    const sx=Math.sin(ax),cx=Math.cos(ax),sy=Math.sin(ay),cy=Math.cos(ay),sz=Math.sin(az),cz=Math.cos(az);
    return [cz*cy,sz*cy,-sy,cz*sy*sx-sz*cx,sz*sy*sx+cz*cx,cy*sx,cz*sy*cx+sz*sx,sz*sy*cx-cz*sx,cy*cx];
  }

  const vertex = `
    attribute vec2 corner;
    uniform vec2 center;
    uniform float scale;
    varying vec2 q;
    varying vec2 uv;
    void main() {
      q=corner*2.15;
      vec2 pos=center+q*scale*vec2(1.,-1.);
      uv=vec2(pos.x/540.,1.-pos.y/960.);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const fragment = `
    precision highp float;
    uniform sampler2D paper;
    uniform sampler2D mineral;
    uniform vec4 cuts[15];
    uniform mat3 rot;
    uniform mat3 invRot;
    uniform vec3 pivot;
    uniform vec2 center;
    uniform float scale, night, part, split, seam, opacity;
    varying vec2 q;
    varying vec2 uv;
    const vec3 radii=vec3(1.02,1.24,.89);
    const vec4 sawA=vec4(-.846,-.514,.137,.225);
    const vec4 sawB=vec4(.331,.920,-.209,.268);
    const vec3 view=vec3(0.,0.,-1.);
    vec4 rock(vec2 p) { return texture2D(mineral,p); }
    void trim(vec4 plane,vec3 ro,vec3 rd,inout vec2 hit) {
      float den=dot(rd,plane.xyz), d=plane.w-dot(ro,plane.xyz);
      float t=d/(abs(den)<.00001?.00001:den);
      if(den<-.00001)hit.x=max(hit.x,t);
      else if(den>.00001)hit.y=min(hit.y,t);
      else if(d<0.)hit.y=-999.;
    }
    vec2 trace(vec3 ro,vec3 rd) {
      vec3 a=ro/radii,b=rd/radii;
      float aa=dot(b,b),bb=dot(a,b),cc=dot(a,a)-1.,disc=bb*bb-aa*cc;
      if(disc<0.)return vec2(100.,-100.);
      float root=sqrt(disc);
      vec2 hit=vec2(-bb-root,-bb+root)/aa;
      for(int i=0;i<15;i++)trim(cuts[i],ro,rd,hit);
      if(part>.5) {
        trim(part<1.5?-sawA:sawA,ro,rd,hit);
        if(part>1.5)trim(part<2.5?-sawB:sawB,ro,rd,hit);
      }
      return hit;
    }
    vec3 addNormal(vec4 f,vec3 p) {
      return f.xyz*exp(-clamp(f.w-dot(p,f.xyz),0.,2.)*48.);
    }
    vec3 surface(vec3 p) {
      vec3 n=normalize(p/(radii*radii))*exp(-abs(1.-length(p/radii))*47.);
      for(int i=0;i<15;i++)n+=addNormal(cuts[i],p);
      if(part>.5) {
        n+=addNormal(part<1.5?-sawA:sawA,p);
        if(part>1.5)n+=addNormal(part<2.5?-sawB:sawB,p);
      }
      return normalize(n);
    }
    vec2 pageUV(vec3 p,vec3 d,float distanceToPaper) {
      vec3 w=rot*(p-pivot);
      vec2 pixel=vec2(center.x,960.-center.y)+(w.xy+d.xy*distanceToPaper/max(.23,-d.z))*scale;
      return clamp(pixel/vec2(540.,960.),.001,.999);
    }
    vec3 studio(vec3 r,vec3 p) {
      float m=rock(p.xy*.27+p.z*.18).r;
      float az=atan(r.x,r.z),el=r.y;
      float silver=smoothstep(-.68,.66,el+.16*sin(az*3.));
      vec3 c=mix(vec3(.12,.15,.19),vec3(.88,.91,.94),silver);
      float panel=sin(az*3.1+el*2.6+m*.75);
      c=mix(c,vec3(.045,.055,.068),smoothstep(.43,.53,panel)*.91);
      c=mix(c,vec3(.98,1.,1.),smoothstep(.955,.992,sin(az*7.4-el*4.5+m)));
      float lamp=smoothstep(.81,.995,dot(r,normalize(vec3(-.55,.69,.47))));
      c+=vec3(.9,.88,.86)*lamp;
      return mix(c,c*vec3(.32,.28,.49)+vec3(.047,.035,.095),night*.73);
    }
    mat2 turn(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
    float shape(vec2 p,float type) {
      if(type<.5) {
        vec2 a=abs(p);
        float hex=max(a.y,dot(a,vec2(.8660254,.5)))-.426;
        return max(hex,.251-length(p));
      }
      if(type<1.5) {
        float r=length(p),a=atan(p.y,p.x);
        float tooth=abs(sin(a*7.))*r-.029;
        return min(r-.092,max(r-.416,tooth));
      }
      vec2 a=abs(turn(.7854)*p);
      float cut=max(a.x,a.y);
      return max(cut-.286,.146-cut);
    }
    vec3 stamp(vec3 bg,vec3 hit,vec3 rd,float pathLen,vec2 granular,float type) {
      vec2 anchor=vec2(.04,-.01);
      if(type>.5&&type<1.5)anchor=vec2(-.51,-.31);
      if(type>1.5)anchor=vec2(.22,.62);
      if(part>2.5)anchor=mix(anchor,vec2(.24,-.32),split);
      float z=.10, d=(z-hit.z)/min(-.16,rd.z);
      vec2 p=(hit+rd*d).xy-anchor;
      p=turn(-.22)*p; p.y*=1.07;
      p+=granular*.007;
      float s=shape(p,type);
      float shadow=1.-smoothstep(-.04,.075,shape(p-vec2(.028,-.078),type));
      bg=mix(bg,bg*vec3(.65,.70,.76),shadow*.54);
      float back=shape(p-vec2(.014,-.074),type);
      float side=min(back,min(shape(p-vec2(.009,-.042),type),s));
      vec3 sideCol=mix(vec3(.28,.32,.40),vec3(.70,.77,.83),clamp(.5+p.x*.95-p.y*.48,0.,1.));
      vec3 c=mix(bg,sideCol,1.-smoothstep(-.003,.005,side));
      vec2 dn=vec2(shape(p+vec2(.002,0),type)-s,shape(p+vec2(0,.002),type)-s)/.002;
      float lip=1.-smoothstep(.002,.055,-s), facing=dot(dn,vec2(-.58,.81));
      vec3 face=mix(vec3(.79,.83,.86),vec3(.95,.96,.92),clamp(.52+p.y*.8-p.x*.4,0.,1.));
      face+=lip*facing*vec3(.27,.25,.24);
      if(type<.5) {
        float lathe=abs(length(p)-.293);
        face*=1.-.24*(1.-smoothstep(.001,.006,lathe));
        for(int i=0;i<3;i++) {
          float a=float(i)*2.0944+.53;
          float bore=length(p-.353*vec2(cos(a),sin(a)));
          face=mix(face,vec3(.39,.44,.50),1.-smoothstep(.013,.018,bore));
        }
      }
      face+=rock(p*.9).a*.032-.015;
      c=mix(c,face,1.-smoothstep(-.003,.004,s));
      float inside=smoothstep(-.09,.03,d)*(1.-smoothstep(pathLen-.06,pathLen+.12,d));
      return mix(bg,c,inside*.94);
    }
    void main() {
      vec2 drift=(rot[0].xy+rot[1].yz)*.21;
      vec2 aq=q+drift;
      vec2 warp=vec2(rock(aq*.62).r-.5,rock(aq*.67+.371).r-.5)*.038;
      warp+=(rock(aq*2.6).ra-.5)*.005;
      vec3 ro=invRot*vec3(q+warp,3.5)+pivot;
      vec3 rd=invRot*view;
      vec2 hit=trace(ro,rd);
      if(hit.x>hit.y||hit.y<0.)discard;
      vec3 p=ro+rd*hit.x;
      vec3 basic=surface(p);
      vec2 map=p.xy*.34+vec2(.19,-.23)*p.z+p.yz*.163;
      vec4 mineralA=rock(map), mineralB=rock(map*2.3+.26);
      vec2 ripple=vec2(rock(map+vec2(.003,0)).r-rock(map-vec2(.003,0)).r,
                       rock(map+vec2(0,.003)).r-rock(map-vec2(0,.003)).r);
      float ndv=clamp(dot(basic,-rd),0.,1.);
      float edge=pow(1.-ndv,1.25);
      float crag=smoothstep(.43,.68,mineralA.r*.83+edge*.44+mineralB.r*.17);
      vec2 grains=rock(map*8.6).rg-.38;
      // Face-on cuts transmit a legible image; grazing surfaces retain rough ice.
      float roughness = .12 + smoothstep(.10, .68, edge) * 1.35;
      vec2 bump = (ripple * (.75 + crag) + grains * (.012 + .04 * crag)) * roughness;
      vec3 n = normalize(basic + vec3(bump, 0.));
      if(dot(n,rd)>-.03)n=basic;
      vec3 inside=refract(rd,n,1./1.31);
      vec2 exitHit=trace(p+inside*.001,inside);
      float thick=max(.003,exitHit.y);
      vec3 rear=p+inside*(thick+.001);
      vec3 backN=surface(rear);
      vec3 outward=refract(inside,-backN,1.31);
      float tir=1.-step(.01,length(outward));
      outward=rot*mix(outward,reflect(inside,-backN),tir);
      vec2 lookup=pageUV(rear,outward,.55);
      vec2 dispersion=(lookup-uv)*(.029+.065*edge)+ripple*.003;
      vec3 through=vec3(texture2D(paper,lookup+dispersion).r,texture2D(paper,lookup).g,texture2D(paper,lookup-dispersion*1.33).b);
      vec3 inner=studio(rot*reflect(inside,-backN),rear);
      through=mix(through,inner,.085+tir*.51);
      through=through*mix(vec3(.88,.955,.98),vec3(.74,.72,.98),night)+mix(vec3(.042,.047,.053),vec3(.017,.014,.053),night);
      // The old face is still visible when the two cuts begin to open.
      if(part>.5&&part<2.5) {
        vec3 cutFace=stamp(through,p,inside,thick,ripple,part);
        if(split<.72) {
          vec3 oldFace=stamp(through,p,inside,thick,ripple,0.);
          cutFace=mix(oldFace,cutFace,smoothstep(.015,.72,split));
        }
        through=cutFace;
      } else through=stamp(through,p,inside,thick,ripple,0.);
      vec3 reflected=studio(rot*reflect(rd,n),p);
      float fres=.084+.77*pow(1.-clamp(dot(-rd,n),0.,1.),2.18);
      vec3 color=mix(through,reflected,min(.92,fres+crag*.15));
      // Internal laminae, feathered in the middle and densely packed along edges.
      vec2 backMap=rear.xy*.37+rear.zy*.16;
      vec4 flaws=rock(backMap+inside.xy*.04);
      float frost=crag*(.18+.82*edge);
      float creases=pow(mineralA.g,2.)*.72+pow(mineralB.g,3.)*.27;
      float layers=rock(map*vec2(.86,2.4)+ripple*.028).g;
      color=mix(color,vec3(.13,.17,.22),frost*(.23+.37*mineralB.r)*creases);
      color+=mix(vec3(.49,.55,.59),vec3(.44,.36,.66),night)*(creases*(.11+.72*frost)+layers*frost*.42);
      color+=vec3(.51,.55,.57)*(flaws.b*.47+mineralA.b*.55)*(.43+frost);
      float grit=(mineralA.a-.5)*(.032+.17*frost);
      color+=grit+frost*.20*(mineralB.r-.42);
      // Prismatic internal reflection, restricted to thin bands on cut faces.
      float spectral=smoothstep(.64,.97,rock(map*1.6+vec2(.04,0)).g)*(.03+frost*.41);
      vec3 rainbow=.55+.45*cos(6.2831*(mineralA.r*2.1+ndv*.8+vec3(.01,.37,.66)));
      color+=spectral*(rainbow-vec3(.26));
      float cutA=abs(dot(p,sawA.xyz)-sawA.w);
      float cutB=abs(dot(p,sawB.xyz)-sawB.w);
      float seamDist=min(cutA, dot(p,sawA.xyz)<sawA.w?cutB:2.);
      color+=vec3(.55,.40,.94)*seam*(.63*exp(-seamDist*74.)+.22*exp(-seamDist*15.));
      float coverage=smoothstep(0.,.065,hit.y-hit.x);
      gl_FragColor=vec4(clamp(color,0.,1.),opacity*coverage);
    }`;
  function grainTexture() {
    const size=512,pixels=new Uint8Array(size*size*4),rand=rng(1172);
    const cells=Array.from({length:32*32},()=>[rand()*.88+.06,rand()*.88+.06,rand()]);
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const u=x/size,v=y/size;
      const a=fbm(12*u+5,12*v-2),b=fbm(19*u,19*v+9);
      const px=u*32+.94*(a-.5),py=v*32+1.73*(b-.5);
      const ix=Math.floor(px),iy=Math.floor(py);
      let d1=8,d2=9,s=0;
      for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
        const cell=cells[(((iy+j)&31)*32)+((ix+i)&31)];
        const dx=ix+i+cell[0]-px,dy=iy+j+cell[1]-py,d=dx*dx+dy*dy;
        if(d<d1){d2=d1;d1=d;s=cell[2];}else if(d<d2)d2=d;
      }
      const dist=Math.sqrt(d1),edge=Math.sqrt(d2)-dist;
      const fiss=Math.exp(-edge*(16+26*b))*(.36+.64*a);
      const bubble=s>.74?Math.exp(-Math.abs(dist-(s-.68)*.43)*45):0;
      const k=4*(y*size+x);
      pixels[k]=255*clamp(.5+1.39*(fbm(15*u+b*1.2,15*v+a*1.9)-.5)+.19*(b-.5));
      pixels[k+1]=255*clamp(fiss*1.58);
      pixels[k+2]=255*bubble;pixels[k+3]=rand()*255;
    }
    return {size,pixels};
  }
  function compile(gl,kind,src) {
    const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function create(target) {
    const gl=target.getContext("webgl",{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});
    if(!gl)return null;
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl,gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl,gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const U={};
    for(const key of ["center","scale","paper","mineral","rot","invRot","pivot","night","part","split","seam","opacity","cuts[0]"])U[key]=gl.getUniformLocation(program,key);
    gl.uniform4fv(U["cuts[0]"],new Float32Array(planes.flat()));
    const attr=gl.getAttribLocation(program,"corner"),buf=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    function texture(unit,wrap) {
      gl.activeTexture(gl.TEXTURE0+unit);const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
      return tex;
    }
    texture(0,gl.CLAMP_TO_EDGE);gl.uniform1i(U.paper,0);
    texture(1,gl.REPEAT);gl.uniform1i(U.mineral,1);
    const noiseMap=grainTexture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,noiseMap.size,noiseMap.size,0,gl.RGBA,gl.UNSIGNED_BYTE,noiseMap.pixels);
    gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    let bw=0,bh=0;
    return (back,pieces,state) => {
      gl.viewport(0,0,target.width,target.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      if(!pieces.length)return;
      if(back.width!==bw||back.height!==bh){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,back);bw=back.width;bh=back.height;}
      else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,back);
      gl.uniform1f(U.night,state.night);gl.uniform1f(U.split,state.spread);gl.uniform1f(U.seam,state.seam);
      for(const o of pieces){
        if(o.opacity<.005)continue;
        const r=rotation(...o.angle);
        gl.uniformMatrix3fv(U.rot,false,r);
        gl.uniformMatrix3fv(U.invRot,false,[r[0],r[3],r[6],r[1],r[4],r[7],r[2],r[5],r[8]]);
        gl.uniform2f(U.center,o.x,o.y);gl.uniform3fv(U.pivot,o.pivot);
        gl.uniform1f(U.scale,o.scale);gl.uniform1f(U.part,o.id);gl.uniform1f(U.opacity,o.opacity);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
    };
  }
  // Software fallback uses the very same cut planes and samples the live drawing.
  function fallback(ctx,back,pieces,state) {
    const rand=rng(573);
    for(const o of pieces) {
      const rot=rotation(...o.angle), facets=[];
      function vertexAt(i,j) {
        const theta=i*Math.PI*2/44,phi=j*Math.PI/30;
        const d=[Math.cos(theta)*Math.sin(phi),Math.cos(phi),Math.sin(theta)*Math.sin(phi)];
        let rad=1/Math.hypot(d[0]/1.02,d[1]/1.24,d[2]/.89);
        for(const [x,y,z,h] of planes){const dp=x*d[0]+y*d[1]+z*d[2];if(dp>0)rad=Math.min(rad,h/dp);}
        const p=d.map(k=>k*rad);
        const x=p[0]-o.pivot[0],y=p[1]-o.pivot[1],z=p[2]-o.pivot[2];
        return [o.x+(rot[0]*x+rot[3]*y+rot[6]*z)*o.scale,o.y-(rot[1]*x+rot[4]*y+rot[7]*z)*o.scale,rot[2]*x+rot[5]*y+rot[8]*z,p];
      }
      const grid=Array.from({length:31},(_,j)=>Array.from({length:45},(_,i)=>vertexAt(i,j)));
      for(let j=0;j<30;j++)for(let i=0;i<44;i++){
        const vs=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]];
        const p=vs[0][3];
        const a=-.846*p[0]-.514*p[1]+.137*p[2]>.225,b=.331*p[0]+.92*p[1]-.209*p[2]>.268;
        if(o.id&&o.id!==(a?1:b?2:3))continue;
        facets.push({vs,z:vs.reduce((s,v)=>s+v[2],0)/4});
      }
      facets.sort((a,b)=>a.z-b.z);
      for(const {vs,z} of facets){
        const [a,b,c]=vs;
        const nx=(b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]);
        const ny=(c[0]-a[0])*(b[2]-a[2])-(b[0]-a[0])*(c[2]-a[2]);
        const nz=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/o.scale;
        const len=Math.hypot(nx,ny,nz)||1, k=Math.abs(nz/len);
        ctx.save();ctx.globalAlpha=o.opacity;path(ctx,vs);ctx.clip();
        ctx.drawImage(back,-nx/len*57+z*14,-ny/len*53-z*10,W,H);
        ctx.fillStyle='rgba(192,215,226,'+(.17+.20*rand()+.21*(1-k))+')';ctx.fill();
        ctx.strokeStyle='rgba(249,254,255,'+(.09+.22*(1-k))+')';ctx.lineWidth=.7;ctx.stroke();ctx.restore();
      }
      ctx.save();ctx.translate(o.x,o.y);ctx.rotate(-o.angle[2]);ctx.scale(1,.87);
      ctx.globalAlpha=o.opacity;ctx.lineJoin="bevel";
      const finish=ctx.createLinearGradient(-o.scale*.4,-o.scale*.3,o.scale*.3,o.scale*.4);
      finish.addColorStop(0,"#f0f2ed");finish.addColorStop(.39,"#ccd3de");finish.addColorStop(.64,"#929aaa");finish.addColorStop(1,"#eff0e5");
      ctx.beginPath();
      if(o.id===1){
        for(let i=0;i<14;i++){ctx.moveTo(0,0);ctx.lineTo(Math.cos(i*2*Math.PI/14)*o.scale*.37,Math.sin(i*2*Math.PI/14)*o.scale*.37);}
      } else {
        const sides=o.id===2?4:6;
        for(let i=0;i<=sides;i++){const a=i*2*Math.PI/sides;ctx.lineTo(Math.cos(a)*o.scale*.36,Math.sin(a)*o.scale*.36);}
        ctx.closePath();
      }
      ctx.lineWidth=o.scale*(o.id===1?.045:.113);
      ctx.save();ctx.translate(0,o.scale*.035);ctx.shadowOffsetY=o.scale*.033;ctx.shadowColor="rgba(65,71,85,.7)";
      ctx.strokeStyle="#828c99";ctx.stroke();ctx.restore();ctx.strokeStyle=finish;ctx.stroke();ctx.restore();
    }
  }
  return {create,fallback,rotation};
})();
