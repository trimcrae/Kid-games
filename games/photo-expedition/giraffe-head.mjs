// Adult giraffe. The origin is the joint behind the cheek. All the sculpting
// below uses millimetres with +z towards the muzzle, then converts to metres.
const { PI, sin, cos, abs, exp } = Math;
const clamp = t => Math.max(0, Math.min(1, t));
const bell = (u,v) => exp(-u*u-v*v);

// [distance along skull, half width, top, bottom, height of the widest part].
// The frontal boss rises between the eyes, the deep jaw narrows well before
// the nasal bones and the upper lip drops down in front of the chin.
const skull = [
  [-160,   0,  45,   45,   45],
  [-152,  53, 106,  -29,   41],
  [-120,  98, 160,  -73,   44],
  [ -72, 129, 198,  -96,   55],
  [ -25, 144, 209, -109,   63],
  [  19, 148, 213, -118,   65],
  [  53, 147, 208, -122,   67],
  [ 100, 135, 207, -118,   55],
  [ 140, 115, 201, -114,   44],
  [ 184, 100, 158, -106,   24],
  [ 226,  95, 131, -104,   -2],
  [ 278,  83,  91, -110,  -54],
  [ 321,  74,  44, -123,  -91],
  [ 367,  76,  11, -151, -114],
  [ 404,  81,   1, -180, -132],
  [ 435,  84, -16, -197, -145],
  [ 453,  84, -30, -197, -153],
  [ 469,  81, -45, -192, -160],
  [ 485,  73, -64, -201, -165],
  [ 501,  61, -86, -201, -159],
  [ 513,  45,-106, -192, -153],
  [ 519,  23,-125, -175, -150],
  [ 521,   0,-151, -151, -151]
];

// Interpolate unevenly spaced sections with a cubic Hermite spline.
function section(table,z) {
  let k=1;
  while(k<table.length-1 && table[k][0]<z) k++;
  const a=table[Math.max(k-2,0)], b=table[k-1], c=table[k], d=table[Math.min(k+1,table.length-1)];
  const h=c[0]-b[0], t=(z-b[0])/h;
  return b.map((p,i)=>p + (c[i]-p)*t*t*(3-2*t)
    + h*t*(1-t)*((1-t)*(c[i]-a[i])/(c[0]-a[0]) - t*(d[i]-p)/(d[0]-b[0])));
}

function face(z,angle,side=1,raise=0) {
  const [,w,top,base,mid]=section(skull,z);
  if(!w) return [0,mid,z];
  const a=abs(angle), c=cos(a), s=sin(angle), muzzle=clamp((z-278)/75);
  // The mouth falls on the equator of the section. Tuck that line under
  // the upper lip, while keeping the chin and upper lip separately rounded.
  const crease=bell((a-PI/2)/.115,0)*muzzle*clamp((482-z)/31);
  const cheek=bell((z-72)/110,(a-2.09)/.46);
  const orbit=bell((z-91)/53,(a-1.324)/.17);
  const brow=bell((z-76)/62,(a-1.027)/.23);
  const ridge=bell((z-227)/107,(a-1.28)/.19);
  const bridge=bell((z-169)/115,a/.54);
  const flare=bell((z-421)/37,(a-.88)/.24);
  const x=s*(w+10*cheek+5*orbit+21*brow+6*ridge+5*flare-6*crease
    +muzzle*clamp((501-z)/47)*(8*bell((a-1.23)/.21,0)-10*clamp((a-1.55)*4)));
  const boss=bell((z-121)/35,a/.43);
  const y=mid+c*(c>0?top-mid:mid-base)+15*bridge+8*boss+8*brow;
  return [side*(x+raise),y,z];
}

// UV coordinates measure distance down the nose and arc around the skull.
// This keeps the markings fixed to the anatomy, including the eye mask.
function markings(T,random) {
  const canvas=document.createElement('canvas');
  canvas.width=681; canvas.height=944;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.translate(160,472);
  g.fillStyle='#f0ce86';
  g.fillRect(-160,-472,681,944);
  function wash(z,a,w,h,colour,tilt=0) {
    g.save(); g.translate(z,a); g.rotate(tilt); g.scale(w,h);
    const f=g.createRadialGradient(0,0,0,0,0,1);
    f.addColorStop(0,colour); f.addColorStop(.42,colour); f.addColorStop(1,colour+'00');
    g.fillStyle=f; g.fillRect(-1,-1,2,2); g.restore();
  }
  wash(64,0,360,238,'#b3602c');
  wash(206,0,228,130,'#cd874a');
  wash(341,0,221,95,'#955128');
  wash(376,0,185,59,'#b97445');
  wash(119,0,97,71,'#a75929');
  wash(288,0,111,31,'#ba7541');
  // Grouped markings along the poll, temple, cheekbone and jaw.
  const patches=[
    [-94,44,37,45],[-33,14,21,20],[-55,108,27,28],[-111,176,25,43],
    [-60,185,18,21],[-94,257,32,26],[-26,237,24,29],[-57,316,24,19],
    [18,313,29,24],[86,328,26,23],[66,276,15,13],[138,289,24,23],
    [197,328,12,16],[23,124,15,19],[11,194,8,8],[65,61,27,23],
    [116,105,11,11],[148,64,19,13],[195,128,12,10],[180,185,8,11],[166,228,10,12],
    [227,244,8,12],[242,152,7,11],[215,86,6,7]
  ];
  for(const side of [-1,1]) {
    g.save(); g.scale(1,side);
    wash(64,442,463,143,'#f5dfb5');
    wash(180,295,130,55,'#f3d095',-.23);
    wash(345,349,112,105,'#f8e1b5',.34);
    wash(150,165,85,40,'#aa6234',.28);
    for(const [z,a,w,h] of patches) {
      g.save(); g.translate(z+random()*13-6,a+random()*13-6); g.rotate(random()-.5);
      g.scale(w,h); g.beginPath();
      const phase=random()*PI;
      for(let k=0;k<24;k++) {
        const t=k*PI/12, r=1+.115*cos(4*t+phase)+random()*.19;
        g.lineTo(r*cos(t),r*sin(t));
      }
      g.globalAlpha=.64+random()*.33;
      g.fillStyle=random()>.38?'#8c3e1a':'#a34d1c';
      g.fill(); g.restore();
    }
    for(let k=0;k<145;k++) {
      const z=random()*390-120,a=random()*348;
      const radius=(1+random()*5)*(1-.003*Math.max(0,z));
      g.beginPath();g.ellipse(z,a,radius,radius*(.6+random()),random()*PI,0,2*PI);
      g.fillStyle=random()<.72?'#6d36197a':'#fce5b76b';g.fill();
    }
    wash(81,201,97,72,'#ffe5b5',-.07);
    wash(82,197,75,49,'#d7995c',-.08);
    wash(82,197,60,39,'#663519',-.08);
    wash(82,197,49,29,'#321e18',-.08);
    wash(190,174,84,21,'#c17e47',.14);
    wash(221,222,107,24,'#f9dcaa',.07);
    wash(456,142,110,130,'#784735');
    wash(447,132,59,51,'#593424');
    wash(452,312,99,144,'#98684e');
    wash(427,268,90,30,'#b67d54');
    wash(409,243,114,28,'#634032');
    wash(403,236,93,11,'#251612');
    g.restore();
  }
  wash(514,0,101,190,'#68453a');
  const velvet=g.createLinearGradient(462,0,521,0);
  velvet.addColorStop(0,'#68453700'); velvet.addColorStop(.66,'#603e2f'); velvet.addColorStop(1,'#5c3c30');
  g.fillStyle=velvet; g.fillRect(462,-472,59,944);
  for(let k=0;k<104;k++) {
    const z=random()*99+393, a=(70+random()*260)*(k%2?1:-1);
    g.beginPath(); g.ellipse(z,a,.6+random(),.9+random()*2,0,0,2*PI);
    g.fillStyle=random()<.84?'#291716a0':'#a5735b8f'; g.fill();
  }
  // Subtle irregular edges and short hair following the grain of the face.
  const {width:w,height:h}=canvas;
  const src=g.getImageData(0,0,w,h).data, dst=g.createImageData(w,h);
  const grain=new Float32Array(w), wave=new Float32Array(h);
  for(let x=0;x<w;x++) grain[x]=sin(x*.14)+sin(x*.032);
  for(let y=0;y<h;y++) wave[y]=sin(y*.091)+sin(y*.19);
  // Unpack two offsets and a brightness sample from each random word.
  const pixels=dst.data;
  let noise=45678;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    noise=(Math.imul(noise,1664525)+1013904223)|0;
    const row=Math.min(h-1,Math.max(0,y+Math.round(grain[x]+(noise>>24)/85)));
    const col=Math.min(w-1,Math.max(0,x+Math.round(wave[y]+((noise>>16)&255)/64-2)));
    const shade=(((noise>>8)&255)+(noise&255)-255)*.08+wave[row]*2;
    const i=(y*w+x)*4, j=(row*w+col)*4;
    pixels[i]=src[j]+shade;
    pixels[i+1]=src[j+1]+shade;
    pixels[i+2]=src[j+2]+shade;
    pixels[i+3]=255;
  }
  g.putImageData(dst,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// Pack independent surfaces into a single indexed mesh for each moving part.
// Every closed ring includes its first sample twice so the UV seam can sit
// beneath the jaw. Share those normals even when the UVs differ.
function batch(T,material) {
  const points=[], colours=[], uv=[], indices=[], seams=[];
  const shade=new T.Color();
  function surface(rows,cols,sample,reverse=false,closed=true) {
    for(let i=0;i<=rows;i++) {
      const start=points.length/3;
      if(closed) seams.push(start);
      for(let j=0;j<=cols;j++) {
        const [x,y,z,colour,u,v]=sample(i,j,i/rows,j/cols);
        points.push(x*.001,y*.001,z*.001);
        if(material.map) uv.push(u,v);
        else {
          shade.set(colour);
          colours.push(shade.r,shade.g,shade.b);
        }
        if(i===rows || j===cols) continue;
        const a=start+j, b=a+cols+1;
        if(reverse) indices.push(a,a+1,b, b,a+1,b+1);
        else indices.push(a,b,a+1, b,b+1,a+1);
      }
      if(closed) seams.push(start+cols);
    }
  }
  function mesh() {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    if(material.map) geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    else geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const n=geo.attributes.normal, v=new T.Vector3();
    for(let i=0;i<seams.length;i+=2) {
      const a=seams[i], b=seams[i+1];
      v.set(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();
      for(const k of [a,b]) n.setXYZ(k,v.x,v.y,v.z);
    }
    const part=new T.Mesh(geo,material);
    part.castShadow=true;
    return part;
  }
  return {surface,mesh};
}

function ossicone(detail,side,random) {
  // Tapered bone, a blunt crown and a small dark tuft swept back at the tip.
  const rings=[
    [123,72, -4,49,0xd59553], [157,74,-8,65,0xd79552],
    [191,74,-13,56,0xba6b32], [212,75,-18,45,0x99562f],
    [224,77,-23,39,0x96562d], [242,81,-31,32,0xa45d2c],
    [268,85,-41,28,0xaf6632], [308,91,-57,25,0x89421e],
    [330,94,-66,26,0x6b381d], [345,95,-72,30,0x35221a],
    [357,97,-76,34,0x231613], [371,98,-79,32,0x241715],
    [381,99,-81,23,0x332320], [387,99,-83,0,0x251813]
  ];
  const lean=side>0?1:.96;
  detail.surface(rings.length-1,20,(i,j,t,v)=>{
    const [y,x,z,r,c]=rings[i], a=2*PI*v;
    const w=r*(1+.038*sin(9*a+t*5)+.028*sin(3*a-t*8));
    return [side*(x+cos(a)*w),150+(y-150)*lean,z+sin(a)*w*1.1,i<=4 && j%6===1?0xa96030:c];
  },side<0);
  for(let k=0;k<68;k++) {
    const a=2*PI*k/68, r=7+random()*24, end=380+random()*19-12*clamp((r-22)/9);
    const colour=random()>.31?0x291b17:0x39251c;
    detail.surface(1,3,(i,j,t,v)=>{
      const b=a+2*v*PI;
      const x=98+cos(a)*(r+5*t)+cos(b)*8*(1-t);
      const z=-77+sin(a)*(r+4*t)+sin(b)*8*(1-t)-11*t;
      return [side*x,150+((i?end:360)-150)*lean,z,colour];
    },side<0);
  }
}

function ear(T,material,side,random) {
  const pinna=batch(T,material);
  // The inner shell curves down into the ear canal. A rolled rim and
  // pale wisps face forward, the outer surface is dark at its tip.
  const outline=[
    [0,0,24,20], [26,1,34,23], [58,10,49,31],
    [99,22,68,31], [140,39,67,25], [176,56,53,21],
    [201,73,33,13], [218,83,16,6], [226,87,0,0]
  ];
  function sample(x,a) {
    const [,y,w,d]=section(outline,x);
    const c=cos(a), s=sin(a), t=x/226;
    const z=d*(s>0?s-2.25*s**4-.08:-1.35+s*.6+1.24*c*c);
    return [side*x,y+w*c+(side<0?11:-9)*t,z+12*t*t];
  }
  pinna.surface(24,32,(i,j,t,v)=>{
    const a=v*2*PI, s=sin(a);
    let col=t>.89?0x6b361b:t>.76?0xa9602c:0xd58c49;
    if(s>=0) {
      col=s>.84?(t<.36?0x492519:t<.44?0x68321f:t<.55?0x965035:t<.66?0xb56a4b:t<.74?0xca815c:0xd89971):
        s>.77?0xd59262:s>.56?0xf9d09a:0xffedca;
      if(t>.84) col=t>.90?0x763b20:0xb56a3a;
    }
    return [...sample(t*226,a),col];
  },side>0);
  for(let k=0;k<95;k++) {
    const x=29+random()*146, upper=random()>.47;
    const p=sample(x,upper?.48:PI-.48);
    const l=7+random()**2*21;
    pinna.surface(1,3,(i,j,t,v)=>{
      const a=v*2*PI,h=3.3*(1-t);
      return [p[0]+side*(t*l*.9+h*cos(a)), p[1]+(upper?-1:1)*l*t,
        p[2]+h*sin(a)-4*t, i?0xebbd83:0xffe6b4];
    },upper);
  }
  const node=pinna.mesh();
  node.position.set(side*.094,.125,-.034);
  node.rotation.y=node.userData.rest=side*(side>0?.35:.24);
  return node;
}

function eye(detail,glass,side) {
  // Shape the eye opening and lids directly on the skull. Anatomical tear
  // duct is the front corner, the upper lid sweeps up behind it.
  function onEye(z,h,lift) {
    return face(83+z,1.304-(h+.12*z)/157,side,lift);
  }
  const lids=[
    [1,4,0x1f1210], [1.09,6,0x190e0a], [1.16,5,0x3f231a],
    [1.27,3,0x85422c], [1.38,0,0xb76d3a], [1.51,-4,0xedc080]
  ];
  function contour(a,r) {
    return [38*r*cos(a), (sin(a)>0?21:16)*r*sin(a)*(1-.23*abs(cos(a)))];
  }
  detail.surface(lids.length-1,32,(i,j,t,v)=>{
    const [r,l,c]=lids[i], a=2*PI*v;
    return [...onEye(...contour(a,r),l+Math.max(0,sin(a))*4),c];
  },side>0);
  glass.surface(15,36,(i,j,t,v)=>{
    const [z,h]=contour(2*PI*v,t);
    const iris=Math.hypot(z-3,h*1.12);
    const colour=iris<10?0x090706:iris<12?0x311811:
      iris<18?(h<1?0x724020:0x422417):iris<21?0x35201b:0x1e1413;
    return [...onEye(z,h,5+12*(1-t*t)+Math.max(0,h)*.16),colour];
  },side>0);
  for(const [z,h,r] of [[10,7,3.15],[4,9,1.2]]) {
    glass.surface(3,10,(i,j,t,v)=>{
      const a=2*PI*v;
      return [...onEye(z+r*t*cos(a),h+r*t*sin(a),17+r*(1-t*t)),0xfffced];
    },side>0);
  }
  for(let k=0;k<13;k++) {
    const a=.4+k*.19, [z,h]=contour(a,1.09);
    const p=onEye(z,h,6+sin(a)*4);
    const length=7+sin(a*.83)*18;
    detail.surface(2,3,(i,j,t,v)=>{
      const theta=2*PI*v, r=2.2*(1-t);
      return [p[0]+side*length*t,p[1]+r*cos(theta)+t*t*5,
        p[2]+r*sin(theta)+(cos(a)*6-9)*t,0x241610];
    },side>0);
  }
}

function nose(detail,side,random) {
  const folds=[
    [0,3,0x190f0d],[.58,4,0x140e0c],[.76,5,0x211210],
    [.88,9,0x311c15],[1,11,0x543226],[1.17,9,0x79452f],
    [1.39,5,0x71412d],[1.56,-4,0x825039]
  ];
  detail.surface(folds.length-1,32,(i,j,t,v)=>{
    const [r,l,c]=folds[i], a=2*PI*v, u=r*cos(a);
    const z=448+29*u;
    const angle=.91-.067*u+.042*u*u-.122*sin(a)*r*(1+.31*cos(a));
    const [x,y]=face(z,angle,side);
    return [x+l*side*.77, y+l*.42, z+l*.54, c];
  },side>0);
  // The lip seam deepens under the prehensile upper lip. Add short
  // tapered tactile hairs on both sides of it and under the chin.
  detail.surface(26,5,(i,j,t,v)=>{
    const h=.03+.97*sin(PI*t), z=314+165*t, a=PI/2+(v*2-1)*.048*h;
    return [...face(z,a,side,(1-2*abs(v-.5))*4*h+2*h-1), 0x341d17];
  },side<0,false);
  for(let k=0;k<36;k++) {
    const chin=k<12;
    const z=chin?407+random()*62:391+random()*112;
    const a=chin?2.04+random()*.67:1.17+random()*.32;
    const length=6+random()*13, colour=random()<.79?0x3c2a20:0xb28668;
    const p=face(z,a,side,-1);
    detail.surface(1,3,(i,j,t,v)=>{
      const r=(1-t)*.74, b=2*PI*v;
      return [p[0]+side*length*t*(chin?.38:.87),p[1]+r*cos(b)-length*t*(chin?1:.53),
        p[2]+r*sin(b)+t*(z-463)*.11,colour];
    },side>0);
  }
}

export function giraffeHead(T,parts) {
  const group=new T.Group();
  let seed=139;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const skin=new T.MeshStandardMaterial({map:markings(T,random),roughness:.96});
  const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
  const wet=new T.MeshStandardMaterial({vertexColors:true,roughness:.29});
  const head=batch(T,skin), detail=batch(T,fur), glass=batch(T,wet);
  head.surface((skull.length-1)*3,64,(i,j,t,v)=>{
    const k=Math.min(skull.length-2,Math.floor(i/3));
    const a=skull[k][0], b=skull[k+1][0], z=a+(b-a)*(i/3-k);
    return [...face(z,(v*2-1)*PI),null,(z+160)/681,v];
  });
  parts.headPitch=0;
  parts.ears=[];
  for(const side of [-1,1]) {
    ossicone(detail,side,random);
    eye(detail,glass,side);
    nose(detail,side,random);
    parts.ears.push(ear(T,fur,side,random));
  }
  group.add(head.mesh(),detail.mesh(),glass.mesh(),...parts.ears);
  return group;
}
