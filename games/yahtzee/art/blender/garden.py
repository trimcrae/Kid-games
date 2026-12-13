"""Two garden residents. Run with Blender 4.5's bpy and Pillow.

python garden.py ../rooms
Writes two transparent, row-major 4 × 4 Cycles animations. Each cell
spans four Blender units. The grounded feet meet the 90% baseline.
"""
import math
import os
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image

C = math.cos
S = math.sin
PI = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
detail = int(os.getenv('RES', '192'))


def rgb(value):
    return tuple(((value >> i & 255) / 255) ** 2.2 for i in (16, 8, 0)) + (1,)


def finish(name, color, gloss=.4, metal=0., glow=0., velvet=0.):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = gloss
    b.inputs['Metallic'].default_value = metal
    b.inputs['Emission Color'].default_value = rgb(color)
    b.inputs['Emission Strength'].default_value = glow
    b.inputs['Sheen Weight'].default_value = velvet
    b.inputs['Sheen Tint'].default_value = rgb(color)
    return m


indigo = finish('Hyacinth', 0x6835b1, velvet=.32)
lilac = finish('Lavender', 0x9f55e3, velvet=.33)
blush = finish('Rose', 0xff4272)
bud = finish('Flower bud', 0xea357d, velvet=.25)
petal = finish('Peach blossom', 0xff848b, velvet=.3)
cream = finish('Down', 0xffedbc, velvet=.2)
ink = finish('Black cherry', 0x220f30, .27)
opal = finish('Catchlight', 0xfffefe, .21, glow=1.6)
gold = finish('Honey', 0xffa40e, .29, .28, .06)
amber = finish('Tangerine', 0xe24b12)
leaf = finish('Apple green', 0x93d54d)
teal = finish('Ultramarine', 0x243c9c, .36, .16)
aqua = finish('Kingfisher', 0x00a5db, .33, .12)
ice = finish('Blue ice', 0x72fcf2, .31, .16)
pearl = finish('Pearl', 0xe1fbff, .37, .09)
for mat in (aqua, ice, teal):
    principled = mat.node_tree.nodes['Principled BSDF']
    principled.inputs['Coat Weight'].default_value = .29
    principled.inputs['Thin Film Thickness'].default_value = 390

# Each material shares a smooth base mesh throughout the sixteen poses.
shapes = {}


def add(parent, name, pos, data=None):
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    ob.location = pos
    ob.parent = parent
    return ob


def oval(parent, mat, pos, size, rotation=(0, 0, 0)):
    if mat not in shapes:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=16)
        ob = bpy.context.active_object
        ob.data.materials.append(mat)
        shapes[mat] = ob.data
        for f in ob.data.polygons:
            f.use_smooth = True
        bpy.data.objects.remove(ob, do_unlink=True)
    ob = add(parent, mat.name, pos, shapes[mat])
    ob.scale = size
    ob.rotation_euler = rotation
    return ob


def stroke(parent, m, points, r):
    curve = bpy.data.curves.new('Thread', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = r
    curve.bevel_resolution = 3
    curve.resolution_u = 6
    curve.materials.append(m)
    path = curve.splines.new('BEZIER')
    path.bezier_points.add(len(points) - 1)
    for p, co in zip(path.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = 'AUTO'
    return add(parent, m.name, (0, 0, 0), curve)


def eyes(head, distance, depth, height, cheek):
    for side in (-1, 1):
        eye = add(head, 'Eye', (side*distance, -depth, height))
        eye.rotation_euler.z = .42*side
        oval(eye, ink, (0, 0, 0), (.155, .102, .18))
        oval(eye, opal, (-.045, -.091, .058), (.048, .017, .048))
        oval(eye, opal, (.055, -.09, -.046), (.02, .015, .02))
        oval(eye, cheek, (side*.086, -.022, -.196), (.138, .079, .076))


def blossom(base, i):
    # An anticipation, a ballistic arc, then compression on the footfall.
    t = max(0., min(1., (i-3)/10))
    jump = 4*t*(1-t)
    crouch = max(0., C((i-1.5)*.91)) if i < 4 else max(0., C((i-14.5)*1.06)) if i >= 13 else 0.
    lift = .735*jump
    stretch = 1 - .17*crouch + .09*S(PI*t*3)
    sway = S(PI*2*t)
    body = add(base, 'Bloom', (0, 0, -1.60+lift+.93*stretch))
    body.rotation_euler = (.09*sway, .064*sway, .53)
    body.scale = (stretch**-.47, stretch**-.47, stretch)
    oval(body, indigo, (0, 0, -.135), (.828, .70, .762))
    oval(body, cream, (0, -.451, -.26), (.598, .319, .51))
    oval(body, lilac, (-.04, .73, -.34+.14*jump), (.35, .34, .34))
    head = add(body, 'Bonnet', (0, -.072, .38))
    head.rotation_euler.x = -.045 + .11*sway
    oval(head, lilac, (0, 0, 0), (.842, .734, .729))
    eyes(head, .36, .644, .055, blush)
    oval(head, cream, (0, -.636, -.168), (.345, .13, .183))
    oval(head, ink, (0, -.768, -.107), (.072, .034, .045))
    for side in (-1, 1):
        stroke(head, ink, [(0, -.77, -.133), (side*.052, -.768, -.196),
                           (side*.118, -.762, -.156)], .014)
        ear = add(head, 'Peony ear', (side*.448, .036, .385))
        ear.rotation_euler = (-.29-.29*sway, side*(.63+.15*jump+.21*crouch), 0)
        # Longer central petal with two lateral lobes, rose-coloured lining.
        for j in (-1, 1):
            oval(ear, bud, (j*.156, .062, .424), (.194, .138, .424), (0, j*.38, 0))
        oval(ear, bud, (0, -.009, .485), (.261, .145, .569))
        oval(ear, petal, (0, -.109, .495), (.197, .066, .467))
        oval(ear, cream, (0, -.151, .346), (.066, .041, .211))
        oval(body, lilac, (side*.63, -.35, -.18+.25*jump),
             (.215, .224, .357), (.65+.91*jump, side*.29, 0))
        oval(body, petal, (side*.409, -.235+.23*sway, -.77),
             (.255, .347, .16), (.38*sway, side*.08, side*.08))
        oval(head, leaf, (side*.13, -.317, .635), (.085, .087, .21), (0, side*1.15, 0))
    oval(head, gold, (0, -.42, .61), (.14, .116, .14))


def swift(base, i):
    phase = i*PI/8
    body = add(base, 'Sunbird', (.135, 0, -.04+.116*S(phase-.65)))
    body.rotation_euler = (.096+.10*S(phase), -.06*S(phase), .63)
    oval(body, aqua, (0, .087, -.073), (.676, .873, .656))
    oval(body, pearl, (0, -.141, -.223), (.565, .635, .536))
    head = add(body, 'Crown', (0, -.388, .207))
    head.rotation_euler.z = -.07
    oval(head, aqua, (0, 0, 0), (.684, .63, .639))
    oval(head, pearl, (0, -.389, -.193), (.564, .262, .384))
    eyes(head, .342, .541, .078, blush)
    oval(head, amber, (0, -.715, -.105), (.102, .20, .06))
    oval(head, gold, (0, -.778, -.056), (.126, .279, .083))
    for j in (-1, 1, 0):
        oval(head, gold if j == 0 else ice, (j*.119, .015, .65+.107*(1-abs(j))),
             (.083, .096, .29), (-.64, j*.38, 0))
    for side in (-1, 1):
        wing = add(body, 'Wing', (side*.482, .137, .013))
        wing.rotation_euler = (-.94+.14*S(phase), -side*(.23+1.14*C(phase)),
                              side*(.49+.10*S(phase))+.20)
        wrist = add(wing, 'Wingtip', (side*.394, .092, 0))
        wrist.rotation_euler.y = side*.31*S(phase)
        for j in range(5):
            oval(wrist, (teal, aqua, aqua, ice, pearl)[j], (side*(.401-.079*j), j*.119, 0),
                 (.57-.032*j, .147, .092), (0, 0, side*j*.156))
        oval(wing, teal, (side*.336, .21, 0), (.519, .365, .168))
        oval(wing, ice, (side*.284, .172, .04), (.392, .285, .147))
        for k in range(3):
            oval(wing, ice, (side*(.53-.12*k), .117-.044*(k%2), -.136), (.063, .076, .044))
        oval(body, gold, (side*.181, .28, -.653), (.091, .194, .073))
        tail = add(body, 'Tail', (side*.114, .59, -.098))
        tail.rotation_euler.x = -.33+side*.19+.104*S(phase-.61)
        oval(tail, teal, (side*.091, .34, 0), (.146, .481, .094))
        pts = [(0, .12, 0), (side*.21, .72, -.11), (side*.245, 1.19, -.07),
               (side*.197, 1.52, .14), (side*.189, 1.383, .309)]
        stroke(tail, gold, pts, .061)
        oval(tail, gold, pts[-1], (.094,)*3)


cam = bpy.data.cameras.new('Garden')
cam.type = 'ORTHO'
cam.ortho_scale = 16
scene.camera = add(None, 'Garden', (0, -22, 0), cam)
scene.camera.rotation_euler.x = PI/2
scene.world = bpy.data.worlds.new('Sky')
scene.world.color = (.72, .80, 1.)

for pos, color, power, radius in [((-8,-10,13), 0xfff0d8, 4, .44),
                                   ((5,-5,1), 0xcdeaff, 1.1, .52),
                                   ((3,6,8), 0xffedb6, 6, .32)]:
    lamp = bpy.data.lights.new('Sun', 'SUN')
    lamp.angle = radius
    lamp.color = rgb(color)[:3]
    lamp.energy = power
    obj = add(None, 'Sun', pos, lamp)
    obj.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()

scene.render.engine = 'CYCLES'
scene.cycles.samples = int(os.getenv('SAMPLES', '14'))
scene.cycles.max_bounces = 2
scene.cycles.use_denoising = True
scene.render.threads_mode = 'FIXED'
scene.render.threads = 2
scene.render.resolution_x = scene.render.resolution_y = detail*4
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.view_settings.exposure = -.48

for animal in (swift, blossom):
    existing = set(scene.objects)
    for i in range(16):
        base = add(None, 'Frame %d' % i, (4*(i%4)-6, 0, 6-4*(i//4)))
        animal(base, i)
    output = Path(sys.argv[-1]) / (animal.__name__+'.webp')
    with tempfile.TemporaryDirectory() as tmp:
        scene.render.filepath = str(Path(tmp)/'frames.png')
        bpy.ops.render.render(write_still=True)
        with Image.open(scene.render.filepath) as sheet:
            sheet.save(output, quality=94, method=6)
    for obj in set(scene.objects)-existing:
        bpy.data.objects.remove(obj, do_unlink=True)
