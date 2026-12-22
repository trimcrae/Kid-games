// Decorations are authored in metres, relative to the existing shelves,
// window casings, mantel and porch rails. All placements are visual only.
import * as THREE from './vendor/three.module.min.js';
import {locomotive} from './playroom.mjs';
import {display,tau,v} from './display.mjs';
import {christmasTree,firSpray,bulbMap,illuminatedPaint} from './christmas-tree.mjs';

const red=0xe41431, gold=0xffb440, cream=0xfff3db, spruce=0x09594b;
const candy=[0xff1740,0xffb52b,0x2fffb1,0xffe3a2,0x58aaff,0xffbe47];
const quarter=tau/4;

function workshop(scene,name,materials) {
  const {origin,local,add,build,ball,pot,tube}=display(scene,name);
  const points=[],colors=[];
  function bulb(p,c,power=1.8) {
    points.push(...local(p).toArray());
    colors.push(...new THREE.Color(c).multiplyScalar(power).toArray());
  }
  function finish() {
    const group=build(materials);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const glow=new THREE.Points(g,materials.bulbs);
    glow.name=name+' / lights';
    group.add(glow);
  }
  // Gold-edged loops and forked tails, pinched together at the centre.
  function bow(x,y,z,s=1) {
    for(const side of [-1,1]) {
      const shapes=[
        [[.01,.01],[.096,.07],[.134,.055],[.14,-.016],[.105,-.04]],
        [[0,.01],[.038,-.008],[.102,-.15],[.062,-.134],[.044,-.17]]
      ];
      for(const [i,path] of shapes.entries()) {
        const shape=new THREE.Shape(path.map(([u,w])=>new THREE.Vector2(u*side*s,w*s)));
        const ribbon=new THREE.ExtrudeGeometry(shape,{depth:.018*s,bevelThickness:.008*s,bevelSize:.008*s,bevelSegments:1});
        add(ribbon.translate(x,y,z-i*.022*s),i?0xc50a24:red);
      }
      tube([v(x,y,z+.024*s),v(x+side*.085*s,y+.033*s,z+.029*s),v(x+side*.132*s,y+.02*s,z+.024*s)],.005*s,gold,4,4);
    }
    ball(x,y,z+.02*s,.039*s,gold);
  }
  function ornament(x,y,z,r,tint) {
    ball(x,y,z,r,tint,r,r,0,8);
    pot(x,y+.89*r,z,.28*r,.3*r,.35*r,gold);
    add(new THREE.SphereGeometry(r*.12,5,3).translate(x-r*.37,y+r*.41,z+r*.82),cream,'light');
  }
  // Feathered, criss-crossing shoots along a centreline. Orient the planes
  // along the local tangent so they flow around the curve of a wreath.
  function greenery(path,steps,size) {
    tube(path,.035*size,0x113e2a,steps,5);
    const curve=new THREE.CatmullRomCurve3(path);
    for(let i=0;i<steps;i++) {
      const p=curve.getPoint(i/steps), dir=curve.getTangent(i/steps);
      const angle=Math.atan2(dir.y,dir.x);
      for(let j=0;j<3;j++) {
        const a=(j-1)*.79+.23*Math.sin(i*17+j);
        const plane=new THREE.PlaneGeometry(.195*size,.123*size)
          .translate(.048*size,0,.019*size).rotateX(.5*Math.cos(i*7+j))
          .rotateY(-.45).rotateZ(angle+a).translate(p.x,p.y,p.z);
        add(plane,[0x1d804c,0x38845a,0x69b568,0x248063][(i+j)%4],'fir');
      }
      bulb(v(p.x,p.y,p.z+.085*size),i%4===0?0xff3a35:0xffcb67);
    }
  }
  function wreath(x,y,z,s=1) {
    const at=(t,r)=>v(x+Math.sin(t*tau)*r*s,y+Math.cos(t*tau)*r*s,z);
    greenery(Array.from({length:25},(_,i)=>at(i/24,.29)),36,s*1.15);
    for(let i=0;i<14;i++) {
      const p=at(i/14,i%2?.31:.26);
      ornament(p.x,p.y,z+.081*s,.041*s,i%3?red:gold);
    }
    bow(x,y+.247*s,z+.122*s,s*1.3);
    for(const side of [-1,1]) {
      const u=x+side*.052*s;
      tube([v(x,y+.23*s,z),v(u,y+.086*s,z+.03*s)],.006*s,gold,2,4);
      pot(u,y+.016*s,z+.03*s,.023*s,.051*s,.082*s,gold);
      ball(u,y+.015*s,z+.03*s,.015*s,0x87351d);
    }
  }
  function swag(width,dips,drop=.19,s=1) {
    const at=t=>v((t-.5)*width,-Math.abs(Math.sin(t*Math.PI*dips))*drop,0);
    const count=Math.round(width/(.094*s));
    greenery(Array.from({length:dips*10+1},(_,i)=>at(i/(dips*10))),count,s);
    for(let i=0;i<=dips;i++) {
      const p=at(i/dips);
      bow(p.x,p.y,.103*s,1.07*s);
    }
    for(let i=0;i<dips*5;i++) {
      const p=at((i+.5)/(dips*5)),r=i%5===2?.065:.045;
      ornament(p.x,p.y-.073*s,.066*s,r*s,i%2?gold:red);
    }
  }
  function string(width,dips,sag=.11,spacing=.155) {
    const at=t=>v(width*(t-.5),-sag*Math.abs(Math.sin(t*dips*Math.PI)),0);
    const count=Math.round(width/spacing);
    tube(Array.from({length:10*dips+1},(_,i)=>at(i/(10*dips))),.006,0x165346,dips*14,4);
    for(let i=0;i<=count;i++) {
      const p=at(i/count),c=candy[i%candy.length];
      p.y-=.029;
      pot(p.x,p.y,p.z,.012,.015,.033,0x2e563d);
      p.y-=.026;
      add(new THREE.SphereGeometry(.024,6,4).scale(1,1.5,1).translate(p.x,p.y,p.z),c,'light');
      bulb(p,c,2.8);
    }
  }
  return {origin,finish,add,ball,pot,tube,bulb,swag,wreath,bow,string};
}

function inside(scene,materials) {
  const {origin,swag,string,wreath,finish}=workshop(scene,'Main floor greenery',materials);
  origin(1.93,2.38,-4.226);
  swag(2.65,2,.18,.88);
  wreath(.79,-.65,-.028,.76);
  origin(.203,2.27,-2.55,quarter);
  swag(1.78,1,.11);
  origin(2.17,2.21,-.185,Math.PI);
  string(3.22,2,.27);
  origin(6.16,2.33,-7.79);
  swag(2.95,2,.15);
  origin(7.209,1.276,-6.19,-quarter);
  swag(1.76,2,.09,.73);
  origin(.5,1.565,-5.785,quarter);
  string(2.52,3,.091,.128);
  origin(1.665,1.62,-7.852);
  string(2.07,2,.21,.14);
  origin(4.10,2.17,-11.28);
  string(6.41,4,.35);
  origin(7.29,2.17,-9.76,-quarter);
  string(3.23,2,.35);
  origin(7.716,1.52,-.78,-quarter);
  wreath(0,0,0,1.15);
  finish();
}

function mantel(scene,materials) {
  const {origin,swag,ball,add,finish}=workshop(scene,'Family stockings',materials);
  origin(14.21,.445,-2.30,-quarter);
  swag(2.03,2,.066,.76);
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*.305,y=-.138, c=[red,spruce,0x246294][i%3];
    // Soft wool toes and cuffs, each with a tiny golden paw print.
    ball(x,y-.122,.064,.084,c,.159,.04,.03);
    ball(x+.041,y-.237,.064,.124,c,.067,.048,.16);
    ball(x+.122,y-.224,.065,.055,cream,.061,.05,.12);
    ball(x,y,.064,.103,cream,.051,.055);
    ball(x,y-.14,.105,.022,gold,.019,.007);
    for(let j=-1;j<=1;j++) ball(x+.021*j,y-.102-.008*Math.abs(j),.103,.009,gold,.013,.006,-j*.4,6);
    add(new THREE.TorusGeometry(.035,.007,5,12).translate(x,y+.049,.047),gold);
  }
  finish();
}

function centrepiece(scene,materials) {
  const {origin,ball,pot,bulb,add,finish}=workshop(scene,'Christmas supper',materials);
  origin(5.52,.795,-6.38);
  add(new THREE.BoxGeometry(1.887,.006,.34).translate(0,.005,0),0xad1732);
  for(const z of [-.155,.155]) add(new THREE.BoxGeometry(1.89,.002,.009).translate(0,.009,z),gold);
  for(let i=-1;i<=1;i++) {
    const x=i*.21,h=i===0?.245:.16;
    pot(x,.01,0,.089,.095,.026,gold);
    pot(x,.036,0,.047,.049,h,cream);
    const y=.036+h;
    add(new THREE.SphereGeometry(.014,8,5).scale(1,2.15,1).translate(x,y+.023,0),0xffb432,'light');
    bulb(v(x,y+.025,0),0xffc260,3);
    for(let j=0;j<9;j++) {
      const a=tau*j/9,u=x+.08*Math.sin(a),w=.08*Math.cos(a);
      add(new THREE.SphereGeometry(1,7,4).scale(.029,.018,.079).rotateX(-.3).rotateY(a).translate(u,.05,w),j%2?spruce:0x3c8a4e);
      if(j%3===0) ball(u,.075,w,.022,red);
    }
  }
  finish();
}

function snowman(d,x,y,z,yaw,s,scarf) {
  const {origin,ball,pot,add,tube}=d, snow=0xf4fcff, coal=0x18203d;
  origin(x,y,z,yaw,s);
  ball(0,.035,0,.459,snow,.066,.4,0,18);
  ball(0,.296,0,.35,snow,.344,.33,0,18);
  ball(0,.713,0,.267,snow,.26,.26,0,18);
  ball(0,1.086,0,.232,snow,.227,.222,0,20);
  pot(0,1.243,0,.281,.279,.032,coal);
  pot(0,1.266,0,.187,.172,.253,coal);
  pot(0,1.27,0,.182,.181,.071,scarf);
  for(let i=0;i<3;i++) ball(-.118+.025*i,1.31,.159,.022,red);
  ball(-.161,1.35,.155,.027,0x168047,.072,.02,.74);
  ball(0,.909,0,.259,scarf,.073,.25,0,16);
  ball(-.119,.756,.232,.059,scarf,.213,.035,.13);
  for(let i=0;i<3;i++) ball(-.135+i*.006,.622+i*.051,.245,.055,cream,.009,.027);
  add(new THREE.ConeGeometry(.044,.216,10).rotateX(quarter).translate(0,1.082,.306),0xff6815);
  for(const k of [-1,1]) {
    ball(k*.079,1.14,.206,.025,coal);
    ball(k*.083,1.15,.226,.006,cream);
    ball(k*.142,1.066,.171,.034,0xff8c75,.023,.017);
    const tip=v(k*.518,.9,0);
    tube([v(.22*k,.745,0),tip,v(k*.607,1.01,0)],.018,0x71412a,5);
    tube([tip,v(.537*k,1.043,0)],.013,0x71412a,2);
  }
  for(let i=-2;i<=2;i++) ball(i*.035,.992+.006*i*i,.205,.012,coal);
  for(let i=-1;i<=1;i++) ball(0,.698+.093*i,.256-.021*i*i,.021,coal);
}

// Stripe the hook continuously around the bend, using distance along its arc.
function cane(d,x,y,z,side) {
  const {origin,add,bow}=d;
  origin(x,y,z,side===1?.19:Math.PI-.19);
  const t=Array.from({length:9},(_,i)=>v(.14*(1-Math.cos(i*Math.PI/8)),.739+.14*Math.sin(i*Math.PI/8),0));
  const path=new THREE.CatmullRomCurve3([v(0,0,0),v(0,.5,0),...t,v(.28,.685,0)]);
  const shaft=new THREE.TubeGeometry(path,48,.039,8);
  const bands=[[],[]];
  for(let i=0;i<48*8;i++) {
    const stripe=Math.floor(((i>>3)+(i%8)*.5)/2)%2;
    bands[stripe].push(...shaft.index.array.subarray(6*i,6*i+6));
  }
  for(let i=0;i<2;i++) add(shaft.clone().setIndex(bands[i]),i?red:cream);
  shaft.dispose();
  bow(0,.56,side*.05,.78);
}

function outside(scene,materials) {
  const d=workshop(scene,'Holiday porch',materials);
  const {origin,string,swag,wreath,finish}=d;
  origin(1.85,.885,1.825);
  swag(3.55,3,.153,1.03);
  origin(2.54,2.435,1.806);
  swag(4.94,3,.26,1.25);
  origin(6.456,2.42,1.921);
  swag(2.62,2,.176);
  wreath(0,-1.69,.02,1.28);
  origin(4.956,2.177,.9,-quarter);
  swag(1.17,1,.08,.93);
  // Follow the long lower roof and both slopes of the high front gable.
  origin(1.22,2.71,2.344);
  string(17.14,12,.108,.164);
  origin(14.34,3.725,.244);
  for(let i=0;i<=64;i++){
    const x=10*(i/64-.5), y=1.85-Math.abs(x)*.37;
    const p=v(x,y,0);
    d.bulb(p,candy[i%6],4);
    d.add(new THREE.SphereGeometry(.033,6,4).translate(x,y,0),candy[i%6],'light');
  }
  // A second strand winds down the two staked fruit trees.
  for(const [x,z] of [[6.4,7.1],[12.9,4.3]]) {
    origin(x,-.82,z);
    const coil=[];
    for(let i=0;i<=48;i++) {
      const a=i*tau/12,r=.276+Math.max(0,i-19)*.009;
      const p=v(r*Math.sin(a),.138+.035*i,r*Math.cos(a));
      coil.push(p);
      d.bulb(p,candy[i%6],2.7);
      d.add(new THREE.SphereGeometry(.017,6,4).translate(p.x,p.y,p.z),candy[i%6],'light');
    }
    d.tube(coil,.005,0x364a31,64,4);
  }
  snowman(d,5.55,-.816,2.403,.55,1.11,red);
  snowman(d,7.896,-.774,3.267,-.49,.83,0x238e9a);
  for(let j=0;j<5;j++) {
    const t=.05+j*.214;
    for(let k of [-1,1]) cane(d,4.25-4.5*t,-.772+.363*t**4,3.06+.68*Math.sin(Math.PI*t)+k*.719,k);
  }
  finish();
}

// The toy from the library pulls three wagons of presents around the tree.
// One static draw for the track, one rigid moving batch for the rolling stock.
function railway(tree,materials) {
  const gauge=.126,radius=.804;
  const track=display(tree,'Brass rails');
  for(let i=0;i<48;i++) {
    const a=i*tau/48;
    track.add(new THREE.BoxGeometry(.038,.009,.184).translate(0,.004,radius).rotateY(a),0x774632);
  }
  for(const r of [radius-gauge/2,radius+gauge/2])
    track.add(new THREE.TorusGeometry(r,.007,5,72).rotateX(-quarter).translate(0,.013,0),0xb18254);
  track.build(materials);

  const d=display(tree,'Present train');
  const box=(y,w,h,depth,color)=>d.add(new THREE.BoxGeometry(w,h,depth).translate(0,y,0),color);
  d.origin(0,.019,radius);
  locomotive(d);
  for(let i=0;i<3;i++) {
    const a=.446+i*.381;
    d.origin(radius*Math.sin(a),.019,radius*Math.cos(a),a);
    const tint=[red,0x225297,spruce][i];
    box(.051,.271,.04,.129,tint);
    box(.037,.331,.013,.032,0x37251f);
    box(.125,.163,.108,.119,i===1?gold:cream);
    box(.132,.03,.128,.127,tint);
    box(.132,.172,.128,.022,tint);
    for(const sign of [-1,1]) {
      d.add(new THREE.TorusGeometry(.025,.005,5,12).scale(1,.6,1).rotateZ(.5*sign).translate(sign*.024,.203,0),tint);
      for(const side of [-1,1]) {
        d.ball(sign*.079,.033,side*.064,.033,0x23384a,.033,.013);
        d.ball(sign*.079,.033,side*.077,.015,gold,.015,.006);
      }
    }
  }
  return d.build(materials);
}

// A feathered contact patch anchors each skirt to the floor without adding
// any of the decorations to the sun or ceiling light's shadow passes.
function skirtShadow() {
  const alpha=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const radius=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    const darkness=1-THREE.MathUtils.smoothstep(radius,.42,1);
    alpha.set([255,255,255,Math.round(126*darkness)],i*4);
  }
  const map=new THREE.DataTexture(alpha,64,64);
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const m=new THREE.MeshBasicMaterial({map,color:0x2d1320,depthWrite:false,transparent:true});
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.05,2.05).rotateX(-quarter),m);
  shadow.position.y=.0001;
  return shadow;
}

export function hangChristmasLights(scene,reducedMotion) {
  const textures={fir:firSpray(THREE),bulbs:bulbMap(THREE)};
  const materials={
    paint:illuminatedPaint(THREE,{roughness:.52}),
    fir:new THREE.MeshLambertMaterial({vertexColors:true,map:textures.fir,alphaTest:.32,side:THREE.DoubleSide,emissive:0x061608}),
    light:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
    bulbs:new THREE.PointsMaterial({map:textures.bulbs,size:.41,blending:THREE.AdditiveBlending,vertexColors:true,
      transparent:true,depthWrite:false,toneMapped:false})
  };
  inside(scene,materials);
  centrepiece(scene,materials);
  mantel(scene,materials);
  outside(scene,materials);
  const fir=christmasTree(THREE,textures), trees=[];
  fir.add(skirtShadow());
  // A shared evergreen mesh with a different size and orientation in each spot.
  for(const [x,y,z,s,a] of [[3.88,.014,-3.106,1.06,.74],[9.78,-.814,4.77,1.68,-.47],
      [3.39,-.814,10.18,1.87,2.57],[1.56,-.029,.84,.827,1.16]]) {
    const tree=fir.clone();
    tree.position.set(x,y,z);
    tree.scale.setScalar(s);
    tree.rotation.y=a;
    trees.push(tree);
    scene.add(tree);
  }
  const train=railway(trees[0],materials);
  const sight=new THREE.Line3(),closest=v(),centre=v();
  return (now,camera,player)=>{
    if(!reducedMotion) {
      train.rotation.y=-now*.00056;
      materials.bulbs.opacity=.89+.105*Math.sin(now*.002);
    }
    // Protect the sightline from the follow camera to the pet when passing
    // behind a tree. This also handles a save made here before the event.
    sight.start.copy(camera);
    sight.end.copy(player).y+=.38;
    for(const tree of trees) {
      centre.copy(tree.position);
      centre.y+=.68*tree.scale.y;
      sight.closestPointToPoint(centre,true,closest);
      tree.visible=closest.distanceTo(centre)>.61*tree.scale.y;
    }
  };
}
