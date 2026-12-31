"""Lets the coat and the trousers of a figure fall over the body, so that they hang and fold as cloth does. `people.py` calls it."""
import math

import bpy, bmesh, numpy as np
from mathutils import Vector

from mesh import JOINTS, NAMES, applied, corners, group, holds, pieces, smooth, spread, strongest, triangles

#: How each kind of cloth falls: how long, how much larger than the body it is cut, how stiff it is when it stretches and bends, and how much of its shape it keeps.
CLOTH = {
    "trousers": dict(frames=50, wide=.04, stretch=30, bend=60, keeps=0),
    "coat": dict(frames=45, wide=.01, stretch=40, bend=200, keeps=.06),
}
#: Trousers that end above the knee are cut wider.
SHORT = CLOTH["trousers"] | dict(wide=.10)
#: Sleeves bend more easily than the trunk of a coat with its pockets.
SLEEVES = 60
#: How wide the picture of the folds is.
SIDE = 1024
#: Someone who stands as `poseOf` in the viewer has it: where the next joint is from each of these, as the left side has it.
HANGS = {"upperarm": ("lowerarm", (math.sin(.2), 0, -math.cos(.2))), "lowerarm": ("hand", (math.sin(.12), -math.sin(.24), -math.cos(.24))), "thigh": ("calf", (0, 0, -1)), "calf": ("foot", (0, 0, -1))}


def standing(J):
    """How every joint turns and moves until someone stands as on the map, with arms and legs hanging down."""
    turns, spots = {}, {}
    for n, c in JOINTS:
        stem, s = n[:-2], n[-2:]
        if stem in HANGS:
            to, (x, y, z) = HANGS[stem]
            turns[n] = np.array(Vector(J[to + s] - J[n]).rotation_difference(Vector((x if s == "_l" else -x, y, z))).to_matrix())
        else:
            turns[n] = turns[c] if stem in ("hand", "fingers") else np.eye(3)
        spots[n] = spots[c] + turns[c] @ (J[n] - J[c]) if c else J[n]
    return np.array([turns[n] for n in NAMES]), np.array([spots[n] - turns[n] @ J[n] for n in NAMES])


def pose(o, how, back=False):
    """Moves a mesh with the joints that hold it, or back again."""
    v, (four, share) = corners(o), strongest(holds(o))
    turn, move = np.einsum("vk,vkab->vab", share, how[0][four]), np.einsum("vk,vka->va", share, how[1][four])
    v = np.einsum("vab,vb->va", np.linalg.inv(turn), v - move) if back else np.einsum("vab,vb->va", turn, v) + move
    o.data.vertices.foreach_set("co", v.ravel())
    o.data.update()


def firm(o):
    o.modifiers.new("firm", "COLLISION")
    o.collision.thickness_outer, o.collision.cloth_friction = .002, 10


def finer(o):
    """Cuts each face into sixteen, so that it can fold, and gives the corners."""
    o.modifiers.new("fine", "SUBSURF").levels = 2
    o.data = applied(o)
    o.modifiers.clear()
    return corners(o)


def hems(o):
    """Which corners of a mesh are on an open edge."""
    b = bmesh.new()
    b.from_mesh(o.data)
    out = np.array([v.is_boundary for v in b.verts])
    b.free()
    return out


def fall(o, hung, sleeve, frames, wide, stretch, bend, keeps):
    """Lets a mesh fall. `hung` says how firmly each corner is held, and `sleeve` how much it is one. Gives where each corner was, and how far it went."""
    v, m = corners(o), o.modifiers.new("cloth", "CLOTH")
    s, c = m.settings, m.collision_settings
    s.quality, s.mass, s.air_damping = 8, .4, 2
    s.vertex_group_mass = group(o, "hung", np.maximum(hung, keeps * (1 - sleeve)))
    s.shrink_min = -wide
    # The second number is what the full weight gets. Blender raises it without a word if it is below the first.
    s.vertex_group_bending, s.bending_stiffness, s.bending_stiffness_max = group(o, "trunk", 1 - sleeve), SLEEVES, bend
    s.tension_stiffness = s.compression_stiffness = stretch
    s.shear_stiffness = stretch * .6
    s.tension_damping = s.compression_damping = s.shear_damping = 12
    s.bending_damping, c.distance_min, c.collision_quality = 2, .003, 3
    m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    for f in range(1, frames + 1):
        bpy.context.scene.frame_set(f)
    o.data = applied(o)
    o.modifiers.clear()
    for g in ("hung", "trunk"):
        o.vertex_groups.remove(o.vertex_groups[g])
    return v, corners(o) - v


def folds(o):
    """How light each spot of a fallen cloth is because of its folds alone, in the layout of its own picture: ridges catch the sky, and valleys don't."""
    v, n, edges = corners(o), np.empty(len(o.data.vertices) * 3), np.empty(len(o.data.edges) * 2, int)
    o.data.vertices.foreach_get("normal", n), o.data.edges.foreach_get("vertices", edges)
    n, (a, b) = n.reshape(-1, 3), edges.reshape(-1, 2).T
    ends, others = np.concatenate([a, b]), np.concatenate([b, a])
    count = np.maximum(1, np.bincount(ends, minlength=len(v)))
    def even(x, times):
        for _ in range(times):
            x = (x + np.stack([np.bincount(ends, column[others], len(v)) / count for column in x.T], 1)) / 2
        return x
    calm, small = even(n, 40), even(v, 6)
    calm /= np.maximum(1e-9, np.linalg.norm(calm, axis=1, keepdims=True))
    deep = sum(((x - v) * n).sum(1) / much for x, much in ((small, .0012), (even(small, 34), .006)))
    light = np.clip(1 + .34 * (n - calm)[:, 2] - .12 * np.clip(deep, -1, 2), .6, 1.2)
    tri, layer = triangles(o)
    face, out = spread(SIDE, next(iter(layer.values())), light[tri][..., None])
    return np.where(face >= 0, out[..., 0], 1)


def drape(made, J, buttoned, short=False, narrow=()):
    """Lets the coat and the trousers fall that are among `made`, and gives the light of the folds of each. `buttoned` says that the coat is a shirt that is closed in front, `short` that the trousers end above the knee, and `narrow` which of them lie close to the skin. Those stay there, or their hems would roll up: narrow trousers all over, and a narrow coat at its sleeves."""
    how, parts = standing(J), {kind: o for o, kind, _ in made}
    # Whoever mixes suits may have buttons of both.
    buttons = [o for o, kind, _ in made if kind == "button"]
    solid = [parts[k] for k in ("skin", "shoes", "socks", "shirt", "trousers", "coat") if k in parts] + buttons
    for o in solid:
        pose(o, how)
    firm(parts["skin"]), firm(parts["shoes"])
    v = finer(parts["trousers"])
    # Dungarees reach higher than the waist, and all of that hangs from the shoulders.
    waist = min(v[:, 2].max(), J["spine_01"][2] + .04)
    went = [(v, np.zeros_like(v)) if "trousers" in narrow else fall(parts["trousers"], smooth(waist - .10, waist - .04, v[:, 2]), np.zeros(len(v)), **(SHORT if short else CLOTH["trousers"]))]
    firm(parts["trousers"])
    if "shirt" in parts:
        firm(parts["shirt"])
    if "coat" in parts:
        v, (arm, _, shoulder) = finer(parts["coat"]), J["upperarm_l"]
        hung, sleeve = smooth(shoulder - .01, shoulder + .05, v[:, 2]), smooth(arm - .01, arm + .045, np.abs(v[:, 0]))
        if "coat" in narrow:
            hung = np.maximum(hung, sleeve)
        if buttoned:
            # The buttons hold its two halves where they lie over each other. The hem below them hangs free.
            middle = (np.abs(v[:, 0]) < .017) & (v[:, 1] < 0) & hems(parts["coat"])
            hung[middle & (v[:, 2] > v[middle, 2].min() + .03)] = 1
        went.append(fall(parts["coat"], hung, sleeve, **CLOTH["coat"]))
    was, way = (np.concatenate(x) for x in zip(*went))
    for o in buttons:
        # Each one goes along with the spot of the cloth that is closest to it.
        v, label = corners(o), pieces(o)
        for k in np.unique(label):
            v[label == k] += way[np.linalg.norm(was - v[label == k].mean(0), axis=1).argmin()]
        o.data.vertices.foreach_set("co", v.ravel())
    light = {k: folds(parts[k]) for k in CLOTH if k in parts}
    for o in solid:
        o.modifiers.clear()
        pose(o, how, back=True)
    return light
