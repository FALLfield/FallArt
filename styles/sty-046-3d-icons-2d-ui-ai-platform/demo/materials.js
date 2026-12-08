/* All surfaces are painted at startup. The moving scene only needs local canvases. */
const Materials = (() => {
  'use strict';
  const TAU = Math.PI * 2;
  const bound = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const lerp = (a, b, t) => a + (b - a) * t;

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }

  function rounded(g, x, y, w, h, radius) {
    g.beginPath();
    g.roundRect(x, y, w, h, radius);
  }

  function type(g, str, x, y, size, weight, color, mono = false) {
    const family = mono ? 'Menlo, Consolas, monospace' : '"Helvetica Neue", Arial, sans-serif';
    g.font = weight + ' ' + size + 'px ' + family;
    g.fillStyle = color;
    g.fillText(str, x, y);
  }

  function line(g, x1, y1, x2, y2, color, width = 1) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }

  function grain() {
    const c = surface(144, 144);
    const g = c.getContext('2d');
    const data = g.createImageData(c.width, c.height);
    let state = 18463;
    for (let p = 0; p < data.data.length; p += 4) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      const light = state & 256 ? 255 : 0;
      data.data[p] = data.data[p + 1] = data.data[p + 2] = light;
      data.data[p + 3] = 7 + (state >>> 28);
    }
    g.putImageData(data, 0, 0);
    return c;
  }

  // A four-cusp inflated surface, a rounded solid and a sphere share a studio environment.
  function starHeight(x, y) {
    const a = .64, e = .027;
    const axis = n => Math.pow(n * n + e * e, a / 2) - Math.pow(e, a);
    const q = Math.pow(Math.max(0, axis(x) + axis(y)), 1 / a);
    const radius = Math.pow(axis(1), 1 / a);
    return .49 * Math.pow(Math.max(0, 1 - (q / radius) ** 2), .59);
  }

  const cy = Math.cos(.61), sy = Math.sin(.61), cx = Math.cos(-.39), sx = Math.sin(-.39);
  function boxDistance(x, y, z) {
    const bx = Math.abs(x) - .47, by = Math.abs(y) - .47, bz = Math.abs(z) - .47;
    return Math.hypot(Math.max(0, bx), Math.max(0, by), Math.max(0, bz)) +
      Math.min(0, Math.max(bx, by, bz)) - .135;
  }
  function boxHit(x, y) {
    let z = 1.4;
    for (let i = 0; i < 35 && z > -1.25; i++) {
      const u = cy * x - sy * z, v = sx * sy * x + cx * y + sx * cy * z;
      const w = cx * sy * x - sx * y + cx * cy * z;
      const d = boxDistance(u, v, w);
      if (d < .0012) {
        const e = .001;
        const a = boxDistance(u + e, v, w) - boxDistance(u - e, v, w);
        const b = boxDistance(u, v + e, w) - boxDistance(u, v - e, w);
        const c = boxDistance(u, v, w + e) - boxDistance(u, v, w - e);
        const h = Math.hypot(a, b, c) || 1;
        const coords = [Math.abs(u), Math.abs(v), Math.abs(w)].sort((m, n) => m - n);
        return [(cy * a + sx * sy * b + cx * sy * c) / h, (cx * b - sx * c) / h,
          (-sy * a + sx * cy * b + cx * cy * c) / h, coords[1]];
      }
      z -= d;
    }
    return null;
  }

  // A long softbox, a narrow strip light and a dark studio flag reflected by each normal.
  function gem(kind, n) {
    const c = surface(n, n), g = c.getContext('2d');
    const img = g.createImageData(n, n);
    const isStar = kind === 'star', isBox = kind === 'box';
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = (i + .5 - n / 2) / (n * .465), y = (n / 2 - j - .5) / (n * .465);
        let nx, ny, nz, detail = 0, alpha = 1;
        if (isStar) {
          const z = starHeight(x, y);
          if (z <= 0) continue;
          const e = .002;
          nx = (starHeight(x - e, y) - starHeight(x + e, y)) / (2 * e);
          ny = (starHeight(x, y - e) - starHeight(x, y + e)) / (2 * e);
          const h = Math.hypot(nx, ny, 1);
          nx /= h; ny /= h; nz = 1 / h;
          alpha = bound(z * n * .65);
        } else if (isBox) {
          const hit = boxHit(x, y);
          if (!hit) continue;
          [nx, ny, nz, detail] = hit;
        } else {
          const r = 1 - x * x - y * y;
          if (r < 0) continue;
          nx = x; ny = y; nz = Math.sqrt(r);
          alpha = bound(r * n * .35);
        }
        const rx = 2 * nx * nz, ry = 2 * ny * nz, rz = 2 * nz * nz - 1;
        const fresnel = (1 - nz) ** 2.4;
        const diffuse = bound(.53 - .30 * nx + .56 * ny + .11 * nz);
        const box = Math.exp(-((Math.abs((rx + .49 + .18 * ry) / .31)) ** 6) -
          (Math.abs((ry - .46) / .37) ** 6)) * bound((rz + .65) * 3);
        const strip = Math.exp(-(((rx - .57 - .32 * ry) / .075) ** 2)) *
          Math.exp(-(((ry + .05) / .84) ** 4));
        const floor = Math.exp(-(((ry + .76 + .12 * rx) / .20) ** 2));
        const dark = Math.exp(-(((rx + .04 + .47 * ry) / .23) ** 2) - ((ry + .12) / .68) ** 4);
        let rgb;
        if (isStar) {
          rgb = [14 + 48 * diffuse, 91 + 120 * diffuse, 53 + 78 * diffuse];
          rgb[0] += 48 * bound(ny - nx);
          rgb[2] += 38 * floor;
        } else if (isBox) {
          const border = Math.exp(-(((detail - .391) / .025) ** 2));
          const core = bound((.38 - detail) * 19);
          const facet = bound(.72 + .36 * x + .55 * y);
          rgb = [115 + 60 * diffuse + 21 * facet, 72 + 77 * diffuse + 10 * facet, 199 + 44 * diffuse];
          rgb = rgb.map((v, k) => v - core * (k === 2 ? 9 : 43) + border * (k === 2 ? 18 : 64));
        } else {
          const caustic = Math.exp(-(((Math.hypot(x + .13, y + .08) - .77) / .09) ** 2));
          const core = Math.exp(-(((x + .12) / .55) ** 2) - ((y + .2) / .52) ** 2);
          rgb = [12 + 37 * diffuse + 52 * caustic, 141 + 69 * diffuse + 28 * caustic,
            177 + 61 * diffuse + 10 * caustic];
          rgb[0] += 61 * core;
          rgb[1] += 24 * core;
        }
        const light = bound(box * .91 + strip * .79 + floor * .36 + fresnel * .73);
        const p = (j * n + i) * 4;
        for (let k = 0; k < 3; k++) {
          const base = rgb[k] * (1 - dark * .27);
          const rim = [231, 255, 250][k];
          img.data[p + k] = lerp(base, rim, light);
        }
        img.data[p + 3] = Math.round(255 * alpha);
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  const sheets = [
    { name: 'Signal profile', value: '96.8', unit: '%', label: 'Signal quality', state: 'Normalized', colors: ['#fcfff6', '#dff6df', '#a6e3c9'], ink: '#103f3f', accent: '#009471' },
    { name: 'Route weights', value: '06', unit: 'ch', label: 'Active channels', state: 'Mapped', colors: ['#eef8ff', '#bee6fa', '#80c8db'], ink: '#113e50', accent: '#247fa5' },
    { name: 'Vector field', value: '128', unit: 'd', label: 'Embedding size', state: 'Indexed', colors: ['#eeebff', '#d2c8f6', '#aba1e6'], ink: '#35365b', accent: '#6d5dbe' },
    { name: 'Event window', value: '24', unit: 'ms', label: 'Sample interval', state: 'Aligned', colors: ['#bcfdd6', '#83dfb3', '#41bc9b'], ink: '#114a40', accent: '#00775c' },
    { name: 'Check set', value: '12', unit: '/12', label: 'Checks passed', state: 'Verified', colors: ['#508a86', '#28656b', '#0f4d58'], ink: '#f4fff9', accent: '#a0f8c4' },
    { name: 'Queue depth', value: '08', unit: 'pkt', label: 'Packets ready', state: 'Buffered', colors: ['#d9fff3', '#a3e8ea', '#68c7cc'], ink: '#104d50', accent: '#19868d' }
  ];

  function foil(g, x, y, w, h, colors) {
    const fill = g.createLinearGradient(0, 0, w * .7, h);
    colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    const gloss = g.createLinearGradient(0, h, w * .85, 0);
    [[0, 0], [.26, .04], [.46, .31], [.51, .05], [.69, .0], [.83, .24], [1, .06]]
      .forEach(([p, a]) => gloss.addColorStop(p, 'rgba(255,255,255,' + a + ')'));
    g.fillStyle = gloss;
    g.fillRect(x, y, w, h);
  }

  function chart(g, id, s, x, y, w, h) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = s.accent;
    g.fillStyle = s.accent;
    if (id === 2 || id === 4) {
      for (let col = 0; col < 9; col++) for (let row = 0; row < 5; row++) {
        g.globalAlpha = .2 + .75 * (.5 + .5 * Math.cos(col * .8 - row * .65));
        g.beginPath(); g.arc(7 + col * (w - 14) / 8, 6 + row * (h - 12) / 4, 3.5 + .9 * Math.sin(col + row * .7), 0, TAU); g.fill();
      }
    } else if (id === 1 || id === 5) {
      for (let i = 0; i < 14; i++) {
        const val = h * (.26 + .6 * (i / 14) + .13 * Math.sin(i * 1.25));
        g.globalAlpha = .32 + .66 * i / 13;
        rounded(g, i * w / 14, h - val, w / 14 - 4, val, 2);
        g.fill();
      }
    } else {
      for (let i = 0; i <= 3; i++) {
        g.globalAlpha = .18;
        g.setLineDash([2, 4]); line(g, 0, i * h / 3, w, i * h / 3, s.accent);
      }
      g.setLineDash([]); g.globalAlpha = 1;
      const samples = [.79, .75, .81, .62, .67, .42, .48, .57, .32, .38, .22, .33, .25, .11, .18, .06];
      const path = new Path2D();
      path.moveTo(0, samples[0] * h);
      for (let i = 1; i < samples.length; i++) {
        const a = (i - 1) * w / 15, b = i * w / 15, mid = (a + b) / 2;
        path.bezierCurveTo(mid, h * samples[i - 1], mid, h * samples[i], b, h * samples[i]);
      }
      const wash = new Path2D(path); wash.lineTo(w, h); wash.lineTo(0, h); wash.closePath();
      const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, s.accent); f.addColorStop(1, 'transparent');
      g.fillStyle = f; g.globalAlpha = .27; g.fill(wash);
      g.globalAlpha = 1; g.strokeStyle = s.accent; g.lineWidth = 3.4; g.stroke(path);
      g.beginPath(); g.fillStyle = s.accent; g.arc(w, samples[15] * h, 4, 0, TAU); g.fill();
    }
    g.restore();
  }

  function sheet(id) {
    const s = sheets[id], w = 512, h = 292;
    const c = surface(w * 2, h * 2), g = c.getContext('2d');
    g.scale(2, 2);
    rounded(g, 1, 1, w - 2, h - 2, 22);
    g.clip(); foil(g, 0, 0, w, h, s.colors);
    g.strokeStyle = 'rgba(255,255,255,.84)'; g.lineWidth = 3;
    rounded(g, 2, 2, w - 4, h - 4, 21); g.stroke();
    rounded(g, 7, 7, w - 14, h - 14, 16);
    g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 1.4; g.stroke();
    type(g, s.name, 29, 54, 29, 600, s.ink);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = s.accent; g.globalAlpha = 1 - .25 * i;
      rounded(g, w - 65 + 10 * i, 34 - 3 * i, 5, 11 + 3 * i, 2.5); g.fill();
    }
    g.globalAlpha = .26; line(g, 29, 74, w - 29, 74, s.ink); g.globalAlpha = 1;
    type(g, s.value, 25, 172, 78, 500, s.ink);
    const unitX = 31 + g.measureText(s.value).width;
    type(g, s.unit, unitX, 169, 28, 500, s.ink);
    type(g, s.label, 30, 204, 18, 500, s.ink);
    chart(g, id, s, 296, 109, 177, 84);
    g.globalAlpha = .2; line(g, 29, 228, w - 29, 228, s.ink); g.globalAlpha = 1;
    type(g, 'CHANNEL  /  0' + (id + 1), 30, 263, 15, 500, s.ink, true);
    const statusWidth = g.measureText(s.state).width;
    g.fillStyle = s.accent; g.beginPath(); g.arc(w - 42 - statusWidth, 257, 4, 0, TAU); g.fill();
    type(g, s.state, w - 31 - statusWidth, 262, 15, 500, s.ink, true);
    return c;
  }

  function row(id) {
    const labels = ['Collect signals', 'Route channels', 'Verify output'];
    const detail = ['Packet normalized', 'Six channels assigned', 'All checks passed'];
    const c = surface(1000, 152), g = c.getContext('2d');
    g.scale(2, 2);
    rounded(g, 1, 1, 498, 74, 14); g.clip();
    foil(g, 0, 0, 500, 76, [['#e3faf0', '#caeddf'], ['#daf4fc', '#b4e0e9'], ['#e8e7ff', '#c9c8ed']][id]);
    rounded(g, 2, 2, 496, 72, 13); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.stroke();
    rounded(g, 16, 14, 49, 48, 12); g.fillStyle = ['#9adbbc', '#96ced9', '#b8aee7'][id]; g.fill();
    g.save(); g.translate(40, 38); g.lineWidth = 1.9; g.strokeStyle = '#184b51';
    g.beginPath();
    if (id === 0) {
      g.moveTo(-11, -4); g.lineTo(0, -10); g.lineTo(11, -4); g.lineTo(0, 2); g.closePath();
      g.moveTo(-11, 1); g.lineTo(0, 7); g.lineTo(11, 1);
      g.moveTo(-11, 6); g.lineTo(0, 12); g.lineTo(11, 6);
    } else if (id === 1) {
      g.moveTo(-12, 0); g.lineTo(-6, 0); g.bezierCurveTo(0, 0, -1, -10, 6, -10); g.lineTo(11, -10);
      g.moveTo(-6, 0); g.bezierCurveTo(0, 0, -1, 10, 6, 10); g.lineTo(11, 10);
    } else {
      g.roundRect(-11, -11, 22, 22, 5); g.moveTo(-6, 0); g.lineTo(-1, 5); g.lineTo(7, -5);
    }
    g.stroke(); g.restore();
    type(g, labels[id], 82, 34, 24, 600, '#143d48');
    type(g, detail[id], 83, 55, 15, 400, '#40666b');
    type(g, ['08 ms', '12 ms', '04 ms'][id], 390, 43, 16, 500, '#345c63', true);
    g.fillStyle = '#167e68'; g.beginPath(); g.arc(472, 38, 9, 0, TAU); g.fill();
    g.strokeStyle = '#f7fff8'; g.lineWidth = 1.8; g.beginPath();
    g.moveTo(468, 38); g.lineTo(471, 41); g.lineTo(476, 35); g.stroke();
    return c;
  }

  return { sheets, sheet, row, gem, grain, rounded, type, line };
})();
