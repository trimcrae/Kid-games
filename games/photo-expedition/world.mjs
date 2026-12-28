/* ===========================================================
   Photo Expedition — the 3D worlds (three.js).
   -----------------------------------------------------------
   One square of wilderness per expedition, 480 m on a side and
   split into an 8 × 8 grid (A–H across, 1–8 down) that the maps
   use. Everything is procedural: the ground is a height-field made
   of noise and shaped per biome (a water hole, a river, a volcano,
   a valley); the trees, grass and rocks are instanced meshes built
   from primitives; the landmarks (baobab, pyramids, sphinx, geyser,
   icebergs, wreck…) are put together from boxes, cones and spheres;
   the sky is a shader on a big sphere that knows where the sun is.

     const world = buildWorld(THREE, site, quality);
     world.scene, world.heightAt(x, z), world.update(dt, clock, playerPos)
     world.landmarks  → [{ subject, pos, radius }] for the photo scorer
   =========================================================== */

import { taperedCurve, blade, mergeForms } from './forms.mjs';
import { barkMaterial, foliageMaterial, leafCloud, broadleafTree, pineTree } from './vegetation.mjs?v=20261001-visuals';
import { outback, daintree, uluru, falls, addScrub, addRainforest } from './australia.mjs?v=1';

export const SIZE = 480;          // metres across
export const GRID = 8;            // squares per side
export const CELL = SIZE / GRID;  // 60 m

/* ---------------- noise ---------------- */
function makeNoise(seed) {
  const perm = new Uint8Array(512);
  let s = seed >>> 0 || 1;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const p = [];
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h, x, y) => { switch (h & 3) { case 0: return x + y; case 1: return -x + y; case 2: return x - y; default: return -x - y; } };
  function n2(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y);
    const A = perm[X] + Y, B = perm[X + 1] + Y;
    const l1 = grad(perm[A], x, y) + u * (grad(perm[B], x - 1, y) - grad(perm[A], x, y));
    const l2 = grad(perm[A + 1], x, y - 1) + u * (grad(perm[B + 1], x - 1, y - 1) - grad(perm[A + 1], x, y - 1));
    return l1 + v * (l2 - l1);
  }
  function fbm(x, y, oct, lac, gain) {
    let a = 1, f = 1, sum = 0, norm = 0;
    for (let i = 0; i < (oct || 4); i++) { sum += a * n2(x * f, y * f); norm += a; a *= (gain || 0.5); f *= (lac || 2); }
    return sum / norm;
  }
  function ridge(x, y, oct) {
    let a = 1, f = 1, sum = 0, norm = 0;
    for (let i = 0; i < (oct || 4); i++) { sum += a * (1 - Math.abs(n2(x * f, y * f))); norm += a; a *= 0.5; f *= 2; }
    return sum / norm;
  }
  return { n2, fbm, ridge, rnd };
}

/* ---------------- biome recipes ---------------- */
/* Every biome answers: how high is the ground at (x, z)? what colour is it?
   where is the water? what grows? Heights in metres, x/z in −240…240.  */
const BIOMES = {
  outback, daintree,
  savanna: {
    seed: 11, water: 0.6, amp: 7, fog: 0.0016,
    colours: { grass: [0.78, 0.66, 0.34], dry: [0.62, 0.5, 0.25], dirt: [0.5, 0.36, 0.2], rock: [0.45, 0.42, 0.38] },
    height(N, x, z) {
      let h = N.fbm(x / 160, z / 160, 4) * 7 + N.fbm(x / 40, z / 40, 3) * 1.2 + 4;
      // the water hole: a shallow bowl west of centre
      const d = Math.hypot(x + 60, z - 30);
      h -= Math.max(0, 1 - d / 55) * 7.5;
      // a low kopje (rocky hill) in the north-east
      const k = Math.hypot(x - 130, z + 120);
      h += Math.max(0, 1 - k / 60) ** 1.5 * 16;
      return h;
    },
    colour(b, h, slope, x, z, n) {
      if (slope > 0.55 || h > 16) return b.rock;
      const wet = Math.max(0, 1 - Math.hypot(x + 60, z - 30) / 70);
      return mix(mix(b.dry, b.grass, n * 0.7 + wet * 0.6), b.dirt, Math.max(0, 0.6 - h) * 0.4);
    },
    trees: [{ type: "acacia", count: 90 }, { type: "bush", count: 160 }, { type: "rock", count: 60 }],
    grass: 7000, grassColour: [0.8, 0.7, 0.35], sky: "warm",
    landmarks: [{ subject: "baobab", x: 95, z: -20 }],
    spawn: { player: [-20, 120] }
  },
  rainforest: {
    seed: 23, water: 1.2, amp: 9, fog: 0.0055,
    colours: { grass: [0.18, 0.36, 0.12], dry: [0.3, 0.42, 0.14], dirt: [0.34, 0.24, 0.13], rock: [0.36, 0.36, 0.3] },
    height(N, x, z) {
      let h = N.fbm(x / 120, z / 120, 4) * 9 + N.fbm(x / 30, z / 30, 3) * 1.5 + 5;
      // the river: winds from north to south with a big bend in the east
      const rx = 40 + Math.sin(z / 110) * 80 + Math.sin(z / 37) * 12;
      const d = Math.abs(x - rx);
      h -= Math.max(0, 1 - d / 34) ** 0.8 * 8.5;
      return h;
    },
    colour(b, h, slope, x, z, n) {
      if (slope > 0.6) return b.rock;
      if (h < 1.6) return b.dirt;
      return mix(b.grass, b.dry, n);
    },
    trees: [{ type: "kapok", count: 170 }, { type: "palm", count: 120 }, { type: "fern", count: 500 }, { type: "rock", count: 20 }],
    grass: 4000, grassColour: [0.25, 0.45, 0.15], sky: "humid",
    landmarks: [{ subject: "temple", x: 142, z: 172 }],
    spawn: { player: [-120, 150] },
    clear: (x, z) => Math.hypot(x - 148, z - 184) < 5 // Keep the temple steps accessible.
  },
  reef: {
    seed: 37, water: 30, amp: 6, fog: 0.011, underwater: true,
    colours: { grass: [0.75, 0.72, 0.55], dry: [0.7, 0.66, 0.5], dirt: [0.55, 0.5, 0.4], rock: [0.4, 0.38, 0.32] },
    height(N, x, z) {
      let h = N.fbm(x / 90, z / 90, 4) * 6 + N.fbm(x / 25, z / 25, 3) * 1.5 + 12;
      // a deep channel down the west side, where the wreck lies
      const d = Math.abs(x + 150 + Math.sin(z / 80) * 25);
      h -= Math.max(0, 1 - d / 60) * 9;
      // a big coral head in the centre
      h += Math.max(0, 1 - Math.hypot(x, z) / 40) ** 1.4 * 6;
      return h;
    },
    colour(b, h, slope, x, z, n) { return mix(b.grass, b.dirt, Math.min(1, Math.max(0, (14 - h) / 12))); },
    trees: [{ type: "coral", count: 420 }, { type: "brain", count: 160 }, { type: "seaweed", count: 500 }, { type: "anemone", count: 120 }, { type: "rock", count: 40 }],
    grass: 0, sky: "sea",
    landmarks: [{ subject: "coral", x: 0, z: 0 }, { subject: "wreck", x: -150, z: 60 }],
    spawn: { player: [60, 120] }
  },
  arctic: {
    seed: 41, water: 0.4, amp: 10, fog: 0.0025,
    colours: { grass: [0.92, 0.94, 0.97], dry: [0.86, 0.9, 0.95], dirt: [0.55, 0.5, 0.45], rock: [0.42, 0.4, 0.4] },
    height(N, x, z) {
      // flat sea ice in the south, mountains in the north
      let h = N.fbm(x / 80, z / 80, 3) * 1.2 + 2.5;
      const north = Math.max(0, (-z - 40) / 200);
      h += north * north * 70 * (0.6 + N.ridge(x / 90 + 3, z / 90, 4));
      if (z > 120) h -= (z - 120) / 40 * 4;      // shelf edge into open water
      return h;
    },
    colour(b, h, slope, x, z, n) {
      if (slope > 0.75) return b.rock;
      if (slope > 0.5) return mix(b.rock, b.dirt, 0.4);
      return mix(b.grass, b.dry, n);
    },
    trees: [{ type: "rock", count: 50 }, { type: "icechunk", count: 90 }],
    grass: 0, sky: "cold", aurora: true,
    landmarks: [{ subject: "sledge", x: 40, z: 110 }],
    spawn: { player: [-40, 20] }
  },
  volcanic: {
    seed: 53, water: 2, amp: 8, fog: 0.002,
    colours: { grass: [0.35, 0.42, 0.2], dry: [0.5, 0.45, 0.28], dirt: [0.12, 0.1, 0.1], rock: [0.2, 0.18, 0.18] },
    height(N, x, z) {
      // an island: a volcano cone in the middle, sea at the edges
      const d = Math.hypot(x - 20, z + 20);
      let h = Math.max(0, 1 - d / 250) * 14 + N.fbm(x / 70, z / 70, 4) * 5 - 2;
      const cone = Math.max(0, 1 - d / 120);
      h += cone ** 1.6 * 62;
      if (d < 22) h -= (1 - d / 22) * 24;        // the crater
      return h;
    },
    colour(b, h, slope, x, z, n) {
      if (h < 3.5) return mix(b.dirt, [0.2, 0.18, 0.16], n);   // black sand
      if (slope > 0.5 || h > 40) return mix(b.rock, b.dirt, n);
      return mix(b.grass, b.dry, n);
    },
    trees: [{ type: "cactus", count: 120 }, { type: "bush", count: 90 }, { type: "rock", count: 110 }],
    grass: 2500, grassColour: [0.55, 0.55, 0.3], sky: "warm",
    landmarks: [{ subject: "volcano", x: 20, z: -20 }, { subject: "pirate", x: 205, z: -5 }],
    spawn: { player: [-150, 120] }
  },
  mountain: {
    seed: 67, water: 0.5, amp: 30, fog: 0.0022,
    colours: { grass: [0.45, 0.52, 0.28], dry: [0.55, 0.5, 0.35], dirt: [0.45, 0.4, 0.32], rock: [0.5, 0.48, 0.46] },
    height(N, x, z) {
      // a valley running north-south with a stream; big slopes either side
      const side = Math.abs(x + 20 + Math.sin(z / 90) * 30);
      let h = (side / 220) ** 1.7 * 90 + N.ridge(x / 130, z / 130, 5) * 25 + N.fbm(x / 30, z / 30, 3) * 3;
      h += Math.max(0, (-z - 60) / 180) ** 2 * 60;  // climbing to the north
      h += 2;
      return h;
    },
    colour(b, h, slope, x, z, n) {
      if (h > 60 + n * 10) return [0.95, 0.96, 1];      // snow line
      if (slope > 0.6) return b.rock;
      if (h > 35) return mix(b.rock, b.dry, 0.5);
      return mix(b.grass, b.dry, n);
    },
    trees: [{ type: "pine", count: 100 }, { type: "rock", count: 150 }, { type: "bush", count: 80 }],
    grass: 3000, grassColour: [0.5, 0.55, 0.3], sky: "cold", peaks: true,
    landmarks: [{ subject: "everest", x: 0, z: -900 }],
    spawn: { player: [-10, 170] }
  },
  desert: {
    seed: 79, water: -5, amp: 9, fog: 0.0014,
    colours: { grass: [0.9, 0.76, 0.5], dry: [0.86, 0.68, 0.42], dirt: [0.8, 0.62, 0.4], rock: [0.6, 0.5, 0.36] },
    height(N, x, z) {
      // dunes: ridged noise stretched along the wind
      let h = N.ridge(x / 90 + z / 260, z / 60, 3) * 11 + N.fbm(x / 200, z / 200, 3) * 5 + 3;
      const flat = Math.max(0, 1 - Math.hypot(x + 60, z + 70) / 130);   // the flat plateau of Giza
      h = h * (1 - flat * 0.85) + flat * 5;
      return h;
    },
    colour(b, h, slope, x, z, n) { return mix(b.grass, b.dry, n * 0.8 + slope); },
    trees: [{ type: "palm", count: 24, near: [150, 140, 40] }, { type: "rock", count: 30 }],
    grass: 400, grassColour: [0.6, 0.55, 0.3], sky: "warm",
    landmarks: [{ subject: "pyramids", x: -100, z: -100 }, { subject: "sphinx", x: -30, z: -40 }, { subject: "pyramid2", x: -170, z: -40 }, { subject: "oasis", x: 150, z: 140 }],
    spawn: { player: [60, 120] }
  },
  yellowstone: {
    seed: 83, water: 0.8, amp: 12, fog: 0.0018,
    colours: { grass: [0.5, 0.6, 0.26], dry: [0.68, 0.62, 0.34], dirt: [0.45, 0.35, 0.22], rock: [0.5, 0.48, 0.44] },
    height(N, x, z) {
      let h = N.fbm(x / 140, z / 140, 4) * 12 + N.fbm(x / 35, z / 35, 3) * 1.5 + 4;
      // a lazy river through the meadow, east to west
      const rz = 60 + Math.sin(x / 120) * 40;
      h -= Math.max(0, 1 - Math.abs(z - rz) / 22) * 5;
      // the geyser mound and the hot-spring terrace
      h += Math.max(0, 1 - Math.hypot(x - 20, z + 90) / 30) * 2;
      h -= Math.max(0, 1 - Math.hypot(x - 120, z + 130) / 26) * 1.5;   // hot spring pool
      h += Math.max(0, (-z - 150) / 90) ** 2 * 40;                      // pine hills to the north
      return h;
    },
    colour(b, h, slope, x, z, n) {
      if (Math.hypot(x - 20, z + 90) < 22) return [0.8, 0.78, 0.7];         // geyser sinter
      if (slope > 0.6) return b.rock;
      return mix(b.grass, b.dry, n);
    },
    trees: [{ type: "pine", count: 260 }, { type: "bush", count: 80 }, { type: "rock", count: 60 }],
    grass: 6000, grassColour: [0.55, 0.62, 0.28], sky: "clear",
    landmarks: [{ subject: "geyser", x: 20, z: -90 }, { subject: "hotspring", x: 120, z: -130 }],
    spawn: { player: [-60, 150] }
  },
  antarctic: {
    seed: 97, water: 0.3, amp: 6, fog: 0.002,
    colours: { grass: [0.94, 0.96, 1], dry: [0.88, 0.92, 0.98], dirt: [0.4, 0.33, 0.28], rock: [0.35, 0.3, 0.28] },
    height(N, x, z) {
      // ice shelf in the west, a rocky point in the south-east, open sea north
      let h = N.fbm(x / 90, z / 90, 3) * 1.5 + 2.5;
      const rock = Math.max(0, 1 - Math.hypot(x - 150, z - 150) / 110);
      h += rock ** 1.3 * 18 + rock * N.fbm(x / 20, z / 20, 3) * 4;
      if (z < -60) h -= (-60 - z) / 30 * 3;               // shelf edge into the sea
      h += Math.max(0, (-x - 120) / 120) * 12;             // the ice cap rising to the west
      return h;
    },
    colour(b, h, slope, x, z, n) {
      const rock = Math.max(0, 1 - Math.hypot(x - 150, z - 150) / 100);
      if (rock > 0.15 && h > 2.2) return mix(b.dirt, b.rock, n);
      return mix(b.grass, b.dry, n);
    },
    trees: [{ type: "icechunk", count: 80 }, { type: "rock", count: 40, near: [150, 150, 90] }],
    grass: 0, sky: "cold",
    landmarks: [{ subject: "iceberg", x: -60, z: -180 }, { subject: "iceberg2", x: 120, z: -200 }, { subject: "hut", x: 190, z: 175 }],
    spawn: { player: [-20, 80] }
  }
};

function mix(a, b, t) { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

/* ---------------- textures drawn on canvases ---------------- */
function noiseTexture(THREE, size, base, spread, seed) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"); const img = g.createImageData(size, size);
  const N = makeNoise(seed || 5);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    // three octaves of grit: pebbles, clumps and broad patches
    const n = N.fbm(x / 7 + 3, y / 7 + 9, 3) * 0.45 + N.fbm(x / 23 + 40, y / 23, 3) * 0.35 + N.fbm(x / 61, y / 61 + 70, 2) * 0.2;
    const v = Math.max(0, Math.min(255, base + n * spread));
    const i = (y * size + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // mirrored repeat makes any texture seamless, so no torus tricks are needed
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/* leafy canopy texture: blotches of darker and lighter green on a base */
function leafBlotchTexture(THREE, base, dark, light, seed) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  let s = seed || 9; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = rnd() < 0.5 ? dark : light; g.globalAlpha = 0.35 + rnd() * 0.4;
    const x = rnd() * 256, y = rnd() * 256, r = 6 + rnd() * 16;
    g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(2, 2);
  return t;
}
function grassBladeTexture(THREE) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 128;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 64, 128);
  for (let i = 0; i < 11; i++) {
    const x = 5 + i * 5.4, lean = (i - 5) * 4 + (Math.random() - 0.5) * 6, h = 55 + Math.random() * 70;
    const grad = g.createLinearGradient(0, 128, 0, 128 - h); grad.addColorStop(0, "rgba(120,120,120,1)"); grad.addColorStop(1, "rgba(255,255,255,1)");
    g.strokeStyle = grad; g.lineWidth = 1.6 + Math.random() * 1.4; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.55, x + lean, 128 - h); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function waterNormals(THREE) {
  const n=128,c=document.createElement('canvas');c.width=c.height=n;
  const ctx=c.getContext('2d'),img=ctx.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n*Math.PI*2,v=y/n*Math.PI*2;
    const dx=Math.cos(u*3+Math.sin(v*2))*.22+Math.cos(u*7-v*5)*.08;
    const dy=Math.cos(v*4+Math.sin(u*2))*.18-Math.cos(u*7-v*5)*.08;
    const l=Math.hypot(dx,dy,1),i=(y*n+x)*4;
    img.data[i]=(dx/l*.5+.5)*255;img.data[i+1]=(dy/l*.5+.5)*255;img.data[i+2]=(1/l*.5+.5)*255;img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return tex;
}
function leafTexture(THREE, fill) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = fill;
  for (let i = 0; i < 26; i++) {
    const x = 64 + (Math.random() - 0.5) * 90, y = 64 + (Math.random() - 0.5) * 90, r = 10 + Math.random() * 16;
    g.globalAlpha = 0.7 + Math.random() * 0.3;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); return t;
}

/* ---------------- geometry helpers ---------------- */
function paintVertexColours(THREE, geo, fn) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const c = fn(pos.getX(i), pos.getY(i), pos.getZ(i), i); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}
function bumpy(THREE, geo, amount, seed) {
  const N = makeNoise(seed || 3); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = N.fbm(x * 1.7 + 4, y * 1.7 + z * 1.3, 3);
    p.setXYZ(i, x * (1 + n * amount), y * (1 + n * amount), z * (1 + n * amount));
  }
  geo.computeVertexNormals(); return geo;
}

// Shared, small procedural surfaces keep the instanced scenery readable up
// close without adding a draw call or downloading any texture.
function mineralMaterial(THREE, colour, seed, ice = false) {
  const map = noiseTexture(THREE, 128, ice ? 235 : 208, ice ? 42 : 100, seed);
  const bump = map.clone(); bump.colorSpace = THREE.NoColorSpace;
  return new THREE.MeshStandardMaterial({ color: colour, map, bumpMap: bump,
    bumpScale: ice ? .035 : .14, roughness: ice ? .32 : .98,
    flatShading: true, vertexColors: true });
}

function sandstoneMaterial(THREE, colour, courses = 1) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'), N = makeNoise(107);
  ctx.fillStyle = '#e6dfce'; ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let column = -1; column < 5; column++) {
    const x = column * 64 + (row % 2) * 32, y = row * 32;
    const grey = Math.round(208 + N.rnd() * 31);
    ctx.fillStyle = `rgb(${grey},${grey},${grey})`; ctx.fillRect(x + 1, y + 1, 62, 30);
    ctx.strokeStyle = 'rgba(89,74,54,.22)'; ctx.lineWidth = 1;
    ctx.strokeRect(x + .5, y + .5, 64, 32);
  }
  for (let i = 0; i < 2300; i++) {
    ctx.fillStyle = N.rnd() < .5 ? 'rgba(73,58,42,.12)' : 'rgba(255,255,255,.3)';
    ctx.fillRect(N.rnd() * 256, N.rnd() * 256, 1 + N.rnd() * 2, 1);
  }
  const map = new THREE.CanvasTexture(canvas); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(courses, courses); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const bump = map.clone(); bump.colorSpace = THREE.NoColorSpace;
  return new THREE.MeshStandardMaterial({ color: colour, map, bumpMap: bump, bumpScale: .12, roughness: .97 });
}

/* ============================================================
   buildWorld
   ============================================================ */
export function buildWorld(THREE, site, quality) {
  const B = BIOMES[site.biome];
  const N = makeNoise(B.seed);
  const q = quality || 1;                   // 0.6 phone … 1 desktop
  const scene = new THREE.Scene();
  const group = new THREE.Group(); scene.add(group);
  const landmarks = [];
  const colliders = [];                     // {x,z,r} things you can't walk through
  const updaters = [];

  /* ---- height field ---- */
  const RES = 161;
  const heights = new Float32Array(RES * RES);
  for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) {
    const x = (i / (RES - 1) - 0.5) * SIZE, z = (j / (RES - 1) - 0.5) * SIZE;
    heights[j * RES + i] = B.height(N, x, z);
  }
  function heightAt(x, z) {
    const fx = ((x / SIZE) + 0.5) * (RES - 1), fz = ((z / SIZE) + 0.5) * (RES - 1);
    const i = Math.max(0, Math.min(RES - 2, Math.floor(fx))), j = Math.max(0, Math.min(RES - 2, Math.floor(fz)));
    const u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fz - j));
    const h00 = heights[j * RES + i], h10 = heights[j * RES + i + 1], h01 = heights[(j + 1) * RES + i], h11 = heights[(j + 1) * RES + i + 1];
    return (h00 * (1 - u) + h10 * u) * (1 - v) + (h01 * (1 - u) + h11 * u) * v;
  }
  function slopeAt(x, z) {
    const e = 2; const dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e);
    return Math.hypot(dx, dz) / (2 * e);
  }
  const waterLevel = B.water;

  /* ---- terrain mesh ---- */
  const tgeo = new THREE.PlaneGeometry(SIZE, SIZE, RES - 1, RES - 1);
  tgeo.rotateX(-Math.PI / 2);
  {
    const p = tgeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    tgeo.computeVertexNormals();
    paintVertexColours(THREE, tgeo, (x, y, z) => {
      const n = N.fbm(x / 18 + 50, z / 18, 3) * 0.5 + 0.5;
      return B.colour(B.colours, y, slopeAt(x, z), x, z, n);
    });
  }
  const detail = noiseTexture(THREE, 256, 222, 36, B.seed);
  detail.repeat.set(48, 48);
  const groundBump = detail.clone(); groundBump.colorSpace = THREE.NoColorSpace;
  const tmat = new THREE.MeshStandardMaterial({ vertexColors: true, map: detail, bumpMap: groundBump, bumpScale: .16, roughness: 0.95, metalness: 0 });
  const terrain = new THREE.Mesh(tgeo, tmat);
  terrain.receiveShadow = true; terrain.castShadow = false;
  group.add(terrain);

  /* the world beyond the fences: a huge ring of the same ground so the
     horizon never shows an edge, and distant peaks for the mountains */
  {
    const far = new THREE.Mesh(new THREE.CircleGeometry(SIZE * 6, 48), new THREE.MeshStandardMaterial({ color: new THREE.Color(...mix(B.colours.grass, B.colours.dry, 0.5)), roughness: 1 }));
    far.rotation.x = -Math.PI / 2; far.position.y = (B.underwater ? 0 : Math.min(waterLevel, 1)) - 0.5;
    group.add(far);
    // Continuous rolling terrain beyond the walkable square adds depth.
    if (!B.underwater) {
      const pos=[],uv=[],idx=[],rows=14,cols=128;
      const amp=B.peaks?65:site.biome==='rainforest'?48:site.biome==='desert'?32:site.biome==='antarctic'?24:18;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const a=i/cols*Math.PI*2,r=340+j/rows*1800,x=Math.cos(a)*r,z=Math.sin(a)*r;
        const fade=Math.min(1,j/3),h=far.position.y+fade*(amp*.7+N.fbm(x/280,z/280,4)*amp);
        pos.push(x,h,z);uv.push(x/480,z/480);
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,a+1,b,a+1,b+1,b)}
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
      group.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:new THREE.Color(...mix(B.colours.grass,B.colours.dry,.45)),roughness:1})));
    }
    if (B.peaks || site.biome === "arctic" || site.biome === "volcanic") {
      const ring = new THREE.Group();
      const n = 22, R = SIZE * 1.15;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + N.rnd() * 0.2;
        if (site.biome === "volcanic") break;
        const h = (B.peaks ? 180 : 60) * (0.5 + N.rnd()), r = 60 + N.rnd() * 90;
        const g = bumpy(THREE, new THREE.ConeGeometry(r, h, 9, 5), 0.28, i + 9);
        paintVertexColours(THREE, g, (x, y) => (y > h * 0.1 ? [0.95, 0.96, 1] : [0.45, 0.44, 0.44]));
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
        m.position.set(Math.cos(a) * R * (0.9 + N.rnd() * 0.5), h / 2 - 10, Math.sin(a) * R * (0.9 + N.rnd() * 0.5));
        m.scale.set(1 + N.rnd() * 1.4, 1, 1 + N.rnd() * 1.4); m.rotation.y = N.rnd() * Math.PI;
        ring.add(m);
      }
      group.add(ring);
    }
  }

  /* ---- water ---- */
  let water = null;
  if (!B.underwater && waterLevel > -4) {
    const wn = waterNormals(THREE); wn.repeat.set(40, 40);
    const wm = new THREE.MeshPhysicalMaterial({ color: site.biome === "arctic" || site.biome === "antarctic" ? 0x3a6f8f : 0x2b7fb0, transparent: true, opacity: 0.82, roughness: 0.12, metalness: 0.05, normalMap: wn, normalScale: new THREE.Vector2(0.35, 0.35) });
    water = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 8, SIZE * 8), wm);
    water.rotation.x = -Math.PI / 2; water.position.y = waterLevel;
    group.add(water);
    updaters.push((dt, t) => { wn.offset.x = t * 0.01; wn.offset.y = t * 0.007; });
  }
  if (B.underwater) {
    // the sea surface, seen from below, with a moving caustic-ish texture
    const wn = noiseTexture(THREE, 128, 150, 100, 78); wn.repeat.set(30, 30);
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 4, SIZE * 4), new THREE.MeshBasicMaterial({ color: 0x9fdcff, map: wn, transparent: true, opacity: 0.55, side: THREE.BackSide }));
    surf.rotation.x = -Math.PI / 2; surf.position.y = waterLevel; group.add(surf);
    updaters.push((dt, t) => { wn.offset.x = t * 0.02; wn.offset.y = t * 0.013; });
    // sand ripples / caustic light on the floor
    detail.repeat.set(60, 60);
    updaters.push((dt, t) => { detail.offset.x = Math.sin(t * 0.3) * 0.02; detail.offset.y = t * 0.004; });
  }

  /* ---- vegetation, rocks & scatter ---- */
  const scatter = makeScatterLibrary(THREE, B, site);
  const placed = [];
  function canPlace(x, z, r, type) {
    if (B.clear?.(x,z,type)) return false;
    if (Math.abs(x) > SIZE / 2 - 4 || Math.abs(z) > SIZE / 2 - 4) return false;
    const h = heightAt(x, z);
    if (!B.underwater && h < waterLevel + 0.4) return false;
    if (slopeAt(x, z) > 0.7) return false;
    for (const l of landmarks) if (Math.hypot(l.pos.x - x, l.pos.z - z) < l.radius + r) return false;
    for (const p of placed) if (Math.hypot(p[0] - x, p[1] - z) < p[2] + r) return false;
    const sp = B.spawn.player; if (Math.hypot(sp[0] - x, sp[1] - z) < 10) return false;
    return true;
  }
  // landmarks go first so nothing grows through them
  for (const L of B.landmarks) {
    const obj = buildLandmark(THREE, L.subject, site, N);
    if (!obj) continue;
    const y = L.subject === "everest" ? 0 : (L.subject.startsWith("iceberg") ? waterLevel : heightAt(L.x, L.z));
    obj.mesh.position.set(L.x, y + (obj.lift || 0), L.z);
    group.add(obj.mesh);
    const lm = { subject: L.subject, pos: new THREE.Vector3(L.x, y + (obj.centreY || obj.radius * 0.5), L.z), radius: obj.radius, height: obj.height || obj.radius, mesh: obj.mesh, active: obj.active };
    landmarks.push(lm);
    if (obj.footprint) {
      for(const {x,z,r} of obj.footprint) colliders.push({x:L.x+x, z:L.z+z, r});
    } else if (obj.collide !== false && L.subject !== "everest") colliders.push({ x: L.x, z: L.z, r: obj.collide || obj.radius * 0.7 });
    if (obj.update) updaters.push(obj.update);
  }
  for (const T of B.trees) {
    const lib = scatter[T.type]; if (!lib) continue;
    const count = Math.round(T.count * q);
    for (const part of lib.parts) if(part.mat.userData.wind) updaters.push((dt,t)=>{part.mat.userData.wind.value=t});
    const m = new THREE.Matrix4(), pos = new THREE.Vector3(), rot = new THREE.Euler(), scl = new THREE.Vector3(), quat = new THREE.Quaternion();
    const nearLimit = site.biome==='daintree' ? 63 : 100;
    // Spatial batches let both the camera and shadow camera skip trees behind
    // them. One world-sized instance batch kept drawing the entire forest.
    const batches = new Map();
    let n = 0, tries = 0;
    while (n < count && tries < count * 30) {
      tries++;
      let x, z;
      const fixed = T.fixed?.[tries-1];
      if (fixed) [x,z] = fixed;
      else if (T.near) { const a = N.rnd() * Math.PI * 2, r = Math.sqrt(N.rnd()) * T.near[2]; x = T.near[0] + Math.cos(a) * r; z = T.near[1] + Math.sin(a) * r; }
      else { x = (N.rnd() - 0.5) * SIZE * 0.96; z = (N.rnd() - 0.5) * SIZE * 0.96; }
      if (!fixed && lib.where && !lib.where(x, z, heightAt(x, z), slopeAt(x, z), N)) continue;
      if (!fixed && !canPlace(x, z, lib.spacing, T.type)) continue;
      const s = fixed ? fixed[2] : lib.scale[0] + N.rnd() * (lib.scale[1] - lib.scale[0]);
      const h = heightAt(x, z);
      const y = B.underwater ? h : h - 0.15;
      rot.set(0, N.rnd() * Math.PI * 2, 0); quat.setFromEuler(rot); pos.set(x, y, z); scl.set(s, s, s);
      m.compose(pos, quat, scl);
      const cell = Math.floor((x+SIZE/2)/120)+4*Math.floor((z+SIZE/2)/120);
      if(!batches.has(cell))batches.set(cell,[]);
      batches.get(cell).push(m.clone());
      placed.push([x, z, lib.spacing * 0.6]);
      if (lib.collide) colliders.push({ x, z, r: lib.collide * s });
      n++;
    }
    for(const matrices of batches.values())for(const part of lib.parts){
      const meshes=[];
      for(const far of part.farGeo?[false,true]:[false]){
        const im=new THREE.InstancedMesh(far?part.farGeo:part.geo,part.mat,matrices.length);
        im.castShadow=part.shadow!==false&&!far;im.receiveShadow=true;
        matrices.forEach((matrix,i)=>im.setMatrixAt(i,matrix));
        im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();
        im.boundingSphere.radius+=.5;group.add(im);meshes.push(im);
      }
      if(meshes.length===2){
        let last=-Infinity;
        updaters.push((dt,t,env,p)=>{
          if(!p||t-last<.35)return;last=t;
          let nearCount=0,farCount=0;
          for(const matrix of matrices){const e=matrix.elements,near=Math.hypot(e[12]-p.x,e[14]-p.z)<nearLimit;meshes[near?0:1].setMatrixAt(near?nearCount++:farCount++,matrix)}
          meshes[0].count=nearCount;meshes[1].count=farCount;
          for(const im of meshes)im.instanceMatrix.needsUpdate=true;
        });
        meshes[1].count=0;
      }
    }
  }
  // grass tufts: cheap crossed planes, in enormous numbers
  if (B.grass) {
    const count = Math.round(B.grass * 1.6 * q);
    const tex = grassBladeTexture(THREE);
    const gc = B.grassColour;
    const gmat = new THREE.MeshStandardMaterial({ map: tex, color: new THREE.Color(gc[0], gc[1], gc[2]), alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 1 });
    const wind={value:0};
    gmat.onBeforeCompile=shader=>{
      shader.uniforms.expeditionWind=wind;
      shader.vertexShader='uniform float expeditionWind;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float phase=instanceMatrix[3].x*.17+instanceMatrix[3].z*.11;
        transformed.x+=sin(expeditionWind*1.6+phase)*uv.y*uv.y*.12;`);
    };
    updaters.push((dt,t)=>{wind.value=t});
    const grassH=B.bladeHeight || (site.biome==='savanna'?1.15:.85);
    const g1 = new THREE.PlaneGeometry(1.1, grassH); g1.translate(0, grassH*.5, 0);
    const g2 = g1.clone(); g2.rotateY(Math.PI / 2);
    const im1 = new THREE.InstancedMesh(g1, gmat, count), im2 = new THREE.InstancedMesh(g2, gmat, count);
    im1.frustumCulled = im2.frustumCulled = false;
    const m = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3(), rot = new THREE.Euler();
    let n = 0, tries = 0;
    while (n < count && tries < count * 4) {
      tries++;
      const x = (N.rnd() - 0.5) * SIZE * 0.98, z = (N.rnd() - 0.5) * SIZE * 0.98;
      const h = heightAt(x, z);
      if (h < waterLevel + 0.3 || slopeAt(x, z) > 0.6) continue;
      if (site.biome === "mountain" && h > 55) continue;
      if (site.biome === "volcanic" && (h < 4 || h > 30)) continue;
      const s = 0.55 + N.rnd() * 0.7;
      rot.set(0, N.rnd() * Math.PI, 0); quat.setFromEuler(rot); pos.set(x, h - 0.05, z); scl.set(s, s * (0.8 + N.rnd() * 0.6), s);
      m.compose(pos, quat, scl); im1.setMatrixAt(n, m); im2.setMatrixAt(n, m); n++;
    }
    im1.count = im2.count = n; group.add(im1); group.add(im2);
  }

  /* ---- sky ---- */
  const sky = buildSky(THREE, B);
  scene.add(sky.mesh);

  /* ---- lights ---- */
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true;
  const sm = q >= 1 ? 2048 : 1024;
  sun.shadow.mapSize.set(sm, sm);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 400;
  const sr = 110; sun.shadow.camera.left = -sr; sun.shadow.camera.right = sr; sun.shadow.camera.top = sr; sun.shadow.camera.bottom = -sr;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.6;
  scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6b5a3a, 0.9);
  scene.add(hemi);
  scene.fog = new THREE.FogExp2(0xcfe3f5, B.fog);

  /* particles: bubbles under water, snow in the cold, fireflies at night in the jungle */
  const particles = buildParticles(THREE, B, site);
  if (particles) { scene.add(particles.points); updaters.push(particles.update); }

  /* ---- environment: colours for a given clock ---- */
  const env = { sunDir: new THREE.Vector3(0, 1, 0), elevation: 1, golden: 0, night: 0, isNight: false, label: "day" };
  const tmpC = new THREE.Color();
  function setClock(clock, playerPos) {
    // clock: 0 = sunrise … 0.5 = noon … 1 = sunset, then 1 … 1.25 night, wraps
    const day = clock % 1.25;
    let el, az;
    if (day <= 1) { el = Math.sin(day * Math.PI) * 1.05; az = -Math.PI * 0.5 + day * Math.PI; }
    else { const nt = (day - 1) / 0.25; el = -0.25 * Math.sin(nt * Math.PI) - 0.02; az = Math.PI * 0.5 + nt * Math.PI; }
    // high-latitude sites get a low sun all day
    if (site.biome === "arctic" || site.biome === "antarctic") el *= 0.42;
    const sd = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    env.sunDir.copy(sd); env.elevation = el;
    const above = Math.max(0, Math.sin(el));
    env.golden = Math.max(0, 1 - Math.abs(above - 0.12) / 0.16);          // 1 at a low sun
    env.night = 1 - Math.max(0, Math.min(1, (el + 0.05) / 0.12));         // 1 after the sun has set
    env.isNight = env.night > 0.6;
    env.label = env.isNight ? "night" : (el < 0.35 ? (day < 0.5 ? "dawn" : "dusk") : "day");
    env.clock = day;

    const warm = tmpC.setRGB(1, 0.62 + 0.38 * Math.min(1, above * 3), 0.35 + 0.65 * Math.min(1, above * 2.2));
    sun.color.copy(warm);
    sun.intensity = (0.4 + 2.4 * Math.min(1, above * 2.5)) * (B.underwater ? 0.7 : 1) * (1 - env.night * 0.93);
    sun.position.copy(sd).multiplyScalar(180).add(playerPos || new THREE.Vector3());
    if (playerPos) sun.target.position.copy(playerPos);
    const skyCol = skyColours(B, above, env.night);
    hemi.color.copy(skyCol.zenith).lerp(tmpC.setRGB(1,1,1),.45); hemi.groundColor.copy(skyCol.ground).lerp(tmpC.setRGB(.5,.45,.35),.35);
    hemi.intensity = (B.underwater ? 1.6 : .95 + .72 * above) * (1 - env.night * 0.86) + 0.12;
    scene.fog.color.copy(B.underwater ? skyCol.horizon : skyCol.horizon);
    sky.set(sd, skyCol, env.night, day);
    if (water) {
      const river = site.biome==='daintree';
      water.material.color.copy(skyCol.horizon).multiplyScalar(river ? .09 : .5)
        .add(tmpC.set(river ? 0x167969 : 0x123a55).multiplyScalar(river ? .91 : .5));
    }
    if (particles && particles.setNight) particles.setNight(env.night);
  }

  function update(dt, t, clock, playerPos) {
    setClock(clock, playerPos);
    for (const u of updaters) u(dt, t, env, playerPos);
    sky.mesh.position.copy(playerPos || new THREE.Vector3());
  }

  function dispose() {
    scene.traverse((o) => { o.skeleton?.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); } });
    sun.dispose();
  }

  return { scene, group, heightAt, slopeAt, waterLevel, underwater: !!B.underwater, landmarks, colliders, update, env, sun, dispose, spawn: B.spawn, biome: B, noise: N };
}

/* ============================================================
   sky
   ============================================================ */
function skyColours(B, above, night) {
  const c = (r, g, b) => ({ r, g, b });
  const k = B.sky;
  let zen, hor, grd;
  if (k === "outback") { zen=c(.14,.45,.81);hor=c(.98,.805,.63);grd=c(.825,.41,.205); }
  else if (k === "cold") { zen = c(0.35, 0.55, 0.85); hor = c(0.78, 0.86, 0.95); grd = c(0.75, 0.78, 0.82); }
  else if (k === "humid") { zen = c(0.45, 0.62, 0.85); hor = c(0.82, 0.86, 0.85); grd = c(0.25, 0.32, 0.18); }
  else if (k === "sea") { zen = c(0.05, 0.3, 0.55); hor = c(0.1, 0.42, 0.62); grd = c(0.1, 0.35, 0.5); }
  else if (k === "clear") { zen = c(0.28, 0.5, 0.9); hor = c(0.78, 0.86, 0.95); grd = c(0.4, 0.42, 0.28); }
  else { zen = c(0.32, 0.55, 0.9); hor = c(0.9, 0.85, 0.72); grd = c(0.55, 0.45, 0.28); }
  // low sun: warm the horizon, deepen the zenith
  const low = Math.max(0, 1 - above * 2.5);
  const lerp = (a, b, t) => a + (b - a) * t;
  const o = {
    zenith: { r: lerp(zen.r, 0.18, low * 0.6), g: lerp(zen.g, 0.25, low * 0.6), b: lerp(zen.b, 0.55, low * 0.5) },
    horizon: { r: lerp(hor.r, 1.0, low * 0.8), g: lerp(hor.g, 0.55, low * 0.8), b: lerp(hor.b, 0.35, low * 0.8) },
    ground: grd
  };
  const nd = 1 - night * 0.9;
  const T = { zenith: new THREE_Color(o.zenith.r * (1 - night) + 0.02 * night, o.zenith.g * (1 - night) + 0.03 * night, o.zenith.b * (1 - night) + 0.08 * night),
              horizon: new THREE_Color(o.horizon.r * nd + 0.04, o.horizon.g * nd + 0.05, o.horizon.b * nd + 0.1),
              ground: new THREE_Color(grd.r * nd, grd.g * nd, grd.b * nd) };
  if (B.underwater) { T.horizon.setRGB(0.05 + 0.1 * above, 0.3 + 0.2 * above, 0.5 + 0.2 * above); T.zenith.setRGB(0.1, 0.45, 0.7); }
  // The palette is in display colours; the sky shader now uses the same
  // colour management as the terrain and wildlife.
  T.zenith.convertSRGBToLinear(); T.horizon.convertSRGBToLinear(); T.ground.convertSRGBToLinear();
  return T;
}
let THREE_Color = null;

function buildSky(THREE, B) {
  THREE_Color = THREE.Color;
  const uniforms = {
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    zenith: { value: new THREE.Color(0.3, 0.5, 0.9) },
    horizon: { value: new THREE.Color(0.9, 0.85, 0.7) },
    night: { value: 0 }, time: { value: 0 }, aurora: { value: B.aurora ? 1 : 0 }, underwater: { value: B.underwater ? 1 : 0 },
    cloudCover: { value: B.sky === 'outback' ? .26 : B.sky === 'humid' ? .57 : B.sky === 'clear' ? .28 : .43 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `
      uniform vec3 sunDir; uniform vec3 zenith; uniform vec3 horizon; uniform float night; uniform float time; uniform float aurora; uniform float underwater; uniform float cloudCover;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float cloudNoise(vec2 p){ return noise(p)*.53+noise(p*2.07+13.2)*.27+noise(p*4.13+7.6)*.13+noise(p*8.31)*.07; }
      void main(){
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        vec3 col = mix(horizon, zenith, pow(up, 0.55));
        if (underwater > 0.5) { col = mix(horizon, zenith, pow(up, 0.8)); }
        float sd = max(dot(d, sunDir), 0.0);
        float sunUp = max(sunDir.y, -0.1);
        // sun disc and its glow, warmer and bigger when low
        float disc = smoothstep(0.99982, 0.99996, sd);
        float glow = pow(sd, 32.0) * .22 + pow(sd, 4.0) * .045;
        vec3 sunCol = mix(vec3(1.0, 0.48, 0.19), vec3(1.0, 0.96, 0.85), clamp(sunUp * 2.5, 0.0, 1.0));
        col += sunCol * (disc * 3.0 + glow) * (1.0 - night) * (1.0 - underwater*.7);
        // Perspective cloud banks with lit rims and shaded interiors, all in
        // the sky pass: no camera-facing cotton-ball sprites or extra draws.
        float cloudMask=1.0;
        if(underwater < .5 && d.y > .015){
          vec2 p=d.xz/(d.y+.22)*2.3+vec2(time*.004,time*.0015);
          float n=cloudNoise(p),edge=1.0-cloudCover;
          float density=smoothstep(edge,edge+.18,n)*smoothstep(.015,.12,d.y);
          cloudMask=1.0-density;
          float light=clamp((n-cloudNoise(p+sunDir.xz*.12))*3.0+.65,.25,1.0);
          vec3 shade=mix(vec3(.29,.37,.49),vec3(.94,.96,1.0),light);
          shade=mix(shade,shade*vec3(1.12,.76,.48),pow(1.0-max(sunDir.y,0.0),5.0)*.65);
          shade=mix(shade,vec3(.035,.05,.085),night*.94);
          col=mix(col,shade,density*.94);
          col+=sunCol*pow(sd,80.0)*density*(1.0-density)*.5*(1.0-night);
        }
        // ground haze below the horizon
        col = mix(col, horizon, (1.0-smoothstep(-0.15, 0.0, d.y)) * 0.7);
        // stars: an equal-angle grid over the sky dome, one small round
        // point per cell, each with its own size, tint, twinkle phase and
        // speed so they shimmer independently instead of pulsing in unison
        if (night > 0.05 && d.y > 0.0) {
          vec3 moonDir=normalize(vec3(-sunDir.x,max(.22,-sunDir.y),-sunDir.z));
          float moon=smoothstep(.99972,.99994,dot(d,moonDir));
          float maria=.75+.25*noise(d.xz*700.0);
          col+=vec3(.72,.79,.91)*moon*maria*night*cloudMask;
          float el = asin(clamp(d.y, 0.0, 1.0));
          float az = atan(d.x, d.z);
          float rowf = el * 40.0;
          float row = floor(rowf);
          float cols = max(6.0, floor(250.0 * cos((row + 0.5) / 40.0)));
          float colf = (az + 3.14159265) / 6.2831853 * cols;
          vec2 cell = vec2(floor(colf), row);
          float s = hash(cell);
          if (s > 0.955) {
            vec2 f = vec2(fract(colf), fract(rowf));
            vec2 off = vec2(hash(cell + 7.7), hash(cell + 3.3)) * 0.6 + 0.2;
            float r = length(f - off);
            float mag = hash(cell + 17.3);
            float phase = hash(cell + 41.7) * 6.2832;
            float rate = 0.6 + hash(cell + 93.1) * 2.4;
            float twinkle = 0.7 + 0.3 * sin(time * rate + phase);
            float size = 0.07 + mag * mag * 0.1;
            vec3 tint = mix(vec3(1.0, 0.92, 0.8), vec3(0.8, 0.9, 1.0), hash(cell + 5.5));
            float star = (1.0-smoothstep(size*.25,size,r)) * (0.3 + 0.7 * mag) * twinkle * smoothstep(0.0, 0.25, d.y);
            col += tint * star * night * cloudMask;
          }
        }
        // aurora: ribbons of green light across the northern sky at night
        if (aurora > 0.5 && night > 0.2 && d.y > 0.05 && d.z < 0.2) {
          float band = d.y;
          float w = noise(vec2(d.x * 3.0 + time * 0.05, band * 6.0 - time * 0.08)) * 0.6 + noise(vec2(d.x * 9.0 - time * 0.1, band * 12.0)) * 0.4;
          float curtain = smoothstep(0.15, 0.35, band) * (1.0-smoothstep(0.45, 0.8, band)) * pow(w, 2.2) * 2.2;
          curtain *= 1.0-smoothstep(-0.4, 0.2, d.z);
          vec3 ac = mix(vec3(0.1, 0.9, 0.4), vec3(0.6, 0.2, 0.9), smoothstep(0.35, 0.7, band));
          col += ac * curtain * night * cloudMask;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return {
    mesh,
    set(sunDir, cols, night, day) {
      uniforms.sunDir.value.copy(sunDir); uniforms.zenith.value.copy(cols.zenith); uniforms.horizon.value.copy(cols.horizon);
      uniforms.night.value = night; uniforms.time.value = performance.now() / 1000;
    }
  };
}

function dotTexture(THREE) {
  const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d");
  const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.5, "rgba(255,255,255,0.6)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function buildParticles(THREE, B, site) {
  let kind = null;
  if (B.underwater) kind = "bubbles"; else if (site.biome === "arctic" || site.biome === "antarctic" || site.biome === "mountain") kind = "snow"; else if (B.sky === "humid") kind = "fireflies";
  if (!kind) return null;
  const n = kind === "snow" ? 900 : 260;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), vel = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 80; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - 0.5) * 80; vel[i] = 0.5 + Math.random(); }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: kind === "fireflies" ? 0.5 : 0.35, color: kind === "fireflies" ? 0xffe066 : 0xffffff, transparent: true, opacity: kind === "bubbles" ? 0.5 : 0.85, sizeAttenuation: true, depthWrite: false, map: dotTexture(THREE) });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return {
    points,
    setNight(nt) { if (kind === "fireflies") mat.opacity = nt * 0.9; },
    update(dt, t, env, p) {
      const a = geo.attributes.position.array;
      const cx = p ? p.x : 0, cz = p ? p.z : 0, cy = p ? p.y : 0;
      for (let i = 0; i < n; i++) {
        let y = a[i * 3 + 1];
        if (kind === "bubbles") { y += vel[i] * 1.5 * dt; a[i * 3] += Math.sin(t * 2 + i) * 0.2 * dt; if (y > cy + 25) y = cy - 8; }
        else if (kind === "snow") { y -= vel[i] * 1.6 * dt; a[i * 3] += Math.sin(t + i) * 0.4 * dt; if (y < cy - 5) y = cy + 25; }
        else { y += Math.sin(t * 1.5 + i) * 0.3 * dt; a[i * 3] += Math.cos(t + i * 0.7) * 0.4 * dt; a[i * 3 + 2] += Math.sin(t * 0.8 + i * 1.3) * 0.4 * dt; if (y > cy + 8 || y < cy - 2) y = cy + 1 + Math.random() * 3; }
        a[i * 3 + 1] = y;
        // keep the cloud of particles around the player
        if (a[i * 3] - cx > 40) a[i * 3] -= 80; if (a[i * 3] - cx < -40) a[i * 3] += 80;
        if (a[i * 3 + 2] - cz > 40) a[i * 3 + 2] -= 80; if (a[i * 3 + 2] - cz < -40) a[i * 3 + 2] += 80;
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}

/* ============================================================
   scatter library: instanced trees, rocks, bushes, coral…
   Each entry: parts [{geo, mat}] sharing one instance matrix,
   scale range, spacing, optional placement rule.
   ============================================================ */
function makeScatterLibrary(THREE, B, site) {
  const lib = {};
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o));
  const bark = barkMaterial(THREE);
  const leaves = foliageMaterial(THREE), needles = foliageMaterial(THREE,true);
  const treeParts=kind=>{
    const make=distant=>kind==='pine'?pineTree(THREE,needles,bark,distant):broadleafTree(THREE,kind,leaves,bark,distant);
    const near=make(false),far=make(true);
    near.forEach((part,i)=>{part.farGeo=far[i].geo});return near;
  };

  // Open, branching canopies with individual leafy sprays.
  lib.acacia = { parts: treeParts('acacia'), scale:[.7,1.5], spacing:9, collide:.6 };
  lib.bush = { parts:[{geo:leafCloud(THREE,[[0,.85,0,1.1,.65,1.1,75,.7]],8,'#82944f'),mat:leaves}],scale:[.6,1.6],spacing:3,shadow:true };
  // rock
  {
    const g = bumpy(THREE, new THREE.DodecahedronGeometry(1.2, 1), 0.32, 12);
    g.scale(1.15, .72, .92); g.translate(0, 0.4, 0);
    paintVertexColours(THREE, g, (x, y, z) => {
      const strata = .8 + .16 * Math.sin(y * 11 + x * 2.2) + .08 * Math.sin(z * 9);
      const lichen = Math.max(0, y - .5) * .09;
      return [strata + lichen, strata + lichen, strata];
    });
    const col = B.colours.rock;
    lib.rock = { parts: [{ geo: g, mat: mineralMaterial(THREE, new THREE.Color(col[0], col[1], col[2]), 112) }], scale: [0.4, 2.6], spacing: 3, collide: 0.9 };
  }
  if(site.biome==="outback") return addScrub(THREE,lib,makeNoise(B.seed+8));
  // ice chunk
  {
    const g = bumpy(THREE, new THREE.DodecahedronGeometry(1.4, 1), 0.3, 13); g.scale(1.4, 0.7, 1); g.translate(0, 0.4, 0);
    paintVertexColours(THREE, g, (x, y) => {
      const top = Math.max(0, Math.min(1, (y + .6) / 1.7));
      return [.58 + top * .42, .8 + top * .2, .94 + top * .06];
    });
    lib.icechunk = { parts: [{ geo: g, mat: mineralMaterial(THREE, 0xe7f7ff, 113, true) }], scale: [0.5, 3], spacing: 4, collide: 1.2, where: (x, z, h) => h < 12 };
  }
  lib.pine = { parts:treeParts('pine'),scale:[.7,1.7],spacing:5,collide:.5,
    where:(x,z,h,s)=>site.biome==='mountain'?(h<50&&s<.6):(site.biome==='yellowstone'?(z< -40||h>12||(x>120&&z>100)):true) };
  lib.kapok = { parts:treeParts('kapok'),scale:[.8,1.6],spacing:10,collide:1.2,where:(x,z,h)=>h>2.5 };
  // palm
  {
    const trunk = taperedCurve(THREE, [[0,0,0],[.2,3,.1],[.45,6,0],[.6,7.8,0]], .32, .15, 14, 7);
    const parts = [{ geo: trunk, mat: barkMaterial(THREE,"#a98b64") }];
    const fronds = [];
    for (let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const stem=taperedCurve(THREE,[[0,0,0],[0,.8,1.8],[0,-1.3,4.5]],.035,.008,10,5);stem.rotateY(a);stem.translate(.6,7.8,0);fronds.push(stem);
      for(let j=1;j<9;j++)for(const sx of [-1,1]){
        const t=j/10,len=1.35*Math.sin(Math.PI*t)+.24;
        const f=blade(THREE,len,.34,-.28,sx*.08,4);f.rotateY(sx*1.35);f.translate(0,Math.sin(t*Math.PI)*.9-t*t*1.3,4.5*t);f.rotateY(a);f.translate(.6,7.8,0);fronds.push(f);
      }
    }
    const merged = mergeForms(THREE, fronds);
    paintVertexColours(THREE, merged, (x,y,z)=>{const v=.72+.3*Math.max(0,Math.min(1,(y-6.4)/2.3));return [v*.8,v,v*.72]});
    parts.push({ geo: merged, mat: std({ color: 0x5e9e48, vertexColors:true, side: THREE.DoubleSide, roughness:.8 }) });
    lib.palm = { parts, scale: [0.7, 1.4], spacing: 5, collide: 0.4, where: (x, z, h) => site.biome === "desert" ? true : h > 1.5 && h < 6 };
  }
  // fern
  {
    const parts = [];
    const leaves=[];for(let i=0;i<6;i++){
      const a=i*Math.PI*2/6,stem=taperedCurve(THREE,[[0,.05,0],[0,.65,.65],[0,.18,1.65]],.018,.004,4,3);stem.rotateY(a);leaves.push(stem);
      for(let j=1;j<6;j++)for(const sx of [-1,1]){
        const t=j/6,l=blade(THREE,.5*Math.sin(t*Math.PI)+.06,.18,.065,0,2);l.rotateY(sx*1.2);l.translate(0,Math.sin(t*Math.PI)*.62,t*1.65);l.rotateY(a);leaves.push(l);
      }
    }
    const geo=mergeForms(THREE,leaves);paintVertexColours(THREE,geo,(x,y,z)=>{const t=.65+.3*Math.max(0,Math.min(1,y/.6));return[t*.72,t,t*.6]});
    parts.push({ geo, mat: std({ color: 0x65a246, vertexColors:true, side: THREE.DoubleSide }), shadow: false });
    lib.fern = { parts, scale: [0.6, 1.6], spacing: 1.5 };
  }
  if (site.biome==="daintree") addRainforest(THREE,lib);
  if (B.sky==="humid") return lib;
  // Galápagos prickly pear: joined, flattened pads instead of two open tubes.
  {
    const pads=[];
    for(const [x,y,z,rx,ry,rz,lean] of [[0,.75,0,.43,.8,.2,-.08],[.1,1.95,0,.44,.62,.18,.08],[-.49,1.25,.06,.38,.55,.16,.48],[.61,1.6,-.04,.38,.62,.17,-.5],[.93,2.38,0,.3,.43,.14,-.22]]){
      const pad=new THREE.SphereGeometry(1,8,6);pad.scale(rx,ry,rz);pad.rotateZ(lean);pad.translate(x,y,z);pads.push(pad);
    }
    const geo=mergeForms(THREE,pads);paintVertexColours(THREE,geo,(x,y,z)=>{const t=.68+.25*Math.max(0,Math.min(1,y/2.8));return[t*.82,t,t*.72]});
    const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#e3ead4';ctx.fillRect(0,0,64,64);
    for(let y=7;y<64;y+=12)for(let x=5;x<64;x+=12){const px=x+(Math.floor(y/12)%2)*5;ctx.fillStyle='#6c7f59';ctx.beginPath();ctx.arc(px,y,1.1,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f8f2dc';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(px-1.8,y+2);ctx.lineTo(px+.6,y-2);ctx.stroke()}
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
    lib.cactus = { parts: [{ geo, mat: std({ color: 0x80a759, map, vertexColors:true }) }], scale: [0.5, 1.4], spacing: 3, collide: 0.4, where: (x, z, h) => h > 4 && h < 34 };
  }
  // coral: branching staghorn clusters, round brain corals, waving kelp and anemones
  {
    const branches = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, len = 1.4 + (i % 3) * 0.5;
      const b = new THREE.CylinderGeometry(0.05, 0.14, len, 5); b.translate(0, len / 2, 0); b.rotateZ(0.5 + (i % 2) * 0.35); b.rotateY(a); branches.push(b);
      const tip = new THREE.SphereGeometry(0.12, 5, 4); tip.translate(0, len, 0); tip.rotateZ(0.5 + (i % 2) * 0.35); tip.rotateY(a); branches.push(tip);
      for(const sx of [-1,1]){const fork=taperedCurve(THREE,[[0,len*.55,0],[sx*.3,len*.8,0],[sx*.55,len*.98,.15]],.075,.018,5,5);fork.rotateZ(.5+(i%2)*.35);fork.rotateY(a);branches.push(fork)}
    }
    const base = bumpy(THREE, new THREE.SphereGeometry(0.7, 8, 6), 0.3, 31); base.scale(1, 0.5, 1); branches.push(base);
    const geo = mergeGeos(THREE, branches);
    paintVertexColours(THREE, geo, (x, y, z) => {
      const tip=Math.max(0,Math.min(1,(y-1.1)/1.4));
      return [.75+tip*.25,.4+tip*.48,.34+tip*.44];
    });
    lib.coral = { parts: [{ geo, mat: std({ vertexColors: true, roughness: .88 }) }], scale: [0.7, 2.6], spacing: 2.5, collide: 0.6, where: (x, z, h) => h > 8 };
    const brain = bumpy(THREE, new THREE.SphereGeometry(1.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.08, 33);
    const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),pixels=ctx.createImageData(128,128);
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const ridge=Math.abs(Math.sin(x*.29+Math.sin(y*.19)*1.9+Math.sin(y*.067)*2.2));
      const v=Math.round(76+Math.pow(ridge,.45)*166),k=(y*128+x)*4;
      pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=v;pixels.data[k+3]=255;
    }
    ctx.putImageData(pixels,0,0);const folds=new THREE.CanvasTexture(c);folds.colorSpace=THREE.SRGBColorSpace;folds.anisotropy=4;
    lib.brain = { parts: [{ geo: brain, mat: std({ color:0xc7ab66,map:folds,roughness:.9 }) }], scale: [0.5, 2], spacing: 3, collide: 0.8, where: (x, z, h) => h > 8 };
    const straps=[];for(let i=0;i<4;i++){
      const w=blade(THREE,2.3+(i%3)*.6,.28+(i%2)*.1,.22,(i-1.5)*.19,5);
      w.rotateX(-Math.PI/2);w.rotateY(i*2.4);w.translate(Math.cos(i*2.4)*.13,0,Math.sin(i*2.4)*.13);straps.push(w);
    }
    const kelpGeo=mergeForms(THREE,straps);paintVertexColours(THREE,kelpGeo,(x,y,z)=>{const t=.58+Math.min(1,y/3.5)*.35;return[t*.66,t,t*.74]});
    const kelpMat=std({color:0x69a65a,vertexColors:true,side:THREE.DoubleSide});const sway={value:0};kelpMat.userData.wind=sway;
    kelpMat.onBeforeCompile=shader=>{shader.uniforms.kelpTime=sway;shader.vertexShader='uniform float kelpTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float phase=0.;
      #ifdef USE_INSTANCING
        phase=instanceMatrix[3].x*.1+instanceMatrix[3].z*.14;
      #endif
      transformed.x+=sin(kelpTime*.7+position.y*.8+phase)*position.y*position.y*.035;`)};
    lib.seaweed = { parts: [{ geo: kelpGeo, mat: kelpMat, shadow: false }], scale: [0.6, 1.8], spacing: 1.2 };
    const tent = [];
    for (let i = 0; i < 10; i++) { const a=i*Math.PI/5,r=.28+(i%3)*.06;tent.push(taperedCurve(THREE,[[Math.cos(a)*r,.12,Math.sin(a)*r],[Math.cos(a)*r*1.7,.65,Math.sin(a)*r*1.7],[Math.cos(a)*r*1.45,1.1+(i%3)*.09,Math.sin(a)*r*1.45]],.06,.014,6,4)); }
    const disc = new THREE.CylinderGeometry(0.4, 0.3, 0.2, 10); disc.translate(0, 0.1, 0); tent.push(disc);
    const anemone=mergeForms(THREE,tent);paintVertexColours(THREE,anemone,(x,y,z)=>{const t=Math.min(1,Math.max(0,y/1.25));return[.65+t*.3,.3+t*.52,.68+t*.23]});
    lib.anemone = { parts: [{ geo: anemone, mat: std({ vertexColors:true, roughness: 0.65 }) }], scale: [0.6, 1.6], spacing: 1.5, where: (x, z, h) => h > 8 };
  }
  return lib;
}

function mergeGeos(THREE, geos) {
  // tiny merge: all geometries must be non-indexed-compatible PlaneGeometry/Cylinder etc; we convert to non-indexed
  const parts = geos.map((g) => g.toNonIndexed());
  let total = 0; for (const g of parts) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return out;
}

/* ============================================================
   landmarks
   ============================================================ */
function buildLandmark(THREE, id, site, N) {
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o));
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };

  // Group small architectural parts by finish. A line of planks or a
  // set of rigging costs a single draw, even on the close-up camera.
  const box = (x,y,z,w,h,d) => new THREE.BoxGeometry(w,h,d).translate(x,y,z);
  const batch = (pieces,colour) => add(mergeForms(THREE,pieces),std({color:colour}));
  function chest(x,y,z) {
    const lid = new THREE.CylinderGeometry(.65,.65,2,20,1,false,0,Math.PI).rotateZ(Math.PI/2);
    const boards = [lid.translate(0,1,0)];
    for (let i=0;i<5;i++) boards.push(box(0,.1+i*.2,0,2,.192,1.3));
    batch(boards,0x94542b).position.set(x,y,z);
    const brass=[box(0,.86,.692,.31,.41,.1),box(0,.997,0,2.06,.095,1.36)];
    for (const s of [-1,1]) {
      const band = new THREE.TorusGeometry(.667,.048,7,22,Math.PI).rotateY(Math.PI/2);
      brass.push(band.translate(s*.775,1,0));
      for(const face of [-1,1]) brass.push(box(s*.775,.5,face*.655,.107,1,.046));
    }
    batch(brass,0xe1b55d).position.set(x,y,z);
  }

  if (id === "uluru") {
    const stone = mineralMaterial(THREE,0xffffff,73);
    stone.flatShading=false;
    return uluru(THREE,N,stone);
  }
  if (id === "falls") return falls(THREE,N,mineralMaterial(THREE,0xffffff,124),dotTexture(THREE));
  if (id === "baobab") {
    const trunk = bumpy(THREE, new THREE.CylinderGeometry(2.2, 4.2, 16, 12, 6), 0.06, 5); trunk.translate(0, 8, 0);
    const wood=[trunk],crowns=[];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, len = 6 + N.rnd() * 5;
      const x=Math.cos(a)*(1.5+len*.72),z=Math.sin(a)*(1.5+len*.72),y=15.5+len*.62;
      wood.push(taperedCurve(THREE,[[Math.cos(a),12,Math.sin(a)],[x*.45,17,z*.45],[x,y,z]],1,.14,12,8));
      crowns.push([x,y,z,2.9,1.2,2.9,66,1.7]);
    }
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6,x=Math.cos(a),z=Math.sin(a);
      wood.push(taperedCurve(THREE,[[x*2,5,z*2],[x*3.9,1,z*3.9],[x*6.4,-.32,z*6.4]],1.22,.31,8,8));
    }
    add(mergeForms(THREE,wood),barkMaterial(THREE,'#ad9a85'));
    const leafMat=foliageMaterial(THREE);
    add(leafCloud(THREE,crowns,41,'#809952'),leafMat);
    return { mesh: g, radius: 11, height: 24, centreY: 13, collide: 4.5 };
  }
  if (id === "temple") {
    const stone=[],trim=[];
    for (let i=0;i<4;i++) {
      const size=18-i*3.3;
      stone.push(box(0,.8+i*1.6,0,size,1.58,size));
      trim.push(box(0,1.53+i*1.6,0,size+.24,.16,size+.24));
    }
    for(const x of [-3.3,3.3]) for(const z of [-3.3,3.3]) {
      for(let i=0;i<8;i++)stone.push(new THREE.CylinderGeometry(.71,.74,.72,12).translate(x,6.77+i*.74,z));
      for(const y of [6.61,12.1])trim.push(box(x,y,z,1.78,.44,1.78));
    }
    for(let i=0;i<20;i++) trim.push(box(0,.16+i*.32,10.44-i*.34,3.3,.32,.72));
    stone.push(box(0,12.86,0,10.56,.98,10.56));
    trim.push(box(0,13.42,0,11,.24,11),box(0,13.69,0,9.9,.39,9.9));
    add(mergeForms(THREE,stone),sandstoneMaterial(THREE,0x9c9580,2));
    batch(trim,0x787561);
    const gold=[box(0,6.62,0,2.15,.46,1.64),new THREE.SphereGeometry(1,16,12).scale(.83,1.1,.68).translate(0,7.83,0)];
    for(const sx of [-1,1])gold.push(new THREE.ConeGeometry(.31,.78,7).translate(sx*.54,8.6,0));
    add(mergeForms(THREE,gold),std({color:0xffc83d,metalness:.48,roughness:.28}));
    const vines=[];
    // Keep the original number of noise samples so scenery and spawn points
    // in existing expeditions remain deterministic.
    for(let i=0;i<10;i++) {
      const x=(N.rnd()-.5)*9, length=2+N.rnd()*6, z=(N.rnd()<.5?-1:1)*5.32;
      vines.push(taperedCurve(THREE,[[x,13.56,z*.91],[x+.25,12.9,z],[x-.18,13-length,z*.96]],.135,.028,12,6));
    }
    batch(vines,0x406229);
    return { mesh: g, radius: 12, height: 14, centreY: 6, collide: 9 };
  }
  if (id === "wreck") {
    const hull=[],rails=[],rigging=[];
    // Keel and strakes follow a common bowed profile. Gaps toward the stern
    // leave the frames visible through the broken planking.
    const rib=(x,t)=>Math.sqrt(Math.max(0,1-(x/13)**2))*(1.2+t*2.3);
    const deck=(x,t)=>.36+t*4.8+(x/13)**2*1.8;
    for(let x=-12;x<=12;x+=2) {
      const points=[];
      for (let j=-4;j<=4;j++)points.push([x,deck(x,Math.abs(j)/4),Math.sign(j)*rib(x,Math.abs(j)/4)]);
      rails.push(taperedCurve(THREE,points,.21,.21,18,6));
    }
    for(const s of [-1,1])for(let i=0;i<10;i++) {
      const t=i/9,points=[];
      for(let x=(i%4===1?-9:-13);x<=13;x++)points.push([x,deck(x,t),s*rib(x,t)]);
      hull.push(taperedCurve(THREE,points,.29,.265,28,7));
    }
    rails.push(taperedCurve(THREE,[[-13,0,0],[0,.22,0],[13,0,0]],.49,.35,14,8));
    rails.push(taperedCurve(THREE,[[2,0,0],[0,10,0],[-3,22,0]],.44,.2,14,8));
    for(const y of [11,17]) {
      const x=(10-y)*.25,r=y>12?4:5;
      rails.push(taperedCurve(THREE,[[x,y,-r],[x,y,0],[x,y,r]],.21,.11,8,6));
      for(const s of [-1,1])rigging.push(taperedCurve(THREE,[[x,y,r*s],[x-1,y-4,3*s],[-4,5.2,3.35*s]],.055,.052,14,5));
    }
    batch(hull,0x714932);batch(rails,0x472f24);batch(rigging,0x8c7252);
    chest(6,0,4);
    return { mesh: g, radius: 16, height: 22, centreY: 6, collide: 8 };
  }
  if (id === "sledge") {
    const wood=[],runners=[];
    for (let i=0;i<9;i++) wood.push(box(-1.34+i*.31,.57,0,.288,.116,1.44));
    for(const s of [-1,1]) {
      runners.push(taperedCurve(THREE,[[-1.67,.088,s*.61],[1.22,.088,s*.61],[1.65,.26,s*.61],[1.73,.7,s*.61]],.087,.076,24,8));
      for (const x of [-1.04,0,1.04])wood.push(box(x,.32,.61*s,.127,.49,.13));
      wood.push(taperedCurve(THREE,[[-1.2,.51,s*.61],[-1.38,1.06,s*.61],[-1.62,1.32,s*.61]],.066,.06,8,7));
    }
    wood.push(box(-1.61,1.32,0,.144,.127,1.36));
    batch(wood,0x996340);batch(runners,0x5b4840);
    return { mesh: g, radius: 3, height: 1.5, centreY: .6, collide: 1.2 };
  }
  if (id === "pirate") {
    chest(0,0,0);
    const basalt=mineralMaterial(THREE,0x4c4440,44);basalt.vertexColors=false;
    const rock=add(bumpy(THREE,new THREE.SphereGeometry(5,16,12),.25,44),basalt,6,1,-4);
    rock.scale.set(1.6,.9,1);
    return { mesh: g, radius: 9, height: 5, centreY: 1, collide: 2 };
  }
  if (id === "hut") {
    const planks=[],frames=[],glass=[];
    for(let i=0;i<16;i++) planks.push(box(0,.105+i*.218,0,8,.212,6));
    for(const s of [-1,1]){
      const x=s*2.43;
      glass.push(box(x,2.06,3.05,1.44,1.22,.1));
      for (const dx of [-.76,0,.76])frames.push(box(x+dx,2.06,3.132,.087,1.41,.14));
      for (const dy of [-.66,0,.66])frames.push(box(x,2.06+dy,3.14,1.66,.091,.139));
      for (const z of [-3,3])frames.push(box(s*3.94,1.76,z,.23,3.54,.235));
      frames.push(box(s*.7,1.2,3.11,.14,2.4,.22));
    }
    frames.push(box(0,2.4,3.11,1.55,.17,.22),box(0,.09,3.42,1.84,.18,.82));
    batch(planks,0x815639);batch(frames,0xc9b897);batch(glass,0x456075);
    const roof=new THREE.ConeGeometry(6.6,2.4,4).rotateY(Math.PI/4).scale(1,1,.8);
    add(roof,std({color:0xdce7ed}),0,4.64,0);
    batch([box(0,1.15,3.04,1.3,2.3,.12),box(2.4,5,-.98,.54,2.2,.56),box(2.4,6.11,-.98,.64,.2,.68)],0x412f23);
    return { mesh: g, radius: 8, height: 6, centreY: 2.5, collide: 5.5 };
  }
  if (id === "volcano") return { mesh: g, radius: 120, height: 70, centreY: 40, collide: false };
  if (id === "everest") {
    // the great peak, far beyond the north edge, with the famous plume of snow
    const geo = bumpy(THREE, new THREE.ConeGeometry(420, 520, 9, 6), 0.14, 88);
    paintVertexColours(THREE, geo, (x, y) => (y > -120 ? [0.97, 0.98, 1] : [0.42, 0.4, 0.4]));
    const m = new THREE.Mesh(geo, std({ vertexColors: true, flatShading: true })); m.position.y = 160;
    g.add(m);
    for (let i = 0; i < 4; i++) {
      const geo2 = bumpy(THREE, new THREE.ConeGeometry(260, 330, 8, 4), 0.14, 90 + i);
      paintVertexColours(THREE, geo2, (x, y) => (y > -60 ? [0.95, 0.96, 1] : [0.45, 0.43, 0.43]));
      const s = new THREE.Mesh(geo2, std({ vertexColors: true, flatShading: true })); s.position.set((i - 1.5) * 380, 90, 120 + i * 40);
      g.add(s);
    }
    return { mesh: g, radius: 420, height: 700, centreY: 400, collide: false };
  }
  if (id === "pyramids" || id === "pyramid2") {
    const big = id === "pyramids";
    const geo = new THREE.ConeGeometry(big ? 115 : 80, big ? 73 : 52, 4, 1);
    const m = add(geo, sandstoneMaterial(THREE, 0xd3b787, big ? 6 : 4), 0, (big ? 73 : 52) / 2 - 1, 0); m.rotation.y = Math.PI / 4;
    return { mesh: g, radius: big ? 90 : 62, height: big ? 73 : 52, centreY: big ? 30 : 22, collide: big ? 82 : 58 };
  }
  if (id === "sphinx") {
    const stoneMap=noiseTexture(THREE,128,224,60,119),stoneBump=stoneMap.clone();stoneBump.colorSpace=THREE.NoColorSpace;
    const stone = std({color:0xc9a97a,map:stoneMap,bumpMap:stoneBump,bumpScale:.1,roughness:.98}),forms=[];
    const oval=(x,y,z,rx,ry,rz)=>{const geo=new THREE.SphereGeometry(1,12,8);geo.scale(rx,ry,rz);geo.translate(x,y,z);forms.push(geo)};
    oval(0,4,-1,6.8,4.5,16.5);oval(0,7.4,7,5.2,5.4,5.7);
    for(const side of [-1,1]){oval(side*4.5,2.5,12.5,2.35,2.6,8.4);oval(side*4.5,1.8,19,2.5,1.8,2.2)}
    oval(0,14.2,7.7,3.9,4.6,3.2);oval(0,12.8,10.25,2.8,2.3,1.35);oval(0,14.1,11.5,.85,1.2,.8);
    for(const side of [-1,1])forms.push(taperedCurve(THREE,[[side*2.8,17.3,7.5],[side*4.5,15.4,6.8],[side*5.4,10.9,6.2]],1.35,.7,9,7));
    // Carved eyebrows, eyes and mouth read at camera height rather than only
    // as stacked boxes; merge each surface into one draw.
    const carvings=[];for(const side of [-1,1]){
      const eye=new THREE.SphereGeometry(1,8,5);eye.scale(.68,.22,.14);eye.translate(side*1.3,14.8,10.95);carvings.push(eye);
      forms.push(taperedCurve(THREE,[[side*.65,15.35,10.9],[side*1.3,15.6,10.8],[side*2,15.25,10.7]],.14,.08,5,5));
    }
    carvings.push(taperedCurve(THREE,[[-1.2,11.9,11.15],[0,11.65,11.48],[1.2,11.9,11.15]],.09,.07,8,4));
    add(mergeForms(THREE,forms),stone);
    add(mergeForms(THREE,carvings),std({color:0x75604a,roughness:1}));
    return { mesh: g, radius: 22, height: 20, centreY: 8, collide: 18 };
  }
  if (id === "geyser") {
    add(new THREE.ConeGeometry(6, 2.5, 12), std({ color: 0xd9d2c2 }), 0, 1.2, 0);
    // the eruption: a column of white particles that rises every so often
    const n = 400, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, transparent: true, opacity: 0.8, depthWrite: false, map: dotTexture(THREE) }));
    pts.frustumCulled = false; g.add(pts);
    const state = { active: false, phase: 0 };
    const period = 150, dur = 24;
    const update = (dt, t) => {
      const cyc = t % period; state.active = cyc < dur; pts.visible = state.active;
      if (!state.active) return;
      const power = Math.sin(Math.min(1, cyc / dur) * Math.PI);
      const a = geo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        const life = ((t * 1.7 + i * 0.37) % 1);
        const h = life * 50 * power;
        a[i * 3] = Math.sin(i * 7.1) * (0.6 + life * 4); a[i * 3 + 1] = 2 + h; a[i * 3 + 2] = Math.cos(i * 3.3) * (0.6 + life * 4);
      }
      geo.attributes.position.needsUpdate = true;
    };
    return { mesh: g, radius: 12, height: 50, centreY: 20, collide: 6, update, active: () => state.active };
  }
  if (id === "hotspring") {
    // Several radial rows retain the blue/green/yellow bacterial bands. A
    // circle fan had only a blue centre and red edge, losing every middle band.
    const geo = new THREE.RingGeometry(0, 24, 64, 16);
    paintVertexColours(THREE, geo, (x, y) => { const d = Math.hypot(x, y) / 24; return d < 0.45 ? [0.1, 0.5, 0.85] : d < 0.65 ? [0.2, 0.75, 0.6] : d < 0.82 ? [0.9, 0.75, 0.1] : [0.85, 0.35, 0.1]; });
    const m = add(geo, std({ vertexColors: true, roughness: 0.2 }), 0, 0.3, 0); m.rotation.x = -Math.PI / 2;
    return { mesh: g, radius: 24, height: 2, centreY: 0.5, collide: 22 };
  }
  if (id === "oasis") {
    const geo = new THREE.CircleGeometry(22, 32);
    const m = add(geo, std({ color: 0x2f7fa0, roughness: 0.1, transparent: true, opacity: 0.85 }), 0, 0.2, 0); m.rotation.x = -Math.PI / 2;
    return { mesh: g, radius: 24, height: 2, centreY: 0.5, collide: 20 };
  }
  if (id === "iceberg" || id === "iceberg2") {
    const geo = bumpy(THREE, new THREE.DodecahedronGeometry(id === "iceberg" ? 34 : 22, 1), 0.3, id === "iceberg" ? 51 : 52);
    geo.scale(1.5, 0.75, 1);
    paintVertexColours(THREE,geo,(x,y,z)=>{const top=Math.max(0,Math.min(1,(y+12)/28));return[.55+top*.45,.8+top*.2,.94+top*.06]});
    const m = add(geo, mineralMaterial(THREE, 0xe6f5ff, 115, true), 0, id === "iceberg" ? 8 : 4, 0);
    return { mesh: g, radius: id === "iceberg" ? 50 : 34, height: 34, centreY: 12, collide: false, lift: 0 };
  }
  return null;
}
