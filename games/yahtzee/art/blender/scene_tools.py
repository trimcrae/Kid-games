"""Blender model authoring helpers. Coordinates: x right, y up, z forward."""
import bpy, math, random, json, struct, sys, gzip, array, os
from mathutils import Vector
from math import sin,cos,pi,sqrt
MAT={}
def linear(s):
    s=s/255.;return s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4
def mat(name,color,rough=.65,metal=0,emit=0,kind='plain'):
    if name in MAT:return MAT[name][0]
    color=int(color.replace('#',''),16) if isinstance(color,str) else color
    m=bpy.data.materials.new(name); m.diffuse_color=(*(linear(color>>n&255) for n in (16,8,0)),1)
    m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=m.diffuse_color;b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if emit:b.inputs['Emission Color'].default_value=m.diffuse_color;b.inputs['Emission Strength'].default_value=emit
    if kind in ('wood','stone','cloth','metal'):
        nodes=m.node_tree.nodes;links=m.node_tree.links
        coord=nodes.new('ShaderNodeTexCoord'); scale=nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
        scale.inputs[1].default_value=(.38,3.4,22.) if kind=='wood' else (6.,6.,6.)
        noise=nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=4; noise.inputs['Detail'].default_value=3
        links.new(coord.outputs['Object'],scale.inputs[0]);links.new(scale.outputs[0],noise.inputs['Vector'])
        mix=nodes.new('ShaderNodeMixRGB'); mix.blend_type='MULTIPLY';mix.inputs[1].default_value=m.diffuse_color;links.new(noise.outputs['Fac'],mix.inputs[2])
        mix.inputs[0].default_value=.36;links.new(mix.outputs[0],b.inputs['Base Color'])
        bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.075
        links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs[0],b.inputs['Normal'])
    MAT[name]=(m,dict(name=name,color=color,roughness=rough,metalness=metal,emission=emit,kind=kind))
    return m
def xyz(p):return (p[0],-p[2],p[1])
def mesh(name,verts,faces,m,smooth=False,bevel=0):
    me=bpy.data.meshes.new(name);me.from_pydata([xyz(p) for p in verts],[],faces);me.update()
    obj=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(obj);obj.data.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    if bevel:
        mod=obj.modifiers.new('Shaped edges','BEVEL');mod.width=bevel;mod.segments=2;mod.affect='EDGES';mod.harden_normals=True
    return obj
def box(name,x,y,z,w,h,d,m,bevel=0,yaw=0):
    a,b,c=w/2,h/2,d/2
    pts=[(-a,-b,-c),(a,-b,-c),(a,-b,c),(-a,-b,c),(-a,b,-c),(a,b,-c),(a,b,c),(-a,b,c)]
    return mesh(name,[(x+u*cos(yaw)+t*sin(yaw),y+v,z-u*sin(yaw)+t*cos(yaw)) for u,v,t in pts],
        [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],m,bevel=bevel)
def prism(name,path,y0,y1,m,bevel=0):
    n=len(path)
    if sum(x*z1-x1*z for (x,z),(x1,z1) in zip(path,path[1:]+path[:1]))<0:path=list(reversed(path))
    return mesh(name,[(x,y,z) for y in (y0,y1) for x,z in path],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m,bevel=bevel)
def ring(name,outer,inner,y0,y1,m):
    n=len(outer)
    if len(inner)!=n:raise ValueError('Ring paths must coincide')
    vs=[(x,y,z) for y in (y0,y1) for path in (outer,inner) for x,z in path];fs=[]
    for i in range(n):
        j=(i+1)%n
        fs.extend([(i,i+2*n,j+2*n,j),(i+2*n,i+3*n,j+3*n,j+2*n),(i+3*n,i+n,j+n,j+3*n),(i+n,i,j,j+n)])
    return mesh(name,vs,fs,m)
def roundrect(w,d,cx,cz,n=4):
    res=[]
    for i,(x,z) in enumerate([(w-cx,d-cz),(-w+cx,d-cz),(-w+cx,-d+cz),(w-cx,-d+cz)]):
        for j in range(n+1):
            a=(i+j/n)*pi/2;res.append((x+cx*cos(a),z+cz*sin(a)))
    return res
def play_surface(m_floor,m_edge,m_fine,outer=(6.76,3.89)):
    # Use mandatory dimensions for a continuous roll plane and physical sidewalls.
    w,d=6.1218,3.32475
    inside=roundrect(w,d,.8892,1.209)
    edge=roundrect(*outer,.92,1.16)
    lip=roundrect(outer[0]-.075,outer[1]-.075,.875,1.115)
    prism('Continuous dice floor',roundrect(w+.055,d+.055,.8892,1.209),-.24,-.010,m_floor)
    ring('Playable boundary, furniture joinery',edge,inside,-.28,.421,m_edge)
    bead=roundrect(outer[0]-.012,outer[1]-.012,.908,1.148)
    ring('Beaded edge of game boundary',bead,lip,.415,.425,m_fine)
def cyl(name,x,y,z,r,h,m,n=10,r2=None):
    r2=r if r2 is None else r2
    vs=[(x+rr*cos(2*pi*i/n),yy,z+rr*sin(2*pi*i/n)) for rr,yy in [(r,y-h/2),(r2,y+h/2)] for i in range(n)]
    return mesh(name,vs,[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m)
def beam(name,a,b,w,m,d=None):
    # Square/rectangular cross-section between arbitrary points.
    a,b=Vector(a),Vector(b);k=(b-a).normalized()
    ref=Vector((0,0,1)) if abs(k.z)<.925 else Vector((0,1,0))
    u=k.cross(ref).normalized()*w/2;v=k.cross(u).normalized()*(d if d is not None else w)/2
    verts=[tuple(p+u*s+v*t) for p in (a,b) for s,t in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    return mesh(name,verts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
def sphere(name,x,y,z,rx,ry,rz,m,seg=12,rings=7):
    vs=[(x,y-ry,z)]
    for j in range(1,rings):
        p=-pi/2+pi*j/rings
        vs += [(x+rx*cos(p)*cos(2*pi*i/seg),y+ry*sin(p),z+rz*cos(p)*sin(2*pi*i/seg)) for i in range(seg)]
    vs+=[(x,y+ry,z)];fs=[];top=len(vs)-1
    for i in range(seg):
        j=(i+1)%seg;fs += [(0,1+i,1+j),(top,top-seg+j,top-seg+i)]
        for k in range(rings-2):
            a=1+k*seg;fs.append((a+i,a+i+seg,a+j+seg,a+j))
    return mesh(name,vs,fs,m,True)
def tube(name,points,r,m,sides=6):
    vs=[];fs=[]
    for i,q in enumerate(points):
        a=Vector(points[max(0,i-1)]);b=Vector(points[min(len(points)-1,i+1)]);k=(b-a).normalized()
        ref=Vector((0,0,1)) if abs(k.z)<.93 else Vector((0,1,0))
        u=k.cross(ref).normalized();v=k.cross(u)
        vs.extend(tuple(Vector(q)+r*(cos(j*2*pi/sides)*u+sin(j*2*pi/sides)*v)) for j in range(sides))
    fs.append(tuple(reversed(range(sides))))
    for i in range(len(points)-1):
        for j in range(sides):
            a=i*sides+j;b=i*sides+(j+1)%sides;fs.append((a,b,b+sides,a+sides))
    fs.append(tuple(range(len(vs)-sides,len(vs))))
    return mesh(name,vs,fs,m,True)
LIGHTS=[]
def point(name,x,y,z,color,power,radius=12):
    if isinstance(color,str):color=int(color.replace('#',''),16)
    LIGHTS.append(dict(position=[x,y,z],color=color,power=power,distance=radius))
    d=bpy.data.lights.new(name,'POINT');d.energy=power*74;d.color=[linear(color>>n&255) for n in (16,8,0)];d.shadow_soft_size=.75
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=xyz((x,y,z))
def candle(x,y,z,scale,palette):
    wax,fire,core=palette
    cyl('Hand-dipped wax candle',x,y+.25*scale,z,.09*scale,.49*scale,wax,9,.07*scale)
    sphere('Amber candle flame',x+.012*scale,y+.58*scale,z,.058*scale,.12*scale,.055*scale,fire)
    sphere('Cream candle core',x+.012*scale,y+.55*scale,z+.022*scale,.025*scale,.062*scale,.026*scale,core)
def text3d(name,value,x,y,z,size,m,tilt=0):
    d=bpy.data.curves.new(name,'FONT');d.body=value;d.size=size;d.align_x='CENTER';d.align_y='CENTER'
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=xyz((x,y,z));o.rotation_euler=(pi/2+tilt,0,0);o.data.materials.append(m);return o

CAM=((0,8.4,15.8),(0,.72,.4))
def export(output):
    """Export evaluated Blender meshes in Y-up coordinates, packed by material."""
    deps=bpy.context.evaluated_depsgraph_get(); batches={}
    for o in list(bpy.context.scene.objects):
        if o.type not in ('MESH','FONT','CURVE'):continue
        ob=o.evaluated_get(deps); me=ob.to_mesh();me.calc_loop_triangles()
        tf=ob.matrix_world;nf=tf.to_3x3().inverted_safe().transposed()
        pp=[tf@v.co for v in me.vertices]
        for tri in me.loop_triangles:
            m=me.materials[tri.material_index];name=m.name
            v,n,ix,index=batches.setdefault(name,([],[],[],{}))
            poly=me.polygons[tri.polygon_index]
            for vi,li in zip(tri.vertices,tri.loops):
                p=pp[vi];q=(nf@(me.corner_normals[li].vector if poly.use_smooth else poly.normal)).normalized()
                key=tuple(round(c,4) for c in (p.x,p.z,-p.y,q.x,q.z,-q.y))
                k=index.get(key)
                if k is None:k=len(index);index[key]=k;v.extend(key[:3]);n.extend([int(max(-127,min(127,round(c*127)))) for c in key[3:]])
                ix.append(k)
        ob.to_mesh_clear()
    directory=[]
    buf=bytearray()
    def put(values,type):
        while len(buf)%4:buf.append(0)
        off=len(buf);buf.extend(array.array(type,values).tobytes());return off
    for name,(v,n,ix,_) in batches.items():
        assert len(v)<196608
        directory.append({**MAT[name][1], 'p':put(v,'f'),'n':put(n,'b'),'i':put(ix,'H'),'vertices':len(v)//3,'indices':len(ix)})
    head=json.dumps(dict(version=1,meshes=directory,lights=LIGHTS),separators=(',',':')).encode()
    pad=(4-len(head)%4)%4;head+=b' '*pad
    with open(output,'wb') as f:f.write(gzip.compress(struct.pack('<I',len(head))+head+buf,compresslevel=9,mtime=0))
    print('EXPORT',output,os.path.getsize(output),'triangles',sum(len(a[2])//3 for a in batches.values()),'batches',len(batches))
