import {total} from "./rules.mjs?v=20261214-cpu1";

const key="mcrae-yahtzee-leaderboard-v1";
const limit=10;
const by=id=>document.getElementById(id);
const dialog=by("leaderboard");
let memory=[];

function read(){
  try{
    const list=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(list))return list.filter(entry=>
      typeof entry?.game==="string"&&typeof entry.name==="string"&&
      Number.isInteger(entry.points)&&entry.points>=0&&
      Number.isInteger(entry.players)&&entry.players>=1&&entry.players<=6&&
      Number.isSafeInteger(entry.time)&&entry.time>=0&&entry.time<8640000000000000
    );
  }catch{/* Scores also work during a private session without storage. */}
  return memory;
}

// Save one result per seat. Replace the whole table on a name edit, so a
// tie, two players with the same name or a page reload can't lose a score.
export function recordTable(state,restored=false){
  if(state.turns!==13*state.players.length)return;
  if(typeof state.finish?.id!=="string"||!Number.isSafeInteger(state.finish.time)){
    state.finish={
      id:globalThis.crypto?.randomUUID?.()??Date.now()+"-"+Math.random(),
      time:restored?0:Date.now()
    };
  }
  const {id,time}=state.finish;
  const list=read().filter(entry=>entry.game!==id);
  for(const player of state.players){
    if(player.computer)continue;
    list.push({game:id,time,name:player.name,points:total(player).total,players:state.players.length});
  }
  list.sort((a,b)=>b.points-a.points||b.time-a.time);
  // Ten of each is sufficient for the combined top ten and both filters.
  let solo=0,group=0;
  memory=list.filter(entry=>(entry.players===1?++solo:++group)<=limit);
  try{localStorage.setItem(key,JSON.stringify(memory));}catch{}
}

const modes={all:"",solo:"solo ",group:"multiplayer "};
const date=new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",year:"numeric"});
let current;
function render(mode){
  for(const button of dialog.querySelectorAll("[data-mode]")){
    button.setAttribute("aria-pressed",String(button.dataset.mode===mode));
  }
  const scores=read().filter(entry=>mode==="all"||(entry.players===1)===(mode==="solo")).slice(0,limit);
  const empty=by("no-results");
  empty.hidden=Boolean(scores.length);
  empty.textContent="Finish a "+modes[mode]+"game to see scores here.";
  let rank=0;
  by("rankings").replaceChildren(...scores.map((entry,i)=>{
    if(!i||scores[i-1].points!==entry.points)rank=i+1;
    const row=by("ranking-row").content.firstElementChild.cloneNode(true);
    row.querySelector(".place").textContent=rank;
    row.dataset.rank=rank;
    row.querySelector("b").textContent=entry.name;
    const when=entry.game===current?"This game":entry.time?date.format(entry.time):"Saved game";
    row.querySelector("small").textContent=(entry.players===1?"Solo":entry.players+" players")+" · "+when;
    row.querySelector("strong").textContent=entry.points+" pts";
    return row;
  }));
}

export function showLeaderboard(game){
  current=game?.finish?.id;
  render("all");
  dialog.showModal();
  dialog.scrollTop=0;
}

for(const button of dialog.querySelectorAll("[data-mode]")){
  button.addEventListener("click",()=>render(button.dataset.mode));
}
by("leaders-close").addEventListener("click",()=>dialog.close());
