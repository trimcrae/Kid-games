// Loose throw pillows on the two living-room sofas. Each face bows out
// from the same pinched seam. The embroidery samples that curved surface,
// including the small folds where the cover pulls tight at the corners.
import * as THREE from './vendor/three.module.min.js';
import {display,tau,v} from './display.mjs';

const ivory=0xffe6be, honey=0xffb63e, rose=0xd54a49, teal=0x127b7a;

// Interleaved warp and weft, in linear light. Mipmaps let the weave fade
// into the dyed cloth when the player walks away from the sofa.
function linen(){
  const n=64, data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const warp=(Math.floor(x/4)+Math.floor(y/4))%2;
    const ridge=Math.sin(((warp?x:y)+.5)*Math.PI/4);
    const c=163+84*ridge+7*Math.cos(x*3+y*7);
    data.set([c,c,c,255],4*(y*n+x));
  }
  const map=new THREE.DataTexture(data,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

export function dressSeating(scene){
  const {origin,add,build}=display(scene,'Living room throw pillows');
  const uv=[];
  function pillow(x,seat,z,yaw,tilt,roll,width,height,depth,dye,trim,design){
    origin(x,seat+.443*height,z,yaw);
    function surface(u,w,side=1,lift=0){
      const bulge=Math.sqrt(Math.max(0,(1-u*u)*(1-w*w)));
      const pinch=t=>.946+.054*t*t-.055*t**12;
      const folds=.055*(u**6*Math.cos(19*w+2)+w**6*Math.sin(21*u));
      return v(.5*width*u*pinch(w),.5*height*w*pinch(u),side*depth*bulge*(1-folds)+lift);
    }
    function sew(g,color){
      const pos=g.attributes.position;
      // Project the same thread spacing on every pillow before tilting.
      for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)*16,pos.getY(i)*16);
      g.rotateZ(roll).rotateX(tilt);
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i),floor=-.445*height;
        if(y<floor)pos.setY(i,floor+(y-floor)*.12);
      }
      add(g,color);
    }
    const steps=16,coords=Array.from({length:steps+1},(_,i)=>-Math.cos(i*Math.PI/steps));
    for(const side of [1,-1]){
      const pos=[],index=[];
      for(const [j,w] of coords.entries())for(const [i,u] of coords.entries()){
        pos.push(...surface(u,w,side).toArray());
        if(i&&j){
          const a=j*(steps+1)+i,b=a-steps-1;
          if(side>0)index.push(b-1,b,a,a,a-1,b-1);
          else index.push(b-1,a,b,b-1,a-1,a);
        }
      }
      const face=new THREE.BufferGeometry();
      face.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      face.setIndex(index);face.computeVertexNormals();
      sew(face,dye);
    }
    const edge=[];
    for(const t of coords.slice(0,-1))edge.push(surface(t,-1));
    for(const t of coords.slice(0,-1))edge.push(surface(1,t));
    for(const t of coords.slice(0,-1))edge.push(surface(-t,1));
    for(const t of coords.slice(0,-1))edge.push(surface(-1,-t));
    sew(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge,true),72,width*.012,5,true),trim);

    // Raised satin stitches and patches follow the stuffed front panel.
    function stitch(nodes,r,color){
      const line=nodes.map(([u,w])=>surface(u,w,1,.003));
      sew(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),nodes.length+2,r,5),color);
    }
    function pad(cx,cy,rx,ry,angle,color){
      const g=new THREE.SphereGeometry(1,14,8).scale(rx,ry,width*.028).rotateZ(angle);
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const a=surface(cx+p.getX(i),cy+p.getY(i),1,p.getZ(i)+.002);
        p.setXYZ(i,a.x,a.y,a.z);
      }
      g.computeVertexNormals();
      sew(g,color);
    }
    if(design==='paw'){
      for(const s of [-1,1]){
        pad(s*.123,-.185,.204,.171,s*.35,ivory);
        pad(s*.137,.296,.108,.151,-s*.18,ivory);
        pad(s*.384,.122,.102,.137,-s*.47,ivory);
      }
      pad(0,-.082,.232,.164,0,ivory);
      for(let k=0;k<20;k++){
        const arc=[0,.08,.16].map(t=>[.661*Math.cos(t+tau*k/20),.661*Math.sin(t+tau*k/20)]);
        stitch(arc,.0036,honey);
      }
    }else if(design==='daisy'){
      for(let i=0;i<8;i++){
        const a=i*tau/8;
        pad(.365*Math.cos(a),.365*Math.sin(a),.222,.108,a,ivory);
      }
      pad(0,0,.20,.20,0,honey);
    }else{
      // Mirrored rows of chevron embroidery.
      for(const s of [-1,1])for(const [row,thread] of [[.28,trim],[.47,ivory]]){
        const path=Array.from({length:9},(_,i)=>[(i-4)*.186,s*(row+.13*(i%2))]);
        stitch(path,width*.018,thread);
      }
    }
  }

  // Leave the seat centres open for the two family pets that nap here.
  // Taupe sofa faces +X, child-sized navy sofa faces -Z.
  pillow(.444,.498,-1.665,tau/4+.09,-.29,.11,.454,.452,.107,teal,ivory,'paw');
  pillow(.435,.498,-2.568,tau/4-.05,-.24,-.075,.426,.421,.092,0xe99328,rose,'chevron');
  pillow(1.965,.318,-.384,Math.PI+.11,-.26,.10,.31,.302,.073,rose,honey,'daisy');
  pillow(2.739,.318,-.385,Math.PI-.12,-.28,-.14,.304,.265,.069,0x42a7a6,honey,'chevron');

  const group=build({paint:new THREE.MeshStandardMaterial({vertexColors:true,map:linen(),roughness:.96})});
  const fabric=group.children[0];
  fabric.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  return group;
}
