/* Layers of dry pigment, atmospheric scattering, land and cloud cover. */
const Paint = (() => {
  const W = 540, H = 960;
  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const f = clamp((x - a) / (b - a));
    return f * f * (3 - 2 * f);
  }
  const rng = random(6357);
  const field = Float32Array.from({length: 65536}, () => rng());
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let u = x - ix, v = y - iy;
    u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
    const a = (ix & 255) | ((iy & 255) << 8);
    const b = ((ix + 1) & 255) | ((iy & 255) << 8);
    return mix(mix(field[a], field[b], u),
      mix(field[(a + 256) & 65535], field[(b + 256) & 65535], u), v);
  }
  function fb(x, y) {
    return noise(x, y) * .47 + noise(1.83*x+.82*y, 1.83*y-.82*x) * .264 +
      noise(3.1*x-2.8*y+17, 3.1*y+2.8*x) * .143 +
      noise(8.5*x+.9*y, 8.5*y-.9*x) * .079 + noise(x*18, y*18) * .044;
  }
  // Disc centres are deliberately outside the print. The tangent changes in each view.
  const worlds = [
    {cx:-1034, cy:963, r:1280, shift:12, sea:[19,63,102], land:[94,98,82], cloud:[219,231,230]},
    {cx:-120, cy:1945, r:1680, shift:75, sea:[64,91,111], land:[150,145,113], cloud:[229,222,200]},
    {cx:253, cy:1920, r:1260, shift:109, sea:[36,55,102], land:[94,104,137], cloud:[205,208,224]}
  ];
  function background(view) {
    const s = 1.4, c = canvas(Math.round(W*s), Math.round(H*s));
    const ctx = c.getContext('2d');
    const im = ctx.createImageData(c.width, c.height), out = im.data;
    const w = worlds[view], wide = view === 2, rand = random(841 + view);
    let i = 0;
    for (let py = 0; py < c.height; py++) {
      const y = py/s, ny = (w.cy-y)/w.r;
      for (let px = 0; px < c.width; px++, i+=4) {
        const x = px/s, nx = (x-w.cx)/w.r;
        const d2 = nx*nx + ny*ny, limb = (Math.sqrt(d2)-1)*w.r;
        const grain = (rand()+rand()-1)*10;
        let r, g, b;
        if (limb > 0) {
          const v = fb(x*.009 + view*24, y*.007);
          if (wide) {
            const lane = (y - (441 - .41*(x-245) + 24*Math.sin(x/128)))/108;
            const mist = Math.exp(-lane*lane*1.2) * (.26+v*1.03);
            const distance = ((x-271)/102)**2 + ((y-420)/84)**2;
            const hot = Math.exp(-distance*.55) * (.66+v*.59);
            r = 13+13*v+mist*6+hot*246;
            g = 13+9*v+mist*83+hot*172;
            b = 25+16*v+mist*150+hot*104;
          } else {
            const lane = (y - (view === 0 ? 230+.59*x : 80-.22*x))/155;
            const haze = Math.exp(-lane*lane)*Math.max(0,v-.30)*1.7;
            r = 8+v*12+haze*3; g = 12+v*13+haze*13; b = 20+v*19+haze*42;
          }
          const halo = Math.exp(-limb/(wide ? 10 : 6));
          const blue = Math.exp(-limb/(wide ? 24 : 13));
          r += halo*43; g += halo*128 + blue*13; b += halo*137 + blue*31;
        } else {
          const nz = Math.sqrt(Math.max(0,1-d2));
          // Spherical coordinates compress the cloud fields into filaments at the limb.
          const u = Math.atan2(nx,nz)*8.3 + w.shift, v = Math.asin(clamp(ny,-1,1))*9.4;
          const bentX = u + 1.7*noise(u*.7+1,v*.86), bentY = v + 2.5*noise(u*.55,v*.72+8);
          const shore = fb(bentX*1.53, bentY*1.53);
          const land = smooth(.504,.527,shore), shelf = smooth(.46,.504,shore)*(1-land);
          const relief = (fb(5.6*bentX,5.6*bentY)-.5)*43;
          const L = .58 + .37*clamp(nx*.21+ny*.73+nz*.45) + .07*shore;
          r = (mix(w.sea[0],w.land[0]+relief,land)+8*shelf)*L;
          g = (mix(w.sea[1],w.land[1]+relief,land)+21*shelf)*L;
          b = (mix(w.sea[2],w.land[2]+relief,land)+18*shelf)*L;
          const turn = 5.9*noise(u*.70+31,v*.55) + .75*Math.sin(bentX*1.5);
          const ax = u*2.0 + 1.45*Math.cos(turn), ay = v*3.1 + 2.7*Math.sin(turn);
          const cumulus = fb(ax,ay), filament = fb(ax*2.15+.8*cumulus,ay*2.65+turn*2);
          const cvr = smooth(.403,.65,cumulus+(filament-.51)*.40);
          const cirrus = .31 * smooth(.49,.69,fb(u*3.2+turn*2,v*10.3+10*Math.sin(u*.8)));
          const shade = .77 + .24*smooth(.42,.68,filament+.25*(cumulus-.42));
          const cloud = clamp(cvr*.94 + cirrus);
          r = mix(r,w.cloud[0]*shade,cloud);
          g = mix(g,w.cloud[1]*shade,cloud);
          b = mix(b,w.cloud[2]*shade,cloud);
          const air = Math.exp(limb/(wide ? 31 : 17));
          const edge = Math.exp(limb/2.8);
          r = mix(r, wide?238:152,air*.86)+edge*32;
          g = mix(g, wide?232:211,air*.86)+edge*27;
          b = mix(b, wide?223:238,air*.86)+edge*17;
        }
        const edgeDim = 1-.11*((x/W-.5)**2+(y/H-.5)**2)*1.8;
        out[i] = r*edgeDim+grain; out[i+1] = g*edgeDim+grain; out[i+2] = b*edgeDim+grain; out[i+3] = 255;
      }
    }
    ctx.putImageData(im,0,0);
    ctx.scale(s,s);
    const specks = wide ? 7150 : 2780;
    for (let j=0;j<specks;j++) {
      const x=rand()*W, y=rand()*H;
      if (Math.hypot(x-w.cx,y-w.cy) < w.r+2) continue;
      const bright=rand()**4, rad=.14+bright*(wide ? .78 : .69);
      ctx.fillStyle = rand()<.24 ? 'rgb(243,207,174)' : 'rgb(207,224,236)';
      ctx.globalAlpha = .13+bright*.78;
      ctx.beginPath(); ctx.arc(x,y,rad,0,2*Math.PI); ctx.fill();
      if (bright>.996) {
        const halo = ctx.createRadialGradient(x,y,0,x,y,4.6);
        halo.addColorStop(0,'rgba(200,234,255,.8)');
        halo.addColorStop(.22,'rgba(133,200,248,.26)');
        halo.addColorStop(1,'rgba(93,175,239,0)');
        ctx.fillStyle=halo; ctx.fillRect(x-5,y-5,10,10);
      }
    }
    ctx.globalAlpha=1;
    return c;
  }

  function eclipsed(radius, minor=false) {
    const d = Math.ceil(radius*2+24), s = 2, c = canvas(d*s,d*s), ctx = c.getContext('2d');
    const img=ctx.createImageData(c.width,c.height), data=img.data;
    const rand=random(minor?997:1099);
    for(let y=0, i=0;y<c.height;y++) {
      for(let x=0;x<c.width;x++,i+=4) {
        const u=(x/s-d/2)/radius, v=(y/s-d/2)/radius;
        const h=Math.hypot(u,v), edge=(1-h)*radius;
        if (edge < -8) continue;
        const facing=clamp((v*.974-u*.225)/(h||1));
        const nz=Math.sqrt(Math.max(0,1-h*h));
        const flame=Math.exp(-Math.max(edge,0)/(minor?1.7:4.1))*facing**2.8;
        const core=Math.exp(-Math.max(edge,0)/.93)*facing**1.7;
        const pat=fb(u*3.4+37,v*7.8+nz*2)*6+(rand()-.5)*4;
        data[i]=13+pat+flame*204+core*72;
        data[i+1]=14+pat*.55+flame*(minor?106:62)+core*107;
        data[i+2]=24+pat*.82+flame*14+core*58;
        data[i+3]=edge>=0 ? 255 : 255*Math.exp(edge/(minor?.9:1.9))*facing**2.7;
      }
    }
    ctx.putImageData(img,0,0);
    return c;
  }
  function paper() {
    const c = canvas(256,256), ctx=c.getContext('2d'), im=ctx.createImageData(256,256);
    const rand=random(552);
    for(let i=0;i<im.data.length;i+=4) {
      const white=rand()>.51;
      im.data[i]=white?255:4; im.data[i+1]=white?246:12; im.data[i+2]=white?226:24;
      im.data[i+3]=Math.floor(rand()**1.4*32);
    }
    ctx.putImageData(im,0,0); return c;
  }
  return {W,H,canvas,random,clamp,mix,smooth,background,eclipsed,paper};
})();
