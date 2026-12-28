// Plains zebra. Measurements are in mm in a frame tilted along the nose.
// Each station gives distance from the poll, half-width, upper and lower
// depths, and centre height. Closely spaced sections curl the lips under.
const stations = [
  [-112,0,0,0,0],[-93,54,60,77,0],[-54,86,96,128,-3],[-6,109,122,156,-6],
  [52,117,137,163,-4],[108,112,130,153,2],[155,102,122,130,4],[208,91,111,107,6],
  [262,80,99,87,8],[319,73,88,79,10],[377,71,81,74,9],[413,76,75,78,8],
  [445,79,70,84,6],[472,76,65,80,4],[493,70,55,66,3],[508,61,47,46,2],
  [519,45,39,22,1],[526,27,24,10,4],[529,0,0,0,8]
];
function section(n) {
  let i=1;
  while(i<stations.length-1&&stations[i][0]<n)i++;
  const a=stations[Math.max(0,i-2)],b=stations[i-1],c=stations[i],d=stations[Math.min(stations.length-1,i+1)];
  const t=(n-b[0])/(c[0]-b[0]);
  return b.map((v,j)=>v+.5*t*(c[j]-a[j]+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(3*(v-c[j])+d[j]-a[j]))));
}

const rad=Math.PI/180,cos=Math.cos(.80),sin=Math.sin(.80);
const sq=x=>x*x, fall=(x,y=0)=>Math.exp(-sq(x)-sq(y));
function face(n, angle, side, raised=0) {
  // Angle runs from the centre of the forehead round the cheek to the
  // underside of the jaw. Use the same surface for eyelids and muzzle.
  const [,w,top,bottom,centre]=section(n);
  const x=Math.sin(rad*angle), y=Math.cos(rad*angle);
  const orbit=fall((n-96)/56,(angle-54)/22);
  const cheek=fall((n-102)/80,(angle-116)/35);
  const hollow=fall((n-211)/48,(angle-74)/20);
  const arch=fall((n-240)/113,(angle-51)/8);
  const nostril=fall((n-448)/40,(angle-53)/29);
  const mouth=fall((angle-105)/7)*Math.min(1,Math.max(0,(n-405)/35),(529-n)/3);
  const ends=Math.min(1,(529-n)/7,(112+n)/7);
  const width=w*x*(1+.11*y*y)+x*ends*(13*orbit+7*cheek-9*hollow+5*arch+5*nostril-6*mouth);
  const height=centre+(y>0?top:bottom)*y*(1+.09*x*x)+5*ends*fall((n-260)/128,angle/16);
  const h=height+y*raised, z=n*.965-mouth*5*fall((n-522)/12)+raised*fall((n-529)/13);
  return [side*(width+x*raised),cos*h-sin*z,sin*h+cos*z];
}

// Each grid adds a patch to the same indexed mesh. Only the eyes need a
// different finish. The ears are separate so they can swivel independently.
function patches(T){
  const positions=[],colours=[],uv=[],indices=[],colour=new T.Color();
  function grid(cols,rows,reverse,sample) {
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      const [p,c,v]=sample(i/cols,j/rows);
      const k=positions.length/3;
      positions.push(...p);
      if(c!==null)colour.set(c).toArray(colours,colours.length);
      if(v)uv.push(...v);
      if(i&&j) {
        const a=k-cols-2,b=a+1,d=k-1;
        if(reverse)indices.push(a,d,b,b,d,k);else indices.push(a,b,d,b,k,d);
      }
    }
  }
  function mesh(material){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    if(colours.length)geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    if(uv.length)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.scale(.001,.001,.001);
    geometry.computeVertexNormals();
    const obj=new T.Mesh(geometry,material);
    obj.castShadow=true;
    return obj;
  }
  return {grid,mesh};
}

// The facial stripes branch at the temples, wrap the jaw and converge
// into fine, broken lines along the bridge. Paint in the same mm/degree
// frame as the sculpture, mirrored about the midline.
function markings(T){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=512;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.scale(canvas.width/641,canvas.height/180);
  g.translate(112,0);
  g.fillStyle='#f6f2e6';g.fillRect(-112,0,641,180);
  g.fillStyle='#211e1c';
  for(const d of [
    // Forehead chevrons
    'M-112 0 H-32 Q-29 21 -3 39 Q-37 29 -63 0 Z',
    'M-29 0 Q3 28 64 43 Q17 19 -9 0Z',
    'M6 0 Q14 12 91 41 Q48 17 34 0Z',
    'M43 0 Q77 23 111 32 Q66 13 62 0Z',
    'M72 0 Q88 7 104 11 C192 25 193 13 402 14 C236 17 176 33 113 17 Q74 6 72 0Z',
    'M79 -2 C107 4 178 9 215 5 L420 0 C184 -1 171 -2 79 -2Z',
    'M120 7 C197 17 232 5 396 8 C206 10 218 24 120 7Z',
    'M95 21 C150 31 157 44 219 33 S343 22 411 23 C284 19 184 35 146 26 Z',
    // Socket and tear line
    'M-5 20 C24 36 55 45 93 41 C119 36 110 46 137 41 Q181 45 208 41 C151 57 144 66 105 65 Q72 65 63 47 Q29 43 -5 20Z',
    'M127 60 Q198 38 259 38 Q352 34 391 32 C257 32 229 23 127 60Z',
    // Cheek bars, turning down and back around the throat
    'M-112 36 Q-20 67 36 37 C5 58 -24 86 -112 67Z',
    'M-93 108 C-5 113 -12 78 71 44 C46 65 40 102 10 105 L-93 121Z',
    'M7 101 Q38 124 58 86 Q73 70 99 72 Q179 66 246 44 Q204 68 93 86 C69 107 65 132 28 113 Q19 108 7 101Z',
    'M-17 143 C43 117 80 134 111 100 C130 84 239 72 312 46 C278 73 196 81 160 100 C116 114 140 131 79 135 Q57 139 29 182Z',
    'M70 174 Q69 143 125 142 C151 139 168 119 193 107 C227 93 313 84 374 60 Q353 80 244 109 Q169 140 91 150Z',
    'M173 184 Q229 159 263 123 C277 109 348 98 395 81 Q340 111 309 119 Q292 143 214 183Z',
    'M255 184 Q318 151 334 132 Q359 119 413 109 Q376 124 359 141 Q353 162 313 184Z',
    'M355 184 L410 149 L425 184Z'
  ])g.fill(new Path2D(d));
  const muzzle=g.createLinearGradient(306,0,433,0);
  muzzle.addColorStop(0,'#98795800');muzzle.addColorStop(.42,'#a57a5060');
  muzzle.addColorStop(.7,'#46352cf3');muzzle.addColorStop(1,'#332d2a');
  g.fillStyle=muzzle;g.fillRect(306,0,230,180);
  function shadow(n,a,w,h,colour) {
    g.save();g.translate(n,a);g.scale(w,h);
    const gradient=g.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,colour);gradient.addColorStop(1,colour+'00');
    g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();
  }
  shadow(102,54,58,22,'#0f0b08');shadow(444,49,58,41,'#17110f');
  shadow(506,72,55,32,'#50423b');shadow(520,164,52,60,'#6a564b');shadow(476,110,105,14,'#120d0b');
  // Short hair breaks up both the silhouette of each stripe and its tone.
  const img=g.getImageData(0,0,canvas.width,canvas.height),p=img.data,source=p.slice();
  let seed=19;
  for(let i=0;i<p.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=i-4*Math.min(i/4%canvas.width,seed>>>30);
    const noise=(seed%31-15)*.75;
    for(let k=0;k<3;k++)p[i+k]=source[j+k]+noise;
  }
  g.putImageData(img,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// A narrow crease, then a dark rim curled around a reflective almond.
// u increases towards the nose, v upwards in the eyelid's tangent plane.
function eye(side,trim,gloss) {
  function point(u,v,depth) {
    const p=face(97+16*u-8*v,54-5.8*u-4.8*v,side);
    p[0]+=side*depth;
    return p;
  }
  const lid=(u,k)=>(k>0?1.03:-.82)*Math.pow(Math.max(0,1-u*u),.66)-.29*u;
  gloss.grid(32,12,side>0,(s,t)=>{
    const u=s*2-1,v=(1-t)*lid(u,-1)+t*lid(u,1),r=sq(u*1.12)+sq(v*.71);
    const pupil=sq(u/.66)+sq(v/.35)<1;
    const c=pupil||r>.88?'#0c0808':v<-.6?'#462718':v<-.3?'#4c2e18':v<.55?'#24160e':'#15100d';
    return [point(u,v,3+5*(1-r)),c];
  });
  gloss.grid(12,1,side<0,(s,t)=>{
    const u=.19+.115*t*Math.cos(s*Math.PI*2),v=.36+.2*t*Math.sin(s*Math.PI*2);
    return [point(u,v,8.6-5*(sq(u*1.12)+sq(v*.71))),'#fff7df'];
  });
  for(const k of [-1,1]){
    const folds=[[1,0,1,'#0d0806'],[1.04,.14,5,'#120e0d'],[1.09,.38,4,'#332722'],
      [1.15,.56,1,'#493b35'],[1.25,.96,-2,'#1d1816']];
    trim.grid(20,4,side*k>0,(s,t)=>{
      const [span,dy,depth,c]=folds[t*4],u=2*s-1;
      return [point(u*span,lid(u,k)+k*dy*(1-u*u),depth*(1-u*u)+.8),c];
    });
  }
  for(let i=0;i<10;i++){
    const u=i*.147-.85;
    trim.grid(1,2,false,(s,t)=>{
      const p=point(u+.064*s*(1-t),lid(u,1)+.13+t*t*.36,4+t*(6+3*Math.sin(i*.33)));
      p[2]-=t*5;
      return [p,'#160f0f'];
    });
  }
}

function muzzle(side,trim){
  // Flaring nostril. The upper, forward edge folds over the dark opening.
  const rings=[[0,1,'#090605'],[.74,2,'#0c0908'],[.89,5,'#171010'],[1,8,'#362c29'],
    [1.12,8,'#5a4941'],[1.27,4,'#41332f'],[1.5,-1,'#332d2a']];
  trim.grid(28,6,side>0,(s,t)=>{
    const [r,depth,c]=rings[t*6];
    const u=r*Math.cos(s*Math.PI*2),v=r*Math.sin(s*Math.PI*2);
    return [face(446+27*u,48+13*v*(1+.29*u)-9*u+3*u*u,side,depth),c];
  });
  trim.grid(28,4,side<0,(s,t)=>{
    const v=t*2-1, n=409+117*Math.sin(s*Math.PI*.5);
    return [face(n,105+v*4.6+5*fall(s/.087),side,2-4*v*v-4*fall(s/.03)-4*fall((s-1)/.067)),t===.5?'#090605':'#211916'];
  });
  for(let i=0;i<14;i++){
    const n=458+53*(i*.618%1),a=74+24*(i*.414%1);
    trim.grid(1,2,false,(s,t)=>{
      const p=face(n+s*.88*(1-t),a,side,t*(12+6*Math.sin(i)));
      p[1]-=17*t*t;
      return [p,i%3?'#614e45':'#8a7162'];
    });
  }
}

// Tall, rounded pinnae. Each ear has a rolled rim, a deeply cupped
// interior and the characteristic dark crescent across the back.
function pinna(T,side,material) {
  const ear=patches(T);
  const ivory='#e9ddc4',black='#211c1d';
  const profile=[[0,21],[18,24],[33,29],[52,35],[75,41],[95,42],[109,39],
    [122,35],[126,33],[131,30],[140,23],[149,14],[153,8],[155,.25]];
  function point(u,row,front){
    const [y,w]=profile[row];
    const q=Math.max(0,1-u*u),x=u*w,lip=Math.pow(q,.27);
    const z=front?(1.08-.98*q)*lip*w:-.51*lip*w;
    return [x,y,z-8+12*sq(y/155)];
  }
  for(const front of [true,false])ear.grid(32,13,!front,(s,t)=>{
    const i=Math.round(t*13),u=Math.sin((s-.5)*Math.PI),w=Math.abs(u);
    let colour=ivory;
    if(front){
      if(w<.96&&i<12) colour=w>.86||i===11?'#352e29':w>.64||i>9?'#beac95':i<6?'#5e5247':'#968775';
    } else if(w>.92 || i===8 || i===9 || i===10)colour=black;
    return [point(u,i,front),colour];
  });
  // Tufted hairs growing in towards the opening.
  for(let i=0;i<112;i++) {
    const u=(i%2?1:-1)*(.24+.64*(i*.618%1));
    const base=point(u,1+(i*7)%9,true);
    ear.grid(1,2,false,(s,t)=>{
      const p=[base[0]*(1-.46*t)+(s-.5)*(1-t)*3.2,base[1]+t*(14+7*Math.cos(i))+6*Math.sin(i*1.5),base[2]+8*t];
      return [p,i%5?'#d2c5a7':'#605349'];
    });
  }
  const obj=ear.mesh(material);
  obj.position.set(side*.052,.077,.020);
  obj.rotation.set(side>0 ? .14 : -.06,side*.34,-side*(side>0 ? .33 : .39),'ZXY');
  obj.userData.rest=obj.rotation.y;
  return obj;
}

function poll(trim) {
  // Upright crest, with individual swept, tapered locks at the crown.
  for(let i=0;i<164;i++){
    const f=i/164,x=Math.sin(i*2.3),y=53+21*Math.sin(f*Math.PI);
    const c=i%6===0?'#3a2e28':i%3?'#211b17':'#160f0d';
    trim.grid(4,2,false,(s,t)=>{
      const a=2*Math.PI*s,r=7*(1-t*t);
      return [[x*(11+9*t)+r*Math.sin(a),y+t*(102+15*Math.sin(i*2.1)*Math.cos(i*.46)+15*Math.sin(f*Math.PI)-39*f**7),
        -110+219*f+19*t*f+r*Math.cos(a)],c];
    });
  }
}

export function zebraHead(T,parts){
  const head=new T.Group(),skin=patches(T),trim=patches(T),gloss=patches(T);
  const hide=new T.MeshStandardMaterial({map:markings(T),roughness:.95});
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});
  const eyes=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,side:T.DoubleSide});
  parts.headPitch=0;
  parts.ears=[];
  for(const side of [-1,1]){
    const count=(stations.length-1)*4;
    skin.grid(count,34,side<0,(s,t)=>{
      const k=Math.round(count*s),i=Math.min(stations.length-2,Math.floor(k/4));
      const n=stations[i][0]+(k/4-i)*(stations[i+1][0]-stations[i][0]);
      return [face(n,180*t,side),null,[(n+112)/641,1-t]];
    });
    eye(side,trim,gloss);
    muzzle(side,trim);
    parts.ears.push(pinna(T,side,matte));
  }
  poll(trim);
  head.add(skin.mesh(hide),trim.mesh(matte),gloss.mesh(eyes),...parts.ears);
  return head;
}
