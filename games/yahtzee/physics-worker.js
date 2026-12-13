
/* Loaded only by the Arcade game; no third-party network requests. */
importScripts("vendor/cannon-0.6.2.min.js");
const solver=import("./roll-physics.mjs?v=20261213-players1");
self.onmessage=async ({data})=>{
  try{
    const {rollWithRetries}=await solver;
    const roll=rollWithRetries(self.CANNON,data.held,data.previous);
    self.postMessage({roll},[roll.poses.buffer]);
  }catch(e){self.postMessage({error:String(e?.message||e)});}
};
