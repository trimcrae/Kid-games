
import * as T from '../../house-test/vendor/three.module.min.js';
import {ivoryMesh} from './ivory-mesh.mjs?v=20261212-ivory1';

const positions=[-3.92,-1.96,0,1.96,3.92];
const faces=[null,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];
const up=new T.Vector3(0,1,0);
const size=1.15;
function rest(n,heading){
  const align=new T.Quaternion().setFromUnitVectors(new T.Vector3(...faces[n||1]),up);
  return new T.Quaternion().setFromAxisAngle(up,heading).multiply(align);
}
function unpack([v,i]){
  const bytes=Uint8Array.from(atob(v),c=>c.charCodeAt(0));
  const dv=new DataView(bytes.buffer),positions=[],normals=[];
  for(let offset=0;offset<bytes.length;offset+=9){
    for(let n=0;n<3;n++)positions.push(dv.getInt16(offset+n*2,true)/20000);
    const n=new T.Vector3(dv.getInt8(offset+6),dv.getInt8(offset+7),dv.getInt8(offset+8)).normalize();
    normals.push(n.x,n.y,n.z);
  }
  const ib=Uint8Array.from(atob(i),c=>c.charCodeAt(0));
  const ix=new DataView(ib.buffer),indices=new Uint16Array(ib.length/2);
  for(let k=0;k<indices.length;k++)indices[k]=ix.getUint16(k*2,true);
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(indices,1));
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.computeBoundingSphere();
  return g;
}
const [ivoryBody,pipWells]=ivoryMesh.map(unpack);
const porcelain=()=>new T.MeshPhysicalMaterial({color:0xf6dfb8,roughness:.24,ior:1.53,clearcoat:1,clearcoatRoughness:.15,envMapIntensity:1.6});
const enamel=new T.MeshPhysicalMaterial({color:0x181921,roughness:.27,clearcoat:.55,clearcoatRoughness:.19,envMapIntensity:.8});
function solidDice(){
  const group=new T.Group(),die=new T.Mesh(ivoryBody,porcelain());
  group.add(die,new T.Mesh(pipWells,enamel));
  return {group,die};
}
function roomReflections(renderer){
  const w=192,h=96,pixels=new Uint16Array(w*h*4),pack=T.DataUtils.toHalfFloat;
  const cards=[
    {heading:2.25,tilt:.56,wide:.33,tall:.20,color:[7.2,5.1,3.5]},
    {heading:-1.23,tilt:.79,wide:.47,tall:.26,color:[2.5,5.2,7.4]},
    {heading:.8,tilt:.05,wide:.24,tall:.46,color:[1.5,2.6,3.6]},
  ];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const az=(x+.5)/w*2*Math.PI-Math.PI,el=(y+.5)/h*Math.PI-Math.PI/2;
    const rgb=[.095+.22*Math.max(0,Math.sin(el)),.14+.21*Math.max(0,Math.sin(el)),.16+.23*Math.max(0,Math.sin(el))];
    for(const a of cards){
      const dx=Math.atan2(Math.sin(az-a.heading),Math.cos(az-a.heading))/a.wide;
      const dy=(el-a.tilt)/a.tall,mask=Math.exp(-1.5*(dx**4+dy**4));
      for(let c=0;c<3;c++)rgb[c]+=a.color[c]*mask;
    }
    pixels.set([...rgb.map(pack),pack(1)],(y*w+x)*4);
  }
  const map=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true;
  const convolution=new T.PMREMGenerator(renderer);
  try{return convolution.fromEquirectangular(map);}finally{map.dispose();convolution.dispose();}
}
function makeTexture(kind){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  if(!x)throw new Error('Canvas context missing');
  if(kind==='shadow'){
    const fade=x.createRadialGradient(128,128,20,128,128,120);
    fade.addColorStop(0,'#000000b5');fade.addColorStop(.48,'#0000006d');fade.addColorStop(1,'#00000000');
    x.fillStyle=fade;x.fillRect(0,0,256,256);
  }else{
    let s=793321;const rr=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
    x.fillStyle=kind==='wood'?'#a56450':'#317278';x.fillRect(0,0,256,256);
    for(let i=0;i<(kind==='wood'?460:8900);i++){
      const a=rr()*256,b=rr()*256,p=rr();
      x.fillStyle=p>.52?(kind==='wood'?'#f9b28537':'#e4fff222'):(kind==='wood'?'#49232c42':'#071f3265');
      x.fillRect(a,b,kind==='wood'?Math.floor(rr()*126+8):1+rr()*2,kind==='wood'?rr()*1.3:1);
    }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
export function makeTray({canvas,stage,onHold,onImpact,onFailure}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.33;
  const scene=new T.Scene();
  let reflections=null;
  try{reflections=roomReflections(renderer);scene.environment=reflections.texture;}catch{/* Direct lighting still works. */}
  const cam=new T.PerspectiveCamera(35,1,.1,90);
  cam.position.set(.53,10.6,8.9);cam.lookAt(0,.37,.05);
  const hemi=new T.HemisphereLight(0xffefdc,0x2c4862,1.20);scene.add(hemi);
  const lamp=new T.DirectionalLight(0xffdab1,2.10);lamp.position.set(-3,6,3);scene.add(lamp);
  const rim=new T.DirectionalLight(0xa8d5ff,1.6);rim.position.set(5,4,-4);scene.add(rim);
  const woodTex=makeTexture('wood'),feltTex=makeTexture('felt'),shadowTex=makeTexture('shadow');
  for(const [map,scale] of [[woodTex,.38],[feltTex,.68]]){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(scale,scale);}
  const wood=new T.MeshStandardMaterial({color:0x6b4b3d,map:woodTex,roughness:.46});
  const felt=new T.MeshStandardMaterial({color:0x5a9e95,map:feltTex,roughness:.97});
  const brass=new T.MeshStandardMaterial({color:0xe3b67a,metalness:.36,roughness:.36});
  const darkMetal=new T.MeshStandardMaterial({color:0x3a2e36,roughness:.62});
  function cut(width,depth,bevel,kind=T.Shape){
    const w=width/2,d=depth/2,c=bevel;
    const s=new kind();
    s.moveTo(-w+c,-d);s.lineTo(w-c,-d);s.quadraticCurveTo(w-c*.25,-d,w,-d+c);
    s.lineTo(w,d-c);s.quadraticCurveTo(w,d-c*.25,w-c,d);
    s.lineTo(-w+c,d);s.quadraticCurveTo(-w+c*.25,d,-w,d-c);
    s.lineTo(-w,-d+c);s.quadraticCurveTo(-w,-d+c*.25,-w+c,-d);
    s.closePath();return s;
  }
  function cast(out, holes, depth, z, mat, softness=.045){
    if(holes)out.holes.push(holes);
    const geo=new T.ExtrudeGeometry(out,{depth,bevelEnabled:true,bevelThickness:softness,bevelSize:softness,bevelSegments:3,curveSegments:10});
    geo.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geo,mat);mesh.position.y=z;scene.add(mesh);return mesh;
  }
  cast(cut(11.85,5.32,1.05),null,.24,-.49,darkMetal);
  cast(cut(11.64,5.12,1.05),null,.18,-.30,wood);
  cast(cut(10.93,4.42,.84),null,.065,-.108,felt,.025);
  cast(cut(11.65,5.13,1.05),cut(10.93,4.41,.82,T.Path),.36,-.103,wood);
  cast(cut(11.51,5.00,1.01),cut(11.34,4.83,.97,T.Path),.02,.294,brass,.011);
  cast(cut(10.97,4.46,.85),cut(10.88,4.37,.83,T.Path),.014,.005,brass,.009);
  for(const x of [-5.05,5.05])for(const z of [-2.20,2.20]){
    const pin=new T.Mesh(new T.CylinderGeometry(.058,.061,.022,14),brass);pin.position.set(x,.318,z);scene.add(pin);
  }
  // A stamped motif is drawn directly into the tray, not painted over the dice.
  const emblem=new T.Group();
  for(const r of [.62,.74]){
    const ring=new T.Mesh(new T.RingGeometry(r,r+.014,48),new T.MeshBasicMaterial({color:0xe0c598,transparent:true,opacity:.43,side:T.DoubleSide}));
    ring.rotation.x=-Math.PI/2;emblem.add(ring);
  }
  for(const [x,z,a] of [[0,0,0],[-.34,0,0],[.34,0,0]]){
    const leaf=new T.Mesh(new T.PlaneGeometry(x?.085:.18,x?.085:.18),new T.MeshBasicMaterial({color:0xe0c598,transparent:true,opacity:.55,side:T.DoubleSide}));
    leaf.rotation.x=-Math.PI/2;leaf.rotateZ(Math.PI/4+a);leaf.position.set(x,0,z);emblem.add(leaf);
  }
  emblem.position.set(0,.008,-1.42);scene.add(emblem);
  const cubes=positions.map((x,i)=>{
    const d=solidDice();d.group.userData.dieIndex=i;scene.add(d.group);
    const sm=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.75});
    const shadow=new T.Mesh(new T.PlaneGeometry(1.6,1.18),sm);
    shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.014,.2);scene.add(shadow);
    const marker=new T.Mesh(new T.RingGeometry(.59,.64,36),new T.MeshBasicMaterial({color:0xffd184,side:T.DoubleSide}));
    marker.rotation.x=-Math.PI/2;marker.position.set(x,.024,1.68);marker.visible=false;scene.add(marker);
    return {...d,shadow,marker};
  });
  let raf=0,dead=false, resolve=null,generation=0,cssW=0,cssH=0,dpr=0;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||dead)return;
    const ratio=w/h;const span=Math.max(6.55,3.58*ratio);
    cam.aspect=ratio;cam.fov=T.MathUtils.radToDeg(2*Math.atan((span/ratio)/cam.position.length()));
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const zoom=window.visualViewport?.scale||1;
    const nextDpr=Math.min(6,(window.devicePixelRatio||1)*Math.max(zoom,1),Math.sqrt(3000000/(w*h)));
    if(w!==cssW||h!==cssH||Math.abs(nextDpr-dpr)>.03){
      cssW=w;cssH=h;dpr=nextDpr;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
    }
    renderer.render(scene,cam);
  }
  function draw(){if(!dead)renderer.render(scene,cam);}
  const ro=new ResizeObserver(resize);ro.observe(stage);
  let resizeFrame=0;
  function queueResize(){
    if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;resize();});
  }
  window.visualViewport?.addEventListener("resize",queueResize);
  window.addEventListener("resize",queueResize);
  function locate(d,x,y,z){
    d.group.position.set(x,y,z);d.shadow.position.set(x+.1,.013,z+.10);
    const alpha=Math.max(.18,.78-(y-.48)*.48);
    d.shadow.material.opacity=alpha;d.shadow.scale.setScalar(Math.min(1.36,.91+(y-.48)*.27));
  }
  const landedZ=[-.15,.23,-.22,.33,-.08];
  const landedX=[-.08,.13,-.11,.08,-.10];
  function settle(values,held,final=null,hideDice=false){
    if(dead)return;
    for(let i=0;i<5;i++){
      const d=cubes[i], h=Boolean(held[i]), n=values[i];
      const p=final?.[i];
      if(p&&!h){d.group.quaternion.set(p[3],p[4],p[5],p[6]);locate(d,p[0],p[1],p[2]);}
      else{
        d.group.quaternion.copy(rest(n||[2,5,3,6,4][i],(i-2)*.083+(h?.13:0)));
        locate(d,positions[i]+(h?0:landedX[i]),size/2,h?1.68:landedZ[i]);
      }
      d.die.material.color.setHex(h?0xffca80:n?0xf3dfbd:0xdfcdb4);
      d.group.visible=d.shadow.visible=!hideDice;
      d.marker.visible=h&&!hideDice;
    }
    resize();draw();
  }
  function finish(){
    generation++;if(raf)cancelAnimationFrame(raf);raf=0;
    const wake=resolve;resolve=null;if(wake)wake();
  }
  function playPhysics(plan,held,duration){
    finish();
    if(dead)return Promise.resolve();
    const serial=generation,count=plan.poses.length/35;
    let last=null,clock=0,frames=0,impactIndex=0;
    stage.dataset.animationFrames="0";
    stage.dataset.presentation="webgl";
    return new Promise(done=>{
      resolve=done;
      const a=new T.Quaternion(), b=new T.Quaternion();
      const tick=stamp=>{
        if(serial!==generation||dead)return;
        if(last!==null)clock+=Math.min(65,Math.max(0,stamp-last));
        last=stamp;
        if(++frames<4)stage.dataset.animationFrames=String(frames);
        const fraction=Math.min(1,clock/duration), index=fraction*(count-1), lo=Math.floor(index),hi=Math.min(count-1,lo+1),t=index-lo;
        while(impactIndex<plan.impactTimes.length&&plan.impactTimes[impactIndex][0]<=fraction*plan.duration)onImpact(plan.impactTimes[impactIndex++][1]);
        for(let i=0;i<5;i++){
          if(held[i])continue;
          const from=lo*35+i*7,to=hi*35+i*7,d=cubes[i],p=plan.poses;
          a.set(p[from+3],p[from+4],p[from+5],p[from+6]);b.set(p[to+3],p[to+4],p[to+5],p[to+6]);
          d.group.quaternion.copy(a.slerp(b,t));
          d.die.material.color.setHex(0xf3dfbd);
          locate(d,p[from]+t*(p[to]-p[from]),p[from+1]+t*(p[to+1]-p[from+1]),p[from+2]+t*(p[to+2]-p[from+2]));
        }
        draw();
        if(fraction<1)raf=requestAnimationFrame(tick);else finish();
      };
      raf=requestAnimationFrame(tick);
    });
  }
  function hideMoving(held,hide){
    for(let i=0;i<5;i++)if(!held[i])cubes[i].group.visible=cubes[i].shadow.visible=!hide;
    draw();
  }
  const pr=new T.Vector3(),projected=new T.Vector3(), viewRotation=new T.Quaternion(), modelRotation=new T.Quaternion(), mm=new T.Matrix4();
  function projectPose(x,y,z,a,b,c,d){
    pr.set(x,y,z);projected.copy(pr).project(cam);
    const distance=-pr.applyMatrix4(cam.matrixWorldInverse).z;
    const side=stage.clientHeight*size/(2*Math.max(3,distance)*Math.tan(T.MathUtils.degToRad(cam.fov)/2));
    modelRotation.set(a,b,c,d);
    viewRotation.copy(cam.quaternion).invert().multiply(modelRotation);
    const m=mm.makeRotationFromQuaternion(viewRotation).elements.map((v,i)=>((i%4===1)!==(Math.floor(i/4)===1))?-v:v);
    return [(projected.x+1)*stage.clientWidth/2,(1-projected.y)*stage.clientHeight/2,side,m];
  }
  const ray=new T.Raycaster(), point=new T.Vector2();
  canvas.addEventListener('click',e=>{
    const r=canvas.getBoundingClientRect();point.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(point,cam);
    const hit=ray.intersectObjects(cubes.map(x=>x.die),false)[0];
    if(hit&&hit.object.parent.visible)onHold(hit.object.parent.userData.dieIndex);
  });
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();dead=true;finish();ro.disconnect();window.visualViewport?.removeEventListener("resize",queueResize);window.removeEventListener("resize",queueResize);if(resizeFrame)cancelAnimationFrame(resizeFrame);reflections?.dispose();onFailure();
  },{once:true});
  canvas.hidden=false;stage.dataset.webgl='true';resize();
  return {settle,playPhysics,projectPose,hideMoving,stop:finish};
}
