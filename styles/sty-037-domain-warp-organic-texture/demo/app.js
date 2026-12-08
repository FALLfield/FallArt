"use strict";

const PERIOD = 12;
const TAU = 2 * Math.PI;
const FIELD_SIZE = 512;
const INK_SIZE = 4096;

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

// A seeded, tileable sum of five noise octaves. Both renderers sample this same plate.
function makeMaterial() {
  let seed = 37017;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const heights = new Float32Array(FIELD_SIZE * FIELD_SIZE);
  let amplitude = 1;
  let total = 0;
  for (let octave = 0; octave < 5; octave++) {
    const cells = 8 << octave;
    const mask = cells - 1;
    const lattice = Float32Array.from({ length: cells * cells }, random);
    for (let j = 0; j < FIELD_SIZE; j++) {
      const y = j * cells / FIELD_SIZE;
      const row = Math.floor(y) * cells;
      const next = ((Math.floor(y) + 1) & mask) * cells;
      const fy = smooth(y % 1);
      for (let i = 0; i < FIELD_SIZE; i++) {
        const x = i * cells / FIELD_SIZE;
        const left = Math.floor(x);
        const right = (left + 1) & mask;
        const fx = smooth(x % 1);
        const top = mix(lattice[row + left], lattice[row + right], fx);
        const bottom = mix(lattice[next + left], lattice[next + right], fx);
        heights[j * FIELD_SIZE + i] += amplitude * mix(top, bottom, fy);
      }
    }
    total += amplitude;
    amplitude *= 0.48;
  }
  const field = new Uint8Array(heights.length * 4);
  for (let i = 0; i < heights.length; i++) {
    const encoded = Math.round(65535 * heights[i] / total);
    heights[i] = encoded / 65535 * 2 - 1;
    field[4 * i] = encoded >> 8;
    field[4 * i + 1] = encoded & 255;
    field[4 * i + 2] = random() * 256;
    field[4 * i + 3] = 255;
  }

  // A cross-section through pigments. Nonuniform spacing gives broad pools,
  // broken dark seams, hairlines and a few narrow exposed edges of paper.
  const stops = [
    [0, 25, 26, 24], [.045, 46, 46, 42], [.052, 191, 189, 177],
    [.060, 67, 68, 61], [.074, 22, 23, 21], [.139, 31, 32, 29],
    [.166, 68, 69, 62], [.177, 168, 168, 155], [.184, 39, 40, 36],
    [.207, 49, 49, 45], [.225, 151, 151, 139], [.247, 219, 218, 204],
    [.299, 232, 230, 216], [.328, 181, 181, 167], [.338, 38, 39, 36],
    [.345, 32, 33, 29], [.353, 200, 199, 184], [.393, 226, 223, 209],
    [.414, 166, 166, 151], [.424, 38, 36, 32], [.446, 32, 30, 26],
    [.452, 142, 53, 34], [.464, 248, 76, 42], [.528, 251, 78, 43],
    [.552, 212, 58, 32], [.566, 106, 40, 29], [.571, 218, 207, 186],
    [.576, 48, 45, 38], [.598, 25, 26, 23], [.640, 38, 39, 34],
    [.665, 128, 130, 115], [.671, 65, 66, 59], [.702, 23, 24, 21],
    [.733, 71, 72, 64], [.751, 184, 184, 170], [.803, 222, 221, 206],
    [.824, 193, 189, 174], [.834, 39, 36, 30], [.844, 153, 51, 31],
    [.851, 242, 77, 43], [.873, 226, 67, 36], [.881, 47, 37, 29],
    [.898, 198, 195, 178], [.909, 69, 71, 61], [.947, 47, 48, 43],
    [1, 25, 26, 24]
  ];
  const ink = new Uint8Array(INK_SIZE * 4);
  let stop = 0;
  for (let i = 0; i < INK_SIZE; i++) {
    const h = i / INK_SIZE;
    while (h > stops[stop + 1][0]) stop++;
    const a = stops[stop], b = stops[stop + 1];
    const k = smooth((h - a[0]) / (b[0] - a[0]));
    const red = mix(a[1], b[1], k), green = mix(a[2], b[2], k);
    const light = smooth(Math.min(1, green / 200));
    const frequency = TAU * h;
    const thread = 0.5 + 0.5 * Math.cos(141 * frequency + 2.7 * Math.sin(11 * frequency));
    const fine = 0.5 + 0.5 * Math.cos(317 * frequency + 1.3 * Math.sin(29 * frequency));
    const seam = Math.pow(thread, 4) * (16 + 27 * light) + Math.pow(fine, 6) * 16;
    const silver = Math.pow(0.5 + 0.5 * Math.cos(63 * frequency + Math.sin(7 * frequency)), 9);
    const etch = (1 - light) * silver * 42 - seam + 7 * Math.sin(43 * frequency);
    const fade = red - green > 55 ? 0.52 : 1;
    for (let c = 0; c < 3; c++) {
      ink[4 * i + c] = Math.max(0, Math.min(255, mix(a[c + 1], b[c + 1], k) + fade * etch));
    }
    ink[4 * i + 3] = 255;
  }
  return { heights, field, ink };
}

function orbit(seconds) {
  const angle = TAU * (seconds % PERIOD) / PERIOD;
  return [0.22 * Math.cos(angle), 0.22 * Math.sin(angle)];
}

// Two local turns bend the strata. Two nested vector-valued fBM offsets
// carve tributaries into them before the final fBM lookup.
function heightAt(u, v, strength, dx, dy, heights) {
  function f(x, y) {
    const px = x * 64, py = y * 64;
    const ix = Math.floor(px), iy = Math.floor(py);
    const row = (iy & 511) * 512, next = ((iy + 1) & 511) * 512;
    const l = ix & 511, r = (ix + 1) & 511;
    return mix(mix(heights[row + l], heights[row + r], px - ix),
      mix(heights[next + l], heights[next + r], px - ix), py - iy);
  }
  let x = (u - 0.5) * 2.2, y = (0.5 - v) * 2.2 * 16 / 9;
  let a = x + 0.39, b = y - 0.62;
  let turn = (strength / 1.2) * (2.65 + dx * 0.50) * Math.exp(-1.65 * (a * a + b * b));
  x = -0.39 + a * Math.cos(turn) - b * Math.sin(turn);
  y = 0.62 + a * Math.sin(turn) + b * Math.cos(turn);
  a = x - 0.47;
  b = y + 0.92;
  turn = (strength / 1.2) * (-2.35 + dy * 0.55) * Math.exp(-1.85 * (a * a + b * b));
  x = 0.47 + a * Math.cos(turn) - b * Math.sin(turn);
  y = -0.92 + a * Math.sin(turn) + b * Math.cos(turn);
  const qx = f(0.78 * x + 1.42 + dx, 0.78 * y + 0.63 + dy);
  const qy = f(0.78 * x + 4.13 - dy, 0.78 * y + 6.29 + dx);
  const bx = 0.94 * x + 1.34 * strength * qx;
  const by = 0.94 * y + 1.34 * strength * qy;
  const rx = f(bx + 4.52 - 0.53 * dy, by + 3.13 + 0.53 * dx);
  const ry = f(bx + 6.16 + 0.53 * dx, by + 0.91 + 0.53 * dy);
  const wx = x + strength * (0.62 * qx + 0.85 * rx);
  const wy = y + strength * (0.62 * qy + 0.85 * ry);
  return 0.455 + 0.31 * wx - 0.165 * wy + 0.28 * f(1.15 * wx + 1.72, 0.86 * wy + 2.85);
}

const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * vec2(0.5, -0.5) + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentSource = `
precision highp float;
varying vec2 uv;
uniform sampler2D noisePlate;
uniform sampler2D inkPlate;
uniform vec2 drift;
uniform float strength;

float field(vec2 p) {
  vec2 packedNoise = texture2D(noisePlate, p / 8.0 + 0.5 / 512.0).rg;
  return dot(packedNoise, vec2(256.0, 1.0) / 257.0) * 2.0 - 1.0;
}
vec2 bend(vec2 p, vec2 center, float twist, float falloff) {
  vec2 d = p - center;
  float angle = twist * exp(-falloff * dot(d, d));
  float c = cos(angle), s = sin(angle);
  return center + vec2(c*d.x - s*d.y, s*d.x + c*d.y);
}
void main() {
  vec2 p = (uv - 0.5) * vec2(2.2, -2.2 * 16.0 / 9.0);
  p = bend(p, vec2(-0.39, 0.62), (strength / 1.2) * (2.65 + drift.x * 0.50), 1.65);
  p = bend(p, vec2(0.47, -0.92), (strength / 1.2) * (-2.35 + drift.y * 0.55), 1.85);
  vec2 side = vec2(-drift.y, drift.x);
  vec2 q = vec2(field(0.78*p + vec2(1.42, 0.63) + drift),
                field(0.78*p + vec2(4.13, 6.29) + side));
  vec2 base = 0.94*p + 1.34 * strength * q;
  vec2 r = vec2(field(base + vec2(4.52, 3.13) + 0.53 * side),
                field(base + vec2(6.16, 0.91) + 0.53 * drift));
  vec2 w = p + strength * (0.62*q + 0.85*r);
  float height = 0.455 + dot(w, vec2(0.31, -0.165))
    + 0.28 * field(w * vec2(1.15, 0.86) + vec2(1.72, 2.85));
  vec3 pigment = texture2D(inkPlate, vec2(height + 0.5 / 4096.0, 0.5)).rgb;
  float grain = texture2D(noisePlate, uv * vec2(1.71, 3.04)).b - 0.5;
  float tooth = field(uv * vec2(39.0, 69.333));
  gl_FragColor = vec4(pigment + 0.052 * grain + 0.023 * tooth, 1.0);
}`;

function makeGLRenderer(canvas, material) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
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
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  function upload(unit, name, w, h, data, mipmaps) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  }
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < INK_SIZE) return null;
  upload(0, "noisePlate", FIELD_SIZE, FIELD_SIZE, material.field, false);
  upload(1, "inkPlate", INK_SIZE, 1, material.ink, true);
  const driftUniform = gl.getUniformLocation(program, "drift");
  const strengthUniform = gl.getUniformLocation(program, "strength");
  return {
    resize() {
      const width = Math.max(1, Math.min(1080, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio))));
      canvas.width = width;
      canvas.height = Math.round(width * 16 / 9);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(seconds, strength) {
      const [dx, dy] = orbit(seconds);
      gl.uniform2f(driftUniform, dx, dy);
      gl.uniform1f(strengthUniform, strength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}

// For file viewers with WebGL disabled, evaluate the same field on a coarse
// grid and interpolate heights before looking up ink at the output resolution.
function make2DRenderer(canvas, material) {
  const ctx = canvas.getContext("2d", { alpha: false });
  let img, grid, cols, rows;
  const spacing = 3;
  return {
    resize() {
      canvas.width = Math.max(1, Math.min(384, Math.round(canvas.clientWidth)));
      canvas.height = Math.round(canvas.width * 16 / 9);
      img = ctx.createImageData(canvas.width, canvas.height);
      cols = Math.ceil(canvas.width / spacing) + 1;
      rows = Math.ceil(canvas.height / spacing) + 1;
      grid = new Float32Array(cols * rows);
    },
    draw(seconds, strength) {
      const [dx, dy] = orbit(seconds);
      const w = canvas.width, h = canvas.height;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          grid[y * cols + x] = heightAt((x * spacing + 0.5) / w, (y * spacing + 0.5) / h,
            strength, dx, dy, material.heights);
        }
      }
      for (let y = 0; y < h; y++) {
        const row = Math.floor(y / spacing) * cols, fy = (y % spacing) / spacing;
        for (let x = 0; x < w; x++) {
          const l = row + Math.floor(x / spacing), fx = (x % spacing) / spacing;
          const height = mix(mix(grid[l], grid[l + 1], fx), mix(grid[l + cols], grid[l + cols + 1], fx), fy);
          const index = (Math.floor(height * INK_SIZE) & (INK_SIZE - 1)) * 4;
          const pix = (y * w + x) * 4;
          const grain = (material.field[((y & 511) * 512 + (x & 511)) * 4 + 2] - 128) * 0.052;
          img.data[pix] = material.ink[index] + grain;
          img.data[pix + 1] = material.ink[index + 1] + grain;
          img.data[pix + 2] = material.ink[index + 2] + grain;
          img.data[pix + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
  };
}

function start() {
  const material = makeMaterial();
  let canvas = document.getElementById("plate");
  let renderer;
  try { renderer = makeGLRenderer(canvas, material); }
  catch (error) { console.warn("Using the 2D texture renderer.", error); }
  if (!renderer) {
    const next = canvas.cloneNode(false);
    canvas.replaceWith(next);
    canvas = next;
    renderer = make2DRenderer(canvas, material);
  }

  const time = document.getElementById("time"), warp = document.getElementById("warp");
  const play = document.getElementById("play"), status = document.getElementById("status");
  const strength = document.getElementById("strength"), readout = document.getElementById("readout");
  const expand = document.getElementById("expand");
  const query = (new URLSearchParams(location.search).get("t") || "").trim();
  const heldBySeek = query !== "" && Number.isFinite(parseFloat(query)) && parseFloat(query) >= 0;
  let playing = true, seconds = 0, offset = 0;
  // seek.js supplies absolute virtual rAF timestamps starting at zero.
  let origin = heldBySeek ? 0 : performance.now();
  let request = 0;
  let lastFrame = -Infinity;
  function setStatus(active) {
    status.toggleAttribute("data-paused", !active);
    status.lastElementChild.textContent = active ? "Playing" : "Paused";
    play.toggleAttribute("data-paused", !active);
    play.setAttribute("aria-label", active ? "Pause" : "Play");
    play.title = active ? "Pause" : "Play";
  }
  function draw() {
    renderer.draw(seconds, Number(warp.value));
    readout.firstChild.nodeValue = seconds.toFixed(2).padStart(5, "0");
    time.value = String(seconds);
    time.style.setProperty("--fill", (seconds / PERIOD * 100) + "%");
  }
  function frame(now) {
    request = 0;
    if (!playing) return;
    seconds = (Math.max(0, now - origin) / 1000 + offset) % PERIOD;
    const atTarget = heldBySeek && now >= parseFloat(query) * 1000;
    if (now - lastFrame >= 1000 / 30 - 0.6 || atTarget) {
      draw();
      lastFrame = now;
    }
    if (atTarget) {
      playing = false;
      setStatus(false);
    } else {
      request = requestAnimationFrame(frame);
    }
  }
  function resize() {
    renderer.resize();
    draw();
  }
  resize();
  window.addEventListener("resize", resize);
  setStatus(true);
  request = requestAnimationFrame(frame);

  play.addEventListener("click", () => {
    if (heldBySeek) {
      // The original scheduler is frozen. Reopen the playing view at this position.
      const next = new URL(location.href);
      next.searchParams.delete("t");
      next.hash = "time=" + seconds.toFixed(3);
      location.replace(next.href);
      return;
    }
    playing = !playing;
    if (playing) {
      origin = performance.now();
      offset = seconds;
      lastFrame = -Infinity;
      request = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(request);
    }
    setStatus(playing);
  });
  if (!heldBySeek && /^#time=\d+(\.\d+)?$/.test(location.hash)) {
    offset = Number(location.hash.slice(6)) % PERIOD;
    seconds = offset;
    draw();
  }
  time.addEventListener("input", () => {
    seconds = Number(time.value) % PERIOD;
    offset = seconds;
    origin = performance.now();
    draw();
  });
  warp.addEventListener("input", () => {
    strength.value = Number(warp.value).toFixed(2);
    warp.style.setProperty("--fill", (Number(warp.value) / 2 * 100) + "%");
    draw();
  });
  if (document.fullscreenEnabled) {
    expand.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch (error) { console.warn("Full screen unavailable.", error); }
    });
    document.addEventListener("fullscreenchange", () => {
      expand.setAttribute("aria-label", document.fullscreenElement ? "Exit full screen" : "Enter full screen");
      expand.title = document.fullscreenElement ? "Exit full screen" : "Full screen";
    });
  } else {
    expand.hidden = true;
  }
}
document.addEventListener("DOMContentLoaded", start);
