// Smooth anatomical contours and deterministic, reusable coat materials.
// Everything is generated locally; no network assets or image models.
export function contour(THREE, sections, rings=36, sides=28) {
  // Sections are [z, half-width, top, bottom, centreY]. Catmull-Rom gives a
  // continuous silhouette from rump through flank, ribs and shoulder.
  const curves = [1,2,3,4].map(k=>new THREE.CatmullRomCurve3(sections.map(p=>new THREE.Vector3(p[0],p[k],0))));
  const positions=[],uv=[],indices=[];
  for(let i=0;i<=rings;i++) {
    const t=i/rings, samples=curves.map(c=>c.getPoint(t)), z=samples[0].x;
    for(let j=0;j<=sides;j++) {
      const a=j/sides*Math.PI*2, s=Math.sin(a), c=Math.cos(a);
      positions.push(Math.max(.0001,samples[0].y)*s,samples[3].y+c*Math.max(.0001,c>0?samples[1].y:samples[2].y),z);
      uv.push(t,j/sides);
    }
  }
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++) {
    const a=i*(sides+1)+j,b=a+sides+1;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  // Weld normals across the UV seam without losing the UVs.
  const n=geo.attributes.normal;
  for(let i=0;i<=rings;i++){const a=i*(sides+1),b=a+sides;const v=new THREE.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
  return geo;
}

// Atlas: 512 rows of trunk from spine around to spine, then 128 of leg.
// Leave a narrow gutter to prevent the other region bleeding into the mips.
export function coatUV(geometry, id, part='body') {
  const uv=geometry.attributes.uv, patterned=['zebra','giraffe','jaguar','snowleopard'].includes(id);
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i), v=uv.getY(i);
    if(part==='body') uv.setXY(i,u,.21+.78*v);
    else {
      // Fold the same dorsolateral sample around both sides of the neck.
      const across=1-Math.abs(2*v-1);
      if(part==='face'&&id==='zebra'){
        // Long fine bars converge toward the bridge of the nose.
        uv.setXY(i,.52+across*(.45-.16*u),.96-.24*u);
      } else {
        const length=id==='giraffe' ? .95 : id==='zebra' ? .63 : patterned ? .26 : .33;
        const end=id==='redpanda' ? .61 : patterned ? .99 : .92;
        uv.setXY(i,end-length*(1-u),.756+.226*across);
      }
    }
  }
  return geometry;
}

export function limbUV(geometry,id,front) {
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) {
    // Shift the markings on the haunch, keep the ankle at the same height.
    const u=uv.getX(i), v=uv.getY(i);
    let along=front?u:u+.045*(1-u);
    if(id==='zebra'){
      // Bars twist around the upper limb as they meet the flank.
      const slope=(front?-.105:.062)*Math.max(0,1-u/.44);
      along+=slope*Math.cos(v*2*Math.PI);
    }
    uv.setXY(i,Math.max(0,along),.0125+.175*v);
  }
  return geometry;
}

// Dorsal coat, flank and ventral colour, followed by lower-leg colour.
// Values are sRGB. Snow coats have warm or cool guards over pale underfur.
export const pelts = {
  lion:        ['#a37443','#ca9b62','#f1dbb7','#c4935d'],
  elephant:    ['#84786c','#857e79','#756e68','#807973'],
  giraffe:     ['#e0bc84','#ecc88e','#f5dfb5','#e5cfaa'],
  zebra:       ['#e4dfd5','#edeae0','#f5eee2','#e3dfd5'],
  jaguar:      ['#b27431','#dc9e43','#f8ead0','#d8a559'],
  capybara:    ['#69472d','#906b49','#ba926a','#66432e'],
  polarbear:   ['#d1cbbf','#e7e4db','#cbbca2','#ddd5bc'],
  arcticfox:   ['#b1b7be','#d9dde3','#fcf9f1','#eceae4'],
  reindeer:    ['#665143','#95806b','#e6ddcd','#594437'],
  snowleopard: ['#aaa59f','#cbc5bb','#f6f3eb','#e5e1d9'],
  yak:         ['#483834','#322620','#201c1b','#241d1a'],
  redpanda:    ['#ae4b26','#bb5026','#271e1c','#251b18'],
  camel:       ['#9d744a','#c29b6a','#e5cba1','#be9464'],
  fennec:      ['#ceac77','#e3c898','#f9efde','#eee1c7'],
  bison:       ['#654a36','#68442e','#3a2921','#3c2b21'],
  elk:         ['#71533c','#9c774f','#c5aa80','#674431'],
  grizzly:     ['#796047','#66472f','#3e2b1e','#433123']
};

function fade(g,x,y,endX,endY,stops) {
  const f=g.createLinearGradient(x,y,endX,endY);
  for(const [t,col] of stops) f.addColorStop(t,col);
  g.fillStyle=f;g.fillRect(0,0,512,256);
}

function wash(g,x,y,w,h,col) {
  g.save();g.translate(x,y);g.scale(w,h);
  const f=g.createRadialGradient(0,0,0,0,0,1);
  f.addColorStop(0,col);f.addColorStop(.45,col);f.addColorStop(1,'transparent');
  g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
}

// Rump bars bend around the haunch. Withers and ribs have upright,
// tapering stripes, occasionally branching. Legs carry transverse bands.
function zebra(g,rnd,leg) {
  const stride=leg?52:30, limit=leg?128:242;
  g.fillStyle='#1e1a19';
  for(let i=leg?-1:7;i*stride<600;i++){
    const x=i*stride, width=stride*(.196+rnd()*.092), phase=rnd()*6.28;
    const end=leg?limit:limit-rnd()*36;
    g.beginPath();
    for(const edge of [-1,1]) for(let k=0;k<=56;k++){
      const t=edge<0?k/56:1-k/56, y=t*end;
      const turn=leg?6*Math.sin(t*Math.PI*2):
        -88*Math.max(0,1-(x-210)/95)**1.2*t*t + 15*Math.sin(x*.014)*Math.sin(t*3.5);
      const wave=4*Math.sin(phase+t*7)+1.7*Math.sin(x*.045+y*.095);
      const taper=leg?1:Math.min(1,(1-t)*4.6);
      g.lineTo(x+turn+wave+edge*width*taper*(1+.2*Math.sin(t*9+phase)),y);
    }
    g.fill();
  }
  if(!leg){
    // Sweep the rear stripes from the spine around the haunch. Nested
    // curves turn horizontal at the tail without crossing one another.
    g.strokeStyle=g.fillStyle;
    for(let i=1;i<=6;i++){
      const x=30*i, y=35*i;
      g.lineWidth=12+i*1.4;
      g.beginPath();g.moveTo(x,0);
      g.bezierCurveTo(x+3,y*.62,x*.75,y*.92,-4,y);
      g.stroke();
    }
    g.fillRect(0,0,512,11);
  }
}

// A reticulated coat is a continuous pale network. Clip each cell to
// the bisectors between it and its neighbours to keep the gaps even.
function giraffe(g,rnd,leg) {
  const step=leg?54:66, points=[];
  for(let row=-1;row<=6;row++) for(let col=-1;col<=11;col++)
    points.push([(col+.44*rnd()+.45*(row%2))*step,(row+.52*rnd())*step*.95]);
  g.lineJoin='round';g.strokeStyle=leg?'#e9c893':'#eed29a';g.lineWidth=leg?4:5.4;
  for(const [x,y] of points){
    if(x<-step||x>512+step||y<-step||y>(leg?128:256)+step)continue;
    let cell=[[-step,-step],[step,-step],[step,step],[-step,step]];
    for(const [xx,yy] of points){
      const dx=xx-x,dy=yy-y, bisector=.5*(dx*dx+dy*dy);
      if(!bisector||bisector>2.2*step*step)continue;
      const clipped=[];
      let [a,b]=cell[cell.length-1], from=a*dx+b*dy-bisector;
      for(const [u,v] of cell){
        const to=u*dx+v*dy-bisector;
        if((from<0)!==(to<0)){
          const f=from/(from-to);
          clipped.push([a+f*(u-a),b+f*(v-b)]);
        }
        if(to<=0)clipped.push([u,v]);
        a=u;b=v;from=to;
      }
      cell=clipped;
    }
    g.fillStyle=['#82421d','#915022','#914919','#794323','#a45e29'][Math.floor(rnd()*5)];
    g.beginPath();
    for(const [u,v] of cell)g.lineTo(x+u,y+v);
    g.closePath();g.fill();g.stroke();
  }
}

function rosettes(g,rnd,leg,snow) {
  const pitch=snow?56:49, dark=snow?'#3b3938':'#261b14';
  const spot=(x,y,w,h,rotation,col)=>{
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,rotation,0,2*Math.PI);g.fill();
  };
  if(leg){
    // Spots become smaller as the leg narrows. The atlas stretches
    // tangentially over the haunch, so these ellipses are narrow in V.
    for(let row=0;row<8;row++){
      let x=rnd()*19;
      while(x<502){
        const r=25-14*x/512;
        spot(x,row*18+rnd()*9,r*(.66+rnd()*.52),4.2+rnd()*2.2,(rnd()-.5)*.43,dark);
        x+=r*(2.55+rnd()*1.26);
      }
    }
    return;
  }
  for(let row=0;row*pitch*.86<269;row++) for(let col=-1;col*pitch<530;col++) {
    const x=(col+.48*(row%2)+rnd()*.35)*pitch,y=(row*.86+.29*rnd())*pitch;
    const r=pitch*(.27+.103*rnd());
    // Denser solid spots over the backbone, shoulders and feet.
    if(y<23||x>435||rnd()<.12){
      spot(x,y,r*.68,r*(.51+rnd()*.38),rnd()*3,dark);
      spot(x+r,y-r*.67,r*.32,r*.43,rnd()*3,dark);
      continue;
    }
    g.save();g.translate(x,y);g.rotate(rnd()*Math.PI);g.scale(1,.8+rnd()*.3);
    spot(0,0,r,r,0,snow?'#928d87':'#aa6728');
    // Short overlapping marks with uneven openings, never perfect rings.
    const count=7+Math.floor(rnd()*4),gap=Math.floor(rnd()*count);
    for(let j=0;j<count;j++){
      if(j===gap||rnd()<.10)continue;
      const a=2*Math.PI*j/count,d=r*(.89+.25*rnd());
      spot(Math.cos(a)*d,Math.sin(a)*d,r*(.22+rnd()*.14),r*(.34+rnd()*.27),a+(rnd()-.5)*.77,dark);
    }
    if(!snow)spot((rnd()-.5)*r*.6,(rnd()-.5)*r*.6,r*.23,r*.29,rnd()*3,dark);
    g.restore();
    if(rnd()<.64)spot(x+pitch*.45,y+pitch*.24,3,5,rnd()*3,dark);
  }
}

function pigment(g,id,rnd,leg) {
  const [back,flank,belly,feet]=pelts[id];
  if(leg) {
    fade(g,0,0,512,0,[[0,flank],[id==='redpanda' ? .09 : .77,feet],[1,feet]]);
  } else {
    const low=id==='redpanda' ? .55 : ['lion','jaguar','reindeer'].includes(id) ? .69 : .76;
    fade(g,0,0,0,256,[[0,back],[.44,flank],[low-.1,flank],[low+.1,belly],[1,belly]]);
    if(id==='bison'||id==='elk')wash(g,522,120,id==='elk'?187:286,435,'#32201ac4');
    if(id==='reindeer'||id==='elk'){
      wash(g,-4,106,119,155,'#513a2bd4');
      wash(g,-4,96,99,133,id==='elk'?'#e6c999':'#eee5d4');
      if(id==='reindeer')wash(g,519,146,146,152,'#e3d8c4dc');
    }
    if(id==='redpanda') {
      for(const x of [114,375])wash(g,x,183,104,80,'#211919e5');
      wash(g,240,75,330,93,'#dc713265');
    }
    if(id==='grizzly'||id==='yak'||id==='camel')wash(g,id==='camel'?249:365,12,168,150,'#e1b9874b');
    if(id==='lion'||id==='capybara')wash(g,275,8,300,70,'#52301a54');
    if(id==='polarbear')wash(g,375,70,204,156,'#faefd149');
    if(id==='arcticfox')wash(g,190,95,235,83,'#b8babd51');
  }
  if(id==='zebra')zebra(g,rnd,leg);
  if(id==='giraffe'){
    g.save();if(leg)g.scale(1,.72);
    giraffe(g,rnd,leg);g.restore();
    if(leg)fade(g,0,0,512,0,[[0,'transparent'],[.55,'transparent'],[.83,feet],[1,feet]]);
    else fade(g,0,143,0,233,[[0,'transparent'],[1,belly]]);
  }
  if(id==='jaguar'||id==='snowleopard')rosettes(g,rnd,leg,id==='snowleopard');
}

// A small repeating lattice drives broad tonal variation, wavering patch
// edges and coherent groups of hairs. Only the finished maps live on.
function coatNoise(rnd) {
  const grid=Float32Array.from({length:128*128},()=>rnd()*2-1);
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y), fx=x-i,fy=y-j;
    const a=i&127,b=(i+1)&127, c=(j&127)*128,d=((j+1)&127)*128;
    const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    return (grid[c+a]*(1-u)+grid[c+b]*u)*(1-v)+(grid[d+a]*(1-u)+grid[d+b]*u)*v;
  };
}

function surface(g,id,rnd) {
  const noise=coatNoise(rnd),hide=id==='elephant';
  const wool=['grizzly','polarbear','yak','bison','arcticfox','redpanda','snowleopard'].includes(id);
  const src=g.getImageData(0,0,512,640).data, pixels=g.createImageData(512,640),dst=pixels.data;
  const relief=new Uint8ClampedArray(256*320);
  // Sample root colour and relief on the 256×320 height grid.
  // Each cell covers four full-resolution colour texels with independent
  // grain and hair. Nothing is evaluated again while the animals move.
  for(let y=0;y<640;y+=2)for(let x=0;x<512;x+=2){
    const low=noise(x/46,y/45),mid=noise(x/14,y/13),fine=noise(x/5,y/4);
    const leg=y>=512;
    const u=Math.max(0,Math.min(510,x+Math.round(2*mid+fine)));
    const v=Math.max(leg?512:0,Math.min(leg?638:510,y+Math.round(3*low+2*fine)));
    const from=(v*512+u)*4,to=(y*512+x)*4;
    let tone=low*11+mid*5+fine*4;
    // A shallow intersecting network of folds over pebbled skin. The
    // deepest creases lie over the shoulders and across the joints.
    if(hide){
      const sx=(leg?x*.37:x)+low*8+mid*4+fine*1.5, sy=y+fine*3+mid*8;
      const furrow=Math.max(0,1-5*Math.abs(noise(sx/21,sy/64)));
      const cross=Math.max(0,1-5*Math.abs(noise(sx/45,sy/14)));
      const depth=furrow*(leg||x>333?25:15)+cross*10;
      tone=tone*.8+fine*8-depth;
    }
    relief[y*128+(x>>1)]=128+(tone+(rnd()-.5)*(hide?32:14))*(hide?2.4:1.25);
    for(let sub=0;sub<4;sub++){
      const offset=(sub&1)*4+(sub>>1)*2048;
      const target=to+offset,source=from+offset,value=tone+(rnd()-.5)*(hide?35:13);
      dst[target]=src[source]+value;
      dst[target+1]=src[source+1]+value;
      dst[target+2]=src[source+2]+value;
      dst[target+3]=255;
    }
  }
  if(!hide){
    const long=id==='yak'||id==='bison', length=long?22:wool?15:id==='zebra'?4:8;
    const count=374000/Math.max(8,length);
    // Each guard hair takes its colour from the root, so markings break
    // into individual hairs at their edges. Flow down the flanks, towards
    // the rump, then down the length of the leg.
    for(let i=0;i<count;i++){
      const x=rnd()*512|0,y=rnd()*640|0,leg=y>=512,root=(y*512+x)*4;
      const flow=noise(x/20,y/30),sweep=long?1.32:wool ? .83 : .56;
      const angle=(leg?0:Math.PI+(y<256?-1:1)*sweep)+.5*flow+.6*(rnd()-.5);
      const dx=Math.cos(angle),dy=Math.sin(angle),len=length*(.55+.77*rnd());
      const end=(rnd()-.47)*(wool?83:49)+(id==='grizzly'?12:0);
      const bend=.14*(rnd()-.5);
      for(let j=0;j<len;j++){
        const a=Math.round(x+dx*j),b=Math.round(y+dy*j+bend*j*j/len);
        if(a<0||a>511||b<0||b>639||leg!==(b>=512))break;
        const idx=(b*512+a)*4,t=j/len,amount=.56*(1-t*t);
        for(let k=0;k<3;k++)dst[idx+k]+=(src[root+k]+end-dst[idx+k])*amount;
        if(!(a&1)&&!(b&1))relief[b*128+(a>>1)]+=end*.78;
      }
    }
  }
  g.putImageData(pixels,0,0);
  return new Uint8Array(relief.buffer);
}

export function coat(THREE,S,id) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=640;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  let seed=Array.from(id).reduce((s,c)=>Math.imul(s,31)+c.charCodeAt(0),7)>>>0;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Markings meet across the spine. Independent grain on the two sides
  // keeps the fur from looking mirrored in broadside shots.
  const patternSeed=seed;
  for(const side of [1,-1]){
    g.save();if(side<0){g.translate(0,512);g.scale(1,-1);}
    g.beginPath();g.rect(0,0,512,256);g.clip();
    pigment(g,id,rnd,false);
    seed=patternSeed;
    g.restore();
  }
  g.save();g.translate(0,512);g.beginPath();g.rect(0,0,512,128);g.clip();
  pigment(g,id,rnd,true);g.restore();
  const relief=surface(g,id,rnd);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const bump=new THREE.DataTexture(relief,256,320,THREE.RedFormat);
  bump.flipY=true;bump.generateMipmaps=true;bump.minFilter=THREE.LinearMipmapLinearFilter;
  bump.magFilter=THREE.LinearFilter;bump.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map,bumpMap:bump,bumpScale:S.trunk ? .036 : .016,roughness:S.trunk ? .93 : .87});
}

// Pinniped skin is softly mottled, not long streaks stretched around an
// ellipsoid. Walrus folds belong in a subtle bump map; seal spots stay on
// the coat. A shared material per species avoids rebuilding these per herd.
export function hide(THREE,S,id) {
  let seed=Array.from(id).reduce((s,c)=>Math.imul(s,31)+c.charCodeAt(0),13)>>>0;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  g.fillStyle=S.colour;g.fillRect(0,0,256,256);
  for(let i=0;i<160;i++) {
    const x=rnd()*256,y=rnd()*256,r=6+rnd()*26;
    const shade=g.createRadialGradient(x,y,0,x,y,r);
    shade.addColorStop(0,rnd()<.5?'rgba(227,203,180,.08)':'rgba(31,29,26,.09)');shade.addColorStop(1,'transparent');
    g.fillStyle=shade;g.fillRect(x-r,y-r,r*2,r*2);
  }
  if(S.pattern?.[0]==='spots')for(let i=0;i<90;i++) {
    const x=rnd()*256,y=rnd()*256,r=2+rnd()*5;g.fillStyle='rgba(36,39,36,.52)';
    g.beginPath();g.ellipse(x,y,r,r*(.45+rnd()*.55),rnd()*Math.PI,0,Math.PI*2);g.fill();
  }
  const underside=g.createLinearGradient(0,65,0,190);
  underside.addColorStop(0,'transparent');underside.addColorStop(.5,id==='seal'?'rgba(223,222,212,.2)':'rgba(195,166,131,.12)');underside.addColorStop(1,'transparent');
  g.fillStyle=underside;g.fillRect(0,0,256,256);
  for(let i=0;i<5000;i++){g.fillStyle=rnd()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.035)';g.fillRect(rnd()*256,rnd()*256,.7,.7)}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;
  const b=document.createElement('canvas');b.width=b.height=256;const bg=b.getContext('2d');bg.fillStyle='#888';bg.fillRect(0,0,256,256);
  for(let i=0;i<4000;i++){bg.fillStyle=rnd()<.5?'#919191':'#818181';bg.fillRect(rnd()*256,rnd()*256,1,1)}
  if(id==='walrus')for(let i=0;i<45;i++) {
    const x=rnd()*256,y=rnd()*256;bg.strokeStyle='rgba(48,48,48,.24)';bg.lineWidth=.8;
    bg.beginPath();bg.moveTo(x,y);bg.bezierCurveTo(x+3,y-5,x+11,y-2,x+15,y+1);bg.stroke();
  }
  const bump=new THREE.CanvasTexture(b);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({map:tex,bumpMap:bump,bumpScale:id==='walrus'?.018:.005,roughness:id==='sealion'?.63:id==='seal'?.76:.88,metalness:0});
}
