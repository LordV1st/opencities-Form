"""Turns an animal into a light file for the view that people can turn around: few triangles, pictures with its colors and fine shapes, and hair that the viewer draws.

Each corner keeps the way its hair lies and how long it is, in `_FUR`: a direction and a length, where 1 is the longest hair of the animal. The mesh is named after that length, as in "fell-21" for 21 mm.
Afterwards `node eigene-seite/rundum.mjs` makes the file small.
"""
import math

import bpy
import numpy as np
from mathutils import Matrix

from denkmal_kit import cloud, dress
from denkmal_packen import looks, only, unwrap
from tier_kit import combed, strands, units


def numbers(data, key, wide, kind=np.float32):
    out = np.empty(len(data) * wide, kind)
    data.foreach_get(key, out)
    return out.reshape(-1, wide) if wide > 1 else out


def paper(ob, size, margin=20):
    """For every point of the picture that the model uses: where it lies on the model, and which way it looks. Comes back with the points' places in the picture."""
    me = ob.data
    me.calc_loop_triangles()
    loops, corner = numbers(me.loop_triangles, "loops", 3, np.int32), numbers(me.loop_triangles, "vertices", 3, np.int32)
    uv, co, no = numbers(me.uv_layers.active.data, "uv", 2)[loops] * size - 0.5, numbers(me.vertices, "co", 3)[corner], numbers(me.vertices, "normal", 3)[corner]
    P, N, seen = np.zeros((size, size, 3), np.float32), np.zeros((size, size, 3), np.float32), np.zeros((size, size), bool)
    lo, hi = np.floor(uv.min(1)).astype(int), np.ceil(uv.max(1)).astype(int)
    a, b, c = uv[:, 0], uv[:, 1], uv[:, 2]
    area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
    # Triangles of about the same size are filled in together.
    span = np.maximum(hi - lo, 1).max(1) + 1
    for w in np.unique(2 ** np.ceil(np.log2(span)).astype(int)):
        i = np.flatnonzero((2 ** np.ceil(np.log2(span)).astype(int) == w) & (np.abs(area) > 1e-9))
        gy, gx = np.mgrid[0:w + 1, 0:w + 1].reshape(2, -1)
        for part in np.array_split(i, max(1, len(i) * len(gx) // 4_000_000)):
            x, y = lo[part, 0:1] + gx, lo[part, 1:2] + gy
            wb = ((x - a[part, 0:1]) * (c[part, 1:2] - a[part, 1:2]) - (c[part, 0:1] - a[part, 0:1]) * (y - a[part, 1:2])) / area[part, None]
            wc = ((b[part, 0:1] - a[part, 0:1]) * (y - a[part, 1:2]) - (x - a[part, 0:1]) * (b[part, 1:2] - a[part, 1:2])) / area[part, None]
            wa = 1 - wb - wc
            on = (np.minimum(np.minimum(wa, wb), wc) > -0.02) & (x >= 0) & (y >= 0) & (x < size) & (y < size)
            t, k = np.nonzero(on)
            f, m = part[t], np.stack([wa[t, k], wb[t, k], wc[t, k]], 1)[:, :, None]
            P[y[t, k], x[t, k]], N[y[t, k], x[t, k]], seen[y[t, k], x[t, k]] = (co[f] * m).sum(1), (no[f] * m).sum(1), True
    # Triangles that are too small to meet a point take the one they lie in.
    x, y = (np.clip(np.round(uv.mean(1)[:, i]).astype(int), 0, size - 1) for i in (0, 1))
    lost = ~seen[y, x]
    P[y[lost], x[lost]], N[y[lost], x[lost]], seen[y[lost], x[lost]] = co[lost].mean(1), no[lost].mean(1), True
    # The edges of every patch grow outward, so that no seam shows when the picture is seen small.
    for _ in range(margin):
        for ax, by in ((0, 1), (0, -1), (1, 1), (1, -1)):
            new = np.roll(seen, by, ax) & ~seen
            P[new], N[new] = np.roll(P, by, ax)[new], np.roll(N, by, ax)[new]
            seen = seen | new
    at = np.nonzero(seen)
    n = N[at]
    return P[at], n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6), at


def picture(name, size, at, color):
    """A picture from colors as light. Blender turns them into the usual tones."""
    full = np.zeros((size, size, 4), np.float32)
    full[..., 3] = 1
    full[..., :3] = color.mean(0)
    full[at] = np.c_[color, np.ones(len(color))]
    c = np.clip(full[..., :3], 0, 1)
    full[..., :3] = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    im = bpy.data.images.new(name, size, size, alpha=False)
    im.pixels.foreach_set(full.ravel())
    im.update()
    im.pack()
    return im


def light(ob, budget, fine=None, grit=0.0004):
    """A copy with at most `budget` triangles. `fine(p)` says from 0 to 1 where it has to stay finer, and `grit` how many meters the corners may move for that."""
    copy = ob.copy()
    copy.data = ob.data.copy()
    bpy.context.scene.collection.objects.link(copy)
    m = copy.modifiers.new("fewer", "DECIMATE")
    m.ratio = min(1, budget / (2 * len(ob.data.polygons)))
    if fine:
        # Where skin is flat, the modifier would leave hardly any corners, and the outline would look angular. A little noise keeps them there.
        p = numbers(copy.data.vertices, "co", 3)
        copy.data.vertices.foreach_set("co", (p + np.random.default_rng(1).normal(0, grit, p.shape)).astype(np.float32).ravel())
        g = copy.vertex_groups.new(name="coarse")
        keep = np.round(1 - fine(p), 2)
        for w in np.unique(keep):
            g.add(np.flatnonzero(keep == w).tolist(), float(w), "REPLACE")
        m.vertex_group, m.vertex_group_factor = g.name, 2.0
    with bpy.context.temp_override(object=copy, active_object=copy):
        bpy.ops.object.modifier_apply(modifier=m.name)
        if fine:
            # Slivers would each get their own patch in the picture, so the corners first move apart.
            even = copy.modifiers.new("even", "SMOOTH")
            even.factor, even.iterations = 0.5, 4
            bpy.ops.object.modifier_apply(modifier=even.name)
            back = copy.modifiers.new("back", "SHRINKWRAP")
            back.target = ob
            bpy.ops.object.modifier_apply(modifier=back.name)
    copy.vertex_groups.clear()
    copy.data.materials.clear()
    copy.data.shade_smooth()
    return copy


def bake(low, high, size, kind, samples, reach):
    """One picture of what the fine model looks like on the light one: its fine shapes (NORMAL), its colors (DIFFUSE) or how much light reaches a spot (AO)."""
    s = bpy.context.scene
    s.render.engine, s.cycles.samples = "CYCLES", samples
    b = s.render.bake
    b.use_selected_to_active, b.cage_extrusion, b.max_ray_distance, b.margin, b.margin_type = True, reach, reach * 3, 16, "EXTEND"
    # Dark colors would fall into steps without the longer numbers.
    im = bpy.data.images.new(f"{low.name}-{kind.lower()}", size, size, alpha=False, float_buffer=kind == "DIFFUSE")
    im.colorspace_settings.name = "Non-Color"
    t = low.data.materials[0].node_tree
    node = t.nodes.new("ShaderNodeTexImage")
    node.image = im
    t.nodes.active = node
    only([high, low], low)
    bpy.ops.object.bake(type=kind)
    im.pack()
    return node


def material(name, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    body = looks(m)
    body.inputs["Roughness"].default_value, body.inputs["Metallic"].default_value = rough, 0.0
    return m, body


def colored(m, body, im):
    """Gives a material its colors from a picture."""
    node = m.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = im
    m.node_tree.links.new(node.outputs[0], body.inputs["Base Color"])


def shaped(low, high, size, reach, body):
    """Gives a light copy the fine shapes of the part that it was made from."""
    t = low.data.materials[0].node_tree
    turn = t.nodes.new("ShaderNodeNormalMap")
    t.links.new(bake(low, high, size, "NORMAL", 4, reach).outputs[0], turn.inputs["Color"])
    t.links.new(turn.outputs[0], body.inputs["Normal"])


def furred(low, coat, lying=True):
    """Writes down how long the hair is at every corner and which way it lies there, as `coat(p, n)` says it. fell.js lets it grow. `lying` hair follows the skin, and other hair stands off."""
    no = numbers(low.data.vertices, "normal", 3)
    _, long, way = coat(numbers(low.data.vertices, "co", 3), no)
    most = float(long.max())
    low.name = f"fell-{round(most * 1000)}"
    fur = low.data.attributes.get("_FUR") or low.data.attributes.new("_FUR", "FLOAT_COLOR", "POINT")
    fur.data.foreach_set("color", np.c_[combed(way, no) if lying else units(way), long / most].astype(np.float32).ravel())


def flat(ob, margin):
    """Lays the skin of a part out flat. Where an arm hangs before a chest and both face the same way, they would land on each other and share their colors, so such spots get a place of their own."""
    unwrap(ob, margin)
    only([ob], ob)
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    for _ in range(4):
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_mode(type="FACE")
        bpy.ops.mesh.select_all(action="DESELECT")
        bpy.ops.uv.select_overlap()
        bpy.ops.object.mode_set(mode="OBJECT")
        twice = int(numbers(ob.data.polygons, "select", 1, bool).sum())
        if not twice:
            break
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=margin, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(margin=margin, rotate=True)
        bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.scene.tool_settings.use_uv_select_sync = False


def dressed(high, budget, size, name, paint, rough, shade=0.55, reach=0.003, fine=None, grit=0.0004):
    """A light copy of a finely modeled part. `paint(p, n)` gives the color of every spot, and with hair also its length and way."""
    low = light(high, budget, fine, grit)
    low.name = name
    flat(low, 0.005)
    if not high.data.materials:
        high.data.materials.append(material(f"{name}-plain", 1)[0])
    mat, body = material(name, rough)
    t = mat.node_tree
    dress(low, mat)
    dark = bake(low, high, size, "AO", 24, reach)
    ao = np.empty(size * size * 4, np.float32)
    dark.image.pixels.foreach_get(ao)
    t.nodes.remove(dark)
    shaped(low, high, size, reach, body)

    p, n, at = paper(low, size)
    said = paint(p, n)
    color, long, way = said if isinstance(said, tuple) else (said, None, None)
    if long is not None:
        way = combed(way, n)
        fine, tuft = strands(p, way, long, 0.0009, 1), strands(p, way, long * 1.6, 0.0040, 2)
        color = color * (1 + (0.24 * fine + 0.13 * tuft) * np.minimum(long / 0.003, 1) + 0.05 * cloud(*p.T, 0.05, 9))[:, None]
    # Hollows such as the inside of an ear and the spots between legs stay a little darker.
    color = color * (1 - shade * (1 - ao.reshape(size, size, 4)[at][:, :1]))
    colored(mat, body, picture(f"{name}-color", size, at, color))
    if long is not None:
        furred(low, paint)
    low.hide_render = True
    return low


def cutout(name, full, rough, clear=False):
    """A material from a picture whose fourth layer says where the part ends, for feathers and wings, or with `clear` how much one sees through it. `full` holds colors as light, height by width by 4."""
    c = np.clip(full[..., :3], 0, 1)
    im = bpy.data.images.new(f"{name}-color", full.shape[1], full.shape[0], alpha=True)
    im.pixels.foreach_set(np.concatenate([np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055), full[..., 3:]], 2).astype(np.float32).ravel())
    im.update()
    im.pack()
    m, body = material(name, rough)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    node, sharp = nodes.new("ShaderNodeTexImage"), nodes.new("ShaderNodeMath")
    node.image, sharp.operation = im, "ROUND"
    links.new(node.outputs["Color"], body.inputs["Base Color"])
    links.new(node.outputs["Alpha"], sharp.inputs[0])
    links.new((node if clear else sharp).outputs["Alpha" if clear else 0], body.inputs["Alpha"])
    return m


def hairs(name, starts, paint, rough, across=64, rings=(0, 0.4, 0.75, 1)):
    """Single hairs that stand on their own, such as those of a tuft: each a row of [spot, way, length, thickness, bend]. They bend toward `bend` as they grow. `paint(u, v)` gives the color: `u` is another number for each hair, and `v` runs from its root to its tip, both from 0 to 1. `rings` says where along it there are corners. Long ones need more, or they have kinks."""
    spots, ways, long, thick, bends = (np.array(w, np.float32) for w in zip(*starts))
    N, rings = len(spots), np.array(rings, np.float32)
    last = len(rings) - 1
    each = 3 * last + 1
    side = np.cross(ways, bends + (0.013, 0.007, 0.011))
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    other = np.cross(ways, side)
    co = np.empty((N, each, 3), np.float32)
    for k, t in enumerate(rings):
        mid = spots + (ways * t + bends * 0.35 * t * t) * long[:, None]
        for j in range(3 if k < last else 1):
            a = 2 * np.pi * j / 3
            co[:, 3 * k + j] = mid + (side * np.cos(a) + other * np.sin(a)) * (thick * (1 - 0.45 * t))[:, None] * (k < last)
    one = [(3 * k + j, 3 * k + (j + 1) % 3, 3 * k + 3 + (j + 1) % 3, 3 * k + 3 + j) for k in range(last - 1) for j in range(3)]
    end = each - 4
    faces = [tuple(each * i + q for q in f) for i in range(N) for f in (*one, (end, end + 1, end + 3), (end + 1, end + 2, end + 3), (end + 2, end, end + 3))]
    me = bpy.data.meshes.new(name)
    me.from_pydata(co.reshape(-1, 3), [], faces)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    v = numbers(me.loops, "vertex_index", 1, np.int32).reshape(-1)
    tone = np.random.default_rng(N).random(N).astype(np.float32)
    along = np.repeat(rings, 3)[:each]
    me.uv_layers.new(name="UVMap").data.foreach_set("uv", np.stack([0.02 + 0.96 * tone[v // each], 0.02 + 0.96 * along[v % each]], 1).ravel())
    me.shade_smooth()
    m, body = material(name, rough)
    gy, gx = np.mgrid[0:across, 0:across]
    colored(m, body, picture(f"{name}-color", across, (gy.ravel(), gx.ravel()), paint((gx.ravel() + 0.5) / across, (gy.ravel() + 0.5) / across)))
    dress(ob, m)
    return ob


def ball(name, at, look, size, paint, across=256):
    """An eye. `look` is its rotation: the first column points out of it. `paint(u, v)` gives its color, seen from the front, from -1 to 1."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=size, segments=32, ring_count=20)
    ob = bpy.context.object
    ob.name = name
    me = ob.data
    co = numbers(me.vertices, "co", 3)
    # The pole of the ball looks out, where its triangles are finest.
    q = np.stack([co[:, 2], co[:, 0], co[:, 1]], 1)
    me.vertices.foreach_set("co", (q @ look.T + np.array(at)).astype(np.float32).ravel())
    v = numbers(me.loops, "vertex_index", 1, np.int32).reshape(-1)
    me.uv_layers.active.data.foreach_set("uv", (0.5 + 0.49 * q[v][:, 1:] / size).astype(np.float32).ravel())
    me.shade_smooth()
    me.update()
    gy, gx = np.mgrid[0:across, 0:across]
    color = paint(((gx + 0.5) / across * 2 - 1).ravel() / 0.98, ((gy + 0.5) / across * 2 - 1).ravel() / 0.98)
    m, body = material(name, 0.06)
    colored(m, body, picture(f"{name}-color", across, (gy.ravel(), gx.ravel()), color))
    dress(ob, m)
    return ob


def moved(parts, by):
    """Puts finished parts somewhere else, such as onto a stump."""
    for ob in parts:
        ob.data.transform(Matrix.Translation(by))


def save(file, parts, turn=0.0, many=()):
    """Turns the animal for its first view, in degrees around the upright, and writes it. `many` holds parts that stand there again and again, such as spines: each with a matrix for every place."""
    spin = Matrix.Rotation(math.radians(turn), 4, "Z")
    for ob in parts:
        ob.data.transform(spin)
        fur = ob.data.attributes.get("_FUR")
        if fur:
            f = numbers(fur.data, "color", 4)
            x, y, z = (f[:, :3] @ np.array(spin.to_3x3(), np.float32).T).T
            # In the file, y is up and z looks at people.
            fur.data.foreach_set("color", np.stack([x, z, -y, f[:, 3]], 1).ravel())
    parts = list(parts)
    for ob, places in many:
        # The exporter counts them as one part as long as they hang on the same empty.
        rack = bpy.data.objects.new(f"{ob.name}-all", None)
        bpy.context.scene.collection.objects.link(rack)
        for m in places:
            one = bpy.data.objects.new(ob.name, ob.data)
            bpy.context.scene.collection.objects.link(one)
            one.parent, one.matrix_world = rack, spin @ Matrix(m.tolist())
            parts.append(one)
        parts.append(rack)
    bpy.context.view_layer.update()
    only(set(parts), parts[0])
    bpy.ops.export_scene.gltf(filepath=file, export_format="GLB", export_gpu_instances=bool(many), use_selection=True, export_image_format="AUTO", export_yup=True, export_apply=True, export_attributes=True, export_animations=False, export_skins=False, export_morph=False, export_extras=False)
