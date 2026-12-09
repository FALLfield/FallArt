"use strict";
const Materials = (() => {
  const header = `#version 300 es
precision highp float;
precision highp int;
`;
  const screen = header + `
out vec2 uv;
void main() {
  vec2 corners = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = corners;
  gl_Position = vec4(corners * 2.0 - 1.0, 0.0, 1.0);
}`;
  const noise = `
uniform sampler2D uNoise;
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return texture(uNoise,(i+f+.5)/256.0).r;
}
float fb(vec2 p) {
  mat2 m=mat2(1.68,1.16,-1.16,1.68);
  return .536*n(p)+.265*n(m*p+17.3)+.133*n(m*m*p-9.4)+.066*n(m*m*m*p+57.1);
}
float grain(vec2 p) {
  return texture(uNoise,p/256.0).g-.5;
}
vec2 cells(vec2 p) {
  vec2 grid=floor(p),f=fract(p);
  float first=8.0,second=9.0,tone=0.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) {
    vec2 cell=vec2(i,j);
    vec2 h=texelFetch(uNoise,ivec2(grid+cell)&ivec2(255),0).gb;
    vec2 d=cell+.13+.74*h-f;
    float q=dot(d,d);
    if(q<first){ second=first; first=q; tone=h.y;}
    else second=min(second,q);
  }
  return vec2(sqrt(second)-sqrt(first),tone);
}
`;
  const surfaceVertex = header + `
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aLocal;
layout(location=3) in vec2 aMaterial;
uniform mat4 uVP,uLightVP;
out vec3 world,normal,local,shadowCoord;
flat out int material;
flat out float stoneSeed;
void main(){
  world=aPosition; normal=aNormal; local=aLocal;
  material=int(aMaterial.x+.5); stoneSeed=aMaterial.y;
  shadowCoord=(uLightVP*vec4(world,1.)).xyz*.5+.5;
  gl_Position=uVP*vec4(world,1.);
}`;
  const surfaceFragment=header+noise+`
uniform sampler2D uShadow;
uniform int uScene;
uniform vec3 uEye,uSun;
uniform float uTime;
in vec3 world,normal,local,shadowCoord;
flat in int material;
flat in float stoneSeed;
out vec4 frag;
const float TAU=6.2831853;
float filteredLine(float dist,float width) {
  float aa=clamp(fwidth(dist)*.56,.0005,.07);
  return 1.0-smoothstep(width-aa,width+aa,dist);
}
float visibility(vec3 norm) {
  vec3 s = shadowCoord;
  if(any(lessThan(s,vec3(0.0)))||any(greaterThan(s,vec3(1.0)))) return 1.;
  float bias = .00033+.00083*(1.-max(dot(norm,uSun),0.));
  float sum=0.;
  vec2 texel=1./vec2(textureSize(uShadow,0));
  // The fractional texel offset softens the narrow joints without blurring corners.
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 delta=vec2(i,j)*texel*1.3;
    sum+=smoothstep(-.00015,.00015,texture(uShadow,s.xy+delta).r-s.z+bias);
  }
  return sum/9.;
}
vec3 bumped(vec3 N,float height) {
  vec3 dx=dFdx(world),dy=dFdy(world);
  vec3 rx=cross(dy,N),ry=cross(N,dx);
  float det=dot(dx,rx);
  vec3 grad=(rx*dFdx(height)+ry*dFdy(height))*sign(det)/max(.0000001,abs(det));
  return normalize(N-grad/(1.+.65*length(grad)));
}
void sand(vec3 N,out vec3 color,out float relief,out float ao) {
  vec2 p=world.xz;
  float broad=fb(p*.25), islands=fb(p*.85+42.);
  float wash=fb(p*.095+13.);
  float w=.85*p.y+.48*p.x+.32*sin(.84*p.x+.30*p.y)+.56*(islands-.5)+.47*sin(.31*p.y-.33*p.x);
  float phase=TAU*(w*6.7+.18*sin(w*2.5)+.31*broad);
  float alias=1.-smoothstep(1.1,3.25,fwidth(phase));
  float wave=sin(phase)+.36*sin(phase*.93+p.x*1.2+7.*broad);
  float crest=smoothstep(.15,1.07,wave);
  float rip=alias*(.30+.70*smoothstep(.17,.76,islands))*(.48+.52*smoothstep(-.12,.10,N.z));
  float grit=grain(p*298.)*.075+(n(p*112.)-.5)*.044;
  vec3 fineSand=uScene==1?vec3(.879,.699,.507):vec3(.886,.687,.440);
  vec3 ochre=uScene==1?vec3(.681,.487,.325):vec3(.675,.454,.261);
  color=mix(ochre,fineSand,clamp(.57+1.25*(wash-.50)+.48*(broad-.5)+.20*N.y,0.,1.));
  color*=1.+grit+rip*(.030*crest-.028*(1.-crest));
  relief=.0120*rip*crest+.0041*n(p*19.)+.003*grain(p*85.);
  float pavement=(uScene==2?.96:.15)*smoothstep(.50,.77,broad)*smoothstep(.25,.77,islands);
  float fragments=smoothstep(.57,.82,n(p*27.));
  color=mix(color,vec3(.42,.326,.235)*(.75+.43*n(p*54.)),pavement*fragments*.81);
  relief+=.015*pavement*fragments;
  // Short sheets of airborne sand skim along the exposed slopes.
  float blowing=smoothstep(.55,.79,fb(vec2(p.x*.39-uTime*.37,p.y*2.9+.095*uTime)));
  color+=vec3(.056,.047,.031)*blowing*smoothstep(-.06,.12,N.x+N.z*.25);
  ao=.98;
}
void plaster(vec2 p,out vec3 color,out float height,out float ao){
  float cloud=fb(p*.74), chalk=fb(p*5.4+1.7), pits=n(p*78.);
  float foot=1.-smoothstep(.75,4.9,local.y);
  float worn=smoothstep(.63-.12*foot,.715-.12*foot,.62*cloud+.38*chalk+.07*n(p*37.));
  float undercoat=fb(p*13.+8.);
  float leak=fb(p*vec2(7.3,.49)+3.);
  color=mix(vec3(.732,.640,.488),vec3(.898,.803,.637),cloud+.32*(chalk-.5));
  color=mix(color,vec3(.46,.408,.314)*(.76+.44*undercoat),worn*.82);
  color*=1.-.16*foot*smoothstep(.56,.78,leak)-.11*smoothstep(.77,.94,pits);
  vec2 craq=cells(p*vec2(2.3,2.8)+.22*vec2(chalk,cloud));
  float hair=filteredLine(craq.x,.008)*smoothstep(.48,.68,cloud);
  color*=1.-.24*hair;
  height=.018*chalk+.005*pits-.021*worn-.003*hair;
  ao=.88+.12*smoothstep(.1,3.5,local.y);
}
void frameStone(vec2 p,out vec3 color,out float height,out float ao) {
  float body=fb(p*4.),striations=fb(p*vec2(62.,1.5));
  color=mix(vec3(.153,.150,.128),vec3(.294,.275,.217),body);
  float ochre=smoothstep(.65,.79,fb(p*19.+21.)+.09*striations);
  color=mix(color,vec3(.51,.393,.237),ochre*.63);
  color*=.93+.16*striations;
  height=.0028*striations+.0033*n(p*52.);
  ao=.84;
}
void bedrock(vec2 p,vec3 N,out vec3 color,out float height,out float ao) {
  float broad=fb(p*1.22+8.), chips=fb(p*8.6), grit=n(p*84.);
  float lateral=local.x*.077+.135*sin(local.x*1.36+.82*local.z);
  float level=local.y+lateral;
  float seam=level+.049*(chips-.5)+.067*sin(local.z*4.+local.x*2.8);
  float band=smoothstep(2.95,2.995,seam)*(1.-smoothstep(4.327,4.38,seam));
  float bed=level*1.77+.105*sin(1.69*p.x)+.19*(broad-.5)+.046*(chips-.5);
  // Broken bedding planes taper out; angular subsidiary joints turn downwards.
  float bedding=abs(fract(bed+.5)-.5);
  float split=filteredLine(bedding,.012+.014*smoothstep(.4,.8,chips));
  split*=.39+.61*smoothstep(.37,.71,fb(p*.96+32.));
  vec2 faultUV=p*vec2(1.80,2.24)+vec2(.22*fb(p*2.6),.125*chips);
  vec2 fault=cells(faultUV);
  float broken=filteredLine(fault.x,.018+.013*chips)*smoothstep(.31,.59,broad);
  float flake=smoothstep(.32,.71,1.-fault.x)*smoothstep(.45,.67,fb(p*3.9+11.));
  float layerValue=n(vec2(floor(bed),13.));
  vec3 chalk=mix(vec3(.581,.552,.504),vec3(.839,.820,.767),clamp(.48+1.16*(broad-.5)+.61*(chips-.5)+.19*fault.y+.14*layerValue,0.,1.));
  chalk*=1.-.13*flake-.29*broken-.39*split+.034*(grit-.5);
  float slice=level*6.4+.59*sin(p.x*1.5+local.z)+.28*sin(p.x*3.4-1.7*level)+.20*broad;
  float lip=pow(.5+.5*cos(TAU*slice),2.7);
  vec3 iron=mix(vec3(.472,.272,.169),vec3(.714,.493,.323),.28+.51*broad+.13*n(vec2(floor(slice),.4)));
  iron*=.87+.22*lip+.12*chips-.23*split-.17*broken;
  color=mix(chalk,iron,band);
  float peel=filteredLine(abs(seam-4.36),.021)+filteredLine(abs(seam-2.975),.016);
  color*=1.-.16*peel;
  height=.031*broad+.019*chips+.004*grit-.027*broken-.029*split-.014*flake+(band*.041*lip);
  ao=1.-.13*split-.10*broken-.10*band;
}
void sandstone(vec2 p,out vec3 color,out float height,out float ao){
  vec2 q=p+stoneSeed*vec2(12.,23.);
  float coarse=fb(q*4.),speck=fb(q*23.),lamina=fb(q*vec2(3.6,27.)+coarse*.7);
  float pits=smoothstep(.59,.79,speck+.12*(coarse-.5));
  float warm=clamp(.28+.36*stoneSeed+.85*(coarse-.5)+.44*(lamina-.5),0.,1.);
  color=mix(vec3(.572,.397,.240),vec3(.838,.665,.437),warm);
  color*=1.-.18*pits+.09*(n(q*93.)-.5);
  height=.023*coarse+.012*lamina-.009*pits+.003*n(q*78.);
  ao=.96;
}
void main(){
  vec3 N=normalize(normal);
  // The geometric normal of small bevels also lights the internal reveals.
  N=faceforward(N,world-uEye,N);
  vec2 p=abs(N.z)>.67?world.xy:(abs(N.x)>.67?world.zy:world.xz);
  vec3 albedo; float h,ao;
  if(material==0) sand(N,albedo,h,ao);
  else if(material==1) plaster(p,albedo,h,ao);
  else if(material==2) frameStone(p,albedo,h,ao);
  else if(material==3) {
    // Continuous cylindrical coordinates keep the split and layers on the crown.
    float around=atan(local.x,local.z+.0001);
    vec2 stoneP=vec2(around*1.75,local.y);
    if(N.y>.80) stoneP=local.xz;
    bedrock(stoneP,N,albedo,h,ao);
  }
  else if(material==4) sandstone(p,albedo,h,ao);
  else if(material==5) {
    sandstone(p,albedo,h,ao);
    if(uScene==1) albedo=mix(albedo,vec3(.71,.678,.617),.70)+.068*(fb(p*8.)-.5);
    else albedo*=.86;
  }
  else {
    albedo=vec3(.266,.203,.139)*(.76+.43*fb(p*6.)); h=.009*n(p*17.); ao=.73;
  }
  vec3 details=bumped(N,h);
  float shadow=visibility(N), ndl=max(dot(details,uSun),0.);
  float skydome=.49+.51*max(0.,details.y*.73+.27);
  vec3 ambient=vec3(.50,.545,.619)*(.64+.36*skydome);
  vec3 bounced=vec3(.158,.110,.063)*(1.-max(0.,N.y));
  vec3 sunColor=vec3(1.01,.872,.678);
  if(uScene==1){ambient=vec3(.595,.628,.677)*(.74+.26*skydome);sunColor=vec3(.898,.833,.750);}
  if(uScene==0){ambient*=vec3(.87,.81,.69);sunColor=vec3(1.12,.949,.655);}
  vec3 light=(ambient+bounced)*ao+sunColor*ndl*mix(.042,1.,shadow);
  vec3 col=albedo*sqrt(light);
  float distanceToEye=length(world-uEye);
  float haze=1.-exp(-max(0.,distanceToEye-7.)*(uScene==0?.010:(uScene==1?.0105:.0084)));
  vec3 air=uScene==1?vec3(.849,.822,.781):vec3(.858,.771,.651);
  col=mix(col,air,haze*.83);
  frag=vec4(col,1.);
}`;
  const sky=header+noise+`
in vec2 uv;
uniform vec3 uForward,uRight,uUp,uSun;
uniform float uFov,uTime;
uniform int uScene;
out vec4 frag;
void main(){
  vec2 q=uv*2.-1.;
  vec3 ray=normalize(uForward+uFov*(.5625*q.x*uRight+q.y*uUp));
  float h=max(ray.y,0.);
  vec3 top=uScene==1?vec3(.692,.726,.758):vec3(.551,.641,.708);
  vec3 horizon=uScene==1?vec3(.918,.904,.865):vec3(.922,.857,.753);
  vec3 col=mix(horizon,top,pow(clamp(h*1.83,0.,1.),.66));
  vec2 skyPlane=ray.xz/(.23+h);
  float air=fb(skyPlane*vec2(2.2,6.)+vec2(41.+uTime*.003,13.));
  float wisps=fb(skyPlane*vec2(4.,15.)+vec2(air*1.4,32.));
  float film=smoothstep(.34,.75,.74*air+.26*wisps);
  col=mix(col,vec3(.924,.912,.891),film*(uScene==1?.45:.19)*smoothstep(0.,.11,h));
  col+=.013*(air-.5)+.040*pow(max(dot(ray,uSun),0.),5.);
  frag=vec4(col,1.);
}`;
  const shadowVertex=header+`
layout(location=0) in vec3 aPosition;
uniform mat4 uLightVP;
void main(){gl_Position=uLightVP*vec4(aPosition,1.);}
`;
  const shadowFragment=header+`void main(){}`;
  const dustVertex=header+`
layout(location=0) in vec3 aPosition;
layout(location=1) in vec2 aVeil;
uniform mat4 uVP;
out vec3 world;
out vec2 veil;
void main(){world=aPosition; veil=aVeil; gl_Position=uVP*vec4(world,1.);}
`;
  const dust=header+noise+`
in vec3 world;
in vec2 veil;
uniform float uTime;
uniform int uScene;
out vec4 frag;
void main(){
  float v=veil.x;
  vec2 w=vec2(world.x*.71-uTime*.60,world.z*.32+v*2.1+veil.y);
  float plume=fb(w+vec2(.7*v,0.));
  float threads=n(w*vec2(2.1,8.4)+vec2(-.62*uTime,.1*uTime));
  float density=smoothstep(.41,.75,.79*plume+.21*threads);
  float falloff=smoothstep(.0,.13,v)*exp(-3.3*v)*(1.-smoothstep(.62,1.,v));
  float alpha=(uScene==1?.19:.23)*density*falloff;
  frag=vec4(mix(vec3(.891,.748,.563),vec3(.918,.831,.703),v),alpha);
}`;
  const post=header+`
in vec2 uv;
uniform sampler2D uA,uB,uNoise;
uniform float uBlend,uTime;
out vec4 frag;
void main(){
  vec3 film=mix(texture(uA,uv).rgb,texture(uB,uv).rgb,uBlend);
  vec2 q=2.*uv-1.;
  film*=1.-.047*pow(dot(q*vec2(.82,1.),q),1.27);
  float tick=floor(uTime*18.);
  float grain=texelFetch(uNoise,(ivec2(gl_FragCoord.xy)+ivec2(17,29)*int(tick))&ivec2(255),0).r-.5;
  film+=grain*.018*(.50+1.4*film*(1.-film));
  frag=vec4(film,1.);
}`;
  return {screen,surfaceVertex,surfaceFragment,sky,shadowVertex,shadowFragment,dustVertex,dust,post};
})();
