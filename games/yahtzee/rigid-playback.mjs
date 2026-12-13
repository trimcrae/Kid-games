import {focalLength} from "./room-assets.mjs?v=20261213-winter1";
import {stations as parked,trayDimensions,holdZ} from "./roll-physics.mjs?v=20261213-players1";
import {makeSprite,makeVector} from "./phone-dice.mjs?v=20261213-winter1";

let worker=null, mainSolver=null, pending=null, serial=0;
const workerURL=new URL("./physics-worker.js?v=20261213-players1",import.meta.url);
const vendorURL=new URL("./vendor/cannon-0.6.2.min.js",import.meta.url);
function mainThreadSolver(){
  if(!mainSolver)mainSolver=(async()=>{
    if(!window.CANNON){
      await new Promise((resolve,reject)=>{
        const tag=document.createElement("script");tag.src=vendorURL.href;
        tag.onload=resolve;tag.onerror=()=>reject(Error("The dice engine did not load."));
        document.head.append(tag);
      });
    }
    const {rollWithRetries}=await import("./roll-physics.mjs?v=20261213-players1");
    return (held,previous)=>rollWithRetries(window.CANNON,held,previous);
  })().catch(e=>{mainSolver=null;throw e;});
  return mainSolver;
}
function resetWorker(){worker?.terminate();worker=null;}
function getWorker(){
  if(worker)return worker;
  worker=new Worker(workerURL);
  worker.onmessage=({data})=>{
    const done=pending;pending=null;
    if(!done)return;
    clearTimeout(done.timer);
    if(data.roll)done.resolve(data.roll);
    else done.reject(Error(data.error||"Dice engine returned no roll."));
  };
  worker.onerror=()=>{
    const done=pending;pending=null;resetWorker();
    if(done){clearTimeout(done.timer);done.reject(Error("Dice worker unavailable."));}
  };
  return worker;
}
function workerThrow(held,previous){
  return new Promise((resolve,reject)=>{
    const job=++serial, w=getWorker();
    const timer=setTimeout(()=>{
      if(pending?.job!==job)return;
      pending=null;resetWorker();reject(Error("Dice worker took too long."));
    },4200);
    pending={job,timer,resolve,reject};w.postMessage({held:[...held],previous:[...previous]});
  });
}
let openingThrow=null,started=false;
export function prewarm(newGame=false){
  try{getWorker();}catch{return;}
  // Only the first roll of a new game has known inputs. Give the lobby a
  // frame to paint and leave low-core devices free to initialize WebGL.
  if(!newGame||!(navigator.hardwareConcurrency>=4))return;
  const prepare=()=>{
    if(started||openingThrow||document.hidden||document.getElementById("lobby")?.hidden)return;
    openingThrow=workerThrow(Array(5).fill(false),Array(5).fill(0));
    // A failed speculative job must never trigger main-thread work in the lobby.
    openingThrow.catch(()=>{openingThrow=null;});
  };
  requestAnimationFrame(()=>setTimeout(()=>{
    if(window.requestIdleCallback)window.requestIdleCallback(prepare);
    else prepare();
  },500));
}
// Number the five dice by their opening faces before playback. Each entire
// trajectory follows its die, including duplicate faces. No landing position,
// timing, or outcome changes. Later throws retain these identities.
export function openingOrder(values){
  return values.map((_,i)=>i).sort((a,b)=>values[a]-values[b]);
}
export function openingPlayback(roll){
  const order=openingOrder(roll.values);
  if(order.every((i,slot)=>i===slot))return roll;
  const poses=new Float32Array(roll.poses.length);
  for(let frame=0;frame<poses.length;frame+=35){
    for(let slot=0;slot<5;slot++){
      const from=frame+order[slot]*7;
      for(let n=0;n<7;n++)poses[frame+slot*7+n]=roll.poses[from+n];
    }
  }
  return {poses,values:order.map(i=>roll.values[i]),duration:roll.duration,impactTimes:roll.impactTimes};
}
export async function runDice(held,previous){
  started=true;
  const prepared=openingThrow;
  openingThrow=null;
  try{
    if(prepared){
      // Consume one simulation once. Only a real tap changes game state.
      const roll=await prepared;
      if(!held.some(Boolean))return roll;
    }
    return await workerThrow(held,previous);
  }catch{
    const roll=await mainThreadSolver();return roll(held,previous);
  }
}
const faces=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
const cubeOrder=[2,3,5,4,1,6]; // +z,+x,-z,-x,+y,-y in the game's coordinates
function makeCube(){
  const cube=document.createElement("span");cube.className="flying-cube";
  for(const face of cubeOrder){
    const side=document.createElement("span");side.className="tile";
    for(let i=1;i<=9;i++){
      const pip=document.createElement("i");
      if(faces[face-1].includes(i))pip.className="on";
      side.append(pip);
    }
    cube.append(side);
  }
  return cube;
}
function fallbackProjection(stage,x,y,z,qx,qy,qz,qw){
  const w=stage.clientWidth,h=stage.clientHeight;
  const projection=!!stage.dataset.still;
  const tilt=projection?Math.atan2(9.94,14.17):.70;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  const depth=(14.53-z)*c+(10.92-y)*s;
  const unit=projection?focalLength(w,h)/depth:w/14.5;
  let [a,b,d,e]=[qx,qy,qz,qw];
  // Multiply by a fixed view pitch before reflecting the CSS y axis.
  const cv=Math.cos(-tilt/2), sv=Math.sin(-tilt/2);
  [a,b,d,e]=[cv*a+sv*e,cv*b-sv*d,cv*d+sv*b,cv*e-sv*a];
  const m=[1-2*(b*b+d*d),-2*(a*b+d*e),2*(a*d-b*e),0,
    -2*(a*b-d*e),1-2*(a*a+d*d),-2*(b*d+a*e),0,
    2*(a*d+b*e),-2*(b*d-a*e),1-2*(a*a+b*b),0,0,0,0,1];
  const py=projection?h*.5+((10.92-y)*c-(14.53-z)*s)*unit:h*.54+(.67*z-.74*y)*unit;
  return [w*.5+x*unit,py,unit*trayDimensions.dieEdge,m];
}
export const playbackMs=roll=>Math.max(1850,Math.min(4550,roll.duration*915));
const faceNormals=[null,[0,1,0],[0,0,1],[1,0,0],[-1,0,0],[0,0,-1],[0,-1,0]];
const laneX=[-.08,.13,-.11,.08,-.10],laneZ=[-.15,.23,-.22,.33,-.08];
function restingPose(value,held,final,i){
  if(final&&!held)return final;
  const v=value||[2,5,3,6,4][i],n=faceNormals[v],w=Math.sqrt((1+n[1])*.5);
  const rot=w<.000001?[1,0,0,0]:[-n[2]/(2*w),0,n[0]/(2*w),w];
  const yaw=((i-2)*.083+(held?.13:0))*.5,a=Math.cos(yaw),b=Math.sin(yaw);
  const q=[a*rot[0]+b*rot[2],b*rot[3],a*rot[2]-b*rot[0],a*rot[3]];
  return [parked[i]+(held?0:laneX[i]),trayDimensions.dieEdge/2,held?holdZ:laneZ[i],...q];
}
// A held die's previous landing position can be occupied after rerolling.
// Return it to the nearest free felt position without changing face or score.
export function releasePose(values,held,final,seat){
  const prior=restingPose(values[seat],false,final?.[seat],seat);
  const occupied=values.flatMap((value,i)=>i===seat||held[i]?[]:[restingPose(value,false,final?.[i],i)]);
  // A face-up die fits a circumscribed disk of radius edge / sqrt(2).
  // A small safety margin covers bevels and near-flat settled orientations.
  const clearance=trayDimensions.dieEdge*1.52;
  const freeAt=(x,z)=>occupied.reduce((d,p)=>Math.min(d,Math.hypot(x-p[0],z-p[2])),Infinity);
  if(freeAt(prior[0],prior[2])>=clearance)return prior;
  let best=null,safe=false,dist=Infinity,bestClearance=-Infinity;
  for(let ix=-10;ix<=10;ix++)for(let iz=-4;iz<=4;iz++){
    const x=ix*.50,z=iz*.56,gap=freeAt(x,z),d=Math.hypot(x-prior[0],z-prior[2]);
    const clear=gap>=clearance;
    if((clear&&(!safe||d<dist))||(!clear&&!safe&&gap>bestClearance)){
      best=[x,trayDimensions.dieEdge/2,z,...prior.slice(3)];
      safe=clear;dist=d;bestClearance=gap;
    }
  }
  return best??prior;
}
const poseKey=(stage,tray,pose,finish)=>[stage.clientWidth,stage.clientHeight,Number(Boolean(tray)),stage.dataset.still??"",stage.dataset.skin??"amber",finish,...pose.map(v=>v.toFixed(4))].join(':');
const placement=([x,y,side],edge)=>"translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0) scale("+(side/edge).toFixed(4)+")";
function atlasCube(atlas){
  const die=document.createElement("span");die.className="flying-cube solid";
  die.style.setProperty("--atlas-tile",atlas.tile+"px");die.append(atlas.sprite);return die;
}
function setVectorPose(die,projected,finish,skin){
  const {svg,tile,edge}=makeVector(projected,finish,skin);
  const [x,y,side]=projected, diameter=side*tile/edge;
  die.replaceChildren(svg);
  die.className="flying-cube solid vector";
  Object.assign(die.style,{width:diameter+"px",height:diameter+"px",left:(x-diameter/2)+"px",top:(y-diameter/2)+"px",transform:"none"});
}
function shadowAt(toScreen,pose){
  const p=toScreen(pose[0],.02,pose[2],...pose.slice(3));
  return {transform:"translate3d("+p[0].toFixed(2)+"px,"+p[1].toFixed(2)+"px,0) scale("+(p[2]/38).toFixed(3)+")",opacity:Math.max(.29,1-(pose[1]-trayDimensions.dieEdge/2)*.38)};
}
export function renderPhoneRest({layer,stage,tray,values,held,final}){
  if(!stage.clientWidth||!stage.clientHeight)return;
  const toScreen=tray?.projectPose??((...p)=>fallbackProjection(stage,...p));
  stage.dataset.phoneDice="true";
  for(let i=0;i<5;i++){
    const previous=layer.querySelector('[data-seat="'+i+'"]');
    if(held[i]){previous?.remove();continue;}
    const p=restingPose(values[i],false,final?.[i],i),f=values[i]?"ivory":"idle",key=poseKey(stage,tray,p,f);
    if(previous?.dataset.poseKey===key)continue;
    const item=document.createElement('span');item.dataset.seat=String(i);item.dataset.poseKey=key;
    const projected=toScreen(...p),cast=shadowAt(toScreen,p),shade=document.createElement('span');shade.className="fly-shadow";
    shade.style.transform=cast.transform;shade.style.opacity=String(cast.opacity);
    const cube=document.createElement("span");setVectorPose(cube,projected,f,stage.dataset.skin);
    item.append(shade,cube);
    if(previous)previous.replaceWith(item);else layer.append(item);
  }
}
function transform(p){
  const [x,y,side,m]=p,scale=side/40;
  return "translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0) scale("+scale.toFixed(4)+") matrix3d("+m.map(v=>v.toFixed(5)).join(",")+")";
}
export async function animateCompositor({layer,stage,tray,plan,held,impact}){
  const count=plan.poses.length/35,duration=playbackMs(plan);
  // Compositor compatibility path: 24 orientation samples/s, with continuous
  // between-frame translation. Avoid making five needlessly large PNG sheets.
  const samples=Math.min(72,count,Math.ceil(duration/42)+1);
  const toScreen=tray?.projectPose??((...pose)=>fallbackProjection(stage,...pose));
  const skin=stage.dataset.skin;
  const tracks=[],decodes=[],landings=[],disposals=[],sprites=[];
  for(let index=0;index<5;index++){
    if(held[index])continue;
    layer.querySelector('[data-seat="'+index+'"]')?.remove();
    const set=document.createElement('span');set.dataset.seat=String(index);layer.append(set);
    const track=[],ground=[],poses=[];
    for(let i=0;i<samples;i++){
      const k=Math.round(i/(samples-1)*(count-1))*35+index*7;
      const pose=[...plan.poses.subarray(k,k+7)];
      poses.push(pose);track.push(toScreen(...pose));ground.push(shadowAt(toScreen,pose));
    }
    sprites.push(makeSprite(track,"ivory",skin).catch(()=>null).then(atlas=>{
    set.dataset.poseKey=poseKey(stage,tray,poses.at(-1),"ivory");
    if(atlas){
      const die=atlasCube(atlas);set.append(die);
      disposals.push(atlas.dispose);
      landings.push([die,track.at(-1)]);
      const decode=new Image();decode.src=atlas.url;
      if(decode.decode)decodes.push(decode.decode().catch(()=>{}));
      const frames=track.map((p,i)=>({offset:i/(samples-1),transform:placement(p,atlas.edge)}));
      tracks.push([die,"transform",frames]);
      tracks.push([atlas.sprite,"backgroundPosition",atlas.frames]);
    }else{
      const die=makeCube();set.append(die);
      landings.push([die,track.at(-1)]);
      tracks.push([die,"transform",track.map((p,i)=>({offset:i/(samples-1),transform:transform(p)}))]);
    }
    const shade=document.createElement("span");shade.className="fly-shadow";set.prepend(shade);
    tracks.unshift([shade,"transform",ground.map((appearance,i)=>({offset:i/(samples-1),...appearance}))]);
    }));
  }
  await Promise.all(sprites);
  if(decodes.length)await Promise.race([Promise.all(decodes),new Promise(r=>setTimeout(r,300))]);
  stage.dataset.presentation="compositor";stage.dataset.toss="full";
  stage.dataset.phoneDice="true";
  const impacts=plan.impactTimes.map(([time,...hit])=>setTimeout(()=>impact(...hit),Math.min(duration,time/plan.duration*duration)));
  const rule=document.createElement("style"),token="rigid"+Date.now().toString(36);
  const running=tracks.map(([el,property,frames],i)=>{
    if(!el.parentNode)layer.append(el);
    if(typeof el.animate==="function"){
      try{return el.animate(frames,{duration,easing:"linear",fill:"both"}).finished.catch(()=>{});}catch{}
    }
    const name=token+"_"+i, css=property==="backgroundPosition"?"background-position":property;
    rule.textContent+="@keyframes "+name+"{"+frames.map(k=>(k.offset*100).toFixed(4)+"%{"+css+":"+k[property]+(k.opacity!==undefined?";opacity:"+k.opacity:"")+"}").join("")+"}";
    el.style.animation=name+" "+duration+"ms "+(property==="backgroundPosition"?"steps(1,end)":"linear")+" both";
    return new Promise(resolve=>el.addEventListener("animationend",resolve,{once:true}));
  });
  if(rule.textContent)document.head.append(rule);
  let timeout;
  return Promise.race([Promise.all(running),new Promise(resolve=>{timeout=setTimeout(resolve,duration+130);})]).finally(()=>{
    clearTimeout(timeout);impacts.forEach(clearTimeout);rule.remove();
    for(const [el,property,frames] of tracks){
      const end=frames[frames.length-1];el.style[property]=end[property];
      if(end.opacity!==undefined)el.style.opacity=String(end.opacity);
      el.getAnimations?.().forEach(a=>a.cancel());el.style.animation="";
    }
    // Same cube wrapper and final projected pose; discard the sheets after playback.
    for(const [die,projected] of landings)setVectorPose(die,projected,"ivory",skin);
    disposals.forEach(dispose=>dispose());
  });
}
export function finalPoses(plan,held,previous){
  const last=plan.poses.length-35;
  return held.map((keep,i)=>keep?previous?.[i]??null:[...plan.poses.subarray(last+i*7,last+i*7+7)]);
}
