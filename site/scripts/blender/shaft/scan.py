"""Makes light copies of the scans of finds: fewer triangles, one new picture with their colors, and one with the bumps that the triangles lost.

    python3 scan.py FOLDER_OF_SCANS OUT_FOLDER finds.json [flint coal ...]

Each scan is a .glb named after its `uid` on Sketchfab, which people download there with their own account. eigene-seite/seite/tiefe.js names their makers and licenses.
In finds.json, `faces` is how many triangles are left, `rough` and `metal` say how the surface shines, `crop` cuts a box out, and `paint` gives a color to a scan without one.
"""
import bpy, bmesh, sys, math, time, os, json, glob
from mathutils import Vector, Matrix, Euler
src, out = sys.argv[1], sys.argv[2]
want = json.load(open(sys.argv[3]))
for w in want:
    if len(sys.argv) > 4 and w['id'] not in sys.argv[4:]: continue
    t = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    f = glob.glob(f"{src}/{w['uid']}*.glb")[0]
    bpy.ops.import_scene.gltf(filepath=f, merge_vertices=True)
    ms = [o for o in s.objects if o.type == 'MESH' and len(o.data.polygons) > 200]
    for o in s.objects: o.select_set(o in ms)
    bpy.context.view_layer.objects.active = ms[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    if len(ms) > 1: bpy.ops.object.join()
    hi = bpy.context.view_layer.objects.active
    for o in [o for o in s.objects if o is not hi]: bpy.data.objects.remove(o)
    # Turned upright, in the middle, and one meter long.
    hi.matrix_world = Euler([math.radians(a) for a in w.get('turn', [0, 0, 0])]).to_matrix().to_4x4() @ hi.matrix_world
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = hi.data
    co = [v.co for v in me.vertices]
    lo = Vector([min(c[i] for c in co) for i in range(3)]); up = Vector([max(c[i] for c in co) for i in range(3)])
    k = 1 / max(up - lo) if not w.get('real') else 1
    me.transform(Matrix.Scale(k, 4) @ Matrix.Translation(-(lo + up) / 2)); size = (up - lo) * k
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
    if 'crop' in w:
        a, b = w['crop']; bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if any(not a[i] <= v.co[i] <= b[i] for i in range(3))], context='VERTS'); bm.to_mesh(me); bm.free()
    # Every picture as light, so that baking copies its colors as they are.
    for m in me.materials:
        n = m.node_tree; tex = [x for x in n.nodes if x.type == 'TEX_IMAGE' and x.image and x.image.colorspace_settings.name == 'sRGB']
        o = next(x for x in n.nodes if x.type == 'OUTPUT_MATERIAL' ); e = n.nodes.new('ShaderNodeEmission')
        if tex: n.links.new(tex[0].outputs[0], e.inputs[0])
        elif 'paint' in w: e.inputs[0].default_value = (*w['paint'], 1)
        n.links.new(e.outputs[0], o.inputs[0])
    lowm = me.copy(); low = bpy.data.objects.new(w['id'], lowm); s.collection.objects.link(low)
    d = low.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, w['faces'] / len(me.polygons))
    for o in s.objects: o.select_set(o is low)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.modifier_apply(modifier='d')
    lowm = low.data
    while lowm.uv_layers: lowm.uv_layers.remove(lowm.uv_layers[0])
    lowm.uv_layers.new(name='UVMap'); lowm.materials.clear()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False) if w.get('normals') else None
    bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.0015, area_weight=0.3); bpy.ops.object.mode_set(mode='OBJECT')
    for p in lowm.polygons: p.use_smooth = True
    mat = bpy.data.materials.new('scan'); mat.use_nodes = True; lowm.materials.append(mat); n = mat.node_tree; b = next(x for x in n.nodes if x.type == 'BSDF_PRINCIPLED')
    side = w.get('side', 2048)
    img = {}
    for kind in ('color', 'bumps'):
        im = bpy.data.images.new(kind, side, side); im.colorspace_settings.name = 'sRGB' if kind == 'color' else 'Non-Color'
        x = n.nodes.new('ShaderNodeTexImage'); x.image = im; img[kind] = x
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 1; s.cycles.use_denoising = False
    s.render.bake.use_selected_to_active = True; s.render.bake.cage_extrusion = 0.02; s.render.bake.max_ray_distance = 0.05; s.render.bake.margin = 8
    hi.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active = low
    for kind, what in (('color', 'EMIT'), ('bumps', 'NORMAL')):
        n.nodes.active = img[kind]
        if what == 'NORMAL': s.cycles.samples = 4
        bpy.ops.object.bake(type=what)
    n.links.new(img['color'].outputs[0], b.inputs['Base Color'])
    nm = n.nodes.new('ShaderNodeNormalMap'); n.links.new(img['bumps'].outputs[0], nm.inputs['Color']); n.links.new(nm.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = w.get('rough', 0.75); b.inputs['Metallic'].default_value = w.get('metal', 0)
    bpy.data.objects.remove(hi)
    bpy.ops.export_scene.gltf(filepath=f"{out}/{w['id']}.glb", export_format='GLB', export_image_format='WEBP', export_image_quality=w.get('quality', 82), use_selection=True, export_tangents=False, export_apply=True)
    print('OK', w['id'], [round(x, 2) for x in size], len(lowm.polygons), round(os.path.getsize(f"{out}/{w['id']}.glb") / 1e6, 2), 'MB', round(time.time() - t), 's', flush=True)
