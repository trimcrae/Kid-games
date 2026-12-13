"""The Christmas Parlor shell, timber framing and practical light fixtures."""
def lodge():
    rng=random.Random(72445)
    def wood(name, value, vertical=False):
        m=mat(name,value,.39,.035,kind='wood')
        nt=m.node_tree
        for node in nt.nodes:
            if node.type=='VECT_MATH':
                node.inputs[1].default_value=(3.9,4.8,.095) if vertical else (.09,.58,4.)
            elif node.type=='TEX_NOISE':
                node.inputs['Distortion'].default_value=.79
            elif node.type=='BUMP':
                node.inputs['Distance'].default_value=.008
            elif node.type=='MIX_RGB':
                node.inputs[0].default_value=.73
            elif node.type=='BSDF_PRINCIPLED':
                node.inputs['Coat Weight'].default_value=.18
        return m

    chestnut=wood('Chestnut millwork',0x6a341f)
    old=wood('Smoked oak',0x371c14)
    uprights=wood('Sawn uprights',0x522c1d,True)
    lining=wood('Walnut lining',0x743719,True)
    timbers=[wood('Rustic timbers '+str(i),val) for i,val in enumerate(
        (0x6e351f,0x7f472f,0x62341b,0x733c20,0x6d341f))]
    graphite=mat('Wrought steel',0x161311,.37,.65)
    gold=mat('Patinated bronze',0xb57e49,.29,.87)
    wire=mat('Twisted wire',0x302525,.53,.25)
    light=mat('Fairy filament',0xffc478,.25,0,23)
    silk=mat('Pleated vellum',0xffd299,.6,0,3.75)
    for m in [light,silk]:
        m.cycles.emission_sampling='NONE'
    # Save the open section of the back wall for the bay window.
    for j in range(26):
        y=-3.4+(j+.5)*.635
        for a,b in ([(-14,4),(12.3,14)] if -1.3<y<6.3 else [(-14,14)]):
            box('Notched cedar boards',(a+b)/2,y,-11.48,b-a,.632,.36,rng.choice(timbers),.019)
    for x in [-13,-10.8,-3.85,3.76,12.75]:
        box('Full-height mullion',x,4.6,-11.17,.42,16,.41,uprights,.041)
    for y in (6.7,11.33):
        box('Ceiling joist',0,y,-11.1,28,.52,.68,old,.04)
        box('Chamfer',0,y-.3,-10.84,28,.095,.17,chestnut,.022)
    for s in (-1,1):
        box('Wainscot backing',s*13.6,-1.93,0,.36,2.96,26,uprights)
        for u in range(11):
            z=u*2.25-10
            box('Raised door',s*13.35,-1.89,z,.15,2.35,2.1,lining,.07)
            box('Center field',s*13.30,-1.94,z,.17,1.97,1.76,uprights,.063)
        for level,depth,height,mt in [(-3.23,.52,.28,old),(-.57,.58,.12,old),
                                     (-.44,.62,.16,chestnut),(-.35,.65,.054,gold)]:
            box('Picture rail',s*13.45,level,0,depth,height,26,mt,.019)
        for j in range(21):
            box('Lodge timbers',s*13.6,-.04+j*.64,0,.36,.634,26,rng.choice(timbers),.025)
        for z in [-10.75,-5.35,.05,5.45,10.85]:
            box('Post',s*13.29,5.58,z,.54,12.18,.60,uprights,.043)
            beam('Knee brace',(s*13,4.55,z),(s*10.74,9.54,z),.36,old)
        for i in range(10):
            beam('Ceiling boards',(0,12.99,-11.0+i*2.5),(s*13.62,8.08,-11.0+i*2.5),.19,old,2.495)
        for z in [-10.75,-5.35,.05,5.45]:
            beam('Rafter',(0,12.7,z),(s*13.62,7.86,z),.59,chestnut,.51)
        # Bronze bracket wall sconces on the side perimeter.
        for z in [-5.35,.05,5.45]:
            x=s*12.58
            box('Escutcheon',13*s,1.56,z,.14,1.33,.37,gold,.053)
            tube('Swing arm',[(s*13,1.1,z),(x,1.1,z),(x,2.01,z)],.058,gold)
            sphere('Cast finial',x,1.26,z,.145,.208,.145,gold,24,12)
            shade=cyl('Raw silk',x,2.3,z,.58,.74,silk,48,.36)
            shade.visible_shadow=False
            for y,r in [(1.937,.58),(2.657,.37)]:
                cyl('Gilt',x,y,z,r,.034,gold,48)
            point('Sconce',x-s*.12,2.24,z,0xffbd75,1.22)
    for z in [-5.32,.04,5.47]:
        box('Ridge band',0,11.8,z,6.46,.52,.51,old,.037)
    # Seasonal lighting tacked to the exposed ceiling ties.
    for z in [-10.7]:
        box('Collar tie',0,8.02,z,27.5,.57,.54,old,.045)
        for x in [-11.7,-11.4,11.4,11.7]:
            box('Strap',x,8.02,z,.15,.61,.59,graphite,.031)
    for k in range(3):
        def swag(t):
            return -13.3+8.8667*(k+t),7.83-3.72*t*(1-t),-10.05+.19*sin(t*pi)
        tube('Twined festoon',[swag(i/64) for i in range(65)],.023,wire)
        for j in range(25):
            x,y,z=swag((j+.5)/25)
            h=.12+rng.random()*.18
            cyl('Filament socket',x,y-h/2,z,.039,h,gold)
            sphere('String light',x,y-h,z,.057,.076,.057,light)
    # Hand-forged candle chandelier, above the desktop crop.
    def rim(y,r,w,mt):
        tube('Chandelier ring',[(r*cos(i*pi/56),y,-3.3+r*sin(i*pi/56)) for i in range(113)],w,mt,10)
    cyl('Stem',0,11.20,-3.3,.048,3.76,graphite,20)
    for y,r,w,mt in [(8.55,1.85,.08,graphite),(8.42,1.85,.075,gold),(8.40,1.03,.05,graphite)]:
        rim(y,r,w,mt)
    for j in range(12):
        a=j*pi/6
        x,z=1.85*cos(a),-3.3+1.85*sin(a)
        if not j%3:
            tube('Chain',[(x,8.48,z),(0,10.26,-3.3)],.027,gold,9)
        cyl('Cup',x,8.64,z,.185,.13,gold,24,.23)
        cyl('Wax',x,8.949,z,.10,.53,mat('Wax ivory',0xf4d7a2,.51,0,.61),24)
        sphere('Wick',x,9.34,z,.061,.135,.061,light)
    sphere('Hub',0,10.26,-3.3,.22,.26,.22,gold,32,12)
lodge()
