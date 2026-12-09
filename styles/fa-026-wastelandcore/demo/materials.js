// All colour fields are sampled from one seeded, tileable noise lattice.
const Surface = Object.freeze({
  sand: 0, ridge: 1, rock: 2, green: 3, ivory: 4, oxide: 5, rail: 6,
  tyre: 7, dark: 8, board: 9, shutter: 10, timber: 11, drum: 12,
  blueDrum: 13, zinc: 14, leaf: 15, straw: 16, amber: 17, red: 18,
  inside: 19, welt: 20, brightWood: 21, bolt: 22
});
const surfaceDefs = Object.entries(Surface).map(([name, id]) =>
  'const int M_' + name + '=' + id + ';').join('\n');

const vertexSource = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in float material;
layout(location=4) in float variant;
uniform mat4 uVP, uLight;
uniform float uTime;
out vec3 P, N, shadowPos;
out vec2 UV;
flat out int mat;
flat out float seed;
void main(){
  P=pos; N=normal; UV=uv; mat=int(material+.5); seed=variant;
  if(mat==15 || mat==16){
    float sway=sin(uTime*1.9+pos.x*1.7+pos.z)*.007+sin(uTime*3.2+pos.z*3.)*.004;
    P.x+=sway*clamp(uv.y,0.,1.);
  }
  shadowPos=(uLight*vec4(P,1.)).xyz*.5+.5;
  gl_Position=uVP*vec4(P,1.);
}`;
const shadowVertex = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 pos;
uniform mat4 uLight;
void main(){gl_Position=uLight*vec4(pos,1.);}`;
const shadowFragment = `#version 300 es
precision highp float;
precision highp int;
void main(){}`;

const noiseFunctions = `
uniform sampler2D uNoise;
float n(vec2 p){return clamp((texture(uNoise,p*.125).r-.5)*1.86+.5,0.,1.);}
float softN(vec2 p){return texture(uNoise,p*.125).g;}
float grain(vec2 p){return texture(uNoise,p).a;}
float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
`;
const materialFragment = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
in vec3 P, N, shadowPos;
in vec2 UV;
flat in int mat;
flat in float seed;
uniform sampler2DShadow uShadow;
uniform vec3 uEye, uSun;
uniform int uShot;
uniform float uTime;
out vec4 color;
${surfaceDefs}
${noiseFunctions}
float visibility(float nd){
  if(any(lessThan(shadowPos,vec3(0.)))||any(greaterThan(shadowPos,vec3(1.)))) return 1.;
  float z=shadowPos.z-max(.00010,.00036*(1.-nd));
  vec2 d=vec2(.64/2048.,.64/2048.);
  return .25*(texture(uShadow,vec3(shadowPos.xy+d,z))+texture(uShadow,vec3(shadowPos.xy-d,z))
    +texture(uShadow,vec3(shadowPos.xy+vec2(d.x,-d.y),z))+texture(uShadow,vec3(shadowPos.xy+vec2(-d.x,d.y),z)));
}
vec3 rust(vec2 q,float a,float b) {
  float streak=n(q*vec2(19.,1.2)+a*.45);
  vec3 col=mix(vec3(.155,.103,.081),vec3(.56,.282,.122),smoothstep(.19,.80,.47*a+.33*b+.20*streak));
  return col*(.85+.28*grain(q*.53));
}
vec3 painted(vec2 q,float a,float b){
  bool cream=mat==M_ivory;
  bool bus=mat==M_green || cream;
  vec3 coat=vec3(.42,.63,.57);
  if(cream) coat=vec3(.93,.884,.738);
  if(mat==M_inside) coat=vec3(.40,.395,.294);
  if(mat==M_drum) coat=mix(vec3(.62,.232,.069),vec3(.86,.373,.105),a);
  if(mat==M_blueDrum) coat=vec3(.23,.47,.56);
  if(mat==M_green){
    // Sun-bleached coach paint and two very faint sweeps of the old livery.
    float band=abs(P.y-(.93+.13*sin(P.x*.74)-.016*P.x));
    coat=mix(coat,vec3(.78,.80,.68),1.-smoothstep(.07,.078,band));
    coat=mix(coat,vec3(.26,.50,.49),smoothstep(1.39,1.405,P.y));
    coat=mix(coat,vec3(.75,.72,.53),1.-smoothstep(.009,.014,abs(P.y-1.365)));
    coat*=.87+.22*softN(q*1.6);
  }
  float scratch=n(q*vec2(1.3,112.)+2.);
  float runs=n(q*vec2(31.,1.15)+vec2(.29*a,0.));
  float islands=.54*n(q*4.3)+.20*n(q*14.7)+.12*n(q*51.)+.14*b;
  float rim=bus ? .073*(1.-smoothstep(.07,.53,P.y)) : .045*(1.-smoothstep(.02,.22,P.y));
  float seam=bus ? .065*(1.-smoothstep(.012,.061,abs(P.y-1.466))) : 0.;
  float fastener=1.-smoothstep(.002,.031,abs(fract((P.x+3.82)/1.145+.004*softN(q*11.))-.031)*1.145);
  float bleed=bus ? fastener*.13*exp(-abs(1.44-P.y)*2.48) : 0.;
  float limit=(cream?.375:(mat==M_green?.47:.385))+rim+seam+bleed+.035*(seed-.5);
  float chip=1.-smoothstep(limit-.009,limit+.009,islands);
  float primer=1.-smoothstep(limit+.012,limit+.033,islands);
  vec3 oxide=rust(q,a,n(q*28.2));
  coat=mix(coat,vec3(.70,.66,.49),primer*.86);
  coat=mix(coat,oxide,chip);
  float runoff=smoothstep(.56,.85,runs)*(.08+.25*(1.-chip))*smoothstep(.2,.8,b);
  coat=mix(coat,vec3(.39,.226,.13),runoff);
  coat+=.025*smoothstep(.72,.86,scratch);
  return coat*(.91+.12*a+.055*grain(q*.75));
}
vec3 wood(vec2 q){
  float bend=softN(q*vec2(1.6,4.));
  float fib=n(vec2(q.x*1.3,q.y*138.+2.4*bend));
  float fine=n(vec2(q.x*2.7,q.y*390.+5.*bend));
  float pore=smoothstep(.52,.83,fib*.67+fine*.33);
  float knots=sin(240.*q.y+7.*bend+3.*sin(q.x*4.+seed));
  float split=smoothstep(.66,.77,n(q*vec2(1.5,185.)+bend*.27));
  vec3 lightWood=mix(vec3(.38,.262,.161),vec3(.68,.535,.355),fib);
  vec3 col=lightWood;
  if(mat==M_timber) col=mix(vec3(.236,.154,.089),vec3(.53,.372,.203),fib);
  if(mat==M_shutter||mat==M_board){
    vec3 paint=mat==M_board?vec3(.554,.606,.624):vec3(.484,.281,.20);
    float peel=.53*n(q*vec2(3.3,22.))+.33*fib+.14*n(q*73.);
    col=mix(lightWood*(mat==M_board?1.03:.84),paint*(.84+.31*n(q*5.2)),smoothstep(.345,.375,peel));
    if(mat==M_board) col=mix(col,vec3(.79,.78,.72),.22*n(q*11.));
  }
  if(mat==M_board){
    float nail=1.-smoothstep(.002,.014,abs(fract((UV.x+.017*bend)/.68)-.06)*.68);
    col=mix(col,vec3(.398,.294,.221),nail*.32*exp(-abs(UV.y-.047)*17.));
  }
  col*=1.-.33*pore-.22*split;
  return col*(.86+.18*seed+.07*fine+.035*knots);
}
vec3 desert(float dist){
  vec2 p=P.xz;
  float wash=n(p*.14+.6*n(p*.055));
  float crust=n(p*1.64);
  float grit=n(p*56.);
  float sandRipple=sin(p.x*37.+p.y*11.+7.*n(p*1.05)+3.*crust);
  float aa=1.-smoothstep(.015,.12,max(fwidth(p.x),fwidth(p.y)));
  vec3 lo=uShot==2?vec3(.586,.471,.333):vec3(.525,.396,.311);
  vec3 hi=uShot==0?vec3(.83,.704,.563):vec3(.86,.76,.59);
  vec3 col=mix(lo,hi,.16+.45*wash+.34*crust);
  col+=.018*aa*sandRipple*(.35+.65*wash);
  col+=.13*(grit-.5)+.08*(grain(p*.50)-.5);
  // An old pair of wheel ruts narrows naturally with distance.
  float rut=abs(abs(p.x-(2.8+.064*p.y+.0024*p.y*p.y+.32*sin(p.y*.31)))-.72);
  col*=1.-(uShot==2?.12:.055)*(1.-smoothstep(.036,.18,rut))*(.4+.6*crust);
  // Embedded dark gravel with tiny sun-facing facets.
  vec2 stones=p*26.;
  vec2 id=floor(stones), offset=vec2(hash(id),hash(id+51.));
  vec2 fp=(fract(stones)-(.22+.56*offset))*vec2(1.,1.32);
  float r=length(fp), size=.07+.17*hash(id+2.);
  col=mix(col,mix(col*.63,col*1.18,smoothstep(-.04,.10,dot(fp,uSun.xz))),aa*(1.-smoothstep(size*.62,size,r))*.85);
  return col;
}
void main(){
  vec3 norm=normalize(N);
  vec3 view=normalize(uEye-P);
  if(dot(norm,view)<0. && mat!=M_straw && mat!=M_leaf)norm=-norm;
  float dist=length(uEye-P);
  vec2 q=UV+vec2(seed*13.41,seed*5.73);
  float a=n(q*3.2), b=n(q*.73+8.2);
  vec3 col; float spec=0.;
  if(mat==M_sand) col=desert(dist);
  else if(mat==M_ridge || mat==M_rock){
    vec2 rockUV=vec2(P.x*.73-P.z*.31,P.y);
    float coarse=n(rockUV*.8+P.z*.069);
    float fissure=abs(fract(P.y*(mat==M_rock?15.:1.36)+P.x*.073+P.z*.041+.44*n(rockUV*.41))-.5);
    float strata=1.-smoothstep(.016,.098,fissure);
    vec3 low=uShot==0?vec3(.51,.332,.248):vec3(.48,.39,.306);
    vec3 high=uShot==0?vec3(.81,.624,.45):vec3(.77,.654,.49);
    col=mix(low,high,.16+.54*coarse+.21*n(rockUV*8.)+.09*seed);
    col*=.96+.08*n(rockUV*41.)-.091*strata;
    if(mat==M_ridge){
      float bedding=P.y+.064*P.x-.039*P.z+.46*n(rockUV*.23);
      float chalk=abs(fract(bedding*.43)-.52);
      col=mix(col,vec3(.825,.716,.589),.22*(1.-smoothstep(.032,.095,chalk)));
      float chute=n(vec2((P.x*.77-P.z*.39)*2.04,P.y*.21)+coarse*.45);
      col*=.91+.15*chute;
      col=mix(col,vec3(.48,.477,.535),smoothstep(.31,.66,seed)*.68);
    }
    if(mat==M_rock) col*=.81+.31*seed+.14*n(q*23.);
  } else if(mat==M_ivory||mat==M_green||mat==M_inside||mat==M_drum||mat==M_blueDrum){
    col=painted(q,a,b); spec=.085;
  } else if(mat==M_board||mat==M_timber||mat==M_shutter||mat==M_brightWood) col=wood(q);
  else if(mat==M_oxide) col=rust(q,a,b);
  else if(mat==M_rail||mat==M_zinc||mat==M_bolt){
    vec3 steel=mat==M_zinc?vec3(.50,.545,.54):(mat==M_bolt?vec3(.67,.63,.54):vec3(.67,.657,.566));
    float pitting=1.-smoothstep(.36,.425,.58*a+.42*n(q*22.));
    col=mix(steel*(.86+.13*b+.10*n(q*31.)),rust(q,a,b),pitting*(mat==M_zinc?.55:.94));
    spec=.34*(1.-pitting);
  } else if(mat==M_tyre||mat==M_welt||mat==M_dark){
    col=mat==M_dark?vec3(.105,.091,.074):vec3(.155,.15,.132);
    col*=.76+.42*a;
  } else if(mat==M_amber||mat==M_red){
    col=mat==M_red?vec3(.55,.14,.066):vec3(.91,.578,.132);
    col*=.85+.12*sin(q.x*220.)+.06*a;spec=.45;
  } else {
    col=mat==M_leaf?mix(vec3(.26,.251,.14),vec3(.454,.437,.245),seed):mix(vec3(.46,.355,.203),vec3(.68,.557,.345),seed);
    col*=.74+.26*clamp(UV.y,0.,1.);
  }
  // Millimetre-scale relief changes the slope of the surface at flake edges.
  // Derivatives are taken in world space so the relief shrinks with distance.
  float relief=.0025*dot(col,vec3(.28,.57,.15));
  if(mat==M_board || mat==M_shutter || mat==M_timber || mat==M_brightWood)
    relief+=.0024*n(q*vec2(1.7,86.));
  if(mat==M_sand)relief+=.007*n(P.xz*14.4)+.0038*n(P.xz*49.);
  if(mat==M_ridge || mat==M_rock)relief+=.010*a;
  vec3 dx=dFdx(P),dy=dFdy(P),rx=cross(dy,norm),ry=cross(norm,dx);
  float det=dot(dx,rx);
  vec3 grad=sign(det)*(dFdx(relief)*rx+dFdy(relief)*ry);
  if(abs(det)>.000000001)norm=normalize(abs(det)*norm-grad);
  float nd=dot(norm,uSun);
  float vis=visibility(nd);
  float sky=.46+.11*norm.y;
  vec3 ambient=vec3(sky*.975,sky,sky*1.075);
  if(uShot==0 && mat==M_sand){
    float distanceToBody=length(max(abs(P.xz)-vec2(3.78,.81),vec2(0.)));
    ambient*=mix(.48,1.,smoothstep(0.,.83,distanceToBody));
  }
  if(uShot==0 && mat==M_inside)ambient*=.70;
  if(mat==M_leaf || mat==M_straw) nd=.53+.32*nd;
  vec3 lit=col*(ambient+vec3(.70,.663,.597)*max(0.,nd)*vis);
  lit+=vec3(1.,.91,.72)*spec*pow(max(0.,dot(normalize(view+uSun),norm)),34.)*vis;
  float haze=1.-exp(-dist*(uShot==0?.0029:.0041));
  lit=mix(lit,uShot==0?vec3(.707,.716,.755):vec3(.718,.737,.77),min(.85,haze));
  color=vec4(lit,1.);
}`;

const fullVertex = `#version 300 es
out vec2 st;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  st=p;gl_Position=vec4(p*2.-1.,1.,1.);
}`;

// A narrow volume of cumulus is integrated once per sky, in angular coordinates.
const skyBakeFragment = `#version 300 es
precision highp float;
precision highp int;
in vec2 st;
uniform int uShot;
out vec4 color;
${noiseFunctions}
float density(vec3 p){
  vec2 xz=p.xz;
  float body=n(xz*.26)+.23*n(xz*.96);
  float bottom=.51+.19*n(xz*.7);
  float top=bottom+max(0.,body-.40)*2.7;
  float grain3=.15*n(xz*1.4+p.y*.65)+.092*n(p.xy*4.7+p.z*.8)+.035*n(p.zy*11.);
  return clamp(min((p.y-bottom)*3.6,(top-p.y)*2.6)+grain3-.20,0.,1.);
}
void main(){
  float angle=mix(-1.17,1.17,st.x);
  float elev=mix(-.30,1.05,st.y);
  float h=max(0.,sin(elev));
  vec3 horizon=uShot==0?vec3(.616,.784,.907):(uShot==1?vec3(.798,.828,.845):vec3(.792,.818,.829));
  vec3 zenith=uShot==0?vec3(.018,.172,.350):(uShot==1?vec3(.32,.47,.66):vec3(.16,.31,.55));
  float f=1.-exp(-h*(uShot==0?4.2:3.25));
  vec3 sky=mix(horizon,zenith,f);
  if(uShot==0 && elev>.012 && elev<.276){
    vec3 ray=vec3(sin(angle),tan(elev),cos(angle));
    float through=1.; vec3 cloud=vec3(0.);
    for(int i=0;i<38;i++){
      float depth=9.+float(i)*.55;
      vec3 p=ray*depth+vec3(-3.,0.,4.);
      float den=density(p);
      if(den>.001){
        float light=clamp((den-density(p+vec3(-.32,.38,.10)))*2.15+.46,0.,1.);
        vec3 vapor=mix(vec3(.55,.629,.727),vec3(1.,.985,.938),light);
        float alpha=1.-exp(-den*1.63);
        cloud+=through*alpha*vapor;through*=1.-alpha;
        if(through<.012) break;
      }
    }
    sky=sky*through+cloud;
  } else if(uShot==1){
    vec2 p=vec2(sin(angle),cos(angle))/(max(.016,h)+.063);
    float veil=n(p*vec2(.58,1.35)+7.)*.60+n(p*vec2(1.22,4.))*.40;
    sky=mix(sky,vec3(.871,.877,.887),smoothstep(.21,.68,veil)*.85);
  }
  color=vec4(sky,1.);
}`;
const skyFragment = `#version 300 es
precision highp float;
precision highp int;
in vec2 st;
uniform sampler2D uSky;
uniform vec3 uFront,uRight,uUp,uAxis;
uniform vec2 uFov;
uniform float uTime;
out vec4 color;
void main(){
  vec2 p=(st*2.-1.)*uFov;
  vec3 ray=normalize(uFront+p.x*uRight+p.y*uUp);
  float angle=atan(dot(ray,vec3(-uAxis.z,0.,uAxis.x)),dot(ray,uAxis));
  vec2 uv=vec2((angle+1.17)/2.34,(asin(ray.y)+.30)/1.35);
  vec3 sky=texture(uSky,uv+vec2(uTime*.00017,0.)).rgb;
  float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  color=vec4(sky+dither/255.,1.);
}`;

const dustVertex=`#version 300 es
precision highp float;
precision highp int;
uniform mat4 uVP;
uniform vec3 uRight,uUp;
uniform int uShot;
uniform float uTime;
out vec2 local;
out float alpha, particle;
flat out float id;
float rand(float n){return fract(sin(n*127.1+271.9)*43758.5453);}
void main(){
  int corner=gl_VertexID%6;
  vec2 uv=vec2(corner==1||corner==2||corner==4?1.:-1.,corner==2||corner==4||corner==5?1.:-1.);
  id=float(gl_VertexID/6)+float(uShot)*132.;
  particle=step(24.,float(gl_VertexID/6));
  float phase=fract(uTime*(.105+.12*rand(id+9.))+rand(id+4.));
  float radius=uShot==0?11.:(uShot==1?5.:3.4);
  vec3 center=vec3((rand(id+5.)*2.-1.)*radius,-.01,(rand(id+8.)*2.-.8)*radius);
  center.x+=phase*(particle>.5?.93:2.95);
  center.y+=particle>.5?.12+rand(id+7.)*(uShot==2?1.95:.39):.038+.067*rand(id+16.);
  center.y+=.018*sin(uTime*1.19+id);
  vec2 extent=mix(vec2(.44+.72*rand(id),.029+.034*rand(id+7.)),vec2(.0018+.0029*rand(id+1.)),particle);
  vec3 p=center+uRight*extent.x*uv.x+uUp*extent.y*uv.y;
  gl_Position=uVP*vec4(p,1.);
  alpha=sin(3.141593*phase)*mix(.115,uShot==2?.34:.18,particle);
  local=uv;
}`;
const dustFragment=`#version 300 es
precision highp float;
in vec2 local;
in float alpha,particle;
flat in float id;
uniform sampler2D uNoise;
uniform float uTime;
out vec4 color;
void main(){
  float falloff=max(0.,1.-dot(local,local));
  float density=texture(uNoise,vec2(local.x*.37-uTime*.028,local.y*.094)+id*.17).r;
  float mask=mix(smoothstep(.34,.72,density)*falloff*falloff,falloff,particle);
  color=vec4(.825,.744,.616,alpha*mask);
}`;
