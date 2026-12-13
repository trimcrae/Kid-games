// Palettes are cosmetic. Never read them from turn state or the physics solver.
const rooms=[
  {id:"walnut",label:"Walnut Room",felt:0x426f59,rail:0x74594d,trim:0xc89552,edge:0x302722,base:0x1e1715,stitch:0xa09869,fastener:0xb08957,key:0xffd4a0,rim:0x8ddbde,glow:0,glowLevel:0,roughness:.60,coat:.11,
    flat:["#385f5e","#13373b","#d5a970","#563f39"]},
  {id:"pokemon",label:"Pokémon Center",felt:0xb4c3ea,rail:0xb32136,trim:0xffefdf,edge:0x20344b,base:0x7c2336,stitch:0x7d8fb2,fastener:0xffcab9,key:0xffebd7,rim:0x98bfff,glow:0xc03140,glowLevel:.08,roughness:.27,coat:.91,
    flat:["#415477","#232d4e","#fff0e6","#b3273d"]},
  {id:"minecraft",label:"Minecraft Workshop",felt:0xa5bc73,rail:0x906443,trim:0x9b8573,edge:0x373326,base:0x292f26,stitch:0x707a4c,fastener:0xc1b0a2,key:0xffce95,rim:0xa9cc85,glow:0,glowLevel:0,roughness:.74,coat:.10,
    flat:["#4f6730","#263719","#b29a75","#5b412e"]},
  {id:"cyberpunk",label:"Cyberpunk Neon Alley",felt:0xb080ae,rail:0x703c63,trim:0xf02c89,edge:0x362234,base:0x281629,stitch:0xec9b79,fastener:0xf6b178,key:0xffb3d8,rim:0xff9763,glow:0xfb1c90,glowLevel:.58,roughness:.31,coat:.83,
    flat:["#532849","#281631","#f560a5","#502339"]},
  {id:"tron",label:"TRON Grid",felt:0x6787a4,rail:0x172b3b,trim:0x4bf7ec,edge:0x203b4a,base:0x101c2b,stitch:0x349aab,fastener:0x86f5ee,key:0xd8faff,rim:0x32f5f4,glow:0x1debf4,glowLevel:.65,roughness:.36,coat:.72,
    flat:["#263b50","#162337","#62e5eb","#244858"]},
  {id:"christmas",label:"Christmas Parlor",felt:0x70b48d,rail:0x135238,trim:0xd9b56a,edge:0x291619,base:0x261910,stitch:0xcda664,fastener:0xe7c77a,key:0xffdcaa,rim:0xc9e9eb,glow:0xb77820,glowLevel:.05,roughness:.26,coat:.90,
    flat:["#285d41","#102e23","#d9b672","#2e1c16"]},
  {id:"hogwarts",label:"Hogwarts Great Hall",felt:0xa2a0be,rail:0x47444e,trim:0xc59652,edge:0x332542,base:0x231d2b,stitch:0xba925a,fastener:0xc4a275,key:0xffcc8e,rim:0xb4b9e7,glow:0xd19c51,glowLevel:.12,roughness:.64,coat:.26,
    flat:["#343753","#1c2339","#c5a171","#38303b"]},
];
const skins=[
  {id:"amber",label:"Amber Resin",body:0xc99357,held:0xf0b569,idle:0xd19a57,pip:0x161414,edge:0xa88c67,highlight:0xffd69b,roughness:.25,coat:.91,metalness:0,pipGlow:0,style:0,
    vector:[[249,235,212],[247,191,97],[221,202,177]],wells:["#1b1822","#2c2a31","#655149"]},
  {id:"pikachu",label:"Pikachu Yellow",body:0xffcf21,held:0xffd950,idle:0xffc721,pip:0x23130f,edge:0xc06b0c,highlight:0xffef85,roughness:.20,coat:.98,metalness:0,pipGlow:0,style:1,
    vector:[[255,203,25],[255,221,77],[255,210,22]],wells:["#1c1110","#2b1411","#533023"]},
  {id:"diamond",label:"Diamond Ore",body:0x25efdb,held:0x52fef1,idle:0x1dddd0,pip:0x041825,edge:0x097883,highlight:0xcdfffb,roughness:.17,coat:.91,metalness:.04,pipGlow:0,style:2,
    vector:[[25,225,209],[103,255,247],[34,227,219]],wells:["#020e1a","#051d26","#0a454a"]},
  {id:"plum",label:"Plum Acrylic",body:0x8a2457,held:0xad3c73,idle:0x932b62,pip:0xffead8,edge:0xb73d7d,highlight:0xfb9cda,roughness:.145,coat:1,metalness:.035,pipGlow:.14,style:3,
    vector:[[131,49,94],[157,70,119],[123,53,92]],wells:["#fff3e0","#ffd9d6","#e79daa"]},
  {id:"obsidian",label:"Cyan Obsidian",body:0x212b3c,held:0x354559,idle:0x283647,pip:0xbcf6f4,edge:0x188b9a,highlight:0x87f9f0,roughness:.23,coat:.71,metalness:.23,pipGlow:.27,style:4,
    vector:[[40,56,74],[61,80,98],[39,58,75]],wells:["#e9ffff","#bffdf7","#8bdade"]},
  {id:"holly",label:"Holly Resin",body:0xa92439,held:0xb72a40,idle:0x9c2639,pip:0xfff3d8,edge:0xc3975e,highlight:0xf48683,roughness:.17,coat:1,metalness:.04,pipGlow:.20,style:5,
    vector:[[169,36,57],[183,42,64],[156,38,57]],wells:["#fff8e7","#f9e6bc","#e7c593"]},
  {id:"spellbound",label:"Spellbound Gold",body:0x332149,held:0x482b63,idle:0x3b2851,pip:0xffdd91,edge:0x91622b,highlight:0xc08fdb,roughness:.25,coat:.84,metalness:.14,pipGlow:.22,style:6,
    vector:[[53,34,75],[70,45,102],[59,40,81]],wells:["#fff0bd","#ffdf93","#ce9856"]},
];
export const ROOM_OPTIONS=rooms.map(({id,label})=>({id,label}));
export const SKIN_OPTIONS=skins.map(({id,label})=>({id,label}));
export const roomFor=id=>rooms.find(r=>r.id===id)??rooms[0];
export const skinFor=id=>skins.find(s=>s.id===id)??skins[0];
const roomSkins=Object.freeze({
  walnut:"amber",pokemon:"pikachu",minecraft:"diamond",cyberpunk:"plum",
  tron:"obsidian",christmas:"holly",hogwarts:"spellbound",
});
export function skinForRoom(id){
  return skinFor(Object.hasOwn(roomSkins,id)?roomSkins[id]:"amber");
}
const hex=n=>"#"+n.toString(16).padStart(6,"0");
export function applyThemeVariables(stage,roomId,skinId){
  const room=roomFor(roomId),skin=skinFor(skinId);
  stage.dataset.room=room.id;
  stage.dataset.skin=skin.id;
  // The score sheet lives beside the game in the document.
  const target=stage.ownerDocument.body;
  for(const [key,value] of Object.entries({
    "--skin-face":hex(skin.body),"--skin-pip":hex(skin.pip),"--skin-edge":hex(skin.edge),"--skin-highlight":hex(skin.highlight),
    "--theme-felt-light":room.flat[0],"--theme-felt-dark":room.flat[1],"--theme-trim":room.flat[2],"--theme-case":room.flat[3]
  }))target.style.setProperty(key,value);
  return {room,skin};
}
