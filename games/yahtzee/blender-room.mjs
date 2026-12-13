import * as T from "../../house-test/vendor/three.module.min.js";

import {roomAssets} from "./room-assets.mjs?v=20261213-winter1";

const kinds={wood:1,stone:2,cloth:3,metal:4,glass:5};
const vertex=`
varying vec3 vRoomP;
varying vec3 vRoomN;
varying vec3 vRoomLight;
varying vec3 vRoomView;
uniform vec3 roomLights[5];
uniform vec3 roomPower[5];
uniform vec3 keyTint;
void main(){
  vec3 p=position;
  vRoomP=p;
  #ifndef SALON
  vec3 n=normalize(normal);
  vRoomN=n;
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
  #endif
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vRoomView=mv.xyz;
  gl_Position=projectionMatrix*mv;
}
`;
const fragment=`
varying vec3 vRoomP;
varying vec3 vRoomN;
varying vec3 vRoomLight;
varying vec3 vRoomView;
uniform vec3 roomColor;
uniform vec3 hazeColor;
uniform float roomEmission;
uniform float roomKind;
uniform float metalness;
uniform bool walnut;
#ifdef SALON
  uniform sampler2D salonMap;
  uniform sampler2D motionMap;
  uniform vec4 motionRect;
  uniform bool throwing;
  uniform bool recorded;
#endif
uniform vec3 roomLights[5];
float grain(vec2 v) {
  vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float roomNoise(vec3 p){
  vec2 uv=p.xz+p.y*vec2(.55,1.);
  vec2 n=floor(uv),f=fract(uv);
  f=f*f*(3.-2.*f);
  return mix(mix(grain(n),grain(n+vec2(1,0)),f.x),
             mix(grain(n+vec2(0,1)),grain(n+vec2(1,1)),f.x),f.y);
}

// Distance from the elliptical-cornered play boundary, in world units.
float border(vec2 p) {
  vec2 q=(abs(p)-vec2(5.2326,2.11575))/vec2(.8892,1.209);
  return 1.-(length(max(q,0.))+min(max(q.x,q.y),0.));
}
float gilt(float dist,float width,float aa){
  return 1.-smoothstep(width-aa,width+aa,abs(dist));
}
vec3 playingBed(vec2 p,float edge){
  // Velvet nap, with a brighter pile under the overhead softbox.
  float fiber=grain(floor(p*183.));
  float fleck=roomNoise(vec3(p*4.,0.));
  vec2 pool=p/vec2(5.55,3.95);
  float brightness=.36+.91*exp(-dot(pool,pool));
  float shadow=.29+.71*smoothstep(0.,.42,edge);
  vec3 wool=roomColor*(.82+.22*fiber+.14*fleck)*brightness*shadow;
  if(!walnut)return wool;
  // Twin rules, interrupted by lozenges at each midpoint.
  float along=abs(p.x)>5.1?abs(p.y)*.83:abs(p.x);
  // Bring the front stripe forward in the composition, clearing the rail.
  float d=abs(border(vec2(p.x,p.y*1.05+.145))-.32);
  float aa=max(.004,.58*fwidth(edge));
  float lines=gilt(d-.047,.012,aa)*smoothstep(.27,.34,along);
  float diamond=d+along*.57;
  float leaf=max(gilt(diamond-.148,.018,aa),gilt(diamond,.068,aa));
  float dotMark=gilt(length(vec2(along-.36,d)),.039,aa);
  return mix(wool,vec3(.49,.30,.084)*shadow,max(max(lines,dotMark),leaf)*.83);
}

void main(){
  vec3 pt=vRoomP;

  float depth=-vRoomView.z;
  vec2 lens=vRoomView.xy/depth;
  #ifdef SALON
    // Project the Cycles finish onto the depth-tested room. Camera space
    // stays fixed as the game resizes and sets asymmetric view offsets.
    // Blender's horizontal aperture is 36 mm at 20 mm, with a 6:5 frame.
    vec2 uv=lens/vec2(1.8,1.5);
    float coverage=1.;
    if(recorded){
      // The hardware-decoded film sits behind this canvas. Cut only the
      // upper room out of the projection, leaving the rail, shadows and
      // airborne dice in the normal depth pass. Feather into the still.
      vec2 xy=(uv+.5-motionRect.xy)/motionRect.zw;
      vec2 edge=smoothstep(vec2(0.),vec2(.045,.04),xy)
               *smoothstep(vec2(0.),vec2(.045,.16),1.-xy);
      coverage-=edge.x*edge.y;
      if(coverage<=0.){gl_FragColor=vec4(0.);return;}
    }
    vec3 surface=texture2D(salonMap,uv+.5).rgb;
    // Airborne dice can pass in front of the hearth. During a throw the
    // room itself carries the animation so the dice occlude it in depth.
    if(throwing) {
      vec2 xy=(uv+.5-motionRect.xy)/motionRect.zw;
      if(all(greaterThanEqual(xy,vec2(0.)))&&all(lessThanEqual(xy,vec2(1.)))) {
        vec4 moving=texture2D(motionMap,xy);
        surface=mix(surface,moving.rgb,moving.a);
      }
    }
    // Preserve the fine fibers of the wool at the display resolution.
    if(abs(pt.y+.01)<.002&&border(pt.xz)>0.){
      float nap=grain(floor(pt.xz*164.))-.5;
      float dye=roomNoise(pt*5.7)-.5;
      surface*=1.+.215*nap+.089*dye;
    }
    float edgeFade=smoothstep(.415,.50,max(abs(uv.x),abs(uv.y)));
    surface=mix(surface,vec3(.003,.005,.009),edgeFade);
    // Blender already applied its AgX display transform. Only encode sRGB.
    gl_FragColor=vec4(surface,coverage);
  #else
  vec3 n=normalize(vRoomN);
  float detail=1.;
  float fade=1.-smoothstep(.017,.075,max(length(dFdx(pt)),length(dFdy(pt))));
  if(roomKind==1.){
    vec3 q=pt*vec3(.80,9.0,9.8);
    float flow=roomNoise(q);
    float line=roomNoise((pt+vec3(0.,flow*.095,flow*.125))*vec3(2.,23.,42.));
    detail=.68+flow*.52+(line-.5)*.42*fade;
  }else if(roomKind==2.){
    detail=.84+roomNoise(pt*3.0)*.34;
  }else if(roomKind==3.){
    detail=.95+.09*roomNoise(pt*.96)+sin(pt.x*147.)*sin((pt.z+pt.y)*172.)*.037*fade;
  }else if(roomKind==4.){
    detail=.86+.27*roomNoise(pt*vec3(1.,19.,12.));
  }
  vec3 light=vRoomLight*(walnut?.48:.79);
  float edge=border(pt.xz);
  bool bed=abs(pt.y+.01)<.002&&edge>-.08;
  vec3 base=bed?playingBed(pt.xz,edge):roomColor*detail;
  vec3 local=base*(light+vec3(roomEmission));
  if(walnut){
    if(roomKind==5.){
      local=base*(1.+roomEmission);
      if(pt.z<-10.2){
        vec2 moon=pt.xy-vec2(1.12,2.52);
        local+=vec3(.10,.23,.44)*exp(-1.3*dot(moon,moon));
      }else{
        // Soft falloff between the pleats and across the lamp shade.
        local*=.28+.68*max(0.,n.z);
      }
    }
    // Camera-facing optical glow centered on the four lamp shades.
    if(depth>19.&&lens.y>-.015){
      // Left and right lamp pairs are mirror images about x=0.
      vec2 halfRoom=vec2(-abs(lens.x),lens.y);
      for(int i=0;i<2;i++){
        vec3 lamp=(viewMatrix*vec4(roomLights[i],1.)).xyz;
        vec2 delta=halfRoom*(-lamp.z)-lamp.xy;
        float distance2=dot(delta,delta);
        local+=vec3(.43,.15,.032)*exp(-1.25*distance2);
        local+=vec3(.061,.021,.003)*exp(-.23*distance2);
      }
      if(lens.y>.33){
        vec3 lamp=(viewMatrix*vec4(0.,8.5,-3.,1.)).xyz;
        vec2 delta=lens*(-lamp.z)-lamp.xy;
        local+=vec3(.18,.074,.013)*exp(-.29*dot(delta,delta));
      }
    }
  }
  if(!bed&&(metalness>0.||roomKind==1.)){
    vec3 ref=reflect(normalize(pt-cameraPosition),n);
    float key=pow(max(0.,dot(ref,normalize(vec3(-.27,.65,-.72)))),18.);
    float edgeLight=pow(max(0.,1.-abs(dot(n,normalize(pt-cameraPosition)))),4.);
    vec3 finish=mix(vec3(.045,.032,.019),roomColor*2.6,metalness);
    local+=finish*(key+.42*edgeLight)*min(1.,light.r);
  }
  float f=smoothstep(17.,48.,depth);
  gl_FragColor=vec4(mix(local,hazeColor,f*.23),1.);
  #include <tonemapping_fragment>
  #endif
  #include <colorspace_fragment>
  gl_FragColor.rgb*=gl_FragColor.a;
}
`;
function roomMaterial(row,lighting){
  return new T.ShaderMaterial({
    defines:lighting.salonMap?{SALON:1}:{},
    vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
    uniforms:{...lighting,roomColor:{value:new T.Color(row.color)},roomKind:{value:kinds[row.kind]??0},
      metalness:{value:row.metalness},roomEmission:{value:row.emission}}
  });
}
function texture(image){
  const map=new T.Texture(image);
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  return map;
}

// Baked rooms need only positions and depth. Batch all finish materials
// together, retaining the actual Blender geometry including the inner lip.
function batchRoom(rows,buf,base){
  const count=rows.reduce((n,r)=>n+r.vertices,0);
  const positions=new Float32Array((count+4)*3);
  const indices=new (count+4>65535?Uint32Array:Uint16Array)(rows.reduce((n,r)=>n+r.indices,6));
  let vertex=0,at=0;
  for(const row of rows){
    positions.set(new Float32Array(buf,base+row.p,row.vertices*3),vertex*3);
    const triangles=new Uint16Array(buf,base+row.i,row.indices);
    for(const index of triangles)indices[at++]=vertex+index;
    vertex+=row.vertices;
  }
  // Close open skylines at the far end of the frustum, after all the
  // depth-tested room surfaces. These rays fall outside some mesh exports.
  const distance=Math.hypot(9.94,14.17),s=9.94/distance,c=14.17/distance;
  for(const [i,x,y] of [[0,-120,-150],[1,120,-150],[2,120,150],[3,-120,150]]){
    positions.set([x,10.92-85*s+y*c,14.53-85*c-y*s],(count+i)*3);
  }
  indices.set([count,count+1,count+2,count,count+2,count+3],at);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.BufferAttribute(positions,3));
  geometry.setIndex(new T.BufferAttribute(indices,1));
  return geometry;
}
export async function readBlenderRoom(id){
  const {buf,map,probe}=await roomAssets(id);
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
  lighting.walnut={value:id==="walnut"};
  if(probe){
    group.userData.probe=texture(probe);
    group.userData.probe.wrapS=T.RepeatWrapping;
  }
  if(map){
    group.userData.salonMap=texture(map);
    lighting.salonMap={value:group.userData.salonMap};
    lighting.motionMap={value:null};
    lighting.motionRect={value:new T.Vector4()};
    lighting.throwing={value:false};
    lighting.recorded={value:false};
    group.userData.lighting=lighting;
    const combined=new T.Mesh(batchRoom(header.meshes,buf,base),roomMaterial(header.meshes[0],lighting));
    combined.name="Cycles projection: "+id;
    group.add(combined);
  }else for(const row of header.meshes){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.BufferAttribute(new Float32Array(buf,base+row.p,row.vertices*3),3));
    geo.setAttribute("normal",new T.BufferAttribute(new Int8Array(buf,base+row.n,row.vertices*3),3,true));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(buf,base+row.i,row.indices),1));
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,roomMaterial(row,lighting));mesh.name=row.name;
    // Fill the depth buffer from the front before drawing the room beyond.
    if(geo.boundingSphere.radius<8&&Math.abs(geo.boundingSphere.center.y)<.45)mesh.renderOrder=-1;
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
// Upload at most once per ambient frame. At rest the canvas composites
// directly in the browser, with no texture uploads or WebGL redraws.
export function projectMotion(group,motion,rolling){
  const data=group.userData,lighting=data.lighting;
  if(!lighting)return;
  lighting.recorded.value=!!motion?.recorded;
  lighting.throwing.value=!!motion&&rolling&&!motion.recorded;
  if(motion)lighting.motionRect.value.fromArray(motion.uv);
  if(!lighting.throwing.value||data.motionRevision===motion.revision)return;
  const {layer}=motion;
  let map=lighting.motionMap.value;
  if(!map||data.motionWidth!==layer.width||data.motionHeight!==layer.height){
    map?.dispose();
    map=lighting.motionMap.value=new T.CanvasTexture(layer);
    map.colorSpace=T.SRGBColorSpace;
    map.generateMipmaps=false;
    map.minFilter=T.LinearFilter;
    data.motionWidth=layer.width;data.motionHeight=layer.height;
  }
  data.motionRevision=motion.revision;
  map.needsUpdate=true;
}

export function discardBlenderRoom(group){
  group.userData.lighting?.motionMap.value?.dispose();
  group.userData.salonMap?.dispose();
  group.userData.probe?.dispose();
  for(const mesh of group.children){
    mesh.geometry?.dispose();mesh.material?.dispose();
  }
}
