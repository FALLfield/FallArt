'use strict';
const Shaders=(()=>{
 const base=`#version 300 es
 precision highp float;
 precision highp int;
 uniform float time;
 uniform sampler2D wear;
 const float PI=3.14159265359;
 const vec3 honey=vec3(1.,.693,.296);
 const vec3 ice=vec3(.651,.81,1.);
 mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 float sat(float x){return clamp(x,0.,1.);}
 float sq(float x){return x*x;}
 float pulse(float a,float w){return exp(-sq(a/w));}
 float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 `;
 const plane=base+`
 out vec2 uv;
 void main(){
   uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
   gl_Position=vec4(2.*uv.x-1.,1.-2.*uv.y,0.,1.);
 }`;
 const finish=base+`
 in vec2 uv;
 out vec4 frag;
 uniform sampler2D city,arm,die,space;
 const vec2 frame=vec2(1080.,1920.);
 const vec2 dim=vec2(1620.,2460.);
 const vec2 mid=vec2(540.,960.);
 float H(vec2 p,float l){return textureLod(die,(p+270.)/dim,l).r;}
 vec2 slope(vec2 p,float d,float lod){
   return vec2(H(p+vec2(d,0),lod)-H(p-vec2(d,0),lod),H(p+vec2(0,d),lod)-H(p-vec2(0,d),lod))/(2.*d);
 }
 vec3 plate(vec2 st,float t){
   float push=smoothstep(4.23,5.83,t), off=smoothstep(6.31,7.62,t);
   // Tie the moving tape crease to the first embossed ripple.
   float scanY=mod((t-4.67)*.56,1.48)-.2;
   float v=st.y-scanY;
   float row=hash(vec2(floor(st.y*741.),floor(t*25.)));
   float tracking=pulse(v,.019);
   st.x+=tracking*(.007*(row-.5)+.0075*sin(v*209.))+.00018*(row-.5);
   vec2 p=(st*frame-mid);
   float f=.952-.108*push+.174*off;
   p=rot(.17-.073*push-.17*off+.035*sin(2.1*t))*p*f;
   p*=1.+p.y*.000043;
   p+=vec2(535.+69.*(push-off)-26.*sin(1.6*t),994.+87.*(push-off)-37.*cos(t*1.58));
   float h0=H(p,1.6);
   p+=vec2(17.*sin(t*1.91),9.*cos(2.37*t))*(h0-.33);
   float wave=length((p-vec2(532.,1100.))*vec2(.8,1.));
   float impulse=max(pulse(t-4.67,.42),pulse(t-6.63,.45));
   float ripple=impulse*sin(.058*wave-24.*t);
   p.y+=3.6*ripple*smoothstep(1150.,1510.,p.y);
   float h=H(p,.25);
   vec3 tex=textureLod(wear,p/1024.,0.).rgb-.5;
   vec3 scars=textureLod(wear,rot(.74)*p/490.,0.).rgb-.5;
   float ox=textureLod(wear,p/7200.,1.8).x-.5;
   float blot=noise(p*.011)*.6+noise(p*.046)*.28+noise(p*.163)*.12;
   float tarnish=smoothstep(.33,.76,blot+ox*.47+tex.y*.126);
   // A narrow tool, a rounded bevel and a broader cast shoulder.
   vec2 G=47.*slope(p,1.,.53)+63.*slope(p,2.32,1.65)+81.*slope(p,6.2,2.86);
   vec2 n=G+(.092+.18*tarnish)*tex.xy+.064*scars.rg+vec2(.52,-.26)*(tex.b+.51*scars.b);
   n+=vec2(.10*sin(.007*p.x+.6*t),.076*cos(.008*p.y-.79*t));
   vec3 N=normalize(vec3(-n,1.));
   vec3 V=normalize(vec3((mid-p)*.00038+vec2(.05,.07),1.));
   float sweep=-.45+.76*sin((t-5.62)*2.47)+.65*cos(t*.92);
   vec3 L=normalize(vec3(-1.+.45*sweep,-.53+.23*sin(1.83*t),.37));
   float shadow=0.;
   for(int i=0;i<6;i++){
     float d=2.7*exp2(float(i));
     float z=H(p+L.xy*d,float(i)*.78+.48);
     shadow=max(shadow,sat((z-h-.00185*d)*320./(5.+d)));
   }
   float ao=exp(-max(0.,H(p,4.45)-h)*5.5-max(0.,H(p,2.)-h)*5.);
   float k=clamp(.35+1.07*h,.37,1.14);
   float diffuse=max(0.,dot(N,L));
   vec3 R=reflect(-V,N);
   float side=pow(max(0.,dot(R,L)),11.);
   float pos=R.x*.86+R.y*.41+.00085*(p.x-513.)+.00032*(p.y-950.);
   float strip=pulse(pos-sweep,.13+.21*tarnish);
   float glare=pulse(pos-sweep,.043+abs(tex.r)*.068);
   float kick=pulse(R.y+.38*R.x-.59,.12);
   float edge=pow(1.-sat(dot(N,V)),3.);
   float footprint=.73+.27*cos(p.x*.009+p.y*.004+time);
   vec3 metal=mix(vec3(.735,.699,.633),vec3(.483,.379,.295),tarnish);
   metal=mix(metal,vec3(.235,.294,.31),smoothstep(.72,.95,blot));
   vec3 color=metal*(.113+diffuse*.54+(.62*strip+.29*glare+.97*side)*footprint);
   color+=vec3(.72,.796,.885)*(.31*kick+.34*edge);
   color*=k*ao*(1.-shadow*.79)*(.932+.14*tex.g+.11*scars.x+ox*.24);
   color+=vec3(.43,.37,.29)*abs(tex.b+scars.b*.61)*(.6+strip);
   color+=vec3(.059,.045,.03)*ripple*smoothstep(1080.,1510.,p.y);
   float ghost=H(p+vec2(4.5+9.*impulse,2.4),1.)-h;
   color+=vec3(.21,.19,.165)*ghost;
   // The oxide dropout and the delayed image occupy the same narrow band.
   float dropout=tracking*(.10*row*row+.08*step(.87,row)*hash(floor(st*vec2(98.,741.))));
   color+=vec3(.78,.77,.73)*dropout+vec3(.13,.18,.22)*tracking*ghost;
   color*=.97+.025*sin(st.y*3090.)+pulse(v,.01)*.18;
   color*=1.03-.32*dot((st-.5)*1.59,(st-.5)*1.59);
   return pow(max(color,vec3(.001)),vec3(.94));
 }
 vec3 record(vec2 p,float ft,vec2 needle,vec3 paper){
   vec2 local=rot(.196)*(p-vec2(82,1848));
   local.y/=.62;
   float r=length(local);
   if(r>1160.)return paper;
   float theta=atan(local.y,local.x);
   float a=theta-ft*2.85;
   float x=sin(2.*theta+.4+.09*sin(ft*2.8));
   float shine=pulse(x,.43)+.8*pulse(x-.31,.103)+.6*pulse(x+.12,.078);
   shine+=.32*pulse(sin(2.*theta+1.64),.6);
   float tick=sin(r*1.94+.21*sin(a))*(.57+.43*cos(.018*r));
   float groove=.5+.5*tick;
   float ring=.67+.33*hash(vec2(floor(.59*r),8.));
   float split=smoothstep(.92,1.,cos(.049*r))*.48;
   vec3 col=vec3(.058,.048,.066)+vec3(.088,.039,.016)*pulse(r-910.,209.);
   col+=vec3(.94,.696,.469)*(groove*.39+.14+split)*shine*ring;
   col+=vec3(.29,.212,.174)*(.51+.49*cos(1.84*r))*(.18+split);
   col+=vec3(.47,.294,.13)*pulse(r-1111.,2.);
   col+=vec3(.71,.464,.168)*pulse(r-1120.,4.)*shine;
   float spin=textureLod(wear,rot(-ft*2.85)*local*.00125,0.).b-.5;
   col+=vec3(1.,.875,.657)*abs(spin)*.57;
   if(r<481.){
     col=vec3(.745,.124,.054)*(.96+.112*groove+.27*shine+.12*spin);
     col*=1.-.63*pulse(r-446.,2.)-.54*pulse(r-451.,1.);
     col+=vec3(.13,.2,.075)*(pulse(r-430.,3.)+pulse(r-394.,1.8));
     col*=1.-.35*pulse(r-211.,24.);
     if(r<94.)col=vec3(.116,.085,.066)+.26*shine+.29*groove;
     if(r<76.)col*=.41;
     vec2 pin=local+vec2(0.,36.);
     if(abs(pin.x)<45.&&pin.y>0.&&r<45.){
       col=vec3(.127,.079,.061)+vec3(1.,.775,.47)*
           (.91*pulse(pin.x+26.,8.)+.54*pulse(pin.x-29.,3.)+.32*pulse(pin.x,11.));
     }
     if(length(pin)<45.)col=vec3(.92,.789,.58)*(.37+.6*shine+.41*pulse(length(pin)-41.,2.4));
   }
   if(r>1125.)col=vec3(.07,.057,.075)+vec3(.618,.47,.355)*(.2+shine)*(.37+.39*cos(.493*(r-1128.)));
   vec2 d=p-needle;
   col*=1.-.74*pulse(d.x-80.+.93*d.y,80.)*pulse(d.y-34.,177.);
   float hit=max(pulse(ft-.61,.29),pulse(ft-2.73,.24));
   float beat=ft>2. ? 2.42 : .32;
   float radius=mod(max(ft-beat,0.)*829.,900.);
   col+=honey*hit*(.29*pulse(length(d*vec2(.7,1.))-radius,4.)+pulse(d.y,3.)*pulse(d.x,86.));
   return mix(col,paper,smoothstep(1157.,1160.,r));
 }
 vec3 film(vec2 st,float t){
   float ft=floor(t*18.)/18.;
   vec2 j=vec2(hash(vec2(ft,7.)),hash(vec2(ft,9.)))-.5;
   vec2 p=st*frame-mid;
   float push=smoothstep(2.98,4.03,t);
   p=rot(.026*sin(t*1.47)+.153*push+j.y*.005)*p;
   p*=1.-.072*smoothstep(.94,2.43,t)-.502*push;
   p+=mix(mid,vec2(342,1030),push)+j*5.2+vec2(17.*sin(1.95*t),22.*cos(2.1*t));
   vec3 paper=textureLod(city,(p+270.)/dim,0.).rgb;
   vec2 q=p+vec2(4.7,1.5);
   vec3 dbl=textureLod(city,(q+270.)/dim,0.).rgb;
   paper.r=mix(paper.r,dbl.r,.31);
   paper*=.968+.049*step(.2,sin(.99*p.x+.53*p.y)*cos(p.y-.46*p.x));
   float lift=104.*(1.-smoothstep(.16,.61,t))+43.*pulse(t-2.39,.143);
   vec2 needle=vec2(475.,1360.)+vec2(-88.,76.)*smoothstep(.85,2.52,t)+vec2(8.*sin(3.*ft),-lift);
   vec3 color=record(p,ft,needle,paper);
   vec2 pos=(p-needle+vec2(475,1360))/vec2(1350.,1720.);
   vec4 shaft=textureLod(arm,clamp(pos,vec2(.001),vec2(.999)),0.);
   if(min(pos.x,pos.y)>0.&&max(pos.x,pos.y)<1.)color=mix(color,shaft.rgb,shaft.a);
   vec2 d=p-needle;
   float hit=max(pulse(t-.63,.136),pulse(t-2.69,.147));
   color+=honey*(1.04*pulse(length(d),17.)+.4*pulse(length(d),108.))*(.24+hit);
   float flashTime=t-(t>2. ? 2.53 : .55);
   if(flashTime>0.&&flashTime<.73&&dot(d,d)<sq(45.+flashTime*760.))
   for(int i=0;i<28;i++){
     float k=float(i);
     float a=hash(vec2(k,54.))*4.13-3.21;
     float life=flashTime-hash(vec2(k,1.))*.19;
     vec2 rel=rot(-a)*(d-vec2(0.,310.*life*life));
     color+=vec3(1.23,.684,.172)*pulse(rel.y,1.6)*pulse(rel.x-life*(220.+461.*hash(vec2(93.,k))),7.)*step(0.,life)*(1.-smoothstep(.0,.54,life));
   }
   vec3 grit=textureLod(wear,(p+vec2(ft*112.,ft*517.))/1024.,0.).rgb-.5;
   float pat=textureLod(wear,p/1370.,0.).b-.5;
   color*=1.06-.446*dot(st-.5,st-.5);
   color+=grit.b*.37+pat*.42;
   color+=.19*grit.x+.128*grit.y;
   color*=.968+j.x*.105;
   float lint=hash(floor(st*frame*.62)+ft*71.);
   color+=step(.9984,lint)*.51-step(lint,.00131)*.39;
   for(int i=0;i<9;i++){
     float k=float(i);
     float f=st.x-hash(vec2(k,floor(ft*.78)))-.004*sin(3.*ft+k)-.002*st.y;
     color+=vec3(.88,.74,.52)*pulse(f,.00072)*smoothstep(.32,.9,noise(vec2(k+ft*13.,st.y*11.)))*.57;
   }
   float leak=pulse(t-1.96,.21)+.4*pulse(t-.17,.34)+pulse(t-3.79,.21);
   color+=vec3(.831,.169,.037)*leak*(pulse(st.x-.994,.265)+.42*pulse(st.y,.23));
   return color;
 }
 vec3 developed(vec2 st){
   vec2 s=vec2(st.x,1.-st.y);
   vec3 raw=textureLod(space,s,0.).rgb*3.;
   vec3 glow=textureLod(space,s,2.7).rgb*.218+textureLod(space,s,4.9).rgb*.343+textureLod(space,s,6.9).rgb*.375;
   vec3 x=raw+glow*.62+vec3(.006,.005,.007);
   x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
   return pow(x,vec3(.53));
 }
 void main(){
   float t=time;
   vec3 col=vec3(0.);
   float a=smoothstep(3.53,4.07,t+.11*(uv.y-.5));
   float b=smoothstep(7.57,8.13,t+.14*(uv.x-.5));
   float end=smoothstep(11.47,12.,t+.082*(uv.y-1.)*sin(PI*sat((t-11.47)/.53)));
   if(a<1.||end>0.)col=film(uv,t>=11.47?t-12.:t);
   if(a>0.&&b<1.)col=mix(col,plate(uv,t),a);
   if(b>0.&&end<1.)col=mix(col,developed(uv),b*(1.-end));
   float grain=hash(floor(uv*frame)+floor(t*30.)*.178)-.5;
   col+=grain*mix(.087,.036,b*(1.-end));
   col+=vec3(1.,.716,.435)*(.36*pulse(t-3.75,.092)+.154*pulse(t-7.839,.078)+.156*pulse(t-11.78,.083));
   frag=vec4(col,1.);
 }`;
 const camera=base+`
 float releaseTime(){return smoothstep(7.56,8.77,time);}
 float strike(){return exp(-1.39*max(0.,time-9.45))*smoothstep(9.29,9.53,time);}
 float yaw(){
   return -.126-.534*smoothstep(7.81,8.93,time)+1.35*smoothstep(9.14,10.67,time)+.77*smoothstep(11.03,11.97,time);
 }
 vec3 axis(vec3 p){
   p.xz=rot(yaw())*p.xz;
   p.yz=rot(-.045-.277*releaseTime()+.086*sin(3.9*time)*releaseTime())*p.yz;
   p.xy=rot(.099-.314*releaseTime()+.542*smoothstep(9.68,11.36,time))*p.xy;
   return p;
 }
 vec4 project(vec3 p){
   float distanceZ=8.89-1.75*pulse(time-9.14,.55)-1.29*smoothstep(11.06,11.95,time);
   float w=distanceZ-p.z;
   p.y+=.19-.13*releaseTime()+.305*sin(time*2.2)*releaseTime();
   p.x+=.17*cos(time*2.41)*releaseTime();
   return vec4(2.12*p.xy*vec2(1.77777778,1.),1.004*w-.2004,w);
 }
 `;
 const carving=camera+`
 layout(location=0) in vec3 aPos;
 layout(location=1) in vec3 aNormal;
 layout(location=2) in vec2 aUV;
 layout(location=3) in vec3 info;
 out vec3 normal;
 out vec3 eye;
 out vec3 local;
 out vec2 tex;
 flat out vec3 kind;
 void main(){
   vec3 p=aPos,n=aNormal;
   float leap=releaseTime(),part=info.y;
   if(part>.5&&part<2.5){
     float speed=sin(6.6*(time-9.45))*strike();
     float angle=leap*(.169*sin(time*3.65)+.169)+.504*speed;
     float spin=leap*(time-7.9)*1.92;
     if(part>1.5)angle-=speed*.84+.26*leap*cos(4.2*time);
     p.xz=rot(spin)*p.xz;n.xz=rot(spin)*n.xz;
     p.y-=1.15;
     p.xy=rot(angle)*p.xy;n.xy=rot(angle)*n.xy;
     p.y+=1.15;
     p.z+=.366+.751*leap;
     p.y-=.197-.108*leap;
   }else if(part>2.5){
     p.xz=rot(.527*(time-8.)+.092*sin(5.*time))*p.xz;
     n.xz=rot(.527*(time-8.)+.092*sin(5.*time))*n.xz;
     p.y+=.27*leap*sin(p.x*1.63+4.56*time)+.25-1.02*smoothstep(9.29,10.64,time);
   }
   p=axis(p);normal=axis(n);local=aPos;tex=aUV;kind=info;
   gl_Position=project(p);
   eye=vec3(-p.xy,gl_Position.w);
 }`;
 const alloy=base+`
 in vec3 normal;
 in vec3 eye;
 in vec3 local;
 in vec2 tex;
 flat in vec3 kind;
 out vec4 frag;
 float softbox(vec3 r,vec3 axisL,float w,float height){
   vec3 side=normalize(cross(axisL,vec3(0,1,0)));
   vec3 up=cross(side,axisL);
   return smoothstep(.24,.9,dot(r,axisL))*(1.-smoothstep(w*.51,w,abs(dot(r,side))))*(1.-smoothstep(height*.74,height,abs(dot(r,up))));
 }
 void main(){
   float m=kind.x;
   bool rock=m<.5, gold=abs(m-1.)<.2||m>3.5;
   vec3 V=normalize(eye);
   vec3 map=texture(wear,tex*.628+local.xy*.047).rgb-.5;
   vec3 cuts=texture(wear,(rot(.79)*tex)*.193+local.yz*.33).rgb-.5;
   float d=noise(local.xy*16.+local.z*12.);
   float pit=noise(local.zy*68.+local.x*54.);
   float marks=abs(map.b)+abs(cuts.b);
   vec3 perturb=vec3(map.rg,cuts.r);
   float grooves=sin(1351.*local.y+1.3*cuts.g);
   vec3 N=normalize(normal+perturb*(rock ? .292 : .062)+vec3(map.b,-cuts.b,0.)*.47);
   if(gold)N=normalize(N+vec3(0.,grooves*.013,0.));
   vec3 R=reflect(-V,N);
   float fres=pow(1.-sat(dot(N,V)),3.);
   vec3 albedo=gold?vec3(1.,.572,.149):vec3(.77,.847,.974);
   if(rock)albedo=mix(vec3(.366,.322,.273),vec3(.621,.622,.595),d);
   else if(abs(m-3.)<.1)albedo*=.27;
   float rough=rock ? .31 : .029+.041*d+.11*marks;
   vec3 key=normalize(vec3(-.783,.671,.17+.416*sin(time*2.91)));
   vec3 fill=normalize(vec3(.89,.28,-.34));
   vec3 strip=normalize(vec3(.57*sin((time-7.)*3.26),.26,1.));
   float l=max(0.,dot(N,key));
   float cool=max(0.,dot(N,fill));
   float side=softbox(R,key,.124+rough,.87);
   float outline=softbox(R,fill,.152+rough,.84);
   float moving=softbox(R,strip,.074+rough,.637);
   float halo=softbox(R,normalize(vec3(-.1,.75,-.86)),.97,.135+rough);
   float rim=pulse(R.y+.175*R.x+.324,rough+.031)*smoothstep(.06,.9,-R.x);
   float pool=pulse(R.x+.45*R.z-.2,.273+rough)*smoothstep(-.4,.83,R.y);
   float sheen=pow(max(dot(R,key),0.),7.)+pow(max(dot(R,strip),0.),16.);
   float wall=.033+.15*smoothstep(.25,.78,R.y)+.146*smoothstep(.12,.96,-R.y);
   vec3 reflected=vec3(wall*.45+.39*sheen+.39*pool);
   reflected+=vec3(1.,.91,.705)*(side*2.23+.697*rim+3.03*halo);
   reflected+=vec3(1.,.958,.913)*moving*1.93+ice*outline*2.63;
   vec3 diffuse=vec3(.016+.16*l)+ice*.052*cool;
   vec3 light=albedo*diffuse;
   if(rock){
     float veins=abs(noise(local.xy*vec2(19.,44.)+d*1.47)-.46);
     float age=(.31+.42*pit+.25*d+.2*map.y)*(.59+.41*smoothstep(.012,.063,veins));
     light=albedo*(vec3(.027)+vec3(.566,.426,.298)*l+ice*.31*cool)*age;
     light+=reflected*(.006+.054*fres+.034*pit);
     light*=smoothstep(-3.45,-1.82,local.y)*(.61+.39*smoothstep(-.34,.35,local.z));
   }else{
     light+=reflected*mix(albedo,vec3(1.),fres*.62)*(.83+.11*d+.093*map.y-.27*marks);
     light+=.145*ice*fres*(.27+cool);
     if(gold){
       light*=.91+.112*pit+.055*grooves-.102*smoothstep(.6,.77,d);
       if(local.y<-.326&&local.y>-.477&&kind.y<1.5){
         float band=sin(219.*tex.x+17.*sin(local.y*26.));
         light*=.731+.26*band;
       }
     }
     if(m>3.5)light*=.28*smoothstep(.52,.98,-local.y)+.042;
     if(kind.y>2.5){
       float trace=pulse(fract(.116*tex.x-1.15*time)-.5,.047);
       light+=albedo*(.051+trace*1.73);
     }
   }
   light+=marks*vec3(.096,.074,.05)*(.17+l+cool);
   light*=kind.z;
   frag=vec4(light/3.,1.);
 }`;
 const mist=camera+`
 uniform float scalePx;
 out vec3 hue;
 out float spark;
 void main(){
   float id=float(gl_VertexID);
   float u=hash(vec2(id,13.)),v=hash(vec2(67.,id)),w=hash(vec2(id,44.));
   float lane=hash(vec2(id,105.));
   float age=time-7.57;
   float e=age+smoothstep(9.45,9.99,time)*.5;
   float a=6.283185*u+e*(.59+.16*v);
   float outwards=1.62*exp(-sq((time-9.67-.365*w)/.368));
   float radius=1.835+1.001*lane+outwards+.126*sin(5.*a+3.7*time);
   float y=(v-.5)*(.26+1.56*pow(w,4.))+.425*sin(a*2.+e)+.53*sin(a-1.)-1.022;
   if(lane>.744){y=(v-.47)*7.35;radius*=1.31;}
   vec3 p=vec3(radius*sin(a),y,radius*cos(a));
   p.xy=rot(.315*sin(e*.76))*p.xy;
   if(id<3600.){
     float k=floor(id/600.),f=mod(id,600.)/599.;
     a=f*3.71+e*.794+1.52;
     p=vec3((2.31+.022*k)*sin(a),-.91+.761*sin(a+e)+.083*sin(f*21.+k*.32+time*6.)+.016*k,(2.37+.125*k)*cos(a));
     p.xy=rot(.52)*p.xy;
   }
   p=axis(p);
   gl_Position=project(p);
   spark=id<3600. ? .386 : .31+.64*w;
   float sz=id<3600.?1.94:1.18+4.6*pow(v,12.);
   gl_PointSize=max(1.,sz*scalePx*8./gl_Position.w);
   hue=mix(honey,ice,step(.763,lane))*(.26+.681*pow(abs(sin(17.*w+4.2*time)),8.)+outwards*.41);
   if(id<3600.)hue*=.53;
 }`;
 const particle=base+`
 in vec3 hue;
 in float spark;
 out vec4 frag;
 void main(){
   vec2 p=gl_PointCoord*2.-1.;
   float r=sat(1.-dot(p,p));
   frag=vec4(hue*r*r*spark/3.,1.);
 }`;
 return {plane,finish,carving,alloy,mist,particle};
})();
