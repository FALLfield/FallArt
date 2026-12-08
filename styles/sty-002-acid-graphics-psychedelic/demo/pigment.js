/* All distances are in units of a 600-wide plate. The extra bleed is sampled
   when the liquid folds back across an edge of the visible stage. */
const Pigment = (() => {
  'use strict';

  const width = 600;
  const height = width * 16 / 9;
  const bleed = 112;
  const scale = 1.5;
  const tw = Math.round((width + 2 * bleed) * scale);
  const th = Math.round((height + 2 * bleed) * scale);
  const tau = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }

  function randomSource(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const noiseRandom = randomSource(21483);
  const knots = Float32Array.from({ length: 65536 }, () => noiseRandom() * 2 - 1);
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let u = x - ix, v = y - iy;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const a = (iy & 255) << 8, b = ((iy + 1) & 255) << 8;
    const l = ix & 255, r = (ix + 1) & 255;
    return mix(mix(knots[a + l], knots[a + r], u), mix(knots[b + l], knots[b + r], u), v);
  }

  // Each sextuple is an original cubic segment: two handles and an endpoint.
  const orange = [
    [219,-206],
    [234,-96,184,-18,159,36], [127,104,162,123,117,160],
    [95,178,46,187,42,226], [37,265,68,281,117,288],
    [174,296,223,286,255,332], [277,366,268,392,306,419],
    [345,454,394,444,420,406], [472,335,431,286,461,210],
    [485,149,501,114,497,70], [494,30,525,-20,568,-74],
    [546,-129,462,-148,434,-86], [410,-38,456,4,430,42],
    [409,75,367,83,349,116], [342,132,335,150,323,146],
    [311,140,322,104,328,86], [347,36,315,22,302,-12],
    [292,-43,320,-113,287,-164], [272,-198,233,-218,219,-206]
  ];
  const cyan = [
    [641,-180],
    [607,-43,554,73,527,169], [500,257,505,357,444,430],
    [399,485,357,492,300,477], [223,456,163,435,111,460],
    [73,478,64,501,87,515], [103,525,135,518,149,534],
    [172,560,142,598,113,616], [81,638,68,663,94,686],
    [121,712,171,699,204,733], [237,768,227,803,265,807],
    [294,811,315,778,347,789], [383,802,419,829,417,863],
    [414,908,364,927,320,955], [246,999,198,1028,149,1106],
    [129,1139,112,1181,103,1233], [179,1246,269,1238,326,1213],
    [317,1121,362,1065,430,1038], [501,1010,553,985,551,924],
    [550,865,485,835,483,785], [480,748,525,725,516,681],
    [509,639,456,624,456,572], [457,521,513,483,544,415],
    [576,343,538,315,560,247], [589,162,660,91,693,22],
    [726,-47,731,-111,730,-188], [699,-190,661,-190,641,-180]
  ];
  const back = [
    [478,-202], [505,-60,471,34,441,141], [415,233,450,284,426,373],
    [402,469,334,481,278,467], [352,504,422,470,460,511],
    [498,549,433,612,435,675], [435,750,512,797,535,849],
    [568,923,546,967,485,1014], [441,1044,417,1104,443,1221],
    [591,1240,735,1239,891,1236], [899,751,914,188,882,-215],
    [757,-222,581,-217,478,-202]
  ];

  // Sample exact segment distances on a coarse grid, retaining subpixel
  // silhouette positions. Row intersections determine the inside sign.
  const step = 2, gw = Math.ceil(tw / scale / step) + 1, gh = Math.ceil(th / scale / step) + 1;
  function distanceField(curves) {
    const dist = new Float32Array(gw * gh).fill(128 * 128);
    const crossings = Array.from({ length: gh }, () => []);
    function edge(ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay;
      const inv = 1 / Math.max(.00001, dx * dx + dy * dy);
      const xmin = Math.max(0, Math.floor((Math.min(ax, bx) + bleed - 128) / step));
      const xmax = Math.min(gw - 1, Math.ceil((Math.max(ax, bx) + bleed + 128) / step));
      const ymin = Math.max(0, Math.floor((Math.min(ay, by) + bleed - 128) / step));
      const ymax = Math.min(gh - 1, Math.ceil((Math.max(ay, by) + bleed + 128) / step));
      for (let j = ymin; j <= ymax; j++) {
        const y = j * step - bleed;
        if ((ay > y) !== (by > y)) crossings[j].push(ax + (y - ay) * dx / dy);
        for (let i = xmin; i <= xmax; i++) {
          const x = i * step - bleed, k = j * gw + i;
          const t = clamp(((x - ax) * dx + (y - ay) * dy) * inv);
          const ex = x - ax - t * dx, ey = y - ay - t * dy;
          dist[k] = Math.min(dist[k], ex * ex + ey * ey);
        }
      }
    }
    let [ax, ay] = curves[0];
    for (let i = 1; i < curves.length; i++) {
      const [cx, cy, dx, dy, bx, by] = curves[i];
      const n = Math.max(6, Math.ceil((Math.hypot(cx - ax, cy - ay) +
        Math.hypot(dx - cx, dy - cy) + Math.hypot(bx - dx, by - dy)) / 6));
      let px = ax, py = ay;
      for (let j = 1; j <= n; j++) {
        const t = j / n, s = 1 - t;
        const x = s*s*s*ax + 3*s*s*t*cx + 3*s*t*t*dx + t*t*t*bx;
        const y = s*s*s*ay + 3*s*s*t*cy + 3*s*t*t*dy + t*t*t*by;
        edge(px, py, x, y);
        px = x; py = y;
      }
      ax = bx; ay = by;
    }
    for (let j = 0; j < gh; j++) {
      const xs = crossings[j].sort((a, b) => a - b);
      let at = 0;
      for (let i = 0; i < gw; i++) {
        while (at < xs.length && xs[at] <= i * step - bleed) at++;
        const k = j * gw + i;
        dist[k] = Math.sqrt(dist[k]) * ((at & 1) ? 1 : -1);
      }
    }
    return dist;
  }

  function sample(field, i, fx, fy) {
    return mix(mix(field[i], field[i + 1], fx), mix(field[i + gw], field[i + gw + 1], fx), fy);
  }

  // Stretched pockets concentrate the foam in a few streams. The clear
  // passages between pockets let transparent pigment read at a distance.
  const pockets = [
    [213,55,69,140,.44], [142,222,99,31,.24], [284,215,103,58,-.55],
    [340,374,68,39,.78], [532,226,21,111,.28], [470,394,18,68,.44],
    [211,505,104,29,.23], [305,560,105,57,.65], [312,664,64,93,-.64],
    [154,655,55,30,-.36], [265,760,42,42,.4], [458,903,29,53,-.5],
    [347,1023,101,35,-.67], [574,741,59,96,-.45]
  ].map(([x,y,a,b,angle]) => ({x,y,a,b,c:Math.cos(angle),s:Math.sin(angle)}));
  function foamField() {
    const field = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * step - bleed, y = j * step - bleed;
      let nearest = 50;
      for (const p of pockets) {
        const dx = x - p.x, dy = y - p.y;
        const a = (dx*p.c + dy*p.s)/p.a, b = (dy*p.c - dx*p.s)/p.b;
        nearest = Math.min(nearest, a*a + b*b);
      }
      field[j*gw+i] = clamp(Math.exp(-nearest*.79) + .15*noise(x*.032,y*.028));
    }
    return field;
  }

  function perforate(warm, cool, resin, foam) {
    const rand = randomSource(48271);
    const holes = [], buckets = new Map();
    const gap = new Float32Array(tw * th).fill(12);
    const depth = new Uint8Array(tw * th), variety = new Uint8Array(tw * th);
    const light = new Uint8Array(tw * th);
    function insert(x, y, radius, angle, ratio, authored) {
      const k = Math.round((y + bleed) / step)*gw + Math.round((x + bleed) / step);
      const film = Math.max(warm[k], cool[k], resin[k] - 20);
      if (film < radius * .88 + 2) return;
      if (!authored && foam[k] < .16 + .66*rand()) return;
      const a = radius, b = radius * ratio, cs = Math.cos(angle), sn = Math.sin(angle);
      const gx = Math.floor((x + bleed)/32), gy = Math.floor((y + bleed)/32);
      for (let j = gy-2; j <= gy+2; j++) for (let i = gx-2; i <= gx+2; i++) {
        const bucket = buckets.get(j*64+i);
        if (!bucket) continue;
        for (const h of bucket) {
          const dx = x-h.x, dy = y-h.y, rr = dx*dx+dy*dy;
          if (rr >= (a+h.a+2)**2) continue;
          if (rr < .001) return;
          const inv = 1/Math.sqrt(rr), nx = dx*inv, ny = dy*inv;
          const r1 = 1/Math.hypot((nx*cs+ny*sn)/a,(ny*cs-nx*sn)/b);
          const r2 = 1/Math.hypot((nx*h.cs+ny*h.sn)/h.a,(ny*h.cs-nx*h.sn)/h.b);
          if (1/inv < r1+r2+Math.min(a,h.a)*.05+.28) return;
        }
      }
      const h = {x,y,a,b,cs,sn,seed:rand(),bend:(rand()-.5)*.58,skew:(rand()-.5)*.35};
      const key = gy*64+gx;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(h);
      holes.push(h);
    }
    [
      [205,63,37,-1.12,.79],[256,151,29,-.58,.71],[345,116,46,-1,.7],
      [91,224,36,-.55,.73],[146,244,31,-.91,.64],[193,254,24,-.8,.75],
      [322,357,32,-.98,.76],[366,385,24,-.8,.86],[518,259,15,-1.28,.75],
      [205,493,25,.17,.66],[286,526,32,-.15,.71],[335,550,31,-.62,.8],
      [275,592,26,-.65,.73],[326,624,28,-.81,.67],[287,667,34,-1.3,.62],
      [160,658,21,-.3,.7],[261,765,16,-.94,.88],[373,713,24,-1.2,.66],
      [458,906,24,-1.1,.83],[347,1026,31,-.7,.56]
    ].forEach(p => insert(...p, true));
    for (const [lo, hi, attempts] of [[12,29,880],[5,13,3400],[1.9,5.2,12500],[.65,2.1,34000],[.34,.82,54000]]) {
      for (let n=0; n<attempts; n++) {
        const x = -bleed + rand()*(tw/scale-2), y = -bleed + rand()*(th/scale-2);
        const angle = -.8 + .85*Math.sin(y*.013+x*.006) + (rand()-.5)*.95;
        insert(x,y,mix(lo,hi,rand()),angle,.55+rand()*.43,false);
      }
    }
    for (const h of holes) {
      const reach = 1.4*h.a + 4;
      const x0 = Math.max(0,Math.floor((h.x+bleed-reach)*scale));
      const x1 = Math.min(tw-1,Math.ceil((h.x+bleed+reach)*scale));
      const y0 = Math.max(0,Math.floor((h.y+bleed-reach)*scale));
      const y1 = Math.min(th-1,Math.ceil((h.y+bleed+reach)*scale));
      for (let j=y0; j<=y1; j++) for(let i=x0; i<=x1; i++) {
        const dx=(i+.5)/scale-bleed-h.x, dy=(j+.5)/scale-bleed-h.y;
        let u=(dx*h.cs+dy*h.sn)/h.a, v=(dy*h.cs-dx*h.sn)/h.b;
        u += h.bend*(v*v-.21);
        v *= 1+h.skew*clamp(u,-1,1);
        const rad=Math.sqrt(u*u+v*v-.28*Math.min(1,u*u*v*v));
        const d=(rad-1)*h.b, k=j*tw+i;
        if (d >= gap[k]) continue;
        gap[k]=d;
        depth[k]=clamp(rad)*255;
        variety[k]=h.seed*255;
        light[k]=128+120*clamp((-dx*.65-dy*.76)/Math.max(1,Math.hypot(dx,dy)),-1,1);
      }
    }
    return {gap,depth,variety,light};
  }

  function palette(stops) {
    const table = new Uint8Array(256 * 3);
    for (let i=0; i<256; i++) {
      const u=i/255*(stops.length-1), j=Math.min(stops.length-2,Math.floor(u));
      for (let c=0;c<3;c++) table[i*3+c]=mix(stops[j][c],stops[j+1][c],u-j);
    }
    return table;
  }
  const warmInk = palette([[40,20,29],[89,32,21],[168,47,10],[247,62,3],[255,101,5],[255,164,43]]);
  const coolInk = palette([[5,36,49],[6,91,111],[2,167,182],[0,222,215],[28,243,207],[150,252,205]]);
  const acidInk = palette([[7,52,58],[5,116,53],[19,198,45],[92,240,17],[200,249,8],[250,249,32]]);
  const spectrum = palette([[22,19,54],[63,45,175],[4,153,198],[43,214,169],[239,184,61],
    [246,91,55],[181,41,114],[68,31,133],[22,19,54]]);

  // Short chains of folded coordinates make small, faceted rosettes.
  // Their support fades away before the repeating symmetry becomes visible.
  function relief(x,y) {
    const upper = y < 450;
    const dx = (x-(upper?358:390))/(upper?45:55), dy=(y-(upper?319:716))/(upper?43:45);
    const mask = 1-dx*dx-dy*dy;
    if (mask <= 0) return 0;
    let a=dx*2.4, b=dy*2.4, petals=0;
    for (let i=0;i<3;i++) {
      const r=Math.hypot(a,b), angle=Math.atan2(b,a);
      const wedge=Math.abs((angle+Math.PI+tau/12)%(tau/6)-tau/12);
      a=r*Math.cos(wedge)*2.1-1.04;
      b=r*Math.sin(wedge)*2.1-.31;
      const ridge=1-Math.abs(Math.sin(9.8*Math.hypot(a,b)+1.4*b));
      petals += (ridge**3-.18)/(i+1);
    }
    return mask*mask*petals;
  }

  function makePlate() {
    const warm=distanceField(orange), cool=distanceField(cyan), resin=distanceField(back);
    const foam=foamField(), holes=perforate(warm,cool,resin,foam);
    const plate=document.createElement('canvas');
    plate.width=tw; plate.height=th;
    const ctx=plate.getContext('2d',{alpha:false});
    const pixels=ctx.createImageData(tw,th), out=pixels.data;
    const grain=randomSource(90163);
    for (let j=0; j<th; j++) {
      const y=(j+.5)/scale-bleed, gy=(y+bleed)/step;
      const row=Math.floor(gy)*gw, fy=gy-Math.floor(gy);
      for (let i=0; i<tw; i++) {
        const x=(i+.5)/scale-bleed, gx=(x+bleed)/step, fx=gx-Math.floor(gx);
        const grid=row+Math.floor(gx), k=j*tw+i;
        const dw=sample(warm,grid,fx,fy), dc=sample(cool,grid,fx,fy), db=sample(resin,grid,fx,fy);
        const d=Math.max(dw,dc), cold=dc>dw;
        const n=noise(x*.009+9,y*.0062-3);
        const smoke=noise(.014*x+.004*y+1.8*n,.005*y-.008*x);
        const grit=(grain()+grain()-1);
        let r=8+1.8*n, g=10+2.1*n, b=15+3.4*n;
        // The carrier is visible through and beside the perforated film.
        if (db > -5) {
          const fold=db*.070+3*n+1.8*smoke;
          const shine=.5+.5*Math.sin(fold);
          const fog=smooth(.18,.95,shine)*(.46+.30*noise(x*.04,y*.012));
          const edge=smooth(-4,2,db);
          r += edge*(13+62*fog); g += edge*(5+34*fog); b += edge*(10+38*fog);
          const tracer=Math.exp(-Math.abs(Math.sin(fold*.67+1.5))*24)*.56;
          r += 60*tracer; g+=24*tracer; b+=79*tracer;
          // A submerged streak of cinnabar emerges down the return current.
          const streak=Math.abs(db-(43+16*n+10*smoke));
          const ember=(1-smooth(1,24,streak))*smooth(443,615,y);
          r=mix(r,247,ember); g=mix(g,62+28*shine,ember); b=mix(b,14,ember);
        }
        if (d > -4) {
          const density=sample(foam,grid,fx,fy);
          const middle=smooth(6,52,d);
          const channel=noise(x*.025+2.2*n+smoke,y*.019+1.8*smoke);
          const thread=noise(x*.064+2.9*channel,y*.038+1.1*n);
          const vein=d*(.091+.009*n)+2.8*n+1.93*smoke+.66*channel+.20*thread;
          const ripple=.5+.5*Math.sin(vein);
          const scint=noise(.19*x+3.4*channel,.13*y+2*thread);
          const granules=grit*9+scint*7+thread*4;
          let tone=.81-.20*middle-.26*density+.20*n+.15*smoke+.11*channel+.085*ripple;
          if (!cold) tone -= .10*density*middle;
          const t=Math.floor(clamp(tone)*255)*3;
          const ink=cold?coolInk:warmInk;
          let pr=ink[t], pg=ink[t+1], pb=ink[t+2];
          if (cold) {
            const acid=smooth(.08,.72,.63*Math.sin(vein*.64+.5)+.61*n+.12*channel+
              .3*smooth(423,510,x)-.27*density+.09);
            pr=mix(pr,acidInk[t],acid); pg=mix(pg,acidInk[t+1],acid); pb=mix(pb,acidInk[t+2],acid);
          }
          // Interference mostly lives in narrow seams and pooled corners.
          const pool=cold ?
            Math.max(1-Math.hypot((x-154)/92,(y-669)/94),1-Math.hypot((x-425)/95,(y-908)/123)) :
            Math.max(1-Math.hypot((x-362)/77,(y-387)/85),1-Math.hypot((x-377)/91,(y-85)/148));
          const seam=Math.exp(-Math.abs(d-(4+2*n))*.51);
          const capillary=Math.max(0,1-Math.hypot((x-360)/92,(y-100)/115))*
            Math.exp(-Math.abs(d-9)*.085);
          const wash=clamp(.85*Math.max(0,pool)+seam*(cold?.86:.53)+.75*capillary+.12*smooth(.44,.8,smoke));
          const fine=vein*3.1+1.22*thread+.43*scint+.48*Math.sin(vein*2+.7*thread);
          const phase=vein*.41+.18*channel+.075*Math.sin(fine);
          const hue=Math.floor((phase-Math.floor(phase))*255)*3;
          const hair=.5+.5*Math.sin(fine*3.8+.66*scint);
          const tint=clamp(wash*(.48+.36*hair+.19*Math.sin(fine)));
          pr=mix(pr,spectrum[hue],tint); pg=mix(pg,spectrum[hue+1],tint); pb=mix(pb,spectrum[hue+2],tint);
          const etched=(hair**9-.16)*(11+19*wash)*(.48+.52*middle);
          const emboss=relief(x+1.7*channel,y+1.3*thread);
          const skirt=Math.exp(-Math.abs(d-1.2)*1.3);
          pr += etched+granules+emboss*60+skirt*37;
          pg += etched+granules*.74+emboss*65+skirt*(cold?54:27);
          pb += etched+granules*.66+emboss*84+skirt*42;
          const opacity=smooth(-.63,.67,d);
          r=mix(r,pr,opacity); g=mix(g,pg,opacity); b=mix(b,pb,opacity);
          const leak=Math.exp(-Math.abs(d+1.35)*2.4)*(1-opacity)*(.57+.25*n);
          r+=leak*(cold?17:148); g+=leak*(cold?97:25); b+=leak*(cold?131:39);
        }
        // Thin menisci refract the surrounding colour; the centre remains
        // transparent to a dark carrier. Only occasional cells trap an echo.
        const pd=holes.gap[k];
        if (pd<4 && (d>1 || db>15)) {
          const v=holes.variety[k]/255, z=holes.depth[k]/255, lit=holes.light[k]/255;
          const lens=Math.exp(-Math.abs(pd+.26)*1.9);
          const bevel=Math.exp(-Math.abs(pd-1.32)*1.23);
          const island=smooth(-.55,.55,-pd);
          const iridescent=v>.76 ? .68 : .14;
          const echo=(v>.82 && v<.97) ? Math.exp(-Math.abs(z-(.54+v*.11))*19)*iridescent : 0;
          const lamp=(.12+.88*lit*lit)*lens;
          const base=9+8*v+5*n+4*smoke;
          r=mix(r,base+(cold?-1:4)+echo*68+r*.10*z**6,island);
          g=mix(g,base+(cold?4:-3)+echo*20+g*.085*z**6,island);
          b=mix(b,base+6+echo*66+b*.10*z**6,island);
          r += lamp*(22+52*v)+bevel*(cold?-8:6);
          g += lamp*(17+69*iridescent)+bevel*(cold?14:5);
          b += lamp*(24+76*iridescent)+bevel*(cold?14:1);
        }
        const o=k*4;
        out[o]=r+grit*1.65; out[o+1]=g+grit*1.7; out[o+2]=b+grit*2; out[o+3]=255;
      }
    }
    ctx.putImageData(pixels,0,0);
    return plate;
  }
  return { makePlate, width, height, bleed, scale };
})();
