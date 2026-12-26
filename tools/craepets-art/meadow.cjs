// Rebuild the adoption scenery with node tools/craepets-art/meadow.cjs
// (playwright-core, CHROME set to a local Chromium). Only the finished
// paintings ship to the browser. The stump moves with the pet on resize.
const { chromium } = require("playwright-core");
const path = require("node:path"), fs = require("node:fs");

function paint({stump,season}) {
  const ice=season==="winter", fall=season==="autumn", buds=season==="spring";
  const canvas = document.createElement("canvas");
  const w = stump ? 620 : 1600, h = stump ? 340 : 1000;
  const res = stump ? 2 : 1.6;
  canvas.width = w * res;
  canvas.height = h * res;
  const c = canvas.getContext("2d");
  c.scale(res, res);
  let seed = 924;
  function rnd(a = 0, b = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return a + (b-a) * seed / 4294967296;
  }
  const pick = a => a[Math.floor(rnd(0,a.length))];
  const {sin, cos, PI, sqrt, abs} = Math;
  function gradient(grad, colors) {
    colors.forEach((color,i) => grad.addColorStop(i/(colors.length-1),color));
    return grad;
  }
  const sky = (a,b,...colors) => gradient(c.createLinearGradient(0,a,0,b),colors);
  const round = (x,y,r,...colors) => gradient(c.createRadialGradient(x,y,0,x,y,r),colors);
  function dot(x,y,rx,ry,col,angle=0) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,angle,0,PI*2);
    c.fillStyle=col; c.fill();
  }
  function path(d,color,l=0) {
    const p = new Path2D(d);
    if(l) {c.strokeStyle=color; c.lineWidth=l; c.stroke(p);}
    else {c.fillStyle=color; c.fill(p);}
  }
  function at(x,y,s,draw,angle=0) {
    c.save(); c.translate(x,y); c.scale(s,s); c.rotate(angle); draw(); c.restore();
  }
  function glow(x,y,r,color) {
    dot(x,y,r,r,round(x,y,r,color,color.slice(0,7)+"00"));
  }
  // Feathered crowns of leaves, lit along their top edges.
  const oak = ice ? ["#254878","#4d88ac","#7dbbd9","#a8e3ed","#efffff"]
    : fall ? ["#752942","#b33f27","#e56820","#ffa333","#ffe169"]
    : buds ? ["#833168","#bf507b","#f87e99","#ffb4cb","#fff2de"]
    : ["#0b4953","#10745b","#439e45","#96ca35","#e6ee67"];
  const green = ice ? ["#134565","#20687a","#328a93","#87c8d6","#fffbe9"]
    : fall ? ["#943835","#c75425","#ff8f24","#ffc939","#fff26d"]
    : ["#185151","#329147","#83bd30","#c3df42","#f9f481"];
  const distant = ice ? ["#386496","#75accc","#c0dbef","#dffaff","#ffffff"]
    : fall ? ["#814048","#c45129","#ee8731","#ffbc49","#ffe697"]
    : ["#388585","#53a976","#85cc67","#b8e36a","#f2f28b"];
  function crown(x,y,r,p=oak) {
    dot(x,y,r*.98,r*.73,sky(y-r*.76,y+r*.55,p[3],p[1],p[0]));
    for (let i=0;i<45;i++) {
      const t=rnd(0,PI*2), u=rnd(.5,1), a=x+r*cos(t)*u, b=y+r*sin(t)*u*.73, v=r*rnd(.09,.26);
      const k=b<y-r*.33 ? 2 : b<y ? 1 : 0;
      dot(a,b,v,v*.84,sky(b-v,b+v,p[k+1],p[k]));
    }
    for (let i=0;i<175;i++) {
      const t=rnd(0,PI*2), u=sqrt(rnd()), a=x+r*cos(t)*u, b=y+r*sin(t)*u*.86;
      const k=Math.floor(Math.max(0,Math.min(4,1.65+(y-b)/r*2.7+rnd(-.85,.85))));
      for(let j=0;j<3;j++)dot(a+r*rnd(-.06,.06),b+r*rnd(-.06,.06),r*rnd(.028,.089),r*rnd(.015,.044),p[k]+"bc",rnd(-1,1));
    }
  }
  function pine(x,y,h,color,light) {
    at(x,y,h/100,()=>{
      path("M-2 0L0 -95L2 0Z",color);
      for(let i=0;i<6;i++){
        const f=1-i*.114;
        at(0,-7-i*14,f,()=>{
          path("M0 -44Q7 -16 21 0L11 -3L14 2L0 0L-14 3L-11 -3L-20 0Q-6 -19 0 -44",color);
          path("M0 -44Q7 -16 21 0L5 -11L8 -4L0 -13L-4 -8Z",light);
          if(ice&&h>36)path("M0 -46Q6 -22 19 -5L10 -9L6 -5L0 -14L-7 -7L-10 -11L-18 -6Q-4 -28 0 -46",sky(-39,0,"#fffefa","#c0e3fd"));
        });
      }
    });
  }
  function cloud(x,y,r) {
    at(x,y,r,()=>{
      const fill=sky(-70,10,"#fffce6","#fffcf4","#d7f2f7","#c4f3fa00");
      for(let j=0;j<24;j++) {
        const a=rnd(-145,145), b=rnd(13,57)*(1-abs(a)/230);
        dot(a,-b*.42,b*1.5,b,fill);
      }
      for(let j=0;j<12;j++)dot(rnd(-190,190),rnd(-10,12),rnd(12,65),rnd(1,5),"#ffffff75");
    });
  }
  function falls(x,y,width,length) {
    at(x,y,1,()=>{
      c.scale(width/70,length/160);
      path("M-20 0Q-42 18 -41 162H47Q41 25 24 0Z",sky(0,160,"#f9ffef","#66ecf9","#62c6ed","#dbfff8"));
      for(let i=0;i<36;i++){
        let t=rnd(-1,1);
        path('M'+t*21+' 0 Q'+t*37+' 10 '+t*41+' '+rnd(21,165),'#ffffff88',rnd(.6,3.2));
      }
      for(let i=0;i<38;i++)dot(rnd(-60,60),rnd(139,168),rnd(3,19),rnd(2,14),"#eaffffca");
    });
  }
  function cliff(x,y,r,length) {
    for(let i=-10;i<=10;i++) {
      const t=i*.096, a=x+t*r,b=y+r*(.09*t*t+rnd(-.035,.07)),v=r*rnd(.055,.12);
      const d=length*(1-abs(t)*.76)*rnd(.62,1.27);
      at(a,b,1,()=>{
        c.scale(v,d);
        path("M-1 0L1 0L.87 .7L.25 1L-.48 .9L-1.1 .55Z",sky(0,1,"#445574","#5c80a2","#a0cfcd"));
        path("M-.7 0L1 0L.87 .7L.25 1L-.23 .44Z",sky(0,1,"#6f6884","#a6acc0","#c5dbd6"));
      });
    }
    dot(x,y,r*1.06,r*.163,sky(y-r*.14,y+r*.18,"#deef68","#8fce48","#30926e"));
    for(let i=0;i<70;i++){
      const t=rnd(-1,1);
      dot(x+t*r,y+r*(.145-.11*t*t),rnd(.01,.058)*r,rnd(.02,.13)*r,pick(["#24886b","#51ae4a","#65b744"]));
    }
  }
  function windmill(x,y,s) {
    at(x,y,s,()=>{
      path("M-19 0L-11 -61H11L19 0Z",gradient(c.createLinearGradient(-18,0,17,0),["#916475","#ffe6b6","#ffffea"]));
      path("M-19 -58Q-15 -74 0 -87Q13 -77 19 -58Z",sky(-84,-57,"#ffc063","#f56742","#af3940"));
      path("M-6 -1V-14A6 6 0 0 1 6 -14V-1","#523556");
      at(0,-57,1,()=>{
        for(let i=0;i<4;i++){
          path("M0 0V-55","#975050",3);
          path("M1 -14V-55H13L10 -17Z","#fff3d8");
          path("M1 -52H12 M1 -48H12","#e7854b",2);
          c.rotate(PI/2);
        }
        dot(0,0,6,6,"#954351");
        dot(1,-1,3,3,"#ffbf5f");
      },.55);
    });
  }
  function valley() {
    c.fillStyle=sky(0,560,"#349ce8","#5dd0f7","#9febfa","#fff5ca"); c.fillRect(0,0,w,h);
    glow(525,310,450,"#ffffd4d9");
    for(let i=0;i<12;i++)cloud(rnd(0,w),rnd(200,389),rnd(.45,1.25));
    cloud(195,210,.87); cloud(856,267,1.2); cloud(1220,170,.77);
    for(let i=0;i<6;i++) {
      c.beginPath(); c.arc(645,690,540-i*10,PI,2*PI);
      c.strokeStyle=["#ff80973d","#ffbe6c42","#fff6694d","#9efe9b40","#88e8ff54","#dbb1ff40"][i];
      c.lineWidth=11; c.stroke();
    }
    for(let j=0;j<2;j++)for(let x=-70;x<=1800;x+=rnd(60,180)){
      const top=rnd(241,365)+j*100;
      at(x,top,rnd(.8,1.2),()=>{
        path("M-210 390L-127 201L-64 126L-40 54L-17 30L-4 2Q3 -5 11 6L70 102L97 124L113 170L300 390Z",sky(0,270,j?"#629fc1":"#829ad4","#b0e9ed"));
        path("M0 0L21 92L14 89L52 154L43 150L139 274L300 390L113 170L97 124L70 102L11 6Z",sky(0,240,"#fde5cc","#cae5ee","#b1eced"));
        if(!j)path("M-50 86L-40 54L-17 30L-4 2Q3 -5 11 6L58 83L31 64L36 78L3 40L-6 68L-10 48Z","#fff9ed");
      });
    }
    cloud(530,411,1.3); cloud(1000,404,1.3);
    for(let j=0;j<3;j++){
      for(let x=-60;x<w+120;x+=3){
        const y=470+sin(x*.011+j*1.8)*28+j*30+cos(x*.021)*13;
        c.fillStyle=["#69b4c2","#55afac","#47a09a"][j]; c.fillRect(x,y,4,220);
        pine(x,y+3,rnd(10,36),c.fillStyle,"#eaffe333");
      }
    }
    c.fillStyle=sky(535,780,"#d6fbee","#4cdedb","#18aec9","#317bb1");c.fillRect(0,535,w,h);
    for(let i=0;i<800;i++){
      const x=rnd(0,w),y=rnd(535,754);
      dot(x,y,rnd(1,61),rnd(.2,2.1),pick(["#caffff77","#188bb737","#ffffff7d"]));
    }
    // The windmill rides a floating outcrop over the falls.
    cliff(711,244,74,53);
    [654,672,687,747,767].forEach(x=>pine(x,239,rnd(25,65),"#398880","#78c362"));
    windmill(717,239,.93);
    for(let x=641;x<788;x+=8)crown(x,244,rnd(5,14),distant);
    cliff(215,305,54,38);
    for(let x=182;x<=248;x+=14)pine(x,304,rnd(30,66),"#468799","#75bb92");
    for(let x=162;x<269;x+=7)crown(x,305,rnd(5,12),distant);
    for(let i=0;i<6;i++){
      const x=393+i*17;
      at(x,215+sin(i*1.1)*13,rnd(.5,1.2),()=>path("M-8 -2Q-3 -3 0 1Q3 -3 8 -3Q4 -2 0 4Q-3 0 -8 -2","#38659c"));
    }
    for(let j=0;j<2;j++) {
      c.save();
      if(j){ c.translate(1680,60);c.scale(-1.14,1);}
      cliff(30,412,267,402);
      for(let x=0;x<295;x+=7)pine(x,410,rnd(34,108),"#247578","#4da46c");
      for(let x=-10;x<306;x+=19)crown(x,416,rnd(15,32),distant);
      falls(233,431,62,178);
      falls(173,445,24,140);
      for(let x=-20;x<200;x+=25)crown(x,602,rnd(31,56));
      for(let x=0;x<120;x+=17)pine(x,590,rnd(119,210),"#075566","#378772");
      c.restore();
    }
    glow(475,453,350,"#fffee487");
  }
  function leaf(x,y,s,angle,lite) {
    at(x,y,s,()=>{
      const colors=ice ? (lite?["#fffefa","#d0f5fb","#52a3ba"]:["#d4eeff","#54b4bf","#214c73"])
        : fall ? (lite?["#ffe35c","#ff9f1a","#d6491c"]:["#ffb13e","#c73b29","#65213b"])
        : lite?["#deef56","#76c133","#23954e"]:["#81ce45","#23975a","#0c4e55"];
      path("M0 0Q-17 -17 0 -43Q17 -16 0 0",sky(-42,0,...colors));
      path("M0 -41Q16 -16 0 0L2 -16Z","#003b632e");
      path("M0 -36Q-3 -14 0 0","#ffff914f",1.35);
    },angle);
  }
  function bloom(x,y,r,pink) {
    if(ice) {
      if(pink&&r>5)dot(x,y,r*.54,r*.54,round(x-r*.14,y-r*.17,r*.6,"#fff7d9","#ff4652","#82083e"));
      else dot(x,y,r,r*.45,"#fffdf4df",rnd(-.14,.14));
      return;
    }
    if(fall){leaf(x,y,r*.04,rnd(-2,2),pink);return;}
    const tone=pink?"#ec4177":"#fffefa";
    dot(x+1,y+4,r,r*.77,"#33434b4d");
    at(x,y,r/10,()=>{
      c.scale(1,.8);
      for(let i=0;i<5;i++){
        dot(0,-5.5,4.5,6.4,sky(-12,0,pink?"#ffb4be":"#ffffff",tone,pink?"#bc3761":"#ffcf83"));
        c.rotate(PI*.4);
      }
      dot(0,0,4.6,4.6,"#d47614");
      dot(0,-1,4.2,3.5,"#ffbd22");
      dot(-.8,-2,2,1.4,"#fff697");
    },rnd(-.6,.6));
  }
  function mushroom(x,y,s) {
    at(x,y,s,()=>{
      dot(0,0,25,8,"#16363788");
      path("M-9 -43Q-19 -15 -13 -3Q1 6 16 -3Q21 -13 8 -43Z",sky(-43,0,"#a65431","#f8c789","#fff2bf","#d98450"));
      dot(0,-43,37,11,"#f9d793");
      path("M-38 -43C-35 -62 -21 -86 0 -85Q25 -85 38 -43Q35 -30 0 -36Q-29 -38 -38 -43",round(10,-78,52,"#ffbd40","#ff6034","#cb2340","#7f2841"));
      for(const [a,b,r,t] of [[-24,-58,6,-.8],[-10,-77,7,-.46],[13,-66,10,.22],[29,-49,4,.95],[-4,-47,4,0]]) dot(a,b,r,r*.72,"#fff3ce",t);
      dot(4,-80,9,2,"#fffabd9e",.17);
    },rnd(-.36,.36));
  }
  function grass(x,y,s,lite) {
    if(ice){dot(x,y,14*s,2*s,"#fffdf9ab");return;}
    for(let i=0;i<7;i++){
      at(x,y,s*rnd(.3,1),()=>{
        path("M0 0Q-3 -10 -1 -24Q4 -11 2 0",fall?pick(green):lite?pick(["#fff577","#dbef51","#b0dc34","#89bb23"]):pick(["#358b46","#186b4e","#67b731","#a2d634"]));
      },rnd(-1.3,1.3));
    }
  }
  function tuft(x,y,s,lite) {
    for(let j=-3;j<=3;j++)leaf(x+rnd(-9,9),y,s*rnd(.65,1.2),j*.46+rnd(-.15,.15),lite);
  }
  function grove() {
    // The two boughs that shelter the clearing.
    for(let j=0;j<2;j++){
      c.save();
      if(j){c.translate(w,-25);c.scale(-1.1,1);}
      if(ice){
        // Winter reveals a branching crown. Snow sits on the upper edges of
        // the limbs while the lower bark catches light reflected off the snow.
        path("M-48 770C30 586 -25 425 33 271L44 110L72 -70L140 -25L92 79L78 213Q179 152 229 110L252 -10L267 -4L250 96L441 -22L478 -11L257 129L196 167L328 150L404 86L400 101L354 146L424 139L340 162L170 191Q0 265 14 574L13 745Z",sky(0,610,"#372445","#744655","#4c3c61"));
        path("M85 224L231 113L253 13L237 116L347 52L250 123Q150 174 85 224M188 166L394 143L341 156L171 181", "#fffdfa");
        path("M34 258Q89 232 181 184L133 214Q50 256 26 372M-5 493Q-8 420 29 314L23 399Z","#ca8059");
        function twig(x,y,length,a,depth){
          const dx=length*cos(a),dy=length*sin(a);
          const stick="M"+x+" "+y+"q"+dx*.6+" "+dy*.36+" "+dx+" "+dy;
          path(stick,"#5f4054",depth*depth*.58+.8);
          if(depth>1)at(0,-depth*.95,1,()=>path(stick,"#fffdfb",depth*1.25));
          if(depth>0){
            twig(x+dx,y+dy,length*rnd(.58,.82),a-rnd(.27,.68),depth-1);
            twig(x+dx,y+dy,length*rnd(.52,.80),a+rnd(.15,.65),depth-1);
          }
        }
        twig(198,139,96,-1.8,4);
        twig(309,156,92,-.47,4);
        twig(96,64,80,.06,3);
        twig(21,349,64,-.65,4);
        for(let x=-10;x<111;x+=31)pine(x,632,rnd(167,286),"#194766","#236d79");
      }else{
        for(let x=0;x<420;x+=55)crown(x,40-x*.26,rnd(70,120),green);
        for(let i=0;i<12;i++)crown(rnd(-45,27),rnd(70,338),rnd(65,123));
        path("M-10 822Q-70 518 33 315C37 180 158 227 271 62C149 176 152 82 63 158L-30 -80Z",sky(0,656,"#202548","#5b3741","#79443a","#192844"));
        path("M-43 516C-2 284 -37 214 150 169Q10 197 -33 332Z","#bb6945");
        path("M-40 381Q4 250 16 178Q-18 220 -40 273","#32273d");
        path("M62 220Q126 210 248 92Q195 172 62 220","#d28342");
        for(let k=0;k<8;k++) {
          const a=rnd(56,305),l=rnd(23,148);
          path("M"+a+" 0q-24 "+l*.7+" 0 "+l,"#204f47",2);
          for(let z=0;z<l;z+=13)leaf(a-8*sin(z/l*PI),z,rnd(.35,.62),pick([2.3,-2.5]),true);
        }
        for(let x=340;x>=-50;x-=44)crown(x,85-x*.37,rnd(80,155),oak);
        for(let x=0;x<405;x+=22)tuft(x,143-x*.39,rnd(.41,1),rnd()>.75);
      }
      for(let i=0;i<9;i++)crown(rnd(-91,48),rnd(553,741),rnd(55,113));
      c.restore();
    }
    // Sun shafts in front of the tree canopy
    for(let i=0;i<10;i++) {
      const x=rnd(230,630),l=rnd(6,83);
      path("M"+x+" 0h"+l+"l-390 720h"+(-l*1.7)+"Z",sky(0,720,"#ffffcb19","#fffca421","#fffeca00"));
    }
    glow(343,61,216,"#fff6bc73");
    c.fillStyle=ice?sky(620,1000,"#fffef7","#c3e8f4","#66afdc","#507ebc")
      :fall?sky(620,1000,"#ffef91","#ffc75f","#f3993d","#a44439")
      :sky(620,1000,"#fff693","#bada3c","#8aca30","#3e9b43","#174d50");
    const ground=x=>658+29*sin(x*.007-1)-Math.pow((x-770)/850,4)*80;
    for(let x=0;x<w;x++)c.fillRect(x,ground(x),2,600);
    for(let i=0;i<1800;i++){
      const x=rnd(0,w),y=ground(x)+rnd(1,312);
      dot(x,y,rnd(2,43),rnd(1,6),ice?pick(["#fffdfbaa","#ebfffc55","#5d9ece30"]):pick(["#fef97559","#f4ff802c","#19844028","#44a23224"]));
      if(i%5===0)grass(x,y,rnd(.21,.6),y<770);
    }
    for(let x=0;x<1600;x+=4)grass(x,ground(x)+7,rnd(.26,.9),true);
    for(let i=0;i<370;i++){
      const x=rnd(0,w),y=ground(x)+rnd(9,240);
      bloom(x,y,rnd(1.3,6),rnd()>.68);
    }
    for(let j=0;j<2;j++){
      c.save();
      if(j){c.translate(w,16);c.scale(-1,1);}
      for(let x=-60;x<215;x+=37)crown(x,648+x*.43,rnd(48,84),green);
      for(let x=0;x<263;x+=9)tuft(x,697+x*.61,rnd(.8,2),rnd()<.5);
      mushroom(127,787,1.52);mushroom(182,798,.94); mushroom(85,772,.76);
      for(let x=0;x<256;x+=9){
        tuft(x,804+x*.3,rnd(.6,1.6),rnd()<.43);
        if(rnd()<.7)bloom(x,rnd(778,824)+x*.28,rnd(7,22),rnd()>.41);
      }
      c.restore();
    }
    for(let x=0;x<w;x+=32)crown(x,986+42*sin(x*.015),rnd(49,93));
    for(let i=0;i<330;i++){
      const x=rnd(0,w), y=rnd(912,1067)+42*sin(x*.015);
      tuft(x,y,rnd(.65,2),rnd()>.64);
      if(rnd()<.33)bloom(x,y-rnd(8,40),rnd(10,29),rnd()<.6);
    }
    for(let i=0;i<105;i++) {
      const x=rnd(0,w),y=rnd(30,h),r=rnd(1,4);
      glow(x,y,r*5,"#fffc8f91");dot(x,y,r,r,"#fff8a9d5");
    }
  }
  function perch() {
    // A wide slice of tree trunk, softened with moss.
    c.save(); c.translate(310,250); c.scale(1,.29);
    glow(0,0,310,"#112638ed");
    c.restore();
    path("M63 96L559 96Q539 206 576 246C504 302 108 312 43 250Q80 209 63 96",sky(88,300,"#4a2a35","#a45932","#613239","#3c2637"));
    for(let i=-12;i<13;i++){
      const t=i/12, x=310+t*236;
      at(x,95,1,()=>{
        c.transform(.9-t*t*.25,0,t*.074,1-.21*t*t,0,0);
        path("M-14 0L12 0Q1 56 10 112L18 184L7 190L-8 183Q-23 116 -14 0",sky(64,190,"#743732","#bc6633","#713337"));
        path("M-7 39Q-17 110 -2 147L-5 108L3 127L-3 87Z","#ee9a443d");
        path("M7 154Q-5 107 7 65L3 113Z","#62273080");
      });
    }
    dot(310,94,252,89,sky(8,183,"#b0cd47","#749534","#2c753f","#2d5343"));
    dot(310,83,235,70,sky(13,156,"#ffdb75","#ffeaa1","#ffbc56"));
    for(let r=11;r<223;r+=rnd(6,17)){
      c.beginPath();c.ellipse(310+rnd(-7,8),84,r,r*.296,0,0,2*PI);
      c.strokeStyle="#cd662c61";c.lineWidth=rnd(1.1,4);c.stroke();
    }
    for(let i=0;i<180;i++){
      const a=rnd(0,PI*2),u=cos(a),v=sin(a),x=310+u*rnd(225,244),y=88+v*73;
      const s=rnd(7,22);
      crown(x,y,s,green);
      if(rnd()<.38)grass(x,y,s*.037,true);
      if(rnd()<.28)bloom(x,y-6,s*.35,rnd()<.3);
    }
    for(let j=0;j<2;j++){
      c.save();
      if(j){c.translate(620,0);c.scale(-1,1);}
      for(let x=53;x<118;x+=11)tuft(x,rnd(84,121),rnd(.6,1.27),rnd()<.63);
      for(let x=62;x<=280;x+=23)crown(x,253+x*.195,rnd(22,37),oak);
      mushroom(74,254,.89);mushroom(38,267,.53);
      for(let x=62;x<=301;x+=11){
        const y=266+x*.213+rnd(-10,12);
        tuft(x,y,rnd(.46,1.32),rnd()<.6);
        if(rnd()<.62)bloom(x,y-rnd(10,32),rnd(5,16),rnd()<.5);
      }
      c.restore();
    }
  }
  if(stump)perch();else{valley();grove();}
  // A little tooth in the paint, especially in broad skies.
  const img=c.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<img.data.length;i+=4){
    const v=rnd(-3,3);
    for(let j=0;j<3;j++)img.data[i+j]+=v;
  }
  c.putImageData(img,0,0);
  return canvas.toDataURL("image/webp",.88).split(",")[1];
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/chromium"});
  try {
    const page=await browser.newPage();
    for(const season of ["summer","winter","spring","autumn"])for(const stump of [false,true]){
      if(stump&&season==="spring")continue;
      const id=(stump?"stump":"meadow")+(season==="summer"?"":"-"+season);
      const pixels=await page.evaluate(paint,{stump,season});
      fs.writeFileSync(path.join(__dirname,"../../games/craepets/art/"+id+".webp"),Buffer.from(pixels,"base64"));
    }
  } finally { await browser.close(); }
})();
