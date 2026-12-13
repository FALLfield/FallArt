'use strict';
const Atelier = (() => {
  const W = 900, H = 1600, D = 1.2, TAU = Math.PI * 2;
  const {sin, cos, sqrt, abs, min, max, floor, exp, pow} = Math;
  const sat = v => min(1, max(0, v));
  const mix = (a,b,t) => a+(b-a)*t;
  function smooth(a,b,x) {
    const f = sat((x-a)/(b-a));
    return f*f*(3-2*f);
  }
  function random(seed) {
    return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0)/4294967296);
  }
  const rng = random(75041);
  const table = Float32Array.from({length: 65536}, () => rng() * 2 - 1);
  function noise(x,y) {
    const a=floor(x), b=floor(y);
    const i=(a&255)+((b&255)<<8), j=((a+1)&255)+((b&255)<<8);
    const u=smooth(0,1,x-a), v=smooth(0,1,y-b);
    return mix(mix(table[i],table[j],u),mix(table[(i+256)&65535],table[(j+256)&65535],u),v);
  }
  function layer(w=W,h=H,d=D) {
    const plane=document.createElement('canvas');
    plane.width=Math.ceil(w*d);
    plane.height=Math.ceil(h*d);
    const c=plane.getContext('2d');
    c.setTransform(d,0,0,d,0,0);
    c.w=w; c.h=h; c.d=d;
    return c;
  }
  function paste(c,src,x=0,y=0,w=src.w,h=src.h) {
    c.drawImage(src.canvas,x,y,w,h);
  }
  function path(c,p,col,width=0) {
    if (typeof p==='string') p=new Path2D(p);
    if(width) {c.strokeStyle=col; c.lineWidth=width; c.stroke(p);}
    else {c.fillStyle=col; c.fill(p);}
    return p;
  }
  function oval(c,x,y,a,b,col,rot=0) {
    c.beginPath(); c.ellipse(x,y,a,b,rot,0,TAU);
    c.fillStyle=col; c.fill();
  }
  function ramp(grad,stops) {
    stops.forEach(([offset,col])=>grad.addColorStop(offset,col));
    return grad;
  }
  function line(c,x,y,x2,y2,...stops) {
    return ramp(c.createLinearGradient(x,y,x2,y2),stops);
  }
  function glow(c,x,y,rx,ry,col,rot=0,mid=null) {
    c.save(); c.translate(x,y); c.rotate(rot); c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);
    if(mid)g.addColorStop(.54,mid);
    const end=mid||col;
    g.addColorStop(1,end[0]==='#'?end.slice(0,7)+'00':end.slice(0,end.lastIndexOf(','))+',0)');
    c.fillStyle=g; c.fillRect(-1,-1,2,2); c.restore();
  }
  function blurred(src,r) {
    const tmp=layer(src.w,src.h,src.d);
    if ('filter' in tmp) {
      tmp.filter='blur('+r*src.d+'px)';
      paste(tmp,src);
      tmp.filter='none';
    } else {
      // Small bilinear passes on engines without Canvas filters.
      const small=layer(src.w,src.h,1/max(1,r*1.12));
      paste(small,src);
      tmp.globalCompositeOperation='lighter';
      tmp.globalAlpha=1/12;
      for(let i=0;i<12;i++) {
        const q=1.65*r*sqrt((i+.5)/12);
        paste(tmp,small,q*cos(2.4*i),q*sin(2.4*i));
      }
      tmp.globalCompositeOperation='source-over';
      tmp.globalAlpha=1;
    }
    return tmp;
  }
  const gray = value => 'rgb('+value+','+value+','+value+')';

  // Height profiles for the plaster, the inset panels and the glazed picture rail.
  function mould(c,p,profile) {
    if (typeof p==='string') p=new Path2D(p);
    for(const [width,z] of profile) path(c,p,gray(z),width);
  }
  function shell(c) {
    c.save();
    c.translate(450,132);
    for(const side of [-1,1]) {
      c.save(); c.scale(side,1);
      mould(c,'M0 65 C40 88 48 40 85 46 C127 54 130 11 104 13 C81 15 93 42 104 30',
        [[14,106],[10,141],[6,175],[2,197]]);
      mould(c,'M42 57 C136 42 144 112 202 77 C174 121 119 82 103 71 Q67 54 42 57',
        [[9,112],[6,149],[3,169]]);
      for(let j=0;j<4;j++) {
        c.save(); c.translate(56+24*j,49+7*j);
        c.rotate(-.7+.29*j);
        const f=1-j*.125;
        c.scale(f,f);
        path(c,'M0 9 C8 -12 33 -39 67 -27 C44 -24 46 -7 27 -6 Q11 -4 0 9',gray(140));
        mould(c,'M1 7 Q24 -17 52 -25',[[6,177],[2,201]]);
        c.restore();
      }
      for(let j=0;j<5;j++)oval(c,78+17*j,76+13*sin(j*.6),5-j*.48,5-j*.48,gray(168));
      c.restore();
    }
    for(let j=-4;j<=4;j++) {
      c.save(); c.translate(0,46); c.rotate(.298*j);
      c.scale(1,1-j*j*.023);
      path(c,'M0 7 C-4 -13 -26 -65 -16 -89 C-11 -103 13 -105 17 -88 C21 -70 3 -18 0 7',gray(135));
      mould(c,'M0 -12 Q-3 -64 0 -88',[[19,153],[13,179],[8,205],[3,224]]);
      c.restore();
    }
    for (let j=0;j<6;j++) oval(c,0,54,24-3*j,17-2*j,gray(152+j*16));
    oval(c,0,80,7,11,gray(149));
    c.restore();
  }
  function plaster() {
    const c=layer(W,H,1);
    c.fillStyle=gray(80); c.fillRect(0,0,W,c.h);
    c.lineJoin=c.lineCap='round';
    const profile=[[51,98],[42,119],[36,129],[31,106],[22,136],[16,165],[11,185],[5,192]];
    for(const side of [1,-1]) {
      c.save();
      if(side<0){c.translate(W,0); c.scale(-1,1);}
      mould(c,'M-23 -28 Q76 250 28 514 L28 997',[[34,120],[24,144],[17,129],[9,165]]);
      mould(c,'M68 -50 L68 972',[[14,113],[6,147]]);
      c.restore();
    }
    mould(c,'M102 928 L102 336 C102 155 257 31 450 31 C643 31 798 155 798 336 L798 928 Z',profile);
    mould(c,'M145 883 L145 340 C145 182 282 76 450 76 C618 76 755 182 755 340 L755 883 Z',
      [[12,99],[8,115],[4,132]]);
    for (let i=0;i<=64;i++) {
      const a=i*Math.PI/64;
      oval(c,450+319*cos(a),338-277*sin(a),3.6,3.6,gray(136));
    }
    shell(c);
    for(const side of [1,-1]) {
      c.save(); c.translate(side===1?142:758,883); c.scale(side,1);
      const scroll=[[16,113],[12,154],[7,180],[4,191]];
      mould(c,'M0 -140 C6 -73 41 -100 36 -51 C32 -12 98 12 115 -26 C126 -51 88 -56 89 -32 Q94 -22 100 -34',scroll);
      mould(c,'M47 -27 C-7 -19 -7 -68 15 -62 C33 -58 21 -38 14 -48',scroll);
      mould(c,'M50 -29 Q87 -2 165 -3',[[12,119],[7,154],[4,176]]);
      for(let j=0;j<5;j++) {
        c.save(); c.translate(46,-31); c.rotate(.33*j-.86);
        c.scale(.8+.3*sin(j),.68+.3*sin(j));
        path(c,'M2 6 C17 -13 12 -66 49 -65 C29 -54 52 -20 2 6',gray(143));
        mould(c,'M4 3 Q24 -14 31 -48',[[8,165],[4,192]]);
        c.restore();
      }
      c.restore();
    }
    c.fillStyle=gray(84); c.fillRect(0,990,W,H-990);
    for(let i=-1;i<=1;i++) {
      const x=450+528*i;
      mould(c,'M'+(x-222)+' 1095 h444 v470 h-444 Z',[[50,107],[40,138],[31,155],[26,141],[18,102],[11,69],[5,59]]);
      mould(c,'M'+(x-184)+' 1134 h368 v404 h-368 Z',[[13,93],[7,112],[3,118]]);
      mould(c,'M'+(x-264)+' 1030 v480',[[7,70],[3,36]]);
    }
    mould(c,'M-50 1005 H950',[[79,104],[72,129],[67,150],[60,166],[51,181],[44,123],[36,113],[31,142],[26,169],[16,189],[9,192]]);
    mould(c,'M-50 1042 H950',[[16,95],[10,146],[5,160]]);
    return c;
  }
  // The window mask is well out of focus. Broad shadows contain smaller leaf shadows.
  function sunlight() {
    const c=layer(W,H,1), rand=random(720);
    c.fillStyle='white'; c.fillRect(0,0,W,c.h);
    c.fillStyle='#343434';
    path(c,'M-20 -220 H920 V317 L-20 -125 Z','#535353');
    path(c,'M-80 573 L1000 1230 V1680 H-80 Z','#262626');
    path(c,'M-160 175 L940 755 L940 810 L-160 225 Z','#aeaeae');
    path(c,'M-40 -30 L12 -30 L260 1650 H-40 Z','#808080');
    // Keep the lower right half sunlit through a second light.
    path(c,'M310 895 L1000 1315 V1680 L545 1680 Z','#bbbbbb');
    path(c,'M-20 1129 L-20 1259 L514 1540 L514 1444 Z','#181818');
    for(const [x,y,k] of [[-12,210,.9],[45,759,1.2],[831,268,.8],[687,1310,.75],[120,70,.6]]) {
      c.save(); c.translate(x,y); c.scale(k,k);
      for(let i=0;i<4;i++) {
        c.rotate(.29);
        path(c,'M-136 177 Q-47 -9 146 -114','rgba(26,26,26,.48)',7);
        for(let j=0;j<13;j++) {
          const u=rand(), s=j%2?1:-1;
          oval(c,-127+u*256+rand()*37,152-u*261+rand()*82*s,27+rand()*36,7+rand()*14,'rgba(28,28,28,.56)',s-.35+rand()*.7);
        }
      }
      c.restore();
    }
    return blurred(c,17);
  }
  function pixels(c) {
    return c.getImageData(0,0,c.canvas.width,c.canvas.height);
  }
  function room() {
    const height=plaster(), c=layer(W,height.h,1);
    const field=pixels(blurred(height,2.15)).data, ambient=pixels(blurred(height,10)).data;
    const sun=pixels(sunlight()).data, surface=c.createImageData(W,c.h);
    const out=surface.data, rand=random(172);
    for(let y=0;y<c.h;y++)for(let x=0;x<W;x++){
      const i=(x+y*W)*4;
      const q=(max(5,min(W-6,x))+max(5,min(c.h-6,y))*W)*4;
      const h=field[q];
      const slope=(field[q+8]-field[q-8])*.56+(field[q+W*8]-field[q-W*8])*.84;
      const occ=max(0,ambient[q]-h)*.46+max(0,field[4*(max(4,x-6)+W*max(4,y-9))]-h)*.41;
      const light=sun[q]/255, green=y>=965;
      const wood=noise(x*.18,y*.007)*2.7+noise(x*.7,y*.018)*1.7;
      let shade=(.57+.55*light)*(slope*.86-occ)+(green?wood:0);
      shade+=noise(x*.017,y*.018)*2.5+noise(x*.003,y*.005)*3+(rand()-.5)*4;
      if(green) {
        const spec=max(0,slope-13)*.75*light;
        const f=light*(.74+.26*x/W);
        out[i]=48+116*f+shade+spec;
        out[i+1]=66+115*f+shade+spec;
        out[i+2]=59+92*f+shade+spec;
      }else{
        out[i]=188+64*light+shade;
        out[i+1]=171+70*light+shade;
        out[i+2]=156+71*light+shade;
      }
      out[i+3]=255;
    }
    c.putImageData(surface,0,0);
    glow(c,438,514,631,671,'rgba(255,243,219,.17)');
    c.fillStyle=line(c,0,947,0,976,[0,'#68482f00'],[.64,'#68482f27'],[1,'#68482f00']);
    c.fillRect(0,947,W,29);
    return blurred(c,1.35);
  }

  // Pitted limestone drum. Its lip catches a continuous ribbon of light.
  function plinth() {
    const c=layer(W,340), rand=random(561);
    const edge='M44 119 C43 216 857 216 856 119 L856 358 H44 Z';
    path(c,edge,line(c,40,0,860,0,[0,'#e0cbb0'],[.06,'#fbefe0'],[.23,'#f7ebd8'],[.58,'#e3d2bc'],[.88,'#bca48d'],[1,'#907f6b']));
    oval(c,450,120,406,82,'#c5ac92');
    oval(c,450,115,406,82,'#e9d8c0');
    oval(c,450,113,405,80,line(c,137,91,654,166,[0,'#fff5e3'],[.53,'#f4e8d6'],[1,'#ddc8ad']));
    c.globalCompositeOperation='source-atop';
    c.fillStyle=line(c,223,216,172,298,[0,'#60483100'],[.46,'#60483131'],[1,'#4d402e75']);
    c.fillRect(0,0,W,340);
    for (let i=0;i<4400;i++) {
      const x=rand()*W, y=rand()*340, r=.2+pow(rand(),5)*2.9;
      const ry=y<113+80*sqrt(max(0,1-((x-450)/405)**2))?.34:.89;
      oval(c,x-.25,y+.9,r,ry*r,'#fff9ec44');
      oval(c,x,y,r,ry*r,rand()<.2?'#6248263d':'#584e3c18',rand()*.44-.22);
    }
    c.globalCompositeOperation='source-over';
    const raw=pixels(c), p=raw.data;
    for(let j=0;j<raw.height;j++)for(let i=0;i<raw.width;i++){
      const a=4*(i+j*raw.width);
      if(!p[a+3])continue;
      const grain=noise(i*.091,j*.14)*5+noise(i*.28,j*.34)*8+(rand()+rand()-1)*18;
      for(let k=0;k<3;k++)p[a+k]+=grain;
    }
    c.putImageData(raw,0,0);
    c.save();
    c.clip(new Path2D('M44 115 C44 5 856 5 856 115 V365 H44 Z'));
    glow(c,627,140,319,58,'#49282080',.1,'#49282058');
    glow(c,507,125,215,43,'#321c16b8',.05,'#321c1677');
    glow(c,459,119,156,34,'#281813ed',0,'#351a15bc');
    c.restore();
    return c;
  }

  // A wheel-thrown cup. Each [height,radius] pair is a point on the turning profile.
  const section=[[0,200],[1,205],[4,210],[9,212],[15,211],[20,207],[23,201],[25,198],[27,199],
    [31,202],[35,201],[38,198],[44,193],[55,194],[70,195],[90,193],[112,188],[135,179],
    [156,166],[177,148],[192,129],[205,107],[213,86],[218,77],[221,76],[225,82],
    [229,84],[233,81],[237,73],[242,71],[247,73],[252,84],[256,103],[260,113],
    [265,117],[271,117],[275,115],[279,111],[282,108]];
  function radius(y) {
    let i=1;
    while(i<section.length-1 && section[i][0]<y)i++;
    const [a,r]=section[i-1], [b,s]=section[i];
    const prev=section[max(0,i-2)], next=section[min(section.length-1,i+1)];
    const t=sat((y-a)/(b-a)), m=(s-prev[1])/(b-prev[0]), n=(next[1]-r)/(next[0]-a);
    return mix(r,s,t*t*(3-2*t))+(b-a)*t*(1-t)*(m*(1-t)-n*t);
  }
  function turnedClay(c,rand) {
    const data=c.createImageData(c.canvas.width,c.canvas.height), buf=data.data;
    const dens=c.d, stride=data.width;
    const rows=[];
    for(let j=0;j<=846;j++){
      const v=j/3;
      rows.push([v,radius(v),(radius(v+.75)-radius(v-.75))/1.5,
        smooth(50,90,v)*smooth(215,176,v),noise(v*1.12,17)*3+noise(v*.22,6)*4]);
    }
    for(let i=0;i<stride;i++) {
      const x=(i+.5)/dens-300;
      let last=-1;
      for(const [v,r,dv,flute,groove] of rows) {
        if(abs(x)>r){last=-1; continue;}
        const theta=Math.asin(x/r), u=sin(theta), z=cos(theta);
        const arg=theta*28+v*.009+.24*sin(5*theta);
        const lip=noise(.034*x,.043*v)*.58;
        const scallop=flute*(cos(arg)-.23*cos(2*arg));
        const py=Math.round((72+v+.198*(z*r+scallop*3)+lip)*dens);
        if(last===py)continue;
        const incline=.39*flute*(sin(arg)-.46*sin(2*arg));
        const rough=(rand()+rand()-1)*.09;
        const nx=u+z*incline+rough, ny=-dv+rough, nz=z-u*incline;
        const norm=1/sqrt(nx*nx+ny*ny+nz*nz);
        const lambert=(-.68*nx-.59*ny+.45*nz)*norm;
        const ambient=smooth(0,16,v)*smooth(285,248,v);
        const occlusion=1-.42*exp(-(((v-24)/6)**2))-.34*exp(-(((v-42)/6)**2))-.5*exp(-(((v-219)/17)**2))-.32*exp(-(((v-239)/8)**2));
        const light=occlusion*(.18+.82*sat(lambert+.04))*(1-.35*smooth(149,225,v));
        const glaze=pow(sat((-.37*nx-.45*ny+.81*nz)*norm),13)*33;
        const fleck=(rand()+rand()-1)*19+noise(x*.24,v*.38)*5;
        const slip=noise(x*.029,v*.032)*7+noise(x*.012,v*.014)*8;
        const mark=groove+fleck+slip+glaze+scallop*3.6;
        const bounce=23*sat(ny*norm)+13*pow(abs(u),4)+6*ambient;
        const red=99+142*light+mark+bounce, green=43+118*light+mark+bounce*.82, blue=28+87*light+mark*.84+bounce*.64;
        const from=(last<0||py<last)?py:last+1;
        for(let j=from;j<=py;j++) {
          const pos=4*(j*stride+i);
          buf[pos]=red; buf[pos+1]=green; buf[pos+2]=blue; buf[pos+3]=255;
        }
        last=py;
      }
    }
    c.putImageData(data,0,0);
  }
  function crock() {
    const back=layer(600,400), front=layer(600,400), rand=random(173);
    // Two small ear handles are pinched out of clay coils.
    for(const d of [-1,1]){
      back.save(); back.translate(300,72); back.scale(d,1);
      back.lineJoin=back.lineCap='round';
      const handle=new Path2D('M178 60 C199 70 234 10 252 46 C270 91 215 125 172 133');
      for(let i=0;i<16;i++) {
        back.save(); back.translate(-i*d*.29,-i*.39);
        const f=i/15;
        path(back,handle,'rgb('+(98+f*(d>0?94:145))+','+(43+f*(d>0?62:108))+','+(30+f*(d>0?44:78))+')',36-2*i);
        back.restore();
      }
      back.restore();
    }
    oval(back,300,80,212,43,'#974528');
    oval(back,300,73,208,42,line(back,112,57,497,86,[0,'#ffd0a1'],[.28,'#ffc596'],[.8,'#e2986e'],[1,'#ad623e']));
    oval(back,300,73,189,35,line(back,140,50,456,80,[0,'#602a1f'],[.29,'#6e301a'],[.74,'#ae5531'],[1,'#ca7851']));
    oval(back,300,81,187,33,'#341f19');
    back.save();
    const hole=new Path2D(); hole.ellipse(300,74,188,35,0,0,TAU); back.clip(hole);
    const earth=['#5a3221','#42241a','#79442a','#643620','#251511','#875135','#361b15','#b27f54'];
    for(let i=0;i<3900;i++){
      const x=114+rand()*372, y=54+rand()*61, r=.4+rand()**3*6;
      if(((x-300)/183)**2+((y-85)/32)**2>1) continue;
      oval(back,x,y,r,.61*r,earth[floor(rand()**1.6*8)],rand()-.5);
      if(rand()<.24)oval(back,x-.2*r,y-.4*r,r*.5,r*.12,'#ffbd8266');
    }
    glow(back,323,85,174,30,'#180a06af');
    back.restore();
    turnedClay(front,rand);
    // Inside edge occludes the juncture between the root fan and the soil.
    path(front,'M92 74 C92 129 508 129 508 74 L489 73 C489 117 111 117 111 73 Z',
      line(front,104,92,496,115,[0,'#ffc79a'],[.27,'#ffd6ad'],[.6,'#ecac7e'],[1,'#ca815b']));
    path(front,'M93 76 C111 130 502 128 507 75','#ffe9b785',1.7);
    path(front,'M115 80 C156 115 425 119 486 80','#76341b91',1.5);
    for (const c of [back,front]) {
      c.save(); c.globalCompositeOperation='source-atop';
      for(let i=0;i<7500;i++){
        const x=rand()*600,y=rand()*380,r=.26+rand()**4*1.7;
        oval(c,x,y,r,r*.64,'rgba(75,24,7,'+(.09+rand()*.32)+')');
        oval(c,x+.08,y+r*.61,r*.8,r*.24,'#ffe2b94a');
      }
      for(let i=0;i<320;i++) {
        const x=rand()*600,y=rand()*360;
        oval(c,x,y,rand()*6,.28+rand()*.36,'#f8bc8c44',.21*(300-x)/206);
      }
      c.restore();
    }
    return {back,front};
  }

  function build() {
    const base=layer(), wall=room(), pot=crock(), stone=plinth();
    base.fillStyle='#6a7863'; base.fillRect(0,0,W,H);
    base.fillStyle='#ddcfc3'; base.fillRect(0,0,W,965);
    paste(base,wall);
    paste(base,stone,0,1260);
    const grain=layer(W,H,1), raw=grain.createImageData(W,H);
    const rand=random(384);
    for(let i=0;i<raw.data.length;i+=4){
      const f=rand()*2-1;
      raw.data[i]=raw.data[i+1]=raw.data[i+2]=f<0?17:255;
      raw.data[i+3]=abs(f)*8;
    }
    grain.putImageData(raw,0,0);
    const vignette=ramp(base.createRadialGradient(443,694,421,428,750,1006),[[0,'#391e0800'],[.73,'#391e080c'],[1,'#29180b32']]);
    return {base,pot,grain,vignette};
  }
  return {W,H,D,TAU,layer,paste,path,oval,glow,line,ramp,random,noise,sat,mix,smooth,blurred,pixels,build};
})();
