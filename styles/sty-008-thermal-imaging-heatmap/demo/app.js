"use strict";

(() => {
  const canvas = document.querySelector("#monitor");
  const screen = canvas.getContext("2d", {alpha:false});
  const W = 360, H = 640, AW = 576, AH = 1008, density = 1.2;
  const duration = 13;
  const signal = document.createElement("canvas");
  signal.width = W;
  signal.height = H;
  const sensor = signal.getContext("2d", {alpha:false});
  const frame = sensor.createImageData(W,H);
  const pixels = new Uint32Array(frame.data.buffer);
  const TAU = 2*Math.PI;
  const clamp = (x, a, b) => Math.max(a,Math.min(b,x));
  const ease = x => { x=clamp(x,0,1); return x*x*(3-2*x); };
  const mix = (a,b,t) => a+(b-a)*t;
  const frac = x => x-Math.floor(x);

  // One reproducible fixed-pattern sensor and a smoothly interpolated noise field.
  const random = new Uint8Array(256*256);
  let seed = 0x728ac51;
  for (let i=0; i<random.length; i++) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    random[i] = seed >>> 24;
  }
  function noise(x,y) {
    const ix=Math.floor(x), iy=Math.floor(y);
    let fx=x-ix, fy=y-iy;
    fx=fx*fx*(3-2*fx);
    fy=fy*fy*(3-2*fy);
    const row=(iy&255)<<8, next=((iy+1)&255)<<8;
    return mix(mix(random[row+(ix&255)],random[row+((ix+1)&255)],fx),
      mix(random[next+(ix&255)],random[next+((ix+1)&255)],fx),fy)/255-.5;
  }

  // yaw, elevation and roll in radians; target in object coordinates.
  const optics = [
    {yaw:-.42, elevation:.91, roll:-.29, target:[.075,1.25,.03], scale:178},
    {yaw:.43, elevation:.295, roll:.19, target:[-.31,.01,.06], scale:99},
    {yaw:-.22, elevation:.12, roll:-.098, target:[-1.73,.15,.20], scale:202}
  ];

  // Nominal signal in each exposure, response to the travelling thermal front, finish.
  const materials = {
    fin:       [.51,.666,.34,.70,0], lip:       [.60,.756,.42,.75,0],
    rim:       [.52,.632,.38,.68,0], shadowLip: [.32,.405,.23,.52,0],
    under:     [.22,.325,.192,.43,0],core:       [.56,.685,.46,.88,0],
    header:    [.53,.532,.35,.50,0], glaze:     [.57,.65,.43,.68,0],
    return:    [.42,.556,.492,1,1],   feed:      [.43,.594,.49,.74,1],
    washer:    [.203,.316,.32,.32,2], band:      [.44,.51,.555,.70,2],
    nut:       [.385,.466,.519,.66,2],screw:     [.27,.397,.35,.38,2],
    socket:    [.115,.188,.148,.12,2]
  };
  const materialNames = Object.keys(materials);
  const classes = Object.values(materials);

  function project(view, shot) {
    const {yaw,elevation,roll,target,scale} = view;
    const cy=Math.cos(yaw), sy=Math.sin(yaw), ce=Math.cos(elevation), se=Math.sin(elevation);
    const cr=Math.cos(roll), sr=Math.sin(roll), zoom=scale*density;
    return exchanger.vertices.map(({p,n,material}) => {
      const x=p[0]-target[0], y=p[1]-target[1], z=p[2]-target[2];
      const right=x*cy-z*sy, front=x*sy+z*cy, down=front*se-y*ce;
      const toward=(n[0]*sy+n[2]*cy)*ce+n[1]*se;
      const diffuse=-.49*n[0]+.52*n[1]+.53*n[2];
      let brightness=materials[material][shot]+diffuse*(shot===0?.20:.177);
      brightness+=.039*(1-Math.abs(toward))-.022;
      if (material==="socket") brightness=materials.socket[shot]+.035*diffuse;
      return {x:AW/2+zoom*(cr*right-sr*down), y:AH/2+zoom*(sr*right+cr*down),
        depth:ce*front+se*y, brightness, p, kind:materialNames.indexOf(material)};
    });
  }

  // Orthographic z-buffer. World coordinates keep machining marks, pits and flow
  // attached to the ceramic even when the inspection window moves across it.
  function surfaces(shot) {
    const n=AW*AH, depth=new Float32Array(n).fill(-1e4);
    const map={kind:new Int8Array(n).fill(-1), energy:new Float32Array(n),
      x:new Float32Array(n), y:new Float32Array(n), z:new Float32Array(n)};
    const vertices=project(optics[shot],shot);
    for (const indices of exchanger.triangles) {
      const a=vertices[indices[0]], b=vertices[indices[1]], c=vertices[indices[2]];
      const bx=b.x-a.x, by=b.y-a.y, cx=c.x-a.x, cy=c.y-a.y;
      const det=bx*cy-by*cx;
      if (Math.abs(det)<.0001) continue;
      const xmin=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)));
      const xmax=Math.min(AW-1,Math.floor(Math.max(a.x,b.x,c.x)));
      const ymin=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)));
      const ymax=Math.min(AH-1,Math.floor(Math.max(a.y,b.y,c.y)));
      const du=cy/det, dv=-by/det;
      for (let j=ymin;j<=ymax;j++) {
        let u=((xmin-a.x)*cy-(j-a.y)*cx)/det;
        let v=(bx*(j-a.y)-by*(xmin-a.x))/det;
        for (let i=xmin;i<=xmax;i++,u+=du,v+=dv) {
          if (u<-.00001||v<-.00001||u+v>1.00001) continue;
          const w=1-u-v, k=j*AW+i;
          const d=w*a.depth+u*b.depth+v*c.depth;
          if (d<=depth[k]) continue;
          depth[k]=d;
          map.kind[k]=a.kind;
          map.energy[k]=w*a.brightness+u*b.brightness+v*c.brightness;
          map.x[k]=w*a.p[0]+u*b.p[0]+v*c.p[0];
          map.y[k]=w*a.p[1]+u*b.p[1]+v*c.p[1];
          map.z[k]=w*a.p[2]+u*b.p[2]+v*c.p[2];
        }
      }
    }
    return map;
  }

  // Cold surrounding cabinet: folded panel edges, recessed vents, flush fasteners.
  // At macro magnification only its broad oxide mottling resolves.
  function backing(x,y,shot) {
    const a=noise(x*.012+4,y*.010);
    const b=noise(x*.039,y*.044);
    const c=noise(x*.15+11,y*.13+4);
    if (shot===0) {
      const islands=noise(.018*x+5+a*.85,.017*y+31+b*.66);
      return .49+.19*a+.105*b+.075*c-.22*ease((islands-.12)*3.6);
    }
    const panel=x*.991+y*.109, along=y*.991-x*.109;
    let t=(shot===1?.174:.092)+a*.096+b*.042+c*.020;
    t+=.037*Math.sin(.013*panel+.68)-.025*Math.cos(.016*along);
    const edge=Math.abs(panel+138);
    if (edge<3.0) t-=.060*(1-edge/3.0);
    if (panel< -142) t+=.025;
    // Slotted opening low on the backplate, another just off its upper edge.
    const cell=frac((along+35)/11);
    const vents=ease((-panel-50)/13)*ease((panel+204)/10)*
      Math.max(ease((along-113)/12)*ease((205-along)/9),ease((-along-228)/11));
    t-=vents*.065*ease((cell-.28)*12)*ease((.73-cell)*12);
    const screwX=panel+151, screwY=frac((along+42)/141)*141-70.5;
    const bolt=screwX*screwX+screwY*screwY;
    if(bolt<36) t+=bolt<15?-.070:.024;
    return t;
  }

  function bake(shot) {
    const map=surfaces(shot), count=AW*AH;
    const energy=new Float32Array(count), phase=new Uint8Array(count), activity=new Uint8Array(count);
    for (let j=0,k=0;j<AH;j++) for (let i=0;i<AW;i++,k++) {
      const sx=(i-AW/2)/density, sy=(j-AH/2)/density;
      const kind=map.kind[k];
      let t;
      if (kind===-1) {
        t=backing(sx,sy,shot);
        if (shot!==0 && i>20 && j>27 && map.kind[k-26*AW-19]>=0) t-=.039;
      } else {
        const x=map.x[k], y=map.y[k], z=map.z[k];
        const m=classes[kind], finish=m[4];
        const u=x+z*.71, v=y+z*.43-x*.12;
        const grain=noise(u*17.1+12,v*17.1-9);
        const cloud=noise(u*2.4+11,v*2.55+4);
        const oxide=noise(u*8+cloud*.85,v*7+cloud);
        const pore=noise(u*111+oxide,v*115);
        t=map.energy[k]+cloud*.102+oxide*.068+grain*.047+pore*.035;
        if(shot===0) t+=oxide*.059+grain*.026;
        if(finish===0) {
          const r=Math.hypot(x,z);
          // Fine concentric turning lines interrupted by glaze and porous patches.
          t+=.015*Math.sin(r*366+y*54+oxide*3)*(.64+grain*.6);
          t-=.065*ease((pore-.236)*4.8)*ease((grain+.24)*3);
          const hot=(x-.30)*(x-.30)*1.8+(z-.63)*(z-.63)*2.6+(y-.06)*(y-.06)*.57;
          t+=(shot===1?.147:.065)*Math.exp(-hot);
        } else if(finish===1) {
          const side=x < -1.28 ? x+1.62 : x;
          const az=Math.atan2(z-.20,side);
          t+=.039*Math.sin(az*14+.95*y+.7*oxide)+.018*Math.sin(az*51-1.8*y);
          t+=.107*Math.exp(-10*(z-.27)*(z-.27))*Math.max(0,Math.cos(az*2.1+y*.66));
        } else {
          t+=.013*Math.sin((x*37+z*21+y*108)*Math.PI+grain);
        }
        const bypass=x < -1.10;
        const route=bypass ? .58-y*.183+z*.13 : .44+y*.135+x*.053+z*.083;
        phase[k]=Math.floor(frac(route+.022*cloud)*256);
        activity[k]=Math.round(255*m[3]*(bypass||finish===0?1:.75));
      }
      energy[k]=clamp(t,0,1)*255;
    }
    // Limited sensor focus lets a little heat bleed across the ceramic silhouette.
    const heat=new Uint8Array(count);
    for(let k=0;k<count;k++) {
      if(k<AW*2||k>=count-2*AW||k%AW<2||k%AW>=AW-2) {
        heat[k]=energy[k]; continue;
      }
      let h=.48*energy[k]+.09*(energy[k+1]+energy[k-1]+energy[k+AW]+energy[k-AW])+
        .04*(energy[k+2]+energy[k-2]+energy[k+2*AW]+energy[k-2*AW]);
      if(k>=7*AW && k<count-7*AW && k%AW>=7 && k%AW<AW-7) {
        const surround=(energy[k+7]+energy[k-7]+energy[k+7*AW]+energy[k-7*AW])*.25;
        h+=Math.max(0,surround-h)*.18;
      }
      heat[k]=Math.round(h);
    }
    return {heat,phase,activity};
  }

  // Three measured-looking response curves. Endpoints remain on the instrument scale.
  const stops=[
    [[0,"071a49"],[.13,"03396c"],[.22,"172e68"],[.33,"65244f"],[.44,"aa2036"],
     [.56,"d5252d"],[.70,"ec3930"],[.83,"fc6244"],[.93,"ff9c55"],[1,"ffd58b"]],
    [[0,"080929"],[.13,"16134b"],[.24,"302781"],[.34,"5544ae"],[.44,"9258c5"],
     [.53,"d06cb5"],[.62,"f38f96"],[.71,"ffad65"],[.81,"ffce5e"],[.91,"fff397"],[1,"fffcd9"]],
    [[0,"070922"],[.14,"141348"],[.26,"24256c"],[.37,"514397"],[.46,"a45ba4"],
     [.54,"dc6286"],[.63,"ef694b"],[.73,"fa8c35"],[.84,"ffc45c"],[1,"fff8bc"]]
  ];
  function lookup(stops) {
    const knots=stops.map(([at,hex])=>[at,...[0,2,4].map(n=>parseInt(hex.slice(n,n+2),16))]);
    return Array.from({length:256},(_,n)=>{
      const t=n/255;
      let j=1;
      while(j<knots.length-1&&knots[j][0]<t) j++;
      const a=knots[j-1],b=knots[j],f=(t-a[0])/(b[0]-a[0]);
      const r=Math.round(mix(a[1],b[1],f)),g=Math.round(mix(a[2],b[2],f)),bl=Math.round(mix(a[3],b[3],f));
      return (0xff000000|(bl<<16)|(g<<8)|r)>>>0;
    });
  }
  const luts=stops.map(lookup);
  const plates=[];
  const heatWave=Array.from({length:256},(_,i)=>{
    const a=TAU*i/256;
    const peak=.5+.5*Math.cos(a);
    return .133*Math.pow(peak,8)+.028*Math.cos(a-.85)-.021;
  });

  function camera(shot,t) {
    if(shot===0) {
      const p=ease(t/3.80);
      return {z:mix(1.48,1.08,p), x:mix(-49,31,p),y:mix(-42,26,p),
        spotX:mix(138,194,p),spotY:mix(297,339,p)};
    }
    if(shot===1) {
      const p=ease((t-3.66)/4.92);
      return {z:mix(1.115,.95,p),x:mix(-5,3,p),y:mix(-22,10,p),
        spotX:mix(181,200,p),spotY:mix(269,353,p)};
    }
    const p=ease((t-8.45)/4.41);
    return {z:mix(1.18,1.55,p),x:mix(12,-4,p),y:mix(-73,80,p),
      spotX:mix(199,208,p),spotY:mix(268,385,p)};
  }

  // The wipe is a single rolling sensor readout crossing between camera exposures.
  function schedule(t) {
    for (const [start,from,to] of [[3.66,0,1],[8.45,1,2],[12.78,2,0]]) {
      if(t>=start && t<start+.19) return {from,to,line:H*ease((t-start)/.19)};
    }
    const s=t<3.66||t>=12.97 ? 0 : t<8.45 ? 1 : 2;
    return {from:s,to:s,line:0};
  }

  function sampleState(id,t) {
    const c=camera(id,id===0&&t>10?0:t);
    return {plate:plates[id],lut:luts[id],step:density/c.z, c};
  }

  function acquire(t,cut,states) {
    const tick=Math.floor(t*24);
    const drift=Math.round(256*frac(t*3/duration));
    let spot=0;
    const hudShot=cut.line>H*.5?cut.to:cut.from;
    const marker=states[hudShot].c, spotX=Math.round(marker.spotX), spotY=Math.round(marker.spotY);
    for(let y=0, k=0; y<H; y++) {
      const s=y<cut.line?cut.to:cut.from;
      const {plate,lut,step,c}=states[s];
      const rowNoise=random[(((y+tick)&255)<<8)+(tick&255)]/255-.5;
      const jitter=.29*Math.sin(y*.042+t*3)+rowNoise*.44;
      const v=AH/2+(y-H/2)*step+c.y*density;
      const row=Math.floor(v)*AW, fy=v-Math.floor(v);
      let u=AW/2-W*.5*step+c.x*density+jitter;
      const stripe=.72*Math.sin(y*2.51+t*.8)+rowNoise*.96;
      const noiseRow=((y+tick*5)&255)<<8;
      let prevRed=0;
      for(let x=0;x<W;x++,k++,u+=step) {
        const ix=Math.floor(u), fx=u-ix, a=row+ix;
        const h0=plate.heat[a],h1=plate.heat[a+AW];
        let h=mix(mix(h0,plate.heat[a+1],fx),mix(h1,plate.heat[a+AW+1],fx),fy);
        h+=heatWave[(plate.phase[a]-drift)&255]*plate.activity[a];
        if(x===spotX&&y===spotY) spot=h;
        const grain=random[noiseRow+((x+tick*7)&255)]/255-.5;
        h+=grain*5.5+stripe;
        const color=lut[clamp(Math.round(h),0,255)];
        const red=color&255;
        // Subpixel registration offset of the red channel along a scan row.
        pixels[k]=(color&0xffffff00)|(x ? (3*red+prevRed)>>2 : red);
        prevRed=red;
      }
    }
    sensor.putImageData(frame,0,0);
    return spot/255;
  }

  // Device lettering has a 5 × 7 cell, with square counters and stepped diagonals.
  const glyphs={
    "0":["01110","10001","10011","10101","11001","10001","01110"],
    "1":["00100","01100","00100","00100","00100","00100","01110"],
    "2":["01110","10001","00001","00010","00100","01000","11111"],
    "3":["11110","00001","00001","01110","00001","00001","11110"],
    "4":["00010","00110","01010","10010","11111","00010","00010"],
    "5":["11111","10000","10000","11110","00001","00001","11110"],
    "6":["00110","01000","10000","11110","10001","10001","01110"],
    "7":["11111","00001","00010","00100","01000","01000","01000"],
    "8":["01110","10001","10001","01110","10001","10001","01110"],
    "9":["01110","10001","10001","01111","00001","00010","01100"],
    C:["01111","10000","10000","10000","10000","10000","01111"],
    E:["11111","10000","10000","11110","10000","10000","11111"],
    H:["10001","10001","10001","11111","10001","10001","10001"],
    I:["11111","00100","00100","00100","00100","00100","11111"],
    O:["01110","10001","10001","10001","10001","10001","01110"],
    P:["11110","10001","10001","11110","10000","10000","10000"],
    R:["11110","10001","10001","11110","10100","10010","10001"],
    S:["01111","10000","10000","01110","00001","00001","11110"],
    T:["11111","00100","00100","00100","00100","00100","00100"],
    "/":["00001","00001","00010","00100","01000","10000","10000"],
    ".":["00","00","00","00","00","11","11"],
    ":":["00","11","11","00","11","11","00"],
    "°":["0110","1001","1001","0110","0000","0000","0000"],
    " ":["00","00","00","00","00","00","00"]
  };
  const paths={};
  for(const [letter,rows] of Object.entries(glyphs)) {
    const path=new Path2D();
    rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++) if(row[x]==="1") path.rect(x,y,1,1);
    });
    paths[letter]=path;
  }
  const ivory="#fffae5", ink="#19152e";
  function type(label,x,y,size,color=ivory,back=true) {
    screen.save();
    screen.translate(Math.round(x),Math.round(y));
    screen.scale(size,size);
    for(const ch of label) {
      if(back) {
        screen.fillStyle="rgba(19,12,47,.65)";
        screen.translate(.48,.58);
        screen.fill(paths[ch]);
        screen.translate(-.48,-.58);
      }
      screen.fillStyle=color;
      screen.fill(paths[ch]);
      screen.translate(glyphs[ch][0].length+1,0);
    }
    screen.restore();
  }
  function panelMask() {
    const tile=document.createElement("canvas");
    tile.width=6; tile.height=4;
    const ctx=tile.getContext("2d");
    ctx.fillStyle="rgba(14,7,53,.10)";
    ctx.fillRect(0,0,1,4); ctx.fillRect(3,0,1,4);
    ctx.fillStyle="rgba(224,140,180,.049)";
    ctx.fillRect(1,0,1,4);
    ctx.fillStyle="rgba(10,7,44,.105)";
    ctx.fillRect(0,3,6,1);
    return screen.createPattern(tile,"repeat");
  }
  const phosphor=panelMask();
  const scales=stops.map(curve=>{
    const gradient=screen.createLinearGradient(0,475,0,779);
    curve.forEach(([at,color])=>gradient.addColorStop(1-at,"#"+color));
    return gradient;
  });
  const vignette=screen.createRadialGradient(354,603,195,354,630,796);
  vignette.addColorStop(0,"rgba(9,5,32,0)");
  vignette.addColorStop(.68,"rgba(9,5,32,.018)");
  vignette.addColorStop(1,"rgba(9,5,32,.15)");

  function crosshair(x,y) {
    screen.save();
    screen.translate(Math.round(x*2),Math.round(y*2));
    const lines=new Path2D();
    for(let k=0;k<4;k++) {
      const dx=[1,0,-1,0][k],dy=[0,1,0,-1][k];
      lines.moveTo(dx*8,dy*8); lines.lineTo(dx*38,dy*38);
    }
    lines.moveTo(-6,-3);lines.lineTo(-3,-6);lines.lineTo(3,-6);lines.lineTo(6,-3);
    lines.moveTo(6,3);lines.lineTo(3,6);lines.lineTo(-3,6);lines.lineTo(-6,3);
    screen.lineWidth=5;screen.strokeStyle="rgba(20,12,49,.75)";screen.stroke(lines);
    screen.lineWidth=2;screen.strokeStyle=ivory;screen.stroke(lines);
    screen.restore();
  }

  function overlay(t,shot,c,level) {
    const x0=43;
    screen.fillStyle="rgba(255,249,223,.84)";
    screen.fillRect(x0,47,39,23);
    type("IR",x0+6,51,2,ink,false);
    type("CH.0"+(shot+1),94,51,2.5);
    screen.fillStyle=ivory;
    screen.fillRect(614,54,7,7);
    type("REC",631,50,2.5);

    crosshair(c.spotX,c.spotY);
    const sx=667;
    screen.fillStyle="rgba(14,10,39,.67)";
    screen.fillRect(sx-2,473,15,308);
    screen.fillStyle=scales[shot];
    screen.fillRect(sx,475,11,304);
    for(let n=0;n<=8;n++) {
      screen.fillStyle=n%2 ? "rgba(255,249,223,.52)" : ivory;
      screen.fillRect(sx-(n%2?5:8),475+n*38,n%2?3:6,1.5);
    }
    type("88",654,449,2.5);
    type("18",654,793,2.5);
    const py=779-304*clamp(level,0,1);
    screen.fillStyle=ivory;
    screen.beginPath();screen.moveTo(sx-4,py);screen.lineTo(sx-13,py-5);screen.lineTo(sx-13,py+5);screen.fill();

    type("SPOT / 01",x0,1162,2.1);
    const reading=(18+70*clamp(level,0,1)).toFixed(1);
    type(reading,x0,1191,5.7);
    const numberWidth=[...reading].reduce((w,ch)=>w+glyphs[ch][0].length+1,0)*5.7;
    type("°C",x0+numberWidth+4,1192,2.8);
    const tc="00:"+String(Math.floor(t)).padStart(2,"0")+"."+String(Math.floor(frac(t)*25)).padStart(2,"0");
    type(tc,560,1210,2.8);
    // Three short exposure spans give the counter a fixed horizontal datum.
    const spans=[3.66,4.79,4.55];
    let cursor=561,elapsed=0;
    for(const span of spans) {
      const width=109*span/duration;
      screen.fillStyle="rgba(255,250,229,.28)";
      screen.fillRect(cursor,1192,width,2);
      screen.fillStyle=ivory;
      screen.fillRect(cursor,1192,width*clamp((t-elapsed)/span,0,1),2);
      cursor+=width+3; elapsed+=span;
    }
  }

  function render(t) {
    const cut=schedule(t);
    const states=[];
    states[cut.from]=sampleState(cut.from,t);
    if(cut.to!==cut.from) states[cut.to]=sampleState(cut.to,t);
    const level=acquire(t,cut,states);
    const shot=cut.line>H*.5?cut.to:cut.from;
    screen.imageSmoothingEnabled=true;
    screen.drawImage(signal,0,0,canvas.width,canvas.height);
    screen.fillStyle=vignette;
    screen.fillRect(0,0,canvas.width,canvas.height);
    overlay(t,shot,states[shot].c,level);
    screen.fillStyle=phosphor;
    screen.fillRect(0,0,canvas.width,canvas.height);
  }

  // Prepare the three temperature maps before starting the acquisition clock.
  for(let id=0;id<optics.length;id++) plates[id]=bake(id);
  const epoch=performance.now();
  function scan(now) {
    render(((Math.max(0,now-epoch)/1000)%duration));
    requestAnimationFrame(scan);
  }
  render(0);
  requestAnimationFrame(scan);
})();
