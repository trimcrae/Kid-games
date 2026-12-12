
import * as T from '../../house-test/vendor/three.module.min.js';
import {ivoryMesh} from './ivory-mesh.mjs?v=20261212-walnut2';

import {stations as positions,trayDimensions,holdZ} from './roll-physics.mjs?v=20261212-felt1';
const {widthScale:W,depthScale:D,dieEdge:size}=trayDimensions;
const faces=[null,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];
const up=new T.Vector3(0,1,0);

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
function resin(){
  const m=new T.MeshPhysicalMaterial({
    color:0xc99357,roughness:.25,ior:1.49,clearcoat:.91,clearcoatRoughness:.14,
    envMapIntensity:1.02,sheen:.18,sheenColor:new T.Color(0xffd69b),sheenRoughness:.50,
  });
  // Amber casting has faint subsurface variations and hairline polish, not a flat solid fill.
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vResin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvResin=position;');
    shader.fragmentShader='varying vec3 vResin;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float grain = sin(vResin.x*46.0+sin(vResin.y*21.0+vResin.z*17.0)*1.4)*sin(vResin.z*43.0+vResin.y*31.0);
      float clouds = sin(vResin.x*7.0+sin(vResin.y*6.0)*1.2+vResin.z*9.0)*sin(vResin.y*5.0-vResin.z*4.0);
      diffuseColor.rgb *= vec3(1.0+clouds*.03,1.0+clouds*.055,1.0+clouds*.10)+grain*.012;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+grain*.018+clouds*.025,.12,.46);
    `);
  };
  return m;
}
const enamel=new T.MeshPhysicalMaterial({color:0x161414,roughness:.58,clearcoat:.07,clearcoatRoughness:.34,envMapIntensity:.21});
function solidDice(){
  const group=new T.Group(),die=new T.Mesh(ivoryBody,resin());
  const pips=new T.Mesh(pipWells,enamel);
  die.castShadow=die.receiveShadow=true;pips.receiveShadow=true;
  group.add(die,pips);group.scale.setScalar(size/1.15);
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
// Continuous walnut grain, dyed wool, and material roughness. No tiled photo UV seams.
function makeTexture(kind){
  const c=document.createElement('canvas');c.width=c.height=kind==='shade'?128:512;
  const x=c.getContext('2d');if(!x)throw new Error('Canvas context missing');
  const w=c.width,h=c.height;
  if(kind==='shade'){
    const g=x.createRadialGradient(64,64,0,64,64,63);
    g.addColorStop(0,'#070903e7');g.addColorStop(.47,'#0b100a8a');g.addColorStop(1,'#080b0500');
    x.fillStyle=g;x.fillRect(0,0,w,h);
  }else{
    let seed=793321;
    const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const pic=x.createImageData(w,h),wood=kind==='walnut';
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=i/w,v=j/h,k=4*(j*w+i),noise=r()-.5;
      const bend=(v+.045*Math.sin(u*9+v*16)+.021*Math.sin(u*22-v*47))*94;
      const wave=Math.sin(bend)*.57+Math.sin(bend*2.07)*.21+Math.cos(bend*4.25)*.09;
      const pores=(wave>0.65?-.15:0),wool=Math.sin(i*Math.PI*.39)*Math.sin(j*Math.PI*.42);
      const level=wood?.81+wave*.13+pores+noise*.08:.87+noise*.30+wool*.034;
      const tint=wood?[170,104,67]:[46,112,90];
      for(let ch=0;ch<3;ch++)pic.data[k+ch]=Math.round(tint[ch]*level);
      pic.data[k+3]=255;
    }
    x.putImageData(pic,0,0);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}
export function makeTray({canvas,stage,onHold,onImpact,onFailure}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.transmissionResolutionScale=.62;
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new T.Scene();
  let reflections=null;
  try{reflections=roomReflections(renderer);scene.environment=reflections.texture;}catch{/* Direct lighting still works. */}
  const cam=new T.PerspectiveCamera(35,1,.1,90);
  cam.position.set(1.2,11.8,9.9);cam.lookAt(0,.56,1.04);
  const hemi=new T.HemisphereLight(0xe0ebf6,0x234436,.84);scene.add(hemi);
  const lamp=new T.DirectionalLight(0xffd4a0,2.86);lamp.position.set(-4.2,10.3,3.0);scene.add(lamp);
  lamp.castShadow=true;
  lamp.shadow.mapSize.set(768,768);lamp.shadow.intensity=.66;
  Object.assign(lamp.shadow.camera,{left:-9,right:9,top:6,bottom:-6,near:1,far:21});
  lamp.shadow.normalBias=.018;lamp.shadow.bias=-.0003;lamp.shadow.radius=4.0;
  const fill=new T.DirectionalLight(0xc9e7f4,.76);fill.position.set(0,5,6);scene.add(fill);
  const rim=new T.DirectionalLight(0x8ddbde,1.85);rim.position.set(4.8,4.2,-5.8);scene.add(rim);
  const woodTex=makeTexture('walnut'),feltTex=makeTexture('felt'),shadowTex=makeTexture('shade');
  for(const [map,x,y] of [[woodTex,.32,.47],[feltTex,.47,.50]]){
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(x,y);
  }
  const wood=new T.MeshPhysicalMaterial({color:0x74594d,map:woodTex,roughness:.60,clearcoat:.11,clearcoatRoughness:.54,envMapIntensity:.28});
  const felt=new T.MeshPhysicalMaterial({color:0x426f59,map:feltTex,roughness:.98,sheen:.28,sheenColor:new T.Color(0x43a893),sheenRoughness:.99,envMapIntensity:.18});
  felt.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vWool;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWool=position.xz;');
    shader.fragmentShader='varying vec2 vWool;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 border=abs(vWool)*vec2(1.0/5.43,1.0/2.21);
      float shade=smoothstep(.68,1.03,max(border.x,border.y));
      float fibers = sin(vWool.x*171.0+sin(vWool.y*146.0)) * sin(vWool.y*177.0);
      float glow=exp(-.24*dot(vWool+vec2(1.35,-.55),vWool+vec2(1.35,-.55)));
      diffuseColor.rgb*=.91 + glow*.23 - shade*.22 + fibers*.017;
    `);
  };
  const brass=new T.MeshStandardMaterial({color:0xc89552,metalness:.76,roughness:.37,envMapIntensity:1.05});
  const leather=new T.MeshStandardMaterial({color:0x302722,roughness:.94,envMapIntensity:.18});
  const darkMetal=new T.MeshStandardMaterial({color:0x1e1715,roughness:.72,envMapIntensity:.38});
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
    const mesh=new T.Mesh(geo,mat);mesh.position.y=z;mesh.scale.set(W,1,D);mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  const inlay=(w,d,b,t,y,mat,z=.012)=>cast(cut(w,d,b),cut(w-t,d-t,Math.max(.15,b-t*.5),T.Path),z,y,mat,.008);
  cast(cut(11.87,5.35,1.02),null,.24,-.52,darkMetal,.075);
  cast(cut(11.70,5.18,.99),null,.20,-.31,wood,.063);
  inlay(11.80,5.28,1.02,.065,-.239,brass,.013);
  cast(cut(10.97,4.45,.76),null,.06,-.103,felt,.022);
  const rail=cast(cut(11.62,5.11,.99),cut(10.74,4.29,.78,T.Path),.49,-.116,wood,.062);
  rail.castShadow=true;
  inlay(11.51,5.00,.965,.079,.431,brass,.009);
  inlay(10.97,4.46,.82,.050,.418,brass,.009);
  inlay(10.77,4.29,.77,.115,.013,leather,.04);
  // Waxed thread following the inner leather reveal, flush with the felt.
  const threadMat=new T.MeshStandardMaterial({color:0xa09869,roughness:.85,envMapIntensity:.28});
  const thread=new T.InstancedMesh(new T.CapsuleGeometry(.011,.053,3,6),threadMat,144);
  const border=cut(10.56,4.11,.72),dummy=new T.Object3D();
  for(let i=0;i<thread.count;i++){
    const p=border.getPointAt(i/thread.count),t=border.getTangentAt(i/thread.count);
    dummy.position.set(p.x*W,.018,-p.y*D);
    dummy.rotation.set(Math.PI/2,0,Math.atan2(-t.x*W,t.y*D));
    dummy.updateMatrix();thread.setMatrixAt(i,dummy.matrix);
  }
  scene.add(thread);
  const footMat=new T.MeshStandardMaterial({color:0xb08957,metalness:.75,roughness:.37,envMapIntensity:1.26});
  for(const x of [-5.08,5.08])for(const z of [-2.20,2.20]){
    const pin=new T.Mesh(new T.SphereGeometry(.051,12,6),footMat);pin.scale.y=.36;pin.position.set(x*W,.42,z*D);scene.add(pin);
  }
  // Low-contrast maker’s stamp: fine dashed circle and geometric compass rose.
  const stamp=new T.Group();
  const stampedInk=new T.MeshBasicMaterial({color:0x9d956e,transparent:true,opacity:.31,side:T.DoubleSide,depthWrite:false});
  for(const r of [.54,.66]){
    const band=new T.Mesh(new T.RingGeometry(r,r+.009,64),stampedInk);band.rotation.x=-Math.PI/2;stamp.add(band);
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,l=i%2?.23:.43,w=i%2?.043:.073,rose=new T.Shape();
    rose.moveTo(0,.02);rose.lineTo(-w,l*.47);rose.lineTo(0,l);rose.lineTo(w,l*.47);rose.closePath();
    const needle=new T.Mesh(new T.ShapeGeometry(rose),stampedInk);needle.rotation.x=-Math.PI/2;needle.rotateZ(a);stamp.add(needle);
  }
  stamp.position.set(.08,-.028,-.73);scene.add(stamp);
  const cubes=positions.map((x,i)=>{
    const d=solidDice();d.group.userData.dieIndex=i;scene.add(d.group);
    const sm=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.48});
    const shadow=new T.Mesh(new T.PlaneGeometry(size*1.13,size*1.08),sm);
    shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.014,.2);scene.add(shadow);
    const marker=new T.Mesh(new T.RingGeometry(size*.513,size*.556,36),new T.MeshBasicMaterial({color:0xffd184,side:T.DoubleSide}));
    marker.rotation.x=-Math.PI/2;marker.position.set(x,.024,holdZ);marker.visible=false;scene.add(marker);
    return {...d,shadow,marker};
  });
  let raf=0,dead=false,resolve=null,generation=0,cssW=0,cssH=0,dpr=0,rolling=false;
  let padLeft=0,padTop=0,flightScale=1;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||dead)return;
    const ratio=w/h;const span=Math.max(7.45,3.78*ratio);
    const box=stage.getBoundingClientRect();
    padLeft=rolling?Math.max(0,Math.floor(Math.min(w*.043,box.left))):0;
    const padRight=rolling?Math.max(0,Math.floor(Math.min(w*.043,document.documentElement.clientWidth-box.right))):0;
    padTop=rolling?Math.ceil(h*.20):0;
    const ww=w+padLeft+padRight,hh=h+padTop;
    cam.aspect=ratio;cam.fov=T.MathUtils.radToDeg(2*Math.atan((span/ratio)/cam.position.length()));
    // Open more of the same camera's frame above the rim during flight.
    // The original frame keeps the same origin and scale inside the larger
    // canvas, so the tray and already-held dice never zoom or shift.
    if(rolling)cam.setViewOffset(w,h,-padLeft,-padTop,ww,hh);
    else cam.clearViewOffset();
    cam.updateMatrixWorld();
    canvas.style.left=padLeft?-padLeft+"px":"";
    canvas.style.top=padTop?-padTop+"px":"";
    canvas.style.width=ww!==w?ww+"px":"";
    canvas.style.height=hh!==h?hh+"px":"";
    const zoom=window.visualViewport?.scale||1;
    const nextDpr=Math.min(rolling?1.7:6,(window.devicePixelRatio||1)*Math.max(zoom,1),Math.sqrt((rolling?950000:3000000)/(ww*hh)))*(rolling?flightScale:1);
    if(ww!==cssW||hh!==cssH||Math.abs(nextDpr-dpr)>.03){
      cssW=ww;cssH=hh;dpr=nextDpr;renderer.setPixelRatio(dpr);renderer.setSize(ww,hh,false);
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
    d.group.position.set(x,y,z);
    const lift=Math.max(0,y-size/2+.01);
    d.shadow.position.set(x+.034+lift*.065,-.016,z-.03-lift*.061);
    d.shadow.material.opacity=.66/(1+lift*5);
    d.shadow.scale.setScalar(1+lift*.7);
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
        locate(d,positions[i]+(h?0:landedX[i]),size/2,h?holdZ:landedZ[i]);
      }
      d.die.material.color.setHex(h?0xf0b569:n?0xc99357:0xd19a57);
      d.group.visible=d.shadow.visible=!hideDice;
      d.marker.visible=h&&!hideDice;
    }
    resize();draw();
  }
  function finish(){
    generation++;if(raf)cancelAnimationFrame(raf);raf=0;
    const wake=resolve;resolve=null;
    if(rolling){
      rolling=false;
      for(const d of cubes)d.die.castShadow=true;
      renderer.shadowMap.autoUpdate=true;
      resize();
    }
    if(wake)wake();
  }
  function playPhysics(plan,held,duration){
    finish();
    if(dead)return Promise.resolve();
    const serial=generation,count=plan.poses.length/35;
    let started=null,prior=null,elapsed=0,slowFrames=0,frames=0,impactIndex=0;
    for(let i=0;i<5;i++){
      if(held[i])continue;
      const off=i*7,p=plan.poses,d=cubes[i];
      d.group.quaternion.set(p[off+3],p[off+4],p[off+5],p[off+6]);
      d.die.material.color.setHex(0xc99357);
      locate(d,p[off],p[off+1],p[off+2]);
    }
    // Keep baked lighting and per-die moving contact shadows while rolling.
    // A fixed rail shadow avoids redrawing the detailed mesh shadow pass
    // every frame. Restore full shadows on the same meshes at rest.
    rolling=true;flightScale=1;
    for(const d of cubes)d.die.castShadow=false;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    resize();
    stage.dataset.animationFrames="0";
    stage.dataset.presentation="webgl";
    return new Promise(done=>{
      resolve=done;
      const a=new T.Quaternion(), b=new T.Quaternion();
      const tick=stamp=>{
        if(serial!==generation||dead)return;
        if(started===null){started=prior=stamp;}
        const gap=stamp-prior;prior=stamp;
        // Slow graphics should skip fewer contact poses, without delaying
        // the controls indefinitely. Only slow devices lower motion density;
        // the stationary high-resolution render is unchanged.
        slowFrames=gap>58?slowFrames+1:Math.max(0,slowFrames-1);
        if(slowFrames>=3&&flightScale===1){flightScale=.76;resize();}
        elapsed=Math.max(elapsed+Math.min(115,gap),stamp-started-1050);
        stage.dataset.animationFrames=String(++frames);
        const fraction=Math.min(1,elapsed/duration), index=fraction*(count-1), lo=Math.floor(index),hi=Math.min(count-1,lo+1),t=index-lo;
        while(impactIndex<plan.impactTimes.length&&plan.impactTimes[impactIndex][0]<=fraction*plan.duration)onImpact(plan.impactTimes[impactIndex++][1]);
        for(let i=0;i<5;i++){
          if(held[i])continue;
          const from=lo*35+i*7,to=hi*35+i*7,d=cubes[i],p=plan.poses;
          a.set(p[from+3],p[from+4],p[from+5],p[from+6]);b.set(p[to+3],p[to+4],p[to+5],p[to+6]);
          d.group.quaternion.copy(a.slerp(b,t));
          d.die.material.color.setHex(0xc99357);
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
    return [(projected.x+1)*cssW/2-padLeft,(1-projected.y)*cssH/2-padTop,side,m];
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
  canvas.hidden=false;stage.dataset.webgl='true';stage.dataset.look='walnut';resize();
  return {settle,playPhysics,projectPose,hideMoving,stop:finish};
}
