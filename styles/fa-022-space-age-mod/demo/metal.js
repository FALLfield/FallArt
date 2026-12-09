/* A small orthographic plate renderer. Painted UV maps, smooth normals and
   a light-space depth buffer keep ribs, seams and their cast shadows distinct. */
const Metal = (() => {
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(v,k)=>v.map(x=>x*k);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const rand=Paint.random(1187);
  function atlas(w,h,paint) {
    const c=Paint.canvas(w,h),g=c.getContext('2d');
    paint(g,w,h);
    const im=g.getImageData(0,0,w,h);
    for(let i=0;i<im.data.length;i+=4) {
      const grit=(rand()+rand()-1)*11;
      im.data[i]+=grit; im.data[i+1]+=grit; im.data[i+2]+=grit;
    }
    return {w,h,data:im.data};
  }
  function panels(g,w,h) {
    g.fillStyle='#cecec3';g.fillRect(0,0,w,h);
    const cols=12,rows=12;
    for(let iy=0;iy<rows;iy++) for(let ix=0;ix<cols;ix++) {
      const x=ix*w/cols,y=iy*h/rows, a=w/cols, b=h/rows;
      const t=213+Math.floor(30*rand());
      g.fillStyle='rgb('+t+','+t+','+(t-4)+')';
      g.fillRect(x+1,y+1,a-1,b-1);
      g.strokeStyle='rgba(63,74,78,.58)';g.lineWidth=.9;
      g.strokeRect(x+1,y+1,a-2,b-2);
      g.fillStyle='rgba(244,244,233,.8)';g.fillRect(x+2,y+2,a-4,1.4);
      const kind=rand();
      if(kind<.13) {
        g.fillStyle='#52606a';g.fillRect(x+.16*a,y+.2*b,a*.65,b*.56);
        g.fillStyle='#a5afac';
        for(let j=0;j<8;j++)g.fillRect(x+.18*a+j*a*.077,y+.23*b,1.6,.49*b);
      } else if(kind<.42) {
        g.strokeStyle='#9b9e98';g.strokeRect(x+a*.13,y+b*.16,a*.57,b*.65);
        g.fillStyle='#737b7c';g.fillRect(x+.59*a,y+.42*b,a*.04,b*.19);
      }
      g.fillStyle='#858986';
      for(const dx of [4,a-5]) for(const dy of [4,b-5])g.fillRect(x+dx,y+dy,1.9,1.9);
      if(rand()<.26) {
        g.fillStyle='#887346';g.fillRect(x+a*.15,y+b*.7,a*.28,b*.11);
        g.fillStyle='#4c5357';g.fillRect(x+a*.16,y+b*.83,a*.39,1.3);
      }
    }
  }
  function solar(g,w,h) {
    g.fillStyle='#788b9a';g.fillRect(0,0,w,h);
    const cols=6, rows=9, cw=w/cols,ch=h/rows;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++) {
      const x=i*cw+1.5,y=j*ch+1.6,a=cw-3,b=ch-3.2,v=rand(),cut=3;
      const blue=g.createLinearGradient(x,y,x+a,y+b);
      blue.addColorStop(0,'rgb('+Math.round(28+v*32)+','+Math.round(61+v*34)+','+Math.round(104+v*45)+')');
      blue.addColorStop(1,'rgb('+Math.round(32+v*26)+','+Math.round(83+v*37)+','+Math.round(152+v*47)+')');
      g.fillStyle=blue;g.beginPath();g.moveTo(x+cut,y);g.lineTo(x+a-cut,y);g.lineTo(x+a,y+cut);
      g.lineTo(x+a,y+b-cut);g.lineTo(x+a-cut,y+b);g.lineTo(x+cut,y+b);
      g.lineTo(x,y+b-cut);g.lineTo(x,y+cut);g.closePath();g.fill();
      g.fillStyle='rgba(164,195,207,.36)';
      for(let l=1;l<13;l++)g.fillRect(x+3,y+b*l/13,a-6,.72);
      g.fillStyle='#a4abb1';g.fillRect(x+a*.5,y+1,1.25,b-2);
    }
    g.strokeStyle='#d6dedc';g.lineWidth=5;g.strokeRect(1,1,w-2,h-2);
  }
  function ribs(g,w,h) {
    g.fillStyle='#707a81';g.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=8) {
      g.fillStyle='#3c4b58';g.fillRect(x,0,2,h);
      g.fillStyle='#d8dfdc';g.fillRect(x+2,0,2,h);
      g.fillStyle='#b7c4c6';g.fillRect(x+4,0,2,h);
    }
  }
  function foil(g,w,h) {
    g.fillStyle='#b4914c';g.fillRect(0,0,w,h);
    for(let n=0;n<2500;n++) {
      const x=rand()*w,y=rand()*h,k=rand()*20+4;
      g.fillStyle=rand()>.45?'rgba(255,222,149,.27)':'rgba(92,65,34,.24)';
      g.beginPath();g.moveTo(x,y);g.lineTo(x+k,y-k*.38);g.lineTo(x+rand()*k,y+k*rand());g.fill();
    }
  }
  const tHull=atlas(768,768,panels), tCells=atlas(384,576,solar), tFins=atlas(256,128,ribs), tFoil=atlas(256,256,foil);
  const mat=(c,tex=null,spec=30,glow=0)=>({c,tex,spec,glow});
  const m={
    alloy:mat([192,210,219],tHull,72), shell:mat([251,247,223],tHull,55),
    ivory:mat([231,229,208],null,38), silver:mat([190,207,213],null,85),
    rail:mat([171,192,205],null,85), graphite:mat([47,59,72],null,32),
    black:mat([23,31,43],null,20), ceramic:mat([216,209,180],tHull,30),
    ridge:mat([222,229,223],tFins,52), solar:mat([247,252,255],tCells,14),
    navy:mat([45,71,103],null,37), glass:mat([32,69,84],null,82),
    foil:mat([255,240,196],tFoil,63), ochre:mat([184,128,57],null,29),
    red:mat([162,67,44],null,29), lamp:mat([255,198,116],null,14,.56),
    blueLamp:mat([153,207,221],null,26,.38), white:mat([247,242,219],null,40)
  };
  const uv=[[0,0],[1,0],[1,1],[0,1]];
  class Mesh {
    constructor() {this.vertices=[];this.faces=[];}
    face(points,material,coords=uv,normals=null) {
      const base=this.vertices.length;
      const n=normals?null:unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
      points.forEach((p,i)=>this.vertices.push([...p,...(normals?normals[i]:n),...coords[i]]));
      this.faces.push([base,base+1,base+2,material]);
      if(points.length===4)this.faces.push([base,base+2,base+3,material]);
    }
  }
  function rotation(yaw,pitch,roll) {
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    return (a,b,c)=>{
      const x=cy*a+sy*c,z=-sy*a+cy*c,y=cp*b-sp*z;
      return [x*cr+y*sr,y*cr-x*sr,sp*b+cp*z];
    };
  }
  function limits(verts,x,y) {
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    for(const v of verts) {
      left=Math.min(left,v[x]);right=Math.max(right,v[x]);
      bottom=Math.min(bottom,v[y]);top=Math.max(top,v[y]);
    }
    return {left,right,bottom,top};
  }
  function raster(mesh, pose, sun, options={}) {
    const spin=rotation(...pose),L=unit(sun),h=unit(add(L,[0,0,1]));
    const side=unit(cross([0,1,0],L)),up=cross(L,side);
    const verts=mesh.vertices.map(v=>{
      const p=spin(v[0],v[1],v[2]),n=spin(v[3],v[4],v[5]);
      return [p[0],-p[1],p[2],dot(side,p),dot(up,p),dot(L,p),v[6],v[7],
        Math.max(0,dot(n,L)),Math.pow(Math.max(0,dot(n,h)),19),
        Math.pow(1-Math.min(1,Math.abs(n[2])),3)];
    });
    const scale=options.scale||2.1, bounds=limits(verts,0,1),map=limits(verts,3,4);
    const left=Math.floor(bounds.left)-2,top=Math.floor(bounds.bottom)-2;
    const w=Math.ceil((bounds.right-left+2)*scale), ht=Math.ceil((bounds.top-top+2)*scale);
    const ss=2.2,sw=Math.ceil((map.right-map.left)*ss)+5,sh=Math.ceil((map.top-map.bottom)*ss)+5;
    const shadow=new Float32Array(sw*sh).fill(-1e9),zBuffer=new Float32Array(w*ht).fill(-1e9);
    for(const v of verts) {
      v[0]=(v[0]-left)*scale;v[1]=(v[1]-top)*scale;
      v[3]=(v[3]-map.left)*ss+2;v[4]=(v[4]-map.bottom)*ss+2;
    }
    const c=Paint.canvas(w,ht),ctx=c.getContext('2d'),img=ctx.createImageData(w,ht),data=img.data;
    const ambient=options.ambient??.31, exposure=options.exposure??1;
    function pass(lightPass) {
      const q=lightPass?3:0,r=q+1,s=q+2;
      const width=lightPass?sw:w,height=lightPass?sh:ht,buffer=lightPass?shadow:zBuffer;
      for(const tri of mesh.faces) {
        const a=verts[tri[0]],b=verts[tri[1]],d=verts[tri[2]],mat=tri[3],tex=mat.tex;
        const abx=b[q]-a[q],aby=b[r]-a[r],adx=d[q]-a[q],ady=d[r]-a[r];
        const det=abx*ady-aby*adx;
        if(Math.abs(det)<.0001)continue;
        const minX=Math.max(0,Math.ceil(Math.min(a[q],b[q],d[q])-.5));
        const maxX=Math.min(width-1,Math.floor(Math.max(a[q],b[q],d[q])-.5));
        const minY=Math.max(0,Math.ceil(Math.min(a[r],b[r],d[r])-.5));
        const maxY=Math.min(height-1,Math.floor(Math.max(a[r],b[r],d[r])-.5));
        const db=ady/det,dd=-aby/det, dzB=b[s]-a[s],dzD=d[s]-a[s];
        for(let y=minY;y<=maxY;y++) {
          const dy=y+.5-a[r],dx=minX+.5-a[q];
          let wb=(dx*ady-dy*adx)/det,wd=(abx*dy-aby*dx)/det;
          for(let x=minX,idx=y*width+x;x<=maxX;x++,idx++,wb+=db,wd+=dd) {
            if(wb<-.00001||wd<-.00001||wb+wd>1.00001)continue;
            const z=a[s]+wb*dzB+wd*dzD;
            if(z<buffer[idx])continue;
            buffer[idx]=z;
            if(lightPass)continue;
            const wa=1-wb-wd;
            const lx=wa*a[3]+wb*b[3]+wd*d[3],ly=wa*a[4]+wb*b[4]+wd*d[4];
            const lz=wa*a[5]+wb*b[5]+wd*d[5]+1.15,li=(ly|0)*sw+(lx|0);
            const soft=.17+.2075*((lz>=shadow[li])+(lz>=shadow[li-1])+(lz>=shadow[li+sw])+(lz>=shadow[li+sw-1]));
            const diff=(wa*a[8]+wb*b[8]+wd*d[8])*soft;
            const gloss=(wa*a[9]+wb*b[9]+wd*d[9])*mat.spec*soft;
            const rim=(wa*a[10]+wb*b[10]+wd*d[10])*11;
            const k=(ambient+diff*.88+mat.glow)*exposure;
            let R=mat.c[0],G=mat.c[1],B=mat.c[2];
            if(tex) {
              const u=wa*a[6]+wb*b[6]+wd*d[6],v=wa*a[7]+wb*b[7]+wd*d[7];
              const ti=4*((((v-Math.floor(v))*tex.h)|0)*tex.w+(((u-Math.floor(u))*tex.w)|0));
              R*=tex.data[ti]/255;G*=tex.data[ti+1]/255;B*=tex.data[ti+2]/255;
            }
            const out=4*idx;
            data[out]=R*(k+diff*.045)+gloss+rim*.64;
            data[out+1]=G*k+gloss*.96+rim*.92;
            data[out+2]=B*(k+.048-diff*.09)+gloss*.88+rim+2;
            data[out+3]=255;
          }
        }
      }
    }
    pass(true);pass(false);
    ctx.putImageData(img,0,0);
    return {c,left,top,width:w/scale,height:ht/scale};
  }
  return {add,sub,mul,dot,cross,unit,m,Mesh,raster};
})();
