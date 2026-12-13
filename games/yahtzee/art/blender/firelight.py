"""Render 64 looping Cycles frames of the actual parlor firebox, camera locked."""
from math import tau
from pathlib import Path
import sys
import tempfile

import bpy
import numpy as np
from PIL import Image

scene_file, target = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.open_mainfile(filepath=scene_file)
scene = bpy.context.scene
render = scene.render
render.use_persistent_data = True
render.resolution_x, render.resolution_y = 2400, 2000
render.resolution_percentage = 100
render.use_border = render.use_crop_to_border = True
render.border_min_x, render.border_max_x = 548 / 1200, 652 / 1200
render.border_min_y, render.border_max_y = 1 - 422 / 1000, 1 - 354 / 1000
render.image_settings.file_format = 'PNG'
render.threads = 2
scene.cycles.samples = 9

# See hearth.py. Each flame is a lattice of 36 rows with nine heat samples
# across. Anchor it at the grate and carry the ripples up the flame.
flames = scene.objects['Tongues of flame'].data
light = scene.objects['Dancing fire'].data
power = light.energy
base = np.empty((25, 36, 9, 3), dtype=np.float32)
flames.vertices.foreach_get('co', base.ravel())
p = np.arange(25)[:, None, None] * 2.39
h = np.linspace(0, 1, 36)[None, :, None]
center = base[:, :, 4:5, 0]

def burn(phase):
    lean = np.sin(phase * 3 + p - 7 * h)
    breath = np.sin(phase * 4 - 2 * p - 1.3 * h)
    flutter = np.sin(phase * 8 + 4 * p - 14 * h)
    v = base.copy()
    v[..., 0] += (.19 * lean + .09 * flutter + .09 * np.sin(phase * 2)) * h
    v[..., 0] += (base[..., 0] - center) * (.25 * flutter - .22 * breath)
    v[..., 1] += .21 * h * np.cos(p - phase * 3 - h * 5)
    v[..., 2] += (base[..., 2] + 1.68) * (.26 * breath + .12 * flutter + .16 * np.sin(phase * 2 + p))
    flames.vertices.foreach_set('co', v.ravel())
    flames.update()
    light.energy = power * (1 + .22 * np.sin(phase * 5) + .13 * np.cos(phase * 11))

# Feather the crop into the same stone, logs and stocking toes on the still.
w, h_px = 208, 136
y, x = np.indices((h_px, w))
edge = np.minimum.reduce([x, w - x - 1, y, h_px - y - 1])
mask = Image.fromarray((255 * np.clip(edge / 11, 0, 1)).astype('uint8'))
atlas = Image.new('RGBA', (8 * w, 8 * h_px))
with tempfile.TemporaryDirectory() as tmp:
    render.filepath = str(Path(tmp) / 'fire.png')
    for i in range(64):
        burn(i * tau / 64)
        bpy.ops.render.render(write_still=True)
        with Image.open(render.filepath) as frame:
            assert frame.size == (w, h_px), frame.size
            frame.putalpha(mask)
            atlas.paste(frame, ((i % 8) * w, (i // 8) * h_px))
atlas.save(target, quality=86, method=6)
