"use strict";
// The opening view is laid out along two converging axle lines.
// Local wheel face coordinates are in units of 1/100 of the sidewall radius.
function wheel(x,y,r,breadth,phase,far=false){
  at(x,y,0,r/100);
  const offset=breadth,dy=-.47*breadth;
  at(-offset*.5,-dy*.5);
  c.transform(.789,.318,0,.952,0,0);
  const dx=offset/.789,d=(dy-.318*dx)/.952;
  const a=Math.atan2(d,dx)-PI/2,ex=100*cos(a),ey=100*sin(a);
  let shell=new Path2D();shell.moveTo(ex,ey);shell.arc(0,0,100,a,a-PI,true);
  shell.lineTo(dx-ex,d-ey);shell.arc(dx,d,100,a-PI,a);shell.closePath();
  const hot=13*sin(phase);
  fill(shell,lin(-65+hot,-97,57+hot,48,[0,'#050607'],[.16,'#181a1d'],[.31,far?'#7e8386':'#55595c'],[.38,'#323438'],[.54,'#101114'],[.77,'#060709'],[1,'#090a0b']));
  cut(shell);
  for(let i=1;i<8;i++){
    let m=i*.125;
    ring(dx*m,d*m,100,100,i===3?'#bbbbb936':'#04050937',.85);
    ring(dx*m+.8,d*m,100,100,'#ffffff0d',.65);
  }
  fog(dx*.65+15+hot,d*.65-97,85,23,'#ebf1f74d',-.37);
  end();surface(shell,concrete,.26,.37);
  el(0,0,99,99,lin(12,-103,-21,96,'#26282a','#09090b','#030404','#060709','#111214'));
  ring(0,0,98,98,lin(0,-100,30,42,'#6d7072','#0a0b0c','#09090a'),2);
  ring(0,0,91,91,'#050507',.9);
  ring(0,0,76,76,'#242528',1);
  at(0,0,phase);
  for(let i=0;i<128;i++){
    c.rotate(TAU/128);
    box(-.4,90,.8,i%4===0?4:1.4,'#bfc2c635');
    if((i%64)<17 && i%4!==0)box(-1.32,81,2.71,6,'#aaaeb08c');
  }end();
  el(0,0,67,67,'#010101');ring(0,0,65,65,lin(-12,-64,20,62,'#818488','#161719','#333439'),1.8);
  el(0,0,60,60,rad(-7,-20,79,'#202125','#050607','#101114'));
  for(let i=0;i<10;i++){
    at(0,0,phase+TAU*i/10);
    fill('M-4 12L-11 58L-4 58L3 15Z',lin(-9,0,2,1,'#101114','#34363a','#040506'));end();
  }
  ring(0,0,48,48,'#050505',1.5);ring(0,0,40,40,'#303134',.75);
  el(0,0,21,21,'#050506');bolt(0,0,11,phase);
  ring(0,0,15,15,'#454648',1);end();end();
}
function arrow(t){
  const v=sin(t*2.31),phase=t*1.8;
  const dark='#040507',edge='#85898b',alu=lin(511,211,449,372,'#090a0b','#afb4b5','#f3f5f4','#363a3d','#08090b');
  const rim=lin(0,0,920,400,'#17191a','#484a4e','#08090a','#e2e6e8','#47494d');
  fog(597,470,694,166,'#000000fc',.475);fog(612,475,639,111,'#000000',.475);
  for(let [x,y,w] of [[134,310,136],[336,219,117],[654,599,136],[912,467,118]]){
    fog(x,y,w,45,'#000000',.22);
    fog(x,y,w*.73,26,'#000000',.22);
  }
  wheel(336,144,77,61,phase,true);
  wheel(912,382,87,65,phase,true);
  fill('M67 277L276 181L682 364L1031 587L862 696L456 507L280 388Z',dark);
  lacquer('M165 281L432 251L788 397L654 583L308 419Z','#090a0c','#303236');
  // Rear plane, curved returns, stanchions and slots
  strut('M146 248L136 98M190 237L193 81',15,'#484849');
  fill('M61 168L249 85L286 178L87 252Z','#060709');
  for(let i=2;i>=0;i--){
    at(i*7,i*24);
    lacquer('M17 77L224 0Q242 1 271 27L54 116Q23 105 17 77Z',lin(98,34,122,93,'#111317','#66696c','#1d1f22','#040506'),rim);
    line('M58 112L263 28','#070809',6);end();
  }
  lacquer('M17 74Q25 77 58 103L86 198L69 216Q11 171 17 74Z','#0a0a0c',rim);
  for(let i=0;i<4;i++)line('M26 '+(110+i*6)+'l27 17','#34353a',1.5);
  // Central spine and airbox
  fill('M180 210Q286 181 344 154L411 122L461 181L580 265L548 370L312 292Z',alu);
  const cover='M196 239C293 207 343 183 388 136Q400 115 431 119C499 124 469 193 506 217L601 304L471 325L323 274Z';
  fill(cover,lin(358,155,406,286,'#060709','#27292c','#070809','#111215','#020304'));
  line('M243 223Q342 190 388 136Q409 102 458 131',rim,2);
  fill('M381 174Q421 134 443 135Q476 141 473 175L464 203L406 190Z',lin(414,130,443,205,'#0a0a0d','#414446','#0b0b0e'));
  el(449,162,21,20,dark);ring(449,162,21,20,'#939597',1.6);
  strut('M432 121L430 108',6);strut('M413 108L449 108',7);
  // Coke-bottle waist, undercut radiators, carbon floor
  fill('M180 295L267 297Q451 272 607 357L654 401L568 472L459 468L298 368Z','#070709');
  const flank='M184 247C304 258 362 304 437 278Q528 259 612 339L578 406L496 431Q396 416 296 335L208 302Z';
  fill(flank,lin(405,268,376,386,[0,'#111215'],[.12,'#868a8d'],[.18,'#242629'],[.47,'#090a0c'],[.89,'#050507'],[1,'#202327']));
  cut(flank);fill('M209 222L339 231Q278 311 417 400L298 388L239 303Z',
    lin(243,251,312,358,'#5f0903','#ff4722','#ae1204','#310000','#090000'));
  fog(440+v*41,293,103,12,'#eeeff2bd',.18);end();
  lacquer('M492 362Q508 333 553 340L589 361L557 403L490 391Z','#020304','#26282b',2);
  line('M196 321L461 459L511 465L592 450','#414348',1.8);
  line('M222 332L460 463L524 469','#16171a',4);
  // Shell and open cockpit
  const tub='M366 271L472 201Q527 191 599 264L774 382L706 414L565 344Q471 315 366 271Z';
  fill(tub,lin(532,218,475,322,'#090a0b','#46484a','#f5f6f4','#35373a','#151619','#060608'));
  el(527,256,93,40,'#040405',.34);
  at(514,217,-.06,.38);helmet(v);end();
  const bar='M411 250Q478 178 561 201Q605 209 619 246L644 308';
  strut(bar,11,'#dbdfe1');line('M412 249Q495 167 574 205','#b5b6b7',2.3);
  line('M615 234L541 284L487 287','#0e1012',6);
  line('M615 232L542 282L487 285','#66686c',1.5);
  strut('M597 319L562 316L553 299M651 281L691 260',4);
  for(let [x,y] of [[549,295],[700,255]])el(x,y,23,7,lin(x,y-8,x,y+8,'#f6f5f4','#47494a','#050606'),.26);
  // Upper and lower wishbones
  for(const p of ['M677 363L922 365L842 454','M710 408L926 403L849 469','M645 357L916 392',
    'M686 358L630 489L842 453','M689 417L639 543L844 493','M719 371L641 525']){
    strut(p,11,'#67696a');
  }
  // Wing and its two end plates
  for(let i=0;i<4;i++){
    at(0,-i*14);
    const foil='M754 677L917 603Q964 592 985 568L1101 512L1166 548L1041 620Q986 665 945 670L822 743Z';
    fill(foil,lin(908,602,936,656,'#020204','#252629','#050506','#16171a'));
    line('M822 742L941 669Q996 657 1040 619L1164 548',i===3?edge:'#404245',2.4);
    line('M821 739L944 666L1008 637','#000',2);end();
  }
  lacquer('M1092 512L1102 455Q1122 453 1167 492L1175 550L1159 554Z',dark,rim);
  lacquer('M746 654L765 589Q798 601 828 650L830 739L815 742Q777 722 746 654Z',
    lin(796,613,756,706,'#1c1d20','#070809','#111114'),rim);
  line('M760 654Q793 650 823 694','#030304',5);
  // Tapered nose with moving grazing reflection
  const nose='M577 291Q633 272 686 310L1005 569Q1021 586 995 601Q979 610 957 594L567 353Z';
  fill(nose,lin(791,378,726,463,[0,'#070809'],[.29,'#2c2e31'],[.49,'#9da0a1'],[.56,'#fff'],[.61,'#888b8d'],[.79,'#242729'],[1,'#030406']));
  cut(nose);fog(858+58*v,467+44*v,124,21,'#ffffffe8',.644);
  line('M654 277L1042 601','#090a0c',12);
  line('M670 405L738 333M695 423L772 350M894 550L932 510','#05050671',1.6);
  fill('M726 353L785 395L768 398L739 380Z','#bc1b0c');
  fill('M953 527L1023 587L979 601L947 577Q985 594 953 527Z','#0b0d0f');end();
  line('M649 299L1001 568','#9ca0a1',1.2);
  // Fairing seams, deep sill and the tiny push-rod catches
  line('M385 374Q444 408 495 412L548 407','#030305',7);
  line('M387 372Q445 406 495 410L548 405','#323438',1.2);
  for(let n=0;n<8;n++){
    at(326+n*9,249+n*3.8,.27);
    line('M0 0L13 -11','#060708',4);line('M2 0L14 -10','#42444a',.85);end();
  }
  for(let [x,y] of [[679,367],[691,415],[870,462],[744,364],[815,677],[809,661],[1156,530],[442,278]])bolt(x,y,2.9);
  wheel(134,228,82,77,phase);wheel(654,506,95,71,phase);
  glint(525,192,21,.35,'#ff532a');glint(588,213,11,.41);
}
function gallery(t){
  const u=t/3.15,whip=pow(u,8),scan=(t-.6)*136;
  const shift=sin(t*1.42)*23;
  box(0,0,900,1600,'#050506');
  c.save();c.transform(1,.144,0,1,0,569-22*u);
  box(-50,-950,1100,950,lin(25,-729,707,10,'#000102','#07080a','#151618'));
  box(-50,0,1100,1200,lin(50,-71,354,926,'#121315','#0d0e0e','#040406'));
  for(let i=-5;i<=15;i++){
    let x=i*169+scan-89;
    // On the wall, the fan narrows toward the source. On the floor its projection spreads.
    c.save();c.translate(x,0);
    const stops=[[0,'#00000000'],[.22,'#b5b5af26'],[.47,'#e1e2dc88'],[.57,'#e1e2dc80'],[.85,'#b0b2ae26'],[1,'#00000000']];
    opacity(.037,'screen');c.transform(1,0,-.326,1,0,0);
    const light=lin(0,-815,0,0,'#f2f1ec','#d2d1d0','#9fa1a2');
    for(let k=1;k<=18;k++){
      let b=k*2.94;
      c.beginPath();c.moveTo(-b,0);c.lineTo(-b*.091,-815);
      c.lineTo(b*.091,-815);c.lineTo(b,0);c.closePath();
      c.fillStyle=light;c.fill();
    }end();
    opacity(.43,'screen');c.transform(1,0,-1.33,1,0,0);
    box(-60,0,120,1160,lin(-60,0,60,0,...stops));end();end();
  }
  for(let j of [-18,-14,-7,-3,1])box(-30,j,1100,1.8,j===-14||j===-3?'#b0b0b034':'#000000ad');
  box(-20,-1000,1100,2100,lin(-50,-175,861,133,'#030406f8','#02030515','#0203044a'));
  end();
  surface('M0 0H900V1600H0Z',concrete,.87,1.12);
  surface('M0 0H900V1600H0Z',concrete,.37,3.41,.01);
  const scale=.65+.087*u+.31*whip;
  at(454-34*u+4*shift*.1,813+20*u+71*whip,-.035+.061*u,scale);
  c.translate(-592,-363);arrow(t);
  // Negative fill alternates as the chassis travels through the slits.
  const x=scan*2.6;
  for(let k=-5;k<10;k++){
    let a=62+435*k+x;
    c.save();c.transform(1,0,-1.03,1,a,0);
    box(-145,-1250,290,3200,lin(-145,0,145,0,'#0000','#00000046','#00000092','#00000042','#0000'));end();
  }
  end();
  fog(662+shift,488,360,426,'#b5c1c70a');
}
