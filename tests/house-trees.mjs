// Exercise a full seasonal cycle in one scene, independent of today's date.
import assert from 'node:assert/strict';
import * as THREE from '../house-test/vendor/three.module.min.js';
import {createJungle} from '../house-test/jungle.mjs';
import {createNeighborhood} from '../house-test/neighborhood.mjs';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createSeasonalYard} from '../house-test/yard-seasons.mjs';

const scene=new THREE.Scene();
const forest=createJungle(scene,{season:'winter',reducedMotion:true});
let street,colliderAdds=0;
// The cottage signs are the only parts of the scene that need a canvas.
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
try {
  street=createNeighborhood(scene,{addBoxes(){colliderAdds++;}},'winter');
} finally {
  delete globalThis.document;
}

function foliage(group){
  const mesh=group.children.find(m=>m.material?.vertexColors&&m.material.side===THREE.DoubleSide);
  assert(mesh,'Missing foliage in '+group.name);
  return mesh;
}
const plants=[foliage(forest.group),foliage(scene.getObjectByName('Craepet street'))];
function canopy(mesh,season){
  const attrs=mesh.geometry.attributes;
  for(const a of Object.values(attrs))assert(a.array.every(Number.isFinite),mesh.parent.name);
  let high=0,warm=0;
  for(let i=0;i<attrs.position.count;i++){
    const red=attrs.color.getX(i)>attrs.color.getY(i);
    if(season==='winter'&&red)assert.fail('Winter blooms or autumn leaves in '+mesh.parent.name);
    if(attrs.position.getY(i)<=1)continue; // Measure trees above the flower beds.
    high++;
    if(red)warm++;
  }
  assert(high>0,'Evergreens must remain in '+mesh.parent.name);
  if(season==='summer')assert(warm<high/10,'Summer canopy should be green');
  if(season==='autumn')assert(warm>high/2,'Autumn canopy should turn gold and red');
  return high;
}

const counts={};
let active='winter';
for(const season of ['winter','spring','summer','autumn','winter']){
  let disposed=0;
  for(const m of plants)m.geometry.addEventListener('dispose',()=>disposed++);
  forest.setSeason(season);
  street.setSeason(season);
  assert.equal(disposed,active===season?0:2,'Release only the two replaced plant batches');
  active=season;
  const current=plants.map(m=>canopy(m,season));
  if(counts[season])assert.deepEqual(current,counts[season],'Winter should return to its original canopy');
  counts[season]=current;

  const geometry=plants.map(m=>m.geometry);
  forest.setSeason(season);
  street.setSeason(season);
  plants.forEach((mesh,i)=>assert.equal(mesh.geometry,geometry[i],'Repeated season rebuilt foliage'));
  assert.equal(colliderAdds,1,'Season changes must leave walking boundaries intact');
}
for(const i of [0,1]){
  assert(counts.winter[i]<counts.spring[i]&&counts.spring[i]<counts.summer[i],
    'Trees must drop their leaves, bud in spring and fill out in summer');
}
forest.dispose();
assert(!scene.children.includes(forest.group));
console.log('PASS seasonal canopies, dormant flower beds, geometry reuse and stable walking boundaries');

// Inspect the house export as well as the procedurally planted scenery.
// The front and rear canopies, spruces and potted flowers are baked into it.
const read=file=>readFileSync(new URL('../house-test/'+file,import.meta.url));
const data=JSON.parse(read('house.json')),meshData=gunzipSync(read('house.mesh.gz'));
const yard=new THREE.Scene();
for(const g of data.groups){
  if(!/Front and back yards|Lived-in dressing/.test(g.name))continue;
  const geometry=new THREE.BufferGeometry();
  const vertices=new Float32Array(meshData.buffer,meshData.byteOffset+g.offset,g.count*6);
  geometry.setAttribute('position',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(vertices,6),3,0));
  const obj=new THREE.Mesh(geometry);
  obj.name=g.name;
  yard.add(obj);
}
const find=name=>yard.children.find(m=>m.name.endsWith(' / '+name));
const leaves=find('Deciduous tree leaves'),spruce=find('Spruce needles'),bark=find('Garden tree bark');
const flowers=['Garden pink flower foliage','Dressing mustard cotton','Dressing paper white','Houseplant leaves'].map(n=>find(n).geometry);
const setSeason=createSeasonalYard(yard);
for(const season of ['winter','spring','summer','autumn','winter']){
  setSeason(season);
  assert.equal(leaves.visible,season!=='winter');
  assert(spruce.visible&&bark.visible);
  for(const g of flowers){
    if(season==='winter'||season==='autumn')assert(g.index.count>0&&g.index.count<g.attributes.position.count);
    else assert.equal(g.index,null);
  }
  if(!leaves.visible)continue;
  const {position,color}=leaves.geometry.attributes;
  assert.equal(color.count,position.count);
  let warm=0;
  for(let i=0;i<color.count;i+=6)if(color.getX(i)>color.getY(i))warm++;
  if(season==='summer')assert.equal(warm,0);
  if(season==='spring')assert(warm>0&&warm<color.count/60,'Blossoms should be local to the fruit trees');
  if(season==='autumn')assert(warm>color.count/12);
}
console.log('PASS exported yard canopies, blossoms, shared garden and indoor geometry');
