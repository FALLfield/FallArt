"use strict";
(() => {
  const canvas = document.querySelector("canvas");
  const fallback = document.getElementById("fallback");
  const stage = canvas.parentElement;
  const gl = canvas.getContext("webgl2", {alpha:false, antialias:false, depth:true, stencil:false, powerPreference:"high-performance"});
  if (!gl) { fallback.hidden=false; return; }
  const {unit,sub,cross,mix,clamp} = Landscape;
  const dot = (a,b) => a.reduce((v,x,i)=>v+x*b[i],0);
  const ease = t => { t=clamp(t); return t*t*(3-2*t); };
  const mixv = (a,b,t) => a.map((x,i)=>mix(x,b[i],t));
  const CYCLE=12, SHADOW_SIZE=2048;
  const origin = performance.now();
  const shots = [
    {from:[.77,2.10,7.72], to:[.10,2.24,6.46], aimA:[.22,2.49,-.10], aimB:[-.12,2.65,-1.12], fov:[52.5,51.0],
      sun:[-.56,.71,.82], center:[0,1.5,0], lightRadius:16},
    {from:[2.42,2.06,15.80], to:[-1.12,2.43,14.21], aimA:[.34,3.32,-.12], aimB:[.08,3.53,-.30], fov:[48.2,46.6],
      sun:[-.78,.77,.68], center:[0,2.2,-1], lightRadius:18},
    {from:[-6.80,2.22,20.85], to:[-6.10,3.25,27.0], aimA:[.34,3.55,-2.8], aimB:[.11,3.85,-3.6], fov:[49.1,50.7],
      sun:[.97,.61,.58], center:[0,2.3,-5], lightRadius:28}
  ];
  function matmul(a,b){
    const c=new Float32Array(16);
    for(let col=0;col<4;col++) for(let row=0;row<4;row++) {
      for(let k=0;k<4;k++) c[col*4+row]+=a[k*4+row]*b[col*4+k];
    }
    return c;
  }
  function view(eye,look){
    const back=unit(sub(eye,look)),right=unit(cross([0,1,0],back)),up=cross(back,right);
    return {right,up,forward:back.map(x=>-x),matrix:[
      right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,
      -dot(right,eye),-dot(up,eye),-dot(back,eye),1
    ]};
  }
  function perspective(tanHalf){
    const near=.065,far=190;
    return [1/(tanHalf*9/16),0,0,0,0,1/tanHalf,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];
  }
  function lightMatrix(shot){
    const sun=unit(shot.sun), eye=shot.center.map((x,i)=>x+sun[i]*58);
    const r=shot.lightRadius;
    return matmul([1/r,0,0,0,0,1/r,0,0,0,0,-2/118,0,0,0,-1,1],view(eye,shot.center).matrix);
  }
  function program(vert,frag){
    const id=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]) {
      const obj=gl.createShader(type);
      gl.shaderSource(obj,source); gl.compileShader(obj);
      if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj));
      gl.attachShader(id,obj); gl.deleteShader(obj);
    }
    gl.linkProgram(id);
    if(!gl.getProgramParameter(id,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(id));
    const uniforms={};
    for(let i=0;i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(id,i).name;
      uniforms[name]=gl.getUniformLocation(id,name);
    }
    return {id,u:uniforms};
  }
  function sampler(target,unitNumber,location,handle){
    gl.activeTexture(gl.TEXTURE0+unitNumber);
    gl.bindTexture(target,handle); gl.uniform1i(location,unitNumber);
  }
  function texture(min,mag,wrap){
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mag);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
    return tex;
  }
  function noiseTexture() {
    const image=new Uint8Array(256*256*4),random=Landscape.rng(4183);
    for(let i=0;i<image.length;i+=4) {
      image[i]=random()*256; image[i+1]=random()*256; image[i+2]=random()*256; image[i+3]=255;
    }
    const tex=texture(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }
  function makeScene(id,shadowProgram) {
    const geom=Landscape.build(id);
    const vao=gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,geom.vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geom.indices,gl.STATIC_DRAW);
    let offset=0;
    for(const [i,size] of [3,3,3,2].entries()) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,44,offset);
      offset+=size*4;
    }
    const matrix=lightMatrix(shots[id]), count=geom.indices.length;
    const shadow=texture(gl.NEAREST,gl.NEAREST,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SHADOW_SIZE,SHADOW_SIZE,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    const fbo=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error("Shadow framebuffer is incomplete");
    gl.viewport(0,0,SHADOW_SIZE,SHADOW_SIZE);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shadowProgram.id); gl.uniformMatrix4fv(shadowProgram.u.uLightVP,false,matrix);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.deleteFramebuffer(fbo);
    const drift=Landscape.spindrift(id);
    const dustVAO=gl.createVertexArray(); gl.bindVertexArray(dustVAO);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,drift.vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,drift.indices,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
    return {vao,count,shadow,matrix,dustVAO,dustCount:drift.indices.length};
  }
  function target(width,height) {
    const color=texture(gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    const depth=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,width,height);
    const fbo=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error("Film framebuffer is incomplete");
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {color,depth,fbo};
  }

  let scenes, noiseMap, sky, surface, dust, post, targets=[], screenVAO, ready=false, frameId, lastTime=0;
  function resize(){
    const scale=Math.min(window.devicePixelRatio||1,2);
    const width=Math.max(9,Math.min(1008,Math.round(stage.clientWidth*scale/9)*9));
    const height=width/9*16;
    if(width===canvas.width&&height===canvas.height&&targets.length) return;
    canvas.width=width; canvas.height=height;
    for(const t of targets){
      gl.deleteFramebuffer(t.fbo); gl.deleteRenderbuffer(t.depth); gl.deleteTexture(t.color);
    }
    targets=[target(width,height),target(width,height)];
  }
  function renderShot(id,progress,seconds,destination) {
    const cfg=shots[id],scene=scenes[id];
    const t=clamp(progress),s=t*.56+ease(t)*.44;
    const eye=mixv(cfg.from,cfg.to,s),aim=mixv(cfg.aimA,cfg.aimB,s);
    if(id===1) eye[2]+=.17*Math.sin(Math.PI*t);
    const camera=view(eye,aim),tanHalf=Math.tan(mix(...cfg.fov,s)*Math.PI/360);
    const vp=matmul(perspective(tanHalf),camera.matrix),sun=unit(cfg.sun);
    gl.bindFramebuffer(gl.FRAMEBUFFER,destination.fbo);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(screenVAO); gl.useProgram(sky.id);
    gl.uniform3fv(sky.u.uForward,camera.forward); gl.uniform3fv(sky.u.uRight,camera.right); gl.uniform3fv(sky.u.uUp,camera.up);
    gl.uniform3fv(sky.u.uSun,sun); gl.uniform1f(sky.u.uFov,tanHalf);
    gl.uniform1i(sky.u.uScene,id); gl.uniform1f(sky.u.uTime,seconds);
    sampler(gl.TEXTURE_2D,0,sky.u.uNoise,noiseMap);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(scene.vao); gl.useProgram(surface.id);
    gl.uniformMatrix4fv(surface.u.uVP,false,vp);
    gl.uniformMatrix4fv(surface.u.uLightVP,false,scene.matrix);
    gl.uniform3fv(surface.u.uEye,eye); gl.uniform3fv(surface.u.uSun,sun);
    gl.uniform1i(surface.u.uScene,id); gl.uniform1f(surface.u.uTime,seconds);
    sampler(gl.TEXTURE_2D,0,surface.u.uNoise,noiseMap);
    sampler(gl.TEXTURE_2D,1,surface.u.uShadow,scene.shadow);
    gl.drawElements(gl.TRIANGLES,scene.count,gl.UNSIGNED_INT,0);
    gl.useProgram(dust.id); gl.bindVertexArray(scene.dustVAO);
    gl.uniformMatrix4fv(dust.u.uVP,false,vp);
    gl.uniform1i(dust.u.uScene,id); gl.uniform1f(dust.u.uTime,seconds);
    sampler(gl.TEXTURE_2D,0,dust.u.uNoise,noiseMap);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false); gl.drawElements(gl.TRIANGLES,scene.dustCount,gl.UNSIGNED_SHORT,0);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  // The door's take straddles the loop point, so its camera and wind keep moving.
  function draw(seconds){
    lastTime=seconds;
    const t=((seconds%CYCLE)+CYCLE)%CYCLE;
    const doorTime=t<4?t+.48:t-11.52;
    const clip=(id,layer)=>{
      const age=[doorTime,t-3.44,t-7.98][id];
      renderShot(id,age/[4.38,5.02,4.02][id],age,targets[layer]);
    };
    let first=0,second=0,blend=0;
    if(t>=11.52) { first=2; second=0; blend=ease((t-11.52)/.48); }
    else if(t>=8.46) first=second=2;
    else if(t>=7.98) { first=1; second=2; blend=ease((t-7.98)/.48); }
    else if(t>=3.90) first=second=1;
    else if(t>=3.44) { first=0; second=1; blend=ease((t-3.44)/.46); }
    clip(first,0);
    if(second!==first) clip(second,1);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(screenVAO); gl.useProgram(post.id);
    sampler(gl.TEXTURE_2D,0,post.u.uA,targets[0].color);
    sampler(gl.TEXTURE_2D,1,post.u.uB,targets[second===first?0:1].color);
    sampler(gl.TEXTURE_2D,2,post.u.uNoise,noiseMap);
    gl.uniform1f(post.u.uBlend,blend); gl.uniform1f(post.u.uTime,t);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  // Keep virtual seek/reduced-motion clocks and the normal RAF clock on exactly
  // the same time path. The supplied scripts override both clock sources.
  // Each shot is a deterministic function of time. A still needs one draw,
  // even when the shared clock advances in small increments for other demos.
  function stillTime() {
    const query = new URLSearchParams(location.search);
    const requested = (query.get("t") || "").trim();
    if (requested) {
      const seconds = parseFloat(requested);
      return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return Number(document.documentElement.dataset.reducedMotionT || 6);
    }
    return null;
  }
  let start=origin;
  function frame(timestamp) {
    if(!ready) return;
    draw(Math.max(0,timestamp-start)/1000);
    frameId=requestAnimationFrame(frame);
  }
  function initialize(){
    const shadow=program(Materials.shadowVertex,Materials.shadowFragment);
    sky=program(Materials.screen,Materials.sky);
    surface=program(Materials.surfaceVertex,Materials.surfaceFragment);
    dust=program(Materials.dustVertex,Materials.dust);
    post=program(Materials.screen,Materials.post);
    screenVAO=gl.createVertexArray();
    noiseMap=noiseTexture();
    scenes=shots.map((_,i)=>makeScene(i,shadow));
    gl.deleteProgram(shadow.id);
    resize(); ready=true; fallback.hidden=true;
    // Start the normal loop after building the geometry. In either virtual-clock
    // mode performance.now() is still zero until the first scheduled callback.
    start=performance.now()-lastTime*1000;
    const still = stillTime();
    if (still !== null) {
      draw(still);
      return;
    }
    draw(lastTime);
    frameId=requestAnimationFrame(frame);
  }
  function startScene(){
    try { initialize(); }
    catch(error){ ready=false; fallback.hidden=false; console.error(error); }
  }
  canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault(); ready=false; cancelAnimationFrame(frameId); targets=[];
  });
  canvas.addEventListener("webglcontextrestored",startScene);
  window.addEventListener("resize",()=>{ if(ready){ resize(); draw(lastTime); } });
  startScene();
})();
