// Offsets and lengths in seconds in the mono recording bank built by art/audio/dice.py.
const clips={
  shake:[0,.4,3], dice:[1.2,.06,5], felt:[1.5,.1,5], wood:[2,.1,4], tumble:[2.4,.4,4],
};
const key="mcrae-yahtzee-";
function preference(channel,fallback){
  try{
    const value=localStorage.getItem(key+channel);
    if(value!==null)return value==="on";
  }catch{}
  return fallback;
}

export function lodgeSound(){
  let sfx=preference("sfx",true), music=preference("music",sfx), muted=preference("muted",false);
  const enabled=()=>!muted&&(sfx||music);
  let ctx, effects, background, bank, loadingDice, track, pending, room;
  let away=document.hidden;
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
    if(ctx){
      effects.gain.setTargetAtTime(!muted&&sfx?1:0,ctx.currentTime,.008);
      background.gain.setTargetAtTime(!muted&&music ? .29 : 0,ctx.currentTime,.016);
    }
    if(enabled())prepare();
    else syncTrack();
  }
  async function decode(file,signal){
    const url=new URL("./art/audio/"+file+"?v=20261213-players1",import.meta.url);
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
      if(!request.signal.aborted)fadeOut(.4);
    }).finally(()=>{if(request===pending)pending=null;});
  }
  function setRoom(id){
    if(room===id)return;
    room=id;
    syncTrack();
  }
  function prepare(){
    if(!enabled()||away)return;
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        ctx=new Audio({latencyHint:"interactive"});
        effects=ctx.createGain();effects.gain.value=sfx?1:0;effects.connect(ctx.destination);
        background=ctx.createGain();background.gain.value=music ? .29 : 0;background.connect(ctx.destination);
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
    if(!ctx)return;
    if(away)ctx.suspend().catch(()=>{});
    else prepare();
  }
  document.addEventListener("visibilitychange",()=>visibility(document.hidden));
  window.addEventListener("pagehide",()=>visibility(true));
  window.addEventListener("pageshow",()=>visibility(document.hidden));

  const last={};
  function sample(kind,volume,pan=0,rate=1){
    if(!ctx||!bank||!sfx||muted||away)return;
    const [offset,length,count]=clips[kind];
    let index=Math.floor(Math.random()*count);
    if(index===last[kind])index=(index+1)%count;
    last[kind]=index;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=bank;
    source.playbackRate.value=rate*(.94+Math.random()*.12);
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
      else sample("shake",.18+count*.04,0,1.04);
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
    const volume=(.035+.52*strength)/Math.sqrt(burst);
    sample(kind,volume,x,.93+strength*.09);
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
    prepare,set,toggle,setRoom,shake,impact,lock,score,
  };
}
