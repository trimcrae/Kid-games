"""Offline Cycles look-development target. Not a substitute for the actual browser render."""
from pathlib import Path
exec(Path('tools/build-aurora-die.py').read_text())
from mathutils import Vector
import math,random

def pigment(name,rgb,rough,metal=0):
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    br=mat.node_tree.nodes.get('Principled BSDF')
    br.inputs['Base Color'].default_value=(*rgb,1)
    br.inputs['Roughness'].default_value=rough
    br.inputs['Metallic'].default_value=metal
    return mat,br
def fleck(mat,br,dark,light,stretch,strength,distance):
    ns=mat.node_tree.nodes;ln=mat.node_tree.links
    tx=ns.new('ShaderNodeTexCoord')
    mul=ns.new('ShaderNodeVectorMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=stretch
    noise=ns.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=5;noise.inputs['Detail'].default_value=4.0
    ramp=ns.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.22;ramp.color_ramp.elements[0].color=(*dark,1);ramp.color_ramp.elements[1].position=.82;ramp.color_ramp.elements[1].color=(*light,1)
    bump=ns.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=distance
    ln.new(tx.outputs['Generated'],mul.inputs[0]);ln.new(mul.outputs[0],noise.inputs['Vector']);ln.new(noise.outputs['Fac'],ramp.inputs[0])
    ln.new(ramp.outputs['Color'],br.inputs['Base Color']);ln.new(noise.outputs['Fac'],bump.inputs['Height']);ln.new(bump.outputs[0],br.inputs['Normal'])
amber,b=pigment('Honey resin',(.66,.32,.095),.21)
b.inputs['Coat Weight'].default_value=.9;b.inputs['Coat Roughness'].default_value=.13
b.inputs['Transmission Weight'].default_value=.29;b.inputs['IOR'].default_value=1.49
ink,_=pigment('Ink in recessed pips',(.019,.012,.010),.34)
body.data.materials[0]=amber;body.data.materials[1]=ink
for poly in body.data.polygons:
    poly.use_smooth=poly.area<.06
# Y-up browser geometry to Z-up studio; the objects are resting level.
poses=[(-3,-.4,.32),(-1.4,1.05,1.18),(.2,-.05,-.37),(2.05,.52,.73),(3.56,-.80,-.61)]
for i,(x,y,z_angle) in enumerate(poses):
    o=body if i==0 else body.copy()
    if i:bpy.context.collection.objects.link(o)
    o.location=(x,y,.60)
    o.rotation_euler=(math.pi/2*(i%2),math.pi/2*(i%3),z_angle)

wood,b=pigment('Waxed black walnut',(.19,.06,.03),.33)
b.inputs['Coat Weight'].default_value=.36
fleck(wood,b,(.07,.022,.012),(.37,.16,.085),(1.1,17,10),.28,.05)
felt,b=pigment('Dyed forest wool',(.022,.19,.11),.94)
b.inputs['Sheen Weight'].default_value=.47
fleck(felt,b,(.017,.078,.051),(.041,.226,.16),(92,76,60),.64,.023)
brass,_=pigment('Brushed antique brass',(.47,.26,.10),.40,.87)
base,_=pigment('Dark bridle leather',(.033,.020,.014),.90)
def rect(w,h,r):
    pts=[]
    for a,cx,cy in [(0,w/2-r,h/2-r),(1,-w/2+r,h/2-r),(2,-w/2+r,-h/2+r),(3,w/2-r,-h/2+r)]:
        for j in range(13):
            q=math.pi*(a+j/12)/2
            pts.append((cx+r*math.cos(q),cy+r*math.sin(q)))
    return pts
def slab(label,w,h,r,z,depth,mat,inside=None,bev=.03):
    out=rect(w,h,r);N=len(out);loops=[out,rect(*inside)] if inside else [out]
    verts=[(x,y,q) for loop in loops for q in (z,z+depth) for x,y in loop]
    faces=[]
    for i in range(N):
        j=(i+1)%N
        faces.append((i,j,N+j,N+i))
        if inside:
            faces.extend([(2*N+j,2*N+i,3*N+i,3*N+j),(N+i,N+j,3*N+j,3*N+i),(j,i,2*N+i,2*N+j)])
    if not inside:faces.extend([tuple(reversed(range(N))),tuple(range(N,2*N))])
    m=bpy.data.meshes.new(label);m.from_pydata(verts,[],faces);m.update()
    ob=bpy.data.objects.new(label,m);bpy.context.collection.objects.link(ob);m.materials.append(mat)
    if bev:
        mod=ob.modifiers.new('Hand-polished edges','BEVEL');mod.width=bev;mod.segments=3
        mod=ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return ob
slab('Leather base',11.84,5.30,.86,-.43,.21,base,bev=.05)
slab('Walnut tray bed',11.71,5.12,.82,-.25,.25,wood,bev=.07)
slab('Wool inset',10.92,4.42,.68,-.035,.05,felt,bev=.021)
slab('Walnut rail',11.63,5.02,.82,-.03,.38,wood,(10.8,4.29,.64),.065)
slab('Antique brass line',11.48,4.87,.76,.350,.013,brass,(11.36,4.75,.71),.008)
slab('Leather reveal',10.89,4.41,.70,.014,.049,base,(10.60,4.12,.61),.02)
slab('Studio surface',200,200,1,-.51,.04,base,bev=0)

def target(obj,point):
    obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,color,power,siz,aim):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=siz;d.color=color
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;target(o,aim)
area('Warm window',(-4,-3,7),(1,.73,.43),1500,4.0,(0,0,0))
area('Cold skylight',(3,5,6),(.35,.78,1),1750,4.5,(0,0,0))
area('Quiet fill',(6,-7,3),(1,.70,.48),350,3.4,(0,0,0))
d=bpy.data.cameras.new('Table camera');c=bpy.data.objects.new('Table camera',d);bpy.context.collection.objects.link(c);c.location=(2.6,-10.7,8.7);target(c,(0,0,.0));d.lens=38
scene=bpy.context.scene;scene.camera=c;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.22
scene.render.filepath='/tmp/aurora-studio-look.png'
bpy.ops.wm.save_as_mainfile(filepath='/tmp/aurora-studio-look.blend')
bpy.ops.render.render(write_still=True)
