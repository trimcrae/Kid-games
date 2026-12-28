# Yahtzee artwork and rendering

## Table, dice and motion

Christmas Parlor is the default. Each room pairs its table with a dice finish.
Open `?room=christmas`,
`?room=minecraft` or another ID from `themes.mjs` to select a room.
This only changes the look of a game in progress. The same palette colors
the faces on the table, in the hold rack and on the scorecard.

Both desktop and mobile WebGL use the indexed die built by
`tools/build-aurora-die.py` in Blender. The body has rolled edges and
21 concave enamel wells. Both WebGL trays share the indexed mesh through
`die-geometry.mjs`. Each well has a tangent-matched rolled lip and a
densely sampled seat to carry reflections while rolling. The script exports two mesh groups with matching
normals at the seams. Run it from the repository root to rebuild the die.

```sh
BLEND=/tmp/Dice.blend blender -b -P tools/build-aurora-die.py
```

The shader in `aurora-tray.mjs` samples the room panorama and varies
the inlay using a refracted view direction. Diamond Ore uses two depths
of turquoise facets and a small additive glow for each visible die.
Pikachu Yellow keeps the amber accent at the bevel and uses dark ink.
The Christmas set has folded red pigment and flecks of gold.

`roll-physics.mjs` uses the vendored Cannon engine in a worker. Playback
uses the recorded rigid-body positions and orientations. The top face at
rest is the score. Each turn's opening throw assigns rack slots by face
value from low to high. The whole motion track stays with each die,
including when two dice show the same number. Rerolls preserve the slots.
The renderer reduces resolution when a device falls
behind during a throw and restores higher density at rest. Without WebGL,
`phone-dice.mjs` uses the same face layout, dimensions and recorded motion.
Rules, score categories and save format are shared by all renderers.

## Room lighting and delivery

The lobby combines hand-lettered vector type, a tile of procedural wool,
and five lacquered dice rendered on transparency in Blender Cycles.
The checked-in render script is `art/blender/title_dice.py`. Its header
includes the full-resolution render and WebP conversion commands. Nunito
is bundled as a Latin variable-font subset under the SIL Open Font License
in `art/Nunito-OFL.txt`.

Each room has a detailed Blender model for Cycles. The Walnut Room is a library. It includes
the carved table, embroidered playing surface, lights, cabinets, upholstery,
rug, parquet, and scenery beyond the window. The room and table share one
camera, lighting setup, and coordinate system. See `art/blender/README.md`
for the modeling, rendering, and export commands.

The WebGL renderer projects each room’s finished lighting and materials
onto its meshes in one draw call. The game camera can reframe its view on different screens
and during rolls while keeping the projection in register. The table
remains depth-tested against the live dice. A panorama taken at die height
supplies highlights for the lacquer as each die turns. The shadows, contact
darkening, and fine wool fibers are shaded live. Missing Cycles assets fall
back to procedural lighting on the same room geometry.

The Christmas Parlor includes the tree, carved stone chimney, candles, fire,
lodge, snowy window, leather chairs, cocoa and biscuits. The six stockings
use the same first names as the Arcade player selector, with raised
lettering modeled into the scene. The glazing, wood
and fabric are shaded with the same lights as the rug and the table.

`room-motion.mjs` animates the part of each scene above the table. At rest
a transparent canvas follows the same camera projection. During WebGL
throws the room shader samples that canvas at a lower refresh rate so
airborne dice occlude the effects. The canvas also works on a still room
without WebGL. Hidden tabs, dialogs, and player handoffs pause the clock.
The operating system’s reduced motion preference turns off the room effects.
The dice always play the full recorded throw.

The firebox is a 64-frame crop rendered from the same scene in Cycles.
The snow and the sleigh pass behind the window bars. The walker and cat
follow different paths around the hearth. Each room requests its own
character sheets after its scenery loads. The service worker caches the
Christmas Parlor assets for a first game offline.

The lobby warms one selected room and the renderer module. An idle worker
can prepare one opening throw on devices with four or more logical cores.
The normal roll action consumes that result once. Room geometry is inflated
by the browser. Missing projections retain the procedural renderer. Without
WebGL the vector dice can use the same camera projection on the still room.

The options carousel uses `art/tables.webp`, seven frames captured directly
from WebGL in room menu order. Regenerate it after reordering the rooms or
changing their appearance. With the test dependencies installed and a local
static server running from the repository root, run the following there.

```sh
CHROMIUM_PATH=/usr/bin/chromium node tools/yahtzee-previews.cjs http://localhost:3000/
```

## Earlier releases

These notes describe the earlier rendering paths and their design history.

### Original walnut build

The current backdrop is a deliberately quiet matte gradient with a subtle warm falloff behind the tray. No background image is requested or preloaded. The prior mountain observatory image is retained only as a historical asset. The tray, dice and lighting are unchanged from the walnut build.

The runtime tray and dice are procedural Three.js geometry. Rolls use the vendored MIT-licensed cannon.js v0.6.2 engine (upstream Git blob `01a53bc6d0e69aa76d5609aef38d58f6741849df`, official [release source](https://github.com/schteppe/cannon.js/blob/v0.6.2/build/cannon.min.js)). `roll-physics.mjs` runs collisions, gravity, angular momentum, bounce, friction and rest detection in fixed steps; the top face of each resting body supplies the actual scoring result. The geometry has no face-dependent masses; independently uniform starting orientations make the face labels interchangeable. If dice remain cocked or leave the valid landing area, the simulation retries before playback and never reports an unsettled outcome. Held dice do not participate in rerolls.

Phone and no-WebGL presentation replays the same simulated transforms with the Web Animations API, using pre-rendered, shaded faces projected from the simulated orientations. CSS keyframes and six-sided CSS dice provide fallbacks. Desktop WebGL plays back those transforms on dice meshes. The game keeps the original save schema; no external requests or telemetry are needed.

The phone uses a single hand-built, lit mesh for the entire game (idle, in flight, held, and landed), rather than swapping WebGL models at rest. Motion uses 2× sheets. When the dice come to rest, the same projected mesh, center, size, shading and pips are drawn as inline vectors so the edges stay sharp on high-density screens and at close zoom. The tray WebGL buffer tracks the screen density and zoom, subject to a three-megapixel cap. The desktop uses its own continuously rendered 3D meshes.

The upgraded desktop die was modeled in Blender using a smoothly beveled shell and 21 spherical boolean cuts, one for each ink-filled pip well. `tools/build-aurora-die.py` rebuilds the compact indexed `ivory-mesh.mjs` asset. The Three.js material combines an ivory body, polished clear coat, and room reflections. The phone renderer uses the same pip layout and bevel proportions, with a light streak and recessed pip shading while preserving the vector landing. The simulator now waits for continuous flat, quiet contact and rejects cocked attempts before replay rather than nudging half-landed dice.

The walnut build was reviewed against a separate Blender Cycles look-development scene made with the same dice. The game uses its actual Blender die geometry in a single real-time 3D scene on both desktop and WebGL-capable phones, with opaque polished amber resin, dark sculpted pip wells, directional shadows, locally layered contact occlusion, walnut and wool textures, stitched leather, and metal inlay. The compositor remains a compatibility path for unavailable or lost WebGL, not the normal phone renderer. The game restores full display density after playback. No changes to rules, stores, or the accepted physical outcome.

The diagonal throw starts higher and carries farther across the felt, with real rigid-body motion throughout. During flight the camera keeps exactly the same tray framing while the transparent canvas temporarily extends up and out to show the top of the arc. It returns to the existing resting size and resolution after the roll. Already-held dice stay in place. Unsettled attempts are rejected invisibly before playback.

The rail uses the same inner outline as the visible wood, down to three collision chords per rounded corner. Wood is more springy than the felt, so a wall contact can reverse sideways velocity rather than deaden the dice. The taller invisible safety catch remains damped, and only reversals on the visible rail count in the test. No new forces are applied during playback or settling, and collisions do not move an already-held die.

### Deeper rolling tray (2026-12-12, felt1)

The walnut-and-brass tray keeps the same finish but its playing surface is
14% wider and 55% deeper in scene units. The dice keep their sculpted pips
and resin finish; a uniform smaller scale applies to the visual mesh and
rigid body. The chamfered collision hull keeps six flat resting faces and rolls over edges rather
than catching on the corners of an unrounded box. A forward-spinning throw,
felt and rim contacts, and the same continuous simulation carry the dice
through the landing, rolling, rail rebounds, and final rest. The key light renders
moving cast shadows throughout the roll, and contact shadows soften smoothly
with height.
The camera stays fixed through the shot except for the existing overscan.

### Mix-and-match rooms and dice (themes1)

Room and dice selections are independent cosmetic preferences. Five rooms
and five skins include the original Walnut and Amber defaults. The same
reshaped die, per-face pips, roll trajectories, and moving shadows are kept
across styles. Theme details are built from procedural materials and tray
accents without loading a scenic background or any reference image.
Fallback vector dice and their animation sheets share the skin definition.
The off-tray rack reserves five fixed hold/release slots; held dice are
excluded from the tray during a reroll. A released die can return to a free
resting spot if its former position is occupied. Score and save formats are
unchanged.

### Surround and direct taps (rooms2)

Each room lights the area around the table: muted Center panels, square
Workshop shadows, magenta and amber alley light, or the TRON grid. The
patterns fade behind the tray and do not depend on the selected dice skin.
Walnut retains its original surround. Dice can be held by clicking the
rendered die as well as using its fixed rack control.

### Illustrated rooms and Christmas Parlor (scenes1)

Room art is original generated environment illustration, served as six
lightweight WebP backdrops. The scenes show the Walnut game parlor, Pokémon
Center, Minecraft workshop, cyberpunk alley, TRON hangar, and Christmas
parlor. No dice, tray, or UI is baked into the images. The live renderer,
held rack and scoring stay in front of the backdrop. Images load only when
their room is selected, with crops for portrait screens. Christmas Parlor
adds an emerald, brass and holly tray, and Holly Resin adds red lacquer dice
with ivory pips; either can be mixed with any other style.

### Playable stage foundations (stages1)

The scene and playable stage now share a centered, straight-on composition.
Room-specific 3D foundations sit under the play surface, rather than leaving
a tray floating over the picture. Stonework, panels, light channels and
cabinet bases belong to the chosen environment. Foundations and backgrounds
do not intercept input or change any playable boundaries. The stage selector
chooses the matching dice finish as well as the room; old room preferences
migrate automatically, and old independent dice selections are ignored.
Hogwarts Great Hall adds a candlelit stone scene, castle stage, and gilt
Spellbound dice.

### Fully modeled rooms (blender1)

All seven rooms are real, depth-tested geometry authored in Blender. The
playable boundary is cut into the furniture or floor machinery of the room.
The Blender model supplies the floor, rim, architecture, props, and room
lights in one coordinate system. The existing gameplay camera draws that
geometry and the live dice in the same pass; there is no image plane behind
the table. Only the five dice enter the input raycast, and existing game
state, collision boundaries, scoring, and held dice are unchanged. Older
browsers without WebGL or stream decompression can still play the previous
renderer; the illustrated room is retained for that fallback and the lobby.

Source, export script, and the play-area coordinate contract are in
`art/blender/`. Each `art/rooms/*.room.gz` is a lazy-loaded Blender mesh
export; stream-decompressed at runtime, no other room payload is fetched
until selected. See the authoring README for generating the editable .blend.
