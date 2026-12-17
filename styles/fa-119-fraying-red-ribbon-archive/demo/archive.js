// The negative is generated once per location. All lengths are in film pixels.
const W = 1080, H = 1920;
const { sin, cos, abs, min, max, floor, exp, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = v => min(1, max(0, v));
function smooth(a, b, x) {
  const f = clamp((x - a) / (b - a));
  return f * f * (3 - 2 * f);
}
function randomStream(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function surface(w = W, h = H) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d');
}
const gray = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
function poly(c, color, points, stroke = 0) {
  c.beginPath();
  for (const [x,y] of points) c.lineTo(x,y);
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = color;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function bloom(c, x, y, radius, color) {
  const g = c.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,250,230,0)');
  c.fillStyle = g;
  c.fillRect(x-radius,y-radius,radius*2,radius*2);
}

// Converging lines share a vanishing point. A third coordinate projects the
// lip of a balcony toward the street, leaving the window in deep shadow.
function facade(c, rng, {x,y, width, height, cols, rows, depth, light, tilt, ruin = false, iron = false}) {
  const r = rng, side = Math.sign(width);
  function point(u,v,z = 0) {
    const w = u/cols, h = v/rows;
    const d = 1 + w * (depth-1) - h*tilt - z*.12;
    return [540 + ((x-540)*(1-w) + (x+width-540)*w*depth + z*side*120)/d,
      2390 + ((y-2390)*(1-w)+(y+height-2390)*w*depth + v*270 - z*78)/d];
  }
  function block(a,b,w,h,l,alpha=1,z=0) {
    poly(c,gray(l,alpha),[point(a,b,z),point(a+w,b,z),point(a+w,b+h,z),point(a,b+h,z)]);
  }
  function line(points,l,weight=1,a=1) {
    poly(c,gray(l,a),points.map(p=>point(...p)),weight);
  }
  const damage=randomStream(1209);
  function fracture(a,b,length) {
    const points=[[a,b]];
    for(let j=1;j<13;j++){
      a+=(damage()-.58)*.094;
      b+=length/12*damage()*1.6;
      points.push([a,b]);
    }
    line(points,24,2,.69);
    line(points.map(([x,y])=>[x+.008,y]),232,1.4,.51);
  }
  function chip(a,b,size) {
    const points=[];
    for(let j=0;j<9;j++){
      const t=j*PI*2/9, dist=size*(.28+damage()*.79);
      points.push(point(a+dist*cos(t),b+dist*sin(t)));
    }
    poly(c,gray(damage()<.42?221:25,.24+damage()*.55),points);
  }
  const base = light;
  const bottom = rows + 3;
  for(let i=0;i<cols;i++) {
    const top = ruin && i > cols-4 ? .25 + r()*1.35 : 0;
    block(i-.006,top,1.012,bottom,base*(.89+.13*r()));
    if (top) {
      for(let n=0;n<50;n++){
        const a=i+r();
        const left=top-r()*.26, size=.024+r()*.1;
        poly(c,gray(base*r()),[point(a,top+.16),point(a,left),point(a+size,left+.09*damage()),point(a+size,top+.15)]);
        chip(a,top,.118);
        line([[a,top],[a,top-.15],[a+r()*.35-.18,top-r()*.62]],35,1.5);
      }
    } else {
      block(i,-.04,1,.07,base*.36);
      block(i,-.056,1,.014,base+48);
      if(r()<.52) {
        const a=i+.1+r()*.77, b=-.24-r()*.6;
        line([[a,.1],[a,b]],40,2.3);
        for(let j=0;j<4;j++) line([[a-.14,b+j*.049],[a+.22,b+j*.049-.029]],30,1);
      }
    }
    for(let k=0;k<130;k++){
      const a=i+r(), b=top+r()*rows;
      block(a,b,r()**3*.088+.003,.04+r()**3*2,r()<.7?5:255,r()*.14);
    }
    for(let j=0;j<bottom;j++) {
      if(j+.2<top) continue;
      const a=i+.205, b=j+.215, glare=r(), broken=ruin && r()<.59;
      block(i,j+.04,1,.025,base*.52);
      block(i,j+.066,1,.011,base+30);
      block(a-.044,b-.039,.68,.68,base*1.22);
      block(a-.02,b-.01,.63,.65,base*.34);
      block(a,b,.58,.616,9+r()*21);
      block(a+.54,b,.04,.614,base*.53);
      if(!broken){
        for (let p=0;p<3;p++) {
          for(let q=0;q<2;q++){
            const xx=a+p*.174+.018, yy=b+.022+q*.178;
            const reflection=20+glare**3*130+r()*30;
            block(xx,yy,.157,q ? .39 : .15,reflection);
            if(r()>.57) block(xx,yy,.157,q ? .35*r() : .13,175,.4);
          }
        }
        if(r()<.26) {
          const n=5+floor(r()*23);
          for(let k=0;k<n;k++)block(a,b+.021*k,.54,.018,base*.78);
        }
      } else {
        for(let k=0;k<32;k++) {
          const xx=a+r()*.58;
          const y1=b+.61-r()**3*.105, w1=r()*.12, l1=base*r();
          poly(c,gray(l1),[point(xx,b+.64),point(xx+w1,y1),point(xx+w1,b+.66)]);
          const w2=r()*.14, y2=b+.006+r()**5*.19;
          poly(c,gray(base*r()),[point(xx,b-.06),point(xx+w2,b-.02),point(xx+w2*.3,y2)]);
          chip(xx,b,.058*damage());
          chip(xx,b+.61,damage()*.049);
        }
        if (damage()<.58) {
          line([[a,b+.1],[a+.32,b+damage()*.54],[a+.5,b+.51]],base*.86,3);
        } else {
          line([[a+.14,b],[a+.18,b+.18],[a+.15,b+.56]],base*.56,6);
        }
        fracture(a,b,.62);
        fracture(a+.57,b+.04,.4);
        for(let n=0;n<70;n++)chip(a-.18+damage()*.21,b+damage()*.79,.062*damage()**2);
      }
      block(a-.06,b+.62,.73,.052,base*.2);
      block(a-.06,b+.61,.73,.023,base+48);
      for(let k=0;k<30;k++) {
        const xx=a-.08+r()*.73;
        block(xx,b+.65,r()*.03,r()**3*.44,18,r()*.25);
      }
      if (r()<.24) {
        block(i+.81,j+.56,.26,.17,22);
        block(i+.83,j+.55,.24,.15,base+59);
        for(let n=0;n<9;n++)block(i+.85+n*.019,j+.57,.009,.11,base*.33);
        line([[i+.81,j+.65],[i+.77,j+.68],[i+.78,j+1.3]],33,2);
      }
    }
    if (ruin) {
      for(let j=0;j<200;j++)chip(i+damage(),top+rows*damage(),.038*damage());
    }
    if (i%3===0) {
      block(i+.05,top,.049,bottom,10,.72);
      block(i+.05,top,.014,bottom,base+33);
      for(let j=1;j<bottom;j++) block(i+.043,j,.07,.054,40);
    }
  }
  // Slabs, accumulated dirt, railings and exposed cantilevers.
  for(let j=bottom;j>=1;j--){
    if(!iron && !ruin && j%3)continue;
    if(ruin && !iron && j%2===1) continue;
    const z = iron ? .29 : .18;
    const edge = ruin ? cols - r()*2.25 : cols;
    const v = j-.083;
    block(0,v,edge,.24,4,.48);
    poly(c, gray(base*.34), [point(0,v),point(edge,v),point(edge,v,z),point(0,v,z)]);
    block(0,v-.075,edge,.08,base*.98,1,z);
    block(0,v-.085,edge,.012,base+44,1,z);
    for(let k=0;k<edge*95;k++) {
      block(r()*edge,v-.073,r()*.064,r()*.064,r()<.6?9:213,r()*.52,z);
    }
    if(!iron && !ruin)continue;
    line([[0,v-.36,z],[edge,v-.36,z]],18,4);
    line([[0,v-.35,z],[edge,v-.35,z]],base+32,1.3);
    line([[0,v-.29,z],[edge,v-.29,z]],22,2);
    for(let n=0;n<edge*15;n++){
      let a=n/15;
      if(ruin && r()<.32)continue;
      line([[a,v-.08,z],[a+(ruin ? .23*(r()-.5) : 0),v-.36,z]],22,n%5===0?3:1.3);
    }
    if(ruin) {
      for(let k=0;k<25;k++) {
        const a=edge-.7*r();
        line([[a,v,z],[a+r()*.36,v+r()*.2,z],[a+r()*.55,v+r()*.66,z]],30,r()*3);
      }
    }
  }
}

function cables(c, r, y, drop, slope, count) {
  for(let i=0;i<count;i++) {
    const h=y+i*13+r()*24;
    c.strokeStyle=gray(14+r()*24,.94);
    c.lineWidth=1+r()**2*5;
    c.beginPath();
    c.moveTo(-60,h);
    c.quadraticCurveTo(470,h+drop*(1+r()*.28)+slope*.5,1150,h+slope+r()*43);
    c.stroke();
  }
}

// Diffuse silhouette and a cracked industrial window on the near focal plane.
function rainRoom(c,r) {
  for(let i=0;i<7;i++) {
    const x=i*233-190, y=1150-r()*600;
    const w=r()*36+25;
    poly(c,gray(52+r()*75),[[x-w,y+800],[x-w*.45,y],[x+w*.45,y],[x+w,y+800]]);
    for(let n=0;n<6;n++) {
      c.fillStyle=gray(49,.56);
      c.fillRect(x-w*.58,y+n*80,w*1.16,10);
    }
    const smoke = surface(540,960);
    for(let j=0;j<220;j++) {
      const d=r(),xx=x+d*670+r()*120-60, yy=y-d*392 + r()*d*210;
      bloom(smoke,xx*.5,yy*.5,19+d*92,gray(90+.2*yy,.06));
    }
    c.drawImage(smoke.canvas,0,0,W,H);
  }
  const soft = surface();
  soft.filter='blur(10px)';
  soft.drawImage(c.canvas,0,0);
  c.drawImage(soft.canvas,0,0);
  c.save();
  c.translate(520,920);
  c.rotate(-.076);
  for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
    const x=i*466-198, y=j*711-318;
    c.fillStyle=gray(60+r()*170,r()*.16);
    c.fillRect(x,y,466,711);
    for(let k=0;k<400;k++) {
      c.fillStyle=gray(8,r()*.21);
      c.fillRect(x+r()*466,y,r()*9,8+r()**4*127);
    }
  }
  for(const axis of [0,1]){
    for(let i=-2;i<=2;i++){
      const x=axis?i*711-318:i*466-198;
      const size=i===0&&!axis?74:28;
      for(const [w,l] of [[size+16,98],[size+10,22],[size+4,63],[size,12],[size*.7,22]]) {
        c.fillStyle=gray(l);
        c.fillRect(x-w*.5,-1300,w,2600);
      }
    }
    c.rotate(PI/2);
  }
  c.restore();
  const light=c.createLinearGradient(225,100,760,610);
  light.addColorStop(0,'rgba(234,238,231,0)');
  light.addColorStop(.71,'rgba(232,226,199,.28)');
  light.addColorStop(1,'rgba(255,249,217,0)');
  poly(c,light,[[1010,204],[1120,543],[0,1550],[0,830]]);
  for(let i=0;i<4100;i++){
    const x=r()*W,y=r()*H,sz=.4+r()**4*6;
    const len=r()**24*300;
    if(len>3) {
      c.beginPath();
      c.moveTo(x,y);
      c.bezierCurveTo(x+6,y-len*.35,x-14,y-len*.63,x+3,y-len);
      c.strokeStyle=gray(242,.16);
      c.lineWidth=sz*.66;
      c.stroke();
    }
    c.fillStyle=gray(12,.33);
    c.beginPath();
    c.ellipse(x,y,sz*.84,sz*1.17,.2,0,PI*2);
    c.fill();
    c.fillStyle=gray(255,.72);
    c.beginPath();
    c.arc(x-.2*sz,y+.51*sz,sz*.47,0,PI*2);
    c.fill();
  }
}

function noiseField(r,w,h) {
  const tile=surface(w,h), data=tile.createImageData(w,h);
  for(let i=0;i<data.data.length;i+=4) {
    const v=r()*255;
    data.data[i]=data.data[i+1]=data.data[i+2]=v;
    data.data[i+3]=255;
  }
  tile.putImageData(data,0,0);
  return tile.canvas;
}

function develop(c,r,index) {
  const grain=surface();
  grain.fillStyle='#808080';
  grain.fillRect(0,0,W,H);
  for (const [w,h,a] of [[9,14,.58],[34,55,.27],[119,200,.24],[420,115,.12],[372,620,.27],[916,1615,.22]]) {
    grain.globalAlpha=a;
    grain.drawImage(noiseField(r,w,h),0,0,W,H);
  }
  const map=grain.getImageData(0,0,W,H).data;
  const src=c.getImageData(0,0,W,H), pixels=src.data;
  for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){
    const vignette=((x-540)/720)**2+((y-890)/1230)**2;
    const raw=pixels[k];
    const light=clamp((raw-12)/188);
    const fleck=map[k]-128;
    const plaster=light*(1-light);
    const level=(raw+fleck*(.22+plaster*1.75)+
      (fleck>31?36:fleck< -32?-30:0)*plaster*2.5)*(1-vignette*.38);
    const value=level*.97+10;
    pixels[k]=value + light*14 - (index===1?10:2);
    pixels[k+1]=value+2;
    pixels[k+2]=value+(index===0?1:10)-light*(index===1?12:13);
  }
  c.putImageData(src,0,0);
  const soft=surface();
  soft.filter='blur(1.5px)';
  soft.drawImage(c.canvas,0,0);
  c.globalAlpha=.62;
  c.drawImage(soft.canvas,0,0);
  soft.filter='blur(19px)';
  soft.drawImage(c.canvas,0,0);
  c.globalCompositeOperation='screen';
  c.globalAlpha=.18;
  c.drawImage(soft.canvas,0,0);
  return c.canvas;
}

function negative(index) {
  const c=surface(), r=randomStream(9938+index);
  const sky=c.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,gray(index===1?110:157));
  sky.addColorStop(.36,gray(244));
  sky.addColorStop(.76,gray(177));
  sky.addColorStop(1,gray(55));
  c.fillStyle=sky;
  c.fillRect(0,0,W,H);
  for(let j=0;j<3;j++) {
    for(let i=0;i<13;i++){
      const x=r()*W-80,y=1100+j*190+r()*460,w=52+r()*190;
      c.fillStyle=gray(175-j*46+r()*25);
      c.fillRect(x,y,w,1000);
      c.fillRect(x+16,y-r()*40,44,50);
      for(let n=0;n<19;n++)for(let k=0;k<w-19;k+=22){
        c.fillStyle=gray(100-j*31,r()*.76);
        c.fillRect(x+k+6,y+12+n*33,13,20);
      }
    }
    bloom(c,520,1390,630,gray(230,.27));
  }
  if(index===0){
    facade(c,r,{x:1100,y:201,width:-458,height:908,depth:2.9,tilt:.22,cols:7,rows:8,light:167});
    facade(c,r,{x:-170,y:-320,width:624,height:1200,depth:2.46,tilt:.26,cols:6,rows:10,light:129,iron:true});
    cables(c,r,330,380,-394,3);
    cables(c,r,1320,395,-610,5);
    cables(c,r,1720,155,93,2);
    bloom(c,688,579,662,'rgba(255,239,204,.62)');
  } else if(index===1) {
    facade(c,r,{x:1210,y:843,width:-591,height:481,depth:1.53,tilt:.14,cols:6,rows:6,light:101});
    rainRoom(c,r);
    bloom(c,837,559,460,'rgba(255,248,223,.64)');
  } else {
    facade(c,r,{x:-130,y:604,width:522,height:591,depth:2.14,tilt:.24,cols:6,rows:8,light:132,ruin:true});
    bloom(c,194,1080,778,gray(250,.72));
    facade(c,r,{x:1230,y:414,width:-1014,height:-287,depth:1.23,tilt:.63,cols:5,rows:10,light:135,ruin:true});
    cables(c,r,61,471,269,2);
    cables(c,r,1390,-81,420,4);
    bloom(c,165,410,590,'rgba(255,245,220,.8)');
  }
  return develop(c,r,index);
}
