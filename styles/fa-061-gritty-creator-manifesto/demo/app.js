'use strict';

(() => {
  const {W,H,TAU,clamp,rng,sheet,line,cross,label,typeBlock} = Press;
  const canvas=document.querySelector('#print'), ctx=canvas.getContext('2d',{alpha:false});
  const root=document.querySelector('.sheet'), soundButton=document.querySelector('#sound');
  const ink=['#652323','#271b27','#e9e5d5'];
  const names=['Single impression','Relief impression','Multiple impressions'];
  const period=12, beat=.5;
  const paper=Press.paper();
  const gold='#ffdf29', pink='#ee86cd', black='#19181b', red='#e7472a';
  const specs=[
    {wide:1.05,tall:.96,yaw:.60,pitch:.055,tilt:.105,nose:1.08,cap:.080,flutes:15,part:1.6,shoulder:1.09},
    {wide:.97,tall:1.04,yaw:-.41,pitch:-.074,tilt:-.118,nose:1.19,cap:.053,flutes:21,part:2.7,shoulder:.96}
  ];
  const single=Relief.make(specs[0],652,'ember',304);
  const hero=Relief.make(specs[1],692,'rose',701);
  function silhouette(source,color) {
    const c=sheet(source.width,source.height),g=c.getContext('2d');
    g.drawImage(source,0,0); g.globalCompositeOperation='source-in';
    g.fillStyle=color;g.fillRect(0,0,c.width,c.height);return c;
  }
  const warmTrap=silhouette(single,'#c23529'),pinkTrap=silhouette(hero,'#bd3f79');
  const largeRays=Press.rays(gold,113,603,115,15);
  const smallRays=Press.rays('#b67aab',77,985,117,16);
  const orangeType=typeBlock('UNIT','#ff9f33','#c33926',52,820,480);
  const orangeFront=typeBlock('UNIT','#ffb43a','#bc4126',65,654,309);
  const heroType=typeBlock('FORM',gold,'#b97338',87,660,370);
  const groupType=typeBlock('SET',gold,'#ad6c2f',16,660,291);
  const heroTypeUnder=silhouette(heroType,'#7c2d52');
  const groupTypeUnder=silhouette(groupType,'#17161a');
  const rand=rng(1461);
  function screenField(color,seed) {
    const c=sheet(W,H),g=c.getContext('2d'),r=rng(seed);
    g.fillStyle=color;g.beginPath();
    const pitch=6.2;
    for(let j=0;j<H/pitch;j++) for(let i=0;i<W/pitch;i++) {
      const x=(i+.5*(j%2))*pitch,y=j*pitch;
      const p=clamp(.20+.38*Math.cos(x*.006+y*.004)+.33*Math.sin(y*.006-.7)+.17*Math.sin(x*.011-y*.008));
      const radius=.18+p*p*.92+r()*.12;
      g.moveTo(x+radius,y);g.arc(x,y,radius,0,TAU);
    }
    g.fill();return c;
  }
  const orangeScreen=screenField('rgba(138,37,36,.49)',763);
  const pinkScreen=screenField('rgba(110,39,91,.30)',633);
  const cubicOut=t=>1-(1-clamp(t))**3;
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const pulse=t=>Math.exp(-Math.max(0,t%beat)*12);

  // Register bars, caption and ink swatches occupy the same margins on every proof.
  function margin(g,index) {
    const color=ink[index];
    g.fillStyle=color;
    g.fillRect(30,30,5,15);g.fillRect(39,30,2,15);g.fillRect(45,30,1,15);
    label(g,'IMPRESSION STUDY',58,43,14,color,1.75);
    label(g,'PLATE   0'+(index+1)+' / 03',688,43,14,color,1.15,'right');
    line(g,30,62,W-30,62,color,1.2);
    line(g,30,1173,W-30,1173,color,1.2);
    g.font='italic 30px Georgia, "Times New Roman", serif';g.fillStyle=color;
    g.fillText('Fig. '+['I','II','III'][index],30,1211);
    g.font='italic 25px Georgia, "Times New Roman", serif';
    g.fillText(names[index],175,1210);
    const swatches=[['#852c29','#f66a27','#ffbd47'],['#231a25','#d44992',gold],['#88847b','#e7dfd1',gold]][index];
    swatches.forEach((paint,i)=>{g.fillStyle=paint;g.fillRect(607+26*i,1191,23,18);});
    label(g,'SCREEN PRINT',31,1251,12,color,1.3);
    label(g,'SERIES  /  A',250,1251,12,color,1.3);
    line(g,30,1228,690,1228,color,.70);
  }
  function marginal(g,text,x,y,color) {
    g.save();g.translate(x,y);g.rotate(-Math.PI/2);
    label(g,text,0,0,10,color,1.8);g.restore();
  }
  function drawBust(g,plate,trap,x,y,width,rotation,shift) {
    const h=width*plate.height/plate.width;
    g.save();g.translate(x,y);g.rotate(rotation);
    if(trap) g.drawImage(trap,-width/2+shift,-h/2+3,width,h);
    g.drawImage(plate,-width/2,-h/2,width,h);g.restore();
  }
  function figMark(g,text,x,y,color) {
    g.font='italic 38px Georgia, "Times New Roman", serif';
    g.fillStyle=color;g.fillText(text,x,y);
  }
  function first(g,t) {
    g.fillStyle=red; g.fillRect(0,0,W,H);
    g.save();g.beginPath();g.rect(0,70,W,1090);g.clip();
    g.drawImage(orangeScreen,0,0);
    const drift=smooth((t+.15)/3.9), p=pulse(t);
    g.drawImage(orangeType,-118+72*drift,91,849,480);
    g.save();g.globalAlpha=.68;
    g.drawImage(orangeType,-17-71*drift,578,822,517);g.restore();
    const x=409-70*drift+Math.sin(t*1.3)*6;
    const w=853+58*drift;
    drawBust(g,single,warmTrap,x,650+19*drift,w,-.098+.111*drift,-6-p*2);
    const rise=cubicOut((t+.20)/.9);
    g.drawImage(orangeFront,28+(1-rise)*60,845+(1-rise)*119,657,302);
    cross(g,32,623,9,'#8f3126');
    marginal(g,'ONE CAST',39,792,'#8f3126');
    g.restore();margin(g,0);
  }
  function second(g,t) {
    g.fillStyle=pink;g.fillRect(0,0,W,H);
    g.drawImage(pinkScreen,0,0);
    g.save();g.beginPath();g.rect(0,66,W,1096);g.clip();
    const settle=cubicOut((t+.04)/1.18), roll=smooth(t/3.9), p=pulse(t);
    g.save();g.translate(362+7*roll,441-7*roll);
    g.rotate(-.19+roll*.31);g.scale(1.01,.99);
    const radius=343+25*(1-settle)+2.2*p;
    g.drawImage(largeRays,-radius,-radius,radius*2,radius*2);g.restore();
    // Fine index lines lie outside the key image, like a caption to a plate.
    figMark(g,'(b)',34,135,'#482439');
    cross(g,679,103,8,'#61314b');
    marginal(g,'RELIEF   /   II',36,595,'#773357');
    const pull=smooth((t-2.48)/.91);
    const width=794-46*settle+12*roll+62*pull;
    drawBust(g,hero,pinkTrap,371+45*(1-settle)-21*roll-17*pull,
      602+23*(1-settle)+7*Math.sin(1.3*t),width,.057*(1-settle)-.030*roll,-5-1.6*p);
    g.strokeStyle='#522a41';g.lineWidth=1;
    g.beginPath();g.moveTo(561,655);g.lineTo(600,638);g.lineTo(671,638);g.stroke();
    g.font='italic 21px Georgia, serif';g.fillStyle='#522a41';g.fillText('ii',651,631);
    const stamp=cubicOut((t-.07)/.65);
    const ty=777+104*(1-stamp)-6*Math.sin(t*2.4)*Math.exp(-t);
    const h=369-(1-stamp)*44;
    g.drawImage(heroTypeUnder,34+3*p-15*pull,ty+5-14*pull,660+30*pull,h+14*pull);
    g.drawImage(heroType,29-15*pull,ty-14*pull,660+30*pull,h+14*pull);
    g.restore();margin(g,1);
  }

  // Eight different casts share the light box. Four reappear in new positions,
  // like proofs pulled from an already inked matrix.
  const variants=[
    {wide:.89,tall:1.04,yaw:.43,tilt:.12,nose:1.19,flutes:15,cap:.105},
    {wide:1.08,tall:.91,yaw:-.21,tilt:-.045,flutes:21,cap:.04,eyeSpace:.328},
    {wide:.95,tall:1,yaw:-.66,pitch:.12,tilt:.065,cap:.09,nose:1.23},
    {wide:1.02,tall:.96,yaw:.06,tilt:.08,cap:.014,part:2.5,nose:.81},
    {wide:.90,tall:1.09,yaw:-.40,tilt:-.15,smile:1,flutes:12,cap:.121},
    {wide:1.10,tall:.93,yaw:.68,pitch:-.07,tilt:-.03,flutes:26,cap:.03},
    {wide:.96,tall:1.03,yaw:.24,pitch:-.14,tilt:.16,flutes:14,eyeSpace:.288,part:1.5},
    {wide:1.09,tall:.94,yaw:-.43,pitch:.09,tilt:-.055,cap:.095,flutes:17}
  ];
  const cast=variants.map((v,i)=>Relief.make(v,220,'carbon',800+i));
  const cellW=220,cellH=266;
  const order=[0,1,2,3,4,5,6,7,0,2,3,1];
  const tiles=order.map((id,i)=>{
    const c=sheet(cellW,cellH),g=c.getContext('2d');
    g.fillStyle=['#252327','#383339','#242326','#302c30'][i%4];
    g.fillRect(0,0,cellW,cellH);
    g.fillStyle='rgba(220,210,192,.16)';g.beginPath();
    for(let y=0;y<cellH;y+=5) for(let x=0;x<cellW;x+=5){
      const xx=x+(y%2)*2.5;
      g.moveTo(xx+.68,y);g.arc(xx,y,.68,0,TAU);
    }
    g.fill();
    if([0,4,8,10].includes(i)) g.drawImage(smallRays,-31,-18,282,277);
    const bust=cast[id], w=cellW*(1.40+.14*rand());
    const dx=(cellW-w)/2+(rand()-.5)*19;
    g.drawImage(bust,dx,-11+rand()*13,w,w*bust.height/bust.width);
    return c;
  });
  function third(g,t) {
    g.fillStyle=black;g.fillRect(0,0,W,H);
    const top=80, marginX=29, stepX=221, stepY=268;
    g.save();g.beginPath();g.rect(marginX,top,662,1070);g.clip();
    for(let row=0;row<4;row++) {
      const direction=row%2===0?1:-1;
      const slide=direction*stepX*smooth((t-1.34-row*.28)/.70);
      for(let col=-1;col<=3;col++) {
        const which=(col+3)%3, i=row*3+which;
        const arrive=cubicOut((t+.10-row*.11-which*.065)/.62);
        const x=marginX+col*stepX+slide,y=top+row*stepY;
        g.save();g.beginPath();g.rect(x,y,cellW,cellH);g.clip();
        const zoom=1+.047*smooth((t-.4-row*.13)/2.8);
        const offset=(1-arrive)*(row%2===0?-108:108);
        g.drawImage(tiles[i],x+offset-cellW*(zoom-1)*.5,y+(1-arrive)*24,cellW*zoom,cellH*zoom);
        g.restore();
      }
    }
    g.restore();
    const hit=cubicOut((t-.29)/.65);
    const h=291*hit,ty=626-h*.5+8*(1-hit);
    if(h>0) {
      g.drawImage(groupTypeUnder,34,ty+5,660,h);
      g.drawImage(groupType,29,ty,660,h);
    }
    margin(g,2);
  }
  const acts=[first,second,third], incoming=sheet(W,H),nextCtx=incoming.getContext('2d');
  let visibleAct=-1;
  function printFrame(seconds) {
    const t=seconds%period,index=Math.floor(t/4),age=t-index*4;
    acts[index](ctx,age);
    let front=index;
    if(age>3.54) {
      const next=(index+1)%3;
      acts[next](nextCtx,0);
      const raw=(age-3.54)/.46;
      // The three sheets arrive on slightly different register pins.
      for(let i=0;i<3;i++) {
        const amount=smooth((raw-i*.085)/.83);
        const x=i*240, h=Math.ceil(H*amount);
        if(h<=0) continue;
        const y=H-h;
        ctx.drawImage(incoming,x,0,240,h,x,y,240,h);
        if(y>0) {
          ctx.fillStyle=next===1?'#ffe12b':next===2?'#ef91ce':'#ffb73e';
          ctx.fillRect(x,y-4,240,4);
          ctx.fillStyle='rgba(25,16,25,.28)';ctx.fillRect(x,y-7,240,3);
        }
      }
      if(raw>.25) front=next;
    }
    ctx.drawImage(paper,0,0);
    if(visibleAct!==front) {
      root.style.setProperty('--small-ink',ink[front]);visibleAct=front;
    }
  }

  // A half-second beat is split into four short tooling strokes.
  // Sound is opt-in; each voice is built from an envelope, filtered noise or a resonator.
  let audio=null, master=null, noise=null, audible=false, lastStep=-1;
  function strike(at,type) {
    const gain=audio.createGain();gain.connect(master);
    let source;
    if(type==='roller') {
      source=audio.createBufferSource();source.buffer=noise;
      const filter=audio.createBiquadFilter();filter.type='bandpass';
      filter.frequency.setValueAtTime(3100,at);filter.frequency.exponentialRampToValueAtTime(740,at+.125);
      filter.Q.value=.74;source.connect(filter);filter.connect(gain);
      gain.gain.setValueAtTime(.0002,at);gain.gain.exponentialRampToValueAtTime(.115,at+.012);
      gain.gain.exponentialRampToValueAtTime(.0002,at+.142);
      source.start(at);source.stop(at+.15);
    } else {
      const press=type==='press';
      source=audio.createOscillator();source.type=press?'sine':'triangle';
      source.frequency.setValueAtTime(press?110:1460,at);
      source.frequency.exponentialRampToValueAtTime(press?46:650,at+(press?.13:.028));
      source.connect(gain);gain.gain.setValueAtTime(.0002,at);
      gain.gain.exponentialRampToValueAtTime(press?.23:.079,at+.003);
      gain.gain.exponentialRampToValueAtTime(.0002,at+(press?.16:.047));
      source.start(at);source.stop(at+.17);
    }
    source.onended=()=>{source.disconnect();gain.disconnect();};
  }
  const rawTime=new URLSearchParams(location.search).get('t');
  const isSeek=rawTime!==null && rawTime.trim()!=='' && Number.isFinite(parseFloat(rawTime)) && parseFloat(rawTime)>=0;
  const frozen=isSeek || (window.matchMedia('(prefers-reduced-motion: reduce)').matches && !(rawTime || '').trim());
  if(frozen || !(window.AudioContext || window.webkitAudioContext)) soundButton.hidden=true;
  soundButton.addEventListener('click',async()=>{
    if(!audio) {
      const AC=window.AudioContext || window.webkitAudioContext;
      audio=new AC();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
      noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.18),audio.sampleRate);
      const samples=noise.getChannelData(0),r=rng(119);
      for(let i=0;i<samples.length;i++) samples[i]=2*r()-1;
    }
    await audio.resume();audible=!audible;
    master.gain.setTargetAtTime(audible?.63:0,audio.currentTime,.014);
    const caption=audible?'关闭印刷节奏声音':'开启印刷节奏声音';
    soundButton.setAttribute('aria-label',caption);soundButton.title=caption;
    soundButton.setAttribute('aria-pressed',String(audible));
    soundButton.querySelector('.sound-label').textContent=audible?'SND +':'SND −';
  });
  function rhythm(t) {
    const step=Math.floor(t*8);
    if(!audible||step===lastStep) return;
    lastStep=step;
    const local=step%96,at=audio.currentTime+.007;
    if(local%8===0 || (local>=32 && local%8===4)) strike(at,'tap');
    if(local>=32 && (local%8===2 || (local>=64 && local%8===7))) strike(at,'roller');
    if(local>=64 && local%4===0) strike(at,'press');
  }
  const start=performance.now();
  function frame(stamp) {
    const elapsed=Math.max(0,(stamp-start)/1000);
    printFrame(elapsed);rhythm(elapsed);
    requestAnimationFrame(frame);
  }
  printFrame(0);requestAnimationFrame(frame);
})();
