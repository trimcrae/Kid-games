
/* Gameplay uses real rigid-body outcomes. All faces share the same box shape.
 * Starting orientations are independent uniform rotations, so arbitrary
 * orientation/edge preferences cannot prefer labels on otherwise identical faces. */
const dt=1/120, stride=4, maxSteps=840;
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
export function simulateRoll(C,held,previous,random=Math.random){
  if(!C||!Array.isArray(held)||held.length!==5||held.every(Boolean))throw Error('No dice available to roll.');
  const world=new C.World();
  world.gravity.set(0,-23,0);world.allowSleep=true;world.solver.iterations=14;
  world.defaultContactMaterial.friction=.43;
  world.defaultContactMaterial.restitution=.34;
  world.defaultContactMaterial.contactEquationStiffness=7e6;
  world.defaultContactMaterial.frictionEquationStiffness=7e6;
  const V=(x,y,z)=>new C.Vec3(x,y,z);
  function wall(x,y,z,w,h,d,yaw=0){
    const b=new C.Body({mass:0,position:V(x,y,z)});
    b.addShape(new C.Box(V(w,h,d)));
    if(yaw)b.quaternion.setFromAxisAngle(V(0,1,0),yaw);
    world.addBody(b);
  }
  wall(0,-.28,0,5.61,.27,2.62);
  wall(0,.22,-2.44,5.15,.24,.21);
  wall(0,.22,2.44,5.15,.24,.21);
  wall(-5.55,.22,0,.18,.24,2.0);
  wall(5.55,.22,0,.18,.24,2.0);
  for(const x of [-1,1])for(const z of [-1,1])wall(x*5.25,.22,z*2.16,.53,.24,.15,x*z*Math.PI/4);
  // Invisible catch walls only catch occasional dice that clear the wood.
  wall(-5.82,1.05,0,.07,1.2,3);wall(5.82,1.05,0,.07,1.2,3);
  wall(0,1.05,-2.81,6,1.2,.07);wall(0,1.05,2.81,6,1.2,.07);
  const body=[], impacts=[], mark=new Map();
  const values=[...previous], live=[];
  let now=0;
  const side=random()<.5?-1:1;
  for(let i=0;i<5;i++){
    if(held[i])continue;
    const lane=i-2;
    const b=new C.Body({mass:1,position:V(lane*1.70-side*.9+(random()-.5)*.35,1.0+random()*.45,-1.24+(random()-.5)*.9)});
    b.addShape(new C.Box(V(half,half,half)));
    b.quaternion.set(...orientation(random));
    b.velocity.set(side*(2.1+random()*2.7)+(random()-.5)*1.9,2.4+random()*2.5,2.55+random()*2.4);
    b.angularVelocity.set((random()-.5)*20,(random()-.5)*19,(random()-.5)*22);
    b.linearDamping=.29;b.angularDamping=.34;
    b.sleepSpeedLimit=.19;b.sleepTimeLimit=.26;
    b.addEventListener('collide',e=>{
      const speed=Math.abs(e.contact.getImpactVelocityAlongNormal());
      if(speed>1.3&&now-(mark.get(i)??-.2)>.09){
        mark.set(i,now);impacts.push([now,Math.min(1,speed/10)]);
      }
    });
    world.addBody(b);body[i]=b;live.push(b);
  }
  const data=[];
  function snapshot(){
    for(let i=0;i<5;i++){
      const d=body[i];
      if(d){const {x,y,z}=d.position,{x:a,y:b,z:c,w}=d.quaternion;data.push(x,y,z,a,b,c,w);}
      else data.push(stations[i],half,1.7,0,0,0,1);
    }
  }
  snapshot();
  let stopped=false;
  const flat=b=>topFace(C,b.quaternion).up>.972&&b.position.y>.47&&b.position.y<.90&&Math.abs(b.position.x)<5.45&&Math.abs(b.position.z)<2.39;
  for(let step=1;step<=maxSteps;step++){
    now=step*dt;world.step(dt);
    if(step%stride===0)snapshot();
    if(step>138&&live.every(b=>b.sleepState===C.Body.SLEEPING&&flat(b))){
      if(step%stride!==0)snapshot();
      stopped=true;break;
    }
    // A very rare wedged die should be nudged and finish physically rather than
    // changing which face won after the simulator. The tiny tap has no label input.
    if(step%72===0&&step>=288){
      for(const b of live)if(b.sleepState!==C.Body.AWAKE&&topFace(C,b.quaternion).up<=.972){
        b.wakeUp();b.applyImpulse(V((random()-.5)*1.55,1.2,(random()-.5)*1.55),b.position.vadd(V(.34,0,.31)));
      }
    }
  }
  if(!stopped)return null;
  for(let i=0;i<5;i++)if(body[i])values[i]=topFace(C,body[i].quaternion).number;
  if(values.some(x=>x<1||x>6))return null;
  return {poses:new Float32Array(data),values,impactTimes:impacts,frameSeconds:dt*stride,duration:(data.length/35-1)*dt*stride};
}
export function rollWithRetries(C,held,previous,random=Math.random){
  for(let run=0;run<12;run++){
    const result=simulateRoll(C,held,previous,random);
    if(result)return result;
  }
  throw Error('The dice did not settle in the tray. Please roll again.');
}
