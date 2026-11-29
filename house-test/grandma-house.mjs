import * as THREE from './vendor/three.module.min.js';
import {createHouseMaterial} from './materials.mjs?v=20260916-light';
import {createCameraGuard,guardGroups} from './camera-guard.mjs?v=20261103-studio-life';
import {GRANDMA_SHIFT,shiftGrandmaLights} from './grandma-layout.mjs?v=20261129-grandma-detail';
import {createGrandmaBasement,isOldBasementTriangle} from './grandma-basement.mjs?v=20261129-grandma-detail';
import {installGrandmaFurnishings} from './grandma-furnishings.mjs?v=20261129-grandma-tour-entry';
import {isOldEntryBenchTriangle,createGrandmaEntryBench} from './grandma-entry-bench.mjs?v=20261129-grandma-tour-entry';
import {isOldCurioGroup,isOldCurioTriangle} from './grandma-curio.mjs?v=20261129-grandma-tour-entry';
const asset=name=>new URL('./grandma/'+name+'?v=20261129-grandma-detail',import.meta.url);
export async function loadGrandmaHouse(){
  const [m,r]=await Promise.all([fetch(asset('house.json')),fetch(asset('house.mesh.gz'))]);
  if(!m.ok||!r.ok||!r.body)throw Error("Grandma's house export is unavailable");
  const [data,binary]=await Promise.all([m.json(),new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()]);
  if(data.version!==2||!data.groups?.length||data.groups.some(g=>g.count%3||g.offset%24||g.offset+g.count*24>binary.byteLength))
    throw Error("Grandma's house manifest is invalid");
  return {data,binary};
}
export function placeGrandmaMesh(source){
  const binary=source.slice(0), vertices=new Float32Array(binary);
  for(let i=0;i<vertices.length;i+=6){vertices[i]+=GRANDMA_SHIFT.x;vertices[i+2]+=GRANDMA_SHIFT.z;}
  return binary;
}
export function createGrandmaHouse(scene,{data,binary:source},shelter){
  const binary=placeGrandmaMesh(source);
  const group=new THREE.Group();
  group.name="Grandma's house";
  const guardParts=[],guardSpecs=[];let guardBytes=0;
  for(const g of data.groups){
    const sourceVertices=new Float32Array(binary,g.offset,g.count*6);
    let vertices=sourceVertices;
    if(/Painted white trim|Opaque wood gate|Dark walnut cabinet/.test(g.name)||isOldCurioGroup(g.name)){
      let ii=0;const filtered=new Float32Array(sourceVertices.length);
      for(let i=0;i<sourceVertices.length;i+=18){
        if(isOldBasementTriangle(g.name,sourceVertices,i)||isOldEntryBenchTriangle(g.name,sourceVertices,i)||isOldCurioTriangle(g.name,sourceVertices,i))continue;
        filtered.set(sourceVertices.subarray(i,i+18),ii);ii+=18;
      }
      if(!ii)continue;
      if(ii!==sourceVertices.length)vertices=filtered.subarray(0,ii);
    }
    guardParts.push(vertices);guardSpecs.push({...g,offset:guardBytes,count:vertices.length/6});guardBytes+=vertices.byteLength;
    const buf=new THREE.InterleavedBuffer(vertices,6);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.InterleavedBufferAttribute(buf,3,0));
    geometry.setAttribute('normal',new THREE.InterleavedBufferAttribute(buf,3,3));
    geometry.computeBoundingSphere();
    if(g.name.startsWith('Grandma roof /'))shelter?.addRoof(vertices);
    const material=createHouseMaterial(g,{});
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=g.name;
    mesh.layers.enable(1);
    // The main-house shadow atlas spans this lot at its coarsest end. Thin
    // blinds, rails and seams here otherwise show stippled self-shadowing.
    // Keep the lot's roof silhouette, use room-local practical lighting inside.
    mesh.castShadow=g.name.startsWith('Grandma roof /');
    mesh.receiveShadow=false;
    group.add(mesh);
  }
  installGrandmaFurnishings(group);
  createGrandmaEntryBench(group);
  const basement=createGrandmaBasement(group);
  scene.add(group);
  const guardVertices=new Float32Array(guardBytes/4);let at=0;
  for(const a of guardParts){guardVertices.set(a,at);at+=a.length;}
  return {group,basement,lights:[...shiftGrandmaLights(data.lights),...basement.lights],guard:createCameraGuard(guardVertices.buffer,guardGroups(guardSpecs))};
}
