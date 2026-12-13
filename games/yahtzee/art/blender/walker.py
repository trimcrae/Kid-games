"""Original pedestrian. Render 16 walk poses in one orthographic pass.

Blender 4.5, Cycles and ImageMagick:
    blender -b -t 2 -P walker.py -- ../rooms/walker.webp
    blender -b -t 1 -P walker.py -- ../rooms/courier.webp --courier

Each 128 x 176 cell has its ground origin at (64,163) from the top left.
Travel right by 7.5 px per frame (120 px per full stride). There is no
duplicate end frame. The camera looks down ten degrees, along positive Y.
"""
import os
import subprocess
import sys
import tempfile

import bpy
from math import cos, sin, pi, sqrt, radians
from mathutils import Vector, Euler

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
V = Vector
X, Y, Z = V((1,0,0)), V((0,1,0)), V((0,0,1))
CELL_W, CELL_H, BASELINE = 128, 176, 163
DENSITY = 120 / 1.44  # pixels per meter, using one full stride
PITCH = radians(10)
UP = V((0, sin(PITCH), cos(PITCH)))
TAU = 2*pi
materials = {}
courier = '--courier' in sys.argv[sys.argv.index('--')+1:]

def fabric(name, rgb, rough=.62, sheen=.08, metal=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    base = tuple(((v / 255 + .055)/1.055)**2.4 for v in bytes.fromhex(rgb)) + (1,)
    b.inputs['Base Color'].default_value = base
    b.inputs['Roughness'].default_value = rough
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Sheen Tint'].default_value = base
    b.inputs['Metallic'].default_value = metal
    materials[m] = ([], [])
    return m

if courier:
    coat = fabric('Midnight twill','193050',.36,.17,.28)
    coat_edge = fabric('Blue alloy','546582',.23,0,.61)
    denim = fabric('Woven technical shell','142637',.43,.12,.26)
    denim_edge = fabric('Outer piping','3c5265',.38,0,.33)
    dark = fabric('Carbon fiber','0B1223',.34,.04,.37)
    hide = fabric('Heel plates','1E2E47',.23,0,.46)
    tread = fabric('Conductive rubber','15172C',.53,0)
    glove = fabric('Gloves','202942',.42,.06)
    visor = fabric('Mirror glass','070F25',.145,0,.83)

    def luminous(name, rgb, energy):
        m = fabric(name, rgb, .29, 0)
        shader = m.node_tree.nodes['Principled BSDF']
        shader.inputs['Emission Color'].default_value = shader.inputs['Base Color'].default_value
        shader.inputs['Emission Strength'].default_value = energy
        m.cycles.emission_sampling = 'NONE'
        return m
    cyan = luminous('Azure light guide','00D6FF',5.8)
    violet = luminous('Orchid light guide','E83AEC',3.6)
    suede = cyan
else:
    coat = fabric('Petrol waxed cotton','24617A',.49,.12)
    coat_edge = fabric('Yoke and cuffs','16394B',.57,.13)
    coat_seam = fabric('Quilting','123040',.77,.12)
    denim = fabric('Indigo','293A51')
    denim_edge = fabric('Outseam','18293D')
    wool = fabric('Vermilion knit','BD4226',.94,.32)
    rib = fabric('Ribbing','913420',.9,.25)
    scarf = fabric('Saffron wool','EEAB42',.83,.28)
    stripe = fabric('Garnet weave','8F291A')
    hair = fabric('Chestnut','4D2920',.6,.18)
    dark = fabric('Umber','271B17',.73,.12)
    skin = fabric('Warm brown','C5805C',.5,0)
    lip = fabric('Lips','A25342',.62,0)
    hide = fabric('Boot leather','733C24',.46,0)
    suede = fabric('Buckskin','9C5A31',.72,.12)
    tread = fabric('Rubber','282327',.76,0)
    brass = fabric('Hardware','E9BB77',.27,0,.74)
    glove = fabric('Gloves','33252A',.56,.12)
    bag = fabric('Canvas','905430',.68,.16)

def loft(material, rows):
    vs, fs = materials[material]
    start = len(vs)
    n = len(rows[0])
    vs.extend(v for row in rows for v in row)
    fs.append(tuple(range(start+n-1,start-1,-1)))
    for j in range(len(rows)-1):
        idx = start+j*n
        for i in range(n):
            a, b = idx+i, idx+(i+1)%n
            fs.append((a,b,b+n,a+n))
    fs.append(tuple(range(len(vs)-n,len(vs))))

def oval(p, rx, ry, axes=(X,Y), steps=18):
    x,y = axes
    return [p + (rx*cos(i*TAU/steps))*x + (ry*sin(i*TAU/steps))*y for i in range(steps)]

def bulb(m, p, rx, ry, rz, steps=12, rot=None):
    x,y,z = (rot@X,rot@Y,rot@Z) if rot else (X,Y,Z)
    rows = []
    for j in range(9):
        a = (j-4)*pi/8
        rows.append(oval(p + rz*sin(a)*z,rx*cos(a),ry*cos(a),(x,y),steps))
    loft(m,rows)

def profile(m, p, rows, rot=None, steps=20):
    x,y,z = (rot@X,rot@Y,rot@Z) if rot else (X,Y,Z)
    loft(m,[oval(p + h*z + offset*x,rx,ry,(x,y),steps) for h,rx,ry,offset in rows])

def axis(a,b):
    z = (b-a).normalized()
    y = Y if abs(z.y)<.94 else X
    x = y.cross(z).normalized()
    return x,z.cross(x).normalized()

def section(m, a, b, radii, steps=14):
    xy=axis(a,b)
    loft(m,[oval(a.lerp(b,t),r,s,xy,steps) for t,r,s in radii])

def cord(m, points, radius, steps=7):
    loft(m,[oval(p,radius,radius,axis(points[max(0,j-1)],points[min(len(points)-1,j+1)]),
                 steps) for j,p in enumerate(points)])

def step(t):
    # Coordinates measured from the ankle. Stance phase rolls from the heel
    # onto the toe with a fixed contact patch translating at walking speed.
    if t <= .625:
        if t < .125:
            angle = radians(17)*(1-t/.125)**2
            pivot = -.078
        else:
            angle = -radians(55)*(max(0,t-.397)/.228)**2
            pivot = .192
        x = .367-1.44*t + pivot*(1-cos(angle)) - .094*sin(angle)
        z = .094*cos(angle) - pivot*sin(angle)
        return x,z,angle
    # Toe clearance through swing, followed by extension before touchdown.
    x,z,degrees = [(-.294,.245,-57),(-.136,.228,-40),(.065,.177,-20),
                   (.251,.134,1),(.365,.137,13)][round(t*16)-11]
    return x,z,radians(degrees)

def leg(hip, t, side):
    dx,dz,angle = step(t)
    ankle = V((dx,side*(.092+.012*cos(t*TAU)),dz))
    # Sagittal two-bone solve, with equal .44 m upper and lower leg.
    span = ankle-hip
    forward = V((-span.z,0,span.x)).normalized()
    knee = hip.lerp(ankle,.5)+forward*sqrt(max(0,.44**2-span.length_squared/4))
    section(denim,hip,knee,[(-.09,.097,.087),(.18,.111,.089),(.50,.097,.077),
        (.76,.083,.068),(.89,.078,.068),(.94,.081,.069),(1,.078,.066)])
    bulb(denim,knee,.078,.066,.077)
    section(denim,knee,ankle,[(0,.077,.066),(.103,.082,.071),(.152,.073,.064),
        (.19,.077,.067),(.38,.073,.065),(.61,.062,.059),(.687,.069,.061),
        (.733,.062,.055),(.78,.073,.065),(.852,.064,.058),(.905,.062,.059)])
    cord(denim_edge,[hip+side*.085*Y,knee+side*.065*Y,
                     ankle.lerp(knee,.21)+side*.064*Y],.0025)
    rot=Euler((0,-angle,0)).to_matrix()
    foot = ankle-rot@V((0,0,.094))
    def local(x,y,z): return foot+rot@V((x,y,z))
    # A broad sole, welt, toe box and ankle cuff rotate together.
    profile(tread,foot,[(.003,.128,.048,.054),(.009,.137,.057,.057),
        (.029,.138,.059,.057),(.038,.132,.057,.054)],rot)
    profile(suede,foot,[(.033,.137,.059,.057),(.042,.138,.061,.057),
        (.048,.135,.059,.057)],rot)
    profile(hide,foot,[(.044,.136,.057,.057),(.073,.135,.059,.057),
        (.098,.122,.057,.047),(.11,.095,.057,.023),(.136,.079,.058,.011),
        (.181,.076,.061,.002),(.203,.079,.063,.002)],rot)
    profile(tread,foot,[(.185,.078,.063,.002),(.199,.081,.066,.002),
        (.204,.077,.063,.002)],rot)
    if courier:
        # Luminescent piping follows the outside seam of the trousers.
        cord(cyan,[hip.lerp(knee,.14)+.094*side*Y,hip.lerp(knee,.51)+.079*side*Y,
                   hip.lerp(knee,.84)+.071*side*Y],.009)
        section(coat_edge,knee,ankle,[(.21,.078,.071),(.27,.084,.076),
                                   (.5,.079,.072),(.58,.072,.066)])
        cord(cyan,[knee.lerp(ankle,.24)+.076*side*Y,
                   knee.lerp(ankle,.49)+.073*side*Y,
                   knee.lerp(ankle,.54)+.069*side*Y+.029*X],.009)
        section(violet,knee,ankle,[(.549,.078,.071),(.586,.076,.069)])
        cord(violet,[local(-.054,side*.044,.084),local(-.018,side*.059,.105),
                     local(.052,side*.059,.106)],.008)
        return
    for j in range(4):
        x=.061+.012*j
        z=.154-.014*j
        cord(suede,[local(x,-.033,z),local(x+.014,0,z+.011),local(x,.033,z)],.004)
        bulb(brass,local(x,side*.037,z),.004,.005,.005,8)

def arm(shoulder,t,side):
    wave=cos(TAU*(t-.018))
    angle=-.125-.47*wave
    elbow=shoulder+V((.317*sin(angle),side*.032,-.317*cos(angle)))
    bend=.289+.103*wave+.078*sin(TAU*t)
    wrist=elbow+V((.282*sin(angle+bend),.014*side,-.282*cos(angle+bend)))
    if courier:
        bulb(coat_edge,shoulder,.096,.088,.094,16)
        section(coat,shoulder,elbow,[(.063,.092,.091),(.29,.086,.085),
                                      (.83,.063,.058),(1,.062,.06)])
        section(cyan,shoulder,elbow,[(.232,.094,.093),(.31,.093,.092)])
        bulb(dark,elbow,.067,.059,.064)
        section(coat_edge,elbow,wrist,[(0,.061,.061),(.21,.078,.068),
                                        (.66,.061,.057),(.95,.052,.054)])
        section(cyan,elbow,wrist,[(.72,.065,.065),(.81,.064,.064)])
        section(dark,elbow,wrist,[(.845,.057,.056),(1.04,.054,.053)])
        cord(cyan,[elbow.lerp(wrist,.14)+.068*side*Y,
                   elbow.lerp(wrist,.57)+.064*side*Y],.009)
    else:
        bulb(coat,shoulder,.101,.101,.099,16)
        section(coat,shoulder,elbow,[(0,.101,.099),(.27,.098,.098),(.31,.092,.092),
            (.34,.094,.094),(.62,.089,.088),(.66,.084,.082),(.695,.087,.087),
            (.85,.082,.081),(1,.078,.078)])
        bulb(coat,elbow,.079,.078,.082)
        section(coat,elbow,wrist,[(0,.077,.078),(.12,.077,.078),(.17,.069,.071),
            (.216,.074,.072),(.485,.069,.067),(.54,.062,.063),(.596,.069,.069),
            (.837,.065,.064),(.917,.059,.059)])
        section(coat_edge,elbow,wrist,[(.857,.063,.062),(.921,.065,.065),(1.01,.057,.056)])
    # Relaxed mitten with curled thumb.
    palm=wrist+.072*(wrist-elbow).normalized()
    hand=Euler((0,-angle-bend+.07,0)).to_matrix()
    bulb(glove,palm,.057,.042,.098,14,hand)
    bulb(glove,palm+hand@V((.041,-side*.019,.008)),.028,.027,.048,10,hand)

def delivery_gear(pelvis, body, cycle):
    """A sealed helmet, smoked visor, courier case and flexible underlayer."""
    def chest(x,y,z): return pelvis+body@V((x,y,z))
    profile(coat,pelvis,[(-.068,.145,.198,0),(-.01,.149,.197,0),(.12,.126,.17,0),
        (.203,.128,.176,0),(.38,.161,.199,0),(.486,.151,.221,-.008),
        (.541,.14,.206,-.007),(.573,.12,.171,-.004),(.608,.101,.107,0)],body,26)
    profile(dark,pelvis,[(.032,.153,.201,0),(.099,.141,.186,0)],body)
    profile(violet,pelvis,[(.074,.151,.198,0),(.086,.146,.194,0)],body)
    profile(dark,pelvis,[(.516,.12,.121,0),(.584,.106,.104,0),(.692,.101,.099,0)],body)
    profile(cyan,pelvis,[(.583,.121,.13,0),(.601,.118,.118,0)],body)
    for side in (-1,1):
        arm(chest(0,side*.203,.494),(cycle/TAU+.5*(side==1))%1,side)
        cord(cyan,[chest(.119,side*.131,.475),chest(.133,side*.131,.372),
                   chest(.084,side*.148,.265),chest(.065,side*.149,.141)],.009)
    # Rigid delivery case with rounded, chamfered corners.
    def case(m,x,z,w,d,h,r):
        rows=[]
        for height,offset in [(-h,r*.7),(-h+r,0),(h-r,0),(h,r*.7)]:
            rows.append([chest(x+sx*(w-r)+(r-offset)*cos(a),
                               sy*(d-r)+(r-offset)*sin(a),z+height)
                         for i,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
                         for j in range(6) for a in [(i+j/5)*pi/2]])
        loft(m,rows)
    z=.34+.005*cos(2*cycle)
    case(dark,-.229,z,.117,.171,.264,.046)
    case(coat_edge,-.235,z,.122,.176,.206,.023)
    case(dark,-.241,z,.122,.18,.158,.017)
    case(cyan,-.236,z+.156,.127,.181,.012,.008)
    case(violet,-.231,z-.209,.124,.177,.016,.012)
    for side in (-1,1):
        for x in (-.264,-.218):
            cord(cyan,[chest(x,side*.182,z+.087),chest(x,side*.182,z-.052),
                       chest(x+.027,side*.182,z-.091)],.01)
        cord(coat_edge,[chest(-.22,side*.112,.56),chest(-.06,side*.14,.575),
                        chest(.073,side*.133,.556),chest(.121,side*.154,.453)],.022)
    # Glazed wraparound helmet with a floating directional light band.
    head=chest(.045,0,.767)
    tilt=Euler((0,.085+.025*cos(cycle*2),-.141+.033*sin(cycle))).to_matrix()
    def at(x,y,z): return head+tilt@V((x,y,z))
    profile(coat_edge,head,[(-.12,.103,.1,.022),(-.092,.138,.118,.011),
        (-.046,.156,.127,.003),(.039,.154,.131,0),(.088,.133,.122,-.011),
        (.128,.098,.092,-.016),(.146,.069,.064,-.019),(.155,.024,.024,-.021)],tilt,32)
    profile(visor,head,[(-.078,.136,.125,.029),(-.037,.164,.137,.021),
        (.016,.168,.14,.012),(.052,.158,.136,.004),(.066,.144,.128,-.003)],tilt,32)
    points=[]
    for i in range(27):
        a=(i-13)*pi/25
        points.append(at(.017+.166*cos(a),.14*sin(a),.013-.038*cos(a)))
    cord(cyan,points,.012)
    for side in (-1,1):
        bulb(dark,at(-.087,side*.115,-.012),.052,.028,.059,18,tilt)
        bulb(violet,at(-.087,side*.134,-.012),.035,.015,.04,16,tilt)
        bulb(visor,at(-.087,side*.142,-.012),.025,.011,.029,16,tilt)
        cord(violet,[at(-.123,side*.065,.099),at(-.078,side*.059,.134),
                     at(.022,side*.065,.135)],.006)

def person(t):
    cycle=TAU*t
    sway=.022*sin(cycle)
    hip_h=.931-.021*cos(2*(cycle-.37))
    pelvis=V((0,sway,hip_h))
    for side in (-1,1):
        hip=pelvis+V((-side*.018*cos(cycle),side*.091,0))
        leg(hip,(t+.5*(side==1))%1,side)

    # Contoured hem and quilted torso. Counter-rotation in the ribcage
    # keeps the leading arm opposite the planted foot.
    twist=.147*cos(cycle)
    body=Euler((0,.079,twist)).to_matrix()
    if courier:
        delivery_gear(pelvis,body,cycle)
        return
    def chest(x,y,z): return pelvis+body@V((x,y,z))
    profile(coat_edge,pelvis,[(-.102,.159,.218,-.004),(-.075,.169,.225,-.001),
         (-.031,.17,.217,0),(.013,.158,.209,.004)],body)
    rows=[]
    for i,(rx,ry) in enumerate([(.17,.228),(.166,.222),(.159,.208),(.156,.207),
                                 (.164,.218),(.171,.229),(.163,.228)]):
        z=i*.083-.076
        rows.extend([(z,rx-.014,ry-.015,0),(z+.015,rx,ry,0),
                     (z+.06,rx+.003,ry+.003,.001),(z+.079,rx-.01,ry-.012,.002)])
    profile(coat,pelvis,rows,body,26)
    profile(coat_edge,pelvis,[(.482,.152,.218,-.005),(.502,.156,.23,-.004),
        (.54,.152,.239,-.003),(.578,.128,.177,0),(.603,.106,.116,0)],body)
    cord(coat_seam,[chest(.165,0,-.082),chest(.165,0,.233),chest(.172,0,.413),
                   chest(.148,0,.541)],.008)
    for z in (.08,.29,.45):
        bulb(brass,chest(.17,0,z),.006,.009,.009,9)
    for side in (-1,1):
        shoulder=chest(0,side*.203,.494)
        arm(shoulder,(t+.5*(side==1))%1,side)

    # Compact day pack with leather straps and a canvas outer pocket.
    pack=chest(-.205,0,.313+.009*sin(2*cycle))
    profile(hide,pack,[(-.23,.061,.122,-.012),(-.205,.092,.151,0),
        (-.146,.101,.15,0),(.151,.104,.145,0),(.203,.084,.13,0),
        (.234,.035,.094,0)],body)
    profile(bag,pack,[(-.154,.067,.128,-.084),(-.13,.075,.134,-.089),
        (.013,.074,.134,-.09),(.039,.039,.122,-.094)],body)
    profile(suede,pack,[(.099,.109,.155,0),(.171,.107,.155,0),
        (.198,.101,.152,0),(.239,.078,.125,.005),(.249,.034,.089,.005)],body)
    for side in (-1,1):
        cord(hide,[chest(-.21,side*.118,.504),chest(-.087,side*.138,.579),
                   chest(.03,side*.139,.595),chest(.103,side*.144,.526),
                   chest(.131,side*.159,.391),chest(.087,side*.19,.274),
                   chest(-.169,side*.182,.137)],.018)
        cord(dark,[pack+body@V((x,side*.083,h)) for x,h in
                 [(-.072,.233),(-.11,.157),(-.118,.065),(-.115,.012)]],.013)
        bulb(brass,pack+body@V((-.121,side*.083,.067)),.009,.022,.014,10,body)

    # The canvas pack has a brass snap and a strap across the pocket.
    cord(hide,[pack+body@V((x,0,z)) for x,z in
               [(-.14,.03),(-.164,-.004),(-.166,-.053)]],.014)
    bulb(brass,pack+body@V((-.177,0,-.044)),.007,.012,.012,10,body)

    # High scarf with folds, short tail moving slightly in the slipstream.
    neck=chest(.013,0,.61)
    bulb(skin,neck,.075,.084,.115)
    scarf_axis=Euler((.07,.16,twist)).to_matrix()
    profile(scarf,neck,[(-.065,.128,.141,0),(-.038,.147,.158,0),
        (-.009,.146,.156,0),(.008,.143,.146,0),(.027,.139,.145,-.004),
        (.04,.128,.137,-.005),(.049,.105,.12,-.013)],scarf_axis,26)
    profile(stripe,neck,[(-.03,.148,.159,0),(-.022,.148,.158,0)],scarf_axis)
    tail=[]
    for j in range(13):
        f=j/12
        p=neck+V((-.08-.418*f,-.081-.044*f,.019-.018*f-.099*f*f
                  +f*(.032*sin(cycle*2-5*f)+.019*sin(cycle-4*f))))
        tail.append(oval(p,.052,.009,(Y,-Z),10))
    loft(scarf,tail[:10])
    loft(stripe,tail[9:11])
    loft(scarf,tail[10:])
    for i in range(5):
        tip=p+V((0,.021*(i-2),0))
        cord(scarf,[tip,tip+V((-.025,0,-.019)),
                    tip+V((-.04-.003*i,.004*sin(i),-.028+.011*sin(cycle-2*i)))],.004)


    # The profile is built around a brow ridge, cheek, jaw and chin.
    head=neck+V((.041,0,.145))
    face=Euler((.01*sin(cycle),.038+.016*cos(2*cycle),.04*sin(cycle)-.135)).to_matrix()
    def at(x,y,z): return head+face@V((x,y,z))
    profile(skin,head,[(-.096,.036,.043,.062),(-.083,.061,.062,.033),
       (-.063,.078,.072,.016),(-.028,.091,.084,.006),(.007,.099,.085,0),
       (.029,.101,.085,-.002),(.056,.104,.089,-.003),(.092,.085,.079,-.003),
       (.112,.04,.053,0)],face,24)
    bulb(hair,at(-.057,0,.044),.071,.091,.112,20,face)
    profile(skin,head,[(-.022,.017,.021,.094),(-.012,.021,.019,.104),
                      (.022,.009,.013,.095)],face,14)
    bulb(lip,at(.094,0,-.05),.007,.031,.006,10,face)
    for side in (-1,1):
        bulb(skin,at(-.018,side*.083,-.011),.022,.017,.032,10,face)
        bulb(hair,at(-.004,side*.084,.025),.018,.012,.031,10,face)
        bulb(dark,at(.084,side*.047,.003),.007,.008,.006,10,face)
        cord(hair,[at(.092,side*.032,.021),at(.082,side*.053,.023),
                   at(.071,side*.063,.016)],.0045)
    hat=Euler((0,-.134,0)).to_matrix()
    profile(wool,head,[(.026,.115,.111,-.006),(.055,.124,.115,-.012),
         (.091,.122,.113,-.014),(.136,.111,.104,-.021),(.169,.083,.078,-.033),
         (.188,.048,.054,-.038),(.193,.012,.015,-.039)],hat,24)
    profile(rib,head,[(.026,.124,.112,-.007),(.031,.132,.12,-.011),
         (.071,.134,.121,-.011),(.079,.119,.108,-.011)],hat,28)
    for j in range(26):
        a=TAU*j/26
        cord(wool,[head+hat@V((.133*cos(a)-.011,.119*sin(a),z))
                   for z in (.031,.071)],.0035,6)

for frame in range(16):
    sizes={m:len(vs) for m,(vs,fs) in materials.items()}
    person(frame/16)
    u=(frame%4+.5)*CELL_W-2*CELL_W
    v=2*CELL_H-(frame//4*CELL_H+BASELINE)
    offset=(u*X+v*UP)/DENSITY
    for m,(vs,fs) in materials.items():
        for j in range(sizes[m],len(vs)):
            vs[j]=vs[j]+offset  # leave shared ring vertices in local space

for m,(vs,fs) in materials.items():
    data=bpy.data.meshes.new(m.name)
    data.from_pydata(vs,[],fs)
    data.materials.append(m)
    for poly in data.polygons:
        poly.use_smooth=True
    scene.collection.objects.link(bpy.data.objects.new(m.name,data))

def sun(name,direction,power,tint,spread):
    light=bpy.data.lights.new(name,'SUN')
    light.energy=power
    light.color=tint
    light.angle=radians(spread)
    obj=bpy.data.objects.new(name,light)
    obj.rotation_euler=(-V(direction)).to_track_quat('-Z','Y').to_euler()
    scene.collection.objects.link(obj)

if courier:
    sun('Street',(1,-1.3,.94),6.4,(.15,.65,1),30)
    sun('Night sky',(-.73,.74,1.31),9.8,(.6,.17,1),19)
    sun('Neon',(-1,-.58,.2),4.8,(1,.082,.55),22)
else:
    sun('Key',(1,-1.3,1.45),3.3,(1,.92,.84),27)
    sun('Edge',(-.65,1,1.5),4.7,(.76,.87,1),18)
scene.world=bpy.data.worlds.new('Skylight')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.19,.25,.59,1) if courier else (.53,.58,.63,1)
camera=bpy.data.cameras.new('Profile')
camera.type='ORTHO'
camera.ortho_scale=4*CELL_H/DENSITY
scene.camera=bpy.data.objects.new('Profile',camera)
scene.camera.location=V((0,-cos(PITCH),sin(PITCH)))*11
scene.camera.rotation_euler=(pi/2-PITCH,0,0)
scene.collection.objects.link(scene.camera)
scene.render.engine='CYCLES'
scene.render.threads_mode='FIXED'
scene.render.threads=int(os.environ.get('THREADS','1' if courier else '2'))
scene.cycles.samples=int(os.environ.get('SAMPLES','12'))
# Supersampling retains the courier's narrow light guides at sprite scale.
scene.cycles.use_denoising=not courier
scene.cycles.denoiser='OPENIMAGEDENOISE'
scene.cycles.max_bounces=3
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
ss=int(os.environ.get('SCALE','2'))
scene.render.resolution_x=4*CELL_W*ss
scene.render.resolution_y=4*CELL_H*ss
scene.render.resolution_percentage=100
out=sys.argv[sys.argv.index('--')+1]
with tempfile.TemporaryDirectory() as tmp:
    scene.render.filepath=os.path.join(tmp,'gait.png')
    bpy.ops.render.render(write_still=True)
    subprocess.run(['convert',scene.render.filepath,'-resize',f'{4*CELL_W}x{4*CELL_H}',
                    '-quality','94','-define','webp:method=6',out],check=True)
