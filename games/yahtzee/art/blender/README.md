# Blender rooms for Yahtzee

## Christmas Parlor

Run these commands from this directory with Blender 4.5 LTS, Cycles and
OpenImageDenoise. Geometry and shader networks are generated locally.
The saved scene has no external dependencies. The raised names on the six
stockings use DejaVu Serif Condensed Bold Italic from the system font
directory. On other platforms, set `STOCKING_FONT` to the TTF path.
The script falls back to Blender's built-in typeface and converts the
lettering to meshes before saving.

```sh
BLEND=/tmp/Christmas-Parlor.blend blender -b -P parlor.py -- ../rooms/parlor.webp
blender -b /tmp/Christmas-Parlor.blend -P reflections.py -- ../rooms/hearth-reflections.webp
```

The editable scene has eight named collections. `yuletide.py` shares the
joinery and floor geometry with the Walnut Room, then adds holly inlays
and a new wool shader. `lodge.py` builds the shell. `fir.py`, `hearth.py`,
`frost.py`, `armchair.py`, and `candlelight.py` furnish the room.
`parlor.py` supplies lighting and `camera.py` sets up the game camera and
compositor. Defaults are 2592 × 2160 at 12 samples. The second command
renders a 768 × 384 panorama from the center of a resting die.

The optional second camera can render the family stockings separately.
It does not add to the game download.

```sh
blender -b /tmp/Christmas-Parlor.blend -P stockings.py -- /tmp/Stockings.webp
```

## Motion and characters

The following commands use Python 3.11 with Blender's `bpy` 4.5 module,
NumPy and Pillow. The character scripts also use ImageMagick. Run them
from this directory after saving the Christmas scene above.

```sh
python firelight.py -- /tmp/Christmas-Parlor.blend ../rooms/firelight.webp
python sleigh.py -- ../rooms/sleigh.webp
python reindeer.py -- ../rooms/reindeer.webp
python walker.py -- ../rooms/walker.webp
python walker.py -- ../rooms/courier.webp --courier
python cat.py -- ../rooms/cat.webp
python owl.py -- ../rooms/owl.webp
python moss.py -- ../rooms/moss.webp
python garden.py ../rooms
```

The flame mesh in `hearth.py` has 25 sheets of 36 rows and nine columns.
`firelight.py` animates those vertices and the fire light for a seamless
loop. It renders the 104 × 68 crop beginning at (548, 354) at twice the
reference resolution. Its 64 frames are packed in eight rows of eight.

The characters each have four rows of four poses except for Santa, who
rides in a single sleigh render. `garden.py` builds both the hopping and
flying creatures. The coordinates in `../../room-motion.mjs` refer to a
1200 × 1000 camera frame measured from the top left. Check the occlusion
masks, foot contact points, and flame positions there after moving any
windows, furniture, or lights.

## Five themed stages

`cinema.py` loads each existing scene, adds the corresponding material and
lighting script, and uses the same projection as Christmas. These are the
settings for the checked-in images and 512 × 256 reflection maps.

```sh
render_stage() {
    WIDTH=1920 SAMPLES=7 BLEND="/tmp/$2.blend" blender -b -P cinema.py -- "$1" "../rooms/$2.webp"
    blender -b "/tmp/$2.blend" -P reflections.py -- "../rooms/$2-reflections.webp"
}
render_stage minecraft workshop
render_stage pokemon center
render_stage cyberpunk alley
render_stage tron circuit
render_stage hogwarts great_hall
```

Use a temporary output path with `SCALE=25 SAMPLES=3` for preview renders.
Only the selected room is loaded. The mapping of room IDs to art lives in
`../../room-assets.mjs`.

## The Walnut Room

Use Blender 4.5 LTS with Cycles and OpenImageDenoise. From this directory,
rebuild the editable file, camera projection, and reflection panorama with

```sh
BLEND=/tmp/Walnut-Room.blend blender -b -P salon.py -- ../rooms/salon.webp
blender -b /tmp/Walnut-Room.blend -P reflections.py -- ../rooms/reflections.webp
```

`salon.py` runs `walnut.py` with detailed furniture enabled, then builds
the plants, tea service, drapes, procedural materials, and alpine view from
`interior.py`, `finishes.py`, and `vista.py`. Lighting, camera, felt and
color management live in `salon.py`. All materials are self-contained.
For a draft, use `SCALE=40 SAMPLES=5` and write to a temporary WebP.
The final defaults are 2592 × 2160, 10 samples, and 4 CPU threads.
Set `THREADS` to use a different CPU count.

The fixed game camera is at (0, 10.92, 14.53) looking at (0, .98, .36).
The 20 mm lens and horizontal 36 mm sensor give a 1.8 × 1.5 projection
at unit depth. Keep the pose in sync with `aurora-tray.mjs` and the
projection in `blender-room.mjs`. The reflection panorama looks toward
game −Z from the center of a resting die. Rebuild the lower-detail mesh
below if the play geometry changes. Regenerate the room picker thumbnails
as described in `../../ART.md` after changing published art.

## Shared runtime geometry

Each room script runs in the namespace of `scene_tools.py`. Author in
WebGL coordinates (X right, Y up, Z toward the player). The helpers convert
these points to (X, −Z, Y) in Blender.

- Center the felt at Y = −.01 with half-extents 6.1218 × 3.32475 in X/Z.
  The rounded corners have radii .8892 × 1.209. The rim rises to Y = .425.
  Use `play_surface` for the mesh export, then build the furniture around
  the boundary it provides.
- Each die measures .99 units across. Keep overhead props clear of the
  throw between X ±7.3, Z ±4 and Y 5.6.
- Use fewer than 70,000 triangles and at most 42 material batches per
  runtime room. Material metadata carries base color, roughness, metalness,
  emission, and surface type. Keep additional Cycles detailing separate
  from the geometry downloaded by players.
- Use up to five point lights. The game also provides lighting for the
  moving dice and a live shadow pass.

## Rebuild a runtime mesh

From this directory, for any room (Blender 4.3 or newer):

```sh
blender -b -t 2 --python build_scene.py -- hogwarts.py /tmp/hogwarts
cp /tmp/hogwarts.room.gz ../rooms/hogwarts.room.gz
```

The build also saves /tmp/hogwarts.blend for editing in Blender. Everything
needed to recreate the authoring file is in this directory; .blend files are
not downloaded by game clients. The Y-up packer writes a four-byte size
followed by padded UTF-8 JSON and little-endian geometry buffers and uses
deterministic gzip metadata.
