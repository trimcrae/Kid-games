"""A hand-dressed Douglas fir, from the floor to the star, for the Cycles parlor."""

def decorate_fir():
    rng = random.Random(207913)
    jitter = rng.uniform
    x, z = -7.05, -7.85
    up = Vector((0,1,0))

    # Use dappled greens within each spray. Cool tips catch the window light.
    needles = []
    for i, c in enumerate((0x102D1D,0x184125,0x27592E,0x356834,0x508043,0x6D974A)):
        m = mat('Balsam needles '+str(i), c, .58)
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Sheen Weight'].default_value = .075
        b.inputs['Sheen Tint'].default_value = (.11,.34,.09,1)
        needles.append(m)
    bark = mat('Balsam bark', 0x351D15,.86,kind='wood')
    gold = mat('Gilded ornament caps',0xFFD572,.19,.88)
    jewel = []
    for title, color, roughness, metal in [
        ('Ruby lacquer',0xAE0713,.115,.56),('Scarlet glass',0xDB1523,.135,.41),
        ('Champagne mercury glass',0xFFBE5B,.104,.88),
        ('Hammered bronze',0xEE8F29,.256,.77),('Spun pearl',0xFFF2DE,.23,.23),
        ('Bordeaux glass',0x6B0110,.185,.46)]:
        m = mat(title,color,roughness,metal)
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Coat Weight'].default_value = .64
        b.inputs['Coat Roughness'].default_value = .075
        jewel.append(m)
    frost = mat('Ornament pinstriping',0xFFF0C2,.49,.45)
    wire = mat('Green fabric-covered cord',0x162316,.78)
    warm = mat('Golden bulbs',0xFFAA39,.3,0,16)
    bright = mat('Pearl bulbs',0xFFDD8B,.3,0,22)
    garnet = mat('Velvet bow',0xA40818,.6)
    for m in (warm,bright):
        m.cycles.emission_sampling='NONE'

    def radius(h):
        return max(.13, .20+(5.72-h)*.386)
    def around(a):
        return Vector((cos(a),0,sin(a)))
    def polar(a,h,r):
        return Vector((x,h,z))+around(a)*r

    # Branches share batches by material. A needle has a broad heel and a
    # narrow, upturned tip, alternating around the stem in a shallow spiral.
    batches = {m:([],[]) for m in needles+[bark]}
    def sliver(m, root, tip, side):
        vs, fs = batches[m]
        i=len(vs)
        vs.extend((root-side,root+side,tip))
        fs.append((i,i+1,i+2))

    def spray(root,tip,scale,base):
        axis=tip-root
        f=axis.normalized()
        side=f.cross(up).normalized()
        u=side.cross(f)
        sliver(needles[0],root,tip,side*.036*scale)
        sliver(needles[1],root,tip,u*.025*scale)
        n=int(19+axis.length*42)
        for j in range(n):
            t=j/n
            a=2.3999632*j+jitter(-.25,.25)
            outward=side*cos(a)+u*(.13+.83*sin(a))
            end=outward*(1-t*.40)+f*(.19+.63*t)+up*.2
            start=root+axis*t
            length=jitter(.099,.181)*scale
            color=needles[min(5,max(0,int(base+1.65*t+jitter(-1.8,1.28))))]
            width=jitter(.010,.024)*scale
            sliver(color,start,start+end*length,(f.cross(end)+u*.29)*width)

    cyl('Fir trunk',x,1.1,z,.208,9.0,bark,14,.046)
    for index in range(20):
        h=-1.32+index*.363
        n=int(5.9+radius(h)*3.9)
        phase=index*2.4
        for j in range(n):
            a=phase+2*pi*(j+jitter(-.26,.26))/n
            d=around(a)
            side=d.cross(up)
            base=h+jitter(-.153,.153)
            L=radius(h)*jitter(.885,1.079)
            curl=jitter(-.13,.13)*L
            droop=jitter(.119,.272)*L
            rise=jitter(.114,.325)
            def bough(t):
                y=base-droop*t+rise*t**4
                return Vector((x,y,z))+d*(L*t)+side*(curl*t*t)
            for k in range(5):
                p,q=bough(k*.2),bough((k+1)*.2)
                r=.048-k*.006
                sliver(bark,p,p+(q-p)*2.14,side*r)
                sliver(bark,p,p+(q-p)*2.14,up*r)
            color=jitter(.8,2.5)
            for s in (-1,1):
                count=4+int(L*4.8)
                for k in range(count):
                    t=.14+.82*(k+rng.random())/count
                    w=(.06+min(.49,L*.32)*(1.1-t)**.58)*jitter(.76,1.27)
                    root=bough(t)
                    tip=bough(min(1,t+.17))+side*(w*s)+up*(jitter(-.17,.22)+.115*t)
                    spray(root,tip,.97,color)
                    if t<.86 and L>1:
                        trail=root.lerp(tip,.47)
                        spray(trail,trail+d*.17+side*(w*.26*s)+up*jitter(.085,.29),.85,color+.28)
            spray(bough(.77),bough(1)+d*.065+up*.118,1,color+.38)

    for k in range(14):
        p=Vector((x,5.1+k*.048,z))
        spray(p,p+around(k*2.4)*.21+up*.31,.84,2)
    # Golden lights are nestled between branches along a continuous cord.
    def light_path(t):
        a=t*pi*2*8.65+.7
        h=-1.63+7.20*t+.153*sin(5*a+.55)+.071*sin(8*a)
        r=radius(h)+.077*sin(3.3*a)+.088*cos(9.2*a)
        return polar(a,h,r)
    path=[light_path(i/1199) for i in range(1200)]
    tube('Wound light cord',path,.011,wire,4)
    distance=0
    for i,p in enumerate(path[1:]):
        distance+=(p-path[i]).length
        if distance<.163: continue
        r=jitter(.027,.05)
        bulb=sphere('Twinkle',*p,r,r*1.15,r,warm if rng.random()<.79 else bright,7,4)
        bulb.visible_shadow=False
        distance=jitter(-.113,.056)

    # Position the practical lights a little outside the foliage to keep
    # the bulbs bright in reflections and send light into the room.
    for k,(h,a) in enumerate([(-1.44,.73),(-.9,1.78),(.02,2.61),(.47,1.25),
                              (1.46,.31),(2.34,2.12),(3.44,1.10),(4.6,1.9),(5.97,1.24)]):
        p=polar(a,h,radius(h)+.31)
        name='Tree-light spill '+str(k+1)
        point(name,*p,0xFFAF51,(7.1 if k==8 else 8.1)/74)
        bpy.data.lights[name].shadow_soft_size=.24

    # Spin the ornaments by the neck. Spacing is checked in 3D, with more
    # of the large hand-painted orbs near the foot of the tree.
    taken=[]
    for i in range(320):
        h=jitter(-1.76,5.29)
        a=jitter(-.85,3.36)
        r=jitter(.09,.222)*(.76+.31*radius(h)/3.0)
        p=polar(a,h,radius(h)+r*.47+jitter(-.054,.102)-max(0,-.15-h)*.073)
        if any((p-q).length<r+other+.151 for q,other in taken): continue
        taken.append((p,r))
        if len(taken)>113: break
        rx,ry,rz=p
        mat_id=rng.choice([0,0,1,1,1,2,2,2,3,4,5])
        sphere('Mouth-blown glass',*p,r,r,r,jewel[mat_id],18,11)
        cyl('Gilt ferrule',rx,ry+r,rz,.27*r,.24*r,gold,10)
        hook=p+up*(r+.12)
        tube('Fine gilt thread',[p+up*r,hook,hook-around(a)*.213],.009,gold,4)
        # Rest each hanging thread in a raised fork of fresh foliage.
        state=rng.getstate()
        for side in (-1,1):
            tip=hook+around(a+side*1.36)*.142+up*.081
            spray(hook-around(a)*.41,tip,.93,2.7)
        rng.setstate(state)
        if r>.141 and rng.random()<.57:
            for offset in (-.205,.205):
                path=[]
                for j in range(49):
                    theta=j*pi/24
                    v=.09*cos(theta*8)+offset
                    path.append(p+around(theta)*(r*sqrt(1-v*v))+up*(r*v))
                tube('Enamel pinstripe',path,.007,frost if mat_id!=4 else gold,4)

    for m,(vs,fs) in batches.items():
        mesh('Fresh fir sprays' if m!=bark else 'Balsam stems',vs,fs,m)
    batches.clear()

    # A faceted gold star, tilted toward the playing table.
    center=Vector((x,6.25,z))
    forward=Vector((.31,.172,1.)).normalized()
    side=up.cross(forward).normalized()
    sky=forward.cross(side)
    path=[center+(sky*cos(i*pi/5)+side*sin(i*pi/5))*(.739 if i%2==0 else .336)
          for i in range(10)]
    gold_light=mat('Lit star edges',0xFFBF53,.28,.58,4.8)
    gold_dark=mat('Florentine gold star',0xEE8318,.25,.7,.68)
    for s in (1,-1):
        cap=center+forward*(s*.255)
        for i,p in enumerate(path):
            mesh('Pressed gold leaf',[p,path[i-1],cap],[(0,1,2)],gold_dark if i%2 else gold)
            if s>0:
                tube('Star piping',[p,path[i-1]],.013,gold_light,6)
                tube('Star rays',[p,cap],.009,gold_light,6)
                sphere('Star points',*p,.034,.034,.034,warm,9,5)
    sphere('Star jewel',*(center+forward*.25),.076,.076,.076,bright,12,6)
    cyl('Gilt socket',x,5.74,z,.055,.43,gold,18,.027)

    point('Tree skirt candlelight',-8.22,-1.56,-3.97,0xFFAB53,5/74)
    bpy.data.lights['Tree skirt candlelight'].shadow_soft_size=.49

    # Crisp wrapped edges, a crossed ribbon, and six silk loops drawn as
    # ribbons with a little twist along the folds.
    papers=[mat('Block printed paper '+str(i),c,.55,met) for i,(c,met) in enumerate([
        (0x9B0912,.15),(0xD8AD5D,.27),(0x163F34,.14),(0xE5D1AF,.06)])]
    def parcel(px,pz,y,w,h,d,angle,paper,trim):
        def at(u,v,q):
            return Vector((px+cos(angle)*u+sin(angle)*q,y+v,pz+cos(angle)*q-sin(angle)*u))
        box('Wrapped parcel',*at(0,h*.5,0),w,h,d,papers[paper],.024,angle)
        box('Folded paper lid',*at(0,h*.91,0),w+.027,.18*h,d+.027,papers[paper],.018,angle)
        for a,b in ((w+.037,w*.139),(d*.147,d+.037)):
            box('Silk sash',*at(0,h*.508,0),a,h+.028,b,trim,.011,angle)
        for j in range(6):
            vl=[]
            a=pi*j/3+angle
            u=around(a)
            side=u.cross(up)
            for k in range(25):
                t=k*pi/24
                p=at(0,h+.045,0)+(u*(.355*sin(t)**.82)+up*(.231*sin(t)*(.85+.72*cos(t))))*min(w,d)
                wide=(side*cos(t*.76)+up*sin(t*.76))*(w*.057)
                vl.extend([p+wide,p-wide])
            mesh('Silk loop',vl,[(k,k+1,k+3,k+2) for k in range(0,48,2)],trim,True)
        sphere('Bow knot',*at(0,h+.09,0),.105,.088,.108,trim,12,8)
    for data in [
        (-10.22,-6.24,-3.38,1.4,1.06,1.35,-.33,0,gold),
        (-10.26,-6.26,-2.31,1.06,.58,.91,-.1,3,garnet),
        (-8.95,-4.88,-3.38,1.83,.93,1.48,.24,1,garnet),
        (-9.76,-3.58,-3.38,1.32,.65,1.08,-.19,2,gold),
        (-8.14,-3.69,-3.38,1.10,1.15,1.07,.12,0,gold),
        (-7.0,-5.27,-3.38,1.65,.92,1.16,-.12,3,garnet),
        (-5.29,-5.89,-3.38,1.02,.71,1.12,.17,0,gold),
    ]:
        parcel(*data)

decorate_fir()
