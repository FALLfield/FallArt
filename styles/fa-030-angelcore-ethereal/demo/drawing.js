'use strict';
const Art = (() => {
  const f = n => +n.toFixed(2);
  const seq = (n, cb) => Array.from({length:n}, (_,i) => cb(i)).join('');
  const seed = n => () => {
    n = (Math.imul(n,1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  const p = (d,fill='none',stroke='none',w=1,extra='') =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const g = (inside,transform='',extra='') => `<g transform="${transform}" ${extra}>${inside}</g>`;
  const circle = (x,y,r,fill,stroke='none',w=1,extra='') =>
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
  const rect=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const grad = (id,colors,x2='100%',y2='80%') => `<linearGradient id="${id}" x2="${x2}" y2="${y2}">${colors.map(([a,b])=>`<stop offset="${a}" stop-color="${b}"/>`).join('')}</linearGradient>`;
  const paint = id => 'url(#'+id+')';
  const gradients = {
    brass:['#44331e','#b99854','#eddb99','#92733e','#594028'],
    metal:['#604924','#d8b460','#ffeead','#ae8237','#dfbd6c','#725329'],
    leafgold:['#554224','#94723c','#e4c77a','#96713a'],
    sky:['#acc1bb','#cbd2c0','#f1e3bf'],
    grove:['#152724','#293a31','#5a6851','#b6b19a'],
    night:['#142321','#25362d','#495242'],
    marble:['#fffae7','#eae6d2','#c5c2b0','#a39f8b','#e7e1ca'],
    whitefold:['#777b72','#b5b6a6','#fcf8e7','#dadacb','#969b8b'],
    ivory:['#fcfaee','#e6e5d6','#c8c9ba','#9b9d90'],
    feather0:['#faf8e9','#ececde','#d3d4c5','#a0a397'],
    feather1:['#f8e8b7','#d7ba88','#a38e6f','#796e59'],
    feather2:['#9ca6a1','#5d7384','#34455b','#1f2b42'],
    flesh:['#ebcf9f','#f4d9b0','#dcb58b','#b48768'],
    hair:['#95733d','#c8a464','#e3c58a','#a78950','#695431'],
    rose:['#f3d9bb','#e7bcaa','#c49188','#ad7774','#d5a99a'],
    rosefold:['#996865','#ca948c','#f1cfb8','#d4a195','#ae7873'],
    blue:['#61758c','#3e536e','#273a5b','#1f2c4c','#52667b'],
    red:['#8d4841','#a85449','#b55c4c','#92423c','#743730'],
    redfold:['#6d3531','#974239','#bc6452','#ac5245','#773831'],
    limestone:['#b8aa89','#efdfb6','#d2c4a3','#a79372'],
    vault:['#95815e','#cfb992','#e4d2ae'],
    ochre:['#b28b46','#d6b867','#b49651','#d8b762','#967439'],
    leaf:['#465341','#748064','#aeac77','#65735a']
  };
  const arch='M33 1225 V350 C33 178 174 52 360 39 C546 52 687 178 687 350 V1225Z';
  function defs(){
    let s = Object.entries(gradients).map(([key,colors])=>grad(key,colors.map((c,i)=>[f(i/(colors.length-1)),c]))).join('');
    s += `<clipPath id="opening"><path d="${arch}"/></clipPath>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".72 .55" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    <radialGradient id="nimbus"><stop stop-color="#f8e8b4"/><stop offset=".75" stop-color="#ddc388"/><stop offset="1" stop-color="#bc995a"/></radialGradient>
    <radialGradient id="patina"><stop offset=".56" stop-color="#362b19" stop-opacity="0"/><stop offset="1" stop-color="#362b19" stop-opacity=".26"/></radialGradient>
    <linearGradient id="glancing" x2="1" y2=".45"><stop stop-color="#fff6d7" stop-opacity="0"/><stop offset=".49" stop-color="#fff4cc" stop-opacity=".17"/><stop offset=".62" stop-color="#fff4cc" stop-opacity=".04"/><stop offset="1" stop-color="#fff6d7" stop-opacity="0"/></linearGradient>`;
    const r=seed(914);
    s += `<pattern id="flecks" width="173" height="151" patternUnits="userSpaceOnUse">${seq(310, i=>{
      const x=r()*173,y=r()*151,l=.2+r()*1.7;
      return p(`M${f(x)} ${f(y)}l${f(l)} ${f(r()-.5)}`,'none',i%3===0?'#fff7d2':'#554e3b',.28+r()*.55,`opacity="${f(r()*.44+.08)}"`);
    })}</pattern>`;
    s += `<pattern id="etch" width="5.8" height="5.8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">${p('M0 0V5.8','none','#554c3d',.6,'opacity=".4"')}</pattern>`;
    s += `<pattern id="goldcloth" width="26" height="32" patternUnits="userSpaceOnUse">${flower(7,9,2.2,'#d9ba75',4)}${circle(20,25,.8,'#ebd695')}</pattern>`;
    return s;
  }
  function flower(x,y,size,color,petals=6){
    const one=seq(petals,i=>p('M0 0C-2.8-2.4-2.3-5.7 0-6.4C2.4-5.2 2.6-2.1 0 0Z',color,'#766445',.36,`transform="rotate(${i*360/petals})"`));
    return g(one+circle(0,0,1.5,'#e3bc6c','#75603b',.5),`translate(${x} ${y}) scale(${size/6.4})`);
  }
  // Acanthus sprays are built from paired lanceolate leaves along one curled stem.
  function spray(x,y,sz,rot,light='#d1bc84',dark='#695b3c'){
    let s=p('M0 0 C-5-21 12-50 5-79 C2-92-8-93-10-87C-12-80-3-80-5-85','none',dark,2.4);
    s+=p('M0 0 C-5-21 12-50 5-79 C2-92-8-93-10-87','none',light,1);
    for(let i=0;i<7;i++){
      const sy=-8-i*9, sx=Math.sin(i*.44-.6)*6;
      for(const side of [-1,1]){
        const t=(1-i*.075)*(side===1?1:.85);
        s+=g(p('M0 0C-5-7-16-3-22-19C-13-13-15-23-20-28C-4-23-1-11 0 0Z',light,dark,.85)+p('M-1-1Q-8-16-18-24','none',dark,.7),`translate(${sx} ${sy+(side===1?2:0)}) scale(${side*t} ${t})`);
      }
    }
    return g(s,`translate(${x} ${y}) rotate(${rot}) scale(${sz})`);
  }
  function star(x,y,s,color){
    return g(p('M0-5 Q.4-.5 3.6 0 Q.4.4 0 5 Q-.4.4-3.6 0 Q-.4-.5 0-5Z',color),`translate(${x} ${y}) scale(${s})`);
  }
  return {f,seq,seed,p,g,circle,rect,paint,defs,arch,flower,spray,star};
})();
