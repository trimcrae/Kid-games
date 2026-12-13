"""Five floating lacquer dice for the game box. Blender 4.3, Cycles.
blender -b -t 3 -P title_dice.py -- /tmp/dice.png
convert /tmp/dice.png -quality 94 ../dice.webp
"""
from math import radians
import sys
import bpy
from mathutils import Vector, Euler, Quaternion

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=84
scene.cycles.use_denoising=False
scene.cycles.max_bounces=7
scene.render.resolution_x,scene.render.resolution_y=2100,680
scene.render.film_transparent=True
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Indigo')
scene.world.color=(.14,.115,.095)
bpy.ops.object.camera_add(location=(0,-15,0),rotation=(radians(90),0,0))
scene.camera=cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=7.35

def softbox(name,position,power,color,size,height):
    bpy.ops.object.light_add(type='AREA',location=position)
    light=bpy.context.object
    light.name=name
    light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
    light.data.energy=power
    light.data.color=color
    light.data.shape='RECTANGLE'
    light.data.size=size
    light.data.size_y=height

softbox('Key',(-4,-4,6),610,(1,.88,.72),4,2.3)
softbox('Ceiling',(.4,3.3,5),460,(1,.78,.52),6,.8)
softbox('Bounce',(3,-4,1),155,(.85,.89,1),2.4,4)
softbox('Left strip',(-5,1,.8),380,(1,.65,.27),.6,3)
softbox('Right strip',(5,2,1.2),610,(1,.65,.27),.5,3)
softbox('Floor return',(0,-1,-4),100,(1,.51,.24),4,.6)

def finish(label,color,rough,coat):
    mat=bpy.data.materials.new(label)
    mat.use_nodes=True
    nt=mat.node_tree
    bsdf=nt.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*color,1)
    bsdf.inputs['Roughness'].default_value=rough
    bsdf.inputs['Coat Weight'].default_value=coat
    bsdf.inputs['Coat Roughness'].default_value=.095
    return mat,bsdf

scarlet,bsdf=finish('Candy apple resin',(.59,.009,.015),.23,.72)
bsdf.inputs['Transmission Weight'].default_value=.15
bsdf.inputs['Metallic'].default_value=.12
nt=scarlet.node_tree
noise=nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=145
noise.inputs['Detail'].default_value=1
ramp=nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position=.69
ramp.color_ramp.elements[0].color=(.47,.003,.008,1)
ramp.color_ramp.elements[1].position=.74
ramp.color_ramp.elements[1].color=(1,.32,.06,1)
nt.links.new(noise.outputs[0],ramp.inputs[0])
nt.links.new(ramp.outputs[0],bsdf.inputs['Base Color'])
ivory,bsdf=finish('Buttermilk',(.96,.796,.54),.26,.7)
bsdf.inputs['Subsurface Weight'].default_value=.08
pearl,_=finish('Pearl inlay',(.99,.915,.73),.32,.32)
onyx,_=finish('Onyx inlay',(.009,.004,.003),.33,.25)

bpy.ops.mesh.primitive_cube_add(size=1)
body=bpy.context.object
body.data.materials.append(scarlet)
body.data.materials.append(pearl)
bevel=body.modifiers.new('Bullnose','BEVEL')
bevel.width=.139
bevel.segments=16
bpy.ops.object.modifier_apply(modifier=bevel.name)

corners=[(-1,-1),(1,1),(-1,1),(1,-1)]
dot=[(0,0)]
patterns=[dot,corners[:2],corners[:2]+dot,corners,corners+dot,corners+[(-1,0),(1,0)]]
cutters=[]
for side,(axis,u,v) in enumerate([('Y','X','Z'),('Z','X','Y'),('X','Y','Z'),('-X','Y','Z'),('-Z','X','Y'),('-Y','X','Z')]):
    def vec(axis):
        return Vector(tuple((-1 if '-' in axis else 1) if i in axis else 0 for i in 'XYZ'))
    for x,y in patterns[side]:
        center=vec(axis)*.567+vec(u)*(.214*x)+vec(v)*(.214*y)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=.12 if side==0 else .109,location=center)
        cutter=bpy.context.object
        cutter.data.materials.append(pearl)
        cutters.append(cutter)
for cutter in cutters:
    cutter.select_set(True)
bpy.ops.object.join()
bpy.context.view_layer.objects.active=body
bore=body.modifiers.new('Hollow out pips','BOOLEAN')
bore.operation='DIFFERENCE'
bore.material_mode='TRANSFER'
bore.object=cutter
bpy.ops.object.modifier_apply(modifier=bore.name)
bpy.data.objects.remove(cutter,do_unlink=True)
for polygon in body.data.polygons:
    polygon.use_smooth=True
bevel=body.modifiers.new('Lips','BEVEL')
bevel.width=.006
bevel.segments=3
bevel.harden_normals=True
normal=body.modifiers.new('Highlight control','WEIGHTED_NORMAL')
normal.keep_sharp=True
normal.weight=90

def die(x,y,z,size,pitch,yaw,roll,side,cream=False):
    ob=body.copy()
    bpy.context.collection.objects.link(ob)
    ob.location=(x,y,z)
    ob.scale=(size,)*3
    ob.rotation_mode='QUATERNION'
    ob.rotation_quaternion=(Quaternion((0,1,0),radians(roll)) @ Quaternion((1,0,0),radians(pitch)) @ Quaternion((0,0,1),radians(yaw)) @ Euler(tuple(map(radians,side))).to_quaternion())
    if cream:
        for slot,mat in zip(ob.material_slots,(ivory,onyx)):
            slot.link='OBJECT'
            slot.material=mat

die(-2.95,.8,.21,.81,26,32,-34,(0,0,90))
die(-1.65,0,-.19,1.04,24,-28,26,(0,0,0),True)
die(0,-1.2,.07,1.36,25,-.8,-11,(-90,0,0))
die(1.63,0,-.175,1.04,27,25,-28,(0,0,180),True)
die(2.91,1,.06,.91,-27,-.8,28,(0,0,-90))
bpy.data.objects.remove(body,do_unlink=True)
args=sys.argv[sys.argv.index('--')+1:]
scene.render.filepath=args[0]
if '--draft' in args:
    scene.cycles.samples=5
    scene.render.resolution_percentage=50
bpy.ops.render.render(write_still=True)
