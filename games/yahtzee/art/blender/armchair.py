"""Hand-tufted reading chairs and a draped woollen tartan for the Christmas parlor."""
def reading_chairs():
    def upholstery(name, color, plaid=False):
        leather = mat(name, color)
        tree = leather.node_tree
        b = tree.nodes.get('Principled BSDF')
        wire = tree.links.new
        def node(kind,x,y,**attrs):
            o = tree.nodes.new('ShaderNode'+kind)
            o.location=(x,y)
            for k,v in attrs.items():
                setattr(o,k,v)
            return o

        coords=node('TexCoord',-1380,80).outputs['Object']
        mottling=node('TexNoise',-1160,260)
        mottling.inputs['Scale'].default_value=4
        mottling.inputs['Detail'].default_value=5
        wire(coords,mottling.inputs['Vector'])
        if plaid:
            pattern=node('VertexColor',-840,490)
            pattern.layer_name='Tartan'
            dye=pattern.outputs['Color']
            b.inputs['Sheen Weight'].default_value=.58
            b.inputs['Sheen Roughness'].default_value=.73
            b.inputs['Sheen Tint'].default_value=(.45,.32,.18,1)
            grain=node('TexNoise',-1120,-260)
            grain.inputs['Scale'].default_value=88
            grain.inputs['Detail'].default_value=2.2
            detail=grain.outputs['Fac']
            b.inputs['Roughness'].default_value=.85
        else:
            tint=node('ValToRGB',-840,290)
            for p,f in zip(tint.color_ramp.elements,[.45,1.57]):
                p.position=.18 if f<1 else .78
                p.color=tuple(c*f for c in leather.diffuse_color[:3])+(1,)
            wire(mottling.outputs['Fac'],tint.inputs['Fac'])
            dye=tint.outputs['Color']
            grain=node('TexVoronoi',-1120,-260,feature='DISTANCE_TO_EDGE')
            grain.inputs['Scale'].default_value=74
            detail=grain.outputs['Distance']
            vary=node('Math',-440,-200,operation='MULTIPLY_ADD')
            vary.inputs[1].default_value=.26
            vary.inputs[2].default_value=.29
            wire(mottling.outputs['Fac'],vary.inputs[0])
            wire(vary.outputs[0],b.inputs['Roughness'])
            b.inputs['Coat Weight'].default_value=.23
            b.inputs['Coat Roughness'].default_value=.22
        wire(coords,grain.inputs['Vector'])
        pores=node('Bump',-435,-420)
        pores.inputs['Strength'].default_value=.44 if plaid else .29
        pores.inputs['Distance'].default_value=.025 if plaid else .013
        wire(detail,pores.inputs['Height'])
        wire(pores.outputs['Normal'],b.inputs['Normal'])
        mix=node('MixRGB',-470,290,blend_type='MULTIPLY')
        mix.inputs[0].default_value=.3 if plaid else .18
        wire(dye,mix.inputs[1])
        wire(detail,mix.inputs[2])
        wire(mix.outputs[0],b.inputs['Base Color'])
        return leather

    oxblood=upholstery('Chestnut aniline leather',0x863424)
    tobacco=upholstery('Tobacco saddle leather',0x682914)
    plaid=upholstery('Worsted Highland check',0xF6EAC6,True)
    piping=mat('Burgundy piping',0x481B15,.45)
    studs=mat('Hammered nailhead',0xd59144,.21,.83)
    feet=mat('Ebonized bun feet',0x39140F,.32,kind='wood')
    cream=mat('Wool tassel',0xEEE0C7,.84,kind='cloth')
    berry=mat('Garnet yarn',0x9C1712,.84,kind='cloth')
    rng=random.Random(9932)

    def rounded(center,dims,color,r):
        ob=box('Upholstery',*center,*dims,color,bevel=r)
        ob.modifiers[0].segments=7
        ob.modifiers.new('Panel shading','WEIGHTED_NORMAL')
        for p in ob.data.polygons:
            p.use_smooth=True

    def patch(name,fn,w,h,color):
        vs=[fn(i/w,j/h) for j in range(h+1) for i in range(w+1)]
        fs=[(i,i+1,i+w+2,i+w+1) for i in range((w+1)*h) if i%(w+1)!=w]
        return mesh(name,vs,fs,color,True)

    def sweep(name,profile,center,color):
        x,z=center
        vs=[(x+r*cos(j*pi/24),y,z+r*sin(j*pi/24)) for y,r in profile for j in range(48)]
        fs=[(a,a+48,b+48,b) for i in range(len(profile)-1) for j in range(48)
            for a,b in [(48*i+j,48*i+(j+1)%48)]]
        mesh(name,vs,fs,color,True)

    def blanket():
        # Cross section follows the seat, climbs the inside of the roll,
        # wraps around its crown and falls freely outside the chair.
        path=[(.10,-1.39),(.28,-1.37),(.64,-1.29),(.90,-1.18),
              (1.10,-1.03),(1.18,-.74),(1.15,-.47),(1.076,-.23)]
        for i in range(17):
            a=pi-(i/16)*pi
            path.append((1.65+.565*cos(a),-.122+.587*sin(a)))
        path += [(2.226,-.29),(2.24,-.51),(2.261,-.84),(2.302,-1.18),
                 (2.317,-1.45),(2.312,-1.77),(2.328,-1.99),(2.36,-2.11)]
        def drape(u,v):
            q=v*(len(path)-1)
            i=min(int(q),len(path)-2)
            f=q-i
            x,y=(a+f*(b-a) for a,b in zip(path[i],path[i+1]))
            lower=max(0,2*v-1)
            fold=sin(26*u+4*v)+.55*sin(15*u-3*v)+.21*sin(42*u+v*8)
            x+=(.044+fold*.063)*lower - max(0,.43-v)*.084*fold
            y+=.052*fold+.064*(u-.5)+.05*sin(v*9+u*2)
            y+=.54*max(0,v-.67)*sin(u*4.8+.3)
            z=-.404+u*1.90+sin(v*6+.24)*.08+sin(v*13+u*8)*.024
            return x,y,z
        width,height=136,288
        cloth=patch('Draped throw',drape,width,height,plaid)
        def stripe(pos):
            d=abs(pos%1-.5)
            if d<.046:return (1,.746,.388)
            if d<.138:return (.027,.047,.058)
            if d<.167:return (.884,.691,.442)
            if d<.279:return (.052,.132,.107)
            if d<.31:return (.01,.036,.035)
            if d<.46:return (.678,.034,.013)
            return (.94,.691,.4)
        colors=[]
        for j in range(height+1):
            warp=stripe(j/53)
            for i in range(width+1):
                weft=stripe(i/48)
                weight=.36 if (i+j)%2 else .64
                colors.extend([a*weight+b*(1-weight) for a,b in zip(weft,warp)]+[1])
        data=cloth.data.color_attributes.new(name='Tartan',type='FLOAT_COLOR',domain='POINT')
        data.data.foreach_set('color',colors)
        solid=cloth.modifiers.new('Wool selvedge','SOLIDIFY')
        solid.thickness=.014
        for u in (0,1):
            tube('Blanket edge',[drape(u,i/96) for i in range(97)],.015,cream)
        for i in range(64):
            x,y,z=drape(i/64,1)
            length=rng.uniform(.149,.265)
            tube('Tassel',[(x+.013*sin(a+i),y-a*length/4,z+.022*sin(.8*a+i))
                           for a in range(5)],.016,cream if i%6<4 else berry)

    def chair(right):
        leather=oxblood if right else tobacco
        # Rounded base deck, crown seams and turned hardwood feet.
        rounded((0,-2.43,.016),(3.84,.76,3.541),leather,.21)
        rounded((0,-2.77,0),(3.69,.139,3.42),feet,.057)
        for sign in (-1,1):
            for side in (-1,1):
                loc=(sign*1.543,side*1.425)
                sweep('Foot', [(-3.39,.04),(-3.383,.116),(-3.278,.113),
                    (-3.207,.18),(-3.146,.223),(-3.061,.223),(-2.925,.134),
                    (-2.895,.225),(-2.725,.227)],loc,feet)
                sweep('Castor',[(-3.399,.005),(-3.397,.082),(-3.369,.118),
                    (-3.284,.13),(-3.262,.123),(-3.261,.046)],loc,studs)
        rounded((0,-1.817,.205),(2.82,.628,3.28),leather,.254)
        for height in (-2.603,-2.26,-1.995,-1.64):
            if height < -2.1: w,d,z=1.907,1.766,.016
            else: w,d,z=1.392,1.623,.205
            pts=[(u,height+.003*sin(v*7+u*5),z+v) for u,v in roundrect(w,d,.263,.251,13)]
            tube('Sewn welting',pts+[pts[0]],.022,piping,8)
        for i in range(-11,12):
            sphere('Deck tack',.149*i,-2.541,1.787,.026,.026,.016,studs,10,6)

        # The flaring, tilted chair back is quilted between the covered
        # buttons. Two oblique families of pinches meet at every button.
        def back(u,v,depth=0):
            x=(2*u-1)*(1.593+.27*v)
            y=3.154*v-1.94-.118*(u*2-1)**4
            z=-1.036-.36*v+.18*(x/1.8)**2
            return (x,y,z+depth)
        def tuck(u,v):
            x=(u-.5)*5
            y=v*5
            p=abs(sin(pi*(x+y)))
            q=abs(sin(pi*(x-y)))
            depth=.193*(p*q)**.445+.043*(p*q)**.1
            depth+=.005*sin(x*61+y*47)*math.exp(-4*p*q)
            return back(u,v,depth)
        patch('Deep diamond tufting',tuck,180,180,leather)
        for i in range(-4,5):
            for j in range(1,10):
                if (i+j)%2:continue
                sphere('Covered button',*back(.5+i*.1,j*.1,.052),.067,.067,.054,piping,14,8)
        for v in (0,1):
            patch('Back edge',lambda u,t: back(u,v,-t*.403),40,3,leather)
        patch('Backing hide',lambda u,v: back(1-u,v,-.395),30,20,leather)
        for u in (0,1):
            patch('Boxed corner',lambda t,v: back(u,v,-t*.397),4,15,leather)
            tube('Side wing',[back(u,i/27,-.152) for i in range(28)],.205,leather,32)
            tube('Side piping',[back(u,i/27,.052) for i in range(28)],.019,piping,8)
        tube('Crown roll',[back(i/50,1,-.176) for i in range(51)],.274,leather,36)
        tube('Edge piping',[back(i/50,1,.097) for i in range(51)],.022,piping,8)
        for side in (-1,1):
            sphere('Crown end',*back(.5+.5*side,1,-.176),.221,.273,.274,leather,24,16)
            x=side*1.65
            rounded((x,-1.31,.093),(.652,2.48,3.451),leather,.228)
            # Fat rolled scrolls with ticking and brass nailheads on the end.
            def roll(a,t):
                radius=.489-.042*abs(t)**7+.012*cos(t*4)
                y=-.22+.032*t+.172*(1-t)**2+.35*max(0,.5-t)**2
                return x+radius*cos(a),y+radius*sin(a),-1.33+3.141*t
            patch('Scroll arm',lambda u,v:roll(2*pi*u,v),52,32,leather)
            sphere('Rolled end',x,-.188,1.811,.454,.452,.078,leather,36,16)
            tube('Arm tape',[roll(2*pi*i/64,1) for i in range(65)],.022,piping,8)
            for i in range(18):
                a=i*pi/9
                sphere('Brass tack',x+.373*cos(a),-.188+.373*sin(a),
                       1.867,.034,.034,.023,studs,11,7)
            for i in range(10):
                for dx in (-.211,.211):
                    sphere('Brass tack',x+dx,-.733-i*.162,1.824,.031,.031,.021,studs,10,6)
        if right:
            blanket()

    for right in (True,False):
        start=set(bpy.context.scene.objects)
        chair(right)
        x,z,yaw=(8.35,-5.53,-.66) if right else (-10.13,-.6,.75)
        for ob in set(bpy.context.scene.objects)-start:
            ob.location=xyz((x,0,z))
            ob.rotation_euler.z=yaw

reading_chairs()
