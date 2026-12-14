import assert from "node:assert/strict";
import {decide} from "../games/yahtzee/computer.mjs";
import {startGame,roll,score,loadGame,total} from "../games/yahtzee/rules.mjs";

// Give each strategy the same independent stream per turn. A decision
// must never read randomness or change any die before the next roll.
const results=[];
for(const computer of ["Easy","Medium","Hard"]){
  let sum=0;
  for(let match=0;match<20;match++){
    const game=startGame(["Player","Computer"]);
    game.players[1].computer=computer;
    for(let turn=0;turn<26;turn++){
      let seed=123456+match*11771+turn*883;
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
      assert.equal(game.handoff,false);
      assert.equal(game.active,turn%2);
      const player=game.players[game.active];
      for(;;){
        assert.ok(roll(game,random));
        const before=structuredClone(game);
        const original=Math.random;
        let plan;
        try{
          Math.random=()=>assert.fail("Strategy accessed randomness");
          plan=decide(game.dice,game.rolls,{...player,computer});
        }finally{Math.random=original;}
        assert.deepEqual(game,before);
        if(plan.category){
          assert.ok(score(game,plan.category));
          break;
        }
        assert.ok(game.rolls<3&&plan.held.length===5&&!plan.held.every(Boolean));
        game.held=plan.held;
        assert.deepEqual(loadGame(JSON.stringify(game)),game);
      }
    }
    sum+=game.players.reduce((s,p)=>s+total(p).total,0);
  }
  results.push(sum/40);
}
console.log("Average scores on matched streams (Easy, Medium, Hard)",results);
assert.ok(results[0]<results[1]&&results[1]<results[2]);

// Pass the device only when a different person needs to pick it up.
const group=startGame(["One","Two","Computer"]);
group.players[2].computer="Easy";
for(const handoff of [true,false,true]){
  group.handoff=false;
  roll(group,()=>.2);
  score(group,"chance");
  assert.equal(group.handoff,handoff);
}
