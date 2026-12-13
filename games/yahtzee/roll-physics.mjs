
/* Gameplay uses real rigid-body outcomes. All faces share the same box shape.
 * Starting orientations are independent uniform rotations, so arbitrary
 * orientation/edge preferences cannot prefer labels on otherwise identical faces. */
const dt=1/120, stride=3, maxSteps=640;
// Shared playable dimensions, in scene units. The renderer builds the same
// rim and uses this same die size, so no collision takes place in empty space.
export const trayDimensions=Object.freeze({widthScale:1.14,depthScale:1.55,dieEdge:.99,railHeight:.425});
const {widthScale:W,depthScale:D,dieEdge,railHeight}=trayDimensions;
const half=dieEdge/2, rx=5.37*W, rz=2.145*D, corner=.78;
export const holdZ=2.56;
const normals=[null,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];
export const stations=[-3.92,-1.96,0,1.96,3.92];
function orientation(random){
  const u=random(),a=random()*Math.PI*2,b=random()*Math.PI*2,c=Math.sqrt(1-u),d=Math.sqrt(u);
  return [c*Math.sin(a),c*Math.cos(a),d*Math.sin(b),d*Math.cos(b)];
}
export function topFace(C,quat){
  const v=new C.Vec3(), q=new C.Vec3();
  let number=1,up=-Infinity;
  for(let n=1;n<=6;n++){
    v.set(...normals[n]);quat.vmult(v,q);
    if(q.y>up){up=q.y;number=n;}
  }
  return {number,up};
}
// A symmetrical chamfered hull retains all six flat resting faces, while
// allowing an edge to round over on the felt rather than snag as a sharp box.
let hull, hullEngine;
function dieHull(C){
  if(hullEngine===C)return hull;
  const a=half,b=half-.075, pts=[];
  for(let outer=0;outer<3;outer++)for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    pts.push([x,y,z].map((sign,k)=>sign*(k===outer?a:b)));
  }
  const vertices=pts.map(point=>new C.Vec3(...point)), polygons=[];
  for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1]){
    if(!(x||y||z))continue;
    const n=new C.Vec3(x,y,z), extent=Math.max(...vertices.map(p=>p.dot(n)));
    const indices=vertices.flatMap((p,i)=>Math.abs(p.dot(n)-extent)<1e-7?[i]:[]);
    const center=new C.Vec3();
    for(const i of indices)center.vadd(vertices[i],center);
    center.scale(1/indices.length,center);
    const u=vertices[indices[0]].vsub(center),v=n.cross(u);
    u.normalize();v.normalize();
    const angle=i=>{const p=vertices[i].vsub(center);return Math.atan2(p.dot(v),p.dot(u));};
    polygons.push(indices.sort((i,j)=>angle(i)-angle(j)));
  }
  hull=new C.ConvexPolyhedron(vertices,polygons);hullEngine=C;
  return hull;
}
export function simulateRoll(C,held,previous,random=Math.random,reserve=false){
  if(!C||!Array.isArray(held)||held.length!==5||held.every(Boolean))throw Error('No dice available to roll.');
  const world=new C.World();
  world.gravity.set(0,-21,0);world.allowSleep=true;world.solver.iterations=14;
  world.defaultContactMaterial.friction=.43;
  world.defaultContactMaterial.restitution=.21;
  world.defaultContactMaterial.contactEquationStiffness=7e6;
  world.defaultContactMaterial.frictionEquationStiffness=7e6;
  const diceMaterial=new C.Material('resin'),feltMaterial=new C.Material('felt'),rimMaterial=new C.Material('wood'),catchMaterial=new C.Material('catch');
  function contact(surface,friction,restitution){
    world.addContactMaterial(new C.ContactMaterial(diceMaterial,surface,{friction,restitution,contactEquationStiffness:7e6,frictionEquationStiffness:7e6}));
  }
  contact(feltMaterial,.25,.29);
  contact(rimMaterial,.13,.69);
  contact(diceMaterial,.24,.38);
  contact(catchMaterial,.30,.12);
  const V=(x,y,z)=>new C.Vec3(x,y,z), rims=new Map();
  function wall(x,y,z,w,h,d,material,yaw=0){
    const b=new C.Body({mass:0,position:V(x,y,z),material});
    b.addShape(new C.Box(V(w,h,d)));
    if(yaw)b.quaternion.setFromAxisAngle(V(0,1,0),yaw);
    world.addBody(b);
    return b;
  }
  const felt=wall(0,-.28,0,5.61*W,.27,2.62*D,feltMaterial);
  // Match the visible interior of the wooden tray, including its rounded
  // corners. Keep the taller emergency boundaries out of the rail material.
  function rim(x1,z1,x2,z2){
    const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),x=(x1+x2)/2,z=(z1+z2)/2;
    let nx=-dz/len,nz=dx/len;
    if(nx*x+nz*z<0){nx=-nx;nz=-nz;}
    const w=.19;
    const collider=wall(x+nx*w,railHeight-.185,z+nz*w,len/2+.016,.185,w,rimMaterial,-Math.atan2(dz,dx));
    rims.set(collider,[nx,nz]);
  }
  const cx=corner*W,cz=corner*D;
  for(const sign of [-1,1]){
    rim(-rx+cx,sign*rz,rx-cx,sign*rz);
    rim(sign*rx,-rz+cz,sign*rx,rz-cz);
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
    // Three chords along the same quadratic used for the mesh hole.
    let x=rx-cx,z=rz;
    for(let j=1;j<=3;j++){
      const t=j/3,u=1-t;
      const tx=u*u*(rx-cx)+2*u*t*(rx-cx*.25)+t*t*rx;
      const tz=u*u*rz+2*u*t*rz+t*t*(rz-cz);
      rim(sx*x,sz*z,sx*tx,sz*tz);x=tx;z=tz;
    }
  }
  for(const side of [-1,1])wall(side*5.82*W,1.05,0,.07,1.2,3*D,catchMaterial);
  for(const side of [-1,1])wall(0,1.05,side*2.81*D,6*W,1.2,.07,catchMaterial);
  const body=[],impacts=[],railRebounds=[],mark=new Map(),feltAt=Array(5).fill(null);
  const values=[...previous], live=[];
  let now=0;
  const side=random()<.5?-1:1;
  for(let i=0;i<5;i++){
    if(held[i])continue;
    const lane=i-2;
    // Start above the back corner, in offset lanes so the five dice do not
    // read as a synchronized row. Give the back dice room to catch up.
    const across=side*lane;
    const b=new C.Body({mass:1,material:diceMaterial,position:V(lane*1.62-side*1.60+(random()-.5)*.27,1.57+random()*.47,-2.61+(i%2===0?-.18:.18)+(random()-.5)*.31)});
    b.addShape(dieHull(C));
    b.quaternion.set(...orientation(random));
    // One real forward/upward impulse. The ballistic entrance, impacts,
    // rebounds, and resting face are all from the same simulation.
    b.velocity.set(side*((reserve?6.2:7.25)-across*.67+(random()-.5)*1.6),4.75+random()*1.5,(reserve?4.2:5.0)+random()*1.45);
    // Forward spin converts more of the landing into corner-over-corner
    // rotation rather than braking a cube that's spinning against its throw.
    b.angularVelocity.set(b.velocity.z*1.8+(random()-.5)*14,(random()-.5)*17,-b.velocity.x*1.8+(random()-.5)*14);
    b.linearDamping=.13;b.angularDamping=.25;
    b.sleepSpeedLimit=.19;b.sleepTimeLimit=.26;
    b.addEventListener('collide',e=>{
      if(e.body===felt&&feltAt[i]===null)feltAt[i]=now;
      const speed=Math.abs(e.contact.getImpactVelocityAlongNormal());
      if(speed>1.3&&now-(mark.get(i)??-.2)>.09){
        // Cannon reports a die-to-die contact to both bodies.
        const dice=e.body.material===diceMaterial;
        if(dice&&b.id>e.body.id)return;
        mark.set(i,now);
        const kind=dice?"dice":e.body===felt?"felt":"wood";
        impacts.push([now,Math.min(1,speed/10),kind,b.position.x/6]);
      }
    });
    world.addBody(b);body[i]=b;live.push(b);
  }
  const data=[],approach=new Float64Array(10),dieIndex=new Map(live.map((b,i)=>[b,i]));
  let quiet=0;
  const perched=new Uint16Array(live.length);
  function snapshot(){
    for(let i=0;i<5;i++){
      const d=body[i];
      if(d){const {x,y,z}=d.position,{x:a,y:b,z:c,w}=d.quaternion;data.push(x,y,z,a,b,c,w);}
      else data.push(stations[i],half,holdZ,0,0,0,1);
    }
  }
  snapshot();
  let stopped=false;
  const flat=b=>topFace(C,b.quaternion).up>.9993&&Math.abs(b.position.y-(half-.01))<.037&&Math.abs(b.position.x)<rx&&Math.abs(b.position.z)<rz;
  const calm=b=>b.velocity.lengthSquared()<.07**2&&b.angularVelocity.lengthSquared()<.11**2;
  for(let step=1;step<=maxSteps;step++){
    now=step*dt;
    for(let i=0;i<live.length;i++){approach[i*2]=live[i].velocity.x;approach[i*2+1]=live[i].velocity.z;}
    world.step(dt);
    let seen=0;
    for(const c of world.contacts){
      const [rail,die]=rims.has(c.bi)?[c.bi,c.bj]:[c.bj,c.bi];
      const normal=rims.get(rail),index=dieIndex.get(die);
      if(!normal||index===undefined||(seen&(1<<index)))continue;
      const [nx,nz]=normal,inward=-(die.velocity.x*nx+die.velocity.z*nz);
      const outward=approach[index*2]*nx+approach[index*2+1]*nz;
      if(outward>1.1&&inward>.45){
        seen|=1<<index;
        railRebounds.push([now,body.indexOf(die),outward,inward]);
      }
    }
    if(step%stride===0)snapshot();
    // Require a continuous quiet contact window. A hung die rejects this
    // unshown attempt; never inject a late impulse into a visible roll.
    quiet=step>100&&live.every(b=>flat(b)&&calm(b))?quiet+1:0;
    if(quiet>=14){
      if(step%stride!==0)snapshot();
      stopped=true;break;
    }
    // Gentle damping near the floor suppresses chattering on nearly flat contact.
    // Leave genuinely tipping or airborne dice under the original solver.
    for(const b of live){
      if(b.position.y<half+.085&&b.position.y>half-.085&&b.velocity.lengthSquared()<.35**2&&b.angularVelocity.lengthSquared()<.75**2){
        b.velocity.scale(.88,b.velocity);b.angularVelocity.scale(.86,b.angularVelocity);
      }
    }
    // A stationary die perched on a rail is a rejected unseen solve. Give it
    // time to be knocked loose by the other dice before retrying the throw.
    for(let i=0;i<live.length;i++){
      const b=live[i],outside=Math.abs(b.position.x)>rx||Math.abs(b.position.z)>rz;
      perched[i]=step>150&&calm(b)&&(outside||b.position.y>half+.18)?perched[i]+1:0;
    }
    if(perched.some(n=>n>68)||step>190&&live.every(b=>b.sleepState===C.Body.SLEEPING)&&!live.every(flat))break;
  }
  if(!stopped)return null;
  for(let i=0;i<5;i++)if(body[i])values[i]=topFace(C,body[i].quaternion).number;
  if(values.some(x=>x<1||x>6))return null;
  return {poses:new Float32Array(data),values,impactTimes:impacts,railRebounds,feltAt,frameSeconds:dt*stride,duration:(data.length/35-1)*dt*stride};
}
export function rollWithRetries(C,held,previous,random=Math.random){
  // Try energetic launches first. If many arrive cocked, aim the next
  // unseen attempts farther in from the front rail; keep the same apex and
  // bouncy wooden rim. No corrections are applied to a visible throw.
  for(let run=0;run<42;run++){
    const result=simulateRoll(C,held,previous,random,run>=14);
    if(result)return result;
  }
  throw Error('The dice did not settle in the tray. Please roll again.');
}
