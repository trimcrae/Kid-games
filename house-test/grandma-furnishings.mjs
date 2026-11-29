import {buildGrandmaCurio} from './grandma-curio.mjs?v=20261129-grandma-tour-entry';
// Grandma's house: additive, hand-built room dressing and real window openings.
// Design coordinates below are the original model export in metres; all vertical
// dimensions are above its ground floor. There are no photographs or downloaded textures.
import * as T from './vendor/three.module.min.js';
import {GRANDMA_SHIFT as S} from './grandma-layout.mjs?v=20261129-grandma-west';
const Y=-.82, TAU=2*Math.PI, pi=Math.PI;
const wood='#a26d42',darkWood='#63432e',honey='#c7945b',walnut='#795135',ivory='#efe6d2',cream='#d7c9ac',
  teal='#4a7770', sage='#708a75',rust='#ae583e',red='#8f3948',brass='#b99961',ink='#323c3b',black='#282a29',
  blush='#d68e89',blue='#4d7486',silver='#a9aeaa',white='#f5f1e6';
const stops=[
 ['Family room toy cubbies',14.285,42.22,.35,1.56,.94],
 ['Family room dollhouse',14.275,44.46,.39,1.12,1.02],
 ['Family room play stroller',14.14,45.34,.45,.49,.63],
 ['Kitchen prep counter',12.085,35.68,.52,1.38,.925],
 ['Sitting room lamp table',7.24,45.96,.42,.50,.53],
 ["Grandparents' bed",17.47,45.23,1.69,2.03,.59],
 ['Left nightstand',16.26,45.98,.50,.42,.55],['Right nightstand',18.68,45.98,.50,.42,.55],
 ['Bedroom dresser',19.24,42.28,.43,1.35,.88],['Bedroom corner basket',15.20,45.86,.46,.46,.45],
 ['Second bath vanity',19.23,39.66,.45,.84,.87],['Second bath WC',17.11,39.39,.44,.59,.70],
 ['Hall closet storage',15.51,38.53,1.25,.31,1.75],['Bedroom closet clothes rail',15.01,39.72,.37,1.01,1.55],
 ['Garage parked blue hatchback',6.04,36.73,1.48,3.61,1.40],
 ['Garage parked mulberry wagon',8.42,36.73,1.51,3.74,1.36],['Garage workbench',5.95,39.80,1.52,.41,.83],
];
export const grandmaFurnishingBoxes=stops.map(([name,x,z,w,d,h])=>({name,min:[S.x+x-w/2,Y,S.z+z-d/2],max:[S.x+x+w/2,Y+h,S.z+z+d/2]}));
// axis z means a window in an X-running wall. sign points into the room.
const glazing=[
 ['Family picture window','z',12.94,46.60,3.07,.94,2.15,-1,'shade'],
 ['Sitting room garden window','z',7.28,46.60,2.34,.89,2.07,-1,'drape'],
 ['Sitting room side window','x',42.89,4.82,1.79,.92,2.08,1,'drape'],
 ['Kitchen sink window','z',10.49,34.15,1.13,1.18,2.07,1,'shade'],
 ["GG's bedroom window",'z',16.81,34.19,2.12,1.06,2.09,1,'shade'],
 ["Grandparents' reading window",'x',44.25,19.58,1.59,.89,2.05,-1,'shade'],
 ["Grandparents' rear window",'z',15.98,46.60,1.19,1.10,2.06,-1,'shade'],
 ['Second bath privacy window','x',39.77,19.58,.60,1.49,2.12,-1,'frost'],
 ['Garage clerestory','x',36.93,4.82,1.63,1.49,2.08,1,'plain'],
 ['Garage door lights','z',7.20,34.15,3.41,1.53,1.90,1,'garage']
];
const cuts=glazing.map(([,ax,c,f,w,lo,hi])=>ax==='z'?[c-w/2,lo,f-.31,c+w/2,hi,f+.31]:[f-.31,lo,c-w/2,f+.31,hi,c+w/2]);
// v42 uses solid, untextured blocks for the two sketch-only chairs. Remove
// just their visual triangles, keeping the canonical collision pads.
const oldSeats=[[5.65,.001,45.28,6.55,.38,46.04],[7.93,.001,45.27,8.81,.38,46.08]];
function carve(group){
 const bs=cuts.map(b=>[b[0]+S.x,b[1]+Y,b[2]+S.z,b[3]+S.x,b[4]+Y,b[5]+S.z]);
 // Convex subtraction: emit fragments on the outside of each half-space,
 // passing only the surviving interior polygon on to the next plane.
 function subtract(poly,b){
  let pieces=[],inside=poly;
  for(const [axis,v,s] of [[0,b[0],1],[0,b[3],-1],[1,b[1],1],[1,b[4],-1],[2,b[2],1],[2,b[5],-1]]){
   const keep=[],out=[];
   for(let i=0;i<inside.length;i++){const a=inside[i],c=inside[(i+1)%inside.length],u=(a[axis]-v)*s,t=(c[axis]-v)*s;
    (u>=0?keep:out).push(a);
    if((u>=0)!==(t>=0)){const q=a.map((value,k)=>value+(c[k]-value)*u/(u-t));keep.push(q);out.push(q);}
   }
   if(out.length>2)pieces.push(out);inside=keep;if(inside.length<3)break;
  }
  return pieces;
 }
 let altered=0,removedSeats=0;
 for(const m of group.children){const geom=m.geometry;if(!geom||m.name.startsWith('Grandma roof'))continue;
  const p=geom.getAttribute('position'),n=geom.getAttribute('normal');if(!p||!n||geom.index)continue;
  const modified=new Map();
  for(let i=0;i<p.count;i+=3){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),d=p.getX(i+1),e=p.getY(i+1),f=p.getZ(i+1),g=p.getX(i+2),h=p.getY(i+2),k=p.getZ(i+2);
   const x0=Math.min(a,d,g),x1=Math.max(a,d,g),y0=Math.min(b,e,h),y1=Math.max(b,e,h),z0=Math.min(c,f,k),z1=Math.max(c,f,k);
   const relevant=bs.filter(v=>x0<v[3]&&x1>v[0]&&y0<v[4]&&y1>v[1]&&z0<v[5]&&z1>v[2]);
   if(!relevant.length){
    if(/Furniture orientation anchors/.test(m.name)&&oldSeats.some(v=>x0>=v[0]+S.x&&x1<=v[3]+S.x&&y0>=Y-.003&&y1<Y+v[4]&&z0>=v[2]+S.z&&z1<=v[5]+S.z)){modified.set(i,[]);removedSeats++;}
    continue;
   }
   const tri=[0,1,2].map(k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k),n.getX(i+k),n.getY(i+k),n.getZ(i+k)]);
   let polys=[tri];for(const b of relevant)polys=polys.flatMap(poly=>subtract(poly,b));
   if(polys.length===1&&polys[0].length===3&&polys[0].every((v,k)=>v===tri[k]))continue;
   modified.set(i,polys);altered++;
  }
  if(!modified.size)continue;
  const pts=[],norm=[];for(let i=0;i<p.count;i+=3){
   if(!modified.has(i)){for(let k=i;k<i+3;k++){pts.push(p.getX(k),p.getY(k),p.getZ(k));norm.push(n.getX(k),n.getY(k),n.getZ(k));}continue;}
   for(const poly of modified.get(i))for(let j=1;j+1<poly.length;j++){for(const v of [poly[0],poly[j],poly[j+1]]){pts.push(v[0],v[1],v[2]);norm.push(v[3],v[4],v[5]);}}
  }
  const neo=new T.BufferGeometry();neo.setAttribute('position',new T.Float32BufferAttribute(pts,3));neo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));neo.computeBoundingSphere();m.geometry=neo;geom.dispose();
 }
 return {altered,removedSeats};
}
const V=(x,y,z)=>new T.Vector3(x,y,z),q=new T.Quaternion(),scale=V(1,1,1);
const primitives=new Map();
function primitive(id,get){if(!primitives.has(id))primitives.set(id,get());return primitives.get(id);}
const geomBox=()=>primitive('box',()=>new T.BoxGeometry(1,1,1)),geomBall=()=>primitive('ball',()=>new T.SphereGeometry(1,14,9));
const cyl=(r1=1,r2=1,N=16)=>primitive('c'+[r1,r2,N],()=>new T.CylinderGeometry(r1,r2,1,N));
// True rounded upholstery, not cubes with a painted-on seam.
function rounded(w,h,d,r){const id='pad'+[w,h,d,r];return primitive(id,()=>{
 // Put vertices in the rounded edge profile, not across wide flat faces.
 // Larger upholstered pieces get two curved segments around each chamfer.
 const seg=Math.max(w,h,d)>.53&&r>=.030?5:3;
 const g=new T.BoxGeometry(w,h,d,seg,seg,seg),p=g.attributes.position,n=g.attributes.normal;
 const coord=(v,s)=>{const k=Math.max(0,Math.min(seg,Math.round((v/s+.5)*seg)));return seg===3?[-s/2,-s/2+r,s/2-r,s/2][k]:[-s/2,-s/2+.41*r,-s/2+r,s/2-r,s/2-.41*r,s/2][k];};
 for(let i=0;i<p.count;i++){const a=V(coord(p.getX(i),w),coord(p.getY(i),h),coord(p.getZ(i),d)),c=V(T.MathUtils.clamp(a.x,-w/2+r,w/2-r),T.MathUtils.clamp(a.y,-h/2+r,h/2-r),T.MathUtils.clamp(a.z,-d/2+r,d/2-r)),v=a.clone().sub(c);
  if(v.lengthSq()>0){v.normalize();a.copy(c).addScaledVector(v,r);n.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,a.x,a.y,a.z);}
 }return g;
 });}
function texture(name,colorFn,w=256,h=w){const bytes=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=colorFn((i+.5)/w,(j+.5)/h,i,j);const o=4*(j*w+i);bytes[o]=c[0];bytes[o+1]=c[1];bytes[o+2]=c[2];bytes[o+3]=255;}
 const t=new T.DataTexture(bytes,w,h);t.name=name;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t;}
const hash=(a,b)=>{let h=Math.imul(a^Math.imul(b,198491317),1597334677)>>>0;h=Math.imul(h^(h>>>16),2246822507)>>>0;return (h^(h>>>13))>>>0;};
const mix=(c,t)=>c.map(x=>Math.round(Math.min(255,Math.max(0,x+t))));
function rugTexture(style){const floor=style==='floor',bot=style==='sprig';
 return texture(style,(u,v,i,j)=>{
  const grain=((hash(i,j)%100)/100-.50)*12+((i+j)%3-1)*3;
  if(floor){const cloud=4*Math.sin(u*12.566)*Math.cos(v*18.85);return mix([214,207,191],grain+cloud);}
  if(bot){let p=u*3,q=v*3;let dx=p%1-.5,dy=q%1-.5;let k=[226,210,177];
   const stem=.11*Math.sin((dy+.13)*6);if(Math.abs(dx-stem)<.009&&Math.abs(dy)<.33)k=[105,121,89];
   for(const [x,y,angle,c] of [[-.095,-.17,-.8,[113,132,92]],[.094,-.02,.7,[112,133,97]],[-.066,.12,-.7,[136,146,102]],[.043,.23,.32,[150,103,99]]]){
    const X=(dx-x)*Math.cos(angle)+(dy-y)*Math.sin(angle),Z=-(dx-x)*Math.sin(angle)+(dy-y)*Math.cos(angle);if((X/.058)**2+(Z/.108)**2<1)k=c;
   }return mix(k,grain*.6);
  }
  let p=Math.min(u,1-u),q=Math.min(v,1-v),border=Math.min(p,q*1.35),angle=Math.atan2((v-.5)*1.36,u-.5),dist=Math.hypot((u-.5)*1.05,(v-.5)*1.34);
  let a=style==='hall'?[[143,81,68],[226,200,159],[77,99,87],[153,114,75]]:[[198,183,151],[227,212,176],[111,128,104],[140,95,72]];
  let k=a[0];if(border<.014||border>.112&&border<.120)k=a[2];else if(border<.025||border>.097&&border<.107)k=a[1];else if(border<.091){
   const s=p<q*1.35?v*20:u*14, l=(border-.055)/.030,ep=Math.abs((s%1)-.50)*2;
   k=ep+Math.abs(l)<.99?a[2]:a[1];if(ep+Math.abs(l)<.41)k=a[3];
  }else if(dist <.162+.023*Math.cos(angle*8))k=dist<.080?a[2]:a[1];
  else {const a1=(u-.5)*9,b1=(v-.5)*11;const xx=Math.abs(a1-Math.round(a1)),yy=Math.abs(b1-Math.round(b1));
   if(xx*1.2+yy<.105)k=a[2];else if(p<.23&&q<.22&&(p-.15)**2+(q-.15)**2<.004)k=a[1];}
  return mix(k,grain*.7);
 },bot||floor?128:384);}
function materials(){const vertex={vertexColors:true,roughness:.79};
 const standard=(r,m)=>new T.MeshStandardMaterial({...vertex,roughness:r,metalness:m});
 return {solid:standard(.72,.02),fabric:standard(.94,0),metal:standard(.40,.28),glaze:standard(.23,.19),
 rug:new T.MeshStandardMaterial({color:0xffffff,map:rugTexture('garden'),roughness:1}),
 runner:new T.MeshStandardMaterial({color:0xffffff,map:rugTexture('hall'),roughness:1}),
 broadloom:new T.MeshStandardMaterial({color:0xffffff,map:rugTexture('floor'),roughness:1}),
 botanical:new T.MeshStandardMaterial({color:0xffffff,map:rugTexture('sprig'),roughness:1}),
 glass:new T.MeshStandardMaterial({color:0xb4d5dc,transparent:true,opacity:.19,roughness:.22,metalness:.14,side:T.DoubleSide,depthWrite:false}),
 frost:new T.MeshStandardMaterial({color:0xc2d4cd,transparent:true,opacity:.79,roughness:.85,side:T.DoubleSide,depthWrite:false})};}
// Batched meshes share vertex color and surface character. Each room remains a
// separate frustum-culling cell instead of submitting hundreds of tiny draws.
function kit(parent){
 const mats=materials(),buf=new Map(),palette=new Map(),normmat=new T.Matrix3(),v=V(0,0,0),n=V(0,0,0);
 let stack=[new T.Matrix4()],room='Common';
 function setRoom(s){room=s;}
 function local(x,y,z,rot,fn){const m=new T.Matrix4().makeRotationY(rot);m.setPosition(x,y,z);stack.push(stack.at(-1).clone().multiply(m));fn();stack.pop();}
 function add(g,x,y,z,c,cat='solid',sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,rotation){
  const key=room+'|'+cat;if(!buf.has(key))buf.set(key,{p:[],n:[],c:[],u:[],i:[]});const o=buf.get(key),off=o.p.length/3;
  const mat=stack.at(-1).clone().multiply(new T.Matrix4().compose(V(x,y,z),rotation||q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),scale.set(sx,sy,sz)));normmat.getNormalMatrix(mat);
  if(!palette.has(c))palette.set(c,new T.Color(c));const col=palette.get(c);
  const p=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(mat);o.p.push(v.x,v.y,v.z);n.fromBufferAttribute(nor,i).applyMatrix3(normmat).normalize();o.n.push(n.x,n.y,n.z);
   o.c.push(col.r,col.g,col.b);o.u.push(uv?.getX(i)||0,uv?.getY(i)||0);
  }
  const idx=g.index;for(let i=0;i<(idx?idx.count:p.count);i++)o.i.push(off+(idx?idx.getX(i):i));
 }
 const box=(x,y,z,w,h,d,c,cat='solid',rx=0,ry=0,rz=0)=>add(geomBox(),x,y,z,c,cat,w,h,d,rx,ry,rz);
 const pad=(x,y,z,w,h,d,r,c,cat='fabric',rx=0,ry=0,rz=0)=>add(rounded(w,h,d,Math.min(r,w/2,h/2,d/2)),x,y,z,c,cat,1,1,1,rx,ry,rz);
 const ball=(x,y,z,wx,hy,dz,c,cat='solid',rx=0,ry=0,rz=0)=>add(geomBall(),x,y,z,c,cat,wx,hy,dz,rx,ry,rz);
 const drum=(x,y,z,r,rr,h,c,cat='solid',rx=0,ry=0,rz=0,N=20)=>add(cyl(r===0?0:r/Math.max(r,rr),rr/Math.max(r,rr),N),x,y,z,c,cat,Math.max(r,rr),h,Math.max(r,rr),rx,ry,rz);
 const rod=(a,b,r,rr,c,cat='solid',N=10)=>{const p=V(...a),s=V(...b),v=s.clone().sub(p),l=v.length();if(l<1e-6)return;const mid=p.addScaledVector(v,.5),max=Math.max(r,rr);
  add(cyl(rr/max,r/max,N),mid.x,mid.y,mid.z,c,cat,max,l,max,0,0,0,new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()));};
 const line=(coords,r,c,cat='solid')=>{for(let i=1;i<coords.length;i++)rod(coords[i-1],coords[i],r,r,c,cat);};
 function surface(points,indices,c,cat,uvs){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs||points.flatMap(v=>[v[0],v[2]]),2));g.setIndex(indices);g.computeVertexNormals();add(g,0,0,0,c,cat);}
 function mat(x,y,z,w,d,kind='rug',rep=1){surface([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],[0,2,1,0,3,2],white,kind,[0,0,rep,0,rep,rep,0,rep]);}
 function pack(){let tri=0;const byRoom={};
  for(const [key,b] of buf){const [room,k]=key.split('|'),geo=new T.BufferGeometry();for(const [name,a,size] of [['position',b.p,3],['normal',b.n,3],['uv',b.u,2],['color',b.c,3]])geo.setAttribute(name,new T.Float32BufferAttribute(a,size));
   geo.setIndex(b.i);geo.computeBoundingSphere();const mesh=new T.Mesh(geo,mats[k]);mesh.name='Grandma: '+room+' / '+k;mesh.layers.enable(1);
   mesh.castShadow=mesh.receiveShadow=false;parent.add(mesh);tri+=b.i.length/3;byRoom[room]=(byRoom[room]||0)+b.i.length/3;
  }return {triangles:tri,drawGroups:buf.size,rooms:byRoom};
 }
 return {add,box,pad,ball,drum,rod,line,surface,mat,local,setRoom,pack};
}
function windowLedgers(K){
 const {box,rod,drum,surface,local,setRoom}=K;
 for(const [name,axis,c,f,w,lo,hi,sg,style] of glazing){
  setRoom(axis==='z'&&f<35?'Front windows':c>40&&axis==='x'||axis==='z'&&f>45?'Living windows':'Side windows');
  const x=axis==='z'?c:f,z=axis==='z'?f:c,rot=axis==='z'?(sg>0?0:pi):(sg>0?pi/2:-pi/2);
  local(x,0,z,rot,()=>{
   const h=hi-lo,gar=style==='garage';const frame=gar?darkWood:white;
   // Four inner reveal faces, stepped outer casing, inside stool and aprons.
   for(const s of [-1,1]){
    box(s*(w/2+.018),lo+h/2,0,.043,h+.07,.19,frame);
    for(const face of [-1,1])box(s*(w/2+.031),lo+h/2,face*.105,.078,h+.12,.026,frame);
    box(0,s===1?hi+.018:lo-.019,0,w+.09,.048,.21,frame);
   }
   box(0,lo-.027,.107,w+.19,.045,.16,frame);
   if(!gar){box(0,lo-.079,.095,w+.095,.068,.033,ivory);box(0,hi+.050,.109,w+.17,.078,.042,white);}
   const cols=gar?8:w>2?3:2;
   for(let i=0;i<=cols;i++)box(-w/2+i*w/cols,lo+h/2,-.004,i===0||i===cols?.037:.038,h,.052,frame);
   if(!gar){box(0,lo+h*.53,-.007,w,.039,.05,frame);box(0,lo+.020,-.01,w,.033,.045,frame);}
   // A single glazing sheet leaves real visibility, including from outside.
   surface([[-w/2,lo,-.014],[w/2,lo,-.014],[w/2,hi,-.014],[-w/2,hi,-.014]],[0,1,2,0,2,3],white,style==='frost'?'frost':'glass');
   if(style==='shade'){
    box(0,hi-.020,.080,w-.05,.070,.090,ivory);
    for(let i=0;i<4;i++)box(0,hi-.09-i*.043,.066,w-.080,.019,.043,cream,'solid',-.23);
    rod([w*.39,hi-.061,.098],[w*.39,hi-.27,.098],.003,.003,darkWood);
   }
   if(style==='drape'){
    rod([-w*.56,hi+.091,.118],[w*.56,hi+.091,.118],.018,.018,darkWood,'solid',12);
    for(const s of [-1,1]){drum(s*w*.56,hi+.091,.118,.033,.033,.045,brass,'metal',0,0,pi/2);
     // Pleated, gathered sheer side panel, with depth and uneven hem.
     const points=[],ix=[],L=8,M=5;for(let j=0;j<=M;j++)for(let i=0;i<=L;i++){
      const t=i/L,v=j/M;points.push([s*(w*(.49-(.14+.07*(1-v))*t)),lo-.105+v*(h+.175)+.016*Math.cos(t*6*pi)*(1-v),.124+.045*Math.sin(t*6*pi)+.025*Math.sin(v*pi)]);}
     for(let j=0;j<M;j++)for(let i=0;i<L;i++){const a=j*(L+1)+i,b=a+1,d=a+L+1;ix.push(...(s<0?[a,b,d,b,d+1,d]:[a,d,b,b,d,d+1]));}
     surface(points,ix,ivory,'fabric');}
    // Maroon scalloped valance, stitched lower edge.
    let edge=[];for(let i=0;i<30;i++){const x=-w/2+w*i/29,hem=hi-.038-.104*Math.abs(Math.sin(pi*3*i/29));
     edge.push([x,hem,.155+.024*Math.cos(i*.96)]);}
    const verts=edge.flatMap(([x,y,z])=>[[x,hi+.062,z],[x,y,z]]),ix=[];for(let i=0;i<29;i++)ix.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2);
    surface(verts,ix,red,'fabric');K.line(edge,.006,'#ac7670','fabric');
   }
  });
 }
}
function toyCorner(K){
 const {local,setRoom,box,ball,drum,rod,pad}=K;setRoom('Toy corner');
 local(14.28,0,42.22,-pi/2,()=>{
  // Two-tier honey-coloured cubby shelf. Objects sit in open compartments;
  // no painted toy silhouettes: peek in from either end and see their depth.
  const W=1.56,D=.33;
  for(const s of [-1,1])box(s*(W/2-.021),.497,0,.043,.87,D,wood);
  box(0,.495,-.142,W-.06,.81,.035,'#77634d');box(0,.075,0,W-.025,.073,D,honey);box(0,.488,0,W-.04,.041,D,honey);box(0,.93,0,W+.035,.054,D+.045,honey);
  for(const xx of [-.26,.26])box(xx,.507,0,.031,.785,D,honey);
  for(const [cx,co] of [[-.51,'#b77861'],[.51,'#839787']]){
   pad(cx,.237,.035,.421,.249,.247,.026,co,'fabric');box(cx,.350,.036,.433,.028,.257,cream);
   box(cx,.289,.164,.125,.031,.009,'#544a3a');box(cx,.287,.168,.095,.015,.007,ivory);
   for(let j=0;j<4;j++)box(cx,.155+j*.041,.160,.394,.009,.008,'#a18d73');
  }
  for(let j=0;j<6;j++){
   const h=.187+.040*Math.cos(j*1.7);const cols=[teal,rust,blush,'#b6a05d',blue,sage];
   box(-.709+j*.060,.511+h/2,.045,.045,h,.163,cols[j],'solid',0,0,(j===5?-.11:0));
   box(-.709+j*.060,.544,.129,.031,.012,.006,ivory);
  }
  // Little train on the upper shelf with actual wheels and chimney.
  for(const [x,c] of [[.39,teal],[.58,rust]]){
   box(x,.563,.064,.158,.062,.11,c);box(x+.023,.627,.057,.066,.077,.092,ivory);
   for(const s of [-1,1])for(const t of [-1,1])drum(x+s*.047,.533,.060+t*.059,.028,.028,.012,ink,'solid',pi/2);
  }drum(.351,.627,.061,.018,.021,.071,brass);
  // Ring stacker, alphabet blocks (inlaid shapes rather than private text).
  rod([-.028,.525,.038],[-.028,.784,.038],.014,.014,walnut);
  for(let j=0;j<4;j++)drum(-.028,.546+.040*j,.038,.086-.013*j,.091-.013*j,.044,[teal,'#e5b752',rust,'#687fab'][j]);
  for(const [x,y,z,c] of [[-.095,.170,.044,blush],[.026,.164,.040,teal],[-.023,.275,.029,honey],[.125,.161,.032,rust]]){
   pad(x,y,z,.109,.112,.108,.010,c,'solid');drum(x,y,z+.055,.020,.020,.008,ivory,'solid',pi/2,0,0,6);
  }
  // An original stuffed bear with a distinct muzzle and paws.
  const bear=(x,y,z)=>{
   ball(x,y+.093,z,.069,.091,.048,'#a87f59','fabric');ball(x,y+.188,z,.069,.063,.055,'#b48c66','fabric');
   for(const s of [-1,1]){ball(x+s*.052,y+.236,z,.024,.028,.019,'#aa8058','fabric');ball(x+s*.058,y+.098,z+.015,.025,.049,.028,'#aa8058','fabric');
    ball(x+s*.040,y+.031,z+.024,.034,.030,.035,'#a77c51','fabric');ball(x+s*.024,y+.194,z+.050,.0065,.0065,.004,ink);}
   ball(x,y+.168,z+.046,.031,.021,.023,cream,'fabric');ball(x,y+.181,z+.067,.012,.008,.008,ink);};
  bear(-.57,.957,.022);
  const balls=[['#c6935c',.043],['#8099a2',.037],['#ce9d91',.029]];for(let j=0;j<3;j++)ball(.37+j*.08,.965+balls[j][1],.019,balls[j][1],balls[j][1],balls[j][1],balls[j][0],'fabric');
 });
 local(14.28,0,44.46,-pi/2,()=>{
  // Orange-roofed dollhouse: open façade, interior floors, room dividers and attic.
  box(0,.090,0,1.10,.117,.37,wood);box(0,.531,-.138,1.04,.822,.046,'#e1bd9a');
  for(const s of [-1,1])box(s*.509,.538,0,.043,.830,.353,ivory);
  for(const y of [.153,.516,.899])box(0,y,0,1.035,.040,.36,honey);
  box(.104,.331,-.007,.028,.322,.304,ivory);box(-.182,.706,-.007,.026,.34,.304,ivory);
  for(const s of [-1,1])box(s*.267,.994,0,.595,.053,.447,'#c66c37','solid',0,0,-s*.365);
  for(const x of [-.34,.29]){box(x,.693,-.108,.165,.163,.015,blue);box(x,.695,-.097,.012,.163,.013,white);box(x,.693,-.097,.165,.012,.013,white);}
  box(-.30,.188,.035,.24,.035,.13,teal);box(-.30,.225,-.020,.24,.084,.036,teal);box(.27,.585,.021,.172,.082,.104,blush);
 });
 // Pink folding stroller beside the toy corner.
 local(14.13,0,45.33,-.42,()=>{
  for(const s of [-1,1]){rod([s*.156,.090,.132],[s*.148,.551,-.140],.012,.012,silver,'metal');
   rod([s*.156,.090,-.157],[s*.144,.383,.101],.012,.012,silver,'metal');
   for(const z of [-.159,.142]){drum(s*.157,.073,z,.066,.066,.033,black,'solid',0,0,pi/2);drum(s*.176,.073,z,.028,.028,.008,blush,'solid',0,0,pi/2);}
  }
  rod([-.153,.551,-.14],[.153,.551,-.14],.021,.021,ink);pad(0,.269,.014,.263,.055,.213,.025,blush);pad(0,.37,-.071,.264,.226,.044,.02,'#b76f80','fabric',-.25);
  rod([-.147,.346,.121],[.147,.346,.121],.014,.014,blush);
 });
}
function seating(K){
 const {local,setRoom,pad,box,ball,rod,drum,line,mat}=K;setRoom('Sitting room');
 // Wool pile covers the room, rather than coloring a hard floor beige.
 mat(7.323,.011,43.37,4.766,6.38,'broadloom',5);
 function armchair(x,z,angle,mode){
  const floral=mode==='floral',tint=floral?cream:mode==='wine'?'#824050':'#776e64',cat=floral?'botanical':'fabric';
  local(x,0,z,angle,()=>{
   for(const s of [-1,1])for(const t of [-1,1])rod([s*.316,.010,t*.261],[s*.285,.24,t*.237],.022,.032,darkWood);
   box(0,.195,.004,.655,.088,.536,darkWood);pad(0,.329,.028,.657,.228,.596,.075,tint,cat);
   pad(0,.453,.050,.594,.115,.498,.051,tint,cat);
   pad(0,.688,-.207,.607,.555,.129,.057,tint,cat,-.11);
   if(floral){for(const s of [-1,1]){
    rod([s*.340,.218,.198],[s*.356,.612,.175],.018,.027,wood);rod([s*.338,.226,-.208],[s*.349,.664,-.212],.021,.024,wood);
    const a=[[s*.350,.652,-.208],[s*.361,.637,-.153],[s*.362,.624,.083],[s*.348,.613,.221]];
    line(a,.029,honey);ball(s*.347,.611,.221,.032,.028,.037,honey);}
    // Narrow piping on the top seat, top of upholstered back and seat ends.
    line([[-.258,.489,.280],[-.292,.480,.261],[-.297,.476,-.171]],.0048,honey);
    rod([-.255,.942,-.22],[.255,.942,-.22],.008,.008,cream,'fabric');
   }else{
    for(const s of [-1,1]){
     pad(s*.302,.477,.025,.140,.277,.571,.061,tint);pad(s*.306,.600,.022,.157,.098,.55,.041,tint);
     line([[s*.374,.588,.221],[s*.374,.607,.141],[s*.374,.607,-.143],[s*.374,.587,-.225]],.005,'#b48481','fabric');
    }pad(0,.836,-.186,.529,.160,.130,.055,tint);pad(0,.273,.312,.544,.201,.060,.027,tint);
    for(const xx of [-.144,0,.144])ball(xx,.757,-.123,.010,.012,.007,'#663842','fabric');
   }
  });
 }
 armchair(6.10,45.64,pi-.17,'floral');armchair(8.37,45.64,pi+.20,'wine');
 // A soft lap throw on the center recliner and a loosely folded green throw
 // on the charcoal couch (both existing anchors keep their footprints).
 pad(6.57,.499,43.46,.367,.048,.374,.020,'#9eaaa0','fabric',0,.07);
 pad(7.05,.471,40.93,.64,.041,.45,.018,'#7e9479','fabric');
 for(let i=0;i<10;i++)rod([6.755+i*.064,.469,41.142],[6.755+i*.064,.433,41.201],.005,.004,'#a5b29a','fabric');
 local(7.24,0,45.96,0,()=>{
  pad(0,.507,0,.467,.058,.483,.019,walnut,'solid');for(let s of [-1,1])for(let t of [-1,1])rod([s*.17,.010,t*.18],[s*.16,.48,t*.17],.021,.033,wood);box(0,.193,.008,.351,.026,.35,wood);
  drum(-.034,.584,-.045,.081,.092,.063,brass,'metal');drum(-.034,.723,-.045,.030,.062,.226,teal,'glaze');
  drum(-.034,.918,-.045,.098,.157,.216,ivory,'fabric');ball(-.034,1.040,-.045,.018,.021,.018,brass);
  box(.105,.550,.107,.148,.023,.108,teal);box(.107,.565,.106,.139,.008,.104,ivory);
 });
 mat(12.39,.035,43.68,2.77,3.40,'rug');
 mat(13.30,.019,34.72,.70,.64,'runner'); // entry mat, not the adjacent diamond
}
function worktop(K){
 const {local,setRoom,pad,box,rod,ball,drum,line}=K;setRoom('Kitchen');
 // The approach ledge with cups is separate from the sink and the range: a
 // second, usable-looking run on the partition. Keep the center aisle open.
 local(12.085,0,35.68,-pi/2,()=>{
  box(0,.072,-.015,1.29,.123,.423,darkWood);box(0,.490,0,1.33,.732,.459,wood);
  for(let j=0;j<3;j++){
   let x=(j-1)*.432;box(x,.464,.237,.409,.49,.021,honey);box(x,.468,.251,.319,.391,.012,'#a9774b');
   box(x,.763,.237,.405,.126,.024,'#b68552');rod([x-.047,.765,.267],[x+.047,.765,.267],.008,.008,brass,'metal');
   drum(x+.142,.650,.268,.015,.015,.020,brass,'metal',pi/2);
  }
  pad(0,.884,.021,1.46,.087,.595,.016,'#e7d2ad','solid');
  box(0,.948,-.236,1.42,.082,.032,'#d5bd98');box(0,.862,.307,1.411,.024,.022,'#b29673');
  // End-grain cutting board, handle, dry-goods jars, earthenware mug.
  pad(-.43,.938,.047,.315,.018,.208,.008,honey,'solid',0,-.11);box(-.25,.940,.052,.083,.015,.060,wood,'solid',0,-.11);
  for(let j=0;j<5;j++)box(-.553+j*.054,.948,.057,.008,.002,.172,'#b38a5c');
  for(const [x,h,r,c] of [[.46,.16,.058,ivory],[.59,.212,.052,teal]]){
   drum(x,.94+h/2,-.088,r,r*.95,h,c,'glaze');drum(x,.945+h,-.088,r*1.03,r*1.03,.023,wood);
  }
  function mug(x,z,c){drum(x,1.010,z,.052,.045,.134,c,'glaze');drum(x,1.079,z,.044,.044,.002,'#665345');
   const pts=[];for(let i=0;i<=9;i++){const a=-.5*pi+i*pi/9;pts.push([x+.05+.050*Math.cos(a),1.009+.037*Math.sin(a),z]);}line(pts,.007,c,'glaze');}
  mug(-.031,.093,teal);mug(.169,.032,'#b6634f');drum(.092,.947,-.128,.124,.116,.024,ivory,'glaze');
 });
 // Existing pale L-shaped counter remains. Boost the cabinet-side depth and
 // edge silhouette so its horizontal work surface reads from a short pet camera.
 for(const [start,end] of [[34.412,35.516],[36.025,36.667]]){const z=(start+end)/2;
  box(10.074,.877,z,.416,.045,end-start,'#ddd0b7');pad(10.277,.873,z,.059,.050,end-start,.011,'#dbc9ad','solid');
 }
 // Compact black-front toaster oven to the left of the stove, as in the tour.
 local(10.05,.901,34.99,pi/2,()=>{
  pad(0,.123,0,.390,.226,.238,.021,silver,'metal');
  box(-.033,.120,.123,.265,.149,.021,'#323a39');box(-.033,.120,.135,.211,.099,.002,'#5d5d54','glaze');
  rod([-.151,.189,.145],[.085,.189,.145],.008,.008,silver,'metal');for(let j=0;j<2;j++)drum(.129,.085+j*.083,.134,.022,.022,.016,ink,'solid',pi/2);
 });
 // Small orange enamel kettle, separate arch handle, lip, spout and knob.
 local(10.02,.889,35.72,.38,()=>{
  ball(0,.114,0,.129,.114,.115,'#c57737','glaze');drum(0,.190,0,.079,.089,.024,'#d79a55','metal');ball(0,.212,0,.019,.022,.018,ink);
  rod([.076,.111,0],[.161,.194,0],.040,.025,'#cb8640','glaze');let pts=[];for(let j=0;j<=14;j++){let a=pi*j/14;pts.push([.101*Math.cos(a),.157+.151*Math.sin(a),0]);}line(pts,.012,ink);
 });
}
function bedrooms(K){
 const {local,setRoom,pad,box,rod,drum,ball,line,mat}=K;setRoom('Bedrooms');
 mat(17.13,.012,35.296,4.69,2.071,'broadloom',5);mat(17.352,.012,43.564,4.94,5.99,'broadloom',6);
 const lamp=(x,z)=>{drum(x,.596,z,.073,.080,.032,brass,'metal');ball(x,.715,z,.070,.112,.066,teal,'glaze');drum(x,.893,z,.097,.145,.189,ivory,'fabric');ball(x,.997,z,.012,.016,.012,brass);};
 // Below the two stacked baths, the owner's plan identifies Grandma and
 // Grandpa Todd's bedroom. The furniture design here is a game interpretation.
 local(17.47,0,45.23,0,()=>{
  for(let s of [-1,1])for(let t of [-1,1])rod([s*.725,.027,t*.881],[s*.703,.274,t*.864],.043,.053,darkWood);
  pad(0,.256,0,1.66,.165,1.973,.034,wood,'solid');
  pad(0,.423,-.004,1.63,.193,1.95,.074,cream);pad(0,.511,-.218,1.663,.098,1.592,.041,'#8ea398');
  for(let s of [-1,1]){
   box(s*.823,.736,.95,.061,.988,.064,walnut);ball(s*.823,1.252,.95,.052,.053,.052,honey);
   pad(s*.393,.572,.661,.644,.126,.377,.055,ivory,'fabric',.12,0,s*.048);
  }
  for(let y of [.480,.970])box(0,y,.966,1.63,.081,.065,wood);
  for(let j=-4;j<=4;j++)box(j*.152,.727,.960,.111,.457,.045,honey);
  // Patchwork at the foot with alternating woven patches and binding.
  pad(0,.571,-.640,1.667,.038,.541,.017,'#ad7772');for(let i=0;i<8;i++)for(let j=0;j<3;j++)box(-.716+.204*i,.592,-.80+j*.160,.194,.003,.149,[teal,'#d1b896','#c69882','#929d87'][(i*3+j+(i%2))%4]);
  for(let i=0;i<13;i++)box(-.766+.128*i,.560,-.919,.010,.031,.025,ivory,'fabric');
 });
 for(const [x,z] of [[16.26,45.98],[18.68,45.98]]){
  local(x,0,z,0,()=>{for(const s of [-1,1])for(const t of [-1,1])box(s*.177,.121,t*.146,.036,.221,.036,walnut);
   box(0,.369,0,.439,.319,.344,wood);pad(0,.548,0,.483,.045,.387,.011,honey,'solid');
   for(let i=0;i<2;i++){box(0,.301+i*.137,-.177,.406,.116,.019,honey);drum(0,.301+i*.137,-.198,.012,.012,.018,brass,'metal',pi/2);}
   lamp(.007,.022);});
 }
 local(19.24,0,42.28,-pi/2,()=>{box(0,.405,0,1.29,.698,.37,wood);box(0,.807,0,1.352,.074,.428,honey);
  for(let j=0;j<3;j++)for(let s of [-1,1]){box(s*.314,.239+j*.200,.201,.597,.174,.035,honey);rod([s*.314-.058,.239+j*.2,.232],[s*.314+.058,.239+j*.2,.232],.009,.009,brass,'metal');}
  ball(.442,1.028,-.035,.070,.036,.081,sage);drum(.442,.927,-.035,.072,.046,.147,ivory,'glaze');
  for(let i=0;i<4;i++){const a=TAU*i/4;ball(.442+.042*Math.cos(a),1.075,-.035+.042*Math.sin(a),.043,.094,.024,sage,'fabric',.39*i,0,.35);}
  for(const [x,h,c] of [[-.36,.212,teal],[-.15,.149,'#bd896e']]){box(x,.849+h/2,-.030,h*.74,h,.026,walnut);box(x,.849+h/2,-.013,h*.59,h*.80,.011,c);}
 });
 local(15.20,0,45.86,-.2,()=>{drum(0,.226,0,.229,.172,.398,'#ac8d63');for(let i=0;i<6;i++)drum(0,.066+i*.054,0,.183+i*.008,.183+i*.008,.013,'#ceae7d');
  pad(0,.422,.032,.260,.080,.233,.032,'#90a396','fabric',.14,.1);});
 // A soft runner between the bed and the door, clear of the bedroom portal.
 mat(16.01,.024,43.34,1.02,2.40,'runner');
}
function closetsAndBath(K){
 const {setRoom,box,rod,drum,pad,ball,mat,local}=K;setRoom('Service rooms');
 local(15.52,0,38.55,pi,()=>{
  for(const s of [-1,1])box(s*.62,.87,0,.043,1.69,.326,wood);
  for(let j=0;j<4;j++)box(0,.23+j*.410,0,1.26,.035,.351,honey);
  for(let j=0;j<3;j++)for(let i=0;i<2;i++)for(let t=0;t<3;t++){
   let x=(i-.5)*.575+.02*Math.sin(t*1.9);pad(x,.267+j*.410+t*.054,.023,.463,.055,.234,.022,[ivory,sage,cream,blue][(i+j)%4]);}
 });
 local(15.02,0,39.71,pi/2,()=>{box(0,1.60,0,1.07,.055,.398,honey);rod([-.47,1.453,.056],[.47,1.453,.056],.015,.015,silver,'metal');
  for(let j=0;j<6;j++){const x=-.371+j*.146,c=[teal,rust,sage,ivory,blue,blush][j];
   rod([x,1.446,.057],[x,1.36,.061],.006,.006,darkWood);rod([x,1.367,.061],[x,1.283,.196],.008,.008,wood);rod([x,1.367,.061],[x,1.283,-.095],.008,.008,wood);
   pad(x,.995,.071,.063,.568,.251,.028,c);pad(x,1.245,.133,.065,.177,.178,.03,c,'fabric',-.50); }
  for(let j=0;j<2;j++)pad(-.22+j*.43,.170,0,.312,.275,.295,.025,'#ad9878','solid');
 });
 local(19.23,0,39.66,-pi/2,()=>{
  box(0,.449,0,.824,.740,.398,'#758b83');for(const s of [-1,1]){box(s*.202,.428,.209,.378,.592,.025,'#81988e');box(s*.202,.429,.223,.283,.478,.012,'#759085');drum(s*.076,.673,.241,.011,.011,.013,brass,'metal',pi/2);}
  pad(0,.859,0,.864,.073,.458,.018,ivory,'glaze');ball(0,.894,.023,.176,.012,.122,'#a0b1a9','glaze');drum(0,.935,-.127,.011,.014,.09,silver,'metal');rod([0,.979,-.127],[0,.981,-.044],.011,.011,silver,'metal');
  // Mirror hangs below/to the side of the privacy window, not over it.
  box(-.295,1.230,-.191,.204,.548,.028,honey);box(-.295,1.230,-.171,.167,.507,.014,'#a7bfbe','glaze');
 });local(17.13,0,39.38,.45,()=>{ball(0,.164,-.011,.140,.145,.186,white,'glaze');ball(0,.302,.039,.185,.116,.244,white,'glaze');ball(0,.379,.051,.179,.042,.222,ivory,'glaze');pad(0,.481,-.161,.324,.319,.132,.041,white,'glaze');pad(0,.650,-.161,.347,.032,.149,.010,ivory,'glaze');});
 mat(18.31,.019,39.76,.572,.72,'runner');
}
function garage(K){
 const {local,setRoom,box,pad,drum,rod,line,surface}=K;setRoom('Garage');
 // Each car has its own shell profile and greenhouse rather than a box
 // with four tires. Front is toward the driveway. No identifying plates.
 function vehicle(x,z,wagon){
  const paint=wagon?'#864956':'#497f88',accent=wagon?'#b16b76':'#739ba4',W=wagon?.755:.735,L=wagon?1.87:1.79;
  const tire='#292d2e',wheel='#b9b7ac',glass='#526c73',rear=wagon?.99:.91;
  local(x,0,z,0,()=>{
   // Hull lofts with bevelled shoulders, hood slope, tailgate and bumper.
   const loft=(profiles,color,cat)=>{
    const vs=[],ix=[];for(const [z,w,b,t,tw] of profiles)vs.push([-w*.91,b,z],[-w,b+.095,z],[-w,t-.072,z],[-tw,t,z],[tw,t,z],[w,t-.072,z],[w,b+.095,z],[w*.91,b,z]);
    for(let i=0;i<profiles.length-1;i++)for(let k=0;k<8;k++){const a=8*i+k,b=8*i+(k+1)%8;ix.push(a,a+8,b,b,a+8,b+8);}
    for(let k=1;k<7;k++){ix.push(0,k,k+1);let s=vs.length-8;ix.push(s,s+k+1,s+k);}
    surface(vs,ix,color,cat);
   };
   loft([[-L,.76*W,.305,.588,W*.65],[-L+.16,.945*W,.270,.692,W*.84],[-L+.52,W,.292,.762,W*.91],[-.73,W,.305,.802,W*.91],
    [.29,W,.294,.812,W*.94],[L-.30,.98*W,.300,.775,.87*W],[L,.86*W,.348,.725,.75*W]],paint,'metal');
   // Separate windscreen and side panes; body-color pillars, rubber window
   // line and a visible rear quarter pane distinguish hatch from longer wagon.
   const low=.805,high=wagon?1.344:1.391,roofX=W*.75,bottomX=W*.89,front=-.83,roofFront=-.376,roofBack=wagon?.800:.60,back=wagon?1.35:1.215;
   const left=[[-bottomX,low,front],[-roofX,high,roofFront],[-roofX,high,roofBack],[-bottomX,low,back]];
   const right=left.map(([x,y,z])=>[-x,y,z]);const surf=(p,c,k='glaze')=>surface(p,[0,1,2,0,2,3],c,k);
   surf([left[0],left[1],right[1],right[0]],glass);
   surf([right[3],right[2],left[2],left[3]],glass);
   surf([left[0],left[3],left[2],left[1]],glass);surf([right[0],right[1],right[2],right[3]],glass);
   pad(0,high+.011,(roofBack+roofFront)/2,roofX*2+.04,.085,roofBack-roofFront+.045,.032,paint,'metal');
   for(let s of [-1,1]){
    line([[s*bottomX,low,front],[s*roofX,high,roofFront],[s*roofX,high,roofBack],[s*bottomX,low,back]],.027,paint,'metal');
    rod([s*bottomX,.799,front],[s*bottomX,.799,back],.016,.016,black);
    rod([s*bottomX,.803,.17],[s*roofX,high,.19],.037,.034,ink);
    rod([s*bottomX,.803,.78],[s*roofX,high,.65],.015,.016,paint,'metal');
    for(let j=0;j<2;j++){
     let p=-.76+j*.85;line([[s*(W+.003),.768,p],[s*(W+.004),.462,p+.067],[s*(W-.012),.398,p+.105]],.005,ink);
     pad(s*(W+.008),.724,p+.63,.026,.029,.112,.013,accent,'metal');
    }
    rod([s*bottomX,.813,-.59],[s*(W+.061),.829,-.66],.015,.017,ink);pad(s*(W+.101),.864,-.678,.152,.079,.107,.033,paint,'metal');
    for(const zz of [-1.038,1.038]){
     // Axis along x. The mid-side skirts end above the wheel centers so
     // rubber dominates the silhouette instead of intersecting a black slab.
     drum(s*(W-.006),.290,zz,.289,.289,.129,tire,'solid',0,0,pi/2,28);
     drum(s*(W+.060),.290,zz,.204,.204,.016,'#505655','metal',0,0,pi/2,24);
     drum(s*(W+.072),.290,zz,.081,.081,.019,wheel,'metal',0,0,pi/2);
     for(let i=0;i<7;i++){const a=i*TAU/7;
      rod([s*(W+.077),.290+.060*Math.cos(a),zz+.060*Math.sin(a)],[s*(W+.075),.290+.174*Math.cos(a+.13),zz+.174*Math.sin(a+.13)],.018,.021,wheel,'metal',8);}
    }
    pad(s*(W*.61),.608,-L+.015,.246,.090,.058,.026,'#d4d4b3','glaze',0,-s*.13);
    pad(s*(W*.68),.621,L-.004,.200,.091,.041,.018,'#aa5149','glaze');
    if(wagon){rod([s*.403,high+.090,-.211],[s*.403,high+.090,.670],.018,.018,silver,'metal');for(let t of [-.198,.633])rod([s*.403,high+.028,t],[s*.403,high+.088,t],.016,.018,ink);}
   }
   for(let j=0;j<3;j++)box(0,.426+j*.031,-L-.004,.651-.05*j,.013,.014,ink);pad(0,.362,-L+.003,1.04,.065,.042,.018,ink);
   box(0,.497,L+.008,.238,.087,.008,'#c8c4b6');pad(0,.374,L-.012,1.08,.073,.048,.021,ink);
   for(let s of [-1,1])rod([s*.105,.842,-.798],[s*.516,.898,-.713],.009,.006,ink);
  });
 }
 vehicle(6.04,36.73,false);vehicle(8.42,36.73,true);
 // Front overhead door with a band of actual glazing cut in the exterior.
 // Light panels are inset on the room side; the striped casing is visible on approach too.
 for(let outward of [-1,1])local(7.20,0,34.15,outward>0?0:pi,()=>{
  for(let j=0;j<4;j++){let h=j===3?.14:.438,y=j===3?1.421:.244+j*.446;
   box(0,y,.101,3.93,h,.048,'#c8c5b8');for(let i=0;i<8;i++)box(-1.685+i*.481,y,.128,.410,h*.70,.017,'#d7d3c6');}
  box(0,2.018,.10,3.96,.219,.044,'#c7c6b9');for(const s of [-1,1])box(s*1.972,1.082,.103,.113,2.174,.072,white);
 });
 // Shelved worktop and a small, quiet selection of garage equipment.
 local(5.95,0,39.80,pi,()=>{
  box(0,.802,0,1.54,.079,.457,wood);for(const s of [-1,1])for(let t of [-1,1])box(s*.686,.386,t*.153,.042,.764,.042,ink);
  box(0,.255,0,1.427,.035,.355,ink);pad(-.276,.417,.014,.482,.269,.29,.021,'#82918a');box(-.276,.554,.014,.511,.031,.310,cream);
  for(const [x,h,c] of [[-.557,.14,blue],[-.383,.172,rust],[-.206,.128,ivory]]){drum(x,.844+h/2,0,.056,.054,h,c);drum(x,.846+h,0,.057,.057,.014,silver,'metal');}
  pad(.347,.954,0,.341,.218,.201,.024,'#9d4b40','metal');box(.347,.969,.105,.325,.021,.009,silver);rod([.27,1.116,0],[.427,1.116,0],.011,.011,ink);for(let x of [.27,.427])rod([x,1.051,0],[x,1.116,0],.010,.010,ink);
 });for(let x of [6.02,8.44]){box(x,2.274,37.56,.165,.036,.917,silver,'metal');box(x,2.250,37.56,.127,.012,.869,white);}
}
function softExtras(K){
 const {box,rod,ball,pad,drum,setRoom,local}=K;setRoom('Living accessories');
 // A C-side table, pink cushions and an original panoramic landscape tie
 // the two sitting areas to different reference landmarks.
 for(const [x,z,ry] of [[10.40,42.26,1.42],[13.49,45.94,.61]]){
  pad(x,.598,z,.31,.287,.125,.052,blush,'fabric',-.15,ry,-.17);
 }
 local(10.99,0,44.64,.11,()=>{box(0,.026,0,.342,.029,.302,ink);rod([-.139,.035,-.107],[-.139,.575,-.107],.013,.013,ink);rod([-.139,.035,.113],[-.139,.575,.113],.013,.013,ink);pad(0,.581,0,.361,.030,.319,.012,walnut,'solid');});
 local(7.85,0,40.225,0,()=>{box(0,1.409,0,1.47,.641,.031,walnut);box(0,1.409,.019,1.40,.579,.010,'#bac2b3');
  const layers=[[.191,'#aab8b7'],[.083,'#819b97'],[-.016,'#6f8981'],[-.108,'#7d8c73']];for(let j=0;j<layers.length;j++){const [h,c]=layers[j],v=[];for(let i=0;i<=17;i++){const x=-.677+i*.0797;v.push([x,1.409+h+.034*Math.sin(i*(.38+j*.12)+j*2),.029+j*.002],[x,1.136,.029+j*.002]);}
    const ix=[];for(let i=0;i<17;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);K.surface(v,ix,c,'solid');}
 });
 local(5.24,0,45.47,0,()=>{drum(0,.204,0,.139,.097,.281,'#ad7958','glaze');for(let i=0;i<8;i++){
  const a=TAU*i/8,r=.108+(i%3)*.021,y=.402+(i%4)*.065,px=r*Math.cos(a),pz=r*Math.sin(a);
  rod([0,.338,0],[px,y,pz],.007,.004,sage);for(let t of [-1,1])ball(px+t*.037,y,pz,.064,.015,.034,'#8c4244','fabric',.15*i,.45*i,t*.29);}
 });
}
export function installGrandmaFurnishings(group){
 const existing=group.children.find(o=>o.name==='Grandma furnishings');if(existing)return existing.userData.furnishings;
 const cut=carve(group),extras=new T.Group();extras.name='Grandma furnishings';extras.position.set(S.x,Y,S.z);
 const K=kit(extras);windowLedgers(K);toyCorner(K);seating(K);worktop(K);bedrooms(K);closetsAndBath(K);garage(K);softExtras(K);buildGrandmaCurio(K);
 const report={...K.pack(),...cut,windowCount:glazing.length,blockers:grandmaFurnishingBoxes.length};
 extras.userData.furnishings=report;group.add(extras);return report;
}
