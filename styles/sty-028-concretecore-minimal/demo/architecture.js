"use strict";
const Architecture = (() => {
  const {scene,vertex,face,panel,box,floor,lathe,rod,card,unit}=Drawing;
  const {noise,random,clamp,mats}=Stock;
  const pi=Math.PI;
  function tunnel(){
    const lights=[-5.4,11.2,25.2,41.4,58.4,72.6];
    const radius=2.74,spring=1.52,crown=spring+radius;
    function illumination(p,n,mat){
      if(mat==="opal")return [1.3,1.24,1.1];
      const [x,y,z]=p;
      const stone=.93+.14*noise(z*.53+x*.31,y*.47);
      let red=.148,green=.151,blue=.155;
      for(let k=0;k<lights.length;k++){
        const dz=z-lights[k],height=crown-y;
        const fall=Math.exp(-Math.abs(dz)*.46);
        const distance=Math.sqrt(x*x+height*height+dz*dz+.09);
        const facing=Math.max(0,(-x*n[0]+height*n[1]-dz*n[2])/distance);
        const light=fall*(.62+.39*facing)+1.6/(.8+distance*distance);
        const warm=k%3!==2;
        red+=light*(warm?1.30:1.01);green+=light*(warm?1.16:1.02);blue+=light*(warm?.97:1.04);
      }
      const foot=.80+.2*clamp(y/.47);
      return [red*stone*foot,green*stone*foot,blue*stone*foot];
    }
    const s=scene(illumination,[[27,25,24],[48,44,39]],[78,72,63],.0006);
    const profile=[];
    for(let i=0;i<5;i++)profile.push([-radius,spring*i/5,1,0,spring*i/5]);
    for(let i=0;i<=44;i++){
      const a=pi-i*pi/44;
      profile.push([radius*Math.cos(a),spring+radius*Math.sin(a),-Math.cos(a),-Math.sin(a),spring+radius*pi*i/44]);
    }
    for(let i=1;i<=5;i++)profile.push([radius,spring*(1-i/5),-1,0,spring+radius*pi+spring*i/5]);
    function course(z0,z1,inset,steps,mat,tint){
      let prev=null;
      for(let j=0;j<=steps;j++){
        const z=z0+(z1-z0)*j/steps;
        const row=profile.map(([x,y,nx,ny,l])=>{
          const p=[x+inset*nx,y+inset*ny,z];
          return vertex(s,p,[z/6.2,l/3.7],[nx,ny,0],mat,tint);
        });
        if(prev)for(let i=0;i<row.length-1;i++){
          face(s,prev[i],prev[i+1],row[i+1],mat);face(s,prev[i],row[i+1],row[i],mat);
        }
        prev=row;
      }
    }
    course(-2,77,0,130,"basalt",1);
    for(const z of lights.slice(1)){
      course(z-.27,z-.235,.020,1,"basalt",.74);
      course(z-.24,z+.13,.032,2,"basalt",1.07);
      course(z+.13,z+.16,.026,1,"basalt",.73);
      box(s,-.23,crown-.055,z-.25,.23,crown+.016,z+.2,"black");
      box(s,-.14,crown-.105,z-.12,.14,crown-.050,z+.12,"opal");
      s.lamps.push([0,crown-.115,z-.04,1.13]);
    }
    // Parallel kerbs and a recessed drainage channel keep the low viewpoint legible.
    for(const side of [-1,1]){
      for(let z=-2;z<77;z+=2.5){
        const x=side*2.58;
        box(s,x-.14,.012,z,x+.14,.108,z+2.49,"basalt",.93);
      }
      rod(s,[side*2.683,1.35,-2],[side*2.683,1.35,77],.021,.021,"black",.96);
      for(let z=1.5;z<77;z+=2.7)
        box(s,side*2.683-.025,1.31,z,side*2.683+.025,1.39,z+.047,"metal");
    }
    const start=s.verts.length;
    floor(s,-2.59,-2,2.59,77,.008,"wet",.80,36,172);
    const wet=s.verts.slice(start).map(v=>({v,r:v.r,g:v.g,b:v.b,grain:.73+noise(v.wx*6.3,v.wz*10.1)*.5}));
    s.prepare=cam=>{
      const draws=lights.slice(1).map(z=>[cam.x*crown/(cam.y+crown),cam.z+(z-cam.z)*cam.y/(cam.y+crown),z]);
      for(const {v,r,g,b,grain} of wet){
        let spec=0;
        for(const [cx,cz,z] of draws){
          const dx=(v.wx-cx)/(.16+.012*(z-cam.z)),dz=(v.wz-cz)/(.50+.045*(z-cam.z));
          const d=dx*dx+dz*dz;
          if(d<10) spec+=1.01*grain/((1+d*1.6)*(1+d*.45));
        }
        v.r=r+spec*1.1;v.g=g+spec;v.b=b+spec*.86;
      }
    };
    panel(s,[-3,0,76.8],[3,0,76.8],[3,5,76.8],[-3,5,76.8],[0,0,-1],"concrete",[1.24,1.11,.90]);
    box(s,-.51,0,76.72,.51,1.93,76.74,"brass",.93);
    return s;
  }
  const piers=[];
  for(let z=-.6;z<114;z+=6.25)piers.push(z);
  function viaduct(){
    function shade(p,n,mat){
      const [x,y,z]=p;
      if(mat==="spray0" || mat==="spray1")return [.77,.99,.93];
      const outside=x < -3.7 || z>112;
      let light=.53+.54*Math.max(0,-.84*n[0]+.32*n[1]-.44*n[2]);
      if(n[1]>.7){
        const transverse=z-(x+2.38)*.62+.6;
        const phase=Math.abs(((transverse%6.25+9.375)%6.25)-3.125);
        const shadow=1-clamp((phase-.46)/.47);
        light=.57+.46*Math.exp(-Math.max(0,x+1.7)*.22)-.24*shadow;
        light+=.04*noise(x*.28,z*.23);
        if(x<-.12 && x>-2.9)light+=.10;
      }
      if(n[1]<-.65)light=.43+.30*Math.exp(-Math.max(0,x+2.8)*.28)+.08*noise(x*.5,z*.8);
      if(Math.abs(n[1])<.4){
        light*=.86+.14*clamp((y-.15)/.45);
        light*=.81+.19*clamp((4.84-y)/.55);
        if(x>6.5)light*=.85;
      }
      if(outside)light=Math.max(light,.9);
      return [light*.78,light*1.035,light*1.055];
    }
    const s=scene(shade,[[145,192,193],[228,245,235]],[177,209,204],.0031);
    // Terrain is a set of irregular wooded ridges visible only through the open bays.
    for(let k=0;k<3;k++){
      const x=-19-21*k;
      for(let z=-27;z<147;z+=2){
        const top=d=>1.2+noise(d*.046+4*k,k+21)*(3+k*3.1)+noise(d*.73,k+4)*.64+k*.72;
        const t=.53+noise(z*.21,k)*.29;
        panel(s,[x,-4,z],[x,-4,z+2],[x,top(z+2),z+2],[x,top(z),z],[1,0,0],"soil",[t*.80,1.54+k*.38,1.38+k*.35]);
      }
    }
    floor(s,-45,-10,21,145,-.32,"walk",.94,6,25);
    for(let z=-6.85;z<113;z+=6.25){
      const z1=z+6.25;
      // Narrow joints between pours catch a line of raking daylight.
      panel(s,[-3.46,4.94,z],[8.97,4.94,z],[8.97,4.94,z1],[-3.46,4.94,z1],[0,-1,0],"deck",1,8,3);
      panel(s,[-3.46,4.919,z],[8.97,4.919,z],[8.97,4.919,z+.036],[-3.46,4.919,z+.036],[0,-1,0],"deck",.51);
      box(s,-3.52,4.94,z,8.99,5.31,z1-.014,"cast");
      // Haunches follow the direction of the carriageway.
      panel(s,[-2.98,4.54,z],[-1.94,4.54,z],[-1.94,4.54,z1],[-2.98,4.54,z1],[0,-1,0],"cast",.88);
      panel(s,[-1.94,4.54,z],[-1.45,4.94,z],[-1.45,4.94,z1],[-1.94,4.54,z1],[.64,-.77,0],"deck");
      panel(s,[-3.49,4.92,z],[-2.98,4.54,z],[-2.98,4.54,z1],[-3.49,4.92,z1],[-.62,-.78,0],"deck");
      floor(s,-3.62,z,.06,z1,.168,"walk",1,8,12);
      box(s,.055,.015,z,.22,.166,z1-.018,"cast",1.06);
      floor(s,.22,z,8.6,z1,.012,"asphalt",1.07,14,12);
      floor(s,.53,z,.625,z1,.018,"line",.96,1,8);
      floor(s,3.97,z+.85,4.085,z+3.25,.018,"line",1,1,4);
      floor(s,7.68,z,7.77,z1,.018,"line",.75,1,8);
      box(s,8.0,.013,z,9.7,.21,z1-.02,"cast",.72);
    }
    // The first full cylinder occupies the left edge; all later ones share its formwork.
    for(let j=0;j<piers.length;j++){
      const z=piers[j];
      lathe(s,-2.42,z,[[.621,.168],[.648,.198],[.651,.34],[.65,1.0],[.65,3.99],[.65,4.37],[.68,4.57]],"cast",1.07,40);
      box(s,8.14,.21,z-.62,9.12,4.96,z+.64,"cast",1.11);
      box(s,9.95,-.05,z-3.14,10.14,4.96,z+3.14,"concrete",.36);
      if(j%3===1){
        floor(s,-1.04,z+1.2,-.67,z+1.66,.171,"metal",.57);
        for(let a=0;a<9;a++)floor(s,-1.015,z+1.23+a*.045,-.70,z+1.249+a*.045,.174,"black",.44);
      }
      if(j===1 || j===5){
        // Small maintenance stencil transfers directly to the curved form.
        for(let i=0;i<6;i++){
          const a=-2.15+i*.16,b=a+.16;
          const p=(v,y)=>[-2.42+.653*Math.cos(v),y,z+.653*Math.sin(v)];
          panel(s,p(a,1.45),p(b,1.45),p(b,1.80),p(a,1.80),[0,0,-1],"bay",.78,1,1,(u,v)=>[(i+u)/6,1-v]);
        }
      }
    }
    for(let z=-7;z<114;z+=2.6)box(s,-4.85,-.30,z,-4.77,.75,z+.105,"metal",1.18);
    box(s,-4.87,.56,-7,-4.72,.78,118,"walk",1.13);
    box(s,-4.82,.24,-7,-4.76,.31,118,"trim",1.10);
    floor(s,.21,111.9,8.7,183,.011,"asphalt",1.55,3,12);
    return s;
  }
  function courtyard(){
    function shade(p,n,mat){
      const [x,y,z]=p;
      const daylight=Math.max(0,n[0]*.62+n[1]*.67-n[2]*.39);
      let light=.49+.66*daylight+.07*Math.max(n[1],0);
      if(x< -1.45 && z<26.3){
        const recess=clamp((-x-1.45)/3.1), tier=y%3.08;
        light*=1-recess*(.25+.24*clamp(tier/2.8));
        if(n[1]<-.7)light*=.84;
      }
      if(mat==="glass"){
        if(z>28){
          const reflection=.52+.53*clamp((y-1.5)/12)+.12*noise(x*.12,y*.25);
          return [reflection*.95,reflection,reflection*1.03];
        }
        return [light*.68,light*.78,light*.81];
      }
      if(mat.startsWith("spray")||mat==="grass"){
        const sun=.80+.30*noise(x*2+y,z*2)+.07*y/4;
        return [sun*1.01,sun,sun*.94];
      }
      light*=.97+.05*noise(x*.84+15*Number(n[2]),z*.8+y*.09);
      return [light*1.025,light*1.006,light*.99];
    }
    const s=scene(shade,[[177,197,205],[221,225,218]],[211,217,211],.0023);
    s.shadowCards=[];
    // An office elevation beyond the courtyard. Curtains sit behind metal mullions.
    box(s,-16,-.03,32.23,22,23.8,32.85,"concrete",.91);
    for(let floorNo=0;floorNo<7;floorNo++){
      const y=.15+floorNo*3.3;
      for(let bay=0;bay<20;bay++){
        const x=-15+bay*1.86, r=random(), top= y+2.98;
        const tint=.84+.29*random();
        panel(s,[x,y,32.1],[x+1.805,y,32.1],[x+1.805,top,32.1],[x,top,32.1],[0,0,-1],"glass",tint,1,3);
        if(r>.42 && floorNo>0){
          const curt=.37+random()*1.18;
          panel(s,[x+.07,y+.07,32.087],[x+curt,y+.07,32.087],[x+curt,top-.1,32.087],[x+.07,top-.1,32.087],[0,0,-1],"curtain",.88+.28*random());
          for(let u=.10;u<curt-.02;u+=.16)
            panel(s,[x+u,y+.07,32.08],[x+u+.024,y+.07,32.08],[x+u+.025,top-.10,32.08],[x+u,top-.10,32.08],[0,0,-1],"curtain",.83);
        }
        if(r<.25)box(s,x,y+1.08,32.061,x+1.8,y+1.115,32.12,"metal",.82);
        box(s,x-.045,y-.1,32.03,x+.025,top+.22,32.16,"trim",1.12);
      }
      box(s,-15.1,y+3.0,31.99,22.3,y+3.29,32.20,"trim",floorNo%3===0?1.18:.85);
    }
    // The set-back apartments, projecting cross beams, exposed slab edge and blue steel balustrade.
    for(let k=0;k<6;k++){
      const slabY=3.07+k*3.08,z0=-9,z1=26.25;
      box(s,-6.94,slabY-.42,z0,-1.18,slabY,z1,"washed",1.05);
      box(s,-1.205,slabY-.445,z0,-1.162,slabY-.372,z1,"washed",.92);
      box(s,-1.21,slabY-.03,z0,-1.14,slabY+.039,z1,"concrete",1.07);
      box(s,-1.28,slabY+.719,z0,-1.199,slabY+.775,z1,"trim",1.02);
      for(const h of [.14,.38,.60])box(s,-1.265,slabY+h,z0,-1.245,slabY+h+.018,z1,"blue",.91);
      for(let z=z0+.12;z<z1;z+=.91)box(s,-1.31,slabY,z,-1.223,slabY+.748,z+.052,"blue",1.14);
      box(s,-4.98,slabY,z0,-4.81,slabY+2.67,z1,"concrete",.83);
      for(let j=0;j<10;j++){
        const z=z0+j*3.51;
        box(s,-5.42,slabY-.78,z+.19,-1.39,slabY-.42,z+.53,"washed",.96);
        box(s,-4.79,slabY+.13,z+.20,-4.76,slabY+2.53,z+3.18,"blue",.74);
        panel(s,[-4.738,slabY+.23,z+.26],[-4.738,slabY+.23,z+3.11],[-4.738,slabY+2.44,z+3.11],[-4.738,slabY+2.44,z+.26],[1,0,0],"glass",.88+random()*.26);
        box(s,-4.753,slabY+.19,z+1.78,-4.714,slabY+2.49,z+1.818,"trim",.75);
        if(random()>.65){
          box(s,-4.731,slabY+.22,z+.30,-4.723,slabY+2.42,z+.67,"curtain",.86);
        }
        if(random()>.56){
          const zp=z+1.32+random()*.68;
          box(s,-1.81,slabY+.05,zp-.51,-1.35,slabY+.47,zp+.52,"pebble",.77);
          for(let a=0;a<8;a++){
            const yy=slabY+.40,zz=zp+(random()-.5)*1.05,h=.29+random()*.54;
            card(s,-1.49+(random()-.5)*.27,yy,zz,h*.94,h,random()*pi,"spray"+(a%6),.94);
          }
          if(j%3===1){
            for(let a=0;a<8;a++)card(s,-1.12,slabY-.25+random()*.29,zp+(random()-.5)*.46,.19,.58+random()*.18,1.14,"spray4",.90);
          }
        }
      }
    }
    // Deep ground-floor bays, ribbed service doors and a small cast-in entrance number.
    box(s,-5.86,0,-9,-5.63,2.72,26.24,"concrete",.76);
    for(let i=0;i<10;i++){
      const z=-8.67+i*3.63;
      box(s,-3.75,0,z,-3.02,2.75,z+.64,"washed",.94);
      box(s,-5.64,.025,z+.85,-5.58,2.45,z+2.76,"blue",.79);
      for(let j=0;j<13;j++)box(s,-5.583,.04,z+.88+j*.14,-5.556,2.43,z+.918+j*.14,"black",.78);
    }
    panel(s,[-3.013,1.44,13.17],[-3.013,1.44,13.69],[-3.013,1.87,13.69],[-3.013,1.87,13.17],[1,0,0],"entry",.87,1,1,(u,v)=>[u,1-v]);
    function tub(x,z,scale,shrub){
      const y=h=>scale*h;
      const rings=[[.84,.05],[.88,.087],[.98,.098],[1,.134],[1,.221],[.974,.236],[.974,.252],[1,.265],
        [1,.369],[.971,.384],[.971,.398],[1,.414],[1,.532],[.991,.563],[.931,.572],[.905,.548],[.905,.484]];
      lathe(s,x,z,rings.map(([r,h])=>[r*scale,y(h)]),"pebble",1,64,1.04,1.58);
      lathe(s,x,z,[[.913*scale,y(.513)],[.003,y(.513)]],"soil",1,48,1.04,1.58);
      for(const u of [-.60,.60])for(const v of [-.84,.84])
        box(s,x+(u-.17)*scale,.008,z+(v-.20)*scale,x+(u+.17)*scale,y(.104),z+(v+.20)*scale,"pebble",.54);
      for(let j=0;j<59;j++){
        const a=random()*2*pi,r=Math.sqrt(random())*.85,h=(.22+random()*.32)*scale;
        const px=x+Math.cos(a)*r*scale,pz=z+Math.sin(a)*r*scale*1.6;
        card(s,px,y(.47),pz,h*1.37,h,random()*pi,"grass",.86+.26*random());
      }
      // Fountain-shaped, strap-leaved grasses break the lip of the aggregate vessel.
      for(let j=0;j<5;j++){
        const px=x+(-.38+random()*.48)*scale,pz=z-1.13*scale+random()*.17;
        card(s,px,y(.29),pz,.97*scale,(.83+.23*random())*scale,j*.57,"grass",1.02);
      }
      if(!shrub)return;
      const origin=[x+.04*scale,y(.50),z+.16*scale];
      function limb(a,heading,run,rise,radius,depth){
        const b=[a[0]+Math.cos(heading)*run,a[1]+rise,a[2]+Math.sin(heading)*run];
        const mid=a.map((v,k)=>(v+b[k])*.5);
        mid[0]+=(random()-.5)*.08*scale;mid[1]+=.045*scale;
        rod(s,a,mid,radius,radius*.78,"bark",.95);rod(s,mid,b,radius*.78,radius*.57,"bark",1.0);
        if(depth>0){
          for(let k=0;k<3;k++)limb(b,heading+(k-1)*1.18+(random()-.5)*.79,run*(.47+random()*.37),rise*(.43+random()*.30),radius*.53,depth-1);
        }else{
          for(let k=0;k<3;k++){
            const h=(.32+random()*.26)*scale,angle=random()*pi;
            card(s,b[0]+(random()-.5)*.18*scale,b[1]-.14*scale,b[2]+(random()-.5)*.18*scale,h*1.19,h,angle,"spray"+Math.floor(random()*6),.79+random()*.28);
          }
        }
      }
      for(let j=0;j<8;j++){
        const a=j*2.4+random()*.33;
        limb(origin,a,(.20+random()*.24)*scale,(.56+random()*.46)*scale,(.022+random()*.017)*scale,2);
      }
    }
    tub(2.17,1.85,1.06,true);
    tub(2.86,10.23,.89,true);
    tub(3.38,18.2,.81,false);
    floor(s,-12,-8,23,34,-.014,"paving",1,8,16);
    plazaShadows(s);
    return s;
  }
  // Bake solar occlusion on the plaza. Each cutout branch casts its actual alpha
  // silhouette into this world-space map, so the shadows stay anchored to the brick.
  function plazaShadows(s){
    const size=2048,span=32,x0=-12,z0=-8,ppm=size/span;
    const sheet=()=>{const c=document.createElement("canvas");c.width=c.height=size;return c;};
    const mask=sheet(),m=mask.getContext("2d");
    const sx=(x,y)=>(x-y*.92-x0)*ppm,sz=(z,y)=>(z+y*.58-z0)*ppm;
    const transparent=new Set(["grass","entry","bay",...Array.from({length:6},(_,i)=>"spray"+i)].map(k=>mats[k]));
    m.fillStyle="#171d22";m.beginPath();
    let count=0;
    for(const f of s.faces){
      const {a,b,c}=f;
      if(transparent.has(f.t)||Math.max(a.wy,b.wy,c.wy)<.028)continue;
      const ax=sx(a.wx,a.wy),ay=sz(a.wz,a.wy),bx=sx(b.wx,b.wy),by=sz(b.wz,b.wy),cx=sx(c.wx,c.wy),cy=sz(c.wz,c.wy);
      if(Math.max(ax,bx,cx)<0||Math.min(ax,bx,cx)>size||Math.max(ay,by,cy)<0||Math.min(ay,by,cy)>size)continue;
      // Use one winding for the union of all cast faces.
      m.moveTo(ax,ay);
      if((bx-ax)*(cy-ay)-(by-ay)*(cx-ax)>0){m.lineTo(bx,by);m.lineTo(cx,cy);}
      else {m.lineTo(cx,cy);m.lineTo(bx,by);}
      m.closePath();
      if(++count%180===0){m.fill();m.beginPath();}
    }
    m.fill();
    for(const b of s.shadowCards){
      const x=sx(b.x-b.dx+b.lean,b.y+b.h),z=sz(b.z-b.dz,b.y+b.h);
      const source=mats[b.mat].canvas,w=source.width;
      m.setTransform(2*b.dx*ppm/w,2*b.dz*ppm/w,(.92*b.h-b.lean)*ppm/w,-.58*b.h*ppm/w,x,z);
      m.drawImage(source,0,0);
    }
    m.resetTransform();m.globalCompositeOperation="source-in";m.fillRect(0,0,size,size);
    const ground=sheet(),g=ground.getContext("2d");
    const tile=mats.paving.canvas,tileSize=3*ppm;
    for(let y=0;y<size;y+=tileSize)for(let x=0;x<size;x+=tileSize)g.drawImage(tile,x,y,tileSize,tileSize);
    g.globalAlpha=.48;g.filter="blur(1.15px)";g.drawImage(mask,0,0);
    mats.courtGround=Stock.texture(ground,[span,span]);
    panel(s,[x0,0,z0],[x0+span,0,z0],[x0+span,0,z0+span],[x0,0,z0+span],[0,1,0],"courtGround",1,16,24,(u,v)=>[u,v]);
  }
  return [tunnel,viaduct,courtyard];
})();
