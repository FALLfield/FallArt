'use strict';

(() => {
  const canvas = document.getElementById('picture');
  const ctx = canvas.getContext('2d', {alpha:false});
  const chapterButtons = [...document.querySelectorAll('[data-chapter]')];
  const soundButton = document.querySelector('.sound');
  const {piece, place, backing} = Foil;
  const fps = 15, duration = 12, framesPerShot = 60;
  const tau = Math.PI*2;
  const blueShade = 'rgba(37,58,58,.21)';
  const pearl = 'rgba(255,247,221,.15)';

  function makeMoth() {
    const upper = `M 1 2 C 8 -39 32 -67 58 -98 C 103 -153 167 -169 220 -231
      Q 228 -240 231 -242 C 237 -192 225 -122 207 -84 Q 197 -63 196 -49
      Q 182 -47 171 -29 Q 158 -31 145 -15 Q 129 -18 112 0 Q 83 -4 56 20
      C 30 22 13 11 1 2 Z
      M 65 -67 C 75 -93 104 -111 132 -106 C 125 -79 98 -55 65 -67 Z
      M 151 -127 Q 170 -153 205 -181 Q 185 -153 151 -127 Z
      M 165 -94 Q 177 -110 199 -124 Q 188 -107 165 -94 Z`;
    const lower = `M 2 -9 C 37 -49 114 -43 177 -76 C 205 -90 214 -70 208 -42
      C 204 -11 192 30 169 49 Q 160 62 141 67 C 122 88 122 114 122 141
      C 125 185 111 218 81 248 C 96 203 82 161 84 119
      C 85 91 69 74 53 83 C 31 69 10 27 2 -9 Z
      M 91 38 C 102 16 132 1 153 8 C 145 33 115 51 91 38 Z
      M 108 133 Q 115 180 96 207 Q 108 169 108 133 Z`;
    const antenna = `M 1 2 Q 7 -38 35 -68 Q 61 -103 75 -110
      Q 65 -87 54 -73 L 59 -74 L 46 -58 L 52 -59 L 36 -43
      L 42 -45 L 27 -30 L 32 -32 L 17 -16 L 21 -18 Q 9 -8 5 5 Z`;
    const fore = [], hind = [], feelers = [];
    for (let i=0;i<2;i++) {
      fore.push(piece(upper,[-6,-248,253,280],119+i*37,{
        folds:[[0,2,231,-241,-25,5.8],[34,-42,196,-49,-11,3.3],
          [45,-56,208,-124,12,2.4],[108,-124,155,-167,-5,2],[143,-16,141,-38,-3,2.6]],
        panels:[['M 1 2 Q 117 -82 231 -242 Q 164 -155 135 -109 Q 89 -38 56 20 Z',blueShade],
          ['M 66 -67 Q 91 -119 134 -107 Q 110 -123 82 -99 Z',pearl]]
      }));
      hind.push(piece(lower,[-5,-94,231,353],231+i*47,{
        dye:'rgba(48,68,66,.10)',
        folds:[[2,-8,171,49,-24,5.5],[54,11,83,245,36,4],[99,46,142,66,-6,2]],
        panels:[['M 2 -9 Q 100 -18 177 -76 Q 152 -23 111 -2 Q 46 29 2 -9 Z',pearl],
          ['M 84 119 Q 100 155 81 248 Q 122 171 111 130 Q 104 97 105 80 Z',blueShade]]
      }));
      feelers.push(piece(antenna,[-3,-116,86,129],981+i,{folds:[[2,3,75,-110,-9,2.4]]}));
    }
    const abdomen=piece(`M -12 -38 C -21 -21 -19 22 -13 55 Q -9 84 0 104
      Q 11 81 16 49 C 22 15 18 -13 10 -38 Z
      M -16 18 Q 0 23 18 15 L 17 20 Q 1 28 -16 22 Z
      M -13 42 Q 1 48 15 38 L 13 44 Q 0 53 -13 46 Z
      M -10 63 Q 2 70 11 59 L 9 65 Q 0 75 -9 68 Z`,[-29,-44,59,160],122,{
      folds:[[-4,-30,0,103,5,3]],dye:'rgba(47,67,66,.17)'
    });
    const chest=piece(`M -16 -42 Q -19 -56 -12 -65 Q -7 -77 1 -77 Q 10 -76 16 -64
      Q 21 -55 16 -41 L 24 -29 Q 26 -5 13 13 L 0 23 L -15 12 Q -28 -5 -23 -27 Z
      M -12 -47 Q -2 -42 13 -49 L 11 -44 Q -2 -36 -11 -43 Z`,[-32,-82,66,117],555,{
      folds:[[-1,-36,0,22,-6,4.2],[-20,-27,-8,-14,-3,1.8]],
      panels:[['M 0 -37 L 22 -29 L 14 11 L 0 23 Q 7 -13 0 -37 Z',blueShade]]
    });
    const ground=backing([
      [67,270,-32,32,12],[223,383,16,-35,10],[362,342,528,-39,18],
      [468,290,590,196,10],[99,458,-49,392,8],[443,460,587,403,6],
      [207,547,-41,616,13],[350,541,575,666,12],[173,689,-8,989,18],
      [293,572,369,1019,10],[418,595,566,797,6],[70,801,-37,816,13]
    ],4702);
    return {ground, draw(c,f) {
      const p=f/60, wave=(1-Math.cos(tau*(p*3+.06)))/2;
      const squeeze=wave**2, kick=Math.exp(-.73*(f%5));
      c.save();
      c.translate(270+4*Math.sin(tau*p),457-11*Math.sin(tau*p)-3*kick);
      c.rotate(-.046+.052*Math.sin(tau*(p-.1)));
      for(let i=0;i<2;i++) {
        const s=i===0?-1:1;
        c.save(); c.scale(s,1);
        place(c,hind[i],6,16,-.103+.22*squeeze,.97-.13*squeeze,1-.10*wave);
        place(c,fore[i],8,-6,-.044+.13*squeeze,.97-.27*squeeze,1-.08*wave);
        c.restore();
      }
      for(let i=0;i<2;i++) {
        c.save(); c.scale(i===0?-1:1,1);
        place(c,feelers[i],7,-66,-.03+.095*wave);
        c.restore();
      }
      place(c,abdomen,0,0,.026*Math.sin(p*tau*2));
      place(c,chest,0,0);
      c.restore();
    }};
  }

  function arcStrip(inner,outer,start,end) {
    const point=(r,a)=>[(r*Math.sin(a)).toFixed(2),(-r*Math.cos(a)).toFixed(2)].join(' ');
    let path='M '+point(outer,start);
    for(let i=1;i<=22;i++) path+=' L '+point(outer,start+(end-start)*i/22);
    for(let i=22;i>=0;i--) path+=' L '+point(inner,start+(end-start)*i/22);
    return path+' Z';
  }

  function makeIris() {
    const vane=`M 9 -51 C 27 -101 4 -155 -63 -191 C -25 -209 29 -211 70 -190
      C 107 -152 101 -93 71 -54 Q 61 -40 47 -26 Q 24 -31 9 -51 Z
      M 30 -176 C 45 -160 51 -143 52 -124 Q 43 -145 29 -163 Z
      M -12 -183 Q -13 -190 -6 -191 Q 0 -189 -1 -183 Q -5 -178 -12 -183 Z`;
    const blades=Array.from({length:7},(_,i)=>piece(vane,[-72,-217,190,201],614+i*13,{
      folds:[[-63,-191,49,-27,58,5.8],[52,-126,70,-188,-11,2.8],[12,-54,39,-91,4,1.5]],
      panels:[['M -63 -191 C 9 -184 69 -145 66 -79 Q 65 -51 47 -26 C 70 -96 32 -158 -63 -191 Z',blueShade],
        ['M -62 -192 Q -6 -219 70 -190 Q 22 -200 -23 -191 Z',pearl]]
    }));
    const rim=Array.from({length:3},(_,i)=>{
      const path=arcStrip(210,218,-.96,.97)+' M -3 -215 L 4 -215 L 4 -211 L -3 -211 Z';
      return piece(path,[-184,-224,375,119],806+i,{
        dye:'rgba(9,36,40,.62)',folds:[[-138,-165,-122,-184,2,2]]
      });
    });
    const seat=piece(arcStrip(49,71,0,tau-.035),[-76,-77,154,163],429,{dye:'rgba(21,48,50,.57)'});
    const ground=backing([
      [119,304,-27,116,17],[257,267,204,-44,11],[391,301,513,-35,9],
      [462,377,581,303,14],[69,466,-35,457,12],[119,610,-33,724,7],
      [233,652,105,999,15],[355,648,467,1004,9],[433,575,585,624,12],
      [375,86,560,17,8],[95,813,-34,846,8]
    ],8622);
    return {ground,draw(c,f) {
      const p=f/60, teeth=Math.floor(f/5), snap=(1-Math.exp(-1.1*(f%5)));
      const opening=(1-Math.cos(tau*(p*2-.14)))*.5;
      c.save(); c.translate(271+4*Math.sin(tau*p),465+5*Math.cos(tau*p));
      c.rotate(-.12+.037*Math.sin(tau*p)); c.scale(.98+.026*opening,1+.027*opening);
      for(let i=0;i<3;i++) place(c,rim[i],0,0,i*tau/3+.08);
      c.rotate(.26+(teeth+snap)*.15);
      place(c,seat,0,0);
      for(let i=0;i<7;i++) {
        c.save(); c.rotate(i*tau/7);
        // The outer third is pinned. The inner edge swings away from the bore.
        c.translate(3,-170); c.rotate(-.11+.28*opening);
        place(c,blades[i],-3,170+7*(1-opening));
        c.restore();
      }
      c.restore();
    }};
  }

  function makeBird(seed, distant) {
    const dye=distant?'rgba(30,56,57,.23)':undefined;
    const upper=piece(`M 20 2 C 15 -43 -5 -66 -37 -89 C -86 -121 -130 -154 -171 -180
      C -150 -139 -124 -92 -93 -58 Q -79 -44 -65 -43 L -72 -55
      Q -55 -36 -37 -30 L -44 -42 Q -17 -11 -3 9 Z
      M -116 -126 Q -80 -99 -61 -77 Q -88 -92 -116 -126 Z`,[-177,-185,210,206],seed,{
      dye,folds:[[16,2,-171,-179,-30,4.8],[-47,-72,-100,-114,2,2.2]],
      panels:[['M 20 2 Q -19 -63 -171 -180 Q -71 -109 -42 -62 Q -2 -6 -3 9 Z',blueShade]]
    });
    const lower=piece(`M 28 -4 Q 41 40 6 81 C -36 117 -72 138 -119 165
      Q -107 145 -96 127 L -101 130 Q -78 93 -64 82 L -71 84
      Q -49 48 -30 37 Q -14 9 0 -1 Z M -55 99 Q -33 76 -15 65 Q -34 88 -55 99 Z`,[-126,-10,181,189],seed+1,{
      dye:distant?'rgba(32,57,57,.30)':'rgba(44,62,60,.14)',
      folds:[[22,0,-119,165,-40,5],[-31,89,-80,126,4,1.6]],
      panels:[['M 28 -4 Q 41 40 6 81 Q -62 134 -119 165 Q 8 73 11 17 Z',blueShade]]
    });
    const hull=piece(`M -144 -8 Q -89 1 -44 -9 Q 3 -39 43 -35
      Q 56 -56 75 -50 Q 91 -48 99 -36 L 125 -29 L 98 -25
      Q 86 -8 71 -3 C 54 12 18 21 -39 17 Q -79 44 -154 72
      Q -121 42 -87 15 Q -117 11 -144 -8 Z
      M 79 -40 Q 84 -44 88 -39 Q 85 -34 80 -37 Z
      M -56 6 Q -38 -2 -19 -4 Q -34 5 -56 6 Z`,[-162,-59,300,144],seed+2,{
      dye,folds:[[-152,71,42,-8,-17,4],[-138,-6,-53,7,4,2.1],[62,-25,97,-27,6,2.1]],
      panels:[['M -154 72 Q -75 16 -20 0 Q 39 -4 69 -23 Q 44 15 -39 17 Z',blueShade]]
    });
    return {upper,lower,hull};
  }

  function bird(c,parts,x,y,scale,angle,flap) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale);
    place(c,parts.lower,-1,4,-.13+.14*flap,1,.87+.17*flap);
    place(c,parts.upper,3,-7,.12-.16*flap,1,.69+.32*flap);
    place(c,parts.hull,0,0);
    c.restore();
  }

  function makeFlight() {
    const lead=makeBird(186,false), follower=makeBird(674,true);
    const ground=backing([
      [197,311,-39,146,14],[309,321,452,-40,12],[421,339,579,174,8],
      [240,462,-43,565,18],[361,417,584,397,9],[145,565,-27,412,7],
      [112,701,-56,807,12],[191,649,24,997,18],[274,601,570,727,9],
      [333,773,239,1003,8],[142,146,-28,67,11]
    ],6159);
    return {ground,draw(c,f) {
      const p=f/60, drive=p*p*(3-2*p), flap=(1+Math.sin(tau*(p*2-.12)))/2;
      bird(c,follower,146+64*drive,689-83*drive+9*Math.sin(tau*p),.78,
        -.45+.22*Math.sin(tau*(p-.08)),(1+Math.sin(tau*(p*2+.19)))/2);
      bird(c,lead,272+64*drive,426-86*drive+10*Math.sin(tau*p),1.23,
        -.26-.28*Math.sin(tau*(p-.17)),flap);
    }};
  }

  // A bent index strip and a small sound cutout also act as the hit targets.
  function makeControls() {
    const plate=piece(`M 1 4 Q 55 -1 122 2 L 124 24 Q 63 20 0 26 Z
      M 11 21 L 19 7 L 23 6 L 28 20 L 24 20 L 23 17 L 17 17 L 15 21 Z
      M 19 14 L 22 14 L 21 10 Z
      M 54 5 L 62 5 Q 69 6 65 12 Q 69 17 62 19 L 52 20 Z
      M 57 8 L 57 11 L 61 11 Q 64 8 61 8 Z
      M 56 14 L 56 17 L 61 16 Q 65 13 60 13 Z
      M 107 6 L 106 10 Q 99 6 97 12 Q 96 18 105 15 L 104 19
      Q 91 22 93 12 Q 94 3 107 6 Z`,[-4,-3,136,39],37,{
      dye:'rgba(24,48,49,.21)',folds:[[40,0,35,24,2,1.2],[113,1,117,10,1,1.4]]
    });
    const speaker=piece('M 0 7 L 5 7 L 14 0 L 14 20 L 5 14 L 0 14 Z',
      [-4,-4,26,34],74,{dye:'rgba(28,54,55,.20)'});
    return {plate,speaker};
  }

  const controls=makeControls();
  const grains=Foil.grain().map(tile=>ctx.createPattern(tile,'repeat'));
  const builders=[makeMoth,makeIris,makeFlight];
  const shots=[];
  let synth=null, audible=false;
  let origin=performance.now(), offset=0, lastFrame=-1, selected=-1;

  function paintControls(shot) {
    place(ctx,controls.plate,24,906,-.015);
    ctx.save(); ctx.translate(43+shot*41,936);
    ctx.fillStyle='#e5ddc7'; ctx.beginPath();
    ctx.moveTo(-3,4); ctx.lineTo(0,-2); ctx.lineTo(3,3); ctx.closePath(); ctx.fill();
    ctx.restore();
    place(ctx,controls.speaker,479,908,-.04);
    ctx.lineWidth=1.6; ctx.strokeStyle='#cfcbb8'; ctx.beginPath();
    if(audible) {
      for(const radius of [10,15]) { ctx.moveTo(488+radius*.77,918-radius*.64); ctx.arc(488,918,radius,-.69,.69); }
    } else {
      ctx.moveTo(498,915); ctx.lineTo(505,922); ctx.moveTo(504,915); ctx.lineTo(498,922);
    }
    ctx.stroke();
  }

  // Each five exposures form one beat. Sound is synthesized on the same exposure
  // boundaries as the picture so a frozen virtual clock cannot run a separate score.
  function strike(frame,shot) {
    if(!audible || !synth || synth.state!=='running') return;
    const t=synth.currentTime, step=frame%5;
    const rev=(frame%framesPerShot)/framesPerShot;
    const motor=synth.createOscillator(), body=synth.createBiquadFilter(), clutch=synth.createGain();
    motor.type='sawtooth';
    motor.frequency.setValueAtTime(64+41*rev+6*shot,t);
    motor.frequency.linearRampToValueAtTime(68+43*rev+6*shot,t+.061);
    body.type='bandpass'; body.frequency.value=420+470*rev; body.Q.value=1.7;
    clutch.gain.setValueAtTime(.001,t); clutch.gain.linearRampToValueAtTime(.051,t+.005);
    clutch.gain.exponentialRampToValueAtTime(.001,t+.062);
    motor.connect(body).connect(clutch).connect(synth.destination);
    motor.start(t); motor.stop(t+.064);
    if(step===0 || (step===3 && frame%10===8)) {
      const osc=synth.createOscillator(), gain=synth.createGain();
      osc.type=step===0?'triangle':'sawtooth';
      osc.frequency.setValueAtTime((step===0?136:78)+shot*13,t);
      osc.frequency.exponentialRampToValueAtTime(42+shot*5,t+.10);
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(step===0?.19:.043,t+.004);
      gain.gain.exponentialRampToValueAtTime(.001,t+.14);
      osc.connect(gain).connect(synth.destination); osc.start(t); osc.stop(t+.15);
    }
    if(step===1 || (step===4 && shot===0)) return;
    const burst=synth.createBufferSource(), filter=synth.createBiquadFilter(), env=synth.createGain();
    burst.buffer=hiss;
    filter.type='bandpass'; filter.Q.value=1.3;
    filter.frequency.value=step===2?3050+shot*420:1700+560*Math.sin(frame);
    env.gain.setValueAtTime(.001,t); env.gain.linearRampToValueAtTime(step===2?.084:.045,t+.002);
    env.gain.exponentialRampToValueAtTime(.001,t+.041);
    burst.connect(filter).connect(env).connect(synth.destination);
    burst.start(t,(frame%9)*.009); burst.stop(t+.045);
  }

  let hiss=null;
  soundButton.addEventListener('click',async()=>{
    if(!synth) {
      const AudioEngine=window.AudioContext||window.webkitAudioContext;
      if(!AudioEngine) { soundButton.disabled=true; soundButton.setAttribute('aria-label','当前环境不支持声音'); return; }
      synth=new AudioEngine();
      hiss=synth.createBuffer(1,Math.ceil(.18*synth.sampleRate),synth.sampleRate);
      const pcm=hiss.getChannelData(0), rng=Foil.random(529);
      for(let i=0;i<pcm.length;i++) pcm[i]=rng()*2-1;
    }
    audible=!audible;
    if(audible && synth.state==='suspended') {
      try { await synth.resume(); } catch { audible=false; }
    }
    soundButton.setAttribute('aria-pressed',String(audible));
    soundButton.setAttribute('aria-label',audible?'关闭节拍声':'开启节拍声');
    paint(Math.max(lastFrame,0),false);
  });

  function paint(frame,withAudio) {
    Foil.setExposure(frame);
    const shot=Math.floor(frame/framesPerShot), f=frame%framesPerShot;
    const scene=shots[shot] || (shots[shot]=builders[shot]());
    const rng=Foil.random(2693+frame*971), beat=Math.exp(-.8*(f%5));
    const dx=(rng()-.5)*2.8, dy=(rng()-.5)*3.6;
    const phase=tau*f/60, pressure=Math.sin(phase*(shot===2?1:2));
    ctx.setTransform(canvas.width/540,0,0,canvas.height/960,0,0);
    ctx.save(); ctx.translate(270+dx,480+dy);
    ctx.rotate(.0035*pressure+(rng()-.5)*.002);
    ctx.scale(1.025+beat*.003,1.025+beat*.003);
    ctx.translate(-270,-480);
    ctx.drawImage(scene.ground.base,0,0);
    ctx.globalAlpha=.40+.31*pressure+beat*.14;
    ctx.drawImage(scene.ground.raked,0,0);
    ctx.globalAlpha=1;
    ctx.save();
    ctx.translate((rng()-.5)*1.7,(rng()-.5)*2.4);
    ctx.rotate((rng()-.5)*.002);
    scene.draw(ctx,f);
    ctx.restore();
    ctx.restore();
    paintControls(shot);
    ctx.save();
    const gx=Math.floor(rng()*180),gy=Math.floor(rng()*180);
    ctx.translate(-gx,-gy);
    ctx.globalCompositeOperation='soft-light';
    ctx.fillStyle=grains[frame%4]; ctx.fillRect(gx,gy,540,960);
    ctx.restore();
    if(selected!==shot) {
      selected=shot;
      chapterButtons.forEach((b,i)=>b.setAttribute('aria-current',i===shot?'step':'false'));
    }
    if(withAudio) strike(frame,shot);
    lastFrame=frame;
  }

  function size() {
    const box=canvas.getBoundingClientRect();
    const ratio=Math.min(2,window.devicePixelRatio||1);
    const width=Math.max(1,Math.min(1080,Math.round(box.width*ratio)));
    if(width!==canvas.width) {
      canvas.width=width; canvas.height=Math.round(width*16/9);
      if(lastFrame>=0) paint(lastFrame,false);
    }
  }
  chapterButtons.forEach((button,i)=>button.addEventListener('click',()=>{
    origin=performance.now(); offset=i*4; paint(i*framesPerShot,true);
  }));
  window.addEventListener('resize',size);
  size();
  paint(0,false);
  origin=performance.now();
  function expose(stamp) {
    const elapsed=Math.max(0,(stamp-origin)/1000)+offset;
    const frame=Math.floor(elapsed*fps+1e-7)%(duration*fps);
    if(frame!==lastFrame) paint(frame,true);
    requestAnimationFrame(expose);
  }
  requestAnimationFrame(expose);
})();
