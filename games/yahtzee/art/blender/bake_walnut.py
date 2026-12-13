"""Diffuse lightmap for the fixed game camera. Run inside art/blender.

blender -b -t 2 --python bake_walnut.py -- ../rooms/walnut-light.webp

Rebuild alongside walnut.room.gz when moving room objects or lights. The
runtime shader samples this in view space. Changing camera position or aim
requires another bake, but cropping, zooming and resizing do not.
"""
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
def source(name):
    path = os.path.join(here, name + '.py')
    exec(compile(open(path).read(), path, 'exec'), globals())

source('scene_tools')
bpy.ops.wm.read_factory_settings(use_empty=True)
source('walnut')
scene = bpy.context.scene
# Irradiance only. All materials and emissions are applied at runtime.
diffuse = bpy.data.materials.new('Diffuse light receiver')
diffuse.use_nodes = True
tree = diffuse.node_tree
white = tree.nodes.new('ShaderNodeBsdfDiffuse')
white.inputs['Color'].default_value = (.42, .42, .42, 1)
tree.links.new(white.outputs[0], tree.nodes['Material Output'].inputs[0])
for ob in list(scene.objects):
    if ob.type in ('MESH','FONT','CURVE'):
        if MAT[ob.data.materials[0].name][1]['emission'] > 0:
            ob.visible_shadow = False
        ob.data.materials[0] = diffuse
    elif ob.type=='LIGHT':
        ob.data.energy *= .115
        ob.data.shadow_soft_size = .48

def softbox(name, origin, target, energy, rgb, size):
    data = bpy.data.lights.new(name, 'AREA')
    data.color, data.energy, data.size = rgb, energy, size
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = xyz(origin)
    ob.rotation_euler = (Vector(xyz(target)) - ob.location).to_track_quat('-Z','Y').to_euler()

softbox('Felt', (-1.6,6,1.7), (0,0,0), 470, (1,.84,.65), 5)
softbox('Moon', (0,3,-9.55), (0,-1,2), 470, (.12,.36,1), 6)
softbox('Fill', (4,4,8), (0,0,0), 190, (.69,.82,1), 9)

softbox('Pendant', (0,8.5,-3), (0,6,-10), 360, (1,.47,.12), 3)
softbox('Tea service', (8,4,1), (9,-.5,-.7), 145, (1,.61,.28), 3)
softbox('Reading chair', (-8,4,-3), (-10,0,-2), 135, (1,.64,.31), 3)
for side in (-1,1):
    softbox('Library', (side*8,4.5,-7.6), (side*8,.5,-10), 94, (1,.52,.21), 3)

camera = bpy.data.cameras.new('Game camera')
ob = bpy.data.objects.new('Game camera',camera)
bpy.context.collection.objects.link(ob)
# Same location & orientation as enterScenery in aurora-tray.mjs,
# extended to field of view tan(half-FOV)=(.9,.6).
ob.location = xyz((0,10.92,14.53))
ob.rotation_euler = (Vector(xyz((0,.98,.36))) - ob.location).to_track_quat('-Z','Y').to_euler()
camera.lens = 20
scene.camera = ob
scene.world = bpy.data.worlds.new('Black')
scene.world.color = (0,0,0)
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(os.environ.get('SAMPLES', '16'))
scene.cycles.max_bounces = 1
scene.cycles.use_denoising = False
scene.render.resolution_x = 1440
scene.render.resolution_y = 960
scene.render.resolution_percentage = int(os.environ.get('SCALE', '100'))
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.quality = 90
scene.render.filepath = sys.argv[sys.argv.index('--') + 1]
# Smooth noise within surfaces while preserving the room geometry.
scene.view_layers[0].use_pass_normal = True
scene.use_nodes = True
tree = scene.node_tree
blur = tree.nodes.new("CompositorNodeBilateralblur")
blur.sigma_space, blur.sigma_color, blur.iterations = 2.5, .5, 1
tree.links.new(tree.nodes["Render Layers"].outputs["Image"], blur.inputs[0])
tree.links.new(tree.nodes["Render Layers"].outputs["Normal"], blur.inputs[1])
tree.links.new(blur.outputs[0], tree.nodes["Composite"].inputs[0])
bpy.ops.render.render(write_still=True)
