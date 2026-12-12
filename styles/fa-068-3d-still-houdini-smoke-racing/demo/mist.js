"use strict";
// Periodic turbulent potential. Advect its large billows and small ridges at different velocities.
const potential=(()=>{
  const field=new Float32Array(512*512),r=randomStream(4028);
  for(let size=64;size>=1;size/=2){
    const n=512/size,amp=pow(size/64,.75),lattice=Float32Array.from({length:n*n},()=>2*r()-1);
    for(let y=0;y<512;y++){
      const j=y/size|0, y0=j*n,y1=(j+1)%n*n;
      let fy=y/size-j;fy*=fy*(3-2*fy);
      for(let x=0;x<512;x++){
        const i=x/size|0,k=(i+1)%n;
        let fx=x/size-i;fx*=fx*(3-2*fx);
        const a=lattice[y0+i]*(1-fx)+lattice[y0+k]*fx,b=lattice[y1+i]*(1-fx)+lattice[y1+k]*fx;
        field[y*512+x]+=amp*(a+fy*(b-a));
      }
    }
  }
  return field;
})();
function noise(x,y){
  x+=8192;y+=8192;
  const i=x|0,j=y|0,ix=i&511,iy=(j&511)<<9,k=(i+1)&511,l=((j+1)&511)<<9;
  const u=x-i,v=y-j;
  return (potential[iy+ix]*(1-u)+potential[iy+k]*u)*(1-v)+(potential[l+ix]*(1-u)+potential[l+k]*u)*v;
}
const sw=still?864:243,sh=sw*16/9,step=W/sw;
const vapor=sheet(sw,sh),vc=vapor.getContext('2d'),im=vc.createImageData(sw,sh);
const heightMap=new Float32Array(sw*sh);
function plume(t,shot){
  const d=im.data,h=heightMap;
  const speed=shot===0?185:shot===1?154:102;
  for(let j=0,p=0;j<sh;j++){
    let y=step*j;
    let cx,rx,density,roll;
    if(shot===0){
      // Slipstream doubles back below the front axle.
      roll=sin(y*.009-t*2.7);
      cx=386+.202*y+34*roll;
      rx=228+48*cos(y*.011-t*1.9)+80*smooth(630,1000,y);
      density=.97-.57*smooth(1360,1750,y)-.33*smooth(250,-90,y);
    }else if(shot===1){
      cx=822-.24*y;rx=410+.17*y;density=1.08*smooth(-170,450,y);roll=sin(y*.007+t);
    }else{
      cx=710-.18*y;rx=440+.3*y;density=1.17*smooth(-90,550,y);roll=sin(y*.004-t*2.6);
    }
    const off=y-speed*t,oy=(off+280+4800)%480-240;
    const strength=1.22*(1-oy*oy/57600);
    for(let i=0;i<sw;i++,p++){
      let x=step*i;
      const a=noise(x*.25+t*24,off*.23),b=noise(-off*.34,x*.29+t*19+111);
      // Counter-rotating eddies break up the sheet on the outside of the bend.
      const ox=x-cx-81,spin=strength/(1+.000091*(ox*ox+oy*oy));
      const dx=x+62*a+32*roll-oy*spin,dy=off+66*b+ox*spin;
      const f=noise((dx+dy*.21)*.57-t*9,dy*.56-t*16);
      const q=noise(dy*.9+43,dx*.82+f*11+t*12);
      const X=dx+f*19+q*5,Y=dy+q*20-f*4;
      const lumps=noise(X*1.46+t*49,Y*1.53);
      const ridges=noise((X-Y*.2)*2.63+9*lumps,Y*2.99+10*f);
      const grainy=noise(Y*6.51+q*13,X*6.42+2*ridges+t*55);
      const edge=(x-cx+a*73+f*28+lumps*13+grainy*6)/rx;
      const mass=density-1.15*edge*edge +.21*b+.192*f+.135*q;
      h[p]=mass+.17*lumps+.106*(.48-abs(ridges))+.031*grainy;
    }
  }
  // Four distances toward the softbox approximate occlusion at different fold sizes.
  const sm=max(1,Math.round(2/step)),m=Math.round(7/step),l=Math.round(22/step),xl=Math.round(56/step);
  const rand=randomStream(552);
  for(let j=0,p=0;j<sh;j++){
    const y=j*step,fall=shot===0?.78+.22*smooth(12,560,y):.95;
    for(let i=0;i<sw;i++,p++){
      let v=h[p],k=p*4;
      if(v<-.24){d[k+3]=0;continue}
      const fine=v-h[p-min(j,sm)*sw+min(sw-1-i,sm)];
      const mid=v-h[p-min(j,m)*sw+min(sw-1-i,m)];
      const wide=v-h[p-min(j,l)*sw+min(sw-1-i,l)];
      const far=v-h[p-min(j,xl)*sw+min(sw-1-i,xl)];
      const shade=(shot===0?.45:.64)+.28*fine+.4*mid+.48*wide+.34*far+.135*v;
      const value=fall*(31+(shot===0?209:222)*sat(shade))+(rand()-.5)*11;
      d[k]=value*.99;d[k+1]=value*1.008;d[k+2]=value*1.015+2;
      d[k+3]=255*(.28*smooth(-.22,.34,v)+.72*smooth(.05,.61,v));
    }
  }
  vc.putImageData(im,0,0);
}
function wash(amount,blur=0,x=0,y=0,s=1){
  opacity(amount);
  if(blur)c.filter='blur('+blur+'px)';
  c.drawImage(vapor,x,y,W*s,H*s);end();
}
function spray(t) {
  const r=randomStream(989);
  opacity(.69,'screen');
  for(let k=0;k<(still?13500:4200);k++) {
    let x0=r()*940,y0=r()*1600,phase=(y0+t*226+1600)%1600;
    let x=x0+22*sin(t*2+x0*.06+y0*.1),y=phase;
    // Sample before culling so visibility changes do not shuffle subsequent particles.
    const radius=.22+pow(r(),5)*1.95,opacityK=.12+r()*.64,stretch=1+r()*.83;
    if(x<=330||x>=W)continue;
    const f=heightMap[(y/step|0)*sw+(x/step|0)];
    if(f>-.24 && f<.58){
      c.globalAlpha=opacityK*sat(1-abs(f-.15)*2.45);
      el(x,y,radius,radius*stretch,'#f0f6f5',-.58);
    }
  }end();
}
const veil=sheet(sw,sh),vh=veil.getContext('2d');
function crossMist(x,y,rx,ry,alpha,dx,dy,blur=0){
  vh.setTransform(sw/W,0,0,sw/W,0,0);vh.clearRect(0,0,W,H);
  vh.drawImage(vapor,dx,dy,W,H);
  vh.save();vh.translate(x,y);vh.scale(rx,ry);
  vh.globalCompositeOperation='destination-in';
  vh.fillStyle=ramp(vh.createRadialGradient(0,0,0,0,0,1),['#fff','#ffffff79','#fff0']);
  vh.fillRect(-10,-10,20,20);vh.restore();
  opacity(alpha);if(blur)c.filter='blur('+blur+'px)';
  c.drawImage(veil,0,0,W,H);end();
}
