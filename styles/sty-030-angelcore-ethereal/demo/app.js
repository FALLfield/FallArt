'use strict';
(()=>{
  const {p,g,rect,arch,paint}=Art;
  const panel=document.getElementById('panel');
  const period=13.8, segment=period/3, dissolve=.92;
  const borderMask='<clipPath id="borderMask">'+p('M0 0H720V1280H0Z'+arch,'white','none',0,'clip-rule="evenodd"')+'</clipPath>';
  let body='<defs>'+Art.defs()+borderMask+'</defs>';
  for(let i=0;i<3;i++)body+=Scenes.build(i,Figure.build(i));
  body+=Scenes.frame()+rect(0,0,720,1280,paint('patina'),'pointer-events="none"')+
    rect(0,0,720,1280,paint('flecks'),'opacity=".82" pointer-events="none"')+
    rect(0,0,720,1280,'#aaa','filter="url(#grain)" opacity=".135" style="mix-blend-mode:multiply" pointer-events="none"');
  panel.insertAdjacentHTML('beforeend',body);
  const tracks=Array.from({length:3},(_,i)=>Object.fromEntries(['scene','wing','camera','depth','dust','light','quill'].map(key=>[key,document.getElementById(key+i)])));
  const start=performance.now(),tau=Math.PI*2;
  function animate(now){
    const t=((now-start)/1000%period+period)%period;
    const current=Math.floor(t/segment)%3,next=(current+1)%3;
    const elapsed=t-current*segment;
    const u=Math.max(0,Math.min(1,(elapsed-segment+dissolve)/dissolve));
    const mix=u*u*(3-2*u);
    tracks.forEach(({scene,wing,camera,depth,dust,light,quill},i)=>{
      const incoming=i===next&&mix>0;
      if(i!==current&&!incoming){scene.style.display='none';return;}
      scene.style.display='';
      // An opaque lower panel preserves the metal ground during the lap dissolve.
      scene.style.opacity=i===current?(next<current?1-mix:1):(next<current?1:mix);
      const phase=incoming?(elapsed-segment)/segment:elapsed/segment;
      const sweep=Math.sin((phase-.3)*Math.PI);
      const push=1.025+.026*sweep;
      camera.setAttribute('transform',`translate(${360-360*push+4*sweep} ${640-640*push-5*sweep}) scale(${push})`);
      depth.setAttribute('transform',`translate(${-5*sweep} ${3*sweep})`);
      const beat=Math.sin(tau*t/period+i*1.2);
      wing.setAttribute('transform',`rotate(${[0,2.6,3.8][i]*beat} 285 350)`);
      light.setAttribute('transform',`translate(${195+510*(phase+.2)} 0) skewX(-12)`);
      quill.setAttribute('transform',`translate(${[571,481,560][i]+24*beat} ${[310,487,360][i]+84*phase}) rotate(${32+23*beat})`);
      dust.setAttribute('transform',`translate(${9*beat} ${-26*Math.sin(tau*t/period-.8)})`);
    });
    requestAnimationFrame(animate);
  }
  animate(start);
})();
