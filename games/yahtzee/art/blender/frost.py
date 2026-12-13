"""Pine valley in winter, leaded casement and velvet hangings."""

def build_frost():
    from math import exp, atan, sin, cos, sqrt, pi
    from random import Random
    from mathutils.noise import noise
    rng=Random(44280)
    rnd=rng.uniform

    oak=mat('Window • fumed oak',0x45251c,.48,kind='wood')
    mahogany=mat('Window • figured mahogany',0x803424,.32,kind='wood')
    brass=mat('Window • gold trim',0xe3ab58,.31,.8)
    velvet=mat('Wine velvet',0x880d1a,.9,kind='cloth')
    bsdf=velvet.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Sheen Weight'].default_value=.54
    bsdf.inputs['Sheen Tint'].default_value=(.49,.064,.036,1)
    for side in (-1,1):
        for offset,d,h,w,m in [(4.2,-11.22,.4,.44,oak),(4.29,-10.96,.17,.28,mahogany),
                                (4.07,-10.98,.061,.44,brass),(4.01,-11.06,.145,.09,oak)]:
            box('Oak jamb',8.15+side*offset,2.5,d,w,7.98,h,m,.025)
        for offset,d,h,w,m in [(3.83,-11.2,.25,.5,oak),(4.07,-11.02,.24,.8,mahogany),
                               (3.96,-10.83,.07,.54,brass),(3.75,-11.21,.12,.26,oak)]:
            box('Window molding',8.15,2.5+side*offset,d,8.85,h,w,m,.025)
    box('Window bench',8.15,-1.35,-10.78,8.98,.30,1.15,mahogany,.057)
    box('Rounded edge',8.15,-1.31,-10.20,8.93,.032,.043,brass,.012)
    for x in (6.1,8.15,10.2):
        w=.179 if x==8.15 else .113
        box('Mullion',x,2.5,-11.075,w,7.59,.261,oak,.017)
        box('Brass fillet',x,2.5,-10.942,.028,7.53,.025,brass,.008)
    for y in (1.2,3.6):
        box('Transom',8.15,y,-11.07,8.22,.097,.226,oak,.013)
        box('Bead',8.15,y-.014,-10.961,8.22,.023,.026,mahogany,.006)
    for dx in (-.09,.09):
        sphere('Cremone bolt',8.15+dx,.44,-10.84,.07,.084,.147,brass,20,10)
    for s in [-1,1]:
        def fold(u,v):
            y=-3.33+v*10.35
            t=y-1.9
            fullness=1-exp(-t*t*.107)
            phase=(u*8+.13*sin(t+u*pi)+.16*sin(3*u)+.18*sin(2*t)*(1-v))*2*pi
            w=.63+fullness*1.21
            x=(4.008 if s==-1 else 12.68)-s*(u*w-.12)
            z=-10.08+(.097+fullness*.116)*(sin(phase)+.212*sin(phase*2))
            return x,y-.153*abs(sin(phase))*(1-v)**5,z+.1*fullness
        curtain=mesh('Pinch-pleat drape', [fold(i/128,j/70) for j in range(71) for i in range(129)],
                     [(i,i+1,i+130,i+129) for i in range(129*70) if i%129!=128],velvet,True)
        curtain.data.materials.append(brass)
        for poly in curtain.data.polygons:
            if poly.index%128 in [2,122,124] or poly.index//128 in [2,64]:
                poly.material_index=1
        for u in (.04,.93,1.):
            tube('Piping',[fold(u,j/90) for j in range(91)],.021,brass)
        mid=fold(.5,.51)[0]
        for h in (.08,.16,.25):
            tube('Cord',[(mid+.418*cos(a*pi/40),1.72+h+.193*cos(a*pi/40)*s,-10.055+.26*sin(a*pi/40)) for a in range(41)],.036,brass)
        tassel=mid-s*.327
        tube('Tie',[(tassel,1.74,-9.93),(tassel,1.44,-9.71)],.039,brass)
        sphere('Gold knot',tassel,1.42,-9.71,.113,.12,.094,brass,16,12)
        cyl('Tassel',tassel,1.17,-9.71,.149,.35,brass,30,.068)
    tube('Brass rod',[(3.76,6.98,-10.06),(13.12,6.98,-10.06)],.087,brass)
    for x in (3.72,13.16):
        sphere('Acorn finial',x,6.98,-10.06,.179,.166,.166,brass,20,10)

    # The outdoor set recedes across separate depth planes. Lay out the
    # landscape relative to the glazing, accounting for camera elevation.
    lit=bpy.data.materials.new('Blue hour in the valley')
    lit.use_nodes=True
    nt=lit.node_tree
    color=nt.nodes.new('ShaderNodeVertexColor')
    color.layer_name='Radiance'
    shader=nt.nodes.new('ShaderNodeEmission')
    nt.links.new(color.outputs[0],shader.inputs[0])
    nt.links.new(shader.outputs[0],nt.nodes['Material Output'].inputs[0])
    lit.cycles.emission_sampling='NONE'
    verts,faces,rgba=[],[],[]
    def add(x,y,d,c):
        k=1+d/25.6
        verts.append((x*k,10.92+(y-10.92)*k,-11.07-d))
        rgba.extend((*c,1.))
    def fill(label):
        ob=mesh(label,verts,faces,lit)
        ob.visible_shadow=False
        attr=ob.data.color_attributes.new(name='Radiance',type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',rgba)
        verts.clear()
        faces.clear()
        rgba.clear()
    def flat(path,d,c):
        start=len(verts)
        for x,y in path:
            add(x,y,d,c)
        faces.append(tuple(range(start,len(verts))))
    def row(nx):
        stop=len(verts)
        if stop>nx:
            faces.extend((i-nx,i-nx+1,i+1,i) for i in range(stop-nx,stop-1))
    def cloud(x,y):
        return sum(noise((x*s,y*s,7.07))*w for s,w in [(1,1),(2,.55),(4,.26),(8,.129),(16,.073)])
    def ice(v):
        return (.363*v,.719*v,1.4*v+.023)
    def disc(x,y,d,w,h,c):
        flat([(x+w*cos(i*pi/8),y+h*sin(i*pi/8)) for i in range(16)],d,c)

    mx,my=7.19,4.88
    for j in range(83):
        y=-2+j*.108
        for i in range(127):
            x=3.5+i*.075
            a=(x-mx)**2+(y-my)**2
            halo=.95*exp(-a*2.34)+.38*exp(-a*.38)
            v=.25*exp(min(0.,1.88-y)*.89)+.14*max(0.,.42+cloud(.64*x,3.18*y))
            add(x,y,31,(.005+.22*v+.54*halo,.015+.77*v+.97*halo,.095+1.7*v+1.53*halo))
        row(127)
    fill('Moonlight on cirrus')
    for j in range(260):
        x,y=rnd(4,12.38),rnd(1.5,6.37)
        r=rnd(.007,.022)
        flat([(x-r,y),(x,y+r*1.38),(x+r,y),(x,y-r*1.38)],29,(1.55,2.6,3.4))
    fill('December stars')
    for j in range(41):
        v=j/20-1
        for i in range(41):
            u=(i/20-1)*sqrt(max(.001,1-v*v))
            k=3.95+2.9*cloud(2.45*u,2.63*v)
            add(mx+.415*u-.07*v,my+.397*v,28,(k*.85,k*.97,k*1.12))
        row(41)
    fill('Alpine moon')
    for layer in range(2):
        for j in range(31):
            t=j/30
            for i in range(331):
                x=3.52+i*.028
                u=x+.3*sin(5*x)*t+.14*cloud(x*3,t*5)*t
                h=max(p-abs(u-a)*b for a,p,b in [(3.7,3.36,.64),(5.5,3.21,.97),(6,3.56,1.3),(8.7,3.85,1.17),(9.57,4.5,1.21),(10.09,3.83,.8),(11.85,3.91,.96)])
                h+=.243*cloud(u*2.85,1)
                if layer:
                    h=1.66+.26*cloud(u,4)+.43*sin(u*2.5)
                y=h*(1-t)-1.8*t
                folds=cloud(6.1*u-1.44*y,1.36*y)
                g=(.054+.065*max(.0,sin(u*2.43+folds)+.45)+.283*max(0.,cos(u*3.1+folds*1.76))**2)
                k=g*min(1,max(0.,y-1.75+.74*folds))+.044+.064*exp(-1.38*abs(y-1.7))
                add(x,y,(24 if not layer else 18)-.1*t,ice(k*(.46 if layer else 1)))
            row(331)
        fill('Snowfields and broken rock')
    for j in range(39):
        y=-1.91+j*.078
        for i in range(129):
            x=3.71+i*.071
            shade=.22+.082*cloud(x*.72,5*y)
            glow=.49*exp(-1.91*(x-7.19)**2-12*(y+.36)**2)
            add(x,y,14,(shade*.36+glow,shade*.71+glow*.32,shade*1.42+glow*.047))
        row(129)
    fill('Snowdrifts')

    def fir(x,y,d,h,n,b):
        width=h*.012
        flat([(x-width,y),(x+width,y),(x,y+h)],d,ice(b))
        for j in range(n):
            f=(j+1)/n
            ey=y+h*(1-f*.76)
            w=(.19*f**.77+.012)*h*rnd(.66,1.12)
            z=d-.001*j
            for side in (-1,1):
                ox=x+rnd(-.011,.011)*h
                tendril=rnd(-.021,.017)
                length=w*side*rnd(.73,1.15)
                top=[]
                count=6
                drop=w*rnd(.24,.73)
                for k in range(count):
                    t=k/(count-1)
                    sx=ox+length*t
                    sy=ey+h*(.033+tendril+.008*sin(2*pi*t)+rnd(-.014,.014))-drop*t
                    top.append((sx,sy))
                bot=[(u,v-h*rnd(.015,.087)) for u,v in reversed(top)]
                flat(top+bot,z,ice(b*rnd(.11,.56)))
                snow=[(u,v-h*rnd(.009,.026)) for u,v in reversed(top)]
                flat(top+snow,z-.0003,ice(b*rnd(.65,2.3)))
    for i in range(100):
        x=rnd(3.88,12.42)
        fir(x,.57,13-i*.015,rnd(.46,1.5),8,.039)
    fill('Snow laden forest')
    for x,y,w,d in [(8.67,.54,.87,10),(6.31,.4,.88,9),(7.16,-.24,1.64,8)]:
        def panel(points,a,c):
            flat([(x+w*u,y+w*v) for u,v in points],d-a,c)
        panel([(-.55,0),(-.55,.3),(-.25,.52),(.49,.36),(.49,.025)],0,(.045,.022,.032))
        panel([(-.25,.54),(.37,.53),(.58,.28),(.018,.24)],.04,ice(.24))
        panel([(-.59,.28),(-.25,.54),(.018,.24),(-.25,.49)],.05,ice(.53))
        panel([(.204,.46),(.204,.62),(.24,.62),(.24,.46)],.06,(.05,.03,.023))
        panel([(.22,0),(.22,.187),(.288,.187),(.288,0)],.06,(.008,.004,.009))
        panel([(-.54,.012),(.49,.012),(.49,0),(-.54,0)],.063,ice(.11))
        panel([(-.54,.275),(.003,.22),(.003,0),(-.54,0)],.064,(.058,.022,.022))
        disc(x-w*.25,y+w*.343,d-.09,.061*w,.061*w,(2.58,.89,.255))
        for i in (-.45,-.3,-.15,.067,.174,.34):
            for j in (.084,.144):
                panel([(i,j),(i+.056,j),(i+.056,j+.049),(i,j+.049)],.12,(rnd(3,7.6),1.35,.19))
        for i in range(18):
            u=i*.033
            disc(x+w*u,y+w*(.24+u*.073),d-.19,.011,.011,(5.6,1.9,.17))
    fill('Cottages and strings of lights')

    def spruce(x,y,d,h):
        # Snow picks out the upper branches of a spruce while the fine
        # drooping tips and twigs stay dark against the moonlit sky.
        def v(u,v):
            return (x+h*u,y+h*v)
        flat([v(-.009,0),v(.009,0),v(.001,1)],d,ice(.004))
        for j in range(72):
            t=(j+1)/72
            w=.18*t**.81*rnd(.65,1.16)
            depth=d-.003*j
            up=1-.74*t
            sweep=w*rnd(.18,.84)
            rake=rnd(.6,1.0) if j%3 else rnd(.06,.54)
            side=-1 if j%2 else 1
            edge=w*side*rake
            top=[]
            end=[]
            for i in range(26):
                a=i/25
                k=a*edge
                q=up-sweep*a-.018*sin(a*pi)-rnd(.0,.013)
                top.append(v(k,q))
                end.append(v(k+side*rnd(.0,.007),q-(1-a*.46)*rnd(.008,.064)))
            flat(top+list(reversed(end)),depth,ice(rnd(.002,.021)))
            for i in range(7):
                a=i/7
                k=edge*a
                q=up-sweep*a-.016*sin(a*pi)
                r=w*rnd(.09,.33)
                twig=[]
                tip=[]
                for m in range(10):
                    b=m/9
                    u=k+r*side*b
                    sy=q-r*.33*b+.014*sin(b*pi)-rnd(.001,.011)
                    twig.append(v(u,sy))
                    tip.append(v(u+side*.004,sy-rnd(.009,.032)*(1-.37*b)))
                flat(twig+list(reversed(tip)),depth-.0003*i-.0001,ice(rnd(.005,.055)))
                if rng.random()<.89:
                    coat=[(u,sy+h*(.008+rnd(-.003,.003))) for u,sy in twig]
                    mantle=[(u,sy-h*rnd(.001,.009)) for u,sy in reversed(twig)]
                    shade=rnd(.031,.228)*(1-.33*t)
                    flat(coat+mantle,depth-.0003*i-.0002,ice(shade))
                    if rng.random()<.29:
                        disc(*coat[3],depth-.0003*i-.00025,.008,.011,ice(.85))
    for i,(x,y,h) in enumerate([(8.87,-.61,2.6),(5.14,-.65,4.45),(5.83,-.84,2.64),
                                 (9.62,-1.48,4.64),(10.9,-1.34,6.71),(11.48,-1.04,3.95),(4.57,-1.19,5.83)]):
        spruce(x,y,6-i*.5,h)
    fill('Rime on nearby firs')
    for i in range(575):
        x,y=rnd(4,12.3),rnd(-1.18,6.35)
        r=.006+.029*rng.random()**3
        disc(x,y,rnd(.6,2.8),r,r*1.16,ice(rnd(.66,1.94)))
    fill('Flurries')
    for j in range(12):
        for i in range(184):
            x=4+i*.046
            y=-1.62+j*.037+.154*cloud(x*1.5,1.1)+.023*cloud(x*18,j*.73)
            v=.24+j*.041+.086*cloud(1.74*x,j*.57)
            add(x,y,.26,ice(v))
        row(184)
    fill('Fresh snow along the sill')

build_frost()
