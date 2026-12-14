(() => {
  'use strict';
  let canvas=document.querySelector('canvas');
  const raw=(new URLSearchParams(location.search).get('t')||'').trim();
  const fixed=raw?parseFloat(raw):window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ?Number(document.documentElement.dataset.reducedMotionT):NaN;
  const seeking=Number.isFinite(fixed)&&fixed>=0;
  const art=paintCloth();
  const duration=12, cols=60, rows=128, stride=7, pitch=(cols+1)*stride;
  const data=new Float32Array(pitch*(rows+1));
  const {sin,cos,PI}=Math;
  const limit=v=>Math.max(0,Math.min(1,v));
  function smooth(a,b,x) {const v=limit((x-a)/(b-a)); return v*v*(3-2*v);}
  // All forces are functions of absolute time. Successive transverse shears
  // keep the cloth continuous even when the pulling direction reverses.
  function tension(t) {
    const pull=smooth(.6,6,t)-smooth(6,8.65,t)
      -.125*(smooth(7.35,8.65,t)-smooth(8.65,9.65,t));
    const wave=(smooth(.6,3.9,t)-smooth(3.9,6,t))*.8
      -(smooth(6,7.38,t)-smooth(7.38,8.9,t))*.66;
    const second=smooth(7.58,10.8,t)-smooth(10.8,12,t);
    const split=smooth(8.12,10.8,t)-smooth(10.8,11.96,t);
    return {pull,wave,second,split};
  }
  function stretch(t) {
    const {pull:a,wave:r,second:b,split:d}=tension(t);
    let index=0;
    for(let j=0;j<=rows;j++){
      const y=j*1600/rows, vy=y/1600, mid=sin(PI*vy);
      for(let i=0;i<=cols;i++){
        const x=i*900/cols, vx=x/900, f=sin(PI*vx);
        const v=y+a*(65*sin((x-402)*.0062+(y-740)*.00175)-29*cos((y-50)*.0075))
          +r*49*cos(x*.0076-y*.0041)*(.23+.77*mid)
          -b*(65*cos((x-400)*.005+(y-625)*.0014)-20*sin(y*.0068))*(.5+.5*mid);
        const u=x-a*(147*cos((v-398)*.00614)*(.56+.44*f)
          +25*cos((v-786)*.01+(x-440)*.004)*f*mid)
          -r*65*sin(v*.0083+x*.0027)*(.28+.72*f)
          +b*((67+55*cos((v-600)*.0048))*(.23+.77*f)+29*sin(v*.008+x*.002)*mid);
        // A second, differently pinned impression in the same material space.
        const v2=y+d*(49+51*sin(x*.006-y*.003))*smooth(10,350,y);
        const u2=x-d*(120+47*sin((v2-35)*.006))*(1-.88*smooth(630,935,x));
        const light=1+.062*a*sin(.007*v+.004*x)+.044*b*cos(.009*v-.006*x)+.025*r*cos(.017*u);
        data[index++]=2*vx-1; data[index++]=1-2*vy;
        data[index++]=u; data[index++]=v;
        data[index++]=u2; data[index++]=v2;
        data[index++]=light;
      }
    }
    return .74*d;
  }

  function gpu(gl) {
    const vertex=`
      attribute vec2 xy;
      attribute vec2 front;
      attribute vec2 rear;
      attribute float light;
      varying vec2 uv;
      varying vec2 back;
      varying float shade;
      void main() {
        gl_Position=vec4(xy,0.,1.);
        uv=front; back=rear; shade=light;
      }`;
    const fragment=`
      precision highp float;
      varying vec2 uv;
      varying vec2 back;
      varying float shade;
      uniform sampler2D water;
      uniform sampler2D pigment;
      uniform sampler2D stones;
      uniform float echo;
      uniform float phase;
      const vec2 size=vec2(900.,1600.);
      void main(){
        vec3 rgb=texture2D(water,(uv+vec2(250.,220.))/vec2(1400.,2040.)).rgb;
        if(echo>0.){
          vec4 g=texture2D(pigment,back/size);
          vec3 tint=g.rgb*vec3(.70,.87,.98)+vec3(.027,.051,.064)*g.a;
          rgb=rgb*(1.-echo*g.a)+echo*tint;
        }
        vec4 f=texture2D(pigment,uv/size);
        rgb=rgb*(1.-f.a)+f.rgb;
        float cut=texture2D(stones,uv/size).a;
        float angle=phase*3.+.092*uv.x+.051*uv.y+1.7*sin(phase*2.+.036*uv.y);
        float flash=pow(.5+.5*cos(angle),9.)*cut*(.8+2.4*echo);
        gl_FragColor=vec4(rgb*shade+vec3(.61,.77,.84)*flash,1.);
      }`;
    const program=gl.createProgram();
    for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const sh=gl.createShader(kind);
      gl.shaderSource(sh,code); gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.viewport(0,0,canvas.width,canvas.height);
    const vertices=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    for(const [name,len,offset] of [['xy',2,0],['front',2,2],['rear',2,4],['light',1,6]]) {
      const attr=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr,len,gl.FLOAT,false,stride*4,offset*4);
    }
    const indices=new Uint16Array(cols*rows*6);
    let k=0;
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      const p=j*(cols+1)+i;
      indices.set([p,p+1,p+cols+1,p+1,p+cols+2,p+cols+1],k); k+=6;
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    [art.sea,art.dancer,art.flashes].forEach((img,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.uniform1i(gl.getUniformLocation(program,['water','pigment','stones'][i]),i);
    });
    if(gl.getError()!==gl.NO_ERROR) throw Error('Texture upload');
    const h=gl.getUniformLocation(program,'echo'),s=gl.getUniformLocation(program,'phase');
    return (echo,phase)=>{
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
      gl.uniform1f(h,echo); gl.uniform1f(s,phase);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
  }

  // A software rasterizer for headless and GPU-disabled browsers. Step through
  // each scanline in the same parameter grid, using the cached pigment layers.
  function software() {
    // A frozen frame can use the full 9:16 backing store without slowing playback.
    const w=canvas.width=seeking?1080:720, h=canvas.height=seeking?1920:1280;
    const ctx=canvas.getContext('2d',{alpha:false});
    const pixels=el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data;
    const sea=pixels(art.sea),ink=pixels(art.dancer),stone=pixels(art.flashes);
    const frame=ctx.createImageData(w,h),dst=frame.data;
    const n=w/cols,m=h/rows,scan=new Float32Array(pitch);
    return (echo,phase)=>{
      let p=0;
      for(let y=0;y<h;y++){
        const row=Math.floor(y/m)*pitch,t=(y%m+.5)/m;
        for(let q=0;q<pitch;q++) scan[q]=data[row+q]*(1-t)+data[row+pitch+q]*t;
        for(let i=0;i<cols;i++){
          const l=i*stride+2,r=l+stride;
          const dx=(scan[r]-scan[l])/n,dy=(scan[r+1]-scan[l+1])/n;
          const ex=(scan[r+2]-scan[l+2])/n,ey=(scan[r+3]-scan[l+3])/n;
          const ds=(scan[r+4]-scan[l+4])/n;
          let x=scan[l]+dx*.5,v=scan[l+1]+dy*.5,bx=scan[l+2]+ex*.5,by=scan[l+3]+ey*.5,light=scan[l+4]+ds*.5;
          for(let j=0;j<n;j++,x+=dx,v+=dy,bx+=ex,by+=ey,light+=ds){
            const z=(((v+220)|0)*1400+((x+250)|0))*4;
            let red=sea[z], green=sea[z+1], blue=sea[z+2];
            if(echo && bx>=0 && bx<900 && by>=0 && by<1600){
              const s=(((by*1.5)|0)*1350+((bx*1.5)|0))*4, a=echo*ink[s+3]/255;
              red+=(ink[s]*.70+6.89-red)*a;
              green+=(ink[s+1]*.87+13.01-green)*a;
              blue+=(ink[s+2]*.98+16.32-blue)*a;
            }
            let flash=0;
            if(x>=0 && x<900 && v>=0 && v<1600){
              const s=(((v*1.5)|0)*1350+((x*1.5)|0))*4,a=ink[s+3]/255;
              red+=(ink[s]-red)*a; green+=(ink[s+1]-green)*a; blue+=(ink[s+2]-blue)*a;
              const cut=stone[((v|0)*900+(x|0))*4+3];
              if(cut) flash=(.5+.5*cos(phase*3+.092*x+.051*v+1.7*sin(phase*2+.036*v)))**9*cut*(.8+2.4*echo);
            }
            dst[p++]=red*light+.61*flash; dst[p++]=green*light+.77*flash;
            dst[p++]=blue*light+.84*flash; dst[p++]=255;
          }
        }
      }
      ctx.putImageData(frame,0,0);
    };
  }

  let render;
  function fallback() {
    const replacement=canvas.cloneNode(false);
    canvas.replaceWith(replacement); canvas=replacement;
    render=software();
  }
  let gl;
  try {
    gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
    render=gl?gpu(gl):software();
  } catch(e) { fallback(); }
  let last=0;
  function draw(seconds) {
    last=seconds;
    const t=seconds%duration;
    render(stretch(t),t*2*PI/duration);
  }
  if(gl) gl.canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    if(canvas===event.target){ fallback(); draw(last); }
  });

  // Show the requested pose immediately, even while the virtual clock is
  // stepping. Reconcile with its final rAF timestamp without painting the steps.
  const start=performance.now();
  function frame(ms) {
    if(seeking && ms<fixed*1000) {requestAnimationFrame(frame); return;}
    draw(seeking?ms/1000:Math.max(0,ms-start)/1000);
    if(!seeking) requestAnimationFrame(frame);
  }
  draw(seeking?fixed:0);
  requestAnimationFrame(frame);
})();
