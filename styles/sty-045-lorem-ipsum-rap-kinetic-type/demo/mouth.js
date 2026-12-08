'use strict';

const Mouth = (() => {
  const {C,surface,path,stroke,oval,rect,gradient,dots,grain,typeAt,piece,tag,spark,wall,random} = Print;
  const PI=Math.PI;
  const angle=-.61, cx=361, cy=648;
  // A single cropped face, seen obliquely. The cheek and chin are separate
  // print passes with a wall of writing showing through their warm ink.
  const face=surface(800,1400,g=>{
    g.translate(40,60);
    g.drawImage(wall,-100,-140,930,1488);
    g.translate(cx,cy);g.rotate(angle);
    const cut=new Path2D('M-850 -1050 L327 -1040 Q438 -823 334 -635 Q285 -530 339 -406 Q394 -281 422 -145 Q474 10 406 150 Q373 278 281 388 Q212 475 37 503 Q-171 541 -343 699 L-889 647Z');
    path(g,cut,C.orange,C.ink,6);
    g.save();g.clip(cut);
    rect(g,-900,-1100,1500,1850,gradient(g,-407,-461,333,351,[[0,'#f9992f'],[.38,'#e26934'],[.7,'#be4860'],[1,'#472d59']]));
    path(g,'M-648 -1004 L330 -906 Q197 -633 -5 -579 Q-205 -518 -265 -303 Q-290 -149 -480 -91 L-736 -38Z',C.yellow);
    path(g,'M-592 -297 Q-371 -304 -301 -498 Q-242 -665 -45 -669 Q-245 -553 -234 -418 Q-237 -282 -410 -207Z','#fc813b');
    path(g,'M-554 -735 Q-375 -580 -476 -437 Q-548 -323 -473 -215 Q-439 -153 -471 -25 Q-488 61 -402 147 L-548 331 -748 297Z','#c8454e');
    g.save();g.globalCompositeOperation='multiply'; g.globalAlpha=.55;
    g.drawImage(wall,-668,-917,1240,1774);g.restore();
    const panels=[
      'M-590 -519 Q-420 -489 -349 -387 Q-303 -307 -381 -233 L-588 -176Z',
      'M39 -829 L247 -1032 369 -605 272 -414 168 -467Z',
      'M-614 208 Q-497 183 -359 264 Q-196 352 -134 295 L-113 419 -281 498 -454 478Z',
      'M192 252 Q314 159 445 108 L423 303 283 424 148 442Z'
    ];
    for(const d of panels){
      g.save();g.clip(new Path2D(d));g.globalAlpha=.84;
      g.drawImage(wall,-715,-848,1340,1810);g.restore();
    }
    // Nose: the cast shadow, turned nostril, bridge reflection, and philtrum.
    path(g,'M-156 -724 Q-87 -620 -118 -502 Q-145 -438 -228 -394 Q-286 -357 -265 -300 Q-245 -255 -177 -257 Q-126 -256 -83 -279 Q-28 -305 9 -268 Q-6 -320 -42 -339 Q-73 -359 -50 -398 Q12 -504 -17 -629Z','#cb553e');
    path(g,'M-240 -309 Q-202 -354 -152 -323 Q-135 -308 -97 -318 Q-57 -328 -47 -308 Q-41 -294 -62 -282 Q-105 -266 -148 -270 Q-201 -293 -240 -270Z','#752d4b');
    path(g,'M-226 -300 Q-189 -331 -162 -306 Q-152 -290 -127 -292 Q-108 -291 -90 -303 Q-119 -270 -154 -277 Q-193 -296 -226 -283Z',C.ink);
    path(g,'M-227 -346 Q-206 -379 -167 -388 L-184 -372 Q-203 -367 -227 -342Z','#ffd175');
    stroke(g,'M-136 -467 Q-119 -493 -117 -526 M-243 -333 Q-255 -309 -245 -297','#ffd476',4);
    path(g,'M-89 -269 Q-67 -232 -84 -180 L-40 -177 Q-26 -224 -46 -259Z','rgba(97,39,61,.6)');
    dots(g,-411,-618,324,461,6.6,'#8e3546',(u,v)=>1.13*Math.sin(PI*u)*Math.sin(PI*v),.18);
    dots(g,-232,-391,216,87,5.7,'#5f2942',(u,v)=>1.05*Math.sin(PI*u)*v,.12);
    dots(g,-516,151,836,237,7,'#30233e',(u,v)=>1.18*Math.sin(PI*u)*Math.sin(PI*v),.05);
    path(g,'M-444 103 Q-230 333 -19 333 Q192 334 347 193 Q256 353 72 385 Q-151 414 -354 292Z','rgba(77,36,74,.67)');
    path(g,'M-407 327 Q-259 417 -97 415 Q-228 464 -330 409Z','#ec7453');
    stroke(g,'M-200 423 Q-75 452 51 420','#ffb65f',4);
    tag(g,-451,-553,1.12,-.32,'#fdf0c3',0);
    tag(g,171,-455,.65,.21,'#f4ba65',1);
    g.restore();
    // Ragged screen edge underneath the jaw.
    stroke(g,'M-346 697 Q-166 536 39 505 Q210 478 281 390','rgba(31,16,49,.8)',9);
    g.setTransform(1,0,0,1,0,0);grain(g,0,0,800,1400,.85);
  });

  function makeLip(lower) {
    return surface(1024,256,g=>{
      const r=random(lower?78145:61937);
      const base=lower?
        [[0,'#4b1a39'],[.09,'#bf3649'],[.29,'#ff8848'],[.53,'#f86742'],[.76,'#e64454'],[1,'#462345']]:
        [[0,'#692245'],[.08,'#e5585d'],[.27,'#f98152'],[.48,'#9e3553'],[.72,'#51223f'],[.94,'#25172e'],[1,'#150f20']];
      rect(g,0,0,1024,256,gradient(g,0,0,12,256,base));
      g.save(); g.globalAlpha=lower?.30:.37;g.globalCompositeOperation='multiply';
      g.drawImage(wall,21,lower?550:165,902,365,0,0,1024,256);g.restore();
      if(lower) {
        path(g,'M-17 -14 L159 -10 202 56 158 111 191 201 113 270 -4 259Z','#a64164');
        path(g,'M143 -12 Q244 26 316 -6 L360 83 340 199 281 229 206 170Z','#ff9c39');
        path(g,'M361 6 L467 0 510 103 452 193 402 156Z','#f6a92c');
        path(g,'M761 -4 L852 -14 923 77 876 189 778 240 757 167 793 88Z','#e84251');
        path(g,'M921 220 L945 133 1042 58 1036 240Z',C.teal);
        piece(g,'KE',-49,130,1.4,.96,-.2,[C.teal,C.ice,C.plum]);
        piece(g,'RA',789,195,1.37,1.0,-.21,[C.pink,C.yellow,C.wine]);
        tag(g,16,61,.91,-.2,'#ffe6bb',1);
        tag(g,562,217,.93,-.16,'#8f3053',0);
        typeAt(g,'ZOVRA',121,49,768,152,'#a83442');
        typeAt(g,'ZOVRA',117,43,768,150,'#fff0c8');
        oval(g,322,32,8,6,C.cream);oval(g,343,32,8,6,C.cream);
        tag(g,882,73,.68,-.3,C.cream,2);
      } else {
        piece(g,'VEK',-45,35,1.82,1.09,.03,['#a52d51','#feb656','#613047']);
        path(g,'M287 -13 L435 -4 518 126 498 165 388 102Z','#ed784e');
        piece(g,'ZA',290,19,1.39,1.02,-.02,['#d64b59','#ff9b4b','#68304f']);
        piece(g,'RAV',686,18,1.47,1.31,-.13,['#b94673','#f27379','#4a2957']);
        tag(g,468,74,.98,-.14,'#f8cc8c',0);
        tag(g,343,182,.87,-.23,'#ae4560',1);
        piece(g,'KE',730,133,1.5,.92,-.15,['#353060','#59578f','#211b36']);
        typeAt(g,'KE',128,155,101,37,'#39717a');
      }
      const shade=lower?
        [[0,'rgba(44,14,43,.39)'],[.15,'rgba(70,23,55,0)'],[.62,'rgba(70,23,55,0)'],[.86,'rgba(53,19,48,.33)'],[1,'rgba(20,14,36,.92)']]:
        [[0,'rgba(67,23,41,.23)'],[.32,'rgba(57,20,47,0)'],[.63,'rgba(33,16,47,.28)'],[1,'rgba(17,13,31,.85)']];
      rect(g,0,0,1024,256,gradient(g,0,0,0,256,shade));
      rect(g,0,0,1024,256,gradient(g,0,0,1024,0,[[0,'rgba(17,14,31,.87)'],[.16,'rgba(25,17,45,.23)'],[.40,'rgba(25,17,45,0)'],[.77,'rgba(25,17,45,0)'],[1,'rgba(23,16,37,.68)']]));
      // Fine paired cuts ride on top of the printed letters. The fold
      // direction fans out across the volume rather than staying vertical.
      for(let i=0;i<88;i++){
        const x=i*12+r()*8, lean=(.51-x/1024)*55+(r()-.5)*19;
        const top=r()>.5, y=top?-4:260, len=(top?1:-1)*(16+r()**2*(top?115:91));
        const d=`M${x} ${y} q${lean*.47+5} ${len*.46} ${lean} ${len} q${-lean*.35-4} ${-len*.57} ${-lean-3.5} ${-len}Z`;
        path(g,d,top?'rgba(64,23,47,.70)':'rgba(30,17,40,.86)');
        if(i%4===0) stroke(g,`M${x+4} ${y} q${lean*.6} ${len*.54} ${lean*.79} ${len*.72}`,'rgba(255,199,138,.55)',1.5);
      }
      const dither=(u,v)=>Math.max(0,(v-.55)*2.3+Math.pow(Math.abs(u-.54)*1.7,3)*.56);
      dots(g,-11,0,1052,259,4.9,'rgba(33,18,46,.83)',dither,.006);
      dots(g,0,-1,1024,54,3.3,'rgba(47,22,46,.63)',(u,v)=>(1-v)*(.3+Math.sin(u*18)**2*.58),0);
      const gleams=lower?[[.32,22,44],[.36,28,17],[.59,19,55],[.65,26,12],[.83,49,21]]:[[.18,39,69],[.25,41,15],[.47,14,36],[.68,27,62],[.75,33,19]];
      for(const [u,y,w] of gleams){
        const x=u*1024;
        path(g,`M${x} ${y} q${w*.46} -10 ${w} -4 q${-w*.27} 8 ${-w*.85} 10Z`,'#fff2cf');
      }
      for(let i=0;i<19;i++) oval(g,90+r()*855,6+r()*42,1+r()*2.5,1+r()*1.4,'rgba(255,240,211,.86)');
      grain(g,0,0,1024,256,.98);
    });
  }
  const upperInk=makeLip(false), lowerInk=makeLip(true);
  function profile(u,open,purse) {
    const s=Math.max(0,Math.sin(PI*u)), broad=s**.70;
    const x=(u-.5)*(896-41*purse);
    const seam=17*Math.sin(2*PI*u-.35)-13*s-17*(u-.5);
    const bow=37*Math.exp(-((u-.31)**2)/.012)+48*Math.exp(-((u-.66)**2)/.014)-20*Math.exp(-((u-.495)**2)/.0034);
    const top=seam-(138+bow+open*26)*broad;
    const gum=seam-(16+open*60)*s**.87;
    const lip=seam+(13+open*106)*s**.84+10*s*Math.sin(2*PI*u+.78);
    const bottom=lip+(144+14*purse)*s**.66;
    return {x,top,gum,lip,bottom};
  }
  function stripPath(rows,a,b) {
    const p=new Path2D();
    rows.forEach((k,i)=>i?p.lineTo(k.x,k[a]):p.moveTo(k.x,k[a]));
    for(let i=rows.length-1;i>=0;i--)p.lineTo(rows[i].x,rows[i][b]);
    p.closePath(); return p;
  }
  function rim(g,rows,key,from,to,color,weight,offset=0){
    const p=new Path2D();
    for(let j=from;j<=to;j++){
      const row=rows[j];
      if(j===from)p.moveTo(row.x,row[key]+offset);else p.lineTo(row.x,row[key]+offset);
    }
    stroke(g,p,color,weight);
  }
  function transfer(g,ink,rows,a,b) {
    const mask=stripPath(rows,a,b);
    path(g,mask,C.ink,C.ink,8);
    g.save();g.clip(mask);
    // Sheared strips keep the surface writing attached to moving contours.
    const n=rows.length-1, sw=ink.width/n;
    for(let i=0;i<n;i++){
      const p=rows[i],q=rows[i+1],dx=q.x-p.x;
      const h=(q[b]+p[b]-q[a]-p[a])*.5;
      if(h<=0)continue;
      g.save();g.translate(p.x,p[a]);g.transform(1,(q[a]-p[a])/dx,0,1,0,0);
      g.drawImage(ink,i*sw,0,sw,ink.height,0,-.55,dx+.72,h+1.5);
      g.restore();
    }
    g.restore();
  }
  function teeth(g,rows,open,purse) {
    g.save();g.clip(stripPath(rows,'gum','lip'));
    const stops=[.052,.111,.198,.292,.385,.505,.635,.741,.834,.902,.959];
    const lens=[40,52,66,76,90,91,80,67,53,39];
    for(let i=0;i<lens.length;i++){
      const a=profile(stops[i],open,purse), b=profile(stops[i+1],open,purse);
      const x=a.x+1,y=a.gum-16, w=b.x-x-1.3,h=lens[i]*(.84+open*.14)+13;
      g.save();g.translate(x,y);g.transform(1,(b.gum-a.gum)/w,.018*(i-4.8),1,0,0);g.scale(w/100,h/100);
      const d='M-2 -4 L99 -3 Q105 24 99 62 L96 88 Q91 99 79 100 L18 97 Q6 96 4 84 Q-3 48 -2 -4Z';
      const ceramic=gradient(g,14,8,53,96,[[0,'#9d7869'],[.24,'#d3b7a0'],[.45,'#f3dfbf'],[.72,i<2||i>7?'#f7e3c8':'#fff6df'],[1,'#f8e6ce']]);
      path(g,d,ceramic,'#322032',2.4);
      path(g,'M3 9 Q15 27 12 49 Q13 73 23 85 L18 91 Q7 81 8 55Z','#ccb4a2');
      path(g,'M89 25 Q97 65 86 86 L74 95 90 92 Q99 81 98 56Z','#cfb9a5');
      path(g,'M25 28 L48 25 36 32 26 56Z','rgba(255,250,229,.74)');
      if(i===4||i===5)stroke(g,'M12 4 Q25 31 21 51','#997e76',1.5);
      g.restore();
    }
    g.restore();
  }
  function draw(g,t,beat) {
    const phrase=t-3.6;
    const gape=Math.max(.11,Math.min(1,.29+.52*beat+.19*Math.sin(phrase*7.86-.35)+.07*Math.sin(phrase*3.4)));
    const purse=.47+.45*Math.sin(phrase*6.3+.5);
    const zoom=1.008+.023*Math.sin(phrase*1.55)+.033*beat;
    g.save();g.translate(cx,cy);g.scale(zoom,zoom);g.rotate(.013*Math.sin(phrase*2.1));
    g.drawImage(face,-cx-40,-cy-60);
    g.rotate(angle+.018*Math.sin(phrase*3.1));
    g.translate(2.4*Math.sin(phrase*4),4*beat);
    const rows=Array.from({length:145},(_,i)=>profile(i/144,gape,purse));
    const whole=stripPath(rows,'top','bottom'), inner=stripPath(rows,'gum','lip');
    g.save();g.translate(-5,18);path(g,whole,'#3c203e','#3c203e',11);g.restore();
    path(g,whole,'#170e20','#221222',8);
    path(g,inner,gradient(g,-50,-61,55,120,[[0,'#110c19'],[.5,'#1c1025'],[1,'#39192f']]));
    g.save();g.clip(inner);
    path(g,'M-362 130 Q-255 30 -131 55 Q-32 78 29 110 Q143 44 318 86 L363 165 -362 165Z','#602a46');
    path(g,'M-242 100 Q-149 53 -60 95 Q-168 80 -217 112Z','#83415a');
    g.restore();teeth(g,rows,gape,purse);
    transfer(g,upperInk,rows,'top','gum');
    transfer(g,lowerInk,rows,'lip','bottom');
    g.lineCap='round';
    rim(g,rows,'top',11,41,'#ffae78',3,-.6);
    rim(g,rows,'top',47,61,'#ffe2b0',4.5,.8);
    rim(g,rows,'top',87,112,'#ff926e',3,-.3);
    rim(g,rows,'gum',24,119,'#291329',5.4);
    rim(g,rows,'lip',61,98,'#f4ac86',2,1.3);
    rim(g,rows,'bottom',76,108,'#582642',4,-.1);
    g.restore();
  }
  return {draw};
})();
