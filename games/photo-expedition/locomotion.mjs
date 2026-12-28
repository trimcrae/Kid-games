// Distance-driven gait and three-segment inverse kinematics. The elbow
// and carpus break in opposite directions to the stifle and rear hock.
export function createWalkRig(THREE, legs) {
  const rig = { legs, phase:0, previous:null, inverse:new THREE.Matrix4(),
    down:new THREE.Vector3(0,-1,0), direction:new THREE.Vector3(),
    bend:new THREE.Vector3(), joint:new THREE.Vector3(), target:new THREE.Vector3(),
    wrist:new THREE.Vector3(), yaw:new THREE.Quaternion(), undo:new THREE.Quaternion() };
  for (const leg of legs) {
    // Group.clone() shares the source skeleton. Bind the copy to its own
    // five bones, retaining the shared geometry and material across a herd.
    const limb=leg.upper.parent;
    const anchor=limb.getObjectByName('root');
    leg.shank=limb.getObjectByName('shank');
    leg.contact=new THREE.Quaternion();
    leg.startRotation=new THREE.Quaternion();
    leg.endRotation=new THREE.Quaternion();
    poseLeg(rig,leg,rig.target.set(0,-leg.length,0),0);
    limb.bind(new THREE.Skeleton([anchor,leg.upper,leg.shank,leg.lower,leg.foot]));
  }
  return rig;
}

// In the bind pose and during motion each bone spans its anatomical
// landmarks. Local (0,-1,0) on the last bone always lands at the foot.
function poseLeg(rig,leg,end,swing) {
  const {direction,bend,joint,wrist,down}=rig;
  const length=Math.max(.0001,end.length());
  direction.copy(end).divideScalar(length);
  bend.set(0,0,1).addScaledVector(direction,-direction.z).normalize();
  // On the way off the ground a front wrist folds forward and the rear
  // hock trails back. The foot catches up just before the next strike.
  const flex=leg.heel+(leg.front?1:-1)*leg.flex*leg.length*swing;
  const offset=Math.max(-leg.lowerLength*.74,Math.min(leg.lowerLength*.74,flex));
  wrist.copy(end).addScaledVector(direction,-Math.sqrt(leg.lowerLength**2-offset**2));
  wrist.addScaledVector(bend,offset);

  const distance=Math.max(.0001,wrist.length());
  direction.copy(wrist).divideScalar(distance);
  bend.set(0,0,1).addScaledVector(direction,-direction.z).normalize();
  // Ease into extension rather than snapping the elbow straight on a turn.
  const maxReach=leg.upperLength+leg.middleLength;
  const delta=distance/maxReach-1;
  const extension=1+(delta+Math.hypot(delta,.011))*.5;
  const a=leg.upperLength*extension, b=leg.middleLength*extension;
  const along=(a*a-b*b+distance*distance)/(2*distance);
  const rise=Math.sqrt(Math.max(0,a*a-along*along));
  joint.copy(direction).multiplyScalar(along).addScaledVector(bend,leg.front?-rise:rise);
  leg.upper.scale.y=a;
  leg.upper.quaternion.setFromUnitVectors(down,direction.copy(joint).normalize());
  leg.shank.position.copy(joint);
  leg.shank.scale.y=b;
  leg.shank.quaternion.setFromUnitVectors(down,direction.copy(wrist).sub(joint).normalize());
  leg.lower.position.copy(wrist);
  leg.lower.scale.y=leg.lowerLength;
  leg.lower.quaternion.setFromUnitVectors(down,direction.copy(end).sub(wrist).normalize());
  leg.foot.position.copy(end);
  leg.foot.quaternion.copy(rig.undo).multiply(leg.contact);
  if(swing) {
    // Lift the heel first, then roll the toe up before touchdown.
    const pitch=leg.grazer?.47-.76*leg.progress:(1-leg.progress)*.74;
    leg.foot.rotateX(swing*pitch);
  }
}

// Read the terrain beneath the sole only when placing a foot. The planted
// angle stays fixed in world space until the foot lifts, even in a turn.
function placeFoot(T,rig,at,r,heightAt,rotation) {
  const {x,z}=at;
  const normal=rig.direction.set(heightAt(x-r,z)-heightAt(x+r,z),2*r,heightAt(x,z-r)-heightAt(x,z+r)).normalize();
  rotation.setFromUnitVectors(T.Object3D.DEFAULT_UP,normal).multiply(rig.yaw);
}

const WALK = [0,.5,.75,.25], TROT = [0,.5,.5,0], PACE = [0,.5,.03,.53];

// The hind hoof leaves just before the fore on the same side. A giraffe
// walks in close lateral pairs, a zebra in four distinct beats.
const GIRAFFE_WALK=[0,.5,.069,.569], ZEBRA_WALK=[0,.5,.25,.75];

export function updateWalk(THREE, cr, dt, heightAt) {
  const rig = cr.parts.walk;
  if (!rig) return;
  const scale = cr.scale || 1, S = cr.spec;
  const travelled = rig.previous ? rig.previous.distanceTo(cr.pos) : 0;
  const teleported = travelled > Math.max(3, S.len * 2);
  if (!rig.previous) rig.previous = cr.pos.clone();
  rig.previous.copy(cr.pos);
  const stride = Math.max(.12, S.sh * (S.trunk ? .55 : cr.fleeing ? .95 : .65)) * scale;
  const advance = teleported ? 0 : travelled / stride;
  rig.phase += advance;
  // Camels pace in lateral pairs. Elephants keep a four-beat gait,
  // while cats and most ungulates can break into a diagonal trot.
  const trot = cr.fleeing && !S.trunk;
  const {grazer,long,pace}=rig.legs[0];
  const duty = trot ? .55 : grazer ? .66 : .7;
  const offsets = pace ? PACE : trot ? TROT : long ? GIRAFFE_WALK : grazer ? ZEBRA_WALK : WALK;
  cr.group.updateMatrixWorld(true);
  rig.inverse.copy(cr.group.matrixWorld).invert();
  rig.yaw.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, cr.heading || 0);
  rig.undo.copy(cr.group.quaternion).invert();
  const moving = advance > .00001;
  // Once a grazer stops, bring an outstretched leg under its weight,
  // one at a time. Leave the other feet exactly where they landed.
  let settling=grazer && !moving && !rig.legs.some(leg=>leg.swing);
  for (let i = 0; i < rig.legs.length; i++) {
    const leg = rig.legs[i];
    const phase = (rig.phase + offsets[i]) % 1;
    const wantsSwing = moving && phase >= duty;
    const neutral = rig.target.copy(leg.hip).applyMatrix4(cr.group.matrixWorld);
    if (!leg.planted || teleported) {
      if(grazer){
        const stagger=(i%2 ? -1 : 1)*leg.length*scale*(leg.front?.052:.039);
        neutral.x+=Math.sin(cr.heading||0)*stagger;
        neutral.z+=Math.cos(cr.heading||0)*stagger;
      }
      neutral.y = heightAt(neutral.x,neutral.z)+leg.footH * scale;
      placeFoot(THREE,rig,neutral,leg.footH*scale,heightAt,leg.contact);
      leg.planted = neutral.clone(); leg.from = neutral.clone(); leg.to = neutral.clone();
      leg.swing = false; leg.wasSwing = false; leg.progress = 0;
    }
    const gap=Math.hypot(neutral.x-leg.planted.x,neutral.z-leg.planted.z);
    const needsStep=moving && gap > stride*duty*.6;
    const recover=settling && gap>leg.length*scale*.144;
    if (((wantsSwing && !leg.wasSwing) || needsStep || recover) && !leg.swing) {
      settling=false;
      leg.swing = true; leg.progress = 0; leg.from.copy(leg.planted);
      leg.startRotation.copy(leg.contact);
    }
    leg.wasSwing = wantsSwing;
    if (leg.swing) {
      // Finish a step gently if the animal stops halfway through it.
      const u = Math.min(1, leg.progress + (moving ? advance / (1-duty) : dt * 4));
      // While the hoof is off the ground, let a turning animal aim for
      // the new heading. Lock the target before the hoof comes down.
      if(!leg.progress || grazer && u<.8){
        const lead=grazer?(moving ? (1-u)*(1-duty)+duty*.5 : .04):1-duty*.5;
        leg.to.copy(neutral);
        leg.to.x += Math.sin(cr.heading||0) * stride * lead;
        leg.to.z += Math.cos(cr.heading||0) * stride * lead;
        leg.to.y = heightAt(leg.to.x, leg.to.z) + leg.footH * scale;
        placeFoot(THREE,rig,leg.to,leg.footH*scale,heightAt,leg.endRotation);
      }
      leg.progress = u;
      const smooth = u*u*(3-2*u);
      leg.planted.lerpVectors(leg.from, leg.to, smooth);
      leg.contact.slerpQuaternions(leg.startRotation,leg.endRotation,smooth);
      const clearance=grazer?(moving ? trot ? .085 : long ? .041 : .05 : .028):S.trunk ? .062 : .127;
      leg.planted.y += Math.sin(Math.PI*u) ** 2 * S.sh * clearance * scale;
      if (u >= 1) leg.swing = false;
    }
    // Feet stay fixed during stance, including when the body turns.
    const end = rig.target.copy(leg.planted).applyMatrix4(rig.inverse).sub(leg.hip);
    const lift=leg.swing ? Math.sin(leg.progress*Math.PI)**2 : 0;
    poseLeg(rig,leg,end,lift);
  }
}
