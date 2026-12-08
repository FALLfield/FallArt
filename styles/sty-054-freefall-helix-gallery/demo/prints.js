'use strict';

// Each edition is printed once into a local canvas, including the paper grain.
const Prints = (() => {
  const TAU = Math.PI * 2;
  const editions = [
    ['#bdff30', '#141914', 'FORM', 590], ['#243eff', '#f5f3df', 'PHASE', 420],
    ['#ff583b', '#231914', 'FOLD', 588], ['#28282d', '#e8e7dd', 'MASS', 610],
    ['#eedfc5', '#27232a', 'TYPE', 390], ['#b6a5f9', '#272236', 'FIELD', 580],
    ['#067e60', '#e8ff96', 'AXIS', 382], ['#fe98bd', '#302134', 'GRID', 560],
    ['#ebece2', '#242729', 'PLANE', 620], ['#0753b4', '#e6ff79', 'WAVE', 396]
  ];
  function line(ctx, points, width, ink, closed = false) {
    ctx.beginPath();
    for (const [i, point] of points.entries()) {
      if (i === 0) ctx.moveTo(...point); else ctx.lineTo(...point);
    }
    if (closed) ctx.closePath();
    ctx.lineWidth = width; ctx.strokeStyle = ink; ctx.stroke();
  }
  function lettering(ctx, label, x, y, size, color, weight = 700, family = 'Arial') {
    ctx.fillStyle = color; ctx.font = weight + ' ' + size + 'px ' + family;
    ctx.fillText(label, x, y);
  }
  function wireKnot(ctx, x, y, radius, color, mode) {
    const cloud = [];
    for (let band = 0; band < 54; band++) {
      const v = TAU * band / 54;
      const points = [];
      for (let j = 0; j <= 220; j++) {
        const u = TAU * j / 220;
        const a = mode ? 2 : 3, b = mode ? 3 : 2;
        const r = .62 + .27 * Math.cos(a*u) + .115 * Math.cos(v);
        let px = r * Math.cos(b*u), py = r * Math.sin(b*u);
        const pz = .35*Math.sin(a*u) + .14*Math.sin(v);
        points.push([x + radius*(px*.91 + pz*.43), y + radius*(py*.83 - pz*.57)]);
      }
      cloud.push(points);
    }
    for (const p of cloud) line(ctx,p,1.55,color);
  }
  function metalLoop(ctx,x,y,s,variant) {
    // Sort the ribbon strips in depth to print the crossings of the knot.
    const strips = [];
    const pt = (u,v) => {
      const radius = .69 + .24*Math.cos(u*3) + v*.17;
      const X = radius*Math.cos(2*u), Y=radius*Math.sin(2*u), Z=.43*Math.sin(3*u) + v*.10*Math.sin(u*3+.8);
      return [x+s*(X*.94+Z*.34), y+s*(Y*.83-Z*.45), Z+.27*Y];
    };
    for(let i=0;i<260;i++) {
      const u=i*TAU/260, next=(i+1.25)*TAU/260;
      for(let j=0;j<10;j++) {
        const v=j/5-1, w=(j+1)/5-1;
        const a=pt(u,v),b=pt(u,w),c=pt(next,w),d=pt(next,v);
        const l = .2+.74*Math.pow(.5+.5*Math.cos(3*u+v*1.8),2);
        const n = Math.round(l*230);
        strips.push([a[2],a,b,c,d,variant ? 'rgb('+n+','+(n+6)+','+(n+9)+')' : 'rgb('+Math.round(n*.63)+','+Math.round(n*.69)+','+Math.round(n*.51)+')']);
      }
    }
    strips.sort((a,b)=>a[0]-b[0]);
    for(const [,a,b,c,d,color] of strips) {
      ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(c[0],c[1]); ctx.lineTo(d[0],d[1]); ctx.closePath(); ctx.fill();
      ctx.lineWidth=.55; ctx.strokeStyle=color; ctx.stroke();
    }
  }
  function create(index) {
    const [paper,ink,word,h] = editions[index];
    const c=document.createElement('canvas'); c.width=480; c.height=h;
    const g=c.getContext('2d'), w=c.width, n=String(index+1).padStart(2,'0');
    g.fillStyle=paper; g.fillRect(0,0,w,h);
    lettering(g,'N—F   /   PRINT SERIES',19,25,12,ink);
    lettering(g,'ED.  '+n,401,25,12,ink);
    g.fillStyle=ink; g.fillRect(20,37,440,2);
    g.save();
    if(index===0 || index===3) {
      lettering(g,word,12,139,112,ink,900);
      metalLoop(g,240,h*.559,226,index===3);
      lettering(g,'('+n+')',20,h-54,46,ink,800);
      lettering(g,'STRUCTURE   /   VOLUME',285,h-56,12,ink);
    } else if(index===1 || index===9) {
      const y=h*.49;
      for(let i=0;i<96;i++) {
        const points=[];
        for(let j=0;j<=88;j++) {
          const t=j/88;
          points.push([-8+496*t, y+(i-48)*1.50+53*Math.sin(t*TAU*1.35+i*.021)+22*Math.sin(t*TAU*2.5+i*.044)]);
        }
        line(g,points,1.8,ink);
      }
      lettering(g,word,15,h-57,92,ink,900); lettering(g,'( '+n+' )',389,79,25,ink);
    } else if(index===2) {
      lettering(g,'F / '+n,18,102,60,ink,900);
      for(let i=0;i<29;i++) {
        g.save(); g.translate(240,h*.474); g.rotate(-.57+i*.035);
        g.beginPath(); g.ellipse(0,(i-15)*1.7,171,84,.12,0,TAU);
        g.lineWidth=4.6; g.strokeStyle=i%5===0?'#ffe4c6':ink; g.stroke(); g.restore();
      }
      lettering(g,word,13,h-58,114,ink,900);
    } else if(index===4) {
      for(let i=0;i<4;i++) {
        g.save(); g.beginPath(); g.rect(0,52+i*54,480,52); g.clip();
        lettering(g,'Aa',21+i*12,255+i*9,256,i%2?'#ed3929':ink,900); g.restore();
      }
      lettering(g,'GLYPH   '+n,20,h-54,40,ink,900);
    } else if(index===5 || index===6) {
      wireKnot(g,240,h*.52,Math.min(223,h*.42),ink,index===6);
      lettering(g,word,16,h-54,72,ink,900);
    } else if(index===7) {
      for(let j=0;j<10;j++) for(let i=0;i<12;i++) {
        let x=29+i*38,y=91+j*37,r=3.4+14*(.5+.5*Math.sin(i*.54+j*.4));
        g.beginPath(); g.arc(x,y,r,0,TAU); g.fillStyle=ink; g.fill();
      }
      lettering(g,word+' /',16,h-48,94,ink,900);
    } else {
      lettering(g,'P—09',12,134,110,ink,900);
      for(let j=0;j<34;j++) {
        const a=j/33, y=165+a*337;
        line(g,[[26,y],[185,y-60*a],[273,y-88+97*a],[443,y+12-62*a]],4.4,j%7<2?'#f15b2e':ink);
      }
      lettering(g,'PLANE',20,h-54,40,ink,900);
    }
    g.restore();
    g.fillStyle=ink; g.fillRect(20,h-37,440,1.5);
    lettering(g,'ABSTRACT PLATE   /   '+n,20,h-16,11,ink,700,'monospace');
    for(let i=0;i<31;i++) { g.fillStyle=ink; g.fillRect(369+i*2.9,h-28, i%4===0?2.4:1.15,13); }
    let state=5447+index;
    const random=()=>{ state=(Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296; };
    for(let i=0;i<7200;i++) {
      g.fillStyle=i%2?'rgba(10,10,18,.135)':'rgba(255,255,255,.22)';
      g.fillRect(random()*w,random()*h,1+random(),1);
    }
    return c;
  }
  return {create, editions};
})();
