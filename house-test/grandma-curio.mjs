import * as T from './vendor/three.module.min.js';
import {GRANDMA_SHIFT as S} from './grandma-layout.mjs';

// Cabinet clocking uses the house's original authored coordinates. The show
// face points across the wood/tile junction towards the kitchen, rather than
// south into dining. Keep the prop and its collision on this same datum.
export const GRANDMA_CURIO={x:13.36,z:36.06,floor:-.82,yaw:-Math.PI/2,width:.704,depth:.536,height:1.95};
const C=GRANDMA_CURIO;
export const grandmaCurioCollider={name:'Grandma Irish keepsakes cabinet',
 min:[C.x+S.x-C.depth/2,C.floor,C.z+S.z-C.width/2],max:[C.x+S.x+C.depth/2,C.floor+C.height,C.z+S.z+C.width/2]};
export const grandmaCurioWalkBoxes=boxes=>boxes.map(b=>b.name==='Glass-display cabinet silhouette'?grandmaCurioCollider:b);

// The v42 asset has its cabinet merged into material batches, not a single
// named mesh. Restrict removal to the exact legacy footprint plus the five
// narrow shelf/figure extensions. The same filter feeds rendering and guards.
const oldGroups=new Set([
 'Scene Collection / Dark walnut cabinet','Scene Collection / Grandma walnut plank 1',
 'Scene Collection / Grandma matte ceramic','Scene Collection / Grandma sea green ceramic',
 'Scene Collection / Grandma dusty lavender fabric','Scene Collection / Grandma warm brass'
]);
const oldMin=[13.073+S.x,-.824,35.816+S.z],oldMax=[13.578+S.x,.835,36.506+S.z];
export const isOldCurioGroup=name=>oldGroups.has(name);
export function isOldCurioTriangle(name,a,i){
 if(!isOldCurioGroup(name))return false;
 for(let j=0;j<18;j+=6)for(let k=0;k<3;k++)if(a[i+j+k]<oldMin[k]||a[i+j+k]>oldMax[k])return false;
 return true;
}

const PI=Math.PI, TAU=2*PI;
const walnut='#3e251f', molding='#502b20', edge='#6a4334', recess='#281d1a', deep='#302520',
 brass='#c4a26c', pale='#f2ead0', ivory='#f6f0de', green='#487e59', emerald='#2f6248',
 lightGreen='#94a66d', mint='#b2c2a2', amber='#c2a169', crystal='#ccd9cf', slate='#677a72', clay='#dac28e';
const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const latheCache=new Map();
const beadGeometry=new T.SphereGeometry(1,10,6);
function lathe(points,n=16){
 const key=points.join(',')+':'+n;
 if(!latheCache.has(key))latheCache.set(key,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n));
 return latheCache.get(key);
}
export function buildGrandmaCurio(K){
 const {setRoom,local,box,pad,drum,rod,surface,add}=K;
 const ball=(x,y,z,sx,sy,sz,c,cat='solid',rx=0,ry=0,rz=0)=>add(beadGeometry,x,y,z,c,cat,sx,sy,sz,rx,ry,rz);
 // One continuous sweep per rim or hand-shaped ornament: no capped
 // cylinders stacked per little edge. Six sides suit centimetre trim.
 const line=(coords,r,c,cat='solid')=>{
  const v=coords.map(p=>new T.Vector3(...p)),pts=[],ix=[],closed=v[0].distanceToSquared(v.at(-1))<1e-12,sides=6;
  for(let i=0;i<v.length;i++){
   const a=v[i===0&&closed?v.length-2:Math.max(i-1,0)],b=v[i===v.length-1&&closed?1:Math.min(i+1,v.length-1)],t=b.clone().sub(a).normalize(),
    u=new T.Vector3(Math.abs(t.y)<.90?0:1,Math.abs(t.y)<.90?1:0,0).cross(t).normalize(),w=t.clone().cross(u);
   for(let j=0;j<sides;j++){const a=TAU*j/sides;
    pts.push(v[i].clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(w,r*Math.sin(a)).toArray());
    if(i){const m=sides*(i-1)+j,n=sides*(i-1)+(j+1)%sides;ix.push(m,n,m+sides,n,n+sides,m+sides);}
   }
  }
  surface(pts,ix,c,cat);
 };
 setRoom('Irish keepsakes cabinet');
 local(C.x,0,C.z,C.yaw,()=>{
  // The original tour at 1:47 and 2:01 shows glass and keepsakes all the
  // way to the dark plinth, rather than a pair of solid lower doors.
  const bottom=.205, topGlass=1.674, glassMid=(bottom+topGlass)/2;
  for(const s of [-1,1])for(const t of [-1,1]){
   pad(s*.246,.062,t*.145,.083,.124,.086,.016,walnut,'solid');
   box(s*.246,.023,t*.145,.088,.030,.093,molding);
  }
  pad(0,.134,-.000,.673,.065,.490,.013,molding,'solid');
  pad(0,.176,-.012,.650,.048,.463,.014,molding,'solid');
  box(0,.208,-.003,.623,.020,.413,edge);
  box(0,.976,-.191,.627,1.530,.062,walnut);
  // A satin mirrored field gives useful contrasting silhouettes and a soft
  // highlight without a second real-time house render inside each cabinet.
  box(0,.960,-.155,.548,1.476,.012,'#939f91','glaze');
  surface([[-.270,.224,-.147],[-.187,.224,-.147],[-.038,1.680,-.147],[-.114,1.692,-.147]],[0,1,2,0,2,3],'#c8cdb9','glaze');
  surface([[.109,.224,-.146],[.137,.224,-.146],[.264,1.652,-.146],[.264,1.690,-.146]],[0,1,2,0,2,3],'#b7c6b3','glaze');
  for(const s of [-1,1]){
   box(s*.306,.960,-.175,.042,1.520,.083,walnut);
   box(s*.302,.955,.112,.043,1.557,.072,molding);
   box(s*.281,.955,.144,.019,1.498,.021,edge);
   box(s*.317,.960,-.028,.022,1.477,.299,'#a5bfab','glass');
   box(s*.307,.216,-.029,.039,.048,.330,molding);
   box(s*.307,1.701,-.029,.042,.042,.330,molding);
   for(let i=0;i<3;i++){const h=.306+i*.600;box(s*.300,h,.141,.040,.030,.073,walnut);drum(s*.300,h,.179,.011,.011,.036,brass,'metal',0,0,0,10);}
  }
  // Two slightly bowed glass doors open visually into the true shelf cavity.
  const front=x=>.205+.031*(1-(x/.317)**2);
  for(const s of [-1,1]){
   const u=s*.012,v=s*.281,pts=[],ix=[];
   for(let j=0;j<=9;j++){const x=u+j*(v-u)/9;pts.push([x,bottom,front(x)],[x,topGlass,front(x)]);
    if(j){const a=2*(j-1),b=a+2;ix.push(...(s>0?[a,b,b+1,a,b+1,a+1]:[a,b+1,b,a,a+1,b+1]));}}
   surface(pts,ix,'#d2e0d8','glass');
   for(const y of [bottom,1.684])line(curve(13,t=>{const x=.30*s*t;return [x,y,front(x)];}),.020,molding);
   box(s*.012,glassMid,front(.012)+.008,.024,topGlass-bottom,.033,molding);
   rod([s*.012,.236,front(.012)+.026],[s*.012,1.645,front(.012)+.026],.003,.003,edge,'solid',7);
   const x=s*.041;rod([x,1.031,.251],[x,1.136,.255],.010,.010,brass,'metal');
   for(const y of [1.032,1.135])rod([x,y,.224],[x,y,.255],.006,.006,brass,'metal',8);
   ball(x,.994,.240,.007,.010,.004,recess);
  }
  box(0,1.721,-.015,.622,.035,.409,walnut);
  pad(0,1.742,-.012,.696,.043,.498,.012,molding,'solid');
  pad(0,1.786,-.024,.672,.049,.457,.015,walnut,'solid');
  box(0,1.810,-.020,.644,.017,.446,edge);
  const top=x=>1.821+.100*Math.max(0,1-(x/.318)**2)**1.5,crest=[],tri=[];
  for(let j=0;j<=24;j++){const x=-.317+j*.634/24;crest.push([x,1.805,.193],[x,top(x),.193]);if(j){const a=2*(j-1),b=a+2;tri.push(a,b,b+1,a,b+1,a+1);}}
  surface(crest,tri,walnut,'solid');line(curve(24,t=>{const x=-.317+t*.634;return [x,top(x),.195];}),.010,molding);
  function leaves(x,y,z,k,c){
   // Three separately shaped copper/ceramic leaves and a tapering stem.
   for(const a of [0,-TAU/3,TAU/3]){const dx=Math.sin(a),dy=Math.cos(a),X=x+dx*k*.66,Y=y+dy*k*.66;
    for(const t of [-1,1]){const q=a+t*.36;ball(X+t*Math.cos(a)*k*.19,Y-t*Math.sin(a)*k*.19,z,k*.31,k*.39,k*.097,c,'glaze',0,0,-q);}
   }rod([x,y-k*.08,z],[x-k*.20,y-k*.92,z],k*.074,k*.039,c,'glaze',8);
  }
  leaves(0,1.857,.206,.025,brass);
  // Real glass shelf planes, dull green polished edge and four brass support
  // pins. Distinct, warm inserts on the front edge act as glass catchlights.
  for(const y of [.541,.814,1.086,1.357,1.690]){
   if(y<1.65){box(0,y,-.006,.567,.011,.317,'#c6dcca','glass');box(0,y,.153,.560,.012,.015,'#a8bea6','glaze');
    for(const s of [-1,1])for(const z of [-.121,.098])drum(s*.266,y-.013,z,.010,.010,.023,brass,'metal',0,0,0,9);}
   // A tiny recessed warm-lit strip and reflection below the cap; no new
   // light competing with the room's existing small-budget practical lamps.
   if(y>1.65){box(0,y,-.054,.494,.013,.038,'#f7dcb0','glaze');box(0,y-.009,-.048,.477,.006,.020,'#ffedc9','glaze');}
  }
  const ceramic=(x,y,z,c,p,N=18)=>add(lathe(p,N),x,y,z,c,'glaze');
  const faceDisc=(x,y,z,r,d,c,N=22)=>drum(x,y,z,r,r,d,c,'glaze',PI/2,0,0,N);
  const hoop=(x,y,z,r,rr,c,n=16)=>line(curve(n,t=>[x+r*Math.cos(t*TAU),y+r*Math.sin(t*TAU),z]),rr,c,'glaze');
  const horizontalRim=(x,y,z,r,rr,c,n=18)=>line(curve(n,t=>[x+r*Math.cos(t*TAU),y,z+r*Math.sin(t*TAU)]),rr,c,'glaze');
  function crock(x,y,z,sc,c,leaf){
   const p=[[0,0],[.035,0],[.048,.010],[.066,.046],[.072,.088],[.065,.119],[.051,.141],[.037,.161],[.038,.185],[.049,.193],[.049,.199],[.038,.200],[.033,.187],[.032,.158],[.045,.118],[.025,.034],[0,.025]];
   ceramic(x,y,z,c,p.map(([r,h])=>[r*sc,h*sc]));
   horizontalRim(x,y+.193*sc,z,.047*sc,.003*sc,brass,16);
   if(leaf)leaves(x,y+.095*sc,z+.071*sc,.033*sc,green);
   else for(let j=0;j<8;j++){const a=j*TAU/8;let dx=Math.cos(a),dz=Math.sin(a);
    rod([x+dx*.059*sc,y+.045*sc,z+dz*.059*sc],[x+dx*.061*sc,y+.112*sc,z+dz*.061*sc],.003*sc,.003*sc,pale,'glaze',6);}
  }
  function crystalCup(x,y,z,sc){
   ceramic(x,y,z,crystal,[[0,0],[.040,0],[.048,.007],[.040,.016],[.017,.023],[.014,.080],[.029,.085],[.046,.111],[.054,.170],[.052,.178],[.046,.177],[.045,.168],[.036,.124],[.019,.104],[0,.103]].map(([r,h])=>[r*sc,h*sc]),12);
   for(let i=0;i<8;i++){const a=i*TAU/8,b=a+.34;rod([x+.046*sc*Math.cos(a),y+.117*sc,z+.046*sc*Math.sin(a)],
    [x+.052*sc*Math.cos(b),y+.166*sc,z+.052*sc*Math.sin(b)],.0028*sc,.002*sc,i%2?slate:ivory,'glaze',6);}
  }
  function platter(x,y,z,R){
   for(const s of [-1,1])rod([x+s*R*.41,y-R+.005,z+.033],[x+s*R*.54,y-R-.002,z-.038],.005,.006,deep);
   faceDisc(x,y,z,R,.022,ivory,28);faceDisc(x,y,z+.013,R*.859,.009,'#e5e5d1',28);
   hoop(x,y,z+.019,R*.881,R*.025,emerald,24);hoop(x,y,z+.019,R*.771,R*.014,brass,24);
   leaves(x,y+.006,z+.022,R*.443,green);
   for(let i=0;i<10;i++){const a=TAU*i/10;ball(x+R*.64*Math.cos(a),y+R*.64*Math.sin(a),z+.018,R*.026,R*.026,.003,lightGreen,'glaze');}
  }
  function house(x,y,z,sc){local(x,y,z,.15,()=>{
   box(0,.040*sc,0,.153*sc,.076*sc,.100*sc,pale);
   for(const s of [-1,1]){box(s*.038*sc,.095*sc,0,.100*sc,.024*sc,.128*sc,'#bd9862','solid',0,0,-s*.45);
    box(s*.046*sc,.044*sc,.051*sc,.027*sc,.027*sc,.004,slate);box(s*.046*sc,.043*sc,.054*sc,.009*sc,.025*sc,.002,ivory);}
   box(0,.026*sc,.051*sc,.027*sc,.046*sc,.006,emerald);
   box(.040*sc,.132*sc,-.025*sc,.026*sc,.061*sc,.028*sc,clay);
   for(let i=0;i<8;i++){const x=(i-3.5)*.019*sc,y=.110*sc-Math.abs(i-3.5)*.008*sc;
    rod([x,y,-.056*sc],[x,y,.057*sc],.003*sc,.005*sc,'#d5ac6a','solid',7);}
  });}
  function harp(x,y,z){
   pad(x+.013,y+.007,z,.132,.014,.057,.005,walnut,'solid');
   line([[x-.049,y+.014,z],[x-.034,y+.039,z],[x+.005,y+.092,z],[x+.044,y+.168,z]],.009,amber,'metal');
   const stem=curve(16,t=>[x-.061+.028*t-.020*Math.sin(t*PI),y+.014+.164*t,z]);
   const arch=curve(16,t=>[x-.034+.084*t,y+.178+.017*Math.cos((t-.16)*PI*2)-.014*t,z]);
   line(stem,.007,brass,'metal');line(arch,.008,brass,'metal');
   ball(x+.048,y+.165,z,.009,.011,.010,brass,'metal');
   for(let i=0;i<9;i++){const k=.08+.091*i;const X=x-.034+.080*k;
    rod([X,y+.040+.100*k,z+.003],[X,y+.172+.017*Math.cos((k-.16)*PI*2)-.014*k,z+.003],.0017,.0017,i%3===0?amber:ivory,'metal',6);}
  }
  function bell(x,y,z){
   ceramic(x,y,z,ivory,[[.054,0],[.056,.008],[.049,.018],[.034,.036],[.029,.073],[.021,.086],[.013,.088],[.013,.104],[.020,.108],[.017,.120],[0,.120]],16);
   horizontalRim(x,y+.012,z,.052,.003,brass,16);leaves(x,y+.047,z+.037,.015,green);
  }
  function tea(x,y,z){
   ball(x,y+.057,z,.063,.053,.054,lightGreen,'glaze');drum(x,y+.023,z,.049,.046,.035,green,'glaze');
   drum(x,y+.104,z,.034,.044,.013,emerald,'glaze');ball(x,y+.119,z,.008,.012,.009,brass,'metal');
   // Distinct arched handle and tapering curved spout, not a solid ring.
   line(curve(14,t=>[x-.055-.048*Math.sin(t*PI),y+.104-.071*t,z]),.0055,green,'glaze');
   line([[x+.050,y+.055,z],[x+.076,y+.065,z],[x+.099,y+.102,z],[x+.111,y+.112,z]],.009,green,'glaze');
   for(let j=0;j<8;j++)ball(x+(j-3.5)*.011,y+.063,z+.052,.0025,.004,.0025,pale,'glaze');
  }
  // Keep the principal keepsakes near pet eye height, with high and low
  // pieces alternating. They are authored interpretations, not photo copies.
  crock(-.191,.550,-.035,.92,ivory,true);house(.070,.550,.010,1);bell(.206,.551,.079);
  crystalCup(-.182,.826,.065,.89);harp(-.004,.826,.048);tea(.164,.828,.035);
  platter(-.112,1.191,-.045,.096);crock(.103,1.096,-.057,1.03,ivory,true);bell(.201,1.094,.091);
  pad(-.19,1.373,.032,.164,.017,.081,.007,recess,'solid');
  // Small standing knotwork tile: outlined intertwined closed trajectories.
  pad(-.19,1.448,.031,.157,.136,.019,.009,emerald,'glaze',-.09);
  for(let i=0;i<3;i++){const angle=i*TAU/3;line(curve(22,t=>{const a=t*TAU,r=.034+.021*Math.cos(a*3);
   return [-.19+r*Math.cos(a+angle)+i*.001,1.448+r*Math.sin(a+angle),.044+.001*i];}),.0032,i===1?mint:pale,'glaze');}
  for(let j=0;j<2;j++)crystalCup(-.002+j*.098,1.368,.041,.80+j*.12);
  crock(.200,1.369,-.036,.72,slate,false);
  // Mixed rows of little objects, with shorter pieces in front. Silhouettes
  // are modeled after the tour's density and colors, not asserted identities.
  house(-.156,.218,-.029,1.08);crock(.014,.218,-.060,.96,emerald,false);
  faceDisc(.157,.311,-.040,.086,.015,ivory,18);faceDisc(.157,.311,-.028,.068,.010,lightGreen,16);
  bell(-.217,.219,.107);crystalCup(.039,.218,.103,.65);
  for(const [x,y,z,h,c] of [[-.035,.563,.105,.027,amber],[.060,.839,.104,.042,ivory],[-.217,1.128,.055,.067,slate],[.012,1.105,.103,.021,brass],[-.081,1.401,.106,.074,green],[.219,.248,.107,.058,pale]]){
   drum(x,y,z,.017,.026,h,c,'glaze',0,0,0,10);
   ball(x,y+h*.54,z,.015,.012,.015,c,'glaze');
  }
 });
}
