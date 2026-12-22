// Family room fire. The firebox in the house mesh is a shallow black
// panel at x=14.423. Work outwards over its existing stone hearth.
import * as THREE from './vendor/three.module.min.js';
import {display, tau, v} from './display.mjs';

function grateAndLogs(parent, random) {
  const {add, ball, build} = display(parent, 'Oak logs and firedogs');
  const iron = 0x262024;
  function bar(x,y,z,width,height,depth) {
    add(new THREE.BoxGeometry(width,height,depth).translate(x,y,z),iron);
  }
  // A narrow wrought-iron basket. Leave gaps for the coals to show.
  for (const z of [.084,.319]) bar(0,.065,z,.86,.027,.024);
  for (const x of [-.35,-.17,0,.17,.35]) {
    bar(x,.071,.213,.023,.026,.288);
    bar(x,.121,.349,.021,.11,.021);
  }
  for (const x of [-.35,.35]) {
    bar(x,.041,.084,.037,.082,.038);
    bar(x,.115,.349,.033,.23,.033);
    ball(x,.233,.349,.031,0x965e32);
  }
  // Scatter cool charcoal between glowing embers so some of the coals
  // show through under the bars of the grate.
  for (let i=0; i<104; i++) {
    const hot=i<57, x=(random()-.5)*.77, z=.058+random()*.274;
    const shape = new THREE.OctahedronGeometry((hot ? .014 : .024) + .019*random());
    shape.scale(1.26,.63,1).rotateY(i).translate(x,hot ? .032 : .028,z);
    add(shape, hot ? [0xc62404,0xff620b,0xf84501][i%3] : 0x312523, hot ? 'light' : 'paint');
  }

  function log(x,y,z,length,radius,turn,tilt) {
    const frame = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,turn,tilt,'YXZ'));
    frame.setPosition(x,y,z);
    function cylinder(length,radius,dx,dy,dz,tint,finish='paint',sides=12) {
      const g=new THREE.CylinderGeometry(radius,radius,length,sides);
      add(g.rotateZ(tau/4).translate(dx,dy,dz).applyMatrix4(frame),tint,finish);
    }
    cylinder(length,radius,0,0,0,0x45261d);
    for(const side of [-1,1]) {
      // Exposed end grain.
      const rings=[[.89,0xb86c3d],[.68,0x794127],[.56,0xcb8052],[.26,0x8b4c32]];
      for(const [j,[size,tint]] of rings.entries()) {
        const disk=new THREE.CircleGeometry(radius*size,12);
        add(disk.rotateY(side*tau/4).translate(side*(length/2+.001*(j+1)),0,0).applyMatrix4(frame),tint);
      }
    }
    // Broken ridges of bark with a few red-hot seams in the gaps.
    for(let i=0;i<39;i++) {
      const a=i*2.4, size=length*(.05+.21*random()), hot=i%4===0;
      const r=radius*(hot ? .998 : .975);
      cylinder(size,hot ? .0019 : .006,Math.sin(i*1.83)*.49*(length-size),r*Math.sin(a),r*Math.cos(a),
        hot ? 0xd34806 : i%2 ? 0x261914 : 0x834029, hot ? 'light' : 'paint',4);
    }
  }
  log(-.012,.143,.115,.815,.061,-.06,.01);
  log(.02,.139,.262,.776,.055,.12,-.018);
  log(.001,.221,.189,.68,.054,-.3,.05);
  return build({
    paint:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,emissive:0x170804}),
    light:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  });
}

// Tapered volumes grow from separate points between the logs.
// Their bases stay anchored while waves travel up through each tip. The
// orange outer layer and pale hot core share a mesh with the rising sparks.
function flames(parent, random, time) {
  const position=[], shape=[], index=[];
  function tongue(x,y,z,r,h,phase) {
    const sides=8, rings=13;
    for(let j=0;j<=rings;j++) {
      const t=j/rings, width=r*Math.pow(1-t,.82)*(.32+.68*Math.min(1,t*5));
      const start=position.length/3;
      for(let i=0;i<sides;i++) {
        const a=tau*i/sides;
        position.push(x,y,z);
        shape.push(width*Math.cos(a),width*Math.sin(a),h*t,t,phase);
        if(j) {
          const b=start+i,c=start+(i+1)%sides;
          index.push(b-sides,b,c,c,c-sides,b-sides);
        }
      }
    }
  }
  for(let i=0;i<14;i++) {
    const x=(i%7-3)*.105 + .048*(random()-.5), front=i>=7;
    const h=front ? .175+.114*random() : .435-.59*Math.abs(x)+.115*random();
    tongue(x,front ? .157 : .164,front ? .24 : .153,front ? .044 : .085,h,random()*tau);
  }
  for(let i=0;i<12;i++) {
    // A negative phase marks a spark. Keep a tiny 3D diamond silhouette
    // instead of changing the point size when render resolution changes.
    const base=position.length/3,x=.54*(random()-.5),phase=-.1-random()*tau;
    for (const [u,v,w] of [[0,0,.009],[.004,0,0],[0,.004,0],[-.004,0,0],[0,-.004,0],[0,0,-.009]]) {
      position.push(x,.225,.176);
      shape.push(u,v,w,0,phase);
    }
    for(let j=0;j<4;j++) {
      const a=base+j+1,b=base+(j+1)%4+1;
      index.push(base,a,b,base+5,b,a);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  const params = new THREE.InterleavedBuffer(new Float32Array(shape),5);
  geometry.setAttribute('offset',new THREE.InterleavedBufferAttribute(params,3,0));
  geometry.setAttribute('level',new THREE.InterleavedBufferAttribute(params,1,3));
  geometry.setAttribute('phase',new THREE.InterleavedBufferAttribute(params,1,4));
  geometry.setIndex(index);
  // The shader bends and lifts the geometry beyond its resting positions.
  geometry.boundingSphere=new THREE.Sphere(v(0,.49,.19),.68);
  const material = new THREE.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    toneMapped:false,
    vertexShader:`
      uniform float time;
      attribute vec3 offset;
      attribute float level, phase;
      varying vec4 heat;
      varying float edge;
      void main(){
        vec3 p=position+offset.xzy;
        if(phase<0.) {
          edge=1.;
          float age=fract(time*(.47+.11*cos(phase))+phase);
          p.y+=age*(.52+.17*sin(phase));
          p.x+=.06*age*sin(time*3.+phase+age*4.);
          heat=vec4(1.,.28,.014,.9*sin(age*3.14159));
        } else {
          float t=level;
          float wave=phase+time*(4.2+.64*cos(phase))-t*7.;
          p.x+=t*(.042*sin(wave)+.019*sin(1.69*wave+phase));
          p.z+=t*.026*cos(1.34*wave);
          p.y+=offset.z*(.13*sin(phase+time*3.7)+.057*cos(wave));
          // Heat falls towards the edge and tip of a flame.
          vec3 eye=normalize(-(modelViewMatrix*vec4(p,1.)).xyz);
          vec3 radial=normalMatrix*vec3(offset.x,.00001,offset.y);
          float face=max(0.,dot(eye,normalize(radial)));
          edge=face;
          float core=(1.-smoothstep(.16,.93,t))*face;
          heat=vec4(1.,.062+.64*core,.002+.15*core,
                    smoothstep(.0,.25,t)*(1.-.47*t));
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec4 heat;
      varying float edge;
      void main(){
        gl_FragColor=heat;
        gl_FragColor.a*=.07+.93*smoothstep(.01,.84,edge);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Flame and sparks';
  parent.add(mesh);
}

// Paint reflected light on the existing wall and tile. No dynamic lamps,
// shadow updates or scene-wide shader changes are needed for the effect.
function firelight(parent) {
  const geom=new THREE.PlaneGeometry(1,1,18,12);
  const pos=[], colors=[], index=[];
  for(const floor of [true,false]) {
    const base=pos.length/3;
    for(let i=0;i<geom.attributes.position.count;i++) {
      const u=geom.attributes.position.getX(i), t=geom.attributes.position.getY(i)+.5;
      pos.push(u*(floor?1.63:1.14),floor ? .004 : t,.002+(floor?t*.51:0));
      const falloff=Math.pow(1.-4*u*u,1.4)*Math.pow(1.-t,1.55);
      colors.push(falloff,falloff*.103,falloff*.004);
    }
    for(const idx of geom.index.array) index.push(idx+base);
  }
  geom.dispose();
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(index);
  const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.63,
    side:THREE.DoubleSide,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending});
  material.forceSinglePass=true;
  const mesh=new THREE.Mesh(g,material);
  mesh.name='Firebox glow';
  parent.add(mesh);
  return material;
}

export function createHearth(scene,reducedMotion) {
  const hearth=new THREE.Group();
  hearth.name='Family room hearth';
  hearth.position.set(14.418,-.97,-2.30);
  hearth.rotation.y=-tau/4;
  scene.add(hearth);
  let seed=1401;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const time={value:0};
  grateAndLogs(hearth,random);
  flames(hearth,random,time);
  const reflection=firelight(hearth);
  return now=>{
    if(reducedMotion) return;
    const seconds=now*.001;
    time.value=seconds;
    reflection.opacity=.63+.052*Math.sin(seconds*4.1)+.034*Math.cos(seconds*7.6);
  };
}
