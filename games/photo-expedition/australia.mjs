// Photo Expedition — two Australian landscapes. Distances are compressed
// into a 480 m field, so a short walk takes you between habitats.
import { taperedCurve, mergeForms, blade } from './forms.mjs';
import { leafCloud, foliageMaterial, barkMaterial } from './vegetation.mjs?v=20261001-visuals';

const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a,b,f) => a.map((v,i) => v + (b[i] - v) * clamp(f));
const bell = x => Math.exp(-x*x);
const dryCreek = z => 106 + 42 * Math.sin((z - 91) / 48) + 4 * Math.sin((z - 91) / 14);
const river = z => 7 + 7 * Math.sin((z+48)/14) - .06*(z+48);
const riverWidth = z => 11 + 11 * bell((z+38)/25) + 4 * bell(z/27);

export const outback = {
  seed: 173, water: -5, amp: 7, fog: .00165,
  colours: {grass:[.50,.235,.086], dry:[.735,.221,.062], dirt:[.88,.506,.234], rock:[.46,.128,.048]},
  height(N,x,z) {
    const d = (x - dryCreek(z))/16;
    const ridge = smooth((Math.abs(x) - 105)/110) * N.ridge(x/30,z/80,3);
    return 4.1 + N.fbm(x/90,z/130,3)*3.4 + N.fbm(x/32,z/25,3)*.73
      + 2.4*bell(x/100)*bell((z-165)/42) + 9*ridge - 2*bell(d);
  },
  colour(c,h,s,x,z,n) {
    const d = Math.abs(x - dryCreek(z));
    const base = mix(c.grass,c.dry,n*1.75-.18);
    return mix(mix(base,c.rock,s*1.3), c.dirt, smooth((14-d+3*n)/9)*(.56+.44*n));
  },
  trees: [
    {type:'gum',count:64, fixed:[[106,88,1.35],[114,95,1.02],[-13,135,1.1],[26,112,.91],[58,35,1.3],[-49,59,.95]]},
    {type:'rock',count:52},
    {type:'mulga',count:380,fixed:[[-8,140,.69],[9,136,.89],[-22,105,.96],[14,112,1.19]]},
    {type:'spinifex',count:5300,fixed:[[-3,149,.87],[3.28,147,1.14],[4,147,.8],[-1.15,146,.73],[-1.68,145,.48],[6,135,1.11]]}
  ],
  grass: 8200, bladeHeight:.52, grassColour: [.83,.61,.214], sky:'outback',
  landmarks:[{subject:'uluru',x:0,z:-84}], spawn:{player:[0,154]},
  clear(x,z,type) {
    // Preserve the sunset view and leave the gap between the two ghost gums.
    return Math.hypot(x-110,z-91)<7 || (type!=='spinifex' && z>5 && Math.abs(x)<(154-z)*.33+3);
  }
};

export const daintree = {
  seed: 229, water: 1.2, amp: 14, fog:.0047,
  colours: {grass:[.056,.235,.077], dry:[.214,.336,.08], dirt:[.43,.289,.157], rock:[.207,.26,.189]},
  height(N,x,z) {
    const d = Math.abs(x-river(z));
    const bank = smooth((d-riverWidth(z)+5)/12);
    const hills = smooth((d-38)/120);
    const cliff = smooth((-z-51)/20);
    const shoals = Math.max(bell((z-62)/11),bell((z-158)/18));
    return .06 + .87*shoals + bank*(2.66+N.fbm(x/37,z/46,4)*1.68)
      + hills*(9+N.ridge(x/56,z/61,4)*19) + cliff*(15 + N.fbm(x/48,z/89,3)*6 + .044*(-z-51));
  },
  colour(c,h,s,x,z,n) {
    const floor = mix(c.grass,c.dry,n);
    return mix(mix(floor,c.dirt,(2.55-h)*1.48),c.rock,(s-.35)*2);
  },
  trees: [
    {type:'fan',count:244,fixed:[[-30,91,1.62],[-24,96,1.38],[-28,98,1.12],[-18.6,36,1.49],[24,22,1.02],[-21,14,1.63],[-23,21,1.12]]},
    {type:'canopy',count:315,fixed:[[-22,28,1.07],[30,8,1.35],[-26,-11,1.25],[31,-13,1.42]]},
    {type:'palm',count:138}, {type:'fern',count:440},
    {type:'rock',count:111,fixed:[[-11,37,.72],[-9,35,.42],[22,7,1.52],[-18,13,1.4]]},
    {type:'broad',count:640,fixed:[[-16.1,40,1.08],[-14.53,39,.8],[-12,37,.52],[-18,35,1.22],[-21,31,1.3],[-17,25,1.49],[-10.6,39.52,.93],[-18,41,1.54]]}
  ],
  grass:7100, bladeHeight:.77, grassColour:[.205,.426,.122], sky:'humid',
  landmarks:[{subject:'falls', x:8,z:-48}], spawn:{player:[-14,44], lookAt:[8,-48], pitch:-.085},
  clear(x,z,type) {
    return Math.hypot(x+27,z-93)<7 || (z>-52 && z<44 && Math.abs(x+14+(z-44)*.248)<(type==='broad'?4:8));
  }
};

function surface(T,positions,indices,colors,uv) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if (uv) geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// The exposed arkose slopes up from the west, rounding into a broken,
// steeper eastern end. Near-vertical beds erode into flutes, with dark
// runoff streaks that deepen near the foot of each channel.
export function uluru(T,N,material) {
  const p=[],indices=[],colors=[],uv=[];
  const rows=49, cols=224;
  const grooves=[[-.85,.03],[-.73,.016],[-.63,.014],[-.56,.045],[-.49,.009],
    [-.38,.023],[-.29,.011],[-.205,.018],[-.086,.026],[-.05,.012],[.038,.018],
    [.104,.039],[.23,.014],[.29,.026],[.374,.009],[.404,.014],[.475,.038],
    [.623,.024],[.69,.015],[.723,.012],[.83,.027],[.901,.011],[.95,.021]];
  for(let j=0;j<=rows;j++) {
    const a=(j/rows)*Math.PI;
    const y=Math.sin(a)**.58, z=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.68;
    for(let i=0;i<=cols;i++) {
      const u=i/cols*2-1;
      const cap=Math.max(0,1-Math.abs(u)**5)**.592;
      const shoulder=1-.31*bell((u+.73)/.38)-.052*bell((u-.08)/.25)-.17*bell((u-.87)/.19);
      const grain=N.fbm(u*18,y*12,3)+.6*N.n2(u*38,y*28);
      const line=u-.029*y+.009*N.n2(u*17,y*6)+.009*N.n2(u*23,y*3);
      let fold=0;
      for(const [centre,width] of grooves)fold+=bell((line-centre)/width);
      fold *= .25+.45*(1-y)+.31*bell((u-.38)/.23)+.35*N.n2(u*13,y*2);
      const runoff=fold*(.31+.69*(1-y)) + .26*bell(N.n2(line*42,3)*4);
      const depth=cap*(43+3*N.fbm(u*5,1,3) - 3.8*fold - 1.9*runoff + 1.3*grain);
      const top=cap*(37*shoulder+2.9*N.fbm(u*7,z*3,4)+1.07*grain-.84*fold);
      const px=80*u+1.4*grain*y;
      p.push(px, -3.8+top*y, depth*z + 2.3*Math.sin(4*u));
      uv.push((px+z*16)/13, (top*y-z*13)/14);
      const light=.65+.28*y+.15*grain+.082*N.fbm(u*63,y*3,3);
      const oxide=mix([.94,.19,.051],[.41,.064,.032],.29+.39*runoff+.25*N.fbm(u*9,y*14,3));
      colors.push(...oxide.map(v=>v*light));
      if(j && i) {
        const k=j*(cols+1)+i;
        indices.push(k-cols-2,k-cols-1,k-1,k-1,k-cols-1,k);
      }
    }
  }
  const mesh=new T.Mesh(surface(T,p,indices,colors,uv),material);
  mesh.castShadow=true;mesh.receiveShadow=true;
  // Overlapping exclusion circles follow the long footprint on the ground.
  const footprint=[[-61,38],[-36,49],[0,51],[36,49],[61,38]].map(([x,r])=>({x,z:0,r}));
  return {mesh,radius:80,height:34,centreY:15,footprint};
}

function gum(T,leaves,bark,far) {
  const limbs=[],lobes=[];
  const branch=(points,w,r) => limbs.push(taperedCurve(T,points,w,r,far?4:8,far?4:7));
  branch([[0,-.27,0],[.17,1.5,.09],[-.25,3.1,.01],[.38,4.29,-.14],[.16,6.3,-.29]],.42,.083);
  const forks=[
    [[-.18,2.63,0],[-2.19,3.41,1.46],[-3.55,4.94,1.53]],
    [[.099,3.67,-.08],[2.08,4.38,1.1],[3.02,6.31,1.49]],
    [[.37,4.4,-.14],[1.75,5.4,-1.9],[3.25,5.9,-2.4]],
    [[.29,5.33,-.21],[-1.36,5.88,-1.52],[-2.12,7.42,-1.52]],
    [[.13,5.8,-.28],[.01,7,1.16],[.75,8.64,1.4]]
  ];
  for (const [i,[a,b,c]] of forks.entries()){
    branch([a,b,c],.204-i*.022,.047);
    for (let j=0;j<3;j++) {
      const angle=i*4.3+j*2.15;
      const x=c[0]+Math.cos(angle)*1.25,y=c[1]+.66*Math.sin(angle)+.4,z=c[2]+Math.sin(angle)*1.25;
      if(!far) branch([j===0?b:c,[x*.88,y-.3,z*.88],[x,y,z]],.067,.005);
      lobes.push([x,y,z,1.47,.98,1.38,far?16:44,far?2.2:1.48]);
    }
  }
  const wood=mergeForms(T,limbs);
  return [{geo:wood,mat:bark},{geo:leafCloud(T,lobes,149,'#94ae86'),mat:leaves}];
}

function spinifex(T,N) {
  // Dense hummocks of gold spines painted onto three interlocking sprays.
  const c=document.createElement('canvas');c.width=192;c.height=128;
  const g=c.getContext('2d');
  for(let i=0;i<460;i++){
    const a=N.rnd()*Math.PI, r=.47+N.rnd()*.53;
    const x=96+Math.cos(a)*95*r, y=116-Math.sin(a)*94*r;
    const gradient=g.createLinearGradient(0,112,0,y);
    gradient.addColorStop(0,'#6c4328');
    gradient.addColorStop(.55,N.rnd()<.52?'#978941':'#c5a759');
    gradient.addColorStop(1,N.rnd()<.41?'#ebd39a':'#bdb751');
    g.lineWidth=.8+N.rnd()*1.35;g.strokeStyle=gradient;
    g.beginPath();g.moveTo(96+Math.cos(a)*41,128);g.quadraticCurveTo((96+x)*.5,96,x,y);g.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const faces=[];
  for(let i=0;i<3;i++)faces.push(new T.PlaneGeometry(1.76,1.01).translate(0,.5,0).rotateY(i*Math.PI/3));
  const geo=mergeForms(T,faces);
  const mat=new T.MeshStandardMaterial({map,alphaTest:.35,side:T.DoubleSide,roughness:.96});
  return {parts:[{geo,mat,shadow:false}],scale:[.53,1.12],spacing:.88,
    where:(x,z,h,s,n)=>Math.abs(x-dryCreek(z))>5 && n.fbm(x/31,z/22,2)>-.25};
}

export function addScrub(T,lib,N) {
  const leaves=foliageMaterial(T),bark=barkMaterial(T,'#fff7e1');
  bark.map.colorSpace=T.NoColorSpace;
  const near=gum(T,leaves,bark,false), far=gum(T,leaves,bark,true);
  near.forEach((part,i)=>part.farGeo=far[i].geo);
  lib.gum={parts:near,scale:[.69,1.24],spacing:12,collide:.59,
    where:(x,z)=>Math.abs(x-dryCreek(z))<22 || x< -60};
  lib.mulga={parts:[{geo:leafCloud(T,[[0,.9,0,1.31,.97,1.31,76,.97]],142,'#acb481'),mat:leaves}],scale:[.72,1.21],spacing:3};
  lib.spinifex=spinifex(T,N);
  return lib;
}

// Queensland fan palm. Each circular leaf folds into ribs before separating
// into ragged, drooping tips around its rim. A much simpler outer canopy
// stands in for the same geometry on the opposite river bank.
function fanPalm(T,far) {
  const p=[],indices=[],colors=[],wood=[];
  const V=T.Vector3;
  const trunk=taperedCurve(T,[[0,-.38,0],[-.12,1.38,.1],[.14,2.86,0]],.151,.09,far?4:9,far?4:7);
  wood.push(trunk);
  for(let i=0;i<(far?5:8);i++) {
    const a=i*2.4,dy=(i-1)/7,reach=1.34-dy*.65;
    const hub=new V(.14+Math.sin(a)*reach,2.68+dy*1.67,Math.cos(a)*reach);
    const angle=dy*.76+.1;
    wood.push(taperedCurve(T,[[.14,2.7,0],[.14+Math.sin(a)*reach*.55,2.8+dy*1.17,Math.cos(a)*reach*.55],hub.toArray()],.029,.016,far?2:3,3));
    const count=far?7:24;
    const base=p.length/3;
    for(let j=0;j<=count;j++) {
      const f=j/count*5.03-2.515,shade=.81+.19*Math.sin(i*13+j*3.1);
      const length=1.11-.026*i+.052*Math.sin(j*13.65);
      for (let r=0;r<3;r++){
        const d=r===0?0:r===1?length*.73:length;
        const point = new V(d*Math.sin(f), d*(j%2?.01:.089) - (r===2?.31:0), d*Math.cos(f));
        point.applyAxisAngle(new V(1,0,0),-angle).applyAxisAngle(new V(0,1,0),a).add(hub);
        p.push(...point.toArray());
        const tint=shade*(r===0?.42:r===1?.76:1);
        colors.push(.17*tint,.39*tint,.073*tint);
        if (!j || !r)continue;
        const k=base+j*3+r;
        indices.push(k-4,k-3,k-1);
        if(r===2)indices.push(k-1,k-3,k);
      }
    }
  }
  return [mergeForms(T,wood),surface(T,p,indices,colors)];
}

function understory(T) {
  const parts=[];
  for(let i=0;i<8;i++){
    const leaf=blade(T,1.27+.25*Math.sin(7*i),.51,.4,.062,4);
    leaf.rotateX(-.06-i*.117).rotateY(i*2.4).translate(0,.062,0);
    parts.push(leaf);
  }
  const geo=mergeForms(T,parts),colors=[],p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const tint=.39+.58*clamp(p.getY(i))+.08*Math.sin(i);
    colors.push(.081*tint,.34*tint,.094*tint);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return {parts:[{geo,mat:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.73}),shadow:false}],
    scale:[.58,1.51],spacing:2};
}

// A folded frond replaces the individual leaflets at distance.
function distantFronds(T,palm) {
  const fronds=[];
  for(let i=0;i<(palm?8:6);i++) {
    const leaf=palm ? blade(T,4.51,1.84,1.27,0,4) : blade(T,1.65,.74,.54,0,3);
    if(palm)leaf.rotateX(.27);
    leaf.rotateY(i*Math.PI*2/(palm?8:6));
    if(palm)leaf.translate(.6,7.8,0);
    fronds.push(leaf);
  }
  const geo=mergeForms(T,fronds),colors=[];
  for(let i=0;i<geo.attributes.position.count;i++) colors.push(.65,.82,.59);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geo;
}

export function addRainforest(T,lib) {
  const near=fanPalm(T,false),far=fanPalm(T,true);
  const fronds=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8});
  lib.fan={parts:[{geo:near[0],farGeo:far[0],mat:barkMaterial(T,'#8c7045')},
    {geo:near[1],farGeo:far[1],mat:fronds}],scale:[.7,1.55],spacing:3.7,collide:.23};
  lib.broad=understory(T);
  lib.palm.parts[1].farGeo=distantFronds(T,true);
  lib.fern.parts[0].farGeo=distantFronds(T,false);
  lib.canopy={...lib.kapok,scale:[1.01,1.85],spacing:8.3};
}

// Waterfall geometry follows several separate ballistic paths. The long
// streaks stretch as the water accelerates and break up against the boulders.
export function falls(T,N,material,sprayMap) {
  const group=new T.Group();
  const rocks=[];
  function rock(x,y,z,w,h,d) {
    const g=new T.DodecahedronGeometry(1,1);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++) {
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i),r=1+N.n2(a*3+x,b*2+c)*.09;
      const square=v=>Math.sign(v)*Math.abs(v)**.58;
      p.setXYZ(i,w*square(a)*r,h*square(b)*r,d*square(c)*r);
    }
    g.rotateY(.51*(N.rnd()-.5)).translate(x,y,z);
    g.computeVertexNormals();
    rocks.push(g);
  }
  rock(0,8,-8.7,15,11,7.6);
  const sprays=[];
  for (const side of [-1,1]) {
    for (let i=0;i<11;i++) {
      const x=side*(10+N.rnd()*12), y=N.rnd()*13, z=-5+N.rnd()*5;
      rock(x,y,z,3+N.rnd()*3.2,4+N.rnd()*7,4+N.rnd()*3.6);
      sprays.push([x,y+6,z,3.7,2.4,3.2,42,3.1]);
    }
    for (let i=0;i<10;i++) {
      const x=side*(6+N.rnd()*17), z=6+N.rnd()*10;
      rock(x,1,z,1+N.rnd()*2.1,1+N.rnd()*3.6,1.65+N.rnd()*2.7);
    }
    for(let i=0;i<5;i++)sprays.push([side*(9+i*3),4+N.rnd()*3,7,3,2,3,48,2]);
  }
  for(let i=-4;i<=4;i++) {
    const x=i*4.23;
    rock(x,15,-6,4.7,3.6+N.rnd(),3.71);
    sprays.push([x,18.4,-6,3.74,1.84,3.5,56,2.21]);
  }
  const wall=mergeForms(T,rocks),pos=wall.attributes.position,colors=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const tint=.4+.25*N.n2(x*.51,z*.62+y)+.36*clamp(y/10);
    const moss=clamp(.3+wall.attributes.normal.getY(i)+N.n2(x/4,y/4));
    colors.push(.38*tint,(.39+.15*moss)*tint,(.36-.11*moss)*tint);
  }
  wall.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const cliff=new T.Mesh(wall,material);cliff.receiveShadow=cliff.castShadow=true;
  const leaves=foliageMaterial(T);
  group.add(cliff,new T.Mesh(leafCloud(T,sprays,47,'#99b94a'),leaves));

  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');
  g.fillStyle='rgba(115,208,204,.5)';g.fillRect(0,0,128,128);
  for(let i=0;i<330;i++) {
    const x=N.rnd()*128,y=N.rnd()*128,h=N.rnd()*37+12;
    for(const offset of [-128,0]) {
      const yy=y+offset, grad=g.createLinearGradient(0,yy,0,yy+h);
      grad.addColorStop(0,'rgba(225,242,239,0)');
      grad.addColorStop(.54,'rgba(235,253,255,.58)');
      grad.addColorStop(1,'rgba(225,242,239,0)');
      g.fillStyle=grad;g.fillRect(x,yy,1.5+N.rnd()*1.7,h);
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;
  const p=[],indices=[],uv=[],white=[];
  for(let i=0;i<14;i++) {
    const x=i*.92-6, phase=N.rnd(),w=.28+N.rnd()*.49;
    const lip=18.94+N.n2(x*.5,5)*.31, speed=7.1+phase*2.2;
    for(let j=0;j<=18;j++){
      const u=j/18;
      for(const side of [-1,1]){
        const k=p.length/3;
        p.push(x+side*w*(1+.29*u)+.19*N.n2(i*.75,j*.14),lip-19.7*u*u,-1.6+speed*u+.15*Math.sin(x*3+u*13));
        uv.push(.5+.49*side,phase+1-u*1.78);
        white.push(.66+.26*u,.85+.14*u,.86+.14*u);
        if(j && side===1)indices.push(k-3,k-1,k-2,k-1,k,k-2);
      }
    }
  }
  const water=new T.Mesh(surface(T,p,indices,white,uv),new T.MeshStandardMaterial({
    map,transparent:true,opacity:.94,vertexColors:true,side:T.DoubleSide,roughness:.38
  }));
  group.add(water);
  const mistGeo=new T.BufferGeometry();
  const points=new Float32Array(210*3);
  mistGeo.setAttribute('position',new T.BufferAttribute(points,3));
  const mist=new T.Points(mistGeo,new T.PointsMaterial({map:sprayMap,transparent:true,depthWrite:false,
    size:2.5,opacity:.56,color:0xd6f9f7}));
  mist.frustumCulled=false;group.add(mist);
  function update(dt,t,env) {
    map.offset.y=t*.84;
    leaves.userData.wind.value=t;
    mist.material.opacity=.56*(1-.86*env.night);
    for(let i=0;i<points.length/3;i++){
      const u=(t*(.42+.24*(i%7)/7)+i*.618)%1;
      points[3*i]=Math.sin(i*4.717)*(6.7+u*2);
      points[3*i+1]=1.25+u*(1-u)*(5+4*Math.cos(i));
      points[3*i+2]=5.95+Math.sin(i*22.91)*1.93+u*5;
    }
    mistGeo.attributes.position.needsUpdate=true;
  }
  const footprint=[[-16,-3,17],[0,-3,17],[16,-3,17],[-16,9,15],[16,9,15]].map(([x,z,r])=>({x,z,r}));
  return {mesh:group,radius:18,height:19,centreY:10,footprint,update};
}
