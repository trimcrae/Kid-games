import * as THREE from './vendor/three.module.min.js';
import {createHouseMaterial} from './materials.mjs?v=20260916-light';
import {createCameraGuard,guardGroups} from './camera-guard.mjs?v=20261103-studio-life';
import {GRANDMA_SHIFT,shiftGrandmaLights} from './grandma-layout.mjs?v=20261129-grandma-west';
const asset=name=>new URL('./grandma/'+name+'?v=20261129-grandma-west',import.meta.url);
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
  for(const g of data.groups){
    const vertices=new Float32Array(binary,g.offset,g.count*6);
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
  scene.add(group);
  return {group,lights:shiftGrandmaLights(data.lights),guard:createCameraGuard(binary,guardGroups(data.groups))};
}
