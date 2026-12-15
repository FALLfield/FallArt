'use strict';

const Binding = (() => {
  const PI=Math.PI, rad=PI/180;
  const groups=7, layers=14, count=groups*layers, steps=26;
  const half=610/840, thickness=.5;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=x=>Math.min(1,Math.max(0,x));
  function smooth(a,b,t) { const s=clamp((t-a)/(b-a)); return s*s*(3-2*s); }
  function gray(x,s=1) {
    return 'rgb('+Math.round(x+1.3*s)+','+Math.round(x)+','+Math.round(x+13*s)+')';
  }
  function path(list,close=false) {
    const p=new Path2D();
    for(const point of list) p.lineTo(point.x,point.y);
    if(close) p.closePath();
    return p;
  }
  function stroke(c,p,color,width) {
    c.strokeStyle=color; c.lineWidth=width; c.stroke(p);
  }
  function fill(c,p,color) {
    c.fillStyle=color; c.fill(p);
  }
  function between(a,b,t) {
    return {x:mix(a.x,b.x,t), y:mix(a.y,b.y,t)};
  }
  function ramp(c,a,b,stops) {
    const g=c.createLinearGradient(a.x,a.y,b.x,b.y);
    for(const [pos,color] of stops) g.addColorStop(pos,color);
    return g;
  }
  function across(c,a,b,top,foot,stops) {
    const x=foot.x-top.x, y=foot.y-top.y;
    const t=((b.x-a.x)*x+(b.y-a.y)*y)/Math.max(.001,x*x+y*y);
    return ramp(c,a,{x:b.x-x*t,y:b.y-y*t},stops);
  }

  // U is the direction across a bag. T points to its top, N to its printed side.
  // Rise tips the bundle around U. Bending the spine then rotates U in the U,N plane.
  function camera(t) {
    const pull=smooth(4.65,5.68,t), rise=smooth(5.86,6.88,t);
    const turn=smooth(5.78,6.98,t), open=smooth(6.11,7.18,t);
    const yaw=rad*(37.5*pull+52.5*turn), el=rad*(90-43.5*pull);
    const lift=rise*PI/2, A=58.4*rad*open;
    const s=840/(1+.803*pull)-32.5*open, zoom=pull/9.7;
    const cy=960-16*pull+28*rise-18*Math.sin(PI*rise);
    const cx=540-7*pull+7*rise-18*Math.sin(PI*turn)**4;
    const cos=Math.cos, sin=Math.sin;
    function axis(x,d,z) {
      return {x,d,z, y:-d*sin(el)-z*cos(el), q:d*cos(el)-z*sin(el)};
    }
    const U=axis(cos(yaw),sin(yaw),0);
    const N=axis(sin(yaw)*sin(lift),-cos(yaw)*sin(lift),cos(lift));
    const T=axis(-sin(yaw)*cos(lift),cos(yaw)*cos(lift),sin(lift));
    const offset=.5-.08*open;
    function project(u,n,h) {
      u-=offset;
      const k=s/(1+zoom*(U.q*u+N.q*n+T.q*h));
      return {x:cx+k*(U.x*u+N.x*n+T.x*h), y:cy+k*(U.y*u+N.y*n+T.y*h)};
    }
    function cast(u,n,h,ground,spread) {
      u-=offset;
      const above=N.z*n+T.z*h-ground;
      const x=U.x*u+N.x*n+T.x*h+above*mix(.21,-.28,turn)*spread;
      const d=U.d*u+N.d*n+T.d*h+above*mix(-.22,-.06,turn)*spread;
      const k=s/(1+zoom*(cos(el)*d-sin(el)*ground));
      return {x:cx+k*x,y:cy-k*(d*sin(el)+ground*cos(el))};
    }
    // Partition at the leaf seen edge-on, including the finite eye distance.
    const uEye=-U.q+zoom*offset, nEye=-N.q;
    const edgeAngle=Math.atan2(-nEye,Math.max(.001,uEye-(A?zoom*.25/A:0)));
    function root(k) {
      const a=A*k, sn=sin(a), cs=cos(a);
      const r=A?thickness*.5/A:0;
      return {
        u:r*(cs-1),
        n:A?r*sn:k*thickness*.5
      };
    }
    return {pull,rise,turn,open,A,s,project,cast,root,edgeAngle,T,N,U};
  }

  // Positions at the binding are regular. At the loose end each folded packet
  // separates into nested pairs, with much more air between neighbouring bags.
  function packets() {
    const rnd=Press.dice(845);
    const bounds=[[-1,-.754],[-.682,-.491],[-.393,-.192],[-.111,.092],
                  [.181,.389],[.47,.683],[.759,1]];
    const leaves=[];
    for(let g=0;g<groups;g++) {
      const spacing=[0];
      for(let j=1;j<layers;j++)
        spacing.push(spacing[j-1]+(j%2?.34:1.18)*(.46+rnd()*1.07));
      for(let j=0;j<layers;j++) {
        const i=g*layers+j;
        const k=i===0?-1:i===count-1?1:(g+(j+.5)/layers)*2/groups-1;
        const end=mix(...bounds[g],spacing[j]/spacing[layers-1]);
        const cover=i===0||i===count-1;
        leaves.push({g,j,i,k,end,cover,
          length:cover?1:.987+.012*rnd(),
          lift:cover?0:rnd()-.47, phase:rnd()*2*PI, bow:rnd()-.5,
          tone:(rnd()-.5)*14+4*Math.cos(g*2.41),
          glint:rnd()*15, tip:rnd()-.5
        });
      }
    }
    return leaves;
  }
  const sheets=packets();
  const fold=f=>Math.pow(Math.max(0,Math.sin(PI*f)),.57);
  function leaf(cam,spec) {
    const {j,g,k,end,cover,length,lift,phase,bow,tip}=spec;
    const {project,pull,open,A}=cam;
    let {u,n}=cam.root(k);
    const top=[],bottom=[],curve=[];
    const size=mix(1,length,pull);
    for(let b=0;b<=steps;b++) {
      const s=b/steps;
      if(b) {
        const v=(b-.5)/steps;
        const free=smooth(.01,.54,v);
        const angle=mix(k-.114*Math.sin(PI*k),end+.035*Math.sin(PI*end),free);
        const spring=(.017*Math.cos(2*g)+.009*bow)*Math.sin(v*PI*2);
        const lag=(1-open)*(.113*(1-k*k)*Math.sin(2.4*k-3.8*open)+
          .021*free*Math.cos(g*1.9+open*2));
        const theta=A*(angle+lag+spring*(cover ? .28 : 1)+.026*k*Math.cos(PI*v));
        u+=size*Math.cos(theta)/steps; n+=size*Math.sin(theta)/steps;
      }
      // The signature is restrained at the spine and slackens toward the mouth.
      const curl=open*(Math.sin(phase+3.8*s)*.0042+bow*.003)*Math.sin(PI*s);
      const swell=.004*pull*k*Math.sin(PI*s);
      const nn=n+curl+swell;
      const lip=(.003*pull+.024*open)*lift*(.27+.73*s);
      const ripple=(.0007*pull+.0027*open)*Math.sin(12*s+phase)*s+.011*open*tip*s**6;
      const crown=.0033*pull*fold((j+.5)/layers)*(1-s)**8;
      const hi=half+lip+ripple+crown;
      const lo=-half+.0017*pull*Math.sin(6*s+phase)+.005*open*(.5+lift)*s;
      curve.push({u,n:nn,hi,lo});
      top.push(project(u,nn,hi));
      bottom.push(project(u,nn,lo));
    }
    const outline=path(top.concat(bottom.slice().reverse()),true);
    return {top,bottom,curve,outline,spec};
  }

  function hull(points) {
    points.sort((a,b)=>a.x-b.x||a.y-b.y);
    function side(arr) {
      const out=[];
      for(const p of arr) {
        while(out.length>1) {
          const a=out[out.length-2], b=out[out.length-1];
          if((b.x-a.x)*(p.y-a.y)>(b.y-a.y)*(p.x-a.x)) break;
          out.pop();
        }
        out.push(p);
      }
      out.pop();
      return out;
    }
    return side(points).concat(side(points.reverse()));
  }

  // Blur only a small shadow buffer. The table itself has no horizon or tint.
  const matte=document.createElement('canvas');
  matte.width=540; matte.height=960;
  const shade=matte.getContext('2d');
  function shadows(c,cam,book) {
    const {pull,cast,rise,open,T,N}=cam;
    let ground=Infinity;
    for(const page of book) for(const p of page.curve)
      ground=Math.min(ground,p.n*N.z+p.lo*T.z);
    const first=book[0],last=book[count-1];
    const shadow=[],base=[];
    const foot=(p,h)=>cast(p.u,p.n,h,ground,0);
    for(const page of book) {
      for (let b=0;b<=steps;b+=13) {
        const p=page.curve[b];
        shadow.push(cast(p.u,p.n,p.hi,ground,1),cast(p.u,p.n,p.lo,ground,1));
      }
    }
    for(const p of first.curve) base.push(foot(p,p.lo));
    for(const page of book) {
      const p=page.curve[steps]; base.push(foot(p,p.lo));
    }
    for(let j=steps;j>=0;j--) {
      const p=last.curve[j];base.push(foot(p,p.lo));
    }
    for(let i=count;i--;) {
      const p=book[i].curve[0];base.push(foot(p,p.lo));
    }
    const back=[];
    for(const p of first.curve) back.push(foot(p,p.hi));
    for(const p of first.curve.slice().reverse()) back.push(foot(p,p.lo));
    shade.clearRect(0,0,540,960);
    shade.save(); shade.scale(.5,.5);
    shade.translate(-1400,0); shade.shadowOffsetX=700;
    shade.fillStyle='#171426';
    function fog(shape,blur,alpha) {
      shade.shadowBlur=blur*.5;
      shade.shadowColor='rgba(42,38,60,'+alpha+')';
      shade.fill(shape);
    }
    const castPath=path(hull(shadow),true),contact=path(base,true);
    fog(castPath,8+84*pull,.155*pull);
    fog(castPath,3+34*pull,.082*pull);
    fog(path(back,true),4+pull*18,(.06+.25*pull)*(1-rise));
    fog(contact,21,.28*pull);
    fog(contact,5,.35*pull);
    if(open>.25) {
      shade.lineWidth=3; shade.shadowBlur=2.3;
      shade.shadowColor='rgba(21,18,36,'+(.46*smooth(.25,.9,open))+')';
      shade.stroke(contact);
    }
    shade.restore(); c.drawImage(matte,0,0,1080,1920);
  }

  // A triangulated strip carries the original print continuously over the
  // turning front. Neighbouring triangles overlap inside a single silhouette.
  function triangle(c,texture,a,b,d,x,y,w,h) {
    const ux=(b.x-a.x)/w,uy=(b.y-a.y)/w,vx=(d.x-a.x)/h,vy=(d.y-a.y)/h;
    const X=a.x-ux*x-vx*y, Y=a.y-uy*x-vy*y;
    const clip=new Path2D();
    const pad=1.08;
    clip.moveTo(a.x-(b.x-a.x+d.x-a.x)*.032,a.y-(b.y-a.y+d.y-a.y)*.032);
    clip.lineTo(a.x+(b.x-a.x)*pad-(d.x-a.x)*.035,a.y+(b.y-a.y)*pad-(d.y-a.y)*.035);
    clip.lineTo(a.x+(d.x-a.x)*pad-(b.x-a.x)*.035,a.y+(d.y-a.y)*pad-(b.y-a.y)*.035);
    c.save(); c.clip(clip);
    c.transform(ux,uy,vx,vy,X,Y);
    const sx=Math.min(x,x+w),sy=Math.min(y,y+h);
    const sw=Math.abs(w)+12,sh=Math.abs(h)+12;
    c.drawImage(texture,sx-6,sy-6,sw,sh,sx-6,sy-6,sw,sh);
    c.restore();
  }
  function skin(c,cam,page) {
    const front=page.spec.i>0;
    const texture=Press.cover(front), {top,bottom,outline,curve}=page;
    const {project,pull,rise,open}=cam;
    fill(c,outline,front?'#faf9f7':'#eeedea');
    c.save(); c.clip(outline);
    c.imageSmoothingQuality='medium';
    // Extra vertical samples keep the sloping lettering in perspective.
    const rows=front?15:6, w=840/steps,h=1220/rows;
    let prev;
    for(let row=0;row<=rows;row++) {
      const current=curve.map(p=>project(p.u,p.n,mix(p.hi,p.lo,row/rows)));
      if(row) for(let j=1;j<=steps;j++) {
        triangle(c,texture,prev[j-1],prev[j],current[j-1],w*(j-1),h*(row-1),w,h);
        triangle(c,texture,current[j],current[j-1],prev[j],w*j,h*row,-w,-h);
      }
      prev=current;
    }
    const a=between(top[0],bottom[0],.5), b=between(top[steps],bottom[steps],.5);
    const tone=(amt)=>'rgba(58,51,81,'+amt+')';
    if(front) {
      fill(c,outline,across(c,a,b,top[0],bottom[0],[
        [0,tone(.13*pull+.08*open)],[.048,tone(.054*pull+.038*open)],
        [.25,tone(.04*pull+.035*rise)],[.7,tone(.035*pull+.02*rise)],
        [1,tone(.05*pull+.02*rise)]
      ]));
    } else {
      fill(c,outline,across(c,a,b,top[0],bottom[0],[
        [0,tone(.44)],[.12,tone(.34)],[.58,tone(.27)],[1,tone(.245)]
      ]));
    }
    fill(c,outline,ramp(c,top[12],bottom[12],[
      [0,tone(0)],[.8,tone(.011*rise)],[1,tone((front?.065:.094)*rise)]
    ]));
    c.restore();
    stroke(c,path(top),'rgba(255,255,252,.93)',1.65);
    stroke(c,path(bottom),'rgba(70,64,84,'+(.42*pull)+')',1.35);
    stroke(c,path([top[steps],bottom[steps]]),'rgba(98,90,107,'+(.21*pull)+')',1.05);
  }

  // The cut faces are packed at first. Once lifted, the spaces between
  // signatures are open and the underlying leaves provide the occlusion.
  function cut(c,cam,book,upper) {
    const key=upper?'top':'bottom';
    const packed=smooth(.002,.12,cam.pull)*(1-smooth(.015,.18,cam.open));
    if(packed<=0) return;
    c.save(); c.globalAlpha=packed;
    const first=book[0][key],last=book[count-1][key];
    const outline=path(first.concat(last.slice().reverse()),true);
    fill(c,outline,ramp(c,first[13],last[13],[
      [0,gray(166,.51)],[.19,gray(182,.52)],
      [.68,gray(193,.56)],[1,gray(203,.58)]
    ]));
    for(const p of book) {
      const {j,i,tone}=p.spec;
      const t=i/count;
      const edge=path(p[key]);
      const damp=175+24*t+tone*.47;
      if(j===0 && i>0) {
        stroke(c,edge,gray(damp-48,.8),2.5);
      } else {
        stroke(c,edge,gray(damp+(j%2?12:-9),.54),.84);
      }
      if(j===2) stroke(c,edge,gray(damp+34,.41),1.6);
    }
    c.restore();
  }

  // Recessed returns of the folded paper, visible through the narrowest openings.
  function returns(c,cam,book) {
    if(cam.open<=.18) return;
    c.save(); c.globalAlpha=smooth(.18,.48,cam.open);
    for(let g=0;g<groups;g++) {
      const pages=book.slice(g*layers,(g+1)*layers);
      const inset=(page,b)=>{
        const p=page.curve[b];
        return cam.project(p.u,p.n,mix(p.hi,p.lo,.088+.09*b/steps));
      };
      const near=pages[0].curve.map((_,b)=>inset(pages[0],b));
      const far=pages[layers-1].curve.map((_,b)=>inset(pages[layers-1],b));
      const end=pages.map(p=>inset(p,steps));
      fill(c,path(near.concat(end,far.reverse()),true),ramp(c,near[0],near[steps],[
        [0,gray(94,.8)],[.61,gray(117,1.1)],[1,gray(157,1.1)]
      ]));
    }
    c.restore();
  }
  function face(c,p,positive,upper) {
    const {spec,top,bottom,outline}=p;
    const {glint,j,tone,i}=spec;
    const edge=upper?top:bottom, low=upper?bottom:top;
    const a=edge[0], b=edge[steps], mid=edge[13];
    const den=Math.max(.001,Math.hypot(b.x-a.x,b.y-a.y));
    const px=(b.y-a.y)/den, py=(a.x-b.x)/den;
    const depth=(low[13].x-mid.x)*px+(low[13].y-mid.y)*py;
    const seam=positive ? j===layers-1 : j===0;
    const pale=(positive?3:-2)+tone;
    const dist=(depth<0?-1:1)*(6+Math.abs(depth)*(seam ? .122 : .083));
    const end={x:mid.x+px*dist,y:mid.y+py*dist};
    const wash=ramp(c,mid,end,[
      [0,gray(229+pale,.68)],
      [.13,gray(218+pale,.89)],
      [.41,gray(195+pale,1.03)],
      [.78,gray(157+pale,1.03)],
      [1,gray(positive?128:125,1.1)]
    ]);
    // Far below the rim the leaf is in uniform shade. Restrict both gradient
    // passes to the part that can receive light.
    const fraction=(Math.abs(dist)+32)*1.3/Math.max(1,Math.abs(depth));
    let strip=outline;
    if(fraction<1) {
      fill(c,outline,gray(positive?128:125,1.1));
      strip=path(edge.concat(edge.map((v,j)=>between(v,low[j],fraction)).reverse()),true);
    }
    fill(c,strip,wash);
    fill(c,strip,ramp(c,a,b,[
      [0,'rgba(52,45,71,.24)'],[.13,'rgba(52,45,71,.105)'],
      [.54,'rgba(45,40,63,0)'],[.91,'rgba(250,249,249,.045)'],[1,'rgba(255,255,254,.16)']
    ]));
    const rim=path(edge);
    stroke(c,path([edge[steps],low[steps]]),gray(172+pale,.93),1.16);
    stroke(c,rim,gray((seam?133:169)+tone,.96),seam?3.8:2.15);
    stroke(c,rim,gray(231+glint,.44),seam?2:(i%2?1.29:.95));
    if(seam) {
      const inner=edge.map((e,l)=>between(e,low[l],.008));
      stroke(c,path(inner),'rgba(85,77,104,.33)',1.4);
    }
  }

  // Seven rounded folds. The curved coordinates of the binding also carry
  // the grooves, holes and thread, so none of these marks stay screen-aligned.
  function binding(c,cam) {
    const {pull,root,project,rise}=cam;
    const fade=smooth(.008,.32,pull);
    if(!fade) return;
    c.save(); c.globalAlpha=fade;
    const rnd=Press.dice(112);
    function on(g,f,v,roundness=1) {
      const k=(g+f)*2/groups-1;
      const rib=fold(f);
      const bulge=(.016+.0016*Math.sin(g*5.21))*(.95+.05*Math.cos(v*16*PI));
      const R=bulge*rib*roundness*pull;
      const {u,n}=root(k);
      const dent=Math.sin(PI*v)*(.0018*Math.cos(PI*k)+.0014*Math.sin(v*9));
      const height=(half+.003*pull*rib)*(1-2*v);
      return project(u-R*Math.cos(cam.A*k)+dent,n-R*.31*Math.sin(cam.A*k),height);
    }
    const seg=28;
    function row(g,v,r=1) { return Array.from({length:seg+1},(_,i)=>on(g,i/seg,v,r)); }
    function ridge(g,f) { return path(Array.from({length:25},(_,i)=>on(g,f,i/24))); }
    for(let g=0;g<groups;g++) {
      const top=row(g,0),bottom=row(g,1);
      const profile=path(top.concat(bottom.slice().reverse()),true);
      const a=on(g,0,.5),b=on(g,1,.5);
      const shade=187+8*Math.cos(g*4.2)-rise*(13+13*Math.sin(g*.65));
      const front=path(top.concat(row(g,0,0).reverse()),true);
      const foot=path(bottom.concat(row(g,1,0).reverse()),true);
      fill(c,front,gray(207,.74)); fill(c,foot,gray(161,.63));
      fill(c,profile,across(c,a,b,top[14],bottom[14],[
        [0,gray(shade-50,.87)],[.041,gray(shade-23,.88)],
        [.12,gray(shade+14,.66)],[.26,gray(shade+25,.52)],
        [.46,gray(shade+12,.55)],[.69,gray(shade+3,.66)],
        [.91,gray(shade-16,.83)],[1,gray(shade-54,.91)]
      ]));
      // Wider tonal falloff along the spine, independent of each local roll.
      const from=top[14],to=bottom[14];
      fill(c,profile,ramp(c,from,to,[
        [0,'rgba(68,61,82,.18)'],[.21,'rgba(255,254,246,.09)'],
        [.72,'rgba(255,254,250,.015)'],[1,'rgba(55,49,74,.13)']
      ]));
      for(let l=1;l<10;l++) {
        const f=(l+rnd()*.26)*.1;
        stroke(c,ridge(g,f),'rgba(68,59,84,'+(.06+rnd()*.085)+')',.83);
        stroke(c,ridge(g,f+.032),'rgba(255,255,251,.22)',.9);
      }
      stroke(c,ridge(g,.017),'rgba(55,48,68,.57)',1.45);
      stroke(c,ridge(g,.093),'rgba(255,254,243,.66)',1.38);
      stroke(c,ridge(g,.993),'rgba(62,52,75,.3)',1.05);
      stroke(c,path(top),gray(218,.61),1.25);
      stroke(c,path(bottom),'rgba(54,50,66,.42)',1.12);
      // Compressed grooves below a waxed stitching thread.
      for(let h=1;h<=7;h++) {
        const v=h/8;
        const at=(f,shift=0)=>on(g,f,v+shift+.0019*Math.sin(f*PI*2+h+g),.82);
        const run=shift=>path(Array.from({length:19},(_,i)=>at(i/18,shift)));
        stroke(c,run(-.0036),'rgba(61,55,73,.44)',2.55);
        stroke(c,run(.0045),'rgba(255,252,241,.45)',2.2);
        for(const f of [.17,.74]) {
          const p=at(f);
          c.beginPath(); c.ellipse(p.x,p.y,1.5,1.86,.5,0,PI*2);
          c.fillStyle='rgba(60,52,71,.81)'; c.fill();
        }
        const left=at(.17), control=at(.455,(h%2?1:-1)*.009),right=at(.74);
        c.beginPath(); c.moveTo(left.x,left.y);
        c.quadraticCurveTo(control.x,control.y,right.x,right.y);
        c.strokeStyle='rgba(91,84,105,.68)'; c.lineWidth=2.5; c.stroke();
        c.strokeStyle='rgba(244,242,237,.88)'; c.lineWidth=1.36; c.stroke();
      }
    }
    c.restore();
  }

  let grain;
  function tooth(c,pull) {
    if(!grain) {
      const tile=document.createElement('canvas'), size=320, rnd=Press.dice(551);
      tile.width=tile.height=size;
      const p=tile.getContext('2d'), img=p.createImageData(size,size);
      for(let i=0;i<img.data.length;i+=4) {
        img.data[i]=img.data[i+1]=img.data[i+2]=128+(rnd()+rnd()-1)*41;
        img.data[i+3]=255;
      }
      p.putImageData(img,0,0); grain=c.createPattern(tile,'repeat');
    }
    c.globalCompositeOperation='overlay';
    c.globalAlpha=.215*pull; c.fillStyle=grain;
    c.fillRect(0,0,1080,1920);
  }
  function draw(c,t) {
    const cam=camera(t);
    const book=sheets.map(spec=>leaf(cam,spec));
    const upper=cam.T.q<0;
    c.save(); c.lineCap='round'; c.lineJoin='round';
    shadows(c,cam,book);
    cut(c,cam,book,upper);
    if(cam.open>0) {
      returns(c,cam,book);
      const division=book.findIndex(p=>cam.A*p.spec.k>=cam.edgeAngle);
      const split=division<0?count:division;
      // Draw from the tangent leaf to both exterior covers.
      for(let i=split-1;i>=0;i--) {
        if(!i) skin(c,cam,book[i]);
        else face(c,book[i],false,upper);
      }
      for(let i=split;i<count-1;i++) face(c,book[i],true,upper);
    }
    skin(c,cam,book[count-1]);
    binding(c,cam);
    tooth(c,cam.pull);
    c.restore();
  }
  return {draw};
})();
