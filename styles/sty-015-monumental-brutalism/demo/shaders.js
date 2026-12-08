/* Local shader sources. The only sampler inputs are generated noise, aggregate,
   a locally typeset stencil, and a depth map of the current model. */
const Shaders = (() => {
  const depthVertex = `#version 300 es
  layout(location=0) in vec3 position;
  uniform mat4 lightMatrix;
  void main() { gl_Position=lightMatrix*vec4(position,1.0); }`;
  const depthFragment = `#version 300 es
  precision highp float;
  void main() {}`;
  const vertex = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec2 uv;
  layout(location=3) in vec2 material;
  uniform mat4 cameraMatrix, lightMatrix;
  out vec3 worldP, N, lightP;
  out vec2 st;
  flat out vec2 surface;
  void main() {
    worldP=position; N=normal; st=uv; surface=material;
    lightP=(lightMatrix*vec4(position,1.0)).xyz*.5+.5;
    gl_Position=cameraMatrix*vec4(position,1.0);
  }`;
  const common = `
  uniform sampler2D grains;
  uniform int sceneIndex;
  uniform vec2 resolution;
  uniform float seconds;
  float random2(vec2 p) {
    vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  // Lookup table of independent samples, interpolated on a smooth lattice.
  float noise(vec2 x) {
    vec2 i=floor(x), f=fract(x);
    f=f*f*(3.0-2.0*f);
    return textureLod(grains,(i+f+.5)/512.0,0.0).r;
  }
  float landscape(vec2 p) {
    float a=.52*noise(p);
    p=mat2(1.78,1.09,-1.09,1.78)*p+13.7;
    a+=.27*noise(p);
    p=mat2(1.86,.89,-.89,1.86)*p;
    return a+.14*noise(p)+.07*noise(2.13*p);
  }
  vec3 skyTone(vec3 d) {
    float t=pow(clamp(d.y+.05,0.0,1.0),.54);
    vec3 high=sceneIndex==2?vec3(.236,.445,.616):vec3(.238,.459,.522);
    vec3 low=sceneIndex==2?vec3(.809,.831,.795):vec3(.853,.858,.784);
    vec3 base=mix(low,high,t);
    // Different grazing angles stretch the vapour towards the horizon.
    vec2 q=d.xz/max(d.y+.20,.13);
    q=q*1.65+vec2(4.2,2.3)+vec2(.006*seconds,0);
    float billows=landscape(q*vec2(1.35,2.1));
    float veil=smoothstep(.37,.68,billows+.075*noise(q*11.2));
    float cirrus=pow(landscape(q*vec2(1.55,7.3)+43.0),3.0);
    base=mix(base,vec3(.929,.916,.856),veil*(.7-.35*t)+.29*cirrus);
    return base;
  }
  vec3 printFinish(vec3 color) {
    vec2 p=gl_FragCoord.xy/resolution;
    float vignette=dot(p-.5,p-.5);
    // A stable silver-grain screen. A held frame retains its exact grain.
    float grain=random2(gl_FragCoord.xy)-.5;
    float low=dot(color,vec3(.299,.587,.114));
    color+=grain*(.028+.029*(1.0-low));
    color*=1.007-.11*vignette;
    return clamp(color,vec3(.035,.032,.031),vec3(.975,.973,.952));
  }`;
  const skyVertex=`#version 300 es
  void main() {
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(p*2.0-1.0,1.0,1.0);
  }`;
  const skyFragment=`#version 300 es
  precision highp float;
  ${common}
  uniform vec3 rightDir,upDir,lookDir;
  uniform vec3 lens;
  out vec4 pixel;
  void main(){
    vec2 ndc=gl_FragCoord.xy/resolution*2.0-1.0;
    vec3 ray=normalize(lookDir+rightDir*ndc.x*lens.x+upDir*(ndc.y+lens.z)*lens.y);
    pixel=vec4(printFinish(skyTone(ray)),1.0);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  precision highp sampler2DShadow;
  ${common}
  in vec3 worldP,N,lightP;
  in vec2 st;
  flat in vec2 surface;
  uniform sampler2DShadow shadowDepth;
  uniform sampler2D substance, stencilAtlas;
  uniform vec3 eye,sun;
  out vec4 pixel;
  float visibility(vec3 n) {
    if(any(lessThan(lightP,vec3(0.0)))||any(greaterThan(lightP,vec3(1.0)))) return 1.0;
    float slope=1.0-max(dot(n,sun),0.0);
    float z=lightP.z-(.00009+.00032*slope);
    vec2 r=vec2(.72/2048.0);
    return .25*(texture(shadowDepth,vec3(lightP.xy+vec2(-r.x,-r.y),z))+
                texture(shadowDepth,vec3(lightP.xy+vec2( r.x,-r.y),z))+
                texture(shadowDepth,vec3(lightP.xy+vec2(-r.x, r.y),z))+
                texture(shadowDepth,vec3(lightP.xy+vec2( r.x, r.y),z)));
  }
  float lineAt(float x,float width,float aa) {
    return 1.0-smoothstep(width,width+aa,x);
  }
  vec3 cement(float k,vec3 n) {
    bool paving=k>4.5&&k<5.5;
    bool shutter=k>7.5;
    bool wall=abs(n.y)<.75;
    vec2 uv=st;
    vec2 pitch=paving?vec2(1.42,.83):vec2(1.64,2.38);
    if(!wall&&!paving) pitch=vec2(1.64,2.85);
    if(shutter) pitch=vec2(2.6,.186);
    if(paving) uv.x+=mod(floor(uv.y/pitch.y),2.0)*pitch.x*.5;
    if(!paving) uv+=vec2(.13,.36);
    vec2 cell=floor(uv/pitch), f=fract(uv/pitch);
    vec2 edge=min(f,1.0-f)*pitch;
    float panel=random2(cell+floor(surface.y*.17));
    float aa=clamp(length(fwidth(uv))*.49,.001,.062);
    float seam=lineAt(min(edge.x,edge.y),shutter?.0018:.0040,aa);
    float arris=lineAt(min(edge.x,edge.y),.012,aa)-seam;
    vec2 sampleUV=st*.693+vec2(fract(surface.y*.37),fract(surface.y*.17));
    vec4 mixGrain=texture(substance,sampleUV);
    float chalk=landscape(st*vec2(.87,1.04)+surface.y*.31)-.5;
    float flint=mixGrain.r-.5;
    float pore=mixGrain.g-.5;
    float fiber=mixGrain.b-.50;
    float age=noise(st*vec2(5.8,.54)+surface.y*.81);
    float channels=noise(st*vec2(36.0,.78)+surface.y);
    float run=(1.0-f.y)*pitch.y;
    float drip=wall?exp(-run*(1.9+3.0*age))*(.37+channels)*smoothstep(.24,.84,age):0.0;
    vec3 albedo = paving?vec3(.643,.597,.496):
      shutter?vec3(.631,.555,.448):k>.5?vec3(.816,.788,.697):vec3(.769,.737,.646);
    float tone=.974+.090*(panel-.5)+chalk*.225+flint*.18+pore*.39+fiber*.055;
    tone-=drip*(shutter?.072:.139);
    tone+=(age-.5)*(wall?.051:.027);
    if(shutter||paving) {
      float grain=noise(st*vec2(1.15,88.0)+surface.y);
      tone+=(grain-.5)*(shutter?.072:.042);
    }
    vec3 color=albedo*tone;
    color-=vec3(.32,.30,.26)*seam*(paving?1.12:.87);
    color+=vec3(.050,.041,.032)*arris;
    if(wall&&!shutter&&!paving) {
      // Reusable formwork: four recessed cones per sheet, each with a mineral
      // rim and a dark eccentric plug; anti-alias in physical surface units.
      vec2 p=(abs(f-.5)-vec2(.365,.312))*pitch;
      float radius=.024+panel*.004;
      float d=length(p);
      float rim=lineAt(d,radius+.011,aa);
      float hole=lineAt(d,radius,aa);
      float plug=lineAt(length(p+vec2(.001,-.002)),radius*.49,aa);
      color+=vec3(.050)*(rim-hole);
      color*=1.0-.43*hole-.29*plug;
      color+=vec3(.13)*hole*smoothstep(.002,.023,-p.y);
    }
    return color;
  }
  vec3 metal(vec3 n,vec3 v,float vis) {
    // Rolling mill marks from overlapping polishing disks, separate from the
    // large, gently mottled reflections carried by the folded plate.
    vec2 q=st*3.1+surface.y*.23;
    vec2 tile=floor(q), local=fract(q);
    float spin=random2(tile);
    vec2 center=vec2(noise(tile+11.0),noise(tile+37.0))*.84+.08;
    float dist=length(local-center);
    float aa=fwidth(dist)*190.0;
    float lathe=sin(dist*190.0+3.0*noise(st*21.0))*exp(-aa*.55);
    float scuff=texture(substance,st*.46).a-.5;
    float broad=landscape(st*3.0+surface.y)-.5;
    float hammer=noise(st*16.0+3.7*noise(st*6.1))-.5;
    vec3 reflected=reflect(-v,normalize(n+vec3(hammer*.035,broad*.055,scuff*.012)));
    float horizon=smoothstep(-.25,.45,reflected.y+.08*hammer);
    float strip=smoothstep(.11,.83,reflected.x*.72+reflected.y*.56+.08*broad);
    float sunlit=max(dot(n,sun),0.0);
    float spec=pow(max(dot(reflect(-sun,n),v),0.0),16.0);
    vec3 dark=vec3(.217,.206,.179), silver=vec3(.729,.727,.662);
    vec3 col=mix(dark,silver,horizon*.75+strip*.20);
    col+=vec3(.32,.285,.202)*sunlit*vis+vec3(.45,.419,.33)*spec*vis;
    float polish=broad*.25+hammer*.062+scuff*.105+lathe*(.027+.021*spin);
    col+=vec3(polish)*(1.0+.4*sunlit);
    return col;
  }
  void main(){
    float kind=surface.x;
    vec3 n=normalize(N), v=normalize(eye-worldP);
    float direct=max(dot(n,sun),0.0);
    float vis=visibility(n);
    float hemi=.447+.161*n.y+.056*dot(n,vec3(-.8,0,.45));
    if(sceneIndex==0) {
      float inside=(1.0-smoothstep(-21.0,-7.9,worldP.z))*(1.0-smoothstep(3.9,5.2,worldP.y));
      hemi*=1.0-.73*inside;
      // Reduced sky view along the foot of the enclosed bridge.
      hemi*=.86+.14*smoothstep(0.0,2.1,worldP.y);
    }
    if(sceneIndex==2) {
      float under=(1.0-smoothstep(1.1,3.3,worldP.z))*(1.0-smoothstep(4.8,6.7,worldP.y));
      hemi*=1.0-.34*under;
    }
    vec3 illumination=vec3(1.02,.966,.947)*hemi+
      vec3(1.01,.974,.885)*direct*vis*.88;
    vec3 color;
    if(kind<1.5||(kind>4.5&&kind<5.5)||(kind>7.5&&kind<8.5)) {
      color=cement(kind,n)*illumination;
    } else if(kind>3.5&&kind<4.5) {
      color=metal(n,v,vis);
    } else if(kind>2.5&&kind<3.5) {
      vec3 r=reflect(-v,n);
      float pane=noise(vec2(floor(st.x*1.75),floor(st.y/1.43)));
      float reflection=smoothstep(.06,.88,r.y+.18*pane);
      color=mix(vec3(.07,.089,.093),vec3(.30,.35,.35),.16+.65*reflection+.14*pane);
      color*=.65+.35*vis;
    } else if(kind>5.5&&kind<6.5) {
      color=vec3(.934,.786,.515);
    } else if(kind>8.5) {
      float ink=texture(stencilAtlas,vec2((clamp(st.x,0.0,1.0)+surface.y)/3.0,st.y)).r;
      if(ink<.46) discard;
      float worn=texture(substance,worldP.xy*.82).g;
      color=mix(vec3(.25,.24,.197),vec3(.53,.50,.42),worn*.42)*illumination;
    } else {
      vec3 base=kind>6.5?vec3(.358,.301,.214):vec3(.178,.182,.165);
      color=base*illumination+pow(1.0-max(0.0,dot(v,n)),3.0)*.07;
    }
    float air=(1.0-exp(-length(eye-worldP)*.0018));
    if(sceneIndex==0) air*=.17;
    color=mix(color,vec3(.70,.71,.67),air);
    pixel=vec4(printFinish(color),1.0);
  }`;
  return {depthVertex,depthFragment,vertex,fragment,skyVertex,skyFragment};
})();
