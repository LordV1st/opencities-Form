"""Builds the cabin of the lift into the ground, and three meters of what is fixed to the wall of its shaft. Meters, z up, north is +y.

    python3 cage.py FOLDER_OF_SCANS cage-1024.glb 1024

The scans of green_metal_rust, metal_plate_02 and oak_wood_planks come from fetch.py. gltfpack -c -kn -km then makes places/de/oelde/shaft/kit.glb of it, and kit-small.glb of the one with 512.
"""
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix
tex, out, SIDE = sys.argv[1], sys.argv[2], int(sys.argv[3])
def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True)
def picture(name, noncolor=False):
    im = bpy.data.images.load(f'{tex}/{name}.jpg'); im.scale(SIDE, SIDE)
    if noncolor: im.colorspace_settings.name = 'Non-Color'
    return im
def surface(name, scan, metal, rough, tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = next(x for x in n.nodes if x.type == 'BSDF_PRINCIPLED')
    if scan:
        c = n.nodes.new('ShaderNodeTexImage'); c.image = picture(scan + '_diff'); n.links.new(c.outputs[0], b.inputs['Base Color'])
        t = n.nodes.new('ShaderNodeTexImage'); t.image = picture(scan + '_nor', True); nm = n.nodes.new('ShaderNodeNormalMap'); n.links.new(t.outputs[0], nm.inputs['Color']); n.links.new(nm.outputs[0], b.inputs['Normal'])
    else: b.inputs['Base Color'].default_value = (*tint, 1)
    if scan and tint:
        x = n.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*tint, 1); n.links.new(c.outputs[0], x.inputs[6]); n.links.new(x.outputs[2], b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    return m
class Kit:
    def __init__(self): self.parts = {}
    def mesh(self, mat): return self.parts.setdefault(mat, bmesh.new())
    def box(self, mat, size, at, turn=None, bevel=0.003):
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=size, verts=b.verts)
        if bevel: bmesh.ops.bevel(b, geom=b.edges[:], offset=bevel, segments=1, affect='EDGES')
        self.put(mat, b, Matrix.Translation(at) @ (turn or Matrix()))
    def rod(self, mat, a, b_, r, n=10):
        a, b_ = Vector(a), Vector(b_); b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=True, segments=n, radius1=r, radius2=r, depth=(b_ - a).length)
        for f in b.faces: f.smooth = len(f.verts) == 4
        self.put(mat, b, Matrix.Translation((a + b_) / 2) @ (b_ - a).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    def ring(self, mat, profile, z=0, n=72, smooth=False, start=0, end=360):
        """A profile of [radius, height] corners, swept around the middle."""
        b = bmesh.new(); whole = end - start >= 360; k = n if whole else n + 1; rows = []
        for i in range(k):
            a = math.radians(start + (end - start) * i / n); rows.append([b.verts.new((math.sin(a) * r, math.cos(a) * r, z + h)) for r, h in profile])
        uv = b.loops.layers.uv.new('UVMap'); m = len(profile); long = [0]
        for i in range(m): p, q = profile[i], profile[(i + 1) % m]; long.append(long[-1] + math.dist(p, q))
        R = max(r for r, _ in profile)
        for i in range(n):
            A, B = rows[i], rows[(i + 1) % k]
            for j in range(m):
                q = (j + 1) % m; f = b.faces.new((A[j], A[q], B[q], B[j])); f.smooth = smooth
                x0, x1 = [math.radians((end - start) * t / n) * R for t in (i, i + 1)]
                for l, c in zip(f.loops, ((x0, long[j]), (x0, long[j + 1]), (x1, long[j + 1]), (x1, long[j]))): l[uv].uv = c
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        self.put(mat, b, Matrix(), False)
    def put(self, mat, b, m, project=True):
        b.transform(m); b.normal_update(); uv = b.loops.layers.uv.verify()
        if project:
            for f in b.faces:
                n = f.normal; ax = max(range(3), key=lambda i: abs(n[i])); u, v = ((1, 2), (0, 2), (0, 1))[ax]
                for l in f.loops: l[uv].uv = (l.vert.co[u] * 0.8, l.vert.co[v] * 0.8)
        me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); self.mesh(mat).from_mesh(me); bpy.data.meshes.remove(me)
    def place(self, name, mats):
        top = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(top)
        for k, b in self.parts.items():
            me = bpy.data.meshes.new(k); b.to_mesh(me); me.materials.append(mats[k]); o = bpy.data.objects.new(f'{name}-{k}', me); o.parent = top; bpy.context.scene.collection.objects.link(o)
        print('OK', name, {k: len(b.faces) for k, b in self.parts.items()})
def around(r, deg, z=0): a = math.radians(deg); return Vector((math.sin(a) * r, math.cos(a) * r, z))
def face(deg): return Matrix.Rotation(-math.radians(deg), 4, 'Z')

def mats(): return {'paint': surface('paint', 'green_metal_rust', 0.25, 0.58, (0.42, 0.4, 0.42)), 'steel': surface('steel', 'metal_plate_02', 0.85, 0.45), 'wood': surface('wood', 'oak_wood_planks', 0, 0.5, (0.42, 0.34, 0.27)), 'glass': surface('glass', None, 0, 0.3, (1, 0.8, 0.55)), 'rubber': surface('rubber', None, 0, 0.7, (0.02, 0.02, 0.022))}

R = 1.75
fresh(); MATS = mats(); k = Kit()
# The floor: a grid that people can look through, on two pairs of beams, in a ring.
k.ring('paint', [(R, -0.17), (R, 0.012), (R - 0.012, 0.012), (R - 0.012, -0.012), (R - 0.09, -0.012), (R - 0.09, -0.022), (R - 0.02, -0.022), (R - 0.02, -0.15), (R - 0.09, -0.15), (R - 0.09, -0.17)])
pitch = 0.045
i = -int(R / pitch)
while i * pitch < R:
    x = i * pitch; half = math.sqrt(max(0, (R - 0.02) ** 2 - x * x))
    if half > 0.05: k.box('steel', (0.004, 2 * half, 0.034), (x, 0, -0.005), bevel=0)
    i += 1
i = -int(R / 0.11)
while i * 0.11 < R:
    y = i * 0.11; half = math.sqrt(max(0, (R - 0.02) ** 2 - y * y))
    if half > 0.05: k.box('steel', (2 * half, 0.007, 0.012), (0, y, 0.004), bevel=0)
    i += 1
for s in (-0.55, 0.55):
    l = 2 * math.sqrt((R - 0.03) ** 2 - s * s)
    for z, w, h in ((-0.05, 0.1, 0.01), (-0.2, 0.1, 0.01), (-0.125, 0.008, 0.15)): k.box('paint', (w, l, h), (s, 0, z)); k.box('paint', (l, w, h), (0, s, z - 0.004))
# A railing with a rail of oak.
k.ring('paint', [(R + 0.003, 0.012), (R + 0.003, 0.13), (R - 0.003, 0.13), (R - 0.003, 0.012)])
for z in (0.32, 0.52, 0.72, 0.92): k.ring('steel', [(R - 0.02 + 0.008 * math.cos(a), z + 0.008 * math.sin(a)) for a in [j * math.pi / 3 for j in range(6)]], smooth=True)
k.ring('paint', [(R + 0.012, 1.04), (R + 0.012, 1.05), (R - 0.052, 1.05), (R - 0.052, 1.04)])
k.ring('wood', [(R - 0.02 + 0.036 * math.cos(a), 1.078 + 0.029 * math.sin(a)) for a in [(j + 0.5) * math.pi / 6 for j in range(12)]], smooth=True, n=96)
POSTS = [22.5 + 45 * j for j in range(8)]
for d in POSTS:
    k.box('paint', (0.045, 0.045, 1.04), around(R - 0.02, d, 0.52), face(d))
    k.box('steel', (0.10, 0.012, 0.12), around(R + 0.006, d, 0.05), face(d))
    for x in (-0.034, 0.034):
        p = around(R + 0.014, d, 0.08) + face(d) @ Vector((x, 0, 0)); k.rod('steel', p, p + around(0.014, d), 0.011, 6)
# Four columns carry the roof.
TOP = 2.7
for d in (67.5, 112.5, 247.5, 292.5):
    k.rod('paint', around(R - 0.02, d, 1.05), around(R - 0.02, d, TOP), 0.034, 16)
    for z in (1.12, TOP - 0.03): k.rod('steel', around(R - 0.02, d, z - 0.02), around(R - 0.02, d, z + 0.02), 0.046, 16)
    for s in (-1, 1): k.rod('paint', around(R - 0.02, d, TOP - 0.42), around(R - 0.03, d + s * 12, TOP), 0.014, 8)
k.ring('paint', [(R + 0.02, TOP), (R + 0.02, TOP + 0.14), (R - 0.06, TOP + 0.14), (R - 0.06, TOP + 0.128), (R + 0.008, TOP + 0.128), (R + 0.008, TOP + 0.012), (R - 0.06, TOP + 0.012), (R - 0.06, TOP)])
for d in range(0, 360, 45):
    a, b = around(R - 0.03, d + 22.5, TOP + 0.06), around(0.16, d + 22.5, TOP + 0.42); mid = (a + b) / 2; way = (b - a)
    turn = way.to_track_quat('Y', 'Z').to_matrix().to_4x4()
    for z, w, h in ((0.05, 0.07, 0.008), (-0.05, 0.07, 0.008), (0, 0.007, 0.1)): k.box('paint', (w, way.length, h), mid + turn @ Vector((0, 0, z)), turn)
k.ring('steel', [(R - 0.02, TOP + 0.145), (0.12, TOP + 0.51), (0.12, TOP + 0.515), (R - 0.02, TOP + 0.15)], n=16)
k.rod('paint', (0, 0, TOP + 0.3), (0, 0, TOP + 0.62), 0.17, 24); k.rod('steel', (0, 0, TOP + 0.6), (0, 0, TOP + 0.95), 0.07, 20)
# Lamps in cages, below the edge of the roof, between the columns and over the wide openings.
for d in (0, 45, 90, 135, 180, 225, 270, 315):
    p = around(R - 0.02, d, TOP); f = face(d)
    k.rod('steel', p, p - Vector((0, 0, 0.05)), 0.052, 20)
    k.rod('glass', p - Vector((0, 0, 0.05)), p - Vector((0, 0, 0.145)), 0.036, 16)
    for j in range(6):
        a = j * math.pi / 3; o = Vector((math.cos(a) * 0.047, math.sin(a) * 0.047, 0)); k.rod('steel', p + o - Vector((0, 0, 0.045)), p + o * 0.9 - Vector((0, 0, 0.15)), 0.0032, 5); k.rod('steel', p + o * 0.9 - Vector((0, 0, 0.15)), p - Vector((0, 0, 0.168)), 0.0032, 5)
    for z in (0.08, 0.115):
        for j in range(12): a, b = [Vector((math.cos(t * math.pi / 6) * 0.046, math.sin(t * math.pi / 6) * 0.046, -z)) for t in (j, j + 1)]; k.rod('steel', p + a, p + b, 0.0026, 5)
# Rollers that run along the rails of the shaft.
for d in (90, 270):
    f = face(d)
    for z in (0.02, TOP + 0.07):
        k.box('paint', (0.2, 0.36, 0.016), around(1.92, d, z), f); k.box('paint', (0.016, 0.36, 0.09), around(1.92, d, z + 0.05) + f @ Vector((0.09, 0, 0)), f); k.box('paint', (0.016, 0.36, 0.09), around(1.92, d, z + 0.05) + f @ Vector((-0.09, 0, 0)), f)
        a = around(2.14, d, z + 0.06); k.rod('steel', a + f @ Vector((-0.09, 0, 0)), a + f @ Vector((0.09, 0, 0)), 0.018, 10); k.rod('rubber', a + f @ Vector((-0.035, 0, 0)), a + f @ Vector((0.035, 0, 0)), 0.13, 28); k.rod('steel', a + f @ Vector((-0.038, 0, 0)), a + f @ Vector((0.038, 0, 0)), 0.075, 20)
# A box with a lever, on the railing.
p = around(R - 0.13, 157.5, 0.86); f = face(157.5)
k.box('paint', (0.22, 0.13, 0.34), p, f, 0.008); k.rod('steel', p + f @ Vector((0.125, 0, 0.03)), p + f @ Vector((0.16, 0, 0.03)), 0.02, 12); k.rod('steel', p + f @ Vector((0.15, 0, 0.03)), p + f @ Vector((0.15, -0.12, 0.2)), 0.009, 8); k.rod('rubber', p + f @ Vector((0.15, -0.115, 0.19)), p + f @ Vector((0.15, -0.15, 0.25)), 0.02, 12)
k.place('cage', MATS)

# What is fixed to the wall: two rails that lead the cabin, pipes and cables. It repeats every three meters.
k = Kit(); H = 3.0; W = 3.75
for d in (90, 270):
    f = face(d)
    for y, w, h in ((-0.075, 0.16, 0.012), (0.075, 0.16, 0.012)): k.box('steel', (w, h, H), around(2.35, d, H / 2) + f @ Vector((0, y, 0)), f, 0)
    k.box('steel', (0.009, 0.15, H), around(2.35, d, H / 2), f, 0)
    for s in (-1, 1): k.box('paint', (0.09, W - 2.43, 0.012), around((W + 2.43) / 2, d, 1.5) + f @ Vector((s * 0.12, 0, 0.05)), f); k.box('paint', (0.012, W - 2.43, 0.1), around((W + 2.43) / 2, d, 1.5) + f @ Vector((s * 0.12, 0, 0)), f)
    k.box('paint', (0.36, 0.016, 0.2), around(2.435, d, 1.5), f)
    for x in (-0.13, 0.13):
        for z in (-0.06, 0.06): p = around(2.425, d, 1.5 + z) + f @ Vector((x, 0, 0)); k.rod('steel', p, p - around(0.018, d), 0.014, 6)
for d, r in ((128, 0.11), (139, 0.055)):
    p = around(3.05, d); k.rod('paint', p, p + Vector((0, 0, H)), r, 20)
    for z in (0.0, 0.03): k.rod('steel', p + Vector((0, 0, 2.2 + z)), p + Vector((0, 0, 2.226 + z)), r + 0.05, 20)
    for j in range(8): a = j * math.pi / 4; o = Vector((math.cos(a), math.sin(a), 0)) * (r + 0.032); k.rod('steel', p + o + Vector((0, 0, 2.18)), p + o + Vector((0, 0, 2.276)), 0.008, 6)
    k.box('paint', (2 * r + 0.1, W - 3.05, 0.05), around((W + 3.05) / 2, d, 0.7), face(d))
    k.rod('steel', p + Vector((0, 0, 0.68)), p + Vector((0, 0, 0.72)), r + 0.012, 20)
for j, (d, r) in enumerate(((228, 0.028), (229.6, 0.02), (231, 0.026), (232.4, 0.016))):
    pts = [around(3.14 + 0.05 * math.sin(math.pi * t / 8) ** 2, d + 0.4 * math.sin(j + math.pi * t / 4), H * t / 8) for t in range(9)]
    for a, b in zip(pts, pts[1:]): k.rod('rubber', a, b, r, 9)
k.box('steel', (0.34, 0.03, 0.05), around(3.19, 230.2, 0.0), face(230.2)); k.box('steel', (0.05, W - 3.2, 0.05), around((W + 3.2) / 2, 230.2, 0.0), face(230.2))
k.place('fittings', MATS)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='WEBP', export_image_quality=80)
