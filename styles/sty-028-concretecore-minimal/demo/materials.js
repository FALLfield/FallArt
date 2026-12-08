"use strict";
const Stock = (() => {
  let state = 0x75a62b;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const cells = new Float32Array(256 * 256);
  for (let i = 0; i < cells.length; i++) cells[i] = random();
  function noise(x, y) {
    const a = Math.floor(x), b = Math.floor(y);
    let t = x-a, s = y-b;
    t *= t*(3-2*t); s *= s*(3-2*s);
    const row = (b & 255) << 8, next = ((b+1) & 255) << 8;
    const col = a & 255, right = (a+1) & 255;
    const f = cells[row+col], g = cells[next+col];
    return (f+(cells[row+right]-f)*t)*(1-s)+(g+(cells[next+right]-g)*t)*s;
  }
  function sheet(size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    return c;
  }
  function texture(canvas, repeat = [4,4]) {
    const levels = [];
    let c = canvas;
    while (true) {
      const w = c.width;
      const bytes = c.getContext("2d").getImageData(0,0,w,w).data;
      levels.push({data:new Uint32Array(bytes.buffer), mask:w-1, shift:Math.log2(w), size:w});
      if (w <= 2) break;
      const small = sheet(w/2);
      small.getContext("2d").drawImage(c,0,0,w/2,w/2);
      c = small;
    }
    return {levels, repeat, canvas};
  }
  function flat(rgb) {
    const c = sheet(2), ctx = c.getContext("2d");
    ctx.fillStyle = rgb; ctx.fillRect(0,0,2,2);
    return texture(c);
  }
  const N = 512;
  const fields = new Float32Array(N*N*6);
  // Tileable, independently seeded bands from aggregate grains up to broad stains.
  function tileNoise(x,y,kx,ky,offset) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let a = x-ix, b = y-iy;
    a *= a*(3-2*a); b *= b*(3-2*b);
    const cell = (i,j) => cells[((((j & (ky-1)) + offset) & 255)<<8) + ((i & (kx-1)) + offset & 255)];
    return ((1-a)*cell(ix,iy)+a*cell(ix+1,iy))*(1-b)+((1-a)*cell(ix,iy+1)+a*cell(ix+1,iy+1))*b;
  }
  function prepare() {
    for (let y=0; y<N; y++) for (let x=0; x<N; x++) {
      const i=(y*N+x)*6, u=x/N, v=y/N;
      fields[i]=tileNoise(u*4,v*4,4,4,21);
      fields[i+1]=tileNoise(u*16,v*16,16,16,83);
      fields[i+2]=tileNoise(u*64,v*64,64,64,111);
      fields[i+3]=tileNoise(u*128,v*8,128,8,40);
      fields[i+4]=random();
      fields[i+5]=random();
    }
  }
  const mats = {};
  function material(name, base, span, shader, finish) {
    const c=sheet(N), ctx=c.getContext("2d");
    const im=ctx.createImageData(N,N), p=im.data;
    for (let y=0; y<N; y++) for (let x=0;x<N;x++) {
      const j=y*N+x, i=j*6;
      const d=shader(x,y,fields[i],fields[i+1],fields[i+2],fields[i+3],fields[i+4],fields[i+5]);
      const patina = (fields[i]-.5)*6;
      p[j*4]=base[0]+d+patina; p[j*4+1]=base[1]+d; p[j*4+2]=base[2]+d-patina;
      p[j*4+3]=255;
    }
    ctx.putImageData(im,0,0);
    if (finish) finish(ctx);
    mats[name]=texture(c,span);
  }
  function pores(ctx,count, max, factor) {
    for (let i=0; i<count; i++) {
      const x=random()*N, y=random()*N, s=.25+random()**3*max, h=s*(.25+random()*.7);
      ctx.fillStyle="rgba(241,235,209,"+(.08+random()*.22)*factor+")";
      ctx.fillRect(x,y+1,s,h);
      ctx.fillStyle="rgba(24,27,24,"+(.15+random()*.54)*factor+")";
      ctx.beginPath(); ctx.ellipse(x,y,s,h,random()*2,0,Math.PI*2); ctx.fill();
    }
  }
  function weatheredFace(ctx,stone) {
    // Water carries fines down a face. Each stain feathers out over several
    // adjacent tracks, with a narrow dark core and a pale mineral deposit.
    for(let i=0;i<(stone?30:20);i++){
      const x=random()*N,y=stone?Math.floor(random()*8)*64:random()*N;
      const breadth=2+random()**2*18,length=16+random()**2*158;
      for(let j=0;j<9;j++){
        const u=x+(random()-.5)*breadth,v=y-length*(.16+random()*.84);
        const wash=ctx.createLinearGradient(u,v,u,y);
        wash.addColorStop(0,"rgba(40,44,33,0)");
        wash.addColorStop(.79,"rgba(40,44,33,.065)");
        wash.addColorStop(1,"rgba(40,44,33,.12)");
        ctx.fillStyle=wash;ctx.fillRect(u,v,.65+random()*breadth*.31,y-v);
      }
    }
    if(!stone)return;
    for(let i=0;i<48;i++){
      const x=random()*N,y=random()*N;
      const length=4+random()**2*48;
      ctx.strokeStyle=i%4===0?"rgba(211,205,177,.30)":"rgba(23,25,21,.37)";
      ctx.lineWidth=.38+random()*.85;ctx.beginPath();ctx.moveTo(x,y);
      let v=y;
      for(let k=1;k<=7;k++){
        v+=(random()-.47)*3;
        ctx.lineTo(x+length*k/7,v);
      }
      ctx.stroke();
    }
  }
  function formwork(ctx) {
    pores(ctx,2700,1.6,.92);
    weatheredFace(ctx,false);
    for(let y=64;y<512;y+=128) for(let x=64;x<512;x+=128) {
      ctx.fillStyle="rgba(222,220,194,.32)";
      ctx.beginPath(); ctx.arc(x,y-1,2.4,0,7); ctx.fill();
      ctx.fillStyle="rgba(23,32,29,.56)";
      ctx.beginPath(); ctx.arc(x,y,2.1,0,7); ctx.fill();
      const wash=ctx.createLinearGradient(x,y-24,x,y);
      wash.addColorStop(0,"rgba(41,40,23,0)"); wash.addColorStop(1,"rgba(41,40,23,.15)");
      ctx.fillStyle=wash; ctx.fillRect(x-1,y-24,1.8,23);
    }
  }
  function stock() {
    prepare();
    const cast=(x,y,a,b,c,d,g,h)=> (a-.5)*28+(b-.5)*18+(c-.5)*12+(d-.5)*13+(g-.5)*19
      - (x%64<1?13:0) + (x%64===1?5:0) - (h>.995?30:0);
    material("cast",[128,157,154],[4.8,4.8],cast,formwork);
    material("deck",[122,147,144],[5.4,5.4],(x,y,a,b,c,d,g,h)=>cast(x,y,a,b,c,d,g,h)+(y<2?-19:0),formwork);
    material("concrete",[169,165,153],[4.2,4.2],cast,formwork);
    material("washed",[169,163,151],[2.1,2.1],(x,y,a,b,c,d,g,h)=>(a-.5)*23+(b-.5)*13+(c-.5)*19+(g-.5)*35-(g>.78?h*58:0),ctx=>{pores(ctx,7300,1.8,1);weatheredFace(ctx,false);});
    material("pebble",[155,151,132],[1.5,1.5],(x,y,a,b,c,d,g,h)=>(a-.5)*20+(b-.5)*18+(c-.5)*21+(g-.5)*30,ctx=>pores(ctx,10500,2.8,1));
    // Masonry beds follow the arclength of the vault. The return of each course is staggered.
    material("basalt",[123,118,108],[6.2,3.7],(x,y,a,b,c,d,g,h)=>{
      const yy=y+(b-.5)*3.5+(g-.5)*1.8, row=Math.floor(yy/64);
      const xx=x+((row&1)?68:0)+(c-.5)*2.6;
      const bed=((yy%64)+64)%64, joint=((xx%128)+128)%128;
      const block=noise(Math.floor(xx/128)*15+5,row*9)*24-12;
      const seam=Math.min(bed,64-bed,joint,128-joint);
      return block+(a-.5)*56+(b-.5)*38+(c-.5)*46+(g-.5)*43+(d-.5)*27
        -(seam<1.5?61:seam<3.5?20:0)+(bed>3 && bed<5?16:0)
        +Math.max(0,c+b-1.25)*56-(h>.96?21:0);
    },ctx=>{pores(ctx,2400,3.4,.9);weatheredFace(ctx,true);});
    material("wet",[113,107,96],[5.6,5.6],(x,y,a,b,c,d,g,h)=>{
      const row=Math.floor(y/85.34), edge=Math.min((x+row*57)%171,y%85.34);
      const ripple=noise(x/21,y*.83);
      return (a-.5)*32+(b-.5)*32+(c-.5)*14+(g-.5)*22+(ripple-.5)*46
        +Math.max(0,b+ripple-1.2)*80-(edge<1.7?42:0)+(edge>=1.7 && edge<3?14:0);
    });
    material("asphalt",[50,68,70],[4,4],(x,y,a,b,c,d,g,h)=>(a-.5)*12+(b-.5)*9+(c-.5)*6+(g-.5)*24+(h>.94?24*g:0));
    material("walk",[157,178,171],[3.8,3.8],(x,y,a,b,c,d,g,h)=>(a-.5)*29+(b-.5)*15+(d-.5)*9+(g-.5)*30-(y<2?32:0),ctx=>pores(ctx,1700,1.2,.8));
    material("line",[197,205,191],[1.25,1.25],(x,y,a,b,c,d,g,h)=>(a-.5)*15+(g-.5)*28-(g>.92?h*84:0));
    material("paving",[142,134,124],[3,3],(x,y,a,b,c,d,g)=>{
      const yy=y+(g-.5)*.8, j=Math.floor(yy/32), xx=x+(j&1)*32;
      const edge=Math.min(xx%64,yy%32);
      return noise(Math.floor(xx/64)*17,j*7)*21-10+(a-.5)*17+(c-.5)*15+(g-.5)*29-(edge<1.7?37:0)+(edge>=1.7&&edge<3?12:0);
    });
    material("glass",[139,164,163],[7.4,4.4],(x,y,a,b,c,d,g)=>{
      const reflection=noise(x*.016+17,y*.008)*22;
      return (a-.5)*28+(d-.5)*7+reflection-12+(g-.5)*4;
    });
    material("soil",[49,47,36],[1.1,1.1],(x,y,a,b,c,d,g)=>(a-.5)*15+(c-.5)*20+(g-.5)*33);
    material("bark",[93,90,71],[.45,1.2],(x,y,a,b,c,d,g)=>(a-.5)*21+(d-.5)*55+(g-.5)*25);
    for (const [name,rgb] of Object.entries({metal:"#556266",blue:"#384e5a",black:"#222a2b",trim:"#b3b9b3",brass:"#625b47",opal:"#fff7d9",curtain:"#c7c7b9",soilDark:"#302f26"})) mats[name]=flat(rgb);
    for (const [key, label, color] of [["bay","B / 04","#c4d6cc"],["entry","02","#bcbdab"]]) {
      const c=sheet(256), ctx=c.getContext("2d");
      ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillStyle=color;
      ctx.font= key==="bay" ? "bold 62px monospace" : "82px sans-serif";
      ctx.fillText(label,128,128);
      mats[key]=texture(c,[1,1]);
    }
    plants();
    return mats;
  }
  function plants() {
    // Each transparent spray has its own woody structure, not a silhouette stamped as a cloud.
    for(let variant=0;variant<6;variant++){
      const c=sheet(256), ctx=c.getContext("2d");
      const palette=[[65,83,59],[83,99,65],[104,115,74],[74,89,66],[93,109,82],[57,77,59]][variant];
      function leaf(x,y,ang,len,w) {
        ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
        const light=(random()-.45)*49+(220-y)*.08;
        const color=(d)=>'rgb('+palette.map(k=>Math.round(clamp(k+light+d,0,255))).join(",")+')';
        ctx.fillStyle=color(0); ctx.beginPath(); ctx.moveTo(0,0);
        ctx.quadraticCurveTo(len*.35,-w,len,-w*.18);
        ctx.quadraticCurveTo(len*.57,w,0,0); ctx.fill();
        ctx.fillStyle=color(13); ctx.beginPath(); ctx.moveTo(0,0);
        ctx.quadraticCurveTo(len*.35,-w,len,-w*.18); ctx.closePath(); ctx.fill();
        if(random()>.53){ctx.strokeStyle=color(34); ctx.lineWidth=.52; ctx.beginPath();ctx.moveTo(1,0);ctx.lineTo(len*.77,-w*.12);ctx.stroke();}
        ctx.restore();
      }
      function twig(x,y,angle,length,width,depth) {
        const ex=x+Math.cos(angle)*length, ey=y+Math.sin(angle)*length;
        ctx.strokeStyle=depth>1?"#66644e":"#75745b";ctx.lineWidth=width;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
        if(depth>0){
          for(let k=0;k<3;k++){
            const t=.38+k*.28;
            twig(x+(ex-x)*t,y+(ey-y)*t,angle+(k%2===0?-1:1)*(.34+random()*.72),length*(.51+random()*.16),width*.60,depth-1);
          }
        }else{
          for(let k=0;k<7;k++){
            const t=.12+k*.14;
            leaf(x+(ex-x)*t,y+(ey-y)*t,angle+(k%2?1:-1)*(.48+random()*.66),8+random()*12,2.3+random()*3.8);
          }
        }
      }
      for(let j=0;j<4;j++)twig(125+random()*8,247,-2.12+j*.37+random()*.13,66+random()*23,2.4,3);
      mats["spray"+variant]=texture(c,[1,1]);
    }
    const c=sheet(256), ctx=c.getContext("2d");
    for(let k=0;k<78;k++){
      const x=125+(random()-.5)*40,y=237+random()*8;
      const dx=(random()-.5)*215, apex=24+random()*140, end=apex+random()*80;
      const v=44+random()*57;
      ctx.fillStyle='rgb('+Math.round(v*.89)+','+Math.round(v+12)+','+Math.round(v*.60)+')';
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.45,apex-42,x+dx,end);
      ctx.quadraticCurveTo(x+dx*.46,apex-30,x+2+random()*3,y);ctx.fill();
    }
    mats.grass=texture(c,[1,1]);
  }
  return {stock,mats,random,noise,clamp,texture};
})();
