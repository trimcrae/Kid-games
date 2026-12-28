/* ===========================================================
   Photo Expedition — the animals.
   -----------------------------------------------------------
   Every creature is built from anatomical cross-sections, swept
   curves and primitives with procedural textures for stripes, spots and
   markings — no models are downloaded. A few parametric rigs
   cover the whole zoo:

     quad      four legs, neck, head, tail, plus extras (mane, trunk,
               tusks, horns, antlers, hump, ears of every size)
     blob      seals, sea lions, walruses: a body that flops along
     shelled   tortoise
     lizard    marine iguana
     upright   penguins
     bird      anything that flies (wings flap, feet tuck)
     fish      turtle, shark, clownfish, manta, whale
     flutter   butterflies
     outback   bounding marsupials, running birds and the dingo
     frog      crouching, springing and landing

   Then a little brain: wander, graze, follow the herd, and RUN if
   the photographer gets too close. The shyness is the tier's
   difficulty knob. Rare animals only come out at the time of day
   the field guide says.
   =========================================================== */

import { taperedCurve, blade, mergeForms } from './forms.mjs';
import { contour, coat, coatUV, hide } from './wildlife-surfaces.mjs?v=wildlife-4';
import { colouredForms, eyes, paint, flipper, carapace, reptileHead, fishBody, morphoWing } from './anatomy.mjs?v=australia-1';
import { outbackAnimal, animateOutback } from './outback-animals.mjs?v=australia-1';
import { australianBird } from './australian-birds.mjs?v=australia-1';
import { treefrog, animateFrog } from './treefrog.mjs?v=australia-1';
import { createWalkRig, updateWalk } from './locomotion.mjs?v=wildlife-4';
import { portrait, shoulder } from './portraits.mjs?v=wildlife-4';
import { makeGrazer, bindGrazer, animateGrazer } from './savanna.mjs?v=wildlife-4';
import { makeLegs } from './limbs.mjs?v=wildlife-4';

/* ---------------- textures ---------------- */
function scales(THREE, colour) {
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.fillStyle=colour;g.fillRect(0,0,128,128);
  for (let row=0;row<=16;row++) for(let col=-1;col<=16;col++) {
    const x=col*8+(row%2)*4, y=row*8;
    g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,y,8,8);
    g.fillStyle=colour;g.beginPath();g.ellipse(x+4,y+4,3.89,4.28,0,0,2*Math.PI);g.fill();
    g.fillStyle='rgba(243,217,152,.13)';g.fillRect(x+2,y+2,4,1);
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map,roughness:.8});
}

/* ---------------- species ---------------- */
/* Sizes are metres. len = body length, sh = shoulder height. */
export const SPECIES = {
  lion:      { rig: "quad", len: 1.9, sh: 1.05, w: 0.6, colour: "#c9a15c", belly: "#e0c48e", head: 0.42, snout: 0.5, neck: [0.35, 0.3], legs: 0.22, ears: 0.12, tail: [1.0, 0.06, "tuft"], mane: true, speed: 1.2, flee: 5.5, alert: 26, herd: 3, graze: 0.5, habitat: "dry" },
  elephant:  { rig: "quad", len: 4.2, sh: 3.1, w: 1.8, colour: "#8a8583", head: 0.9, snout: 0, neck: [0.2, 0.1], legs: 0.45, ears: 0.9, bigEars: true, tail: [1.4, 0.05], trunk: true, tusks: true, speed: 1.0, flee: 4.5, alert: 22, herd: 4, graze: 0.5, habitat: "any" },
  giraffe:   { rig: "quad", len: 2.36, sh: 3.05, w: 0.9, speed: 1.4, flee: 6, alert: 24, herd: 3, graze: 0.4, browse: true, habitat: "any" },
  zebra:     { rig: "quad", len: 1.74, sh: 1.4, w: 0.65, speed: 1.6, flee: 7, alert: 28, herd: 6, graze: 0.6, habitat: "dry" },
  jaguar:    { rig: "quad", len: 1.6, sh: 0.7, w: 0.5, colour: "#d9a441", pattern: ["rosettes", "#2a1a0a"], belly: "#f0e0c0", head: 0.34, snout: 0.4, neck: [0.3, 0.2], legs: 0.16, ears: 0.1, tail: [1.0, 0.05], speed: 1.3, flee: 7, alert: 34, herd: 1, graze: 0.2, habitat: "riverbank", rare: true },
  capybara:  { rig: "quad", len: 1.2, sh: 0.55, w: 0.5, colour: "#8a6a3a", head: 0.3, snout: 0.45, boxHead: true, neck: [0.15, 0.1], legs: 0.12, ears: 0.08, tail: null, speed: 0.8, flee: 3.5, alert: 12, herd: 4, graze: 0.6, habitat: "riverbank" },
  polarbear: { rig: "quad", len: 2.5, sh: 1.35, w: 0.9, colour: "#f3f1ea", head: 0.4, snout: 0.5, neck: [0.5, 0.15], legs: 0.28, ears: 0.1, tail: null, hump: 0.3, speed: 1.1, flee: 5.5, alert: 40, herd: 1, graze: 0.3, habitat: "any" },
  walrus:    { rig: "blob", len: 3.2, sh: 1.2, w: 1.5, colour: "#8a6a58", head: 0.5, tusks: true, whiskers: true, speed: 0.3, flee: 1.2, alert: 12, herd: 5, habitat: "shore" },
  arcticfox: { rig: "quad", len: 0.8, sh: 0.32, w: 0.25, colour: "#f8f8f8", head: 0.18, snout: 0.5, neck: [0.15, 0.3], legs: 0.06, ears: 0.1, tail: [0.5, 0.08], speed: 1.8, flee: 8, alert: 22, herd: 1, graze: 0.3, habitat: "any" },
  reindeer:  { rig: "quad", len: 1.7, sh: 1.0, w: 0.6, colour: "#9a8a76", belly: "#e0dcd0", head: 0.3, snout: 0.5, neck: [0.6, 0.6], legs: 0.13, ears: 0.12, antlers: 0.8, tail: [0.2, 0.05], speed: 1.3, flee: 6, alert: 20, herd: 5, graze: 0.6, habitat: "any" },
  tortoise:  { rig: "shelled", len: 1.4, sh: 0.6, w: 1.0, colour: "#5a5040", shell: "#4a4030", speed: 0.15, flee: 0.15, alert: 3, herd: 2, habitat: "any" },
  iguana:    { rig: "lizard", len: 1.2, sh: 0.2, w: 0.25, colour: "#2a2a28", speed: 0.6, flee: 2.5, alert: 8, herd: 5, habitat: "shore" },
  booby:     { rig: "bird", len: 0.8, span: 1.6, colour: "#8a7a5a", belly: "#ffffff", beak: "#6a7a8a", feet: "#3aa0ff", perch: "ground", speed: 9, alert: 10, herd: 3, habitat: "shore" },
  sealion:   { rig: "blob", len: 2.2, sh: 0.8, w: 0.9, colour: "#5a4030", head: 0.35, ears: true, speed: 0.6, flee: 2.5, alert: 8, herd: 4, habitat: "shore" },
  snowleopard: { rig: "quad", len: 1.3, sh: 0.6, w: 0.45, colour: "#d8d4cc", pattern: ["rosettes", "#3a3630"], head: 0.3, snout: 0.4, neck: [0.3, 0.2], legs: 0.15, ears: 0.09, tail: [1.1, 0.09], speed: 1.4, flee: 8, alert: 45, herd: 1, graze: 0.1, habitat: "ridge", rare: true },
  yak:       { rig: "quad", len: 2.3, sh: 1.5, w: 1.0, colour: "#2a221c", pattern: ["shaggy", "#000"], head: 0.4, snout: 0.5, neck: [0.4, 0.1], legs: 0.25, ears: 0.1, horns: "curved", hump: 0.35, skirt: true, tail: [0.6, 0.15], speed: 0.9, flee: 4, alert: 16, herd: 4, graze: 0.7, habitat: "any" },
  monal:     { rig: "bird", len: 0.6, span: 1.0, colour: "#1a4a8a", belly: "#0a2a1a", beak: "#4a4a4a", feet: "#6a6a4a", perch: "ground", iridescent: true, speed: 7, alert: 12, herd: 2, habitat: "any" },
  redpanda:  { rig: "quad", len: 0.6, sh: 0.3, w: 0.25, colour: "#b5451b", belly: "#2a1a10", head: 0.17, snout: 0.35, faceWhite: true, neck: [0.1, 0.2], legs: 0.06, ears: 0.08, tail: [0.5, 0.09, "bands"], speed: 0.9, flee: 4, alert: 14, herd: 1, graze: 0.4, habitat: "trees" },
  camel:     { rig: "quad", len: 2.6, sh: 2.0, w: 0.9, slope: 0.1, colour: "#c8a06a", head: 0.36, snout: 0.6, neck: [1.2, 0.6], legs: 0.16, ears: 0.1, hump: 0.7, tail: [0.6, 0.04, "tuft"], speed: 1.2, flee: 5, alert: 16, herd: 4, graze: 0.4, habitat: "any" },
  fennec:    { rig: "quad", len: 0.4, sh: 0.2, w: 0.15, colour: "#e8d4a8", head: 0.12, snout: 0.5, neck: [0.08, 0.3], legs: 0.04, ears: 0.14, bigEars: true, tail: [0.3, 0.05], speed: 2.2, flee: 9, alert: 20, herd: 1, graze: 0.3, habitat: "any", rare: true },
  vulture:   { rig: "bird", len: 0.7, span: 1.7, colour: "#f0ede0", belly: "#f0ede0", wingtips: "#1a1a1a", beak: "#e0b030", feet: "#b0a080", perch: "sky", speed: 10, alert: 20, herd: 2, habitat: "any" },
  bison:     { rig: "quad", len: 3.0, sh: 1.8, w: 1.1, colour: "#4a3220", pattern: ["shaggy", "#000"], head: 0.55, snout: 0.5, neck: [0.5, -0.1], legs: 0.25, ears: 0.1, horns: "short", hump: 0.6, beard: true, tail: [0.6, 0.05, "tuft"], speed: 1.0, flee: 6, alert: 20, herd: 6, graze: 0.7, habitat: "meadow" },
  elk:       { rig: "quad", len: 2.4, sh: 1.5, w: 0.7, colour: "#8a6a4a", belly: "#c0a888", head: 0.32, snout: 0.5, neck: [0.9, 0.7], legs: 0.14, ears: 0.14, antlers: 1.2, tail: [0.15, 0.05], speed: 1.5, flee: 7, alert: 26, herd: 4, graze: 0.6, habitat: "meadow" },
  grizzly:   { rig: "quad", len: 2.1, sh: 1.1, w: 0.9, colour: "#6a4a2a", head: 0.38, snout: 0.5, neck: [0.4, 0.2], legs: 0.26, ears: 0.1, hump: 0.4, tail: null, speed: 1.2, flee: 6, alert: 38, herd: 1, graze: 0.5, habitat: "meadow", rare: true },
  eagle:     { rig: "bird", len: 0.9, span: 2.1, colour: "#3a2a1a", belly: "#3a2a1a", headWhite: true, beak: "#f0c020", feet: "#f0c020", perch: "tree", speed: 12, alert: 24, herd: 1, habitat: "any" },
  emperor:   { rig: "upright", len: 0.5, sh: 1.15, w: 0.45, colour: "#1a1a22", belly: "#ffffff", cheek: "#f0c030", speed: 0.5, flee: 1.5, alert: 5, herd: 8, habitat: "ice" },
  seal:      { rig: "blob", len: 2.8, sh: 0.8, w: 1.1, colour: "#6a6a68", pattern: ["spots", "#3a3a3a"], head: 0.35, speed: 0.2, flee: 0.8, alert: 5, herd: 3, habitat: "ice" },
  toucan:    { rig: "bird", len: 0.55, span: 1.0, colour: "#111111", belly: "#ffffff", beak: "#ff8c1a", bigBeak: true, feet: "#4a6a9a", perch: "tree", speed: 8, alert: 14, herd: 2, habitat: "trees" },
  macaw:     { rig: "bird", len: 0.8, span: 1.1, colour: "#e0202a", belly: "#e0202a", wingtips: "#2050e0", wingMid: "#f0c020", beak: "#e8e0d0", longTail: true, feet: "#4a4a4a", perch: "tree", speed: 9, alert: 14, herd: 3, habitat: "trees" },
  morpho:    { rig: "flutter", len: 0.15, colour: "#2a7fff", speed: 1.5, alert: 3, herd: 3, habitat: "any", rare: true },
  turtle:    { rig: "fish", shape: "turtle", len: 1.1, colour: "#4a6a3a", shell: "#5a5a3a", speed: 1.0, flee: 2.2, alert: 6, herd: 1, habitat: "water" },
  clownfish: { rig: "fish", shape: "fish", len: 0.12, colour: "#ff7a1a", pattern: ["bands", "#ffffff"], speed: 0.6, flee: 1.5, alert: 2.5, herd: 6, habitat: "coral", tiny: true },
  reefshark: { rig: "fish", shape: "shark", len: 1.5, colour: "#8a9aa0", belly: "#e0e8e8", speed: 2.2, flee: 4, alert: 8, herd: 1, habitat: "water" },
  manta:     { rig: "fish", shape: "manta", len: 4.5, colour: "#2a2a30", belly: "#e8e8ea", speed: 2.4, flee: 3.5, alert: 6, herd: 1, habitat: "water", rare: true },
  humpback:  { rig: "fish", shape: "whale", len: 14, colour: "#2a2f38", belly: "#c8ccd0", speed: 3, flee: 3, alert: 10, herd: 1, habitat: "sea", breach: true, rare: true },
  kangaroo:  { rig: "outback", len: 1.95, sh: 1.13, w: .49, speed: 1.72, flee: 5.8, alert: 20, herd: 4, graze: .44, habitat: "dry" },
  emu:       { rig: "outback", len: 1.08, sh: 1.24, w: .56, speed: 1.2, flee: 4.35, alert: 20, herd: 3, graze: .45, habitat: "dry" },
  dingo:     { rig: "outback", len: 1.11, sh: .59, w: .24, speed: 1, flee: 2.65, alert: 23, herd: 2, graze: .28, habitat: "dry" },
  galah:     { rig: "bird", len: .37, span: .77, speed: 5, flee: 6, alert: 6, herd: 4, perch: "ground", habitat: "dry" },
  cassowary: { rig: "outback", len: 1.1, sh: 1.14, w: .58, speed: 1.04, flee: 4.1, alert: 12, herd: 2, graze: .55, habitat: "any" },
  kookaburra:{ rig: "bird", len: .44, span: .83, speed: 4.2, flee: 6, alert: 5, herd: 2, perch: "ground", habitat: "any" },
  treefrog:  { rig: "frog", len: .13, sh: .055, w: .07, speed: .3, flee: .76, alert: 1, herd: 2, tiny: true, graze: .65, habitat: "riverbank" },
  ulysses:   { rig: "flutter", len: .079, colour: "#1f91fd", speed: 1.12, alert: 2, herd: 3, habitat: "riverbank", tiny: true }
};

/* ---------------- builders ---------------- */
export function makeCreature(THREE, id, materials = new Map()) {
  const S = { ...SPECIES[id] };
  if (S.rig === "outback") return outbackAnimal(THREE, id, S);
  if (S.rig === "frog") return treefrog(THREE, S);
  if (id === "galah" || id === "kookaburra") return australianBird(THREE, id, S);
  if(id==='giraffe'||id==='zebra') return makeGrazer(THREE,id,S);
  if (S.rig === 'quad') {
    const feline=['lion','jaguar','snowleopard','arcticfox','fennec','redpanda'].includes(id);
    S.head *= S.trunk ? .94 : feline ? .72 : .84;
    S.legs *= feline ? .68 : S.trunk ? .82 : .9;
  }
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
  const g = new THREE.Group();
  const parts = { legs: [], knees: [], legSpecs: [], wings: [], head: null, neck: null, tail: null, jaw: null, fins: [] };
  const M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = false; return m; };
  let skin;
  if (S.rig === 'quad') {
    if (!materials.has(id)) materials.set(id, coat(THREE,S,id));
    skin = materials.get(id);
  } else if (S.rig === 'blob') {
    if (!materials.has(id)) materials.set(id, hide(THREE,S,id));
    skin = materials.get(id);
  } else if (S.rig==='shelled' || S.rig==='lizard' || S.shape==='turtle') {
    skin=scales(THREE,S.colour);
  }
  const plain = std({ color: S.colour });
  const dark = std({ color: 0x1a1612 });
  const iris = ['lion','jaguar','snowleopard','eagle'].includes(id) ? '#9c702a' : '#403025';
  const addEyes = (parent, skull, r, y, z) => eyes(THREE,parent,skull,r,y,z,iris);
  let radius = S.len * 0.6, height = S.sh || S.len, eyeY = S.sh || S.len * 0.5;

  if (S.rig === "quad") {
    g.rotation.order='YXZ';
    const bodyY = S.sh * 0.78;
    // body radii: a real body is deeper than it is wide and never rounder than it is long,
    // so the depth is capped by the length.
    const bw = S.w * 0.58, bh = Math.min(S.sh * (id==='capybara'?.41:id==='grizzly'?.36:.3), S.len * 0.23), bl = S.len * 0.5;
    const cat = ['lion','jaguar','snowleopard','arcticfox','fennec','redpanda'].includes(id);
    const heavy = S.trunk || ['capybara','polarbear','grizzly','yak','bison'].includes(id);
    const profile = [[-1,0,0,0],[-.85,.66,.68,.68],[-.55,1,.93,heavy?.93:.8],[-.18,heavy?1.04:.84,.91,cat?.65:.9],[.2,1.01,1,1.03],[.55,.98,1.06,.91],[.82,.69,.87,.69],[1,0,0,0]];
    const bodyGeo = contour(THREE,profile.map(([z,w,top,bottom])=>[z*bl,w*bw,top*bh,bottom*bh,(S.slope||0)*z*bl*.7]));
    coatUV(bodyGeo,id);
    const body = M(bodyGeo, skin, 0, bodyY, 0);
    g.add(body);
    if (S.hump || S.skirt) {
      // Grow the silhouette directly from the shoulder instead of placing
      // a second sphere on top. Camels peak centrally, bison at the withers.
      const p=bodyGeo.attributes.position;
      for(let i=0;i<p.count;i++) {
        const x=p.getX(i)/bw,y=p.getY(i)/bh,z=p.getZ(i)/bl;
        const offset=(z-(id==='camel'?.01:.46))/(id==='camel'?.31:.45);
        let lift=(S.hump-bh*(id==="grizzly"?.64:.31))*Math.exp(-offset*offset)*Math.max(0,y)**2;
        if(S.skirt && y<.4)lift-=Math.max(0,.44-y)*bh*.57*(.88+.12*Math.sin(47*z+4*x));
        p.setY(i,p.getY(i)+lift);
      }
      bodyGeo.computeVertexNormals();
    }
    // Each limb is a continuous skin from shoulder or hip to the foot.
    const hoofed = ['reindeer','yak','camel','bison','elk'].includes(id);
    const walkLegs = makeLegs(THREE,id,S,skin,body,bodyY,bw,bh,bl,hoofed);
    for(const leg of walkLegs) {
      const limb=leg.upper.parent;
      g.add(limb);parts.legs.push(limb);
    }
    parts.walk=createWalkRig(THREE,walkLegs);
    // neck + head
    const [nl, na] = S.neck;
    const neck = new THREE.Group(); neck.position.set(0, bodyY + bh * 0.3 + (S.slope ? bl * Math.sin(S.slope) * 0.8 : 0), bl * (id==="capybara"?.76: .81));
    // na is the neck's elevation above horizontal: the neck mesh runs along +y,
    // so tip it forward (towards +z, the way the animal faces) by 90° minus na
    neck.rotation.x = Math.PI / 2 - na;
    const {head,h} = portrait(THREE,id,S,skin,parts,M,std);
    const fox=id==='fennec'||id==='arcticfox';
    neck.add(M(shoulder(THREE,id,S,skin,bw,bh),skin));
    head.position.set(0,nl,0);
    head.rotation.x=-neck.rotation.x+parts.headPitch;
    if (S.trunk) {
      // Curl the tip clear of the ground, with narrowing folds along the trunk.
      const points=[[0,-.15,.73],[0,-1.1,1.06],[.12,-2.2,1.07],[.31,-2.56,1.39],[.39,-2.45,1.67]];
      const geo=taperedCurve(THREE,points,.345,.096,96,12);
      const p=geo.attributes.position,curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
      for(let i=0;i<=96;i++) {
        const centre=curve.getPointAt(i/96),fold=1+.035*Math.cos(i*Math.PI/2);
        for(let j=0;j<=12;j++){
          const k=i*13+j,v=new THREE.Vector3().fromBufferAttribute(p,k).sub(centre).multiplyScalar(fold).add(centre);
          p.setXYZ(k,v.x,v.y,v.z);
        }
      }
      geo.computeVertexNormals();
      coatUV(geo,id,"face");
      const tr=M(geo.scale(h,h,h),skin);head.add(tr);parts.trunk=tr;
    }
    if (S.tusks) for (const sx of [-1, 1]) head.add(M(taperedCurve(THREE,[[sx*S.head*.48,-S.head*.4,S.head*.6],[sx*S.head*.58,-S.head*.65,S.head*1.3],[sx*S.head*.62,-S.head*.45,S.head*2]],S.head*.105,.008,14,8),std({color:'#ede2c5',roughness:.5})));
    if (S.horns) for(const sx of [-1,1]){const reach=S.horns==='curved'?1.6:1.1;head.add(M(taperedCurve(THREE,[[sx*h*.65,h*.5,0],[sx*h*reach,h*.7,-h*.1],[sx*h*(reach+.2),h*1.3,-h*.2],[sx*h*(reach-.1),h*1.7,-h*.13]],h*.18,.004,18,10),std({color:'#b5aa91',roughness:.7})))}
    if (S.antlers) {
      const mat = std({ color: "#6a5238" });
      for (const sx of [-1, 1]) {
        const a=S.antlers,x=sx*h*.45,y=h*.7,z=-h*.2;
        const points=[[x,y,z],[x+sx*a*.2,y+a*.45,z-a*.18],[x+sx*a*.47,y+a*.78,z-a*.4],[x+sx*a*.5,y+a,z-a*.6]];
        const beam=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        const rack=[taperedCurve(THREE,points,.047,.006,18,9)];
        for(let i=0;i<4;i++) {
          const b=beam.getPointAt((i+1)/5);
          rack.push(taperedCurve(THREE,[b.toArray(),[b.x+sx*a*.085,b.y+a*.16,b.z+a*.14],[b.x+sx*a*.12,b.y+a*.29,b.z+a*.19]],.025,.003,10,7));
        }
        head.add(M(mergeForms(THREE,rack),mat));
      }
    }
    neck.add(head); g.add(neck); parts.neck = neck; parts.head = head; parts.neckAngle = na; parts.browse = !!S.browse;
    // tail
    if (S.tail) {
      const [tl, tr, style] = S.tail;
      const tail = new THREE.Group(); tail.position.set(0, bodyY + bh * 0.35 - (S.slope ? bl * Math.sin(S.slope) * 0.8 : 0), -bl * 0.92); tail.rotation.x = S.rig === "quad" && (id === "arcticfox" || id === "redpanda" || id === "snowleopard" || id === "fennec") ? 0.7 : 0.3;
      const bushy=fox || style==='bands' || id==='snowleopard';
      if (bushy) {
        const geo=contour(THREE,[[-1,0,0,0,.03],[-.93,.51,.51,.51,-.035],[-.72,.91,.91,.91,-.145],[-.54,.93,.93,.93,-.167],[-.25,.68,.68,.68,-.14],[0,.43,.43,.43,-.02],[.09,0,0,0,.02]]
          .map(([z,w,a,b,y])=>[z*tl,w*tr,a*tr,b*tr,y*tl]),30,12);
        paint(THREE,geo,(x,y,z)=>{
          const colour = new THREE.Color(S.colour);
          if(style==='bands' || id==='snowleopard') colour.lerp(new THREE.Color('#412d26'),THREE.MathUtils.smoothstep(Math.sin(36*z/tl),-.3,.4)*.84);
          else if(id==='fennec' && z<-.8*tl) colour.multiplyScalar(.2);
          return colour;
        });
        tail.rotation.x=id==="redpanda"?-.24:-.062;
        tail.add(M(geo,std({vertexColors:true,bumpMap:skin.bumpMap,bumpScale:.021})));
      } else {
        const reach=Math.min(tl,tail.position.y*.96);
        tail.rotation.x=0;
        const points=[[0,0,tl*.09],[0,-reach*.21,-tl*.16],[tl*.04,-reach*.57,-tl*.216],
          [tl*.092,-reach*.82,-tl*.265],[tl*.139,-reach*.922,-tl*.38],[tl*.171,-reach*.873,-tl*.493]];
        tail.add(M(taperedCurve(THREE,points,tr*.73,tr*.36,24,10),plain));
        if(style==='tuft') {
          const locks=[];
          const length=.127;
          for(let i=0;i<15;i++) {
            const a=i*2.39996, w=tr*Math.sqrt(i/15), x=w*Math.cos(a), z=w*Math.sin(a);
            const tip=[tl*.193+x*.8,-reach*(.86-length*(1-i/28))+z*.49,tl*(-.5-length*.74)+z*.66];
            locks.push(taperedCurve(THREE,[points[4],[points[5][0]+x*.47,points[5][1]+z*.63,points[5][2]],tip],tr*.368,.0004,7,5));
          }
          tail.add(M(mergeForms(THREE,locks),dark));
        }
        else tail.add(M(new THREE.SphereGeometry(tr*.365,10,8),plain,...points[5]));
      }
      g.add(tail); parts.tail = tail;
    }
    radius = Math.max(S.len * 0.55, bw); height = S.sh + (S.neck[0] * Math.sin(S.neck[1] + 0.3)) + S.head; eyeY = S.sh * 0.9 + S.neck[0] * Math.sin(S.neck[1]);
    parts.bodyY = bodyY;
  }
  else if (S.rig === "blob") {
    const seaLion=id==='sealion',h=S.head;
    // A tapering rump and a raised shoulder distinguish a sea lion from
    // the lower, broad-necked true seal and the walrus's heavy chest.
    const profile=[[-.5,0,0,0,.18],[-.43,.2,.18,.13,.23],[-.22,.46,.43,.27,.36],[.08,.5,.48,.38,.43],[.28,seaLion?.32:.43,seaLion?.54:.41,.31,seaLion?.56:.47],[.42,.2,.27,.19,seaLion?.72:.55],[.46,0,0,0,seaLion?.72:.55]];
    const body=M(contour(THREE,profile.map(([z,w,top,bottom,y])=>[z*S.len,w*S.w,top*S.sh,bottom*S.sh,y*S.sh]),24,20),skin);g.add(body);
    const head = new THREE.Group(); head.position.set(0,S.sh*(seaLion?.91:.76),S.len*.4);
    const hp=[[-.8,0,0,0,0],[-.5,.66,.71,.64,0],[0,.8,.74,.66,0],[.5,.63,.43,.44,-.08],[1,.5,.28,.3,-.12],[1.15,0,0,0,-.12]];
    const skull=M(contour(THREE,hp.map(p=>p.map(v=>v*h)),20,16),skin);
    head.add(skull);
    addEyes(head,skull,h*.13,h*.16,h*.44);
    const muzzle=[];
    for(const sx of [-1,1]) {
      muzzle.push([new THREE.SphereGeometry(1,12,8).scale(h*.3,h*.23,h*.29).translate(sx*h*.24,-h*.17,h*.77),S.tusks?'#b39a7d':S.colour]);
      muzzle.push([new THREE.SphereGeometry(1,8,6).scale(h*.085,h*.08,h*.04).translate(sx*h*.11,-h*.02,h*1.035),'#201b17']);
    }
    head.add(M(colouredForms(THREE,muzzle),std({vertexColors:true,roughness:.7})));
    if (S.tusks) for (const sx of [-1, 1]) head.add(M(taperedCurve(THREE,[[sx*h*.33,-h*.26,h*.84],[sx*h*.37,-h*.93,h*.88],[sx*h*.35,-h*1.55,h*.96]],h*.1,.005,12,7),std({color:'#eee3c9',roughness:.48})));
    if (S.ears) for (const sx of [-1, 1]) head.add(M(new THREE.SphereGeometry(S.head * 0.15, 5, 4), skin, sx * S.head * 0.8, S.head * 0.3, 0));
    {const whiskers=[];for(const sx of [-1,1])for(let i=0;i<4;i++)whiskers.push(taperedCurve(THREE,[[sx*h*.25,-h*.2,h*.93],[sx*h*.7,-h*(.2+i*.06),h*1.08],[sx*h*1.1,-h*(.25+i*.11),h*.94]],h*(S.whiskers?.012:.006),.001,6,4));head.add(M(mergeForms(THREE,whiskers),std({color:'#c8baa0'})))}
    g.add(head); parts.head = head;
    for (const sx of [-1, 1]) {
      const geo=flipper(THREE,S.len*(seaLion?.34:.25),S.len*.15,S.sh*.062,S.len*.09,sx);
      const fin=M(geo,skin,sx*S.w*.22,S.sh*.15,S.len*.12);
      g.add(fin);parts.fins.push(fin);
    }
    const hind=[];for(const sx of [-1,1]){const f=blade(THREE,S.len*.18,S.w*.34,S.sh*.03);f.rotateY(Math.PI+sx*.46);f.translate(sx*S.w*.06,S.sh*.15,-S.len*.42);hind.push(f)}
    g.add(M(mergeForms(THREE,hind),std({color:S.colour,side:THREE.DoubleSide})));
    radius = S.len * 0.55; height = S.sh; eyeY = S.sh * 0.75;
  }
  else if (S.rig === "shelled") {
    const shell=carapace(THREE,false,S.w*.55,S.sh*.66,S.len*.5);
    shell.position.y=S.sh*.34;g.add(shell);
    const under=M(new THREE.SphereGeometry(1,24,12),plain,0,S.sh*.35,0);
    under.scale.set(S.w*.545,S.sh*.24,S.len*.495);g.add(under);
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const leg = new THREE.Group();
      leg.position.set(sx*S.w*.32,S.sh*.42,sz*S.len*.23);
      const forms=[[taperedCurve(THREE,[[0,0,0],[sx*.11,-.1,sz*.05],[sx*.135,-S.sh*.35,sz*.09]],.128,.102,10,10),S.colour]];
      for (let i=-1;i<=1;i++) forms.push([taperedCurve(THREE,
        [[sx*.14+i*.05,-.17,sz*.09],[sx*.14+i*.06,-.22,sz*.16],[sx*.14+i*.07,-.245,sz*.2]],.024,.003,5,5),'#c8ae84']);
      leg.add(M(colouredForms(THREE,forms),std({vertexColors:true})));
      g.add(leg);parts.legs.push(leg);
    }
    const neck=new THREE.Group();neck.position.set(0,S.sh*.35,S.len*.38);
    neck.rotation.x=Math.PI/2-.5;
    neck.add(M(taperedCurve(THREE,[[0,0,0],[0,.22,.025],[0,.47,0]],.138,.089,16,12),skin));
    const head=reptileHead(THREE,.15,skin);
    head.position.y=.47;head.rotation.x=-neck.rotation.x;
    neck.add(head);g.add(neck);parts.neck=neck;parts.head=head;parts.neckAngle=.5;
    radius=S.len*.55;height=S.sh;eyeY=S.sh*.6;
  }
  else if (S.rig === "lizard") {
    const body=contour(THREE,[[-.43,.055,.05,.05,.1],[-.2,.108,.104,.094,.11],
      [.03,.13,.113,.103,.111],[.24,.091,.086,.078,.13],[.39,.065,.065,.06,.15]]);
    g.add(M(body,skin));
    const tail = new THREE.Group(); tail.position.set(0,.1,-.38);
    tail.add(M(taperedCurve(THREE,[[0,0,0],[0,-.045,-.4],[.11,-.08,-.86]],.075,.004,18,10),skin));
    g.add(tail);parts.tail=tail;
    const head=reptileHead(THREE,.109,skin);head.position.set(0,.15,.42);g.add(head);parts.head=head;
    const crest=[];
    for(let i=0;i<20;i++) {
      const z=.4-i*.04,h=.035+.069*Math.cos(i*.41)**2*(1-i/20),y=.202+z*.055;
      crest.push(taperedCurve(THREE,[[0,y-.04,z],[0,y+.02,z-.005],[0,y+h,z-.025]],.025,.001,5,5));
    }
    g.add(M(mergeForms(THREE,crest),std({color:'#665b4d'})));
    for (const [sx,sz] of [[-1,1],[1,1],[-1,-1],[1,-1]]) {
      const leg=new THREE.Group();leg.position.set(sx*.074,.12,sz*.2);
      const limbs=[taperedCurve(THREE,[[0,0,0],[sx*.115,-.02,-sz*.04],[sx*.15,-.095,sz*.05]],.049,.02,10,8)];
      for(let i=-2;i<=2;i++) limbs.push(taperedCurve(THREE,
        [[sx*.15,-.095,sz*.05],[sx*.169+i*.019,-.109,sz*.09],[sx*.18+i*.029,-.115,sz*(.137-i*i*.009)]],.009,.002,5,4));
      leg.add(M(mergeForms(THREE,limbs),skin));g.add(leg);parts.legs.push(leg);
    }
    radius=S.len*.5;height=S.sh*1.2;eyeY=S.sh*.7;
  }
  else if (S.rig === "upright") {
    const geo=contour(THREE,[[.04,0,0,0,0],[.14,.16,.125,.14,-.06],[.41,.228,.19,.22,0],
      [.69,.215,.173,.22,.015],[.89,.146,.136,.145,.02],[1.06,.09,.09,.1,-.01],[1.12,0,0,0,0]]);
    geo.rotateX(-Math.PI/2);
    paint(THREE,geo,(x,y,z)=>{
      const belly=new THREE.Color('#f5f3e9').lerp(new THREE.Color('#f8ad34'),THREE.MathUtils.smoothstep(y,.72,.98));
      return new THREE.Color(S.colour).lerp(belly,THREE.MathUtils.smoothstep(z,.023,.087));
    });
    g.add(M(geo,std({vertexColors:true})));
    const head=new THREE.Group();head.position.set(0,1.05,.028);
    const crown=paint(THREE,new THREE.SphereGeometry(.147,30,20),(x,y,z)=>{
      const patch=Math.exp(-((z+.035)**2/.002+(y+.067)**2/.005));
      return new THREE.Color(S.colour).lerp(new THREE.Color(S.cheek),Math.min(1,patch*2));
    });
    const skull=M(crown,std({vertexColors:true}));head.add(skull);
    const bill=contour(THREE,[[.09,.05,.041,.04,0],[.17,.032,.031,.02,-.01],[.28,.014,.017,.016,-.016],[.32,0,0,0,-.034]],16,10);
    paint(THREE,bill,(x,y,z)=>new THREE.Color(y<-.012&&z<.26?'#db794a':'#201e26'));
    head.add(M(bill,std({vertexColors:true})));
    addEyes(head,skull,.017,.02,.089);g.add(head);parts.head=head;
    for (const sx of [-1,1]) {
      const wing=flipper(THREE,.58,.16,.033,.11,sx).rotateZ(-sx*Math.PI/2);
      const w=M(wing,plain,sx*.185,.779,.01);g.add(w);parts.wings.push(w);
      const foot=M(new THREE.SphereGeometry(1,12,8),dark,sx*.091,.046,.058);
      foot.scale.set(.082,.047,.147);g.add(foot);
    }
    radius=S.w*.6;height=S.sh;eyeY=S.sh*.95;
  }
  else if (S.rig === "bird") {

    const breadth=id==='booby'?.18:id==='eagle'?.25:.22;
    const bodyGeo=contour(THREE,[[-.45,0,0,0,0],[-.28,breadth*.7,.13,.12,0],[-.07,breadth,.22,.2,0],[.18,breadth*.92,.25,.21,.015],[.35,breadth*.57,.2,.13,.045],[.48,0,0,0,.08]].map(p=>p.map(v=>v*S.len)),22,16);
    const bp=bodyGeo.attributes.position,bodyColours=[];
    for(let i=0;i<bp.count;i++) {
      const c=new THREE.Color(S.colour),pale=new THREE.Color(S.belly||S.colour);
      const belly=Math.max(0,Math.min(1,(-bp.getY(i)/S.len+.06)*7));c.lerp(pale,belly);
      bodyColours.push(c.r,c.g,c.b);
    }
    bodyGeo.setAttribute('color',new THREE.Float32BufferAttribute(bodyColours,3));
    g.add(M(bodyGeo,std({vertexColors:true})));
    const head = new THREE.Group(); head.position.set(0, S.len * 0.2, S.len * 0.42);
    const birdHead=new THREE.SphereGeometry(S.len*.16,30,22);
    paint(THREE,birdHead,(x,y,z)=>{
      x/=S.len;y/=S.len;z/=S.len;
      const face=new THREE.Color(S.headWhite?'#eeeade':S.iridescent?'#16836a':S.colour);
      if (id==='macaw' || id==='toucan') {
        const cheek=Math.exp(-((x-.14)**2/.008+(y-.025)**2/.005+(z-.065)**2/.006));
        face.lerp(new THREE.Color(S.bigBeak?'#3faad6':'#f5e6d4'),Math.min(1,cheek*1.8));
        if(S.bigBeak && y<-.04 && z>0) face.set('#f4ecd8');
      }
      if(id==='vulture' && z>.035)face.set('#eaad28');
      return face;
    });
    const skull=M(birdHead,std({vertexColors:true,metalness:S.iridescent?.24:0}));
    head.add(skull);
    if (S.iridescent) {
      const crest=[];
      for(let i=-2;i<=2;i++) crest.push(taperedCurve(THREE,
        [[0,.14,0],[i*.01,.22,-.06],[i*.025,.24,-.13]],.013,.006,7,5));
      head.add(M(mergeForms(THREE,crest).scale(S.len,S.len,S.len),std({color:'#248376'})));
    }
    const beakLen = S.len * (id==='booby'?.31:.18);
    if(S.bigBeak||['eagle','macaw','vulture'].includes(id)) {
      const profile=S.bigBeak?[[.1,.06,.09,.04,-.035],[.24,.085,.12,.045,-.04],[.49,.074,.11,.04,-.05],[.72,.041,.065,.023,-.05],[.86,0,0,0,-.07]]:[[.1,.055,.045,.032,0],[.19,.05,.055,.032,-.005],[.27,.027,.04,.022,-.025],[.32,.014,.014,.017,-.053],[.34,0,0,0,-.07]];
      const geo=contour(THREE,profile.map(p=>p.map(v=>v*S.len)),18,12),p=geo.attributes.position,colours=[];
      for(let i=0;i<p.count;i++) {
        const z=p.getZ(i)/S.len,y=p.getY(i)/S.len;
        const c=new THREE.Color(S.beak);
        if(S.bigBeak){c.lerp(new THREE.Color('#dedf48'),Math.max(0,Math.min(1,(.48-z)*2)));c.lerp(new THREE.Color('#3a3426'),Math.max(0,Math.min(1,(z-.73)*10)));if(y<-.07)c.multiplyScalar(.68)}
        else c.lerp(new THREE.Color(id==='macaw'?'#3c3730':'#b97a0e'),Math.max(0,Math.min(1,(.2-z)*5)));
        colours.push(c.r,c.g,c.b);
      }
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));head.add(M(geo,std({vertexColors:true,roughness:.5})));
    } else {
      const beak=M(new THREE.ConeGeometry(S.len*.05,beakLen,7),std({color:S.beak}),0,0,S.len*.144+beakLen/2);beak.rotation.x=Math.PI/2;head.add(beak);
    }
    addEyes(head,skull,S.len*.029,S.len*.039,S.len*.086);
    g.add(head); parts.head = head;
    // Overlapping primaries make a scalloped flight silhouette, in one mesh
    // per wing rather than a draw call for every feather.
    const wingMat = std({vertexColors:true,side:THREE.DoubleSide,metalness:S.iridescent?.25:0,roughness:S.iridescent?.45:.85});
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(sx * S.len * 0.15, S.len * 0.08, 0);
      const feathers=[];const leading=blade(THREE,S.span*.452,S.len*.42,S.len*.035);leading.rotateY(sx*Math.PI/2);feathers.push(leading);
      for(let i=0;i<8;i++){const feather=blade(THREE,S.len*(.36+.15*Math.sin(i/8*Math.PI)),S.len*.14,S.len*.012,sx*S.len*.035);feather.rotateY(Math.PI-sx*(i/7)*.36);feather.translate(sx*S.span*(.025+i*.048),S.len*(.019-i*.005),-S.len*.04);feathers.push(feather)}
      const geo=mergeForms(THREE,feathers),p=geo.attributes.position,cols=[];
      for(let i=0;i<p.count;i++){const span=Math.abs(p.getX(i))/S.span;const c=new THREE.Color(span>.3&&S.wingtips?S.wingtips:span>.14&&S.wingMid?S.wingMid:S.colour);c.multiplyScalar(.85+.15*Math.cos(p.getZ(i)*38));cols.push(c.r,c.g,c.b)}
      geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));pivot.add(M(geo,wingMat));
      g.add(pivot); parts.wings.push(pivot);
    }
    const tailFeathers=[];for(let i=-2;i<=2;i++){const f=blade(THREE,S.len*(S.longTail?.68:.36)*(1-Math.abs(i)*.08),S.len*.095,S.len*.01);f.rotateY(Math.PI+i*.13);f.translate(i*S.len*.035,0,-S.len*.32);tailFeathers.push(f)}
    g.add(M(mergeForms(THREE,tailFeathers),std({color:S.wingtips||S.colour,side:THREE.DoubleSide})));
    for (const sx of [-1,1]) {
      const shapes=[[taperedCurve(THREE,[[0,-.125,.015],[0,-.231,.007],[0,-.31,.045]],.027,.014,7,7),S.feet]];
      for (const i of [-1,0,1]) {
        const end=[i*.041,-.307,.175-.019*Math.abs(i)];
        shapes.push([taperedCurve(THREE,[[0,-.31,.045],[i*.028,-.302,.102],end],.016,.009,6,5),S.feet]);
        if (id==='booby') shapes.push([blade(THREE,.15,.077,.007).rotateY(i*.29).translate(0,-.313,.037),S.feet]);
        else shapes.push([taperedCurve(THREE,[end,[i*.044,-.312,end[2]+.012],[i*.044,-.333,end[2]+.017]],.01,.001,5,4),'#392921']);
      }
      const f=M(colouredForms(THREE,shapes).scale(S.len,S.len,S.len),std({vertexColors:true,side:THREE.DoubleSide}),sx*S.len*.088,0,0);
      g.add(f); parts.fins.push(f);
    }
    radius = S.span * 0.5; height = S.len * 0.5; eyeY = S.len * 0.2;
  }
  else if (S.rig === "fish") {
    const back = std({ color: S.colour }), front = std({ color: S.belly || S.colour });
    if (S.shape === "turtle") {
      const shell=carapace(THREE,true,S.len*.42,S.len*.18,S.len*.5);g.add(shell);
      const underside=M(new THREE.SphereGeometry(1,24,14),std({color:'#cbbd86'}));
      underside.scale.set(S.len*.417,S.len*.096,S.len*.495);g.add(underside);
      const head=reptileHead(THREE,S.len*.126,skin,true);
      head.position.set(0,.016,S.len*.55);g.add(head);parts.head=head;
      for (const sx of [-1,1]) for(const sz of [-1,1]) {
        const geo=flipper(THREE,S.len*(sz>0?.5:.26),S.len*.21,S.len*.037,S.len*(sz>0?.14:.22),sx);
        const fin=M(geo,skin,sx*S.len*(sz>0?.28:.19),0,sz*S.len*.247);
        g.add(fin);parts.fins.push(fin);
      }
      radius = S.len * 0.6; height = S.len * 0.3;
    } else if (S.shape === "manta") {
      for(const sx of [-1,1]){
        // Give the fins thickness, white shoulder chevrons and a pale
        // underside. The long axis follows the span, not the spine.
        const geo=contour(THREE,[[0,.258,.034,.034,0],[.113,.225,.035,.028,.009],
          [.309,.13,.018,.016,.032],[.45,.042,.009,.009,.018],[.539,0,0,0,-.013]],32,28);
        geo.rotateY(sx*Math.PI/2);
        const p=geo.attributes.position;
        for(let i=0;i<p.count;i++){
          const x=Math.abs(p.getX(i));
          p.setZ(i,p.getZ(i)-.096*(x/.54)**2);
        }
        geo.computeVertexNormals();
        paint(THREE,geo,(x,y,z)=>{
          const stripe= Math.abs(z-.194+x*.34);
          const c=new THREE.Color(S.colour);
          if (x>.074 && x<.31) c.lerp(new THREE.Color('#adb7bf'),1-THREE.MathUtils.smoothstep(stripe,.01,.048));
          return c;
        });
        const n=geo.attributes.normal,col=geo.attributes.color,belly=new THREE.Color(S.belly);
        for(let i=0;i<n.count;i++)if(n.getY(i)<-.4)col.setXYZ(i,belly.r,belly.g,belly.b);
        const wing=M(geo.scale(S.len,S.len,S.len),std({vertexColors:true,roughness:.53}));
        g.add(wing);parts.wings.push(wing);
      }
      const body = M(contour(THREE,[[-.3,0,0,0,0],[-.08,.09,.051,.054,0],[.186,.12,.054,.044,0],[.259,.106,.022,.026,0],[.265,0,0,0,0]]).scale(S.len,S.len,S.len),back);
      g.add(body);addEyes(g,body,S.len*.013,S.len*.01,S.len*.213);
      g.add(M(taperedCurve(THREE,[[0,0,-.21],[0,.02,-.51],[.065,.034,-.81]],.012,.0015,12,8).scale(S.len,S.len,S.len),back));
      for(const sx of [-1,1])g.add(M(taperedCurve(THREE,[[sx*S.len*.075,0,S.len*.18],[sx*S.len*.09,0,S.len*.3],[sx*S.len*.06,S.len*.02,S.len*.34]],S.len*.026,S.len*.012,8,7),back));
      radius = S.len * 0.5; height = S.len * 0.1;
    } else {
      const bodyLen = S.len;
      const body=M(fishBody(THREE,S),std({vertexColors:true,roughness:.48}));
      g.add(body);
      const tail = new THREE.Group(); tail.position.set(0, 0, -bodyLen * 0.45);
      const flukes=[];
      if (S.tiny) {
        const fan=contour(THREE,[[-.21,0,0,0,0],[-.186,.013,.1,.1,0],[-.116,.022,.108,.108,0],[0,.024,.047,.047,0]],16,12);
        paint(THREE,fan,(x,y,z)=>new THREE.Color(z<-.164||Math.abs(y)>.087?'#231f21':S.colour));
        tail.add(M(fan.scale(bodyLen,bodyLen,bodyLen),std({vertexColors:true})));
      } else {
        for(const sx of [-1,1]){
          const f=flipper(THREE,bodyLen*(S.breach?.204:sx>0?.183:.128),bodyLen*.117,bodyLen*.013,bodyLen*(S.breach?.082:sx>0?.181:.074),sx);
          if(!S.breach)f.rotateZ(Math.PI/2);
          flukes.push(f);
        }
        tail.add(M(mergeForms(THREE,flukes),back));
      }
      g.add(tail);parts.tail=tail;
      if (S.shape === "shark") {
        const outline=new THREE.Shape();outline.moveTo(0,0);outline.quadraticCurveTo(.06,.15,.14,.25);outline.quadraticCurveTo(.13,.1,.26,0);outline.closePath();
        const geo=new THREE.ExtrudeGeometry(outline,{depth:.018,bevelEnabled:false,curveSegments:8});geo.translate(0,0,-.009);geo.scale(bodyLen,bodyLen,bodyLen);geo.rotateY(Math.PI/2);
        const p=geo.attributes.position,cols=[];for(let i=0;i<p.count;i++){const c=new THREE.Color(p.getY(i)>bodyLen*.19?'#252b2d':S.colour);cols.push(c.r,c.g,c.b)}geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
        g.add(M(geo,std({vertexColors:true}),0,bodyLen*.085,bodyLen*.08));
      }
      if (S.shape==='shark') {
        const slits=[];
        for (const s of [-1,1]) for (let i=0;i<5;i++) {
          const z=.165+i*.018;
          slits.push(taperedCurve(THREE,[[s*.093,.041,z],[s*.101,.012,z-.007],[s*.095,-.027,z-.011]],.003,.001,6,4));
        }
        g.add(M(mergeForms(THREE,slits).scale(bodyLen,bodyLen,bodyLen),dark));
      } else if (S.tiny) {
        const dorsal=contour(THREE,[[-.31,.003,.03,0,.06],[-.18,.016,.09,0,.14],[.08,.018,.112,0,.17],[.23,.01,.061,0,.166],[.31,0,0,0,.125]],26,10);
        paint(THREE,dorsal,(x,y,z)=>new THREE.Color(y>.23+z*.16?'#201715':S.colour));
        g.add(M(dorsal.scale(bodyLen,bodyLen,bodyLen),std({vertexColors:true})));
      }
      for (const sx of [-1,1]) {
        const geo=flipper(THREE,bodyLen*(S.breach?.311:S.tiny?.137:.171),bodyLen*.135,bodyLen*.017,bodyLen*.105,sx);
        const f=M(geo,S.breach?front:back,sx*bodyLen*.068,-bodyLen*.041,bodyLen*.129);
        f.rotation.z=-sx*.33;g.add(f);parts.fins.push(f);
      }
      addEyes(g,body,bodyLen*(S.tiny?.036:S.breach?.009:.016),bodyLen*(S.tiny?.048:.007),bodyLen*(S.breach?.27:.376));
      radius=bodyLen*.5;height=bodyLen*.3;
      if (S.breach) {
        const bumps=[];
        for(const s of [-1,1]) for(let i=0;i<7;i++) {
          const z=.23+i*.032;
          bumps.push(new THREE.SphereGeometry(.012,7,5).translate(s*(.04+.01*Math.sin(i)),.11-(z-.23)*.27,z));
        }
        g.add(M(mergeForms(THREE,bumps).scale(bodyLen,bodyLen,bodyLen),back));
      }
    }
    eyeY = 0;
  }
  else if (S.rig === "flutter") {
    const body=[contour(THREE,[[-.4,0,0,0,0],[-.23,.04,.04,.04,0],[.12,.055,.055,.055,0],[.24,0,0,0,0]],14,10)];
    for (const sx of [-1,1]) {
      const w=morphoWing(THREE,sx,S.len,id === "ulysses");
      g.add(w);parts.wings.push(w);
      body.push(taperedCurve(THREE,[[0,0,.16],[sx*.051,.06,.3],[sx*.15,.075,.39]],.008,.005,7,4));
    }
    g.add(M(mergeForms(THREE,body).scale(S.len,S.len,S.len),dark));
    radius = S.len; height = S.len * 0.3; eyeY = 0;
  }

  return { group: g, parts, spec: S, radius, height, eyeY };
}

/* ---------------- animation ---------------- */
export function animate(cr, t, moving, dt) {
  const P = cr.parts, S = cr.spec, gait = moving ? 1 : 0;
  if (S.rig === "outback") return animateOutback(cr, t, moving, dt);
  if (S.rig === "frog") return animateFrog(cr, t, moving, dt);
  if(P.spine)return animateGrazer(cr,t,moving,dt);
  const f = S.rig === "quad" ? (2.6 + 6 / (S.len + 1)) * (cr.fleeing ? 1.8 : 1) : 4;
  if (S.rig === "quad" || S.rig === "shelled" || S.rig === "lizard") {
    if(S.rig!=='quad')P.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(t*f+(i%2?Math.PI:0))*.3*gait});
    if (P.neck) {
      // neck elevation: grazers drop the nose towards the grass, browsers reach up into the leaves
      const elev = cr.grazing ? (P.browse ? P.neckAngle + 0.3 : -0.5) : P.neckAngle;
      P.neck.rotation.x += ((Math.PI / 2 - elev) - P.neck.rotation.x) * Math.min(1, dt * 2);
      if (P.head) {
        P.head.rotation.x = -P.neck.rotation.x + (cr.grazing && !P.browse ? Math.max(.66,P.headPitch||0) : P.headPitch ?? .15);
        P.head.rotation.y = Math.sin(t * 0.7 + cr.seed) * 0.25 * (1 - gait);
      }
    }
    if (P.tail) {
      const sway=Math.sin(t*2+cr.seed);
      P.tail.rotation.z=sway*.19;
      P.tail.rotation.y=sway*.29;
    }
    if (P.ears) P.ears.forEach((ear,i)=>{
      const twitch=Math.max(0,Math.sin(t*1.42+cr.seed+1.1*i))**18;
      ear.rotation.y=ear.userData.rest+(i?1:-1)*twitch*.23;
    });
    if (P.trunk) P.trunk.rotation.x = Math.sin(t * 1.3 + cr.seed) * 0.15;
    if(S.rig!=='quad')cr.group.position.y += Math.abs(Math.sin(t * f)) * 0.03 * gait * S.len;
  } else if (S.rig === "blob") {
    cr.group.position.y += Math.abs(Math.sin(t * 3)) * 0.08 * gait;
    P.fins.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i) * 0.4 * gait; });
    if (P.head) P.head.rotation.x = Math.sin(t * 0.8 + cr.seed) * 0.2 - 0.2;
  } else if (S.rig === "upright") {
    cr.group.rotation.z = Math.sin(t * 5) * 0.12 * gait;
    P.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(t * 5) * 0.25 * gait); });
    if (P.head) P.head.rotation.y = Math.sin(t * 0.9 + cr.seed) * 0.4 * (1 - gait);
  } else if (S.rig === "bird") {
    const flying = cr.flying || cr.landing;
    const flap = flying ? Math.sin(t * (cr.gliding ? 1.2 : 9)) * (cr.gliding ? 0.12 : 0.8) : 0.05;
    // Fold the primaries along the back while perching.
    const fold = 1 - Math.exp(-dt*9);
    P.wings.forEach((w,i)=>{
      const side=i?1:-1;
      w.rotation.y+=((flying?0:side*1.51)-w.rotation.y)*fold;
      if (P.folded) {
        w.rotation.x += ((flying ? 0 : 1.24) - w.rotation.x) * fold;
        w.rotation.z = -side * (flying ? flap : .18);
      } else w.rotation.z=-side*flap;
      w.scale.x+=((flying?1:.54)-w.scale.x)*fold;
      w.scale.z+=((flying?1:.49)-w.scale.z)*fold;
    });
    if (P.crest) P.crest.rotation.x = .47 * Math.max(0, Math.sin(t * 1.3 + cr.seed)) ** 6;
    P.fins.forEach((f) => { f.visible = !flying; });
    if (P.head) P.head.rotation.y = flying ? 0 : Math.sin(t * 1.5 + cr.seed) * 0.5;
  } else if (S.rig === "fish") {
    if (P.tail) { const angle=Math.sin(t*(S.tiny?12:3)+cr.seed)*.4;if(S.shape==='whale')P.tail.rotation.x=angle;else P.tail.rotation.y=angle; }
    P.fins.forEach((f, i) => { f.rotation.x = Math.sin(t * 2 + i) * 0.3; });
    if (S.shape==='manta') { P.wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*Math.sin(t*1.8+cr.seed)*.22});cr.group.rotation.z=Math.sin(t*1.2)*.12; }
    if (!cr.breaching) cr.group.rotation.x = -Math.atan((cr.vy || 0) * .4);
  } else if (S.rig === "flutter") {
    P.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.2 + Math.sin(t * 14) * 0.9); });
  }
}

/* ============================================================
   the brains: a manager that owns every creature in a world
   ============================================================ */
// Reuse one geometry/material set for each species within an expedition,
// but never share pose, gait or movement state between herd members.
function herdMember(THREE, model) {
  const nodes=new Map();
  const group=model.group.clone();
  function pair(original,copy) {
    nodes.set(original,copy);
    original.children.forEach((child,i)=>pair(child,copy.children[i]));
  }
  pair(model.group,group);
  const parts={};
  for(const [key,value] of Object.entries(model.parts)){
    if(key==='walk') {
      parts.walk=createWalkRig(THREE,value.legs.map(leg=>({
        ...leg,hip:leg.hip.clone(),upper:nodes.get(leg.upper),lower:nodes.get(leg.lower),foot:nodes.get(leg.foot)
      })));
    } else if(Array.isArray(value)) parts[key]=value.map(node=>nodes.get(node));
    else parts[key]=value?.isObject3D ? nodes.get(value) : value;
  }
  if(parts.spine)bindGrazer(THREE,parts);
  return {...model,group,parts};
}

export function createCreatureManager(THREE, world, site, tier, subjectIds) {
  const N = world.noise;
  const list = [];
  const materials = new Map();
  const shy = tier.shy;

  function habitatOK(kind, x, z) {
    if (Math.abs(x) > 230 || Math.abs(z) > 230) return false;
    const h = world.heightAt(x, z), s = world.slopeAt(x, z);
    const wl = world.waterLevel;
    for (const c of world.colliders) if (Math.hypot(c.x - x, c.z - z) < c.r + 1.5) return false;
    if (kind === "water") return world.underwater ? h < wl - 3 : h < wl - 0.5;
    if (kind === "coral") return world.underwater && h > 8 && h < wl - 2;
    if (kind === "sea") return h < wl - 6;
    if (world.underwater) return h < wl - 2;
    if (h < wl + 0.3) return false;
    if (kind === "shore") return h < wl + 4 && s < 0.5;
    if (kind === "riverbank") return h < wl + 3.5 && s < 0.55;
    if (kind === "ridge") return h > 30 && s > 0.15;
    if (kind === "meadow") return h < 14 && s < 0.35;
    if (kind === "trees") return s < 0.5 && (site.biome !== "rainforest" || h > 2.5);
    if (kind === "ice") return h < 8 && s < 0.2;
    if (kind === "dry") return s < 0.45;
    return s < 0.5;
  }
  function pickSpot(kind, near, r) {
    for (let i = 0; i < 60; i++) {
      const x = near && r ? near.x + (N.rnd() - 0.5) * 2 * r : (N.rnd() - 0.5) * 440;
      const z = near && r ? near.z + (N.rnd() - 0.5) * 2 * r : (N.rnd() - 0.5) * 440;
      if (habitatOK(kind, x, z)) return new THREE.Vector3(x, 0, z);
    }
    return null;
  }

  // One family within sight of each Australian trailhead. Other groups
  // still roam the whole map. Verify shore and obstacle clearance even at
  // reduced detail, where the set of trees and rocks can be different.
  const trailheads = {
    outback: { kangaroo: [3,124], dingo: [-15,113], emu: [14,104], galah: [-3,141] },
    daintree: { cassowary: [-14.35,34.3], kookaburra: [-14.4,38.8], treefrog: [-12.6,40.6], ulysses: [-13,38.7] }
  }[site.id];
  function trailSpot(S, x, z) {
    const centre = new THREE.Vector3(x, 0, z);
    return habitatOK(S.habitat, x, z) ? centre :
      pickSpot(S.habitat, centre, 2) || pickSpot(S.habitat, centre, 8);
  }

  /* spawn one group per subject */
  for (const id of subjectIds) {
    const S = SPECIES[id]; if (!S) continue;
    const info = SUBJECTS[id];
    let model;
    const groups = S.tiny ? 5 : (S.herd >= 4 ? 2 : (S.rare ? 1 : 2));
    for (let gi = 0; gi < groups; gi++) {
      const start = gi === 0 && trailheads?.[id];
      const home = (start && trailSpot(S, ...start)) || pickSpot(S.habitat);
      if (!home) continue;
      const n = S.herd;
      let leader = null;
      for (let i = 0; i < n; i++) {
        model ??= makeCreature(THREE,id,materials);
        const cr=herdMember(THREE,model);
        cr.id = id; cr.info = info; cr.seed = N.rnd() * 100;
        cr.home = home.clone(); cr.leader = leader;
        cr.target = null; cr.state = "wander"; cr.timer = N.rnd() * 3; cr.speed = 0; cr.turn = 0; cr.heading = N.rnd() * Math.PI * 2;
        if (trailheads) {
          const spacing = S.tiny ? .83 : S.rig === 'bird' ? 1.6 : 3.55;
          const dx = (i%2 ? -1 : 1) * Math.ceil(i/2) * spacing;
          cr.pos = (i && trailSpot(S, home.x + dx, home.z + Math.sin(i*4)*spacing)) || home.clone();
          if (start) {
            cr.timer += 7;
            cr.heading = dx < 0 || id === 'cassowary' ? 1.11 : -.91;
          }
        } else {
          cr.pos = home.clone().add(new THREE.Vector3((N.rnd() - 0.5) * 12, 0, (N.rnd() - 0.5) * 12));
        }
        cr.flying = S.rig === "bird" && S.perch === "sky"; cr.alt = 0; cr.present = true;
        if (S.rig === 'bird' && !cr.flying) {
          cr.perchAt = (trailheads ? cr.pos : home).clone();
          cr.y = world.heightAt(cr.perchAt.x, cr.perchAt.z) + (S.perch === 'tree' ? 7 : S.len*.32);
        }
        cr.scale = 0.85 + N.rnd() * 0.3; cr.group.scale.setScalar(cr.scale);
        cr.when = info.when; cr.rare = info.rare;
        if (S.rig === "fish" || S.rig === "bird") cr.alt = S.rig === "fish" ? (world.underwater ? 6 + N.rnd() * 10 : -2) : 20 + N.rnd() * 20;
        if (S.rig === "fish" && S.shape === "whale") cr.alt = -3;
        world.scene.add(cr.group);
        list.push(cr);
        if (!leader) leader = cr;
      }
    }
  }

  const flee = new THREE.Vector3();
  function update(dt, t, player, env, sneaking, running) {
    for (const cr of list) {
      const S = cr.spec;
      // time-of-day gating for rare animals
      const want = cr.when === "any" || (cr.when === "day" && !env.isNight) || (cr.when === "dawn" && (env.label === "dawn" || env.label === "dusk")) || (cr.when === "dusk" && (env.label === "dusk" || env.label === "night")) || (cr.when === "night" && env.isNight);
      if (want !== cr.present) { cr.present = want; cr.group.visible = want; if (want) { const sp = pickSpot(S.habitat); if (sp) { cr.home.copy(sp); cr.pos.copy(sp); } } }
      if (!cr.present) continue;

      const dx = cr.pos.x - player.x, dz = cr.pos.z - player.z;
      const dist = Math.hypot(dx, dz);
      const alertR = S.alert * shy * (sneaking ? 0.55 : 1) * (running ? 1.6 : 1);
      cr.timer -= dt;
      cr.fleeing = cr.state === "flee";
      cr.grazing = cr.state === "graze";

      if (dist < alertR && S.flee > 0 && cr.state !== "flee" && S.rig !== "flutter") {
        cr.state = "flee"; cr.timer = 3 + N.rnd() * 4;
        flee.set(dx, 0, dz).normalize();
        cr.target = cr.pos.clone().add(flee.multiplyScalar(40 + N.rnd() * 30));
        if (S.rig === "bird" && !cr.flying) { cr.flying = true; cr.alt = 6; }
        cr.spotted = true;
      }
      if (cr.state === "flee" && cr.timer <= 0) { cr.state = "wander"; cr.timer = 1; }

      /* ---- birds ---- */
      if (S.rig === "bird") {
        if (cr.flying) {
          if (!cr.target || cr.pos.distanceTo(cr.target) < 6) {
            cr.target = pickSpot("any", cr.home, 70) || cr.home.clone();
            cr.alt = S.perch === "sky" ? 25 + N.rnd() * 25 : trailheads ? 3 + N.rnd() * 6 : 12 + N.rnd() * 12;
            cr.gliding = N.rnd() < 0.5;
          }
          cr.circle = (cr.circle || 0) + dt * 0.5;
          // land sometimes
          if (S.perch !== "sky" && cr.state !== "flee" && cr.timer <= 0 && N.rnd() < 0.3) {
            const perch = trailheads ? pickSpot(S.habitat, cr.pos, 3)
              : pickSpot(S.perch === "tree" ? "trees" : "shore", cr.home, 50) || cr.home.clone();
            if (perch) {
              cr.flying = false;
              cr.timer = 8 + N.rnd() * 14;
              cr.target = null;
              cr.perchAt = perch;
            }
          }
          if (S.perch === "sky" && cr.timer <= 0) cr.timer = 4 + N.rnd() * 6;
          // Landing clears the flight target. Do not steer toward that null
          // target on the transition frame; the perch branch takes over next.
          if(cr.flying){
            const sp = S.speed * (cr.state === "flee" ? 1.5 : 1);
            steer(cr, cr.target, sp, dt, 2.5);
            const groundY = world.heightAt(cr.pos.x, cr.pos.z);
            const wantY = Math.max(groundY + cr.alt, world.waterLevel + cr.alt);
            cr.y = cr.y == null ? wantY : cr.y + (wantY - cr.y) * Math.min(1, dt * 1.2);
          }
        } else {
          if (cr.perchAt) {
            const perchY = world.heightAt(cr.perchAt.x, cr.perchAt.z) + (S.perch === "tree" ? 7 : 0) + S.len*.32*cr.scale;
            cr.pos.x += (cr.perchAt.x - cr.pos.x) * Math.min(1, dt * 3); cr.pos.z += (cr.perchAt.z - cr.pos.z) * Math.min(1, dt * 3);
            cr.y = cr.y == null ? perchY : cr.y + (perchY - cr.y) * Math.min(1, dt * 3);
            cr.speed = 0;
          }
          if (cr.timer <= 0) { cr.flying = true; cr.target = null; cr.timer = 5; }
        }
        cr.group.position.set(cr.pos.x, cr.y || 0, cr.pos.z);
        cr.group.rotation.y = cr.heading;
        cr.group.rotation.z = cr.flying ? -cr.turn * 0.6 : 0;
        cr.landing = !!(trailheads && !cr.flying && cr.perchAt &&
          cr.y > world.heightAt(cr.perchAt.x, cr.perchAt.z) + S.len*.55);
        animate(cr, t, cr.flying, dt);
        continue;
      }

      /* ---- fish & whales ---- */
      if (S.rig === "fish") {
        if (!cr.target || cr.pos.distanceTo(cr.target) < 4 || cr.timer <= 0) {
          const kind = S.habitat; const sp = pickSpot(kind, cr.leader && cr.leader !== cr ? cr.leader.pos : cr.home, cr.leader && cr.leader !== cr ? 8 : (S.tiny ? 6 : 60));
          cr.target = sp || cr.home.clone(); cr.timer = 6 + N.rnd() * 8;
          cr.alt = world.underwater ? (S.tiny ? 1 + N.rnd() * 2 : 3 + N.rnd() * 12) : -(2 + N.rnd() * 3);
        }
        steer(cr, cr.target, S.speed * (cr.state === "flee" ? 2 : 1), dt, S.tiny ? 4 : 1.2);
        let wantY;
        if (world.underwater) { const floor = world.heightAt(cr.pos.x, cr.pos.z); wantY = Math.min(world.waterLevel - 1.5, Math.max(floor + 1.2, floor + cr.alt)); }
        else wantY = world.waterLevel + cr.alt;
        // a breaching whale: every so often it rockets up out of the sea
        if (S.breach) {
          cr.breachT = (cr.breachT || 0) + dt;
          const period = 45, len = 3.2;
          const ph = cr.breachT % period;
          if (ph < len) { const k = ph / len; wantY = world.waterLevel - 4 + Math.sin(k * Math.PI) * 14; cr.breaching = true; cr.group.rotation.x = -0.9 + k * 1.8; }
          else { cr.breaching = false; cr.group.rotation.x = 0; }
        }
        cr.vy = cr.y == null ? 0 : (wantY - cr.y);
        cr.y = cr.y == null ? wantY : cr.y + (wantY - cr.y) * Math.min(1, dt * (S.breach ? 3 : 1.5));
        cr.group.position.set(cr.pos.x, cr.y, cr.pos.z);
        cr.group.rotation.y = cr.heading;
        animate(cr, t, true, dt);
        if (S.breach) cr.group.rotation.x = cr.breaching ? cr.group.rotation.x : 0;
        continue;
      }

      /* ---- butterflies ---- */
      if (S.rig === "flutter") {
        if (!cr.target || cr.timer <= 0) { cr.target = pickSpot("any", cr.home, S.tiny ? 4 : 12) || cr.home.clone(); cr.timer = 2 + N.rnd() * 3; }
        steer(cr, cr.target, S.speed, dt, 5);
        const gy = world.heightAt(cr.pos.x, cr.pos.z) + 1 + Math.sin(t * 3 + cr.seed) * 0.5 + N.rnd() * 0.1;
        cr.y = cr.y == null ? gy : cr.y + (gy - cr.y) * Math.min(1, dt * 3);
        cr.group.position.set(cr.pos.x, cr.y, cr.pos.z); cr.group.rotation.y = cr.heading;
        animate(cr, t, true, dt);
        continue;
      }

      /* ---- walkers ---- */
      if (cr.state === "wander" || cr.state === "graze") {
        if (cr.timer <= 0) {
          const r = N.rnd();
          if (r < S.graze) { cr.state = "graze"; cr.timer = 3 + N.rnd() * 6; cr.target = null; }
          else {
            cr.state = "wander"; cr.timer = 4 + N.rnd() * 8;
            const near = cr.leader && cr.leader !== cr ? cr.leader.pos : cr.home;
            // now and then the herd leader walks the herd down to the water to drink
            const thirsty = !world.underwater && world.waterLevel > -3 && (!cr.leader || cr.leader === cr) && S.rig === "quad" && r > 1 - 0.18;
            cr.target = (thirsty && pickSpot("riverbank", null, 0)) || pickSpot(S.habitat, near, S.tiny ? 3 : cr.leader && cr.leader !== cr ? 10 : 45);
            if (thirsty && cr.target) cr.timer = 14 + N.rnd() * 10;
          }
        }
      }
      let moving = false;
      if (cr.target && cr.state !== "graze") {
        const sp = S.speed * (cr.state === "flee" ? S.flee / S.speed : 1);
        moving = steer(cr, cr.target, sp, dt, cr.state === "flee" ? 3 : 1.5, true);
        if (cr.target && cr.pos.distanceTo(cr.target) < (S.tiny ? .18 : 1.5)) { cr.target = null; if (cr.state !== "flee") cr.timer = Math.min(cr.timer, 0.5); }
      }
      const gy = world.heightAt(cr.pos.x, cr.pos.z);
      cr.fleeing = cr.state === 'flee'; cr.grazing = cr.state === 'graze';
      cr.group.position.set(cr.pos.x, Math.max(gy, world.waterLevel - (S.rig === "blob" ? 0.3 : 0)), cr.pos.z);
      cr.group.rotation.y = cr.heading;
      // tilt with the ground a little
      const ahead = world.heightAt(cr.pos.x + Math.sin(cr.heading) * 2, cr.pos.z + Math.cos(cr.heading) * 2);
      cr.group.rotation.x = -Math.atan2(ahead - gy, 2) * 0.7;
      animate(cr, t, moving, dt);
      updateWalk(THREE, cr, dt, world.heightAt);
    }
  }

  /* turn towards a target and move; returns true if it moved */
  function steer(cr, target, speed, dt, turnRate, ground) {
    // Short-legged animals cannot plausibly cover several metres per step.
    if(ground&&cr.spec.rig==='quad')speed=Math.min(speed,cr.spec.sh*(cr.state==='flee'?4.5:1.8));
    const dx = target.x - cr.pos.x, dz = target.z - cr.pos.z;
    const want = Math.atan2(dx, dz);
    let d = want - cr.heading; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const turn = Math.max(-turnRate * dt, Math.min(turnRate * dt, d));
    cr.heading += turn; cr.turn = turn / dt / turnRate;
    cr.speed = ground ? cr.speed+(speed-cr.speed)*Math.min(1,dt*3) : speed;
    const step = cr.speed * dt * (ground ? 1 : 2.2);
    const nx = cr.pos.x + Math.sin(cr.heading) * step, nz = cr.pos.z + Math.cos(cr.heading) * step;
    if (ground) {
      // don't walk into water, off the map, or through rocks
      if (!habitatOK(cr.spec.habitat === "sea" ? "sea" : cr.spec.habitat, nx, nz) && !habitatOK("any", nx, nz)) { cr.target = null; cr.timer = 0.2; return false; }
    }
    cr.pos.x = nx; cr.pos.z = nz;
    return true;
  }

  return { list, update, species: SPECIES };
}
