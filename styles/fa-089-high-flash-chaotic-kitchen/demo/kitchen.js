"use strict";
function createKitchen(studio) {
  const { PI,TAU,sin,cos,sqrt,abs,floor,max,min,pow,exp,
    ball,box,curve,disc,fb,generator,grid,group,lathe,mix,noise,paint,pick,rand,ring,shade,signed,smooth,start,tube,
    random,sealPalette } = studio;
  const oak=paint('ac6230','wood',.11,.09),walnut=paint('683317','wood',.09,.074,1),
  board=paint('cc8643','wood',.15,.078),white=paint('ede6d5','tile',.82,.013),
  grout=paint('918779','stone',.07,.14),onyx=paint('181915','',.27,.036),
  metal=paint('c4c4b8','steel',1.7,.024),silver=paint('f3ede1','steel',1.87,.011),
  glass=paint('837a5a','glass',1.65,.015),bottle=paint('344d26','glass',1.62,.012),
  teal=paint('147c72','',1.23,.014),jade=paint('104740','',1.12,.014),turq=paint('77beb1','',.84,.019),
  milk=paint('f6e3c6','',1.32,.009),navy=paint('18375b','',.89,.018),
  berry=paint('a21223','',.88,.027),gold=paint('c77b22','steel',1.17,.05),
  bluecloth=paint('26416a','plaid',.035,.135),redcloth=paint('c01826','cloth',.028,.129),
  crimson=paint('aa1928','plaid',.049,.125),granite=paint('beaa94','stone',.13,.19),
  bakepan=paint('49372e','char',.43,.2),iron=paint('222124','char',.39,.135),
  flour=paint('f0e6d1','flour',.028,.22),dough=paint('e6ba7e','dough',.08,.106),
  bun=paint('df953e','bake',.23,.14),sesame=paint('f9da98','',.18,.07),
  bread=paint('c28638','toast',.16,.19),crust=paint('a54b12','crust',.18,.18),burn=paint('733714','crust',.08,.23,.15),
  butter=paint('ffc84a','butter',.56,.032),cream=paint('ffdc79','butter',.42,.027),
  liquid=paint('f6ac16','honey',1.34,.033),foam=paint('ffdc86','foam',.75,.033),
  red=paint('d01b09','tomato',1.13,.024),scarlet=paint('ed3911','tomato',.98,.019),
  sauce=paint('b31b04','sauce',1.03,.09),juice=paint('e32a04','sauce',1.62,.037),
  pips=paint('ebb349','honey',.88,.046),inside=paint('972003','honey',1.09,.046),
  green=paint('468324','leaf',.35,.059),darkgreen=paint('205611','leaf',.35,.08),
  stem=paint('9cab39','leaf',.23,.08),jam=paint('730b1b','honey',1.23,.047),
  orange=paint('ea8410','honey',.97,.061);
  sealPalette();
  function scatter(n,x,y,a,b,fn){
   for(let i=0;i<n;i++){let t=rand(0,TAU),r=sqrt(random());fn(x+r*a*cos(t),y+r*b*sin(t),r)}
  }
  function crumbs(x,y,a,b,z,n,type){
   scatter(n,x,y,a,b,(u,v)=>{
    let r=.6+pow(random(),4)*(type===flour?5:7);
    ball(type||pick([crust,bun,burn]),u,v,z+r*.21,r,r*rand(.4,1.4),r*.74,6,.19)
   })
  }
  function textile(id,x,y,z,angle,w,l){
   group(x,y,z,angle,0,0,()=>{
    function warp(a,b){
     let crease=sin(a*.023+.66*sin(b*.021));
     return 5+5*crease+3*sin(a*.063+b*.018)+18*pow(.5+.5*cos(a*.037+sin(b*.012)),7)*(.55+.45*sin(.023*b))+noise(a*.044,b*.029)*3
    }
    grid(id,156,135,(u,v)=>{
     let a=(u-.5)*w,b=(v-.5)*l;
     return [a+sin(.034*b)*3,b+sin(.036*a)*4,warp(a,b)]
    });
    for(let side of [-1,1])for(let i of [3,7]){
     curve(id,160,t=>{let a=(w/2-i)*side,b=(t-.5)*l;return [a+3*sin(.034*b),b+sin(.036*a)*4,warp(a,b)+.4,1.2]},5)
    }
   })
  }
  function jar(x,y,z,r,h,color,lid=metal){
   group(x,y,z,0,0,0,()=>{
    lathe(glass,[[0,0],[r*.9,0],[r,6],[r,h*.78],[r*.94,h*.83],[r*.8,h*.86],[r*.8,h],[0,h]],44);
    lathe(color,[[r+1,11],[r+1,h*.69],[r*.97,h*.73],[0,h*.74]],44);
    for(let i of [6,h*.72,h*.77])ring(glass,0,0,i,r,2.5,48);
    disc(lid,0,0,h-9,r*.87,16,48);ring(lid,0,0,h+5,r*.84,3,48)
   })
  }
  function pot(x,y,z,r,h){
   group(x,y,z,.15,0,0,()=>{
    lathe(metal,[[0,0],[r-11,0],[r,11],[r,h],[r+4,h+4],[r+3,h+9],[0,h+9]],94);
    ring(silver,0,0,h,r,5);ring(onyx,0,0,h+6,r,3);
    lathe(silver,[[r,h+8],[r-12,h+18],[r*.58,h+30],[0,h+32]]);
    disc(onyx,0,0,h+32,21,18);ball(onyx,0,0,h+52,36,36,17);
    for(let s of [-1,1]){
     curve(metal,26,t=>[s*(r-8+sin(PI*t)*69),cos(PI*t)*59,h-38+sin(t*PI)*17,9],12);
     curve(onyx,16,t=>[s*(r-8+69*sin(PI*(.27+t*.46))),59*cos(PI*(.27+t*.46)),h-38+17*sin(PI*(.27+t*.46)),13],12)
    }
   })
  }
  function room(){
   // Recessed cabinet doors below a tiled splashback, two narrow ledges.
   box(granite,0,0,-22,2200,2700,44);
   box(grout,0,963,390,2450,24,1040);
   for(let j=0;j<7;j++)for(let i=-4;i<=4;i++)
    box(white,256*i+((j%2)*112),948,65+j*130,253,18,127,6,2);
   for(let i=-2;i<=2;i++){
    let x=i*287;box(jade,x,846,86,284,188,171,5);
    box(teal,x,747,87,277,11,152,4);
    box(jade,x,739,85,241,8,119,4);
    ball(gold,x+96,719,111,12,16,12)
   }
   box(walnut,0,835,182,1370,249,24,5);
   box(oak,0,830,451,1370,220,25,4);
   for(let i=-4;i<=4;i++){
    let x=i*119+rand(-7,7);
    jar(x,rand(785,853),194,rand(40,57),rand(104,232),pick([bottle,walnut,berry,glass,oak]),pick([gold,metal,onyx]));
    jar(x,820,464,49,rand(115,210),bottle,gold)
   }
  }
  function cuttingBoard(x,y,z,w,l,angle){
   group(x,y,z,angle,0,0,()=>{
    box(walnut,0,0,13,w,l,25,10);
    box(board,0,0,24,w-2,l-2,17,7);
    for(let i=0;i<27;i++){
     let a=rand(-.32,.32)*w,b=rand(-.36,.36)*l,dx=rand(-82,82);
     tube(oak,[[a,b,32.5,.14],[a+dx,b+34,32.5,.7],[a+dx*1.4,b+57,32.5,.13]],4)
    }
   })
  }
  function dish(x,y,z,r,id,edge){
   group(x,y,z,0,0,0,()=>{
    lathe(id,[[0,1],[r*.59,1],[r*.68,4],[r*.81,14],[r*.91,32],[r-3,47],[r,51],[r-1,55],[r-6,57],[r-16,56],[r*.89,44],[r*.78,24],[r*.71,19],[0,19]],136);
    ring(edge,0,0,55,r-5,3.2,140);
    ring(edge,0,0,50,r-34,1.9,130);ring(edge,0,0,25,r*.782,1.7,130)
   })
  }
  function whisk(x,y,z,a){
   group(x,y,z,a,.093,0,()=>{
    group(0,0,0,0,PI/2,0,()=>{
     lathe(metal,[[0,0],[15,0],[18,9],[18,236],[17,247],[0,250]],36);
     for(let i of [10,15,21,232,237])ring(silver,0,0,i,18,1.7,36)
    });
    for(let k=0;k<7;k++){
     let a=PI*k/7;
     curve(silver,55,t=>{
      let r=sin(TAU*t)*44*(.66+.45*sin(t*PI));
      return [cos(a)*r,sin(t*PI)*227,sin(a)*r,1.9]
     },6)
    }
   })
  }
  function bowl(tipping=false){
   group(tipping?39:79,62,tipping?320:252,-.87,tipping?.69:1.48,0,()=>{
    const p=[[0,-236],[104,-236],[111,-230],[112,-221],[119,-217],[139,-208],[154,-194],[170,-175],[185,-149],[197,-116],[205,-83],[210,-48],[213,-18],[215,-12],[216,-4],[212,1],[205,1],[201,-5],[198,-37],[194,-74],[185,-116],[174,-144],[158,-169],[138,-187],[115,-200],[82,-208],[0,-209]];
    lathe((u,v,i,j)=>j<=3?milk:j<14?teal:j<18?milk:turq,p,132);
    for(let [r,z,t] of [[213,-13,4],[212,-23,1.9],[210,-35,1.4],[112,-220,3]])ring(milk,0,0,z,r,t,132);
    ring(jade,0,0,-2,214,1.7,140);
    if(tipping){
     doughFold(-21,-11,-38,.24,167,153,87);
     doughFold(37,-57,-5,-.26,107,104,52);
     crumbs(0,0,152,152,4,111,flour)
    }
    // Flour flecks cling to the glazed inside wall, just above the pooled dough.
    let flecks=generator(70);
    for(let k=0;k<85;k++){
     let a=4.24+flecks()*1.73,z=-114+flecks()*77,r=184+(z+116)*.16;
     ball(flour,r*cos(a),r*sin(a),z,.5+flecks()*2,.5+flecks()*2,.6+flecks()*2.7,6)
    }
   })
  }
  function flourDrift(x,y,z,a,b){
   grid(flour,120,34,(u,v)=>{
    let t=u*TAU,k=v*(.88+.085*sin(t*5)+.059*cos(9*t)+.035*sin(t*22));
    let dx=k*a*cos(t),dy=k*b*sin(t);
    return [x+dx,y+dy,z+.7+pow(1-v,1.6)*(16+19*fb(dx*.036,dy*.036))+2.7*noise(dx*.18,dy*.18)]
   })
  }
  function doughFold(x,y,z,angle,w,l,h){
   group(x,y,z,angle,0,0,()=>{
    grid(dough,108,48,(u,v)=>{
     let a=u*TAU,b=(v-.5)*PI,p=signed(cos(b),.77),dx=w*p*cos(a),dy=l*p*sin(a);
     let fold=.08*sin(4*a+b*2)+.045*cos(a*7-3*b)+.022*sin(11*a+b*4);
     let ridges=7*sin(3*a+b)*p-8*pow(.5+.5*sin(7*a+b*2),9)*p;
     return [dx*(1+fold*p),dy*(1+fold*p),h*sin(b)+ridges+8*(fb(dx*.052,dy*.052)-.5)]
    })
   })
  }
  function breadRoll(x,y,z,angle,s){
   group(x,y,z,angle,0,0,()=>{
    ball(bun,0,0,34*s,101*s,74*s,56*s,48,.036);
    for(let i=0;i<4;i++){
     group((i-1.5)*39*s,0,51*s,-.32,0,(i-1.5)*.21,()=>{
      ball(bun,0,0,0,32*s,(73-abs(i-1.5)*8)*s,(69-abs(i-1.5)*13)*s,30,.046)
     })
    }
    for(let j=0;j<35;j++){
     let i=floor(rand(0,4)),u=rand(-16,16),v=rand(-38,38);
     let a=(i-1.5)*39+u+.32*v,b=51+(69-abs(i-1.5)*13)*sqrt(max(.1,1-(u/32)**2-(v/65)**2));
     ball(sesame,a*s,v*s,b*s,3.6,1.8,1.6,6)
    }
   })
  }
  function baking(done,tipping=false){
   start(.534,833,177);
   room();pot(-360,499,0,162,222);
   textile(bluecloth,388,100,8,.1,502,1850);
   textile(crimson,-241,-742,7,-.2,1100,562);
   cuttingBoard(-101,-82,7,873,874,-.175);
   whisk(70,-612,68,1.31);
   if(!done)group(-331,8,97,-.18,0,0,()=>{
    group(0,0,0,0,PI/2,0,()=>{
     lathe(board,[[0,-348],[17,-348],[24,-333],[18,-233],[50,-226],[55,-220],[55,213],[49,219],[19,224],[23,335],[17,345],[0,345]]);
     ring(oak,0,0,204,55,2)
    })
   });
   if(!done){
    bowl(tipping);
    flourDrift(-41,-132,40,361,254);flourDrift(-212,-207,42,133,154);
    crumbs(-40,-136,345,259,45,980,flour);
    crumbs(82,-293,258,124,43,300,flour);
    if(tipping)return shade();
    doughFold(2,-12,104,-.47,113,146,64);
    doughFold(-73,-147,103,-.43,189,112,81);
    doughFold(-143,-89,112,-.55,123,73,72);
    doughFold(64,-217,74,.35,102,61,35);
    for(let i=0;i<14;i++){
     let a=rand(-PI,0),r=rand(201,285);
     ball(dough,-68+r*cos(a),-124+r*.69*sin(a),57,rand(7,22),rand(6,17),rand(5,15),12,.19)
    }
   }else{
    group(4,15,48,.24,0,0,()=>{
     box(iron,0,0,6,714,887,14,7);
     box(bakepan,0,0,14,694,874,11,5);
     for(let s of [-1,1]){
      box(iron,345*s,0,37,16,886,69,7);
      box(metal,345*s,0,69,18,878,7,3);
      box(iron,0,s*434,37,682,15,68,7);
      box(metal,0,s*434,69,695,17,9,4)
     }
     crumbs(0,0,328,403,23,444);
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)breadRoll(207*i+rand(-9,9),j*245+rand(-20,20),30,rand(-.45,.42),rand(.97,1.18))
    })
   }
   return shade()
  }
  function basil(x,y,z,w,a,tilt=0){
   group(x,y,z,a,tilt,rand(-.3,.3),()=>{
    function shape(u,t){
     let b=sin(t*PI);
     return [u*w*pow(max(b,0),.72)*(.94+.05*sin(38*t)),w*2.8*t,w*(.55*b-.29*abs(u)*b+.073*cos(5*PI*t+u)*u-.09*t)]
    }
    grid(pick([darkgreen,green]),16,26,(u,v)=>shape(2*u-1,v));
    curve(stem,18,t=>[...shape(0,t),(.04-.033*t)*w],5);
    for(let i=1;i<=4;i++)for(let s of [-1,1]){
     curve(green,6,t=>[...shape(t*.86*s,.135*i+.23*t),w*.019*(1-.74*t)],4)
    }
   })
  }
  function cherry(x,y,z,r,cut,ang=0,pitch=0){
   group(x,y,z,ang,pitch,0,()=>{
    if(cut){
     grid(scarlet,54,16,(u,v)=>{
      let t=u*TAU,a=(v-1)*PI/2,b=r*cos(a)*(1+.024*sin(5*t)+.04*sin(2*t));
      return [b*cos(t),b*sin(t),r*.92*sin(a)]
     });
     disc(red,0,0,-2,r*.989,2,66);ring(scarlet,0,0,0,r*.963,r*.042,62);
     ball(scarlet,0,0,0,r*.23,r*.27,3);
     for(let k of [0,1,2])group(0,0,0,k*TAU/3,0,0,()=>{
      ball(inside,0,r*.51,.7,r*.458,r*.268,2.4,24,.069);
      for(let i=-2;i<=2;i++){
       let a=i*.47;
       group(r*.334*sin(a),r*(.33+.178*cos(a)),3,-a,0,0,()=>ball(pips,0,0,0,r*.042,r*.088,1.5,10))
      }
     })
    }else{
     ball(pick([red,scarlet]),0,0,0,r,r*.97,r*1.08,40,.018);
     for(let i=0;i<5;i++){
      let a=i*TAU/5;
      group(0,0,r*1.06,a,.05,0,()=>ball(darkgreen,0,r*.24,-2,r*.088,r*.39,3,12,.12))
     }
     tube(green,[[0,0,r,3],[-3,1,r*1.34,2.3],[1,1,r*1.49,.6]])
    }
   })
  }
  function puddle(id,x,y,z,w,h,thick,n=3){
   grid(id,92,26,(u,v)=>{
    let a=u*TAU,b=v*(.937+.092*sin(n*a)+.068*cos(5*a)+.046*sin(a*11)+.015*sin(24*a));
    let dx=w*cos(a)*b,dy=h*sin(a)*b;
    return [x+dx,y+dy,z+thick*(1-pow(v,10))*(.85+.3*noise(.068*dx,.068*dy))]
   })
  }
  function hotButter(){
   group(-82,-76,92,-.26,0,0,()=>{
    puddle(liquid,0,0,1,162,143,9);
    puddle(foam,10,-7,8,148,124,7);
    for(let i=0;i<285;i++){
     let a=rand(0,TAU),d=rand(.62,1.17),r=rand(2,5)+pow(random(),4)*9;
     let x=129*cos(a)*d,y=109*sin(a)*d;
     let id=pick([liquid,foam,foam,cream]);
     ball(id,x,y,11,r,r,r*.74,10);
     if(i%3===0)ring(foam,x,y,13,r,.98,12)
    }
    box(butter,0,0,35,165,112,49,12,6);
    box(cream,-3,2,54,159,106,13,6,5);
    for(let i=0;i<7;i++){
     let x=rand(-76,76);ball(butter,x,-54,32,rand(3,9),4,18,12)
    }
   })
  }
  function gnocchi(x,y,z,a){
   group(x,y,z,a,rand(-.25,.25),rand(-.27,.26),()=>{
    grid(bun,42,40,(u,v)=>{
     let t=TAU*u,b=PI*(v-.5),r=signed(cos(b),.65)*(1-.115*pow(.5+.5*cos(48*v+sin(t)),3));
     return [r*34*cos(t),signed(sin(b),.77)*51,r*26*sin(t)]
    })
   })
  }
  function hob(){
   room();textile(crimson,-379,-70,4,-.09,316,2033);
   box(metal,117,-42,13,793,1370,29,13);
   for(let [x,y,r] of [[-5,2,263],[90,531,161],[25,-517,141]]){
    disc(onyx,x,y,27,r,16);ring(iron,x,y,43,r-14,10);
    disc(iron,x,y,40,r*.61,16);
    for(let k=0;k<4;k++)group(x,y,51,k*PI/2+.25,0,0,()=>box(iron,0,r*.74,0,24,r,54,8))
   }
   pot(316,565,53,193,203);
   cherry(-324,362,92,63,true,1.2,.28);
   cherry(-228,465,98,57,false);
   basil(-239,342,54,37,-.33,.17);
   jar(-107,670,27,82,222,bottle,gold);
   jar(-318,694,27,68,181,berry,metal);
   for(let k=0;k<4;k++){
    let x=k*137-164;disc(onyx,x,-590,26,48,55);disc(metal,x,-590,82,45,6);box(onyx,x,-592,91,19,73,22,6)
   }
  }
  function pan(served){
   start(.888,809,317);
   hob();
   group(0,0,0,0,0,0,()=>{
    lathe(iron,[[0,68],[289,68],[312,78],[338,111],[358,165],[359,178],[352,180],[346,176],[337,144],[321,118],[297,92],[0,92]],160);
    ring(metal,0,0,178,355,4.4,164);
    ring(iron,0,0,170,348,3,164);
    group(0,0,0,-.72,.08,0,()=>{
     box(metal,0,382,118,80,127,28,11);
     box(onyx,0,560,125,83,317,51,25);
     box(silver,0,427,127,84,46,52,15);
     for(let x of [-32,32])ball(metal,x,332,119,12,9,13)
    });
    group(-45,-338,161,-.27,0,0,()=>{
     curve(iron,34,t=>[113*cos(PI*t),-102*sin(t*PI)+10,11*sin(PI*t),18],14)
    });
    grid(sauce,174,65,(u,v)=>{
     let a=u*TAU,r=317*v,x=r*cos(a),y=r*sin(a);
     return [x,y,95+noise(.041*x,.041*y)*9+noise(.12*x,.12*y)*3+v**6*12]
    });
    scatter(267,0,0,306,300,(x,y)=>{
     let r=rand(1.5,10);ball(pick([juice,red,inside,liquid]),x,y,101,r,r*.88,r*.67,8,.06)
    });
    for(let i=0;i<22;i++){
     let a=(i+.31*sin(i*8))*TAU/22,d=rand(223,273),x=d*cos(a),y=d*sin(a),r=rand(32,56);
     cherry(x,y,rand(109,138),r,i%3!==0,a+rand(-1,1),rand(.05,.46))
    }
    for(let i=0;i<14;i++){
     let a=rand(0,TAU);
     basil(258*cos(a),258*sin(a),155,rand(14,29),a+rand(-2.7,2.7),.23)
    }
    if(served){
     for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      if(i*i+j*j>6)continue;
      gnocchi(84*i+rand(-14,14),j*79+rand(-8,8),132+rand(0,19),rand(-2,2))
     }
     for(let k=0;k<6;k++)basil(15,-22,184,rand(26,38),k*1.09,.19);
     scatter(240,0,0,247,231,(x,y)=>ball(sesame,x,y,166,rand(2,8),rand(.9,2),1.5,6))
    }else{
     hotButter();
     for(let i=0;i<8;i++)cherry(rand(93,189),rand(-131,114),132,rand(32,58),i%2,rand(0,6),rand(-.21,.53));
     basil(91,-100,193,34,-.94,.09);basil(92,-105,194,30,2.18,.16);
     basil(-120,76,164,27,.52,.32)
    }
   });
   return shade()
  }
  // The torn meniscus, jets and suspended tomato halves share the same local gravity.
  function splash(){
   start(.888,809,141);
   group(0,114,122,0,0,0,()=>{
    function lip(u,t){
     const a=PI*(u*1.22-.12),w=smooth(min(u,1-u)*9);
     const peak=pow(.5+.5*sin(9*a+1.8*sin(5*a)),4);
     let r=108+w*(t*120+18*sin(a*7+t)*t+22*t*t*cos(5*a)+10*noise(20*u,t*7));
     let h=(72+142*peak+32*sin(a*5)+15*cos(22*a)+24*noise(33*a,2))*w;
     let drift=t*t*(10*sin(7*a)+6*cos(13*a));
     return [r*cos(a)+drift,r*.72*sin(a),t*h+w*(24*sin(PI*t)+5*noise(31*u,9*t))]
    }
    grid(juice,280,52,lip);
    curve(scarlet,288,u=>[...lip(u,1),.38+smooth(min(u,1-u)*8)*(2.1+3.3*noise(54*u,4))],10);
    for(let i=0;i<14;i++){
     let a=rand(-.24,3.46),r=rand(135,356),h=rand(144,485),x=r*cos(a),y=r*.68*sin(a);
     curve(pick([red,scarlet,juice]),34,t=>{
      let w=.28+.72*t;
      return [x*w+12*sin(6*t+a),y*w,h*t*(1.55-.55*t),rand(.88,1.12)*(1.7+17*(1-t)**2+3*pow(t,14))]
     },9);
     ball(red,x+12*sin(6+a),y,h,5.5,6,9,12);
    }
    for(let i=0;i<94;i++){
     let a=rand(-.18,3.4),r=rand(140,380),w=rand(1.6,8.5);
     ball(pick([scarlet,juice,red]),r*cos(a),r*.59*sin(a),rand(140,495),w,w,rand(1,2.35)*w,10,.09)
    }
    cherry(-166,129,291,54,true,-.33,.65);
    cherry(152,123,385,62,false,1,.43);
    cherry(230,83,205,37,true,2.13,.32);
    basil(-57,194,399,38,-.81,.61);
    basil(-209,30,137,33,2.12,.34)
   });
   return shade(true)
  }
  function loafXY(a,r){
   let c=signed(cos(a),.43),s=signed(sin(a),.43);
   let rim=1+r*(.017*sin(9*a)+.012*cos(15*a)+.006*cos(27*a));
   let l=1-.079*exp(-((s-.47)**2)*58)+.095*exp(-((s-.78)**2)*25);
   return [264*c*r*l*rim,223*s*r*rim+15*r*(1-abs(c))*s]
  }
  function toast(over){
   grid((u,v)=>v<.28?burn:v<.44?crust:over?burn:v<.51?bun:bread,200,48,(u,v)=>{
    let a=u*TAU;
    let r=v<.28?.965+.034*sin(v*PI/.34):.98*(1-v)/.72;
    let [x,y]=loafXY(a,r),h=min(1,v/.28);
    let z=46+h*103+5.2*sin(h*PI)-4.1*smooth((v-.28)*19);
    return [x+2*sin(13*h+3*a)*r,y+1.5*sin(18*h+4*a)*r,z+6*(fb(x*.13,y*.13)-.5)+r*2*sin(a*7)]
   });
   // Irregular blistering and deep open cells around the crumb.
   scatter(1020,0,0,251,211,(x,y,r)=>{
    let a=rand(1,3.9);
    if(r>.74||random()<.3)ball(pick([over?burn:bread,crust,bun]),x,y,rand(142,145),a*rand(.7,1.7),a,a*.78,6,.18)
   });
   for(let i=0;i<520;i++){
    let a=rand(PI,TAU),[x,y]=loafXY(a,rand(.985,1.003)),r=rand(1,4);
    ball(pick([burn,bun,crust]),x,y,rand(55,143),r,r,rand(.4,2.3)*r,6,.09)
   }
  }
  function pillow(id,x,y,z,a,b,c,p,q,divots=false){
   grid(id,112,50,(u,v)=>{
    let ang=u*TAU,t=(v-.5)*PI,r=signed(cos(t),q);
    let dx=signed(cos(ang),p)*r,dy=signed(sin(ang),p)*r,dz=signed(sin(t),q);
    let hollow=0;
    if(divots){
     for(let k=-1;k<=1;k++)hollow+=exp(-54*(dx-k*.57)**2-17*(dz-.12)**2)
    }
    let w=1+.008*sin(9*ang)*r+.007*sin(12*t);
    return [x+a*dx*w,y+b*dy*w+15*hollow,z+c*dz*w]
   })
  }
  function butterSofa(){
   group(0,18,154,0,0,0,()=>{
    // Cast butter plinth. The radiused lip and notches catch the frontal flash.
    pillow(butter,0,-4,24,189,107,29,.35,.48);
    box(butter,0,0,48,358,185,53,23,7);
    group(0,78,108,0,-.12,0,()=>{
     pillow(butter,0,3,13,180,41,100,.44,.46);
     pillow(cream,0,-17,31,167,39,79,.41,.54,true);
     for(let i=-1;i<=1;i++){
      ball(butter,95*i,-44,40,8,6,8,20);
      for(let s of [-1,1])curve(butter,10,t=>[95*i+s*(7+19*t),-53-2*t,39+26*t,1.35*(1-t)+.2],6)
     }
    });
    for(let s of [-1,1]){
     group(65*s,-30,79,-s*.015,0,s*.013,()=>{
      pillow(cream,0,0,0,64,83,29,.37,.56);
      curve(butter,44,t=>[t*114-57,-82+5*pow(2*t-1,6),-3+1.3*sin(PI*t),1.45],7)
     });
     group(163*s,-7,87,0,0,0,()=>{
      pillow(butter,-s*4,0,-6,35,110,61,.52,.55);
      group(s*5,-1,41,0,PI/2,0,()=>{
       lathe(cream,[[0,-93],[30,-93],[40,-88],[45,-75],[46,85],[45,103],[41,111],[33,117],[21,119],[0,118]],74,.012);
       ring(butter,0,0,116,34,2.8);
       curve(butter,72,t=>{
        let a=s*t*PI*2.49,r=28-24*t;
        return [r*cos(a),r*sin(a),119+sin(t*PI),2.2]
       },8)
      });
      for(let j of [-1,0,1])tube(butter,[[-24*s,j*27,78,.5],[-4*s,j*27+6,87,1.4],[21*s,j*27+12,84,.45]],6)
     })
    }
    for(let i=0;i<18;i++){
     let x=rand(-151,147),z=rand(10,37);
     tube(liquid,[[x,-109,z,.22],[x+5,-110,z+5,.78],[x+rand(8,19),-110,z+12,.12]],5)
    }
    for(let [x,r,len] of [[-166,8,44],[-112,10,53],[-89,4,25],[44,8,46],[115,11,54],[158,7,71]]){
     curve(butter,21,t=>[x+cos(5*t)*2,-110+4*cos(t*PI),len*(1-t),r*(.94+.28*cos(TAU*t))],12);
     ball(liquid,x,-117,3,1.74*r,2.3*r,7)
    }
   })
  }
  function melt(){
   puddle(liquid,-6,-15,144,229,169,9,4);
   puddle(butter,28,-26,149,196,136,7);
   for(let [a,w,h] of [[4.28,16,104],[4.55,8,51],[4.78,20,110],[4.91,9,71],[5.57,14,96],[5.79,7,63],[3.46,12,68],[6.12,10,108]]){
    let [x,y]=loafXY(a,1);
    let qx=x*1.005,qy=y*1.005-3;
    grid(butter,30,53,(u,v)=>{
     let bend=smooth((v-.49)/.16),down=smooth((v-.55)/.45);
     let k=.46+.54*(1-(1-min(v/.64,1))**1.55);
     let angle=u*TAU,phi=1.571*bend,spread=w*(.88+.33*cos(16*v+a)+.20*sin(26*v));
     let width=mix(w*(2.2-.62*v)+.5*spread,spread*.7+2.3,bend);
     let depth=mix(6+.13*w+1.7*sin(v*22),w*.65+1,bend);
     let lateral=cos(angle)*width+sin(11*v+7*a)*(1-down)*6;
     let normal=sin(angle)*depth;
     let norm=Math.hypot(qx,qy),dx=qx/norm,dy=qy/norm;
     let f=sin(phi)*normal+3*sin(PI*down);
     return [qx*k+f*dx-lateral*dy,qy*k+f*dy+lateral*dx,151+cos(phi)*normal-h*down+2*sin(14*v+a)]
    });
    ball(butter,qx,qy,152-h,w*1.04,w,w,24);
    if(h>94)puddle(liquid,x,y,46,w*2.5,w*1.9,6)
   }
   for(let k=0;k<98;k++){
    let a=rand(0,TAU),[x,y]=loafXY(a,rand(.72,.93)),r=rand(1.4,5.2);
    ball(liquid,x,y,146,r,1.34*r,.8*r,10)
   }
  }
  function raspberry(x,y,z,r){
   group(x,y,z,rand(0,6),rand(-.9,.6),0,()=>{
    ball(jam,0,0,0,r*.89,r*.87,r*.97);
    for(let j=0;j<5;j++){
     let t=(j-1.9)*.55,k=cos(t);
     for(let i=0;i<10*k;i++){
      let a=i*TAU/Math.ceil(10*k)+j*.37;
      ball(pick([berry,berry,jam]),cos(a)*r*k,sin(a)*r*k,r*sin(t)*1.2,r*.31,r*.32,r*.35,10,.04)
     }
    }
   })
  }
  function preserveJar(x,y,z){
   group(x,y,z,0,0,0,()=>{
    lathe(glass,[[0,0],[91,0],[98,7],[98,136],[89,157],[85,159],[85,184],[77,184],[77,149],[0,111]],84);
    lathe(jam,[[97,11],[100,17],[100,115],[98,133],[76,141],[0,138]],84);
    for(let h of [8,18,154,166,175,183])ring(glass,0,0,h,h<140?97:86,4);
    scatter(68,0,0,72,74,(a,b)=>ball(jam,a,b,139,rand(5,17),rand(6,15),rand(2,14),12,.15));
    group(-20,5,133,0,-.19,.59,()=>{
     box(silver,0,0,138,22,7,305,3);
     ball(silver,0,0,283,20,4,53,24)
    })
   })
  }
  function breakfast(done,onlyProp=false){
   start(.657,889,138);
   if(!onlyProp){
    room();
    for(let i=-4;i<=4;i++)box(oak,i*161,0,3,160,1930,9,3);
    textile(redcloth,-56,-228,11,.07,946,1326);
    cuttingBoard(-262,504,14,577,518,.3);
    preserveJar(-233,460,47);
    dish(153,562,12,185,turq,jade);
    group(189,567,31,0,0,0,()=>{
     lathe(glass,[[0,0],[70,0],[78,13],[95,220],[95,232],[91,235],[87,232],[85,200],[0,192]],88);
     lathe(orange,[[80,16],[94.5,190],[87,199],[0,199]],112);
     ring(glass,0,0,17,79,2,112);
     ring(white,0,0,232,93,2);ring(foam,0,0,198,88,3);
     scatter(80,0,0,87,85,(x,y)=>ball(foam,x,y,199,rand(1,4),rand(1,4),2,7))
    });
    for(let i=0;i<7;i++)raspberry(rand(-85,61),rand(340,480),rand(58,89),rand(20,35));
    dish(5,-23,25,397,milk,navy);
    group(0,-25,0,-.36,0,0,()=>{
     crumbs(0,0,333,302,49,350);
     if(done){toast(false);melt();butterSofa()}
     for(let i=0;i<4;i++)raspberry(-165+49*i,-277+rand(-20,15),rand(78,96),rand(24,32));
     basil(-173,-260,91,21,1.86,.14);
     basil(-161,-263,88,20,.93,.29)
    });
    group(127,-522,52,-1.28,.015,0,()=>{
     group(0,0,0,0,-PI/2,0,()=>lathe(silver,[[0,-273],[10,-271],[15,-255],[17,-227],[8,-102],[9,-24],[12,0],[0,8]],44));
     grid(silver,54,14,(u,v)=>[51*v*cos(u*TAU),66+81*v*sin(u*TAU),24*v*v-17])
    });
    crumbs(-121,-487,196,107,37,133);
    return shade()
   }
   group(0,-25,0,-.36,0,0,()=>toast(true));
   return shade(true)
  }
  function flyingFruit(){
   start(.888,650,908);
   cherry(0,0,0,96,true,.44,.65);return shade(true)
  }
  function renderSet(name){
   switch(name){
    case 'tilt':return baking(false,true);
    case 'spill':return baking(false);
    case 'rolls':return baking(true);
    case 'skillet':return pan(false);
    case 'splash':return splash();
    case 'fruit':return flyingFruit();
    case 'supper':return pan(true);
    case 'plate':return breakfast(false);
    case 'charred':return breakfast(false,true);
    case 'sofa':return breakfast(true)
   }
  }
  return { renderSet,loafXY };
}
