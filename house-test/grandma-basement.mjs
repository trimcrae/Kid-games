import * as THREE from './vendor/three.module.min.js';
import {GRANDMA_SHIFT} from './grandma-layout.mjs?v=20261129-grandma-detail';
import {createDoorMotion,hingeMatrix,movingDoorGuard,transformBounds} from './moving-doors.mjs?v=20261129-grandma-detail';
import {createCameraGuard} from './camera-guard.mjs?v=20261103-studio-life';

export const BASEMENT_NAME="Grandma's basement";
export const BASEMENT_Y=-2.68;
const bounds=[13.495,37.60,18.95,41.45];
const move=([x,y,z])=>[x+GRANDMA_SHIFT.x,y,z+GRANDMA_SHIFT.z];
export const basementBounds={x0:bounds[0]+GRANDMA_SHIFT.x,x1:bounds[2]+GRANDMA_SHIFT.x,y0:-bounds[3]-GRANDMA_SHIFT.z,y1:-bounds[1]-GRANDMA_SHIFT.z};
export const inGrandmaBasement=p=>p.y<-2.36&&p.y>BASEMENT_Y-.2&&p.x>=basementBounds.x0-.6&&p.x<=basementBounds.x1+.16&&-p.z>=basementBounds.y0-.16&&-p.z<=basementBounds.y1+.16;
const [sx,sy,sz]=move([15.45,BASEMENT_Y,39.39]);
export const grandmaBasementRoom=[BASEMENT_NAME,BASEMENT_NAME,sx,-sz,sy,Math.PI/2];
const sizes=[
  ['Basement slab',[13.485,-2.85,37.60],[18.95,BASEMENT_Y,41.45],0xa2724f],
  ['Basement north wall',[13.49,BASEMENT_Y,37.60],[18.95,-.955,37.76],0xc7a98c],
  ['Basement south wall',[13.49,BASEMENT_Y,41.30],[18.95,-.955,41.45],0xdbc3a4],
  ['Basement east wall',[18.79,BASEMENT_Y,37.76],[18.95,-.955,41.30],0xcaaf91],
  ['Basement west return north',[13.49,BASEMENT_Y,37.76],[13.63,-.955,38.913],0xcab493],
  ['Basement west return south',[13.49,BASEMENT_Y,39.878],[13.63,-.955,41.30],0xcab493],
  ['Basement stored boxes',[14.02,BASEMENT_Y,37.80],[15.21,-1.76,38.20],0x937357],
  ['Basement workbench',[17.28,BASEMENT_Y,37.79],[18.71,-1.82,38.36],0xa57148],
  ['Basement sofa',[17.54,BASEMENT_Y,40.49],[18.67,-1.56,41.25],0x786e87],
  ['Basement shelving',[14.45,BASEMENT_Y,40.83],[15.9,-1.32,41.28],0x8f6649],
];
export const basementBoxes=sizes.map(([name,min,max])=>({name,min:move(min),max:move(max)}));
const ceilingBox={name:'Basement ceiling',min:move([13.5,-.975,37.6]),max:move([18.95,-.948,41.45])};
// Only remove the old, immovable gate and the mock wall immediately behind
// the basement doorway. Preserve the authored header, jambs and stairs.
const oldGate=/^Stair (?:west gate opaque panel|gate white cap|lower doorway dark visual continuation)$/;
export const grandmaWalkBoxes=boxes=>[...boxes.filter(b=>!oldGate.test(b.name)),...basementBoxes];
export const isOldBasementTriangle=(name,a,i)=>{
  let min,max;
  if(name==='Scene Collection / Painted white trim'||name==='Scene Collection / Opaque wood gate'){
    min=move([10.549,-.85,38.591]);max=move([10.685,.171,40.147]);
  }else if(name==='Scene Collection / Dark walnut cabinet'){
    min=move([13.598,-2.65,38.801]);max=move([13.737,-1.12,40.06]);
  }else return false;
  for(let j=0;j<18;j+=6)for(let k=0;k<3;k++)if(a[i+j+k]<min[k]||a[i+j+k]>max[k])return false;
  return true;
};
const doorParts=[
  {name:'Grandma basement gate',min:move([10.572,-.70,38.65]),max:move([10.642,.08,40.106])},
  {name:'Grandma basement gate cap',min:move([10.554,.08,38.614]),max:move([10.677,.164,40.126])}
];
const pivot=move([10.61,-.70,38.65]);
export function createGrandmaGate(world,player,apply){
  const pose=f=>hingeMatrix(pivot,f*Math.PI/2);
  return createDoorMotion({world,player,sample:f=>doorParts.map(b=>transformBounds(b,pose(f))),apply:f=>apply?.(pose(f)),
    playerObstructed(_box,p,f,i){
      const a=f*Math.PI/2,c=Math.cos(a),s=Math.sin(a),x=p.x-pivot[0],z=p.z-pivot[2];
      const lx=pivot[0]+x*c-z*s,lz=pivot[2]+x*s+z*c,b=doorParts[i];
      return p.y<b.max[1]&&p.y+world.height>b.min[1]&&Math.hypot(
        lx-Math.max(b.min[0],Math.min(lx,b.max[0])),lz-Math.max(b.min[2],Math.min(lz,b.max[2])))<world.radius-.003;
    }});
}
export function createGrandmaBasement(group){
  const storage=new THREE.Group(),gate=new THREE.Group();storage.name='Grandma basement';gate.name='Grandma basement gate';group.add(storage,gate);
  function box(b,color,parent=storage){
    const geo=new THREE.BoxGeometry(...b.max.map((v,i)=>v-b.min[i]));
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.86}));
    m.name=b.name;m.position.set(...b.min.map((v,i)=>(v+b.max[i])/2));m.layers.enable(1);parent.add(m);return m;
  }
  function decor(name,min,max,color){return box({name,min:move(min),max:move(max)},color);}
  basementBoxes.slice(0,5).forEach((b,i)=>box(b,sizes[i][3]));
  box(ceilingBox,0xceb999);
  // A modest rec/storage room; below the source video's coverage.
  for(const [name,col,xyz] of [
    ['Navy storage tote',0x506e91,[14.02,-2.68,37.82,14.63,-2.29,38.19]],['Moss storage tote',0x648267,[14.67,-2.68,37.82,15.20,-2.26,38.19]],
    ['Storage tote lid',0x829db1,[14.015,-2.30,37.80,14.64,-2.25,38.21]],['Green tote lid',0x8caa79,[14.65,-2.28,37.80,15.22,-2.23,38.21]],
    ['Cardboard keepsake box',0xb79167,[14.08,-2.25,37.86,14.55,-1.89,38.12]],['Box label',0xecdbab,[14.2,-2.15,38.119,14.36,-2.07,38.125]],
    ['Workbench top',0xbf9162,[17.25,-1.93,37.78,18.74,-1.82,38.39]],
    ['Pegboard',0x9a7557,[17.26,-1.73,37.77,18.72,-1.18,37.81]],['Blue toolbox',0x427284,[18.02,-1.82,37.86,18.53,-1.63,38.13]],
    ['Sofa grounded plinth',0x554d63,[17.58,-2.59,40.51,18.65,-2.32,41.20]],
    ['Sofa seat',0x807583,[17.58,-2.33,40.49,18.65,-2.13,41.18]],
    ['Sofa back',0x75657d,[17.58,-2.23,41.04,18.65,-1.72,41.24]],
    ['Sofa quilt',0xaf6d67,[17.69,-2.12,40.82,18.10,-2.061,41.05]],
    ['Sofa cushion',0xdfaa73,[18.13,-2.15,40.88,18.54,-1.96,41.06]],
    ['Basement hooked rug border',0x743c3a,[15.87,-2.679,38.69,17.89,-2.664,40.30]],
    ['Basement hooked rug field',0x9c5241,[15.99,-2.665,38.80,17.77,-2.658,40.18]],
    ['Basement rug inset',0x76495e,[16.02,-2.658,38.84,17.74,-2.654,40.13]],
    ['Ceiling fixture',0xffdd96,[15.12,-1.022,39.14,15.65,-.967,39.67]],
    ['Ceiling fixture',0xffdd96,[17.26,-1.022,39.32,17.79,-.967,39.85]],
  ])decor(name,xyz.slice(0,3),xyz.slice(3),col);
  for(const x of [17.61,18.51])for(const z of [40.55,41.07])decor('Sofa oak foot',[x,-2.68,z],[x+.095,-2.57,z+.085],0x735343);
  // Two simple trim bands and short end-grain planks give the room an
  // intentional finish without heavy materials or a whole extra mesh export.
  for(const [name,min,max] of [
    ['North baseboard',[13.63,-2.677,37.76],[18.79,-2.54,37.79]],
    ['South baseboard',[13.63,-2.677,41.27],[18.79,-2.54,41.30]],
    ['East baseboard',[18.76,-2.677,37.78],[18.79,-2.54,41.29]],
    ['North chair rail',[13.63,-1.89,37.76],[18.79,-1.85,37.795]],
    ['South chair rail',[13.63,-1.89,41.267],[18.79,-1.85,41.30]],
    ['East chair rail',[18.752,-1.89,37.78],[18.79,-1.85,41.29]],
  ])decor(name,min,max,0x926945);
  const planks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:.94}),80);
  const plankColors=[0xb9845d,0xa77553,0xb67d55,0xa36e4e,0xb4825e,0xbd8e6b];
  let n=0;
  for(let i=0;i<14;i++){
    const z=37.77+i*.25;
    for(let j=0,left=13.56;left<18.76;j++){
      const w=Math.min(j===0&&i%2?.62:1.27,18.76-left);
      const c=move([left+w/2,-2.679,z+.123]),m=new THREE.Matrix4().makeScale(w-.006,.002,.244);
      m.setPosition(...c);planks.setMatrixAt(n,m);planks.setColorAt(n,new THREE.Color(plankColors[(i*13+j*3+i*j)%plankColors.length]));n++;left+=w;
    }
  }
  planks.count=n;planks.name='Basement wood plank finish';planks.layers.enable(1);storage.add(planks);
  for(const x of [16.39,16.89,17.39]){
    const shape=decor('Woven rug diamond',[x-.14,-2.653,39.35],[x+.14,-2.651,39.63],0xe1ad77);
    shape.rotation.y=Math.PI/4;
    const inner=decor('Woven rug center',[x-.07,-2.65,39.42],[x+.07,-2.648,39.56],0x997687);
    inner.rotation.y=Math.PI/4;
  }
  for(const x of [15.42,16.35]){
    decor('Basement picture frame',[x,-1.66,41.263],[x+.68,-1.14,41.30],0x725848);
    decor('Basement picture mat',[x+.052,-1.60,41.257],[x+.628,-1.2,41.266],0xe6cba2);
    decor('Basement picture color',[x+.12,-1.55,41.251],[x+.56,-1.27,41.26],x>16?0x81926f:0x6c8091);
    decor('Basement picture highlight',[x+.20,-1.38,41.246],[x+.31,-1.29,41.253],0xe3b978);
  }
  for(const x of [17.29,18.57])for(const z of [37.82,38.23])decor('Workbench leg',[x,-2.67,z],[x+.095,-1.93,z+.09],0x866042);
  for(const x of [17.56,18.55])decor('Sofa upholstered arm',[x,-2.36,40.5],[x+.13,-1.98,41.17],0x736582);
  for(const x of [14.45,15.84])decor('Storage shelf post',[x,-2.68,40.84],[x+.065,-1.32,41.28],0x8d684f);
  for(const y of [-2.58,-2.21,-1.84,-1.40]){
    decor('Storage shelf plank',[14.46,y,40.83],[15.9,y+.055,41.28],0xae8865);
    decor('Storage bin',[14.58,y+.055,40.90],[14.99,y+.25,41.25],y<-2?0x6d888e:0x9d634f);
    decor('Storage bin',[15.10,y+.055,40.88],[15.65,y+.26,41.25],y<-2?0xb17d43:0x799361);
  }
  box(doorParts[0],0xa27448,gate);box(doorParts[1],0xf4ece1,gate);
  decor('Stair jamb left',[10.546,-.82,38.575],[10.64,.2,38.65],0xf0e9de);
  decor('Stair jamb right',[10.546,-.82,40.108],[10.64,.20,40.167],0xf0e9de);
  const k=box({name:'Stair gate latch',min:move([10.53,-.165,40.00]),max:move([10.655,-.09,40.08])},0xb38a51,gate);
  k.material.metalness=.57;
  const arrays=[];let offset=0;const groups=[];
  for(const b of [...basementBoxes,ceilingBox]){
    const g=new THREE.BoxGeometry(...b.max.map((v,i)=>v-b.min[i])).toNonIndexed();
    g.translate(...b.min.map((v,i)=>(v+b.max[i])/2));
    const p=g.getAttribute('position'),n=g.getAttribute('normal'),a=new Float32Array(p.count*6);
    for(let i=0;i<p.count;i++)a.set([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)],i*6);
    arrays.push(a);groups.push({offset,count:p.count,name:b.name});offset+=a.byteLength;g.dispose();
  }
  const vertices=new Float32Array(offset/4);let i=0;for(const a of arrays){vertices.set(a,i);i+=a.length;}
  // Gentle local fill complements the real light fixtures without drawing
  // shadows from unfilmed basement content into the floor above.
  const lights=[[15.4,-1.14,39.4],[17.50,-1.14,39.57]].map((p,i)=>({name:'Grandma basement ceiling '+(i+1),type:'point',position:move(p),direction:[0,-1,0],color:[1,.86,.68],power:95,size:.23,angle:1.35}));
  return {lights,guard:createCameraGuard(vertices.buffer,groups),interactions(ctx){
    const {list,ticking,world,player,reducedMotion,sounds}=ctx;
    const motion=createGrandmaGate(world,player,m=>{gate.matrixAutoUpdate=false;gate.matrix.copy(m);gate.matrixWorldNeedsUpdate=true;});
    ticking.push(dt=>motion.update(dt,reducedMotion));
    const [x,y,z]=move([10.56,-1.34,39.38]);
    list.push({id:'grandma-basement-gate',kind:'toggle',icon:'↕',name:'Basement gate',at:{x,y,z},radius:1.76,
      distance:p=>p.z>z-.69&&p.z<z+.65&&p.x>x-.51?Math.hypot(p.x-x,p.z-z):Infinity,
      label:()=>motion.blocked?'Step back so the basement gate can swing':motion.target>.5?'Close the basement gate':'Open the basement gate',start(){motion.toggle();sounds.click();}});
    return {guard:movingDoorGuard([motion]),motion};
  }};
}
