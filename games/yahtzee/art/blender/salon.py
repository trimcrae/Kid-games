"""Complete Walnut Room, for the runtime fixed-camera projection.

Run in Blender 4.5 LTS (Cycles with OpenImageDenoise).
blender -b -P salon.py -- ../rooms/salon.webp
Set BLEND=/tmp/Salon.blend to save an editable copy of the full scene.
"""
import os
import sys
here = os.path.dirname(os.path.abspath(__file__))
def source(name):
    path = os.path.join(here, name + '.py')
    with open(path) as script:
        exec(compile(script.read(), path, 'exec'), globals())

HERO=True
source('scene_tools')
bpy.ops.wm.read_factory_settings(use_empty=True)
source('walnut')
scene = bpy.context.scene
source('interior')
source('finishes')
source('vista')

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

for ob in list(scene.objects):
    if ob.type=='LIGHT' and ob.name.startswith('Lamplight'):
        ob.data.energy = 290 if abs(ob.location.x)>6 else 95
        ob.data.shadow_soft_size = .38
        ob.data.color=(1,.48,.158)
    elif ob.type=='LIGHT':
        ob.data.energy=0
    if ob.name.startswith(('Silk and brass','Tiered pendant')):
        if ob.data.materials[0].name in ('Luminous silk','Custard lamp shades'):
            ob.visible_shadow=False

# Light through the window, silk shades and ceiling pendant. A warm key
# corresponds to the direction of the live dice shadows.
area('Table key', (-3.25,7,2.6), (.35,0,.21), 950, (.93,.89,.77), 4.5)
area('Chandelier downlight', (0,7.65,-3), (0,0,-1), 410, (1,.66,.28), 3.34)
area('Chandelier uplight', (0,9.6,-3), (0,11,-6), 560, (1,.53,.17), 3.5)
area('Window', (0,1.86,-9.72), (0,-.3,2), 1450, (.16,.43,1), 8,4)
area('Reflected skylight', (5,5,7), (0,0,0), 380, (.61,.78,1), 8)
area('Revealing the apron', (-1,1.2,8.4), (0,-1.3,3.7), 284, (1,.65,.36), 5,1.2)
area('Tea service', (8,4,1), (9,-.5,-.7), 230, (1,.63,.28), 3)
area('Reading chair', (-8,4,-3), (-10,0,-2), 185, (1,.64,.31), 3)
for side in (-1,1):
    area('Shelf light', (side*9,3.3,-7.65), (side*9,1.1,-10), 110, (1,.5,.18), 3,.49)
    area('Library cove', (side*9,5,-6), (side*9,6,-10), 94, (1,.50,.21), 2)
    area('Brass rim', (side*8,3,-4), (side*5,0,0), 89, (1,.59,.23), 2,.4)
    area('Floor runner', (side*11,.6,3), (side*8,-3.4,4), 95, (1,.58,.27), 3)

    area('Raking light on carpet', (side*7,.1,6), (side*5,-3.4,4), 62, (1,.68,.4), 3)

def bed():
    m=MAT['Moss billiard wool'][0]
    tree=m.node_tree
    tree.nodes.clear()
    def node(kind,x,y):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    link=tree.links.new
    output=node('OutputMaterial',440,120)
    b=node('BsdfPrincipled',90,120)
    link(b.outputs[0],output.inputs['Surface'])
    b.inputs['Roughness'].default_value=.92
    b.inputs['Specular IOR Level'].default_value=.11
    b.inputs['Sheen Weight'].default_value=.085
    b.inputs['Sheen Tint'].default_value=(.09,.46,.37,1)
    # The pile is lighter where the wool wears, near the center.
    position=node('NewGeometry',-1230,120).outputs['Position']
    scale=node('VectorMath',-1010,120)
    scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(1/6.4,1/4.25,0)
    link(position,scale.inputs[0])
    length=node('VectorMath',-770,120)
    length.operation='LENGTH'
    link(scale.outputs[0],length.inputs[0])
    colors=node('ValToRGB',-560,120)
    link(length.outputs['Value'],colors.inputs[0])
    ramp=colors.color_ramp
    ramp.interpolation='EASE'
    ramp.elements[0].color=(.001,.153,.101,1)
    ramp.elements[1].color=(.0004,.054,.039,1)
    nap=node('TexNoise',-780,-180)
    nap.inputs['Scale'].default_value=123
    nap.inputs['Detail'].default_value=2
    link(position,nap.inputs['Vector'])
    mix=node('MixRGB',-235,120)
    mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=.68
    link(colors.outputs['Color'],mix.inputs[1])
    link(nap.outputs['Fac'],mix.inputs[2])
    link(mix.outputs[0],b.inputs['Base Color'])
    bump=node('Bump',-290,-190)
    bump.inputs['Strength'].default_value=.24
    bump.inputs['Distance'].default_value=.009
    link(nap.outputs['Fac'],bump.inputs['Height'])
    link(bump.outputs['Normal'],b.inputs['Normal'])
    # Silk threads woven into the wool. Narrow lines clear the front rail.
    thread=mat('Silk thread',0xe6b753,.56,.22)
    def outline(w,d,rx,rz,t):
        outer=roundrect(w,d,rx,rz,30)
        inner=roundrect(w-t,d-t,rx-t,rz-t,30)
        # Perspective hides the last part of the near cushion.
        path=lambda pts:[(x,z-.29*max(0,z)/d) for x,z in pts]
        ring('Double line of gold',path(outer),path(inner),-.012,-.008,thread)
    outline(5.91,2.965,.78,.93,.019)
    outline(5.834,2.89,.70,.855,.012)
    for side in (-1,1):
        for end in (-1,1):
            for i in range(3):
                arc=[]
                for k in range(24):
                    a=k*pi/46
                    arc.append((side*(5.11+(.65-i*.068)*cos(a)),-.006,end*((1.745 if end==1 else 2.01)+(.765-i*.068)*sin(a))))
                tube('Corner embroidery',arc,.009,thread)
        for x,z in [(0,2.926*side-(.29 if side>0 else 0)),(5.868*side,0)]:
            for scale,material,h in [(1,m,-.006),(.86,thread,-.005),(.67,m,-.004),(.31,thread,-.003)]:
                w,d=(.29,.165) if x==0 else (.145,.255)
                path=[(x+w*scale,z),(x,z+d*scale),(x-w*scale,z),(x,z-d*scale)]
                prism('Lozenge',path,-.007,h,material)
bed()
camera=bpy.data.cameras.new('Game camera')
ob=bpy.data.objects.new('Game camera',camera)
bpy.context.collection.objects.link(ob)
ob.location=xyz((0,10.92,14.53))
ob.rotation_euler=(Vector(xyz((0,.98,.36)))-ob.location).to_track_quat('-Z','Y').to_euler()
camera.lens=20
camera.sensor_fit='HORIZONTAL'
scene.camera=ob
scene.world=bpy.data.worlds.new('Twilight')
scene.world.color=(.035,.048,.095)
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.environ.get('SAMPLES','10'))
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.sample_clamp_indirect=3
scene.cycles.use_denoising=True
scene.cycles.denoiser='OPENIMAGEDENOISE'
scene.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
scene.render.threads_mode='FIXED'
scene.render.threads=int(os.environ.get('THREADS','4'))
scene.render.resolution_x=2592
scene.render.resolution_y=2160
scene.render.resolution_percentage=int(os.environ.get('SCALE','100'))
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=.15
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGB'
scene.render.image_settings.quality=94
scene.use_nodes=True
graph=scene.node_tree
glow=graph.nodes.new('CompositorNodeGlare')
glow.glare_type='FOG_GLOW'
glow.quality='HIGH'
glow.inputs['Threshold'].default_value=1.35
glow.inputs['Strength'].default_value=.40
glow.inputs['Size'].default_value=.51
graph.nodes.get('Render Layers').location=(-520,0)
graph.nodes.get('Composite').location=(360,0)
graph.links.new(graph.nodes.get('Render Layers').outputs[0],glow.inputs[0])
graph.links.new(glow.outputs[0],graph.nodes.get('Composite').inputs[0])
scene.render.filepath='//Walnut-Room.webp'
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            v=a.spaces.active
            v.region_3d.view_perspective='CAMERA'
            v.overlay.show_overlays=False
            v.shading.color_type='MATERIAL'
            v.shading.show_cavity=True
            v.shading.show_specular_highlight=True
            v.clip_end=500

def organize():
    # Group the editable file by set piece. These are world-space meshes.
    from collections import defaultdict
    groups=defaultdict(list)
    for obj in list(scene.objects):
        if obj.hide_render or (obj.type=='LIGHT' and not obj.data.energy):
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        if obj.type in ('LIGHT','CAMERA'):
            label='01   Camera and lighting'
        else:
            material=obj.data.materials[0].name
            x,z,y=(sum(p[i] for p in obj.bound_box)/8 for i in range(3))
            if material=='Atmospheric distance':
                label='10   Alpine lake'
            elif y<-3.22 and not obj.name.startswith(('Turned','Fluted','Copper','Lamp')):
                label='04   Parquet and rug'
            elif obj.name.startswith(('Tiered','Pendant','Silk and brass','Lamp','Pendent')):
                label='03   Light fixtures'
            elif obj.name.startswith(('Ribbon','Fluted cache','Copper','Compost','Leaf','Turned bead')):
                label='08   Plants and pottery'
            elif obj.name.startswith(('Side wall','Ceiling','Back plaster','Side room','Shallow ceiling','Side cornice')):
                label='11   Architecture'
            elif abs(x)<=6.85 and abs(z)<4.1 and y<1:
                label='02   Billiard table'
            elif z>=8.5:
                label='09   Window and drapes' if abs(x)<6.3 else '07   Bookcases'
            elif x>6.8 and abs(z)<3:
                label='05   Coffee table'
            elif abs(x)>6.4 and abs(x)<11 and z>2:
                label='06   Reading chairs'
            else:
                label='11   Architecture'
        groups[label].append(obj)
    for label,objects in sorted(groups.items()):
        col=bpy.data.collections.new(label)
        scene.collection.children.link(col)
        for obj in objects:
            col.objects.link(obj)
            scene.collection.objects.unlink(obj)
    scene.name='The Walnut Room'

if os.environ.get('BLEND'):
    organize()
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND'],compress=True)
scene.render.filepath=sys.argv[sys.argv.index('--')+1]
bpy.ops.render.render(write_still=True)
