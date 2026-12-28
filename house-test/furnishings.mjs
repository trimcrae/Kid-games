import * as THREE from './vendor/three.module.min.js';
import {labelSprite} from './creatures.mjs?v=20261228-models';
// Pet-sized furniture, with the original ownership, slots and bonuses. Parts
// are baked into one mesh per finish, rather than one draw call per book/leg.
// These small models keep the old footprint; no new walking colliders/lights.
const FABRICS=['#84bca6','#b6a2dc','#e7a0ab','#e2c887'];
const BOOKS=['#638fab','#cb845a','#829d70','#b18bb2','#d5b668'];
const detailMaps=new Map();
function detailMap(kind){
  if(detailMaps.has(kind))return detailMaps.get(kind);
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    // Subtle relative tones, not large stripes: mipmaps keep these quiet when
    // a cottage is viewed from the street. No downloaded texture assets.
    const variation=kind==='wood'?Math.sin(y*.8+Math.sin(x*.18)*1.2)*3+Math.sin(y*2.3+x*.06)*2:((x+y)%2?2:-2);
    const tone=Math.round(248+variation),i=(y*size+x)*4;
    data[i]=data[i+1]=data[i+2]=tone;data[i+3]=255;
  }
  const texture=new THREE.DataTexture(data,size,size);
  texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;texture.userData.shared=true;
  detailMaps.set(kind,texture);return texture;
}
function roundedBox(w,h,d,r){
  r=Math.min(r,w/5,h/5,d/5);
  const x=w/2-r,y=h/2-r,c=r;
  const shape=new THREE.Shape();
  shape.moveTo(-x+c,-y);shape.lineTo(x-c,-y);shape.quadraticCurveTo(x,-y,x,-y+c);
  shape.lineTo(x,y-c);shape.quadraticCurveTo(x,y,x-c,y);shape.lineTo(-x+c,y);
  shape.quadraticCurveTo(-x,y,-x,y-c);shape.lineTo(-x,-y+c);shape.quadraticCurveTo(-x,-y,-x+c,-y);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:d-2*r,steps:1,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,curveSegments:2});
  geo.translate(0,0,-d/2+r);return geo;
}
export function furnishing(item,index=0,{label:named=true}={}){
  const root=new THREE.Group(),id=((item.id||'')+' '+(item.name||'')).toLowerCase();
  root.name='Furnishing: '+(item.name||item.id||'decoration');
  const fabric=FABRICS[((index%4)+4)%4],wood='#ad7c50',darkWood='#795338',cream='#f1e8d8';
  const finishes={wood:{roughness:.72,map:detailMap('wood')},fabric:{roughness:.98,map:detailMap('fabric')},plain:{roughness:.8},metal:{roughness:.36,metalness:.5},glow:{roughness:.8,emissive:'#ffdda0',emissiveIntensity:.28}};
  const parts=new Map();
  function part(geometry,x,y,z,color,kind='wood',rotation=null){
    if(rotation)geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
    geometry.translate(x,y,z);
    if(!parts.has(kind))parts.set(kind,[]);parts.get(kind).push({geometry,color});
  }
  const box=(x,y,z,w,h,d,color=wood,kind='wood',r=.012,rotation=null)=>part(r?roundedBox(w,h,d,r):new THREE.BoxGeometry(w,h,d),x,y,z,color,kind,rotation);
  const ball=(x,y,z,sx,sy,sz,color=fabric,kind='fabric',rotation=null)=>{const g=new THREE.SphereGeometry(1,12,8);g.scale(sx,sy,sz);part(g,x,y,z,color,kind,rotation);};
  const cyl=(x,y,z,top,bottom,height,color=wood,kind='wood',rotation=null)=>part(new THREE.CylinderGeometry(top,bottom,height,12),x,y,z,color,kind,rotation);
  function legs(w,d,height=.15){for(const x of [-w,w])for(const z of [-d,d])cyl(x,height/2,z,.026,.018,height,darkWood);}
  function cushion(x,y,z,w,h,d,color=fabric,rotation=null){box(x,y,z,w,h,d,color,'fabric',.04,rotation);}
  function books(y){for(let j=0;j<5;j++){
    const x=-.24+j*.12,h=.18+(j%3)*.025;
    box(x,y+h/2,0,.092,h,.2,BOOKS[(j+index)%BOOKS.length],'fabric',.004);
    // A recessed page block and a pale spine band give each book a front.
    box(x,y+h/2,.102,.069,h-.034,.008,cream,'plain',0);
    box(x,y+h*.25,-.105,.073,.012,.008,cream,'plain',0);
  }}
  const brass='#dba954',ink='#433642',glass='#83c3ce';
  const disc=(x,y,z,r,h,color,kind='plain')=>cyl(x,y,z,r,r,h,color,kind,[Math.PI/2,0,0]);
  const ring=(x,y,z,r,t,color,kind='metal')=>part(new THREE.TorusGeometry(r,t,6,24),x,y,z,color,kind);
  function clock(x,y,z,r){
    disc(x,y,z,r,.035,cream);ring(x,y,z+.022,r,.014,brass);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      box(x+Math.sin(a)*r*.79,y+Math.cos(a)*r*.79,z+.021,.012,.027,.006,darkWood,'wood',0,[0,0,-a]);
    }
    box(x+.25*r,y+.18*r,z+.026,.017,.65*r,.006,ink,'plain',0,[0,0,-.95]);
    box(x-.20*r,y+.14*r,z+.032,.02,.54*r,.006,ink,'plain',0,[0,0,.92]);
    disc(x,y,z+.04,.017,.015,brass,'metal');
  }
  function pad(){
    // Two grips, a directional cross and four coloured buttons.
    box(0,.36,0,.46,.19,.13,ink,'plain',.018);
    for(const side of [-1,1])ball(.19*side,.314,0,.106,.192,.088,ink,'plain',[0,0,.39*side]);
    for(const angle of [0,Math.PI/2])box(-.17,.379,.082,.125,.04,.023,cream,'plain',0,[0,0,angle]);
    for(let j=0;j<4;j++)disc(.164+.063*Math.cos(j*Math.PI/2),.379+.05*Math.sin(j*Math.PI/2),.089,.022,.026,BOOKS[j]);
  }
  function framedDisplay(standing){
    // Mount the item's own catalogue motif in a recessed frame. A sprite
    // facing the camera would cut through the backing at oblique angles.
    const y=standing?.387:.46;
    if(standing){
      box(0,.055,0,.57,.11,.338,darkWood,'wood',.021);
      box(0,.124,0,.496,.037,.278,brass,'metal',.006);
    }
    box(0,y,0,.536,.51,.066,darkWood,'wood',.01);
    box(0,y,.037,.493,.468,.02,brass,'metal',.003);
    box(0,y,.05,.459,.436,.012,cream,'plain',.002);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='136px system-ui,sans-serif';
    ctx.fillText(item.emoji||'★',96,100,176);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const inset=new THREE.Mesh(new THREE.PlaneGeometry(.42,.42),new THREE.MeshStandardMaterial({map,alphaTest:.45,roughness:.7}));
    inset.position.set(0,y,.057);root.add(inset);
  }
  if(item.id==='clock'){
    box(0,.513,0,.414,.474,.124,darkWood);
    box(0,.513,.065,.37,.427,.018,wood);
    for(const side of [-1,1])box(side*.125,.762,0,.335,.061,.204,darkWood,'wood',.007,[0,0,-side*.53]);
    clock(0,.49,.085,.152);
    disc(0,.705,.088,.042,.032,ink);
    cyl(0,.195,.026,.012,.012,.18,brass,'metal');disc(0,.116,.032,.058,.036,brass,'metal');
  }else if(/mirror/.test(id)){
    const trim=item.id==='shadowmirror'?ink:brass;
    const edge=new THREE.TorusGeometry(.219,.025,7,28);edge.scale(1,1.59,1);
    part(edge,0,.46,0,trim,'metal');
    ball(0,.46,0,.217,.35,.028,glass,'plain');
    for(let i=0;i<2;i++)box(-.066+i*.038,.574,.028,.017,.196-i*.06,.005,'#d7f5f6','plain',0,[0,0,-.52]);
    for(const x of [-.081,0,.081])ball(x,.839-Math.abs(x)*.61,0,.046,.048,.028,trim,'metal');
  }else if(item.id==='phone'){
    box(0,.46,0,.47,.415,.14,'#ac4044','plain',.027);
    ring(0,.434,.085,.118,.023,brass);disc(0,.434,.082,.087,.036,cream);
    for(let j=0;j<10;j++)disc(.115*Math.sin(j*.565),.434+.115*Math.cos(j*.565),.107,.019,.01,ink);
    box(0,.683,.07,.464,.082,.13,ink,'plain',.016);
    for(const side of [-1,1])cyl(.219*side,.646,.07,.074,.107,.124,ink,'plain');
    part(new THREE.TorusGeometry(.112,.013,5,18,Math.PI),-.224,.398,.036,ink,'plain',[0,0,Math.PI]);
    cyl(-.337,.509,.036,.013,.013,.229,ink,'plain');
  }else if(item.id==='teddyshelf'){
    box(0,.305,0,.68,.049,.29);
    for(const side of [-1,1]){
      box(side*.243,.235,-.045,.052,.124,.153,darkWood);
      ball(side*.092,.702,0,.055,.055,.036,darkWood,'wood');
      ball(side*.049,.641,.113,.016,.018,.012,ink,'plain');
      ball(side*.092,.379,.062,.062,.051,.069,wood,'wood');
    }
    ball(0,.446,0,.118,.13,.084,wood,'wood');
    ball(0,.619,0,.139,.114,.121,wood,'wood');
    ball(0,.579,.11,.071,.041,.036,cream,'plain');
    ball(0,.589,.145,.024,.017,.012,ink,'plain');
  }else if(item.id==='brooms'){
    box(0,.052,.011,.342,.102,.235,darkWood);
    for(const side of [-1,1]){
      cyl(side*.108,.517,0,.017,.017,.659,wood,'wood',[0,0,-side*.135]);
      cyl(side*.076,.165,0,.035,.084,.211,side<0?fabric:cream,'fabric');
      cyl(side*.076,.218,0,.054,.058,.037,darkWood);
    }
  }else if(item.id==='tub'){
    for(const x of [-.231,.231])for(const z of [-.116,.116])ball(x,.061,z,.05,.061,.051,brass,'metal');
    const tub=new THREE.CylinderGeometry(.39,.316,.262,24);tub.scale(1,1,.59);part(tub,0,.227,0,cream,'plain');
    const lip=new THREE.TorusGeometry(.39,.029,6,28);lip.scale(1,.59,1);part(lip,0,.356,0,cream,'plain',[Math.PI/2,0,0]);
    ball(0,.341,0,.361,.043,.203,glass,'plain');
    part(new THREE.TorusGeometry(.067,.017,6,16,Math.PI),-.335,.458,0,brass,'metal');
    cyl(-.402,.4,0,.017,.017,.12,brass,'metal');
    for(let j=0;j<5;j++)ball(-.21+j*.039,.389,.078*Math.sin(4*j),.033,.03,.033,'#e9fdff','plain');
  }else if(item.id==='fire'){
    box(0,.073,0,.804,.136,.42,'#967c74');
    box(0,.358,-.135,.662,.45,.054,ink,'plain',0);
    for(const side of [-1,1])for(let j=0;j<5;j++){
      box(side*.303,.18+j*.093,0,.137,.09,.277,j%2?'#a96250':'#bd7958','plain',.006);
    }
    box(0,.618,0,.82,.071,.371,darkWood);
    for(const side of [-1,1])cyl(0,.178,.03,.041,.041,.37,darkWood,'wood',[.3,.42*side,Math.PI/2]);
    for(const side of [-1,0,1])ball(.082*side,.306,0,.06,.18-Math.abs(side)*.055,.057,
      side?'#ed652c':'#ffcc59','glow',[0,0,-side*.31]);
  }else if(item.id==='wardrobe'||item.id==='kitchen'){
    const tall=item.id==='wardrobe',h=tall?.847:.44;
    box(0,.071+h/2,0,.72,h,.343,darkWood);
    box(0,.083+h,0,.781,.054,.411,wood);
    for(const s of [-1,1]){
      box(s*.174,.071+h/2,.183,.327,h-.054,.034,wood);
      box(s*.174,.071+h/2,.206,.268,h-.123,.021,tall?'#c9965e':cream,'plain');
      ball(s*.058,.071+h/2,.228,.026,.025,.026,brass,'metal');
      box(s*.282,.052,0,.071,.104,.307,darkWood);
    }
    if(!tall){
      box(0,.684,-.161,.72,.313,.046,cream,'plain');
      for(const x of [-.177,.177])cyl(x,.563,.022,.127,.127,.021,ink,'plain');
      cyl(-.177,.624,.022,.096,.087,.11,fabric,'plain');
      cyl(-.177,.68,.022,.109,.109,.025,brass,'metal');
    }
  }else if(item.id==='tvset'||item.id==='retrotv'||item.id==='arcadecab'){
    const arcade=item.id==='arcadecab',y=arcade?.642:.312;
    if(arcade){
      box(0,.237,0,.56,.468,.433,ink,'plain');
      box(0,.439,.133,.631,.064,.382,fabric,'plain');
      cyl(-.162,.526,.255,.012,.012,.121,brass,'metal');
      ball(-.162,.586,.255,.046,.046,.046,'#da4743','plain');
      for(const x of [.07,.16])cyl(x,.488,.268,.034,.034,.04,brass,'metal');
    }else legs(.235,.102,.146);
    box(0,y,0,.681,.423,.297,item.id==='retrotv'?wood:ink);
    box(-.049,y,.149,.499,.354,.049,'#28273b','plain',.009);
    box(-.049,y,.173,.461,.304,.038,'#6494bb','glow',.007);
    for(const j of [-1,0,1])disc(.27,y+.095*j,.161,.031,.044,brass,'metal');
    for(const [x,h] of [[-.161,.134],[-.031,.082],[.068,.157]])box(x,y-.12+h/2,.199,.072,h,.02,'#385859','plain',0);
    disc(.072,y+.077,.204,.046,.015,'#f9ca62','glow');
  }else if(item.id==='console'||item.id==='goldenpad'){
    box(0,.07,0,.525,.14,.258,darkWood);
    box(0,.139,0,.461,.041,.198,brass,'metal');pad();
  }else if(item.id==='window'||item.id==='eclipsewindow'){
    box(0,.46,0,.587,.665,.059,ink,'plain');
    for(const s of [-1,0,1]){
      box(s*.282,.46,.05,.043,.692,.066,cream);
      box(0,.46+s*.326,.05,.629,.044,.066,cream);
    }
    disc(-.146,.621,.041,.081,.011,'#ffde9c','glow');
    for(let i=0;i<22;i++)disc(.244*Math.sin(i*2.399),.46+.293*Math.cos(i*1.886),.039,.009,.009,cream,'glow');
  }else if(item.id==='nightlight'||item.id==='moonlamp'){
    cyl(0,.063,0,.134,.179,.122,darkWood);
    ball(0,.316,0,.217,.217,.132,'#ffe5a6','glow');
    for(const s of [-1,1])ball(s*.068,.323,.124,.016,.023,.013,ink,'plain');
    part(new THREE.TorusGeometry(.039,.006,5,12,Math.PI),0,.296,.133,ink,'plain',[0,0,Math.PI]);
    if(item.id==='nightlight')for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      part(new THREE.ConeGeometry(.13,.183,10),.224*Math.sin(a),.316+.224*Math.cos(a),0,'#ffc36a','glow',[0,0,-a]);
    }
  }else if(item.id==='horse'){
    for(const z of [-.125,.125])part(new THREE.TorusGeometry(.643,.024,6,24,1.18),0,.68,z,darkWood,'wood',[0,0,Math.PI*1.5-.59]);
    for(const x of [-.16,.16])for(const z of [-.122,.122])cyl(x,.183,z,.042,.032,.24,wood);
    ball(0,.328,0,.287,.135,.175,wood,'wood');
    ball(.174,.462,0,.102,.207,.095,wood,'wood',[0,0,-.34]);
    ball(.281,.58,0,.151,.084,.079,wood,'wood',[0,0,-.18]);
    ball(-.011,.43,0,.157,.043,.145,fabric);
    ball(-.29,.266,0,.045,.158,.052,darkWood,'wood',[0,0,-.51]);
    for(const z of [-.067,.067])ball(.261,.604,z,.017,.019,.013,ink,'plain');
  }else if(/sofa|couch/.test(id)){
    legs(.30,.18,.13);box(0,.20,0,.78,.15,.50);
    cushion(0,.45,-.20,.76,.38,.14);cushion(-.19,.31,.035,.35,.13,.42);cushion(.19,.31,.035,.35,.13,.42);
    for(const x of [-.246,-.123,0,.123,.246])ball(x,.534,-.131,.014,.014,.01,cream,'fabric');
    for(const x of [-.36,.36])cushion(x,.37,.015,.12,.27,.49);
    cushion(-.21,.49,-.10,.19,.21,.10,cream,[0,0,-.18]);cushion(.22,.47,-.10,.17,.18,.10,BOOKS[(index+1)%5],[0,0,.17]);
  }else if(/bed/.test(id)){
    legs(.30,.20,.11);box(0,.15,0,.79,.12,.55);
    box(0,.33,-.245,.79,.43,.055,wood,'wood',.016);
    cushion(0,.25,.015,.73,.14,.49,cream);cushion(0,.325,.08,.73,.08,.32);
    cushion(0,.335,-.16,.37,.10,.15,cream);
    box(0,.37,-.025,.71,.012,.025,cream,'fabric',.002);
    for(const x of [-.343,.343]){
      cyl(x,.426,-.245,.027,.027,.325,darkWood);
      ball(x,.59,-.245,.041,.041,.041,brass,'metal');
    }
    for(const x of [-.25,-.125,0,.125,.25])for(const z of [.044,.162])
      box(x,.366,z,.038,.005,.038,cream,'fabric',0,[0,Math.PI/4,0]);
  }else if(/chair|seat|throne/.test(id)){
    legs(.17,.16,.23);box(0,.255,0,.47,.07,.43);
    cushion(0,.31,.015,.43,.09,.40);cushion(0,.51,-.17,.43,.38,.09);
    for(const x of [-.21,.21]){box(x,.35,0,.045,.17,.04);box(x,.435,.015,.065,.065,.37);}
  }else if(/beanbag|cushion|pillow/.test(id)){
    ball(0,.19,0,.34,.20,.29);ball(0,.32,-.10,.29,.28,.21);
    // An inset seat between the curved sides, with a pair of sewn buttons.
    ball(0,.335,.084,.253,.068,.178,cream,'fabric',[.18,0,0]);
    for(const x of [-.079,.079])ball(x,.399,.079,.016,.012,.016,fabric);
  }else if(/plant|flower|tree|fern|bonsai|cactus|herb/.test(id)){
    cyl(0,.135,0,.16,.115,.27,'#bf795a','plain');cyl(0,.255,0,.175,.175,.05,'#cd8967','plain');
    cyl(0,.284,0,.145,.145,.013,'#574130','plain');cyl(0,.49,0,.014,.02,.41,darkWood);
    // Tapered leaves radiate from the stem; varied size/direction creates a
    // planted silhouette and visible gaps instead of three green balls.
    for(let j=0;j<7;j++){
      const a=j*2.399,r=.14+(j%2)*.035,y=.40+j*.047;
      ball(Math.cos(a)*r,y,Math.sin(a)*r,.055,.18,.022,j%2?'#7eaa68':'#598d54','plain',[Math.sin(a)*.65,0,-Math.cos(a)*.65]);
    }
    ball(0,.77,0,.04,.12,.018,'#7eaa68','plain',[0,0,.10]);
  }else if(/lamp|light|lantern|candle/.test(id)){
    if(/candle/.test(id)){
      cyl(0,.035,0,.13,.15,.07,darkWood);cyl(0,.18,0,.06,.062,.24,cream,'plain');
      cyl(0,.068,0,.13,.11,.024,brass,'metal');
      for(const x of [-.025,.019])ball(x,.263,.052,.016,x<0?.049:.028,.016,'#f9eac2','plain');
      ball(0,.33,0,.025,.055,.025,'#fff0b5','glow');
    }else{
      cyl(0,.025,0,.14,.16,.05,'#5e625b','metal');cyl(0,.36,0,.014,.019,.65,'#766953','metal');
      // An open shade has a dark inner rim and a diffuser, not a solid cone.
      const shade=new THREE.CylinderGeometry(.12,.23,.27,20,1,true);
      part(shade,0,.77,0,cream,'plain');
      part(new THREE.TorusGeometry(.23,.009,5,20),0,.635,0,'#c9bca5','plain',[Math.PI/2,0,0]);
      cyl(0,.65,0,.207,.207,.014,'#fff0bd','glow');
      cyl(0,.918,0,.02,.02,.03,'#766953','metal');
      part(new THREE.TorusGeometry(.12,.008,5,20),0,.903,0,brass,'metal',[Math.PI/2,0,0]);
      cyl(0,.594,0,.054,.023,.071,brass,'metal');
      cyl(.124,.565,0,.004,.004,.15,brass,'metal');
      ball(.124,.486,0,.019,.023,.019,brass,'metal');
    }
  }else if(/rug|mat|carpet/.test(id)){
    box(0,.02,0,.85,.03,.65,fabric,'fabric',.006);
    // A woven border follows the rug, rather than a thick wooden panel on it.
    for(const x of [-.355,.355])box(x,.037,0,.018,.005,.53,cream,'fabric',0);
    for(const z of [-.265,.265])box(0,.037,z,.71,.005,.018,cream,'fabric',0);
    if(/rainbow/.test(id))for(let j=0;j<5;j++)box(-.25+j*.125,.038,0,.115,.004,.42,BOOKS[j],'fabric',0);
    for(const x of [-.435,.435])for(let j=0;j<9;j++)box(x,.021,-.25+j*.0625,.035,.01,.008,cream,'fabric',0);
  }else if(/shelf|book/.test(id)){
    box(0,.40,-.155,.74,.77,.035,darkWood);
    for(const x of [-.36,.36])box(x,.40,0,.055,.79,.35);
    for(const y of [.055,.40,.78])box(0,y,0,.77,.055,.35);
    books(.09);books(.43);
  }else if(/desk|table/.test(id)){
    legs(.30,.14,.43);box(0,.46,0,.76,.07,.43);box(0,.39,-.10,.64,.095,.19);
    box(0,.39,.006,.07,.014,.02,'#bba374','metal',.003);
    box(.19,.505,.04,.19,.012,.23,cream,'plain',.002);
    for(let j=0;j<5;j++)box(.19,.512,.06-j*.023,.136,.003,.007,'#7596ad','plain',0);
    cyl(-.195,.562,-.063,.058,.046,.131,brass,'metal');
    for(let j=-1;j<=1;j++)cyl(-.195+j*.021,.614,-.063,.009,.009,.185,BOOKS[j+1],'plain',[0,0,-j*.21]);
  }else if(/basket|chest/.test(id)){
    box(0,.18,0,.58,.34,.40,wood,'wood',.022);
    box(0,.345,0,.58,.045,.40,darkWood,'wood',.015);
    for(const x of [-.25,.25])box(x,.17,.207,.025,.28,.014,cream,'plain',.003);
    box(0,.275,.218,.07,.06,.018,'#c4a36a','metal',.005);
    if(/basket/.test(id)){
      ball(-.11,.43,.04,.10,.10,.085,fabric);ball(.10,.42,-.015,.10,.09,.08,BOOKS[(index+1)%5],'fabric');
      for(const y of [.10,.17,.24])box(0,y,.208,.51,.014,.009,darkWood,'wood',.002);
    }
  }else{
    framedDisplay(!item.hang);
  }
  let triangles=0;
  for(const [kind,list] of parts){
    const baked=list.map(({geometry,color})=>{const g=geometry.index?geometry.toNonIndexed():geometry; if(g!==geometry)geometry.dispose();return {g,color:new THREE.Color(color)};});
    const count=baked.reduce((sum,{g})=>sum+g.attributes.position.count,0);
    const positions=new Float32Array(count*3),normals=new Float32Array(count*3),colors=new Float32Array(count*3),uvs=new Float32Array(count*2);
    let offset=0;
    for(const {g,color} of baked){const n=g.attributes.position.count;positions.set(g.attributes.position.array,offset*3);normals.set(g.attributes.normal.array,offset*3);if(g.attributes.uv)uvs.set(g.attributes.uv.array,offset*2);
      for(let i=0;i<n;i++){colors[(offset+i)*3]=color.r;colors[(offset+i)*3+1]=color.g;colors[(offset+i)*3+2]=color.b;}offset+=n;g.dispose();}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
    geometry.computeBoundingBox();const centre=geometry.boundingBox.getCenter(new THREE.Vector3());geometry.translate(-centre.x,-centre.y,-centre.z);geometry.computeBoundingSphere();
    // Centre each batch on its geometry: wall-mounted pieces keep their
    // existing mounting-height behaviour in house-life.mjs.
    const material=new THREE.MeshStandardMaterial({vertexColors:true,...finishes[kind]});if(kind==='plain')material.side=THREE.DoubleSide;
    const mesh=new THREE.Mesh(geometry,material);mesh.name=root.name+' / '+kind;mesh.position.copy(centre);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);triangles+=count/3;
  }
  const inset=root.children.length>parts.size;
  root.userData.furnishing={meshes:root.children.length,triangles:triangles+(inset?2:0)};
  if(named){const label=labelSprite((item.emoji||'')+' '+(item.name||''));label.scale.set(.85,.16,1);label.position.y=1;root.add(label);}
  return root;
}
