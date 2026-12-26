import {rochesterClock} from './rochester-weather.mjs?v=20261113-rochester';

// The public Yoto Daily podcast only contains selected episodes. Refresh its
// metadata using the workflow, and pick from that catalogue every Rochester
// day, even when no new issue has been published or a tab stays open.
const FEED='./yoto-daily.json';
const FRESH_FOR=5*60*1000;
// The 5x5 face on the front: a smiley sitting there waiting, a note playing.
const SMILEY=['.....','.#.#.','.....','#...#','.###.'];
const NOTE  =['...##','...#.','...#.','.##..','.##..'];
// Where each one lives: the cube's spot (on a shelf, sill, desk or bedside
// cabinet in that room), which way its face points, and a seed for the floor
// spot you stand on to reach it (snapped with safeSpot, so it survives the
// house being exported again).
const PLAYERS=[
  // Jeannie's: on the bedside cabinet by the head of her bed, the end of the
  // top the houseplant isn't on.
  ['yoto-jeannie',"Jeannie's Yoto player",{x:15.30,y:-.315,z:-5.60},-Math.PI/2,{x:14.70,y:-1.05,z:-5.45}],
  // Ellie's: in the empty cubby of the little shelf unit at the end of her bed.
  ['yoto-ellie',"Ellie's Yoto player",{x:8.66,y:-.175,z:-8.60},0,{x:8.66,y:-1.04,z:-8.10}],
  // Cory's: on the clear end of his desk.
  ['yoto-cory',"Cory's Yoto player",{x:16.85,y:2.095,z:-5.90},0,{x:16.85,y:1.31,z:-5.10}],
  // Kieran's: on the nursery windowsill, clear of the curtain and of the crib.
  ['yoto-kieran',"Kieran's Yoto player",{x:12.90,y:2.075,z:-.46},Math.PI,{x:12.40,y:1.29,z:-1.00}],
];

const UTC_DATE=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});

function publicEpisodeLabel(episode,offline=false){
  const time=typeof episode.date==='string'&&episode.date.trim()?Date.parse(episode.date):NaN;
  const date=Number.isFinite(time)?` (${UTC_DATE.format(time)})`:'';
  const label=episode.replay?'Yoto Daily replay':episode.replay===false?'New Yoto Daily':'Most recent public episode';
  return `${offline?'Last loaded public episode':label}${date}: ${episode.title.trim().slice(0,90)}`;
}

function playableEpisode(j){
  if(!j||typeof j.title!=='string'||!j.title.trim()||typeof j.audio!=='string')return null;
  try{
    const url=new URL(j.audio);
    return url.protocol==='https:'?j:null;
  }catch{return null;}
}

// Count calendar dates rather than elapsed hours. DST days are not all 24 h.
const dayNumber=ms=>Date.parse(rochesterClock(ms).date)/86400000;
export function dailyEpisode(catalogue,now=Date.now()){
  if(!Array.isArray(catalogue?.episodes))return playableEpisode(catalogue);
  const day=dayNumber(now),unique=new Map();
  for(const item of catalogue.episodes){
    if(!playableEpisode(item)||!(Date.parse(item.date)<=now))continue;
    unique.set(item.audio,item);
  }
  const pool=[...unique.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||a.audio.localeCompare(b.audio));
  if(!pool.length)return null;
  const release=dayNumber(Date.parse(pool[0].date));
  if(release===day)return {...pool[0],replay:false};
  // Advance one place per day. If tomorrow's ordinary slot would repeat
  // a new release on its second day, shift this catalogue's whole cycle.
  const shift=(release+1)%pool.length===0?1:0;
  return {...pool[(day+shift)%pool.length],replay:true};
}

export function yotoInteractions(ctx){
  const {THREE,scene,world,life,list,ticking,sounds,reducedMotion}=ctx;
  // One player at a time, one element between them all: switching rooms
  // switches the card rather than starting a second copy of the episode.
  const audio=new Audio();audio.preload='none';audio.volume=.85;
  let playing=null,session=null,catalogue=null,episode=null,pending=null,loadedAt=null;
  // Recheck on demand, including in a house tab left open overnight.
  // All four players share one in-flight fetch and a briefly fresh result.
  function freshEpisode(){
    const now=Date.now();
    return episode&&now>=loadedAt&&now-loadedAt<FRESH_FOR&&dayNumber(now)===dayNumber(loadedAt)
      ?episode:null;
  }
  function loadEpisode(){
    return pending??=Promise.resolve().then(()=>fetch(FEED,{cache:'no-store'}))
      .then(r=>r.ok?r.json():null)
      .then(data=>{
        const now=Date.now(),current=dailyEpisode(data,now);
        if(current){catalogue=data;episode=current;loadedAt=now;}
        return current;
      })
      .catch(()=>null)
      .finally(()=>{pending=null;});
  }
  // ----- one player, built out of boxes.
  const shellMat=new THREE.MeshStandardMaterial({color:'#f4eee1',roughness:.72,metalness:0});
  const screen=new THREE.MeshStandardMaterial({color:'#15181e',roughness:.5,metalness:.05});
  const knobMat=new THREE.MeshStandardMaterial({color:'#ef8a24',roughness:.45,metalness:.05});
  const S=.09,H=S/2;
  // Three boxes across each other read as one cube with its corners taken off.
  const shells=[[S,S-.012,S-.012],[S-.012,S,S-.012],[S-.012,S-.012,S]].map(d=>new THREE.BoxGeometry(...d));
  const panelGeo=new THREE.BoxGeometry(.058,.05,.004);
  const pixelGeo=new THREE.BoxGeometry(.0068,.0068,.0015);
  const knobGeo=new THREE.CylinderGeometry(.011,.012,.014,16);
  function build(pos,yaw){
    const g=new THREE.Group();g.position.set(pos.x,pos.y,pos.z);g.rotation.y=yaw;
    for(const geo of shells)g.add(new THREE.Mesh(geo,shellMat));
    const panel=new THREE.Mesh(panelGeo,screen);panel.position.set(0,.006,H-.001);g.add(panel);
    // Its own material, so this one's face can glow while the others sit dark.
    const lit=new THREE.MeshStandardMaterial({color:'#05080c',emissive:'#8ee7ff',emissiveIntensity:1.5,roughness:1,metalness:0});
    const pixels=[];
    for(let r=0;r<5;r++)for(let c=0;c<5;c++){
      const px=new THREE.Mesh(pixelGeo,lit);
      px.position.set((c-2)*.0095,.006+(2-r)*.0095,H+.002);
      g.add(px);pixels.push(px);
    }
    for(const dx of [-.024,.024]){const k=new THREE.Mesh(knobGeo,knobMat);k.position.set(dx,H+.007,-.006);g.add(k);}
    scene.add(g);
    return {group:g,pixels,lit,face:null};
  }
  // Light the 25 squares to a pattern, only when it has actually changed.
  function draw(p,pattern){
    if(p.face===pattern)return;p.face=pattern;
    for(let r=0;r<5;r++)for(let c=0;c<5;c++)p.pixels[r*5+c].visible=pattern[r][c]==='#';
  }
  function stop(){
    if(!playing)return;
    try{audio.pause();}catch{}
    draw(playing,SMILEY);playing.lit.emissiveIntensity=1.5;playing=null;session=null;
  }
  audio.addEventListener('ended',()=>stop());
  audio.addEventListener('error',()=>{if(playing){life.say('That card will not play.',2400);stop();}});

  for(const [id,name,pos,yaw,seed] of PLAYERS){
    const p=build(pos,yaw);p.id=id;draw(p,SMILEY);
    const spot=world.safeSpot(seed.x,seed.y,seed.z)||seed;
    list.push({id,icon:'🎧',name,kind:'toggle',at:{x:spot.x,y:spot.y,z:spot.z},radius:1.1,face:{x:pos.x,z:pos.z},
      label:()=>playing===p?'Pause the Yoto':'Play a public Yoto Daily episode',
      start(){
        sounds?.click?.();
        if(playing===p){stop();life.say('Paused.',1200);return;}
        stop();playing=p;draw(p,NOTE);
        const started=session=Symbol();
        function play(current,offline=false){
          if(session!==started)return;                 // another press or pause since starting
          if(!current){life.say('No public Yoto Daily episode loaded. Try again.',2800);stop();return;}
          // A warm tap calls play directly, preserving the browser's user gesture.
          if(audio.src!==current.audio){audio.src=current.audio;audio.load();}
          Promise.resolve(audio.play()).catch(error=>{
            if(session!==started)return;
            life.say(error?.name==='NotAllowedError'?'Episode loaded. Press again to play.':"The Yoto won't start.",2600);
            stop();
          });
          life.say(publicEpisodeLabel(current,offline),5000);
        }
        const ready=freshEpisode();
        if(ready)play(ready);
        else loadEpisode().then(current=>{
          if(session!==started)return;
          episode=current??dailyEpisode(catalogue);
          play(episode,!current);
        });
      }});
    ticking.push(dt=>{
      if(playing!==p)return;
      // The note glows in time with itself while it plays.
      p.lit.emissiveIntensity=reducedMotion?1.8:1.5+Math.sin(performance.now()/260)*.6;
    });
  }
  // For QA: which one is playing, and what it thinks the episode is.
  try{window.houseYoto=()=>({playing:playing?.id??null,episode:episode?{title:episode.title,audio:episode.audio,date:episode.date,replay:episode.replay}:null,paused:audio.paused});}catch{}
}
