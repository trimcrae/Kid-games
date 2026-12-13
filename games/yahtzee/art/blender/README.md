# Blender Yahtzee room contract
Each room .py is evaluated by our common Blender CLI, shares helper functions globally (source via exec). Do not import a helper if using these. Author in intuitive WebGL world coordinates (x right, y up, z toward camera). Blender conversion is (x,-z,y). Play bounds ±(6.1218, 3.32475) in x/z, corner bevel inwards .8892 x, 1.209 z, floor y=-.01, top rim y=.425. Front is positive z. Die size .99. Keep all architecture and props clear of playable area and throw (x ±7.3,z ±4,y <5.6). Existing physics matches visible rails; don't omit them, build them as part of the actual furniture. Use play_surface(mat_floor,mat_edge,mat_fine) for correctly shaped game area, then extend into worldly architecture/table. Never build a SECOND overlapping surface/rim.
Camera initial: (0,8.4,15.8) looking at (0,0.72,.4), about 21–30 degree vertical FOV stage; with joined background canvas frame looking further up and wider. Plan visible scenery mostly behind table, z=-7 to -29, x±12–20 for midground/back, roof 11–16, world floor y near -3.4. Avoid big foreground occluders. For testing first run Blender export and inspect screenshot in our shared host once integration ready. Geometry only, no world image. Material IDs carry RGB, roughness, metalness, emission and procedural texture kind (plain, wood, stone, cloth, metal, glass); trust runtime lighting, mapped images not supported. Budget under about 60k triangles/scene, preferably 20–35k; under 40 distinct material/mesh batches ideally. Normals export from triangles; make fine details legible at room distance. No Bpy ops dependency besides author geometry; see helper. Author standalone scenes with unique underlying play surface shapes/role, same collision rim.

Helpers are now in scene_tools.py. Run from any working directory:
blender -b -t 2 --python /tmp/great-hall/build_scene.py -- /tmp/great-hall/room.py /tmp/great-hall/room
Functions: mat(name,hexInt,rough=.65,metal=0,emit=0,kind='plain'), box(name,x,y,z,w,h,d,m,bevel=0,yaw=0), prism(name,[(x,z),...],y0,y1,m,bevel=0), ring(name,outer,inner,y0,y1,m), roundrect(halfW,halfD,cornerX,cornerZ,n=4), cyl(name,x,y,z,r,h,m,n=10,r2=None), beam(name,a,b,w,m,d=None), sphere(name,x,y,z,rx,ry,rz,m,seg=12,rings=7), tube(name,points,r,m,sides=6), point(name,x,y,z,hexInt,power,radius=12), candle(x,y,z,scale,(wax,fire,core)), text3d(name,value,x,y,z,size,m,tilt=0). Use only ~3–5 point lights. MAT and LIGHTS global. Helpers honor straight Blender units, slow preview optional --preview. WebGL focus is y=0,z=0 dice plane and canvas extends toward room over turnplate with exact raycast.

## Rebuild from the repository

From this directory, for any room (Blender 4.3 or newer):

```sh
blender -b -t 2 --python build_scene.py -- hogwarts.py /tmp/hogwarts
cp /tmp/hogwarts.room.gz ../rooms/hogwarts.room.gz
```

The build also saves /tmp/hogwarts.blend for editing in Blender. Everything
needed to recreate the authoring file is in this directory; .blend files are
not downloaded by game clients. The Y-up packer writes a four-byte size
followed by padded UTF-8 JSON and little-endian geometry buffers and uses
deterministic gzip metadata.
