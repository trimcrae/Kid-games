// Offsets and lengths in seconds in the mono recording bank built by art/audio/dice.py.
const clips={
  shake:[0,.4,3], dice:[1.2,.06,5], felt:[1.5,.1,5], wood:[2,.1,4], tumble:[2.4,.4,4],
};
const key="mcrae-yahtzee-";
const versions={"dice.wav":"20261213-felt2","christmas.mp3":"20261213-carols1"};
function preference(channel,fallback){
  try{
    const value=localStorage.getItem(key+channel);
    if(value!==null)return value==="on";
  }catch{}
  return fallback;
}

function savedLevel(channel,fallback){
  try{
    const value=Number(localStorage.getItem(key+channel+"-volume"));
    if(Number.isInteger(value)&&value>=5&&value<=100)return value;
  }catch{}
  return fallback;
}

export function lodgeSound(onWaiting=()=>{}){
  let sfx=preference("sfx",true), music=preference("music",sfx), muted=preference("muted",false);
  const enabled=()=>!muted&&(sfx||music);
  const levels={sfx:savedLevel("sfx",75),music:savedLevel("music",60)};
  let ctx, effects, background, bank, loadingDice, track, pending, room;
  let away=document.hidden, retryTimer, hintTimer;
  function playbackStatus(){
    clearTimeout(hintTimer);
    if(!room||away||!enabled()||ctx?.state==="running")onWaiting(false);
    else hintTimer=setTimeout(()=>onWaiting(true),800);
  }
  function set(value){
    muted=!value;
    if(value&&!sfx&&!music)sfx=music=true;
    saveMix();
  }
  function toggle(channel){
    if(muted){sfx=music=muted=false;}
    if(channel==="sfx")sfx=!sfx;
    else music=!music;
    saveMix();
  }
  function saveMix(){
    try{
      for(const [channel,on] of Object.entries({sfx,music,muted})){
        localStorage.setItem(key+channel,on?"on":"off");
      }
    }catch{}
    applyLevels();
    if(enabled())prepare();
    else syncTrack();
    playbackStatus();
  }
  function applyLevels(){
    if(!ctx)return;
    effects.gain.setTargetAtTime(!muted&&sfx?levels.sfx/100:0,ctx.currentTime,.008);
    background.gain.setTargetAtTime(!muted&&music?levels.music/100:0,ctx.currentTime,.016);
  }
  function volume(channel,value){
    levels[channel]=value;
    try{localStorage.setItem(key+channel+"-volume",String(value));}catch{}
    applyLevels();
  }
  async function decode(file,signal){
    const version=versions[file]??"20261213-players1";
    const url=new URL("./art/audio/"+file+"?v="+version,import.meta.url);
    const response=await fetch(url,{signal});
    if(!response.ok)throw Error("Audio unavailable");
    return ctx.decodeAudioData(await response.arrayBuffer());
  }
  // Only the current room is decoded. Keep the previous loop playing during
  // a room change, then fade across when the new recording is ready.
  function fadeOut(seconds){
    if(!track)return;
    const now=ctx.currentTime;
    track.gain.gain.cancelScheduledValues(now);
    track.gain.gain.setTargetAtTime(0,now,seconds/6);
    track.source.stop(now+seconds);
    track=null;
  }
  function syncTrack(){
    clearTimeout(retryTimer);
    if(!ctx)return;
    const id=!muted&&music&&room;
    if(pending&&pending.id!==id){pending.abort();pending=null;}
    if(!id){fadeOut(.11);return;}
    if(away||pending||track?.id===id)return;
    const request=new AbortController();
    request.id=id;
    pending=request;
    decode(id+".mp3",request.signal).then(buffer=>{
      if(request.signal.aborted)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffer;
      source.loop=true;
      source.connect(gain);gain.connect(background);
      gain.gain.value=0;
      gain.gain.setTargetAtTime(1,ctx.currentTime,.28);
      source.start();
      fadeOut(1.1);
      track={id,source,gain};
    }).catch(()=>{
      // Music is optional offline. Never leave the wrong room playing.
      if(!request.signal.aborted){
        fadeOut(.4);
        // A transient failure during startup should recover even if the
        // player hasn't touched a control. Don't poll while offline.
        if(navigator.onLine&&!away)retryTimer=setTimeout(syncTrack,15000);
      }
    }).finally(()=>{if(request===pending)pending=null;});
  }
  function setRoom(id){
    if(room===id)return;
    room=id;
    syncTrack();
    if(ctx)playbackStatus();
  }
  function prepare(){
    if(!enabled()||away)return;
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        ctx=new Audio({latencyHint:"interactive"});
        ctx.onstatechange=playbackStatus;
        playbackStatus();
        effects=ctx.createGain();effects.gain.value=0;effects.connect(ctx.destination);
        background=ctx.createGain();background.gain.value=0;background.connect(ctx.destination);
        applyLevels();
      }
      if(ctx.state!=="running")ctx.resume().catch(()=>{});
      if(sfx&&!bank&&!loadingDice){
        loadingDice=decode("dice.wav").then(buffer=>{bank=buffer;})
          .catch(()=>{}).finally(()=>{loadingDice=null;});
      }
      syncTrack();
    }catch{/* Gameplay is independent of Web Audio support. */}
  }
  function visibility(hidden){
    away=hidden;
    if(away)ctx?.suspend().catch(()=>{});
    else if(room)prepare();
    if(ctx)playbackStatus();
  }
  document.addEventListener("visibilitychange",()=>visibility(document.hidden));
  window.addEventListener("pagehide",()=>visibility(true));
  window.addEventListener("pageshow",()=>visibility(document.hidden));
  window.addEventListener("online",syncTrack);
  // A restored table has no Enter gesture. Try autoplay first, then let an
  // ordinary interaction resume a browser-suspended context. A touch on
  // non-interactive felt may never generate a click.
  for(const event of ["pointerdown","pointerup","touchend","keydown","click"]){
    document.addEventListener(event,()=>{
      if(room&&ctx?.state!=="running")prepare();
    },{capture:true,passive:true});
  }

  const last={};
  function sample(kind,volume,pan=0,rate=1){
    if(!ctx||!bank||!sfx||muted||away)return;
    const [offset,length,count]=clips[kind];
    let index=Math.floor(Math.random()*count);
    if(index===last[kind])index=(index+1)%count;
    last[kind]=index;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=bank;
    // Larger resin dice ring lower. Let the shuffle finish just before
    // the first landing, keeping each contact on its physics timestamp.
    source.playbackRate.value=rate*(.75+Math.random()*.07);
    gain.gain.value=volume;
    source.connect(gain);
    if(pan&&ctx.createStereoPanner){
      const panner=ctx.createStereoPanner();
      panner.pan.value=pan*.55;
      gain.connect(panner);panner.connect(effects);
    }else gain.connect(effects);
    source.start(0,offset+index*length,length);
  }
  let tumbles=0,lastHit=-1,burst=0;
  function shake(count){
    tumbles=Math.min(count,2);
    if(!sfx||muted)return;
    const now=performance.now();
    function play(){
      if(count===1)sample("dice",.23);
      else sample("shake",.12+count*.027,0,1.04);
    }
    if(bank)play();
    else loadingDice?.then(()=>{if(performance.now()-now<200)play();});
  }
  function impact(strength,kind="felt",x=0){
    if(!ctx||!bank||!sfx||muted||away)return;
    // A slow animation frame can deliver several contacts in one callback.
    const now=ctx.currentTime;
    burst=now-lastHit<.012?burst+1:1;
    lastHit=now;
    if(burst>4)return;
    if(tumbles&&kind==="felt"&&strength>.5){
      kind="tumble";tumbles--;
    }
    const gain=(.03+.46*strength)/Math.sqrt(burst);
    sample(kind,gain,x,.93+strength*.09);
  }
  function lock(held){sample("dice",.22,0,held?1.12:.87);}
  function score(big){
    if(!sfx||muted||!ctx||away)return;
    for(const [i,hz] of (big?[523,659,784,1047]:[440,587]).entries()){
      const start=ctx.currentTime+i*.085;
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.frequency.value=hz;
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(.046,start+.009);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.36);
      osc.connect(gain);gain.connect(effects);osc.start(start);osc.stop(start+.37);
    }
  }
  return {
    get enabled(){return enabled();},
    get sfx(){return !muted&&sfx;},
    get music(){return !muted&&music;},
    level:channel=>levels[channel],volume,prepare,set,toggle,setRoom,shake,impact,lock,score,
  };
}
