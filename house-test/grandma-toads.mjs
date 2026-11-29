import * as THREE from './vendor/three.module.min.js';
import {GRANDMA, grandmaPoint} from './grandma-layout.mjs?v=20261129-grandma-detail';

// A few garden toads, not wandering pets: no AI paths, physics obstacles,
// animation timers or save data. These bounded circuits sit entirely on the
// narrow lawn between the sidewalk and Grandma's facade, clear of her steps.
// Store knots in the house artist's original coordinate system, like its mesh.
const GROUND=GRANDMA.floor,TAU=Math.PI*2;
const garden=(points)=>points.map(([x,z])=>grandmaPoint(x,z));
const data=[
  {color:0xf2ecbf,size:1.02,offset:.70,points:[[10.48,32.75],[10.95,32.68],[11.37,32.78],[11.61,32.58],[11.07,32.52],[10.63,32.58]],wait:[1.9,.62,3.15,1.4,2.65,.83]},
  {color:0xd8e7b6,size:.91,offset:3.17,points:[[14.14,33.28],[14.62,33.40],[15.12,33.29],[15.38,33.68],[14.94,33.78],[14.48,33.69]],wait:[2.34,.9,2.72,.69,2.02,1.08]},
  {color:0xf9cca6,size:1.10,offset:6.42,points:[[6.7,33.37],[7.25,33.60],[7.78,33.50],[7.99,33.13],[7.44,32.99],[7.03,33.09]],wait:[1.33,2.40,.74,3.32,1.69,.92]},
  {color:0xe4d598,size:.81,offset:5.01,points:[[17.31,33.59],[17.61,33.30],[18.08,33.41],[18.40,33.64],[18.09,33.82],[17.64,33.76]],wait:[2.68,.61,1.56,2.04,.92,2.77]},
];
const clamp01=t=>Math.min(1,Math.max(0,t)),smooth=t=>(t=clamp01(t))*t*(3-2*t);
const wrappedAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const tracks=data.map((v,index)=>{
  const points=garden(v.points);
  const legs=points.map(([x,z],i)=>{
    const [x1,z1]=points[(i+1)%points.length],dx=x1-x,dz=z1-z,len=Math.hypot(dx,dz);
    return {x,z,dx,dz,dir:Math.atan2(dx,dz),wait:v.wait[i],flight:.28+len*.40+(index%2)*.025,peak:.075+len*.20};
  });
  return {...v,legs,total:legs.reduce((s,l)=>s+l.wait+l.flight,0)};
});
export const grandmaToadCount=tracks.length;

// A deterministic independent cycle per animal: a quiet survey of the yard,
// a small turn and crouch, a low arc, then weight settling onto the feet.
export function sampleGrandmaToad(index,elapsed,out={}){
  const t=tracks[index],n=t.legs.length;
  let left=((elapsed+t.offset)%t.total+t.total)%t.total,i=0;
  while(i<n-1&&left>=t.legs[i].wait+t.legs[i].flight){left-=t.legs[i].wait+t.legs[i].flight;i++;}
  const leg=t.legs[i],prev=t.legs[(i+n-1)%n];
  const p=clamp01((left-leg.wait)/leg.flight),arc=4*p*(1-p);
  const windup=left<leg.wait?smooth((left-leg.wait+.13)/.13):1-smooth(p/.22);
  const settle=left<.13?(1-smooth(left/.13))*.68:0;
  const lean=Math.sin(p*TAU)*.095;
  out.x=leg.x+leg.dx*p;out.z=leg.z+leg.dz*p;out.y=GROUND+leg.peak*arc;
  out.angle=left>=leg.wait?leg.dir:prev.dir+wrappedAngle(leg.dir-prev.dir)*smooth((left-leg.wait+.58)/.40);
  out.squash=windup+settle;out.arc=arc;out.kick=arc*(1-smooth((p-.60)/.4));
  out.lean=lean;out.breath=.010*Math.sin((elapsed+index*.91)*4.15)*(1-arc);out.size=t.size;
  return out;
}
function quietPose(i,out){const p=sampleGrandmaToad(i,0,out),l=tracks[i].legs[i%tracks[i].legs.length];return Object.assign(p,{x:l.x,z:l.z,y:GROUND,angle:l.dir,squash:0,arc:0,kick:0,lean:0,breath:0});}
function visibleFrom(p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||p.y<GROUND-.35)return false;
  const dx=Math.max(GRANDMA.x-p.x,0,p.x-(GRANDMA.x+GRANDMA.w)),dz=Math.abs(p.z-(GRANDMA.z-1.2));
  return dz*dz+dx*dx<17*17&&!(p.x>GRANDMA.x&&p.x<GRANDMA.x+GRANDMA.w&&p.z>GRANDMA.z+.07&&p.z<GRANDMA.z+GRANDMA.d);
}

// Use three instanced draws for the entire colony: a single baked upper body
// (including its forefeet), one independently kicking hind-leg pair, and soft
// contact marks. No texture downloads, per-frame geometries or shadow passes.
function toadGeometry(hind=false){
  const pieces=[];
  function ell(color,x,y,z,rx,ry,rz,s=8,r=5,ax=0,ay=0,az=0){
    const geo=new THREE.SphereGeometry(1,s,r).toNonIndexed();
    geo.scale(rx,ry,rz);geo.rotateX(ax);geo.rotateY(ay);geo.rotateZ(az);geo.translate(x,y,z);
    pieces.push([geo,color]);
  }
  const skin=0x9d9865,belly=0xdfc891,lip=0x534b38,dark=0x695f43,edge=0xb7ab76;
  if(!hind){
    ell(skin,0,.064,-.010,.083,.057,.101,12,7);
    ell(belly,0,.039,.040,.069,.027,.072,10,5);
    ell(skin,0,.072,.064,.074,.045,.071,10,6);
    ell(lip,0,.065,.103,.061,.009,.027,10,4);
    ell(skin,0,.076,.101,.061,.019,.032,10,5);
    for(const side of [-1,1]){
      const e=(color,x,y,z,rx,ry,rz,s=8,r=5,ax=0,ay=0,az=0)=>ell(color,side*x,y,z,rx,ry,rz,s,r,ax,side*ay,side*az);
      // Wide, hooded eyes with horizontal pupils. A raised gland runs behind
      // each eye. Blunt snout, squat silhouette and bumps distinguish toads.
      e(skin,.045,.107,.073,.027,.029,.031);
      e(0xe7bf61,.047,.113,.093,.019,.017,.014,9,5);
      e(0x302e24,.047,.114,.105,.014,.0055,.005,8,4);
      e(0xffedb6,.042,.119,.107,.0038,.0038,.0032,5,3);
      e(edge,.055,.097,.025,.016,.011,.034,7,4,.1,-.22);
      e(0x5b543d,.034,.086,.126,.0048,.003,.003,5,3);
      // Forelegs fold out, then in toward the chest. Splayed tiny toes are
      // part of the same low-cost mesh, not separate moving objects.
      e(skin,.067,.045,.044,.014,.033,.018,7,4,0,0,.43);
      e(edge,.078,.024,.062,.012,.013,.033,7,4,.42,-.16);
      e(belly,.080,.012,.087,.015,.007,.021,7,4);
      for(let j=0;j<3;j++)e(edge,.069+j*.010,.009,.100,.004,.0038,.016,5,3,0,(j-1)*.23);
      // Slightly asymmetric mottling, rather than painting spots everywhere.
      for(const [x,y,z,rad] of [[.043,.103,-.040,.014],[.060,.091,-.060,.010],[.022,.115,-.017,.009],[.073,.074,-.026,.011],[.030,.097,-.077,.009]])
        e(dark,x,y+(side<0?.0015:0),z+(side>0?.004:0),rad,rad*.34,rad*1.12,6,4);
    }
  }else{
    for(const side of [-1,1]){
      const e=(color,x,y,z,rx,ry,rz,s=8,r=5,ax=0,ay=0,az=0)=>ell(color,side*x,y,z,rx,ry,rz,s,r,ax,side*ay,side*az);
      e(skin,.074,.049,-.045,.041,.036,.058,9,5,-.06,-.45);
      e(edge,.094,.027,-.069,.017,.014,.049,8,4,.09,.33);
      e(skin,.097,.013,-.099,.017,.008,.031,7,4,0,.23);
      e(dark,.085,.078,-.041,.012,.0039,.017,7,4,0,-.3);
      for(let j=0;j<3;j++)e(edge,.086+j*.01,.009,-.121,.0043,.0038,.020-j*.0017,5,3,0,(j-1)*.24);
    }
  }
  const length=pieces.reduce((s,[g])=>s+g.attributes.position.array.length,0),p=new Float32Array(length),n=new Float32Array(length),c=new Float32Array(length);
  let o=0;
  for(const [g,color] of pieces){
    const pos=g.attributes.position.array;p.set(pos,o);n.set(g.attributes.normal.array,o);
    const {r,b,g:green}=new THREE.Color(color);
    for(let i=0;i<pos.length;i+=3){c[o+i]=r;c[o+i+1]=green;c[o+i+2]=b;}
    o+=pos.length;g.dispose();
  }
  const result=new THREE.BufferGeometry();
  for(const [key,val] of [['position',p],['normal',n],['color',c]])result.setAttribute(key,new THREE.BufferAttribute(val,3));
  result.computeBoundingSphere();return result;
}
function shade(){
  const N=24,a=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const r=Math.hypot((x+.5)*2/N-1,(y+.5)*2/N-1),i=(y*N+x)*4;
    a.set([255,255,255,Math.round(255*(1-smooth(r)))],i);
  }
  const t=new THREE.DataTexture(a,N,N,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
export function createGrandmaToads(scene,{reducedMotion=false}={}){
  const group=new THREE.Group();group.name="Grandma's garden toads";group.visible=false;scene.add(group);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84});
  const shadeMap=shade(),shadeMat=new THREE.MeshBasicMaterial({map:shadeMap,color:0x382d22,transparent:true,opacity:.27,depthWrite:false});
  const n=tracks.length;
  const batch=(name,g,m)=>{
    const i=new THREE.InstancedMesh(g,m,n);i.name=name;i.frustumCulled=false;i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(i);return i;
  };
  const bodies=batch('Bumpy backs and bright eyes',toadGeometry(),mat);
  const legs=batch('Folded hopping legs',toadGeometry(true),mat);
  const shadows=batch('Toad contact shadows',new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),shadeMat);
  const tint=new THREE.Color();for(let i=0;i<n;i++){tint.set(tracks[i].color);bodies.setColorAt(i,tint);legs.setColorAt(i,tint);}
  bodies.instanceColor.needsUpdate=legs.instanceColor.needsUpdate=true;
  const frame=new THREE.Object3D(),part=new THREE.Object3D(),matrix=new THREE.Matrix4(),samples=tracks.map(()=>({}));
  let elapsed=0,disposed=false;
  function draw(){
    for(let i=0;i<n;i++){
      const s=reducedMotion?quietPose(i,samples[i]):sampleGrandmaToad(i,elapsed,samples[i]);
      const k=s.size;frame.position.set(s.x,s.y,s.z);frame.rotation.set(0,s.angle,0);frame.scale.setScalar(k);frame.updateMatrix();
      part.rotation.set(s.lean,0,0);part.position.set(0,0,0);part.scale.set(1+.042*s.squash,1-.19*s.squash+s.breath,1+.02*s.squash);part.updateMatrix();
      bodies.setMatrixAt(i,matrix.multiplyMatrices(frame.matrix,part.matrix));
      part.position.set(0,.025*s.kick,-.024*s.kick);part.rotation.set(-.38*s.kick,0,0);
      part.scale.set(1,1-.14*s.squash,1+.35*s.kick);part.updateMatrix();legs.setMatrixAt(i,matrix.multiplyMatrices(frame.matrix,part.matrix));
      frame.position.set(s.x,GROUND+.0045,s.z);frame.scale.set(k*(.255+.09*s.arc),1,k*(.30+.09*s.arc));frame.updateMatrix();
      shadows.setMatrixAt(i,frame.matrix);
    }
    bodies.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
  }
  draw();
  return {
    group,
    tick(dt,player,active=true){
      if(disposed)return;
      group.visible=visibleFrom(player);
      if(!group.visible||!active||reducedMotion||!Number.isFinite(dt)||dt<=0)return;
      elapsed+=Math.min(dt,.12);draw();
    },
    dispose(){
      if(disposed)return;disposed=true;scene.remove(group);
      for(const b of [bodies,legs,shadows]){b.geometry.dispose();b.dispose();}
      mat.dispose();shadeMat.dispose();shadeMap.dispose();
    }
  };
}
