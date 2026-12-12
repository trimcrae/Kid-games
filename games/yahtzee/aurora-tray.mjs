
import * as T from '../../house-test/vendor/three.module.min.js';

const positions=[-3.92,-1.96,0,1.96,3.92];
const faces=[null,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];
const patterns=[[],[[0,0]],[[-1,1],[1,-1]],[[-1,1],[0,0],[1,-1]],[[-1,-1],[-1,1],[1,-1],[1,1]],[[-1,-1],[-1,1],[0,0],[1,-1],[1,1]],[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]];
const up=new T.Vector3(0,1,0), front=new T.Vector3(0,0,1);
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(t)=>Math.min(1,Math.max(0,t));
const ease=t=>1-Math.pow(1-clamp(t),3);
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const AXIS=new T.Vector3();
const size=1.15;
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
  const die=new T.Mesh(rounded(size,.18),new T.MeshPhysicalMaterial({color:0xffebcc,roughness:.25,clearcoat:.62,clearcoatRoughness:.37}));
  group.add(die);
  const ring=new T.CircleGeometry(.071,18), well=new T.CircleGeometry(.058,18);
  const edging=new T.MeshStandardMaterial({color:0xb08d64,roughness:.42});
  const ink=new T.MeshStandardMaterial({color:0x1e2e39,roughness:.55});
  for(let n=1;n<=6;n++){
    const normal=new T.Vector3(...faces[n]); const face=new T.Group();
    face.quaternion.setFromUnitVectors(front,normal); face.position.copy(normal).multiplyScalar(size/2+.0009);
    for(const [x,y] of patterns[n]){
      const plate=new T.Mesh(ring,edging), pip=new T.Mesh(well,ink);
      plate.position.set(x*.251,y*.251,0);pip.position.set(x*.251,y*.251,.001);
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
  return (Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9]))*(size/2-.18)+.18;
}

export function makeTray({canvas,stage,onHold,onImpact,onFailure}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.33;
  const scene=new T.Scene();
  const cam=new T.PerspectiveCamera(35,1,.1,90);
  cam.position.set(.53,10.6,8.9);cam.lookAt(0,.37,.05);
  const hemi=new T.HemisphereLight(0xffead9,0x4b2d76,2.25);scene.add(hemi);
  const lamp=new T.DirectionalLight(0xffcf8e,3.2);lamp.position.set(-3,6,3);scene.add(lamp);
  const rim=new T.DirectionalLight(0xb8c8ff,2.1);rim.position.set(5,4,-4);scene.add(rim);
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
    marker.rotation.x=-Math.PI/2;marker.position.set(x,.024,1.07);marker.visible=false;scene.add(marker);
    return {...d,shadow,marker};
  });
  let raf=0,dead=false, resolve=null,generation=0,cssW=0,cssH=0;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||dead)return;
    const ratio=w/h;const span=Math.max(6.55,3.58*ratio);
    cam.aspect=ratio;cam.fov=T.MathUtils.radToDeg(2*Math.atan((span/ratio)/cam.position.length()));
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    if(w!==cssW||h!==cssH){
      cssW=w;cssH=h;renderer.setPixelRatio(Math.min(devicePixelRatio||1,w*h>330000?1.25:1.35));renderer.setSize(w,h,false);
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
  const landedZ=[-.15,.23,-.22,.33,-.08];
  const landedX=[-.08,.13,-.11,.08,-.10];
  function settle(values,held){
    if(dead)return;
    for(let i=0;i<5;i++){
      const d=cubes[i], h=Boolean(held[i]), n=values[i];
      d.group.quaternion.copy(rest(n||[2,5,3,6,4][i],(i-2)*.083+(h?.13:0)));
      d.die.material.color.setHex(h?0xffcc75:n?0xffead0:0xd9bfa6);
      d.marker.visible=h;
      locate(d,positions[i]+(h?0:landedX[i]),size/2,h?1.07:landedZ[i]);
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
      const offset=(Math.random()-.5)*1.2;
      const velocity=3.4+Math.random()*1.3, gravity=12.7;
      const launch=.72+Math.random()*.36;
      const first=(velocity+Math.sqrt(velocity*velocity+2*gravity*launch))/gravity;
      const bounce1=first+.36, bounce2=bounce1+.24;
      AXIS.set(.55+Math.random()*.38,.42+Math.random()*.57,(i%2?.95:-.87)).normalize();
      return {x,offset,velocity,gravity,launch,first,bounce1,bounce2,depth:-1.1+(Math.random()-.5)*.95,delay:i*.085,
        from:cubes[i].group.quaternion.clone(),axis:AXIS.clone(),speed:12+Math.random()*9,
        end:rest(values[i],(i-2)*.083),tilt:new T.Quaternion(),q:new T.Quaternion(),contacts:0};
    });
    let last=null,clock=0,frames=0;
    stage.dataset.animationFrames="0";
    return new Promise(done=>{
      resolve=done;
      const tick=stamp=>{
        if(serial!==generation||dead)return;
        if(last!==null)clock+=Math.min(57,Math.max(0,stamp-last));last=stamp;
        if(++frames<=3)stage.dataset.animationFrames=String(frames);
        let alive=false;
        for(let i=0;i<5;i++){
          const w=work[i],d=cubes[i];if(!w)continue;
          const elapsed=clock/1000-w.delay;
          if(elapsed<0){alive=true;continue;}
          const t=Math.min(elapsed,w.bounce2+.32);
          const first=w.first, b=w.bounce1, c=w.bounce2;
          if(t>=first&&w.contacts<1){w.contacts=1;onImpact(.8+i*.014);}
          if(t>=b&&w.contacts<2){w.contacts=2;onImpact(.37);}
          if(t>=c&&w.contacts<3){w.contacts=3;onImpact(.19);}
          const flight=t<first?w.launch+w.velocity*t-w.gravity*t*t/2:t<b?.58*4*(t-first)/(b-first)*(1-(t-first)/(b-first)):t<c?.19*4*(t-b)/(c-b)*(1-(t-b)/(c-b)):0;
          w.tilt.setFromAxisAngle(w.axis,w.speed*(Math.min(t,first)+Math.max(0,t-first)*.38));
          w.q.copy(w.from).premultiply(w.tilt);
          w.q.slerp(w.end,smooth((t-first*.76)/(c+.24-first*.76)));
          d.group.quaternion.copy(w.q);
          const settleT=smooth(t/(c+.27));
          d.die.material.color.setHex(0xffead0);
          const x=w.x+lerp(w.offset,landedX[i],settleT)+Math.sin(t*6+i)*.36*(1-settleT);
          const z=lerp(w.depth,landedZ[i],settleT);
          locate(d,x,halfHeight(w.q)+Math.max(0,flight),z);
          if(elapsed<c+.32)alive=true;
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
  return {settle,toss,stop:finish};
}
