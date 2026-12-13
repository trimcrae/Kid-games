"""Cycles materials for the Walnut Room. Run after constructing the room.

Coordinates here are Blender XYZ (the third axis is height). All detail is
procedural and measured in the model's units, including the cut of the grain.
The billiard bed is finished separately by the camera and lighting script.
"""
def finish_room():
    def tint(rgb, gain=1):
        return tuple(min(1, c*gain) for c in rgb[:3]) + (1,)

    def rgb(code):
        return tuple(linear((code >> shift) & 255) for shift in (16, 8, 0)) + (1,)

    def wire(source, target):
        tree.links.new(source, target)

    def node(kind, x, y, **attrs):
        n = tree.nodes.new('ShaderNode' + kind)
        n.location = (x, y)
        for key, value in attrs.items():
            setattr(n, key, value)
        return n

    def vector(source, op, value, x=-1440, y=0):
        v = node('VectorMath', x, y, operation=op)
        wire(source, v.inputs[0])
        v.inputs[1].default_value = value
        return v.outputs['Value' if op == 'DISTANCE' else 'Vector']

    def noise(scale, y=0, distortion=.18, detail=2, at=None):
        scaled = vector(at or position, 'MULTIPLY', scale, -1160, y)
        n = node('TexNoise', -950, y)
        wire(scaled, n.inputs['Vector'])
        n.inputs['Scale'].default_value = 1
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = .57
        n.inputs['Distortion'].default_value = distortion
        return n.outputs['Fac']

    def ramp(source, stops, x=-670, y=0):
        r = node('ValToRGB', x, y)
        elements = r.color_ramp.elements
        elements.remove(elements[1])
        for i, (t, color) in enumerate(stops):
            element = elements.new(t) if i else elements[0]
            element.position = t
            element.color = rgb(color) if isinstance(color, int) else color
        wire(source, r.inputs[0])
        return r.outputs['Color']

    def modulate(color, strength, pattern, x=-310, y=0):
        mix = node('MixRGB', x, y, blend_type='MULTIPLY')
        mix.inputs[0].default_value = strength
        wire(color, mix.inputs[1])
        wire(pattern, mix.inputs[2])
        return mix.outputs[0]

    def polish(height, rough, coat, strength, depth):
        bump = node('Bump', -300, -480)
        bump.inputs['Strength'].default_value = strength
        bump.inputs['Distance'].default_value = depth
        wire(height, bump.inputs['Height'])
        wire(bump.outputs['Normal'], bsdf.inputs['Normal'])
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = rough * .62
        pores = node('Math', -300, -220, operation='MULTIPLY_ADD')
        wire(height, pores.inputs[0])
        pores.inputs[1].default_value = .17
        pores.inputs[2].default_value = rough - .085
        wire(pores.outputs[0], bsdf.inputs['Roughness'])

    def emission(color, power):
        lamp = node('Emission', 80, 250)
        wire(color, lamp.inputs['Color'])
        lamp.inputs['Strength'].default_value = power
        wire(lamp.outputs[0], output.inputs['Surface'])

    def height_fraction():
        sep = node('SeparateXYZ', -1240, 300)
        wire(tex.outputs['Generated'], sep.inputs[0])
        return sep.outputs['Z']

    sky = {
        'Midnight blue sky': (0x638CD5, 0x101E51),
        'Near ridge': (0x162444, 0x09112B),
        'Haze over the pass': (0x274378, 0x729AD5),
        'Distant ridge': (0x3D5885, 0x1D315E),
        'Ice': (0x94B7E9, 0xDDE9FF),
        'Moonlight': (0xB6DEFF, 0xE9F3FF),
    }
    for name, (material, info) in MAT.items():
        if name == 'Moss billiard wool':
            continue
        tree = material.node_tree
        tree.nodes.clear()
        output = node('OutputMaterial', 470, 0)
        bsdf = node('BsdfPrincipled', 60, 0)
        wire(bsdf.outputs[0], output.inputs['Surface'])
        base = tuple(material.diffuse_color)
        bsdf.inputs['Base Color'].default_value = base
        bsdf.inputs['Roughness'].default_value = info['roughness']
        bsdf.inputs['Metallic'].default_value = info['metalness']
        tex = node('TexCoord', -1900, 200)
        position = node('NewGeometry', -1900, -100).outputs['Position']
        kind = info['kind']
        label = name.lower()
        color = None

        if name in sky:
            low, high = sky[name]
            light = ramp(height_fraction(), [(0, low), (1, high)], -940, 400)
            if name in ('Midnight blue sky', 'Haze over the pass'):
                # Broad atmospheric halo above the lake. The horizontal
                # noise across the reflected column breaks it into ripples.
                lake = name == 'Haze over the pass'
                p = vector(position, 'SUBTRACT', (1.12, 10.56, 2.52), -1630, 0)
                p = vector(p, 'MULTIPLY', (.55, 0, 0) if lake else (.34, 0, .34))
                radius = vector(p, 'DISTANCE', (0,0,0), -1220, 0)
                glow = ramp(radius, [(0,0xB9E7FF),(.26,0x4275BC),(.95,0x000000)])
                cloud = noise((3,1,47) if lake else (1,1,3), -420, .45, 3)
                total = node('MixRGB', -350, 410, blend_type='ADD')
                wire(cloud, total.inputs[0])
                wire(light, total.inputs[1])
                wire(glow, total.inputs[2])
                light = total.outputs[0]
            emission(light, 5.8 if name == 'Moonlight' else 1.2)
            continue
        if name in ('Custard lamp shades', 'Luminous silk'):
            shade = ramp(height_fraction(), [(0,0xFFB460),(.46,0xFFE2A8),(1,0xF99137)])
            weave = noise((58,58,7), -360, .24)
            emission(modulate(shade, .27, weave), 5.6 if name == 'Luminous silk' else 3.4)
            continue
        if kind == 'wood':
            # Two differently scaled cuts through the wood. The figure
            # undulates through the board while the pores stay quite fine.
            wood = position
            if 'parquet' in label:
                rotate = node('VectorRotate', -1510, 0, rotation_type='Z_AXIS')
                rotate.inputs['Angle'].default_value = (-1 if 'left' in label else 1)*math.pi/4
                wire(wood, rotate.inputs['Vector'])
                wood = rotate.outputs[0]
            if 'burl' in label:
                figure = noise((1.8,6,6), 320, 1.45, 4, wood)
            else:
                figure = noise((.46,6.4,6.7), 320, .74, 3, wood)
            stain = ramp(figure, [(.20,tint(base,.36)),(.43,tint(base,.86)),
                                  (.50,tint(base,1.32)),(.55,tint(base,.90)),
                                  (.69,tint(base,1.73)),(.83,tint(base,1.03))], y=320)
            pores = noise((2.4,55,55), -180, .32, 2, wood)
            color = modulate(stain,.38,pores)
            floor = 'oak' in label
            polish(pores, .40 if floor else .32, .19 if floor else .32, .23, .011)
        elif kind == 'metal' or info['metalness'] > .6:
            # Polished faces and faint, warmer oxidation in the brass.
            age = noise((2.4,2.4,3.8), 260, .40, 3)
            color = ramp(age, [(.23,tint(base,.56)),(.47,base),
                               (.72,tint(base,1.48))], y=260)
            if 'brass' in label:
                color = ramp(age, [(.21,0x986332),(.49,0xE5AB58),(.78,0xFFE3A0)], y=260)
            bsdf.inputs['Metallic'].default_value = .91
            bsdf.inputs['Anisotropic'].default_value = .25
            polish(noise((7,38,62),-210),.27,.11,.09,.006)
        elif 'leather' in label:
            dye = noise((1.7,1.7,1.7), 240, .27, 3)
            color = ramp(dye, [(.2,tint(base,.45)),(.5,base),(.78,tint(base,1.62))], y=240)
            hide = node('TexVoronoi', -910, -180, feature='DISTANCE_TO_EDGE')
            wire(position, hide.inputs['Vector'])
            hide.inputs['Scale'].default_value = 46
            bsdf.inputs['Anisotropic'].default_value = .13
            bsdf.inputs['Sheen Weight'].default_value = .08
            polish(hide.outputs['Distance'], .48, .13, .23, .014)
        elif name in ('Jade','Laurel','Bay','Lime') or name.startswith(('Ribbon leaf ', 'Leaf rib')):
            leaf = ramp(height_fraction(), [(0,tint(base,.38)),(.62,base),(1,tint(base,1.49))])
            veins = noise((17,17,2), -190, .30)
            color = modulate(leaf,.34,veins)
            polish(veins,.39,.24,.10,.013)
            trans = node('BsdfTranslucent', 60, -800)
            wire(color, trans.inputs[0])
            mix = node('MixShader', 410, -600)
            mix.inputs[0].default_value = .19
            wire(bsdf.outputs[0], mix.inputs[1])
            wire(trans.outputs[0], mix.inputs[2])
            wire(mix.outputs[0], output.inputs['Surface'])
        elif kind in ('cloth','stone') or label.startswith(('kashan', 'velvet', 'silk')):
            textile = kind != 'stone'
            mottling = noise((2,2,2), 260, .31, 4)
            dye = ramp(mottling, [(.20,tint(base,.61)),(.77,tint(base,1.36))], y=260)
            nap = noise((69,69,69), -280, 0, 1.5)
            color = modulate(dye,.39,nap)
            polish(nap,.86,0,.26,.013)
            if textile:
                bsdf.inputs['Sheen Weight'].default_value = .48 if label.startswith(('velvet', 'silk')) else .13
                bsdf.inputs['Sheen Tint'].default_value = tint(base,1.5)
        elif name in ('Porcelain', 'Bone china', 'Peacock glaze'):
            bsdf.inputs['Coat Weight'].default_value = .83
            bsdf.inputs['Coat Roughness'].default_value = .13
        if color is not None:
            wire(color, bsdf.inputs['Base Color'])
        if info['emission']:
            bsdf.inputs['Emission Color'].default_value = base
            bsdf.inputs['Emission Strength'].default_value = info['emission']

finish_room()
