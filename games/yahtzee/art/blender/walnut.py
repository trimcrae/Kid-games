"""The Walnut Room: a 1920s game club with a cabinetry-built dice table."""
from random import Random
from math import pi

def build_walnut_room():
    rand = Random(48791)
    m=lambda label, color, r=.65, met=0., kind='plain', e=0.: mat(label,color,r,met,e,kind)
    walnut=m('American walnut',0x65422E,.44,0,'wood')
    endwood=m('Black walnut edge',0x30231B,.46,0,'wood')
    honey=m('Burl walnut face',0x855237,.46,0,'wood')
    cherry=m('Tobacco redwood',0x603B32,.49,0,'wood')
    plaster=m('Drab olive limewash',0x4E5542,.90,0,'stone')
    plaster_sun=m('Soft olive pilasters',0x6C7353,.90,0,'stone')
    felt=m('Moss billiard wool',0x406F59,.92,0,'cloth')
    rust=m('Oxblood leather',0x71382E,.46,0,'cloth')
    rust_warm=m('Cognac leather wings',0x884939,.50,0,'cloth')
    brass=m('Old honey brass',0xAC8050,.40,.62,'metal')
    shade=m('Custard lamp shades',0xFFD08E,.56,0,'plain',.36)
    pane=m('Steel blue evening glass',0x406379,.42,.22,'glass',.11)
    pane_clear=m('Rainlit evening glass',0x678097,.57,.07,'glass',.17)
    sill=m('Aged limestone',0x8C8165,.78,0,'stone')
    runner=m('Tobacco rug wool',0x715740,.88,0,'cloth')
    runner_flare=m('Ochre rug border',0x9C7F4B,.93,0,'cloth')
    parchment=m('Drawn book paper',0xA5926D,.86,0,'plain')
    books=[m(n,c,.78,0,'cloth') for n,c in [('Forest buckram',0x3B5941),('Brick buckram',0x844536),('Inky buckram',0x354B53),('Sand buckram',0xB88A58),('Indigo buckram',0x44406A),('Ochre buckram',0x906E38)]]
    boards=[m('Oak planks '+str(i+1),c,.67,0,'wood') for i,c in enumerate((0x5A4636,0x664935,0x543E2F,0x75543A))]
    def b(label, dims, pos, material, bevel=0):
        return box(label,*pos,*dims,material,bevel=bevel)

    floor=-3.4
    # Staggered long floorboards plus a woven inset rug whose border is actual geometry.
    b('Slab below walnut flooring',(32,.2,37),(0,floor-.11,-6),endwood)
    for row in range(18):
        z=-20.7+row*1.55
        offset=(row%3)*2.1
        for j in range(6):
            x=-16.+j*6.4+offset
            b('Staggered plank',(6.38,.043,1.53),(x,floor,z),rand.choice(boards))
    b('Wool rug under table',(15.9,.045,10.45),(0,floor+.04,-.55),runner,.04)
    for x in (-7.63,7.63):
        b('Rug gold selvage',(.034,.018,9.84),(x,floor+.068,-.55),runner_flare)
    for z in (-5.45,4.35):
        b('Rug gold selvage',(15.25,.018,.034),(0,floor+.068,z),runner_flare)

    # The playing bed's bespoke rim shares the millwork directly below it.
    play_surface(felt,walnut,brass)
    b('Thick apron and playing bed frame',(13.12,.48,7.60),(0,-.41,0),endwood,.16)
    b('Raised apron panel',(11.87,.55,.14),(0,-.75,3.59),walnut,.055)
    b('Raised rear apron panel',(11.87,.55,.13),(0,-.75,-3.59),walnut,.05)
    for side in (-1,1):
        b('Raised side apron',(.14,.55,6.46),(side*6.05,-.74,0),walnut,.055)
    b('Gilded front string', (11.9,.034,.041),(0,-.55,3.69),brass)
    b('Gilded front lower string', (11.75,.023,.043),(0,-.97,3.69),brass)
    for x in (-3.82,0,3.82):
        b('Handworked front frieze panel',(3.38,.257,.068),(x,-.747,3.69),honey,.04)
        for dx in (-1.38,1.38):
            ob=b('Small apron brass intarsia',(.075,.075,.029),(x+dx,-.741,3.731),brass,.008)
            # Brass pins stay centered on the front panel.
    for x in (-5.25,5.25):
        for z in (-2.92,2.92):
            b('Apron corner block',(.88,.66,.90),(x,-.92,z),honey,.09)
            b('Tall square tapered leg',(.62,1.62,.65),(x,-2.05,z),walnut,.10)
            b('Leg outer flute',(.105,1.21,.046),(x,-2.04,z+.33),honey,.016)
            b('Short ebony toe',(.57,.45,.61),(x,-3.04,z),endwood,.07)
            b('Brass toe cap',(.67,.12,.70),(x,-3.31,z),brass,.035)
    for side in (-1,1):
        b('End trestle stretcher',(.43,.27,5.80),(5.25*side,-2.53,0),endwood,.055)
    b('Centered trestle stretcher',(10.6,.34,.35),(0,-2.62,0),walnut,.045)

    # Rectilinear, highly recognizable library architecture: books at eye-height.
    back=-10.55
    b('Back plaster and timber wall',(30,15,.45),(0,4.1,back-.67),plaster)
    for side in (-1,1):
        b('Side wall',(.38,15,28),(side*13.7,4.1,-1.3),plaster)
        b('Side room baseboard',(.19,.26,28),(side*13.50,-3.20,-1.3),endwood,.02)
        b('Side room balcony-height walnut dado',(.19,2.9,24),(side*13.49,-1.84,-1.75),walnut)
        b('Side room continuous dado rail',(.28,.18,24),(side*13.4,-.365,-1.75),honey,.03)
    b('Continuous club-room dado',(28.1,2.55,.30),(0,-1.96,back),endwood,.018)
    b('Continuous back dado rail',(28.3,.21,.37),(0,-.64,back+.22),honey,.035)
    for x in (-12.95,-6.15,6.15,12.95):
        b('Walnut pier',(.53,8.75,.52),(x,1.19,back+.08),endwood,.06)
        b('Pilaster center bead',(.11,7.9,.085),(x,1.42,back+.35),honey,.012)
        b('Pilaster block capital',(.68,.26,.67),(x,5.68,back+.17),honey,.045)
    b('Ceiling cove with club cornice',(29.3,.38,.69),(0,5.85,back+.22),honey,.052)
    b('Ceiling interior',(34,.4,33),(0,11.57,-2),plaster)
    b('Shallow ceiling beam',(28.5,.38,.60),(0,11.07,-5.18),endwood,.055)

    # Rectangular cabinet bays have 3D books, shelf niches and closed bottom doors.
    for sign in (-1,1):
        x0=9.55*sign
        b('Recessed bay backing',(6.17,6.07,.25),(x0,1.19,back+.25),endwood,.055)
        b('Library cabinet bottom skirt',(5.96,.32,1.05),(x0,-3.18,back+.78),honey,.05)
        for k in (-1,1):
            x=x0+k*1.47
            b('Fielded door',(2.78,1.38,.21),(x,-2.36,back+1.23),walnut,.06)
            b('Central burl door field',(2.45,1.02,.086),(x,-2.36,back+1.356),honey,.04)
            b('Brass cabinet pull',(.23,.095,.068),(x-k*.93,-2.34,back+1.412),brass,.016)
        for j in range(4):
            y=-1.54+j*1.36
            b('Book shelf',(5.94,.134,1.0),(x0,y,back+.79),walnut,.025)
            b('Shelf brass bead',(5.92,.037,.065),(x0,y+.02,back+1.311),brass,.007)
            if j==3: continue
            x=x0-2.72
            for idx in range(21):
                w=.18+rand.random()*.115; h=.61+rand.random()*.46
                z=back+1.15-rand.random()*.16
                b('Cloth bound book',(w,h,.47),(x+w*.50,y+.068+h*.5,z),rand.choice(books),.014 if idx%5==4 else 0)
                if idx%3!=0:
                    b('Gold spine band',(w*.72,.025,.034),(x+w*.50,y+.12+h*.78,z+.245),brass)
                if idx%8==2:
                    b('Peek of paper',(w*.79,.015,.35),(x+w*.52,y+.075+h,z-.032),parchment)
                x+=w+rand.uniform(.019,.034)
                if x>x0+2.63:break
        # Corner lamps sit on real cabinets, not painted onto a background.
        for st in (-1,1):
            x=x0+st*2.9
            b('Shelf upright',(.142,4.7,.98),(x,.72,back+.82),honey,.016)

    # A mullioned evening window anchors the central bay.
    wx,wz=0,back+.13
    b('Window recess',(10.85,5.47,.26),(wx,2.14,wz),endwood,.06)
    for i in range(5):
        for j in range(2):
            x=(i-2)*1.92
            y=.90+j*2.22
            b('Deep blue pane',(1.82,2.07,.095),(x,y,wz+.18),pane if (i+j)%4 else pane_clear,.016)
            # Small oblique glazing bars supply relief at room scale.
            for h in (-.62,.53):
                b('Thin aged glazing highlight',(1.79,.018,.021),(x,y+h,wz+.238),pane_clear)
        b('Vertical sash stile',(.16,4.70,.24),((i-2.5)*1.92,2.0,wz+.28),walnut,.025)
    b('Right sash stile',(.17,4.73,.245),(4.80,2.0,wz+.28),walnut,.025)
    for y in (-.29,2.01,4.26):
        b('Horizontal sash rail',(9.75,.16,.24),(0,y,wz+.28),walnut,.028)
    b('Limestone window sill',(10.65,.23,.62),(0,-.45,wz+.36),sill,.075)
    b('Stained yew window header',(10.55,.25,.55),(0,4.65,wz+.18),honey,.06)
    for side in (-1,1):
        x=5.48*side
        b('Antique brass wall plaque',(.26,.52,.112),(x,1.30,wz+.38),brass,.055)
        b('Lamp suspension arm',(.50,.069,.290),(x-side*.13,1.21,wz+.53),brass,.023)
        b('Ivory sconce lampshade',(.45,.43,.29),(x-side*.24,1.53,wz+.68),shade,.086)

    for x in (-5.15,5.15):
        point('Warm brass sconce pool',x,1.70,wz+1.25,0xFFD7A1,15,8.4)
    point('Diffuse cold spill from evening window',0,2.22,wz+1.31,0xC3DBFF,30,15.5)
    point('Soft gold over walnut joinery',0,3.47,5.5,0xFFD9AB,27,16)
    # Padded leather side chairs are set back from the active dice area.
    for s in (-1,1):
        cx,cz=s*8.85,-5.8
        b('Chair seat frame',(2.27,.31,2.18),(cx,-2.26,cz),endwood,.10)
        b('Oxhide button seat',(2.21,.34,1.99),(cx,-1.96,cz),rust,.13)
        b('Tall oxhide button back',(2.27,2.07,.48),(cx,-.92,cz-1.03),rust,.19)
        b('Rounded crest leather',(2.09,.43,.53),(cx,.07,cz-1.04),rust_warm,.17)
        for x in (-.95,.95):
            b('Leather arm',(.29,.34,1.91),(cx+x,-1.25,cz-.01),rust_warm,.13)
            b('Carved arm mount',(.24,.65,.22),(cx+x,-1.63,cz+.55),walnut,.045)
            for dz in (-.75,.75):
                b('Walnut chair leg',(.21,1.07,.22),(cx+x,-2.82,cz+dz),endwood,.04)
        for dx in (-.66,-.23,.23,.66):
            for dy in (-.44,.09,.60):
                b('Antique seat tuft',(.076,.076,.046),(cx+dx,-.91+dy,cz-.775),brass,.021)

build_walnut_room()
