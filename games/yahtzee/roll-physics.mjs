
/* Gameplay uses real rigid-body outcomes. All faces share the same box shape.
 * Starting orientations are independent uniform rotations, so arbitrary
 * orientation/edge preferences cannot prefer labels on otherwise identical faces. */
const dt=1/120, stride=3, maxSteps=590;
const half=.575;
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
export function simulateRoll(C,held,previous,random=Math.random,reserve=false){
  if(!C||!Array.isArray(held)||held.length!==5||held.every(Boolean))throw Error('No dice available to roll.');
  const world=new C.World();
  world.gravity.set(0,-23,0);world.allowSleep=true;world.solver.iterations=14;
  world.defaultContactMaterial.friction=.43;
  world.defaultContactMaterial.restitution=.21;
  world.defaultContactMaterial.contactEquationStiffness=7e6;
  world.defaultContactMaterial.frictionEquationStiffness=7e6;
  const diceMaterial=new C.Material('resin'),feltMaterial=new C.Material('felt'),rimMaterial=new C.Material('wood'),catchMaterial=new C.Material('catch');
  function contact(surface,friction,restitution){
    world.addContactMaterial(new C.ContactMaterial(diceMaterial,surface,{friction,restitution,contactEquationStiffness:7e6,frictionEquationStiffness:7e6}));
  }
  contact(feltMaterial,reserve?.39:.34,reserve?.29:.37);
  contact(rimMaterial,.10,.74);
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
  wall(0,-.28,0,5.61,.27,2.62,feltMaterial);
  // Match the visible interior of the wooden tray, including its rounded
  // corners. Keep the taller emergency boundaries out of the rail material.
  function rim(x1,z1,x2,z2){
    const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),x=(x1+x2)/2,z=(z1+z2)/2;
    let nx=-dz/len,nz=dx/len;
    if(nx*x+nz*z<0){nx=-nx;nz=-nz;}
    const w=.19;
    const collider=wall(x+nx*w,.16,z+nz*w,len/2+.016,.185,w,rimMaterial,-Math.atan2(dz,dx));
    rims.set(collider,[nx,nz]);
  }
  const rx=5.37,rz=2.145,r=.78;
  for(const sign of [-1,1]){
    rim(-rx+r,sign*rz,rx-r,sign*rz);
    rim(sign*rx,-rz+r,sign*rx,rz-r);
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
    // Three chords along the same quadratic used for the mesh hole.
    let x=rx-r,z=rz;
    for(let j=1;j<=3;j++){
      const t=j/3,u=1-t;
      const tx=u*u*(rx-r)+2*u*t*(rx-r*.25)+t*t*rx;
      const tz=u*u*rz+2*u*t*rz+t*t*(rz-r);
      rim(sx*x,sz*z,sx*tx,sz*tz);x=tx;z=tz;
    }
  }
  wall(-5.82,1.05,0,.07,1.2,3,catchMaterial);wall(5.82,1.05,0,.07,1.2,3,catchMaterial);
  wall(0,1.05,-2.81,6,1.2,.07,catchMaterial);wall(0,1.05,2.81,6,1.2,.07,catchMaterial);
  const body=[],impacts=[],railRebounds=[],mark=new Map();
  const values=[...previous], live=[];
  let now=0;
  const side=random()<.5?-1:1;
  for(let i=0;i<5;i++){
    if(held[i])continue;
    const lane=i-2;
    // Start above the back corner, in offset lanes so the five dice do not
    // read as a synchronized row. Give the back dice room to catch up.
    const across=side*lane;
    const b=new C.Body({mass:1,material:diceMaterial,position:V(lane*1.68-side*1.30+(random()-.5)*.17,1.50+random()*.42,-1.54+(i%2===0?-.18:.18)+(random()-.5)*.26)});
    b.addShape(new C.Box(V(half,half,half)));
    b.quaternion.set(...orientation(random));
    // One real forward/upward impulse. The ballistic entrance, impacts,
    // rebounds, and resting face are all from the same simulation.
    b.velocity.set(side*(5.3-across*.6+(random()-.5)*1.18),5.5+random()*1.65,(reserve?2.36:3.50)+random()*(reserve?1.07:1.36));
    b.angularVelocity.set((random()-.5)*25,(random()-.5)*23,(random()-.5)*27);
    b.linearDamping=.24;b.angularDamping=.34;
    b.sleepSpeedLimit=.19;b.sleepTimeLimit=.26;
    b.addEventListener('collide',e=>{
      const speed=Math.abs(e.contact.getImpactVelocityAlongNormal());
      if(speed>1.3&&now-(mark.get(i)??-.2)>.09){
        mark.set(i,now);impacts.push([now,Math.min(1,speed/10)]);
      }
    });
    world.addBody(b);body[i]=b;live.push(b);
  }
  const data=[],approach=new Float64Array(10),dieIndex=new Map(live.map((b,i)=>[b,i]));
  let quiet=0;
  function snapshot(){
    for(let i=0;i<5;i++){
      const d=body[i];
      if(d){const {x,y,z}=d.position,{x:a,y:b,z:c,w}=d.quaternion;data.push(x,y,z,a,b,c,w);}
      else data.push(stations[i],half,1.7,0,0,0,1);
    }
  }
  snapshot();
  let stopped=false;
  const flat=b=>topFace(C,b.quaternion).up>.9993&&Math.abs(b.position.y-(half-.01))<.037&&Math.abs(b.position.x)<5.45&&Math.abs(b.position.z)<2.39;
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
      if(b.position.y<.66&&b.position.y>.49&&b.velocity.lengthSquared()<.35**2&&b.angularVelocity.lengthSquared()<.75**2){
        b.velocity.scale(.88,b.velocity);b.angularVelocity.scale(.86,b.angularVelocity);
      }
    }
    if(step>190&&live.every(b=>b.sleepState===C.Body.SLEEPING)&&!live.every(flat))break;
  }
  if(!stopped)return null;
  for(let i=0;i<5;i++)if(body[i])values[i]=topFace(C,body[i].quaternion).number;
  if(values.some(x=>x<1||x>6))return null;
  return {poses:new Float32Array(data),values,impactTimes:impacts,railRebounds,frameSeconds:dt*stride,duration:(data.length/35-1)*dt*stride};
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
