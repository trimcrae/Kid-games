"""Rain-soaked market streets and the illuminated service island in the Neon Alley."""

def rainy_night():
    rng=random.Random(17823)
    rand=rng.uniform
    choose=rng.choice
    # Open the metro gate to an elevated street beyond the original pit.
    closed=('Ceiling','Rear ','Window ','Distant ','Depth behind','Transit ','Gate standby','Sodium wash')
    for obj in list(bpy.context.scene.objects):
        if obj.type=='LIGHT' or obj.name.startswith(closed):
            bpy.data.objects.remove(obj,do_unlink=True)
        elif obj.name.startswith(('Service island','Foundation','Pillar foot','Front dark','Panel control','Playable boundary','Beaded edge','Refrigerated','Wall cabinet dark')):
            mod=obj.modifiers.new('Machined fillet','BEVEL')
            mod.width=.042 if not obj.name.startswith('Beaded') else .011
            mod.segments=4
            mod.harden_normals=True

    def get(name):
        return MAT['bay_'+name][0]
    def principled(m):
        return m.node_tree.nodes['Principled BSDF']
    def glow(name,rgb,energy):
        m=mat('Market '+name,rgb,.4,0,energy)
        m.cycles.emission_sampling='NONE'
        return m

    peach=glow('Veranda bulbs',0xff7230,11)
    pink=glow('Cherry',0xff0c79,10)
    violet=glow('Ultraviolet',0x9f44ff,12)
    lake=glow('Sky',0x259bff,13)
    cyan=glow('Neon mint',0x22efff,9)
    jade=glow('Turquoise',0x14f8db,3.5)
    gold=glow('Mandarin',0xffae4e,5.6)
    lime=glow('Signal',0xe4ff60,4.4)
    paper=glow('Paper lantern',0xff4030,4.3)
    cotton=glow('Ivory strips',0xfdeada,3.9)
    tracery=glow('Edge marks',0xff98a9,.66)
    glass=mat('Street glass',0x29204d,.155,.67)
    alloy=mat('Anodised aluminium',0x566584,.21,.79)
    tile=mat('Jade enamel',0x1b565d,.26,.46)
    signal=mat('Painted uprights',0xdb4436,.32,.21)
    soot=mat('Wire insulation',0x171725,.25,.2)
    subway=mat('Matte housings',0x14142c,.48,.31)
    wet_steel=get('steel')
    concrete=get('concrete')
    felt=get('playcloth')
    silver=get('worn_edges')
    iron=get('gunmetal')

    # Micro-scratches in painted steel, silvered edge wear and differently
    # sized puddles of water between the coarse areas of the road surface.
    for m in [concrete,get('resin_floor'),wet_steel,get('heat_browned'),iron,silver,get('duct_bronze'),get('masonry'),felt]:
        street=m in (concrete,get('resin_floor'))
        cloth=m==felt
        b=principled(m)
        tree=m.node_tree
        link=tree.links.new
        geo=tree.nodes.new('ShaderNodeNewGeometry')
        grain=tree.nodes.new('ShaderNodeTexNoise')
        link(geo.outputs['Position'],grain.inputs['Vector'])
        grain.inputs['Scale'].default_value=170 if cloth else 8.4 if street else 48
        grain.inputs['Detail'].default_value=3.1
        grain.inputs['Distortion'].default_value=.31
        bump=tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.25 if street else .16
        bump.inputs['Distance'].default_value=.024 if street else .006
        link(grain.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs['Normal'],b.inputs['Normal'])
        if street:
            mist=tree.nodes.new('ShaderNodeTexNoise')
            mist.inputs['Scale'].default_value=.52
            mist.inputs['Detail'].default_value=6
            mist.inputs['Distortion'].default_value=.32
            link(geo.outputs['Position'],mist.inputs['Vector'])
            ramp=tree.nodes.new('ShaderNodeValToRGB')
            ramp.color_ramp.elements[0].position=.44
            ramp.color_ramp.elements[0].color=(.48,.48,.48,1)
            ramp.color_ramp.elements[1].position=.56
            ramp.color_ramp.elements[1].color=(.069,.069,.069,1)
            link(mist.outputs['Fac'],ramp.inputs[0])
            link(ramp.outputs[0],b.inputs['Roughness'])
            b.inputs['Metallic'].default_value=.43
            b.inputs['Coat Weight'].default_value=.2
            b.inputs['Coat Roughness'].default_value=.13
        elif cloth:
            b.inputs['Base Color'].default_value=(.106,.021,.115,1.)
            for l in list(b.inputs['Base Color'].links):
                tree.links.remove(l)
            b.inputs['Specular IOR Level'].default_value=.1
            b.inputs['Sheen Weight'].default_value=.108
            b.inputs['Sheen Tint'].default_value=(.67,.12,.63,1)
        else:
            b.inputs['Roughness'].default_value=.215 if m!=iron else .36
            b.inputs['Metallic'].default_value=.72 if m!=silver else .95
            b.inputs['Coat Weight'].default_value=.19
            b.inputs['Coat Roughness'].default_value=.124
    for name in ['hot_pink','cool_violet','sign_blue','sodium']:
        principled(get(name)).inputs['Emission Strength'].default_value=3.8
        get(name).cycles.emission_sampling='NONE'

    def line(path,size,m):
        return tube('Neon flex',path,size,m,8)
    def lit(origin,target,power,rgb,w,h):
        data=bpy.data.lights.new('Reflected light','AREA')
        data.shape='RECTANGLE'
        data.size,data.size_y=w,h
        data.energy,data.color=power,rgb
        ob=bpy.data.objects.new('Reflected light',data)
        bpy.context.collection.objects.link(ob)
        ob.location=xyz(origin)
        ob.rotation_euler=(Vector(xyz(target))-ob.location).to_track_quat('-Z','Y').to_euler()
    def lamp(s,x,y,z,d):
        # Ribbed lanterns with lacquered necks.
        sphere('Lantern silk',x,y,z,d*.356,d*.51,d*.356,s,20,12)
        for t in range(-6,7):
            r=.361*d*sqrt(1-(t/6.55)**2)
            cyl('Bamboo rib',x,y+t*d*.077,z,r,d*.008,iron,20)
        for side in (-1,1):
            cyl('Lantern collar',x,y+side*d*.47,z,d*.166,d*.12,soot,20)
        cyl('Fringe',x,y-d*.66,z,.027,d*.29,signal,8,.061)

    # Frosted rose scoring surface, inset light pipe, offset etched rules.
    for w,d,y,rx,rz,r,m in [(6.306,3.497,.417,.96,1.23,.024,pink),
                            (6.57,3.714,.42,.89,1.15,.037,iron),
                            (6.586,3.732,.424,.89,1.15,.009,alloy),
                            (6.747,3.88,.157,.923,1.16,.044,cyan),
                            (6.746,3.88,.236,.923,1.16,.046,iron),
                            (6.746,3.88,-.132,.923,1.16,.114,iron),
                            (6.57,3.64,-.52,.782,1.1,.024,pink),
                            (5.833,2.743,-.018,.664,.682,.018,tracery),
                            (5.903,2.811,-.017,.739,.757,.014,tracery)]:
        path=[(x,y,z) for x,z in roundrect(w,d,rx,rz,30)]
        line(path+[path[0]],r,m)
    for s in (-1,1):
        for k in range(-14,15):
            x=k*.39
            cyl('Hex fastener',x,.427,s*3.67,.054,.016,silver,6)
            cyl('Hex socket',x,.44,s*3.67,.028,.009,iron,6)
        for k in range(-6,7):
            cyl('Hex fastener',s*6.54,.427,k*.347,.054,.016,silver,6)
            cyl('Hex socket',s*6.54,.44,k*.347,.028,.009,iron,6)
        for end in (-1,1):
            for k in range(6):
                x=s*(4.08+.158*k)
                beam('Slotted insert',(x,.425,end*3.53),(x+.119*s,.425,end*3.78),.064,cyan if k<4 else iron,.061)
            for n in range(3):
                q=.566-.107*n
                path=[(s*(5.1+q*cos(i*pi/32)),-.003,end*(2.076+q*sin(i*pi/32))) for i in range(17)]
                line(path,.013,tracery)
        line([(s*6.5,-.53,3.27),(s*6.5,-1.24,3.49),(s*6.21,-1.71,3.67),(s*6.21,-2.8,3.67)],.102,alloy)
        for k in range(4):
            box('Instrument bay',s*5.08,-1.14-.18*k,3.392,1.68,.089,.15,iron,.024)
            box('Indicator',s*5.09,-1.14-.18*k,3.485,1.38,.034,.046,pink if not k else cyan)
        box('Foundation guide',s*5.12,-3.014,3.695,1.38,.058,.072,pink)
        for z in [-1.81,-1.39,-.98]:
            line([(s*6.14,-1,z),(s*7.03,-1.33,z),(s*7.23,-1.93,z),(s*7.6,-1.96,z),(s*9.94,-2.18,z)],.139,signal if z< -1.61 else alloy)
        for z in (1.4,3.1,4.8,6.5):
            box('Wayfinding stripes',s*8.94,-3.31,z,.084,.031,1.32,cyan if s<0 else pink)
        for y in (-2.52,-2.19):
            box('Inspection hatch',s*2.05,y,3.41,.88,.195,.13,alloy,.034)
            for k in range(7):
                box('Hatch slot',s*(1.78+.09*k),y,3.491,.031,.128,.05,soot)
        for i in range(5):
            z=i*.17
            path=[(s*6.25,-.99,1.96+z),(s*7.3,-1.69,1.81+z),
                  (s*7.85,-3.24,1.95+z),(s*9.45,-3.27,.9+z),(s*11,-3.26,-.27+z)]
            line(path,.073,soot if i else signal)
        for k in range(6):
            box('Drain cover',s*7.77,-3.30,-8+k*3,.19,.05,.99,cyan if s<0 else pink)
    lit((-3.33,7.28,2.55),(0,0,0),1150,(.82,.63,1),4,5)
    lit((4.8,4.05,1.15),(1.53,0,1),338,(1,.065,.42),4,1.6)
    lit((-.4,.6,8.56),(0,-1.27,3.58),182,(.61,.51,1),6,1.1)
    lit((-5.71,-1.54,4.37),(-5.55,-3.4,5.8),39,(.058,.76,1),1.4,.22)
    lit((5.71,-1.54,4.37),(5.55,-3.4,5.8),39,(1,.03,.26),1.4,.22)

    # Side stalls open onto the rainy shopping lane, with rolling shutters,
    # gridded windows, compressor fans and draped power leads.
    for s in [-1,1]:
        key,alt=(cyan,lake) if s<0 else (pink,violet)
        hue=(.024,.54,1) if s<0 else (1,.029,.29)
        x=s*11.76
        for j,z in enumerate([-25,-18.92,-12.84,-6.76,-.68,5.4]):
            box('Side arcade',s*13.58,.52,z,3.34,7.8,5.9,wet_steel)
            box('Inset shutter',s*11.85,-.73,z,.13,4.73,5.42,iron)
            for k in range(18):
                box('Roll slat',s*11.71,-2.81+.238*k,z,.139,.181,5.34,alloy if j%2 else tile)
            for k in [-1,1]:
                box('Cast jamb',s*11.67,-.53,z+k*2.713,.32,5.24,.223,signal if s>0 else alloy,.03)
                box('Neon jamb',s*11.46,-.53,z+k*2.764,.095,4.89,.073,key)
            box('Rain hood',s*10.94,2.174,z,2.34,.24,5.86,subway,.031)
            box('Rim light',s*9.75,2.201,z,.085,.121,5.81,key)
            box('Hood trim',s*9.73,2.028,z,.051,.052,5.83,alloy)
            for i in range(4):
                box('Cable carrier',s*(10.24+.36*i),2.346,z,.12,.111,5.76,wet_steel)
            box('Cool light',s*11.21,1.974,z,.42,.067,3.68,cotton)
            lit((s*10.31,1.843,z),(s*11.41,-2.84,z),180,hue,.74,4)
            if j<4:
                for k in range(8):
                    off=z-2.5+.725*k
                    box('Display case',s*11.89,3.219,off,.117,1.22,.66,glass if k%2 else cyan)
                for i in range(3):
                    cyl('Vent stack',s*11.3,-.37,z+1.54+i*.29,.129,5.62,signal if i==1 else alloy,16)
                for i in range(6):
                    box('Vent grille',s*10.98,-2.51+i*.571,z+1.79,.098,.076,.94,iron)
            for idx in range(3):
                xcol=s*(13.21-idx*.34)
                box('Support',xcol,10,z+2.3,.23,15,.34,iron)
                box('Service glow',xcol-s*.14,10,z+2.3,.043,15,.11,key if idx==2 else alloy)
            if j%2:
                for i in range(3):
                    y=5.35+1.82*i
                    box('Fan coil',s*11.24,y,z,1.43,1.69,4.59,alloy,.063)
                    for off in (-1.08,1.08):
                        for kd in range(5):
                            rad=.247+.112*kd
                            line([(s*10.472,y+rad*cos(a*pi/18),z+off+rad*sin(a*pi/18)) for a in range(37)],.038,iron)
                        for angle in (0,.9,1.84):
                            dx=.67*cos(angle)
                            dy=.67*sin(angle)
                            beam('Fan guard',(s*10.43,y-dx,z+off-dy),(s*10.43,y+dx,z+off+dy),.035,soot)
            for i in range(4):
                a=rand(.14,.82)
                line([(s*10.36,4.86+i*.46-a*sin(k*pi/20),z+2.92-.292*k) for k in range(21)],.041,soot)
        for j in range(3):
            z=-15+j*4.55
            x=s*(7.01+j*1.13)
            height=7.32-j*.34
            tube('Supply pole',[(x,-3.36,z),(x,height,z)],.147,iron,16)
            for v in [-2.47,-1.12,2.56,5.15]:
                cyl('Cast band',x,v,z,.184,.16,alloy,16)
            for v in (height-.39,height-3.12):
                beam('Sign support',(x,v,z),(s*11.88,v,z),.108,alloy)
            if j==0:
                for dy in range(4):
                    box('Blinker fascia',x,.73+dy*.35,z+.21,1.13,.14,.22,key if dy%2 else peach)
            if j==2:
                for i in range(3):
                    lamp(paper if s>0 else peach,x-s*.25,1.53-i*1.21,z+.5,1.09)
                lit((x-s*.7,.38,z+.72),(s*5.56,.1,1.29),96,(1,.187,.068),.6,2.6)
        lit((s*7.35,3.48,-10.68),(s*6.15,-2.9,-2.5),865,hue,1.52,4.35)
        lit((s*8.45,.46,2.71),(s*7.06,-3.35,1.99),234,hue,1.5,3)
        lit((s*9.59,7.86,-5.6),(s*12.46,5.32,-9.81),260,hue,2.41,3.55)
        lit((s*12.6,2.04,4.91),(s*10.36,-3.15,3.94),97,hue,.68,4.4)
        lit((s*7.2,-1.03,-16.33),(s*3.35,-3.35,-6.31),654,hue,2.5,1.4)
        # Recessed shop sign and neon running lights. A fan of three arrows
        # points into the distance on the right, a crescent planet on the left.
        x=s*7.616
        y=2.471
        z=-10.161
        box('Blade sign',x,y,z,3.46,5.09,.4,subway,.14)
        box('Sign glass',x,y,z+.214,3.29,4.96,.047,glass,.022)
        for size,rim in [(0,key),(.132,alloy)]:
            path=[(x+a,y+b,z+.27) for a,b in roundrect(1.634-size,2.418-size,.165,.165,12)]
            line(path+[path[0]],.049,rim)
        for k in range(-4,5):
            box('Sign divider',x+k*.288,y-1.908,z+.264,.15,.105,.065,cotton if k%3 else key)
        if s<0:
            for r,n,m in [(1.011,1,cyan),(.934,.78,lake)]:
                line([(x+r*cos(k*n*pi/36),y+.315+r*sin(k*n*pi/36),z+.345) for k in range(73)],.056,m)
            line([(x+1.329*cos(a*pi/48),y+.362+.514*cos(a*pi/48)+.247*sin(a*pi/48),z+.321+.123*sin(a*pi/48)) for a in range(97)],.055,pink)
            for h,k in [(.8,1.62),(-.76,-1.14),(-.94,1.26)]:
                sphere('Star',x+h,y+k,z+.33,.097,.097,.056,peach,12,6)
        else:
            for j,material in enumerate([pink,peach,pink]):
                yy=y+1.327-j*1.047
                line([(x-.96,yy+.39,z+.306),(x,yy-.273,z+.306),(x+.96,yy+.39,z+.306)],.097,material)
        for i in range(6):
            zz=-14-i*2.42
            x=s*(8.98+.13*i)
            ln=rand(1.14,5.44)
            box('Hanging blade',x,3.92,zz,1.5,ln,.282,choose([key,alt,glass]))
            for st in range(4):
                box('Signal bands',x,3.67-st*.165,zz+.15,1.44,.093,.105,soot)
    # An elevated train line descending toward a glowing urban horizon.
    for level,z in [(4.48,-17.85),(7.11,-27.2)]:
        box('Railway track',0,level,z,30,.62,1.5,iron)
        for j in range(3):
            box('Rails',0,level+.37+j*.097,z,30,.034,1.36,alloy)
        for i in range(-12,13):
            beam('Viaduct brace',(i,level-.31,z+.89),(i+.71,level+.31,z+.89),.1,wet_steel)
            box('Signal',i,level-.286,z+.922,.62,.039,.105,peach if i%4==0 else lake)
        for i in range(4):
            line([(-12+24*j/44,level-1.34-.12*i+(j-22)**2*.0048,z+1.77+.38*i) for j in range(45)],.034,soot)
        for i in range(-12,13):
            box('Posts',i,level+1.12,z+.8,.035,.85,.054,iron)
        box('Guard',0,level+1.53,z+.8,30,.057,.061,alloy)
    lit((0,3.75,-15.78),(0,-3.35,-6.28),1270,(.061,.246,1),3,2)
    lit((0,.4,-10.41),(0,-3.4,-4.93),337,(.96,.042,.26),4,1.12)
    for s in [-1,1]:
        for j in range(8):
            x=s*(5.62+j*.32)
            z=-16.44-j*2.38
            cyl('Bollard',x,-2.57,z,.151,1.63,iron,12)
            for h in [-2.24,-1.96]:
                cyl('Reflective bands',x,h,z,.157,.083,peach,12)
    box('Distant mist',0,9,-64,108,73,.487,glow('Haze',0x6f72eb,.48))
    box('Edge of the market',0,-3.59,-38,43,.41,24,concrete)
    sky=[glow('Glass tower '+str(i),c,.37) for i,c in enumerate([0x24438a,0x553299,0x263372,0x304283,0x463668])]
    # Batch every distant lit pane in the same material to keep the editable
    # Blender file light enough to inspect comfortably.
    batches={}
    def pane(x,y,z,w,h,m):
        p,f=batches.setdefault(m,([],[]))
        n=len(p)
        p.extend([(x-w,y-h,z),(x+w,y-h,z),(x+w,y+h,z),(x-w,y+h,z)])
        f.append((n,n+1,n+2,n+3))
    windows=[glow('Panes '+str(i),c,1.87) for i,c in enumerate([0xdfffff,0x00b9f0,0x6a45f7,0xf83fc9,0xff7c30])]
    for row in range(3):
        for i in range(-7,8):
            if row==2 and abs(i)<1: continue
            x=i*3.537+row*.49
            z=-52+9*row+rand(-1.22,1.22)
            height=rand(14.31,35.23)-row*4
            w=rand(2.39,3.43)
            box('Skyline',x,height*.5-4,z,w,height,2.76,choose(sky))
            chosen=choose(windows)
            for j in range(int(height*2)):
                for k in range(5):
                    if rng.random()>.58:
                        pane(x+(k-2)*w*.184,j*.472-3.31,z+1.403,.138,.077,chosen if rng.random()>.13 else choose(windows))
            if i%3:
                pane(x+.42*w,height*.5-4,z+1.41,.063,height*.46,choose([pink,cyan,violet]))
            pane(x,height-3.118,z,.031,.9,iron)
            pane(x,height-2.21,z,.067,.085,pink)
    drops=[glow('Rain '+str(i),c,.61) for i,c in enumerate([0x83dffc,0xa575f8,0xf077ad])]
    for k in range(2000):
        x,y,z=rand(-12,12),rand(-3.3,13.1),rand(-22,-7)
        pane(x,y,z,rand(.003,.011),rand(.046,.192),choose(drops))
    for material,(p,f) in batches.items():
        obj=mesh('Mist and city lights',p,f,material)
        obj.visible_shadow=False

rainy_night()
