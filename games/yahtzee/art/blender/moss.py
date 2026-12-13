"""Boulder, a little ambulatory mushroom garden. Blender 4.5 and ImageMagick.

blender -b -t 2 -P moss.py -- ../rooms/moss.webp
Four by four tiles in reading order. Each is 176 px square, with an (88,163)
ground anchor and 120 px horizontal travel over the 16-frame walking loop.
"""
from math import pi, radians, sin, cos, sqrt
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
import os
import sys
import subprocess

import bpy
from mathutils import Vector as V, Euler

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
pitch = radians(8)
screen_up = V((0,sin(pitch),cos(pitch)))
Z = V((0,0,1))
X = V((1,0,0))
Y = V((0,1,0))
tau = pi*2
groups = {}

def finish(label, color, roughness=.78, glow=0, grain=False):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    nt = m.node_tree
    surface = nt.nodes['Principled BSDF']
    base = tuple(((x/255+.055)/1.055)**2.4 for x in bytes.fromhex(color)) + (1,)
    surface.inputs['Base Color'].default_value = base
    surface.inputs['Roughness'].default_value = roughness
    if glow:
        surface.inputs['Emission Color'].default_value = base
        surface.inputs['Emission Strength'].default_value = glow
    if grain:
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 26
        noise.inputs['Detail'].default_value = 3
        nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs[0])
        mix = nt.nodes.new('ShaderNodeMixRGB')
        mix.inputs[1].default_value = tuple(c*.54 for c in base)
        mix.inputs[2].default_value = tuple(c*1.47 for c in base)
        nt.links.new(noise.outputs['Fac'],mix.inputs[0])
        nt.links.new(mix.outputs[0],surface.inputs['Base Color'])
        bump = nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .24
        bump.inputs['Distance'].default_value = .005
        nt.links.new(noise.outputs[0],bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'],surface.inputs['Normal'])
    return m

granite = finish('River granite','778589',grain=True)
dove = finish('Quartzite','adb7b0',grain=True)
flint = finish('Smoky flint','52626e',grain=True)
basalt = finish('Basalt','28343f',grain=True)
shadow = finish('Obsidian','10212c')
lichen = finish('Lichen','96b934',grain=True)
sprout = finish('New leaves','b8e74f')
moss = finish('Moss','497827',grain=True)
ivy = finish('Ivy','23583b')
teal = finish('Blue stone','167276')
aqua = finish('Phosphor','11ffec',.28,3.6)
spark = finish('Eye sparkle','afffff',.25,4.4)
cream = finish('Pale stem','fff0bf')
vermilion = finish('Raspberry cap','df132b',.41)
coral = finish('Upper cap','ff4226',.37)
honey = finish('Flowers','ffba28')

def rotation(yaw=0, tilt=0, roll=0):
    return Euler((radians(roll),radians(tilt),radians(yaw))).to_matrix()

def block(mat, p, size, orient, bevel=1.08):
    verts, faces = groups.setdefault((mat,bevel),([],[]))
    i = len(verts)
    a,b,c = (k/2 for k in size)
    for z in (-c,c):
        for x,y in ((-a,-b),(a,-b),(a,b),(-a,b)):
            verts.append((p+orient@V((x,y,z)))*.01)
    for poly in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        faces.append(tuple(i+n for n in poly))

def piece(center, orient):
    def add(mat,offset,size,bevel=1.08,twist=None):
        block(mat,center+orient@V(offset),size,
              orient if twist is None else orient@twist,bevel)
    return add

def streaks(add, y, count, seed):
    """Clusters of irregular lichen and quartz on the camera-facing rock."""
    r=Random(seed)
    for i in range(count):
        a,b=r.choice((-6,-2,2,6)),r.choice((-7,-3,1,5))
        c=r.choice((moss,lichen,flint,dove))
        add(c,(a,y-.22,b),(3.8,1.13,3.9),.29)
        if i%3==0:
            add(c,(a+3,y-.20,b+2.1),(2.3,1.03,2.3),.23)

def limb(a,b,side,w,d,mat,endcap):
    """Segment along local Z with a free hinge at either end."""
    axis=(a-b).normalized()
    lateral=axis.cross(side).cross(axis).normalized()
    forward=lateral.cross(axis)
    orient=Euler((0,0,0)).to_matrix()
    orient.col[0]=forward
    orient.col[1]=lateral
    orient.col[2]=axis
    center=(a+b)/2
    h=(a-b).length
    add=piece(center,orient)
    add(mat,(0,0,0),(w,d,h-.31),1.32)
    add(endcap,(0,0,4-h/2),(w+1.44,d+1.13,4.31),.78)
    return add

def pose(index):
    # The axes are true camera-space offsets, so every sprite shares an
    # identical lens and a single orthographic render with the other poses.
    base=X*((index%4-1.5)*176)+screen_up*((2-index//4)*176-163)
    phase=index/16
    a=tau*phase
    lurch=sin(a)
    bob=-1.83*cos(2*a)+.56*sin(2*a)
    hips=base+V((.33*lurch,2.43*lurch,56.0+bob))
    pelvis=rotation(-25-7*cos(a),0,2.3*lurch)
    body=rotation(-26+6*cos(a-.21),3.1+1.1*cos(2*a),-3.2*lurch)
    rib=hips+body@V((0,0,24))
    head=rib+body@V((4.31,.31,32.7))+Z*(1.45+.53*sin(2*a-.52))
    at=piece(hips,pelvis)
    at(flint,(0,0,0),(26,45,15),1.47)
    at(basalt,(0,0,8),(24,42,5))
    at(ivy,(1,0,10),(29,47,3.06))
    at=piece(rib,body)
    at(granite,(-1,0,0),(34,54,30),2.17)
    at(basalt,(-1,0,14),(29,59,7))
    at(dove,(14,0,4),(7,52,18),1.63)
    at(flint,(16,0,-7),(6,46,4),.67)
    at(ivy,(0,0,16.7),(31,54,5))
    at(moss,(-8,0,19.4),(17,51,4))
    # A glowing stone in a recessed diamond setting.
    for i,(m,d) in enumerate(((basalt,18),(teal,13),(aqua,8.5),(spark,4.0))):
        at(m,(19+1.43*i,0,3),(2.7,d,d),.61,rotation(roll=45))
    for j in range(4):
        at([moss,ivy,lichen,moss][j],(18.4,-19+j*2.6,10-5*j),(2,5.21,6.2),.43)
    for s in (-1,1):
        # Contact lasts slightly over half a cycle, leaving a short period
        # of double support. The ground foot stays still under translation.
        p=(phase+(.5 if s>0 else 0))%1
        swing=max(0,(p-.545)/.455)
        lift=sin(pi*swing)
        travel=120*(.2725-p+swing*swing*(3-2*swing))
        hip=hips+pelvis@V((0,14.55*s,-3.3))
        foot=base+rotation(-25)@V((2.55,15.06*s,0))+V((travel,0,6.59+11.91*lift))
        foot_angle=rotation(-25+s*4.5,17.44*sin(tau*swing))
        ankle=foot+foot_angle@V((-4.36,0,5.68))
        v=ankle-hip
        bend=(X-v.normalized()*v.normalized().x).normalized()
        knee=(hip+ankle)*.5+bend*sqrt(max(1.74,26.07**2-.25*v.length_squared))
        limb(hip,knee,pelvis@Y,17.21,17.31,flint,basalt)
        block(basalt,knee,(15.25,16.01,12.62),pelvis)
        shin=limb(knee,ankle,pelvis@Y,17.66,18.34,granite,ivy)
        shin(dove,(7.73,0,7),(6.32,16.12,8.63),.85)
        shin(moss,(-3.77,-9.12,2.6),(5,1.61,6),.47)
        toes=piece(foot,foot_angle)
        toes(basalt,(0,0,-4.25),(27.63,21.73,4.54))
        toes(flint,(-1,0,1.29),(25.32,20.18,10.54),1.56)
        for k in (-1,0,1):
            toes(granite,(11.36,k*6.61,.57),(9.31,6.11,8.11),.95)
        toes(moss,(-9.74,0,6.28),(8.49,18.61,3.44),.54)
        # Arms follow the opposite foot. A loose, delayed elbow and
        # heavy knuckles keep the movement distinct from a human walk.
        q=a+(pi if s>0 else 0)
        shoulder=rib+body@V((-1.61,s*38,10.37))
        rock=rotation(-26+6*cos(a-.21),-5*cos(q),s*(4+1.8*lurch))
        cap=piece(shoulder,rock)
        cap(granite,(0,0,0),(30.56,24.33,24.51),2.83)
        cap(flint,(.94,0,-9.89),(27.18,26.55,6.42))
        cap(ivy,(0,0,11.81),(28.56,23.56,4.32))
        cap(moss,(-1,0,14.73),(24.78,20.62,4.51),1.31)
        cap(lichen,(6.03,3*s,16.59),(9.49,10.75,3.94))
        cap(dove,(13.63,0,-1.38),(5.46,17.61,13.42))
        cap(moss,(16,s*5.84,6.51),(2,6.53,11.12),.6)
        streaks(cap,-12.04,6,21+s)
        for k in (0,1,2):
            cap([moss,lichen,ivy][k],(-8+4*k,12.77*s,10.62-4.56*k),
                (5.8,2.68,6.76),.62)
        elbow=shoulder+rotation(-25,10+22*cos(q-.26),s*7)@V((0,0,-26.5))
        hand=elbow+rotation(-25,-13+26*cos(q-.49),-s*2)@V((0,0,-26.21))
        limb(shoulder,elbow,body@Y,17.24,16,flint,basalt)
        block(basalt,elbow,(17,17,13),body)
        wrist=limb(elbow,hand,body@Y,22.42,20.21,granite,flint)
        wrist(dove,(9.85,0,2.86),(5.27,19.64,11.3),.94)
        wrist(moss,(-2,-9.86,10.25),(14.38,3.22,5.84))
        streaks(wrist,-10.07,4,s+17)
        fists=piece(hand,rotation(-25,-11+24*cos(q-.58)))
        fists(basalt,(0,0,-.61),(20.44,19,11.62))
        for k in (-1,0,1):
            fists(flint,(k*6.71,0,-4.94),(6.31,19.25,10.33),1.13)
        fists(granite,(8,-8.26,1.93),(8.42,7.04,10.81))
    # Face is a hollow geode with a shallow smile beneath its eye lights.
    # The body faces along the walk. Its head turns to watch the window.
    face=rotation(-48+4*sin(a+.3),-2.7+.9*cos(2*a),-2.1*lurch)
    at=piece(head,face)
    at(flint,(-2,0,.41),(33.39,42.21,30.52),2.37)
    at(basalt,(13.66,0,.38),(9.65,42.69,25.51),1.55)
    at(shadow,(18.27,0,0),(1.87,38.82,14.81),.66)
    at(granite,(5.61,0,-10.74),(25.15,39.43,7.23),1.56)
    at(basalt,(10.92,0,11.18),(21.44,45.11,8.98),1.65)
    at(moss,(-1.12,0,15.76),(33.66,41.92,4.82),1.24)
    at(lichen,(-3.06,-5.6,18.92),(16.91,23.56,3),.91)
    at(ivy,(10.66,-18,17.01),(13.8,7.48,5.2))
    at(moss,(13.24,-21,12.36),(10.01,4.32,8.67))
    at(shadow,(18.76,0,-8.08),(1.52,7,1.72),.31)
    for side in (-1,1):
        at(teal,(19.24,side*10.13,1),(1.62,11.54,12.82),.62)
        at(aqua,(20.17,side*10.13,1),(1.59,6.99,9.51),.52)
        at(spark,(21.08,side*10.19,3.12),(1.17,4.88,4.87),.38)
        at(shadow,(18.77,4.31*side,-7.1),(1.52,1.9,1.8),.36)
        at(dove,(-4.19,side*21.41,1.84),(15.21,4.72,20.14),1.18)
        at(ivy,(-7,side*23.77,10.4),(7.84,2.45,11.21))
        at(moss,(-2,side*24.04,4.63),(6.53,2.52,9.51))
        at(lichen,(-6.63,side*24.15,-1.3),(5.18,2.47,5.16))
    # Off-center, tiered toadstool with an ivory gill layer and raised spots.
    root=head+face@V((-4,-8.33,19.22))
    stem=piece(root,face@rotation(0,1.7*cos(2*a),7.1+2.64*lurch))
    stem(cream,(0,0,4.04),(7.13,7.36,9.58))
    stem(cream,(0,0,8.77),(18.64,17.92,3.94))
    stem(vermilion,(0,0,11.24),(22.46,21.77,5.11))
    stem(vermilion,(0,0,14.43),(17.11,16.74,4.13))
    stem(coral,(0,0,16.31),(11.08,10.57,3.21),.67)
    for x,y,z,w,d in [(10.91,-3,11.14,1.74,4.26),(-3,-10.78,11.51,4.42,1.31),
                       (8.56,4.35,14.41,1.16,3.42),(2.55,-8.54,14.68,4,1.17),
                       (1,-.83,17.73,4.22,3.84)]:
        stem(cream,(x,y,z),(w,d,3.06 if z<17 else 1.04),.35)
    for i in range(3):
        at([moss,lichen,sprout][i],(-7+3*i,12+2*i,21.82+i),
           (3.76,3.31,11.74),.51,rotation(-7,12*i-26,7.3*i-19))
    at(honey,(-8.12,10.84,28.22),(5.73,4.68,5.21),.48)

for i in range(16):
    pose(i)
for (mat,r),(vs,fs) in groups.items():
    me=bpy.data.meshes.new(mat.name)
    me.from_pydata(vs,[],fs)
    me.materials.append(mat)
    ob=bpy.data.objects.new(mat.name,me)
    scene.collection.objects.link(ob)
    chamfer=ob.modifiers.new('Cut edges','BEVEL')
    chamfer.width=r*.01
    chamfer.segments=2
    chamfer.harden_normals=True

def sun(name, vector, energy, tint, spread):
    data=bpy.data.lights.new(name,'SUN')
    data.energy=energy
    data.color=tint
    data.angle=radians(spread)
    lamp=bpy.data.objects.new(name,data)
    lamp.rotation_euler=(-V(vector)).to_track_quat('-Z','Y').to_euler()
    scene.collection.objects.link(lamp)

sun('Morning sun',(1,-1.33,1.91),4.26,(1,.94,.78),21)
sun('Blue rim',(-1,1.28,1.74),4.88,(.69,.87,1),24)
sun('Sky bounce',(-.97,-.9,.64),.82,(.69,.84,1),43)
scene.world=bpy.data.worlds.new('Mist')
scene.world.color=(.281,.392,.521)
camera=bpy.data.cameras.new('Orthographic')
camera.type='ORTHO'
camera.ortho_scale=7.04
scene.camera=bpy.data.objects.new('Frame camera',camera)
scene.camera.location=V((0,-cos(pitch),sin(pitch)))*12
scene.camera.rotation_euler=(pi/2-pitch,0,0)
scene.collection.objects.link(scene.camera)
scene.render.engine='CYCLES'
scene.render.threads_mode='FIXED'
scene.render.threads=2
scene.cycles.samples=int(os.environ.get('SAMPLES','12'))
scene.cycles.use_denoising=False
scene.cycles.max_bounces=2
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
ss=int(os.environ.get('SCALE','2'))
scene.render.resolution_x=704*ss
scene.render.resolution_y=704*ss
scene.render.resolution_percentage=100
out=sys.argv[sys.argv.index('--')+1]
with TemporaryDirectory() as tmp:
    scene.render.filepath=str(Path(tmp)/'forest.png')
    bpy.ops.render.render(write_still=True)
    subprocess.run(['convert',scene.render.filepath,'-resize','704x704',
                    '-quality','95','-define','webp:method=6',out],check=True)
