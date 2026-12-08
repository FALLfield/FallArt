'use strict';
(() => {
  const canvas=document.getElementById('film');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl) { canvas.hidden=true; document.getElementById('unavailable').hidden=false; return; }
  const {TAU,mix}=Model, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
  const norm=v=>{const d=Math.hypot(...v);return v.map(n=>n/d);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  function lookAt(eye,at,roll=0) {
    const z=norm(sub(eye,at)),x=norm(cross([Math.sin(roll),Math.cos(roll),0],z)),y=cross(z,x);
    return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
  }
  function mult(a,b) {
    const out=new Float32Array(16);
    for(let i=0;i<4;i++) for(let j=0;j<4;j++) for(let k=0;k<4;k++) out[i*4+j]+=a[k*4+j]*b[i*4+k];
    return out;
  }
  const near=80,far=1300;
  function perspective(fov) {
    const f=1/Math.tan(fov*.5),d=near-far;
    return new Float32Array([f*16/9,0,0,0,0,f,0,0,0,0,(far+near)/d,-1,0,0,2*far*near/d,0]);
  }
  function ortho(w,h,n,f) {
    return new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
  }
  function program(vs,fs) {
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src); gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p,sh);gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const uniforms={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const u=gl.getActiveUniform(p,i);uniforms[u.name]=gl.getUniformLocation(p,u.name);
    }
    return {p,u:uniforms};
  }
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 surface;
    uniform mat4 camera,lightSpace;
    uniform vec4 pose;
    uniform float dilation;
    out vec3 P,N,local,shadowPos;
    out float occlusion;
    flat out int material;
    void main(){
      float s=sin(pose.w),c=cos(pose.w);
      mat2 r=mat2(c,s,-s,c);
      P=vec3(r*position.xy*dilation,position.z)+pose.xyz;
      N=normalize(vec3(r*normal.xy,normal.z));
      local=position;
      occlusion=surface.y;
      material=int(surface.x+.5);
      shadowPos=(lightSpace*vec4(P,1)).xyz*.5+.5;
      gl_Position=camera*vec4(P,1);
    }`;
  const geometryProgram=program(vertex,`#version 300 es
    precision highp float;
    precision highp sampler2DShadow;
    in vec3 P,N,local,shadowPos;
    in float occlusion;
    flat in int material;
    out vec4 pixel;
    uniform vec3 eye,key;
    uniform float lamp,shot;
    uniform sampler2D marks,wear,dial;
    uniform sampler2DShadow shadows;
    float hash(vec2 p) {
      vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33); return fract((v.x+v.y)*v.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float boxLight(vec3 ray,vec3 dir,vec2 size,float softness){
      dir=normalize(dir);
      vec3 x=normalize(cross(vec3(0,1,0),dir)),y=cross(dir,x);
      float d=dot(ray,dir);
      vec2 uv=vec2(dot(ray,x),dot(ray,y))/max(.15,d);
      vec2 edge=abs(uv)-size;
      return (1.-smoothstep(-softness,softness,length(max(edge,0.))+min(max(edge.x,edge.y),0.)))*smoothstep(.1,.55,d);
    }
    vec3 reflection(vec3 r,float rough,vec3 pos){
      // Finite studio cards move across the metal as both lens and lamp travel.
      r=normalize(r+vec3(pos.xy*vec2(.0041,.0032),0));
      float spread=.045+rough*.53;
      vec3 env=mix(vec3(.053,.05,.048),vec3(.19,.225,.245),.5+.5*r.y);
      env+=vec3(.17,.13,.09)*max(-r.x,0.);
      env+=vec3(2.95,2.47,1.84)*boxLight(r,vec3(-.56+lamp,.5,.92),vec2(.255,.62),spread);
      env+=vec3(.99,1.09,1.19)*boxLight(r,vec3(.66,.01,1),vec2(.135,.88),spread);
      env+=vec3(1.47,1.0,.61)*boxLight(r,vec3(.15,-.94,.42),vec2(.84,.17),spread);
      env+=vec3(.52,.53,.5)*boxLight(r,vec3(.05,1.,-.24),vec2(.66,.27),spread);
      return env;
    }
    float visibility(vec3 n){
      float bias=.00043+.00080*(1.-max(dot(n,key),0.));
      vec2 e=vec2(1./1536.);
      float sum=0.;
      for(int i=0;i<8;i++){
        float a=float(i)*2.399963;
        vec2 off=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/8.)*2.55*e;
        sum+=texture(shadows,vec3(shadowPos.xy+off,shadowPos.z-bias));
      }
      return sum*.125;
    }
    void main(){
      int m=material;
      vec3 base=vec3(.75,.292,.097); float rough=.27;
      if(m==1){base=vec3(.91,.48,.183);rough=.21;}
      if(m==2){base=vec3(.31,.136,.061);rough=.43;}
      if(m==3){base=vec3(.8,.494,.204);rough=.32;}
      if(m==4){base=vec3(.73,.76,.79);rough=.18;}
      if(m==5){base=vec3(.065,.115,.166);rough=.22;}
      if(m==6 || m==14){base=vec3(.78,.767,.674);rough=.38;}
      if(m==7){base=vec3(.37,.014,.071);rough=.14;}
      if(m==8 || m==15){base=vec3(.041,.033,.031);rough=.39;}
      if(m==9 || m==10 || m==12){base=vec3(.97,.634,.292);rough=m==9?.28:.21;}
      if(m==11){base=vec3(.89,.85,.755);rough=.32;}
      if(m==13){base=vec3(.46,.482,.508);rough=.29;}
      vec3 n=normalize(N),v=normalize(eye-P);
      vec2 p=local.xy+.16*local.z;
      float grains=texture(wear,p*.055).r-.50;
      float hairs=texture(wear,vec2(p.x*.024+p.y*.016,p.y*.58-p.x*.31)).g-.50;
      float scuff=texture(wear,p*.022+vec2(.131,.321)).b;
      float tarnish=noise(p*.068)*.67+noise(p*.48)*.33;
      vec2 tangent=vec2(.67,.74);
      vec2 slopes=vec2(grains*.104)+hairs*tangent*.15;
      base*=.94+.12*tarnish+.24*grains+.19*hairs;
      base*=1.-.085*smoothstep(.71,.88,tarnish);
      rough+=grains*.09+.033*tarnish;
      if(m!=7 && m!=11) {
        base*=mix(.82,1.,scuff);
        slopes+=vec2(.43,-.30)*(1.-scuff);
      }
      float r=max(.01,length(local.xy)),ang=atan(local.y,local.x);
      vec2 er=local.xy/r, et=vec2(-er.y,er.x);
      if(m==9){
        float u=176.*ang+.37*sin(r*.91), w=(r-58.)*2.16+.0028*(r-74.)*(r-74.);
        float a=u+w,b=u-w;
        float aa=clamp(1.25-.12*max(fwidth(a),fwidth(b)),.13,1.);
        vec2 grooves=vec2(sin(a),sin(b));
        slopes+=aa*(.40*(grooves.x-grooves.y)*er+.44*(grooves.x+grooves.y)*et);
        float valley=(1.-cos(a))*(1.-cos(b))*.25;
        base*=1.-.24*valley*aa;
      }
      if(m==13 || m==12){
        float snail=texture(wear,vec2(r*.79,ang*.19)).g-.5;
        slopes+=er*(snail*.22+.043*sin(r*10.5)*clamp(1.-.2*fwidth(r*10.5),0.,1.));
        base*=.93+.2*snail;
      }
      if(m==6){
        vec2 pv=local.xy/7.;
        pv.x+=.5*mod(floor(pv.y),2.);
        vec2 cell=fract(pv)-.5;
        slopes+=.039*normalize(cell+.0001)*sin(length(cell)*37.);
      }
      if(m==14 || m==11 || m==12){
        vec2 uv=m==14?vec2(local.x,-local.y)/200.+.5:vec2(local.x,-local.y)/120.+.5;
        float ink=m==14?texture(marks,uv).r:texture(dial,uv).r;
        float relief=m==14?texture(marks,uv+vec2(.00065,-.00048)).r:ink;
        base=mix(base,base*vec3(.039,.032,.033),ink*.96);
        slopes+=vec2(1.,-.6)*(ink-relief)*.48;
        rough+=ink*.15;
      }
      n=normalize(n+vec3(slopes,0)*(.38+.62*abs(n.z)));
      float shade=visibility(normalize(N));
      float ndl=max(0.,dot(n,key));
      vec3 ref=reflection(reflect(-v,n),rough,P);
      float f=pow(1.-max(0.,dot(v,n)),4.);
      vec3 light=vec3(.12,.113,.105)+vec3(.265,.244,.216)*ndl;
      vec3 color=base*(light*.56+ref*(.93-.41*rough)) + f*.14*ref;
      if(m==11){
        color=base*(vec3(.50,.48,.45)+vec3(.49,.46,.41)*ndl)+.04*ref;
      }
      if(m==7) {
        float deep=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.25,-.62,.8)))),8.);
        color=vec3(.084,.0025,.033)+base*(.12+.48*ndl+1.4*deep)+ref*.097;
      }
      color*=mix(.39,1.,shade)*occlusion;
      color*=mix(.84,1.02,smoothstep(-20.,8.,P.z));
      if(shot<.5) color*=vec3(1.07,.843,.66);
      // Store exposed linear light in a compact bounded form for the lens pass.
      pixel=vec4(color/(1.+color),1);
    }`);
  const depthProgram=program(vertex,`#version 300 es
    precision highp float;
    void main(){}`);
  const fullscreen=`#version 300 es
    out vec2 uv;
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      uv=p;gl_Position=vec4(p*2.-1.,0.,1.);
    }`;
  const filmProgram=program(fullscreen,`#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 pixel;
    uniform sampler2D imageA,depthA,imageB,depthB;
    uniform vec2 resolution;
    uniform vec4 infoA,infoB;
    uniform float dissolve,time;
    float hash(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
    }
    vec3 backdrop(vec2 pos,vec4 info) {
      vec2 q=pos+vec2(info.w*.008,0.);
      if(info.x<.5) {
        float cool=exp(-dot((q-vec2(.7,.58))*vec2(2.,2.3),(q-vec2(.7,.58))*vec2(2.,2.3))*1.9);
        float amber=exp(-length((q-vec2(-.15,.94))*vec2(1.6,1.)));
        return vec3(.013,.009,.007)+amber*vec3(.049,.028,.013)+cool*vec3(.062,.121,.147);
      }
      float pool=exp(-2.8*length((q-vec2(.24,.81))*vec2(1.,1.38)));
      return vec3(.0025,.0024,.0026)+pool*vec3(.007,.0065,.006);
    }
    vec3 energy(sampler2D img,vec2 p,vec4 info){
      vec4 c=texture(img,p);
      vec3 light=c.rgb/max(vec3(.006),1.-c.rgb);
      return mix(backdrop(p,info),light,c.a);
    }
    vec3 develop(sampler2D img,sampler2D depth,vec4 info){
      float d=texture(depth,uv).r;
      float dist=104000./(1300.-d*1220.);
      float blur=clamp(abs(dist-info.y)*info.z,.28,3.2);
      blur+=sin(dissolve*3.14159)*1.3;
      vec2 texel=vec2(blur/resolution.y)*vec2(16./9.,1.)*(resolution.y/960.);
      vec3 sum=energy(img,uv,info)*2.;
      for(int i=0;i<8;i++){
        float a=2.39996*float(i)+.67;
        vec2 p=uv+vec2(cos(a),sin(a))*sqrt((.5+float(i))/8.)*texel;
        sum+=energy(img,p,info);
      }
      return sum*.1;
    }
    vec3 filmic(vec3 x) {return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){
      vec3 col=develop(imageA,depthA,infoA);
      if(dissolve>0.) col=mix(col,develop(imageB,depthB,infoB),dissolve);
      vec2 q=(uv-.5)*vec2(1.2,1.6);
      col*=1.-.27*dot(q,q);
      col=pow(filmic(col*.95),vec3(1./2.2));
      float grain=hash(floor(uv*resolution)+mod(floor(time*24.),23.))-.5;
      col+=grain*(.009+.012*sqrt(max(col.g,0.)));
      pixel=vec4(col,1);
    }`);

  function paper(size) {
    const c=document.createElement('canvas');
    c.width=c.height=size;
    return [c,c.getContext('2d')];
  }
  function textureFrom(canvas,repeat=false) {
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,p,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D); return tex;
  }
  function wearMap() {
    let seed=0x7a54b83;
    const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    const [tile,c]=paper(512);
    c.fillStyle='#fff';c.fillRect(0,0,512,512);
    for(let i=0;i<1700;i++){
      const a=(i%5===0?rand()*TAU:.56+(rand()-.5)*.32);
      const x=rand()*512,y=rand()*512,len=1+rand()**3*49;
      c.strokeStyle='rgba(20,20,20,'+(.11+rand()*.7)+')';
      c.lineWidth=.31+rand()*.76;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.08)*len*.5,y+Math.sin(a+.08)*len*.5,x+Math.cos(a)*len,y+Math.sin(a)*len);c.stroke();
    }
    const im=c.getImageData(0,0,512,512);
    for(let i=0;i<im.data.length;i+=4){
      const score=im.data[i],r=rand(),g=rand();
      im.data[i]=80+96*r;im.data[i+1]=42+172*g;im.data[i+2]=score;
    }
    c.putImageData(im,0,0); return textureFrom(tile,true);
  }
  function dialMap() {
    const [tile,c]=paper(1536),k=tile.width/120;
    c.fillStyle='black';c.fillRect(0,0,tile.width,tile.height);
    c.setTransform(k,0,0,k,tile.width/2,tile.height/2);
    c.strokeStyle=c.fillStyle='white';
    const ring=(r,w,x=0,y=0)=>{
      c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
    };
    ring(55.55,.45);ring(54.93,.12);ring(41.83,.47);ring(39.28,.44);
    const divisions=(r,long,short,count)=>{
      for(let i=0;i<count;i++){
        c.save();c.rotate(TAU*i/count);c.fillRect(i%5===0?-.31:-.14,-r,i%5===0?.62:.28,i%5===0?long:short);c.restore();
      }
    };
    divisions(41.8,2.5,2.5,60);
    const roman=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
    c.font='bold 12.5px "Times New Roman", Georgia, serif';c.textAlign='center';c.textBaseline='middle';
    roman.forEach((label,i)=>{
      c.save();c.rotate(TAU*i/12);c.translate(0,-48.33);c.scale(.87,1);c.fillText(label,0,0);c.restore();
    });
    c.fillStyle=c.strokeStyle='#b7b7b7';
    divisions(35.55,1.72,.76,60);
    c.font='italic 2.7px Georgia, serif';c.fillText('Nº 000',0,-11.8);
    c.save();c.translate(0,18.8);
    ring(8.62,.105);divisions(8.46,1.23,.59,60);
    c.font='2.38px Georgia, serif';
    for(let i=0;i<6;i++){
      const a=TAU*i/6;
      c.fillText(i===0?'60':String(i*10),6.1*Math.sin(a),-6.1*Math.cos(a));
    }
    c.restore();return textureFrom(tile);
  }
  function engravedMap() {
    const [tile,c]=paper(1536),k=tile.width/200;
    c.fillStyle='black';c.fillRect(0,0,tile.width,tile.height);
    c.setTransform(k,0,0,k,tile.width/2,tile.height/2);
    c.fillStyle='white';c.strokeStyle='#d9d9d9';c.textAlign='center';c.textBaseline='middle';
    function lettering(txt,x,y,size,a=0) {
      c.save();c.translate(x,-y);c.rotate(-a);c.font='italic '+size+'px "Times New Roman", serif';
      c.fillText(txt,0,0);c.restore();
    }
    lettering('Nº 000',17.2,4.6,4.55,.116);
    lettering('00 / 00',51.1,40.3,3.9,.14);
    lettering('A  ·  B',60.5,-17.2,3.05,.062);
    function flourish(x,y,length,width,a) {
      c.save();c.translate(x,-y);c.rotate(a);
      c.lineWidth=.15;
      for(const sign of [-1,1]) {
        c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(length*.22,sign*width,length*.58,-sign*width,length,0);c.stroke();
        c.beginPath();c.moveTo(length*.27,0);
        c.bezierCurveTo(length*.38,sign*width*1.25,length*.53,sign*width*.6,length*.47,sign*width*.26);
        c.bezierCurveTo(length*.43,0,length*.43,sign*width*.66,length*.49,sign*width*.65);c.stroke();
      }
      c.restore();
    }
    flourish(-69,34.8,29,5.8,.078);
    flourish(42,7.4,29,4.15,-.1);
    flourish(37,38.9,5,2,-.14);
    return textureFrom(tile);
  }
  const wear=wearMap(),dial=dialMap(),marks=engravedMap();
  function upload(s) {
    s.parts.forEach(m=>{
      m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,m.data.subarray(0,m.length),gl.STATIC_DRAW);
      [[0,3,0],[1,3,12],[2,2,24]].forEach(([i,n,off])=>{
        gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,off);
      });
      m.count=m.length/8;m.data=null;
    });
    gl.bindVertexArray(null);return s;
  }
  const scenes=[Horology.copperScene,Horology.silverScene,Horology.pocketScene].map(build=>upload(build()));
  function attachTexture(w,h,depth,compare=false) {
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,
      depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
    const filter=depth&&!compare?gl.NEAREST:gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(compare) gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    return t;
  }
  function target(w,h,shadowOnly=false) {
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    const depth=attachTexture(w,h,true,shadowOnly);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
    let image;
    if(shadowOnly){
      gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    } else {
      image=attachTexture(w,h,false);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0);
    }
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete lens framebuffer');
    return {fb,depth,image};
  }
  const shadow=target(1536,1536,true);
  let frames=[],needsFrame=true;
  function resize(){
    const rect=canvas.getBoundingClientRect(),w=Math.max(9,Math.min(945,Math.round(rect.width*Math.min(devicePixelRatio*1.15,2.3))));
    const h=Math.round(w*16/9);
    if(w===canvas.width&&h===canvas.height&&frames.length) return;
    canvas.width=w;canvas.height=h;
    for(const f of frames){
      gl.deleteFramebuffer(f.fb);gl.deleteTexture(f.image);gl.deleteTexture(f.depth);
    }
    frames=[target(w,h),target(w,h)];
    needsFrame=true;
  }
  function bind(unit,texture) {
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
  }
  function drawParts(s,pg,t) {
    for(const part of s.parts){
      const [x,y,z,a,scale=1]=part.pose?part.pose(t):[0,0,0,0];
      gl.uniform4f(pg.u.pose,x,y,z,a);gl.uniform1f(pg.u.dilation,scale);
      gl.bindVertexArray(part.vao);gl.drawArrays(gl.TRIANGLES,0,part.count);
    }
  }
  function lens(index,t){
    let at,axis,height,roll,aperture,fov;
    if(index===0){
      const u=smooth((t+.55)/5.3);
      at=[mix(-38,-24,u),mix(26,16,u),5.4];
      axis=[mix(-.39,-.21,u),mix(.25,.18,u),1];
      height=mix(181,155,u);roll=mix(-.118,-.065,u);aperture=.077;fov=.477;
    }else if(index===1){
      const u=smooth((t-4)/4.9);
      at=[mix(-15.5,8.5,u),mix(12,-8.4,u),4.45];
      axis=[mix(-.25,.06,u),mix(.28,.15,u),1];
      height=mix(157,184,u);roll=mix(-.068,.049,u);aperture=.083;fov=.445;
    }else{
      const u=smooth((t-8.06)/3.43);
      at=[mix(-4,.3,u),mix(13,32,u),6];
      axis=[mix(.26,.046,u),mix(.19,.06,u),1];
      height=mix(290,414,u);roll=mix(.096,.008,u);aperture=.025;fov=.435;
    }
    const dist=height/(2*Math.tan(fov*.5));
    axis=norm(axis);
    const eye=at.map((v,i)=>v+axis[i]*dist);
    return {eye,matrix:mult(perspective(fov),lookAt(eye,at,roll)),info:[index,dist,aperture,Math.sin(TAU*t/12)]};
  }
  function photograph(index,t,f) {
    const pg=geometryProgram,cam=lens(index,t),phase=t*TAU/12;
    const lamp=.144*Math.sin(phase-.25);
    const light=norm([-.66+lamp,.72+.06*Math.cos(phase),.97]);
    const center=[0,index===2?30:0,-2],lightEye=center.map((v,i)=>v+light[i]*270);
    const ls=mult(ortho(126,index===2?151:123,110,425),lookAt(lightEye,center));
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.fb);gl.viewport(0,0,1536,1536);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depthProgram.p);
    gl.uniformMatrix4fv(depthProgram.u.camera,false,ls);drawParts(scenes[index],depthProgram,t);
    gl.bindFramebuffer(gl.FRAMEBUFFER,f.fb);gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(pg.p);gl.uniformMatrix4fv(pg.u.camera,false,cam.matrix);
    gl.uniformMatrix4fv(pg.u.lightSpace,false,ls);
    gl.uniform3fv(pg.u.eye,cam.eye);gl.uniform3fv(pg.u.key,light);
    gl.uniform1f(pg.u.lamp,lamp);gl.uniform1f(pg.u.shot,index);
    bind(0,marks);gl.uniform1i(pg.u.marks,0);bind(1,wear);gl.uniform1i(pg.u.wear,1);
    bind(2,dial);gl.uniform1i(pg.u.dial,2);bind(3,shadow.depth);gl.uniform1i(pg.u.shadows,3);
    drawParts(scenes[index],pg,t);return cam.info;
  }
  function expose(t) {
    resize();
    let a=0,b=0,fade=0;
    if(t>=11.54){a=2;b=0;fade=smooth((t-11.54)/.46);}
    else if(t>=8.82){a=2;}
    else if(t>=8.06){a=1;b=2;fade=smooth((t-8.06)/.76);}
    else if(t>=4.72){a=1;}
    else if(t>=4.04){a=0;b=1;fade=smooth((t-4.04)/.68);}
    const primary=photograph(a,t,frames[0]);
    const secondary=fade>0?photograph(b,b===0?t-12:t,frames[1]):primary;
    const second=frames[fade>0?1:0],pg=filmProgram;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
    gl.useProgram(pg.p);
    for(const [unit,tex,name] of [[0,frames[0].image,'imageA'],[1,frames[0].depth,'depthA'],[2,second.image,'imageB'],[3,second.depth,'depthB']]){
      bind(unit,tex);gl.uniform1i(pg.u[name],unit);
    }
    gl.uniform4fv(pg.u.infoA,primary);gl.uniform4fv(pg.u.infoB,secondary);
    gl.uniform2f(pg.u.resolution,canvas.width,canvas.height);
    gl.uniform1f(pg.u.dissolve,fade);gl.uniform1f(pg.u.time,t);
    gl.drawArrays(gl.TRIANGLES,0,3); needsFrame=false;
  }
  // All part poses are analytic. Present the settled exposure immediately while
  // the supplied clock advances through its intermediate virtual timestamps.
  const raw=new URLSearchParams(location.search).get('t')?.trim();
  const requested=raw?parseFloat(raw):NaN;
  const poster=raw?(Number.isFinite(requested)&&requested>=0?requested:null):
    (matchMedia('(prefers-reduced-motion: reduce)').matches?Number(document.documentElement.dataset.reducedMotionT):null);
  const origin=performance.now(); let previous=-1;
  function frame(stamp) {
    const elapsed=Math.max(0,(stamp-origin)/1000);
    const t=(poster===null?elapsed:Math.max(poster,elapsed))%12;
    if(needsFrame || t!==previous) {expose(t);previous=t;}
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize',()=>{needsFrame=true; if(previous>=0) expose(previous);});
  requestAnimationFrame(frame);
})();
