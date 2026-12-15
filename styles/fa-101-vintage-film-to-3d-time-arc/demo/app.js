'use strict';
(() => {
 const canvas=document.querySelector('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});
 if(!gl)throw new Error('WebGL 2 required');
 const duration=12;
 const raw=(new URLSearchParams(location.search).get('t')||'').trim();
 const target=parseFloat(raw);
 const still=raw!=='' ? (Number.isFinite(target)&&target>=0 ? target : null) :
   (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ?
    Number(document.documentElement.dataset.reducedMotionT) : null);
 // Keep the intrinsic stage fixed while CSS scales it. A frozen frame survives viewport changes.
 const unit=Math.min(120,Math.max(80,Math.ceil(canvas.clientWidth*(window.devicePixelRatio||1)/9)));
 const W=canvas.width=9*unit,H=canvas.height=16*unit;
 const origin={time:null};
 let raf=0;
 function program(a,b){
   const result=gl.createProgram();
   for(const [type,code] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]){
     const shader=gl.createShader(type);
     gl.shaderSource(shader,code);gl.compileShader(shader);
     if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
     gl.attachShader(result,shader);gl.deleteShader(shader);
   }
   gl.linkProgram(result);
   if(!gl.getProgramParameter(result,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(result));
   gl.useProgram(result);
   for(const [index,name] of ['wear','city','arm','die','space'].entries()){
     const u=gl.getUniformLocation(result,name);
     if(u!==null)gl.uniform1i(u,index);
   }
   return {id:result,clock:gl.getUniformLocation(result,'time')};
 }
 function use(prog,t){gl.useProgram(prog.id);gl.uniform1f(prog.clock,t)}
 function sampler(index,repeat,mips){
   gl.activeTexture(gl.TEXTURE0+index);
   const texture=gl.createTexture(),edge=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,edge);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,edge);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   return texture;
 }
 function upload(unit,create,mips){
   const layer=create();
   sampler(unit,unit===0,mips);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
   if(mips)gl.generateMipmap(gl.TEXTURE_2D);
   layer.width=layer.height=1;
 }
 function sculpture(){
   const metal=program(Shaders.carving,Shaders.alloy);
   const dust=program(Shaders.mist,Shaders.particle);
   gl.uniform1f(gl.getUniformLocation(dust.id,'scalePx'),W/1080);
   const vao=gl.createVertexArray();
   gl.bindVertexArray(vao);
   const {vertices,indices}=Sculpture.build();
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
   for(const [i,size] of [3,3,2,3].entries()){
     gl.enableVertexAttribArray(i);
     gl.vertexAttribPointer(i,size,gl.FLOAT,false,44,[0,12,24,32][i]);
   }
   gl.bindVertexArray(null);
   const count=indices.length;
   const color=sampler(4,false,true);
   gl.texStorage2D(gl.TEXTURE_2D,1+Math.floor(Math.log2(Math.max(W,H))),gl.RGBA8,W,H);
   const final=gl.createFramebuffer();
   gl.bindFramebuffer(gl.FRAMEBUFFER,final);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
   const samples=Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
   const fbo=gl.createFramebuffer();
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
   for(const [attachment,format] of [[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24],[gl.COLOR_ATTACHMENT0,gl.RGBA8]]){
     const layer=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,layer);
     gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,format,W,H);
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,layer);
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Incomplete framebuffer');
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   return t=>{
     gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
     gl.enable(gl.DEPTH_TEST);gl.clearColor(.003,.001,.001,1.);
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     use(metal,t);gl.bindVertexArray(vao);
     gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
     gl.bindVertexArray(null);
     gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
     use(dust,t);gl.drawArrays(gl.POINTS,0,11800);
     gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);
     gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,final);
     gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);
     gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,color);
     gl.generateMipmap(gl.TEXTURE_2D);
   };
 }
 function init(){
   gl.viewport(0,0,W,H);
   const compositor=program(Shaders.plane,Shaders.finish);
   upload(0,Plates.wear,true);
   if(still===null||still%duration<4.14||still%duration>=11.47){
     upload(1,Plates.print,false);upload(2,Plates.arm,false);
   }else{
     placeholder(1);placeholder(2);
   }
   if(still===null||(still%duration>3.46&&still%duration<8.21))upload(3,Plates.relief,true);
   else placeholder(3);
   const scene=(still===null||still%duration>=7.49)?sculpture():null;
   if(!scene)placeholder(4);
   function draw(t){
     if(scene&&t>=7.49)scene(t);
     use(compositor,t);
     gl.drawArrays(gl.TRIANGLES,0,3);
   }
   // No virtual step simulation. The clock helpers can finish advancing without any paint callbacks.
   if(still!==null){draw(still%duration);return}
   function frame(now){
     if(origin.time===null)origin.time=now;
     draw(((now-origin.time)%(1000*duration))*.001);
     raf=requestAnimationFrame(frame);
   }
   raf=requestAnimationFrame(frame);
 }
 function placeholder(i){
   sampler(i,false,false);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 }
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();cancelAnimationFrame(raf)});
 canvas.addEventListener('webglcontextrestored',init);
 init();
})();
