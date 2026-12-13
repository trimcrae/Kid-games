"""Daisy, a block-built pasture cow for the workshop window.

Blender 4.5 and ImageMagick. Each 272 by 176 cell in the 4 x 4 sheet
has ground at (136, 163). One complete stride covers 96 screen pixels.
blender -b -t 3 -P cow.py -- ../rooms/cow.webp
"""
import math
from math import pi, radians, sin, cos
from pathlib import Path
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
tau = pi*2
groups = {}

def finish(label, color, roughness=.78, glow=0):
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
    return m

milk = finish('Buttermilk', 'FFF4DB')
ink = finish('Dark sepia', '312B30')
umber = finish('Chestnut', '4D3736')
biscuit = finish('Horn', 'E7BC81')
tips = finish('Horn tips', 'FFE9BB')
snout = finish('Rose muzzle', 'FF94A0')
ear = finish('Inner ear', 'EF7886')
nostril = finish('Nostrils', '792F40')
hoof = finish('Hooves', '362934')
sole = finish('Sole', '181622')
eye = finish('Eyes', '150E17', .27)
shine = finish('Catchlight', 'FFFDE8', .18, 1.3)
scarlet = finish('Carmine leather', 'DA3029')
brass = finish('Brass', 'FFBD35', .35)
gold = finish('Bell rim', 'FFE17C', .31)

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

def leg(root, basis, phase, front, side):
    # A four-beat lateral walk. The hoof moves back exactly one canvas
    # stride per cycle during stance, then lifts and swings to the next step.
    p = (phase + (0.5 if side == -1 else 0) + (.24 if front else 0)) % 1
    u = max(0, (p-.61)/.39)
    flight = sin(pi*u)**2
    dx = 96*(.305-p+u*u*(3-2*u))/basis[0][0]
    hip = V(((22 if front else -65),side*18,76+sin(2*tau*phase)))
    foot = V((hip.x+dx, hip.y, 7+12*flight))
    knee = hip.lerp(foot,.55) + V(((1 if front else -1)*(3+11*flight),0,0))
    for a,b,thick,mat in [(hip,knee,22,ink if front==(side<0) else milk),
                          (knee,foot,16,milk)]:
        orient = rotation(tilt=math.degrees(math.atan2(a.x-b.x,a.z-b.z)))
        block(mat,root+basis@((a+b)/2),(thick,thick,(a-b).length+8),basis@orient,1.2)
    pad = piece(root+basis@foot,basis@rotation(tilt=sin(tau*u)*18))
    pad(hoof,(1,0,0),(21,18,13),1)
    pad(sole,(1,0,-5.7),(22,18,3),.5)
    pad(sole,(11.5,0,-1),(1.1,2,9),.25)


def pose(i):
    t = tau*i/16
    # X points along the field, Z is up. Keep the hooves at row 163.
    root = X*((i%4-1.5)*272) + screen_up*((1.5-i//4)*176-75)
    basis = rotation(yaw=-11)
    for side in (-1,1):
        for front in (True,False):
            leg(root,basis,i/16,front,side)
    body = root + Z*(88+1.5*sin(2*t+.7))
    trunk = piece(body,basis)
    trunk(milk,(-21,0,0),(128,62,67),2.7)
    trunk(milk,(-12,0,-30),(85,51,14),2.1)
    # Broken, stair-stepped patches wrap over the flanks and the back.
    for side in (-1,1):
        for x,z,w,h in [(-65,17,39,33),(-55,-2,21,18),(-40,21,16,25),
                        (-24,-17,21,32),(-8,-22,13,22),(11,23,31,21),
                        (21,7,32,19),(27,-10,18,17)]:
            trunk(ink,(x,side*31,z),(w,1.6,h),.28)
        trunk(umber,(-68,side*31.9,6),(9,.5,9),.1)
    trunk(ink,(-58,1,33),(52,60,2),.55)
    trunk(ink,(8,-3,33),(37,56,2),.55)
    # Jointed tail and the dark switch.
    end = V((-85,0,26))
    for j in range(4):
        axis = rotation(tilt=18+5*j+10*sin(t-j*.5),roll=26*sin(t-j*.6))
        length = 19 if j<3 else 25
        delta = axis@V((0,0,-length))
        width = 8 if j<3 else 15
        trunk(ink if j==3 else milk,end+delta*.5,(width,width,length+3),1,axis)
        end += delta

    trunk(ink,(42,0,11),(35,53,56),1.7,rotation(tilt=-22))
    trunk(scarlet,(47,0,9),(12,57,61),1,rotation(tilt=-19))
    for y in [-25,-13,0,13,25]:
        trunk(brass,(54,y,-14),(5,5,5),.6)
    bell = piece(body+basis@V((55,-20,-19)),basis@rotation(tilt=16*sin(2*t-.4)))
    bell(brass,(0,0,-7),(14,14,15),1)
    bell(gold,(0,0,-14),(18,18,5),.65)
    bell(biscuit,(0,0,-18),(6,6,6),.45)

    # A white blaze between dark cheek patches, wide ears, and short horns.
    head = body+basis@V((64,-5,24+1.65*sin(2*t-1)))
    face = piece(head,rotation(-48+9*cos(t),2+3*sin(t*2),3*sin(t)))
    face(milk,(0,0,0),(52,62,54),2.5)
    face(ink,(-8,0,26.5),(35,58,3),.68)
    face(milk,(17,0,27),(19,17,7),1.3,rotation(-13))
    for side in (-1,1):
        face(ink,(1,side*30.6,6),(48,3,39),.8)
        face(ink,(25.8,side*20,7),(2,21,36),.65)
        face(ink,(25.8,side*12,17),(2,10,17),.55)
        face(eye,(27.5,side*19,5),(3.8,11,14),.98)
        face(shine,(29.6,side*20,8.4),(1.1,4,4.5),.28)
        flick = rotation(roll=side*(11+11*sin(t+side*1.6)))
        face(ink,(-5,side*39,14),(13,24,14),1.15,flick)
        face(ear,(1.8,side*40,14),(2.1,16,8),.44,flick)
        face(biscuit,(-5,side*23,30),(14,13,13),1.16,rotation(roll=-side*19))
        face(tips,(-6,side*26,38),(9,9,8),.85)
    face(milk,(29,0,-23),(21,42,11),1.52)
    face(nostril,(38,0,-20.5),(4,24,3),.45)
    face(snout,(33,0,-12),(20,50,19),2.05)
    for side in (-1,1):
        face(nostril,(43,side*13,-10.5),(2,7,7),.55)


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
camera.ortho_scale=10.88
scene.camera=bpy.data.objects.new('Frame camera',camera)
scene.camera.location=V((0,-cos(pitch),sin(pitch)))*12
scene.camera.rotation_euler=(pi/2-pitch,0,0)
scene.collection.objects.link(scene.camera)
scene.render.engine='CYCLES'
scene.render.threads_mode='FIXED'
scene.render.threads=3
scene.cycles.samples=int(os.environ.get('SAMPLES','12'))
scene.cycles.use_denoising=False
scene.cycles.max_bounces=2
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
ss=int(os.environ.get('SCALE','2'))
scene.render.resolution_x=1088*ss
scene.render.resolution_y=704*ss
scene.render.resolution_percentage=100
out=sys.argv[sys.argv.index('--')+1]
with TemporaryDirectory() as tmp:
    scene.render.filepath=str(Path(tmp)/'daisy.png')
    bpy.ops.render.render(write_still=True)
    subprocess.run(['convert',scene.render.filepath,'-resize','1088x704',
                    '-quality','95','-define','webp:method=6',out],check=True)
