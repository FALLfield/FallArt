(() => {
  'use strict';

  const LOOP = 12;
  const CY = 846, WIDTH = 130, REST = 64;
  const center = i => 120 + 140 * i;
  const clamp = x => Math.min(1, Math.max(0, x));
  const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const colors = [
    ['#ff9600', '#ffba00'], ['#ff7000', '#ff9800'],
    ['#ff5722', '#ff9b13'], ['#ef4514', '#ff892b'],
    ['#ff5d39', '#ffb400'], ['#ff9c2c', '#ffcb49'],
    ['#ffb550', '#ffda7c'], ['#ffdaa4', '#ffe8c1']
  ];

  // Each accent has its own peak time, decay half-life and seven peak heights.
  // Short offbeats replace only the tails they rise above.
  const accents = [
    [0.60, .48, [ 78, 154, 306, 638, 306, 154,  78]],
    [0.90, .24, [104, 239, 169, 110, 121, 302, 206]],
    [1.20, .19, [185, 110, 105, 164, 380, 232, 106]],
    [1.50, .45, [334, 566, 364, 143,  88, 148, 218]],
    [1.80, .16, [ 80, 115, 228, 266, 188,  92, 107]],
    [2.10, .31, [224, 323, 392, 140, 297, 386, 215]],
    [2.55, .19, [117, 174, 122, 420, 146,  98, 118]],
    [2.70, .20, [ 72, 157, 239, 119, 310, 110, 326]],
    [3.00, .46, [109, 238,  91, 306, 589, 417, 160]],
    [3.45, .28, [215, 138, 392,  85, 186, 251, 109]],
    [3.75, .31, [338, 237, 156, 364, 472, 100,  89]],
    [4.05, .18, [135, 183, 311,  92, 206, 189, 306]],
    [4.50, .48, [491, 593, 256, 147, 240, 132,  83]],
    [4.80, .21, [114,  99, 174, 298,  86, 122, 172]],
    [5.10, .32, [354, 237, 407, 166, 107, 230, 148]],
    [5.40, .22, [143, 380, 190, 115, 334, 130, 214]],
    [6.00, .52, [104, 371, 478, 500, 292, 112,  82]],
    [6.45, .16, [251,  99, 232, 192, 184, 334, 158]],
    [6.60, .29, [144, 219, 496, 203, 136, 185, 238]],
    [7.05, .26, [ 82, 338, 239, 438, 298,  89, 181]],
    [7.50, .44, [100, 186, 335,  81, 212, 424, 530]],
    [7.80, .21, [ 94, 125, 106, 193, 458, 122, 162]],
    [8.10, .34, [240, 311, 133,  88, 199, 272, 434]],
    [8.55, .20, [ 79, 118, 402, 243, 153, 225,  93]],
    [9.00, .41, [215, 124, 356, 604, 203, 156, 320]],
    [9.30, .21, [ 88, 124, 110, 176, 386, 210, 128]],
    [9.60, .34, [142, 484, 318, 409, 198, 104, 144]],
    [10.05,.23, [210, 197, 148, 202, 413, 208,  86]],
    [10.35,.16, [106, 121, 281, 112, 182, 310, 187]],
    [10.80,.46, [180,  90, 120, 202, 442, 631, 329]],
    [11.10,.22, [ 92, 109, 153, 290, 119, 101, 441]],
    [11.40,.22, [107, 175, 291, 414, 232, 149,  91]]
  ];

  // Selection and level are separate: the cream key need not be the tallest.
  const cues = [[0, 3], [1.48, 1], [2.98, 4], [4.48, 0], [5.82, 2],
                [7.48, 6], [8.98, 3], [10.32, 5], [11.82, 3]];
  function autoTone(t) {
    let index = 3;
    for (const [at, key] of cues) if (t >= at) index = key;
    return index;
  }

  function score(t) {
    const heights = [];
    for (let i = 0; i < 7; i++) {
      if (t < .6) {
        const delay = .10 * Math.abs(i - 3);
        const x = clamp((t - delay) / (.6 - delay)) - 1;
        const spring = 1 + 2.95 * x ** 3 + 1.95 * x ** 2;
        heights.push(REST + spring * (accents[0][2][i] - REST));
        continue;
      }
      let level = 0;
      for (const [at, halfLife, peaks] of accents) {
        const age = t - at;
        const rise = .15 - .01 * i;
        if (age < -rise) break;
        if (age > 2.5) continue;
        const envelope = age < 0
          ? smooth(1 + age / rise)
          : 2 ** (-((age / (halfLife * (1.12 - .04 * i))) ** 1.55));
        level = Math.max(level, (peaks[i] - REST) * envelope);
      }
      heights.push(REST + level * (1 - smooth((t - 11.5) / .5)));
    }
    return heights;
  }

  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  function make(parent, name, attrs) {
    const element = document.createElementNS(stage.namespaceURI, name);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    parent.appendChild(element);
    return element;
  }

  colors.forEach(([top, bottom], i) => {
    const paint = make(stage.querySelector('defs'), 'linearGradient',
      { id: 'paint' + i, x1: 0, x2: 0, y1: 0, y2: 1 });
    make(paint, 'stop', {offset: 0, 'stop-color': top});
    if (i === 7) make(paint, 'stop', {offset: .5, 'stop-color': '#ffe1af'});
    make(paint, 'stop', {offset: 1, 'stop-color': bottom});
  });
  const keys = ToneEngine.names.map((name, i) => {
    const x = center(i) - WIDTH / 2;
    const group = make(byId('bands'), 'g', {
      class: 'band', role: 'button', tabindex: 0, 'data-key': i,
      'aria-label': (i + 1) + ' · ' + name, 'aria-keyshortcuts': i + 1
    });
    const bar = make(group, 'rect', {class: 'bar', x, width: WIDTH});
    const hit = make(group, 'rect', {class: 'hit', x: x - 4, width: WIDTH + 8});
    return {group, bar, hit};
  });

  const ticks = Array.from({length: 49}, (_, i) => {
    const x = 343 + i * 8.25;
    const length = i % 4 === 0 ? 10 : 5;
    return make(byId('ruler'), 'path', {
      d: 'M' + x + ' ' + (94 - length) + 'v' + (2 * length),
      stroke: '#f7d396', 'stroke-width': 2
    });
  });
  const needle = make(byId('ruler'), 'rect', {
    y: 76, width: 4, height: 36, rx: 2, fill: '#ffb400'
  });
  const two = value => String(value).padStart(2, '0');
  const entrance = [
    ['controls', 0, .27, -42], ['listen', .09, .32, 72],
    ['in', .16, .29, 35], ['color', .23, .29, 35], ['caption', .31, .29, 24]
  ];
  let lastFrame = -1, litTicks = -1;
  function typeAndScale(t, live) {
    const frames = Math.min(359, Math.floor(t * 30 + .00001));
    if (lastFrame !== frames) {
      byId('time').textContent = ':' + two(Math.floor(frames / 30)) + ':' + two(frames % 30);
      lastFrame = frames;
    }
    const position = t / LOOP * 48;
    needle.setAttribute('x', 341 + position * 8.25);
    if (litTicks !== Math.ceil(position)) {
      litTicks = Math.ceil(position);
      ticks.forEach((tick, i) => tick.setAttribute('opacity', i < litTicks ? .56 : .21));
    }
    for (const [id, delay, duration, distance] of entrance) {
      const f = live ? 1 : Math.min(clamp((t - delay) / duration),
        clamp((LOOP - t - delay * .46) / .26));
      byId(id).setAttribute('opacity', smooth(f));
      byId(id).setAttribute('transform', 'translate(0 ' + distance * (1 - f) ** 3 + ')');
    }
  }

  function meter(heights) {
    let total = 0, moment = 0;
    heights.forEach((h, i) => {
      total += h - REST;
      moment += (h - REST) * (i - 3);
      const {bar, hit} = keys[i];
      bar.setAttribute('y', CY - h / 2);
      bar.setAttribute('height', h);
      bar.setAttribute('rx', Math.min(h, WIDTH) / 2);
      const target = Math.max(132, h);
      hit.setAttribute('y', CY - target / 2);
      hit.setAttribute('height', target);
    });
    const energy = clamp(total / 1570);
    const x = 540 + 35 * moment / Math.max(300, total);
    const sx = 660 + 192 * energy, sy = 820 + 237 * energy;
    byId('warmth').setAttribute('gradientTransform',
      'translate(' + x + ' ' + CY + ') scale(' + sx + ' ' + sy + ')');
    byId('halo').setAttribute('opacity', .54 + .46 * energy);
  }

  // A note is emitted at a transient, then moves independently of the falling bar.
  const demoNotes = [
    [.13, 3, 650], [.34, 2, 340], [1.43, 1, 580], [2.02, 5, 400],
    [2.94, 4, 590], [3.67, 3, 465], [4.43, 0, 540], [5.01, 2, 470],
    [5.36, 1, 395], [5.85, 3, 525], [6.54, 2, 497], [7.43, 6, 540],
    [7.75, 4, 451], [8.49, 2, 409], [8.97, 3, 621], [9.52, 1, 489],
    [10.01, 4, 462], [10.52, 5, 630], [11.04, 6, 453]
  ];
  const glyphs = Array.from({length: 4}, () => make(byId('notes'), 'use', {}));
  let liveNotes = [], lastNote = -1;
  function floatNotes(now, live, heights, velocity) {
    if (live && velocity > 10 && now - lastNote > .44) {
      const peak = Math.max(...heights);
      const i = heights.indexOf(peak);
      liveNotes.push([now, i, Math.min(680, peak + 145)]);
      liveNotes = liveNotes.slice(-4);
      lastNote = now;
    }
    let n = 0;
    for (const [birth, band, size] of live ? liveNotes : demoNotes) {
      const u = (now - birth) / 1.62;
      if (u < 0 || u >= 1 || n >= glyphs.length) continue;
      const note = glyphs[n++];
      const phase = band * 2.4 + birth * 3;
      const x = center(band) + 54 * Math.sin(phase + 3.7 * u) + 31 * u;
      const y = CY - size / 2 - 28 - 278 * u;
      const tilt = 16 * Math.sin(phase + 5 * u);
      const scale = .72 + .29 * Math.cos(phase) + .18 * u;
      const alpha = smooth(u / .16) * (1 - smooth((u - .36) / .64));
      note.setAttribute('href', band % 3 === 2 ? '#pair' : '#eighth');
      note.setAttribute('fill', band % 2 ? '#ff7936' : '#ffb400');
      note.setAttribute('opacity', .35 * alpha * (live ? 1 : clamp((11.9 - now) / .5)));
      note.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' +
        tilt + ') scale(' + scale + ')');
    }
    for (; n < glyphs.length; n++) glyphs[n].setAttribute('opacity', 0);
  }

  const sound = byId('sound');
  let synth, audible = false, selected = -1, hovered = -1;
  let currentTime = 0;
  function select(i) {
    if (selected === i) return;
    selected = i;
    keys.forEach(({group, bar}, j) => {
      group.setAttribute('aria-pressed', i === j);
      bar.setAttribute('fill', 'url(#paint' + (i === j ? 7 : j) + ')');
    });
    if (audible) synth.choose(i);
  }
  function soundState(value) {
    audible = value;
    sound.setAttribute('aria-pressed', value);
    byId('switchText').textContent = value ? 'SOUND ON' : 'SOUND OFF';
    liveNotes = [];
    lastNote = -1;
  }
  function audioError(error) {
    console.warn('Sound unavailable', error);
    if (synth) synth.stop();
    soundState(false);
    byId('switchText').textContent = 'NO AUDIO';
  }
  function enable() {
    if (audible) return;
    try {
      if (!synth) synth = new ToneEngine();
      synth.start(selected).catch(audioError);
      soundState(true);
    } catch (error) {
      audioError(error);
    }
  }
  function toggle() {
    if (!audible) return enable();
    synth.stop();
    soundState(false);
    hovered = -1;
    select(autoTone(currentTime));
  }

  stage.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const key = event.target.closest('.band');
    hovered = key ? Number(key.dataset.key) : -1;
    if (hovered >= 0) select(hovered);
  });
  stage.addEventListener('pointerleave', () => { hovered = -1; });
  stage.addEventListener('click', event => {
    if (event.target.closest('#sound')) return toggle();
    const key = event.target.closest('.band');
    if (key) select(Number(key.dataset.key));
    enable();
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const key = event.key.toLowerCase();
    const target = event.target.closest('.band');
    if (key === 'm' || key === ' ' || (key === 'enter' && !target)) {
      event.preventDefault();
      toggle();
      return;
    }
    let i;
    if (/^[1-7]$/.test(key)) i = Number(key) - 1;
    else if (key === 'arrowright' || key === 'arrowleft') {
      i = (selected + (key === 'arrowright' ? 1 : 6)) % 7;
    } else if (key === 'enter' && target) i = Number(target.dataset.key);
    else return;
    event.preventDefault();
    select(i);
    keys[i].group.focus({preventScroll: true});
    enable();
  });

  const start = performance.now();
  let previous = start;
  const levels = new Array(7).fill(0);
  function frame(stamp) {
    const elapsed = Math.max(0, (stamp - start) / 1000);
    const dt = Math.max(0, Math.min(.1, (stamp - previous) / 1000));
    previous = stamp;
    currentTime = elapsed % LOOP;
    let heights, velocity = 0;
    if (audible) {
      const signal = synth.spectrum();
      heights = signal.map((strength, i) => {
        const delta = strength - levels[i];
        const tau = delta > 0 ? .022 : .25 - i * .016;
        const change = delta * (1 - Math.exp(-dt / tau));
        levels[i] += change;
        velocity = Math.max(velocity, change * 610);
        return REST + 610 * levels[i];
      });
    } else {
      levels.fill(0);
      select(hovered < 0 ? autoTone(currentTime) : hovered);
      heights = score(currentTime);
    }
    typeAndScale(currentTime, audible);
    meter(heights);
    floatNotes(audible ? elapsed : currentTime, audible, heights, velocity);
    requestAnimationFrame(frame);
  }
  frame(start);
})();
