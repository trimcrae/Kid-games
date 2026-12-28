// Australian green tree frog. Dimensions in mm, +Z towards its blunt snout.
// The continuous back rises into the two parotoid ridges behind the eyes.
const profile = [
  // z, half width, crown, underside, widest point
  [-65,0,25,25,25],[-63,12,31,18,24],[-57,20,37,13,23],[-45,26,43,9,25],
  [-31,30,48,7,26],[-16,32,52,7,27],[-2,31,55,9,30],[11,28,58,11,36],
  [20,28,60,13,39],[27,30,61,16,42],[35,32,61,20,44],[43,31,60,24,44],
  [49,28,59,27,43],[54,24,57,30,43],[59,20,54,32,42],[63,13,51,35,42],
  [65,6,47,39,42],[65.7,0,42,42,42]
];
const {sin,cos,PI,exp,abs}=Math;
const round=(x,r)=>exp(-((x/r)**2));
const mix=(a,b,t)=>a+(b-a)*t;
const sat=t=>Math.min(1,Math.max(t,0));

function point(rows,t) {
  const i=Math.floor(t), f=t-i;
  const row=j=>rows[Math.max(0,Math.min(rows.length-1,j))];
  return row(i).map((b,j)=>{
    const a=row(i-1)[j],c=row(i+1)[j],d=row(i+2)[j];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  });
}
function skin(t,a) {
  const [z,w,top,bottom,mid]=point(profile,t),h=cos(a);
  const brow=round(z-42,14)*round(abs(a)-.85,.4);
  const gland=round(z-23,20)*round(abs(a)-1.01,.38);
  const throat=round(z-30,24)*round(abs(a)-2.85,.45);
  const fold=round(abs(a)-1.36,.11)*(round(z-24,13)+round(z+6,24));
  return [(w+1.6*gland-1.1*fold)*sin(a),mid+h*(h>0?top-mid:mid-bottom)
    +brow*11+5*gland-throat*(2.3+.7*sin(z*1.05)),z];
}

// Batch the small features by finish. Each leg stores its extension in a
// morph target so the toes can unfold independently of the breathing body.
function patches(T,material) {
  const pos=[],index=[],colors=[],extended=[],splayed=[],temp=new T.Color();
  function grid(cols,rows,reverse,fn) {
    for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++) {
      const [p,col,to,mid]=fn(x/cols,y/rows,x,y),n=pos.length/3;
      pos.push(...p);
      if(to)extended.push(...to);
      if(mid)splayed.push(...mid);
      temp.set(col);colors.push(temp.r,temp.g,temp.b);
      if(x&&y){
        const a=n-cols-2,b=a+1,c=n-1;
        if(reverse)index.push(a,c,b,b,c,n);else index.push(a,b,c,b,n,c);
      }
    }
  }
  function oval(p,w,h,d,c,end=null,cols=10,mid=null) {
    grid(cols,cols<10?4:6,false,(s,t)=>{
      const u=2*PI*s,v=PI*(t-.5);
      const offset=[sin(u)*w*cos(v),sin(v)*h,cos(u)*d*cos(v)];
      const add=base=>base.map((x,i)=>x+offset[i]);
      return [add(p),c,end&&add(end),mid&&add(mid)];
    });
  }
  function mesh() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(index);g.computeVertexNormals();
    for(const pose of [extended,splayed]){
      if(!pose.length)continue;
      const target=new T.BufferGeometry();
      target.setAttribute('position',new T.Float32BufferAttribute(pose,3));
      target.setIndex(index);target.computeVertexNormals();
      (g.morphAttributes.position??=[]).push(target.attributes.position);
      (g.morphAttributes.normal??=[]).push(target.attributes.normal);
    }
    const m=new T.Mesh(g,material);m.castShadow=true;
    return m;
  }
  return {grid,oval,mesh};
}
function body(T,mat,glass) {
  const flesh=patches(T,mat),eyes=patches(T,glass);
  const green=new T.Color('#378852'),leaf=new T.Color('#7bb845'),cream=new T.Color('#f2e2bc');
  const chin=new T.Color('#fff3d8'),olive=new T.Color('#365f32');
  const colour=new T.Color();
  for(const side of [-1,1]){
    flesh.grid(40,51,side>0,(s,t)=>{
      const angle=PI*s,[x,y,z]=skin(t*(profile.length-1),side*angle);
      const wave=.5+.23*sin(z*.24+x*.11)+.17*sin(x*.37-z*.12)+.11*cos(y*.75+z*.54);
      const jaw=43-.8*round(z-50,11)+2.4*round(z-29,7);
      const band=sat((z-17)/12);
      const edge=mix(21+4*cos(z*.05),jaw,band);
      const vein=round(angle-1.23,.14)*round(z-22,22);
      colour.copy(green).lerp(leaf,wave*.69).lerp(olive,vein*.8)
        .lerp(cream,sat(.54+(edge-y)/(band>.85?3:12)))
        .lerp(chin,sat((edge-y-3)/9)*band)
        .multiplyScalar(.94+.07*sin(z*13+x*8)*cos(y*5+x*6));
      return [[x,y,z],colour];
    });
    // Fine white flecks and darker borders along the flanks.
    for(let i=0;i<18;i++){
      const t=2.8+(i*.737%1)*5.3,a=1.04+(.41*i%1)*.62;
      const p=skin(t,side*a),r=.34+.79*(.735*i%1);
      flesh.oval(p,r*.57,r*.8,r*1.15,i%6===0?'#598244':'#f7f0d3',null,6);
    }
    // A thin lip, turning upward at the corner of the mouth.
    flesh.grid(46,3,side<0,(s,t)=>{
      const k=9.57+7.43*s;
      const a=1.515+.141*sin(PI*s)-.066*round(s,.11);
      const p=skin(k,a*side);
      p[0]+=.31*side*sat((1-s)*7);p[2]+=.22*s*s;
      p[1]+=(t-.5)*(.54+.51*(1-s));
      return [p,t===1?'#b89666':'#67442d'];
    });
    // Tympanic membrane and raised edge below the fold.
    flesh.grid(26,6,side>0,(s,t)=>{
      const a=s*2*PI;
      const p=skin(9.72+cos(a)*.52*t,(1.28+sin(a)*.217*t)*side);
      p[0]+=side*(.34+.52*round(t-.8,.16));
      return [p,t>.87?'#83924c':t>.7?'#496531':'#7d7f45'];
    });
    const nose=skin(14.14,side*.47);
    flesh.oval(nose,1.63,.92,2.18,'#6b9a41');
    flesh.oval([nose[0]+side*.4,nose[1]+.68,nose[2]+.54],.91,.39,1.13,'#28341d');
    // Oblique bulging corneas, with a folded hood over the upper rim.
    const spot=(x,y,z)=>[side*(22.6+x*.768+z*.64),56+y,45+z*.768-x*.64];
    flesh.grid(36,9,side>0,(s,t)=>{
      const a=s*2*PI,r=8.6+t*6.8-6.5*t*t*t,h=sin(a);
      const z=2.3+1.24*h-8.3*t*t+1.21*round(t-.15,.27);
      return [spot(r*cos(a),r*h*(.925-.54*t**3),z),t<.13?'#43592a':h<-.58?'#95bf60':'#589342'];
    });
    const iris=new T.Color(),gold=new T.Color('#f5d489');
    eyes.grid(60,16,side>0,(s,t,i,j)=>{
      const a=2*PI*s,dx=cos(a),dy=sin(a);
      const r=.8/Math.hypot(dx/8.5,dy/2.29);
      const w=j<4?j/4*r:mix(r,9.1,(j-4)/12);
      const detail=.5+.25*sin(59*a+.21*j)+.25*sin(24*a+sin(3*j));
      iris.set('#b8781d').lerp(gold,detail)
        .multiplyScalar(.88+.14*dy+.09*cos(j*PI*.7));
      if(j<=4||t>.91)iris.set('#18160f');
      return [spot(w*dx,w*dy*.94,7.34-4.9*(w/9.1)**2),iris];
    });
    eyes.oval(spot(-2.6,2.65,6.59),.87,.63,.72,'#faf6d9');
    eyes.oval(spot(-1.23,3.51,6.44),.43,.39,.5,'#fef1d2');
  }
  return [flesh.mesh(),eyes.mesh()];
}

// A leg follows its centreline through both folded and outstretched poses.
// The front limbs have four fingers and the hind limbs have five longer toes.
function limbPair(T,mat,hind) {
  const part=patches(T,mat);
  const high=new T.Color('#6baa52'),low=new T.Color('#e3bb92'),tone=new T.Color();
  const v=p=>new T.Vector3(p[0],p[1],p[2]);
  // Keep the dorsal skin on top as the hind leg unfolds through a lateral kick.
  function sweep(rows,t,cols) {
    const [x,y,z,w,h]=point(rows,t);
    const dir=v(point(rows,t+.02)).sub(v(point(rows,t-.02))).normalize();
    const across=new T.Vector3(dir.z,0,-dir.x).normalize();
    const up=dir.clone().cross(across).normalize();
    return Array.from({length:cols+1},(_,i)=>{
      const a=2*PI*i/cols;
      const p=new T.Vector3(x,y,z).addScaledVector(across,w*cos(a)).addScaledVector(up,h*sin(a));
      return [p.x,p.y,p.z];
    });
  }
  for(const side of [-1,1]) {
    function limb(rest,jump,cols,segments,toe=false,mid=null){
      const flip=([x,y,z])=>[x*side,y,z];
      let folded,extended,splayed,centre;
      part.grid(cols,segments,side<0,(s,t,i)=>{
        if(i===0){
          folded=sweep(rest,t*(rest.length-1),cols);
          centre=point(rest,t*(rest.length-1))[1];
          if(mid)splayed=sweep(mid,t*(mid.length-1),cols);
          extended=sweep(jump,t*(jump.length-1),cols);
        }
        const p=folded[i],dy=p[1]-centre;
        const warm=sat(.27-dy/(toe?3.6:14)+(toe?.52:.0)+.22*t);
        tone.copy(high).lerp(low,warm).multiplyScalar(.91+.086*sin(s*11+15*t));
        return [flip(p),tone,flip(extended[i]),mid&&flip(splayed[i])];
      });
    }
    if(hind){
      // Hip, knee, ankle and tarsus.
      limb([[14,21,-49,7,7],[28,21,-39,13,15],[35,22,-26,15,17],[38,20,-14,12,13],
        [40,17,-8,8,9],[43,13,-10,8,9],[45,10,-20,9,9],[47,10,-33,8,8],
        [47,8,-48,6,6],[46,7,-55,4,5],[44,6,-55,4,5],[38,5,-44,4,4],[33,4,-33,5,3],[33,4,-27,2,2]],
      [[14,21,-49,7,7],[22,20,-56,13,15],[25,19,-68,11,13],[27,18,-76,10,10],
        [28,15,-84,9,8],[29,14,-89,8,7],[30,15,-99,9,8],[30,18,-113,7,7],
        [30,19,-123,6,6],[31,19,-129,4,5],[32,19,-135,4,5],[34,17,-143,4,4],[36,15,-150,5,3],[38,13,-153,2,2]],14,40,false,
      [[14,21,-49,7,7],[27,20,-48,13,15],[39,19,-45,13,14],[48,17,-42,11,11],
        [54,14,-43,9,9],[56,11,-50,8,8],[54,10,-58,9,8],[47,11,-70,8,7],
        [41,12,-80,6,6],[39,11,-85,4,5],[39,10,-90,4,5],[42,8,-95,4,4],[49,6,-98,5,3],[54,6,-99,2,2]]);
    }else{
      limb([[19,33,18,8,10],[28,29,16,10,10],[34,23,10,8,8],[37,18,7,6,7],
        [40,14,10,6,7],[42,11,17,7,8],[43,8,26,5,6],[43,5,33,5,4],[43,4,37,6,3],[43,4,40,3,2]],
      [[19,33,18,8,10],[27,32,23,10,10],[32,30,29,8,8],[36,26,35,6,7],
        [38,22,42,6,7],[40,20,47,7,7],[41,17,54,5,5],[41,15,60,5,4],[41,14,63,6,3],[41,14,66,3,2]],14,30);
    }
    const toes=hind?5:4;
    for(let k=0;k<toes;k++) {
      const f=k/(toes-1)*2-1;
      const start=hind?[33+4*f,4,-32]:[43+4*f,4,37];
      const end=hind?[37+4*f,14,-151]:[41+4*f,14,63];
      const mid=hind?[50-f,6,-98+4*f]:null;
      const curl=sin(k*3.6+side)*1.5;
      const dx=hind?6+11*f:3+11*f,dz=hind?24-6*f*f:19-6*f*f;
      const draw=(p,u,moving)=>{
        const dir=hind&&moving?-1:1;
        if(p===mid)return [p[0]+u*dz*.85,6-u*4,p[2]+(dx-10)*u,2.15-1.09*u,1.62-.58*u];
        const x=p[0]+dx*u+curl*sin(PI*u);
        const h=moving?mix(p[1],hind?10:3,u):mix(p[1],1.6,u);
        return [x,h+sin(PI*u)*.85,p[2]+dir*u*dz,2.15-1.09*u,1.62-.58*u];
      };
      const fingers=[0,.43,.77,1];
      limb(fingers.map(u=>draw(start,u,false)),fingers.map(u=>draw(end,u,true)),7,7,true,
        mid&&fingers.map(u=>draw(mid,u,true)));
      const tip=(p,jump,h)=>{const [x,y,z]=draw(p,1,jump);return [x*side,y+h,z]};
      // Adhesive disks with a pale crescent beneath each terminal pad.
      part.oval(tip(start,false,-.75),2.58,.82,2.94,'#edd5b6',tip(end,true,-.75),8,mid&&tip(mid,true,-.75));
      part.oval(tip(start,false,.07),2.54,1.24,2.86,'#cf9871',tip(end,true,.07),8,mid&&tip(mid,true,.07));
    }
  }
  return part.mesh();
}

export function treefrog(T,S) {
  const group=new T.Group(),root=new T.Group(),chest=new T.Group();
  group.rotation.order='YXZ';
  root.scale.setScalar(S.len/130);
  group.add(root);root.add(chest);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,side:T.DoubleSide});
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.21,side:T.DoubleSide});
  chest.add(...body(T,mat,glass));
  const fore=limbPair(T,mat,false),rear=limbPair(T,mat,true);
  root.add(fore,rear);
  return {group,parts:{root,chest,fore,rear,phase:0},spec:S,
    radius:.103,height:.073,eyeY:.057};
}

export function animateFrog(cr,t,moving,dt) {
  const p=cr.parts,fast=cr.fleeing;
  const rate=fast?3.05:2.13;
  if(moving||p.phase>0){
    p.phase+=dt*rate;
    if(p.phase>=1)p.phase=moving?p.phase%1:0;
  }
  const u=sat((p.phase-.103)/.794);
  // Offset the manager's linear travel so feet stay planted on landing.
  p.root.position.z=(u-p.phase)*(cr.speed||0)/rate/(cr.scale||1);
  const flight=4*u*(1-u);
  const thrust=Math.sin(PI*u);
  const reach=thrust*(.6+.4*u);
  const mm=cr.spec.len/130;
  p.root.position.y=mm*(fast?65:43)*flight;
  p.root.rotation.x=-.217*sin(2*PI*u)*thrust;
  const kick=sat(thrust*(1.57-1.2*u));
  p.rear.morphTargetInfluences[0]=sat(2*kick-1);
  p.rear.morphTargetInfluences[1]=1-abs(2*kick-1);
  p.fore.morphTargetInfluences[0]=reach;
  const cycle=3.32*t+(cr.seed||0),breath=sin(cycle)+.37*sin(2*cycle);
  const crouch=moving?sat((abs(p.phase-.5)-.397)/.103):0;
  p.chest.scale.y=1+.018*breath+.05*thrust-.046*crouch;
  p.chest.scale.x=1+.012*breath;
}
