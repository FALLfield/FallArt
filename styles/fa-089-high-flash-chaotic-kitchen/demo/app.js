"use strict";
const studio=createStudio();
const { PI,TAU,sin,cos,sqrt,abs,floor,max,min,pow,exp,sat,smooth,noise,fb,generator,surface }=studio;
const {renderSet,loafXY}=createKitchen(studio);
const stage=document.querySelector('canvas');
const ctx=stage.getContext('2d',{alpha:false});
const shots=Object.create(null);
const order=['tilt','spill','rolls','skillet','fruit','splash','supper','plate','charred','sofa'];
function plate(name){if(!shots[name])shots[name]=renderSet(name);return shots[name]}
function img(name){ctx.drawImage(plate(name),-80,-90)}
function range(a,b,t){return sat((t-a)/(b-a))}
function ease(a,b,t){return smooth(range(a,b,t))}
function pulse(a,t){return t<a?0:exp(-10*(t-a))*sin(56*(t-a))}
function hand(t){return 2.9*sin(13*t+.6)+sin(t*26.7)*1.2+.45*sin(t*51)}
function camera(scale,roll,x,y){
 ctx.save();ctx.translate(360+x,640+y);ctx.rotate(roll);ctx.scale(scale,scale);ctx.translate(-360,-640)
}
function ellipse(g,x,y,a,b,color,angle=0){
 g.beginPath();g.ellipse(x,y,a,b,angle,0,TAU);g.fillStyle=color;g.fill()
}
function tint(g,x,y,r,stops){
 let grad=g.createRadialGradient(x,y,0,x,y,r);
 for(let [a,b] of stops)grad.addColorStop(a,b);
 return grad
}
function flake(rng,base){
 let c=surface(36,36),g=c.getContext('2d');
 g.beginPath();
 for(let i=0;i<12;i++){
  let r=10+6.8*rng(),a=TAU*i/12;
  g.lineTo(18+r*cos(a),18+r*sin(a))
 }
 g.closePath();g.clip();
 let f=tint(g,12,11,21,base);
 g.fillStyle=f;g.fillRect(0,0,36,36);
 for(let i=0;i<56;i++)ellipse(g,rng()*36,rng()*36,rng()*2,1,rng()>.5?'#fff6de66':'#180a042e');
 return c
}
const grainRand=generator(1792),flakes=[];
for(let i=0;i<10;i++){
 let p=i<5?[[0,'#fff'],[.5,'#fff9e7'],[1,'#a98d6b']]:i<8?[[0,'#ffdc7b'],[.43,'#ce6d14'],[1,'#3f1605']]:[[0,'#895027'],[.4,'#482417'],[1,'#180c07']];
 flakes.push(flake(grainRand,p))
}
// Fractal, optically thin billows with a sharp particulate core and a softer edge.
function vapor(seed){
 let c=surface(302,302),g=c.getContext('2d'),im=g.createImageData(302,302),d=im.data,rng=generator(seed);
 for(let y=0,k=0;y<302;y++)for(let x=0;x<302;x++,k+=4){
  let a=x-151,b=y-151,r=sqrt(a*a+b*b)/150;
  if(r>1)continue;
  let u=x*.025+seed,v=y*.025+61;
  let n=fb(u+1.58*fb(v*.81,u*.76),v+1.3*noise(u,v)),m=fb(u*4,v*4);
  let f=n*.76+.24*m;
  let value=205+54*f-28*r+25*m+19*(rng()-.5);
  d[k]=value+11;d[k+1]=value+4;d[k+2]=value-11;
  d[k+3]=255*sat((.68-r+.91*(f-.42))*1.49)*sat((f-.17)*2.48)*(rng()*.47+.67)
 }
 g.putImageData(im,0,0);return c
}
let puffs;
function cloud(x,y,w,h,a,rot,n){
 if(!puffs)puffs=[vapor(4),vapor(109),vapor(307),vapor(724)];
 if(a<=.003)return;
 ctx.save();ctx.globalAlpha=sat(a);ctx.translate(x,y);ctx.rotate(rot);
 ctx.drawImage(puffs[n%4],-w/2,-h/2,w,h);ctx.restore()
}
function dustBurst(t){
 const launch=ease(.118,.488,t),fall=max(0,t-.78),k=launch+.22*fall,gravity=fall*fall*417;
 const fade=launch*(1-ease(1.34,2.2,t)),rng=generator(871);
 if(fade<=0)return;
 // Two narrow fans burst in different planes, preserving the silhouette of the bowl.
 for(let i=0;i<47;i++){
  let d=rng(),side=i%4===0?1:-1;
  let a=side<0?-1.42-rng()*.77:-.81-rng()*.5;
  let v=d*(side<0?478:259)+55;
  let x=203+v*k*cos(a)+sin(d*18)*48,y=742-v*k*abs(sin(a))+gravity*(.35+.32*d);
  let r=(67+152*rng())*(.26+k*.85+fall*.24);
  cloud(x,y,r,r*(1.17+.52*rng()),(side>0?.31:.54)*fade*(1-.43*d),a+1.4+fall*(d-.4),i)
 }
 for(let i=0;i<13;i++){
  let d=rng();cloud(313+310*k*d,799-95*sin(d*PI)*k+gravity*.27,100+rng()*160,60+rng()*113,fade*(.43-.27*d),d-.8,i)
 }
 // Ballistic powder. Small grains travel further than the larger lumps.
 for(let i=0;i<1620;i++){
  let angle=-.38-2.56*rng(),d=rng(),vx=cos(angle)*(103+368*d);
  let vy=sin(angle)*(117+541*d),s=.48+pow(rng(),4)*4.95;
  let x=236+vx*k+(rng()-.5)*130,y=772+vy*k+gravity*(.88+d*.44)+(rng()-.5)*87;
  let floorY=862+rng()*272;
  if(y>floorY)y=floorY-abs(44*sin(9*(t-1.44)))*max(0,1-(t-1.33));
  if(x< -20||x>749||y< -12||y>1322)continue;
  ctx.globalAlpha=sat((.39+.7*d)*fade);
  if(s<1.54){ctx.fillStyle=i%5?'#fffcee':'#dfc8a4';ctx.fillRect(x,y,s,s*1.23)}
  else ctx.drawImage(flakes[i%5],x-s,y-s,2*s,1.8*s)
 }
 ctx.globalAlpha=1
}
function crumbsAir(t,kind,n,originX,originY,strength){
 let rng=generator(685),a=range(0,1.21,t);
 if(a<=0||a>=1)return;
 ctx.save();
 for(let i=0;i<n;i++){
  let dx=(rng()-.5)*2,vy=randParticle(rng,.56,1.33),size=1.6+pow(rng(),3)*8;
  let x=originX+dx*(128+450*a),y=originY+(rng()-.5)*82+strength*(a*a*1.86-1.67*vy*a);
  ctx.globalAlpha=sat((1-a)*4);
  ctx.drawImage(flakes[kind+i%2],x-size,y-size,size*2,size*2.22)
 }
 ctx.restore()
}
function randParticle(rng,a,b){return a+(b-a)*rng()}
function steam(t,x,y,opacity,wide){
 for(let i=0;i<16;i++){
  let p=(i*.3819+t*.63)%1;
  let w=71+118*p;
  cloud(x+sin(i*16.78)*wide+sin(i*5+t*3)*p*63,y-350*p,w,w*1.67,opacity*sin(p*PI),sin(t*4+i)*.48,i)
 }
}
function baker(t){
 if(t<2.26){
  let hit=pulse(.355,t)+.33*pulse(.88,t);
  let f=ease(.03,.419,t),drop=ease(.86,1.59,t);
  if(t<.258){
   let p=range(0,.258,t);
   camera(1.063+.255*p*p,.14-.36*p*p,-36+32*p,22+105*p*p)
  }else if(t<1.69){
   let push=ease(.258,.439,t);
   camera(1.214-.189*push+.086*drop+.021*hit,-.153+.086*f+.053*drop+.016*hit,
    -17*(1-f)+hand(t)*.56+8*hit,72*(1-f)-38*drop+13*hit);
  }else{
   camera(1.41+.23*ease(1.69,2.18,t),.121+hand(t)*.004,68,-197+19*sin(5*t))
  }
  img(t<.258?'tilt':'spill');dustBurst(t);
  ctx.restore()
 }else{
  let p=t-2.26,hit=pulse(0,p),q=ease(0,.25,p);
  if(p<1.08)camera(1.356-.27*q+.13*p,.127-.041*p+.022*hit,19*hit,-36+34*hit);
  else camera(1.68+.25*ease(1.08,1.75,p),-.168,-92-25*sin(8*p),-133+35*sin(7*p));
  img('rolls');steam(t,354,667,.096,201);steam(t,435,926,.052,189);
  crumbsAir(p,5,139,360,751,458);
  ctx.restore()
 }
}
function makeDrop(type){
 let c=surface(56,56),g=c.getContext('2d');
 const s=type===0?[[0,'#ff8c40'],[.26,'#ff4813'],[.56,'#d81805'],[.85,'#850b03'],[1,'#e63809']]:
 type===1?[[0,'#cf771616'],[.6,'#d0781755'],[.87,'#8d460b9b'],[1,'#fff0aff9']]:
 [[0,'#fff395'],[.51,'#ffcf3c'],[.83,'#d88112'],[1,'#fff0ba']];
 ellipse(g,28,28,26,26,tint(g,23,22,32,s));
 ellipse(g,17,14,7,3.7,'#fffff6ea',-.67);ellipse(g,9,22,1.7,2.3,'#fff9dbde');
 ellipse(g,41,44,5,1.8,'#ffda897e',-.65);
 return c
}
const drops=[makeDrop(0),makeDrop(1),makeDrop(2)];
function fizzy(t){
 let rng=generator(7661);
 for(let i=0;i<178;i++){
  let a=rng()*TAU,d=.86+rng()*.48,p=(rng()+t*(.68+1.45*rng()))%1;
  let x=277+cos(a)*d*126,y=785+sin(a)*89*d+.16*(x-277);
  let r=(3+pow(rng(),2)*10)*sqrt(p);
  if(i%5===1){
   y-=p*(1-p)*251;x+=p*56*cos(a);
   r*=.61
  }
  if(p<.91)ctx.drawImage(drops[1],x-r,y-r,2*r,2*r);
  else{
   ctx.globalAlpha=sat((1-p)*9);
   ellipse(ctx,x,y,r*1.17,r*.84,'#fff5bc9d');
   ctx.globalAlpha=1
  }
 }
}
function tomatoFlight(t){
 if(t<4.79||t>5.52)return;
 let p=range(4.79,5.52,t);
 ctx.save();
 ctx.translate(208+194*p,99+p*p*555);ctx.rotate(2.38*p-1.8);ctx.scale(1-.42*p,1-.43*p-.31*sin(p*PI));
 ctx.drawImage(plate('fruit'),-440,-740);
 ctx.restore()
}
function cascade(t){
 if(t<5.37||t>6.93)return;
 let p=ease(5.37,5.82,t),q=range(6.17,6.93,t),h=sat(p-1.25*q*q);
 if(h<.01)return;
 let w=.42+.58*p+.21*q,k=h*(1+.095*q);
 ctx.save();
 ctx.translate(360+29*q,643+103*q*q);ctx.scale(w,k);ctx.translate(-360,-643);
 ctx.globalAlpha=sat(h*4);
 img('splash');ctx.restore();
 const rng=generator(7621);
 for(let i=0;i<82;i++){
  let speed=rng(),u=rng()-.5,v=rng(),a=pow(rng(),2);
  let x=359+u*914*(.39+.61*p+.43*q),y=672-(115+v*431)*p+(speed-.5)*147+783*q*q;
  if(x< -60||x>780)continue;
  let r=1.72+a*(u<-.31||u>.31?16:8);
  ctx.save();ctx.translate(x,y);ctx.rotate(.95*u+q*1.2);
  ctx.globalAlpha=sat(h*5);ctx.drawImage(drops[0],-r,-r*(1+speed),2*r,2*r*(1+speed));
  ctx.restore()
 }
}
function cook(t){
 if(t<6.925){
  let hit=pulse(5.407,t)+.37*pulse(6.355,t);
  if(t<4.87){
   let p=t-4,zoom=ease(0,.32,p);
   camera(1.24+.59*zoom+.09*p,.05-.15*zoom+hand(t)*.003,92*zoom+17*sin(p*6),-209*zoom+hand(t))
  }else{
   let p=ease(4.87,5.39,t),b=ease(5.39,5.76,t),f=ease(6.2,6.91,t);
   camera(1.39-.186*p-.19*b+f*.13+.023*hit,.162-.085*p-.028*b-.11*f+.018*hit,
    -42+43*p+hit*15+hand(t)*.45,-75+91*p+hit*23-26*f)
  }
  img('skillet');fizzy(t<5.83?t:t<6.15?5.83:t-.32);steam(t,269,711,.036,134);
  tomatoFlight(t);cascade(t);
  ctx.restore()
 }else{
  let p=t-6.925,h=pulse(0,p);
  camera(1.38-.26*ease(0,.33,p)+.24*p,-.137+.17*p+.024*h,19*h,-66+28*h);
  img('supper');crumbsAir(p,1,145,365,662,359);steam(t,343,726,.091,225);
  ctx.restore()
 }
}
function charred(t){
 let p=t-8,apex=range(0,1.08,p),height=4*apex*(1-apex),
 bounce=max(0,p-1.08),hop=abs(sin(bounce*17))*88*exp(-bounce*5);
 let shake=pulse(1.08,p);
 camera(1.147-.116*height+.167*bounce,-.083+.165*apex+.021*shake,hand(t)*1.45,-61+55*height+shake*31);
 img('plate');
 let lift=height*413+hop;
 ctx.save();
 ctx.translate(378+lift*.18,843-87*height);ctx.rotate(.18-.61*height);
 ctx.globalAlpha=.46-.22*height;
 ctx.beginPath();
 for(let i=0;i<108;i++){
  const [x,y]=loafXY(i*TAU/108,1-.086*height);
  ctx.lineTo(x,-y*(.61-.26*sin(apex*TAU)**2))
 }
 ctx.closePath();ctx.fillStyle='#341c12';ctx.fill();
 ctx.restore();
 ctx.save();
 ctx.translate(360+56*sin(apex*TAU),809-lift);
 ctx.rotate(-.86*height+.05*shake);
 ctx.scale(1+.087*height,1-.57*sin(apex*TAU)**2+.055*shake);
 ctx.translate(-360,-809);img('charred');
 steam(t*1.56,331,724,.22,174);
 ctx.restore();
 crumbsAir(p-.09,8,85,369,694,672);
 crumbsAir(bounce,8,96,336,881,327);
 ctx.restore()
}
function glints(t){
 let rng=generator(8923);
 for(let k=0;k<22;k++){
  let a=rng()*TAU,d=rng(),f=(.5+.5*cos(t*6.2+11*k))**7;
  let x=360+199*cos(a)+40*sin(a),y=792+87*sin(a)+39*cos(a);
  ctx.globalAlpha=f*.85;
  ellipse(ctx,x,y,1.3+d*3,1.35,'#fffde9',a*.5)
 }
 ctx.globalAlpha=1
}
function toastShot(t){
 if(t<9.642){charred(t);return}
 let p=t-9.642,shake=pulse(.28,p),lock=ease(0,.475,p);
 if(t<11.33){
  camera(1.32-.25*lock+.033*shake-.025*ease(.6,1,p),
   .146-.217*lock+shake*.024,20*(1-lock)+8*shake+hand(t)*.31,-85+53*lock+21*shake)
 }else{
  let f=ease(11.33,12,t);
  camera(1.41+.23*f,.04+.069*f,6-36*f,-122-58*f)
 }
 img('sofa');glints(t);
 crumbsAir(p,5,83,353,844,308);
 // Trace the front lip of the loaf in precisely the same projection as the set.
 for(let [a,w,h,lag] of [[4.28,16,104,.04],[4.55,8,51,.07],[4.78,20,110,.32],[4.91,9,71,.61],[5.57,14,96,.8]]){
  let [x,y]=loafXY(a,1),dx=x*cos(.36)+(y-3)*sin(.36),dy=-x*sin(.36)+(y-3)*cos(.36)-25;
  let q=range(lag,lag+1.48,p),d=(112-h)*q*q;
  let xx=360+dx,yy=889-sin(.657)*dy-(154-h)*cos(.657);
  let r=w*(.32+.49*q);
  if(d>1){
   ctx.lineCap='round';ctx.beginPath();ctx.moveTo(xx,yy);
   ctx.quadraticCurveTo(xx+1,yy+.47*d,xx-.3,yy+.75*d);
   ctx.lineWidth=r*1.28;ctx.strokeStyle='#ffc537';ctx.stroke();
   ctx.lineWidth=max(.8,r*.17);ctx.strokeStyle='#fff3a5';ctx.stroke()
  }
  ctx.drawImage(drops[2],xx-r,yy+.75*d-1.1*r,2*r,2.2*r)
 }
 ctx.restore()
}
const vignette=ctx.createRadialGradient(363,674,193,365,666,791);
vignette.addColorStop(0,'rgba(26,13,8,0)');vignette.addColorStop(.63,'rgba(26,13,8,.047)');vignette.addColorStop(1,'rgba(14,8,9,.31)');
const film=surface(226,233);
{
 let g=film.getContext('2d'),im=g.createImageData(226,233);
 for(let i=0;i<im.data.length;i+=4){
  let c=grainRand()>.49?255:0;
  im.data[i]=im.data[i+1]=im.data[i+2]=c;im.data[i+3]=floor(grainRand()*11)
 }
 g.putImageData(im,0,0)
}
const filmPattern=ctx.createPattern(film,'repeat');
function draw(seconds){
 let t=(seconds%12+12)%12;
 ctx.setTransform(1,0,0,1,0,0);
 ctx.globalAlpha=1;ctx.fillStyle='#271911';ctx.fillRect(0,0,720,1280);
 if(t<4)baker(t);else if(t<8)cook(t);else toastShot(t);
 ctx.fillStyle=vignette;ctx.fillRect(0,0,720,1280);
 for(let t0 of [.386,2.26,4,5.58,6.925,8,9.642,10.04,11.33]){
  let k=t-t0;
  if(k>=0&&k<.116){
   ctx.globalAlpha=.29*(1-k/.116)**3;
   ctx.fillStyle='#fff7e3';ctx.fillRect(0,0,720,1280);ctx.globalAlpha=1
  }
 }
 let x=floor(t*24)*47%226,y=floor(t*24)*97%233;
 ctx.save();ctx.translate(-x,-y);ctx.fillStyle=filmPattern;ctx.fillRect(0,0,961,1515);ctx.restore()
}
// The supplied clocks still own RAF. For fixed times paint just the requested instant.
const rawTime=(new URLSearchParams(location.search).get('t')||'').trim();
const seekTime=parseFloat(rawTime);
const reduced=!rawTime&&window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function play(){
 let startTime;
 function tick(now){
  if(startTime===undefined)startTime=now;
  draw((now-startTime)*.001);requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
function prepare(){
 draw(0);
 const pending=order.filter(n=>!shots[n]);
 let begun=false;
 function ready(){if(begun)return;begun=true;play()}
 function fallback(){
  let i=0;
  function bake(){if(i===pending.length)return ready();plate(pending[i++]);setTimeout(bake,1)}
  setTimeout(bake,1)
 }
 if(!window.Worker||!window.OffscreenCanvas){fallback();return}
 prepareFrames(pending,(name,bitmap)=>{
  if(shots[name])bitmap.close();
  else shots[name]=bitmap;
  if(shots.tilt&&shots.spill)ready()
 },fallback)
}
if((Number.isFinite(seekTime)&&seekTime>=0)||reduced){
 const target=reduced?Number(document.documentElement.dataset.reducedMotionT):seekTime;
 requestAnimationFrame(()=>draw(target))
}else prepare()
