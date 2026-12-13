import {roomMotion} from "./room-motion.mjs?v=20261213-players1";

import {readBlenderRoom,discardBlenderRoom,projectMotion} from "./blender-room.mjs?v=20261213-living1";
import * as T from '../../house-test/vendor/three.module.min.js';
import {roomFor,skinFor,applyThemeVariables} from "./themes.mjs?v=20261213-winter1";
import {stageFoundation} from "./stage-foundation.mjs?v=20261213-stages1";
import {ivoryMesh} from './ivory-mesh.mjs?v=20261213-winter1';

import {stations as positions,trayDimensions,holdZ} from './roll-physics.mjs?v=20261213-players1';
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
    envMapIntensity:1.15,sheen:.18,sheenColor:new T.Color(0xffd69b),sheenRoughness:.50,
  });
  // Follow a shallow refracted ray into the resin without a scene color pass.
  const skinStyle={value:0};
  m.userData.skinStyle=skinStyle;
  m.userData.roomProbe={value:null};
  m.onBeforeCompile=shader=>{
    shader.uniforms.skinStyle=skinStyle;
    shader.uniforms.roomProbe=m.userData.roomProbe;
    const varyings='varying vec3 vResin, vInlay, vOffset; varying float vHeight;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vResin=position;
      vec3 localEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
      vInlay=position+.19*refract(normalize(-localEye),normal,.67);
      vOffset=mat3(modelMatrix)*position;
      vHeight=(modelMatrix*vec4(position,1.)).y;
    `);
    shader.fragmentShader=varyings+'uniform float skinStyle; uniform sampler2D roomProbe;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float grain = sin(vResin.x*46.0+sin(vResin.y*21.0+vResin.z*17.0)*1.4)*sin(vResin.z*43.0+vResin.y*31.0);
      float clouds = sin(vResin.x*7.0+sin(vResin.y*6.0)*1.2+vResin.z*9.0)*sin(vResin.y*5.0-vResin.z*4.0);
      vec3 p=vResin;
      // Folded mineral pigment suspended below the polished surface.
      vec3 q=vInlay+vec3(.15,.29,.18)*sin(dot(vInlay,vec3(4.3,-6.1,2.4)));
      float fold=dot(q,vec3(7.,4.6,-7.8))+1.5*sin(dot(q,vec3(5.,-3.,6.)));
      float silk=.5+.5*sin(fold+.35*sin(3.4*fold));
      float thread=smoothstep(.65,1.,silk);
      float mica=.4+.6*silk;
      diffuseColor.rgb *= vec3(1.0+clouds*.03,1.0+clouds*.055,1.0+clouds*.10)+grain*.012;
      vec3 a=abs(p);
      float center=max(min(a.x,a.y),max(min(a.x,a.z),min(a.y,a.z)));
      if(skinStyle==0.0){
        diffuseColor.rgb*=mix(vec3(.75,.57,.41),vec3(1.22,1.11,1.06),mica);
        diffuseColor.rgb+=vec3(.09,.050,.015)*thread;
      }else if(skinStyle==1.0){
        // Clear yellow enamel on the face. Keep the colour accents on
        // the rounded bevel, away from the dark recessed counting pips.
        float lip=smoothstep(.335,.505,center);
        diffuseColor.rgb=mix(vec3(1.,.48,.002),vec3(.85,.14,.001),lip*.87);
      }else if(skinStyle==2.0){
        // Interlocking facets in two depths of the crystal. The bright seam
        // follows the voxel grid in object space as the die turns.
        vec3 facets=floor(p*9.+.5);
        vec3 inclusions=floor(vInlay*7.+.5);
        float vein=fract(dot(facets,vec3(.113,.125,.098))+.43);
        float prism=fract(dot(inclusions,vec3(.294,.573,.812)));
        float glint=smoothstep(.62,.82,vein)*(1.-smoothstep(.83,.99,vein));
        diffuseColor.rgb=mix(vec3(.002,.13,.23),vec3(.006,.8,.61),prism*.64+vein*.27);
        diffuseColor.rgb+=vec3(.19,.63,.76)*glint;
      }else if(skinStyle==3.0){
        float ribbon=.5+.5*sin((p.x+p.y*.83-p.z*.21)*32.+sin(p.z*21.+p.y*13.)*.72);
        diffuseColor.rgb*=.56+.65*mica+pow(ribbon,8.)*.25+clouds*.15;
      }else if(skinStyle==6.0){
        // Warm inlaid filigree over a dark polished violet stone.
        float fine=smoothstep(.375,.391,center)*(1.0-smoothstep(.398,.410,center));
        float inner=smoothstep(.343,.351,center)*(1.0-smoothstep(.356,.361,center));
        float stipple=.6+.4*sin(p.x*118.+p.y*118.+p.z*118.);
        diffuseColor.rgb*=1.0+clouds*.18;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.235,.05),fine*.66+inner*stipple*.34);
      }else if(skinStyle==5.0){
        // A cranberry core, vermilion swirls, gold leaf caught under the edge.
        diffuseColor.rgb*=vec3(.54+.65*silk,.095+.14*silk,.28+.31*silk);
        diffuseColor.rgb+=vec3(.078,.002,.004)*thread;
        vec3 cell=floor(vInlay*39.);
        float flake=fract(sin(dot(cell,vec3(23.17,49.31,63.81)))*17325.441);
        diffuseColor.rgb+=vec3(.74,.33,.05)*smoothstep(.29,.47,center)*step(.972,flake);
      }else if(skinStyle==4.0){
        float strip=smoothstep(.372,.386,center)*(1.0-smoothstep(.415,.43,center));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.53,.63),strip*.95);
      }
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+grain*.018+clouds*.025,.12,.46);
    `).replace('#include <opaque_fragment>',`
      // The die has a shallow crown. Deflect the reflection just enough
      // for the polished panels to pick up the window and ceiling lights.
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 gloss=normalize(n+.24*vOffset);
      vec3 r=reflect(-eye,gloss);
      vec2 st=vec2(atan(r.x,-r.z),2.*asin(clamp(r.y,-1.,1.)))/6.2831853+.5;
      vec3 room=texture2D(roomProbe,st,-.5).rgb;
      float fresnel=pow(1.-max(dot(eye,gloss),0.),4.);
      float edge=smoothstep(.375,.50,center);
      float key=max(0.,dot(n,normalize(vec3(-.55,.85,.12))));
      float top=smoothstep(.5,1.,n.y);
      float side=smoothstep(.55,1.,abs(n.x));
      vec3 resin=diffuseColor.rgb*(.39+.73*key+.18*top-.145*side);
      // Edge refraction and the bright internal caustic where it meets the core.
      float rim=smoothstep(.235,.485,center);
      float line=smoothstep(.34,.395,center)*(1.-smoothstep(.395,.43,center));
      float polish=.38+.62*clearcoat;
      if(skinStyle==0.0){
        resin*=mix(vec3(.94,.78,.43),vec3(1.27,1.24,1.17),top);
        resin+=vec3(.30,.128,.014)*(rim+.50*line+.23*top);
      }else if(skinStyle==5.0){
        resin+=vec3(.36,.003,.005)*rim*(.58+.64*silk);
        resin+=vec3(.25,.015,.004)*line*mica;
      }
      // Broad warm softbox and the narrow, cooler light along the opposite
      // edge. Roundovers stay specular while face values retain contrast.
      float boxLight=smoothstep(.80,.96,-r.z)*smoothstep(.59,.75,r.y);
      float strip=smoothstep(.72,.87,r.x)*(1.-smoothstep(.035,.18,abs(r.y-.36)));
      float crest=(1.-smoothstep(.004,.099,abs(r.y-.965)))*(1.-smoothstep(.018,.206,abs(r.x+.097)));
      vec3 bright=vec3(1.,.90,.75)*(.52*crest+.53*boxLight)+vec3(.70,.86,1.)*1.73*strip;
      outgoingLight=resin*(1.-.36*edge)+min(outgoingLight,vec3(1.2))*(.082+.125*edge);
      outgoingLight+=polish*(bright*(.25+edge)+room*(.13+.97*edge+1.19*fresnel));
      outgoingLight+=vec3(1.,.86,.61)*fresnel*.18;
      if(skinStyle==2.0){
        float luminous=smoothstep(.34,.46,center);
        float core=1.-smoothstep(.08,.45,length(vOffset.xz));
        outgoingLight*=vec3(.36,.75,.79);
        outgoingLight+=vec3(.002,.17,.16)*(.43+.51*core)+vec3(.026,.87,1.26)*(luminous+.34*line);
      }else if(skinStyle==1.0){
        outgoingLight*=vec3(1.,.99,.21)+edge*vec3(.0,.0,.36);
        outgoingLight+=vec3(.19,.079,.001)*(.55+.8*silk)+vec3(.20,.12,.02)*line;
      }
      // Soft contact occlusion and green felt bounce die away on lift.
      outgoingLight*=mix(vec3(.32,.43,.36),vec3(1.),smoothstep(.0,.43,vHeight));
      #include <opaque_fragment>
    `);
  };
  return m;
}
const enamel=new T.MeshBasicMaterial({color:0x161414,toneMapped:false});
// Actual concave pip normals carry a small satin glint. Bound its intensity
// so neither black ink nor pale enamel can disappear into the resin.
enamel.onBeforeCompile=shader=>{
  const varying='varying vec3 vBowl; varying float vDepth;\n';
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vBowl=normalMatrix*normal;
    vec3 a=abs(position);
    vDepth=.575-max(a.x,max(a.y,a.z));
  `);
  shader.fragmentShader=varying+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 n=normalize(vBowl);
    float light=max(0.,dot(n,normalize(vec3(-.44,.53,.72))));
    // Shade from the actual profile of the bore for a recessed, ivory
    // enamel centre and a darker seat where it meets the lacquer.
    float well=smoothstep(.003,.019,vDepth);
    outgoingLight*=(.68+.61*light)*(.26+.74*well);
    outgoingLight+=vec3(.19,.15,.09)*pow(light,19.)*(.39+.61*diffuseColor.g);
    #include <opaque_fragment>
  `);
};
function solidDice(){
  const group=new T.Group(),die=new T.Mesh(ivoryBody,resin());
  const pips=new T.Mesh(pipWells,enamel);
  die.castShadow=die.receiveShadow=true;pips.receiveShadow=true;
  group.add(die,pips);group.scale.setScalar(size/1.15);
  return {group,die,pips,finish:'idle'};
}
// Continuous walnut grain, dyed wool, and material roughness. No tiled photo UV seams.
function makeTexture(kind){
  const c=document.createElement('canvas');c.width=c.height=kind==='glow'?64:kind==='shade'?128:512;
  const x=c.getContext('2d');if(!x)throw new Error('Canvas context missing');
  const w=c.width,h=c.height;
  if(kind==='glow'){
    const g=x.createRadialGradient(32,32,0,32,32,31);
    g.addColorStop(0,'#ffffff00');g.addColorStop(.32,'#ffffff00');
    g.addColorStop(.43,'#ffffffa0');g.addColorStop(.65,'#ffffff35');g.addColorStop(1,'#ffffff00');
    x.fillStyle=g;x.fillRect(0,0,w,h);
  }else if(kind==='shade'){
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
// Generate soft studio fabric, pixelated wool, neon mesh, or the grid.
function themeTexture(id){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d'),w=c.width,h=c.height;
  let seed=73152;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const tint=({pokemon:[52,65,99],minecraft:[73,91,50],cyberpunk:[66,41,68],tron:[54,68,88],christmas:[43,83,63],hogwarts:[47,46,71]})[id];
  const data=g.createImageData(w,h),pixel=id==='minecraft'?28:1;
  for(let y=0;y<h;y+=pixel)for(let x=0;x<w;x+=pixel){
    const wave=id==='minecraft'?.75+rand()*.34:.87+rand()*.19,texture=1+.035*Math.sin(x*2.9)*Math.sin(y*2.71);
    for(let j=y;j<Math.min(y+pixel,h);j++)for(let i=x;i<Math.min(x+pixel,w);i++){
      const k=(j*w+i)*4;
      for(let n=0;n<3;n++)data.data[k+n]=tint[n]*wave*texture;
      data.data[k+3]=255;
    }
  }
  g.putImageData(data,0,0);
  if(id==='tron'){
    for(let i=0;i<=512;i+=32){
      g.strokeStyle=i%128===0?'#479eb0':'#35576f';g.lineWidth=i%128===0?6:2;
      g.beginPath();g.moveTo(i,0);g.lineTo(i,512);g.moveTo(0,i);g.lineTo(512,i);g.stroke();
    }
  }else if(id==='cyberpunk'){
    for(let i=-512;i<512;i+=24){
      g.strokeStyle='#a1598422';g.lineWidth=1;
      g.beginPath();g.moveTo(i,0);g.lineTo(i+512,512);g.stroke();
    }
    for(const y of [12,488]){
      g.fillStyle='#ce6f9065';
      for(let x=24;x<488;x+=34)g.fillRect(x,y,19,2);
    }
  }else if(id==='hogwarts'){
    // Quiet, small jacquard lozenges in the tower's indigo cloth.
    g.strokeStyle='#b9a69023';g.lineWidth=1.0;
    for(let k=-512;k<1024;k+=28){
      g.beginPath();g.moveTo(k,0);g.lineTo(k+512,512);g.stroke();
      g.beginPath();g.moveTo(k,0);g.lineTo(k-512,512);g.stroke();
    }
  }else if(id==='christmas'){
    // Close, quiet weave; the brass rails carry the holiday decoration.
    g.strokeStyle='#aac79513';g.lineWidth=.85;
    for(let k=-512;k<1024;k+=7){
      g.beginPath();g.moveTo(k,0);g.lineTo(k+512,512);g.stroke();
      g.beginPath();g.moveTo(k,0);g.lineTo(k-512,512);g.stroke();
    }
  }else if(id==='pokemon'){
    g.strokeStyle='#93a8d132';g.lineWidth=2;
    g.strokeRect(24,24,464,464);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}
// The fully modeled rooms only need a shared contact shadow. Defer the
// alternate tray geometry and generated fabrics until a room fails to load.
function fallbackTray(scene,shadowTex){
  const legacy=new T.Group();
  const woodTex=makeTexture('walnut'),feltTex=makeTexture('felt');
  const foundation=stageFoundation(legacy,shadowTex);
  const warmTimber=woodTex.clone();
  warmTimber.needsUpdate=true;
  const roomSurfaces=new Map([['walnut',feltTex]]);
  function surface(id){
    if(!roomSurfaces.has(id)){
      const map=themeTexture(id);
      map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(.19,.29);
      roomSurfaces.set(id,map);
    }
    return roomSurfaces.get(id);
  }
  for(const [map,x,y] of [[woodTex,.32,.47],[warmTimber,.32,.47],[feltTex,.47,.50]]){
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
    const mesh=new T.Mesh(geo,mat);mesh.position.y=z;mesh.scale.set(W,1,D);mesh.receiveShadow=true;legacy.add(mesh);return mesh;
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
  legacy.add(thread);
  const footMat=new T.MeshStandardMaterial({color:0xb08957,metalness:.75,roughness:.37,envMapIntensity:1.26});
  for(const x of [-5.08,5.08])for(const z of [-2.20,2.20]){
    const pin=new T.Mesh(new T.SphereGeometry(.051,12,6),footMat);pin.scale.y=.36;pin.position.set(x*W,.42,z*D);legacy.add(pin);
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
  stamp.position.set(.08,-.028,-.73);legacy.add(stamp);
  const accents={pokemon:new T.Group(),minecraft:new T.Group(),cyberpunk:new T.Group(),tron:new T.Group(),christmas:new T.Group(),hogwarts:new T.Group()};
  for(const group of Object.values(accents)){group.visible=false;legacy.add(group);}
  const hard=(color,metalness=.30,roughness=.33)=>new T.MeshStandardMaterial({color,metalness,roughness});
  function plate(group,w,h,d,x,y,z,mat){
    const p=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    p.position.set(x,y,z);p.receiveShadow=true;group.add(p);return p;
  }
  function faceDisk(group,r,depth,y,z,mat,part=2*Math.PI){
    const mesh=new T.Mesh(new T.CircleGeometry(r,64,0,part),mat);
    mesh.position.set(0,y,z+depth);mesh.scale.y=.92;group.add(mesh);return mesh;
  }
  const ivory=hard(0xf4e6d3,.06,.29),red=hard(0xcf283a,.11,.24),graphite=hard(0x262733,.32,.29);
  const front=2.66*D;
  // Original enamel inlay, mounted flush on the outward apron (not in play).
  faceDisk(accents.pokemon,.35,0,-.070,front,graphite);
  faceDisk(accents.pokemon,.301,.008,-.070,front,ivory);
  faceDisk(accents.pokemon,.301,.012,-.070,front,red,Math.PI);
  plate(accents.pokemon,.60,.044,.012,0,-.070,front+.018,graphite);
  faceDisk(accents.pokemon,.102,.022,-.070,front,graphite);
  faceDisk(accents.pokemon,.064,.028,-.070,front,ivory);
  for(const x of [-4.65,-3.96,3.96,4.65]){
    plate(accents.pokemon,.39,.045,.021,x,-.13,front,ivory);
  }
  // Square wood-end inlays and metal joinery read as block-built, not a wood recolor.
  const iron=hard(0x605d55,.54,.48),agedIron=hard(0x969288,.60,.40);
  const bark=hard(0x593d2d,.04,.80),cutEnd=hard(0xae8054,.02,.78),year=hard(0x755339,.025,.85);
  for(const x of [-5.26,5.26])for(const z of [-1,1]){
    const az=z*2.12*D;
    plate(accents.minecraft,.56,.083,.55,x,.427,az,iron);
    for(const dx of [-.176,.176])for(const dz of [-.163,.163])plate(accents.minecraft,.064,.03,.064,x+dx,.481,az+dz,agedIron);
  }
  for(let i=-6;i<=6;i++){
    const x=i*.748;
    plate(accents.minecraft,.70,.27,.032,x,-.16,front-.032,bark);
    plate(accents.minecraft,.58,.20,.034,x,-.16,front-.011,cutEnd);
    const d=[.05,.104,.160];
    for(const n of d){
      plate(accents.minecraft,n*2.68,.010,.012,x,-.161+n*.39,front+.011,year);
      plate(accents.minecraft,n*2.68,.010,.012,x,-.161-n*.39,front+.011,year);
      for(const sign of [-1,1])plate(accents.minecraft,.014,n*.78,.012,x+sign*n*1.34,-.161,front+.011,year);
    }
  }
  // Inlaid wreath on the outward apron, with beadwork and gilt snowflakes.
  // These are wholly outside the physics tray's playable area.
  const christmas=accents.christmas;
  const gilt=hard(0xc99a55,.72,.27),brightGilt=hard(0xffd68b,.55,.26);
  const evergreen=hard(0x245638,.15,.46),spruce=hard(0x3b7145,.10,.47),cranberry=hard(0xc52538,.13,.19);
  const zFront=front+.027, wreathY=-.126, wreathR=.178;
  const circ=new T.Mesh(new T.TorusGeometry(wreathR,.019,9,56),gilt);
  circ.position.set(0,wreathY,zFront);circ.scale.y=.84;christmas.add(circ);
  const leafGeo=new T.SphereGeometry(.044,8,6),beadGeo=new T.SphereGeometry(.033,10,8);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    const leaf=new T.Mesh(leafGeo,i%3===0?spruce:evergreen);
    leaf.position.set(Math.cos(a)*wreathR,wreathY+Math.sin(a)*wreathR*.84,zFront+.019);
    leaf.scale.set(.57,1.12,.40);
    leaf.rotation.z=a+(i%2?.33:-.33);
    christmas.add(leaf);
  }
  for(const a of [.13,1.96,4.08]){
    for(const k of [-1,1]){
      const f=a+.122*k;
      const berry=new T.Mesh(beadGeo,cranberry);
      berry.position.set(Math.cos(f)*wreathR,wreathY+Math.sin(f)*wreathR*.84,zFront+.050);
      berry.scale.setScalar(k===1?.86:.67);christmas.add(berry);
    }
  }
  for(const side of [-1,1]){
    const bow=plate(christmas,.127,.036,.032,side*.060,wreathY-.161,zFront+.032,cranberry);
    bow.rotation.z=side*.39;
    for(const x of [2.98,4.55]){
      plate(christmas,.52,.012,.017,side*x,-.189,zFront,gilt);
      const hex=new T.Group();
      hex.position.set(side*x,-.112,zFront+.004);christmas.add(hex);
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3;
        const branch=plate(hex,.014,.083,.009,-Math.sin(a)*.044,Math.cos(a)*.044,0,brightGilt);
        branch.rotation.z=a;
        for(const bend of [-1,1]){
          const twig=plate(hex,.010,.034,.009,-Math.sin(a)*.060-bend*Math.cos(a)*.013,Math.cos(a)*.060-bend*Math.sin(a)*.013,0,brightGilt);
          twig.rotation.z=a+bend*.72;
        }
      }
    }
  }
  // Hand-built pointed arches, colored inset glass and an architect's shield.
  // Decoration stays on the apron, clear of dice and camera hit testing.
  const hall=accents.hogwarts;
  const slate=hard(0x34313a,.23,.64),goldLeaf=hard(0xd1a366,.59,.31);
  const glass=[0x681c40,0x31656e,0x896335,0x3b4e87].map(color=>
    new T.MeshPhysicalMaterial({color,metalness:.20,roughness:.16,clearcoat:.93,
      emissive:color,emissiveIntensity:.28}));
  const crest=new T.Shape();
  crest.moveTo(-.21,.106);crest.quadraticCurveTo(0,.183,.21,.106);
  crest.lineTo(.18,-.061);crest.quadraticCurveTo(.10,-.146,0,-.169);
  crest.quadraticCurveTo(-.10,-.146,-.18,-.061);crest.closePath();
  const badge=new T.Mesh(new T.ShapeGeometry(crest,12),goldLeaf);
  badge.position.set(0,-.101,front+.030);hall.add(badge);
  const inset=new T.Mesh(badge.geometry,glass[3]);
  inset.scale.setScalar(.82);inset.position.set(0,-.099,front+.034);hall.add(inset);
  for(const x of [-.062,.062])plate(hall,.026,.159,.010,x,-.097,front+.045,goldLeaf);
  plate(hall,.126,.024,.010,0,-.097,front+.045,goldLeaf);
  const gothic=(w,h)=>{
    const shape=new T.Shape();
    shape.moveTo(-w,-h);shape.lineTo(-w,0);
    shape.quadraticCurveTo(-w,h*.48,0,h);
    shape.quadraticCurveTo(w,h*.48,w,0);
    shape.lineTo(w,-h);shape.closePath();return shape;
  };
  const lead=new T.ShapeGeometry(gothic(.115,.111),8);
  const pane=new T.ShapeGeometry(gothic(.080,.079),8);
  for(let i=-6;i<=6;i++){
    if(i===0)continue;
    const x=i*.76,z=front+.009;
    plate(hall,.59,.239,.025,x,-.101,z-.011,slate);
    const frame=new T.Mesh(lead,goldLeaf);
    frame.position.set(x,-.109,z+.009);hall.add(frame);
    const lights=new T.Mesh(pane,glass[(i+8)%4]);
    lights.position.set(x,-.099,z+.011);hall.add(lights);
    plate(hall,.012,.138,.010,x,-.101,z+.015,goldLeaf);
    plate(hall,.11,.012,.010,x,-.111,z+.015,goldLeaf);
  }
  const light=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const rose=light(0xef5da1),tangerine=light(0xfba45a),aqua=light(0x62dbe4),ice=light(0xc5fffb);
  for(const sign of [-1,1]){
    for(let i=0;i<5;i++){
      const x=sign*(3.15+i*.44);
      const slash=plate(accents.cyberpunk,.065,.140,.017,x,-.17,front+.006,i<3?rose:tangerine);
      slash.rotation.z=-.43;
    }
    plate(accents.cyberpunk,1.95,.014,.025,sign*4.06,-.278,front,rose);
    plate(accents.tron,2.05,.023,.017,sign*3.99,-.175,front,aqua);
    plate(accents.tron,.16,.027,.018,sign*2.75,-.175,front,ice);
    plate(accents.tron,.85,.016,.017,sign*3.73,-.240,front,aqua);
  }

  scene.add(legacy);
  return {
    apply(room){
      foundation(room.id);
      wood.color.setHex(room.rail);wood.roughness=room.roughness;wood.clearcoat=room.coat;
      wood.map=room.id==='walnut'?woodTex:room.id==='minecraft'?warmTimber:null;
      wood.needsUpdate=true;
      felt.color.setHex(room.felt);felt.map=surface(room.id);
      felt.sheenColor.setHex(room.id==='walnut'?0x43a893:room.felt);felt.needsUpdate=true;
      brass.color.setHex(room.trim);brass.metalness=room.id==='walnut'||room.id==='minecraft'?.76:.3;
      brass.emissive.setHex(room.glow);brass.emissiveIntensity=room.glowLevel;
      leather.color.setHex(room.edge);darkMetal.color.setHex(room.base);
      threadMat.color.setHex(room.stitch);footMat.color.setHex(room.fastener);
      stamp.visible=room.id==='walnut';
      for(const [id,group] of Object.entries(accents))group.visible=id===room.id;
    },
    dispose(){
      scene.remove(legacy);
      const resources=new Set([woodTex,warmTimber,...roomSurfaces.values()]);
      legacy.traverse(node=>{
        if(!node.isMesh)return;
        if(node.isInstancedMesh)resources.add(node);
        resources.add(node.geometry);
        resources.add(node.material);
      });
      for(const resource of resources)resource.dispose();
    }
  };
}
export function makeTray({canvas,stage,onHold,onImpact,onFailure,onLook,onRoomError,onReady}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.transmissionResolutionScale=.62;
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new T.Scene();
  let fallback=null;
  const cam=new T.PerspectiveCamera(35,1,.1,90);
  cam.position.set(0,10.9,11.6);cam.lookAt(0,-.53,.83);
  const hemi=new T.HemisphereLight(0xe0ebf6,0x234436,.84);scene.add(hemi);
  const lamp=new T.DirectionalLight(0xffd4a0,2.86);lamp.position.set(-4.2,10.3,3.0);scene.add(lamp);
  lamp.castShadow=true;
  lamp.shadow.mapSize.set(768,768);lamp.shadow.intensity=.66;
  Object.assign(lamp.shadow.camera,{left:-9,right:9,top:6,bottom:-6,near:1,far:21});
  lamp.shadow.normalBias=.018;lamp.shadow.bias=-.0003;lamp.shadow.radius=4.0;
  const fill=new T.DirectionalLight(0xc9e7f4,.76);fill.position.set(0,5,6);scene.add(fill);
  const rim=new T.DirectionalLight(0x8ddbde,1.85);rim.position.set(4.8,4.2,-5.8);scene.add(rim);
  const shadowTex=makeTexture('shade');
  const cubes=positions.map((x,i)=>{
    const d=solidDice();d.group.userData.dieIndex=i;scene.add(d.group);
    const sm=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.48});
    const shadow=new T.Mesh(new T.PlaneGeometry(size*1.88,size*1.77),sm);
    shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.014,.2);scene.add(shadow);
    const marker=new T.Mesh(new T.RingGeometry(size*.513,size*.556,36),new T.MeshBasicMaterial({color:0xffd184,side:T.DoubleSide}));
    marker.rotation.x=-Math.PI/2;marker.position.set(x,.024,holdZ);marker.visible=false;scene.add(marker);
    return {...d,shadow,marker};
  });
  let raf=0,dead=false,resolve=null,generation=0,cssW=0,cssH=0,dpr=0,rolling=false;
  let padLeft=0,padTop=0,flightScale=1;
  // A small, additive light halo follows each luminous ore die.
  // No full-screen bloom pass and no extra draw calls in unlit rooms.
  let oreGlow=null;
  function glowFor(cube,enabled){
    if(enabled&&!cube.glow){
      oreGlow??=new T.SpriteMaterial({map:makeTexture('glow'),color:0x23eeee,opacity:.48,
        blending:T.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
      cube.glow=new T.Sprite(oreGlow);
      cube.glow.scale.setScalar(3.22);
      cube.group.add(cube.glow);
    }
    if(cube.glow)cube.glow.visible=enabled;
  }
  let ambience=null;
  let model=null, queuedModel=null, modelRequest=0, requestedId=null, revealed=false;
  let room=roomFor(null),skin=skinFor(null);
  function paintDie(cube,finish){
    cube.finish=finish;
    cube.die.material.color.setHex(finish==='held'?skin.held:finish==='idle'?skin.idle:skin.body);
  }
  function setTheme(id,skinId){
    if(requestedId===id)return;
    requestedId=id;
    const ticket=++modelRequest;
    if(queuedModel){discardBlenderRoom(queuedModel.group);queuedModel=null;}
    // Asking for the already displayed room also cancels any pending swap.
    if(model&&room.id===id)return;
    if(!model){applyLook(id,skinId);draw();}
    readBlenderRoom(id).then(group=>{
      if(dead||ticket!==modelRequest){discardBlenderRoom(group);return;}
      if(rolling){queuedModel={group,id,skinId};return;}
      enterScenery(group,id,skinId);
    },()=>{
      if(dead||ticket!==modelRequest)return;
      if(!model){revealFallback();return;}
      requestedId=room.id;onRoomError?.(room.id);
    });
  }
  function enterScenery(group,id,skinId){
    const previous=model;
    if(previous)scene.remove(previous);
    fallback?.dispose();fallback=null;
    model=group;scene.add(model);
    ambience?.dispose();
    ambience=model.userData.salonMap?roomMotion(stage,id):null;
    for(const d of cubes){
      d.shadow.position.y=.001;
      d.die.material.userData.roomProbe.value=model.userData.probe??null;
    }
    scene.background=new T.Color(id==='tron'?0x091121:model.userData.salonMap?0x0a1018:0x14151a);
    scene.fog=new T.FogExp2(id==='tron'?0x091121:id==='hogwarts'?0x202333:0x17151c,.014);
    stage.dataset.blenderRoom=id;
    document.body.dataset.blenderRoom=id;
    // A higher vantage exposes the scoring face while keeping the room,
    // table and dice in the same perspective projection.
    cam.position.set(0,10.92,14.53);cam.lookAt(0,.98,.36);
    applyLook(id,skinId);
    // On first reveal the game supplies the saved poses and draws the frame.
    if(revealed)resize();else reveal();
    if(previous)discardBlenderRoom(previous);
  }
  function reveal(){
    if(revealed)return;
    revealed=true;onReady?.();
  }
  function revealFallback(){
    if(revealed||dead)return;
    ++modelRequest;
    if(queuedModel){discardBlenderRoom(queuedModel.group);queuedModel=null;}
    try{
      fallback=fallbackTray(scene,shadowTex);
      fallback.apply(room);
    }catch{
      // Canvas allocation can fail on memory-limited devices.
      fallback?.dispose();fallback=null;dead=true;
      onFailure();
      return;
    }
    reveal();
  }
  function applyLook(roomId,skinId){
    const next=applyThemeVariables(stage,roomId,skinId);
    if(room!==next.room){
      room=next.room;
      stage.dataset.look=room.id;
      lamp.color.setHex(room.key);rim.color.setHex(room.rim);
      fallback?.apply(room);
    }
    if(skin!==next.skin){
      skin=next.skin;
      for(const cube of cubes){
        const body=cube.die.material,pip=cube.pips.material;
        body.userData.skinStyle.value=skin.style;
        body.roughness=skin.roughness;body.clearcoat=skin.coat;body.metalness=skin.metalness;
        body.sheenColor.setHex(skin.highlight);
        pip.color.setHex(skin.pip);
        glowFor(cube,skin.id==='diamond');
        paintDie(cube,cube.finish);
      }
    }
    onLook?.(next.room.id,next.skin.id);
  }
  function resize(redraw=true){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||dead)return;
    const ratio=w/h;const span=Math.max(8.58,4.27*ratio);
    const box=stage.getBoundingClientRect();
    const viewport=document.documentElement.clientWidth;
    padLeft=model?Math.max(0,Math.floor(box.left)):rolling?Math.max(0,Math.floor(Math.min(w*.043,box.left))):0;
    const padRight=model?Math.max(0,Math.floor(viewport-box.right)):rolling?Math.max(0,Math.floor(Math.min(w*.043,viewport-box.right))):0;
    const topInLayout=box.top+window.scrollY;
    padTop=model?Math.max(0,Math.round(topInLayout)):rolling?Math.ceil(h*.20):0;
    const padBottom=model?Math.max(0,Math.round(document.documentElement.clientHeight-topInLayout-h)):0;
    const ww=w+padLeft+padRight,hh=h+padTop+padBottom;
    const framedSpan=model?Math.max(8.1,3.92*ratio):span;
    ambience?.resize(w*cam.position.length()/(2*framedSpan));
    cam.aspect=ratio;cam.fov=T.MathUtils.radToDeg(2*Math.atan((framedSpan/ratio)/cam.position.length()));
    // Open more of the same camera's frame above the rim during flight.
    // The original frame keeps the same origin and scale inside the larger
    // canvas, so the tray and already-held dice never zoom or shift.
    if(rolling||model)cam.setViewOffset(w,h,-padLeft,-padTop,ww,hh);
    else cam.clearViewOffset();
    cam.updateMatrixWorld();
    canvas.style.left=padLeft?-padLeft+"px":"";
    canvas.style.top=padTop?-padTop+"px":"";
    canvas.style.width=ww!==w?ww+"px":"";
    canvas.style.height=hh!==h?hh+"px":"";
    const zoom=window.visualViewport?.scale||1;
    const nextDpr=Math.min(rolling?1.7:6,(window.devicePixelRatio||1)*Math.max(zoom,1),Math.sqrt((rolling?(model?1350000:950000):3000000)/(ww*hh)))*(rolling?flightScale:1);
    if(ww!==cssW||hh!==cssH||Math.abs(nextDpr-dpr)>.03){
      cssW=ww;cssH=hh;dpr=nextDpr;renderer.setPixelRatio(dpr);renderer.setSize(ww,hh,false);
    }
    if(redraw)draw();
  }
  // Avoid compiling the hidden fallback scene before the room has loaded.
  function draw(){
    if(dead||(!model&&!revealed))return;
    if(model)projectMotion(model,rolling?ambience:null);
    renderer.render(scene,cam);
  }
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
    d.shadow.position.set(x+.034+lift*.065,model?.001:-.016,z-.03-lift*.061);
    // Widen and soften the felt shadow with height, but don't let it
    // disappear at the apex. The key light's cast shadow also stays live.
    d.shadow.material.opacity=.92/(1+lift*2.5);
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
      paintDie(d,h?'held':n?'ready':'idle');
      d.group.visible=d.shadow.visible=!h&&!hideDice;
      d.marker.visible=false;
    }
    resize();
  }
  function finish(){
    generation++;if(raf)cancelAnimationFrame(raf);raf=0;
    const wake=resolve;resolve=null;
    if(rolling){
      rolling=false;
      if(queuedModel&&!dead){const ready=queuedModel;queuedModel=null;enterScenery(ready.group,ready.id,ready.skinId);}
      else resize();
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
      paintDie(d,'ready');
      locate(d,p[off],p[off+1],p[off+2]);
    }
    // The same shadow pass follows the spinning geometry through flight,
    // impact and rest. The existing adaptive motion density applies to the
    // color buffer, not to when shadows are allowed to appear.
    rolling=true;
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
        const density=gap>180?.55:slowFrames>=3?.76:1;
        if(density<flightScale){
          flightScale=density;
          resize(false);
        }
        elapsed=Math.max(elapsed+Math.min(115,gap),stamp-started-1050);
        stage.dataset.animationFrames=String(++frames);
        const fraction=Math.min(1,elapsed/duration), index=fraction*(count-1), lo=Math.floor(index),hi=Math.min(count-1,lo+1),t=index-lo;
        while(impactIndex<plan.impactTimes.length&&plan.impactTimes[impactIndex][0]<=fraction*plan.duration)onImpact(...plan.impactTimes[impactIndex++].slice(1));
        for(let i=0;i<5;i++){
          if(held[i])continue;
          const from=lo*35+i*7,to=hi*35+i*7,d=cubes[i],p=plan.poses;
          a.set(p[from+3],p[from+4],p[from+5],p[from+6]);b.set(p[to+3],p[to+4],p[to+5],p[to+6]);
          d.group.quaternion.copy(a.slerp(b,t));
          paintDie(d,'ready');
          locate(d,p[from]+t*(p[to]-p[from]),p[from+1]+t*(p[to+1]-p[from+1]),p[from+2]+t*(p[to+2]-p[from+2]));
        }
        draw();
        if(fraction<1)raf=requestAnimationFrame(tick);
        else{
          if(!slowFrames)flightScale=Math.min(1,flightScale+.1);
          finish();
        }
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
  function pickDie(x,y){
    if(dead||rolling||stage.dataset.canHold!=="true")return null;
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)return null;
    point.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);
    ray.setFromCamera(point,cam);
    const meshes=cubes.flatMap(d=>d.group.visible?[d.die,d.pips]:[]);
    const hit=ray.intersectObjects(meshes,false)[0];
    return hit?.object.parent.userData.dieIndex??null;
  }
  let press=null;
  canvas.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0&&stage.dataset.canHold==="true")
      press={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType!=='touch')canvas.style.cursor=pickDie(e.clientX,e.clientY)===null?"":"pointer";
    if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)press=null;
  });
  canvas.addEventListener('pointercancel',()=>{press=null;});
  canvas.addEventListener('pointerleave',e=>{
    canvas.style.cursor="";
    if(e.pointerType!=='touch')press=null;
  });
  canvas.addEventListener('pointerup',e=>{
    if(press?.id!==e.pointerId)return;
    const delta=Math.hypot(e.clientX-press.x,e.clientY-press.y);
    press=null;
    if(delta>10)return;
    const i=pickDie(e.clientX,e.clientY);
    if(i!==null){canvas.style.cursor="";onHold(i);}
  });
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();dead=true;finish();ro.disconnect();window.visualViewport?.removeEventListener("resize",queueResize);window.removeEventListener("resize",queueResize);if(resizeFrame)cancelAnimationFrame(resizeFrame);ambience?.dispose();fallback?.dispose();if(model)discardBlenderRoom(model);if(queuedModel)discardBlenderRoom(queuedModel.group);delete document.body.dataset.blenderRoom;delete stage.dataset.blenderRoom;onFailure();
  },{once:true});
  canvas.hidden=false;stage.dataset.webgl='true';stage.dataset.look=room.id;resize();
  setTheme(stage.dataset.room,stage.dataset.skin);
  return {settle,playPhysics,projectPose,hideMoving,setTheme,revealFallback,stop:finish};
}
