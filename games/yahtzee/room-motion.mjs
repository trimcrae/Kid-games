// A 1200 × 1000 coordinate system shares Blender's camera projection. Only
// the strip above the table repaints. The WebGL view can sleep between rolls.
const tau=2*Math.PI;
const {sin,cos}=Math;
const frac=n=>n-Math.floor(n);
const rooms={
  christmas:{paint:parlor,art:["firelight","walker","cat","reindeer","sleigh"]},
  walnut:{paint:library,art:["cat"]},
  pokemon:{paint:center,art:["blossom","swift"]},
  minecraft:{paint:workshop,art:["cow"]},
  cyberpunk:{paint:alley,art:["courier"]},
  tron:{paint:grid,art:["courier"]},
  hogwarts:{paint:hall,art:["owl"]}
};

// Keep the still room playable even on a slow connection or missing sprite.
function loadArt(names){
  const art={};
  for(const name of names){
    const image=new Image();
    image.decoding="async";
    image.fetchPriority=name==="firelight"?"auto":"low";
    image.src=new URL("art/rooms/"+name+".webp?v=20261213-living1",import.meta.url);
    image.decode().then(()=>{
      // Tint the passerby in the moonlight once, offscreen.
      const tint="#2039627a";
      if(name!=="walker"){art[name]=image;return;}
      const sprite=document.createElement("canvas");
      sprite.width=image.naturalWidth;sprite.height=image.naturalHeight;
      const ctx=sprite.getContext("2d");
      if(!ctx){art[name]=image;return;}
      ctx.drawImage(image,0,0);
      ctx.globalCompositeOperation="source-atop";
      ctx.fillStyle=tint;ctx.fillRect(0,0,sprite.width,sprite.height);
      art[name]=sprite;
    }).catch(()=>{});
  }
  return art;
}

export function roomMotion(stage,id,redraw){
  const room=rooms[id];
  if(!room)return;
  const layer=document.createElement("canvas");
  layer.className="room-motion";
  layer.dataset.room=id;
  layer.setAttribute("aria-hidden","true");
  const ctx=layer.getContext("2d");
  if(!ctx)return;
  stage.append(layer);
  const x=230,y=80,width=740,height=360;
  const view={ceiling:0,scale:1};
  // Keep the full-resolution still on large screens. Phones can decode
  // the fixed-camera background directly beneath the transparent 3D scene.
  let film,filmRequest,recording;
  if(id==="christmas"&&matchMedia("(pointer:coarse), (max-width:800px)").matches){
    const video=document.createElement("video");
    if(video.canPlayType('video/mp4; codecs="avc1.640020"')||video.canPlayType("video/mp4")){
      film=video;
      film.className="room-film";
      film.dataset.room=id;
      film.setAttribute("aria-hidden","true");
      film.muted=film.defaultMuted=film.playsInline=true;
      film.disablePictureInPicture=true;
      film.disableRemotePlayback=true;
      film.onplaying=()=>{if(active&&!film.paused)showFilm(true);};
      film.onerror=film.onwaiting=()=>showFilm(false);
      film.onpause=()=>{if(active&&film.paused)showFilm(false);};
      // WebKit can stall seeking back to zero on a looping MP4. Reopen
      // the same local bytes and let the canvas bridge the first frame.
      film.onended=()=>{
        showFilm(false);
        URL.revokeObjectURL(film.src);
        film.src=URL.createObjectURL(recording);
        if(active)playFilm();
      };
      stage.append(film);
    }
  }
  function resize(focal){
    if(!focal)return;
    const scale=focal*1.8/1200;
    view.scale=scale;
    if(id==="hogwarts"){
      // A wide camera can crop most of the vaulted ceiling. Project the
      // bottom of the header into the room once per resize, not per frame.
      const box=stage.getBoundingClientRect();
      const header=Math.max(0,game.getBoundingClientRect().top);
      view.ceiling=500+(header-box.top-box.height/2)/scale;
    }
    const px=n=>n*scale+"px";
    const bounds={
      left:"calc(50% - "+px(600-x)+")",top:"calc(50% - "+px(500-y)+")",
      width:px(width),height:px(height)
    };
    Object.assign(layer.style,bounds);
    if(film)Object.assign(film.style,bounds);
    const density=Math.min(1.5,scale*(devicePixelRatio||1));
    if(layer.width!==Math.round(width*density)||layer.height!==Math.round(height*density)){
      layer.width=Math.round(width*density);layer.height=Math.round(height*density);
      ctx.setTransform(layer.width/width,0,0,layer.height/height,0,0);
      ctx.translate(-x,-y);
    }
  }

  const game=document.getElementById("game"),rolling=document.getElementById("rolling");
  let art,frame,last,seconds=0,revision=0,active=false,recorded=false;
  function paint(now){
    // Use elapsed time and the browser's refresh clock. Chaining a timeout
    // to rAF could cost a second frame on 30 Hz phone displays.
    frame=requestAnimationFrame(paint);
    if(last!==undefined){
      if(now-last<(stage.dataset.toss?64:31))return;
      seconds+=(now-last)/1000;
    }
    last=now;
    ctx.clearRect(x,y,width,height);
    ctx.save();
    room.paint(ctx,seconds,art,view);
    revision++;
    ctx.restore();
  }
  function showFilm(ready){
    if(recorded===ready)return;
    recorded=ready;
    film.style.opacity=ready?"1":"0";
    layer.style.opacity=ready?"0":"1";
    cancelAnimationFrame(frame);
    if(!ready&&active){
      seconds=film.currentTime;
      last=undefined;
      paint(performance.now());
    }
    redraw?.();
  }
  function stop(){
    active=false;
    cancelAnimationFrame(frame);last=undefined;
    film?.pause();
  }
  async function playFilm(){
    if(filmRequest)return;
    try{
      if(!film.src){
        // WebKit rejects a cached HTTP 200 for a byte-range video request.
        // Fetch once and let the decoder seek and loop within the local file.
        filmRequest=new AbortController();
        const url=new URL("art/rooms/parlor-loop.mp4?v=20261213-cat1",import.meta.url);
        const response=await fetch(url,{signal:filmRequest.signal});
        if(response.status!==200)return;
        recording=await response.blob();
        if(filmRequest.signal.aborted)return;
        film.src=URL.createObjectURL(recording);
      }
      if(active)await film.play();
    }catch{
      if(active&&film.paused)showFilm(false);
    }finally{filmRequest=null;}
  }
  function refresh(){
    if(document.hidden||rolling.hidden||game.hidden||document.querySelector("dialog[open]"))return stop();
    if(active)return;
    active=true;
    art??=loadArt(room.art);
    if(!recorded)frame=requestAnimationFrame(paint);
    if(film)playFilm();
  }
  const observer=new MutationObserver(refresh);
  for(const dialog of document.querySelectorAll("dialog"))
    observer.observe(dialog,{attributes:true,attributeFilter:["open"]});
  for(const panel of [game,rolling])
    observer.observe(panel,{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("visibilitychange",refresh);
  window.addEventListener("pagehide",stop);
  window.addEventListener("pageshow",refresh);
  refresh();
  // Texture coordinates use a bottom-left origin, unlike the 2D drawing.
  return {resize,layer,uv:[x/1200,1-(y+height)/1000,width/1200,height/1000],
    get revision(){return revision;},
    get recorded(){return recorded;},
    dispose(){
      stop();observer.disconnect();layer.remove();
      if(film){
        filmRequest?.abort();
        film.onended=film.onplaying=film.onerror=film.onwaiting=film.onpause=null;
        if(film.src)URL.revokeObjectURL(film.src);
        film.removeAttribute("src");film.load();film.remove();
      }
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("pagehide",stop);
      window.removeEventListener("pageshow",refresh);
    }
  };
}

// Helpers for small light pools, masks and the Blender walk cycles.
function glow(ctx,x,y,r,alpha,color="#ffd274"){
  if(alpha<.01)return;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.35,color+"75");g.addColorStop(1,color+"00");
  ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  ctx.globalAlpha=1;
}
function spot(ctx,x,y,rx,ry,color,angle=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);ctx.fill();
}
function mask(ctx,outline,frames){
  ctx.save();
  ctx.clip(new Path2D(outline));
  if(frames)ctx.clip(new Path2D("M0 0H1200V500H0Z"+frames),"evenodd");
}

// The pose sheets have four columns and four rows. Place the origin at
// the center of a flying character or at the floor for a grounded one.
function pose(ctx,sprite,phase,x,y,width,anchor=.5){
  const f=Math.floor(frac(phase)*16);
  const w=sprite.width/4,h=sprite.height/4,height=width*h/w;
  ctx.drawImage(sprite,f%4*w,Math.floor(f/4)*h,w,h,x-width/2,y-height*anchor,width,height);
}

// Distances in the Blender pose sheets. Match horizontal travel to the
// planted feet over a full 16-frame walking cycle.
const person={stride:120,seconds:1.05,height:150,baseline:163,shadow:.29};
const cat={stride:106.67,seconds:.78,height:110,baseline:117,shadow:.48};
const cow={stride:96,seconds:1.21,height:150,baseline:163,shadow:.63};
function walk(ctx,sprite,t,{start,period,left,right,ground,height,gait=person,reflection=false}){
  if(!sprite||t<start)return;
  const pass=(t-start)/period;
  const direction=Math.floor(pass)%2?-1:1;
  const cycles=frac(pass)*period/gait.seconds;
  const scale=height/gait.height;
  const travel=cycles*gait.stride*scale;
  if(travel>right-left)return;
  const x=direction===1?left+travel:right-travel;
  ctx.save();ctx.translate(x,ground);
  spot(ctx,0,0,height*gait.shadow,height*.058,"#130c254a");
  ctx.scale(direction*scale,scale);
  const draw=()=>pose(ctx,sprite,cycles,0,0,sprite.width/4,gait.baseline/(sprite.height/4));
  if(reflection){
    ctx.save();ctx.scale(1,-.54);ctx.globalAlpha=.28;draw();ctx.restore();
  }
  draw();ctx.restore();
}

const parlorGlass="M773 195H925L892 371Q851 359 819 359Q807 359 806 371L804 383H732L721 334Q719 305 743 257Z";
const parlorFrames="M766 190L742 387H746L770 190Z M828 190L793 387H798L832 190Z M885 190L846 366H850L889 190Z";
// The cat passes behind the curved leather arm and its round studded end.
// Follow the table lip back to the baubles on the lowest tree branch.
const parlorFloor="M484 390H802C793 401 783 412 769 423C765 425.5 762.5 430 764 437.4"
  +"H495Q494 435 490 434L489 428L496 426C504 426 506 420 498 418"
  +"L493 410L486 403Q489 398 484 390Z";

// Attach the reins at each breastplate as the team crosses the moon.
function sleighRide(ctx,t,{sleigh,reindeer}){
  if(!sleigh||!reindeer||t<18)return;
  const elapsed=(t-18)%79;
  if(elapsed>8)return;
  ctx.save();
  const x=1042-elapsed*48;
  const y=239+6*sin(elapsed*.89);
  ctx.translate(x,y);
  ctx.scale(-1,1);
  ctx.rotate(.065*cos(elapsed*.89));
  for(let j=0;j<32;j++){
    const p=frac(j*.618+elapsed*.81);
    const sx=-19-p*58,sy=9+sin(j*2.21+p*5)*(2+8*p);
    ctx.globalAlpha=(1-p)*.94;
    spot(ctx,sx,sy,.8+.45*cos(j),.96,"#ffec93");
  }
  ctx.globalAlpha=1;
  const a=1.9*sin(elapsed*7),b=2.4*sin(elapsed*7+1.1)-2;
  ctx.strokeStyle="#6b3523";ctx.lineWidth=1.1;ctx.beginPath();
  ctx.moveTo(19,-.3);ctx.quadraticCurveTo(36,9,53,a);ctx.quadraticCurveTo(73,4,95,b);ctx.stroke();
  pose(ctx,reindeer,elapsed/.86,53,a,48,89/160);
  pose(ctx,reindeer,elapsed/.86+.18,95,b,48,89/160);
  const h=54*sleigh.height/sleigh.width;
  ctx.drawImage(sleigh,-27,-h*.56,54,h);
  glow(ctx,-21,8,9,.6,"#ffcd50");
  ctx.restore();
}

// The phone recording and the live canvas share a 32-second cycle. Use
// whole numbers of revolutions so snow and fire match across the join.
export function parlor(ctx,t,art,{scale}){
  t%=32;
  const phase=t/32,angle=phase*tau;
  // Keep the nearest flakes and embers legible at phone projection sizes.
  const detail=Math.min(1.5,Math.max(1,1/scale));
  // The village is behind the glass. Snow drifts past the distant walker
  // in three depth ranges, occluded by the curtain, chair and window bars.
  mask(ctx,parlorGlass,parlorFrames);
  sleighRide(ctx,t,art);
  walk(ctx,art.walker,t,{start:1.1,period:31,left:701,right:846,ground:379,height:30});
  const breeze=.035*sin(angle*4)+.018*sin(angle*7);
  for(let i=0;i<145;i++){
    const depth=i%3;
    // Independent starting phases prevent diagonal bands of snow at entry.
    const p=frac(.754878*i+phase*(5+3*depth+Math.round(sin(i))));
    const drift=breeze*(.55+.35*depth)+.031*sin(angle*5+i*3.1+5*p);
    const x=711+frac(.56984*i+.147*p+drift)*224;
    const y=191+198*p;
    if(Math.abs(y-269)<2.8||Math.abs(y-331)<2.6)continue;
    const r=(.62+.46*depth)*detail;
    ctx.globalAlpha=.55+.14*depth+.1*sin(i+angle*5);
    spot(ctx,x,y,r,r*1.18,"#f2faff");
    if(depth===2)spot(ctx,x,y,2.35*detail,2.5*detail,"#e1f1ff45");
  }
  ctx.restore();

  if(art.firelight){
    const f=Math.floor(t*30+.00001)%64;
    ctx.drawImage(art.firelight,f%8*208,Math.floor(f/8)*136,208,136,548,354,104,68);
  }
  const flicker=.23*sin(angle*52)+.16*cos(angle*39)+.1*sin(angle*107);
  glow(ctx,600,398,88,.18+.32*flicker,"#ff8b2f");
  for(let j=0;j<16;j++){
    const p=frac(j*.435+phase*(20+3*(j%6)));
    const x=600+sin(j*6.71)*34+sin(j+p*7)*3;
    ctx.globalAlpha=.88*sin(Math.PI*p);
    spot(ctx,x,414-p*(38+12*cos(j)),.66*detail,1.44*detail,"#fff3b7");
  }
  ctx.globalAlpha=1;
  // Incandescent points on the garland, pine boughs, star and mantel.
  const bulbs=[[375,210],[373,235],[392,252],[367,269],[414,287],[359,303],[428,317],
    [376,327],[400,336],[347,351],[449,364],[401,374],[367,393],[476,403],[441,424],
    [566,220],[555,246],[567,274],[625,277],[643,250],[626,218],[512,330],[561,331],[645,331],[695,328]];
  bulbs.forEach(([x,y],i)=>{
    const peak=Math.max(0,sin(angle*(6+i%3*3)+i*4.62))**6;
    glow(ctx,x,y,i?11*detail:23,.72*peak,"#fff1ae");
  });
  for(const x of [516,526,536,664,674,684])
    glow(ctx,x,x===526||x===674?286:298,14,.35+.22*sin(angle*41+x), "#ffca62");
  mask(ctx,parlorFloor);
  walk(ctx,art.cat,t,{start:10,period:39,left:439,right:854,ground:435,height:37,gait:cat});
  ctx.restore();
}

function library(ctx,t,art){
  // Moonlit lake, with a narrow reflected path widening toward the sill.
  mask(ctx,"M481 378V338C486 254 713 254 719 338V378Z",
    "M502 285L511 382H514L505 285Z M550 268L555 383H558L553 268Z M598 260H602V383H598Z M647 268L643 383H646L650 268Z M694 285L686 382H689L697 285Z");
  for(let i=0;i<18;i++){
    const x=531+frac(.618*i)*142,y=281+34*frac(.27*i);
    const a=Math.max(0,sin(i*3.9+t*(.95+.13*(i%5))))**4;
    glow(ctx,x,y,4.6,.76*a,"#edf7ff");
  }
  glow(ctx,627,301,33,.17+.08*sin(t*.62),"#bfdfff");
  const streak=t%23;
  if(streak<1.35){
    const x=523+streak*132,y=285+streak*29;
    const g=ctx.createLinearGradient(x-42,y-9,x,y);
    g.addColorStop(0,"#bbdeff00");g.addColorStop(1,"#f4fbff");
    ctx.strokeStyle=g;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(x-42,y-9);ctx.lineTo(x,y);ctx.stroke();
    glow(ctx,x,y,6,.9,"#ecfbff");
  }
  for(let i=0;i<48;i++){
    const p=frac(.618*i+t*.18);
    const x=622+(sin(i*8.17)*.65+.3*sin(i*4.7))*(14+28*p)+3*sin(i+t*.7);
    const y=361+16*p;
    ctx.globalAlpha=sin(p*Math.PI)*(.5+.44*sin(t*2.1+i*3));
    spot(ctx,x,y,2.5+p*3,.68,"#c0ecff");
  }
  ctx.restore();
  mask(ctx,"M475 330H725L716 395H484Z");
  walk(ctx,art.cat,t,{start:2,period:26,left:437,right:763,ground:388,height:38,gait:cat});
  ctx.restore();
}

function center(ctx,t,art){
  // Behind the two banks of glass, petals flutter edge-on in the breeze.
  mask(ctx,"M258 202H451L472 375H462L452 345L440 365L421 341L426 364L404 377H324Z M749 202H942L876 377H796L774 364L779 341L760 365L748 345L738 375H728Z",
    "M295 198L338 383H341L298 198Z M381 198L413 383H416L384 198Z M816 198L784 383H787L819 198Z M902 198L859 383H862L905 198Z");
  // Cross the two windows in opposite directions. Ease into each hop
  // while the feet are airborne and hold position on the landing frames.
  const visit=t%21;
  ctx.save();ctx.translate(600,0);ctx.scale(Math.floor(t/21)%2?-1:1,1);ctx.translate(-600,0);
  if(art.blossom){
    const cycles=visit/.74,p=frac(cycles);
    const leap=Math.max(0,Math.min(1,(p-.125)/.69));
    const x=258+58*(Math.floor(cycles)+leap*leap*(3-2*leap));
    if(x<940){
      ctx.globalAlpha=1-.64*sin(Math.PI*leap);
      spot(ctx,x,376,17,2.7,"#283e463d");
      ctx.globalAlpha=1;
      pose(ctx,art.blossom,p,x,376,72,.90);
    }
  }
  if(art.swift&&visit<12){
    ctx.translate(950-visit*61,271+13*sin(visit*2.6)+6*cos(visit*.84));
    ctx.scale(-1,1);
    pose(ctx,art.swift,visit/.48,0,0,71);
  }
  ctx.restore();
  for(let i=0;i<59;i++){
    const p=frac(i*.618+t*(.11+.016*(i%5)));
    const x=(i%2?695:240)+255*frac(i*.367+p*.36+.062*sin(p*7+i));
    const y=200+p*186;
    if(Math.abs(y-231)<3)continue;
    const size=2.5+1.15*sin(i*2.3);
    spot(ctx,x,y,size,.4+.47*size*Math.abs(sin(i+t*2)),i%3?"#e989a5b5":"#fff0f2e8",sin(t+i)*1.4);
  }
  ctx.restore();
  for(let i=-2;i<=2;i++){
    const p=Math.max(0,cos(t*2-i*.88))**5;
    glow(ctx,600+9*i,372,7,.7*p,i?"#64ebff":"#ff899d");
  }
}

function workshop(ctx,t,art){
  // Square leaves outside, separate flecks of rising cinder by the furnace.
  mask(ctx,"M489 183H711L699 324H501Z","M597 180H603V330H597Z");
  ctx.clip(new Path2D("M480 180H720V257H480Z M480 264H720V330H480Z"));
  walk(ctx,art.cow,t,{start:.4,period:16,left:424,right:776,ground:302,height:87,gait:cow});
  for(let j=0;j<26;j++){
    const p=frac(.385*j+t*(.106+.017*(j%5)));
    const x=478+frac(.618*j+p*.21+.03*sin(t+j+7*p))*244;
    const y=179+p*150;
    if(Math.abs(y-261)<5)continue;
    ctx.fillStyle=["#6a8c3bcc","#edd065cf","#b0cd57cd"][j%3];
    ctx.fillRect(Math.round(x),Math.round(y),1+4*Math.abs(sin(t*2+j)),j%2?3:5);
  }
  ctx.restore();
  for(const x of [406,794])
    glow(ctx,x,332,58,.24+.11*sin(t*3+x)+.08*cos(t*6.8+x),"#ffdc8f");
  for(let j=0;j<17;j++){
    const p=frac(.618*j+t*(.38+.052*(j%6)));
    const x=379+sin(j*2.86)*15+sin(t+j+p*8)*5;
    const y=436-82*p;
    glow(ctx,x,y,8,.55*sin(p*Math.PI),"#ffba41");
    ctx.fillStyle="#ffed9a";ctx.globalAlpha=sin(p*Math.PI);
    ctx.fillRect(x-1,y-1,2.6,2.6);ctx.globalAlpha=1;
  }
}

function alley(ctx,t,art){
  // A passerby and a dim, foreshortened reflection behind the neon signs.
  mask(ctx,"M438 233H762L746 370L738 411H462L454 370Z",
    "M480 243H489L492 385H484Z M711 243H720L716 385H708Z");
  walk(ctx,art.courier,t,{start:.6,period:18,left:391,right:809,ground:358,height:87,reflection:true});
  ctx.restore();
  for(let i=0;i<185;i++){
    const depth=i%3,p=frac(i*.679+t*(.8+.3*depth));
    const x=380+frac(i*.381966)*470-p*29,y=80+p*345;
    ctx.globalAlpha=.42*Math.min(1,p*6,(1-p)*8);
    ctx.strokeStyle=x<600?"#adf2ff":"#ffc9f8";
    ctx.lineWidth=.68+.26*depth;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-1,y+7+3*depth);ctx.stroke();
  }
  for(let j=0;j<23;j++){
    const p=frac(j*.64+t*(.94+.08*(j%5)));
    const x=466+frac(.382*j)*268,y=312+frac(.619*j)*119;
    ctx.globalAlpha=(1-p)*.51;
    ctx.beginPath();ctx.ellipse(x,y,1+9*p,.5+2.4*p,0,0,tau);
    ctx.strokeStyle=j%2?"#ef9cff":"#85ddff";ctx.stroke();
  }
  ctx.globalAlpha=1;
  for(let j=0;j<3;j++){
    const pulse=Math.max(0,sin(t*3.3-j*1.34))**3;
    glow(ctx,811-4*j,272+j*27,37,pulse*.64,"#ff376d");
    glow(ctx,692-j*3,391+j*9,20,pulse*.25,"#ff429c");
  }
  glow(ctx,392,299,63,.16+.11*sin(t*1.55),"#32e7ff");
}

function grid(ctx,t,art){
  // Scanning lights follow the ring. Clip the distant air traffic to its
  // aperture and keep the light traces on the skyline side of the glass.
  mask(ctx,"M495 245A105 105 0 1 1 705 245L685 269H515Z");
  for(let j=0;j<3;j++){
    const p=frac(t*(.12+.038*j)+.37*j);
    const x=600+(j===1?-1:1)*(p-.5)*391,y=193+25*j+p*12;
    const shade=j===1?"#fac8a1":"#a9faff";
    ctx.save();ctx.translate(x,y);if(j===1)ctx.scale(-1,1);
    const g=ctx.createLinearGradient(-42,0,0,0);
    g.addColorStop(0,shade+"00");g.addColorStop(1,shade);
    ctx.fillStyle=g;ctx.fillRect(-42,-.55,40,1.1);
    spot(ctx,0,0,4.8,1.4,"#2b426c");glow(ctx,-3,0,7,.92,shade);
    ctx.restore();
  }
  ctx.restore();
  for(let j=0;j<3;j++){
    const a=t*.68+j*tau/3;
    const x=600+140*cos(a),y=256+142*sin(a);
    if(y>120)glow(ctx,x,y,32,.64,j===2?"#ffbd86":"#77f7ff");
  }
  for(const side of [-1,1]){
    const p=frac(.29*t);
    glow(ctx,600+side*(210-37*p),112+290*p,22,.75*sin(Math.PI*p),"#28dfff");
  }
  mask(ctx,"M439 317H761L750 437H450Z");
  walk(ctx,art.courier,t,{start:1.4,period:23,left:397,right:803,ground:425,height:82,reflection:true});
  ctx.restore();
}

function hall(ctx,t,art,{ceiling}){
  const flames=[[373,154],[470,173],[543,189],[598,141],[655,189],[739,188],[823,160],
    [322,188],[358,191],[798,181],[887,175],[355,300],[466,301],[734,301],[845,300],[454,335],[746,335]];
  flames.forEach(([x,y],j)=>{
    const a=.4+.19*sin(t*7.5+j)+.16*cos(t*4.1-j);
    glow(ctx,x,y,19,a,"#ffae43");
    spot(ctx,x+.58*sin(t*7+j),y,1.2,3.5+1.6*a,"#fff5c7cb",.11*sin(t*9+j));
  });
  for(let i=0;i<42;i++){
    const p=frac(.618*i+t*(.065+.012*(i%4)));
    const x=315+frac(.382*i)*570+17*sin(t*.58+i+6*p),y=421-p*315;
    ctx.globalAlpha=.8*sin(p*Math.PI);
    spot(ctx,x,y,1.18,1.18,"#ffe6ae");
  }
  ctx.globalAlpha=1;
  if(!art.owl)return;
  // A short crossing between the side pillars, with a glide over the aisle.
  const pass=(t-1.7)/21;
  if(pass<0)return;
  const elapsed=frac(pass)*21;
  if(elapsed>5)return;
  const sign=Math.floor(pass)%2?-1:1;
  const x=600+sign*(elapsed-2.5)*145;
  // Ease into shadow at the sides. A fixed pillar mask would slice through
  // the wings when the owl flies lower, in front of the banquet tables.
  const light=Math.min(1,(300-Math.abs(x-600))/50);
  if(light<=0)return;
  // Leave room for the raised wings. Flatten the arc on shorter views so
  // the lowest wingbeat stays above the table, preserving the phone path.
  const start=Math.max(191,Math.min(350,ceiling+48));
  const arc=Math.min(1,(380-start)/65);
  const y=start+arc*(55*sin(elapsed*.64)-10*sin(elapsed*1.34));
  // Glide on extended wings, then take two quick beats to gain height.
  const beat=elapsed/.63;
  const phase=beat<2.3125?beat:beat<3.8125?2.3125:beat-1.5;
  ctx.save();
  ctx.globalAlpha=light*light*(3-2*light);
  ctx.translate(x,y);ctx.scale(sign,1);
  pose(ctx,art.owl,phase,0,0,73);
  ctx.restore();
}
