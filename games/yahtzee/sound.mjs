
export function lodgeSound(){
  let ctx=null, level=null, foil=null;
  let enabled=false;
  try{enabled=localStorage.getItem('mcrae-yahtzee-sfx')==='on';}catch{}
  function prepare(){
    if(!enabled)return;
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
        ctx=new Audio();level=ctx.createGain();level.gain.value=.24;level.connect(ctx.destination);
        foil=ctx.createBuffer(1,Math.round(ctx.sampleRate*.07),ctx.sampleRate);
        const data=foil.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,2.8);
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{}
  }
  function set(value){enabled=value;try{localStorage.setItem('mcrae-yahtzee-sfx',value?'on':'off');}catch{}if(value)prepare();}
  function tone(frequency,volume,offset,len,end=null,type='sine'){
    const start=ctx.currentTime+offset;
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(frequency,start);
    if(end)osc.frequency.exponentialRampToValueAtTime(end,start+len);
    gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(volume,start+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,start+len);
    osc.connect(gain);gain.connect(level);osc.start(start);osc.stop(start+len+.01);
  }
  function impact(strength){
    if(!enabled||ctx?.state!=='running')return;
    try{
      const work=ctx.createBufferSource(), band=ctx.createBiquadFilter(), gain=ctx.createGain();
      work.buffer=foil;band.type='bandpass';band.frequency.value=620+strength*580;band.Q.value=.8;
      gain.gain.value=.28*strength;work.connect(band);band.connect(gain);gain.connect(level);work.start();
      tone(169+strength*48,.13*strength,0,.075,69,'triangle');
    }catch{}
  }
  function lock(held){if(enabled&&ctx?.state==='running')try{tone(held?530:415,.14,0,.06,held?438:318,'triangle');}catch{}}
  function score(big){if(enabled&&ctx?.state==='running')try{for(const [i,n] of (big?[523,659,784,1047]:[440,587]).entries())tone(n,.16,i*.08,.21);}catch{}}
  return {get enabled(){return enabled;},prepare,set,impact,lock,score};
}
