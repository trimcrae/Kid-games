"""Render and optionally save the complete Christmas Parlor (Blender 4.5).

BLEND=/tmp/Christmas.blend blender -b -P parlor.py -- ../rooms/parlor.webp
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
scene.name='Christmas Parlor'

def stage(label, script):
    start=set(scene.collection.objects)
    source(script)
    collect(label,start)

def collect(label,start):
    col=bpy.data.collections.new(label)
    scene.collection.children.link(col)
    for item in list(scene.collection.objects):
        if item not in start:
            col.objects.link(item)
            scene.collection.objects.unlink(item)

stage('01  Playing table and rug','yuletide')
stage('02  Timber lodge','lodge')
stage('03  Tree and parcels','fir')
stage('04  Winter landscape','frost')
stage('05  Mantel and fireplace','hearth')
stage('06  Fireside chairs','armchair')
stage('07  Candlelight','candlelight')
def area(name, origin, target, watts, rgb, size, height=None):
    data = bpy.data.lights.new(name, 'AREA')
    data.color, data.energy, data.size = rgb, watts, size
    if height:
        data.shape='RECTANGLE'
        data.size_y=height
    else:
        data.shape='DISK'
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = xyz(origin)
    ob.rotation_euler = (Vector(xyz(target)) - ob.location).to_track_quat('-Z','Y').to_euler()
    return data


# Light the set in world coordinates shared with the live dice.
area('Softbox',(-3.8,7.4,2.3),(0,0,0),1075,(1,.89,.76),4.6)
area('Skylight',(5,5.6,7),(0,0,0),335,(.50,.71,1),7)
area('Glow over the apron',(-2,.9,8.4),(0,-1,3.75),305,(1,.60,.29),5,1.32)
area('Pendant',(0,8.28,-3.3),(0,-.75,-1),430,(1,.57,.23),3.6)
area('Ceiling wash',(0,9.64,-3),(0,12,-7.5),415,(1,.58,.21),3.8)
area('Snowlight',(8.3,2.4,-10.41),(3.,0,2.2),1270,(.16,.40,1),6.9,6)
area('Snowlight on satin',(11,5,-7.8),(8.1,0,-3.1),190,(.32,.52,1),3)
area('Embers',(.2,-.5,-8.54),(0,0,-2),415,(1,.24,.037),4.,1.52)
area('Wreath',(0,6.4,-6.84),(0,3.1,-9.66),245,(1,.57,.24),3.1,1)
area('Window casing',(6.15,5,-6.4),(6,4,-10),114,(1,.6,.27),4)
area('Tree highlights',(-4.6,4.6,-3.7),(-7,2.35,-7.54),273,(1,.69,.36),2.77)
area('Tree edge',(-10.45,5.7,-9.9),(-6,2,-7),258,(.29,.45,1),2.63)
area('Parcels',(-8.84,.68,-1.8),(-8.47,-2.9,-5.7),154,(1,.46,.19),2.11)
area('Easy chair',(-6,3.5,1),(-11,.62,-1),105,(1,.46,.13),3)
area('Reading light',(6.7,4.5,-1),(8.,.7,-4.8),115,(1,.59,.21),2.15)
area('Cookie plate',(9,3,1),(8.8,0,0),117,(1,.68,.4),3)
for side in (-1,1):
    area('Rail edge',(side*8,3,-4),(side*5,0,.13),105,(1,.61,.25),2,.56)
    area('Touch of light on rug',(side*7,.2,6),(side*5,-3.4,4),64,(1,.67,.37),3.3)
source('camera')
# A close-up of the six stockings, for separate family keepsake renders.
portrait=bpy.data.objects.new('Stockings',bpy.data.cameras.new('Detail camera'))
bpy.context.collection.objects.link(portrait)
portrait.location=xyz((0,2.8,-.57))
portrait.rotation_euler=(Vector(xyz((0,1.29,-8.64)))-portrait.location).to_track_quat('-Z','Y').to_euler()
portrait.data.lens=37
portrait.data.sensor_fit='HORIZONTAL'
portrait.data.dof.use_dof=True
portrait.data.dof.focus_distance=(Vector(xyz((0,1.76,-8.42)))-portrait.location).length
portrait.data.dof.aperture_fstop=1.4
collect('08  Cinematography',set())
if os.environ.get('BLEND'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND'],compress=True)
scene.render.filepath=sys.argv[sys.argv.index('--')+1]
bpy.ops.render.render(write_still=True)
