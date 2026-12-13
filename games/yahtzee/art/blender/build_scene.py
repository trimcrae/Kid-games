"""blender -b -t 2 --python build_scene.py -- scene.py prefix [--preview]"""
import os,sys
here=os.path.dirname(os.path.abspath(__file__))
src,output,*extras=sys.argv[sys.argv.index('--')+1:]
exec(compile(open(here+'/scene_tools.py').read(),here+'/scene_tools.py','exec'))
bpy.ops.wm.read_factory_settings(use_empty=True)
exec(compile(open(src).read(),src,'exec'))
scene=bpy.context.scene
d=bpy.data.cameras.new('Game view'); o=bpy.data.objects.new('Game view',d);bpy.context.collection.objects.link(o)
a,b=map(xyz,CAM);o.location=a;o.rotation_euler=(Vector(b)-Vector(a)).to_track_quat('-Z','Y').to_euler()
d.lens=29.;d.clip_end=150;scene.camera=o
world=bpy.data.worlds.new('Ambient skylight');world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.24,.27,.38,1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35;scene.world=world
light=bpy.data.lights.new('Window fill','AREA');light.energy=2850;light.color=(1,.75,.49);light.size=13
fill=bpy.data.objects.new('Window fill',light);bpy.context.collection.objects.link(fill);fill.location=xyz((-4,11,6));fill.rotation_euler=(Vector(xyz((0,0,0)))-fill.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=False;scene.render.resolution_x=1440;scene.render.resolution_y=920
scene.render.resolution_percentage=100
export(output+'.room.gz')
scene.render.filepath=output+'.png'
bpy.ops.wm.save_as_mainfile(filepath=output+'.blend',compress=True)
if '--preview' in extras:bpy.ops.render.render(write_still=True)
