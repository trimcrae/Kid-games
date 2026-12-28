// Quadruped portraits. Sculpt in local head units, with the bridge of the
// nose along +Z. The skull, eyes, pinnae and jaw share a single head pivot.
import { contour, coatUV, pelts } from './wildlife-surfaces.mjs?v=wildlife-3';
import { colouredForms, paint } from './anatomy.mjs?v=wildlife-3';
import { taperedCurve } from './forms.mjs';

// Poll, cheeks, orbital arch, bridge, nostrils and chin. The top and
// underside of each section are independent to keep the jawline distinct.
const heads = {
  cat: [[-1,0,0,0,0],[-.72,.72,.65,.6,0],[-.29,.99,.92,.76,0],[.12,1.01,.91,.85,0],
    [.51,.89,.76,.78,0],[.77,.68,.43,.7,-.06],[.97,.54,.28,.55,-.19],
    [1.25,.47,.26,.4,-.26],[1.41,.31,.16,.26,-.22],[1.48,0,0,0,-.22]],
  fox: [[-.94,0,0,0,0],[-.59,.73,.62,.63,0],[-.14,.97,.81,.82,0],[.19,.91,.77,.77,0],
    [.5,.69,.6,.6,0],[.82,.45,.31,.37,-.09],[1.28,.29,.19,.22,-.16],[1.53,.21,.13,.13,-.14],[1.59,0,0,0,-.14]],
  panda: [[-.94,0,0,0,0],[-.62,.78,.71,.63,0],[-.21,1.1,.94,.83,0],[.27,1.06,.91,.84,0],
    [.58,.86,.7,.71,-.05],[.83,.57,.44,.48,-.16],[1.08,.33,.21,.28,-.21],[1.18,0,0,0,-.21]],
  bear: [[-1,0,0,0,0],[-.63,.74,.77,.6,0],[0,.89,.89,.77,0],[.53,.74,.64,.64,0],
    [.85,.57,.37,.49,-.07],[1.2,.44,.32,.38,-.14],[1.53,.39,.29,.35,-.15],[1.71,.26,.2,.22,-.13],[1.77,0,0,0,-.13]],
  horse: [[-1,0,0,0,0],[-.7,.54,.9,.72,0],[-.33,.69,1,.93,0],[.19,.68,.91,.94,.03],
    [.63,.55,.69,.59,.06],[1.04,.47,.56,.39,.04],[1.52,.41,.45,.37,0],
    [1.83,.48,.47,.47,-.01],[2.03,.39,.33,.4,-.06],[2.18,0,0,0,-.08]],
  deer: [[-.93,0,0,0,0],[-.59,.64,.86,.7,0],[-.2,.75,.96,.87,0],[.33,.7,.83,.78,0],
    [.72,.58,.58,.55,0],[1.23,.4,.38,.34,-.08],[1.7,.4,.33,.35,-.13],[1.9,.28,.22,.24,-.12],[1.98,0,0,0,-.11]],
  camel: [[-1,0,0,0,0],[-.6,.66,.8,.69,0],[0,.76,.91,.78,0],[.55,.64,.7,.68,.01],
    [1,.48,.56,.39,.03],[1.56,.5,.57,.34,.01],[1.94,.43,.42,.36,-.04],[2.16,.31,.29,.22,-.08],[2.24,0,0,0,-.08]],
  ox: [[-1,0,0,0,0],[-.63,.89,1.15,.88,0],[-.17,1.02,1.26,.99,0],[.31,.89,1.07,.91,0],
    [.73,.73,.67,.74,0],[1.22,.56,.5,.52,-.1],[1.59,.55,.41,.45,-.15],[1.78,.4,.31,.32,-.18],[1.86,0,0,0,-.17]],
  rodent: [[-1,0,0,0,0],[-.53,.76,.74,.74,0],[-.19,.89,.85,.8,0],[.23,.88,.91,.81,0],
    [.65,.79,.75,.73,0],[1.24,.73,.64,.67,0],[1.53,.66,.6,.61,0],[1.7,.48,.49,.49,0],[1.77,0,0,0,0]],
  elephant: [[-1,0,0,0,0],[-.7,.81,.93,.69,.11],[-.17,1.02,1.17,.96,.12],
    [.39,.93,1.12,.94,.06],[.73,.65,.79,.73,0],[.92,.38,.55,.58,-.15],[1.04,0,0,0,-.24]]
};

// Skull, half-width in metres, resting pitch, eye centre Y/Z and radius.
const portraits = {
  lion:        ['cat',.253,.14,.235,.77,.135],
  jaguar:      ['cat',.192,.095,.24,.795,.133],
  snowleopard: ['cat',.174,.095,.24,.795,.14],
  grizzly:     ['bear',.295,.23,.24,.69,.094],
  polarbear:   ['bear',.273,.16,.2,.67,.087],
  redpanda:    ['panda',.091,.13,.16,.805,.148],
  arcticfox:   ['fox',.086,.1,.19,.693,.133],
  fennec:      ['fox',.06,.13,.19,.69,.155],
  elephant:    ['elephant',.83,.012,-.015,.711,.084],
  capybara:    ['rodent',.164,.045,.41,.35,.122],
  giraffe:     ['deer',.275,.31,.19,.38,.153],
  reindeer:    ['deer',.164,.34,.21,.45,.14],
  elk:         ['deer',.19,.37,.21,.45,.138],
  zebra:       ['horse',.219,.68,.26,.42,.137],
  camel:       ['camel',.224,.16,.25,.31,.129],
  bison:       ['ox',.381,.68,.13,.65,.10],
  yak:         ['ox',.286,.47,.13,.65,.108]
};

const sq = x=>x*x;
const clamp = x=>Math.max(0,Math.min(1,x));
const falloff = (x,y,z)=>Math.exp(-sq(x)-sq(y)-sq(z));

const SPECKLED=new Set(['jaguar','snowleopard']);
// Fine guard hairs continue over the skull. A neutral grain modulates the
// painted face without projecting large flank markings across the eyes.
function guardHairs(T){
  const n=128, image=new Uint8Array(n*n*4);
  let seed=17;
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const level=196+(seed>>>26)*.93;
    image[i*4]=image[i*4+1]=image[i*4+2]=level;
    image[i*4+3]=255;
  }
  const map=new T.DataTexture(image,n,n);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(1.4,3.8);map.needsUpdate=true;
  return map;
}

function skullMesh(T, id, skin, kind, ey, ez, M, std) {
  const skull = contour(T,heads[kind],SPECKLED.has(id)?56:40,SPECKLED.has(id)?56:36);
  if(kind==='elephant'||id==='zebra')coatUV(skull,id,'face');
  if(kind==='elephant')return M(skull,skin);
  const [back,flank] = pelts[id], cat = kind==='cat', patterned=id==='jaguar'||id==='snowleopard';
  const cream = new T.Color(id==='lion'||id==='jaguar'?'#ffe6bf':'#f8f3e5');
  const dark = new T.Color(id==='redpanda'?'#42241c':'#2c211e');
  const base = new T.Color(id==='zebra'?'white':id==='bison'?'#4c3426':flank);
  const shade = new T.Color(id==='zebra'?'white':back);
  const p=skull.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    // Indent the temples, raise a medial bridge and flare the cheek bones.
    const orbit=falloff((Math.abs(x)-.68)/.33,(y-ey)/.21,(z-ez)/.34);
    const bridge=falloff(x/.235,(y-.24)/.55,(z-.89)/.4);
    const cheek=falloff((Math.abs(x)-.7)/.38,(y+.23)/.27,(z-.5)/.5);
    p.setXYZ(i,x*(1-.11*orbit+.055*cheek),y+bridge*(cat?.13:.057),z);
  }
  skull.computeVertexNormals();
  paint(T,skull,(x,y,z)=>{
    const c=base.clone().lerp(shade,clamp(y*.84+.11));
    const eye=falloff((x-.62)/.36,(y-ey)/.21,(z-ez)/.26);
    const brow=falloff((x-.57)/.35,(y-ey-.21)/.12,(z-ez+.03)/.27);
    const chin=clamp((-y-.25)*2.3)*clamp((z-.4)*2.3);
    if(cat || kind==='fox' || kind==='panda'){
      const cheek=falloff((x-.73)/.56,(y+.36)/.28,(z-.6)/.58);
      const pad=falloff((x-.254)/.5,(y+.36)/.32,(z-1.19)/.43);
      c.lerp(cream,clamp(.96*chin+.76*cheek+1.46*pad+.61*brow));
      if(patterned && z<.97) {
        // Small broken facial spots narrow toward the nasal bridge.
        const k=Math.cos(21*x+5*y)*Math.sin(19*y+2*Math.sin(8*z));
        c.lerp(dark,clamp((k-.22)*5)*clamp((1-z)*2.8));
      }
      if(kind==='panda'){
        const ruff=falloff((x-.95)/.44,(y+.18)/.62,(z-.22)/.91);
        const streak=falloff((x-.68+y*.52)/.14,(y+.12)/.52,(z-.64)/.5);
        c.lerp(cream,clamp(2*ruff+1.4*brow+3*pad)).lerp(dark,clamp(1.95*streak));
      }
    }else if(kind==='bear'){
      if(id==='grizzly')c.lerp(new T.Color('#b08e65'),clamp((z-.66)*1.48));
    }else if(kind==='rodent'){
      c.lerp(dark,clamp((z-1.05)*.99)).lerp(cream,chin*.24);
    }else{
      if(id!=='zebra')c.lerp(cream,.43*clamp((-y-.13)*1.74)+.34*brow);
      if(kind==='ox')c.lerp(dark,clamp(z-.56));
      if(id==='giraffe')c.lerp(new T.Color('#ac7348'),clamp((.82-z)*1.42)*clamp(.4+y));
    }
    return c.multiplyScalar(1-.74*eye);
  });
  return M(skull,std({vertexColors:true,map:id==='zebra'?skin.map:guardHairs(T),bumpMap:skin.bumpMap,bumpScale:.012,roughness:.91}));
}

// Cupped pinnae. A raised rim wraps around the dark, concave inner surface.
// Elephant ears use a broad folded fan with an asymmetric lower lobe.
function ear(T,id,kind,side,skin,M,std){
  const long=['deer','horse','camel','ox'].includes(kind);
  const fennec=id==='fennec', fan=kind==='elephant', panda=kind==='panda';
  const pointed=fennec||long||panda;
  const w=fan?.98:fennec?.49:panda?.41:long?.33:kind==='rodent'?.199:.29;
  const h=fan?1.16:fennec?.94:panda?.45:id==='arcticfox'?.407:long?.55:kind==='rodent'?.236:.297;
  const geo=new T.SphereGeometry(1,24,14);
  const p=geo.attributes.position, colours=[];
  const outer=new T.Color(panda?'#f8e9d7':fan?'white':pelts[id][1]);
  const inner=new T.Color(fennec?'#ca967d':id==='arcticfox'?'#836c63':'#513830');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(fan) {
      const fold=.092*Math.sin(5*y-1.1*x)*x+.075*Math.sin(9*y+3*x);
      p.setXYZ(i,w*x*(.92+y*.31),h*y-.2*x*x,.082*z+.18*x*x+fold);
    }else{
      const width=pointed?1-.62*Math.max(0,y):1;
      p.setXYZ(i,w*x*width,h*y,w*(.42*z-.6*Math.max(0,z)**3+.24*x*x));
    }
    const c=outer.clone().lerp(inner,fan?0:clamp((z-.56)*3.4));
    colours.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geo.computeVertexNormals();
  const e=M(geo,fan?skin:std({vertexColors:true,roughness:.92}));
  const lateral=kind==='deer'||kind==='ox';
  const lean=fan?.24:lateral?1.08:fennec?.32:kind==='horse'?.22:.46;
  const y=fan?.07:lateral?.49:id==='lion'?.778:kind==='cat'?.71:.65;
  e.position.set(side*(fan?1.21:(lateral?.55:.52)+h*.66*Math.sin(lean)),y+(fan?0:h*.62*Math.cos(lean)),fan?-.16:id==='lion'?.17:kind==='rodent'?.01:-.21);
  e.rotation.order='YXZ';e.rotation.z=-side*lean;e.rotation.y=side*(fan?.98:.54);
  e.userData.rest=e.rotation.y;
  return e;
}

// Bury the lens in the orbital arch. Position the inner and outer canthi
// in an eye-local coordinate frame, angled outwards along the actual skull.
function facialFeatures(T,id,kind,skull,ey,ez,r){
  const forms=[], black='#211a18', pale=id==='jaguar'||id==='lion'?'#f6dfb5':'#f1ede4';
  const cat=kind==='cat', panda=kind==='panda', predator=cat||panda||kind==='fox';
  const ray=new T.Raycaster(new T.Vector3(3,ey,ez),new T.Vector3(-1,0,0));
  const hit=ray.intersectObject(skull,false)[0];
  const yaw=T.MathUtils.clamp(Math.atan2(hit.face.normal.x,hit.face.normal.z),.38,predator?.88:1.4);
  const oval=(x,y,z,w,h,d,c,angle=0)=>{
    const geo=new T.SphereGeometry(1,14,10).scale(w,h,d).rotateZ(angle).translate(x,y,z);
    forms.push([geo,c]);
  };
  const line=(pts,from,to,c)=>forms.push([taperedCurve(T,pts,from,to,8,6),c]);
  for(const s of [-1,1]){
    const start=forms.length;
    const iris=({snowleopard:'#749d90',lion:'#c38d3d',jaguar:'#a89442',fennec:'#90602e'})[id]||'#613f28';
    oval(0,0,-.13,1.38,.84,.55,black,s*.13);
    oval(0,0,.16,.78,.75,.39,iris);
    oval(0,.05,.36,.46,.6,.27,'#0f0d0d');
    oval(-.19,.28,.616,.13,.125,.053,'#f4f8ff');
    line([[-s*1.48,-.4,-.01],[-s*.72,.49,.24],[0,.76,.39],[s*.98,.62,.19],[s*1.59,.54,-.11]],.147,.058,black);
    if(predator){
      line([[-s*1.27,-.52,0],[0,-.85,.14],[s*1.18,-.31,.05]],.11,.03,pale);
      line([[-s*1.52,-.31,-.08],[-s*1.81,-.82,-.14],[-s*1.86,-1.64,-.3]],.102,.014,'#573523');
    }
    for(const [g] of forms.slice(start))g.scale(r,r,r).rotateY(s*yaw).translate(s*hit.point.x,ey,ez);
  }
  if(kind==='elephant')return colouredForms(T,forms);
  if(predator||kind==='bear') {
    const z=cat?1.428:panda?1.154:kind==='bear'?1.717:1.552;
    const y=cat?-.122:panda?-.155:-.107;
    const w=cat?.27:panda?.186:kind==='bear'?.308:.168;
    if(cat){
      for(const s of [-1,1]){
        oval(s*.242,-.348,1.25,.316,.241,.247,pale);
        for(let i=0;i<6;i++)oval(s*(.22+(i%3)*.086),-.32-.066*Math.floor(i/3),1.494-(i%3)*.024,.014,.013,.015,'#614437');
        for(let i=0;i<4;i++){
          const v=i/3;
          line([[s*.375,-.28-v*.121,1.428],[s*.748,-.31-v*.19,1.512],[s*1.14,-.31-v*.36,1.282]],.007,.001,'#f5e9ca');
        }
      }
      oval(0,-.555,1.15,.388,.178,.28,pale);
    }
    const nose=new T.SphereGeometry(1,18,12),p=nose.attributes.position;
    for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1+p.getY(i)*.47));
    nose.computeVertexNormals();
    forms.push([nose.scale(w,w*.623,w*.568).translate(0,y,z),cat?'#553534':'#271e1b']);
    for(const s of [-1,1]){
      oval(s*w*.64,y+.011,z+w*.414,w*.238,w*.124,w*.11,'#120f0d',.34*s);
      if(cat)line([[0,y-.08,z+.06],[0,-.38,z+.055],[s*.23,-.53,z+.01],[s*.51,-.468,z-.166]],.022,.008,black);
      else line([[0,y-.162,z+.007],[s*w*.97,y-.177,z-.117],[s*w*1.27,y-.172,z-.28]],.014,.007,black);
    }
  }else if(kind==='rodent'){
    for(const s of [-1,1]){
      oval(s*.28,.267,1.706,.098,.069,.07,'#251d17',s*.55);
      line([[0,-.23,1.767],[s*.29,-.26,1.726],[s*.526,-.22,1.624]],.021,.007,black);
    }
  }else{
    const horse=kind==='horse', camel=kind==='camel', ox=kind==='ox';
    const z=horse?1.957:camel?2.023:ox?1.645:1.775;
    const w=horse?.48:camel?.463:ox?.576:.396;
    const c=({giraffe:'#ab7548',camel:'#ac794f',zebra:'#383332'})[id]||'#39302b';
    const y=horse||camel?-.023:-.109;
    oval(0,y,z,w,w*.792,w*.655,c);
    for(const s of [-1,1]){
      oval(s*w*.661,y+w*.252,z+w*.449,w*.159,w*(camel?.069:.213),w*.096,black,-s*.59);
      line([[0,y-w*.334,z+w*.61],[s*w*.6,y-w*.368,z+w*.461],[s*w*.98,y-w*.31,z-w*.17]],.022,.006,black);
    }
  }
  return colouredForms(T,forms);
}

// A deep ruff draped from the crown down over the chest, with combed
// ridges in the mesh and a darker undercoat toward the roots and bib.
function lionRuff(T,skin,M,std){
  const geo=contour(T,[[-3,0,0,0,-.45],[-2.22,1.06,1.14,1.43,-.37],
    [-1.48,1.45,1.46,1.94,-.18],[-.83,1.48,1.37,1.89,-.11],[-.37,1.27,1.13,1.57,-.04],
    [.02,1.15,1.01,1.23,-.01],[.35,.95,.79,.96,-.02],[.48,.5,.46,.5,-.01],[.52,0,0,0,0]],50,104);
  const p=geo.attributes.position, cols=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const a=Math.atan2(x,y), q=a+.21*Math.sin(1.7*z+1.4*Math.cos(a))+.026*z;
    const ridges=Math.sin(q*26)+.49*Math.sin(44*q+z*3.8)+.51*Math.sin(11*a-z*2.6);
    const drape=clamp(1-z)*clamp(1.1-y);
    p.setXYZ(i,x*(1+.022*ridges),y*(1+.018*ridges)-.115*drape*(1+Math.cos(a*19)),z+.033*ridges);
    const c=new T.Color('#39201a').lerp(new T.Color('#aa6932'),clamp(.41+.29*y+.16*z+.092*ridges));
    cols.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  const map=guardHairs(T);map.repeat.set(3,9);
  return M(geo,std({vertexColors:true,map,bumpMap:skin.bumpMap,bumpScale:.048,roughness:.91}));
}

export function portrait(T, id, S, skin, parts, M, std){
  const [kind,h,pitch,ey,ez,r]=portraits[id];
  const group=new T.Group(),head=new T.Group();
  group.add(head);head.scale.setScalar(h);
  const skull=skullMesh(T,id,skin,kind,ey,ez,M,std);
  head.add(skull,M(facialFeatures(T,id,kind,skull,ey,ez,r),std({vertexColors:true,roughness:.6})));
  if(id==='lion')head.add(lionRuff(T,skin,M,std));
  parts.ears=[-1,1].map(s=>ear(T,id,kind,s,skin,M,std));
  head.add(...parts.ears);
  if(S.ossicones) {
    const knobs=[];
    for(const s of [-1,1]){
      knobs.push([taperedCurve(T,[[s*.32,.7,-.24],[s*.39,1.15,-.32],[s*.395,1.49,-.34]],.18,.107),'#81532d']);
      knobs.push([new T.SphereGeometry(.15,10,8).translate(s*.395,1.49,-.34),'#442e22']);
    }
    head.add(M(colouredForms(T,knobs),std({vertexColors:true})));
  }
  if(kind==='ox'){
    const fringe=[];
    for(let i=-8;i<=8;i++){
      const x=i/9, q=.5+.5*Math.sin(234*i);
      fringe.push([taperedCurve(T,[[x*.59,-.43,.29],[x*.57,-.97,.37],[x*.35,-1.34-.51*q,.29]],.157,.004,7,5),q>.61?'#352720':'#443125']);
    }
    head.add(M(colouredForms(T,fringe),std({vertexColors:true})));
  }
  parts.headPitch=pitch;
  return {head:group,h};
}

// A broad root immersed in the shoulder narrows towards the atlas joint.
// The dorsal arch and throat follow separate contours, including the
// dropped base of a camel's neck and the deep throat of a grazing zebra.
export function shoulder(T,id,S,skin,bw,bh){
  const [,h]=portraits[id],len=S.neck[0];
  const camel=id==='camel', tall=camel||id==='giraffe',horse=id==='zebra';
  const w=Math.min(bw*.92,h*(tall?1.47:1.21)),depth=Math.min(bh*1.01,h*(tall?1.77:1.36));
  const profile=[[-.49,0,0,0,0],[-.28,.81,.73,.76,0],[-.04,1,.85,.95,-.016],
    [.23,.94,.89,.91,camel?-.66:.01],[.51,.78,.78,.79,camel?-.77:.02],
    [.78,.66,.66,.72,camel?-.26:0],[1,.56,.47,.54,0],[1.11,0,0,0,0]];
  const segments=profile.map(([z,x,top,bot,offset])=>{
    const near=z<0, f=near?0:clamp(z);
    const end=h*(horse?.61:.668), root=depth*(horse?1.21:1);
    return [z*(near?Math.max(len,bh*1.95):len), x*(w+f*(end/.56-w)),
      top*(root+f*(h*1.16-root)),bot*(root+f*(h*1.21-root)),offset*h];
  });
  const geo=contour(T,segments,28,24);
  coatUV(geo,id,'neck');
  if(['capybara','grizzly','polarbear','arcticfox','fennec'].includes(id)){
    // Keep the short neck in the same mid-tone as the adjoining shoulder.
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,.86+(uv.getY(i)-.89)*.52);
  }
  geo.rotateX(-Math.PI/2);
  return geo;
}
