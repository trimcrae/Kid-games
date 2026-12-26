// The four Yoto players (house-test/yoto.mjs): one in each kid's bedroom, each
// sitting on something real in the export and each with somewhere the pet can
// actually stand to press E. Run against the real house with a stub three.js —
// only the placing and the switching is under test, not the boxes it is drawn
// from. The episode file is read too: it has to parse, and a placeholder one
// (no episode yet) must say so rather than try to play nothing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WalkingWorld} from '../house-test/physics.mjs';
import {dailyEpisode,yotoInteractions} from '../house-test/yoto.mjs';

const data=JSON.parse(fs.readFileSync(new URL('../house-test/house.json',import.meta.url),'utf8'));
const world=new WalkingWorld(data.colliders,{height:1.05});
const feedText=fs.readFileSync(new URL('../house-test/yoto-daily.json',import.meta.url),'utf8');
const feed=JSON.parse(feedText);                      // must always parse: the page fetches it
for(const key of ['title','date','audio','link','fetched'])assert(key in feed,`yoto-daily.json has no ${key}`);

// Just enough three.js and DOM to be built out of.
const vec=()=>({x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}});
class Obj {constructor(){this.position=vec();this.rotation=vec();this.children=[];this.visible=true;} add(...o){this.children.push(...o);}}
const THREE={Group:Obj,Mesh:class extends Obj {constructor(g,m){super();this.geometry=g;this.material=m;}},
  BoxGeometry:class{},CylinderGeometry:class{},
  MeshStandardMaterial:class{constructor(o={}){Object.assign(this,o);}}};
globalThis.Audio=class {constructor(){this.paused=true;this.src='';this.plays=0;}load(){}play(){this.plays++;this.paused=false;return Promise.resolve();}pause(){this.paused=true;}addEventListener(){}};
globalThis.fetch=async()=>({ok:true,json:async()=>JSON.parse(feedText)});

const scene={add(){}},list=[],ticking=[],said=[];
const life={say:t=>said.push(t)},sounds={click(){}};
yotoInteractions({THREE,scene,world,life,list,ticking,sounds,reducedMotion:false});

const ids=['yoto-jeannie','yoto-ellie','yoto-cory','yoto-kieran'];
assert.deepEqual(list.map(i=>i.id).sort(),[...ids].sort(),'there is not one Yoto player per kid');
for(const it of list){
  assert(it.kind==='toggle'&&it.icon==='🎧'&&typeof it.start==='function',`${it.id} is not a toggle you can press`);
  // Somewhere to stand: on that floor, not inside anything.
  const a=it.at,floor=world.floor(a.x,a.z,a.y);
  assert(Number.isFinite(floor)&&Math.abs(floor-a.y)<.03&&!world.blocked(a.x,a.z,floor),
    `${it.id}: nowhere to stand at ${JSON.stringify(a)} (${world.blocked(a.x,a.z,floor)||'no floor'})`);
  // The cube itself: within reach of that spot, and resting on a real surface
  // between knee and shoulder height rather than floating in the room.
  const f=it.face,reach=Math.hypot(f.x-a.x,f.z-a.z);
  assert(reach<it.radius,`${it.id}: the player is ${reach.toFixed(2)} m away, outside its own ${it.radius} m radius`);
  const shelf=data.colliders.filter(b=>f.x>=b.min[0]-.02&&f.x<=b.max[0]+.02&&f.z>=b.min[2]-.02&&f.z<=b.max[2]+.02&&b.max[1]>a.y+.3&&b.max[1]<a.y+1.25)
    .sort((p,q)=>q.max[1]-p.max[1])[0];
  assert(shelf,`${it.id}: nothing under the player to stand it on`);
  assert(it.label()==='Play a public Yoto Daily episode',`${it.id}: the pill does not offer to play`);
}
// Pressing one: with a placeholder episode it says so and plays nothing.
const jeannie=list.find(i=>i.id==='yoto-jeannie');
jeannie.start();
assert(jeannie.label()==='Pause the Yoto','pressing it did not switch it on');
await new Promise(r=>setTimeout(r,10));
const choice=dailyEpisode(feed);
if(!choice){
  assert(said.some(t=>/No public Yoto Daily episode loaded/.test(t)),`no episode yet, but it said ${JSON.stringify(said)}`);
  assert(jeannie.label()==='Play a public Yoto Daily episode','with no episode it should not sit there "playing"');
} else {
  assert(said.some(t=>t.includes(choice.title.slice(0,20))),'it never said what the episode was');
  assert.match(said.at(-1),choice.replay?/^Yoto Daily replay/:/^New Yoto Daily/);
  // Only one at a time: starting Cory's stops Jeannie's.
  const cory=list.find(i=>i.id==='yoto-cory');cory.start();
  await new Promise(r=>setTimeout(r,10));
  assert(jeannie.label()==='Play a public Yoto Daily episode'&&cory.label()==='Pause the Yoto','two Yotos played at once');
  cory.start();
  assert(cory.label()==='Play a public Yoto Daily episode','E again did not pause it');
}
// Every frame runs without the players' displays complaining.
for(let i=0;i<120;i++)for(const f of ticking)f(1/60);

console.log(`PASS yoto: ${list.length} players placed on real shelves, all standable; yoto-daily.json parses (${choice?`episode "${choice.title}"`:'no episode yet'})`);

// Source date controls the label even in a non-UTC timezone. A missing or
// malformed date must not lead to a misleading claim that this is today's.
const valid={title:'An episode',date:'Sun, 15 Nov 2026 23:30:00 -0500',audio:'https://example.test/yoto.mp3'};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const loaded=j=>({ok:true,json:async()=>j});
function fixture(fetch){
  globalThis.fetch=fetch;
  const list=[],said=[];
  yotoInteractions({THREE,scene,world,list,life:{say:t=>said.push(t)},ticking:[]});
  return {list,said};
}
// The actual catalogue must give a full cycle of distinct public episodes
// without relying on another workflow run. Start at noon after its latest item.
{
  const size=feed.episodes.length;
  assert(size>=2);
  const noon=Math.floor(Date.parse(feed.date)/864e5)*864e5+2*864e5+17*3600e3;
  const picks=Array.from({length:size},(_,i)=>dailyEpisode(feed,noon+i*864e5));
  assert(picks.every(e=>e.replay));
  assert.equal(new Set(picks.map(e=>e.audio)).size,size);
  assert.equal(dailyEpisode(feed,noon+size*864e5).audio,picks[0].audio);
}
const archive={episodes:[valid,{...valid,title:'Another show',audio:'https://example.test/b.mp3'}]};
{
  const today={title:'Just released',audio:'https://example.test/c.mp3',date:'2026-12-26T13:00:00Z'};
  const release=Date.parse(today.date);
  const mixed={episodes:[null,valid,valid,{...valid,date:'bad'},today,{...valid,audio:'http://example.test/d.mp3'},...archive.episodes]};
  assert.deepEqual(dailyEpisode(mixed,release-1),dailyEpisode(archive,release-1),'never play a future episode');
  assert.deepEqual(dailyEpisode(mixed,release),{...today,replay:false});
  assert.notEqual(dailyEpisode(mixed,release+864e5).audio,today.audio,'do not immediately repeat a release');
  assert.equal(dailyEpisode({episodes:[null,{...valid,date:''}]}),null);
}
// Rochester's spring and fall clock changes must each give one pick per day.
for(const [start,hours] of [['2027-03-14T05:00:00Z',23],['2027-11-07T04:00:00Z',25]]){
  const midnight=Date.parse(start),tomorrow=midnight+hours*3600e3;
  const pick=ms=>dailyEpisode(archive,ms).audio;
  assert.notEqual(pick(midnight-1),pick(midnight));
  assert.equal(pick(midnight),pick(tomorrow-1));
  assert.notEqual(pick(midnight),pick(tomorrow));
}
// A single tab, all four rooms, an unchanged feed and a failed refresh.
{
  const priorNow=Date.now;
  let now=Date.parse('2026-12-27T04:59:00Z'),calls=0;
  Date.now=()=>now;
  try{
    const {list,said}=fixture(async()=>{
      if(++calls===3)throw Error('offline');
      return loaded(archive);
    });
    for(const player of list){player.start();await flush();}
    assert.equal(calls,1);
    assert.equal(new Set(said).size,1,'all bedrooms should play the same pick');
    assert.match(said[0],/^Yoto Daily replay/);
    now+=120_000;
    list[0].start();await flush();
    assert.equal(calls,2);
    assert.notEqual(said[0],said.at(-1),'a static feed should still advance at midnight');
    now+=864e5;
    list[1].start();await flush();
    assert.match(said.at(-1),/^Last loaded public episode/);
    assert.equal(said.at(-1).split('): ').pop(),said[0].split('): ').pop(),'rotate the cached catalogue too');
  }finally{Date.now=priorNow;}
}
for(const fail of [
  async()=>{throw new TypeError('failed first network fetch');},
  async()=>({ok:false,json:async()=>{throw Error('HTTP failure should not parse');}}),
  async()=>({ok:true,json:async()=>{throw new SyntaxError('malformed JSON');}}),
  async()=>loaded({...valid,audio:'javascript:alert(1)'}),
  async()=>loaded({...valid,title:' '}),
]){
  let calls=0;
  const {list,said}=fixture(async(url,options)=>{
    assert.equal(url,'./yoto-daily.json');
    assert.equal(options.cache,'no-store');
    return ++calls===1?fail():loaded(valid);
  });
  const [a,b,c]=list;
  a.start();await flush();
  assert.equal(a.label(),'Play a public Yoto Daily episode');
  assert.deepEqual(said,['No public Yoto Daily episode loaded. Try again.']);
  await flush();assert.equal(calls,1,'should not retry by itself');
  b.start();await flush();
  assert.equal(b.label(),'Pause the Yoto');
  assert.equal(said.at(-1),'Most recent public episode (Nov 16, 2026): An episode');
  c.start();await flush();
  assert.equal(calls,2,'good results should be cached across all rooms');
  assert.equal(b.label(),'Play a public Yoto Daily episode');
  assert.equal(c.label(),'Pause the Yoto');
}
for(const date of [null,'not a date']){
  const {list,said}=fixture(async()=>loaded({...valid,date}));
  list[0].start();await flush();
  assert.equal(said.at(-1),'Most recent public episode: An episode');
}
{
  let resolveFetch,calls=0;
  const {list,said}=fixture(async()=>{
    calls++;
    return new Promise(resolve=>{resolveFetch=resolve;});
  });
  const [a,b]=list;
  a.start();a.start();b.start();a.start();
  await flush();assert.equal(calls,1,'in-flight requests must coalesce');
  resolveFetch(loaded(valid));await flush();
  assert.equal(said.filter(t=>t.startsWith('Most recent public episode')).length,1,
    'a canceled press must not trigger a second playback');
  assert.equal(a.label(),'Pause the Yoto');
  assert.equal(b.label(),'Play a public Yoto Daily episode');
}
// Leaving the house open across a day boundary or cache expiry must not
// preserve yesterday's selection or interrupt a track that's already playing.
{
  const priorNow=Date.now;
  const older={...valid,title:'Early episode',audio:'https://example.test/early.mp3'};
  const newer={...valid,title:'Later episode',audio:'https://example.test/later.mp3'};
  let now=Date.parse('2026-11-27T04:59:00Z'),calls=0;
  Date.now=()=>now;
  try{
    const {list,said}=fixture(async()=>{
      calls++;
      if(calls===1)return loaded(older);
      if(calls===2||calls===4)return loaded(newer);
      throw new TypeError('offline');
    });
    const [a,b]=list;
    a.start();await flush();
    assert.match(said.at(-1),/Early episode$/);
    now+=120_000;await flush();
    assert.equal(calls,1,'rollover must not refresh or interrupt active listening');
    assert.equal(a.label(),'Pause the Yoto');
    b.start();await flush();
    assert.equal(calls,2,'the next press after rollover must fetch');
    assert.match(said.at(-1),/Later episode$/);
    now+=300_000;
    a.start();await flush();
    assert.equal(calls,3,'a daytime press must also recheck after five minutes');
    assert.match(said.at(-1),/^Last loaded public episode.*Later episode$/);
    b.start();await flush();
    assert.equal(calls,4,'failure must not extend freshness');
    assert.match(said.at(-1),/^Most recent public episode.*Later episode$/);
  }finally{Date.now=priorNow;}
}
{
  const oldAudio=globalThis.Audio;
  let inGesture=false;
  globalThis.Audio=class extends oldAudio{
    play(){
      if(!inGesture)return Promise.reject(Object.assign(new Error('gesture needed'),{name:'NotAllowedError'}));
      return super.play();
    }
  };
  try{
    const {list,said}=fixture(async()=>loaded(valid));
    inGesture=true;list[0].start();inGesture=false;
    await flush();
    assert.equal(said.at(-1),'Episode loaded. Press again to play.');
    assert.equal(list[0].label(),'Play a public Yoto Daily episode');
    inGesture=true;list[0].start();inGesture=false;
    await flush();
    assert.equal(list[0].label(),'Pause the Yoto','a retry with a warm episode must preserve the gesture');
  }finally{globalThis.Audio=oldAudio;}
}
const html=fs.readFileSync(new URL('../house-test/index.html',import.meta.url),'utf8');
assert.match(html,/<a href="https:\/\/us\.yotoplay\.com\/yoto-daily" target="_blank" rel="noopener noreferrer">See the official Yoto Daily schedule<\/a>/);
console.log('PASS yoto: UTC date, public schedule, valid playback, failed-request recovery, pause/switch races, rollover/expiry, offline label, gesture retry');
