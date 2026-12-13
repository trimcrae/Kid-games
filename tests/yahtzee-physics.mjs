
import assert from 'node:assert/strict';
import {openingOrder,openingPlayback} from '../games/yahtzee/rigid-playback.mjs';

import {createRequire} from 'node:module';
import {simulateRoll,rollWithRetries,topFace,trayDimensions,holdZ} from '../games/yahtzee/roll-physics.mjs';
// Two threes and two fives must each keep their original physical identity.
assert.deepEqual(openingOrder([5,3,1,3,5]),[2,1,3,0,4]);
const C=createRequire(import.meta.url)('../games/yahtzee/vendor/cannon-0.6.2.min.js');
let seed=198113;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const flights=[],postLandingTravel=[],postLandingTurns=[];
const {dieEdge,widthScale,depthScale}=trayDimensions;
let fullThrows=0,fullWithRebounds=0,confirmedRebounds=0;
let initialReruns=0,counts=Array(6).fill(0),max=0,maxDrift=0,maxTurn=0;
for(let n=0;n<120;n++){
  const held=Array.from({length:5},(_,i)=>i<n%5),prior=[1,5,3,5,2];
  let result=simulateRoll(C,held,prior,random);
  if(!result){initialReruns++;result=rollWithRetries(C,held,prior,random);}
  if(!held.some(Boolean)){
    const first=openingPlayback(result),order=openingOrder(result.values);
    assert.deepEqual(first.values,[...result.values].sort((a,b)=>a-b));
    assert.equal(first.duration,result.duration);
    assert.deepEqual(first.impactTimes,result.impactTimes);
    for(let frame=0;frame<result.poses.length;frame+=35){
      order.forEach((physical,i)=>{
        const src=frame+physical*7,dst=frame+i*7;
        assert.deepEqual(first.poses.subarray(dst,dst+7),result.poses.subarray(src,src+7));
      });
    }
  }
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
    if(held[i]){
      assert.equal(result.values[i],prior[i]);
      assert.equal(result.feltAt[i],null);
      assert.ok(Math.abs(result.poses[i*7+2]-holdZ)<.00001);
      continue;
    }
    const startX=result.poses[i*7];
    let apex=0,travel=0,frames=0;
    for(let pos=i*7;pos<result.poses.length;pos+=35){
      const [x,y]=result.poses.subarray(pos,pos+2);
      if(frames++>8&&y<1.02)break;
      apex=Math.max(apex,y);travel=Math.max(travel,Math.abs(x-startX));
    }
    flights.push([apex,travel]);
    const base=last+7*i,end=result.poses.subarray(base,base+7);
    // Ignore the airborne entrance: track felt-to-rest displacement and real
    // face changes while near the table, not spinning in midair.
    const feltAt=result.feltAt[i];
    assert.ok(feltAt>0&&feltAt<result.duration,"Die did not strike the felt");
    const start=Math.ceil(feltAt/result.frameSeconds)*35+i*7;
    let maxDistance=0,turns=0,lastFace=0;
    for(let j=start;j<=base;j+=35){
      const pose=result.poses.subarray(j,j+7);
      maxDistance=Math.max(maxDistance,Math.hypot(pose[0]-result.poses[start],pose[2]-result.poses[start+2]));
      const up=topFace(C,new C.Quaternion(...pose.subarray(3,7)));
      if(pose[1]<dieEdge*.76&&up.up>.85){
        const moving=Math.hypot(pose[0]-result.poses[j-35],pose[2]-result.poses[j-33])>dieEdge*.02;
        if(lastFace&&lastFace!==up.number&&moving)turns++;
        lastFace=up.number;
      }
    }
    postLandingTravel.push(maxDistance/dieEdge);
    postLandingTurns.push(turns);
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
    assert.ok(Math.abs(end[1]-(dieEdge/2-.01))<.037);
    assert.ok(Math.abs(end[0])<5.37*widthScale&&Math.abs(end[2])<2.145*depthScale);
    counts[face.number-1]++;
  }
}
assert.ok(counts.every(n=>n>35));
const median=axis=>flights.map(p=>p[axis]).sort((a,b)=>a-b)[flights.length>>1];
const medianApex=median(0),medianFlightAcross=median(1);
assert.ok(medianApex>2.25,"Entrance became a low drop");
assert.ok(medianFlightAcross>2.35,"Entrance no longer travels diagonally");
assert.ok(fullWithRebounds>=fullThrows*.65,"Too few full rolls actually rebound off the wood");
assert.ok(confirmedRebounds>=65,"Not enough physical reversals at the rail");
const medianTravel=[...postLandingTravel].sort((a,b)=>a-b)[postLandingTravel.length>>1];
const faceChanges=postLandingTurns.filter(n=>n>=1).length;
assert.ok(medianTravel>=1.20,"Dice are landing without rolling across the felt: "+medianTravel);
assert.ok(faceChanges>=postLandingTurns.length*.38,"Post-impact turns became too infrequent: "+faceChanges);
console.log(JSON.stringify({medianTravel,faceChanges,testedDice:postLandingTurns.length,medianApex,medianFlightAcross,confirmedRebounds,fullWithRebounds,fullThrows,throws:120,firstAttemptRejected:initialReruns,faceCounts:counts,longestSimulatedSeconds:max,worstTerminalDrift:maxDrift,worstTerminalTurnDegrees:maxTurn}));
