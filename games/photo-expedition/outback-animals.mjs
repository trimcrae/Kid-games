// Australian wildlife. All profiles and attachments use millimetres, with
// +z towards the nose. Keep each moving part in its joint's local space.
import { makeLegs } from './limbs.mjs?v=wildlife-4';
import { createWalkRig } from './locomotion.mjs?v=wildlife-4';
import { coatUV } from './wildlife-surfaces.mjs?v=wildlife-4';

const {PI,sin,cos,atan2,hypot,exp,sqrt}=Math, TAU=2*PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,v)=>{ const t=clamp((v-a)/(b-a));return t*t*(3-2*t); };
const fall=(x,y=0)=>exp(-x*x-y*y);
const black=0x17141a, cream=0xf7e7cc;

function joint(T,parent,y,z,x=0){
  const g=new T.Group();
  g.position.set(x*.001,y*.001,z*.001);
  parent.add(g);
  return g;
}
function blend(T,a,b,s){return new T.Color(a).lerp(new T.Color(b),clamp(s));}

function sample(table,u){
  const s=u*(table.length-1),i=Math.min(table.length-2,Math.floor(s)),t=s-i;
  const lo=table[Math.max(0,i-1)],a=table[i],b=table[i+1],hi=table[Math.min(table.length-1,i+2)];
  return a.map((v,k)=>v+.5*t*(b[k]-lo[k]+t*(2*lo[k]-5*v+4*b[k]-hi[k]+t*(3*(v-b[k])+hi[k]-lo[k]))));
}

// Multiple indexed surfaces per draw call. Join the first and last normal
// of each closed ring, leaving the two UVs separate for the guard hairs.
function batch(T){
  const pos=[],colour=[],uv=[],idx=[],seams=[],c=new T.Color();
  function point(x,y,z,col,u,v){
    pos.push(x*.001,y*.001,z*.001);
    c.set(col).toArray(colour,colour.length);
    uv.push(u,v);
  }
  function grid(n,m,fn,closed=false){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const k=pos.length/3;
      fn(i/n,j/m,i,j);
      if(j&&i)idx.push(k-m-2,k-1,k-m-1,k-m-1,k-1,k);
      if(closed&&j===m)seams.push([k-m,k]);
    }
  }
  // Each section specifies centre z, y, half-width, dorsal and ventral
  // depths, and lateral displacement. Tilt the section with its axis.
  function loft(rows,tilt,pigment,m=20,n=(rows.length-1)*3){
    const profile=rows.map(([z,y,x,h,b=h,dx=0])=>[z,y,x,h,b,dx]);
    let section;
    grid(n,m,(u,v,i,j)=>{
      if(!j)section=sample(profile,u);
      const [z,y,w,h,b,offset]=section,s=sin(TAU*v),d=cos(TAU*v);
      const r=d*Math.max(.001,d>0?h:b),x=offset+Math.max(.001,w)*s;
      const yy=y+cos(tilt)*r, zz=z-sin(tilt)*r;
      point(x,yy,zz,typeof pigment==='function'?pigment(u,d,x,yy,zz):pigment,u,v);
    },true);
  }
  function oval(x,y,z,w,h,d,col,yaw=0,pitch=0,n=12){
    grid(n,8,(u,v)=>{
      const q=PI*(u-.5),a=w*sin(v*TAU)*cos(q),b=h*cos(v*TAU)*cos(q),f=d*sin(q);
      const dz=f*cos(pitch)+b*sin(pitch);
      point(x+a*cos(yaw)+dz*sin(yaw),y+b*cos(pitch)-f*sin(pitch),z+dz*cos(yaw)-a*sin(yaw),col,u,v);
    },true);
  }
  function build(parent,mat){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(colour,3));
    geo.setIndex(idx);geo.computeVertexNormals();
    const n=geo.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
    for(const [i,j] of seams){
      a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize();
      n.setXYZ(i,a.x,a.y,a.z); n.setXYZ(j,a.x,a.y,a.z);
    }
    const mesh=new T.Mesh(geo,mat);
    mesh.castShadow=true;parent.add(mesh);
    return mesh;
  }
  return {loft,oval,grid,point,build};
}

// Deterministic hair grain. Canid legs and torso share a chart with a
// band at its bottom for the white stockings and tawny upper legs.
function coatTexture(T,random,canid=false){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=canid?640:512;
  const g=canvas.getContext('2d');
  g.fillStyle='#f3f2ef';g.fillRect(0,0,512,512);
  if(canid){
    const f=g.createLinearGradient(0,0,0,512);
    for(const [p,c] of [[0,'#a05c30'],[.19,'#cf7a32'],[.32,'#dc9045'],[.46,'#f9eacc'],[.5,'#fff2dd'],[.54,'#f9eacc'],[.68,'#dc9045'],[.81,'#cf7a32'],[1,'#a05c30']])f.addColorStop(p,c);
    g.fillStyle=f;g.fillRect(0,0,512,512);
    const l=g.createLinearGradient(0,0,512,0);
    for(const [p,c] of [[0,'#c47736'],[.42,'#da8940'],[.68,'#dda465'],[.83,'#efdfbc'],[1,'#f2e3cc']])l.addColorStop(p,c);
    g.fillStyle=l;g.fillRect(0,512,512,128);
  }
  for(let i=0;i<48000;i++){
    const x=random()*512,y=random()*canvas.height;
    g.fillStyle=i%3?'rgba(57,33,16,.088)':'rgba(255,251,232,.18)';
    g.fillRect(x,y,1+random()*6,.35+random()*.9);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// A dark tapered eyelid and domed cornea sit on the same elliptical patch.
function eye(b,side,x,y,z,size,yaw,iris,round=false){
  const {point,grid}=b;
  function surface(u,v,depth,col){
    const a=side*u*size,w=v*size*(round?.91:.73);
    point(side*x+a*cos(yaw)+side*depth*sin(yaw),y+w,z-u*size*sin(yaw)+depth*cos(yaw),col,u,v);
  }
  const rings=[[0,.41,0x080607],[.49,.37,0x090707],[.55,.33,iris],[.78,.27,iris],[.83,.22,0x120a09],[.98,.17,0x090a0c],[1,.22,0x241815],[1.1,.13,0x2e1d17],[1.18,-.13,0x30201c]];
  grid(rings.length-1,24,(u,v,i)=>{
    const [r,h,c]=rings[i],a=cos(TAU*v),k=sin(TAU*v);
    surface(r*a,r*(k*(round?1:1-.22*a*a)+(round?0:.135*a)),size*h,c);
  },true);
  grid(1,10,(s,t)=>surface(-.255+.095*s*cos(TAU*t),.26+.14*s*sin(TAU*t),size*.429,0xfff5db));
}

// Concave pinnae, with a rolled rim, pale inner fur and dark outer tips.
function ears(T,p,mat,roo){
  p.ears=[];
  for(const side of [-1,1]){
    const ear=joint(T,p.head,roo?54:52,roo?-11:-5,side*(roo?31:37));
    const b=batch(T),h=roo?165:111;
    b.grid(22,32,(t,v)=>{
      const q=sin(TAU*v),d=cos(TAU*v),k=Math.max(.006,sin(PI*t));
      const w=roo?26*k**.64*(1.08-.24*t):43*k**.57*(1.33-1.05*t);
      const depth=d>0?13*d-19*d**5:17*d;
      const x=q*w+side*h*t*(roo?.32:.22);
      const z=depth*k**.65-t*(roo?44:12)-t*t*14;
      const inner=blend(T,0x523b35,0xb5836c,.7*t+.3*q);
      const col=blend(T,inner,0xffe9bf,smooth(.8,.31,d));
      if(d<0)col.set(roo?0xa44f2a:0xc77637);
      col.lerp(new T.Color(0x36251d),smooth(.64,1,t)*(roo?.97:.42));
      b.point(x,h*t-14,z,col,t,v);
    },true);
    b.build(ear,mat);ear.rotation.y=side*.41;p.ears.push(ear);
  }
}

function mammalHead(T,p,parent,y,z,fur,glass,roo){
  const head=p.head=joint(T,parent,y,z), face=batch(T),details=batch(T);
  const skull=roo?[
    [-75,5,0,0],[-61,5,39,42,42],[-35,10,58,59,62],[-7,13,65,64,69],
    [27,13,62,61,72],[52,10,54,54,66],[72,4,46,43,56],[92,-5,35,32,47],
    [113,-11,31,31,48],[140,-16,32,32,42],[157,-19,29,27,32],[169,-20,16,16,17],[173,-20,0,0,0]
  ]:[
    [-85,9,0,0],[-64,5,46,53,54],[-35,6,68,70,69],[-3,9,74,71,70],
    [34,9,68,63,78],[60,8,56,51,71],[77,0,47,39,62],[93,-7,42,35,53],
    [122,-14,38,36,44],[148,-16,39,37,40],[168,-14,32,30,35],[180,-9,18,17,20],[183,-9,0,0,0]
  ];
  const base=roo?0xc17343:0xd4833e, top=roo?0x935132:0xb45f2c;
  face.loft(skull,0,(u,d,x,y,z)=>{
    const c=blend(T,base,top,smooth(.44,.95,d));
    c.lerp(new T.Color(cream),smooth(-.34,-.87,d));
    const f=(z-40)/92;
    const mask=fall(f,(y+16+9*f)/16)*smooth(18,43,Math.abs(x));
    c.lerp(new T.Color(0xfff2da),mask*(roo?1.45:.96));
    const eyeShadow=fall((z-46)/27,(y-26)/18);
    c.lerp(new T.Color(0x4b2e21),eyeShadow);
    const stripe=fall((z-89)/62,(y-18+.31*(z-54))/8);
    c.lerp(new T.Color(0x32221e),stripe*(roo?.97:.71));
    c.lerp(new T.Color(0xf7d99e),fall((z-46)/18,(y-49)/9)*.63);
    c.lerp(new T.Color(0x251a18),smooth(roo?119:107,173,z)*smooth(-.7,.08,d)*.75);
    return c;
  },48,58);
  for(const side of [-1,1]){
    eye(details,side,roo?53:55,27,roo?44:45,roo?14.4:13.4,roo?1.11:.91,roo?0x4a2917:0xad6125);
    details.oval(side*15,roo?-13:0,roo?165:175,13,8,9,0x30231d,.52*side);
    details.oval(side*16,roo?-12:1,roo?169:180,10,5,7,0x0c090a,.56*side);
    // Vibrissae emerge from two rows of follicles along the muzzle.
    for(let i=0;i<7;i++){
      const [zz,yy,w,,r]=sample(skull,.624+i*.032);
      const d=i%2?-.16:-.29,x=w*sqrt(1-d*d),y=yy+d*r;
      details.oval(side*x,y,zz,1.3,1.5,1.9,0x593021);
      details.grid(4,1,(u,v)=>{
        details.point(side*(x+u*(21+2.2*i)),y-u*u*(13+3*i)+(.5-v)*.74,zz+(i-3)*5*u,0x9f7151,u,v);
      });
    }
    // Follow the lip around the lower muzzle.
    details.grid(32,4,(u,v)=>{
      const [zz,yy,w,,r]=sample(skull,(roo?.59:.54)+(roo?.39:.445)*u);
      const d=-.43+.039*(2*v-1)*sin(u*PI)**.47-.063*cos(u*TAU);
      details.point(side*(w*sqrt(1-d*d)+1.6),yy+d*r,zz,black,u,v);
    });
  }
  details.oval(0,roo?-10:1,roo?161:169,roo?28:29,roo?17:21,roo?16:19,0x241c1a,0,0,18);
  face.build(head,fur);details.build(head,glass);
  ears(T,p,fur,roo);
}

function dingo(T,group,p,S,fur,glass,random){
  const body=batch(T), b=p.body=joint(T,group,443,0);
  body.loft([[-408,12,0,0],[-390,13,58,74,85],[-328,23,98,117,123],
    [-256,19,114,125,136],[-138,15,103,124,109],[-30,9,107,125,127],
    [84,4,122,133,158],[191,8,125,145,167],[258,11,113,139,156],
    [309,14,98,130,136],[346,17,71,101,98],[367,21,47,62,70],[377,24,0,0]],0,0xffffff,24);
  const skin=new T.MeshStandardMaterial({map:coatTexture(T,random,true),roughness:.93});
  const mesh=body.build(b,skin);
  coatUV(mesh.geometry,'dingo');
  b.remove(mesh);group.add(mesh);mesh.position.copy(b.position);
  // Reuse the slender canine limb proportions and existing foot IK, with
  // a longer shoulder-to-hip distance and a custom coat atlas.
  const legs=makeLegs(T,'fennec',{...S,legs:.051},skin,mesh,.443,.124,.147,.427,false);
  for(const leg of legs)group.add(leg.upper.parent);
  p.walk=createWalkRig(T,legs);
  const neck=p.neck=joint(T,b,38,218), n=batch(T);
  n.loft([[-49,-36,0,0],[-29,-15,63,72,67],[0,8,96,98,103],[31,43,109,117,133],
    [76,87,96,97,118],[116,137,76,77,92],[157,180,68,65,73],[175,194,49,55,53],[196,208,0,0]],
    .77,(u,d)=>blend(T,0xd3843a,cream,smooth(-.23,-.81,d)));
  n.build(neck,fur);
  mammalHead(T,p,neck,186,164,fur,glass,false);
  const tail=p.tail=joint(T,b,86,-329),t=batch(T);
  t.loft([[22,5,0,0],[-34,-6,34,32],[-83,-42,43,39],[-118,-91,46,48],[-150,-161,46,50],
    [-169,-225,46,47],[-194,-285,42,46],[-229,-325,34,38],[-272,-349,23,21],[-304,-348,0,0]],
    -2.25,(u,d)=>blend(T,blend(T,0xb46935,0xffd996,smooth(.08,.95,d)),cream,smooth(.63,.84,u)));
  t.build(tail,fur);
  return {radius:.62,height:.833,eyeY:.696};
}

// Two-link sagittal legs. The long metatarsus folds forward in macropods,
// while a ratite's visible hock bends behind the centre of its foot.
function biped(T,p,fur,roo,cas){
  const upper=roo?323:cas?352:430, lower=roo?425:cas?454:533;
  const radius=roo?109:cas?57:48;
  p.upper=upper;p.lower=lower;p.thigh=[];p.shin=[];p.foot=[];
  for(const side of [-1,1]){
    const thigh=joint(T,p.body,0,0,side*(roo?134:cas?104:94));
    const shin=joint(T,thigh,-upper,0),foot=joint(T,shin,-lower,0);
    p.thigh.push(thigh);p.shin.push(shin);p.foot.push(foot);
    const a=batch(T),b=batch(T),c=batch(T);
    const hair=roo?0xb4542c:cas?0x232126:0x735843;
    const tendon=roo?0xd0926b:cas?0x54544f:0x706962;
    const leg=(q,L,rows,shade)=>{
      q.loft(rows.map(([u,w,d,offset=0])=>[offset,-L*u,w,d]),-PI/2,shade,18);
    };
    if(roo){
      leg(a,upper,[[-.51,0,0],[-.42,56,74],[-.22,95,123],[.07,radius,158,-10],[.34,106,155,-7],
        [.61,94,129],[.86,66,85],[1,46,54],[1.11,33,32],[1.16,0,0]],
        (u,d)=>blend(T,hair,0xe2a976,.14*d+.09*u));
      leg(b,lower,[[-.12,0,0],[-.05,42,46],[.055,55,65],[.21,58,79,-13],[.38,49,65,-7],
        [.58,35,43],[.76,25,30],[.91,22,27],[1,24,29],[1.06,0,0]],
        (u,d)=>blend(T,hair,0xeab487,.14+d*.13+u*.42));
    }else{
      leg(a,upper,[[-.2,0,0],[0,radius*1.3,radius*1.55],[.3,radius*1.2,radius*1.32],[.56,37,44],
        [.74,27,28],[.87,22,27],[.98,26,36,-8],[1.065,0,0]],
        u=>blend(T,hair,tendon,smooth(.22,.7,u)));
      leg(b,lower,[[-.07,0,0],[0,26,35,-4],[.068,22,29],[.19,18,23],[.44,16,18],[.77,17,18],
        [.94,20,21],[1,23,26],[1.05,0,0]],(u,d,x,y)=>{
          const c=blend(T,tendon,0xb2a48a,smooth(.42,.91,d)*.53);
          return c.multiplyScalar(.9+.1*cos(y*.47));
        });
      // Narrow raised scales at the front of the bare shins.
      for(let i=0;i<23;i++){
        const h=lower*(.19+i*.032);
        b.oval(0,-h,14+3*cos(i*.26),15,6.5,5,0x857b69,0,0,7);
      }
    }
    const count=roo?2:3;
    for(let i=0;i<count;i++){
      const h=roo?(i?188:299):(i===1?165:121);
      const off=roo?(i?36:-4):(i-1)*84;
      const w=roo?(i?14:23):(cas?16:13);
      const claw=roo?42:(cas&&i===0?74:32);
      const pad=roo?0x6f4933:0x60564b;
      c.loft([[-14,-3,0,0],[0,-7,w,21,22,0],[h*.29,-15,w,18,18,off*.38],
        [h*.67,-21,w*.91,14,14,off*.77],[h*.92,-23,w*.86,13,13,off*.94],[h,-25,0,0,0,off]]
        .map(([z,y,r,d,f=d,x=0])=>[z,y,r,d,f,side*x]),0,
        u=>blend(T,tendon,pad,smooth(.1,.91,u)),10);
      c.loft([[h*.83,-22,0,0,0,side*off*.88],[h*.96,-20,w*.69,10,10,side*off],
        [h+.39*claw,-20,w*.49,8,9,side*off*1.11],[h+claw,-31,0,0,0,side*off*1.22]],0,0x2b221e,8);
    }
    if(roo)c.loft([[-44,-14,0,0],[-31,-9,20,23],[0,-7,27,28],[68,-13,27,21],[102,-13,0,0]],0,tendon,12);
    a.build(thigh,fur);b.build(shin,fur);c.build(foot,fur);
  }
}

function kangaroo(T,group,p,fur,glass){
  const body=p.body=joint(T,group,614,0),torso=p.torso=joint(T,body,0,0);
  const b=batch(T);
  const flank=(u,d)=>blend(T,blend(T,0xc06532,0x9f4929,.54*d),cream,smooth(-.22,-.84,d));
  b.loft([[-167,-150,0,0],[-160,-109,107,75],[-124,-43,155,143,184],[-49,58,173,196,207],
    [19,147,158,183,202],[78,237,145,171,184],[120,331,144,166,171],[157,416,149,149,149],
    [184,484,133,125,134],[209,526,112,96,105],[223,572,88,87,98],[237,638,70,75,79],
    [247,693,62,63,64],[251,753,60,59,59],[256,790,38,44,41],[262,807,0,0]],
    1.17,flank,30);
  b.build(torso,fur);
  mammalHead(T,p,torso,765,268,fur,glass,true);
  p.tail=joint(T,body,-53,-79);
  const tail=batch(T);
  tail.loft([[68,53,0,0],[14,12,131,117],[-92,-58,129,119],[-191,-149,107,97],[-315,-268,79,76],
    [-417,-386,54,58],[-519,-489,46,46],[-610,-517,41,39],[-762,-522,34,31],[-914,-537,26,21],
    [-1045,-544,14,13],[-1092,-548,0,0]],-2.58,
    (u,d)=>blend(T,blend(T,0xb95a30,0xedd5ab,.65*d),0x5b392d,smooth(.7,1,u)),22);
  tail.build(p.tail,fur);
  p.arms=[];
  for(const side of [-1,1]){
    const arm=joint(T,torso,402,185,side*129),a=batch(T);
    p.arms.push(arm);
    a.loft([[-31,61,0,0],[-22,37,43,63],[-2,-9,55,72],[-2,-62,49,65],[-15,-117,37,51],
      [-19,-154,31,36],[-12,-184,24,22],[1,-197,0,0]],-PI/2,(u,d)=>blend(T,0xb86437,0xe4a678,.04+.2*d));
    a.loft([[-51,-158,0,0],[-17,-155,32,32],[25,-158,35,36],[78,-163,29,27],[126,-175,23,24],
      [174,-188,20,22],[205,-212,24,22],[211,-240,20,17],[212,-258,0,0]],-.16,
      u=>blend(T,0xd58951,0x463027,smooth(.47,.91,u)),16);
    for(let i=-2;i<=2;i++) {
      const x=i*8.5,reach=287-i*i*5;
      a.loft([[216,-220,1,1,1,x*.8],[217,-248,6,10,10,x],[212,-reach+17,5,8,8,x],
        [203,-reach+4,4,5,5,x*1.15],[195,-reach,0,0,0,x*1.2]],-PI/2,black,7);
    }
    a.build(arm,fur);
  }
  biped(T,p,fur,true,false);
  return {radius:1.05,height:1.59,eyeY:1.41};
}

function poseLeg(p,i,vertical,advance,pitch,roo) {
  const a=p.upper,b=p.lower,len=Math.min(a+b-.1,hypot(vertical,advance));
  const gamma=Math.acos(Math.max(-1,Math.min(1,(a*a+len*len-b*b)/(2*a*len))));
  const angle=atan2(-advance,vertical)+(roo?-1:1)*gamma;
  const bend=atan2(-advance-a*sin(angle),vertical-a*cos(angle));
  p.thigh[i].rotation.x=angle;
  p.shin[i].rotation.x=bend-angle;
  p.foot[i].rotation.x=pitch-bend;
}

function hop(p,t,wave,move,fast,feed){
  // The feet sweep backwards under load. An airborne recovery then
  // swings both knees forward together and raises the balancing tail.
  const air=clamp((wave-.32)/.68), lift=sin(PI*air);
  const rebound=lift*(fast?232:141)-sin(PI*clamp(wave/.32))*57;
  const dz=move*(fast?562:296)*(wave<.32?.5-wave/.32:-.5*cos(PI*air));
  const hip=614+move*rebound*(1-feed)-117*feed;
  p.body.position.y=hip*.001;
  const tilt=move*(.53-.073*lift)*(1-feed)+feed*1.62+.012*sin(t*2.1);
  p.torso.rotation.x=tilt;
  p.head.rotation.x=-tilt*(.79-.31*feed)-.055+.045*sin(1.82*t);
  p.tail.rotation.x=move*(.355+.065*lift)+.011+.16*feed;
  p.tail.rotation.y=.041*sin(t*.97);
  for(let i=0;i<2;i++){
    p.arms[i].rotation.x=-move*(.12+.15*sin(TAU*wave))-1.65*feed+.052*sin(t*1.53+.43*i);
    poseLeg(p,i,hip-37-move*lift*(fast?296:199),-115+dz+move*lift*77,.43*move*lift, true);
  }
}

// The split, wispy vanes on an emu hang over a dark undercoat. Cassowary
// feathers are narrower, longer, darker and sweep down towards the tail.
function plumage(T,parent,mat,random,profile,cas){
  const b=batch(T),base=cas?0x191a20:0x665142;
  b.loft(profile,0,(u,d)=>blend(T,base,cas?0x29272c:0x997e5d,smooth(-.51,.76,d)),32);
  for(let i=0;i<2310;i++){
    const u=.063+random()*.88, angle=random()*TAU;
    const [z,y,w,h]=sample(profile,u),d=cos(angle),s=sin(angle);
    const len=(cas?168:142)*(.51+random()*.76)*(.44+.56*sin(PI*u));
    const spread=(cas?6:10)*(.44+random()*.91);
    const c=blend(T,base,cas?0x45454a:0xc0a382,random()**2*(.4+.34*d+.2*u));
    const salt=(random()-.5)*.34;
    const accent=random()<.065;
    const sweep=.5+.37*d+.12*(1-u);
    b.grid(3,1,(q,v)=>{
      const offset=(v-.5)*spread*2*(1-q*q), bulge=len*(.02+.195*sin(PI*q));
      const dz=-len*q*sweep;
      const x=s*(w+bulge)+q*salt*len*.46+offset*d;
      const k=y+d*(h+bulge)-len*q*(.49-.29*d+.26*q)+offset*s;
      const tint=c.clone().multiplyScalar(.53+.63*q+.26*v+(accent?.48:0));
      b.point(x,k,z+dz+offset,tint,q,v);
    });
  }
  b.build(parent,mat);
}

function ratite(T,group,p,fur,glass,random,cas){
  const body=p.body=joint(T,group,cas?760:908,0);
  const torso=p.torso=joint(T,body,0,0);
  const coat=cas?[
    [-510,-123,0,0],[-451,-62,109,124],[-359,18,176,192],[-246,71,218,231],
    [-138,78,255,263],[-11,68,270,288],[105,60,255,272],[204,56,226,248],
    [279,55,186,212],[339,76,123,157],[383,111,72,100],[389,143,0,0]
  ]:[
    [-567,-125,0,0],[-490,-55,134,132],[-375,0,191,189],[-262,35,234,224],
    [-123,36,252,254],[-7,35,255,263],[109,38,241,251],[217,53,214,229],
    [306,77,154,183],[376,105,115,126],[399,142,77,96],[416,187,0,0]
  ];
  plumage(T,torso,fur,random,coat,cas);
  const neck=p.neck=joint(T,torso,132,cas?265:298);
  const n=batch(T),blue=cas?0x178dde:0x477887;
  const rows=cas?[
    [-85,-75,0,0],[-46,-35,114,125],[6,26,117,132],[53,100,99,105],
    [80,175,79,84],[91,241,70,76],[90,317,60,62],[90,383,52,53],
    [97,435,52,53],[104,487,49,51],[109,530,0,0]
  ]:[
    [-96,-64,0,0],[-54,-29,124,147],[-8,13,119,130],[40,82,96,106],
    [59,167,76,77],[61,245,58,61],[51,326,49,56],[44,397,45,49],[44,471,46,47],
    [49,535,44,44],[61,588,44,48],[74,651,41,39],[77,691,0,0]
  ];
  n.loft(rows,1.35,(u,d)=>{
    const c=blend(T,cas?0x181820:0x453933,cas?0x113fa1:0x151a1c,smooth(.14,.45,u));
    if(cas){
      c.lerp(new T.Color(blue),smooth(.52,.91,u));
      c.lerp(new T.Color(0xd62e25),smooth(.03,.78,d)*smooth(.32,.45,u)*(1-smooth(.73,.89,u)));
      c.lerp(new T.Color(0xf05927),fall((d-.62)/.22,(u-.65)/.27));
    } else c.lerp(new T.Color(blue),fall((u-.74)/.152,(d+.48)/.49));
    return c;
  },26);
  if(cas)for(const side of [-1,1]){
    const x=side*19;
    n.loft([[144,336,0,0,0,x],[145,320,13,15,15,x],[162,277,18,22,21,x],
      [168,243,19,26,25,x],[171,201,16,24,24,x],[164,161,15,20,20,x],[163,135,0,0,0,x]],
      -1.45,(u,d)=>blend(T,0x9d151c,0xe52d23,smooth(-1,.9,d)),16);
  }
  if(!cas)for(let i=0;i<560;i++){
    const q=.08+random()*.89,angle=TAU*random();
    const [z,y,w,h]=sample(rows,q), d=cos(angle),s=sin(angle);
    const c=blend(T,0x19191d,0x96826b,random()**2*(1-smooth(.28,.62,q)));
    if(d<.08&&q>.56&&q<.9)continue;
    n.grid(2,1,(u,v)=>{
      const r=17*u+1.9;
      n.point(s*(w+r)+(v-.5)*5*(1-u),y-49*u,z-d*(h+r)-u*13,c,u,v);
    });
  }
  n.build(neck,fur);
  const h=p.head=joint(T,neck,cas?472:623,cas?102:68);
  const skull=batch(T),eyeDetail=batch(T);
  const profile=[[-66,8,0,0],[-60,10,32,32,34],[-36,9,53,54,56],[1,8,59,63,63],
    [33,9,54,58,55],[62,9,48,44,51],[81,6,37,28,39],[113,2,0,0]];
  skull.loft(profile,0,(u,d,x,y,z)=>{
    const c=blend(T,cas?0x1e58b4:0x24242a,cas?0x269ecd:0x80675b,smooth(-.23,.86,d));
    c.lerp(new T.Color(0x18161a),fall((z-36)/30,(y-17)/24));
    c.lerp(new T.Color(blue),fall((z-26)/58,(y+15)/15));
    return c;
  },32,28);
  for(const side of [-1,1]){
    eye(eyeDetail,side,52,21,35,14.7,1.02,cas?0xffb044:0xd2621d,true);
    skull.oval(side*54,3,-12,5,8,9,0x191619);
  }
  const reach=cas?168:137;
  const beak=[[49,7,29,24,18],[72,9,39,28,21],[95,5,34,22,18],[reach*.83,0,25,16,13],
    [reach*.94,-5,15,11,9],[reach,-14,5,7,4],[reach+1,-20,0,0]];
  skull.loft(beak,0,(u,d)=>blend(T,0x2a2421,cas?0xa5a194:0x656464,smooth(0,.80,d)),16);
  for(const side of [-1,1]){
    eyeDetail.oval(side*29,13,93,3,4,10,0x100f10,-side*.26);
    eyeDetail.grid(20,2,(s,t)=>{
      const [z,y,x]=sample(beak,s*.81+.02);
      eyeDetail.point(side*(x+.8),y-2+t*3,z,0x0d0c10,s,t);
    });
  }
  if(cas){
    // The casque is a thin, laterally compressed keratin helmet.
    skull.loft([[-40,32,0,0],[-32,48,35,41],[-21,74,36,53],[-12,104,29,49],[-13,141,21,41],
      [-18,171,13,29],[-25,194,6,17],[-29,203,0,0]],1.57,
      (u,d)=>blend(T,0x413024,0xa28862,smooth(.05,.93,u)*(.81+.16*d)),24);
  }else for(let i=0;i<430;i++){
    const a=random()*TAU,r=sqrt(random()),len=random()*26+8;
    const x=47*r*sin(a),z=48*r*cos(a)-9,y=65-23*r*r;
    const c=blend(T,0x222026,0xa07954,random()*.8);
    skull.grid(2,1,(q,v)=>skull.point(x+(v-.5)*4*(1-q),y+q*len*.72,z-q*len,c,q,v));
  }
  skull.build(h,fur);eyeDetail.build(h,glass);
  biped(T,p,fur,false,cas);
  return {radius:.68,height:cas?1.58:1.76,eyeY:cas?1.39:1.685};
}
function stepBird(p,t,wave,move,fast,feed){
  const cas=p.species==='cassowary';
  const beat=sin(TAU*wave*2),hip=(cas?760:908)+move*beat*18-feed*(cas?2:15);
  p.body.position.y=hip*.001;
  p.torso.rotation.x=.009*sin(1.8*t)+move*(.048-.019*beat)+.84*feed;
  p.neck.rotation.x=.018*sin(t*1.07)+.063*move*beat+feed*1.97;
  p.head.rotation.x=-p.neck.rotation.x-p.torso.rotation.x+feed*1.14+.034*cos(1.62*t);
  for(let i=0;i<2;i++){
    const u=(wave+i*.5)%1, duty=fast?.44:.61, q=clamp((u-duty)/(1-duty));
    const lift=sin(PI*q)**2;
    const stride=fast?1.48:.93;
    const dz=move*stride*1000*(duty*.5-u+smooth(0,1,q));
    poseLeg(p,i,hip-36.5-move*lift*(fast?168:104),dz+55,move*lift*.35,false);
  }
}

export function outbackAnimal(T,id,S){
  const group=new T.Group();group.rotation.order='YXZ';
  const parts={species:id,phase:0,motion:0,feed:0,ears:[]};
  let seed=7982;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide,map:coatTexture(T,random)});
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.41,side:T.DoubleSide});
  const size=id==='dingo'?dingo(T,group,parts,S,fur,glass,random):
    id==='kangaroo'?kangaroo(T,group,parts,fur,glass):ratite(T,group,parts,fur,glass,random,id==='cassowary');
  const cr={group,parts,spec:S,...size};
  animateOutback(cr,0,false,0);
  return cr;
}
export function animateOutback(cr,t,moving,dt){
  const p=cr.parts,seed=cr.seed||0,fast=cr.fleeing,dtS=dt||0;
  const move=p.motion+=((moving?1:0)-p.motion)*(1-exp(-dtS*11));
  const feed=p.feed+=((cr.grazing?1:0)-p.feed)*(1-exp(-dtS*3));
  const speed=moving?(cr.speed||cr.spec.speed*(fast?2.5:1)):0;
  const stride=p.species==='kangaroo'?(fast?2.1:1.02):(fast?1.48:.93);
  p.phase=(p.phase+dtS*speed/stride/(cr.scale||1))%1;
  if(p.species==='kangaroo')hop(p,t+seed,p.phase,move,fast,feed);
  else if(p.species==='dingo'){
    const beat=sin(p.walk.phase*TAU*2);
    p.neck.rotation.x=.026*sin(t+seed)+move*.062*beat+1.72*feed;
    p.neck.position.y=.038-.08*feed;
    p.neck.position.z=.218+.027*feed;
    p.head.rotation.x=-p.neck.rotation.x*.61+.019*sin(1.4*t+seed)+.48*feed;
    p.tail.rotation.y=.26*sin(t*2.77+seed)+.14*move*sin(p.walk.phase*TAU);
    p.tail.rotation.x=-.06-move*.48+.045*cos(t*1.93+seed);
  }else stepBird(p,t+seed,p.phase,move,fast,feed);
  p.head.rotation.y=(.19-move*.14)*sin(t*.92+seed);
  for(const [i,ear] of p.ears.entries()){
    const twitch=Math.max(0,sin(t*1.35+seed+i*.89))**21;
    ear.rotation.y=(i?1:-1)*(.41+.67*twitch+.08*cos(2*t+seed));
  }
}
