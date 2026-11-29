import assert from 'node:assert/strict';
import {grandmaBoxes,grandmaPoint,GRANDMA} from '../house-test/grandma-layout.mjs';
import {grandmaWalkBoxes,createGrandmaGate,BASEMENT_NAME,BASEMENT_Y,grandmaBasementRoom} from '../house-test/grandma-basement.mjs';
import {createFloorFinder} from '../house-test/marauders-map.mjs';
import {WalkingWorld,Body} from '../house-test/physics.mjs';
const world=new WalkingWorld(grandmaWalkBoxes(grandmaBoxes),{height:1.05});
const pos=(x,z,y=GRANDMA.floor)=>{const [wx,wz]=grandmaPoint(x,z);return {x:wx,z:wz,y};};
const p=pos(10.24,39.39),gate=createGrandmaGate(world,p);
const body=new Body(world),levels=new Set();
function walk(to){
  const origin={...p};const n=Math.ceil(Math.hypot(to.x-origin.x,to.z-origin.z)/.026);
  const dx=(to.x-origin.x)/n,dz=(to.z-origin.z)/n;
  for(let i=0;i<n;i++){body.step(p,dx,dz,1/60);levels.add(p.y.toFixed(2));}
}
walk(pos(10.99,39.39));
assert(p.x<pos(10.49,39.39).x,'Closed gate stops the player');
gate.setOpen(true);for(let i=0;i<50;i++)gate.update(1/60);
assert.equal(gate.fraction,1);
walk(pos(14.02,39.39));walk(pos(15.45,39.39));walk(pos(16.7,39.39));

assert(Math.hypot(p.x-pos(16.7,39.39).x,p.z-pos(16.7,39.39).z)<.08,'Can walk all the way down to the basement');
assert(Math.abs(p.y-BASEMENT_Y)<.02);assert(levels.size>=11,'Uses the original ten treads, not a teleport');
assert.equal(createFloorFinder(world)(p),BASEMENT_NAME);
assert(world.safeSpot(grandmaBasementRoom[2],grandmaBasementRoom[4],-grandmaBasementRoom[3]));
walk(pos(14.05,39.39));walk(pos(10.26,39.39));
assert(Math.hypot(p.x-pos(10.26,39.39).x,p.z-pos(10.26,39.39).z)<.08,'Can walk up and out');
assert(Math.abs(p.y-GRANDMA.floor)<.02);
Object.assign(p,pos(11.21,39.42,-1.194));
gate.setOpen(false);gate.update(1,true);
assert(gate.blocked,'The gate does not swing into the player');
Object.assign(p,pos(10.20,39.39));gate.update(1,true);assert.equal(gate.fraction,0);
Object.assign(p,pos(12.20,39.39,-2.00));
gate.setOpen(true);gate.update(1,true);assert.equal(gate.fraction,1,'A basement-side player can reopen the gate while clear of the swing');
walk(pos(10.26,39.39));assert(Math.abs(p.y-GRANDMA.floor)<.02);
console.log('Grandma basement: operable hinged gate, real stairs both ways, safe room arrival and door interlock.');
