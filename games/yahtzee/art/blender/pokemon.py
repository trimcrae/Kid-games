def pokemon_center():
    # x across the room, y up, z toward the camera.
    def m(n,c,r=.65,metal=0,e=0,k='plain'):
        return mat('Center '+n,int(c[1:],16),r,metal,e,k)
    ruby=m('carmine enamel','#a9243b',.30)
    vermilion=m('highlight enamel','#d6404c',.27)
    cream=m('warm shell','#ddceb5',.42)
    white=m('ceramic','#efe4cd',.32)
    warm=m('wall light','#bdac98',.73)
    ivory=m('linework','#f9e6b7',.45,0,.35)
    denim=m('fleet blue cloth','#344e68',.85,0,0,'cloth')
    dark=m('blue graphite','#263745',.5)
    ink=m('deep blue','#15232f',.68)
    steel=m('satin steel','#8b9da6',.43,.32,0,'metal')
    silver=m('trim alloy','#b1bfc2',.38,.48,0,'metal')
    blue=m('display glass','#70bbc2',.26,.05,.48)
    mint=m('indicator','#9affe6',.4,0,.70)
    rose=m('wait upholstery','#854d59',.85,0,0,'cloth')
    plant=m('jade foliage','#47775b',.75)
    leaves=m('lime foliage','#79a369',.72)
    tileA=m('limestone tile','#797b7a',.80,0,0,'stone')
    tileB=m('cream tile','#8f8a7d',.80,0,0,'stone')
    tileC=m('gray tile','#828a88',.79,0,0,'stone')
    grout=m('tile grout','#646665',.88)
    back=m('darker panels','#798b90',.8)
    redglow=m('red indicator','#f96d65',.5,0,.61)
    def b(n,x,y,z,w,h,d,material,bevel=.02):
        return box('Center: '+n,x,y,z,w,h,d,material,bevel=bevel)
    # The center's main intake island houses the actual game surface. Its
    # inward retaining wall is the play boundary, not a tray floating above it.
    play_surface(denim,ruby,ivory)
    b('intake island underframe',0,-.715,0,13.32,1.30,7.29,cream,.16)
    b('island top apron',0,-.34,0,13.51,.42,7.65,ruby,.16)
    b('wrapped white seam',0,-.75,0,13.48,.14,7.69,white,.045)
    b('apron bumper strip',0,-.89,0,13.27,.076,7.47,dark,.026)
    b('continuous sculpted desk front',0,-1.57,.04,12.56,1.42,6.92,cream,.27)
    b('recess at the base',0,-2.37,0,12.13,.27,6.53,dark,.145)
    b('floor-mounted pedestal',0,-2.965,0,11.62,.98,5.83,ink,.18)
    b('bright front plinth',0,-2.53,2.99,11.80,.17,.19,ruby,.04)
    for s in (-1,1):
        b('desk sculptural leg',s*4.39,-2.38,2.60,2.20,2.02,.78,cream,.13)
        b('desk leg red inset',s*4.39,-2.39,2.995,1.34,1.44,.065,ruby,.075)
        b('desk leg light',s*4.39,-2.24,3.038,1.04,.078,.027,ivory,.018)
        for i in range(4):
            b('desk air inlet',s*(2.12+i*.265),-1.50,3.515,.110,.23,.036,steel,.017)

    def badge(name,x,y,z,r):
        # Model a shallow circular relief in the facade plane.
        from math import sin,cos,pi
        def disk(label,radius,depth,material,a0=0,a1=2*pi):
            verts=[(x,y,z+depth)]+[(x+radius*cos(a0+(a1-a0)*i/36),y+radius*sin(a0+(a1-a0)*i/36),z+depth) for i in range(37)]
            mesh('Center '+name+' '+label,verts,[(0,i,i+1) for i in range(1,37)],material)
        disk('mount',r*1.094,0,ink)
        disk('enamel',r,r*.04,white)
        disk('red upper half',r,r*.056,vermilion,0,pi)
        b(name+' divider',x,y,z+r*.068,r*1.97,r*.195,r*.031,ink,r*.012)
        disk('button rim',r*.283,r*.115,ink)
        disk('button',r*.174,r*.128,white)
    badge('intake insignia',0,-1.55,3.51,.49)

    # Tile joints and an inlaid route from reception to the treatment bays.
    b('tile substrate',0,-3.50,-7,36,.22,43,grout)
    for i in range(-8,9):
        for j in range(-10,8):
            c=(tileA,tileB,tileC)[(i*i*3+j*5+i*j)%3]
            b('matte square tile',i*1.94,-3.376,j*1.97-4,1.914,.047,1.944,c,0)
    for j in range(8):
        z=4.2-j*2.8
        for s in (-1,1):
            b('red floor wayfinding stripe',s*8.22,-3.343,z,.14,.018,1.88,ruby,0)
            b('offset wayfinding mark',s*8.48,-3.342,z+.57,.14,.019,.37,cream,0)

    b('rear clinic shell',0,4.05,-21.2,36,15,.80,warm,.09)
    b('lower solid rear panel',0,-1.78,-20.67,36,2.53,.25,back,.03)
    b('horizontal red livery',0,3.63,-20.66,36,1.37,.22,ruby,.03)
    b('thin light at top of livery',0,4.28,-20.49,35,.081,.07,ivory,.012)
    b('clinic crown beam',0,9.54,-20.59,36,1.12,.55,dark,.09)
    b('clinic crown lamp',0,8.96,-20.48,33,.10,.16,ivory,.04)
    for s in (-1,1):
        # Interval gaps reveal deep inner rooms, not flat painted partitions.
        b('side partition base',s*14.30,-1.78,-12.90,.45,3.30,17,back,.10)
        b('side partition crowning',s*14.30,8.95,-12.90,.55,1.20,17,ruby,.08)
        b('side partition warm wash',s*14.03,8.45,-12.90,.20,.15,15.9,ivory,.04)
        b('side partition wall',s*14.45,5.35,-13.00,.60,6.1,17.0,warm,.06)
        for z in (-19.6,-15.0,-10.4,-5.8):
            b('side pillar',s*13.93,2.62,z,.62,10.9,.83,cream,.09)
            b('side pillar red fascia',s*13.57,3.66,z,.09,1.22,.58,ruby,.018)
            b('side pillar narrow lamp',s*13.55,4.60,z,.105,2.02,.102,ivory,.018)
        b('rear wall consultation panel',s*9.12,1.76,-20.63,6.80,7.91,.22,cream,.11)
        b('consultation doorway',s*9.12,.24,-20.43,5.94,6.21,.25,dark,.09)
        b('door display frame',s*9.14,1.18,-20.23,4.92,2.24,.19,steel,.075)
        for d in (-1,1):
            b('blue frosted observation',s*9.14+d*1.13,1.18,-20.087,1.91,1.85,.025,blue,.028)
        b('clinic door header',s*9.14,4.13,-20.22,5.45,.35,.25,ruby,.075)
        b('indicator over door',s*9.14,4.15,-20.06,.79,.145,.041,mint,.025)
        # Reception waiting seating keeps the silhouette interesting behind the desk.
        b('waiting bench frame',s*10.30,-2.39,-8.70,3.96,.28,1.55,steel,.09)
        b('waiting bench plinth',s*10.30,-2.88,-8.70,3.52,.93,1.22,dark,.12)
        for i in range(3):
            x=s*(9.04+i*1.25)
            b('seat pad',x,-2.18,-8.70,1.16,.32,1.49,rose,.11)
            b('seat back pad',x,-1.62,-9.24,1.18,.96,.31,rose,.10)

    # Layered focal wall and architectural check-in console.
    b('central reception recess',0,1.28,-20.47,9.68,10.24,.29,dark,.08)
    b('central reception light wall',0,4.95,-20.22,9.18,3.62,.19,cream,.065)
    b('enamel eave over the console',0,3.33,-19.85,9.38,.66,1.32,ruby,.14)
    b('eave warm light bar',0,3.07,-19.21,8.81,.10,.094,ivory,.028)
    badge('upper wall insignia',0,4.43,-20.02,1.05)
    for i in range(-5,6):
        b('panel fluting',(i*.78),.87,-20.13,.70,3.40,.16,(warm,back)[i%2],.026)
    b('rear counter carcass',0,-2.39,-16.77,8.60,1.94,2.32,cream,.22)
    b('reception counter top',0,-1.42,-16.72,8.89,.29,2.55,ruby,.12)
    b('continuous front kick plate',0,-3.06,-15.58,8.02,.27,.19,dark,.04)
    b('front light rail',0,-1.74,-15.50,8.04,.085,.10,ivory,.015)
    for s in (-1,1):
        b('computer screen housing',s*2.62,-.99,-17.22,1.61,.87,.35,ink,.075)
        b('terminal face',s*2.62,-.955,-17.01,1.39,.64,.075,blue,.045)
        for i in range(3):
            b('terminal status line',s*2.62-.25,-.80-i*.135,-16.964,.53-i*.085,.026,.017,mint,.007)
        b('terminal keyboard',s*2.62,-1.23,-16.51,.96,.05,.58,steel,.035)
        b('potted plant urn',s*12.64,-2.91,-12.66,.78,.82,.81,cream,.16)
        b('potted plant rim',s*12.64,-2.47,-12.66,.89,.12,.90,ruby,.06)
        for i in range(7):
            x=s*(12.64+((i%3)-1)*.19)
            b('lively lobby leaf',x,-2.15+i*.17,-12.66+(i%2)*.2,.38+i%2*.12,.43,.29,(plant,leaves)[i%2],.10)

    point('warm clinic wash',0,7.70,-9.7,0xffe5cd,95,19)
    point('blue clinic doorway',-9,4,-17,0xb5efff,78,13)
    point('red reception wash',9,4,-17,0xffa99c,50,14)
    # Ceiling channel and the three warm suspended panel banks are modeled
    # as fixtures rather than floating lights.
    b('overhead recessed ceiling',0,10.94,-14.40,36,.74,25,warm,.04)
    for z in (-19.6,-14.98,-10.34):
        b('ceiling red beam',0,10.5,z,33,.47,.43,ruby,.055)
        for x in (-10.26,0,10.26):
            b('long ceiling lamp frame',x,10.17,z,6.30,.21,.43,silver,.05)
            b('long ceiling lamp diffuser',x,10.04,z,6.00,.09,.31,ivory,.03)

pokemon_center()
