'use strict';

(() => {
  const canvas=document.getElementById('stage');
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:true,preserveDrawingBuffer:false});
  if(!gl){document.getElementById('notice').hidden=false;return;}

  const LOOP_SECONDS=12;
  const SHOTS=[
    {start:0, build:engineScene, key:[-3.8,5.9,4.3], shadowRadius:4.05},
    {start:4.1, build:wheelScene, key:[-4.2,5.0,-2.9], shadowRadius:5.35},
    {start:8.0, build:panelScene, key:[-3.4,4.4,3.1], shadowRadius:3.85}
  ];
  const shotAt=t=>t<SHOTS[1].start?0:t<SHOTS[2].start?1:2;
  const sceneUniforms=['uModel','uVP','uLightVP','uEye','uKey','uPatina','uPrint','uShadow'];
  const attribs=['aPosition','aNormal','aTint','aSurface','aUV'];

  function program(vs,fs,names,attributes){
    const p=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    attributes.forEach((name,i)=>gl.bindAttribLocation(p,i,name));
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    return {p,uniform:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]))};
  }
  const main=program(GEOMETRY_VERTEX,GEOMETRY_FRAGMENT,sceneUniforms,attribs);
  const shadow=program(SHADOW_VERTEX,SHADOW_FRAGMENT,['uModel','uLightVP'],['aPosition']);
  const post=program(POST_VERTEX,POST_FRAGMENT,['uScene','uPixel','uTime','uFocus','uShot'],['aPosition']);

  function materialTexture(pixels,atlas){
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    if(atlas)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,pixels.size,pixels.size,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels.bytes);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);return tex;
  }
  const patina=materialTexture(foundryTexture(),false);
  const print=materialTexture(engravedAtlas(),true);

  function renderTarget(filter){
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return {tex,fb:gl.createFramebuffer(),depth:gl.createRenderbuffer(),w:0,h:0};
  }
  function resizeTarget(target,w,h){
    gl.bindTexture(gl.TEXTURE_2D,target.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindRenderbuffer(gl.RENDERBUFFER,target.depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target.tex,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,target.depth);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Framebuffer allocation failed');
    target.w=w;target.h=h;
  }

  const lightMap=renderTarget(gl.NEAREST),sceneImage=renderTarget(gl.LINEAR);
  resizeTarget(lightMap,1536,1536);
  const screen=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,screen);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);

  function upload(part){
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    const bytes=part.count*13*4;
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);
    let offset=0;
    for(const chunk of part.chunks){
      const n=Math.min(chunk.length,(bytes-offset)/4);
      gl.bufferSubData(gl.ARRAY_BUFFER,offset,chunk.subarray(0,n));offset+=n*4;
    }
    part.chunks=[];
    return {buffer,count:part.count,move:part.move};
  }
  const scenes=SHOTS.map(shot=>shot.build().map(upload));
  const lightViews=SHOTS.map(shot=>M.product(M.ortho(shot.shadowRadius,.1,23),M.look(V.mul(V.unit(shot.key),10),[0,0,0])));
  const identity=M.eye();
  const ease=t=>t*t*(3-2*t);
  function cameraAt(shot,t){
    if(shot===0){
      const p=ease(t/4.1),vib=Math.sin(t*23)*.003;
      return {eye:[.98-.57*p,.67+.19*p+vib,8.08-.41*p],aim:[-.015+.10*p,.12+.095*p,.12],fov:39.4,focus:7.24-.33*p};
    }
    if(shot===1){
      const p=ease(t/3.9);
      return {eye:[-2.14+.49*p,.78-.30*p,7.06-.23*p],aim:[-.37+.22*p,.045-.115*p,.10],fov:40.2,focus:7.48-.53*p};
    }
    const p=ease(t/4);
    return {eye:[-2.38+.93*p,.90-.56*p,6.58-.52*p],aim:[-.25+.31*p,.21-.095*p,.48],fov:36.5,focus:5.68-.22*p};
  }
  function bindTex(slot,tex){
    gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,tex);
  }
  function meshPass(parts,transforms,shader,lit){
    gl.enableVertexAttribArray(0);
    for(let i=1;i<5;i++){
      if(lit)gl.enableVertexAttribArray(i);else gl.disableVertexAttribArray(i);
    }
    for(let j=0;j<parts.length;j++){
      const part=parts[j];
      gl.uniformMatrix4fv(shader.uniform.uModel,false,transforms[j]);
      gl.bindBuffer(gl.ARRAY_BUFFER,part.buffer);
      gl.vertexAttribPointer(0,3,gl.FLOAT,false,52,0);
      if(lit){
        gl.vertexAttribPointer(1,3,gl.FLOAT,false,52,12);
        gl.vertexAttribPointer(2,3,gl.FLOAT,false,52,24);
        gl.vertexAttribPointer(3,2,gl.FLOAT,false,52,36);
        gl.vertexAttribPointer(4,2,gl.FLOAT,false,52,44);
      }
      gl.drawArrays(gl.TRIANGLES,0,part.count);
    }
  }
  function frameAt(seconds){
    const loop=seconds%LOOP_SECONDS, shot=shotAt(loop), t=loop-SHOTS[shot].start;
    const parts=scenes[shot],models=parts.map(x=>x.move?x.move(t):identity),cam=cameraAt(shot,t);
    const vp=M.product(M.perspective(cam.fov,9/16,.20,30),M.look(cam.eye,cam.aim));
    const density=Math.min(window.devicePixelRatio||1,2);
    const w=Math.min(810,Math.max(9,Math.round(canvas.clientWidth*density/9)*9)), h=w*16/9;
    if(sceneImage.w!==w || sceneImage.h!==h){
      canvas.width=w;canvas.height=h;resizeTarget(sceneImage,w,h);
    }
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.DITHER); // Preserve the three encoded shadow-depth bytes.
    gl.useProgram(shadow.p);gl.bindFramebuffer(gl.FRAMEBUFFER,lightMap.fb);
    gl.viewport(0,0,lightMap.w,lightMap.h);
    gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(shadow.uniform.uLightVP,false,lightViews[shot]);
    meshPass(parts,models,shadow,false);

    gl.useProgram(main.p);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneImage.fb);gl.viewport(0,0,w,h);
    gl.clearColor(.095,.103,.088,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    bindTex(0,patina);bindTex(1,print);bindTex(2,lightMap.tex);
    gl.uniform1i(main.uniform.uPatina,0);gl.uniform1i(main.uniform.uPrint,1);gl.uniform1i(main.uniform.uShadow,2);
    gl.uniformMatrix4fv(main.uniform.uVP,false,vp);gl.uniformMatrix4fv(main.uniform.uLightVP,false,lightViews[shot]);
    gl.uniform3fv(main.uniform.uEye,cam.eye);gl.uniform3fv(main.uniform.uKey,SHOTS[shot].key);
    meshPass(parts,models,main,true);

    gl.disable(gl.DEPTH_TEST);gl.useProgram(post.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    bindTex(0,sceneImage.tex);gl.uniform1i(post.uniform.uScene,0);
    gl.uniform2f(post.uniform.uPixel,1/w,1/h);gl.uniform1f(post.uniform.uTime,loop);
    gl.uniform1f(post.uniform.uFocus,cam.focus);gl.uniform1f(post.uniform.uShot,shot);
    for(let i=1;i<5;i++)gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER,screen);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  // The supplied clocks advance to a requested still in small increments.
  // Avoid rendering their intermediate frames; the movement itself is analytic.
  const raw=(new URLSearchParams(location.search).get('t')||'').trim();
  const requested=parseFloat(raw);
  const still=raw && Number.isFinite(requested) && requested>=0 ? requested :
    !raw && window.matchMedia('(prefers-reduced-motion: reduce)').matches ?
    Number(document.documentElement.dataset.reducedMotionT) : null;
  const epoch=still===null ? performance.now() : 0;
  let last=0;
  function animate(now){
    const elapsed=Math.max(0,(now-epoch)/1000);
    if(still===null || elapsed+.00000001>=still){
      last=still===null ? elapsed : still;
      frameAt(last);
    }
    window.requestAnimationFrame(animate);
  }
  // A frozen frame can still be resized without changing its exposure time.
  window.addEventListener('resize',()=>frameAt(last));
  window.requestAnimationFrame(animate);
})();
