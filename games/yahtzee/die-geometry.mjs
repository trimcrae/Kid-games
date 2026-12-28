// Both WebGL tables use the same milled die and recessed enamel.
import * as T from '../../house-test/vendor/three.module.min.js';
import {ivoryMesh} from './ivory-mesh.mjs?v=polish2';

function unpack([v,i]){
  const bytes=Uint8Array.from(atob(v),c=>c.charCodeAt(0));
  const dv=new DataView(bytes.buffer),positions=[],normals=[];
  for(let offset=0;offset<bytes.length;offset+=9){
    for(let n=0;n<3;n++)positions.push(dv.getInt16(offset+n*2,true)/20000);
    const n=new T.Vector3(dv.getInt8(offset+6),dv.getInt8(offset+7),dv.getInt8(offset+8)).normalize();
    normals.push(n.x,n.y,n.z);
  }
  const ib=Uint8Array.from(atob(i),c=>c.charCodeAt(0));
  const ix=new DataView(ib.buffer),indices=new Uint16Array(ib.length/2);
  for(let k=0;k<indices.length;k++)indices[k]=ix.getUint16(k*2,true);
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(indices,1));
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.computeBoundingSphere();
  return g;
}
export const [ivoryBody,pipWells]=ivoryMesh.map(unpack);
