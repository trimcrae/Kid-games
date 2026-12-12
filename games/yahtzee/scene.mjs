
import * as T from '../../house-test/vendor/three.module.min.js';

const positions=[-3.92,-1.96,0,1.96,3.92];
const faces=[null,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];
const patterns=[[],[[0,0]],[[-1,1],[1,-1]],[[-1,1],[0,0],[1,-1]],[[-1,-1],[-1,1],[1,-1],[1,1]],[[-1,-1],[-1,1],[0,0],[1,-1],[1,1]],[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]];
const up=new T.Vector3(0,1,0), front=new T.Vector3(0,0,1);
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(t)=>Math.min(1,Math.max(0,t));
const ease=t=>1-Math.pow(1-clamp(t),3);
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const AXIS=new T.Vector3();
const size=.99;
function rounded(side,r){
  const g=new T.BoxGeometry(side,side,side,7,7,7), p=g.attributes.position;
  const v=new T.Vector3(), c=new T.Vector3(), edge=side/2-r;
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    c.copy(v).clampScalar(-edge,edge);
    v.sub(c).normalize().multiplyScalar(r).add(c);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeVertexNormals();
  // Set the shared edge normals analytically instead of leaving a seam from box faces.
  const n=g.attributes.normal;
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);c.copy(v).clampScalar(-edge,edge);v.sub(c).normalize();n.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
}
function rest(n,heading){
  const align=new T.Quaternion().setFromUnitVectors(new T.Vector3(...faces[n||1]),up);
  return new T.Quaternion().setFromAxisAngle(up,heading).multiply(align);
}
function solidDice(){
  const group=new T.Group();
  const die=new T.Mesh(rounded(size,.14),new T.MeshPhysicalMaterial({color:0xffebcc,roughness:.25,clearcoat:.62,clearcoatRoughness:.37}));
  group.add(die);
  const ring=new T.CircleGeometry(.071,18), well=new T.CircleGeometry(.058,18);
  const edging=new T.MeshStandardMaterial({color:0xb48172,roughness:.42});
  const ink=new T.MeshStandardMaterial({color:0x382039,roughness:.55});
  for(let n=1;n<=6;n++){
    const normal=new T.Vector3(...faces[n]); const face=new T.Group();
    face.quaternion.setFromUnitVectors(front,normal); face.position.copy(normal).multiplyScalar(size/2+.0009);
    for(const [x,y] of patterns[n]){
      const plate=new T.Mesh(ring,edging), pip=new T.Mesh(well,ink);
      plate.position.set(x*.225,y*.225,0);pip.position.set(x*.225,y*.225,.001);
      face.add(plate,pip);
    }
    group.add(face);
  }
  return {group,die};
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
const scratch=new T.Matrix4();
function halfHeight(q){
  const m=scratch.makeRotationFromQuaternion(q).elements;
  return (Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9]))*(size/2-.14)+.14;
}

export function makeTray({canvas,stage,onHold,onImpact,onFailure}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.33;
  const scene=new T.Scene();
  const cam=new T.OrthographicCamera(-6.5,6.5,3.5,-3.5,.1,90);
  cam.position.set(0,9.2,8.6);cam.lookAt(0,0,.06);
  const hemi=new T.HemisphereLight(0xffead9,0x4b2d76,2.25);scene.add(hemi);
  const lamp=new T.DirectionalLight(0xffcf8e,3.2);lamp.position.set(-3,6,3);scene.add(lamp);
  const rim=new T.DirectionalLight(0xb8c8ff,2.1);rim.position.set(5,4,-4);scene.add(rim);
  const woodTex=makeTexture('wood'),feltTex=makeTexture('felt'),shadowTex=makeTexture('shadow');
  const wood=new T.MeshStandardMaterial({color:0xc0836a,map:woodTex,roughness:.63});
  const felt=new T.MeshStandardMaterial({color:0x68a8a4,map:feltTex,roughness:.98});
  const brass=new T.MeshStandardMaterial({color:0xf1c181,metalness:.35,roughness:.46});
  const deep=new T.MeshStandardMaterial({color:0x552c3c,roughness:.9});
  function box(w,h,d,m,x,y,z){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);scene.add(mesh);return mesh;}
  box(11.26,.36,5.22,deep,0,-.35,0);
  box(10.72,.17,4.64,felt,0,-.089,0);
  for(const z of [-2.37,2.37]){
    box(11.28,.52,.42,wood,0,-.015,z);box(10.65,.045,.05,brass,0,.248,z);
  }
  for(const x of [-5.48,5.48]){
    box(.44,.52,4.56,wood,x,-.015,0);box(.05,.045,4.18,brass,x,.248,0);
  }
  for(const x of [-5.48,5.48])for(const z of [-2.37,2.37]){
    const pin=new T.Mesh(new T.CylinderGeometry(.10,.10,.04,14),brass);pin.position.set(x,.267,z);scene.add(pin);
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
    marker.rotation.x=-Math.PI/2;marker.position.set(x,.024,.77);marker.visible=false;scene.add(marker);
    return {...d,shadow,marker};
  });
  let raf=0,dead=false, resolve=null,generation=0,cssW=0,cssH=0;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||dead)return;
    const ratio=w/h;const span=Math.max(6.25,3.23*ratio);
    cam.left=-span;cam.right=span;cam.top=span/ratio;cam.bottom=-span/ratio;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    if(w!==cssW||h!==cssH){
      cssW=w;cssH=h;renderer.setPixelRatio(Math.min(devicePixelRatio||1,w*h>550000?1.3:1.65));renderer.setSize(w,h,false);
    }
    renderer.render(scene,cam);
  }
  function draw(){if(!dead)renderer.render(scene,cam);}
  const ro=new ResizeObserver(resize);ro.observe(stage);
  function locate(d,x,y,z){
    d.group.position.set(x,y,z);d.shadow.position.set(x+.1,.013,z+.10);
    const alpha=Math.max(.18,.78-(y-.48)*.48);
    d.shadow.material.opacity=alpha;d.shadow.scale.setScalar(Math.min(1.36,.91+(y-.48)*.27));
  }
  function settle(values,held){
    if(dead)return;
    for(let i=0;i<5;i++){
      const d=cubes[i], h=Boolean(held[i]), n=values[i];
      d.group.quaternion.copy(rest(n||[2,5,3,6,4][i],(i-2)*.083+(h?.13:0)));
      d.die.material.color.setHex(h?0xffcc75:n?0xffead0:0xd9bfa6);
      d.marker.visible=h;
      locate(d,positions[i],size/2,h?.77:.02);
    }
    resize();draw();
  }
  function finish(){
    generation++;if(raf)cancelAnimationFrame(raf);raf=0;
    const wake=resolve;resolve=null;if(wake)wake();
  }
  function toss(values,held,{reduced=false}={}){
    finish();
    if(dead||reduced){settle(values,held);return Promise.resolve();}
    const serial=generation;
    const work=positions.map((x,i)=>{
      if(held[i])return null;
      const offset=(Math.random()-.5)*.78;
      const velocity=3.9+Math.random()*.78, gravity=15.8;
      const launch=1.18+Math.random()*.40;
      const first=(velocity+Math.sqrt(velocity*velocity+2*gravity*launch))/gravity;
      const bounce1=first+.29, bounce2=bounce1+.15;
      AXIS.set(.55+Math.random()*.38,.42+Math.random()*.57,(i%2?.95:-.87)).normalize();
      return {x,offset,velocity,gravity,launch,first,bounce1,bounce2,delay:i*.048,
        from:cubes[i].group.quaternion.clone(),axis:AXIS.clone(),speed:11+Math.random()*5,
        end:rest(values[i],(i-2)*.083),tilt:new T.Quaternion(),q:new T.Quaternion(),contacts:0};
    });
    let start=null;
    return new Promise(done=>{
      resolve=done;
      const tick=stamp=>{
        if(serial!==generation||dead)return;
        if(start===null)start=stamp;
        let alive=false;
        for(let i=0;i<5;i++){
          const w=work[i],d=cubes[i];if(!w)continue;
          const elapsed=(stamp-start)/1000-w.delay;
          if(elapsed<0){alive=true;continue;}
          const t=Math.min(elapsed,w.bounce2+.19);
          const first=w.first, b=w.bounce1, c=w.bounce2;
          if(t>=first&&w.contacts<1){w.contacts=1;onImpact(.8+i*.014);}
          if(t>=b&&w.contacts<2){w.contacts=2;onImpact(.37);}
          if(t>=c&&w.contacts<3){w.contacts=3;onImpact(.19);}
          const flight=t<first?w.launch+w.velocity*t-w.gravity*t*t/2:t<b?.43*4*(t-first)/(b-first)*(1-(t-first)/(b-first)):t<c?.13*4*(t-b)/(c-b)*(1-(t-b)/(c-b)):0;
          w.tilt.setFromAxisAngle(w.axis,w.speed*(Math.min(t,first)+Math.max(0,t-first)*.38));
          w.q.copy(w.from).premultiply(w.tilt);
          w.q.slerp(w.end,smooth((t-first*.76)/(c+.15-first*.76)));
          d.group.quaternion.copy(w.q);
          const settleT=ease(t/(c+.16));
          d.die.material.color.setHex(0xffead0);
          const x=w.x+lerp(w.offset,0,settleT)+Math.sin(t*9+i)*.27*(1-settleT);
          const z=lerp(-1.30,.02,settleT);
          locate(d,x,halfHeight(w.q)+Math.max(0,flight),z);
          if(elapsed<c+.19)alive=true;
        }
        draw();
        if(alive)raf=requestAnimationFrame(tick);else{settle(values,held);finish();}
      };
      raf=requestAnimationFrame(tick);
    });
  }
  const ray=new T.Raycaster(), point=new T.Vector2();
  canvas.addEventListener('click',e=>{
    const r=canvas.getBoundingClientRect();point.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(point,cam);
    const hit=ray.intersectObjects(cubes.map(x=>x.die),false)[0];
    if(hit)onHold(hit.object.parent.userData.dieIndex);
  });
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();dead=true;finish();ro.disconnect();onFailure();
  },{once:true});
  canvas.hidden=false;stage.dataset.webgl='true';resize();
  return {settle,toss};
}
