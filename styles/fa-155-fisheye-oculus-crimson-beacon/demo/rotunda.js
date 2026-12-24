'use strict';
const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false});
const rep=Number(document.documentElement.dataset.reducedMotionT);
const requested=parseFloat(new URLSearchParams(location.search).get('t'));
const still=Number.isFinite(requested)&&requested>=0 ? requested :
  matchMedia('(prefers-reduced-motion: reduce)').matches ? rep : null;

function stops(g,pairs) {
  for(const [x,color] of pairs) g.addColorStop(x,color);
  return g;
}
function circle(c,r,color,w=0) {
  c.beginPath(); c.arc(0,0,r,0,tau);
  if(w) {c.strokeStyle=color; c.lineWidth=w; c.stroke()}
  else {c.fillStyle=color; c.fill()}
}
function poly(c,color,...points) {
  c.beginPath(); c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath(); c.fillStyle=color; c.fill();
}
function barrel() {
  const c=layer(1080);
  c.translate(540,540);
  const metal=stops(c.createConicGradient(-2.22,0,0),[
    [0,'#070809'],[.071,'#404550'],[.096,'#c7cfdf'],[.149,'#282d34'],[.18,'#747e90'],
    [.26,'#080909'],[.37,'#171214'],[.432,'#651012'],[.465,'#ff8077'],
    [.51,'#350809'],[.57,'#060607'],[.66,'#dce4f5'],[.72,'#4e525e'],
    [.77,'#101215'],[.85,'#000'],[.94,'#606779'],[1,'#070809']]);
  circle(c,511,metal,3);
  circle(c,493,metal,29);
  circle(c,493,stops(c.createRadialGradient(0,0,478,0,0,508),[
    [0,'#000'],[.22,'#030306ee'],[.62,'#000000a5'],[.86,'#00000022'],[.98,'#000000cc']]),30);
  circle(c,478,'#050606',9);
  circle(c,480,metal,2);
  circle(c,473,'#d2d6dc',1.7);
  circle(c,470,'#121419',3);
  for(let i=0;i<4;i++) {
    c.save(); c.rotate(.35+i*PI/2);
    c.fillStyle='#000'; c.fillRect(-4,424,8,92);
    c.fillStyle='#8f969d'; c.fillRect(-4,464,.8,42);
    c.fillStyle='#000000d9'; c.fillRect(-.94,77,1.88,354);
    c.restore();
  }
  return c.canvas;
}
function corona() {
  const c=layer(1200), rng=sequence(190);
  c.translate(600,600);
  circle(c,600,stops(c.createRadialGradient(0,0,0,0,0,600),[
    [0,'#010103'],[.278,'#010103'],[.286,'#11131b'],[.29,'#fff'],[.307,'#fff'],
    [.339,'#c2cfe5'],[.44,'#383f50'],[.549,'#040507'],[.633,'#151922'],
    [.72,'#8892a4'],[.795,'#f6f8ff'],[.81,'white'],[.812,'#050506'],[1,'#000']]));
  for(let i=0;i<64000;i++) {
    const a=tau*rng(), x=cos(a),y=sin(a);
    const r=176+pow(rng(),2.4)*(168+140*noise(19*x,19*y)+110*noise(x*5,y*5));
    c.fillStyle=i%3?'#ffffff93':'#00000045';
    c.fillRect(x*r,y*r,rng()*2,1.25);
  }
  circle(c,174,'white',2);
  circle(c,355,'#9094a4',.95);
  flare(c,146,-95,64);
  return c.canvas;
}
const sky=landscape(), frame=barrel(), eclipse=corona();

function dome(c,phase,mode,x,y) {
  c.save();
  c.beginPath(); c.arc(0,0,470,0,tau); c.clip();
  c.save();
  c.translate(x*70+sin(phase)*22,y*65+cos(phase)*19);
  c.rotate(-.12-.34*cos(phase)+.22*x);
  const size=1.04+.055*sin(phase)+.05*(x*x+y*y);
  c.scale(size,size); c.drawImage(sky,-620,-620);
  // Parallax along the sun's axis. Each grain completes a whole number
  // of journeys in one cycle and fades before it returns to the source.
  c.fillStyle='white';
  for(let i=0;i<370;i++) {
    const age=(field[i]+phase/tau*(1+i%2))%1;
    const a=field[i+400]*tau+.2*age;
    const r=age*age*570, s=.75+age*2.2;
    c.globalAlpha=sin(PI*age)**2;
    c.fillRect(-45+cos(a)*r,52+sin(a)*r,s,s);
  }
  c.restore();
  if(mode>0) {
    c.translate(x*64,y*64);
    c.rotate(phase);
    const radius=mode*(615+66*sin(phase));
    c.beginPath(); c.arc(0,0,radius,0,tau); c.clip();
    const scale=.78+mode*.19+.071*sin(phase)+.05*(x*x+y*y);
    c.scale(scale,scale);
    c.drawImage(eclipse,-600,-600);
    if(radius>2) circle(c,radius/scale-2,'#fcfdff',4);
  }
  c.restore();
  c.drawImage(frame,-540,-540);
}

function footlight() {
  const c=layer(1280,1930), rng=sequence(165);
  c.translate(640,1610);
  c.save();
  // A long oblique cone intersects the stage in a foreshortened ellipse.
  c.beginPath(); c.moveTo(127,-1550); c.lineTo(270,0);
  c.ellipse(0,0,270,84,0,0,PI); c.closePath(); c.clip();
  c.fillStyle=stops(c.createLinearGradient(0,-1550,0,20),[
    [0,'#000'],[.51,'#050000'],[.68,'#320000'],[.93,'#930000'],[1,'#ff0300']]);
  c.fillRect(-280,-1550,610,1660);
  for(let i=0;i<6500;i++) {
    const x=rng()*540-270, y=-rng()*870, s=.4+1.65*rng();
    c.fillStyle='rgba(255,24,9,'+rng()*.45+')'; c.fillRect(x,y,s,s);
  }
  c.restore();
  c.save(); c.scale(1,.326);
  circle(c,615,stops(c.createRadialGradient(0,0,0,0,0,615),[
    [0,'#ff0000'],[.43,'#ce0300b0'],[.51,'#b0000044'],[.66,'#8d000013'],[1,'#ff000000']]));
  circle(c,270,stops(c.createRadialGradient(0,0,0,0,0,270),[
    [0,'#ff5733'],[.56,'#ff1c09'],[.97,'#ff0000'],[1,'#e20000']]));
  c.restore();
  for(let i=0;i<36000;i++) {
    const x=rng()*900-450, y=rng()*310-155;
    if((x*x+9.4*y*y)>195000*rng()) continue;
    c.fillStyle=i%3?'#04000018':'#ff35132b';
    c.fillRect(x,y,rng()*6,.8);
  }
  poly(c,'#240000c9',-96,1,0,-16,96,2,13,32,-44,92,-182,66);
  return c.canvas;
}
const light=footlight();
function station(c,yaw) {
  const ink='#060203', burnt='#460000', edge='#fd2514';
  function plate(h,w,deep) {
    c.save(); c.translate(0,h);
    poly(c,'#130001',-w,-5,w,-6,w,deep,13,deep+.31*w,-w,deep);
    poly(c,'#810401',13,.3*w,w,-4,w,deep,13,deep+.31*w);
    poly(c,'#b70b00',-w,-5,-12,-.32*w,w,-6,13,.31*w);
    poly(c,edge,-w,-5,13,.31*w,w,-6,13,.31*w+2);
    c.restore();
  }
  plate(-16,96,18); plate(-28,88,12);
  poly(c,ink,-79,-26,-52,-201,53,-200,78,-24,12,1);
  poly(c,stops(c.createLinearGradient(10,0,80,0),[
    [0,'#210001'],[.82,'#750301'],[1,'#ff1501']]),11,-180,54,-201,78,-24,12,1);
  poly(c,burnt,-80,-26,-52,-200,-48,-196,-74,-25);
  poly(c,'#1b0000',-65,-31,-45,-145,-39,-142,-53,-27);
  poly(c,'#190000',27,-41,26,-159,45,-166,60,-54);
  for(let i=0;i<8;i++) {
    const y=-143+i*11;
    poly(c,'#5e0000',27,y,48+i,y-8,49+i,y-6,27,y+2);
  }
  poly(c,'#da0700',-80,-26,-52,-201,-51,-201,-78,-26);
  poly(c,'#ef1000',11,-180,12,1,13,-1);
  plate(-210,73,13); plate(-222,78,10);
  c.beginPath(); c.moveTo(22,-264); c.bezierCurveTo(127,-232,55,-116,95,-30);
  c.bezierCurveTo(109,6,100,31,247,64);
  c.bezierCurveTo(310,79,345,142,380,146);
  c.lineWidth=5; c.strokeStyle='#170000'; c.stroke();
  c.lineWidth=1; c.strokeStyle='#3d0100'; c.stroke();
  c.translate(0,-233);
  for(let j=0;j<3;j++) {
    c.fillStyle=stops(c.createLinearGradient(-48,0,48,0),[[0,'#780500'],[.15,'#320000'],[.3,ink],[.79,'#370000'],[.91,edge],[1,burnt]]); c.beginPath();
    c.ellipse(0,-j*7,50-j*6,11,0,0,tau); c.fill();
    c.lineWidth=1.6; c.strokeStyle='#ff1200'; c.stroke();
  }
  c.translate(0,-85); c.scale(.84+.13*yaw,1);
  poly(c,ink,-69,-7,-45,-7,-45,36,-26,56,26,56,45,36,45,-7,69,-7,69,44,29,79,-29,79,-69,44);
  poly(c,edge,69,-7,69,44,29,79,63,41,63,-7);
  for(const s of [-1,1]) {
    c.fillStyle=ink; c.fillRect(s*55-22,-9,44,18);
    c.fillStyle='#ae0802'; c.fillRect(s*55-20,-9,38,3);
  }
  c.rotate(.21*yaw); c.scale(.80-.23*yaw,1);
  c.translate(12*yaw,0);
  circle(c,55,'#170000',15);
  circle(c,64,'#ff3412',2);
  circle(c,55,ink,11);
  const steel=stops(c.createConicGradient(-1,0,0),[
    [0,'#040000'],[.09,'#b50801'],[.13,'#ff7042'],[.21,'#200000'],
    [.45,'#030000'],[.54,'#c51105'],[.58,'#380000'],[.8,'#0b0000'],
    [.88,'#fa2707'],[1,'#040000']]);
  circle(c,56,steel,13);
  circle(c,60,'#000',1.6); circle(c,53,'#100000',1.8);
  for(let i=0;i<8;i++) {
    c.rotate(PI/4);
    c.fillStyle='#ff5e29'; c.fillRect(-1.45,55,3.4,4.2);
    c.fillStyle='#150000'; c.fillRect(-1.4,55,3,3);
  }
  circle(c,47,'#ff3515',2);
  circle(c,45,stops(c.createLinearGradient(-30,-38,10,47),[
    [0,'#da1005'],[.22,'#440301'],[.61,'#130001'],[1,'#9a0900']]));
  c.fillStyle='#ff3b13'; c.fillRect(-1,-46,2,92); c.fillRect(-46,-1,92,2);
  circle(c,15,'#ff4c26',2); circle(c,3,'#ffe6cb'); flare(c,0,0,16);
}
const pointer={x:0,y:0}, gaze={x:0,y:0};
let offset=0, time=0;
function paint(t) {
  const phase=t*tau/12, mode=clamp((.3-cos(phase+offset))/.93);
  const w=canvas.width, h=canvas.height;
  const wide=w/h>1.05;
  const unit=min(w/1080,h/1920);
  ctx.fillStyle='black'; ctx.fillRect(0,0,w,h);
  const r=wide?min(w*.295,h*.442):unit*494;
  const bx=wide?w/2+r*.94:w/2+unit*72, by=wide?h*.825:h/2+unit*630;
  const s=wide?r/585:unit;
  ctx.save(); ctx.translate(bx,by); ctx.scale(s,s);
  ctx.globalAlpha=.965+.035*cos(phase*4); ctx.drawImage(light,-640,-1610);
  ctx.restore();
  ctx.save(); ctx.translate(wide?w/2-r*.59:w/2-unit*13,wide?h*.486:h/2-unit*327);
  ctx.scale(r/512,r/512);
  dome(ctx,phase,mode,gaze.x,gaze.y); ctx.restore();
  ctx.save(); ctx.translate(bx,by); ctx.scale(s,s);
  station(ctx,.72*sin(phase)+gaze.x); ctx.restore();
}
function resize() {
  const scale=min(devicePixelRatio,2,2200/innerHeight);
  canvas.width=Math.round(innerWidth*scale); canvas.height=Math.round(innerHeight*scale);
  paint(still??time);
}
resize();
addEventListener('resize',resize);
if(still===null) {
  canvas.onpointermove=e=>{
    pointer.x=2*e.clientX/innerWidth-1; pointer.y=2*e.clientY/innerHeight-1;
  };
  canvas.onpointerleave=()=>{pointer.x=pointer.y=0};
  canvas.onclick=()=>{offset=(cos(time*tau/12+offset)>.3?PI:0)-time*tau/12};
  const start=performance.now();
  function step(now) {
    gaze.x=mix(gaze.x,pointer.x,.09); gaze.y=mix(gaze.y,pointer.y,.09);
    time=max(0,now-start)/1000%12;
    paint(time);
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
