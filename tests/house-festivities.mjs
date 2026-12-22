// Exercise the event independently of the test machine's current date.
import assert from 'node:assert/strict';
import * as THREE from '../house-test/vendor/three.module.min.js';
import {isChristmasWeek} from '../house-test/christmas-week.mjs';
import {hangChristmasLights} from '../house-test/christmas.mjs';
import {dressSeating} from '../house-test/cushions.mjs';
import {createHearth} from '../house-test/hearth.mjs';
import {fillShelves} from '../house-test/playroom.mjs';

for (const [y,m,d,h,min,s,on] of [
  [2026,11,21,23,59,59,false], [2026,11,22,0,0,0,true],
  [2026,11,25,12,0,0,true], [2026,11,28,23,59,59,true],
  [2026,11,29,0,0,0,false], [2027,11,25,12,0,0,false],
  [2026,10,25,12,0,0,false]
]) assert.equal(isChristmasWeek(new Date(y,m,d,h,min,s)),on);

for (const reduced of [true,false]) {
  const scene=new THREE.Scene();
  const fire=createHearth(scene,reduced);
  dressSeating(scene);
  fillShelves(scene);
  const tick=hangChristmasLights(scene,reduced);
  const trees=scene.children.filter(obj=>obj.name==='Christmas tree');
  assert.equal(trees.length,4);
  const boughs=trees.map(tree=>tree.getObjectByName('Christmas tree / fir'));
  assert(boughs.every(mesh=>mesh.geometry===boughs[0].geometry), 'Firs share geometry');
  const train=scene.getObjectByName('Present train');
  const camera=new THREE.Vector3(6.89,.996,.49),pet=new THREE.Vector3(6.2,-.01,-1.4);
  tick(0,camera,pet);
  const start=train.rotation.y;
  fire(2200);
  tick(2200,camera,pet);
  assert.equal(start===train.rotation.y,reduced);
  assert(trees[0].visible,'The train and tree are visible on arrival');
  const trunk=trees[0].position;
  tick(2300,new THREE.Vector3(trunk.x,.88,trunk.z-1),new THREE.Vector3(trunk.x,0,trunk.z+1));
  assert.equal(trees[0].visible,false,'The tree never hides the pet');
  tick(2400,camera,pet);
  assert(trees[0].visible);
  scene.traverse(obj=>{
    assert(!obj.isLight && !obj.castShadow, 'No additional scene lights or shadow casters');
    if(!obj.geometry)return;
    const g=obj.geometry;
    g.computeBoundingSphere();
    assert(Number.isFinite(g.boundingSphere.radius),obj.name);
    if(g.index) for(const i of g.index.array) assert(i<g.attributes.position.count,obj.name);
    for(const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite),obj.name);
  });
}
console.log('PASS local Christmas dates, shared assets, sightline, motion settings and valid 3D geometry');
