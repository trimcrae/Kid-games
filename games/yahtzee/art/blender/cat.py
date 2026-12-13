"""Ginger, a walking tabby. 16-frame sprite sheet, 4 by 4, 160 x 128 tiles.

Run with Blender 4.5 and ImageMagick:
    blender -b -t 2 -P cat.py -- ../rooms/cat.webp
Use --draft for a smaller proof of the poses. The camera looks down 15
degrees onto a five-unit stride. Relative to one 160 x 128 frame the floor
anchor is (80,117), and ground travel over all 16 poses is 106 2/3 pixels.
"""
from math import sin, cos, pi, sqrt, radians
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector as V
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
args = sys.argv[sys.argv.index('--') + 1:]
draft = '--draft' in args
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.threads_mode = 'FIXED'
scene.render.threads = 2
scene.cycles.use_denoising = False
scene.cycles.samples = 3 if draft else 14
scene.cycles.max_bounces = 2
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 1
scene.render.resolution_x = 160 * (1 if draft else 2)
scene.render.resolution_y = 128 * (1 if draft else 2)
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Reflected firelight')
scene.world.color = (.213,.162,.142)
camera = bpy.data.cameras.new('Sill')
cam = bpy.data.objects.new('Sill',camera)
scene.collection.objects.link(cam)
scene.camera = cam
camera.type = 'ORTHO'
camera.ortho_scale = 7.5
elevation = radians(15)
cam.rotation_euler = (pi/2-elevation,0,0)
cam.location = (0,-14,14*sin(elevation)/cos(elevation)+(117-64)*7.5/160/cos(elevation))

def softbox(label, p, color, power, size):
    data = bpy.data.lights.new(label,'AREA')
    data.energy, data.color, data.size = power, color, size
    obj = bpy.data.objects.new(label,data)
    scene.collection.objects.link(obj)
    obj.location = p
    obj.rotation_euler = (V((0,0,2))-obj.location).to_track_quat('-Z','Y').to_euler()

softbox('Key',(4,-4,7.8),(1,.86,.67),631,6)
softbox('Winter rim',(-2,3.1,6),(.70,.81,1),574,5)
softbox('Warm fill',(-4.4,-4.1,3.8),(1,.68,.45),271,4)
softbox('Floor bounce',(0,-2,-1),(1,.65,.42),70,6)
softbox('Eye glint',(6,-1,5),(1,.91,.79),126,1.4)

def material(name, color, roughness=.68):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color,1)
    b.inputs['Roughness'].default_value = roughness
    return m

fur = material('Short ginger coat',(.6,.14,.019),.86)
nt = fur.node_tree
b = nt.nodes.get('Principled BSDF')
b.inputs['Sheen Weight'].default_value = .19
b.inputs['Sheen Tint'].default_value = (.69,.37,.15,1)
b.inputs['Specular IOR Level'].default_value = .18
pigment = nt.nodes.new('ShaderNodeVertexColor')
pigment.layer_name = 'Markings'
nt.links.new(pigment.outputs['Color'],b.inputs['Base Color'])
eye = material('Olive iris',(.315,.326,.039),.17)
ink = material('Sepia liner',(.024,.007,.003))
pupil = material('Dark pupil',(.005,.007,.002),.12)
rose = material('Rose leather',(.395,.083,.055),.3)
shell = material('Ear velvet',(.57,.168,.091))
cream = material('Whiskers',(.91,.74,.57))
glint = material('Window in the eyes',(1,.94,.81))
glint.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1,.97,.94,1)
glint.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.3
up = V((0,0,1))
across = V((0,1,0))
tau = 2*pi

def object_mesh(name, vs, fs, m):
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs)
    me.update()
    if m:
        me.materials.append(m)
    ob = bpy.data.objects.new(name,me)
    scene.collection.objects.link(ob)
    for f in me.polygons:
        f.use_smooth = True
    return ob

class Skin:
    """Connected anatomical volumes, fused into one smooth skin per pose."""
    def __init__(self):
        self.vs = []
        self.fs = []
    def section(self, rings):
        n, start = len(rings[0]), len(self.vs)
        self.vs.extend(p for row in rings for p in row)
        self.fs.append(tuple(start+j for j in reversed(range(n))))
        for i in range(len(rings)-1):
            for j in range(n):
                a = start+i*n+j
                b = start+i*n+(j+1)%n
                self.fs.append((a,b,b+n,a+n))
        self.fs.append(tuple(range(len(self.vs)-n,len(self.vs))))
    def loft(self, profile, n=16):
        rows = []
        for i,(p,w,h) in enumerate(profile):
            f = (profile[min(len(profile)-1,i+1)][0]-profile[max(0,i-1)][0]).normalized()
            vertical = f.cross(across).normalized()
            lateral = vertical.cross(f)
            rows.append([p+lateral*(w*cos(tau*j/n))+vertical*(h*sin(tau*j/n)) for j in range(n)])
        self.section(rows)
    def ellipsoid(self,p,d,yaw=0,pitch=0,n=18):
        forward = V((cos(yaw)*cos(pitch),sin(yaw)*cos(pitch),sin(pitch)))
        side = V((-sin(yaw),cos(yaw),0))
        normal = forward.cross(side)
        rows = []
        for i in range(n//2+1):
            v = pi*(.001+.998*(i/(n//2))-.5)
            rows.append([p + forward*(d[0]*cos(v)*cos(tau*j/n))
                         + side*(d[1]*cos(v)*sin(tau*j/n)) + normal*(d[2]*sin(v))
                         for j in range(n)])
        self.section(rows)
    def make(self,name,m):
        return object_mesh(name,self.vs,self.fs,m)

def bead(name,p,d,m,yaw=0,pitch=0):
    shape = Skin()
    shape.ellipsoid(p,d,yaw,pitch)
    return shape.make(name,m)

def stroke(name, controls, m):
    shape = Skin()
    shape.loft([(p,r,r) for p,r in controls],7)
    return shape.make(name,m)

def knee(a,b,upper,lower,direction):
    """Two-link IK. Elbows point back, knees forward."""
    axis=b-a
    dist=axis.length
    y=(upper**2-lower**2+dist**2)/(2*dist)
    offset=sqrt(max(0,upper**2-y*y))
    return a+axis.normalized()*y+axis.cross(across).normalized()*(direction*offset)

def stride(p):
    # A supporting paw travels left exactly as fast as the body travels
    # right. The swing phase rejoins this line with continuous velocity.
    stance=.575
    t=max(0,(p-stance)/(1-stance))
    return 5*(stance*.5-p+t*t*(3-2*t)), t, sin(pi*t)

def leg(body,side,front,p):
    x,t,swing = stride(p)
    sign=1 if front else -1
    angular=tau*(p-.2875)
    offset=sign*1.254 + x
    y=side*((.33 if front else .391)-.084*swing)
    lift=(.39 if front else .34)*swing
    curl=.96*max(0,sin(tau*t)) + .49*max(0,sin(pi*(p-.44)/.27))*(.44<p<.71)
    foot=V((offset,y,.127+lift+.054*curl))
    toe=V((cos(curl),0,-sin(curl)))
    body.ellipsoid(foot,(.245,.165,.128),pitch=-curl)
    for j in (-1,0,1):
        body.ellipsoid(foot+toe*(.118-.022*abs(j))+across*(j*.079)-up*.019,
                       (.142,.087,.104),pitch=-curl)
    root=V((sign*1.275-.25*sin(angular),y*1.03,2.066-.058*cos(angular)+(0 if front else .074)))
    if front:
        carpus=foot+V((-.19+.122*sin(pi*t),0,.224+.169*curl))
        elbow=knee(root,carpus,.94,1.144,-1)
        body.ellipsoid(root,(.378,.279,.483),pitch=.41)
        body.ellipsoid(elbow,(.226,.191,.238))
        body.loft([(root+up*.252,.166,.23),(root,.257,.324),
                   (root.lerp(elbow,.53),.234,.279),(elbow,.169,.19),
                   (elbow.lerp(carpus,.5),.14,.152),(carpus,.127,.146),
                   (foot,.133,.119),(foot+toe*.161,.085,.084)])
    else:
        hock=foot+V((-.343+.153*sin(angular)-.153*swing,0,.711+.071*cos(angular)+.084*curl))
        stifle=knee(root,hock,1.074,1.046,1)
        body.ellipsoid(root,(.493,.315,.462))
        body.ellipsoid(root.lerp(stifle,.55),(.356,.283,.469),pitch=.74)
        body.ellipsoid(stifle,(.265,.198,.226))
        body.ellipsoid(hock,(.16,.132,.139))
        body.loft([(root+up*.216,.181,.372),(root,.285,.438),
                   (root.lerp(stifle,.53),.274,.371),(stifle,.163,.184),
                   (stifle.lerp(hock,.58),.156,.196),(hock,.137,.138),
                   (hock.lerp(foot,.63),.124,.125),(foot,.138,.146),(foot+toe*.142,.11,.11)])
    return foot

def coat(ob,head,yaw,feet,bob,tip_sway):
    """Fur pigments are anchored to the face, body, tail and moving paws."""
    me=ob.data
    v=np.empty(len(me.vertices)*3,dtype=np.float32)
    me.vertices.foreach_get('co',v)
    x,y,z=v.reshape((-1,3)).T
    def edge(a,b,t):
        t=np.clip((t-a)/(b-a),0,1)
        return t*t*(3-2*t)
    def paint(c,factor):
        rgb[:] += (np.array(c)-rgb)*np.asarray(factor)[:,None]
    rgb=np.empty((len(x),3),dtype=np.float32)
    rgb[:]=(.568,.146,.016)
    white=(.955,.823,.638)
    stripe=(.184,.032,.007)
    tick=.013*np.sin(x*39+z*68)*np.cos(87*y)+.025*np.sin(16*z+11*y)
    # Ginger fades into a milk-white belly and bib. The side stripes taper
    # toward the belly, with a darker saddle along the ridge of the spine.
    h=z-bob
    tail=edge(1.908,2.083,-x)*edge(1.89,2.46,h)
    leg_mask=1-edge(.56,1.48,h)
    paint((.883,.316,.055),edge(2.52,1.3,h)*.67)
    belly=edge(1.749,1.449,h+tick)*(1-edge(.638,1.015,abs(x)))*edge(1.168,1.335,h)
    paint(white,belly*edge(.449,.19,abs(y))*.89)
    paint((.372,.084,.014),edge(2.41,2.76,h+tick)*.53*(1-tail))
    wave=x-.176*np.sin(3.8*h+.78*x)-.122*h+tick*.73
    tiger=np.cos(13.22*wave)
    paint(stripe,edge(.35,.78,tiger)*edge(1.47+.15*np.sin(8*x),2.31,h)*.93*(1-tail))
    # Rings wrap each lower leg, meeting short white socks.
    for foot in feet:
        near=edge(.915,.495,abs(x-foot.x))*edge(-.008,.123,np.sign(foot.y)*y)
        rings=edge(.44,.91,np.sin(18.1*(z-foot.z)+2.51*x))*leg_mask
        paint(stripe,.51*near*rings)
        paint(white,near*edge(.289,.215,z-foot.z+tick))
    bib=edge(1.316,1.698,x+tick-.695*(z-1.536))*edge(2.64,2.122,z)*edge(1.665,1.968,z)*edge(.487,.298,abs(y))
    paint(white,bib)
    # Head coordinates follow the tabby's small glance toward the room.
    u=(x-head.x)*cos(yaw)+(y-head.y)*sin(yaw)
    v=-(x-head.x)*sin(yaw)+(y-head.y)*cos(yaw)
    w=z-head.z
    face=edge(-.415,-.1,u)*edge(-.655,-.388,w)
    paint((.692,.195,.025),face)
    blaze=edge(.077,.034,abs(v)+.145*w+tick)*edge(.495,.219,w)
    chin=edge(-.106,-.194,w-.255*(u-.461)+tick)*edge(.065,.411,u)
    paint(white,face*np.maximum(blaze,chin))
    cheek=edge(.51,.91,np.cos(31*(w-.27*u+.028*np.sin(8*u))+tick))*edge(.39,.169,u)
    crown=edge(.26,.84,np.cos(33*v+.52*np.sin(11*u)))*edge(.17,.351,w)
    paint(stripe,face*np.maximum(cheek*.86,crown*.91))
    paint((.86,.247,.031),tail)
    rings=z+.19*np.sin(3*z)*tip_sway+.12*abs(x+2.61)+.19*y
    paint(stripe,tail*edge(.09,.56,np.cos(rings*13.21))*.94)
    paint(white,tail*edge(4.671,4.835,z)*edge(-2.624,-2.422,x-.113*tip_sway))
    # Cool reflected shadows keep the two sides of the gait legible
    # at shelf scale, even as the legs cross one another.
    rgb*=np.clip(1+tick*3.5,.84,1.15)[:,None]
    rgb*=(1-.45*edge(.061,.314,y)*edge(1.61,.941,z))[:,None]
    c=me.color_attributes.new(name='Markings',type='FLOAT_COLOR',domain='POINT')
    c.data.foreach_set('color',np.column_stack((rgb,np.ones_like(z))).ravel())

def cat(p):
    body=Skin()
    bob=.042*sin(tau*(p*2+.14))
    sway=sin(tau*p)
    # Central back, tucked waist, deep rib cage and throat.
    body.loft([(V((x,.041*sway*x,z+bob)),w,h) for x,z,w,h in [
        (-2.023,2.125,.12,.113),(-1.89,2.084,.381,.386),
        (-1.594,2.049,.578,.583),(-1.26,2.038,.621,.654),
        (-.932,2.011,.567,.597),(-.481,1.978,.526,.556),
        (.139,1.912,.566,.645),(.604,1.90,.613,.683),
        (1.0,1.919,.577,.664),(1.396,2.032,.467,.542),
        (1.682,2.232,.458,.481),(1.921,2.372,.425,.46),
        (2.146,2.404,.21,.331)]],24)
    feet=[]
    for side in (-1,1):
        feet.append(leg(body,side,True,(p+(.5 if side>0 else 0))%1))
        feet.append(leg(body,side,False,(p+.216+(.5 if side>0 else 0))%1))
    # An alert tail with a loose curl at the end. The motion lags toward
    # the tip rather than rotating the entire tail rigidly.
    controls=[]
    for i,(x,z,r) in enumerate([(-1.66,2.13,.196),(-1.983,2.259,.19),
        (-2.27,2.56,.186),(-2.445,2.976,.187),(-2.495,3.36,.179),
        (-2.48,3.79,.182),(-2.59,4.265,.164),(-2.74,4.704,.161),
        (-2.727,4.98,.154),(-2.589,5.16,.147),(-2.401,5.246,.141),
        (-2.222,5.23,.133),(-2.102,5.133,.137),(-2.076,5.041,.103),
        (-2.069,4.982,.037)]):
        t=i/14
        controls.append((V((x+.13*sway*t,.27*t*sin(tau*p-1.41*t),z+bob+.065*t*cos(tau*p))),r,r))
    body.loft(controls)
    yaw=-.344+.055*sin(tau*p+.144)
    head=V((2.077+.035*sin(2*tau*p),-.061+.044*sway,2.448+.049*cos(tau*(p*2+.338))))
    forward=V((cos(yaw),sin(yaw),0))
    side=V((-sin(yaw),cos(yaw),0))
    def at(x,y,z):
        return head+forward*x+side*y+up*z
    body.ellipsoid(head,(.591,.602,.568),yaw=yaw,n=26)
    body.ellipsoid(at(.176,0,-.146),(.46,.545,.365),yaw=yaw)
    body.ellipsoid(at(.465,0,-.263),(.267,.272,.169),yaw=yaw)
    for s in (-1,1):
        body.ellipsoid(at(.536,s*.144,-.164),(.235,.185,.172),yaw=yaw)
        # The two corners of each ear taper into a rounded point. Keep its
        # silhouette open even when the head is seen from almost side-on.
        rows=[]
        for i in range(11):
            t=i/10
            direction=.685*s
            middle=at(-.11-.17*t-.024*s,s*(.302+.199*t),.252+.635*t)
            rows.append([middle+V((cos(direction),sin(direction),0))*(.173*(1-.811*t)*cos(tau*j/14))
                        +V((-sin(direction),cos(direction),0))*(.298*(1-.889*t)*sin(tau*j/14))
                        for j in range(14)])
        body.section(rows)
    ob=body.make('Ginger',fur)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    ob.data.remesh_voxel_size=.042 if draft else .029
    bpy.ops.object.voxel_remesh()
    soften=ob.modifiers.new('Rounded contours','SMOOTH')
    soften.factor=.912
    soften.iterations=5 if draft else 8
    bpy.ops.object.modifier_apply(modifier=soften.name)
    for f in ob.data.polygons:
        f.use_smooth=True
    coat(ob,head,yaw,feet,bob,sway)
    for s in (-1,1):
        a=yaw+s*.67
        out=V((cos(a),sin(a),.076))
        p=at(.462,s*.338,.078)
        if s<0:
            bead('Lashes',p,(.067,.147,.131),ink,a)
            bead('Eye',p+out*.015,(.075,.127,.111),eye,a)
            bead('Pupil',p+out*.048,(.064,.083,.097),pupil,a)
            bead('Catchlight',p+out*.099+up*.051+side*.018,(.029,.029,.029),glint)
            bead('Brow',p+up*.164,(.049,.096,.025),ink,a,.19)
        # The lining is inset against the inside of the ear.
        bead('Ear',at(-.086-.006*s,s*.355,.516),(.046,.121,.202),shell,.685*s,.419)
        for j in (-1,0,1):
            p=at(.678,s*.194,-.209+.057*j)
            stroke('Whiskers',[(p,.009),(p+forward*.064+side*(s*.23)+up*(j*.021),.008),
                               (p+forward*.031+side*(s*.58)+up*(j*.096-.081),.002)],cream)
        stroke('Mouth',[(at(.774,0,-.172),.018),(at(.734,s*.091,-.243),.023),
                         (at(.679,s*.211,-.261),.009)],ink)
    bead('Nose outline',at(.727,0,-.085),(.092,.116,.075),ink,yaw)
    bead('Nose leather',at(.754,0,-.077),(.079,.098,.062),rose,yaw)
    bead('Nostril',at(.804,-.067,-.078),(.021,.028,.014),ink,yaw)

def render():
    with tempfile.TemporaryDirectory() as tmp:
        paths=[]
        for i in range(16):
            cat(i/16)
            path=str(Path(tmp)/f'cat-{i:02}.png')
            scene.render.filepath=path
            bpy.ops.render.render(write_still=True)
            paths.append(path)
            for ob in list(scene.objects):
                if ob.type=='MESH':
                    me=ob.data
                    bpy.data.objects.remove(ob,do_unlink=True)
                    bpy.data.meshes.remove(me)
        grid=str(Path(tmp)/'walk.png')
        subprocess.run(['montage',*paths,'-tile','4x4','-geometry','+0+0',
                        '-background','none',grid],check=True)
        subprocess.run(['convert',grid,'-resize','640x512','-define','webp:lossless=true',args[0]],check=True)

render()
