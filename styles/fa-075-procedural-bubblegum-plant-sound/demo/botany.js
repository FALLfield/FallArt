'use strict';
const Botany = (() => {
  const {W,H,D,TAU,layer,paste,path,oval,glow,line,random,noise,sat,mix,smooth,blurred,pixels}=Atelier;
  const {sin,cos,abs,min,max,sqrt,exp,pow,PI}=Math;
  const bell=x=>exp(-x*x);

  // Offset, semi-axes, resting roll, warmth, bend. These are individual inflated
  // folds, not copies of a single outer contour. The last three roll over the bud.
  const lobes=[
    [-91,-129,106,107,-.44,.18,-.15],
    [115,-109,118,105,.69,.39,.14],
    [-175,86,112,114,-.7,.12,.12],
    [29,141,126,96,.16,.12,-.18],
    [211,18,90,118,.29,.65,-.24],
    [5,-156,119,95,.14,.68,.23],
    [-205,-33,100,117,-.31,.08,-.26],
    [153,116,96,92,.95,.45,.13],
    [-93,132,112,91,.43,.47,.27],
    [131,-61,91,123,.72,.19,-.30],
    [-94,-78,115,98,-.62,.35,-.21],
    [52,56,114,110,.72,.16,.31],
    [-82,48,120,89,.80,.72,.31],
    [21,-63,101,78,.32,.85,.29],
    [2,26,70,65,-.56,1,-.26]
  ];
  function sweet(id) {
    const [x,y,rx,ry,rot,warm,bend]=lobes[id];
    const w=Math.ceil(rx*2.95), h=Math.ceil(ry*2.96), c=layer(w,h,1.55);
    const rand=random(2041+id*7), phase=rand()*TAU, side=id%2===0?1:-1;
    const raw=c.createImageData(c.canvas.width,c.canvas.height), data=raw.data;
    const nx=raw.width, ny=raw.height;
    const sheen=layer(w,h,c.d), reflection=sheen.createImageData(nx,ny);
    const thick=new Float32Array(nx*ny), edge=new Float32Array(nx*ny);
    const fold=new Float32Array(nx*ny), grain=new Float32Array(nx*ny);
    const puff=.89+rand()*.19, cr=cos(rot),sr=sin(rot);
    const lipY=(.49+rand()*.29)*(id%3===0?-1:1), lipX=(rand()-.5)*.69;
    const notchX=(.1+rand()*.44)*side, notchY=lipY<0?.75:-.74;
    const lipDepth=id>10?.145:.058+rand()*.065;
    for(let j=0;j<ny;j++)for (let i=0;i<nx;i++){
      const k=i+j*nx;
      const u=(i/c.d-w/2)/rx, v=(j/c.d-h/2)/ry;
      const a=u*(1+.083*side*v)+.039*sin(v*5+phase)+.066*side;
      const b=v+bend*(u*u-.3)+.052*sin(3.2*u-phase);
      const fu=(a-notchX), fv=b-notchY;
      const furrow=bell((fu+side*.22*fv)/(.045+abs(fv)*.19))*bell((fv-.14*Math.sign(notchY))/.31);
      const uneven=.023*sin(6*a+2*b+phase)*sin(3*b-4*a)+.014*sin(11*b-a+phase)+.006*sin(18*a+8*b);
      const rr=a*a+b*b-.5*a*a*b*b+uneven+.09*furrow;
      if(rr>=1)continue;
      // A soft pinched valley, a raised seam and a shorter finger crease.
      const s=a-lipX, t=b-lipY*(1-.72*s*s)-side*.18*s;
      const pin=bell((s+.08*side)/.46);
      const seam=pin*(bell(t/(.057+.093*abs(s)))-.45*bell((t+.115*Math.sign(lipY))/.086));
      const wrinkle=bell((a+.61*side+.17*b+.29*b*b)/.032)*bell((b+.27)/.22);
      const gum=pow(1-rr,.48);
      const dim=seam*lipDepth+furrow*.096+wrinkle*.023;
      thick[k]=gum*(1.018+.025*sin(6*a+phase)*cos(4*b)-dim)+.035*gum*(a-.5*b);
      fold[k]=dim;
      edge[k]=sat((1-rr)*rx*c.d*.56);
      grain[k]=noise(i*.044,j*.044)+.4*noise(i*.13,j*.13);
    }
    const R=min(rx,ry)*puff, dz=.5*c.d*R;
    for(let j=1;j<ny-1;j++)for (let i=1;i<nx-1;i++){
      const k=i+j*nx,g=thick[k];
      if(!g)continue;
      const u=(i/c.d-w/2)/rx, v=(j/c.d-h/2)/ry;
      const a=(thick[k-1]-thick[k+1])*dz+.012*grain[k], b=(thick[k-nx]-thick[k+nx])*dz;
      const norm=1/sqrt(a*a+b*b+1);
      const X=(a*cr-b*sr)*norm, Y=(b*cr+a*sr)*norm, Z=norm;
      const nl=-.67*X-.56*Y+.49*Z;
      const xw=u*cr-v*sr, yw=u*sr+v*cr;
      const broad=smooth(-.83,1,nl*.65+(.33-.7*xw-.58*yw)*.35);
      const transmit=pow(sat(1-g),1.48);
      const apricot=warm*(.29+.71*broad)+transmit*(.67+.33*warm);
      const bounce=bell((yw-.66)/.32)*bell((xw-.14)/.8);
      const milk=bell((xw+.38)/.59)*bell((yw+.42)/.72);
      const occlusion=max(0,fold[k])*147+((id<5)?11:0);
      // Two panes and a narrow strip of reflected sky in the sticky skin.
      const sx=X+.39, sy=Y+.46;
      const px=sx*.95-sy*.31,py=sy*.95+sx*.31;
      const pane=(1-smooth(.044,.172,abs(px)))*(1-smooth(.092,.251,abs(py)));
      const glint=bell((px+.046)/.037)*bell((py+.053)/.119);
      let shine=24*bell(px/.28)*bell(py/.30)*smooth(.06,.57,Z);
      const polish=(25*pane+42*glint+13*bell((px-.085)/.023)*bell(py/.092))
        *smooth(.47,.68,Z)*smooth(.37,.62,g);
      if(polish>.5) {
        reflection.data[k*4]=249;
        reflection.data[k*4+1]=252;
        reflection.data[k*4+2]=255;
        reflection.data[k*4+3]=polish;
      }
      shine+=18*bell((Y+.8+.11*X)/.058)*bell((X-.09)/.49)*Z;
      shine+=22*bell((X-.83)/.081)*bell((Y+.12)/.48)*Z;
      shine+=36*pow(1-Z,3)*sat(.64-.36*Y-.24*X);
      const fleck=(rand()+rand()-1)*3.9+grain[k]*2.65;
      const soft=shine+fleck-occlusion;
      const m=4*k;
      data[m]=188+66*broad+23*transmit+16*bounce+8*milk+7*apricot+soft*.74;
      data[m+1]=59+97*broad+67*apricot+18*milk+19*bounce+soft;
      data[m+2]=65+95*broad+18*apricot+25*milk+13*bounce+18*(1-warm)+soft*1.09;
      data[m+3]=(238+17*sat(g*3))*edge[k];
    }
    c.putImageData(raw,0,0);
    sheen.putImageData(reflection,0,0);
    c.save(); c.globalCompositeOperation='source-atop';
    for(let j=0;j<92;j++) {
      const u=w/2+(rand()-.5)*rx*2, v=h/2+(rand()-.5)*ry*1.92;
      const s=.15+rand()**5*1.18;
      oval(c,u,v,s,.85*s,'#99302e1a');
      oval(c,u-.1,v+.56*s,s*.77,.4*s,'#fff1cb68');
    }
    c.restore();
    const mask=layer(w,h,.64);
    paste(mask,c);
    mask.globalCompositeOperation='source-in';
    mask.fillStyle='#6f1c26'; mask.fillRect(0,0,w,h);
    const shadow=blurred(mask,10);
    return {x,y,rx,ry,rot,w,h,skin:c,shadow,sheen};
  }

  // A leaf is a folded sheet. Rib, secondary veins and toothed margin share
  // material coordinates, including where the underside turns back at the tip.
  function blade(id) {
    const rand=random(214+id*551), c=layer(236,198,1.45);
    const raw=c.createImageData(c.canvas.width,c.canvas.height), data=raw.data;
    const fall=25+rand()*46, arch=26+rand()*15, width=31+rand()*14;
    const phase=rand()*TAU, turn=.68+rand()*.22, dir=id%2?1:-1;
    const depth=[.52,.84,.62,1,.74,.59,1,.88,.69,1,.55,.86][id];
    const left=[0,2,5,8,9,11].includes(id);
    function mid(t) {
      return 85+fall*t*t-arch*sin(PI*t)+5*t*sin(t*8+phase);
    }
    for(let i=0;i<raw.width;i++) {
      const t=(i/c.d-7)/220;
      if(t<0||t>1) continue;
      const ridge=mid(t), curl=smooth(turn,1,t);
      const scallop=(t*35+sin(8*t))%1;
      const span=width*pow(max(0,sin(PI*pow(t,.83))),.87)*(1+.051*sin(t*15+phase)+.036*scallop)*(1-.45*curl);
      for(let j=0;j<raw.height;j++){
        const k=(j*raw.width+i)*4;
        const y=j/c.d-ridge;
        const s=y<0?-1:1;
        const fold=sin(t*6+phase);
        const v=abs(y)/(span*(1+s*(.28*fold+.37*dir*curl))+.001);
        if(v>=1)continue;
        const veinCoord=(t-.176*v-.035*v*v)*10.8+(s>0?.37:0);
        const h=veinCoord-Math.round(veinCoord);
        const vein=bell(h/(.022+.024*(1-v)))*(1-v*.85);
        const fine=sin(h*19+v*28)*sin(v*43+6*t);
        const ripple=cos(h*6.28)*(1-v*.7);
        const tilt=.56*sin(5*t+phase+v*.46)+.44*cos(v*4.2+t*2.36);
        const key=.31+.42*(s<0?1:0)+.14*tilt+.16*fold+(left?.1:-.05);
        const sheen=bell((v-.39-.15*fold)/.25)*bell((t-.45)/.38)*(s<0?1:.16);
        const paper=noise(i*.09,j*.09)*4+noise(i*.32,j*.32)*4+(rand()+rand()-1)*9;
        const val=depth*(key*65+12*ripple+fine*3.3+vein*39+sheen*30)*(.69+.31*sin(PI*t));
        const underside=smooth(.88-.54*curl,.98,v)*curl*(s===dir?.92:.25);
        const rim=pow(v,9)*depth*(s<0?29:14);
        const cell=val+paper+rim+underside*56;
        data[k]=9+cell*.78+depth*5;
        data[k+1]=25+cell+depth*23;
        data[k+2]=10+cell*.42+depth*7+sheen*6+underside*10;
        data[k+3]=255*sat((1-v)*span*1.7);
      }
    }
    c.putImageData(raw,0,0);
    c.lineCap='round';
    for(let i=0;i<60;i++){
      const t=i/60, t2=(i+1)/60;
      const p=new Path2D();
      p.moveTo(7+220*t,mid(t)); p.lineTo(7+220*t2,mid(t2));
      path(c,p,'#101f0d66',5.2*(1-t)+.44);
      path(c,p,depth>.7?'#bfd3789c':'#97a9588c',2.6*(1-t)+.35);
    }
    return c;
  }
  function grow() {
    const petals=lobes.map((_,i)=>sweet(i));
    const leaves=Array.from({length:12},(_,i)=>blade(i));
    const bloom=layer(808,712);
    function crown(c,t,p,getPose) {
      bloom.clearRect(0,0,bloom.w,bloom.h);
      for(let i=0;i<petals.length;i++) {
        const a=petals[i], {x,y,w,h,rot,skin,shadow,sheen}=a;
        const f=i*2.39996;
        const lag=.021+.016*(1+cos(f))+(y+165)*.00012;
        const q=getPose(t-lag);
        const flare=p.open*(.6+.4*sin(f))+.026*sin(t*TAU*.5+f);
        const dx=(q.x-p.x)*.22,dy=(q.y-p.y)*.21;
        const offx=x*(1+flare)+dx+sin(f+.8)*p.strain*5;
        const offy=y*(1+flare*.55)+dy+sin(f+t*TAU*.75)*p.strain*4;
        bloom.save(); bloom.translate(404+offx,356+offy);
        bloom.rotate(rot+flare*.66*sin(f)+dx*.004+p.strain*.031*sin(f+t*TAU*2));
        bloom.scale(1-.21*flare+.018*sin(t*TAU/3+f),1+.25*flare+.012*cos(t*TAU/3+f));
        bloom.globalCompositeOperation='source-atop';
        bloom.globalAlpha=.55;
        paste(bloom,shadow,9-w*.52,15-h*.521,w*1.04,h*1.042);
        bloom.globalAlpha=.35;
        paste(bloom,shadow,4-w*.5,5-h*.5);
        bloom.globalAlpha=1; bloom.globalCompositeOperation='source-over';
        paste(bloom,skin,-w/2,-h/2);
        // The bright window slides over the skin as the normal turns.
        const drift=-p.roll*21+flare*15;
        const rise=p.roll*20+8*(p.tall-1);
        bloom.globalCompositeOperation='lighter';
        paste(bloom,sheen,-w/2+drift*cos(rot)+rise*sin(rot),-h/2+rise*cos(rot)-drift*sin(rot));
        bloom.restore();
      }
      bloom.globalCompositeOperation='source-atop';
      glow(bloom,230,189,342,285,'rgba(255,242,216,'+(.09+.085*p.strain)+')');
      glow(bloom,461,566,304,165,'#9b263331');
      bloom.globalCompositeOperation='source-over';
      c.save(); c.translate(p.x,p.y); c.rotate(p.roll); c.scale(p.wide,p.tall);
      paste(c,bloom,-404,-356); c.restore();
    }
    return {crown, leaves};
  }
  return {grow};
})();
