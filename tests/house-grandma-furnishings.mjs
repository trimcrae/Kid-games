// Run with node tests/house-grandma-furnishings.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../house-test/vendor/three.module.min.js';
import {GRANDMA_SHIFT as S,grandmaBoxes} from '../house-test/grandma-layout.mjs';
import {WalkingWorld} from '../house-test/physics.mjs';
import {installGrandmaFurnishings,grandmaFurnishingBoxes} from '../house-test/grandma-furnishings.mjs';
import {placeGrandmaMesh} from '../house-test/grandma-house.mjs';
const asset=n=>readFileSync(new URL('../house-test/grandma/'+n,import.meta.url));
const manifest=JSON.parse(asset('house.json')),raw=gunzipSync(asset('house.mesh.gz'));
const binary=placeGrandmaMesh(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
const room=new T.Group(),material=new T.MeshBasicMaterial();
for(const g of manifest.groups){const geo=new T.BufferGeometry(),ib=new T.InterleavedBuffer(new Float32Array(binary,g.offset,g.count*6),6);
 geo.setAttribute('position',new T.InterleavedBufferAttribute(ib,3,0));geo.setAttribute('normal',new T.InterleavedBufferAttribute(ib,3,3));
 const m=new T.Mesh(geo,material);m.name=g.name;room.add(m);}
const r=installGrandmaFurnishings(room);assert.equal(installGrandmaFurnishings(room),r);room.updateMatrixWorld(true);
assert.equal(r.removedSeats,24);assert.equal(r.windowCount,10);assert.equal(r.blockers,17);assert(r.drawGroups<=45);
const v=(x,y,z)=>new T.Vector3(x+S.x,y-.82,z+S.z),rc=new T.Raycaster(),extra=room.getObjectByName('Grandma furnishings');
for(const m of extra.children){for(const a of ['position','normal','uv'])assert(m.geometry.attributes[a].array.every(Number.isFinite),m.name+' '+a);}
const ray=(p,d,reach,root=room)=>{rc.set(v(...p),new T.Vector3(...d));rc.far=reach;return rc.intersectObjects(root.children,true);};
// These glaze probes miss bars, curtains and blinds. A decorative blue square
// hiding an uncut wall would give two hits here (or hit legacy plaster first).
for(const [p,d] of [[[7.01,1.72,46.18],[0,0,1]],[[14.03,1.38,45.99],[0,0,1]],[[5.20,1.35,42.63],[-1,0,0]],[[10.77,1.54,34.63],[0,0,-1]],[[19.02,1.63,44.36],[1,0,0]]]){
 const hits=ray(p,d,.95);assert(hits.some(h=>h.object.name.endsWith('/ glass')));assert(!hits.some(h=>h.object.name.startsWith('Architecture')||h.object.name.startsWith('Scene Collection')));
}
// Two truly separate vehicle roofs, a level countertop inside the kitchen,
// the replacement chair seat, and a plush bed (rather than inferred labels).
for(const [p,tag,min,max] of [[[6.04,2.1,36.73],'Garage',.60,.85],[[8.42,2.1,36.73],'Garage',.62,.86],[[12.09,1.4,35.47],'Kitchen',.38,.52],[[6.10,1.18,45.64],'Sitting room',.57,.84],[[17.47,1.39,45.16],'Bedrooms',.74,.91]]){
 const h=ray(p,[0,-1,0],1.5,extra).find(h=>h.object.name.includes(tag));assert(h&&h.distance>min&&h.distance<max,JSON.stringify({p,tag,t:h?.distance}));
}
const world=new WalkingWorld([...grandmaBoxes,...grandmaFurnishingBoxes]),pos=(x,z)=>({x:x+S.x,y:-.82,z:z+S.z});
for(const [start,end] of [[pos(11.028,36.685),pos(11.993,36.738)],[pos(11.993,36.738),pos(12.975,36.896)],[pos(7.28,38.60),pos(7.28,35.38)]]){
 const p={...start};world.move(p,end.x-start.x,end.z-start.z);assert(Math.hypot(p.x-end.x,p.z-end.z)<.006,JSON.stringify({p,end}));}
console.log('Grandma furnishings:',r.triangles,'triangles in',r.drawGroups,'batches;',r.windowCount,'window units; five open glass sightlines, five furniture probes, and three runtime walks passed.');
