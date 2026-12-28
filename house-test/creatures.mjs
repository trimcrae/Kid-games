import {christmasWeek} from './christmas-week.mjs';
import * as THREE from './vendor/three.module.min.js';

// Live, code-built counterparts of the seven Blender species: spheres, cones
// and tubes. No generated pictures, downloads, or remote model dependencies.
// Every pet in the house — yours, the family's and the neighbours' — is drawn
// at this scale. At 1.0 a hatched Craepet's head stood 0.89 m tall, above the
// 0.80 m dining table and level with the chair backs, which made the real-size
// rooms read as a doll's house. At 0.6 the head is ~0.53 m: above a 0.52 m
// chair seat, below the table, like a big friendly dog. Shapes, eggs and
// petpets keep their proportions to each other.
export const PET_SCALE=.6;
const sphere=new THREE.SphereGeometry(1,16,12);
const roundSphere=new THREE.SphereGeometry(1,24,16);
const smallSphere=new THREE.SphereGeometry(1,8,6);
const cone=new THREE.ConeGeometry(1,1,12);
// Half a ring: a smile, a sleeping eye (turned over) or a happy ^ eye.
const arc=new THREE.TorusGeometry(1,.22,6,14,Math.PI);
// Bevelled profiles give thin wings, leaves and webbed toes an actual edge.
// They remain part of the same skinned mesh; there are no extra draw calls.
function profile(points,depth=.024,bevel=.008){
  const shape=new THREE.Shape();shape.moveTo(...points[0]);
  for(const p of points.slice(1))p.length===6?shape.bezierCurveTo(...p):shape.lineTo(...p);
  shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:8,steps:1});
  g.translate(0,0,-depth/2);return g;
}
const dragonWing=profile([[0,0],[.10,.17,.29,.20,.40,.16],[.36,.11,.36,.04,.41,.015],
  [.32,.02,.28,-.005,.28,-.07],[.22,-.025,.17,-.06,.14,-.13],[.13,-.04,.08,-.01,0,-.03]]);
const spriteWing=profile([[0,0],[.12,.21,.30,.20,.40,.10],[.41,.04,.30,-.02,.18,-.015],
  [.35,-.07,.35,-.13,.26,-.14],[.13,-.15,.045,-.09,0,-.015]],.018,.006);
const leaf=profile([[0,0],[.30,.36,.77,.36,1,0],[.76,-.34,.30,-.34,0,0]],.20,.04);
const webFoot=profile([[-.72,-.70],[-1,-.18],[-.92,.72],[-.50,.44],[-.30,1],[0,.57],[.35,1],[.50,.44],[.95,.65],[.90,-.22],[.65,-.75]],.35,.06);
webFoot.rotateX(Math.PI/2);
const starPoints=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.45:1;starPoints.push([Math.cos(a)*r,Math.sin(a)*r]);}
const star=profile(starPoints,.22,.04);
// Sculpt the broad volumes in unit space so every skin, tint and pose shares
// the same silhouette. Taper the shoulders into the neck and keep those
// heavy cheeks just below the eyes. The back of the head is visible in play.
function sculpt(source,warp){
  const shape=source.clone(),p=shape.attributes.position;
  for(let i=0;i<p.count;i++)p.setXYZ(i,...warp(p.getX(i),p.getY(i),p.getZ(i)));
  shape.computeVertexNormals();
  return shape;
}
const torso=sculpt(roundSphere,(x,y,z)=>[x*(1-.22*y),y,z*(1-.14*y)]);
const cheekHead=sculpt(new THREE.SphereGeometry(1,32,20),(x,y,z)=>{
  const cheek=Math.exp(-((y+.34)**2)*9);
  return [x*(1+.073*cheek),y,z*(1+.037*cheek)];
});
const paw=sculpt(sphere,(x,y,z)=>[x*(1+.15*z),y<0?y*(1+.22*(1+y)):y-.13*z,z]);
const kittenEar=sculpt(roundSphere,(x,y,z)=>{
  const t=(1-y)*.5;
  return [x*(.26+1.29*t),y,z*(.31+1.21*t)-.32*(1-t)**2];
});
const rabbitEar=sculpt(roundSphere,(x,y,z)=>[x*(1+.23*y),y,z-.44*y*y]);
const eggShell=sculpt(roundSphere,(x,y,z)=>[x*(1-.12*y),y,z*(1-.12*y)]);
const wispBody=roundSphere.clone();
{const p=wispBody.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),t=(y+1)/2;
  const taper=.18+.82*Math.sin(Math.min(1,t*1.28)*Math.PI/2);p.setXYZ(i,p.getX(i)*taper+.70*(1-t)*(1-t),y,p.getZ(i)*taper);}wispBody.computeVertexNormals();}
// Two offset loops for the folds of the scarf, plus two trailing ends.
// They are shared source geometry like the paws, never separate draws.
const scarfLoop=new THREE.TorusGeometry(1,.18,8,24);
const fringe=new THREE.CylinderGeometry(1,1,1,12);
const shared=new Set([scarfLoop,fringe,sphere,roundSphere,smallSphere,cone,arc,dragonWing,spriteWing,leaf,webFoot,wispBody,star]);
function taperedTube(points,radius=.035,tip=.55){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(curve,Math.max(12,points.length*2),radius,8,false);
  const p=g.attributes.position,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){const t=u.getX(i),c=curve.getPointAt(t),k=1-(1-tip)*t;
    p.setXYZ(i,c.x+(p.getX(i)-c.x)*k,c.y+(p.getY(i)-c.y)*k,c.z+(p.getZ(i)-c.z)*k);}
  g.computeVertexNormals();return g;
}

// ---------------------------------------------------------------------------
// Rig. Each creature is one skinned mesh on a small skeleton, plus its
// contact shadow: two draw calls instead of the ~20 separate spheres it used
// to be, and every part can still move on its own —
// a head that looks round, eyes that blink or close, ears that droop, feet
// that step. Sculpted profiles stay within each species' established size
// envelope, so the pets still fit the same furniture and doorways.
// ---------------------------------------------------------------------------
const BONES=[
  // name, parent, rest position (creature units, feet at 0)
  ['root',null,[0,0,0]],['body','root',[0,0,0]],['torso','body',[0,0,0]],['head','body',[0,.50,.02]],
  ['earL','head',[-.14,.79,0]],['earR','head',[.14,.79,0]],
  ['eyes','head',[0,.70,.24]],['sleepEyes','head',[0,.695,.25]],['happyEyes','head',[0,.69,.25]],
  ['mouth','head',[0,.556,.22]],['mouthOpen','head',[0,.542,.218]],
  ['armL','body',[-.24,.46,.015]],['armR','body',[.24,.46,.015]],
  ['tail','body',[0,.27,-.14]],['wingL','body',[-.2,.52,-.12]],['wingR','body',[.2,.52,-.12]],
  ['legL','root',[-.16,.12,.07]],['legR','root',[.16,.12,.07]],
];
const boneIndex=Object.fromEntries(BONES.map((b,i)=>[b[0],i]));
// The house cats stand on four legs, so their skeleton has the same bones in
// the same order (the animation only knows the names) at a cat's rest
// positions: the head out in front, shoulders (the 'leg' bones, which step)
// and hips (the 'arm' bones, which swing) at either end of a long body, the
// tail out behind. Creature units; PET_SCALE makes a cat ~28 cm at the
// shoulder, a little smaller than the family's pets.
const CAT_BONES=[
  ['root',null,[0,0,0]],['body','root',[0,0,0]],['torso','body',[0,0,0]],['head','body',[0,.42,.24]],
  ['earL','head',[-.08,.58,.26]],['earR','head',[.08,.58,.26]],
  ['eyes','head',[0,.505,.41]],['sleepEyes','head',[0,.505,.415]],['happyEyes','head',[0,.50,.415]],
  ['mouth','head',[0,.42,.45]],['mouthOpen','head',[0,.41,.44]],
  ['armL','body',[-.09,.32,-.20]],['armR','body',[.09,.32,-.20]],
  ['tail','body',[0,.36,-.30]],['wingL','body',[-.1,.4,-.2]],['wingR','body',[.1,.4,-.2]],
  ['legL','root',[-.075,.30,.16]],['legR','root',[.075,.30,.16]],
];
function makeSkeleton(layout=BONES){
  const bones=layout.map(([name])=>{const b=new THREE.Bone();b.name=name;return b;});
  layout.forEach(([name,parent,pos],i)=>{
    const b=bones[i];
    if(parent){const p=layout[boneIndex[parent]][2];b.position.set(pos[0]-p[0],pos[1]-p[1],pos[2]-p[2]);bones[boneIndex[parent]].add(b);}
  });
  bones.forEach(b=>{b.userData.rest=b.position.clone();b.rotation.order='YXZ';});
  return bones;
}

// Merge parts (already placed in creature space) into one skinned geometry.
const _v=new THREE.Vector3(),_n=new THREE.Vector3(),_nm=new THREE.Matrix3();
function mergeParts(parts,{surface=false}={}){
  let verts=0,indices=0;
  for(const p of parts){verts+=p.geo.attributes.position.count;indices+=p.geo.index?.count??p.geo.attributes.position.count;}
  const pos=new Float32Array(verts*3),nor=new Float32Array(verts*3),uv=new Float32Array(verts*2),col=new Float32Array(verts*3);
  const skinIndex=new Uint16Array(verts*4),skinWeight=new Float32Array(verts*4),surf=surface?new Float32Array(verts*3):null;
  const index=new Uint32Array(indices);
  let v=0,ix=0;
  for(const p of parts){
    const g=p.geo,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;_nm.getNormalMatrix(p.matrix);
    const count=g.index?.count??P.count;
    // Mirrored leaves and wings share a mesh with the originals. Three can't
    // flip winding per part, so do it here or the left wing shows its inside.
    const mirror=p.matrix.determinant()<0;
    for(let i=0;i<count;i++){
      const j=mirror?i+2-i%3*2:i;
      index[ix++]=(g.index?g.index.array[j]:j)+v;
    }
    for(let i=0;i<P.count;i++,v++){
      _v.fromBufferAttribute(P,i).applyMatrix4(p.matrix);pos[v*3]=_v.x;pos[v*3+1]=_v.y;pos[v*3+2]=_v.z;
      _n.fromBufferAttribute(N,i).applyMatrix3(_nm).normalize();nor[v*3]=_n.x;nor[v*3+1]=_n.y;nor[v*3+2]=_n.z;
      if(U){uv[v*2]=U.getX(i);uv[v*2+1]=U.getY(i);}
      if(p.pattern&&U){const q=p.pattern,row=q[Math.min(q.length-1,Math.max(0,Math.floor((1-U.getY(i))*q.length)))],c=row[Math.min(row.length-1,Math.max(0,Math.floor(U.getX(i)*row.length)))];col.set([c.r,c.g,c.b],v*3);}
      else{col[v*3]=p.color.r;col[v*3+1]=p.color.g;col[v*3+2]=p.color.b;}
      // Fade at the tips of the paws and the lower rim of the iris. Store
      // pigments on the vertex, keeping the coat and its patterns in one draw.
      if(p.tabby){
        // Dye the coat itself, including the nap behind both ears. The
        // taper keeps the stripes from forming a band around the muzzle.
        const y=P.getY(i),sx=p.tabby==='back'?P.getZ(i):P.getX(i);
        const sweep=(sx+.075*Math.sin(4*y))*(p.tabby==='back'?17:21);
        const dark=1-.58*THREE.MathUtils.smoothstep(y,.16,.7)
          *THREE.MathUtils.smoothstep(Math.cos(sweep),-.22,.67);
        for(let channel=0;channel<3;channel++)col[v*3+channel]*=dark;
      }
      if(p.tip){
        const t=THREE.MathUtils.smoothstep(-P.getY(i),.05,.83);
        col[v*3]+=(p.tip.r-col[v*3])*t;
        col[v*3+1]+=(p.tip.g-col[v*3+1])*t;
        col[v*3+2]+=(p.tip.b-col[v*3+2])*t;
      }
      skinIndex[v*4]=p.bone;skinWeight[v*4]=1;
      if(p.attachY){
        // The upper part of a cat's limb belongs to the shoulder/hip, while
        // its lower half follows the paw. A rigid capsule left a visible gap
        // at the joint at the far end of each planted step.
        const f=clamp((_v.y-p.attachY[0])/(p.attachY[1]-p.attachY[0]),0,1);
        const shoulder=f*f*(3-2*f);
        skinIndex[v*4+1]=boneIndex.torso;skinWeight[v*4]=1-shoulder;skinWeight[v*4+1]=shoulder;
      }
      if(surf){surf[v*3]=p.rough;surf[v*3+1]=p.emit;surf[v*3+2]=p.fuzz;}
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndex,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(skinWeight,4));
  if(surf)geo.setAttribute('aSurf',new THREE.BufferAttribute(surf,3));
  geo.setIndex(new THREE.BufferAttribute(index,1));
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}

// Soft-real fur: clumps of fur and fine strands from
// procedural noise (darker roots between clumps, lighter tips, a slightly
// richer colour like the painted adoption art), the same clumps bumping the
// normal so light breaks up across the coat, a velvet sheen at grazing angles
// and a soft textured fringe at the silhouette instead
// of a vinyl highlight. Grime (a dirty pet) shows as mud specks, not a blur.
const FUR_NOISE=`
float cpH(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cpN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(cpH(i),cpH(i+vec3(1,0,0)),f.x),mix(cpH(i+vec3(0,1,0)),cpH(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(cpH(i+vec3(0,0,1)),cpH(i+vec3(1,0,1)),f.x),mix(cpH(i+vec3(0,1,1)),cpH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const FUR_FRAGMENT=`
  float furLike=FURLIKE;
  vec3 clumpP=vFur*vec3(15.0,11.0,15.0);
  float clump=cpN(clumpP);
  float strand=cpN(vFur*vec3(93.0,29.0,93.0));
  float fiber=mix(clump,strand,0.56);
  float baseLum=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
  vec3 furCol=diffuseColor.rgb*mix(mix(0.57,0.76,smoothstep(0.3,0.85,baseLum)),1.16,fiber);
  float furLum=dot(furCol,vec3(0.2126,0.7152,0.0722));
  furCol=max(mix(vec3(furLum),furCol,1.12),0.0);
  diffuseColor.rgb=mix(diffuseColor.rgb,furCol,furLike);
  float speck=step(0.84,cpH(floor(vFur*34.0)))*step(0.35,clump);
  float mudSurface=max(furLike,step(0.4,vSurf.x)*(1.0-step(0.75,vSurf.x)));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.86,0.8,0.72),uGrime*0.6*mudSurface);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.26,0.19,0.13),uGrime*speck*0.85*mudSurface);`;
const FUR_NORMAL=`
  {float d=0.35;vec3 g=vec3(cpN(clumpP+vec3(d,0.0,0.0)),cpN(clumpP+vec3(0.0,d,0.0)),cpN(clumpP+vec3(0.0,0.0,d)))-clump;
   normal=normalize(normal-(mat3(viewMatrix)*g)*0.45*furLike);}`;
// One coat material for every creature: a MeshStandard shader with the fur
// added in onBeforeCompile, identical source and defines for all of them, so
// the whole cast shares a single GPU program (quick to compile at load; the
// old MeshPhysical sheen took three heavier programs). Per-part surface
// (roughness, glow, how furry) rides in a vertex attribute; the velvet sheen
// is an explicit grazing-angle term that follows the light the coat receives.
const COAT_KEY='craepet-coat-3';
function coatCompile(shader){
  Object.assign(shader.uniforms,this.userData.uniforms);
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec3 vFur;\nattribute vec3 aSurf;\nvarying vec3 vSurf;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvFur=position;\nvSurf=aSurf;');
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nvarying vec3 vFur;\nvarying vec3 vSurf;\nuniform float uRim;\nuniform float uGrime;\nuniform vec3 uSheen;'+FUR_NOISE)
    .replace('#include <color_fragment>','#include <color_fragment>'+FUR_FRAGMENT.replace('FURLIKE','vSurf.z'))
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vSurf.x;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+FUR_NORMAL)
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vSurf.y;')
    .replace('#include <opaque_fragment>',`float furF=pow(1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0),2.2);
  float coatLit=dot(totalDiffuse,vec3(0.3333))/max(dot(diffuseColor.rgb,vec3(0.3333)),0.05);
  outgoingLight*=1.0-0.28*furF*(1.0-fiber)*furLike;
  outgoingLight+=uSheen*pow(furF,1.4)*coatLit*0.55*furLike;
  outgoingLight+=mix(diffuseColor.rgb,vec3(1.0),0.25)*uRim*furF*furLike*(0.6+0.4*strand);
#include <opaque_fragment>`);
}
function creatureMaterial(sheenColor='#ffffff'){
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
  material.userData.uniforms={uRim:{value:.1},uGrime:{value:0},uSheen:{value:new THREE.Color(sheenColor).lerp(new THREE.Color('#ffffff'),.35).multiplyScalar(.85)}};
  material.onBeforeCompile=coatCompile;
  material.customProgramCacheKey=()=>COAT_KEY;
  return material;
}// A soft contact shadow: a warm dark core under the feet fading out past the
// body, so the pet reads as standing on oak, tile, carpet or lawn. One shared
// texture, built from numbers (it also works outside a browser, in tests).
let shadowTexture=null;
function contactShadowTexture(){
  if(shadowTexture)return shadowTexture;
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot(x+.5-size/2,y+.5-size/2)/(size/2);
    const a=Math.max(0,.5*Math.pow(Math.max(0,1-r),1.6)+.5*Math.exp(-Math.pow(r/.42,2))*(r<1?1:0));
    data.set([34,24,18,Math.round(Math.min(1,a)*255)],(y*size+x)*4);
  }
  shadowTexture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  shadowTexture.magFilter=shadowTexture.minFilter=THREE.LinearFilter;shadowTexture.colorSpace=THREE.SRGBColorSpace;
  shadowTexture.needsUpdate=true;shadowTexture.userData.shared=true;
  return shadowTexture;
}
const SHADOW_OPACITY=.78;
function contactShadow(width=.74,depth=.64){
  const geometry=new THREE.PlaneGeometry(width,depth);geometry.rotateX(-Math.PI/2);geometry.translate(0,.006,0);
  // The shadow is decoration on the floor, not part of the body: it keeps the
  // old 0.28 m disc's bounds so every measured pet size stays the same.
  geometry.boundingBox=new THREE.Box3(new THREE.Vector3(-.28,.012,-.28),new THREE.Vector3(.28,.012,.28));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:SHADOW_OPACITY,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));
  mesh.name='contact shadow';mesh.renderOrder=-1;
  return mesh;
}

// A worn item the same colour as the fur disappears (a blue scarf on a blue
// pet). Nudge its lightness until it reads against the body.
function readable(hex,body){
  const c=new THREE.Color(hex),b=new THREE.Color(body);
  const l=v=>.2126*v.r+.7152*v.g+.0722*v.b;
  if(Math.abs(l(c)-l(b))>.08||Math.hypot(c.r-b.r,c.g-b.g,c.b-b.b)>.25)return c;
  const hsl={};c.getHSL(hsl);c.setHSL(hsl.h,hsl.s,l(b)>.3?Math.max(0,hsl.l-.28):Math.min(1,hsl.l+.28));return c;
}

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// A foot stays on the floor while its body passes over it, then travels
// forward in a short lifted arc. Offsetting phases gives either alternating
// biped steps or the diagonal four-paw walk of a cat.
function footstep(phase,reach,height){
  const u=((phase/(Math.PI*2))%1+1)%1,stance=.62;
  if(u<stance)return {z:reach*(1-2*u/stance),y:0};
  const swing=(u-stance)/(1-stance),smooth=swing*swing*(3-2*swing);
  return {z:reach*(-1+2*smooth),y:height*Math.sin(Math.PI*swing)};
}

// The wardrobe shares bones and vertex colours with the animal. Each item
// is made at its wearing position, including the backs seen in the follow camera.
const brim=new THREE.CylinderGeometry(1,1,1,28);
const band=new THREE.TorusGeometry(1,.084,6,26);
const heartOutline=[];
for(let j=0;j<28;j++){
  const t=Math.PI*j/14;
  heartOutline.push([Math.sin(t)**3,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/15+.1]);
}
function spectacles(points){
  const path=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x,y,0)),true);
  return new THREE.TubeGeometry(path,48,.111,6,true);
}
const glasses={heartglasses:spectacles(heartOutline),starglasses:spectacles(starPoints),
  glasses:new THREE.TorusGeometry(1,.11,6,24)};
const pirateFront=profile([[-.25,-.018],[-.29,.14,-.14,.047,-.09,.142],
  [-.052,.218,.052,.218,.09,.142],[.14,.047,.29,.14,.25,-.018]],.025,.005);

function dressPet(part,wear,body,eyeX,eyeY,eyeZ){
  const gold='#ffc446',ink='#30293e',white='#fff3dc',ruby='#e83e61',iris='#8058c8';
  const h=wear.head;
  const head=(p,s,color,shape=sphere,rot=null,rough=.65,emit=0)=>
    part('detail','head',p,s,{shape,color,rot,rough,emit});
  const ring=(y,r,c,tilt=0)=>head([0,y,0],[r,r*.95,r],c,band,[Math.PI/2+tilt,0,0],.35);
  const button=(p,r,c)=>head(p,[r,r,r],c,smallSphere,null,.35,.09);
  if(h==='halo'){
    ring(1.012,.216,gold);
    for(const side of [-1,1])head([side*.175,1.021,.114],[.033,.046,.014],white,star,null,.2,.5);
  }else if(h==='bow'||h==='bunnyears'){
    for(const s of [-1,1]){
      if(h==='bow'){
        head([s*.102,.903,.077],[.115,.076,.045],ruby,sphere,[0,0,s*.36]);
        head([s*.088,.902,.115],[.068,.021,.012],'#aa264e',sphere,[0,0,s*.26]);
      }else{
        head([s*.116,1,.012],[.068,.222,.053],white,rabbitEar,[0,0,-s*.31]);
        head([s*.116,1,.052],[.043,.172,.016],'#fc859d',rabbitEar,[0,0,-s*.31]);
      }
    }
    if(h==='bow')head([0,.88,.106],[.062,.061,.045],'#ff8796');
    else ring(.842,.169,'#ee7692');
  }else if(h==='flowercrown'){
    ring(.846,.196,'#429651');
    for(let j=0;j<9;j++){
      const a=j*2*Math.PI/9;
      const radial=(r,w,y)=>[r*Math.sin(a)+w*Math.cos(a),y,r*Math.cos(a)-w*Math.sin(a)];
      for(let k=0;k<5;k++){
        const b=2*Math.PI*k/5;
        button(radial(.198,.036*Math.sin(b),.853+.036*Math.cos(b)),.029,['#ff7292',white,'#bc78d7'][j%3]);
      }
      button(radial(.217,0,.853),.025,gold);
    }
  }else if(/crown|princess|tiara/.test(h)){
    const tiara=h==='princess'||h==='tiara',trim=tiara?'#ffc4ca':gold;
    ring(.847,.18,trim);
    for(let i=-3;i<=3;i++){
      const a=i*Math.PI/7,x=.18*Math.sin(a),z=.17*Math.cos(a),height=.136-.024*Math.abs(i);
      head([x,.848+height/2,z],[.044,height,.02],trim,cone,[0,a,0],.26);
      if(h==='starcrown')head([x,.848+height,z],[.036,.036,.04],gold,star,[0,a,0],.32,.18);
      else button([x,.848+height,z],i===0?.034:.021,tiara?'#d648a3':ruby);
    }
  }else if(h==='santahat'||h==='wizard'||h==='partyhat'){
    const santa=h==='santahat',wizard=h==='wizard',base=santa?ruby:wizard?'#4a438b':iris;
    head([0,.856,0],wizard?[.281,.033,.25]:[.182,.049,.171],santa?white:base);
    head([0,.981,0],[.166,.294,.156],base,cone);
    ring(.882,.145,santa?white:gold);
    for(let i=0;i<9&&!santa;i++){
      const a=i*2.4,y=.92+i%3*.055,r=(1.13-y)*.55;
      head([r*Math.sin(a),y,r*Math.cos(a)],[.026,.026,.023],wizard?gold:[white,ruby,'#7ee4de'][i%3],
        wizard?star:smallSphere,[0,a,0],.38,.13);
    }
    button([0,1.124,0],santa?.063:.037,santa?white:gold);
  }else if(h==='chef'||h==='beanie'||h==='pumpkinhat'){
    const chef=h==='chef',pumpkin=h==='pumpkinhat',c=chef?white:pumpkin?'#ee8327':'#4e8fd6';
    if(chef)head([0,.911,0],[.18,.146,.171],white,brim);
    head([0,chef?1.009:.91,0],[.204,.124,.195],c);
    for(let i=0;i<10;i++){
      const a=i*.2*Math.PI;
      head([.143*Math.sin(a),chef?.996:.91,.134*Math.cos(a)],chef?[.093,.085,.092]:[.068,.116,.075],c,sphere,[0,a,0]);
    }
    if(!chef)head([0,1.044,0],pumpkin?[.039,.102,.039]:[.067,.069,.067],pumpkin?'#69954b':white,pumpkin?fringe:sphere,[0,0,.24]);
    ring(.855,chef?.18:.201,chef?white:pumpkin?'#bf521d':'#2b579d');
  }else if(h==='tophat'||h==='cowboy'||h==='pirate'||h==='helmet'){
    const color=h==='cowboy'?'#a96835':h==='helmet'?gold:ink;
    head([0,.857,0],[.274,.027,.229],color,brim);
    if(h==='tophat')head([0,.971,0],[.162,.232,.151],color,brim);
    else head([0,.903,0],[.20,.13,.183],color);
    if(h==='pirate'){
      for(const side of [-1,1]){
        head([0,.845,.182*side],[1,1,1],ink,pirateFront);
        head([0,.948,.205*side],[.063,.063,.038],white,star);
      }
    }else if(h==='helmet'){
      head([0,.93,.184],[.061,.061,.032],ink);
      head([0,.93,.201],[.045,.045,.024],white,sphere,null,.12,.8);
    }else ring(.894,h==='cowboy'?.193:.16,h==='cowboy'?'#5e341d':ruby);
  }
  if(wear.face){
    const f=wear.face,shade=f==='sunglasses';
    const color=readable(f==='heartglasses'?ruby:f==='starglasses'?gold:ink,body);
    const r=f==='starglasses'?.105:.09,z=eyeZ+.06;
    for(const side of [-1,1]){
      head([side*eyeX,eyeY,z],[r,r,r],color,glasses[f]||glasses.glasses,null,.32);
      if(shade)head([side*eyeX,eyeY,z],[.089,.087,.012],ink,sphere,null,.16);
      head([0,0,0],[1,1,1],color,taperedTube([[side*(eyeX+r*.93),eyeY,z],
        [side*.25,eyeY+.01,.161],[side*.238,eyeY+.005,.021]],.009,.76));
    }
    head([0,eyeY+.012,z],[eyeX-.066,.009,.009],color);
  }
  const neck=wear.neck;
  if(!neck)return;
  const color=readable(({bluescarf:'#57c4ff',medal:gold,pearls:white,bowtie:iris})[neck]||'#ff5d6c',body).getStyle();
  if(/scarf/.test(neck)){knittedScarf(part,color);return;}
  const chest=(p,s,shape,c=color,rot=null)=>part('detail','torso',p,s,{color:c,rough:.42,shape,rot});
  if(neck==='pearls'){
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      chest([.238*Math.sin(a),.46-.071*Math.cos(a),.226*Math.cos(a)],[.032,.032,.032],smallSphere);
    }
  }else{
    chest([0,.463,0],[.235,.218,.226],band,neck==='medal'?ruby:color,[Math.PI/2,0,0]);
    if(neck==='medal'){
      chest([0,.39,.23],[.071,.071,.028],sphere);
      chest([0,.39,.256],[.045,.045,.035],star,white);
    }else{
      for(const side of [-1,1])chest([side*.055,.466,.222],[.066,.047,.027],sphere);
      chest([0,.466,.245],[.029,.031,.022],sphere,'#b087e9');
    }
  }
}

function knittedScarf(part,color){
  const yarn={color:color||'#da233c',fuzz:.86},cream={color:'#fff1cc',fuzz:.75};
  function knit(pos,size,shape,rot,style=yarn){
    part('detail','torso',pos,size,{shape,rot,...style});
  }
  knit([0,.446,0],[.222,.228,.199],scarfLoop,[Math.PI/2+.065,0,0]);
  knit([0,.484,0],[.231,.229,.211],scarfLoop,[Math.PI/2-.024,.065,0],{...yarn,color:color?new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.18):'#ff3542'});
  knit([0,.502,0],[.236,.233,.056],scarfLoop,[Math.PI/2-.024,.065,0],cream);
  // The player usually sees the knot from behind during a walk.
  for(const [angle,length] of [[.57,.206],[-.18,.146]]){
    const end=(t,h,style)=>knit([.086+t*Math.sin(angle),.46-t*Math.cos(angle),-.209],
      [style ? .047:.046,h,style ? .026:.024],fringe,[0,0,angle],style);
    end(length/2,length);
    end(length*.69,.016,cream);
    end(length*.84,.011,{color:'#ffc854'});
    end(length,.029,cream);
  }
  knit([.087,.457,-.209],[.074,.058,.054],sphere,null,{...yarn,color:color?new THREE.Color(color).multiplyScalar(.7):'#bb233b'});
  if(color)return;
  const brass={color:'#ffb526',rough:.28,emit:.13};
  knit([0,.401,.230],[.041,.045,.038],sphere,null,brass);
  knit([0,.392,.230],[.046,.012,.042],sphere,null,{...brass,color:'#ffdf62'});
  knit([0,.373,.258],[.008,.011,.006],smallSphere,null,{color:'#78321b'});
}

export function creature(pet,palette={body:'#57c4ff',accent:'#dcf3ff'},extras=[]) {
  const root=new THREE.Group();
  const bones=makeSkeleton(pet.species==='cat'?CAT_BONES:BONES),B=Object.fromEntries(bones.map(b=>[b.name,b]));
  root.add(bones[0]);
  // A patterned colour (stripes, spots, rainbow…) is painted into the fur's
  // vertex colours from the same 16x22 pattern the 2D art uses, so every
  // creature keeps one shared shader with no texture.
  const pattern=palette.pattern?palette.pattern.map(row=>row.map(c=>new THREE.Color(c))):null;
  const FUR=palette.body,ACCENT=palette.accent,sp=pet.species;
  const skin=sp==='flarn'||sp==='zibbit',skinRough=sp==='zibbit'?.42:.66;
  const parts=[];
  const _q=new THREE.Quaternion(),_e=new THREE.Euler();
  function place(pos,size,rot){_e.set(rot?.[0]||0,rot?.[1]||0,rot?.[2]||0);return new THREE.Matrix4().compose(new THREE.Vector3(...pos),_q.setFromEuler(_e).clone(),new THREE.Vector3(...size));}
  // part(kind, bone, position, size, {shape, rot, color, rough, emit})
  function part(kind,bone,pos,size,{shape=sphere,rot=null,color=null,rough=.95,emit=0,attachY=null,fuzz=null,tip=null,tabby=null}={}){
    const fur=kind==='fur';
    parts.push({geo:shape,tabby,tip:tip&&new THREE.Color(tip),matrix:place(pos,size,rot),bone:boneIndex[bone],color:new THREE.Color(fur?(color||FUR):(color||ACCENT)),pattern:fur&&!color?pattern:null,rough:fur?(skin?skinRough:1):rough,emit,attachY,fuzz:fuzz??(fur&&!skin?1:0)});
  }
  const rig={species:sp,egg:!!pet.egg,hopper:sp==='snorbit'&&!pet.egg,floater:sp==='glimmr'&&!pet.egg,
    ears:false,tail:false,wings:false};
  const DARK='#33242b',WHITE='#fffdf3';
  if(pet.egg){
    part('detail','body',[0,.30,0],[.24,.32,.24],{shape:eggShell,rough:.7});
    // Nest each spot against the shell, with the broad edge tangent to it.
    for(let i=0;i<11;i++){
      const a=i*2.4,y=(i%3-1)*.135,r=.24*(1-.12*y/.32)*Math.sqrt(1-(y/.32)**2)-.003;
      const size=i%2?.054:.038;
      const pitch=-Math.atan2(y/.32**2,r/.24**2);
      const rot=new THREE.Euler(pitch,a,0,'YXZ').reorder('XYZ').toArray();
      part('fur','body',[Math.sin(a)*r,.30+y,Math.cos(a)*r],[size,size,.014],{fuzz:0,rot});
    }
  }else if(sp==='cat'){
    // A house cat: a long body on four legs, pointed ears, a whiskery muzzle
    // and a tail held up. The coat is palette.body; the bib, belly, muzzle
    // and paws are white (an orange-and-white or a black-and-white cat).
    rig.ears=rig.tail=true;rig.cat=true;
    const white={color:WHITE},eye=palette.eyes||'#8fc24c';
    part('fur','torso',[0,.36,-.02],[.17,.16,.32],{shape:cheekHead,tabby:'back'});
    part('fur','torso',[0,.38,.14],[.15,.15,.14],{shape:roundSphere});
    part('fur','torso',[0,.37,-.20],[.16,.15,.14],{shape:roundSphere});
    part('fur','torso',[0,.29,-.02],[.13,.10,.27],{shape:roundSphere,...white});
    part('fur','torso',[0,.37,.20],[.10,.10,.07],white);
    part('fur','head',[0,.48,.30],[.135,.125,.13],{shape:cheekHead,tabby:'head'});
    for(const side of [-1,1]){
      const L=side<0?'L':'R';
      part('fur','head',[side*.07,.44,.36],[.06,.05,.05]);
      part('fur','ear'+L,[side*.075,.60,.27],[.060,.087,.047],{shape:kittenEar,rot:[0,0,-side*.15]});
      part('detail','ear'+L,[side*.075,.595,.305],[.034,.059,.014],{shape:kittenEar,rot:[0,0,-side*.15],color:'#f0a8b0',rough:.8});
      part('detail','eyes',[side*.055,.505,.405],[.03,.034,.018],{color:eye,rough:.3});
      part('detail','eyes',[side*.055,.505,.42],[.011,.03,.008],{color:'#1a120e',rough:.25});
      part('detail','eyes',[side*.055+.012,.515,.424],[.008,.009,.005],{color:WHITE,rough:.2,emit:.55});
      part('detail','sleepEyes',[side*.055,.505,.418],[.032,.02,.032],{shape:arc,rot:[0,0,Math.PI],color:DARK,rough:.6});
      part('detail','happyEyes',[side*.055,.50,.418],[.03,.035,.03],{shape:arc,color:DARK,rough:.6});
      // Front legs step (shoulders); hind legs swing (hips).
      part('fur','leg'+L,[side*.075,.17,.16],[.05,.17,.055],{attachY:[.20,.31]});
      part('fur','leg'+L,[side*.075,.035,.17],[.055,.035,.06],white);
      part('fur','arm'+L,[side*.09,.20,-.20],[.065,.18,.085],{attachY:[.23,.34]});
      part('fur','arm'+L,[side*.09,.035,-.16],[.058,.035,.065],white);
    }
    part('fur','head',[0,.435,.40],[.075,.055,.06],white);
    part('detail','head',[0,.45,.445],[.018,.014,.012],{color:'#e8899a',rough:.5});
    // Whiskers are part of the moving head, with a dark root and pale tips.
    // They make the cats' faces legible when seen from the side in the house.
    for(const side of [-1,1])for(let i=0;i<3;i++){
      part('detail','head',[side*(.117+i*.006),.43+(i-1)*.022,.43],[.075,.004,.005],
        {rot:[0,side*.14,(i-1)*side*.18],color:'#f4e7d8',rough:1});
    }
    part('detail','mouth',[0,.42,.45],[.02,.014,.02],{shape:arc,rot:[.2,0,Math.PI],color:DARK,rough:.6});
    part('detail','mouthOpen',[0,.41,.44],[.02,.018,.01],{color:'#5a2a33',rough:.5});
    part('fur','tail',[0,0,0],[1,1,1],{shape:taperedTube([[0,.36,-.28],[0,.44,-.45],[.015,.57,-.55],[.025,.622,-.50]],.036,.68)});
    part('fur','tail',[.025,.622,-.50],[.026,.029,.028],{shape:roundSphere,...white});
  }else{
    // Preserve the house-sized envelopes while giving each species its own
    // anatomy: a rabbit, kitten, pocket dragon, leafy fawn, sprite and frog.
    const frog=sp==='zibbit',sprite=sp==='glimmr',rabbit=sp==='snorbit';
    const eyeY=frog?.83:.70,eyeX=frog?.145:.105,eyeZ=frog?.192:.218;
    if(frog)for(const name of ['eyes','sleepEyes','happyEyes']){
      B[name].position.y+=eyeY-.70;B[name].userData.rest.copy(B[name].position);
    }
    part('fur','torso',sprite?[.025,.305,0]:[0,.36,0],sprite?[.25,.315,.22]:rabbit?[.235,.30,.215]:frog?[.26,.28,.22]:[.26,.30,.22],{shape:sprite?wispBody:torso});
    part('detail','torso',[0,.35,.191],sprite?[.13,.18,.036]:[.155,.195,.045],{shape:roundSphere,rough:skin?skinRough:.98,fuzz:skin?0:.72});
    // A neck overlaps both volumes, rather than leaving a seam under the chin.
    part('fur','head',[0,.53,.012],[.18,.105,.16],{shape:roundSphere});
    part('fur','head',[0,frog?.646:.66,.025],frog?[.27,.192,.225]:rabbit?[.245,.225,.22]:[.255,.225,.22],{shape:cheekHead,tabby:sp==='puddlepop'?'head':null});
    const pawTip=new THREE.Color(FUR).lerp(new THREE.Color(ACCENT),.67);
    const iris=frog?'#f7a234':sp==='flarn'?'#9bcf42':sp==='puddlepop'?'#52d295':sprite?'#a084ed':'#bc6a39';
    for(const side of [-1,1]){
      const L=side<0?'L':'R';
      if(!sprite){
        part('fur','leg'+L,[side*.16,.09,.07],[rabbit?.112:.105,.10,rabbit?.17:.15],{shape:paw,tip:pawTip});
        // Blend the shoulder into the trunk as the hand swings, keeping the
        // upper fur attached instead of a separate floating oval.
        if(!pet.winged&&!pet.sliding)part('fur','arm'+L,[side*.255,.35,.015],[.075,.16,.085],{tip:pawTip,attachY:[.40,.505]});
        if(!frog)for(let toe=-1;toe<=1;toe++){
          const x=side*.16+toe*.054;
          part('fur','leg'+L,[x,.064,(rabbit?.214:.194)-.014*Math.abs(toe)],[.041,.047,.046],
            {shape:smallSphere,tip:pawTip});
          if(sp==='flarn')part('detail','leg'+L,[x,.055,.234-.013*Math.abs(toe)],[.019,.055,.021],
            {shape:cone,rot:[1.73,0,0],rough:.46});
        }
        if(sp==='blorb'||rabbit)part('fur','arm'+L,[side*.252,.246,.036],[.075,.072,.088],{tip:pawTip});
      }else part('fur','arm'+L,[side*.255,.39,.01],[.075,.11,.065],{tip:pawTip});
      // Eye whites, irises and wet corneal highlights keep their own smooth
      // finish, even when the surrounding coat has a rough velvet surface.
      part('detail','eyes',[side*eyeX,eyeY,eyeZ],[.072,.08,.034],{color:WHITE,rough:.29});
      part('detail','eyes',[side*(eyeX-.004),eyeY-.004,eyeZ+.025],[.060,.070,.019],
        {color:'#3a2542',tip:iris,rough:.31});
      part('detail','eyes',[side*(eyeX-.006),eyeY,eyeZ+.037],[.044,.051,.012],{color:'#190e20',rough:.24});
      part('detail','eyes',[side*eyeX+.02,eyeY+.019,eyeZ+.047],[.015,.017,.006],{shape:smallSphere,color:WHITE,rough:.16,emit:.6});
      part('detail','eyes',[side*eyeX-.023,eyeY-.022,eyeZ+.047],[.008,.008,.004],{shape:smallSphere,color:WHITE,emit:.45});
      part('detail','sleepEyes',[side*eyeX,eyeY,eyeZ+.036],[.05,.03,.05],{shape:arc,rot:[0,0,Math.PI],color:DARK,rough:.6});
      part('detail','happyEyes',[side*eyeX,eyeY-.015,eyeZ+.036],[.048,.05,.05],{shape:arc,color:DARK,rough:.6});
      part('detail','head',[side*.157,.607,frog?.205:rabbit?.185:.19],[.045,.024,.012],{rot:[.2,side*.62,0],color:'#ff8e9a',rough:.94});
      if(!frog)part('fur','head',[side*.039,.582,.21],[.060,.045,.044],{color:sp==='puddlepop'||rabbit||sp==='blorb'?ACCENT:undefined});
    }
    if(frog){
      for(const side of [-1,1])part('detail','head',[side*.033,.641,.248],[.010,.007,.005],{color:'#506d3b',rough:.7});
    }else part('detail','head',[0,.594,.249],[.032,.021,.018],{color:rabbit?'#bb6065':DARK,rough:.28});
    part('detail','mouth',[0,frog?.59:.563,.245],[frog?.090:.042,.034,.036],{shape:arc,rot:[.2,0,Math.PI],color:DARK,rough:.6});
    part('detail','mouthOpen',[0,frog?.572:.547,.234],[frog?.074:.041,.032,.019],{color:'#5a2a33',rough:.5});
    part('detail','mouthOpen',[0,frog?.56:.535,.249],[frog?.035:.023,.011,.008],{color:'#f07a8c',rough:.5});
    if(rabbit||sp==='blorb'){
      rig.tail=true;
      part('detail','tail',[0,.266,-.210],rabbit?[.097,.090,.081]:[.068,.064,.063],{rough:.97,fuzz:1});
    }
    if(rabbit){rig.ears=true;for(const side of [-1,1]){
      const E='ear'+(side<0?'L':'R');
      part('fur',E,[side*.14,1.02,0],[.085,.32,.07],{shape:rabbitEar,rot:[0,0,-side*.2]});
      part('detail',E,[side*.144,1.03,.053],[.055,.25,.021],{shape:rabbitEar,rot:[0,0,-side*.2],rough:.98,fuzz:.65});
    }}
    if(sp==='puddlepop'){
      rig.ears=true;
      for(const side of [-1,1]){const E='ear'+(side<0?'L':'R');
        part('fur',E,[side*.18,.867,0],[.101,.136,.087],{shape:kittenEar,rot:[0,0,-side*.34]});
        part('detail',E,[side*.191,.884,.055],[.060,.092,.022],{shape:kittenEar,rot:[0,0,-side*.34],rough:.98,fuzz:.55});
      }
    }
    if(sp==='puddlepop'||rabbit){
      for(const side of [-1,1])for(let i=-1;i<=1;i++){
        part('detail','head',[0,0,0],[1,1,1],{shape:taperedTube([[side*.065,.581+i*.009,.242],
          [side*.154,.585+i*.020,.224],[side*.252,.573+i*.042,.193]],.004,.18),color:WHITE});
        part('detail','head',[side*(.065-Math.abs(i)*.01),.581+i*.014,.25],[.005,.005,.005],
          {shape:smallSphere,color:'#ac7372'});
      }
    }
    if(sp==='flarn'){
      rig.ears=true;
      for(const side of [-1,1])part('detail','ear'+(side<0?'L':'R'),[0,0,0],[1,1,1],
        {shape:taperedTube([[side*.16,.795,-.012],[side*.201,.89,-.035],[side*.198,.975,-.045],[side*.161,1.014,-.038]],.057,.06),rough:.48});
      // Small overlapping scales along the crown and back identify a dragon
      // without covering its skin in the fur shader used by the mammals.
      for(const [y,z,tilt] of [[.87,-.07,-.52],[.795,-.155,-1],[.685,-.187,-1.4],[.57,-.166,-1.7]])
        part('detail','head',[0,y,z],[.049,.123,.051],{shape:cone,rot:[tilt,0,0],rough:.66});
    }
    if(sp==='twiggle'){
      rig.ears=true;
      for(const side of [-1,1]){const E='ear'+(side<0?'L':'R');
        part('fur',E,[0,0,0],[1,1,1],{shape:taperedTube([[side*.14,.80,0],[side*.15,.93,0],[side*.23,1.015,0],[side*.17,1.091,0]],.019,.70)});
        part('fur',E,[0,0,0],[1,1,1],{shape:taperedTube([[side*.15,.93,0],[side*.112,1,.012],[side*.103,1.045,.014]],.017,.42)});
        part('detail',E,[side*.15,.945,.008],[side*.253,.15,.06],{shape:leaf,rot:[0,0,side*.45],color:new THREE.Color(FUR).lerp(new THREE.Color(ACCENT),.25).getStyle(),rough:.82});
        part('detail',E,[0,0,0],[1,1,1],{shape:taperedTube([[side*.16,.95,.016],[side*.27,1.010,.016],[side*.375,1.060,.016]],.004,.50),color:ACCENT,rough:.95});
      }
      for(const side of [-1,1])for(const [x,y,z] of [[.123,.305,-.184],[.159,.364,-.169],[.104,.403,-.196]]){
        part('detail','torso',[side*x,y,z],[.031,.021,.012],
          {shape:smallSphere,rot:[0,-side*.54,0],color:ACCENT,rough:1,fuzz:.5});
      }
    }
    if(sp==='flarn'||sprite){
      rig.wings=true;
      for(const side of [-1,1]){const W='wing'+(side<0?'L':'R');
        part('detail',W,[side*.2,.50,-.13],[side,1,1],{shape:sprite?spriteWing:dragonWing,rough:sprite?.74:.64,emit:sprite?.06:0});
        // The player sees the wing backs during the walk. Model the leading
        // edge and ribs all the way through the membrane on both faces.
        const ribColor=new THREE.Color(ACCENT).lerp(new THREE.Color(FUR),.66).multiplyScalar(.73);
        const ribs=sprite?[[.55,.59],[.46,.36]]:[[.59,.66],[.49,.435],[.34,.38]];
        for(const [i,[x,y]] of ribs.entries()){
          part('detail',W,[0,0,0],[1,1,1],{shape:taperedTube([[side*.21,.50,-.13],
            [side*((.21+x)/2),(.50+y)/2+(i?.021:.073),-.13],[side*x,y,-.13]],i?.023:.026,.89),
            color:ribColor,rough:.69});
        }
        if(sprite){
          for(const [x,y,r] of [[.485,.534,.036],[.418,.521,.021],[.427,.426,.029]]){
            part('detail',W,[side*x,y,-.13],[r,r*.84,.023],{shape:smallSphere,color:FUR,emit:.16});
          }
          part('detail',W,[side*.211,.475,-.163],[side*.273,.177,.10],
            {shape:leaf,rot:[0,0,-side*.51],color:ribColor,emit:.1});
        }
      }
    }
    if(frog){
      rig.ears=true;
      for(const side of [-1,1]){const E='ear'+(side<0?'L':'R');
        part('fur',E,[side*.145,.861,.04],[.105,.089,.095],{shape:roundSphere});
        part('fur','head',[side*.145,.807,.132],[.097,.091,.078]);
        const foot='leg'+(side<0?'L':'R');
        part('detail',foot,[side*.25,.063,.15],[.17,.10,.17],{shape:webFoot,color:FUR,rough:.45});
        for(const [x,z] of [[.105,.238],[.204,.3],[.307,.3],[.397,.256]]){
          part('detail',foot,[side*x,.063,z],[.031,.026,.032],{color:pawTip,rough:.39,shape:smallSphere});
        }
        for(const [x,y,z,r] of [[.076,.71,-.187,.032],[.138,.684,-.166,.025],[.114,.633,-.18,.022]]){
          part('detail','head',[side*x,y,z],[r,r,.018],{shape:smallSphere,rot:[.18,-side*.48],color:pawTip,rough:.45});
        }
      }
      part('detail','head',[0,.864,.105],[.061,.061,.062],{shape:star,color:'#ffd94e',rough:.46,emit:.15});
    }
    if(sp==='blorb'){
      for(let j=0;j<3;j++)part('fur','head',[0,0,0],[1,1,1],{shape:taperedTube([
        [-.042+j*.039,.844,.02],[.005+j*.036,.9-j*.014,.038],[.092+j*.027,.94-j*.026,.064]],.05,.04)});
      rig.ears=true;
      for(const side of [-1,1]){const E='ear'+(side<0?'L':'R');
        part('fur',E,[side*.19,.83,-.01],[.10,.12,.085],{shape:roundSphere});
        part('detail',E,[side*.19,.833,.062],[.060,.074,.021],{rough:.98,fuzz:.75});
      }
    }
    if(sp==='flarn'||sp==='puddlepop'||sp==='twiggle'){
      rig.tail=true;
      const points=sp==='puddlepop'?[[0,.30,-.12],[0,.28,-.34],[.035,.33,-.525],[.06,.43,-.535],[.07,.44,-.46]]:
        sp==='flarn'?[[0,.30,-.12],[0,.265,-.31],[.035,.30,-.48],[.045,.38,-.57]]:
        [[0,.30,-.12],[0,.27,-.30],[0,.33,-.52],[0,.38,-.55]];
      part('fur','tail',[0,0,0],[1,1,1],{shape:taperedTube(points,.062,sp==='flarn'?.18:.64)});
      const tip=points.at(-1);part('detail','tail',tip,sp==='flarn'?[.042,.072,.025]:[.044,.049,.043],{shape:sp==='flarn'?cone:roundSphere,color:ACCENT,rough:skin?.6:.99,fuzz:skin?0:.8});
    }
    if(sprite){
      for(const points of [[[0,.85,0],[.02,.99,0],[.065,1.079,0]],[[.02,.86,.012],[.13,.95,.005],[.15,.995,0]]])
        part('detail','head',[0,0,0],[1,1,1],{shape:taperedTube(points,.027,.28),rough:.98,fuzz:.6,emit:.06});
    }
    const wear=pet.wear||{};
    dressPet(part,wear,FUR,eyeX,eyeY,eyeZ);
    // A seasonal scarf never overrides a saved accessory or studio uniform.
    if(christmasWeek&&!wear.neck&&!extras.length)knittedScarf(part);
  }
  for(const x of extras)part(x.kind||'detail',x.bone||'head',x.pos,x.size,
    {shape:x.shape||sphere,rot:x.rot,color:x.color,rough:x.rough??.9});
  // Build the creature: one skinned mesh on its skeleton (plus the shadow).
  root.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(bones);
  const meshes=[];
  for(const list of [parts]){
    const geo=mergeParts(list,{surface:true});
    const mesh=new THREE.SkinnedMesh(geo,creatureMaterial(pattern?'#ffffff':palette.body));
    mesh.name='creature';mesh.bind(skeleton,new THREE.Matrix4());
    // At rest the skinned body is exactly the merged geometry; animation only
    // ever moves parts a few centimetres, so a padded sphere culls safely.
    // Bounds are measured the way the separate spheres always were (each part's
    // own box, turned with it), so every size the tests and camera use is kept.
    const box=new THREE.Box3();for(const p of list){if(!p.geo.boundingBox)p.geo.computeBoundingBox();box.union(p.geo.boundingBox.clone().applyMatrix4(p.matrix));}
    mesh.boundingBox=box;mesh.boundingSphere=geo.boundingSphere.clone();mesh.boundingSphere.radius*=1.3;
    root.add(mesh);meshes.push(mesh);
  }
  const shadow=contactShadow();root.add(shadow);
  for(const name of ['sleepEyes','happyEyes','mouthOpen'])B[name].scale.setScalar(1e-4);

  // ----- animation state -------------------------------------------------
  const st={t:Math.random()*10,phase:Math.random()*Math.PI*2,walk:0,run:0,bob:0,bobVel:0,lastBob:0,lift:0,hopT:-1,hopK:1,airborne:false,airPose:0,land:0,lean:0,roll:0,lastYaw:null,lastWorld:null,lastTime:null,
    feet:Object.fromEntries(['legL','legR','armL','armR'].map(n=>[n,{anchor:new THREE.Vector3(),local:new THREE.Vector3(),lastWorld:null,stance:false}])),strideX:0,strideZ:1,lastScale:null,
    sit:0,lie:0,stretch:0,sniff:0,shake:0,scratch:0,fold:0,lookYaw:0,lookPitch:0,
    expr:{sleep:0,happy:0,tired:0,yawn:0,sad:0},blinkIn:1+Math.random()*3,blink:0,wobbleIn:3+Math.random()*4,wobble:0,
    want:{expression:'idle',pose:{},look:[0,0],fold:0,grime:0}};
  function setExpression(name){st.want.expression=name||'idle';}
  function setPose(pose){st.want.pose=pose||{};}
  function look(yaw=0,pitch=0){st.want.look=[clamp(yaw,-1.1,1.1),clamp(pitch,-.5,.6)];}
  function hop(strength=1){if(st.hopT<0||st.hopT>.6){st.hopT=0;st.hopK=strength;}}
  function setAirborne(value){if(st.airborne&&!value)st.land=1;st.airborne=!!value;}
  function fold(v){st.want.fold=v;}
  function setGrime(v){st.want.grime=clamp(v,0,1);}
  const approach=(cur,target,k)=>cur+(target-cur)*k;
  const worldAt=new THREE.Vector3(),worldScale=new THREE.Vector3(),worldForward=new THREE.Vector3(),worldQ=new THREE.Quaternion();
  function update(dt,{moving=false,speed=0,reduced=false}={}){
    dt=clamp(dt,0,.1);st.t+=dt;
    const k=reduced?1:1-Math.exp(-dt*8),kSlow=reduced?1:1-Math.exp(-dt*3);
    st.airPose=approach(st.airPose,st.airborne&&!reduced?1:0,k);
    st.land=reduced?0:st.land*Math.exp(-dt*12);
    // Turning rate from the heading the caller set, for leaning into turns.
    const yaw=root.rotation.y,turnDelta=st.lastYaw===null?0:wrap(yaw-st.lastYaw),turnRate=dt===0?0:turnDelta/dt;st.lastYaw=yaw;
    const w=st.want,ex=w.expression,pose=w.pose;
    for(const key of ['sit','lie','stretch','sniff','shake','scratch'])st[key]=approach(st[key],pose[key]||0,k);
    const targets={sleep:ex==='sleep'?1:0,happy:ex==='happy'||ex==='squint'?1:0,tired:ex==='tired'||ex==='yawn'?1:0,yawn:ex==='yawn'?1:0,sad:ex==='sad'?1:0};
    for(const key in targets)st.expr[key]=approach(st.expr[key],targets[key],reduced?1:1-Math.exp(-dt*10));
    st.lookYaw=approach(st.lookYaw,w.look[0],reduced?1:1-Math.exp(-dt*5));st.lookPitch=approach(st.lookPitch,w.look[1],reduced?1:1-Math.exp(-dt*5));
    st.fold=approach(st.fold,w.fold,1-Math.exp(-dt*10));
    for(const m of meshes)m.material.userData.uniforms.uGrime.value=w.grime;
    // During stance each paw moves backward by the distance its owner really
    // traveled. The old speed-driven phase crossed a full cycle while the
    // avatar moved much farther than a paw could reach, visibly skating.
    const pivot=!moving&&Math.abs(turnRate)>.2&&!rig.petpetId&&!rig.floater&&!st.airborne&&st.hopT<0&&st.sit<.05&&st.lie<.05&&st.stretch<.05;
    st.walk=approach(st.walk,moving||pivot?1:0,reduced?1:1-Math.exp(-dt*12));
    const v=moving?speed:0;st.run=approach(st.run,clamp((v-1.9)/1.2,0,1),k);
    root.updateWorldMatrix(true,false);root.matrixWorld.decompose(worldAt,worldQ,worldScale);
    worldForward.set(0,0,1).applyQuaternion(worldQ);
    const dx=st.lastWorld?worldAt.x-st.lastWorld.x:0,dz=st.lastWorld?worldAt.z-st.lastWorld.z:0;
    const travel=dx*worldForward.x+dz*worldForward.z;
    const sideTravel=dx*worldForward.z-dz*worldForward.x;
    if(!st.lastWorld)st.lastWorld=worldAt.clone();else st.lastWorld.copy(worldAt);
    if(Math.hypot(dx,dz)>.5||st.lastScale!==null&&Math.abs(worldScale.x-st.lastScale)>.01)
      for(const foot of Object.values(st.feet)){foot.stance=false;foot.lastWorld=null;}
    st.lastScale=worldScale.x;
    const reach=rig.cat?.13:.15;
    const lateral=moving&&Math.abs(sideTravel)>Math.abs(travel)*1.2;
    if(moving&&Math.hypot(dx,dz)<.5){
      const distance=lateral?Math.abs(sideTravel):travel;
      st.phase+=distance/(2*(lateral?reach*.55:reach)*Math.max(.01,worldScale.x))*.62*Math.PI*2;
    }else if(pivot)st.phase+=Math.abs(turnDelta)*(rig.cat?.17:.19)/(2*reach)*.62*Math.PI*2;
    st.strideX=lateral?Math.sign(sideTravel):0;st.strideZ=lateral?0:1;
    const walkW=st.walk,P=st.phase;
    // Hop impulse (hello, joy, a stair tread).
    let hopLift=0,hopSquash=0,hopAir=0;
    if(st.hopT>=0){st.hopT+=dt/(.42+.1*st.hopK);const h=st.hopT;
      if(h>=1)st.hopT=-1;
      else if(!reduced){hopLift=Math.sin(Math.PI*h)*.16*st.hopK;hopAir=Math.sin(Math.PI*h);
        // Compress before launch and on touchdown; extend through the apex.
        hopSquash=(h<.16?-(1-h/.16):h>.84?-(h-.84)/.16:hopAir*.34)*.12*st.hopK;}}
    if(rig.egg){
      // An egg only wobbles: now and then on its own, harder when tapped or
      // greeted, and rocks along when you carry it about.
      st.wobbleIn-=dt;if(st.wobbleIn<=0){st.wobbleIn=5+Math.random()*4;st.wobble=1;}
      st.wobble=Math.max(0,st.wobble-dt/.7);
      const wob=reduced?0:(Math.sin(st.t*18)*.07*st.wobble+Math.sin(P)*.08*walkW+(st.hopT>=0?Math.sin(st.hopT*Math.PI*4)*.14*st.hopK:0));
      B.body.rotation.z=wob;B.body.rotation.x=reduced?0:Math.sin(st.t*1.3)*.01;
      B.body.position.y=reduced?0:hopLift*.25;
      shadow.scale.setScalar(1);shadow.material.opacity=SHADOW_OPACITY;
      return;
    }
    // Body height: step bob, the snorbit's hop, a glimmr's float, hops.
    let lift;
    if(rig.petpetId==='snail')lift=0;
    else if(rig.hopper)lift=Math.max(0,Math.sin(P))*(.05+.02*v)*walkW;
    else lift=Math.abs(Math.sin(P))*(rig.cat?.009:.014)*walkW;
    const float=rig.floater?(.06+(reduced?0:Math.sin(st.t*2)*.035)):0;
    if(reduced)lift=0;
    const breathe=reduced?0:(1-walkW)*Math.sin(st.t*(st.expr.sleep>.5?2.8:5.6))*(st.expr.sleep>.5?.03:.018);
    st.bobVel=dt>0?(lift-st.lastBob)/dt:0;st.lastBob=lift;
    const squash=reduced?0:clamp(st.bobVel*.5,-.07,.07)+hopSquash-st.land*.11;
    const sy=(1+squash+breathe)*(1-.08*st.sit-.2*st.lie)*(1-.06*st.stretch),sxz=1/Math.sqrt(Math.max(.5,1+squash))*(1+.1*st.lie);
    // Breathing and squash only change the torso; the head, arms, wings and
    // tail ride on its top so nothing grows taller than the pet at rest.
    B.torso.scale.set(sxz,sy,sxz*(1+.08*st.stretch));
    for(const name of ['head','armL','armR','tail','wingL','wingR']){const r=B[name].userData.rest;B[name].position.set(r.x,r.y*Math.min(sy,1+breathe*.3),r.z);}
    if(rig.petpetId==='snail'){B.head.position.y-=.16;B.head.position.z+=.09;}
    B.body.position.set(0,lift+hopLift+float-.05*st.sit-(rig.cat?.1:0)*st.lie,0);
    st.lean=approach(st.lean,reduced?0:v*.035*walkW,k);
    st.roll=approach(st.roll,reduced?0:clamp(-turnRate*.06,-.2,.2)*walkW,k);
    const shake=reduced?0:Math.sin(st.t*30)*.32*st.shake;
    // (A cat stretches long and low, not up on its hind legs.)
    B.body.rotation.set(st.lean+.22*st.sniff+.3*st.stretch*(rig.cat?.15:1)+(rig.cat?.08:.85)*st.lie,
      shake,st.roll+(rig.floater&&!reduced?Math.sin(st.t*8)*.025:0));
    // Head: look, sniff the floor, droop when tired or asleep, tilt to scratch.
    const nod=reduced?0:Math.sin(st.t*14)*.05*st.sniff;
    B.head.rotation.set(-st.lookPitch+.4*st.sniff+.3*st.lie+.12*st.expr.tired-.25*st.expr.yawn+nod-.3*st.stretch,st.lookYaw-shake*1.4,(reduced?0:Math.sin(st.t*9))*.05*st.scratch+.1*st.scratch);
    // Feet and arms.
    const A=reach*(lateral?.55:1)*walkW*(reduced?.5:1),lift2=(rig.cat?.08:.075)*walkW*(reduced?0:1);
    // A stance paw remembers its point on the floor. Inverting the current
    // parent transform keeps it there through yaw, strafing and body bob.
    const plant=(name,stance)=>{
      const bone=B[name],foot=st.feet[name];
      if(stance){
        if(!foot.stance){
          if(foot.lastWorld)foot.anchor.copy(foot.lastWorld);
          else{bone.parent.updateWorldMatrix(true,false);foot.anchor.copy(bone.position);bone.parent.localToWorld(foot.anchor);}
          bone.parent.updateWorldMatrix(true,false);bone.parent.worldToLocal(foot.local.copy(foot.anchor));bone.position.x=foot.local.x;bone.position.z=foot.local.z;
        }
        else{bone.parent.updateWorldMatrix(true,false);bone.parent.worldToLocal(foot.local.copy(foot.anchor));bone.position.x=foot.local.x;bone.position.z=foot.local.z;}
      }
      foot.stance=stance;
    };
    const hopFeet=rig.hopper;
    for(const [name,side,off] of [['legL',-1,0],['legR',1,Math.PI]]){
      const ph=P+(hopFeet?0:off),rest=B[name].userData.rest,step=footstep(ph,A,lift2);
      const poseY=rig.cat?-.13*st.sit-.18*st.lie:-.025*st.sit+.02*st.lie;
      B[name].position.set(rest.x*(rig.floater?.65:1+.2*st.lie)+step.z*st.strideX,rest.y+step.y+float+poseY+hopLift+(rig.hopper?lift:0)+st.airPose*.085+
        (rig.floater?.06:0)+(st.scratch&&side>0?.05*st.scratch:0),rest.z+step.z*st.strideZ+.05*st.sit+.08*st.lie-.08*st.stretch-(rig.floater?.08:0));
      if(rig.petpetId==='snail')B[name].position.set(rest.x*.65,rest.y-.035,rest.z-.03);
      else plant(name,walkW>.1&&step.y<.004&&!st.airborne&&st.lie<.05&&st.sit<.05);
    }
    for(const [name,side,off] of [['armL',-1,Math.PI],['armR',1,0]]){
      const arm=B[name],rest=arm.userData.rest;
      if(rig.cat){
        const step=footstep(P+off,A,lift2*.85);
        arm.position.set(rest.x+step.z*st.strideX,rest.y+step.y-lift-.07*st.sit-.13*st.lie+hopAir*.04+st.airPose*.07,
          rest.z+step.z*st.strideZ+.08*st.stretch-.04*st.lie);
        arm.rotation.set(-.2*st.stretch,0,0);
        plant(name,walkW>.1&&step.y<.004&&!st.airborne&&st.lie<.05&&st.sit<.05);
      }else{
        arm.rotation.set((rig.petpetId==='snail'?0:reduced?0:-Math.sin(P+off)*.55*walkW)-1.1*st.stretch-.3*st.sit-.45*hopAir-.55*st.airPose,0,
          side*(.15*st.lie+(reduced?0:.08*st.shake*Math.sin(st.t*30))));
      }
    }
    // Ears: bounce a beat behind the body, droop when tired, sad or asleep.
    if(rig.ears){const droop=.35*st.expr.tired+.45*st.expr.sad+.3*st.lie,flick=reduced?0:clamp(-st.bobVel*.8,-.25,.25)+(st.scratch?Math.sin(st.t*22)*.2*st.scratch:0);
      B.earL.rotation.set(flick+.2*droop,0,droop);B.earR.rotation.set(flick+.2*droop,0,-droop);}
    if(rig.tail){const wagAmp=.15+.35*st.expr.happy+.1*walkW,wagRate=3+9*st.expr.happy+4*walkW;
      B.tail.rotation.set(-.25*st.run+.6*st.fold,(reduced?0:Math.sin(st.t*wagRate))*wagAmp*(1-st.lie*.8),0);}
    if(rig.wings){const flap=reduced?0:Math.sin(st.t*(rig.floater?16:12))*(rig.floater?.3:.12+.25*walkW+.3*st.expr.happy)*(1-st.fold);
      B.wingL.rotation.set(0,.9*st.fold,-flap);B.wingR.rotation.set(0,-.9*st.fold,flap);}
    // Face: blink every few seconds; closed eyes when asleep; ^ ^ when happy.
    st.blinkIn-=dt;if(st.blinkIn<=0){st.blink=.14;st.blinkIn=2.5+Math.random()*3.5;}
    st.blink=Math.max(0,st.blink-dt);
    const closed=Math.max(st.expr.sleep,st.expr.happy);
    const open=(1-closed)*(st.blink>0?.08:1)*(1-.45*st.expr.tired);
    B.eyes.scale.set(1,Math.max(1e-4,open),Math.max(1e-4,closed>.98?0:1));
    B.sleepEyes.scale.setScalar(Math.max(1e-4,st.expr.sleep));
    B.happyEyes.scale.setScalar(Math.max(1e-4,st.expr.happy*(1-st.expr.sleep)));
    const mouthOpen=Math.max(st.expr.yawn*1.35,st.expr.happy*.75);
    B.mouthOpen.scale.set(Math.max(1e-4,mouthOpen),Math.max(1e-4,mouthOpen*(1+st.expr.yawn*.6)),Math.max(1e-4,mouthOpen));
    B.mouth.scale.set(1,Math.max(1e-4,(1-st.expr.sad*1.6)*(1-st.expr.yawn)),1);
    // The contact shadow shrinks and fades while the body is off the floor.
    const air=hopLift+float+lift*.5;
    shadow.scale.setScalar(1-clamp(air*1.4,0,.45));
    // The plane belongs to the creature root. While a physical jump lifts
    // that root off the surface, fade the plane so it never hangs in midair.
    shadow.material.opacity=SHADOW_OPACITY*(1-clamp(air*2.2,0,.55))*(st.airborne?0:1-st.airPose);
    for(const [name,foot] of Object.entries(st.feet)){
      if(!foot.lastWorld)foot.lastWorld=new THREE.Vector3();
      B[name].getWorldPosition(foot.lastWorld);
    }
  }
  Object.assign(rig,{bones:B,skeleton,meshes,shadow,head:B.head,setExpression,setPose,look,hop,setAirborne,fold,setGrime,update,
    get state(){return {expression:st.want.expression,pose:{...st.want.pose},sleep:+st.expr.sleep.toFixed(2),happy:+st.expr.happy.toFixed(2)};}});
  root.userData.rig=rig;root.userData.head=B.head;
  // Older callers (and companions) still just say "time, walking?".
  root.userData.animate=(time,moving,reduced,speed)=>{
    const dt=st.lastTime===null?0:time-st.lastTime;st.lastTime=time;
    update(dt,{moving,speed:moving?(speed??.45):0,reduced});
  };
  return root;
}
// A stand-in pet carrying the materials every creature uses (the shared coat
// and the contact shadow), so the page can compile those shaders in parallel
// with the house's while loading. Take it out of the scene afterwards without
// disposing it, and the real pets reuse the compiled programs.
export function warmupCast(){
  const group=new THREE.Group();group.name='creature shader warm-up';
  const pet=creature({species:'blorb'});pet.scale.setScalar(PET_SCALE);group.add(pet);
  return group;
}
export function disposeCreature(root){
  const mats=new Set();
  root.traverse(m=>{if(m.material)mats.add(m.material);if(m.geometry&&!shared.has(m.geometry))m.geometry.dispose();if(m.isSkinnedMesh)m.skeleton?.dispose();});
  mats.forEach(m=>{if(m.map&&!m.map.userData.shared)m.map.dispose();m.dispose();});root.removeFromParent();
}
export function petpet(id){
  const palette={duckling:['#ffd863','#ff9f45'],snail:['#c99a6b','#ffe2bd'],blobbin:['#6fdc8c','#e0ffe9'],moth:['#c9a7f5','#fff0c9'],kit:['#ffb28a','#fff0e6'],hedge:['#8f684e','#e3cdae'],wisp:['#c6edff','#ffffff'],starling:['#ffd863','#fff8de']}[id]||['#ffe6a2','#fff8de'];
  // A small neutral body is a canvas for each companion's own silhouette;
  // the adult Blorb's round bear ears made a snail or bird look like a bear.
  const species={moth:'craepet',kit:'cat',wisp:'glimmr',hedge:'craepet',starling:'craepet',snail:'craepet',duckling:'craepet',blobbin:'craepet'}[id]||'craepet';
  const extras=[];
  const add=(bone,pos,size,color,shape=sphere,rot=null,kind='detail')=>extras.push({bone,pos,size,color,shape,rot,kind});
  if(id==='duckling'){
    add('head',[0,.554,.288],[.119,.039,.114],'#b35630',sphere);
    for(const s of [-1,1]){
      add('head',[s*.048,.634,.348],[.010,.007,.016],'#974a30',smallSphere);
      add('head',[s*.033,.871,.003],[.045,.089,.036],palette[0],sphere,[.3,0,-.48],'fur');
    }
    add('head',[0,.59,.30],[.13,.055,.11],'#ef8b3f',roundSphere);
    for(const s of [-1,1]){add('wing'+(s<0?'L':'R'),[s*.27,.41,-.01],[.14,.065,.12],palette[0],roundSphere,[0,0,s*.3],'fur');
      add('leg'+(s<0?'L':'R'),[s*.16,.015,.16],[.11,.03,.15],'#ec8a37',roundSphere);}
    add('tail',[0,.40,-.27],[.11,.09,.13],palette[0],cone,[-.7,0,0],'fur');
  }else if(id==='snail'){
    // A continuous low sole is the contact surface; the borrowed Craepet
    // limbs below are hidden so the shell reads as a gliding snail.
    add('body',[0,.105,.01],[.29,.095,.35],palette[0],roundSphere,null,'fur');
    add('body',[0,.415,-.205],[.315,.328,.31],'#e6ba7b',roundSphere);
    // Inset the coil into the shell along the surface normal.
    const coil=[];
    for(let j=0;j<=32;j++){
      const a=j*.37,r=.015+j*.008;
      coil.push([Math.sin(a)*r,.415+Math.cos(a)*r,-.205-.31*Math.sqrt(1-(r/.32)**2)]);
    }
    add('body',[0,0,0],[1,1,1],'#98664f',taperedTube(coil,.012,2));
    for(const s of [-1,1]){
      add('head',[s*.11,.932,.09],[.018,.129,.018],palette[0],sphere,null,'fur');
      add('head',[s*.11,1.05,.09],[.045,.045,.045],'#fff7e6');
    }
  }else if(id==='hedge'){
    for(let i=0;i<40;i++){
      const a=i*2.399,y=.26+(i%7)*.08;
      add('body',[Math.cos(a)*.19,y,-.078-Math.abs(Math.sin(a))*.119],
        [.065,.21,.065],i%3?'#70513e':'#ac7556',cone,[-.79,0,-Math.cos(a)*.84]);
    }
    add('head',[0,.57,.26],[.075,.045,.10],'#3b2d29',roundSphere);
  }else if(id==='moth'){
    for(const s of [-1,1]){add('wing'+(s<0?'L':'R'),[s*.40,.55,-.09],[.23,.21,.025],'#eee0ff',roundSphere,[0,0,s*.25]);
      add('wing'+(s<0?'L':'R'),[s*.35,.37,-.10],[.15,.12,.025],'#aa83d6',roundSphere,[0,0,-s*.25]);
      const wing='wing'+(s<0?'L':'R');
      add(wing,[s*.47,.596,-.09],[.096,.089,.035],'#a775c7',sphere);
      add(wing,[s*.47,.596,-.09],[.053,.051,.039],'#ffdb95',sphere);
      add('head',[0,0,0],[1,1,1],'#785c91',taperedTube([[s*.08,.82,0],[s*.11,.98,0],[s*.19,1.05,0]],.018,.68));
      add('head',[s*.19,1.05,0],[.03,.03,.03],'#fff3ca',sphere);
    }
  }else if(id==='starling'){
    add('head',[0,.59,.29],[.075,.045,.10],'#d88935',cone,[Math.PI/2,0,0]);
    for(const s of [-1,1])for(let j=0;j<3;j++){
      add('wing'+(s<0?'L':'R'),[s*(.39-j*.028),.554-j*.057,-.11],[.208-j*.023,.052,.040],
        ['#dc8838','#edb83f','#ffdf8a'][j],roundSphere,[0,0,s*(.4-j*.19)]);
    }
    add('tail',[0,.34,-.31],[.11,.035,.20],'#d88935',roundSphere);
  }else if(id==='wisp'){
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;add('head',[Math.cos(a)*.17,.88,Math.sin(a)*.13],[.04,.08,.04],'#f9ffff',roundSphere,null,'fur');}
  }else if(id==='blobbin'){
    for(const s of [-1,1]){add('head',[s*.15,.92,0],[.035,.15,.035],palette[0],sphere,null,'fur');
      add('head',[s*.15,.99,0],[.075,.075,.06],palette[1],roundSphere);
      add('leg'+(s<0?'L':'R'),[s*.23,.015,.13],[.14,.025,.12],palette[0],roundSphere);}
  }
  const winged=['duckling','moth','starling'].includes(id);
  const root=creature({species,winged,sliding:id==='snail'},{body:palette[0],accent:palette[1]},extras);root.scale.setScalar(.35);
  const rig=root.userData.rig;rig.petpetId=id;
  if(winged)rig.wings=true;
  if(id==='duckling')rig.bones.head.scale.set(.85,.85,.85);
  if(id==='snail'){
    rig.bones.head.scale.set(.68,.60,.75);
    for(const name of ['armL','armR','legL','legR'])rig.bones[name].scale.setScalar(1e-4);
  }
  if(id==='hedge')rig.bones.head.scale.set(.8,.8,.8);
  if(id==='blobbin')rig.bones.head.scale.set(1.2,.75,1);
  // Its small world scale makes each planted stride shorter, so its paws
  // naturally cycle faster while keeping up with the owner.
  return root;
}
// A small cream name pill (the HUD's own look), sized to its text.
export function labelSprite(text,color='#3b2e25'){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const font='800 44px ui-rounded,"Nunito","Trebuchet MS",system-ui,sans-serif';ctx.font=font;
  const w=Math.min(1000,Math.ceil(ctx.measureText(text).width)+64),h=76;canvas.width=w;canvas.height=h;
  ctx.font=font;ctx.fillStyle='#fff8ec';ctx.strokeStyle='#e8dcc8';ctx.lineWidth=5;
  ctx.beginPath();ctx.roundRect(3,3,w-6,h-6,(h-6)/2);ctx.fill();ctx.stroke();
  ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2+2,w-40);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:true,transparent:true}));s.scale.set(.3*w/h,.3,1);s.userData.aspect=w/h;return s;
}
