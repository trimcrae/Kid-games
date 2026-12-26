import * as THREE from './vendor/three.module.min.js';
import {kimClearing} from './master-kim-layout.mjs?v=20261103-studio-life';
import {grandmaClearing,GRANDMA_STAIR_VOID} from './grandma-layout.mjs?v=20261129-grandma-west';
// (The same URL as walkthrough.js and lighting.mjs, so the shared light
// uniforms — the exterior dim and the leaf fill — are one copy.)
import {EXTERIOR,FOLIAGE} from './materials.mjs?v=20260916-light';

// The exported garden ends at the property line. Beyond it a stand of
// native Rochester trees wraps around the side lawns and Craepet Street.
// Planting is visual only. The walking world and camera guard keep their
// existing boundaries. The legacy module and diagnostic names stay stable.
const GROUND=-.82;
// The lot, in scene metres (x, z): the lawns and Craepet Street's ground.
const LOT={minX:-9,maxX:23};
// Under the house the basement is below grade: the ground plane leaves it out.
const CELLAR={minX:-.8,maxX:17.3,minZ:-9.8,maxZ:7.4};

// Deterministic randomness: the jungle is the same every visit.
function rng(seed){let s=seed>>>0||1;return ()=>{s+=0x6D2B79F5;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}

const FLOWERS=['#ff5f8f','#ff9f43','#ffe14d','#c86dff','#ff4d4d','#ff7ad9'];
// --- Parts: a geometry, a transform, a colour and how much it sways ---------
const _q=new THREE.Quaternion(),_qx=new THREE.Quaternion(),_e=new THREE.Euler(),_one=new THREE.Vector3(1,1,1),_v=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0);
function part(geo,x,y,z,color,{yaw=0,tilt=0,roll=0,scale=null,sway=0,shade=null}={}){
  // tilt (about x) first, then yaw (about y): a leaf leans out, then turns.
  _q.setFromAxisAngle(_up,yaw).multiply(_qx.setFromEuler(_e.set(tilt,0,roll)));
  const matrix=new THREE.Matrix4().compose(_v.set(x,y,z),_q,scale||_one);
  return {geo,color,sway,shade,matrix};
}
// Folded leaves in uneven clusters let the sky show through.
function leafyCrown(radius,sy=1,count=100){
  const r=rng(Math.round(radius*10007+sy*7919)),pos=new Float32Array(count*36);
  const rotation=new THREE.Quaternion(),center=new THREE.Vector3();
  const blade=Array.from({length:5},()=>new THREE.Vector3());
  const order=[0,1,2,0,2,3,1,4,2,2,4,3];
  const lobes=Array.from({length:5},(_,i)=>{
    const a=i*2.39996;return new THREE.Vector3(Math.cos(a)*.46,(r()-.5)*.5,Math.sin(a)*.46);
  });
  for(let i=0;i<count;i++){
    const lobe=lobes[i%5],a=r()*Math.PI*2,y=r()*2-1,spread=Math.sqrt(1-y*y);
    center.set(lobe.x+Math.cos(a)*spread*.62,lobe.y+y*.66,lobe.z+Math.sin(a)*spread*.62);
    center.multiplyScalar(radius);center.y*=sy;
    rotation.setFromEuler(_e.set((r()-.5)*1.4,r()*Math.PI*2,(r()-.5)*1.3));
    const length=radius*(.25+r()*.16),width=length*(.38+r()*.15);
    blade[0].set(0,0,-length);blade[1].set(-width,0,0);blade[2].set(0,length*.12,0);
    blade[3].set(width,0,0);blade[4].set(0,0,length);
    for(const v of blade)v.applyQuaternion(rotation).add(center);
    for(let k=0;k<order.length;k++)blade[order[k]].toArray(pos,i*36+k*3);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geo.computeVertexNormals();return geo;
}

// Merge parts into one geometry: position, normal, colour and sway per vertex.
// Shade a crown by relative height and surface direction, preserving
// the per-vertex colours on detailed flower patches.
export function mergePlantParts(parts){
  const baked=[];let count=0;
  for(const p of parts){const g=p.geo.index?p.geo.toNonIndexed():p.geo;if(g!==p.geo)p.geo.dispose();g.applyMatrix4(p.matrix);count+=g.attributes.position.count;baked.push({g,p});}
  const pos=new Float32Array(count*3),nor=new Float32Array(count*3),col=new Float32Array(count*3),sway=new Float32Array(count);
  const c=new THREE.Color(),dark=new THREE.Color(),light=new THREE.Color();let o=0;
  for(const {g,p} of baked){
    const n=g.attributes.position.count,na=g.attributes.normal.array;
    pos.set(g.attributes.position.array,o*3);nor.set(na,o*3);
    if(g.attributes.color){
      col.set(g.attributes.color.array,o*3);
      sway.fill(p.sway,o,o+n);
      o+=n;g.dispose();continue;
    }
    // Canopy occlusion follows the height within this crown. Folded
    // leaves tilt in every direction, so a normal alone is a poor guide.
    let low,invHeight;
    if(p.shade){
      dark.set(p.shade[0]);light.set(p.shade[1]);
      g.computeBoundingBox();low=g.boundingBox.min.y;
      invHeight=1/Math.max(.01,g.boundingBox.max.y-low);
    }else c.set(p.color);
    for(let i=0;i<n;i++){
      if(p.shade){
        const h=(g.attributes.position.array[i*3+1]-low)*invHeight;
        const f=THREE.MathUtils.clamp(.92*h+.14*na[i*3+1],0,1);
        c.copy(dark).lerp(light,f);
        c.r*=.82+.48*h;c.g*=.94+.16*h;c.b*=1.2-.33*h;
      }
      col[(o+i)*3]=c.r;col[(o+i)*3+1]=c.g;col[(o+i)*3+2]=c.b;sway[o+i]=p.sway;
    }
    o+=n;g.dispose();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('sway',new THREE.BufferAttribute(sway,1));
  geo.computeBoundingSphere();geo.computeBoundingBox();return geo;
}

// A border of lupine leaves and cup-shaped flowers. A whole patch writes
// straight into one buffer, even the stems, centres and folded petal tips.
// Both the cottage beds and the jungle edge use this same geometry.
export function flowerPatch(x,y,z,width,depth,height,count,seed,palette=FLOWERS){
  const random=rng(seed),positions=[],colors=[],pigment=new THREE.Color();
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  function tri(a,b,c,shade=1){
    positions.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    for(let i=0;i<3;i++)colors.push(pigment.r*shade,pigment.g*shade,pigment.b*shade);
  }
  for(let i=0;i<count;i++){
    const h=height*(.58+.5*random()),radius=Math.min(.105,height*.27)*(.76+.45*random());
    const base=vec(width*((i+random())/count-.5),0,(random()-.5)*depth);
    const centre=base.clone().add(vec((random()-.5)*h*.43,h,(random()-.5)*h*.43));
    pigment.set('#447431');
    tri(base,base.clone().add(vec(.014,0,.007)),centre);
    tri(base,base.clone().add(vec(-.007,0,.014)),centre);
    for(let j=0;j<6;j++){
      const a=random()*6.28,d=h*(.3+.32*random()),dx=d*Math.cos(a),dz=d*Math.sin(a);
      const root=base.clone().lerp(centre,random()*.38);
      const tip=root.clone().add(vec(dx,h*(.33+.3*random()),dz));
      const mid=root.clone().lerp(tip,.5);mid.y+=.12*h;
      const l=mid.clone().add(vec(-dz*.23,0,dx*.23)),r=mid.clone().add(vec(dz*.23,0,-dx*.23));
      pigment.set(['#497d38','#7fb63a','#386e42','#82ab4a'][j%4]);
      tri(root,l,tip,.68);tri(root,tip,r,1.1);
    }
    // Tilt the flowers toward different parts of the sky. Keep enough
    // facing the street to read as open blossoms from the pet's low view.
    const normal=vec(random()-.5,.37+random(),random()-.95).normalize();
    const right=vec(1,0,0).cross(normal).normalize(),up=normal.clone().cross(right);
    const point=(angle,r,lift)=>centre.clone().addScaledVector(right,radius*r*Math.cos(angle))
      .addScaledVector(up,radius*r*Math.sin(angle)).addScaledVector(normal,radius*lift);
    const petals=5+i%2,tint=palette[Math.floor(random()*palette.length)],a0=random()*6.28;
    const pollen=point(0,0,.37);
    for(let k=0;k<petals;k++){
      const a=a0+k*2*Math.PI/petals,half=Math.PI/petals;
      const l=point(a-half,.64,.15),r=point(a+half,.64,.15);
      const t=point(a-.3,1,.37),b=point(a+.3,1,.37);
      pigment.set(tint);
      tri(centre,l,t,.85);tri(centre,t,b,1.1);tri(centre,b,r);
      pigment.set('#ffc21b');
      tri(point(a-half,.38,.12),point(a+half,.38,.12),pollen);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return part(geo,x,y,z,null,{sway:.12});
}

// Small shrubs and the cottage trees use just a few sprays of leaves
// over a dense centre, with the same shaded crowns as the jungle.
export function gardenShrub(x,y,z,radius,color,sy=.8){
  return part(leafyCrown(radius,sy,42),x,y,z,color,{shade:['#1f4c32',color],sway:.16});
}

// Sugar maple, red maple, birch, oak and serviceberry. Each tree keeps its
// species, outline and branches year-round. Only the leaf batch changes.
const SPECIES=[
  {wood:'#685746',spring:'#aace54',summer:'#78ac43',autumn:'#f18b24'},
  {wood:'#66574e',spring:'#aac45b',summer:'#4c9646',autumn:'#cc3034'},
  {wood:'#c3bca7',spring:'#bad672',summer:'#90b950',autumn:'#f8bb25'},
  {wood:'#4b403a',spring:'#9eb652',summer:'#508640',autumn:'#b95323'},
  {wood:'#6e5850',spring:'#ffe4e2',summer:'#6ba349',autumn:'#d94d23'}
];
const TAU=2*Math.PI;
const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
function offset(p,a,d,h){
  return vec(p.x+Math.cos(a)*d,p.y+h,p.z+Math.sin(a)*d);
}

// Emit tapered limbs straight into a single buffer. Fine terminal twigs
// use three triangles apiece, thicker wood gets smooth radial normals.
function branches(){
  const positions=[],normals=[],colors=[],indices=[];
  const dir=vec(),u=vec(),v=vec(),normal=vec(),color=new THREE.Color();
  function limb(start,end,w,tip,bark,n=3){
    dir.subVectors(end,start).normalize();
    u.set(Math.abs(dir.x)<.9?1:0,0,Math.abs(dir.x)<.9?0:1).cross(dir).normalize();
    v.crossVectors(dir,u);
    color.set(bark);
    const base=positions.length/3;
    for(let i=0;i<n;i++){
      const a=TAU*i/n;
      normal.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
      for(let k=0;k<2;k++){
        const p=k?end:start,r=k?tip:w;
        positions.push(p.x+normal.x*r,p.y+normal.y*r,p.z+normal.z*r);
        normals.push(normal.x,normal.y,normal.z);
        colors.push(color.r,color.g,color.b);
      }
      const b=base+2*i,c=base+2*((i+1)%n);
      indices.push(b,c,b+1);
      if(tip>0)indices.push(b+1,c,c+1);
    }
  }
  function finish(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeBoundingSphere();
    return g;
  }
  return {limb,finish};
}

// Whorls of overlapping, ragged boughs. The folded, upturned tips pick
// up the sky while the shaded skirts stay a dark blue-green all year.
function spruce({x,z,h,radius,seed}){
  const r=rng(seed),pos=[],colors=[];
  const needles=new THREE.Color(seed%2?'#36735b':'#285b52');
  function vertex(p,t){
    pos.push(p.x,p.y,p.z);colors.push(needles.r*t,needles.g*t,needles.b*t);
  }
  for(let level=0;level<12;level++){
    const t=level/12,y=GROUND+h*(.22+.77*t),reach=radius*(1-t)**.8;
    const a0=r()*TAU,n=9-Math.floor(4*t);
    for(let i=0;i<n;i++){
      const a=a0+i*TAU/n,len=reach*(.75+.38*r());
      const high=vec(x,y+.108*h,z),base=vec(x,y,z);
      const ridge=offset(base,a,len*.62,.027*h),tip=offset(base,a,len,-h*(.01+.06*r())*(1-t));
      const light=.74+r()*.43+t*.28;
      for(const s of [-1,1]){
        const edge=offset(base,a+s*3.9/n,len*.8,-h*(.025+.048*r())*(1-t));
        const tooth=offset(base,a+s*2/n,len*.88,-.014*h);
        vertex(high,light);vertex(ridge,light);vertex(edge,.4);
        vertex(ridge,light);vertex(edge,.42);vertex(tooth,.8);
        vertex(ridge,light);vertex(tip,light);vertex(tooth,.8);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return part(g,0,0,0,null,{sway:.16});
}

// A scattering of curled leaves under each deciduous tree. Keep them off
// the wind shader so they stay grounded even when the canopy moves.
function fallenLeaves(sites){
  const pos=[],colors=[],c=new THREE.Color();
  for(const {x,z,seed,radius,evergreen} of sites){
    if(evergreen)continue;
    const r=rng(seed+8111);
    for(let i=0;i<65;i++){
      const p=offset(vec(x,GROUND+.007,z),r()*TAU,radius*(.14+r()*.95),r()*.012);
      const length=.045+.064*r(),a=r()*TAU;
      const base=offset(p,a,-length,0),tip=offset(p,a,length,.008);
      c.set(SPECIES[seed%SPECIES.length].autumn).offsetHSL((r()-.5)*.12,0,-r()*.15);
      for(const side of [-1,1]){
        const edge=offset(p,a+side*Math.PI/2,length*.54,.022*r());
        for(const v of [base,edge,tip]){
          pos.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
        }
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return part(g,0,0,0,null);
}

// Where the house exporter stops at each fruit-tree bough, add finer
// forks. These attach to the real branch tips from models/house/yard.py.
// Include the stems beneath the six clipped shrubs in the same wood batch.
function yardBranches(){
  const wood=branches(),r=rng(3928);
  for(const [x,z,h,w] of [[6.4,7.1,2.65,1.5],[12.9,4.3,2.80,1.4]]){
    for(let i=0;i<18;i++){
      const a=-2.4*i,reach=w*.45*(1-.5*i/18);
      const stem=vec(x,GROUND+.65+i*(h-.85)/18,z);
      const end=offset(stem,a,reach,.3);
      for(const side of [-1,1]){
        const from=side<0?end:stem.clone().lerp(end,.53+.2*r());
        const knot=offset(from,a+side*1.23,.08+.08*r(),.07+.08*r());
        wood.limb(from,knot,.009,.005,'#503b33',4);
        wood.limb(knot,offset(knot,a+side*.8,.08,.06+.1*r()),.005,0,'#713f34');
        wood.limb(knot,offset(knot,a+side*2.1,.08,.04+.06*r()),.005,0,'#692e22');
      }
    }
  }
  for(let i=0;i<6;i++){
    const foot=vec(3.9+i%2*.9,GROUND,4.2+Math.floor(i/2));
    for(let j=0;j<17;j++){
      const a=j*2.4,d=.02+.27*r(),start=offset(foot,a,d*.34,0);
      const knee=offset(start,a,d,.19+.18*r());
      wood.limb(start,knee,.016,.009,'#653c2f',4);
      for(const side of [-1,1]){
        const top=offset(knee,a+side*1.34,.09,.07+.12*r());
        wood.limb(knee,top,.009,.004,'#853c2d');
        wood.limb(top,offset(top,a,.07,.04+.05*r()),.005,0,'#983529');
      }
    }
  }
  return wood;
}

export function nativeTrees(sites,wood=branches()){
  const canopies=[],conifers=[];
  for(const site of sites){
    const {x,z,h,radius,seed,street}=site,r=rng(seed);
    const root=vec(x,GROUND-.04,z);
    if(site.evergreen){
      wood.limb(root,vec(x,GROUND+h*.96,z),h*.019,.014,'#614837',7);
      conifers.push(site);continue;
    }
    const variety=SPECIES[seed%SPECIES.length];
    const bark=variety.wood,twigs='#57433b',limbs=street?10:8;
    const radius0=h*(street ? .025 : .019),heading=r()*TAU;
    let joint=root;
    // Alternate the boughs up a crooked central leader. The lower, longer
    // limbs fork outward first, the outermost twigs turn back to the light.
    for(let i=0;i<limbs;i++){
      const t=i/limbs,a=heading+i*2.4+r()*.55;
      const start=offset(root,heading+t*2,radius*(.05+t*.18)+r()*.14, h*(.34+t*.59));
      const width=radius0*(1-t*.91);
      wood.limb(joint,start,width*(i?1.16:1.28),width,bark,7);
      joint=start;
      const reach=radius*(.74+r()*.28)*Math.sqrt(1-t*t);
      const rise=h*(.17+.12*r())*(1-t*.55);
      const elbow=offset(start,a,reach*.45,rise*.32);
      const fork=offset(elbow,a+r()*.55-.27,reach*.28,rise*.45);
      wood.limb(start,elbow,width*.69,width*.43,bark,5);
      wood.limb(elbow,fork,width*.46,width*.27,bark,4);
      for(const s of [-1,0,1]){
        const angle=a+s*(.72+r()*.82);
        const from=s===-1?elbow:fork;
        const to=offset(from,angle,reach*(.21+.27*r()),h*(.07+.12*r()));
        const knot=offset(from,angle-.25,reach*.17,(to.y-from.y)*.37);
        wood.limb(from,knot,h*.0048,h*.003,twigs,4);
        wood.limb(knot,to,h*.003,h*.0012,twigs);
        for(const side of [-1,1]){
          const dir=angle+side*(.9+.44*r());
          const tip=offset(knot,dir,radius*(.13+.22*r()),h*(.03+.09*r()));
          wood.limb(knot,tip,h*.0026,h*.0011,twigs);
          wood.limb(tip,offset(tip,dir-side*.6,radius*.13,h*(.035+.05*r())),h*.0016,0,twigs);
          wood.limb(to,offset(to,dir,radius*(.06+.14*r()),h*(.02+.07*r())),h*.0018,0,twigs);
          if(street){
            const midpoint=knot.clone().lerp(tip,.57);
            wood.limb(midpoint,offset(midpoint,dir+.94,radius*.18,h*.068),h*.0018,0,twigs);
          }
        }
        canopies.push({p:to,radius:radius*(.27+.15*r()),variety,street,seed:seed*41+i*3+s});
      }
    }
  }
  const trunk=part(wood.finish(),0,0,0,null);
  function leaves(season){
    const parts=conifers.map(spruce);
    if(season==='winter')return parts;
    if(season==='autumn')parts.push(fallenLeaves(sites));
    for(const {p,radius,variety,street,seed} of canopies){
      const r=rng(seed),bud=season==='spring',tint=new THREE.Color(variety[season]);
      tint.offsetHSL((r()-.5)*.044,0,(r()-.5)*.105);
      const size=radius*(bud ? .71 : 1);
      const g=leafyCrown(size,.87,bud?12:street?33:19);
      parts.push(part(g,p.x,p.y,p.z,tint,{yaw:r()*TAU,sway:.31,
        shade:[tint.clone().multiplyScalar(bud ? .47 : .26),tint]}));
    }
    return parts;
  }
  return {trunk,leaves};
}

// The planting plan is independent of weather, dates and the number of
// leaves each tree carries. Leave the playable lot and both clearings open.
function forestPlan(){
  const r=rng(20260918),sites=[];
  function tree(x,z,tall=false){
    if(kimClearing(x,z,7)||grandmaClearing(x,z,5))return;
    const evergreen=r()<.22;
    const h=(tall?12:7.8)+r()*(tall?5:3.2);
    sites.push({x,z,h,radius:h*(evergreen ? .16 : .28+r()*.1),seed:1+Math.floor(r()*100000),evergreen});
  }
  for(const [z,step] of [[-32,3.6],[-38,4.2],[-45,4.8],[35.5,3.7],[41,4.7]]){
    for(let x=-22;x<=38;x+=step)tree(x+r()*1.5,z+r()*2-1,Math.abs(z)>37);
  }
  for(const side of [-1,1]){
    const edge=side<0?LOT.minX:LOT.maxX;
    for(let z=-26;z<=30;z+=3.8){
      if(z<5||r()<.63)tree(edge+side*(5+r()*2),z+r()*1.5);
      tree(edge+side*(13+r()*3),z+r()*2,true);
    }
  }
  return sites;
}

export const turf={winter:'#b1a58a',spring:'#93b955',summer:'#7ba54c',autumn:'#abab54'};

function garden(trees,season){
  const leaf=trees.leaves(season),edge=rng(65476);
  if(season==='winter')return mergePlantParts(leaf);
  const hedge=season==='autumn'?['#bf6627','#8d532c','#a13226']:season==='spring'?
    ['#8caf4d','#72993f','#78973a']:['#2b6332','#2f6f35','#26592f'];
  for(let i=0;i<66;i++){
    const x=i<30?-22+2*i:i%2?-12:25;
    const z=i<30?-32-edge()*3:-28+Math.floor((i-30)/2)*2;
    if(kimClearing(x,z,3)||grandmaClearing(x,z,3))continue;
    const size=1.3+edge()*1.3;
    leaf.push(gardenShrub(x,GROUND+size*.65,z,size,hedge[i%3],.93));
  }
  if(season==='autumn'){
    leaf.push(fallenLeaves([[10,12,3.5],[6.4,7.1,.95],[12.9,4.3,.85],[-5.6,-20.2,3.8],
      [16.4,-26,3.6],[22,-18.7,3.4]].map(([x,z,radius],seed)=>({x,z,radius,seed}))));
    return mergePlantParts(leaf);
  }
  for(let i=0;i<18;i++){
    const x=-9+i*1.8,z=-28.7-edge()*.32;
    if(!kimClearing(x,z,2)&&!grandmaClearing(x,z,2)){
      leaf.push(flowerPatch(x,GROUND,z,1.45,.48,.42+edge()*.32,7,211+i));
    }
  }
  // The existing mulch beds, saplings and grass by the front walk.
  // Flowers share the jungle's wind and draw call, and stop at the pavers.
  const border=['#fff8d7','#ff5057','#ffac3b','#db73d4'];
  for(let i=0;i<6;i++){
    leaf.push(flowerPatch(4.41,-.777,4.45+i*.48,1.8,.37,.29,9,223+i,border));
    leaf.push(flowerPatch(7.79,-.777,2.99+i*.23,1.3,.21,.34,7,231+i,border));
  }
  for(const [x,z] of [[6.42,7.15],[12.92,4.35]]){
    for(let i=0;i<10;i++){
      const angle=i*Math.PI*.2;
      leaf.push(flowerPatch(x+.49*Math.cos(angle),GROUND,z+.49*Math.sin(angle),.26,.24,.22,3,278+i,border));
    }
  }
  for(let i=0;i<35;i++){
    const x=-.2+edge()*20,z=7.3+edge()*6.7;
    leaf.push(flowerPatch(x,GROUND,z,.65,.46,.125,3,296+i,['#fffcea','#ffdb50']));
  }
  return mergePlantParts(leaf);
}

export function createJungle(scene,{reducedMotion=false,season='summer'}={}){
  const trees=nativeTrees(forestPlan(),yardBranches());
  const r=rng(20260918),j=a=>(r()-.5)*a;
  // Materials: vertex colours; leaves are two-sided and sway; both follow the
  // house's exterior dim (moonlit garden seen from a lit room) and the leaves
  // take the same after-dark fill as the yard's own trees.
  const time={value:0};
  function jungleMaterial(leaves){
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0,side:leaves?THREE.DoubleSide:THREE.FrontSide});
    material.customProgramCacheKey=()=>leaves?'jungle-leaf':'jungle-solid';
    material.onBeforeCompile=shader=>{
      shader.uniforms.houseExteriorDim=EXTERIOR.dim;shader.uniforms.jungleTime=time;shader.uniforms.houseLeafFill=FOLIAGE.fill;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
          attribute float sway;uniform float jungleTime;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          if(sway>0.0){
            float t=jungleTime,ph=position.x*.35+position.z*.27;
            transformed.x+=sway*(.11*sin(t*.9+ph)+.04*sin(t*2.3+ph*2.1));
            transformed.z+=sway*(.08*cos(t*.7+ph*1.3)+.03*sin(t*1.9+ph));
            transformed.y+=sway*.03*sin(t*1.4+ph*1.7);
          }`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
          uniform float houseExteriorDim;uniform float houseLeafFill;`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          ${leaves?'totalEmissiveRadiance+=diffuseColor.rgb*houseLeafFill*.7;':''}`)
        .replace('#include <opaque_fragment>',`outgoingLight*=houseExteriorDim;
          #include <opaque_fragment>`);
    };
    return material;
  }
  const group=new THREE.Group();group.name='Jungle';scene.add(group);
  function mesh(geo,material,{shadow=true,layer1=true}={}){
    const m=new THREE.Mesh(geo,material);m.castShadow=shadow;m.receiveShadow=shadow;
    if(layer1)m.layers.enable(1);group.add(m);return m;
  }
  const solidMaterial=jungleMaterial(false);
  // The wood is already in world space. Keep the shared vertices of each limb.
  const trunk=trees.trunk.geo;
  trunk.setAttribute('sway',new THREE.BufferAttribute(new Float32Array(trunk.attributes.position.count),1));
  const solidMesh=mesh(trunk,solidMaterial);
  const leafMesh=mesh(garden(trees,season),jungleMaterial(true));
  // The clock for the sway (one uniform, no per-frame work otherwise).
  leafMesh.onBeforeRender=()=>{if(!reducedMotion)time.value=(performance.now()*.001)%10000;};

  // The ground: one big plane a hair under the lawns (they overlap it, so no
  // seam shows) with the basement's footprint cut out.
  const R=170,shape=new THREE.Shape();
  shape.moveTo(-R,-R);shape.lineTo(R,-R);shape.lineTo(R,R);shape.lineTo(-R,R);shape.closePath();
  for(const cut of [CELLAR,GRANDMA_STAIR_VOID]){
    const hole=new THREE.Path();hole.moveTo(cut.minX,-cut.maxZ);hole.lineTo(cut.maxX,-cut.maxZ);hole.lineTo(cut.maxX,-cut.minZ);hole.lineTo(cut.minX,-cut.minZ);hole.closePath();
    shape.holes.push(hole);
  }
  const groundGeo=new THREE.ShapeGeometry(shape);groundGeo.rotateX(-Math.PI/2);groundGeo.translate(0,GROUND-.015,0);
  // Same material as the trunks (vertex colours, the exterior dim): it needs a
  // colour and a zero sway per vertex.
  const gn=groundGeo.attributes.position.count,gc=new Float32Array(gn*3);
  groundGeo.setAttribute('color',new THREE.BufferAttribute(gc,3));groundGeo.setAttribute('sway',new THREE.BufferAttribute(new Float32Array(gn),1));
  const ground=mesh(groundGeo,solidMaterial);ground.castShadow=false;

  // Misty hills on the horizon, all round: mostly fog, so they read as
  // distance rather than as a wall.
  const hills=[];
  for(let k=0;k<18;k++){
    const a=k*Math.PI*2/18+j(.12),dist=54+r()*12,cx=6+Math.cos(a)*dist,cz=-4+Math.sin(a)*dist;
    const rx=14+r()*14,ry=6+r()*9,rz=10+r()*10;
    const g=new THREE.SphereGeometry(1,14,8);g.scale(rx,ry,rz);
    const p=part(g,cx,GROUND-ry*.3,cz,null,{yaw:r()*Math.PI,shade:['#9c9fa6',k%2?'#f8f9fd':'#dce4f2']});
    if(kimClearing(cx,cz,Math.max(rx,rz))||grandmaClearing(cx,cz,Math.max(rx,rz)))g.dispose();else hills.push(p);
  }
  const hillMesh=mesh(mergePlantParts(hills),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),{shadow:false});
  hillMesh.geometry.deleteAttribute('sway');

  function landscape(){
    const earth=new THREE.Color(turf[season]).multiplyScalar(.82);
    for(let i=0;i<gn;i++)earth.toArray(gc,3*i);
    groundGeo.attributes.color.needsUpdate=true;
    hillMesh.material.color.set({winter:'#878086',spring:'#7f9c58',summer:'#55804e',autumn:'#a96a36'}[season]);
  }
  landscape();
  function setSeason(next){
    if(next===season||!Object.hasOwn(turf,next))return;
    const previous=leafMesh.geometry;
    leafMesh.geometry=garden(trees,next);
    previous.dispose();
    season=next;
    landscape();
  }
  return {group,setSeason,
    // Triangle count, for the diagnostics snapshot.
    get triangles(){return [solidMesh,leafMesh,hillMesh,ground].reduce((n,m)=>n+(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3,0);},
    dispose(){scene.remove(group);group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}};
}
