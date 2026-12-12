(() => {
  'use strict';
  const {W,H,D,ink,milk,rose,yolk,mist,use,sheet,group,end,path,poly,line,rect,box,oval,grad,
    bloom,shade,star,stamp,frontView,aerialView,point}=Studio;
  const {sin,cos,PI,hypot,abs}=Math, TAU=2*PI, duration=12;
  const canvas=document.querySelector('canvas'), screen=canvas.getContext('2d',{alpha:false});
  screen.scale(D,D);
  const low=frontView(), high=aerialView();
  const closeLayer=sheet(416,610,1);
  const clamp=x=>Math.max(0,Math.min(x,1));
  function ease(a,b,t){
    const x=clamp((t-a)/(b-a)); return x*x*(3-2*x);
  }
  const pulse=(t,center,width)=>Math.exp(-(((t-center)/width)**2));
  const mix=(a,b,t)=>a+(b-a)*t;
  const rim='#fff5ee',coral='#ee7c80',warm='#f4a8ae',blue='#93aec9',shoe='#a9bfd9';
  function cel(d,col,w=2.7){path(d,col,ink,w)}
  function stroke(d,w=2.45,col=ink){path(d,null,col,w)}
  function cheeks(x,y,w=12){
    oval(x,y,w,.52*w,'#f59390');
    line([x-4,y+1,x-1,y-2],'#ffe1cf',1.45);line([x+1,y+2,x+4,y-1],'#ffe1cf',1.45);
  }
  function pair(x,y,d,r=3,blink=0){
    for(let i of [-1,1]){
      if(blink>.78)line([x+i*d-r,y,x+i*d+r,y],ink,1.9);
      else oval(x+i*d,y,r,r*1.36,ink);
    }
  }
  function signal(x,y,rot,k){
    if(k<.01)return;
    group(x,y,rot,k);
    for(let j=-1;j<=1;j++){
      group(0,0,j*.48);
      const u=j===0?40:31;
      line([1,-13,2,-u],ink,6);line([1,-13,2,-u],milk,3.7);end();
    }end();
  }
  function light(x,y,r,t,power=1){
    group(x,y,.24*sin(3*t),r/32);
    bloom(0,0,147*power,'#fffadcdf','#ffca534f','#ffc56700');
    const a=sin(t*7)*.06+1;
    group(0,0,0,a,2-a);
    for(let j=0;j<9;j++){
      group(0,0,t*.41+j*TAU/9); const d=41+sin(j*7+5*t)*5;
      line([0,-d,0,-d-(j%3===0?18:10)],'#fff6c5',3.3); end();
    }
    path('M-7 -24 Q-2 -48 5 -27 Q9 -8 29 -6 Q45 0 25 6 Q10 10 6 29 Q2 47 -6 29 Q-11 10 -30 6 Q-44 1 -26 -6 Q-12 -10 -7 -24Z','#ffd159','#914936',2.8);
    path('M-22 -1 Q-5 -5 -2 -26 Q0 -14 6 -8 Q-8 -7 -10 4Z','#fff6c5');
    pair(-1,0,7,2.3,pulse(t,7.22,.091)); stroke('M-3 6 Q0 10 3 6',1.75);
    end();
    star(-52,-32,5+2*cos(8*t),milk);star(43,44,6+2*sin(7*t),milk);
    end();
  }

  // A distance table keeps the printed marks attached to the hook through each bend.
  function sample(curves){
    let pts=[{x:curves[0][0],y:curves[0][1],d:0}],total=0;
    for(const [a,b,m,n,h,k] of curves.slice(1)){
      const start=pts[pts.length-1];
      for(let i=1;i<=48;i++){
        const t=i/48,u=1-t;
        const x=u**3*start.x+3*u*u*t*a+3*u*t*t*m+t**3*h;
        const y=u**3*start.y+3*u*u*t*b+3*u*t*t*n+t**3*k;
        const prev=pts[pts.length-1]; total+=hypot(x-prev.x,y-prev.y);
        pts.push({x,y,d:total});
      }
    }
    for(let i=0;i<pts.length;i++){
      let a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)];
      const len=hypot(b.x-a.x,b.y-a.y)||1;
      pts[i].u=(b.x-a.x)/len; pts[i].v=(b.y-a.y)/len;
    }
    return {pts,total};
  }
  function along(route,d){
    const a=route.pts;
    let l=0,r=a.length-1;
    while(r-l>1){
      let i=(l+r)>>1;
      if(a[i].d<d)l=i; else r=i;
    }
    const p=a[l],q=a[r],t=clamp((d-p.d)/(q.d-p.d||1));
    return {x:mix(p.x,q.x,t),y:mix(p.y,q.y,t),u:mix(p.u,q.u,t),v:mix(p.v,q.v,t),d};
  }
  const offset=(p,h)=>[p.x-p.v*h,p.y+p.u*h];
  function hook(p,width){
    group(p.x,p.y,Math.atan2(p.v,p.u),width/37);
    box(-17,-20,24,40,4,mist,ink,2.6);
    rect(-15,-17,17,5,'#f4f5f1');
    rect(-15,11,17,5,'#8496af');
    for(let j of [-8,8])oval(-8,j,3.2,3.2,'#e7ecea',ink,1.65);
    cel('M2 -23 Q3 -28 8 -28 L14 -28 L14 -17 L10 -14 L10 19 Q10 29 0 26Z',milk,2.6);
    end();
  }
  function ribbon(route,progress,above,t,caught){
    const d=clamp(progress)*route.total;
    const width=s=>above?72-50*(s/route.total)**.76:35+14*ease(.13,.6,s/route.total)-10*ease(.65,1,s/route.total);
    const tip=along(route,d);
    if(d<2)return tip;
    const nodes=route.pts.filter(p=>p.d<d); nodes.push(tip);
    const outer=[],inner=[],center=[],shine=[],orange=[];
    for(const p of nodes){
      const w=width(p.d);
      outer.push(...offset(p,-w*.5));inner.unshift(...offset(p,w*.5));center.push(p.x,p.y);
      shine.push(...offset(p,-w*.40));orange.push(...offset(p,w*.405));
    }
    const shape=outer.concat(inner);
    if(above){
      group(-17,28);poly(shape,'#30163339');end();
    }else{
      group(-6,10);poly(shape,'#44293744');line(center,'#43293a20',39);end();
    }
    poly(shape,above?grad(300,1054,497,460,'#edac41','#ffdc79','#edb84f','#ffdb66'):'#f9c455',ink,above?3.4:2.9);
    line(shine,'#ffec9b',above?4.4:3);
    line(orange,'#d98242',above?5:3);
    let at=d-width(d)*.66,index=1;
    while(at>2){
      const p=along(route,at),w=width(at),major=index%5===0;
      const color=major?'#a94636':'#503438';
      line([...offset(p,-w*.41),...offset(p,w*(major?.15:index%2?-.16:-.055))],color,major?w*.079:w*.053);
      if(major){
        const [x,y]=offset(p,w*.286);oval(x,y,w*.063,w*.063,color);
      }
      at-=w*.31;index++;
    }
    if(caught>.01){
      const back=d-width(d)*.53;
      for(let j=0;j<6;j++){
        const p=along(route,Math.max(0,back-26-j*32));
        star(p.x,p.y,(5+4*sin(j*3+10*t))*caught,milk);
      }
    }
    hook(tip,width(d));
    return tip;
  }

  function glove(x,y,rot,pose=0,scale=1){
    group(x,y,rot,scale);
    if(pose===1){
      cel('M-19 8 Q-21 -6 -12 -16 Q-7 -21 -3 -21 L4 -37 C9 -50 24 -43 19 -31 L13 -15 C29 -22 37 -6 26 0 C37 4 29 19 17 19 Q12 31 -5 23 Q-16 20 -19 8Z',milk);
      path('M-15 10 Q-9 17 3 17 Q12 22 21 15 Q11 29 -3 22 Q-11 20 -15 10','#efbfac');
      stroke('M27 0 Q15 -3 19 4 M17 19 Q12 11 17 10',2);
    }else if(pose===2){
      cel('M-16 14 C-34 4 -36 -14 -25 -15 Q-20 -15 -16 -9 C-25 -34 -10 -40 -5 -24 C-7 -45 12 -44 11 -23 C18 -38 31 -30 25 -15 L20 -1 Q19 18 2 21 Q-8 23 -16 14Z',milk);
      path('M-24 4 Q-4 21 17 5 Q8 28 -14 14Z','#efbfac');stroke('M-15 -9 Q-5 -5 -7 2',2);
    }else{
      cel('M-18 -6 Q-16 -17 -4 -17 Q2 -26 12 -19 C25 -19 29 -7 24 0 C34 13 14 24 6 19 Q-3 27 -14 14 Q-22 11 -18 -6Z',milk);
      path('M-16 5 Q1 23 21 11 Q18 18 6 17 Q-5 26 -16 5','#efbfac');
      stroke('M-7 -10 Q7 -13 9 -2 Q9 5 -1 2 M7 17 Q4 10 9 10',2);
    }
    end();
  }
  function sleeve(x,y,m,n,u,v,width=25){
    const d='M'+x+' '+y+' Q'+m+' '+n+' '+u+' '+v;
    stroke(d,width+5,ink);stroke(d,width,rose);
    group(0,3); stroke(d,width*.63,'#f9cbd7');end();
    group(u,v,Math.atan2(v-n,u-m));
    box(-18,-width*.62,13,width*1.24,5,blue,ink,2.6);
    line([-12,-8,-12,3],rim,2.3);end();
  }
  function boot(x,y,r,flip){
    group(x,y,r,flip,1);
    cel('M-22 -7 Q-25 -25 -9 -36 L16 -32 Q17 -23 29 -20 C53 -14 41 7 24 6 L-10 6 Q-20 6 -22 -7Z',shoe);
    path('M-20 -12 Q-5 -4 9 -8 Q36 -13 38 -8 Q37 4 18 4 L-11 4 Q-22 1 -20 -12','#8099ba');
    cel('M-22 -7 Q-3 -2 37 -8 Q43 -6 38 2 Q33 10 -13 8 Q-24 7 -22 -7Z',milk,2.3);
    stroke('M10 -20 L19 -24 M16 -16 L24 -20',2.8,milk);end();
  }

  // The case itself acts as the head. The winding wheel, lock and brass slit stay
  // in the same local coordinate system, even when it leans hard against the pull.
  function casing(t,gaze,lift,blink,smile,near){
    cel('M-52 -71 C-63 -144 -3 -146 40 -122 L55 -99 L41 -71Z',coral,3);
    for(let j=0;j<5;j++)line([-32+j*14,-119-5*sin(j*.75),-29+j*14,-107-5*sin(j*.75)],'#963f51',3);
    cel('M-90 82 Q-121 70 -123 12 C-130 -68 -92 -108 -31 -106 C39 -111 88 -83 101 -24 L109 55 Q110 97 76 102 L-52 102 Q-79 101 -90 82Z','#dd7c87',3);
    cel('M-86 61 C-100 4 -99 -74 -48 -95 C-13 -112 61 -103 86 -68 C108 -40 108 -3 110 28 L110 66 Q110 95 80 96 Q38 98 -32 96 Q-78 98 -86 61Z',rose,2.9);
    path('M-76 -38 C-49 -115 53 -103 81 -64 C45 -87 -27 -96 -76 -38',rim);
    path('M-88 17 Q-72 69 -40 76 Q14 87 91 77 L107 67 Q105 94 78 94 L-32 94 Q-89 96 -88 17',warm);
    path('M77 -60 Q107 -34 103 3 Q96 -29 77 -60',rim);
    // Side wheel with an eccentric folding crank
    group(-83,-2,-.095);
    oval(0,0,35,54,'#778ead',ink,2.9);
    oval(6,-2,33,51,mist,ink,2.65);
    oval(7,-1,24,40,'#dce5e9',ink,2.2);
    const phase=(t<9.15?t*.66:6.039+ease(9.15,10,t)*12.566);
    const a=13*cos(phase),b=23*sin(phase);
    line([6,0,6+a,b],ink,15);line([6,0,6+a,b],'#7998b5',10);
    oval(7+a,b,10,13,milk,ink,2.45);oval(4+a,b-3,3.6,5,'#e5af74');
    end();
    const ex=near?24:0;
    group(ex,-5+lift*.36,0,near?.823:1,1);
    for(const side of [-1,1]){
      const x=22+side*29;
      const h=side===-1&&smile>.8&&t>10.47&&t<11.19?1:blink;
      const y=-16+lift;
      group(x+gaze*6,y,-.05+gaze*.07);
      if(h>.81)stroke('M-10 1 Q0 -10 11 0',3.6);
      else{
        oval(0,0,9,16*(1-h),ink);
        oval(2,-6*(1-h),3.1,3.9*(1-h),rim);
        oval(-3,6*(1-h),1.63,1.7*(1-h),'#ab7c79');
      }
      end();
      const by=y-30-(side===1?gaze*4:0);
      group(x,by,side*.13);stroke('M-9 1 Q-4 -4 6 -2',2.7);end();
      cheeks(x+side*14,9+lift*.5,12);
    }
    group(23+gaze*6,13+lift*.38,-.06);
    if(smile<-.3)oval(0,5,7.5,10,'#853949',ink,2.5);
    else if(smile>.25){
      cel('M-15 0 Q-5 3 14 -2 Q12 19 -2 17 Q-12 15 -15 0Z','#a04a5a',2.6);
      path('M-8 11 Q-1 5 8 11 Q1 19 -8 11','#ff8f94');
      path('M-6 2 L4 2 Q4 8 0 8 Q-5 8 -6 2',milk);
    }else stroke('M-10 2 Q0 11 10 0',2.75);
    end();end();
    // Slit opens onto the first mark of the ribbon.
    box(83,27,33,52,10,coral,ink,2.6);box(90,32,23,42,7,'#452f3d',ink,2);
  }
  function world(x,y,pose){
    const {a,k,u,v}=pose;
    return [u+k*(x*cos(a)-y*sin(a)),v+k*(x*sin(a)+y*cos(a))];
  }
  function portalPose(t){
    const reach=ease(.02,.73,t), step=ease(1.27,2.04,t),out=1-ease(11.28,12,t);
    const snap=pulse(t,10.08,.13),bounce=pulse(t,10.34,.13), land=pulse(t,10.52,.076);
    const u=-20+out*(167*reach+59*step+6*sin(t*4)-42*snap+15*bounce);
    const v=841+4*cos(t*TAU)-15*sin(step*PI)-22*bounce+14*land+10*(1-out);
    const a=.19*(1-step)+.038*sin(t*4.2)-.07*step-.22*snap+.21*bounce+.25*(1-out);
    return {u,v,a,k:1.05-.05*land};
  }
  function hero(t,p,above){
    const {u,v,k,a}=p;
    const back=t>9.18, delight=pulse(t,10.81,.44);
    const gaze=above?.86:1-1.32*delight-.6*pulse(t,1.08,.2);
    const lift=above?-8:8*pulse(t,1.12,.27)+8*pulse(t,2.38,.66)-6*pulse(t,3.82,.42)-4*delight;
    const blink=Math.max(...[1.19,2.97,5.41,7.76,10.04,11.44].map(x=>pulse(t,x,.063)));
    const smile=above||delight>.4||t>1.59&&t<3.24?1:t<1.02||t>9.18&&t<10.38?-1:0;
    if(!above){
      const step=ease(1.27,2.04,t);
      shade(u-30,1004,170,22,.57);
      for(const side of [-1,1]){
        const stride=side>0?pulse(t,1.53,.152):pulse(t,1.87,.137);
        const fx=u+side*51-5+stride*18,fy=993-stride*29-(side>0?pulse(t,10.29,.177)*43:0);
        const [rx,ry]=world(side*45,77,p);
        shade(fx,1001,51,8,.82-stride*.56);
        const leg='M'+rx+' '+ry+' Q'+(fx-15*stride)+' '+(fy-43)+' '+fx+' '+(fy-18);
        stroke(leg,35,ink);stroke(leg,29,rose);
        boot(fx,fy,-stride*.43+(side>0?-.37*pulse(t,10.29,.2):0),side);
      }
    }
    group(u,v,a,k);
    const wave=pulse(t,10.89,.4);
    if(!above){
      sleeve(-75,44,-133,88,-136,36);
      glove(-139,31,-.5,back?2:0,.92);
    }
    casing(t,gaze,lift,blink,smile,above);
    const pull=pulse(t,10.05,.16);
    const hx=above?155+8*sin(5*t):133+15*sin(4*t)-22*wave;
    const hy=above?-52+14*sin(t*3.25):-12+18*sin(4.1*t)-48*wave-77*pull;
    sleeve(65,49,hx+8,69,hx,hy);
    const rot=above?.84+.17*sin(t*3.25):.75+.21*sin(t*4)-wave*(.7+.45*sin(t*18));
    glove(hx+3,hy-7,rot,back?2:1,above?1.12:.98);
    end();
  }

  function foot(x,y,a,f=coral){
    oval(x,y,9,5,f,ink,2.15,a);
  }
  function threadLegs(t,spread=12){
    for(const side of [-1,1]){
      const h=side*sin(t),x=side*spread+8*h;
      line([side*spread,-27,side*spread+h*4,-12,x,-6-abs(h)*5],ink,3.6);
      foot(x+3,-5-abs(h)*5,-h*.4);
    }
  }
  function kettle(t){
    const hop=abs(sin(t*3));
    shade(-7,2,49,11,.64);
    for(let i of [-1,1])foot(i*16,-4,-.14*i,yolk);
    group(0,-38+3*hop,.115*cos(3*t));
    stroke('M-19 -11 C-65 -38 -61 27 -26 13',15);
    stroke('M-19 -11 C-65 -38 -61 27 -26 13',10,'#82a8bd');
    cel('M-31 19 Q-43 -2 -21 -25 Q-3 -39 21 -23 Q33 -14 33 -7 Q44 -8 52 -24 L65 -18 Q61 9 31 19 Q26 32 1 32 Q-22 32 -31 19Z','#b4d6ed',3);
    path('M-34 -3 Q-19 24 31 16 Q24 35 -9 30 Q-34 28 -34 -3','#89aac8');
    oval(58,-21,9,4,'#895660',ink,2.5,.42);pair(9,-5,11,3.2,pulse(t,6.54,.11));
    stroke('M4 4 Q7 9 14 3',2.45);cheeks(-12,4,6);
    group(-1,-27-14*hop,-.19*hop);
    cel('M-24 4 Q-23 -10 -3 -10 Q22 -12 25 4 Q2 9 -24 4Z',milk); oval(0,-12,6,5,yolk,ink,2.4);end();
    end();
    for(let i=0;i<3;i++){
      let q=(i*.33+t*.78)%1;
      oval(54+q*13+6*sin(q*5),-69-46*q,3+q*3,4+q*3,'#fff4e1b5','#5937328c',1.4);
    }
  }
  function button(t,f){
    shade(-14,2,48,10,.56,-.22); threadLegs(t*7,10);
    group(0,-44+sin(t*8)*3,-.18+.12*sin(t*6));
    oval(-4,-2,28,29,'#a66161',ink,3);oval(0,0,27,29,f,ink,3);
    oval(1,0,21,23,null,'#8046418c',2);pair(4,-5,8,3.8);
    stroke('M2 6 Q5 12 10 6',2.7);
    stroke('M-9 -24 Q-5 -47 3 -38 Q9 -54 15 -41 Q15 -33 6 -26',3);
    line([25,3,40,-8+8*sin(6*t)],ink,4);
    oval(40,-10+8*sin(6*t),6,6,milk,ink,2.4);
    end();
  }
  function pear(t){
    shade(-19,2,57,15,.56,-.33);
    threadLegs(5*t,14);
    group(0,-50+2*cos(t*5),.19*sin(t*3));
    cel('M-37 9 Q-38 -6 -24 -18 Q-15 -28 -12 -46 C-8 -62 18 -62 21 -43 Q21 -29 33 -9 C55 36 -11 47 -32 24Z','#bfda8a',2.8);
    path('M-34 1 Q-12 32 37 9 C36 37 -31 46 -34 1','#8eb485');
    stroke('M6 -52 Q5 -76 -4 -74',4);
    cel('M4 -62 Q-26 -91 -36 -59 Q-9 -49 4 -62Z','#76b59c');
    pair(0,-8,12,3.1); oval(1,3,4,5,'#914547',ink,2);
    stroke('M-32 2 Q-65 -14 -49 -29',3.5);oval(-49,-31,8,8,milk,ink,2);
    group(28,8,.39*sin(4*t));
    cel('M-2 8 Q2 -13 10 -13 Q23 -12 22 11 L18 12 Q17 -8 10 -7 Q6 -7 5 12Z','#bb743e');
    cel('M-10 6 L29 4 L25 36 L-5 38Z',yolk);star(9,22,7,milk);
    oval(0,2,10,8,milk,ink,2);end();end();
  }
  // A one-wheeled letter carrier and her paper sail.
  function courier(t){
    shade(-8,2,65,13,.52);
    group(0,-21,t*3.43);
    oval(0,0,21,21,'#857097',ink,2.8); oval(0,0,14,14,milk,ink,2.3);
    stroke('M0 -14 V14 M-14 0 H14',2.75);oval(0,0,6,6,'#e9a046',ink,2.45);end();
    group(0,-53,.07*cos(5*t));
    stroke('M-13 5 L-20 -67',3);
    cel('M-20 -67 Q24 -46 26 -27 L-16 -24Z','#ffeece',2.8);
    path('M-17 -58 L-16 -47 L8 -36Z','#ec846e');
    cel('M-53 -14 Q-31 -6 1 -16 C20 -24 46 -26 55 -8 Q59 20 18 26 Q-42 42 -53 -14Z','#ffad78',3);
    path('M-46 -6 Q-19 21 48 7 Q28 26 -3 26 Q-36 27 -46 -6','#ee7f67');
    pair(26,-4,10,3);cheeks(8,3,7);stroke('M21 5 Q28 13 33 4',2.2);
    cel('M-17 3 Q-50 0 -41 12 Q-34 19 -21 12','#ffdd90',2.4);
    end();
  }
  function lamp(t){
    const jump=19*abs(sin(3*t));
    shade(-32,1,92-jump,20-jump*.18,.55,-.31);
    group(0,-62-jump,-.08+.09*cos(t*3));
    for(const i of [-1,1]){
      const x=22*i+sin(t*3+i)*8;
      stroke('M'+i*16+' 20 Q'+x+' 47 '+x+' 50',5);
      foot(x,51,.32*i);
    }
    group(-20,-3,-.5+.39*sin(t*5));
    stroke('M-6 10 Q-37 17 -49 -12',5);glove(-49,-14,-1.14,2,.56);end();
    group(18,4,.24+.21*sin(t*4));
    stroke('M10 10 Q45 15 55 -23',4);glove(56,-27,.42,2,.56);end();
    cel('M-47 16 Q-27 -9 -29 -42 Q-17 -58 22 -48 Q32 -19 50 9 Q48 29 2 32 Q-36 34 -47 16Z','#a4cde4',3);
    path('M-31 -13 Q-12 20 42 8 Q24 33 -40 17Z','#7fa2c4');
    cel('M-46 13 Q0 26 50 6 Q55 24 36 22 C37 34 17 39 11 31 Q3 44 -15 35 Q-34 37 -34 27 Q-51 28 -46 13Z',milk,2.5);
    oval(-3,-44,27,9,'#dbeced',ink,2.75);
    group(-4,-50,sin(6*t)*.24); stroke('M0 6 L0 -13',3);
    star(0,-19,12,yolk,ink,2);end();
    pair(-6,-9,12,3.75,pulse(t,7.15,.115));cheeks(14,-1,6);cheeks(-27,0,6);
    cel('M-13 0 L2 -1 Q-4 14 -13 0Z',coral,2);
    end();
  }
  function flyer(x,y,k,t){
    group(x,y,-.23+.12*sin(t*4),k);
    const flap=sin(7*t);
    group(-4,-3,flap*.62);cel('M0 4 Q-53 -4 -68 -41 Q-39 -43 8 -12Z',mist,2.6);end();
    cel('M-37 -15 L34 -18 L37 16 L-35 17Z',milk,2.65);
    stroke('M-36 -13 L1 6 L33 -16',2);
    group(-15,0,.65*flap-.44);cel('M3 3 C-20 0 -55 15 -66 -8 Q-39 -25 7 -13Z','#fcd9dd');end();
    pair(19,-2,7,2.6);cel('M33 2 L48 5 L34 10Z',yolk,2);
    end();
  }
  function neighbors(t){
    const u=t-6;
    group(...point(584,.388),0,.56);button(t,'#ee9687');end();
    group(...point(593,.446),.08,.63);button(t+.28,yolk);end();
    group(...point(333,.555,143),0,.74);kettle(t);end();
    group(...point(589,.615+.008*sin(u*2),13),0,.84);pear(t);end();
    group(79+u*21,671+u*13,0,.9);courier(t);end();
    group(...point(567,.863,13),0,1.03);lamp(t);end();
    group(...point(582,1.053,13),-.14,1.12);button(t+.7,'#f8a8bc');end();
    group(...point(588,1.126,13),.12,.84);button(t+.04,'#a9ce9a');end();
    group(369-u*23,1261-u*12,.04,1.56);pear(t+.7);end();
    flyer(315+42*u,90+14*u+9*sin(5*t),.56,t+.4);
    flyer(425+61*u,149+27*u+11*sin(4*t),.91,t);
    flyer(592+75*u,258+23*u+15*sin(4.6*t),1.28,t+.72);
  }

  function shutter(t){
    if(t<9.9)return;
    const f=ease(9.86,10.09,t)-ease(11.29,11.99,t);
    group(107,389);
    screen.beginPath();screen.rect(0,0,189,510);screen.clip();
    group(0,f*542-32-10*pulse(t,10.145,.04),-.058);
    for(let i=-23;i<0;i++){
      const y=i*24;
      rect(-42,y,280,24,grad(0,y,0,y+24,'#342e32','#776861','#74625a','#594949','#352f32'));
      line([-40,y+3,239,y+3],'#f9d7b47f',1.3);
      for(let j=0;j<4;j++)rect(97+85*sin(i*11+j),y+6+j*4,28,1,'#392f3557');
    }
    rect(-2,-16,236,14,'#383035');box(65,-35,69,15,4,'#2f292f','#9d8873',2);
    end();end();
  }
  function doorstep(t){
    const p=portalPose(t),back=t>=9.9;
    const close=back?1-ease(11.15,11.88,t):0;
    const shake=pulse(t,10.13,.105);
    const zoom=1+.038*(ease(.14,3.97,t)-ease(11.1,11.84,t))+1.27*close;
    const focusX=mix(356,211,close),focusY=mix(651,795,close);
    group((1-zoom)*focusX+close*145+3*shake*sin(101*t),
      (1-zoom)*focusY-close*155+4*shake*cos(84*t),0,zoom);
    stamp(low.el);
    shutter(t);
    const slot=world(96,52,p);
    const [x,y]=slot;
    const progress=back?.29*(1-ease(9.83,10.11,t))+.073*pulse(t,10.26,.083)+.032*pulse(t,10.47,.07):
      .051*ease(.43,.84,t)+.19*ease(1.34,2.25,t)+.42*ease(2.01,3.23,t)+.34*ease(3.15,4.23,t);
    const curves=sample([slot,
      [x+94,y+2,482,1008,423,1065],
      [355,1133,426,1193,561,1148+6*sin(t*6)],
      [674,1114,676,1014,793,989]]);
    hero(t,p,false);
    const tip=ribbon(curves,progress,false,t,back?1:0);
    if(progress<.014)hook(along(curves,12),34);
    signal(tip.x+11,tip.y-29,.53,pulse(t,.95,.19)*.76);
    if(back){
      const shine=1-ease(11.06,11.41,t);
      if(shine>0){
        const up=ease(10.16,10.56,t),target=world(159,-122+sin(7*t)*6,p);
        light(mix(tip.x+17,target[0],up),mix(tip.y-13,target[1],up),shine*(13+up*8),t,.73);
      }
      signal(...world(-56,-127,p),-.39,pulse(t,10.39,.16));
    }
    stamp(low.frame,0,0,144,1100);
    // Fingers fold over the foreground edge before the first step.
    const grip=(ease(.035,.43,t)-ease(1.32,1.61,t))+ease(11.43,11.67,t)-ease(11.76,12,t);
    if(grip>.01){
      group(108,870-42*grip,0,grip);
      cel('M5 -20 Q20 -13 13 5 C9 27 -13 19 -15 11 C-32 9 -32 -6 -20 -9 Q-24 -23 -10 -23Z',milk);
      stroke('M-20 -9 L-10 -7 M-15 11 L-7 9',2);end();
    }
    end();
  }
  function overhead(t){
    const q=t-6;
    const drift=.5-.5*cos((t-4.2)*1.04);
    group(-7-16*drift,-22+14*drift,0,1.045);
    stamp(high);
    const catchLight=ease(5.51,5.86,t);
    const fall=1-ease(8.87,9.29,t);
    const sweep=ease(6.38,8.64,t);
    const sunX=405+81*sweep+9*sin(3*q);
    const sunY=378-47*sweep+11*sin(q*3.6)-23*pulse(t,5.84,.14);
    group(sunX,sunY,-.512);
    poly([-600,-18,0,-4,0,8,-608,71],grad(-595,0,0,0,'#ffe6a900','#ffdb7c47','#ffffbd8f'));
    end();
    neighbors(Math.floor(t*15+1e-7)/15);
    const p={u:1+cos(q*3)*6-14*pulse(t,9.52,.15),v:1030+8*sin(q*3),a:-.22+.039*sin(3.45*q),k:2.08};
    const slot=world(99,53,p);
    const bend=sin(q*3.42)*16,flutter=sin(4*q)*15;
    const route=sample([slot,
      [390,1150+bend,646,1001+flutter,533+flutter,875],
      [432,751+bend,189+bend,823-flutter,188+bend,663],
      [187+bend,539+flutter,365+64*sweep,564+bend,sunX-11,sunY+35]]);
    const progress=(.30+.70*ease(4.19,5.8,t))*(1-.85*ease(9.16,9.97,t));
    const tip=ribbon(route,progress,true,t,catchLight);
    const held=ease(9.16,9.33,t);
    const sx=mix(sunX,tip.x+tip.u*30,held),sy=mix(sunY,tip.y+tip.v*30,held);
    light(sx,sy,32+7*pulse(t,5.98,.24)-10*held,t,1.26);
    signal(sx+35,sy-27,.94,pulse(t,6.13,.22));
    for(let i=0;i<17;i++){
      const f=(i*.381+t*.204)%1;
      const x=sunX-574*f,y=sunY+326*f+sin(t*4+i*24)*21;
      const r=1+2.6*(1+sin(i*7.3+6*t))*fall;
      star(x,y,r,'#fff2b6');
    }
    // Keep the out-of-focus hand on a small, separate plane.
    const fg=use(closeLayer.getContext('2d')); fg.clearRect(0,0,416,610);
    group(0,-690);hero(t,p,true);end();
    use(screen);screen.save();screen.filter='blur(2.65px)';
    stamp(closeLayer,0,690,416,610);screen.restore();
    end();
  }

  // Very short synthesized latch and wooden thud. No recorded or fetched audio.
  const raw=(new URLSearchParams(location.search).get('t')||'').trim();
  const still=(raw!==''&&Number.isFinite(parseFloat(raw))&&parseFloat(raw)>=0)||
    (!raw&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let audio;
  function unlock(){
    if(still||!window.AudioContext)return;
    if(!audio)audio=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }
  function latch(){
    if(!audio||audio.state!=='running')return;
    const at=audio.currentTime;
    for(const [hz,volume,delay,decay] of [[113,.17,0,.21],[62,.15,.02,.29],[189,.075,.014,.16],[912,.038,.022,.036],[664,.022,.088,.062]]){
      const o=audio.createOscillator(),v=audio.createGain(),a=at+delay;
      o.type=hz>500?'triangle':'sine';o.frequency.setValueAtTime(hz,a);
      o.frequency.exponentialRampToValueAtTime(hz*.72,a+decay);
      v.gain.setValueAtTime(.0001,a);v.gain.linearRampToValueAtTime(volume,a+.003);
      v.gain.exponentialRampToValueAtTime(.0001,a+decay);
      o.connect(v).connect(audio.destination); o.start(a);o.stop(a+decay+.01);
    }
  }
  if(!still){
    window.addEventListener('pointerdown',unlock,{passive:true});
    window.addEventListener('keydown',unlock);
  }
  use(screen);
  const start=performance.now();
  let last=-1,previous=0;
  function draw(t){
    if(t<4.2||t>=9.9)doorstep(t);else overhead(t);
    if(previous<10.09&&t>=10.09)latch();
    previous=t;
  }
  function frame(timestamp){
    const elapsed=Math.max(0,(timestamp-start)/1000);
    const bucket=Math.floor(elapsed*30+1e-6);
    if(bucket!==last||still){
      draw(elapsed%duration);last=bucket;
    }
    requestAnimationFrame(frame);
  }
  draw(0);requestAnimationFrame(frame);
})();
