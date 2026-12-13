"""Father Christmas and the parcel sleigh. Blender 4.5 + Pillow.

python sleigh.py -- ../rooms/sleigh.webp
The static profile is lit for a moonlit, snowy night. The browser handles flight.
"""
import os
import sys
import random
import tempfile
from math import cos, sin, pi, tau
import bpy
from mathutils import Euler, Vector as V
from PIL import Image

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = random.Random(35424)
Z = V((0,0,1))


def link(name,data):
    obj = bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return obj


def finish(label, rgb, rough=.46, metal=0, coat=0, nap=0):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*rgb,1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .135
    b.inputs['Sheen Weight'].default_value = nap
    if nap:
        b.inputs['Sheen Tint'].default_value = (*rgb,1)
        n = m.node_tree.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 42
        bump = m.node_tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .28
        bump.inputs['Distance'].default_value = .013
        m.node_tree.links.new(n.outputs['Fac'],bump.inputs['Height'])
        m.node_tree.links.new(bump.outputs[0],b.inputs['Normal'])
    return m


ruby = finish('Wine-red lacquer',(.29,.003,.013),.237,.175,.784)
velvet = finish('Carmine velvet',(.518,.004,.009),.58,nap=.437)
berry = finish('Crimson satin',(.53,.003,.007),.32,.14,.29)
shadow = finish('Carved mahogany',(.083,.009,.012),.34,.21,.42)
brass = finish('Burnished brass',(.77,.266,.036),.245,.84,.19)
gilt = finish('Gold leaf',(1,.592,.115),.255,.665,.35)
warm = finish('Apricot',(.823,.316,.158),.41)
nose = finish('Rosy blush',(.92,.156,.118),.424)
wool = finish('Lambswool',(.98,.854,.716),.69,nap=.5)
snow = finish('White curls',(1,.972,.944),.62,nap=.33)
glove = finish('Forest mittens',(.004,.084,.054),.58,nap=.34)
jade = finish('Spruce paper',(.012,.264,.186),.29,.19)
ochre = finish('Ochre canvas',(.406,.147,.037),.8,nap=.58)
ink = finish('Jet black',(.005,.003,.004),.3,0,.22)
hide = finish('Leather reins',(.06,.016,.005),.4)
mouth = finish('Smile',(.1,.006,.005),.61)


def surface(label,verts,faces,m,smooth=True,bevel=0):
    me = bpy.data.meshes.new(label)
    me.from_pydata(verts,[],faces)
    me.materials.append(m)
    me.polygons.foreach_set('use_smooth',[smooth]*len(faces))
    me.update()
    ob = link(label,me)
    if bevel:
        b = ob.modifiers.new('Polished edges','BEVEL')
        b.width,b.segments,b.harden_normals = bevel,4,True
    return ob


def loft(label,rings,m):
    k = len(rings[0])
    faces = [(i,j,j+k,i+k) for row in range(len(rings)-1)
             for a in range(k) for i,j in [(row*k+a,row*k+(a+1)%k)]]
    return surface(label,[p for ring in rings for p in ring],faces,m)


def ball(center,rad,m,tilt=(0,0,0),n=20):
    if isinstance(rad,(float,int)):
        rad = (rad,rad,rad)
    x,y,z = rad
    rot = Euler(tilt).to_matrix()
    rings = []
    for i in range(n//2+1):
        a = pi*(i/(n//2)-.5)
        rings.append([V(center)+rot@V((x*cos(t)*cos(a),y*sin(t)*cos(a),z*sin(a)))
                      for j in range(n) for t in [j*tau/n]])
    return loft(m.name,rings,m)


def block(pos,size,m,bevel=.03,tilt=(0,0,0)):
    rotation = Euler(tilt).to_matrix()
    corners = [V(pos)+rotation@V((x*size[0]/2,y*size[1]/2,z*size[2]/2))
               for z in (-1,1) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    surface(m.name,corners,[(3,2,1,0),(4,5,6,7)]+
            [(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],m,False,bevel)


def fair(points,steps=7):
    pts = [V(points[0]),*map(V,points),V(points[-1])]
    out = []
    for a,b,c,d in zip(pts,pts[1:],pts[2:],pts[3:]):
        for j in range(steps):
            t = j/steps
            out.append(b+(.5*t)*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d))))
    return out+[pts[-1]]


def pipe(points,radius,m,smooth=True,closed=False):
    curve = bpy.data.curves.new(m.name,'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth,curve.bevel_resolution = radius,3
    curve.use_fill_caps = True
    path = fair(points) if smooth else points
    s = curve.splines.new('POLY')
    s.points.add(len(path)-1)
    for q,p in zip(s.points,path):
        q.co = (*p[:3],1)
        if len(p)==4:
            q.radius = p[3]
    s.use_cyclic_u = closed
    curve.materials.append(m)
    link(m.name,curve)


# Steam-bent ash coach body and paired gold runners.
bottom = [(-3.02,2.51),(-3.01,2.16),(-2.63,1.19),(-2.17,.77),(-1.91,.68),
          (1.58,.68),(1.997,.754),(2.66,1.173),(3.04,1.84),(3.10,2.18)]
top = [(-3.02,2.51),(-2.742,2.45),(-2.168,2.022),(-1.235,1.626),
       (.42,1.33),(1.338,1.357),(2.012,1.584),(2.664,2.042),(3.10,2.18)]
profile = fair(bottom)+list(reversed(fair(top)[1:-1]))
k = len(profile)
for side in (-1,1):
    y = side*.967
    vs = [(x,y+q,z) for q in (-.051,.051) for x,z in profile]
    fs = [tuple(range(k)),tuple(reversed(range(k,2*k)))]
    fs += [(i,i+k,k+(i+1)%k,(i+1)%k) for i in range(k)]
    surface('Bent ash side',vs,fs,ruby,False,.035)
    for path,radius,m in [(bottom,.065,brass),(top,.083,gilt)]:
        pipe([(x,y,z) for x,z in path],radius,m)
    for path,offset in [(bottom,.084),(top,-.083)]:
        pipe([(x,side*1.021,z+offset) for x,z in path],.019,gilt)
    for x,z in [bottom[0],bottom[-1]]:
        ball((x,y,z),.134,gilt)
        ball((x,y,z+.136),.078,brass)

    # Sunburst and trailing gilt acanthus scrolls.
    for s in (-1,1):
        y = side*1.046
        for i,pts in enumerate([[(.31,1.02),(.876,1.068),(1.48,.991),(1.92,1.058),
                                (2.179,1.309),(2.063,1.405),(1.956,1.267),(2.073,1.26)],
                               [(.41,.966),(.98,.90),(1.506,1.038),(1.864,1.245),(2.41,1.54)]]):
            pipe([(s*x,y,z) for x,z in pts],.027 if not i else .019,gilt)
        for i in range(4):
            ball((s*(1.341+i*.155),y,1.105+.079*i),(.091,.018,.032),
                 gilt,(0,-s*.72,0),14)
    for scale,m in [(1,brass),(.78,gilt)]:
        pts = [(r*scale*cos(i*pi/8),side*(1.083-scale*.027),1.046+r*scale*sin(i*pi/8))
               for i in range(16) for r in [.133 if i%2 else .237 if i%4 else .302]]
        surface('Eight-point star',pts,[tuple(range(16))],m,False)
    ball((0,side*1.089,1.046),(.085,.056,.085),ruby)
    # The racing tips turn back on themselves just shy of the trace rings.
    y = side*.825
    shoe = [(-3.096,.21),(-2.635,.123),(-1.85,.077),(1.794,.077),(2.726,.173),
            (3.255,.414),(3.54,.779),(3.584,1.204),(3.345,1.429),
            (3.074,1.26),(3.116,1.004),(3.344,1.021)]
    pipe([(x,y,z) for x,z in shoe],.083,brass)
    pipe([(x,y+side*.067,z+.026) for x,z in shoe],.044,gilt)
    ball((3.344,y,1.021),.088,gilt)
    for s in (-1,1):
        for a in (-1,1):
            path = [(s*1.78,.72),(s*1.78,.473),(s*(1.78+.26*a),.216),
                    (s*(1.78+.551*a),.175),(s*(1.78+.684*a),.356),
                    (s*(1.78+.561*a),.447)]
            pipe([(x,y,z) for x,z in path],.05,gilt)
        block((s*1.78,y,.622),(.412,.202,.14),brass)

for a,b in zip(fair(bottom),fair(bottom)[1:]):
    surface('Sleigh bed',[(x,y,z) for (x,z),y in [(a,-.965),(a,.965),(b,.965),(b,-.965)]],
            [(0,1,2,3)],ruby,False)
for x,z in [top[0],top[-1]]:
    pipe([(x,-.965,z),(x,.965,z)],.084,gilt,False)
block((-.26,0,1.045),(3.84,1.86,.55),shadow,.158)
block((-.514,0,1.821),(.32,1.851,1.31),shadow,.129,(0,-.238,0))

# Canvas sack with pleats gathered at the drawstring.
rings=[]
for h,x,r,d,wave in [(1.22,-1.52,.45,.53,.03),(1.86,-1.62,.948,.882,.05),
        (2.473,-1.89,1.019,.835,.037),(2.81,-1.91,.914,.78,.063),
        (3.074,-2.02,.536,.554,.078),(3.228,-2.13,.253,.359,.055),
        (3.324,-2.159,.244,.312,.041),(3.396,-2.177,.318,.351,.068),
        (3.612,-2.198,.479,.392,.093),(3.652,-2.19,.271,.291,.061)]:
    rings.append([(x+(r+q)*cos(a),.034+(d+q)*sin(a),h+.57*q)
                  for i in range(64) for a in [tau*i/64] for q in [wave*cos(a*11+.84*h)]])
sack=loft('Parcel sack',rings,ochre)
sack.modifiers.new('Soft folds','SUBSURF').levels=1
for z in (3.262,3.321):
    pipe([(-2.154+.283*cos(i*pi/20),.04+.361*sin(i*pi/20),z)
          for i in range(40)],.046,berry,False,True)
pipe([(-2.156,-.306,3.29),(-2.514,-.566,3.18),(-2.794,-.577,2.919),
      (-3.07,-.372,2.916)],.047,berry)


def parcel(c,w,h,m,ribbon,tilt):
    rot = Euler(tilt).to_matrix()
    def p(x,y,z):
        return V(c)+rot@V((x,y,z))
    for z,dx,dy,dz,ma in [(0,w,w*.81,h,m),(.438*h,w+.046,w*.81+.05,.138*h,m),
            (.012,.132,w*.81+.064,h+.025,ribbon),(.012,w+.06,.145,h+.028,ribbon)]:
        block(p(0,0,z),(dx,dy,dz),ma,.016,tilt)
    for s in (-1,1):
        pipe([p(s*x*w,0,z*w+h*.5) for x,z in [(0,.025),(.18,.21),
              (.303,.191),(.26,.09),(.045,.052)]],.03,ribbon)
    ball(p(0,0,h*.5+.07),.072,ribbon)


parcel((-2.675,-.587,2.483),.724,.809,jade,gilt,(.095,-.26,.105))
parcel((-1.308,-.63,2.05),.93,.766,berry,gilt,(.096,.218,-.283))
parcel((-1.11,-.34,2.753),.737,.713,gilt,berry,(0,-.267,.194))
parcel((-.808,-.713,1.778),.578,.685,jade,snow,(0,-.164,.212))

# The driver is turned partway toward the viewer. The face and spectacles
# share this local frame, with depth offsets for eyes and cheeks.
F = V((.805,-.593,0))
A = V((-.593,-.805,0))
head = V((.478,-.041,3.238))
def face(f,t,h):
    return head+F*f+A*t+Z*h


ball((.398,0,1.956),(.943,.808,1.039),velvet,n=40)
ball((1.221,-.194,1.443),(.572,.655,.32),velvet)
ball((1.817,0,1.424),(.434,.72,.343),ink)
for f,z in [(1.279,1.939),(1.249,2.134),(1.181,2.332)]:
    ball((f,-.361,z),.077,gilt)
for i in range(23):
    a=tau*i/23
    ball((.408+.567*cos(a),.513*sin(a),2.729),.174,wool,n=16)

# Knit sleeves, layered cuffs and two hands grasping leather reins.
for s in (-1,1):
    y=s*.606
    pipe([(.191,y*.73,2.463,1.12),(.396,y,2.309,1.11),(.835,y,1.974,1.058),
          (1.11,y,1.969,1),(1.469,y,2.171,.87)],.32,velvet)
    ball((.304,y*.868,2.359),.343,velvet)
    # Narrow gold braid meets the rolled fur of the cuff.
    pipe([(1.305-.139*cos(t),y+.271*sin(t),2.076+.249*cos(t))
          for i in range(32) for t in [i*pi/16]],.029,gilt,False,True)
    ball((1.473,y,2.182),(.192,.322,.324),wool,(0,-.43,0))
    for i in range(13):
        t=tau*i/13
        ball((1.482-.126*cos(t),y+.218*sin(t),2.187+.228*cos(t)),.117,snow,n=14)
    ball((1.742,y,2.303),(.294,.229,.23),glove,(0,-.31,.08))
    ball((1.843,y+.065,2.434),(.158,.147,.151),glove)
    lead=[(1.829,y,2.379),(2.124,y,2.31),(2.611,s*.758,2.222),
          (2.896,s*.867,2.292),(3.09,s*.967,2.245)]
    pipe(lead,.036,hide)
    pipe([(x,d-.022,z+.025) for x,d,z in lead],.012,gilt)

# Layered white beard, rosy cheeks, the rolling moustache and wire glasses.
ball(head,(.603,.605,.621),warm,n=40)
ball(face(-.207,0,-.083),(.552,.553,.586),snow,n=24)
ball(face(.253,0,-.503),(.546,.604,.528),wool,n=28)
for i in range(17):
    a=tau*i/17
    ball(face(.174+.405*cos(a),.479*sin(a),-.415+.101*sin(4*a)),(.211,.202,.218),snow,n=16)
for i in range(-4,5):
    t=i/4
    ball(face(.692-.317*t*t,.527*t,-.643+.227*t*t),
         (.191,.183,.287 if i%2 else .332),snow,(.324,.27,.236))
ball(face(.822,0,-.276),(.122,.168,.108),mouth)
ball(face(.908,0,-.318),(.048,.089,.026),nose)
for s in (-1,1):
    ball(face(.443,s*.344,-.046),(.154,.163,.138),nose)
    ball(face(.012,s*.538,-.027),.143,warm)
    for j in range(4):
        ball(face(-.11-.102*j,s*(.554-j*.059),.18-.113*j),.164,snow)
    ball(face(.524,s*.233,.128),(.09,.084,.1),ink)
    ball(face(.59,s*.245,.16),.024,snow,n=12)
    pipe([face(.537,s*.104,.252),face(.515,s*.232,.296),
          face(.422,s*.382,.241)],.043,snow)
    pipe([face(.674,s*.269+.163*cos(t),.07+.15*sin(t))
          for i in range(40) for t in [i*pi/20]],.014,gilt,False,True)
    pipe([face(.674,s*.431,.07),face(.288,s*.549,.09),face(.042,s*.596,.063)],.013,brass)
    moustache=[(.83,.006,-.124,.865),(.84,.115,-.144,.924),(.751,.257,-.181,.94),
              (.678,.414,-.163,.641),(.611,.5,-.099,.126)]
    pipe([(*face(f,s*t,h),r) for f,t,h,r in moustache],.114,snow)
ball(face(.698,0,-.009),(.174,.165,.137),nose,n=28)

# A tapering, wind-blown cap and snowy fleece trim.
hat=[(.478,-.035,3.64,1),(.388,-.02,3.874,.939),(.178,0,4.184,.68),
     (-.128,0,4.294,.513),(-.429,-.022,4.213,.373),
     (-.754,-.142,4.013,.193),(-.958,-.239,3.849,.09)]
pipe(hat,.653,velvet)
ball(face(0,0,.396),(.702,.704,.191),wool,(0,-.126,0),32)
for i in range(33):
    t=tau*i/33
    ball(face(.602*cos(t),.616*sin(t),.393+.06*cos(t)),
         (.145,.134,.157+rng.uniform(0,.025)),snow,n=16)
pom=V(hat[-1][:3])
ball(pom,.258,snow)
for i in range(24):
    ball(pom+.211*V([rng.uniform(-1,1) for _ in range(3)]).normalized(),
         rng.uniform(.053,.093),snow,n=12)


def light(name,where,watts,color,w,h):
    data = bpy.data.lights.new(name,'AREA')
    data.shape,data.size,data.size_y = 'RECTANGLE',w,h
    data.energy,data.color = watts,color
    ob = link(name,data)
    ob.location=where
    ob.rotation_euler=(V((0,0,2))-ob.location).to_track_quat('-Z','Y').to_euler()


light('Golden key',(4,-5,7),489,(1,.753,.535),4,3)
light('Moon rim',(-4,3,5.5),1080,(.32,.567,1),4,2)
light('Snow bounce',(-4,-4,1),175,(.532,.704,1),2,4)
light('City lights',(1,-2,-2),141,(1,.426,.136),5,1)
light('Rim strip',(3.8,2,2.5),362,(.43,.683,1),.51,4)
scene.world=bpy.data.worlds.new('Clear night')
scene.world.color=(.076,.125,.218)
camera=bpy.data.cameras.new('Flight')
camera.type='ORTHO'
camera.ortho_scale=7.69
obj=link('Flight',camera)
target=V((.20,0,2.321))
obj.location=target+V((4.82,-24,2.59))
obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
scene.camera=obj
scene.render.engine='CYCLES'
scene.render.threads_mode='FIXED'
scene.render.threads=2
scene.cycles.samples=int(os.getenv('SAMPLES','20'))
scene.cycles.max_bounces=4
scene.cycles.use_denoising=True
scene.render.film_transparent=True
scene.render.resolution_x,scene.render.resolution_y=768,576
scene.render.resolution_percentage=int(os.getenv('SCALE','100'))
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=-.09
with tempfile.TemporaryDirectory() as temp:
    scene.render.filepath=os.path.join(temp,'profile.png')
    bpy.ops.render.render(write_still=True)
    with Image.open(scene.render.filepath) as img:
        x,y,w,h=img.getbbox()
        assert min(x,y,img.width-w,img.height-h)>0,(x,y,w,h)
        img.resize((320,240),Image.Resampling.LANCZOS).save(
            sys.argv[sys.argv.index('--')+1], 'WEBP',quality=93,method=6)
