'use strict';
const $=id=>document.getElementById(id),stage=document.querySelector('main'),
  canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
const serif='Baskerville,Georgia,"Times New Roman",serif',sans='"Helvetica Neue",Helvetica,Arial,sans-serif';
const W=720,H=1280,DURATION=12;
function resize(){stage.style.setProperty('--s',Math.min(innerWidth/W,innerHeight/H))}
resize();
window.addEventListener('resize',resize);
ctx.scale(2,2);
function font(c,size,family=sans,weight=400,spacing=-.02){
  c.font=weight+' '+size+'px '+family;
  c.letterSpacing=(spacing*size)+'px';
  c.textBaseline='alphabetic';
}
function write(s,x,y,size,col=INK,align='left',family=sans,weight=400,spacing=-.02,limit=700,c=ctx){
  font(c,size,family,weight,spacing);
  c.fillStyle=col;c.textAlign=align;
  c.fillText(s,x,y+size*.334,limit);
}
function wrap(c,s,max){
  const lines=[];let part='';
  for(const word of s.split(' ')){
    if(part && c.measureText(part+' '+word).width>max){lines.push(part);part=word}
    else part+=(part?' ':'')+word;
  }
  return [...lines,part];
}
function disk(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function stroke(points,color=NOTE,w=1.6){
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=w;
  for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
  ctx.stroke();
}
function ring(x,y,r,col,part=1,w=1.25){
  ctx.lineWidth=w;ctx.strokeStyle=col;ctx.beginPath();
  ctx.arc(x,y,r,-TAU/4,TAU*(part-.25));ctx.stroke();
}
function layer(w,h,res=1){
  const a=document.createElement('canvas');a.width=Math.ceil(w*res);a.height=Math.ceil(h*res);
  const c=a.getContext('2d');c.scale(res,res);return c;
}

// Original, fictional accounts. The line breaks in the feature quote are intentional.
const voices=[
  ['“I know it’s getting late when the library windows start to look like mirrors.”','Library visitor'],
  ['“On the last bus home,\nI read by the light of\nthe shops we pass.\nWhen the street goes\ndark, I hold my place\nwith my thumb.”','Night-shift worker','Spanish','“En el último autobús a casa, leo a la luz de las tiendas. Cuando la calle se oscurece, marco la página con el pulgar.”'],
  ['“Some evenings I miss my stop. I don’t always mind the walk back.”','Commuter'],
  ['“There’s a little shelf by the dryers. I’ve read half the books in it one wash at a time.”','Student'],
  ['“After the children fall asleep, I go back and finish the story for myself.”','Parent','French','“Quand les enfants dorment, je retourne finir l’histoire pour moi.”'],
  ['“Everyone on my train is going home. I’m going to sea.”','Office worker'],
  ['“I buy a cup of tea and read until it goes cold. That’s how I tell the time.”','Café regular'],
  ['“My upstairs neighbour plays the piano at nine. Now every book has a soundtrack.”','Apartment resident'],
  ['“I keep a paperback in my coat in case the train is late.”','Evening student','Spanish','“Llevo un libro en el abrigo por si el tren llega tarde.”'],
  ['“My partner reads in the kitchen. I sit on the floor beside the oven with my book.”','Home reader'],
  ['“If I can finish a chapter, it feels like the evening was mine.”','Care worker'],
  ['“I prefer the quiet end of the platform, just under the clock.”','Commuter'],
  ['“We still read aloud to each other. Now my daughter does all the voices.”','Parent'],
  ['“At closing time I get to take a whole world home in my bag.”','Library assistant'],
  ['“There’s a bench on the way home where the lamp is just bright enough.”','Pedestrian','French','“Sur le chemin du retour, il y a un banc où la lumière suffit pour lire.”'],
  ['“My flat is never quiet, but somehow the crowded train is.”','Flatmate'],
  ['“Sometimes I read the same poem on the way out and on the way back.”','Bus passenger'],
  ['“My favourite part of winter is seeing all those reading lamps come on.”','Retired reader'],
  ['“Just before bed I read a page to my sister over the phone.”','Student']
];
const cards=[
  ['“I start a chapter on the train and finish it in the armchair by my window.”','Commuter','Spanish','“Empiezo un capítulo en el tren y lo termino en el sillón junto a la ventana.”','I leave the bookmark in until I sit down at home. It feels as if the ride and the evening are one long stretch of quiet.'],
  ['“Once the dishes are done, the kitchen table becomes my reading room.”','Parent','French','“Après la vaisselle, la table de la cuisine devient ma salle de lecture.”','We have one small table. I put a lamp on it after dinner and leave the book there until breakfast.'],
  ['“I take the slow bus on purpose. It gives me another ten pages.”','Bus passenger',null,null,'The express only saves a few minutes. On the other route I get a seat and a little more time to myself.'],
  ['“The street goes quiet at ten. That’s when I switch on the little lamp.”','Apartment resident','Spanish','“La calle se calma a las diez. Es cuando enciendo la lamparita.”','It’s a small room, but the chair by the window feels separate from the rest of the flat.'],
  ['“I read on the stairs while the last load of washing spins.”','Student',null,null,'The laundry room is downstairs. It takes about twenty minutes and nobody ever asks me to do anything there.'],
  ['“A few pages before sleep are enough to make the whole day feel lighter.”','Shift worker','French','“Quelques pages avant de dormir suffisent à alléger toute la journée.”','I used to set myself a goal every night. Now I just read until I feel ready to turn out the light.']
];
let selected=1,card=0,paused=false,hover=false;
const lang={hero:{show:false,start:-1},card:{show:false,start:-1}};
let now=0,elapsed=0,last=performance.now(),turn=-1,oldCard=0;
function languageValue(which){
  const l=lang[which],p=ease(0,.2,now-l.start);return l.show?p:1-p;
}
function switchLanguage(which){
  const l=lang[which];l.show=!l.show;l.start=now;
}
const actions=new Map();
function hit(id,x,y,w,h,name,fn){
  let b=actions.get(id);
  if(!b){
    b=document.createElement('button');b.id=id;$('targets').append(b);actions.set(id,b);
    if(id==='interview'){
      b.onpointermove=e=>{if(e.pointerType==='mouse' && elapsed>=9.74)hover=true};
      b.onpointerleave=()=>hover=false;
      b.onfocus=()=>{if(elapsed>=9.74)hover=true};b.onblur=()=>hover=false;
    }
  }
  b.active=true;
  b.style.cssText='display:block;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
  b.setAttribute('aria-label',name);b.onclick=fn;
}
function arrow(go){
  stroke([360,1189,360,1232,348,1220],NOTE,2);
  stroke([360,1232,372,1220],NOTE,2);
  hit('advance',319,1169,82,90,'Continue',go);
}
function chevron(x,y,dir){
  stroke([x-2.5*dir,y-5,x+2.5*dir,y,x-2.5*dir,y+5]);
}
function heroControls(t){
  arrow(()=>jump(5.85));
  if(!manualOnly){
    ring(535,1210,16,EDGE);ring(535,1210,16,NUM,clamp(t/2.45));
    if(paused)stroke([532,1204,540,1210,532,1216,532,1204]);
    else {stroke([532,1204,532,1216]);stroke([538,1204,538,1216])}
    hit('play',509,1182,49,55,paused?'Play':'Pause',()=>paused=!paused);
  }
  chevron(576,1210,-1);chevron(676,1210,1);
  write((selected+1)+' / '+voices.length,626,1210,17,NOTE,'center');
  for(const d of [-1,1])hit('quote'+d,552+(d+1)*50,1182,48,55,d<0?'Previous quote':'Next quote',()=>{
    selected=(selected+voices.length+d)%voices.length;lang.hero.show=false;lang.hero.start=-1;elapsed=.63;
  });
}
const miniatures=voices.map(([s,who,language])=>{
  const c=layer(790,545,.47);
  font(c,54,serif,400,-.021);
  const lines=wrap(c,s.replaceAll('\n',' '),753);
  lines.forEach((l,i)=>write(l,395,238+(i-(lines.length-1)/2)*58,54,INK,'center',serif,400,-.021,760,c));
  const meta=language?'Translated from '+language:'';
  font(c,27);const w=c.measureText(who).width,m=meta?25+c.measureText(meta).width:0;
  let x=395-(w+m)/2,y=238+lines.length*29+46;
  write(who,x,y,27,NOTE,'left',sans,400,-.02,400,c);
  if(meta)write(meta,x+w+25,y,27,GRAY,'left',sans,400,-.02,400,c);
  return c.canvas;
});
function feature(s,t,alpha){
  const size=61, leading=68.5;
  font(ctx,size,serif,400,-.024);
  const lines=s.includes('\n')?s.split('\n'):wrap(ctx,s,611);
  const first=638-(lines.length-1)*leading/2-39;
  lines.forEach((l,i)=>{
    const start=.257*i/Math.max(1,lines.length-1);
    let p=ease(start-.065,start+.213,t);
    ctx.globalAlpha=alpha*p;
    write(l,360,first+i*leading+13*(1-p),size,INK,'center',serif,400,-.024,623);
  });
  return first+(lines.length-1)*leading+leading*1.18;
}
function crowd(t){
  const scale=Math.exp(-1.295*ease(2.05,3.57,t)-1.424*ease(3.91,4.99,t));
  const alpha=1-ease(4.53,5.14,t);
  ctx.save();
  ctx.translate(360,640);ctx.scale(scale,scale);
  if(scale<.84){
    const rows=Math.ceil(640/(scale*570)),cols=Math.ceil(360/(scale*943));
    ctx.globalAlpha=alpha*ease(.84,.57,scale);
    for(let j=-rows;j<=rows;j++)for(let i=-cols;i<=cols;i++){
      if(!j&&!i)continue;
      const x=(i+(Math.abs(j)%2)/2)*943,y=j*570;
      if(Math.abs(x)>360/scale+396||Math.abs(y)>640/scale+273)continue;
      const index=(selected+i*7+j*3+1900)%voices.length;
      ctx.drawImage(miniatures[index],x-395,y-272,790,545);
    }
  }
  ctx.translate(-360,-640);
  const [s,who,language,original]=voices[selected];
  const l=languageValue('hero');
  let y=feature(s,t,alpha*(1-l));
  if(l && original)y=mix(y,feature(original,t,alpha*l),l);
  ctx.globalAlpha=alpha*ease(.29,.53,t);
  const meta=language?(lang.hero.show?'Show translation':'Translated from '+language):'';
  font(ctx,23,sans,400,-.018);
  const a=ctx.measureText(who).width,b=meta?ctx.measureText(meta).width+24:0;
  const x=360-(a+b)/2;
  write(who,x,y,23,NOTE);
  if(meta){
    write(meta,x+a+24,y,23,NOTE);
    if(t<2.05)hit('original',x+a+8,y-25,b+18,52,meta,()=>switchLanguage('hero'));
  }
  ctx.restore();
  if(t<2.55){
    ctx.save();ctx.globalAlpha=1-ease(2,2.55,t);heroControls(t);ctx.restore();
  }
}

const globe=makeEarth(),drawing=makePrint();
const sheet=layer(720,596,2);
for(const p of drawing.ink){
  sheet.globalAlpha=p.a;disk(sheet,p.x,p.y-260,p.r,p.c);
}
// Match strips of the visible hemisphere to strips of the finished engraving.
// Spatial ordering keeps the moving ink in neighbourhoods during the handoff.
const depart=7.44;
const angle=t=>69+(t-6)*13.5;
globe.project(angle(depart));
const visible=globe.pts.filter(p=>p.alpha>0);
function order(list,x,y){
  list.sort((a,b)=>a[x]-b[x]);
  for(let i=0;i<18;i++){
    let lo=Math.floor(i*list.length/18),hi=Math.floor((i+1)*list.length/18);
    const band=list.slice(lo,hi).sort((a,b)=>a[y]-b[y]);
    for(let j=0;j<band.length;j++)list[lo+j]=band[j];
  }
  return list;
}
const destinations=order(drawing.ink.slice(),'x','y');
order(visible,'px','py').forEach((p,i)=>{p.end=destinations[Math.floor(i*destinations.length/visible.length)]});
function world(t){
  globe.project(angle(Math.min(t,depart)));
  const entry=ease(4.4,5.52,t),fade=ease(4.38,4.98,t);
  const leaving=t>depart;
  for(const p of globe.pts){
    if(!p.alpha)continue;
    let x=p.px,y=p.py,r=p.r,c=p.ink,a=p.alpha;
    if(entry<1){
      const h=ease(.0+p.delay*.21,.8+p.delay*.2,entry);
      // Pin the first dots to the baselines of shrinking type.
      const u=(x-360)/296,v=(y-720)/296;
      let sx=360+u*485/(1-.28*v*v),sy=640+v*780/(1-.29*u*u);
      const row=Math.round((sy-640)/37.6),ox=360+Math.abs(row%2)*31;
      const col=Math.round((sx-ox)/62);
      sx=ox+col*62+Math.round((sx-ox-col*62)*.71/3.1)*3.1;
      sy=640+row*37.6+Math.round((sy-640-row*37.6)*.5/4)*4;
      const lift=Math.sin(Math.PI*h);
      x=mix(sx,x,h)+lift*(v*62+16*(p.spin-.5));
      y=mix(sy,y,h)-lift*(u*46+12*p.delay);
      a*=fade;c=h>.23+p.spin*.6?c:NUM;
    }else if(leaving){
      const d=p.end;
      if(!d)continue;
      const h=ease(depart+.34*p.delay,8.89+.31*p.spin,t),arc=Math.sin(Math.PI*h);
      x=mix(x,d.x,h)+arc*((p.spin-.5)*28+(p.py-720)*.14);
      y=mix(y,d.y,h)-arc*(23+35*p.delay);
      r=mix(r,d.r,h);a=mix(a,d.a,h)*(1-ease(8.44,9.21,t));
      if(h>.3+.48*p.spin)c=d.c;
    }
    ctx.globalAlpha=a;disk(ctx,x,y,r,c);
  }
  ctx.globalAlpha=1;
  const intro=ease(4.96,5.63,t)*(1-ease(7.29,7.96,t));
  if(intro>0){
    ctx.save();ctx.globalAlpha=intro;
    ctx.translate(0,30*(1-intro)-ease(7.29,7.96,t)*95);
    const parts=['We asked ','28,640',' readers in ','42',' cities'];
    let size=38;
    function measure(){
      return parts.map((s,i)=>{font(ctx,size,sans,i%2?600:400,-.035);return ctx.measureText(s).width});
    }
    let widths=measure(),sum=widths.reduce((a,b)=>a+b);
    if(sum>643){size*=643/sum;widths=measure()}
    let x=(720-widths.reduce((a,b)=>a+b))/2;
    parts.forEach((s,i)=>{write(s,x,226,size,INK,'left',sans,i%2?600:400,-.035);x+=widths[i]});
    write('where they read after dark.',360,226+size*1.19,size,INK,'center',sans,400,-.035);
    write('Their answers traced a route home.',360,226+size*2.65,size,INK,'center',sans,400,-.035);
    arrow(()=>jump(9.8));
    ctx.restore();
  }
}

function paperCard(x,y,w,h){
  ctx.fillStyle=PAPER;ctx.strokeStyle=EDGE;ctx.lineWidth=1.2;
  ctx.beginPath();ctx.roundRect(x,y,w,h,12);ctx.fill();ctx.stroke();
}
function turnPage(n){
  if(n===card)return;
  oldCard=card;card=n;turn=now;lang.card={show:false,start:-1};
}
function cardFace(n,x,y,alpha,live){
  const [q,who,from,other]=cards[n];
  ctx.save();ctx.translate(x,y);ctx.globalAlpha*=alpha;
  paperCard(40,864,640,221);
  const l=live?languageValue('card'):0;
  function quote(s,v){
    ctx.save();ctx.globalAlpha*=v;
    font(ctx,29.5,serif,400,-.018);
    const lines=wrap(ctx,s,575);
    lines.forEach((line,i)=>write(line,i?72:60,907+i*35,29.5,INK,'left',serif,400,-.018,591));
    ctx.restore();return lines.length;
  }
  let count=quote(q,1-l);
  if(l && other)count=mix(count,quote(other,l),l);
  if(from){
    const caption=live && lang.card.show?'Show translation':'Translated from '+from;
    write(caption,72,914+count*35,18,NOTE);
    if(live)hit('translate',58,895+count*35,257,43,caption,()=>switchLanguage('card'));
  }
  write(who,72,1052,18,NOTE);
  if(live && hover){
    write('Full interview',648,1052,18,INK,'right');
    stroke([530,1065,648,1065],INK,1);
  }
  ctx.restore();
}
function stack(t){
  const enter=ease(8.94,9.74,t),p=ease(0,.44,now-turn);
  ctx.save();ctx.globalAlpha*=enter;ctx.translate(0,65*(1-enter));
  paperCard(64,864+20*enter,592,221);
  paperCard(52,864+10*enter,616,221);
  hit('interview',40,864,640,221,'Full interview',showInterview);
  if(p<1)cardFace(oldCard,-73*p,-13*p,1-p,false);
  cardFace(card,(1-p)*28,(1-p)*13,p,true);
  for(let i=0;i<cards.length;i++){
    const x=320+16*i;
    disk(ctx,x,1128,3,i===card?INK:'#989790');
    hit('page'+i,x-8,1108,16,43,'Quote '+(i+1),()=>turnPage(i));
  }
  for(const d of [-1,1]){
    const x=360+d*75;
    chevron(x,1128,d);
    hit('card'+d,x-21,1105,43,47,d===1?'Next quote':'Previous quote',()=>turnPage((card+6+d)%6));
  }
  ctx.restore();
}
function chapter(t){
  const head=ease(7.79,8.66,t),map=ease(8.28,9.28,t);
  ctx.save();ctx.globalAlpha=head;ctx.translate(0,52*(1-head));
  write('01',38,136,49,NUM,'left',sans,300,-.018);
  write('After nine, more people read',40,198,48,INK,'left',sans,400,-.035,642);
  write('at home than in transit.',40,248,48,INK,'left',sans,400,-.035,642);
  ctx.restore();
  ctx.save();ctx.globalAlpha=map;
  ctx.drawImage(sheet.canvas,0,260,720,596);
  ctx.globalAlpha=ease(8.73,9.47,t);
  function label(s,x,y,c,align='left'){
    write(s,x,y,19,c,align,sans,500,-.01);
  }
  label('In transit',46,334,GREEN);label('62%',46,358,GREEN);
  label('At home',672,307,BLUE,'right');label('74%',672,331,BLUE,'right');
  label('21%',48,axisY(21),BLUE);label('14%',671,axisY(14),GREEN,'right');
  write('0%',46,551,16,NUM);
  for(let i=0;i<4;i++)write(HOURS[i],axisX(i),831,18,INK,'center');
  ctx.restore();
  if(t>8.94)stack(t);
  ctx.save();ctx.globalAlpha=ease(9.24,9.94,t);
  write('By ten, nearly three in four readers were at home. Others',40,1184,22,INK,'left',sans,400,-.014,638);
  write('read on the move, in cafés or in late-opening libraries.',40,1216,22,INK,'left',sans,400,-.014,638);
  ctx.restore();
}
const panel=document.querySelector('aside');
let wasPaused=false;
function showInterview(){
  const [s,role,,,answer]=cards[card];
  wasPaused=paused;paused=true;
  panel.querySelector('small').textContent=role;
  const article=panel.querySelector('article');
  article.replaceChildren();
  for(const [question,response] of [['Where do you read after dark?',s],['What makes that time yours?','“'+answer+'”']]){
    let h=document.createElement('h2');h.textContent=question;
    article.append(h,response);
  }
  panel.hidden=false;$('close').focus();
}
$('close').onclick=()=>{panel.hidden=true;paused=wasPaused;hover=false};
function jump(t){
  elapsed=manualOnly?(t===0 ? 0.63 : t>9 ? 10.8 : 6):t;
  paused=manualOnly;hover=false;
}
$('home').onclick=$('overview').onclick=()=>jump(0);
$('analysis').onclick=()=>jump(9.76);
$('explore').onclick=()=>jump(5.85);
$('download').onclick=()=>{
  let data=['Hour,In transit (%),At home (%)',...HOURS.map((h,i)=>[h,TRANSIT[i],HOME[i]].join(','))];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data.join('\n')],{type:'text/csv'}));
  a.download='night-reading-fictional-sample.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),500);
};
window.addEventListener('keydown',e=>{
  if(!panel.hidden){if(e.key==='Escape')$('close').click();return}
  if(!manualOnly && e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();paused=!paused}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const b=actions.get((elapsed>9?'card':'quote')+(e.key==='ArrowRight'?1:-1));
    if(b && b.active)b.click();
  }
});
function paint(t){
  for(const b of actions.values())b.active=false;
  ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);
  const section=t<4.85?'overview':t<7.88?'explore':'analysis';
  if(!$(section).hasAttribute('aria-current')){
    document.querySelector('nav [aria-current]')?.removeAttribute('aria-current');
    $(section).setAttribute('aria-current','page');
  }
  const fade=1-ease(11.5,12,t);
  stage.style.setProperty('--rule',ease(2.05,2.98,t)*fade);
  if(t<5.14)crowd(t);
  if(t>=4.38 && t<9.21)world(t);
  if(t>7.79)chapter(t);
  if(fade<1){
    ctx.globalAlpha=1-fade;ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
  }
  for(const b of actions.values())if(!b.active)b.style.display='none';
}
// Both supplied clocks deliver a final frame at the exact requested time.
// Skip costly intermediate drawing only when a virtual clock is fast-forwarding.
const seekTime=parseFloat(new URLSearchParams(location.search).get('t'));
const seeking=Number.isFinite(seekTime)&&seekTime>=0;
const manualOnly=!seeking && matchMedia('(prefers-reduced-motion: reduce)').matches;
const stopAt=seeking?seekTime:manualOnly?6:0;
// The shared reduced-motion clock freezes at 6s. Keep explicit navigation usable
// by drawing the chosen chapter directly, with no automatic movement.
if(manualOnly){
  stage.addEventListener('click',()=>{
    if(document.documentElement.dataset.reducedMotion!=='frozen')return;
    paused=true;
    turn=lang.hero.start=lang.card.start=-1;
    paint(elapsed);
  });
}
last=performance.now();
function frame(stamp){
  const dt=Math.max(0,stamp-last)/1000;
  last=stamp;now=stamp/1000;
  if(!paused && !hover){
    if(elapsed+dt>=DURATION){
      selected=(selected+1)%voices.length;
      lang.hero={show:false,start:-1};
    }
    elapsed=(elapsed+dt)%DURATION;
  }
  if(now+1e-8>=stopAt){
    if(Math.abs(now-stopAt)<1e-8 && stopAt>0)paused=true;
    paint(elapsed);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
