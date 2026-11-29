import * as THREE from './vendor/three.module.min.js';
import {GRANDMA_SHIFT} from './grandma-layout.mjs?v=20261129-grandma-detail';

// The long side sits on the out-facing visitor's right, along the return wall
// (north-south), not across the vestibule. The open shoe side faces the aisle.
const X=14.386,Z=35.154,Y=-.82;
const shift=(x,y,z)=>[x+GRANDMA_SHIFT.x,y,z+GRANDMA_SHIFT.z];
export const grandmaEntryBenchBox={name:'Entry bench along the return wall',min:shift(14.172,Y,34.595),max:shift(14.600,-.337,35.713)};
export const withoutGrandmaEntryBench=boxes=>boxes.filter(b=>b.name!=='Porch-entry bench beside wall return');
const oldMin=shift(13.669,-.833,34.974),oldMax=shift(14.527,-.437,35.273);
export function isOldEntryBenchTriangle(name,a,offset){
  if(name!=='Architecture / Dark walnut cabinet')return false;
  for(let j=0;j<18;j+=6)for(let k=0;k<3;k++){
    const x=a[offset+j+k];if(x<oldMin[k]||x>oldMax[k])return false;
  }
  return true;
}

export function createGrandmaEntryBench(group){
  const bench=new THREE.Group();bench.name='Entry bench with dark end panels and wood seat';
  bench.position.set(...shift(X,Y,Z));group.add(bench);
  const std=(color,roughness=.74)=>new THREE.MeshStandardMaterial({color,roughness});
  const oak=std('#a76538',.66),grain=std('#b17c4d',.76),dark=std('#302522'),edge=std('#bd8758');
  const fabric=std('#394b50',.94),shoe=std('#362c2c'),sole=std('#292527');
  function part(name,g,m,x,y,z,rx=0,ry=0,rz=0){
    const b=new THREE.Mesh(g,m);b.position.set(x,y,z);b.rotation.set(rx,ry,rz);
    b.name=name;b.layers.enable(1);bench.add(b);return b;
  }
  const box=(name,m,x,y,z,w,h,d)=>part(name,new THREE.BoxGeometry(w,h,d),m,x,y,z);
  box('Honey oak seat',oak,0,.456,0,.416,.040,1.095);
  box('Soft bullnose front',edge,-.205,.460,0,.014,.023,1.07);
  for(const z of [-.40,-.14,.13,.39])box('Seat grain ridge',grain,.004,.476,z,.36,.002,.009);
  for(const z of [-.47,.47]){
    box('Dark slab end support',dark,0,.218,z,.380,.436,.052);
  }
  for(const x of [-.144,.147]){
    box('Long bench rail',dark,x,.405,0,.039,.062,.933);
    box('Shoe shelf support',dark,x,.121,0,.033,.048,.946);
  }
  for(const x of [-.123,-.061,0,.061,.123])box('Open shoe shelf oak slat',oak,x,.149,0,.048,.027,.924);
  for(const [z,m] of [[-.22,shoe],[-.095,shoe],[.23,fabric],[.35,fabric]]){
    part('Shoe sole',new THREE.SphereGeometry(1,10,6),sole,-.024,.177,z).scale.set(.105,.025,.052);
    part('Shoe upper',new THREE.SphereGeometry(1,12,8),m,-.042,.209,z).scale.set(.092,.054,.049);
    part('Shoe opening',new THREE.SphereGeometry(1,8,5),sole,.008,.231,z).scale.set(.044,.022,.039);
  }
  return bench;
}
