import assert from 'node:assert/strict';
import {Scene,Matrix4} from '../house-test/vendor/three.module.min.js';
import {createGrandmaToads,grandmaToadCount,sampleGrandmaToad} from '../house-test/grandma-toads.mjs';
import {GRANDMA,grandmaPoint,inGrandma} from '../house-test/grandma-layout.mjs';
import {grandmaStreetGround} from '../house-test/neighborhood-layout.mjs';
const rectGap=(x,z,x0,z0,x1,z1)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
const y=GRANDMA.floor;
let high=0,low=0,totalDistance=0,minimumDoorGap=Infinity;
const [wx0,wz0]=grandmaPoint(12.40,32.23),[wx1,wz1]=grandmaPoint(13.59,34.3);
const signs={x:-22.7,z:20.72};
for(let i=0;i<grandmaToadCount;i++){
  let prev=null,maxHeight=0,stopped=0,airborne=0;
  for(let t=0;t<60;t+=.02){
    const p=sampleGrandmaToad(i,t);
    for(const v of Object.values(p))assert(Number.isFinite(v));
    assert(!inGrandma(p),'outside, not through Grandma or on her porch');
    assert(p.x-.16>grandmaStreetGround.min[0]&&p.x+.16<grandmaStreetGround.max[0]);
    assert(p.z+.16<grandmaStreetGround.max[2]&&p.z-.16>21,'on the turf, never the sidewalk or road');
    assert(rectGap(p.x,p.z,wx0,wz0,wx1,wz1)>.4,'toads stay off the front walk');
    assert(rectGap(p.x,p.z,signs.x-.9,signs.z-.03,signs.x+.9,signs.z+.03)>.35,'clear of both signposts');
    minimumDoorGap=Math.min(minimumDoorGap,rectGap(p.x,p.z,wx0,wz0,wx1,wz1));
    maxHeight=Math.max(maxHeight,p.y-y);
    if(prev){const d=Math.hypot(p.x-prev.x,p.z-prev.z);assert(d<.044,'no snapping at circuit join');totalDistance+=d;if(d<1e-8)stopped++;}
    if(p.y-y>.025)airborne++;prev=p;
  }
  assert(maxHeight>.13&&maxHeight<.24);assert(airborne>250&&stopped>1200);
  high=Math.max(high,maxHeight);low+=stopped;
}
const near={x:-25,z:21.2,y},far={x:30,z:20,y},inside={x:-25,z:30,y};
const scene=new Scene(),toads=createGrandmaToads(scene),reduced=createGrandmaToads(scene,{reducedMotion:true});
assert.equal(toads.group.children.length,3);
const triangles=toads.group.children.reduce((n,b)=>n+(b.geometry.index?.count??b.geometry.attributes.position.count)*b.count/3,0);
assert(triangles<14000);const mat=new Matrix4;
function matrices(a){return a.group.children.flatMap(m=>Array.from(m.instanceMatrix.array));}
const start=matrices(toads),still=matrices(reduced);
for(let i=0;i<190;i++){toads.tick(.025,near);reduced.tick(.025,near);}
assert(toads.group.visible&&reduced.group.visible);
assert.notDeepEqual(matrices(toads),start);assert.deepEqual(matrices(reduced),still);
const paused=matrices(toads);
for(let i=0;i<90;i++){toads.tick(.05,near,false);toads.tick(.05,far);}
assert.deepEqual(matrices(toads),paused);assert(!toads.group.visible);
toads.tick(.03,inside);assert(!toads.group.visible);
toads.tick(.03,{...near,y:-2.68});assert(!toads.group.visible);
toads.dispose();toads.dispose();reduced.dispose();assert.equal(scene.children.length,0);
console.log('PASS for all',grandmaToadCount,'toads: independent hops and rests, no road/porch/walk/sign overlap;',Math.round(totalDistance),'m sampled, minimum path clearance',minimumDoorGap.toFixed(2),'m; max apex',high.toFixed(2),'m;',triangles,'triangles in 3 draws; culling, pause and reduced motion.');
