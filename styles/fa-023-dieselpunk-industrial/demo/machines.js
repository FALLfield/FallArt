'use strict';

const HALF_PI=Math.PI/2;
function hexBolt(g,x,y,z,r=.061,mat=P.gunmetal,angle=0){
  g.disc(x,y,z,r*1.21,r*.24,P.blackIron,18,.005);
  g.at(x,y,z+r*.39,HALF_PI,angle,0,()=>g.cyl(0,0,0,r,r*.57,mat,6,r*.115));
}
function screw(g,x,y,z,r=.045,angle=.35,mat=P.steel){
  g.disc(x,y,z,r,r*.28,P.blackIron,20,.003);
  g.disc(x,y,z+r*.18,r*.91,r*.31,mat,24,r*.12);
  g.at(x,y,z+r*.345,0,0,angle,()=>{
    g.box(0,0,0,r*1.6,r*.21,.002,P.dark,.001,.0003);
    g.box(0,-r*.11,.001,r*1.42,r*.034,.001,P.silver,.0003,.0002);
  });
}
function fastenCorners(g,x,y,z,w,h,r,hex=false){
  for(const i of [-1,1])for(const j of [-1,1]){
    if(hex)hexBolt(g,x+i*w/2,y+j*h/2,z,r,P.gunmetal,.15+i*j*.21);
    else screw(g,x+i*w/2,y+j*h/2,z,r,.3+i*.48+j*.74);
  }
}
function topNut(g,x,y,z,r=.075,mat=P.brass){
  g.cyl(x,y,z,r*1.22,.024,P.iron,20,.003);
  g.cyl(x,y+r*.46,z,r,r*.80,mat,6,.008);
  g.cyl(x,y+r*.94,z,r*.47,r*.42,P.gunmetal,14,.004);
}
function spring(g,x,y,z,r,h,turns,wire,mat){
  const points=[],n=turns*13;
  for(let i=0;i<=n;i++){const a=i/n*TAU*turns;points.push([x+r*Math.cos(a),y+h*i/n,z+r*Math.sin(a)]);}
  g.tube(points,wire,mat,7);
}
function pipeJoint(g,x,y,z,r){
  g.cyl(x,y,z,r*1.36,r*1.6,P.oldBrass,6,.009);
  g.cyl(x,y+r*.98,z,r*1.16,r*.38,P.gold,24,.008);
}
function nameplate(g,x,y,z,w,h,id){
  g.box(x,y,z,w,h,.041,P.oldBrass,.032,.009);
  g.print(x,y,z+.022,w-.035,h-.035,id,P.ink);
  for(const s of [-1,1])screw(g,x+s*(w/2-.070),y,z+.028,.025,s*1.27,P.oldBrass);
}
function hand(g,r,mat){
  g.blade([[-.026,-r*.2],[.026,-r*.2],[.008,r],[-.008,r]],.009,mat,.002);
}

// The engine is built from the sump upward so the bronze manifold casts its
// own shadow over the two independent inspection covers and pushrod trains.
function engineScene(){
  const g=new Casting(),groups=[g];
  g.box(0,0,-1.65,8,8,.18,P.blackIron,.02);
  g.box(0,2.52,-.96,5.7,.31,1.03,P.oldBrass,.10,.05);
  g.box(0,2.73,-1.01,5.8,.18,1.24,P.darkTeal,.045,.028);
  for(let i=-9;i<=9;i++)screw(g,i*.28,2.52,-.425,.037,i*.8,P.brass);
  // Receding cooling fins and return pipes are visible in the gaps between castings.
  for(const side of [-1,1]){
    g.box(side*2.08,0,-.44,.47,4.8,.82,P.blackIron,.06);
    for(let i=0;i<49;i++)g.box(side*2.08,-2.22+i*.095,.005,.49,.029,.10,P.gunmetal,.008,.004);
    g.box(side*2.35,.05,.03,.085,5.1,.21,P.oldBrass,.028,.014);
    g.pipe([[side*1.67,-2.58,-.47],[side*1.68,.95,-.5],[side*1.61,1.94,-.48],[side*1.33,2.17,-.44],[side*.52,2.22,-.40]],.083,P.copper,8,24);
    for(let i=0;i<3;i++)pipeJoint(g,side*1.68,-1.6+i*1.21,-.48,.087);
  }
  g.box(0,-1.86,-.06,3.68,.76,1.4,P.darkTeal,.23,.09);
  g.box(0,-1.54,-.01,3.58,.13,1.48,P.blackIron,.052,.022);
  g.box(0,-1.43,.01,3.61,.15,1.51,P.head,.048,.022);
  g.box(0,-2.39,-.10,3.44,.63,1.29,P.iron,.18,.075);
  for(let i=-6;i<=6;i++)g.box(i*.245,-2.40,.544,.047,.44,.079,P.gunmetal,.022,.013);
  for(let i=-4;i<=4;i++)hexBolt(g,i*.405,-1.41,.781,.062,P.steel,i*.6);
  g.box(0,-2.77,.22,5.10,.14,1.30,P.red,.042,.023);
  g.box(0,-2.92,.08,5.29,.20,1.54,P.red,.041,.023);
  for(let i=-5;i<=5;i++)hexBolt(g,i*.47,-2.90,.86,.066,P.oldBrass,i);
  nameplate(g,-.03,-1.91,.67,1.34,.49,0);

  for(const s of [-1,1]){
    const x=s*.826;
    // Barrel, raised flange, seam gasket, and swept bell-shaped water jacket.
    g.lathe(x,0,-.01,[[-1.39,.65],[-1.26,.72,.6],[-1.13,.72],[-1.06,.65],[-.72,.65],[-.44,.71],[.87,.71],[1.02,.77,.6],[1.10,.77]],P.teal,64);
    g.box(x,.16,.14,1.42,1.86,1.16,P.teal,.28,.11);
    g.box(x,.99,.035,1.52,.205,1.42,P.head,.115,.046);
    g.box(x,1.098,.04,1.49,.048,1.39,P.seal,.096,.015);
    g.box(x,1.19,.04,1.52,.162,1.43,P.head,.113,.033);
    g.lathe(x,1.24,-.01,[[0,.71],[.08,.72,.7],[.15,.66],[.32,.61],[.48,.52],[.56,.43],[.59,.36,.7],[.6,0]],P.head,64);
    g.cyl(x,1.864,-.01,.368,.065,P.blackIron,40);
    g.cyl(x,1.924,-.01,.341,.071,P.head,40);
    g.cyl(x,2.006,-.01,.126,.11,P.oldBrass,6);
    g.cyl(x,2.097,-.01,.071,.13,P.ceramic,24);
    for(let i=0;i<4;i++)g.cyl(x,2.05+i*.041,-.01,.087,.020,P.cream,20,.005);
    g.pipe([[x,2.17,-.01],[x+.05*s,2.3,-.02],[x+.18*s,2.34,-.11],[x+.30*s,2.2,-.51],[x+.43*s,1.58,-.69]],.029,P.wire,7);
    for(const i of [-1,1])for(const j of [-1,1])topNut(g,x+i*.56,1.28,j*.49,.079,P.gunmetal);
    // Two inspection covers each have a raised bead, an oil-dark gasket and studs.
    g.box(x,.03,.731,.844,1.142,.073,P.seal,.091,.013);
    g.box(x,.04,.784,.824,1.116,.088,P.head,.084,.022);
    g.box(x,.04,.831,.717,.987,.041,P.teal,.080,.014);
    fastenCorners(g,x,.045,.837,.667,.917,.053,true);
    for(const i of [-1,1])hexBolt(g,x+i*.331,.054,.851,.046,P.iron,i);
    for(const k of [-1,1]){
      g.box(x+k*.48,-.743,.543,.24,.096,.10,P.head,.04);
      topNut(g,x+k*.49,-1.30,.41,.067,P.oldBrass);
    }
    // Port flange, collar and a warm collector sweeping forward toward the lens.
    g.box(x,1.418,.582,.74,.54,.13,P.iron,.21,.041);
    g.box(x,1.419,.666,.75,.51,.104,P.oldBrass,.20,.032);
    for(const i of [-1,1])hexBolt(g,x+i*.294,1.414,.727,.067,P.steel,i+.19);
    g.disc(x,1.41,.773,.232,.162,P.oldBrass,56,.021);
    g.pipe([[x,1.416,.75],[x,1.413,.9],[x-.045*s,1.356,1.035],[x-.25*s,1.19,1.16],[s*.36,.994,1.205],[s*.145,.812,1.226],[s*.079,.71,1.225]],.178,P.brass,9,44);
    // External rockers and their return springs at the outer edge of each cylinder.
    const u=x+s*.548;
    g.box(u,.68,.643,.254,.39,.25,P.darkTeal,.08,.034);
    g.disc(u,.767,.823,.135,.145,P.iron,32);
    hexBolt(g,u,.767,.922,.079,P.gold);
    g.tube([[u-s*.056,-1.315,.795],[u-s*.056,.541,.795]],.019,P.steel,10);
    g.cyl(u-s*.056,.477,.795,.067,.047,P.oldBrass,24);
    spring(g,u-s*.056,.505,.795,.058,.30,8,.014,P.blackIron);
    // Upper feed lines bend into the shadows above the heads.
    g.pipe([[x+s*.39,1.58,-.08],[x+s*.45,1.945,.023],[x+s*.355,2.072,.11],[x+s*.18,2.09,.14]],.024,P.wire,7);
  }
  // Separate brass mixing chamber, retaining flange, downpipe and drain cock.
  g.lathe(0,.24,1.222,[[0,.152],[.07,.192,.6],[.14,.184],[.20,.205],[.31,.211],[.44,.242],[.53,.233],[.60,.198],[.63,.156],[.64,0]],P.gold,64);
  g.cyl(0,.388,1.222,.271,.075,P.blackIron,48);
  g.cyl(0,.425,1.222,.277,.053,P.brass,48);
  for(const k of [-1,1])topNut(g,k*.208,.45,1.33,.052,P.oldBrass);
  g.pipe([[0,.30,1.22],[0,.075,1.22],[-.01,-.16,1.21],[-.091,-.28,1.19],[-.311,-.316,1.145],[-.45,-.29,.94]],.12,P.oldBrass,8,32);
  pipeJoint(g,0,.052,1.22,.119);
  g.cyl(.265,-.28,1.06,.155,.372,P.brass,48,.032);
  g.cyl(.265,-.082,1.06,.174,.046,P.gold,40);
  pipeJoint(g,.265,-.52,1.06,.055);
  g.pipe([[.265,-.55,1.06],[.24,-.81,1.05],[.11,-1.15,1.04],[-.32,-1.47,.93],[-.65,-1.82,.71],[-.74,-2.48,.59]],.032,P.copper,7);
  for(let i=0;i<3;i++){
    const y=-.86-i*.139;
    g.pipe([[-1.94,y+.47,.43],[-1.69,y+.235,.69],[-1.42,y+.04,.848],[-.95,y,.879],[.57,y-.04,.89],[1.31,y-.03,.81],[1.65,y-.19,.53]],.018+i*.002,P.steel,6,10);
  }
  for(const x of [-1.04,.61]){
    g.box(x,-1.04,.90,.091,.57,.065,P.oldBrass,.024,.01);
    for(const y of [-.86,-1.22])screw(g,x,y,.94,.028,.32);
  }
  // An oblique oil-pressure takeoff above the left bank.
  g.pipe([[-1.49,1.61,-.15],[-1.52,1.985,-.15],[-1.30,2.18,-.11],[-1.24,2.26,-.03]],.047,P.brass,7);
  const gauge=M.chain(M.translate(-1.19,2.18,-.04),M.ry(.20),M.rx(-.075));
  g.inFrame(gauge,()=>{
    g.disc(0,0,0,.301,.15,P.blackIron,64);
    g.disc(0,0,.078,.296,.055,P.brass,64);
    g.disc(0,0,.110,.269,.02,P.iron,64);
    g.print(0,0,.122,.511,.511,1,P.ink,true);
    g.disc(0,0,.135,.03,.018,P.blackIron,20);
  });
  const needle=new Casting(t=>M.chain(gauge,M.translate(0,0,.136),M.rz(-.73+.036*Math.sin(t*21))));
  hand(needle,.189,P.blackIron);groups.push(needle);
  for(const s of [-1,1]){
    const u=s*1.374;
    const rocker=new Casting(t=>M.chain(M.translate(u,.767,.879),M.rz(s*(.54+.14*Math.sin(t*10.1+s*1.6)))));
    rocker.box(-.066,0,0,.251,.066,.057,P.gunmetal,.03,.012);
    rocker.disc(-.156,0,.013,.049,.066,P.iron,22);
    groups.push(rocker);
  }
  return groups;
}

function wheelScene(){
  const g=new Casting(), groups=[g];
  // Window frame lies well behind the belt. Alternating panes retain some colour
  // even where the shoulder of the film response clips the brightest daylight.
  g.box(0,0,-3.27,15,11,.26,P.green,.025);
  g.box(-.4,2.47,-3.01,10,3.57,.32,P.iron,.025);
  for(let row=0;row<2;row++)for(let col=0;col<8;col++){
    g.box(-4.5+col*1.20,1.68+row*1.55,-2.807,1.135,1.477,.028,(col+row)%3===0?P.pane:P.light,.012,.004);
  }
  for(let col=0;col<=8;col++)g.box(-5.1+col*1.2,2.45,-2.714,.051,3.38,.194,P.green,.01,.005);
  g.box(-.4,2.46,-2.684,10.1,.09,.23,P.darkTeal,.012,.006);
  g.box(-.4,.81,-2.68,10.4,.173,.47,P.rust,.021,.01);
  g.box(-.38,.67,-2.60,10.4,.078,.54,P.blackIron,.014,.008);
  for(let i=0;i<5;i++){
    const x=-3.9+1.98*i;
    g.box(x,-1.27,-2.84,1.969,3.46,.17,i%2?P.green:P.darkTeal,.019,.008);
    for(const j of [-1,1])for(let k=0;k<5;k++)hexBolt(g,x+j*.905,-2.74+.69*k,-2.737,.046,P.iron,k*.32);
  }
  g.box(-.2,-2.49,-2.55,8,.18,.27,P.rust,.019);
  for(let i=0;i<2;i++){
    g.pipe([[-3.63,-1.83+i*.19,-2.43],[-2.89,-1.83+i*.19,-2.43],[-2.65,-1.72+i*.19,-2.43],[-2.65,-.69+i*.19,-2.43],[-2.48,-.48+i*.19,-2.43],[-1.43,-.48+i*.19,-2.43]],.032,P.oldBrass,6,12);
  }
  // Pillowed bearing stand and the massive foundation rail.
  g.box(.69,-2.58,-.73,2.45,.32,1.35,P.darkTeal,.075,.039);
  g.at(.69,-2.4,-.81,0,0,0,()=>g.blade([[-.93,0],[.89,0],[.38,2.27],[-.35,2.27]],.52,P.green,.064));
  for(const k of [-1,1])topNut(g,.69+k*.96,-2.393,-.30,.126,P.iron);
  g.box(0,-2.92,-.01,7,.38,1.49,P.red,.052,.028);
  g.box(0,-2.69,.02,7,.082,1.55,P.iron,.037,.017);
  g.disc(.86,-.37,-.61,.286,1.59,P.gunmetal);
  const origin=[.86,-.37,.10], phase=t=>.37+t*2.13+.047*Math.sin(t*4.26);
  const wheel=new Casting(t=>M.chain(M.translate(...origin),M.rz(phase(t))));
  // Revolve closed profiles to make a rolled tyre, its recessed grooves, and
  // an unbroken machined track. The hollow rim has a real inner wall.
  wheel.at(0,0,0,HALF_PI,0,0,()=>{
    wheel.lathe(0,0,0,[[-.235,1.68],[-.235,1.924,.55],[-.196,1.99,.9],[-.156,2.002], [.153,2.002],[.201,1.977,.96],[.232,1.919,.85],[.232,1.736,.45],[.192,1.681],[.143,1.665],[-.153,1.665],[-.235,1.68]],P.blackIron,144);
    wheel.lathe(0,0,0,[[.23,1.922,.78],[.241,1.929,.78],[.245,1.957,1],[.228,1.976,.86],[.197,1.990,.9]],P.steel,144);
    wheel.lathe(0,0,0,[[.232,1.744],[.24,1.751,.8],[.242,1.773,.7],[.232,1.783]],P.rust,144);
    for(const y of [-.138,-.088,.105])wheel.lathe(0,0,0,[[y,2.004],[y+.013,2.006]],P.gunmetal,144);
  });
  for(let i=0;i<7;i++){
    wheel.at(0,0,0,0,0,i*TAU/7,()=>{
      wheel.blade([[-.201,.193],[.109,.18],[.147,.46],[.156,1.24],[.211,1.581],[.298,1.717],[-.231,1.717],[-.124,1.52],[-.099,1.13],[-.135,.566]],.231,P.iron,.048);
      wheel.at(0,0,.114,0,0,0,()=>wheel.blade([[-.058,.31],[.038,.33],[.087,1.64],[-.039,1.64]],.062,P.blackIron,.023));
    });
  }
  // Cast-in balance weight follows a short sector inside the rim.
  for(let i=0;i<14;i++){
    const a=.15+i*.052,b=a+.053;
    const pt=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
    wheel.blade([pt(1.34,a),pt(1.71,a),pt(1.71,b),pt(1.34,b)],.312,P.blackIron,.009);
  }
  wheel.disc(0,0,.012,.399,.46,P.iron,64,.054);
  wheel.disc(0,0,.255,.333,.10,P.blackIron,64,.025);
  wheel.disc(0,0,.324,.277,.092,P.oldBrass,64,.02);
  wheel.disc(0,0,.585,.183,.479,P.gunmetal,64,.023);
  wheel.disc(0,0,.843,.19,.072,P.steel,64);
  wheel.disc(0,0,.898,.091,.06,P.iron,6,.008);
  for(let i=0;i<5;i++)hexBolt(wheel,.329*Math.cos(i*TAU/5),.329*Math.sin(i*TAU/5),.251,.047,P.gunmetal,i);
  groups.push(wheel);

  // Rear pulley and leather belt are set back from the connecting rod.
  g.at(1.45,.92,-1.61,HALF_PI,0,0,()=>{
    g.lathe(0,0,0,[[-.13,.8],[-.13,1.014,.7],[.13,1.014,.65],[.13,.8],[-.13,.8]],P.rust,72);
  });
  for(let i=0;i<6;i++)g.at(1.45,.92,-1.60,0,0,TAU*i/6,()=>g.box(0,.5,0,.13,.85,.17,P.iron,.04));
  g.disc(1.45,.92,-1.60,.21,.48,P.gunmetal,32);
  g.at(-.88,.333,-.55,0,0,.895,()=>{
    g.box(0,0,0,.087,7.98,.186,P.belt,.017,.009);
    g.box(-.037,0,.097,.014,7.98,.008,P.cream,.004,.002);
    for(let i=-12;i<13;i++)g.box(0,i*.314,.098,.032,.012,.005,P.iron,.002,.001);
  });

  // Offset crank pin and a fixed diagonal slide form a closed slider-crank.
  const crankR=.694, rodL=3.35, guide=[-.785,.619],zn=.59;
  const pinAt=t=>[origin[0]+crankR*Math.sin(phase(t)),origin[1]-crankR*Math.cos(phase(t))];
  const sliderAt=t=>{
    const r=V.sub(pinAt(t),origin.slice(0,2)),d=V.dot(r,guide);
    return V.add(origin.slice(0,2),V.mul(guide,d+Math.sqrt(rodL*rodL-crankR*crankR+d*d)));
  };
  const rod=new Casting(t=>{
    const p=pinAt(t),dir=V.sub(sliderAt(t),p);
    return M.chain(M.translate(p[0],p[1],zn),M.rz(Math.atan2(-dir[0],dir[1])));
  });
  rod.blade([[-.171,-.084],[-.17,.122],[-.111,.275],[-.075,rodL-.25],[-.127,rodL-.097],[-.117,rodL+.084],[.113,rodL+.10],[.136,rodL-.094],[.084,rodL-.273],[.105,.285],[.173,.132],[.173,-.084]],.135,P.gunmetal,.036);
  rod.box(.002,rodL*.5,.077,.047,rodL-.58,.035,P.iron,.019,.011);
  rod.disc(0,0,.013,.206,.217,P.iron,40,.028);
  rod.disc(0,0,.133,.15,.045,P.oldBrass,40);
  hexBolt(rod,0,0,.164,.103,P.steel,.47);
  rod.disc(0,rodL,.01,.149,.201,P.rust,36,.025);
  hexBolt(rod,0,rodL,.128,.088,P.gunmetal,.13);
  for(const s of [-1,1])hexBolt(rod,s*.139,.16,.092,.041,P.steel);
  groups.push(rod);
  const crank=new Casting(t=>M.chain(M.translate(...origin),M.rz(phase(t))));
  crank.at(0,-.32,.342,0,0,0,()=>crank.blade([[-.21,.39],[.17,.38],[.123,-.41],[-.14,-.43]],.13,P.iron,.038));
  crank.disc(0,-crankR,.434,.145,.219,P.brass,32);
  groups.push(crank);
  g.at(-1.91,1.82,.52,0,0,.903,()=>{
    g.box(0,0,0,.58,1.31,.45,P.green,.105,.045);
    for(const s of [-1,1]){
      g.box(s*.247,0,.248,.089,1.36,.095,P.steel,.024,.011);
      for(const j of [-1,1])hexBolt(g,s*.241,j*.53,.299,.059,P.iron);
    }
  });
  return groups;
}

function panelScene(){
  const g=new Casting(),groups=[g];
  // A rounded casting with a projecting instrument fascia, two seams and a
  // sloped upper service cover. The exposed lower case carries the cable glands.
  g.box(0,0,-1.17,7,7,.49,P.dark,.10,.05);
  g.box(0,-.14,-.23,4.42,4.63,1.12,P.body,.26,.118);
  g.box(.037,.002,.38,3.97,2.72,.315,P.body,.163,.062);
  g.box(.032,-1.43,.344,4.02,.08,.271,P.blackIron,.026,.012);
  g.box(.016,-1.526,.29,4.12,.133,.38,P.gunmetal,.036,.019);
  g.at(0,1.866,.064,-.38,0,0,()=>{
    g.box(0,0,0,4.27,1.14,.465,P.body,.128,.059);
    g.box(0,-.466,.24,4.19,.056,.068,P.steel,.023,.011);
    nameplate(g,-.26,.016,.254,1.55,.47,4);
    for(const s of [-1,1])hexBolt(g,s*1.87,-.32,.244,.079,P.gunmetal,s*.52);
    // Recessed cooling slots in the curved shoulder.
    for(let i=0;i<7;i++){
      g.box(1.19,-.193+i*.068,.236,.456,.027,.011,P.dark,.011,.004);
      g.box(1.19,-.206+i*.068,.242,.412,.006,.005,P.steel,.002,.001);
    }
  });
  const sy=.079;
  g.box(-1.016,sy,.559,1.066,2.04,.085,P.iron,.077,.025);
  g.box(-1.016,sy,.616,1.046,2.015,.081,P.silver,.066,.019);
  g.print(-1.016,sy,.659,.983,1.942,2,P.ink);
  fastenCorners(g,-1.016,sy,.676,.891,1.822,.049);
  const dx=.423, dy=.077;
  g.box(dx,dy,.56,1.829,2.045,.099,P.iron,.08,.024);
  g.box(dx,dy,.626,1.803,2.017,.084,P.silver,.065,.02);
  g.print(dx,dy,.67,1.745,1.945,3,P.ink);
  fastenCorners(g,dx,dy,.683,1.637,1.826,.051);
  // The switch assembly is stacked in depth, with a threaded sleeve, keyed nut,
  // serrated lock washer, ball joint and a tapered chrome bat.
  const tx=-.95,ty=sy+.17;
  g.disc(tx,ty,.698,.215,.052,P.blackIron,64);
  g.disc(tx,ty,.731,.202,.049,P.steel,56);
  g.disc(tx,ty,.785,.183,.089,P.gunmetal,6,.024);
  g.disc(tx,ty,.844,.147,.081,P.steel,64);
  for(let i=0;i<5;i++)g.disc(tx,ty,.826+i*.018,.151-i*.001,.009,P.blackIron,40,.002);
  g.disc(tx,ty,.903,.182,.064,P.silver,64);
  for(let i=0;i<48;i++){
    const a=TAU*i/48;
    g.at(tx+.181*Math.cos(a),ty+.181*Math.sin(a),.903,0,0,a,()=>g.box(0,0,0,.008,.006,.049,P.gunmetal,.002,.001));
  }
  g.disc(tx,ty,.944,.125,.042,P.blackIron,48);
  g.disc(tx,ty,.97,.091,.058,P.gunmetal,40);
  const toggle=new Casting(t=>{
    const snap=.5+.5*Math.tanh((t-1.42)*12);
    return M.chain(M.translate(tx,ty,.974),M.ry(.65),M.rx(1.05+snap*.67));
  });
  toggle.lathe(0,0,0,[[0,.073],[.051,.094],[.108,.066],[.37,.055],[.58,.069],[.62,.068],[.644,.055],[.657,.029],[.66,0]],P.silver,64);groups.push(toggle);
  g.disc(tx,sy-.482,.692,.104,.053,P.gunmetal,40);
  g.at(tx,sy-.482,.694,1.42,.0,-.07,()=>g.lathe(0,0,0,[[0,.084],[.08,.067],[.32,.065],[.345,.055],[.361,.034],[.365,0]],P.silver,48));

  const ky=dy-.035;
  g.disc(dx,ky,.711,.535,.069,P.blackIron,96);
  g.disc(dx,ky,.759,.508,.081,P.gunmetal,96,.018);
  g.disc(dx,ky,.813,.478,.065,P.silver,96,.014);
  const dial=new Casting(t=>{
    const a=-.69-.53*(.5+.5*Math.tanh((t-2.51)*2.6));
    return M.chain(M.translate(dx,ky,.845),M.rz(a));
  });
  dial.at(0,0,0,HALF_PI,0,0,()=>dial.lathe(0,0,0,[[-.016,.448],[.016,.449],[.043,.423,.7],[.177,.405],[.217,.382,.9],[.242,.346,.9],[.245,.269],[.223,.259],[.223,0]],P.gunmetal,96));
  for(let i=0;i<60;i++){
    const a=TAU*i/60;
    dial.at(.413*Math.cos(a),.413*Math.sin(a),.101,0,0,a,()=>{
      dial.box(0,0,0,.021,.022,.127,P.steel,.009,.004);
    });
  }
  dial.disc(0,0,.233,.252,.024,P.body,80,.01);
  for(let i=0;i<5;i++)dial.at(0,0,.248,HALF_PI,0,0,()=>dial.lathe(0,0,0,[[0,.239-i*.029],[.002,.236-i*.029]],P.steel,80));
  dial.disc(0,0,.258,.091,.027,P.silver,48);
  screw(dial,0,0,.282,.049,.39,P.gunmetal);
  dial.at(0,.382,.19,0,0,0,()=>dial.blade([[-.024,-.04],[.022,-.04],[.009,.097],[-.005,.097]],.029,P.cream,.005));
  groups.push(dial);
  g.box(1.824,.06,.559,.84,2.035,.089,P.steel,.075,.021);
  g.print(1.824,.06,.605,.767,1.951,6,P.ink);
  fastenCorners(g,1.824,.06,.621,.676,1.801,.048);
  for(const s of [-1,1]){
    g.box(s*1.439,-1.171,.546,.368,.081,.042,P.gunmetal,.033,.012);
    screw(g,s*1.439,-1.171,.577,.035,s*.61);
  }
  for(let i=0;i<3;i++){
    const x=-1.08+i*.79;
    g.disc(x,-1.85,.345,.174,.206,P.iron,6,.025);
    g.disc(x,-1.85,.468,.13,.09,P.gunmetal,40);
    g.pipe([[x,-1.85,.505],[x,-1.87,.625],[x+.05,-1.981,.695],[x+.16,-2.25,.654],[x+.27,-2.59,.57]],.071,P.wire,9,18);
  }
  nameplate(g,.0,-1.186,.549,.73,.188,5);
  return groups;
}
