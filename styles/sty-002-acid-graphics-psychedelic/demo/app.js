(() => {
  'use strict';

  const {width, height, bleed, scale} = Pigment;
  const duration = 12;
  const tau = Math.PI * 2;
  const plate = Pigment.makePlate();

  // Print the specimen letters into the material so their ink is transported
  // with the film. The type is the platform's own italic serif.
  function printSpecimen() {
    const strip = document.createElement('canvas');
    strip.width = 194;
    strip.height = 112;
    const g = strip.getContext('2d');
    g.scale(scale, scale);
    g.font = 'italic 55px Georgia, "Times New Roman", serif';
    g.lineWidth = .55;
    g.strokeStyle = '#547a86';
    g.strokeText('Aa', 5, 55);
    const ink = g.createLinearGradient(11, 15, 27, 64);
    ink.addColorStop(0, '#537682');
    ink.addColorStop(.32, '#74868b');
    ink.addColorStop(.47, '#383c51');
    ink.addColorStop(.63, '#a9a0a2');
    ink.addColorStop(.69, '#6d6579');
    ink.addColorStop(1, '#364954');
    g.fillStyle = ink;
    g.fillText('Aa', 5, 55);
    const surface = plate.getContext('2d');
    for (let y = 0; y < strip.height; y++) {
      const pull = 3.5*Math.sin(y*.061)+1.7*Math.sin(y*.113+.9);
      surface.drawImage(strip, 0,y,strip.width,1, (bleed+49)*scale+pull,(bleed+963)*scale+y,strip.width,1);
    }
  }
  printSpecimen();

  let canvas = document.getElementById('film');
  const cols = 72, rows = 128, stride = 5;
  const vertices = new Float32Array((cols+1)*(rows+1)*stride);
  const indices = new Uint16Array(cols*rows*6);
  for (let y=0, i=0; y<=rows; y++) for (let x=0; x<=cols; x++, i+=stride) {
    vertices[i]=2*x/cols-1;
    vertices[i+1]=1-2*y/rows;
  }
  for (let y=0, i=0; y<rows; y++) for (let x=0; x<cols; x++, i+=6) {
    const a=y*(cols+1)+x, b=a+cols+1;
    indices.set([a,b,a+1, a+1,b,b+1],i);
  }

  // Inverse advection on a fixed screen mesh keeps the silhouette seamless.
  // Each vortex decays with distance. All time harmonics are integers.
  const rotors = [
    {x:218,y:194,r:146,bias:.46,swing:1.01,phase:-.65},
    {x:332,y:88,r:76,bias:-.98,swing:.53,phase:1.21},
    {x:336,y:451,r:153,bias:-.37,swing:.94,phase:1.92},
    {x:193,y:606,r:111,bias:.71,swing:.70,phase:-2.07},
    {x:423,y:849,r:164,bias:-.52,swing:1.08,phase:2.75},
    {x:369,y:1011,r:93,bias:.56,swing:.51,phase:-1.09}
  ];
  function transport(phase) {
    for (const rotor of rotors) {
      rotor.turn=rotor.bias+rotor.swing*Math.sin(phase+rotor.phase);
      rotor.cx=rotor.x+11*Math.cos(phase+rotor.phase);
      rotor.cy=rotor.y+16*Math.sin(phase-rotor.phase);
    }
    for (let row=0, at=0; row<=rows; row++) {
      const sy=row*height/rows;
      const longWave=36*Math.sin(phase+.0061*sy);
      for (let col=0; col<=cols; col++, at+=stride) {
        const sx=col*width/cols;
        let x=sx+longWave+13*Math.sin(2*phase-.009*sy+.0021*sx);
        let y=sy+26*Math.cos(phase+.0047*sx)+11*Math.sin(2*phase+.0051*sy);
        let stress=0;
        for (const v of rotors) {
          const dx=x-v.cx, dy=y-v.cy;
          const rr=(dx*dx+dy*dy)/(v.r*v.r);
          if (rr>8) continue;
          const turn=v.turn*Math.exp(-rr), cs=Math.cos(turn), sn=Math.sin(turn);
          x=v.cx+cs*dx-sn*dy;
          y=v.cy+sn*dx+cs*dy;
          stress+=turn*dy/v.r;
        }
        // Finer shears stretch the narrow pore bridges into curved tendrils.
        x+=4.6*Math.sin(.031*y+.007*x+.65*Math.sin(phase))+
          2.2*Math.sin(.051*y-.021*x-.44*Math.cos(phase));
        y+=4.3*Math.sin(.024*x+.014*y+.73*Math.cos(phase));
        vertices[at+2]=(x+bleed)*scale/plate.width;
        vertices[at+3]=(y+bleed)*scale/plate.height;
        vertices[at+4]=1+.072*stress+.018*Math.sin(.006*x+.01*y-phase);
      }
    }
  }

  function webglRenderer(gl) {
    function compile(type, source) {
      const obj=gl.createShader(type);
      gl.shaderSource(obj,source);
      gl.compileShader(obj);
      if (!gl.getShaderParameter(obj,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(obj));
      return obj;
    }
    const precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision ? 'highp' : 'mediump';
    const varyings='varying '+precision+' vec2 uv; varying mediump float light;';
    const vs=compile(gl.VERTEX_SHADER,
      'attribute vec2 pos; attribute vec2 tex; attribute float tilt; '+varyings+
      'void main(){ uv=tex; light=tilt; gl_Position=vec4(pos,0.0,1.0); }');
    const fs=compile(gl.FRAGMENT_SHADER,
      'precision '+precision+' float; uniform sampler2D pigment; '+varyings+
      'void main(){ vec3 c=texture2D(pigment,uv).rgb; gl_FragColor=vec4(c*light,1.0); }');
    const program=gl.createProgram();
    gl.attachShader(program,vs); gl.attachShader(program,fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plate);
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW);
    for (const [name,count,offset] of [['pos',2,0],['tex',2,2],['tilt',1,4]]) {
      const attr=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr,count,gl.FLOAT,false,stride*4,offset*4);
    }
    const topology=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,topology);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    return {
      maxWidth:1080,
      draw() {
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      }
    };
  }

  // The same plate and timed coordinates also work on a software-only canvas.
  function canvasRenderer() {
    const ctx=canvas.getContext('2d',{alpha:false});
    const source=plate.getContext('2d').getImageData(0,0,plate.width,plate.height).data;
    let frame;
    return {
      maxWidth:480,
      draw() {
        const w=canvas.width,h=canvas.height,pw=plate.width,ph=plate.height;
        if (!frame || frame.width!==w || frame.height!==h) frame=ctx.createImageData(w,h);
        const pixels=frame.data;
        for (let y=0; y<h; y++) {
          const my=(y+.5)*rows/h, row=Math.floor(my), fy=my-row;
          for (let col=0; col<cols; col++) {
            const a=(row*(cols+1)+col)*stride+2, b=a+(cols+1)*stride;
            const u=vertices[a]+fy*(vertices[b]-vertices[a]);
            const v=vertices[a+1]+fy*(vertices[b+1]-vertices[a+1]);
            const l=vertices[a+2]+fy*(vertices[b+2]-vertices[a+2]);
            const ur=vertices[a+stride]+fy*(vertices[b+stride]-vertices[a+stride]);
            const vr=vertices[a+stride+1]+fy*(vertices[b+stride+1]-vertices[a+stride+1]);
            const lr=vertices[a+stride+2]+fy*(vertices[b+stride+2]-vertices[a+stride+2]);
            const start=Math.ceil(col*w/cols-.5), end=Math.ceil((col+1)*w/cols-.5);
            for (let x=start; x<end; x++) {
              const fx=(x+.5)*cols/w-col;
              const px=Math.min(pw-1,Math.max(0,Math.floor((u+fx*(ur-u))*pw)));
              const py=Math.min(ph-1,Math.max(0,Math.floor((v+fx*(vr-v))*ph)));
              const s=(py*pw+px)*4, o=(y*w+x)*4, gain=l+fx*(lr-l);
              pixels[o]=source[s]*gain; pixels[o+1]=source[s+1]*gain;
              pixels[o+2]=source[s+2]*gain; pixels[o+3]=255;
            }
          }
        }
        ctx.putImageData(frame,0,0);
      }
    };
  }

  const options={alpha:false,antialias:false,depth:false,stencil:false};
  let renderer;
  function useSoftware() {
    const replacement=canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas=replacement;
    renderer=canvasRenderer();
  }
  const gl=canvas.getContext('webgl',options);
  if (gl && gl.getParameter(gl.MAX_TEXTURE_SIZE)>=Math.max(plate.width,plate.height)) {
    try {
      renderer=webglRenderer(gl);
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        useSoftware();
        paint(lastTime);
      },{once:true});
    } catch {
      useSoftware();
    }
  } else {
    useSoftware();
  }

  const stage=canvas.parentElement;
  const startTime=performance.now();
  let lastTime=0;
  function paint(seconds) {
    const w=Math.max(1,Math.min(renderer.maxWidth,Math.round(stage.clientWidth*(window.devicePixelRatio||1))));
    const h=Math.max(1,Math.round(w*16/9));
    if (canvas.width!==w || canvas.height!==h) {
      canvas.width=w;
      canvas.height=h;
    }
    transport(tau*((seconds%duration)/duration));
    renderer.draw();
  }
  function tick(stamp) {
    lastTime=Math.max(0,(stamp-startTime)/1000);
    paint(lastTime);
    requestAnimationFrame(tick);
  }
  window.addEventListener('resize',()=>paint(lastTime));
  requestAnimationFrame(tick);
})();
