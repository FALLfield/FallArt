"use strict";

(() => {
  const {W,H,TAU,clamp,mix,smooth,rng,canvas,gradient,path,paintWorld} = PlateWorld;
  const el=id=>document.getElementById(id);
  const stage=el("stage"),back=el("field"),glass=el("glass"),front=el("detail");
  const ctx=back.getContext("2d",{alpha:false}),ink=front.getContext("2d");
  const world=canvas(W,H),wc=world.getContext("2d",{alpha:false});
  const DURATION=12, FOCAL=490, SHAFT=15*H;
  const random=rng(590618);
  let optics=null;
  try { optics=PlateOptics.create(glass); } catch(error) { console.warn("Optical renderer switched to Canvas.",error); }

  const grain=canvas(256,256),gc=grain.getContext("2d");
  const pixels=gc.createImageData(256,256);
  for(let k=0;k<pixels.data.length;k+=4){
    const s=random();pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=s<.5?12:255;
    pixels.data[k+3]=Math.floor(3+random()*15);
  }
  gc.putImageData(pixels,0,0);
  const grainPattern=ink.createPattern(grain,"repeat");
  const fiber=ctx.createPattern(grain,"repeat");
  const chips=Array.from({length:31},(_,i)=>({
    a:random()*TAU, r:.48+random()*.51, b:random()*TAU,
    endX:(random()-.5)*W*1.12,endY:(random()-.5)*H*.62,
    size:i<8?5+random()*12:1+random()*3.4,
    speed:.63+random()*.79,z:random()*.65+.18,delay:random()*.38,
    verts:Array.from({length:6},()=>.7+random()*.44)
  }));
  const sparks=Array.from({length:146},()=>[random()*TAU,random(),random(),random()]);
  const streaks=Array.from({length:28},()=>[random(),random(),random()]);
  const ui=[
    ["FIG. 01","OPTICS","Solid state.","Single specimen","Touch to fracture"],
    ["FIG. 02","FRACTURE","Drift field.","Three fragments","Enter the rift"],
    ["FIG. 03","DEPTH","Free fall.","Open passage","Return to surface"]
  ];
  let density=1,shown=-1,mouseX=0,mouseY=0,pointerX=0,pointerY=0;
  let start=performance.now(),offset=0,bridge=null,current=0;
  const lock=new URLSearchParams(location.search).get("t");
  const hasTime=lock!==null&&lock.trim()!=="";
  const requested=hasTime?parseFloat(lock):NaN;
  const stillAt=hasTime
    ? (Number.isFinite(requested)&&requested>=0?requested:null)
    : (window.matchMedia("(prefers-reduced-motion: reduce)").matches?Number(document.documentElement.dataset.reducedMotionT):null);
  const fixed=stillAt!==null;
  function resize() {
    const bounds=stage.getBoundingClientRect();
    density=clamp(bounds.width*(window.devicePixelRatio||1)/W,.55,1.75);
    for(const c of [back,glass,front]) {c.width=Math.round(W*density);c.height=Math.round(H*density);}
  }
  resize();
  new ResizeObserver(()=>{resize();draw(current);}).observe(stage);

  function stateAt(t) {
    const spread=smooth(2.45,5.23,t)*(1-smooth(11.15,11.91,t));
    const night=smooth(2.79,4.61,t)*(1-smooth(11.20,11.79,t));
    const rift=smooth(3.16,5.17,t)*(1-smooth(11.28,11.81,t));
    const u=clamp((t-7.15)/4.15),travel=u*u*(.7+.3*u);
    const z=SHAFT*travel;
    const returning=smooth(10.99,11.60,t);
    const zoom=mix(540/Math.max(48,540-z),1,returning);
    const uptake=smooth(2.16,2.58,t)*(1-smooth(2.60,3.52,t));
    const seam=(smooth(2.32,2.92,t)*(1-smooth(4.78,6.02,t))+
      smooth(11.04,11.43,t)*(1-smooth(11.89,11.985,t)));
    const release=smooth(2.22,4.51,t)*(1-smooth(11.34,11.94,t));
    const phase=t<3.70||t>=11.57?0:t<7.90||t>=11.24?1:2;
    return {t,spread,night,rift,travel,z,zoom,uptake,seam,release,phase};
  }
  function pose(s) {
    const a=TAU*s.t/DURATION;
    return {x:W*.508+Math.sin(a+.3)*5.5+mouseX*3,
      y:H*.499-Math.sin(a*2-.4)*5+mouseY*2.5,
      scale:158*(1-.097*s.uptake),
      angle:[.105+.108*Math.sin(a+.7)+mouseY*.025,-.39+.135*Math.sin(a-.71)+mouseX*.05,.245+.052*Math.sin(a*2+.2)]};
  }
  function piecesAt(s,p) {
    if(s.spread<.00001)return [{...p,id:0,pivot:[0,0,0],opacity:1}];
    const targets=[[90,528],[408,351],[389,671]],
      pivots=[[-.51,-.31,0],[.22,.62,0],[.24,-.32,0]],
      sizes=[124,126,111],turns=[[.23,-.20,-.46],[-.28,.29,.53],[.19,.42,-.24]];
    const all=[];
    for(let i=0;i<3;i++) {
      const k=smooth(2.45+i*.15,4.92+i*.15,s.t)*(1-smooth(11.12+i*.06,11.73+i*.09,s.t));
      const drift=k*k,base=targets[i],phase=1.97*i, arc=Math.sin(k*Math.PI);
      const x=mix(p.x,base[0],k)+arc*[21,-34,54][i]+drift*(Math.sin(s.t*.98+phase)*12+Math.sin(s.t*.42-phase)*5);
      const y=mix(p.y,base[1],k)+arc*[-35,-23,16][i]+drift*Math.sin(s.t*1.12+.8*phase)*15;
      const scale=mix(p.scale,sizes[i],k);
      // Three distinct z planes pass the camera before the midway aperture.
      const f=FOCAL+(i-1)*74;
      const zoom=mix(f/Math.max(f*.081,f-s.z),1,smooth(10.97+i*.017,11.58+i*.026,s.t));
      const xx=270+(x-270)*zoom, yy=466+(y-466)*zoom, sz=scale*zoom;
      if(Math.abs(xx-W/2)>W/2+sz*1.25||Math.abs(yy-H/2)>H/2+sz*1.4)continue;
      if(s.z>f+65&&s.t<10.995)continue;
      const emerge=1-smooth(f-49,f+65,s.z)*(1-smooth(10.995,11.16,s.t));
      all.push({id:i+1,x:xx,y:yy,scale:sz,pivot:pivots[i].map(v=>v*k),
        angle:p.angle.map((v,j)=>v+turns[i][j]*k+drift*.19*Math.sin(s.t*(.52+.23*j)+phase+j)),
        opacity:emerge});
    }
    return all;
  }
  function grid(night) {
    ctx.save();ctx.lineWidth=.65;ctx.strokeStyle=night?"rgba(203,195,239,.13)":"rgba(51,47,42,.127)";
    ctx.beginPath();
    for(let i=0;i<=12;i++){const x=28+(W-56)*i/12;ctx.moveTo(x,0);ctx.lineTo(x,H);}
    ctx.stroke();ctx.restore();
  }
  // Rotate letter baselines in the plane of the orbit. Far letters are sampled by the ice.
  const orbitText="  OPTICAL STUDY   ·   n 1.310   ✦   SOLID MATTER   /   FIG. 01   ·";
  function orbit(c,s,p,near) {
    const visible=(1-smooth(2.42,4.06,s.t))+smooth(11.49,11.97,s.t);
    if(visible<=.001)return;
    const rot=-.405+.027*Math.sin(TAU*s.t/DURATION);
    const cs=Math.cos(rot),sn=Math.sin(rot),rx=238*(1-.07*s.uptake),ry=77;
    c.save();c.fillStyle="#121212";c.font='8.8px Menlo, Consolas, monospace';
    c.textAlign="center";c.textBaseline="middle";
    const count=orbitText.length*3;
    for(let i=0;i<count;i++) {
      const a=TAU*i/count-.19*(s.t-DURATION*smooth(11.5,12,s.t))-.34;
      const si=Math.sin(a),co=Math.cos(a);
      if((si<0)!==near)continue;
      const x=rx*co,y=-ry*si, dx=-rx*si,dy=-ry*co;
      const tangent=Math.atan2(sn*dx+cs*dy,cs*dx-sn*dy);
      c.save();c.translate(p.x+cs*x-sn*y,p.y+sn*x+cs*y);c.rotate(tangent);
      c.scale(Math.hypot(dx,dy)/rx,1+si*-.13);
      c.globalAlpha=visible*(near?.9:.48);
      c.fillText(orbitText[i%orbitText.length],0,0);c.restore();
    }
    c.restore();
  }
  function caustic(p,s) {
    ctx.save();ctx.translate(p.x+39,p.y+155);ctx.rotate(-.59);
    ctx.scale(1,.45);
    gradient(ctx,0,0,185,[[0,"rgba(120,111,100,.27)"],[.42,"rgba(145,135,121,.15)"],[1,"rgba(184,175,156,0)"]]);
    ctx.restore();
    ctx.save();ctx.translate(p.x+12,p.y+201);ctx.rotate(-.92);ctx.scale(1,.39);
    gradient(ctx,0,0,112,[[0,"rgba(255,255,255,.99)"],[.24,"rgba(255,255,248,.93)"],[.48,"rgba(254,250,232,.65)"],[.76,"rgba(245,212,171,.18)"],[1,"rgba(255,235,180,0)"]]);
    for(const [a,b,c] of streaks){
      ctx.beginPath();ctx.moveTo(-46+a*40,b*33-18);
      ctx.bezierCurveTo(4+a*17,b*27-14,25+c*24,b*21-17,56+c*31,b*21-11);
      ctx.strokeStyle='rgba(255,255,249,'+(.07+c*.12)+')';ctx.lineWidth=.7+1.8*c;ctx.stroke();
    }
    ctx.restore();
  }
  function paper(s,p) {
    ctx.fillStyle="#eceae4";ctx.fillRect(0,0,W,H);
    gradient(ctx,W*.57,H*.53,325,[[0,"rgba(182,175,163,.15)"],[.64,"rgba(207,201,189,.1)"],[1,"rgba(222,218,204,0)"]]);
    grid(false);caustic(p,s);
    const word="Matter",fontSize=188;
    ctx.save();ctx.font='700 '+fontSize+'px "Inter Tight","Helvetica Neue",Arial,sans-serif';
    const glyphs=[...word].map(l=>ctx.measureText(l).width);
    const track=-11, natural=glyphs.reduce((a,b)=>a+b,0)+track*(word.length-1);
    const factor=W*1.157/natural;
    ctx.translate(-W*.079+3*Math.sin(TAU*s.t/DURATION),p.y+57);ctx.scale(factor,1);
    ctx.fillStyle="#121212";ctx.textBaseline="alphabetic";let x=0;
    for(let i=0;i<word.length;i++){ctx.fillText(word[i],x,0);x+=glyphs[i]+track;}
    ctx.restore();
    orbit(ctx,s,p,false);
    ctx.save();ctx.fillStyle=fiber;ctx.globalAlpha=.30;ctx.fillRect(0,0,W,H);ctx.restore();
  }
  function nightSky(s,p) {
    ctx.save();ctx.globalAlpha=s.night;
    const g=ctx.createLinearGradient(0,0,W,H);
    g.addColorStop(0,"#090a1d");g.addColorStop(.49,"#131127");g.addColorStop(1,"#1b1730");
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // Keep the grid's contrast proportional to the same transition.
    grid(true);
    for(let i=0;i<57;i++){
      const [a,b,c,d]=sparks[i];const x=W*(a/TAU),y=H*b;
      ctx.fillStyle='rgba(212,203,251,'+(.20+c*.37)+')';
      ctx.fillRect(x+Math.sin(s.t*.25+a)*2,y+Math.cos(s.t*.31+a)*3,.45+.8*d,.45+.8*d);
    }
    ctx.restore();
  }
  function portal(s) {
    if(s.rift<.002)return;
    const t=s.t,heat=smooth(7.28,8.60,t)*(1-smooth(11.12,11.57,t));
    const cx=270+Math.sin(t*.81-.7)*8,cy=467+Math.cos(t*.76+1)*8;
    const rx=121*s.rift*s.zoom,ry=167*s.rift*s.zoom;
    // The portal and all its boundary samples occupy a plane at z=540.
    const radius=(a)=>1+.048*Math.sin(3*a+.58*t)+.027*Math.cos(7*a-.75*t)+.014*Math.sin(14*a+.61*t)+.012*Math.cos(27*a-.35*t)+.006*Math.sin(51*a+.7*t);
    paintWorld(wc,t,s.travel,heat);
    ctx.save();
    const whole=rx>565&&ry>685;
    if(!whole) {
      const pts=[];
      for(let i=0;i<256;i++){
        const a=TAU*i/256,r=radius(a);pts.push([cx+rx*r*Math.cos(a),cy+ry*r*Math.sin(a)]);
      }
      path(ctx,pts);
      ctx.lineJoin="round";
      for(const [width,color] of [[39,"rgba(112,89,238,.055)"],[26,"rgba(154,121,255,.09)"],[14,"rgba(180,151,255,.23)"],[6.8,"rgba(217,199,255,.8)"]]){
        ctx.strokeStyle=color;ctx.lineWidth=width*s.rift;ctx.stroke();
      }
      ctx.save();ctx.clip();
    }
    const iw=whole?W:Math.min(W,rx*2.25),ih=whole?H:Math.min(H,ry*2.34);
    const ox=whole?0:mix(cx-iw/2,0,smooth(228,535,rx));
    const oy=whole?0:mix(cy-ih*.5,0,smooth(315,685,ry));
    ctx.drawImage(world,ox,oy,iw,ih);
    // A veil of violet mist separates the still, recessed view from the red shaft.
    ctx.fillStyle='rgba(46,28,101,'+(.76*(1-heat))+')';ctx.fillRect(0,0,W,H);
    if(heat<.99) {
      ctx.save();ctx.globalAlpha=1-heat;
      gradient(ctx,cx-18,cy+34,Math.max(rx,ry),[[0,"rgba(167,133,239,.37)"],[.52,"rgba(130,93,220,.22)"],[1,"rgba(180,147,255,.60)"]]);
      ctx.restore();
    }
    if(!whole){
      ctx.restore();
      ctx.strokeStyle="#fffcff";ctx.lineWidth=2.75*s.rift;ctx.stroke();
      for(const [a,b,c,d] of sparks) {
        const spread=4+b*b*24+4*Math.sin(t*.92+a*6);
        const r=radius(a),px=cx+(rx*r+spread)*Math.cos(a),py=cy+(ry*r+spread)*Math.sin(a);
        ctx.fillStyle='rgba(226,214,255,'+(s.rift*(.15+c*.59))+')';ctx.fillRect(px,py,.55+1.4*d,.55+1.4*d);
      }
    }
    ctx.restore();
  }
  function debris(c,s,p,near) {
    if(s.release<.002)return;
    c.save();
    for(let i=0;i<chips.length;i++) {
      const d=chips[i];if((d.z>.46)!==near)continue;
      const pull=smooth(2.20+d.delay,4.76+d.delay,s.t)*(1-smooth(11.23+d.delay*.18,11.87+d.delay*.18,s.t));
      if(pull<=.0001)continue;
      const sx=Math.cos(d.a)*p.scale*.82*d.r,sy=Math.sin(d.a)*p.scale*1.02*d.r;
      const free=pull*pull;
      const dx=mix(sx,d.endX,pull)+Math.sin(pull*Math.PI+d.b)*pull*(1-pull)*64+free*Math.sin(s.t*d.speed+d.b)*13;
      const dy=mix(sy,d.endY,pull)+Math.sin(pull*Math.PI)*(-42*d.r)+free*Math.cos(s.t*d.speed*.8+d.b)*18;
      const depth=365+d.z*670;
      if(s.z>depth+75&&s.t<11.03)continue;
      const zoom=mix(depth/Math.max(52,depth-s.z),1,smooth(11.04,11.67,s.t));
      const x=p.x+dx*zoom,y=p.y+dy*zoom,sz=d.size*zoom*pull;
      if(x< -sz||x>W+sz||y< -sz||y>H+sz)continue;
      const theta=d.a+free*(s.t*d.speed*.40+d.b);
      const pts=d.verts.map((r,k)=>[x+Math.cos(theta+k*TAU/6)*sz*r,y+Math.sin(theta+k*TAU/6)*sz*r*1.36]);
      path(c,pts);c.fillStyle='rgba(125,121,157,'+(.64*pull)+')';c.fill();
      for(let k=0;k<6;k++){
        path(c,[[x-sz*.19,y-sz*.27],pts[k],pts[(k+1)%6]]);
        c.fillStyle=['rgba(204,207,240,.62)','rgba(68,64,100,.68)','rgba(136,136,180,.68)','rgba(98,92,141,.72)','rgba(188,186,218,.59)','rgba(75,70,102,.57)'][k];
        c.fill();
      }
      path(c,pts);c.lineWidth=.55;c.strokeStyle="rgba(201,202,233,.46)";c.stroke();
    }
    c.restore();
  }
  function annotation(s,p) {
    const alpha=(1-smooth(2.26,3.32,s.t))+smooth(11.59,12,s.t);
    if(alpha<.01)return;
    ink.save();ink.globalAlpha=alpha*.74;ink.lineWidth=.65;ink.strokeStyle="#6c6b63";
    const x=p.x+p.scale*.61,y=p.y+p.scale*.95;
    ink.beginPath();ink.arc(x,y,2.3,0,TAU);ink.stroke();
    ink.beginPath();ink.moveTo(x+2,y+2);ink.lineTo(408,665);ink.lineTo(481,665);ink.stroke();
    ink.fillStyle="#25251f";ink.font="8.3px Menlo,Consolas,monospace";
    ink.fillText("n  =  1.310",409,659);
    ink.restore();
  }
  function showUI(s) {
    if(shown!==s.phase){
      shown=s.phase;const values=ui[shown];
      for(const [i,id] of ["phase-label","field-label","phase-name","formation"].entries())el(id).textContent=values[i];
      el("action").firstChild.nodeValue=values[4]+" ";
      el("touch").setAttribute("aria-label",values[4]);
      el("note-key").textContent=shown===2?"DEPTH":"FORMATION";
      el("wake").setAttribute("aria-pressed",String(shown===0));el("dream").setAttribute("aria-pressed",String(shown!==0));
    }
    if(shown===2)el("formation").textContent=(s.z/H).toFixed(1)+" / 15 screens";
    const v=Math.round(mix(18,242,s.night));
    stage.style.setProperty("--ink",'rgb('+v+','+v+','+v+')');
    stage.style.setProperty("--inverse",s.night>.5?"#171426":"#eceae4");
    stage.style.setProperty("--rule",'rgba('+v+','+v+','+v+',.29)');
    let fade=1;
    for(const cut of [3.70,7.90,11.24,11.57])fade=Math.min(fade,smooth(0,.175,Math.abs(s.t-cut)));
    stage.querySelector(".caption").style.opacity=fade;
    stage.querySelector(".notes").style.opacity=.4+.6*fade;
    el("time").textContent=s.t.toFixed(1).padStart(4,"0")+" / 12 s";
    el("needle").style.left=(s.t/DURATION*100)+"%";
  }
  function draw(t) {
    current=t;const s=stateAt(t),p=pose(s);
    ctx.setTransform(back.width/W,0,0,back.height/H,0,0);
    ink.setTransform(front.width/W,0,0,front.height/H,0,0);
    ink.clearRect(0,0,W,H);
    paper(s,p);if(s.night>.001)nightSky(s,p);
    portal(s);debris(ctx,s,p,false);
    const pieces=piecesAt(s,p);
    if(optics)optics(back,pieces,s);else PlateOptics.fallback(ink,back,pieces,s);
    orbit(ink,s,p,true);debris(ink,s,p,true);annotation(s,p);
    ink.save();ink.globalAlpha=.33+s.night*.16;ink.fillStyle=grainPattern;ink.fillRect(0,0,W,H);ink.restore();
    showUI(s);
  }
  function clockAt(ms) {
    if(bridge){
      const k=clamp((ms-bridge.ms)/bridge.length);
      const age=(ms-bridge.ms)/1000;
      const value=bridge.from+age+(bridge.to-bridge.from-bridge.length/1000)*smooth(0,1,k);
      if(k>=1){offset=value;start=ms;bridge=null;}
      return value;
    }
    return offset+Math.max(0,ms-start)/1000;
  }
  function aim(target,len) {
    if(fixed)return;
    const ms=performance.now(),at=clockAt(ms);
    let to=at-at%DURATION+target;
    if(to<=at)to+=DURATION;
    bridge={from:at,to,ms,length:Math.min(len,(to-at)*1000)};
  }
  function interact() {
    if(current<3.70||current>=11.57)aim(5.80,1600);
    else if(current<7.90)aim(8.52,1500);
    else aim(12.03,1280);
  }
  el("touch").addEventListener("click",interact);el("action").addEventListener("click",interact);
  el("dream").addEventListener("click",()=>{if(shown===0)aim(5.80,1600);else if(shown===1)aim(8.52,1500);});
  el("wake").addEventListener("click",()=>{if(shown!==0)aim(12.03,1280);});
  stage.addEventListener("pointermove",e=>{
    if(fixed||e.pointerType!=="mouse")return;
    const r=stage.getBoundingClientRect();
    pointerX=2*(e.clientX-r.left)/r.width-1;pointerY=2*(e.clientY-r.top)/r.height-1;
  });
  stage.addEventListener("pointerleave",()=>{pointerX=0;pointerY=0;});
  function frame(ms) {
    mouseX+=(pointerX-mouseX)*.065;mouseY+=(pointerY-mouseY)*.065;
    // Every pose is analytic. A stationary plate can skip the virtual clock's
    // intermediate draws while seek.js or motion.js advances to the same pose.
    if(!fixed||ms>=stillAt*1000)draw(clockAt(ms)%DURATION);
    requestAnimationFrame(frame);
  }
  draw(fixed?stillAt%DURATION:0);requestAnimationFrame(frame);
})();
