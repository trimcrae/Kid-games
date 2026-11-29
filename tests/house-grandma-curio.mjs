// Run with node tests/house-grandma-curio.mjs. Real release mesh and the same
// composition code used by the game, not a screenshot or mock export.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../house-test/vendor/three.module.min.js';
import {GRANDMA_SHIFT as S,grandmaBoxes} from '../house-test/grandma-layout.mjs';
import {WalkingWorld} from '../house-test/physics.mjs';
import {createGrandmaHouse,placeGrandmaMesh} from '../house-test/grandma-house.mjs';
import {grandmaFurnishingBoxes} from '../house-test/grandma-furnishings.mjs';
import {isOldCurioTriangle,GRANDMA_CURIO as C,grandmaCurioCollider,grandmaCurioWalkBoxes} from '../house-test/grandma-curio.mjs';
const asset=n=>readFileSync(new URL('../house-test/grandma/'+n,import.meta.url));
const data=JSON.parse(asset('house.json')),raw=gunzipSync(asset('house.mesh.gz')),binary=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const oldMesh=placeGrandmaMesh(binary),scene=new T.Scene(),house=createGrandmaHouse(scene,{data,binary});
house.group.updateMatrixWorld(true);
const meshes=house.group.getObjectByName('Grandma furnishings').children.filter(o=>o.name.startsWith('Grandma: Irish keepsakes cabinet / '));
assert.equal(meshes.length,4,'use shared room/material batches');
const triangleCount=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0);
assert(triangleCount>7600&&triangleCount<26000,'enough visible detail with a budget');

// Exact former cabinet in source groups, and none of that volume's
// triangles in the new game meshes. Old wall/door meshes are not removed.
let removed=0;
for(const g of data.groups){
 const a=new Float32Array(oldMesh,g.offset,g.count*6);
 for(let i=0;i<a.length;i+=18)if(isOldCurioTriangle(g.name,a,i))removed++;
 const m=house.group.children.find(v=>v.name===g.name);
 if(!m)continue;const p=m.geometry.attributes.position;if(!p)continue;
 for(let i=0;i<p.count;i+=3){
  const a=[];for(let j=i;j<i+3;j++)a.push(p.getX(j),p.getY(j),p.getZ(j),0,0,0);
  assert(!isOldCurioTriangle(g.name,a,0),g.name+' still contains old cabinet geometry');
 }
}
assert.equal(removed,976);
const v=(x,y,z)=>new T.Vector3(x+S.x,C.floor+y,z+S.z),raycaster=new T.Raycaster();
const rays=(p,d,far=1.8)=>{
 raycaster.set(v(...p),new T.Vector3(...d));raycaster.far=far;
 const hits=raycaster.intersectObjects(house.group.children,true);
 return hits.filter(h=>h.object.name.startsWith('Grandma: Irish keepsakes cabinet / '));
};
// Two separated clear openings looking towards East from the kitchen: first
// see the glass doors, but then the independent objects and/or back. Facing
// south as in the old export would give dark wood at both locations.
for(const p of [[12.22,1.222,35.937],[12.22,.719,36.171],[12.22,.320,35.920]]){
 const h=rays(p,[1,0,0]);assert(h[0]?.object.name.endsWith('/ glass'),JSON.stringify(h.slice(0,6).map(hit=>[hit.object.name,hit.distance])));
 assert(h.slice(1).some(a=>!a.object.material.transparent),'front is not a glazed opening');
}
const back=rays([14.139,1.22,35.937],[-1,0,0]);
assert(back[0]?.object.name.endsWith('/ solid'),'back is solid and does not masquerade as the kitchen-facing glazed door');

const props=grandmaCurioWalkBoxes(grandmaBoxes);
assert.equal(props.length,grandmaBoxes.length);assert(props.includes(grandmaCurioCollider));
assert(!props.some(x=>x.name==='Glass-display cabinet silhouette'));
const world=new WalkingWorld([...props,...grandmaFurnishingBoxes],{height:1.05});
const w=(x,z)=>({x:x+S.x,y:C.floor,z:z+S.z});
assert.equal(world.blocked(C.x+S.x,C.z+S.z,C.floor),grandmaCurioCollider.name);
const path=[[13.168,34.983],[12.73,35.492],[12.747,36.545],[13.765,37.001],[14.063,37.878]];
for(const q of [path,path.slice().reverse()]){
 const p=w(...q[0]);for(const [x,z] of q.slice(1)){const b=w(x,z);world.move(p,b.x-p.x,b.z-p.z);assert(Math.hypot(p.x-b.x,p.z-b.z)<.008);}
}
console.log('Grandma curio:',triangleCount,'model triangles in',meshes.length,'batches;',removed,'legacy triangles absent, new collider matches glass frontage, entry works both ways.');
