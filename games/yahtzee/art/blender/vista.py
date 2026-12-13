"""A blue-hour mountain lake in the recess behind the arched window."""

def build_vista():
    from random import Random
    from math import sin, cos, pi, exp, sqrt
    from mathutils.noise import noise
    rand=Random(6723)
    for ob in bpy.context.scene.objects:
        if ob.name.split('.')[0] in ('Arched night sky','Lake','Evening star','Moon','Snow peaks',
                                     'Snow field','Near ridge','Fir tree','Glint'):
            ob.hide_render=True

    # Keep the energy of the window independent of the room's practical lights.
    m=bpy.data.materials.new('Atmospheric distance')
    m.use_nodes=True
    tree=m.node_tree
    tint=tree.nodes.new('ShaderNodeVertexColor')
    tint.layer_name='Sky'
    emit=tree.nodes.new('ShaderNodeEmission')
    tree.links.new(tint.outputs[0],emit.inputs[0])
    tree.links.new(emit.outputs[0],tree.nodes['Material Output'].inputs[0])
    if hasattr(m,'cycles'):
        m.cycles.emission_sampling='NONE'
    v,f,c=[],[],[]
    def finish(name):
        ob=mesh(name,v,f,m)
        ob.visible_shadow=False
        a=ob.data.color_attributes.new(name='Sky',type='FLOAT_COLOR',domain='POINT')
        a.data.foreach_set('color',c)
        v.clear(); f.clear(); c.clear()
    def add(x,y,z,color):
        v.append((x,y,z))
        c.extend((*color,1))
    def poly(points,z,color):
        f.append(tuple(range(len(v),len(v)+len(points))))
        for x,y in points:
            add(x,y,z,color)
    def row(n):
        a=len(v)-n
        if a:
            f.extend((i-n,i-n+1,i+1,i) for i in range(a,a+n-1))
    def fractal(x,y):
        return sum(noise((x*s,y*s,1.5))*w for s,w in ((1,1),(2,.53),(4,.29),(8,.16),(16,.09)))
    mx,my=1.04,2.53
    for j in range(48):
        t=j/47
        for i in range(121):
            x=(i-60)*4.69/60
            y=.13+t*(1+2.75*sqrt(max(0,1-(x/4.69)**2)))
            r2=(x-mx)**2+(y-my)**2
            halo=.42*exp(-1.55*r2)+1.2*exp(-6.4*r2)
            veil=max(0,fractal(.73*x,y*2.3)-.15)*.18
            glow=exp(-.88*(y-.3))
            add(x,y,-10.69,(.008+.18*glow+.34*halo+.35*veil,.021+.39*glow+.70*halo+.5*veil,.104+.62*glow+halo+veil))
        row(121)
    finish('Cobalt sky and cirrus')
    for i in range(205):
        x,y=rand.uniform(-4.58,4.58),rand.uniform(1,3.8)
        if (x/4.67)**2+((y-1.13)/2.73)**2>.98:continue
        r=rand.uniform(.004,.017)
        poly([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],-10.66,(1.6,2.3,3.2))
    finish('Star field')
    # Mare and highland variations on the silver disc.
    for j in range(33):
        q=j/16-1
        for i in range(33):
            x=.429*(i/16-1)*sqrt(max(.0001,1-q*q))
            s=4.2+2.5*fractal(x*6,q*2.2)
            add(mx+x,my+.46*q,-10.61,(s*.81,s*.94,s*1.09))
        row(33)
    finish('Lunar disc and stars')
    # A fractured snowline running down the folds of two ridges.
    for layer in (0,1):
        for j in range(29):
            slope=j/28
            for i in range(441):
                x=4.68*(i-220)/220
                u=x+.26*slope*sin(4*x)
                h=max(peak-abs(u-cx)*k for peak,cx,k in
                      [(2.52,-2.23,.89),(2.05,-1.48,.99),(1.96,2.65,.73),(1.58,.26,.81),(1.65,-4,.6)])
                h+=.27*fractal(3*u,1.33+layer)
                h=min(h,1.13+2.7*sqrt(max(0,1-(x/4.69)**2)))
                if layer: h=.29+h*.49+.22*fractal(u,3.21)
                y=h*(1-slope)+.18*slope
                folds=fractal(6*u+1.7*y,2.4*y)
                light=max(0,.61+.57*sin(6*u)+.32*folds)
                snow=max(0,min(1,2.4*(y-1.27+.26*folds)))
                mist=exp(-2.1*(y-.17))
                k=(.018+.40*snow*light+.048*light+.076*mist)*(.36 if layer else 1)
                add(x,y,-10.55+layer*.055+.031*slope,(.43*k,k*.85,k*1.6+.041))
            row(441)
        finish('Moonlit scree' if not layer else 'Shaded foothills')
    for j in range(48):
        y=.22-j*.019
        for i in range(151):
            x=4.68*(i-75)/75
            r=rand.random()
            k=.11+.09*r+.85*r**3*exp(-3*(x-mx)**2)
            add(x,y,-10.44,(k*.36,k*.84,k*1.6))
        row(151)
    finish('Lake ripples')
    for i in range(58):
        x,y=rand.gauss(mx,.33),rand.uniform(-.61,.22)
        r=rand.uniform(.026,.22)
        poly([(x-r,y),(x,y-.009),(x+r,y),(x,y+.009)],-10.422+i*.0001,(.75,1.26,2.21))
    for side in (-1,1):
        for n in range(2):
            color=(.004,.014,.036) if n==0 else (.001,.003,.012)
            z=-10.4+n*.06
            start=1.6+n*.78 if side>0 else .38+n*1.28
            def bank(x):
                return .08-n*.35+(x-start)*.29+.076*sin(x*5)
            xs=[start+(4.63-start)*i/70 for i in range(71)]
            poly([(side*x,bank(x)) for x in xs]+[(side*4.63,-.65),(side*(start+1.2),-.65)],z,color)
            for i in range(112):
                x=rand.uniform(start,4.56)
                y=bank(x)-.028
                h=min(rand.uniform(.12,.34+.29*n)*(x-start+.26),1.12+2.5*sqrt(1-(x/4.66)**2)-y)
                outline=[(side*x,y+h)]
                for s in (-1,1):
                    flank=[]
                    for j in range(1,12):
                        w=h*j*.014*rand.uniform(.68,1.18)
                        flank.extend([(side*x+s*w,y+h*(1-j*.09)),(side*x+s*w*.39,y+h*(1-j*.083))])
                    outline.extend(flank if s<0 else reversed(flank))
                poly(outline,z+i*.00021,color)
    finish('Shoreline spruces and glitter path')

build_vista()
