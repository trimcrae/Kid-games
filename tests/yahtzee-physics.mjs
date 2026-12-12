
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {simulateRoll,rollWithRetries,topFace} from '../games/yahtzee/roll-physics.mjs';
const C=createRequire(import.meta.url)('../games/yahtzee/vendor/cannon-0.6.2.min.js');
let seed=198113;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const flights=[];
let fullThrows=0,fullWithRebounds=0,confirmedRebounds=0;
let initialReruns=0,counts=Array(6).fill(0),max=0,maxDrift=0,maxTurn=0;
for(let n=0;n<200;n++){
  const held=Array.from({length:5},(_,i)=>i<n%5),prior=[1,5,3,5,2];
  let result=simulateRoll(C,held,prior,random);
  if(!result){initialReruns++;result=rollWithRetries(C,held,prior,random);}
  assert.ok(result.impactTimes.length>0);
  if(!held.some(Boolean)){fullThrows++;if(result.railRebounds.length)fullWithRebounds++;}
  for(const [at,die,toward,away] of result.railRebounds){
    assert.ok(at>0&&at<result.duration&&!held[die]);
    assert.ok(toward>1.1&&away>.45);
    confirmedRebounds++;
  }
  assert.equal(result.poses.length%35,0);
  const last=result.poses.length-35;
  max=Math.max(max,result.duration);
  for(let i=0;i<5;i++){
    if(held[i]){assert.equal(result.values[i],prior[i]);continue;}
    const startX=result.poses[i*7];
    let apex=0,travel=0,frames=0;
    for(let pos=i*7;pos<result.poses.length;pos+=35){
      const [x,y]=result.poses.subarray(pos,pos+2);
      if(frames++>8&&y<1.02)break;
      apex=Math.max(apex,y);travel=Math.max(travel,Math.abs(x-startX));
    }
    flights.push([apex,travel]);
    const base=last+7*i,end=result.poses.subarray(base,base+7);
    const face=topFace(C,new C.Quaternion(...end.subarray(3,7)));
    assert.equal(face.number,result.values[i]);
    assert.ok(face.up>.9993);
    // Validation samples from the last ~100 ms must already be nearly flat
    // and may not exhibit a late position or orientation snap.
    for(let k=1;k<=4;k++){
      const before=result.poses.subarray(base-k*35,base-k*35+7);
      const startFace=topFace(C,new C.Quaternion(...before.subarray(3,7)));
      assert.equal(startFace.number,face.number);
      const drift=Math.hypot(...[0,1,2].map(j=>before[j]-end[j]));
      const dot=Math.abs([3,4,5,6].reduce((sum,j)=>sum+before[j]*end[j],0));
      const turn=2*Math.acos(Math.min(1,dot))*180/Math.PI;
      assert.ok(drift<.025,"Late translational jump: "+drift);
      assert.ok(turn<2,"Late rotational jump: "+turn);
      maxDrift=Math.max(maxDrift,drift);
      maxTurn=Math.max(maxTurn,turn);
    }
    assert.ok(end[1]>.47&&end[1]<.90);
    assert.ok(Math.abs(end[0])<5.45&&Math.abs(end[2])<2.39);
    counts[face.number-1]++;
  }
}
assert.ok(counts.every(n=>n>50));
const median=axis=>flights.map(p=>p[axis]).sort((a,b)=>a-b)[flights.length>>1];
const medianApex=median(0),medianFlightAcross=median(1);
assert.ok(medianApex>2.25,"Entrance became a low drop");
assert.ok(medianFlightAcross>2.35,"Entrance no longer travels diagonally");
assert.ok(fullWithRebounds>=fullThrows*.65,"Too few full rolls actually rebound off the wood");
assert.ok(confirmedRebounds>=100,"Not enough physical reversals at the rail");
console.log(JSON.stringify({medianApex,medianFlightAcross,confirmedRebounds,fullWithRebounds,fullThrows,throws:200,firstAttemptRejected:initialReruns,faceCounts:counts,longestSimulatedSeconds:max,worstTerminalDrift:maxDrift,worstTerminalTurnDegrees:maxTurn}));
