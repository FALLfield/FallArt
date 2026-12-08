'use strict';

const Print = (() => {
  const W = 720, H = 1280;
  const C = {
    ink: '#180f22', night: '#141219', cream: '#fff1d4', yellow: '#ffd13c',
    orange: '#ff6936', pink: '#fc487f', wine: '#9c274e', plum: '#4c2855',
    blue: '#284ba4', teal: '#128f98', ice: '#85ded4', lime: '#bacc50'
  };

  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function surface(w, h, paint) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    if (paint) paint(c.getContext('2d'));
    return c;
  }
  function path(g, d, fill, stroke, width = 1) {
    const p = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) { g.fillStyle = fill; g.fill(p, 'evenodd'); }
    if (stroke) { g.lineWidth = width; g.strokeStyle = stroke; g.stroke(p); }
  }
  function stroke(g, d, color, w = 1) { path(g, d, null, color, w); }
  function oval(g, x, y, rx, ry, color, tilt = 0) {
    g.beginPath(); g.ellipse(x, y, rx, ry, tilt, 0, 2 * Math.PI);
    g.fillStyle = color; g.fill();
  }
  function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function gradient(g, x1, y1, x2, y2, stops) {
    const grad = g.createLinearGradient(x1,y1,x2,y2);
    for (const [at, c] of stops) grad.addColorStop(at,c);
    return grad;
  }
  // A matrix of printable dots. A smooth density field changes their diameter.
  function dots(g,x,y,w,h,gap,color,density,tilt = -.24) {
    g.save(); g.translate(x,y); g.rotate(tilt); g.fillStyle = color;
    g.beginPath();
    for (let row=0; row<h/gap; row++) for (let col=0; col<w/gap; col++) {
      const v = density(col*gap/w,row*gap/h);
      if (v <= .04) continue;
      const px=(col+.5*(row%2))*gap, py=row*gap;
      const r=gap*.55*Math.min(1.18,v);
      g.moveTo(px+r,py); g.arc(px,py,r,0,Math.PI*2);
    }
    g.fill(); g.restore();
  }
  function grit(w,h,seed) {
    return surface(w,h,g => {
      const r=random(seed), bits=g.createImageData(w,h);
      for(let i=0;i<bits.data.length;i+=4) {
        const light=r() > .52, a=r();
        bits.data[i]=light?251:18; bits.data[i+1]=light?237:10;
        bits.data[i+2]=light?211:28;
        bits.data[i+3]=Math.floor((a>.994?104:a*a*37));
      }
      g.putImageData(bits,0,0);
      for(let i=0;i<260;i++){
        const x=r()*w,y=r()*h,len=1+r()**4*10;
        rect(g,x,y,len,.4+r()*.8,i%3?'rgba(255,238,213,.18)':'rgba(21,11,26,.28)');
      }
    });
  }
  const fibers = grit(347,397,19483);
  function grain(g,x,y,w,h,alpha=1) {
    g.save(); g.globalAlpha *= alpha;
    rect(g,x,y,w,h,g.createPattern(fibers,'repeat')); g.restore();
  }

  // Hand-cut display type. Each letter occupies a 100 by 120 piece of paper.
  const letters = {
    Z:'M1 0 L99 1 98 29 49 87 99 86 99 119 1 120 2 90 51 32 1 34Z',
    O:'M49 0 C80 -1 100 13 100 60 C100 102 84 120 50 120 C15 120 0 101 0 60 C0 18 15 1 49 0Z M51 37 C40 37 35 43 35 61 C35 78 39 84 50 84 C61 84 65 77 65 60 C65 43 62 37 51 37Z',
    V:'M0 0 L37 1 52 75 67 0 100 0 72 119 28 120Z',
    R:'M2 1 L54 0 C83 -1 99 13 99 41 C99 61 92 71 80 77 L100 120 60 119 44 85 38 85 39 120 1 119Z M38 31 L38 57 50 56 Q62 56 62 44 Q63 31 51 31Z',
    A:'M28 0 L72 1 100 120 64 120 61 101 39 101 35 120 0 120Z M44 71 L57 71 50 38Z',
    K:'M2 0 L38 0 38 45 62 0 100 0 66 60 100 119 58 120 38 80 38 120 1 120Z',
    E:'M0 1 L98 0 98 31 38 32 38 46 88 45 88 72 38 73 38 88 100 87 99 120 1 120Z',
    U:'M1 0 L37 0 38 74 Q38 88 50 88 Q63 88 62 73 L63 0 100 1 99 78 Q99 120 50 120 Q0 120 1 81Z'
  };
  const glyphs=Object.fromEntries(Object.entries(letters).map(([k,v])=>[k,new Path2D(v)]));
  function type(word,space=4) {
    const p=new Path2D();
    [...word].forEach((s,i)=>p.addPath(glyphs[s],new DOMMatrix().translate(i*(100+space),0)));
    return p;
  }
  function typeAt(g,word,x,y,w,h,color,outline,lineWidth=1) {
    g.save(); g.translate(x,y); g.scale(w/(word.length*104-4),h/120);
    path(g,type(word),color,outline,lineWidth); g.restore();
  }

  // Original broad-nib / wildstyle outlines. The little spurs belong to the
  // letters themselves, so they stay joined to the coloured extrusion.
  const wild={
    V:'M-15 15 L23 0 37 41 63 8 93 3 65 35 77 28 38 83 14 77 9 40 -4 46 5 29Z M17 14 L26 14 31 35Z',
    R:'M-11 19 Q19 -1 54 1 Q83 2 79 27 Q75 42 55 48 L84 66 100 57 82 83 50 77 29 54 22 83 -3 84 5 40 17 30 -1 36Z M31 23 L28 41 Q53 33 56 23 Q55 17 31 23Z',
    A:'M-13 69 L14 30 0 29 42 0 65 1 70 47 90 36 82 55 71 64 79 82 52 83 49 69 19 73 5 90 -12 87 -1 70Z M28 51 L48 47 45 26Z',
    Z:'M-10 18 Q23 -1 69 3 L81 -1 77 23 25 60 71 49 93 38 80 72 47 80 6 78 -9 83 -3 57 41 28 7 35 -8 43Z',
    E:'M-9 23 L14 7 76 0 70 22 35 30 31 37 65 30 57 49 24 57 21 65 75 52 89 35 82 72 57 81 -3 88 3 58 -9 61 6 41 9 31 -4 35Z',
    K:'M-7 16 L29 0 28 36 56 12 48 10 87 -5 76 25 50 44 79 64 99 56 80 85 56 82 23 59 17 84 -6 87 2 32 -7 42Z'
  };
  function piece(g,word,x,y,sx,sy,angle,palette) {
    g.save(); g.translate(x,y); g.rotate(angle); g.scale(sx,sy);
    const shape=new Path2D();
    [...word].forEach((k,i)=>shape.addPath(new Path2D(wild[k]),new DOMMatrix().translate(i*68,(i%2)*-5)));
    const width=word.length*70+22;
    g.lineJoin='round';
    g.save(); g.translate(6,12); path(g,shape,C.ink,palette[2],6); g.restore();
    g.save(); g.translate(3,7); path(g,shape,palette[2],C.ink,4); g.restore();
    const fill=gradient(g,0,0,13,85,[[0,palette[1]],[.46,palette[0]],[1,palette[2]]]);
    path(g,shape,fill,C.ink,4.6);
    g.save(); g.clip(shape,'evenodd');
    path(g,'M-30 19 Q55 35 114 8 T265 0 L278 -12 -40 -15Z',palette[1]);
    path(g,'M-20 84 Q62 50 114 60 T280 28 L280 42 Q175 79 104 67 Q51 63 -20 98Z',palette[1]);
    stroke(g,'M-15 77 Q40 43 83 48 T185 35 T268 13',palette[2],1.8);
    dots(g,0,55,width,52,3.7,palette[2],(u,v)=>v*.82,-.08);
    for(let i=0;i<word.length;i++){
      g.save(); g.translate(i*68,0);
      path(g,'M5 15 L25 8 22 12 8 18Z M13 60 L7 75 9 65Z',C.cream);
      g.restore();
    }
    g.restore(); g.restore();
  }
  const tags=[
    'M-4 30 Q16 3 40 1 L2 41 Q26 20 46 21 M49 14 Q20 43 42 38 Q64 34 63 17 Q61 9 50 22 M65 35 L81 9 77 27 97 6 M88 37 Q112 10 130 5 L93 45 146 24 M12 52 Q83 33 139 36',
    'M-6 35 Q8 10 30 -1 Q45 -8 15 30 Q-5 56 32 31 L50 11 31 45 M47 35 Q76 -6 95 0 Q101 8 66 24 L85 42 M87 37 L110 4 101 32 129 4 M23 54 Q72 40 135 36',
    'M-5 18 L30 3 9 37 45 26 M38 36 Q56 3 75 3 Q87 9 59 26 L78 39 M83 39 L112 5 98 31 126 16 M2 48 Q41 41 69 46 T142 34'
  ];
  function tag(g,x,y,s,rot,color,variant=0) {
    g.save(); g.translate(x,y); g.rotate(rot); g.scale(s,s);
    g.lineCap='round'; g.lineJoin='round';
    stroke(g,tags[variant%3],color,3.1);
    stroke(g,'M112 0 L118 -9 M120 1 L126 -7 M135 8 L146 6',color,2.7);
    path(g,'M11 55 Q63 45 90 46 L56 50Z',color);
    g.restore();
  }
  function spark(g,x,y,s,color) {
    g.save(); g.translate(x,y); g.scale(s,s);
    path(g,'M0 -21 Q1 -3 17 -3 Q3 0 2 18 Q0 2 -15 0 Q-1 -2 0 -21Z',color);
    g.restore();
  }
  function ribbon(g,x,y,s,rot,a,b) {
    g.save(); g.translate(x,y); g.rotate(rot); g.scale(s,s);
    const d='M-104 47 C-45 25 -37 -26 19 -24 C67 -24 83 49 127 18 Q150 3 164 -20 L150 21 Q121 63 83 43 C55 31 50 -1 23 -1 C-12 -3 -23 45 -75 60 L-54 60 -123 86 -99 56Z';
    g.save(); g.translate(4,8);path(g,d,C.ink,C.ink,5);g.restore();
    path(g,d,a,C.ink,2.7);
    stroke(g,'M-92 47 Q-62 41 -32 10 Q2 -29 30 -15 Q49 -9 58 6',b,5.8);
    stroke(g,'M71 22 Q121 87 161 -13',b,3);
    g.restore();
  }
  function eye(g,x,y,s,angle) {
    g.save(); g.translate(x,y); g.rotate(angle); g.scale(s,s);
    path(g,'M-57 6 Q-41 -22 -15 -22 L-28 -40 -6 -28 5 -53 13 -30 40 -42 33 -21 Q53 -16 63 -1 Q32 37 -4 29 Q-35 24 -57 6Z',C.yellow,C.ink,3);
    path(g,'M-51 5 Q0 -30 55 0 Q15 39 -25 18Z',C.cream,C.ink,3.4);
    oval(g,6,3,16,22,C.teal,.22);oval(g,9,2,8,14,C.ink,.2);oval(g,13,-4,3.6,4,C.cream);
    stroke(g,'M-37 25 Q-12 42 14 36 M32 26 L48 16',C.ink,2.4);
    g.restore();
  }
  function throwUp(g,x,y,s,rot,body,shine,shade) {
    g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);
    const puff='M-5 42 Q-17 27 -5 16 Q-10 -2 7 -10 Q27 -18 37 -2 Q39 -21 57 -19 Q78 -17 71 9 Q89 -13 102 -2 Q116 10 99 26 Q130 12 136 31 Q143 53 111 63 Q101 70 84 67 Q67 81 54 70 Q37 80 26 64 Q13 75 -3 66 Q-16 57 -5 42Z';
    g.save();g.translate(3,6);path(g,puff,shade,C.ink,5);g.restore();
    path(g,puff,body,C.ink,3.2);
    path(g,'M-4 44 Q4 56 18 49 Q23 44 26 29 Q29 52 42 52 Q58 52 63 35 Q65 51 77 50 Q89 47 96 38 Q91 56 105 53 Q124 50 136 34 Q137 54 110 62 Q96 69 84 65 Q64 77 53 68 Q37 79 27 61 Q13 72 0 65 Q-12 58 -4 44Z',shade);
    stroke(g,'M24 17 Q29 7 31 17 L29 40 M55 8 Q63 -3 60 10 L52 41 M88 22 Q77 38 78 44 Q85 48 96 39',C.ink,3.8);
    stroke(g,'M-3 7 Q5 -6 16 -5 M46 -9 Q54 -16 61 -11 M108 27 Q118 22 124 24',shine,4.3);
    oval(g,1,13,2.4,3.7,shine,.53);oval(g,65,-7,2,2,shine);
    g.restore();
  }

  // Painted wall shared by the three plates. Large masses are hand placed;
  // small pencil marks and aerosol overspray use a fixed seed.
  const wall=surface(960,1536,g=>{
    const r=random(317520);
    rect(g,0,0,960,1536,C.pink);
    path(g,'M-80 16 Q137 105 236 17 T486 -10 L627 102 512 265 352 206 Q130 293 -24 236Z',C.blue);
    path(g,'M386 -80 Q533 207 837 159 L1060 62 1000 -55Z',C.yellow);
    path(g,'M-90 344 Q85 246 235 294 T513 348 Q733 358 980 192 L1003 428 Q716 649 469 530 T-88 600Z',C.orange);
    path(g,'M-50 483 Q95 563 207 486 L352 402 313 542 509 468 429 622 213 750 5 722Z',C.teal);
    path(g,'M637 516 Q887 344 1020 399 L1040 731 682 792 501 714Z',C.plum);
    path(g,'M-30 818 Q101 713 282 717 T737 662 L917 769 706 959 340 937 75 1039Z',C.yellow);
    path(g,'M-64 1008 Q137 973 210 857 Q295 731 440 771 Q298 888 353 964 T255 1180 L-41 1213Z',C.blue);
    path(g,'M453 944 Q698 849 1022 936 L986 1187 787 1230 626 1128 445 1145Z',C.teal);
    path(g,'M-82 1253 Q301 1143 576 1232 T1072 1089 L1020 1465 728 1510 341 1422 0 1524Z',C.orange);
    path(g,'M-22 1340 L167 1240 145 1312 318 1263 233 1394 374 1349 248 1517 -35 1571Z',C.lime);
    for(let i=0;i<32;i++){
      const x=r()*960,y=r()*1536;
      const c=[C.plum,C.ice,C.cream,C.wine,C.blue][i%5];
      g.save(); g.translate(x,y);g.rotate(r()*1.4-.8);
      for(let k=0;k<5;k++){
        const l=22+r()*74;
        path(g,`M${k*7} 0 l${l} -33 -15 17 ${-l} 29Z`,c);
      } g.restore();
    }
    for(let i=0;i<28;i++){
      dots(g,r()*960,r()*1536,80+r()*192,45+r()*100,4+r()*5,
        i%3?'rgba(44,15,59,.43)':'rgba(255,238,204,.62)',
        (u,v)=>1.15*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),r()-.65);
    }
    // Overlapping crews of marks at opposing scales.
    const pieces=[
      ['VRA',-65,25,1.72,1.74,-.12,[C.pink,C.orange,C.plum]],
      ['KE',326,108,1.62,1.93,-.30,[C.ice,C.cream,C.blue]],
      ['ZAR',680,-8,1.23,1.57,.24,[C.teal,C.lime,C.blue]],
      ['ZEK',-50,265,1.38,1.89,-.27,[C.cream,C.yellow,C.blue]],
      ['RAV',405,290,1.78,1.71,-.12,[C.orange,C.yellow,C.wine]],
      ['KE',798,235,1.18,1.32,.12,[C.pink,C.cream,C.plum]],
      ['VEK',-45,496,1.54,1.68,.09,[C.lime,C.ice,C.teal]],
      ['RA',317,500,1.19,1.24,-.17,[C.wine,C.pink,C.plum]],
      ['ZEK',548,589,1.89,2.4,-.31,[C.pink,C.orange,C.blue]],
      ['VAR',68,771,1.85,1.81,-.29,[C.blue,C.ice,C.teal]],
      ['KE',521,803,1.68,1.72,-.18,[C.cream,C.yellow,C.orange]],
      ['RAZ',-82,1019,1.54,1.95,-.18,[C.pink,C.orange,C.plum]],
      ['VE',350,965,1.86,1.91,.07,[C.yellow,C.cream,C.wine]],
      ['RA',732,1053,1.73,1.62,-.37,[C.blue,C.ice,C.teal]],
      ['KEZ',-15,1271,1.55,2.29,-.22,[C.orange,C.yellow,C.wine]],
      ['VRA',433,1242,2.13,2.13,-.13,[C.lime,C.cream,C.teal]],
      ['REK',166,1496,1.8,1.96,-.30,[C.pink,C.orange,C.plum]]
    ];
    pieces.forEach(row=>piece(g,...row));
    ribbon(g,177,221,.99,-.27,C.cream,C.blue);
    ribbon(g,825,401,1.18,-.46,C.ice,C.blue);
    ribbon(g,396,646,1.13,.08,C.pink,C.cream);
    ribbon(g,75,931,.96,-.6,C.yellow,C.orange);
    ribbon(g,604,1155,1.21,-.3,C.cream,C.wine);
    ribbon(g,874,1464,1.21,-.25,C.blue,C.ice);
    throwUp(g,456,36,1.05,-.16,C.orange,C.cream,C.wine);
    throwUp(g,211,395,1.11,-.35,C.pink,C.cream,C.plum);
    throwUp(g,746,731,1.10,-.09,C.teal,C.ice,C.blue);
    throwUp(g,346,863,.88,-.30,C.lime,C.cream,C.teal);
    throwUp(g,76,1131,1.18,-.18,C.yellow,C.cream,C.orange);
    throwUp(g,667,1369,1.03,-.15,C.pink,C.cream,C.wine);
    eye(g,719,177,.92,-.16);eye(g,153,649,1.18,-.25);eye(g,432,1188,.89,.2);
    for(const [i,row] of [[31,176,.71,-.10],[461,222,.86,.05],[767,490,.86,-.14],
      [60,438,.79,-.20],[508,708,1,-.23],[44,810,.63,-.12],[377,876,.68,.15],
      [696,965,.79,-.1],[64,1198,1.16,-.3],[407,1398,.87,.1],[693,1408,.67,-.21]].entries()){
      tag(g,...row,i%3?C.cream:C.ink,i);
    }
    for(let i=0;i<53;i++){
      const x=r()*960,y=r()*1536,s=.15+r()*.45;
      spark(g,x,y,s,i%3?C.cream:C.yellow);
      if(i%4===0) oval(g,x+10,y-8,2,1.5,C.cream);
    }
    for(let i=0;i<4200;i++){
      const x=r()*960,y=r()*1536;
      rect(g,x,y,.35+r()**3*4,.4+r()*1.4,i%2?'rgba(255,235,202,.25)':'rgba(34,13,43,.26)');
    }
    grain(g,0,0,960,1536,.85);
  });
  return {W,H,C,random,surface,path,stroke,oval,rect,gradient,dots,grain,type,typeAt,piece,tag,spark,ribbon,eye,wall};
})();
