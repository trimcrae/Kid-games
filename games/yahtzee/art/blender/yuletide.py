"""Christmas Parlor cabinetry, wool and metallic-thread embroidery for Cycles."""
FURNITURE_ONLY = True
source('walnut')
del FURNITURE_ONLY


def winter_baize(material):
    """A soft pile with darker dye at the edges and stochastic fine fibers."""
    tree = material.node_tree
    tree.nodes.clear()

    def node(kind, x, y=0, **attrs):
        n = tree.nodes.new('ShaderNode'+kind)
        n.location = x, y
        for attr, v in attrs.items():
            setattr(n, attr, v)
        return n

    wire = tree.links.new
    b = node('BsdfPrincipled', 100)
    b.inputs['Roughness'].default_value = .94
    b.inputs['Specular IOR Level'].default_value = .125
    b.inputs['Sheen Weight'].default_value = .087
    b.inputs['Sheen Tint'].default_value = (.072,.46,.24,1)
    wire(b.outputs[0], node('OutputMaterial',445).inputs['Surface'])
    position = node('NewGeometry', -1530).outputs['Position']
    scale = node('VectorMath', -1310, operation='MULTIPLY')
    wire(position,scale.inputs[0])
    scale.inputs[1].default_value = (1/6.25,1/3.72,0)
    size = node('VectorMath', -1080, operation='LENGTH')
    wire(scale.outputs[0],size.inputs[0])
    tint = node('ValToRGB', -865)
    wire(size.outputs['Value'],tint.inputs[0])
    ramp = tint.color_ramp
    ramp.interpolation = 'EASE'
    ramp.elements[0].color = (.002,.154,.085,1)
    ramp.elements[1].color = (.001,.041,.026,1)
    middle = ramp.elements.new(.57)
    middle.color = (.001,.097,.057,1)

    # Long, soft waves from brushing. A second scale catches the tiny tufts.
    previous = tint.outputs['Color']
    for i, (frequency, strength) in enumerate(((4,.32),(142,.52))):
        n = node('TexNoise', -960+280*i, -325)
        n.inputs['Scale'].default_value = frequency
        n.inputs['Roughness'].default_value = .54
        n.inputs['Detail'].default_value = 2.3
        wire(position,n.inputs['Vector'])
        mix = node('MixRGB', -545+275*i, 0, blend_type='MULTIPLY')
        mix.inputs[0].default_value = strength
        wire(previous,mix.inputs[1])
        wire(n.outputs['Fac'],mix.inputs[2])
        previous = mix.outputs[0]
    wire(previous,b.inputs['Base Color'])
    bump = node('Bump', -260,-325)
    bump.inputs['Strength'].default_value = .26
    bump.inputs['Distance'].default_value = .011
    wire(n.outputs['Fac'],bump.inputs['Height'])
    wire(bump.outputs['Normal'],b.inputs['Normal'])


def december_table():
    walnut = mat('Cinnamon walnut',0x592412,.32,kind='wood')
    edge = mat('Smoked walnut',0x391712,.34,kind='wood')
    burl = mat('Burl veneer',0x763019,.32,kind='wood')
    brass = mat('Champagne brass',0xF0C885,.31,.91,kind='metal')
    jewel = mat('Garnet cabochons',0x9C0611,.158,.32)
    felt = mat('Evergreen baize',0x15583C)
    # Ruby, ivory and forest yarn replace the library carpet's indigo.
    mat('Kashan claret',0x9A1C23,.93,kind='cloth')
    mat('Kashan indigo',0x50131E,.96,kind='cloth')
    mat('Kashan ochre',0xCC9564,.93,kind='cloth')
    mat('Kashan cream',0xF5DBAE,.96,kind='cloth')

    def inlay(x,z,w,d):
        # Hand-cut eight-point suns. A raised bezel catches the warm room.
        rays = [(x+w*r*cos(i*pi/8), z+d*r*sin(i*pi/8))
                for i in range(16) for r in [(.61 if i%2 else 1 if i%4 else 1.55)]]
        prism('Sunburst',rays,.436,.449,brass,.003)
        cyl('Gold setting',x,.449,z,.059,.018,brass,24,.055)
        sphere('Cabochon',x,.457,z,.044,.025,.044,jewel,16,8)
        for sign in (-1,1):
            cx = x+sign*.255 if w>d else x
            cz = z+sign*.255 if w<d else z
            sphere('Gilt stud',cx,.443,cz,.022,.012,.022,brass,12,6)

    studio_furniture(-3.4, felt, walnut, edge, burl, brass, inlay=inlay)
    source('finishes')
    jewel_bsdf = next(n for n in jewel.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    jewel_bsdf.inputs['Coat Weight'].default_value = .95
    jewel_bsdf.inputs['Coat Roughness'].default_value = .065
    winter_baize(felt)
    embroider()


def embroider():
    gold = mat('Florentine thread',0xEEC378,.55,.235)
    shadow = mat('Old gold thread',0xB48447,.59,.31)
    snow = mat('Ivory thread',0xFCE3AC,.65,.19)
    berries = mat('Winterberry silk',0xDA3D30,.5,.13)
    # Small vertical offsets simulate couching with several thread colors.
    h = -.007
    def outline(w,d,rx,rz,t,m):
        def row(r):
            path = roundrect(w-r,d-r,rx-r,rz-r,36)
            # Leave enough space to read the embroidery above the near rail.
            return [(x,z-.305*max(0,z)/d) for x,z in path]
        ring('Gold thread border',row(0),row(t),-.011,h,m)
    outline(5.944,3.012,.864,1.054,.026,gold)
    outline(5.882,2.947,.802,.989,.012,shadow)

    # Each motif is a batch of flat stitches rather than a texture decal.
    stitches = {}
    def fill(points,m,y):
        vs,fs = stitches.setdefault(m,([],[]))
        start = len(vs)
        vs.extend((x,y,z) for x,z in points)
        fs.append(tuple(reversed(range(start,len(vs)))))
    def line(a,b,r,m=gold,y=-.006):
        dx,dz = b[0]-a[0],b[1]-a[1]
        q = r / math.hypot(dx,dz)
        u,v = -dz*q,dx*q
        fill([(p[0]+sign*u,p[1]+sign*v) for p,sign in
              ((a,-1),(b,-1),(b,1),(a,1))],m,y)
    def dot(x,z,r,m=gold,y=-.004):
        fill([(x+r*cos(i*pi/10),z+r*sin(i*pi/10)) for i in range(20)],m,y)
    def flake(x,z,r,a):
        for i in range(6):
            b = i*pi/3 + a
            def pos(f,t=0):
                return (x+r*(cos(b)*f-sin(b)*t), z+r*(sin(b)*f+cos(b)*t))
            line((x,z),pos(1),r*.06)
            for sign in (-1,1):
                line(pos(.56),pos(.785,.207*sign),r*.052,snow,-.005)
            dot(*pos(1),r*.071)
        dot(x,z,r*.258,snow)
        dot(x,z,r*.134,shadow,-.003)

    for side in (-1,1):
        for x,z,r,a in [(0,2.774*side-(.28 if side>0 else 0),.211,0),
                        (5.726*side,-.13,.182,pi/6)]:
            flake(x,z,r,a)
            for t in (-1,1):
                for i in range(3):
                    d = t*(.305+.091*i)
                    dot(x+d*cos(a*3),z+d*sin(a*3),.031-.008*i)
        for end in (-1,1):
            origin_z = 1.765 if end==1 else 1.955
            def corner(u,v):
                return (side*(5.08+u),end*(origin_z+v))
            # Holly sprigs turn with the rail, framing the corner snowflake.
            flake(*corner(.327,.399),.206,side*end*pi/12)
            for axis in (0,1):
                def place(t,j=0):
                    u = .715-.388*(1-t)**3+j
                    v = .735-.388*(1-t)**3+j
                    return corner(.702-1.66*t,v) if axis else corner(u,.751-1.53*t)
                stem = [place(t/32) for t in range(33)]
                for p,q in zip(stem,stem[1:]):
                    line(p,q,.0105)
                for j in range(6):
                    t = .355+j*.102
                    s = (1 if j%2 else -1)
                    d = .094*(1-.064*j)*s
                    fill([place(t),place(t+.022,d*.68),place(t+.098,d),
                          place(t+.069,d*.40)],gold,-.005)
                for t,o,r in [(.269,-.062,.039),(.312,-.121,.045),(.323,-.03,.032)]:
                    dot(*place(t,o),r+.012,gold)
                    dot(*place(t,o),r,berries,-.003)
    for finish,(vs,fs) in stitches.items():
        mesh('Snow and holly embroidery',vs,fs,finish)


# Restrict material finishing to the furniture, independent of which other
# ornaments have already been built in the shared authoring namespace.
room_materials, MAT = MAT, {}
december_table()
room_materials.update(MAT)
MAT = room_materials
del room_materials
