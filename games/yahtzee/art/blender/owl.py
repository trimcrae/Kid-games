"""Flight study of a barn owl, seen 10 degrees from below.

Blender 4.5 Cycles and Pillow:
    blender -b -P owl.py -- ../rooms/owl.webp

Each of the 16 poses has a 160 x 208 transparent cell, read left to right
and down. The wingbeat loops without a duplicated endpoint. Use a 0.62 s
period, moving right by roughly 1.6 times the cell width per wingbeat.
"""
import bpy
import math
import os
import random
import sys
import tempfile

from math import sin, cos, pi, sqrt, radians
from mathutils import Vector
from PIL import Image


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
V = Vector
X, Y, Z = V((1,0,0)), V((0,1,0)), V((0,0,1))
TAU = 2*pi
width, height = 160, 208
pitch, yaw = radians(10), radians(25)
direction = V((sin(yaw),-cos(yaw),0))
right = V((cos(yaw),sin(yaw),0))
up = sin(pitch)*direction + cos(pitch)*Z
eye = cos(pitch)*direction - sin(pitch)*Z
cell_x, cell_y = 3.68, 3.68*height/width
parts = {}


def plumage(name, code, gloss=.77, shine=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    tint = tuple(((v / 255 + .055)/1.055)**2.4 for v in bytes.fromhex(code))+(1,)
    b.inputs['Base Color'].default_value = tint
    b.inputs['Roughness'].default_value = gloss
    b.inputs['Emission Color'].default_value = tint
    b.inputs['Emission Strength'].default_value = shine
    b.inputs['Specular IOR Level'].default_value = .21 if gloss>.5 else .38
    if gloss>.5:
        b.inputs['Sheen Weight'].default_value = .082
        b.inputs['Sheen Tint'].default_value = tint
    parts[m] = [],[]
    return m



umber = plumage('Umber','68402A')
sable = plumage('Sable','A27B52')
tawny = plumage('Tawny','B58755')
rust = plumage('Ochre ruff','995C2D')
honey = plumage('Honey','BC8658')
sand = plumage('Sand','CCA67D')
buff = plumage('Buff','E4C195')
biscuit = plumage('Biscuit','EDD2A9')
oat = plumage('Cream','F7E4C7')
silk = plumage('Ivory','FFF9E9')
iris = plumage('Umber iris','321D0C',.34)
pupil = plumage('Obsidian','09080A',.19)
glint = plumage('Catchlight','FFFCE1',.12,2)
bill = plumage('Horn','D69C55',.36)
claw = plumage('Talon','493A2A',.31)


def face(material, points):
    v, f = parts[material]
    f.append(tuple(range(len(v), len(v)+len(points))))
    v.extend(points)


def ellipse(m, p, a, b, c, n=16, rows=10):
    v, f = parts[m]
    start = len(v)
    v.append(p-c)
    for j in range(1,rows):
        phi = pi*(j/rows-.5)
        center = p+c*sin(phi)
        for i in range(n):
            theta = i*TAU/n
            v.append(center+cos(phi)*(cos(theta)*a+sin(theta)*b))
    tip = len(v)
    v.append(p+c)
    for i in range(n):
        k, l = start+1+i, start+1+(i+1)%n
        f.extend([(start,l,k),(tip,k+(rows-2)*n,l+(rows-2)*n)])
        for j in range(rows-2):
            u, w = k+n*j,l+n*j
            f.append((u,w,w+n,u+n))


def ball(m, p, r, n=10):
    ellipse(m,p,X*r,Y*r,Z*r,n,max(5,n//2))


def shaft(m, a, b, radius, tip=0):
    axis = (b-a).normalized()
    x = axis.cross(Z if abs(axis.z)<.93 else Y).normalized()
    y = axis.cross(x)
    def offset(i):
        return x*cos(i*TAU/8)+y*sin(i*TAU/8)
    for j in range(8):
        u,w = offset(j),offset(j+1)
        if tip:
            face(m,[a+radius*u,a+radius*w,b+tip*w,b+tip*u])
        else:
            face(m,[a+radius*u,a+radius*w,b])


def facial_disk(p, look, side, crown, rng):
    # The two concave lobes meet in a pale ridge over the bill. The outer
    # ruff feathers turn up around the perimeter, giving a heart-shaped rim.
    def disc(a, r, lift=0):
        u = sin(a)
        v = cos(a)
        width = .552*(.94+.198*v)
        height = .483*v
        if v>.0:
            height -= .148*math.exp(-19*u*u)*v
        else:
            height -= .061*math.exp(-8*u*u)
        depth = .494-.057*r*r+.033*r**10-.084*r**23
        depth += .021*math.exp(-55*(u*r)**2)
        depth -= .036*math.exp(-25*((abs(u*r)-.409)**2+(v*r-.09)**2))
        return p+side*(u*width*r)+crown*(height*r+.061)+look*(depth+lift)

    for j in range(96):
        a = TAU*j/96
        b = a+TAU/96
        for k in range(16):
            r, q = k/16,(k+1)/16
            if not k:
                face(silk,[disc(a,0),disc(b,q),disc(a,q)])
                continue
            mat = silk
            if k==15:
                mat = rng.choice([tawny,rust,umber])
            elif k==14:
                mat = rng.choice([buff,biscuit,silk,oat])
            elif k>=11 and j%4==1:
                mat = oat
            face(mat,[disc(a,r),disc(b,q),disc(a,q)])
            face(mat,[disc(a,r),disc(b,r),disc(b,q)])
        # Feather tips soften the hard edge of the facial disk.
        face(rng.choice([buff,oat,sand]), [disc(a,.949),disc(b,.949),
             disc((a+b)/2,rng.uniform(.978,1.025),.014)])

    for sign in (-1,1):
        a = (look+.154*sign*side).normalized()
        b = crown.cross(a)
        e = p+.452*look+sign*.206*side+.084*crown
        ellipse(biscuit,e-.019*look,.05*a,.176*b,.162*crown,28,14)
        ellipse(umber,e+.003*look,.046*a,.138*b,.145*crown,24,14)
        ellipse(iris,e+.023*look,.057*a,.128*b,.129*crown,24,14)
        ellipse(pupil,e+.041*look,.061*a,.115*b,.119*crown,28,15)
        ball(glint,e+.098*look+.044*crown-.021*side,.024,12)
        ball(glint,e+.095*look-.024*crown+.057*side,.008)
        # Feathery brows sweep toward the heart's notch.
        for k in range(6):
            q = k/6
            tip = e+crown*(.143+.037*q)+side*sign*(.126-.255*q)
            ellipse(silk,tip+.033*look,.017*a,.057*b+.012*crown*sign,.026*crown,10,6)
        for k in range(11):
            a = .41+k*.158
            lo = e+sign*side*sin(a)*.137-crown*cos(a)*.137
            hi = e+sign*side*sin(a)*.193-crown*cos(a)*.192
            face(sand,[lo+.029*look,hi+.025*look,lo+.034*look+.008*side])
    bridge = p+.519*look-.039*crown
    ellipse(honey,bridge,.073*look,.064*side,.124*crown,14,10)
    shaft(bill,bridge+.063*look+.047*crown,bridge+.091*look-.066*crown,.051,.043)
    shaft(bill,bridge+.091*look-.066*crown,bridge+.029*look-.172*crown,.043)


def body(origin, phase):
    rng = random.Random(355)
    forward = (X+.116*Z).normalized()
    dorsal = forward.cross(Y)
    center = origin-.013*X-.042*Z
    ellipse(silk,center,.917*forward,.355*Y,.356*dorsal,36,19)
    ellipse(honey,center-.084*X+.127*Z,.794*forward,.356*Y,.279*dorsal,32,16)
    # The fine dark spotting on the belly is much sparser than the mantle.
    for j in range(104):
        t = rng.uniform(-.79,.68)
        r = sqrt(1-t*t)
        a = rng.uniform(-1.24,.31)
        n = -dorsal*cos(a)+Y*sin(a)
        cross = forward.cross(n)
        pos = center+.917*t*forward+.356*r*n
        if j%4:
            ellipse(rng.choice([silk,oat,silk]),pos,forward*.099,n*.018,cross*.055,8,4)
        else:
            ball(rng.choice([umber,sable]),pos+.014*n,rng.uniform(.011,.022),7)

    for j in range(70):
        # Gold, white and brown flecks and narrow pointed mantle feathers.
        t = rng.uniform(-.757,.57)
        a = rng.uniform(-1.88,-.81)
        n = dorsal*cos(a)+Y*sin(a)
        cross = forward.cross(n)
        r = sqrt(1-t*t)
        pos = center-.084*X+.127*Z+.794*t*forward+.35*r*n
        mat = rng.choice([sand,buff,honey,tawny])
        ellipse(mat,pos,forward*.106,n*.023,cross*.053,9,4)
        ball(rng.choice([silk,umber,oat]),pos+.025*n-forward*.053,.015,6)
    # Feet fold into the ventral plumage, just below the fan of the tail.
    for sign in (-1,1):
        feet = origin-.669*X+.135*sign*Y-.192*Z
        ellipse(oat,feet,.204*X,.088*Y,.094*Z)
        for j in (-1,0,1):
            p = feet+.049*j*Y-.158*X-.016*Z
            ball(sand,p,.029,8)
            shaft(claw,p,p-.084*X+.009*Z,.017)

    # A barn owl stabilizes its gaze while the shoulders move beneath it.
    turn = radians(-47+7*sin(phase-.493))
    tilt = radians(-10+1.5*cos(phase-.343))
    look = cos(tilt)*(cos(turn)*X+sin(turn)*Y)+sin(tilt)*Z
    side = -sin(turn)*X+cos(turn)*Y
    crown = look.cross(side)
    p = origin+.544*X-.079*Y+Z*(.106+.045*cos(phase-.45))
    ellipse(honey,p,.483*look,.493*side,.495*crown,32,20)
    ellipse(tawny,p+.106*look,.412*look,.518*side,.512*crown,32,18)
    ellipse(honey,p+.223*look,.365*look,.544*side,.526*crown,32,18)
    facial_disk(p+.14*look,look,side,crown,rng)
    for j in range(70):
        a = rng.uniform(-1,1)
        b = rng.uniform(-.97,.97)
        if a*a+b*b>=.956:
            continue
        n = look*a+side*b+crown*sqrt(1-a*a-b*b)
        q = p+.223*look+.527*n
        ball(rng.choice([oat,sand,umber]),q,.013,6)


def tail(origin, phase):
    for k in range(-5,6):
        d = k/5
        x = (-X+.483*d*Y+Z*(-.045-.121*sin(phase))).normalized()
        y = x.cross(Z)
        anchor = origin-.528*X-.037*Z+.104*d*Y
        length = 1.141-.238*d*d
        def sample(i,j):
            t = i/21
            s = j/2-1
            half = .092*sqrt(max(.001,1-t**9))
            return anchor+(t*length)*x+s*half*y+Z*(.021*(1-s*s)+.049*d-.054*sin(3.14159*t))
        for i in range(21):
            material = (silk if i==20 else sand if i%5==1 else
                        buff if i%5==2 else oat)
            for j in range(4):
                face(material,[sample(i,j),sample(i+1,j),sample(i+1,j+1),sample(i,j+1)])


def wing(origin,sign,t):
    # Smoothly blend the rotations of humerus, forearm and hand. The hand
    # lags the shoulder on the downstroke and the wrist folds on recovery.
    down = sin(t+.31)
    sweep = sin(t+.93)
    recovery = max(0,-sin(t-.16))
    elbow = radians(4+53*cos(t+.266)+4*cos(2*t-.16))
    wrist = radians(3+49*cos(t-.149)-10*recovery)
    hand = radians(1+52*cos(t-.639)-24*recovery)
    length = 2.327*(1-.137*recovery)
    root = origin+sign*.12*Y+.123*Z
    def point(s,x,h):
        # Differentiable hinge curves keep the contour of the leading edge
        # round as the wing changes direction between upstroke and downstroke.
        fore = .5*((s-.233)+sqrt((s-.233)**2+.0022))
        tip = .5*((s-.576)+sqrt((s-.576)**2+.0017))
        span = length*((s-fore)*cos(elbow)+(fore-tip)*cos(wrist)+tip*cos(hand))
        rise = length*((s-fore)*sin(elbow)+(fore-tip)*sin(wrist)+tip*sin(hand))
        # Flexion at the elbow draws the primaries aft on the return stroke.
        chord = x+.305*sweep*s-.274*recovery*s*s
        twist = (.355*down-.13*recovery)*s*x
        camber = .104*cos((x-.097)*pi)*(1-.63*s)
        rise += h+twist+camber+.063*s*sign*sin(t-.518)
        return root+V((chord,sign*span,rise))

    # Ten long separated primaries. A pale inner web, darker leading web,
    # broken fawn bars and white tips follow the curvature of each shaft.
    def feather(a,b,c,d,halfwidth,layer,idx,kind):
        dx, ds = c-a, (d-b)*2.327
        norm = math.hypot(dx,ds)
        n,m = (24,4) if kind<2 else (9,4)
        prev = []
        for j in range(n+1):
            f = j/n
            shape = ((1-.23*f**4)*sqrt(max(.004,1-f**22)) if kind==0
                     else sqrt(max(.012,1-f**14)))
            w = halfwidth*(.817+.472*sin(pi*f*.693))*shape
            row = []
            for k in range(m+1):
                v = k*2/m-1
                x = a+(c-a)*f+w*v*ds/norm
                s = b+(d-b)*f-w*v*dx/(norm*2.327)
                x += .074*sin(pi*f)*(kind==0)
                ridge = .015*(1-v*v)+.005*v+.009*(1-f)
                h = layer+ridge+.093*down*s*f**2-.019*s*f
                row.append(point(s,x,h))
            if j:
                for k in range(m):
                    if kind==0:
                        material = oat if k<2 else biscuit
                        if k==3:
                            material = buff
                        if j>=n-4:
                            material = sand if k<3 else sable
                        if j==n-1:
                            material = buff
                        if j==n:
                            material = silk
                        if (j+(idx%2)+int(k==0))%7==3 and j<n-4 and k:
                            material = sand if k<3 else sable
                    elif kind==1:
                        material = oat if j>6 else silk
                        if j in (8,14,20) and k in (2,3):
                            material = biscuit
                        if j>=n-1:
                            material = silk if k!=3 else sand
                    else:
                        material = (honey,buff,sand,biscuit)[idx%4]
                        if j==n:
                            material = silk if idx%3 else buff
                        if j==n-2 and k in (1,2) and idx%3:
                            material = umber
                    face(material,[prev[k],row[k],row[k+1],prev[k+1]])
                if kind==2 and j==n-2 and idx%3:
                    spot = row[2]+Z*.017
                    ball(umber,spot,.022,6)
                    ball(oat,spot+Z*.016,.013,6)
            prev = row

    # A continuous rounded shoulder and wrist supports the separated fan.
    curve = []
    for i in range(27):
        f = .733*i/26
        x = .263+.189*sin(f*pi*1.173)
        curve.append(point(f,x,.018))
        if i:
            last=f-.733/26
            face(biscuit,[curve[i-1],curve[i],point(f,x-.236,.025),
                          point(last,x-.236,.025)])
    for i in range(26):
        r=.083*(1-i/27)
        shaft(biscuit,curve[i],curve[i+1],r,r*.97)

    tips=[(.312,.842),(.24,.924),(.107,.987),(-.052,1.018),(-.215,1.005),
          (-.372,.978),(-.503,.93),(-.624,.86),(-.71,.788),(-.75,.72),(-.792,.654)]
    for j,(x,s) in enumerate(tips):
        q=j/(len(tips)-1)
        feather(.443-.343*q,.508-.095*q,x,s,
                .12-.021*q,.002*j,j,0)
    for j in range(14):
        q=j/13
        feather(.381-.156*q,.475-.454*q,-.768+.163*q-.123*sin(q*pi),
                .647-.623*q,.106,.01+j*.001,j,1)
    # Successive tiers of upper coverts taper toward the wingtip.
    for k in range(3):
        for j in range(17):
            q = j/16
            s = .013+q*(.624-.033*k)
            x = .254+.203*sin(s*pi*1.18)-.035*k
            feather(x,s,x-.732+.193*k+.211*q*q,
                    s+.148-.042*k,.092,.037+k*.015,j+k,2)


for frame in range(16):
    phase=frame*TAU/16
    col,row=frame%4,frame//4
    center=right*(cell_x*(col-1.5))+up*(cell_y*(1.5-row))
    origin=center+.143*X-Z*(.069+.082*cos(phase-.351))
    body(origin,phase)
    tail(origin,phase)
    for sign in (-1,1):
        wing(origin,sign,phase)

for material,(vertices,faces) in parts.items():
    data=bpy.data.meshes.new(material.name)
    data.from_pydata(vertices,[],faces)
    data.materials.append(material)
    data.polygons.foreach_set('use_smooth',[True]*len(faces))
    data.update()
    obj=bpy.data.objects.new(material.name,data)
    scene.collection.objects.link(obj)


def sun(label, pose, energy, tint, softness):
    data=bpy.data.lights.new(label,'SUN')
    data.energy=energy
    data.color=tint
    data.angle=radians(softness)
    obj=bpy.data.objects.new(label,data)
    obj.rotation_euler=(-V(pose)).to_track_quat('-Z','Y').to_euler()
    scene.collection.objects.link(obj)


sun('Moon edge',(-.51,1,.66),4.35,(.55,.745,1),12)
sun('Candlelight',(.41,-.6,-1),2.04,(1,.665,.335),25)
sun('Warm soft key',(.51,-1,.621),2.583,(1,.927,.813),20)
camera=bpy.data.cameras.new('Flight')
camera.type='ORTHO'
camera.ortho_scale=4*cell_y
obj=bpy.data.objects.new('Flight',camera)
obj.location=eye*33
obj.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
scene.collection.objects.link(obj)
scene.camera=obj
scene.world=bpy.data.worlds.new('Dusk')
scene.world.color=(.266,.336,.445)
scene.render.engine='CYCLES'
scene.render.threads_mode='FIXED'
scene.render.threads=2
scene.cycles.samples=12
scene.cycles.max_bounces=1
scene.cycles.use_denoising=False
scene.render.resolution_x=width*4
scene.render.resolution_y=height*4
scene.render.resolution_percentage=200
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.file_format='PNG'
scene.render.film_transparent=True

destination=sys.argv[sys.argv.index('--')+1]
with tempfile.TemporaryDirectory() as temp:
    scene.render.filepath=os.path.join(temp,'sheet.png')
    bpy.ops.render.render(write_still=True)
    with Image.open(scene.render.filepath) as supersampled:
        # Oversample the contour to retain feather tips in the final atlas.
        sheet=supersampled.resize((width*4,height*4), Image.Resampling.LANCZOS)
        for i in range(16):
            x,y=i%4*width,i//4*height
            box=sheet.crop((x,y,x+width,y+height)).getbbox()
            if not box or min(box[0],box[1],width-box[2],height-box[3])<4:
                raise ValueError(f'Insufficient padding in frame {i}: {box}')
        sheet.save(destination,'WEBP',quality=95,method=6)
