(() => {
  'use strict';
  const canvas=/** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
  if(!gl){document.getElementById('notice').hidden=false;return;}

  function program(vertex,fragment){
    function compile(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
    const handle=gl.createProgram();
    gl.attachShader(handle,vs);gl.attachShader(handle,fs);gl.linkProgram(handle);
    if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(handle));
    gl.deleteShader(vs);gl.deleteShader(fs);
    /** @type {Record<string, WebGLUniformLocation>} */
    const uniforms={};
    for(let i=0;i<gl.getProgramParameter(handle,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(handle,i).name;
      uniforms[name]=gl.getUniformLocation(handle,name);
    }
    return {handle,uniforms};
  }
  const solid=program(vertexSource,materialFragment);
  const depth=program(shadowVertex,shadowFragment);
  const skyBake=program(fullVertex,skyBakeFragment),sky=program(fullVertex,skyFragment);
  const dust=program(dustVertex,dustFragment);
  const blankVAO=gl.createVertexArray();

  function texture2D(unitIndex,tex){
    gl.activeTexture(gl.TEXTURE0+unitIndex);gl.bindTexture(gl.TEXTURE_2D,tex);
  }
  function textureModes(min,mag,wrap){
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mag);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
  }
  function noiseTile(){
    const size=512,rng=random(26711),pixels=new Uint8Array(size*size*4);
    const grids=[8,16,32,64,128,256].map(n=>({
      n,values:Float32Array.from({length:n*n},()=>rng())
    }));
    function sample(grid,x,y){
      const {n,values}=grid,px=x*n/size,py=y*n/size;
      const xi=Math.floor(px),yi=Math.floor(py),xx=(xi+1)%n,yy=(yi+1)%n;
      let tx=px-xi,ty=py-yi;tx*=tx*(3-2*tx);ty*=ty*(3-2*ty);
      return (values[yi*n+xi]*(1-tx)+values[yi*n+xx]*tx)*(1-ty)
        +(values[yy*n+xi]*(1-tx)+values[yy*n+xx]*tx)*ty;
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      let sum=0,amp=.5;
      for(const grid of grids){sum+=amp*sample(grid,x,y);amp*=.5;}
      const i=(y*size+x)*4;
      pixels[i]=Math.round(255*sum/(1-1/64));
      pixels[i+1]=Math.round(255*sample(grids[0],x,y));
      pixels[i+2]=Math.round(255*sample(grids[2],x,y));
      pixels[i+3]=Math.round(255*rng());
    }
    const tex=gl.createTexture();texture2D(0,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    textureModes(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);
    gl.generateMipmap(gl.TEXTURE_2D);
    const ext=gl.getExtension('EXT_texture_filter_anisotropic');
    if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return tex;
  }
  const noise=noiseTile();
  function bakeSky(index){
    const texture=gl.createTexture(),width=1280,height=768;
    texture2D(2,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    textureModes(gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);
    const dest=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,dest);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    gl.viewport(0,0,width,height);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    gl.bindVertexArray(blankVAO);gl.useProgram(skyBake.handle);
    gl.uniform1i(skyBake.uniforms.uNoise,0);gl.uniform1i(skyBake.uniforms.uShot,index);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(dest);
    return texture;
  }
  function matrixProduct(a,b){
    const result=new Float32Array(16);
    for(let col=0;col<4;col++)for(let row=0;row<4;row++)
      for(let k=0;k<4;k++)result[4*col+row]+=a[k*4+row]*b[col*4+k];
    return result;
  }
  function viewMatrix(eye,right,up,front){
    return [right[0],up[0],-front[0],0,right[1],up[1],-front[1],0,right[2],up[2],-front[2],0,
      -dot(right,eye),-dot(up,eye),dot(front,eye),1];
  }
  function lightMatrix(shot){
    const {sun,focus,shadowSize:s}=shot,eye=add(focus,mul(sun,27));
    const front=mul(sun,-1),right=unit(cross(front,[0,1,0])),up=cross(right,front);
    const near=.1,far=59,ortho=[1/s,0,0,0,0,1/s,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1];
    return matrixProduct(ortho,viewMatrix(eye,right,up,front));
  }
  function upload(index){
    const {vertices,shadowCount}=buildWorld(index),vao=gl.createVertexArray(),buffer=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    const sizes=[3,3,2,1,1],offsets=[0,3,6,8,9];
    sizes.forEach((size,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,40,offsets[i]*4);});
    gl.bindVertexArray(null);
    return {vao,count:vertices.length/10,shadowCount,light:lightMatrix(shots[index]),sky:bakeSky(index)};
  }
  const shadowTex=gl.createTexture(),shadowFbo=gl.createFramebuffer();
  texture2D(1,shadowTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,2048,2048,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  textureModes(gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTex,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const worlds=shots.map((_,i)=>upload(i));

  function castShadows(world){
    gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);gl.viewport(0,0,2048,2048);
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depth.handle);
    gl.uniformMatrix4fv(depth.uniforms.uLight,false,world.light);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.05,1.45);
    gl.bindVertexArray(world.vao);gl.drawArrays(gl.TRIANGLES,0,world.shadowCount);
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }

  const lerp=(a,b,t)=>a+(b-a)*t;
  const between=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
  const lenses=[
    {eye0:[11.8,1.95,13.4],eye1:[10.22,2.14,13.6],aim0:[.35,4.15,.05],aim1:[.25,4.03,.06],fov:51},
    {eye0:[-2.17,1.58,4.68],eye1:[-1.67,1.51,4.43],aim0:[.31,1.45,0],aim1:[.42,1.48,-.02],fov:54},
    {eye0:[.62,1.27,3.56],eye1:[-.03,1.31,3.35],aim0:[.04,1.53,-3.25],aim1:[-.01,1.58,-3.25],fov:57}
  ];
  const duration=shots.reduce((sum,shot)=>sum+shot.duration,0);
  let active=-1,lastTime=0,cssWidth=0,cssHeight=0;
  function resize(){
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(window.devicePixelRatio||1,900/Math.max(rect.width,1),1600/Math.max(rect.height,1));
    cssWidth=Math.max(1,Math.round(rect.width*scale));cssHeight=Math.max(1,Math.round(rect.height*scale));
    if(canvas.width!==cssWidth||canvas.height!==cssHeight){canvas.width=cssWidth;canvas.height=cssHeight;}
  }
  function render(seconds){
    let t=seconds%duration,index=0;
    while(index<shots.length-1&&t>=shots[index].duration){t-=shots[index].duration;index++;}
    const shot=shots[index],lens=lenses[index],world=worlds[index];
    const phase=t/shot.duration;
    // A moving observation point at each cut, with a slight arc in the dolly.
    const u=phase+.045*Math.sin(phase*Math.PI*2);
    const eye=between(lens.eye0,lens.eye1,u),aim=between(lens.aim0,lens.aim1,u);
    eye[2]+=.085*Math.sin(Math.PI*phase);eye[1]+=.017*Math.sin(Math.PI*phase);
    const front=unit(sub(aim,eye)),right=unit(cross(front,[0,1,0])),up=cross(right,front);
    const halfY=Math.tan(lens.fov*Math.PI/360),halfX=halfY*cssWidth/cssHeight;
    const near=.045,far=360;
    const proj=[1/halfX,0,0,0,0,1/halfY,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0];
    const vp=matrixProduct(proj,viewMatrix(eye,right,up,front));
    if(active!==index){castShadows(world);active=index;}
    gl.viewport(0,0,cssWidth,cssHeight);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sky.handle);gl.bindVertexArray(blankVAO);texture2D(2,world.sky);
    let uni=sky.uniforms;
    gl.uniform1i(uni.uSky,2);gl.uniform3fv(uni.uFront,front);gl.uniform3fv(uni.uRight,right);gl.uniform3fv(uni.uUp,up);
    gl.uniform3fv(uni.uAxis,shot.axis);gl.uniform2f(uni.uFov,halfX,halfY);gl.uniform1f(uni.uTime,t);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);gl.useProgram(solid.handle);gl.bindVertexArray(world.vao);
    texture2D(0,noise);texture2D(1,shadowTex);
    uni=solid.uniforms;
    gl.uniformMatrix4fv(uni.uVP,false,vp);gl.uniformMatrix4fv(uni.uLight,false,world.light);
    gl.uniform1i(uni.uNoise,0);gl.uniform1i(uni.uShadow,1);gl.uniform1i(uni.uShot,index);
    gl.uniform1f(uni.uTime,t);gl.uniform3fv(uni.uSun,shot.sun);gl.uniform3fv(uni.uEye,eye);
    gl.drawArrays(gl.TRIANGLES,0,world.count);
    gl.useProgram(dust.handle);gl.bindVertexArray(blankVAO);gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);uni=dust.uniforms;
    gl.uniformMatrix4fv(uni.uVP,false,vp);gl.uniform3fv(uni.uRight,right);gl.uniform3fv(uni.uUp,up);
    gl.uniform1f(uni.uTime,t);gl.uniform1i(uni.uShot,index);gl.uniform1i(uni.uNoise,0);
    gl.drawArrays(gl.TRIANGLES,0,6*128);
    gl.depthMask(true);gl.disable(gl.BLEND);
  }
  resize();
  const start=performance.now();
  function frame(stamp){
    lastTime=Math.max(0,(stamp-start)*.001);
    render(lastTime);requestAnimationFrame(frame);
  }
  window.addEventListener('resize',()=>{resize();render(lastTime);});
  // Each shot is computed from absolute time, so stills need only one draw.
  const timeParam = (new URLSearchParams(location.search).get('t') || '').trim();
  const requested = parseFloat(timeParam);
  const reduced = !timeParam && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ((Number.isFinite(requested) && requested >= 0) || reduced) {
    lastTime = reduced ? Number(document.documentElement.dataset.reducedMotionT) : requested;
    render(lastTime);
  } else {
    requestAnimationFrame(frame);
  }
})();
