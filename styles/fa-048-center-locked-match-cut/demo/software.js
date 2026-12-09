// Use the same indexed geometry on browsers that expose only a 2D canvas.
function renderWithoutWebGL(canvas, sets, foliage, shotFrames) {
  const width = 576, height = 1024, focal = height / (2 * Math.tan(Math.PI / 9));
  const layers = new Map();
  function makeCanvas() {
    const surface = document.createElement('canvas');
    surface.width = width;
    surface.height = height;
    return surface;
  }
  function hash(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise(x,y) {
    const i=Math.floor(x),j=Math.floor(y);
    let u=x-i,v=y-j;
    u=u*u*(3-2*u); v=v*v*(3-2*v);
    return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
  }
  function terrain(x,y) {
    return .54*noise(x,y)+.26*noise(2*x,2*y)+.13*noise(4*x,4*y)+.07*noise(8*x,8*y);
  }
  function landscape(ctx) {
    const im=ctx.createImageData(width,height);
    for(let x=0;x<width;x++){
      const nx=x/width, ridge=370-130*terrain(nx*4,6)-50*terrain(nx*12,.4);
      for(let y=0;y<height;y++){
        const ny=y/height, surface=terrain(x/65,y/67);
        let r=165+ny*50, g=177+ny*42, b=175+ny*35;
        if(y>ridge && y<510) {
          const rock=terrain(x/14+3*surface,y/104)*108;
          r=82+rock;g=78+rock;b=68+rock;
        }
        if(y>=510){
          const depth=(y-509)/height, salt=terrain((nx-.5)/(depth+.03)*6,1/(depth+.02)*5);
          r=175+50*salt;g=167+48*salt;b=148+47*salt;
        }
        const wind=terrain(x/80+4*surface,y/74), thickness=48+73*Math.abs(nx-.5)+38*wind;
        const cloud=Math.max(0,Math.min(1,(1-Math.abs(y-488+12*surface)/thickness)*2.6+3*(wind-.48)));
        const grain=(hash(x,y)-.5)*7;
        const k=4*(x+width*y);
        im.data[k]=r+(115+91*wind-r)*cloud+grain;
        im.data[k+1]=g+(42+52*wind-g)*cloud+grain;
        im.data[k+2]=b+(26+34*wind-b)*cloud+grain;im.data[k+3]=255;
      }
    }
    ctx.putImageData(im,0,0);
  }
  function rasterize(meshes,scene,background) {
    const surf=makeCanvas(),ctx=surf.getContext('2d');
    if(background){
      if(scene===1) ctx.drawImage(foliage,0,0,width,height);
      else if(scene===2) landscape(ctx);
      else {ctx.fillStyle='#1c0e0a';ctx.fillRect(0,0,width,height);}
    }
    const im=ctx.getImageData(0,0,width,height),out=im.data;
    const zBuffer=new Float32Array(width*height);
    const eye=[9.42,9.23,8.40][scene];
    // Align each model's optical detail with the same screen-space cut point.
    const offsetY=background?0:[.018,0,-.216][scene];
    for(const mesh of meshes) for(const [v,indices] of mesh.parts) {
      const count=v.length/12, sx=new Float32Array(count),sy=new Float32Array(count);
      const iz=new Float32Array(count),light=new Float32Array(count);
      for(let i=0;i<count;i++){
        const k=i*12,depth=eye-v[k+2];
        iz[i]=1/depth;sx[i]=width/2+v[k]*focal/depth;sy[i]=height/2-(v[k+1]-offsetY)*focal/depth;
        let nx=v[k+3],ny=v[k+4],nz=v[k+5];
        if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
        const warm=scene===0;
        const d=Math.max(0, nx*(warm?.86:-.54)+ny*.7+nz*(warm?-.35:.42));
        const rim=Math.pow(1-Math.abs(nz),3);
        const spec=Math.max(0, nx*(warm?.78:-.45)+ny*.48+nz*(warm?.40:.73));
        light[i]=(warm?.27:.52)+d*.66+rim*(warm?.35:.14)+Math.pow(spec,18)*1.9;
      }
      for(let q=0;q<indices.length;q+=3){
        const a=indices[q],b=indices[q+1],c=indices[q+2];
        if(iz[a]<=0||iz[b]<=0||iz[c]<=0)continue;
        const ax=sx[a],ay=sy[a], bx=sx[b]-ax,by=sy[b]-ay,cx=sx[c]-ax,cy=sy[c]-ay;
        const det=bx*cy-by*cx;
        if(Math.abs(det)<.02)continue;
        const x0=Math.max(0,Math.ceil(Math.min(ax,sx[b],sx[c]))),y0=Math.max(0,Math.ceil(Math.min(ay,sy[b],sy[c])));
        const x1=Math.min(width-1,Math.floor(Math.max(ax,sx[b],sx[c]))),y1=Math.min(height-1,Math.floor(Math.max(ay,sy[b],sy[c])));
        const k=12*a,mat=v[k+11], dzb=iz[b]-iz[a],dzc=iz[c]-iz[a];
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const u=((x-ax)*cy-(y-ay)*cx)/det, w=(bx*(y-ay)-by*(x-ax))/det;
          if(u<0||w<0||u+w>1)continue;
          const idx=y*width+x,z=iz[a]+u*dzb+w*dzc;
          if(z<zBuffer[idx])continue;
          zBuffer[idx]=z;
          let glow=light[a]+u*(light[b]-light[a])+w*(light[c]-light[a]);
          const grit=hash(x,y)-.5;
          const seam= v[k+6]+u*(v[12*b+6]-v[k+6])+w*(v[12*c+6]-v[k+6]);
          if(mat===1)glow*=.88+.14*Math.sin(905*seam)+.065*Math.sin(2098*seam);
          if(mat===9)glow=1.4;
          const col=(v[k+8]*glow*255)+grit*6, gr=v[k+9]*glow*255+grit*6, bl=v[k+10]*glow*255+grit*6;
          const pix=idx*4,alpha=mat===10?.46:1;
          out[pix]=out[pix]*(1-alpha)+col*alpha;out[pix+1]=out[pix+1]*(1-alpha)+gr*alpha;out[pix+2]=out[pix+2]*(1-alpha)+bl*alpha;out[pix+3]=255;
        }
      }
    }
    ctx.putImageData(im,0,0);
    return surf;
  }
  function getLayers(scene) {
    if(!layers.has(scene)) layers.set(scene,sets[scene].map((meshes,index)=>rasterize(meshes,scene,index===0)));
    return layers.get(scene);
  }
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  const shade=ctx.createRadialGradient(width/2,height*.48,width*.24,width/2,height*.48,height*.66);
  shade.addColorStop(0,'transparent');shade.addColorStop(1,'rgba(10,7,5,.45)');
  const loop=shotFrames.reduce((a,b)=>a+b,0);
  function render(time) {
    let local=time*24%loop,shot=0;
    while(shot<shotFrames.length-1&&local>=shotFrames[shot])local-=shotFrames[shot++];
    const u=local/shotFrames[shot],scene=shot%3,take=Math.floor(shot/3);
    getLayers(scene).forEach((layer,i)=>{
      ctx.save();ctx.translate(width/2,height/2);
      const zoom=1+(.062+i*.093)*u+.012*take;
      ctx.scale(zoom,zoom);
      if(i)ctx.rotate((scene===1?-.077:scene===2?.033:-.021)*(u-.48));
      ctx.drawImage(layer,-width/2,-height/2);ctx.restore();
    });
    ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
  }
  const origin=performance.now(), raw=(new URLSearchParams(location.search).get('t')||'').trim();
  let target=parseFloat(raw);
  if(!Number.isFinite(target)||target<0)target=!raw&&matchMedia('(prefers-reduced-motion: reduce)').matches?Number(document.documentElement.dataset.reducedMotionT):0;
  function tick(stamp) {
    const elapsed=Math.max(0,(stamp-origin)/1000);
    if(elapsed+.0000001>=target)render(elapsed);
    requestAnimationFrame(tick);
  }
  render(0);requestAnimationFrame(tick);
}
