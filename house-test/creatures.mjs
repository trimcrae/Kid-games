import {christmasWeek} from './christmas-week.mjs';
import * as THREE from './vendor/three.module.min.js';

// Live, code-built counterparts of the seven Blender species. No generated pictures, downloads, or remote model dependencies.
// Every pet in the house — yours, the family's and the neighbours' — is drawn
// at this scale. At 1.0 a hatched Craepet's head stood 0.89 m tall, above the
// 0.80 m dining table and level with the chair backs, which made the real-size
// rooms read as a doll's house. At 0.6 the head is ~0.53 m: above a 0.52 m
// chair seat, below the table, like a big friendly dog. Shapes, eggs and
// petpets keep their proportions to each other.
export const PET_SCALE=.6;
const sphere=new THREE.SphereGeometry(1,16,12);
const roundSphere=new THREE.SphereGeometry(1,24,16);
const smallSphere=new THREE.SphereGeometry(1,8,6);
const cone=new THREE.ConeGeometry(1,1,12);
// Half a ring: a smile, a sleeping eye (turned over) or a happy ^ eye.
const arc=new THREE.TorusGeometry(1,.22,6,14,Math.PI);
// Bevelled profiles give thin wings, leaves and webbed toes an actual edge.
// They remain part of the same skinned mesh; there are no extra draw calls.
function profile(points,depth=.024,bevel=.008){
  const shape=new THREE.Shape();shape.moveTo(...points[0]);
  for(const p of points.slice(1))p.length===6?shape.bezierCurveTo(...p):shape.lineTo(...p);
  shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:8,steps:1});
  g.translate(0,0,-depth/2);return g;
}
const dragonWing=profile([[0,0],[.10,.17,.29,.20,.40,.16],[.36,.11,.36,.04,.41,.015],
  [.32,.02,.28,-.005,.28,-.07],[.22,-.025,.17,-.06,.14,-.13],[.13,-.04,.08,-.01,0,-.03]]);
const spriteWing=profile([[0,0],[.12,.21,.30,.20,.40,.10],[.41,.04,.30,-.02,.18,-.015],
  [.35,-.07,.35,-.13,.26,-.14],[.13,-.15,.045,-.09,0,-.015]],.018,.006);
const leaf=profile([[0,0],[.30,.36,.77,.36,1,0],[.76,-.34,.30,-.34,0,0]],.20,.04);
const webFoot=profile([[-.23,-.60],[-.40,-.57,-.61,.17,-.87,.52],[-.46,.32,-.38,.53,-.27,.90],
  [-.09,.66,.11,.66,.33,.90],[.38,.53,.54,.41,.87,.64],[.57,.24,.34,-.57,.16,-.6]],.25,.016);
webFoot.rotateX(Math.PI/2);
const starPoints=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.45:1;starPoints.push([Math.cos(a)*r,Math.sin(a)*r]);}
const star=profile(starPoints,.22,.04);
// Sculpt the broad volumes in unit space so every skin, tint and pose shares
// the same silhouette. Taper the shoulders into the neck and keep those
// heavy cheeks just below the eyes. The back of the head is visible in play.
function sculpt(source,warp){
  const shape=source.clone(),p=shape.attributes.position;
  for(let i=0;i<p.count;i++)p.setXYZ(i,...warp(p.getX(i),p.getY(i),p.getZ(i)));
  shape.computeVertexNormals();
  return shape;
}
// Anatomical sections in thousandths of a creature unit, from sole to crown.
// Each station specifies height, half width, front, back and optionally a
// lateral offset. Interpolation keeps the profile continuous at the muzzle,
// neck, elbows and hocks. Both sides of an animal share the same source mesh.
const sculptCache=new Map();
const smooth=THREE.MathUtils.smoothstep;
function loft(key,rows,{sides=24,steps=2,brush=0,paint,warp}={}){
  if(sculptCache.has(key))return sculptCache.get(key);
  const positions=[],tones=[],uv=[],triangles=[];
  const last=(rows.length-1)*steps;
  for(let i=0;i<=last;i++){
    const j=Math.min(rows.length-2,Math.floor(i/steps)),t=i/steps-j;
    function sample(k){
      const a=rows[Math.max(0,j-1)][k]||0,b=rows[j][k]||0,c=rows[j+1][k]||0,d=rows[Math.min(rows.length-1,j+2)][k]||0;
      return (b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))))*.001;
    }
    const y=sample(0),w=sample(1),f=sample(2),b=sample(3),l=sample(4);
    for(let k=0;k<sides;k++){
      const a=2*Math.PI*(k/sides-.5),u=Math.sin(a),v=Math.cos(a);
      const p=[w*u+l,y,(f+b)*.5+(f-b)*.5*v];
      if(warp)warp(p,u,v);
      positions.push(...p);
      tones.push(...(paint?paint(...p,u,v):[0,1]));
      uv.push(k/sides,i/last);
      if(i){
        const m=(i-1)*sides+k,n=(i-1)*sides+(k+1)%sides;
        triangles.push(m,n,m+sides,n,n+sides,m+sides);
      }
    }
  }
  // Close the tiny final rings. A shared pole avoids coincident vertices
  // with indeterminate normals at tips.
  for(const edge of [0,last]){
    const n=positions.length/3,row=rows[edge?rows.length-1:0],o=edge*sides;
    positions.push((row[4]||0)*.001,row[0]*.001,(row[2]+row[3])*.0005);
    tones.push(tones[o*2],tones[o*2+1]);uv.push(.5,edge?1:0);
    for(let k=0;k<sides;k++){
      const m=o+k,q=o+(k+1)%sides;
      if(edge)triangles.push(n,m,q);else triangles.push(n,q,m);
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  shape.setIndex(triangles);shape.computeVertexNormals();
  if(brush){
    // Combed tufts grow from the surface itself. Use the nearby coat's
    // pigment, UVs and normals, including on the back of the head. Small
    // triangular locks break up the outline without an extra draw pass.
    let seed=8231;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const normals=Array.from(shape.attributes.normal.array);
    const v0=new THREE.Vector3(),v1=v0.clone(),v2=v0.clone(),n=v0.clone(),across=v0.clone();
    for(let i=sides;i<(last-1)*sides;i++){
      const x=positions[3*i],y=positions[3*i+1],z=positions[3*i+2];
      const length=brush(x,y,z);
      if(!length)continue;
      const j=i%sides===sides-1?i+1-sides:i+1;
      v0.fromArray(positions,i*3);
      v1.fromArray(positions,j*3).sub(v0);
      v2.fromArray(positions,(i+sides)*3).sub(v0);
      n.fromArray(normals,i*3);
      across.copy(v1).normalize();
      for(let k=0;k<2;k++){
        const size=length*(.56+.7*random()),span=size*(.092+.19*random());
        const root=v0.clone().addScaledVector(v1,(k+random())*.5).addScaledVector(v2,random()).addScaledVector(n,-.002);
        const tip=root.clone().addScaledVector(n,size*.58).addScaledVector(across,(random()-.5)*size*.43);
        tip.y-=size;tip.z-=.21*size;
        const start=positions.length/3;
        for(const point of [root.clone().addScaledVector(across,span),root.clone().addScaledVector(across,-span),tip]){
          positions.push(point.x,point.y,point.z);
          normals.push(n.x,n.y,n.z);uv.push(uv[2*i],uv[2*i+1]);
          tones.push(tones[2*i],tones[2*i+1]*(point===tip?1.18:.87));
        }
        triangles.push(start,start+1,start+2,start+2,start+1,start);
      }
    }
    shape.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    shape.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    shape.setIndex(triangles);
  }
  shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  shape.setAttribute('marking',new THREE.Float32BufferAttribute(tones,2));
  sculptCache.set(key,shape);
  return shape;
}

// Face profiles meet the moving eyes at the broad cheekbone station.
// The muzzle is pulled forwards only near the centre line. That leaves a
// shallow indentation under the brow and a clear jawline in side view.
const profiles={
  blorb:{
    head:[[491,14,146,123],[505,102,214,-71],[556,187,252,-131],[605,224,264,-162],[659,231,219,-181],[713,225,211,-178],[776,203,194,-144],[844,137,139,-102],[877,10,52,28]],
    chest:[[102,20,47,-84],[133,141,153,-155],[224,213,194,-207],[323,208,203,-196],[433,216,172,-165],[483,177,143,-140],[554,129,139,-105],[608,15,66,32]],
    eyes:[104,688,184],nose:[605,264],arms:1.07
  },
  snorbit:{
    head:[[486,10,176,133],[524,119,237,-39],[578,198,258,-123],[636,213,238,-165],[696,194,215,-174],[757,173,193,-164],[837,140,126,-122],[874,18,42,0]],
    chest:[[89,15,53,-93],[125,175,142,-186],[209,217,174,-218],[318,186,192,-193],[408,174,152,-156],[519,112,141,-94],[581,20,58,14]],
    eyes:[111,696,180],nose:[598,256],arms:.948
  },
  puddlepop:{
    head:[[490,9,132,72],[521,117,208,-44],[563,193,240,-109],[599,216,251,-144],[661,214,229,-172],[738,194,199,-167],[820,142,147,-111],[879,17,70,28]],
    chest:[[103,23,63,-87],[125,134,116,-156],[203,195,163,-201],[304,177,184,-164],[399,179,163,-136],[479,166,141,-125],[559,114,119,-88],[601,13,69,17]],
    eyes:[102,694,193],nose:[603,251],arms:.96
  },
  flarn:{
    head:[[493,18,108,80],[518,103,226,-26],[561,163,267,-133],[607,193,272,-168],[667,212,229,-183],[732,204,208,-165],[796,173,169,-125],[844,89,86,-68],[858,9,38,11]],
    chest:[[93,23,70,-56],[127,123,128,-143],[216,173,176,-173],[307,164,181,-149],[421,192,194,-157],[479,166,161,-139],[552,103,121,-86],[618,47,94,-16]],
    eyes:[106,704,177],nose:[615,266],arms:.84
  },
  twiggle:{
    head:[[482,9,195,145],[514,75,236,-34],[562,126,258,-99],[601,159,263,-133],[686,188,209,-153],[724,184,198,-159],[785,167,179,-136],[846,121,124,-96],[879,8,34,18]],
    chest:[[145,27,38,-76],[173,112,119,-128],[259,147,141,-147],[345,153,152,-148],[438,169,146,-129],[492,128,119,-93],[566,89,133,-49],[632,12,93,42]],
    eyes:[104,710,171],nose:[590,262],arms:.67
  },
  glimmr:{
    head:[[475,8,151,120],[514,97,209,-33],[585,171,229,-106],[647,207,215,-151],[696,218,214,-154],[755,196,195,-126],[818,146,132,-88],[875,66,52,-41],[926,6,24,3,31]],
    chest:[[-8,3,12,0,171],[48,61,42,-54,101],[158,103,86,-126,8],[251,140,127,-143,-23],[354,154,161,-149],[457,149,138,-144],[556,98,127,-66],[597,18,87,46]],
    eyes:[96,689,190],nose:[596,228],arms:.62
  },
  zibbit:{
    head:[[469,11,108,19],[508,177,188,-84],[578,261,234,-159],[633,281,252,-184],[703,265,231,-179],[765,204,177,-137],[807,57,107,-52],[821,8,21,-3]],
    chest:[[92,22,65,-66],[127,155,151,-144],[201,217,167,-191],[265,197,192,-164],[399,183,195,-145],[487,207,174,-154],[562,125,97,-93],[588,25,54,-15]],
    eyes:[139,816,193],nose:[644,252],arms:.77
  },
  craepet:{
    head:[[496,11,117,81],[511,114,191,-46],[554,176,232,-115],[603,208,246,-152],[683,213,224,-174],[758,197,196,-143],[836,134,133,-119],[881,23,54,28]],
    chest:[[93,21,33,-72],[147,151,141,-169],[243,192,184,-187],[381,189,182,-181],[459,181,164,-128],[539,109,128,-79],[588,33,65,18]],
    eyes:[97,685,201],nose:[602,246],arms:.977
  }
};
function sculpture(species,sliding){
  const kind=sliding?'snail':Object.hasOwn(profiles,species)?species:'craepet',form=profiles[kind]||profiles.craepet;
  const [eyeX,eyeY,eyeZ]=form.eyes.map(v=>v*.001);
  const skin=kind==='flarn'||kind==='zibbit'||kind==='snail';
  const head=loft(kind+' face',form.head,{
    sides:40,steps:3,
    brush:skin?0:(x,y,z)=>z<.07||Math.abs(x)>.158?(.013+.018*Math.exp(-(((y-.59)/.07)**2))):0,
    warp(p,u,v){
      const [x,y]=p;
      if(v>0){
        const snout=Math.exp(-(((y-.584)/.071)**2));
        const dx=Math.abs(x)-eyeX,dy=y-eyeY;
        const eyeZone=1-smooth(Math.hypot(dx,dy),.039,.081);
        p[2]-=(kind==='zibbit'?0:.056)*snout*u*u*v;
        if(kind!=='zibbit'){
          const socket=eyeZ-dx*Math.tan(eyeTilt(kind))-.012+.24*dy+3.65*(dx*dx+dy*dy);
          p[2]=THREE.MathUtils.lerp(p[2],socket,eyeZone);
        }
        p[1]+=.021*snout*u*u;
      }
    },
    paint(x,y,z,u,v){
      const socket=Math.exp(-(((Math.abs(x)-eyeX)/.072)**2+((y-eyeY)/.064)**2));
      const chin=1-smooth(y,.52,.62);
      const muzzle=1-smooth(Math.hypot(x*6.8,(y-.565)*12),.52,.87);
      const blaze=kind==='twiggle'?1-smooth(Math.abs(x),.011,.046):0;
      const cheek=kind==='puddlepop'?.95*smooth(Math.abs(u),.54,.88)*(1-smooth(y,.576,.672)):0;
      return [Math.max(chin*.65,cheek,Math.max(muzzle,blaze)*smooth(v,.37,.86)),(.84+.15*v)*(1-.56*socket*smooth(v,.3,.7))];
    }
  });
  const chest=loft(kind+' chest',form.chest,{
    sides:32,steps:kind==='twiggle'?5:3,brush:skin?0:(x,y,z)=>y>.19&&y<.47?(z>0?.036:.023):0,
    paint(x,y,z,u,v){
      const bib=smooth(v,.62+.04*Math.sin(21*y),.81+.04*Math.sin(21*y))*smooth(y,.125,.205);
      const underChin=1-.52*smooth(y,.37,.53);
      const scales=kind==='flarn'?.89+.11*Math.cos(y*127+u*u*3):1;
      const spot=kind==='twiggle'&&v<0?1-smooth(Math.hypot(Math.sin(36*x+2*y),Math.sin(41*y-6*Math.abs(x))),.12,.79):0;
      const flecks=kind==='zibbit'&&v<0?.65*smooth(Math.cos(56*y)*Math.cos(58*x+23*y),.6,.92):0;
      return [Math.max(spot,bib,flecks),underChin*(.83+.13*Math.abs(v))*scales];
    }
  });
  return {form,head,chest,kind};
}

const kittenEar=sculpt(roundSphere,(x,y,z)=>{
  const t=(1-y)*.5;
  return [x*(.26+1.29*t),y,z*(.31+1.21*t)-.32*(1-t)**2];
});
const rabbitEar=sculpt(roundSphere,(x,y,z)=>[x*(1+.23*y),y,z-.44*y*y]);
const eggShell=sculpt(roundSphere,(x,y,z)=>[x*(1-.12*y),y,z*(1-.12*y)]);
// Two offset loops for the folds of the scarf, plus two trailing ends.
// They are shared source geometry like the paws, never separate draws.
const scarfLoop=new THREE.TorusGeometry(1,.18,8,24);
const fringe=new THREE.CylinderGeometry(1,1,1,12);
const shared=new Set([scarfLoop,fringe,sphere,roundSphere,smallSphere,cone,arc,dragonWing,spriteWing,leaf,webFoot,star]);
function taperedTube(points,radius=.035,tip=.55){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(curve,Math.max(12,points.length*2),radius,8,false);
  const p=g.attributes.position,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){const t=u.getX(i),c=curve.getPointAt(t),k=1-(1-tip)*t;
    p.setXYZ(i,c.x+(p.getX(i)-c.x)*k,c.y+(p.getY(i)-c.y)*k,c.z+(p.getZ(i)-c.z)*k);}
  g.computeVertexNormals();return g;
}

// ---------------------------------------------------------------------------
// Rig. Each creature is one skinned mesh on a small skeleton, plus its
// contact shadow: two draw calls instead of the ~20 separate spheres it used
// to be, and every part can still move on its own —
// a head that looks round, eyes that blink or close, ears that droop, feet
// that step. Sculpted profiles stay within each species' established size
// envelope, so the pets still fit the same furniture and doorways.
// ---------------------------------------------------------------------------
const BONES=[
  // name, parent, rest position (creature units, feet at 0)
  ['root',null,[0,0,0]],['body','root',[0,0,0]],['torso','body',[0,0,0]],['head','body',[0,.50,.02]],
  ['earL','head',[-.14,.79,0]],['earR','head',[.14,.79,0]],
  ['eyes','head',[0,.70,.24]],['sleepEyes','head',[0,.695,.25]],['happyEyes','head',[0,.69,.25]],
  ['mouth','head',[0,.556,.22]],['mouthOpen','head',[0,.542,.218]],
  ['armL','body',[-.24,.46,.015]],['armR','body',[.24,.46,.015]],
  ['tail','body',[0,.27,-.14]],['wingL','body',[-.091,.439,-.105]],['wingR','body',[.091,.439,-.105]],
  ['legL','root',[-.16,.12,.07]],['legR','root',[.16,.12,.07]],
];
const boneIndex=Object.fromEntries(BONES.map((b,i)=>[b[0],i]));
// The house cats stand on four legs, so their skeleton has the same bones in
// the same order (the animation only knows the names) at a cat's rest
// positions: the head out in front, shoulders (the 'leg' bones, which step)
// and hips (the 'arm' bones, which swing) at either end of a long body, the
// tail out behind. Creature units; PET_SCALE makes a cat ~28 cm at the
// shoulder, a little smaller than the family's pets.
const CAT_BONES=[
  ['root',null,[0,0,0]],['body','root',[0,0,0]],['torso','body',[0,0,0]],['head','body',[0,.42,.24]],
  ['earL','head',[-.08,.58,.26]],['earR','head',[.08,.58,.26]],
  ['eyes','head',[0,.505,.41]],['sleepEyes','head',[0,.505,.415]],['happyEyes','head',[0,.50,.415]],
  ['mouth','head',[0,.42,.45]],['mouthOpen','head',[0,.41,.44]],
  ['armL','body',[-.09,.32,-.20]],['armR','body',[.09,.32,-.20]],
  ['tail','body',[0,.36,-.30]],['wingL','body',[-.1,.4,-.2]],['wingR','body',[.1,.4,-.2]],
  ['legL','root',[-.075,.30,.16]],['legR','root',[.075,.30,.16]],
];
function makeSkeleton(layout=BONES){
  const bones=layout.map(([name])=>{const b=new THREE.Bone();b.name=name;return b;});
  layout.forEach(([name,parent,pos],i)=>{
    const b=bones[i];
    if(parent){const p=layout[boneIndex[parent]][2];b.position.set(pos[0]-p[0],pos[1]-p[1],pos[2]-p[2]);bones[boneIndex[parent]].add(b);}
  });
  bones.forEach(b=>{b.userData.rest=b.position.clone();b.rotation.order='YXZ';});
  return bones;
}

// Merge parts (already placed in creature space) into one skinned geometry.
const _v=new THREE.Vector3(),_n=new THREE.Vector3(),_nm=new THREE.Matrix3();
function mergeParts(parts,{surface=false}={}){
  let verts=0,indices=0;
  for(const p of parts){verts+=p.geo.attributes.position.count;indices+=p.geo.index?.count??p.geo.attributes.position.count;}
  const pos=new Float32Array(verts*3),nor=new Float32Array(verts*3),uv=new Float32Array(verts*2),col=new Float32Array(verts*3);
  const skinIndex=new Uint16Array(verts*4),skinWeight=new Float32Array(verts*4),surf=surface?new Float32Array(verts*3):null;
  const index=new Uint32Array(indices);
  let v=0,ix=0;
  for(const p of parts){
    const g=p.geo,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;_nm.getNormalMatrix(p.matrix);
    const count=g.index?.count??P.count;
    // Mirrored leaves and wings share a mesh with the originals. Three can't
    // flip winding per part, so do it here or the left wing shows its inside.
    const mirror=p.matrix.determinant()<0;
    for(let i=0;i<count;i++){
      const j=mirror?i+2-i%3*2:i;
      index[ix++]=(g.index?g.index.array[j]:j)+v;
    }
    for(let i=0;i<P.count;i++,v++){
      _v.fromBufferAttribute(P,i).applyMatrix4(p.matrix);pos[v*3]=_v.x;pos[v*3+1]=_v.y;pos[v*3+2]=_v.z;
      _n.fromBufferAttribute(N,i).applyMatrix3(_nm).normalize();nor[v*3]=_n.x;nor[v*3+1]=_n.y;nor[v*3+2]=_n.z;
      if(U){uv[v*2]=U.getX(i);uv[v*2+1]=U.getY(i);}
      if(p.pattern&&U){const q=p.pattern,row=q[Math.min(q.length-1,Math.max(0,Math.floor((1-U.getY(i))*q.length)))],c=row[Math.min(row.length-1,Math.max(0,Math.floor(U.getX(i)*row.length)))];col.set([c.r,c.g,c.b],v*3);}
      else{col[v*3]=p.color.r;col[v*3+1]=p.color.g;col[v*3+2]=p.color.b;}
      // Fade at the tips of the paws and the lower rim of the iris. Store
      // pigments on the vertex, keeping the coat and its patterns in one draw.
      const mark=g.attributes.marking;
      if(mark){
        const amount=mark.getX(i),shade=mark.getY(i);
        col[v*3]=THREE.MathUtils.lerp(col[v*3],p.accent.r,amount)*shade;
        col[v*3+1]=THREE.MathUtils.lerp(col[v*3+1],p.accent.g,amount)*shade;
        col[v*3+2]=THREE.MathUtils.lerp(col[v*3+2],p.accent.b,amount)*shade;
      }
      if(p.tabby){
        // Dye the coat itself, including the nap behind both ears. The
        // taper keeps the stripes from forming a band around the muzzle.
        const y=p.tabby==='kitten'?(P.getY(i)-.656)/.224:(P.getY(i)-.483)/.128;
        const sx=P.getX(i)*(p.tabby==='kitten'?3.8:6.5);
        const sweep=(sx+.056*Math.sin(4*y))*17;
        const dark=1-.65*THREE.MathUtils.smoothstep(y,-.07,.54)
          *THREE.MathUtils.smoothstep(Math.cos(sweep),-.22,.67);
        for(let channel=0;channel<3;channel++)col[v*3+channel]*=dark;
      }
      if(p.tip){
        const t=THREE.MathUtils.smoothstep(-P.getY(i),.05,.83);
        col[v*3]+=(p.tip.r-col[v*3])*t;
        col[v*3+1]+=(p.tip.g-col[v*3+1])*t;
        col[v*3+2]+=(p.tip.b-col[v*3+2])*t;
      }
      skinIndex[v*4]=p.bone;skinWeight[v*4]=1;
      if(p.attachY){
        // The upper part of a limb belongs to the shoulder or hip, while
        // its lower half follows the paw. A rigid capsule left a visible gap
        // at the joint at the far end of each planted step.
        const f=clamp((_v.y-p.attachY[0])/(p.attachY[1]-p.attachY[0]),0,1);
        const shoulder=f*f*(3-2*f);
        skinIndex[v*4+1]=boneIndex.torso;skinWeight[v*4]=1-shoulder;skinWeight[v*4+1]=shoulder;
      }
      if(surf){surf[v*3]=p.rough;surf[v*3+1]=p.emit;surf[v*3+2]=p.fuzz;}
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndex,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(skinWeight,4));
  if(surf)geo.setAttribute('aSurf',new THREE.BufferAttribute(surf,3));
  geo.setIndex(new THREE.BufferAttribute(index,1));
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}

// Soft-real fur: clumps of fur and fine strands from
// procedural noise (darker roots between clumps, lighter tips, a slightly
// richer colour like the painted adoption art), the same clumps bumping the
// normal so light breaks up across the coat, a velvet sheen at grazing angles
// and a soft textured fringe at the silhouette instead
// of a vinyl highlight. Grime (a dirty pet) shows as mud specks, not a blur.
const FUR_NOISE=`
float cpH(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cpN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(cpH(i),cpH(i+vec3(1,0,0)),f.x),mix(cpH(i+vec3(0,1,0)),cpH(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(cpH(i+vec3(0,0,1)),cpH(i+vec3(1,0,1)),f.x),mix(cpH(i+vec3(0,1,1)),cpH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const FUR_FRAGMENT=`
  float furLike=FURLIKE;
  // Bend the nap away from the bridge of the nose. The position is
  // in rest space, so texture and skin stay together through every pose.
  vec3 flow=vFur;
  flow.x*=1.0+0.19*sin(flow.y*11.0);
  flow.z+=0.045*sin(flow.y*10.0+flow.x*6.0);
  vec3 clumpP=flow*vec3(28.0,12.0,29.0);
  float clump=cpN(clumpP);
  float strand=cpN(flow*vec3(204.0,26.0,204.0)+1.7*clump);
  strand=mix(strand,0.5,smoothstep(0.004,0.014,length(fwidth(vFur))));
  float fiber=mix(clump,strand,0.56);
  float baseLum=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
  vec3 furCol=diffuseColor.rgb*mix(mix(0.38,0.58,smoothstep(0.3,0.85,baseLum)),1.32,fiber);
  float furLum=dot(furCol,vec3(0.2126,0.7152,0.0722));
  furCol=max(mix(vec3(furLum),furCol,0.94),0.0);
  diffuseColor.rgb=mix(diffuseColor.rgb,furCol,furLike);
  // The pebbled skin of the dragon and frog has a much shorter grain.
  float skinGrain=(1.0-furLike)*smoothstep(0.71,0.76,vSurf.x);
  diffuseColor.rgb*=1.0+skinGrain*(clump-0.5)*0.22;
  float speck=step(0.84,cpH(floor(vFur*34.0)))*step(0.35,clump);
  float mudSurface=max(furLike,step(0.4,vSurf.x)*(1.0-step(0.875,vSurf.x)));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.86,0.8,0.72),uGrime*0.6*mudSurface);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.26,0.19,0.13),uGrime*speck*0.85*mudSurface);`;
const FUR_NORMAL=`
  {float d=0.35;vec3 g=vec3(cpN(clumpP+vec3(d,0.0,0.0)),cpN(clumpP+vec3(0.0,d,0.0)),cpN(clumpP+vec3(0.0,0.0,d)))-clump;
   normal=normalize(normal-(mat3(viewMatrix)*g)*(0.45*furLike+0.15*skinGrain));}`;
// One coat material for every creature: a MeshStandard shader with the fur
// added in onBeforeCompile, identical source and defines for all of them, so
// the whole cast shares a single GPU program (quick to compile at load; the
// old MeshPhysical sheen took three heavier programs). Per-part surface
// (roughness, glow, how furry) rides in a vertex attribute; the velvet sheen
// is an explicit grazing-angle term that follows the light the coat receives.
const COAT_KEY='craepet-coat-4';
function coatCompile(shader){
  Object.assign(shader.uniforms,this.userData.uniforms);
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec3 vFur;\nattribute vec3 aSurf;\nvarying vec3 vSurf;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvFur=position;\nvSurf=aSurf;');
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nvarying vec3 vFur;\nvarying vec3 vSurf;\nuniform float uRim;\nuniform float uGrime;\nuniform vec3 uSheen;'+FUR_NOISE)
    .replace('#include <color_fragment>','#include <color_fragment>'+FUR_FRAGMENT.replace('FURLIKE','vSurf.z'))
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vSurf.x;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+FUR_NORMAL)
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vSurf.y;')
    .replace('#include <opaque_fragment>',`float furF=pow(1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0),2.2);
  float coatLit=dot(totalDiffuse,vec3(0.3333))/max(dot(diffuseColor.rgb,vec3(0.3333)),0.05);
  outgoingLight*=1.0-0.28*furF*(1.0-fiber)*furLike;
  outgoingLight-=totalSpecular*0.91*furLike;
  outgoingLight+=uSheen*pow(furF,1.4)*coatLit*0.23*furLike;
  outgoingLight+=mix(diffuseColor.rgb,vec3(1.0),0.25)*uRim*furF*furLike*(0.6+0.4*strand);
#include <opaque_fragment>`);
}
function creatureMaterial(sheenColor='#ffffff'){
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
  material.userData.uniforms={uRim:{value:.1},uGrime:{value:0},uSheen:{value:new THREE.Color(sheenColor).lerp(new THREE.Color('#ffffff'),.35).multiplyScalar(.85)}};
  material.onBeforeCompile=coatCompile;
  material.customProgramCacheKey=()=>COAT_KEY;
  return material;
}// A soft contact shadow: a warm dark core under the feet fading out past the
// body, so the pet reads as standing on oak, tile, carpet or lawn. One shared
// texture, built from numbers (it also works outside a browser, in tests).
let shadowTexture=null;
function contactShadowTexture(){
  if(shadowTexture)return shadowTexture;
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot(x+.5-size/2,y+.5-size/2)/(size/2);
    const a=Math.max(0,.5*Math.pow(Math.max(0,1-r),1.6)+.5*Math.exp(-Math.pow(r/.42,2))*(r<1?1:0));
    data.set([34,24,18,Math.round(Math.min(1,a)*255)],(y*size+x)*4);
  }
  shadowTexture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  shadowTexture.magFilter=shadowTexture.minFilter=THREE.LinearFilter;shadowTexture.colorSpace=THREE.SRGBColorSpace;
  shadowTexture.needsUpdate=true;shadowTexture.userData.shared=true;
  return shadowTexture;
}
const SHADOW_OPACITY=.78;
function contactShadow(width=.74,depth=.64){
  const geometry=new THREE.PlaneGeometry(width,depth);geometry.rotateX(-Math.PI/2);geometry.translate(0,.006,0);
  // The shadow is decoration on the floor, not part of the body: it keeps the
  // old 0.28 m disc's bounds so every measured pet size stays the same.
  geometry.boundingBox=new THREE.Box3(new THREE.Vector3(-.28,.012,-.28),new THREE.Vector3(.28,.012,.28));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:SHADOW_OPACITY,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));
  mesh.name='contact shadow';mesh.renderOrder=-1;
  return mesh;
}

// A worn item the same colour as the fur disappears (a blue scarf on a blue
// pet). Nudge its lightness until it reads against the body.
function readable(hex,body){
  const c=new THREE.Color(hex),b=new THREE.Color(body);
  const l=v=>.2126*v.r+.7152*v.g+.0722*v.b;
  if(Math.abs(l(c)-l(b))>.08||Math.hypot(c.r-b.r,c.g-b.g,c.b-b.b)>.25)return c;
  const hsl={};c.getHSL(hsl);c.setHSL(hsl.h,hsl.s,l(b)>.3?Math.max(0,hsl.l-.28):Math.min(1,hsl.l+.28));return c;
}

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// A foot stays on the floor while its body passes over it, then travels
// forward in a short lifted arc. Offsetting phases gives either alternating
// biped steps or the diagonal four-paw walk of a cat.
function footstep(phase,reach,height){
  const u=((phase/(Math.PI*2))%1+1)%1,stance=.62;
  if(u<stance)return {z:reach*(1-2*u/stance),y:0};
  const swing=(u-stance)/(1-stance),smooth=swing*swing*(3-2*swing);
  return {z:reach*(-1+2*smooth),y:height*Math.sin(Math.PI*swing)};
}

// The wardrobe shares bones and vertex colours with the animal. Each item
// is made at its wearing position, including the backs seen in the follow camera.
const brim=new THREE.CylinderGeometry(1,1,1,28);
const band=new THREE.TorusGeometry(1,.084,6,26);
const heartOutline=[];
for(let j=0;j<28;j++){
  const t=Math.PI*j/14;
  heartOutline.push([Math.sin(t)**3,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/15+.1]);
}
function spectacles(points){
  const path=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x,y,0)),true);
  return new THREE.TubeGeometry(path,48,.111,6,true);
}
const glasses={heartglasses:spectacles(heartOutline),starglasses:spectacles(starPoints),
  glasses:new THREE.TorusGeometry(1,.11,6,24)};
const pirateFront=profile([[-.25,-.018],[-.29,.14,-.14,.047,-.09,.142],
  [-.052,.218,.052,.218,.09,.142],[.14,.047,.29,.14,.25,-.018]],.025,.005);

function dressPet(part,wear,body,eyeX,eyeY,eyeZ){
  const gold='#ffc446',ink='#30293e',white='#fff3dc',ruby='#e83e61',iris='#8058c8';
  const h=wear.head;
  const head=(p,s,color,shape=sphere,rot=null,rough=.65,emit=0)=>
    part('detail','head',p,s,{shape,color,rot,rough,emit});
  const ring=(y,r,c,tilt=0)=>head([0,y,0],[r,r*.95,r],c,band,[Math.PI/2+tilt,0,0],.35);
  const button=(p,r,c)=>head(p,[r,r,r],c,smallSphere,null,.35,.09);
  if(h==='halo'){
    ring(1.012,.216,gold);
    for(const side of [-1,1])head([side*.175,1.021,.114],[.033,.046,.014],white,star,null,.2,.5);
  }else if(h==='bow'||h==='bunnyears'){
    for(const s of [-1,1]){
      if(h==='bow'){
        head([s*.102,.903,.077],[.115,.076,.045],ruby,sphere,[0,0,s*.36]);
        head([s*.088,.902,.115],[.068,.021,.012],'#aa264e',sphere,[0,0,s*.26]);
      }else{
        head([s*.116,1,.012],[.068,.222,.053],white,rabbitEar,[0,0,-s*.31]);
        head([s*.116,1,.052],[.043,.172,.016],'#fc859d',rabbitEar,[0,0,-s*.31]);
      }
    }
    if(h==='bow')head([0,.88,.106],[.062,.061,.045],'#ff8796');
    else ring(.842,.169,'#ee7692');
  }else if(h==='flowercrown'){
    ring(.846,.196,'#429651');
    for(let j=0;j<9;j++){
      const a=j*2*Math.PI/9;
      const radial=(r,w,y)=>[r*Math.sin(a)+w*Math.cos(a),y,r*Math.cos(a)-w*Math.sin(a)];
      for(let k=0;k<5;k++){
        const b=2*Math.PI*k/5;
        button(radial(.198,.036*Math.sin(b),.853+.036*Math.cos(b)),.029,['#ff7292',white,'#bc78d7'][j%3]);
      }
      button(radial(.217,0,.853),.025,gold);
    }
  }else if(/crown|princess|tiara/.test(h)){
    const tiara=h==='princess'||h==='tiara',trim=tiara?'#ffc4ca':gold;
    ring(.847,.18,trim);
    for(let i=-3;i<=3;i++){
      const a=i*Math.PI/7,x=.18*Math.sin(a),z=.17*Math.cos(a),height=.136-.024*Math.abs(i);
      head([x,.848+height/2,z],[.044,height,.02],trim,cone,[0,a,0],.26);
      if(h==='starcrown')head([x,.848+height,z],[.036,.036,.04],gold,star,[0,a,0],.32,.18);
      else button([x,.848+height,z],i===0?.034:.021,tiara?'#d648a3':ruby);
    }
  }else if(h==='santahat'||h==='wizard'||h==='partyhat'){
    const santa=h==='santahat',wizard=h==='wizard',base=santa?ruby:wizard?'#4a438b':iris;
    head([0,.856,0],wizard?[.281,.033,.25]:[.182,.049,.171],santa?white:base);
    head([0,.981,0],[.166,.294,.156],base,cone);
    ring(.882,.145,santa?white:gold);
    for(let i=0;i<9&&!santa;i++){
      const a=i*2.4,y=.92+i%3*.055,r=(1.13-y)*.55;
      head([r*Math.sin(a),y,r*Math.cos(a)],[.026,.026,.023],wizard?gold:[white,ruby,'#7ee4de'][i%3],
        wizard?star:smallSphere,[0,a,0],.38,.13);
    }
    button([0,1.124,0],santa?.063:.037,santa?white:gold);
  }else if(h==='chef'||h==='beanie'||h==='pumpkinhat'){
    const chef=h==='chef',pumpkin=h==='pumpkinhat',c=chef?white:pumpkin?'#ee8327':'#4e8fd6';
    if(chef)head([0,.911,0],[.18,.146,.171],white,brim);
    head([0,chef?1.009:.91,0],[.204,.124,.195],c);
    for(let i=0;i<10;i++){
      const a=i*.2*Math.PI;
      head([.143*Math.sin(a),chef?.996:.91,.134*Math.cos(a)],chef?[.093,.085,.092]:[.068,.116,.075],c,sphere,[0,a,0]);
    }
    if(!chef)head([0,1.044,0],pumpkin?[.039,.102,.039]:[.067,.069,.067],pumpkin?'#69954b':white,pumpkin?fringe:sphere,[0,0,.24]);
    ring(.855,chef?.18:.201,chef?white:pumpkin?'#bf521d':'#2b579d');
  }else if(h==='tophat'||h==='cowboy'||h==='pirate'||h==='helmet'){
    const color=h==='cowboy'?'#a96835':h==='helmet'?gold:ink;
    head([0,.857,0],[.274,.027,.229],color,brim);
    if(h==='tophat')head([0,.971,0],[.162,.232,.151],color,brim);
    else head([0,.903,0],[.20,.13,.183],color);
    if(h==='pirate'){
      for(const side of [-1,1]){
        head([0,.845,.182*side],[1,1,1],ink,pirateFront);
        head([0,.948,.205*side],[.063,.063,.038],white,star);
      }
    }else if(h==='helmet'){
      head([0,.93,.184],[.061,.061,.032],ink);
      head([0,.93,.201],[.045,.045,.024],white,sphere,null,.12,.8);
    }else ring(.894,h==='cowboy'?.193:.16,h==='cowboy'?'#5e341d':ruby);
  }
  if(wear.face){
    const f=wear.face,shade=f==='sunglasses';
    const color=readable(f==='heartglasses'?ruby:f==='starglasses'?gold:ink,body);
    const r=f==='starglasses'?.105:.09,z=eyeZ+.06;
    for(const side of [-1,1]){
      head([side*eyeX,eyeY,z],[r,r,r],color,glasses[f]||glasses.glasses,null,.32);
      if(shade)head([side*eyeX,eyeY,z],[.089,.087,.012],ink,sphere,null,.16);
      head([0,0,0],[1,1,1],color,taperedTube([[side*(eyeX+r*.93),eyeY,z],
        [side*.25,eyeY+.01,.161],[side*.238,eyeY+.005,.021]],.009,.76));
    }
    head([0,eyeY+.012,z],[eyeX-.066,.009,.009],color);
  }
  const neck=wear.neck;
  if(!neck)return;
  const color=readable(({bluescarf:'#57c4ff',medal:gold,pearls:white,bowtie:iris})[neck]||'#ff5d6c',body).getStyle();
  if(/scarf/.test(neck)){knittedScarf(part,color);return;}
  const chest=(p,s,shape,c=color,rot=null)=>part('detail','torso',p,s,{color:c,rough:.42,shape,rot});
  if(neck==='pearls'){
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      chest([.238*Math.sin(a),.46-.071*Math.cos(a),.226*Math.cos(a)],[.032,.032,.032],smallSphere);
    }
  }else{
    chest([0,.463,0],[.235,.218,.226],band,neck==='medal'?ruby:color,[Math.PI/2,0,0]);
    if(neck==='medal'){
      chest([0,.39,.23],[.071,.071,.028],sphere);
      chest([0,.39,.256],[.045,.045,.035],star,white);
    }else{
      for(const side of [-1,1])chest([side*.055,.466,.222],[.066,.047,.027],sphere);
      chest([0,.466,.245],[.029,.031,.022],sphere,'#b087e9');
    }
  }
}

function knittedScarf(part,color){
  const yarn={color:color||'#da233c',fuzz:.86},cream={color:'#fff1cc',fuzz:.75};
  function knit(pos,size,shape,rot,style=yarn){
    part('detail','torso',pos,size,{shape,rot,...style});
  }
  knit([0,.446,0],[.222,.228,.199],scarfLoop,[Math.PI/2+.065,0,0]);
  knit([0,.484,0],[.231,.229,.211],scarfLoop,[Math.PI/2-.024,.065,0],{...yarn,color:color?new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.18):'#ff3542'});
  knit([0,.502,0],[.236,.233,.056],scarfLoop,[Math.PI/2-.024,.065,0],cream);
  // The player usually sees the knot from behind during a walk.
  for(const [angle,length] of [[.57,.206],[-.18,.146]]){
    const end=(t,h,style)=>knit([.086+t*Math.sin(angle),.46-t*Math.cos(angle),-.209],
      [style ? .047:.046,h,style ? .026:.024],fringe,[0,0,angle],style);
    end(length/2,length);
    end(length*.69,.016,cream);
    end(length*.84,.011,{color:'#ffc854'});
    end(length,.029,cream);
  }
  knit([.087,.457,-.209],[.074,.058,.054],sphere,null,{...yarn,color:color?new THREE.Color(color).multiplyScalar(.7):'#bb233b'});
  if(color)return;
  const brass={color:'#ffb526',rough:.28,emit:.13};
  knit([0,.401,.230],[.041,.045,.038],sphere,null,brass);
  knit([0,.392,.230],[.046,.012,.042],sphere,null,{...brass,color:'#ffdf62'});
  knit([0,.373,.258],[.008,.011,.006],smallSphere,null,{color:'#78321b'});
}

// A foreleg sweeps back from the shoulder and bends forward at the wrist.
// Hind feet and calves form one surface, with a broad planted sole. Only
// the upper joint blends into the torso, so toes can stay planted in turns.
function limbShapes(kind,form){
  const frog=kind==='zibbit',fawn=kind==='twiggle',sprite=kind==='glimmr',rabbit=kind==='snorbit';
  const woolly=!frog&&kind!=='flarn';
  const hand=fawn?168:sprite?239:frog?96:184;
  const arm=loft(kind+' foreleg',[
    [hand,9,130,116,216],[hand+14,42,152,84,225],[hand+41,55,131,27,242],
    [hand+94,49,82,-28,263],[sprite?377:332,65,52,-85,247],
    [399,73,69,-77,209],[453,73,66,-56,167],[485,22,38,-7,134]
  ],{
    sides:18,
    brush:woolly?(x,y)=>y>.225?.022:0:0,
    warp(p,u){
      const inward=(1-form.arms)*smooth(p[1],hand*.001,.42);
      p[0]+=u*(form.arms-1)*.064-inward*.092;
      if(sprite||fawn){p[0]-=.035;p[2]+=.025;}
      if(rabbit){p[0]-=.026*(1-smooth(p[1],.24,.32));p[2]+=.04;}
      if(frog){p[0]-=.022;p[2]+=.065;}
      if(!fawn&&!sprite&&p[1]<.224)p[2]-=.008*Math.cos(3*u*Math.PI);
      if(fawn&&p[1]<.247)p[2]+=.042;
    },
    paint(x,y,z,u,v){
      return [(1-smooth(y,hand*.001+.045,hand*.001+.132))*.72,fawn&&y<.228?.31:.79+.17*v];
    }
  });
  const toe=fawn?184:rabbit?267:228;
  const foot=loft(kind+' haunch',frog?[
    [6,23,119,67,194],[26,61,129,-25,201],[79,84,132,-103,239],
    [137,89,104,-139,263],[209,75,90,-118,245],[266,51,58,-74,187],[282,16,14,-33,136]
  ]:[
    [-6,38,toe-69,-21,149],[3,79,toe-21,-63,151],[28,91,toe,-74,154],[62,90,toe-13,-83,157],
    [102,70,112,-91,153],[151,78,42,-124,147],[217,92,88,-129,140],[278,74,67,-102,125],[323,24,25,-45,109]
  ],{
    sides:24,steps:3,
    brush:woolly?(x,y)=>y>.11&&y<.26?.018:0:0,
    warp(p,u,v){
      const lower=1-smooth(p[1],.07,.127);
      if(fawn){
        p[0]=.113+(p[0]-.15)*(.84-.17*lower);
        p[2]-=.029*lower*Math.exp(-(((p[0]-.113)/.011)**2))*smooth(v,.45,.95);
      }else if(!frog){
        const groove=Math.exp(-(((Math.abs(u)-.40)/.15)**2));
        p[2]-=lower*smooth(v,.43,.82)*.023*groove;
      }
    },
    paint(x,y,z,u,v){return [1-smooth(y,.035,.119),fawn&&y<.083?.235:.79+.16*v];}
  });
  return {arm,foot};
}

function eyeTilt(kind){return kind==='zibbit'?.13:kind==='snorbit'||kind==='twiggle'?.55:.41;}
const almond=sculpt(sphere,(x,y,z)=>[x,y*(1-.18*x*x)+.097*x,z]);
const noseLeather=sculpt(sphere,(x,y,z)=>[x*(1+.3*y),y,z*(1+.24*y)]);
function face(part,kind,form,iris,bird){
  const frog=kind==='zibbit',dragon=kind==='flarn',rabbit=kind==='snorbit',fawn=kind==='twiggle',kitten=kind==='puddlepop';
  const [ex,ey,ez]=form.eyes.map(x=>x*.001),[ny,nz]=form.nose.map(x=>x*.001);
  const ink='#281f2a',width=frog?.049:fawn?.042:.044;
  for(const side of [-1,1]){
    const yaw=eyeTilt(kind);
    // Eye layers share the tangent plane on the face. The dark limbal
    // ring anchors the iris. One small bright point follows each blink.
    const eye=(dx,dy,d,w,h,r,color,rough,shape=almond,emit=0,tip=null)=>{
      part('detail','eyes',[side*(ex+d*Math.sin(yaw))+dx,ey+dy,ez+d*Math.cos(yaw)],
        [w*side,h,r],{color,shape,rough,rot:[0,side*yaw,0],tip,emit});
    };
    eye(0,0,-.016,width+.009,width+.004,.019,ink,.89);
    eye(0,-.003,-.011,width,width*.91,.017,new THREE.Color(iris).multiplyScalar(.37),.58,almond,0,iris);
    eye(-.003*side,.001,.002,dragon||kitten?.015:width*.61,width*.69,.01,'#160f21',.42);
    eye(.009,.011,.012,.008,.009,.004,'#fff7eb',.25,smallSphere,.46);
    eye(-.009,-.013,.012,.003,.003,.002,'#fdf3e1',.3,smallSphere,.21);
    const lid=(bone,k)=>part('detail',bone,[0,0,0],[1,1,1],{shape:taperedTube([
      [side*(ex-width*.93),ey-.004,ez+width*Math.sin(yaw)+.003],
      [side*ex,ey+.022*k,ez+.018],[side*(ex+width*.96),ey+.009,ez-width*Math.sin(yaw)]],.006,.68),
      color:ink,rough:.92});
    lid('sleepEyes',-1);lid('happyEyes',1);
    if(dragon||frog)part('detail','head',[side*.042,ny,nz-.001],[.012,.006,.005],
      {shape:smallSphere,rot:[.1,side*.34,0],color:'#4d4443',rough:.9});
  }
  if(bird)return;
  if(!frog&&!dragon){
    part('detail','head',[0,ny,nz-.002],rabbit?[.023,.015,.012]:fawn?[.039,.023,.019]:[.032,.019,.015],
      {shape:noseLeather,color:rabbit||kitten?'#985258':'#382a2a',rough:.64});
  }
  const y=frog?.593:ny-.045,z=frog?.249:dragon?.272:nz-.005,w=frog?.145:dragon?.081:.044;
  const smile=[[-w,y+.017,z-(frog?.034:.015)],[-.42*w,y+.002,z],[0,y,z+.001],[.42*w,y+.002,z],[w,y+.017,z-(frog?.034:.015)]];
  part('detail','mouth',[0,0,0],[1,1,1],{shape:taperedTube(smile,frog?.008:.005,.8),color:ink,rough:.82});
  part('detail','mouthOpen',[0,y-.012,z],[w,.027,.016],{color:'#552533',rough:.83});
  part('detail','mouthOpen',[0,y-.025,z+.012],[w*.58,.009,.008],{color:'#d8787e',rough:.77});
}

export function creature(pet,palette={body:'#57c4ff',accent:'#dcf3ff'},extras=[]) {
  // Seed motion before creating any Three.js objects. Their UUIDs also
  // consume random values, including the first time we cache each mesh.
  const st={t:Math.random()*10,phase:Math.random()*Math.PI*2,walk:0,run:0,bob:0,bobVel:0,lastBob:0,lift:0,hopT:-1,hopK:1,airborne:false,airPose:0,land:0,lean:0,roll:0,lastYaw:null,lastWorld:null,lastTime:null,
    feet:Object.fromEntries(['legL','legR','armL','armR'].map(n=>[n,{anchor:new THREE.Vector3(),local:new THREE.Vector3(),lastWorld:null,stance:false}])),strideX:0,strideZ:1,lastScale:null,
    earLag:0,tailPhase:Math.random()*Math.PI*2,tailTurn:0,wingPhase:Math.random()*Math.PI*2,
    sit:0,lie:0,stretch:0,sniff:0,shake:0,scratch:0,fold:0,lookYaw:0,lookPitch:0,
    expr:{sleep:0,happy:0,tired:0,yawn:0,sad:0},blinkIn:1+Math.random()*3,blink:0,wobbleIn:3+Math.random()*4,wobble:0,
    want:{expression:'idle',pose:{},look:[0,0],fold:0,grime:0}};
  const root=new THREE.Group();
  const bones=makeSkeleton(pet.species==='cat'?CAT_BONES:BONES),B=Object.fromEntries(bones.map(b=>[b.name,b]));
  root.add(bones[0]);
  // A patterned colour (stripes, spots, rainbow…) is painted into the fur's
  // vertex colours from the same 16x22 pattern the 2D art uses, so every
  // creature keeps one shared shader with no texture.
  const pattern=palette.pattern?palette.pattern.map(row=>row.map(c=>new THREE.Color(c))):null;
  const FUR=palette.body,ACCENT=palette.accent,sp=pet.species;
  const skin=sp==='flarn'||sp==='zibbit'||pet.sliding,skinRough=sp==='zibbit'?.76:.86;
  const parts=[];
  const _q=new THREE.Quaternion(),_e=new THREE.Euler();
  function place(pos,size,rot){_e.set(rot?.[0]||0,rot?.[1]||0,rot?.[2]||0);return new THREE.Matrix4().compose(new THREE.Vector3(...pos),_q.setFromEuler(_e).clone(),new THREE.Vector3(...size));}
  // part(kind, bone, position, size, {shape, rot, color, rough, emit})
  function part(kind,bone,pos,size,{shape=sphere,rot=null,color=null,rough=.95,emit=0,attachY=null,fuzz=null,tip=null,tabby=null}={}){
    const fur=kind==='fur';
    parts.push({geo:shape,tabby,accent:shape.attributes.marking&&new THREE.Color(ACCENT),tip:tip&&new THREE.Color(tip),matrix:place(pos,size,rot),bone:boneIndex[bone],color:new THREE.Color(fur?(color||FUR):(color||ACCENT)),pattern:fur&&!color?pattern:null,rough:fur?(skin?skinRough:1):rough,emit,attachY,fuzz:fuzz??(fur&&!skin?1:0)});
  }
  const rig={species:sp,egg:!!pet.egg,hopper:sp==='snorbit'&&!pet.egg,floater:sp==='glimmr'&&!pet.egg,
    ears:false,tail:false,wings:false};
  const DARK='#33242b',WHITE='#fffdf3';
  if(pet.egg){
    part('detail','body',[0,.30,0],[.24,.32,.24],{shape:eggShell,rough:.7});
    // Nest each spot against the shell, with the broad edge tangent to it.
    for(let i=0;i<11;i++){
      const a=i*2.4,y=(i%3-1)*.135,r=.24*(1-.12*y/.32)*Math.sqrt(1-(y/.32)**2)-.003;
      const size=i%2?.054:.038;
      const pitch=-Math.atan2(y/.32**2,r/.24**2);
      const rot=new THREE.Euler(pitch,a,0,'YXZ').reorder('XYZ').toArray();
      part('fur','body',[Math.sin(a)*r,.30+y,Math.cos(a)*r],[size,size,.014],{fuzz:0,rot});
    }
  }else if(sp==='cat'){
    // A house cat: a long body on four legs, pointed ears, a whiskery muzzle
    // and a tail held up. The coat is palette.body; the bib, belly, muzzle
    // and paws are white (an orange-and-white or a black-and-white cat).
    rig.ears=rig.tail=true;rig.cat=true;
    const white={color:WHITE},eye=palette.eyes||'#8fc24c';
    const trunk=loft('cat body',[[193,38,70,-181],[228,88,143,-265],[299,126,241,-319],[366,144,301,-336],
      [449,151,288,-311],[498,98,228,-246],[517,10,91,-89]],{
      sides:32,steps:3,brush:()=>.012,
      paint(x,y,z){return [Math.max(1-smooth(y,.239,.326),smooth(z,.176,.246)),.87+.13*Math.sin(z*89)*smooth(y,.315,.51)];}
    });
    const skull=loft('cat face',[[383,8,404,327],[405,69,451,236],[448,121,458,176],
      [492,138,426,159],[521,131,417,178],[574,96,376,201],[607,21,317,273]],{
      sides:32,steps:3,brush:(x,y,z)=>Math.abs(x)>.071?.018:0,
      paint(x,y,z){return [smooth(z,.389,.439)*(1-smooth(y,.441,.489)),.93];}
    });
    const foreleg=loft('cat foreleg',[[2,36,213,143,77],[19,54,243,122,77],[41,51,232,117,77],
      [82,32,178,114,82],[167,34,164,94,88],[256,47,178,84,86],[339,59,214,82,85],[428,33,177,101,79]],{
      paint:(x,y)=>[1-smooth(y,.053,.09),.89],brush:(x,y)=>y>.15?.01:0
    });
    const hindleg=loft('cat hindleg',[[1,33,-117,-187,89],[20,55,-84,-211,89],[43,52,-92,-213,92],
      [84,35,-163,-224,94],[141,42,-174,-259,93],[219,69,-104,-277,99],[298,76,-109,-292,88],
      [384,66,-128,-296,85],[458,27,-173,-268,67]],{
      paint:(x,y)=>[1-smooth(y,.053,.094),.91],brush:(x,y)=>y>.185?.013:0
    });
    part('fur','torso',[0,0,0],[1,1,1],{shape:trunk});
    part('fur','head',[0,0,0],[1,1,1],{shape:skull,tabby:'cat'});
    for(const side of [-1,1]){
      const L=side<0?'L':'R';
      part('fur','ear'+L,[side*.075,.60,.27],[.060,.087,.047],{shape:kittenEar,rot:[0,0,-side*.15]});
      part('detail','ear'+L,[side*.075,.595,.305],[.034,.059,.014],{shape:kittenEar,rot:[0,0,-side*.15],color:'#f0a8b0',rough:.8});
      part('detail','eyes',[side*.055,.505,.403],[.03,.027,.016],{shape:almond,color:eye,rough:.49,rot:[0,.34*side,0]});
      part('detail','eyes',[side*.055,.505,.413],[.011,.023,.008],{color:'#1a120e',rough:.25});
      part('detail','eyes',[side*.055+.006,.515,.42],[.005,.006,.004],{color:WHITE,rough:.2,emit:.55});
      part('detail','sleepEyes',[side*.055,.505,.418],[.032,.02,.032],{shape:arc,rot:[0,0,Math.PI],color:DARK,rough:.6});
      part('detail','happyEyes',[side*.055,.50,.418],[.03,.035,.03],{shape:arc,color:DARK,rough:.6});
      // Front legs step (shoulders); hind legs swing (hips).
      part('fur','leg'+L,[0,0,0],[side,1,1],{shape:foreleg,attachY:[.108,.31]});
      part('fur','arm'+L,[0,0,0],[side,1,1],{shape:hindleg,attachY:[.118,.34]});
    }

    part('detail','head',[0,.455,.458],[.019,.013,.01],{shape:noseLeather,color:'#9c5351',rough:.6});
    // Whiskers are part of the moving head, with a dark root and pale tips.
    // They make the cats' faces legible when seen from the side in the house.
    for(const side of [-1,1])for(let i=0;i<3;i++){
      part('detail','head',[side*(.117+i*.006),.43+(i-1)*.022,.43],[.075,.004,.005],
        {rot:[0,side*.14,(i-1)*side*.18],color:'#f4e7d8',rough:1});
    }
    part('detail','mouth',[0,.42,.458],[.02,.014,.02],{shape:arc,rot:[.2,0,Math.PI],color:DARK,rough:.6});
    part('detail','mouthOpen',[0,.41,.452],[.02,.018,.01],{color:'#5a2a33',rough:.5});
    part('fur','tail',[0,0,0],[1,1,1],{shape:taperedTube([[0,.36,-.28],[0,.44,-.45],[.015,.57,-.55],[.025,.622,-.50]],.036,.68)});
    part('fur','tail',[.025,.622,-.50],[.026,.029,.028],{shape:roundSphere,...white});
  }else{
    const frog=sp==='zibbit',sprite=sp==='glimmr',rabbit=sp==='snorbit';
    const {form,head,chest,kind}=sculpture(sp,pet.sliding);
    const [eyeX,eyeY,eyeZ]=form.eyes.map(x=>x*.001);
    for(const name of ['eyes','sleepEyes','happyEyes']){
      B[name].position.y+=eyeY-.70;
      B[name].position.z=eyeZ-B.head.userData.rest.z;
      B[name].userData.rest.copy(B[name].position);
    }
    for(const name of ['mouth','mouthOpen']){
      B[name].position.y=(frog?.585:form.nose[0]*.001-.045)-B.head.userData.rest.y;
      B[name].position.z=form.nose[1]*.001-B.head.userData.rest.z;
      B[name].userData.rest.copy(B[name].position);
    }
    part('fur','torso',[0,0,0],[1,1,1],{shape:chest});
    part('fur','head',[0,0,0],[1,1,1],{shape:head,tabby:sp==='puddlepop'?'kitten':null});
    const pawTip=new THREE.Color(FUR).lerp(new THREE.Color(ACCENT),.56);
    const iris=frog?'#f5aa48':sp==='flarn'?'#b8da67':sp==='puddlepop'?'#42b6a0':sprite?'#aa82eb':'#b77242';
    const {arm,foot}=pet.sliding?{}:limbShapes(kind,form);
    for(const side of [-1,1]){
      const L=side<0?'L':'R';
      if(!sprite&&!pet.sliding&&!pet.webbed)part('fur','leg'+L,[0,0,0],[side,1,1],{shape:foot,attachY:[.122,.29]});
      if(!pet.winged&&!pet.sliding)part('fur','arm'+L,[0,0,0],[side,1,1],{shape:arm,attachY:[.353,.476]});
      if(sp==='flarn')for(let toe=-1;toe<=1;toe++){
        part('detail','leg'+L,[side*.155+toe*.051,.043,.221-.023*Math.abs(toe)],[.016,.054,.019],
          {shape:cone,rot:[1.82,toe*.17,0],rough:.74});
      }
      if(sp==='twiggle'){
        part('fur','ear'+L,[side*.218,.79,-.021],[.059,.136,.044],{shape:kittenEar,rot:[0,0,-side*1.25],tip:pawTip});
        part('detail','ear'+L,[side*.231,.80,.007],[.034,.092,.024],{shape:kittenEar,rot:[0,0,-side*1.25],fuzz:.8});
      }
    }
    face(part,sp,form,iris,pet.bird);
    if(rabbit||sp==='blorb'){
      rig.tail=true;
      const tuft=loft('brush tail',[[0,9,-218,-225],[23,55,-186,-253],[83,91,-158,-279],[139,71,-166,-261],[189,9,-201,-211]],{
        brush:()=>.014,paint:(x,y)=>[.82, .72+y*1.68]});
      part('detail','tail',[0,.184,0],rabbit?[1,1,1]:[.79,.76,.96],{shape:tuft,rough:1,fuzz:1});
    }
    if(rabbit){rig.ears=true;for(const side of [-1,1]){
      const E='ear'+(side<0?'L':'R');
      part('fur',E,[side*.14,1.02,0],[.085,.32,.07],{shape:rabbitEar,rot:[0,0,-side*.2]});
      part('detail',E,[side*.144,1.03,.053],[.055,.25,.021],{shape:rabbitEar,rot:[0,0,-side*.2],rough:.98,fuzz:.65});
    }}
    if(sp==='puddlepop'){
      rig.ears=true;
      for(const side of [-1,1]){const E='ear'+(side<0?'L':'R');
        part('fur',E,[side*.18,.867,0],[.101,.136,.087],{shape:kittenEar,rot:[0,0,-side*.34]});
        part('detail',E,[side*.191,.884,.055],[.060,.092,.022],{shape:kittenEar,rot:[0,0,-side*.34],rough:.98,fuzz:.55});
      }
    }
    if(sp==='puddlepop'||rabbit){
      for(const side of [-1,1])for(let i=-1;i<=1;i++){
        part('detail','head',[0,0,0],[1,1,1],{shape:taperedTube([[side*.065,.581+i*.009,.219],
          [side*.154,.585+i*.020,.225],[side*.252,.573+i*.042,.194]],.003,.18),color:WHITE});
        part('detail','head',[side*(.061-Math.abs(i)*.01),.581+i*.014,.241],[.005,.005,.005],
          {shape:smallSphere,color:'#ac7372'});
      }
    }
    if(sp==='flarn'){
      rig.ears=true;
      for(const side of [-1,1])part('detail','ear'+(side<0?'L':'R'),[0,0,0],[1,1,1],
        {shape:taperedTube([[side*.16,.795,-.012],[side*.201,.89,-.035],[side*.198,.975,-.045],[side*.161,1.014,-.038]],.057,.06),rough:.48});
      // Small overlapping scales along the crown and back identify a dragon
      // without covering its skin in the fur shader used by the mammals.
      for(const [y,z,tilt] of [[.839,-.056,-.52],[.783,-.133,-1],[.685,-.173,-1.4],[.571,-.138,-1.7]])
        part('detail','head',[0,y,z],[.031,.164,.081],{shape:cone,rot:[tilt,0,0],rough:.84});
      for(const side of [-1,1])for(let j=0;j<3;j++)
        part('detail','head',[side*(.17-j*.016),.656-j*.034,.063-j*.037],[.04,.081,.036],{
          shape:kittenEar,rot:[-1.97,.26*side,-side*.43],rough:.84,color:pawTip});
    }
    if(sp==='twiggle'){
      rig.ears=true;
      for(const side of [-1,1]){const E='ear'+(side<0?'L':'R');
        part('fur',E,[0,0,0],[1,1,1],{shape:taperedTube([[side*.14,.80,0],[side*.15,.93,0],[side*.23,1.015,0],[side*.17,1.091,0]],.019,.70)});
        part('fur',E,[0,0,0],[1,1,1],{shape:taperedTube([[side*.15,.93,0],[side*.112,1,.012],[side*.103,1.045,.014]],.017,.42)});
        part('detail',E,[side*.15,.945,.008],[side*.253,.15,.06],{shape:leaf,rot:[0,0,side*.45],color:new THREE.Color(FUR).lerp(new THREE.Color(ACCENT),.25).getStyle(),rough:.82});
        part('detail',E,[0,0,0],[1,1,1],{shape:taperedTube([[side*.16,.95,.016],[side*.27,1.010,.016],[side*.375,1.060,.016]],.004,.50),color:ACCENT,rough:.95});
      }
    }
    if(sp==='flarn'||sprite){
      rig.wings=true;
      for(const side of [-1,1]){const W='wing'+(side<0?'L':'R');
        // Two tapered scapular struts meet the upper back and follow the
        // moving wing bone in flight and when the wing folds at a doorway.
        part('fur',W,[0,0,0],[1,1,1],{shape:taperedTube([[side*.042,.406,-.084],
          [side*.116,.446,-.131],[side*.226,.492,-.13],[side*.287,.548,-.13]],.046,.45)});
        part('detail',W,[side*.2,.50,-.13],[side,1,1],{shape:sprite?spriteWing:dragonWing,rough:sprite?.74:.64,emit:sprite?.06:0});
        // The player sees the wing backs during the walk. Model the leading
        // edge and ribs all the way through the membrane on both faces.
        const ribColor=new THREE.Color(ACCENT).lerp(new THREE.Color(FUR),.66).multiplyScalar(.73);
        const ribs=sprite?[[.55,.59],[.46,.36]]:[[.59,.66],[.49,.435],[.34,.38]];
        for(const [i,[x,y]] of ribs.entries()){
          part('detail',W,[0,0,0],[1,1,1],{shape:taperedTube([[side*.21,.50,-.13],
            [side*((.21+x)/2),(.50+y)/2+(i?.021:.073),-.13],[side*x,y,-.13]],i?.023:.026,.89),
            color:ribColor,rough:.69});
        }
        if(sprite){
          for(const [x,y,r] of [[.485,.534,.036],[.418,.521,.021],[.427,.426,.029],[.378,.413,.014],[.526,.562,.012]]){
            part('detail',W,[side*x,y,-.13],[r,r*.84,.018],{shape:smallSphere,color:FUR,emit:.16});
          }
          part('detail',W,[side*.146,.455,-.136],[side*.273,.177,.10],
            {shape:leaf,rot:[0,0,-side*.51],color:ribColor,emit:.1});
        }
      }
    }
    if(frog){
      // The brow and eye share the skull transform, even when sleepy.
      const brow=loft('frog brow',[[667,117,147,-91,126],[734,123,174,-79,129],
        [812,106,189,-51,134],[889,77,168,-16,139],[929,49,121,21,139],[946,9,79,61,137]],{
        steps:4,paint(x,y,z){return [0,1-.46*smooth(z,.124,.175)*(1-smooth(Math.hypot(x-.139,y-.816),.044,.085))];}
      });
      for(const side of [-1,1]){
        part('fur','head',[0,0,0],[side,1,1],{shape:brow});
        const foot='leg'+(side<0?'L':'R');
        part('detail',foot,[side*.25,.028,.15],[side*.17,.026,.17],{shape:webFoot,color:FUR,rough:.82});
        for(const [x,z] of [[.105,.238],[.204,.295],[.307,.295],[.395,.256]]){
          part('detail',foot,[0,0,0],[1,1,1],{shape:taperedTube([[side*.224,.055,.075],[side*(x*.72+.068),.044,z*.76],[side*x,.03,z]],.023,.47),color:FUR,rough:.84});
          part('detail',foot,[side*x,.027,z],[.031,.021,.032],{color:pawTip,rough:.73,shape:smallSphere});
        }
        for(const [x,y,z,r] of [[.076,.71,-.187,.032],[.138,.684,-.166,.025],[.114,.633,-.18,.022]]){
          part('detail','head',[side*x,y,z],[r,r,.018],{shape:smallSphere,rot:[.18,-side*.48],color:pawTip,rough:.45});
        }
      }
      part('detail','head',[0,.832,.082],[.061,.061,.062],{shape:star,color:'#ffd94e',rough:.46,emit:.15});
    }
    if(sp==='blorb'){
      for(let j=0;j<3;j++)part('fur','head',[0,0,0],[1,1,1],{shape:taperedTube([
        [-.042+j*.039,.844,.02],[.005+j*.036,.9-j*.014,.038],[.092+j*.027,.94-j*.026,.064]],.05,.04)});
      rig.ears=true;
      for(const side of [-1,1]){const E='ear'+(side<0?'L':'R');
        part('fur',E,[side*.19,.83,-.01],[.10,.12,.085],{shape:roundSphere});
        part('detail',E,[side*.19,.833,.062],[.060,.074,.021],{rough:.98,fuzz:.75});
      }
    }
    if(sp==='flarn'||sp==='puddlepop'||sp==='twiggle'){
      rig.tail=true;
      const points=sp==='puddlepop'?[[0,.30,-.12],[0,.28,-.34],[.035,.33,-.525],[.06,.43,-.535],[.07,.44,-.46]]:
        sp==='flarn'?[[0,.30,-.12],[0,.265,-.31],[.035,.30,-.48],[.045,.38,-.57]]:
        [[0,.30,-.12],[0,.27,-.30],[0,.33,-.52],[0,.38,-.55]];
      part('fur','tail',[0,0,0],[1,1,1],{shape:taperedTube(points,.062,sp==='flarn'?.18:.64)});
      if(sp==='flarn'){
        part('detail','tail',[.045,.371,-.531],[.028,.074,.033],{shape:kittenEar,rough:.86,rot:[-.42,0,0]});
      }else{
        const brush=loft('tail tip',[[0,23,37,-27],[41,42,39,-38],[81,31,25,-31],[123,3,3,-4]],{
          sides:16,brush:()=>.009,paint:(x,y)=>[smooth(y,.01,.07),1]});
        part('fur','tail',sp==='twiggle'?[0,.344,-.54]:[.064,.422,-.50],[1,1,1],
          {shape:brush,rot:[sp==='twiggle'?.22:1.42,0,0]});
      }
    }
    if(sprite){
      for(const points of [[[0,.85,0],[.02,.99,0],[.065,1.079,0]],[[.02,.86,.012],[.13,.95,.005],[.15,.995,0]]])
        part('detail','head',[0,0,0],[1,1,1],{shape:taperedTube(points,.027,.28),rough:.98,fuzz:.6,emit:.06});
    }
    const wear=pet.wear||{};
    dressPet(part,wear,FUR,eyeX,eyeY,eyeZ);
    // A seasonal scarf never overrides a saved accessory or studio uniform.
    if(christmasWeek&&!wear.neck&&!extras.length)knittedScarf(part);
  }
  for(const x of extras)part(x.kind||'detail',x.bone||'head',x.pos,x.size,
    {shape:x.shape||sphere,rot:x.rot,color:x.color,rough:x.rough??.9});
  // Build the creature: one skinned mesh on its skeleton (plus the shadow).
  root.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(bones);
  const meshes=[];
  for(const list of [parts]){
    const geo=mergeParts(list,{surface:true});
    const mesh=new THREE.SkinnedMesh(geo,creatureMaterial(pattern?'#ffffff':palette.body));
    mesh.name='creature';mesh.bind(skeleton,new THREE.Matrix4());
    // At rest the skinned body is exactly the merged geometry; animation only
    // ever moves parts a few centimetres, so a padded sphere culls safely.
    // Bounds are measured the way the separate parts always were (each part's
    // own box, turned with it), so every size the tests and camera use is kept.
    const box=new THREE.Box3();for(const p of list){if(!p.geo.boundingBox)p.geo.computeBoundingBox();box.union(p.geo.boundingBox.clone().applyMatrix4(p.matrix));}
    mesh.boundingBox=box;mesh.boundingSphere=geo.boundingSphere.clone();mesh.boundingSphere.radius*=1.3;
    root.add(mesh);meshes.push(mesh);
  }
  const shadow=contactShadow();root.add(shadow);
  for(const name of ['sleepEyes','happyEyes','mouthOpen'])B[name].scale.setScalar(1e-4);

  // ----- animation state -------------------------------------------------
  function setExpression(name){st.want.expression=name||'idle';}
  function setPose(pose){st.want.pose=pose||{};}
  function look(yaw=0,pitch=0){st.want.look=[clamp(yaw,-1.1,1.1),clamp(pitch,-.5,.6)];}
  function hop(strength=1){if(st.hopT<0||st.hopT>.6){st.hopT=0;st.hopK=strength;}}
  function setAirborne(value){if(st.airborne&&!value)st.land=1;st.airborne=!!value;}
  function fold(v){st.want.fold=v;}
  function setGrime(v){st.want.grime=clamp(v,0,1);}
  const approach=(cur,target,k)=>cur+(target-cur)*k;
  const worldAt=new THREE.Vector3(),worldScale=new THREE.Vector3(),worldForward=new THREE.Vector3(),worldQ=new THREE.Quaternion();
  function update(dt,{moving=false,speed=0,reduced=false}={}){
    dt=clamp(dt,0,.1);st.t+=dt;
    const k=reduced?1:1-Math.exp(-dt*8),kSlow=reduced?1:1-Math.exp(-dt*3);
    st.airPose=approach(st.airPose,st.airborne&&!reduced?1:0,k);
    st.land=reduced?0:st.land*Math.exp(-dt*12);
    // Turning rate from the heading the caller set, for leaning into turns.
    const yaw=root.rotation.y,turnDelta=st.lastYaw===null?0:wrap(yaw-st.lastYaw),turnRate=dt===0?0:turnDelta/dt;st.lastYaw=yaw;
    const w=st.want,ex=w.expression,pose=w.pose;
    for(const key of ['sit','lie','stretch','sniff','shake','scratch'])st[key]=approach(st[key],pose[key]||0,k);
    const targets={sleep:ex==='sleep'?1:0,happy:ex==='happy'||ex==='squint'?1:0,tired:ex==='tired'||ex==='yawn'?1:0,yawn:ex==='yawn'?1:0,sad:ex==='sad'?1:0};
    for(const key in targets)st.expr[key]=approach(st.expr[key],targets[key],reduced?1:1-Math.exp(-dt*10));
    st.lookYaw=approach(st.lookYaw,w.look[0],reduced?1:1-Math.exp(-dt*5));st.lookPitch=approach(st.lookPitch,w.look[1],reduced?1:1-Math.exp(-dt*5));
    st.fold=approach(st.fold,w.fold,1-Math.exp(-dt*10));
    for(const m of meshes)m.material.userData.uniforms.uGrime.value=w.grime;
    // During stance each paw moves backward by the distance its owner really
    // traveled. The old speed-driven phase crossed a full cycle while the
    // avatar moved much farther than a paw could reach, visibly skating.
    const pivot=!moving&&Math.abs(turnRate)>.2&&!rig.petpetId&&!rig.floater&&!st.airborne&&st.hopT<0&&st.sit<.05&&st.lie<.05&&st.stretch<.05;
    st.walk=approach(st.walk,moving||pivot?1:0,reduced?1:1-Math.exp(-dt*12));
    const v=moving?speed:0;st.run=approach(st.run,clamp((v-1.9)/1.2,0,1),k);
    root.updateWorldMatrix(true,false);root.matrixWorld.decompose(worldAt,worldQ,worldScale);
    worldForward.set(0,0,1).applyQuaternion(worldQ);
    const dx=st.lastWorld?worldAt.x-st.lastWorld.x:0,dz=st.lastWorld?worldAt.z-st.lastWorld.z:0;
    const travel=dx*worldForward.x+dz*worldForward.z;
    const sideTravel=dx*worldForward.z-dz*worldForward.x;
    if(!st.lastWorld)st.lastWorld=worldAt.clone();else st.lastWorld.copy(worldAt);
    if(Math.hypot(dx,dz)>.5||st.lastScale!==null&&Math.abs(worldScale.x-st.lastScale)>.01)
      for(const foot of Object.values(st.feet)){foot.stance=false;foot.lastWorld=null;}
    st.lastScale=worldScale.x;
    const reach=rig.cat?.13:.15;
    const lateral=moving&&Math.abs(sideTravel)>Math.abs(travel)*1.2;
    if(moving&&Math.hypot(dx,dz)<.5){
      const distance=lateral?Math.abs(sideTravel):travel;
      st.phase+=distance/(2*(lateral?reach*.55:reach)*Math.max(.01,worldScale.x))*.62*Math.PI*2;
    }else if(pivot)st.phase+=Math.abs(turnDelta)*(rig.cat?.17:.19)/(2*reach)*.62*Math.PI*2;
    st.strideX=lateral?Math.sign(sideTravel):0;st.strideZ=lateral?0:1;
    const walkW=st.walk,P=st.phase;
    // Hop impulse (hello, joy, a stair tread).
    let hopLift=0,hopSquash=0,hopAir=0;
    if(st.hopT>=0){st.hopT+=dt/(.42+.1*st.hopK);const h=st.hopT;
      if(h>=1)st.hopT=-1;
      else if(!reduced){hopLift=Math.sin(Math.PI*h)*.16*st.hopK;hopAir=Math.sin(Math.PI*h);
        // Compress before launch and on touchdown; extend through the apex.
        hopSquash=(h<.16?-(1-h/.16):h>.84?-(h-.84)/.16:hopAir*.34)*.12*st.hopK;}}
    if(rig.egg){
      // An egg only wobbles: now and then on its own, harder when tapped or
      // greeted, and rocks along when you carry it about.
      st.wobbleIn-=dt;if(st.wobbleIn<=0){st.wobbleIn=5+Math.random()*4;st.wobble=1;}
      st.wobble=Math.max(0,st.wobble-dt/.7);
      const wob=reduced?0:(Math.sin(st.t*18)*.07*st.wobble+Math.sin(P)*.08*walkW+(st.hopT>=0?Math.sin(st.hopT*Math.PI*4)*.14*st.hopK:0));
      B.body.rotation.z=wob;B.body.rotation.x=reduced?0:Math.sin(st.t*1.3)*.01;
      B.body.position.y=reduced?0:hopLift*.25;
      shadow.scale.setScalar(1);shadow.material.opacity=SHADOW_OPACITY;
      return;
    }
    // Body height: step bob, the snorbit's hop, a glimmr's float, hops.
    let lift;
    if(rig.petpetId==='snail')lift=0;
    else if(rig.hopper)lift=Math.max(0,Math.sin(P))*(.05+.02*v)*walkW;
    else lift=Math.abs(Math.sin(P))*(rig.cat?.009:.014)*walkW;
    const float=rig.floater?(.06+(reduced?0:Math.sin(st.t*2)*.035)):0;
    if(reduced)lift=0;
    const breathe=reduced?0:(1-walkW)*Math.sin(st.t*(st.expr.sleep>.5?2.8:5.6))*(st.expr.sleep>.5?.03:.018);
    const elevation=lift+hopLift;
    st.bobVel=dt>0?(elevation-st.lastBob)/dt:0;st.lastBob=elevation;
    const squash=reduced?0:clamp(st.bobVel*.14,-.024,.024)+hopSquash*.65-st.land*.11;
    const sy=(1+squash+breathe)*(1-.08*st.sit-.2*st.lie)*(1-.06*st.stretch),sxz=1/Math.sqrt(Math.max(.5,1+squash))*(1+.1*st.lie);
    // Breathing and squash only change the torso; the head, arms, wings and
    // tail ride on its top so nothing grows taller than the pet at rest.
    B.torso.scale.set(sxz,sy,sxz*(1+.08*st.stretch));
    for(const name of ['head','armL','armR','tail','wingL','wingR']){const r=B[name].userData.rest;B[name].position.set(r.x,r.y*Math.min(sy,1+breathe*.3),r.z);}
    // Tuck the chin down towards the scent. Otherwise the rear of the
    // skull and the tips of the ears tip up when a nose tilts forwards.
    B.head.position.y-=.029*st.sniff+.009*st.scratch;
    if(rig.petpetId==='snail'){B.head.position.y-=.16;B.head.position.z+=.09;}
    B.body.position.set(0,lift+hopLift+float-.05*st.sit-(rig.cat?.1:0)*st.lie,0);
    st.lean=approach(st.lean,reduced?0:v*.035*walkW,k);
    st.roll=approach(st.roll,reduced?0:clamp(-turnRate*.06,-.2,.2)*walkW,k);
    const shake=reduced?0:Math.sin(st.t*30)*.32*st.shake;
    // (A cat stretches long and low, not up on its hind legs.)
    B.body.rotation.set(st.lean+.22*st.sniff+.3*st.stretch*(rig.cat?.15:1)+(rig.cat?.08:.85)*st.lie,
      shake,st.roll+(rig.floater&&!reduced?Math.sin(st.t*8)*.025:0));
    // Head: look, sniff the floor, droop when tired or asleep, tilt to scratch.
    const nod=reduced?0:Math.sin(st.t*14)*.05*st.sniff;
    B.head.rotation.set(-st.lookPitch+.4*st.sniff+.3*st.lie+.12*st.expr.tired-.25*st.expr.yawn+nod-.3*st.stretch,st.lookYaw-shake*1.4,(reduced?0:Math.sin(st.t*9))*.05*st.scratch+.1*st.scratch);
    // Feet and arms.
    const A=reach*(lateral?.55:1)*walkW*(reduced?.5:1),lift2=(rig.cat?.08:.075)*walkW*(reduced?0:1);
    // A stance paw remembers its point on the floor. Inverting the current
    // parent transform keeps it there through yaw, strafing and body bob.
    const plant=(name,stance)=>{
      const bone=B[name],foot=st.feet[name];
      if(stance){
        if(!foot.stance){
          if(foot.lastWorld)foot.anchor.copy(foot.lastWorld);
          else{bone.parent.updateWorldMatrix(true,false);foot.anchor.copy(bone.position);bone.parent.localToWorld(foot.anchor);}
          bone.parent.updateWorldMatrix(true,false);bone.parent.worldToLocal(foot.local.copy(foot.anchor));bone.position.x=foot.local.x;bone.position.z=foot.local.z;
        }
        else{bone.parent.updateWorldMatrix(true,false);bone.parent.worldToLocal(foot.local.copy(foot.anchor));bone.position.x=foot.local.x;bone.position.z=foot.local.z;}
      }
      foot.stance=stance;
    };
    const hopFeet=rig.hopper;
    for(const [name,side,off] of [['legL',-1,0],['legR',1,Math.PI]]){
      const ph=P+(hopFeet?0:off),rest=B[name].userData.rest,step=footstep(ph,A,lift2);
      const poseY=rig.cat?-.13*st.sit-.18*st.lie:-.025*st.sit+.02*st.lie;
      B[name].position.set(rest.x*(rig.floater?.65:1+.2*st.lie)+step.z*st.strideX,rest.y+step.y+float+poseY+hopLift+(rig.hopper?lift:0)+st.airPose*.085+
        (rig.floater?.06:0)+(st.scratch&&side>0?.05*st.scratch:0),rest.z+step.z*st.strideZ+.05*st.sit+.08*st.lie-.08*st.stretch-(rig.floater?.08:0));
      // Toe roll eases out completely before the stance anchor engages.
      const roll=clamp((step.y-.004)*2.2,0,.17);
      B[name].rotation.x=rig.cat||reduced?0:-roll+.23*hopAir+.17*st.airPose;
      if(rig.petpetId==='snail')B[name].position.set(rest.x*.65,rest.y-.035,rest.z-.03);
      else plant(name,walkW>.1&&step.y<.004&&!st.airborne&&st.lie<.05&&st.sit<.05);
    }
    for(const [name,side,off] of [['armL',-1,Math.PI],['armR',1,0]]){
      const arm=B[name],rest=arm.userData.rest;
      if(rig.cat){
        const step=footstep(P+off,A,lift2*.85);
        arm.position.set(rest.x+step.z*st.strideX,rest.y+step.y-lift-.07*st.sit-.13*st.lie+hopAir*.04+st.airPose*.07,
          rest.z+step.z*st.strideZ+.08*st.stretch-.04*st.lie);
        arm.rotation.set(-.2*st.stretch,0,0);
        plant(name,walkW>.1&&step.y<.004&&!st.airborne&&st.lie<.05&&st.sit<.05);
      }else{
        arm.rotation.set((rig.petpetId==='snail'?0:reduced?0:-Math.sin(P+off)*.55*walkW)-1.1*st.stretch-.3*st.sit-.45*hopAir-.55*st.airPose,0,
          side*(.15*st.lie+(reduced?0:.08*st.shake*Math.sin(st.t*30))));
      }
    }
    // Soft ears follow the body with a small delay. The spring is gentler
    // on horned animals. Each ear turns towards a sound independently.
    if(rig.ears){
      const droop=.35*st.expr.tired+.45*st.expr.sad+.3*st.lie;
      const stiffness=sp==='flarn'||sp==='twiggle'?.18:1;
      st.earLag=approach(st.earLag,reduced?0:clamp(-st.bobVel*.52,-.29,.29),reduced?1:1-Math.exp(-dt*12));
      const flick=reduced?0:st.earLag+Math.sin(st.t*22)*.2*st.scratch;
      for(const side of [-1,1]){
        const twitch=reduced?0:.125*Math.pow(.5+.5*Math.cos(st.t*2.3+side*.32),28)*(1-st.expr.sleep);
        B[side<0?'earL':'earR'].rotation.set(stiffness*(flick+.2*droop+twitch),
          stiffness*(side*twitch+st.lookYaw*.18),-side*droop*stiffness);
      }
    }
    if(rig.tail){
      // Integrate the wag rate. Multiplying the absolute clock by a new
      // rate every frame made the tail jump whenever the pet cheered.
      st.tailPhase+=dt*(3+7*st.expr.happy+3*walkW);
      st.tailTurn=approach(st.tailTurn,reduced?0:clamp(-turnRate*.12,-.32,.32),k);
      const amplitude=reduced?0:(.15+.29*st.expr.happy+.1*walkW)*(1-st.lie*.8);
      B.tail.rotation.set(-.25*st.run+.6*st.fold+Math.cos(st.tailPhase)*amplitude*.16,
        Math.sin(st.tailPhase)*amplitude+st.tailTurn,0);
    }
    if(rig.wings){
      st.wingPhase+=dt*((rig.floater?14:8)+4*walkW+2*st.expr.happy);
      const amplitude=reduced?0:(rig.floater?.32:.1+.22*walkW+.24*st.expr.happy)*(1-st.fold);
      // An elliptical stroke pitches the leading edge during recovery.
      const flap=Math.sin(st.wingPhase)*amplitude,sweep=Math.cos(st.wingPhase)*amplitude*.62;
      B.wingL.rotation.set(sweep*.52,.9*st.fold-sweep,-flap);
      B.wingR.rotation.set(sweep*.52,-.9*st.fold+sweep,flap);
    }
    // Face: blink every few seconds; closed eyes when asleep; ^ ^ when happy.
    st.blinkIn-=dt;if(st.blinkIn<=0){st.blink=.14;st.blinkIn=2.5+Math.random()*3.5;}
    st.blink=Math.max(0,st.blink-dt);
    const closed=Math.max(st.expr.sleep,st.expr.happy);
    const open=(1-smooth(closed,0,.68))*(1-.96*Math.sin(st.blink*Math.PI/.14))*(1-.45*st.expr.tired);
    // Keep the lids over their sockets. Retire the iris completely before
    // opening the curved lids, so a second eye never shows through.
    if(open<.01)B.eyes.scale.setScalar(1e-4);
    else B.eyes.scale.set(1,open,1);
    const sleepy=smooth(st.expr.sleep,.46,.91),smiling=smooth(st.expr.happy,.46,.91);
    if(sleepy<.01)B.sleepEyes.scale.setScalar(1e-4);
    else B.sleepEyes.scale.set(1,sleepy,sleepy);
    if(smiling<.01)B.happyEyes.scale.setScalar(1e-4);
    else B.happyEyes.scale.set(1,smiling,smiling);
    const mouthOpen=Math.max(st.expr.yawn*1.35,st.expr.happy*.75);
    B.mouthOpen.scale.set(Math.max(1e-4,mouthOpen),Math.max(1e-4,mouthOpen*(1+st.expr.yawn*.6)),Math.max(1e-4,mouthOpen));
    B.mouth.scale.set(1,Math.max(1e-4,(1-st.expr.sad*1.6)*(1-st.expr.yawn)),1);
    // The contact shadow shrinks and fades while the body is off the floor.
    const air=hopLift+float+lift*.5;
    shadow.scale.setScalar(1-clamp(air*1.4,0,.45));
    // The plane belongs to the creature root. While a physical jump lifts
    // that root off the surface, fade the plane so it never hangs in midair.
    shadow.material.opacity=SHADOW_OPACITY*(1-clamp(air*2.2,0,.55))*(st.airborne?0:1-st.airPose);
    for(const [name,foot] of Object.entries(st.feet)){
      if(!foot.lastWorld)foot.lastWorld=new THREE.Vector3();
      B[name].getWorldPosition(foot.lastWorld);
    }
  }
  Object.assign(rig,{bones:B,skeleton,meshes,shadow,head:B.head,setExpression,setPose,look,hop,setAirborne,fold,setGrime,update,
    get state(){return {expression:st.want.expression,pose:{...st.want.pose},sleep:+st.expr.sleep.toFixed(2),happy:+st.expr.happy.toFixed(2)};}});
  root.userData.rig=rig;root.userData.head=B.head;
  // Older callers (and companions) still just say "time, walking?".
  root.userData.animate=(time,moving,reduced,speed)=>{
    const dt=st.lastTime===null?0:time-st.lastTime;st.lastTime=time;
    update(dt,{moving,speed:moving?(speed??.45):0,reduced});
  };
  return root;
}
// A stand-in pet carrying the materials every creature uses (the shared coat
// and the contact shadow), so the page can compile those shaders in parallel
// with the house's while loading. Take it out of the scene afterwards without
// disposing it, and the real pets reuse the compiled programs.
export function warmupCast(){
  const group=new THREE.Group();group.name='creature shader warm-up';
  const pet=creature({species:'blorb'});pet.scale.setScalar(PET_SCALE);group.add(pet);
  return group;
}
export function disposeCreature(root){
  const mats=new Set();
  root.traverse(m=>{if(m.material)mats.add(m.material);if(m.geometry&&!shared.has(m.geometry))m.geometry.dispose();if(m.isSkinnedMesh)m.skeleton?.dispose();});
  mats.forEach(m=>{if(m.map&&!m.map.userData.shared)m.map.dispose();m.dispose();});root.removeFromParent();
}
export function petpet(id){
  const palette={duckling:['#ffd863','#ff9f45'],snail:['#c99a6b','#ffe2bd'],blobbin:['#6fdc8c','#e0ffe9'],moth:['#c9a7f5','#fff0c9'],kit:['#ffb28a','#fff0e6'],hedge:['#8f684e','#e3cdae'],wisp:['#c6edff','#ffffff'],starling:['#ffd863','#fff8de']}[id]||['#ffe6a2','#fff8de'];
  // A small neutral body is a canvas for each companion's own silhouette;
  // the adult Blorb's round bear ears made a snail or bird look like a bear.
  const species={moth:'craepet',kit:'cat',wisp:'glimmr',hedge:'craepet',starling:'craepet',snail:'craepet',duckling:'craepet',blobbin:'craepet'}[id]||'craepet';
  const extras=[];
  const add=(bone,pos,size,color,shape=sphere,rot=null,kind='detail')=>extras.push({bone,pos,size,color,shape,rot,kind});
  if(id==='duckling'){
    add('head',[0,.554,.288],[.119,.039,.114],'#b35630',sphere);
    for(const s of [-1,1]){
      add('head',[s*.048,.634,.348],[.010,.007,.016],'#974a30',smallSphere);
      add('head',[s*.033,.871,.003],[.045,.089,.036],palette[0],sphere,[.3,0,-.48],'fur');
    }
    add('head',[0,.59,.30],[.13,.055,.11],'#ef8b3f',roundSphere);
    for(const s of [-1,1]){for(let j=0;j<3;j++)add('wing'+(s<0?'L':'R'),[s*.145,.431-j*.047,.04],[s*(.244-.027*j),.236,.217],
        j===2?'#e8ac4d':palette[0],leaf,[.16,.42*s,s*(.16-j*.16)],'fur');
      const foot='leg'+(s<0?'L':'R');
      add(foot,[s*.127,.022,.11],[s*.132,.104,.163],'#ec8a37',webFoot);
      add(foot,[0,0,0],[s,1,1],'#e28635',loft('duck ankle',[[17,23,126,-8,127],[47,39,81,-33,124],
        [106,27,5,-57,116],[177,33,18,-58,108],[246,43,37,-61,96]]));
    }
    add('tail',[0,.40,-.27],[.11,.09,.13],palette[0],cone,[-.7,0,0],'fur');
  }else if(id==='snail'){
    // A continuous low sole replaces the feet, following the body as it glides.
    add('body',[0,0,0],[1,1,1],palette[0],loft('snail foot',[[0,157,324,-224],[22,213,379,-317],
      [74,226,368,-308],[151,160,303,-196],[226,103,231,-43],[295,26,168,73]],{
      paint:(x,y,z)=>[1-smooth(y,.037,.092),.88]}));
    add('body',[0,.415,-.205],[.315,.328,.31],'#e6ba7b',roundSphere);
    for(let j=-1;j<=1;j++){
      add('body',[0,.415,-.205+j*.081],[.304*(1-j*j*.029),.319*(1-j*j*.029),.131],
        '#df9758',new THREE.TorusGeometry(1,.047,5,28));
    }
    // Inset the coil into the shell along the surface normal.
    const coil=[];
    for(let j=0;j<=32;j++){
      const a=j*.37,r=.015+j*.008;
      coil.push([Math.sin(a)*r,.415+Math.cos(a)*r,-.205-.31*Math.sqrt(1-(r/.32)**2)]);
    }
    add('body',[0,0,0],[1,1,1],'#98664f',taperedTube(coil,.012,2));
    for(const s of [-1,1]){
      add('head',[s*.11,.932,.09],[.018,.129,.018],palette[0],sphere,null,'fur');
      add('head',[s*.11,1.05,.09],[.045,.045,.045],'#fff7e6');
    }
  }else if(id==='hedge'){
    for(let i=0;i<85;i++){
      const a=i*2.399,y=.236+(i%8)*.088;
      add(y>.52?'head':'body',[Math.cos(a)*.182,y,-.07-Math.abs(Math.sin(a))*.101],
        [.047,.197,.043],i%3?'#70513e':'#ac7556',cone,[-.87,0,-Math.cos(a)*1.02]);
    }
    add('head',[0,.60,.262],[.045,.032,.038],'#3b2d29',noseLeather);
  }else if(id==='moth'){
    for(const s of [-1,1]){add('wing'+(s<0?'L':'R'),[s*.40,.55,-.09],[.23,.21,.025],'#eee0ff',roundSphere,[0,0,s*.25]);
      add('wing'+(s<0?'L':'R'),[s*.293,.393,-.10],[.204,.125,.025],'#aa83d6',roundSphere,[0,0,-s*.25]);
      const wing='wing'+(s<0?'L':'R');
      for(const [x,y] of [[.556,.515],[.502,.457],[.429,.379],[.34,.33]])add(wing,[s*x,y,-.09],[.027,.025,.038],'#fff6bb',smallSphere);
      add(wing,[s*.47,.596,-.09],[.096,.089,.035],'#a775c7',sphere);
      add(wing,[s*.47,.596,-.09],[.053,.051,.039],'#ffdb95',sphere);
      add('head',[0,0,0],[1,1,1],'#785c91',taperedTube([[s*.08,.82,0],[s*.11,.98,0],[s*.19,1.05,0]],.018,.68));
      add('head',[s*.19,1.05,0],[.03,.03,.03],'#fff3ca',sphere);
    }
  }else if(id==='starling'){
    add('torso',[0,.383,.187],[.069,.069,.076],'#e6a021',star);
    add('head',[0,.598,.271],[.071,.146,.053],'#d88935',cone,[Math.PI/2,0,0]);
    for(const s of [-1,1])for(let j=0;j<5;j++){
      add('wing'+(s<0?'L':'R'),[s*(.089+j*.017),.469-j*.029,-.079],[s*(.489-j*.049),.192-j*.014,.14],
        ['#de7e36','#ef9641','#edb83f','#f7cc61','#ffdf8a'][j],leaf,[0,0,s*(.52-j*.136)]);
    }
    for(const s of [-1,0,1])add('tail',[s*.048,.269,-.132],[.336,.152,.142],s?'#c76b29':'#ea9639',leaf,[0,1.569+s*.19,.31]);
  }else if(id==='wisp'){
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;add('head',[Math.cos(a)*.106,.848,Math.sin(a)*.083],[.04,.08,.04],'#f9ffff',roundSphere,null,'fur');}
  }else if(id==='blobbin'){
    for(const s of [-1,1]){add('head',[s*.15,.92,0],[.035,.15,.035],palette[0],sphere,null,'fur');
      add('head',[s*.15,.99,0],[.075,.075,.06],palette[1],roundSphere);
    }
  }
  const winged=['duckling','moth','starling'].includes(id);
  const root=creature({species,winged,webbed:id==='duckling',bird:id==='duckling'||id==='starling',sliding:id==='snail'},{body:palette[0],accent:palette[1]},extras);root.scale.setScalar(.35);
  const rig=root.userData.rig;rig.petpetId=id;
  if(winged)rig.wings=true;
  if(id==='duckling')rig.bones.head.scale.set(.85,.85,.85);
  if(id==='snail')rig.bones.head.scale.set(.79,.72,.86);
  if(id==='hedge')rig.bones.head.scale.set(.97,.97,.98);
  if(id==='blobbin')rig.bones.head.scale.set(1.2,.75,1);
  // Its small world scale makes each planted stride shorter, so its paws
  // naturally cycle faster while keeping up with the owner.
  return root;
}
// A small cream name pill (the HUD's own look), sized to its text.
export function labelSprite(text,color='#3b2e25'){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const font='800 44px ui-rounded,"Nunito","Trebuchet MS",system-ui,sans-serif';ctx.font=font;
  const w=Math.min(1000,Math.ceil(ctx.measureText(text).width)+64),h=76;canvas.width=w;canvas.height=h;
  ctx.font=font;ctx.fillStyle='#fff8ec';ctx.strokeStyle='#e8dcc8';ctx.lineWidth=5;
  ctx.beginPath();ctx.roundRect(3,3,w-6,h-6,(h-6)/2);ctx.fill();ctx.stroke();
  ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2+2,w-40);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:true,transparent:true}));s.scale.set(.3*w/h,.3,1);s.userData.aspect=w/h;return s;
}
