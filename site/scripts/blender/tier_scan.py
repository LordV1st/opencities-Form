"""Turns the scan of an animal in a museum into one that people can turn around: without its stand, light, and with hair and spines that the viewer draws.

A scan melts fur and spines into one lumpy skin. Here that skin is smoothed where hair or spines will stand, and keeps its colors and its fine shapes where it is bare.
"""
import bpy
import numpy as np
from mathutils import Matrix
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components

from tier_kit import combed
from denkmal_kit import dress
from denkmal_packen import only, unwrap
from tier_packen import bake, light, material, numbers, paper, picture


def scanned(file, move):
    """Reads a scan. `move(p)` takes its corners into the animal's own frame, in meters: x ahead, y to its left, z up, standing on z = 0."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=file, merge_vertices=True)
    parts = [o for o in set(bpy.data.objects) - before if o.type == "MESH"]
    only(parts, parts[0])
    bpy.ops.object.join()
    ob = bpy.context.object
    world, ob.parent = ob.matrix_world.copy(), None
    ob.data.transform(world)
    ob.matrix_world = Matrix()
    place(ob, move(numbers(ob.data.vertices, "co", 3)))
    for m in ob.data.materials:
        # Some scans glow by themselves instead of showing light, and then nothing could be read from them.
        t = m.node_tree
        if not any(n.type.startswith("BSDF_P") for n in t.nodes):
            body, seen = t.nodes.new("ShaderNodeBsdfPrincipled"), next(n for n in t.nodes if n.type == "TEX_IMAGE")
            t.links.new(seen.outputs[0], body.inputs["Base Color"])
            t.links.new(body.outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
    # The pieces of the file meet at corners that lie on top of each other.
    only([ob], ob)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-6)
    bpy.ops.object.mode_set(mode="OBJECT")
    for o in set(bpy.data.objects) - before - {ob}:
        bpy.data.objects.remove(o)
    return ob


def place(ob, p):
    ob.data.vertices.foreach_set("co", p.astype(np.float32).ravel())
    ob.data.update()


def edges(ob):
    e = numbers(ob.data.edges, "vertices", 2, np.int32)
    n = len(ob.data.vertices)
    return coo_matrix((np.ones(len(e) * 2, np.float32), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()


def cut(ob, away):
    """Takes away the corners that `away` marks, and every crumb that isn't part of the animal afterward."""
    import bmesh
    b = bmesh.new()
    b.from_mesh(ob.data)
    b.verts.ensure_lookup_table()
    bmesh.ops.delete(b, geom=[b.verts[i] for i in np.flatnonzero(away)], context="VERTS")
    b.to_mesh(ob.data)
    b.free()
    _, part = connected_components(edges(ob), False)
    main = np.bincount(part).argmax()
    if (part != main).any():
        b = bmesh.new()
        b.from_mesh(ob.data)
        b.verts.ensure_lookup_table()
        bmesh.ops.delete(b, geom=[b.verts[i] for i in np.flatnonzero(part != main)], context="VERTS")
        b.to_mesh(ob.data)
        b.free()
    ob.data.update()


def smoothed(ob, much, rounds):
    """Irons the skin where `much` is 1, and leaves it where it is 0. Gives back the corners."""
    e = edges(ob)
    mean = diags(1 / np.maximum(np.asarray(e.sum(1)).ravel(), 1)) @ e
    p, w = numbers(ob.data.vertices, "co", 3).astype(np.float32), np.clip(much, 0, 1)[:, None].astype(np.float32)
    for _ in range(rounds):
        p += 0.7 * w * (mean @ p - p)
    return p


def hues(ob, size=2048):
    """The color of the scan at every corner, as light."""
    me = ob.data
    pictures = []
    for m in me.materials:
        im = next(n.image for n in m.node_tree.nodes if n.type == "TEX_IMAGE")
        if im.size[0] > size:
            im = im.copy()
            im.scale(size, size)
        a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
        im.pixels.foreach_get(a)
        a = a.reshape(im.size[1], im.size[0], 4)[..., :3]
        pictures.append(np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4))
    me.calc_loop_triangles()
    loops, corner, mat = numbers(me.loop_triangles, "loops", 3, np.int32), numbers(me.loop_triangles, "vertices", 3, np.int32), numbers(me.loop_triangles, "material_index", 1, np.int32).reshape(-1)
    uv = numbers(me.uv_layers.active.data, "uv", 2)[loops]
    out = np.zeros((len(me.vertices), 3), np.float32)
    for i, a in enumerate(pictures):
        on = mat == i
        x, y = ((np.clip(uv[on][..., k], 0, 0.9999) * a.shape[1 - k]).astype(int) for k in (0, 1))
        out[corner[on]] = a[y, x]
    return out


def reskinned(high, budget, size, name, paint, rough, reach=0.003, fine=None, grit=0.0004):
    """A light copy of a scan. Its colors and fine shapes come from the scan, and `paint(p, n, color)` gives them back with the changes, and with hair also its length and way at every spot."""
    low = light(high, budget, fine, grit)
    low.name = name
    unwrap(low, 0.005)
    mat, body = material(name, rough)
    t = mat.node_tree
    dress(low, mat)
    s = bpy.context.scene.render.bake
    s.use_pass_direct, s.use_pass_indirect, s.use_pass_color = False, False, True
    seen = bake(low, high, size, "DIFFUSE", 4, reach)
    raw = np.empty(size * size * 4, np.float32)
    seen.image.pixels.foreach_get(raw)
    t.nodes.remove(seen)
    turn = t.nodes.new("ShaderNodeNormalMap")
    t.links.new(bake(low, high, size, "NORMAL", 4, reach).outputs[0], turn.inputs["Color"])
    t.links.new(turn.outputs[0], body.inputs["Normal"])
    p, n, at = paper(low, size)
    said = paint(p, n, raw.reshape(size, size, 4)[at][:, :3])
    furry = isinstance(said, tuple)
    color = said[0] if furry else said
    node = t.nodes.new("ShaderNodeTexImage")
    node.image = picture(f"{name}-color", size, at, color)
    t.links.new(node.outputs[0], body.inputs["Base Color"])
    low.hide_render = True
    if not furry:
        return low
    co, no = numbers(low.data.vertices, "co", 3), numbers(low.data.vertices, "normal", 3)
    _, long, way = paint(co, no, np.zeros_like(co))
    most = float(long.max())
    low.name = f"fell-{round(most * 1000)}"
    low.data.attributes.new("_FUR", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.c_[combed(way, no), long / most].astype(np.float32).ravel())
    return low


def spread(ob, apart, on, seed=1):
    """Spots that lie evenly on the skin, about `apart` meters from each other, where `on(p)` allows it. Gives back the spots and which way the skin looks there."""
    from scipy.spatial import cKDTree
    me = ob.data
    me.calc_loop_triangles()
    tri = numbers(me.loop_triangles, "vertices", 3, np.int32)
    co, no = numbers(me.vertices, "co", 3), numbers(me.vertices, "normal", 3)
    a, b, c = (co[tri[:, i]] for i in range(3))
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    keep = on((a + b + c) / 3)
    area = np.where(keep, area, 0)
    rng = np.random.default_rng(seed)
    many = int(area.sum() / apart ** 2 * 14)
    t = rng.choice(len(tri), many, p=area / area.sum())
    u = rng.random((many, 2))
    u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u)
    w = np.c_[1 - u.sum(1), u][:, :, None]
    p, n = (co[tri[t]] * w).sum(1), (no[tri[t]] * w).sum(1)
    tree, free = cKDTree(p), np.ones(many, bool)
    chosen = []
    for i in range(many):
        if free[i]:
            chosen.append(i)
            free[tree.query_ball_point(p[i], apart)] = False
    n = n[chosen]
    return p[chosen], n / np.linalg.norm(n, axis=1, keepdims=True)
