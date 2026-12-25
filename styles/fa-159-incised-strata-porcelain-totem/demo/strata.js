(() => {
  'use strict';
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const { sin, cos, sqrt, max, min, floor, abs, PI } = Math;
  const TAU = PI * 2;
  const seek = parseFloat(new URLSearchParams(location.search).get('t'));
  const still = Number.isFinite(seek) && seek >= 0 ? seek :
    matchMedia('(prefers-reduced-motion: reduce)').matches ?
      Number(document.documentElement.dataset.reducedMotionT) : null;

  // Wheel coordinates in clay units. Bake the cuts once, including the crumbled lips.
  const detail = still === null ? 0.5 : 1;
  const W = canvas.width = 1080 * detail;
  const H = canvas.height = 1440 * detail;
  const cols = 2280 * detail, rows = 1280 * detail;
  const count = rows * cols;
  const X = new Float32Array(count), Y = new Float32Array(count), Z = new Float32Array(count);
  const press = new Float32Array(count), layer = new Uint8Array(count);
  const grit = new Uint8Array(count);
  const image = ctx.createImageData(W,H);
  const pixels = image.data, depth = new Float32Array(W*H), owner = new Int32Array(W*H);

  function clamp(x) { return max(0,min(1,x)); }
  function smooth(x) { x = clamp(x); return x*x*(3-2*x); }
  function bell(x) { return Math.exp(-x*x); }
  const random = new Float32Array(65536);
  let seed = 159;
  for (let i=0; i<random.length; i++) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    random[i] = seed / 2147483648 - 1;
  }
  function noise(x,y) {
    const u = floor(x), v = floor(y), a = x-u, b = y-v;
    const k = u + v*317;
    return (random[k&65535]*(1-a)+random[(k+1)&65535]*a)*(1-b) +
           (random[(k+317)&65535]*(1-a)+random[(k+318)&65535]*a)*b;
  }

  function carve() {
    for (let j=0; j<rows; j++) {
      const v = j/(rows-1), cap = smooth((v-.78)/.22);
      const r0 = (269 + 83*smooth(v*13) + 36*sin(v*13-1) - 95*smooth((v-.61)*4)) *
        (1 - cap*.35) * min(1,sqrt((1-v)*10));
      const base = 1230*(v-.035*cap-.064*max(0,(v-.9)*10)**2);
      const bend = smooth(v*7)*(1-cap);
      for (let i=0; i<cols; i++) {
        const p = i+j*cols, a = TAU*i/cols;
        const s = sin(a), c = cos(a);
        const fold = sin(3*a + 6*v + sin(8*v)) + .46*cos(5*a-9*v) + .21*sin(8*a+5*v);
        const crag = .65*cos(4*a+11*v)+.45*sin(2*a-16*v)+.38*sin(6*a-5*v);
        const x = 360*s, z = 360*c;
        const w = noise(x*.02+v*18,z*.02-v*11);
        const cliff = bend*(62*fold + 38*crag + 12*w);
        const r = r0*(1+.27*Math.tanh(.6*fold+.5*crag+.12*w+.23*cos(25*v-2*a)));
        // A dipping seam and buried lenses redirect the bedding around the outcrops.
        const lens = 6.5*bell((v-.48)*9)*bell((c-.98)*5)
                   - 4.4*bell((v-.69)*7)*bell((s+.99)*5)
                   + 3.5*bell((v-.22)*10)*bell((s-.94)*5);
        const h = v*24 + bend*(lens + 1.12*sin(a*2-v*8) + .54*sin(a*5+v*12)+.26*w)
          + .078*noise(x*.07+v*43,z*.07-v*66) + .036*noise(x*.32+v*76,z*.32-v*150);
        const m = floor(h+3), f = h+3-m;
        const u = a*354 + 48*m;
        const rough = noise(u*.18,h*2)*.28 + noise(u*.73,h*9)*.14 + random[p&65535]*.08;
        const crack = noise(u*.11+h*.4,v*108);
        const tooth = a*232/TAU + m*13 + .93*noise(u*.066,m*8) +
          .33*noise(u*.046,h*2) + .29*sin(4*f+a*19) + rough*.44 +
          .32*crack + .4*cos(a*8+v*101);
        const rib = abs(2*(tooth-floor(tooth)) - 1);
        const cut = clamp(min(f,1-f)*5.2 + rough*.53);
        const fin = clamp(1.4-rib*2.25 + rough*.66);
        const edge = sqrt(cut);
        const lift = 31*edge + cut*(fin*13 + rough*9 + 5*crack) + 9*noise(u*.06,h*1.5) + 6*sin(4.7*m);
        const radius = r + lift*(1-cap);
        X[p] = radius*s + 32*sin(7*v) + 33*v;
        Z[p] = radius*c + 26*sin(10*v+.5);
        Y[p] = base + cliff + lift*(.65*cap+.32*bend) + bend*(3*crack + 6*(f-.5)) + 9*bend*w;
        layer[p] = m;
        grit[p] = 255*clamp(.11+.37*edge+.43*fin+rough*.34+.11*crack);
        press[p] = bend*(.45+edge*.55);
      }
    }
  }

  const coal = [30,32,40], clay = [228,112,88], ice = [148,203,237];
  const lime = [203,218,130], ivory = [246,239,216];
  const glazes = [coal,clay,ice,lime,lime,ivory,coal,ice,clay,coal,clay,ice,lime,ivory];
  const sand = [247,205,159], moss = [157,162,124];
  const colors = new Float32Array(96);
  let pointerX=0, pointerY=0, mode=0;
  function glaze(t) {
    for (let k=0; k<32; k++) {
      const warm = k>=22 || k<=4 || k===12 ? coal : k%2 ? sand : moss;
      const cold = glazes[k%glazes.length];
      const phase = (t*(mode+1)+mode*4+.68*sin(k*.42)+12)%12;
      const b = smooth((phase-2.8)/.4)*(1-smooth((phase-6.8)/.4));
      const a = 1-smooth((phase-2.8)/.4)+smooth((phase-10.8)/.4);
      for (let l=0; l<3; l++) colors[k*3+l] = a*cold[l]+b*warm[l]+(1-a-b)*coal[l];
    }
  }

  function project(time) {
    depth.fill(-2000);
    const angle = time + pointerX*.85;
    const s = sin(angle), c = cos(angle);
    const swell = Array.from({length:32},(_,i)=> 12*sin(i*.68+time*2));
    for (let p=0; p<count; p++) {
      const size = 1 + press[p]*swell[layer[p]]*.0026;
      const x = (X[p]*c+Z[p]*s)*size;
      const z = (Z[p]*c-X[p]*s)*size;
      const y = Y[p];
      const ix = floor(W*.5 + (x-13*c)*.942*detail);
      const iy = floor(H*.9 - (y*.99-z*.155)*detail);
      if (ix<0 || iy<0 || ix>=W-1 || iy>=H-1) continue;
      const k = iy*W+ix, d = z*.99+y*.155;
      if (d>depth[k]) {depth[k]=d; owner[k]=p;}
      if (d>depth[k+1]) {depth[k+1]=d; owner[k+1]=p;}
      if (d>depth[k+W]) {depth[k+W]=d; owner[k+W]=p;}
      if (d>depth[k+W+1]) {depth[k+W+1]=d; owner[k+W+1]=p;}
    }
  }
  // Close gaps where the oblique face is stretched across several screen samples.
  function seal() {
    for (let i=W*4; i<depth.length-W*4; i++) {
      let d = depth[i];
      for (let j=1; j<=3; j++) {
        const a = min(depth[i-j],depth[i+j]);
        const b = min(depth[i-j*W],depth[i+j*W]);
        const z = max(a,b);
        if (d < z-9) {
          const k = a>b ? j : j*W;
          owner[i] = owner[depth[i-k]<depth[i+k]?i-k:i+k];
          depth[i] = d = z-4;
        }
      }
    }
  }
  function shade(time) {
    const light = -.58 + .4*sin(time*2-.7) + pointerX;
    const up = .98 - pointerY*.55;
    const step = Math.round(light*6)-W*Math.round(up*6);
    const far = Math.round(light*42*detail)-W*Math.round(up*42*detail);
    pixels.fill(255);
    for (let y=1; y<H-1; y++) {
      for (let x=1; x<W-1; x++) {
        const k = y*W+x, pos = k*4;
        let d = depth[k], p = owner[k];
        if (d < -1500) {
          if (y>H*.79) {
            const u = (x/W-.51)*4.15, v = (y/H-.915)*32;
            const a = (112*bell(u)*bell(v)+170*bell(u*.96)*bell((v-.33)*2.4))*smooth((.5-abs(x/W-.5))*12);
            pixels[pos]=pixels[pos+1]=pixels[pos+2]=255-a;
          }
          continue;
        }
        const dx = (depth[k-1]-depth[k+1])*.5*detail;
        const dy = (depth[k+W]-depth[k-W])*.5*detail;
        const dot = (dx*light + dy*up + .65)/sqrt((1+dx*dx+dy*dy)*(.44+light*light+up*up));
        const occlusion = clamp((depth[k+step]-d)*.065*detail);
        const shadow = clamp((depth[k+far]-d-12)*.015);
        const grain = grit[p]/255;
        const ao = (.52+.58*grain)*(1-.42*occlusion)*(1-.51*shadow);
        const wide = 16*detail;
        const slope = ((depth[k-wide]-depth[k+wide])*light +
          (depth[k+wide*W]-depth[k-wide*W])*up)/32;
        const fill = .72+.34*clamp(.62+slope*.75);
        const l = ao*(.86+.31*max(-.75,dot))*fill;
        const idx = layer[p]*3;
        const enamel = clamp(1-colors[idx]/105);
        const shine = 43 + enamel*(100+270*clamp(.5+slope*.72));
        const highlight = max(0,dot-.39)*grain*ao*shine*fill;
        pixels[pos] = colors[idx]*l+highlight;
        pixels[pos+1] = colors[idx+1]*l+highlight;
        pixels[pos+2] = colors[idx+2]*l+highlight;
      }
    }
    ctx.putImageData(image,0,0);
  }
  function frame(t) {
    const time = TAU*(t%12)/12;
    glaze(t%12);
    project(time);
    seal();
    shade(time);
  }
  function update() { if (still!==null) frame(still); }
  canvas.onpointermove = e => {
    pointerX = 2*e.offsetX/canvas.clientWidth-1;
    pointerY = 2*e.offsetY/canvas.clientHeight-1;
    update();
  };
  canvas.onpointerleave = () => {pointerX=pointerY=0; update();};
  canvas.onclick = () => {mode=(mode+1)%3; update();};
  canvas.onkeydown = e => {
    if (e.key===' ' || e.key==='Enter') {e.preventDefault(); canvas.click();}
  };
  carve();
  if (still!==null) frame(still);
  else {
    const start = performance.now();
    function loop(now) {
      frame(max(0,now-start)*.001);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
})();
