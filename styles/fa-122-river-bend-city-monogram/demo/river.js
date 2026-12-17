// Paint the view once. Keep the bright water facets separate for the moving light.
function makeRiver() {
  const view = document.createElement('canvas');
  view.width = 1080;
  view.height = 1920;
  const ctx = view.getContext('2d', { willReadFrequently: true });
  let seed = 122;
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const pick = list => list[Math.floor(rand() * list.length)];
  const sunX = 763, sunY = 884, bank = 1270;
  const rect = (c,x,y,w,h) => {
    ctx.fillStyle = c;
    ctx.fillRect(x,y,w,h);
  };
  function ellipse(c,x,y,rx,ry) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fill();
  }
  function poly(c,...v) {
    ctx.beginPath();
    for (let i=0; i<v.length; i+=2) ctx.lineTo(v[i], v[i+1]);
    ctx.fillStyle = c;
    ctx.fill();
  }
  function gradient(g,stops) {
    for (const [p,c] of stops) g.addColorStop(p,c);
    return g;
  }
  const sky = gradient(ctx.createLinearGradient(0,0,0,1120), [
    [0,'#1055a3'],[.36,'#4889ca'],[.68,'#a4c9db'],[.86,'#f5d3ad'],[1,'#ffc18b']
  ]);
  rect(sky,0,0,1080,bank);
  for (let i=0; i<55; i++) {
    const x = rand()*1200-120, y = rand()*590+300;
    for (let j=0; j<18; j++) {
      const u = rand()*160;
      ellipse('#fff8e809', x+u,y-u*.06+rand()*5,rand()*75,rand()*2.8);
    }
  }
  for (let j=0; j<3; j++) {
    let height = 0;
    for (let x=0; x<1080; x++) {
      height = height*.985 + (rand()-.5)*4;
      const y = 938 + j*39 + 40*Math.sin(x*.005+j) + 11*Math.sin(x*.022+j) + height;
      rect(['#b5a6a0','#918e92','#616878'][j],x,y,1,bank-y);
    }
  }
  function house(x,y,w,wall,roof) {
    const h = w*(.2+rand()*.41);
    rect(wall,x,y,w,bank-y);
    rect('#2a274456',x,y,w*.23,bank-y);
    poly(roof,x-3,y,x+w*.21,y-h,x+w*.85,y-h,x+w+3,y);
    poly('#382f448a',x-3,y,x+w*.21,y-h,x+w*.24,y);
    rect('#ffc177',x+w*.21,y-h,w*.64,1);
    rect(roof,x+w*.66,y-h-7,4,14);
    rect('#352643a8',x,y,w,3);
    for (let j=y+7;j<bank;j+=17) {
      for (let i=x+5;i<x+w-3;i+=10) {
        rect(rand()>.84?'#ffcf90':'#252444c9',i,j,4,9);
        rect('#f0ba86',i,j+9,5,1);
      }
    }
  }
  for (let x=-8; x<1080;) {
    const w = 25+rand()*48;
    house(x, 986+Math.sin(x*.011+2)*50+rand()*45, w,
      pick(['#bd8874','#d5aa87','#786073','#cb8262']),pick(['#684658','#85413c','#554352']));
    x+=w;
  }

  // Slender bell tower on the high bank, lit on one face.
  const clay='#693e42', gold='#f29953', slate='#283045';
  ctx.save();
  ctx.translate(218,747);
  rect(clay,-32,0,64,305);
  rect('#cd7041',13,0,19,305);
  rect(slate,-36,0,72,7);
  for (const y of [8,75,84,141,204]) {
    rect('#452f40',-35,y,70,5);
    rect(gold,13,y,22,3);
  }
  for (const x of [-22,-6,22]) {
    ellipse('#232033',x,34,5,11);
    rect('#232033',x-5,34,10,32);
    rect(gold,x-5,33,1,32);
  }
  ellipse('#e0a563',-10,115,17,17);
  ellipse('#3b2b3c',-10,115,15,15);
  poly(gold,-20,109,-10,114,-7,101,-9,117);
  poly(slate,-39,0,-17,-52,-9,-123,1,-178,12,-60,38,0);
  poly('#806354',1,-178,12,-60,38,0,14,0);
  rect(slate,0,-203,1.6,40);
  ellipse(gold,1,-180,3,3);
  ctx.restore();
  for (let x=-10;x<1100;) {
    const w=40+rand()*60;
    house(x,984+Math.sin(x*.006-2.9)*59+rand()*46,w,
      pick(['#b65d40','#d69c68','#dd995c','#9e604d','#534052']),pick([clay,slate,'#973d30']));
    x+=w;
  }
  for (let i=0;i<130;i++) {
    const x=rand()*1080, y=1010+Math.sin(x*.006-2.9)*58+rand()*56;
    const r=rand()*34+9;
    ellipse('#273039',x,y,r,r*1.25);
    for (let k=0;k<220;k++) {
      const a=rand()*6.28, d=Math.sqrt(rand())*r;
      const lit=Math.cos(a)*d>r*(.44+rand()*.5);
      ellipse(lit?pick(['#956432','#ba8438','#6f5531']):pick(['#263139','#303635','#424435']),
        x+d*Math.cos(a),y+d*1.3*Math.sin(a),rand()*5,rand()*6);
    }
  }
  rect('#684f4a',0,1140,1080,130);
  rect('#ffc998',0,1142,1080,4);
  const reach=gradient(ctx.createLinearGradient(0,1163,0,1270),[
    [0,'#cf9f78'],[1,'#565775']
  ]);
  rect(reach,0,1163,1080,107);
  for (let i=0;i<6900;i++) {
    const x=rand()*1080, y=1163+rand()*107;
    const gold=Math.abs(x-sunX)<rand()*92;
    rect(gold?'#ffe4a1aa':pick(['#ffd69250','#19233b36']),x,y,rand()*23,rand()*1.7);
  }
  // Distant ferry and its broken reflection.
  poly('#483944',585,1199,690,1199,681,1206,596,1206);
  rect('#efb379',602,1190,68,9);
  rect('#483944',599,1188,72,2);
  for(let x=605;x<664;x+=9) rect('#3f3541',x,1192,7,5);
  rect('#453442',625,1175,2,14);
  for(let i=0;i<52;i++) rect('#43314388',591+rand()*86,1207+rand()*8,rand()*12,1);
  const haze = gradient(ctx.createRadialGradient(sunX,sunY,26,sunX,sunY,558),[
    [0,'#ffe595'],[.15,'#ffbf67cc'],[.4,'#ffb35780'],[1,'#ffad4300']
  ]);
  rect(haze,0,0,1080,bank);
  ellipse('#fffde2',sunX,sunY,46,46);
  for (let i=0;i<9;i++) {
    const x=342+rand()*185, y=722+rand()*96, w=4+rand()*8;
    poly('#282c42',x-w,y-3,x,y,x+w,y-5,x+1,y+2);
  }

  // A near pier with two adjacent arches, receding toward the left.
  const deck = x => 1098-.088*x;
  function span(c,dy,offset) {
    ctx.save();
    ctx.translate(offset,dy);
    ctx.fillStyle=c;
    ctx.fill(new Path2D('M-80 1105 L1170 995 V1320 H1090 C1070 958 443 1035 410 1320 H304 C275 1100 -100 1110 -142 1320 H-160Z'));
    ctx.restore();
  }
  span('#482d38',20,-23);
  span('#131c31',0,0);
  for (let x=-1;x<1080;x+=3) {
    const y = deck(x);
    rect('#251f30',x,y-7,3,17);
    rect('#c47742',x,y-8,3,2);
    rect('#3e3036',x,y+13,3,3);
    rect('#ffe89d',x,y-12,3,1);
    rect('#171729',x,y-40,3,3);
    if (x%9===8) rect('#131a2a',x,y-40,2,34);
  }
  for(let x=30;x<1120;x+=156) {
    const y=deck(x);
    rect('#1c1929',x,y-44,9,40);
    rect('#492e34',x-2,y-45,13,4);
    if(x%312!==30) continue;
    rect('#14172a',x+3,y-111,3,76);
    poly('#14172a',x-5,y-128,x+14,y-128,x+9,y-107,x,y-107);
    rect('#ffd699',x,y-125,8,13);
    poly('#14172a',x-8,y-129,x+4,y-140,x+17,y-129);
  }
  for (const x of [119,142,265,501,526,539,863,886,932]) {
    const y=deck(x), h=49+rand()*13;
    const coat=pick(['#201c2b','#251d28','#3e2627']);
    const stride=rand()*6;
    ctx.save();
    ctx.translate(x,y-h);
    ellipse(coat,0,0,4.7,6);
    poly(coat,-2,4,2,4,7,9,9,28,6,26,5,16,6,33,-7,33,-6,18,-10,25,-7,10);
    for(const side of [-1,1]) {
      const foot=side*(3+stride);
      poly(coat,0,31,side*6,31,foot,h-9,foot-5,h-9,foot-4,h-12);
    }
    ctx.restore();
  }
  poly('#1e2130',295,1310,301,1150,363,1141,375,1310);
  poly('#393040',375,1310,363,1141,404,1150,415,1310);
  rect('#141729',285,1250,140,32);
  for (let i=0;i<260;i++) {
    const x=rand()*1080;
    rect('#c7937930',x,deck(x)+19+rand()*38,rand()*16,1);
  }
  const flare = gradient(ctx.createRadialGradient(sunX,sunY,30,sunX,sunY,280),[
    [0,'#fff3afaa'],[.47,'#ff8d3a55'],[1,'#ff713900']
  ]);
  rect(flare,0,0,1080,bank);

  // Displace the reflected bank in broken horizontal facets. Increasing
  // the wavelength toward the camera gives the water a vanishing plane.
  const pixels=ctx.getImageData(0,0,1080,1920);
  const rgba=pixels.data, sparkles=[];
  for (let y=bank;y<1920;y++) {
    const depth=(y-bank)/650;
    const fade=Math.min(1,(y-bank)/58);
    const swell=rand()*22+75*depth, phase=rand()*40;
    let dx=0, dy=0, light=0;
    for (let x=0;x<1080;x++) {
      if (x===0 || rand()<.12/(.5+depth*3)) {
        dx=(rand()-.5)*swell*2;
        dy=(rand()-.5)*swell*2.4;
        light=rand();
      }
      const u = Math.min(1079,Math.max(0,Math.floor(x+dx+16*Math.sin(x/54+phase))));
      const v = Math.min(bank-1, Math.floor(bank-2-(y-bank)*.81+dy+11*Math.cos(phase+x/21)));
      const a=(y*1080+x)*4, b=(v*1080+u)*4;
      const glitter=Math.exp(-(((x-sunX)/(64+depth*160))**2))*Math.pow(1-depth,1.5);
      const tint=light*glitter*2;
      const mix=(.74-depth*.67)*(.88+light*.24);
      const near=rgba[b]<55?1:fade;
      const far=((bank-1-Math.floor(light*10))*1080+x)*4;
      rgba[a]=rgba[far]*(1-near)+near*(rgba[b]*mix+12+220*tint);
      rgba[a+1]=rgba[far+1]*(1-near)+near*(rgba[b+1]*mix+28+136*tint);
      rgba[a+2]=rgba[far+2]*(1-near)+near*(rgba[b+2]*mix+46+36*tint);
      rgba[a+3]=255;
    }
  }
  for(let i=0;i<rgba.length;i+=4) {
    const noise=(rand()+rand()-1)*20;
    for(let j=0;j<3;j++) rgba[i+j]+=noise;
  }
  ctx.putImageData(pixels,0,0);
  for(let i=0;i<1600;i++) {
    const d=rand()**1.6;
    sparkles.push([sunX+(rand()+rand()-1)*(175+d*350), bank+d*570,
      (3+rand()*25)*(.5+d), .8+rand()*2.7, rand()*6.28, 1-d]);
  }
  return function drawRiver(c,t) {
    c.drawImage(view,0,0);
    c.fillStyle='#fffcd4';
    for (const [x,y,w,h,p,a] of sparkles) {
      const f=Math.sin(t*3+p+y*.15);
      c.globalAlpha=a*Math.max(0,f);
      if (f>0) c.fillRect(x+f*6,y,w*f,h);
    }
    c.globalAlpha=1;
  };
}
