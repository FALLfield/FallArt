'use strict';

const HOURS=['7 pm','8 pm','9 pm','10 pm'], TRANSIT=[62,54,45,14], HOME=[21,27,33,74];
const axisX=i=>110+i*167, axisY=p=>551-p*2.35;

// One stipple vocabulary for dots of ink on a curve, a facade or a figure.
function makePrint(){
  const ink=[], rnd=randomStream(912), dark='#46453F', gray='#77766E';
  function dot(x,y,r=.82,c=dark,a=.85){
    ink.push({x,y,r:r*(.86+.27*rnd()),c,a:a*(.84+.16*rnd())});
  }
  function line(x,y,X,Y,c=dark,gap=2.65,r=.82,a=.9){
    let n=Math.max(1,Math.round(Math.hypot(X-x,Y-y)/gap));
    for(let j=0;j<n;j++)dot(mix(x,X,j/n),mix(y,Y,j/n),r,c,a);
  }
  function path(arr,c,gap,r,a){
    for(let i=2;i<arr.length;i+=2)line(arr[i-2],arr[i-1],arr[i],arr[i+1],c,gap,r,a);
  }
  function oval(x,y,w,h,c=dark,gap=2.55,r=.84){
    let n=Math.max(6,Math.round(Math.PI*(w+h)/gap));
    for(let i=0;i<n;i++)dot(x+w*Math.cos(i*TAU/n),y+h*Math.sin(i*TAU/n),r,c);
  }
  // Local u follows the receding street. v is height above the pavement.
  function plane(x,y,slope=-.19){
    function p(arr,c=dark,g=2.48,r=.8,a=.95){
      path(arr.map((v,i)=>i%2?y+slope*arr[i-1]-v:x+v),c,g,r,a);
    }
    function box(u,v,w,h,c=dark,g=2.5,r=.8){
      p([u,v,u+w,v,u+w,v+h,u,v+h,u,v],c,g,r);
    }
    function shade(u,v,w,h,c=gray,d=4,r=.85,a=.84){
      for(let j=0,b=v+d/2;b<v+h;b+=d*.9,j++)
        for(let f=u+d*(j%2?.75:.25);f<u+w;f+=d)
          dot(x+f,y+slope*f-b,r,c,a);
    }
    return {p,box,shade};
  }
  // The faint angled ground screen becomes sparse at the trim.
  for(let j=-31;j<32;j++)for(let i=-36;i<37;i++){
    const u=i*9.4+(j%2)*4.7,v=j*9.1,x=360+u+.18*v,y=556+v-.18*u;
    const k=Math.pow(Math.abs(x-360)/343,4)+Math.pow(Math.abs(y-560)/264,4);
    if(k<1 && rnd()>.08+.34*k)dot(x,y,.69+.26*rnd(),gray,.43*(1-k**2));
  }
  const ground=ink.length;
  for(let i=0;i<4;i++){
    const x=axisX(i);
    for(let t=-1;t<=1;t++)line(x+t*2.18,Math.min(axisY(TRANSIT[i]),axisY(HOME[i]))+(t==0?0:1.3),
      x+t*2.18,[648,615,586,559][i],gray,2.55,.77,.87);
  }
  line(72,551,650,551,gray,2.35,.73,.73);
  for(const [series,c] of [[HOME,BLUE],[TRANSIT,GREEN]]){
    for(let i=0;i<3;i++){
      const x=axisX(i),y=axisY(series[i]),h=axisY(series[i+1])-y;
      for(let t=-1;t<=1;t++){
        for(let a=0;a<167;a+=2.52){
          let u=a+(t===0?1.26:0);
          if(i===2 && c===BLUE && Math.abs(u-28)<8)continue;
          if(u<11||u>156)continue;
          dot(x+u,y+h*u/167+t*2.25,.91,c,1);
        }
      }
    }
    for(let i=0;i<4;i++){
      let x=axisX(i),y=axisY(series[i]);
      for(let j=-5;j<=5;j++)for(let k=-6;k<=6;k++){
        const u=2.52*k+1.26*(j%2),v=j*2.22;
        if(u*u+v*v<144)dot(x+u,y+v,.95,c,1);
      }
    }
  }
  const chart=ink.length;
  function person(x,y,s=1,dir=1,sitting=false,book=false){
    function draw(list,c=dark,gap=2.2,r=.86){
      path(list.map((v,i)=>i%2?y-v*s:x+dir*v*s),c,gap*Math.min(1,s+.2),r*Math.min(1,s+.22));
    }
    oval(x,y-53*s,4.25*s,5.6*s,dark,2.12,.86*s);
    draw([-4,52,-4,56,-1,59,3,57,5,54,2,55,-2,54,-3,51]);
    draw([-2,48,-6,46,-8,40,-8,30,-6,24,5,24,6,33,5,44,2,48,-2,48]);
    for(let a=-5;a<5;a+=2.85)
      draw([a,26,a+1,44-Math.abs(a)],gray,3.28,.73);
    if(book){
      draw([-4,43,-3,34,8,32,10,35,1,38,0,43]);
      draw([5,39,10,37,16,40,18,46,12,43,7,45,5,39,11,37,12,43],dir>0?BLUE:GREEN,1.9,.82);
    }else draw([-4,44,-5,34,-2,26,0,27,-1,36,0,43,5,40,10,36,13,36]);
    if(!sitting){
      draw([-6,24,-5,13,-7,2,-7,0,0,0,-2,3,0,15,2,22,4,9,6,1,12,1,9,4,7,20,5,24]);
      draw([-3,23,-4,3, -2,2],gray,2.85,.76);
    }
  }
  function tree(x,y,s){
    for(let i=-2;i<=2;i++)line(x+i*2,y,x+i*1.6,y-s*(42+rnd()*13),gray,2.5,.84);
    for(let j=-14;j<14;j++)for(let i=-13;i<14;i++){
      const a=i*2.55+rnd()*1.9,b=j*2.5+rnd()*1.9;
      const f=Math.atan2(a,b);
      if(a*a+b*b<(26+Math.sin(f*5)*2.2+Math.cos(f*3)*2.1)**2 && rnd()<.84+b*.006)
        dot(x+s*a,y+s*(b-64),.75*s+.16,gray,.95);
    }
  }
  // Road, kerbstones, paths and patches of stippled shade
  line(41,810,678,689,gray,3,.68,.64);
  line(79,816,685,701,gray,3,.74,.8);
  for(let i=0;i<10;i++)line(92+i*59,824-11.21*i,117+i*59,819-11.21*i,gray,2.85,.74,.85);
  for(let j=0;j<4;j++)line(96,789+j*3,326,745+j*3,gray,4.8,.79,.56);
  for(let j=0;j<3;j++)line(421,750+j*3,658,705+j*3,gray,5,.71,.65);
  // A row of flats, with recessed windows, cornices and a shop canopy.
  function building(x,y,w,h,n){
    const {box,p,shade}=plane(x,y);
    const side=plane(x-32,y-28,.875);
    side.box(0,0,32,h);
    side.shade(0,1,32,h-2,gray,5,.72,.72);
    for(let i=0;i<n;i++){
      side.box(10,20+i*47,10,19);
      side.shade(10,20+i*47,10,19,dark,3.3);
    }
    box(0,0,w,h);
    shade(1,2,w-2,h-3,gray,7.2,.69,.6);
    box(-3,h,w+6,5);
    p([-3,h+5,-37,h+41,w-32,h+41,w+3,h+5]);
    p([-37,h+41,-37,h+35,-3,h],gray);
    for(let i=0;i<10;i++)p([-3-3.3*i,h+7+3.3*i,w-3-3.3*i,h+7+3.3*i],gray,4,.72,.83);
    p([w-53,h+32,w-53,h+53,w-41,h+53,w-41,h+25,w-45,h+25,w-53,h+32]);
    p([w-53,h+53,w-59,h+59,w-47,h+59,w-41,h+53,w-54,h+53,w-54,h+30]);
    p([w-59,h+59,w-59,h+36,w-54,h+30]);
    const cols=Math.floor(w/36),step=w/cols;
    for(let a=0;a<cols;a++){
      let u=step*(a+.5)-11;
      for(let j=1;j<n;j++){
        const v=h-39-(j-1)*45;
        const lit=(a+j)%3!==0;
        const color=lit?BLUE:gray;
        box(u,v,22,28,color); box(u-2,v-3,26,3);
        shade(u+1,v,20,27,color,lit?3.18:4.8,.9);
        p([u+11,v,u+11,v+28],dark);p([u,v+18,u+22,v+18]);
        if(lit){
          p([u+2,v+27,u+3,v+17,u+6,v+13,u+4,v+1],dark,2.45,.92);
          p([u+19,v+27,u+16,v+12,u+19,v+1],dark);
          if(a%2===0){
            oval(x+u+9,y-.19*(u+9)-v-11,2.8,3.1,dark,1.92,1);
            p([u+5,v,u+5,v+7,u+9,v+8,u+13,v+6,u+15,v+9,u+18,v+11,u+16,v+5,u+11,v+2],dark,1.8,.95);
          }
        }
      }
      if(a===0){
        box(u,0,23,44);shade(u+1,1,21,42,gray,3.4,.77);
        box(u+3,19,17,21,BLUE);p([u+11,19,u+11,40]);p([u+4,16,u+7,16]);
        p([u,0,u+4,-4,u+29,-4,u+23,0]);
      }else{
        box(u-3,10,28,32,BLUE);shade(u-2,11,27,31,BLUE,3.15,.85);
        p([u+11,10,u+11,42]);box(u-4,7,30,3);
        p([u-4,43,u+26,43,u+33,34,u+3,34,u-4,43]);
        for(let k=0;k<6;k++)p([u-2+k*5,43,u+5+k*5,34],k%2?BLUE:gray,2.3,.96);
      }
    }
  }
  building(429,741,112,142,3);
  building(546,719,106,109,2);
  tree(660,721,.88);
  tree(382,737,1.04);
  tree(63,745,.94);
  // Street lamps and stop marker
  function lamp(x,y,h){
    const {p,box,shade}=plane(x,y,0);
    box(-2,0,4,h);box(-4,0,8,12);
    p([-4,h,-8,h+16,8,h+16,4,h,-4,h,0,h+16,4,h]);
    p([-10,h+16,0,h+23,10,h+16,-10,h+16]);
    shade(-5,h+3,10,12,gray,3.1);
  }
  lamp(353,756,105);lamp(587,726,86);
  // A tram, seen from above, with two sets of folding doors
  const car=plane(96,780),front=plane(62,751,29/34);
  const {p,box,shade}=car;
  front.p([0,8,0,84,4,90,34,90,34,8,0,8]);
  front.box(4,37,26,34);front.shade(4,38,26,32,GREEN,3.15,.9);
  front.p([17,37,17,71]);front.box(8,76,18,6);
  front.shade(1,12,32,17,gray,4);
  front.p([0,17,34,17,34,10,0,10]);
  for(let i of [6,28])oval(62+i,728+i*29/34,2.6,3.3,dark,1.88);
  box(0,8,223,82);box(0,82,223,8);
  p([0,90,-34,125,189,125,223,90]);
  for(let i=0;i<9;i++)p([-2-3.7*i,92+i*3.8,220-i*3.7,92+i*3.8],gray,3.9,.72);
  for(let i of [22,148]){
    p([i,102,i-9,111,i-9,116,i+28,116,i+37,107,i+37,102,i,102,i,107,i-9,116]);
    p([i,107,i+37,107]);shade(i+1,102,35,5,gray,3);
  }
  for(let i=0;i<8;i++){
    let u=7+i*26.45;
    if(i===0 || i===5){
      box(u,10,22,66);p([u+11,10,u+11,76]);box(u+2,33,7,39);box(u+13,33,7,39);
      shade(u+2,34,18,37,GREEN,3.3,.8);
      shade(u+1,11,20,19,gray,4,.76);
    }else{
      box(u,39,22,37);shade(u+1,40,21,35,GREEN,3.04,.92);
      p([u,67,u+22,67]);p([u,36,u+22,36]);
      if(i!==4)person(96+u+10,780-.19*(u+10)-22,.73,i%2?1:-1,true,true);
      shade(u,18,22,15,gray,5,.79);
    }
  }
  for(let j=0;j<3;j++)p([0,12+j*2.45,223,12+j*2.45],GREEN,2.7,.8);
  for(let u of [45,117,196]){
    let y=775-.19*u;
    for(let s of [9.2,6.4,3])oval(96+u,y,s*.85,s,dark,2,.93);
  }
  person(338,771,1.04,1,false,true);
  person(407,766,1.08,-1);
  person(459,752,.97,1);
  person(482,749,1.07,-1);
  person(621,723,.94,-1,false,true);
  return {ink,ground,chart};
}
