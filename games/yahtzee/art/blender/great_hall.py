"""High detail Cycles pass for the banquet hall and its carved head table."""


def light_the_hall():
    scene=bpy.context.scene
    rng=random.Random(6441)
    random_range=rng.uniform
    tau=2*pi
    for obj in list(scene.objects):
        label=obj.name.split('.')[0]
        if obj.type=='LIGHT':
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        if label in ('Apse wall mass','Weathered ashlar','Opaque deep window opening',
                     'Gothic stone window casing','Lead window cames','Mottled window glass',
                     'Leaded stained-glass lozenge','Rose tracery','Rose petal colored glass',
                     'Night sky pinprick','Vertical carved window tracery','Window sill'):
            # Bring the distant apse into the upper part of the fixed camera.
            obj.location.y=-7.16
            if label not in ('Apse wall mass','Weathered ashlar'):
                obj.location.z=-1.31
            if label=='Weathered ashlar':
                obj.modifiers.new('Masons edge','BEVEL').width=.047
        if label in ('House banner hanging rod','Banner rod gold finial',
                     'Full cloth banner','Banner brass stitch','Banner brass stitched swallowtail',
                     'Raised house shield','House shield enamel','Heraldic monogram'):
            obj.location.y=-6.8
            obj.location.z=-1.53
        if label in ('Playable boundary, furniture joinery','Beaded edge of game boundary'):
            obj.modifiers.new('Rounded rail','BEVEL').width=.059 if label.startswith('Playable') else .004
            obj.modifiers[0].segments=5
            obj.modifiers[0].harden_normals=True
        if label=='Laid stone flag':
            obj.modifiers.new('Worn edge','BEVEL').width=.03
            obj.modifiers[0].segments=2
        if label in ('Gold goblet cup','Gold goblet stem','Gold goblet foot','Braided loaf'):
            bpy.data.objects.remove(obj,do_unlink=True)

    def area(label,position,aim,watts,tint,w,h=None):
        data=bpy.data.lights.new(label,'AREA')
        data.energy=watts
        data.size=w
        data.color=tint
        if h:
            data.shape='RECTANGLE'
            data.size_y=h
        else:
            data.shape='DISK'
        obj=bpy.data.objects.new(label,data)
        scene.collection.objects.link(obj)
        obj.location=xyz(position)
        obj.rotation_euler=(Vector(xyz(aim))-obj.location).to_track_quat('-Z','Y').to_euler()

    def hot(name,code,energy):
        m=mat(name,code,emit=energy)
        m.cycles.emission_sampling='NONE'
        return m

    def emitter(m,energy):
        m.cycles.emission_sampling='NONE'
        node=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        node.inputs['Emission Strength'].default_value=energy

    gilt=mat('Damascene brass',0xE8B669,.27,.81,kind='metal')
    pale=mat('Cloth of gold',0xE9B350,.49,.24)
    bronze=mat('Dark bronze',0x713F18,.39,.76,kind='metal')
    band=mat('Carved rosewood',0x652D1D,.37,kind='wood')
    ink=mat('Blackened walnut',0x311718,.42,kind='wood')
    lapis=mat('Blue cabochon',0x174D95,.17,.26)
    ruby=mat('Ruby cabochon',0x9C071C,.16,.23)
    ember=hot('Wick flame',0xFFB44B,18)
    dust=hot('Golden light motes',0xFFC478,4)
    gleam=hot('Diamond light motes',0xFFF3BB,16)
    grapes=mat('Grape skin',0x421E38,.42)
    pears=mat('Ripe pears',0xB36721,.46)
    apples=mat('Gala apples',0xA60F0B,.22)
    leaf=mat('Apple leaves',0x42521C,.56)
    cork=mat('Fruit stem',0x592708,.77)
    port=mat('Blackcurrant cordial',0x270213,.122)
    # The same procedural material library as the Walnut Room.
    source('finishes')
    emitter(fire,12)
    emitter(core,35)
    emitter(ember,26)
    emitter(stars,5.5)
    emitter(night,1.4)
    wax_shader=next(n for n in wax.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    wax_shader.inputs['Emission Color'].default_value=(1,.49,.11,1)
    wax_shader.inputs['Emission Strength'].default_value=.24
    for m in [lapis,ruby,ceramic,apples,port]:
        n=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        n.inputs['Coat Weight'].default_value=.81
        n.inputs['Coat Roughness'].default_value=.095
    for m in floor:
        n=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        n.inputs['Coat Weight'].default_value=.27
        n.inputs['Coat Roughness'].default_value=.32
    # Brass channels, gilt scalloping and cabochon studs on one continuous rail.
    def bead(w,d,rx,rz,width,y,height,m):
        outer=roundrect(w,d,rx,rz,36)
        inner=roundrect(w-width,d-width,rx-width,rz-width,36)
        o=ring('Fitted marquetry',outer,inner,y,y+height,m)
        b=o.modifiers.new('Chased edge','BEVEL')
        b.width=min(height,width)*.28
        b.segments=3

    for r,w,d,rx,rz,y,h,material in [
        (.081,7.421,4.028,.896,1.14,.42,.038,gilt),
        (.155,7.34,3.947,.81,1.059,.405,.069,ink),
        (.039,7.17,3.839,.749,.954,.42,.041,gilt),
        (.24,6.451,3.63,1.10,1.43,.403,.066,ink),
        (.041,6.51,3.684,1.155,1.481,.424,.042,gilt),
        (.046,6.242,3.431,.968,1.29,.419,.05,gilt),
        (.133,7.47,4.076,.943,1.186,.246,.148,band),
        (.059,7.486,4.097,.961,1.20,.207,.064,gilt),
        (.074,7.474,4.082,.951,1.19,.134,.081,ink),
        (.092,7.473,4.078,.944,1.186,-.075,.094,band),
        (.073,7.46,4.071,.936,1.173,-.488,.069,gilt),
        (.091,7.448,4.058,.926,1.165,-.581,.101,ink)]:
        bead(w,d,rx,rz,r,y,h,material)

    def sun(x,z,width,depth,y,m,points=8):
        contour=[]
        for j in range(points*2):
            a=j*pi/points
            r=.314 if j%2 else (.7 if j%4 else 1)
            contour.append((x+width*r*cos(a),z+depth*r*sin(a)))
        prism('Eight point star',contour,y-.008,y,m)

    for s in (-1,1):
        for j in range(-6,7):
            x=j*.937
            z=s*3.727
            sun(x,z,.297,.174,.433,gilt)
            sphere('Garnet stud',x,.438,z,.061,.031,.061,ruby if j%2 else lapis,16,9)
            if j<6:
                for i in range(3):
                    cyl('Brass pin',x+.469+(i-1)*.102,.43,z,.019 if i!=1 else .037,.016,gilt,16)
        for j in range(-3,4):
            x=s*6.863
            z=j*.71
            sun(x,z,.27,.207,.434,gilt)
            sphere('Lapis stud',x,.446,z,.089,.046,.089,lapis,16,9)
        for t in (-1,1):
            pts=[(s*(6.54+.813*cos(a*pi/54)),.46,t*(2.89+1.06*sin(a*pi/54))) for a in range(28)]
            tube('Corner bead',pts,.021,gilt,8)
            for i in range(5):
                x=s*(6.447+.503*cos((i+.5)*pi/10))
                z=t*(2.664+1.028*sin((i+.5)*pi/10))
                sun(x,z,.107,.094,.446,gilt,6)
        for i in range(11):
            x=(i-5)*.993
            sphere('Stud',x,-.285,4.105,.049,.049,.019,bronze,12,8)

    # A pool of burgundy shading to black cherry underneath the polished rail.
    b=next(n for n in felt.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    t=felt.node_tree
    def node(kind,x,y):
        n=t.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    p=node('NewGeometry',-1280,1040)
    v=node('VectorMath',-1050,1040)
    v.operation='MULTIPLY'
    v.inputs[1].default_value=(.15,.229,0)
    t.links.new(p.outputs['Position'],v.inputs[0])
    size=node('VectorMath',-815,1040)
    size.operation='LENGTH'
    t.links.new(v.outputs[0],size.inputs[0])
    ramp=node('ValToRGB',-596,1040)
    t.links.new(size.outputs['Value'],ramp.inputs[0])
    ramp.color_ramp.interpolation='EASE'
    ramp.color_ramp.elements[0].color=(.209,.018,.046,1)
    ramp.color_ramp.elements[1].color=(.049,.004,.014,1)
    t.links.new(ramp.outputs['Color'],b.inputs['Base Color'])
    b.inputs['Specular IOR Level'].default_value=.14
    b.inputs['Sheen Tint'].default_value=(.401,.033,.088,1)
    b.inputs['Sheen Weight'].default_value=.092

    def outline(size,width):
        def path(q):
            return [(x,z-.30*max(0,z)/3) for x,z in
                    roundrect(5.947-q,3.008-q,.85-q,1.03-q,32)]
        ring('Aurum embroidery',path(size),path(size+width),-.011,-.007,pale)
    outline(0,.018)
    outline(.081,.012)
    for s in (-1,1):
        sun(0,2.958*s-(.295 if s==1 else 0),.411,.184,-.003,pale)
        for end in (-1,1):
            x=s*5.511
            z=end*(2.396-(.239 if end>0 else 0))
            sun(x,z,.218,.28,-.002,pale)
            for j in range(3):
                xx=x-s*(.34+j*.17)
                zz=z+end*.19
                sun(xx,zz,.071,.106,-.003,pale,4)
            for j in range(2):
                tube('Fine corner scroll',
                     [(s*(5.071+(.68-j*.063)*cos(a*pi/66)),-.003,
                       end*(1.954+(.854-j*.083)*sin(a*pi/66))-(.26 if end>0 else 0))
                      for a in range(34)],.009,pale)

    # Fruit bowls and hand-turned goblets, arranged on the serving leaves.
    def turned(label,x,z,profile,m):
        rings,len_ring=len(profile),32
        vs=[(x+r*cos(j*tau/len_ring),y,z+r*sin(j*tau/len_ring))
            for y,r in profile for j in range(len_ring)]
        fs=[]
        for i in range(rings-1):
            for j in range(len_ring):
                a=i*len_ring+j
                k=i*len_ring+(j+1)%len_ring
                fs.append((a,a+len_ring,k+len_ring,k))
        return mesh(label,vs,fs,m,True)

    for s in (-1,1):
        x=8.49*s
        for z in [-2.18,1.52]:
            for j in range(2):
                y=.341+.03*j
                r=.557+.041*j
                tube('Banded charger',[(x+r*cos(a*pi/24),y,z+r*sin(a*pi/24))
                                       for a in range(49)],.023,gilt if j else ceramic)
            for j in range(7):
                dx=x+.304*cos(j*tau/7)
                dz=z+.31*sin(j*tau/7)
                y=.51+random_range(-.032,.022)
                sphere('Orchard fruit',dx,y,dz,.151,.161,.167,apples if j%2 else pears,16,10)
                tube('Stem',[(dx,y+.125,dz),(dx+.034,y+.192,dz+.01)],.011,cork)
                sphere('Leaf',dx-.017,y+.141,dz,.073,.022,.033,leaf)
            for j in range(38):
                u=random_range(-.273,.273)
                v=random_range(-.21,.21)
                h=.834-.53*math.hypot(u,v)
                sphere('Bunch of grapes',x+u,h,z+v,.064,.066,.064,grapes)
            xx=x-.37*s
            zz=z+.839
            turned('Hammered gold coupe',xx,zz,[(.283,.02),(.291,.226),(.332,.209),
                  (.38,.087),(.501,.052),(.53,.094),(.619,.083),(.655,.123),
                  (.729,.217),(.923,.251),(.972,.257),(.977,.238),(.887,.225),(.72,.01)],gilt)
            cyl('Polished lip',xx,.963,zz,.26,.027,pale,40)
            cyl('Currant cordial',xx,.978,zz,.231,.012,port,40)
        for j in range(2):
            xx=x+s*(.299-.54*j)
            turned('Master candlestick',xx,-.263,[(.279,.125),(.302,.197),(.361,.154),
                   (.407,.065),(.499,.079),(.529,.126),(.61,.053),(.74,.118)],gilt)
            candle(xx,.74,-.263,1.469+j*.385,(wax,fire,core))
        point('Light on the banquet',x,1.82,-.371,0xFFAB4F,1.32)
        area('Touch of gold',(s*9.7,3.67,3.1),(s*8.46,.293,.67),136,(1,.60,.27),2.4)
        for z in (4.77,):
            box('Bench runner',s*7.52,-1.274,z,3.18,.086,.904,blues if s==1 else wine,.04)
            for k in (-1,1):
                box('Bench thread',s*7.52,-1.225,z+.37*k,3.12,.014,.027,pale)

    # Intricate rose windows. Smaller glass rosettes and hammered brass
    # tracery sit within the pointed arches of the original back wall.
    jewel_glass = [hot('Rose window '+str(i),value,power) for i,(value,power) in enumerate(
                    [(0xFBB849,2.8),(0x389EFF,3.6),(0x3843A6,3.4),(0x93EFFF,3.2),
                     (0xB24A8E,2.55),(0x5D77D2,4)])]
    for m in glass:
        emitter(m,2.21)
    for i,x in enumerate([-9.67,-4.78,0,4.78,9.67]):
        wide=2.05 if x else 2.44
        bottom= -1.83 if x else -2.09
        height=7.90 if x else 8.42
        for inset,size,m in [(0,.067,gilt),(.136,.066,bronze),(.242,.041,pale)]:
            path=arch_profile(x,bottom+inset,wide-inset,height-2*inset)
            tube('Chased arch',[(px,py,-20.74) for px,py in path],size,m,7)
        cx=x
        cy=bottom+height*.66
        ring_radius=1.227 if x else 1.449
        for r,w,m in [(ring_radius,.059,ink),(ring_radius-.134,.037,gilt),(.493,.032,gilt)]:
            tube('Circular tracery',[(cx+r*cos(j*tau/64),cy+r*sin(j*tau/64),-20.606)
                                     for j in range(65)],w,m,7)
        for j in range(16):
            a=j*tau/16
            path=[(cx+ring_radius*r*cos(a+theta),cy+ring_radius*r*sin(a+theta))
                  for r,theta in ((.257,0),(.573,-.175),(.771,-.154),(.859,0),(.736,.151),(.582,.178))]
            pane('Rose glass',path,-20.663,jewel_glass[(i+j)%6])
            tube('Lead came',[(px,py,-20.621) for px,py in path+path[:1]],.026,bronze,5)
        pane('Mosaic aureole',[(cx+.384*cos(j*pi/16),cy+.384*sin(j*pi/16)) for j in range(32)],
             -20.578,jewel_glass[0])
        for q in (-1,0,1):
            for k in range(3):
                px=x+q*wide*.528
                py=bottom+.941+k*1.06
                path=[(px-.41,py),(px,py+.471),(px+.41,py),(px,py-.471)]
                tube('Leaded diamond',[(u,v,-20.79) for u,v in path+path[:1]],.026,ink,5)
                pane('Lapis and amber',[(px-.213,py),(px,py+.302),(px+.213,py),(px,py-.302)],
                     -20.758,jewel_glass[(q+k*2+i)%6])
        box('Apse base molding',x,-2.537,-20.82,wide*2+.53,.21,.693,trim,.023)
        point('Backlit tracery',x,2.7,-20.134,0x739DFF,1.94)

    for x in (-12.016,-7.232,-2.473,2.473,7.232,12.016):
        cyl('Carved shaft',x,3.12,-20.53,.281,12.73,ash,16)
        for j in range(9):
            a=j*pi/8
            cyl('Reed',x+.273*cos(a),3.12,-20.53+.268*sin(a),.078,12.81,trim,10)
        for y,r,h,m in [(-2.85,.463,.51,trim),(-2.518,.393,.127,gold),(.35,.395,.118,trim),
                        (.192,.403,.096,gilt),(6.811,.512,.311,trim),(6.562,.474,.127,gilt)]:
            cyl('Arcade capital',x,y,-20.53,r,h,m,20)
    # Repeated rhythm of lit ribs on each side of the main hall.
    for s in (-1,1):
        for j,z in enumerate([-4.3,-11.4,-18.5]):
            x=s*15.1
            for h in (-1.9,2.58,6.84):
                cyl('Pier gilt band',x,h,z,.724,.108,gilt,32)
                cyl('Pier carved ring',x,h+.131,z,.759,.163,trim,32)
            for i in range(-2,3):
                xx=x-s*(1.34-.151*abs(i))
                zz=z+.338*i
                y=2.53-.17*abs(i)
                tube('Flared candle bracket',[(x-s*.58,1.50,z),(x-s*.928,1.642,z),
                     (xx,1.975,zz),(xx,y,zz)],.041,gilt,9)
                cyl('Brass saucer',xx,y,zz,.178,.081,bronze,20)
                candle(xx,y+.047,zz,1.33,(wax,fire,core))
            point('Arcade candelabra',x-s*1.755,3.112,z,0xFFAD52,4.7)
            area('Cross light on rib',(x-s*2.01,5.347,z+.83),(x,9,z),149,(.37,.47,1),2.41)
            if j<2:
                for inset in (-.26,0,.26):
                    pts=[(x+inset,y,z-3.52+dz) for dz,y in arch_profile(0,2.834,3.4,6.7)]
                    tube('Arcade arch',pts,.227,ash if inset==0 else trim,9)

    # Suspended candles at different distances. Pinpoints in the air and
    # the strong rim light on the shafts suggest a long hall after dark.
    for j in range(68):
        x=random_range(-13.4,13.4)
        y=random_range(1.05,9.77)
        z=random_range(-18.89,-6.43)
        if abs(x)<3.9 and y<1.81: y+=2.3
        scale=random_range(.65,1.32)
        candle(x,y,z,scale,(wax,fire,core))
        sphere('Brilliant tip',x+.012,y+.587*scale,z,.036,.064,.036,ember,10,6)
    for j in range(200):
        x=random_range(-13.52,13.52)
        y=random_range(-1.19,10.71)
        z=random_range(-20.1,-5.5)
        r=random_range(.008,.021)
        sphere('Floating fleck',x,y,z,r,r*1.136,r,gleam if j%5==2 else dust,6,4)
    for s in (-1,1):
        for x in [6.1,11.87]:
            for z in [-7.52,-12.52,-17.5]:
                point('Dinner taper',s*x,.583,z,0xFFAA49,1.15)
            area('Pool on the tables',(s*x,4.84,-12.46),(s*x,-1,-12.6),268,(1,.513,.167),2.43,10.2)
            area('Side reflection',(s*(x+2.27),4.14,-12.67),(s*x,3.15,-17.38),125,(1,.469,.192),3)
        area('Cool vaulted shadow',(s*10.28,8.55,-15.44),(s*13,-1.51,-4),737,(.197,.33,1),4,12)
        area('Aisle runner',(s*1.44,3.17,-9.8),(s*.5,-3.1,-12.4),76,(1,.657,.314),2.6,6)
        area('Spot on apron',(s*6,.18,6.48),(s*4,-1.5,3),95,(1,.408,.161),2.4)
    area('Window light',(0,2.75,-20.04),(0,0,-4.5),1419,(.208,.425,1),14.4,5)
    area('Cross light',(-2,6.77,-11.744),(1,2,-20.4),660,(.591,.705,1),10.57,5.4)
    area('Warm light on brass',(-3.7,7.01,3.98),(0,0,0),865,(1,.79,.569),4.86)
    area('Wash across the baize',(1.408,5.63,-3.67),(0,0,0),433,(1,.725,.503),5.37)
    area('Silvery rim',(4.28,3.97,5.01),(0,0,0),236,(.461,.615,1),5.99)
    area('Light on joinery',(0,.812,8.432),(0,-1.128,3.091),156,(1,.608,.314),6.53,1.85)


light_the_hall()
