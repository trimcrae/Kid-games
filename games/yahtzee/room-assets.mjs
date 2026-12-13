// Only warm the selected room. Reuse even an in-flight request when Enter
// is tapped, including on servers that require HTTP cache revalidation.
export const artwork={
  walnut:["salon","reflections"],
  christmas:["parlor","hearth-reflections"],
  pokemon:["center","center-reflections"],
  minecraft:["workshop","workshop-reflections"],
  hogwarts:["great_hall","great_hall-reflections"],
  cyberpunk:["alley","alley-reflections"],
  tron:["circuit","circuit-reflections"]
};
const asset=file=>new URL("art/rooms/"+file+"?v=20261213-winter1",import.meta.url);
async function loadGeometry(id){
  const response=await fetch(asset(id+".room.gz"),{credentials:"same-origin"});
  if(!response.ok||!response.body)throw Error("Blender room could not load.");
  return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
async function image(name){
  const art=new Image();
  art.decoding="async";
  art.src=asset(name+".webp").href;
  await art.decode();
  return art;
}

let warm=null;
function request(id){
  // Geometry remains playable under procedural lighting if art is slow.
  const geometry=loadGeometry(id);
  geometry.catch(()=>{if(warm?.geometry===geometry)warm=null;});
  const images=artwork[id].map(name=>image(name).catch(()=>null));
  return {id,geometry,images};
}
function supported(id){
  return Object.hasOwn(artwork,id)&&typeof DecompressionStream==="function";
}
export function prepareRoom(id){
  if(!supported(id)||warm?.id===id||navigator.connection?.saveData)return;
  warm=request(id);
}
export async function roomAssets(id){
  if(!supported(id))throw Error("Blender room format unavailable.");
  const {geometry,images}=warm?.id===id?warm:request(id);
  warm=null;
  let deadline;
  try{
    const late=new Promise(resolve=>{deadline=setTimeout(()=>resolve(null),5000);});
    const [buf,map,probe]=await Promise.all([geometry,...images.map(p=>Promise.race([p,late]))]);
    return {buf,map,probe};
  }finally{clearTimeout(deadline);}
}

// A WebGL-less browser can still use the camera projection with vector dice.
// Keep the independent CSS tray available if the artwork itself is unavailable.
export async function roomStill(id){
  if(!Object.hasOwn(artwork,id))return null;
  const current=warm?.id===id?warm:null;
  warm=null;
  return current?current.images[0]:image(artwork[id][0]).catch(()=>null);
}
export function focalLength(width,height){
  return width*Math.hypot(10.92,14.53)/(2*Math.max(8.1,3.92*width/height));
}
