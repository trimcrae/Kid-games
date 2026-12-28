// Coat coordinates start at the tail and run to the poll. The upper edge of
// the zebra chart is also sampled to colour the corresponding mane hairs.
export function randomStream(seed) {
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

function stripes(g) {
  g.scale(g.canvas.width/1800,g.canvas.height/1000);
  g.fillStyle='#f6f2e6';
  g.fillRect(0,0,1800,1000);
  g.fillStyle='#211e1c';
  // Enclose a tapered strip between two cubic splines, from crest to belly.
  // On the hip the strokes turn back and wrap horizontally around the thigh.
  const band=d=>g.fill(new Path2D(d+' Z'));
  band('M -5 -5 L 1805 -5 L1805 29 Q1180 22 930 37 T200 60 L-5 90');
  band('M -5 380 Q130 410 435 675 Q320 605 -5 547');
  band('M -5 190 C183 216 319 536 477 649 C301 598 159 353 -5 331');
  band('M 29 0 C266 85 326 530 498 615 C368 480 302 142 170 0');
  band('M 224 0 C370 109 390 573 552 721 C432 497 439 121 327 0');
  band('M 371 0 C481 124 459 487 514 547 C495 377 527 147 459 0');
  band('M 499 0 C584 184 454 495 613 779 C492 383 646 312 564 0');
  band('M 570 68 Q590 431 760 13 L735 8 Q614 270 570 68');
  band('M 633 0 C694 229 509 424 693 838 C596 436 731 263 697 0');
  band('M 766 0 C796 161 551 600 791 938 C695 654 653 589 789 241 Q846 85 823 0');
  band('M 869 0 C878 295 598 557 909 916 C732 671 803 493 864 343 Q934 155 924 0');
  band('M 973 0 C946 281 674 608 1018 904 C813 598 951 433 994 242 Q1016 152 1026 0');
  band('M 1062 0 C1056 201 831 513 980 717 Q967 673 967 622 C937 468 1116 234 1118 0');
  band('M 930 517 Q980 744 1145 950 Q1094 825 972 653 L951 483');
  band('M 989 557 Q1030 822 1193 1001 L1226 1001 Q1063 796 989 557');
  band('M 1031 521 Q1072 750 1280 1001 L1322 1001 C1313 944 1118 762 1031 521');
  band('M 1161 0 C1154 173 1087 290 1047 484 Q1090 696 1360 1002 L1393 1002 C1139 630 1092 520 1097 481 C1126 347 1203 182 1209 0');
  band('M 1249 0 C1252 207 1151 341 1134 501 C1166 634 1320 866 1443 1002 L1471 1002 C1365 816 1195 586 1183 491 C1200 384 1321 150 1296 0');
  // Transition from the Y above the shoulder to folded neck bands.
  for(const [x,c1,c2,end,w] of [
    [1333,1354,1080,1504,47],[1412,1453,1167,1565,43],
    [1487,1547,1268,1611,39],[1554,1635,1371,1658,37],
    [1619,1710,1474,1701,36],[1683,1798,1560,1735,33],
    [1746,1880,1660,1790,34]
  ]){
    band(`M ${x} 0 C${c1} 357 ${c2} 465 ${end} 1002 L${end+25} 1002 C${c2+w} 465 ${c1+w} 357 ${x+w} 0`);
  }
  const belly=g.createLinearGradient(0,690,0,992);
  belly.addColorStop(0,'rgba(238,219,182,0)');
  belly.addColorStop(1,'rgba(219,190,146,.52)');
  g.fillStyle=belly;g.fillRect(0,690,1080,310);
}

function patches(g,rnd){
  const w=g.canvas.width,h=g.canvas.height;
  const ground=g.createLinearGradient(0,0,0,h);
  ground.addColorStop(0,'#dca665');ground.addColorStop(.53,'#f0ce86');ground.addColorStop(1,'#ffedc1');
  g.fillStyle=ground;g.fillRect(0,0,w,h);
  const centers=[];
  // Clip convex cells on a jittered lattice. Offset, scallop and round
  // the corners of each cell separately to vary the pale channels.
  for(let j=-1;j<12;j++)for(let i=-1;i<24;i++){
    centers.push([(i+.68*rnd()+(j%2)*.43)*w/21,(j+.76*rnd())*h/9]);
  }
  for(const [x,y] of centers){
    let cell=[[-115,-115],[115,-115],[115,115],[-115,115]];
    for(const [xx,yy] of centers){
      const u=xx-x,v=yy-y,l=(u*u+v*v)/2;
      if(!l||l>14300)continue;
      const points=[];
      for(let i=0;i<cell.length;i++){
        const [a,b]=cell[i],[c,d]=cell[(i+1)%cell.length];
        const f=u*a+v*b-l,k=u*c+v*d-l;
        if(f<=0)points.push([a,b]);
        if((f<=0)!==(k<=0))points.push([a+(c-a)*f/(f-k),b+(d-b)*f/(f-k)]);
      }
      cell=points;
    }
    const inset=.87+.067*rnd()-.1*Math.max(0,y/h-.58);
    const curve=[];
    for(let i=0;i<cell.length;i++){
      const [a,b]=cell[i],[c,d]=cell[(i+1)%cell.length];
      const n=Math.ceil(Math.hypot(c-a,d-b)/10);
      for(let j=0;j<n;j++){
        const f=(inset-.142*rnd()**3);
        curve.push([x+f*(a+(c-a)*j/n),y+f*(b+(d-b)*j/n)]);
      }
    }
    g.beginPath();
    const n=curve.length;
    for(let i=0;i<=n;i++){
      const [a,b]=curve[i%n],[c,d]=curve[(i+1)%n],midX=.5*(a+c),midY=.5*(b+d);
      if(!i)g.moveTo(midX,midY);else g.quadraticCurveTo(a,b,midX,midY);
    }
    const grad=g.createRadialGradient(x,y,0,x,y,30),tone=Math.round(35*rnd());
    grad.addColorStop(0,`rgb(${153+tone},${72+tone},${31+tone*.62})`);
    grad.addColorStop(1,`rgb(${122+tone},${55+tone*.74},${29+tone*.33})`);
    g.fillStyle=grad;g.fill();
  }
  const poll=g.createLinearGradient(w*.871,0,w,0);
  poll.addColorStop(0,'rgba(234,189,119,0)');poll.addColorStop(1,'rgba(234,189,119,.77)');
  g.fillStyle=poll;g.fillRect(0,0,w,h);
  const fade=g.createLinearGradient(0,h*.69,0,h*.925);
  fade.addColorStop(0,'rgba(252,216,137,0)');fade.addColorStop(1,'#fce5ae');
  g.fillStyle=fade;g.fillRect(0,0,w,h);
}

export function savannaCoat(T,long){
  const rnd=randomStream(long?7492:835);
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=512;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  if(long)patches(g,rnd);else stripes(g);
  const {width:w,height:h}=canvas,img=g.getImageData(0,0,w,h),out=g.createImageData(w,h);
  // Short, slightly directional guard hairs break up the contour of each mark.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=4*(y*w+x);
    const u=Math.min(w-1,Math.max(0,Math.round(x+1.6*Math.sin(y*.053+x*.063)+.6*Math.cos(x*.21-y*.17)+1.4*(rnd()-.5))));
    const v=Math.min(h-1,Math.max(0,Math.round(y+Math.sin(.09*x+y*.13)+2.5*(rnd()-.5))));
    const s=4*(v*w+u), grain=(rnd()+rnd()-1)*17;
    for(let c=0;c<3;c++)out.data[k+c]=img.data[s+c]+grain;
    out.data[k+3]=255;
  }
  g.putImageData(out,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness:.96});
}
