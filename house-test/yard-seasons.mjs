import * as THREE from './vendor/three.module.min.js';
import {turf} from './jungle.mjs?v=20261226-seasons';

// House export groups are batched by material. The limbs and the spruce
// have their own meshes, so the deciduous canopy can drop independently.
const palettes={
  spring:['#699941','#8db956','#b0cd66','#cce079','#f592b1','#ffe3e1'],
  summer:['#386438','#4b803b','#609343','#83a746'],
  autumn:['#a33128','#ca4924','#ee7427','#ef9f24','#ffbf39','#dc8226']
};
function colourLeaves(mesh,season){
  const geometry=mesh.geometry,pos=geometry.attributes.position;
  if(!geometry.attributes.color){
    geometry.setAttribute('color',new THREE.Uint8BufferAttribute(new Uint8Array(pos.count*3),3,true));
    mesh.material.color.set(0xffffff);
    mesh.material.vertexColors=true;
    mesh.material.needsUpdate=true;
  }
  const colours=geometry.attributes.color,tones=palettes[season].map(hex=>new THREE.Color(hex));
  // Each diamond in the export is a pair of triangles. Keep whole leaves
  // one colour, with clusters of similar tones and some scattered highlights.
  for(let i=0;i<pos.count;i+=6){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const scatter=(Math.imul(i+1,0x9e3779b1)>>>0)/4294967296;
    const tint=.5+.17*Math.sin(x*.9+y*.6)+.13*Math.cos(z*1.4-x*.55)+.4*(scatter-.5);
    const fruitTree=y<2.4&&((x-6.4)**2+(z-7.1)**2<1.1||(x-12.9)**2+(z-4.3)**2<1.1);
    const count=season==='spring'?4:tones.length;
    const c=season==='spring'&&fruitTree&&scatter>.35?tones[scatter>.7?5:4]:tones[Math.floor(tint*count)];
    for(let j=i;j<i+6;j++)colours.setXYZ(j,c.r,c.g,c.b);
  }
  colours.needsUpdate=true;
}

// The flower beds and indoor houseplants share geometry. Keep the indoor
// triangles (including the basement), leaving all baked attributes intact.
function indoorIndex(geometry){
  const pos=geometry.attributes.position,inside=[];
  for(let i=0;i<pos.count;i+=3){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    // Planting bounds in models/house/dressing.py. Include
    // the white petals and golden centres, which share materials with toys.
    const sill=z< -11.31&&z> -12&&x>.75&&x<7.55&&y<.3;
    const front=y<0&&((Math.abs(x-7.8)<.81&&Math.abs(z-3.6)<.81)||
      (Math.abs(x-5.28)<.26&&Math.abs(z-5.4)<1.7));
    const porch=y<.85&&((Math.abs(x-.35)<.25&&Math.abs(z-.42)<.25)||
      (Math.abs(x-2.4)<.25&&Math.abs(z-1.48)<.25));
    if(sill||front||porch)continue;
    inside.push(i,i+1,i+2);
  }
  const Index=pos.count>65535?THREE.Uint32BufferAttribute:THREE.Uint16BufferAttribute;
  return new Index(inside,1);
}

export function createSeasonalYard(scene){
  const yard=name=>scene.getObjectByName('42 | Front and back yards / '+name);
  const leaves=yard('Deciduous tree leaves');
  const lawn=yard('Yard soft green lawn'),bush=yard('Garden foliage 3');
  // Re-exporting a different revision of the model should never block entry.
  if(!leaves||!lawn||!bush)return ()=>{};
  const grass=lawn.material.color;
  const lushGrass=grass.clone(),lushBush=bush.material.color.clone();
  const flowers=scene.children.filter(mesh=>/^Lived-in dressing \/ (Garden .* flower foliage|Houseplant leaves|Dressing mustard cotton|Dressing paper white)$/.test(mesh.name))
    .map(({geometry})=>({geometry,inside:indoorIndex(geometry)}));
  return function setSeason(season){
    leaves.visible=season!=='winter';
    if(leaves.visible)colourLeaves(leaves,season);
    if(season==='summer')grass.copy(lushGrass);
    else grass.set(turf[season]).multiplyScalar(.73);
    bush.visible=leaves.visible;
    if(season==='autumn')bush.material.color.set('#a56429');
    else bush.material.color.copy(lushBush);
    for(const {geometry,inside} of flowers)geometry.setIndex(season==='winter'||season==='autumn'?inside:null);
  };
}
