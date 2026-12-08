'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const poster = byId('poster');
  const stage = document.querySelector('.stage');
  const svg = (name, parent, attributes = {}) => {
    const element = document.createElementNS(poster.namespaceURI, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    parent.append(element);
    return element;
  };
  const group = (parent, attributes) => svg('g', parent, attributes);
  const rect = (parent, x, y, width, height, fill) => svg('rect', parent, {x, y, width, height, fill});
  const path = (parent, d, stroke, width) => svg('path', parent, {d, stroke, 'stroke-width': width, fill: 'none'});
  const write = (parent, attributes, content) => {
    const element = svg('text', parent, attributes);
    element.textContent = content;
    return element;
  };
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = t => Math.max(0, Math.min(1, t));
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
  const fade = (element, opacity) => element.setAttribute('opacity', opacity);
  const transform = (element, value) => element.setAttribute('transform', value);
  const matrix = (element, ...values) => transform(element, 'matrix(' + values.join(' ') + ')');

  const duration = 12;
  const chapterLength = 4;
  const hold = 2.8;
  const slope = .30;
  const retreat = .62;
  const phases = [
    {chapter: 'INPUT', title: ['Data', 'blocks.'], layout: 'Stacked', metric: 'UNITS', count: '03'},
    {chapter: 'PLATFORM', title: ['Shared', 'plane.'], layout: 'Unified', metric: 'PLANES', count: '01'},
    {chapter: 'OUTPUT', title: ['Output', 'levels.'], layout: 'Measured', metric: 'COLUMNS', count: '03'}
  ];
  // Each unit keeps its mesh and field identity in all three configurations.
  // Coordinates refer to the front-left top corner, in the 540 × 960 artboard.
  const poses = [
    [
      {x: 74, y: 407, w: 226, d: 108, h: 58, tx: 447, ty: 356},
      {x: 47, y: 516, w: 226, d: 108, h: 58, tx: 70, ty: 455},
      {x: 82, y: 625, w: 226, d: 108, h: 58, tx: 452, ty: 665}
    ],
    [
      {x: 54, y: 563, w: 85, d: 160, h: 20, tx: 88, ty: 653},
      {x: 139, y: 588.5, w: 85, d: 160, h: 20, tx: 222, ty: 693},
      {x: 224, y: 614, w: 85, d: 160, h: 20, tx: 367, ty: 674}
    ],
    [
      {x: 52, y: 573, w: 81, d: 45, h: 96, tx: 76, ty: 716},
      {x: 181, y: 515.7, w: 81, d: 45, h: 192, tx: 204, ty: 751},
      {x: 310, y: 458.4, w: 81, d: 45, h: 288, tx: 451, ty: 761}
    ]
  ];
  const fields = ['KEY', 'LOC', 'ID'];
  const units = [];
  const tags = [];
  const values = [];
  const plumbs = [];

  function makeUnit(index) {
    const root = group(byId('units'));
    const top = group(root);
    rect(top, 0, 0, 240, 108, 'var(--top)');
    const lid = group(top);
    path(lid, 'M7 7H233V101H7Z', 'var(--edge)', .7);
    // Elongated ventilation slots and a compact port matrix on the lid.
    for (let n = 0; n < 17; n++) {
      const x = 19 + n * 8.1;
      const slot = rect(lid, x, 19, 3.6, 69, '#10130f');
      slot.setAttribute('rx', 1.8);
      path(lid, 'M' + (x + 4.3) + ' 20v66', 'var(--machining)', .75);
    }
    rect(lid, 171, 20, 48, 2, 'var(--machining)');
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        rect(lid, 171 + col * 7, 34 + row * 7, 2.5, 2.5, 'var(--machining)');
      }
    }
    path(lid, 'M172 77h36m-36 5h22', 'var(--edge)', 1);
    for (const x of [11, 229]) {
      for (const y of [11, 97]) svg('circle', lid, {cx: x, cy: y, r: 1.3, fill: 'var(--edge)'});
    }

    const right = group(root);
    rect(right, 0, 0, 108, 58, 'var(--side)');
    const front = group(root);
    rect(front, 0, 0, 240, 58, 'var(--front)');
    const panel = group(root);
    path(panel, 'M0 3h240M0 54h240', 'var(--edge)', .7);
    rect(panel, 10, 12, 52, 33, '#242821');
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 12; c++) {
        svg('circle', panel, {cx: 14 + c * 4, cy: 17 + r * 7, r: 1, fill: 'var(--machining)'});
      }
    }
    path(panel, 'M74 15h65m-65 5h45', 'var(--edge)', 1);
    rect(panel, 74, 34, 48, 4, '#353b2f');
    rect(panel, 74, 34, 16 - index * 4, 4, '#d5f665');
    for (let i = 0; i < 8; i++) rect(panel, 171 + i * 6.5, 14, 3, 26, 'var(--machining)');
    const number = write(root, {class: 'unit-number'}, String(index + 1).padStart(2, '0'));
    // The three circuit lanes become continuous when the tiles meet.
    const traces = group(top, {fill: 'none'});
    for (const v of [26, 54, 82]) path(traces, 'M0 ' + v + 'H240', '#b4cd77', 1.7);
    for (let i = 0; i < 3; i++) {
      rect(traces, 62 + i * 43, 23 + i * 28, 17, 6, '#d5f665');
    }
    const ticks = group(front);
    for (let i = 1; i <= index; i++) {
      path(ticks, 'M0 ' + (58 * i / (index + 1)) + 'h240', '#788b41', .3);
    }
    return {top, right, front, panel, lid, number, traces, ticks};
  }

  for (const index of [2, 1, 0]) units[index] = makeUnit(index);

  const beams = [];
  for (let i = 0; i < 5; i++) {
    const beam = rect(byId('signals'), 0, 0, 21, 1, 'url(#beam)');
    const cap = rect(byId('signals'), 0, 0, 21, 2, '#9271e4');
    beams.push({beam, cap});
  }
  const signalNote = group(byId('signals'));
  path(signalNote, 'M381 386h-40l-32 27', 'var(--ink)', 1);
  write(signalNote, {x: 387, y: 390, class: 'mono spec-label'}, 'AI');

  for (let i = 0; i < 3; i++) {
    plumbs.push(path(byId('plumbs'), '', 'var(--ink)', 1));
    const leader = path(byId('tags'), '', 'var(--ink)', 1.2);
    const pin = svg('circle', byId('tags'), {r: 2.6, fill: 'var(--ink)'});
    const tag = group(byId('tags'));
    const plate = rect(tag, -31, -12, 62, 24, '#f3f2de');
    plate.setAttribute('stroke', '#22251e');
    plate.setAttribute('stroke-width', '1');
    rect(tag, -24, -5, 10, 10, '#ff7856');
    write(tag, {class: 'mono field-name', x: -7, y: 5}, fields[i]);
    tags.push({leader, pin, tag});
    values.push(write(byId('values'), {}, String(24 * (i + 1)).padStart(2, '0')));
  }
  const registers = Array.from({length: 4}, () => path(byId('register'), '', 'var(--ink)', 1));
  const corners = [
    [[53, 676], [185, 594], [444, 672], [312, 754]],
    [[41, 595], [219, 485], [486, 565], [308, 675]],
    [[38, 667], [96, 631], [471, 743.5], [413, 779.5]]
  ];

  function renderGuides(phase, next, t, chart) {
    const points = corners[phase].map((point, i) =>
      point.map((position, axis) => mix(position, corners[next][i][axis], t)));
    byId('footprint').setAttribute('d', 'M' + points.map(p => p.join(' ')).join('L') + 'Z');
    fade(byId('construction'), .35 * (1 - chart));
    points.forEach(([x, y], i) => {
      registers[i].setAttribute('d', 'M' + (x - 5) + ' ' + y + 'h10m-5 -5v10');
    });
  }

  function renderUnit(i, p, spread, plane, chart) {
    const u = units[i];
    const {x, y, w, d, h, tx, ty} = p;
    const rx = x + w, ry = y + w * slope;
    matrix(u.top, w / 240, w * slope / 240, d / 108, -d * retreat / 108, x, y);
    matrix(u.front, w / 240, w * slope / 240, 0, h / 58, x, y);
    matrix(u.right, d / 108, -d * retreat / 108, 0, h / 58, rx, ry);
    // At the join, interior end faces disappear under the common surface.
    fade(u.right, i < 2 ? 1 - plane : 1);
    matrix(u.panel, w / 240, w * slope / 240, 0, Math.min(h, 58) / 58, x, y + Math.max(0, h - 58));
    fade(u.panel, spread);
    fade(u.lid, spread);
    fade(u.traces, plane);
    fade(u.ticks, chart);
    const fontSize = Math.min(48, d * .45, h * .8);
    matrix(u.number, 1, -retreat, 0, 1, rx + d * .10, ry - d * .1 * retreat + Math.min(h - 6, fontSize + 2));
    u.number.setAttribute('font-size', fontSize);
    fade(u.number, 1 - plane);

    // Each field has a leader anchored to the same mesh throughout the loop.
    const anchorX = i === 1 ? x + d * .32 : rx + d * .83;
    const anchorY = i === 1 ? y - d * .32 * retreat : ry - d * .83 * retreat;
    const ax = mix(anchorX, x + w * .48, plane + chart);
    const ay = mix(anchorY, y + w * .48 * slope + h, plane + chart);
    const side = tx > ax ? -1 : 1;
    const tag = tags[i];
    tag.leader.setAttribute('d', 'M' + tx + ' ' + ty + 'h' + side * 39 + 'L' + ax + ' ' + ay);
    tag.pin.setAttribute('cx', ax);
    tag.pin.setAttribute('cy', ay);
    transform(tag.tag, 'translate(' + tx + ' ' + ty + ')');
    plumbs[i].setAttribute('d', 'M' + x + ' ' + (y + h) + 'V' + (674 + i * 3));
    fade(plumbs[i], spread * .8);
    values[i].setAttribute('x', x + w * .5 + d * .5);
    values[i].setAttribute('y', y + w * .5 * slope - d * retreat - 16);
    fade(values[i], chart * chart);
  }

  function renderSignals(plane, time) {
    fade(byId('signals'), plane);
    if (plane <= 0) return;
    beams.forEach(({beam, cap}, i) => {
      const x = 181 + i * 29;
      const base = 525 + i * 8.7;
      const h = (90 + 23 * i + 10 * Math.sin(time * 2.2 - i * .65)) * plane;
      beam.setAttribute('x', x);
      beam.setAttribute('y', base - h);
      beam.setAttribute('height', h);
      cap.setAttribute('x', x);
      cap.setAttribute('y', base - h);
    });
  }

  let lastPhase = -1;
  const chapter = byId('chapter');
  const heading = byId('heading');
  const seek = byId('seek');
  const clock = byId('clock');
  function render(time) {
    const slot = Math.min(2, Math.floor(time / chapterLength));
    const next = (slot + 1) % 3;
    const t = clamp((time - slot * chapterLength - hold) / (chapterLength - hold));
    const progress = ease(t);
    const phase = t < .5 ? slot : next;
    if (lastPhase !== phase) {
      const state = phases[phase];
      stage.dataset.phase = phase;
      byId('figure-number').textContent = 'FIG. 0' + (phase + 1);
      chapter.textContent = state.chapter;
      byId('line-one').textContent = state.title[0];
      byId('line-two').textContent = state.title[1];
      byId('art-title').textContent = state.title.join(' ');
      byId('configuration').textContent = state.layout;
      byId('metric-name').textContent = state.metric;
      byId('metric').textContent = state.count;
      lastPhase = phase;
    }
    const curtain = ease(clamp((t - .28) / .22)) - ease(clamp((t - .5) / .22));
    fade(heading, 1 - curtain);
    transform(heading, 'translate(0 ' + curtain * (t < .5 ? -12 : 12) + ')');
    const weight = (id, k) => mix(Number(slot === id), Number(next === id), k);
    renderGuides(slot, next, progress, weight(2, progress));
    for (let i = 0; i < 3; i++) {
      const k = ease(clamp((t - i * .055) / .89));
      const a = poses[slot][i], b = poses[next][i];
      const p = {};
      for (const key of Object.keys(a)) p[key] = mix(a[key], b[key], k);
      p.y -= Math.sin(Math.PI * k) * (12 + 5 * i);
      const spread = weight(0, k);
      p.y += spread * 2.5 * Math.sin(time * Math.PI / 2 + i * .85);
      renderUnit(i, p, spread, weight(1, k), weight(2, k));
    }
    renderSignals(weight(1, progress), time);
    seek.value = time;
    const stamp = '00:' + String(Math.floor(time)).padStart(2, '0') + ' / 00:12';
    if (clock.textContent !== stamp) clock.textContent = stamp;
  }

  let time = 0;
  let paused = false;
  let scrubbing = false;
  let animation = 0;
  let previous = null;
  const play = byId('play');

  function tick(now) {
    if (previous !== null) time = (time + (now - previous) / 1000) % duration;
    previous = now;
    render(time);
    animation = requestAnimationFrame(tick);
  }
  function syncPlayback() {
    cancelAnimationFrame(animation);
    previous = null;
    if (!paused && !scrubbing && !document.hidden) animation = requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    paused = !paused;
    play.dataset.paused = String(paused);
    const label = paused ? '继续播放' : '暂停动画';
    play.setAttribute('aria-label', label);
    play.title = label;
    syncPlayback();
  });
  seek.addEventListener('pointerdown', event => {
    seek.setPointerCapture(event.pointerId);
    scrubbing = true;
    syncPlayback();
  });
  seek.addEventListener('lostpointercapture', () => {
    scrubbing = false;
    syncPlayback();
  });
  seek.addEventListener('input', () => {
    time = Number(seek.value);
    previous = null;
    render(time);
  });
  document.addEventListener('visibilitychange', syncPlayback);
  render(0);
  syncPlayback();
})();
