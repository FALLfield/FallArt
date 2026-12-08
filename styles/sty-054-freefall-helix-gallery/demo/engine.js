'use strict';

const Model = (() => {
  const TAU=Math.PI*2;
  const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  function multiply(a,b,out=identity()) {
    for(let c=0;c<4;c++) {
      const k=4*c, x=b[k],y=b[k+1],z=b[k+2],w=b[k+3];
      out[k]=a[0]*x+a[4]*y+a[8]*z+a[12]*w;
      out[k+1]=a[1]*x+a[5]*y+a[9]*z+a[13]*w;
      out[k+2]=a[2]*x+a[6]*y+a[10]*z+a[14]*w;
      out[k+3]=a[3]*x+a[7]*y+a[11]*z+a[15]*w;
    }
    return out;
  }
  function transform(p,r,s,out=identity()) {
    const [x,y,z]=r, a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
    out.set([e*c*s[0],f*c*s[0],-d*s[0],0,(e*d*b-f*a)*s[1],(f*d*b+e*a)*s[1],c*b*s[1],0,
      (e*d*a+f*b)*s[2],(f*d*a-e*b)*s[2],c*a*s[2],0,...p,1]);
    return out;
  }
  const group=(parent,p=[0,0,0],r=[0,0,0])=>{
    const o={parent,p,r,s:[1,1,1],local:identity(),world:identity(),children:[]};
    if(parent) parent.children.push(o);
    return o;
  };
  function surface(rows,cols,point,wrap=false) {
    const vs=[], ix=[], count=cols+1;
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
      const u=i/cols,v=j/rows;
      vs.push(...point(u,v),0,0,0,u,v);
    }
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      const a=j*count+i,b=a+1,c=b+count,d=a+count; ix.push(a,b,c,a,c,d);
    }
    for(let f=0;f<ix.length;f+=3) {
      const a=ix[f]*8,b=ix[f+1]*8,c=ix[f+2]*8;
      const x=vs[b]-vs[a], y=vs[b+1]-vs[a+1],z=vs[b+2]-vs[a+2];
      const X=vs[c]-vs[a], Y=vs[c+1]-vs[a+1],Z=vs[c+2]-vs[a+2];
      for(const k of [a,b,c]) { vs[k+3]+=y*Z-z*Y; vs[k+4]+=z*X-x*Z; vs[k+5]+=x*Y-y*X; }
    }
    if(wrap) for(let j=0;j<=rows;j++) {
      const a=j*count*8,b=a+cols*8;
      for(let k=3;k<6;k++) { vs[a+k]+=vs[b+k]; vs[b+k]=vs[a+k]; }
    }
    for(let i=0;i<vs.length;i+=8) {
      const d=Math.hypot(vs[i+3],vs[i+4],vs[i+5])||1;
      for(let k=3;k<6;k++) vs[i+k]/=d;
    }
    return {v:new Float32Array(vs), i:new Uint16Array(ix)};
  }
  const signedPow=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
  function loft(rings,exponent=.7,segments=44) {
    return surface(rings.length-1,segments,(u,v)=>{
      const [y,x,z,cz=0,cx=0]=rings[Math.round(v*(rings.length-1))],a=u*TAU;
      return [cx+x*signedPow(Math.sin(a),exponent),y,cz+z*signedPow(Math.cos(a),exponent)];
    },true);
  }
  const shells={};
  shells.box=loft([[-.5,.001,.001],[-.5,.45,.45],[-.485,.483,.483],[-.44,.5,.5],[.44,.5,.5],[.485,.483,.483],[.5,.45,.45],[.5,.001,.001]],.19,48);
  shells.tube=loft([[-.5,.001,.001],[-.5,.465,.465],[-.46,.5,.5],[.46,.5,.5],[.5,.465,.465],[.5,.001,.001]],1,40);
  shells.bolt=loft([[-.5,.001,.001],[-.5,.465,.465],[-.36,.5,.5],[.36,.5,.5],[.5,.43,.43],[.5,.001,.001]],1,6);
  shells.ball=surface(20,40,(u,v)=>{
    const a=u*TAU,b=(v-.5)*Math.PI,r=Math.max(.0001,Math.cos(b))*.5;
    return [Math.sin(a)*r,Math.sin(b)*.5,Math.cos(a)*r];
  },true);
  shells.card=surface(1,12,(u,v)=>[u-.5,v-.5,-.034*(u-.5)**2]);
  shells.plane=surface(1,1,(u,v)=>[u-.5,v-.5,0]);
  shells.glass=surface(14,54,(u,v)=>{
    const a=(u-.5)*2.64,b=v-.5, k=1-.09*(b*2)**2;
    return [.5*Math.sin(a)*k,b*(1-.30*(Math.abs(u-.5)*2)**3)+.085*Math.cos(a),.5*Math.cos(a)*k];
  });
  function skin(hex,rough=.38,metal=.6,kind=0) {
    const n=parseInt(hex.slice(1),16);
    return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255,rough,metal,kind,0,0];
  }
  function part(parent,shape,material,p,s,r=[0,0,0]) {
    const o=group(parent,p,r); o.shape=typeof shape==='string'?shells[shape]:shape; o.material=material; o.s=s; return o;
  }
  function update(o) {
    // Rigid static subassemblies reuse their local transform.
    if(!o.cached || o.dynamic) {
      transform(o.p,o.r,o.s,o.local); o.cached=true;
    }
    if(o.parent) multiply(o.parent.world,o.local,o.world); else o.world.set(o.local);
    for(const child of o.children) update(child);
  }
  return {identity,multiply,transform,group,loft,shells,skin,part,update,TAU};
})();

const GalleryGL = (() => {
  const vertex = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec2 uv;
  layout(location=3) in mat4 model;
  layout(location=7) in vec4 tint;
  layout(location=8) in vec4 finish;
  uniform mat4 camera;
  out vec3 N; out vec3 P; out vec2 UV; flat out vec4 color; flat out vec2 mat;
  void main() {
    vec4 p=model*vec4(pos,1.);
    N=transpose(inverse(mat3(model)))*normal; P=p.xyz; UV=uv;
    color=tint; mat=finish.xy; gl_Position=camera*p;
  }`;
  const fragment = `#version 300 es
  precision highp float;
  in vec3 N; in vec3 P; in vec2 UV; flat in vec4 color; flat in vec2 mat;
  out vec4 pixel;
  uniform sampler2D art;
  uniform sampler2D plates;
  uniform vec3 panelRight[6]; uniform vec3 panelUp[6]; uniform vec2 tile[6];
  uniform int printed;
  uniform vec3 panelPos[6]; uniform vec3 panelInk[6];
  float boxLight(vec2 uv,vec2 center,vec2 size,float blur) {
    vec2 d=abs(uv-center)-size;
    return 1.-smoothstep(-blur,blur,max(d.x,d.y));
  }
  void main(){
    vec3 n=normalize(N), v=normalize(vec3(0.,0.,11.)-P);
    if(printed==1) {
      vec3 ink=texture(art,UV).rgb;
      float paper=clamp(.76+.26*abs(dot(n,normalize(vec3(-.22,.48,.91)))),.77,1.);
      float haze=clamp((-P.z-.3)*.040,0.,.23);
      pixel=vec4(mix(ink*paper,vec3(1.),haze),1.); return;
    }
    vec3 r=reflect(-v,n);
    float rough=color.a, metal=mat.x, kind=mat.y;
    vec3 key=normalize(vec3(-.55,.83,.75)), rim=normalize(vec3(.85,.48,-.40));
    float nl=max(0.,dot(n,key)),nr=max(0.,dot(n,rim));
    float fr=pow(1.-max(0.,dot(n,v)),3.);
    vec2 env=vec2(atan(r.x,r.z)/3.141593,asin(clamp(r.y,-1.,1.))/1.570796);
    float blur=.012+rough*.19;
    float left=boxLight(env,vec2(-.36,.28),vec2(.177,.449),blur);
    float top=boxLight(env,vec2(.04,.64),vec2(.37,.065),blur);
    float side=boxLight(env,vec2(.54,.04),vec2(.055,.40),blur);
    float strip=boxLight(env,vec2(-.64,-.20),vec2(.021,.46),blur*.55);
    float floorlight=boxLight(env,vec2(.04,-.80),vec2(.66,.16),blur*2.);
    vec3 refl=left*vec3(.82,.88,.93)+top*vec3(1.,.96,.89)+side*vec3(.94,.92,.88)+strip*vec3(.87,.93,1.)+floorlight*vec3(.29,.30,.33);
    vec3 bounce=vec3(0.);
    for(int i=0;i<6;i++) {
      vec3 dp=panelPos[i]-P;
      float d=max(length(dp),.2), alignment=dot(r,dp/d);
      float hit=smoothstep(1.-.68/(d*d+.19)-.09*rough,1.-.12/(d*d+.19),alignment);
      bounce+=panelInk[i]*hit*(.044+.05*fr);
      vec3 pn=normalize(cross(panelRight[i],panelUp[i]));
      float denom=dot(pn,r);
      if(abs(denom)>.001) {
        float travel=dot(dp,pn)/denom;
        vec3 pt=r*travel-dp;
        vec2 cardUV=vec2(dot(pt,panelRight[i]),dot(pt,panelUp[i]))+.5;
        vec2 edge=.5-abs(cardUV-.5);
        float inside=smoothstep(0.,.011+rough*.10,min(edge.x,edge.y));
        if(travel>.015 && inside>0.) {
          vec2 coord=(tile[i]+clamp(cardUV,.012,.988))/vec2(5.,2.);
          bounce+=textureLod(plates,coord,.7+rough*5.).rgb*inside*(.23+.09*fr);
        }
      }
    }
    float hot=pow(max(dot(n,normalize(key+v)),0.),mix(310.,42.,rough));
    vec3 base=color.rgb*(.43+.66*nl+.25*nr+.14*max(n.y,0.));
    float spec=(.11+metal*.38)*(1.-.59*rough)+fr*(.12+metal*.30);
    vec3 result=base+refl*spec+bounce*(.18+.82*metal)+vec3(hot)*(.07+.23*metal);
    if(kind>1.5) result=color.rgb;
    else if(kind>.5) {
      float horizon=exp(-abs(env.y+.14+.075*env.x)*10.);
      result=color.rgb*.51+refl*(.66+.23*fr)+bounce*.94+vec3(.12,.15,.18)*horizon+vec3(.18,.19,.21)*fr;
    }
    pixel=vec4(clamp(result,0.,1.),1.);
  }`;
  function create(canvas) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
    if(!gl) throw new Error('WebGL 2 is required for the figure study.');
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const sh=gl.createShader(type); gl.shaderSource(sh,source); gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniforms={};
    for(const name of ['camera','printed','art','plates','panelPos[0]','panelInk[0]','panelRight[0]','panelUp[0]','tile[0]']) uniforms[name]=gl.getUniformLocation(program,name);
    const meshes=new Map(),textures=new Map(), batches=new Map();
    function bind(shape) {
      if(meshes.has(shape)) return meshes.get(shape);
      const vao=gl.createVertexArray(); gl.bindVertexArray(vao);
      const vb=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,shape.v,gl.STATIC_DRAW);
      for(const [i,len,offset] of [[0,3,0],[1,3,12],[2,2,24]]) {
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,len,gl.FLOAT,false,32,offset);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,shape.i,gl.STATIC_DRAW);
      const instances=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,instances);
      for(let i=0;i<6;i++){
        gl.enableVertexAttribArray(i+3); gl.vertexAttribPointer(i+3,4,gl.FLOAT,false,96,i*16); gl.vertexAttribDivisor(i+3,1);
      }
      const m={vao,instances}; meshes.set(shape,m); return m;
    }
    function texture(canvas) {
      if(textures.has(canvas)) return textures.get(canvas);
      const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      const ext=gl.getExtension('EXT_texture_filter_anisotropic');
      if(ext) gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      textures.set(canvas,t); return t;
    }
    function gather(o) {
      if(o.shape) {
        const key=o.print||o.shape;
        if(!batches.has(key)) batches.set(key,{shape:o.shape,tex:o.print?texture(o.print):null,objects:[]});
        batches.get(key).objects.push(o);
      }
      o.children.forEach(gather);
    }
    function prepare(root,prints) {
      const atlas=document.createElement('canvas');atlas.width=1280;atlas.height=640;
      const g=atlas.getContext('2d');
      prints.forEach((c,i)=>g.drawImage(c,i%5*256,Math.floor(i/5)*320,256,320));
      gl.activeTexture(gl.TEXTURE1);texture(atlas);gl.uniform1i(uniforms.plates,1);
      gl.activeTexture(gl.TEXTURE0);
      gather(root);
      for(const b of batches.values()) {b.mesh=bind(b.shape); b.data=new Float32Array(24*b.objects.length);}
    }
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0,0,0,0);
    // A complete default texture keeps the sampler valid in the solid pass.
    const white=document.createElement('canvas'); white.width=white.height=1; const blank=texture(white);
    const matrix=Model.identity(), z=11, near=.1, far=46, width=5.24;
    function draw(reflected) {
      const dpr=Math.min(window.devicePixelRatio||1,2);
      const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
      if(canvas.width!==w||canvas.height!==h) { canvas.width=w;canvas.height=h; }
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const fx=2*z/width,A=-(far+near)/(far-near),B=-2*far*near/(far-near);
      matrix.set([fx,0,0,0,0,fx*w/h,0,0,0,0,A,-1,0,0,B-A*z,z]);
      gl.uniformMatrix4fv(uniforms.camera,false,matrix);
      gl.uniform3fv(uniforms['panelPos[0]'],reflected.center); gl.uniform3fv(uniforms['panelInk[0]'],reflected.ink);
      gl.uniform3fv(uniforms['panelRight[0]'],reflected.right); gl.uniform3fv(uniforms['panelUp[0]'],reflected.up);
      gl.uniform2fv(uniforms['tile[0]'],reflected.tile);
      for(const b of batches.values()) {
        for(let i=0;i<b.objects.length;i++) {
          const o=b.objects[i]; b.data.set(o.world,i*24); b.data.set(o.material,i*24+16);
        }
        gl.bindVertexArray(b.mesh.vao); gl.bindBuffer(gl.ARRAY_BUFFER,b.mesh.instances);
        gl.bufferData(gl.ARRAY_BUFFER,b.data,gl.DYNAMIC_DRAW);
        gl.uniform1i(uniforms.printed,b.tex?1:0); gl.bindTexture(gl.TEXTURE_2D,b.tex||blank);
        gl.drawElementsInstanced(gl.TRIANGLES,b.shape.i.length,gl.UNSIGNED_SHORT,0,b.objects.length);
      }
    }
    return {prepare,draw};
  }
  return {create};
})();
