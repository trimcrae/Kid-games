import {grandmaCurioWalkBoxes} from '../house-test/grandma-curio.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {WalkingWorld} from '../house-test/physics.mjs';
import {routeSearch,walkable} from '../house-test/route-search.mjs';
import {createFloorFinder} from '../house-test/marauders-map.mjs';
import {neighborhoodBoxes} from '../house-test/neighborhood-layout.mjs';
import {grandmaBoxes,grandmaAssetBoxes,grandmaRooms,grandmaPoint,restoreGrandmaPosition,GRANDMA,GRANDMA_STAIR_VOID} from '../house-test/grandma-layout.mjs';
import {rooms} from '../house-test/rooms.mjs';
import {createGrandmaHouse} from '../house-test/grandma-house.mjs';
import {createGrandmaGate,grandmaWalkBoxes} from '../house-test/grandma-basement.mjs';
import {grandmaEntryBenchBox,withoutGrandmaEntryBench} from '../house-test/grandma-entry-bench.mjs';
import {grandmaFurnishingBoxes} from '../house-test/grandma-furnishings.mjs';
import {nearPlaneReach,orbitCamera} from '../house-test/camera-guard.mjs';
import {Scene} from '../house-test/vendor/three.module.min.js';

const at=p=>new URL('../house-test/'+p,import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(at(p),'utf8'));
const data=read('grandma/house.json'), main=read('house.json');
const gzip=fs.readFileSync(at('grandma/house.mesh.gz')), raw=gunzipSync(gzip);
assert.equal(createHash('sha256').update(raw).digest('hex'),data.meshSha256);
assert.equal(data.groups.reduce((size,g)=>{assert.equal(g.offset,size);assert.equal(g.count%3,0);return size+g.count*24},0),raw.length);
assert(data.sourceObjects>=400&&data.groups.length<100&&data.lights.length>=5&&gzip.length<1_000_000);
assert.deepEqual(grandmaAssetBoxes,data.colliders);
const scene=new Scene();
let roof=0;
const model=createGrandmaHouse(scene,{data,binary:raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)},{addRoof(){roof++}});
assert(roof>0&&model.basement&&model.group.children.length>=data.groups.length&&model.guard.triangles>=5000);
const world=new WalkingWorld(main.colliders,{height:1.05});
world.addBoxes([...neighborhoodBoxes,...grandmaCurioWalkBoxes(grandmaWalkBoxes(withoutGrandmaEntryBench(grandmaBoxes))),...grandmaFurnishingBoxes,grandmaEntryBenchBox]);
createGrandmaGate(world);
const floorOf=createFloorFinder(world);
for(const room of grandmaRooms){
  const [,label,x,minusZ,y]=room,p=world.safeSpot(x,y,-minusZ);
  assert.deepEqual(rooms.find(r=>r[1]===label),room);
  assert(p&&Math.hypot(p.x-x,p.z+minusZ)<.26,label+' must spawn safely inside its authored room');
  assert.equal(floorOf(p),GRANDMA.name,label);
}
const room=(n)=>grandmaRooms.find(r=>r[1].endsWith(n));
const stairZ=(GRANDMA_STAIR_VOID.minZ+GRANDMA_STAIR_VOID.maxZ)/2;
assert(-room('sitting room')[3]>stairZ && room('sitting room')[2]<GRANDMA_STAIR_VOID.minX);
assert(-room("GG's bedroom")[3]<-room('hallway')[3] && -room('bathroom')[3]>-room('hallway')[3]);
assert(!walkable(world,{x:grandmaPoint(10.17,0)[0],y:GRANDMA.floor,z:stairZ},grandmaPoint(10.82,0)[0],stairZ),'Closed stair gate must block movement');
assert.equal(grandmaBoxes.filter(b=>b.name.startsWith('Descending stair tread ')).length,10);
// Authored game-world points: start in the Family Room, turn into the
// carpeted sitting room, take the stair-side corridor, pass the kitchen
// and dining, then come back along the other side. The side trip checks
// the two opposed hall doors; the front path connects the neighborhood.
const paths={
 porch:[[13.168,32.352],[13.168,33.124],[13.168,33.615],[13.168,34.44],[13.168,34.983],[12.73,35.492],[12.747,36.545],[13.765,37.001],[14.063,37.878],[14.063,40.334],[13.835,41.211],[13.239,41.913],[12.467,43.317]],
 loop:[[12.432,43.317],[11.607,41.492],[9.396,41.404],[8.695,41.931],[8.204,42.738],[8.695,41.931],[9.396,41.404],[10.239,41.387],[10.168,40.597],[10.186,39.492],[10.239,38.773],[10.239,38.369],[10.432,36.948],[11.028,36.685],[11.993,36.738],[12.975,36.896],[13.484,37.141],[14.081,37.667],[14.063,38.931],[14.063,40.352],[13.818,41.036],[13.151,41.913],[12.432,43.317]],
 wing:[[13.870,36.843],[14.905,36.948],[15.870,36.948],[15.870,35.861],[15.870,36.948],[18.133,36.948],[18.133,38.001],[18.133,36.948],[14.905,36.948],[13.870,36.843]],
};
let count=0;
for(const [name,points] of Object.entries(paths))for(const reverse of [false,true]){
  const route=(reverse?points.slice().reverse():points).map(([x,z])=>grandmaPoint(x,z));
  const p={x:route[0][0],z:route[0][1],y:GRANDMA.floor};
  for(const [toX,toZ] of route.slice(1)){
    const fromX=p.x,fromZ=p.z,n=Math.ceil(Math.hypot(toX-fromX,toZ-fromZ)/.045);
    for(let j=1;j<=n;j++){
      const x=fromX+(toX-fromX)*j/n,z=fromZ+(toZ-fromZ)*j/n;
      assert(walkable(world,p,x,z),name+' route obstructed at '+x+','+z);
      world.move(p,x-p.x,z-p.z);++count;
      assert(Math.hypot(p.x-x,p.z-z)<.008,name+' movement diverged at '+x+','+z);
    }
  }
  assert(Math.hypot(p.x-route.at(-1)[0],p.z-route.at(-1)[1])<.008);
}
console.log('Grandma: verified mesh, '+grandmaRooms.length+' room spawns, guarded stairs and',count,'walking steps across six routes.');
// Room-by-room view clearance check for this separate lot. The global camera
// audit uses only the primary house and studio geometry.
const near=nearPlaneReach({fov:70,near:.045,aspect:3.56});
let checked=0;
for(const [,label,x,minusZ,y] of grandmaRooms){
 const player=world.safeSpot(x,y,-minusZ);
 for(let i=0;i<24;i++)for(const pitch of [-.8,-.18,.42]){
   const {position,target}=orbitCamera(player,i*Math.PI/12,pitch,world,model.guard,near+.015);
   assert(!model.guard.blocked(target,position,true),label+' camera is occluded');
   assert(model.guard.clearanceAt(position)>=near,label+' clips the near plane');
   checked++;
 }
}
console.log('Grandma: verified camera clearance at',checked,'room angles.');

const entry=room('entry'),studio=rooms.find(r=>r[1]==="Master Kim's entrance");
const street=rooms.find(r=>r[1]==='Craepet street');
assert(entry[2]<street[2]&&street[2]<studio[2]&&-entry[3]>-street[3]&&-studio[3]>-street[3]);
const spot=r=>world.safeSpot(r[2],r[4],-r[3]);
for(const start of [street,studio]){
 for(const [from,to] of [[start,entry],[entry,start]]){
   const route=routeSearch(world,spot(from),spot(to));let state;
   for(let i=0;i<2000&&(state=route.run(50))==='searching';i++);
   assert.equal(state,'found',from[1]+' to '+to[1]);
   for(let i=1;i<route.path.length;i++){
    const a=route.path[i-1],b=route.path[i];
    for(let j=0;j<=10;j++){
      const x=a.x+(b.x-a.x)*j/10,z=a.z+(b.z-a.z)*j/10;
      assert(walkable(world,a,x,z),'Street route leaves the walking surface at '+x+','+z);
    }
   }
 }
}
const old={x:12.432,z:43.317,y:-.82,yaw:0},moved=restoreGrandmaPosition(old);
assert.deepEqual([moved.x,moved.z],grandmaPoint(old.x,old.z));
assert.equal(restoreGrandmaPosition(moved),moved);
const unrelated={x:8,z:21,y:-.82};assert.equal(restoreGrandmaPosition(unrelated),unrelated);
console.log('Grandma: same-side west street placement, four real walking directions and old position recovery verified.');
