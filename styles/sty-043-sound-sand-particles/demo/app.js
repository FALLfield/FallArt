'use strict';

(() => {
  const TAU = Math.PI * 2;
  const DURATION = 12;
  const WIDTH = 630;
  const HEIGHT = 1120;
  const EYE_X = 0.535;
  const EYE_Y = 0.448;
  const SEED = 43019;
  const PARTICLES = 1800;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function generator(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  // A small, periodic noise lattice is shared by the clay, mineral deposits and dust.
  const lattice = new Float32Array(256 * 256);
  const seedNoise = generator(SEED);
  for (let i = 0; i < lattice.length; i++) lattice[i] = seedNoise() * 2 - 1;
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const row = (iy & 255) << 8, next = ((iy + 1) & 255) << 8;
    const a = ix & 255, b = (ix + 1) & 255;
    return mix(mix(lattice[row + a], lattice[row + b], fx),
               mix(lattice[next + a], lattice[next + b], fx), fy);
  }
  function strataNoise(x, y) {
    return noise(x, y) * 0.57 + noise(x * 2.08 + 31, y * 2.08) * 0.28
      + noise(x * 4.23, y * 4.23 + 12) * 0.15;
  }

  function drawSamples() {
    const pigments = {clay: [150, 79, 55], sand: [187, 160, 122], ash: [64, 63, 57]};
    document.querySelectorAll('.sample').forEach((canvas, index) => {
      const ctx = canvas.getContext('2d');
      const {width: w, height: h} = canvas;
      const image = ctx.createImageData(w, h);
      const color = pigments[canvas.dataset.material];
      const random = generator(SEED + index);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const k = (y * w + x) * 4;
          const n = strataNoise(x * 0.055, y * 0.075 + index * 9);
          const gravel = random();
          const bedding = Math.sin(y * 0.18 + x * 0.046 + 4 * n);
          const light = 0.98 + n * 0.30 + bedding * 0.042 + (gravel - 0.5) * 0.35;
          const fleck = gravel > 0.96 ? 29 : 0;
          for (let c = 0; c < 3; c++) image.data[k + c] = color[c] * light + fleck;
          image.data[k + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
    });
  }

  // First bake a height field in specimen-width units. Its broad folds, slip faces,
  // millimetric laminae and granular roughness are shaded together under raking light.
  function makeBed() {
    const w = WIDTH, h = HEIGHT, count = w * h;
    const bed = document.createElement('canvas');
    bed.width = w; bed.height = h;
    const ctx = bed.getContext('2d', {alpha: false});
    const pixels = ctx.createImageData(w, h);
    const height = new Float32Array(count);
    const sand = new Uint8Array(count);
    const coal = new Uint8Array(count);
    const occlusion = new Uint8Array(count);
    const random = generator(SEED + 11);
    for (let j = 0; j < h; j++) {
      const y = (j - EYE_Y * h) / w;
      for (let i = 0; i < w; i++) {
        const k = j * w + i, x = i / w - EYE_X;
        const broad = strataNoise(x * 3.7 + 14, y * 3.7 + 61);
        const fold = strataNoise(x * 6.8 - 11, y * 6.8 + 23);
        const grains = noise(x * 123 + 5, y * 123 + 30);
        // Tilt and shear the standing-wave basin, then erode its regular contour.
        const u = (0.89 * x - 0.46 * y) * 0.81 + 0.070 * broad;
        const v = (0.46 * x + 0.89 * y) * 1.19 + 0.047 * fold;
        const angle = Math.atan2(v, u);
        const radius = Math.sqrt(u * u + v * v);
        const grow = smooth(0.025, 0.34, radius);
        const r = radius + grow * (0.028 * Math.sin(3 * angle + 6 * radius)
          + 0.014 * Math.sin(5 * angle - 4 * radius) + 0.019 * fold);
        const p = TAU * (6.35 * r + 0.8 * r * r) + angle
          + 0.85 * Math.sin(12 * r - 2 * angle) * grow + 0.27 * fold;
        const ridge = 0.5 + 0.5 * Math.cos(p + 0.59 * Math.sin(p));
        const lip = ridge * ridge;
        const pocket = Math.exp(-radius * radius / 0.011);
        const finePhase = 4 * p + 1.55 * fold + 0.42 * Math.sin(35 * r);
        const lamina = 0.5 + 0.5 * Math.cos(finePhase);
        const striation = Math.cos(10 * p + 3.4 * fold + 0.5 * grains);
        const erosion = strataNoise(x * 42 + 63, y * 42 + 11);
        const waveWeight = smooth(0.012, 0.095, radius) * (0.88 + 0.19 * broad);
        // Two intersecting hairline fissures run through the cohesive part of the bed.
        const splitX = 0.30 + 0.37 * y + 0.036 * noise(71, y * 15)
          + 0.008 * noise(14, y * 52) + 0.002 * noise(0, y * 200);
        const branchX = splitX + (y + 0.17) * 0.64 + 0.017 * noise(31, y * 35);
        const branch = Math.abs(x - branchX) + Math.max(0, -0.17 - y);
        const seamDistance = Math.min(Math.abs(x - splitX), branch);
        const fissure = (1 - smooth(0.0004, 0.0043, seamDistance))
          * smooth(0.8, 0.15, ridge) * smooth(-0.1, 0.18, x + 0.2 * y);
        const relief = lip * (0.037 + 0.013 * Math.sin(angle + 0.4) + 0.014 * broad)
          + (0.0029 * lamina * lamina + 0.0007 * striation) * (0.65 + ridge);
        height[k] = waveWeight * relief - 0.066 * pocket + 0.025 * broad
          + 0.006 * fold + 0.0025 * erosion + grains * 0.00045 - fissure * 0.009;
        const mineral = 0.03 + 0.60 * ridge + 0.21 * Math.cos(19 * r - angle + fold)
          + 0.22 * broad + 0.15 * erosion + 0.09 * lamina;
        sand[k] = 255 * smooth(0.07, 0.86, mineral);
        const oxideBand = 0.37 - 0.37 * ridge + 0.28 * Math.cos(13.3 * r + angle + 1.7)
          + 0.40 * broad + 0.32 * pocket + 0.14 * fold;
        coal[k] = 255 * smooth(0.17, 0.72, oxideBand);
        occlusion[k] = 255 * clamp(0.39 * pocket + 0.62 * fissure, 0, 0.94);
      }
    }

    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = j * w + i, z = height[k];
        const dx = (height[j * w + Math.min(w - 1, i + 1)] - height[j * w + Math.max(0, i - 1)]) * w * 0.5;
        const dy = (height[Math.min(h - 1, j + 1) * w + i] - height[Math.max(0, j - 1) * w + i]) * w * 0.5;
        const normalLength = Math.sqrt(dx * dx + dy * dy + 1);
        const sun = Math.max(0, (0.80 * dx + 0.42 * dy + 0.43) / normalLength);
        // A shallow ray along the bed casts the lip's shadow into the next trough.
        let blocker = 0;
        for (let step = 3; step <= 96; step *= 2) {
          const sx = Math.max(0, i - step), sy = Math.max(0, j - Math.round(step * 0.525));
          blocker = Math.max(blocker, height[sy * w + sx] - z - step * 0.53 / w);
        }
        const shade = 1 - 0.76 * smooth(0.0003, 0.012, blocker);
        const grit = random();
        const pepper = 0.83 + 0.31 * grit + (grit > 0.955 ? 0.24 : 0) - (grit < 0.065 ? 0.20 : 0);
        const edge = Math.pow((i / w - 0.48) * 1.4, 2) + Math.pow((j / h - 0.45) * 1.3, 2);
        const light = (0.38 + 1.12 * sun * shade) * (1 - occlusion[k] / 255) * (1 - 0.17 * edge) * pepper;
        const s = sand[k] / 255, c = coal[k] / 255;
        const red = mix(mix(160, 217, s), 61, c), green = mix(mix(81, 174, s), 49, c);
        const blue = mix(mix(48, 123, s), 42, c);
        const at = 4 * k;
        pixels.data[at] = red * light + 6;
        pixels.data[at + 1] = green * light + 5;
        pixels.data[at + 2] = blue * light + 4;
        pixels.data[at + 3] = 255;
      }
    }

    // Individual chips borrow their local mineral colour; each has a contact shadow
    // and a sunward facet. Larger chips collect on the shallower sandy slopes.
    for (let n = 0; n < 42000; n++) {
      const x = 2 + Math.floor(random() * (w - 5)), y = 2 + Math.floor(random() * (h - 5));
      const k = y * w + x;
      const size = random() < 0.047 && sand[k] > 84 ? 2 : 1;
      const warm = 0.14 + 0.81 * random();
      const core = 0.73 + random() * 0.56;
      for (let c = 0; c < 3; c++) {
        const at = k * 4 + c, local = pixels.data[at];
        const shadow = at + 4 * (w + size);
        pixels.data[shadow] *= 0.62;
        pixels.data[at] = local * core + (c === 2 ? 22 : 34) * warm;
        if (size === 2) {
          pixels.data[at + 4] = local * 0.84;
          pixels.data[at - 4 * w] = local * 1.17 + 22 * warm;
          pixels.data[at + 4 * w] = local * 0.70;
        }
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return {texture: bed, deposits: sand, colors: pixels.data};
  }

  const vertexSource = `
    attribute vec2 corner;
    varying vec2 uv;
    void main() {
      uv = vec2(corner.x * 0.5 + 0.5, 0.5 - corner.y * 0.5);
      gl_Position = vec4(corner, 0., 1.);
    }`;
  const fragmentSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 uv;
    uniform sampler2D bed;
    uniform float phase;
    uniform float pressure;
    uniform vec2 eye;
    float hash(vec2 p) {
      p = fract(p * vec2(0.1031, 0.1030));
      p += dot(p, p.yx + 19.19);
      return fract((p.x + p.y) * p.x);
    }
    float noise2(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
    }
    void main() {
      vec2 p = (uv-eye) * vec2(1.0, 1.777778);
      float r = length(p);
      vec2 radial = p / max(0.001,r);
      float pull = exp(-2.8*r);
      float twist = pull * (0.155*sin(phase-4.0*r) + 0.065*sin(phase*2.0+8.0*r));
      p = mat2(cos(twist),sin(twist),-sin(twist),cos(twist)) * p;
      float lobe = radial.x*radial.x-radial.y*radial.y;
      float compression = 0.019*sin(phase-16.0*r+2.0*lobe) * (0.4+0.6*pressure);
      p += radial * pull * (compression + 0.026*pressure);
      p.x += 0.012*sin(phase+5.0*p.y)*sin(3.0*p.y);
      vec2 st = eye + 0.938 * p / vec2(1.0,1.777778);
      vec3 earth = texture2D(bed,st).rgb;
      // A diffuse, low-contrast dust veil follows the crest as the bed releases.
      vec2 drift = vec2(sin(phase),cos(phase));
      vec2 air = p*7.0 + drift*0.48;
      float eddy = noise2(air + 2.3*noise2(air*0.64+drift));
      float dust = eddy*0.65+0.35*noise2(air*2.6+eddy);
      float veil = 0.17 * smoothstep(0.45,0.87,dust) * (0.5-0.5*sin(phase));
      earth = mix(earth,vec3(0.69,0.47,0.31),veil);
      gl_FragColor = vec4(earth,1.0);
    }`;

  function makeRenderer(bed) {
    let canvas = $('terrain');
    const gl = canvas.getContext('webgl', {alpha: false, antialias: false, depth: false, stencil: false});
    if (gl) {
      try {
        function compile(type, source) {
          const shader = gl.createShader(type);
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
          return shader;
        }
        const program = gl.createProgram();
        gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
        gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
        const corner = gl.getAttribLocation(program, 'corner');
        gl.enableVertexAttribArray(corner);
        gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bed);
        gl.uniform1i(gl.getUniformLocation(program, 'bed'), 0);
        gl.uniform2f(gl.getUniformLocation(program, 'eye'), EYE_X, EYE_Y);
        const phaseLocation = gl.getUniformLocation(program, 'phase');
        const pressureLocation = gl.getUniformLocation(program, 'pressure');
        canvas.addEventListener('webglcontextlost', (event) => {
          event.preventDefault();
          const replacement = canvas.cloneNode(false);
          canvas.replaceWith(replacement);
          drawTerrain = makeFlatRenderer(replacement, bed);
          resize();
        }, {once: true});
        return (phase, pressure) => {
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.uniform1f(phaseLocation, phase);
          gl.uniform1f(pressureLocation, pressure);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
      } catch (error) {
        console.warn('Using the canvas terrain renderer.', error);
        const replacement = canvas.cloneNode(false);
        canvas.replaceWith(replacement);
        canvas = replacement;
      }
    }
    return makeFlatRenderer(canvas, bed);
  }

  function makeFlatRenderer(canvas, bed) {
    const ctx = canvas.getContext('2d', {alpha: false});
    return (phase, pressure) => {
      const w = canvas.width, h = canvas.height;
      const scale = (1.045 + 0.026 * pressure) * w / bed.width;
      const strip = 4;
      for (let y = 0; y < h; y += strip) {
        const at = y / h;
        const dx = w * 0.010 * Math.sin(phase + 7 * at) * Math.cos(3 * at);
        const dy = 0.004 * bed.height * Math.cos(phase - at * 8);
        const sy = (bed.height - h / scale) * EYE_Y + y / scale + dy;
        ctx.drawImage(bed, (bed.width - w / scale) * 0.5 + dx / scale, sy,
          w / scale, strip / scale, 0, y, w, strip);
      }
    };
  }

  // Each loose grain samples a nearby deposit on the baked bed. Convergence is
  // spatially local, so the ridges retain granular variation at peak resonance.
  function seedGrains(bed) {
    const random = generator(SEED + 29), grains = [];
    for (let i = 0; i < PARTICLES; i++) {
      const x = random(), y = random();
      const vx = x - EYE_X, vy = (y - EYE_Y) * HEIGHT / WIDTH;
      const r = Math.max(0.001, Math.hypot(vx, vy));
      let target = 0, best = -Infinity;
      for (let s = -9; s <= 9; s++) {
        const distance = s * 0.006;
        const ix = clamp(Math.round((x + distance * vx / r) * WIDTH), 0, WIDTH - 1);
        const iy = clamp(Math.round(y * HEIGHT + distance * vy / r * WIDTH), 0, HEIGHT - 1);
        const score = bed.deposits[iy * WIDTH + ix] - 1.7 * Math.abs(s);
        if (score > best) { best = score; target = distance; }
      }
      const at = (Math.floor(y * HEIGHT) * WIDTH + Math.floor(x * WIDTH)) * 4;
      const light = 1.02 + 0.44 * random(), lift = 6 + 18 * random();
      const color = [0, 1, 2].map(c => Math.min(255, Math.round(bed.colors[at + c] * light + lift)));
      grains.push({vx, vy, r, target, phase: random() * TAU, size: 0.0008 + 0.0028 * random() ** 3,
        mobility: 0.4 + 0.6 * random(), color: `rgb(${color.join(',')})`});
    }
    return grains;
  }
  const grainCanvas = $('grains'), grainCtx = grainCanvas.getContext('2d');
  let motes = [];
  function drawGrains(phase, pressure) {
    const w = grainCanvas.width, h = grainCanvas.height;
    grainCtx.clearRect(0, 0, w, h);
    for (const g of motes) {
      const drift = Math.sin(phase + g.phase);
      const distance = g.r + pressure * g.target + 0.0035 * drift * g.mobility;
      const twist = -Math.exp(-2.8 * g.r) * (0.155 * Math.sin(phase - 4 * g.r)
        + 0.065 * Math.sin(2 * phase + 8 * g.r)) + 0.023 * g.mobility * drift;
      const scale = distance / (g.r * 0.938), c = Math.cos(twist), s = Math.sin(twist);
      const x = (EYE_X + (g.vx * c - g.vy * s) * scale) * w;
      const y = EYE_Y * h + (g.vy * c + g.vx * s) * scale * w;
      const size = Math.max(0.65, g.size * w);
      if (g.size > 0.0023) {
        grainCtx.fillStyle = 'rgba(29,17,11,0.37)';
        grainCtx.fillRect(x + size * 0.8, y + size * 0.6, size * 1.2, size * 0.72);
      }
      grainCtx.fillStyle = g.color;
      grainCtx.fillRect(x, y, size, size * 0.78);
    }
  }

  function pressureAt(t) { return 0.5 - 0.5 * Math.cos(TAU * t / DURATION); }
  function frequencyAt(t) { return 72 + 12 * pressureAt(t); }
  // Integrating 78 - 6*cos(2πt/12) makes the carrier phase close at 936 cycles.
  // Both sidebands also end on whole cycles, including when sampling before t=0.
  function signalAt(t) {
    const phase = TAU * 78 * t - 6 * DURATION * Math.sin(TAU * t / DURATION);
    const side = TAU * 12 * t;
    return (Math.sin(phase) + 0.48 * Math.sin(phase + side) + 0.21 * Math.sin(phase - side))
      * (0.73 + 0.27 * pressureAt(t)) / 1.69;
  }
  const wave = $('wave'), scope = wave.getContext('2d');
  function drawSignal(t) {
    const w = wave.width, h = wave.height;
    scope.clearRect(0, 0, w, h);
    scope.strokeStyle = '#373933'; scope.lineWidth = 1;
    scope.beginPath();
    for (let i = 0; i <= 8; i++) {
      const x = 0.5 + Math.round(i * (w - 1) / 8);
      scope.moveTo(x, 0); scope.lineTo(x, h);
    }
    for (let i = 0; i <= 4; i++) {
      const y = 0.5 + Math.round(i * (h - 1) / 4);
      scope.moveTo(0, y); scope.lineTo(w, y);
    }
    scope.stroke();
    scope.strokeStyle = '#c99671'; scope.lineWidth = 2;
    scope.beginPath();
    for (let x = 0; x <= w; x++) {
      const sample = signalAt(t - 0.1 + x / w * 0.1);
      const y = h * (0.5 - 0.47 * sample);
      if (x === 0) scope.moveTo(x, y); else scope.lineTo(x, y);
    }
    scope.stroke();
  }

  const phases = Array.from(document.querySelectorAll('.phase'));
  const seek = $('seek');
  let playing = true, scrubbing = false, visible = !document.hidden;
  let position = 0, anchor = 0, lastPaint = -Infinity, frameHandle = 0;
  let currentPhase = -1, drawTerrain = null, expanded = false;
  let audioCtx = null, soundBuffer = null, voice = null, soundEnabled = false;
  const running = () => playing && visible && !scrubbing;
  const playhead = (now = performance.now()) => running() ? (position + (now - anchor) / 1000) % DURATION : position;

  function stopVoice() {
    if (!voice) return;
    const now = audioCtx.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0, now, 0.006);
    voice.source.stop(now + 0.04);
    voice = null;
  }
  function syncVoice() {
    stopVoice();
    if (!soundEnabled || !audioCtx || audioCtx.state !== 'running' || !running()) return;
    const source = audioCtx.createBufferSource(), gain = audioCtx.createGain();
    source.buffer = soundBuffer; source.loop = true;
    gain.gain.value = 0;
    source.connect(gain); gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    source.start(now, playhead() % DURATION);
    gain.gain.setTargetAtTime(0.13, now, 0.009);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    voice = {source, gain};
  }
  async function toggleSound() {
    const button = $('sound');
    button.disabled = true;
    try {
      if (!soundEnabled) {
        if (!audioCtx) {
          const Audio = window.AudioContext || window.webkitAudioContext;
          audioCtx = new Audio();
          const rate = 24000;
          soundBuffer = audioCtx.createBuffer(1, DURATION * rate, rate);
          const channel = soundBuffer.getChannelData(0);
          for (let i = 0; i < channel.length; i++) channel[i] = signalAt(i / rate);
        }
        await audioCtx.resume();
      }
      soundEnabled = !soundEnabled;
      syncVoice();
      button.setAttribute('aria-pressed', String(soundEnabled));
      button.setAttribute('aria-label', soundEnabled ? 'Mute sound' : 'Enable sound');
      $('sound-label').textContent = soundEnabled ? 'Sound on' : 'Sound off';
    } catch {
      soundEnabled = false;
      $('sound-label').textContent = 'Audio unavailable';
      button.setAttribute('aria-label', 'Audio unavailable');
      button.disabled = true;
      return;
    }
    button.disabled = false;
  }

  function render(now = performance.now()) {
    if (!drawTerrain) return;
    const t = playhead(now), phase = TAU * t / DURATION;
    drawTerrain(phase, pressureAt(t));
    drawGrains(phase, pressureAt(t));
    if (wave.offsetWidth) drawSignal(t);
    $('hz').textContent = frequencyAt(t).toFixed(1);
    $('clock').textContent = '00:' + String(Math.floor(t)).padStart(2, '0');
    seek.value = String(t);
    seek.style.setProperty('--progress', (100 * t / DURATION) + '%');
    seek.setAttribute('aria-valuetext', t.toFixed(1) + ' seconds of 12');
    const part = Math.min(2, Math.floor(t / 4));
    if (part !== currentPhase) {
      currentPhase = part;
      $('plate-no').textContent = String(part + 1).padStart(2, '0');
      phases.forEach((button, i) => {
        button.classList.toggle('current', i === part);
        if (i === part) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
    }
  }
  function frame(now) {
    frameHandle = 0;
    if (now - lastPaint >= 1000 / 30 - 1) { render(now); lastPaint = now; }
    if (running()) frameHandle = requestAnimationFrame(frame);
  }
  function refresh() {
    render();
    if (running() && !frameHandle) frameHandle = requestAnimationFrame(frame);
    if (!running() && frameHandle) { cancelAnimationFrame(frameHandle); frameHandle = 0; }
    document.body.classList.toggle('paused', !playing || scrubbing);
    $('live-label').textContent = running() ? 'Live' : 'Hold';
    $('play').setAttribute('aria-label', playing ? 'Pause playback' : 'Resume playback');
    $('play').title = (playing ? 'Pause' : 'Resume') + ' playback (Space)';
    syncVoice();
  }
  function setTime(t) {
    position = clamp(t, 0, DURATION); anchor = performance.now();
    refresh();
  }
  function togglePlayback() {
    position = playhead(); anchor = performance.now(); playing = !playing;
    refresh();
  }
  function resize() {
    const width = Math.max(1, Math.min(900, Math.round(grainCanvas.clientWidth * Math.min(devicePixelRatio || 1, 2))));
    const height = Math.round(width * 16 / 9);
    for (const canvas of [$('terrain'), grainCanvas]) {
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    }
    render();
  }
  function setExpanded(on) {
    expanded = on;
    document.body.classList.toggle('expanded', on);
    $('expand').setAttribute('aria-pressed', String(on));
    $('expand').setAttribute('aria-label', on ? 'Restore study view' : 'Expand stage');
    $('expand').title = on ? 'Restore study view (Esc)' : 'Expand stage';
    resize();
  }

  $('sound').addEventListener('click', toggleSound);
  $('play').addEventListener('click', togglePlayback);
  $('expand').addEventListener('click', () => setExpanded(!expanded));
  phases.forEach((button, i) => button.addEventListener('click', () => setTime(i * 4)));
  seek.addEventListener('input', () => setTime(Number(seek.value)));
  seek.addEventListener('pointerdown', (event) => {
    position = playhead(); anchor = performance.now(); scrubbing = true;
    seek.setPointerCapture(event.pointerId);
    refresh();
  });
  seek.addEventListener('lostpointercapture', () => {
    scrubbing = false; anchor = performance.now(); refresh();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && expanded) setExpanded(false);
    if (event.code === 'Space' && !event.repeat && !event.target.closest('button, input')) {
      event.preventDefault(); togglePlayback();
    }
  });
  document.addEventListener('visibilitychange', () => {
    position = playhead(); anchor = performance.now(); visible = !document.hidden;
    refresh();
  });
  window.addEventListener('resize', resize);

  function init() {
    drawSamples();
    const bed = makeBed();
    motes = seedGrains(bed);
    drawTerrain = makeRenderer(bed.texture);
    anchor = performance.now();
    resize(); refresh();
  }
  init();
})();
