// A single continuous surface runs from the scapula or haunch down to the
// foot. Three articulated segments deform it between the shoulder and foot. Distances
// use the same world metres as the body and the terrain sampler.
import { colouredForms } from './anatomy.mjs?v=wildlife-4';
import { taperedCurve } from './forms.mjs';
import { limbUV, pelts } from './wildlife-surfaces.mjs?v=wildlife-4';

import { savannaLeg, legMap } from './savanna-legs.mjs?v=wildlife-4';

// Fore shin radius, behind-knee radius and paw width as multiples of the
// species' base leg radius. The last two columns are elbow and hock offsets
// in fractions of the leg's standing height.
const proportions = {
  lion:        [.53, .51, .71, .062, .102],
  jaguar:      [.59, .55, .78, .072, .116],
  snowleopard: [.59, .56, .91, .072, .128],
  arcticfox:   [.54, .49, .68, .071, .14],
  fennec:      [.45, .44, .62, .069, .16],
  redpanda:    [.65, .62, .76, .064, .11],
  polarbear:   [.59, .59, .71, .051, .067],
  grizzly:     [.63, .62, .71, .051, .068],
  capybara:    [.45, .44, .55, .061, .082],
  elephant:    [.75, .73, .84, .028, .034],
  reindeer:    [.38, .36, .57, .057, .105],
  elk:         [.34, .34, .51, .055, .094],
  yak:         [.41, .37, .45, .056, .094],
  bison:       [.39, .32, .44, .057, .092],
  camel:       [.39, .37, .65, .038, .061]
};

// Build feet directly in metres and flatten the sole where IK puts it on
// the ground. The hind feet of a capybara have one fewer toe. Front bear
// claws reach farther than the hind claws, especially on a grizzly.
function footGeometry(T, id, S, front, hoofed, width, height) {
  const pieces = [];
  const fur = pelts[id][3];
  const oval = (x,y,z,w,h,d,colour,angle=0) => {
    const geo=new T.SphereGeometry(1,10,7);
    geo.scale(w,h,d).rotateY(angle).translate(x,y,z);
    pieces.push([geo,colour]);
  };
  if (S.trunk) {
    const count = front ? 4 : 3;
    for(let i=0; i<count; i++) {
      const a = ((i+.5)/count-.5)*1.93;
      oval(.925*Math.sin(a),-.54,1.018*Math.cos(a),.182,.337,.062,'#b7aa94',a);
    }
  } else if (hoofed && id!=='camel') {
    // The horny wall widens downwards and slopes forward to the toe.
    for(const s of [-1,1]) {
      const geo=new T.CylinderGeometry(.7,1,1.73,16,6,false);
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++) {
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const flare=.5-y*.5;
        p.setXYZ(i,x*.475+s*(.39+flare*.116),y-.13,z*1.27+.42*flare);
      }
      geo.computeVertexNormals();
      pieces.push([geo,id==='reindeer'?'#42372e':'#302924']);
    }
    for(const s of [-1,1]) oval(s*.31,.85,-.76,.145,.27,.22,'#463a2d');
  } else {
    const bear = id==='grizzly'||id==='polarbear', camel=id==='camel';
    const digits = camel ? 2 : bear ? 5 : S.boxHead && !front ? 3 : 4;
    for(let i=0; i<digits; i++){
      const x=(i+.5)*2/digits-1;
      const z=(S.boxHead ? 1.045 : .798)-x*x*.43;
      const toeWidth=(camel?1.02:1.13)/digits;
      const length=camel?.875:S.boxHead?.811:.58;
      const toeColour=new T.Color(fur).multiplyScalar(.92-.105*Math.abs(x));
      oval(x*.95,-.27,z,toeWidth,.824,length,toeColour,.2*x);
      if(camel) oval(x,-.32,z+.75,.24,.31,.14,'#614536');
      if(bear || S.boxHead || id==='redpanda') {
        const reach=bear && front ? (id==='grizzly'?.368:.29) : .192;
        const claw=taperedCurve(T,[[x,-.36,z+length*.75],[x*1.04,-.39,z+length+.072],[x*1.063,-.936,z+length+reach]],
          .105,.006,5,5);
        pieces.push([claw,id==='grizzly'?'#a88c66':'#372c25']);
      }
    }
  }
  for(const [geo] of pieces) {
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++) p.setY(i,Math.max(-1,p.getY(i)));
    geo.scale(width,height,width);
  }
  return colouredForms(T,pieces);
}

// Cross sections are [distance down the leg, half width, forward depth,
// rear depth, sagittal offset]. Give a hind thigh a broad sweep into a
// forward stifle, and the back of its hock a distinct calcaneal point.
function crossSections(L, bh, thigh, shin, w, joint, distal, front, S, hasHooves, heavy, sole) {
  const a=joint.t, b=distal.t, knee=joint.z, wrist=distal.z;
  const elbow=shin*(S.trunk ? 1.11 : hasHooves ? 1.47 : 1.22);
  const hock=shin*(heavy ? 1 : hasHooves ? 1.18 : 1.03);
  const ankle=shin*(heavy ? .97 : hasHooves ? .81 : .92);
  const muscle=thigh*(front ? 1.42 : 1.47);
  const root=-bh*.72/L;
  const rows=[
    [root,0,0,0,0],
    [root*.7,thigh*.66,muscle*.56,muscle*.64,0],
    [-.018,thigh*.91,muscle*.94,muscle*.91,0],
    [a*.34,thigh,muscle,muscle,knee*.17],
    [a*.67,(thigh+elbow)*.54,muscle*.89,muscle*.75,knee*.52],
    [a,elbow,elbow*(front?1.34:1.27),elbow*(front?1.06:1.49),knee],
    [a+(b-a)*.34,shin*1.17,shin*1.18,shin*(heavy?1.13:front?1.28:1.57),knee*.62+wrist*.38],
    [a+(b-a)*.72,shin,shin*1.015,shin*1.12,knee*.23+wrist*.77],
    [b,hock,hock,hock*(front||heavy?1:1.2),wrist]
  ];
  if (hasHooves) {
    // Slim cannon, raised fetlock, then the diagonally sloping pastern.
    rows.push(
      [b+(1-b)*.29,ankle,ankle,ankle*1.12,wrist*.74],
      [b+(1-b)*.62,ankle*.95,ankle*.95,ankle*1.04,wrist*.45-.017*L],
      [.893,shin*1.04,shin,shin*1.18,-.022*L],
      [1-.47*sole,w*.67,w*.63,w*.68,-.13*w],
      [1+.17*sole,w*.55,w*.55,w*.51,0]);
  } else {
    // Continue the skin over the top of the foot to the flat sole. The
    // rounded toes, toenails and claws are attached to the same foot bone.
    const heel=heavy?1.008:.825;
    rows.push(
      [b+(1-b)*.29,ankle,ankle,ankle*1.08,wrist*.74],
      [1-sole*1.17,ankle,ankle,ankle*1.03,wrist*.32],
      [1-sole*.59,w*.855,w*(S.trunk?.91:.947),w*heel*.95,wrist*.1],
      [1+sole*.26,w*.981,w*1.03,w*heel,0],
      [1+sole*.81,w*.948,w*.998,w*heel*.934,0],
      [1+sole,w*.815,w*.866,w*heel*.82,0],
      [1+sole,0,0,0,0]);
  }
  return rows;
}

const legSides=16;

function legGeometry(T, rows, L, elbow, wrist, sole, grazer) {
  const positions=[], uv=[], indices=[], skinIndices=[], skinWeights=[];
  const sides=legSides, rings=3*(rows.length-1);
  // Evaluate all five coordinates with the same spline parameter so the
  // positions, weights and texture coordinates travel together.
  const sample=(i,t,k)=>{
    const lo=rows[Math.max(0,i-1)][k], a=rows[i][k], b=rows[i+1][k];
    const hi=rows[Math.min(rows.length-1,i+2)][k];
    if(k===0 && i>rows.length-5)return a+(b-a)*t;
    return a + .5*t*(b-lo + t*(2*lo-5*a+4*b-hi + t*(3*(a-b)+hi-lo)));
  };
  for(let n=0;n<=rings;n++) {
    const i=Math.min(rows.length-2,Math.floor(n/3)), t=n/3-i;
    const [d,w,f,r,offset]=[0,1,2,3,4].map(k=>sample(i,t,k));
    const blend=(mid,rad)=>T.MathUtils.smoothstep(d,mid-rad,mid+rad);
    const arm=grazer?blend(.169,.211):blend(.123,.228), shank=blend(elbow,.136), leg=blend(wrist,.103);
    const pad=blend(1-sole*.92,sole*.79);
    for(let j=0;j<=sides;j++) {
      const a=Math.PI*2*j/sides, z=-Math.cos(a);
      positions.push(Math.sin(a)*Math.max(w,.0001),-L*d,offset+z*Math.max(z>0?f:r,.0001));
      uv.push((d-rows[0][0])/(rows.at(-1)[0]-rows[0][0]),j/sides);
      if (d<.5) {
        skinIndices.push(0,1,2,3);
        skinWeights.push(1-arm,arm-shank,shank-leg,leg);
      } else {
        skinIndices.push(1,2,3,4);
        skinWeights.push(1-shank,shank-leg,leg-pad,pad);
      }
      if(n<rings && j<sides) {
        const a=n*(sides+1)+j,b=a+sides+1;
        indices.push(a,a+1,b,a+1,b+1,b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndices,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeights,4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const normals=geo.attributes.normal, v=new T.Vector3(), u=new T.Vector3();
  for(let i=0;i<=rings;i++){
    const a=i*(sides+1),b=a+sides;
    v.fromBufferAttribute(normals,a).add(u.fromBufferAttribute(normals,b)).normalize();
    normals.setXYZ(a,v.x,v.y,v.z);normals.setXYZ(b,v.x,v.y,v.z);
  }
  return geo;
}

// Bin the outward-facing torso triangles by height once per species. Each
// limb ring samples just that strip instead of raycasting the entire body.
function flankSampler(T,body,bh) {
  const {position:p,normal:n,uv}=body.geometry.attributes;
  const index=body.geometry.index;
  const count=index ? index.count : p.count;
  const bins=Array.from({length:32},()=>[]);
  const bin=y=>Math.max(0,Math.min(31,Math.floor(16+y*14/bh)));
  for(let i=0;i<count;i+=3) {
    const a=index?index.getX(i):i, b=index?index.getX(i+1):i+1, c=index?index.getX(i+2):i+2;
    const y=p.getY(a), z=p.getZ(a);
    const by=p.getY(b)-y,bz=p.getZ(b)-z,cy=p.getY(c)-y,cz=p.getZ(c)-z;
    const area=by*cz-bz*cy;
    if(area<=0) continue;
    const face={a,b,c,y,z,by,bz,cy,cz,area};
    const last=bin(y+Math.max(0,by,cy));
    for(let row=bin(y+Math.min(0,by,cy));row<=last;row++) bins[row].push(face);
  }
  const normal=new T.Vector3();
  return (y,z)=>{
    y-=body.position.y;
    z-=body.position.z;
    for(const f of bins[bin(y)]) {
      const dy=y-f.y,dz=z-f.z;
      const v=(dy*f.cz-dz*f.cy)/f.area;
      if(v<0||v>1) continue;
      const w=(dz*f.by-dy*f.bz)/f.area, u=1-v-w;
      if(w<0||u<0) continue;
      const sample=(attr,k)=>u*attr.getComponent(f.a,k)+v*attr.getComponent(f.b,k)+w*attr.getComponent(f.c,k);
      normal.set(sample(n,0),sample(n,1),sample(n,2)).normalize();
      return {normal,x:sample(p,0),u:sample(uv,0),v:sample(uv,1)};
    }
  };
}

// At the top of a limb, project the flank colour across the shoulder or
// haunch. Sample the body once in the bind pose so the coat travels with
// the leg. Left/right limbs share geometry, as the torso atlas is mirrored.
function projectCoat(T,geometry,flank,top,z,x,bh,thigh,grazer) {
  const {position,normal,uv}=geometry.attributes;
  const atlas=[], n=new T.Vector3(), target=new T.Vector3();
  const smooth=T.MathUtils.smoothstep;
  for(let i=0;i<position.count;i++) {
    const y=position.getY(i)+top;
    if(y>top-bh) {
      const hit=flank(y,position.getZ(i)+z);
      if(hit) {
        const cut=z>0?.6-.23*position.getZ(i)/bh:.39+.15*position.getZ(i)/bh;
        const amt=grazer?smooth(y,top-bh*(cut+.11),top-bh*(cut-.04))*smooth(hit.normal.x,.24,.46)
          :smooth(y,top-bh*.9,top-bh*.32)*smooth(hit.normal.x,.15,.62);
        const distance=Math.abs(position.getX(i))+x-hit.x;
        const soft=amt*(1-smooth(distance,0,thigh*.51));
        target.copy(hit.normal);
        target.x*=Math.sign(position.getX(i));
        n.fromBufferAttribute(normal,i).lerp(target,.67*soft).normalize();
        normal.setXYZ(i,n.x,n.y,n.z);
        atlas.push(hit.u,hit.v,amt);
        continue;
      }
    }
    // Keep a missing sample from pulling unrelated UVs across the coat.
    const prev=i-legSides-1;
    if(grazer&&prev>=0)atlas.push(atlas[prev*3],atlas[prev*3+1],0);
    else atlas.push(uv.getX(i),uv.getY(i),0);
  }
  geometry.setAttribute('flank',new T.Float32BufferAttribute(atlas,3));
}

function limbMaterial(skin,map) {
  const material=skin.clone();
  const grazer=map!==skin.map;
  material.map=map;
  material.customProgramCacheKey=()=>grazer?'grazer-legs':'animal-legs';
  material.onBeforeCompile=shader=>{
    if(grazer)shader.uniforms.bodyMap={value:skin.map};
    shader.vertexShader='attribute vec3 flank; varying vec3 vFlank;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvFlank = flank;');
    const uniform=grazer?'uniform sampler2D bodyMap;':'';
    shader.fragmentShader=uniform+'varying vec3 vFlank;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec4 markings = texture2D(map, vMapUv);
        vec4 flankMarkings = texture2D(${grazer?'bodyMap':'map'}, vFlank.xy);
        diffuseColor *= mix(markings, flankMarkings, ${grazer?'smoothstep(.27,.73,vFlank.z)':'vFlank.z'});
      `);
  };
  return material;
}

function standardLeg(T,id,S,bodyY,bw,bh,bl,front,hoofed) {
  const [fore,hind,paw,bend,heel]=proportions[id];
  const width=S.legs*paw;
  const heavy=S.trunk||id==='grizzly'||id==='polarbear'||S.boxHead;
  const hasHooves=hoofed && id!=='camel';
  const sign=front ? 1 : -1;
  const footH=width*(S.trunk?.47:hasHooves?.74:.528);
  const top=bodyY+sign*(S.slope||0)*bl*.378;
  const L=top-footH;
  const elbow={t:front?.35:.39,z:L*(front?-bend:bend*1.29)};
  const wrist={t:hoofed?.61:heavy?.647:front?.745:.661,z:L*(front?bend*.12:-heel)};
  const wide=id==='bison' && front;
  const thigh=Math.max(S.legs*(front?.96:1.12),bw*(wide?.51:front?.39:.435));
  const shin=S.legs*(front?fore:hind);
  const rows=crossSections(L,bh,thigh,shin,width,elbow,wrist,front,S,hasHooves,heavy,footH/L);
  const feet=footGeometry(T,id,S,front,hoofed,width,footH);
  const z=sign*bl*(front?.57:.605);
  const flex=S.trunk?.023:heavy?.052:hoofed?.087:.111;
  return {x:bw-thigh*.937,top,z,footH,rows,feet,flex,elbow,wrist,thigh};
}

export function makeLegs(T,id,S,skin,body,bodyY,bw,bh,bl,hoofed) {
  const grazer=id==='zebra'||id==='giraffe';
  const coat=limbMaterial(skin,grazer?legMap(T,id,skin.map.image):skin.map), flank=flankSampler(T,body,bh);
  const footMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.81});
  const legs=[];
  for(const front of [true,false]) {
    const {x,top,z,footH,rows,feet,flex,elbow,wrist,thigh=bw-x}=grazer?
      savannaLeg(T,id,front):standardLeg(T,id,S,bodyY,bw,bh,bl,front,hoofed);
    const L=top-footH;
    const geometry=legGeometry(T,rows,L,elbow.t,wrist.t,footH/L,grazer);
    if(grazer) {
      const {uv,position}=geometry.attributes;
      for(let i=0;i<uv.count;i++)uv.setXY(i,-position.getY(i)/L,(front?.996:.496)-uv.getY(i)*.492);
    } else limbUV(geometry,id,front);
    projectCoat(T,geometry,flank,top,z,x,bh,thigh,grazer);
    for(const side of [-1,1]){
      const mesh=new T.SkinnedMesh(geometry,coat);
      mesh.position.set(side*x,top,z);
      mesh.castShadow=true;
      const [anchor,upper,shank,lower]=['root','upper','shank','lower'].map(name=>{
        const bone=new T.Bone();bone.name=name;return bone;
      });
      const foot=new T.Bone();
      const digits=new T.Mesh(feet,footMaterial);
      digits.castShadow=true;
      foot.add(digits);
      mesh.add(anchor,upper,shank,lower,foot);
      legs.push({
        hip:mesh.position.clone(),upper,lower,foot,front,footH,pace:id==='camel',grazer,long:id==='giraffe',
        length:L,upperLength:Math.hypot(elbow.t*L,elbow.z),
        middleLength:Math.hypot((wrist.t-elbow.t)*L,wrist.z-elbow.z),
        lowerLength:Math.hypot((1-wrist.t)*L,wrist.z),
        heel:wrist.z,flex
      });
    }
  }
  return legs;
}
