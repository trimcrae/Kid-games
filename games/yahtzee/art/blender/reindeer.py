"""Antlered winter reindeer, sixteen unique phases of an airborne bound.

Blender 4.5 with ImageMagick:
    blender -b -t 1 -P reindeer.py -- ../rooms/reindeer.webp
Use --draft for a proof. Rows run left to right. One cell measures
192 by 160, with the near trace ring anchored at (96, 89).
"""
from math import cos, sin, pi, radians
import bpy
from mathutils import Vector as V, Euler
import os
import subprocess
import sys
import tempfile

bpy.ops.wm.read_factory_settings(use_empty=True)
args = sys.argv[sys.argv.index('--')+1:]
draft = '--draft' in args
scene = bpy.context.scene
X, Y, Z = V((1,0,0)), V((0,1,0)), V((0,0,1))
tau = pi*2
meshes = {}

def shade(name, rgb, rough=.68, sheen=.12, metal=0, emission=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    col = tuple(((v/255+.055)/1.055)**2.4 for v in bytes.fromhex(rgb))+(1,)
    b.inputs['Base Color'].default_value = col
    b.inputs['Sheen Tint'].default_value = col
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Emission Color'].default_value = col
    b.inputs['Emission Strength'].default_value = emission
    meshes[m] = ([],[])
    return m

back = shade('Russet','915131')
fur = shade('Chestnut','AF673C')
flank = shade('Caramel','BE8558')
cream = shade('Silver buff','F9E0B1',.79,.33)
white = shade('Winter white','FFF2D2')
dark = shade('Dark guard hairs','59301D')
antler = shade('Antler','D0A375',.63,.12,0,.08)
nose = shade('Nose leather','281724',.38,.03)
eye = shade('Eye','180F0F',.12,0)
shell = shade('Hoof','372425',.39,.07)
gold = shade('Bell brass','FFC34D',.25,.04,.72,.37)
red = shade('Merlot hide','92142A',.46,.1)
piping = shade('Velvet','E52336',.58,.24)
star = shade('Pinlight','FFDF89',.25,0,0,3.5)

def loft(m, rows):
    vs,fs = meshes[m]
    n = len(rows[0])
    start = len(vs)
    vs.extend(v for ring in rows for v in ring)
    fs.append(tuple(range(start+n-1,start-1,-1)))
    for j in range(len(rows)-1):
        k = start+j*n
        for i in range(n):
            a,b = k+i,k+(i+1)%n
            fs.append((a,b,b+n,a+n))
    fs.append(tuple(range(len(vs)-n,len(vs))))

def ring(center,x,y,n=14):
    return [center+x*cos(tau*i/n)+y*sin(tau*i/n) for i in range(n)]

def ell(m,p,rx,ry,rz,rot=None,n=14):
    x,y,z = (rot@X, rot@Y, rot@Z) if rot else (X,Y,Z)
    loft(m,[ring(p+z*(sin(q)*rz),x*(rx*cos(q)),y*(ry*cos(q)),n)
        for q in (pi*i/10 for i in range(-5,6))])

def tube(m, pts, widths, n=10):
    rows=[]
    for i,p in enumerate(pts):
        tangent=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        x=(Y if abs(tangent.y)<.934 else X).cross(tangent).normalized()
        y=tangent.cross(x)
        w=widths[i] if isinstance(widths,(tuple,list)) else widths
        rows.append(ring(p,w*x,w*y,n))
    loft(m,rows)

def form(m,a,b,radii):
    tube(m,[a.lerp(b,u) for u,r in radii],[r for u,r in radii],16)

def rotate(angle):
    return Euler((0,radians(angle),0)).to_matrix()

def angles(keys,t):
    # Smooth periodic cubic interpolation through anatomical pose keys.
    p=(t%1)*len(keys)
    k=int(p)
    f=p-k
    out=[]
    for a,b,c,d in zip(*(keys[(k+j)%len(keys)] for j in (-1,0,1,2))):
        out.append(radians(b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))))
    return out

# Angles measured forward from the downward vertical: proximal segment,
# distal segment, cannon, pastern. The two sides are separated in time.
fore=[(26,86,72,57),(29,68,44,28),(12,30,3,-7),(-18,7,-32,-52),
      (-30,24,-71,-98),(-13,66,-72,-109),(8,90,-32,-69),(18,94,36,17)]
hind=[(-38,-83,-61,-58),(-23,-80,-54,-66),(21,-70,-30,-70),(62,-56,24,-32),
      (80,-34,58,-11),(58,-40,46,15),(28,-46,4,-10),(-14,-68,-40,-45)]

def deer(phase):
    wave=phase*tau
    tilt=rotate(-3.2*cos(wave+.69)-1.6)
    def at(x,y,z): return tilt@V((x,y,z))
    # Smooth haunches and a deep chest. The belly line rises toward the flank.
    rows=[(-.857,.11,.04,.051),(-.794,.089,.146,.187),(-.684,.066,.206,.238),
        (-.548,.076,.235,.278),(-.42,.078,.214,.252),(-.27,.072,.224,.238),
        (-.113,.043,.253,.263),(.055,.024,.269,.287),(.235,.049,.265,.308),
        (.401,.07,.247,.321),(.518,.083,.22,.285),(.614,.101,.166,.211),
        (.675,.123,.064,.11)]
    loft(back,[ring(at(x,0,z),tilt@(w*Y),tilt@(h*Z),26) for x,z,w,h in rows])
    ell(flank,at(-.069,0,-.066),.49,.249,.193,tilt,24)
    ell(cream,at(-.065,0,-.124),.463,.216,.146,tilt,22)
    ell(cream,at(-.763,0,.075),.112,.181,.198,tilt)
    # Short white flag flicks up independently from the spine.
    tail=at(-.789,0,.168)
    tip=tail+at(-.191-.018*sin(wave),0,.117+.059*sin(wave-.6))
    form(cream,tail,tip,[(0,.046),(.34,.079),(.63,.076),(.8,.056),(1,.011)])
    form(fur,tail+.023*Z,tip+.02*Z,[(0,.041),(.46,.058),(.76,.042),(1,.006)])

    for s in (1,-1):
        for front in (False,True):
            timing=(.053 if front else -.055)*s
            q=angles(fore if front else hind,phase+timing)
            # Offset the leading pair at full stretch so the hooves read
            # separately even at distance. Relax into the recovery phase.
            extension=(.5+.5*cos(wave))**3
            for j in range(1,4):
                q[j] -= s*radians(8.5)*extension
            root=at(.477,s*.127,-.012) if front else at(-.576,s*.113,.088)
            lengths=(.302,.355,.288,.113) if front else (.331,.396,.325,.11)
            def advance(p,i):
                return p+at(sin(q[i])*lengths[i],s*(.027 if i==0 else .007),-cos(q[i])*lengths[i])
            joint=advance(root,0)
            hock=advance(joint,1)
            pastern=advance(hock,2)
            toe=advance(pastern,3)
            tone=fur if s<0 else back
            if front:
                ell(tone,root+at(-.031,0,.104),.164,.122,.231,tilt,18)
                form(tone,root,joint,[(-.204,.118),(.21,.121),(.66,.088),(.95,.065),(1,.06)])
            else:
                ell(tone,root,.194,.138,.227,tilt,18)
                form(tone,root,joint,[(-.15,.129),(.12,.158),(.5,.129),(.84,.098),(1,.076)])
            ell(tone,joint,.068 if front else .086,.071,.071,tilt)
            form(tone,joint,hock,[(0,.063 if front else .077),(.22,.069 if front else .084),
                 (.41,.061 if front else .066),(.73,.044),(1,.039)])
            ell(dark,hock,.05,.045,.049,tilt)
            form(dark,hock,pastern,[(0,.043),(.2,.036),(.64,.031),(.94,.04),(1,.042)])
            form(cream,hock,pastern,[(.63,.034),(.713,.037),(.916,.041),(.95,.04)])
            ell(dark,pastern,.042,.044,.051,tilt)
            form(back,pastern,toe,[(0,.035),(.45,.038),(.87,.049),(1,.043)])
            # Cloven hoof with a pair of offset toes.
            for delta in (-1,1):
                hoof=toe+.021*delta*Y
                form(shell,hoof.lerp(pastern,.43),hoof+.017*(toe-pastern).normalized(),
                     [(0,.029),(.267,.039),(.77,.042),(1,.03)])

    # Natural, full winter ruff between the brisket and jaw.
    head=at(.911+.018*sin(wave),0,.732+.036*cos(wave-.42))
    neck=at(.428,0,.138)
    form(fur,neck,head,[(-.078,.225),(.125,.238),(.432,.192),(.77,.139),(1,.117)])
    brisket=at(.501,0,.028)
    chin=head+at(.063,0,-.094)
    form(cream,brisket,chin,[(-.125,.107),(.057,.182),(.328,.191),(.706,.15),(1,.087)])
    for k in range(14):
        f=k/14
        p=brisket.lerp(chin,.092+.778*f)+at(.121-.034*f,-.044+.079*sin(k*2.38),.015)
        form(white if k%3==0 else cream,p,p+at(.016,.014*sin(k),-.115-.026*sin(wave+k)),
             [(0,.067),(.49,.05),(1,.001)])

    # Burgundy surcingle and traces meet at the brass ring, the local origin.
    for x,h,r,m in [(-.086,.172,.278,red),(-.081,.016,.284,gold),(.067,.017,.284,gold)]:
        loft(m,[ring(at(x+t,0,.037),Y*r,tilt@(Z*(r+.034)),36) for t in (0,h)])
    collar=neck.lerp(head,.506)
    axis=(head-neck).normalized()
    for u,v,r,m in [(-.075,.081,.212,red),(-.077,-.056,.22,gold),(.064,.081,.22,gold),
                      (-.038,.049,.218,piping)]:
        form(m,collar+u*axis,collar+v*axis,[(0,r),(1,r)])
    for s in (1,-1):
        buckle=at(0,.297*s,0)
        pts=[at(-.695,s*.236,.129),at(-.332,s*.243,.074),buckle,
             at(.279,s*.259,.092),at(.507,s*.248,.229),collar+s*.2*Y]
        tube(red,pts,.036)
        tube(gold,[p+.029*Z for p in pts],.009)
        tube(piping,[p+.012*s*Y for p in pts],.021)
        ell(red,buckle,.076,.02,.076)
        tube(gold,[buckle+at(.058*sin(i*pi/12),.023*s,.058*cos(i*pi/12))
                   for i in range(25)],.015)
        for p in (pts[1],pts[3],pts[4],pts[5]):
            ell(gold,p+s*.039*Y,.035,.028,.036)
            ell(star,p+s*.059*Y+.014*Z,.012,.007,.011)
    bell=collar+axis.cross(Y)*(-.233)-Z*.052
    ell(gold,bell,.064,.063,.069)
    ell(star,bell+V((.021,-.056,.021)),.02,.012,.018)
    ell(dark,bell+V((0,-.056,-.027)),.032,.008,.008)

    # The muzzle nods against the neck. Brows, ears and the branching beams
    # rotate with the skull throughout the cycle.
    skull=tilt@rotate(15+4*sin(wave-.46))
    def face(x,y,z): return head+skull@V((x,y,z))
    ell(fur,head,.188,.133,.155,skull,22)
    loft(fur,[ring(face(x,0,h),Y*w,skull@(Z*r),18)
        for x,h,w,r in [(.043,-.003,.121,.116),(.173,-.012,.093,.096),
        (.297,-.02,.078,.076),(.359,-.016,.076,.068),(.386,-.008,.06,.047)]])
    ell(cream,face(.22,0,-.079),.154,.073,.051,skull)
    ell(nose,face(.371,0,.009),.066,.081,.055,skull)
    for s in (1,-1):
        ell(cream,face(.084,.112*s,.012),.073,.022,.043,skull)
        ell(eye,face(.095,.126*s,.027),.031,.019,.028,skull)
        ell(star,face(.105,.142*s,.037),.009,.007,.009,skull)
        tube(nose,[face(.224,.073*s,-.076),face(.286,.077*s,-.069),
                   face(.369,.058*s,-.059)],.007)
        ear=face(-.073,.097*s,.077)
        ear_tip=face(-.298,.236*s,.142+.036*sin(wave+s*.46))
        form(fur,ear,ear_tip,[(0,.028),(.37,.068),(.61,.063),(.87,.029),(1,.004)])
        form(cream,ear+.032*s*Y,ear_tip,[(0,.009),(.41,.053),(.77,.023),(1,.001)])
        # Sweep back from the brow before curving forward into the crown.
        def beam(x,y,z): return head+tilt@V((x+.04*s*z,s*y,z))
        offset=(s+1)*.052
        shaft=[beam(-.019,.066,.117),beam(-.061,.107,.217),
               beam(-.209,.154,.301),beam(-.418-offset,.232,.381),
               beam(-.487-offset,.288,.553),beam(-.434-offset,.298,.693),
               beam(-.344-offset,.319,.793)]
        tube(antler,shaft,[.045,.042,.039,.04,.033,.024,.004],12)
        branches=[(1,[beam(.062,.151,.253),beam(.175,.171,.322),beam(.191,.17,.416)]),
                  (2,[beam(-.234,.167,.46),beam(-.182,.18,.565)]),
                  (3,[beam(-.311-offset,.26,.521),beam(-.21-offset,.261,.629)]),
                  (4,[beam(-.61-offset,.302,.625),beam(-.68-offset,.326,.753)]),
                  (5,[beam(-.501-offset,.322,.793),beam(-.465-offset,.36,.876)])]
        for idx,branch in branches:
            tube(antler,[shaft[idx]]+branch,[.033,.024,.016,.003] if len(branch)==3
                 else [.032,.022,.003])
        tube(antler,[face(.038,.12*s,.134),beam(.136,.121,.168),
                     beam(.215,.147,.232)], [.028,.016,.001])

width,height=192,160
density=50
pitch=radians(-3)
up=V((0,sin(pitch),cos(pitch)))
for i in range(16):
    offsets={m:len(vs) for m,(vs,fs) in meshes.items()}
    deer(i/16)
    shift=(width*(i%4-1.5)*X + (2*height-height*(i//4)-89)*up)/density
    for m,(vs,fs) in meshes.items():
        for k in range(offsets[m],len(vs)):
            vs[k]=vs[k]+shift
for m,(vs,fs) in meshes.items():
    data=bpy.data.meshes.new(m.name)
    data.from_pydata(vs,[],fs)
    data.materials.append(m)
    for poly in data.polygons:
        poly.use_smooth=True
    scene.collection.objects.link(bpy.data.objects.new(m.name,data))

def sun(label,direction,color,power,spread):
    light=bpy.data.lights.new(label,'SUN')
    light.color=color
    light.energy=power
    light.angle=radians(spread)
    obj=bpy.data.objects.new(label,light)
    obj.rotation_euler=(-V(direction)).to_track_quat('-Z','Y').to_euler()
    scene.collection.objects.link(obj)

sun('Moon edge',(-.41,1.34,1.25),(.41,.73,1),8.8,16)
sun('Winter twilight',(1,-1.2,.7),(1,.75,.53),3.21,27)
sun('Snow bounce',(-.33,-1,-.52),(.21,.51,1),.91,35)
scene.world=bpy.data.worlds.new('Night')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.195,.26,.51,1)
camera=bpy.data.cameras.new('Skyline')
camera.type='ORTHO'
camera.ortho_scale=4*width/density
scene.camera=bpy.data.objects.new('Skyline',camera)
scene.camera.location=V((0,-cos(pitch),sin(pitch)))*13
scene.camera.rotation_euler=(pi/2-pitch,0,0)
scene.collection.objects.link(scene.camera)
scene.render.engine='CYCLES'
scene.render.threads_mode='FIXED'
scene.render.threads=1
scene.cycles.samples=2 if draft else 9
scene.cycles.use_denoising=False
scene.cycles.max_bounces=2
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
ss=1 if draft else 2
scene.render.resolution_x=4*width*ss
scene.render.resolution_y=4*height*ss
scene.render.resolution_percentage=100
with tempfile.TemporaryDirectory() as tmp:
    scene.render.filepath=os.path.join(tmp,'gallop.png')
    bpy.ops.render.render(write_still=True)
    subprocess.run(['convert',scene.render.filepath,'-resize',f'{4*width}x{4*height}',
                    '-quality','95','-define','webp:method=6',args[0]],check=True)
