'use strict';

// One height field supplies both the slowly bowed surfaces and the sharp kinks.
// Coordinates in this file are measured on the 540 × 960 camera gate.
const Foil = (() => {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const tau = Math.PI * 2;

  function random(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width);
    canvas.height = Math.ceil(height);
    return canvas;
  }

  function noiseField(rng) {
    const grid = Float32Array.from({length: 128 * 128}, () => rng() * 2 - 1);
    return (x, y) => {
      const ix = Math.floor(x), iy = Math.floor(y);
      let fx = x - ix, fy = y - iy;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const a = (iy & 127) * 128, b = ((iy + 1) & 127) * 128;
      const l = ix & 127, r = (ix + 1) & 127;
      return mix(mix(grid[a+l], grid[a+r], fx), mix(grid[b+l], grid[b+r], fx), fy);
    };
  }

  // A pressed fold has a sharp spine, a trough, and a broad displaced shoulder.
  const profile = Float32Array.from({length: 1025}, (_, i) => {
    const z = i / 128 - 4;
    return Math.exp(-Math.abs(z) * 1.9)
      - .61 * Math.exp(-Math.pow((z - .72) / .68, 2))
      + .20 * Math.exp(-Math.pow((z + 1.15) / 1.5, 2));
  });

  function press(field, w, h, fold, rng, noise) {
    const [x1,y1,x2,y2,width,height,meander] = fold;
    const dx = x2-x1, dy = y2-y1, len = Math.hypot(dx,dy);
    const ux = dx/len, uy = dy/len;
    const seed = rng()*95, count = Math.ceil(len) + 1;
    const bend = new Float32Array(count), inverse = new Float32Array(count);
    const gain = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const t = i / (count-1);
      const env = Math.sin(Math.PI*t);
      bend[i] = env * (meander * noise(t*4.3,seed) + 3*noise(t*17,seed+6));
      const widthHere = width * (.24 + .76*Math.sqrt(env)) * (1 + .32*noise(t*6,seed+5));
      inverse[i] = 128 / widthHere;
      gain[i] = height * Math.min(1,env*7) * (.76+.24*noise(t*7,seed+2));
    }
    const margin = 6*width + meander + 4;
    const left = Math.max(0, Math.floor(Math.min(x1,x2)-margin));
    const right = Math.min(w-1, Math.ceil(Math.max(x1,x2)+margin));
    const top = Math.max(0, Math.floor(Math.min(y1,y2)-margin));
    const bottom = Math.min(h-1, Math.ceil(Math.max(y1,y2)+margin));
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const along = (x-x1)*ux + (y-y1)*uy;
        if (along < 0 || along >= count-1) continue;
        const i = along | 0;
        const cross = (y-y1)*ux - (x-x1)*uy;
        const k = ((cross-bend[i])*inverse[i]+512) | 0;
        if (k >= 0 && k < 1025) field[y*w+x] += gain[i]*profile[k];
      }
    }
  }

  const dark = [[3,19,23],[9,35,39],[36,65,68],[77,100,100],[139,152,145]];
  const silver = [[63,72,71],[128,135,126],[190,188,174],[228,219,198],[251,241,220]];

  function metal(w, h, seed, bright, folds) {
    const rng = random(seed), noise = noiseField(rng);
    const relief = new Float32Array(w*h), cloud = new Float32Array(w*h);
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const twist = noise(x/113+13,y/173)*28;
        const a = noise((x+twist)/162, (y-x*.24)/216+32);
        const b = noise((x-y*.31)/76,(y+twist)/99);
        const c = noise((x+twist+y*.37)/33,(y-x*.2)/61);
        const small = noise((x+twist)/13,(y+x*.35)/27);
        relief[i] = 16*a + 6*b + 2.1*c + .6*small;
        cloud[i] = .12*a + .047*b + .022*c;
      }
    }
    for (const fold of folds) press(relief, w, h, fold, rng, noise);
    const cv = surface(w,h), ctx = cv.getContext('2d');
    const pixels = ctx.createImageData(w,h), out = pixels.data;
    const alternate = ctx.createImageData(w,h);
    const alt = alternate.data;
    const palette = bright ? silver : dark;
    const lut = new Uint8Array(256*3);
    for (let i = 0; i < 256; i++) {
      const u = i*4/255, stop = Math.min(3, u|0);
      for (let k=0; k<3; k++) lut[i*3+k] = mix(palette[stop][k],palette[stop+1][k],u-stop);
    }
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const sx = (relief[i+(x<w-1?1:0)]-relief[i-(x>0?1:0)])*.5;
        const sy = (relief[i+(y<h-1?w:0)]-relief[i-(y>0?w:0)])*.5;
        const light = (.85*sx+.54*sy) / Math.sqrt(1+sx*sx+sy*sy);
        const roll = Math.pow((x-w*.38)/w,2)+Math.pow((y-h*.34)/h,2);
        const grain = (rng()+rng()+rng()-1.5) * (bright ? .037 : .058);
        const v = (bright ? .80 : .45) + light*(bright?.65:.85) + cloud[i] - roll*.20 + grain;
        const j = Math.round(clamp(v,0,1)*255)*3;
        out[i*4]=lut[j]; out[i*4+1]=lut[j+1]; out[i*4+2]=lut[j+2]; out[i*4+3]=255;
        const grazing = (.32*sx+.95*sy) / Math.sqrt(1+sx*sx+sy*sy);
        const k = Math.round(clamp(v+(grazing-light)*(bright?.53:.82),0,1)*255)*3;
        alt[i*4]=lut[k]; alt[i*4+1]=lut[k+1]; alt[i*4+2]=lut[k+2]; alt[i*4+3]=255;
      }
    }
    ctx.putImageData(pixels,0,0);
    const raked=surface(w,h);
    raked.getContext('2d').putImageData(alternate,0,0);
    return {base:cv,raked};
  }

  function backing(seams, seed) {
    const rng = random(seed), folds = [];
    for (const [x,y,ex,ey,width] of seams) {
      const strength = (rng()>.36 ? 1 : -.8) * width*(.46+.32*rng());
      folds.push([x,y,ex,ey,width*3.4,strength*.85,20+rng()*17]);
      folds.push([x,y,ex,ey,width,strength,10+rng()*20]);
      // Short fishbone wrinkles fork out of the major crimp at irregular intervals.
      for (let j=0; j<3; j++) {
        const t = .12+j*.21+rng()*.14;
        const bx = mix(x,ex,t), by = mix(y,ey,t);
        const side = rng()>.5 ? 1 : -1, reach = .11 + rng()*.23;
        const ax = ex-x, ay = ey-y, len = Math.hypot(ax,ay);
        const spur = side*(7+rng()*27);
        folds.push([bx,by,bx+ax*reach-ay/len*spur,by+ay*reach+ax/len*spur,
          2+rng()*4,strength*(.16+rng()*.25),4+rng()*5]);
      }
    }
    for (let i=0; i<32; i++) {
      const x=rng()*580-20,y=rng()*1000-20, angle=rng()*tau, l=13+rng()*60;
      folds.push([x,y,x+l*Math.cos(angle),y+l*Math.sin(angle),2+rng()*5,(rng()-.46)*4,4]);
    }
    return metal(540,960,seed,false,folds);
  }

  function stock() {
    const rng = random(725), folds = [];
    for (let n=0; n<68; n++) {
      const x=rng()*540,y=rng()*600,a=rng()*tau,l=12+rng()**2*117;
      const width=1.5+rng()**2*8;
      folds.push([x,y,x+l*Math.cos(a),y+l*Math.sin(a),width,(rng()>.6?-.7:1)*width*.71,4+rng()*8]);
    }
    return metal(540,600,517,true,folds);
  }

  // Sample the scissor paths along arc length so even straight cuts retain a burr.
  function cut(description, seed, crimp, tilt) {
    const tokens = description.match(/[MLQCZ]|-?(?:\d*\.)?\d+/g);
    const rng=random(seed), path=new Path2D();
    let ring=[], x=0, y=0, startX=0, startY=0, index=0;
    const num=()=>Number(tokens[index++]);
    function finish() {
      if (!ring.length) return;
      const n=ring.length, phase=rng()*tau;
      ring.forEach(([px,py], i) => {
        const prev=ring[(i+n-1)%n], next=ring[(i+1)%n];
        const dx=next[0]-prev[0], dy=next[1]-prev[1], d=Math.hypot(dx,dy)||1;
        const fleck=(rng()-.5)*.73 + Math.sin(i*.62+phase)*.34 + Math.sin(i*.14+phase)*.44
          + tilt*.48*Math.sin(i*.53+phase);
        const xx=px-dy/d*fleck, yy=py+dx/d*fleck;
        if (i===0) path.moveTo(xx,yy); else path.lineTo(xx,yy);
      });
      path.closePath();
      if (n>24) {
        for (let i=3; i<n-1; i+=19+Math.floor(rng()*25)) {
          const [px,py]=ring[i], dx=ring[i+1][0]-px, dy=ring[i+1][1]-py;
          const angle=Math.atan2(dy,dx)+Math.PI*.5+(rng()-.5)*1.3;
          const reach=6+15*rng(), ax=Math.cos(angle)*reach, ay=Math.sin(angle)*reach;
          crimp.push([px-ax,py-ay,px+ax,py+ay,6*rng()-3,1+2*rng()]);
        }
      }
      ring=[];
    }
    while(index<tokens.length) {
      const cmd=tokens[index++];
      if(cmd==='M') { finish(); x=num(); y=num(); startX=x; startY=y; ring.push([x,y]); continue; }
      const points=[[x,y]];
      const pairs=cmd==='C'?3:cmd==='Q'?2:cmd==='Z'?0:1;
      for(let i=0;i<pairs;i++) points.push([num(),num()]);
      if(cmd==='Z') points.push([startX,startY]);
      let length=0;
      for(let i=1;i<points.length;i++) length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
      const steps=Math.max(1,Math.ceil(length/3));
      for(let j=1;j<=steps;j++) {
        if(cmd==='Z' && j===steps) break;
        const t=j/steps, p=points.map(q=>q.slice());
        for(let k=p.length-1;k>0;k--) for(let v=0;v<k;v++) {
          p[v][0]=mix(p[v][0],p[v+1][0],t); p[v][1]=mix(p[v][1],p[v+1][1],t);
        }
        ring.push(p[0]);
      }
      [x,y]=points[points.length-1];
      if(cmd==='Z') finish();
    }
    finish();
    return path;
  }

  function impression(shape,bounds,seed,details,texture,tilt) {
    const [left,top,width,height]=bounds, scale=1.65;
    const cv=surface(width*scale,height*scale), ctx=cv.getContext('2d');
    ctx.scale(scale,scale);
    ctx.translate(-left,-top);
    const crimp=[], path=cut(shape,seed,crimp,tilt), rng=random(seed);
    ctx.save();
    ctx.translate(1,3);
    ctx.fillStyle='#132526';
    ctx.shadowColor='rgba(0,10,13,.90)'; ctx.shadowBlur=4.5*scale; ctx.shadowOffsetY=2*scale;
    ctx.fill(path,'evenodd');
    ctx.restore();
    ctx.save();
    ctx.clip(path,'evenodd');
    const ox=Math.max(0,(texture.width-width)*rng()-tilt*1.2);
    const oy=Math.max(0,(texture.height-height)*rng()-tilt*.7);
    ctx.drawImage(texture,left-ox,top-oy);
    const gloss=ctx.createLinearGradient(left,top,left+width,top+height*.71);
    gloss.addColorStop(0,'rgba(255,243,211,.23)');
    gloss.addColorStop(.5,'rgba(71,85,81,.04)');
    gloss.addColorStop(1,'rgba(28,51,53,.25)');
    ctx.fillStyle=gloss; ctx.fillRect(left,top,width,height);
    if(details.panels) for(const [edge,color] of details.panels) {
      ctx.fillStyle=color; ctx.fill(new Path2D(edge));
    }
    if(details.dye) {
      ctx.fillStyle=details.dye; ctx.fillRect(left,top,width,height);
    }
    for (const [x,y,ex,ey,bow,w] of crimp.concat(details.folds || [])) {
      const ax=ex-x,ay=ey-y,d=Math.hypot(ax,ay),nx=-ay/d,ny=ax/d;
      const mx=(x+ex)*.5+(bow+tilt*.9)*nx,my=(y+ey)*.5+(bow+tilt*.9)*ny;
      const lip = (side, wide, color) => {
        ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(x,y);
        ctx.quadraticCurveTo(mx,my,ex,ey);
        ctx.quadraticCurveTo(mx+nx*wide*side,my+ny*wide*side,x,y); ctx.fill();
      };
      lip(1,w*3,'rgba(43,58,56,.14)'); lip(1,w,'rgba(24,43,43,.43)');
      lip(-1,w*.72,'rgba(255,249,222,.68)');
    }
    ctx.restore();
    ctx.strokeStyle='rgba(245,234,203,.45)'; ctx.lineWidth=.75; ctx.stroke(path);
    return cv;
  }

  let alloy, capture=0;
  const order=[0,0,1,0,1,1,0,1,1,0,0];
  function setExposure(frame) { capture=frame; }

  function piece(shape,bounds,seed,details={}) {
    if (!alloy) alloy=stock();
    const [left,top,width,height]=bounds;
    const faces=[impression(shape,bounds,seed,details,alloy.base,0),
      impression(shape,bounds,seed,details,alloy.raked,1)];
    return {faces,left,top,width,height,seed};
  }

  function place(ctx, item, x, y, rotation=0, sx=1, sy=1) {
    ctx.save();
    ctx.translate(x,y); ctx.rotate(rotation); ctx.scale(sx,sy);
    const face=order[(capture+item.seed)%order.length];
    ctx.drawImage(item.faces[face],item.left,item.top,item.width,item.height);
    ctx.restore();
  }

  function grain() {
    return Array.from({length:4},(_,n)=>{
      const rng=random(830+n),cv=surface(192,192),ctx=cv.getContext('2d');
      const data=ctx.createImageData(192,192);
      for(let i=0;i<data.data.length;i+=4) {
        const v=rng()>.5?250:6;
        data.data[i]=data.data[i+1]=data.data[i+2]=v;
        data.data[i+3]=Math.floor(4+rng()*15);
      }
      ctx.putImageData(data,0,0);
      return cv;
    });
  }
  return {backing,piece,place,grain,random,setExposure};
})();
