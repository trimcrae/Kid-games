// Permanent local characters in Grandma's house. They are not save slots,
// adoptable pets or stand-ins for a player's family. All locations are authored
// lot coordinates. The public game uses its shared west-street transform.
import * as THREE from './vendor/three.module.min.js';
import {GRANDMA,grandmaPoint,grandmaAssetBoxes,grandmaRooms} from './grandma-layout.mjs?v=20261129-grandma-west';
import {createCompanion,updateCompanion} from './companions.mjs?v=20260925-motion2';

const host=(id,name,species,body,accent,wait,rest,stops)=>({
  id:'grandma-house:'+id,name,pet:{name,species},palette:{body,accent},
  resident:{id,wait,rest,stops},
});
// Stops belong to walkable room interiors rather than the cosmetic furniture
// meshes. A new counter, chair or toy box can displace a stop, never the NPC
// into a wall or into an adjacent room. The locations are game art direction.
export const GRANDMA_RESIDENTS=[
 host('grandma','Grandma','puddlepop','#e69b6f','#ffe0bd',2.5,7,[
   ['Kitchen','kitchen',11.60,36.26,'look',9.8,35.65],
   ['Dining room','dining room',10.46,37.78,'look',12.1,37.96],
   ['Dining / entry side','entry',13.90,36.06,'look',13.01,34.6],
 ]),
 host('gg','GG','snorbit','#ae91bf','#f7dfdb',5.5,9,[
   ["GG's bedroom",'back room',16.05,35.63,'read',17.75,35.3],
   ['Upper hall','hallway',17.30,36.92,'look',15.8,36.80],
   ['Dining room','dining room',14.06,37.66,'sit',12.1,37.75],
 ]),
 host('todd','Grandpa Todd','blorb','#ab7554','#f2cf9e',.9,6,[
   ['Family room','Family Room',11.47,42.19,'look',12.1,40.4],
   ['Left sitting / TV room','sitting room',7.55,44.15,'sit',9.25,43.45],
   ['Family room','Family Room',13.67,44.63,'look',12.0,43.1],
 ]),
];

function standingSpot(world,avoid,box,x,z){
  const [x0,z0]=grandmaPoint(box.min[0]+.23,box.min[2]+.23);
  const [x1,z1]=grandmaPoint(box.max[0]-.23,box.max[2]-.23);
  const [cx,cz]=grandmaPoint(x,z);
  for(let ring=0;ring<=16;ring++){
    const r=ring*.095,count=ring?Math.ceil(2*Math.PI*r/.12):1;
    for(let k=0;k<count;k++){
      const px=cx+r*Math.cos(k/count*2*Math.PI),pz=cz+r*Math.sin(k/count*2*Math.PI);
      if(px<x0||px>x1||pz<z0||pz>z1)continue;
      const f=world.floor(px,pz,GRANDMA.floor);
      if(!Number.isFinite(f)||Math.abs(f-GRANDMA.floor)>.07||world.blocked(px,pz,f,0.075))continue;
      if(avoid.some(a=>Math.abs(a.y-f)<.55&&Math.hypot(a.x-px,a.z-pz)<.75))continue;
      return {x:px,y:f,z:pz};
    }
  }
  return null;
}
export function residentCompanion(person,{world,avoid=[],rooms=grandmaRooms}){
  const day=[];
  for(const [area,room,x,z,act,tx,tz] of person.resident.stops){
    const box=grandmaAssetBoxes.find(b=>b.name===area);
    const point=box&&standingSpot(world,avoid,box,x,z);
    if(!point)continue;
    const [fx,fz]=grandmaPoint(tx,tz);
    // An anchor's published room name can change without moving the floor.
    // Match the actual Rooms menu anchor inside this footprint instead of
    // sending GG back to a hard-coded, retired room name.
    const [x0,z0]=grandmaPoint(box.min[0],box.min[2]),[x1,z1]=grandmaPoint(box.max[0],box.max[2]);
    const roomAnchor=rooms.filter(r=>r[0]===GRANDMA.name&&Math.abs(r[4]-GRANDMA.floor)<.15&&
      r[2]>=x0&&r[2]<=x1&&-r[3]>=z0&&-r[3]<=z1).sort((a,b)=>
      Math.hypot(a[2]-point.x,-a[3]-point.z)-Math.hypot(b[2]-point.x,-b[3]-point.z))[0];
    day.push({room:roomAnchor?.[1]??("Grandma's "+room),act,...point,stand:point,up:false,face:Math.atan2(fx-point.x,fz-point.z)});
  }
  if(!day.length)return null; // no off-lot fallback or bogus spawn
  const c=createCompanion({id:person.id,day});
  c.dwell=person.resident.wait;c.residentRest=person.resident.rest;
  return c;
}
// In a late-evening game the named hosts still putter around. Only this
// household uses the shorter timetable; companions at the main house retain
// their original daily routines and night naps. Route finding, steering,
// paws, greetings and mobile reduced-motion settings are the shared system.
export function tickResident(c,dt,ctx){
  const mode=c.mode,spot=c.spot;
  const result=updateCompanion(c,dt,{...ctx,night:false});
  if(!c.spot?.temp&&c.mode==='at'&&(mode!==c.mode||spot!==c.spot))
    c.dwell=c.residentRest+(ctx.random||Math.random)()*4;
  return result;
}

// Silhouettes and accessories are merged into the creature's existing rig:
// no extra draw calls, persistent state, imported photos or external assets.
// Cloth follows the shoulder, waist and hip instead of a straight drum.
const garment=rows=>new THREE.LatheGeometry(rows.map(([y,r])=>new THREE.Vector2(r,y)),28);
const apron=garment([[-.133,.215],[-.124,.278],[-.109,.279],[-.088,.261],[-.035,.258],[.025,.269],[.07,.254],[.10,.222],[.128,.154],[.13,.12]]);
const vest=garment([[-.142,.180],[-.129,.252],[-.115,.258],[-.098,.247],[-.048,.260],[.022,.273],[.077,.258],[.112,.232],[.134,.198],[.145,.146]]);
const box=new THREE.BoxGeometry(1,1,1);
const glasses=new THREE.TorusGeometry(1,.115,7,22);
export function residentClothes(id){
  if(!id)return [];
  const parts=[],add=(bone,pos,size,color,shape,rot,rough=.87)=>parts.push({bone,pos,size,color,shape,rot,rough});
  if(id==='grandma'){
    // Butter-yellow pinafore with sage piping, a sewn pocket and cherry motif.
    add('torso',[0,.321,.01],[1,1,.86],'#dfb95e',apron);
    add('torso',[0,.270,.22],[.137,.067,.025],'#f2d884');
    add('torso',[0,.307,.237],[.248,.015,.028],'#8da57a',box);
    for(const side of [-1,1]){
      add('torso',[side*.088,.447,.176],[.024,.09,.023],'#e9ce7d',null,[.48,0,-side*.24]);
      add('torso',[side*.031,.266,.246],[.024,.023,.010],'#b9474a');
      add('torso',[side*.017,.294,.245],[.006,.019,.005],'#587244',null,[0,0,-side*.58]);
    }
    // A small teal kerchief on one ear.
    for(const side of [-1,1])add('earR',[.192+side*.049,.917,.067],[.055,.042,.024],'#588f86',null,[0,0,-side*.42]);
    add('earR',[.192,.919,.083],[.026,.027,.017],'#a3ccad');
  }else if(id==='gg'){
    // Dusty-rose wrap, shell buttons, a flower pin and open gold spectacles:
    // no opaque lens hides the rig's blinking eyes.
    add('torso',[0,.385,0],[.277,.153,.239],'#975d76');
    for(const side of [-1,1]){
      add('torso',[side*.084,.424,.209],[.127,.035,.026],'#c78994',null,[0,0,side*.48]);
      add('head',[side*.106,.70,.278],[.079,.069,.078],'#88623f',glasses,null,.41);
      add('head',[side*.184,.705,.212],[.009,.010,.072],'#A67C45',null,null,.42);
    }
    add('head',[0,.71,.278],[.031,.008,.009],'#a67c45',null,null,.42);
    add('torso',[0,.359,.243],[.014,.014,.007],'#e4ceaa',null,null,.5);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;
      add('torso',[-.106+.024*Math.cos(a),.461+.024*Math.sin(a),.229],[.021,.019,.009],'#f3d7c5');}
    add('torso',[-.106,.461,.242],[.017,.017,.008],'#dbb35b');
  }else if(id==='todd'){
    // Pine-green work vest with a cream placket, pocket and stitched brim cap.
    add('torso',[0,.332,.005],[1,1.07,.87],'#3f746a',vest);
    add('torso',[0,.335,.235],[.022,.171,.015],'#bca983',box);
    for(const side of [-1,1])add('torso',[side*.044,.452,.196],[.023,.076,.015],'#749083',null,[.58,0,-side*.60]);
    for(const y of [.29,.36,.424])add('torso',[0,y,.245],[.011,.011,.007],'#775b3f',null,null,.48);
    add('torso',[.114,.369,.211],[.072,.058,.014],'#305e55',box,[0,.39,0]);
    add('torso',[.114,.398,.212],[.078,.014,.018],'#9cb292',box,[0,.39,0]);
    add('head',[0,.845,-.006],[.238,.084,.204],'#74624d',null,[-.09,0,.05]);
    add('head',[0,.821,.153],[.196,.023,.106],'#584b40',null,[-.12,0,.04]);
    add('head',[.005,.925,-.014],[.024,.013,.023],'#ad9371');
  }
  return parts;
}
