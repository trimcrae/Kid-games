"""Render the fireplace detail from a saved Christmas Parlor scene."""
import bpy, os, sys

scene=bpy.context.scene
scene.camera=bpy.data.objects['Stockings']
scene.render.resolution_x=int(os.environ.get('DETAIL_WIDTH','1728'))
scene.render.resolution_y=scene.render.resolution_x*2//3
scene.cycles.samples=int(os.environ.get('DETAIL_SAMPLES','10'))
scene.render.filepath=sys.argv[sys.argv.index('--')+1]
bpy.ops.render.render(write_still=True)
