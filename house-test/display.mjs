// Small static models share a draw call per finish within each area. Keep
// the areas separate so Three can cull an entire room at a time.
import * as THREE from './vendor/three.module.min.js';

export const v = (x,y,z) => new THREE.Vector3(x,y,z);
export const tau = Math.PI*2;
export function display(parent,name) {
  const group = new THREE.Group();
  group.name=name;
  parent.add(group);
  const frame=new THREE.Matrix4(), finishes=new Map();
  function origin(x=0,y=0,z=0,yaw=0,scale=1) {
    frame.makeRotationY(yaw).scale(v(scale,scale,scale)).setPosition(x,y,z);
  }
  const local = p => p.clone().applyMatrix4(frame);
  function add(g,tint,finish='paint') {
    if(!finishes.has(finish)) finishes.set(finish,{position:[],normal:[],color:[],uv:[],index:[]});
    const a=finishes.get(finish), c=new THREE.Color(tint), base=a.position.length/3;
    g.applyMatrix4(frame);
    const {position,normal,uv}=g.attributes;
    for(let i=0;i<position.count;i++) {
      a.position.push(position.getX(i),position.getY(i),position.getZ(i));
      a.normal.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      a.color.push(c.r,c.g,c.b);
      if(finish==='fir') a.uv.push(uv.getX(i),uv.getY(i));
    }
    if(g.index) for(const i of g.index.array) a.index.push(base+i);
    else for(let i=0;i<position.count;i++) a.index.push(base+i);
    g.dispose();
  }
  function build(materials) {
    for(const [key,attrs] of finishes) {
      const geom=new THREE.BufferGeometry();
      for(const k of ['position','normal','color','uv']) if(attrs[k].length)
        geom.setAttribute(k,new THREE.Float32BufferAttribute(attrs[k],k==='uv'?2:3));
      geom.setIndex(attrs.index);
      const mesh=new THREE.Mesh(geom,materials[key]);
      mesh.name=name+' / '+key;
      mesh.receiveShadow=key!=='light';
      group.add(mesh);
    }
    finishes.clear();
    return group;
  }
  const ball=(x,y,z,r,c,h=r,d=r,angle=0,n=10) =>
    add(new THREE.SphereGeometry(1,n,Math.ceil(n*.6)).scale(r,h,d).rotateZ(angle).translate(x,y,z),c);
  const pot=(x,y,z,top,bottom,h,c) =>
    add(new THREE.CylinderGeometry(top,bottom,h,16).translate(x,y+h/2,z),c);
  const tube=(points,r,c,n=points.length*2,sides=6) =>
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),n,r,sides),c);
  return {origin,local,add,build,ball,pot,tube};
}
