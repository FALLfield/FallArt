'use strict';
const Horology = (() => {
  const {TAU,circle,ellipse,outline,place,Mesh,turn,disk,bead,plate,wire}=Model;
  const M={copper:0, ormolu:1, oxide:2, brass:3, steel:4, blue:5, silver:6,
    ruby:7, black:8, engine:9, gold:10, enamel:11, chapter:12, ratchet:13, engraved:14, ink:15};
  const scene=()=>({parts:[]});
  function circleLine(m,x,y,r,z,w,mat,n=64) {
    const p=circle(x,y,r,n); p.push(p[0]); wire(m,p,z,w,mat,w*.66);
  }
  function collar(m,x,y,z,r,mat=M.brass) {
    turn(m,x,y,[[r*.86,z],[r,z+.35],[r,z+.7],[r*.92,z+1.05],[r*.62,z+1.05],[r*.54,z+.66]],mat,64);
  }
  function screw(m,x,y,z,r,angle,metal=M.steel) {
    // Two raised cheeks bound a genuine recessed screwdriver slot.
    disk(m,x,y,z,r*1.09,.35,M.oxide,.12,44);
    disk(m,x,y,z+.26,r,.36,M.black,.1,44);
    const gap=.093, a=Math.asin(gap);
    for(let side=0;side<2;side++) {
      const face=[];
      for(let i=0;i<=32;i++){
        const v=a+(Math.PI-2*a)*i/32+Math.PI*side;
        face.push([r*.96*Math.cos(v),r*.96*Math.sin(v)]);
      }
      plate(m,place(face,x,y,angle),[],z+.55,Math.min(.74,r*.23),r*.075,metal);
    }
  }
  function jewel(m,x,y,z,r) {
    disk(m,x,y,z,r*1.19,.42,M.black,.16);
    turn(m,x,y,[[r*1.16,z+.22],[r*1.13,z+.65],[r,z+1.08],[r*.86,z+1.08],[r*.8,z+.79]],M.gold,80);
    turn(m,x,y,[[r*.85,z+.5],[r*.87,z+.93],[r*.73,z+1.44],[r*.5,z+1.79],[r*.24,z+1.73],[r*.15,z+1.39]],M.ruby,28);
    disk(m,x,y,z+1.16,r*.19,.43,M.blue,.12,38);
    disk(m,x,y,z+1.55,r*.072,.13,M.steel,.03,24);
  }
  function pivot(m,x,y,z,r,mat=M.ormolu) {
    disk(m,x,y,z,r,1.1,mat,.44,64);
    bead(m,x,y,r*.82,z+1.04,r*.08,.24,mat,72);
    disk(m,x,y,z+.98,r*.51,.78,M.oxide,.27,48);
    disk(m,x,y,z+1.6,r*.28,.49,mat,.19,40);
  }
  function gear(s,x,y,z,teeth,module,speed,phase,kind='open',mat=M.brass) {
    const m=new Mesh(s,t=>[x,y,z,phase+speed*t]);
    const r=teeth*module*.5, base=r-module*1.12, tip=r+module*.88;
    const contour=[];
    for(let k=0;k<teeth;k++){
      for(const [f,rad] of [[0,base],[.16,base],[.27,r],[.36,tip],[.58,tip],[.69,r],[.81,base]]){
        const a=TAU*(k+f)/teeth;
        contour.push([rad*Math.cos(a),rad*Math.sin(a)]);
      }
    }
    const h=kind==='pinion'?3.35:2.05, inner=r*(kind==='ratchet'?.78:.82);
    plate(m,contour,[circle(0,0,inner,100)],0,h,Math.min(.32,module*.23),mat);
    if(kind==='ratchet') {
      disk(m,0,0,.18,inner+.25,1.64,M.ratchet,.5,112);
      bead(m,0,0,r*.68,1.83,.29,.18,M.steel);
      circleLine(m,0,0,r*.65,1.84,.085,M.oxide);
      disk(m,0,0,1.74,r*.58,.45,M.ratchet,.16);
      const sq=[[-1.65,-1.65],[1.65,-1.65],[1.65,1.65],[-1.65,1.65]];
      plate(m,sq,[],2.1,.9,.18,M.steel);
      for(let k=0;k<3;k++){
        const a=TAU*k/3+.14;
        screw(m,r*.415*Math.cos(a),r*.415*Math.sin(a),2.11,2.04,1.1-k*.62);
      }
    } else {
      const n=kind==='pinion'?4:r>24?6:5;
      const spoke=outline([-.093*r,.12*r],[
        [-.095,.38,-.07,.67,-.16,.82],[-.11,.88],[.13,.88],
        [.12,.77,.042,.73,.052,.6],[.074,.29,.104,.21,.11,.15]
      ].map(v=>v.map(n=>n*r)));
      for(let k=0;k<n;k++) plate(m,place(spoke,0,0,TAU*k/n),[],.22,h-.38,.29,mat);
      disk(m,0,0,.04,r*.22,h+.2,mat,.47,64);
      disk(m,0,0,h+.2,Math.max(1.14,r*.095),1.35,M.oxide,.22,48);
      disk(m,0,0,h+1.42,Math.max(.62,r*.045),.42,M.steel,.16,36);
      if(r>13) bead(m,0,0,inner+.62,h+.01,.27,.16,mat,104);
    }
    return r;
  }
  function hands(s,x,y,z,length,ang,rate,mat,minute=false) {
    const m=new Mesh(s,t=>[x,y,z,ang-rate*t]);
    const tip=minute?1:.94;
    const p=outline([0,length*tip],[
      [-.038*length,.81*length,-.065*length,.78*length,-.045*length,.745*length],
      [-.022*length,.72*length,-.015*length,.70*length,-.016*length,.61*length],
      [-.025*length,.11*length],[-.042*length,.075*length,-.037*length,-.074*length,0,-.085*length],
      [.037*length,-.074*length,.042*length,.075*length,.025*length,.11*length],
      [.016*length,.61*length],[.015*length,.70*length,.022*length,.72*length,.045*length,.745*length],
      [.065*length,.78*length,.038*length,.81*length,0,length*tip]
    ]);
    plate(m,p,[],0,.72,.24,mat);
    wire(m,[[0,length*.09],[0,length*.72],[0,length*tip]],.71,t=>.3*Math.sin(Math.PI*t)+.04,mat,.26);
  }
  function clockBridge(m,x,y,angle,L,width) {
    // A pierced, tapering cast arm with twin C-scrolls and a leaf terminal.
    const shape=outline([-7,-3],[
      [-10,1,-9,5,-6.8,8],[-3,17,-3.4,24,-5,34],
      [-6.6,45,-5,53,-9.2,62],[-12,68,-16,72,-16,80],
      [-10,83,-6,80,-3.8,78],[0,76,6,82,15.5,80],
      [16,73,11,69,8,62],[4.5,55,5,45,4.5,37],
      [4,24,5,14,7,8],[10,3,8,-3,5,-5],[2,-7,-4,-7,-7,-3]
    ]);
    const cut1=outline([0,17],[[-2.5,25,-3,41,-1.2,47],[1.9,47,2.65,24,0,17]]);
    const cut2=outline([-.6,54],[[-2.3,59,-4.6,67,-3.3,70],[-1.5,73,2.7,71,3,68],[3,63,1.4,57,-.6,54]]);
    const transform=p=>place(p,x,y,angle,width,L/80);
    plate(m,transform(shape),[cut1,cut2].map(transform),4.3,4.15,.83,M.copper);
    for(const sign of [-1,1]) {
      const vine=outline([3,20],[[5,33,2,48,5.5,57],[6.8,62,12.3,64,11.7,71],
        [11.2,77.8,4.2,78.5,4.6,73.7],[4.9,70.3,8.6,70,8.5,73],[8.5,74,7.7,74.6,7.25,74.6]]);
      const scroll=transform(vine.map(([u,v])=>[sign*u,v]));
      wire(m,scroll,8.36,t=>(.21+1.16*Math.pow(Math.sin(Math.PI*t),.72))*width,M.ormolu,t=>.15+1.08*Math.sin(Math.PI*t));
      const vein=outline([4.7,46],[[5.5,56,7.2,62,12.7,66],[15.5,69,15.1,74,14,75]]);
      wire(m,transform(vein.map(([u,v])=>[u*sign,v])),8.38,t=>.1+.57*Math.sin(Math.PI*t),M.ormolu,.5);
    }
    pivot(m,x,y,8.43,4.6*width);
  }
  function tie(m,x,y,angle,L) {
    const points=outline([-3.7,-1],[
      [-5.1,2,-4.4,5,-2.5,8],[-1.1,15,-4.6,L*.67,-4.5,L-5],
      [-8,L+2,-1,L+5,2,L+2],[8,L,2.3,L-7,2.2,L-9],
      [1,L*.6,5,16,3.8,8],[7,2,3,-4,-1,-3.5]
    ]);
    plate(m,place(points,x,y,angle),[],3.4,2.95,.59,M.copper);
    const rib=outline([-.6,5],[[2,15,-3,L*.74,-1.4,L-3]]);
    wire(m,place(rib,x,y,angle),6.3,t=>.12+.64*Math.sin(Math.PI*t),M.ormolu,.51);
    pivot(m,x,y,6.35,3.1);
  }
  function copperScene() {
    const s=scene(),m=new Mesh(s);
    turn(m,0,0,[[98,-11],[100,-9],[101,-5],[101,1],[100,3],[98,4.5],[96,4.7],[95,3.3],[90,3.3],[89,4.6],[87.3,4.2],[85.8,2],[85.8,-5],[87,-7]],M.copper,296);
    bead(m,0,0,99.3,3.4,1.33,1.2,M.ormolu,296);
    bead(m,0,0,88.4,4.04,1.2,1.01,M.ormolu,296);
    turn(m,0,0,[[96,-23],[98,-21],[98,-17],[96,-16],[90,-16],[88,-17],[88,-20]],M.oxide,224);
    // The arbors sit in different depth planes. Neighbours on each train
    // share a module and travel at inversely proportional angular speeds.
    const count=[60,32,50,28,44], angles=[2.44,1.02,-.44,-.4];
    let x=-6,y=-19,velocity=.105,phase=.12;
    const bearings=[];
    for(let i=0;i<count.length;i++){
      bearings.push([x,y]);
      gear(s,x,y,-8,count[i],.94,velocity,phase,'open',i%2?M.ormolu:M.brass);
      if(i===count.length-1) break;
      const a=angles[i],d=.47*(count[i]+count[i+1]);
      x+=d*Math.cos(a); y+=d*Math.sin(a);
      phase=a+Math.PI+(Math.PI+(a-phase)*count[i])/count[i+1]; velocity*=-count[i]/count[i+1];
    }
    const rear=[[-47,-32,57],[3,-54,50],[43,-32,45],[48,14,41],[-47,22,31],[-7,65,35]];
    rear.forEach(([u,v,n],i)=>gear(s,u,v,-17-(i%2)*1.9,n,.96,(i%2?-.14:.12),.24*i,'open',i%2?M.copper:M.oxide));
    gear(s,-6,-19,-4.6,17,.82,-.18,.7,'pinion',M.oxide);
    for(const [u,v] of [...bearings,[-47,-32],[3,-54],[48,14]]){
      disk(m,u,v,-17,2.2,20.9,M.oxide,.27,32);
    }
    // A lower skeleton ring glints intermittently through the pierced frame.
    turn(m,0,0,[[79,-12],[79.5,-11],[79,-10],[76.3,-10],[75.8,-10.7]],M.brass,200);
    clockBridge(m,-6,-19,-.15,110,1.11);
    clockBridge(m,-6,-19,2.27,93,.99);
    clockBridge(m,-6,-19,-2.36,105,.95);
    clockBridge(m,...bearings[1],1.06,60,.79);
    clockBridge(m,...bearings[2],.56,44,.72);
    clockBridge(m,...bearings[4],-.94,50,.8);
    for(const [start,end] of [[1,0],[2,1],[3,2],[4,3]]){
      const [px,py]=bearings[start], [qx,qy]=bearings[end];
      tie(m,px,py,Math.atan2(px-qx,qy-py),Math.hypot(qx-px,qy-py));
    }
    tie(m,-47,-32,-1.26,42.97);
    // Two asymmetric volutes brace the top-left spandrel of the clock.
    const volute=outline([-62,62],[
      [-55,65,-48,64,-44,58],[-41,53,-43,47,-47.1,47.7],
      [-51.6,48.5,-50.5,53.9,-47.9,53.7],[-46.2,53.6,-46.1,51.6,-47.3,51.4]
    ]);
    wire(m,volute,4.6,t=>.25+2.24*(1-t)**.65,M.copper,t=>.21+1.62*(1-t));
    const sprig=outline([-56,66],[
      [-48,72,-41,69,-36.2,62.6],[-34.6,60,-34.1,58,-31.2,56]
    ]);
    wire(m,sprig,5.2,t=>.18+1.16*Math.sin(Math.PI*t),M.ormolu,.88);
    for(let i=0;i<24;i++){
      const a=TAU*i/24+.038,u=93.2*Math.cos(a),v=93.2*Math.sin(a);
      if(i%2===0) {
        collar(m,u,v,3.31,2.45,M.copper); screw(m,u,v,4.31,1.62,a+.7,M.ormolu);
      } else {
        const p=outline([-2,0],[[-.7,.3,-.32,1.02,0,1.4],[.32,1.02,.7,.3,2,0],[.7,-.3,.32,-1.02,0,-1.4],[-.32,-1.02,-.7,-.3,-2,0]]);
        plate(m,place(p,u,v,a+Math.PI/2),[],3.31,.2,.09,M.oxide);
      }
    }
    turn(m,-6,-19,[[9.3,8.4],[10.2,9.1],[10,10],[9.1,10.9],[7.5,10.9],[7.3,11.3],[6.3,11.8],[5,11.8]],M.ormolu,112);
    hands(s,-6,-19,12.1,60,-1.83,.019,M.copper,true);
    hands(s,-6,-19,13.06,44,2.58,.004,M.oxide);
    pivot(m,-6,-19,13.9,3.33,M.ormolu);
    return s;
  }
  function wheelBalance(s,x,y,z) {
    const osc=t=>.66*Math.sin(t*TAU*1.5);
    const b=new Mesh(s,t=>[x,y,z,osc(t)]);
    turn(b,0,0,[[30.5,0],[31,.8],[30.7,2.15],[29.5,2.46],[27.8,2.08],[27.75,.1]],M.brass,152);
    for(let i=0;i<3;i++) {
      const a=TAU*i/3;
      plate(b,place([[-1.7,1],[-.89,21],[-2.8,29],[2.7,29],[1.02,19],[1.9,1]],0,0,a),[],.61,1.4,.26,M.brass);
    }
    for(let i=0;i<12;i++){
      const a=TAU*i/12;
      disk(b,29.6*Math.cos(a),29.6*Math.sin(a),2.19,1.11,.47,M.gold,.16,32);
    }
    const spring=new Mesh(s,t=>[x,y,z+2.8,.16*osc(t),1+.024*Math.sin(t*TAU*1.5)]);
    const p=[];
    for(let i=0;i<=600;i++) {
      const a=i/600*TAU*7.4,r=3.35+14.2*i/600;
      p.push([r*Math.cos(a),r*Math.sin(a)]);
    }
    wire(spring,p,0,.215,M.blue,.49);
  }
  function silverScene() {
    const s=scene(),m=new Mesh(s);
    // The balance and centre openings overlap, so use a single swept aperture.
    const aperture=outline([-62,39],[
      [-61,62,-36,75,-14,61],[0,54,1,43,3,33],[10,25,22,28,25,10],
      [32,-10,9,-24,-7,-20],[-21,-18,-21,-6,-32,-4],[-54,-4,-70,15,-62,39]
    ]);
    plate(m,circle(0,0,96.6,220),[aperture,circle(39,31,18.7,90)],-12,7.4,1.15,M.silver);
    turn(m,0,0,[[94,-14],[97,-12],[97.4,-6.2],[96.8,-4.1],[95.4,-3.95],[95,-4.65]],M.silver,224);
    turn(m,-29,30,[[35.4,-10],[35.4,-7.2],[34,-6.2],[32.4,-6.2],[32,-7.4]],M.brass,144);
    gear(s,-3,4,-6.7,66,.84,.088,.3,'open',M.brass);
    const meshAngle=Math.atan2(22.12,36.14);
    const matingPhase=meshAngle+Math.PI+(Math.PI+(meshAngle-.3)*66)/35;
    gear(s,33.14,26.12,-6.7,35,.84,-.088*66/35,matingPhase,'open',M.copper);
    gear(s,-21,51,-8.8,34,1.13,.115,1.5,'open',M.brass);
    gear(s,44,-13,-8.2,52,.91,-.12,.1,'open',M.brass);
    wheelBalance(s,-29,30,-2.1);
    const cock=outline([-87,31],[
      [-88,40,-85,46,-81,49],[-61,46,-48,43,-33,45],[-18,47,-11,36,-17,25],
      [-20,20,-27,18,-35,21],[-48,26,-68,22,-84,20],[-87,22,-87,27,-87,31]
    ]);
    plate(m,cock,[],3.9,4.25,.91,M.engraved);
    jewel(m,-29,31,8.15,4.28);
    screw(m,-78.1,34.2,8.18,3.6,-.37);
    const regulator=outline([-31,32],[
      [-32,38,-26.3,38.5,-25.9,33.4],[-26,27,-18,4,-14.6,-5.7],
      [-14.5,-7.6,-16.8,-8,-17.5,-5.4],[-20,1,-29,24,-31,32]
    ]);
    plate(m,regulator,[],8.2,1.04,.27,M.steel);
    jewel(m,-29,31,9.25,2.55);
    // Hand-cut finger bridges broaden into the edge of the nickel-silver plate.
    const fingers=[
      {p:outline([-8,1],[[-8,8,-3,10,4,10.2],[23,11,36,15,56,19],[70,22,79,24,86,19],
        [90,13,90,5.5,83,1.5],[63,-1.5,37,2,22,-2],[8,-5,-5,-11,-8,1]]),j:[0,1.2,5],bolt:[80,12,3.15]},
      {p:outline([20,36],[[19,42,23,46,28,46],[40,47,52,50,64,51.8],[73,54,80,52,81,46],
        [83,37,75,35,68,34],[51,33,40,31,29,30],[24,29.7,20,32,20,36]]),j:[28.6,38.3,4.8],bolt:[72.6,44,3.03]},
      {p:outline([29,-22],[[29,-17,33,-13,38,-13],[51,-12,71,-8,79,-8.1],[88,-8.8,91,-18,84,-24],
        [79,-29,61,-24.8,50,-26],[39,-27.4,30,-30.3,29,-22]]),j:[37.9,-20.4,3.58],bolt:[80.3,-16.6,2.85]}
    ];
    fingers.forEach((b,i)=>{
      const [x,y,r]=b.j,[u,v,rs]=b.bolt;
      plate(m,b.p,[],1.9,4.3,1.08,M.engraved);
      jewel(m,x,y,6.22,r); screw(m,u,v,6.24,rs,-.83+.33*i);
      if(i===0) jewel(m,33.5,7.25,6.22,3.6);
    });
    gear(s,-25,-42,-2.4,50,1.03,.055,.15,'ratchet',M.steel);
    const windingPhase=2*Math.atan2(-3.6,51.37)+Math.PI+Math.PI/50-.15;
    gear(s,26.37,-45.6,-2.4,50,1.03,-.055,windingPhase,'ratchet',M.steel);
    for(const [x,y,r,a] of [[-73,-25,3.5,.55],[8,81,3.1,1.2],[51,-62,2.7,-.9],[-16,-82,3.1,.67],[-55,65,2.3,.9],[87,-34,2.7,.8],[-54,-57,2.25,-.56]]){
      collar(m,x,y,-4.68,r*1.46,M.silver);
      screw(m,x,y,-3.79,r,a);
    }
    // Index scale beside the regulator with alternating long and short divisions.
    for(let i=0;i<29;i++){
      const a=(-174+i*3.7)*Math.PI/180, r=38;
      const p=[[r*Math.cos(a)-29,r*Math.sin(a)+30],[(r+(i%5===0?3.2:1.5))*Math.cos(a)-29,(r+(i%5===0?3.2:1.5))*Math.sin(a)+30]];
      wire(m,p,-4.57,.13,M.ink,.04);
    }
    return s;
  }
  function onion(m) {
    // Surface of revolution about the winding stem, with 36 cut flutes.
    const rows=34, columns=288, rings=[];
    for(let j=0;j<=rows;j++){
      const v=j/rows,a=-1.12+2.58*v, y=124.3+10.5*Math.sin(a);
      const ring=[];
      for(let i=0;i<=columns;i++){
        const t=i/columns*TAU, groove=(.5+.5*Math.cos(t*36))**1.7;
        const r=(12.4-.97*groove)*Math.cos(a);
        const dr= .97*1.7*18*Math.sin(36*t)*(.5+.5*Math.cos(t*36))**.7*Math.cos(a);
        const c=Math.cos(t),s=Math.sin(t),dy=10.5*Math.cos(a),rs=-(12.4-.97*groove)*Math.sin(a);
        ring.push([r*c,y,1+r*s,dy*(r*c+dr*s),-rs*r,dy*(r*s-dr*c),M.gold,1-.11*groove]);
        if(i && j) m.quad(rings[j-1][i-1],ring[i-1],ring[i],rings[j-1][i]);
      }
      rings.push(ring);
    }
  }
  function stem(m,y0,profile,mat) {
    for(let j=1;j<profile.length;j++){
      const [r1,h1]=profile[j-1],[r2,h2]=profile[j];
      const [nr,ny]=Model.unit2(h2-h1,r1-r2);
      let prev;
      for(let i=0;i<=80;i++){
        const a=TAU*i/80,c=Math.cos(a),s=Math.sin(a);
        const col=[[r1*c,y0+h1,r1*s,nr*c,ny,nr*s,mat,1],[r2*c,y0+h2,r2*s,nr*c,ny,nr*s,mat,1]];
        if(i) m.quad(prev[0],col[0],col[1],prev[1]); prev=col;
      }
    }
  }
  function pocketScene() {
    const s=scene(),m=new Mesh(s);
    turn(m,0,0,[[0,-14],[73,-14],[91,-11],[96,-8],[99.4,-3],[99.8,-.7],[99.2,0],[99.7,.8],
      [99.1,3],[98,5.2],[96.8,7.3],[94.5,8.5],[93.4,8.45],[92.8,8.1]],M.gold,288);
    bead(m,0,0,97.8,5.4,1.17,1.1,M.gold,288);
    bead(m,0,0,95.3,8.18,.89,.66,M.gold,288);
    const dome=[];
    for(let i=0;i<=38;i++){
      const u=i/38;
      dome.push([94.4-36.2*u,8.2+8.2*(1-(1-u)**2.4)]);
    }
    turn(m,0,0,dome,M.engine,352);
    turn(m,0,0,[[59.1,16.23],[58.7,16.86],[58.12,17.1],[57.5,16.9],[57.12,16.25],
      [56.78,16.74],[56,16.78],[55.8,16.61]],M.gold,224);
    turn(m,0,0,[[56.62,16.61],[37.4,16.61]],M.chapter,240);
    turn(m,0,0,[[38.2,16.61],[37.85,17.04],[37.18,17.11],[36.7,16.71],[36.2,15.6],[36.1,14.85],[35.68,14.68]],M.gold,208);
    disk(m,0,0,13.72,36.2,1.04,M.enamel,.17,184);
    // A recessed seconds register sits below the main arbor.
    turn(m,0,-18.8,[[9.7,14.77],[9.55,14.94],[9.18,15.02],[8.94,14.8]],M.gold,96);
    hands(s,0,-18.8,15.05,7.7,1.14,TAU/60,M.blue,true);
    pivot(m,0,-18.8,15.88,.75,M.gold);
    hands(s,0,0,15.55,27,1.04,TAU/(12*3600),M.blue);
    hands(s,0,0,16.42,34.4,-1.06,TAU/3600,M.blue,true);
    turn(m,0,0,[[2.9,17.2],[3.02,17.53],[2.78,17.84],[2.22,18.15],[1.41,18.28],[.9,18.38],[0,18.4]],M.blue,72);
    disk(m,0,0,18.34,.91,.34,M.gold,.13,40);
    // Bow and pendant, with a grooved oval section and a separate winding bulb.
    const bowSec=[[27,-1.5],[27.25,.2],[26.95,1.6],[26.3,2.54],[25.45,3],[24.7,3.12],[24.12,2.8],[23.85,2.45],
      [23.4,2.94],[22.85,3.05],[22.2,2.75],[21.55,2],[21.04,.7],[20.95,-1],[21.6,-2.17],[23.1,-2.98],[25.55,-2.84],[27,-1.5]];
    turn(m,0,138.8,bowSec,M.gold,232);
    stem(m,96,[[5.1,0],[7.5,1.1],[8,2.3],[8,3.6],[6.2,4.3],[6.05,6.3],[7.4,6.8],[7.6,8],
      [6.3,8.5],[6.2,11],[8.7,12],[9.2,14.4],[9.1,19.6],[7,22]],M.gold);
    screw(m,0,111.1,8.6,1.65,-.64,M.gold);
    onion(m);
    const hinge=outline([-19,-94.8],[[-15,-100,-11,-100.7,-6,-100.7],[12,-100.7],[17,-100.6,21,-97.8,21,-95.4]]);
    plate(m,hinge,[],-2.6,4.9,.88,M.gold);
    return s;
  }
  return {copperScene,silverScene,pocketScene};
})();
