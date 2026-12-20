// Coordinates are in paper pixels, relative to the hinge of the wings.
'use strict'
const {PI, sin, cos, floor, abs, min, max} = Math
const tau = PI*2, W = 1080, H = 1920
const ink = '#0c0a14', soot = '#292034', violet = '#78629a', lilac = '#c9a9ee'
const acid = '#baff08', lime = '#89ef0b', pine = '#467048', chalk = '#fffce5', coral = '#ff7b93'
const out = document.querySelector('canvas').getContext('2d',{alpha:false})
function sheet(w=W,h=H) {
  const c = document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d',{alpha:false,willReadFrequently:true})
}
const g=sheet()
g.translate(540,930)
g.lineJoin='round'
g.lineCap='round'
let seed=1812
function rand(a=1,b=0) {
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return b+(a-b)*seed/4294967296
}
function local(x,y,a,sx,sy,draw) {
  g.save()
  g.translate(x,y); g.rotate(a); g.scale(sx,sy)
  draw()
  g.restore()
}
function paint(path,fill,stroke,width) {
  if(fill){g.fillStyle=fill;g.fill(path)}
  if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke(path)}
}
function shape(d,fill,stroke,width=4) {
  paint(new Path2D(d),fill,stroke,width)
}
function line(points,stroke,width=3,fill) {
  const path = new Path2D()
  path.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)path.lineTo(points[i],points[i+1])
  if(fill)path.closePath()
  paint(path,fill,stroke,width)
}
function oval(x,y,rx,ry,fill,stroke,width=4,angle=0) {
  const path=new Path2D()
  path.ellipse(x,y,rx,ry,angle,0,tau)
  paint(path,fill,stroke,width)
}
function star(x,y,r,c) {
  line([x,y-r*1.6,x+r*.17,y-r*.16,x+r,y,x+r*.16,y+r*.14,x,y+r*1.5,x-r*.17,y+r*.16,x-r,y,x-r*.15,y-r*.18],null,0,c)
}
// A broad stroke leaves a ridge, ragged ends and narrow skips between bristles.
function knife(x,y,u,v,w,c,under) {
  const a=Math.atan2(v-y,u-x), l=Math.hypot(u-x,v-y)
  local(x,y,a,1,1,()=>{
    line([-4,w*.55,l+6,w*.48],under,4)
    line([0,-w*.47,l*.57,-w*.59,l,-w*.35,l-2,w*.43,l*.62,w*.38,0,w*.52],null,0,c)
    for(let i=0;i<13;i++){
      const h=rand(-.6,.6)*w
      const x1=rand(-12,l*.7)
      line([x1,h,x1+rand(7,l*.5),h+rand(-2,2)],i%4?c:under,rand(.7,3))
    }
  })
}

// Build a height and ink field from short hooked nib strokes, dry swipes
// and three sizes of paper fibre. Offset the plate at every exposure.
function makePlate(){
  const n=512, size=n*n, tile=sheet(n,n)
  tile.fillStyle='#777';tile.fillRect(0,0,n,n)
  tile.lineCap='round'
  for(let i=0;i<16700;i++){
    const x=rand(n),y=rand(n),a=rand(5)+sin(x*.03)+cos(y*.05)
    const l=i<13900?rand(1,7):rand(5,60)
    const dx=l*cos(a),dy=i<13900?l*sin(a):dx*.16+rand(-3,3)
    tile.strokeStyle=i<9400?'#101010':i<13900?'#f9f9f9':i%2?'#5558':'#ccc8'
    tile.lineWidth=rand(.6,i<13900?3.5:1.7)
    tile.beginPath();tile.moveTo(x,y)
    tile.quadraticCurveTo(x+dx*.4+rand(-2,2),y+dy*.3+rand(-2,2),x+dx,y+dy)
    tile.stroke()
  }
  const nib=tile.getImageData(0,0,n,n).data
  function noise(sx,sy) {
    const field=new Float32Array(size), nx=n/sx,ny=n/sy
    const lattice=Float32Array.from({length:nx*ny},()=>rand(-1,1))
    for(let i=0;i<size;i++){
      const x=(i&511)/sx, y=(i>>9)/sy, f=x%1, h=y%1
      const a=floor(x),b=(a+1)%nx, j=floor(y)*nx,k=(j+nx)%lattice.length
      field[i]=(lattice[j+a]*(1-f)+lattice[j+b]*f)*(1-h)+(lattice[k+a]*(1-f)+lattice[k+b]*f)*h
    }
    return field
  }
  const a=noise(8,8), b=noise(16,16), c=noise(2,4), d=noise(4,2),f=noise(8,64)
  const shift=new Int32Array(size), pigment=new Int16Array(size), relief=new Int16Array(size)
  for(let i=0;i<size;i++){
    const strand=nib[i*4]-119
    const dx=1.85*a[i]+1.1*c[i]+rand(-.42,.42)+strand*.004
    const dy=2.2*b[i]+1.2*d[i]+rand(-.42,.42)-strand*.004
    shift[i]=Math.round(dx)+Math.round(dy)*W
    pigment[i]=strand+18*a[i]+17*b[i]+15*d[i]+f[i]*25+rand(-14,14)
    relief[i]=rand(-14,14)+a[i]*9+f[i]*18+c[i]*10+(strand-nib[((i+513)&262143)*4]+119)*.12
  }
  return {shift,pigment,relief}
}
const plate=makePlate(), exposure=out.createImageData(W,H)
// Only the chartreuse ink bleeds light into nearby paper. Gather it on a
// coarse grid, then modulate the spill with the dry surface of each pixel.
const glow=sheet(W/8,H/8)
const halo=new Uint8Array(W/8*H/8)
function developHalo(){
  const w=W/8, h=H/8
  glow.imageSmoothingQuality='medium'
  glow.drawImage(g.canvas,0,0,w,h)
  const rgb=glow.getImageData(0,0,w,h).data
  for(let i=0;i<halo.length;i++)halo[i]=max(0,rgb[i*4+1]-rgb[i*4+2])
  for(let pass=0;pass<3;pass++){
    const src=halo.slice()
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      halo[i]=(src[i]*2+src[x?i-1:i]+src[x<w-1?i+1:i]+src[y?i-w:i]+src[y<h-1?i+w:i])/6
    }
  }
}
function expose(current,old,frame){
  developHalo()
  const dst=exposure.data, {shift,pigment,relief}=plate
  const offset=(frame*7919)&262143
  for(let y=0,i=0;y<H;y++){
    const row=(y&511)<<9
    for(let x=0;x<W;x++,i++){
      const p=row+(x&511), j=(p+offset)&262143
      const idx=i+shift[p]+(pigment[j]>72?shift[j]:0)
      const k=(idx<0||idx>=W*H||x<8||x>=W-8?i:idx)*4
      let r=current[k],g=current[k+1],b=current[k+2]
      const v=pigment[p]+.29*pigment[j]
      const light=relief[p]+.4*relief[j]
      // Ink catches in pits. Raised flakes expose the preceding drawing.
      if(v < -78 && r+g+b>160) {
        const a=max(.025,(v+123)*.02)
        r=9+r*a;g=7+g*a;b=12+b*a
      } else if(v>119 || v< -149) {
        r=r*.36+old[k]*.64+13;g=g*.36+old[k+1]*.64+11;b=b*.36+old[k+2]*.64+12
      }
      const t=light*(.31+(r+g)*.00185)
      const q=i*4, lightLeak=halo[(y>>3)*(W/8)+(x>>3)]*(.11+light*.001)
      dst[q]=r+t+lightLeak*.38;dst[q+1]=g+t+lightLeak;dst[q+2]=b+t+lightLeak*.18;dst[q+3]=255
    }
  }
  out.putImageData(exposure,0,0)
}
