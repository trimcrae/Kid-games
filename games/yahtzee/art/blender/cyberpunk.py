"""Cyberpunk Neon Alley: an inset scoring pit in a robotics service bay."""
B=box
def M(name,color,rough=.65,metal=0,emit=0,tex='plain'):return mat(name,color,rough,metal,emit,tex)
def cyberpunk_bay():
    concrete=M('bay_concrete',0x2e2834,.91,.07,tex='stone')
    asphalt=M('bay_resin_floor',0x252030,.51,.18)
    rust=M('bay_heat_browned',0x58303e,.64,.36,tex='metal')
    steel=M('bay_steel',0x40374b,.51,.62,tex='metal')
    rib=M('bay_gunmetal',0x241f2e,.60,.46,tex='metal')
    silver=M('bay_worn_edges',0x766070,.66,.57)
    felt=M('bay_playcloth',0x3a213b,.97,.007,tex='cloth')
    pipe=M('bay_duct_bronze',0x674940,.43,.60,tex='metal')
    wall=M('bay_masonry',0x49333e,.92,.03,tex='stone')
    glass=M('bay_panel_glass',0x47324a,.36,.28)
    pink=M('bay_hot_pink',0xe43583,.38,.15,.66)
    violet=M('bay_cool_violet',0x8457c3,.37,.22,.42)
    amber=M('bay_sodium',0xe2a553,.42,.24,.53)
    rose=M('bay_secondary_panel',0x973b6a,.46,.24,.14)
    blue=M('bay_sign_blue',0x456594,.43,.32,.34)
    B('Industrial slab',0,-3.55,-10,46,.27,51.2,concrete)
    for k,z in enumerate([-28,-23,-18,-13,-8,-3,2,7,12,17]):
        for i,x in enumerate(range(-20,21,5)):
            B('Modular concrete floor',x,-3.392,z,4.91,.048,4.89,[asphalt,concrete,concrete,concrete][(i*7+k*11)%4])
    for x in [-8.62,8.62]:
        B('Main gutter bed',x,-3.356,-9.55,.87,.026,35.9,rib)
        for i in range(28):
            z=-26.9+i*1.27
            B('Storm grate floor',x,-3.327,z,.76,.032,1.04,steel)
            for k in [-.30,-.15,0,.15,.30]:
                B('Storm grate drainage channel',x+k,-3.30,z,.033,.008,.87,rib)
            if i%2==0:B('Floor caution dash',x+(.92 if x<0 else -.92),-3.326,z,.12,.014,1.00,amber)
    # The table was built into the service island's machinery. Piers carry
    # visible cross braces at floor level and under-console pneumatics connect
    # it to the wall trunk; artists add no second boundary above the pit.
    B('Foundation bedplate',0,-3.212,-.12,13.18,.37,7.19,rib)
    B('Foundation anchor curb',0,-2.99,-.09,12.89,.21,7.00,steel)
    B('Service island equipment housing',0,-1.627,-.12,12.86,2.53,6.89,rust)
    B('Service island upper crown',0,-.394,-.073,13.29,.49,7.20,steel)
    B('Front dark pressure duct',0,-.757,3.62,12.84,.24,.293,rib)
    B('Front nickel casing lip',0,-.91,3.77,12.39,.059,.105,silver)
    for side in [-1,1]:
        B('Pillar foot',side*4.91,-2.815,3.2,2.04,1.03,.96,rib)
        B('Pillar foot cap',side*4.91,-2.382,3.53,2.19,.149,.32,steel)
        B('Slotted fuel-cell plate',side*3.41,-1.55,3.42,2.34,.87,.207,rib)
        for n in range(7):
            B('Fuel-cell exhaust louver',side*3.41+(n-3)*.30,-1.512,3.549,.064,.565,.052,silver)
        beam('Forward gantry diagonal',(side*5.31,-2.79,3.66),(side*2.38,-1.06,3.66),.21,steel)
        beam('Forward gantry warning stripe',(side*4.97,-2.54,3.793),(side*3.51,-1.61,3.793),.041,amber)
        B('Socket panel status magenta',side*5.12,-.737,3.768,1.221,.035,.096,pink)
        B('Service channel trunk',side*9.53,-2.94,-1.36,6.56,.75,1.22,steel)
        for k in range(6):
            B('Conduit clamps',side*(6.69+k*1.03),-2.547,-1.36,.118,.123,1.36,pipe)
    B('Panel control inset',0,-1.50,3.365,2.74,1.032,.146,rib)
    B('Panel control dark glass',0,-1.49,3.459,2.51,.78,.064,glass)
    for x,c in [(-.9,pink),(-.64,violet),(-.38,violet),(.47,amber),(.74,amber),(.99,rose)]:
        B('Panel status lamp',x,-1.430,3.515,.123,.055,.032,c)
    B('Central fascia highlight',0,-1.13,3.485,2.35,.030,.053,pink)
    # Lower metro industrial hall and an asymmetric view into the rain skyline.
    for side in [-1,1]:
        x=side*15.38
        B('Service bay side wall',x,2.54,-11,.61,12.46,33.6,wall)
        for z in [-6.4,-13.12,-19.82,-26.4]:
            B('Deep rolled industry column',side*14.81,2.59,z,.87,12.15,1.0,rib)
            B('Vertical channel flange',side*14.25,2.27,z,.33,10.98,.21,steel)
            for y in [-1.94,.02,3.61,6.43]:
                B('Pillar band',side*14.19,y,z,.49,.104,1.27,pipe)
            beam('Overhead structural brace',(side*14.39,5.11,z),(side*10.88,8.06,z),.34,steel)
        for k in range(4):
            y=.51+k*.468
            B('Wall conduit',side*(14.27-k*.12),y,-11.14,.122,.16,28.9,pipe if k%2==0 else steel)
            for z in [-20.6,-15.7,-10.72,-5.68]:
                B('Wall conduit clamp',side*(14.22-k*.12),y,z,.24,.28,.108,silver)
        for zz in [-9,-17.03,-23.5]:
            B('Refrigerated wall cabinet',side*13.78,-.20,zz,1.59,5.68,2.8,steel)
            B('Wall cabinet darker frame',side*12.943,-.18,zz,.176,5.18,2.56,rib)
            B('Wall cabinet ambient color strip',side*12.84,2.12,zz,.063,.098,2.412,amber if side<0 else pink)
            for n in range(5):
                B('Wall cabinet vent',side*12.843,-1.87+n*.358,zz,.035,.046,2.06,silver)
    for z in [-7.5,-14.1,-20.6,-26.6]:
        B('Ceiling spine across alley',0,9.34,z,28.22,.75,1.11,rib)
        B('Ceiling stiffener',0,9.02,z+.43,28.04,.23,.35,steel)
        for i in [-8,-1,6]:
            B('Sodium wash fixture',i,8.88,z+.341,3.36,.121,.46,amber if i<0 else (violet if i==-1 else pink))
    # Window well is real depth: distant lit buildings behind front steel
    # jambs and a gridded glowing transit gate on the contrasting other side.
    B('Rear wall right',8.59,2.75,-23.03,14.2,12.0,.72,wall)
    B('Rear wall left margin',-12.83,2.75,-23.03,5.0,12.0,.72,wall)
    B('Rear lower window sill',-5.91,-1.67,-23.03,9.63,3.60,.72,rib)
    B('Rear anti-noise lintel',-5.91,7.71,-23.03,9.63,2.08,.72,rib)
    for x in [-10.74,-7.52,-4.26,-1.12]:
        B('Window vertical mullion',x,3.42,-22.68,.32,8.06,.37,steel)
    for y in [.01,3.63,6.65]:
        B('Window horizontal mullion',-5.91,y,-22.63,9.65,.237,.32,steel)
    B('Depth behind skyline',-5.92,3.38,-32.0,23.3,14.33,.44,blue)
    for i in range(13):
        x=-17+i*1.92;h=2.2+(i*13%9)*.78
        B('Distant server stores',x,-2.8+h*.5,-30+(i%3)*1.54,1.72,h,1.05,rib)
        for n in range(4):
            for j in [-.35,.35]:
                y=-2.38+n*.765
                if y<-2.8+h-.28:
                    B('Distant glowing windows',x+j,y,-29.47+(i%3)*1.54,.225,.211,.031,[pink,violet,blue,amber][(i*7+n*3)%4])
    B('Transit gate portal jamb',5.48,1.26,-22.63,10.87,9.29,.39,steel)
    B('Transit gate portal recess',5.48,1.24,-22.412,9.89,8.50,.17,rib)
    B('Transit gate inner magenta wash',5.48,1.17,-22.31,8.54,7.71,.075,glass)
    for x in [1.78,9.18]:
        B('Transit pink portal upright',x,1.99,-22.254,.079,6.37,.051,pink)
    B('Transit gate pink lintel',5.48,5.16,-22.244,7.45,.078,.087,pink)
    for k in range(11):
        x=2.35+k*.62;h=.44+((k*9)%7)*.136
        B('Gate standby pattern',x,2.41+h*.5,-22.259,.146,h,.069,amber if k%3 else pink)
    point('Sodium workbench key',-5.4,5.5,3.9,0xffb668,213,13)
    point('Neon pink workshop light',7.2,4.6,3.4,0xfa66b3,225,14)
    point('Rain window backlight',-7.8,5.8,-13.5,0x769ffd,253,16)
    point('Transit gate soft glow',6.3,5.4,-18.2,0xe05dca,228,14)
    # Crisp visual L accent rather than any added physical rim.
    play_surface(felt,steel,silver)
    for side in [-1,1]:
        for i in range(7):
            x=side*(4.39+.18*i)
            beam('Woven hazard flock',(x-.10,.002,-2.61),(x+.10,.002,-2.42),.013,rose)

cyberpunk_bay()
