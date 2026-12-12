import {categories,startGame,roll,choices,total,score,loadGame} from "./rules.mjs";
import {lodgeSound} from "./sound.mjs?v=20261212-lodge1";

const by=id=>document.getElementById(id);
const slot="mcrae-arcade-yahtzee-v1", bestSlot=slot+"-best";
function read(k){try{return localStorage.getItem(k);}catch{return null;}}
function save(k,v){try{localStorage.setItem(k,v);}catch{/* play still works */}}
function drop(k){try{localStorage.removeItem(k);}catch{/* optional storage */}}
let state=loadGame(read(slot)), best=Math.max(0,Number(read(bestSlot))||0);
const setup=by("setup"), game=by("game"), rollButton=by("roll"), pass=by("pass");
const dice=[], entries=new Map();
const sound=lodgeSound(), soundButton=by("sound"), stage=by("stage"), canvas=by("scene");
let motion=null, shuffling=false, tray=null, trayLoading=false, rollGeneration=0, cheerTimer=0;
function clearCheer(){clearTimeout(cheerTimer);by("cheer").hidden=true;}
function cheer(){
  clearCheer();const card=by("cheer");card.hidden=false;
  cheerTimer=setTimeout(clearCheer,1350);
}
let reduce=matchMedia("(prefers-reduced-motion: reduce)");
function setSoundLabel(){
  soundButton.textContent=sound.enabled?"Sound on":"Sound off";
  soundButton.setAttribute("aria-pressed",String(sound.enabled));
}
setSoundLabel();soundButton.addEventListener("click",()=>{sound.set(!sound.enabled);setSoundLabel();sound.lock(true);});
function flatMode(){
  tray=null;canvas.hidden=true;delete stage.dataset.webgl;
}
function loadTray(){
  if(trayLoading||tray)return;
  trayLoading=true;
  if(typeof ResizeObserver!=="function")return;
  import("./scene.mjs?v=20261212-lodge1").then(({makeTray})=>{
    try{
      tray=makeTray({canvas,stage,onHold:hold,onImpact:sound.impact,onFailure:flatMode});
      if(state&&!shuffling)tray.settle(state.dice,state.held);
    }catch{flatMode();}
  }).catch(flatMode);
}
function hold(i){
  if(shuffling||!state?.rolls||state.rolls===3||state.handoff||done())return;
  sound.prepare();state.held[i]=!state.held[i];sound.lock(state.held[i]);persist();render();
}
const rounds=Array.from({length:13},()=>document.createElement("i"));
by("round-bars").append(...rounds);

for(let i=0;i<5;i++){
  const b=document.createElement("button"),face=document.createElement("span"),label=document.createElement("span");
  b.type="button"; b.className="die"; face.className="face"; label.className="held-label";
  face.ariaHidden=label.ariaHidden="true";
  face.append(...Array.from({length:9},()=>document.createElement("i")));
  b.style.setProperty("--die-index",String(i));
  b.append(face,label); by("dice").append(b); dice.push({b,face,label});
  b.addEventListener("click",()=>hold(i));
}
for(const [key,name,detail] of categories){
  const b=document.createElement("button"),caption=document.createElement("span"),helper=document.createElement("small"),value=document.createElement("strong");
  b.type="button"; b.className="slot"; caption.textContent=name; helper.textContent=detail;
  caption.append(helper); b.append(caption,value); by(key.startsWith("u")?"upper":"lower").append(b);
  entries.set(key,{b,value,name});
  b.addEventListener("click",()=>{
    if(shuffling)return;
    clearCheer();sound.prepare();
    const result=score(state,key);
    if(!result)return;
    sound.score(result.bonus>0 || (key==="yahtzee"&&result.points===50));
    if(done()&&state.players.length===1){
      best=Math.max(best,total(state.players[0]).total);
      save(bestSlot,String(best));
    }
    persist(); render(result.name+" scored "+result.points+" in "+name+(result.bonus?" (+100 bonus).":"."));
    (done()?by("restart"):state.handoff?pass:rollButton).focus();
  });
}
function names(){
  const target=by("names"), kept=[...target.querySelectorAll("input")].map(x=>x.value);
  target.replaceChildren();
  const n=Number(by("count").value);
  for(let i=0;i<n;i++){
    const label=document.createElement("label"),input=document.createElement("input");
    label.textContent="Player "+(i+1)+" name"; input.maxLength=24; input.autocomplete="off";
    input.placeholder=n===1?"You":"Player "+(i+1); input.value=kept[i]??"";
    label.append(input); target.append(label);
  }
}
function done(){return state.turns===13*state.players.length;}
function persist(){save(slot,JSON.stringify(state));}
function render(message=""){
  by("lobby").hidden=Boolean(state); game.hidden=!state;
  if(!state)return;
  const end=done(), wait=state.handoff, player=state.players[state.active];
  const round=Math.min(13,1+Math.floor(state.turns/state.players.length));
  const ready=state.rolls>0&&!wait&&!end&&!shuffling;
  const next=ready?choices(state.dice,player.scores):null;
  const outcome=[...state.players].map(p=>({name:p.name,...total(p)}));
  const high=Math.max(...outcome.map(p=>p.total));
  const winners=outcome.filter(p=>p.total===high).map(p=>p.name);
  by("round").textContent=end?"13 rounds complete":"Round "+round+" of 13";
  by("turn").textContent=end?(outcome.length===1?"Final score: "+high:winners.length>1?"Tie: "+winners.join(", "):winners[0]+" wins!"):wait?"Pass to "+player.name:player.name+"'s turn";
  by("rolling").hidden=wait||end; pass.hidden=!wait||end; by("scorecard").hidden=wait||end;
  rollButton.disabled=end||wait||shuffling||state.rolls===3||state.held.every(Boolean);
  rollButton.textContent=shuffling?"Rolling…":state.rolls===3?"No rolls left":state.rolls?"Reroll ("+(3-state.rolls)+" left)":"Roll dice";
  rounds.forEach((bar,i)=>{
    bar.classList.toggle("done",end||i<round-1);
    bar.classList.toggle("current",!end&&i===round-1);
  });
  const left=3-state.rolls;
  by("score-hint").textContent=shuffling?"Dice are rolling":ready?"Choose a score to end your turn":"Roll to preview points";
  by("dice-info").textContent=state.held.filter(Boolean).length+" held · "+left+" "+(left===1?"roll":"rolls")+" left";
  by("live-total").textContent=end?high:total(player).total;
  by("restart").disabled=shuffling;
  if(!shuffling&&!wait&&!end)tray?.settle(state.dice,state.held);
  dice.forEach(({b,face,label},i)=>{
    const n=(shuffling&&motion?motion.previous:state.dice)[i], held=state.held[i];
    b.dataset.face=String(n); label.textContent=held?"Held "+n:!n?"Die "+(i+1):shuffling?"Die "+(i+1):state.rolls===3?String(n):"Hold "+n;
    b.disabled=!ready||state.rolls>=3;
    b.setAttribute("aria-pressed",String(held));
    b.setAttribute("aria-label","Die "+(i+1)+": "+(n||"not rolled")+(held?", held":""));
  });
  for(const [key,{b,value,name}] of entries){
    const filled=Object.hasOwn(player.scores,key);
    const legal=next&&Object.hasOwn(next.points,key);
    b.disabled=filled||!legal; b.classList.toggle("filled",filled); b.classList.toggle("positive",Boolean(legal&&next.points[key]>0));
    value.textContent=filled?String(player.scores[key]):legal?String(next.points[key]):"—";
    b.setAttribute("aria-label",name+(filled?", scored "+value.textContent:legal?", score "+value.textContent:""));
  }
  const subtotal=total(player);
  by("upper-status").textContent="Number subtotal: "+subtotal.upper+" / 63 · 35-point bonus "+(subtotal.upperBonus?"earned":"at 63");
  by("extra-status").textContent="Extra Yahtzee bonus: "+player.extras+" points.";
  by("totals").replaceChildren(...outcome.map((p,i)=>{
    const li=document.createElement("li"), who=document.createElement("span"), points=document.createElement("strong");
    const active=!end&&i===state.active;
    li.classList.toggle("active",active);
    who.textContent=p.name+(active?" · Playing":""); points.textContent=p.total+" pts";
    li.append(who,points);
    return li;
  }));
  by("best").textContent=best?"Best solo game on this device: "+best:"";
  const tip=shuffling?"The unheld dice are in motion.":end?"Start a new game to play again.":wait?"Tap Ready to roll when the next player has the device.":!ready?"Roll the five dice to start.":next.joker?(next.bonus?"Extra Yahtzee! Your next legal score also earns 100 points.":"Five alike! Choose one of the highlighted joker boxes."):state.rolls===3?"Choose a score box to finish the turn.":state.held.every(Boolean)?"Choose a score or release at least one die to reroll.":"Tap dice to keep them, or choose a score now.";
  by("tip").textContent=(message?message+" ":"")+tip;
}
setup.addEventListener("submit",e=>{
  e.preventDefault();
  const fields=[...by("names").querySelectorAll("input")];
  state=startGame(fields.map(input=>input.value.trim()||input.placeholder));
  sound.prepare(); persist();render();loadTray();rollButton.focus();
});
by("count").addEventListener("change",names);
rollButton.addEventListener("click",async ()=>{
  if(!state||shuffling)return;
  sound.prepare();
  clearCheer();
  const previous=[...state.dice];
  if(!roll(state))return;
  persist();
  const receipt=++rollGeneration, activeTray=tray;
  if(activeTray&&!reduce.matches){
    motion={previous};shuffling=true;render();
    try{await activeTray.toss(state.dice,state.held,{reduced:false});}catch{flatMode();}
    if(receipt!==rollGeneration||!state)return;
    shuffling=false;motion=null;
  }else if(!reduce.matches){
    sound.impact(.58);
    dice.forEach(({b},i)=>{
      if(state.held[i])return;
      b.classList.remove("toss");
      requestAnimationFrame(()=>requestAnimationFrame(()=>b.classList.add("toss")));
    });
  }
  render("Rolled "+state.dice.join(", ")+".");
  if(state.dice.every(d=>d===state.dice[0]))cheer();
  if(rollButton.disabled)by("scorecard").querySelector("button:not(:disabled)")?.focus({preventScroll:true});
  else if(activeTray)rollButton.focus({preventScroll:true});
});
pass.addEventListener("click",()=>{if(state.handoff){state.handoff=false;persist();render();rollButton.focus();}});
by("restart").addEventListener("click",()=>{
  if(!done()&&state.turns+state.rolls>0&&!window.confirm("Start over? The game in progress will be cleared."))return;
  by("count").value=String(state.players.length);
  names(); [...by("names").querySelectorAll("input")].forEach((e,i)=>{e.value=state.players[i].name;});
  rollGeneration++;state=null;drop(slot);render();by("count").focus();
});
names();render();loadTray();
