// An invented celestial plate. The projection, star positions and animals are drawn here.
const Atlas = (() => {
  'use strict';
  const {W,H,TAU,sat,mix,ramp,seed,rand,range,grain,sheet,stamp,fill,line,oval,
         glow,gradient,stroke,bez} = Studio;
  const {cos,sin,abs,min,max,pow} = Math;
  const gold='#d4c884', ivory='#f2f0d4', silver='#d3e1e5', blue='#a5becf';
  function birch() {
    seed(90571);
    const c=sheet(0,0,W,H,1.25), w=c.canvas.width,h=c.canvas.height;
    const surface=c.createImageData(w,h), p=surface.data;
    // A broad, irregular stain under a translucent green glaze. Long wavy pores
    // and cross-grain dragged pigment live at different spatial frequencies.
    let k=0;
    for(let j=0;j<h;j++) {
      const y=j*.8;
      for(let i=0;i<w;i++) {
        const x=i*.8, a=grain(x/182+7,y/274-5), b=grain(x/98,y/109);
        const X=x+23*a+6*b, Y=y+11*grain(x/144,y/97);
        const m=grain(X/56,Y/68)+.55*grain(X/26,Y/30)+.28*grain(X/11,Y/16);
        const wood=X+3.7*grain(X/56,y/192)+1.4*sin(y/98+x/52);
        const pore=grain(wood/1.15,y/43)*4.4+grain(wood/4.8,y/134)*3.2
            +1.55*sin(wood*2.8+.7*m)+grain(x/25,(Y+X*.04)*1.2)*2.1;
        const u=(x-445)/510, v=(y-745)/905;
        let t=.29-.16*u*u-.12*v*v+.20*a+.18*b+.105*m+.07*grain(X/22,Y/167);
        t+=.47*max(0,1-((x-740)/385)**2-((y-188)/362)**2)
           +.35*max(0,1-((x-189)/249)**2-((y-510)/392)**2)
           +.24*max(0,1-((x-219)/290)**2-((y-1210)/236)**2);
        t=sat(t);
        const scuff=grain(X/1.8,Y/3.2)*2.7+5.6*(rand()+rand()-1)+pore*(.55+t*.76);
        const stain=76*t*t+33*t;
        p[k++]=5+stain+scuff;
        p[k++]=16+stain+16*t+scuff+3*m;
        p[k++]=10+stain*.48+scuff*.83+8*a+4*(1-b);
        p[k++]=255;
      }
    }
    c.putImageData(surface,0,0);
    for(let i=0;i<610;i++) {
      const x=rand()*W, y=rand()*H, dir=rand()<.6 ? range(1.39,1.76) : range(-.14,.15);
      const length=range(35,410), breadth=range(2,78);
      const ink=[gold,'#9fb059','#011711','#000603','#b7b995'][i%5];
      c.save(); c.translate(x,y); c.rotate(dir);
      const bend=range(-14,14);
      stroke(c,0,0,length,0,bend,breadth,ink,range(.009,.057));
      for(let r=0;r<23;r++) {
        stroke(c,range(-16,29),range(-.41,.41)*breadth,length*range(.38,1.3),range(-3,3),
               bend,range(.22,1.7),ink,range(.009,.11));
      }
      c.restore();
    }
    // Broken scratches in the ground, in small groups.
    for(let i=0;i<3100;i++) {
      const x=rand()*W, y=rand()*H, a=range(-.08,.08)+(i%4 ? Math.PI/2 : 0);
      const len=4+pow(rand(),4)*149;
      stroke(c,x,y,cos(a)*len,sin(a)*len,range(-2,2),range(.28,1.2),
          i%3 ? '#0b0a04' : '#e2d398',range(.025,.14));
    }
    c.globalAlpha=1;
    return c;
  }
  function label(c,text,x,y,angle,size,ink,a,style='italic') {
    c.save(); c.translate(x,y); c.rotate(angle);
    c.font=style+' '+size+'px Georgia, "Times New Roman", serif';
    c.fillStyle=ink; c.globalAlpha=a; c.fillText(text,0,0); c.restore();
  }
  function burin(c,x,y,r,color,opacity,n=6,type=0) {
    c.save(); c.translate(x,y); c.rotate(range(-.36,.36));
    c.globalAlpha=opacity; c.fillStyle=color; c.strokeStyle=color;
    c.beginPath();
    for(let i=0;i<n*2;i++) {
      const radius=r*(i%2===1 ? range(.36,.57) : range(.84,1.1));
      const t=i*Math.PI/n;
      c.lineTo(radius*sin(t),radius*cos(t));
    }
    c.closePath();
    if(type===0) { c.moveTo(.23*r,0); c.arc(0,0,.23*r,0,TAU); c.fill('evenodd'); }
    else { c.lineWidth=max(.48,.11*r); c.stroke(); }
    if(type===1 || r>7) {
      c.beginPath(); c.arc(0,0,r*.32,0,TAU); c.lineWidth=.52; c.stroke();
      c.beginPath(); c.arc(0,0,max(.41,r*.092),0,TAU); c.fill();
    }
    if(r>8) {
      c.lineWidth=.51;
      for(let j=0;j<n;j++) {
        c.rotate(TAU/n);
        c.beginPath(); c.moveTo(0,r*.64); c.lineTo(0,r*range(1.08,1.54)); c.stroke();
      }
    }
    c.restore();
  }
  // Oblique, gently bowed lines of longitude and latitude.
  function project(u,v) {
    const lat=v/960, lon=u/940;
    return [340+u*(1-.155*lat-.062*lat*lat)-v*.238+66*lat*lat,
            610+v+u*.154+144*lon*lon*(1-.32*lat)-.034*v*lat];
  }
  function drawCurve(c,fn,width,col,a,steps=124) {
    c.beginPath();
    for(let i=0;i<=steps;i++) c.lineTo(...fn(i/steps));
    c.lineWidth=width; c.strokeStyle=col; c.globalAlpha=sat(a); c.stroke(); c.globalAlpha=1;
  }
  function grid(c) {
    for(let i=-12;i<16;i++) {
      const major=i%3===0;
      c.setLineDash(major?[]:(i%2 ? [1,3.2] : [15,1.6,2,1.6]));
      drawCurve(c,t=>project(i*102,t*2460-1030), major?1.14:.78,i%2?gold:ivory,major?.43:.28);
      drawCurve(c,t=>project(t*2450-1130,i*92),major?.97:.71,i%2?ivory:gold,major?.43:.32);
    }
    c.setLineDash([]);
    for(let j=-8;j<=10;j++) {
      for(let i=-6;i<9;i++) {
        if(rand()>.29) continue;
        const [x,y]=project(i*102,j*92);
        label(c,''+(90+3*i+j),x+4,y-3,.163+i*.024,range(9,13),gold,.55);
      }
    }
  }
  function normal(p,t,d) {
    const [x,y]=bez(p,t), [X,Y]=bez(p,t+.0001);
    const k=d/Math.hypot(X-x,Y-y);
    return [x+(y-Y)*k,y+(X-x)*k];
  }
  function curvedType(c,text,p,t,offset,size,ink,opacity) {
    for(const char of text) {
      const [x,y]=normal(p,t,offset),[u,v]=normal(p,t+.001,offset);
      label(c,char,x,y,Math.atan2(v-y,u-x),size,ink,opacity*range(.71,1),
            size>17?'normal':'italic');
      const em=char===' '? .47 : /[iI.]/.test(char)? .44 : .82;
      t+=em*size*.001/Math.hypot(u-x,v-y);
    }
  }
  // A folded, stippled veil made from broken contours, as on a worn copperplate.
  function veil(c,p,spread,opacity) {
    for(let j=-24;j<=24;j++) {
      const u=j/24;
      c.fillStyle=j%5? '#c9c589':'#9fb6ad';
      const phase=range(0,1);
      for(let i=0;i<472;i++) {
        const t=(i+phase+rand()*.38)/472;
        const swell=1+.43*sin(t*17+u)+.28*cos(t*27+4*u);
        const off=spread*(u*.78*swell+.28*cos(25*t)+.11*sin(51*t+u*4));
        const [x,y]=normal(p,t,off+range(-.74,.74));
        if(x<0||y<0||x>W||y>H) continue;
        const wear=grain(x/45,y/75)+.56*grain(x/13,y/17);
        if(wear<-.39||rand()<.13) continue;
        c.globalAlpha=opacity*range(.48,1.12)*(.73+.32*wear);
        c.fillRect(x,y,range(.76,1.67),range(.76,1.59));
      }
    }
    c.globalAlpha=1;
  }
  function arc(c,p,ink,steps=172,scale=1) {
    drawCurve(c,t=>bez(p,t),1.48,ink,.63);
    drawCurve(c,t=>normal(p,t,-5*scale),.58,ink,.58);
    for(let i=0;i<=steps;i++) {
      const t=i/steps,[x,y]=bez(p,t);
      if(x<-32||x>W+32||y<-32||y>H+32) continue;
      const large=i%10===0;
      const [X,Y]=normal(p,t,-(large ? 18 : (i%5? 5:10))*scale);
      c.strokeStyle=ink; c.lineWidth=large?.95:.57; c.globalAlpha=range(.28,.73);
      c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.stroke();
      if(large && i%20===0) {
        const [tx,ty]=normal(p,t,-23*scale);
        label(c,''+(i+5)+'°',tx,ty,Math.atan2(X-x,y-Y),12*scale,ink,.6);
      }
    }
    c.globalAlpha=1;
  }
  function band(c,p,width,opacity) {
    const edge=(t,side)=>normal(p,t,side*(width+11*sin(5*t)));
    const d=new Path2D();
    for(let i=0;i<=160;i++) d.lineTo(...edge(i/160,-1));
    for(let i=160;i>=0;i--) d.lineTo(...edge(i/160,1));
    d.closePath();
    fill(c,d,gradient(c,0,p[1],W,p[7],'#7f96a2','#a7afb2','#526d84','#acb1af'),opacity);
    for(const side of [-1,1]) {
      drawCurve(c,t=>edge(t,side),1.65,silver,opacity*2.5);
      drawCurve(c,t=>normal(p,t,side*(width+11*sin(5*t)-3.6)),.6,gold,opacity*2.4);
    }
    c.save(); c.clip(d);
    for(let j=0;j<104;j++) {
      const offset=range(-width,width), start=rand();
      drawCurve(c,t=>normal(p,start+.25*t,offset+5*sin(start*7+t)),range(.26,1.7),silver,range(.016,.086),23);
    }
    for(let j=0;j<3400;j++) {
      const t=rand(), off=range(-width,width);
      const [x,y]=normal(p,t,off);
      if(grain(x*.012,y*.017)+.57*grain(x*.046,y*.046)>.18) {
        c.fillStyle=ivory; c.globalAlpha=range(.13,.42); c.fillRect(x,y,.81,.96);
      }
    }
    c.restore();
  }
  function chart() {
    seed(54153);
    const c=sheet();
    veil(c,[-108,46,409,420,-48,598,229,889],78,.39);
    veil(c,[-164,979,326,864,145,1566,771,1720],101,.52);
    veil(c,[500,-82,1031,390,544,583,946,917],77,.36);
    seed(54153);
    grid(c);
    band(c,[-180,831,226,536,516,210,1105,108],83,.196);
    band(c,[-130,1249,229,1280,578,985,1020,682],61,.151);
    arc(c,[-163,379,328,215,861,467,1105,1014],gold,184,.94);
    arc(c,[-148,1311,531,960,598,332,411,-168],ivory,214,.86);
    arc(c,[-213,1030,162,1089,730,752,1094,166],gold,226,.72);
    arc(c,[-90,1579,201,1307,548,1244,1037,1331],ivory,165,.8);
    drawCurve(c,t=>bez([105,-209,497,515,981,892,694,1874],t),.98,gold,.48);
    curvedType(c,'VUL  ·  ξ',[-163,379,328,215,861,467,1105,1014],.373,-23,21,ivory,.84);
    curvedType(c,'Tab.   X V',[-180,831,226,536,516,210,1105,108],.178,-59,16,ivory,.64);
    curvedType(c,'L I N   ·   β',[-90,1579,201,1307,548,1244,1037,1331],.385,29,19,ivory,.72);
    curvedType(c,'i i   ·   δ   v i i',[-130,1249,229,1280,578,985,1020,682],.537,-32,15,gold,.76);
    curvedType(c,'D e c l.   ω',[105,-209,497,515,981,892,694,1874],.754,26,16,gold,.81);
    drawCurve(c,t=>bez([-180,501,404,346,690,139,874,-113],t),1.16,ivory,.57);
    drawCurve(c,t=>bez([-64,1556,411,1146,52,330,-86,259],t),1.05,ivory,.61);
    // Partial, off-axis secondary ruling left by a palimpsest.
    for(let i=0;i<13;i++) {
      c.setLineDash(i%3 ? [.6,3.6] : []);
      drawCurve(c,t=>[t*1020-79,158*i+30-t*167+38*t*t],.72,ivory,range(.11,.31));
    }
    c.setLineDash([]);
    const glyphs='αβγδεζηθικλμνξοπρστυφχψω';
    for(let i=0;i<1680;i++) {
      const [x,y]=project(range(-770,1010),range(-974,1330));
      if(x<0 || x>W || y<0 || y>H) continue;
      const r=1.23+pow(rand(),3.6)*5.72;
      const ink=i%5<2 ? gold : ivory;
      if(r<2.2) {
        c.fillStyle=ink; c.globalAlpha=range(.18,.66);
        c.fillRect(x,y,r*.77,r*.8);
        if(i%4===0) c.fillRect(x-.66,y+.44,r*1.62,.54);
      } else burin(c,x,y,r,ink,range(.3,.87),4+i%4,i%2);
      if(r>4.9 && i%4===0) label(c,glyphs[i%24],x+r+2,y-3,range(-.41,.31),range(10,16),ink,.71);
    }
    c.globalAlpha=1;
    for(const [x,y,r] of [[64,186,9],[303,45,7],[473,107,11],[847,83,8],[153,236,6],
      [403,414,11],[803,469,10],[614,522,10],[100,751,8],[224,654,7],[781,877,8],
      [215,1101,9],[58,1292,10],[159,1472,6],[879,627,7],[817,375,7]]) {
      burin(c,x,y,r,ivory,range(.65,.94),r%3+5,1);
    }
    const legends=[
      ['Fig.   x i',68,60,-.12,15],['δ   ·   vii',362,90,.19,15],
      ['μ    ι v',753,187,-.27,15],
      ['L i n.     β',85,408,-.37,17],['s.   X I I',771,389,.38,15],
      ['ψ   x x i',246,726,-.42,15],['D e c l.   ϑ',33,1072,-.04,17],
      ['A r c.    i x',30,1238,-.11,22],['m.  x v i',136,1448,1.28,15],
      ['T a b.    ϕ',860,708,1.28,18],['λ    i i i',568,34,.21,14],
      ['α   ·   xx',569,1186,-.31,15],['P l.     ζ',590,1521,.18,19],
      ['ε   ix',818,956,-.68,16]
    ];
    legends.forEach(([txt,x,y,a,s],i)=>label(c,txt,x,y,a,s,i%3===2?ivory:gold,i%3===2?.76:.54,i%3===2?'normal':'italic'));
    distress(c,11200,900,1600);
    return c;
  }
  function distress(c,count,w,h) {
    c.save(); c.globalCompositeOperation='destination-out'; c.fillStyle='#000';
    for(let j=0;j<count;j++) {
      const x=rand()*w,y=rand()*h,l=pow(rand(),3)*15;
      c.globalAlpha=range(.21,.85);
      c.fillRect(x,y,j%3? l+.7 : range(.34,1.6),j%3 ? range(.35,1.71) : l+.54);
    }
    c.restore();
  }
  // Rows of cut lines between two cubic rails. The cuts break up into dots at
  // their ends, leaving the dark grain of the support visible through the fur.
  function cuts(c,a,b,count,strength=1) {
    const p=[];
    for(let j=0;j<count;j++) {
      const u=(j+rand()*.46)/count;
      for(let s=0;s<8;s++) p[s]=mix(a[s],b[s],u)+range(-.78,.78);
      const t0=range(0,.23),t1=range(.74,1);
      if(rand()>.24) {
        drawCurve(c,t=>bez(p,mix(t0,t1,t)),range(.48,1.06),silver,range(.31,.75)*strength,14);
      }
      const num=18+Math.floor(Math.hypot(p[6]-p[0],p[7]-p[1])*.27);
      c.fillStyle='#e6f0ee';
      for(let i=0;i<num;i++) {
        if(rand()<.24) continue;
        const [x,y]=bez(p,(i+rand()*.36)/num);
        c.globalAlpha=sat(range(.36,.97)*strength);
        const r=range(.53,1.22);
        c.fillRect(x,y,r,r);
      }
    }
    c.globalAlpha=1;
  }
  function part(c,d,a,rows=[]) {
    const shape=new Path2D(d);
    c.save(); c.clip(shape);
    fill(c,shape,blue,a);
    line(c,shape,silver,7,.12); line(c,shape,ivory,2.85,.14);
    rows.forEach(row=>cuts(c,...row));
    c.restore();
    line(c,shape,silver,1.27,.72);
  }
  function score(c,lines,alpha=.72) {
    for(const d of lines) line(c,d,silver,range(.72,1.46),alpha);
  }
  function etchedHead(c) {
    // Head in local coordinates: nose (112, 33), orbit (47, 12).
    part(c,'M44 2 Q50 -34 76 -53 Q82 -36 78 -15 L69 10 Z',.27,[
      [[54,-6,55,-25,66,-41,77,-54],[73,4,74,-11,83,-39,77,-54],12]]);
    part(c,'M-36 59 Q-24 32 -19 17 Q-39 -18 -35 -62 Q-3 -43 16 -17 C43 -17 61 -14 70 5 Q81 16 111 22 Q116 29 107 34 L99 39 Q95 55 74 56 Q45 55 32 81 L16 65 Q1 88 -25 99 L-16 75 L-42 89 L-34 67 L-55 77 Z',.32,[
      [[-35,-62,-37,-43,-29,-5,-16,16],[-35,-62,-11,-42,12,-16,17,-10],21,.94],
      [[6,7,-9,11,-20,32,-45,56],[63,24,14,29,23,70,-28,103],29,.86],
      [[18,-19,44,-14,55,-10,64,1],[7,16,29,8,48,27,86,21],17,.62],
      [[47,29,70,27,81,27,114,26],[32,62,56,45,93,61,108,41],17,.88]]);
    fill(c,'M-28 -47 Q1 -26 6 -10 L-14 1 Q-24 -13 -28 -47 M38 16 Q44 2 59 13 Q48 21 38 16 M100 23 L113 22 L109 32 L103 30 Z','#233b3c',.52);
    score(c,['M-32 -53 Q-10 -27 -10 -4 L-1 -13 L13 -6','M31 13 Q45 -4 62 11 Q58 20 46 20 Q39 18 31 13',
      'M14 35 Q42 42 58 30','M54 36 Q73 46 101 36','M-9 23 Q-6 50 -34 62',
      'M1 44 Q-1 54 -14 62 M33 41 Q25 56 7 67','M68 20 Q83 25 106 24']);
    oval(c,49,12,2.9,3.6,ivory,.87);
    for(let i=0;i<10;i++) stroke(c,range(78,99),range(28,39),range(-1,29),range(8,31),-4,.79,silver,.75);
    c.globalAlpha=1;
  }
  function running() {
    seed(6638);
    const c=sheet(0,0,900,406);
    // Far legs, under the silhouette.
    part(c,'M354 217 Q342 259 311 278 Q290 285 278 312 Q270 328 255 330 L184 349 Q165 367 143 360 Q135 356 142 350 Q136 342 151 339 L179 333 Q223 310 245 301 L267 258 L311 210 Z',.18,[
      [[157,337,199,330,230,304,264,297],[147,369,194,343,235,341,277,323],14],
      [[231,312,261,306,250,261,312,215],[271,332,290,290,342,270,354,219],17]]);
    part(c,'M545 176 Q588 171 626 211 Q657 227 707 207 L739 201 Q762 197 784 211 Q793 221 783 223 Q779 231 766 227 L748 223 Q742 215 728 223 Q699 247 634 250 L588 231 L559 230 Z',.22,[
      [[568,177,620,215,637,244,737,196],[561,228,621,256,659,276,742,220],20]]);
    // Brush, flank and near legs in full extension.
    part(c,'M334 170 C252 179 236 115 165 105 C123 99 86 117 28 66 Q33 87 51 104 L37 100 Q64 135 77 137 L61 136 C127 202 174 168 225 197 L213 198 Q238 214 290 208 L317 225 Z',.29,[
      [[21,67,120,157,136,38,303,178],[36,115,131,212,169,158,275,214],35],
      [[133,109,207,81,229,167,312,174],[161,178,206,168,219,210,291,213],26,.84]]);
    part(c,'M594 123 C543 160 536 158 489 164 C421 168 386 135 316 154 Q265 159 254 208 Q251 226 218 240 Q172 252 132 276 L101 279 Q85 277 77 289 Q68 293 76 300 Q80 310 104 305 L134 298 Q179 281 232 276 Q259 279 274 265 Q314 239 353 241 C409 241 425 277 499 260 Q532 255 554 266 Q570 279 598 282 C645 277 687 311 744 317 L772 331 Q783 346 801 341 Q813 343 808 333 Q813 327 793 315 L766 304 Q752 294 728 292 Q670 271 632 250 Q612 243 600 214 L631 181 L656 143 L615 116 Z',.33,[
      [[252,204,267,147,340,149,441,157],[274,256,321,220,339,249,428,269],39,.74],
      [[243,251,288,211,261,178,348,180],[266,276,327,231,355,255,385,232],26,.86],
      [[66,298,117,271,180,245,268,230],[98,313,149,296,227,279,277,275],18],
      [[357,147,385,171,436,163,466,177],[373,246,404,258,422,276,473,265],39,.54],
      [[318,208,367,180,407,243,437,247],[483,154,482,222,513,253,534,260],52,.68],
      [[420,170,486,160,534,175,606,110],[428,262,514,275,595,269,634,164],41,.88],
      [[509,178,543,189,518,239,568,262],[594,157,584,199,610,231,636,253],29,.9],
      [[565,266,651,255,705,300,808,326],[584,285,671,290,748,329,806,347],15,.88]]);
    score(c,['M75 300 Q80 291 93 292 M86 306 Q90 296 103 297 M144 356 Q142 350 157 348',
      'M151 361 Q151 355 163 354 M237 307 Q257 312 261 323 M123 278 L133 287',
      'M275 264 Q297 239 315 231 Q335 218 324 190 M281 179 Q308 164 323 174',
      'M330 235 C362 222 363 247 383 235 M412 245 Q441 261 479 248',
      'M497 173 Q558 169 560 229 M522 221 Q533 253 568 258 M584 262 Q606 258 622 266',
      'M732 293 Q740 301 740 312 M792 341 Q796 324 779 323 M803 341 Q810 330 792 325',
      'M784 222 Q778 210 762 213 M770 226 Q769 217 757 216',
      'M65 113 Q101 144 155 135 M91 154 Q140 158 150 173 M173 151 Q224 151 247 188']);
    c.save(); c.translate(639,111); c.rotate(-.082); etchedHead(c); c.restore();
    distress(c,4300,900,380);
    return c;
  }
  function springing() {
    seed(913);
    const c=sheet(0,334,410,481);
    c.save(); c.translate(5,360); c.scale(.838,.838);
    // A second, foreshortened fox springing upward, paws flexed.
    part(c,'M194 172 Q238 133 292 144 Q350 120 366 123 Q386 125 404 138 Q410 151 399 152 Q398 158 383 155 L361 144 L309 178 Q287 186 250 182 L213 221 Z',.23,[
      [[218,145,291,137,351,111,386,129],[244,185,310,195,341,151,383,135],20]]);
    part(c,'M145 314 Q206 324 201 363 Q185 413 142 428 L103 465 Q89 478 81 470 Q74 471 76 461 Q81 447 100 436 L146 382 Q154 366 118 362 Z',.27,[
      [[132,343,173,349,156,377,83,453],[181,322,237,362,171,406,100,470],20]]);
    part(c,'M121 271 C31 270 3 328 20 405 Q30 460 9 497 Q36 487 46 470 L43 487 C108 414 33 369 121 330 Z',.36,[
      [[110,273,-35,277,63,424,8,501],[114,334,46,371,113,429,27,490],31]]);
    part(c,'M236 67 Q189 84 172 137 C152 191 94 212 80 278 Q65 323 98 366 Q116 393 98 422 L49 473 Q32 493 42 501 Q43 512 55 509 Q64 505 69 491 L115 455 Q141 439 147 409 L177 355 Q209 326 208 297 C226 265 261 248 277 215 L343 218 Q363 218 366 235 L364 250 Q366 263 381 260 Q392 265 394 249 Q404 229 377 203 Q364 185 348 185 L301 169 Q271 153 292 108 Z',.36,[
      [[226,74,147,96,186,179,92,245],[291,100,310,197,234,207,184,317],47,.75],
      [[167,154,171,232,106,199,85,290],[280,195,235,269,218,238,199,326],43,.83],
      [[77,299,76,246,161,227,177,217],[102,371,124,393,231,354,206,281],38],
      [[88,349,149,431,37,457,36,510],[177,347,133,428,161,419,51,501],21,.96],
      [[238,142,307,175,410,183,392,244],[230,214,301,245,379,189,365,254],21]]);
    score(c,['M117 319 Q116 289 155 278 Q198 279 186 324 Q183 333 160 357',
      'M153 365 Q148 399 128 418 M94 438 Q99 444 113 444 M52 507 Q50 494 57 489',
      'M41 501 Q41 492 47 489 M85 470 Q87 460 99 458 M155 213 Q196 194 206 155',
      'M226 210 Q242 189 259 199 Q275 212 303 211 M207 248 Q237 238 251 218',
      'M381 259 Q389 247 380 237 M371 257 Q380 249 373 240 M401 151 Q396 142 390 141',
      'M37 466 Q57 424 43 380 M64 318 Q34 334 40 383']);
    c.save(); c.translate(253,93); c.rotate(-.52); c.scale(1.16,1.16); etchedHead(c); c.restore();
    distress(c,3350,486,533);
    c.restore();
    return c;
  }
  const links=[
    [[92,126],[192,145],[302,194],[417,208],[532,216],[595,180],[687,119],[744,133]],
    [[305,195],[257,255],[174,272],[94,294]],
    [[531,215],[599,266],[712,298],[791,333]],
    [[538,215],[638,229],[728,211]],
    [[318,394],[251,424],[209,496],[184,549],[131,609],[114,686],[50,775]],
    [[205,496],[280,525],[321,563]],
    [[131,609],[43,641],[49,705]]
  ];
  const constellations=links.map((pts,i)=>({
    pts, start:[1.25,2.7,3.2,4.32,3.6,5.15,5.51][i],
    speed:[.68,.81,1.07,1.01,.6,.94,.81][i]
  }));
  function stars() {
    seed(25489);
    const c=sheet(0,0,W,810);
    for(const {pts} of constellations) for(const [x,y] of pts) {
      const r=range(4.6,9.6);
      burin(c,x,y,r,rand()<.7?ivory:silver,.98,rand()<.5?5:7,0);
      if(r>6.9) {
        label(c,'εαηιφπβ'[Math.floor(rand()*7)],x+r,y-r,-.21,14,ivory,.88);
      }
    }
    return c;
  }
  function drawLinks(c,t,alpha) {
    if(alpha<=0) return;
    c.save();
    for(const {pts,start,speed} of constellations) {
      const p=(t-start)/speed;
      if(p<=0) continue;
      for(let i=0;i<pts.length-1;i++) {
        const f=sat(p-i);
        if(!f) continue;
        const [x,y]=pts[i], [tx,ty]=pts[i+1], X=mix(x,tx,f),Y=mix(y,ty,f);
        c.globalAlpha=alpha*(.6-.32*ramp(i+1,i+2.6,p));
        c.strokeStyle=ivory; c.lineWidth=1.14;
        c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.stroke();
        if(f<1) {
          stroke(c,x,y,X-x,Y-y,0,1.51,ivory,.77*alpha);
          oval(c,X,Y,1.72,1.72,ivory,.84*alpha);
        }
      }
      for(let i=0;i<pts.length;i++) {
        const [x,y]=pts[i], flash=(1-ramp(.04,1.45,abs(p-i)))*alpha;
        if(flash===0) continue;
        glow(c,x,y,19,18,'#fff8cd',.25*flash);
        stroke(c,x,y-11,0,22,0,1.3,ivory,.86*flash);
        stroke(c,x-8,y,16,0,0,1.22,ivory,.91*flash);
      }
    }
    c.restore();
  }
  return {birch,chart,running,springing,stars,drawLinks};
})();
