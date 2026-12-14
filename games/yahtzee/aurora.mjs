import {decide} from "./computer.mjs?v=20261214-cpu1";
import {recordTable,showLeaderboard} from "./leaderboard.mjs?v=20261214-cpu1";
import {roomMotion} from "./room-motion.mjs?v=20261213-glass1";
import {prepareRoom,roomStill,focalLength} from "./room-assets.mjs?v=20261213-winter1";
import {categories,startGame,roll,choices,total,claimBonus,score,loadGame} from "./rules.mjs?v=20261214-cpu1";
import {lodgeSound} from "./sound.mjs?v=20261213-audio3";
import {runDice,prewarm,openingOrder,openingPlayback,animateCompositor,playbackMs,finalPoses,renderPhoneRest,releasePose} from "./rigid-playback.mjs?v=20261213-players1";

import {ROOM_OPTIONS,skinForRoom,applyThemeVariables} from "./themes.mjs?v=20261213-winter1";

const by=id=>document.getElementById(id);
const gameKey="mcrae-arcade-yahtzee-v1", bestSlot=gameKey+"-best";
function read(k){try{return localStorage.getItem(k);}catch{return null;}}
function save(k,v){try{localStorage.setItem(k,v);}catch{/* play still works */}}
function drop(k){try{localStorage.removeItem(k);}catch{/* optional storage */}}
// The arcade's Everybody selection keeps the original, unowned save.
// A nickname belongs to the game and never changes which profile owns it.
const profiles=["Jeannie","Cory","Ellie","Kieran","Shannon","Tristan"];
function arcadePlayer(){
  const kid=read("arcade.kid");
  return profiles.find(name=>name.toLowerCase()===kid)??"";
}
const profile=arcadePlayer();
const profileSlot=profile?gameKey+"-"+profile.toLowerCase():gameKey;
let slot=profileSlot;
// An existing table predates profile saves. Keep it available on this
// device, even when an in-progress game is refreshed after the update.
const shared=profile&&loadGame(read(gameKey));
if(shared&&(shared.turns||shared.rolls)&&shared.turns<shared.players.length*13){
  const resume=by("resume-shared");
  resume.hidden=false;
  resume.addEventListener("click",()=>{
    const url=new URL(location.href);
    url.searchParams.set("shared","1");
    location.replace(url);
  });
  if(new URL(location.href).searchParams.get("shared")==="1")slot=gameKey;
}
function checkProfile(){
  if(arcadePlayer()!==profile){
    const url=new URL(location.href);
    url.searchParams.delete("shared");
    location.replace(url);
  }
}
// Back/forward navigation can restore the previous player's live page.
window.addEventListener("pageshow",checkProfile);
window.addEventListener("storage",event=>{
  if(event.key==="arcade.kid"||event.key===null)checkProfile();
});
let state=loadGame(read(slot)), best=Math.max(0,Number(read(bestSlot))||0);
// Opening rolls saved by earlier versions can arrive in arbitrary order.
if(state?.rolls===1){
  const order=openingOrder(state.dice);
  state.dice=order.map(i=>state.dice[i]);
  state.held=order.map(i=>state.held[i]);
}
const setup=by("setup"), game=by("game"), rollButton=by("roll"), pass=by("pass");
const dice=[], entries=new Map();
const sound=lodgeSound();
const stage=by("stage"), canvas=by("scene");
let stageReady=false, startupTimer=null, flat=false, flatRoom=null, still=null, stillMotion=null;
let motion=null, shuffling=false, tray=null, trayLoading=false, mountTray=null, rollGeneration=0, cheerTimer=0, settledPose=null;
const roomChoice=by("room-choice"),skinLabel=by("skin-current");
// Older builds saved Walnut even when the player never chose a room.
// Carry other selections forward and remember future Walnut choices too.
const roomKey=gameKey+"-chosen-room";
const previousRoom=read(gameKey+"-room");
const savedRoom=read(roomKey)??(previousRoom==="walnut"?null:previousRoom);
const linkRoom=new URL(location.href).searchParams.get("room");
const validRoom=id=>ROOM_OPTIONS.some(o=>o.id===id);
let roomId=validRoom(linkRoom)?linkRoom:validRoom(savedRoom)?savedRoom:"christmas";
let warmTimer;
function warmLobby(){
  clearTimeout(warmTimer);
  if(state||tray||navigator.connection?.saveData)return;
  warmTimer=setTimeout(()=>{
    if(state||tray||document.hidden)return;
    prepareRoom(roomId);
    // Fetch and parse the renderer without starting a WebGL context.
    import("./aurora-tray.mjs?v=20261213-glass1").catch(()=>{});
  },180);
}
let skinId=skinForRoom(roomId).id;
function fillLooks(select,options){
  for(const {id,label} of options) select.add(new Option(label,id));
}
function showLook(id,skin){
  if(state&&!settings.open)sound.setRoom(id);
  document.body.dataset.yahtzeeRoom=id;
  applyThemeVariables(stage,id,skin);
  if(flat)loadStill(id);
  const title=ROOM_OPTIONS.find(o=>o.id===id).label;
  document.title="Yahtzee • "+(id==="walnut"?"The ":"")+title;
  for(const label of document.querySelectorAll("[data-room-title]"))label.textContent=title;
}
function syncLook(repaint=true){
  const skin=skinForRoom(roomId);
  warmLobby();
  roomChoice.value=roomId;
  by("chosen-room").textContent=roomChoice.selectedOptions[0].text;
  by("preview").style.backgroundPositionY=(100*roomChoice.selectedIndex/(roomChoice.length-1))+"%";
  skinId=skin.id;skinLabel.textContent=skin.label;
  if(!tray){
    showLook(roomId,skinId);
    if(repaint&&!game.hidden)drawTray();
  }else if(repaint)tray.setTheme(roomId,skinId);
}
function keepRoom(id){
  roomId=id;save(roomKey,id);syncLook(false);
  by("tip").textContent="That room couldn’t load. Kept the current room.";
}

fillLooks(roomChoice,ROOM_OPTIONS);
function stepRoom(direction){
  if(roomChoice.disabled)return;
  roomChoice.selectedIndex=(roomChoice.selectedIndex+direction+roomChoice.length)%roomChoice.length;
  roomChoice.dispatchEvent(new Event("change"));
}
by("previous-room").addEventListener("click",()=>stepRoom(-1));
by("next-room").addEventListener("click",()=>stepRoom(1));
roomChoice.addEventListener("change",()=>{if(shuffling){roomChoice.value=roomId;return;} roomId=roomChoice.value;save(roomKey,roomId);
  if(linkRoom){
    const url=new URL(location.href);
    url.searchParams.set("room",roomId);
    history.replaceState(null,"",url);
  }
  syncLook(!settings.open);});
function clearCheer(){clearTimeout(cheerTimer);by("cheer").hidden=true;}
function cheer(){
  clearCheer();const card=by("cheer");card.hidden=false;
  cheerTimer=setTimeout(clearCheer,1350);
}
const layer=by("flight-layer");
const sheet=by("score-dialog"), settings=by("settings"), scoreOpen=by("score-open"), settingsOpen=by("settings-open");
const composited=()=>!tray;
scoreOpen.addEventListener("click",()=>{if(!shuffling)sheet.showModal();});
by("end-score").addEventListener("click",()=>sheet.showModal());
for(const id of ["leaders","leaders-settings","end-leaders"]){
  by(id).addEventListener("click",()=>showLeaderboard(state));
}
by("score-close").addEventListener("click",()=>sheet.close());
settingsOpen.addEventListener("click",()=>settings.showModal());
by("select-room").addEventListener("click",()=>{
  settings.showModal();
  roomChoice.focus();
});
for(const id of ["edit","edit-turn","edit-settings"])by(id).addEventListener("click",editNames);
by("help").addEventListener("click",()=>by("instructions").showModal());
by("settings-close").addEventListener("click",()=>settings.close());
settings.addEventListener("close",()=>{
  if(tray)tray.setTheme(roomId,skinId);
  else if(state)sound.setRoom(roomId);
});
for(const dialog of document.querySelectorAll("dialog")){
  dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
}
function diceTile(cube){
  const patterns=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
  return (number,i)=>{
    if(!cube.children[i]){const t=document.createElement("span");t.className="tile";t.append(...Array.from({length:9},()=>document.createElement("i")));cube.append(t);}
    [...cube.children[i].children].forEach((pip,n)=>pip.classList.toggle("on",patterns[number].includes(n+1)));
  };
}
const previewFaces=diceTile(by("score-dice"));
const quick=by("quick-sound");
function setSoundLabel(){
  quick.setAttribute("aria-pressed",String(sound.enabled));
  quick.title=sound.enabled?"Mute sound":"Enable sound";
  for(const [button,channel] of [["sound","sfx"],["music","music"]]){
    by(button).setAttribute("aria-pressed",String(sound[channel]));
    by(channel+"-volume").disabled=!sound[channel];
  }
}
setSoundLabel();
quick.addEventListener("click",()=>{sound.set(!sound.enabled);setSoundLabel();});
by("sound").addEventListener("click",()=>{sound.toggle("sfx");setSoundLabel();sound.lock(true);});
by("music").addEventListener("click",()=>{sound.toggle("music");setSoundLabel();});
for(const channel of ["sfx","music"]){
  const slider=by(channel+"-volume");
  slider.value=sound.level(channel);
  slider.addEventListener("input",()=>sound.volume(channel,slider.valueAsNumber));
}
by("sfx-volume").addEventListener("change",()=>sound.lock(true));

const full=by("fullscreen"),fullOption=by("fullscreen-option");
if(document.fullscreenEnabled||document.webkitFullscreenEnabled){
  const root=document.documentElement;
  const isFull=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
  function updateFull(){
    const label=isFull()?"Exit full screen":"Full screen";
    full.hidden=fullOption.hidden=false;
    full.title=fullOption.textContent=label;
    full.setAttribute("aria-label",label);
    full.classList.toggle("expanded",isFull());
  }
  async function toggleFull(){
    if(settings.open)settings.close();
    try{
      if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
    }catch{
      full.title="Full screen is unavailable in this browser";
    }
  }
  updateFull();
  for(const event of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(event,updateFull);
  full.addEventListener("click",toggleFull);
  fullOption.addEventListener("click",toggleFull);
}
function releaseStage(){
  if(stageReady)return;
  stageReady=true;
  clearTimeout(startupTimer);
  delete document.body.dataset.roomLoading;
  stage.setAttribute("aria-busy","false");
  render();
  if(state&&document.activeElement===document.body&&!rollButton.disabled)rollButton.focus({preventScroll:true});
}
async function loadStill(id){
  if(flatRoom===id)return;
  flatRoom=id;
  stillMotion?.dispose();stillMotion=null;
  still?.remove();
  still=null;
  delete stage.dataset.still;
  const art=await roomStill(id);
  if(!flat||flatRoom!==id||!art)return;
  still=art;
  if(!shuffling)drawTray();
}
function flatMode(){
  flat=true;
  tray=null;canvas.hidden=true;delete stage.dataset.webgl;
  showLook(roomId,skinId);
  if(stageReady)drawTray();else releaseStage();
}
function loadTray(){
  if(trayLoading||tray)return;
  trayLoading=true;
  prepareRoom(roomId);
  if(typeof ResizeObserver!=="function"){flatMode();return;}
  // Prefer a brief neutral loading state to showing the legacy tray and
  // replacing it on every cold reload. Slow or offline loads still fail open.
  startupTimer=setTimeout(flatMode,9000);
  import("./aurora-tray.mjs?v=20261213-glass1").then(({makeTray})=>{
    if(stageReady)return;
    mountTray=()=>{
      mountTray=null;
      try{
        tray=makeTray({canvas,stage,onHold:hold,onImpact:sound.impact,onFailure:flatMode,onLook:showLook,onRoomError:keepRoom,onReady:releaseStage});
        // The renderer may take time to initialize on software GPUs. Give
        // the room download its own deadline once the request is in flight.
        clearTimeout(startupTimer);
        startupTimer=setTimeout(()=>tray?.revealFallback(),9000);
        tray.setTheme(roomId,skinId);
      }catch{flatMode();}
    };
    if(!shuffling)mountTray();
  }).catch(flatMode);
}
function drawTray(){
  if(!state||!stageReady||state.handoff||done()||by("rolling").hidden||shuffling)return;
  if(flat&&still){
    if(!still.isConnected){
      still.className="room-still";still.alt="";
      stage.prepend(still);
      stage.dataset.still=flatRoom;
      stillMotion=roomMotion(stage,flatRoom);
    }
    const focal=focalLength(stage.clientWidth,stage.clientHeight);
    still.style.width=1.8*focal+"px";
    stillMotion?.resize(focal);
  }
  const overlay=composited();
  tray?.settle(state.dice,state.held,settledPose,overlay);
  if(overlay)renderPhoneRest({layer,stage,tray,values:state.dice,held:state.held,final:settledPose});
  else{delete stage.dataset.phoneDice;if(layer.childElementCount)layer.replaceChildren();}
}
if(typeof ResizeObserver==="function"){
  const reposition=new ResizeObserver(drawTray);reposition.observe(stage);
}else window.addEventListener("resize",drawTray);
layer.addEventListener("click",e=>{
  const direct=e.target.closest?.(".flying-cube");
  if(!direct||shuffling)return;
  const i=Number(direct.parentElement.dataset.seat);
  if(Number.isInteger(i)&&i>=0&&i<5)hold(i);
});
function hold(i){
  if(computerTurn()||shuffling||!state?.rolls||state.bonusClaimed||state.rolls===3||state.handoff||done())return;
  sound.prepare();state.held[i]=!state.held[i];
  if(!state.held[i]){
    const restored=releasePose(state.dice,state.held,settledPose,i);
    settledPose=settledPose?.slice()??Array(5).fill(null);
    settledPose[i]=restored;
  }
  sound.lock(state.held[i]);persist();render();
}
const rounds=Array.from({length:13},()=>document.createElement("i"));
by("round-bars").append(...rounds);

for(let i=0;i<5;i++){
  const b=document.createElement("button"),face=document.createElement("span"),label=document.createElement("span");
  b.type="button";b.className="die";b.dataset.slot=String(i);face.className="cube";label.className="held-label";
  face.setAttribute("aria-hidden","true");
  b.style.setProperty("--i",String(i));const paint=diceTile(face);
  b.append(face,label);by("dice").append(b);dice.push({b,paint,label});
  b.addEventListener("click",()=>hold(i));
}
for(const [key,name,detail] of categories){
  const b=document.createElement("button"),caption=document.createElement("span"),helper=document.createElement("small"),value=document.createElement("strong");
  b.type="button"; b.className="slot"; caption.textContent=name; helper.textContent=detail;
  caption.append(helper); b.append(caption,value); by(key.startsWith("u")?"upper":"lower").append(b);
  entries.set(key,{b,value,name});
  b.addEventListener("click",()=>{if(!computerTurn())bankScore(key);});
}
function bankScore(key){
  if(!state||shuffling)return;
  const {name}=entries.get(key);
  clearCheer();sound.prepare();
  const result=score(state,key);
  if(!result)return;
  settledPose=null;
  sound.score(result.bonus>0 || (key==="yahtzee"&&result.points===50));
  if(done())recordTable(state);
  if(done()&&state.players.length===1){
    best=Math.max(best,total(state.players[0]).total);
    save(bestSlot,String(best));
  }
  if(sheet.open)sheet.close();
  persist(); render(result.name+" scored "+result.points+" in "+name+(result.bonus?" + 100 Yahtzee bonus = "+(result.points+result.bonus)+" points!":"."));
  (done()?by("again"):state.handoff?pass:rollButton).focus({preventScroll:true});
}

function computerTurn(){
  return state&&!done()&&state.players[state.active].computer;
}
let computerTimer;
function scheduleComputer(){
  clearTimeout(computerTimer);
  if(!stageReady||shuffling||!computerTurn()||document.hidden||document.querySelector("dialog[open]"))return;
  computerTimer=setTimeout(()=>{
    if(!computerTurn()||shuffling||document.hidden||document.querySelector("dialog[open]"))return;
    if(!state.rolls)return throwDice();
    const plan=decide(state.dice,state.rolls,state.players[state.active]);
    if(plan.category)return bankScore(plan.category);
    if(plan.held.every((v,i)=>v===state.held[i]))return throwDice();
    for(let i=0;i<5;i++){
      if(state.held[i]&&!plan.held[i]){
        state.held[i]=false;
        const restored=releasePose(state.dice,state.held,settledPose,i);
        settledPose=settledPose?.slice()??Array(5).fill(null);
        settledPose[i]=restored;
      }
    }
    state.held=plan.held;
    const kept=state.dice.filter((_,i)=>plan.held[i]);
    sound.lock(kept.length>0);persist();
    render(kept.length?"Computer keeps "+kept.join(", ")+".":"Computer rerolls all five.");
  },state.rolls?900:1200);
}
document.addEventListener("visibilitychange",scheduleComputer);
document.addEventListener("close",scheduleComputer,true);

const players=by("players"), nameFields=by("names");
let lobbyNames=[profile];
function defaultName(i,n){
  if(i===0&&profile)return profile;
  return n===1?"You":"Player "+(i+1);
}
function roster(){
  const n=Number(setup.elements.players.value);
  return Array.from({length:n},(_,i)=>lobbyNames[i]||defaultName(i,n));
}
function showRoster(){
  const names=roster();
  const full=names.length===6;
  by("opponent").disabled=full;
  by("opponent-note").textContent=full?"Choose up to five people to add a computer.":"Same dice. Only the strategy changes.";
  by("roster").textContent=names.join(" · ");
  by("edit-label").textContent=names.length===1?"Edit name":"Edit names";
}
function editNames(){
  if(shuffling)return;
  if(settings.open)settings.close();
  const names=state?state.players.filter(p=>!p.computer).map(p=>p.name):roster();
  by("names-title").textContent=names.length===1?"Player name":"Player names";
  nameFields.replaceChildren(...names.map((name,i)=>{
    const label=document.createElement("label"),input=document.createElement("input");
    label.textContent="Player "+(i+1)+" name";
    input.maxLength=24;input.autocomplete="off";
    input.placeholder=defaultName(i,names.length);
    input.value=state?name:lobbyNames[i]??"";
    input.autofocus=i===(computerTurn()?0:state?.active??0);
    label.append(input);
    return label;
  }));
  players.showModal();
  nameFields.querySelector("input[autofocus]").select();
}
by("cancel-names").addEventListener("click",()=>players.close());
by("name-form").addEventListener("submit",event=>{
  event.preventDefault();
  const inputs=[...nameFields.querySelectorAll("input")];
  if(state){
    // Only change the labels. Scores, held dice and the current turn stay put.
    inputs.forEach((input,i)=>{state.players[i].name=input.value.trim()||input.placeholder;});
    if(done())recordTable(state);
    persist();render();
  }else{
    inputs.forEach((input,i)=>{lobbyNames[i]=input.value.trim();});
    showRoster();
  }
  players.close();
});
entries.get("yahtzee").b.after(by("bonus-score"));
by("bonus-score").addEventListener("click",()=>{
  if(computerTurn()||!state||shuffling||!claimBonus(state))return;
  persist();render();
  sound.prepare();sound.score(true);
  by("score-hint").scrollIntoView({block:"nearest"});
});
function done(){return state.turns===13*state.players.length;}
function persist(){save(slot,JSON.stringify(state));}
function render(message=""){
  document.body.classList.toggle("at-entrance",!state);
  by("lobby").hidden=Boolean(state); game.hidden=!state;
  scheduleComputer();
  const cpu=computerTurn();
  const end=state&&done();
  by("restart").hidden=!state||end;
  by("edit-settings").disabled=by("edit-turn").disabled=shuffling;
  if(!state){layer.replaceChildren();delete stage.dataset.phoneDice;return;}
  const wait=state.handoff, player=state.players[state.active];
  const round=Math.min(13,1+Math.floor(state.turns/state.players.length));
  const ready=state.rolls>0&&!wait&&!end&&!shuffling;
  stage.dataset.canHold=String(!cpu&&ready&&!state.bonusClaimed&&state.rolls<3);
  game.classList.toggle("opening",state.rolls===0||Boolean(shuffling&&motion?.previous.every(n=>!n)));
  const next=ready?choices(state.dice,player.scores):null;
  const outcome=[...state.players].map(p=>({name:p.name,...total(p)}));
  const high=Math.max(...outcome.map(p=>p.total));
  const winners=outcome.filter(p=>p.total===high).map(p=>p.name);
  by("edit-turn").hidden=end;
  by("end-leaders").hidden=!end;
  by("round").textContent=end?"13 rounds complete":"Round "+round+" of 13";
  by("turn").textContent=end?(outcome.length===1?"Final score: "+high:winners.length>1?"Tie: "+winners.join(", "):winners[0]+" wins!"):wait?"Pass to "+player.name:player.name==="You"?"Your turn":player.name+"'s turn";
  by("rolling").hidden=wait||end;by("intermission").hidden=!wait&&!end;pass.hidden=!wait||end;by("again").hidden=!end;by("end-score").hidden=!end;
  by("intermission-title").textContent=end
    ?outcome.length===1?"Personal best · "+best+" points":"Top score · "+high+" points"
    :"Pass & play";
  rollButton.disabled=!!cpu||!stageReady||end||wait||shuffling||state.bonusClaimed||state.rolls===3||state.held.every(Boolean);
  rollButton.textContent=shuffling?(motion?.waiting?"Shaking dice…":"Rolling…"):cpu?"Thinking…":state.rolls===3?"All rolls used":state.rolls?"Reroll dice":"Roll dice";
  scoreOpen.disabled=shuffling;
  roomChoice.disabled=by("next-room").disabled=by("previous-room").disabled=shuffling;
  const scoreNow=!cpu&&ready&&(next.bonus||state.rolls>=3||state.held.every(Boolean));
  scoreOpen.classList.toggle("primed",scoreNow);
  scoreOpen.textContent=cpu?"Scorecard":next?.bonus&&!state.bonusClaimed?"Score +100":scoreNow?"Score this roll":"Scorecard";
  rounds.forEach((bar,i)=>{
    bar.classList.toggle("done",end||i<round-1);
    bar.classList.toggle("current",!end&&i===round-1);
  });
  const left=3-state.rolls;
  by("score-player").textContent=player.name+" · Round "+round+" of 13";
  by("score-dice").hidden=!ready;
  if(ready){
    state.dice.forEach(previewFaces);
    by("score-dice").setAttribute("aria-label","Rolled "+state.dice.join(", "));
  }
  by("score-hint").textContent=end?"Final standings below":ready?"Choose a score to end your turn":"Roll to preview points";
  const award=by("bonus-score"), hint=by("score-hint");
  const canClaim=next?.bonus&&!state.bonusClaimed;
  award.disabled=!!cpu||!canClaim;
  award.classList.toggle("positive",Boolean(canClaim));
  by("bonus-value").textContent=canClaim?"+100":player.extras||"—";
  by("bonus-detail").textContent=cpu&&canClaim?"100 bonus points":canClaim?"Tap to bank 100":state.bonusClaimed?"100 banked this turn":"100 per extra Yahtzee";
  hint.classList.toggle("has-bonus",Boolean(next?.bonus));
  if(next?.bonus){
    const keys=Object.keys(next.points);
    hint.textContent=canClaim?"Choose Bonus Yahtzee for +100 points.":"100 banked! Now score "+(keys.length===1?entries.get(keys[0]).name:"a highlighted category")+".";
  }
  by("dice-info").textContent=shuffling?(motion?.waiting?"Setting up the roll":"Dice in motion"):(state.rolls?state.held.filter(Boolean).length+" held · ":"")+left+" "+(left===1?"roll":"rolls")+" left";
  if(state.bonusClaimed){by("dice-info").textContent="100 bonus points banked";rollButton.textContent="Roll scored";}
  by("live-total").textContent=end?high:total(player).total;
  by("restart").disabled=shuffling;
  if(wait||end)layer.replaceChildren();else if(!shuffling)drawTray();
  dice.forEach(({b,paint,label},i)=>{
    const n=(shuffling&&motion?motion.previous:state.dice)[i], held=state.held[i];
    b.dataset.face=String(n);
    paint(n,0);
    label.textContent=held?(cpu||state.rolls===3?"Held":"Release"):!n||shuffling?"Die "+(i+1):cpu||state.rolls===3?String(n):"Hold";
    b.disabled=!!cpu||!ready||!!state.bonusClaimed||state.rolls>=3;
    b.setAttribute("aria-pressed",String(held));
    b.setAttribute("aria-label","Die "+(i+1)+": "+(n||"not rolled")+(held?", held":""));
  });
  for(const [key,{b,value,name}] of entries){
    const filled=Object.hasOwn(player.scores,key);
    const legal=next&&Object.hasOwn(next.points,key);
    b.disabled=!!cpu||filled||!legal; b.classList.toggle("filled",filled); b.classList.toggle("positive",Boolean(legal&&(next.points[key]>0||next.bonus)));
    value.textContent=filled?String(player.scores[key]):legal?String(next.points[key]):"—";
    b.setAttribute("aria-label",name+(filled?", scored "+value.textContent:legal?", score "+value.textContent:""));
  }
  const subtotal=total(player);
  by("bonus").value=subtotal.upper;
  by("upper-status").textContent=subtotal.upper+" / 63 · "+(subtotal.upperBonus?"35-point bonus earned!":"Earn 35 bonus points at 63");
  by("extra-status").textContent="Yahtzee bonuses · "+player.extras+" points";
  by("totals").replaceChildren(...outcome.map((p,i)=>{
    const li=document.createElement("li"), who=document.createElement("span"), points=document.createElement("strong");
    const active=!end&&i===state.active;
    li.classList.toggle("active",active);
    who.textContent=p.name+(active?" · Playing":""); points.textContent=p.total+" pts";
    li.append(who,points);
    return li;
  }));
  by("best").textContent=best?"Best solo game on this device: "+best:"";
  if(cpu){
    by("round").textContent="Round "+round+" · "+cpu;
    by("score-hint").textContent="Computer · "+cpu;
    by("tip").textContent=message||("Computer · "+cpu+(shuffling?" is rolling…":" is thinking…"));
    return;
  }
  const tip=shuffling?(motion?.waiting?"The dice are ready to throw.":"The unheld dice are in motion."):end?"Start a new game to play again.":wait?"Tap Ready to roll when the next player has the device.":!ready?"":next.joker?(next.bonus?(state.bonusClaimed?"100 banked! Choose a category to finish your turn.":"Choose Bonus Yahtzee for 100 points!"):"Five alike! Choose one of the highlighted joker boxes."):state.rolls===3?"Open Score this roll to finish your turn.":state.held.every(Boolean)?"Choose a score or release at least one die to reroll.":"Tap dice to keep them, or choose a score now.";
  by("tip").textContent=(message?message+" ":"")+tip;
}
setup.addEventListener("submit",e=>{
  e.preventDefault();
  save(roomKey,roomId);
  const names=roster(),level=setup.elements.difficulty.value;
  const addComputer=level&&names.length<6;
  if(addComputer)names.push("Computer");
  settledPose=null;state=startGame(names);
  if(addComputer)state.players.at(-1).computer=level;
  sound.setRoom(roomId);sound.prepare();persist();render();loadTray();if(stageReady)rollButton.focus();
});
by("count").addEventListener("change",showRoster);
rollButton.addEventListener("click",()=>{if(!computerTurn())throwDice();});
async function throwDice(){
  if(!state||!stageReady||shuffling||state.handoff||done()||state.bonusClaimed||state.rolls>=3||state.held.every(Boolean))return;
  sound.prepare();clearCheer();
  const previous=[...state.dice], held=[...state.held], receipt=++rollGeneration;
  sound.shake(held.filter(h=>!h).length);
  motion={previous,waiting:true};shuffling=true;render();
  let result,watchdog,failed=null;
  try{
    result=await runDice(held,previous);
    if(receipt!==rollGeneration||!state)return;
    if(state.rolls===0)result=openingPlayback(result);
    // The existing rule engine records the faces returned by the physics.
    let i=0;const moved=result.values.filter((_,index)=>!held[index]);
    if(!roll(state,()=>(moved[i++]-.5)/6))throw Error("Could not record the roll.");
    settledPose=finalPoses(result,held,settledPose);
    persist();
    motion.waiting=false;render();
    const scene=tray;
    if(composited()){
      await animateCompositor({layer,stage,tray:scene,plan:result,held,impact:sound.impact});
    }else{
      stage.dataset.toss="full";
      const duration=playbackMs(result);
      await Promise.race([
        scene.playPhysics(result,held,duration),
        new Promise(r=>{watchdog=setTimeout(()=>{scene.stop();r();},duration+2450);}),
      ]);
    }
  }catch(e){
    failed=e.message||"The dice couldn’t roll. Try again.";
  }finally{clearTimeout(watchdog);}
  if(receipt!==rollGeneration||!state)return;
  delete stage.dataset.toss;shuffling=false;motion=null;mountTray?.();
  render(result?"Rolled "+state.dice.join(", ")+".":failed||"The dice couldn’t roll. Try again.");
  if(result&&state.dice.every(d=>d===state.dice[0]))cheer();
  if(!computerTurn())(rollButton.disabled?scoreOpen:rollButton).focus({preventScroll:true});
}
pass.addEventListener("click",()=>{if(state.handoff){state.handoff=false;persist();render();rollButton.focus();}});
function beginAgain(){
  if(!state||shuffling)return;
  if(!done()&&state.turns+state.rolls>0&&!window.confirm("Start over? The game in progress will be cleared."))return;
  setup.elements.players.value=String(state.players.filter(p=>!p.computer).length);
  setup.elements.difficulty.value=state.players.at(-1).computer||"";
  lobbyNames=[profile];showRoster();
  sound.setRoom(null);
  rollGeneration++;settledPose=null;state=null;drop(slot);
  if(slot!==profileSlot){
    const url=new URL(location.href);
    url.searchParams.delete("shared");
    location.replace(url);
    return;
  }
  render();setup.querySelector(":checked").focus();
}
by("restart").addEventListener("click",beginAgain);by("again").addEventListener("click",beginAgain);
if(state&&done()){
  // Import a finished table from before the leaderboard existed.
  recordTable(state,true);
  persist();
}
showRoster();syncLook();render();
if(state){sound.prepare();loadTray();}
prewarm(!state);
