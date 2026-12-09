/* The structures are assembled in ship coordinates; +X is the long axis
   of the first workshop and +Z is the axle of the wheel. */
const Station = (() => {
  const {add,sub,mul,dot,cross,unit,m,Mesh,raster}=Metal;
  const TAU=Math.PI*2;
  function frame(direction) {
    const axis=unit(direction),ref=Math.abs(axis[1])>.90?[0,0,1]:[0,1,0];
    const v=unit(sub(ref,mul(axis,dot(ref,axis))));
    return [axis,v,cross(axis,v)];
  }
  function turned(mesh,origin,direction,profile,material,opts={}) {
    const [axis,V,B]=frame(direction),count=opts.sides||40;
    const radial=Array.from({length:count+1},(_,i)=>add(mul(V,Math.cos(TAU*i/count)),mul(B,Math.sin(TAU*i/count))));
    const p=(i,x,r)=>add(add(origin,mul(axis,x)),mul(radial[i],r));
    const x0=profile[0][0],x1=profile[profile.length-1][0];
    for(let j=1;j<profile.length;j++) {
      const [x,r,skin]=profile[j-1],[xx,rr]=profile[j], dx=xx-x,dr=rr-r;
      const u=(x-x0)/(x1-x0), uu=(xx-x0)/(x1-x0);
      for(let i=0;i<count;i++) {
        if(opts.cut&&opts.cut((x+xx)/2,TAU*(i+.5)/count))continue;
        const pts=[p(i,x,r),p(i,xx,rr),p(i+1,xx,rr),p(i+1,x,r)];
        const n=unit(sub(mul(radial[i],dx),mul(axis,dr))),nn=unit(sub(mul(radial[i+1],dx),mul(axis,dr)));
        mesh.face(pts,skin||material,[[u,i/count],[uu,i/count],[uu,(i+1)/count],[u,(i+1)/count]],[n,n,nn,nn]);
      }
    }
    if(opts.open)return;
    for(const end of [0,profile.length-1]) {
      const [x,r]=profile[end],normal=mul(axis,end?1:-1),center=add(origin,mul(axis,x));
      for(let i=0;i<count;i++) {
        const a=TAU*i/count,b=TAU*(i+1)/count;
        mesh.face([center,p(i,x,r),p(i+1,x,r)],opts.cap||material,
          [[.5,.5],[.5+.49*Math.cos(a),.5+.49*Math.sin(a)],[.5+.49*Math.cos(b),.5+.49*Math.sin(b)]],
          [normal,normal,normal]);
      }
    }
  }
  function rod(mesh,a,b,r,skin=m.rail,sides=7) {
    const diff=sub(b,a),length=Math.hypot(...diff);
    if(length<.0001)return;
    turned(mesh,a,diff,[[0,r],[length,r]],skin,{sides,open:true});
  }
  // A box specified by its three half axes. Both faces of a deployed blanket
  // have cells; the four narrow edges expose the aluminium perimeter.
  function billet(mesh,center,A,B,C,material,ends=material) {
    const points=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
      .map(([i,j,k])=>add(center,add(mul(A,i),add(mul(B,j),mul(C,k)))));
    const faces=[[3,2,1,0],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[3,0,4,7]];
    faces.forEach((indices,i)=>{
      const pts=indices.map(k=>points[k]);
      let n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
      if(dot(n,sub(pts[0],center))<0)n=mul(n,-1);
      mesh.face(pts,i<2?ends:material,undefined,[n,n,n,n]);
    });
  }
  function box(mesh,p,w,h,d,skin,front=skin) {
    billet(mesh,p,[w/2,0,0],[0,h/2,0],[0,0,d/2],skin,front);
  }
  function truss(mesh,start,end,width,height,bays,thickness=1,skin=m.rail) {
    const delta=sub(end,start),[,V,B]=frame(delta);
    function corner(j,v,b) {
      return add(add(start,mul(delta,j/bays)),add(mul(V,v*height/2),mul(B,b*width/2)));
    }
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let j=0;j<=bays;j++) {
      for(let k=0;k<4;k++) {
        const pair=corners[k],next=corners[(k+1)%4],p=corner(j,...pair),q=corner(j,...next);
        rod(mesh,p,q,thickness*.75,skin,5);
        if(j===bays)continue;
        rod(mesh,p,corner(j+1,...pair),thickness,skin,6);
        if((j+k)%2)rod(mesh,q,corner(j+1,...pair),thickness*.51,skin,5);
        else rod(mesh,p,corner(j+1,...next),thickness*.51,skin,5);
      }
    }
  }
  function array(mesh,start,span,across,panes,width,air=2.7) {
    const S=unit(span),A=unit(across),N=unit(cross(A,S));
    const len=Math.hypot(...span)/panes;
    for(let j=0;j<panes;j++) {
      const mid=add(start,mul(S,len*(j+.5)));
      const corner=add(mid,mul(S,-len*.5+air/2));
      billet(mesh,mid,mul(A,width/2),mul(S,(len-air)/2),mul(N,.62),m.silver,m.solar);
      rod(mesh,add(corner,mul(A,-width/2)),add(corner,mul(A,width/2)),.72,m.silver,6);
      for(const e of [-1,1]) {
        const p=add(corner,mul(A,width*.5*e));
        rod(mesh,p,add(p,mul(S,len-air)),.59,m.rail,5);
      }
      const hinge=add(corner,mul(N,-1.8));
      rod(mesh,add(hinge,mul(A,-width*.14)),add(hinge,mul(A,width*.14)),1.8,m.ochre,8);
    }
    rod(mesh,add(start,mul(N,-2)),add(add(start,span),mul(N,-2)),1.37,m.silver);
  }
  function dish(mesh,center,direction,radius) {
    const [axis,V,B]=frame(direction),rings=5,count=28;
    for(let j=0;j<rings;j++)for(let i=0;i<count;i++) {
      const pt=(k,l)=>{
        const t=k/rings,a=TAU*l/count;
        return add(center,add(mul(axis,radius*.31*t*t),add(mul(V,t*radius*Math.cos(a)),mul(B,t*radius*Math.sin(a)))));
      };
      const pts=[pt(j+1,i),pt(j+1,i+1),pt(j,i+1),pt(j,i)];
      mesh.face(pts,i%7===0?m.silver:m.ivory);
    }
    const feed=add(center,mul(axis,radius*.85));
    for(let i=0;i<3;i++) {
      const a=TAU*i/3;
      rod(mesh,add(center,add(mul(axis,radius*.31),add(mul(V,radius*Math.cos(a)),mul(B,radius*Math.sin(a))))),feed,.43,m.graphite);
    }
    turned(mesh,feed,axis,[[-1,1.2],[2,1.2]],m.foil,{sides:8});
  }
  function workshop() {
    const mesh=new Mesh(),X=[1,0,0];
    const hull=(prof,mat,opts={})=>turned(mesh,[0,0,0],X,prof,mat,opts);
    // Docked, tapered command craft, a dark engine throat and fluted service drum.
    hull([[-243,20],[-240,20],[-214,11],[-211,12]],m.graphite);
    hull([[-244,20.4],[-242.4,20.4]],m.silver,{cap:m.black});
    hull([[-217,13],[-212,22,m.ridge],[-207,28],[-202,30,m.ridge],[-189,30],
      [-187,31,m.navy],[-178,31,m.alloy],[-155,30],[-150,29,m.ridge],[-142,29],[-139,28],
      [-111,14,m.black],[-108,13]],m.alloy);
    for(const x of [-202,-185,-153,-141])hull([[x,30.2],[x+1.5,30.4]],m.silver);
    for(const k of [0,1,2]) {
      const x=-138+5.1*k,r=26.4-2.45*k;
      box(mesh,[x,7,r-.3],3.4,6,1.2,m.glass);
    }
    hull([[-111,13],[-107,16,m.foil],[-103,16,m.black],[-98,15],[-92,22],
      [-86,37,m.ridge],[-75,40,m.alloy],[-52,40],[-48,37,m.black],[-45,32]],m.alloy);
    // Open service truss exposes the silver transfer tunnel and its coupling rings.
    hull([[-49,18],[-42,20],[-35,20,m.ridge],[-32,17],[-7,17,m.navy],[-4,18],
      [1,19,m.alloy],[24,19,m.ridge],[30,19,m.shell],[44,17],[53,19]],m.shell);
    truss(mesh,[-53,0,0],[49,0,0],52,55,3,1.7);
    for(const x of [-37,-5,24,42])hull([[x,19.2],[x+2.2,19.2]],m.ridge);
    // Workshop shell with a genuine sector cut through the cylindrical wall.
    const section=(x,a)=>x>77&&x<190&&a>TAU*3/56&&a<TAU*25/56;
    hull([[46,26,m.foil],[52,35,m.ridge],[57,41,m.shell],[67,46,m.ochre],[71,46,m.shell],
      [77,46],[101,46],[127,46],[158,46],[190,46,m.shell],[198,46,m.navy],
      [204,46,m.ridge],[219,45],[224,42,m.graphite],[230,37]],m.shell,{cut:section,sides:56,cap:m.ridge});
    hull([[229,30],[234,26],[238,23]],m.silver,{cap:m.graphite});
    hull([[237.5,19],[239,19]],m.ridge,{cap:m.navy});
    for(const x of [56,69,195,203,220]) {
      const r=x===56?41:x===220?45:46.55;
      hull([[x,r],[x+1.65,r]],m.rail);
    }
    // Revealed pressure bulkheads, lined floor, equipment desks and storage racks.
    for(const x of [78,126,189]) {
      const r=x===126?40.5:43;
      hull([[x-1.5,r],[x+1.5,r]],m.ivory,{cap:m.ceramic});
      turned(mesh,[x+1.6,0,0],X,[[0,12],[1,12]],m.graphite,{cap:m.foil});
    }
    box(mesh,[133,-25,5],111,2.5,59,m.ochre,m.ceramic);
    box(mesh,[134,2,-23],108,49,2,m.ceramic);
    for(let i=0;i<8;i++) {
      const x=84+i*14;
      box(mesh,[x,-23,4],12.7,1.3,45,i%3===0?m.ochre:m.ceramic);
      box(mesh,[x,16,-19],12,12,6,i%3===0?m.foil:m.white);
      box(mesh,[x,15,-15.5],8,2.4,1.2,m.graphite);
      box(mesh,[x,-2,-14],12.9,18,12,m.ivory,m.ridge);
    }
    for(const x of [91,107,145,175]) {
      box(mesh,[x,-15,1],12,14,9,m.ochre,m.ceramic);
      box(mesh,[x,-7,3],14,2,13,m.ivory);
      box(mesh,[x,-3,-.5],9,6,2.4,m.navy);
      box(mesh,[x,-2.5,1],6.7,3.3,.8,m.blueLamp);
      rod(mesh,[x+3,-23,14],[x+3,-15,14],1,m.rail);
      box(mesh,[x+3,-15,14],6,1.4,6,m.foil);
    }
    for(const x of [114,156,170]) {
      turned(mesh,[x,-12,-3],[0,1,0],[[0,3.6],[13,3.6],[15,2]],m.white,{sides:12});
    }
    for(const a of [TAU*3/56,TAU*25/56]) {
      const y=46*Math.cos(a),z=46*Math.sin(a);
      rod(mesh,[77,y,z],[190,y,z],1.55,m.foil);
      rod(mesh,[78,y-2.2,z-1.9],[190,y-2.2,z-1.9],.88,m.ivory);
    }
    // Two broad segmented wings and their offset hinge boxes.
    for(const side of [-1,1]) {
      const p=[137,side*42,-9],start=[137,side*61,-15-side*9];
      rod(mesh,p,start,4.4,m.ridge,16);
      box(mesh,start,17,6,11,m.foil);
      array(mesh,start,[0,side*138,-side*61],[1,0,0],3,110,2.4);
    }
    // Secondary cruciform observatory and triangulated saddle.
    const head=[-58,65,-15];
    for(const x of [-81,-39])for(const z of [-25,20])rod(mesh,[x,23,z],add(head,[(x+60)*.42,-4,(z+2)*.45]),1.65);
    truss(mesh,[-60,36,-8],head,15,17,2,1.2);
    box(mesh,head,29,19,26,m.silver,m.ridge);
    for(const [span,across,width,n] of [
      [[61,120,-20],[.89,-.45,0],31,4],[[-49,-89,21],[.875,-.48,0],26,3],
      [[-102,51,5],[.43,.85,.3],31,3],[[98,-50,-9],[.46,.87,.14],27,3]
    ]) {
      const a=add(head,mul(unit(span),15));
      rod(mesh,head,a,2.1,m.ochre);
      array(mesh,a,span,across,n,width);
    }
    turned(mesh,[-62,-12,32],[0,-.18,1],[[0,13],[7,15],[14,14],[15,11]],m.alloy,{cap:m.black});
    rod(mesh,[-47,-31,0],[-45,-99,25],.98,m.rail);
    rod(mesh,[-45,-99,25],[-43,-157,38],.50,m.ivory);
    dish(mesh,[-69,67,7],[-.5,.53,.67],12);
    return mesh;
  }
  function wheel() {
    const mesh=new Mesh(),R=219,Z=[0,0,1];
    const section=[
      [-18,11,m.ceramic],[-13,19,m.shell],[9,19,m.ivory],[17,15,m.ridge],[21,11,m.silver],
      [22,8,m.graphite],[22,4,m.navy],[22,-4,m.black],[21,-8,m.rail],[20,-11,m.shell],
      [16,-18,m.ceramic],[10,-20,m.shell],[-11,-20,m.ivory],[-18,-14,m.graphite],[-19,-6,m.black],[-19,6,m.ceramic]
    ];
    const sectors=96;
    for(let i=0;i<sectors;i++) {
      const a=TAU*i/sectors,b=TAU*(i+1)/sectors,U=[Math.cos(a),Math.sin(a),0],V=[Math.cos(b),Math.sin(b),0];
      function arc(vec,r,z) {return [vec[0]*(R+r),vec[1]*(R+r),z];}
      for(let j=0;j<section.length;j++) {
        const [r,z,skin]=section[j],[rr,zz]=section[(j+1)%section.length];
        const na=unit(add(mul(U,z-zz),mul(Z,rr-r))),nb=unit(add(mul(V,z-zz),mul(Z,rr-r)));
        const u=i/12,v=(j%4)/4;
        mesh.face([arc(U,r,z),arc(V,r,z),arc(V,rr,zz),arc(U,rr,zz)],skin,
          [[u,v],[u+1/12,v],[u+1/12,v+.25],[u,v+.25]],[na,nb,nb,na]);
      }
      const f=a+TAU*.5/sectors,E=[Math.cos(f),Math.sin(f),0],T=[-E[1],E[0],0];
      // Paired portholes in an inset dark ribbon, with broken glints along the rim.
      if(i%8!==0) {
        const win=add(mul(E,R+22.1),[0,0,1.6]);
        billet(mesh,win,mul(T,2.05),[0,0,1.45],mul(E,.22),m.black,i%7===2?m.lamp:m.blueLamp);
      }
      if(i%4===0) {
        const a0=arc(E,-12,19.55),b0=arc(E,10,19.55);
        rod(mesh,a0,b0,.57,m.graphite,5);
        rod(mesh,add(a0,mul(T,1.4)),add(b0,mul(T,1.4)),.50,m.silver,5);
      }
      if(i%12===5) {
        const top=arc(E,4,19.8);
        billet(mesh,top,mul(T,6.0),mul(E,4.8),[0,0,.8],m.graphite,m.ridge);
        const base=arc(E,20,-10);
        billet(mesh,base,mul(T,2.7),mul(E,7),[0,0,1.5],m.graphite,m.ochre);
      }
    }
    for(const a of [.37,.37+TAU/3,.37+2*TAU/3]) {
      const E=[Math.cos(a),Math.sin(a),0],T=[-E[1],E[0],0];
      turned(mesh,[0,0,0],E,[[20,18],[42,13],[70,10],[153,8],[180,10],[201,17]],m.shell,{sides:10});
      for(const d of [54,171,190]) {
        const rr=d===54?12:d===171?10:15;
        turned(mesh,[0,0,0],E,[[d,rr],[d+3,rr]],m.rail,{sides:12});
      }
      const railAt=(d,side,z)=>add(add(mul(E,d),mul(T,side)),[0,0,z]);
      for(const s of [-1,1])rod(mesh,railAt(44,s*11,-6),railAt(189,s*9,-5),.85,m.ochre);
      billet(mesh,railAt(196,0,0),mul(E,7),mul(T,12),[0,0,9],m.rail,m.ridge);
    }
    turned(mesh,[0,0,0],Z,[[-53,10],[-49,21,m.ridge],[-32,22,m.navy],[-27,25,m.ivory],[-15,30],
      [8,33,m.shell],[17,29,m.ridge],[21,25,m.ivory],[33,23],[40,17,m.graphite],[47,16]],m.ivory,{sides:56,cap:m.ridge});
    turned(mesh,[0,0,0],Z,[[47,12],[49,11]],m.rail,{cap:m.black});
    rod(mesh,[-2,0,38],[-11,13,73],1.05,m.silver);
    dish(mesh,[-11,13,72],[-.6,.42,.75],10.5);
    const pod=[-118,151,1],end=[-138,178,26];
    rod(mesh,pod,end,2.7,m.rail);
    turned(mesh,end,[.72,.69,0],[[-12,5],[-9,8],[9,8],[14,4]],m.foil,{cap:m.ridge});
    return mesh;
  }
  function vista() {
    const mesh=new Mesh(),Z=[0,0,1];
    truss(mesh,[-170,0,-5],[171,0,-5],15,14,16,1.18);
    const longBay=(x,z)=>turned(mesh,[x,0,0],Z,[[z,8],[z+5,12],[z+25,12],[z+29,9]],m.alloy,{cap:m.ridge});
    for(const x of [-88,-34,24,77])longBay(x,-15);
    for(const x of [-108,83,141]) {
      rod(mesh,[x,4,0],[x,17,0],1.8,m.rail);
      array(mesh,[x,17,0],[1,55,-3],[1,0,.15],3,8.5,1.2);
    }
    for(const sign of [-1,1]) {
      const start=[sign*142,-1,-2];
      array(mesh,start,[sign*114,1,-7],[.06,.35,1],4,28,1.9);
      for(const x of [sign*65,sign*109])array(mesh,[x,-4,8],[sign*4,0,47],[1,0,-sign*.085],3,31,1.9);
    }
    truss(mesh,[-8,0,0],[-8,0,84],12,11,5,1.1);
    turned(mesh,[-9,-2,0],Z,[[-25,8],[-20,13],[19,15],[24,12],[56,12],[61,11],[69,9]],m.alloy,{cap:m.black});
    turned(mesh,[17,-4,0],Z,[[6,9],[18,11],[65,11],[72,7]],m.ridge,{cap:m.graphite});
    for(const x of [-28,-12,4,20]) {
      rod(mesh,[x,6,-8],[x,15,-8],1.0,m.rail);
      turned(mesh,[x,15,-8],[0,1,0],[[0,3.1],[2,4.2],[7,4.2],[9,2.8]],m.foil,{sides:12});
    }
    rod(mesh,[54,4,-4],[54,21,-5],1.5,m.rail);
    dish(mesh,[54,21,-5],[-.23,.93,.27],8.1);
    for(const x of [-96,96]) {
      box(mesh,[x,10,0],13,8,8,m.foil);
      rod(mesh,[x+8,5,-4],[x+8,24,-4],.46,m.silver);
    }
    return mesh;
  }
  function tender() {
    const mesh=new Mesh(),X=[1,0,0];
    turned(mesh,[0,0,0],X,[[-28,4],[-24,7],[-12,8],[4,7],[17,5],[29,.5]],m.ivory,{sides:22,cap:m.black});
    for(const side of [-1,1]) {
      const p=[[-22,0,side*3],[-21,-1,side*21],[0,-1,side*13],[12,0,side*4]];
      mesh.face(p,m.alloy,undefined,p.map(()=>[0,1,0]));
      rod(mesh,p[1],p[2],.48,m.silver);
      turned(mesh,[-24,-1,side*3],X,[[-5,2.1],[0,1.6]],m.graphite,{sides:10});
    }
    mesh.face([[-21,3,0],[-23,15,0],[-17,14,0],[-5,5,0]],m.silver);
    turned(mesh,[7,4.9,0],X,[[-4,3.0],[0,3.8],[7,1.7],[9,.4]],m.glass,{sides:14});
    return mesh;
  }
  const cache=[];
  function plate(id) {
    if(cache[id])return cache[id];
    if(id===0)cache[id]=raster(workshop(),[-.31,.27,.49],[-.56,.72,.42],{scale:2.35,ambient:.31});
    if(id===1)cache[id]=raster(wheel(),[.075,1.025,-.81],[-.62,.70,.43],{scale:2.35,ambient:.34});
    if(id===2)cache[id]=raster(vista(),[.08,.37,-.035],[-.23,.54,-.81],{scale:2.25,ambient:.135,exposure:.85});
    if(id===3)cache[id]=raster(tender(),[-.48,.62,-.36],[-.63,.72,.27],{scale:3,ambient:.29});
    return cache[id];
  }
  return {plate};
})();
