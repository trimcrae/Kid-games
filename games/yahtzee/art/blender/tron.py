"""TRON Grid: the dice surface is the junction deck over a server-grid hall."""
B=box
def M(name,color,rough=.65,metal=0,emit=0,tex='plain'):return mat(name,color,rough,metal,emit,tex)
def tron_grid():
    # Palette: graded blue-black alloy, clear cyan-white energy, no image planes.
    ink=M('grid_ink',0x111925,.75,.28)
    gun=M('grid_gunmetal',0x253b48,.52,.43)
    face=M('grid_anodized',0x354b61,.45,.52)
    seam=M('grid_seam',0x366071,.49,.38)
    felt=M('grid_playcloth',0x294961,.90,.02,tex='cloth')
    cyan=M('grid_cyan',0x20b6c7,.38,.24,.53)
    bright=M('grid_ice',0x7becf2,.32,.11,.56)
    darkcyan=M('grid_track_haze',0x224e62,.66,.26,.11)
    signal=M('grid_periwinkle',0x4b71af,.51,.29,.22)
    B('Grid continuous floor',0,-3.55,-9.2,44,.27,46,ink)
    # Staggered square road plates create screen-space depth, not a flat artwork.
    for j,z in enumerate([-29,-25,-21,-17,-13,-9,-5,-1,3,7,11,15]):
        for i,x in enumerate(range(-20,21,4)):
            B('Grid road tile',x,-3.386,z,3.94,.062,3.94,[ink,gun,ink,ink,face][(i*11+j*7)%5])
        B('Grid crosswall floor circuit',0,-3.339,z-2,40,.018,.038,darkcyan)
    for x in range(-20,21,4):
        B('Grid long circuit seam',x,-3.338,-8, .038,.019,43.8,darkcyan)
    for side in [-1,1]:
        # Aligned outer runways disappear under the room's rear wall.
        x=side*8.13
        B('Slipway raised conduit',x,-3.12,-8.6,1.11,.42,32.4,gun)
        for dx in [-.46,.46]:
            B('Continuous energy edge',x+dx,-2.894,-8.6,.045,.032,32.35,cyan)
        for k in range(11):
            z=-25.2+k*2.78
            B('Lane marker',x,-2.876,z,.34,.027,1.04,bright if k%4==0 else darkcyan)
    # A central crossing deck is a structural part of the floor island and
    # connects to the side rails, not a second floating decorative tray.
    B('Crossing central underpass',0,-3.087,.01,15.6,.63,7.1,ink)
    B('Crossing flanking branch left',-7.69,-2.603,-1.36,2.05,.43,4.8,gun)
    B('Crossing flanking branch right',7.69,-2.603,-1.36,2.05,.43,4.8,gun)
    B('Crossing inner beam',0,-1.583,-.01,12.15,2.45,5.86,face)
    B('Crossing upper deck',0,-.463,-.10,13.21,.69,7.2,gun)
    B('Crossing underside break',0,-.814,3.54,12.80,.12,.32,ink)
    for y,d,clr in [(-.51,.09,bright),(-.93,.132,cyan),(-1.87,.028,darkcyan)]:
        B('Front spliced energy route',0,y,3.67 if y>-.75 else 3.17,12.4,.041,d,clr)
    for side in [-1,1]:
        for x in [.92,2.22,3.54,4.86]:
            B('Grid fastening plate',side*x,-1.458,2.955,.86,.72,.112,ink)
            beam('Angled fascia cyan slit',(side*x-.23,-1.73,3.03),(side*x+.18,-1.21,3.03),.04,cyan)
        for z in [-2.28,2.36]:
            B('Grid load-bearing stanchion',side*4.41,-2.45,z,1.41,1.91,.84,gun)
            B('Stanchion floor armor',side*4.41,-3.267,z,1.69,.18,1.22,face)
        # Cables at plinth floor level visibly meet the powered runway.
        beam('Crossing power branch',(side*5.02,-2.594,2.75),(side*8.08,-2.901,2.75),.105,cyan)
        for z in [-9.4,-16.8,-24.2]:
            x=side*11.31
            B('Arena pylon',x,2.12,z,1.49,10.91,1.71,gun)
            B('Pylon inset',x,3.00,z+.875,.93,7.99,.12,ink)
            B('Pylon energized spine',x,3.06,z+.952,.074,7.30,.035,cyan)
            for dy in [-.13,1.79,4.20,6.25]:
                B('Pylon cold entry marker',x,dy,z+.976,.48,.046,.07,bright)
            beam('Portal diagonal haunch',(x,6.63,z),(side*8.79,9.26,z),.43,face)
            beam('Portal diagonal emissive seam',(x,6.84,z+.31),(side*8.79,9.46,z+.31),.038,bright)
        for z in [-9.0,-16.3,-22.5]:
            B('Outer hall segmented wall',side*17.25,2.44,z,.53,11.72,7.2,ink)
            for yy in [-1.14,1.26,4.90,8.08]:
                B('Side wall blue runner',side*16.93,yy,z,.038,.062,6.18,cyan if yy in [1.26,4.9] else darkcyan)
    for z in [-9.4,-16.8,-24.2]:
        B('Arena transverse truss',0,9.38,z,21.2,.77,1.06,gun)
        B('Arena truss light',0,9.313,z+.555,20.59,.044,.04,cyan)
        for x in [-7.54,-5.16,5.16,7.54]:
            B('Arena truss segment',x,9.52,z+.57,.89,.072,.04,bright)
    # A faceted back-wall core is the visual terminus of the lane system.
    B('Far server wall',0,2.75,-25.18,30,12.3,.78,ink)
    B('Back core recessed steel',0,2.33,-24.73,17.38,9.18,.17,gun)
    B('Back core black return',0,2.38,-24.61,14.09,7.43,.16,ink)
    for k,m in [(0,cyan),(1,darkcyan),(2,signal)]:
        r=1-.17*k;z=-24.47+.023*k
        ring=[(-5.8,-.2),(-4.01,-1.72),(4.01,-1.72),(5.8,-.2),(5.8,4.42),(4.01,5.88),(-4.01,5.88),(-5.8,4.42)]
        points=[(x*r,2.1+(y-2.1)*r,z) for x,y in ring]
        for a,b in zip(points,points[1:]+points[:1]):beam('Core perimeter',a,b,.085 if k==0 else .039,m)
    for i in range(-8,9):
        x=i*.535;h=.33+(i*i%9)*.18
        B('Server pulse columns',x,1.53+h*.5,-24.33,.065,h,.04,bright if i%4==0 else cyan)
    B('Grid core runway threshold',0,-2.91,-21.96,8.38,.04,.77,signal)
    point('Junction cool key',-5.7,5.4,4.8,0x65c7ee,238,13)
    point('Portal blue floor bounce',4.8,4.4,-8.4,0x5c91e2,163,16)
    point('Back core light well',0,6.1,-20,0x3fc2cb,250,17)
    point('Opposite soft reflection',8,3.1,5.3,0x94b8ef,152,13)
    # Front-to-back bands remain subordinate on the playable surface.
    play_surface(felt,gun,bright)
    for x in [-4.5,-3,-1.5,0,1.5,3,4.5]:
        B('Woven short grid',x,.002,0,.017,.002,5.2,darkcyan)
    for z in [-2.52,-1.65,-.825,0,.825,1.65,2.52]:
        B('Woven long grid',0,.002,z,10.29,.002,.017,darkcyan)

tron_grid()
