// The same exposure is the source for every damaged copy.
(() => {
  'use strict';
  const W=Room.W,H=Room.H, duration=13.2;
  const view=document.getElementById('scene'), display=view.getContext('2d',{alpha:false});
  const {photo,item,material,surfaceMask,noise,wood}=Room.make();
  const src=photo.data, TAU=Math.PI*2;
  const clip=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const mod=(n,m)=>((n%m)+m)%m;
  const ramp=(a,b,t)=>{const x=clip((t-a)/(b-a));return x*x*(3-2*x);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  function plate(w=W,h=H){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function fromPixels(image){
    const c=plate();c.getContext('2d').putImageData(image,0,0);return c;
  }
  const memory=fromPixels(photo);
  const frame=plate(), ctx=frame.getContext('2d',{alpha:false});
  const clean=plate(), cleanCtx=clean.getContext('2d',{alpha:false});
  const protectedPhoto=new ImageData(W,H),wetPhoto=new ImageData(W,H), emberPhoto=new ImageData(W,H);
  let minX=W,minY=H,maxX=0,maxY=0;
  for(let i=0;i<W*H;i++){
    const p=i*4,x=i%W,y=Math.floor(i/W);
    if(item[i]===2 && material[i]===wood){
      minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);
    }
    protectedPhoto.data[p]=src[p]*.87+4;
    protectedPhoto.data[p+1]=src[p+1]*.85+8;
    protectedPhoto.data[p+2]=src[p+2]*.86+19;
    for(let ch=0;ch<3;ch++)wetPhoto.data[p+ch]=src[p+ch];
    // A TV and part of the nearer upholstery survive the macroblock replacement.
    const hold=item[i]===2?.96:item[i]===3?.67:item[i]===4?.38:0;
    protectedPhoto.data[p+3]=255*hold;
    wetPhoto.data[p+3]=surfaceMask[i]?255:0;
    const grey=src[p]*.28+src[p+1]*.55+src[p+2]*.17;
    emberPhoto.data[p]=10+src[p]*.122+grey*.025;
    emberPhoto.data[p+1]=12+src[p+1]*.128+grey*.036;
    emberPhoto.data[p+2]=21+src[p+2]*.153+grey*.046;
    emberPhoto.data[p+3]=255;
  }
  const keep=fromPixels(protectedPhoto), wet=fromPixels(wetPhoto), ember=fromPixels(emberPhoto);
  const redBox={x:minX-8,y:minY-7,w:maxX-minX+17,h:maxY-minY+14};

  // Pre-expose the lettering. Slice damage applies to the type as it does to the set.
  const writing=plate(238,38),ink=writing.getContext('2d');
  ink.font='23px Arial, Helvetica, sans-serif';
  ink.textBaseline='top';
  ink.fillStyle='rgba(115,12,21,.70)';ink.fillText('did we leave it on?',1.3,4.7);
  ink.fillStyle='#ff3528';ink.fillText('did we leave it on?',0,4);

  const widths=[48,73,41,77,61,54,78];
  const starts=widths.map((width,j)=>widths.slice(0,j).reduce((s,w)=>s+w,0));
  const columns=[
    [41,60,92],[45,50,78],[66,65,112],[38,51,83],
    [42,43,83],[59,65,104],[35,54,88]
  ];
  function codecPlate(variant){
    const image=new ImageData(W,H), data=image.data;
    for(let j=0;j<widths.length;j++){
      const start=starts[j],width=widths[j],tint=columns[j];
      const center=.22+.53*noise(j*7,3), spot=.10+.64*noise(j,19);
      for(let y=0;y<H;y++)for(let k=0;k<width;k++){
        const x=k+start,u=k/width,v=y/H,p=(y*W+x)*4;
        const mbX=Math.floor(k/6), mbY=Math.floor(y/8);
        const coarse=noise(mbX*12.1+j*21,mbY*11.7+39*variant);
        const field=noise(u*1.15+j*13+variant*.13,v*4.7+.4*variant);
        const fracture=coarse>(.86+.075*Math.sin(v*13+j));
        const sx=mod(Math.floor(38+j*53+u*(j%2?19:61)+(fracture?coarse*94:0)),W);
        const sy=mod(Math.floor(y*(.48+j*.081)+j*123+variant*23),H);
        const q=(sy*W+sx)*4;
        const luma=(src[q]*.24+src[q+1]*.56+src[q+2]*.20)/255;
        const cone=Math.exp(-((u-center+(v-spot)*.5)**2*3.3+(v-spot)**2*17));
        const bloom=cone*ramp(.33,.81,field);
        const smudge=field*12+(luma-.3)*(fracture?61:25);
        const mosaic=fracture?(coarse-.80)*117:0;
        const fleck=fracture && noise(x*.47+9,y*.43)>.75?29:0;
        data[p]=tint[0]+bloom*40+smudge+mosaic*.61+fleck*1.15;
        data[p+1]=tint[1]+bloom*23+smudge+mosaic*.40+fleck*.55;
        data[p+2]=tint[2]+bloom*69+smudge*1.1+mosaic+fleck*1.51;
        data[p+3]=255;
      }
    }
    return fromPixels(image);
  }
  const codec=[codecPlate(0),codecPlate(1)];

  // Luma and chroma from compressed rows of the original drive these four colour tables.
  // Long runs of repeated columns alternate with stretches of single-pixel line noise.
  const spectra=[
    [[14,14,40],[62,34,132],[238,40,143],[255,163,87],[238,244,143],[91,219,123],[25,98,111],[194,215,188]],
    [[22,18,50],[119,42,137],[244,102,164],[247,211,142],[215,247,65],[63,187,79],[37,102,169],[232,226,194]],
    [[11,19,29],[112,29,44],[241,52,40],[251,161,135],[206,224,210],[98,208,212],[25,138,147],[25,42,50]],
    [[23,24,46],[54,95,142],[107,212,211],[218,234,194],[215,149,192],[167,75,172],[148,72,100],[50,42,59]]
  ];
  const blockHeights=[46,67,38,53,81,35,44,74];
  const blockKind=[0,1,2,0,2,3,1,2];
  function tornPlate(variant){
    const image=new ImageData(W,H),data=image.data;
    let top=0,strip=0;
    while(top<H){
      const j=strip%blockHeights.length,h=blockHeights[j],kind=blockKind[j],pal=spectra[kind];
      const baseY=[307,346,144,407,499,619,327,190][j]+variant*3;
      for(let row=0;row<h && row+top<H;row++){
        const y=top+row, tick=noise(row*17.93,j*6+variant), packet=noise(Math.floor(row/5)*4.8,j*7.3);
        const sy=mod(Math.floor(baseY+row*(kind===2?1.21:.69)+tick*8.8),H);
        const slip=Math.floor((tick-.42)*(tick>.72?174:31))+Math.floor(row/4)*2;
        for(let x=0;x<W;x++){
          const p=(y*W+x)*4;
          const comb=kind<2 && x<(204+packet*84);
          const sx=comb?mod(Math.floor(86+mod(x+slip,19+packet*11)*3.1+x*.23),W):
            mod(Math.floor(x*(.78+packet*.67)+slip+32*Math.floor(x/121)),W);
          const q=(sy*W+sx)*4, q2=(sy*W+mod(sx+6+Math.floor(tick*19),W))*4;
          const lum=src[q]*.24+src[q+1]*.57+src[q+2]*.19;
          let phase=lum*(kind===2?.016:.032)+(src[q2]-src[q+2])*.013+
                    packet*2.8+tick*(kind===2?2.2:4.9)+row*(comb?.099:.037);
          if(kind===2)phase+=x<63?1.35:x<129?-1.4:0;
          const f=mod(phase,8),a=Math.floor(f),col=pal[a],next=pal[(a+1)%8];
          const density=.77+.23*noise(Math.floor(x/(tick>.7?13:49)),row*9.1)+.08*Math.sin(row*3.1);
          const l=clip((f-a)*1.29);
          for(let ch=0;ch<3;ch++)data[p+ch]=density*lerp(col[ch],next[ch],l)+src[q+ch]*.07;
          // A missing packet holds a whole region of the burnt-in room in shadow.
          const margin=21+17*noise(Math.floor(y/6)*2.8,variant);
          const inside=y>320+Math.floor(x/95)*3 && y<471+Math.floor(x/83)*2 && x>margin;
          data[p+3]=inside?(tick>.973?85:0):255;
        }
      }
      top+=h;strip++;
    }
    return fromPixels(image);
  }
  const rips=[tornPlate(0),tornPlate(1)];
  const grainTile=plate(128,128),grainContext=grainTile.getContext('2d');
  const grains=grainContext.createImageData(128,128);
  for(let i=0;i<128*128;i++){
    const n=noise((i%128)*11.31,Math.floor(i/128)*7.715),p=i*4;
    grains.data[p]=grains.data[p+1]=grains.data[p+2]=n>.5?246:7;
    grains.data[p+3]=3+Math.abs(n-.5)*13;
  }
  grainContext.putImageData(grains,0,0);
  const grainPattern=display.createPattern(grainTile,'repeat');
  function annotation(g,t,strength,stress){
    if(strength<=0)return;
    g.save();g.globalAlpha=strength;
    const dx=.83*Math.sin(t*1.2)+stress*1.9*Math.sin(t*4.2);
    const x=Math.round(redBox.x+dx),y=Math.round(redBox.y+.77*Math.sin(t*1.31));
    g.strokeStyle='rgba(118,0,0,.44)';g.lineWidth=5;g.strokeRect(x+.7,y+.8,redBox.w,redBox.h);
    g.strokeStyle='#ff2519';g.lineWidth=3;g.strokeRect(x,y,redBox.w,redBox.h);
    g.restore();
  }
  function exposedRoom(t){
    const g=cleanCtx;g.drawImage(memory,0,0);
    // Water ripples and rolling glass highlights stay inside the photographed surfaces.
    g.save();g.globalAlpha=.72;
    for(let y=288;y<H;y+=3){
      const d=(y/H)**2;
      const dx=(.55+1.8*d)*Math.sin(y*.118+t*2.17)+.82*Math.sin(y*.037-t*1.18);
      g.drawImage(wet,0,y,W,3,dx,y+.34*Math.sin(y*.061+t*1.7),W,3);
    }
    g.restore();
    annotation(g,t,1,0);
    const tx=86,ty=206;
    g.drawImage(writing,tx,ty);
    const lane=8+Math.floor(9*(.5+.5*Math.sin(t*1.18)));
    g.drawImage(memory,tx,ty+lane,writing.width,2,tx,ty+lane,writing.width,2);
    g.drawImage(writing,0,lane,writing.width,2,tx+2.2*Math.sin(t*3.6+.6),ty+lane,writing.width,2);
  }
  function compress(t,amount){
    const g=ctx;
    for(let j=0;j<widths.length;j++){
      const x=starts[j],width=widths[j],lag=[.06,.20,.00,.11,.25,.04,.16][j];
      const a=ramp(lag,.98,amount);
      if(!a)continue;
      const slide=Math.round(16*Math.sin(t*.77+j*2.35)+5*Math.sin(t*2.11+j));
      const y0=mod(slide,H),img=codec[j%2];
      const travel=Math.round(a*(31+j*5)*Math.sin(t*.67+j*1.3));
      g.globalAlpha=Math.min(1,2.4*a);
      g.drawImage(clean,x,0,width,H,x,travel,width,H);
      const takeover=Math.min(width,3*Math.ceil(width*ramp(0,.83,a)/3));
      g.save();
      g.beginPath();
      g.rect(j%2?x+width-takeover:x,0,takeover,H);
      g.clip();
      g.globalAlpha=ramp(0,.70,a)*.966;
      g.drawImage(img,x,y0,width,H-y0,x,0,width,H-y0);
      if(y0)g.drawImage(img,x,0,width,y0,x,H-y0,width,y0);
      g.restore();
      // Old slices slip several lines against the uninterrupted image.
      g.globalAlpha=a*(.14+.035*Math.sin(t+j));
      const sh=44+14*j,sy=mod(Math.floor(46+80*j+t*(6+j)),H-sh);
      g.drawImage(clean,x,sy,width,sh,x,sy+slide,width,sh);
      g.globalAlpha=1;
    }
    g.globalAlpha=amount;
    g.drawImage(keep,Math.sin(t*.9)*1.7,0);
    g.globalAlpha=1;
    annotation(g,t,amount*.87,amount);
    g.globalAlpha=amount*.52;
    g.drawImage(writing,0,7,158,14,88+Math.round(4*Math.sin(t*1.74)),212,158,14);
    g.globalAlpha=1;
  }
  function tear(t,amount){
    const g=ctx;
    g.globalAlpha=amount;g.drawImage(ember,0,0);
    annotation(g,t,amount*.17,1);
    const tick=Math.floor(t*9);
    let y=0,index=0;
    while(y<H){
      const h=Math.min(H-y,4+Math.floor(noise(index*5.74,7)*22));
      const track=noise(index*7.18,19);
      const displaced=track>.57;
      const drift=Math.sin(t*(.44+track)+index*2.7)*(displaced?27:6);
      const jump=displaced && noise(index*8.25,tick*1.72)>.83?17:0;
      const offset=mod(Math.round(drift+jump),W);
      const img=rips[track>.72?1:0];
      const gate=clip(amount*1.55-.48*track);
      if(gate>0){
        g.globalAlpha=gate;
        // Hold the dark interval horizontally continuous across its packet boundaries.
        const shift=(y>323 && y<478)?Math.min(offset,W-offset,6):offset;
        g.drawImage(img,shift,y,W-shift,h,0,y,W-shift,h);
        if(shift)g.drawImage(img,0,y,shift,h,W-shift,y,shift,h);
      }
      y+=h;index++;
    }
    g.globalAlpha=1;
  }
  function draw(t){
    const columnMix=ramp(3.55,5.91,t)*(1-ramp(12.03,13.18,t));
    const tearMix=ramp(8.05,10.29,t)*(1-ramp(12.16,13.12,t));
    exposedRoom(t);ctx.drawImage(clean,0,0);
    if(columnMix>.001)compress(t,columnMix);
    if(tearMix>.001)tear(t,tearMix);
    const phase=t/duration*TAU;
    const zoom=1.019+.018*(1-Math.cos(phase))+.016*columnMix;
    const tx=2.8*Math.sin(phase)+1.1*Math.sin(phase*2),ty=2.7*Math.sin(phase-.3);
    display.setTransform(zoom,0,0,zoom,W*(1-zoom)/2+tx,H*(1-zoom)/2+ty);
    display.drawImage(frame,0,0);
    display.setTransform(1,0,0,1,0,0);
    display.save();
    display.translate(-mod(Math.floor(t*12)*19,128),-mod(Math.floor(t*12)*33,128));
    display.fillStyle=grainPattern;display.fillRect(0,0,W+128,H+128);
    display.restore();
  }
  const start=performance.now();
  let last=-1;
  function animate(now){
    const elapsed=Math.max(0,(now-start)/1000), exposure=Math.floor(elapsed*24);
    if(exposure!==last){draw(mod(elapsed,duration));last=exposure;}
    requestAnimationFrame(animate);
  }
  draw(0);
  requestAnimationFrame(animate);
})();
