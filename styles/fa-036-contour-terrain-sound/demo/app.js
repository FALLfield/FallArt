"use strict";

(() => {
  const TAU = Math.PI * 2;
  const DURATION = 12;
  const W = 480;
  const H = 680;
  const SEA = "#143e40";
  const PAPER = "#f2e9ce";
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const wrap = (n, length) => ((n % length) + length) % length;
  const get = id => document.getElementById(id);

  // Twelve sample monthly totals, in hours. Neighbouring kernels merge into ridges.
  // The last three columns describe each kernel's two radii and its bearing.
  const months = [
    ["JAN", 32, -0.88,  0.53, .26, .19,  .60],
    ["FEB", 44, -0.70,  0.37, .31, .24, -.64],
    ["MAR", 68, -0.78,  0.07, .35, .24,  .14],
    ["APR", 89, -0.48, -0.17, .40, .28, -.76],
    ["MAY", 54, -0.34,  0.21, .29, .21,  .75],
    ["JUN", 37, -0.13,  0.32, .31, .24,  .83],
    ["JUL", 46,  0.02, -0.17, .35, .24, -.82],
    ["AUG", 72,  0.20, -0.41, .38, .30,  .54],
    ["SEP", 96,  0.48, -0.26, .39, .28, -.61],
    ["OCT", 64,  0.66,  0.01, .37, .22,  .76],
    ["NOV", 42,  0.30,  0.46, .26, .17, -.23],
    ["DEC", 57,  0.55,  0.59, .31, .23, -.49]
  ].map(([name, hours, x, z, rx, rz, angle]) => ({
    name, hours, x, z, rx, rz, cos: Math.cos(angle), sin: Math.sin(angle)
  }));

  function randomSource(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function grain() {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 256;
    const g = tile.getContext("2d");
    const pixels = g.createImageData(256, 256);
    const random = randomSource(36);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grey = 32 + 203 * random();
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = grey;
      pixels.data[i + 3] = 210;
    }
    g.putImageData(pixels, 0, 0);
    for (let i = 0; i < 350; i++) {
      const x = random() * 256;
      const y = random() * 256;
      g.strokeStyle = i % 3 ? "rgba(253,240,212,.57)" : "rgba(30,39,33,.38)";
      g.lineWidth = .4 + random();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + random() * 2.3, y + random() * 1.2);
      g.stroke();
    }
    document.body.style.setProperty("--ink-grain", "url(" + tile.toDataURL() + ")");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = "rgba(0,0,0,.065)";
    g.fillRect(0, 0, 256, 256);
    document.body.style.setProperty("--stock-grain", "url(" + tile.toDataURL() + ")");
  }

  // Both the audio output and the level follower use these exact PCM samples.
  function makeScore() {
    const rate = 22050;
    const pcm = new Float32Array(rate * DURATION);
    const notes = [50, 57, 62, 64, 55, 59, 62, 67, 53, 60, 64, 69,
                   48, 55, 60, 64, 55, 62, 65, 69, 52, 59, 62, 67];
    const loudness = [.88, .42, .65, .32, .75, .38, 1, .48, .54, .85, .32, .62];
    const roots = [38, 43, 41, 36, 43, 40];
    const pitch = note => 440 * 2 ** ((note - 69) / 12);
    const random = randomSource(2026);
    let lastNoise = 0;
    for (let i = 0; i < pcm.length; i++) {
      const t = i / rate;
      const beat = Math.min(23, Math.floor(t * 2));
      const age = t - beat * .5;
      const f = pitch(notes[beat]);
      const attack = Math.min(1, age / .009);
      const tail = Math.min(1, (.5 - age) / .030);
      const env = attack * tail * Math.exp(-age * 7.4) * loudness[beat % 12];
      const pluck = (Math.sin(TAU * f * age) + .26 * Math.sin(TAU * 2 * f * age + .35)) * env;
      const bassAge = t % 1;
      const bass = Math.sin(TAU * pitch(roots[Math.floor(beat / 4)]) * bassAge)
        * Math.min(1, bassAge / .018, (1 - bassAge) / .04) * Math.exp(-bassAge * 4.7);
      const kick = Math.sin(TAU * (46 * bassAge + 2.4 * (1 - Math.exp(-bassAge * 29))))
        * Math.min(1, bassAge / .003, (1 - bassAge) / .012) * Math.exp(-bassAge * 16);
      const noise = random() - .5;
      const hatAge = (age + .25) % .5;
      const hat = (noise - lastNoise) * Math.exp(-hatAge * 72) * Math.min(1, hatAge / .002);
      lastNoise = noise;
      pcm[i] = .36 * pluck + .16 * bass + .24 * kick + .045 * hat;
    }

    const levels = new Float32Array(DURATION * 60);
    for (let j = 0; j < levels.length; j++) {
      let energy = 0;
      const first = Math.floor(j * rate / 60);
      const count = Math.round(rate * .042);
      for (let k = 0; k < count; k++) {
        const v = pcm[(first + k) % pcm.length];
        energy += v * v;
      }
      levels[j] = Math.sqrt(energy / count);
    }
    const peak = Math.max(...levels);
    for (let j = 0; j < levels.length; j++) levels[j] /= peak;
    const amplitude = time => {
      const index = wrap(time, DURATION) * 60;
      const a = Math.floor(index);
      return levels[a % levels.length] + (levels[(a + 1) % levels.length] - levels[a % levels.length]) * (index - a);
    };
    return { rate, pcm, amplitude };
  }

  function elevation(x, z) {
    const u = x + .082 * Math.sin(4.7 * z + 1.4 * x) + .053 * Math.sin(7.7 * z - 2.6 * x)
      + .013 * Math.sin(19 * x + 12 * z);
    const v = z + .095 * Math.sin(4.1 * x - z) + .044 * Math.sin(8 * x + 3.7 * z)
      + .012 * Math.cos(16 * x - 15 * z);
    let sum = 0;
    let highest = 0;
    for (const m of months) {
      const dx = u - m.x;
      const dz = v - m.z;
      const a = (dx * m.cos + dz * m.sin) / m.rx;
      const b = (-dx * m.sin + dz * m.cos) / m.rz;
      const h = m.hours / 100 * Math.exp(-.82 * (a * a + b * b));
      sum += h;
      highest = Math.max(highest, h);
    }
    return .62 * highest + .38 * sum + .11 * Math.exp(-.9 * u * u - 2 * v * v);
  }

  // Marching squares joins edges by grid ID, keeping islands and holes closed.
  function survey() {
    const nx = 163, nz = 141, x0 = -1.95, z0 = -1.65;
    const dx = -2 * x0 / (nx - 1), dz = -2 * z0 / (nz - 1);
    const grid = new Float32Array(nx * nz);
    let max = 0;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const h = elevation(x0 + i * dx, z0 + j * dz);
        grid[j * nx + i] = h;
        max = Math.max(max, h);
      }
    }
    const coastline = .18;
    const tops = months.map(m => {
      let best = -1, x = m.x, z = m.z;
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const u = x0 + i * dx, v = z0 + j * dz;
          const h = grid[j * nx + i];
          if (Math.hypot(m.x - u, m.z - v) < .22 && h > best) {
            best = h; x = u; z = v;
          }
        }
      }
      return { x, z, h: (best - coastline) / (max - coastline) };
    });

    function rings(level) {
      const links = new Map();
      const pair = (a, b) => {
        if (!links.has(a)) links.set(a, []);
        if (!links.has(b)) links.set(b, []);
        links.get(a).push(b);
        links.get(b).push(a);
      };
      for (let j = 0; j < nz - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const k = j * nx + i;
          const a = grid[k] > level, b = grid[k + 1] > level;
          const c = grid[k + nx + 1] > level, d = grid[k + nx] > level;
          if (a === b && a === c && a === d) continue;
          const edges = [];
          if (a !== b) edges.push(k * 2);
          if (b !== c) edges.push((k + 1) * 2 + 1);
          if (c !== d) edges.push((k + nx) * 2);
          if (d !== a) edges.push(k * 2 + 1);
          if (edges.length === 4 && ((grid[k] + grid[k + 1] + grid[k + nx] + grid[k + nx + 1]) / 4 > level) === a) {
            pair(edges[0], edges[1]); pair(edges[2], edges[3]);
          } else if (edges.length === 4) {
            pair(edges[0], edges[3]); pair(edges[1], edges[2]);
          } else {
            pair(edges[0], edges[1]);
          }
        }
      }
      const paths = [];
      while (links.size) {
        const first = links.keys().next().value;
        let id = first, previous = -1;
        const points = [];
        do {
          const adjacent = links.get(id);
          if (!adjacent) break;
          const k = Math.floor(id / 2);
          const vertical = id % 2;
          const fraction = (level - grid[k]) / (grid[k + (vertical ? nx : 1)] - grid[k]);
          const x = x0 + (k % nx + (vertical ? 0 : fraction)) * dx;
          const z = z0 + (Math.floor(k / nx) + (vertical ? fraction : 0)) * dz;
          points.push(x, z);
          links.delete(id);
          const next = adjacent[0] === previous ? adjacent[1] : adjacent[0];
          previous = id;
          id = next;
        } while (id !== first);
        if (points.length >= 6) paths.push(new Float32Array(points));
      }
      return paths;
    }
    const depths = [.019, .030, .044, .061, .081, .104, .130, .155];
    const bed = depths.map(rings);
    const land = Array.from({length: 52}, (_, n) => rings(coastline + (max - coastline) * n / 52));
    return { land, bed, tops };
  }

  const palette = [
    [0, "#558879"], [.13, "#78a28a"], [.27, "#a3b993"], [.39, "#c4c28c"],
    [.50, "#d9bf7d"], [.60, "#e5b66e"], [.70, "#db9960"], [.80, "#cd8057"],
    [.88, "#d99164"], [.94, "#e8ab78"], [1, "#f2d19b"]
  ].map(([h, hex]) => [h, [1, 3, 5].map(n => parseInt(hex.slice(n, n + 2), 16))]);

  function layerColor(h, factor, level) {
    const hi = palette.findIndex(p => p[0] >= h);
    const [lowH, low] = palette[Math.max(0, hi - 1)];
    const [highH, high] = palette[hi];
    const t = (h - lowH) / (highH - lowH || 1);
    const warmth = level * Math.max(0, h - .48) * 24;
    const tint = [warmth, warmth * .26, -warmth * .55];
    return "rgb(" + low.map((c, i) => Math.round((c + (high[i] - c) * t) * factor + tint[i])).join(",") + ")";
  }

  const score = makeScore();
  const terrain = survey();
  const inks = Array.from({length: 17}, (_, n) =>
    terrain.land.map((_, i) => layerColor(i / 52, i % 7 === 0 ? .97 : 1, n / 16)));
  const atlas = get("atlas"), trace = get("trace");
  const ctx = atlas.getContext("2d"), signal = trace.getContext("2d");

  function viewAt(t) {
    const phase = TAU * t / DURATION;
    const level = .52 * score.amplitude(t) + .30 * score.amplitude(t - .060) + .18 * score.amplitude(t - .125);
    const angle = -.14 + .115 * Math.sin(phase - .40);
    return {
      phase, level, ca: Math.cos(angle), sa: Math.sin(angle),
      lift: 89 + 15 * Math.cos(phase) + level * 22,
      cx: 245 + 6 * Math.sin(phase), cy: 473 + 5 * Math.sin(phase + .52)
    };
  }

  // All relief and camera coordinates are functions of absolute loop time.
  function projection(v, x, z, h) {
    const local = Math.sin(4.5 * x + 2 * z + v.phase);
    const u = x + h * (.044 * local + .019 * v.level);
    const w = z + h * .041 * Math.sin(3.8 * z - x - v.phase);
    const a = u * v.ca - w * v.sa;
    const b = u * v.sa + w * v.ca;
    return [v.cx + 199 * a + 21 * b, v.cy + 131 * b - 33 * a - h * (v.lift + 11 * local)];
  }

  function makePath(rings, h, v) {
    const path = new Path2D();
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i += 2) {
        const [x, y] = projection(v, ring[i], ring[i + 1], h);
        if (!i) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
    }
    return path;
  }

  function line(g, x, y, x2, y2) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
  }

  function compass(g) {
    g.save();
    g.translate(417, 180);
    g.strokeStyle = "#b8c2a7";
    g.fillStyle = PAPER;
    g.font = "10px 'Courier New', monospace";
    g.textAlign = "center";
    g.fillText("N", 0, -37);
    g.lineWidth = .7;
    g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke();
    for (let i = 0; i < 8; i++) {
      g.save(); g.rotate(i * TAU / 8);
      line(g, 0, -22, 0, i % 2 ? -18 : -25);
      g.restore();
    }
    g.rotate(.21);
    for (let i = 0; i < 4; i++) {
      const length = i % 2 ? 16 : 32;
      g.fillStyle = i === 0 ? "#e8b67a" : "#c8cbb2";
      g.beginPath(); g.moveTo(0, -length); g.lineTo(0, 0); g.lineTo(-3.8, 0); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0, -length); g.lineTo(3.8, 0); g.lineTo(0, 0); g.stroke();
      g.rotate(Math.PI / 2);
    }
    g.restore();
  }

  function graticule(g) {
    g.save();
    g.beginPath(); g.rect(0, 263, W, 362); g.clip();
    g.strokeStyle = "rgba(162,203,175,.13)";
    g.lineWidth = .6;
    g.setLineDash([2, 4]);
    for (let j = -6; j < 12; j++) {
      line(g, -40, 280 + j * 47, 520, 180 + j * 47);
      line(g, -210 + 61 * j, 263, -90 + 61 * j, 625);
    }
    g.setLineDash([]);
    g.strokeStyle = "rgba(196,209,181,.46)";
    for (let j = 0; j <= 12; j++) {
      const y = 283 + j * 27;
      line(g, 12, y, j % 3 ? 15 : 19, y);
      line(g, 468, y, j % 3 ? 465 : 461, y);
    }
    for (const [x, y] of [[56,300],[367,277],[432,580],[81,598]]) {
      line(g, x - 3, y, x + 3, y); line(g, x, y - 3, x, y + 3);
    }
    g.restore();
  }

  function peakLabel(g, v, index, side, labelY) {
    const m = months[index], top = terrain.tops[index];
    const [x, y] = projection(v, top.x, top.z, top.h);
    const bend = x + side * 17;
    const end = clamp(bend + side * 38, 45, 433);
    g.strokeStyle = "#e1dfba"; g.lineWidth = .8;
    g.beginPath(); g.moveTo(x, y - 5); g.lineTo(bend, labelY); g.lineTo(end, labelY); g.stroke();
    g.fillStyle = PAPER; g.beginPath(); g.arc(x, y, 2.1, 0, TAU); g.fill();
    g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.stroke();
    g.fillStyle = "#f3e6c3"; g.font = "10px 'Courier New', monospace";
    g.textAlign = side > 0 ? "right" : "left";
    g.fillText(m.name + " / " + m.hours + "h", end, labelY - 5.5);
  }

  // Set the printed figures along the front edge of three surveyed contours.
  const figures = [[13, -.72], [26, .38], [39, -.41]].map(([i, preferredX]) => {
    let best = -Infinity, anchor, tangent;
    for (const ring of terrain.land[i]) {
      for (let n = 0; n < ring.length; n += 2) {
        const x = ring[n], z = ring[n + 1];
        const rank = z - 2.4 * Math.abs(preferredX - x);
        if (rank <= best) continue;
        best = rank; anchor = [x, z];
        const next = (n + 6) % ring.length;
        tangent = [ring[next], ring[next + 1]];
      }
    }
    return {i, anchor, tangent};
  });

  function printFigures(v, fills) {
    for (const {i, anchor, tangent} of figures) {
      const h = i / terrain.land.length;
      const [x, y] = projection(v, ...anchor, h);
      const [x2, y2] = projection(v, ...tangent, h);
      ctx.save(); ctx.translate(x, y);
      ctx.rotate(clamp(Math.atan((y2 - y) / (x2 - x || .01)), -.48, .48));
      ctx.fillStyle = fills[i]; ctx.fillRect(-10.5, -3.9, 21, 7.8);
      ctx.fillStyle = "#405345"; ctx.font = "7.3px 'Courier New', monospace";
      ctx.textAlign = "center"; ctx.fillText(h.toFixed(2), 0, 2.7);
      ctx.restore();
    }
  }

  function drawTerrain(seconds) {
    const v = viewAt(seconds);
    const fills = inks[Math.round(v.level * 16)];
    ctx.fillStyle = SEA; ctx.fillRect(0, 0, W, H);
    graticule(ctx);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 256, W, 376); ctx.clip();
    ctx.lineJoin = "round";
    terrain.bed.forEach((rings, i) => {
      const path = makePath(rings, 0, v);
      ctx.strokeStyle = "rgba(144,185,157," + (.19 + i * .039) + ")";
      ctx.lineWidth = i % 3 === 0 ? 1.1 : .70;
      ctx.stroke(path);
    });
    for (let i = 0; i < terrain.land.length; i++) {
      const h = i / terrain.land.length;
      const path = makePath(terrain.land[i], h, v);
      ctx.save();
      ctx.translate(.55, i ? 2.0 : 4.5);
      ctx.fillStyle = i ? (h > .49 ? "#775f45" : "#486756") : "#274d45";
      ctx.fill(path, "evenodd"); ctx.restore();
      ctx.fillStyle = fills[i]; ctx.fill(path, "evenodd");
      ctx.lineWidth = i % 6 === 0 ? 1.07 : .61;
      ctx.strokeStyle = h > .49 ? "#8c694c" : "#536e59";
      ctx.stroke(path);
    }
    printFigures(v, fills);
    peakLabel(ctx, v, 3, -1, 334);
    peakLabel(ctx, v, 8, 1, 277);
    ctx.restore();
    compass(ctx);
  }

  const TRACE_W = 420, TRACE_H = 50;
  const BARS = 188;
  const signalHeights = Array.from({length: BARS}, (_, i) => {
    const start = Math.floor(i * score.pcm.length / BARS);
    const end = Math.floor((i + 1) * score.pcm.length / BARS);
    let energy = 0;
    for (let n = start; n < end; n++) energy += score.pcm[n] ** 2;
    return 1.25 + 18 * Math.min(1, Math.sqrt(energy / (end - start)) * 4.9);
  });

  function drawTrace(t) {
    const cursor = t / DURATION * TRACE_W;
    signal.clearRect(0, 0, TRACE_W, TRACE_H);
    signal.lineWidth = .7;
    signal.strokeStyle = "#828e78";
    line(signal, 0, 25, TRACE_W, 25);
    for (let i = 0; i < BARS; i++) {
      const x = (i + .5) * TRACE_W / BARS;
      const h = signalHeights[i];
      signal.fillStyle = x <= cursor ? "#aa6545" : "#375a4d";
      signal.fillRect(x - .65, 25 - h, 1.3, 2 * h);
    }
    signal.fillStyle = "#a95236";
    signal.fillRect(Math.min(TRACE_W - 1, cursor), 3, 1, 44);
    signal.beginPath(); signal.moveTo(cursor - 3.2, 1.5); signal.lineTo(cursor + 3.2, 1.5);
    signal.lineTo(cursor, 6); signal.closePath(); signal.fill();
  }

  function resize(canvas, g, width, height) {
    const density = Math.min(3, Math.max(1, (canvas.clientWidth || width) * (window.devicePixelRatio || 1) / width));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    g.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }

  const playButton = get("playback"), soundButton = get("sound"), scrubber = get("scrubber");
  const rawTarget = (new URLSearchParams(location.search).get("t") || "").trim();
  const target = parseFloat(rawTarget);
  const pinned = rawTarget !== "" && Number.isFinite(target) && target >= 0;
  let playing = true, held = 0, origin = performance.now(), audio = null;
  let soundEnabled = false, source = null, buffer = null;
  const timeAt = now => wrap(held + (playing ? (now - origin) / 1000 : 0), DURATION);
  const clockLabel = t => "00:" + String(Math.floor(t)).padStart(2, "0");

  function paint(t) {
    drawTerrain(t); drawTrace(t);
    get("readout").textContent = clockLabel(t);
    scrubber.value = t;
    scrubber.setAttribute("aria-valuetext", t.toFixed(1) + " seconds");
  }

  function fit() {
    resize(atlas, ctx, W, H); resize(trace, signal, TRACE_W, TRACE_H);
    paint(timeAt(performance.now()));
  }

  function syncAudio() {
    if (source) { source.stop(); source.disconnect(); source = null; }
    if (!playing || !soundEnabled || !audio || audio.state !== "running") return;
    source = audio.createBufferSource(); source.buffer = buffer; source.loop = true;
    source.connect(audio.destination); source.start(0, timeAt(performance.now()));
  }

  function refreshButtons() {
    playButton.classList.toggle("paused", !playing || pinned);
    get("play-label").textContent = pinned ? "Still" : playing ? "Pause" : "Play";
    playButton.setAttribute("aria-label", pinned ? "Time fixed by URL" : playing ? "Pause animation" : "Play animation");
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.setAttribute("aria-label", soundEnabled ? "Mute synthesized audio" : "Enable synthesized audio");
    get("sound-label").textContent = soundEnabled ? "Sound on" : "Sound off";
  }

  playButton.addEventListener("click", () => {
    const now = performance.now();
    held = timeAt(now); origin = now; playing = !playing;
    syncAudio(); refreshButtons(); paint(held);
  });
  soundButton.addEventListener("click", async () => {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!audio) {
      audio = new Audio();
      buffer = audio.createBuffer(1, score.pcm.length, score.rate);
      buffer.getChannelData(0).set(score.pcm);
    }
    soundEnabled = !soundEnabled;
    if (soundEnabled) {
      try { await audio.resume(); } catch { soundEnabled = false; }
    }
    syncAudio(); refreshButtons();
  });
  scrubber.addEventListener("input", () => {
    held = Number(scrubber.value); origin = performance.now();
    syncAudio(); paint(held);
  });
  playButton.disabled = scrubber.disabled = pinned;
  soundButton.disabled = pinned || !(window.AudioContext || window.webkitAudioContext);
  grain(); refreshButtons();
  origin = performance.now();
  fit();
  window.addEventListener("resize", fit);
  function frame(now) {
    if (playing) paint(timeAt(now));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
