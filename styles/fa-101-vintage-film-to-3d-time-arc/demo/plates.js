'use strict';
// The die is laid out in a 1080 x 1920 field. Its margins allow the camera to roll.
const Plates = (() => {
 let c, seed, die;
 const pi=Math.PI, tau=2*pi;
 function begin(w,h,s) {
   const canvas=document.createElement('canvas');
   canvas.width=w; canvas.height=h;
   c=canvas.getContext('2d'); seed=s;
 }
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function range(a,b){return a+(b-a)*rnd()}
 const gray=x=>'rgb('+x+','+x+','+x+')';
 function ink(h,col){return die?gray(h):col}
 function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function line(x,y,a,b,w,f){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=f;c.stroke()}
 function poly(p,f){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=f;c.fill()}
 function oval(x,y,rx,ry,f){c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=f;c.fill()}
 function grad(x,y,u,v,...colors){
   const g=c.createLinearGradient(x,y,u,v);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),typeof v==='number'?gray(v):v));return g;
 }
 function path(str,f,w=0){const p=new Path2D(str);if(w){c.lineWidth=w;c.strokeStyle=f;c.stroke(p)}else{c.fillStyle=f;c.fill(p)}}
 function rivet(x,y,r,h){
   oval(x,y,r,r,ink(h-18,'#1d1412'));oval(x-0.4,y-0.6,r*.74,r*.74,ink(h+9,'#d79151'));
   oval(x-.3*r,y-.38*r,.3*r,.21*r,ink(h+16,'#ffe5a4'));
 }
 function cable(x,y,u,v,sag,w,h) {
   path('M'+x+' '+y+' Q'+(x+u)/2+' '+((y+v)/2+sag*2)+' '+u+' '+v,ink(h,'#271717'),w);
 }
 // Cutaways of blocks with setbacks, zinc roofs, cisterns, rooftop aerials and fire escapes.
 function block(x,b,w,H,h,col,lit,detail){
   const y=b-H,d=w*range(.13,.36),a=w-d, roof=y-d*.31;
   const shade=ink(h-11,col), light=ink(h+4,lit),face=ink(h,col),edge=ink(h+9,'#ffcd81');
   box(x,y,w,H,face);
   poly([x+a,y,x+w,roof,x+w,b,x+a,b],shade);
   poly([x,y,x+d,roof,x+w,roof,x+a,y],light);
   if(detail){
     box(x,y,a,H,die?grad(x,y,x+a,y,h+1,h+5,h):lit);
     box(x-3,y-2,a+6,5,shade);line(x-3,y-3,x+a+3,y-3,2,edge);
     const n=Math.max(2,Math.floor(a/10)),dx=a/n,dy=range(11,20);
     for(let i=0;i<n;i++){
       const l=x+(i+.18)*dx;
       box(l-2,y+4,1,H-4,edge);
       for(let j=y+9;j<b-6;j+=dy){
         const ww=dx*.53,hh=dy*.57;
         box(l,j,ww,hh,rnd()>.09?shade:edge);
         line(l,j+hh,l+ww,j+hh,1.5,edge);
         if(dx>10)box(l+.43*ww,j,1.3,hh,light);
       }
     }
     for(let j=y+8;j<b;j+=dy){
       line(x+a,j,x+w,j-d*.31,1,light);
       if(rnd()>.82)box(x-2,j-1,a+4,2,shade);
     }
     if(w>46&&rnd()>.5) {
       const t=x+a*.45;
       for(let j=y+dy*2;j<b-3*dy;j+=2*dy) {
         box(t,j,24,3,shade);line(t,j,t+22,j+dy*2,2,shade);
         for(let k=0;k<=24;k+=4)box(t+k,j-7,1,7,shade);
         line(t,j-7,t+24,j-7,1,shade);
       }
     }
   } else {
     for(let j=y+4;j<b;j+=8)for(let i=x+3;i<x+a-3;i+=6)if(rnd()>.46)box(i,j,2.7,4,light);
   }
   const m=x+a*.47;
   if(w>38&&rnd()>.52){
     let r=w*.16, k=y-r*1.3;
     line(m-r*.6,k,m-r,y+1,2,shade);line(m+r*.6,k,m+r,y+1,2,shade);
     line(m-r,k,m+r,y,1.3,shade);line(m+r,k,m-r,y,1.3,shade);
     box(m-r,k-r*1.8,2*r,r*1.8,die?grad(m-r,k,m+r,k,h-6,h+7,h-7):col);
     for(let j=0;j<4;j++)box(m-r,k-j*.52*r,r*2,1.3,light);
     poly([m-r-3,k-1.8*r,m,k-r*2.56,m+r+3,k-1.8*r],shade);
   } else if(rnd()>.34){
     const at=roof-range(12,75);
     line(m,y,m,at,1.75,face);
     for(let j=0;j<3;j++)line(m-8,at+j*6,m+7,at+j*6,1.25,face);
     box(x+3,roof-7,a*.44,10,shade);
   }
 }
 function district(base,scale,layer,h,col,lit){
   let x=-370;
   while(x<1410) {
     let w=range(28,104)*scale, H=range(76,276)*scale;
     if(rnd()>.79) H*=1.45;
     if(H>238*scale) {
       const top=H*.26;
       block(x+w*.18,base-H+top,w*.62,top+20,h-4,col,lit,layer);
       block(x+w*.32,base-H,w*.36,top*.56,h-7,col,lit,layer);
     }
     block(x,base,w,H,h,col,lit,layer);x+=w*range(.77,1.12);
   }
 }
 function arch(cx,base,r,h){
   c.save();c.translate(cx,base);c.scale(r/400,r/400);
   const d=ink(h-28,'#170f11'),m=ink(h,'#462322'), l=ink(h+12,'#b44727'),e=ink(h+25,'#ffbb65');
   // Receding intrados visible on the left.
   path('M-423 380V0 A423 423 0 0 1 423 0 L440 360H369V0 A351 351 0 0 0 -333 0V380Z',ink(h-48,'#281618'));
   for(let i=0;i<37;i++){
     let t=pi*(1+i/37);
     line(408*Math.cos(t),408*Math.sin(t),18+350*Math.cos(t),351*Math.sin(t),3.7,ink(h-57,'#0e1012'));
   }
   for(let i=0;i<10;i++)line(-390,42*i,-333,42*i-11,3,d);
   path('M-550 370V-534H550V370H400V0A400 400 0 0 0 -400 0V370Z',d);
   for(let j=-526;j<375;j+=36)for(let x=-550-(j%72===-22?46:0);x<550;x+=94){
     const dist=Math.hypot(Math.max(0,Math.abs(x+46)-46),Math.min(0,j+36));
     if(dist<431)continue;
     box(x,j,91,33,ink(h-17+rnd()*10,rnd()>.4?'#311c19':'#49221b'));
     box(x,j,90,2,m);
   }
   // Individually cut voussoirs, recessed wedges and rolled lips.
   for(let i=0;i<37;i++){
     c.save();c.rotate((i-18)*pi/37);
     let y=i===18?-527:-487-rnd()*6;
     poly([-20,y,20,y,16,-398,-16,-398],die?grad(-20,0,20,0,h-9,h+6,h-3):m);
     poly([-17,y+5,17,y+5,13,-404,-13,-404],die?grad(0,y,0,-402,h+3,h+13,h+6):l);
     poly([-13,y+10,14,y+10,10,-416,-10,-416],m);
     line(-18,y,-14,-405,2,e);rivet(0,-448,4,h+10);c.restore();
   }
   function band(R,width,f){c.beginPath();c.arc(0,0,R,pi,tau);c.strokeStyle=f;c.lineWidth=width;c.stroke()}
   band(400,16,d);band(402,8,l);band(406,3,e);band(492,7,m); band(497,3,l);
   for(let side of [-1,1]){
     c.save();c.scale(side,1);
     box(398,0,128,410,m);
     for(let x=408;x<=510;x+=13)box(x,0,9,390,die?grad(x,0,x+10,0,h-10,h+6,h-6):d);
     for(let y of [-25,-12,4,302,328,343]){box(385,y,151,13,d);box(382,y,156,7,l);box(382,y,155,2,e)}
     c.restore();
   }
   c.restore();
 }
 function deck(y,h){
   const d=ink(h-17,'#191216'),e=ink(h+17,'#ec9b57'),m=ink(h,'#662622');
   for(let j=0;j<5;j++){box(-430,y+j*11,1970,11,j%2?m:d);box(-430,y+j*11,1970,2,e)}
   for(let x=-420;x<1480;x+=12){
     box(x,y-38,x%60?2:6,38,d);line(x,y-37,x,y-1,1,m);
     if(!(x%60)){rivet(x+3,y-41,5,h);rivet(x+3,y+26,3,h)}
   }
   for(let k of [9,31,38])box(-430,y-k,1980,3,d);
 }
 function chime(x,y,s){
   c.save();c.translate(x,y);c.scale(s,s);
   const metal=(a,b)=>die?grad(a,0,b,0,111,167,190,195,187,163,112):grad(a,0,b,0,'#1b1014','#db792c','#8f341f','#1a1114','#f8ba67');
   const dark=ink(103,'#160f12'),edge=ink(204,'#ffcc79');
   box(-10,-395,20,182,metal(-10,10));
   for(let i=-1;i<=1;i++)box(i*35-9,-289,18,71,metal(i*35-9,i*35+9));
   for(let k of [-311,-286,-253]){box(-55,k,110,19,metal(-55,55));rivet(0,k+8,7,180)}
   box(-18,111,36,123,metal(-18,18));
   oval(0,216,44,46,dark);oval(0,215,40,43,metal(-40,40));
   path('M-244 158C-127 55 -192 -200 -93 -218 Q0 -258 93 -218 C192 -200 127 55 244 158Z',metal(-208,208));
   for(let j=0;j<27;j++){
     let a=(j-13)/14;
     path('M'+(a*142)+' -149 Q'+(a*147)+' -80 '+(a*161)+' 18',ink(183-56*a*a,'#4d261e'),3);
   }
   for(let [k,w] of [[-220,98],[-209,117],[-171,135],[-159,141],[25,164],[42,168],[84,187],[96,193],[130,218],[152,242],[168,253]]){
     let p='M'+(-w)+' '+k+' Q0 '+(k+37)+' '+w+' '+k;
     path(p,dark,13);path(p,metal(-w,w),9);path(p,edge,2);
   }
   for(let i=-18;i<=18;i++)rivet(i*9.6,80-i*i*.047,3.6,182-i*i*.16);
   oval(0,185,254,27,metal(-260,260));oval(0,189,234,15,dark);
   c.restore();
 }
 function waves(str,count,gap,h){
   const p=new Path2D(str);
   for(let i=count-1;i>=0;i--){
     c.save();c.translate(-i*2,i*gap);
     for(let [w,v] of [[gap+2,h-48],[gap*.84,h-20],[gap*.61,h-7],[gap*.34,h],[gap*.12,h+3]]){
       c.lineWidth=w;c.strokeStyle=gray(v-i*1.5);c.stroke(p);
     }
     c.restore();
   }
 }
 function relief(){
   begin(1620,2460,761);die=true;c.translate(270,270);
   box(-270,-270,1620,2460,gray(39));
   waves('M-300 48 C110 -118 328 260 757 44 S1140 -85 1450 53',8,10,55);
   district(562,1.56,false,54,'','');
   district(586,1.07,true,79,'','');
   for(let j=0;j<4;j++)cable(-150,45+j*16,1320,142+j*14,322+j*5,3,91);
   box(-300,611,1700,1130,gray(29));
   district(1410,1.32,true,57,'','');district(1460,.69,true,74,'','');
   for(let j=0;j<900;j++){let x=range(-300,1350),y=range(1430,1930);box(x,y,range(3,167),range(1,6),gray(range(32,84)))}
   arch(540,1100,400,124);
   deck(535,134);
   chime(535,1050,1.03);
   waves('M-370 568 C176 550 -118 1268 353 1392 C822 1514 994 1250 1488 1225',9,11,154);
   waves('M-320 1590 C134 1125 469 1762 1024 1402 S1153 890 1510 859',6,26,189);
   waves('M-365 1814 C225 1097 736 2149 1431 1383',23,14,202);
   waves('M-329 1281 Q107 1378 241 1849 T1458 1836',6,28,218);
   return c.canvas;
 }
 function print(){
   begin(1620,2460,429);die=false;c.translate(270,270);
   box(-270,-270,1620,2460,grad(-75,-100,605,1170,'#b03a1c','#ed8334','#ffcf7e','#ffe5aa','#ffe5a5','#c9602f'));
   // Uneven second pass of vermilion ink.
   c.save(); c.rotate(-.31);
   for(let j=0;j<2100;j++){
     let x=range(-800,1000),y=range(-270,318);
     box(x,y,range(12,560),range(.3,3.2),'rgba(121,12,9,'+rnd()*.105+')');
   }
   for(let j=0;j<85;j++)box(-530,range(287,315),range(125,1060),range(.3,2),'#f9b564');
   c.restore();
   for(let j=0;j<3200;j++){
     const y=range(438,983),x=range(-330,1260);
     box(x,y,range(5,68),rnd()*3,rnd()>.5?'#fff0be19':'#b4300f0d');
   }
   c.save();c.translate(0,42);c.rotate(-.058);
   district(898,1.45,false,0,'#dc8956','#f9bc74');
   district(895,1.17,true,0,'#ae482d','#e6884e');
   district(933,.9,true,0,'#532424','#ba482a');
   box(-330,952,1860,1400,grad(0,950,0,1590,'#ef9f59','#fee099','#973327','#1f1619'));
   for(let j=0;j<2490;j++){
     const y=range(942,1432);
     box(range(-350,1430),y,range(5,128),range(1,5),['#b84327','#7a3223','#f5c980','#ffdf9b','#371b1b'][j%5]);
   }
   district(1015,.62,true,0,'#2a191b','#863322');
   for(let j=-2;j<=3;j++){
     arch(346+j*416,1064,180,0);
     if(j%2===0)chime(346+j*416,1038,.43);
   }
   deck(809,0);
   for(let j=0;j<3;j++){
     cable(-90,150+27*j,870,544+j*15,198,3-j*.7);
     cable(870,544+j*15,1422,250+j*15,114,2);
   }
   cable(-120,216,900,580,280,1.7);
   cable(-120,221,900,580,284,1.4);
   // Near embankment, chipped stone and wires.
   for(let j=0;j<2;j++){
     c.save();c.translate(j?1200:-71,1070);if(j)c.scale(-1,1);
     for(let i=0;i<180;i++){
       const x=range(-180,360),y=range(20,240)+x*.56;
       poly([x,y,x+range(6,105),y-14,x+52,y+75,x-9,y+41],i%3?'#21171b':'#8b2d20');
       line(x,y,x+34,y-8,2,'#cf5835');
     }
     for(let i=0;i<6;i++)cable(-110,-87+i*8,387,289+i*4,90,3);
     c.restore();
   }
   c.restore();
   for(let j=0;j<334;j++){
     let a=rnd()*tau,k=Math.pow(rnd(),1.8),x=400+Math.cos(a)*k*735,y=1275-Math.abs(Math.sin(a)*k*560);
     let r=range(1,9)*(1.43-k);
     poly([x,y,x+r*1.3,y-r,x-r,y+r*range(1,3)],rnd()>.36?'#21151a':'#ce4620');
   }
   // Torn ink flecks and stray fibres, fixed to the plate.
   for(let i=0;i<13020;i++){
     let x=range(-270,1350),y=range(-270,2190);
     line(x,y,x+range(-3,1),y+rnd()**8*16+.5,range(.4,2),i%2?'#411d1d42':'#ffe9bf75');
   }
   return c.canvas;
 }
 function arm(){
   begin(1350,1720,874);die=false;
   c.translate(475,1360);c.rotate(-.53);
   const black='#110e12',cream='#fff4c9';
   const chrome=['#110f14','#311b17','#f1ae66','#ffedba','#b18465','#6a3923','#20171a','#151316','#251c1e','#0b0e11','#c8bd9d','#fff6ce','#926453','#181116'];
   function collar(x,y,w,r,ribs=0){
     box(x,y-r,w,2*r,grad(0,y-r,0,y+r,...chrome));
     for(let i=0;i<ribs;i++){
       let k=x+i*w/ribs;
       box(k,y-r,w/ribs*.52,2*r,'#0a0709bb');
       box(k+1,y-r*.53,1,r*.6,cream);
     }
     oval(x,y,r*.13,r,black);oval(x+1,y,r*.11,r*.91,'#654234');
     oval(x+2,y,r*.09,r*.78,black);line(x,y-r,x+w,y-r,2,cream);
   }
   function screw(x,y,r){
     oval(x,y,r+4,r+4,black);oval(x,y,r,r,grad(x-r,y-r,x+r,y+r,...chrome));
     oval(x,y,r*.74,r*.74,'#3a2725');line(x-r*.56,y+r*.18,x+r*.56,y-r*.18,4,black);
     line(x-r*.56,y+r*.18+2,x+r*.56,y-r*.18+2,1,cream);
   }
   // Swept metal tube, rendered as nested offset paths.
   c.save();c.translate(300,-95);
   for(let i=0;i<=110;i++){
     let q=i/110,t=(q-.5)*104;
     const g=grad(217,0,364,-83,...[chrome[Math.floor(q*13)],chrome[Math.floor(q*13)],chrome[Math.min(13,Math.floor(q*13)+1)]]);
     c.beginPath();c.moveTo(0,t);c.lineTo(150,t);
     const R=318+t;
     c.arc(150,-318,R,pi*.5,pi*.5-.797,true);
     c.lineTo(150+R*Math.sin(.797)+1220*Math.cos(.797),-318+R*Math.cos(.797)-1220*Math.sin(.797));
     c.lineWidth=1.95;c.strokeStyle=g;c.stroke();
   }
   c.translate(150+318*Math.sin(.797),-318+318*Math.cos(.797));c.rotate(-.797);
   collar(570,0,142,72,49);collar(544,0,36,73);collar(520,0,28,67);
   collar(729,0,260,98);collar(721,0,17,102,4);
   screw(842,14,16);
   c.restore();
   collar(322,-95,100,64);collar(394,-95,12,65);collar(284,-95,74,76,28);collar(267,-95,20,73);
   collar(220,-95,47,55);
   // Diamond, cantilever, enamel cartridge, vents and lift.
   line(0,0,0,-14,4,cream);
   line(0,-12,113,-29,10,black);line(0,-15,113,-34,3,cream);
   poly([36,-99,193,-94,150,-28,65,-18,40,-38],black);
   poly([40,-68,171,-71,147,-33,59,-27],grad(39,-70,149,-30,'#e22b12','#732018','#e03e13'));
   box(85,-51,21,20,black);box(118,-53,7,18,'#ffa445');
   poly([-48,-152,175,-167,260,-132,260,-71,190,-52,-43,-67],black);
   poly([-48,-152,181,-169,260,-132,221,-113,-29,-106],grad(0,-167,0,-110,...chrome));
   poly([-39,-109,223,-115,189,-64,-39,-73],grad(0,-109,0,-61,'#493431','#140f12','#261b19','#785a48'));
   line(-43,-110,225,-115,3,cream);line(-44,-151,171,-167,3,cream);
   for(let j=0;j<5;j++){
     let k=18+j*28;poly([k,-103,k+15,-103,k+3,-79,k-12,-79],black);
     line(k+3,-79,k-12,-79,2,'#976c45');
   }
   screw(-19,-91,10);screw(173,-90,12);
   path('M 86 -125 Q39 -178 73 -225 L123 -322 Q128 -331 147 -318 L101 -206 Q86 -171 121 -149Z',black);
   path('M 90 -139 Q46 -166 83 -233 L128 -319',cream,5);
   path('M 116 -158 Q80 -182 107 -234 L143 -317','#ae8b66',5);
   c.globalCompositeOperation='source-atop';
   for(let i=0;i<9000;i++){
     const x=range(-70,1430),y=range(-260,40)-Math.max(0,x-500)*.94;
     line(x,y,x+rnd()**6*54+1,y+range(-2,2),range(.5,2.3),i%2?'#e0b5805c':'#0e0709a1');
   }
   return c.canvas;
 }
 function wear(){
   begin(1024,1024,289);
   const im=c.createImageData(1024,1024);
   for(let i=0;i<im.data.length;i+=4) {
     im.data[i]=rnd()*255;im.data[i+1]=rnd()*255;im.data[i+2]=128;im.data[i+3]=255;
   }
   c.putImageData(im,0,0);
   for(let j=0;j<530;j++){
     let x=rnd()*1024,y=rnd()*1024,t=rnd()*tau;
     for(let i=0;i<range(4,23);i++){
       let l=range(7,174)*rnd(),a=t+range(-.084,.084);
       const u=x+range(-30,30),v=y+range(-30,30);
       line(u,v,u+l*Math.cos(a),v+l*Math.sin(a),range(.38,1.35),rnd()>.34?'#7788006a':'#8899ffc0');
     }
   }
   for(let i=0;i<15560;i++){
     let x=rnd()*1024,y=rnd()*1024,r=.48+2.35*rnd()**9;
     oval(x,y,r,r*.76,i%2?'#8080008a':'#8080fd65');
   }
   return c.canvas;
 }
 return {print,arm,wear,relief};
})();
