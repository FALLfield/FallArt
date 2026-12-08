'use strict';

function alloy(hex,kind) {
  return { rgb:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255), kind };
}
const P = {
  teal:alloy('#36685c',0), head:alloy('#467767',0), darkTeal:alloy('#24483f',0),
  green:alloy('#384337',0), red:alloy('#632e23',0), cream:alloy('#c5bba2',0),
  brass:alloy('#c5994f',1), gold:alloy('#d5b66e',1), oldBrass:alloy('#93763e',1),
  iron:alloy('#44443a',2), blackIron:alloy('#35372f',2), rust:alloy('#73513a',2),
  copper:alloy('#b47b4a',3), wire:alloy('#292b25',4), seal:alloy('#181e1a',4),
  light:alloy('#fff2d7',5), pane:alloy('#c8d1b9',5), ink:alloy('#ffffff',6),
  steel:alloy('#a4aaa0',7), silver:alloy('#c5c4b9',7), gunmetal:alloy('#60655e',7),
  body:alloy('#807e72',8), dark:alloy('#292c26',8), ceramic:alloy('#dad0b8',9),
  belt:alloy('#60452f',10)
};

// A tileable height / patina / scoring map. All of its frequencies share a seed.
function foundryTexture() {
  const size=512, rng=seedRandom(38462);
  const grids=[4,8,16,32,64,128].map(n=>({n,values:Float32Array.from({length:n*n},rng)}));
  function noise(g,x,y) {
    const {n,values}=g, gx=x*n/size, gy=y*n/size, i=Math.floor(gx), j=Math.floor(gy);
    let u=gx-i,v=gy-j; u=u*u*(3-2*u); v=v*v*(3-2*v);
    const idx=(a,b)=>values[(a%n)+(b%n)*n];
    return (idx(i,j)*(1-u)+idx(i+1,j)*u)*(1-v)+(idx(i,j+1)*(1-u)+idx(i+1,j+1)*u)*v;
  }
  const bytes=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const k=(y*size+x)*4;
    bytes[k]=255*(.38*noise(grids[0],x,y)+.31*noise(grids[1],x,y)+.18*noise(grids[2],x,y)+.13*noise(grids[4],x,y));
    bytes[k+1]=255*(.25*noise(grids[3],x,y)+.24*noise(grids[4],x,y)+.24*noise(grids[5],x,y)+.27*rng());
    bytes[k+2]=128; bytes[k+3]=Math.floor(255*rng());
  }
  // Directional tooling grooves and isolated gouges. Wrap marks at tile edges.
  for(let i=0;i<640;i++){
    const x=rng()*size,y=rng()*size,len=2+Math.pow(rng(),4)*85,angle=rng()<.65 ? -.15+rng()*.23 : TAU*rng();
    const dx=Math.cos(angle),dy=Math.sin(angle),value=rng()<.57?45:210;
    for(let j=0;j<len;j+=.8){
      const u=(Math.floor(x+dx*j)+size)%size,v=(Math.floor(y+dy*j)+size)%size;
      bytes[(u+v*size)*4+2]=128+(value-128)*Math.sin(Math.PI*j/len);
    }
  }
  return {size,bytes};
}

// Printed matter is drawn into a generated atlas: enamel legends, scale divisions
// and etched plates. These small surfaces use the same light and wear as the casting.
function engravedAtlas() {
  const sheet=document.createElement('canvas'); sheet.width=2048; sheet.height=2048;
  const c=sheet.getContext('2d'), rng=seedRandom(1204);
  const cell=(id,bg,paint)=>{
    c.save(); c.translate(id%4*512,Math.floor(id/4)*512); c.beginPath(); c.rect(0,0,512,512); c.clip();
    c.fillStyle=bg; c.fillRect(0,0,512,512); paint();
    for(let i=0;i<3600;i++){
      c.fillStyle=rng()>.4?'rgba(33,27,16,.12)':'rgba(255,247,213,.17)';
      c.fillRect(rng()*512,rng()*512,1+rng()*3,1+rng()*2);
    }
    c.restore();
  };
  const line=(x,y,X,Y,w,color)=>{
    c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  };
  const rect=(x,y,w,h,l,color)=>{c.strokeStyle=color;c.lineWidth=l;c.strokeRect(x,y,w,h);};
  const type=(s,x,y,size,color,weight=500,family='Arial, sans-serif')=>{
    c.fillStyle=color;c.font=weight+' '+size+'px '+family;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);
  };
  const arc=(r,a,b,w,color,x=256,y=256)=>{
    c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  };
  cell(0,'#282c26',()=>{
    const ink='#c5aa71';
    rect(12,21,488,470,5,ink);rect(18,35,476,444,2,ink);
    type('S E R I E S',256,103,43,ink,600);
    line(55,163,457,163,3,ink);line(55,354,457,354,3,ink);
    type('Nº  024',256,265,112,'#dfc38a',650,'Georgia, serif');
    type('2  C Y L.     /     A – 1',256,414,35,ink,600);
  });
  cell(1,'#d6ceae',()=>{
    const ink='#38372d';
    arc(246,0,TAU,6,ink);arc(238,0,TAU,1,ink);
    for(let i=0;i<=60;i++){
      const a=(.73+1.54*i/60)*Math.PI,r=i%10===0?173:i%5===0?185:199;
      line(256+r*Math.cos(a),256+r*Math.sin(a),256+218*Math.cos(a),256+218*Math.sin(a),i%5?2:5,ink);
      if(i%10===0)type(String(i/10),256+145*Math.cos(a),256+145*Math.sin(a),38,ink,600);
    }
    arc(219,1.98*Math.PI,2.26*Math.PI,11,'#944534');
    type('B A R',256,319,28,ink,600);type('0 2 4',256,373,17,ink);
  });
  cell(2,'#c1bfae',()=>{
    const ink='#363831';
    rect(11,9,490,494,3,ink);rect(17,15,478,482,1,ink);
    type('S E L E C T O R',256,54,23,ink,700);line(53,86,460,86,2,ink);
    type('I',97,148,35,ink,600);type('0',97,302,34,ink,600);
    line(90,183,90,260,3,ink); line(82,180,99,180,4,ink);line(82,263,99,263,4,ink);
    type('A  –  0 2',256,463,23,ink,600);
  });
  cell(3,'#ccc8b8',()=>{
    const ink='#32342c';
    rect(10,10,492,492,3,ink);rect(16,16,480,480,1,ink);
    type('R A N G E',256,46,25,ink,700);
    for(let i=0;i<=50;i++){
      const a=(.74+1.52*i/50)*Math.PI,r=i%5?169:151;
      line(256+r*Math.cos(a),267+r*Math.sin(a),256+178*Math.cos(a),267+178*Math.sin(a),i%5?1.6:3.8,ink);
      if(i%5===0) type(String(i/5),256+204*Math.cos(a),267+204*Math.sin(a),24,ink,600);
    }
    arc(179,.74*Math.PI,2.26*Math.PI,2,ink,256,267);arc(149,.74*Math.PI,2.26*Math.PI,3,ink,256,267);
    type('0  –  1 0',256,453,20,ink,600);
  });
  cell(4,'#a69d82',()=>{
    rect(13,22,486,468,5,'#48483d');type('Nº   024',256,260,118,'#393a31',600,'Georgia, serif');
  });
  cell(5,'#383a31',()=>{
    type('A   /   02',256,262,96,'#d4cbb3',600);
    rect(17,33,478,446,5,'#b7ad94');
  });
  cell(6,'#b9b4a2',()=>{
    const ink='#44453a';
    rect(15,20,482,470,4,ink);type('T Y P E   B',256,100,46,ink,650);line(32,160,480,160,4,ink);
    for(let k=0;k<3;k++){
      type(['A','B','C'][k],85,211+k*101,42,ink,600);type(['0 4','1 2','0 8'][k],315,211+k*101,45,ink,500);
      if(k<2)line(32,263+k*101,480,263+k*101,3,ink);
    }
    line(143,160,143,469,3,ink);
  });
  return sheet;
}

const GEOMETRY_VERTEX = `
attribute vec3 aPosition, aNormal, aTint;
attribute vec2 aSurface, aUV;
uniform mat4 uModel, uVP, uLightVP;
varying vec3 vWorld, vLocal, vNormal, vTint, vShadow;
varying vec2 vSurface, vUV;
void main(){
  vec4 p=uModel*vec4(aPosition,1.);
  vWorld=p.xyz;vLocal=aPosition;vNormal=mat3(uModel)*aNormal;vTint=aTint;vSurface=aSurface;vUV=aUV;
  vShadow=(uLightVP*p).xyz*.5+.5;
  gl_Position=uVP*p;
}`;
const GEOMETRY_FRAGMENT = `
precision highp float;
varying vec3 vWorld,vLocal,vNormal,vTint,vShadow;
varying vec2 vSurface,vUV;
uniform sampler2D uPatina,uPrint,uShadow;
uniform vec3 uEye,uKey;
float depthAt(vec2 uv){return dot(texture2D(uShadow,uv).rgb,vec3(1.,1./255.,1./65025.));}
float visibility(float facing){
  if(min(vShadow.x,vShadow.y)<0.||max(vShadow.x,vShadow.y)>1.)return 1.;
  float v=0.,z=vShadow.z-max(.00026,.0010*(1.-facing));
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
    v+=step(z,depthAt(vShadow.xy+vec2(float(i),float(j))*.00085));
  return v/9.;
}
void main(){
  vec3 N=normalize(vNormal),V=normalize(uEye-vWorld), absN=abs(N);
  vec3 weight=pow(absN,vec3(5.));weight/=max(dot(weight,vec3(1.)),.001);
  vec3 p=vLocal*.36;
  vec4 tex=texture2D(uPatina,p.zy)*weight.x+texture2D(uPatina,p.xz+0.21)*weight.y+texture2D(uPatina,p.xy+0.41)*weight.z;
  vec2 fineUV=(p.zy*weight.x+p.xz*weight.y+p.xy*weight.z)*3.11;
  vec4 fine=texture2D(uPatina,fineUV);
  float kind=vSurface.x,edge=vSurface.y;
  float paint=1.-step(.5,kind),brass=step(.5,kind)*(1.-step(1.5,kind));
  float iron=step(1.5,kind)*(1.-step(2.5,kind)),copper=step(2.5,kind)*(1.-step(3.5,kind));
  float fiber=step(3.5,kind)*(1.-step(4.5,kind));
  float steel=step(6.5,kind)*(1.-step(7.5,kind));
  float casting=step(7.5,kind)*(1.-step(8.5,kind));
  float leather=step(9.5,kind);
  float metal=brass+copper+steel, rough=.25+paint*.28+iron*.22+fiber*.4+leather*.4+casting*.3;
  float corrosion=tex.r*.56+tex.g*.31+fine.g*.13;
  float wear=smoothstep(.58,.66,corrosion+edge*.22);
  float runs=texture2D(uPatina,vLocal.xy*vec2(2.2,.081)+vec2(.17,.44)).r;
  float oil=smoothstep(.54,.72,tex.r*.72+fine.r*.28);
  oil=max(oil,smoothstep(.59,.72,runs+.09*(tex.g-.5))*absN.z*(.18+.48*paint+.16*iron));
  // Rust creeps into the boundaries of chipped paint. Pits cluster in the
  // recesses, while lengthwise oil runs break up the vertical cover faces.
  float pitted=smoothstep(.53,.59,corrosion)*smoothstep(.57,.72,fine.g);
  float chip=smoothstep(.612,.641,corrosion+.055*(fine.a-.5));
  vec3 albedo=vTint;
  if(kind>5.5 && kind<6.5)albedo=texture2D(uPrint,vUV).rgb;
  albedo*=.87+.25*tex.r+.12*(tex.g-.5);
  albedo=mix(albedo,vec3(.27,.205,.127)*(tex.g+.6),wear*paint*.81);
  albedo=mix(albedo,vec3(.39,.235,.13),iron*smoothstep(.52,.68,corrosion)*.8);
  albedo=mix(albedo,vec3(.39,.31,.18),metal*smoothstep(.58,.69,corrosion)*.55);
  albedo=mix(albedo,vec3(.57,.54,.44),edge*(.2+wear*.35)*(iron+steel+casting));
  albedo=mix(albedo,vec3(.262,.201,.124)*(.68+.60*tex.g),chip*paint*.74);
  albedo*=1.-pitted*(.18*paint+.24*iron+.09*casting);
  albedo*=1.-oil*(.23+paint*.22+iron*.14);
  albedo+=((tex.b-.5)*.19+(fine.b-.5)*.09)*(1.-fiber);
  float bump=.045+.09*(paint+iron+casting);
  vec3 noiseN=vec3(fine.g-.5,tex.g-.5,fine.r-.5);
  N=normalize(N+noiseN*bump);
  vec3 L=normalize(uKey),R=reflect(-V,N),H=normalize(V+L);
  float diff=max(dot(N,L),0.),vis=visibility(diff);
  float sky=.5+.5*N.y;
  float shine=pow(max(dot(N,H),0.),mix(160.,44.,rough));
  float fres=pow(1.-max(dot(N,V),0.),3.);
  // The reflection field describes a tall workshop window with narrow mullions,
  // a warm ceiling, and the cool return light from a second opening.
  float opening=exp(-pow(abs((R.x+.44)/.65),4.)-pow(abs((R.y-.52)/.35),4.))*smoothstep(-.8,.28,R.z);
  float mullion=1.-.58*(1.-smoothstep(.006,.026,abs(R.x+.4)));
  float strip=exp(-pow(abs((R.y-.51+.10*R.x)/.085),2.))*smoothstep(-.68,.7,R.z);
  float other=exp(-pow(abs((R.x-.76)/.25),2.)-pow(abs((R.y-.23)/.68),4.));
  vec3 env=vec3(.088,.097,.087)+sky*vec3(.18,.175,.14)+opening*mullion*vec3(1.02,.99,.82)+strip*vec3(.72,.69,.55)+other*vec3(.42,.49,.46);
  vec3 light=vec3(.39,.43,.415)+sky*.20+vec3(.81,.73,.57)*diff*(.16+.84*vis);
  vec3 col=albedo*light;
  col=mix(col,albedo*(.39+.18*diff+1.40*env),metal*.79);
  col+=env*(.035+fres*.14+oil*.045+iron*.038)*(1.-fiber*.6);
  col+=vec3(1.,.94,.78)*shine*(.19+metal*.75+oil*.23)*vis;
  if(kind>4.5 && kind<5.5)col=albedo*(1.12+.23*tex.r+.07*fine.r);
  float viewDistance=length(vWorld-uEye);
  gl_FragColor=vec4(clamp(col,0.,1.),clamp(viewDistance/24.,0.,1.));
}`;
const SHADOW_VERTEX=`
attribute vec3 aPosition; uniform mat4 uModel,uLightVP;
void main(){gl_Position=uLightVP*uModel*vec4(aPosition,1.);}
`;
const SHADOW_FRAGMENT=`
precision highp float;
void main(){vec3 d=fract(gl_FragCoord.z*vec3(1.,255.,65025.));d.xy-=d.yz/255.;gl_FragColor=vec4(d,1.);}
`;
const POST_VERTEX=`
attribute vec2 aPosition;varying vec2 vUV;
void main(){vUV=.5+.5*aPosition;gl_Position=vec4(aPosition,0.,1.);}
`;
const POST_FRAGMENT=`
precision highp float;
varying vec2 vUV;uniform sampler2D uScene;uniform vec2 uPixel;
uniform float uTime,uFocus,uShot;
float hash(vec2 p){return fract(sin(dot(p,vec2(91.13,41.87)))*43758.54);}
void main(){
  vec4 sample0=texture2D(uScene,vUV);
  float distance=sample0.a*24.;
  float coc=clamp(abs(distance-uFocus)-.33,0.,3.5)*(.95+.55*step(1.5,uShot));
  vec2 radius=uPixel*coc;
  vec3 c=sample0.rgb*1.8;float weight=1.8;
  for(int j=0;j<12;j++){
    float i=float(j),a=2.39996*i;
    vec4 s=texture2D(uScene,vUV+radius*sqrt((i+.5)/12.)*vec2(cos(a),sin(a)));
    float w=.55+smoothstep(-.04,.0,s.a-sample0.a)*.45;
    c+=s.rgb*w;weight+=w;
  }
  c/=weight;
  // Paired depth taps emphasize contact at washers, gaskets and spoke roots.
  // Averaging each pair keeps inclined flat plates free of false occlusion.
  float contact=0.;
  for(int j=0;j<4;j++){
    float a=.32+.785398*float(j);
    vec2 d=vec2(cos(a),sin(a))*uPixel*(2.+.5*float(j));
    float z1=texture2D(uScene,vUV+d).a*24.,z2=texture2D(uScene,vUV-d).a*24.;
    float delta=distance-(z1+z2)*.5;
    contact+=smoothstep(.047,.24,delta)*(1.-smoothstep(.65,1.8,delta));
  }
  c*=1.-.026*contact;
  float vig=dot(vUV-.5,vUV-.5);
  c*=1.-.42*vig;
  c=(c-.43)*1.055+.43;
  c+=vec3(.011,.004,-.005);
  c+=(hash(gl_FragCoord.xy+floor(uTime*16.)*.7)-.5)*.017;
  gl_FragColor=vec4(c,1.);
}`;
