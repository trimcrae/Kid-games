#!/usr/bin/env node
// CHROMIUM_PATH=/usr/bin/chromium node tests/craepets-art.cjs
// Exercise the shipped page and Blender sheets in a private, offline profile.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { chromium } = require('playwright-core');

async function checkArt(art) {
  const pets = window.CPPets;
  const poses = ['stride', 'walk', 'pass', 'step', 'settle', 'happywalk', 'happystep'];
  const frames = ['idle', 'blink', 'sleep', 'happy', ...poses];
  const wear = [...pets.WEAR.map(item => item.id), 'tiara', 'crown'];
  const check = (condition, message) => { if (!condition) throw Error(message); };
  const tile = document.createElement('canvas');
  const pixels = tile.getContext('2d', { willReadFrequently: true });
  const stage = document.createElement('canvas');
  stage.width = 520;
  stage.height = 550;
  const ctx = stage.getContext('2d');
  // Capture the actual transforms at composite time, including the body's
  // reflection and breathing. Keep the native draws so failures surface.
  const draws = [];
  const nativeDraw = ctx.drawImage;
  ctx.drawImage = function (...args) {
    draws.push(this.getTransform());
    nativeDraw.apply(this, args);
  };
  const load = async file => {
    const img = new Image();
    img.src = 'art/' + file;
    await img.decode();
    return img;
  };
  const getPixels = (image, sheet, key) => {
    const [col, row] = sheet.tiles[key] || [];
    const { width, height } = tile;
    check(col >= 0 && row >= 0 && (col+1)*width <= image.width && (row+1)*height <= image.height,
      sheet.file + ' missing or truncated ' + key);
    pixels.clearRect(0, 0, width, height);
    pixels.drawImage(image, col*width, row*height, width, height, 0, 0, width, height);
    return pixels.getImageData(0, 0, width, height).data;
  };
  // Recompute the eye box from the losslessly encoded ID pass instead of
  // relying on the anchors supplied by the renderer in the manifest.
  function maskInfo(mask, lit, label) {
    let body = 0, accent = 0, eyes = 0, left = tile.width, right = 0, top = tile.height, bottom = 0;
    for (let i = 0; i < mask.length; i += 4) {
      if (mask[i+3] < 128) continue;
      if (lit[i+3] < 32) throw Error(label + ' mask extends beyond the lit silhouette');
      if (mask[i] >= 192) body++;
      if (mask[i+1] >= 192) accent++;
      if (mask[i+2] < 192) continue;
      eyes++;
      const x = (i/4) % tile.width, y = Math.floor(i/4/tile.width);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    check(body > 1000 && accent > 50 && eyes > 20, label + ' missing body, accent or eye pixels');
    return [(left+right+1)/(2*tile.width), (top+bottom+1)/(2*tile.height)];
  }
  check(pets.SPECIES.length === 7, 'incomplete species roster');
  let composites = 0;
  for (const {id} of pets.SPECIES) {
    const sheet = art.sheets[id];
    const [lit, mask] = await Promise.all([load(sheet.file), load(sheet.idfile)]);
    [tile.width, tile.height] = sheet.tile;
    const eyes = {}, sprites = new Set();
    for (const frame of frames) {
      const label = id + ' ' + frame;
      const p = getPixels(lit, sheet, frame);
      eyes[frame] = maskInfo(getPixels(mask, sheet, frame+'-id'), p, label);
      const sprite = pets.sprite(id, 'sky', frame);
      check(sprite && !sprites.has(sprite), label + ' did not resolve to its own tinted frame');
      sprites.add(sprite);
    }
    for (const item of wear) {
      const p = getPixels(lit, sheet, 'wear-' + item);
      check(p.some((value,i) => i%4 === 3 && value > 127), id + ' empty ' + item);
    }
    const cycle = new Set(), happy = new Set();
    for (let tick = 0; tick < 120; tick++) {
      const pose = pets.walkPose(id, tick/60, false);
      const smile = pets.walkPose(id, tick/60, true);
      check(Number.isFinite(pose.lift) && eyes[pose.frame], id + ' invalid walk pose');
      cycle.add(pose.frame);
      happy.add(smile.frame);
    }
    for (const frame of ['idle','stride','walk','pass','settle','step'])
      check(cycle.has(frame), id + ' gait skipped ' + frame);
    check(happy.has('happywalk') && happy.has('happystep'), id + ' never switched happy paws');
    check(sheet.poses.walk.angle * sheet.poses.step.angle < 0, id + ' walks on only one side');
    const outfit = {head:'beanie',face:'glasses',neck:'bowtie'};
    for (const frame of frames) for (const flip of [false,true]) {
      const label = id + ' ' + frame + (flip ? ' left' : ' right');
      const pose = poses.includes(frame);
      draws.length = 0;
      const box = pets.draw(stage,id,'sky',{frame,flip,wear:outfit,cx:247,bob:-11,breathe:.026,scale:19});
      check(draws.length === 4 && ctx.getTransform().isIdentity, label + ' incomplete or leaked composite');
      const [body,...layers] = draws;
      const point = (matrix, [u,v]) => new DOMPoint(box.x + box.w*u, box.y + box.h*v).matrixTransform(matrix);
      // The lid shifts up when smiling, while the rims of the glasses
      // should sit in the same place on the bridge of the nose.
      const open = frame === 'happywalk' ? 'walk' : frame === 'happystep' ? 'step' : frame;
      const target = point(body, pose ? eyes[open] : eyes.idle);
      for (const layer of layers) {
        const p = point(layer, eyes.idle);
        check(Math.hypot(p.x-target.x,p.y-target.y) < 1.8, label + ' wardrobe slipped from eyes');
        const relative = body.inverse().multiply(layer);
        const angle = pose ? sheet.poses[frame].angle : 0;
        check(Math.abs(Math.atan2(relative.b,relative.a)-angle) < .0001, label + ' wardrobe rotated off axis');
      }
      check((body.a < 0) === flip, label + ' wrong facing direction');
      composites++;
    }
  }
  return {species:pets.SPECIES.length,frames:frames.length,wear:wear.length,composites};
}

async function run() {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, headless:true});
  try {
    const page = await browser.newPage({serviceWorkers:'block', reducedMotion:'no-preference'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (url.hostname !== 'arcade.test' || !file.startsWith(root + path.sep)) return route.abort();
      return route.fulfill({path:file});
    });
    await page.addInitScript(() => localStorage.setItem('craepets.voice','0'));
    await page.goto('https://arcade.test/games/craepets/index.html');
    await page.waitForFunction(() => window.Craepets && Craepets.state());
    await page.evaluate(() => Craepets._events(false));
    // scenery.js reuses window.CPArt after pets.js captures the sheet manifest.
    const source = await fs.readFile(path.join(root, 'games/craepets/art/manifest.js'), 'utf8');
    const art = JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}')+1));
    const result = await page.evaluate(checkArt, art);
    // Verify the Nest animation consumes the same gait in the running game.
    await page.locator('#pet-name').fill('Motion test');
    await page.locator('#do-adopt').click();
    await page.evaluate(() => {
      const pet = Craepets.state().pet;
      delete pet.egg;
      pet.wear = {head:'beanie',face:'glasses',neck:'bowtie'};
      Object.assign(Craepets._anim(),{x:.25,tx:.75,happy:0,hop:0});
      window.seenFrames = [];
      const draw = CPPets.draw;
      CPPets.draw = function (canvas,id,colour,opts) {
        const result = draw(...arguments);
        if (canvas.id === 'pet-canvas' && opts.wear?.head === 'beanie')
          seenFrames.push((opts.flip ? 'left-' : 'right-') + opts.frame);
        return result;
      };
    });
    await page.waitForFunction(() => seenFrames.includes('right-walk') && seenFrames.includes('right-step'));
    await page.evaluate(() => { Object.assign(Craepets._anim(), {x:.75,tx:.25}); });
    await page.waitForFunction(() => seenFrames.includes('left-walk') && seenFrames.includes('left-step'));
    await page.evaluate(() => {
      Object.assign(Craepets._anim(), {tx:null,wanderAt:Infinity,t:124,happy:10});
    });
    await page.waitForFunction(() => seenFrames.includes('left-happy') && seenFrames.includes('left-blink'));
    await page.evaluate(() => { Craepets.state().pet.energy = 1; });
    await page.waitForFunction(() => seenFrames.includes('left-sleep'));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.reload();
    await page.waitForFunction(() => window.Craepets && Craepets.state()?.pet);
    const atRest = await page.evaluate(async () => {
      delete Craepets.state().pet.egg;
      Craepets.state().pet.energy = 90;
      const frames = [], draw = CPPets.draw;
      CPPets.draw = function (canvas,id,colour,opts) {
        if (canvas.id === 'pet-canvas') frames.push([opts.frame,opts.bob,opts.breathe]);
        return draw(...arguments);
      };
      Object.assign(Craepets._anim(),{t:144,x:.35,tx:.76,happy:0,hop:0});
      for (let i=0;i<14;i++) await new Promise(requestAnimationFrame);
      return frames;
    });
    assert(atRest.length && atRest.every(([f,b,d])=>f==='idle' && !b && !d),'movement with reduced motion on');
    assert.deepEqual(errors, []);
    console.log('Craepets art and Nest animation passed',result);
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error); process.exitCode = 1;});
