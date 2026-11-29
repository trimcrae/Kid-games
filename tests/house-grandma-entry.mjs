import {grandmaCurioWalkBoxes} from '../house-test/grandma-curio.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import * as THREE from '../house-test/vendor/three.module.min.js';
import {createGrandmaHouse,placeGrandmaMesh} from '../house-test/grandma-house.mjs';
import {grandmaBoxes,grandmaPoint} from '../house-test/grandma-layout.mjs';
import {grandmaEntryBenchBox,isOldEntryBenchTriangle,withoutGrandmaEntryBench} from '../house-test/grandma-entry-bench.mjs';
import {grandmaWalkBoxes} from '../house-test/grandma-basement.mjs';
import {grandmaFurnishingBoxes} from '../house-test/grandma-furnishings.mjs';
import {WalkingWorld} from '../house-test/physics.mjs';
import {walkable} from '../house-test/route-search.mjs';
const p=new URL('../house-test/grandma/',import.meta.url);
const data=JSON.parse(fs.readFileSync(new URL('house.json',p)));
const raw=gunzipSync(fs.readFileSync(new URL('house.mesh.gz',p))),binary=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const positioned=placeGrandmaMesh(binary);
let old=0;
for(const g of data.groups){const v=new Float32Array(positioned,g.offset,g.count*6);for(let i=0;i<v.length;i+=18){if(isOldEntryBenchTriangle(g.name,v,i))old++;}}
assert.equal(old,12,'Remove only the original bench blocker mesh');
const model=createGrandmaHouse(new THREE.Scene(),{data,binary});
const bench=model.group.getObjectByName('Entry bench with dark end panels and wood seat');
assert(bench&&bench.children.length>=25);
const seat=bench.getObjectByName('Honey oak seat'),l=seat.geometry.parameters;
assert(l.depth>2.5*l.width,'Seat long side follows north-south return wall');
assert(bench.getObjectByName('Soft bullnose front').position.x<0,'Seating face opens toward the aisle, not the wall');
const bbox=new THREE.Box3().setFromObject(bench);
assert(Math.abs(bbox.min.y+.82)<.004,'End panels meet floor');
assert.equal(bench.children.filter(x=>x.name==='Dark slab end support').length,2,'Tour shows dark slab ends, not four turned legs');
assert(bbox.max.x<=grandmaPoint(14.604,0)[0],'Does not intrude into the GG bedroom wall');
const world=new WalkingWorld([...grandmaCurioWalkBoxes(grandmaWalkBoxes(withoutGrandmaEntryBench(grandmaBoxes))),...grandmaFurnishingBoxes,grandmaEntryBenchBox],{height:1.05});
const local=(x,z)=>{const [a,b]=grandmaPoint(x,z);return {x:a,z:b,y:-.82};};
assert.equal(world.blocked(...grandmaPoint(14.39,35.20),-.82),grandmaEntryBenchBox.name);
for(const [a,b] of [[local(13.19,34.48),local(13.19,35.33)],[local(13.81,35.04),local(13.82,35.97)],[local(13.97,35.95),local(14.14,36.47)]]){
 assert(walkable(world,a,b.x,b.z),'Approach around entry furniture '+JSON.stringify([a,b]));
 assert(walkable(world,b,a.x,a.z),'Reverse entry approach');
}
console.log('Grandma entry: one revised bench, 12 old triangles removed, slab ends grounded, long side along return wall, and three walking approaches both ways.');
