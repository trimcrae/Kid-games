import * as T from "../../house-test/vendor/three.module.min.js";

const kinds={wood:1,stone:2,cloth:3,metal:4};
const roomIds=new Set(["walnut","pokemon","minecraft","cyberpunk","tron","christmas","hogwarts"]);
const materialNoise=`
float roomHash(vec3 p) {
  p=fract(p*.3183099+vec3(.137,.421,.683));
  p*=17.;
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float roomNoise(vec3 p) {
  vec3 n=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(roomHash(n),roomHash(n+vec3(1,0,0)),f.x),
    mix(roomHash(n+vec3(0,1,0)),roomHash(n+vec3(1,1,0)),f.x),f.y),
    mix(mix(roomHash(n+vec3(0,0,1)),roomHash(n+vec3(1,0,1)),f.x),
    mix(roomHash(n+vec3(0,1,1)),roomHash(n+vec3(1,1,1)),f.x),f.y),f.z);
}
`;
const vertex=`
varying vec3 vRoomP;
varying vec3 vRoomN;
varying vec3 vRoomLight;
varying float vRoomDepth;
uniform vec3 roomLights[5];
uniform vec3 roomPower[5];
uniform vec3 keyTint;
void main(){
  vec3 n=normalize(normal), p=position;
  vRoomP=p;vRoomN=n;
  vec3 color=vec3(.34,.38,.49)+vec3(.22,.20,.15)*(.5+.5*n.y);
  color+=keyTint*.94*max(0.,dot(n,normalize(vec3(-.32,.92,.46))));
  color+=vec3(.28,.36,.59)*max(0.,dot(n,normalize(vec3(.35,.52,-.64))));
  for(int i=0;i<5;i++){
    vec3 d=roomLights[i]-p;
    float ds=dot(d,d);
    float lit=max(0.,dot(d,n)*inversesqrt(max(.001,ds)));
    color+=roomPower[i]*(.21+.79*lit)/max(6.,ds);
  }
  vRoomLight=color;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vRoomDepth=-mv.z;
  gl_Position=projectionMatrix*mv;
}
`;
const fragment=`
varying vec3 vRoomP;
varying vec3 vRoomN;
varying vec3 vRoomLight;
varying float vRoomDepth;
uniform vec3 roomColor;
uniform vec3 hazeColor;
uniform float roomEmission;
uniform float roomKind;
${materialNoise}
void main(){
  vec3 pt=vRoomP;
  float detail=1.;
  float fade=1.-smoothstep(.017,.075,max(length(dFdx(pt)),length(dFdy(pt))));
  if(roomKind>.5&&roomKind<1.5){
    vec3 q=pt*vec3(.80,9.0,9.8);
    float flow=roomNoise(q);
    float line=roomNoise((pt+vec3(0.,flow*.095,flow*.125))*vec3(2.,23.,42.));
    detail=.78+flow*.34+(line-.5)*.19*fade;
  }else if(roomKind>1.5&&roomKind<2.5){
    detail=.84+roomNoise(pt*3.0)*.34;
  }else if(roomKind>2.5&&roomKind<3.5){
    detail=.95+.09*roomNoise(pt*.96)+sin(pt.x*147.)*sin((pt.z+pt.y)*172.)*.037*fade;
  }else if(roomKind>3.5){
    detail=.86+.27*roomNoise(pt*vec3(1.,19.,12.));
  }
  vec3 local=roomColor*detail*(vRoomLight+vec3(roomEmission));
  float f=smoothstep(12.,56.,vRoomDepth);
  gl_FragColor=vec4(mix(local,hazeColor,f*.38),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
function roomMaterial(row,lighting){
  return new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
    uniforms:{...lighting,roomColor:{value:new T.Color(row.color)},roomKind:{value:kinds[row.kind]??0},
      roomEmission:{value:row.emission}}
  });
}
export async function readBlenderRoom(id){
  if(!roomIds.has(id)||typeof DecompressionStream!=="function")throw Error("Blender room format unavailable.");
  const response=await fetch(new URL(`art/rooms/${id}.room.gz?v=20261213-blender1`,import.meta.url),{credentials:"same-origin"});
  if(!response.ok||!response.body)throw Error("Blender room could not load.");
  const buf=await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const size=new DataView(buf).getUint32(0,true),base=4+size;
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,size)));
  if(header.version!==1||!Array.isArray(header.meshes)||!header.meshes.length)throw Error("Invalid Blender room.");
  const group=new T.Group();group.name=`Blender scene: ${id}`;
  group.userData.roomMeshCount=header.meshes.length;
  const roomLights=[],roomPower=[];
  for(let i=0;i<5;i++){
    const p=header.lights[i];
    roomLights.push(new T.Vector3(...(p?.position??[0,0,0])));
    const c=new T.Color(p?.color??0);
    roomPower.push(new T.Vector3(c.r,c.g,c.b).multiplyScalar((p?.power??0)*.40));
  }
  const lighting={roomLights:{value:roomLights},roomPower:{value:roomPower},
    keyTint:{value:new T.Color(id==="tron"?0xa1ddff:id==="cyberpunk"?0xffc1a1:0xffdbaf)},
    hazeColor:{value:new T.Color(id==="tron"?0x141c36:id==="hogwarts"?0x222a43:0x232130)}};
  for(const row of header.meshes){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.BufferAttribute(new Float32Array(buf,base+row.p,row.vertices*3),3));
    geo.setAttribute("normal",new T.BufferAttribute(new Int8Array(buf,base+row.n,row.vertices*3),3,true));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(buf,base+row.i,row.indices),1));
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,roomMaterial(row,lighting));mesh.name=row.name;
    group.add(mesh);
  }
  // Same Blender floor coordinates and the same live directional light that
  // illuminates the dice. The transparent pass provides contact in motion.
  const plane=new T.Mesh(new T.PlaneGeometry(12.22,6.63),new T.ShadowMaterial({opacity:.43}));
  plane.rotation.x=-Math.PI/2;
  plane.position.y=-.006;
  plane.receiveShadow=true;
  group.add(plane);
  return group;
}
export function discardBlenderRoom(group){
  for(const mesh of group.children){
    mesh.geometry?.dispose();mesh.material?.dispose();
  }
}
