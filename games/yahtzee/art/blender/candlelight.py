"""Turned tea table, candle lantern, star biscuits and cocoa."""
def side_table():
    wood=MAT['Chestnut millwork'][0]
    bronze=MAT['Patinated bronze'][0]
    black=MAT['Wrought steel'][0]
    pastry=mat('Ginger snaps',0xbd632d,.82,kind='stone')
    wax=mat('Beeswax',0xffd79f,.72,0,.82)
    sugar=mat('Icing',0xffebdd,.79)
    china=mat('Winterberry glaze',0x9e1022,.19)
    linen=mat('Ivory glaze',0xffe3c3,.22)
    cream=mat('Marshmallows',0xffefe3,.68)
    chocolate=mat('Cocoa',0x412012,.32)
    flame=mat('Flame heart',0xffbf77,.55,0,17.)
    def turn(label,x,z,profile,mt,n=64):
        pts=[(x+r*cos(i*2*pi/n),h,z+r*sin(i*2*pi/n)) for h,r in profile for i in range(n)]
        fs=[]
        for j in range(len(profile)-1):
            for i in range(n):
                a=j*n+i
                b=j*n+(i+1)%n
                fs.append((a,a+n,b+n,b))
        return mesh(label,pts,fs,mt,True)
    x,z=8.95,.07
    turn('Cabinet pedestal',x,z,[(-3.38,.01),(-3.38,1.07),(-3.33,1.11),(-3.24,1.11),
        (-3.21,.88),(-3.16,.78),(-3.11,.74),(-3.06,.5),(-2.94,.39),
        (-2.8,.32),(-2.62,.45),(-2.44,.52),(-2.28,.38),(-2.12,.27),
        (-1.89,.21),(-1.03,.32),(-.89,.44),(-.78,.78),(-.67,.95),(-.55,.99)],wood)
    turn('Edge of tray',x,z,[(-.61,.01),(-.59,1.54),(-.55,1.59),(-.48,1.62),
        (-.385,1.66),(-.343,1.66),(-.312,1.62),(-.31,1.56),
        (-.345,1.55),(-.37,1.52),(-.37,.01)],wood)
    for h,r in [(-3.23,1.1),(-2.19,.37),(-1.17,.35),(-.5,1.64),(-.314,1.589),(-.364,1.38)]:
        tube('Golden bead',[(x+r*cos(i*pi/40),h,z+r*sin(i*pi/40)) for i in range(81)],.018,bronze)
    # Cap and rolled base of the carriage lantern, with four bowed struts.
    x,z=9.38,-.65
    for h,r,w,r2,mt in [(-.31,.52,.08,.55,black),(-.243,.55,.07,.55,bronze),
                        (-.174,.48,.073,.48,black),(.96,.51,.105,.51,bronze),
                        (1.02,.59,.068,.58,black),(1.18,.58,.268,.26,black),
                        (1.33,.28,.105,.28,bronze),(1.42,.22,.106,.10,black)]:
        cyl('Lantern',x,h,z,r,w,mt,8,r2)
    for i in range(4):
        a=i*pi/2+.46
        cyl('Strut',x+.48*cos(a),.37,z+.48*sin(a),.033,1.19,black,12)
    tube('Bail',[(x+.208*cos(a*pi/16),1.65+.24*sin(a*pi/16),z) for a in range(33)],.025,bronze)
    cyl('Beeswax candle',x,.125,z,.286,.545,wax,36)
    sphere('Flame',x,.57,z,.084,.188,.084,flame,16,10)
    point('Lantern light',x,.62,z,0xff9e42,.935)
    bpy.context.scene.objects['Lantern light'].data.shadow_soft_size=.27
    x,z=8.35,.2
    turn('Cocoa mug',x,z,[(-.36,.002),(-.36,.263),(-.326,.311),(-.24,.336),(-.14,.398),
        (.013,.41),(.378,.405),(.39,.389),(.38,.362),(-.2,.309)],china)
    tube('Big handle',[(x-.34-.276*sin(a*pi/20),.064+.222*cos(a*pi/20),z) for a in range(21)],.055,china,9)
    cyl('Gilt rim',x,.374,z,.409,.023,bronze,48)
    cyl('Hot chocolate',x,.393,z,.363,.012,chocolate,48)
    for dx,dz,r in [(-.14,.02,.24),(.09,-.108,.71),(.085,.126,.6)]:
        box('Marshmallow',x+dx,.44,z+dz,.184,.139,.186,cream,.046,r)
    x,z=9.53,.703
    turn('Plate of biscuits',x,z,[(-.369,.018),(-.366,.36),(-.314,.59),(-.275,.641),(-.25,.62),(-.295,.33),(-.299,.01)],linen)
    for dx,dz,h in [(-.25,.05,-.225),(.2,-.235,-.168),(.16,.24,-.071)]:
        path=[(x+dx+r*cos(i*pi/5),z+dz+r*sin(i*pi/5)) for i in range(10) for r in [(.35 if i%2 else .169)]]
        prism('Gingerbread',path,h,h+.066,pastry,.019)
        path=[(x+dx+.77*(xx-x-dx),h+.072,z+dz+.77*(zz-z-dz)) for xx,zz in path]
        tube('Piped icing',path+path[:1],.02,sugar)
side_table()
