"""Turns the pieces of a monument into light files: few triangles, and pictures that keep the color, the shade and the fine shapes of the full model.

`pack` writes two files for each monument: <name>-rundum.glb for the view that people turn around, and <name>-karte.glb for the map.
Afterwards `node eigene-seite/rundum.mjs` makes the first one small, and `npm run landmark` puts the second one on the map.
"""
import bpy
import numpy as np

from denkmal_kit import joined, linear


def triangles(ob):
    ob.data.calc_loop_triangles()
    return len(ob.data.loop_triangles)


def light(ob, budget):
    """A copy with at most `budget` triangles, in the place of the original."""
    copy = ob.copy()
    copy.data = ob.data.copy()
    bpy.context.scene.collection.objects.link(copy)
    n = triangles(copy)
    if n > budget:
        m = copy.modifiers.new("fewer", "DECIMATE")
        m.ratio = budget / n
        with bpy.context.temp_override(object=copy, active_object=copy):
            bpy.ops.object.modifier_apply(modifier=m.name)
    copy.data.materials.clear()
    # The world's own frame, so that joined pieces stay where they are.
    copy.data.transform(copy.matrix_world)
    copy.matrix_world.identity()
    copy.data.shade_smooth() if n > 2000 else copy.data.shade_auto_smooth(angle=0.6) if hasattr(copy.data, "shade_auto_smooth") else None
    return copy


def only(obs, active):
    for o in bpy.context.view_layer.objects:
        o.select_set(o in obs)
    bpy.context.view_layer.objects.active = active


def unwrap(ob, margin):
    only([ob], ob)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=margin, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=margin, rotate=True, shape_method="AABB" if len(ob.data.polygons) > 3000 else "CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")


def glow(mats, on):
    """Shows only the plain color of the materials, or their real look again."""
    for m in mats:
        t = m.node_tree
        out, body = (next(n for n in t.nodes if n.type == k) for k in ("OUTPUT_MATERIAL", "BSDF_PRINCIPLED"))
        lamp = next((n for n in t.nodes if n.type == "EMISSION"), None) or t.nodes.new("ShaderNodeEmission")
        src = body.inputs["Base Color"]
        if src.is_linked:
            t.links.new(src.links[0].from_socket, lamp.inputs[0])
        else:
            lamp.inputs[0].default_value = src.default_value
        t.links.new((lamp if on else body).outputs[0], out.inputs[0])


def baked(low, high, size, name, reach, normals=True, shade=0.6):
    """Bakes what the full pieces look like onto the light one, and gives back its new material."""
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "GPU"
    s.render.bake.use_selected_to_active, s.render.bake.cage_extrusion, s.render.bake.max_ray_distance = True, reach, reach * 3
    s.render.bake.margin, s.render.bake.margin_type = 32, "EXTEND"
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    t = mat.node_tree
    body = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")
    low.data.materials.clear()
    low.data.materials.append(mat)
    only([*high, low], low)
    images = {}
    mats = {m for o in high for m in o.data.materials}
    for kind, samples in (("EMIT", 4), ("AO", 20), *((("NORMAL", 4),) if normals else ())):
        im = bpy.data.images.new(f"{name}-{kind.lower()}", size, size, alpha=False, float_buffer=False)
        if kind != "EMIT":
            im.colorspace_settings.name = "Non-Color"
        node = t.nodes.new("ShaderNodeTexImage")
        node.image = im
        t.nodes.active = node
        s.cycles.samples = samples
        glow(mats, kind == "EMIT")
        bpy.ops.object.bake(type=kind)
        images[kind] = (im, node)
    glow(mats, False)
    # The shade of roofs and folds goes into the color, so that a phone needs no light for it.
    color, ao = (np.empty(size * size * 4, np.float32) for _ in range(2))
    images["EMIT"][0].pixels.foreach_get(color)
    images["AO"][0].pixels.foreach_get(ao)
    color, ao = color.reshape(-1, 4), ao.reshape(-1, 4)
    color[:, :3] *= 1 - shade * (1 - ao[:, :3])
    images["EMIT"][0].pixels.foreach_set(color.ravel())
    images["EMIT"][0].update()
    images["EMIT"][0].pack()
    t.links.new(images["EMIT"][1].outputs[0], body.inputs["Base Color"])
    t.nodes.remove(images["AO"][1])
    body.inputs["Metallic"].default_value = 0.0
    if normals:
        images["NORMAL"][0].pack()
        n = t.nodes.new("ShaderNodeNormalMap")
        t.links.new(images["NORMAL"][1].outputs[0], n.inputs["Color"])
        t.links.new(n.outputs[0], body.inputs["Normal"])
    return mat


def fewer(parts, budget):
    """Shares `budget` triangles among pieces: those with few keep theirs, and the soft ones share the rest by the root of their size."""
    n = {p: triangles(p) for p in parts}
    small = [p for p in parts if n[p] < 1500]
    rest = max(2000, budget - sum(n[p] for p in small))
    big = [p for p in parts if p not in small]
    weigh = {p: n[p] ** 0.6 for p in big}
    total = sum(weigh.values()) or 1
    return [light(p, n[p] if p in small else max(400, int(rest * weigh[p] / total))) for p in parts]


def write(file, obs):
    only(obs, obs[0])
    bpy.ops.export_scene.gltf(filepath=file, export_format="GLB", use_selection=True, export_image_format="AUTO", export_yup=True, export_apply=True, export_animations=False, export_skins=False, export_morph=False, export_extras=False)


def pack(folder, name, groups, rough, sizes=(1536, 1024), budgets=(34000, 22000), map_budget=9000, map_size=1024, turning=True):
    """`groups` are lists of pieces that share a picture: first the figure, then the rest. `rough` is how rough each group looks. Without `turning` it makes only the file for the map."""
    said, lows = {}, []
    for i, parts in enumerate(groups if turning else []):
        low = joined(f"{name}-{i}", fewer(parts, budgets[i]))
        unwrap(low, 0.003)
        mat = baked(low, parts, sizes[i], f"{name}-{i}", 0.004)
        next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Roughness"].default_value = rough[i]
        # A finished copy lies exactly on its original, and would shade it black in the next picture.
        low.hide_render = True
        lows.append(low)
        said[low.name] = triangles(low)
    if lows:
        write(f"{folder}/{name}-rundum.glb", lows)
    # What only the turning view needs, such as a piece of the wall behind, stays off the map.
    every = [p for g in groups for p in g if not p.name.startswith("rundum")]
    # Walls and roofs that the map's own shader draws keep one plain color, and stay sharp from any distance.
    drawn = [p for p in every if p.data.materials[0].get("map")]
    seen = [p for p in every if p not in drawn]
    flat = []
    for kind in sorted({p.data.materials[0].name for p in drawn}):
        own = [p for p in drawn if p.data.materials[0].name == kind]
        ob, (look, color) = joined(f"{name}-{kind}", fewer(own, map_budget)), own[0].data.materials[0]["map"].split()
        mat = bpy.data.materials.new(look)
        mat.use_nodes = True
        next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = linear(color)
        ob.data.materials.clear()
        ob.data.materials.append(mat)
        ob.hide_render = True
        flat.append(ob)
    one = joined(f"{name}-karte", fewer(seen, map_budget))
    unwrap(one, 0.004)
    baked(one, seen, map_size, "picture", 0.008, normals=False, shade=0.55)
    said[one.name] = triangles(one) + sum(triangles(o) for o in flat)
    write(f"{folder}/{name}-karte.glb", [one, *flat])
    for o in (*lows, *flat, one):
        o.hide_render = True
        o.hide_set(True)
    return said
