// A small transparent light pass over the hearth and bay window. The scene
// and shadow buffers can sleep between throws even with the fire burning.
export function parlorMotion(stage){
  const layer=document.createElement("canvas");
  layer.className="parlor-light";
  layer.setAttribute("aria-hidden","true");
  const ctx=layer.getContext("2d",{alpha:true});
  if(!ctx)return;
  // An inset of the 6:5 render, in units of the camera's focal length.
  const left=-.49,top=.55,width=1.04,height=.455;
  const scale=800;
  layer.width=Math.round(width*scale);
  layer.height=Math.round(height*scale);
  ctx.scale(scale/576,scale/576);
  stage.append(layer);
  function resize(focal){
    const px=n=>n*focal+"px";
    Object.assign(layer.style,{
      left:"calc(50% + "+px(left)+")",top:"calc(50% - "+px(top)+")",
      width:px(width),height:px(height)
    });
  }
  const norm=Math.hypot(9.94,14.17),s=9.94/norm,c=14.17/norm;
  function project(x,y,z){
    const a=10.92-y,b=14.53-z,d=c*b+s*a;
    return [(x/d-left)*576,(top-(s*b-c*a)/d)*576];
  }
  const tau=Math.PI*2;
  const bulbs=[project(-7.05,6.25,-7.85)];
  // Follow the string on the visible side of the tree in fir.py.
  for(let i=0;i<92;i++){
    const t=i/92,a=t*tau*8.65+.7;
    if(Math.sin(a)<.56)continue;
    const y=-1.63+7.2*t+.153*Math.sin(5*a+.55)+.071*Math.sin(8*a);
    const r=.20+(5.72-y)*.386+.077*Math.sin(3.3*a)+.088*Math.cos(9.2*a);
    bulbs.push(project(-7.05+r*Math.cos(a),y,-7.85+r*Math.sin(a)));
  }
  function glow(x,y,r,power){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,"#fff6b9");g.addColorStop(.25,"#ffb24991");g.addColorStop(1,"#ff530000");
    ctx.globalAlpha=power;
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  const [fireX,fireY]=project(0,-.76,-9.56);
  function fire(t){
    const flicker=.53+.20*Math.sin(t*12)+.13*Math.cos(t*8.6)+.09*Math.sin(t*24.3);
    glow(fireX,fireY,71,.10+.18*flicker);
    ctx.save();
    ctx.translate(fireX,fireY);
    // Different lifetimes and lateral drafts keep the tongues out of phase.
    for(let j=0;j<11;j++){
      const p=(t*(.85+.08*(j%5))+j*.734)%1;
      const x=(j-5)*6.18,y=11-12*p,r=5*(1-p)+1;
      const h=9+15*p+6*Math.sin(3*j+t*3);
      const dx=5*Math.cos(3*j+t*5+p*3);
      ctx.beginPath();ctx.moveTo(x-r,y);
      ctx.bezierCurveTo(x-r*1.73,y-h*.36,x+dx*1.18,y-h*.6,x+dx,y-h);
      ctx.bezierCurveTo(x+dx*.36,y-h*.47,x+1.75*r,y-h*.58,x+r,y);
      const g=ctx.createLinearGradient(x,y,x,y-h);
      g.addColorStop(0,"#ff570000");g.addColorStop(.38,"#ffca5a");g.addColorStop(1,"#fb4c001a");
      ctx.globalAlpha=.74*Math.sin(Math.PI*p);ctx.fillStyle=g;ctx.fill();
    }
    for(let j=0;j<14;j++){
      const p=(j*.435+t*(.51+.057*(j%6)))%1;
      const x=Math.sin(j*6.71)*27+Math.sin(j+p*7)*2.9;
      ctx.globalAlpha=.83*Math.sin(Math.PI*p);
      ctx.fillStyle="#ffe1a2";ctx.fillRect(x,13-p*43,.83,1.55);
    }
    ctx.restore();
    bulbs.forEach(([x,y],i)=>{
      const strength=Math.max(0,Math.sin(t*(1.2+i%3*.67)+i*4.62))**7;
      if(strength>.02)glow(x,y,i===0?17:7.5,strength*.62);
    });
  }
  function snow(t){
    ctx.fillStyle="#fff";
    for(let j=0;j<89;j++){
      const p=(.618*j+t*(.054+.013*(j%5)))%1;
      const y=5.96-p*6.77;
      const x=5.14+((j*13.17)%5.72)+.14*Math.sin(t*.92+j*1.99+4*p);
      // Leave the window frames and the top of the chair untouched.
      if(Math.abs(y-1.2)<.09||Math.abs(y-3.6)<.09||
        [6.1,8.15,10.2].some(u=>Math.abs(x-u)<.092)||y<.27&&x>7.7)continue;
      const [sx,sy]=project(x,y,-11.1);
      ctx.globalAlpha=Math.min(1,p*12,12*(1-p))*(.42+(j%4)*.17);
      ctx.beginPath();ctx.arc(sx,sy,.39+.134*(j%5),0,tau);ctx.fill();
    }
  }
  const still=matchMedia("(prefers-reduced-motion: reduce)");
  let timer=0,frame=0;
  function tick(now){
    ctx.clearRect(0,0,layer.width,layer.height);
    // Give a throw exclusive use of the frame budget. The observer
    // restarts the light pass when the table becomes idle or visible.
    if(stage.dataset.motion==="reduced"||still.matches||document.hidden||stage.dataset.toss||
       !stage.clientWidth||document.querySelector("dialog[open]"))return;
    ctx.globalCompositeOperation="lighter";
    fire(now/1000);snow(now/1000);
    timer=setTimeout(()=>{frame=requestAnimationFrame(tick);},48);
  }
  function stop(){clearTimeout(timer);cancelAnimationFrame(frame);}
  function refresh(){stop();frame=requestAnimationFrame(tick);}
  const observer=new MutationObserver(refresh);
  observer.observe(stage,{attributes:true,attributeFilter:["data-motion","data-toss"]});
  for(const dialog of document.querySelectorAll("dialog")){
    observer.observe(dialog,{attributes:true,attributeFilter:["open"]});
  }
  observer.observe(document.getElementById("rolling"),{attributes:true,attributeFilter:["hidden"]});
  observer.observe(document.getElementById("game"),{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("visibilitychange",refresh);
  still.addEventListener("change",refresh);
  refresh();
  return {resize,dispose(){
    stop();observer.disconnect();layer.remove();
    document.removeEventListener("visibilitychange",refresh);
    still.removeEventListener("change",refresh);
  }};
}
