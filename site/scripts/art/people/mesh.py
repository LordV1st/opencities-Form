"""Reads and measures the meshes of the people, for `people.py` and `drape.py`."""
import bpy, bmesh, numpy as np

#: The joints that a figure keeps, each after the one that carries it. The fingers of a hand move as one.
JOINTS = [("pelvis", None), ("spine_01", "pelvis"), ("spine_02", "spine_01"), ("spine_03", "spine_02"), ("neck_01", "spine_03"), ("head", "neck_01")]
for s in "lr":
    JOINTS += [(f"clavicle_{s}", "spine_03"), (f"upperarm_{s}", f"clavicle_{s}"), (f"lowerarm_{s}", f"upperarm_{s}"), (f"hand_{s}", f"lowerarm_{s}"), (f"fingers_{s}", f"hand_{s}")]
for s in "lr":
    JOINTS += [(f"thigh_{s}", "pelvis"), (f"calf_{s}", f"thigh_{s}"), (f"foot_{s}", f"calf_{s}"), (f"ball_{s}", f"foot_{s}")]
NAMES = [n for n, _ in JOINTS]
#: The fingers besides the thumb, and how much more each curls than the first, in degrees.
CURL = {"index": 0, "middle": 3, "ring": 6, "pinky": 8}

#: Where an armpit is below the shoulder, how far around it the hold is made softer (all of it up to here, none from there on), and over how much of the body it is evened out. As shares of the upper arm.
PIT, NEAR, FAR, WIDE = .4, .3, .8, .25


def smooth(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def unit(x):
    return x / np.maximum(1e-9, np.linalg.norm(x, axis=-1, keepdims=True))


def luma(c):
    return c[..., 0] * .30 + c[..., 1] * .59 + c[..., 2] * .11


def look_up(picture, uv):
    h, w = picture.shape[:2]
    x, y = (uv[:, 0] % 1) * w - .5, (uv[:, 1] % 1) * h - .5
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - i)[:, None], (y - j)[:, None]
    at = lambda a, b: picture[b % h, a % w].astype(np.float32) / 255
    return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy


def corners(o):
    v = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get("co", v)
    return v.reshape(-1, 3)


def grouped(n, sets):
    """The number of the group that each of n things belongs to. The things in a row of `sets` hang together."""
    label = np.arange(n)
    while True:
        low, before = label[sets].min(1), label.copy()
        for column in sets.T:
            np.minimum.at(label, column, low)
        label = label[label]
        if (label == before).all():
            return label


def pieces(o):
    """The number of the loose piece that each corner belongs to."""
    edges = np.empty(len(o.data.edges) * 2, int)
    o.data.edges.foreach_get("vertices", edges)
    return grouped(len(o.data.vertices), edges.reshape(-1, 2))


def bone_of(group):
    """The joint that carries what MakeHuman fixes to one of its bones."""
    if group in NAMES:
        return NAMES.index(group)
    stem, s = group.split("_")[0], group[-1]
    if s not in "lr":
        return NAMES.index("pelvis") if group == "Root" else None
    if stem in CURL:
        return NAMES.index(f"fingers_{s}")
    return NAMES.index(f"hand_{s}") if stem == "thumb" else None


def triangles(o):
    """The corners of each triangle of a mesh, and their spots on each layout of the pictures."""
    me = o.data
    me.calc_loop_triangles()
    tri, loops = np.empty(len(me.loop_triangles) * 3, int), np.empty(len(me.loop_triangles) * 3, int)
    me.loop_triangles.foreach_get("vertices", tri), me.loop_triangles.foreach_get("loops", loops)
    layer = {}
    for u in me.uv_layers:
        a = np.empty(len(me.loops) * 2)
        u.data.foreach_get("uv", a)
        layer[u.name] = a.reshape(-1, 2)[loops].reshape(-1, 3, 2)
    return tri.reshape(-1, 3), layer


def holds(o):
    """How much each joint holds each corner of a mesh."""
    held = np.zeros((len(o.data.vertices), len(NAMES)))
    bones = [bone_of(g.name) for g in o.vertex_groups]
    for v in o.data.vertices:
        for g in v.groups:
            if bones[g.group] is not None:
                held[v.index, bones[g.group]] += g.weight
    return held


def shares(held):
    """How much each joint holds each corner, so that it adds up to 1."""
    return held / np.maximum(1e-9, held.sum(1, keepdims=True))


def strongest(held):
    """The four joints that hold each corner the most, which are all that the viewer knows, and their shares."""
    four = np.argsort(-held, 1)[:, :4]
    return four, shares(np.take_along_axis(held, four, 1))


def group(o, name, weights):
    g = o.vertex_groups.new(name=name)
    for i in np.nonzero(weights > 0)[0]:
        g.add([int(i)], float(weights[i]), "REPLACE")
    return name


def loosen(meshes, whole, J):
    """Lets what lies in the armpits follow trunk and arm more softly. MakeHuman's clothes go from one to the other within a centimeter there, and tear open below an arm that someone lifts.

    Each corner is held as the skin around it is on average, also the skin that the clothes hide. That depends only on where it is, so a coat, its lining and the shirt below it still move as one."""
    at, held = corners(whole), shares(holds(whole))
    for o in meshes:
        v, own = corners(o), shares(holds(o))
        for s in "lr":
            shoulder, elbow = J[f"upperarm_{s}"], J[f"lowerarm_{s}"]
            long = np.linalg.norm(elbow - shoulder)
            far = lambda x: np.linalg.norm(x - shoulder + [0, 0, PIT * long], axis=1) / long
            much, some = 1 - smooth(NEAR, FAR, far(v)), far(at) < FAR + 3 * WIDE
            mine = much > 0
            near = np.exp(-((v[mine, None] - at[some]) ** 2).sum(-1) / (2 * (WIDE * long) ** 2))
            own[mine] += (shares(near @ held[some]) - own[mine]) * much[mine, None]
        o.vertex_groups.clear()
        for name, weights in zip(NAMES, own.T):
            group(o, name, weights)


def applied(o):
    """The mesh of an object, with everything applied that still changes it."""
    deps = bpy.context.evaluated_depsgraph_get()
    return bpy.data.meshes.new_from_object(o.evaluated_get(deps), preserve_all_data_layers=True, depsgraph=deps)


def only(o, stays):
    """A copy of an object with some of its faces: `stays` says for each whether it does."""
    c = o.copy()
    c.data = o.data.copy()
    bpy.context.collection.objects.link(c)
    b = bmesh.new()
    b.from_mesh(c.data)
    bmesh.ops.delete(b, geom=[f for f in b.faces if not stays[f.index]], context="FACES")
    b.to_mesh(c.data)
    b.free()
    return c


def spread(side, uv, *values):
    """Draws faces on the sheet: for every pixel, the values of the three corners mixed, and the number of the face or -1."""
    face = np.full((side, side), -1)
    out = [np.zeros((side, side, x.shape[-1])) for x in values]
    for i, t in enumerate(uv * side):
        (x0, y0), (x1, y1) = np.floor(t.min(0) - 1.5).astype(int).clip(0), np.ceil(t.max(0) + 1.5).astype(int).clip(0, side - 1)
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        (ax, ay), (bx, by), (cx, cy) = t
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9:
            continue
        w = np.stack([((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / d, ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / d], -1)
        w = np.concatenate([w, 1 - w.sum(-1, keepdims=True)], -1)
        # A pixel at an edge takes the nearest face, even when its middle is just outside.
        edge = np.linalg.norm(t - np.roll(t, 1, 0), axis=1).max()
        inside, near = (w >= 0).all(-1), (w > -1.2 / max(1.5, abs(d) / edge)).all(-1)
        ys, xs = np.nonzero(inside | (near & (face[y0:y1 + 1, x0:x1 + 1] < 0)))
        k = w[ys, xs].clip(0)
        k /= k.sum(-1, keepdims=True)
        face[ys + y0, xs + x0] = i
        for o, x in zip(out, values):
            o[ys + y0, xs + x0] = k @ x[i]
    return face, *out
