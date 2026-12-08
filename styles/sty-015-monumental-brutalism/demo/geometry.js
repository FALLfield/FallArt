/* Static, metre-scale models. Each corner carries a world position, normal,
   planar material coordinates, surface family and a deterministic batch number. */
const Architecture = (() => {
  'use strict';
  const CAST = 0, EDGE = 1, IRON = 2, GLASS = 3, ALLOY = 4, STONE = 5;
  const LAMP = 6, PATINA = 7, BOARD = 8, INK = 9;
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const unit = a => a.map(v => v / (Math.hypot(...a) || 1));

  class Model {
    constructor() { this.data = []; this.batch = 0; }
    face(points, material, batch, texcoords) {
      const n = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));
      const uv = texcoords || points.map(([x,y,z]) =>
        Math.abs(n[1]) > .8 ? [x,z] : Math.abs(n[0]) > Math.abs(n[2]) ? [z,y] : [x,y]);
      for (let i = 1; i < points.length - 1; i++) {
        for (const j of [0, i, i+1]) this.data.push(...points[j], ...n, ...uv[j], material, batch);
      }
    }
    box(x, y, z, X, Y, Z, m = CAST) {
      const s = ++this.batch;
      const a = [x,y,z], b = [X,y,z], c = [X,y,Z], d = [x,y,Z];
      const e = [x,Y,z], f = [X,Y,z], g = [X,Y,Z], h = [x,Y,Z];
      for (const face of [[d,c,g,h],[b,a,e,f],[a,d,h,e],[c,b,f,g],[h,g,f,e],[a,b,c,d]]) {
        this.face(face, m, s);
      }
    }
    rod(a, b, radius, material = IRON, sides = 8) {
      const axis = unit(sub(b,a));
      const u = unit(cross(axis, Math.abs(axis[1]) > .85 ? [1,0,0] : [0,1,0]));
      const v = cross(axis,u);
      const ring = center => Array.from({length:sides}, (_,i) => {
        const t = i*2*Math.PI/sides;
        return center.map((x,j) => x + radius*(u[j]*Math.cos(t)+v[j]*Math.sin(t)));
      });
      const lo = ring(a), hi = ring(b), s = ++this.batch;
      for (let i=0; i<sides; i++) {
        const j = (i+1)%sides;
        this.face([lo[i],lo[j],hi[j],hi[i]],material,s);
      }
      this.face(hi,material,s);
      this.face(lo.reverse(),material,s);
    }
    // Tapered / twisted courses, with each facet cut along its actual fold.
    course(lower, upper, mat = ALLOY) {
      const s = ++this.batch;
      for (let i=0; i<lower.length; i++) {
        const j=(i+1)%lower.length;
        this.face([lower[i],upper[i],upper[j]],mat,s);
        this.face([lower[i],upper[j],lower[j]],mat,s);
      }
      this.face(upper.slice().reverse(),mat,s);
      this.face(lower,mat,s);
    }
    stencil(x,y,z,w,h,index) {
      this.face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],INK,index,
        [[0,0],[1,0],[1,1],[0,1]]);
    }
    finish() { return new Float32Array(this.data); }
  }

  function passage() {
    const g = new Model();
    // Offset entrance pier, transfer slab and two sun breakers above the cut.
    g.box(-14,-.4,-10.3,-2.32,12.8,-6.8);
    g.box(-7.25,-.4,-6.79,-4.45,14.3,-5.90,EDGE);
    g.box(-2.32,4.58,-12.2,4.0,9.1,-8.65);
    g.box(-2.8,8.97,-8.9,3.1,9.23,-8.40,EDGE);
    const canopy = [[-6.9,-8.98],[2.9,-8.98],[2.90,-4.45],[-6.9,-8.20]];
    g.course(canopy.map(([x,z])=>[x,9.03,z]),canopy.map(([x,z])=>[x,9.51,z]),CAST);
    g.box(-5.2,10.15,-4.18,2.92,10.65,-2.90);
    g.box(2.18,-.4,-14.2,5.6,13.0,-4.1);
    g.box(1.61,5.62,-5.55,4.70,13.60,.75);
    g.box(1.81,6.13,.74,5.2,12.60,3.12);
    // Bridge deck, upstand, recessed weather joint and separate coping.
    g.box(-2.84,-.36,-27,2.72,-.012,10,STONE);
    g.box(-2.76,-.48,-10.2,-2.39,1.095,9.4,BOARD);
    g.box(-2.79,1.095,-10.23,-2.37,1.16,9.44,EDGE);
    g.box(2.13,-.45,-11.8,2.75,3.79,9.0);
    g.box(2.10,3.79,-11.81,2.79,3.87,9.0,EDGE);
    g.box(-2.388,-.017,-12,-2.358,.026,10,IRON);
    g.box(2.09,-.017,-12,2.13,.026,10,IRON);
    // Each handrail light has a cast bezel, a shadow recess and a narrow lens.
    for (const z of [-7.8,-4.0,-.2,3.6,7.4]) {
      g.box(-2.392,.53,z-.15,-2.375,.73,z+.15,PATINA);
      g.box(-2.374,.554,z-.13,-2.366,.707,z+.13,IRON);
      g.box(-2.365,.571,z-.105,-2.362,.584,z+.105,LAMP);
    }
    // Pocket of deep shade with a raised daylight slit at the far end.
    g.box(-4.05,-.2,-30,-2.34,5.15,-9.65,BOARD);
    g.box(1.83,-.2,-30,3.5,6.5,-12.18);
    g.box(-3.5,3.98,-28.5,3.5,5.2,-12.18);
    g.box(-2.32,.0,-25.1,-.67,4.0,-24.5,BOARD);
    g.box(-.28,.0,-25.1,2.12,4.0,-24.5,BOARD);
    g.box(-.67,2.42,-25.1,-.28,4.0,-24.5,BOARD);
    g.box(-2.34,0,-18.9,-1.83,3.99,-18.5);
    for (let z=-12.8; z>-26; z-=2.45) {
      g.box(.24,3.944,z,.44,3.984,z+.18,IRON);
      g.box(.265,3.940,z+.025,.411,3.944,z+.155,LAMP);
    }
    g.stencil(-3.76,2.17,-6.796,1.05,.78,0);
    return g.finish();
  }

  // A chamfered rectangular footprint, in clockwise order seen from above.
  function ring(cx,y,cz,w,d,turn=0,cut=.18) {
    const contour = [[-1+cut,-1],[1-cut,-1],[1,-1+cut],[1,1-cut],
      [1-cut,1],[-1+cut,1],[-1,1-cut],[-1,-1+cut]];
    return contour.map(([u,v]) => [cx+u*w*Math.cos(turn)-v*d*Math.sin(turn),y,
      cz+u*w*Math.sin(turn)+v*d*Math.cos(turn)]);
  }

  function sculpture() {
    const g = new Model();
    g.box(-26,-.45,-20,28,0,18,STONE);
    g.box(-4.2,0,-3.48,3.05,.21,.62,EDGE);
    g.box(-3.98,.21,-3.27,2.84,.34,.41,CAST);
    const x=-1.08, z=-1.17;
    g.box(x-.53,.34,z-.56,x+.53,.45,z+.56,IRON);
    g.course(ring(x,.45,z,.31,.33,0,.09),ring(x,1.76,z,.31,.33,0,.09));
    // Folded skins pinch into machined dark collars between castings.
    for (let i=0;i<4;i++) {
      const b=1.74+i*1.38, shift=i*.043, twist=i*.095-.23;
      const lo=ring(x+shift,b,z,.350,.34,twist,.08);
      const waist=ring(x+shift-.09,b+.68,z+.025,.676-i*.019,.53,twist+.17,.08);
      const hi=ring(x+shift+.043,b+1.355,z,.35,.34,twist+.095,.08);
      g.course(lo,waist);
      g.course(waist,hi);
      if (i<3) g.course(ring(x+shift+.043,b+1.349,z,.342,.332,twist+.095,.08),
        ring(x+shift+.043,b+1.393,z,.342,.332,twist+.095,.08),PATINA);
    }
    // The second stele carries three solid open-yoke castings. Model the web
    // as a sequence of cross sections so the negative space is a true opening.
    const sx=1.04, sz=-1.82;
    g.box(sx-.54,.34,sz-.52,sx+.54,.444,sz+.52,IRON);
    g.course(ring(sx,.444,sz,.405,.392,-.10,.12),ring(sx,2.95,sz,.34,.35,.09,.12));
    g.course(ring(sx,2.95,sz,.34,.35,.09,.12),ring(sx-.10,3.46,sz,.23,.31,.17,.12));
    function yoke(y, angle, offset) {
      const s=++g.batch, height=.76, outer=.72, inner=.24;
      const at=(u,h,v)=>[sx+offset+u*Math.cos(angle)-v*Math.sin(angle),y+h,
        sz+u*Math.sin(angle)+v*Math.cos(angle)];
      const sections=[];
      // Elongated squared tips and a half-round spine.
      sections.push([.52,height*.5,.52,.14]);
      for (let i=0;i<=20;i++) {
        const t=Math.PI*.5+i*Math.PI/20;
        sections.push([outer*Math.cos(t),height*.5*Math.sin(t),
          inner*Math.cos(t),.14*Math.sin(t)]);
      }
      sections.push([.52,-height*.5,.52,-.14]);
      const profiles=sections.map(([ox,oy,ix,iy]) =>
        [at(ox,oy,-.36),at(ox,oy,.36),at(ix,iy,.36),at(ix,iy,-.36)]);
      for (let i=0;i<profiles.length-1;i++) {
        const a=profiles[i], b=profiles[i+1];
        for (let k=0;k<4;k++) {
          const j=(k+1)%4;
          g.face([a[j],a[k],b[k],b[j]],ALLOY,s);
        }
      }
      g.face(profiles[0],ALLOY,s);
      g.face(profiles.at(-1).slice().reverse(),ALLOY,s);
    }
    for(let i=0;i<3;i++) yoke(3.82+i*.785,-.30+i*.26,i*.056);
    // Low courtyard edge and bronze expansion joints ground the objects.
    g.box(-18,0,-9.3,17,.68,-8.9,EDGE);
    g.box(-19,.68,-9.36,17,.75,-8.85,EDGE);
    for (const px of [x,sx]) {
      for (const dx of [-.435,.435]) {
        for (const dz of [-.43,.43]) {
          const pz=px===x ? z : sz;
          g.rod([px+dx,.435,pz+dz],[px+dx,.47,pz+dz],.035,PATINA,6);
        }
      }
    }
    // The second camera actually passes the inner lip of this canopy.
    g.box(-8,-.24,6.74,-.48,4.6,7.72,BOARD);
    g.box(-8,3.13,6.74,6.5,4.62,7.72);
    g.box(3.25,0,6.74,6.5,3.14,7.72);
    return g.finish();
  }

  function elevation() {
    const g = new Model();
    g.box(-60,-.28,-38,52,0,50,STONE);
    const left=-21, right=6.36, rear=-12.1, front=2.52;
    // Low podium and broad, shallow stairs in front of the recessed entrance.
    for(let i=0;i<11;i++) {
      g.box(left-1,i*.132,-13.3,right+.9,(i+1)*.132,8.7-i*.41,STONE);
    }
    g.box(-19,1.452,-11.4,4.25,5.8,-1.84,BOARD);
    g.box(-14.8,1.46,-1.83,-5.0,4.49,-1.71,GLASS);
    for(let i=0;i<=8;i++) g.box(-14.8+i*1.22,1.46,-1.707,-14.756+i*1.22,4.49,-1.655,PATINA);
    g.box(-13.4,1.46,-.12,-6.96,2.22,2.09,BOARD);
    g.box(-7.05,1.45,-1.7,-4.82,4.16,-.3,BOARD);
    const pierX=[-19.65,-14.28,-8.92,-3.56,1.80];
    for(const px of pierX) {
      g.box(px,1.452,-1.72,px+1.14,6.48,.91);
      g.box(px,4.86,.91,px+1.14,6.48,2.0);
    }
    for(const pz of [-10.86,-6.7,-3.23]) g.box(3.6,1.452,pz,5.02,6.48,pz+1.0);
    g.box(left+.82,5.1,rear+.6,right-.76,5.72,front-.64);
    g.box(left+.97,5.72,rear+.72,right-1.35,6.48,front-1.28,GLASS);
    // Three belts of recessed glass. The fins flare toward the coping above.
    for(let row=0;row<3;row++) {
      const y=6.4+1.68*row;
      g.box(left,y,rear,right,y+.245,front,EDGE);
      g.box(left+.33,y+.24,rear+.45,right-.78,y+1.68,front-.84,GLASS);
      g.box(left,y+.245,front-.78,right,y+.31,front-.05,PATINA);
      for(let i=0;i<25;i++) {
        const x=left+i*1.12+.055, d=.218;
        const lo=[[x,y+.25,front-.86],[x+d,y+.25,front-.86],[x+d,y+.25,front-.29],[x,y+.25,front-.16]];
        const hi=[[x-.038,y+1.68,front-.86],[x+d,y+1.68,front-.86],[x+d,y+1.68,front+.17],[x-.038,y+1.68,front+.31]];
        g.course(lo,hi,EDGE);
        if(i<24) g.box(x+.63,y+.24,front-.84,x+.661,y+1.68,front-.80,PATINA);
      }
      for(let i=0;i<13;i++) {
        const z=rear+i*1.12+.08;
        const lo=[[right-.8,y+.25,z],[right-.23,y+.25,z],[right-.15,y+.25,z+.21],[right-.8,y+.25,z+.21]];
        const hi=[[right-.8,y+1.68,z],[right+.17,y+1.68,z],[right+.29,y+1.68,z+.21],[right-.8,y+1.68,z+.21]];
        g.course(lo,hi,EDGE);
      }
    }
    g.box(left,11.44,rear,right,12.05,front+.08);
    g.box(left-.028,12.05,rear-.04,right+.04,12.12,front+.12,EDGE);
    // Slipping a volume out from beneath the upper block makes the transfer
    // floor readable in silhouette, with a fine gallery rail for scale.
    g.box(-19.8,3.37,-1.3,-9.05,3.75,3.36,EDGE);
    for(let i=0;i<15;i++) g.rod([-19.69+.75*i,3.74,3.17],[-19.69+.75*i,4.40,3.17],.018);
    g.rod([-19.69,4.39,3.17],[-9.15,4.39,3.17],.027);
    for(const x of [-12.8,-.46]) {
      for(let i=0;i<3;i++) {
        const z=4.53+1.86*i, h=1.45-i*.60;
        g.rod([x,h,z],[x,h+.82,z],.025);
      }
      g.rod([x,2.275,4.48],[x,1.076,8.3],.033,PATINA);
    }
    g.stencil(1.95,2.18,.915,.83,.67,2);
    return g.finish();
  }
  return { passage, sculpture, elevation, sub, cross, unit };
})();
