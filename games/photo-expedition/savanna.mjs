// Sagittal landmarks, in metres. Each cross-section connects the dorsal
// contour (z,y) to the ventral contour (z,y) through its maximum half width.
// The sections turn upwards above the shoulder to follow the cervical spine.
import { makeLegs } from './limbs.mjs?v=wildlife-4';
import { createWalkRig } from './locomotion.mjs?v=wildlife-4';
import { giraffeHead } from './giraffe-head.mjs?v=wildlife-4';
import { zebraHead } from './zebra-head.mjs?v=wildlife-4';
import { savannaCoat, randomStream } from './savanna-coats.mjs?v=wildlife-4';

const zebra = [
  [-.87,1.06,0,    -.87,1.06],
  [-.85,1.20,.159, -.85,.947],
  [-.78,1.309,.241,-.78,.832],
  [-.64,1.37,.292, -.655,.770],
  [-.51,1.383,.295,-.51,.752],
  [-.31,1.338,.282,-.34,.704],
  [-.10,1.32,.316, -.145,.653],
  [ .08,1.335,.327, .043,.637],
  [ .257,1.37,.311, .23,.64],
  [ .411,1.411,.27, .408,.665],
  [ .52,1.436,.253, .622,.712],
  [ .60,1.48,.235,  .805,.835],
  [ .676,1.539,.199,.871,1.057],
  [ .742,1.593,.163,.918,1.231],
  [ .826,1.653,.138,.993,1.39],
  [ .91,1.696,.112, 1.10,1.49],
  [ .988,1.725,.093,1.151,1.558],
  [1.062,1.729,.074,1.17,1.61],
  [1.12,1.67,0,     1.12,1.67]
];

const giraffe = [
  [-1.18,2.22,0,   -1.18,2.22],
  [-1.16,2.355,.16,-1.16,2.09],
  [-1.08,2.482,.29,-1.076,1.94],
  [-.94,2.598,.364,-.938,1.857],
  [-.746,2.68,.381,-.72,1.84],
  [-.475,2.765,.38,-.49,1.82],
  [-.205,2.84,.433,-.223,1.755],
  [ .035,2.92,.456, .057,1.722],
  [ .25,2.996,.45,  .29,1.717],
  [ .416,3.051,.414,.536,1.746],
  [ .558,3.094,.387,.799,1.844],
  [ .67,3.155,.368,1.033,2.01],
  [ .767,3.266,.313,1.155,2.304],
  [ .873,3.457,.247,1.222,2.67],
  [1.005,3.724,.208,1.326,3.078],
  [1.167,4.036,.181,1.459,3.568],
  [1.325,4.379,.157,1.609,4.046],
  [1.474,4.695,.135,1.751,4.483],
  [1.594,4.913,.113,1.841,4.778],
  [1.674,4.987,.094,1.884,4.867],
  [1.81,4.92,0,     1.81,4.92]
];

function section(profile,s) {
  const k=Math.floor(s), f=s-k, row=i=>profile[Math.max(0,Math.min(i,profile.length-1))];
  return row(k).map((b,i)=>{
    const a=row(k-1)[i], c=row(k+1)[i], d=row(k+2)[i];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  });
}
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
const gaussian=(x,w)=>Math.exp(-((x/w)**2));

function weightedSurface(T,long) {
  const position=[], indices=[], joints=[], weights=[];
  const add=(x,y,z,s)=>{
    const a=smooth(9.45,13.75,s), b=smooth(13.25,long?17.9:16.5,s);
    position.push(x,y,z);
    joints.push(0,1,2,0);
    weights.push(1-a,a*(1-b),a*b,0);
  };
  function build(){
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(position,3));
    mesh.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
    mesh.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    return mesh;
  }
  return {add,indices,build};
}
function torso(T,profile,long,base) {
  const {add,indices,build}=weightedSurface(T,long), uv=[];
  const sides=40, rows=(profile.length-1)*4;
  let distance=0, prev;
  for(let i=0;i<=rows;i++){
    const s=i/4, [z,y,w,f,h]=section(profile,s);
    const dz=f-z, dy=h-y;
    const center=[(z+f)/2,(y+h)/2];
    if(i)distance+=Math.hypot(center[0]-prev[0],center[1]-prev[1]);
    prev=center;
    const circumference=Math.PI*Math.sqrt((w*w+.25*(dz*dz+dy*dy))/2);
    for(let j=0;j<=sides;j++){
      const angle=j*Math.PI*2/sides, side=Math.sin(angle), arc=Math.min(j,sides-j)*2/sides;
      const depth=.5-.5*Math.cos(angle);
      // Scapular ridge, hollow in front of the hip, and paired neck muscles.
      const shoulder=gaussian(s-9.7-2*depth,.85);
      const flank=gaussian(s-5.1,.77);
      const throat=smooth(11,14,s)*gaussian(depth-.7,.093);
      const shape=1+(.087*shoulder-.085*flank)*gaussian(depth-.54,.32)-.059*throat
        +.046*gaussian(s-3.1,1.65)*gaussian(depth-.32,.23);
      const x=w*side*shape;
      add(x,y-base+depth*dy,z+depth*dz,s);
      // An arc-length chart keeps markings the same scale as the neck tapers.
      if(long){
        const taper=smooth(15,19,s);
        uv.push(.02+(distance+.23*taper+.11*Math.cos(angle)*gaussian(s-12.7,2.4))/5.14,
          .5-(arc-.5)*circumference*(1+.4*taper)/2.02);
      }
      else uv.push(s/18,1-arc);
      if(i && j){
        const k=i*(sides+1)+j;
        indices.push(k-sides-2,k-1,k-sides-1,k-sides-1,k-1,k);
      }
    }
  }
  const geo=build(), n=geo.attributes.normal;
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  // Weld lighting along the spine, where the UV chart has a seam.
  for(let i=0;i<=rows;i++){
    const a=i*(sides+1), b=a+sides, v=new T.Vector3().fromBufferAttribute(n,a)
      .add(new T.Vector3().fromBufferAttribute(n,b)).normalize();
    n.setXYZ(a,0,v.y,v.z);n.setXYZ(b,0,v.y,v.z);
  }
  return geo;
}

// A continuous upright brush appears solid at field distance. At portrait
// distance its outline breaks into pointed locks that follow the same bones.
function mane(T,profile,long,base,map) {
  const {add,indices,build}=weightedSurface(T,long), colors=[], rnd=randomStream(78);
  const ink=new T.Color(), light=new T.Color('#f1e4c8');
  const start=long?9.38:9.66,end=long?18.82:16.57;
  const row=map.image.getContext('2d').getImageData(0,27,map.image.width,1).data;
  const strands=long?350:163;
  for(let i=0;i<strands;i++){
    const u=i/(strands-1),s=start+(end-start)*u;
    const [z,y]=section(profile,s),[f,h]=section(profile,s+.03);
    const angle=Math.atan2(h-y,f-z)+(long?.13:.066);
    const dy=Math.cos(angle),dz=-Math.sin(angle);
    const intensity=smooth(0,.24,u)*(1-.43*smooth(.86,1,u));
    const height=(long?.115:.109)*intensity*(.9+rnd()*.16);
    const pale=!long&&row[Math.floor(s/18*map.image.width)*4]>100;
    ink.set(long?(rnd()<.5?'#4d281c':'#724029'):(rnd()<.5?'#211b16':'#171516'));
    if(pale)ink.lerp(light,.83);
    const tilt=(rnd()-.5)*(long?.033:.015);
    const width=(long?.023:.017)*(.5+.5*intensity);
    const depth=long?.017:.012;
    for(let j=0;j<=2;j++){
      const p=j/2,len=(height+.019)*p-.019;
      for(let k=0;k<6;k++){
        const theta=k*Math.PI/3,off=Math.cos(theta)*depth*(1-.97*p**4);
        const x=width*Math.sin(theta)*(1-.95*p**4)+tilt*p;
        const v=colors.length/3;
        add(x,y-base+dy*len-dz*off,z+dz*len+dy*off,s);
        const shade=(j===0?.46:1)*(.87+.26*rnd());
        colors.push(ink.r*shade,ink.g*shade,ink.b*shade);
        if(j){
          const next=k===5?v-5:v+1;
          indices.push(v-6,next-6,v,v,next-6,next);
        }
      }
    }
    // Fine tapered flyaways scatter the outline between thicker locks.
    for (let k=0;k<3;k++) {
      const v=colors.length/3;
      const root=(rnd()-.5)*width*1.88;
      const tip=height*(.93+rnd()*.23);
      const drift=(rnd()-.5)*.014;
      const tint=.68+rnd()*.61;
      for(const sign of [-1,1,0]){
        const l=sign?height*.39:tip, off=sign*.003+drift;
        add(root+l*tilt*6,y-base+dy*l-dz*off,z+dz*l+dy*off,s);
        colors.push(ink.r*tint,ink.g*tint,ink.b*tint);
      }
      indices.push(v,v+1,v+2);
    }
  }
  const geometry=build();
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const brush=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.96,side:T.DoubleSide
  }));
  brush.castShadow=true;
  return brush;
}

function tail(T,long) {
  const {add,indices,build}=weightedSurface(T,long), colors=[], rnd=randomStream(146);
  const length=long?1.31:.91, root=new T.Group();
  root.position.set(0,long?2.467:1.264,long?-1.02:-.762);
  const radius=long?.048:.033, scale=long?1.45:1;
  // The dock clears the rump with a shallow S. Fine hairs grow out from
  // different heights so the transition to the switch has no hard collar.
  for(let i=0;i<41;i++){
    const hair=i>0,steps=hair?8:20,count=hair?4:10;
    const start=hair?(long?.53:.42)+.115*rnd():0;
    const end=hair?.84+.16*rnd():.78;
    const angle=rnd()*Math.PI*2, spread=Math.sqrt(rnd()),col=new T.Color();
    if(hair)col.set(['#191615','#2a201b','#36251b','#4d3828'][i%4]);
    for(let j=0;j<=steps;j++){
      const p=j/steps,u=start+p*(end-start), flare=spread*(.012+.047*Math.sin(p*2.64));
      if(!hair)col.set(long?(j%4<2?'#b36a3a':'#eac283'):(j%4===0?'#332a23':'#eadfc7'));
      const r=hair?.014*(1-p**2):radius*(1-.81*u);
      const z=scale*(-.168*(1-Math.exp(-u*10))+.018*Math.sin(6*u)-.044*u**3+(hair?Math.cos(angle)*flare:0));
      const x=scale*(.04*u*u+(hair?Math.sin(angle)*flare:0));
      for(let k=0;k<count;k++){
        const a=k*2*Math.PI/count,v=colors.length/3;
        add(x+Math.sin(a)*r,-length*u,z+Math.cos(a)*r,0);
        colors.push(col.r,col.g,col.b);
        if(j){
          const n=k===count-1?v+1-count:v+1;
          indices.push(v-count,v,n-count,n-count,v,n);
        }
      }
    }
  }
  const geo=build();
  geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.98,side:T.DoubleSide}));
  mesh.castShadow=true;
  root.add(mesh);
  return root;
}

export function bindGrazer(T,parts) {
  const skeleton=new T.Skeleton(parts.spine);
  parts.coatBody.bind(skeleton);
  if(parts.crest)parts.crest.bind(skeleton,parts.coatBody.bindMatrix);
}

export function makeGrazer(T,id,S) {
  const long=id==='giraffe', profile=long?giraffe:zebra, base=long?2.385:1.035;
  const group=new T.Group();
  group.rotation.order='YXZ';
  const parts={legs:[],knees:[],legSpecs:[],wings:[],fins:[],spine:[],browse:long,feed:0};
  const skin=savannaCoat(T,long);
  const body=parts.coatBody=new T.SkinnedMesh(torso(T,profile,long,base),skin);
  body.position.y=base;
  body.castShadow=true;
  group.add(body);
  const joints=long?[[0,base],[.72,2.76],[1.24,3.78],[1.75,4.88]]
    :[[0,base],[.557,1.142],[.837,1.41],[1.08,1.64]];
  let parent=body;
  for(const [i,[z,y]] of joints.entries()){
    const bone=new T.Bone();
    if(i)bone.position.set(0,y-joints[i-1][1],z-joints[i-1][0]);
    parent.add(bone);
    parts.spine.push(bone);
    parent=bone;
  }
  parts.neck=parts.spine[1];
  parts.head=(long?giraffeHead:zebraHead)(T,parts);
  parent.add(parts.head);
  parts.crest=mane(T,profile,long,base,skin.map);
  body.add(parts.crest);
  parts.tail=tail(T,long);
  group.add(parts.tail);
  bindGrazer(T,parts);
  const legs=makeLegs(T,id,S,skin,body,base,long?.462:.318,long?.61:.39,S.len*.5,true);
  for(const leg of legs){
    const limb=leg.upper.parent;
    group.add(limb);parts.legs.push(limb);
  }
  parts.walk=createWalkRig(T,legs);
  return {group,parts,spec:S,radius:long?1.52:1.15,height:long?5.34:1.89,eyeY:long?4.98:1.63};
}

export function animateGrazer(cr,t,moving,dt) {
  const p=cr.parts, long=p.browse, seed=cr.seed||0;
  const phase=p.walk.phase*Math.PI*2;
  const step=moving?Math.sin(phase*2-.7):0;
  p.feed+=((cr.grazing?1:0)-p.feed)*(1-Math.exp(-dt*(long?2.2:3.1)));
  const feed=p.feed;
  const nibble=feed*Math.sin(3.8*t+seed);
  const breath=Math.sin(1.73*t+seed);
  const base=p.spine[1],mid=p.spine[2];
  base.rotation.x=(long?-.129:1.56)*feed+.006*breath+.011*nibble+step*(long?.009:.036);
  mid.rotation.x=(long?-.064:.52)*feed-.009*breath+step*(long?.008:.024);
  base.rotation.z=long&&moving?.016*Math.sin(phase):0;
  p.head.rotation.x=-base.rotation.x-mid.rotation.x+(long?-.24:.70)*feed-.044*nibble
    +step*(long?.032:.05)+.026*Math.sin(t*1.37+seed);
  p.head.rotation.y=Math.sin(t*.67+seed)*(moving?.055:.242);
  const swish=Math.sin(t*1.64+seed);
  p.tail.rotation.z=.09*swish+.25*swish**11+(moving?.062*Math.sin(phase-.5):0);
  p.tail.rotation.x=.014+.042*Math.sin(2.16*t+seed)+(moving?.054+.026*step:0);
  for(const [i,ear] of p.ears.entries()){
    const flick=Math.max(0,Math.sin(t*1.74+seed+1.32*i))**24;
    ear.rotation.y=ear.userData.rest+(i?1:-1)*(.31*flick+.047*breath);
  }
}
