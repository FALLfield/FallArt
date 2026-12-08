'use strict';

const Study = (() => {
  const DURATION = 13.8, TAKE = 4.6;
  const {unit, cross, sub} = Architecture;
  const dot = (a,b) => a.reduce((v,n,i)=>v+n*b[i],0);
  const lerp = (a,b,t) => a+(b-a)*t;
  const mix = (a,b,t) => a.map((x,i)=>lerp(x,b[i],t));
  const descriptions = ['模板孔、悬板与斜切硬影围合的混凝土廊道',
    '从暗门楣下走出，仰视天光中的折面金属柱与开槽铸件',
    '从台阶仰望悬挑楼层、厚重支柱与三层连续深窗'];
  const lights = [
    {sun:unit([-.65,1.02,.71]), at:[0,4,-7.5], span:19},
    {sun:unit([.87,1.00,.56]), at:[0,3,0], span:13},
    {sun:unit([-.67,.98,.74]), at:[-5,5.1,-1], span:26}
  ];

  function shotAt(seconds) {
    const t=seconds%DURATION;
    const index=Math.min(2,Math.floor(t/TAKE)), u=(t-index*TAKE)/TAKE;
    const s=.37*u+.63*u*u*(3-2*u);
    let eye,aim,fov,shift;
    if(index===0) {
      eye=mix([.42,1.61,5.56],[.04,1.77,.38],s);
      aim=mix([-.03,1.82,-9.68],[-.63,2.89,-8.93],s);
      fov=60.5-2.0*s; shift=.23;
    } else if(index===1) {
      // Clear the edge of the reveal before the midpoint of the take.
      const e=1-Math.pow(1-u,2.18);
      eye=mix([1.21,1.56,10.26],[-.41,1.69,5.91],e);
      aim=mix([-.17,3.72,-1.63],[-.04,4.32,-1.50],s);
      fov=54.2+2.0*s; shift=.082;
    } else {
      eye=mix([15.06,1.67,15.41],[8.91,2.64,17.61],s);
      aim=mix([.80,6.53,-1.03],[.10,7.82,-1.01],s);
      fov=58.4-3.5*s; shift=.08;
    }
    return {t,index,eye,aim,fov,shift};
  }

  function lookAt(eye,target) {
    const back=unit(sub(eye,target)), right=unit(cross([0,1,0],back)), up=cross(back,right);
    return {right,up,forward:back.map(x=>-x),matrix:[
      right[0],up[0],back[0],0, right[1],up[1],back[1],0, right[2],up[2],back[2],0,
      -dot(right,eye),-dot(up,eye),-dot(back,eye),1]};
  }
  function multiply(a,b) {
    const result=new Float32Array(16);
    for(let col=0;col<4;col++) for(let row=0;row<4;row++) {
      for(let k=0;k<4;k++) result[col*4+row]+=a[k*4+row]*b[col*4+k];
    }
    return result;
  }
  function sunMatrix(light) {
    const eye=light.at.map((v,i)=>v+light.sun[i]*49);
    const h=light.span, near=.1, far=105;
    return multiply([1/h,0,0,0, 0,1/h,0,0, 0,0,-2/(far-near),0,
      0,0,-(far+near)/(far-near),1],lookAt(eye,light.at).matrix);
  }

  function materialMaps() {
    // The tile contains physical-scale mineral specks, shallow blowholes,
    // shutter fibres and irregular sanding marks in separate channels.
    const size=512, count=size*size;
    const white=new Uint8Array(count), tile=new Uint8Array(count*4);
    let seed=0x36c10b27;
    function random() {
      seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5;
      return (seed>>>0)/4294967296;
    }
    const fibres=Array.from({length:size},()=>random());
    for(let y=0,i=0;y<size;y++) for(let x=0;x<size;x++,i++) {
      white[i]=255*random();
      const r=random();
      tile[i*4]=Math.max(0,Math.min(255,117+(r-.5)*102+(random()-.5)*53));
      tile[i*4+1]=133+(random()-.5)*24;
      tile[i*4+2]=101+58*fibres[(x+Math.floor(1.75*Math.sin(y*.02454)))&511]+(random()-.5)*22;
      tile[i*4+3]=116+random()*26;
    }
    function mark(x,y,channel,value) {
      const idx=4*(((y&511)*size)+(x&511))+channel;
      tile[idx]=Math.max(0,Math.min(255,tile[idx]+value));
    }
    for(let i=0;i<10800;i++) {
      const x=Math.floor(random()*size),y=Math.floor(random()*size);
      const radius=.47+2.85*random()**5, squash=.52+random()*.48;
      const depth=35+random()*108;
      const bounds=Math.ceil(radius+1);
      for(let dy=-bounds;dy<=bounds;dy++) for(let dx=-bounds;dx<=bounds;dx++) {
        const d=Math.hypot(dx/radius,dy/(radius*squash));
        if(d<1.1) mark(x+dx,y+dy,1,-depth*Math.min(1,(1.1-d)*2.4));
        else if(d<1.45&&dy<0) mark(x+dx,y+dy,1,24*(1.45-d)*2.0);
      }
    }
    for(let i=0;i<1220;i++) {
      const r=9+random()*72,cx=random()*size,cy=random()*size;
      const start=random()*6.283, length=6+random()*45, v=(random()-.41)*72;
      for(let j=0;j<length;j+=.8) {
        const a=start+j/r;
        mark(Math.round(cx+r*Math.cos(a)),Math.round(cy+r*Math.sin(a)),3,v);
      }
    }
    return {white,tile};
  }

  function stencil() {
    const atlas=document.createElement('canvas');
    atlas.width=768; atlas.height=192;
    const c=atlas.getContext('2d');
    c.fillStyle='#000'; c.fillRect(0,0,768,192);
    c.fillStyle='#fff';
    for(let i=0;i<3;i++) {
      const x=i*256+9;
      c.font='bold 136px Helvetica, Arial, sans-serif'; c.fillText('0'+(i+1),x,121);
      c.fillRect(x+4,137,159,2);
      c.font='bold 21px monospace'; c.fillText('SECT. '+String.fromCharCode(65+i),x+3,168);
    }
    return atlas;
  }

  function makeRenderer(canvas) {
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,
      stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
    if(!gl) throw new Error('WebGL 2 is required for the architectural plates.');
    function shader(type,source) {
      const sh=gl.createShader(type);
      gl.shaderSource(sh,source); gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    }
    function program(vs,fs) {
      const p=gl.createProgram();
      const v=shader(gl.VERTEX_SHADER,vs),f=shader(gl.FRAGMENT_SHADER,fs);
      gl.attachShader(p,v); gl.attachShader(p,f); gl.linkProgram(p);
      gl.deleteShader(v); gl.deleteShader(f);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const uniforms={};
      for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++) {
        const name=gl.getActiveUniform(p,i).name;
        uniforms[name]=gl.getUniformLocation(p,name);
      }
      return {p,uniforms};
    }
    const depth=program(Shaders.depthVertex,Shaders.depthFragment);
    const main=program(Shaders.vertex,Shaders.fragment);
    const sky=program(Shaders.skyVertex,Shaders.skyFragment);
    const meshes=[Architecture.passage,Architecture.sculpture,Architecture.elevation].map(build=>{
      const data=build(), vao=gl.createVertexArray(), buffer=gl.createBuffer();
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      let offset=0;
      [3,3,2,2].forEach((n,i)=>{
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,offset*4); offset+=n;
      });
      return {vao,count:data.length/10};
    });
    gl.bindVertexArray(null);
    function bindTexture(unit) {
      const texture=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,texture);
      return texture;
    }
    function filtered(repeat) {
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      const wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    const maps=materialMaps();
    bindTexture(0);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,512,512,0,gl.RED,gl.UNSIGNED_BYTE,maps.white);
    filtered(true);
    bindTexture(1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,maps.tile);
    filtered(true);
    bindTexture(2);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stencil());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    filtered(false);
    const shadow=bindTexture(3), shadowSize=2048;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,
      gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    const fb=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error('Incomplete depth framebuffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.useProgram(main.p);
    const u=main.uniforms, k=sky.uniforms;
    gl.uniform1i(u.grains,0); gl.uniform1i(u.substance,1);
    gl.uniform1i(u.stencilAtlas,2); gl.uniform1i(u.shadowDepth,3);
    gl.useProgram(sky.p); gl.uniform1i(k.grains,0);
    const shadows=lights.map(sunMatrix);
    let shadowIndex=-1;
    function geometry(i) {
      gl.bindVertexArray(meshes[i].vao);
      gl.drawArrays(gl.TRIANGLES,0,meshes[i].count);
    }
    return shot=>{
      const width=Math.max(canvas.clientWidth,1),height=Math.max(canvas.clientHeight,1);
      const scale=Math.min(window.devicePixelRatio||1,2.25,1050/width);
      const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
      if(canvas.width!==w||canvas.height!==h) {canvas.width=w; canvas.height=h;}
      const {index,eye,aim,shift}=shot, camera=lookAt(eye,aim);
      if(shadowIndex!==index) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.viewport(0,0,shadowSize,shadowSize);
        gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.0,1.0);
        gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.uniforms.lightMatrix,false,shadows[index]);
        geometry(index);
        gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        shadowIndex=index;
      }
      const tan=Math.tan(shot.fov*Math.PI/360), near=.056, far=145;
      const projection=[h/(w*tan),0,0,0, 0,1/tan,0,0, 0,shift,-(far+near)/(far-near),-1,
        0,0,-2*far*near/(far-near),0];
      gl.viewport(0,0,w,h); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(null); gl.useProgram(sky.p);
      gl.uniform3fv(k.rightDir,camera.right); gl.uniform3fv(k.upDir,camera.up); gl.uniform3fv(k.lookDir,camera.forward);
      gl.uniform3f(k.lens,w/h*tan,tan,shift); gl.uniform2f(k.resolution,w,h);
      gl.uniform1i(k.sceneIndex,index); gl.uniform1f(k.seconds,shot.t);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.useProgram(main.p);
      gl.uniformMatrix4fv(u.cameraMatrix,false,multiply(projection,camera.matrix));
      gl.uniformMatrix4fv(u.lightMatrix,false,shadows[index]);
      gl.uniform3fv(u.eye,eye); gl.uniform3fv(u.sun,lights[index].sun);
      gl.uniform1i(u.sceneIndex,index); gl.uniform2f(u.resolution,w,h);
      geometry(index); gl.bindVertexArray(null);
    };
  }

  // Small axonometric key printed alongside each photographic plate.
  function drawDiagram(canvas,index) {
    const c=canvas.getContext('2d'), faces=[];
    const project=([x,y,z])=>[.90*x-.72*z,.32*x+.43*z-1.12*y];
    function block(x,y,z,w,h,d,tip=1,offset=0) {
      const base=[[0,0],[w,0],[w,d],[0,d]].map(([a,b])=>[a+x,y,b+z]);
      const top=base.map(([a,,b])=>[x+w*.5+(a-x-w*.5)*tip+offset,y+h,z+d*.5+(b-z-d*.5)*tip]);
      const shapes=[[base[1],base[2],top[2],top[1]],[base[2],base[3],top[3],top[2]],top];
      shapes.forEach((points,face)=>{
        const depth=points.reduce((s,p)=>s+p[0]*.75+p[1]*.80+p[2],0)/4;
        faces.push({points:points.map(project),depth,face});
      });
    }
    if(index===0) {
      block(0,0,0,.75,3.15,2.9); block(2.62,0,0,.65,4.1,2.9);
      block(.75,2.02,.30,1.87,.72,1.92); block(-.16,3.17,.74,3.58,.31,1.1);
      block(.17,0,2.9,.34,.77,1.65);
    } else if(index===1) {
      block(-.16,0,-.15,3.1,.17,1.55);
      block(.44,.17,.49,.39,1.07,.4);
      for(let i=0;i<4;i++) {
        block(.35,1.24+i*.91,.40,.57,.46,.57,1.55);
        block(.193,1.70+i*.91,.243,.884,.45,.884,.645);
      }
      block(2.01,.17,.25,.49,2.05,.55);
      for(let i=0;i<3;i++) {
        block(1.81,2.22+i*.58,.14,.94,.19,.71);
        block(1.81,2.41+i*.58,.14,.29,.23,.71);
        block(1.81,2.64+i*.58,.14,.94,.16,.71);
      }
    } else {
      block(-.1,0,-.12,5.25,.18,2.4);
      for(let i=0;i<4;i++) block(.3+i*1.26,.18,.23,.4,1.25,1.21);
      block(0,1.43,-.14,5.17,.23,2.0);
      block(.1,1.66,-.08,4.95,1.10,1.59);
      for(let i=0;i<13;i++) block(i*.40,1.65,1.45,.12,1.12,.40);
      block(0,2.15,-.14,5.17,.09,2); block(0,2.77,-.14,5.17,.22,2.0);
    }
    const xs=faces.flatMap(f=>f.points.map(p=>p[0])),ys=faces.flatMap(f=>f.points.map(p=>p[1]));
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const fit=Math.min(111/(x1-x0),62/(y1-y0));
    c.setTransform(canvas.width/144,0,0,canvas.height/74,0,0);
    c.clearRect(0,0,144,74);
    const px=p=>[81+(p[0]-(x0+x1)*.5)*fit,37+(p[1]-(y0+y1)*.5)*fit];
    faces.sort((a,b)=>a.depth-b.depth);
    for (const f of faces) {
      const p=f.points.map(px);
      c.beginPath(); c.moveTo(...p[0]); p.slice(1).forEach(v=>c.lineTo(...v)); c.closePath();
      c.fillStyle=['#c6c3b7','#e1ded1','#f1eee4'][f.face]; c.fill();
      c.lineWidth=.57; c.strokeStyle='#484a40'; c.stroke();
      if(f.face===0) {
        c.save(); c.clip(); c.beginPath();
        for(let i=-54;i<165;i+=2.8) {c.moveTo(i,74); c.lineTo(i+48,0);}
        c.lineWidth=.35; c.strokeStyle='#8c8b7c'; c.stroke(); c.restore();
      }
    }
    const y=49-index*4;
    c.beginPath(); c.setLineDash([2.8,2.3]); c.moveTo(14,y+7); c.lineTo(140,y-12);
    c.lineWidth=.7; c.strokeStyle='#a84929'; c.stroke(); c.setLineDash([]);
    c.fillStyle='#a84929';
    for(const [x,h] of [[14,y+7],[140,y-12]]) {
      c.beginPath(); c.moveTo(x,h); c.lineTo(x-1.8,h-3.25); c.lineTo(x+1.8,h-3.25); c.fill();
    }
  }

  function start() {
    const canvas=document.getElementById('view'), drawing=document.getElementById('drawing');
    let render=makeRenderer(canvas);
    const number=document.getElementById('number'),section=document.getElementById('section');
    const cursor=document.getElementById('cursor');
    let shown=-1, elapsed=0, lost=false;
    const epoch=performance.now();
    function paint() {
      if(lost) return;
      const shot=shotAt(elapsed), i=shot.index;
      if(shown!==i) {
        shown=i;
        number.textContent='0'+(i+1);
        const letter=String.fromCharCode(65+i);
        section.textContent='SECTION '+letter+'—'+letter;
        canvas.setAttribute('aria-label',descriptions[i]);
        drawDiagram(drawing,i);
      }
      cursor.style.left=(shot.t/DURATION*96)+'%';
      render(shot);
    }
    function frame(stamp) {
      elapsed=Math.max(0,stamp-epoch)/1000;
      paint();
      requestAnimationFrame(frame);
    }
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault(); lost=true;});
    canvas.addEventListener('webglcontextrestored',()=>{render=makeRenderer(canvas); lost=false; paint();});
    window.addEventListener('resize',paint);
    paint(); requestAnimationFrame(frame);
  }
  return { start };
})();
Study.start();
