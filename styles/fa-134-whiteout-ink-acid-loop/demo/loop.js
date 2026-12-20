'use strict'
function valley(t,gate,moth,flower,pulse){
  g.fillStyle=ink;g.fillRect(-540,-930,W,H)
  const r=490+gate*70+moth*14+flower*160+38*pulse, y=-211-54*gate+175*flower
  local(0,y,0,1,1,()=>{
    // Broken flares behind the eclipse, alternating broad strokes and fine ruling.
    for(let i=0;i<152;i++){
      const a=i*tau/152+t*tau/12+sin(i)*.008
      const l=r+rand(35,570)*(i%3?.68:1)
      const curve=sin(2*a+t*PI)*flower*.38+.12
      const w=rand(.005,.03)
      line([r*.73*cos(a-w),r*.73*sin(a-w),l*.85*cos(a+curve*.51),l*.85*sin(a+curve*.51),
        l*cos(a+curve),l*sin(a+curve),r*.94*cos(a+w),r*.94*sin(a+w)],null,0,
        i%9===0?coral:i%4===0?lime:i%3?pine:violet)
    }
    oval(0,0,r+22,r+22,ink,lime,7)
    oval(0,0,r,r,acid,ink,9)
    for(let i=0;i<54;i++){
      const a=i*tau/54+t*PI/3
      local(0,0,a,1,1,()=>{
        const w=rand(4,17)
        line([-w,-r,w,-r,0,-r*rand(.31,.96)],null,0,i%3?lime:ink)
      })
    }
    // The outline is burnished with dense short hatches on its dark side.
    for(let i=0;i<1450;i++){
      const a=rand(tau), l=r-8-rand()**2*110
      const x=l*cos(a),v=l*sin(a)
      line([x,v,x+rand(-5,5)-sin(a)*9,v+cos(a)*9],i%7?ink:chalk,rand(1,4))
    }
    const e=80+119*moth+65*flower+28*pulse
    oval(0,0,e,e,ink,ink,9)
    oval(0,0,e-13,e-13,null,violet,3)
    for(let j=0;j<25;j++){
      const a=j*tau/25+t*PI/3
      star((e-32)*cos(a),(e-32)*sin(a),rand(4,12),j%5?acid:chalk)
    }
  })
  // Scalloped lines rolling in from the cut edges of the paper.
  for(const side of [-1,1])local(0,0,0,side,1,()=>{
    for(let i=0;i<22;i++){
      const h=-980+i*19+side*58+28*sin(i*.1+t*PI)
      shape('M560 '+(h+130)+' Q480 '+(h-49)+' 370 '+h+' T150 '+(h-115)+' T-60 '+(h-70),
        null,i%6===1?coral:i%3===0?pine:soot,i%4===0?10:5)
    }
    for(let i=0;i<60;i++){
      const x=rand(540),y=rand(-940,160)
      star(x,y,i%8?rand(2,9):rand(10,31),i%4?chalk:acid)
    }
    // Jagged ink cliffs, with seams that taper down the rock.
    for(let j=0;j<3;j++){
      const edge=38+57*j
      for(let x=edge;x<620;x+=rand(30,96)){
        const y=430-x*(1.38-.28*j)+rand(-135,80)+j*110+35*sin(x+t*PI)
        const w=rand(37,132)
        line([x-w*1.4,740,x-w*.52,y+183,x-w*.2,y+118,x,y,x+w*.5,y+75,x+w*.82,y+285,x+w,740],
          ink,10,j?ink:violet)
        for(let i=0;i<12;i++){
          const u=x-i*w*.047,v=y+i*15
          line([u,v,u-8,v+rand(23,88),u-w*.46,v+rand(120,440)],
            i%4===0?(j===1?coral:acid):j?violet:ink,rand(1,5))
        }
      }
    }
  })
  g.fillStyle=ink;g.fillRect(-540,548,W,444)
  for(let i=0;i<205;i++){
    const v=rand(0,445),u=rand(-558,532)
    const l=rand(15,182)
    const c=abs(u)<150+v*.4?i%3?lime:lilac:i%5?violet:coral
    if(i%7===1)knife(u,548+v,u+l,543+v,rand(7,19),i%3===1?chalk:acid,ink)
    line([u,548+v,u+l*.5,546+v+8*sin(t*PI+v),u+l,546+v],c,rand(1,8))
  }
}

function portal(t,pulse){
  const arch='M-226 368 L-225 -167 Q-222 -303 0 -487 Q216 -304 226 -171 L226 368 Z'
  shape(arch,ink,ink,72)
  for(let i=0;i<8;i++){
    local(0,365,0,1-i*.064,1-i*.038,()=>{
      g.translate(0,-365)
      shape(arch,null,i%3===0?chalk:i%2?acid:violet,i%2?14:5)
    })
  }
  const split=54+21*pulse
  for(const s of [-1,1])local(0,0,0,s,1,()=>{
    // Flying buttresses, narrow windows, and worn courses of masonry.
    for(let i=2;i>=0;i--){
      const x=236+69*i, y=-323+201*i+22*sin(t*PI+i*2)
      line([x-41,398,x-41,y,x-28,y-24,x,y-213,x+22,y-26,x+42,y,x+42,398],ink,14,ink)
      line([x-34,370,x-34,y,x-19,y-29,x,y-200,x+17,y-28,x+34,y,x+34,363],acid,7)
      for(let j=0;j<6;j++){
        const u=x-25+j*9
        line([u,y+9,u-1,350],j%2?violet:pine,4)
      }
      for(let j=y+10;j<360;j+=110){
        line([x-22,j+85,x-21,j+25,x,j,x+23,j+24,x+22,j+85],ink,8,i%2?coral:acid)
        line([x,j+11,x,j+85],ink,5)
        knife(x-42,j+93,x+45,j+93,8,chalk,ink)
      }
      star(x,y-216,18,chalk)
    }
    line([split,360,split-10,216,split+16,141,split-9,22,split+10,-70,split-10,-186,0,-291,0,360],null,0,acid)
    knife(123,-68,123,357,13,chalk,ink)
    for(let i=0;i<20;i++){
      const y=340-i*21
      line([134,y,169,y-4],ink,5)
    }
    for(let i=0;i<11;i++) {
      const q=i/11,x=217*(1-q*q),y=-174-304*q
      line([x,y,x*.7,y+58],ink,8)
    }
  })
  for(let i=0;i<20;i++){
    const f=(i+(t*2)%1)/20
    const w=84+520*f*f, y=353+685*f*f
    const dx=65*sin(7*f+PI*t)*f
    line([-w+dx,y,w+dx,y,w*1.08+dx,y+62,-w*1.08+dx,y+62],ink,6,ink)
    knife(-w+dx,y,w+dx,y+2,5+13*f,i%6===4?coral:acid,ink)
    line([-w+dx,y+11,w*.72+dx,y+16],violet,4)
  }
}

function wing(t){
  const tail='M12 29 Q222 -99 380 19 C500 167 300 296 271 377 C204 544 425 636 231 782 Q276 710 212 628 C101 492 199 366 122 303 Q37 238 12 29Z'
  shape(tail,lime,ink,35)
  shape(tail,null,chalk,6)
  shape('M51 59 Q311 -51 363 83 Q231 283 220 403 C200 555 318 603 280 692 C268 588 162 590 185 395 Q204 275 155 268Z',ink)
  for(let i=0;i<7;i++){
    const x=116+30*i
    shape('M49 30 Q'+x+' 37 '+x+' '+(215-i*9)+' Q'+(x-38)+' 207 49 30',i%2?coral:acid,ink,6)
  }
  shape('M199 314 Q253 248 290 218 C187 443 273 495 262 562 Q182 462 199 314',coral,ink,8)
  for(let j=0;j<13;j++){
    const u=j/13
    oval(288+88*cos(u*2.1),103+153*sin(u*2),6,11,ink)
  }
  const top='M7 -74 C96 -310 309 -300 504 -536 C523 -400 479 -245 492 -159 Q464 -134 482 -106 Q432 -82 462 -46 Q410 -33 433 -2 Q380 -2 385 41 Q337 21 325 64 Q204 21 165 69 L11 115Z'
  shape(top,null,ink,58)
  shape(top,null,lime,46)
  shape(top,acid,ink,32)
  shape(top,null,chalk,6)
  g.save()
  g.clip(new Path2D(top))
  for(let i=0;i<13;i++){
    const x=480-2.15*i*i,y=-440+65*i-1.78*i*i
    shape('M18 -27 Q'+(x*.54)+' '+(y-52)+' '+x+' '+y+' Q'+(x*.46)+' '+(y+91)+' 18 -27',
      i===3||i===8?coral:i%3?ink:lime,ink,7)
    line([25,-27,x*.64,y*.62,x,y],i%3?pine:ink,3)
  }
  shape('M490 -523 C408 -232 380 -15 113 93 L400 126 L519 -19Z',ink,ink,15)
  for(let j=0;j<4;j++){
    local(8*j,22*j,0,1,1,()=>{
      shape('M485 -478 Q371 -11 140 48',null,[acid,coral,violet,acid][j],j===0?11:5)
    })
  }
  for(let i=0;i<16;i++){
    const u=i/16
    oval(451-223*u*u,-316+402*u,10+4*sin(i+t*PI),16,i%4?acid:chalk,ink,4,u)
  }
  g.restore()
  for(let j=0;j<9;j++){
    const x=470-j*7,y=-427+j*12
    knife(x-128,y+156,x,y,5,j%3?lime:chalk,ink)
  }
  // A hooked white flash crosses the dark fan.
  shape('M101 -109 L315 -244 L260 -159 L369 -211 L185 -49 L220 -131 Z',chalk,ink,11)
  for(let i=0;i<12;i++)line([46,-32+i*6,83+i*7,-99+i*11],ink,4)
}

function luna(t,pulse){
  for(const s of [-1,1])local(0,0,0,s,1,()=>{
    local(8,0,.06*sin(PI*t)+.04*s,.91+.095*pulse,1,()=>wing(t))
    shape('M3 -113 Q53 -333 204 -435 Q64 -277 29 -101',acid,ink,11)
    for(let j=0;j<28;j++){
      const u=j/28,x=24+179*u*u,y=-134-u*303
      line([x,y,x-39*sin(u*PI),y-62*sin(PI*u)],ink,8)
      line([x,y,x-39*sin(u*PI),y-62*sin(PI*u)],j%4?chalk:coral,3)
    }
  })
  oval(0,144,56,219,ink,ink,12)
  for(let i=0;i<13;i++){
    const y=53+i*23,w=55-i*i*.27
    line([-w,y,1,y+24,w,y],i%3?acid:coral,11)
    line([-w,y+7,1,y+33,w,y+6],chalk,3)
  }
  oval(0,-20,78,124,ink,ink,13)
  for(let i=0;i<85;i++){
    const a=i*tau/85
    line([45*cos(a),-25+82*sin(a),rand(62,87)*cos(a),-25+rand(110,143)*sin(a)],i%3?lime:lilac,rand(2,6))
  }
  oval(0,-125,41,32,ink,coral,8)
}

function crystal(size,face){
  local(0,0,0,1,size/435,()=>{
    line([0,0,-69,-300,3,-435,61,-301],ink,14,face)
    line([0,0,-69,-300,-13,-260,3,-435,15,-284,61,-301,0,0],ink,7,face===lime?pine:ink)
    line([-12,-253,9,-286,1,-59],null,0,chalk)
    line([-60,-306,-11,-269,57,-302],chalk,5)
    for(let i=0;i<25;i++){
      const u=rand(0,1)
      line([-u*56,-u*267-8,-u*31,-u*267+6],i%3?face:coral,rand(1,4))
    }
  })
}
function bloom(t,pulse){
  oval(0,0,492,492,ink,acid,16)
  oval(0,0,455,455,acid,ink,12)
  oval(0,0,399,399,ink,coral,6)
  for(let layer=0;layer<3;layer++){
    const n=[15,11,7][layer]
    for(let i=0;i<n;i++){
      const angle=i*tau/n+t*PI/6*(layer%2?1:-1)
      local(0,0,angle,1,1,()=>{
        crystal(615-147*layer+84*sin(3*angle+PI*t)+31*pulse,
          layer===0?acid:layer===1?lime:i%2?coral:chalk)
      })
    }
  }
}
function shard(t,scale) {
  local(0,0,sin(t*PI)*.07,scale,scale,()=>{
    line([0,-145,63,-26,0,154,-64,-26],ink,18,acid)
    line([0,-135,0,143,-54,-25],ink,7,chalk)
    line([-54,-25,0,6,60,-24,0,146,0,5],ink,6,ink)
    star(1,-20,23,coral)
  })
}
function thorn(t,flower){
  for(const s of [-1,1])local(0,0,0,s,1,()=>{
    for(let q=0;q<3;q++){
      const points=[]
      for(let i=0;i<26;i++){
        const u=i/25, a=q*2+u*7+sin(t*PI)*.36
        const x=500+96*sin(a)-q*16-u*135*flower
        const y=1030-u*(1090+420*flower-192*q)
        points.push([x,y])
      }
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i], [u,v]=points[i-1], w=56-i*2.1
        line([u,v,x,y],i%5?lime:coral,w+6)
        line([u,v,x,y],ink,w)
        const dir=i%2?1:-1
        line([x,y+26,x+dir*rand(39,123),y-rand(35,125),x,y-18],ink,4,ink)
        line([x,y+24,x+dir*27,y-4],i%4?violet:chalk,3)
      }
    }
  })
}
function weight(t,peak){
  const d=abs((t-peak+18)%12-6)
  const u=min(1,max(0,(3.25-d)/2.5))
  return u*u*(3-2*u)
}
function scene(frame){
  const t=frame/12, pulse=sin(PI*4*t+.7*sin(PI*t))
  const gate=weight(t,1), moth=weight(t,5), flower=weight(t,9)
  seed=134
  valley(t,gate,moth,flower,pulse)
  if(gate) local(0,0,0,gate*(1+.04*pulse),.48+.52*gate,()=>portal(t,pulse))
  if(moth) local(0,-44*moth+38*sin(PI*t),.07*sin(PI*t),moth,.43+.57*moth,()=>luna(t,pulse))
  if(flower) local(0,0,0,flower,flower,()=>bloom(t,pulse))
  shard(t,gate*.6+moth*.38+flower*1.36+.11*pulse)
  thorn(t,flower)
  // Small blots and pale flecks nibble at the silhouette.
  seed=4307+frame%6
  for(let i=0;i<540;i++){
    const x=rand(-545,545), y=rand(-930,990)
    if(i%20===0)knife(x,y,x+rand(15,87),y-5,rand(3,9),i%60?ink:chalk,ink)
    else oval(x,y,rand(1,4),rand(1,7),i%6?ink:chalk)
  }
  return g.getImageData(0,0,W,H).data
}

const query=parseFloat(new URLSearchParams(location.search).get('t'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const target=Number.isFinite(query)&&query>=0?query:reduced?Number(document.documentElement.dataset.reducedMotionT):0
const start=performance.now()
let last=-1, prior
function tick(){
  const elapsed=(performance.now()-start)/1000
  const frame=floor(elapsed*12+1e-6)%144
  if(elapsed>=target && frame!==last){
    if((last+1)%144!==frame||!prior)prior=scene((frame+143)%144)
    const current=scene(frame)
    expose(current,prior,frame)
    prior=current
    last=frame
  }
  requestAnimationFrame(tick)
}
tick()
