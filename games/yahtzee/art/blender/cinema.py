"""Detailed versions of the existing stage models for projection.

blender -b -P cinema.py -- minecraft ../rooms/workshop.webp
"""
import os
import sys
here = os.path.dirname(os.path.abspath(__file__))
def source(name):
    path = os.path.join(here, name + '.py')
    with open(path) as script:
        exec(compile(script.read(), path, 'exec'), globals())


source('scene_tools')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene

styles={
    'hogwarts':'great_hall',
    'minecraft':'workshop',
    'pokemon':'center',
    'cyberpunk':'alley',
    'tron':'circuit',
}
HERO=True
room_id, destination = sys.argv[sys.argv.index('--')+1:]
scene.name = styles[room_id].replace('_',' ').title()
source(room_id)
source(styles[room_id])
if room_id=="pokemon":
    os.environ.setdefault("EXPOSURE","-.29")
source('camera')
if os.environ.get('BLEND'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND'],compress=True)
scene.render.filepath=destination
bpy.ops.render.render(write_still=True)
