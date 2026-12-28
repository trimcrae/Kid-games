// The code-built Craepets are rigged: a head that looks round, eyes that
// blink and close, feet that step, poses to sit, lie and stretch. None of it
// may change how big a pet is at rest, make it taller than the dining table
// in any pose, or cost more than three draw calls per creature.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import * as THREE from '../house-test/vendor/three.module.min.js';
import {creature,petpet,disposeCreature,PET_SCALE} from '../house-test/creatures.mjs';

const {colliders}=JSON.parse(fs.readFileSync(new URL('../house-test/house.json',import.meta.url),'utf8'));
const table=colliders.find(b=>b.name==='Tabletop.005').max[1];
// Rest bounds of the separate-sphere creatures this rig replaced (min xyz, max xyz at PET_SCALE).
const LEGACY={
  craepet:[-.198,-.006,-.168,.198,.531,.168],snorbit:[-.198,-.006,-.168,.198,.81,.168],puddlepop:[-.198,-.006,-.349,.198,.615,.168],
  flarn:[-.366,-.006,-.349,.366,.615,.168],twiggle:[-.238,-.006,-.349,.238,.657,.168],glimmr:[-.366,-.006,-.168,.366,.657,.168],
  zibbit:[-.252,-.006,-.168,.252,.57,.192],blorb:[-.198,-.006,-.168,.198,.57,.168],egg:[-.168,-.006,-.168,.168,.372,.168],
};
const species=['craepet','snorbit','puddlepop','flarn','twiggle','glimmr','zibbit','blorb'];
function build(pet){const c=creature(pet);c.scale.setScalar(PET_SCALE);c.updateMatrixWorld(true);return c;}
function bounds(c,precise=false){c.updateMatrixWorld(true);return new THREE.Box3().setFromObject(c,precise);}
function draws(c){let n=0;c.traverse(m=>{if(m.isMesh&&m.visible)n++;});return n;}
function run(c,seconds,opts={},each){const rig=c.userData.rig;for(let t=0;t<seconds;t+=1/30){rig.update(1/30,opts);each?.(t);}}

for(const sp of species){
  for(const egg of [false,true]){
    const key=egg?'egg':sp,c=build({species:sp,egg}),rig=c.userData.rig;
    assert(rig&&rig.head&&rig.bones.body,`${key} has no rig`);
    const b=bounds(c),want=LEGACY[key],got=[...b.min.toArray(),...b.max.toArray()];
    got.forEach((v,i)=>assert(Math.abs(v-want[i])<=.01,`${sp}${egg?' egg':''} rest bounds moved: ${got.map(v=>v.toFixed(3))} vs ${want}`));
    assert(draws(c)<=3,`${key} costs ${draws(c)} draw calls`);
    if(egg)continue;
    // Every face and pose stays inside the rest height (never over the table).
    const rest=bounds(c,true).max.y;
    for(const expression of ['idle','happy','sleep','tired','yawn','sad','squint'])
      for(const pose of [{},{sit:1},{lie:1},{stretch:1},{sniff:1},{shake:1},{scratch:1}]){
        rig.setExpression(expression);rig.setPose(pose);rig.look(.9,.3);run(c,.8);
        const top=bounds(c,true).max.y;
        // A glimmr is a wisp: it has always floated up to 6 cm off the floor.
        assert(top<=rest+(sp==='glimmr'?.07:.012)&&top<table+.05,`${sp} ${expression} ${JSON.stringify(pose)} stands ${top.toFixed(3)} m (rest ${rest.toFixed(3)})`);
      }
    rig.setExpression('idle');rig.setPose({});rig.look(0,0);run(c,1);
  }
}

// Gait: feet keep pace with the ground; a run steps faster and longer, not
// just the walk tempo at a higher speed.
{
  const c=build({species:'blorb'}),rig=c.userData.rig,leg=rig.bones.legL;
  function cadence(speed){let crossings=0,last=null,reach=0,slip=0,stances=0,prior=null;const z0=leg.userData.rest.z;
    for(let t=0;t<2;t+=1/60){c.position.z+=speed/60;rig.update(1/60,{moving:true,speed});
      const s=Math.sign(leg.position.z-z0);if(last!==null&&s!==last&&s!==0)crossings++;if(s!==0)last=s;
      reach=Math.max(reach,Math.abs(leg.position.z-z0));c.updateMatrixWorld(true);
      const paw=leg.getWorldPosition(new THREE.Vector3());
      if(t>.4&&prior&&Math.abs(leg.position.y-leg.userData.rest.y)<.001&&Math.abs(prior.y-leg.userData.rest.y)<.001){slip=Math.max(slip,Math.abs(paw.z-prior.z));stances++;}
      prior={z:paw.z,y:leg.position.y};}
    return {hz:crossings/2/2,reach,slip,stances};}
  const walk=cadence(1.9),runFast=cadence(3.1);
  assert(walk.hz>4&&walk.hz<8,`walk cadence ${walk.hz} Hz`);
  assert(runFast.hz>walk.hz,'running does not step faster');
  assert(walk.reach>.1,'feet barely move');
  assert(walk.stances>20&&walk.slip<.006,`planted paw slid ${walk.slip.toFixed(3)} m per frame`);
  // A backward step must plant in the opposite direction too.
  let last=null,reverseSlip=0,reverseStances=0;
  for(let t=0;t<1;t+=1/60){c.position.z-=1.2/60;rig.update(1/60,{moving:true,speed:1.2});c.updateMatrixWorld(true);
    const z=leg.getWorldPosition(new THREE.Vector3()).z,y=leg.position.y;
    if(t>.25&&last&&Math.abs(y-leg.userData.rest.y)<.001&&Math.abs(last.y-leg.userData.rest.y)<.001){reverseSlip=Math.max(reverseSlip,Math.abs(z-last.z));reverseStances++;}
    last={z,y};}
  assert(reverseStances>10&&reverseSlip<.006,`backward planted paw slid ${reverseSlip.toFixed(3)} m`);
}
// Each moving foot should flex during recovery, then lie flat by touchdown.
// Ears follow a hop, and cheering or stopping cannot jump a tail
// discontinuously to a different angle in the middle of a wag.
{
  const c=build({species:'puddlepop'}),rig=c.userData.rig;
  const {legL,tail,earL,earR}=rig.bones;
  let flex=0,wag=0,lag=0,asymmetry=0,prior=null;
  for(let frame=0;frame<240;frame++){
    const moving=frame>=24&&frame<95;
    if(frame===54)rig.setExpression('happy');
    if(frame===80)rig.setExpression('idle');
    if(frame===130)rig.hop(1);
    if(moving)c.position.z+=.016;
    rig.update(1/60,{moving,speed:moving?.96:0});
    if(frame===68){
      assert(rig.bones.happyEyes.scale.y>.9&&rig.bones.eyes.scale.x<.01,'iris showed through a closed lid');
      assert.equal(rig.bones.happyEyes.scale.x,1,'smiling lids slid in towards the nose');
    }
    if(moving){
      flex=Math.max(flex,Math.abs(legL.rotation.x));
      if(Math.abs(legL.position.y-legL.userData.rest.y)<.004)
        assert(Math.abs(legL.rotation.x)<.001,'a stance paw tipped off the floor');
    }
    if(frame>=130&&frame<165)lag=Math.max(lag,Math.abs(earL.rotation.x));
    asymmetry=Math.max(asymmetry,Math.abs(earL.rotation.y+earR.rotation.y));
    wag=Math.max(wag,Math.abs(tail.rotation.y));
    if(prior!==null)assert(Math.abs(tail.rotation.y-prior)<.15,'wag skipped during a change in speed or expression');
    prior=tail.rotation.y;
  }
  assert(flex>.1&&wag>.23&&lag>.14&&asymmetry>.04,'missing paw, ear or tail motion');
  rig.update(1/60,{reduced:true});
  for(const bone of [legL,earL,earR,tail])
    assert(bone.quaternion.angleTo(new THREE.Quaternion())<.001,bone.name+' kept moving under reduced motion');
  disposeCreature(c);
}
// A wing must sweep back as well as flap. The area swept in this plane is
// zero for a single rigid hinge, even if the model itself is mounted at a tilt.
for(const id of ['glimmr','flarn','duckling','moth','starling']){
  const c=id==='glimmr'||id==='flarn'?build({species:id}):petpet(id);
  const rig=c.userData.rig,{wingL,wingR}=rig.bones;
  let sweep=0,last=null;
  for(let frame=0;frame<90;frame++){
    rig.update(1/60);
    const {y,z}=wingL.rotation;
    if(last)sweep+=last.y*z-last.z*y;
    assert(Math.abs(y+wingR.rotation.y)+Math.abs(z+wingR.rotation.z)<.001,id+' lost mirrored wing motion');
    last={y,z};
  }
  assert(Math.abs(sweep)>.04,id+' lacks a wing recovery stroke');
  rig.fold(1);run(c,1);
  assert(Math.abs(wingL.rotation.z)<.002&&wingL.rotation.y>.85,id+' failed to tuck wings');
  rig.fold(0);run(c,1,{reduced:true});
  assert(wingL.quaternion.angleTo(new THREE.Quaternion())<.001,id+' kept flapping under reduced motion');
  disposeCreature(c);
}
// A stationary turn and a sideways step both move feet through a real gait.
// During stance their world positions remain planted even as the root turns
// or slides; swing paws stay on their own side of the body.
{
  const c=build({species:'blorb'}),rig=c.userData.rig,leg=rig.bones.legL;
  let previous=null,slip=0,planted=0,sideReach=0;
  for(let i=0;i<90;i++){
    c.position.x+=1/60;rig.update(1/60,{moving:true,speed:1});c.updateMatrixWorld(true);
    const p=leg.getWorldPosition(new THREE.Vector3());
    const low=leg.position.y-leg.userData.rest.y<.001;
    if(i>20&&low&&previous?.low){slip=Math.max(slip,p.distanceTo(previous.p));planted++;}
    sideReach=Math.max(sideReach,Math.abs(leg.position.x-leg.userData.rest.x));
    assert(rig.bones.legL.position.x<rig.bones.legR.position.x,'sideways paws crossed');
    previous={p,low};
  }
  assert(planted>10&&slip<.007,`sideways planted paw slid ${slip}`);
  assert(sideReach>.08,'sideways travel did not swing the foot sideways');
  previous=null;slip=0;planted=0;
  for(let i=0;i<100;i++){
    c.rotation.y+=.025;rig.update(1/60);c.updateMatrixWorld(true);
    const p=leg.getWorldPosition(new THREE.Vector3());
    const low=leg.position.y-leg.userData.rest.y<.001;
    if(i>20&&low&&previous?.low){slip=Math.max(slip,p.distanceTo(previous.p));planted++;}
    previous={p,low};
  }
  assert(planted>10&&slip<.007,`turning planted paw swept ${slip}`);
  c.position.x+=12;rig.update(1/60,{moving:true,speed:1});
  assert(Math.abs(leg.position.x-leg.userData.rest.x)<.4,'teleport stretched a planted leg toward the old room');
  rig.setPose({sit:1});run(c,.8);
  const angle=c.rotation.y;c.rotation.y+=.5;rig.update(1/60);
  assert(Math.abs(leg.position.y-leg.userData.rest.y)<.12,'seated turn incorrectly triggered a walking step');
  c.rotation.y=angle;
}
// A cat's upper fore- and hindlegs blend into the trunk. The old rigid
// capsules translated away from their shoulder/hip on a long planted stride.
{
  const c=build({species:'cat'}),rig=c.userData.rig,mesh=rig.meshes[0],g=mesh.geometry;
  const P=g.getAttribute('position'),I=g.getAttribute('skinIndex'),W=g.getAttribute('skinWeight');
  const torsoIndex=rig.skeleton.bones.indexOf(rig.bones.torso);
  const sample={};
  for(const name of ['legL','armR']){
    const limbIndex=rig.skeleton.bones.indexOf(rig.bones[name]);
    let upper=-1,lower=-1;
    for(let i=0;i<P.count;i++)if(I.getX(i)===limbIndex&&I.getY(i)===torsoIndex){
      if(P.getY(i)>.30&&W.getY(i)>.8)upper=i;
      if(P.getY(i)<.12&&W.getY(i)<.2)lower=i;
    }
    assert(upper>=0&&lower>=0,`${name} has no attached shoulder and free paw`);
    sample[name]={upper,lower,baseUpper:null,baseLower:null,maxUpper:0,maxLower:0};
  }
  c.updateMatrixWorld(true);
  const transformed=i=>mesh.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(P,i));
  for(const s of Object.values(sample)){s.baseUpper=transformed(s.upper);s.baseLower=transformed(s.lower);}
  for(let i=0;i<100;i++){
    c.position.z+=.015;rig.update(1/60,{moving:true,speed:.9});c.updateMatrixWorld(true);
    for(const s of Object.values(sample)){
      s.maxUpper=Math.max(s.maxUpper,Math.abs(transformed(s.upper).z-s.baseUpper.z));
      s.maxLower=Math.max(s.maxLower,Math.abs(transformed(s.lower).z-s.baseLower.z));
    }
  }
  for(const [name,s] of Object.entries(sample))
    assert(s.maxLower>.05&&s.maxUpper<s.maxLower*.45,`${name} detached from trunk: upper ${s.maxUpper}, lower ${s.maxLower}`);
}
// A snail glides on a broad foot instead of hopping or pumping four limbs.
{
  const c=petpet('snail'),rig=c.userData.rig,leg=rig.bones.legL,arm=rig.bones.armL;
  let highest=0,armSwing=0;
  for(let i=0;i<90;i++){c.position.z+=.01;rig.update(1/60,{moving:true,speed:.6});
    highest=Math.max(highest,Math.abs(leg.position.y-leg.userData.rest.y));armSwing=Math.max(armSwing,Math.abs(arm.rotation.x));}
  assert(highest<.04&&armSwing<.001,`snail still walks: lift ${highest}, arm ${armSwing}`);
}
// Blinks happen on their own; a sleeping pet's eyes stay shut.
{
  const c=build({species:'zibbit'}),rig=c.userData.rig;let blinked=false;
  run(c,8,{},()=>{if(rig.bones.eyes.scale.y<.2)blinked=true;});assert(blinked,'never blinked');
  rig.setExpression('sleep');run(c,1.5);let opened=false;run(c,6,{},()=>{if(rig.bones.eyes.scale.y>.05)opened=true;});
  assert(!opened&&rig.bones.sleepEyes.scale.x>.9,'sleeping eyes opened');
}
// Reduced motion: no breathing, bobbing, hopping or swaying on the spot.
{
  const c=build({species:'snorbit'}),rig=c.userData.rig,body=rig.bones.body;const seen=new Set();
  rig.hop(1);run(c,3,{reduced:true},()=>seen.add([body.position.y,rig.bones.torso.scale.y,rig.bones.head.position.y,body.rotation.x,body.rotation.z].map(v=>v.toFixed(4)).join()));
  assert.equal(seen.size,1,'the body moved under reduced motion');
}
// Expressive hops carry the paws with the body. A physical jump hides the
// root-bound shadow until landing, when the torso briefly compresses.
{
  const c=build({species:'blorb'}),rig=c.userData.rig,leg=rig.bones.legL;
  rig.hop(1);run(c,.25);assert(leg.position.y-leg.userData.rest.y>.09,'hop left paws on the floor');
  rig.setAirborne(true);run(c,.5);assert(rig.shadow.material.opacity<.04,'contact shadow floated in the air');
  rig.setAirborne(false);rig.update(1/60);
  assert(rig.bones.torso.scale.y<.98,'landing had no compression');
  run(c,.5);assert(rig.shadow.material.opacity>.5,'shadow did not return after landing');
}
// Sleep is a curled, floor-level posture, not an upright standing pet with
// just its head tilted.
{
  const c=build({species:'blorb'}),rig=c.userData.rig,rest=bounds(c,true).max.y;
  rig.setPose({lie:1});run(c,1);assert(bounds(c,true).max.y<rest-.07,'sleep stayed upright');
}
// A glimmr floats and its shadow lightens; everyone else stands on the floor.
{
  const g=build({species:'glimmr'});run(g,1);assert(g.userData.rig.bones.body.position.y>.02,'glimmr does not float');
  assert(g.userData.rig.shadow.material.opacity<build({species:'blorb'}).userData.rig.shadow.material.opacity,'floating shadow not lighter');
}
// The house cats: four legs on the same bones, ears and a tail that animate,
// below every family pet's head, and never up on their hind legs in any pose.
{
  for(const [name,body] of [['Bubba','#d98a3d'],['Beebs','#2a2629']]){
    const c=creature({species:'cat',name},{body,accent:'#fff6e8'});c.scale.setScalar(PET_SCALE);c.updateMatrixWorld(true);const rig=c.userData.rig;
    assert(rig.cat&&rig.ears&&rig.tail,`${name} is not rigged as a cat`);
    assert(draws(c)<=3,`${name} costs ${draws(c)} draw calls`);
    const b=bounds(c,true),size=b.getSize(new THREE.Vector3());
    assert(size.y>.3&&size.y<.42&&size.z>size.y,`${name} is not cat-shaped: ${size.toArray().map(v=>v.toFixed(2))}`);
    const rest=b.max.y;
    for(const pose of [{},{sit:1},{lie:1},{stretch:1}]){rig.setPose(pose);run(c,.8,{moving:true,speed:1});run(c,.4);assert(bounds(c,true).max.y<=rest+.03,`${name} ${JSON.stringify(pose)} reared up`);}
    rig.setPose({});let diagonal=0,opposite=0,frontSlip=0,frontStances=0,prior=null;
    for(let t=0;t<1;t+=1/60){c.position.z+=.9/60;rig.update(1/60,{moving:true,speed:.9});
      const front=rig.bones.legL.position.z-rig.bones.legL.userData.rest.z;
      const farHind=rig.bones.armR.position.z-rig.bones.armR.userData.rest.z;
      const nearHind=rig.bones.armL.position.z-rig.bones.armL.userData.rest.z;
      if(t>.3){diagonal+=Math.abs(front-farHind);opposite+=Math.abs(front-nearHind);}
      c.updateMatrixWorld(true);const paw=rig.bones.armL.getWorldPosition(new THREE.Vector3());
      const low=rig.bones.armL.position.y-rig.bones.armL.userData.rest.y+rig.bones.body.position.y<.003;
      if(t>.3&&low&&prior?.low){frontSlip=Math.max(frontSlip,Math.abs(paw.z-prior.z));frontStances++;}
      prior={z:paw.z,low};}
    assert(diagonal<opposite*.7,`${name} did not alternate diagonal paws`);
    assert(frontStances>5&&frontSlip<.009,`${name} front paw slid ${frontSlip.toFixed(3)} m`);
    assert(bounds(c,true).max.y<LEGACY.craepet[4],`${name} stands taller than a Craepet`);
  }
}
// A petpet rides at its own tiny scale on the same three draw calls.
{
  const owner=build({species:'blorb'}),p=petpet('duckling');assert(draws(p)<=3,'petpet draw calls');
  owner.add(p);assert(bounds(p).getSize(new THREE.Vector3()).y<bounds(owner).getSize(new THREE.Vector3()).y/2,'petpet outgrew its owner');
}
// Disposal frees every material and geometry, but never the shared shadow.
{
  const c=build({species:'flarn',wear:{head:'partyhat',neck:'scarf'}});let freed=0;const mats=new Set();
  c.traverse(m=>{if(m.material)mats.add(m.material);});mats.forEach(m=>m.addEventListener('dispose',()=>freed++));
  const shadowMap=c.userData.rig.shadow.material.map;let shadowFreed=false;shadowMap.addEventListener('dispose',()=>shadowFreed=true);
  disposeCreature(c);assert.equal(freed,mats.size,'materials not all disposed');assert(!shadowFreed,'shared shadow texture was disposed');
}
console.log(`PASS creature rig: ${species.length} bodies + eggs + 2 cats keep their rest bounds, ≤3 draw calls each, every pose under the ${table.toFixed(2)} m table; gait, blink, sleep, float and reduced motion behave`);

// Every creature shares one coat program: the same shader source and cache key.
{const a=build({species:'zibbit'}),b=build({species:'glimmr',egg:true}),p=petpet('moth');const keys=new Set();for(const c of [a,b,p])c.traverse(m=>{if(m.isSkinnedMesh){keys.add(m.material.customProgramCacheKey()+'|'+m.material.onBeforeCompile.toString().length+'|'+m.material.type);}});assert.equal(keys.size,1,'creatures compile more than one shader program: '+[...keys]);}

// Walk with every item in the real wardrobe. The two scarves share a cut,
// but a cook's toque, mining helmet, crown, etc. need distinct silhouettes.
{
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync(new URL('../games/craepets/pets.js',import.meta.url),'utf8'),context);
  const {SPECIES,WEAR}=context.window.CPPets;
  for(const {id:species} of SPECIES){
    const hats=new Map();
    for(const {id,slot} of WEAR){
      const root=build({species,wear:{[slot]:id}}),rig=root.userData.rig;
      assert(draws(root)<=3,species+' '+id+' exceeded the draw budget');
      rig.update(.05,{moving:true,speed:1.3});
      root.updateMatrixWorld(true);
      const mesh=rig.meshes[0],{position,color}=mesh.geometry.attributes;
      assert(color.array.every(Number.isFinite),species+' '+id+' invalid colour');
      if(slot==='head'){
        const shape=createHash('sha256').update(position.array).digest('hex');
        assert(!hats.has(shape),species+' '+id+' reused the shape of '+hats.get(shape));
        hats.set(shape,id);
      }
      for(let i=0;i<position.count;i+=57){
        const point=mesh.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(position,i));
        assert(point.toArray().every(Number.isFinite),species+' '+id+' invalid skinned position');
      }
      disposeCreature(root);
    }
  }
  console.log('PASS '+SPECIES.length*WEAR.length+' wearable combinations and distinct hat geometry');
}
