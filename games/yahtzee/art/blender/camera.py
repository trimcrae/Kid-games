"""Cycles camera shared by every upgrade. See blender-room.mjs for the projection."""
camera=bpy.data.cameras.new('Game camera')
ob=bpy.data.objects.new('Game camera',camera)
bpy.context.collection.objects.link(ob)
ob.location=xyz((0,10.92,14.53))
ob.rotation_euler=(Vector(xyz((0,.98,.36)))-ob.location).to_track_quat('-Z','Y').to_euler()
camera.lens=20
camera.sensor_fit='HORIZONTAL'
scene.camera=ob
scene.world=bpy.data.worlds.new('Twilight')
scene.world.color=(.035,.048,.095)
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.environ.get('SAMPLES','12'))
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.sample_clamp_indirect=3
scene.cycles.use_denoising=True
scene.cycles.denoiser='OPENIMAGEDENOISE'
scene.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
scene.render.threads_mode='FIXED'
scene.render.threads=int(os.environ.get('THREADS','4'))
scene.render.resolution_x=int(os.environ.get("WIDTH","2592"))
scene.render.resolution_y=scene.render.resolution_x*5//6
scene.render.resolution_percentage=int(os.environ.get('SCALE','100'))
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=float(os.environ.get('EXPOSURE','.055'))
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGB'
scene.render.image_settings.quality=94
scene.use_nodes=True
graph=scene.node_tree
glow=graph.nodes.new('CompositorNodeGlare')
glow.glare_type='FOG_GLOW'
glow.quality='HIGH'
glow.inputs['Threshold'].default_value=1.35
glow.inputs['Strength'].default_value=float(os.environ.get('BLOOM','.55'))
glow.inputs['Size'].default_value=.53
graph.nodes.get('Render Layers').location=(-520,0)
graph.nodes.get('Composite').location=(360,0)
graph.links.new(graph.nodes.get('Render Layers').outputs[0],glow.inputs[0])
graph.links.new(glow.outputs[0],graph.nodes.get('Composite').inputs[0])
scene.render.filepath='//'+scene.name+'.webp'
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            v=a.spaces.active
            v.region_3d.view_perspective='CAMERA'
            v.overlay.show_overlays=False
            v.shading.color_type='MATERIAL'
            v.shading.show_cavity=True
            v.shading.show_specular_highlight=True
            v.clip_end=500
