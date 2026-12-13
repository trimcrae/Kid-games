"""Low-resolution reflection probe for the lacquer on the live dice.

blender -b Walnut-Room.blend -P reflections.py -- ../rooms/reflections.webp
"""
import bpy
import math
import sys

scene = bpy.context.scene
assert scene.name == 'The Walnut Room'
# Look along the table from the center of a resting die. The panoramic
# camera sees Blender +Y (game -Z) in the center, +X a quarter turn right.
cam = scene.camera
cam.location = (0, 0, .50)
cam.rotation_euler = (math.pi / 2, 0, 0)
cam.data.type = 'PANO'
cam.data.panorama_type = 'EQUIRECTANGULAR'
cam.data.clip_start = .02
scene.render.resolution_x = 768
scene.render.resolution_y = 384
scene.render.resolution_percentage = 100
scene.cycles.samples = 5
scene.view_settings.exposure = -.68
scene.render.image_settings.quality = 85
scene.render.filepath = sys.argv[sys.argv.index('--')+1]
bpy.ops.render.render(write_still=True)
