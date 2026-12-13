"""High-resolution set dressing for the Cycles pass. Run after walnut.py."""

def dress_library():
    rng = random.Random(2871)
    # These props have economical equivalents in the real-time room export.
    replace = {'Arched leaf', 'Footed planter', 'Tea service', 'Handle',
               'Pleated silk drape', 'Reading table', 'Brass wall ray'}
    for obj in list(bpy.context.scene.objects):
        if obj.name.split('.')[0] in replace:
            bpy.data.objects.remove(obj, do_unlink=True)

    walnut = MAT['American walnut'][0]
    burr = MAT['Burl walnut face'][0]
    ebony = MAT['Black walnut edge'][0]
    gilt = mat('Bright gold leaf', 0xFFC968, .22, .74)
    bronze = mat('Burnished copper', 0xC37440, .25, .78)
    green = mat('Peacock glaze', 0x135457, .16, .12)
    cream = mat('Bone china', 0xFFF3D4, .13)
    coffee = mat('Coffee', 0x321009, .12)
    soil = mat('Soil', 0x20100A, .99)
    def circle(x,y,z,r,m,section=.018,steps=64):
        pts=[(x+r*cos(i*2*pi/steps), y, z+r*sin(i*2*pi/steps)) for i in range(steps+1)]
        tube('Turned bead', pts, section, m, 6)

    def turn(label,x,z,profile,m,n=64):
        # Radii from a vertical section of a turned piece, including the return.
        verts=[(x+r*cos(i*2*pi/n), y, z+r*sin(i*2*pi/n))
               for y,r in profile for i in range(n)]
        faces=[]
        for j in range(0,len(verts)-n,n):
            for i in range(n):
                a,b=j+i,j+(i+1)%n
                faces.append((a,a+n,b+n,b))
        return mesh(label,verts,faces,m,True)

    # Loose, spiralling rosettes of glossy strap leaves. Two raised shoulders
    # flank a pale midrib. Each blade twists independently toward its tip.
    leaf_colors = (0x215335,0x397641,0x638C38,0x739836,0x265B2D,0x477637)
    foliage = [mat('Ribbon leaf '+str(i),c,.36) for i,c in enumerate(leaf_colors)]
    stripe = mat('Leaf rib',0x99AB4C,.46)
    def plant(x,y,z,s,leaves):
        def pottery(profile,m):
            turn('Fluted cachepot', x,z, [(y+v*s,r*s) for v,r in profile],m,40)
        pottery([(0,.46),(.06,.54),(.12,.53),(.16,.46),(.17,.47)],bronze)
        pottery([(.15,.47),(.23,.54),(.44,.625),(.68,.679),(.86,.682),(.94,.7),
                 (.98,.68),(.96,.62),(.88,.62)],green)
        for h,r,w in [(.12,.507,.032),(.24,.548,.019),(.86,.685,.019),
                      (.92,.697,.043),(.99,.707,.021)]:
            circle(x,y+h*s,z,r*s,bronze if w>.025 else gilt,w*s,40)
        cyl('Compost',x,y+.902*s,z,.648*s,.045*s,soil,36)
        for i in range(30):
            a=i*2*pi/30
            tube('Copper reed',[(x+r*s*cos(a),y+v*s,z+r*s*sin(a)) for v,r in
                [(.23,.542),(.44,.626),(.68,.68),(.85,.682)]],.014*s,bronze,4)
        for j in range(leaves):
            f=(j+.5)/leaves
            a=j*2.39996
            spread=(1-f)**.75*rng.uniform(1.95,2.55)+.13
            height=1.35+f*2.42+rng.uniform(-.23,.28)
            bend=(1.68-1.49*f)*rng.uniform(.62,1.07)
            width=rng.uniform(.108,.222)
            twist=rng.uniform(-1.3,1.3)
            vs=[]
            for i in range(25):
                t=i/24
                d=.09+spread*(.14+.86*t**1.57)
                h=.86+height*(1-(1-t)**1.92)-bend*t**3
                w=width*(.058*(1-t)+sin(t*pi)**.69+.002)
                roll=twist*t+.17*sin(7*t+a)
                theta=a+.13*t*sin(a*6)
                # Rotate the transverse section around the tangent to the blade.
                up=1.92*height*(1-t)**.92-3*bend*t*t
                out=spread*1.35*t**.57
                slope=math.atan2(up,out)
                for k in [-1,-.7,-.08,-.031,.031,.08,.7,1]:
                    pitch=.34*abs(k)**1.55+.09*abs(k)**6*sin(26*t+a)
                    rise=w*(k*sin(roll)+pitch*cos(roll))
                    offset=w*(k*cos(roll)-pitch*sin(roll))
                    r=d-rise*sin(slope)
                    vs.append((x+s*(r*cos(theta)-offset*sin(theta)),
                               y+s*(h+rise*cos(slope)),
                               z+s*(r*sin(theta)+offset*cos(theta))))
            leaf=mesh('Curled blade',vs,[(i,i+1,i+9,i+8) for i in range(192) if i%8!=7],
                      rng.choice(foliage),True)
            leaf.data.materials.append(stripe)
            for p in leaf.data.polygons:
                if p.index%7==3:
                    p.material_index=1

    plant(-10.66,-3.4,-2.14,1.32,57)
    plant(11.58,-3.4,-6.32,1.19,48)
    plant(-7.41,3.12,-9.74,.46,21)
    plant(11.33,3.12,-9.74,.62,23)

    # Turned pedestal, pie-crust rim and a sunburst of book-matched veneer.
    x,z=9.128,-.7
    turn('Jacobean pedestal',x,z,[(-3.39,.99),(-3.32,1.08),(-3.26,1.07),
         (-3.19,.82),(-3.13,.76),(-2.99,.73),(-2.84,.38),(-2.64,.24),
         (-2.54,.26),(-2.42,.331),(-2.26,.325),(-2.09,.231),(-1.62,.165),
         (-1.45,.24),(-1.29,.42),(-1.19,.43),(-1.11,.32),(-.88,1.4),
         (-.81,1.53),(-.59,1.54)],ebony)
    turn('Carved lip',x,z,[(-.8,1.5),(-.78,1.59),(-.7,1.68),(-.62,1.668),
         (-.535,1.6),(-.535,1.54),(-.553,1.49),(-.59,1.48)],walnut)
    cyl('Burr top',x,-.576,z,1.509,.066,burr,96)
    for h,r,w in [(-3.205,.906,.037),(-2.61,.256,.023),(-1.5,.218,.028),
                  (-.783,1.567,.026),(-.569,1.644,.021),(-.544,1.458,.013),
                  (-.544,1.398,.008)]:
        circle(x,h,z,r,gilt,w)
    # Deckled, gilt-edged pages and inset covers.
    for j,a in enumerate((.24,.038,-.164)):
        def on_book(u,v,h):
            return (x+.49+u*cos(a)+v*sin(a),-.52+j*.291+h,z-.31-u*sin(a)+v*cos(a))
        for h in (.039,.053,.103,.196,.229):
            box('Gilt page edge',*on_book(0,.5,h),1.34,.009,.008,gilt if h<.08 else burr,0,a)
        for u in (-.583,.583):
            box('Gold tooling',*on_book(u,0,.292),.01,.005,.92,gilt,0,a)
        for v in (-.453,.453):
            box('Gold tooling',*on_book(0,v,.292),1.18,.005,.012,gilt,0,a)

    # Half-folded round spectacles on the top volume.
    for hand in (-1,1):
        tube('Wire rim',[on_book(hand*.251+.218*cos(i*pi/18),.18*sin(i*pi/18),.35)
                          for i in range(37)],.017,gilt,7)
        tube('Temple',[on_book(hand*u,v,h) for u,v,h in
                      [(.47,.005,.35),(.521,.005,.353),(.521,-.07,.336),
                       (-.24,-.295,.324),(-.35,-.312,.324),(-.46,-.278,.324)]],.013,bronze)
    tube('Bridge',[on_book(u,v,.35) for u,v in [(-.042,0),(0,-.05),(.042,0)]],.016,gilt)
    # A hollow, footed cup and matching saucer. Reflections in the coffee
    # come from the actual library lighting, including the table lamp.
    x-=.65
    z+=.437
    turn('Saucer',x,z,[(-.541,.36),(-.508,.47),(-.468,.586),(-.429,.635),(-.409,.63),
                      (-.407,.572),(-.434,.526),(-.478,.293),(-.479,.001)],cream)
    for h,r,w in [(-.411,.624,.015),(-.425,.546,.008),(-.466,.355,.01),
                  (-.458,.205,.02),(-.192,.415,.008),(-.08,.447,.016)]:
        circle(x,h,z,r,gilt,w)
    turn('China cup',x,z,[(-.478,.214),(-.452,.22),(-.421,.191),(-.372,.28),
                 (-.307,.36),(-.218,.414),(-.162,.42),(-.106,.43),(-.08,.45),
                 (-.069,.437),(-.074,.418),(-.128,.392),(-.274,.344),(-.35,.232),
                 (-.37,.001)],cream)
    cyl('Freshly poured coffee',x,-.142,z,.402,.03,coffee,64)
    circle(x,-.127,z,.39,mat('Crema',0xB56824,.35),.01)
    tube('Porcelain loop',[(x+u,v,z+.08*u) for u,v in [(.41,-.138),(.55,-.086),
         (.63,-.094),(.664,-.139),(.656,-.216),(.559,-.295),(.42,-.302),(.348,-.32)]],
         .033,cream,10)
    for i in range(24):
        a=i*pi/12
        sphere('Gold dots',x+.423*cos(a),-.15,z+.423*sin(a),.013,.023,.013,gilt,7,4)

    # Velvet swags, gathered above the sconces and edged with metallic cord.
    velvet = mat('Velvet burgundy',0x821A29,.86,kind='cloth')
    silk = mat('Silk stripe',0xD59445,.46,kind='cloth')
    for sign in (-1,1):
        box('Side cornice',sign*13.42,5.86,-1.30,.41,.38,19.34,walnut,.035)
        box('Side cornice bead',sign*13.16,5.77,-1.30,.11,.044,19.34,gilt,.01)
        def drape(u,v):
            y=-.71+v*6.98
            d=y-2.28
            width=.705+1.42*(1-math.exp(-d*d*.199))
            fold=2*pi*(u*7+.04*sin(3*d+u*5)+.12*sin(pi*v))
            x=6.20-width*(1-u)
            z=-10.14+(.07+width*.053)*sin(fold)+.043*sin(fold*2)
            return (sign*x,y-.049*cos(fold)*(1-v)**6,z)
        pts=[drape(i/112,j/60) for j in range(61) for i in range(113)]
        cloth=mesh('Gathered velvet',pts,[(a,a+1,a+114,a+113)
                   for a in range(113*60) if a%113!=112],velvet,True)
        cloth.data.materials.append(silk)
        for p in cloth.data.polygons:
            if p.index%112 in (1,4,110) or p.index//112 in (1,3):
                p.material_index=1
        for u in [0,1]:
            tube('Gold cord',[drape(u,j/60) for j in range(61)],.021,gilt)
        for dy in (0,.065):
            tube('Tieback',[(sign*(5.848+.38*cos(i*pi/24)),2.31+dy+.10*cos(i*pi/24),
                            -10.12+.249*sin(i*pi/24)) for i in range(25)],.041,silk)
        sphere('Tassel head',sign*5.67,2.19,-9.864,.096,.118,.096,gilt,16,8)
        cyl('Tassel',sign*5.67,2.03,-9.864,.109,.25,silk,24,.059)
        tube('Pelmet',[(sign*3.78,6.27,-9.96),(sign*6.51,6.27,-9.96)],.09,gilt)
        sphere('Finial',sign*3.73,6.27,-9.96,.161,.149,.149,gilt)
        for i in range(1,14):
            a=i*pi/28
            tube('Fanlight bar',[(sign*(4.67+t)*cos(a),1.13+(2.73+t)*sin(a),-9.995)
                                 for t in (-.284,-.035)],.013,gilt)
    for i in range(-7,8):
        a=i*pi/31
        beam('Gilded sunburst',(.16*sin(a),4.39+.16*cos(a),-10.3),
             ((1.23 if i%2 else .87)*sin(a),4.39+(1.23 if i%2 else .87)*cos(a),-10.3),
             .035,gilt)
    sphere('Keystone medallion',0,4.21,-9.851,.24,.34,.093,bronze,24,12)
    sphere('Cabochon',0,4.21,-9.768,.145,.201,.074,green,24,12)
    for book in list(bpy.context.scene.objects):
        if not book.name.startswith('Cloth bound book'):
            continue
        coords=[v.co for v in book.data.vertices]
        x=sum(v.x for v in coords)/8
        z=-min(v.y for v in coords)
        y=min(v.z for v in coords)
        h=max(v.z for v in coords)-y
        w=max(v.x for v in coords)-min(v.x for v in coords)
        for f in (.093,.151,.61,.95):
            box('Raised band',x,y+h*f,z+.005,w*.94,.017,.02,gilt if f!=.61 else ebony)
        if rng.random()<.66:
            box('Label',x,y+h*.76,z+.006,w*.87,h*.215,.018,ebony)
            box('Title foil',x,y+h*.749,z+.017,w*.64,.024,.009,gilt)

dress_library()
