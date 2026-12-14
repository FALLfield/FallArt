(() => {
  'use strict';
  const {W,H,S,TAU,ramp,sat,grain,sheet,stamp,glow,oval,stroke} = Studio;
  const screen=document.querySelector('canvas').getContext('2d',{alpha:false});
  screen.setTransform(S,0,0,S,0,0);
  screen.lineJoin='round'; screen.lineCap='round';
  const cycle=12;
  const wood=Atlas.birch(), plate=Atlas.chart(), skyFox=Atlas.running();
  const smallFox=Atlas.springing(), anchors=Atlas.stars(), fox=Portrait.paint();

  // Retain the order in which dry spots in the plate pick up ink. Only the
  // alpha channel of a small mask changes during a transition.
  function develop(layer,arrival) {
    const [x,y,w,h]=layer.box, scale=1/3;
    const mask=sheet(0,0,w,h,scale);
    const mw=mask.canvas.width, mh=mask.canvas.height, n=mw*mh;
    const img=mask.createImageData(mw,mh), data=img.data;
    const order=new Float32Array(n);
    for(let v=0;v<mh;v++) for(let u=0;u<mw;u++) {
      const X=x+u/scale,Y=y+v/scale;
      const tide=.092*grain(X/79,Y/92)+.063*grain(X/19,Y/32)
          +.042*grain(X/7,Y/7)+.029*grain(X/3,Y/24);
      order[v*mw+u]=.14+.72*sat(arrival(X,Y)+tide);
    }
    const wash=sheet(x,y,w,h);
    return (progress,opacity)=>{
      if(progress<=0||opacity<=0) return;
      if(progress>=1) { stamp(screen,layer,opacity); return; }
      const base=ramp(0,.84,progress)*.43;
      for(let i=0;i<n;i++) {
        const k=sat(.5+(progress-order[i])/.28);
        data[4*i+3]=255*(base+(1-base)*k*k*(3-2*k));
      }
      mask.putImageData(img,0,0);
      wash.clearRect(x,y,w,h);
      stamp(wash,layer);
      wash.globalCompositeOperation='destination-in';
      wash.drawImage(mask.canvas,x,y,w,h);
      wash.globalCompositeOperation='source-over';
      stamp(screen,wash,opacity);
    };
  }
  const printLeap=develop(skyFox,(x,y)=>(x-46)/881+.07*Math.cos(y/65));
  const printSpring=develop(smallFox,(x,y)=>(y-364)/467+(242-x)/1800);
  const printCoat=develop(fox,(x,y)=>Math.hypot((x-338)/790,(y-829)/914)-.033);

  // Restrict the last thin glaze of light to the animal, even at the hair tips.
  const glaze=sheet(0,350,900,1250);
  glow(glaze,372,714,171,61,'#ffda88',.27,-.66);
  glow(glaze,613,545,189,49,'#ffe6bc',.32,-.91);
  glow(glaze,241,867,151,57,'#ffcb83',.23,-.3);
  glow(glaze,363,1227,116,223,'#fff1cc',.31,.39);
  glow(glaze,530,995,178,52,'#ffcd89',.16,.12);
  glow(glaze,812,1222,242,92,'#d98042',.21,.81);
  glaze.globalCompositeOperation='destination-in';
  stamp(glaze,fox);
  glaze.globalCompositeOperation='source-over';

  function draw(t) {
    const rise=ramp(0,3.45,t);
    const dusk=ramp(12,11.02,t);
    const settle=ramp(6.5,9.15,t);
    const breath=.5+.5*Math.cos(TAU*(t-10.42)/3.48);
    stamp(screen,wood);
    stamp(screen,plate,.64+.36*rise*dusk);
    const returnInk=ramp(12,11.47,t);
    printLeap((t-.92)/3.93*returnInk,(.83-.32*settle)*ramp(.92,2.88,t)*dusk);
    printSpring((t-2.93)/3.78*returnInk,(.73-.28*settle)*ramp(2.93,4.9,t)*dusk);
    stamp(screen,anchors,.21+(.74-.19*settle)*ramp(.24,3.31,t)*dusk);
    Atlas.drawLinks(screen,t,dusk*(1-.23*settle));
    const light=ramp(4.86,7.51,t)*.81+ramp(6.49,8.74,t)*.19;
    printCoat(Math.min((t-4.86)/3.88,(12-t)/.8),light*dusk);
    const gleam=light*ramp(7.74,9.21,t)*dusk*dusk;
    if(gleam>0) {
      screen.save(); screen.globalCompositeOperation='screen';
      stamp(screen,glaze,(.095+.315*breath)*gleam);
      glow(screen,337,817,10,6,'#c4e6fa',gleam*(.08+.24*breath));
      oval(screen,336.6,816.2,1.95,1.5,'#fffff4',gleam*(.37+.5*breath));
      stroke(screen,74,844,10,-6,-2,1.81,'#fff9d9',gleam*(.15+.69*breath));
      screen.restore();
    }
  }

  // The supplied controls still own both clocks and stopping. Paint the requested
  // still once up front, skipping redundant composites during their virtual ticks.
  const epoch=performance.now();
  const requested=parseFloat(new URLSearchParams(location.search).get('t'));
  const reduce=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target=epoch===0 && Number.isFinite(requested) && requested>=0 ? requested :
    (epoch===0 && reduce ? Number(document.documentElement.dataset.reducedMotionT) : null);
  draw((target ?? 0)%cycle);
  function frame(now) {
    const elapsed=Math.max(0,now-epoch);
    if(target===null || elapsed>=target*1000) draw((elapsed/1000)%cycle);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
