"""Photo-like desk pictures for services, tools and other pages (public/images/art).

  node scripts/site-art/screens.mjs /tmp/screens
  python3.13 -m venv venv && venv/bin/pip install bpy
  venv/bin/python scripts/site-art/render.py /tmp/screens [name ...]

Product screens come from public/images/case-studies; the others are example screens. Output is PNG in
<screens folder>/out; convert to WebP (1200x675, and 720 wide into art/720) afterwards. Light: Blender's bundled CC0 interiors.
"""
import math, os, random, sys
import bpy
from mathutils import Vector

SCR = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, '../../public/images/case-studies')
HDRI = os.path.join(bpy.utils.system_resource('DATAFILES'), 'studiolights/world/interior.exr')
FAST = os.environ.get('FAST')


def image(name):
    for path in (f'{SCR}/{name}.png', f'{SHOTS}/{name}.webp'):
        if os.path.exists(path):
            return bpy.data.images.load(os.path.abspath(path), check_existing=True)
    raise FileNotFoundError(name)


def mat(name, color, rough=0.5, metal=0.0, coat=0.0, sheen=0.0, trans=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    c = tuple(int(color[i:i + 2], 16) / 255 for i in (1, 3, 5))
    b.inputs['Base Color'].default_value = (*[x ** 2.2 for x in c], 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Transmission Weight'].default_value = trans
    return m


def bump(m, scale, strength, detail=6):
    t = m.node_tree
    n, bp = t.nodes.new('ShaderNodeTexNoise'), t.nodes.new('ShaderNodeBump')
    c = t.nodes.new('ShaderNodeTexCoord')
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = scale, detail
    bp.inputs['Strength'].default_value = strength
    t.links.new(c.outputs['Object'], n.inputs['Vector'])
    t.links.new(n.outputs['Fac'], bp.inputs['Height'])
    t.links.new(bp.outputs['Normal'], t.nodes['Principled BSDF'].inputs['Normal'])
    return m


def wood(light, dark):
    m = mat('wood', light, 0.42)
    t = m.node_tree
    b = t.nodes['Principled BSDF']
    co, mp = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeMapping')
    n, r, n2 = t.nodes.new('ShaderNodeTexNoise'), t.nodes.new('ShaderNodeValToRGB'), t.nodes.new('ShaderNodeTexNoise')
    bp, mix = t.nodes.new('ShaderNodeBump'), t.nodes.new('ShaderNodeMath')
    mp.inputs['Scale'].default_value = (0.55, 9, 1)
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Distortion'].default_value = 1.6, 9, 0.7
    n2.inputs['Scale'].default_value, n2.inputs['Detail'].default_value = 14, 8
    mix.operation = 'MULTIPLY_ADD'
    mix.inputs[1].default_value, mix.inputs[2].default_value = 0.35, 0.0
    add = t.nodes.new('ShaderNodeMath')
    e = r.color_ramp.elements
    lin = lambda c: (*[(int(c[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)], 1)
    e[0].position, e[0].color, e[1].position, e[1].color = 0.5, lin(dark), 0.86, lin(light)
    L = t.links.new
    L(co.outputs['Object'], mp.inputs['Vector']); L(mp.outputs['Vector'], n.inputs['Vector']); L(mp.outputs['Vector'], n2.inputs['Vector'])
    L(n2.outputs['Fac'], mix.inputs[0]); L(mix.outputs[0], add.inputs[0]); L(n.outputs['Fac'], add.inputs[1])
    L(add.outputs[0], r.inputs['Fac']); L(r.outputs['Color'], b.inputs['Base Color'])
    bp.inputs['Strength'].default_value = 0.06
    L(add.outputs[0], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def put(o, material, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, smooth=True):
    o.location, o.rotation_euler = loc, rot
    if material:
        o.data.materials.clear()
        o.data.materials.append(material)
    if smooth and hasattr(o.data, 'polygons'):
        for p in o.data.polygons:
            p.use_smooth = True
    if parent:
        o.parent = parent
    return o


def box(size, material, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, r=0.004, corner=None):
    """A block with soft edges; corner rounds the vertical edges more (devices, paper pads)."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if corner:
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data)
        edges = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().z) > 0.99]
        bmesh.ops.bevel(bm, geom=edges, offset=corner, segments=10, profile=0.5, affect='EDGES')
        bm.to_mesh(o.data); bm.free()
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments, b.limit_method, b.angle_limit = min(r, min(size) * 0.45), 4, 'ANGLE', math.radians(50)
    put(o, material, loc, rot, parent)
    o.modifiers.new('n', 'WEIGHTED_NORMAL').keep_sharp = True
    return o


def cyl(r, h, material, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, r2=None, bevel=0.002):
    bpy.ops.mesh.primitive_cone_add(vertices=72, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = bpy.context.object
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments, b.limit_method, b.angle_limit = bevel, 3, 'ANGLE', math.radians(50)
    put(o, material, loc, rot, parent)
    o.modifiers.new('n', 'WEIGHTED_NORMAL').keep_sharp = True
    return o


def lathe(profile, material, loc, parent=None):
    """Turned object from (radius, height) points."""
    me = bpy.data.meshes.new('lathe'); seg = 72
    v = [(r * math.cos(a), r * math.sin(a), z) for r, z in profile for a in (2 * math.pi * i / seg for i in range(seg))]
    f = [(k * seg + i, k * seg + (i + 1) % seg, (k + 1) * seg + (i + 1) % seg, (k + 1) * seg + i) for k in range(len(profile) - 1) for i in range(seg)]
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new('lathe', me); bpy.context.collection.objects.link(o)
    s = o.modifiers.new('s', 'SUBSURF'); s.render_levels = s.levels = 2
    return put(o, material, loc, parent=parent)


def panel(w, h, img, loc, rot, parent, glow=1.0, paper=False):
    """A picture on a flat surface: a lit screen under glass, or print on paper."""
    bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    iw, ih = image(img).size
    uv = o.data.uv_layers.active.data
    want, have = w / h, iw / ih
    sx, sy = (want / have, 1) if want < have else (1, have / want)
    for u in uv:
        # keep the top left corner, where pages have their title
        u.uv = (u.uv[0] * sx, 1 - (1 - u.uv[1]) * sy)
    o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(scale=True)
    m = bpy.data.materials.new(img); m.use_nodes = True
    t = m.node_tree; b = t.nodes['Principled BSDF']; tex = t.nodes.new('ShaderNodeTexImage'); tex.image = image(img)
    if paper:
        t.links.new(tex.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.8
    else:
        b.inputs['Base Color'].default_value = (0.004, 0.004, 0.005, 1)
        t.links.new(tex.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = glow * 0.62
        b.inputs['Roughness'].default_value = 0.12
    return put(o, m, loc, rot, parent, smooth=False)


def empty(loc, turn=0):
    o = bpy.data.objects.new('group', None); bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, (0, 0, math.radians(turn))
    return o


# ---------- things on the desk (metres) ----------
def laptop(img, loc=(0, 0), turn=0, open_=108):
    g = empty((*loc, 0), turn); alu, blk = M['alu'], M['black']
    box((0.312, 0.221, 0.011), alu, (0, 0, 0.0065), parent=g, r=0.003, corner=0.012)
    box((0.272, 0.104, 0.0012), M['keybed'], (0, 0.036, 0.0122), parent=g, r=0.0004, corner=0.004)
    for row in range(6):
        for k in range(14 if row else 13):
            if row == 5 and 3 < k < 9: continue
            box((0.0165, 0.0142 if row else 0.008, 0.0018), M['key'], (-0.1255 + k * 0.0193, 0.079 - row * 0.0172, 0.0134), parent=g, r=0.0006)
    box((0.093, 0.0142, 0.0018), M['key'], (-0.0098, 0.079 - 5 * 0.0172, 0.0134), parent=g, r=0.0006)
    box((0.122, 0.074, 0.0006), M['pad'], (0, -0.062, 0.0121), parent=g, r=0.0002, corner=0.004)
    hinge = empty((0, 0.108, 0.012)); hinge.parent = g; hinge.rotation_euler = (math.radians(180 - open_ - 90), 0, 0)
    hinge.rotation_euler = (math.radians(-(open_ - 90)), 0, 0)
    box((0.312, 0.0055, 0.206), alu, (0, 0.002, 0.105), parent=hinge, r=0.0022)
    box((0.306, 0.0012, 0.2), blk, (0, -0.0012, 0.105), parent=hinge, r=0.0005)
    panel(0.296, 0.185, img, (0, -0.0021, 0.108), (math.radians(90), 0, 0), hinge, 1.15)
    return g


def monitor(img, loc=(0, 0.1), turn=0, w=0.56):
    g = empty((*loc, 0), turn); h = w * 9 / 16
    box((0.2, 0.16, 0.008), M['alu'], (0, 0.05, 0.004), parent=g, r=0.002, corner=0.02)
    box((0.045, 0.012, 0.3), M['alu'], (0, 0.085, 0.15), (math.radians(4), 0, 0), g, r=0.003)
    box((w + 0.014, 0.018, h + 0.014), M['black'], (0, 0.055, 0.115 + h / 2), parent=g, r=0.004)
    panel(w, h, img, (0, 0.0455, 0.115 + h / 2), (math.radians(90), 0, 0), g, 1.1)
    return g


def phone(img, loc, turn=0, lean=None, shell='dark'):
    """Lies on the desk, or stands on a small holder when lean (degrees) is given."""
    g = empty((*loc, 0), turn); p = empty((0, 0, 0)); p.parent = g
    w, h, d = 0.0735, 0.151, 0.0082
    if lean is None:
        p.location = (0, 0, d / 2)
    else:
        p.rotation_euler = (math.radians(lean), 0, 0); p.location = (0, 0, 0.008 + h / 2 * math.sin(math.radians(lean)))
        a = math.radians(lean)
        box((0.05, 0.075, 0.006), M['alu'], (0, 0.022, 0.003), parent=g, r=0.002, corner=0.008)
        box((0.045, 0.005, 0.1), M['alu'], (0, 0.034, 0.05), (a - math.pi / 2, 0, 0), g, r=0.002)
        box((0.045, 0.02, 0.006), M['alu'], (0, -0.036, 0.009), parent=g, r=0.002)
    box((w, h, d), M['shell'] if shell == 'dark' else M['alu'], parent=p, r=0.0026, corner=0.0115)
    box((w - 0.003, h - 0.003, 0.0006), M['black'], (0, 0, d / 2), parent=p, r=0.0002, corner=0.0105)
    panel(w - 0.0065, h - 0.0075, img, (0, 0, d / 2 + 0.0005), (0, 0, 0), p, 1.1)
    return g


def tablet(img, loc, turn=0, lean=62):
    g = empty((*loc, 0), turn); p = empty((0, 0, 0)); p.parent = g; w, h, d = 0.25, 0.176, 0.0065
    p.rotation_euler = (math.radians(lean), 0, 0); p.location = (0, 0, 0.004 + h / 2 * math.sin(math.radians(lean)))
    box((w, h, d), M['shell'], parent=p, r=0.002, corner=0.011)
    panel(w - 0.016, h - 0.016, img, (0, 0, d / 2 + 0.0004), (0, 0, 0), p, 1.1)
    box((0.18, 0.004, 0.13), M['leather'], (0, 0.075, 0.058), (math.radians(-28), 0, 0), g, r=0.001)
    return g


def mug(loc, color='mug', turn=0):
    g = empty((*loc, 0), turn)
    lathe([(0.0, 0.004), (0.03, 0.004), (0.036, 0.0), (0.0385, 0.004), (0.041, 0.05), (0.041, 0.091), (0.0395, 0.093), (0.038, 0.091), (0.0375, 0.05), (0.034, 0.009), (0.0, 0.008)], M[color], (0, 0, 0), g)
    cyl(0.0372, 0.002, M['coffee'], (0, 0, 0.078), parent=g, bevel=0.0003)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.025, minor_radius=0.0052, major_segments=48, minor_segments=16)
    h = put(bpy.context.object, M[color], (0.045, 0, 0.049), (math.radians(90), 0, 0), g); h.scale = (0.9, 1.15, 1)
    return g


def plant(loc, seed=1, size=1.0, pot='pot'):
    g = empty((*loc, 0)); rnd = random.Random(seed)
    lathe([(0.0, 0.003), (0.034, 0.003), (0.038, 0.0), (0.041, 0.005), (0.052, 0.085), (0.054, 0.092), (0.051, 0.094), (0.048, 0.088), (0.046, 0.07), (0.0, 0.07)], M[pot], (0, 0, 0), g)
    cyl(0.046, 0.006, M['soil'], (0, 0, 0.076), parent=g)
    for i in range(26):
        a, tilt, ln = rnd.uniform(0, 6.283), rnd.uniform(0.1, 1.05), rnd.uniform(0.1, 0.19) * size
        me = bpy.data.meshes.new('leaf'); v, f = [], []
        n = 12
        for k in range(n + 1):
            t = k / n
            wide = 0.017 * size * math.sin(math.pi * min(1, t * 0.93 + 0.05)) ** 0.75 * (1 if t > 0.25 else 0.16 + t * 3.3)
            bend = tilt * (0.35 + t * 0.95)
            y, z = ln * t * math.sin(bend), ln * t * math.cos(bend)
            v += [(-wide, y, z + wide * 0.35), (0, y, z), (wide, y, z + wide * 0.35)]
        for k in range(n):
            b = k * 3; f += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]
        me.from_pydata(v, [], f)
        o = bpy.data.objects.new('leaf', me); bpy.context.collection.objects.link(o)
        s = o.modifiers.new('s', 'SUBSURF'); s.render_levels = 2
        o.modifiers.new('t', 'SOLIDIFY').thickness = 0.0006
        put(o, M['leaf' if i % 3 else 'leaf2'], (rnd.uniform(-0.016, 0.016), rnd.uniform(-0.016, 0.016), 0.076), (0, 0, a), g)
    return g


def notebook(loc, turn=0, color='leather', pen=True):
    g = empty((*loc, 0), turn)
    box((0.142, 0.204, 0.0145), M['paper'], (0.0015, 0, 0.0082), parent=g, r=0.0008)
    box((0.148, 0.21, 0.0022), M[color], (0, 0, 0.0165), parent=g, r=0.0009, corner=0.005)
    box((0.148, 0.21, 0.0018), M[color], (0, 0, 0.001), parent=g, r=0.0008, corner=0.005)
    box((0.005, 0.2105, 0.0008), M['band'], (0.055, 0, 0.0179), parent=g, r=0.0003)
    if pen: pencil((-0.012, 0.0), 0, g, 0.0222, 24)
    return g


def pencil(loc, turn=0, parent=None, z=0.0042, extra=0, color='pencil'):
    g = empty((*loc, z), turn + extra); g.parent = parent
    cyl(0.0037, 0.135, M[color], (0, 0, 0), (math.radians(90), 0, 0), g, bevel=0.0004)
    cyl(0.0037, 0.02, M['rawwood'], (0, -0.0775, 0), (math.radians(90), 0, 0), g, r2=0.0007, bevel=0.0001)
    cyl(0.0039, 0.009, M['brass'], (0, 0.072, 0), (math.radians(90), 0, 0), g)
    return g


def paper(img, loc, turn=0, z=0.0008, w=0.21):
    g = empty((*loc, z), turn); box((w, w * 1.414, 0.0007), M['paper'], parent=g, r=0.0002)
    panel(w - 0.001, w * 1.414 - 0.001, img, (0, 0, 0.0005), (0, 0, 0), g, paper=True)
    return g


def magnifier(loc, turn=0):
    g = empty((*loc, 0.012), turn)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.041, minor_radius=0.0034, major_segments=80, minor_segments=20)
    put(bpy.context.object, M['brass'], parent=g)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=0.0405); o = put(bpy.context.object, M['glass'], parent=g); o.scale = (1, 1, 0.09)
    cyl(0.0042, 0.02, M['brass'], (0, -0.053, 0), (math.radians(90), 0, 0), g)
    cyl(0.0078, 0.09, M['walnut'], (0, -0.107, 0), (math.radians(90), 0, 0), g, r2=0.0062)
    return g


def ruler(loc, turn=0, length=0.3):
    g = empty((*loc, 0), turn); box((length, 0.032, 0.0026), M['steel'], (0, 0, 0.0013), parent=g, r=0.0004)
    for i in range(int(length * 1000) + 1):
        if i % 5 and length > 0.2: continue
        h = 0.0125 if i % 10 == 0 else 0.007
        box((0.0005 if i % 10 else 0.0008, h, 0.0002), M['black'], (-length / 2 + i / 1000, 0.0155 - h / 2, 0.0027), parent=g, r=0.00005)
    return g


def padlock(loc, turn=0):
    g = empty((*loc, 0), turn)
    box((0.046, 0.017, 0.04), M['brass'], (0, 0, 0.02), parent=g, r=0.0025)
    cv = bpy.data.curves.new('s', 'CURVE'); cv.dimensions = '3D'; cv.bevel_depth = 0.0036; cv.bevel_resolution = 6
    sp = cv.splines.new('BEZIER'); sp.bezier_points.add(3)
    for q, c in zip(sp.bezier_points, [(-0.0145, 0, 0.038), (-0.0145, 0, 0.056), (0.0145, 0, 0.056), (0.0145, 0, 0.038)]):
        q.co = c; q.handle_left_type = q.handle_right_type = 'AUTO'
    sp.bezier_points[1].handle_right_type = sp.bezier_points[2].handle_left_type = 'FREE'
    sp.bezier_points[1].handle_right, sp.bezier_points[2].handle_left = (-0.0145, 0, 0.0745), (0.0145, 0, 0.0745)
    o = bpy.data.objects.new('s', cv); bpy.context.collection.objects.link(o); put(o, M['steel'], parent=g, smooth=False)
    cyl(0.0042, 0.001, M['black'], (0, -0.0087, 0.018), (math.radians(90), 0, 0), g)
    return g


def sticky(loc, turn=0, color='note', z=0.0):
    g = empty((*loc, z), turn)
    for i in range(6): box((0.074, 0.074, 0.0011), M[color], (random.uniform(-0.0004, 0.0004), random.uniform(-0.0004, 0.0004), 0.0006 + i * 0.0011), parent=g, r=0.0002)
    return g


def coins(loc, n=5):
    for i in range(n): cyl(0.0122, 0.0019, M['brass' if i % 2 else 'steel'], (loc[0] + random.uniform(-0.0012, 0.0012), loc[1] + random.uniform(-0.0012, 0.0012), 0.001 + i * 0.002), bevel=0.0004)


def books(loc, turn=0):
    z = 0
    for i, (w, h, c) in enumerate([(0.17, 0.028, 'petrol'), (0.155, 0.022, 'coral'), (0.16, 0.025, 'cream')]):
        g = empty((loc[0], loc[1], z), turn + (i - 1) * 5)
        box((w, 0.225, h - 0.005), M['paper'], (0.003, 0, h / 2), parent=g, r=0.0008)
        for zz in (0.0012, h - 0.0012): box((w + 0.004, 0.231, 0.0024), M[c], (0, 0, zz), parent=g, r=0.0008)
        box((0.0026, 0.231, h), M[c], (-w / 2 - 0.001, 0, h / 2), parent=g, r=0.001)
        z += h


def giftbox(loc, turn=0, s=1.0, color='petrol', ribbon='coral'):
    g = empty((*loc, 0), turn); w, h = 0.15 * s, 0.1 * s
    box((w, w, h), M[color], (0, 0, h / 2), parent=g, r=0.0015)
    box((w + 0.006, w + 0.006, 0.026 * s), M[color], (0, 0, h), parent=g, r=0.0015)
    for a in (0, 90):
        k = empty((0, 0, 0), a); k.parent = g
        box((0.017 * s, w + 0.0072, h + 0.014 * s), M[ribbon], (0, 0, (h + 0.014 * s) / 2), parent=k, r=0.0004)
    for side in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.021 * s, minor_radius=0.0055 * s, major_segments=48, minor_segments=12)
        o = put(bpy.context.object, M[ribbon], (side * 0.02 * s, 0, h + 0.026 * s), (math.radians(90), 0, math.radians(20)), g); o.scale = (1.15, 0.75, 1.6)
    box((0.013 * s, 0.013 * s, 0.013 * s), M[ribbon], (0, 0, h + 0.022 * s), parent=g, r=0.004)
    return g


def wall_notes():
    """A planning wall behind the desk."""
    random.seed(4)
    for c in range(6):
        for r in range(1 + (c * 7) % 3 + 1):
            box((0.074, 0.0012, 0.074), M[['note', 'coral', 'teal', 'mint'][(c + r) % 4]], (-0.36 + c * 0.145 + random.uniform(-0.008, 0.008), 0.476, 0.33 - r * 0.098 + random.uniform(-0.006, 0.006)), (math.radians(-4), math.radians(random.uniform(-4, 4)), 0), r=0.0003)


M = {}


def materials():
    M.clear()
    M.update(
        alu=bump(mat('alu', '#c9ccce', 0.34, 1), 900, 0.015), steel=mat('steel', '#d4d7d8', 0.24, 1), brass=mat('brass', '#c79a4a', 0.26, 1),
        black=mat('black', '#0a0b0c', 0.22), shell=mat('shell', '#23282b', 0.32, 0.7), key=mat('key', '#17191b', 0.55), keybed=mat('keybed', '#0f1011', 0.7), pad=mat('pad', '#b9bdbf', 0.28, 0.9),
        mug=mat('mug', '#eceae4', 0.28, coat=0.5), mugd=mat('mugd', '#11565f', 0.3, coat=0.5), coffee=mat('coffee', '#24110a', 0.08), soil=bump(mat('soil', '#2a1c14', 0.95), 260, 0.9),
        pot=bump(mat('pot', '#d9d4c8', 0.75), 240, 0.12), potd=bump(mat('potd', '#b86a4a', 0.8), 240, 0.12), leaf=mat('leaf', '#3d7a45', 0.42, coat=0.15), leaf2=mat('leaf2', '#5b9a52', 0.45, coat=0.15),
        paper=mat('paper', '#f3f0e9', 0.85), leather=bump(mat('leather', '#12454d', 0.55), 700, 0.18), tan=bump(mat('tan', '#9c6236', 0.55), 700, 0.18), band=mat('band', '#0b2a31', 0.7),
        pencil=mat('pencil', '#e9a92c', 0.35, coat=0.4), rawwood=mat('rawwood', '#d9b98a', 0.7), walnut=mat('walnut', '#4d2f1f', 0.35, coat=0.3), glass=mat('glass', '#ffffff', 0.0, trans=1.0),
        note=mat('note', '#f5cf57', 0.85), coral=mat('coral', '#e8775a', 0.8), teal=mat('teal', '#5fb3b9', 0.8), mint=mat('mint', '#a7d8bb', 0.85), petrol=mat('petrol', '#11565f', 0.6), cream=mat('cream', '#e9dfca', 0.7),
    )
    M['glass'].node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.45


OAK, WALNUT, PALE = ('#c99c68', '#9a6c40'), ('#7d5236', '#4a2d1c'), ('#e2cfb0', '#c5a87e')
SCENES = {
    'service-web-development': (PALE, '#dfe6e4', lambda: (laptop('timetotime-home', (-0.03, 0.02), 8), phone('zakifi-home', (0.225, -0.075), -14), mug((-0.27, 0.0), turn=200), plant((0.3, 0.2)))),
    'service-app-development': (OAK, '#c8d7d6', lambda: (phone('zakifi-kids-map', (-0.13, 0.03), 16, 66), phone('zakifi-home', (0.0, 0.0), 0, 66), phone('zakifi-budgets', (0.13, 0.03), -16, 66), plant((-0.28, 0.2), 3), notebook((0.27, 0.12), -18, pen=True))),
    'service-saas-product-development': (WALNUT, '#bccccb', lambda: (monitor('cloudpos4u-dashboard', (-0.05, 0.12), 6), tablet('cloudpos4u-pos', (0.25, -0.06), -20), mug((-0.31, -0.03), 'mugd', 160))),
    'service-ai-agents-chatbots': (OAK, '#d6dedb', lambda: (phone('chat', (0.03, -0.03), -8, 66), laptop('flow', (-0.17, 0.13), 22), mug((0.2, 0.06), turn=20), plant((0.29, 0.22), 5))),
    'service-ai-automation': (PALE, '#c3d3d2', lambda: (monitor('flow', (0.0, 0.12), -5), notebook((-0.24, -0.08), 14), mug((0.29, -0.02), 'mugd'), plant((0.36, 0.2), 7))),
    'service-ai-search-optimization': (OAK, '#dfe4e0', lambda: (laptop('answer', (-0.02, 0.05), -8), magnifier((0.2, -0.075), 35), notebook((-0.27, 0.0), 10, 'tan', False), plant((0.28, 0.21), 9))),
    'service-seo-organic-growth': (PALE, '#cfdcda', lambda: (laptop('growth', (0.0, 0.03), 9), plant((-0.27, 0.13), 2, 1.1, 'potd'), pencil((0.22, -0.06), 28), sticky((0.24, 0.03), 8))),
    'service-digital-marketing': (OAK, '#e6cfc2', lambda: (phone('post', (-0.06, -0.02), 10, 66), laptop('growth', (0.13, 0.13), -18), sticky((-0.22, -0.03), 12, 'coral'), sticky((-0.245, 0.055), -6, 'note'), mug((-0.27, 0.17)))),
    'service-crm-business-systems': (WALNUT, '#c9d6d4', lambda: (laptop('crm', (-0.04, 0.03), 7), phone('zakifi-family', (0.2, -0.085), -18), notebook((0.31, 0.11), -10, 'tan'), mug((-0.28, 0.05), turn=180))),
    'service-qa-test-automation': (PALE, '#bfcfce', lambda: (monitor('tests', (-0.04, 0.12), 5), phone('zakifi-home', (0.24, -0.02), -16, 66), magnifier((-0.25, -0.09), -40))),
    'service-technical-project-management': (OAK, '#d9e0dc', lambda: (monitor('plan', (0.02, 0.13), -4), notebook((-0.2, -0.09), 12), sticky((0.2, -0.05), 8), sticky((0.285, -0.03), -7, 'teal'), mug((-0.33, 0.04), 'mugd', 180))),
    'tools-utility': (OAK, '#c3d2d1', lambda: (laptop('platform-tools', (-0.03, 0.04), 6), padlock((0.205, -0.075), -22), paper('cv', (-0.29, 0.02), 14, w=0.17), pencil((0.27, -0.02), 24), plant((0.3, 0.2), 4))),
    'tools-conversion': (PALE, '#ead9b4', lambda: (phone('calc', (0.0, 0.03), 0, 66), ruler((-0.02, -0.095), 5), coins((0.15, 0.0), 6), coins((0.182, 0.018), 3), mug((-0.17, 0.08), turn=190), notebook((0.27, 0.13), -16, 'tan', False))),
    'tools-ai': (WALNUT, '#cddad8', lambda: (laptop('editor', (0.0, 0.03), -7), paper('cv', (0.28, 0.03), -12, w=0.17), pencil((0.265, -0.02), 18, z=0.006), mug((-0.27, 0.04), turn=180))),
    'tools-career': (OAK, '#e9d3c6', lambda: (paper('cv', (-0.14, -0.01), 12), laptop('platform-cv', (0.13, 0.12), -14), pencil((0.02, -0.09), -30, color='petrol'), plant((-0.3, 0.2), 6))),
    'community': (WALNUT, '#c4d2d0', lambda: (laptop('answer', (-0.17, 0.08), 24), laptop('editor', (0.19, 0.08), -24), mug((-0.03, -0.05), 'mugd', 200), mug((0.075, -0.02), turn=-20), plant((0.0, 0.3), 5))),
    'workflows': (OAK, '#b9cbca', lambda: (monitor('flow', (0.0, 0.1), 0, 0.62), plant((-0.4, 0.15), 8), sticky((0.26, -0.06), 10), pencil((0.17, -0.07), 34), mug((0.37, 0.05), 'mugd'))),
    # Case studies without public screenshots (public/images/case-studies/art-*.webp)
    'art-villas-olimpia': (PALE, '#cfe0e2', lambda: (phone('chat', (-0.1, 0.0), 10, 66), laptop('plan', (0.1, 0.11), -14), plant((-0.27, 0.16), 11, 1.15, 'potd'), sticky((0.0, -0.09), 10, 'teal'))),
    'art-recruitment-one': (WALNUT, '#c6d3d1', lambda: (laptop('crm', (0.04, 0.05), -7), paper('cv', (-0.25, 0.0), 14, w=0.17), paper('cv', (-0.21, 0.02), 4, z=0.0022, w=0.17), pencil((-0.16, -0.08), 40, z=0.0068), mug((0.3, 0.08)))),
    'art-ai-proposal-factory': (OAK, '#e8dcc0', lambda: (laptop('editor', (-0.07, 0.05), 9), paper('cv', (0.23, 0.02), -10, w=0.18), notebook((0.24, -0.02), -14, 'tan'), mug((-0.32, 0.03), 'mugd', 180))),
    'art-ai-event-management': (WALNUT, '#d5d9d6', lambda: (monitor('plan', (-0.05, 0.12), 6), phone('chat', (0.23, -0.04), -14, 66), sticky((-0.27, -0.07), 9), sticky((-0.35, -0.04), -8, 'coral'))),
    'art-website-issue-leads': (PALE, '#c5d4d3', lambda: (laptop('tests', (-0.03, 0.05), 8), magnifier((0.2, -0.07), 36), sticky((-0.26, -0.02), 10, 'coral'), plant((0.3, 0.21), 12))),
    'art-lead-generation': (OAK, '#e7d2c5', lambda: (monitor('crm', (0.02, 0.12), -5), notebook((-0.24, -0.07), 12), mug((0.33, 0.0), 'mugd'))),
    'art-corporate-gifts': (WALNUT, '#e6d9bd', lambda: (giftbox((-0.17, 0.06), 16), giftbox((-0.035, 0.12), -10, 0.7, 'cream', 'petrol'), mug((0.09, 0.0), 'mugd', 10), notebook((0.24, 0.06), -14, 'tan'), pencil((0.03, -0.1), 60, color='petrol'))),
    'art-smart-tuition': (OAK, '#cddcda', lambda: (books((-0.21, 0.05), 14), tablet('plan', (0.06, 0.04), -6), pencil((0.0, -0.09), 62), pencil((0.03, -0.075), 50, color='coral'), mug((0.27, 0.07)))),
    'art-contact-finder': (PALE, '#bfcfce', lambda: (laptop('crm', (0.0, 0.05), -8), phone('calc', (0.22, -0.07), -20), magnifier((-0.23, -0.04), -28), plant((0.3, 0.2), 14))),
    'method': (PALE, '#e6e4dc', lambda: (wall_notes(), notebook((-0.13, 0.0), 10), laptop('plan', (0.14, 0.09), -14), mug((-0.28, 0.12), 'mugd', 180), sticky((0.0, -0.08), 14, 'coral'))),
}


def build(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(1)
    materials()
    desk, wall, things = SCENES[name]
    box((3, 1.35, 0.04), wood(*desk), (0, 0, -0.02), r=0.004)
    w = bump(mat('wall', wall, 0.92), 30, 0.05)
    box((6, 0.1, 3), w, (0, 0.53, 1.2))
    things()
    scene = bpy.context.scene
    # Daylight from a window on the left, soft room light everywhere else
    world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
    t = world.node_tree; env = t.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(HDRI)
    t.links.new(env.outputs['Color'], t.nodes['Background'].inputs['Color']); t.nodes['Background'].inputs['Strength'].default_value = 0.26
    for loc, size, power, color, aim in [((-1.3, 0.05, 0.95), 0.42, 34, (1, 0.9, 0.76), (0, 0.05, 0.05)), ((1.4, -0.9, 1.2), 1.4, 5, (0.82, 0.91, 1), (0, 0, 0.1))]:
        l = bpy.data.lights.new('l', 'AREA'); l.shape, l.size, l.energy, l.color = 'SQUARE', size, power, color
        o = bpy.data.objects.new('l', l); scene.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.view_layer.update()
    # Fit the camera to the things on the desk, but not to plants and the wall
    pts = [o.matrix_world @ Vector(c) for o in scene.objects if o.type == 'MESH' and o.name[:4] not in ('leaf',) and o.dimensions.x < 1 and o.location.y < 0.47 for c in o.bound_box]
    lo, hi = Vector(map(min, zip(*pts))), Vector(map(max, zip(*pts)))
    aim = (lo + hi) / 2; aim.z = lo.z + (hi.z - lo.z) * 0.46
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); scene.collection.objects.link(co); scene.camera = co
    cam.lens = 50
    tall = hi.z > 0.3
    d = Vector((0.1, -1, 0.3 if tall else 0.5)).normalized()
    from bpy_extras.object_utils import world_to_camera_view as view
    scene.render.resolution_x, scene.render.resolution_y = (600, 338) if FAST else (1200, 675)
    dist = 0.45
    while dist < 3:
        co.location = aim + d * dist; co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.view_layer.update()
        q = [view(scene, co, p) for p in pts]
        if min(p.x for p in q) > 0.045 and max(p.x for p in q) < 0.955 and min(p.y for p in q) > 0.05 and max(p.y for p in q) < 0.94: break
        dist += 0.01
    cam.dof.use_dof = True; cam.dof.focus_distance = dist * 0.99; cam.dof.aperture_fstop = 5.6
    r = scene.render; r.engine = 'CYCLES'; r.film_transparent = False
    scene.cycles.samples = 48 if FAST else 36; scene.cycles.use_denoising = True; scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    scene.cycles.max_bounces = 5; scene.cycles.adaptive_threshold = 0.04
    scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = 0.8
    r.image_settings.file_format = 'PNG'; r.filepath = f'{SCR}/out/{name}.png'
    bpy.ops.render.render(write_still=True)
    print('DONE', name)


for scene_name in sys.argv[2:] or SCENES:
    build(scene_name)
