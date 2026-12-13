"""Close-up Cycles pass for the voxel workbench and timber workshop."""

def refine_workshop():
    rng=random.Random(71354)
    def material(label):
        return MAT['Workshop '+label][0]
    def shader(m):
        return m.node_tree.nodes['Principled BSDF']
    def beam_light(label,p,target,watts,color,w,h=None):
        data=bpy.data.lights.new(label,'AREA')
        data.energy=watts
        data.size=w
        data.color=color
        if h:
            data.shape='RECTANGLE'
            data.size_y=h
        else:
            data.shape='DISK'
        ob=bpy.data.objects.new(label,data)
        bpy.context.collection.objects.link(ob)
        ob.location=xyz(p)
        ob.rotation_euler=(Vector(xyz(target))-ob.location).to_track_quat('-Z','Y').to_euler()
    def fill(label,p,watts,color,radius=.37):
        data=bpy.data.lights.new(label,'POINT')
        data.energy=watts
        data.shadow_soft_size=radius
        data.color=color
        ob=bpy.data.objects.new(label,data)
        bpy.context.collection.objects.link(ob)
        ob.location=xyz(p)
    def bevel(obj,r):
        bevel=obj.modifiers.new('Chamfered corners','BEVEL')
        bevel.width=r
        bevel.segments=2
        bevel.harden_normals=True
        bevel.use_clamp_overlap=True
        return obj
    def cube(n,x,y,z,w,h,d,m,r=.02):
        return bevel(box(n,x,y,z,w,h,d,m),r) if r else box(n,x,y,z,w,h,d,m)

    # The physical bench remains in game coordinates. Bring the rear windows
    # and the shelves into the view of a seated player under the low rafters.
    names=['Workshop subfloor','Workshop nail on board','Workshop plank boards']
    for o in list(bpy.context.scene.objects):
        if o.type=='LIGHT':
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        if o.type!='MESH': continue
        name=o.name.split('.')[0]
        if name=='Workshop closed cabin roof':
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        high=max(v.co.y for v in o.data.vertices)
        if name in names:
            if name=='Workshop plank boards':
                bevel(o,.018)
            continue
        if high>4.2:
            for v in o.data.vertices:
                v.co.x*=.864
                v.co.y*=.625
                v.co.z=(v.co.z+3.36)*.88-3.36
            bevel(o,.035)
        elif name=='Playable boundary, furniture joinery':
            bevel(o,.061)
        elif not name.startswith(('Continuous','Beaded edge')):
            bevel(o,.038)

    oak,light,dark,bark=[material(i) for i in ('fresh oak','warmed oak','dark oak','bark edge')]
    iron,steel,copper=[material(i) for i in ('forged strap','hammered head','copper port')]
    stone,slate,coal=[material(i) for i in ('gray masonry','stone seam','basalt black')]
    jade,sea=[material(i) for i in ('cut diamond','diamond shine')]
    lamp,core=[material(i) for i in ('glowstone honey','glowstone pale')]
    fire,ember=[material(i) for i in ('forge fire','furnace ember')]
    birch=material('crafting cream')
    sky=material('dawn window')
    brass=mat('Alloy inlay',0xECA841,.27,.73)
    moss=material('moss mat')
    red=mat('Ruby crystal',0xBD1735,.22,.16,.42)
    mint=mat('Glowglass',0x5AFAED,.18,.22,1.9)
    green=mat('Deep emerald',0x087973,.22,.28,.38)
    ocher=mat('Ocher rug',0x803822,.83,kind='cloth')
    band=mat('Teal cloth binding',0x154044,.88,kind='cloth')
    stitch=mat('Flaxen stitch',0xDFAB56,.65,kind='cloth')

    # Add growth rings to the cut lumber, fines to the stone and a worn,
    # two-tone weave across the center of the green pad.
    for label,(m,desc) in MAT.items():
        nt=m.node_tree
        b=shader(m)
        if desc['kind']=='wood':
            b.inputs['Coat Weight'].default_value=.24
            b.inputs['Coat Roughness'].default_value=.34
            b.inputs['Roughness'].default_value=.52
        if desc['kind']=='metal':
            b.inputs['Metallic'].default_value=.78
            b.inputs['Roughness'].default_value=.36
        for n in nt.nodes:
            if n.type=='BUMP':
                n.inputs['Strength'].default_value=.31
                n.inputs['Distance'].default_value=.018 if desc['kind']=='stone' else .007
            if n.type=='MIX_RGB':
                n.inputs[0].default_value=.66
            if n.type=='TEX_NOISE':
                n.inputs['Distortion'].default_value=.95
                n.inputs['Scale'].default_value=3.2
            if n.type=='VECT_MATH' and desc['kind']=='wood':
                n.inputs[1].default_value=(.15,2.8,5.4) if m!=bark else (3.4,3.6,.22)
    for m,energy in [(jade,.75),(sea,1.24),(lamp,6.7),(core,14.8),(fire,16),(ember,4.8),
                     (sky,2.1),(material('cloud quartz'),2.79)]:
        b=shader(m)
        b.inputs['Emission Color'].default_value=m.diffuse_color
        b.inputs['Emission Strength'].default_value=energy
        m.cycles.emission_sampling='NONE'
    b=shader(moss)
    nt=moss.node_tree
    scale=nt.nodes.new('ShaderNodeVectorMath')
    scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(.163,.214,0)
    nt.links.new(nt.nodes.new('ShaderNodeNewGeometry').outputs['Position'],scale.inputs[0])
    radial=nt.nodes.new('ShaderNodeVectorMath')
    radial.operation='LENGTH'
    nt.links.new(scale.outputs['Vector'],radial.inputs[0])
    dyes=nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(radial.outputs['Value'],dyes.inputs[0])
    dyes.color_ramp.elements[0].color=(.026,.138,.097,1)
    dyes.color_ramp.elements[1].color=(.004,.038,.028,1)
    nt.links.new(dyes.outputs['Color'],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.97
    b.inputs['Specular IOR Level'].default_value=.09
    b.inputs['Sheen Weight'].default_value=.06
    b.inputs['Sheen Tint'].default_value=(.11,.4,.21,1)
    sky.diffuse_color=(.095,.451,.88,1)
    shader(sky).inputs['Emission Color'].default_value=sky.diffuse_color
    # Tiny square highlights keep the distant crowns distinct.
    for m in [material('light outdoor foliage'), material('open hillside'),material('dark outside foliage')]:
        b=shader(m)
        b.inputs['Emission Color'].default_value=m.diffuse_color
        b.inputs['Emission Strength'].default_value=.6

    # Bed and rim. Repeat the stepped diamond motif of the inlaid fasteners
    # in four L-shaped leather corner reinforcements and at the center marks.
    def stripe(w,d,rx,rz,y,thick,m):
        def path(inset):
            points=roundrect(w-inset,d-inset,rx-inset,rz-inset,10)
            # Move the embroidery clear of the near lip in perspective.
            return [(x,z-.212) for x,z in points] if y<0 else points
        ring('Inlaid border',path(0),path(thick),y-.004,y,m)
    stripe(6.69,3.807,.881,1.15,.432,.044,dark)
    stripe(6.59,3.720,.858,1.12,.434,.031,brass)
    stripe(6.28,3.46,.914,1.236,.432,.052,dark)
    stripe(6.215,3.404,.895,1.216,.432,.034,brass)
    stripe(5.81,2.772,.747,.914,-.006,.029,stitch)
    stripe(5.73,2.692,.695,.85,-.005,.018,stitch)

    for s in (-1,1):
        for t in (-1,1):
            for i in range(3):
                w=.082
                cube('Woven filigree',s*(5.32-i*.098),-.004,t*(2.18+i*.098)-.212,
                     w,.005,w,stitch,0)
            cube('Corner strake',s*5.66,.458,t*3.561,.44,.062,.64,iron)
            cube('Side strake',s*6.42,.458,t*2.11,.63,.062,.44,iron)
            for p,q in [(5.66,3.56),(6.42,2.11)]:
                cube('Copper washer',s*p,.495,t*q,.26,.038,.26,brass)
                cube('Peg',s*p,.516,t*q,.142,.057,.142,steel)
        for j in range(-3,4):
            x=1.47*j
            for i,w,m in [(0,.263,iron),(1,.184,brass),(2,.102,sea if j==0 else jade)]:
                box('Prismatic inlay',x,.431+i*.015,3.56*s,w,.021,w,m,.005,pi/4)
        for t in (-1,0,1):
            for i,w,m in [(0,.267,iron),(1,.18,brass),(2,.089,jade)]:
                box('Short edge sight',6.42*s,.434+i*.015,1.07*t,w,.023,w,m,.005,pi/4)
        for j in [-1,0,1]:
            w=.119 if j else .18
            box('Center stitch',.295*j,-.002,2.656*s-.212,w,.006,w,stitch,0,pi/4)
        cube('Iron cladding',5.66*s,.006,3.92,.436,.897,.107,iron)
        for y in [.31,-.251]:
            cube('Bench pins',5.66*s,y,3.998,.162,.13,.067,brass)
    cube('Brass apron piping',0,-.637,3.927,13.27,.043,.052,brass)
    for j in range(-4,5):
        cube('Sliding lock',j*1.389,-.35,4.035,.32,.172,.045,iron)
        cube('Brass stud',j*1.389,-.35,4.069,.101,.097,.041,brass)

    # Fringed textile with a stepped, loom-woven geometric repeat.
    cube('Kilim',0,-3.292,.42,15.62,.046,10.13,ocher)
    for s in (-1,1):
        cube('Indigo edge',s*7.24,-3.264,.42,.725,.013,9.76,band,0)
        cube('Indigo warp',0,-3.26,.42+s*4.55,15.21,.014,.683,band,0)
        for j in range(-15,16):
            a=j*.463
            for k,m in enumerate((stitch,band if j%2 else ocher)):
                w=.33-k*.149
                box('Kilim rosette',a,-3.245+.004*k,.42+s*4.55,w,.004,w,m,0,pi/4)
        for j in range(-8,9):
            box('Kilim border',s*7.24,-3.245,.42+j*.47,.272,.005,.272,stitch,0,pi/4)
        for j in range(-81,82):
            cube('Tassel',j*.094,-3.288,.42+5.108*s,.062,.018,rng.uniform(.13,.237),stitch,0)
        for x in (6.732,7.76):
            cube('Gold selvage',s*x,-3.249,.42,.046,.006,10,stitch,0)

    # A canopy of squared oak beams and hanging brass lanterns.
    for side in (-1,1):
        cube('Oak wall',side*13.251,3.5,5.93,1.29,14,15.40,dark)
        for k in range(-1,5):
            z=k*2.42
            cube('Oak post',side*12.52,3.4,z,.64,14,.71,bark)
            for h in (3.7,-.17):
                cube('Oak rail',side*12.34,h,z,.57,.24,2.42,light)

        for x,y,z,scale in [(side*5.76,3.48,-5.16,1.0),(side*10.42,2.26,-1.22,.813)]:
            for j in range(int((8.71-y)/.34)):
                w,d=(.073,.152) if j%2 else (.15,.075)
                cube('Short chain',x,y+j*.34+.614,z,w,.349,d,iron)
            def piece(h,w,a,m):
                cube('Cast lantern',x,y+h*scale,z,w*scale,a*scale,w*scale,m)
            piece(0,.893,1.161,lamp)
            piece(.04,.915,.761,core)
            for t in (-1,1):
                piece(.62*t,1.197,.166,iron)
                piece(.733*t,.908,.102,brass)
                piece(.84*t,.573,.12,iron)
                for u in (-1,1):
                    cube('Lantern post',x+t*.483*scale,y,z+u*.483*scale,
                         scale*.115,scale*1.21,scale*.112,iron)
            for yj in (-.399,.399):
                for a in (-1,1):
                    cube('Cell border',x,y+yj*scale,z+a*.472*scale,1.05*scale,.066,.075,brass)
            fill('Lantern spill',(x,y-.74,z),81*scale,(1,.407,.053),.77)
        fill('Torch glow',(side*5.14,2.68,-11.72),132,(1,.37,.073))
        fill('Wall lamp',(side*11.41,2.83,-4.88),106,(1,.42,.095))
        cube('Sill pot',side*3.405,.48,-12.07,.651,.56,.635,copper)
        cube('Copper lip',side*3.405,.818,-12.07,.754,.142,.738,brass)
        for i in range(9):
            cube('Sprouts',side*3.405+rng.uniform(-.306,.306),1.04,-12.07+rng.uniform(-.18,.18),
                 .163,rng.uniform(.28,.95),.219,material('light outdoor foliage'))
    cube('High roof',0,11.7,-1.5,27.87,.441,24.49,dark)
    cube('Lintel wall',0,10.01,-13.56,28,3.38,.58,dark)
    for s in (-1,1):
        cube('Upper wall',s*13.005,9.88,-1.06,1.24,3.91,24.55,dark)
        for j in range(7):
            cube('Rafter tie',s*12.339,9.32,-12.1+j*3.08,.51,3.84,.74,bark)
    # Distant blocks are tinted by the valley haze. Leave the sky visible
    # between the two crowns and along the top of the window.
    for i,(start,height,code) in enumerate([
        (-5.0,2.18,0x79B4B3),(-1.5,1.03,0x678F97),(2.6,2.42,0x87B7A2)]):
        hill=mat('Watercolor hills '+str(i),code,.9,0,.82)
        for k in range(7):
            h=height-.374*abs(k-3)+rng.uniform(-.16,.19)
            cube('Distant hill',start+(k-3)*.86,h-1.35,-19.38+i*.115,.912,2.7,.24,hill)
    for i in range(21):
        side=(-1,1)[i%2]
        cube('Canopy glint',side*rng.uniform(2.33,3.48),rng.uniform(1.81,3.26),-15.19,
             .23,.192,.189,material('light outdoor foliage'))
    beam_light('Sky on hills',(0,9,-15.16),(1,1.55,-18.23),604,(.52,.76,1),6.95)
    for z in (-8.65,-4.4,1.6):
        cube('Ceiling tie',0,11.1,z,27,.47,.58,dark)
    for z in (-1.22,-5.16):
        cube('Lantern hanger',0,10.97,z,27,.43,.45,bark)
        for s in (-1,1):
            x=s*(5.76 if z < -2 else 10.42)
            cube('Upper hanger',x,9.62,z,.145,2.56,.17,iron)
    for j in range(9):
        for i in [-1,1]:
            cube('Hanging vine',i*(3.71+rng.uniform(-.38,.16)),5.71-.199*j,-12.42,
                 rng.uniform(.154,.35),.24,.181,material('dark outside foliage'))

    # Ember-filled alcove and stepped chimney.
    for j in range(9):
        cube('Flue course',-8.48,.41+.644*j,-9.94,2.15,.127,1.617,iron if j%3==0 else stone)
    for i in range(21):
        size=rng.uniform(.02,.081)
        cube('Flying ash',rng.uniform(-9.42,-7.62),rng.uniform(-2.1,1.03),rng.uniform(-8.46,-8.04),
             size,size,size,core,0)
    fill('Bellows',(-8.49,-1.97,-8.63),164,(1,.136,.021))
    fill('Glow on floor',(-8.47,-1.36,-7.56),84,(1,.25,.049))
    # A small bench for colored crystal samples and alchemist's bottles.
    for side in (-1,1):
        x=9.32*side
        cube('Stock box',x,-2.224,-.54,2.224,2.22,2.22,oak)
        for k in range(6):
            cube('Crate slats',x,-3.14+k*.347,.604,2.237,.307,.105,light if k%2 else oak)
        cube('Crate lid',x,-1.08,-.54,2.37,.194,2.371,dark)
        for sign in (-1,1):
            cube('Angle iron',x+.91*sign,-2.164,.677,.239,2.208,.17,iron)
            for dy in (-.794,.811):
                cube('Nailhead',x+.91*sign,-2.164+dy,.778,.129,.128,.068,steel)
        for i in range(3):
            for j in range(3):
                cube('Crate bead',x+.635*(i-1),-.97,-.54+(j-1)*.631,.594,.047,.588,light,.015)
        for k in range(9):
            xx=x+rng.uniform(-.656,.656)
            zz=-.54+rng.uniform(-.647,.647)
            h=rng.uniform(.741,1.62)*(1-.26*abs(x-xx))
            if side>0:
                gem=rng.choice([jade,green,jade])
                cube('Raw crystal',xx,h*.5-.95,zz,.313,h,.31,gem)
                cube('Crystal tip',xx,h-.89,zz,.201,.19,.215,mint)
            else:
                cube('Cut grass',xx,h*.5-.95,zz,.17,h,.23,material('light outdoor foliage'))
                if k%2:
                    cube('Flower',xx,h-.91,zz,.36,.34,.36,red)
                    cube('Pollen',xx,h-.908,zz+.19,.135,.142,.074,brass)
    fill('Aqua spill',(9.36,.31,.37),111,(.042,.87,.96))
    for j in range(5):
        x=7.25+j*.927
        h=rng.uniform(.473,.912)
        for off,w,d,m in [(0,.451,h,[red,jade,brass,mint,red][j]),
                           (h*.53,.244,.198,brass),(h*.8,.206,.26,light)]:
            cube('Sample bottle',x,1.76+.5*h+off,-10.92,w,d,w,m)
    fill('Shelf lights',(9.026,2.7,-10.44),74,(.16,.72,1))

    # Long shafts of morning light through the open windows; warm key on
    # the playing surface and cool blue sheen along the far rim.
    beam_light('Sun on hillside',(-7,9,-14),(2,.14,-19),1370,(1,.816,.47),4)
    beam_light('Blue sky',(0,3.5,-12.15),(0,-2,0),1410,(.265,.71,1),7,4.1)
    beam_light('Golden shaft',(1.715,4.36,-12.28),(-4.8,-2.94,1.24),1176,(1,.721,.353),1.14)
    beam_light('Key',(-3.4,7.42,2.69),(0,-.12,.48),920,(1,.867,.681),5.72)
    beam_light('Soft return',(4.41,6.4,5.32),(0,0,.19),260,(.37,.64,1),5.27)
    beam_light('Apron',(-1,1.2,8.79),(0,-1.32,3.7),151,(1,.573,.252),4.97,1.21)
    for s in (-1,1):
        beam_light('Window jamb',(s*8,4.04,-7.68),(s*7,3,-12),158,(1,.521,.191),4.2)
        beam_light('Side bounce',(s*9.61,3.67,3),(s*8,-1,0),124,(1,.756,.54),4.38)
        beam_light('Lamp light',(s*5.64,4.84,-3.41),(s*7.22,8.6,-5.5),115,(1,.62,.34),3.43)

refine_workshop()
