"""Sunlit garden clinic. Cycles detail pass on the supplied reception and island."""
def garden_clinic():
    rng=random.Random(611253)
    def shade(name):
        return MAT['Center '+name][0]
    def color(hex):
        return (*(linear(hex>>i & 255) for i in (16,8,0)),1)
    def lacquer(m,hex,rough=.33,coat=.44,glow=0):
        tree=m.node_tree
        b=tree.nodes.get('Principled BSDF')
        for link in list(tree.links):
            if link.to_node==b:tree.links.remove(link)
        b.inputs['Base Color'].default_value=m.diffuse_color=color(hex)
        b.inputs['Coat Weight'].default_value=coat
        b.inputs['Coat Roughness'].default_value=.6*rough
        b.inputs['Roughness'].default_value=rough
        b.inputs['Emission Color'].default_value=color(hex)
        b.inputs['Emission Strength'].default_value=glow
        return m
    red=lacquer(shade('carmine enamel'),0xb9071d,.237,.52)
    coral=lacquer(shade('highlight enamel'),0xdc2028,.25,.55)
    white=lacquer(shade('warm shell'),0xf3e9d7,.33,.35)
    shell=lacquer(shade('ceramic'),0xfff4ea,.29,.3)
    dark=lacquer(shade('deep blue'),0x13293e,.35,.22)
    slate=lacquer(shade('blue graphite'),0x284760,.32)
    steel=lacquer(shade('satin steel'),0x8da6b2,.24,.3)
    silver=lacquer(shade('trim alloy'),0xd0e2e4,.29)
    blue=lacquer(shade('display glass'),0x0595c7,.17,.74,.72)
    lit=lacquer(shade('indicator'),0x77feff,.27,.2,3.5)
    pearl=lacquer(shade('linework'),0xffebc9,.29,.32,3.8)
    pink=lacquer(shade('wait upholstery'),0xe55355,.49,.28)
    for n,c in [('limestone tile',0x9fbbb9),('gray tile',0x94b6b6),('cream tile',0xbcd2ce)]:
        lacquer(shade(n),c,.31,.28)
    lacquer(shade('tile grout'),0x99aeb1,.57,.08)
    deep=mat('Petrol accent',0x07457b,.36)
    cyan=mat('Porcelain ink',0x67cdda,.45,emit=.45)
    gold=mat('Orange dial',0xffa718,.34,emit=.24)
    def b(label,x,y,z,w,h,d,finish,r=.04):
        ob=box(label,x,y,z,w,h,d,finish,min(r,min(w,h,d)*.49))
        if r:ob.modifiers[0].segments=5
        return ob
    # Compress reception into the action frame. Move the side rooms to the
    # wings to open a pair of floor-to-ceiling windows over the gardens.
    for o in list(bpy.context.scene.objects):
        if o.type=='LIGHT':
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        k=o.name.removeprefix('Center: ').removeprefix('Center ')
        if k.startswith(('rear clinic','lower solid rear','horizontal red','thin light at top',
                         'rear wall consultation','consultation doorway','door display','blue frosted',
                         'clinic door','indicator over door','potted plant','lively lobby',
                         'panel fluting','Beaded edge','Playable boundary','Continuous dice floor')):
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        if k.startswith(('central reception','enamel eave','eave warm','upper wall')):
            o.location=xyz((0,-2.15,8.9))
        if k.startswith(('rear counter','reception counter','continuous front kick','front light rail',
                         'computer screen','terminal')):
            o.location=xyz((0,0,8.38))
        if k.startswith(('seat ','waiting bench')):
            o.location=xyz((0,0,1.45))
        if k.startswith('matte square'):
            mod=o.modifiers.new('Porcelain chamfer','BEVEL')
            mod.width=.014
            mod.segments=2
            mod.harden_normals=True
        if len(o.modifiers) and o.modifiers[0].type=='BEVEL':
            o.modifiers[0].segments=5

    # Continuous rolled lacquer shell with a shaded, slightly napped wool bed.
    wool=shade('fleet blue cloth')
    tree=wool.node_tree
    tree.nodes.clear()
    def node(name,x,y):
        n=tree.nodes.new('ShaderNode'+name)
        n.location=(x,y)
        return n
    link=tree.links.new
    output=node('OutputMaterial',380,190)
    velvet=node('BsdfPrincipled',60,190)
    link(velvet.outputs[0],output.inputs[0])
    velvet.inputs['Roughness'].default_value=.85
    velvet.inputs['Specular IOR Level'].default_value=.15
    pos=node('NewGeometry',-1450,190).outputs['Position']
    shape=node('VectorMath',-1220,190)
    shape.operation='MULTIPLY'
    shape.inputs[1].default_value=(1/6.8,1/4.25,0)
    link(pos,shape.inputs[0])
    dist=node('VectorMath',-1020,190)
    dist.operation='LENGTH'
    link(shape.outputs[0],dist.inputs[0])
    ramp=node('ValToRGB',-810,190)
    ramp.color_ramp.elements[0].color=color(0x2372a1)
    ramp.color_ramp.elements[1].color=color(0x0c305e)
    link(dist.outputs['Value'],ramp.inputs[0])
    nap=node('TexNoise',-835,-180)
    nap.inputs['Scale'].default_value=153
    nap.inputs['Detail'].default_value=2
    link(pos,nap.inputs[0])
    fiber=node('MixRGB',-431,190)
    fiber.blend_type='MULTIPLY'
    fiber.inputs[0].default_value=.77
    link(ramp.outputs[0],fiber.inputs[1])
    link(nap.outputs[0],fiber.inputs[2])
    link(fiber.outputs[0],velvet.inputs[0])
    prism('Porcelain island bed',roundrect(6.2,3.4,.89,1.21,28),-.26,-.01,wool)
    def trim(label,profile,finish):
        rows=[[(x,y,z) for x,z in roundrect(6.1218+r,3.32475+r*.884,.8892+r*.057,1.209-r*.072,32)]
            for r,y in profile]
        n=len(rows[0])
        mesh(label,[p for row in rows for p in row],[(a,a+n,b+n,b)
             for j in range(len(rows)-1) for i in range(n)
             for a,b in [(j*n+i,j*n+(i+1)%n)]],finish,True)
    trim('Carmine molded return',[(.59,-.32),(.655,-.27),(.68,-.18),(.68,.255),(.671,.319),
         (.635,.38),(.59,.411),(.521,.424),(.127,.424),(.069,.42),(.026,.394),(.005,.36),
         (0,.327),(0,-.26)],red)
    trim('Pewter strip',[(.681,.11),(.684,.124),(.684,.149),(.681,.154)],silver)
    trim('Diffuse edge',[(.68,.173),(.682,.177),(.682,.212),(.68,.216)],pearl)
    trim('Shoulder band',[(.545,.421),(.535,.43),(.487,.43),(.476,.421)],white)
    trim('Rear diffuser',[(.009,.258),(-.001,.26),(-.003,.283),(.007,.285)],cyan)
    trim('Thread',[(.121,.421),(.108,.431),(.089,.431),(.078,.421)],coral)

    def line(w,d,rx,rz,width,h,m):
        def path(offset):
            return [(x,z-.32*max(0,z)/d) for x,z in roundrect(w-offset,d-offset,rx-offset,rz-offset,30)]
        ring('Painted pinstripe',path(0),path(width),h-.006,h,m)
    line(5.91,2.943,.749,.921,.031,-.007,cyan)
    line(5.826,2.86,.669,.84,.014,-.006,deep)
    for sign in (-1,1):
        for k in range(4):
            z=sign*3.573
            for side in (-1,1):
                b('Island status',side*(4.43+k*.205),.431,z,.133,.032,.063,
                  pearl if k==3 else coral,.015)
        for side in (-1,1):
            x=5.26*side
            z=2.043*sign-(.29 if sign==1 else 0)
            for k in range(4):
                angle=.22+.38*k
                cyl('Textile dot',x+.432*side*cos(angle),-.007,z+.563*sign*sin(angle),
                    .045,.008,cyan,20)
        for k in range(6):
            x=sign*(4.07+k*.163)
            b('Light on leg',x,-2.48,3.061,.096,.042,.016,lit if k%3==0 else steel,.007)
        b('Recessed chrome face',sign*4.98,-1.546,3.493,1.12,.25,.035,silver,.02)
        for k in range(4):
            b('Key cap',sign*(4.67+k*.21),-1.54,3.534,.169,.146,.036,(slate,slate,cyan,gold)[k],.016)

    # The raised reception fascia wraps around a pair of daylight atriums.
    b('Tower',0,4,-11.89,9.94,14.61,.598,white,.26)
    b('Tower crown',0,6.61,-11.43,9.78,.576,.563,red,.184)
    b('Tower channel',0,6.206,-11.412,9.26,.1,.57,pearl)
    b('Tower line',0,4.96,-11.475,9.38,.511,.5,silver,.13)
    b('Glossy soffit',0,3.833,-11.04,9.7,.719,1.478,red,.227)
    b('Halo wash',0,3.661,-10.29,8.75,.096,.052,pearl,.021)
    b('Recess backsplash',0,-.19,-11.172,8.85,2.045,.264,deep,.04)
    b('Rear pad',0,-.421,-10.955,5.413,1.352,.334,white,.15)
    for sign in (-1,1):
        for x in (3.161,3.545,3.929):
            b('Grooved channel',x*sign,-.145,-10.985,.255,1.572,.246,slate,.08)
        for y in (2.094,2.278,2.462):
            b('Signal dash',sign*2.82,y,-11.104,2.126,.069,.089,coral,.025)
        # Curved, tiered posts echo the profiled table edge.
        for x in (4.87,12.94):
            sx=x*sign
            cyl('Pillar',sx,2.68,-11.176,.512,12.36,white,48)
            for y,h,r,m in [(-2.847,1.026,.56,slate),(-2.316,.107,.574,pearl),(-2.19,.132,.58,silver),
                            (.85,.06,.528,silver),(2.26,2.57,.562,red),(3.63,.142,.57,pearl),
                            (4.205,.976,.526,white),(7.336,1.16,.57,red)]:
                cyl('Column sleeve',sx,y,-11.176,r,h,m,48)
            b('Warm column strip',sx,2.261,-10.602,.112,1.997,.061,pearl)
        b('Window seat',sign*9,-2.626,-11.78,8.02,1.581,1.25,white,.14)
        b('Window seat cap',sign*9,-1.818,-11.664,8.422,.227,1.369,red,.071)
        b('Window sill',sign*9,-1.644,-11.654,8.135,.129,.9,pearl)
        for x in (7.995,11.224):
            b('Steel frame',sign*x,2.565,-12.015,.087,8.325,.149,slate,.027)
        b('Horizontal frame',sign*9,4.746,-12.026,8.56,.091,.183,slate,.023)
        b('Rain canopy',sign*9,6.43,-11.806,8.78,1.009,1.568,red,.178)
        b('Daylight ribbon',sign*9,6.143,-11.007,8.27,.088,.169,pearl,.021)
        for x in (1.027,1.411,1.795):
            cyl('Counter switch',x*sign,-1.264,-7.72,.126,.083,red,24)
            cyl('Counter switch',x*sign,-1.217,-7.72,.094,.024,lit,24)
        for i in range(3):
            x=sign*(9.04+i*1.25)
            b('Raised seat cuff',x,-1.323,-7.619,.917,.066,.025,coral,.011)
            b('Seat welt',x,-2.139,-6.504,1.042,.036,.034,shell,.012)
        for x in (12.156,8.382):
            b('Armrest',x*sign,-1.861,-7.236,.149,.44,1.401,white,.072)
        for x in (6.277,12.403):
            xx=x*sign
            cyl('Pot base',xx,-2.599,-9.743,.581,1.503,white,40,.831)
            cyl('Red collar',xx,-1.927,-9.743,.828,.175,red,40)
            cyl('Pot rim',xx,-1.791,-9.743,.866,.119,white,40)
    for i in range(5):
        b('Reception keys',-.743+i*.37,-.427,-10.749,.25,.215,.136,
             (blue,blue,red,blue,blue)[i],.067)

    # Box out the outer bays, with continuous lighting along the soffits.
    b('Clerestory',0,8.611,-12.809,31,4.63,.442,white,.146)
    for sign in (-1,1):
        b('Side gallery',sign*14.74,3.618,-1.437,.55,14.562,23.27,white,.102)
        b('Kick plate',sign*14.11,-2.285,.05,.803,2.326,22.583,slate,.109)
        for y,h,z,w,m in [(-1.071,.091,.14,21.4,pearl),(-.894,.193,.14,21.4,red),
                             (1.977,.182,-.089,11.233,silver),(3.532,1.174,.065,10.425,red),
                             (4.256,.111,.114,10.066,pearl),(8.04,.772,.114,10.066,red)]:
            b('Border inlay',sign*14.158,y,z,.929,h,w,m,.043)
        for z in (-2.966,.344,3.622,6.924):
            b('Gallery support',sign*13.92,2.202,z,.734,10.98,.602,shell,.124)
            b('Corner light',sign*13.511,2.686,z,.108,3.442,.16,pearl,.049)
        for y in (7.533,8.114):
            b('Clinic clerestory',sign*9.09,y,-12.323,8.276,.176,.738,silver,.069)
        for i in range(7):
            b('Vent',sign*(1.51+.41*i),7.82,-11.502,.166,1.327,.347,steel,.072)

    # The two garden windows share a spring skyline. A graduated vertex
    # field behind the glass avoids noise from small emissive light sources.
    sky=bpy.data.materials.new('Garden sky')
    sky.use_nodes=True
    tree=sky.node_tree
    attr=tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Daylight'
    emit=tree.nodes.new('ShaderNodeEmission')
    tree.links.new(attr.outputs[0],emit.inputs[0])
    tree.links.new(emit.outputs[0],tree.nodes.get('Material Output').inputs[0])
    sky.cycles.emission_sampling='NONE'
    def backdrop(name,pts,faces,colors):
        ob=mesh(name,pts,faces,sky)
        ob.visible_shadow=False
        data=ob.data.color_attributes.new(name='Daylight',type='FLOAT_COLOR',domain='POINT')
        data.data.foreach_set('color',[n for entry in colors for n in (*entry,1)])
    def band(name,z,rows):
        n=len(rows)
        vs=[(x,y,z) for x,y,_,_ in rows]+[(x,-8,z) for x,_,_,_ in rows]
        fs=[(i,i+n,i+n+1,i+1) for i in range(n-1)]
        backdrop(name,vs,fs,[c for _,_,c,_ in rows]+[c for _,_,_,c in rows])
    band('Summer sky',-20,[(x,9,(.003,.32,1.41),(2.18,3.77,4.1)) for x in (-27,27)])
    # Puffy banks of cloud, with shaded edges, above the hills.
    def cloud(name,x,y,z,w,h,high,low):
        n=28
        out=[(x+w*cos(i*pi*2/n),y+h*sin(i*pi*2/n),z) for i in range(n)]
        col=[tuple(l+(u-l)*(.5+.5*sin(i*pi*2/n)) for u,l in zip(high,low)) for i in range(n)]
        backdrop(name,out+[(x,y,z)],[(i,(i+1)%n,n) for i in range(n)],col+[high])
    for i in range(38):
        x=rng.uniform(-20,20)
        y=rng.uniform(.75,5.57)
        for j in range(6):
            cloud('Cloud',x+rng.uniform(-1.85,1.85),y+rng.uniform(-.3,.3),
                -19.8+i*.011+j*.001,rng.uniform(.43,1.32),rng.uniform(.33,1.099),
                (3.48,4.1,4.6),(1.47,2.52,3.07))
    for i in range(3):
        band('Distant hill',-18.9+i*.42,[(x, .73-i*.69+sin(x*1.2+.5*i)*.568+sin(x*.79-i)*.66+
            rng.random()*.088,((.206,.652,.72),(.141,.625,.418),(.465,.794,.21))[i],
            (.227,.425,.448)) for x in [j*.078 for j in range(-252,253)]])
    for i in range(132):
        x=rng.uniform(-17.25,17.25)
        y=rng.uniform(-3.066,-1.69)+.357*sin(x)
        z=-16+i*.013
        r=rng.uniform(.21,.876)
        hi,lo=((.671,1.214,.236),(.104,.493,.23)) if i%4 else ((.852,1.23,.154),(.189,.394,.074))
        cloud('Box hedge',x,y,z,r,r,hi,lo)
    # The distant canopy is modelled from individual clusters of blossoms.
    for s in (-1,1):
        x=(11.371 if s==1 else 6.623)*s
        z=-14.59
        trunk=mat('Cherry bark',0x7d4031,emit=.6)
        for k in (-1,0,1):
            tube('Blossom branch',[(x,-3.8,z),(x,-1,z),(x+.926*k,.165,z),
                 (x+1.583*k,1.305,z)],.089,trunk)
            for i in range(31):
                a=rng.random()*2*pi
                r=rng.random()**.5
                u=x+1.64*k+1.147*r*cos(a)
                v=1.317+1.634*(1-abs(k))+.975*r*sin(a)
                q=rng.uniform(.193,.65)
                cloud('Blossoms',u,v,z+.1+i*.004+k*.00613,q*1.22,q,(2.34,.967,1.017),(.67,.113,.324))
    # Radiating ribbons with a raised midrib and wide split tips.
    greens=[mat('Clinic leaf '+str(j),c,.47) for j,c in enumerate(
        (0x317748,0x589736,0x77bb47,0xb7cd4e,0x267655))]
    pots=mat('Seed husks',0x301f15,.81)
    def fern(x,y,z,scale):
        cyl('Seed husks',x,y-.023,z,.79*scale,.08*scale,pots,48)
        for i in range(23):
            a=i*2.39996
            dx,dz=cos(a),sin(a)
            f=i/23
            h=(.85+2.44*f+rng.random()*.6)*scale
            w=(1.42-f)*rng.uniform(.72,1.09)*scale
            k=rng.uniform(.177,.338)*scale
            pts=[]
            for j in range(21):
                t=j/20
                spread=(.22*scale+w*t**1.66)
                depth=k*sin(pi*t)**.68
                for u in (-1,-.52,0,.52,1):
                    angle=a+.49*sin(t*3)
                    pts.append((x+spread*dx+depth*u*sin(angle),
                        y+h*t**.73-1.112*t**3*w-depth*abs(u)*.378,
                        z+spread*dz-depth*u*cos(angle)))
            mesh('Living plant',pts,[(j,j+5,j+6,j+1) for j in range(100) if j%5!=4],
                rng.choice(greens),True)
    for s in (-1,1):
        for x in (6.277,12.403):
            fern(s*x,-1.742,-9.743,1)
        x=s*10.01
        z=-.04
        cyl('Oversize planter',x,-2.367,z,.899,1.95,white,64,1.343)
        cyl('Oversize red trim',x,-1.641,z,1.301,.23,red,64,1.34)
        cyl('Trim lighting',x,-1.836,z,1.271,.067,pearl,64,1.30)
        fern(x,-1.408,z,1.63)

    def light(name,p,q,watts,tint,w,h):
        data=bpy.data.lights.new(name,'AREA')
        data.shape='RECTANGLE'
        data.color=tint
        data.energy=watts
        data.size=w
        data.size_y=h
        ob=bpy.data.objects.new(name,data)
        bpy.context.collection.objects.link(ob)
        ob.location=xyz(p)
        ob.rotation_euler=(Vector(xyz(q))-ob.location).to_track_quat('-Z','Y').to_euler()
    light('Main skylight',(-3.8,7,2.8),(.37,0,0),1134,(1,.87,.68),4.26,3.4)
    light('Floor bounce',(4.5,4,7),(2,-1,0),456,(.55,.75,1),7,4)
    light('Apron',(-2,.6,8.8),(0,-1.3,3.61),376,(.91,.83,.74),5,1.31)
    light('Desk wash',(0,6.284,-5.347),(0,.53,-11.24),710,(1,.78,.56),6,3.1)
    light('Work light',(0,1,-9.54),(0,-1.4,-8.2),84,(.42,.76,1),3,.566)
    for s in (-1,1):
        light('Window daylight',(s*9,2.173,-10.886),(s*3,0,-2),1350,(.51,.82,1),6.1,5.4)
        light('Reading',(s*9,5.866,-6.872),(s*10,-2,-7),633,(1,.81,.62),4,1.77)
        light('Skirting',(s*10,3,3.68),(s*7.584,-3.3,1.22),387,(.8,.83,.74),5,2)
        light('Wall',(s*10,5.94,-.94),(s*14,1,-8.491),712,(.65,.79,1),4,2.5)

garden_clinic()
