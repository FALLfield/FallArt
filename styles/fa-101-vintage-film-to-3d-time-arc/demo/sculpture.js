'use strict';
// Coordinates are right handed. Material and articulation are independent mesh attributes.
const Sculpture=(()=>{
 const {sin,cos,PI,abs,max}=Math, tau=PI*2;
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
 const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
 const norm=a=>scale(a,1/(Math.hypot(...a)||1));
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
 function build(){
   let seed=1123;
   const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   const v=[],indices=[];
   let part=0;
   function grid(m,n,mat,fn,tint=1){
     let base=v.length/11;
     for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
       const [p,N,u,b]=fn(i/m,j/n,i,j);
       v.push(...p,...N,u,b,mat,part,tint);
       if(i<m&&j<n){
         let k=base+j*(m+1)+i;
         indices.push(k,k+1,k+m+1,k+m+1,k+1,k+m+2);
       }
     }
   }
   // Six bevelled patches. For arch blocks, x measures arc length along the centre radius.
   function stone(o,size,r,mat,theta=null,tint=1){
     const half=size.map(x=>x*.5);
     r=Math.min(r,...half.map(x=>x*.85));
     for(let f=0;f<6;f++){
       const z=f%3,x=(z+1)%3,y=(z+2)%3,s=f<3?1:-1;
       grid(3,3,mat,(U,V,i,j)=>{
         const p=[0,0,0],n=[0,0,0];
         p[x]=[-half[x],-half[x]+r,half[x]-r,half[x]][i];
         p[y]=[-half[y],-half[y]+r,half[y]-r,half[y]][j];
         p[z]=s*half[z];n[z]=s;
         n[x]=i===0?-1:i===3?1:0;n[y]=j===0?-1:j===3?1:0;
         let N=norm(n);
         for(let k=0;k<3;k++)p[k]+=r*(N[k]-n[k]);
         let q=add(p,o);
         if(theta!==null){
           const t=theta+q[0]/o[1],a=sin(t),b=cos(t);
           q=[q[1]*a,q[1]*b-.56,q[2]];N=[N[0]*b+N[1]*a,N[1]*b-N[0]*a,N[2]];
         }
         return [q,N,p[x]+o[x],p[y]+o[y]];
       },tint);
     }
   }
   // Polished outer and inner profiles share the same lip. Winding follows the cross-section.
   function lathe(profile,mat,origin=[0,0,0],segs=128,axis=0,flute=0){
     grid(segs,profile.length-1,mat,(u,b,i,j)=>{
       const a=tau*u,[r,y]=profile[j],L=profile[Math.max(j-1,0)],R=profile[Math.min(j+1,profile.length-1)];
       const dr=R[0]-L[0],dy=R[1]-L[1];
       const f=flute*(.5+.5*cos(48*a))**3;
       const rr=r+f;
       let p=[rr*sin(a),y,rr*cos(a)];
       let N=norm([-dy*sin(a),dr,-dy*cos(a)]);
       const k=flute*72*sin(48*a)*(.5+.5*cos(48*a))**2/max(r,.01);
       N=norm(add(N,[k*cos(a),0,-k*sin(a)]));
       if(axis===1){p=[p[1],p[2],p[0]];N=[N[1],N[2],N[0]]}
       if(axis===2){p=[p[0],p[2],p[1]];N=[N[0],N[2],N[1]]}
       return [add(p,origin),N,u*tau,y];
     });
   }
   function ring(r,y,w,h,m,origin=[0,0,0],segs=112,axis=0){
     const p=[];for(let i=0;i<=12;i++)p.push([r+w*sin(i*tau/12),y+h*cos(i*tau/12)]);
     lathe(p,m,origin,segs,axis);
   }
   function bead(o,r,m,n=14,ratio=1){
     const p=[];for(let i=0;i<=10;i++)p.push([r*sin(i*PI/10),r*ratio*cos(i*PI/10)]);
     lathe(p,m,o,n);
   }
   // 0 limestone, 1 tungsten brass, 2 nickel, 3 smoked metal, 4 burnished brass inside.
   for(let i=0;i<31;i++){
     const t=(i-15)*PI/31, keystone=i===15;
     stone([0,1.94,-.14],[1.94*PI/31-.006,keystone?.83:.61,keystone?1.11:.94],.026,0,t,.54+.62*rand());
     stone([0,1.95,.332],[.142,keystone?.58:.439,.053],.015,keystone?1:0,t,.57+rand()*.48);
     if(i%2===1)bead([1.94*sin(t),1.94*cos(t)-.56,.364],keystone?.062:.035,1,12);
     for(const [rad,z,d,mat] of [[1.624,.303,.073,2],[1.681,.348,.042,1],[2.208,.338,.076,0],[2.267,.314,.034,2],[1.625,-.567,.08,0]]){
       stone([0,rad,z],[rad*PI/31,d,d+.038],.009,mat,t,.96);
     }
     for(let k=0;k<3;k++)stone([0,1.638,.126-.28*k],[.159,.045,.258],.008,0,t,.55+rand()*.25);
   }
   for(let s of [-1,1]){
     for(let i=0;i<7;i++)stone([1.94*s,-.68-.272*i,-.14],[.61,.266,.93],.017,0,null,.5+rand()*.47);
     for(let i=0;i<9;i++)stone([1.94*s+(i-4)*.061,-1.52,.313],[.04,1.65,.105],.017,0,null,.75);
     for(let [y,w,h] of [[-.55,.88,.085],[-.634,.8,.059],[-.72,.732,.105],[-2.33,.72,.08],[-2.43,.87,.134],[-2.534,.94,.062]]){
       stone([s*1.94,y,-.14],[w,h,.36+w],.014,0);
       stone([s*1.94,y+.024,-.14],[w+.015,.017,w+.38],.005,1);
     }
   }
   // Narrow slices of roofscape fused to the far parapet.
   stone([0,1.759,-.56],[4.11,.111,.46],.015,0);
   stone([0,1.83,-.56],[4.18,.041,.51],.009,1);
   for(let i=0;i<22;i++){
     let x=-1.97+.18*i,w=.098+rand()*.113,h=.13+rand()**2*1.24;
     const z=-.59-rand()*.21;
     stone([x,1.85+h*.5,z],[w,h,.255],.008,0,null,.59);
     stone([x,1.855+h,z],[w+.018,.034,.274],.006,2);
     if(i%3===1){
       stone([x,1.906+h,z],[w*.65,.083,.147],.005,0);
       stone([x,1.991+h,z],[.01,.182,.01],.002,2);
       for(let j=0;j<3;j++)stone([x,2.011+h+.027*j,z],[.094-j*.018,.006,.006],.001,2);
     }
     if(i%4===2) {
       const roof=[x,1.941+h,z];
       lathe([[.001,.102],[.069,.064],[.064,.059],[.064,-.051],[.057,-.06],[.001,-.06]],3,roof,24);
       ring(.064,.035,.004,.004,2,roof,24);
       ring(.064,-.027,.004,.004,2,roof,24);
     }
     for(let j=0;j<h-.054;j+=.071)
       stone([x,1.882+j,z+.131],[w*.97,.012,.014],.002,0,null,.83);
     for(let j=-1;j<2;j++)stone([x+j*w*.25,1.85+h*.5,z+.132],[.012,h*.92,.017],.004,3);
   }
   part=1;
   // The bell's body is turned in one piece with a hollow interior and a broad rolled rim.
   lathe([[.001,1.02],[.32,1.02],[.37,1.01],[.413,.963],[.43,.932],[.536,.905],[.61,.852],[.652,.78],[.673,.693],[.691,.57],[.703,.378],[.72,.151],[.748,-.077],[.78,-.261],[.807,-.377],[.85,-.5],[.916,-.64],[.978,-.723],[1.053,-.79],[1.148,-.86],[1.175,-.896],[1.18,-.925],[1.166,-.944],[1.09,-.955]],1,[0,0,0],224);
   lathe([[1.09,-.955],[1.064,-.946],[1.027,-.919],[.97,-.86],[.885,-.77],[.82,-.673],[.73,-.485],[.674,-.219],[.63,.025],[.596,.561],[.559,.67],[.46,.762],[.01,.815]],4);
   lathe([[.678,.656],[.691,.571],[.708,.342],[.728,.105],[.748,-.058],[.768,-.18],[.783,-.263]],1,[0,0,0],384,0,.006);
   for(let [r,y,w,h,m] of [
     [.407,.957,.034,.018,2],[.555,.891,.027,.028,1],[.662,.743,.019,.018,1],[.678,.676,.025,.021,2],
     [.684,.635,.016,.009,1],[.785,-.26,.017,.012,1],[.798,-.309,.018,.015,1],[.849,-.488,.025,.015,2],
     [.856,-.522,.021,.012,1],[.957,-.681,.021,.018,1],[1.072,-.796,.04,.025,1],[1.153,-.858,.039,.027,2],
     [1.181,-.918,.013,.015,1],[1.10,-.947,.036,.016,1],[.991,-.87,.026,.014,1]]){
     ring(r,y,w,h,m);
   }
   for(let i=0;i<92;i++){
     let a=i*tau/92;
     bead([.824*cos(a),-.398,.824*sin(a)],i%4?.015:.024,i%4?1:2,8);
   }
   for(let s of [-1,1])stone([s*.233,1.11,0],[.109,.283,.177],.021,1);
   stone([0,1.248,0],[.701,.117,.243],.021,3);
   lathe([[0,.426],[.083,.426],[.094,.41],[.094,-.41],[.08,-.426],[0,-.426]],2,[0,1.218,0],48,1);
   for(let s of [-1,1])ring(.091,s*.36,.031,.023,1,[0,1.218,0],40,1);
   part=2;
   lathe([[.001,.5],[.062,.5],[.054,-.95],[.108,-1.11],[.13,-1.17],[.001,-1.24]],3);
   bead([0,-1.253,0],.187,1,64,1.18);ring(.185,-1.253,.01,.009,2);
   // A family of tapered drawn wires shares a curved path but not a plane.
   part=3;
   function curve(t,k){
     const a=t*7.9-3.81, r=2.09+.105*k+.212*sin(2.0*a+1.2)+.54*t;
     return [sin(a)*r,-2.19+.45*sin(a*1.25+.38)+2.83*(t-.5)+k*.047,cos(a)*r];
   }
   for(let k=0;k<8;k++){
     let rad=[.013,.021,.009,.051,.018,.009,.006,.017][k];
     grid(268,8,k===3||k===1?2:1,(t,l)=>{
       const p=curve(t,k),T=norm(add(curve(t+.001,k),scale(curve(t-.001,k),-1)));
       const b=norm(cross(T,[0,1,0])),n=cross(b,T);
       const N=add(scale(n,sin(tau*l)),scale(b,cos(tau*l)));
       return [add(p,scale(N,rad*(.08+.92*Math.pow(Math.max(0,sin(PI*t)),.38)))),N,t*15,l*.1];
     });
   }
   return {vertices:new Float32Array(v),indices:new Uint32Array(indices)};
 }
 return {build};
})();
