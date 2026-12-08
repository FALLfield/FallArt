"use strict";

// Surfaces of revolution, bent tubing and recessed hardware, in one object space.
// Each surface carries a temperature class as well as a smooth or faceted normal.
const exchanger = (() => {
  const vertices = [];
  const triangles = [];
  const TAU = Math.PI * 2;
  const up = [0, 1, 0];
  const left = [-1, 0, 0];
  const unit = v => {
    const length = Math.hypot(...v) || 1;
    return v.map(n => n / length);
  };
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const normalAt = (u, v, angle) => u.map((n, k) => n * Math.cos(angle) + v[k] * Math.sin(angle));

  function vertex(p, n, material) {
    vertices.push({p, n, material});
    return vertices.length - 1;
  }

  // A profile entry gives axial position, radius, and the material of the
  // surface leading INTO that entry. A reversed profile makes a recessed bore.
  function turn(origin, axis, profile, material, sides = 72, options = {}) {
    const u = unit(cross(axis, Math.abs(axis[2]) < 0.8 ? [0,0,1] : [0,1,0]));
    const v = cross(u, axis);
    const dirs = Array.from({length: sides + 1}, (_, j) => normalAt(u, v, TAU * j / sides));
    for (let i = 1; i < profile.length; i++) {
      const [a, r] = profile[i-1];
      const [b, s, surface = material] = profile[i];
      const h = b-a, dr = s-r;
      const length = Math.hypot(h, dr);
      if (length === 0) continue;
      const point = (d, t, radius, j) => {
        const radiusScale = options.edge ? options.edge(TAU*j/sides) : 1;
        return origin.map((c, k) => c + t*axis[k] + radius*radiusScale*d[k]);
      };
      const normal = d => d.map((c, k) => (h*c-dr*axis[k])/length);
      let prev;
      for (let j = 0; j <= sides; j++) {
        const d = dirs[j];
        const pair = [point(d,a,r,j),point(d,b,s,j)];
        if (options.flat) {
          if (j) {
            const n = normal(normalAt(u,v,TAU*(j-0.5)/sides));
            const ids = [prev[0],prev[1],pair[1],pair[0]].map(p => vertex(p,n,surface));
            triangles.push([ids[0],ids[1],ids[2]],[ids[0],ids[2],ids[3]]);
          }
          prev = pair;
        } else {
          const n = normal(d);
          const ids = pair.map(p => vertex(p,n,surface));
          if (j) triangles.push([prev[0],prev[1],ids[1]],[prev[0],ids[1],ids[0]]);
          prev = ids;
        }
      }
    }
  }

  function tube(path, radius, material) {
    const sides = 32;
    let previous;
    path.forEach((p, i) => {
      const a = path[Math.max(0,i-1)], b = path[Math.min(path.length-1,i+1)];
      const axis = unit(b.map((n,k) => n-a[k]));
      const u = unit(cross(axis,[0,0,1])), v = cross(u,axis);
      const ring = [];
      for (let j = 0; j <= sides; j++) {
        const n = normalAt(u,v,TAU*j/sides);
        ring.push(vertex(p.map((c,k) => c+radius*n[k]),n,material));
        if (previous && j) {
          triangles.push([previous[j-1],previous[j],ring[j]],[previous[j-1],ring[j],ring[j-1]]);
        }
      }
      previous = ring;
    });
  }

  function arc(path, x, y, z, r, a, b) {
    for (let j=0; j<=16; j++) {
      const angle = a+(b-a)*j/16;
      path.push([x+r*Math.cos(angle),y+r*Math.sin(angle),z]);
    }
  }

  function ring(y, profile, material, sides, options) {
    turn([0,y,0], up, profile, material, sides, options);
  }

  function union(origin, axis, r) {
    turn(origin,axis,[[-.17,r*.70],[-.17,r*.88],[-.15,r*.97],[-.10,r*.97],[-.10,r*.77],
      [.10,r*.77],[.10,r*.96],[.14,r*.96],[.156,r*.87],[.156,r*.68]],"band",48);
    turn(origin,axis,[[-.105,r*.78],[-.075,r*1.12],[.068,r*1.12],[.103,r*.86]],"nut",6,{flat:true});
  }

  function screw(x,y,z,r) {
    turn([x,y,z],up,[[0,0],[0,r*1.24],[.013,r*1.28],[.026,r*1.18],[.026,r*.80]],"washer",32);
    turn([x,y,z],up,[[.025,r*.86],[.038,r],[.070,r],[.084,r*.86],[.084,r*.48],
      [.073,r*.42,"socket"],[.044,r*.42,"socket"],[.044,0,"socket"]],"screw",6,{flat:true});
  }

  // Hollow return stem and two compression fittings beside the fin pack.
  const bypass = [[-.43,1.34,.20]];
  arc(bypass,-1.32,1.04,.20,.30,Math.PI/2,Math.PI);
  arc(bypass,-1.32,-1.06,.20,.30,Math.PI,1.5*Math.PI);
  bypass.push([-.43,-1.36,.20]);
  tube(bypass,.109,"return");
  for (const y of [-.94,.89]) union([-1.62,y,.20],up,.199);
  for (const y of [-1.36,1.34]) union([-1.04,y,.20],left,.184);
  for (const y of [-.77,.70]) {
    turn([-1.62,y,.20],up,[[-.014,.109],[-.012,.129],[.012,.129],[.014,.109]],"band",48);
  }

  // Ceramic core, nine dished fins, rolled outer lips and small indexing notches.
  ring(0,[[-1.49,0],[-1.49,.45],[-1.36,.56],[-1.18,.535],[1.17,.535],[1.36,.56],[1.49,.45],[1.49,0]],"core");
  const notch = a => 1-.070*Math.pow(Math.max(0,Math.cos(3*a+.64)),80);
  for (let i=0; i<9; i++) {
    const y = -1.09+i*.266;
    const r = .91+.079*Math.sin(Math.PI*(i+.5)/9);
    ring(y,[
      [-.102,.531],[-.083,.62,"under"],[-.041,r-.062,"under"],
      [-.023,r-.014,"shadowLip"],[-.004,r,"rim"],[.021,r-.003,"rim"],
      [.042,r-.027,"lip"],[.061,r-.14,"fin"],[.105,.571,"fin"],[.109,.531,"fin"]
    ],"fin",108,{edge:notch});
  }

  // Two headers, a machined registration groove and eight socket screws on each.
  for (const y of [-1.46,1.32]) {
    ring(y,[[-.10,.48],[-.10,.85,"under"],[-.079,.942,"band"],[-.041,.978,"band"],
      [-.011,.978,"shadowLip"],[-.003,.967,"shadowLip"],[.014,.973,"lip"],[.094,.973,"header"],
      [.128,.936,"lip"],[.136,.903,"header"],[.128,.893,"washer"],[.136,.883,"header"],
      [.136,.54,"header"],[.146,.521,"band"],[.148,.38,"header"],[.148,0,"header"]],"header");
    for (let j=0; j<8; j++) {
      const a=TAU*(j+.23)/8;
      screw(.755*Math.cos(a),y+.137,.755*Math.sin(a),.078);
    }
  }

  ring(0,[[1.46,0],[1.46,.39],[1.50,.432],[1.56,.432],[1.58,.356],
    [1.61,.28],[1.75,.252],[1.78,.30],[1.84,.30],[1.87,.241],[1.90,.225],[1.91,0]],"glaze");
  const feed = [[0,1.85,0]];
  arc(feed,-.30,1.99,0,.30,0,Math.PI/2);
  feed.push([-.97,2.29,0]);
  tube(feed,.150,"feed");
  union([-.77,2.29,0],left,.232);
  turn([-.97,2.29,0],left,[[0,.149],[.055,.183],[.085,.183],[.090,.107],
    [.07,.100,"socket"],[-.01,.100,"socket"],[-.01,0,"socket"]],"band",52);

  // Short drain spigot and a ridged ceramic cap under the lower header.
  ring(0,[[-2.29,0],[-2.29,.20],[-2.25,.237],[-2.12,.237],[-2.10,.21],
    [-1.80,.21],[-1.77,.366],[-1.68,.408],[-1.62,.405],[-1.55,.36]],"glaze");
  union([0,-1.91,0],up,.309);
  for (let j=0; j<4; j++) {
    ring(-2.23+j*.027,[[0,.236],[.006,.245],[.015,.245],[.019,.236]],"band",48);
  }
  return {vertices,triangles};
})();
