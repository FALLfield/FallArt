"use strict";

function figure(m,x,z,walking=false) {
  // A folded coat, hood and boots. There is no facial surface or portrait detail.
  const shift=walking?.15:0;
  const p=(a,b,c)=>[x+a,b,z+c];
  for(const s of [-1,1]){
    const knee=p(s*.104,.48,s*shift-.025), ankle=p(s*.122,.12,s*shift*1.5);
    m.tube(p(s*.088,.91,0),knee,.106,"cloth",8,.08,true,.88);
    m.tube(knee,ankle,.081,"cloth",8,.061,true,.82);
    m.beam(ankle,p(s*.128,.069,s*shift*1.5-.14),.135,.105,"boot");
  }
  const rings=[[.80,.212,.137],[.91,.195,.131],[1.24,.191,.12],[1.38,.222,.105],[1.45,.13,.09]];
  let last;
  for(const [h,w,d] of rings){
    const row=Array.from({length:12},(_,i)=>p(w*Math.cos(i*TAU/12),h+.014*Math.sin(i*2),d*Math.sin(i*TAU/12)));
    if(last)for(let i=0;i<12;i++){const j=(i+1)%12;m.face([last[i],last[j],row[j],row[i]],"cloth",.85+.085*Math.cos(i*2.1));}
    last=row;
  }
  for(const s of [-1,1]){
    const elbow=p(s*.243,1.13,-s*shift*.4),hand=p(s*.25,.87,-.035-s*shift*.7);
    m.tube(p(s*.186,1.348,0),elbow,.08,"cloth",9,.069);
    m.tube(elbow,hand,.068,"cloth",9,.049);
    m.tube(hand,add(hand,[0,-.09,0]),.043,"boot",8,.028);
  }
  m.tube(p(0,1.39,0),p(0,1.53,0),.097,"boot",12,.086);
  m.tube(p(0,1.475,-.012),p(-.013,1.62,0),.078,"cloth",12,.110);
  m.tube(p(-.013,1.62,0),p(-.018,1.723,.012),.112,"cloth",12,.065);
  m.tube(p(-.018,1.723,.012),p(-.018,1.738,.012),.065,"cloth",12,.037);
}
function wallCracks(m,x,y,z,length,count=1) {
  for(let n=0;n<count;n++){
    let a=[x+m.rand(-.4,.4),y+m.rand(-.2,.2),z];
    const steps=13;
    for(let k=0;k<steps;k++){
      const b=[a[0]+m.rand(-.14,.14),a[1]-length*m.rand(.6,1.4)/steps,z];
      const w=m.rand(.004,.012);
      m.face([a,[a[0]+w,a[1],z],[b[0]+w*.6,b[1],z],b],"soot",m.rand(1.1,1.4));
      if(k===5 || k===9)m.face([b,[b[0]+w,b[1],z],[b[0]+m.rand(-.4,.4),b[1]-.2,z]],"soot",1.35);
      a=b;
    }
  }
}
function hall(){
  const m=new Mesh(1601);
  m.box(0,-.20,11,34,.4,48,"floor");
  m.box(-4.64,6.20,11,.90,12.4,25,"lime",.94);
  m.box(-4.64,18.49,11,.90,3.93,25,"concrete",.79);
  for(let j=0;j<6;j++){
    const z=1.10+j*3.87;
    m.box(-4.53,14.50,z,.08,4.14,3.85,"pane",1.09);
    m.box(-4.40,14.50,z+1.92,.23,4.19,.095,"iron");
  }
  m.box(-4.32,12.40,11,.54,.19,25,"concrete",.86);
  m.box(11.45,9.1,12,.9,18.2,26,"skin");
  // The window band is a real opening in the concrete shell.
  m.box(2,6.2,23.44,18.9,12.4,.88,"skin");
  m.box(2,18.52,23.44,18.9,3.94,.88,"concrete",.78);
  m.box(2,12.37,22.92,18.8,.21,.67,"concrete",.91);
  m.box(2,16.69,22.98,18.8,.28,.69,"concrete",.84);
  for(let j=0;j<6;j++){
    const x=-6.58+j*3.09;
    m.box(x+1.545,14.53,23.42,3.085,4.10,.042,"milkglass",m.rand(.95,1.07));
    m.box(x,14.53,23.11,.107,4.16,.27,"iron",.94);
    m.box(x+1.55,15.89,23.19,3.07,.047,.105,"zinc",.87);
    m.box(x+.067,14.53,23.12,.021,4.15,.15,"zinc",1.03);
  }
  for(const y of [12.52,16.55]) m.box(2,y,23.14,18.8,.109,.30,"iron");
  for(const z of [2.1,9.9,17.7]){
    m.box(-4.18,7.7,z,.35,15.4,.56,"concrete",.90);
    m.box(-4.02,13.17,z,.53,.42,.76,"skin");
    m.box(-4.06,15.84,z,.88,2.9,.76,"concrete",.82);
  }
  m.box(2,20.15,10.8,23,.68,28,"soot");
  for(const z of [5,11,17.6,23])m.box(2,19.44,z,20,1.28,.68,"concrete",.70);
  // A sealed maintenance opening and a buckled louvre sit low on the huge wall.
  const hx=-1.52;
  m.box(hx,5.12,22.93,2.89,4.25,.20,"concrete",1.06);
  m.box(hx,5.16,22.805,2.61,3.97,.08,"dark",.83);
  for(let j=0;j<16;j++){
    const y=3.34+j*.242, damaged=j>=6 && j<=9;
    const end=damaged?.19+j*.014:1.28;
    m.beam([hx-1.28,y,22.748],[hx+end,y+(damaged?-.09:0),22.749],.063,.185,"zinc",m.rand(.63,.83));
    if(damaged)m.beam([hx+end,y-.09,22.74],[hx+.97,y-.22,22.56],.04,.156,"iron",.97);
  }
  for(const dx of [-1.36,1.36])m.box(hx+dx,5.14,22.69,.07,4.18,.13,"rust",.92);
  m.wire([hx-1.23,7.32,22.72],[hx+.08,7.20,22.67],.24,.012);
  m.sweep([[-3.81,12.35,22.87],[-3.86,9.1,22.89],[-3.77,6.37,22.86],[-3.86,2.11,22.88],[-3.67,.37,22.75],[-3.42,.031,22.44]],.022,"wire",7);
  for(let i=0;i<20;i++)wallCracks(m,m.rand(-6.3,10.8),m.rand(1.4,12.3),22.993,m.rand(.38,2.27));
  for(let j=0;j<130;j++){
    const x=m.rand(-6.3,10),z=j<98?22.98-2.7*m.random()**3:m.rand(1,22);
    m.debris(x,.002,z,m.rand(.014,.094),j%5?"concrete":"rust",m.rand(.61,1.03));
  }
  const looseCable=Array.from({length:43},(_,i)=>[-2.8+.093*i+.54*Math.sin(i*.24),.022,16.1+.38*Math.sin(i*.35)+.026*i]);
  m.sweep(looseCable,.016,"wire",6);
  figure(m,2.05,21.34);
  return {m,eye:[-.94,1.38,-.72],aim:[.68,8.12,22.8],fov:52,light:[-.59,.75,.37],type:0,
    // The dust shaft crosses the opening obliquely.
    air:[.13,.57],fog:[159,161,153],fogRate:.0016};
}

function windowFrame(m,side,along,base,w,h,wallX,boarded=false){
  const x=wallX+side*.038;
  m.box(x,base+h/2,along,.10,h,w,"dark",.82);
  for(const dz of [-w/2,w/2])m.box(x+side*.07,base+h/2,along+dz,.17,h+.16,.10,"iron");
  m.box(x+side*.10,base-.04,along,.30,.144,w+.32,"concrete");
  m.box(x+side*.045,base+h+.04,along,.16,.118,w+.21,"concrete",.92);
  if(boarded){
    for(let j=0;j<5;j++)m.box(x+side*.09,base+h/2,along+(j-2)*w/5,.055,h-.12,w*.186,"wood",m.rand(.72,1.13));
    m.beam([x+side*.16,base+.20,along-w*.46],[x+side*.16,base+h*.79,along+w*.45],.06,.15,"wood",.92);
  }else{
    for(let j=0;j<3;j++)for(let k=0;k<2;k++){
      if(m.random()<.26)continue;
      m.box(x+side*.057,base+h*(k+.5)/2,along+w*((j+.5)/3-.5),.05,h*.47,w*.30,"pane",m.rand(.49,.89));
    }
    m.box(x+side*.12,base+h*.5,along,.085,.046,w,"iron");
  }
}
function truss(m,a,b,height,bays,mat="iron"){
  const lift=[0,height,0];
  for(const d of [0,height])m.beam(add(a,[0,d,0]),add(b,[0,d,0]),.11,.123,mat);
  for(let j=0;j<bays;j++){
    const p=add(a,mul(sub(b,a),j/bays)),q=add(a,mul(sub(b,a),(j+1)/bays));
    m.beam(p,add(p,lift),.065,.078,mat);
    m.beam(j%2?add(p,lift):p,j%2?q:add(q,lift),.068,.081,mat);
  }
}
function alley(){
  const m=new Mesh(1602);
  m.box(0,-.25,34,63,.5,107,"street");
  // Left shell. Missing courses, exposed slab noses and deep empty bays share real depth.
  const edge=-4.45, start=3.4, span=4.22, story=3.22, bays=7;
  const levels=[6,5,5,6,4,3,3];
  for(let b=0;b<bays;b++){
    const z=start+b*span, levelsHere=levels[b];
    m.box(edge-.20,levelsHere*story/2,z,.56,levelsHere*story+.38,.46,"concrete",.94);
    for(let f=0;f<=levelsHere;f++){
      const floorY=f*story;
      m.box(edge-3.13,floorY+.11,z+span/2,6.64,.25,span+.02,"concrete",m.rand(.78,.99));
      if(f===levelsHere){
        for(let n=0;n<4;n++){
          const p=[edge-.14+m.rand(-.12,.12),floorY+.22,z+m.rand(-.13,.13)];
          m.sweep([p,add(p,[0,m.rand(.21,.50),0]),add(p,[m.rand(-.24,.21),m.rand(.54,.96),m.rand(-.16,.16)])],.013,"rust",5);
        }
        continue;
      }
      const h=story-.29, front=edge-.47, lower=floorY+.24;
      m.box(edge-5.96,lower+h/2,z+span*.5,.32,h,span,"darkbrick",.69);
      m.box(edge-3.1,lower+h/2,z+.07,5.55,h,.20,"darkbrick",.80);
      const broken=(b+2*f)%4!==1 || f===levelsHere-1;
      const mat=(b+f)%6?"brick":"lime";
      if(broken){
        const columns=9;
        const cut=m.rand(2,5), slope=m.rand(.17,.52);
        for(let j=0;j<columns;j++){
          const height=clamp(.25+Math.max(0,Math.abs(j-cut)-.85)*slope+m.rand(-.24,.17)+((b+f)%3===0?1.04:0),.10,h);
          const ch=Math.min(h,Math.ceil(height/.14)*.14);
          m.box(front,lower+ch/2,z+.22+(j+.5)*(span-.41)/columns,.28,ch,(span-.41)/columns+.002,mat,m.rand(.92,1.03));
          if(ch<h-.1 && j%3===0)m.debris(front,lower+ch,z+.22+(j+.5)*(span-.41)/columns,.144,"fracture");
        }
        if((b+f)%3===0)m.beam([front,lower+.6,z+.29],[front-.22,lower+h-.09,z+span-.35],.081,.12,"wood",.84);
      }else{
        m.box(front,lower+h/2,z+span/2,.28,h,span-.39,mat);
        if(f>0)windowFrame(m,1,z+span*.57,lower+.81,1.43,1.53,front+.16,(b+f)%3===0);
      }
    }
  }
  // Two continuous right-hand street elevations and a parapet with a drip edge.
  for(const [z0,z1,h] of [[-2,22.4,15.9],[22.45,39.8,9.7]]){
    const x=4.13, len=z1-z0, zc=(z0+z1)/2;
    m.box(x+.28,3.38,zc,.56,6.76,len,"whitebrick",1.04);
    m.box(x+.32,(h+6.76)/2,zc,.56,h-6.76,len,"darkbrick",.92);
    m.box(x+.04,6.79,zc,.28,.15,len+.04,"lime",.91);
    m.box(x+.21,h+.06,zc,.74,.21,len+.13,"concrete",.79);
    m.box(x+.28,h/2,z1+.09,.6,h,.18,"brick");
    for(let z=z0+3.20;z<z1-.6;z+=4.17){
      windowFrame(m,-1,z,7.84,1.66,2.07,4.15,m.random()<.22);
      if(h>13)windowFrame(m,-1,z,12.2,1.62,1.82,4.15,m.random()<.3);
    }
  }
  for(const z of [6.7,17.9,28.6]){
    const x=3.91;
    m.sweep([[x+.07,12.94,z],[x,12.64,z],[x,7.14,z],[x-.10,6.81,z],[x-.10,.42,z],[x-.17,.22,z-.13]],.072,"zinc",13);
    for(const y of [.87,3.68,6.32,9.13,12.1]){
      m.tube([x-(y<7?.10:0),y-.033,z],[x-(y<7?.10:0),y+.033,z],.086,"iron",15);
    }
  }
  windowFrame(m,-1,12.26,2.61,1.63,2.14,4.11,true);
  windowFrame(m,-1,20.15,2.88,.92,1.29,4.11);
  m.box(4.06,1.65,26.24,.19,3.27,2.13,"iron",.84);
  for(let i=0;i<10;i++)m.box(3.946,1.62,25.31+.201*i,.037,3.15,.065,"zinc",.73);
  for(const z of [5.2,11.50,21.16,32.6])m.box(4.10,.16,z,.25,.32,.90,"concrete",.80);
  // A distant enclosed conveyor crosses the lane. Glazing is broken in a few bays.
  const bridge=33.7;
  m.box(-.10,5.52,bridge,9.77,.25,2.24,"concrete",.86);
  m.box(-.10,7.69,bridge,9.84,.20,2.36,"zinc",.86);
  for(const z of [bridge-1.01,bridge+1.01]){
    truss(m,[-4.94,5.66,z],[4.74,5.66,z],1.90,9);
    for(let i=0;i<9;i++){
      const x=-4.94+(i+.5)*9.68/9;
      if(i%4!==1)m.box(x,6.91,z+.05,1.00,1.23,.022,"pane",m.rand(.55,.92));
      m.box(x,5.91,z+.05,1.05,.49,.027,"zinc",m.rand(.78,1.09));
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<5;j++){
      const z=40+j*5.0, x=side*(4.2+m.rand(-.32,1.7)),h=m.rand(5.2,11.3);
      m.box(x+side*2.54,h/2,z,5.1,h,4.97,j%2?"concrete":"whitebrick",.89);
      m.box(x+side*2.45,h+.06,z,5.36,.18,5.22,"iron");
      for(let f=1;f<h-1.6;f+=2.8)windowFrame(m,-side,z,f,1.76,1.54,x);
    }
  }
  m.box(.9,4.7,70,19.3,9.4,5.0,"lime",.88);
  for(let j=0;j<8;j++)m.box(-7+j*2.04,5.3,67.46,1.19,2.36,.12,"pane",.73);
  m.tube([-2.2,8.9,68],[-2.2,21.8,68],.77,"brick",30,.44);
  m.tube([-2.2,21.6,68],[-2.2,21.98,68],.55,"concrete",28);
  m.tube([2.3,10,58],[2.3,11.9,58],1.20,"zinc",28);
  for(const xx of [1.57,3.02])for(const zz of [57.4,58.6])m.beam([xx,7.8,zz],[xx,10,zz],.074,.074,"iron");
  for(let j=0;j<5;j++){
    const z=15+j*8.05;
    m.wire([-4.42,8.9+Math.sin(j),z],[4.02,8.1+j*.29,z+2.15],.62+j*.10,.013);
  }
  m.wire([-4.4,8.9,15],[-4.55,9.8,31.2],.87,.021);
  // Bricks settle along both kerbs. Larger fragments anchor the fine shingle.
  for(let i=0;i<1100;i++){
    const side=m.random()<.55?-1:1, z=m.rand(1.9,46);
    const bound=side<0?4.28:3.99;
    const scatter=m.random()**2.55;
    const x=side*(bound-scatter*(1.25+.59*Math.sin(z*.72+side)));
    const size=m.rand(.029,.245)*(1-.38*scatter);
    const mat=["fracture","brick","concrete","chalk","darkbrick"][Math.floor(m.rand(0,5))];
    m.debris(x,.012+(1-scatter)**5*.14*(.6+.4*Math.cos(z*.7)),z,size,mat,m.rand(.7,1.17));
  }
  for(let j=0;j<160;j++)m.debris(m.rand(-3.6,3.5),.002,m.rand(2.9,32),m.rand(.012,.070),"fracture",m.rand(.6,1.06));
  for(let j=0;j<28;j++){
    const z=m.rand(5,30),s=j%2?1:-1,x=s*m.rand(2.7,4.0);
    m.beam([x,.06,z],[x-s*m.rand(.13,.95),m.rand(.04,.45),z+m.rand(.65,2.1)],m.rand(.06,.16),m.rand(.03,.07),j%4?"wood":"rust");
  }
  for(let j=0;j<75;j++){
    const s=j%2?1:-1,offset=m.random();
    m.debris(s*(1.12+offset*1.96),.004,5.3+offset*2.4+m.rand(-.89,.89),m.rand(.031,.164),"fracture",m.rand(.65,1.13));
  }
  const pole=[-3.62,0,23.7];
  m.tube(pole,[-3.48,8.81,23.7],.084,"zinc",14,.053);
  m.beam([-3.48,8.78,23.7],[-1.19,8.92,23.53],.067,.095,"iron");
  m.box(-1.28,8.85,23.53,.51,.12,.20,"zinc",.79);
  m.box(.76,.009,7.35,.51,.02,.88,"dark");
  for(let j=0;j<10;j++)m.box(.76,.027,6.96+j*.086,.50,.025,.031,"iron");
  figure(m,-1.04,16.2,true);
  return {m,eye:[.24,1.64,-1.62],aim:[1.22,4.20,26.6],fov:57,light:[-.49,.75,.46],type:1,
    air:[.51,.44],fog:[196,197,185],fogRate:.0086};
}


function openPipe(m,front,direction,r,length,count,finish="pipe") {
  const axis=unit(direction), [u,v]=basis(axis);
  const at=(x,y,d)=>add(front,add(mul(axis,d),add(mul(u,x),mul(v,y))));
  const pt=(rad,a,d)=>at(rad*Math.cos(a),rad*Math.sin(a),d);
  const ring=(inner,outer,d0,d1,material,tone=1)=>{
    const n=count*8;
    for(let j=0;j<n;j++){
      const a=TAU*j/n,b=TAU*(j+1)/n;
      m.face([pt(inner,a,d0),pt(inner,b,d0),pt(outer,b,d1),pt(outer,a,d1)],material,tone);
    }
  };
  const outer=r*1.39, inner=r*.983, pitch=(outer+inner)*.5, thick=r*.146;
  // Each bolt station is an annular sector with a circular hole cut through it.
  // Map an O-shaped strip to the four edges of the sector, leaving the bore empty.
  for(let k=0;k<count;k++){
    const center=k*TAU/count,n=24;
    const boundary=[],hole=[],back=[];
    for(let j=0;j<n;j++){
      const a=TAU*j/n, cs=Math.cos(a),sn=Math.sin(a),span=Math.max(Math.abs(cs),Math.abs(sn));
      const radial=pitch+.5*(outer-inner)*cs/span, theta=center+Math.PI/count*sn/span;
      const dx=r*.094*cs,dy=r*.094*sn;
      const xx=(pitch+dx)*Math.cos(center)-dy*Math.sin(center);
      const yy=(pitch+dx)*Math.sin(center)+dy*Math.cos(center);
      boundary.push(pt(radial,theta,0));
      hole.push(at(xx,yy,0)); back.push(at(xx,yy,thick));
    }
    for(let j=0;j<n;j++){
      const l=(j+1)%n;
      m.face([hole[j],hole[l],boundary[l],boundary[j]],"flange");
      m.face([hole[j],back[j],back[l],hole[l]],"bore",.85);
      m.face([back[j],back[l],add(boundary[l],mul(axis,thick)),add(boundary[j],mul(axis,thick))],"rust",.78);
    }
    if(k%7===2 || k%11===4){
      const x=pitch*Math.cos(center), y=pitch*Math.sin(center);
      m.tube(at(x,y,-.022*r),at(x,y,.18*r),.118*r,"cut",18);
      m.tube(at(x,y,-.095*r),at(x,y,-.02*r),.126*r,"rust",6);
      m.tube(at(x,y,-.13*r),at(x,y,-.092*r),.061*r,"cut",14);
    }
  }
  ring(outer,outer,0,thick,"rust");
  ring(outer-.012*r,outer,0,.018*r,"cut",1.08);
  ring(inner,inner,-.019*r,0,"cut");
  ring(.932*r,inner,-.019*r,-.019*r,"cut");
  ring(.928*r,.932*r,.017*r,-.019*r,"bore");
  ring(.916*r,.928*r,.017*r,.017*r,"flange");
  ring(.916*r,.916*r,.017*r,length,"bore",.72);
  m.tube(at(0,0,thick),at(0,0,length),r*1.035,finish,64,r*1.035,false);
  m.tube(at(0,0,length),at(0,0,length+.025),r*1.035,"dark",58);
  for(const offset of [.55,length*.56,length*.88]){
    ring(r*1.041,r*1.064,offset,offset+.018,"cut",.77);
    ring(r*1.064,r*1.041,offset+.018,offset+.046,"rust");
  }
}
function elbowPipe(m,points,r,mat,sides=22) {
  // Quadratic fillets at orthogonal fittings have the same diameter as the pipe.
  const path=[points[0]], trims=[];
  for(let i=1;i<points.length-1;i++){
    const b=points[i],a=points[i-1],c=points[i+1];
    const d=Math.min(r*1.77,Math.hypot(...sub(b,a))*.35,Math.hypot(...sub(c,b))*.35);
    const enter=add(b,mul(unit(sub(a,b)),d)), leave=add(b,mul(unit(sub(c,b)),d));
    path.push(enter);
    for(let j=1;j<=9;j++){
      const t=j/9,s=1-t;
      path.push(add(add(mul(enter,s*s),mul(b,2*s*t)),mul(leave,t*t)));
    }
    trims.push([enter,unit(sub(b,a))],[leave,unit(sub(c,b))]);
  }
  path.push(points[points.length-1]);
  m.sweep(path,r,mat,sides);
  for(const [p,d] of trims)m.tube(add(p,mul(d,-.018)),add(p,mul(d,.018)),r*1.055,"rust",sides);
}
function valve(m,p,r) {
  m.tube(add(p,[0,0,.04]),add(p,[0,0,-.24]),r*.19,"cut",12);
  const pts=[];
  for(let j=0;j<=36;j++)pts.push(add(p,[r*Math.cos(TAU*j/36),r*Math.sin(TAU*j/36),-.24]));
  m.sweep(pts,r*.076,"rust",8);
  for(let j=0;j<5;j++)m.beam(add(p,[0,0,-.24]),pts[Math.floor(j*36/5)],r*.064,r*.081,"rust");
}
function machinery(){
  const m=new Mesh(1603);
  m.box(0,-.21,8,20,.42,27,"floor",.60);
  m.box(-5.9,4.2,8,.55,8.4,25,"skin",.76);
  m.box(5.95,4.2,8,.55,8.4,25,"darkbrick",.80);
  m.box(0,2,17.7,12,4,.55,"whitebrick",.70);
  m.box(0,7.26,17.7,12,3.65,.55,"skin",.68);
  m.box(0,4.72,17.8,12,1.44,.14,"pane",1.42);
  for(let x=-5.8;x<6;x+=1.26)m.box(x,4.73,17.56,.07,1.52,.17,"iron");
  m.box(0,8.25,8.3,16,.48,25,"concrete",.69);
  for(const z of [1.5,5.5,9.5,13.5,17.5]){
    m.box(0,7.75,z,12,.54,.145,"iron",.72);
    for(const h of [7.46,8.04])m.box(0,h,z,12,.074,.369,"rust",.86);
  }
  // Back pressure vessels and their weight-bearing piers.
  openPipe(m,[-2.42,1.52,7.35],[.18,.018,1],.92,5.5,16,"pipe");
  openPipe(m,[-.59,1.23,10.2],[.08,.008,1],.64,4.1,14,"rust");
  for(const [x,z,w,h] of [[-2.42,7.9,1.35,.82],[-2.02,11.9,1.30,.80],[-.61,10.6,.93,.8],[1.32,4.72,2,.95],[3.15,8.8,2.12,1.1]]){
    m.box(x,h*.43,z,w+.29,h*.86,.76,"concrete",.62);
    m.box(x,h*.91,z,w,.18,.67,"rust",.90);
    m.box(x,h+.09,z,w*.75,.29,.50,"iron");
  }
  const foregroundStart=m.tris.length;
  openPipe(m,[1.13,2.48,4.08],[.49,.068,1],1.50,7.6,24,"pipe");
  for(let i=foregroundStart;i<m.tris.length;i++)m.tris[i].foreground=true;
  // Overhead manifolds with bolted couplings, return bends and hanging brackets.
  elbowPipe(m,[[-4.75,.2,10.6],[-4.75,4.84,10.6],[-2.40,4.84,10.6],[-2.40,4.84,6.5],[2.27,4.84,6.5],[2.27,2.8,6.5]],.285,"pipe",28);
  elbowPipe(m,[[-5.2,5.69,2],[-2.18,5.69,2],[-2.18,5.69,11.1],[.69,5.69,11.1],[.69,.40,11.1]],.179,"rust");
  elbowPipe(m,[[-3.53,.12,12.6],[-3.53,3.78,12.6],[-1.53,3.78,12.6],[-1.53,3.78,8.28],[-2.17,3.78,8.28],[-2.17,2.18,8.28]],.152,"rust");
  for(let j=0;j<5;j++){
    const x=-4.31+.64*j,h=6.27+.20*(j%3),r=j===1?.24:.081+.022*(j%3);
    elbowPipe(m,[[x,h,-3],[x,h,14.22+j*.52],[x+1.20,h,14.22+j*.52],[x+1.20,2.72,14.22+j*.52]],r,j%2?"zinc":"iron",18);
    for(const z of [2.67,6.67,10.67]){
      m.tube([x,h,z-.058],[x,h,z+.058],r*1.18,"rust",18);
      m.beam([x,h+r,z],[x,7.95,z],.026,.038,"iron");
    }
  }
  for(const x of [-1.94,-.20,1.39]){
    m.tube([x-.055,4.84,6.50],[x+.055,4.84,6.50],.395,"flange",32);
    for(let j=0;j<8;j++){
      const yy=4.84+.34*Math.sin(TAU*j/8),zz=6.50+.34*Math.cos(TAU*j/8);
      m.tube([x-.08,yy,zz],[x+.09,yy,zz],.035,"rust",6);
    }
  }
  m.tube([-1.57,4.84,6.49],[-1.57,5.21,6.49],.114,"rust",16);
  valve(m,[-1.57,5.17,6.40],.261);
  valve(m,[-3.52,2.42,12.47],.305);
  for(let j=0;j<5;j++){
    const x=-4.87+j*.64;
    m.tube([x,.2,16.73],[x,3.53+.17*(j%2),16.73],.09,"iron",15);
    m.box(x,2.49,16.62,.36,.46,.21,"zinc",.76);
  }
  for(let j=0;j<6;j++)
    m.wire([-5.43,6.35+j*.08,6.7],[2.34,7.48,7.43+j*.22],.70+.14*j,.014);
  for(let j=0;j<370;j++){
    const x=m.rand(-5.3,5.3),z=m.rand(1.05,16.7);
    m.debris(x,.008,z,m.rand(.025,.143),j%4?"fracture":"rust",m.rand(.57,1.03));
  }
  for(let j=0;j<8;j++){
    const x=m.rand(-4.2,3.8),z=m.rand(2.4,9.6);
    m.beam([x,.05,z],[x+m.rand(-1.4,1.4),.08,z+m.rand(.62,2.5)],.067,.039,"rust");
  }
  return {m,eye:[-.38,1.26,-1.4],aim:[-.21,2.81,8.15],fov:57,light:[-.84,.43,-.32],type:2,
    air:[.20,.58],fog:[69,77,73],fogRate:.0068};
}
