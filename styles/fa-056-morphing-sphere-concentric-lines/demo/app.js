(() => {
  'use strict';

  const { buildMesh, sceneAt, rotation, wrap, clamp } = FormSurface;
  const stage = document.querySelector('.stage');
  let canvas = document.querySelector('.surface');
  const surround = document.querySelector('.surround');
  const shadow = document.querySelector('.soft-shadow');
  const buttons = Array.from(document.querySelectorAll('.forms button'));
  const view = document.querySelector('.view');
  const mesh = buildMesh();
  const size = 0.786;
  const tau = Math.PI * 2;

  function drawSurround() {
    const ctx = surround.getContext('2d');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    surround.width = Math.max(1, Math.round(stage.clientWidth * ratio));
    surround.height = Math.max(1, Math.round(stage.clientHeight * ratio));
    ctx.setTransform(surround.width / 450, 0, 0, surround.height / 800, 0, 0);
    const straw = ctx.createLinearGradient(0, 0, 160, 380);
    straw.addColorStop(0, 'rgba(182,151,77,.145)');
    straw.addColorStop(0.65, 'rgba(194,166,105,.064)');
    straw.addColorStop(1, 'rgba(194,166,105,0)');
    ctx.strokeStyle = straw;
    ctx.lineWidth = 1.35;
    // Cropped rounded-square contours, seen in very low relief in the margin.
    for (let j = 0; j < 8; j++) {
      ctx.beginPath();
      for (let i = 0; i <= 320; i++) {
        const t = tau * i / 320, c = Math.cos(t), s = Math.sin(t);
        const x = (115 + 16 * j) * Math.sign(c) * Math.pow(Math.abs(c), 0.65);
        const y = (150 + 22 * j) * Math.sign(s) * Math.pow(Math.abs(s), 0.65);
        const px = -155 + 0.924 * x - 0.383 * y;
        const py = 37 + 0.383 * x + 0.924 * y + 2 * Math.sin(3 * t);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    const mist = ctx.createLinearGradient(450, 120, 237, 428);
    mist.addColorStop(0, 'rgba(194,157,85,.105)');
    mist.addColorStop(0.55, 'rgba(187,152,90,.062)');
    mist.addColorStop(1, 'rgba(197,174,137,0)');
    ctx.strokeStyle = mist;
    for (let j = 0; j < 8; j++) {
      const radius = 25 + j * 22;
      ctx.lineWidth = 1.05 + 0.16 * Math.cos(j);
      ctx.beginPath();
      ctx.ellipse(414 + j * 0.9, 220 - j, radius, radius * 1.045, -0.3, 0, tau);
      ctx.stroke();
    }

    // A shallow, out-of-focus print in the warm light at the foot of the stage.
    ctx.save();
    ctx.filter = 'blur(' + (1.4 * ratio) + 'px)';
    const glint = ctx.createLinearGradient(140, 0, 390, 0);
    glint.addColorStop(0, 'rgba(86,93,140,0)');
    glint.addColorStop(0.41, 'rgba(86,93,140,.080)');
    glint.addColorStop(0.62, 'rgba(86,93,140,.095)');
    glint.addColorStop(1, 'rgba(86,93,140,0)');
    ctx.strokeStyle = glint;
    for (let j = 0; j < 11; j++) {
      const r = 36 + j * 13.5;
      ctx.lineWidth = 1.4 + j * 0.10;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const t = 2.82 + 3.71 * i / 160;
        const x = 251 + r * Math.cos(t) + 10 * Math.sin(2 * t + 0.11 * j);
        const y = 815 + r * 0.32 * Math.sin(t) - 0.066 * (x - 251) + 3.6 * Math.cos(3 * t);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    const flecks = document.createElement('canvas');
    flecks.width = flecks.height = 128;
    const tile = flecks.getContext('2d');
    const paper = tile.createImageData(128, 128);
    let seed = 56017;
    for (let i = 0; i < paper.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const value = seed >>> 24;
      paper.data[i] = paper.data[i + 1] = paper.data[i + 2] = value;
      paper.data[i + 3] = 5;
    }
    tile.putImageData(paper, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = ctx.createPattern(flecks, 'repeat');
    ctx.fillRect(0, 0, surround.width, surround.height);
  }

  function gpuRenderer(gl) {
    const derivatives = !!gl.getExtension('OES_standard_derivatives');
    const vertexSource = `
      attribute vec3 aSphere, aLobe, aFold, aLobeNormal, aFoldNormal;
      attribute vec4 aPrint;
      uniform vec3 uWeights;
      uniform mat3 uRotation;
      uniform float uLift, uSize;
      varying highp vec3 vRest, vNormal;
      varying highp vec4 vPrint;
      void main() {
        vec3 p = aSphere*uWeights.x + aLobe*uWeights.y + aFold*uWeights.z;
        vec3 n = aSphere*uWeights.x + aLobeNormal*uWeights.y + aFoldNormal*uWeights.z;
        p = uRotation*p;
        vNormal = uRotation*n;
        vRest = aSphere;
        vPrint = aPrint;
        gl_Position = vec4(p.x*uSize, p.y*uSize+uLift, -0.45*p.z, 1.0);
      }`;
    const fragmentSource = (derivatives ? '#extension GL_OES_standard_derivatives : enable\n' : '') + `
      precision highp float;
      varying highp vec3 vRest, vNormal;
      varying highp vec4 vPrint;
      uniform float uPixels;
      float integratedBand(float x, float duty) {
        return floor(x)*duty + min(fract(x), duty);
      }
      void main() {
        vec3 n = normalize(vNormal);
        float phase = vPrint.w + 0.5*dot(vRest, vPrint.xyz);
        phase += 0.008*sin(61.0*vRest.x + 29.0*vRest.z)*sin(49.0*vRest.y);
        float halfWidth = 0.098 + 0.029*sin(0.93*phase + 3.2*vRest.x)
                               + 0.017*sin(4.9*vRest.z - 3.9*vRest.y);
        float span = max(0.032, ` + (derivatives ? 'fwidth(phase)' : '30.0 / (uPixels * max(0.035, abs(n.z)))') + `);
        float q = phase + halfWidth;
        float duty = 2.0 * halfWidth;
        float ink = clamp((integratedBand(q+0.5*span,duty)-integratedBand(q-0.5*span,duty))/span,0.0,1.0);
        float light = clamp(0.50 + 0.50*dot(n, vec3(-0.510,0.607,0.610)),0.0,1.0);
        float rim = pow(1.0-clamp(n.z,0.0,1.0),3.0);
        vec3 body = mix(vec3(0.850,0.855,0.858),vec3(1.000,0.998,0.969),light);
        body = mix(body,vec3(0.984,0.977,0.947),0.31*rim);
        vec3 blue = mix(vec3(0.024,0.061,0.307),vec3(0.076,0.145,0.495),light);
        blue = mix(blue,body,0.085*rim);
        float tooth = sin(dot(vRest,vec3(211.0,143.0,67.0)))*sin(dot(vRest,vec3(-89.0,259.0,173.0)));
        gl_FragColor = vec4(mix(body,blue,ink) + (0.0018+0.003*ink)*tooth,1.0);
      }`;

    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = compile(type, source);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    const attributes = ['aSphere', 'aLobe', 'aFold', 'aLobeNormal', 'aFoldNormal', 'aPrint'];
    attributes.forEach((name, index) => {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, index === 5 ? 4 : 3, gl.FLOAT, false, mesh.stride * 4, index * 12);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);
    const uniform = name => gl.getUniformLocation(program, name);
    const weights = uniform('uWeights'), matrix = uniform('uRotation');
    const lift = uniform('uLift'), pixelCount = uniform('uPixels');
    gl.uniform1f(uniform('uSize'), size);
    return (state, R) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(matrix, false, R);
      gl.uniform3fv(weights, state.weights);
      gl.uniform1f(lift, state.lift);
      gl.uniform1f(pixelCount, canvas.width);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  // The same indexed surface also works in a 2D-only canvas.
  function softwareRenderer(ctx) {
    const { vertices, indices, stride } = mesh;
    const projected = new Float32Array(vertices.length / stride * 6);
    let image, depth;
    return (state, m) => {
      const side = canvas.width;
      if (!image || image.width !== side) {
        image = ctx.createImageData(side, side);
        depth = new Float32Array(side * side);
      }
      image.data.fill(0);
      depth.fill(-Infinity);
      const [w0, w1, w2] = state.weights;
      for (let v = 0, k = 0; v < vertices.length; v += stride, k += 6) {
        const x = w0*vertices[v] + w1*vertices[v+3] + w2*vertices[v+6];
        const y = w0*vertices[v+1] + w1*vertices[v+4] + w2*vertices[v+7];
        const z = w0*vertices[v+2] + w1*vertices[v+5] + w2*vertices[v+8];
        projected[k] = (1+size*(m[0]*x+m[3]*y+m[6]*z))*side/2;
        projected[k+1] = (1-size*(m[1]*x+m[4]*y+m[7]*z)-state.lift)*side/2;
        projected[k+2] = m[2]*x+m[5]*y+m[8]*z;
        const nx = w0*vertices[v] + w1*vertices[v+9] + w2*vertices[v+12];
        const ny = w0*vertices[v+1] + w1*vertices[v+10] + w2*vertices[v+13];
        const nz = w0*vertices[v+2] + w1*vertices[v+11] + w2*vertices[v+14];
        const light = -0.510*(m[0]*nx+m[3]*ny+m[6]*nz) + 0.607*(m[1]*nx+m[4]*ny+m[7]*nz) + 0.610*(m[2]*nx+m[5]*ny+m[8]*nz);
        projected[k+3] = clamp(0.5+0.5*light,0,1);
        projected[k+4] = vertices[v+18];
        projected[k+5] = 0.098+0.029*Math.sin(0.93*vertices[v+18]+3.2*vertices[v])+0.017*Math.sin(4.9*vertices[v+2]-3.9*vertices[v+1]);
      }
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i]*6, b = indices[i+1]*6, c = indices[i+2]*6;
        const ax = projected[a], ay = projected[a+1];
        const bx = projected[b]-ax, by = projected[b+1]-ay;
        const cx = projected[c]-ax, cy = projected[c+1]-ay;
        const area = bx*cy-by*cx;
        if (area >= -0.000001) continue;
        const x0 = Math.max(0, Math.ceil(ax+Math.min(0,bx,cx)-0.5));
        const x1 = Math.min(side-1, Math.floor(ax+Math.max(0,bx,cx)-0.5));
        const y0 = Math.max(0, Math.ceil(ay+Math.min(0,by,cy)-0.5));
        const y1 = Math.min(side-1, Math.floor(ay+Math.max(0,by,cy)-0.5));
        const deltaB = projected[b+4]-projected[a+4], deltaC = projected[c+4]-projected[a+4];
        const span = Math.max(0.032, (Math.abs(deltaB*cy-deltaC*by)+Math.abs(deltaC*bx-deltaB*cx))/-area);
        for (let sy = y0; sy <= y1; sy++) {
          for (let sx = x0; sx <= x1; sx++) {
            const u = ((sx+0.5-ax)*cy-(sy+0.5-ay)*cx)/area;
            const v = ((sy+0.5-ay)*bx-(sx+0.5-ax)*by)/area;
            const w = 1-u-v;
            if (u < -0.00001 || v < -0.00001 || w < -0.00001) continue;
            const pixel = sy*side+sx;
            const z = w*projected[a+2]+u*projected[b+2]+v*projected[c+2];
            if (z < depth[pixel]) continue;
            depth[pixel] = z;
            const half = w*projected[a+5]+u*projected[b+5]+v*projected[c+5];
            const q = projected[a+4]+u*deltaB+v*deltaC+half;
            const lo = q-0.5*span, hi = q+0.5*span, duty = 2*half;
            const ink = clamp(((Math.floor(hi)-Math.floor(lo))*duty+Math.min(hi-Math.floor(hi),duty)-Math.min(lo-Math.floor(lo),duty))/span,0,1);
            const light = w*projected[a+3]+u*projected[b+3]+v*projected[c+3];
            const k = pixel*4, paper = 1-ink;
            image.data[k] = (217+38*light)*paper + (6+13*light)*ink;
            image.data[k+1] = (218+36*light)*paper + (16+21*light)*ink;
            image.data[k+2] = (219+28*light)*paper + (78+48*light)*ink;
            image.data[k+3] = 255;
          }
        }
      }
      ctx.putImageData(image, 0, 0);
    };
  }

  let render, hardware = false;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: true });
  if (gl) {
    try {
      render = gpuRenderer(gl);
      hardware = true;
    } catch {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
    }
  }
  if (!render) render = softwareRenderer(canvas.getContext('2d'));

  const query = new URLSearchParams(location.search);
  const fixedTime = parseFloat(query.get('t'));
  const still = (Number.isFinite(fixedTime) && fixedTime >= 0) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const origin = performance.now();
  let last = origin, offset = 0, previousForm = -1, transition = null;
  let dragYaw = 0, dragPitch = 0, viewYaw = 0, viewGoal = 0;
  let drag = null;

  function current(now) {
    const t = wrap(Math.max(0, now-origin)/1000+offset);
    const state = sceneAt(t);
    if (transition) {
      const p = clamp((now-transition.start)/1000,0,1);
      const k = p*p*(3-2*p);
      const from = transition.from;
      for (let i = 0; i < 3; i++) state.weights[i] = (1-k)*from.weights[i]+k*state.weights[i];
      for (const prop of ['yaw','pitch','roll','lift']) state[prop] = (1-k)*from[prop]+k*state[prop];
      if (p < 0.5) state.active = from.active;
      if (p === 1) transition = null;
    }
    return state;
  }

  function paint(now) {
    const dt = Math.max(0, (now-last)/1000);
    last = now;
    viewYaw += (viewGoal-viewYaw)*(still ? 1 : 1-Math.exp(-5.5*dt));
    const s = current(now);
    render(s, rotation(s.yaw+viewYaw+dragYaw, s.pitch+dragPitch, s.roll));
    const scale = 1 + 0.9*s.lift + 0.065*s.weights[2];
    shadow.style.transform = 'scaleX('+scale+')';
    if (previousForm !== s.active) {
      buttons.forEach((button, i) => {
        if (i === s.active) button.setAttribute('aria-current','true');
        else button.removeAttribute('aria-current');
      });
      previousForm = s.active;
    }
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const side = Math.max(1, Math.min(hardware ? 1600 : 720, Math.round(stage.clientWidth*ratio)));
    if (canvas.width !== side || canvas.height !== side) canvas.width = canvas.height = side;
    drawSurround();
    paint(performance.now());
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  function frame(stamp) {
    paint(stamp);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  view.addEventListener('click', () => {
    viewGoal += tau/3;
    paint(performance.now());
  });
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    const now = performance.now();
    const from = current(now);
    offset = i*4+0.55-(now-origin)/1000;
    transition = still ? null : { from, start: now };
    paint(now);
  }));
  canvas.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: dragYaw, pitch: dragPitch };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const sensitivity = 3.4/canvas.clientWidth;
    dragYaw = drag.yaw+(event.clientX-drag.x)*sensitivity;
    dragPitch = clamp(drag.pitch+(event.clientY-drag.y)*sensitivity,-1.15,1.15);
    paint(performance.now());
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') dragYaw -= 0.15;
    if (event.key === 'ArrowRight') dragYaw += 0.15;
    if (event.key === 'ArrowUp') dragPitch = clamp(dragPitch-0.15,-1.15,1.15);
    if (event.key === 'ArrowDown') dragPitch = clamp(dragPitch+0.15,-1.15,1.15);
    paint(performance.now());
  });
})();
