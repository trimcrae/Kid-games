"""Christmas Parlor: a winter hearth room with a center Christmas game table."""
from random import Random
from math import pi, cos, sin, sqrt

def build_christmas_room():
    rng=Random(123575)
    m=lambda name,c,r=.7,met=0,e=0,k='plain': mat(name,c,r,met,e,k)
    ivory=m('Cream wainscot',0xE5D0AB,.79,0,0,'wood')
    wintrim=m('Oyster trim',0xEAD8BA,.70,0,0,'wood')
    plaster=m('Mulled wine wall',0x643B3C,.88,0,0,'stone')
    band=m('Wine wallpaper pinstripe',0x7D4D47,.78,0,0,'cloth')
    dark=m('Umber fireplace',0x241B1C,.95,0,0,'stone')
    soot=m('Sooty lofted hearth',0x1D1618,.92,0,0,'stone')
    oldbrick=[m('Fired clay '+str(i),c,.88,0,0,'stone') for i,c in enumerate((0x714B42,0x996C58,0x805446))]
    mantel=m('Ivory marble lintel',0xACA095,.69,0,0,'stone')
    rim=m('Pine-green polished table rim',0x294D3D,.44,0,0,'wood')
    felt=m('Winter forest fine wool',0x356348,.92,0,0,'cloth')
    mahogany=m('Mahogany turned table',0x643B31,.45,0,0,'wood')
    body=m('Polished garnet apron',0x6F302D,.43,0,0,'wood')
    gold=m('Old champagne brass',0xBF9155,.42,.62,0,'metal')
    golden=m('Polished ornaments',0xDBA752,.30,.55,.15,'metal')
    cherry=m('Cranberry paper',0xA72E3D,.64,0,0,'cloth')
    sage=m('Sage gift paper',0x52674E,.71,0,0,'cloth')
    snow=m('Soft snow',0xCEDBDF,.92)
    cloud=m('Winter blue glass',0x53758E,.60,.04,.19,'glass')
    mountain=m('Blue twilight silhouettes',0x435367,.82,0,.07)
    evergreen=m('Balsam fir shaded',0x284B38,.87,0,0,'cloth')
    pine=m('Balsam fir green',0x325842,.91,0,0,'cloth')
    holly=m('Holly new tips',0x456843,.83,0,0,'cloth')
    holly_berry=m('Holly red berries',0xAE3439,.51,0,.12)
    lamplight=m('Champagne light bulbs',0xFFD986,.46,0,1.8)
    redlight=m('Red painted bulbs',0xE66550,.43,0,1.0)
    heat=m('Fire amber',0xFF873C,.65,0,2.5)
    inner=m('Fire pale core',0xFFD88D,.65,0,3.2)
    fire_cold=m('Fire vermilion',0xEC5132,.67,0,1.4)
    oak=[m('Hearth oak board '+str(i),c,.69,0,0,'wood') for i,c in enumerate((0x654D3A,0x6D5542,0x594331))]
    rug=m('Poinsettia-red rug ground',0x79383B,.93,0,0,'cloth')
    rug_edge=m('Woven gold rug edging',0xB19665,.87,0,0,'cloth')
    rug_dark=m('Wine-colored rug binding',0x4C2A31,.85,0,0,'cloth')

    def b(label,dims,pos,ma,bv=0,yaw=0):return box(label,*pos,*dims,ma,bevel=bv,yaw=yaw)
    def dot(label,pos,r,ma):return sphere(label,*pos,*r,ma,seg=7,rings=4)
    def leaf(name,pos,length,w,angle,ma):
        # A molded pine/holly lozenge with a shallow ridge, on the upright XY plane.
        x,y,z=pos; dx=cos(angle);dy=sin(angle)
        points=[(0,0,-.01),(.31,-w,.01),(1,0,-.03),(.29,w,.02),(.36,0,.075)]
        vs=[(x+along*length*dx-side*dy,y+along*length*dy+side*dx,z+forward) for along,side,forward in points]
        return mesh(name,vs,[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(0,3,2,1)],ma)
    def wreath(x,y,z,r):
        tube('Wreath of bound evergreen',[(x+r*cos(2*pi*i/48),y+r*sin(2*pi*i/48),z) for i in range(49)],.13,evergreen,sides=7)
        for i in range(54):
            a=2*pi*i/54
            rr=r+rng.uniform(-.14,.10)
            p=(x+rr*cos(a),y+rr*sin(a),z+rng.uniform(-.05,.15))
            for k in range(2):
                leaf('Turned wreath frond',p,rng.uniform(.31,.52),rng.uniform(.075,.12),a+(-.83+1.63*k),rng.choice((evergreen,pine,holly)))
            if i%6==0:
                for j in range(2):dot('Wreath berry',(p[0]+j*.07,p[1]+.025*j,p[2]+.10),(.057,.053,.051),holly_berry)
            if i%8==0:dot('Wreath fairy light',(p[0],p[1],p[2]+.15),(.046,.040,.040),lamplight)
        # Bow geometry—loops and tails form a readable red silhouette.
        for s in (-1,1):
            b('Velvet wreath bow loop',(.36,.23,.16),(x+s*.19,y-r+.03,z+.26),cherry,.074)
            beam('Velvet wreath bow tail',(x+s*.08,y-r+.06,z+.28),(x+s*.27,y-r-.42,z+.22),.14,cherry,.038)
        dot('Velvet wreath bow center',(x,y-r+.02,z+.31),(.13,.11,.09),cherry)

    # Plank seams remain modeled; the central rug anchors the table to the floor.
    fy=-3.4
    b('Room slab',(32,.30,34),(0,fy-.18,-4),dark)
    for i in range(15):
        z=-18.2+i*1.70
        for j in range(6):
            x=-16+j*6.25+2.03*(i%3)
            b('Wide oak floor plank',(6.225,.040,1.679),(x,fy,z),rng.choice(oak))
    corners=roundrect(8.38,5.62,.83,.71)
    prism('Traditional Christmas wool rug',corners,fy+.025,fy+.059,rug)
    ring('Rug woven border',roundrect(8.32,5.56,.81,.70),roundrect(8.12,5.36,.72,.63),fy+.054,fy+.065,rug_dark)
    ring('Rug thin gold selvage',roundrect(8.05,5.30,.71,.61),roundrect(8.0,5.25,.70,.6),fy+.055,fy+.065,rug_edge)
    for s in (-1,1):
        for j in range(-8,9):
            x=j*.77
            prism('Rhombus woven into rug',[(x-.13,s*5.05),(x,s*4.83),(x+.13,s*5.05),(x,s*5.27)],fy+.060,fy+.065,rug_edge)

    # The mahogany table and its functional felt are one uninterrupted object.
    play_surface(felt,rim,gold,outer=(6.74,3.94))
    prism('Rounded overhang beneath game border',roundrect(6.74,3.94,.92,1.16),-.61,-.278,mahogany,.028)
    prism('Tall shaped mahogany table apron',roundrect(6.42,3.68,.76,.90),-1.04,-.57,body,.044)
    prism('Outer brass seed bead under rim',roundrect(6.50,3.745,.78,.96),-.75,-.69,gold,.014)
    for x in (-3.69,0,3.69):
        b('Inset forest apron panel',(2.76,.24,.059),(x,-.92,3.705),rim,.034)
        for s in (-1,1):
            leaf('Gilt holly inlaid in apron',(x+s*.10,-.915,3.742),.47,.038,(0 if s>0 else pi)+.06,gold)
        dot('Holly inlaid cranberry center',(x,-.91,3.761),(.067,.055,.016),holly_berry)
    for x in (-3.58,3.58):
        b('Carved pedestal capital',(1.96,.30,1.53),(x,-1.11,0),mahogany,.10)
        for y,r,h,r2,ma in [
            (-1.34,.49,.19,.72,body),(-1.53,.35,.22,.53,mahogany),(-1.94,.36,.63,.34,mahogany),
            (-2.31,.48,.15,.34,gold),(-2.56,.64,.32,.49,body),(-2.87,.75,.31,.65,mahogany)]:
            cyl('Turned pedestal segment',x,y,0,r,h,ma,12,r2)
        for z in (-1.8,1.8):
            b('Reeded pedestal feet',(1.31,.27,2.85),(x,-3.17,z),mahogany,.14)
            b('Pedestal brass floor shoe',(1.10,.125,.39),(x,-3.30,z+(.88 if z>0 else -.88)),gold,.033)
    b('Mahogany cross-trestle',(7.18,.32,.56),(0,-2.7,0),body,.06)
    b('Gold bead on trestle',(7.29,.036,.06),(0,-2.64,.30),gold,.01)

    back=-10.22
    # Upright architecture: wine pinstripes, creamy milled panels, and dark siding.
    b('Parlor back wall',(30,15,.42),(0,4.10,back-.50),plaster)
    for side in (-1,1):
        b('Parlor return wall',(.48,15,26),(side*13.3,4.1,-.2),plaster)
        b('Cream return wainscot',(.22,2.44,25),(side*13.02,-2.16,-.17),ivory,.028)
        b('Back fascia prepared for millwork',(10.6,2.44,.24),(side*8.98,-2.16,back-.20),ivory,.03)
        for i in range(7):
            z=-8.7+i*2.90
            b('Field of raised side wainscot',(.082,1.81,2.55),(side*12.885,-2.14,z),wintrim,.06)
        for x in (4.85,7.65,10.4,12.8):
            b('Field of raised back wainscot',(2.36,1.81,.082),(side*x,-2.14,back-.05),wintrim,.057)
        b('Side wainscot chair rail',(.28,.15,25),(side*12.98,-.94,-.17),wintrim,.028)
    for i in range(47):
        x=(i-23)*.56
        b('Vertical wallpaper accent',(.019,7.26,.016),(x,2.70,back-.278),band)
    b('Wide milled chair rail across back',(27.0,.18,.24),(0,-.91,back-.13),wintrim,.03)
    b('Heavy cream crown molding',(27.1,.30,.57),(0,6.76,back-.15),wintrim,.08)
    b('Wainscot corner architrave',(26.5,.13,.68),(0,6.56,back-.11),ivory,.04)
    b('Plaster ceiling',(34,.40,34),(0,11.58,-3),ivory)

    # True-depth masonry hearth, soot interior and fire with a sculpted lintel.
    gz=back+.40
    b('Masonry chimney breast',(7.9,8.0,1.34),(0,1.47,back-.21),oldbrick[0],.079)
    b('Soot-black firebox',(4.6,2.18,.11),(0,-1.78,gz+.45),soot,.09)
    for side in (-1,1):
        for j in range(5):
            y=-2.86+j*.565
            b('Fire surround cut stone',(1.23,.539,.43),(side*2.66,y,gz+.64),oldbrick[(j+side)%3],.034)
        b('Molded mantel pilaster',(.95,3.3,.46),(side*3.51,-1.60,gz+.73),ivory,.08)
        b('Mantel pilaster inner bead',(.115,2.77,.099),(side*3.37,-1.68,gz+1),wintrim,.027)
    for i in range(12):
        theta=pi*(.05+.9*i/11)
        x=2.2*cos(theta); y=-1.0+.95*sin(theta)
        b('Arch-cut masonry voussoir',(.47,.55,.53),(x,y,gz+.65),oldbrick[i%3],.034)
    b('Mantel over the firebox',(8.68,.26,1.24),(0,.31,gz+.65),mantel,.092)
    b('Mantel trim below top',(8.2,.15,1.07),(0,.1,gz+.61),wintrim,.05)
    b('Polished slab foot of hearth',(8.8,.24,2.48),(0,fy+.12,gz+.97),mantel,.095)
    b('Iron cradle trough',(4.28,.17,.75),(0,-2.88,gz+.86),dark,.038)
    for x in (-1.80,-1.15,-.54,.04,.66,1.24,1.83):
        beam('Fire grate bar',(x,-2.79,gz+.67),(x,-2.51,gz+1.22),.068,dark)
    for i in range(6):
        beam('Log in lit firebox',(-1.55+rng.random()*.52,-2.71+i*.09,gz+.79+rng.random()*.22),
             (1.34-rng.random()*.54,-2.65+i*.068,gz+.85+rng.random()*.26),.17,oldbrick[0])
    for i in range(22):
        x=(i-10.5)*.155+rng.uniform(-.07,.07)
        zoom=1.0-.55*abs(x)/1.8
        y=-2.55+rng.uniform(.03,.21)
        # Each flame is a continuous bent triangular ribbon, not a flat image.
        ls=rng.uniform(.55,1.52)*zoom
        p=[(x-.12,y,gz+1.01),(x+.13,y,gz+1.03),(x+.080,y+ls*.54,gz+.94),
           (x+rng.uniform(-.22,.15),y+ls,gz+.92),(x-.085,y+ls*.58,gz+1.015),(x+.004,y+ls*.43,gz+1.14)]
        mesh('Modeled fire ribbon',p,[(0,1,5),(1,2,5),(2,3,5),(3,4,5),(4,0,5),(0,4,3,2,1)],rng.choice((heat,fire_cold,inner)))
    point('Amber hearth bounce',0,-1.85,gz+1.52,0xFF8747,36,11.0)
    point('Above mantel warm wash',0,1.97,gz+1.1,0xFFD198,13,7.0)

    # A holly garland sits across the mantel; 3D foliage and candles catch room light.
    wreath(0,2.34,gz+.6,1.22)
    stem=[(x*.35,.49+.32*(abs(x)/11)**1.5,gz+1.26) for x in range(-11,12)]
    tube('Needlewood garland spine',stem,.093,evergreen,7)
    for i,p in enumerate(stem):
        for j in range(3):
            leaf('Mantel holly frond',(p[0],p[1],p[2]-.02*j),rng.uniform(.31,.55),.078,(-1 if i%2 else 1)*(.38+j*.53)+(pi if i%3 else 0),rng.choice((pine,holly,evergreen)))
        if i%2==0:dot('Mantel candlelight glint',(p[0]-.02,p[1]+.04,p[2]+.11),(.055,.046,.037),lamplight)
    for x,sc in [(-3.51,1.21),(-2.94,.86),(2.95,.82),(3.5,1.19)]:
        cyl('Candle drip cup',x,.46,gz+.93,.165,.035,gold,10)
        candle(x,.49,gz+.93,sc,(ivory,heat,inner))
    for i,x in enumerate((-2.78,-.87,1.04,2.84)):
        y=-.58
        # Sweeping knitted stockings with white cuff and recognizable toe volume.
        ma=cherry if i in (0,2) else sage
        b('Knitted stocking leg',(.42,.88,.15),(x,y,gz+1.17),ma,.075)
        dot('Rounded knitted stocking toe',(x+.17,y-.39,gz+1.22),(.34,.18,.12),ma)
        b('Warm white stocking cuff',(.53,.19,.18),(x,y+.46,gz+1.17),ivory,.032)

    # Sash frame cut into the side bay, with a distant geometric winter silhouette.
    wx,wz=8.66,back+.02
    b('Window deep reveals',(6.26,5.10,.40),(wx,1.94,wz),wintrim,.080)
    b('Winter dusk glazing',(5.51,4.44,.11),(wx,1.94,wz+.26),cloud,.025)
    for i in range(15):
        x=wx-2.52+i*.37; y=.66+rng.uniform(-.20,.42)
        # Distant fir shape in blue relief behind white snow band.
        p=[(x-.22,-.28,wz+.324),(x+.32,-.28,wz+.324),(x+.05,y,wz+.324)]
        mesh('Evergreen beyond the glass',p,[(0,1,2),(2,1,0)],mountain)
    for i in range(27):
        x=wx+rng.uniform(-2.55,2.57);y=rng.uniform(.24,3.98)
        dot('Speck of falling snow',(x,y,wz+.331),(.016,.025,.025),snow)
    b('Drift of snow below window sash',(5.47,.15,.05),(wx,-.20,wz+.33),snow,.02)
    for x in (wx-2.75,wx,wx+2.75):
        b('Cream vertical sash bar',(.112,4.53,.19),(x,1.94,wz+.40),wintrim,.022)
    for y in (-.31,1.10,2.57,4.18):
        b('Cream horizontal sash bar',(5.58,.11,.19),(wx,y,wz+.4),wintrim,.023)
    b('Beveled winter sill',(6.54,.26,.65),(wx,-.55,wz+.45),wintrim,.06)
    for s in (-1,1):
        x=wx+s*3.28
        for j in range(5):
            # Real ridges fold along a gathered velvet curtain panel.
            b('Raised velvet curtain pleat',(.24,4.87,.29),(x+s*j*.168,1.98,wz+.43+(.05 if j%2 else 0)),cherry,.087)
        b('Curtain bullion tieback',(1.13,.11,.293),(x+s*.25,1.13,wz+.62),gold,.035)
    point('Cold Christmas sky reflection',wx,2.05,wz+1.0,0xB6D8F5,19,11)

    # Irregular sculpted fir tiers, reflected ornaments, strands, star, and parcels.
    tx,tz=-8.73,-7.58
    base=fy+.24
    b('Timber tree stand',(.5,.23,1.06),(tx,fy+.14,tz),dark,.022,.17)
    cyl('Fir trunk',tx,base+.71,tz,.24,1.23,mahogany,10,.15)
    for level in range(8):
        cy=base+1.23+level*.59
        r=2.44-level*.289
        # Each tier is shaped by a jagged double skirt, instead of a simple cone.
        n=22; vs=[]
        for j,(rr,dy) in enumerate(((r*.93,-.40),(r,.008),(r*.61,.55),(r*.19,1.02))):
            for k in range(n):
                a=2*pi*k/n+level*.37
                f=rng.uniform(.88,1.14)
                vs.append((tx+rr*f*cos(a),cy+dy+rng.uniform(-.16,.18),tz+rr*f*sin(a)))
        fcs=[]
        for j in range(3):
            for k in range(n):
                a=j*n+k;b2=j*n+(k+1)%n
                fcs.append((a,a+n,b2+n,b2))
        fcs.extend((tuple(range(n)),tuple(reversed(range(3*n,4*n)))))
        mesh('Irregular sweeping balsam canopy',vs,fcs,pine if level%2 else evergreen)
        for k in range(11):
            a=(k/11)*2*pi+level*.53
            o=(tx+r*.98*cos(a),cy+rng.uniform(-.12,.31),tz+r*.99*sin(a))
            size=rng.choice((.098,.12,.15,.17))*(1.0-level*.044)
            dot('Glass and brass Christmas ornament',o,(size*.98,size,size*.95),rng.choice((golden,cherry,ivory,holly_berry)))
        for k in range(15):
            a=(k/15)*2*pi+level*.46
            r2=r*rng.uniform(.88,1.06)
            o=(tx+r2*cos(a),cy+.12+rng.uniform(-.25,.29),tz+r2*sin(a))
            dot('Warm Christmas tree light',o,(.046,.047,.044),lamplight if (level+k)%5 else redlight)
    sy=base+6.61
    rays=[]
    for i in range(10):
        a=pi/2+i*pi/5;r=.49 if i%2==0 else .215
        rays.append((tx+r*cos(a),sy+r*sin(a)))
    starverts=[(x,y,tz+z) for z in (-.03,.15) for x,y in rays]
    mesh('Golden five-pointed tree topper',starverts,[tuple(range(10)),tuple(reversed(range(10,20)))]+[(i,(i+1)%10,(i+1)%10+10,i+10) for i in range(10)],golden,.0)
    point('Soft glow among the gold ornaments',tx+1.50,base+2.41,tz+1.13,0xFFD092,35,10.1)
    # Gifts under the branches and a plaid ottoman at the window.
    for i,(dx,dz,w,h,d,ma,yaw) in enumerate([
        (-1.8,1.6,.86,.64,.74,cherry,-.21),(-.83,2.27,1.18,.59,.88,ivory,.16),(.35,2.35,.71,.94,.68,sage,.19),
        (1.24,1.95,1.00,.42,.79,cherry,-.23),(1.96,1.3,.62,.59,.63,ivory,.42),(.45,.85,.56,.41,.53,sage,-.16)]):
        x=tx+dx;z=tz+dz;y=fy+.035+h*.50
        b('Wrapped present',(w,h,d),(x,y,z),ma,.022,yaw)
        b('Present lid',(w+.053,.09,d+.051),(x,y+h*.45,z),ma,.023,yaw)
        b('Ribbon lengthwise',(.102,.025,d+.055),(x,y+h*.538,z),gold,.008,yaw)
        b('Ribbon crosswise',(w+.054,.027,.108),(x,y+h*.538,z),gold,.009,yaw)
        for s in (-1,1):dot('Loop tied onto gift',(x+s*.10,y+h*.57+.064,z),(.13,.058,.055),golden)
    ox,oz=8.52,-6.47
    b('Upholstered window ottoman cabinet',(3.55,.92,1.72),(ox,-2.69,oz),mahogany,.10)
    b('Velvet lift-top cushion',(3.64,.38,1.81),(ox,-2.10,oz),cherry,.15)
    for k in range(-6,7):
        b('Decorative check stripe',(.022,.018,1.59),(ox+k*.246,-1.90,oz),gold,.001)
    for k in range(-3,4):
        b('Decorative check stripe',(3.34,.018,.025),(ox,-1.896,oz+k*.228),gold,.001)
    for x in (.98,-.98):
        for z in (.55,-.55):
            cyl('Ottoman turned brass foot',ox+x,-3.20,oz+z,.13,.38,gold,9,.17)
    point('Warm parlor light over game surface',0,3.25,5.35,0xFFE0AC,25,15)

build_christmas_room()
