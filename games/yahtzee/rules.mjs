const categories=[["u1","Ones","Add all ones"],["u2","Twos","Add all twos"],["u3","Threes","Add all threes"],["u4","Fours","Add all fours"],["u5","Fives","Add all fives"],["u6","Sixes","Add all sixes"],["three","Three of a kind","At least 3 alike; sum all dice"],["four","Four of a kind","At least 4 alike; sum all dice"],["house","Full house","3 of one number + 2 of another"],["small","Small straight","4 different numbers in a row"],["large","Large straight","5 different numbers in a row"],["yahtzee","Yahtzee","All 5 alike"],["chance","Chance","Sum all dice"]];
const keys=categories.map(row=>row[0]);
function startGame(names){
  return {v:1,players:names.map(name=>({name,scores:{},extras:0})),active:0,dice:[0,0,0,0,0],held:[false,false,false,false,false],rolls:0,turns:0,handoff:false};
}

function roll(state,random=Math.random){
  if(state.bonusClaimed||state.turns===13*state.players.length||state.handoff||state.rolls===3||state.held.every(Boolean))return false;
  state.dice=state.dice.map((d,i)=>state.held[i]?d:1+Math.floor(random()*6));
  state.rolls++;
  return true;
}

function choices(dice,scores){
  const count=Array(7).fill(0);
  for(const d of dice)count[d]++;
  const most=Math.max(...count.slice(1)),sum=dice.reduce((a,b)=>a+b,0);
  const match="u"+dice[0], joker=most===5&&Object.hasOwn(scores,"yahtzee");
  const open=keys.filter(k=>!Object.hasOwn(scores,k));
  const lower=open.filter(k=>!k.startsWith("u"));
  const legal=joker?(open.includes(match)?[match]:lower.length?lower:open):open;
  let streak=0,straight=0;
  for(let n=1;n<=6;n++){streak=count[n]?streak+1:0;straight=Math.max(straight,streak);}
  const points={three:most>=3?sum:0,four:most>=4?sum:0,house:joker||(most===3&&count.includes(2))?25:0,small:joker||straight>=4?30:0,large:joker||straight>=5?40:0,yahtzee:most===5?50:0,chance:sum};
  for(let n=1;n<=6;n++)points["u"+n]=count[n]*n;
  return {points:Object.fromEntries(legal.map(k=>[k,points[k]])),bonus:joker&&scores.yahtzee===50?100:0,joker};
}

function total(player){
  const upper=keys.slice(0,6).reduce((s,k)=>s+(player.scores[k]??0),0);
  const lower=keys.slice(6).reduce((s,k)=>s+(player.scores[k]??0),0);
  const upperBonus=upper>=63?35:0;
  return {upper,lower,upperBonus,total:upper+lower+upperBonus+player.extras};
}

function claimBonus(state){
  if(!state.rolls||state.handoff||state.bonusClaimed||state.turns===13*state.players.length)return false;
  const player=state.players[state.active],{bonus}=choices(state.dice,player.scores);
  if(!bonus)return false;
  player.extras+=bonus;
  state.bonusClaimed=true;
  return true;
}

function score(state,key){
  if(!state.rolls||state.handoff||state.turns===13*state.players.length)return null;
  const player=state.players[state.active],next=choices(state.dice,player.scores);
  if(!Object.hasOwn(next.points,key))return null;
  const points=next.points[key];
  player.scores[key]=points;
  if(!state.bonusClaimed)player.extras+=next.bonus;
  delete state.bonusClaimed;
  state.turns++;
  state.active=state.turns%state.players.length;
  state.dice=Array(5).fill(0);
  state.held=Array(5).fill(false);
  state.rolls=0;
  state.handoff=state.players.filter(p=>!p.computer).length>1&&!state.players[state.active].computer&&state.turns<13*state.players.length;
  return {name:player.name,points,bonus:next.bonus};
}

function loadGame(raw){
  try{
    const s=JSON.parse(raw);
    if(!s||s.v!==1||!Array.isArray(s.players)||s.players.length<1||s.players.length>6||!Number.isInteger(s.turns)||s.turns<0||s.turns>s.players.length*13||s.active!==s.turns%s.players.length||!Number.isInteger(s.rolls)||s.rolls<0||s.rolls>3||typeof s.handoff!=="boolean"||!Array.isArray(s.dice)||s.dice.length!==5||!Array.isArray(s.held)||s.held.length!==5||s.held.some(x=>typeof x!=="boolean"))return null;
    if(s.dice.some(d=>!Number.isInteger(d)||(s.rolls?(d<1||d>6):d!==0))||((s.handoff||s.turns===s.players.length*13)&&(s.rolls||s.held.some(Boolean))))return null;
    if(s.players.some((p,i)=>!p||typeof p.name!=="string"||p.name.length<1||p.name.length>24||!p.scores||Array.isArray(p.scores)||typeof p.scores!=="object"||Object.keys(p.scores).length!==Math.floor(s.turns/s.players.length)+(i<s.active?1:0)||Object.keys(p.scores).some(k=>!keys.includes(k)||!Number.isInteger(p.scores[k])||p.scores[k]<0||p.scores[k]>50)||!Number.isInteger(p.extras)||p.extras<0||p.extras%100!==0||p.extras>1200))return null;
    if(s.players.some((p,i)=>p.computer!==undefined&&(!i||i!==s.players.length-1||!["Easy","Medium","Hard"].includes(p.computer))))return null;
    if(s.bonusClaimed!==undefined){
      const player=s.players[s.active];
      if(s.bonusClaimed!==true||!s.rolls||player.extras<100||!choices(s.dice,player.scores).bonus)return null;
    }
    return s;
  }catch{return null;}
}

export {categories, startGame, roll, choices, total, claimBonus, score, loadGame};
