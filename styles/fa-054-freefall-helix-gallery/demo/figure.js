'use strict';

const Figure = (() => {
  const {group,part,loft,skin,TAU}=Model;
  const graphite=skin('#34353a',.35,.72), satin=skin('#242529',.46,.54);
  const black=skin('#14161b',.34,.6), rubber=skin('#17181c',.84,.12);
  const titanium=skin('#71747b',.29,.86);
  const nickel=skin('#aa9d8c',.30,.80), carbon=skin('#34353a',.74,.22);
  const lens=skin('#141923',.085,.98,1), optic=skin('#fff2dd',.1,.1,2);
  const rose=skin('#ff295e',.52,.32), roseDark=skin('#b70c48',.53,.31), sole=skin('#cc1650',.79,.1), roseLight=skin('#ff6688',.50,.28);
  const lamp=skin('#ff466e',.1,.1,2);
  const R=Math.PI/2;
  const dyn=(parent,p,r)=>{ const o=group(parent,p,r); o.dynamic=true; return o; };
  const geo=(parent,shape,m,p,s,r)=>part(parent,shape,m,p,s,r);
  const box=(g,m,p,s,r)=>geo(g,'box',m,p,s,r);
  const ball=(g,m,p,s,r)=>geo(g,'ball',m,p,s,r);
  const tube=(g,m,p,s,r)=>geo(g,'tube',m,p,s,r);
  const hull=(profiles,e)=>loft(profiles,e);
  const chestHull=hull([[-.49,.21,.17],[-.46,.37,.27],[-.33,.50,.34],[-.07,.62,.36],[.17,.72,.40],[.32,.67,.36],[.42,.51,.29],[.44,.28,.24],[.44,.008,.008]],.63);
  const headHull=hull([[-.48,.01,.01],[-.48,.36,.29],[-.40,.49,.39],[-.22,.59,.47],[-.02,.65,.505],[.18,.64,.49],[.30,.575,.45],[.399,.483,.35],[.452,.35,.26],[.48,.20,.16],[.483,.01,.01]],.68);
  const pod=hull([[-.5,.01,.01],[-.5,.36,.35],[-.45,.441,.43],[-.28,.48,.49],[.14,.50,.5],[.34,.46,.46],[.46,.38,.38],[.50,.26,.27],[.50,.01,.01]],.70);
  const thigh=hull([[-.50,.01,.01],[-.50,.29,.31],[-.42,.39,.40],[-.26,.47,.47],[.01,.50,.50],[.30,.437,.44],[.45,.385,.37],[.50,.29,.29],[.50,.01,.01]],.68);
  const toe=hull([[-.19,.01,.01,.16],[-.19,.255,.416,.18],[-.14,.287,.469,.183],[-.06,.298,.471,.17],[.017,.285,.434,.153],[.10,.257,.336,.08],[.17,.218,.26,.01],[.20,.18,.20,-.02],[.201,.01,.01,-.02]],.64);
  const outsole=hull([[-.238,.01,.01,.19],[-.238,.258,.425,.18],[-.204,.289,.47,.17],[-.15,.3,.484,.17],[-.126,.286,.462,.17],[-.126,.01,.01,.17]],.62);
  function pin(g,p,r=.052,side=0) {
    const rotation=side?[0,0,-side*R]:[R,0,0];
    tube(g,titanium,p,[r*2,.025,r*2],rotation);
    const q=side?[p[0]+side*.017,p[1],p[2]]:[p[0],p[1],p[2]+.017];
    geo(g,'bolt',black,q,[r*1.02,.016,r*1.02],rotation);
  }
  function decal(text,caption,bg,fg) {
    const c=document.createElement('canvas'); c.width=384;c.height=144;
    const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;
    g.font='bold 84px Arial'; g.fillText(text,14,89);g.font='bold 25px monospace';g.fillText(caption,17,125);
    for(let i=0;i<12;i++)g.fillRect(290+i*6,21,i%3?2:4,60);return c;
  }
  function printOn(g,tex,p,s,r=[0,0,0]) {
    const o=geo(g,'plane',satin,p,[s[0],s[0]*tex.height/tex.width,1],r); o.print=tex;
  }
  function axle(g,p,diam,width) {
    tube(g,rubber,p,[diam,width,diam],[0,0,R]);
    for(const side of [-1,1]) {
      const x=p[0]+side*width*.5;
      tube(g,titanium,[x,p[1],p[2]],[diam*.88,.05,diam*.88],[0,0,R]);
      tube(g,black,[x+side*.032,p[1],p[2]],[diam*.65,.032,diam*.65],[0,0,R]);
      geo(g,'bolt',nickel,[x+side*.052,p[1],p[2]],[diam*.30,.025,diam*.30],[0,0,R]);
    }
  }
  function helmet(parent,label) {
    const g=dyn(parent,[0,1.55,.01],[0,.28,0]);
    geo(g,headHull,graphite,[0,0,0],[1.05,1.02,1.03]);
    // Separate pressure shell, brow gasket, mirrored glazing and chin guard.
    geo(g,'glass',rubber,[0,-.033,.104],[1.389,.452,1.01]);
    geo(g,'glass',titanium,[0,-.025,.124],[1.37,.382,1.004]);
    geo(g,'glass',lens,[0,-.023,.139],[1.356,.347,1.005]);
    const brow=hull([[0,.62,.43],[.032,.657,.50],[.104,.636,.496],[.148,.582,.46]],.68);
    geo(g,brow,black,[0,.145,.01],[1.055,1,1.045],[-.04,0,0]);
    // Two small integrated optical arrays follow the visor's curvature.
    for(const side of [-1,1]) {
      const a=side*.50;
      const eye=group(g,[.674*Math.sin(a),-.033,.14+.512*Math.cos(a)],[0,a*.79,-side*.036]);
      box(eye,black,[0,0,.008],[.204,.066,.021]);
      for(let i=0;i<3;i++)box(eye,i===0&&side===1?lamp:optic,[-.064+i*.062,0,.023],[.042,.026,.012]);
      const ear=group(g,[side*.637,-.021,-.11],[0,0,-side*R]);
      tube(ear,black,[0,0,0],[.525,.17,.525]);
      tube(ear,titanium,[0,.092,0],[.46,.055,.46]);
      tube(ear,graphite,[0,.134,0],[.398,.044,.398]);
      tube(ear,rubber,[0,.161,0],[.248,.027,.248]);
      geo(ear,'bolt',nickel,[0,.187,0],[.137,.040,.137]);
      for(let i=0;i<7;i++) {
        const t=i*TAU/7; tube(ear,black,[.174*Math.cos(t),.163,.174*Math.sin(t)],[.031,.016,.031]);
      }
      box(g,satin,[side*.517,-.27,.245],[.173,.255,.26],[.15,side*.38,-side*.26]);
      pin(g,[side*.50,-.243,.388],.029);
      for(let i=0;i<3;i++)box(g,rubber,[side*(.39+i*.046),.293-.018*i,.346-.041*i],[.021,.027,.145],[-.58,side*.16,side*.08]);
    }
    const jaw=group(g,[0,-.318,.365],[-.21,0,0]);
    geo(jaw,pod,satin,[0,0,0],[.755,.213,.216]);
    for(let i=-3;i<=3;i++)box(jaw,rubber,[i*.069,-.012,.107-.010*i*i],[.029,.072,.015],[0,i*.11,0]);
    box(g,titanium,[-.36,.409,-.065],[.123,.064,.38],[-.10,0,.19]);
    box(g,black,[-.36,.454,-.106],[.083,.055,.19],[-.11,0,.19]);
    printOn(g,label,[.292,.288,.431],[.217,.082,1],[-.49,.17,.015]);
    return g;
  }
  function torso(parent,label) {
    const chest=dyn(parent,[0,0,0],[0,0,0]);
    geo(chest,chestHull,graphite,[0,.716,0],[1,1,1]);
    // Collar floats on a telescopic stack visible between the helmet and shoulders.
    for(let i=0;i<5;i++)tube(chest,i%2?rubber:titanium,[0,1.126+i*.052,0],[.56-.018*i,.07,.51-.016*i]);
    geo(chest,pod,black,[0,.989,-.075],[1.12,.30,.70]);
    for(const side of [-1,1]) {
      box(chest,black,[side*.604,.88,.03],[.24,.34,.54],[0,side*.1,-side*.21]);
      const plate=group(chest,[side*.343,.816,.345],[.10,side*.28,-side*.072]);
      geo(plate,pod,satin,[0,0,0],[.62,.41,.13]);
      box(plate,titanium,[0,-.142,.058],[.40,.019,.022]);
      pin(plate,[side*.192,.100,.058],.025);
      if(side===-1)printOn(plate,label,[-.015,.010,.080],[.342,.125,1]);
      else {
        for(let i=0;i<4;i++)box(plate,rubber,[-.149+i*.089,.012,.073],[.045,.134,.022],[0,0,-.30]);
        box(plate,lamp,[-.085,-.102,.074],[.10,.019,.011]);
      }
      for(let i=0;i<3;i++) {
        box(chest,black,[side*(.47-i*.036),.56-i*.078,.22],[.120,.033,.15],[0,side*.48,side*.3]);
      }
    }
    geo(chest,pod,black,[0,.18,-.015],[.77,.44,.56]);
    for(let i=0;i<4;i++)geo(chest,pod,i%2?carbon:satin,[0,.032+i*.083,.012],[.87+.011*i,.085,.61+.012*i]);
    geo(parent,pod,graphite,[0,-.140,-.006],[1.04,.455,.74]);
    box(parent,black,[0,-.075,.351],[.745,.118,.064]);
    for(let i=0;i<5;i++)box(parent,i===0?nickel:titanium,[-.247+i*.064,-.073,.393],[.025,.066,.013],[0,0,-.27]);
    geo(parent,pod,satin,[0,-.258,.276],[.47,.246,.21]);
    return chest;
  }
  function segment(parent,kind,side) {
    const g=dyn(parent,[0,0,0],[0,0,0]);
    const sizes={upper:[.49,.57],fore:[.455,.61],thigh:[.64,.84],shin:[.53,.82]};
    const [w,L]=sizes[kind]; g.length=L;
    tube(g,black,[0,L*.5,0],[w*.60,L,w*.60]);
    for(const t of [.12,.19,.79,.86])tube(g,t===.79?titanium:rubber,[0,L*t,0],[w*.69,.04,w*.66]);
    geo(g,kind==='thigh'?thigh:pod,kind==='fore'||kind==='thigh'?graphite:satin,[0,L*.52,0],[w,L*.75,w*.88]);
    const at=group(g,[side*w*.38,L*.50,.075],[0,side*.53,0]);
    geo(at,pod,kind==='thigh'?black:graphite,[0,0,0],[w*.22,L*.52,w*.48]);
    pin(g,[side*w*.49,L*.53,.035],w*.068,side);
    if(kind==='shin' || kind==='thigh') {
      geo(g,pod,black,[0,L*.47,w*.35],[w*.67,L*.58,.148]);
      geo(g,pod,graphite,[0,L*.47,w*.40],[w*.51,L*.55,.129]);
      for(let i=0;i<3;i++)box(g,rubber,[side*w*.095,L*(.41+i*.079),w*.47],[w*.22,.026,.019],[0,side*.17,-side*.14]);
    } else {
      box(g,black,[0,L*.48,w*.412],[w*.45,L*.48,.058],[0,0,side*.053]);
      for(let i=0;i<3;i++)box(g,i===0?titanium:carbon,[0,L*(.37+i*.10),w*.48],[w*.27,.020,.017]);
    }
    return g;
  }
  function hand(parent,side) {
    const g=dyn(parent,[0,0,0],[0,0,0]);
    tube(g,titanium,[0,.028,0],[.200,.135,.190]);
    geo(g,pod,black,[0,.170,0],[.303,.292,.177]);
    geo(g,pod,graphite,[0,.197,-.056],[.29,.263,.112]);
    box(g,carbon,[0,.173,.085],[.18,.115,.025]);
    // Independent metacarpals and two articulated phalanges per finger.
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*.069,L=[.118,.141,.132,.102][i];
      const finger=group(g,[side*x,.285-.016*Math.abs(i-1.35),0],[.18+.08*i,0,-side*(i-1.5)*.17]);
      ball(finger,titanium,[0,0,0],[.075,.074,.074]);
      geo(finger,pod,satin,[0,L*.52,0],[.064,L,.072]);
      const tip=group(finger,[0,L,0],[.49+i*.08,0,0]);
      ball(tip,titanium,[0,0,0],[.057,.06,.06]);
      geo(tip,pod,graphite,[0,L*.45,0],[.056,L*.85,.062]);
    }
    const thumb=group(g,[-side*.124,.13,.016],[.28,0,side*.86]);
    geo(thumb,pod,graphite,[0,.060,0],[.10,.15,.093]);
    ball(thumb,titanium,[0,.128,0],[.080,.075,.085]);
    geo(thumb,pod,satin,[0,.170,.025],[.072,.109,.078],[.65,0,0]);
    return g;
  }
  function boot(parent,side) {
    const g=dyn(parent,[0,0,0],[0,0,0]);
    tube(g,rubber,[0,.134,-.017],[.31,.245,.31]);
    for(let i=0;i<3;i++)tube(g,i===1?titanium:black,[0,.20+i*.052,-.017],[.314-.022*i,.043,.310-.020*i]);
    geo(g,outsole,sole,[0,0,0],[1,1,1]);
    geo(g,toe,rose,[0,0,0],[1,1,1]);
    // Heel counter, tongue, three arched straps, split tread and side ribs.
    geo(g,pod,roseDark,[0,.021,-.19],[.515,.324,.225],[-.06,0,0]);
    geo(g,pod,roseLight,[0,.115,.087],[.309,.135,.418],[-.33,0,0]);
    for(let j=0;j<3;j++) {
      let z=.105+j*.106,y=.18-j*.048;
      box(g,roseDark,[0,y,z],[.36+.021*j,.049,.053],[-.24,0,side*.075]);
      box(g,roseLight,[side*.080,y+.021,z+.002],[.144,.021,.045],[-.24,0,side*.075]);
    }
    for(const d of [-1,1]) {
      for(let j=0;j<4;j++)box(g,roseDark,[d*(.278-.014*j),-.061,.02+j*.114],[.025,.071,.072],[-.21,d*.09,.05*d]);
      box(g,roseLight,[d*.277,-.121,.079],[.024,.030,.366],[-.05,0,0]);
      for(let j=0;j<6;j++) {
        const posZ=-.161+j*.126,w=.188-.040*Math.abs(j-2.6)/3;
        box(g,j%3?sole:roseDark,[d*.136,-.240,posZ],[w,.062,.091],[0,d*(j<3?.27:-.27),0]);
      }
    }
    box(g,roseDark,[0,-.238,.172],[.100,.044,.61]);
    return g;
  }
  function align(g,a,b) {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=Math.hypot(x,y,z);
    g.p=a; g.r=[Math.atan2(z,Math.hypot(x,y)),0,Math.atan2(-x,y)]; g.s[1]=d/g.length;
  }
  function build(root) {
    const g=dyn(root,[0,0,0],[0,0,0]),label=decal('054','FIGURE / NF','#27282a','#efefe6');
    const chest=torso(g,label),head=helmet(chest,label),arms=[],legs=[];
    for(const side of [-1,1]) {
      const a={side,upper:segment(chest,'upper',side),fore:segment(chest,'fore',side),hand:hand(chest,side)};
      a.shoulder=dyn(chest,[0,0,0]);
      axle(a.shoulder,[0,0,0],.43,.40);
      geo(a.shoulder,pod,graphite,[side*.028,.080,-.017],[.57,.435,.54],[0,0,-side*.34]);
      box(a.shoulder,carbon,[side*.13,.142,.211],[.208,.074,.044],[0,side*.36,-side*.27]);
      a.elbow=dyn(chest,[0,0,0]); axle(a.elbow,[0,0,0],.321,.33);
      arms.push(a);
      const leg={side,upper:segment(g,'thigh',side),lower:segment(g,'shin',side),foot:boot(g,side)};
      leg.hip=dyn(g,[0,0,0]); axle(leg.hip,[0,0,0],.386,.357);
      leg.knee=dyn(g,[0,0,0]); axle(leg.knee,[0,0,0],.389,.416);
      geo(leg.knee,pod,satin,[0,-.022,.136],[.425,.353,.218],[-.18,0,0]);
      box(leg.knee,titanium,[0,-.008,.244],[.183,.023,.018]);
      legs.push(leg);
    }
    function pose(t) {
      const u=t*TAU/12, wave=Math.sin(u),w2=Math.sin(u*2+.57),turn=Math.cos(u-.42);
      g.p=[.108*Math.sin(u+.2),-.07+.142*Math.sin(2*u-.47),.13*Math.cos(u+.28)];
      g.r=[-.065+.184*wave,.115+.54*Math.sin(u+.61),.023+.188*Math.sin(u-.49)];
      chest.r=[-.057+.09*w2,.085*turn,.041*Math.cos(u+.15)];
      head.r=[-.055+.135*Math.sin(u+.35),.27+.426*Math.cos(u+.27),-.082+.076*w2];
      for(const a of arms) {
        const d=a.side,lift=Math.sin(u+.68+(d<0?0:2.48));
        const sh=[d*.717,.907,-.052];
        const el=[d*(1.08+.11*turn),.97+.39*lift,.025+.165*Math.cos(u+d)];
        const wr=[d*(1.37+.14*Math.cos(u+d)),1.36+.70*lift,.13+.24*Math.sin(u+d*.86)];
        a.shoulder.p=sh;a.elbow.p=el;align(a.upper,sh,el);align(a.fore,el,wr);
        a.hand.p=wr;a.hand.r=[.16+.31*wave,d*.34,-d*(.29+.37*turn)];
      }
      for(const leg of legs) {
        const d=leg.side, lift=.5+.5*Math.sin(u+d*1.35);
        const hip=[d*.335,-.225,-.011];
        const knee=[d*(.559+.23*lift),-1.09+.55*lift,.273+.68*lift];
        const ankle=[d*(.39+.64*lift),-1.915+.788*lift,.016+.48*lift-.14*turn];
        leg.hip.p=hip;leg.knee.p=knee;align(leg.upper,hip,knee);align(leg.lower,knee,ankle);
        leg.foot.p=[ankle[0],ankle[1]-.107,ankle[2]+.003];
        leg.foot.r=[.34-.905*lift+.22*wave,d*(.236+.16*turn),d*(.113+.125*lift)];
      }
    }
    return {pose};
  }
  return {build};
})();
