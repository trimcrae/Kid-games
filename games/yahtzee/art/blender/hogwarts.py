"""Hogwarts: the dice table is the head banquet table, inside a vaulted hall."""
rng=random.Random(921)
oak=mat('Golden age oak',0x654338,.51,.02,kind='wood')
oak2=mat('Polished endgrain',0x513520,.48,.02,kind='wood')
dark=mat('Fumed oak joinery',0x38261e,.52,kind='wood')
edge=mat('Rounded oak bead',0x896750,.40,.03,kind='wood')
gold=mat('Antique brass',0xbb9258,.35,.60,kind='metal')
goldP=mat('Gilt thread',0xe3b16f,.52,.22)
felt=mat('Deep burgundy baize',0x57313d,.94,kind='cloth')
ash=mat('Blued stone',0x394247,.81,kind='stone')
wall=mat('Blue-grey masonry',0x3d444f,.85,kind='stone')
mortar=mat('Ancient mortar',0x383441,.93,kind='stone')
trim=mat('Dressed limestone',0x71747b,.79,kind='stone')
darkstone=mat('Vault recesses',0x272b38,.86,kind='stone')
floor=[mat('Flagstone %02d'%i,c,.78,kind='stone') for i,c in enumerate((0x575264,0x514957,0x5d5462,0x484553,0x6b5860,0x565a67,0x616473))]
wax=mat('Honey wax',0xf4ddad,.53)
fire=mat('Amber fire',0xff9a31,.31,emit=3)
core=mat('Flame cores',0xffe8a4,.36,emit=6)
brassW=mat('Burnished gold goblets',0xca9953,.27,.38)
ceramic=mat('White feast plates',0xded3b7,.34)
bread=mat('Honey-brown bread',0xb3733a,.77,kind='stone')
pum=mat('Roasted pumpkin',0xf38636,.7)
wine=mat('Oxblood velvet',0x6e2c3e,.83,kind='cloth')
blues=mat('Midnight blue velvet',0x3d4e83,.83,kind='cloth')
green=mat('Deep green velvet',0x316656,.87,kind='cloth')
yellow=mat('Saffron velvet',0xa07633,.91,kind='cloth')
night=mat('Deep night through stained glass',0x26325a,.4,emit=.67)
glass=[mat('Cathedral glass %d'%i,c,.31,.12,.95) for i,c in enumerate((0x5a8cc9,0x758bcc,0xbc824e,0x5c91a0,0x7b527d,0x6d6299,0xc5a775))]
stars=mat('Moonlit sky highlights',0xadc9e2,.28,emit=1.4)

# The playable section is carved straight into the oak head table. Its broad
# solid frame, joinery, trestles and off-game service surfaces all share the
# same proportions and hardwood as the surrounding banquet furniture.
play_surface(felt,oak,edge,(7.45,4.05))
prism('Head table, thick solid oak top',roundrect(7.44,4.04,.92,1.16),-.61,-.245,oak,bevel=.045)
for x in [-4.94,0,4.94]:
    box('Carved oak trestle stretcher',x,-1.66,0,.53,2.42,.59,dark,.045)
    box('Trestle shoe',x,-3.14,0,.83,.31,6.39,oak2,.065)
    for side in [-1,1]:
        beam('Flared trestle strut',(x,-1.08,.16*side),(x,-2.97,2.80*side),.38,oak,.49)
    cyl('Trestle turned knop',x,-1.01,0,.40,.27,edge,n=12)
box('Long through-tenon beam',0,-2.07,0,12.78,.37,.54,oak,.06)
for s in [-1,1]:
    box('Serving leaf, same solid top',s*8.52,-.08,-.07,2.30,.70,7.33,oak,.09)
    box('Serving leaf leg',s*8.53,-1.87,-.23,.52,2.79,.70,oak2,.05)
    for z in [-2.74,2.67]: box('Serving leaf brass pin',s*7.52,.30,z,.13,.055,.13,gold,.024)
    for z in [-2.18,1.52]:
        cyl('Service platter',s*8.49,.305,z,.61,.068,ceramic,n=20)
        cyl('Gold goblet foot',s*8.12,.37,z+.82,.225,.10,brassW,n=12)
        cyl('Gold goblet stem',s*8.12,.55,z+.82,.075,.26,brassW,n=10)
        cyl('Gold goblet cup',s*8.12,.76,z+.82,.134,.29,brassW,n=12,r2=.239)
    candle(s*8.73,.34,-.28,1.54,(wax,fire,core))
    for i in range(4):
        sphere('Braided loaf',s*(8.26+i*.15),.48,-2.20+i*.034,.16,.16,.33,bread,10,5)
# Gilt details on vertical apron, not additional play boundaries.
for x in range(-6,7):
    if abs(x)>5:continue
    box('Apron carved panel',x,-.28,4.047,.89,.256,.045,dark,.028)
    for slope in [-1,1]:
        beam('Apron gilded lozenge',(x-.283,-.28,4.082),(x,-.28+.082*slope,4.082),.025,goldP)
        beam('Apron gilded lozenge',(x,-.28+.082*slope,4.082),(x+.283,-.28,4.082),.025,goldP)
for side in [-1,1]:
    # A full-length lateral bench makes the head table recognizably furniture.
    box('Head table dining bench',side*7.53,-1.48,4.8,3.70,.37,1.04,oak,.087)
    for a in [-1,1]:box('Bench crossed foot',side*7.53+a*1.28,-2.44,4.8,.38,1.66,.76,oak2,.035)

# Continuous flagstone floor. Rows recede in perspective, no picture plane.
box('Mortared foundation',0,-3.45,-10,42,.40,44,mortar)
for iz in range(17):
    for ix in range(16):
        x=(ix-7.5)*2.57+(.55 if iz%2 else -.58)
        z=10-iz*2.50
        box('Laid stone flag',x,-3.288,z,2.53,.095,2.47,rng.choice(floor))
        if iz in (5,10) and ix in (4,11):box('Older flag repair',x+.2,-3.236,z,.38,.012,.21,ash,yaw=.37)
# The aisle runner and silhouettes anchor the side tables in the same room.
box('Central aisle runner',0,-3.218,-14.8,4.70,.055,21.3,wine)
for s in [-1,1]:
    box('Runner gilt selvage',s*2.21,-3.184,-14.8,.065,.016,21.24,goldP)
    box('Runner inner stitch',s*1.99,-3.183,-14.8,.031,.018,21.23,goldP)
for z in [-8,-13,-18,-23]:
    for a in [-1,1]:
        beam('Stitched aisle diamonds',(0,-3.17,z+.60),(a*.62,-3.17,z),.042,goldP)
        beam('Stitched aisle diamonds',(a*.62,-3.17,z),(0,-3.17,z-.60),.042,goldP)
for s in [-1,1]:
    for row,x in enumerate([s*6.10,s*11.87]):
        box('Side banquet table',x,-.91,-12.9,2.36,.42,14.3,oak,.042)
        box('Side banquet table apron',x,-1.19,-12.9,2.12,.25,14.19,dark,.025)
        box('Banquet table velvet runner',x,-.682,-12.9,.88,.052,14.28,[wine,blues,green,yellow][row if s<0 else row+2],.017)
        for z in [-18.84,-13.1,-7.0]:
            box('Dining trestle leg',x,-2.19,z,.43,2.02,.48,oak2,.047)
            box('Dining trestle foot',x,-3.1,z,1.73,.29,.55,oak2,.04)
        for a in [-1,1]:
            xx=x+a*2.08
            box('Coordinated banquet bench',xx,-1.93,-12.9,.79,.27,13.92,oak,.039)
            for z in [-18.96,-12.93,-6.86]:box('Bench pier',xx,-2.64,z,.61,1.19,.43,oak2,.030)
        for j,z in enumerate([-7.4,-9.90,-12.55,-14.9,-17.5,-19.1]):
            for a in [-1,1]:
                cyl('Laid dinner plate',x+a*.70,-.658,z,.28,.038,ceramic,14)
                cyl('Banquet goblet',x+a*.72,-.49,z-.41,.09,.31,brassW,9,r2=.125)
            if j%2==0:
                cyl('Brass dinner candlestick foot',x,-.59,z,.20,.12,brassW,10)
                candle(x,-.50,z,1.4,(wax,fire,core))
            else:
                for dx in [-.2,0,.19]:sphere('Pumpkins in the center of banquet',x+dx,-.53,z,.157,.144,.166,pum,10,5)

# Recessed ashlar walls and genuine layered stone piers.
box('Apse wall mass',0,5.27,-29,43,17.3,.90,mortar)
for r in range(14):
    for i in range(-11,12):
        bx=(i+(.5 if r%2 else 0))*1.92
        box('Weathered ashlar',bx,-2.69+r*1.17,-28.48,1.88,1.135,.26,[wall,wall,ash,darkstone][rng.randrange(4)])
for side in [-1,1]:
    box('Hall outer aisle wall',side*18.8,5,-11,1,17.0,36,wall)
    box('Wall stone cornice',side*18.17,1.9,-11,.42,.30,36.3,trim)
    for z in [-25.7,-18.5,-11.4,-4.3]:
        x=side*15.1
        box('Pier plinth',x,-2.95,z,1.52,.71,1.48,ash,.08)
        box('Pier base molding',x,-2.41,z,1.22,.41,1.21,trim,.047)
        cyl('Gothic pier cluster',x,2.6,z,.60,9.79,ash,10)
        for a in [0,pi/2,pi,3*pi/2]:
            cyl('Engaged limestone columnlet',x+.49*cos(a),2.62,z+.49*sin(a),.195,9.85,trim,9)
        box('Pier capital',x,7.77,z,1.48,.56,1.43,trim,.06)
        # Lateral oak trusses curve toward the camera and recede into rows.
        nodes=[(side*(15.1-i*.99),7.91+4.0*sin(pi*i/30),z) for i in range(16)]
        tube('Principal vault rib',nodes,.28,oak2,6)
        for i in range(1,15,3):
            xx,yy,zz=nodes[i]
            beam('Vault reinforcement',(xx,yy,zz),(xx*.82,12.34,zz),.23,dark)

def arch_profile(x,y,w,h):
    # Two circular arcs make a true Gothic point.
    pts=[(x-w,y),(x-w,y+h*.46)]
    for i in range(1,13):
        t=i/12;pts.append((x-w+w*t,y+h*(.46+.54*t**.61)))
    pts += [(2*x-xx,yy) for xx,yy in reversed(pts[:-1])]
    return pts
def pane(label,pts,z,m):
    # Against the rear wall, normal points toward the table.
    area=sum(x*b-a*y for (x,y),(a,b) in zip(pts,pts[1:]+pts[:1]))
    seq=range(len(pts)) if area>0 else reversed(range(len(pts)))
    return mesh(label,[(x,y,z) for x,y in pts],[tuple(seq)],m)
for wX in [-9.67,-4.78,0,4.78,9.67]:
    wide=2.05 if wX else 2.44
    low=-.52 if wX else -.78
    height=7.90 if wX else 8.42
    pts=arch_profile(wX,low,wide,height)
    pane('Opaque deep window opening',pts,-28.24,night)
    tube('Gothic stone window casing',[(x,y,-28.06) for x,y in pts+pts[:1]],.217,trim,8)
    tube('Lead window cames',[(x,y,-28.035) for x,y in arch_profile(wX,low+.23,wide-.26,height-.46)],.065,gold,5)
    # Geometric lead panes, rich blue glass alternating with amber and violet.
    cols=3
    for r in range(6):
        y=low+.38+r*.60
        for c in range(cols):
            x=wX+(c-1)*(wide*.55)
            hw=wide*.275-.042
            pane('Mottled window glass',[(x-hw,y),(x-hw,y+.54),(x+hw,y+.54),(x+hw,y)],-28.18,glass[(r+c+int(wX))%len(glass)])
            if r%2==1:
                pane('Leaded stained-glass lozenge',[(x,y+.078),(x-.20,y+.27),(x,y+.48),(x+.20,y+.27)],-28.11,glass[(r+c+3)%len(glass)])
    # Tall pointed upper tracery with a rosette and night stars.
    cy=low+height*.66
    ro=.72 if not wX else .56
    tube('Rose tracery',[(wX+ro*cos(a*pi/12),cy+ro*sin(a*pi/12),-28.05) for a in range(25)],.084,gold,6)
    for p in range(8):
        a=p*pi/4
        cx,yy=wX+.51*ro*cos(a),cy+.51*ro*sin(a)
        pane('Rose petal colored glass',[(cx+.23*cos(a+j*pi/3),yy+.23*sin(a+j*pi/3)) for j in range(6)],-28.105,glass[(p+1)%len(glass)])
    for p in range(7):
        cx=wX+rng.uniform(-.31,.31); yy=cy+rng.uniform(.76,1.8);r=rng.uniform(.026,.060)
        pane('Night sky pinprick',[(cx+r*cos(j*pi/2),yy+r*sin(j*pi/2)) for j in range(4)],-28.12,stars)
    for off in [-.48,0,.48]:
        xx=wX+off*wide
        beam('Vertical carved window tracery',(xx,low,-28.07),(xx,cy-.68,-28.07),.102,trim)
    box('Window sill',wX,low-.21,-27.95,2*wide+.55,.27,.67,trim,.04)
# Four heraldic banners hang off parallel stone shafts. Drape in folds.
for i,(x,m) in enumerate([(-11.55,wine),(-5.64,green),(5.64,blues),(11.55,yellow)]):
    z=-20.15 if abs(x)>10 else -23.6
    top=6.41 if abs(x)>10 else 6.50
    width=2.22;height=3.30
    beam('House banner hanging rod',(x-width*.62,top+.05,z),(x+width*.62,top+.05,z),.14,gold)
    for s in [-1,1]:sphere('Banner rod gold finial',x+s*width*.65,top+.05,z,.13,.13,.13,gold,9,5)
    vs=[];n=22
    for j in range(n+1):
        u=j/n;sill=height-(.43 if u<.5 else .43)*abs(2*u-1)
        xx=x+width*(u-.5);zz=z+.13*sin(u*5*pi)
        vs.extend(((xx,top,zz),(xx,top-sill,zz+.09*sin(u*5*pi+.7))))
    fs=[(2*j,2*j+1,2*j+3,2*j+2) for j in range(n)]
    mesh('Full cloth banner',vs,fs,m,True)
    for s in [-1,1]:
        xx=x+s*width*.43
        beam('Banner brass stitch',(xx,top-.13,z+.19),(xx,top-height+.50,z+.21),.045,goldP)
        beam('Banner brass stitched swallowtail',(xx,top-height+.50,z+.23),(x,top-height+.16,z+.23),.045,goldP)
    center=top-1.42
    shield=[(x-.55,center+.53),(x-.50,center-.18),(x,center-.68),(x+.50,center-.18),(x+.55,center+.53)]
    pane('Raised house shield',shield,z+.22,goldP)
    pane('House shield enamel',[(x+(xx-x)*.86,center+(yy-center)*.86) for xx,yy in shield],z+.26,dark)
    motif=[(-.24,-.21),(-.24,.23),(.24,-.21),(.24,.23)]
    for s in [-1,1]:
        beam('Heraldic monogram',(x+s*.21,center-.28,z+.28),(x+s*.21,center+.26,z+.28),.071,goldP)
    beam('Heraldic monogram',(x-.21,center-.02,z+.28),(x+.21,center-.02,z+.28),.071,goldP)
# Floating candles stagger in depth. Their emissive bodies and warm point
# lighting share the same renderer as the tables, stone, and live dice.
for j,z in enumerate([-8.2,-12.4,-16.5,-21.7,-25.3]):
    for i in range(7):
        x=(i-3)*2.78+rng.uniform(-.44,.44)
        y=4.48+j*.24+rng.uniform(-.31,.41)
        candle(x,y,z+rng.uniform(-.77,.77),rng.uniform(.82,1.38),(wax,fire,core))
point('Warm feast reflected light',-7.3,4.8,-7.0,0xffcf99,103,28)
point('Warm feast reflected light',7.3,4.9,-8.0,0xffc893,104,28)
point('Aisle candles lighting the apse',0,6.7,-22,0xffbd78,264,29)
point('Moonlight across stone piers',1,8.6,-20,0x8fafff,152,24)
