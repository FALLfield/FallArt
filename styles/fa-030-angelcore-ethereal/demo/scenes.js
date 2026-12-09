'use strict';
const Scenes=(()=>{
  const {f,seq,seed,p,g,circle,rect,paint,spray,flower,star,arch}=Art;
  // Tapered cypresses with an irregular outer edge and short, separate brush marks.
  function tree(x,y,w,h,n,colors){
    const r=seed(n),width=t=>Math.pow(Math.sin(Math.PI*Math.pow(t,.75)),.8)*(.75+.25*t);
    let left='',right='';
    for(let i=0;i<=43;i++){
      const t=i/43,z=width(t)*w*.5;
      left+=`${i?'L':'M'}${f(-z*(.82+.21*r()))} ${f(t*h)}`;
      right=`L${f(z*(.86+.17*r()))} ${f(t*h)}`+right;
    }
    let s=p(`M-2 ${h*.85}l-1 ${h*.17}h6l-2 -${h*.2}Z`,colors[0])+p(left+right+'Z',colors[0]);
    s+=seq(Math.min(330,Math.ceil(h*.66)),i=>{
      const t=.04+r()*.92,z=(r()-.5)*width(t)*w*.92,Y=t*h,a=(r()*.055+.022)*w;
      return p(`M${f(z)} ${f(Y)}q${f(-a*.35)} ${f(-a*1.1)} ${f(a*.12)} ${f(-a*1.7)}q${f(a*.27)} ${f(a*.66)} 0 ${f(a*1.7)}Z`,colors[(z<0&&i%3)?1:1+Math.floor(r()*2)],'none',0,`opacity="${f(.44+.5*r())}"`);
    });
    return g(s,`translate(${x} ${y-h})`);
  }
  function laurel(x,y,sz,rot,green){
    const leaf=green?paint('leaf'):paint('ivory'),shade=green?'#60664a':'#959784',highlight=green?'#a1a17a':'#eae8d2';
    let s=p('M0 0Q9-43-2-101','none',shade,2);
    s+=seq(12,i=>{
      const t=i/12,a=(i%2?-1:1),sc=.96-.4*t;
      return g(p('M0 0Q-12-16-30-18Q-21-1 0 0Z',leaf,shade,.85)+p('M-1-1Q-13-10-26-16M-13-8l-1-5M-19-12l-1-3','none',highlight,.85),`translate(${f(4*Math.sin(t*3))} ${f(-7-i*7.5)}) scale(${a*sc} ${sc})`);
    });
    return g(s,`translate(${x} ${y}) rotate(${rot}) scale(${sz})`);
  }
  function rose(x,y,size,angle,stone){
    const deep=stone?'#969586':'#996f65', mid=stone?'#c7c5ae':'#cf9b84',hi=stone?'#eeebd5':'#eec3a1';
    let s='';
    for(let row=0;row<3;row++){
      const count=[6,5,4][row],r=[1,.65,.37][row];
      s+=seq(count,i=>g(p('M-2 4C-13 5-19-4-17-11Q-21-21-12-23Q-7-28 0-26C10-28 17-18 14-12C11-4 7 1-2 4Z',row%2?mid:hi,deep,1)+
      p('M-15-15Q-6-24 2-21T13-16Q7-18 2-13T-4-1Q-2-15-15-15Z',mid)+p('M-12-20Q0-27 8-22','none',hi,1.2),`rotate(${i*360/count+row*32}) scale(${r})`));
    }
    s+=p('M-4 2Q-6-5 1-5Q8-3 3 2Q-2 4-2 0Q-1-2 2-1','none',deep,1.3);
    return g(s,`translate(${x} ${y}) rotate(${angle}) scale(${size/26})`);
  }
  function gardenBed(x,y,w,h,seedNum){
    const r=seed(seedNum);
    let grasses='',buds='';
    for(let i=0;i<w*.72;i++){
      const X=x+r()*w,Y=y+r()*h,L=6+Math.pow((Y-y)/h,1.4)*13*r(),lean=(r()-.5)*9;
      grasses+=p(`M${f(X)} ${f(Y)}q${f(-lean*.5)} ${f(-L*.45)} ${f(lean)} ${f(-L)}M${f(X)} ${f(Y-2)}q-4 -1 -5 -7`,'none',['#7d8969','#acac7b','#596f59'][i%3],.9);
      if(i%3===0)buds+=flower(f(X+lean),f(Y-L),f(1.5+r()*2.5),['#ece6c8','#ccba94','#bc9276'][i%3===0?i%4%3:0],5);
    }
    return grasses+buds;
  }
  function hills(){
    return rect(-65,-35,850,1220,paint('sky'))+
    p('M-70 556Q8 516 67 527T200 507Q247 491 300 511Q368 535 432 495T558 507Q622 524 705 463L765 454V901H-70Z','#a6b09a')+
    p('M-70 592Q17 573 79 557T200 552Q273 570 346 546T488 553Q568 551 654 526T780 513V929H-70Z','#8d9a82')+
    p('M-40 609Q65 559 150 579T330 572Q422 561 477 591T650 550L760 548V960H-40Z','#74846c');
  }
  function stoneBack(){
    let s=hills();
    s+=seq(20,i=>tree(i*41-40,724+(i%4)*5,18+(i*7%20),138+i*23%74,25+i,['#667761','#899379','#71846a']));
    s+=rect(-45,710,812,170,paint('limestone'))+p('M-40 715H780M-40 721H780M-40 733H780','none','#998f73',3);
    s+=tree(-20,951,215,983,53,['#1d302b','#39483a','#536047'])+
    tree(84,959,163,917,54,['#23362c','#42513c','#576347'])+
    tree(166,939,99,757,55,['#314436','#57654c','#758164'])+
    tree(710,886,203,822,56,['#23362e','#4a5641','#5e674d'])+
    tree(651,931,132,614,57,['#334437','#606c53','#798067']);
    s+=rect(-60,880,840,359,paint('grove'));
    s+=gardenBed(-20,910,755,241,73);
    return s;
  }
  const molding=(x,y,w,h)=>g(p(`M0 0H${w}l-2 4h-3v${h*.3}l-6 4v${h*.4}H11v-${h*.4}l-6-4v-${h*.3}H2Z`,paint('marble'),'#8c8b79',1)+p(`M1 2H${w-2}M6 7H${w-6}M11 ${h*.7}H${w-11}`,'none','#fcf7e2',1.5),`translate(${x} ${y})`);
  function pedestal(){
    let s=p('M556 747H719V1115H542Q571 1078 572 1031V788Z',paint('marble'),'#8f9080',1.2)+
    p('M577 773H690V1059H576Q591 1001 589 955V813Z','none','#a1a18e',2)+
    p('M582 779H684V1053H582Q597 997 596 946V809Z','none','#f7f4df',2)+
    molding(526,731,207,28)+molding(530,1092,210,35);
    s+=g(spray(-3,65,.49,-46,'#dcdcc9','#969885')+spray(4,64,.52,44,'#dcdcc9','#969885')+flower(0,0,23,'#d1d1be',8)+circle(0,0,5,paint('whitefold')),'translate(636 903)');
    return s;
  }
  function baseStone(){
    return p('M-40 1199L97 1087L733 1080L779 1184Z',paint('marble'),'#909181',1.2)+
    p('M-40 1199L779 1184V1216L-40 1233Z',paint('whitefold'),'#949383',1.2)+
    p('M-40 1203L778 1188M-40 1229L778 1212','none','#f6f1df',2)+
    p('M-40 1233L778 1216V1286H-40Z',paint('limestone'))+
    p('M29 1165C104 1148 225 1142 324 1150S553 1117 663 1118Q687 1120 672 1130C577 1153 451 1184 296 1194C153 1203 51 1186 29 1165Z','#74796d','none',0,'opacity=".24"');
  }
  function column(x,top,bottom,width) {
    const len=bottom-top, w=width;
    let s=p(`M${-w*.47} 31Q${-w*.35} ${len*.5} ${-w*.45} ${len-18}Q0 ${len-10} ${w*.45} ${len-18}Q${w*.35} ${len*.5} ${w*.47} 31Z`,paint('limestone'),'#998a70',1);
    for(const dir of [-1,1]){
      s+=p(`M${dir*w*.27} 38Q${dir*w*.17} ${len*.58} ${dir*w*.27} ${len-19}`,'none',dir<0?'#f4e4c0':'#b3a184',1);
      s+=g(p('M-28-1H0V37Q-9 34-12 22C-17 13-28 16-29 7C-31 0-21-3-18 3C-14 10-24 13-24 7Q-24 3-21 5','none','#846f52',2)+p('M-8 33Q-4 17-15 7Q-6 8-3 16M-7 27Q-13 19-19 19','none','#b09978',1.8),`scale(${dir*w/40} 1)`);
    }
    s+=p(`M${-w*.84} -7H${w*.84}v6l-4 3H${-w*.84+4}l-4-3Z`,paint('limestone'),'#887659',1)+p(`M${-w*.52} 31Q0 35 ${w*.52} 31v5Q0 41 ${-w*.52} 36Z`,paint('limestone'),'#9b8867',1);
    s+=p(`M${-w*.47} ${len-19}q${w*.47} 4 ${w*.94} 0l2 5q5 4-1 7l6 2v6q${-w*.67} 6 ${-w-12} 0v-5l5-4q-5-3-1-7Z`,paint('limestone'),'#908069',1.1);
    return g(s,`translate(${x} ${top})`);
  }
  function gardenBack(){
    let s=hills();
    s+=seq(22,i=>tree(i*36-25,768+i%3*5,28+i*11%29,155+i*29%155,268+i,['#445943','#6a795c','#879074']));
    s+=p('M-35 722Q153 685 358 703T777 676V1226H-35Z',paint('leaf'))+gardenBed(-17,736,720,285,13);
    // A narrow timber garden fence recedes to the distant wall.
    s+=seq(65,i=>p(`M${i*8-24} ${672-i*.45}v-${65-i*.32}l3-6 4 6v${65-i*.32}Z`,'#8d836b','#665f50',.7))+
    p('M-24 648L496 625M-24 614L496 601','none','#72664e',2);
    s+=p('M789 698L442 715L-80 1217V1284H774Z','#d9c6a4');
    s+=seq(14,i=>p(`M473 696L${-783+i*159} 1315`,'none','#9c8c73',1))+
    seq(11,i=>p(`M-50 ${f(717+i*i*5.35)}l849 -${f(15+i*.6)}`,'none','#ac9c80',1.2));
    // Far wall and an arched recess, with a floated intonaco surface.
    s+=p('M427 352L790 291V853L430 795Z',paint('limestone'))+
    p('M527 784V556Q527 505 565 487Q604 490 604 541V795Z','#998970','#c0af91',4)+
    p('M537 783V556Q538 519 566 501Q587 505 589 541V791Z','#7e7560')+
    p('M540 561L583 556M558 509V561M573 512V559','none','#514d40',3);
    const arc=(x,y,span,rise,top)=>p(`M${x} ${top}H${x+span}V${y}H${x+span-8}C${x+span-10} ${y-rise*.61} ${x+span*.72} ${y-rise} ${x+span*.5} ${y-rise}C${x+span*.27} ${y-rise} ${x+10} ${y-rise*.65} ${x+8} ${y}H${x}Z`,paint('vault'),'#8d795a',1.4);
    s+=arc(315,532,129,111,362)+column(318,534,847,17)+arc(211,488,109,151,281)+column(211,489,909,22)+arc(65,420,146,186,171)+column(69,421,988,29);
    s+=p('M-55-35H790V344H649C645 216 576 121 467 109C346 100 258 150 225 233Q187 301 180 392L64 421C67 282 17 180-55 143Z',paint('vault'),'#9c8462',1.4);
    s+=p('M69 419C78 258 164 105 303 69Q193 182 180 392Z','#9b8463')+
    p('M179 392Q221 136 440 110C326 100 238 161 204 245Z','#e4d0a8')+
    p('M440 108C571 98 646 208 652 345L633 349C627 234 563 124 440 108Z','#a18b6b')+
    p('M-54-16H791V352H656C646 154 516 49 355 57C190 67 79 224 62 421L18 425C16 257-12 215-54 196Z',paint('limestone'),'#a58d6c',1.5)+
    p('M62 412C87 205 216 72 360 65C520 60 637 177 651 342','none','#f5e7c5',5)+
    p('M41 421C55 205 202 47 355 40C520 30 665 162 674 343','none','#b5a07d',2);
    s+=column(44,426,1147,45)+column(658,354,1049,50);
    return s;
  }
  function goldBack(){
    const r=seed(703);
    let s=rect(-60,-30,850,1344,paint('ochre'));
    // Translucent square leaves overlap, with a ragged line where each leaf ends.
    for(let j=0;j<10;j++)for(let i=-1;i<7;i++){
      const x=i*125+(j%2)*19,y=j*134+9;
      s+=p(`M${x} ${y}q64 2 125 -1l1 135q-57 -2 -126 1Z`,r()>.5?'#fff1a4':'#7f6730','#746435',.9,`opacity="${f(.035+r()*.09)}"`);
    }
    s+=circle(359,625,393,paint('nimbus'),'#947136',4);
    s+=seq(6,i=>circle(359,625,389-i*3.2,'none',i%2?'#967535':'#f0d28a',i===4?2:.95));
    s+=seq(344,i=>{
      const a=i*Math.PI*2/344,from=180+r()*151,to=369-r()*3;
      return p(`M${f(359+from*Math.cos(a))} ${f(625+from*Math.sin(a))}L${f(359+to*Math.cos(a))} ${f(625+to*Math.sin(a))}`,'none',i%4?'#a18549':'#fae3a0',f(.4+r()*.75),`opacity="${f(.36+r()*.32)}"`);
    });
    s+=seq(210,i=>g(circle(0,-378,1.6,'#b99858','#fce5a1',.6),'translate(359 625) rotate('+f(i*360/210)+')'));
    s+=seq(34,i=>g(p('M-10-385Q0-374 10-385Q0-392-10-385Z','none','#9a793f',.9)+circle(0,-383,1.5,'#876c35'),'translate(359 625) rotate('+f(i*360/34)+')'));
    // Hammered dents and fine hairline cracks in the bole.
    s+=seq(195,i=>{
      const x=f(r()*766-20),y=f(r()*1210),len=f(1+r()*3);
      return p(`M${x} ${y}q${len} -1 ${len} 1.8q-2 2 -${len} -.2Z`,i%4?'#967736':'#635431','none',0,'opacity=".46"');
    });
    s+=seq(40,i=>{
      let x=r()*760-20,y=r()*1210,d='M'+f(x)+' '+f(y);
      for(let j=0;j<5;j++){x+=r()*9-3;y+=r()*6;d+='L'+f(x)+' '+f(y);}
      return p(d,'none','#796138',.6,'opacity=".42"');
    });
    s+=g(flower(0,0,20,'#b69552',8)+circle(0,0,27,'none','#8d753d',1)+circle(0,0,30,'none','#f4d48b',1),'translate(360 148)');
    s+=p('M102 987Q184 977 229 986T342 979Q429 950 482 959Q534 967 614 952Q581 976 529 981Q491 998 429 991Q367 1019 309 1007Q221 1020 163 1005Z','#6e7875','#8d7753',1.1)+
    p('M119 989Q168 989 213 998T321 997Q375 1001 412 982Q465 972 509 974Q547 973 590 963','none','#bbc0a8',2);
    return s;
  }
  function altar(){
    let s=p('M-30 1091L62 1052H661L751 1091Z',paint('limestone'),'#967941',2)+rect(-24,1091,770,199,'#835346')+
    rect(-24,1093,770,12,paint('metal'))+rect(42,1117,636,107,'#9b6350');
    s+=seq(17,i=>g(p('M0 0Q20 7 22 30Q18 48 0 61Q-18 48-22 30Q-20 8 0 0Z','none','#ca9e69',1)+spray(0,44,.32,0,'#ca9e69','#8b6749'),`translate(${28+i*42} 1126)`));
    s+=p('M35 1115H685M35 1198H685M35 1204H685','none','#dfbc79',2.2);
    return s;
  }
  function foreground(k){
    let s='';
    if(k===0){
      for(let i=0;i<9;i++) s+=laurel(52+i*6,1209-i*3,.64+i%4*.11,i*25-102,false);
      for(const [x,y,z,a] of [[31,1161,24,37],[63,1175,20,16],[98,1187,24,43],[134,1197,14,17],[42,1202,28,29]]) s+=rose(x,y,z,a,true);
      s+=laurel(672,1175,.69,-24,false)+laurel(676,1175,.64,49,false)+rose(656,1152,21,-12,true);
    }else if(k===1){
      s+=laurel(59,1237,.8,9,true)+laurel(58,1240,.68,68,true)+laurel(667,1232,.74,-31,true);
      s+=rose(57,1205,14,20,false)+rose(82,1222,18,-14,false);
    }else{
      for(const [x,side] of [[60,1],[655,-1]]){
        s+=g(laurel(0,0,.8,-31,true)+laurel(0,0,1,12,true)+laurel(0,0,.82,63,true)+rose(-5,-48,21,24,false)+rose(26,-24,15,-19,false),`translate(${x} 1082) scale(${side} 1)`);
      }
    }
    return s;
  }
  function frame(){
    const surround='M0 0H720V1280H0Z'+arch;
    let s=p(surround,paint('night'),'none',0,'fill-rule="evenodd"');
    // The two spandrels contain mirrored hand-tooled vine scrolls and ivory rosettes.
    let corner=p('M21 284C32 235 12 194 42 166S138 141 131 88C127 57 84 52 76 79C68 101 95 118 108 102Q114 93 105 86Q98 82 93 88M38 169C69 151 65 114 46 108C20 100 17 137 36 137Q48 135 42 126M124 113Q160 69 201 60T302 22','none','#ac925c',2.2)+
    p('M24 278C37 219 19 199 45 168Q57 155 73 151M135 93Q137 65 116 57M201 61Q247 56 277 37','none','#e3ce8d',.9)+
    spray(32,238,.75,0)+spray(59,157,.7,65)+spray(124,87,.64,-57)+spray(162,73,.7,64)+spray(223,49,.49,70)+
    spray(36,83,.46,11)+laurel(47,74,.42,90,false)+rose(50,53,20,-17,true)+rose(94,88,10,21,true)+flower(37,127,6,'#d3bb80');
    s+=g(corner,'','clip-path="url(#borderMask)"')+g(g(corner,'translate(720 0) scale(-1 1)'),'','clip-path="url(#borderMask)"');
    s+=p(arch,'none','#241f16',13)+p(arch,'none',paint('metal'),10)+p(arch,'none','#5f5539',5)+p(arch,'none','#f2d99a',2.2,'stroke-dasharray=".4 5.1"');
    s+=p('M6 6H714V1274H6Z','none',paint('metal'),11)+p('M15 15H705V1265H15Z','none','#9f895a',2.3)+p('M19 19H701V1261H19Z','none','#e0c789',.8);
    // Small alternating buds form the continuous lower rail.
    let frieze=p('M0 0Q11-13 23 0T46 0','none','#bea36c',1.1)+p('M9-5Q7-13 1-12Q2-5 9-5ZM15-6Q20-14 25-11Q22-4 15-6ZM31 5Q29 13 23 12Q24 5 31 5ZM37 6Q42 14 45 10Q43 5 37 6Z','#b59e6c');
    s+=seq(14,i=>g(frieze,`translate(${37+i*46} 1244)`));
    s+=g(circle(0,0,13,'#61563a','#dac58d',1.2)+flower(0,0,10,'#e0c789',8),'translate(360 1244)');
    return s;
  }
  function looseFeather(){
    let s=p('M0 0C-6-5-10-16-7-26C-7-30-6-36-4-39L-5-31Q-3-44 6-53Q9-38 7-30L5-27L7-29Q6-10 0 0Z',paint('ivory'),'#858b7d',.7);
    s+=p('M1 7Q-3-13 1-31L6-52','none','#b7b5a0',1);
    s+=seq(11,i=>p(`M${f(1.1-i*.12)} ${-4-i*3.6}q-4-1-6-8m6 7q4-3 5.9-8`,'none','#b7b8a7',.55));
    return s;
  }
  function build(k,figure){
    const bg=[stoneBack,gardenBack,goldBack][k]();
    const layout=['translate(8 119) scale(1.32)','translate(33 352) scale(1.025)','translate(118 223) scale(.95)'][k];
    const base=k===0?pedestal()+baseStone():k===2?altar():'';
    const dust=seq(12,i=>star((i*113+124)%704,68+(i*173)%1077,i%3===0?.65:.34,k===2?'#fff2c3':'#eee7bd'));
    return g(g(g(bg,'',`id="depth${k}"`)+base+g(figure,layout)+foreground(k),'',`id="camera${k}"`)+
      g(g(looseFeather(),k===1?'scale(.61)':'scale(.83)'),'',
        `id="quill${k}" opacity="${k===2?0:.91}"`)+
      g(dust,'',`id="dust${k}" opacity=".65"`)+g(rect(-402,-110,505,1510,paint('glancing')),'',`id="light${k}"`),'',`id="scene${k}" clip-path="url(#opening)"${k?' style="display:none"':''}`);
  }
  return {build,frame};
})();
