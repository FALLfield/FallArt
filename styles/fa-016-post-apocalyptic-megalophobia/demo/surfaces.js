"use strict";

// One periodic, band-limited noise tile. All surface coordinates are in metres.
const FIELD_SIZE=1024, FIELD_MASK=FIELD_SIZE-1;
const rockNoise=new Float32Array(FIELD_SIZE*FIELD_SIZE);
const randomGrid=new Float32Array(256*256);
{
  const r=randomStream(16073);
  for(let i=0;i<randomGrid.length;i++) randomGrid[i]=r()*2-1;
  let weight=.52;
  for(let cells=16;cells<=1024;cells*=2) {
    const step=FIELD_SIZE/cells, mask=cells-1;
    const values=new Float32Array(cells*cells);
    for(let i=0;i<values.length;i++)values[i]=r()*2-1;
    for(let y=0;y<FIELD_SIZE;y++){
      const gy=Math.floor(y/step), fy=(y%step)/step, sy=fy*fy*(3-2*fy);
      const row=gy*cells,next=((gy+1)&mask)*cells;
      for(let x=0;x<FIELD_SIZE;x++){
        const gx=Math.floor(x/step), j=(gx+1)&mask, fx=(x%step)/step, sx=fx*fx*(3-2*fx);
        rockNoise[y*FIELD_SIZE+x]+=weight*mix(mix(values[row+gx],values[row+j],sx),mix(values[next+gx],values[next+j],sx),sy);
      }
    }
    weight*=.54;
  }
}
function field(u,v) {
  const x=u*64, y=v*64, i=Math.floor(x),j=Math.floor(y);
  const a=i&FIELD_MASK, b=(i+1)&FIELD_MASK, row=(j&FIELD_MASK)*FIELD_SIZE, next=((j+1)&FIELD_MASK)*FIELD_SIZE;
  return mix(mix(rockNoise[row+a],rockNoise[row+b],x-i),mix(rockNoise[next+a],rockNoise[next+b],x-i),y-j);
}
function grain(u,v) {return randomGrid[(Math.floor(u)&255)+((Math.floor(v)&255)<<8)];}
const fract=x=>x-Math.floor(x);
function seam(v) {const f=fract(v);return Math.min(f,1-f);}
const pigments={
  skin:[105,105,97], concrete:[132,130,119], fracture:[133,127,114], lime:[180,179,165],
  brick:[111,102,90], whitebrick:[164,164,150], darkbrick:[98,92,80],
  street:[107,105,93], floor:[128,126,114], soot:[54,56,52],
  rust:[107,81,70], pipe:[93,91,80], flange:[116,99,88], cut:[145,126,101],
  bore:[52,48,39], iron:[70,72,66], wire:[52,52,47], zinc:[133,136,126],
  pane:[106,117,111], milkglass:[212,214,202], dark:[38,42,39],
  wood:[106,100,83], cloth:[49,51,47], boot:[34,35,33], chalk:[182,178,158]
};
const swatch=[0,0,0];
function surface(tri,x,y,z,nx,ny,nz,foot,scene) {
  const mat=tri.material, base=pigments[mat];
  const flat=Math.abs(ny)>.76;
  const u=flat?x:(Math.abs(nx)>Math.abs(nz)?z:x);
  const v=flat?z:y;
  const broad=field(u*.26+12.1,v*.26-3.2);
  const body=field(u*1.22+.75,v*1.22);
  const grit=field(u*10.1,v*10.1+5.9);
  const micro=grain(u*157,v*157)*clamp(1-foot*14);
  const run=field(u*3.7+1.7,v*.126+.8);
  let value=body*13+grit*10+micro*3, warm=0;
  if(mat==="skin" || mat==="concrete" || mat==="lime" || mat==="fracture") {
    const worn=body*.59+broad*.85+grit*.27+micro*.055;
    const peeling=clamp((worn-(mat==="skin"?.10:-.17))*16);
    value+=broad*38+grit*13+micro*5;
    if(mat==="skin"){
      // The old finishing coat survives in islands above a mineral tide line.
      const tide=5.9+broad*2.9+body*.85;
      const salt=clamp((tide-y)*1.15+.38);
      value+=peeling*(33+45*salt)-15+salt*12;
      const lip=1-clamp(Math.abs(worn-.10)*28);
      value-=lip*17;
      if(scene===0 && !flat){
        const joint=seam((x+6.58+.026*body)/3.09)*3.09;
        const fall=12.39-y,thread=field(x*24+body*.32,y*.23);
        const reach=2.81+field(x*.78,1.4)*2.05;
        const leak=clamp(1-joint/(.255+.05*run))*clamp(fall*4)*clamp((reach-fall)*1.08);
        value-=leak*(19+16*thread);
        const sillScar=clamp(1-Math.abs(y-3.08-.014*body)/.026)*clamp((body+grit*.4+.26)*3.5);
        value+=25*sillScar;
        const wetEdge=clamp((.24+body*.14-y)*12);
        value+=wetEdge*21;
      }
    }else if(mat==="lime")value+=peeling*12-(1-peeling)*36;
    else if(mat==="fracture")value+=grain(u*43,v*43)*20+grit*21;
    else value+=peeling*17-11;
    if(!flat){
      const wash=clamp((run+.20*broad-.14)*2.7);
      value-=wash*(16+9*clamp(y/10));
      warm+=wash*3;
      const board=seam((v+.008*body)/1.12)*1.12;
      const vert=seam((u+.011*body)/3.12)*3.12;
      value-=clamp(1-Math.min(board,vert)/(.009+foot*.28))*18;
      const hx=seam((u+.21)/1.56)*1.56, hy=seam((v+.28)/1.12)*1.12;
      const tie=Math.hypot(hx,hy);
      value-=clamp((.027-tie)/(.01+foot))*28;
      // Fine oxide trails originate at water pockets under the form ties.
      const below=fract((-v-.28)/1.12);
      warm+=clamp(1-hx/.025)*clamp(1-below/.46)*7;
      value-=clamp(1-hx/.022)*clamp(1-below/.5)*8;
      value-=clamp((1.5-y)*.64+body*.5)*21;
    }
  }else if(mat==="whitebrick" || mat==="brick" || mat==="darkbrick") {
    const h=mat==="darkbrick"?.102:.095, w=mat==="darkbrick"?.32:.298;
    const vv=v+.013*body+.003*grit;
    const row=Math.floor(vv/h);
    const uu=u+.5*w*(row&1)+.012*grain(3,row);
    const joint=Math.min(seam(uu/w)*w,seam(vv/h)*h);
    const mortar=clamp((.010+.003*grit-joint)/(.004+foot*.48)+.35);
    const fired=grain(Math.floor(uu/w),row);
    const skin=clamp((broad*.79+body*.4+grit*.22-.05)*9);
    value+=broad*25+fired*17+micro*4;
    if(mat==="whitebrick")value+=16-skin*(42+fired*9)-mortar*14;
    else {value+=mortar*(26-fired*12);warm+=fired*4;}
    value-=clamp(1-Math.abs(joint-.014)/(.005+foot*.16))*9;
    value+=run*12-clamp((1.4-y)*.7+body*.6)*32;
  }else if(mat==="street" || mat==="floor"){
    value+=broad*30+body*12+grit*16+micro*4;
    if(mat==="street"){
      const row=Math.floor((v+body*.012)/.27);
      const uu=u+(row&1)*.219+.01*body;
      const joint=Math.min(seam(uu/.438)*.438,seam((v+body*.015)/.27)*.27);
      const cobble=clamp((broad+.48*body+.3*grit+.12)*6);
      value+=cobble*(14+grain(uu/.438,row)*13-clamp((.024-joint)*70)*39);
      const puddle=clamp((-broad-body*.32-.36)*18);
      value+=puddle*(14+field(u*.35,v*9)*5)-clamp((Math.abs(x)-2.8)*.65)*19;
    }else{
      value-=clamp(1-Math.min(seam(x/4)*4,seam(z/4.8)*4.8)/(.014+foot*.5))*24;
      value-=clamp((broad+body*.3-.11)*7)*19;
      if(scene===0){
        const dx=x-2.05,dz=z-21.34;
        value-=25*Math.exp(-dx*dx*6-dz*dz*5);
        value-=13*Math.exp(-Math.max(0,23-z)*2);
      }
    }
  }else if(["pipe","flange","cut","rust","iron","zinc","bore"].includes(mat)){
    // Axial streaks are continuous around cylinders; rust lifts in tightly edged scales.
    const uu=(x*.84+z*.53), vv=y+z*.14;
    const oxideNoise=field(uu*.98+3,vv*1.15)*.54+broad*.55+grit*.30+run*.20;
    const threshold=mat==="zinc"?.28:mat==="pipe"?.07:mat==="cut"?.22:-.10;
    const oxide=clamp((oxideNoise-threshold)*10);
    const edge=clamp(1-Math.abs(oxideNoise-threshold)*20);
    value+=broad*22+run*13+micro*5;
    value+=oxide*(-20+grit*33)+edge*9;
    warm+=oxide*(mat==="bore"?5:14)+Math.max(0,run)*6;
    if(mat==="rust"){value+=body*16;warm+=4;}
    if(mat==="cut" || mat==="flange") value+=Math.sin((u*.93+v*.37)*182)*1.6*clamp(1-foot*25);
    if(mat==="bore")value*=.54;
  }else if(mat==="milkglass"){
    value=clamp((v-12)/5)*-44+body*3+run*9+micro*1.5;
    const mesh=Math.min(seam((u+.27*v)*12),seam((u-.27*v)*12));
    value-=clamp(1-mesh/.08)*3;
  }else if(mat==="pane")value=broad*14+run*11+v*.6;
  else if(mat==="wood")value+=field(u*2.5,v*27)*23+broad*12;
  else if(mat==="cloth" || mat==="boot")value*=.38;
  swatch[0]=Math.max(6,(base[0]+value+warm)*tri.tone);
  swatch[1]=Math.max(6,(base[1]+value-.19*warm)*tri.tone);
  swatch[2]=Math.max(6,(base[2]+value-.84*warm)*tri.tone);
  return swatch;
}

