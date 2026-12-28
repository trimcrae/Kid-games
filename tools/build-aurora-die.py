"""Build the indexed die with Blender 4.3+.

From the repo root run blender -b -t 2 -P tools/build-aurora-die.py
Set BLEND=/path/to/Dice.blend to save the editable, shaded die as well.
"""
import base64
import math
import os
import struct
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

HALF = .575  # The game scales this 1.15 unit model to its collision box.
ROUND = .192
PANEL = HALF - ROUND
PITCH = .238
LIP = .111
INK = .103
DEPTH = .044
# Match the derivative of the parabola to that of the round cup at INK.
# With h = DEPTH - LIP_DROP this gives (DEPTH - h)(INK² - h²) = (LIP - INK) INK h.
lo, hi = 0., DEPTH
for _ in range(24):
    h = (lo + hi) / 2
    if (DEPTH - h) * (INK**2 - h**2) > (LIP - INK) * INK * h:
        lo = h
    else:
        hi = h
LIP_DROP = DEPTH - h
BOWL_R = (INK**2 + (DEPTH - LIP_DROP)**2) / (2 * (DEPTH - LIP_DROP))
STEPS = 28
# Face order and handedness match aurora-tray.mjs and the physics adapter.
FACES = [
    ((0,1,0), (1,0,0), (0,0,1)), ((0,0,1), (1,0,0), (0,1,0)),
    ((1,0,0), (0,0,-1), (0,1,0)), ((-1,0,0), (0,0,1), (0,1,0)),
    ((0,0,-1), (-1,0,0), (0,1,0)), ((0,-1,0), (1,0,0), (0,0,-1)),
]
PATTERNS = [
    [(0,0)], [(-1,-1),(1,1)], [(-1,-1),(0,0),(1,1)],
    [(-1,-1),(1,-1),(-1,1),(1,1)],
    [(-1,-1),(1,-1),(0,0),(-1,1),(1,1)],
    [(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1)],
]
DIRECTIONS = [(math.cos(math.tau*i/STEPS), math.sin(math.tau*i/STEPS))
              for i in range(STEPS)]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=2*HALF)
body = bpy.context.object
body.name = 'Hand-polished die'
bevel = body.modifiers.new('Rolled edges', 'BEVEL')
bevel.width = ROUND
bevel.segments = 12
bpy.ops.object.modifier_apply(modifier=bevel.name)

# Weld on the same lattice that the browser decodes. A triangle on either
# side of the resin/enamel seam therefore uses precisely the same rim.
points, normals, faces, materials = [], [], [], []
lookup = {}


def vertex(p, normal):
    key = tuple(round(c*20000) for c in p)
    if key not in lookup:
        lookup[key] = len(points)
        points.append(Vector(key) / 20000)
        normals.append(normal.normalized())
    return lookup[key]


def facet(indices, enamel=False):
    a, b, c = (points[i] for i in indices[:3])
    if (b-a).cross(c-a).dot(normals[indices[0]]) < 0:
        indices = indices[::-1]
    faces.append(indices)
    materials.append(int(enamel))


# Keep Blender's corner topology. Replace only the six flat panels so no
# boolean slivers or intersecting pip meshes survive the mobile export.
for poly in body.data.polygons:
    if max(abs(c) for c in poly.normal) > .999999:
        continue
    corners = []
    for i in poly.vertices:
        p = body.data.vertices[i].co
        inner = Vector(tuple(max(-PANEL, min(PANEL, c)) for c in p))
        corners.append(vertex(p, p-inner))
    facet(corners)


def bore(origin, n, u, v):
    # Parabolic rollover blends into a spherical enamel cup. The join has
    # the same tangent on both sides, carrying a glint along the inset.
    previous = None
    # Sample the lip and the steep outer part of the cup most densely.
    for radius in (LIP, (LIP+INK)/2, INK, .092, .076, .054, .028):
        if radius >= INK:
            t = (LIP-radius)/(LIP-INK)
            drop = LIP_DROP*t*t
            slope = 2*LIP_DROP*t/(LIP-INK)
        else:
            rise = math.sqrt(BOWL_R**2-radius**2)
            drop = DEPTH-BOWL_R+rise
            slope = radius/rise
        current = []
        for x,y in DIRECTIONS:
            radial = x*u+y*v
            current.append(vertex(origin + radius*radial - drop*n, n-slope*radial))
        if previous:
            for i in range(STEPS):
                facet([previous[i-1], previous[i], current[i], current[i-1]], radius < INK)
        previous = current
    center = vertex(origin - DEPTH*n, n)
    for i in range(STEPS):
        facet([previous[i-1], previous[i], center], True)


for axes, pattern in zip(FACES, PATTERNS):
    n, u, v = map(Vector, axes)
    panel = [Vector((x*PANEL,y*PANEL)) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    edges = [(i,(i+1)%4) for i in range(4)]
    centers = [Vector((x*PITCH,y*PITCH)) for x,y in pattern]
    for pos in centers:
        start = len(panel)
        panel.extend(pos + LIP*Vector(d) for d in DIRECTIONS)
        edges.extend((start+i,start+(i+1)%STEPS) for i in range(STEPS))
        bore(HALF*n+pos.x*u+pos.y*v,n,u,v)
    coords, _, triangles, *_ = delaunay_2d_cdt(panel,edges,[],1,1e-6)
    perimeter = [vertex(HALF*n+p.x*u+p.y*v,n) for p in coords]
    for tri in triangles:
        middle = sum((coords[i] for i in tri),Vector((0,0)))/3
        if all((middle-p).length > LIP for p in centers):
            facet([perimeter[i] for i in tri])

mesh = bpy.data.meshes.new('Milled resin and recessed enamel')
mesh.from_pydata(points,[],faces)
mesh.update()
old, body.data = body.data, mesh
bpy.data.meshes.remove(old)
for label,tint in [('Ruby resin',(.46,.009,.027,1)),('Warm ivory enamel',(1,.854,.605,1))]:
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    m.diffuse_color = tint
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = tint
    b.inputs['Roughness'].default_value = .19
    b.inputs['Coat Weight'].default_value = .9
    b.inputs['Coat Roughness'].default_value = .121
    mesh.materials.append(m)
for poly, mat in zip(mesh.polygons, materials):
    poly.use_smooth = True
    poly.material_index = mat
mesh.normals_split_custom_set_from_vertices(normals)
check = bmesh.new()
check.from_mesh(mesh)
assert all(e.is_manifold and e.is_contiguous for e in check.edges)
assert len(check.verts)-len(check.edges)+len(check.faces) == 2
check.free()

mesh.calc_loop_triangles()
groups = []
for mat in range(2):
    verts, indices, packed = {}, [], bytearray()
    for tri in mesh.loop_triangles:
        if tri.material_index != mat:
            continue
        for i in tri.vertices:
            if i not in verts:
                verts[i] = len(verts)
                packed.extend(struct.pack('<hhhbbb', *(round(c*20000) for c in points[i]),
                                          *(round(c*125) for c in normals[i])))
            indices.append(verts[i])
    assert indices and len(verts) < 65536
    print(mesh.materials[mat].name, len(verts), 'vertices,', len(indices)//3, 'triangles')
    groups.append((base64.b64encode(packed).decode(),
                   base64.b64encode(struct.pack(f'<{len(indices)}H', *indices)).decode()))
file = Path('games/yahtzee/ivory-mesh.mjs')
file.write_text('// Generated by tools/build-aurora-die.py in Blender. Two indexed mesh groups.\n'
                'export const ivoryMesh=[\n'+''.join('  ["'+v+'","'+i+'"],\n' for v,i in groups)+'];\n')
print('Mesh written:', file, file.stat().st_size)
if os.getenv('BLEND'):
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.shading.color_type = 'MATERIAL'
                space.shading.show_cavity = True
                space.overlay.show_overlays = False
                space.region_3d.view_distance = 2.9
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND'],compress=True)
