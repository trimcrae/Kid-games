"""Lodge fireplace for the Christmas Parlor Cycles render."""


def build_hearth():
    rng = random.Random(196112)
    rand = rng.uniform
    choice = rng.choice
    tau = 2*pi

    def color(code):
        return tuple(linear(code >> n & 255) for n in (16,8,0))+(1,)

    def cloth(name, tint):
        m = mat(name,tint,.84,kind='cloth')
        p = m.node_tree.nodes.get('Principled BSDF')
        p.inputs['Sheen Weight'].default_value=.32
        p.inputs['Sheen Tint'].default_value=color(tint)
        return m

    def emitter(name, tint, strength):
        m = mat(name,tint,emit=strength)
        m.cycles.emission_sampling='NONE'
        return m

    def light(name, x,y,z,tint,watts,r):
        data=bpy.data.lights.new(name,'POINT')
        data.color=color(tint)[:3]
        data.energy=watts
        data.shadow_soft_size=r
        obj=bpy.data.objects.new(name,data)
        obj.location=xyz((x,y,z))
        bpy.context.collection.objects.link(obj)

    bronze = mat('Burnished andiron',0xDA9D44,.21,.83)
    bronze_dark = mat('Patinated andiron',0x7B431E,.39,.74)
    iron = mat('Hammered iron',0x302A28,.57,.74)
    walnut = mat('Hearth oak',0x6C361E,.34,kind='wood')
    dark = mat('Hearth stain',0x371C11,.38,kind='wood')
    limestone = mat('Honed sandstone',0xBD9E79,.69,kind='stone')
    mortar = mat('Clay mortar',0x463C36,.91,kind='stone')
    ash = mat('Chimney soot',0x190F0D,.9,kind='stone')
    fired = [mat('Fireclay %d'%i,c,.92,kind='stone') for i,c in enumerate([0x2C1711,0x492614,0x43261B,0x38211A])]
    stones = []
    for i,c in enumerate([0x917664,0x836D60,0x6F5F50,0xA2856C,0xA89685,0x887763,0x776861]):
        m = mat('Split rock %d'%i,c,.82,kind='stone')
        nodes = m.node_tree.nodes
        for node in nodes:
            if node.type=='BUMP':
                node.inputs['Strength'].default_value=.7
                node.inputs['Distance'].default_value=.108
            elif node.type=='VECT_MATH': node.inputs[1].default_value=(.49,1.5,1)
            elif node.type=='MIX_RGB': node.inputs[0].default_value=.85
            elif node.type=='TEX_NOISE':
                node.inputs['Detail'].default_value=5
                node.inputs['Distortion'].default_value=.33
        stones.append(m)

    # Staggered, hand-split blocks behind the cut stone surround.
    box('Chimney breast',0,7.27,-10.86,6.93,11.8,.75,mortar)
    y=1.35
    while y<13:
        h=rand(.41,.78)
        x=-3.55
        while x<3.54:
            w=rand(.66,1.94)
            if x+w>3: w=3.55-x
            o=box('Quarried stone',x+w/2,y+h/2,-10.53,w-.026,h-.018,rand(.77,1.13),choice(stones),rand(.053,.12))
            for v in o.data.vertices:
                v.co+=Vector((rand(-.033,.033),rand(-.047,.047),rand(-.025,.025)))
            o.modifiers[0].segments=3
            x+=w
        y+=h

    # Running bond inside the recess. The pale carved returns catch firelight.
    box('Blackened firebox',0,-.41,-11.06,4.84,3.91,.26,ash)
    for row in range(11):
        for k in range(-3,4):
            box('Firebrick',(k-.5*(row%2))*.76,-2.05+row*.337,-10.84,.74,.32,.21,choice(fired),.021)
    box('Basalt plinth',0,-2.88,-9.68,7.25,1.04,2.82,mortar,.085)
    for i in range(-3,4):
        box('Plinth stones',i*1.037,-2.88,-8.24,1.035,.95,.31,choice(stones),.054)
    box('Hearth slab',0,-2.25,-9.5,7.65,.33,3.37,limestone,.07)
    box('Heat shield',0,-2.06,-9.86,4.25,.081,2.16,ash,.021)
    for side in (-1,1):
        x=side*2.83
        box('Fireplace jamb',x,-.35,-10.26,1.36,3.5,1.96,choice(stones),.061)
        for j in range(5):
            box('Beveled sandstone',x,-1.678+j*.666,-9.305,1.35,.657,.45,limestone,.042)
        for y,w,h,d,m in [(-1.94,1.54,.28,.72,limestone),(-1.75,1.42,.106,.62,mortar),
                          (1.17,1.47,.21,.62,limestone),(1.315,1.6,.14,.79,limestone),
                          (1.44,1.55,.118,.85,mortar)]:
            box('Carved capital',x,y,-9.36,w,h,d,m,.035)
        for j in range(4):
            cyl('Reed',x+.159*(j-1.5),-.34,-9.09,.088,2.62,limestone,16)
        box('Blackened firebox lining',side*2.15,-.37,-10.11,.12,3.4,1.78,ash)
        box('Brass fire surround',side*2.127,-.44,-9.139,.108,3.29,.115,bronze_dark,.017)
    for y,w,h,d,m in [(1.235,4.26,.34,1.34,ash),(1.408,7.06,.302,1.42,limestone),
                      (1.585,7.41,.092,1.69,dark),(1.79,7.18,.325,1.62,walnut),
                      (1.975,7.53,.062,1.73,bronze),(2.053,7.64,.116,1.84,dark),
                      (2.189,7.83,.196,2.11,walnut)]:
        box('Mantel molding',0,y,-9.955,w,h,d,m,.037)
    for i in range(-20,21):
        box('Dentil',i*.17,1.825,-9.124,.116,.228,.099,dark,.013)
    box('Brass fire surround',0,1.141,-9.144,4.31,.116,.106,bronze_dark,.027)

    # Broken coals. Bark and cracks are two scales of procedural stone.
    coal=mat('Charcoal',0x261612,.93,kind='stone')
    orange=emitter('Live charcoal',0xFF4308,3.2)
    red=emitter('Cooling cinders',0xF72B00,1.13)
    gold=emitter('Flickering sparks',0xFFA438,12)
    for i in range(125):
        u=rand(.024,.143)
        sphere('Coal bed',rand(-1.97,1.97),rand(-2,-1.91),rand(-10.43,-8.96),
               u*1.36,u,u,choice((coal,red,orange)),7,4)
    for s in (-1,1):
        x=s*1.83
        tube('Andiron',[ (x,-1.79,-10.45),(x,-1.79,-8.987),(x,-1.347,-8.967)],.072,iron)
        for y,r,h,m in [(-1.84,.092,.43,iron),(-1.56,.067,.36,bronze_dark),
                        (-1.34,.094,.156,bronze),(-1.19,.054,.16,bronze_dark)]:
            cyl('Andiron',x,y,-8.932,r,h,m,16)
        sphere('Knop',x,-1.069,-8.933,.137,.149,.137,bronze,18,12)
    for j in range(3):
        tube('Grate',[(-1.84,-1.88+j*.18,-8.99),(1.84,-1.88+j*.18,-8.99)],.04,iron)
    for j in range(-6,7):
        x=j*.265
        tube('Grate tine',[(x,-1.94,-9.66),(x,-1.91,-8.98),(x,-1.341,-8.977)],.036,iron)
    for j in range(8):
        s=1 if j%2 else -1
        a=Vector((s*rand(1.31,1.86),-1.76+rand(-.07,.11),rand(-10.05,-9.25)))
        b=Vector((-s*rand(-.36,.99),-1.75+j*.127,rand(-10.09,-9.29)))
        u=(b-a).normalized()
        v=u.cross(Vector((0,1,0))).normalized()
        w=u.cross(v)
        r=rand(.117,.205)
        tube('Burning split oak',[a,b],r,coal,10)
        for i in range(13):
            theta=rand(0,tau)
            t=rand(.05,.76)
            path=[]
            for k in range(6):
                theta+=rand(-.12,.12)
                path.append(a+(b-a)*(t+.04*k)+r*.991*(v*sin(theta)+w*cos(theta)))
            tube('Ember vein',path,rand(.006,.018),choice((orange,red,coal)),4)
    for i in range(41):
        sphere('Spark',rand(-1.53,1.52),rand(-1.54,.91),rand(-10.4,-9.32),.007,rand(.012,.05),.008,gold,6,4)

    # Luminous sheets twist above the split logs. The heated cores fade
    # toward fine, translucent tips, driven by per-vertex heat and density.
    fire=bpy.data.materials.new('Living fire')
    fire.use_nodes=True
    fire.cycles.emission_sampling='NONE'
    tree=fire.node_tree
    tree.nodes.clear()
    def node(name,x,y):
        n=tree.nodes.new('ShaderNode'+name)
        n.location=(x,y)
        return n
    link=tree.links.new
    vert=node('VertexColor',-540,100)
    vert.layer_name='Heat'
    emission=node('Emission',-95,80)
    emission.inputs['Strength'].default_value=8
    trans=node('BsdfTransparent',-95,242)
    mix=node('MixShader',133,131)
    output=node('OutputMaterial',355,100)
    link(vert.outputs['Color'],emission.inputs[0])
    link(vert.outputs['Alpha'],mix.inputs[0])
    link(trans.outputs[0],mix.inputs[1])
    link(emission.outputs[0],mix.inputs[2])
    link(mix.outputs[0],output.inputs[0])

    vs,fs,colors=[],[],[]
    for i in range(25):
        x=rand(-1.69,1.69)
        z=rand(-10.49,-9.57)
        h=rand(.69,2.31)*(1-.29*abs(x))
        if i<4:
            x=(-1.08,-.54,.13,.66)[i]
            h=(1.62,2.24,2.39,1.83)[i]
        phase=rand(0,tau)
        width=rand(.135,.375)
        for j in range(36):
            t=j/35
            u=x-.16*x*t+.112*t*sin(12*t+phase)+.046*sin(16*t+phase)
            r=width*(1-t)**.66*(1+.37*sin(13*t+phase)+.19*sin(21*t+phase))
            for k in range(9):
                q=k/4-1
                idx=len(vs)
                vs.append((u+q*r,-1.679+t*h+.046*cos(18*t+q*2+phase),
                           z+.08*sin(q*2+t*7+phase)))
                heat=max(.0,1.02-t-.25*abs(q))
                intensity=(1-.83*t)*(.74+.25*sin(q*2+phase+t*4))
                alpha=.935*(1-abs(q)**2.3)*(1-t**3)
                colors.extend((1.22*intensity,(.101+.685*heat**2)*intensity,
                               .079*heat**5*intensity,alpha))
                if j and k:
                    fs.append((idx-10,idx-9,idx,idx-1))
    ob=mesh('Tongues of flame',vs,fs,fire)
    ob.visible_shadow=False
    a=ob.data.color_attributes.new(name='Heat',type='FLOAT_COLOR',domain='POINT')
    a.data.foreach_set('color',colors)
    light('Dancing fire',0,-.703,-9.418,0xFF862D,238,.61)
    light('Light on the hearth',0,-1.36,-8.69,0xFF802F,115,.67)

    # Fir sprigs. Each whorl has its own orientation, with paired lateral
    # sprays running back from the tip. Batch needles by tint.
    greens=[mat('Hearth fir %d'%i,tint,.64) for i,tint in enumerate(
            (0x173323,0x244D2F,0x32623D,0x507543,0x39552A))]
    velvet=cloth('Burgundy ribbon',0xAE0923)
    silk=cloth('Ruby sateen ribbon',0xD31C2B)
    cranberry=mat('Winterberry',0xA5060D,.245)
    red_glass=mat('Garnet baubles',0xAC0215,.166,.53)
    pearl=mat('Satin pearl',0xEDD4A1,.36,.49)
    bulbs=emitter('Pine lights',0xFFBD57,22)
    bulbs2=emitter('Pine lights ivory',0xFFEBBA,11)
    batches=[([],[]) for _ in greens]

    def sprig(p,axis,length):
        axis.normalize()
        cross=axis.cross(Vector((0,0,1))).normalized()
        normal=axis.cross(cross)
        for j in range(14):
            t=j/14
            base=p+axis*(length*t)
            r=(1-.36*t)*length*rand(.23,.44)
            for k in range(6):
                vs,fs=choice(batches)
                a=k*pi/3+rand(-.2,.2)
                edge=base+axis*(.107+rand(-.036,.015))+r*(cross*cos(a)+normal*sin(a))
                side=.019*(normal*cos(a)-cross*sin(a))
                idx=len(vs)
                vs.extend((base-side*.32,base+side*.32,edge+side*.31,edge-side*.31))
                fs.append((idx,idx+1,idx+2,idx+3))

    def wreath(t):
        return Vector((1.46*cos(t),4.68+1.46*sin(t),-9.75))
    def swag(t):
        return Vector((7.48*(t/tau-.5),2.251+.122*cos(3*t),-8.731+.103*sin(3*t)))
    for path,count in [(wreath,212),(swag,158)]:
        tube('Bound pine',[path(j*tau/60) for j in range(61)],.173,greens[0],10)
        scale=1 if path is wreath else .82
        for i in range(count):
            a=tau*i/count
            p=path(a)
            axis=(path(a+.011)-p).normalized()
            side=axis.cross(Vector((0,0,1)))
            for j in range(4):
                vec=axis+side*rand(-1.67,1.67)+Vector((0,0,rand(-.12,.95)))
                sprig(p+side*rand(-.235,.235)*scale,vec,rand(.23,.48)*scale)
            if i%5==0:
                q=p+side*rand(-.294,.294)*scale+Vector((0,0,.397*scale))
                r=rand(.025,.047)
                sphere('Hearth fairy light',*q,r,r,r,choice((bulbs,bulbs2)),8,5)
            if i%11==0:
                q=p+side*rand(-.243,.243)*scale+Vector((0,0,.363*scale))
                if rng.random()>.35:
                    r=rand(.072,.147)
                    bauble=choice((bronze,pearl,red_glass,red_glass))
                    sphere('Blown ornament',*q,r,r,r,bauble,20,12)
                else:
                    for j in range(6):
                        b=q+Vector((rand(-.11,.11),rand(-.095,.095),rand(0,.112)))
                        sphere('Winter berries',*b,.052,.052,.052,cranberry,8,6)
    for i,(vs,fs) in enumerate(batches):
        mesh('Balsam needles',vs,fs,greens[i])
    for i in range(6):
        x,y,z=wreath(i*tau/6)
        light('Fairy lights',x,y,z+.39,0xFFB758,2.8,.26)

    # Ribbon loops and trailing, notched tails modeled as folded cloth.
    by,bz=3.444,-9.123
    for s in (-1,1):
        for step in range(3):
            vs,fs=[],[]
            for i in range(41):
                t=i/40
                for j in range(15):
                    q=j/7-1
                    if step==2:
                        u=t*(1-.137*(1-abs(q))*t**3)
                        x=.071+.72*u+.092*sin(5*u)+q*.174
                        y=-.959*u-.035*q
                        z=.106*sin(t*7)+.038*sin(q*5)-.105
                    else:
                        w=.88-step*.22
                        shape=sin(t*pi)
                        x=.069+w*shape
                        y=shape*(.12+step*.18)+q*(.084+.193*shape)
                        z=.239*sin(t*tau)+.047*cos(q*5+t*3)-.09*step
                    idx=len(vs)
                    vs.append((s*x,by+y,bz+z))
                    if i and j: fs.append((idx-16,idx-15,idx,idx-1))
            ribbon=mesh('Tied velvet bow',vs,fs,silk if step==0 else velvet,True)
            for j in (0,14):
                tube('Ribbon piping',vs[j::15],.011,bronze,5)
    sphere('Velvet knot',0,by,bz+.077,.214,.187,.193,silk,22,14)

    # Wax pillars in brass dishes.
    wax=mat('Vanilla wax',0xFFE7B3,.6)
    core=emitter('Pillar flame',0xFFB545,18)
    for s in (-1,1):
        for x,y,z,r in [(2.66,3.48,-9.51,.169),(3.05,3.12,-9.47,.145),
                         (2.32,3.055,-9.32,.124)]:
            x*=s
            cyl('Candle dish',x,2.332,z,r*1.282,.076,bronze,24)
            cyl('Wax pillar',x,(y-.145+2.367)*.5,z,r,y-.145-2.367,wax,28)
            cyl('Wick',x,y-.09,z,.017,.112,coal)
            sphere('Candlelight',x,y-.031,z,.047,.092,.047,core,12,7)
            cyl('Candlelight',x,y+.049,z,.037,.128,core,12,.002)
            light('Warm candlelight',x,y+.057,z+.063,0xFFBA64,8,.13)

    # Hand knit wool. Continuous circular courses follow the heel and toe.
    wool=cloth('Snow wool',0xFFF0D2)
    red_wool=cloth('Cranberry wool',0xA4091D)
    rib=cloth('Raised crimson cable',0xC51425)
    dark_green=cloth('Pine stocking',0x224639)
    rib_green=cloth('Pine cable',0x376140)
    # Use the Arcade's player order. Convert the raised lettering to geometry
    # so the editable Blender scene has no external font dependencies.
    font_path=os.environ.get('STOCKING_FONT',
        '/usr/share/fonts/truetype/dejavu/DejaVuSerifCondensed-BoldItalic.ttf')
    font=bpy.data.fonts.load(font_path) if os.path.isfile(font_path) else None
    thread_red=cloth('Mulberry embroidery',0x790418)
    thread_green=cloth('Pine embroidery',0x0D3B2F)
    def monogram(name,cx,cy,z,thread):
        data=bpy.data.curves.new(name,'FONT')
        if font: data.font=font
        else: data.shear=.17
        data.body=name
        data.align_x='CENTER'
        data.align_y='CENTER'
        data.extrude=.025
        data.bevel_depth=.004
        data.bevel_resolution=2
        data.resolution_u=6
        temp=bpy.data.objects.new('Lettering',data)
        bpy.context.collection.objects.link(temp)
        bpy.context.view_layer.update()
        letters=bpy.data.meshes.new_from_object(temp)
        bpy.data.objects.remove(temp,do_unlink=True)
        bpy.data.curves.remove(data)
        ob=bpy.data.objects.new(name+' • embroidered name',letters)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(thread)
        lo,hi=[Vector([f(v.co[i] for v in letters.vertices) for i in range(3)]) for f in (min,max)]
        mid=(lo+hi)/2
        scale=min(.81/(hi.x-lo.x),.212/(hi.y-lo.y))
        for v in letters.vertices:
            x,y,d=(v.co-mid)*scale
            v.co=xyz((cx+x,cy+y+.01*cos(5*x),z+.005+d))
        letters.update()

    def stocking(name,cx,cy,s,tint,raised):
        z=-8.498
        def pos(t,q):
            # Polar direction q=0 is facing the player.
            bend=max(0,(t-.63)/.37)
            theta=min(1,bend*1.45)*pi*.46
            fat=1+.036*sin(q*22)-.43*max(0,(t-.915)/.085)**2
            d=.304*fat
            lat=d*sin(q)
            return (cx+s*(.151*t+.464*bend**1.685+lat*cos(theta)),
                    cy-1.613*t+.324*bend**2+lat*sin(theta),
                    z+.207*cos(q)*fat+.023*sin(t*8))
        vs,fs=[],[]
        n=72
        for i in range(61):
            for j in range(n):
                vs.append(pos(i/60,j*tau/n))
                a=i*n+j
                b=i*n+(j+1)%n
                if i: fs.append((a-n,b-n,b,a))
        fs.append(tuple(range(60*n,61*n)))
        sock=mesh('Knitted stocking',vs,fs,tint,True)
        sock.data.materials.append(wool)
        for poly in sock.data.polygons:
            if poly.index//n in (14,16,23,25) or poly.index//n>51:
                poly.material_index=1
        for i in range(-2,3):
            pts=[pos(.33+.046*cos(tau*k/16),i*.648+.201*sin(tau*k/16)) for k in range(17)]
            tube('Diamond stitch',pts,.016,wool,4)
            for v in (-1,1):
                ang=i*.648+.23*v
                tube('Cable knits',[pos(.46+k*.008,ang+.029*sin(k*.64)) for k in range(29)],.017,raised,5)
        tube('Ribbon hanger',[(cx,cy-.037,z),(cx-.072,cy+.34,z-.079),
             (cx+.021,cy+.37,z-.059),(cx+.106,cy-.057,z+.035)],.038,tint)
        # The folded cuffs have a flat panel of wool between rolled hems.
        box(name+' • winter white cuff',cx,cy-.094,z,1.026,.441,.544,wool,.087).modifiers[0].segments=5
        for side in (-1,1):
            for j in range(65):
                x=(j/64-.5)*.92
                r=rand(.033,.055)
                sphere('Fleece selvedge',cx+x,cy-.094+side*rand(.165,.199),z+.237,
                       r,r,r,wool,8,5)
            tube('Rolled hem',[(cx+x*.044,cy-.094+.149*side,z+.275) for x in range(-10,11)],
                 .010,raised,6)
        monogram(name,cx,cy-.094,z+.272,thread_red if tint==red_wool else thread_green)
    names=['Jeannie','Cory','Ellie','Kieran','Shannon','Tristan']
    for i,name in enumerate(names):
        side=-1 if i<3 else 1
        tint,raised=(dark_green,rib_green) if i in (1,4) else (red_wool,rib)
        stocking(name,(i-2.5)*1.17+side*.185,1.855-.062*(i%2),side,tint,raised)


build_hearth()
