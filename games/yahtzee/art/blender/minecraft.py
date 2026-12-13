def minecraft_workshop():
    def m(n,c,r=.75,metal=0,e=0,k='plain'):
        return mat('Workshop '+n,c,r,metal,e,k)
    oak=m('fresh oak',0x906139,.83,0,0,'wood')
    goldOak=m('warmed oak',0xae7c46,.79,0,0,'wood')
    walnut=m('dark oak',0x55372b,.91,0,0,'wood')
    ash=m('dry endgrain',0xba9460,.86,0,0,'wood')
    bark=m('bark edge',0x69412d,.92,0,0,'wood')
    border=m('crafting cream',0xd6b883,.65)
    moss=m('moss mat',0x455c38,.96,0,0,'cloth')
    stoneA=m('gray masonry',0x6c6a62,.93,0,0,'stone')
    stoneB=m('stone seam',0x504740,.95,0,0,'stone')
    stoneC=m('ash stone',0x868576,.93,0,0,'stone')
    stoneD=m('basalt black',0x28282c,.90,0,0,'stone')
    mossStone=m('lichen stone',0x676947,.91,0,0,'stone')
    iron=m('forged strap',0x45494a,.63,.50,0,'metal')
    ironL=m('hammered head',0x9f9b84,.42,.53,0,'metal')
    rust=m('copper port',0x9c5637,.58,.51,0,'metal')
    emerald=m('dark outside foliage',0x4e7540,.92)
    leaf=m('light outdoor foliage',0x68894b,.9)
    field=m('open hillside',0x7ba358,.94)
    sky=m('dawn window',0x88b4bc,.9,0,.15)
    cloud=m('cloud quartz',0xcfdfd5,.89)
    lamp=m('glowstone honey',0xffa731,.67,0,.90)
    lampL=m('glowstone pale',0xffdb82,.55,0,.91)
    ember=m('furnace ember',0xf05224,.71,0,.6)
    amber=m('forge fire',0xffb944,.59,0,.80)
    cyan=m('cut diamond',0x63c7c4,.36,.21,.15)
    paleCyan=m('diamond shine',0x9bd8d3,.4,.15,.17)
    screen=m('chalk marks',0xf0d3a1,.86)
    chest=m('chest honey',0xa46c32,.78,0,0,'wood')
    grass=m('planter grass',0x425f3a,.85)
    def b(n,x,y,z,w,h,d,material):
        return box('Workshop '+n,x,y,z,w,h,d,material)
    # The trough is carved directly into a substantial crafting bench.
    play_surface(moss,oak,border)
    b('crafting deck rail block',0,-.35,0,13.53,.60,7.80,oak)
    b('wide backing plank',0,-.83,0,13.55,.47,7.84,walnut)
    b('heavy workbench wing',0,-1.05,0,13.24,.25,7.55,goldOak)
    for sx in (-1,1):
        for sz in (-1,1):
            b('stone foot',sx*5.37,-3.24,sz*2.79,1.56,.28,1.50,stoneB)
            b('solid trestle leg',sx*5.34,-2.27,sz*2.81,1.12,1.80,1.13,bark)
            b('bench leg strengthening',sx*5.34,-1.57,sz*2.81,1.40,.28,1.40,iron)
            b('bench square peg',sx*5.34,-1.58,sz*3.527,.20,.17,.10,ironL)
        b('wide side stretcher',sx*5.38,-2.79,0,1.14,.39,5.77,oak)
    b('rear structural stretcher',0,-2.39,-2.64,10.49,.46,.80,walnut)
    b('front chisel drawer',0,-1.58,2.10,7.53,.80,2.91,walnut)
    for i in range(-4,5):
        x=i*1.389
        b('deck apron square end',x,-.361,3.929,1.32,.468,.080,(oak,bark)[i%2])
        b('large wood end grain',x,-.355,3.977,1.23,.393,.039,ash)
        for s in (-1,1):
            b('endgrain deep line vertical',x+s*.402,-.356,4.005,.044,.29,.022,bark)
            b('endgrain deep line horizontal',x,-.353+s*.143,4.005,.84,.039,.022,bark)
    for i in (-1,0,1):
        b('front slotted drawer',i*2.46,-1.54,3.60,2.30,.47,.12,goldOak)
        b('front drawer pull',i*2.46,-1.53,3.710,.38,.12,.14,iron)
    # Stepped wooden surrounding deck, stone subfloor, and oak alternation.
    b('subfloor',0,-3.50,-7,40,.25,44,stoneB)
    for i in range(-10,11):
        for j in range(8):
            x=i*1.81
            z=j*3.85-19+(i%2)*.2
            b('plank boards',x,-3.36,z,1.782,.07,3.81,(oak,goldOak,walnut)[(i*i+j*5)%3])
            for s in (-1,1):
                if (i+j)%2==0:
                    b('nail on board',x+s*.68,-3.322,z+1.53,.047,.01,.047,iron)
    for s in (-1,1):
        z0=-13.4
        for j in range(12):
            z=z0+(j-6)*1.53
            for k in range(4):
                a=[stoneA,stoneB,stoneC,mossStone][(j+k*4+s+j*k)%4]
                b('side foundation block',s*15.15,-2.907+k*.81,z+(k%2)*.45,1.19,.793,1.53,a)
        b('workshop side high planks',s*15.48,4.62,-12.5,1.0,9.0,19.3,oak)
        b('workshop side oak runner',s*14.84,2.07,-12.5,.35,.28,19.4,walnut)
        b('workshop side upper support',s*14.81,8.47,-12.5,.62,.66,19.2,walnut)
        for z in (-20.36,-15.30,-10.24,-5.18):
            b('side log upright',s*14.56,3.91,z,1.30,13.00,1.21,bark)
            b('side log lighter edge',s*13.892,3.91,z,.055,11.31,.75,goldOak)
            b('side log bracket',s*13.91,7.99,z,.23,1.02,1.48,iron)
    # Timber-framed window is open through the rear wall. Trees and hills
    # out the center are actual stepped geometry in the same Blender scene.
    for s in (-1,1):
        for j in range(6):
            b('rear plank bay',s*(6.47+j*1.61),4.43,-21.18,1.58,11.23,.76,(goldOak,oak,walnut)[(j+1)%3])
        b('window outer timber',s*5.46,4.58,-20.52,.73,8.30,.84,walnut)
        b('window inner sash',s*4.99,4.59,-20.41,.30,7.67,.52,goldOak)
    b('outside haze as distant pale structure',0,6.8,-32,43,22,1.0,sky)
    b('window header wall',0,9.27,-21.18,12.00,2.31,.81,oak)
    b('window head beam',0,8.017,-20.45,11.52,.72,.88,walnut)
    b('window sill',0,.936,-20.39,12.01,.62,1.30,goldOak)
    b('window middle family',0,4.44,-20.47,.29,6.85,.40,walnut)
    b('glass cross mullion',0,4.38,-20.40,9.88,.24,.42,walnut)
    for z,h,x,w in [(-28.8,3.4,0,23),(-28.0,4.7,-8,7.6),(-27.7,5.4,8,8.3),(-29.4,6.4,7,6.9),(-30.2,6.3,-10,7.2)]:
        b('green landscape raised voxel block',x,h-3.92,z,w,2.20,3.4,field)
    for x,z,h in [(-8,-26.7,5.2),(-3.6,-26.5,4.6),(2.75,-28.8,5.7),(6.75,-27.3,5.4)]:
        b('outdoor tree trunk',x,h*.5-1.3,z,.70,h,.7,bark)
        b('outside leaf crown',x,h-1.3,z,3.04,1.86,3.08,emerald)
        b('outside upper cube',x+.4,h-.02,z,2.10,1.05,2.06,leaf)
        b('outside branch leaves',x-1.18,h-1.49,z+.47,1.11,1.26,1.62,leaf)
    b('cloud broad flake',-4.9,8.65,-30.9,7.54,.76,1.05,cloud)
    b('cloud second step',-6.08,9.31,-31.1,4.08,.57,.98,cloud)
    b('cloud on right',8.68,7.67,-30.68,5.89,.71,.89,cloud)
    b('window apron oak',0,-.27,-21.03,12.0,2.15,.68,oak)
    for i in range(-9,10):
        for j in range(3):
            b('back wall foot stones',i*1.62,-3.00+j*.75,-20.80,1.58,.714,.74,(stoneA,stoneB,stoneC)[(i*i+j)%3])
    # Left forge: actual recessed opening, oak coal shelves, glowing cubical embers.
    for k in range(4):
        for i in range(4):
            if k in (1,2) and i in (1,2):continue
            b('furnace rough masonry',-9.82+(i-1.5)*.99,-2.97+k*.79,-15.24,.96,.76,2.79,(stoneA,stoneC,mossStone)[(i+k)%3])
    b('forge overhead stone',-9.82,.262,-15.21,4.35,.28,3.07,stoneB)
    b('dark furnace cavity',-9.82,-1.75,-15.73,2.08,1.59,1.08,stoneD)
    b('bottom forge rack',-9.82,-2.516,-14.11,2.32,.16,.760,iron)
    b('forge smoke stack',-9.82,3.73,-15.90,2.13,7.04,2.22,stoneB)
    for i in range(11):
        x=-10.56+(i%6)*.29
        b('forge glowing fire block',x,-2.365+(i%3)*.13,-14.66+(i//6)*.31,.25,.18+(i%3)*.24,.180,(amber,ember)[i%2])
    for x,z in [(-12.60,-12.35),(10.65,-12.25),(8.20,-14.70)]:
        b('oak lidded chest',x,-2.728,z,1.82,1.20,1.30,chest)
        b('chest seam',x,-2.30,z,1.88,.08,1.36,walnut)
        b('chest solid lid',x,-2.129,z,1.85,.25,1.32,goldOak)
        for sx in (-1,1):
            b('chest iron wrap',x+sx*.64,-2.66,z+.68,.094,1.19,.038,iron)
        b('chest brass latch',x,-2.28,z+.723,.27,.34,.123,rust)
        b('latch spot',x,-2.30,z+.789,.092,.094,.023,ironL)
    # Work supplies on stepped shelves and the diamond sample display.
    for y in (-.9,.65,2.2):
        b('oak storage shelf',10.6,y,-18.3,5.65,.23,2.24,walnut)
    for x in (7.93,13.27):
        b('side shelf legs',x,-.45,-18.5,.29,5.62,2.48,oak)
    for i in range(12):
        y=(i//4)*1.55-.50
        x=8.4+(i%4)*1.37
        b('tool crate',x,y,-18.38,1.12,.71,.89,(stoneA,chest,walnut)[i%3])
        if i%2:
            b('crate handle',x,y+.06,-17.92,.41,.11,.03,iron)
    x=10.4
    b('diamond sample rock',x,-2.79,-9.11,1.09,1.09,1.21,stoneA)
    for i,j in [(0,0),(-1,1),(1,-1),(-1,-1)]:
        b('diamond ore front pixel',x+i*.31,-2.79+j*.32,-8.493,.27,.23,.038,(cyan,paleCyan)[(i+j)%2])
    for i in range(3):
        b('diamond ore top pixel',x+(i-1)*.28,-2.228,-9.10+(i%2)*.26,.24,.030,.197,cyan)
    # Torches are square pixel-art objects; guides and shadows remain geometry.
    for x,z in [(-13.82,-8.5),(13.82,-8.5),(-5.95,-19.97),(5.95,-19.97)]:
        b('wall torch iron mounting',x,2.66,z,.41,.57,.41,iron)
        b('squared torch wood',x,2.83,z+.25,.18,.70,.19,goldOak)
        b('torches outer ember',x,3.24,z+.25,.36,.36,.38,lamp)
        b('torches bright flame core',x,3.465,z+.22,.28,.24,.24,lampL)
    point('warm furnace bounce',-9.82,-1.96,-13.68,0xff6a22,92,12)
    point('green morning window',0,5.8,-17.0,0xffddab,110,20)
    point('torch pair tint',12.71,3.5,-8.6,0xffbb5a,53,15)
    b('closed cabin roof',0,10.7,-14.0,35.5,.60,23.4,walnut)
    for z in (-19.38,-14.28,-9.18):
        b('timber roof cross braces',0,10.21,z,31.1,.46,.68,bark)
        for s in (-1,1):
            beam('framed diagonal',(s*14.5,8.36,z),(s*11.7,10.24,z),.41,goldOak)

minecraft_workshop()
