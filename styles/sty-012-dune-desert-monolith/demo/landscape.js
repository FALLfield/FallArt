/* All dimensions are in scene metres. +Y is up. All surfaces are built locally. */
"use strict";
const Landscape = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  function rng(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  function unit(v) {
    const length = Math.hypot(...v) || 1;
    return v.map(x => x / length);
  }
  function placement(x = 0, y = 0, z = 0, yaw = 0, scale = 1) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return p => [x + scale*(c*p[0]+s*p[2]), y+scale*p[1], z+scale*(c*p[2]-s*p[0])];
  }
  const identity = p => p;
  const SAND = 0, PLASTER = 1, BASALT = 2, LIMESTONE = 3, ASHLAR = 4, TALUS = 5, REVEAL = 6;
  class Mesh {
    constructor() { this.data = []; this.indices = []; }
    vertex(p, n, local, mat, seed) {
      const i = this.data.length / 11;
      this.data.push(...p, ...n, ...local, mat, seed);
      return i;
    }
    poly(points, mat, seed, place = identity) {
      const world = points.map(place);
      const n = unit(cross(sub(world[1], world[0]), sub(world[2], world[0])));
      const first = this.data.length / 11;
      world.forEach((p, i) => this.vertex(p, n, points[i], mat, seed));
      for (let j = 2; j < world.length; j++) this.indices.push(first, first+j-1, first+j);
    }
    // Four bottom and four top corners in counterclockwise order as seen from above.
    solid(low, high, mat, seed, place) {
      this.poly(high, mat, seed, place);
      this.poly(low.slice().reverse(), mat, seed, place);
      for (let i = 0; i < 4; i++) {
        const j = (i+1)%4;
        this.poly([low[i], low[j], high[j], high[i]], mat, seed, place);
      }
    }
    box(x0,x1,y0,y1,z0,z1,mat,seed,place = identity) {
      const ring = y => [[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]];
      this.solid(ring(y0), ring(y1), mat, seed, place);
    }
    finish() {
      return { vertices: new Float32Array(this.data), indices: new Uint32Array(this.indices) };
    }
  }

  // Each ridge has a long windward slope and a shorter slip face. Its crest curves
  // through world space, so the ripple direction can be independent of its outline.
  function dune(x, z, z0, tilt, height, front, back, phase) {
    const crest = z0 + tilt*x + 1.65*Math.sin(.115*x + phase) + .55*Math.sin(.31*x + phase*.7);
    const distance = z - crest;
    const d = Math.abs(distance) / (distance < 0 ? back : front);
    return height * Math.exp(-Math.pow(d, 1.37)) * (.90+.10*Math.sin(.17*x+phase));
  }
  function ground(scene, x, z) {
    let h = .11 + .12*Math.sin(x*.35+z*.16) + .09*Math.cos(z*.46-x*.09);
    if (scene === 0) {
      h += 1.64*Math.exp(-((x-1.89)**2/2.95+(z+1.13)**2/5.6));
      h += dune(x,z,3.6,-.49,.56,2.9,.95,2) + dune(x,z,-7.8,.34,2.55,5,2.6,1);
      h += dune(x,z,-17.6,-.34,2.3,6.2,2.9,4);
    } else if (scene === 1) {
      h += dune(x,z,6.1,-.46,.76,5.2,1.8,.7) + dune(x,z,-2,.39,.94,3.6,1.5,3.2);
      h += dune(x,z,-12,-.34,2.14,5.8,2.45,.3) + dune(x,z,-24,.52,2.9,7.7,3.3,4);
    } else {
      h += dune(x,z,8.4,.56,1.42,4.35,1.25,2.8) + dune(x,z,-4,-.4,1.25,3.9,1.42,1.1);
      h += dune(x,z,-14,.36,2.05,7.0,2.3,4.2);
    }
    h += dune(x,z,-38,-.21,3.35,8.8,3.6,1.1) + dune(x,z,-58,.19,4.6,10,4.6,3);
    return h;
  }
  function terrain(mesh, scene) {
    // Finer tessellation near the lens and a wide, slowly coarsening horizon.
    const xs = [], zs = [];
    for (let i = -119; i <= 119; i++) {
      const u = i/119;
      xs.push(19*u + 91*u**5);
    }
    for (let i = -193; i <= 89; i++) {
      const u = i/122;
      zs.push(33*u + 8.2*u**5);
    }
    for (let j=0; j<zs.length; j++) for (let i=0; i<xs.length; i++) {
      const x=xs[i], z=zs[j], d=.035;
      const n=unit([ground(scene,x-d,z)-ground(scene,x+d,z),2*d,ground(scene,x,z-d)-ground(scene,x,z+d)]);
      const p=[x,ground(scene,x,z),z], k=mesh.vertex(p,n,p,SAND,0);
      if (i && j) {
        const w=xs.length;
        mesh.indices.push(k-w-1,k-1,k,k-w-1,k,k-w);
      }
    }
  }
  function portal(mesh) {
    const p = placement(0,0,0,.91);
    const l=-1.88, r=.90, top=4.74, f=.30;
    mesh.box(-10,l,-.4,10,-.32,f,PLASTER,3,p);
    mesh.box(r,2.89,-.4,10,-.32,f,PLASTER,3,p);
    mesh.box(l,r,top,10,-.32,f,PLASTER,3,p);
    // Turn of the interior wall and the thickness of the opening.
    mesh.box(2.89,3.36,-.4,10,-.32,13,PLASTER,4,p);
    mesh.box(l,l+.095,-.1,top,-.35,f+.01,REVEAL,1,p);
    mesh.box(r-.095,r,-.1,top,-.35,f+.01,REVEAL,2,p);
    mesh.box(l,r,top-.075,top,-.35,f+.01,REVEAL,3,p);
    // Continuous mitred, stepped surround; the small alternating steps catch light.
    const profile = [[-.065,.013],[-.054,.077],[-.034,.095],[-.01,.077],[.024,.084],[.045,.12],
      [.075,.12],[.091,.085],[.110,.088],[.122,.135],[.144,.136],[.154,.09],
      [.185,.096],[.202,.156],[.231,.156],[.253,.10],[.257,.001]];
    const arch = (d,depth) => [[l-d,-.26,f+depth],[l-d,top+d,f+depth],[r+d,top+d,f+depth],[r+d,-.26,f+depth]];
    for(let k=1;k<profile.length;k++){
      const a=arch(...profile[k-1]), b=arch(...profile[k]);
      for(let j=0;j<3;j++) mesh.poly([a[j],a[j+1],b[j+1],b[j]],BASALT,.2+j*.11,p);
    }
    // Eroded returns of another enclosure well beyond the buried threshold.
    const out = placement(-4.2,0,-17.8,-.37);
    mesh.box(-4,-.9,0,3.10,-.48,.24,PLASTER,6,out);
    mesh.box(1.4,4.5,0,2.6,-.45,.22,PLASTER,6,out);
  }
  function monolith(mesh) {
    const place=placement(-.46,-.40,-.35,-.21);
    const around=112, up=115, first=mesh.data.length/11;
    const signedPower=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);
    function pt(theta,v){
      const ux=signedPower(Math.cos(theta),.70), uz=signedPower(Math.sin(theta),.62);
      // A split crown, compacted wavy iron bed, and a pedestal gnawed by wind.
      const split=1.42*Math.exp(-Math.pow((ux-.17)/.071,2));
      const crown=7.22-.50*ux-.69*ux*ux-.15*uz+.075*Math.sin(ux*11+uz*2)-split;
      const y=v*crown;
      const bed=y+ux*.17+.13*Math.sin(ux*2.6+uz);
      const red=smooth(2.9,3.16,bed)*(1-smooth(4.30,4.55,bed));
      const foot=.69+.31*smooth(.25,2.1,y), cap=1-.26*smooth(5.05,7.62,y);
      const grooves=red*(.030*Math.sin(12*bed+2.2*ux+1.7*uz)+.016*Math.sin(24*bed-uz));
      const bedding=.012*Math.sin(bed*15+ux*3+uz)+.005*Math.sin(bed*31+uz*4);
      const scale=foot*cap*(1-.14*red)+grooves+bedding;
      const shoulder=.17*Math.sin(ux*6+uz*2+v*5)*smooth(.2,2.0,y);
      return [2.17*ux*scale-.27*v+.13*Math.sin(v*6), y,
        (1.23*uz+.22*ux)*scale+shoulder + .10*Math.sin(v*9+ux*2)];
    }
    for(let j=0;j<=up;j++) for(let i=0;i<=around;i++) {
      const t=TAU*i/around,v=j/up, local=pt(t,v);
      const a=sub(place(pt(t+.002,v)),place(pt(t-.002,v)));
      const b=sub(place(pt(t,Math.min(1,v+.001))),place(pt(t,Math.max(0,v-.001))));
      mesh.vertex(place(local),unit(cross(b,a)),local,LIMESTONE,.7);
      if(i&&j) {
        const k=first+j*(around+1)+i,w=around+1;
        mesh.indices.push(k-w-1,k-1,k,k-w-1,k,k-w);
      }
    }
    // Close the cleft with a narrow undulating surface across the depth.
    for(let i=0;i<around/2;i++){
      const a=TAU*i/around,b=TAU*(i+1)/around;
      const front=pt(a,1), back=pt(-a,1);
      const frontB=pt(b,1),backB=pt(-b,1);
      if(i===0) mesh.poly([front,frontB,backB],LIMESTONE,.7,place);
      else if(i===around/2-1) mesh.poly([front,frontB,back],LIMESTONE,.7,place);
      else mesh.poly([front,frontB,backB,back],LIMESTONE,.7,place);
    }
    // An eroded socket from the same formation, mostly silted up.
    const ring=placement(3.17,ground(1,3.17,-4.3)-.12,-4.3,-.38);
    const profile=[[.87,-.35],[.98,-.15],[.95,.19],[.87,.31],[.62,.34],[.60,.29],[.52,.29],[.50,.35],[.44,.35],[.40,.18],[.37,-.35]];
    const ringPoint=(t,rd,z)=>[Math.cos(t)*rd+.022*Math.sin(5*t),Math.sin(t)*rd*1.09+.014*Math.cos(8*t),z+.026*Math.sin(4*t)];
    for(let k=1;k<profile.length;k++) for(let i=0;i<64;i++){
      const a=i*TAU/64,b=(i+1)*TAU/64;
      mesh.poly([ringPoint(a,...profile[k-1]),ringPoint(b,...profile[k-1]),ringPoint(b,...profile[k]),ringPoint(a,...profile[k])],TALUS,.78,ring);
    }
  }

  function tomb(mesh,place,width,depth,h,rows,random,withGate) {
    const ring = v => {
      const x=width*mix(1,.345,v)*.5,z=depth*mix(1,.37,v)*.5;
      return [[-x,z],[x,z],[x,-z],[-x,-z]].map(([px,pz])=>[
        px,h*v+.025*Math.sin(.65*px+pz+v*3)-.14*smooth(.86,1,v)*(.5+.5*Math.cos(px+pz)),pz
      ]);
    };
    const coreRing = v => ring(v).map(([x,y,z])=>[x*.984,y,z*.984]);
    mesh.solid(coreRing(-.035),coreRing(1.0),REVEAL,.4,place);
    // Individual battered ashlars. Bed joints taper with the walls, and corner
    // stones of adjacent faces share a silhouette.
    for(let row=0;row<rows;row++) {
      const lo=ring(row/rows), hi=ring((row+1)/rows);
      for(let face=0;face<4;face++){
        const next=(face+1)%4, a=lo[face], b=lo[next], c=hi[face],d=hi[next];
        const len=Math.hypot(...sub(a,b));
        const intervals=[0];
        let pos=0;
        while(pos<1) {
          let span=(.43+random()*.63)/len;
          if(row%2 && pos===0) span*=.55;
          pos+=span;
          if(1-pos<.27/len) pos=1;
          intervals.push(pos);
        }
        const out=unit(cross(sub(b,a),sub(c,a)));
        function point(u,v,k){
          return a.map((value,i)=>mix(mix(value,b[i],u),mix(c[i],d[i],u),v)+out[i]*k);
        }
        for(let j=1;j<intervals.length;j++){
          const left=intervals[j-1]+.0035/len, right=intervals[j]-.0035/len;
          const radius=(.013+random()*.026)/len, lift=.009+random()*.037;
          const cut=.025+random()*.09, shrink=(row===rows-1?random()*.14:0);
          const base=[point(left,.015,-.018),point(right,.015,-.018),point(right,.993-shrink,-.018),point(left,.993-shrink,-.018)];
          const front=[point(left+radius,.023+cut*.22,lift),point(right-radius*.85,.034+cut*.25,lift),
            point(right-.22*radius,.88+cut*.3-shrink,lift),point(right-radius*1.55,.974-shrink,lift),
            point(left+radius*.8,.971-shrink,lift),point(left+radius*.17,.89-shrink,lift)];
          const seed=random();
          mesh.poly(front,ASHLAR,seed,place);
          mesh.poly([base[0],base[1],front[1],front[0]],ASHLAR,seed,place);
          mesh.poly([base[1],base[2],front[3],front[2],front[1]],ASHLAR,seed,place);
          mesh.poly([base[2],base[3],front[4],front[3]],ASHLAR,seed,place);
          mesh.poly([base[3],base[0],front[0],front[5],front[4]],ASHLAR,seed,place);
        }
      }
    }
    if(!withGate) return;
    const cx=1.38,z=depth*.5+.55,g=3.14;
    // Recess, flaring piers, a cavetto cornice and three almost buried treads.
    mesh.box(cx-1.20,cx+1.20,-.3,g-.15,z-1.45,z-1.37,REVEAL,.8,place);
    for (const s of [-1,1]) {
      const a=cx+s*.69,b=cx+s*1.50;
      const low=[[a,0,z+.52],[b,0,z+.52],[b,0,z-1.4],[a,0,z-1.4]];
      const high=low.map(([x,y,zz])=>[cx+(x-cx)*.92,g,zz-.21]);
      mesh.solid(low,high,ASHLAR,.77,place);
      mesh.box(Math.min(a,b),Math.max(a,b),-.3,g-.1,z+.53,z+.61,ASHLAR,.62,place);
    }
    mesh.box(cx-1.43,cx+1.43,g-.50,g+.01,z-1.4,z+.49,ASHLAR,.74,place);
    mesh.box(cx-1.57,cx+1.57,g-.04,g+.093,z-1.46,z+.58,ASHLAR,.56,place);
    mesh.box(cx-1.67,cx+1.67,g+.093,g+.23,z-1.49,z+.70,ASHLAR,.78,place);
    for(let i=0;i<3;i++) mesh.box(cx-1.35,cx+1.35,0,.09+i*.10,z+.32,z+1.58-i*.35,ASHLAR,.75-i*.05,place);
  }
  function rubble(mesh,scene,random){
    // Low, split slabs in loose deposits. Leave the pure lee slopes largely clear.
    const clusters=scene===2?24:10;
    for(let j=0;j<clusters;j++) {
      const cx=(random()-.5)*(scene===2?42:26);
      const cz=-12+random()*(scene===2?34:22);
      for(let k=0;k<(scene===2?15:7);k++) {
        const x=cx+(random()-.5)*4,z=cz+(random()-.5)*3;
        let size=.027+.26*random()**2;
        if(scene===0) size*=.56;
        if(k===0&&scene===2) size*=1.95;
        const p=placement(x,ground(scene,x,z)-.025,z,random()*6);
        const count=5+Math.floor(random()*3),base=[],top=[],seed=random();
        const tall=size*(.47+random()*.57);
        for(let i=0;i<count;i++){
          const a=-TAU*i/count,r=size*(.77+.35*random());
          base.push([Math.cos(a)*r,-.17*size,Math.sin(a)*r*.73]);
          top.push([.11*size+Math.cos(a)*r*.69,tall*(.59+.41*random()),Math.sin(a)*r*.60]);
        }
        mesh.poly(top,TALUS,seed,p);
        for(let i=0;i<count;i++) {
          const n=(i+1)%count;
          mesh.poly([base[i],base[n],top[n],top[i]],TALUS,seed,p);
        }
      }
    }
  }
  function build(scene) {
    const mesh=new Mesh(), random=rng(21951+scene);
    terrain(mesh,scene);
    if(scene===0) portal(mesh);
    if(scene===1) monolith(mesh);
    if(scene===2){
      tomb(mesh,placement(-1.95,.14,-2,.13),10.7,9.5,8.27,29,random,true);
      tomb(mesh,placement(15.1,.08,-22.1,-.19,.83),8.3,7.5,6.95,24,random,false);
    }
    rubble(mesh,scene,random);
    return mesh.finish();
  }
  function spindrift(scene) {
    const ribbons=[
      [[-7.8,.34,1],[3.6,-.49,2]],
      [[-12,-.34,.3],[-2,.39,3.2],[6.1,-.46,.7]],
      [[-14,.36,4.2],[-4,-.4,1.1],[8.4,.56,2.8]]
    ][scene];
    const verts=[],indices=[];
    for(const [z0,tilt,phase] of ribbons) {
      const first=verts.length/5;
      for(let i=0;i<=180;i++) {
        const x=(i-90)*.31;
        const z=z0+tilt*x+1.65*Math.sin(.115*x+phase)+.55*Math.sin(.31*x+phase*.7);
        const y=ground(scene,x,z);
        for(let j=0;j<3;j++) {
          const v=j/2;
          verts.push(x+.76*v,y-.065+v*(.72+.2*Math.sin(x*.64+phase)),z-.30*v,v,phase);
          if(i&&j){
            const k=first+3*i+j;indices.push(k-4,k-1,k,k-4,k,k-3);
          }
        }
      }
    }
    return {vertices:new Float32Array(verts),indices:new Uint16Array(indices)};
  }
  return {build,spindrift,rng,unit,sub,cross,mix,clamp};
})();
