#!/usr/bin/env python3
"""
Craepets clay art — rendered with Blender, from code.

Every creature, egg, petpet and wardrobe item in Craepets is built here out
of spheres, cones and tubes, grown a coat of real hair (a Cycles hair
particle system), lit like a wildlife photo and rendered with Blender's
Cycles engine (CPU, headless — no GPU needed). Nothing is drawn by an image
model: the shapes are code, the light is physics, and the result is
reproducible from this file alone.

Output (all under games/craepets/art/):
    <species>.webp     one sprite sheet per creature: eleven expression and gait frames
                       in WHITE fur, and every wardrobe item rendered ON
                       that creature (body hidden but occluding) so hats
                       sit right on every head.
    <species>-id.webp  the colour-ID mask for each frame (lossless).
    egg.webp, egg-id.webp   the egg, three crack stages, + masks.
    petpets.webp       the eight petpets in their own colours.
    manifest.js        where every tile is (window.CPArt).

The white fur is tinted in the browser by pets.js: the mask says which
pixels are "body" (red) and which are "accent" (green), and the palette the
player chose is painted through the render's own light and shade. That is
how one render becomes a Berry Red, a Rainbow and a Starry Night Blorb.

Usage:
    pip install bpy pillow
    python3 tools/craepets-art/render.py                 # everything
    python3 tools/craepets-art/render.py --species blorb # one creature
    python3 tools/craepets-art/render.py --only egg,petpets
    python3 tools/craepets-art/render.py --samples 16    # quick & noisy
    python3 tools/craepets-art/render.py --force         # redo sheets this same script already made
    python3 tools/craepets-art/render.py --repack --force # re-pack from rendered tiles

Sheet layout: tiles are CELL px per grid cell; a creature/egg tile is
16 x 22 cells, a petpet tile 8 x 8. Feet stand on the tile's bottom edge.
"""
import argparse, json, math, os, sys, time

import hashlib
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT_DIR = os.path.join(ROOT, "games", "craepets", "art")

CELL = 20                     # device px per grid cell in the sheets (a phone draws ~25)
FRAME_W, FRAME_H = 16, 22     # a creature tile, in cells (two cells of extra hat room)
PP_W, PP_H = 8, 8             # a petpet tile, in cells
UNIT = 0.25                   # world units per cell  (a creature is ~3.5 wide)

FRAMES = ["idle", "blink", "happy", "sleep", "walk", "happywalk", "stride", "pass", "step", "settle", "happystep"]

# ---- palette of FIXED features (never re-tinted by the game) --------------
COL = {
    "white":  (0.97, 0.97, 0.97),
    "pupil":  (0.14, 0.12, 0.21),      # #241f36
    "mouth":  (0.23, 0.13, 0.21),      # #3a2036
    "cheek":  (1.00, 0.62, 0.71),      # #ff9db5
    "clay":   (0.92, 0.92, 0.92),      # the tintable white clay
}

def srgb(hexstr):
    """'#rrggbb' -> linear rgb tuple for Blender."""
    h = hexstr.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b))


# ===========================================================================
#  Scene plumbing
# ===========================================================================
class Scene:
    """A fresh Blender scene with the shared camera and toy-photo lighting."""

    def __init__(self, cells_w, cells_h, samples, floor_y=-1.7, padding=0):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.sc = bpy.context.scene
        self.samples = samples
        self.floor_y = floor_y      # where the feet touch the floor, in front of the origin
        self.mats = {}          # material -> class ("body"/"accent"/"eye"/"fixed")
        self.objs = []          # everything we made (for holdout toggling)
        self.body_objs = []     # the creature itself (hidden for wear renders)
        self.cells_w, self.cells_h = cells_w, cells_h
        self._setup_render()
        self._lights()
        self._floor()
        self._camera(padding)

    # ---- render settings -------------------------------------------------
    def _setup_render(self):
        sc = self.sc
        sc.render.engine = "CYCLES"
        sc.cycles.device = "CPU"
        sc.cycles.samples = self.samples
        sc.cycles.use_denoising = True
        sc.cycles.seed = 7
        sc.render.resolution_x = self.cells_w * CELL
        sc.render.resolution_y = self.cells_h * CELL
        sc.render.resolution_percentage = 100
        sc.render.film_transparent = True
        sc.render.image_settings.file_format = "PNG"
        sc.render.image_settings.color_mode = "RGBA"
        sc.render.image_settings.compression = 60
        # Standard (plain sRGB), not AgX: the browser tint multiplies the
        # palette colour through the clay's light in LINEAR light, so the
        # render must encode light faithfully rather than through a
        # filmic curve that flattens the top of the range.
        sc.view_settings.view_transform = "Standard"
        sc.view_settings.look = "None"

    def _lights(self):
        """A product-photo studio: one big soft key from high on the left,
        a dim cool fill, a warm rim from behind and a low cream light in
        front that stands in for the floor bounce. The ambient is kept low
        so the underside of the clay really falls into shade — that
        light-to-dark sweep is what reads as 3D once the tint goes on."""
        w = bpy.data.worlds.new("w"); self.sc.world = w; w.use_nodes = True
        bg = w.node_tree.nodes["Background"]
        bg.inputs[0].default_value = (0.82, 0.9, 1.0, 1)
        bg.inputs[1].default_value = 0.08
        self.lights = []
        def light(loc, energy, size, col=(1, 1, 1), aim=(0, 0, 1.6)):
            bpy.ops.object.light_add(type="AREA", location=loc)
            L = bpy.context.object
            L.data.energy, L.data.size, L.data.color = energy, size, col
            d = Vector(aim) - Vector(loc)
            L.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
            self.lights.append(L)
        # The key is nearly overhead: the top of the clay is bright, the
        # sides roll off and the underside is left to the bounce. A light
        # in FRONT of the creature lights the whole face we see and the
        # render comes out flat.
        light((-4.8, -4.0, 7.5), 400, 4.7, (1.0, 0.97, 0.92))             # key: big softbox, high and a little left
        light((5.5, -3.5, 2.6), 84, 6, (0.8, 0.88, 1.0))                # fill: dim and cool
        light((2.8, 4.5, 4.2), 195, 3.5, (1.0, 0.9, 0.8))                 # rim: a warm edge light, behind right
        light((0.0, -5.5, 0.35), 80, 7, (1.0, 0.94, 0.86), (0, 0, 0.9))   # floor bounce on the underside

    def _floor(self):
        """A floor that only shows the creature's shadow: the soft contact
        shadow under the belly and between the feet is what plants a toy
        on a table instead of floating on the page."""
        bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
        f = bpy.context.object; f.name = "floor"
        f.is_shadow_catcher = True
        m = bpy.data.materials.new("floor"); m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (0.9, 0.86, 0.8, 1)
        b.inputs["Roughness"].default_value = 0.9
        f.data.materials.append(m)
        self.floor = f

    def _camera(self, padding):
        """A 60mm lens tilted 12 degrees down. The camera is slid so the
        floor point (0, floor_y, 0) — where the feet touch — sits on the
        tile's bottom edge and the tile is exactly cells_w cells wide at
        the creature's depth (y = 0). The tilt means the floor under the
        origin sits a little above that edge, and the further in front
        the anchor is, the more of the tile's height it uses up: a petpet
        (a quarter the size) anchors closer so its head is not cropped."""
        tilt = math.radians(12)
        lens, sensor = 60.0, 36.0
        width = self.cells_w * UNIT + 2 * padding
        dist = (width / 2) / (sensor / 2 / lens)
        bpy.ops.object.camera_add()
        cam = bpy.context.object
        cam.data.lens, cam.data.sensor_width = lens, sensor
        cam.data.sensor_fit = "HORIZONTAL"
        cam.data.clip_start = 0.1
        self.sc.camera = cam
        self.cam = cam

        def place(zt):
            target = Vector((0, 0, zt))
            cam.location = target + dist * Vector((0, -math.cos(tilt), math.sin(tilt)))
            cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
            bpy.context.view_layer.update()
            return world_to_camera_view(self.sc, cam, Vector((0, self.floor_y, 0))).y

        lo, hi = -2.0, 6.0                       # bisect the aim height
        for _ in range(40):
            mid = (lo + hi) / 2
            if place(mid) > 0.012: lo = mid
            else: hi = mid
        place((lo + hi) / 2)

    # ---- materials ---------------------------------------------------------
    def mat(self, name, rgb, kind="fixed", rough=0.5, sss=0.0, metallic=0.0,
            emit=0.0, spec=0.5, coat=0.0, coat_rough=0.2, sheen=0.0, sheen_rough=0.5):
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*rgb, 1)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metallic
        b.inputs["Specular IOR Level"].default_value = spec
        if sss:
            b.inputs["Subsurface Weight"].default_value = sss
            b.inputs["Subsurface Radius"].default_value = (0.25, 0.25, 0.25) if kind != "fixed" else (0.3, 0.15, 0.1)
            b.inputs["Subsurface Scale"].default_value = 0.6
        if coat:
            # a thin glaze: the soft window-shaped highlight of glazed clay
            b.inputs["Coat Weight"].default_value = coat
            b.inputs["Coat Roughness"].default_value = coat_rough
        if sheen:
            # velvet: a soft light along the edges, like fuzz on a plush toy
            b.inputs["Sheen Weight"].default_value = sheen
            b.inputs["Sheen Roughness"].default_value = sheen_rough
            b.inputs["Sheen Tint"].default_value = (1, 1, 1, 1)
        if emit:
            b.inputs["Emission Color"].default_value = (*rgb, 1)
            b.inputs["Emission Strength"].default_value = emit
        self.mats[m] = kind
        return m

    clay_rough = 0.8              # a species can ask for moister skin (a frog)

    def clay(self, kind="body"):
        """The tintable white skin (body or accent — same look, different
        mask): matte, with a little subsurface so it looks like flesh under
        the coat, and a velvet sheen on the edges. Fur grows out of it."""
        key = "clay-" + kind
        for m, k in self.mats.items():
            if m.name == key: return m
        m = self.mat(key, COL["clay"], kind, rough=self.clay_rough, spec=0.12, sss=0.065,
                        sheen=0.14, sheen_rough=0.6)
        tree = m.node_tree
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 43
        noise.inputs["Detail"].default_value = 3
        bump = tree.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.42
        bump.inputs["Distance"].default_value = 0.018
        tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        tree.links.new(bump.outputs["Normal"], tree.nodes["Principled BSDF"].inputs["Normal"])
        return m

    def fur_mat(self, kind="body", rgb=None):
        """The coat: white (tintable) or a fixed colour. Registered like any
        other material so the ID pass paints it in its class colour."""
        key = "fur-" + kind + ("" if rgb is None else "-%02x%02x%02x" % tuple(int(c * 255) for c in rgb))
        for m in self.mats:
            if m.name == key: return m
        # A matte (Principled) shader on the strands, not the Hair BSDF:
        # hair shaders let light straight through, so a white coat lit from
        # behind glows like a halo. Dense fur is opaque.
        m = bpy.data.materials.new(key); m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*(rgb if rgb is not None else COL["clay"]), 1)
        b.inputs["Roughness"].default_value = 0.8
        b.inputs["Specular IOR Level"].default_value = 0.2
        # Cycles shades a strand with a normal that faces the camera, so an
        # overhead key light only ever grazes the coat and white fur renders
        # a flat grey. Instead every strand is shaded with the normal of the
        # body it grows from — the direction out from the object's origin,
        # which for these spheres and ellipsoids IS the surface normal — so
        # the coat carries the same light-to-shade sweep as the skin
        # beneath it. That sweep is what the browser tint paints through.
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        obj = nt.nodes.new("ShaderNodeObjectInfo")
        sub = nt.nodes.new("ShaderNodeVectorMath"); sub.operation = "SUBTRACT"
        nrm = nt.nodes.new("ShaderNodeVectorMath"); nrm.operation = "NORMALIZE"
        nt.links.new(geo.outputs["Position"], sub.inputs[0])
        nt.links.new(obj.outputs["Location"], sub.inputs[1])
        nt.links.new(sub.outputs[0], nrm.inputs[0])
        nt.links.new(nrm.outputs[0], b.inputs["Normal"])
        # Break up the uniform albedo by individual guard hair. Suppress
        # bright specular dots so the grain survives the ID tinting pass.
        hair = nt.nodes.new("ShaderNodeHairInfo")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        col = rgb if rgb is not None else COL["clay"]
        ramp.color_ramp.elements[0].color = (*[v * 0.38 for v in col], 1)
        ramp.color_ramp.elements[1].color = (*col, 1)
        nt.links.new(hair.outputs["Random"], ramp.inputs[0])
        nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
        self.mats[m] = kind
        return m

    def fur(self, obj, m, length=0.35, density=200, children=60, down=0.85, clump=0.15,
            rand=0.25, radius=0.006, weight=None, curl=0.015, curl_freq=5.0):
        """Grow a coat on a mesh: a dense hair particle system of strands
        `length` world units long, combed down so they lie along the body
        like real fur, each with a slight curl, with interpolated children
        for density.
        The strands are kept thick enough to cover a pixel or so at the
        sheet's scale (80 px per unit): thinner ones anti-alias into grey
        noise and the coat reads as dust, not plush. Combed flat and dense
        means the body's own light and shade still show through the coat —
        that is what makes it look like an animal rather than a hairball.
        `density` is parent strands per unit of surface; `weight(x, y, z)
        -> 0..1` thins and shortens the coat (round the face, say). The
        object's scale and rotation are baked into the mesh first so
        lengths come out in world units."""
        if obj.type != "MESH": return
        me = obj.data
        # the world matrix of a freshly made object is stale until the
        # depsgraph runs (its scale would be silently dropped here)
        bpy.context.view_layer.update()
        M = obj.matrix_world.to_3x3()
        for v in me.vertices: v.co = M @ v.co
        obj.rotation_euler = (0, 0, 0); obj.scale = (1, 1, 1)
        me.update()
        area = sum(p.area for p in me.polygons)
        if weight is not None:
            vg = obj.vertex_groups.new(name="coat")
            loc = obj.location
            for v in me.vertices:
                w = weight(loc.x + v.co.x, loc.y + v.co.y, loc.z + v.co.z)
                vg.add([v.index], max(0.0, min(1.0, w)), "REPLACE")
        me.materials.append(m)
        mod = obj.modifiers.new("fur", "PARTICLE_SYSTEM")
        ps = mod.particle_system; st = ps.settings
        st.type = "HAIR"; st.count = max(60, int(density * area))
        st.hair_step = 3; st.use_advanced_hair = True
        st.emit_from = "FACE"; st.use_emit_random = True
        # With advanced hair a strand grows from its initial velocity and
        # comes out about FOUR times as long as the velocity is big (the
        # "hair length" property is that same number times four, so
        # setting it does nothing once a velocity is given). The velocity
        # is built as a unit direction — out along the normal, leaning
        # down by `down` — scaled to a quarter of the length wanted.
        k = length / 4.0
        d = math.sqrt(1 + down * down)
        st.normal_factor = k / d; st.object_align_factor = (0, 0, -down * k / d); st.factor_random = rand * k
        st.child_type = "INTERPOLATED"; st.child_percent = 1; st.rendered_child_count = children
        st.clump_factor = clump; st.clump_shape = 0.2
        st.roughness_2 = length * 0.2; st.roughness_2_size = 1.2; st.roughness_endpoint = length * 0.1
        if curl:
            # a slight wave along each hair, so strands curve like fur
            # rather than standing straight like fibre-optic filaments
            st.kink = "CURL"; st.kink_amplitude = curl; st.kink_frequency = curl_freq; st.kink_shape = 0.2
        st.radius_scale = radius; st.root_radius = 1.0; st.tip_radius = 0.0; st.use_close_tip = True
        st.material = len(me.materials)
        if weight is not None:
            ps.vertex_group_density = "coat"; ps.vertex_group_length = "coat"
        return obj

    def fixed(self, name, hexcol, **kw):
        return self.mat(name, srgb(hexcol), "fixed", **kw)

    # glossy toy eyes (class "eye": never tinted, masked blue)
    def eye_white(self, kind="eye"):
        return self.mat("eyewhite", COL["white"], kind, rough=0.12, coat=1.0, coat_rough=0.05)

    def eye_iris(self, hexcol, kind="eye"):
        return self.mat("iris", srgb(hexcol), kind, rough=0.47, spec=0.26)

    def eye_pupil(self, kind="eye"):
        return self.mat("pupil", srgb("#2d1924"), kind, rough=0.32, spec=0.34)

    def eye_glint(self, kind="eye"):
        return self.mat("glint", (1, 1, 1), kind, rough=0.1, emit=1.2)

    # ---- primitives ----------------------------------------------------------
    def _finish(self, o, m, name, smooth=True):
        o.name = name
        if smooth:
            for p in o.data.polygons: p.use_smooth = True
        o.data.materials.append(m)
        self.objs.append(o)
        return o

    def sphere(self, name, loc, r, m, scale=(1, 1, 1), rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, rotation=rot,
                                             segments=48, ring_count=32)
        o = bpy.context.object; o.scale = scale
        return self._finish(o, m, name)

    def cone(self, name, loc, r1, depth, m, rot=(0, 0, 0), r2=0.0, scale=(1, 1, 1)):
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r1, radius2=r2, depth=depth,
                                        location=loc, rotation=rot)
        o = bpy.context.object; o.scale = scale
        return self._finish(o, m, name)

    def cylinder(self, name, loc, r, depth, m, rot=(0, 0, 0), scale=(1, 1, 1)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=depth,
                                            location=loc, rotation=rot)
        o = bpy.context.object; o.scale = scale
        return self._finish(o, m, name)

    def torus(self, name, loc, R, r, m, rot=(0, 0, 0), scale=(1, 1, 1)):
        bpy.ops.mesh.primitive_torus_add(location=loc, rotation=rot, major_radius=R,
                                         minor_radius=r, major_segments=64, minor_segments=24)
        o = bpy.context.object; o.scale = scale
        return self._finish(o, m, name)

    def petal(self, name, centre, radii, tilt, m, tip=0.65, curl=0.0):
        """A tapered ellipsoid with its tip swept toward the camera.
        Tilt in degrees around Y, measured from the upright stem."""
        obj = self.sphere(name, centre, 1, m, scale=radii, rot=(0, math.radians(tilt), 0))
        for v in obj.data.vertices:
            z = v.co.z
            v.co.x *= 1 - tip * z
            v.co.y = v.co.y * (1 - tip * z) - curl * z * z
        obj.data.update()
        return obj

    def tube(self, name, pts, r, m, taper=None):
        """A smooth tube through a list of points: a bevelled poly curve."""
        cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"
        cu.bevel_depth = r; cu.bevel_resolution = 6; cu.resolution_u = 12
        cu.use_fill_caps = True
        sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1)
        for p, (x, y, z) in zip(sp.points, pts): p.co = (x, y, z, 1)
        if taper:
            for p, radius in zip(sp.points, taper, strict=True): p.radius = radius
        sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
        o = bpy.data.objects.new(name, cu); self.sc.collection.objects.link(o)
        cu.materials.append(m); self.objs.append(o)
        return o

    def star(self, name, loc, r_out, r_in, depth, m, points=5, rot=(0, 0, 0)):
        """An extruded star, standing up so it faces the camera."""
        import bmesh
        me = bpy.data.meshes.new(name); bm = bmesh.new()
        verts = []
        for i in range(points * 2):
            a = math.pi / 2 + i * math.pi / points
            rr = r_out if i % 2 == 0 else r_in
            verts.append(bm.verts.new((math.cos(a) * rr, 0, math.sin(a) * rr)))
        f = bm.faces.new(verts)
        res = bmesh.ops.extrude_face_region(bm, geom=[f])
        for v in [g for g in res["geom"] if isinstance(g, bmesh.types.BMVert)]:
            v.co.y += depth
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, -depth / 2, 0))
        bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(name, me); self.sc.collection.objects.link(o)
        o.location, o.rotation_euler = loc, rot
        bevel = o.modifiers.new("rounded tips", "BEVEL")
        bevel.width = min(depth * 0.22, r_in * 0.22)
        bevel.segments = 3
        return self._finish(o, m, name, smooth=False)

    def metaball(self, name, elements, m, resolution=0.06):
        mb = bpy.data.metaballs.new(name)
        mb.resolution = resolution; mb.render_resolution = resolution
        for (x, y, z, r) in elements:
            el = mb.elements.new(); el.co = (x, y, z); el.radius = r
        o = bpy.data.objects.new(name, mb); self.sc.collection.objects.link(o)
        mb.materials.append(m); self.objs.append(o)
        return o

    # ---- rendering passes ----------------------------------------------------
    def render(self, path):
        self.sc.render.filepath = path
        bpy.ops.render.render(write_still=True)

    def render_id(self, path):
        """Swap every material for a flat emission colour that encodes its
        class (body = red, accent = green, eyes = blue) and render without
        lights: a clean anti-aliased mask the game tints through."""
        saved = {}
        for m, kind in self.mats.items():
            nt = m.node_tree
            out = nt.nodes["Material Output"]
            saved[m] = [(l.from_node, l.from_socket) for l in out.inputs[0].links]
            col = {"body": (1, 0, 0), "accent": (0, 1, 0), "eye": (0, 0, 1)}.get(kind, (0, 0, 0))
            em = nt.nodes.new("ShaderNodeEmission")
            em.name = "idpass"
            em.inputs[0].default_value = (*col, 1); em.inputs[1].default_value = 1.0
            for l in list(out.inputs[0].links): nt.links.remove(l)
            nt.links.new(em.outputs[0], out.inputs[0])
        for L in self.lights: L.hide_render = True
        self.floor.hide_render = True
        bg = self.sc.world.node_tree.nodes["Background"]
        bg_strength = bg.inputs[1].default_value; bg.inputs[1].default_value = 0.0
        vt = self.sc.view_settings.view_transform
        self.sc.view_settings.view_transform = "Standard"
        s, d = self.sc.cycles.samples, self.sc.cycles.use_denoising
        self.sc.cycles.samples, self.sc.cycles.use_denoising = 32, False
        self.render(path)
        # put everything back
        self.sc.cycles.samples, self.sc.cycles.use_denoising = s, d
        self.sc.view_settings.view_transform = vt
        bg.inputs[1].default_value = bg_strength
        for L in self.lights: L.hide_render = False
        self.floor.hide_render = False
        for m in self.mats:
            nt = m.node_tree
            nt.nodes.remove(nt.nodes["idpass"])
            out = nt.nodes["Material Output"]
            for (node, sock) in saved[m]: nt.links.new(sock, out.inputs[0])

    def set_holdout(self, objs, on):
        for o in objs: o.is_holdout = on

    def remove(self, objs):
        gone = set(o.name for o in objs)
        self.objs = [o for o in self.objs if o.name not in gone]
        for o in objs:
            data = o.data
            bpy.data.objects.remove(o, do_unlink=True)
            # drop the orphaned mesh/curve too, so a long wear run stays lean
            try:
                if data is not None and data.users == 0:
                    coll = bpy.data.meshes if data.bl_rna.identifier == "Mesh" else (bpy.data.curves if data.bl_rna.identifier == "Curve" else None)
                    if coll is not None: coll.remove(data)
            except Exception:
                pass


# ===========================================================================
#  A creature: a body plus a face, feet and species trimmings
# ===========================================================================
def ell_front_y(c, rad, x, z):
    """y on the FRONT surface of the ellipsoid (centre c, radii rad) at x,z."""
    cx, cy, cz = c; rx, ry, rz = rad
    t = 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2
    return cy - ry * math.sqrt(max(0.0, t))


class Creature:
    """Builds one species into a Scene. `frame` picks the expression.
    Subclasses set the body and add ears/horns/tails in `trim()`."""
    body_c = (0, 0, 2.24)
    body_r = (1.05, .92, .90)
    # The muzzle projects beyond the jaw. The brow recedes over the eyes.
    eye_dx, eye_z, eye_r = .456, 2.24, .198
    mouth_z, mouth_w = 1.92, .19
    chest, haunch, leg = .76, .88, .245
    chin = .94
    snout = .2
    feet = True
    foot_dx, foot_y, foot_r = .48, -.61, .286
    foot_scale = (1, 1.28, .61)
    iris = "#b27b3e"
    pupil = .585
    nose_size = (.115, .075, .070)
    nose_colour = "#55333c"
    nose = True
    skin_rough = .87
    fur = {"body": .14, "chest": .22, "bib": .17, "hip": .18,
           "foot": .07, "ear": .09, "paw": .095, "tuft": .16,
           "tuft2": .13, "ruff": .14, "muzzle": .052, "tip": .12}

    def __init__(self, S, frame="idle"):
        self.S, self.frame = S, frame
        self.body, self.face_objs, self.feet_objs = [], [], []
        S.clay_rough = self.skin_rough
        self.build()
        self.coat()
        bpy.context.view_layer.update()
        self.rest = {o.name: o.matrix_world.copy() for o in self.body}   # the standing pose
        self.set_frame(frame)

    # ---- pieces ------------------------------------------------------------
    def build(self):
        S = self.S
        x, y, z = self.body_c
        rx, ry, rz = self.body_r
        # The skull widens through the zygomatic arch, then tapers
        # to a narrower chin. Keep this profile in sync with front().
        skull = S.sphere("body", self.body_c, 1, S.clay(), scale=self.body_r)
        for v in skull.data.vertices:
            u = v.co.z
            v.co.x *= self.cheek_width(u)
            v.co.y += .115 * u
        skull.data.update()
        self.body.append(skull)
        self.torso()
        self.trim()
        if self.feet:
            self.make_feet()
        if self.nose:
            self.muzzle()

    def cheek_width(self, u):
        return 1 + .105 * math.exp(-((u+.22)/.3)**2) - .16 * max(0, -u)**2

    def torso(self):
        S = self.S
        # An upright sitting pose: narrow shoulders, arching back, flanks
        # swept forward into folded haunches and solid forelimbs.
        chest = S.petal("chest", (0, .105, 1.026), (self.chest, .75, .878), 0, S.clay(), .21)
        self.body.append(chest)
        self.body.append(S.petal("bib", (0, -.464, .958), (self.chest*.61, .24, .696), 0,
                                 S.clay("accent"), -.22, .18))
        for side in (-1, 1):
            hx = (self.haunch - .16) * side
            self.body.append(S.petal("hip", (hx, .15, .564),
                                     (self.haunch*.46, .564, .558), side*13, S.clay(), .03))
            self.body.append(S.petal("heel", (hx*1.13, -.152, .189),
                                     (.263, .404, .168), side*8, S.clay("accent"), .07))
            # Shoulders are wider than the wrists.
            z = self.foot_r * self.foot_scale[2]
            limb = S.petal("paw", (side*self.foot_dx, self.foot_y+.07, .78),
                           (self.leg, .257, .79-z*.52), side*5, S.clay(), -.28)
            self.body.append(limb)
            self.feet_objs.append((limb, side))

    def muzzle(self):
        S = self.S
        z = self.mouth_z + .07
        for side in (-1, 1):
            x = side * self.mouth_w * .61
            self.body.append(S.petal("muzzle", (x, self.front(x,z)-.012, z),
                                     (self.mouth_w*1.18, self.snout, .174), side*18,
                                     S.clay("accent"), .08))
        for side in (-1, 1):
            x, z = side*self.eye_dx, self.eye_z + self.eye_r + .107
            self.body.append(S.petal("brow", (x,self.front(x,z)+.008,z), (.042,.044,.116),
                                     side*69, S.clay("accent"), .41))

    def set_frame(self, frame):
        """Swap in the face for `frame`, pose the feet and strike the pose."""
        self.frame = frame
        S = self.S
        for o in self.body: o.matrix_world = self.rest[o.name]       # back to standing
        if self.face_objs: S.remove(self.face_objs)
        self.face_objs = []
        self.face()
        self.pose_feet()
        self.pose()
        S.body_objs = self.body + self.face_objs

    # A planted foot, toe-off, swing and weight transfer. Each row gives
    # roll, vertical hip travel, left and right foot lift, and ear lag.
    GAIT = {"walk": (3.2, .038, .21, 0, -6),
            "happywalk": (3.2, .038, .21, 0, -6),
            "stride": (1.65, .02, .10, 0, -3),
            "pass": (1.25, .014, .035, 0, 4),
            "step": (-3.2, .038, 0, .21, 6),
            "happystep": (-3.2, .038, 0, .21, 6),
            "settle": (-1.7, .021, 0, .092, -3)}

    def pose(self):
        from mathutils import Matrix
        tilt, rise, left, right, lag = self.GAIT.get(self.frame, (0,0,0,0,0))
        if not tilt: return
        bpy.context.view_layer.update()
        angle = math.radians(tilt)
        pivot = Vector((0, 0, self.eye_z))
        def rotate(o, center, rotation, delta):
            o.matrix_world = (Matrix.Translation(center+delta) @ Matrix.Rotation(rotation,4,"Y")
                              @ Matrix.Translation(-center) @ o.matrix_world)
        moving = {o.name for o, _ in self.feet_objs}
        for o in self.body + self.face_objs:
            if o.name in moving or o.name.startswith(("hip", "heel")): continue
            # Counterbalance the shoulders with delayed movement of the
            # soft appendages. Glasses follow the face, not the tips.
            if o.name.startswith(("ear", "wing", "leaf", "tuft", "midrib", "spar", "sparkle")):
                anchor = Vector((o.location.x * .65, 0, o.location.z - .55))
                rotate(o, anchor, math.radians(lag*.64), Vector((0,0,0)))
            rotate(o, pivot, angle, Vector((angle*.66, 0, rise)))

    def trim(self): pass

    def flecks(self, marks):
        """Flush, tapered markings follow the curve of the cheek."""
        for side in (-1, 1):
            for x, z, r in marks:
                y = self.front(x,z)
                self.body.append(self.S.sphere("fleck", (x*side,y,z), r, self.S.clay("accent"),
                                   scale=(1,.38,.78), rot=(0,side*.22,side*.76)))


    # ---- the coat ----------------------------------------------------------
    def face_weight(self, x, y, z):
        """How much coat grows at a point on the creature: full everywhere
        but the face, where it thins and shortens so the eyes, nose and
        mouth sit in short fur the way they do on a real animal. Applied to
        every coated part, since a belly or a tuft can reach up into the
        face too."""
        cx, cy, cz = self.body_c; rx, ry, rz = self.body_r
        front = max(0.0, -(y - cy) / ry)                          # 1 at the very front
        lo, hi = self.mouth_z - 0.35, self.eye_z + self.eye_r + 0.25
        fz = 1.0 if lo <= z <= hi else max(0.0, 1 - min(abs(z - lo), abs(z - hi)) / 0.3)
        span = self.eye_dx + self.eye_r + 0.2
        fx = 1.0 if abs(x) <= span else max(0.0, 1 - (abs(x) - span) / 0.3)
        f = min(1.0, max(0.0, (front - 0.27) / 0.42)) * fz * fx
        # and it thins towards the floor, so the feet are not lost under
        # the hem of the coat
        hem = min(1.0, max(0.0, (z - (cz - rz)) / 0.6))
        return (1 - 0.9 * f) * (0.4 + 0.6 * hem)

    def coat(self):
        S = self.S
        for o in list(self.body):
            if o.type != "MESH" or not o.data.materials: continue
            L = self.fur.get(o.name.split(".")[0], 0)
            if not L: continue
            kind = S.mats.get(o.data.materials[0], "fixed")
            if kind not in ("body", "accent"): continue
            S.fur(o, S.fur_mat(kind), L, density=130, children=32, radius=.007,
                  down=1.42, clump=.34, curl=.006, weight=self.face_weight)

    def front(self, x, z, inset=0.0):
        if z < self.body_c[2] - self.body_r[2]:
            return ell_front_y((0, .06, 1), (self.chest, .85, 1.25), x, z) + inset
        u = (z - self.body_c[2])/self.body_r[2]
        return (ell_front_y(self.body_c, self.body_r, x/self.cheek_width(u), z)
                + self.body_r[1]*.115*u + inset)

    def eyes(self):
        S = self.S
        mode = {"blink": "closed", "sleep": "sleepy", "happy": "happy", "happywalk": "happy", "happystep": "happy"}.get(self.frame, "open")
        for sx in (-1, 1):
            x, z, r = sx * self.eye_dx, self.eye_z, self.eye_r
            y = self.front(x, z)
            if mode == "open":
                self.open_eye(x, y, z, r)
            else:
                k = S.mat("lid", COL["pupil"], "eye", rough=0.35)
                pts = []
                if mode == "closed":
                    for i in range(5):
                        t = -1 + i / 2.0
                        pts.append((x + t * r * 0.95, self.front(x + t * r * 0.95, z) - 0.02, z))
                elif mode == "sleepy":                     # a soft ⌒
                    for i in range(7):
                        a = math.pi * (1 - i / 6.0)
                        px, pz = x + math.cos(a) * r * 0.95, z - r * 0.35 + math.sin(a) * r * 0.45
                        pts.append((px, self.front(px, pz) - 0.02, pz))
                else:                                      # happy: a big ^ arch
                    for i in range(7):
                        a = math.pi * (1 - i / 6.0)
                        px, pz = x + math.cos(a) * r * 1.05, z - r * 0.35 + math.sin(a) * r * 1.0
                        pts.append((px, self.front(px, pz) - 0.02, pz))
                self.face_objs.append(S.tube("lid", pts, 0.036 if mode == "happy" else 0.027, k))

    def open_eye(self, x, y, z, r):
        """A recessed oval iris with a tapered eyelid and a single catchlight."""
        S = self.S
        side = 1 if x>0 else -1
        for name, depth, radius, mat in [
            ("rim", .04, 1.02, S.mat("rim", srgb("#372230"), "eye", rough=.66)),
            ("iris", .18, .9, S.eye_iris(self.iris)),
            ("pupil", .735-.52*self.pupil, self.pupil, S.eye_pupil())
        ]:
            self.face_objs.append(S.sphere(name, (x*(1-depth*.14), y-r*depth, z+r*depth*.3),
                                           r*radius, mat, scale=(1,.52,1.105),
                                           rot=(0,side*.11,side*.24)))
        self.face_objs.append(S.sphere("glint", (x*.967 - r*.29, y-r*.726, z+r*.455),
                                       r*.125, S.eye_glint()))

    def whiskers(self, reach):
        S = self.S
        m = S.fixed("whisker", "#63484a", rough=.88)
        for side in (-1, 1):
            for i in (-1, 0, 1):
                self.body.append(S.tube("whisker", [(side*.26,-1.035,self.mouth_z+.093+i*.046),
                                                     (side*.69,-1.19,self.mouth_z+.12+i*.114),
                                                     (side*reach,-.79,self.mouth_z+.07+i*.175)],
                                        .010, m, (.68, 1, .04)))

    def face(self):
        self.eyes()
        S = self.S
        m = S.fixed("lip", "#432833", rough=.84)
        grin = self.frame in ("happy", "happywalk", "happystep")
        if self.nose:
            z = self.mouth_z + .165
            y = self.front(0, z) - self.snout
            self.face_objs.append(S.petal("nose", (0, y, z), self.nose_size, 180,
                                          S.fixed("nose", self.nose_colour, rough=.71), .46))
            for side in (-1,1):
                self.face_objs.append(S.tube("lip", [(0,y-.018,z-.04),(0,y-.019,z-.112),
                    (side*.054,y-.033,z-.177),(side*.13,y-.055,z-.195),
                    (side*.192,y-.024,z-(.105 if grin else .149))], .018, m, (.55,1,1,.8,.23)))
            if grin:
                self.face_objs.append(S.petal("tongue", (0,y-.014,z-.204), (.075,.026,.089), 180,
                                               S.fixed("tongue","#cd6471",rough=.7),.18))
        else:
            pts = []
            for i in range(11):
                t = i/5-1
                x = t*self.mouth_w
                z = self.mouth_z + t*t * (.204 if grin else .115)
                pts.append((x,self.front(x,z)-.008,z))
            self.face_objs.append(S.tube("smile",pts,.021,m,[.12]+[1]*9+[.12]))

    def make_feet(self):
        S = self.S
        for sx in (-1, 1):
            o = S.sphere("foot", (sx * self.foot_dx, self.foot_y, self.foot_r * self.foot_scale[2]), self.foot_r,
                         S.clay("body"), scale=self.foot_scale)
            self.body.append(o); self.feet_objs.append((o, sx))
            rx, ry, rz = [self.foot_r * f for f in self.foot_scale]
            for i in (-1, 0, 1):
                x = sx * self.foot_dx + i * rx * 0.47
                y = self.foot_y - ry * (0.84 - 0.13 * abs(i))
                toe = S.sphere("toe", (x, y, rz * 0.73), 1, S.clay("accent"),
                               scale=(rx * 0.29, ry * 0.34, rz * 0.64))
                self.body.append(toe); self.feet_objs.append((toe, sx))

    def pose_feet(self):
        from mathutils import Matrix
        if self.frame not in self.GAIT: return
        _, _, left, right, _ = self.GAIT[self.frame]
        for o, side in self.feet_objs:
            up = left if side<0 else right
            if o.name.startswith("paw"):
                o.location += Vector((0, -up*.5, up*.44))
                o.rotation_euler.x -= up*.78
            elif o.name.startswith(("finger","pad")):
                # The toes and pads rotate together about the foot.
                pivot = Vector((side*self.foot_dx, -.72, .106))
                o.matrix_world = (Matrix.Translation(pivot + Vector((0,-up*.78,up)))
                                  @ Matrix.Rotation(-up*.43,4,"X") @ Matrix.Translation(-pivot)
                                  @ o.matrix_world)
            else:
                o.location += Vector((0, -up*.78, up))
                o.rotation_euler.x -= up*.43

    # ---- anchors for the wardrobe ----------------------------------------
    def head_top(self):
        cx, cy, cz = self.body_c; rx, ry, rz = self.body_r
        return (cx, cy, cz + rz)

    def eye_anchor(self):
        return [(sx * self.eye_dx, self.front(sx * self.eye_dx, self.eye_z), self.eye_z, self.eye_r) for sx in (-1, 1)]

    def neck(self):
        return (1.295, self.chest*1.12, .891)


class Blorb(Creature):
    """A broad-faced tufted pet with a low, bouncy stance."""
    body_r = (1.15, .96, .91)
    eye_dx, eye_r = .487, .213
    chest, haunch = .91, 1.045
    iris = "#b8752a"
    fur = dict(Creature.fur, body=.202, chest=.245)

    def trim(self):
        S = self.S
        for i in (-1, 0, 1):
            self.body.append(S.petal("tuft", (i * 0.19, -0.12, 3.12 - 0.085 * abs(i)),
                                     (0.14, 0.15, 0.34), 32 + 12 * i, S.clay("accent"), 0.45, 0.44))


class Snorbit(Creature):
    """Two tall ears and enormous back feet."""
    body_r = (.962, .86, .866)
    iris = "#73523a"
    nose_size = (.087, .056, .062)
    nose_colour = "#ae5d65"
    mouth_w = .147
    foot_dx, foot_y, foot_r, foot_scale = .425, -.68, .292, (1.07, 1.55, .63)

    def trim(self):
        S = self.S
        for sx in (-1, 1):
            angle = sx * (16 if sx < 0 else 9)
            self.body.append(S.petal("ear", (sx * 0.62, 0.05, 3.33), (0.318, 0.23, 0.87),
                                     angle, S.clay(), -0.12, 0.67))
            self.body.append(S.petal("earin", (sx * 0.62, -0.201, 3.36), (0.204, 0.09, 0.699),
                                     angle, S.clay("accent"), -0.09, 1.2))
        self.whiskers(1.32)


class Flarn(Creature):
    """A pocket dragon: two horns and two folded wings. Smooth skin, no coat."""
    body_r = (.95, .88, .942)
    nose = False
    mouth_z, mouth_w = 1.86, .336
    eye_r = .18
    iris = "#8fb63a"; skin_rough = 0.84; fur = {}
    pupil = .471

    def trim(self):
        S = self.S
        horn = S.clay("accent")
        for i in range(5):
            self.body.append(S.petal("plate", (0,-.681,.624+i*.189),
                                     (.28+i*.026,.093,.143),0,horn,.31))
        for side in (-1,1):
            self.body.append(S.sphere("nostril",(side*.115,self.front(.115,2.031),2.031),
                                      .04,S.fixed("nose","#58444a"),scale=(.72,.7,1)))
        for sx in (-1, 1):
            self.body.append(S.tube("horn", [(sx * 0.63, 0, 2.58), (sx * 0.89, -0.04, 2.95),
                                              (sx * 1.12, -0.18, 3.26), (sx * 0.94, -0.04, 3.73)],
                                    0.32, horn, (1, 0.91, 0.59, 0.018)))
            for i in range(3):
                self.body.append(S.petal("wing", (sx * (1.245 - 0.064 * i), 0.18 - 0.1 * i, 1.68 - 0.27 * i),
                                         (0.22, 0.19, 0.78 - 0.105 * i), sx * (20 + 12 * i), horn, 0.48))
            self.body.append(S.tube("spar", [(sx * 0.79, -0.12, 1.18), (sx * 1.24, -0.04, 2.09),
                                              (sx * 1.57, 0.13, 2.46)], 0.107, S.clay(), (1, 1, 0.06)))
            for i in range(3):
                x, z = sx * (0.30 - i * 0.10), 2.50 + 0.12 * i
                self.body.append(S.petal("scale", (x, self.front(x, z), z), (0.077, 0.069, 0.12),
                                         -sx * 41, horn))
        self.body.append(S.tube("tail", [(0.4, 0.75, 0.61), (1.54, 0.33, 0.06), (1.83, 0.3, 0.87)],
                                0.28, S.clay(), (1, 0.77, 0.02)))


class Twiggle(Creature):
    """A leafy little fawn from the deep woods."""
    body_r = (.917, .875, .98)
    chest, leg, haunch = .665, .19, .76
    snout = .287
    iris = "#74421c"
    nose_size = (.153,.093,.091)
    nose_colour = "#41262a"
    mouth_z = 1.851
    mouth_w = .169
    eye_dx, eye_r = .448, .17

    def cheek_width(self, u):
        return 1 - .31 * max(-u, 0)**1.2 + .024 * math.exp(-((u-.19)/.30)**2)

    fur = dict(Creature.fur, body=0.18, belly=0.11)
    foot_dx, foot_r = .365, .215

    def trim(self):
        S = self.S
        leaf = S.clay("accent")
        self.flecks([(.551,2.024,.049),(.659,2.1,.04),(.694,1.99,.056),(.576,1.918,.032)])
        for sx in (-1, 1):
            for pts in [[(0.43, 2.72), (0.74, 3.2), (0.61, 3.68)], [(0.65, 3.26), (0.95, 3.53)]]:
                self.body.append(S.tube("antler", [(sx * x, 0, z) for x, z in pts], 0.091, S.fixed("antler","#c7a175",rough=.88),
                                        [1] * (len(pts) - 1) + [0.28]))
            self.body.append(S.petal("leaf", (sx * 1.13, -0.11, 2.94), (0.31, 0.155, 0.64),
                                     sx * 53, leaf, 0.64, 0.64))
            self.body.append(S.tube("midrib", [(sx * 0.82, -0.22, 2.64), (sx * 1.06, -0.31, 2.95),
                                               (sx * 1.56, -0.21, 3.23)], 0.038, S.clay(), (1, 1, 0.02)))


class Puddlepop(Creature):
    """Half kitten, half raindrop: pointed ears and a curl of tail."""
    body_r = (1.055, .891, .87)
    iris = "#61ad81"
    nose_colour = "#ae5656"
    nose_size = (.103,.074,.069)
    pupil = .511
    eye_dx, eye_r = .442, .196
    foot_dx = .427

    def trim(self):
        S = self.S
        for sx in (-1, 1):
            self.body.append(S.petal("ear", (sx * 0.758, 0, 2.936), (0.36, 0.27, 0.61), sx * 15, S.clay()))
            self.body.append(S.petal("earin", (sx * 0.765, -0.241, 2.984), (0.24, 0.12, 0.418),
                                     sx * 15, S.clay("accent")))
        self.whiskers(1.5)
        self.flecks([(.52,2.05,.025),(.626,2.004,.021),(.568,1.971,.019)])
        self.body.append(S.tube("tail", [(0.75, 0.39, 0.56), (1.65, 0.28, 0.19), (1.93, 0.24, 0.69),
                                          (1.76, 0.18, 1.41), (1.54, 0.18, 1.15)], 0.16, S.clay(), (1,1,1,1,.69)))
        self.body.append(S.petal("tailtip", (1.518, .177, 1.105), (.145,.145,.207),
                                 208, S.clay("accent"), .32))


class Zibbit(Creature):
    """A star frog: wide flat head, bulging eyes on top, a huge grin. Moist
    smooth skin, no coat, and nostrils rather than a nose."""
    body_c = (0, 0, 1.78); body_r = (1.165, .972, .684)
    chest, haunch, leg = .85, 1.13, .181
    pupil = .493
    iris = "#e0a83a"; skin_rough = 0.79; fur = {}; nose = False
    eye_dx, eye_z, eye_r = .651, 2.259, .253
    mouth_z, mouth_w = 1.616, .663
    foot_dx, foot_y, foot_r, foot_scale = .612, -.717, .32, (1.05, 1.24, .41)

    def neck(self): return (1.12, .86, .92)

    def make_feet(self):
        S=self.S
        for side in (-1,1):
            def part(o):
                self.body.append(o)
                self.feet_objs.append((o,side))
            part(S.sphere("foot",(side*self.foot_dx,-.72,.106),1,S.clay(),scale=(.227,.30,.101)))
            for i in (-1,0,1):
                x=side*self.foot_dx + i*.29
                y=-1.31+.09*abs(i)
                part(S.tube("finger",[(side*self.foot_dx+.115*i,-.802,.11),
                     (x-.065*i,y+.176,.079),(x,y,.044)],.084,S.clay(),(1,.72,.42)))
                part(S.sphere("pad",(x,y,.049),1,S.clay("accent"),scale=(.088,.106,.045)))

    def eyes(self):
        """Eyes that sit ON TOP of the flat head, like a frog's, with the
        pupils on the side of each eyeball that faces the camera."""
        S = self.S
        mode = {"blink": "closed", "sleep": "sleepy", "happy": "happy", "happywalk": "happy", "happystep": "happy"}.get(self.frame, "open")
        EY = -0.66
        for sx in (-1, 1):
            x, z, r = sx * self.eye_dx, self.eye_z, self.eye_r
            self.face_objs.append(S.sphere("socket", (x, EY + 0.22, z), r * 1.31, S.clay()))
            if mode == "open":
                self.open_eye(x, EY, z, r)
            else:
                k = S.mat("lid", COL["pupil"], "eye", rough=0.35)
                pts = []
                for i in range(7):
                    a = math.pi * (1 - i / 6.0)
                    px = x + math.cos(a) * r * 0.8
                    pz = z + r * 0.2 + (math.sin(a) * r * (0.6 if mode == "happy" else 0.2) - (0.1 * r if mode != "happy" else 0.05 * r))
                    dy = math.sqrt(max(0.0, r * r - (px - x) ** 2 - (pz - z) ** 2))
                    pts.append((px, EY - dy - 0.091, pz))
                self.face_objs.append(S.tube("lid", pts, 0.05, k))

    def trim(self):
        S = self.S
        for side in (-1, 1):
            self.body.append(S.sphere("nostril", (side * 0.14, self.front(0.14, 1.89), 1.89), 0.049,
                                      S.fixed("nostril", "#523340"), scale=(0.75, 1, 1)))
            for i in range(3):
                x, z = side * (0.82 + .115 * i), 1.76 - i * 0.091
                self.body.append(S.sphere("spot", (x, self.front(x, z), z), 0.091 - 0.015 * i, S.clay("accent")))
        self.body.append(S.star("star", (0, -0.15, 2.72), 0.42, 0.18, 0.16, S.clay("accent")))

    def eye_anchor(self):
        return [(sx * self.eye_dx, -0.66, self.eye_z, self.eye_r) for sx in (-1, 1)]

    def head_top(self):
        return (0, 0.05, 2.69)


class Glimmr(Creature):
    """A wisp of a sprite that hums when happy. No feet: it floats."""
    body_c = (0, 0, 2.34)
    body_r = (.897, .815, .93)
    iris = "#8175de"
    pupil = .469
    eye_dx, eye_z, eye_r = .398, 2.35, .18
    mouth_z, mouth_w = 2.051, .187
    nose = False
    feet = False

    def torso(self):
        S = self.S
        self.body.append(S.petal("chest", (0,.01,1.46), (.642,.653,.833), 0, S.clay(), -.23))
        self.body.append(S.petal("bib", (0,-.468,1.379), (.445,.236,.587), 0, S.clay("accent"), -.22))
        self.body.append(S.tube("trail", [(0,0,1.37),(-.23,0,.73),(.11,0,.29),(1.08,0,.68)],
                                .573, S.clay(), (1,.92,.36,.016)))
        for side in (-1,1):
            self.body.append(S.petal("paw", (side*.601,-.36,1.33), (.153,.192,.43),
                                     side*52, S.clay(), -.36))

    def trim(self):
        S = self.S
        tuft = S.clay("accent")
        self.flecks([(.54,2.102,.051),(.613,2.185,.03),(.654,2.096,.04)])
        self.body.append(S.sphere("tuft", (0.05, 0, 3.25), 0.3, tuft, scale=(0.55, 0.55, 0.95), rot=(0, math.radians(18), 0)))
        self.body.append(S.sphere("tuft2", (0.38, 0, 3.4), 0.2, tuft, scale=(0.55, 0.55, 0.8), rot=(0, math.radians(40), 0)))
        for sx in (-1, 1):
            for i in range(3):
                self.body.append(S.petal("wing", (sx * 1.151, 0.14 - 0.1 * i, 2.35 - 0.36 * i),
                                         (0.229, 0.142, 0.63 - i * 0.116), sx * (35 + 36 * i), tuft, 0.47))
            self.body.append(S.star("sparkle", (sx * 1.249, -0.07, 2.37), 0.176, 0.055, 0.07,
                                    S.fixed("sparkle", "#ffda77", emit=0.8), points=4))

    def neck(self):
        return (1.43, .73, .82)

    def head_top(self):
        # the tallest head in the valley: hats sit a little deeper so the
        # wizard's point still fits in the tile
        return (0, 0, 3.1)


SPECIES = {"blorb": Blorb, "snorbit": Snorbit, "flarn": Flarn, "twiggle": Twiggle,
           "puddlepop": Puddlepop, "zibbit": Zibbit, "glimmr": Glimmr}


# ===========================================================================
#  The wardrobe — built ON a creature, at its own head, eyes and neck
# ===========================================================================
def wear_head(S, c, kind):
    hx, hy, hz = c.head_top()
    base = hz - 0.22                         # sunk a little into the head
    P = []
    gold = S.fixed("gold", "#ffd863", rough=0.3, metallic=0.8)
    if kind == "tiara":
        P.append(S.torus("band", (hx, hy, base + 0.05), 0.72, 0.07, gold, rot=(math.radians(8), 0, 0)))
        P.append(S.tube("filigree", [(hx + x, hy - 0.69, base + z) for x, z in
                                      [(-0.49, 0.44), (-0.29, 0.18), (0, 0.56), (0.29, 0.18), (0.49, 0.44)]],
                        0.036, gold))
        for x in (-0.42, 0, 0.42):
            P.append(S.cone("pt", (hx + x, hy - 0.62, base + 0.35), 0.1, 0.42, gold, rot=(math.radians(-8), 0, 0)))
        P.append(S.sphere("gem", (hx, hy - 0.72, base + 0.32), 0.08, S.fixed("gem", "#ff8fd0", rough=0.15)))
    elif kind == "crown":
        P.append(S.cylinder("band", (hx, hy, base + 0.22), 0.72, 0.36, gold))
        for z in (0.065, 0.39):
            P.append(S.torus("trim", (hx, hy, base + z), 0.723, 0.038, gold))
        for i in range(6):
            a = i / 6.0 * math.tau + math.pi / 2
            P.append(S.sphere("finial", (hx + math.cos(a) * 0.66, hy + math.sin(a) * 0.66, base + 0.85), 0.067, gold))
            P.append(S.cone("pt", (hx + math.cos(a) * 0.66, hy + math.sin(a) * 0.66, base + 0.6), 0.14, 0.5, gold))
        for i, colr in enumerate(("#ff5d6c", "#6fdc8c", "#57c4ff")):
            a = math.pi * (0.25 + 0.25 * i) + math.pi        # across the front
            P.append(S.sphere("gem", (hx + math.cos(a) * 0.74, hy + math.sin(a) * 0.74, base + 0.22), 0.09,
                              S.fixed("gem" + colr, colr, rough=0.15)))
    elif kind == "partyhat":
        stripe = S.fixed("p1", "#ffd863", rough=0.5)
        P.append(S.cone("hat", (hx, hy, base + 0.65), 0.62, 1.3, S.fixed("p2", "#ff5d8f", rough=0.5)))
        for z in (0.28, 0.78):
            r = 0.62 * (1 - z / 1.3)
            P.append(S.cone("stripe", (hx, hy, base + z), r + 0.052, 0.16, stripe, r2=r - 0.025))
        P.append(S.sphere("pom", (hx, hy, base + 1.35), 0.16, stripe))
    elif kind == "bow":
        pink, dark = S.fixed("bp", "#ff6ec7", rough=0.5), S.fixed("bd", "#e560ae", rough=0.5)
        bx = hx + 0.55
        for sx in (-1, 1):
            P.append(S.sphere("loop", (bx + sx * 0.36, hy - 0.1, base + 0.28), 0.34, pink, scale=(1, 0.55, 0.75)))
        P.append(S.sphere("knot", (bx, hy - 0.2, base + 0.26), 0.16, dark, scale=(1, 0.7, 1)))
    elif kind == "flowercrown":
        green = S.fixed("g", "#3fb469", rough=0.6)
        P.append(S.torus("vine", (hx, hy, base + 0.1), 0.78, 0.07, green, rot=(math.radians(10), 0, 0)))
        for i in range(7):
            a = math.pi * (0.9 + 1.2 * i / 6.0)
            colr = "#ff8fd0" if i % 2 == 0 else "#ffd863"
            x, y, z = hx + math.cos(a) * 0.84, hy + math.sin(a) * 0.84, base + 0.2
            petal = S.fixed("petals", colr, rough=0.53, sheen=0.23)
            for j in range(5):
                b = math.tau * j / 5
                P.append(S.petal("petal", (x + 0.09 * math.sin(b), y, z + 0.09 * math.cos(b)),
                                 (0.066, 0.043, 0.102), math.degrees(b), petal, -0.4))
            P.append(S.sphere("heart", (x, y - 0.055, z), 0.065, gold))
    elif kind == "beanie":
        blue, white = S.fixed("bb", "#57c4ff", rough=0.75), S.fixed("bw", "#ffffff", rough=0.8)
        P.append(S.sphere("cap", (hx, hy, base + 0.05), 0.92, blue, scale=(1, 1, 0.8)))
        P.append(S.torus("brim", (hx, hy, base + 0.02), 0.86, 0.14, white))
        P.append(S.sphere("pom", (hx, hy, base + 0.86), 0.2, white))
        for i in range(9):
            a = math.pi * (1 + i / 8)
            P.append(S.tube("rib", [(hx + 0.94 * math.cos(a) * math.cos(b), hy + 0.94 * math.sin(a) * math.cos(b),
                                     base + 0.05 + 0.756 * math.sin(b)) for b in [j * 0.16 for j in range(10)]],
                            0.019, blue))
    elif kind == "chef":
        white = S.fixed("cw", "#ffffff", rough=0.8)
        P.append(S.cylinder("band", (hx, hy, base + 0.15), 0.8, 0.3, S.fixed("cb", "#dfe3f0", rough=0.8)))
        P.append(S.sphere("puff", (hx, hy, base + 0.72), 0.95, white, scale=(1, 1, 0.62)))
        for sx in (-1, 1):
            P.append(S.sphere("puff2", (hx + sx * 0.45, hy, base + 0.82), 0.55, white))
    elif kind == "helmet":
        yel = S.fixed("hy", "#ffd166", rough=0.35)
        P.append(S.sphere("dome", (hx, hy, base), 0.95, yel, scale=(1, 1, 0.72)))
        P.append(S.torus("rim", (hx, hy, base + 0.02), 0.9, 0.08, S.fixed("hr", "#d9a300", rough=0.4)))
        P.append(S.torus("bezel", (hx, hy - 0.93, base + 0.32), 0.185, 0.041, S.fixed("steel", "#423356", metallic=0.4),
                         rot=(math.radians(90), 0, 0)))
        P.append(S.cylinder("lamp", (hx, hy - 0.85, base + 0.32), 0.17, 0.2, S.fixed("lamp", "#ffffff", rough=0.2, emit=1.2),
                            rot=(math.radians(90), 0, 0)))
    elif kind == "cowboy":
        tan, dark = S.fixed("ct", "#c99a6b", rough=0.75), S.fixed("cd", "#7a4a1f", rough=0.7)
        P.append(S.cylinder("brim", (hx, hy, base + 0.02), 1.35, 0.07, tan, scale=(1, 0.85, 1)))
        P.append(S.sphere("crown", (hx, hy, base + 0.3), 0.72, tan, scale=(1, 0.9, 0.8)))
        P.append(S.torus("band", (hx, hy, base + 0.12), 0.7, 0.06, dark))
    elif kind == "tophat":
        black = S.fixed("tk", "#2b2440", rough=0.45)
        P.append(S.cylinder("brim", (hx, hy, base + 0.02), 1.05, 0.07, black))
        P.append(S.cylinder("top", (hx, hy, base + 0.55), 0.68, 1.05, black))
        P.append(S.cylinder("band", (hx, hy, base + 0.2), 0.7, 0.2, S.fixed("tr", "#ff5d6c", rough=0.5)))
    elif kind == "bunnyears":
        white, pink = S.fixed("bw", "#ffffff", rough=0.7), S.fixed("bp", "#ffb3d9", rough=0.6)
        P.append(S.torus("band", (hx, hy, base + 0.05), 0.75, 0.05, S.fixed("bo", "#7a5a6a", rough=0.6),
                         rot=(math.radians(8), 0, 0)))
        for sx in (-1, 1):
            rot = (0, sx * math.radians(14), 0)
            P.append(S.sphere("ear", (hx + sx * 0.5, hy, base + 0.7), 0.24, white, scale=(1, 0.7, 2.6), rot=rot))
            P.append(S.sphere("earin", (hx + sx * 0.5, hy - 0.12, base + 0.7), 0.24, pink, scale=(0.5, 0.5, 2.0), rot=rot))
    elif kind == "pirate":
        black = S.fixed("pk", "#2b2440", rough=0.55)
        P.append(S.sphere("hat", (hx, hy, base + 0.1), 1.05, black, scale=(1.25, 0.85, 0.42)))
        P.append(S.sphere("crown", (hx, hy, base + 0.35), 0.62, black, scale=(1.1, 0.85, 0.55)))
        P.append(S.sphere("skull", (hx, hy - 0.78, base + 0.38), 0.15, S.fixed("pw", "#ffffff", rough=0.5), scale=(1, 0.5, 1)))
        for side in (-1, 1):
            P.append(S.sphere("socket", (hx + side * 0.066, hy - 0.842, base + 0.396), 0.039, black))
            P.append(S.tube("crossbones", [(hx - 0.29, hy - 0.86, base + 0.27 - side * 0.08),
                                           (hx + 0.29, hy - 0.86, base + 0.27 + side * 0.08)], 0.024,
                            S.fixed("bone", "#f5eefa")))
    elif kind == "wizard":
        purple = S.fixed("wp", "#5b3fa8", rough=0.6)
        P.append(S.cylinder("brim", (hx, hy, base + 0.02), 1.15, 0.08, purple))
        P.append(S.cone("cone", (hx, hy, base + 0.72), 0.72, 1.45, purple, rot=(0, math.radians(-14), 0)))
        P.append(S.star("star", (hx - 0.25, hy - 0.6, base + 0.72), 0.17, 0.07, 0.06, S.fixed("ws", "#ffd863", rough=0.3, emit=0.4)))
    elif kind == "princess":
        pink, ice = S.fixed("tp", "#ff8fd0", rough=0.3, metallic=0.4), S.fixed("ti", "#9bf6ff", rough=0.1)
        P.append(S.torus("band", (hx, hy, base + 0.05), 0.74, 0.07, pink, rot=(math.radians(8), 0, 0)))
        for i, x in enumerate((-0.5, 0, 0.5)):
            h = 0.55 if i == 1 else 0.38
            P.append(S.cone("pt", (hx + x, hy - 0.6, base + 0.1 + h / 2), 0.1, h, pink, rot=(math.radians(-8), 0, 0)))
            P.append(S.sphere("gem", (hx + x, hy - 0.66, base + 0.08), 0.09, ice))
    elif kind == "halo":
        P.append(S.torus("halo", (hx, hy + 0.1, hz + 0.45), 0.62, 0.07,
                         S.fixed("hg", "#ffe27a", rough=0.25, metallic=0.6, emit=0.5), rot=(math.radians(12), 0, 0)))
    elif kind == "starcrown":
        P.append(S.cylinder("band", (hx, hy, base + 0.16), 0.72, 0.26, gold))
        for i, a in enumerate((math.pi * 1.2, math.pi * 1.5, math.pi * 1.8)):
            P.append(S.star("st", (hx + math.cos(a) * 0.7, hy + math.sin(a) * 0.7, base + 0.5), 0.22, 0.1, 0.08,
                            S.fixed("ss", "#ffe27a", rough=0.25, emit=0.6), rot=(0, 0, a - math.pi * 1.5)))
    elif kind == "santahat":
        red, white = S.fixed("sr", "#e8384f", rough=0.7), S.fixed("sw", "#ffffff", rough=0.85)
        P.append(S.torus("brim", (hx, hy, base + 0.05), 0.85, 0.18, white))
        P.append(S.cone("cone", (hx, hy, base + 0.62), 0.82, 1.15, red, rot=(0, math.radians(-25), 0)))
        P.append(S.sphere("pom", (hx - 0.47, hy, base + 1.02), 0.2, white))
    elif kind == "pumpkinhat":
        orange = S.fixed("po", "#ff8c1a", rough=0.6)
        for i in range(6):
            a = i / 6.0 * math.tau
            P.append(S.sphere("seg", (hx + math.cos(a) * 0.3, hy + math.sin(a) * 0.3, base + 0.28), 0.62, orange,
                              scale=(1, 1, 0.8)))
        P.append(S.cylinder("stem", (hx, hy, base + 0.85), 0.1, 0.32, S.fixed("pg", "#3fb469", rough=0.7),
                            rot=(0, math.radians(15), 0)))
    return P


def wear_face(S, c, style, colour, lens=None):
    P = []
    m = S.fixed("frame", colour, rough=0.35, metallic=0.2)
    eyes = c.eye_anchor()
    inner = []
    for (x, y, z, r) in eyes:
        R = r * 1.36
        # The nested eyes stand proud of the cheeks. Bring the entire
        # frame forward so the holdout never punches through a lens.
        y -= .132
        z += .054
        P.append(S.torus("lens", (x, y - 0.14, z), R, 0.045, m, rot=(math.radians(90), 0, 0)))
        if style == "shades":
            P.append(S.cylinder("dark", (x, y - 0.12, z), R, 0.03, S.fixed("lens", lens, rough=0.15),
                                rot=(math.radians(90), 0, 0)))
        if style == "heart":
            side = 1 if x > 0 else -1
            for dx in (-0.052, 0.052):
                P.append(S.petal("heart", (x + side * R * 0.88 + dx, y - 0.17, z + R * 0.67),
                                 (0.075, 0.055, 0.14), 180 + (31 if dx > 0 else -31), m, 0.54))
        if style == "star":
            P.append(S.star("st", (x + (R + 0.05) * (1 if x > 0 else -1), y - 0.18, z + R * 0.75), 0.13, 0.06, 0.05, m))
        inner.append((x - (R + 0.02) * (1 if x > 0 else -1), y - 0.14, z))
        # an arm back to the side of the head
        side = 1 if x > 0 else -1
        P.append(S.tube("arm", [(x + side * R, y - 0.14, z), (x + side * (R + 0.195), y + 0.35, z + 0.02),
                                (side * (c.body_r[0] * 0.98), c.body_c[1] + 0.1, z + 0.05)], 0.035, m))
    P.append(S.tube("bridge", [inner[0], ((inner[0][0] + inner[1][0]) / 2, inner[0][1] - 0.02, inner[0][2] + 0.03), inner[1]], 0.04, m))
    return P


def wear_neck(S, c, style, colour, dark):
    P = []
    z, rx, ry = c.neck()
    cx, cy = c.body_c[0], c.body_c[1]
    if style == "scarf":
        m, d = S.fixed("sc", colour, rough=0.94), S.fixed("sd", dark, rough=0.97)
        P.append(S.torus("wrap", (cx, cy, z), (rx + ry) / 2 + 0.02, 0.17, m, scale=(rx / ((rx + ry) / 2), ry / ((rx + ry) / 2), 1)))
        P.append(S.torus("wrap2", (cx, cy, z - 0.2), (rx + ry) / 2 + 0.06, 0.14, d, scale=(rx / ((rx + ry) / 2), ry / ((rx + ry) / 2), 1)))
        # a tail hanging down the left front
        x0 = cx - rx * 0.40
        P.append(S.tube("tail", [(x0, c.front(x0, z) - 0.1, z - 0.05), (x0 - 0.05, min(-1.03, c.front(x0, z - 0.4) - 0.24), z - 0.45),
                                 (x0 + 0.05, min(-1.04, c.front(x0, z - 0.8) - 0.26), z - 0.85)], 0.13, m))
        ty = min(-1.04, c.front(x0, z - 0.8) - 0.26)
        for i in range(-2, 3):
            P.append(S.tube("fringe", [(x0 + 0.05 + i * 0.048, ty, z - 0.825),
                                       (x0 + 0.1 + i * 0.068, ty - 0.047, z - 1.02 + abs(i) * 0.017)], 0.029, d))
    elif style == "bowtie":
        m, d = S.fixed("bt", colour, rough=0.5), S.fixed("bd", dark, rough=0.5)
        y = c.front(cx, z) - 0.21
        for sx in (-1, 1):
            for i in (-1, 1):
                P.append(S.petal("fold", (cx + sx * 0.28, y, z + i * 0.073),
                                 (0.135, 0.098, 0.287), sx * (90 - i * 17), m, -0.6))
        P.append(S.sphere("knot", (cx, y - 0.04, z), 0.13, d, scale=(1, 0.7, 1.1)))
    elif style == "pearls":
        m = S.fixed("pearl", colour, rough=0.15, spec=0.8)
        n = 15
        for i in range(n):
            a = math.pi + math.pi * i / (n - 1)          # the front half
            x, y = cx + math.cos(a) * (rx + 0.05), cy + math.sin(a) * (ry + 0.05)
            P.append(S.sphere("pearl", (x, y, z - 0.05 + 0.12 * abs(math.cos(a))), 0.085, m))
    elif style == "medal":
        rib = S.fixed("rib", dark, rough=0.7)
        P.append(S.torus("ribbon", (cx, cy, z), (rx + ry) / 2 + 0.02, 0.05, rib, scale=(rx / ((rx + ry) / 2), ry / ((rx + ry) / 2), 1)))
        y = c.front(cx, z - 0.45) - 0.31
        for side in (-1, 1):
            P.append(S.tube("pendant", [(cx + side * 0.35, cy - ry, z), (cx, y, z - 0.35)], 0.052, rib))
        P.append(S.torus("rim", (cx, y - 0.024, z - 0.45), 0.23, 0.022, S.fixed("bright", "#ffe790"),
                         rot=(math.radians(90), 0, 0)))
        P.append(S.cylinder("disc", (cx, y, z - 0.45), 0.24, 0.06, S.fixed("md", colour, rough=0.25, metallic=0.8),
                            rot=(math.radians(90), 0, 0)))
        P.append(S.star("st", (cx, y - 0.05, z - 0.45), 0.13, 0.06, 0.03, S.fixed("ms", "#fff3c4", rough=0.3, emit=0.3)))
    return P


# id -> builder; kept in step with WEAR in games/craepets/pets.js
WEAR = {
    "tiara": lambda S, c: wear_head(S, c, "tiara"),
    "crown": lambda S, c: wear_head(S, c, "crown"),
    "partyhat": lambda S, c: wear_head(S, c, "partyhat"),
    "bow": lambda S, c: wear_head(S, c, "bow"),
    "flowercrown": lambda S, c: wear_head(S, c, "flowercrown"),
    "beanie": lambda S, c: wear_head(S, c, "beanie"),
    "chef": lambda S, c: wear_head(S, c, "chef"),
    "helmet": lambda S, c: wear_head(S, c, "helmet"),
    "cowboy": lambda S, c: wear_head(S, c, "cowboy"),
    "tophat": lambda S, c: wear_head(S, c, "tophat"),
    "bunnyears": lambda S, c: wear_head(S, c, "bunnyears"),
    "pirate": lambda S, c: wear_head(S, c, "pirate"),
    "wizard": lambda S, c: wear_head(S, c, "wizard"),
    "princess": lambda S, c: wear_head(S, c, "princess"),
    "halo": lambda S, c: wear_head(S, c, "halo"),
    "starcrown": lambda S, c: wear_head(S, c, "starcrown"),
    "santahat": lambda S, c: wear_head(S, c, "santahat"),
    "pumpkinhat": lambda S, c: wear_head(S, c, "pumpkinhat"),
    "glasses": lambda S, c: wear_face(S, c, "round", "#2b2440"),
    "sunglasses": lambda S, c: wear_face(S, c, "shades", "#111018", "#241f36"),
    "heartglasses": lambda S, c: wear_face(S, c, "heart", "#ff5d8f"),
    "starglasses": lambda S, c: wear_face(S, c, "star", "#ffd166"),
    "scarf": lambda S, c: wear_neck(S, c, "scarf", "#ff5d6c", "#b8323f"),
    "bluescarf": lambda S, c: wear_neck(S, c, "scarf", "#57c4ff", "#2f9fe0"),
    "bowtie": lambda S, c: wear_neck(S, c, "bowtie", "#8a5cff", "#5b3fa8"),
    "pearls": lambda S, c: wear_neck(S, c, "pearls", "#fff6f0", "#c9c0d6"),
    "medal": lambda S, c: wear_neck(S, c, "medal", "#ffd166", "#ff5d6c"),
}


# ===========================================================================
#  The egg and the petpets
# ===========================================================================
def build_egg(S, crack):
    c, rad = (0, 0, 1.75), (1.32, 1.28, 1.72)
    objs = [S.sphere("egg", c, 1.0, S.clay("body"), scale=rad)]
    spots = [(-0.55, 2.4, 0.2), (0.6, 2.1, 0.25), (-0.15, 1.35, 0.28), (0.75, 1.1, 0.18), (-0.8, 1.6, 0.16), (0.1, 2.9, 0.15)]
    for (x, z, r) in spots:
        y = ell_front_y(c, rad, x, z)
        objs.append(S.sphere("spot", (x, y + r * 0.35, z), r, S.clay("accent"), scale=(1, 0.6, 1)))
    # A constellation of pinpoints follows the large markings.
    for x, z, size in [(0.62, 2.62, 0.062), (0.44, 2.75, 0.05), (-0.64, 2.01, 0.096),
                       (-0.66, 0.98, 0.087), (0.87, 1.64, 0.067), (0.40, 0.79, 0.075)]:
        objs.append(S.sphere("speckle", (x, ell_front_y(c, rad, x, z), z), size, S.clay("accent")))
    if crack:
        dark = S.fixed("crack", "#3a2036", rough=0.6)
        zig = [(-0.05, 2.75), (0.18, 2.5), (-0.1, 2.25), (0.22, 2.0), (0.0, 1.7)]
        if crack >= 2: zig = [(-0.35, 3.0)] + zig + [(0.35, 1.45), (0.1, 1.2)]
        pts = [(x, ell_front_y(c, rad, x, z) - 0.02, z) for (x, z) in zig]
        objs.append(S.tube("crack", pts, 0.05 if crack >= 2 else 0.035, dark))
        if crack >= 2:
            light = S.fixed("gap", "#ffffff", rough=0.4, emit=0.8)
            for (x, z) in ((0.05, 2.38), (0.05, 1.85)):
                objs.append(S.sphere("gap", (x, ell_front_y(c, rad, x, z) - 0.03, z), 0.07, light, scale=(1, 0.5, 1.4)))
    S.body_objs = objs
    return objs


def build_petpet(S, pid):
    """Each petpet in its own colours, standing in an 8 x 8 cell frame."""
    def clay(hexcol, **kw): return S.fixed("pp-" + hexcol, hexcol, rough=0.8, spec=0.2, sss=0.3, sheen=0.3, sheen_rough=0.6, **kw)
    def coat(obj, hexcol, length, **kw):
        # a petpet is a quarter the size of a creature, so its coat is
        # finer and shorter in proportion (the same 80 px per unit)
        kw.setdefault("radius", 0.004); kw.setdefault("density", 320)
        S.fur(obj, S.fur_mat("fixed", srgb(hexcol)), length, **kw)
    eyeW = S.eye_white("fixed")
    eyeK = S.eye_pupil("fixed")
    glint = S.eye_glint("fixed")
    def face(c, rad, dx, z, r=0.1):
        for sx in (-1, 1):
            x = c[0] + sx * dx
            y = ell_front_y(c, rad, x, z)
            S.sphere("eye", (x, y + 0.01, z), r, eyeW, scale=(1, 0.5, 1.1))
            S.sphere("pupil", (x, y - r * 0.5, z + 0.01), r * 0.745, eyeK, scale=(1, 0.5, 1.1))
            S.sphere("glint", (x - 0.23 * r, y - 0.875 * r, z + 0.41 * r), 0.196 * r, glint)
    if pid == "duckling":
        yel, orange = clay("#ffe066"), clay("#ff9f45")
        coat(S.sphere("body", (0, 0, 0.55), 0.55, yel, scale=(1, 1.1, 0.95)), "#ffe066", 0.14)
        coat(S.sphere("head", (0, -0.15, 1.25), 0.42, yel), "#ffe066", 0.08)
        face((0, -0.15, 1.25), (0.42, 0.42, 0.42), 0.17, 1.32, 0.09)
        S.sphere("bill", (0, -0.625, 1.164), 0.148, orange, scale=(1.17, 1.05, 0.47))
        S.sphere("bill", (0, -0.59, 1.092), 0.139, clay("#ed8439"), scale=(1.08, 1, 0.32))
        for sx in (-1, 1):
            S.petal("wing", (sx * 0.48, -0.165, 0.63), (0.17, 0.19, 0.315), sx * 14, yel)
            S.petal("foot", (sx * 0.23, -0.415, 0.099), (0.182, 0.232, 0.088), 0, orange, 0.1)
    elif pid == "snail":
        tan, pink = clay("#c99a6b"), clay("#ff8fd0")
        S.sphere("foot", (0.1, 0, 0.22), 0.55, tan, scale=(1.3, 0.7, 0.4))
        S.sphere("head", (-0.55, -0.1, 0.55), 0.3, tan)
        S.sphere("shell", (0.3, 0, 0.75), 0.55, pink, scale=(1, 0.8, 1))
        spiral = []
        for i in range(55):
            a, r = i * 0.20, 0.026 + i * 0.0083
            spiral.append((0.3 + r * math.cos(a), -0.44 * math.sqrt(1 - (r / 0.55)**2), 0.75 + r * math.sin(a)))
        S.tube("swirl", spiral, 0.046, clay("#de5592"))
        S.tube("smile", [(-0.71, -0.36, 0.59), (-0.56, -0.44, 0.48), (-0.42, -0.39, 0.59)], 0.019, eyeK)
        for sx in (-1, 1):
            S.tube("stalk", [(-0.6 + sx * 0.12, -0.1, 0.7), (-0.7 + sx * 0.2, -0.15, 1.15)], 0.04, tan)
            S.sphere("eye", (-0.7 + sx * 0.2, -0.15, 1.18), 0.09, eyeW)
            S.sphere("pupil", (-0.7 + sx * 0.2, -0.22, 1.18), 0.05, eyeK)
    elif pid == "blobbin":
        g = S.fixed("jelly", "#6fdc8c", rough=0.27, coat=0.46, sss=0.28)
        for side in (-1, 1):
            S.sphere("puddle", (0.45 * side, -0.13, 0.174), 0.375, g, scale=(1, 1, 0.45))
        S.sphere("body", (0, 0, 0.72), 0.72, g, scale=(1, 0.95, 1))
        face((0, 0, 0.72), (0.72, 0.68, 0.72), 0.28, 0.9, 0.12)
        S.tube("smile", [(-0.2, ell_front_y((0, 0, 0.72), (0.72, 0.68, 0.72), -0.2, 0.5) - 0.02, 0.5),
                         (0, ell_front_y((0, 0, 0.72), (0.72, 0.68, 0.72), 0, 0.42) - 0.02, 0.42),
                         (0.2, ell_front_y((0, 0, 0.72), (0.72, 0.68, 0.72), 0.2, 0.5) - 0.02, 0.5)], 0.03, eyeK)
    elif pid == "moth":
        purple, gold = clay("#a97dff"), clay("#ffd863")
        coat(S.sphere("body", (0, 0, 0.75), 0.22, clay("#8a5cff"), scale=(1, 1, 2.2)), "#8a5cff", 0.09)
        for sx in (-1, 1):
            S.petal("wing", (sx * 0.53, 0.05, 1.05), (0.37, 0.096, 0.52), sx * 49, purple, 0.26)
            S.sphere("spot", (sx * 0.45, -0.018, 0.46), 0.119, clay("#ffd1f4"), scale=(1, 0.33, 1))
            S.sphere("club", (sx * 0.3, -0.1, 1.55), 0.064, gold)
            S.sphere("wing2", (sx * 0.45, 0.05, 0.45), 0.34, purple, scale=(1, 0.2, 0.75))
            S.sphere("dot", (sx * 0.55, -0.06, 1.05), 0.16, gold, scale=(1, 0.3, 1))
            S.tube("ant", [(sx * 0.08, 0, 1.2), (sx * 0.3, -0.1, 1.55)], 0.025, eyeK)
        face((0, 0, 1.0), (0.22, 0.22, 0.4), 0.09, 1.1, 0.06)
    elif pid == "kit":
        fur, cream = clay("#f4b16f"), clay("#ffd7db")
        coat(S.sphere("body", (0, 0.1, 0.49), 0.5, fur, scale=(.86, 1.17, 0.958)), "#f4b16f", 0.14)
        coat(S.sphere("head", (0, -0.25, 1.1), 0.45, fur), "#f4b16f", 0.07)
        for sx in (-1, 1):
            S.petal("ear", (sx * 0.28, -0.21, 1.51), (0.143, 0.12, 0.22), sx * 17, fur)
            S.petal("earin", (sx * 0.28, -0.302, 1.52), (0.079, 0.054, 0.131), sx * 17, cream)
            S.petal("leg",(sx*.232,-.383,.388),(.117,.131,.309),sx*4,fur,-.24)
            S.sphere("paw", (sx * 0.238, -0.472, 0.117), 0.137, cream,scale=(1,1.21,.84))
            for i in range(3):
                S.tube("whisker",[(sx*.095,-.695,1.013-i*.031),(sx*.322,-.73,1.036-i*.06),
                        (sx*.622,-.43,1.093-i*.104)],.009,eyeK,(.72,1,.1))
        face((0, -0.25, 1.1), (0.45, 0.45, 0.45), 0.18, 1.15, 0.09)
        S.sphere("muzzle", (0, -0.62, 0.98), 0.14, cream, scale=(1.3, 0.5, 0.8))
        S.petal("nose", (0, -0.727, 1.024), (0.065, 0.044, 0.043), 180, clay("#963e43"))
        S.tube("tail", [(0.14, 0.05, 0.26), (0.83, 0.27, 0.19), (0.945, 0.31, 0.83), (0.72, 0.28, 0.95)], 0.109, fur)
        S.sphere("tip", (0.72, 0.28, 0.95), 0.11, cream)
    elif pid == "hedge":
        brown, dark, cream = clay("#8a6a4a"), clay("#5a4030"), clay("#f4d3b0")
        coat(S.sphere("body", (0.1, 0, 0.6), 0.62, dark, scale=(1.05, 0.95, 0.85)), "#5a4030", 0.12)
        for i in range(14):
            a = math.pi * (0.1 + 0.8 * i / 13.0); r = 0.62
            S.cone("spike", (0.1 + math.cos(a) * r * 0.9, 0, 0.6 + math.sin(a) * r * 0.8), 0.07, 0.35, dark,
                   rot=(0, math.pi / 2 - a, 0))
        coat(S.sphere("face", (-0.45, -0.2, 0.5), 0.36, cream, scale=(1.2, 0.9, 0.85)), "#f4d3b0", 0.07)
        S.sphere("nose", (-0.832, -0.477, 0.535), 0.098, eyeK)
        for row in range(3):
            for col in range(5 - row):
                x = -0.023 + col * 0.149 + row * 0.058
                z = 0.85 - row * 0.156
                y = ell_front_y((0.1, 0, 0.6), (0.651, 0.589, 0.527), x, z)
                S.petal("quill", (x, y - 0.091, z), (0.061, 0.059, 0.136), 47, brown)
        S.sphere("eye", (-0.5, -0.5, 0.62), 0.081, eyeK)
        S.sphere("glint", (-0.521, -0.568, 0.661), 0.018, glint)
        S.sphere("ear", (-0.24, -0.38, 0.81), 0.11, brown)
        for x in (-0.34, 0.39):
            S.sphere("foot", (x, -0.407, 0.13), 0.173, cream, scale=(1, 1, 0.75))
    elif pid == "wisp":
        pale = clay("#dfe6ff", emit=0.25)
        S.metaball("body", [(0, 0, 1.0, 0.85), (0, 0, 0.55, 0.62), (0.15, 0, 0.25, 0.4), (-0.2, 0, 0.2, 0.35)], pale)
        for side in (-1, 1):
            S.petal("wing", (side * 0.52, 0.04, 0.81), (0.181, 0.135, 0.437), 53 * side, pale)
        face((0, 0, 1.0), (0.5, 0.5, 0.5), 0.22, 1.05, 0.1)
    elif pid == "starling":
        gold = clay("#ffe27a", emit=0.35)
        S.star("star", (0, 0, 0.85), 0.85, 0.42, 0.28, gold)
        S.tube("smile", [(-0.109, -0.15, 0.66), (0, -0.15, 0.55), (0.109, -0.15, 0.66)], 0.023, eyeK)
        for side in (-1, 1):
            S.sphere("blush", (side * 0.27, -0.15, 0.681), 0.05, clay("#ff9797"), scale=(1.32, 0.6, 0.85))
        face((0, -0.14, 0.75), (0.42, 0.01, 0.42), 0.18, 0.8, 0.09)
    S.body_objs = list(S.objs)


# ===========================================================================
#  Sheets and the manifest
# ===========================================================================
SHADOW = 0.55                 # how dark the floor shadow is kept in the sheets


def soften_shadow(lit_path, id_path):
    """The floor shadow is the only thing in a lit tile that the ID pass
    does not see (the floor is hidden there), so scale the alpha of those
    pixels: a toy-photo shadow, not a black pool. Returns a PIL image."""
    from PIL import Image
    im = Image.open(lit_path).convert("RGBA")
    if not id_path or not os.path.exists(id_path): return im
    idm = Image.open(id_path).convert("RGBA")
    from PIL import ImageChops
    w, h = im.size
    a = im.getchannel("A"); ma = idm.getchannel("A")
    # the shadow also fades out towards the sides and bottom of the tile, so
    # it never ends in a hard line where the tile does
    fade = Image.new("L", (w, h), 255); fp = fade.load()
    ex, ey = int(w * 0.16), int(h * 0.06)
    for y in range(h):
        fy = min(1.0, (h - 1 - y) / float(ey)) if y > h - 1 - ey else 1.0
        for x in range(w):
            fx = min(1.0, x / float(ex), (w - 1 - x) / float(ex))
            f = fx * fy
            fp[x, y] = int(round(255 * f * f * (3 - 2 * f)))    # smoothstep
    # alpha' = alpha * (mask + (1 - mask) * SHADOW * fade)
    inv = ImageChops.invert(ma)
    sh = ImageChops.multiply(inv, fade).point(lambda v: int(round(v * SHADOW)))
    keep = ImageChops.add(ma, sh)
    im.putalpha(ImageChops.multiply(a, keep))
    return im


QUALITY = 92                  # WebP quality for the lit tiles (the masks are lossless)


def pack_sheet(tiles, tile_w, tile_h, cols, out_base, ids=None):
    """Paste rendered tile PNGs into sheets; returns {name: [col,row]}.
    The lit tiles go to <out_base>.webp (lossy: fur is all fine detail and
    a PNG of it is four times the size for no visible gain) and the
    colour-ID masks, if any, to <out_base>-id.webp (lossless, so the tint
    reads exact classes). `ids` maps a tile name to its ID-pass PNG (used
    to soften the floor shadow); tiles named '<x>-id' find their own."""
    from PIL import Image
    ids = dict(ids or {})
    paths = dict(tiles)
    where = {}
    groups = [("", [t for t in tiles if not t[0].endswith("-id")]),
              ("-id", [t for t in tiles if t[0].endswith("-id")])]
    for suffix, group in groups:
        if not group: continue
        rows = (len(group) + cols - 1) // cols
        sheet = Image.new("RGBA", (cols * tile_w, rows * tile_h), (0, 0, 0, 0))
        for i, (name, path) in enumerate(group):
            if name.endswith("-id") or name.startswith("wear-"):
                im = Image.open(path).convert("RGBA")
            else:
                im = soften_shadow(path, ids.get(name) or paths.get(name + "-id"))
            c, r = i % cols, i // cols
            sheet.paste(im, (c * tile_w, r * tile_h))
            where[name] = [c, r]
        if suffix:
            sheet.save(out_base + suffix + ".webp", "WEBP", lossless=True, method=6)
        else:
            sheet.save(out_base + ".webp", "WEBP", quality=QUALITY, method=6)
    return where


def clay_ref(tiles):
    """The linear light of fully lit clay in these tiles: the 95th
    percentile of luminance over every body/accent pixel. The browser tint
    paints the palette colour at exactly this brightness and shades down
    from it, so a coat that renders darker than smooth skin (fur shades
    itself) still comes out the colour the player picked. Written into
    the manifest per sheet."""
    from PIL import Image
    lum = []
    for name, path in tiles:
        if name.endswith("-id") or name.startswith("wear-"): continue
        idp = dict(tiles).get(name + "-id")
        if not idp or not os.path.exists(idp): continue
        im = Image.open(path).convert("RGB").load(); idm = Image.open(idp).convert("RGBA").load()
        w, h = Image.open(path).size
        for y in range(h):
            for x in range(w):
                r, g, b, a = idm[x, y]
                if a < 250 or r + g < 200: continue
                R, G, B = im[x, y]
                lum.append(0.2126 * _LIN[R] + 0.7152 * _LIN[G] + 0.0722 * _LIN[B])
    if not lum: return None
    lum.sort()
    return round(lum[int(len(lum) * 0.95)], 3)


def _lin1(v):
    c = v / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


_LIN = [_lin1(i) for i in range(256)]


def script_hash():
    """A short hash of this very file: every sheet records the script that
    rendered it, so a change to a shape here is enough to make the sheet
    stale (and the workflow re-renders it) without --force."""
    with open(os.path.abspath(__file__), "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:12]


def sheet_entry(base, tile_wh, where, masks=True, ref=None):
    e = {"file": base + ".webp", "tile": list(tile_wh), "tiles": where, "src": script_hash()}
    if masks: e["idfile"] = base + "-id.webp"
    if ref: e["ref"] = ref
    return e


def portrait_info(tiles, species):
    """Read the silhouette and eye centres from the untinted ID passes.
    A single wardrobe layer follows the eyes in every walking pose."""
    from PIL import Image
    paths = dict(tiles)
    if "idle-id" not in paths: return {}

    def eye_centre(mask):
        x0, y0, x1, y1 = mask.getchannel("B").point(lambda b: 255 if b >= 192 else 0).getbbox()
        return [round((x0 + x1) / (2 * mask.width), 5), round((y0 + y1) / (2 * mask.height), 5)]

    with Image.open(paths["idle-id"]) as idle:
        top = idle.getchannel("A").getbbox()[1]
        info = {"portraitTop": max(0, top - CELL // 2)}
        info["poses"] = {}
        for frame, (angle, *_) in species.GAIT.items():
            if frame + "-id" not in paths: continue
            with Image.open(paths[frame + "-id"]) as mask:
                info["poses"][frame] = {"from": eye_centre(idle), "to": eye_centre(mask),
                                        "angle": math.radians(angle)}
        if "walk" in info["poses"]:
            info["step"] = info["poses"]["walk"]
    return info


def up_to_date(manifest, sid, base):
    return (os.path.exists(base + ".webp") and sid in manifest["sheets"]
            and manifest["sheets"][sid].get("src") == script_hash())


def sheet_size(out_base):
    tot = 0
    for f in (out_base + ".webp", out_base + "-id.webp"):
        if os.path.exists(f): tot += os.path.getsize(f)
    return f"{tot // 1024} KB"


def write_manifest(manifest, path):
    with open(path, "w") as f:
        f.write("/* GENERATED by tools/craepets-art/render.py — do not edit.\n"
                "   Where every clay sprite lives in the sheets in this folder. */\n")
        f.write("window.CPArt = " + json.dumps(manifest, indent=1, sort_keys=True) + ";\n")


def load_manifest(path):
    if not os.path.exists(path): return None
    txt = open(path).read()
    i = txt.find("window.CPArt = ")
    if i < 0: return None
    try: return json.loads(txt[i + len("window.CPArt = "):].rstrip().rstrip(";"))
    except ValueError: return None


# ===========================================================================
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--species", help="comma list of species ids (default: all)")
    ap.add_argument("--only", help="comma list of: species,egg,petpets (default: all)")
    ap.add_argument("--wear", help="comma list of wear ids to render (default: all); 'none' skips wear")
    ap.add_argument("--frames", help="comma list of frames to render (default: all)")
    ap.add_argument("--samples", type=int, default=64)
    ap.add_argument("--out", default=OUT_DIR)
    ap.add_argument("--tmp", default=os.path.join(HERE, ".tiles"))
    ap.add_argument("--force", action="store_true", help="re-render sheets that already exist")
    ap.add_argument("--repack", action="store_true", help="reuse tiles already rendered into --tmp; only render what is missing")
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True); os.makedirs(args.tmp, exist_ok=True)
    only = set((args.only or "species,egg,petpets").split(","))
    species = (args.species or ",".join(SPECIES)).split(",")
    wear_ids = list(WEAR) if not args.wear else ([] if args.wear == "none" else args.wear.split(","))
    manifest_path = os.path.join(args.out, "manifest.js")
    manifest = load_manifest(manifest_path) or {}
    manifest.update({"cell": CELL, "frame": [FRAME_W, FRAME_H], "petpetFrame": [PP_W, PP_H], "frames": FRAMES})
    manifest.setdefault("sheets", {})
    TW, TH = FRAME_W * CELL, FRAME_H * CELL
    t0 = time.time()

    def tile(path_name):
        return os.path.join(args.tmp, path_name + ".png")

    def have(*paths):
        """--repack: reuse tiles already rendered into --tmp."""
        return args.repack and all(os.path.exists(p) for p in paths)

    if "species" in only:
        for sid in species:
            base = os.path.join(args.out, sid)
            if up_to_date(manifest, sid, base) and not args.force:
                print("skip", sid, "(up to date)"); continue
            tiles = []
            S = c = None                      # ONE scene per species: the coat must not change between frames
            def creature(frame):
                nonlocal S, c
                if S is None:
                    S = Scene(FRAME_W, FRAME_H, args.samples); c = SPECIES[sid](S, frame)
                else:
                    c.set_frame(frame)
                return S, c
            for frame in (args.frames.split(",") if args.frames else FRAMES):
                lit, idp = tile(f"{sid}-{frame}"), tile(f"{sid}-{frame}-id")
                if not have(lit, idp):
                    S, c = creature(frame)
                    S.render(lit); S.render_id(idp)
                    print(f"  {sid} {frame}  ({time.time() - t0:.0f}s)")
                tiles += [(frame, lit), (frame + "-id", idp)]
            todo = [w for w in wear_ids if not have(tile(f"{sid}-wear-{w}"))]
            if todo:
                S, c = creature("idle")
                S.sc.cycles.samples = max(16, args.samples // 2)
                S.set_holdout(S.body_objs, True)
                S.floor.hide_render = True        # the creature's own tile has the floor shadow
                # the coat is in the creature's own tile too: a holdout body
                # still renders its hair, and white strands over a hat would
                # show on a coloured pet, so the wardrobe is fitted bare
                for o in S.body_objs:
                    for mod in o.modifiers:
                        if mod.type == "PARTICLE_SYSTEM": mod.show_render = False
                for wid in todo:
                    parts = WEAR[wid](S, c)
                    S.render(tile(f"{sid}-wear-{wid}"))
                    S.remove(parts)
                    print(f"  {sid} wear {wid}  ({time.time() - t0:.0f}s)")
            tiles += [("wear-" + wid, tile(f"{sid}-wear-{wid}")) for wid in wear_ids]
            where = pack_sheet(tiles, TW, TH, 8, base)
            manifest["sheets"][sid] = sheet_entry(sid, (TW, TH), where, ref=clay_ref(tiles))
            manifest["sheets"][sid].update(portrait_info(tiles, SPECIES[sid]))
            write_manifest(manifest, manifest_path)
            print("wrote", base + ".webp", sheet_size(base))

    if "egg" in only:
        base = os.path.join(args.out, "egg")
        if up_to_date(manifest, "egg", base) and not args.force:
            print("skip egg (up to date)")
        else:
            tiles = []
            for crack in (0, 1, 2):
                lit, idp = tile(f"egg-{crack}"), tile(f"egg-{crack}-id")
                if not have(lit, idp):
                    S = Scene(FRAME_W, FRAME_H, args.samples)
                    build_egg(S, crack)
                    S.render(lit); S.render_id(idp)
                    print(f"  egg {crack}  ({time.time() - t0:.0f}s)")
                tiles += [(f"crack{crack}", lit), (f"crack{crack}-id", idp)]
            where = pack_sheet(tiles, TW, TH, 6, base)
            manifest["sheets"]["egg"] = sheet_entry("egg", (TW, TH), where, ref=clay_ref(tiles))
            write_manifest(manifest, manifest_path)
            print("wrote", base + ".webp", sheet_size(base))

    if "petpets" in only:
        base = os.path.join(args.out, "petpets")
        if up_to_date(manifest, "petpets", base) and not args.force:
            print("skip petpets (up to date)")
        else:
            ids = ["duckling", "snail", "blobbin", "moth", "kit", "hedge", "wisp", "starling"]
            tiles, masks = [], {}
            for pid in ids:
                lit, masks[pid] = tile(f"pp-{pid}"), tile(f"pp-{pid}-id")
                if not have(lit, masks[pid]):
                    S = Scene(PP_W, PP_H, args.samples, floor_y=-0.63, padding=0.11)
                    build_petpet(S, pid)
                    S.render(lit)
                    # an ID pass just to know where the petpet is (for the shadow)
                    S.render_id(masks[pid])
                    print(f"  petpet {pid}  ({time.time() - t0:.0f}s)")
                tiles.append((pid, lit))
            where = pack_sheet(tiles, PP_W * CELL, PP_H * CELL, 8, base, masks)
            manifest["sheets"]["petpets"] = sheet_entry("petpets", (PP_W * CELL, PP_H * CELL), where, masks=False)
            write_manifest(manifest, manifest_path)
            print("wrote", base + ".webp", sheet_size(base))

    print(f"done in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
