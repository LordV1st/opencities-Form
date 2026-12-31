"""Lays four painted views of a head over its skin, its eyes and its hair, and gives hair a shape that suits a picture."""
import math
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from PIL import Image
from scipy.ndimage import binary_closing, binary_dilation, binary_erosion, binary_opening, distance_transform_edt, gaussian_filter, label

from mesh import corners, smooth, triangles

FACES = Path(__file__).parent / "faces"
#: The views of a sheet, line by line: the turn around the head and the height of each camera, in degrees.
VIEWS = {"front": (0, 0), "back": (180, 25), "left": (90, 0), "right": (-90, 0)}
#: How many meters each picture is wide.
WIDE = .36


def unit(x):
    return x / np.maximum(1e-9, np.linalg.norm(x, axis=-1, keepdims=True))


def frame(view):
    """The directions in which a picture goes right and up, and the one toward its camera."""
    turn, up = (math.radians(x) for x in VIEWS[view])
    to = np.array([math.sin(turn) * math.cos(up), -math.cos(turn) * math.cos(up), math.sin(up)])
    right = unit(np.cross([0, 0, 1], to))
    return right, np.cross(to, right), to


def middle_of(body, rig):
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


def hair_in(im, someone):
    """Which pixels of a picture show hair."""
    r, g, b = (gaussian_filter(im[..., c], 2) for c in range(3))
    lum = .3 * r + .59 * g + .11 * b
    # Brown lies halfway between red and yellow. An ear in the shade is as dark as hair, but redder.
    dark = someone & ((lum < .40) | ((lum < .56) & (r - b < .10))) & ((r - g < 2 * (g - b)) | (lum < .15))
    number, _ = label(binary_opening(dark, iterations=3))
    locks = number == np.bincount(number.ravel())[1:].argmax() + 1
    # Bright locks inside of it belong to it, and the face doesn't.
    locks = binary_closing(locks, iterations=6) & someone
    holes, _ = label(~locks)
    return locks | np.isin(holes, np.flatnonzero(np.bincount(holes.ravel()) < .02 * locks.size)), lum


def sheet_of(path, short):
    """The four views of a sheet: once for skin and once for hair, each going on beyond its outline. `short` hair stays on the picture of the skin, because it ends there softly. Long hair only hangs in front of it, and goes."""
    whole = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32) / 255
    half, skin, hair = len(whole) // 2, {}, {}
    for k, view in enumerate(VIEWS):
        im = whole[k // 2 * half:][:half, k % 2 * half:][:, :half]
        someone = np.abs(im - np.median(im[8:24].reshape(-1, 3), 0)).max(2) > .10
        someone[:8] = False
        locks, lum = hair_in(im, someone)
        bare = someone
        if not short:
            # Every strand that hangs from the hair goes too, and what lies in its shade.
            number, _ = label(locks | binary_opening(someone & (lum < .50), iterations=2))
            bare = someone & ~binary_dilation(np.isin(number, np.unique(number[locks])), iterations=7)
        skin[view] = spill(im, binary_erosion(bare, iterations=5), good=short or lum > .5)
        hair[view] = spill(im, binary_erosion(locks, iterations=5), mirror=True)
    return skin, hair


# Laying them on


def tree_of(v, tri):
    return BVHTree.FromPolygons(v.tolist(), tri.tolist())


def seen(tree, at, n, to):
    """Which spots a camera far away in the direction `to` sees."""
    out = np.zeros(len(at), bool)
    for i in np.flatnonzero(n @ to > .02):
        out[i] = tree.ray_cast(Vector(at[i] + n[i] * .0008 + to * .0015), Vector(to), .5)[0] is None
    return out


def laid(pictures, middle, at, n, tree=None, front=1):
    """Colors for spots of the head that face `n`, and how well the pictures cover each. With a `tree`, no camera sees through what is in it. `front` says how much more the view from the front counts than the others."""
    total, weight = np.zeros((len(at), 3)), np.zeros(len(at))
    for view, im in pictures.items():
        right, up, to = frame(view)
        size, off = len(im), at - middle
        x, y = (off @ right / WIDE + .5) * size - .5, (.5 - off @ up / WIDE) * size - .5
        inside = (x > 2) & (x < size - 3) & (y > 2) & (y < size - 3)
        if tree:
            inside &= seen(tree, at, n, to)
        i, j = np.clip(x, 0, size - 2).astype(int), np.clip(y, 0, size - 2).astype(int)
        fx, fy = np.clip(x - i, 0, 1)[:, None], np.clip(y - j, 0, 1)[:, None]
        color = (im[j, i] * (1 - fx) + im[j, i + 1] * fx) * (1 - fy) + (im[j + 1, i] * (1 - fx) + im[j + 1, i + 1] * fx) * fy
        w = inside * np.clip(n @ to, 0, 1) ** 3 * (front if view == "front" else 1)
        total += color * w[:, None]
        weight += w
    return total / np.maximum(1e-9, weight)[:, None], weight


def filled(rgb, weight, at, least=.03):
    """Where no camera sees a spot well, it takes the color of the closest ones that some camera does."""
    good = np.flatnonzero(weight > least)[::3]
    tree = KDTree(len(good))
    for k, i in enumerate(good):
        tree.insert(at[i], k)
    tree.balance()
    out = rgb.copy()
    for i in np.flatnonzero(weight <= least):
        near = rgb[[good[k] for _, k, _ in tree.find_n(at[i], 3)]].mean(0)
        out[i] = near + (rgb[i] - near) * weight[i] / least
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


def lifted(hair, body, front, air=.004, deep=.022):
    """Lifts hair off the skin where MakeHuman lets it run through a temple or a cheek. `front` is where the ears begin."""
    tree = tree_of(corners(body), triangles(body)[0])
    for v in hair.data.vertices:
        spot, normal, _, _ = tree.find_nearest(v.co, deep + .01)
        if v.co.y < front and spot is not None and -deep < (v.co - spot).dot(normal) < air:
            v.co = spot + normal * air
    hair.data.update()


def shell(hair, body, middle, pictures):
    """One smooth skin over the strands of short hair, which its picture turns into locks. Strands alone would each show as a block."""
    ball = bpy.data.meshes.new("ball")
    b = bmesh.new()
    bmesh.ops.create_icosphere(b, subdivisions=6, radius=1)
    b.to_mesh(ball)
    ways, tri = unit(np.array([v.co for v in b.verts])), np.array([[v.index for v in f.verts] for f in b.faces])
    edges = np.array([[v.index for v in e.verts] for e in b.edges])
    b.free()
    bpy.data.meshes.remove(ball)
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
    has = (far > skin + .003).astype(float)
    for f in [np.maximum] * 3 + [np.minimum] * 5 + [np.maximum] * 2:
        has = near(f, has)
    has = has > 0
    r = np.where(has, np.maximum(far, skin), skin)
    for f in [np.maximum] * 2 + [np.minimum] * 2:
        r = np.where(has, near(f, r), r)
    for _ in range(14):
        r = np.where(has, (r + mean(r)) / 2, r)
    # Hair grows out of the skin and doesn't lie on it like a cap.
    deep, rest = np.zeros(n), has.astype(float)
    for _ in range(12):
        deep += rest
        rest = near(np.minimum, rest)
    lift = smooth(0, 9, deep)
    # Bright locks lie higher than the dark gaps between them.
    lum = laid(pictures, middle, middle + ways * r[:, None], ways)[0] @ [.3, .59, .11]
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
    loops = np.empty(len(mesh.loops), int)
    mesh.loops.foreach_get("vertex_index", loops)
    mesh.uv_layers.new(name="own").data.foreach_set("uv", (np.stack([x * out, y * out], 1) + .5)[loops].astype(np.float32).ravel())
    o = bpy.data.objects.new(hair.name + "_shell", mesh)
    bpy.context.collection.objects.link(o)
    o.vertex_groups.new(name="head").add(list(range(len(used))), 1, "REPLACE")
    bpy.data.objects.remove(hair)
    return o
