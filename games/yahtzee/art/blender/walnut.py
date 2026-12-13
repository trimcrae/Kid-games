"""The Walnut Room: a 1920s game club with a cabinetry-built dice table."""
from random import Random
from math import pi

def build_walnut_room():
    rand = Random(48791)
    m=lambda label, color, r=.65, met=0., kind='plain', e=0.: mat(label,color,r,met,e,kind)
    walnut=m('American walnut',0x572915,.44,0,'wood')
    endwood=m('Black walnut edge',0x27161A,.46,0,'wood')
    honey=m('Burl walnut face',0x8C4624,.46,0,'wood')
    plaster=m('Drab olive limewash',0x193542,.90,0,'stone')
    felt=m('Moss billiard wool',0x146251,.92,0,'cloth')
    rust=m('Oxblood leather',0x71382E,.46,0,'cloth')
    rust_warm=m('Cognac leather wings',0x884939,.50,0,'cloth')
    brass=m('Old honey brass',0xD89E4B,.40,.62,'metal')
    shade=m('Custard lamp shades',0xFFAE49,.56,0,'glass',1.6)
    runner=m('Tobacco rug wool',0x631F25,.88,0,'cloth')
    runner_flare=m('Ochre rug border',0xB78B49,.93,0,'cloth')
    parchment=m('Drawn book paper',0xA5926D,.86,0,'plain')
    books=[m(n,c,.78,0,'cloth') for n,c in [('Forest buckram',0x3B5941),('Brick buckram',0x72211C),('Inky buckram',0x354B53),('Sand buckram',0x976020),('Indigo buckram',0x272743),('Ochre buckram',0x67331A)]]
    boards=[m('Oak planks '+str(i+1),c,.67,0,'wood') for i,c in enumerate((0x412727,0x512C20,0x44241E,0x56301D))]
    def b(label, dims, pos, material, bevel=0):
        return box(label,*pos,*dims,material,bevel=bevel)

    floor=-3.4
    hero = globals().get('HERO',False)
    if hero:
        studio_furniture(floor, felt, walnut, endwood, honey, brass, rust, rust_warm)
        # Keep book and window positions identical between versions.
        for _ in range(18*6):
            rand.choice(boards)
    else:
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
                b('Small apron brass intarsia',(.075,.075,.029),(x+dx,-.741,3.731),brass)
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
            b('Shelf brass bead',(5.92,.037,.065),(x0,y+.02,back+1.311),brass)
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
        for st in (-1,1):
            x=x0+st*2.9
            b('Shelf upright',(.142,4.7,.98),(x,.72,back+.82),honey,.016)

    # A fanlight looks out over a moonlit lake. The silhouettes and glints
    # have separate depths behind the leadwork, all inside the wall recess.
    sky = m('Midnight blue sky',0x254776,kind='glass')
    mist = m('Haze over the pass',0x426FA2,kind='glass')
    mountain = m('Distant ridge',0x294368,kind='glass')
    pine = m('Near ridge',0x132744,kind='glass')
    snow = m('Ice',0x738FBC,kind='glass')
    moon = m('Moonlight',0xDEF4FF,kind='glass',e=1.3)
    lamp_core = m('Luminous silk',0xFFE9A9,kind='glass',e=2.6)
    def face(name,outline,z,material):
        return mesh(name,[(x,y,z) for x,y in outline],[tuple(range(len(outline)))],material)

    rx,ry=4.67,2.73
    spring=1.13
    def arch(rise):
        return [((rx+rise)*cos(i*pi/44),spring+(ry+rise)*sin(i*pi/44)) for i in range(45)]

    face('Arched night sky',[(-rx,-.64),(rx,-.64)]+arch(0),-10.66,sky)
    face('Lake',[(-rx,-.64),(rx,-.64),(rx,1.17),(-rx,1.17)],-10.63,mist)
    for i in range(120):
        x=rand.uniform(-rx+.04,rx-.04)
        y=rand.uniform(1.18,3.86)
        if (x/rx)**2+((y-spring)/ry)**2>.99: continue
        r=rand.uniform(.008,.036)
        face('Evening star',[(x-r,y),(x,y-r),(x+r,y),(x,y+r)],-10.59,moon)
    mx,my=1.12,2.52
    face('Moon',[(mx+.57*cos(i*pi/24),my+.57*sin(i*pi/24)) for i in range(48)],-10.56,moon)

    peaks=[(-rx,1.52),(-4.02,1.17),(-2.1,2.35),(-1.36,1.52),(-.93,1.87),(.40,.82),
           (2.36,1.64),(2.78,1.49),(3.64,2.09),(rx,1.2)]
    face('Snow peaks',list(reversed(peaks))+[(-rx,.36),(rx,.36)],-10.48,mountain)
    for j in [2,4,6,8]:
        x,y=peaks[j]
        left,right=peaks[j-1],peaks[j+1]
        path=[(x,y),((left[0]+x)/2,(left[1]+y)/2),(x-.16,y-.18),(x-.22,y-.33),
              (x+.045,y-.11),(x+.13,y-.21),(x+.12,y-.11),((right[0]+x)/2,(right[1]+y)/2)]
        face('Snow field',path,-10.45,snow)
    for sign in [-1,1]:
        face('Near ridge',[(sign*x,y) for x,y in [(1.42,.18),(rx,1.17),(rx,-.64),(3.3,-.64)]],-10.39,pine)
        for j in range(27):
            x=rand.uniform(1.7,rx-.25)
            y=(x-1.42)*.30+.14
            h=rand.uniform(.09,.37)*x
            if ((x+.15)/rx)**2+((y+h-spring)/ry)**2>.94: h=.62
            path=[(0,1),(-.1,.56),(-.049,.58),(-.157,.28),(-.09,.32),(-.21,0),
                  (.21,0),(.09,.32),(.157,.28),(.049,.58),(.1,.56)]
            face('Fir tree',[(sign*x+u*h,y+v*h) for u,v in path],-10.37+j*.001,pine)
    for j in range(12):
        x=mx+rand.uniform(-.27,.27)
        y=.3-j*.072
        w=rand.uniform(.08,.5)
        face('Glint',[(x-w,y),(x,y-.019),(x+w,y),(x,y+.019)],-10.36,snow)

    for rise,z,radius,material in [(.21,-10.13,.30,endwood),(.41,-9.87,.05,honey),(.26,-9.86,.025,brass),
                                     (-.03,-9.97,.051,brass),(-.29,-10.01,.046,endwood)]:
        path=[(x,y,z) for x,y in [((rx+rise),-.76)]+arch(rise)+[(-rx-rise,-.76)]]
        tube('Carved arched cornice',path,radius,material,8)
    for y in [-.72,1.13]:
        b('Sash',(9.54,.095,.153),(0,y,-9.95),endwood)
        b('Brass bead',(9.49,.026,.16),(0,y+.022,-9.92),brass)
    for i in range(-2,3):
        x=i*1.75
        ymax=spring+ry*sqrt(1-(x/rx)**2)
        b('Mullion',(.11,ymax+.74,.17),(x,(ymax-.74)*.5,-9.92),endwood)
        b('Brass mullion',(.019,ymax+.72,.042),(x,(ymax-.72)*.5,-9.814),brass)
    b('Window seat',(10.6,.21,.82),(0,-.78,-9.91),walnut,.055)

    def lamp(x,y,z,scale,standing):
        # A turned brass foot and spindle support the pleated shade.
        base=floor if standing else y-1.32*scale
        neck=y-.46*scale
        cyl('Lamp standard',x,(base+neck)/2,z,.076*scale,neck-base,brass)
        for dy,r,h,r2,material in [(0,.49,.12,.48,endwood),(.12,.47,.08,.46,brass),
                                   (.2,.46,.16,.18,walnut),(.36,.2,.09,.16,brass)]:
            cyl('Turned foot',x,base+(dy+.5*h)*scale,z,r*scale,h*scale,material,16,r2*scale)
        for dy,r,h,r2,material in [(-.93,.105,.22,.237,brass),(-.71,.24,.22,.14,walnut),
                                   (-.55,.16,.11,.23,brass),(-.46,.85,.88,.47,shade),
                                   (-.47,.86,.065,.845,lamp_core),(-.4,.84,.034,.833,brass),
                                   (.38,.50,.05,.48,brass),(.43,.45,.04,.39,lamp_core)]:
            cyl('Silk and brass',x,y+(dy+.5*h)*scale,z,r*scale,h*scale,material,32,r2*scale)
        for i in range(24):
            a=2*pi*i/24
            def edge(r,h):return (x+r*scale*cos(a),y+h*scale,z+r*scale*sin(a))
            beam('Shade rib',edge(.84,-.40),edge(.49,.39),.013*scale,brass)
        sphere('Finial',x,y+.51*scale,z,.09*scale,.13*scale,.09*scale,brass,9,5)
        point('Lamplight',x,y,z,0xFFB55E,35 if standing else 24,9)
    for side in [-1,1]:
        lamp(6.4*side,1.5,-5.4,1.22,True)
        lamp(5.4*side,1.25,-9.3,.78,False)
        b('Sconce bracket',(.71,.14,1.27),(5.4*side,.16,-9.8),walnut,.04)
    point('Moonlit window',0,2.5,-8.9,0x6CBFFF,28,15)
    if not hero:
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

        # The rail has a black walnut bolster, two brass beads, diamond
        # sights and a marquetry spine along its vertical face.
        def bead(name,w,d,cx,cz,width,y0,y1,m):
            outer=roundrect(w,d,cx,cz)
            inner=roundrect(w-width,d-width,cx-width,cz-width)
            ring(name,outer,inner,y0,y1,m)
        bead('Inner piping',6.233,3.431,.90,1.19,.035,.42,.432,brass)
        bead('Leather bolster',6.59,3.737,.92,1.16,.309,.42,.432,endwood)
        bead('Rounded outer welt',6.609,3.754,.92,1.16,.042,.42,.442,honey)
        bead('Edge stringing',6.772,3.904,.93,1.17,.027,.335,.381,brass)
        bead('Burl apron',6.794,3.922,.94,1.18,.066,-.137,.282,honey)
        bead('Lower shadow rail',6.795,3.924,.94,1.18,.077,-.246,-.135,endwood)
        bead('Lower stringing',6.80,3.93,.94,1.18,.06,-.155,-.118,brass)

        def lozenge(x,z,w,h):
            prism('Pearl sight',[(x+w,z),(x,z+h),(x-w,z),(x,z-h)],.432,.445,brass)
        for s in [-1,1]:
            for j in range(-4,5):
                lozenge(j*1.27,s*3.571,.113,.081)
            for j in range(-2,3):
                lozenge(s*6.427,j*.99,.083,.119)
            for x in [2.57,5.71]:
                b('Apron string',(2.77,.025,.021),(s*(x-1.45),.06,3.93),brass)
        for x in [-2.73,0,2.73]:
            for dx in [-.18,0,.18]:
                w=.168 if dx==0 else .065
                face('Apron intarsia',[(x+dx+w*.52,.06),(x+dx,.06+w),(x+dx-w*.52,.06),(x+dx,.06-w)],3.948,brass)

    # Wainscoting, cove moldings and gold tooled panels.
    for side in [-1,1]:
        for j in range(8):
            z=-8.91+3.02*j
            for y,h in [(-1.89,2.21),(2.78,5.4)]:
                b('Raised wall panel',(.18,h,2.74),(side*13.34,y,z),endwood)
                b('Recessed field',(.075,h-.14,2.56),(side*13.24,y,z),walnut if y<0 else plaster)
                for dz in [-1,1]:
                    b('Stringing',(.025,h-.46,.034),(side*13.187,y,z+dz*1.13),brass)
            b('Wall post',(.48,9.8,.19),(side*13.39,1.49,z-1.5),honey)
        b('Side dado bead',(.094,.045,22),(side*13.18,-.525,-1.75),brass)
        b('Breakfront cornice',(6.32,.26,1.29),(side*9.51,2.91,back+.84),walnut,.058)
        b('Cornice bead',(6.17,.045,1.32),(side*9.51,2.76,back+.84),brass)
        b('Cornice crown',(6.42,.09,1.42),(side*9.51,3.06,back+.84),honey,.022)
        for j in range(16):
            b('Dentil',(.23,.18,.24),(side*(6.61+j*.386),2.64,back+1.354),honey)
        for j in range(3):
            x=side*(.91+j*1.712)
            b('Under-window field',(1.63,1.94,.13),(x,-2.03,-10.068),walnut)
            b('Recessed burl panel',(1.43,1.79,.13),(x,-2.03,-9.992),honey)
            b('Inset field',(1.36,1.72,.09),(x,-2.03,-9.942),endwood)
        # Triple Art Deco rays end at a held-open curtain.
        for j in range(3):
            x=side*(4.64+j*.25)
            b('Brass wall ray',(.052,3-j*.62,.06),(x,4.44,-10.67),brass)
        for i in range(7):
            x=side*(4.99+.16*i)
            path=[(x,-.62,-9.80),(side*(5.19+.133*i),1,-9.92),
                  (side*(4.53+.22*i),3.64,-9.8),(side*(4.41+.24*i),6.28,-9.79)]
            tube('Pleated silk drape',path,.165,rust if i%2 else runner,8)

    # Brass cachepots and long folded leaves with a curling central rib.
    foliage=[m('Jade',0x1F492A),m('Laurel',0x396836),m('Bay',0x6C852E),m('Lime',0x92AB3F)]
    def plant(x,base,z,s,leaves):
        def pot(y,r,h,r2,m):
            cyl('Footed planter',x,base+s*(y+h*.5),z,r*s,h*s,m,16,r2*s)
        pot(0,.47,.11,.54,brass)
        pot(.11,.54,.84,.72,endwood)
        pot(.33,.62,.31,.688,honey)
        pot(.89,.752,.119,.753,brass)
        pot(1,.733,.04,.737,walnut)
        for i in range(leaves):
            a=i*2.3999
            reach=rand.uniform(1.15,2.08)
            height=rand.uniform(1.5,3.55)
            bend=rand.uniform(.15,.84)
            if i%3==0:
                reach*=.62
                height+=.61
                bend*=.59
            halfwidth=rand.uniform(.19,.37)
            vs=[]
            for u in range(7):
                t=u/6
                r=.28+reach*t
                y=1+height*(1-(1-t)**2)-bend*t**3
                w=halfwidth*(sin(pi*t)**.68 if u not in (0,6) else .005)
                for k in [-1,0,1]:
                    vs.append((x+s*(r*cos(a)-k*w*sin(a)),base+s*(y-abs(k)*w*.48),z+s*(r*sin(a)+k*w*cos(a))))
            color=rand.randrange(3)
            for k in range(2):
                mesh('Arched leaf',vs,[(j+k,j+k+1,j+k+4,j+k+3) for j in range(0,18,3)],foliage[color+k],True)
    plant(-10.66,floor,-2.14,1.32,40)
    plant(11.58,floor,-6.32,1.19,34)
    plant(-7.41,3.12,-9.74,.46,17)
    plant(11.33,3.12,-9.74,.62,19)

    # A reading table, with a porcelain cup of tea and a stack of novels.
    china=m('Porcelain',0xE6C591,.25)
    def reading_table(x,z):
        for y,r,h,r2,material in [(-3.31,1.12,.14,.95,endwood),(-3.2,.87,.1,.86,brass),
              (-2.86,.82,.61,.23,walnut),(-1.82,.215,1.62,.215,endwood),
              (-1.37,.29,.18,.315,brass),(-1.07,.28,.46,.83,walnut),
              (-.87,1.46,.28,1.61,endwood),(-.734,1.664,.066,1.66,brass),
              (-.63,1.694,.149,1.662,walnut),(-.55,1.51,.018,1.51,honey)]:
            cyl('Reading table',x,y,z,r,h,material,32,r2)
        for j,theta in enumerate((.24,.038,-.164)):
            xx=x+.49
            zz=z-.31
            for dy,w,h,d,material in [(0,1.36,.05,1.09,books[j]),(.136,1.35,.218,1,parchment),
                                      (.266,1.36,.05,1.09,books[j])]:
                box('Closed book',xx,-.52+j*.291+dy,zz,w,h,d,material,.014,theta)
            for offset,w,material in [(0,1.36,books[j]),(-.57,.034,brass),(.4,.034,brass),(.46,.034,brass)]:
                box('Bound spine',xx+offset*cos(theta)-.5*sin(theta),-.39+j*.291,
                    zz-offset*sin(theta)-.5*cos(theta),w,.268,.114 if offset else .09,material,0,theta)
        x-=.65
        z+=.437
        for y,r,h,r2,material in [(-.5,.47,.05,.612,china),(-.465,.614,.025,.61,brass),(-.45,.55,.012,.56,china),
                                 (-.374,.21,.22,.42,china),(-.171,.42,.205,.45,china),
                                 (-.066,.46,.03,.46,brass),(-.048,.39,.014,.39,endwood)]:
            cyl('Tea service',x,y,z,r,h,material,24,r2)
        tube('Handle',[(x+(.4+.26*sin(i*pi/12)),-.247+.144*cos(i*pi/12),z) for i in range(13)],.038,china)
    reading_table(9.128,-.7)

    if not hero:
        # Diamond motifs and concentric woven bands in the rug.
        for size in [0,.17,.98,1.18]:
            w,d=7.85-size,5.1-size
            for s in [-1,1]:
                b('Selvage',(.057,.015,2*d),(w*s,floor+.081,-.55),runner_flare)
                b('Selvage',(2*w,.015,.063),(0,floor+.081,-.55+s*d),runner_flare)
        for s in [-1,1]:
            def pattern(x,z):
                for w,m,h in [(.32,runner_flare,.091),(.24,runner,.10),(.087,runner_flare,.109)]:
                    face_xz=[(x+w,floor+h,z),(x,floor+h,z-w),(x-w,floor+h,z),(x,floor+h,z+w)]
                    mesh('Woven diamond',face_xz,[(0,1,2,3)],m)
            for j in range(-10,11):pattern(.725*j,s*4.528-.55)
            for j in range(-5,6):pattern(s*7.27,.74*j-.55)

    # Tall viewports see the upper wall and a stepped pendant above the
    # table. Its nested glass drums catch a warm light through the fretwork.
    for y,r,h,r2,material in [
        (10.42,.062,3,.062,brass),(11.26,.18,.24,.46,walnut),
        (9.35,.28,.27,.11,brass),(9.08,1.89,.31,.23,endwood),
        (8.92,1.91,.11,1.91,brass),(8.68,1.81,.38,1.83,shade),
        (8.45,1.87,.11,1.87,brass),(8.28,1.37,.29,1.38,lamp_core),
        (8.12,1.41,.087,1.43,brass),(8,.63,.22,1.28,shade),(7.88,.69,.105,.69,endwood),
        (7.78,.08,.18,.32,brass)]:
        cyl('Tiered pendant',0,y,-3,r,h,material,32,r2)
    for j in range(24):
        a=j*pi/12
        def arm(r,y):
            return (r*cos(a),y,-3+r*sin(a))
        if j%4==0:
            beam('Harp',arm(.19,10.54),arm(1.76,9.01),.043,brass)
        beam('Fret',arm(1.845,8.47),arm(1.845,8.88),.064,brass)
        beam('Fret',arm(1.385,8.12),arm(1.385,8.45),.04,endwood)

def studio_furniture(floor, felt, walnut, endwood, honey, brass, rust=None, cognac=None, inlay=None):
    """Close-up joinery and upholstery for the Cycles beauty pass."""
    rng = Random(38492)

    def soft_box(label, center, size, finish, radius, yaw=0):
        ob = box(label, *center, *size, finish, bevel=radius, yaw=yaw)
        if radius:
            ob.modifiers[0].segments = 5
            for poly in ob.data.polygons:
                poly.use_smooth = True
            ob.modifiers.new('Face weighted normals', 'WEIGHTED_NORMAL')
        return ob

    def loft(label, rows, finish):
        # The profiles run up outside edges and back down inside the rim.
        n = len(rows[0])
        faces = []
        for j in range(len(rows)-1):
            for i in range(n):
                a, b = j*n+i, j*n+(i+1)%n
                faces.append((a,a+n,b+n,b))
        return mesh(label, [p for row in rows for p in row], faces, finish, True)

    def turn(x, z, finish, profile, count=72):
        rings = []
        for y, radius, *flute in profile:
            depth = flute[0] if flute else 0
            rings.append([(x+r*cos(a),y,z+r*sin(a)) for i in range(count)
                          for a in [2*pi*i/count] for r in [radius-depth*(.5+.5*cos(12*a))]])
        loft('Turned ' + finish.name, rings, finish)

    # Playable outline matches play_surface. Only the curved returns and
    # molding subdivisions change for close-up highlights.
    def stock(label, profile, finish):
        rows = []
        for y, w, d, rx, rz in profile:
            rows.append([(x,y,z) for x,z in roundrect(w,d,rx,rz,32)])
        return loft(label, rows, finish)

    prism('Continuous dice floor', roundrect(6.18,3.38,.89,1.21,32), -.24,-.01, felt)
    stock('Continuous walnut rail', [
        (-.31,6.66,3.79,.85,1.09),(-.24,6.74,3.87,.91,1.15),
        (-.14,6.75,3.88,.92,1.16),(.282,6.75,3.88,.92,1.16),
        (.351,6.76,3.89,.92,1.16),(.381,6.76,3.89,.92,1.16),
        (.403,6.755,3.885,.915,1.155),(.416,6.741,3.871,.901,1.141),
        (.421,6.72,3.85,.88,1.12),(.421,6.68,3.81,.86,1.10),
        (.421,6.21,3.41,.94,1.25),(.421,6.16,3.36,.92,1.24),
        (.417,6.144,3.346,.911,1.23),(.407,6.131,3.335,.90,1.221),
        (.392,6.124,3.327,.891,1.211),(.369,6.1218,3.32475,.8892,1.209),
        (.29,6.1218,3.32475,.8892,1.209),(-.24,6.1218,3.32475,.8892,1.209)
    ], walnut)

    def bead(label, w, d, rx, rz, width, y0, y1, r, finish):
        # Roll the outside corners of the section to catch the overhead light.
        def row(y, q):
            return (y, w-q, d-q, rx-q, rz-q)
        stock(label, [row(y0,r),row(y0+r*.3,r*.29),row(y0+r,0),
                      row(y1-r,0),row(y1-.29*r,.29*r),row(y1,r),
                      row(y1,width-r),row(y1-.29*r,width-.29*r),
                      row(y1-r,width),row(y0,width)], finish)

    bead('Outer brass strip',6.73,3.86,.89,1.13,.048,.396,.429,.009,brass)
    bead('Inner brass strip',6.233,3.431,.9,1.19,.034,.402,.43,.009,brass)
    bead('Inlaid black walnut',6.59,3.737,.92,1.16,.309,.379,.442,.019,endwood)
    bead('Outer welt',6.614,3.764,.944,1.187,.034,.406,.435,.012,honey)
    bead('Apron shoulder',6.777,3.907,.937,1.177,.041,.335,.381,.012,brass)
    bead('Upper rope',6.788,3.918,.94,1.18,.071,.285,.333,.02,endwood)
    bead('Burl apron',6.794,3.922,.94,1.18,.085,-.137,.278,.036,honey)
    bead('Lower rope',6.795,3.924,.94,1.18,.077,-.246,-.135,.037,endwood)
    bead('Lower stringing',6.805,3.934,.95,1.19,.065,-.155,-.118,.012,brass)
    bead('Lower apron',6.689,3.82,.87,1.11,.231,-.368,-.228,.061,walnut)
    bead('Apron bullnose',6.557,3.777,.86,1.11,.13,-.54,-.343,.06,endwood)

    def sight(x,z,w,h):
        diamond = [(x+w,z),(x,z+h),(x-w,z),(x,z-h)]
        prism('Diamond inlay',diamond,.431,.451,brass,.005)
        for s in (-1,1):
            cyl('Small brass dot',x+s*w*1.53 if w>h else x,.4445,
                z+s*h*1.53 if h>w else z,.017,.008,brass,18)
    mark = inlay or sight
    for side in (-1,1):
        for j in range(-4,5):
            mark(j*1.27,side*3.571,.113,.081)
        for j in range(-2,3):
            mark(side*6.427,j*.99,.083,.119)

    # Curved brass corner guards with domed tacks.
    for a in range(4):
        sign_x, sign_z = [(1,1),(-1,1),(-1,-1),(1,-1)][a]
        def bend(radius,y,t):
            theta=(t+a)*pi/2
            return (5.83*sign_x+(.92+radius)*cos(theta),y,2.73*sign_z+(1.16+radius)*sin(theta))
        loft('Brass corner cap', [[bend(r,y,j/48) for j in range(49)]
              for y,r in [(-.108,.029),(-.098,.06),(-.08,.065),(.25,.065),
                          (.28,.062),(.304,.051),(.318,.03),(.333,.013)]], brass)
        for t in (.1,.9):
            x,y,z = bend(.062,.109,t)
            sphere('Brass tack',x,y,z,.048,.048,.048,brass,18,9)
        if sign_z == 1:
            for x in (1.35*sign_x,4.09*sign_x):
                soft_box('Brass string',(x,.061,3.923),(2.19,.021,.015),brass,.006)

    for x in (-2.73,0,2.73):
        for k in (-1,0,1):
            r=.146 if k==0 else .056
            cx=x+k*.187
            mesh('Gilt lozenge', [(cx+.7*r,.061,3.926),(cx,.061+r,3.926),
                 (cx-.7*r,.061,3.926),(cx,.061-r,3.926),(cx,.061,3.958)],
                 [(j,(j+1)%4,4) for j in range(4)],brass)

    # A carved apron spans the four tapered and fluted legs. The toe of each
    # ferrule lands in the pile of the rug.
    soft_box('Bed frame',(0,-.475,0),(12.95,.43,7.35),endwood,.11)
    for s in (-1,1):
        soft_box('Apron',(0,-.79,s*3.54),(11.99,.63,.208),walnut,.056)
        for y in (-.593,-1.016):
            soft_box('Gilt bead',(0,y,s*3.653),(11.91,.026,.024),brass,.008)
        for x in (-3.82,0,3.82):
            soft_box('Recessed field',(x,-.804,s*3.65),(3.632,.357,.058),endwood,.027)
            soft_box('Raised panel',(x,-.804,s*3.683),(3.499,.291,.068),honey,.03)
            for dx in (-1.57,1.57):
                sphere('Brass pin',x+dx,-.8,s*3.72,.044,.044,.022,brass,12,6)

        soft_box('Side apron',(s*5.95,-.79,0),(.29,.61,6.97),walnut,.052)
        soft_box('End stretcher',(s*5.25,-2.58,0),(.32,.25,5.83),walnut,.052)
        for z in (-2.92,2.92):
            x = s*5.25
            soft_box('Apron corner',(x,-.91,z),(.93,.678,.94),walnut,.074)
            turn(x,z,brass,[(-3.343,.001),(-3.343,.211),(-3.334,.231),
                             (-3.317,.245),(-3.267,.245),(-3.24,.222),(-3.155,.207),(-3.13,.179)])
            turn(x,z,endwood,[(-3.141,.187),(-3.116,.206),(-3.089,.241),
                               (-3.021,.293),(-2.938,.321),(-2.854,.294),(-2.8,.235)])
            turn(x,z,walnut,[(-2.823,.239),(-2.777,.252),(-2.744,.342),(-2.715,.363),
                              (-2.63,.363),(-2.61,.315),(-2.571,.272),(-2.52,.272),
                              (-2.41,.289,.016),(-2.29,.302,.024),(-1.88,.347,.035),
                              (-1.786,.359,.029),(-1.692,.364,.015),(-1.666,.359),
                              (-1.613,.325),(-1.545,.341),(-1.50,.401),(-1.426,.449),
                              (-1.354,.445),(-1.294,.403),(-1.222,.382)],120)
            for y,r in [(-3.12,.206),(-2.786,.295),(-2.524,.29),(-1.601,.351),(-1.302,.433)]:
                turn(x,z,brass,[(y-.026,r-.031),(y-.021,r-.003),(y-.012,r),
                                 (y+.012,r),(y+.023,r-.005),(y+.027,r-.03)])
    soft_box('Cross stretcher',(0,-2.58,0),(10.6,.202,.233),walnut,.05)

    # A recessed diamond stitch and russet welts wrap the overstuffed seat.
    for side in ((-1,1) if rust is not None else ()):
        x,z = side*8.85,-5.8
        soft_box('Seat frame',(x,-2.26,z),(2.29,.33,2.2),walnut,.095)
        soft_box('Seat pad',(x,-1.96,z),(2.26,.422,2.09),rust,.192)
        soft_box('Curved crest',(x,-.85,z-1.07),(2.44,2.39,.476),cognac,.223)
        soft_box('Leather back',(x,-.853,z-.946),(2.37,2.315,.321),rust,.159)
        for sign in (-1,1):
            for d in (-.778,.778):
                tx,tz=x+sign*.922,z+d
                turn(tx,tz,walnut,[(-3.38,.072),(-3.287,.112),(-3.216,.095),
                      (-3.077,.139),(-2.984,.096),(-2.59,.125),(-2.533,.177),(-2.349,.164)])
                turn(tx,tz,brass,[(-3.39,.082),(-3.373,.097),(-3.29,.119),(-3.253,.102)])
            soft_box('Leather arm',(x+sign*1.002,-1.53,z+.036),(.434,.906,1.94),rust,.199)
            soft_box('Scroll arm',(x+sign*1.023,-1.029,z+.03),(.464,.461,2.01),cognac,.223)
            for i in range(12):
                sphere('Nailhead',x+sign*1.023+.156*sin(i*pi/6),-1.029+.154*cos(i*pi/6),
                       z+1.035,.021,.021,.021,brass,12,7)
        for h in (-1.86,-2.05):
            pts = [(x+u,h,z+v) for u,v in roundrect(1.106,1.028,.194,.194,16)]
            tube('Cushion welt',pts+[pts[0]],.018,cognac,8)
        pts = [(x+u,-.85+v,z-.797) for u,v in roundrect(1.106,1.104,.19,.19,16)]
        tube('Back welt',pts+[pts[0]],.022,cognac,8)
        grid=144
        vs=[]
        for j in range(grid+1):
            v=(j/grid-.5)*2.102
            for i in range(grid+1):
                u=(i/grid-.5)*2.14
                p=sin(pi*(u/.48+v/.353))**2
                q=sin(pi*(u/.48-v/.353))**2
                depth=.087*(p*q)**.25+.07*(p*q)**.065
                fade=min(1,(1.072-abs(u))*11,(1.055-abs(v))*11)
                vs.append((x+u,-.85+v,z-.795+depth*fade))
        mesh('Diamond quilting',vs,[(i,i+1,i+grid+2,i+grid+1)
             for i in range(grid*(grid+1)) if i%(grid+1)!=grid],rust,True)
        for j in range(-5,6):
            for i in range(-4,5):
                if (i+j)%2==0:
                    sphere('Covered button',x+i*.24,-.85+j*.1765,z-.715,.046,.046,.025,cognac,18,8)

    # Two grain directions in a traditional herringbone parquet.
    boards = [mat('Oak parquet left',0x512C20,.51,kind='wood'),
              mat('Oak parquet right',0x47281C,.51,kind='wood')]
    box('Subfloor',0,floor-.086,0,34,.14,27,endwood)
    pitch=.584
    for i in range(-19,20):
        for j in range(-5,6):
            for k,(dx,dz) in enumerate([(2,.5),(4.5,2)]):
                u,v = 4*j-i+dx,4*j+i+dz
                x,z=(u+v)*pitch/sqrt(2),(v-u)*pitch/sqrt(2)
                if abs(x)>15.6 or abs(z)>12: continue
                box('Parquet',x,floor,z,pitch*4-.007,.044,pitch-.007,
                    boards[k],.007,pi/4 if not k else -pi/4)

    # Woven stars and stylised flowers. Group the flat motifs by thread colour.
    claret=mat('Kashan claret',0x76232A,.96,kind='cloth')
    indigo=mat('Kashan indigo',0x142638,.98,kind='cloth')
    gold=mat('Kashan ochre',0xCB8649,.95,kind='cloth')
    cream=mat('Kashan cream',0xEFD4A1,.96,kind='cloth')
    soft_box('Wool pile',(0,floor+.046,-.55),(15.9,.072,10.45),claret,.031)
    weave={}
    def weave_face(color, outline, layer):
        vs,fs=weave.setdefault(color,([],[]))
        first=len(vs)
        vs.extend((x,floor+.084+.001*layer,z-.55) for x,z in outline)
        fs.append(tuple(reversed(range(first,len(vs)))))
    def star(x,z,r,points,inner,color,layer):
        weave_face(color,[(x+w*cos(a),z+w*sin(a)) for i in range(points*2)
            for w,a in [(r*(inner if i%2 else 1),pi*i/points)]],layer)
    def flower(x,z,r,colors,layer):
        for i,(w,n,h) in enumerate([(1,8,.56),(.877,8,.53),(.57,4,.83),(.41,4,.82),(.22,8,.37)]):
            star(x,z,r*w,n,h,colors[i],layer+i)
    for d,w,color in [(0,.025,gold),(.1,.033,indigo),(.203,.023,cream),
                      (.28,.018,gold),(.83,.455,indigo),(1.3,.02,gold),(1.415,.032,cream),
                      (1.6,.098,indigo),(1.755,.022,gold)]:
        x,z=7.9-d,5.175-d
        for s in (-1,1):
            weave_face(color,[(-x-w,s*z-w), (x+w,s*z-w), (x+w,s*z+w), (-x-w,s*z+w)],1)
            weave_face(color,[(s*x-w,-z+w),(s*x+w,-z+w),(s*x+w,z-w),(s*x-w,z-w)],1)
    for s in (-1,1):
        for j in range(-9,10):
            flower(j*.782,s*4.36,.367,(gold,claret,cream,indigo,gold),3)
        for j in range(-5,6):
            flower(s*7.05,j*.795,.367,(gold,claret,cream,indigo,gold),3)
        for j in range(-23,24):
            star(j*.264,s*3.571,.075,4,.53,cream,4)
        for j in range(-13,14):
            star(s*6.26,j*.262,.075,4,.53,cream,4)
        for j in range(-143,144):
            x=j*.054
            w=rng.uniform(.115,.195)*s
            weave_face(cream,[(x-.02,s*5.204),(x+.02,s*5.204),(x+.026,s*5.208+w),(x-.002,s*5.208+w)],1)
    for j in range(-5,6):
        for k in range(-3,4):
            flower(j*1.087,k*.916,.423 if (j+k)%2 else .27,
                   (indigo,gold,claret,indigo,cream),3)
    for color,(vs,fs) in weave.items():
        mesh('Woven motifs',vs,fs,color)


if not globals().get('FURNITURE_ONLY'):
    build_walnut_room()
