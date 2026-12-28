import * as THREE from './vendor/three.module.min.js';
import {christmasWeek,onChristmasEnd} from './christmas-week.mjs';
import {bulbMap} from './christmas-tree.mjs';
import {flowerPatch,gardenShrub,mergePlantParts,nativeTrees,turf} from './jungle.mjs?v=20261226-seasons';
import {lots,neighborhoodBoxes,grandmaStreetGround} from './neighborhood-layout.mjs?v=20261129-grandma-west';
import {disposeCreature} from './creatures.mjs?v=20261228-models';
import {furnishing} from './furnishings.mjs?v=20261228-models';
// Craepet Street: an imaginary lane of little cottages beyond the real front
// yard, one per family profile. The walking colliders are the plain boxes in
// neighborhood-layout.mjs (tests use them); everything drawn here is dressing
// around them — gabled roofs, trim, framed windows with shutters and flower
// boxes, an open coloured door, chimneys, bushes, mailboxes and street lamps —
// merged into a handful of draw calls. Walls, floor and roof take each
// resident's saved home colours.

// Static pieces built once and merged: each part is a box/shape geometry with
// a transform and a colour, written into one vertex-coloured mesh.
function mergeParts(parts){
  let count=0;
  const baked=parts.map(p=>{const g=p.geo.index?p.geo.toNonIndexed():p.geo.clone();p.geo.dispose();g.applyMatrix4(p.matrix);count+=g.attributes.position.count;return {g,color:p.color};});
  const pos=new Float32Array(count*3),nor=new Float32Array(count*3),col=new Float32Array(count*3);
  let o=0;const c=new THREE.Color();
  for(const {g,color} of baked){
    const n=g.attributes.position.count;pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);
    if(g.attributes.color)col.set(g.attributes.color.array,o*3);
    else if(color){c.set(color);for(let i=0;i<n;i++)col.set([c.r,c.g,c.b],(o+i)*3);}
    o+=n;g.dispose();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  geo.computeBoundingSphere();return geo;
}
const q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1);
function part(geo,x,y,z,color,rx=0,ry=0,rz=0){return {geo,color,matrix:new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one)};}
const box=(w,h,d,x,y,z,color,rx,ry,rz)=>part(new THREE.BoxGeometry(w,h,d),x,y,z,color,rx,ry,rz);
const ball=(r,x,y,z,color,sy=1)=>{const g=new THREE.SphereGeometry(r,7,5);g.scale(1,sy,1);return part(g,x,y,z,color);};
const cyl=(r,h,x,y,z,color)=>part(new THREE.CylinderGeometry(r,r,h,10),x,y,z,color);
function gable(width,rise,depth,x,y,z,color){
  const s=new THREE.Shape();s.moveTo(-width/2,0);s.lineTo(width/2,0);s.lineTo(0,rise);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false});g.translate(0,0,-depth/2);return part(g,x,y,z,color);
}

// A painted wooden sign on posts, standing in the world like a real street
// sign, instead of a floating UI tag. The board's face is redrawn when a
// resident's pet or home changes.
function signBoard(width,height,posts,props,at){
  const canvas=document.createElement('canvas');canvas.width=Math.round(256*width/height);canvas.height=256;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const wood=new THREE.MeshStandardMaterial({color:'#9a6b45',roughness:.85}),face=new THREE.MeshStandardMaterial({map:texture,roughness:.8});
  const board=new THREE.Mesh(new THREE.BoxGeometry(width,height,.05),[wood,wood,wood,wood,face,face]);
  board.position.set(at.x,at.y+.95+height/2,at.z);board.castShadow=true;
  for(const x of posts)props.push(box(.07,.95,.07,at.x+x,at.y+.475,at.z,'#8a5d3a'));
  props.push(box(width+.06,.045,.095,at.x,at.y+.95+height,at.z,'#6c4738'));
  function draw(title,sub){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    ctx.fillStyle='#fff3dd';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#c99a6a';ctx.lineWidth=14;ctx.strokeRect(7,7,w-14,h-14);
    ctx.fillStyle='#3b2e25';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='800 92px ui-rounded,"Nunito","Trebuchet MS",system-ui,sans-serif';ctx.fillText(title,w/2,sub?h*.38:h/2,w-60);
    if(sub){ctx.fillStyle='#6e5d4f';ctx.font='700 58px ui-rounded,"Nunito","Trebuchet MS",system-ui,sans-serif';ctx.fillText(sub,w/2,h*.74,w-60);}
    texture.needsUpdate=true;
  }
  return {board,draw};
}

const DOORS=['#e27d6a','#3f8f8a','#e0b04a','#6f8fd0','#d49aa0','#7fae5a','#b0567a'];
const FLOWERS=['#f29fb7','#f6d25c','#ffffff','#b58ee0','#ef8a6a'];
const TRIM='#f5efe3',GROUND=-.82;

// Three seamless swatches shared by all seven lots. The saved wall and
// roof colours are multiplied in the material, never baked into these
// textures. World-space metres keep the clapboards aligned across gables.
function surfaceTexture(kind){
  const n=256,data=new Uint8Array(n*n*4);
  // A private stream keeps the renderer and the rest of the game independent.
  let state=91842;
  const jitter=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let value;
    if(kind==='siding'){
      const board=y%32;
      value=board<2?150:board<5?192+board*6:251-board*.65;
      value+=jitter()*5-2.5;
    }else if(kind==='boards'){
      // Stagger the joins. The grain and narrow bevel on each board repeat
      // seamlessly, leaving the owner's saved floor colour in the material.
      const row=Math.floor(y/32),offset=(row*71)%256;
      const grain=Math.sin(y*1.6+2*Math.sin(x*Math.PI/64)+row*17);
      value=(y%32<2||(x+offset)%256<2)?142:230+grain*6+14*Math.sin(7*row)+jitter()*4;
    }else if(kind==='slates'){
      const row=Math.floor(y/32),col=(x+(row%2)*16)%32;
      value=y%32<3?122:col<2?162:203+25*Math.sin(row*33+Math.floor((x+(row%2)*16)/32)%8*11);
      value+=jitter()*12;
    }else{
      const u=x*2*Math.PI/n,v=y*2*Math.PI/n;
      value=200+16*Math.sin(3*u+Math.cos(v*7))+12*Math.sin(v*6+u)+jitter()*25;
    }
    const i=(y*n+x)*4;
    data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
  }
  if(kind==='lawn'){
    for(let i=0;i<12400;i++){
      const x=jitter()*n,y=jitter()*n,length=jitter()*4+2,bend=jitter()*1.3-.65;
      const value=124+112*jitter();
      for(let j=0;j<length;j++){
        const k=4*(((Math.floor(y+j)+n)%n)*n+(Math.floor(x+j*bend)+n)%n);
        data[k]=value;data[k+1]=value+13;data[k+2]=value*.78;
      }
    }
  }
  const map=new THREE.DataTexture(data,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return map;
}
function project(geo,mode){
  const p=geo.attributes.position,n=geo.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(mode==='siding'){
      uv[i*2]=(Math.abs(n.getX(i))>.5?z:x)/2;uv[i*2+1]=(y-GROUND)/1.46;
    }else if(mode==='slates'){
      uv[i*2]=z/2.5;uv[i*2+1]=(y-1.7)/1.1;
    }else{
      uv[i*2]=x/3.5;uv[i*2+1]=z/3.5;
    }
  }
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));return geo;
}

// Timber window boxes stay in the architecture batch. Planting can
// change at a season boundary without touching houses, lights or saves.
function cottageGarden(trees,season){
  const plants=trees.leaves(season),flowers=season==='spring'||season==='summer';
  lots.forEach(({x,z},i)=>{
    const front=z-2.5,hues=[2,1,0].map(offset=>FLOWERS[(i+offset)%FLOWERS.length]);
    for(const side of [-1,1]){
      const wx=x+side*1.48;
      if(flowers){
        plants.push(flowerPatch(wx,.15,front-.19,.81,.13,.22,8,216*i+side,hues));
        plants.push(flowerPatch(x+side*1.61,GROUND,front-1.05,1.4,.22,.39,10,i*91+side,hues));
        plants.push(flowerPatch(x+side*1.86,GROUND,front-2.67,1.51,.35,.29,11,i*45+side,hues));
        plants.push(flowerPatch(x+side*.82,GROUND,front-1.75,.17,.9,.13,5,i*51+side,['#eee48a','#fffddd']));
      }
      // Low evergreen foundation planting, muted in winter.
      for(let k=0;k<4;k++){
        const s=.25+.11*Math.sin(i+side+k)**2;
        const xx=x+side*(1.13+.35*k),zz=front-.56-.22*Math.cos(k+1);
        const c=season==='winter'?'#42634c':['#6a9e39','#689049','#93b749','#699c5f'][k];
        plants.push(gardenShrub(xx,GROUND+s*.62,zz,s,c));
      }
    }
  });
  const garden=mergePlantParts(plants);
  garden.deleteAttribute('sway');
  return garden;
}

// Seven cottages share one batch of depth-tested halos. Cable and tinted
// glass go in the existing opaque street batch so the bulbs have a shape
// against daylight too. The strings follow the gables with slack between
// hooks and a second, lower swag running under each attic window.
function lightStrings(group,props){
  const bulbs=[],colors=[],palette=[0xff234d,0xffb224,0x20e59c,0xffde81,0x448bff,0xff6040];
  function strand(x,y,z,half,rise,sag,n,offset){
    const cable=[];
    for(let i=0;i<=n;i++){
      const t=2*i/n-1;
      const p=new THREE.Vector3(x+half*t,y+rise*(1-Math.abs(t))-sag*Math.abs(Math.sin(t*Math.PI)),z);
      cable.push(p);
      const hue=palette[(i+offset)%palette.length];
      const point=p.clone().add(new THREE.Vector3(0,-.043,-.012));
      props.push(part(new THREE.OctahedronGeometry(.039).scale(1,1.45,1),point.x,point.y,point.z,hue));
      bulbs.push(point.x,point.y,point.z-.044);
      colors.push(...new THREE.Color(hue).multiplyScalar(2.6).toArray());
    }
    props.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cable),n,.009,4),0,0,0,'#234936'));
  }
  lots.forEach(({x,z},i)=>{
    strand(x,1.76,z-3,2.67,1.45,.072,26,i);
    strand(x,1.72,z-2.69,2.35,0,.16,20,i+3);
  });
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(bulbs,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const lights=new THREE.Points(geometry,new THREE.PointsMaterial({
    map:bulbMap(THREE),size:1.04,transparent:true,depthWrite:false,
    vertexColors:true,blending:THREE.AdditiveBlending,toneMapped:false
  }));
  lights.name='Craepet Street / Christmas lights';
  group.add(lights);
  return lights;
}

// Give each door an identifiable porch and carry its colour into the room.
// All trim goes into the existing street batch, outside the walkable opening.
function porch(props,glass,glow,x,front,i,door){
  const iron='#354753',oak='#8a533a',brass='#edb34f',tile='#765052';
  const y=1.48,z=front-.42;
  if(i%2){
    // Shallow curved metal hood with contrasting standing seams.
    const hood=new THREE.CylinderGeometry(.95,.95,.92,12,1,true,-1.04,2.08);
    // The underside is visible as a pet walks under the hood.
    const lining=hood.clone(),indices=lining.index.array;
    for(let j=0;j<indices.length;j+=3)[indices[j],indices[j+1]]=[indices[j+1],indices[j]];
    lining.computeVertexNormals();
    props.push(part(hood,x,1.01,z,tile,-Math.PI/2),part(lining,x,1.01,z,oak,-Math.PI/2));
    for(const depth of [-.46,-.19,.08,.35]){
      props.push(part(new THREE.TorusGeometry(.952,.024,5,14,2.08),x,1.01,z+depth,TRIM,0,0,Math.PI/2-1.04));
    }
  }else{
    const rise=i%3===0?.39:.275,pitch=Math.atan2(rise,.88);
    for(const s of [-1,1]){
      props.push(box(Math.hypot(.88,rise)+.08,.069,.92,x+s*.44,y+rise*.5,z,tile,0,0,-s*pitch));
      props.push(box(Math.hypot(.88,rise)+.08,.093,.057,x+s*.44,y+rise*.5,z-.46,TRIM,0,0,-s*pitch));
    }
    props.push(gable(1.68,rise,.06,x,y-.021,z-.414,door));
    for(let j=-1;j<=1;j++)props.push(box(.09,.09,.024,x+j*.184,y+.092,z-.45,TRIM,0,0,Math.PI/4));
  }
  props.push(box(1.69,.078,.09,x,y-.025,z-.42,TRIM));
  for(const side of [-1,1]){
    const post=x+side*.752;
    props.push(box(.077,.61,.081,post,y-.301,front-.134,oak),
      box(.078,.077,.801,post,y-.082,z,oak),
      box(.062,.065,.734,post,y-.323,z,TRIM,.755));
  }
  // A small copper hanging light and a doormat with an inlaid paw.
  props.push(cyl(.018,.15,x,1.478,z,iron),cyl(.085,.028,x,1.403,z,iron));
  glow.push(ball(.068,x,1.346,z,null,1.14));
  props.push(ball(.089,x,GROUND+.092,front-.273,'#5b3831',.048));
  for(let j=0;j<4;j++){
    const a=(j-1.5)*.702;
    props.push(ball(.036,x+.135*Math.sin(a),GROUND+.092,front-.278-.141*Math.cos(a),'#5b3831',.108));
  }
  // Interior skirting and a divided window on the back wall. The small
  // contrast band on the round rug is visible from the follow camera.
  const back=front+4.88;
  props.push(box(4.42,.139,.061,x,GROUND+.104,back,TRIM),
    part(new THREE.TorusGeometry(.914,.027,5,32).scale(1,1,.19),x,GROUND+.050,front+2.7,TRIM,Math.PI/2));
  glass.push(box(1.28,.79,.024,x,.695,back));
  for(const s of [-1,0,1]){
    props.push(box(.053,.868,.061,x+s*.66,.695,back-.021,TRIM),
      box(1.375,.047,.064,x,.695+s*.413,back-.021,TRIM));
    if(s)props.push(
      box(.064,.14,4.8,x+s*2.171,GROUND+.104,front+2.5,TRIM),
      box(.081,.12,4.8,x+s*2.16,1.59,front+2.5,oak),
      box(.085,.052,4.8,x+s*2.157,1.522,front+2.5,TRIM),
      box(.266,.919,.12,x+s*.823,.721,back-.015,door),
      box(.317,.039,.135,x+s*.823,.612,back-.015,brass));
  }
  props.push(box(4.36,.121,.1,x,1.59,back-.021,oak),
    box(4.36,.052,.105,x,1.522,back-.023,TRIM));
  // A frosted pendant above the rug, in the existing lantern batch.
  props.push(cyl(.014,.366,x,1.494,front+2.7,iron),cyl(.089,.036,x,1.32,front+2.7,brass),
    part(new THREE.CylinderGeometry(.085,.261,.175,12,1,true),x,1.214,front+2.7,door));
  glow.push(ball(.155,x,1.157,front+2.7,null,.71));
  props.push(box(1.893,.055,.153,x,1.192,back-.047,oak),box(1.49,.063,.2,x,.268,back-.057,TRIM));
}

export function createNeighborhood(scene,world,season='summer'){
  world.addBoxes(neighborhoodBoxes);
  const group=new THREE.Group();group.name='Craepet street';scene.add(group);
  const props=[],glass=[],glow=[],sites=[];
  const siding=surfaceTexture('siding'),slates=surfaceTexture('slates'),lawn=surfaceTexture('lawn');
  const boards=surfaceTexture('boards');boards.repeat.set(2.5,3);
  const grass=new THREE.MeshStandardMaterial({color:turf[season],roughness:1,map:lawn});
  const plain=color=>new THREE.MeshStandardMaterial({color,roughness:.9});
  function mesh(geo,material,{shadow=true}={}){const m=new THREE.Mesh(geo,material);m.castShadow=shadow;m.receiveShadow=true;group.add(m);return m;}
  // Street, pavement, curbs and a dashed centre line.
  const ground=neighborhoodBoxes.find(b=>b.name==='Neighborhood ground');
  mesh(project(new THREE.BoxGeometry(...ground.max.map((v,i)=>v-ground.min[i])),'lawn'),grass).position.set(...ground.max.map((v,i)=>(v+ground.min[i])/2));
  // The lane itself is the real street at the edge of the house model (grey
  // asphalt from the export); this adds its curbs and the cottages' pavement.
  props.push(box(47,.02,1.5,8,GROUND+.019,20.25,'#e5dac4'));
  for(const z of [16.08,19.12])props.push(box(47,.06,.12,8,GROUND+.03,z,'#d9d4c9'));
  // Extend the lane and sidewalk as one continuous route to the west.
  // Keep turf just below the porch and path tops; walking surface is unchanged.
  mesh(project(new THREE.BoxGeometry(...grandmaStreetGround.max.map((v,i)=>v-grandmaStreetGround.min[i])),'lawn'),grass).position.set(...grandmaStreetGround.max.map((v,i)=>(v+grandmaStreetGround.min[i])/2-(i===1?.009:0)));
  props.push(box(20,.02,3.04,-25.5,GROUND+.012,17.60,'#636765'));
  props.push(box(20,.02,1.5,-25.5,GROUND+.019,20.25,'#e5dac4'));
  for(const z of [16.08,19.12])props.push(box(20,.06,.12,-25.5,GROUND+.03,z,'#d9d4c9'));
  for(let x=-34;x<=-16;x+=3)props.push(box(1.3,.008,.065,x,GROUND+.029,17.60,'#dfd39c'));
  props.push(box(1.38,.024,.52,-24.83,GROUND+.018,21.23,'#d4c6b1'));
  const grandmaSign=signBoard(1.8,.38,[-.70,.70],props,new THREE.Vector3(-22.70,GROUND+.02,20.72));
  group.add(grandmaSign.board);grandmaSign.draw("Grandma's house");
  const homes=new Map();
  lots.forEach((p,i)=>{
    const {x,z}=p,front=z-2.5,door=DOORS[i%DOORS.length];
    const walls=neighborhoodBoxes.filter(b=>b.name.startsWith(p.id+' ')&&!/ceiling/.test(b.name));
    // Outside walls from the collider boxes (one mesh per cottage, recoloured
    // by the resident's style), plus a slightly lit inner lining so a visit
    // reads as a warm room rather than a grey box.
    const outer=mergeParts(walls.map(b=>box(...b.max.map((v,k)=>v-b.min[k]+(k===1?.04:0)),...b.max.map((v,k)=>(v+b.min[k])/2+(k===1?.02:0)))));
    const wallMat=plain('#f0dbab'),lining=new THREE.MeshStandardMaterial({color:'#f0dbab',roughness:.95,emissive:'#f0dbab',emissiveIntensity:.22});
    wallMat.map=siding;mesh(project(outer,'siding'),wallMat);
    mesh(mergeParts([box(4.42,2.5,.02,x,.43,z+2.41),box(.02,2.5,4.82,x-2.21,.43,z),box(.02,2.5,4.82,x+2.21,.43,z),
      box(1.6,2.5,.02,x-1.48,.43,front+.09),box(1.6,2.5,.02,x+1.48,.43,front+.09),box(1.2,.44,.02,x,1.46,front+.09),box(4.44,.02,4.84,x,1.7,z)]),lining,{shadow:false});
    const floorMat=plain('#ceaa7f'),roofMat=new THREE.MeshStandardMaterial({color:'#7c9b92',roughness:.8}),rugMat=plain(door);
    floorMat.map=boards;
    mesh(new THREE.BoxGeometry(4.44,.025,4.83),floorMat).position.set(x,GROUND+.024,z);
    const rug=mesh(new THREE.CylinderGeometry(1.05,1.05,.012,28),rugMat,{shadow:false});rug.position.set(x,GROUND+.043,z+.2);
    // Gabled roof: two sloped slabs with overhanging eaves, gable ends in the
    // wall colour, facing the street like a storybook cottage.
    const half=2.68,rise=1.45,run=Math.hypot(half,rise),pitch=Math.atan2(rise,half),eave=1.72;
    const roof=mergeParts([box(run+.14,.12,5.8,x-half/2,eave+rise/2+.04,z,null,0,0,pitch),box(run+.14,.12,5.8,x+half/2,eave+rise/2+.04,z,null,0,0,-pitch)]);
    roofMat.map=slates;mesh(project(roof,'slates'),roofMat);
    const gables=mergeParts([gable(4.76,rise-.02,.12,x,eave,front+.02),gable(4.76,rise-.02,.12,x,eave,z+2.48)]);
    mesh(project(gables,'siding'),wallMat);
    // Trim, frames, doorstep, foundation and chimney.
    const stone='#b9b1a4';props.push(box(4.9,.16,.12,x,GROUND+.07,z+2.62,stone),box(.12,.16,5.3,x-2.44,GROUND+.07,z,stone),box(.12,.16,5.3,x+2.44,GROUND+.07,z,stone),box(1.72,.16,.12,x-1.54,GROUND+.07,front-.11,stone),box(1.72,.16,.12,x+1.54,GROUND+.07,front-.11,stone));
    for(const sx of [-1,1])for(const sz of [-1,1])props.push(box(.1,2.56,.1,x+sx*2.36,.45,z+sz*2.56,TRIM));
    props.push(box(.1,2.12,.08,x-.62,GROUND+1.06,front-.07,TRIM),box(.1,2.12,.08,x+.62,GROUND+1.06,front-.07,TRIM),box(1.44,.12,.09,x,GROUND+2.14,front-.07,TRIM));
    props.push(box(1.3,.025,3,x,GROUND+.022,22.5,'#e2d6bd'));
    props.push(box(1.4,.08,.5,x,GROUND+.04,front-.3,'#c8bfb1'),box(.9,.012,.55,x,GROUND+.086,front-.32,'#a4724d'));
    props.push(box(.46,1.3,.46,x+1.25,2.75,z+1.3,'#b0674f'),box(.56,.1,.56,x+1.25,3.43,z+1.3,'#8e5340'));
    porch(props,glass,glow,x,front,i,door);
    // Courses of brick under the pot, with a shadow inside its lip.
    for(let j=0;j<6;j++)props.push(box(.462,.014,.462,x+1.25,2.69+j*.122,z+1.3,'#dc9982'));
    props.push(cyl(.148,.272,x+1.25,3.592,z+1.3,'#a4553d'),
      cyl(.171,.075,x+1.25,3.731,z+1.3,'#be7053'),cyl(.123,.007,x+1.25,3.771,z+1.3,'#492f29'));
    // The door stands open inwards; its colour runs through the shutters.
    const hinge=new THREE.Vector3(x-.58,GROUND+1.0,front+.1);
    props.push(box(.92,2.0,.05,hinge.x+.45*Math.cos(-1.4),hinge.y,hinge.z-.45*Math.sin(-1.4),door,0,-1.4,0));
    props.push(ball(.035,hinge.x+.8*Math.cos(-1.4)+.04,GROUND+.95,hinge.z-.8*Math.sin(-1.4),'#e9c46a'));
    for(const sx of [-1,1]){
      const wx=x+sx*1.48,wy=.6,wz=front-.09;
      glass.push(box(.72,.75,.02,wx,wy,front-.085));
      props.push(box(.84,.06,.05,wx,wy+.41,wz,TRIM),box(.84,.06,.05,wx,wy-.41,wz,TRIM),box(.06,.82,.05,wx-.41,wy,wz,TRIM),box(.06,.82,.05,wx+.41,wy,wz,TRIM),box(.04,.76,.04,wx,wy,wz-.01,TRIM),box(.74,.04,.04,wx,wy,wz-.01,TRIM));
      props.push(box(.3,.84,.04,wx-.6,wy,wz+.01,door),box(.3,.84,.04,wx+.6,wy,wz+.01,door));
      props.push(box(.86,.17,.2,wx,wy-.53,front-.17,'#9c6b45'));
      for(const edge of [-1,1]){
        const sw=wx+edge*.6;
        for(let k=0;k<6;k++)props.push(box(.23,.055,.033,sw,wy-.31+k*.124,wz-.02,door,.31));
      }
      props.push(box(.91,.036,.24,wx,.14,front-.18,'#c78b53'),
        box(.8,.025,.18,wx,.153,front-.17,'#493121'));
      for(const b of [-1,1])props.push(box(.04,.18,.016,wx+b*.29,.064,front-.28,'#69422e'));
      // Side windows.
      const sxw=x+sx*2.39;
      glass.push(box(.02,.75,.9,sxw,wy,z+.4));
      props.push(box(.05,.06,1.02,sxw+sx*.01,wy+.41,z+.4,TRIM),box(.05,.06,1.02,sxw+sx*.01,wy-.41,z+.4,TRIM),box(.05,.82,.06,sxw+sx*.01,wy,z-.1,TRIM),box(.05,.82,.06,sxw+sx*.01,wy,z+.9,TRIM));
    }

    // A glazed attic roundel and deep cream bargeboards under the eaves.
    for(const side of [-1,1]){
      props.push(box(run+.12,.14,.1,x+side*half/2,eave+rise/2+.03,z-2.91,TRIM,0,0,-side*pitch));
      props.push(box(.095,.16,5.8,x+side*half,eave+.03,z,TRIM));
    }
    props.push(box(4.78,.085,.1,x,eave,front-.1,TRIM));
    props.push(part(new THREE.TorusGeometry(.316,.048,5,24),x,2.28,front-.12,TRIM));
    glass.push(part(new THREE.CircleGeometry(.302,24),x,2.28,front-.108,null,0,Math.PI));
    props.push(box(.58,.037,.04,x,2.28,front-.134,TRIM),box(.037,.58,.04,x,2.28,front-.134,TRIM));
    for(const side of [-1,1])props.push(box(.095,.035,2.55,x+side*.677,GROUND+.022,22.27,'#967b68'));
    for(let k=0;k<5;k++)props.push(box(1.28,.006,.014,x,GROUND+.035,21+k*.54,'#9d8e77'));
    // Mailbox by the path.
    props.push(box(.06,1.0,.06,x-.95,GROUND+.5,front-2.3,'#8a5d3a'),
      box(.34,.19,.46,x-.95,GROUND+1.06,front-2.3,door),
      part(new THREE.CylinderGeometry(.17,.17,.46,12,1,false,0,Math.PI).rotateY(-Math.PI/2),x-.95,GROUND+1.15,front-2.3,door,-Math.PI/2),
      box(.018,.18,.02,x-.77,GROUND+1.2,front-2.24,'#a82c2e'),
      box(.018,.075,.11,x-.77,GROUND+1.29,front-2.19,'#e03b38'),
      box(.09,.03,.028,x-.95,GROUND+1.14,front-2.54,'#e7b65a'));
    const home={walls:[wallMat],lining,floor:floorMat,roof:roofMat,rug:rugMat,decor:new THREE.Group(),key:''};
    group.add(home.decor);
    home.sign=signBoard(1.2,.34,[-.45,.45],props,new THREE.Vector3(x+1.55,GROUND+.02,23.3));group.add(home.sign.board);home.sign.draw(p.name+"'s house");
    homes.set(p.id,home);
  });
  // Lanterns with brass collars and flared bases.
  for(let k=0;k<=lots.length;k++){
    const lx=lots[0].x-3+k*6,z=21.1,iron='#334542';
    props.push(cyl(.046,2.37,lx,GROUND+1.18,z,iron),cyl(.12,.14,lx,GROUND+.07,z,iron),
      part(new THREE.CylinderGeometry(.051,.105,.36,8),lx,GROUND+.29,z,iron),
      cyl(.076,.06,lx,GROUND+.46,z,'#cd9846'),cyl(.16,.08,lx,GROUND+2.28,z,iron),
      part(new THREE.ConeGeometry(.23,.18,8),lx,GROUND+2.74,z,iron),ball(.05,lx,GROUND+2.86,z,'#b68a43'));
    for(const a of [0,1,2,3])props.push(cyl(.014,.34,lx+.14*Math.cos(a*Math.PI/2),GROUND+2.48,z+.14*Math.sin(a*Math.PI/2),iron));
    glow.push(cyl(.135,.33,lx,GROUND+2.48,z));
    sites.push({x:lx,z:30.6+(k%2)*.8,h:5.5+.33*(k%3),radius:1.82,street:true,seed:89+k,evergreen:k%4===2});
    if(k%2===0)sites.push({x:lx,z:22.36,h:4+.25*(k%3),radius:1.26,street:true,seed:104+k});
  }
  for(let k=0;k<44;k++)props.push(box(.015,.003,1.48,-34.5+k*1.5,GROUND+.03,20.25,'#a49c91'));
  const trees=nativeTrees(sites);
  props.push(trees.trunk);
  const garden=mesh(cottageGarden(trees,season),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,side:THREE.DoubleSide}));
  function setSeason(next){
    if(next===season||!Object.hasOwn(turf,next))return;
    const previous=garden.geometry;
    garden.geometry=cottageGarden(trees,next);
    previous.dispose();
    grass.color.set(turf[next]);
    season=next;
  }
  const street=signBoard(2,.5,[-.85,.85],props,new THREE.Vector3(4.4,GROUND+.02,19.9));group.add(street.board);
  street.draw('Craepet Street →','Visit, decorate and give presents');
  // Keep seasonal wire and glass last so they can leave the static batch
  // at midnight without rebuilding any of the street's ordinary assets.
  const ordinary=christmasWeek?props.reduce((n,{geo})=>n+(geo.index?.count??geo.attributes.position.count),0):0;
  const lights=christmasWeek?lightStrings(group,props):null;
  const streetProps=mesh(mergeParts(props),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}));
  if(lights)onChristmasEnd(()=>{
    group.remove(lights);
    streetProps.geometry.setDrawRange(0,ordinary);
  });
  mesh(mergeParts(glass),new THREE.MeshStandardMaterial({color:'#5b859e',roughness:.25,metalness:.16,emissive:'#fff4bf',emissiveIntensity:.04}),{shadow:false});
  mesh(mergeParts(glow),new THREE.MeshStandardMaterial({color:'#fff3cf',emissive:'#ffd98a',emissiveIntensity:1.2}),{shadow:false});
  return {setSeason,update(residents){for(const p of residents){const h=homes.get(p.id);if(!h)continue;const key=JSON.stringify([p.pet?.name,p.home,p.house?.id,p.style,p.items?.map(i=>i.id)]);if(key===h.key)continue;h.key=key;
    const wall=p.style?.wall.a||'#f0dbab';h.walls.forEach(m=>m.color.set(wall));h.lining.color.set(wall);h.lining.emissive.set(wall);
    h.floor.color.set(p.style?.floor.a||'#ceaa7f');h.roof.color.set(p.style?.wall.b||'#7c9b92');
    [...h.decor.children].forEach(disposeCreature);
    // The resident's furniture stands along the walls, not in a showroom grid.
    const lot=lots.find(l=>l.id===p.id),spots=[];
    for(let k=0;k<5;k++)spots.push([lot.x-1.7+k*.85,lot.z+1.85,Math.PI]);
    for(let k=0;k<4;k++)spots.push([lot.x-1.75,lot.z-1.2+k*.85,Math.PI/2],[lot.x+1.75,lot.z-1.2+k*.85,-Math.PI/2]);
    // An empty cottage still looks lived in: a pet bed, a plant, a lamp and a
    // bookshelf until the resident furnishes it.
    const items=p.items?.length?p.items:[{id:'bed',name:'Pet bed',emoji:'🛏️'},{id:'plant',name:'Plant',emoji:'🪴'},{id:'lamp',name:'Lamp',emoji:'💡'},{id:'bookshelf',name:'Bookshelf',emoji:'📚'}];
    items.slice(0,spots.length).forEach((it,k)=>{const m=furnishing(it,k,{label:false});
      const [sx,sz,ry]=spots[k];
      const mount=it.hang?(k<5?.51:.414):0;
      m.scale.setScalar(.65);
      m.position.set(sx-Math.sin(ry)*mount,GROUND+(it.hang?.535:.034),sz-Math.cos(ry)*mount);
      m.rotation.y=ry;h.decor.add(m);
    });
    if(p.pet)h.sign.draw(p.pet.name,p.home||lot.name+"'s house");else h.sign.draw(lot.name+"'s cottage",'Waiting for a Craepet');
  }}};
}
