// Local coordinates run from the heel of the hand toward the middle fingertip.
const drawHand = (() => {
  const roots = [[-195,-99],[-87,-165],[31,-184],[148,-158],[207,56]];
  const widths = [46,53,57,54,64];
  const palm = new Path2D(`M-244 -83 Q-238 -127 -205 -134 Q-151 -121 -138 -183
    Q-117 -223 -66 -219 Q-31 -216 -5 -235 Q40 -260 91 -222
    Q178 -224 202 -159 C202 -85 197 -56 227 -30 Q246 -7 252 -8
    C268 4 282 62 253 101 Q230 137 191 167 C117 215 107 236 82 310 L-64 852
    L-480 852 C-410 562 -254 306 -252 191 Q-248 148 -253 109 Q-267 34 -244 -83Z`);

  function surface(w,h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d');
  }
  function shade(c, x1,y1,x2,y2,stops) {
    const g=c.createLinearGradient(x1,y1,x2,y2);
    for (const [u,gray] of stops) g.addColorStop(u, 'rgb('+gray+' '+gray+' '+gray+')');
    c.fillStyle=g;
    c.fillRect(-600,-700,1200,1600);
  }
  function patch(c,x,y,rx,ry,rotation,v,opacity) {
    c.save();
    c.translate(x,y);
    c.rotate(rotation);
    c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba('+v+','+v+','+v+','+opacity+')');
    g.addColorStop(1,'rgba('+v+','+v+','+v+',0)');
    c.fillStyle=g;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function folds(c,paths) {
    c.lineCap='round';
    for (const [path,width] of paths) {
      c.lineWidth=width;
      c.strokeStyle='#000b';
      c.stroke(new Path2D(path));
      c.save();
      c.translate(-1,3);
      c.strokeStyle='#fff5';
      c.lineWidth=width*.48;
      c.stroke(new Path2D(path));
      c.restore();
    }
  }
  function makePalm(front) {
    const c=surface(880,1160);
    c.translate(500,280);
    c.clip(palm);
    shade(c,-260,28,194,164,[[0,246],[.11,222],[.34,74],[.58,18],[.88,3],[1,105]]);
    patch(c,-3,-85,280,249,.1,2,.9);
    patch(c,-208,4,80,274,.12,250,.85);
    patch(c,-169,392,34,360,.33,217,.56);
    patch(c,47,239,24,242,.41,0,.95);
    patch(c,149,43,119,198,.61,240,.87);
    patch(c,234,96,58,189,.8,0,.94);
    patch(c,-214,207,78,51,.5,255,.73);
    for (let i=0;i<4;i++) {
      const [x,y]=roots[i];
      patch(c,x-15,y,63,111,0,245,.86);
      patch(c,x+39,y+18,42,88,0,0,.96);
    }
    if (front) {
      patch(c,-98,44,141,195,-.65,215,.65);
      patch(c,38,50,103,209,.35,0,.93);
      patch(c,112,89,99,160,.56,255,.86);
      patch(c,-138,-83,167,54,.34,3,.84);
      folds(c,[
        ['M-250 -49 Q-173 -66 -92 -18 T64 -31',5],
        ['M-221 32 Q-112 49 24 -30 Q85 -70 160 -64',4],
        ['M24 167 C-18 75 48 -37 147 -58',5],
        ['M-167 194 Q-57 237 64 212',3],
        ['M-150 213 Q-58 247 30 233',1.8],
        ['M-189 -107 L-115 -73 M-38 -121 L25 -106 M62 -106 L141 -118',3]
      ]);
    } else {
      for (let i=0;i<4;i++) {
        const [x,y]=roots[i];
        const a=(x+92)/450;
        patch(c,x-8-a*160,y+165,43,230,a,0,.89);
        patch(c,x-34-a*160,y+166,22,234,a,242,.72);
        patch(c,x-17,y+42,40,55,a,255,.9);
      }
      patch(c,81,12,53,176,.67,220,.71);
      patch(c,130,31,33,180,.76,0,.94);
      patch(c,-149,272,57,356,.28,239,.58);
    }
    return c.canvas;
  }
  // The knuckles and their cross folds stay attached when a finger foreshortens.
  function makeFinger(front,i) {
    const c=surface(160,620);
    c.translate(80,532);
    const thumb=i===4;
    c.clip(new Path2D(`M-57 58 Q-62 21 -53 -81 Q-49 -132 -54 -192
      Q-58 -220 -52 -246 L-46 -339 Q-53 -371 -44 -399
      C-40 -449 -49 -489 -28 -511 Q-1 -535 26 -514
      C49 -491 38 -446 45 -402 Q51 -378 46 -347
      L51 -248 Q61 -210 52 -177 Q46 -135 56 -68 L63 59Z`));
    shade(c,-57,0,57,0,[[0,247],[.18,242],[.37,183],[.54,55],[.78,5],[.93,12],[1,109]]);
    patch(c,-12,-420,61,128,.06,255,.87);
    patch(c,21,-94,43,110,.08,0,.91);
    for (const y of thumb?[-280]:[-211,-367]) {
      patch(c,-20,y+7,59,63,.1,1,.82);
      patch(c,-24,y-21,48,47,0,249,.87);
      patch(c,4,y+53,33,47,.12,231,.54);
      for (let j=-3;j<=3;j++) {
        const k=y+j*5;
        const w=40-Math.abs(j)*6;
        folds(c,[['M'+(-w-3)+' '+(k+1)+' q'+w+' '+(front?10:-8)+' '+(w*1.87)+' -2',j===0?3.6:1.6]]);
      }
    }
    if (!front) {
      c.fillStyle='#181818';
      c.fill(new Path2D('M-33 -463 Q-30 -514 24 -491 Q37 -462 28 -417 Q0 -392 -31 -417Z'));
      c.fillStyle='#ddd';
      c.fill(new Path2D('M-30 -466 Q-14 -499 22 -488 Q33 -436 21 -418 Q-12 -406 -27 -419Z'));
      patch(c,24,-447,48,49,0,14,.99);
    }
    c.globalCompositeOperation='destination-in';
    const fade=c.createLinearGradient(0,-73,0,54);
    fade.addColorStop(0,'black');
    fade.addColorStop(1,'transparent');
    c.fillStyle=fade;
    c.fillRect(-80,-532,160,620);
    return c.canvas;
  }
  const hands=[false,true].map(front=>({
    base:makePalm(front), fingers:roots.map((_,i)=>makeFinger(front,i))
  }));
  const grain=surface(1080,1920);
  const film=grain.createImageData(1080,1920);
  let seed=132;
  for(let i=0;i<film.data.length;i+=4) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    film.data[i]=film.data[i+1]=film.data[i+2]=seed>>>24;
    film.data[i+3]=255;
  }
  grain.putImageData(film,0,0);

  return function(c,side,pivot,points) {
    const hand=hands[side];
    c.save();
    c.translate(...pivot.slice(0,2));
    c.rotate(pivot[2]);
    c.drawImage(hand.base,-500,-280);
    for (let i=0;i<5;i++) {
      const [x,y]=roots[i];
      const [px,py]=points[i];
      const a=-pivot[2], dx=px-pivot[0], dy=py-pivot[1];
      const u=dx*Math.cos(a)-dy*Math.sin(a)-x;
      const v=dy*Math.cos(a)+dx*Math.sin(a)-y;
      c.save();
      c.translate(x,y);
      c.rotate(Math.atan2(u,-v));
      c.scale(widths[i]/52,Math.hypot(u,v)/487);
      c.drawImage(hand.fingers[i],-80,-532);
      c.restore();
    }
    c.restore();
    if(side===1) {
      c.save();
      c.globalCompositeOperation='overlay';
      c.drawImage(grain.canvas,0,0);
      c.drawImage(grain.canvas,0,0);
      c.restore();
    }
  };
})();
