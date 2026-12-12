import {makeSprite} from "./phone-dice.mjs?v=20261212-rigid2";

let worker=null, mainSolver=null, pending=null, serial=0;
const workerURL=new URL("./physics-worker.js?v=20261212-rigid2",import.meta.url);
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
    const {rollWithRetries}=await import("./roll-physics.mjs?v=20261212-rigid2");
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
export function prewarm(){try{getWorker();}catch{}}
export async function runDice(held,previous){
  try{
    return await new Promise((resolve,reject)=>{
      const job=++serial, w=getWorker();
      const timer=setTimeout(()=>{
        if(pending?.job!==job)return;
        pending=null;resetWorker();reject(Error("Dice worker took too long."));
      },4200);
      pending={job,timer,resolve,reject};w.postMessage({held:[...held],previous:[...previous]});
    });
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
  const unit=w/13.0,c=.78,s=.626;
  let [a,b,d,e]=[qx,qy,qz,qw];
  // Multiply by a fixed view pitch before reflecting the CSS y axis.
  const cv=Math.cos(-.35), sv=Math.sin(-.35);
  [a,b,d,e]=[cv*a+sv*e,cv*b-sv*d,cv*d+sv*b,cv*e-sv*a];
  const m=[1-2*(b*b+d*d),-2*(a*b+d*e),2*(a*d-b*e),0,
    -2*(a*b-d*e),1-2*(a*a+d*d),-2*(b*d+a*e),0,
    2*(a*d+b*e),-2*(b*d-a*e),1-2*(a*a+b*b),0,0,0,0,1];
  return [w*.5+x*unit,h*.57+(s*z-c*y)*unit,unit*1.14,m];
}
export const playbackMs=roll=>Math.max(1650,Math.min(4100,roll.duration*785));
function transform(p){
  const [x,y,side,m]=p,scale=side/40;
  return "translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0) scale("+scale.toFixed(4)+") matrix3d("+m.map(v=>v.toFixed(5)).join(",")+")";
}
export async function animateCompositor({layer,stage,tray,plan,held,impact}){
  const count=plan.poses.length/35, samples=Math.min(97,count), duration=playbackMs(plan);
  const toScreen=tray?.projectPose??((...pose)=>fallbackProjection(stage,...pose));
  const tracks=[],decodes=[],retire=[];
  for(let index=0;index<5;index++){
    if(held[index])continue;
    layer.querySelector('[data-seat="'+index+'"]')?.remove();
    const set=document.createElement('span');set.dataset.seat=String(index);layer.append(set);
    retire.push(set);
    const track=[],ground=[];
    for(let i=0;i<samples;i++){
      const k=Math.round(i/(samples-1)*(count-1))*35+index*7;
      const pose=[...plan.poses.subarray(k,k+7)];
      track.push(toScreen(...pose));
      const p=toScreen(pose[0],.02,pose[2],...pose.slice(3));
      ground.push([p[0],p[1],Math.max(.36,1-(pose[1]-.57)*.35),p[2]/38]);
    }
    let atlas=null;
    try{atlas=makeSprite(track);}catch{}
    if(atlas){
      const die=document.createElement("span");die.className="flying-cube solid";
      die.append(atlas.sprite);set.append(die);
      const decode=new Image();decode.src=atlas.url;
      if(decode.decode)decodes.push(decode.decode().catch(()=>{}));
      const frames=track.map(([x,y,side],i)=>({offset:i/(samples-1),transform:"translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0) scale("+(side/34).toFixed(4)+")"}));
      tracks.push([die,"transform",frames]);
      tracks.push([atlas.sprite,"backgroundPosition",atlas.frames]);
    }else{
      const die=makeCube();set.append(die);
      tracks.push([die,"transform",track.map((p,i)=>({offset:i/(samples-1),transform:transform(p)}))]);
    }
    const shade=document.createElement("span");shade.className="fly-shadow";set.prepend(shade);
    tracks.unshift([shade,"transform",ground.map(([x,y,a,b],i)=>({offset:i/(samples-1),transform:"translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0) scale("+b.toFixed(3)+")",opacity:a}))]);
  }
  if(decodes.length)await Promise.race([Promise.all(decodes),new Promise(r=>setTimeout(r,300))]);
  stage.dataset.presentation="compositor";stage.dataset.toss="full";
  tray?.hideMoving(held,true);
  const impacts=plan.impactTimes.map(([time,strength])=>setTimeout(()=>impact(strength),Math.min(duration,time/plan.duration*duration)));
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
    if(tray){retire.forEach(s=>s.remove());tray.hideMoving(held,false);}
    else{
      for(const [el,property,frames] of tracks){
        const end=frames[frames.length-1];
        el.style[property]=end[property];
        if(end.opacity!==undefined)el.style.opacity=String(end.opacity);
        el.getAnimations().forEach(a=>a.cancel());
        el.style.animation="";
      }
      stage.dataset.flatRest='true';
    }
  });
}
export function finalPoses(plan,held,previous){
  const last=plan.poses.length-35;
  return held.map((keep,i)=>keep?previous?.[i]??null:[...plan.poses.subarray(last+i*7,last+i*7+7)]);
}
