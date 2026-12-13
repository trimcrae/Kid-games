"""The orbital switchyard. The deck faces a docking collar above a sunlit city."""
def switchyard():
    rng = random.Random(57118)
    def lamp(name, pos, focus, energy, color, width, height):
        d = bpy.data.lights.new(name,'AREA')
        d.color, d.energy = color, energy
        d.shape, d.size, d.size_y = 'RECTANGLE', width, height
        o = bpy.data.objects.new(name,d)
        bpy.context.collection.objects.link(o)
        o.location = xyz(pos)
        o.rotation_euler = (Vector(xyz(focus))-o.location).to_track_quat('-Z','Y').to_euler()

    # Retain the original hall dimensions and supporting structure. Open
    # the rear bay to the city and re-machine the low-poly deck mouldings.
    clear = ('Far server','Back core','Core perimeter','Server pulse','Woven ',
             'Continuous dice','Playable boundary','Beaded edge','Grid core',
             'Grid continuous floor','Crossing power','Grid fastening',
             'Angled fascia','Front spliced')
    for ob in list(scene.objects):
        if ob.type == 'LIGHT' or ob.name.startswith(clear):
            bpy.data.objects.remove(ob,do_unlink=True)
            continue
        if ob.type != 'MESH':
            continue
        if min(v.co.y for v in ob.data.vertices)>14:
            bpy.data.objects.remove(ob,do_unlink=True)
            continue
        # The open threshold terminates the old runway and its guide lights.
        if ob.name.startswith(('Grid long circuit','Slipway raised','Continuous energy')):
            for v in ob.data.vertices:
                v.co.y=min(14.91,v.co.y)
        if len(ob.data.vertices)==8 and ob.data.materials[0].name not in ('grid_cyan','grid_ice','grid_track_haze'):
            bev=ob.modifiers.new('Milled edge','BEVEL')
            bev.width=.025 if 'tile' in ob.name else .06
            bev.segments=3
            bev.harden_normals=True

    def material(name,c,rough=.3,metal=.62,power=0):
        m=mat(name,c)
        m.diffuse_color=tuple(linear(c>>i&255) for i in (16,8,0))+(1,)
        b=m.node_tree.nodes.get('Principled BSDF')
        b.inputs['Base Color'].default_value=m.diffuse_color
        b.inputs['Roughness'].default_value=rough
        b.inputs['Metallic'].default_value=metal
        b.inputs['Coat Weight'].default_value=.35 if not power else .05
        b.inputs['Coat Roughness'].default_value=rough*.68
        b.inputs['Emission Color'].default_value=m.diffuse_color
        b.inputs['Emission Strength'].default_value=power
        if power:
            m.cycles.emission_sampling='NONE'
        return m

    ink=material('grid_ink',0x152138,.23,.49)
    gun=material('grid_gunmetal',0x243650,.26,.71)
    face=material('grid_anodized',0x405375,.24,.75)
    chrome=material('Polished titanium',0x8A9CB5,.18,.84)
    carbon=material('Ceramic',0x081025,.29,.12)
    aqua=material('grid_cyan',0x06C4FF,.33,.14,4.7)
    white=material('grid_ice',0x87F8FF,.32,.08,8.3)
    cold=material('grid_track_haze',0x2678C9,.38,.23,.87)
    gold=material('Tungsten',0xFF8A2E,.3,.24,8)
    violet=material('Violet panels',0x6051FF,.41,.17,4.85)
    red=material('Infrared',0xFF3211,.36,.18,7.4)

    # Batch small inlays, windows, louvres and luminaires by material.
    batches={}
    def poly(pts,m):
        vs,fs=batches.setdefault(m,([],[]))
        fs.append(tuple(range(len(vs),len(vs)+len(pts))))
        vs.extend(pts)
    def pane(x,y,z,w,h,m):
        poly([(x+u*w/2,y+v*h/2,z) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],m)
    def line(x,y,z,w,d,m):
        poly([(x+u*w/2,y,z+v*d/2) for u,v in [(-1,-1),(-1,1),(1,1),(1,-1)]],m)

    # A graded sky brightens from blue to rose at the horizon. Distance
    # haze is baked into the tower facades as their altitude decreases.
    from mathutils.noise import noise
    vs,fs,colors=[],[],[]
    for j in range(85):
        y=j-44
        for i in range(161):
            x=i-80
            cloud=sum(noise((x*.065*f,y*.24*f,11))*a for f,a in [(1,.48),(2,.25),(4,.17),(8,.08)])
            ray=math.exp(-((y+12+1.3*cloud)/6.3)**2)
            hot=math.exp(-((y+12+cloud)/2.7)**2-(x/13)**2)
            haze=math.exp(-((y+12)/13.5)**2)
            k=1+cloud*.54
            colors.extend((.002+k*(.26*ray+1.36*hot+.09*haze),
                           .008+k*(.14*ray+.43*hot+.147*haze),
                           .057+k*(.31*ray+.21*hot+.663*haze),1))
            idx=len(vs)
            vs.append((x,y,-54))
            if i*j:fs.append((idx-162,idx-161,idx,idx-1))
    sky=material('Ionized dusk',0x12205A,power=1)
    o=mesh('Cloudscape',vs,fs,sky)
    o.visible_shadow=False
    tint=o.data.color_attributes.new(name='Twilight',type='FLOAT_COLOR',domain='POINT')
    tint.data.foreach_set('color',colors)
    graph=sky.node_tree
    color=graph.nodes.new('ShaderNodeVertexColor')
    color.layer_name='Twilight'
    emit=graph.nodes.new('ShaderNodeEmission')
    graph.links.new(color.outputs[0],emit.inputs[0])
    graph.links.new(emit.outputs[0],graph.nodes.get('Material Output').inputs['Surface'])
    for _ in range(630):
        r=.008+.041*rng.random()**5
        pane(rng.uniform(-58,58),rng.uniform(-7,24),-53,r,r,white)

    for level,(z,base,tone,strength) in enumerate([(-48,-13,0x5B68BC,.74),
             (-41,-10,0x394995,.56),(-32,-9,0x1D2D6F,.38),(-24,-6.8,0x151E45,.26),
             (-20,-4.7,0x0E1934,.13)]):
        tower=material('Twilight district '+str(level),tone,.41,.25,strength)
        x=-35
        while x<35:
            w=rng.uniform(.48,1.83)
            x+=w*.5
            h=base+rng.uniform(-1,1.5)+rng.random()**4*6.4
            if abs(x) < 2 and level>=2:h-=2.5
            front=z+rng.random()*1.4
            box('Tower',x,h-10,front-.6,w,20,1.2,tower)
            tip=rng.uniform(.2,1.34)
            if rng.random()<.69:
                box('Housing',x,h+tip/2,front-.56,w*.58,tip,.91,tower)
                if rng.random()<.48:
                    pane(x,h+tip+.87,front,.045,1.78,tower)
                    pane(x,h+tip+1.78,front,.067,.072,red)
            lights=rng.choice([aqua,white,gold,violet,cold])
            for row in range(35):
                for col in range(4):
                    if rng.random()<.69:continue
                    pane(x+(col-1.5)*w*.22,h-.14-row*.264,front+.01,w*.126,.07,
                         lights if rng.random()<.135 else cold)
            if rng.random()<.46:
                pane(x+w*.424,h-2.2,front+.03,.039,3.86,lights)
                pane(x,h-.095,front+.028,w,.047,lights)
            x+=w*.5+rng.uniform(.03,.39)

    # Radial docking collar, with inset timing ticks and locked segments.
    cy=2.85
    def collar(r,s,z,depth,m,a=0,b=2*pi):
        count=max(2,int((b-a)*36))
        def p(r,t,z):
            return (r*cos(t),cy+r*sin(t),z)
        for i in range(count):
            lo=a+(b-a)*i/count
            hi=a+(b-a)*(i+1)/count
            poly([p(r,lo,z),p(s,lo,z),p(s,hi,z),p(r,hi,z)],m)
            if depth:
                for d in (r,s):
                    poly([p(d,lo,z),p(d,hi,z),p(d,hi,z-depth),p(d,lo,z-depth)],m)
    for r,s,z,d,m in [(5.15,6.25,-13.01,2.3,gun),(4.94,5.15,-13.18,2.6,ink),
             (4.93,5.08,-13.1,.19,white),(5.16,5.22,-12.98,.09,chrome),
             (5.36,5.95,-12.99,.07,carbon),(6.16,6.234,-12.93,.13,aqua),
             (6.29,6.66,-13.14,.58,gun),(6.66,6.7,-13.15,.23,cold),
             (4.87,5.01,-14.85,.19,aqua),(4.84,5.12,-15.49,.22,violet)]:
        collar(r,s,z,d,m)
    for i in range(60):
        a=i*pi/30
        collar(5.42,5.87,-12.91,.081,face if i%5 else chrome,a+.006,a+.099)
        collar(5.56,5.68,-12.896,0,white if i%5 else gold,a+.016,a+.08)
        collar(6.31,6.62,-13.07,.12,face,a+.012,a+.089)
        for j in range(5):
            t=a+j*pi/150
            collar(5.25,5.34,-12.973,0,aqua if j else white,t,t+.007)
    for i in range(12):
        a=i*pi/6
        collar(6.02,6.09,-12.936,0,violet if i%3 else white,a+.037,a+.485)
        collar(4.68,5.29,-16.2,.42,ink,a+.01,a+.50)
        collar(4.68,4.71,-16.191,.015,cold,a+.02,a+.49)
        x,y=5.56*cos(a),cy+5.56*sin(a)
        lamp('Dock light',(x,y,-12.41),(0,1,-9),155,(.025,.35,1),2,.32)

    # Side banks enclose the near platform. Slats echo the radial ticks.
    box('Foundation',0,-3.55,.3,46,.27,31,ink)
    box('Ceiling',0,11.75,-4,40,.4,30,ink)
    for s in (-1,1):
        for j in range(4):
            z=-11.8+j*5.62
            x=14*s
            box('Hangar wall',x,3.9,z,1.54,15.4,5.58,ink,.091)
            for k in range(13):
                box('Recess',s*13.16,-2.5+k*1.08,z,.15,.80,5.33,gun,.04)
                box('Service light',s*13.06,-2.19+k*1.08,z,.04,.036,5.04,
                    (cold,aqua,cold,cold,violet)[k%5])
            box('Riser',s*12.73,3.55,z+2.56,.85,14.17,.84,face,.085)
            box('Light channel',s*12.26,3.48,z+2.56,.08,13.64,.084,aqua)
            for y in (4.31,8.27):
                beam('Cantilever',(s*12.01,y,z),(s*9.85,y+2,z),.21,face,.23)
        for k in range(4):
            z=-10.7+k*6
            lamp('Cold bank',(s*11.03,3.42,z),(s*6.6,0,z),430,(.021,.291,1),3,2.6)
        for j in range(5):
            x=s*(7.48+j*1.04)
            box('Switch tower',x,2.92,-13.65,.93,13.32,1.84,gun,.05)
            box('Bus',x,2.8,-12.68,.46,12.9,.12,ink,.024)
            box('Bus light',x-.18,2.8,-12.61,.026,12.91,.03,aqua)
            for k in range(48):
                pane(x+.06,-3.1+k*.26,-12.61,.19,.071,
                    rng.choice([cold,aqua,white]) if rng.random()>.17 else gold)
        for j in range(72):
            z=-12.35+.29*j
            line(s*8.448,-2.879,z,.105,.073,white if not j%8 else cold)
            line(s*10.17,-3.324,z,.192 if j%6==0 else .092,.038,aqua)
        for j in range(8):
            z=-13.2+j*2.26
            box('Reactor',s*9.81,-2.81,z,1.53,1.09,2.09,gun,.105)
            box('Heat sink',s*9.81,-2.25,z,1.13,.052,1.91,ink,.034)
            for k in range(11):
                line(s*9.81,-2.20,z-.851+k*.17,.84,.07,chrome if k%5 else aqua)
            box('Reactor side',s*9.03,-2.89,z,.034,.18,1.69,violet)

    # Satin blue glass bed with a holographic pitch, aligned to collision.
    bed=material('Smoked blue sapphire',0x244C72,.52,.17)
    b=bed.node_tree.nodes.get('Principled BSDF')
    b.inputs['Coat Weight'].default_value=.023
    b.inputs['Specular IOR Level'].default_value=.145
    b.inputs['Emission Color'].default_value=(.004,.034,.091,1)
    b.inputs['Emission Strength'].default_value=.92
    prism('Continuous dice floor',roundrect(6.18,3.38,.89,1.21,32),-.24,-.01,bed)
    def rim(name,w,d,rx,rz,t,y,h,m,bv=0,inside=None):
        inner=inside or (w-t,d-t,rx-t,rz-t)
        ob=ring(name,roundrect(w,d,rx,rz,28),roundrect(*inner,28),y,h,m)
        if bv:
            mod=ob.modifiers.new('Rounded edge','BEVEL')
            mod.width=bv
            mod.segments=4
            mod.harden_normals=True
    # Match the inner wall of the original play_surface exactly.
    rim('Collision rail',6.76,3.89,1.5274,1.77425,.6382,-.29,.421,gun,.042,
        inside=(6.1218,3.32475,.8892,1.209))
    rim('Induction line',6.80,3.932,1.535,1.825,.08,.203,.29,white,.015)
    rim('Ceramic band',6.79,3.921,1.525,1.815,.08,-.21,.183,carbon,.027)
    rim('Underlight',6.78,3.92,1.52,1.81,.07,-.238,-.191,aqua)
    rim('Deck reveal',6.68,3.805,1.437,1.702,.416,.387,.438,ink,.023)
    rim('Steel rule',6.708,3.833,1.465,1.73,.028,.391,.444,chrome,.006)
    rim('Superconductor',6.34,3.465,1.098,1.362,.057,.405,.443,aqua,.009)
    rim('Inlaid circuit',5.92,2.974,.786,.97,.025,-.014,-.008,cold)
    rim('Inlaid circuit',5.846,2.9,.711,.896,.012,-.014,-.008,aqua)
    faint=material('Inlaid glass grid',0x36719A,.56,.1,.18)
    for i in range(-6,7):
        line(i*.803,-.007,0,.009,5.524,faint)
        for j in range(-3,4):
            line(i*.803,-.005,j*.80,.048,.015,cold)
            line(i*.803,-.004,j*.80,.015,.048,cold)
    for j in range(-3,4):
        line(0,-.006,j*.80,11.22,.009,faint)
    for s in (-1,1):
        for j in range(-3,4):
            x=j*1.425
            box('Touch input',x,.441,s*3.625,1.34,.065,.209,face,.022)
            line(x,.476,s*3.625,.525,.043,white if j else gold)
            for dx in (-.52,.52):
                cyl('Pin',x+dx,.475,s*3.625,.051,.02,chrome,16)
                cyl('Socket',x+dx,.486,s*3.625,.025,.004,ink,6)
        for j in range(-7,8):
            line(s*6.512,.445,j*.184,.177,.057,cold if j%4 else white)
        for j in range(5):
            x=s*(.684+j*1.259)
            box('Suspension',x,-1.77,3.112,1.12,1.87,.61,gun,.088)
            box('Relief',x,-1.62,3.405,.91,1.34,.176,carbon,.072)
            for k in range(9):
                pane(x,-2.09+.119*k,3.50,.71,.043,chrome if k%4 else aqua)
            box('Sill',x,-2.664,3.24,1.16,.151,.514,face,.03)
            box('Louver',x,-.562,3.623,1.15,.219,.226,ink,.04)
            pane(x,-.564,3.742,.92,.034,cold if j%2 else gold)
        for k in range(5):
            x=s*(5.92+.144*k)
            tube('Cable',[(x,-1.94,3.51),(x,-2.43,3.72),(x+.18*s,-2.81,3.93),
                (x+.49*s,-3.19,4.012),(x+.96*s,-3.24,3.99),(s*7.79,-3.12,3.484+.146*k)],
                .065,aqua if k%4==0 else ink,12)
        lamp('Deck wash',(s*6.56,.108,.14),(s*5.67,.06,0),34,(.011,.602,1),4,.11)
        lamp('Lower beacon',(s*4,-.178,4.84),(s*3.89,-2,3.52),160,(.01,.265,.94),5,.19)
        lamp('Footlight',(s*4.82,-2.5,3.69),(s*4.5,-3.4,4.6),80,(.02,.337,1),2,.16)
        lamp('Apron rim',(s*8.8,2,3.79),(s*5.88,.3,2),202,(.22,.155,1),2,.55)
    lamp('Emitter',(0,6.5,.7),(0,0,0),800,(.33,.74,1),6,3)
    lamp('Reflection card',(.12,2.8,7.5),(0,-.2,3.1),298,(.48,.63,1),5,.37)
    lamp('Starlight',(0,7.5,-11.7),(0,-2,-4),1250,(.14,.22,1),7,2)
    lamp('Horizon',(0,.1,-13.7),(0,-2.2,-4),627,(1,.11,.043),5,.52)
    for m,(vertices,faces) in batches.items():
        mesh('Indicator bank '+m.name,vertices,faces,m)

switchyard()
