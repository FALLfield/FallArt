(() => {
  const canvas=document.querySelector('canvas');
  const c=canvas.getContext('2d',{alpha:false});
  const blue='#173aff', lemon='#eaff00', ink='#030305';
  // Modular capitals on a common skeleton. The round terminals echo the disks.
  const paths={
    P:'M-38 57V-56H7C59 -56 59 12 7 12H-38',
    U:'M-41 -56V15C-41 73 41 73 41 15V-56',
    L:'M-34 -56V56H39',
    S:'M35 -40C20 -68 -39 -64 -39 -30C-39 9 41 -12 41 27C41 65 -22 68 -40 39',
    E:'M36 -56H-36V56H36M-36 0H22',
    H:'M-41 -56V56M41 -56V56M-41 0H41',
    A:'M-47 56L-8 -54Q0 -65 8 -54L47 56M-33 22H33',
    N:'M-41 56V-56L41 56V-56',
    D:'M-38 56V-56H-8C65 -56 65 56 -8 56Z'
  };
  const letters=['HANDS','ESLUP'].map(word=>Array.from(word,ch=>new Path2D(paths[ch])));
  const pointer={x:0,y:0,gain:0,active:false};
  function move(e) {
    const r=canvas.getBoundingClientRect();
    pointer.x=(e.clientX-r.left)*1080/r.width;
    pointer.y=(e.clientY-r.top)*1920/r.height;
    pointer.active=true;
  }
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerdown',move);
  for(const event of ['pointerleave','pointerup','pointercancel'])
    canvas.addEventListener(event,()=>pointer.active=false);

  // Each pose gives the wrist, little finger through thumb, in local view.
  const spread=[[453,1626,.13],[160,1413],[281,1182],[469,1060],[708,1121],[913,1354]];
  const gather=[[519,1518,-.04],[189,1146],[354,1095],[531,1054],[708,1070],[884,1120]];
  const cross=[[298,1437,.53],[147,846],[295,971],[450,1100],[662,1230],[894,1334]];
  const release=[[555,1686,-.28],[152,1297],[338,1099],[610,1126],[822,1230],[916,1560]];
  const tau=Math.PI*2;
  const wave=(t,n,phase=0)=>Math.sin(t*tau*n/10+phase);
  function pulse(t,center,width) {
    const d=((t-center+15)%10)-5;
    return Math.exp(-Math.pow(d/width,4));
  }
  function pose(side,t) {
    return spread.map((open,j)=>{
      const i=j-1;
      const k=t-(j===0?-.14:.06*i)-side*.21;
      const squeeze=pulse(k,3.18,1.08);
      const sweep=pulse(k,6.25,1.14);
      const lift=pulse(k,8.16,.84);
      const values=open.map((v,m)=>v+(gather[j][m]-v)*squeeze+(cross[j][m]-v)*sweep+(release[j][m]-v)*lift);
      const roll=wave(k,3,side*.85)+.45*wave(k,7,.7);
      if(j===0) {
        values[0]+=32*roll;
        values[1]+=24*wave(k,4);
        values[2]+=.052*roll;
      } else {
        const phase=i*.94+side*1.7;
        const flick=wave(t,8,phase)*pulse(k,1.7,.76)+wave(t,9,-phase)*pulse(k,4.72,.86);
        values[0]+=11*roll+6*wave(t,5,phase)+2*wave(t,41,phase);
        values[1]+=22*wave(k,4,side)+14*wave(k,6,phase)+67*flick+2.4*wave(t,53,phase);
        const dx=(side?1080-pointer.x:pointer.x)-values[0];
        const dy=(side?1920-pointer.y:pointer.y)-values[1];
        const force=pointer.gain*.36*Math.exp(-(dx*dx+dy*dy)/71000);
        values[0]+=dx*force;
        values[1]+=dy*force;
      }
      return values;
    });
  }
  function print(side,disks) {
    const fill=side?lemon:blue;
    // Draw all rims before the faces so they merge only along the perimeter.
    for(const extra of [12,0]) {
      c.fillStyle=extra?(side?blue:lemon):fill;
      c.beginPath();
      for (const {x,y,r} of disks) {
        c.moveTo(x+r+extra,y);
        c.arc(x,y,r+extra,0,tau);
      }
      c.fill();
    }
    c.lineCap='round';
    c.lineJoin='round';
    c.lineWidth=34;
    c.strokeStyle=side?ink:'#fffef5';
    disks.forEach(({x,y,r,turn},i)=>{
      c.save();
      c.translate(x,y);
      c.rotate(turn);
      c.scale(r/118,r/118);
      c.stroke(letters[side][i]);
      c.restore();
    });
  }
  // Keep counters clear while allowing disks of the same color to fuse.
  // Resolve from the current pose, independent of playback frame rate.
  function separate(groups) {
    const all=groups.flat();
    for(let pass=0;pass<4;pass++) {
      for(let i=0;i<all.length;i++) {
        const a=all[i];
        for(let j=i+1;j<all.length;j++) {
          const b=all[j], dx=b.x-a.x, dy=b.y-a.y;
          const distance=Math.hypot(dx,dy);
          const gap=a.r+b.r-(i<5 && j>=5?9:46);
          if(distance>=gap) continue;
          const shift=.5*(gap-distance)/distance;
          a.x-=dx*shift;
          a.y-=dy*shift;
          b.x+=dx*shift;
          b.y+=dy*shift;
        }
      }
      for(const d of all) d.x=Math.max(d.r+32,Math.min(1048-d.r,d.x));
    }
  }
  function draw(t) {
    c.fillStyle=ink;
    c.fillRect(0,0,1080,1920);
    const groups=[];
    for (let side=0;side<2;side++) {
      const [pivot,...tips]=pose(side,t);
      const past=pose(side,t-.073);
      c.save();
      if(side) c.transform(-1,0,0,-1,1080,1920);
      drawHand(c,side,pivot,tips);
      c.restore();
      groups.push(tips.map(([x,y],i)=>{
        const dx=past[i+1][0]-x, dy=past[i+1][1]-y;
        x+=dx*.55;
        y+=dy*.55;
        const r=116+5*wave(t,3,i)+[ -9,0,9,4,-2 ][i]-15*pulse(t,3.4,1.14);
        return {x:side?1080-x:x,y:side?1920-y:y,r,turn:.04*wave(t,5,i)+.0025*dx};
      }));
    }
    separate(groups);
    print(1,groups[1]);
    print(0,groups[0]);
  }
  const start=performance.now();
  let prev=start;
  function frame() {
    const now=performance.now();
    pointer.gain+=(Number(pointer.active)-pointer.gain)*(1-Math.exp((prev-now)/110));
    prev=now;
    draw((now-start)/1000%10);
    requestAnimationFrame(frame);
  }
  frame();
})();
