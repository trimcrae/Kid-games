import {choices,total} from "./rules.mjs?v=20261214-cpu1";

// Each sorted roll occurs as often as its distinct permutations. Enumerate
// the possibilities without sampling or touching the game's random source.
const outcomes=[];
function distribution(n){
  if(outcomes[n])return outcomes[n];
  const counts=new Map();
  function visit(prefix){
    if(prefix.length===n){
      const key=[...prefix].sort().join("");
      counts.set(key,(counts.get(key)||0)+1);
      return;
    }
    for(let face=1;face<=6;face++)visit(prefix+face);
  }
  visit("");
  return outcomes[n]=[...counts].map(([key,count])=>[key,count/6**n]);
}

// Approximate the opportunity cost of spending a box now. Chance is a
// useful escape later, whereas a failed Yahtzee costs relatively little.
const reserve={three:17,four:11,house:20,small:26,large:24,yahtzee:9,chance:23};
export function decide(dice,rolls,player){
  const level=player.computer,hard=level==="Hard";
  const upper=total(player).upper;
  // Project three of each still-open number. Reward changes in the
  // likelihood of earning the bonus, then use the true threshold when
  // the final number is filled.
  const open=[1,2,3,4,5,6].filter(n=>!Object.hasOwn(player.scores,"u"+n));
  const target=upper+open.reduce((sum,n)=>sum+3*n,0);
  const bonusValue=n=>35/(1+Math.exp((62.5-n)/4));
  const faces=new Map(),rerolls=new Map();
  function bank(key){
    if(faces.has(key))return faces.get(key);
    const {points,bonus}=choices([...key].map(Number),player.scores);
    let best={value:-Infinity};
    for(const [category,score] of Object.entries(points)){
      const number=category.startsWith("u")?Number(category[1]):0;
      const cost=number?3*number:reserve[category];
      let value=score+bonus;
      if(hard){
        value-=cost;
        if(number&&upper<63){
          const after=open.length===1?(upper+score>=63?35:0):bonusValue(target+score-cost);
          value+=after-bonusValue(target);
        }
        if(category==="yahtzee"&&score)value+=10;
      }else if(level==="Medium"&&category==="chance"){
        value-=6;
      }
      if(value>best.value)best={category,value};
    }
    faces.set(key,best);
    return best;
  }
  function search(key,left){
    let best=bank(key);
    if(!left||best.value>=50)return best;
    // Identical subsets (e.g. either of two sixes) share a continuation.
    for(let mask=0;mask<31;mask++){
      let keep="";
      for(let i=0;i<5;i++)if(mask&(1<<i))keep+=key[i];
      const id=left+":"+keep;
      if(!rerolls.has(id)){
        let value=0;
        for(const [extra,prob] of distribution(5-keep.length)){
          value+=prob*search([...(keep+extra)].sort().join(""),left-1).value;
        }
        rerolls.set(id,value);
      }
      const value=rerolls.get(id);
      if(value>best.value+1e-8)best={keep,value};
    }
    return best;
  }
  const key=[...dice].sort().join("");
  if(level==="Easy"){
    const best=bank(key);
    if(rolls===3||best.value>=25||key[0]===key[4])return best;
    const groups=key.match(/(.)\1*/g);
    const favorite=groups.reduce((a,b)=>a.length>b.length?a:b);
    return {held:dice.map(d=>d===Number(favorite[0]))};
  }
  const plan=search(key,hard?3-rolls:Math.min(1,3-rolls));
  if(plan.category)return plan;
  let keep=plan.keep;
  return {held:dice.map(d=>{
    if(!keep.includes(d))return false;
    keep=keep.replace(d,"");
    return true;
  })};
}
