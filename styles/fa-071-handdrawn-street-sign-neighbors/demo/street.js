// The two plates are painted once. All dimensions in both scripts are in stage units.
const Studio = (() => {
  'use strict';
  const W=720, H=1280, D=1.5, PI=Math.PI, {sin,cos,sqrt,abs}=Math;
  const ink='#422d38', milk='#fff5e6', rose='#fbd8e3', yolk='#edb84f', mist='#b6c2d9';
  let c, state=71;
  function use(ctx){c=ctx; c.lineCap='round'; c.lineJoin='round'; return c}
  function rnd(a=0,b=1){
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return a+(b-a)*(state/4294967296);
  }
  const pick=a=>a[Math.floor(rnd(0,a.length))];
  function sheet(w=W,h=H,d=D) {
    const el=document.createElement('canvas');
    el.width=Math.ceil(w*d); el.height=Math.ceil(h*d);
    const ctx=el.getContext('2d');
    ctx.scale(d,d); use(ctx);
    return el;
  }
  function group(x,y,rot=0,sx=1,sy=sx){
    c.save(); c.translate(x,y); if(rot)c.rotate(rot); c.scale(sx,sy);
  }
  function end(){c.restore()}
  function fillStroke(p,f,s,w){
    if(f){c.fillStyle=f; c.fill(p)}
    if(s){c.lineWidth=w; c.strokeStyle=s; c.stroke(p)}
  }
  function path(d,f,s,w=1){fillStroke(typeof d==='string'?new Path2D(d):d,f,s,w)}
  function poly(a,f,s,w=1,closed=true){
    const p=new Path2D(); p.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);
    if(closed)p.closePath();
    fillStroke(p,f,s,w); return p;
  }
  function line(a,s,w=1){poly(a,null,s,w,false)}
  function rect(x,y,w,h,f){c.fillStyle=f; c.fillRect(x,y,w,h)}
  function box(x,y,w,h,r,f,s,l=1){
    const p=new Path2D(); p.roundRect(x,y,w,h,r); fillStroke(p,f,s,l);
  }
  function oval(x,y,rx,ry,f,s,l=1,r=0){
    const p=new Path2D(); p.ellipse(x,y,rx,ry,r,0,PI*2); fillStroke(p,f,s,l);
  }
  function clip(p){c.save(); c.clip(typeof p==='string'?new Path2D(p):p)}
  function stops(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v)); return g}
  const grad=(x,y,u,v,...colors)=>stops(c.createLinearGradient(x,y,u,v),colors);
  function bloom(x,y,r,...colors){
    rect(x-r,y-r,2*r,2*r,stops(c.createRadialGradient(x,y,0,x,y,r),colors));
  }
  function shade(x,y,rx,ry,opacity=.45,angle=0) {
    group(x,y,angle,rx,ry);
    c.globalAlpha*=opacity; bloom(0,0,1,'#261b24','#281923a0','#26152500'); end();
  }
  function star(x,y,r,f,s,w=1){
    group(x,y,0,r);
    path('M0 -1.32 Q.13 -.14 .94 0 Q.12 .11 0 1.32 Q-.16 .14 -.94 0 Q-.1 -.15 0 -1.32Z',f,s,w/r);
    end();
  }
  function stamp(src,x=0,y=0,w=src.width/D,h=src.height/D){c.drawImage(src,x,y,w,h)}
  function soften(el,r){
    const copy=document.createElement('canvas'); copy.width=el.width; copy.height=el.height;
    const t=copy.getContext('2d');
    if('filter' in t){t.filter='blur('+r*D+'px)'; t.drawImage(el,0,0)}
    else{
      const z=1/(r*D+1); t.drawImage(el,0,0,el.width*z,el.height*z);
      const old=c; use(el.getContext('2d')); c.drawImage(copy,0,0,el.width*z,el.height*z,0,0,el.width/D,el.height/D); use(old); return;
    }
    c.save(); c.setTransform(1,0,0,1,0,0); c.drawImage(copy,0,0); c.restore();
  }

  // Seamless, multi-scale roughness maps. The grain direction is local to each plank.
  const N=512, randomField=new Float32Array(N*N);
  for(let i=0;i<N*N;i++)randomField[i]=rnd(-1,1);
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),a=i&511,b=(i+1)&511,k=(j&511)*512,m=((j+1)&511)*512;
    x-=i; y-=j; x*=x*(3-2*x); y*=y*(3-2*y);
    return (randomField[k+a]*(1-x)+randomField[k+b]*x)*(1-y)+(randomField[m+a]*(1-x)+randomField[m+b]*x)*y;
  }
  const maps={};
  function makeMap(name){
    const el=document.createElement('canvas'); el.width=el.height=N;
    const t=el.getContext('2d'), im=t.createImageData(N,N);
    for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i+=4){
      const grain=randomField[i>>2], n1=noise(x/4,y/4), n2=noise(x/16,y/16), n3=noise(x/64,y/64);
      let v;
      if(name==='timber'){
        const u=x+noise(x/32,y/128)*5+sin(y*PI/128+x*.16)*1.2+.18*n1;
        const ring=abs(sin(u*1.4+noise(u/10,y/128)*6));
        v=142+grain*24+noise(u/2,y/64)*29+noise(u*.94,y/17)*35+n2*12+n3*13-54*ring**12;
      }else{
        const pores=grain>.84?(grain-.84)*-360:0;
        v=129+pores+grain*43+n1*16+n2*22+n3*19+noise(x/256,y/256)*13;
      }
      im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=255;
    }
    t.putImageData(im,0,0); maps[name]=c.createPattern(el,'repeat');
  }
  function grain(x,y,w,h,alpha=.45,scale=1,name='stone'){
    if(!maps[name])makeMap(name);
    group(x,y,0,scale); c.globalCompositeOperation='overlay'; c.globalAlpha*=alpha;
    rect(0,0,w/scale,h/scale,maps[name]); end();
  }
  // Thin coloured fringes, a lifted black point and photographic grain on the street only.
  function develop(el){
    const {width:w,height:h}=el,bits=c.getImageData(0,0,w,h), data=bits.data;
    for(let y=0;y<h;y++){
      const y2=(y/h-.47)**2;
      for(let x=0,i=y*w*4;x<w;x++,i+=4){
        const d=(x/w-.5)**2+y2, gain=1.02-d*.32, n=(randomField[(x+y*1371)&262143]+randomField[(x*13+y*579)&262143])*(4.1+3*d);
        const r=data[i],g=data[i+1],b=data[i+2],avg=(r+g+b)/3;
        data[i]=((r*.68+data[i+(x<w-1?4:0)]*.32)*.94+avg*.06)*gain+n+4;
        data[i+1]=(g*.92+avg*.06)*gain+n+2;
        data[i+2]=(b*.87+avg*.09)*gain+n+8;
      }
    }
    c.putImageData(bits,0,0);
  }

  function scratch(x,y,w,h,n,vertical=false){
    for(let i=0;i<n;i++){
      let a=rnd(x,x+w),b=rnd(y,y+h),len=rnd(1,20);
      const col=pick(['#201c2480','#ffd7a352','#fff4d749','#4b282556']);
      line([a,b,a+(vertical?rnd(-1,1):len),b+(vertical?len:rnd(-1,1))],col,rnd(.25,1.2));
    }
  }
  function bolt(x,y,r){
    oval(x-1,y+2,r+1,r+1,'#211a2282');
    oval(x,y,r,r,grad(x-r,y-r,x+r,y+r,'#68605b','#bdb1a1','#5b5050'),'#423333',.9);
    line([x-r*.57,y+r*.32,x+r*.54,y-r*.32],'#302828',r*.33);
    oval(x+r*.31,y-r*.4,r*.3,r*.14,'#ffe9b4');
  }
  function boards(x,y,w,h,num,colors){
    const pw=w/num;
    for(let i=0;i<num;i++){
      const a=x+i*pw;
      rect(a,y,pw+.5,h,grad(a,y,a+pw,y,colors[i%colors.length],colors[(i+1)%colors.length],colors[i%colors.length]));
      const k=rnd(y,y+h),u=a+rnd(.16,.84)*pw;
      for(let l=0;l<8;l++)oval(u,k,2+l*1.4,6+l*3,null,l===0?'#20181ec4':'#39262d31',rnd(.5,2),-.06);
      for(let j=0;j<22;j++){
        const sx=rnd(a,a+pw),sy=rnd(y,y+h-20);
        path('M'+sx+' '+sy+' q'+rnd(-4,3)+' '+rnd(6,55)+' '+rnd(-3,4)+' '+rnd(54,180),null,pick(['#25192139','#ffebc431','#fde4c21c']),rnd(.4,2));
      }
      rect(a,y,2,h,'#35211d94'); rect(a+2,y,1.4,h,'#f4cd9a72');
      scratch(a,y,pw,h,96,true);
    }
    grain(x,y,w,h,.74,.82,'timber');
  }
  function masonry(x,y,w,h,bw,bh,bright=false){
    rect(x,y,w,h,bright?'#ad8360':'#70594e');
    c.save(); c.beginPath(); c.rect(x,y,w,h); c.clip();
    for(let j=0;j<h/bh;j++){
      const t=y+j*bh;
      for(let a=x-(j%2)*bw/2;a<x+w;a+=bw){
        const f=bright?pick(['#bb744c','#c98451','#be7a52','#bd7352','#b57253']):pick(['#745144','#825343','#885d4b','#71514a','#81594d','#986b54']);
        const py=t+rnd(.3,1.8);
        box(a+1,py,bw-2,bh-2,1.6,f);
        line([a+2,py+bh-2,a+2,py,a+bw-2,py],'#281b2566',1.4);
        line([a+2,py+bh-2,a+bw-3,py+bh-2],'#ffdfb07d',1.25);
        for(let l=0;l<3;l++)rect(a+rnd(1,bw-8),t+rnd(1,bh-3),rnd(1,6),rnd(1,3),'#37233030');
      }
    }
    grain(x,y,w,h,.52,.7); end();
  }

  // Clusters have a shaded interior, open sky holes and a ragged sunward rim.
  function foliage(x,y,r,lit=0,density=1){
    const colors=lit===2?['#8c9344','#b4ae59','#d1bd63','#6c7836','#eee08c','#778443']:
      lit===1?['#515d2e','#747e3a','#646c33','#979643','#4c582f','#a1a554']:
      ['#27372a','#384527','#26372b','#4c582f','#394b32','#5b6434'];
    for(let j=0;j<19*density;j++){
      const theta=rnd(0,6.28),d=r*sqrt(rnd())*.9,tx=x+d*cos(theta),ty=y+.84*d*sin(theta),z=rnd(.53,1.2)*r;
      if(j<14)oval(tx,ty,z*.21,z*.13,pick(colors)+'b0',null,1,theta);
      for(let i=0;i<38;i++){
        const a=rnd(0,6.28),q=z*sqrt(rnd())*.35,u=tx+q*cos(a),v=ty+q*sin(a);
        const len=rnd(.023,.095)*r;
        oval(u,v,len,len*rnd(.28,.68),pick(colors)+(i%3?'df':'9f'),null,1,a*.55-.85);
      }
    }
  }
  function tree(x,y,h,near){
    group(x,y,0,h/580);
    path('M-28 4 Q-21 -119 -37 -243 L-97 -409 L-42 -333 L-13 -301 Q5 -354 17 -580 L42 -573 L20 -301 Q91 -404 152 -470 L59 -307 Q0 -228 6 -156 L16 -4Z',
      grad(-34,0,23,0,'#262528','#534337','#322e29','#64513e'));
    for(let i=0;i<34;i++){
      const x0=rnd(-27,11);
      line([x0,0,x0+rnd(-12,3),-102,x0-9,-225,x0+rnd(-64,15),-310],pick(['#d6a77348','#180f2070']),rnd(.6,2));
    }
    for(let i=0;i<32;i++){
      const ex=rnd(-246,208),ey=rnd(-670,-350);
      line([-15,-231,ex*.37,ey*.78,ex,ey],'#39332e',rnd(1,5));
      for(let j=0;j<4;j++)line([ex*.84,ey*.92,ex+rnd(-75,75),ey+rnd(-55,35)],'#413731',rnd(.6,1.6));
    }
    for(let i=0;i<(near?59:26);i++){
      const u=rnd(-222,230),v=rnd(-680,-325);
      foliage(u,v,rnd(39,104),u+v*.14>64?2:(i%4===0?1:0),near?.94:.45);
    }
    end();
  }
  function skyStreet(){
    rect(0,0,W,H,grad(510,120,720,758,'#afd1e4','#fbeae0','#ffedc7','#ffe1a9'));
    rect(0,737,W,543,'#9f8b80');
    for(let i=0;i<14;i++){
      let x=350+i*32,y=rnd(562,702);
      rect(x,y,41,768-y,pick(['#a29a98','#d3b5a1','#aa9484','#e5c4a6']));
      rect(x,y,43,4,'#91787b');
      for(let a=0;a<2;a++)for(let b=y+14;b<730;b+=27)
        rect(x+5+a*15,b,9,18,'#766e6e');
    }
    for(let i=0;i<7;i++)foliage(rnd(396,730),rnd(640,728),rnd(20,66),i%3,.5);
    rect(420,700,300,71,'#ffd9b533');
    rect(375,762,350,112,grad(0,763,0,861,'#918483','#d5b9a5','#b29586'));
    for(let i=0;i<3;i++){
      let x=637+i*43,y=755+i*6;
      group(x,y,0,.66+i*.25);
      shade(0,18,36,7);
      box(-29,-2,58,19,6,i===1?'#944f40':'#5f6062');
      box(-22,-14,47,18,8,'#bc9d83');
      rect(-16,-11,36,9,'#504b4b'); rect(-27,5,7,4,'#fb9982'); rect(-4,7,12,5,'#decfc1');
      oval(-21,16,5,6,'#393033'); oval(19,16,5,6,'#393033'); end();
    }
    for(let i=0;i<3;i++){
      group(698-73*i,792-21*i,0,1-i*.22);
      rect(-4,-284,10,289,'#64514a'); rect(3,-283,2,283,'#d0ad80'); rect(-22,-265,52,4,'#58423b');
      line([1,-191,16,-217,58,-219],'#796965',3); oval(56,-216,11,4,'#645b58');
      end();
    }
    for(let j=0;j<5;j++)path('M738 '+(438+j*15)+' Q608 '+(617+j*7)+' 470 '+(637+j*6),null,'#4733399c',1.6);
    tree(561,793,276,false);
    rect(400,485,320,304,grad(430,485,719,794,'#ffd6a300','#ffe0b635'));
    tree(534,808,733,true);
    bloom(650,326,245,'#ffdd8b85','#ffa64a30','#ffc05400');
  }

  function glazing(x,y,w,h){
    rect(x,y,w,h,grad(x,y,x+w,y+h,'#4d5762','#263039','#24242c','#655248'));
    c.save(); c.beginPath(); c.rect(x,y,w,h); c.clip();
    for(let i=0;i<16;i++){
      const a=rnd(x,x+w);
      rect(a,y,rnd(1,6),h,pick(['#0c131f28','#d5daf222','#b37f691a']));
    }
    const t=y+h*.35;
    oval(x+w*.45,t,w*.11,w*.03,'#ffd992'); bloom(x+w*.48,t,w*.34,'#ffb36187','#ffb36100');
    rect(x,t+h*.37,w,6,'#201d26');
    for(let i=0;i<10;i++)rect(rnd(x,x+w),t+h*.28,rnd(6,15),h*.09,pick(['#4e3935','#9e8161','#43393b']));
    poly([x,y,x+w,y,x+w,y+h*.32,x,y+h*.52],'#a8c8d345');
    poly([x,y+h*.57,x+w,y+h*.37,x+w,y+h*.48,x,y+h*.68],'#e1d9d531');
    for(let i=0;i<8;i++){
      const tx=rnd(x,x+w),ty=rnd(y,y+h*.69);
      line([tx-30,ty+60,tx+6,ty,tx+25,ty-12],'#24252b5a',2);
      c.globalAlpha=.35; foliage(tx,ty,w*.26,0,.23); c.globalAlpha=1;
    }
    rect(x,y,w,10,'#151724ad');
    line([x+w-2,y,x+w-2,y+h-2,x+1,y+h-2],'#dfd2bf7d',2);
    rect(x,y,6,h,'#17191da1'); end();
  }
  function pot(x,y,z){
    group(x,y,0,z);
    shade(-26,1,89,13,.76);
    poly([-44,-77,-35,-3,-28,2,34,0,45,-76],grad(-40,0,41,0,'#513736','#9c5946','#a95e3d','#d49362'));
    box(-50,-88,100,19,4,grad(-44,0,47,0,'#593d3a','#ae664a','#d78658'));
    oval(0,-86,48,8,'#432b2a','#eba970',2);
    grain(-34,-65,68,61,.45,.52);
    for(let j=0;j<52;j++){
      const a=rnd(-1.1,1.1),h=rnd(42,133);
      group(rnd(-25,25),-86,a);
      path('M0 0 Q-12 -45 -9 -70 Q-4 -94 1 -105 Q12 -93 11 -65 Q10 -36 0 0',
        grad(-9,0,10,0,'#253029',pick(['#697039','#4e5838','#797748']),'#364128'));
      line([0,0,1,-h*.75],'#b1aa6f6c',1);end();
    }
    end();
  }
  function lowShop(){
    // Receding shop returns and rails behind the board
    poly([210,-5,469,-5,461,824,258,922],'#543c35');
    group(365,54); c.transform(1,.54,0,1,0,0);
    masonry(0,-111,93,755,46,17);
    glazing(43,178,63,455);
    rect(25,10,8,705,'#2b2426'); rect(27,8,2,700,'#96775d');end();
    for(let i=0;i<13;i++){
      const u=i*14.5,top=530+i*9;
      rect(350+u,top,6,308-i*11,'#29292a');rect(354+u,top,1,305-i*11,'#ae8e68');
      oval(353+u,top-1,5,8,'#2c282b');
    }
    line([343,554,532,659],'#221e20',7);
    poly([0,0,367,0,367,860,0,1010],'#362b2a');
    group(35,0); c.transform(1,.04,0,1,0,0);
    glazing(20,127,248,732);
    rect(35,150,13,728,'#392c2e'); rect(157,166,17,740,'#2a2424'); rect(172,165,3,742,'#80674b');
    rect(0,376,270,14,'#2b2523'); rect(0,388,270,3,'#a28771');
    rect(232,206,30,695,grad(230,0,264,0,'#211e21','#504035','#745744','#2a2021'));
    rect(246,216,3,685,'#b8956c69');
    // A pull handle and mounting plates
    for(let y of [521,710]){
      box(230,y,26,35,5,'#8c7253','#36271f',3);
      bolt(245,y+5,2); bolt(245,y+27,2);
    }
    box(224,533,22,199,9,grad(225,0,243,0,'#4a3432','#ae875c','#dfba89','#584334'),'#282125',2);
    rect(0,858,264,43,'#302523'); end();
    masonry(303,-3,84,865,59,22);
    poly([304,0,323,0,324,881,304,894],'#241d237b');
    rect(382,0,10,865,'#91664c');
    for(let i=0;i<4;i++)rect(295-i*2,812+i*16,101+i*4,16,grad(0,810+i*16,0,828+i*16,'#403432','#887561','#534035'));
    rect(39,145,376,404,grad(0,109,29,542,'#211927d9','#211b2759','#1f1b2500'));
    // Folded canvas awning with a metal underframe
    line([141,164,343,289,398,373,472,316],'#382b29',9);
    line([148,162,347,287,399,368,468,314],'#a28d75',2);
    for(let i=-3;i<8;i++){
      const x=72+i*58,y=173+x*.217;
      group(x,y); c.transform(1,.217,0,1,0,0);
      const red=i%2;
      poly([0,0,57.9,0,91,-340,35,-340],grad(0,-140,48,-15,...(red?['#893e35','#b45743','#8b3930']:['#baa588','#edd6af','#b09376'])));
      path('M0 -2 L58 -2 L58 37 Q31 61 0 41 Z',grad(3,0,59,8,...(red?['#6d3230','#a84337','#8c3934']:['#9e806c','#dcc09e','#b99880'])),'#4d35314a',1);
      path('M0 36 Q32 57 58 34',null,red?'#d48457':'#ffe4b8',2);
      line([1,1,57,1],'#ffdb9f78',3);end();
    }
    line([101,318,162,314,303,355],'#232027',3);
    line([102,318,166,328,297,355],'#ba947a6c',1);
    for(let i=0;i<5;i++){
      const x=121+i*43,y=316+i*7;
      rect(x,y,8,14,'#272227');
      oval(x+4,y+20,6,8,'#ffe0a9');
      bloom(x+4,y+19,29,'#ffb05b70','#ff964000');
    }
  }

  function fissure(x,y,n,dx,dy,scale=1){
    let a=[x,y];
    for(let i=0;i<n;i++){
      x+=dx+rnd(-5,5)*scale; y+=dy+rnd(-4,4)*scale; a.push(x,y);
      if(i%7===3)line([x,y,x-3,y+4,x-5,y+13],'#44302f62',.74*scale);
    }
    group(1,1);line(a,'#fce4ce69',scale*1.8); end(); line(a,'#432f37a0',scale*.96);
  }
  function seam(x,y,u,v,w){
    const a=[];
    for(let i=0;i<=56;i++){
      const t=i/56;
      a.push(x+(u-x)*t+rnd(-.82,.82),y+(v-y)*t+rnd(-.67,.67));
    }
    group(-.5,1.7); line(a,'#ffedd396',w*1.6);end();
    line(a,'#64484278',w*1.62);line(a,'#563f39c7',w*.65);
    for(let j=2;j<a.length;j+=4)
      oval(a[j],a[j+1],rnd(.45,3.6),rnd(.4,w+.5),'#49343255');
  }
  function floor(){
    // A tapered strip of pavement; joints converge at the street's vanishing point.
    const p=poly([-5,917,435,803,506,803,727,878,740,1300,-10,1300],
      grad(0,805,0,1290,'#beaa99','#d6b7a3','#b7a3a0','#a68b84'));
    clip(p);
    grain(-5,800,735,493,.57,1.03);
    for(let i=0;i<2500;i++){
      const x=rnd(0,720),y=rnd(815,1284),d=(y-750)/540,k=rnd(.3,3.5)*d;
      oval(x,y,k,k*rnd(.25,.76),pick(['#6c494354','#f5e6d665','#221e234d','#69716b44']));
    }
    for(const a of [-1215,-430,253,1085])seam(480,788,a,1299,2.9);
    for(const [y,w] of [[833,1],[865,1.3],[904,1.8],[968,2.1],[1065,2.6],[1214,3.5]])seam(-4,y-9,734,y+8,w);
    fissure(248,1211,17,4.6,-2.3,1.3);fissure(630,1069,13,-6,2,.95);
    fissure(211,1136,11,-4,1,1.2); fissure(382,924,14,2.8,-2,.72);
    poly([-10,850,554,783,679,845,31,1075,-10,1053],'#45344838');
    poly([-5,1172,725,846,733,951,2,1293],'#ffda9226');
    end();
    poly([491,799,749,869,748,890,495,808],grad(628,835,622,856,'#695857','#d9bba6','#f4d5bf'));
    line([496,808,733,887],'#fff1d38f',2);
    for(let i=0;i<110;i++){
      let x=rnd(500,725);rect(x,809+(x-500)*.32+rnd(-6,1),rnd(1,4),1,'#4b45404a');
    }
    for(let i=0;i<18;i++){
      const x=rnd(0,710),y=rnd(953,1276);
      if(x>236&&x<578&&y<1142)continue;
      group(x,y,rnd(-.65,.65),rnd(.5,1.3));
      shade(-2,1,10,2,.66);
      path('M-9 0 Q-7 -4 -2 -3 L7 -5 Q6 3 -9 0',pick(['#795535','#ac6638','#b68642','#61523a']));
      line([-11,1,3,-1],'#efd28898',.9);end();
    }
    // Narrow threshold, with grooves the brass end of the tape has to cross.
    poly([0,898,316,876,340,892,0,955],'#392b2b');
    poly([0,943,339,888,364,904,0,989],grad(67,927,82,989,'#46322a','#996f51','#674a3d'));
    poly([0,987,365,902,365,928,0,1022],'#57403a');
    for(let i=0;i<6;i++)line([0,960+i*5,346+i*3,895+i*2],i%2?'#473738':'#deb99b',2);
    line([0,1019,365,926],'#2a2024',5);
    for(let i=0;i<5;i++)bolt(i*74,994-i*17,2.8);
  }
  function dapple(high){
    const main=c, img=sheet(W,H,.5);
    for(let i=0;i<32;i++){
      let x=rnd(-24,767),y=high?rnd(500,1320):rnd(810,1380);
      if(!high&&x<470&&y<1170)continue;
      group(x,y,-.25,1.6,.66);
      for(let j=0;j<63;j++){
        const a=rnd(0,6.28),r=rnd(16,111);
        oval(r*cos(a),r*sin(a),rnd(7,27),rnd(4,10),'#28193478',null,1,a);
      }end();
    }
    use(main);c.save(); c.globalAlpha=high?.18:.255;
    c.filter='blur(7px)';stamp(img,0,0,W,H);end();
  }

  // Letter outlines cut to fit the paint area, with slightly different stems and baselines.
  const lettering=[
    'M3 90 Q-1 87 2 64 L7 20 Q8 9 21 10 Q28 10 31 19 L38 41 L49 13 Q52 5 64 7 Q74 7 74 20 L78 76 Q79 85 70 86 Q59 89 58 79 L56 44 L46 67 Q42 76 33 73 Q30 72 27 62 L21 44 L19 82 Q18 94 3 90Z',
    'M83 71 L86 17 Q86 4 97 4 L127 1 Q139 1 137 12 Q137 19 129 20 L107 22 L106 34 L124 32 Q133 32 132 41 Q131 49 125 50 L105 52 L104 65 L128 64 Q138 64 137 74 Q137 84 126 84 L96 85 Q82 85 83 71Z',
    'M142 73 L143 12 Q144 -2 157 1 Q163 1 168 12 L184 48 L184 11 Q184 1 195 3 Q204 4 204 15 L204 75 Q204 88 191 86 Q183 86 179 77 L162 43 L162 74 Q161 87 151 85 Q141 85 142 73Z',
    'M212 14 Q213 5 227 7 C262 9 278 28 273 61 Q269 98 218 90 Q208 89 209 77 Z M232 29 L230 70 Q250 70 251 52 Q253 31 232 29 Z'
  ];
  function letters(x,y,w,h){
    group(x,y,0,w/274,h/94);
    group(0,5);for(const d of lettering)path(d,'#c4664e','#352d32',9);end();
    for(const d of lettering)path(d,yolk,'#432f34',3.5);
    path('M13 26 L14 19 Q20 13 24 22 M94 23 L95 14 L118 10 M152 26 L152 13 M222 21 Q222 13 240 19',null,'#ffe59d',3.2);
    end();
  }
  function paintedSpool(){
    group(136,262,.26);
    for(const side of [-1,1]){
      group(0,0,0,side,1);
      path('M43 -8 Q82 -65 111 -54 Q122 -47 102 -29 C125 -32 119 -11 98 -5 Q120 4 93 18 Q70 26 43 19',milk,ink,3.6);
      path('M82 -16 L103 -30 M87 -1 L99 -6',null,ink,2.7);
      end();
    }
    path('M-52 -38 L-51 54 Q-6 80 51 54 L53 -40Z','#e87768',ink,4);
    for(let i=0;i<12;i++){
      group(0,i*7.5-41);
      path(i%2?'M-50 5 Q-4 25 52 -1':'M-50 0 Q0 16 51 4',null,i%3?'#ba4f4c':'#ffc089',2.4);end();
    }
    path('M-63 40 C-25 60 31 60 61 38 Q72 46 61 60 C43 82 -32 86 -60 62 Q-70 53 -63 40Z',rose,ink,4);
    path('M-63 -53 C-67 -29 -38 -19 6 -20 Q66 -21 64 -53Z','#d99899',ink,4);
    oval(0,-54,64,22,rose,ink,4); oval(-2,-55,23,7,'#935357',ink,3);
    oval(-3,9,43,27,'#ffb695');
    for(let i of [-1,1]){
      oval(i*24,-1,4.8,8.4,ink);oval(i*32,12,7,4,'#ed7061');
    }
    path('M-10 12 Q1 30 10 11',null,ink,3.6);
    end();
  }
  function shopSign(){
    shade(393,940,234,36,.49,-.08);shade(476,947,185,18,.59,.044);
    poly([356,450,602,461,665,920,405,907],grad(366,560,620,518,'#462b29','#4e3633','#7c4332'));
    poly([594,468,613,477,667,921,643,919],grad(621,615,645,612,'#703729','#b56543','#68392f'));
    line([614,487,665,918],'#efb07c',2);
    line([586,744,641,741],'#332522',3);
    for(let i=0;i<8;i++)oval(593+i*6,733+14*sin(i*.44),4,2,null,'#c6a070',1.45,.34*cos(i*.44));
    group(355,431);c.transform(1,.056,-.087,1,0,0);
    const f='M5 14 Q6 1 21 1 L244 0 Q264 -1 264 19 L264 503 L226 503 L225 450 L42 450 L41 504 L0 504 L0 21Z';
    group(9,0);path(f,'#633b2b','#49322d',2);end();
    path(f,'#96654a','#51302a',2.7);clip(f);
    boards(-1,-7,266,529,6,['#885234','#bd7952','#80523e','#b47752']);
    path('M6 20 Q6 6 25 7 L242 7 Q258 6 257 22 L257 431 L6 432Z',
      grad(16,16,224,428,'#497372','#295958','#28484c','#35565a'));
    box(16,17,231,405,9,null,'#ffcf92',3.3);
    box(20,21,223,397,8,null,'#d58767',1.65);
    path('M41 51 Q79 38 104 43 M159 43 Q200 38 221 51',null,'#e89e69',3.6);
    star(132,41,13,'#ffdc91'); star(109,47,4,rose); star(155,46,4,rose);
    letters(24,66,216,101);
    paintedSpool();
    star(50,195,10,yolk); star(69,186,4,milk);star(214,298,12,yolk);star(199,315,5,milk);
    path('M85 265 C13 293 38 363 99 358 C154 354 141 319 115 337 C82 366 155 388 201 369',null,ink,9);
    path('M85 265 C13 293 38 363 99 358 C154 354 141 319 115 337 C82 366 155 388 201 369',null,'#ffe1b1',5);
    path('M173 352 Q193 367 224 359 Q206 374 196 394 L189 380 L157 384 Q151 376 155 369 L178 367Z',yolk,ink,3.4);
    // Printed pigments follow the valleys of the wood, including the lettering.
    grain(0,0,265,508,.47,.92,'timber');
    grain(0,0,265,508,.22,.72);
    for(let i=0;i<6;i++){
      const x=43.2+i*44.3;
      line([x,1,x+.1,152,x-.6,446],'#2d191937',1.4);
      line([x+1,13,x+.3,445],'#ffdfb527',.94);
    }
    for(let i=0;i<650;i++){
      const x=i<415?pick([rnd(0,20),rnd(247,264)]):rnd(0,264),y=rnd(0,460);
      rect(x,y,rnd(.25,2.1),rnd(.3,7),pick(['#ffce9b77','#6a403258','#d9946267','#30343353']));
    }
    rect(-2,0,267,469,grad(0,98,232,288,'#4923301b','#ffe2b100','#fed27c1a'));
    end();
    for(const x of [29,230]){
      box(x-14,-4,28,12,2,grad(x-12,1,x+13,1,'#61544a','#dfbf94','#846849'),'#5d4335',1.4);
      bolt(x,14,3.2);bolt(x,438,3.6);
    }
    for(const x of [0,226])rect(x,496,39,9,'#473131');
    line([263,24,263,495],'#f3bc86',1.8);end();
  }
  function jamb(){
    // Fixed in front of the moving character and ribbon.
    poly([0,-4,101,-4,96,1035,-1,1080],'#39272a');
    clip('M0 -2 L97 -2 L91 1032 L0 1071Z');
    boards(-28,-62,129,1153,2,['#66483d','#785a50','#9b7763']);
    for(let i=0;i<85;i++){
      let x=rnd(-5,93),y=rnd(0,1058);
      if(x>68||x<12)line([x,y,x+rnd(-2,2),y+rnd(11,93)],pick(['#efd3a577','#f3cc9736','#2c212580']),rnd(.45,3));
    }
    path('M-10 635 Q21 564 61 579 Q86 610 32 639 Q13 605 55 556 L-5 598 M25 678 Q40 649 76 650 M26 681 L56 686',null,'#312126a1',5);
    path('M-14 449 Q54 338 49 418 Q33 505 16 464 Q0 430 83 376 M23 354 L61 492 M-3 516 L77 469',null,'#75b8b18a',9);
    scratch(1,325,77,311,200,true);
    grain(0,0,96,1040,.46,.82,'timber'); end();
    poly([82,-2,113,-3,110,1024,91,1035],grad(83,0,113,0,'#694537','#b78e6c','#8d6c58','#583b34'));
    line([82,0,91,1032],'#f2c8a2a9',2.7);
    scratch(92,-12,16,1000,149,true);
    rect(3,0,107,1025,grad(0,227,75,980,'#24172593','#40303604','#281e2130'));
    for(const y of [128,823]){
      group(0,y,-.035);box(-18,0,116,57,4,grad(0,0,66,55,'#1f1c21','#514347','#251f20'),'#2e2523',2);
      grain(0,1,91,56,.7,.62);bolt(26,28,6);bolt(76,28,6);
      box(85,-9,17,76,5,grad(85,0,101,0,'#2c2223','#847063','#433534'));end();
    }
    poly([0,1023,111,988,111,1039,0,1094],grad(0,1000,95,1000,'#252226','#4b403f','#281f22'));
    line([1,1022,108,987],'#ceb18b',2.3); bolt(67,1026,5.4);
  }

  function frontView(){
    state=7102;
    const el=sheet();
    skyStreet();soften(el,2.05);
    lowShop();soften(el,.88);
    floor(); dapple(false);
    pot(348,904,.83);
    shopSign();
    bloom(709,374,347,'#ffe6a15e','#ffbd5825','#ffca6600');
    soften(el,.46); develop(el);
    const frame=sheet(144,1100);jamb();
    return {el,frame};
  }

  // Level street grid: x across the road, s perspective scale, z height above grade.
  const point=(x,s,z=0)=>[-154+(x+154)*s,-340+(1434-.38*x-z)*s];
  const segment=(a,b,f,w=1)=>line([...a,...b],f,w);
  function slab(x,u,a,b,z,f,stroke,w){
    return poly([...point(x,a,z),...point(u,a,z),...point(u,b,z),...point(x,b,z)],f,stroke,w);
  }
  function wall(x,a,b,lo,hi,f,s,w){
    return poly([...point(x,a,lo),...point(x,b,lo),...point(x,b,hi),...point(x,a,hi)],f,s,w);
  }
  function face(x,u,a,lo,hi,f,s,w){
    return poly([...point(x,a,lo),...point(u,a,lo),...point(u,a,hi),...point(x,a,hi)],f,s,w);
  }
  function post(x,s,lo,hi,w,col){
    const [u,v]=point(x,s,lo);
    const size=w*s;
    rect(u-size*.5,v-(hi-lo)*s,size,(hi-lo)*s,grad(u-size*.54,v,u+size*.52,v,...col));
    oval(u,v-(hi-lo)*s,size*.5,size*.2,col[1]);
  }
  function avenue(){
    rect(0,0,720,1280,grad(22,42,423,1232,'#756868','#524e53','#756668','#645659','#746162'));
    grain(0,0,721,1280,.66,.81);
    for(let i=0;i<2200;i++){
      const x=rnd(-2,715),y=rnd(0,1280);
      oval(x,y,rnd(.4,2.6),rnd(.25,1.4),pick(['#ecd5c652','#21192362','#ebc3a235']));
    }
    for(let i=0;i<18;i++){
      const a=rnd(.29,1.39);
      const [x,y]=point(rnd(85,479),a);
      fissure(x,y,22,1.9,5,.94*a);
    }
    for(let i=0;i<15;i++){
      const s=.31+i*.091;
      slab(126,132,s,s+.039,0,'#ecd9b276');
    }
    for(let i=0;i<3;i++){
      group(...point(209,.553+.358*i),-.32,.46+i*.22);
      oval(0,0,37,29,'#463e3e','#9e9080',3);
      oval(0,0,32,24,'#625859','#28282b',2);
      for(let j=-3;j<=3;j++)line([-22+abs(j)*2,j*5,22-abs(j)*2,j*5],'#332d31',2.5);end();
    }
    slab(438,476,.23,1.37,0,'#392d33ac');
    slab(456,477,.23,1.37,0,'#302729a1');
    wall(474,.22,1.4,0,12,'#5c4949');
    const paving=['#b69e92','#c9b1a3','#bca898','#b7a3a0','#b6a496','#bca598'];
    for(let s=.24;s<1.4;s*=1.069){
      let e=s*1.069;
      for(let i=0;i<3;i++){
        const x=490+i*62;
        slab(x,x+62,s,e,12,pick(paving),'#8c7770',1*s);
        segment(point(x,s,12.8),point(x+62,s,12.8),'#f7e4c7ad',s);
      }
      slab(474,490,s,e,12,'#b6a89e','#6a5b55',s*1.4);
      segment(point(474,s,13),point(474,e,13),'#e3d1bc',2*s);
      if(s>.35&&rnd()<.24){
        slab(441,473,s,s+.04*s,0,'#605055','#443433',s*2);
        for(let k=0;k<7;k++)slab(444,469,s+k*.0055*s,s+(.0024+k*.0055)*s,0,'#28262a');
      }
    }
    clip(slab(474,680,.24,1.43,12,null)); grain(-4,0,730,1280,.46,.77);end();
    for(let i=0;i<550;i++){
      const s=rnd(.28,1.28),[x,y]=point(rnd(429,515),s);
      oval(x,y,rnd(.3,3)*s,rnd(.4,2)*s,pick(['#453734af','#f6d7a7ad','#623e2c9c','#9b61399e']));
    }
    // A sliver of warm light between the long shadows of the opposite roofs.
    poly([-10,-10,730,-10,730,236,642,275,641,295,451,397,440,389,0,659],'#29253e3a');
    poly([-2,681,222,546,226,556,735,259,740,545,685,567,647,558,621,580,615,597,-5,1013],
      grad(286,501,403,730,'#ffe6af58','#ffc46791','#ffdc9664'));
    poly([-2,1000,413,742,414,752,723,553,722,1290,-4,1290],'#26233734');
    for(const s of [.49,.68,.87,1.06,1.24]){
      const [x,y]=point(656,s,12);
      poly([x,y,x+8,y+16,x-377*s,y+237*s,x-389*s,y+222*s],'#2a1c3154');
    }
    dapple(true);
  }

  function vehicle(X,A,B,color,van=false){
    const pos=(x,t,z)=>point(X+x,A+(B-A)*t,z);
    function plate(arr,f,stroke,w){
      return poly(arr.flatMap(([x,t,z])=>pos(x,t,z)),f,stroke,w);
    }
    function band(x,r,t,u,lo,hi,f,s,l){
      return plate([[x,t,lo],[r,t,lo],[r,u,hi],[x,u,hi]],f,s,l);
    }
    const [x,y]=pos(0,1,0),[cx,cy]=pos(0,.5,0);
    const dark='#302b31',glass=grad(cx-70,cy-100,cx+102,cy,'#20222c','#434553','#606472','#302f35');
    plate([[-119,-.05,0],[55,-.04,0],[78,1,0],[-86,1.02,0],[-162,.88,0]],'#1f162675');
    shade(cx-8,cy,112*B,(B-A)*934,.97,-.37);
    if(A<.84&&A>.42)plate([[-70,.04,0],[68,1,0],[-195,1.34,0],[-366,.8,0]],'#2b1b2654');
    for(const t of [.21,.84]){
      const [u,v]=pos(-79,t,18);
      oval(u,v,17*B,30*B,'#201d20',null,1,-.36);
      oval(u-5*B,v+1,10*B,19*B,'#726565','#29252b',4*B,-.36);
      oval(u-6*B,v+2,5*B,10*B,'#332c32',null,1,-.36);
    }
    oval(...pos(64,.94,14),15*B,21*B,'#19171c');
    plate([[-77,.05,28],[-76,.89,20],[-67,.99,23],[57,1,23],[79,.95,47],[77,.06,63],[52,0,67],[-54,0,68]],color,dark,1.6);
    plate([[-77,.055,36],[-77,.08,68],[-68,.95,67],[-63,.99,21],[-74,.91,21]],'#2c243152');
    plate([[-77,.07,66],[-59,0,69],[57,0,69],[77,.07,67],[76,.31,71],[-77,.31,71]],
      grad(cx-80,cy-120,cx+57,cy-160,color,'#ffefd09c',color));
    const roof=van?143:116, back=van?.94:.681;
    plate([[-75,.21,72],[74,.21,72],[61,.413,roof],[-59,.413,roof]],glass,dark,2*B);
    plate([[-75,.26,71],[-58,.4,roof-5],[-56,back,roof-5],[-74,.86,71]],glass);
    plate([[-75,.245,71],[-62,.34,101],[-73,.48,72]],'#bac7c640');
    for(let t of [.48,.69])segment(pos(-76,t,70),pos(-58,t-.016,roof-2),dark,6*B);
    if(van)plate([[-77,.56,68],[-61,.49,139],[-60,.96,140],[-72,.97,61]],color,'#524147',1.8*B);
    for(const t of [.5,.74]){
      segment(pos(-75,t,38),pos(-74,t,70),'#42323a88',1.35*B);
      segment(pos(-76,t-.041,66),pos(-76,t-.013,66),'#e5d9c5',2*B);
    }
    oval(...pos(-85,.36,77),9*B,6*B,color,'#32252a',B);
    plate([[-64,.377,roof-3],[-55,.34,roof],[54,.34,roof+2],[65,.39,roof],[65,back,roof],[-61,back,roof]],color,'#332e3599',1.7*B);
    band(-58,56,.365,back,roof+1,roof+1,grad(cx-53,cy,cx+38,cy-41,'#fff5eb1a','#fff7e677','#e6eeff20'));
    for(let i=0;i<(van?5:2);i++){
      const u=van?-45+22*i:54-i*108;
      segment(pos(u,.376,roof+1),pos(u,back-.03,roof+1),'#3c2e3638',3*B);
      segment(pos(u+2,.376,roof+2),pos(u+2,back-.03,roof+2),'#fff8dd94',1.7*B);
    }
    if(!van){
      plate([[-60,back,roof],[65,back,roof],[77,.879,74],[-71,.879,74]],glass,'#211c22',2.6*B);
      for(let t=0;t<6;t++)segment(pos(-63,.7+.025*t,109-t*5),pos(64,.7+.025*t,109-t*5),'#f6d2b238',B);
      band(-70,70,.88,.984,74,62,color,'#49343b8f',1);
      band(-21,21,.706,.724,111,107,'#a0372d');
    }else{
      band(-67,67,.963,.963,36,137,color);
      for(let a of [-59,6])band(a,a+54,.974,.974,83,126,glass,'#322d35',3*B);
    }
    band(-63,64,.996,.996,21,63,color);
    band(-65,65,.999,.999,17,34,'#352e35c9');
    segment(pos(-64,1,32),pos(63,1,32),'#d6c2ac',3*B);
    for(let a of [-65,38]){
      band(a,a+26,1,1,40,60,'#98232a','#562930',1*B);
      band(a+4,a+21,1,1,44,49,'#fba364');
    }
    band(-18,18,1,1,36,50,'#cfbc9a','#49414c',1.6*B);
    band(-11,9,1,1,41,45,'#59494a');
    if(van)segment(pos(0,1,53),pos(0,1,131),'#423d3a99',2*B);
    shade(x-4,y,65*B,7*B,.32,-.37);
  }

  const facade=674;
  function ledge(a,b,h,d,top,side){
    wall(facade-d,a,b,h-8,h,side);
    slab(facade-d,facade+1,a,b,h,top);
    face(facade-d,facade,b,h-8,h,side);
    wall(facade,a,b,h-d*1.34,h-6,'#2b14223d');
  }
  function windowBay(a,b,low,high,trim,shop=false){
    const x=facade,t=(b-a)*.058;
    wall(x,a,b,low,high,trim);
    const glass=wall(x,a+t,b-t,low+8,high-8,grad(...point(x,a,high),...point(x,b,low),
      ...(shop?['#181d24','#292430','#3d3534','#745445']:['#37484f','#424146','#476068','#797778'])));
    clip(glass);
    for(let i=0;i<18;i++){
      const s=rnd(a,b);
      wall(x,s,s+rnd(.001,.007),low,high,pick(['#07091a21','#ebd5bd1e','#39273226']));
    }
    if(shop){
      for(let i=0;i<4;i++){
        const z=low+15+i*34;
        for(let j=0;j<10;j++){
          const u=a+.1*j*(b-a);
          wall(x,u,u+.006,z,z+rnd(4,31),pick(['#c2a378','#674737','#8c6442','#b6573e','#7a8a7a','#d9b9a5','#302b2b']));
        }
        wall(x,a,b,z-5,z,'#171922');
      }
      wall(x,a,b,low,high,'#15152473');
    }else{
      for(let i=0;i<16;i++)wall(x,a+t,b-t,high-9-i*5,high-7-i*5,'#b1ad9957');
    }
    const k=high-low;
    poly([...point(x,a,low+k*.2),...point(x,b,high-30),...point(x,b,high+38),...point(x,a,low+k*.47)],'#bbcbe629');
    poly([...point(x,a,low),...point(x,b,low+k*.65),...point(x,b,low+k*.72),...point(x,a,low+k*.074)],'#ffefd41a');
    wall(x,a,b,high-28,high,'#150f2791');
    wall(x,b-t*2,b,low,high,'#130e1994');end();
    wall(x-1,a,b,high-51,high-45,trim);
    const m=(a+b)/2;
    wall(x-1,m-t*.5,m+t*.6,low,high,trim);
    segment(point(x-2,m,low+8),point(x-2,m,high-6),'#fffde166',1.3*b);
    ledge(a-.003,b+.003,low+2,8,'#efd7b9','#837069');
  }
  function awning(a,b,h,depth,f,g,n){
    const x=facade;
    wall(x,a,b,16,h-6,'#2b172938');
    slab(x-depth-24,x,a,b,13,'#25162645');
    for(let j=0;j<n;j++){
      let s=a+(b-a)*j/n,e=a+(b-a)*(j+1)/n;
      const col=j%2?f:g;
      const q=poly([...point(x-depth,s,h-48),...point(x,s,h),...point(x,e,h),...point(x-depth,e,h-48)],col,'#5d484546',.8);
      clip(q);rect(0,0,720,1280,grad(...point(x-depth,s,h-48),...point(x,s,h),'#35223733','#ffe9ba27','#38142344'));end();
      wall(x-depth,s,e,h-69,h-48,col);wall(x-depth,s,e,h-69,h-48,'#39182852');
      segment(point(x-depth,s,h-48),point(x-depth,e,h-48),'#fffaddb0',1.7*e);
    }
    poly([...point(x-depth,b,h-48),...point(x,b,h-46),...point(x,b,h)],'#643a36');
    segment(point(x-depth,b,h-48),point(x,b,h-83),'#34282d',3*b);
  }
  function store(a,b,col,trim,f,g,n,brick){
    const x=facade;
    const facadePlane=wall(x,a,b,11,1302,col);
    clip(facadePlane);
    if(brick){
      for(let i=0;i<68;i++){
        const h=i*17;
        wall(x,a,b,h,h+1.4,'#58403b44');
        const size=.029*a;
        for(let s=a-i%2*size*.5;s<b;s+=size){
          segment(point(x,s,h),point(x,s,h+17),'#58281c47',a);
          wall(x,s,s+size,h+1,h+16,pick(['#ffdf9b12','#340f1a0c','#ffefc61a','#702a1115']));
        }
      }
    }
    grain(0,0,720,1000,.46,.8); end();
    const gap=(b-a)*.067,w=(b-a)/3;
    wall(x,a,b,13,41,'#5b443b');
    for(let i=0;i<3;i++){
      windowBay(a+w*i+gap*.53,a+w*(i+1)-gap*.48,i===1?17:39,230,trim,true);
      for(let k=0;k<3;k++)windowBay(a+w*i+gap*.49,a+w*(i+1)-gap*.67,350+k*237,509+k*237,trim);
    }
    ledge(a,b,303,24,'#eedac5','#a38876');
    ledge(a,b,316,11,'#d3ac8e','#735c52');
    slab(620,x,a+w,a+2*w,16,'#6f5c55');
    wall(620,a+w,a+2*w,12,16,'#3a3233');
    post(x-6,b-.008,9,953,10,['#342c2a','#a38366','#5c4437']);
    for(let i=0;i<7;i++)wall(x-12,b-.014,b-.003,65+i*108,71+i*108,'#492f27');
    awning(a+.011,b-.013,256,94,f,g,n);
  }
  function flowerBox(s,x,z){
    const [u,v]=point(x,s,z);group(u,v,-.08,s);
    shade(-27,2,70,16,.58,-.4);
    poly([-36,-21,35,-44,34,-10,-32,10],grad(-36,0,38,0,'#603934','#ba6542','#88462e'));
    for(let i=0;i<4;i++)line([-33,-20+i*8,34,-42+i*8],'#542e2caf',1.9);
    for(let j=0;j<4;j++)foliage(j*17-23,-27-j*6,22,j%2,.31);
    for(let j=0;j<46;j++){
      const x=rnd(-38,31),y=-43-x*.29+rnd(-15,8);
      oval(x,y,rnd(2,5),rnd(2,5),pick(['#e8784a','#ffe1ad','#fff7ce','#c23936','#ffb646']));
    }end();
  }
  function bicycle(x,s){
    group(...point(x,s,14),.53,s);
    for(let i of [-1,1]){
      oval(42*i,-30,22,30,null,'#2e2524',5);
      oval(42*i,-30,19,28,null,'#e8d7bc',1.4);
      for(let k=0;k<12;k++)line([42*i,-30,42*i+20*cos(k*.53),-30+28*sin(k*.53)],'#453b3878',.92);
    }
    line([-42,-30,-15,-65,31,-67,0,-22,-42,-30,-15,-65,1,-22],'#ac452e',5);
    line([42,-30,29,-82,15,-87],'#30282b',4);
    line([32,-85,44,-86],'#beb5a8',3);line([-9,-70,-23,-70],'#261f29',6);
    oval(0,-22,8,9,null,'#30282b',2);end();
  }
  function balcony(a,b,z){
    const x=610;
    wall(674,a,b,z-88,z,'#241e2f4a');
    slab(x,674,a,b,z,'#6f5d50');
    wall(x,a,b,z-11,z,'#523c37');
    for(let s=a+.005;s<=b;s+=.009){
      segment(point(x,s,z),point(x,s,z+75),'#292123',2.8*s);
    }
    for(const h of [z+8,z+62,z+76]){
      segment(point(x,a,h),point(x,b,h),'#362d2a',4*b);
      segment(point(x,b,h),point(674,b,h),'#372e2e',4*b);
      segment(point(x,a,h+2),point(x,b,h+2),'#d9b59a',.96*b);
    }
    for(const s of [a,b])post(x,s,z-4,z+77,6,['#34272a','#675341','#221c21']);
    flowerBox(b-.042,x+9,z+36);
  }
  function aerialView(){
    state=7132;
    const el=sheet();
    avenue();
    vehicle(332,.263,.429,'#843d2e');
    vehicle(334,.451,.652,'#d3ccc3',true);
    vehicle(324,.707,.984,'#33424d');
    vehicle(343,1.044,1.33,'#ead4be');
    vehicle(35,.761,1.09,'#96493e');
    store(.242,.459,'#ae7353','#352e34','#803f41','#a24338',8,true);
    store(.459,.695,'#d79f43','#eee0bf','#2d605a','#326a60',10,true);
    store(.695,.907,'#a9583c','#39373b','#b44032','#eedcb6',12,true);
    store(.907,1.154,'#e5b153','#694937','#326268','#437774',11,true);
    balcony(.764,.878,343); balcony(.949,1.071,569);
    for(let s of [.43,.606,.852,1.042]){
      flowerBox(s,592,20);
      flowerBox(s+.018,562,17);
    }
    bicycle(516,.509);bicycle(541,.532);
    bicycle(514,.94);
    for(const s of [.348,.595,.879,1.104,1.207]){
      const [x,y]=point(496,s,10);
      shade(x-28*s,y+7*s,52*s,8*s,.48,-.38);
      post(496,s,10,82,10,['#211f21','#655550','#27242d']);
      post(496,s,65,72,11,['#735847','#ffc972','#745e48']);
    }
    // Small metal cabinet with paper scraps.
    for(const s of [.415,.727,1.15]){
      const u=s+.052*s;
      wall(492,s,u,12,96,'#374040','#352c2d',1.2);
      face(492,537,u,12,96,'#3b4c4a');
      face(499,532,u,60,84,'#201f24');
      face(502,523,u,27,41,'#b39168');
      slab(488,541,s-.003,u+.004,96,'#67706e','#3f3531',1.5);
      segment(point(489,u,95),point(539,u,95),'#efc199',s*2);
    }
    // Overhead lines recede above the street, smaller distant lamps alternate with trees.
    for(let s of [.468,.849,1.217]){
      const x=488,w=s*8;
      post(x,s,10,414,11,['#232123','#827065','#453835']);
      const p=point(x,s,414);
      const [u,v]=point(x-98,s,430);
      path('M'+p.join(' ')+' q-19 -22 -38 -3 L'+u+' '+v,null,'#3c3434',w*.69);
      oval(u,v+4,22*s,8*s,'#dcc7a0','#514843',2*s,-.27);
      segment(point(x,s,370),point(x-67,s,418),'#4d4140',w*.43);
    }
    for(let i=0;i<4;i++)
      path('M-20 '+(33+i*10)+' Q272 '+(235+i*12)+' 789 '+(31+i*32),null,'#211c279b',i===1?2.6:1.2);
    path('M-15 127 Q135 203 245 77 L603 -23',null,'#25222a8f',1.7);
    for(let i=0;i<8;i++){
      foliage(rnd(-52,54),rnd(-44,77),rnd(42,83),i%3,.66);
      foliage(rnd(646,752),rnd(-68,150),rnd(54,91),i%3,.87);
    }
    for(let i=0;i<4;i++)foliage(rnd(640,728),rnd(1180,1310),rnd(65,99),i%2,.97);
    bloom(712,398,552,'#ffbd6240','#ffb24a1e','#ffc55900');
    // Haze and a touch of defocus in the distance.
    rect(0,0,720,478,grad(0,0,0,477,'#f8dfcc36','#f4c58200'));
    soften(el,.62);develop(el);
    return el;
  }
  return {W,H,D,ink,milk,rose,yolk,mist,use,sheet,group,end,path,poly,line,rect,box,oval,clip,grad,bloom,shade,star,stamp,frontView,aerialView,point};
})();
