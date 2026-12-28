import * as T from '../house-test/vendor/three.module.min.js';
import { creature, disposeCreature, petpet } from '../house-test/creatures.mjs';
import { updateWalk } from '../games/photo-expedition/locomotion.mjs?v=wildlife-4';
import { makeCreature, SPECIES, animate } from '../games/photo-expedition/creatures.mjs?v=australia-1';
// Share the arcade's skinned characters and their animation code. Only the
// camera, lighting and simulated flat ground belong to the studio.
const $ = (id) => document.getElementById(id),
  view = $('view'),
  names = $('names');
const renderer = new T.WebGLRenderer({ antialias: true, canvas: view, alpha: true });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
const sun = new T.DirectionalLight(0xffeddf, 2.54),
  rim = new T.DirectionalLight(0xdce8ff, 1.28);
sun.position.set(3, 5, 5);
rim.position.set(-4, 5, -3);
scene.add(new T.HemisphereLight(0xecf5ff, 0xab8a62, 1.93), sun, rim);
sun.shadow.mapSize.set(1024, 1024);
const floor = new T.Mesh(
  new T.PlaneGeometry(200, 200),
  new T.ShadowMaterial({ opacity: 0.22, color: 0x333a34 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor, sun.target);
const pets = [
  'puddlepop',
  'snorbit',
  'flarn',
  'twiggle',
  'glimmr',
  'zibbit',
  'blorb',
  'cat',
  'kit',
  'hedge',
  'duckling',
  'snail',
  'moth',
  'starling',
  'blobbin',
  'wisp',
];
const animalNames = {
  kangaroo: 'Red kangaroo',
  cassowary: 'Southern cassowary',
  treefrog: 'Australian green tree frog',
  kookaburra: 'Laughing kookaburra',
  ulysses: 'Ulysses butterfly',
  cat: 'House cat',
  hedge: 'Hedgehog',
  polarbear: 'Polar bear',
  arcticfox: 'Arctic fox',
  redpanda: 'Red panda',
  snowleopard: 'Snow leopard',
  sealion: 'Sea lion',
  booby: 'Blue-footed booby',
  morpho: 'Blue morpho',
  clownfish: 'Clownfish',
  reefshark: 'Reef shark',
  turtle: 'Sea turtle',
  emperor: 'Emperor penguin',
  humpback: 'Humpback whale',
  manta: 'Manta ray',
  fennec: 'Fennec fox',
};
const colors = ['628fca', 'c79978', '549c7b', 'ad7d48', '9c75cd', '81b854', '537baa', 'd87a37'],
  accents = ['e8e5cd', 'f5dbc5', 'ffc56d', 'fff1ca', 'fbe2ff', 'fff485', 'ebd5b5', 'ffdfb2'];
let visible = true;
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  observer.observe(view);
}
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
let dress = false,
  portrait = false,
  ids,
  wild = false,
  model,
  cr,
  rig,
  motion = 'walk',
  run = !reduced,
  spin = false,
  az = 0.5,
  el = 0.14,
  zoom = 1,
  age = 0,
  size,
  focus,
  type,
  aspect,
  move = false;
const press = (id, b) => $(id).setAttribute('aria-pressed', String(!!b));
function show() {
  $('play').textContent = run ? 'Pause' : 'Play';
  $('poses').hidden = wild;
  $('field').hidden = !wild || !cr?.parts.spine;
  $('hint').hidden = portrait;
  $('tag').hidden = portrait || (cr?.parts.browse && motion === 'feed');
  $('feed').textContent = cr?.parts.browse ? 'Browse' : 'Graze';
  press('portrait', portrait);
  press('feed', motion === 'feed');
  $('dress').hidden = names.selectedIndex > 6;
  press('dress', dress);
  press('wild', wild);
  press('house', !wild);
  press('spin', spin);
  for (const key of ['walk', 'special', 'idle', 'sit', 'stretch', 'sniff', 'sleep']) press(key, motion === key);
}
function reset() {
  portrait = false;
  az = wild ? 1.13 : 0.48;
  el = wild ? 0.16 : 0.1;
  spin = false;
  zoom = 1;
  $('zoom').value = 100;
  show();
}
function tick(dt) {
  age += dt;
  if (spin) az += dt * 0.66;
  const active = motion !== 'idle' && motion !== 'feed';
  if (wild) {
    const s = cr.spec;
    cr.grazing = motion === 'feed';
    cr.fleeing = motion === 'special';
    cr.flying = cr.gliding = false;
    if (type === 'quad' && active)
      cr.pos.z += Math.min(s.speed * (cr.fleeing ? 2.5 : 1), s.sh * (cr.fleeing ? 4.5 : 1.8)) * dt;
    if (type === 'outback' || type === 'frog') {
      cr.speed = active ? (cr.fleeing ? s.flee : s.speed) : 0;
      cr.pos.z += cr.speed * dt;
    }
    if (type === 'bird') {
      cr.flying = active;
      cr.gliding = cr.fleeing;
    }
    cr.group.position.copy(cr.pos);
    animate(cr, age * (type !== 'quad' && cr.fleeing ? 1.65 : 1), active, dt);
    if (cr.parts.walk) updateWalk(T, cr, dt, () => 0);
  } else {
    let step = motion === 'walk',
      hop = motion === 'special';
    model.position.z += step ? dt * 0.95 : 0;
    if (hop && age % 1.53 < dt) rig.hop(0.73);
    rig.setPose(motion === 'sleep' ? { lie: 1 } : { [motion]: 1 });
    if (motion === 'sleep') rig.look(0, 0);
    else rig.look(0.29 * Math.sin(age * 1.57), 0.07 * Math.sin(age * 2));
    rig.setExpression(motion === 'sleep' ? 'sleep' : hop && age % 1.53 < 0.73 ? 'happy' : 'idle');
    rig.update(dt, { moving: step, speed: step ? 0.95 : 0 });
  }
}
function draw() {
  // Follow the character so that real distance travelled drives each footfall.
  const c = focus.clone();
  c.z += model.position.z;
  const field = cr?.parts.spine;
  let height = Math.max(size.y * (field ? 1.22 : 1.52), (Math.hypot(size.z, size.x) * 1.26) / aspect, size.z * 0.62) / zoom;
  if (portrait) {
    // Follow the skull as the animal reaches up or lowers its head to feed.
    c.set(0, cr.parts.browse ? 0.064 : -0.069, 0.13);
    cr.parts.head.localToWorld(c);
    height = (cr.parts.browse ? 0.96 : 0.9) * Math.max(1, 1.1 / aspect) / zoom;
  }
  const radius = Math.max(size.y, size.z, size.x);
  cam.left = -height * aspect * 0.5;
  cam.right = -cam.left;
  cam.top = height * 0.5;
  cam.bottom = -cam.top;
  cam.far = radius * 14;
  cam.updateProjectionMatrix();
  if (!portrait) c.y += Math.max(0, zoom - 1) * size.y * (wild ? 0.09 : 0.135);
  cam.position
    .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    .multiplyScalar(radius * 4)
    .add(c);
  cam.lookAt(c);
  sun.target.position.copy(c);
  sun.position
    .set(3, 5, 5)
    .multiplyScalar(radius * 0.6)
    .add(c);
  rim.position.set(-4, 5, -3).multiplyScalar(radius).add(c);
  rim.target = sun.target;
  floor.position.z = c.z;
  renderer.render(scene, cam);
}
function resize() {
  const w = view.clientWidth,
    h = view.clientHeight;
  aspect = w / h;
  renderer.setSize(w, h, false);
  if (model) draw();
}
function load() {
  if (model) {
    if (rig) disposeCreature(model);
    else {
      model.removeFromParent();
      model.traverse((o) => {
        o.geometry?.dispose();
        o.skeleton?.dispose();
        for (const m of [o.material].flat())
          if (m) {
            m.map?.dispose();
            m.dispose();
          }
      });
    }
  }
  const i = names.selectedIndex,
    id = ids[i];
  rig = cr = null;
  age = 0;
  motion = 'walk';
  reset();
  if (wild) {
    cr = makeCreature(T, id);
    model = cr.group;
    type = cr.spec.rig;
    Object.assign(cr, { pos: new T.Vector3(), scale: 1, seed: 0, heading: 0 });
  } else {
    const wear =
      dress && i < 7
        ? {
            head: ['tophat', 'beanie', 'wizard', 'flowercrown', 'starcrown', 'chef', 'pirate'][i],
            face: i % 2 ? 'glasses' : undefined,
            neck: i % 2 ? 'scarf' : 'bowtie',
          }
        : {};
    model =
      i < 8 ? creature({ species: id, wear }, { body: '#' + colors[i], accent: '#' + accents[i] }) : petpet(id);
    rig = model.userData.rig;
    type = 'pet';
  }
  scene.add(model);
  sun.castShadow = wild;
  floor.visible = wild && !['bird', 'fish', 'flutter'].includes(type);
  for (let j = 0; j < 5; j++) tick(1 / 60);
  model.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(model, true);
  size = box.getSize(new T.Vector3());
  focus = box.getCenter(new T.Vector3());
  focus.z -= model.position.z;
  const r = Math.max(size.x, size.z, size.y);
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r * 0.01, far: r * 10 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = r * 0.011;
  $('tag').textContent =
    (wild ? 'Wildlife' : '3D house') + '   /   ' + ('0' + (i + 1)).slice(-2) + ' of ' + ids.length;
  $('walk').textContent = { fish: 'Swim', bird: 'Fly', flutter: 'Fly', blob: 'Move' }[type] || 'Walk';
  if (wild && (id === 'kangaroo' || type === 'frog')) $('walk').textContent = 'Hop';
  $('special').textContent = wild ? (type === 'bird' ? 'Glide' : type === 'quad' ? 'Trot' : 'Faster') : 'Hop';
  $('idle').textContent = type === 'bird' ? 'Perch' : ['fish', 'flutter'].includes(type) ? 'Still' : 'Idle';
  $('note').textContent = wild
    ? 'Photo Expedition game models · Flat ground test'
    : 'Craepets house models · Studio colours and lighting';
  $('status').textContent = '';
  show();
  draw();
}
function group(useWild, initial) {
  wild = useWild;
  ids = wild ? Object.keys(SPECIES) : pets;
  names.replaceChildren(
    ...ids.map((id) => new Option(animalNames[id] || id.charAt(0).toUpperCase() + id.slice(1), id)),
  );
  names.selectedIndex = Math.max(0, ids.indexOf(initial));
  load();
}
function motionSet(key) {
  motion = key;
  run = true;
  age = 0;
  if (rig && key === 'special') rig.hop(0.73);
  show();
}
$('portrait').onclick = () => {
  portrait = !portrait;
  zoom = 1;
  $('zoom').value = 100;
  draw();
  show();
};
$('feed').onclick = () => motionSet('feed');
$('dress').onclick = () => {
  const m = motion,
    old = [az, el, zoom, spin];
  dress = !dress;
  load();
  [az, el, zoom, spin] = old;
  $('zoom').value = zoom * 100;
  motion = m;
  for (let i = 0; i < 24; i++) tick(1 / 60);
  draw();
  show();
};
function stepFrame() {
  run = false;
  tick(1 / 30);
  draw();
  show();
}
$('step').onclick = stepFrame;
$('play').onclick = () => {
  run = !run;
  show();
};
$('spin').onclick = () => {
  spin = !spin;
  if (spin) run = true;
  show();
};
$('reset').onclick = () => {
  reset();
  draw();
};
$('speed').oninput = () => {
  $('rate').textContent = Number($('speed').value) / 100 + '×';
};
$('zoom').oninput = () => {
  zoom = Number($('zoom').value) / 100;
  draw();
};
$('wild').onclick = () => group(true);
$('house').onclick = () => group(false);
names.onchange = load;
for (let k of ['idle', 'walk', 'special', 'sit', 'stretch', 'sniff', 'sleep'])
  $(k).onclick = () => motionSet(k);
function go(dir) {
  names.selectedIndex = (names.selectedIndex + ids.length + dir) % ids.length;
  load();
}
$('next').onclick = () => go(1);
$('prev').onclick = () => go(-1);
function turn(x, y) {
  az -= x;
  el = Math.max(-0.12, Math.min(1.22, el + y));
  spin = false;
  show();
  draw();
}
view.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  move = [e.clientX, e.clientY];
  view.setPointerCapture(e.pointerId);
};
view.onlostpointercapture = () => (move = false);
view.onpointermove = (e) => {
  if (move && e.isPrimary) {
    turn((e.clientX - move[0]) * 0.012, (e.clientY - move[1]) * 0.008);
    move = [e.clientX, e.clientY];
  }
};
view.onwheel = (e) => {
  e.preventDefault();
  $('zoom').value = zoom * 100 - e.deltaY * 0.12;
  $('zoom').oninput();
};
document.addEventListener('keydown', (e) => {
  if (
    !visible ||
    e.target.matches?.('input,select,audio,video,summary,a') ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  if (e.code === 'Space' && !(e.target.matches?.('button') && e.target.matches(':focus-visible'))) {
    e.preventDefault();
    $('play').click();
  } else if (e.key === '.') {
    stepFrame();
  } else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    turn(
      e.key === 'ArrowLeft' ? -0.14 : e.key === 'ArrowRight' ? 0.14 : 0,
      e.key === 'ArrowUp' ? 0.12 : e.key === 'ArrowDown' ? -0.12 : 0,
    );
  }
});
addEventListener('resize', resize);
resize();
function showLinkedAnimal() {
  const id = location.hash.slice(1);
  if (!Object.hasOwn(SPECIES, id)) return false;
  group(true, id);
  $('viewer').scrollIntoView();
  return true;
}
if (!showLinkedAnimal()) group(location.hash === '#wild');
addEventListener('hashchange', showLinkedAnimal);
let last = performance.now();
function loop(t) {
  let dt = Math.max(0, Math.min(0.09, (t - last) * 0.001)) * Number($('speed').value) * 0.01;
  last = t;
  if (run && visible && !document.hidden && !move) {
    if (motion !== 'idle' || !['fish', 'flutter'].includes(type))
      while (dt > 0) {
        tick(Math.min(dt, 0.025));
        dt -= 0.025;
      }
    else if (spin) az += dt * 0.66;
    draw();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
