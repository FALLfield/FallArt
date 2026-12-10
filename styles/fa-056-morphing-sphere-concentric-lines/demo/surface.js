/* A single material coordinate system and three embeddings of the unit sphere. */
const FormSurface = (() => {
  'use strict';

  const TAU = 2 * Math.PI;
  const segments = 128;
  const period = 12;
  const stride = 19;
  const printSpacing = 0.084;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = x => x * x * (3 - 2 * x);
  const wrap = t => ((t % period) + period) % period;

  // Longitude, latitude, motif, tangent-frame rotation, aspect and print scale.
  const settings = [
    [1, 3, 'ring', -8, 1.02, 1.00],
    [-48, 27, 'triangle', -14, 1.00, 1.02],
    [52, 38, 'ring', 20, 1.11, 1.01],
    [-8, 70, 'box', 38, 0.96, 1.05],
    [60, -13, 'box', -22, 0.83, 1.00],
    [-43, -41, 'box', 16, 1.20, 0.97],
    [19, -64, 'triangle', -18, 0.92, 1.04],
    [-74, -11, 'ring', 26, 1.23, 1.03],
    [101, 10, 'triangle', 18, 1.06, 1.00],
    [113, 57, 'box', 9, 0.87, 0.96],
    [118, -46, 'ring', -12, 1.07, 1.06],
    [165, 20, 'ring', -25, 1.13, 0.98],
    [-160, 65, 'triangle', -9, 1.00, 1.00],
    [-157, -27, 'box', 32, 0.90, 0.98],
    [177, -72, 'triangle', 11, 0.90, 1.08],
    [-107, 30, 'box', 19, 1.13, 0.97],
    [-103, -51, 'ring', 15, 1.00, 1.02]
  ];

  const seeds = settings.map(([lon, lat, motif, tilt, aspect, scale]) => {
    const rad = Math.PI / 180;
    const a = lon * rad, b = lat * rad, r = tilt * rad;
    const center = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    const east = [Math.cos(a), 0, -Math.sin(a)];
    const north = [-Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)];
    const U = east.map((e, i) => (e * Math.cos(r) + north[i] * Math.sin(r)) / aspect);
    const V = north.map((n, i) => (n * Math.cos(r) - east[i] * Math.sin(r)) * aspect);
    return { center, U, V, motif, scale };
  });

  function smoothMin(a, b, radius) {
    const overlap = Math.max(0, radius - Math.abs(a - b));
    return Math.min(a, b) - overlap * overlap / (4 * radius);
  }

  function printPhase(x, y, z) {
    // One slight displacement of the whole cloth preserves the nesting of every ring.
    const u = x + 0.021 * Math.sin(3.8 * y + 2.3 * z);
    const v = y + 0.024 * Math.sin(3.5 * x - 2.1 * z + 0.8);
    const w = z + 0.017 * Math.sin(2.5 * x + 3.2 * y);
    const inv = 1 / Math.hypot(u, v, w);
    x = u * inv; y = v * inv; z = w * inv;
    let field = 4;
    for (const { center, U, V, motif, scale } of seeds) {
      const facing = x * center[0] + y * center[1] + z * center[2];
      if (facing < 0.25) continue;
      const chord = Math.sqrt(2 / (1 + facing));
      const a = (x * U[0] + y * U[1] + z * U[2]) * chord;
      const b = (x * V[0] + y * V[1] + z * V[2]) * chord;
      const circle = Math.sqrt(a * a + b * b);
      let distance = circle;
      if (motif === 'box') {
        // A rounded square with both flat runs and curved corners.
        distance = 0.83 * Math.max(Math.abs(a), Math.abs(b)) + 0.17 * circle;
      } else if (motif === 'triangle') {
        const side = 0.8660254 * Math.sqrt(a * a + 0.00015) + 0.5 * b;
        distance = -1.28 * smoothMin(b, -side, 0.045) + 0.065 * circle;
      }
      field = smoothMin(field, scale * distance, 0.27);
    }
    return field / printSpacing + 0.10 * Math.sin(field * 10 + 0.4) + 0.15;
  }

  // A fixed, smooth three-dimensional noise field. Both shapes are sampled once.
  function hash(i, j, k) {
    let h = Math.imul(i + 37, 374761393) + Math.imul(j - 19, 668265263) + Math.imul(k + 5, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  }
  const mix = (a, b, t) => a + (b - a) * t;
  function noise(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const u = ease(x - i), v = ease(y - j), w = ease(z - k);
    function layer(kz) {
      return mix(mix(hash(i, j, kz), hash(i + 1, j, kz), u),
        mix(hash(i, j + 1, kz), hash(i + 1, j + 1, kz), u), v);
    }
    return mix(layer(k), layer(k + 1), w);
  }

  function shape(x, y, z, type) {
    const angle = Math.atan2(y, x);
    const belt = x * x + y * y;
    if (type === 1) {
      const flute = Math.cos(6 * angle + 0.78 * z + 0.12);
      const r = 0.985 + 0.147 * belt * belt * flute + 0.030 * noise(1.6 * x, 1.5 * y, 1.3 * z);
      return [0.984 * r * x, 1.072 * r * y, 0.94 * r * z];
    }
    const twist = 0.34 * y - 0.25 * z;
    const ridge = Math.cos(3 * angle - 1.46 + 1.12 * z);
    const fold = Math.cos(5 * angle + 0.58 - 1.48 * z);
    const r = 0.99 + belt * (0.143 * ridge + 0.074 * fold)
      + 0.156 * noise(1.8 * x + 0.8, 1.6 * y - 0.6, 1.7 * z + 0.3);
    return [r * (x * Math.cos(twist) + z * Math.sin(twist)) + 0.083 * y,
      r * (0.965 * y + 0.105 * x), r * (z * Math.cos(twist) - x * Math.sin(twist))];
  }

  function unit(x, y, z) {
    const k = 1 / Math.hypot(x, y, z);
    return [x * k, y * k, z * k];
  }

  function buildMesh() {
    const side = segments + 1;
    const vertices = new Float32Array(side * side * stride);
    const indices = new Uint16Array(segments * segments * 6);
    const delta = 0.0015;
    for (let j = 0; j < side; j++) {
      const lat = Math.PI * (j / segments - 0.5);
      for (let i = 0; i < side; i++) {
        const lon = TAU * (i / segments - 0.5);
        const x = Math.sin(lon) * Math.cos(lat), y = Math.sin(lat), z = Math.cos(lon) * Math.cos(lat);
        const at = (j * side + i) * stride;
        vertices.set([x, y, z], at);
        const east = [Math.cos(lon), 0, -Math.sin(lon)];
        const north = [-Math.sin(lon) * y, Math.cos(lat), -Math.cos(lon) * y];
        const offset = (d, h) => unit(x + h * d[0], y + h * d[1], z + h * d[2]);
        const ep = offset(east, delta), em = offset(east, -delta);
        const np = offset(north, delta), nm = offset(north, -delta);
        for (let type = 1; type <= 2; type++) {
          vertices.set(shape(x, y, z, type), at + 3 * type);
          const a = shape(...ep, type), b = shape(...em, type);
          const c = shape(...np, type), d = shape(...nm, type);
          const tx = a[0] - b[0], ty = a[1] - b[1], tz = a[2] - b[2];
          const sx = c[0] - d[0], sy = c[1] - d[1], sz = c[2] - d[2];
          vertices.set(unit(ty * sz - tz * sy, tz * sx - tx * sz, tx * sy - ty * sx), at + 6 + 3 * type);
        }
        // Tangent derivatives reconstruct a curved scalar field within each mesh triangle.
        const du = (printPhase(...ep) - printPhase(...em)) / (2 * delta);
        const dv = (printPhase(...np) - printPhase(...nm)) / (2 * delta);
        vertices.set(east.map((a, k) => a * du + north[k] * dv), at + 15);
        vertices[at + 18] = printPhase(x, y, z);
        if (i < segments && j < segments) {
          const n = j * side + i;
          indices.set([n, n + 1, n + side, n + 1, n + side + 1, n + side], (j * segments + i) * 6);
        }
      }
    }
    return { vertices, indices, stride };
  }

  function sceneAt(seconds) {
    const t = wrap(seconds);
    const form = Math.floor(t / 4);
    const blend = ease(clamp(t - form * 4 - 3, 0, 1));
    const weights = [0, 0, 0];
    weights[form] = 1 - blend;
    weights[(form + 1) % 3] = blend;
    const a = t * TAU / period;
    return {
      weights,
      active: blend < 0.5 ? form : (form + 1) % 3,
      yaw: 0.58 * Math.sin(a) + 0.235 * (1 - Math.cos(a)),
      pitch: 0.12 * Math.sin(a + 0.18),
      roll: 0.066 * Math.sin(a - 0.28),
      lift: 0.016 * Math.sin(2 * a)
    };
  }

  function rotation(yaw, pitch, roll) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const p = Math.cos(pitch), q = Math.sin(pitch);
    const a = Math.cos(roll), b = Math.sin(roll);
    return new Float32Array([
      a*c - b*q*s, b*c + a*q*s, -p*s,
      -b*p, a*p, q,
      a*s + b*q*c, b*s - a*q*c, p*c
    ]);
  }

  return { buildMesh, sceneAt, rotation, period, wrap, clamp };
})();
