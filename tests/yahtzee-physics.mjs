
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {simulateRoll,rollWithRetries,topFace} from '../games/yahtzee/roll-physics.mjs';
const C=createRequire(import.meta.url)('../games/yahtzee/vendor/cannon-0.6.2.min.js');
let seed=198113;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
let initialReruns=0,counts=Array(6).fill(0),max=0;
for(let n=0;n<200;n++){
  const held=Array.from({length:5},(_,i)=>i<n%5),prior=[1,5,3,5,2];
  let result=simulateRoll(C,held,prior,random);
  if(!result){initialReruns++;result=rollWithRetries(C,held,prior,random);}
  assert.ok(result.impactTimes.length>0);
  assert.equal(result.poses.length%35,0);
  const last=result.poses.length-35;
  max=Math.max(max,result.duration);
  for(let i=0;i<5;i++){
    if(held[i]){assert.equal(result.values[i],prior[i]);continue;}
    const base=last+7*i,end=result.poses.subarray(base,base+7);
    const face=topFace(C,new C.Quaternion(...end.subarray(3,7)));
    assert.equal(face.number,result.values[i]);
    assert.ok(face.up>.972);
    assert.ok(end[1]>.47&&end[1]<.90);
    assert.ok(Math.abs(end[0])<5.45&&Math.abs(end[2])<2.39);
    counts[face.number-1]++;
  }
}
assert.ok(counts.every(n=>n>50));
console.log(JSON.stringify({throws:200,firstAttemptRejected:initialReruns,faceCounts:counts,longestSimulatedSeconds:max}));
