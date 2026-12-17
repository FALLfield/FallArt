(() => {
  'use strict';
  const ctx = document.querySelector('canvas').getContext('2d', {alpha:false});
  const ink = '#2032c2', paper = '#fff9e9', lemon = '#ffed43';
  const river = makeRiver();
  const mix = (a,b,u) => a+(b-a)*u;
  function ramp(t,a,b) {
    const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return u*u*(3-2*u);
  }

  // A single rising bend. Both banks in the B and the moving ribbon
  // use these same cubic control points in their own coordinate systems.
  function bend(x,y,w,h) {
    return [x,y, x+w*.89,y, x+w*.11,y-h, x+w,y-h];
  }
  const top=bend(4,34,46,17), bottom=bend(4,50,46,17);
  const glyphs = [
    new Path2D(`M0 0H47C68 0 80 9 80 25C80 36 74 43 65 46
      C78 49 85 57 85 71C85 89 71 100 49 100H0V50H4C${bottom.slice(2)}
      C62 33 62 17 50 17C${[...top.slice(4,6),...top.slice(2,4),4,34]}H0Z
      M22 59V82H48C66 82 66 59 48 59Z`),
    new Path2D('M38 24C61 24 76 40 76 63S61 102 38 102S0 86 0 63S15 24 38 24Z M38 41C27 41 21 49 21 63S27 85 38 85S55 77 55 63S49 41 38 41Z'),
    new Path2D('M53 26H74V94C74 116 60 127 36 127C17 127 4 118 2 103H23C25 109 30 111 37 111C48 111 53 106 53 95V86C48 93 41 97 31 97C12 97 0 82 0 61S12 24 31 24C41 24 49 29 53 36Z M37 41C27 41 21 49 21 61S27 81 37 81S54 73 54 61S47 41 37 41Z'),
    new Path2D('M73 69H21C22 80 28 86 39 86C46 86 51 83 53 78H73C69 94 56 102 38 102C15 102 0 86 0 63C0 41 15 24 37 24C61 24 74 41 73 69Z M21 55H52C51 45 46 40 37 40C28 40 23 45 21 55Z'),
    new Path2D('M0 26H20V37C25 29 33 24 44 24C60 24 69 35 69 52V100H48V58C48 47 45 42 36 42C27 42 21 49 21 60V100H0Z')
  ];
  const offsets=[0,88,167,244,322], widths=[85,76,74,73,69];
  const scale = 972/391;
  function mark(x,y,s,amount,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s,s);
    ctx.fillStyle=color;
    ctx.fill(glyphs[0],'evenodd');
    if (amount>0) {
      ctx.beginPath();
      ctx.rect(85,0,307*amount,129);
      ctx.clip();
      for(let i=1;i<5;i++) {
        ctx.translate(offsets[i]-offsets[i-1],0);
        ctx.fill(glyphs[i],'evenodd');
      }
    }
    ctx.restore();
  }

  // Tabulate distance rather than distributing letters by cubic parameter.
  // The two ends are straight so the band can bleed beyond the trim.
  function route(points) {
    const [x,y,a,b,c,d,endX,endY]=points;
    const samples=[];
    let length=0;
    function add(px,py) {
      const prev=samples.at(-1);
      if(prev) length+=Math.hypot(px-prev.x,py-prev.y);
      samples.push({x:px,y:py,s:length});
    }
    add(-200,y);
    for(let i=0;i<=320;i++) {
      const t=i/320, q=1-t;
      add(q**3*x+3*q*q*t*a+3*q*t*t*c+t**3*endX,
          q**3*y+3*q*q*t*b+3*q*t*t*d+t**3*endY);
    }
    add(1280,endY);
    function at(s) {
      let lo=0, hi=samples.length-1;
      while (hi-lo>1) {
        const m=(lo+hi)>>1;
        if (samples[m].s<s) lo=m;
        else hi=m;
      }
      const u=samples[lo], v=samples[hi], t=(s-u.s)/(v.s-u.s);
      return {x:mix(u.x,v.x,t),y:mix(u.y,v.y,t),angle:Math.atan2(v.y-u.y,v.x-u.x)};
    }
    return {length,at};
  }

  function ribbon(t) {
    const open=ramp(t,2.15,4.45);
    const leave=ramp(t,7.45,8.85);
    const points=bend(mix(100,82,open),mix(872,1510,open),mix(526,916,open),mix(194,839,open));
    const curve=route(points);
    const start=curve.length*leave;
    const end=curve.length-(1280-points[6])*(1-open);
    const band=mix(174,85,open);
    const p=curve.at(start);
    ctx.beginPath();
    ctx.moveTo(p.x,p.y);
    for(let i=start+3;i<end;i+=3) {
      const v=curve.at(i);
      ctx.lineTo(v.x,v.y);
    }
    const last=curve.at(end);
    ctx.lineTo(last.x,last.y);
    ctx.strokeStyle=lemon;
    ctx.lineJoin=ctx.lineCap='round';
    ctx.lineWidth=band;
    ctx.stroke();
    const reveal=ramp(t,3.5,4.45);
    if (!reveal) return;
    ctx.fillStyle='#171b49';
    const s=.49, step=457*s;
    for(let base=(t*109+27)%step-step;base<curve.length;base+=step) {
      for(let i=0;i<5;i++) {
        const half=widths[i]/2;
        const dist=base+(offsets[i]+i*3+half)*s;
        if(dist<start+half*s || dist>end-half*s) continue;
        const pos=curve.at(dist);
        ctx.save();
        ctx.translate(pos.x,pos.y);
        ctx.rotate(pos.angle);
        ctx.scale(s,s*reveal);
        ctx.translate(-half,-61);
        ctx.fill(glyphs[i],'evenodd');
        ctx.restore();
      }
    }
  }


  function render(t) {
    ctx.fillStyle=paper;
    ctx.fillRect(0,0,1080,1920);
    const title=ramp(t,2.28,4.12), bleed=ramp(t,7.85,9.28);
    const close=ramp(t,10.35,11.12);
    const scene=ramp(t,2.95,4.34);
    if(scene>0 && close<1) {
      const margin=54*(1-bleed);
      const y=mix(1866,432,scene)*(1-bleed);
      ctx.save();
      ctx.beginPath();
      ctx.rect(margin,y,1080-2*margin,(1920-margin-y)*(1-close));
      ctx.clip();
      ctx.translate(540,1050);
      const zoom=1+.048*ramp(t,3,10.8);
      ctx.scale(zoom,zoom);
      ctx.translate(-540,-1050);
      river(ctx,t);
      ctx.restore();
    }
    if(!bleed) {
      ctx.save();
      ctx.globalAlpha=ramp(t,-.32,.68);
      mark(54,mix(389,54,title),mix(972/85,scale,title),ramp(t,3.24,4.22),ink);
      ctx.restore();
    } else if(bleed<1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,1080,432*(1-bleed));
      ctx.clip();
      mark(54,54-432*bleed,scale,1,ink);
      ctx.restore();
    }
    if(t>8.5 && t<10.53) {
      ctx.save();
      ctx.globalAlpha=ramp(t,8.5,9.3)*(1-ramp(t,10.35,10.53));
      mark(54,1550+70*(1-bleed),scale,1,paper);
      ctx.restore();
    }
    if(t<2.15) {
      ctx.save();
      ctx.translate(54,389);
      ctx.scale(972/85,972/85);
      ctx.clip(new Path2D(`M-200 34H4C${top.slice(2)}C62 17 62 33 50 33C${[...bottom.slice(4,6),...bottom.slice(2,4),4,50]}H-200Z`));
      ctx.resetTransform();
      const path=new Path2D();
      const [x,y,...control]=bend(100,872,526,194);
      path.moveTo(-100,y);
      path.lineTo(x,y);
      path.bezierCurveTo(...control);
      ctx.strokeStyle=lemon;
      ctx.lineWidth=20+191*ramp(t,-.44,.68);
      ctx.lineCap='round';
      ctx.setLineDash([1+850*ramp(t,-.88,.47),1100]);
      ctx.globalAlpha=1-ramp(t,.85,1.58);
      ctx.stroke(path);
      ctx.restore();
    } else if(t<8.85) {
      ctx.globalAlpha=ramp(t,2.15,2.6);
      ribbon(t);
      ctx.globalAlpha=1;
    }
  }
  const start=performance.now();
  function frame(now) {
    // The stroke begins before the loop boundary and finishes after it.
    const t=Math.max(0,now-start)%12000/1000;
    render(t>=11.12?t-12:t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
