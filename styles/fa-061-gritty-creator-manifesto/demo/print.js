'use strict';

const Press = (() => {
  const W = 720, H = 1280, TAU = 2 * Math.PI;
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  function rng(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function sheet(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function line(ctx, x, y, x2, y2, color, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function cross(ctx, x, y, s, color) {
    line(ctx, x-s, y, x+s, y, color);
    line(ctx, x, y-s, x, y+s, color);
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.arc(x, y, s*.47, 0, TAU); ctx.stroke();
  }
  function label(ctx, words, x, y, size, color, tracking = 1.3, align = 'left') {
    ctx.save();
    ctx.font = '600 ' + size + 'px Menlo, Consolas, monospace';
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
    const advance = ctx.measureText('M').width + tracking;
    if (align === 'right') x -= words.length * advance - tracking;
    for (const letter of words) { ctx.fillText(letter, x, y); x += advance; }
    ctx.restore();
  }

  // Each contour is a die cut. Counters and bowls use the same piece of type metal.
  const alphabet = {
    F: [55, 'M0 0H55V23H23V60H49V82H23V140H0Z'],
    O: [68, 'M14 0H54L68 18V122L54 140H14L0 122V18ZM27 22L23 29V111L27 118H41L45 111V29L41 22Z'],
    R: [66, 'M0 0H51L64 17V73L52 86L67 140H42L24 86H23V140H0ZM23 22V65H36L41 59V29L36 22Z'],
    M: [85, 'M0 0H27L43 61L59 0H85V140H62V59L48 108H38L23 59V140H0Z'],
    U: [65, 'M0 0H23V110L28 118H37L42 110V0H65V122L52 140H13L0 122Z'],
    N: [67, 'M0 0H23L45 77V0H67V140H45L22 65V140H0Z'],
    I: [26, 'M0 0H26V140H0Z'],
    T: [63, 'M0 0H63V24H43V140H20V24H0Z'],
    S: [63, 'M13 0H49L62 16V44H39V28L35 22H28L23 28V46L62 81V123L49 140H13L0 123V96H23V113L27 118H35L39 112V94L0 60V17Z'],
    E: [56, 'M0 0H56V23H23V58H49V81H23V117H57L49 140H0Z']
  };
  const typeCache = new Map();
  function typeBlock(word, ink, worn, seed, width, height) {
    const key = [word, ink, worn, width, height, seed].join('|');
    if (typeCache.has(key)) return typeCache.get(key);
    const canvas = sheet(width, height), ctx = canvas.getContext('2d');
    const chars = Array.from(word), gap = 5;
    const units = chars.reduce((sum, ch) => sum + alphabet[ch][0] + gap, -gap);
    ctx.save(); ctx.scale(width / units, height / 140);
    ctx.fillStyle = ink;
    for (const ch of chars) {
      ctx.fill(new Path2D(alphabet[ch][1]), 'evenodd');
      ctx.translate(alphabet[ch][0] + gap, 0);
    }
    ctx.restore();
    const rand = rng(seed);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = worn;
    ctx.beginPath();
    const pitch = 4.9;
    for (let row = 0; row*pitch < height; row++) {
      for (let col = 0; col*pitch < width; col++) {
        const x = pitch*(col + (row%2)*.5);
        const y = pitch*row + .12*(rand()-.5);
        const weight = clamp(.43+.35*Math.cos(.010*x+.016*y)+.22*Math.sin(x*.027-y*.013));
        const r = .16 + .8*weight*weight;
        ctx.moveTo(x+r,y); ctx.arc(x,y,r,0,TAU);
      }
    }
    ctx.globalAlpha = .43; ctx.fill();
    ctx.globalAlpha = .75; ctx.globalCompositeOperation = 'destination-out';
    for (let i=0; i < width*height*.003; i++) {
      const x=rand()*width, y=rand()*height, s=.25+rand()**4*1.8;
      ctx.fillRect(x,y,s,s*(.5+rand()));
    }
    ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
    typeCache.set(key,canvas);
    return canvas;
  }
  function paper() {
    const c = sheet(W,H), ctx = c.getContext('2d'), data = ctx.createImageData(W,H);
    const rand = rng(61021);
    for (let i=0;i<data.data.length;i+=4) {
      const a=rand(), b=rand();
      const v=a<.53 ? 14:251;
      data.data[i]=v; data.data[i+1]=v-2; data.data[i+2]=v-4;
      data.data[i+3]=4+Math.floor(28*b*b);
    }
    ctx.putImageData(data,0,0);
    for (let i=0;i<6500;i++) {
      const x=rand()*W,y=rand()*H,r=.25+rand()**6*1.5;
      ctx.fillStyle=i%3===0?'rgba(255,238,210,.36)':'rgba(35,17,27,.22)';
      ctx.fillRect(x,y,r*(.6+rand()),r);
    }
    for (let i=0;i<210;i++) {
      const x=rand()*W,y=rand()*H;
      line(ctx,x,y,x+rand()*4-2,y+1+rand()*5,'rgba(248,226,199,.26)',.55+rand()*.55);
    }
    return c;
  }

  // An irregular ring of wedge-shaped gouges, cut once and reused as a relief plate.
  function rays(color, n, seed, inside, jitter) {
    const c=sheet(640,640), ctx=c.getContext('2d'), rand=rng(seed);
    ctx.translate(320,320); ctx.fillStyle=color;
    for(let i=0;i<n;i++) {
      const a=i*TAU/n, w=(.38+.22*rand())*TAU/n;
      const r=293+(rand()-.5)*jitter+4*Math.sin(3*a);
      const core=inside+rand()*13;
      ctx.beginPath();
      ctx.moveTo(core*Math.cos(a),core*Math.sin(a));
      ctx.lineTo((r-13)*Math.cos(a-.36*w),(r-13)*Math.sin(a-.36*w));
      ctx.lineTo(r*Math.cos(a-.27*w),r*Math.sin(a-.27*w));
      ctx.lineTo((r+1)*Math.cos(a+.53*w),(r+1)*Math.sin(a+.53*w));
      ctx.lineTo((core-5)*Math.cos(a+.2*w),(core-5)*Math.sin(a+.2*w));
      ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation='destination-out';
    for(let i=0;i<14500;i++) {
      ctx.fillRect(rand()*640-320,rand()*640-320,.7+rand()*2,.6+rand()*1.4);
    }
    return c;
  }
  return {W,H,TAU,clamp,rng,sheet,line,cross,label,typeBlock,paper,rays};
})();
