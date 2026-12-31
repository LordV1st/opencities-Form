"""Lays four painted views of a head over its skin, its eyes and its hair, and gives hair a shape that suits a picture."""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy.ndimage import binary_dilation, binary_erosion, distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

from mesh import corners, look_up, luma, smooth, triangles, unit
from views import VIEWS, someone_in

#: How many meters each picture is wide.
WIDE = .36


def frame(view):
    """The directions in which a picture goes right and up, and the one toward its camera."""
    turn, up = (math.radians(x) for x in VIEWS[view])
    to = np.array([math.sin(turn) * math.cos(up), -math.cos(turn) * math.cos(up), math.sin(up)])
    right = unit(np.cross([0, 0, 1], to))
    return right, np.cross(to, right), to


def middle_of(rig):
    """The spot that all cameras look at, in the middle of a head."""
    head = rig.matrix_world @ rig.data.bones["head"].head_local
    return np.array([0, head.y - .015, head.z + .07])


# The pictures


def spill(im, mask, good=True, mirror=False):
    """Fills everything outside of a mask with the closest color in it that is `good`, so that no background shows where a shape is wider than its picture. With `mirror`, locks of hair go on beyond the edge as they are before it."""
    j, i = distance_transform_edt(~(mask & good), return_distances=False, return_indices=True)
    y, x = np.indices(mask.shape)
    if mirror:
        b, a = (2 * j - y).clip(0, mask.shape[0] - 1), (2 * i - x).clip(0, mask.shape[1] - 1)
        there = mask[b, a]
        j, i = np.where(there, b, j), np.where(there, a, i)
    return im[np.where(mask, y, j), np.where(mask, x, i)]


def sheet_of(path, short):
    """The four views of a sheet, each going on beyond its outline: once for skin, once for hair, and 1 wherever there is hair. `short` hair stays on the picture of the skin, because it ends there softly. Long hair only hangs in front of it, and goes."""
    whole = np.asarray(Image.open(path), dtype=np.float32) / 255
    half, skin, hair, where = len(whole) // 2, {}, {}, {}
    for k, view in enumerate(VIEWS):
        im, locks = np.split(whole[k // 2 * half:][:half, k % 2 * half:][:, :half], [3], 2)
        someone, locks = someone_in(im, .10), locks[..., 0] > .5
        lum = luma(np.stack([gaussian_filter(im[..., c], 2) for c in range(3)], -1))
        # What lies in the shade of long hair goes with it.
        bare = someone if short else someone & ~binary_dilation(locks, iterations=7)
        skin[view] = spill(im, binary_erosion(bare, iterations=5), good=short or lum > .7 * np.median(lum[bare]))
        hair[view] = spill(im, binary_erosion(locks, iterations=5), mirror=True) if locks.any() else im
        where[view] = spill(locks[..., None].astype(np.float32), binary_erosion(someone, iterations=5))
    return skin, hair, where


# Laying them on


def tree_of(v, tri):
    return BVHTree.FromPolygons(v.tolist(), tri.tolist())


def seen(tree, at, n, to):
    """Which spots a camera far away in the direction `to` sees."""
    out, way = n @ to > .02, Vector(to)
    out[out] = [tree.ray_cast(x, way, .5)[0] is None for x in (at[out] + n[out] * .0008 + to * .0015).tolist()]
    return out


def laid(pictures, middle, at, n, tree=None, front=1):
    """Colors for spots of the head that face `n`, and how well the pictures cover each. With a `tree`, no camera sees through what is in it. `front` says how much more the view from the front counts than the others."""
    total, weight = np.zeros((len(at), 3)), np.zeros(len(at))
    for view, im in pictures.items():
        right, up, to = frame(view)
        uv = np.stack([(at - middle) @ right / WIDE + .5, .5 - (at - middle) @ up / WIDE], 1)
        inside = (np.abs(uv - .5) < .5 - 2.5 / len(im)).all(1)
        if tree:
            inside &= seen(tree, at, n, to)
        w = inside * np.clip(n @ to, 0, 1) ** 3 * (front if view == "front" else 1)
        total += look_up(im * 255, uv) * w[:, None]
        weight += w
    return total / np.maximum(1e-9, weight)[:, None], weight


def filled(rgb, weight, at, least=.03):
    """Where no camera sees a spot well, it takes the color of the closest ones that some camera does."""
    good, poor, out = np.flatnonzero(weight > least)[::3], weight <= least, rgb.copy()
    near = rgb[good[cKDTree(at[good]).query(at[poor], 3)[1]]].mean(1)
    out[poor] = near + (rgb[poor] - near) * weight[poor, None] / least
    return out


def off_skin(v, tri, at):
    """How far spots lie off a shape, in meters."""
    tree = tree_of(v, tri)
    return np.array([tree.find_nearest(Vector(x))[3] for x in at])


# The shape of hair


def fringe(hair, middle, where):
    """Pulls up what hangs over the eyes, so that a fringe ends above the brows, and closer what reaches far over the forehead. `where` is how far it goes to each side, and where it begins in front of and above the middle of the head."""
    side, y0, z0 = where[0], middle[1] + where[1], middle[2] + where[2]
    v = corners(hair)
    among = smooth(side + .02, side, np.abs(v[:, 0]))
    v[:, 2] -= np.minimum(0, v[:, 2] - z0) * .8 * among * smooth(y0 + .03, y0, v[:, 1])
    v[:, 1] -= np.minimum(0, v[:, 1] - (y0 - .035)) * .6 * smooth(side + .03, side, np.abs(v[:, 0]))
    hair.data.vertices.foreach_set("co", v.ravel())
    hair.data.update()


def slimmed(hair, body, share, deep=.03):
    """Brings hair closer to the skin, so that only a `share` of how far it stood off is left. What stood off by more than `deep`, such as a braid, comes closer as one piece."""
    tree = tree_of(corners(body), triangles(body)[0])
    for v in hair.data.vertices:
        spot, _, _, far = tree.find_nearest(v.co)
        v.co += (spot - v.co) * (1 - share) * min(1, deep / max(far, 1e-9))
    hair.data.update()


def lifted(hair, body, front, air=.004, deep=.022):
    """Lifts hair off the skin where MakeHuman lets it run through a temple or a cheek. `front` is where the ears begin."""
    tree = tree_of(corners(body), triangles(body)[0])
    for v in hair.data.vertices:
        spot, normal, _, _ = tree.find_nearest(v.co, deep + .01)
        if v.co.y < front and spot is not None and -deep < (v.co - spot).dot(normal) < air:
            v.co = spot + normal * air
    hair.data.update()


def cleared(hair, body, low, air=.0015, deep=.008):
    """Lifts the large faces of simpler hair until no skin comes through their middle. Not below `low`, where the ears begin."""
    tree, tri = tree_of(corners(body), triangles(body)[0]), triangles(hair)[0]
    for _ in range(3):
        v = corners(hair)
        push, most = np.zeros_like(v), np.zeros(len(v))
        for share in ([1, 1, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1]):
            for three, x in zip(tri, np.average(v[tri], axis=1, weights=share)):
                spot, normal, _, _ = tree.find_nearest(Vector(x), deep) if x[2] > low else (None,) * 4
                need = 0 if spot is None else air - (Vector(x) - spot).dot(normal)
                if need > 0:
                    more = three[most[three] < need]
                    push[more], most[more] = np.array(normal) * need, need
        hair.data.vertices.foreach_set("co", (v + push).ravel())
    hair.data.update()


def shell(hair, body, middle, pictures, where):
    """One smooth skin over the strands of short hair, which its picture turns into locks. Strands alone would each show as a block. It ends `where` the hair of the pictures does."""
    b = bmesh.new()
    bmesh.ops.create_icosphere(b, subdivisions=6, radius=1)
    b.verts.index_update()
    ways, tri = unit(np.array([v.co for v in b.verts])), np.array([[v.index for v in f.verts] for f in b.faces])
    edges = np.array([[v.index for v in e.verts] for e in b.edges])
    b.free()
    n, pairs = len(ways), np.concatenate([edges, edges[:, ::-1]])
    count = np.bincount(pairs[:, 0], minlength=n)

    def near(f, x):
        """The highest or lowest of each direction and those next to it."""
        out = x.copy()
        f.at(out, pairs[:, 0], x[pairs[:, 1]])
        return out

    def mean(x):
        return np.bincount(pairs[:, 0], x[pairs[:, 1]], minlength=n) / count

    def reach(o):
        """How far a shape goes in each direction. Without the shoulders, which some rays would meet first."""
        v, (faces, _) = corners(o), triangles(o)
        at = v[faces].mean(1)
        tree = tree_of(v, faces[(at[:, 2] > middle[2] - .15) & (np.abs(at[:, 0]) < .11)])
        hits = [tree.ray_cast(Vector(middle + way * .3), Vector(-way), .3)[3] for way in ways]
        return np.array([0 if hit is None else .3 - hit for hit in hits])

    far, skin = reach(hair), reach(body)
    # Gaps between strands close, and single strands that stick out go.
    has = (far > skin + .0015) & (laid(where, middle, middle + ways * np.maximum(far, skin)[:, None], ways)[0][:, 0] > .5)
    for f in [np.maximum] * 3 + [np.minimum] * 5 + [np.maximum] * 2:
        has = near(f, has)
    r = np.where(has, np.maximum(far, skin), skin)
    for f in [np.maximum] * 2 + [np.minimum] * 2:
        r = np.where(has, near(f, r), r)
    for _ in range(14):
        r = np.where(has, (r + mean(r)) / 2, r)
    # Hair grows out of the skin and doesn't lie on it like a cap.
    deep, rest = np.zeros(n), has
    for _ in range(12):
        deep += rest
        rest = near(np.minimum, rest)
    lift = smooth(0, 9, deep)
    # Bright locks lie higher than the dark gaps between them.
    lum = luma(laid(pictures, middle, middle + ways * r[:, None], ways)[0])
    around = lum
    for _ in range(6):
        around = mean(around)
    r = np.where(has, skin + np.maximum(r - skin, .004) * lift + np.clip((lum - around) / .12, -1, 1) * .0035 * lift, skin - .003)
    stays = has[tri].any(1)
    used, faces = np.unique(tri[stays], return_inverse=True)
    mesh = bpy.data.meshes.new("shell")
    mesh.from_pydata((middle + ways[used] * r[used, None]).tolist(), [], faces.reshape(-1, 3).tolist())
    # Unrolled around the middle of the hair, so that it is one piece on the sheet.
    top = unit(ways[has].mean(0))
    side = unit(np.cross(top, [1, 0, 0]))
    x, y = ways[used] @ side, ways[used] @ np.cross(top, side)
    out = np.arccos(np.clip(ways[used] @ top, -1, 1)) / np.maximum(1e-9, np.hypot(x, y)) / 7
    mesh.uv_layers.new(name="own").data.foreach_set("uv", (np.stack([x * out, y * out], 1) + .5)[faces.ravel()].astype(np.float32).ravel())
    o = bpy.data.objects.new(hair.name + "_shell", mesh)
    bpy.context.collection.objects.link(o)
    o.vertex_groups.new(name="head").add(list(range(len(used))), 1, "REPLACE")
    bpy.data.objects.remove(hair)
    return o
