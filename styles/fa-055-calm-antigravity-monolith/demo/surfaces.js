/* Paint and presswork in local face coordinates. Each canvas is built once. */
const Surfaces = (() => {
  "use strict";
  const make = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };
  let seed = 550021;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function rect(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function gradient(g, x, y, w, h, colors, across = false) {
    const grad = g.createLinearGradient(x, y, x + (across ? w : 0), y + (across ? 0 : h));
    colors.forEach(([t, c]) => grad.addColorStop(t, c));
    rect(g, x, y, w, h, grad);
  }
  function path(g, points, color, stroke, width = 1) {
    g.beginPath();
    points.forEach(([x,y], i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
    if (color) { g.closePath(); g.fillStyle = color; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }
  function line(g, x, y, xx, yy, color, width = 1) {
    path(g, [[x,y],[xx,yy]], null, color, width);
  }
  function ellipse(g, x,y, a,b, color, stroke, width = 1) {
    g.beginPath(); g.ellipse(x,y,a,b,0,0,2*Math.PI);
    if (color) { g.fillStyle=color; g.fill(); }
    if (stroke) { g.strokeStyle=stroke; g.lineWidth=width; g.stroke(); }
  }
  function label(g, s, x, y, size, color, weight = 500, narrow = 1) {
    g.save();
    g.translate(x,y); g.scale(narrow,1);
    g.fillStyle=color; g.font=weight + " " + size + 'px "Helvetica Neue", Arial, sans-serif';
    g.fillText(s,0,0); g.restore();
  }
  function bolt(g, x, y, r = 2.2) {
    ellipse(g,x+.5,y+1,r+1,r+1,"rgba(34,41,42,.32)");
    ellipse(g,x,y,r,r,"#9c9d98","#555c5b",.7);
    line(g,x-r*.6,y-r*.3,x+r*.5,y-r*.7,"#e1e0d7",.9);
    line(g,x-r*.46,y+.4,x+r*.46,y-.3,"#575c5b",.75);
  }
  function grain(c, amount) {
    const g=c.getContext("2d"), pixels=g.getImageData(0,0,c.width,c.height);
    const d=pixels.data;
    for (let i=0;i<d.length;i+=4) {
      const n=(random()-.5)*amount;
      d[i]+=n; d[i+1]+=n; d[i+2]+=n;
    }
    g.putImageData(pixels,0,0);
    return c;
  }
  function plate(g,x,y,w,h,base="#e4dfd4") {
    rect(g,x+2,y+3,w,h,"#8e8a80"); rect(g,x,y,w,h,base);
    line(g,x+1,y+1,x+w-1,y+1,"#faf4e9",1.5);
    for (const px of [x+8,x+w-8]) for (const py of [y+8,y+h-8]) bolt(g,px,py);
  }
  function decal(g,x,y,w) {
    const h=w*.38;
    rect(g,x,y,w,h,"#efc04b"); rect(g,x,y,w,1,"#fff0bb");
    path(g,[[x+w*.08,y+h*.81],[x+w*.2,y+h*.18],[x+w*.32,y+h*.81]],"#302f29");
    label(g,"!",x+w*.175,y+h*.7,h*.48,"#f7ce5a",700);
    label(g,"CAUTION",x+w*.37,y+h*.47,h*.31,"#34352f",700,.86);
    for (let i=0;i<2;i++) rect(g,x+w*.37,y+h*(.58+i*.1),w*(.51-i*.07),1.3,"#635b3d");
  }
  function casting(g,x,y,w,h,horizontal=false) {
    gradient(g,x,y,w,h,[[0,"#f3ebdc"],[.085,"#e9e0cf"],[.77,"#d0c9bb"],[1,"#b5b3a8"]]);
    const a=horizontal ? w*.28 : w*.18, b=horizontal ? h*.2 : h*.29;
    ellipse(g,x+w*.51,y+h*.5,a+1.3,b+1.3,"#f0eadd");
    ellipse(g,x+w*.51,y+h*.48,a,b,"#66675f");
    ellipse(g,x+w*.5,y+h*.45,a*.77,b*.79,"#313a3a");
  }
  function frame(g,w,h,thick) {
    const s=thick;
    gradient(g,0,0,w,s,[[0,"#fff9ec"],[.17,"#ede7db"],[.8,"#ddd6ca"],[1,"#8e8e85"]]);
    gradient(g,0,h-s,w,s,[[0,"#a3a297"],[.15,"#f2ecdf"],[.45,"#e1dbce"],[1,"#cac6b9"]]);
    for (const x of [0,w-s]) {
      gradient(g,x,s,s,h-2*s,[[0,"#9f9e92"],[.12,"#f2ebdf"],[.63,"#e2dccf"],[1,"#b0afa5"]],true);
      for (const y of [0,h-s]) casting(g,x,y,s,s);
    }
    for (const x of [s+9,w-s-9]) for(let y=s+18;y<h-s;y+=68) bolt(g,x,y,2.1);
  }
  function side() {
    const w=1536,h=640,c=make(w,h),g=c.getContext("2d");
    gradient(g,0,0,w,h,[[0,"#cfc9bd"],[.11,"#e7dfd2"],[.64,"#eee7da"],[1,"#dcd7cb"]]);
    // Fine stipple and very occasional streaking in the powder coat.
    for(let i=0;i<470;i++){
      const x=random()*w,y=random()*h;
      rect(g,x,y,random()*1.8+.5,4+random()*62,"rgba(109,103,88,.032)");
    }
    label(g,"COLD STORAGE",388,333,78,"#263b50",550,.91);
    label(g,"TEMPERATURE CONTROLLED",393,365,21,"#475560",500,.95);
    label(g,"TCU  204085  7",1244,91,32,"#454942",600,.72);
    label(g,"22 R1",1246,121,24,"#50534f",600,.76);
    rect(g,85,492,115,1.5,"#717674");
    label(g,"INSULATED",85,512,16,"#535e61",600,.87);
    label(g,"MAX. 30 480 KG",85,533,15,"#535e61",500,.84);
    // Narrow folded returns between wide sections of insulated sheet.
    for(let x=62;x<w-32;x+=78) {
      gradient(g,x,22,11,h-48,[[0,"rgba(94,92,81,0)"],[.24,"rgba(91,89,82,.18)"],
        [.41,"rgba(72,74,72,.30)"],[.55,"rgba(255,250,234,.70)"],[.85,"rgba(255,254,248,.36)"],[1,"rgba(255,252,240,0)"]],true);
    }
    gradient(g,0,21,w,19,[[0,"#797e7a70"],[1,"#797e7a00"]]);
    frame(g,w,h,24);
    for(let x=85;x<1510;x+=156) {
      bolt(g,x,12,1.7);bolt(g,x,624,1.8);
    }
    return grain(c,4.5);
  }
  function louvre(g,x,y,w,h,step) {
    rect(g,x-3,y-3,w+6,h+6,"#a7aaa0");
    rect(g,x,y,w,h,"#3b4749");
    for(let yy=y+2;yy<y+h-3;yy+=step) {
      gradient(g,x+2,yy,w-4,step*.76,[[0,"#bbbcb0"],[.17,"#8e9691"],[.62,"#586464"],[1,"#39474b"]]);
    }
    for(let xx=x+22;xx<x+w;xx+=55) rect(g,xx,y,2.4,h,"#697371");
  }
  function fan(g,cx,cy,r) {
    // Recessed impeller, directional blades, wire guard and four retaining ears.
    const well=g.createRadialGradient(cx-r*.16,cy-r*.2,2,cx,cy,r);
    well.addColorStop(0,"#46545a"); well.addColorStop(.83,"#26373e"); well.addColorStop(1,"#19292e");
    ellipse(g,cx+2,cy+4,r+6,r+6,"#8f928a");
    ellipse(g,cx,cy,r+4,r+4,"#d2d2c6","#858c84",2);
    ellipse(g,cx,cy,r,r,well);
    g.save();g.translate(cx,cy);
    for(let i=0;i<8;i++) {
      g.rotate(Math.PI/4);
      g.beginPath();g.moveTo(12,4);g.bezierCurveTo(27,-2,r*.77,-r*.46,r*.94,-r*.23);
      g.bezierCurveTo(r*.97,-r*.07,r*.91,r*.19,r*.80,r*.25);
      g.bezierCurveTo(r*.58,r*.16,r*.51,r*.01,10,13);
      g.fillStyle="#73807f";g.fill();
    }
    ellipse(g,0,0,r*.18,r*.18,"#a7aea6","#4b585c",2);
    g.restore();
    for(let a=0;a<Math.PI*2;a+=Math.PI/6) {
      line(g,cx+Math.cos(a)*r*.13,cy+Math.sin(a)*r*.13,cx+Math.cos(a)*r,cy+Math.sin(a)*r,"#b2b8af",2.6);
    }
    for(let rr=r*.20;rr<r;rr+=6.8) {
      ellipse(g,cx+.8,cy+1.2,rr,rr,null,"#293e4799",2.8);
      ellipse(g,cx,cy,rr,rr,null,"#c1c6bb",1.65);
    }
    for(const a of [.76,2.38,3.9,5.55]) bolt(g,cx+(r+7)*Math.cos(a),cy+(r+7)*Math.sin(a),3.2);
  }
  function machinery() {
    const c=make(672,672),g=c.getContext("2d");
    gradient(g,0,0,672,672,[[0,"#676e67"],[.18,"#aaa99b"],[.6,"#747c76"],[1,"#3e4a4c"]]);
    rect(g,34,28,604,607,"#424d4d");
    plate(g,51,39,570,145,"#dbd8cb");
    louvre(g,75,70,355,79,7);
    label(g,"REFRIGERATION",453,87,17,"#535c59",600,.8);
    label(g,"04",451,147,65,"#525a58",500,.81);
    rect(g,528,120,63,3,"#88918a");
    for(let i=0;i<4;i++) rect(g,528,129+4*i,45-i*3,1.2,"#8e948a");
    gradient(g,43,196,587,418,[[0,"#3b4749"],[.25,"#717a72"],[.8,"#737c77"],[1,"#374849"]]);
    louvre(g,62,222,203,336,8);
    // Pipework sits in the pocket below the condenser enclosure.
    for(let i=0;i<4;i++){
      const x=230+i*63;
      g.beginPath();g.moveTo(x,503);g.lineTo(x,563);
      g.quadraticCurveTo(x,584,x+20,584);g.lineTo(x+62,584);
      g.strokeStyle="#394b4b";g.lineWidth=13;g.stroke();
      g.strokeStyle=i%2?"#9e9b7d":"#aaa99c";g.lineWidth=7;g.stroke();
    }
    plate(g,258,208,349,319,"#d7d6c8");
    fan(g,433,358,116);
    plate(g,69,373,145,146,"#c9cbbf");
    rect(g,82,392,115,56,"#66726e");
    rect(g,90,402,73,31,"#283d40");
    label(g,"−18.0",96,426,23,"#c2d7c1",500,.93);
    ellipse(g,180,411,3,3,"#b0d09c");
    for(let i=0;i<4;i++) rect(g,88+i*25,462,17,8,"#808c85");
    decal(g,100,486,61);
    plate(g,38,604,597,37,"#dad6c8");
    label(g,"SERVICE ACCESS",68,629,12,"#4c5855",600,.91);
    decal(g,491,538,62);
    frame(g,672,672,31);
    for(let x=54;x<635;x+=48){bolt(g,x,15,3.1);bolt(g,x,655,3.1);}
    for(let y=58;y<630;y+=49){bolt(g,14,y,3.2);bolt(g,657,y,3.2);}
    return grain(c,5);
  }
  function door(right) {
    const w=320,h=640,c=make(w,h),g=c.getContext("2d");
    rect(g,0,0,w,h,"#3b4242");rect(g,6,5,w-12,h-10,"#a7aa9f");
    gradient(g,10,10,w-20,h-20,[[0,"#e5e1d5"],[.37,"#eae6db"],[1,"#d9d8cd"]]);
    for(let y=22;y<h-9;y+=39){bolt(g,19,y,1.8);bolt(g,w-18,y,1.8);}
    const axis=right ? 68:249, edge=right ? w-1:1, sign=right ? -1:1;
    for(const y of [72,239,415,561]){
      const tip=edge+sign*66;
      path(g,[[edge,y-10],[tip,y-7],[tip,y+11],[edge,y+15]],"#a2a69e","#838b84",1.6);
      for(const q of [31,52]){bolt(g,edge+q*sign,y,3.1);}
      gradient(g,edge+(right?-14:0),y-17,15,38,[[0,"#586460"],[.27,"#d1d1c2"],[.52,"#b9b8ab"],[1,"#546265"]],true);
    }
    rect(g,axis-2,21,13,h-42,"#91968d");
    gradient(g,axis-5,12,13,h-24,[[0,"#666e69"],[.18,"#a8ada3"],[.44,"#e0dfcf"],[.67,"#c0c3b5"],[1,"#68736f"]],true);
    for(const y of [29,159,309,496,603]){
      plate(g,axis-14,y-8,33,16,"#a8aea5");rect(g,axis-8,y-11,18,20,"#b3b9ae");
      line(g,axis-7,y-9,axis+7,y-9,"#e3e3d2",2);
    }
    const handle=right?1:-1;
    line(g,axis,394,axis+handle*95,409,"#707a76",10);
    line(g,axis,391,axis+handle*95,405,"#c8cabe",7);
    line(g,axis+handle*75,403,axis+handle*117,409,"#3f4b4b",8);
    if(right){
      label(g,"TCU 204085 7",103,105,24,"#3f4a47",600,.71);
      label(g,"22 R1",106,130,20,"#46514d",550,.76);
      label(g,"COLD STORAGE",107,240,19,"#374c5b",600,.71);
      rect(g,108,250,115,1,"#6c7a7d");
      label(g,"INSULATED UNIT",108,269,11,"#596964",500,.91);
    }else{
      decal(g,113,211,79);
      plate(g,118,460,76,89,"#bdc1b8");
      for(let i=0;i<9;i++)rect(g,127,477+6*i,49-(i%4)*4,1.4,"#808b85");
    }
    return grain(c,4);
  }
  function deck(under) {
    const w=1344,h=560,c=make(w,h),g=c.getContext("2d");
    gradient(g,0,0,w,h,under?[[0,"#c4bbaa"],[.32,"#dcd3c2"],[1,"#a8a89d"]]:
      [[0,"#d6d1c5"],[.6,"#eee7d9"],[1,"#d5d0c5"]]);
    for(let x=35;x<w;x+=under?84:41){
      gradient(g,x,17,under?8:12,h-34,[[0,"#88887e50"],[.38,"#c6c3b7"],[.51,"#f7f0dd"],[1,"#d3ccbc00"]],true);
    }
    if(under){
      const pitch=(w-w*.2/5.76)/8;
      for(let j=0;j<=8;j++){
        const x=w*.1/5.76+j*pitch;
        gradient(g,x-17,10,47,h-20,[[0,"#514d4700"],[.35,"#5f584c45"],[.61,"#645b4d38"],[1,"#5b564d00"]],true);
      }
    }
    frame(g,w,h,18);return grain(c,4);
  }
  function liner(floor) {
    const c=make(768,448),g=c.getContext("2d");
    gradient(g,0,0,768,448,floor?[[0,"#9eaeb2"],[1,"#b4c2c6"]]:[[0,"#d9e7ec"],[.43,"#f7faf8"],[1,"#c3d7df"]]);
    for(let x=9;x<768;x+=floor?19:56){
      gradient(g,x,1,floor?9:5,446,[[0,"#657e8c88"],[.38,"#a2b8c1"],[.59,"#f4fafa"],[1,"#d1dfe100"]],true);
    }
    return grain(c,3.2);
  }
  function bulkhead() {
    const c=make(576,576),g=c.getContext("2d");
    gradient(g,0,0,576,576,[[0,"#bfd1d8"],[.20,"#eef5f4"],[.8,"#e3edef"],[1,"#a7bdc7"]]);
    plate(g,24,30,528,166,"#dce6e7");
    louvre(g,62,67,452,87,7);
    for(let x=24;x<576;x+=42){
      rect(g,x,214,3,340,"#bbcdd1");rect(g,x+3,214,3,340,"#f6fbf9");
    }
    return grain(c,3);
  }
  function insideDoor() {
    const c=make(320,640),g=c.getContext("2d");
    rect(g,0,0,320,640,"#3d4c52");rect(g,6,6,308,628,"#798b92");
    gradient(g,12,12,296,616,[[0,"#c3d3d8"],[.18,"#f1f6f4"],[.66,"#dfeaed"],[1,"#c4d4db"]],true);
    plate(g,54,321,47,92,"#bdced1");
    for(const y of [337,394])ellipse(g,76,y,6,6,"#778b91");
    line(g,76,337,76,394,"#8b9fa4",7);
    line(g,74,338,74,392,"#f3f8f5",2.4);
    for(let y=28;y<630;y+=48){bolt(g,21,y,1.9);bolt(g,300,y,1.9);}
    return grain(c,3);
  }
  const left=door(false),right=door(true);
  const doors=make(672,672),dg=doors.getContext("2d");
  rect(dg,0,0,672,672,"#6f766e");dg.drawImage(left,22,22,314,628);dg.drawImage(right,336,22,314,628);frame(dg,672,672,22);
  const service=machinery(),serviceCore=make(610,610),fitting=make(80,64);
  serviceCore.getContext("2d").drawImage(service,31,31,610,610,0,0,610,610);
  casting(fitting.getContext("2d"),0,0,80,64,true);
  return {make,grain,random,side:side(),service,serviceCore,fitting,left,right,doors,
    bulkhead:bulkhead(),insideDoor:insideDoor(),roof:deck(false),bottom:deck(true),liner:liner(false),floor:liner(true)};
})();
