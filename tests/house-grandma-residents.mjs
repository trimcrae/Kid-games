import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../house-test/vendor/three.module.min.js';
import {WalkingWorld} from '../house-test/physics.mjs';
import {creature,PET_SCALE,disposeCreature} from '../house-test/creatures.mjs';
import {GRANDMA_RESIDENTS,residentClothes,residentCompanion,tickResident} from '../house-test/grandma-residents.mjs';
import {grandmaBoxes,grandmaRooms,grandmaPoint,GRANDMA,inGrandma} from '../house-test/grandma-layout.mjs';
import {neighborhoodBoxes} from '../house-test/neighborhood-layout.mjs';
import {rooms} from '../house-test/rooms.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../house-test/house.json',import.meta.url)));
const world=new WalkingWorld([...data.colliders,...neighborhoodBoxes,...grandmaBoxes],{height:1.05});
const avoid=rooms.flatMap(r=>/street|Craepet house/i.test(r[1])?[]:[world.safeSpot(r[2],r[4],-r[3])].filter(Boolean));
const floor=GRANDMA.floor,near={...Object.fromEntries(['x','z'].map((k,i)=>[k,grandmaPoint(10.4,40.4)[i]])),y:floor};
assert.deepEqual(GRANDMA_RESIDENTS.map(r=>r.name),['Grandma','GG','Grandpa Todd']);
assert.equal(new Set(GRANDMA_RESIDENTS.map(r=>r.pet.species)).size,3);
const frozen=JSON.stringify(GRANDMA_RESIDENTS);
// Labels come from current Rooms anchors, not former names baked into an NPC.
const renamed=rooms.map(r=>r[1]==="Grandma's back room"?[r[0],"GG's bedroom",...r.slice(2)]:r);
const gg=residentCompanion(GRANDMA_RESIDENTS[1],{world,avoid,rooms:renamed});
assert.equal(gg.day[0].room,"GG's bedroom");

let trips=0,walked=0,frames=0;const routes=[];
for(const person of GRANDMA_RESIDENTS){
 const resident=residentCompanion(person,{world,avoid});assert.equal(resident.day.length,3,person.name+' missing a reachable stop');
 for(const p of resident.day){
  assert(inGrandma(p)&&Math.abs(p.y-floor)<.08);assert.equal(world.blocked(p.x,p.z,p.y,.075),null);
  assert(avoid.every(a=>Math.abs(a.y-p.y)>.5||Math.hypot(a.x-p.x,a.z-p.z)>.74),'stop on a player arrival');
  assert(grandmaRooms.some(r=>r[1]===p.room),'unknown room '+p.room);
 }
 const clothes=residentClothes(person.resident.id);assert(clothes.length>=10,person.name+' should have its own recognizable accessories');
 const mesh=creature(person.pet,person.palette,clothes);mesh.scale.setScalar(PET_SCALE);mesh.updateMatrixWorld(true);
 assert.equal(mesh.userData.rig.meshes.length,1,person.name+' should remain one skinned body');assert(Math.max(...mesh.userData.rig.meshes.map(m=>m.geometry.attributes.position.count))<65536);
 assert(new THREE.Box3().setFromObject(mesh).max.y<.95);
 disposeCreature(mesh);
 // Walk every ordered pair of stops inside the real game collision grid.
 // Same floor, everything in sight, including late-night visitors: the cheap
 // offscreen catch-up path cannot disguise a doorway teleport in this test.
 for(let i=0;i<resident.day.length;i++)for(let j=0;j<resident.day.length;j++){if(i===j)continue;
   const c=residentCompanion(person,{world,avoid});const start=c.day[i],end=c.day[j];c.spot=start;c.point={x:start.x,y:start.y,z:start.z};
   c.day=[start,end];c.dwell=0;let arrived=false,maxDelta=0;
   const ctx={world,player:{...near,y:floor+5},seen:()=>true,night:true,random:()=>.55,reduced:false};
   for(let t=0;t<1800;t++){
     const before={...c.point};tickResident(c,.05,ctx);
     const step=Math.hypot(c.point.x-before.x,c.point.z-before.z);walked+=step;frames++;maxDelta=Math.max(step,maxDelta);
     assert(step<.045,person.name+' jumped '+step);assert(inGrandma(c.point)&&Math.abs(c.point.y-floor)<.08,'left upstairs living space');
     assert.equal(world.blocked(c.point.x,c.point.z,c.point.y),null,person.name+' crossed a solid');
     if(c.mode==='at'&&Math.hypot(c.point.x-end.x,c.point.z-end.z)<.09){arrived=true;break;}
   }
   assert(arrived,person.name+' failed '+i+' -> '+j+'; mode='+c.mode+' at '+JSON.stringify(c.point));routes.push(person.name+': '+i+'>'+j);trips++;
 }
}
assert.equal(JSON.stringify(GRANDMA_RESIDENTS),frozen,'Household definitions accidentally mutated');
assert.deepEqual(residentClothes(undefined),[]);
console.log('PASS '+trips+' directed room-to-room and within-room routes, '+walked.toFixed(1)+' m / '+frames+' ticks; every resident grounded, inside Grandma\'s, never crossed a collider or jumped through a wall. Three named distinct skinned outfits, no save slots.');
