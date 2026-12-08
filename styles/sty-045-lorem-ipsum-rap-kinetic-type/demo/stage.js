'use strict';

const Concert = (() => {
  const {C,surface,path,stroke,oval,rect,gradient,dots,grain,typeAt,spark,wall,random} = Print;
  const backdrop=surface(820,1400,g=>{
    g.translate(50,50);
    g.drawImage(wall,-64,-210,864,1560);
    // Paper cuttings overlap the lettering left by the previous paste-up.
    const scraps=[
      [-53,405,.25,214,232,'#ee9442','#ad454d'],[547,194,-.35,202,312,'#39979a','#242847'],
      [456,754,.37,187,293,'#ffc853','#cf6543'],[73,641,-.39,186,199,'#e97876','#af4359'],
      [308,540,.61,131,150,'#81b8a0','#427a89'],[639,996,.18,124,211,'#f6bc66','#c57569']
    ];
    const rr=random(521);
    for(const [x,y,a,w,h,color,hatch] of scraps){
      g.save();g.translate(x,y);g.rotate(a);
      const p=new Path2D();p.moveTo(0,0);p.lineTo(w,-8);p.lineTo(w-6,h);
      for(let k=w;k>=0;k-=8)p.lineTo(k,h-rr()*8);
      p.closePath();path(g,p,color);g.clip(p);
      for(let i=-h;i<w+h;i+=4+rr()*2)stroke(g,`M${i} 0 q-32 ${h*.6} -85 ${h}`,hatch,.6+rr()*1.6);
      g.restore();
    }
    path(g,'M-72 -57 L790 -59 782 159 703 193 663 160 603 200 540 179 461 206 388 178 320 193 258 143 205 162 139 147 63 194 -60 187Z','#23192c');
    g.save();g.globalAlpha=.18;g.drawImage(wall,-52,-268,850,476);g.restore();
    path(g,'M-62 15 L365 92 773 -13 772 13 365 108 -62 37Z','#151322');
    stroke(g,'M-60 17 L363 97 778 -8 M-40 99 L357 131 768 69','#80818d',2.6);
    stroke(g,'M-38 53 L356 110 764 22','#564357',8);
    for(let x=-28;x<790;x+=57) stroke(g,`M${x} ${64+.001*(360-Math.abs(x-360))*119} l28 21 25 -14`,'#9b776a',1.8);
    // Stretched ivory letters are actual painted scenery behind the singer.
    g.save(); g.translate(8,253); g.rotate(-.046);
    typeAt(g,'ZOVRA',0,5,714,285,'#5b3244');
    typeAt(g,'ZOVRA',-2,0,714,285,'#fff2d4');
    for(const x of [190,217])path(g,`M${x} -9 l-1 -17 17 -1 1 17Z`,C.cream);
    g.restore();
    for(let i=0;i<950;i++){
      const x=rr()*800-40,y=rr()*909+190;
      if(i%4===0)stroke(g,`M${x} ${y} l${rr()*6} ${-rr()*5}`,'rgba(75,47,64,.46)',.8);
      else rect(g,x,y,rr()*1.6+1,.6+rr()*1.8,'rgba(33,22,42,.35)');
    }
    // Side wings of the stage, with exposed edge catches on the cones.
    for(const [x,y,rotation] of [[-52,552,-.10],[670,578,.09]]){
      g.save();g.translate(x,y);g.rotate(rotation);
      rect(g,0,0,117,440,'#251b31');path(g,'M8 7 L108 4 111 429 13 428Z','#343047','#1c1527',4);
      for(const cy of [94,242,365]){
        oval(g,56,cy,49,55,'#121324');oval(g,55,cy,41,46,'#54536b');
        oval(g,58,cy-1,38,42,'#25304b');oval(g,56,cy,19,21,'#151b31');
        stroke(g,`M19 ${cy-4} q8 -39 49 -33`,'#77a9a7',2);
      }g.restore();
    }
    g.setTransform(1,0,0,1,0,0);grain(g,0,0,820,1400,.91);
  });

  function chain(g,x1,y1,x2,y2,drop,n) {
    for(let i=0;i<=n;i++){
      const a=i/n,x=x1+(x2-x1)*a,y=y1+(y2-y1)*a+drop*Math.sin(Math.PI*a);
      const rot=Math.atan2(y2-y1+drop*Math.PI*Math.cos(Math.PI*a),x2-x1);
      g.save();g.translate(x,y);g.rotate(rot);
      oval(g,.8,1,4.2,2.8,'#422437');oval(g,0,0,4.3,i%2?2.8:2.1,'#daa541');
      oval(g,.1,.35,2.65,1.13,'#4d3040');stroke(g,'M-3 -.3 Q-2 -2 .8 -1.9','#fff0ab',.88);g.restore();
    }
  }
  const figure=surface(720,1180,g=>{
    const skin='#d5774a',light='#efae71',shade='#894453',rim='#ffc77b';
    // Bent knees, jacket hem and overlapping fabric planes.
    path(g,'M276 851 L470 833 488 923 465 997 490 1128 413 1143 359 977 328 1030 287 1153 201 1139 228 982Z','#1c192b','#221426',5);
    path(g,'M266 892 L312 909 261 1002 238 1107 224 1105 239 977Z','#35445c');
    path(g,'M357 911 L421 942 399 967 439 1051 411 1030 366 963 325 1004Z','#383449');
    stroke(g,'M251 1006 L231 1102 M431 1023 L467 1115','#ab6676',3);
    const jacket=new Path2D('M337 500 Q310 510 274 528 L224 550 Q203 566 190 617 L185 694 218 716 243 691 233 762 219 858 239 895 Q292 915 360 899 Q426 903 479 873 L490 826 508 839 Q547 831 556 781 L542 679 523 597 Q516 553 482 542 L431 520 407 496Z');
    path(g,jacket,'#221d30','#181321',6);
    g.save();g.clip(jacket);
    path(g,'M230 540 L321 506 347 536 316 637 285 767 299 894 241 903 234 818 257 696 234 627 202 657Z','#35445a');
    path(g,'M219 569 L284 532 304 532 244 581 217 638 200 653Z','#54888c');
    path(g,'M275 578 L314 543 289 610 307 596 278 678 271 737 244 836 253 701Z','#20243d');
    path(g,'M312 546 L345 514 411 503 451 545 426 681 437 786 419 885 296 892 303 799 292 746Z','#181725');
    path(g,'M343 543 L373 561 404 545 426 541 407 593 376 605 339 587 324 574Z','#393246');
    path(g,'M325 744 L384 777 413 755 396 789 424 799 381 816 346 793 315 788Z','#302a3e');
    path(g,'M464 537 Q504 536 519 593 L539 702 521 723 492 648 485 622 464 657 470 805 445 875 415 899 434 789 418 694Z','#3d2c45');
    path(g,'M481 543 Q516 545 533 640 L516 613 500 580 475 570Z','#ae5960');
    path(g,'M464 570 L445 678 447 745 437 794 438 725 429 692 443 600Z','#605069');
    path(g,'M246 711 L239 783 225 838 253 803 264 753Z','#655273');
    path(g,'M235 862 Q285 888 308 865 L331 880 409 868 447 843 426 878 372 899 251 897Z','#4b3e4b');
    dots(g,190,571,125,332,4,'#111426',(u,v)=>Math.sin(Math.PI*u)*(.45+.43*v),-.18);
    dots(g,423,577,127,237,3.8,'#1e162a',(u,v)=>u*.94,.13);
    stroke(g,'M337 533 Q301 642 296 730 L288 870','#af9b87',2.7);
    stroke(g,'M260 725 L249 775 M251 739 L243 779 M466 606 L479 577','#c38171',2.5);
    for(let i=0;i<62;i++){
      const y=578+i*4.4;
      rect(g,320-(y-578)*.119,y,3,1.4,'#988681');
    }
    grain(g,150,481,421,440,1.3);g.restore();
    // Neck and the original three-quarter face, built in shadow / midtone /
    // reflected light. The nose points towards the microphone on the left.
    path(g,'M359 453 L420 436 Q407 488 448 519 Q441 545 406 559 Q373 561 353 539 L365 491Z',skin,C.ink,4.4);
    path(g,'M362 471 L415 447 410 492 424 510 392 542 371 532 377 505Z','#63354b');
    path(g,'M426 501 L443 518 Q434 536 414 542Z','#ed9c64');
    path(g,'M341 393 Q368 351 414 373 Q455 389 446 439 Q440 461 419 477 L403 501 Q385 518 364 512 L346 506 338 491 321 484 322 470 313 465 Q306 461 312 453 L325 431Z',skin,C.ink,4);
    path(g,'M332 402 L362 387 409 385 387 411 359 427 349 445 326 450 335 427Z',light);
    path(g,'M391 405 L425 396 442 419 425 456 406 462 391 497 369 510 352 504 370 487 376 458 365 445Z',shade);
    path(g,'M328 438 L345 429 331 455 338 463 321 470 311 462Z',rim);
    path(g,'M341 465 L354 466 367 457 360 468 347 475 327 476Z','#7a3641');
    path(g,'M325 474 Q338 473 346 469 L361 468 Q352 487 334 487 L324 483Z','#271627');
    path(g,'M326 476 L354 471 346 477 332 480Z','#f9d5a9');
    path(g,'M336 489 L351 482 345 491 338 493Z','#f6a16a');
    path(g,'M348 499 Q368 504 384 480 L398 463 399 480 Q386 505 368 511 L351 508Z','#422c3c');
    oval(g,416,440,14,20,skin,.37);
    path(g,'M412 434 Q427 417 427 433 Q428 444 417 451 L414 447 Q422 441 421 435 Q416 435 412 442Z','#763549');
    oval(g,415,456,3.5,4.4,C.yellow);oval(g,414.6,455,1.5,1.6,C.cream);
    dots(g,367,461,34,40,2.7,'rgba(62,30,49,.7)',(u,v)=>Math.sin(Math.PI*u)*v,.22);
    // Curled hair escapes from the dark knit cap.
    path(g,'M398 398 Q424 384 441 403 Q457 408 452 428 Q461 443 444 448 Q452 465 435 467 Q434 480 419 475 L410 466 422 458 431 444 429 426 410 436Z','#211927');
    stroke(g,'M434 416 Q450 410 444 425 M435 447 Q449 453 437 458','#554056',2.4);
    path(g,'M321 411 Q319 380 339 354 Q355 330 390 333 Q428 335 443 363 Q456 382 449 413 L431 423 408 409 379 401 348 414Z','#293248',C.ink,4.5);
    path(g,'M326 391 Q330 355 360 341 Q382 329 397 339 Q368 342 356 361 Q342 381 343 391Z','#54747c');
    path(g,'M364 338 Q392 327 415 345 Q433 358 440 385 L422 379 Q406 347 381 344Z','#454359');
    for(let i=0;i<12;i++)stroke(g,`M${330+i*9} ${388-8*Math.sin(i/11*Math.PI)} Q${337+i*7} 352 ${363+i*4} 340`,'#181b2b',1.45);
    path(g,'M315 397 Q358 375 399 378 Q432 382 452 396 L452 416 437 423 Q401 397 368 404 L324 419 315 414Z','#2d2639','#201725',3);
    for(let i=0;i<32;i++){
      const x=320+i*4.1,y=396-12*Math.sin(i/31*Math.PI);
      stroke(g,`M${x} ${y+1} l-2 13`,i%3?'#52465c':'#77616c',1.4);
    }
    stroke(g,'M321 396 Q352 380 383 381','#e3a86a',2.8);
    // One swept lens, with a notch at the nose and a brass temple.
    path(g,'M316 421 Q347 406 385 406 L406 411 401 421 380 421 Q371 443 352 447 Q340 448 336 435 L330 437 325 444 315 438Z','#211c31','#d5aa72',3.2);
    path(g,'M343 423 L367 414 350 431Z','#5b6980');
    path(g,'M374 412 L384 411 367 430Z','#9ab1af');
    stroke(g,'M404 416 L422 418','#fed48f',3);
    chain(g,344,526,437,521,122,53);chain(g,350,532,431,529,91,43);
    path(g,'M376 642 L394 640 397 658 380 664Z','#986428',C.ink,2);
    path(g,'M377 641 L393 638 395 654 379 659Z','#e9bd57','#ffdb82',2);
    typeAt(g,'K',381,642,10,13,'#654121');
    // Raised sleeve, cuff and fingers wrapped around the microphone barrel.
    path(g,'M303 528 Q286 513 260 521 Q234 529 211 565 Q182 584 156 552 Q141 529 159 503 L243 423 275 447 239 506 267 486 294 500Z','#24253c',C.ink,5);
    path(g,'M159 513 L241 429 257 438 229 462 225 481 181 524 171 549 158 534Z','#4a6072');
    path(g,'M185 543 L214 507 239 492 220 519 234 517 211 541Z','#655268');
    stroke(g,'M164 524 L191 490 235 445','#ffa86d',3);
    path(g,'M232 428 L248 407 281 436 271 456Z','#312137','#edb56e',3.3);
    path(g,'M238 421 L244 414 277 442 272 449Z','#bf624e');
    path(g,'M244 409 Q242 398 251 389 L270 376 Q281 374 287 382 L302 399 Q314 410 307 422 L292 444 276 452Z',skin,C.ink,3.6);
    path(g,'M250 402 L272 383 287 385 283 396 260 413Z',light);
    // A tapered microphone in perspective. Its mesh has two crossing rulings.
    g.save();g.translate(236,384);g.rotate(.675);
    path(g,'M0 -8 L85 -11 108 -9 109 10 84 12 0 7 Q-6 0 0 -8Z','#392e40',C.ink,3.8);
    path(g,'M3 -6 L85 -9 77 -4 2 -3Z','#a69c9e');
    path(g,'M76 -12 L92 -12 93 11 78 12Z','#a66d58');
    oval(g,109,0,24,19,'#211b2b');oval(g,109,-1,21,16,'#777888');
    g.save();const grille=new Path2D();grille.ellipse(109,-1,21,16,0,0,Math.PI*2);g.clip(grille);
    for(let i=67;i<146;i+=4){
      stroke(g,`M${i} -20 l25 40 M${i} 18 l24 -37`,'#312b3d',1.45);
    }
    stroke(g,'M93 -10 Q108 -21 121 -11','#f7d5a7',2.7);g.restore();g.restore();
    for(const [x,y,w] of [[272,387,17],[282,392,18],[290,398,18],[295,406,14]]){
      path(g,`M${x} ${y} q5 -8 10 -3 l7 10 q2 6 -2 9 q-3 2 -6 -3 l-5 -7 -5 7 q-8 3 -6 -4Z`,light,'#794247',1.9);
      stroke(g,`M${x+4} ${y+1} l${w*.30} -3`,rim,1.9);
    }
    path(g,'M285 427 Q298 408 306 411 Q310 413 307 419 L298 436 290 442Z',skin,'#733c45',2);
    // The other sleeve ends behind the foreshortened signet hand.
    path(g,'M499 598 Q522 599 533 634 L552 744 Q558 776 532 799 Q511 814 484 803 L435 762 457 710 480 721 480 662Z','#272338',C.ink,4.6);
    path(g,'M507 613 Q524 623 528 656 L541 746 519 728 510 688 500 671Z','#55435b');
    path(g,'M479 732 L514 755 539 748 528 775 500 780 463 756Z','#423849');
    stroke(g,'M528 649 L542 725 M508 781 L529 773','#a96963',3.2);
    path(g,'M449 709 L477 701 494 745 474 766 445 758Z','#43303e','#dca15a',4);
  });

  const hand=surface(140,140,g=>{
    g.translate(-375,-660);
    path(g,'M470 718 Q471 729 481 738 L465 760 446 759 430 748 404 743 Q392 740 395 730 Q382 724 389 716 Q378 707 388 699 L410 680 Q417 674 426 680 L442 690 448 675 Q455 664 464 670 L475 682 Q480 693 472 703Z','#cd7951',C.ink,4);
    path(g,'M453 674 Q459 671 464 678 L466 690 453 705 445 698Z','#ffc386');
    path(g,'M392 700 L410 684 Q420 679 427 686 L439 702 423 710 410 698 396 709Z','#efa06b');
    path(g,'M390 716 L405 705 418 716 437 719 430 730 411 725 398 728Z','#e69b6a');
    path(g,'M398 732 L416 728 430 736 443 731 439 741 426 746 410 739Z','#a55b4e');
    path(g,'M443 721 L461 708 466 699 468 720 459 741 471 741 458 751 441 745Z','#8c4350');
    // A carved word rises out of the gold bezel, with three distinct faces.
    g.save();g.translate(397,691);g.rotate(-.25);
    path(g,'M0 3 L11 0 19 23 16 31 5 33 -3 26Z','#a46c27','#583a32',2.4);
    path(g,'M-6 -1 L31 -2 38 5 36 25 1 27 -6 20Z','#c98d35','#49302d',2.8);
    path(g,'M-5 -3 L30 -4 34 1 32 19 -1 21 -5 14Z','#ffe19a','#fff0b7',1.6);
    typeAt(g,'ZO',-2,1,32,15,'#784b27');typeAt(g,'ZO',-3,-.8,32,15,'#de9d36');
    stroke(g,'M-3 -2 L28 -3','#fff6dc',2);g.restore();
    path(g,'M423 721 L434 712 440 715 433 727 427 730Z','#efbe5a','#674529',1.6);
  });

  // Shoulder, hair and a single raised arm are individual paper silhouettes.
  const palms=[
    'M-14 18 L-27 -2 Q-37 -12 -33 -17 Q-29 -19 -24 -13 L-14 -5 -20 -35 Q-21 -41 -17 -42 Q-13 -43 -11 -37 L-4 -15 -4 -49 Q-3 -55 1 -54 Q5 -54 5 -48 L8 -16 14 -44 Q16 -50 20 -48 Q24 -47 22 -40 L18 -10 28 -30 Q31 -35 35 -32 Q38 -30 34 -24 L24 -1 Q23 8 12 21 L10 41 -16 38Z',
    'M-15 24 L-22 4 -23 -14 Q-22 -21 -15 -19 L-10 -15 -6 -22 1 -23 2 -55 Q2 -62 7 -63 Q13 -63 12 -53 L12 -16 21 -18 Q28 -17 24 -7 L17 8 12 19 13 39 -16 38Z',
    'M-16 19 L-24 5 -24 -12 Q-23 -18 -18 -16 L-9 -8 -19 -43 Q-20 -49 -16 -51 Q-11 -53 -8 -43 L2 -19 10 -53 Q12 -60 16 -57 Q20 -56 17 -45 L13 -17 21 -20 Q26 -19 24 -13 L22 -6 Q28 -8 28 -2 Q28 7 15 20 L14 38 -16 37Z'
  ];
  function makeArm(index,accent) {
    return surface(130,405,g=>{
      g.translate(65,79);g.rotate((index%3-1)*.05);
      const palm=new Path2D(palms[index%3]);
      path(g,palm,'#211624',accent,1.8);
      path(g,'M-15 20 L11 22 18 112 34 202 42 315 -62 315 -43 194 -30 98Z','#211825',accent,2.2);
      path(g,'M-19 52 L17 55 20 70 -24 68Z',index%2?'#c55746':'#426c7c');
      path(g,'M-20 48 L14 51 15 54 -21 51Z','#f4c780');
      path(g,'M-26 80 L14 85 25 146 11 123 -11 119 -24 184 -43 211Z','#362b40');
      g.save();g.clip(new Path2D('M-25 79 L15 83 30 204 -45 240Z'));
      dots(g,-38,89,65,143,3.3,'#716071',(u,v)=>.78*Math.sin(Math.PI*u)*(1-v),.08);
      g.restore();
      stroke(g,'M-12 -3 Q-2 -8 6 -3 M-12 6 Q0 1 10 -1',index%2?'#76464d':'#55425e',1.5);
    });
  }
  const arms=[makeArm(0,'#e9b66c'),makeArm(1,'#a56f86'),makeArm(2,'#97b7b0')];
  function headStyle(i) {
    const lit=[C.teal,'#a65a62','#b58744','#605579'][i];
    return surface(164,175,g=>{
      g.translate(81,0);
      path(g,'M-80 177 Q-76 136 -45 128 L-23 116 -22 96 Q-44 81 -39 50 Q-45 14 -12 9 Q13 -2 33 19 Q50 38 40 67 L32 88 20 102 24 119 56 130 Q77 138 86 175Z','#211a2b','#161321',2);
      path(g,'M-39 55 Q-43 19 -15 11 Q-1 4 17 11 Q-18 13 -25 38 L-29 60Z',lit);
      path(g,'M23 98 L36 72 41 68 35 94 22 112 23 119 11 116Z',lit);
      path(g,'M-72 152 L-45 132 -24 127 -44 147 -39 166 -55 154Z',lit);
      if(i%2===0){
        path(g,'M-43 32 Q-39 3 -4 1 Q26 0 39 20 L43 43 61 49 57 55 24 49 -43 50Z',lit,C.ink,2);
        stroke(g,'M-36 43 Q-8 34 39 42','#d8a68a',2);
      }else{
        for(let j=0;j<9;j++)oval(g,-32+j*8,24-9*Math.sin(j/8*Math.PI),9,13,'#231d31',j*.4);
        stroke(g,'M-32 20 Q-20 4 -7 9',lit,2.6);
      }
      dots(g,-26,127,72,55,3.2,'#746074',(u,v)=>.55*Math.sin(Math.PI*u)*(1-v),.17);
    });
  }
  const heads=[0,1,2,3].map(headStyle);
  function audience(g,t,b,near) {
    const n=near?8:15;
    if(near)rect(g,-90,1265,920,100,'#211a2b');
    for(let i=0;i<n;i++){
      const x=near?-45+117*i:-43+57*i;
      const y=(near?1084:914)+Math.sin(i*4.9)*39+Math.sin(t*3.2+i*2.7)*(near?10:6)-b*(i%3+1)*2;
      const s=(near?1.26:.64)+(i%3)*.073;
      g.save();g.translate(x+Math.sin(t*2+i*1.8)*5,y);g.rotate(Math.sin(i*2.1+t*2)*.055);
      g.scale(i%2?-s:s,s);
      rect(g,-78,172,159,170,'#211a2b');
      g.drawImage(heads[i%4],-82,0);g.restore();
    }
    const placements=near?
      [[49,783,1.38,.22,0],[230,1020,.83,-.38,1],[626,941,1.23,-.3,2],[737,691,1.16,-.22,0]]:
      [[6,823,.7,.28,1],[107,906,.58,-.23,2],[178,817,.69,.41,0],[376,950,.62,-.13,2],[563,859,.73,-.36,1],[671,793,.64,-.21,0]];
    for(const [i,[x,y,s,a,k]] of placements.entries()){
      g.save();g.translate(x,y+145*s);g.rotate(a+.066*Math.sin(t*3.1+i*1.9)+.037*b);
      g.scale(s,s);g.drawImage(arms[k],-65,-224-b*7);g.restore();
    }
  }
  const lamps=[[-19,121,-.43,C.pink],[155,111,-.26,C.yellow],[355,147,.08,C.ice],[573,101,.25,C.orange],[736,99,.40,C.teal]];
  function lights(g,t,beat) {
    lamps.forEach(([x,y,angle,color],i)=>{
      g.save();g.translate(x,y);g.rotate(angle+.14*Math.sin(t*1.9+i*1.2));
      const cone=new Path2D('M-11 3 L-105 498 107 496 13 3Z');
      g.globalAlpha=.18+.06*beat;
      path(g,cone,gradient(g,0,4,0,502,[[0,color],[.78,color],[1,'rgba(255,235,180,0)']]));
      g.globalAlpha=.45;stroke(g,'M-11 4 L-89 428',color,1.2);
      g.restore();
      g.save();g.translate(x,y);g.rotate(angle);
      path(g,'M-21 -21 L13 -24 19 -4 12 7 -16 5 -23 -5Z','#191724','#a09386',1.4);
      oval(g,0,2,14.7,8.8,color);oval(g,0,3,11,6.6,'#fff0c8');g.restore();
    });
  }
  function draw(g,t,beat) {
    const a=t-8.8, scale=1.015+.10*Math.min(1,a/3.4)+.018*Math.sin(a*1.25)+.027*beat;
    g.save();g.translate(360,637);g.scale(scale,scale);
    g.translate(-360+4*Math.sin(a*2),-637+beat*3);
    g.drawImage(backdrop,-50,-50);lights(g,a,beat);
    audience(g,a,beat,false);
    g.save();g.translate(350,930);
    g.rotate(.018*Math.sin(a*4.12)+.008*beat);
    g.translate(-350+3.6*Math.sin(a*2.8),-930-9*beat);
    g.drawImage(figure,0,0);
    g.save();g.translate(470,738);g.rotate(.052*Math.sin(a*5.5)-beat*.054);
    g.scale(1.12+beat*.15,1.12+beat*.15);g.translate(-470,-738);
    g.drawImage(hand,375,660);
    if(beat>.55)spark(g,411,686,(beat-.55)*1.8,'#fff0b8');
    g.restore();g.restore();
    audience(g,a,beat,true);
    g.restore();
  }
  return {draw};
})();
