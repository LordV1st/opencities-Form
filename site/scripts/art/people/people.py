"""Builds the people of the map with MakeHuman's own shapes and clothes, in Blender without a window. See README.md.

Run `python people.py` for all of them, or name some: `python people.py loader`. Each becomes one file of shapes and one picture in $PEOPLE/made.
"""
import importlib, json, math, os, sys, time
from pathlib import Path

import bpy, numpy as np
import addon_utils, bmesh
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageFilter

ROOT = Path(os.environ.get("PEOPLE", "/tmp/people-made"))
MPFB = "bl_ext.user_default.mpfb"
#: How wide the picture of someone is, and the triangles of each shape, from the closest to the farthest. Whoever is always close has their own numbers in `PEOPLE`.
SIDE = 1024
FACES = (6400, 1500, 340)
#: The joints that a figure keeps, each after the one that carries it. The fingers of a hand move as one.
JOINTS = [("pelvis", None), ("spine_01", "pelvis"), ("spine_02", "spine_01"), ("spine_03", "spine_02"), ("neck_01", "spine_03"), ("head", "neck_01")]
for s in "lr":
    JOINTS += [(f"clavicle_{s}", "spine_03"), (f"upperarm_{s}", f"clavicle_{s}"), (f"lowerarm_{s}", f"upperarm_{s}"), (f"hand_{s}", f"lowerarm_{s}"), (f"fingers_{s}", f"hand_{s}")]
for s in "lr":
    JOINTS += [(f"thigh_{s}", "pelvis"), (f"calf_{s}", f"thigh_{s}"), (f"foot_{s}", f"calf_{s}"), (f"ball_{s}", f"foot_{s}")]
NAMES = [n for n, _ in JOINTS]
#: What a corner belongs to. The viewer gives tops, trousers and hair a color of their own.
PLAIN, TOP, LEGS, HAIR = range(4)
#: The fingers besides the thumb, and how much more each curls than the first, in degrees.
CURL = {"index": 0, "middle": 3, "ring": 6, "pinky": 8}

ORANGE, NAVY, SILVER, GLOVE = (0.93, 0.36, 0.07), (0.10, 0.13, 0.20), (0.80, 0.83, 0.84), (0.17, 0.18, 0.20)
WHITE = {"caucasian": 1}
#: The loose pieces of MakeHuman's clothes, in the order of its files. Buttons and buckles come after them.
SUITS = {
    "male_worksuit01": ["shirt", "trousers"], "male_casualsuit05": ["coat", "coat", "shirt", "trousers"], "male_casualsuit03": ["coat", "trousers"],
    "male_casualsuit02": ["trousers", "coat"], "female_elegantsuit01": ["trousers", "coat"],
}
#: Nobody here is a real person. `wear` lists MakeHuman's own clothes (CC0). `tall` is in meters.
#: The viewer reads how fast passers like to walk, in meters a second, which colors of hair suit them, who is a child, and whose clothes have silver bands. It also colors their tops, trousers and hair, except where `dyed` says how they are.
PEOPLE = {
    "loader": dict(tall=1.80, gender=1, age=.68, muscle=.62, weight=.62, race=WHITE, skin="middleage_caucasian_male", eyes="blue", wear=["male_worksuit01", "shoes03"], hair="short04", crew={"trousers": ORANGE, "shirt": ORANGE, "sleeve": NAVY, "hair": (.36, .28, .20)}, cap=NAVY),
    "mate": dict(tall=1.77, gender=1, age=.52, muscle=.62, weight=.5, race={"african": .55, "caucasian": .45}, skin="young_african_male", eyes="brown", wear=["male_casualsuit05", "shoes03"], hair="short02", crew={"trousers": ORANGE, "coat": ORANGE, "shirt": NAVY, "hair": (.10, .085, .075)}),
    "anna": dict(tall=1.70, gender=0, age=.5, muscle=.5, weight=.46, race=WHITE, skin="young_caucasian_female", eyes="green", wear=["male_casualsuit05", "shoes01"], hair="ponytail01", pace=1.3, hairs=["#7a5636", "#b08a55", "#3b2a20"]),
    "helga": dict(tall=1.63, gender=0, age=.84, muscle=.42, weight=.6, race=WHITE, skin="old_caucasian_female", eyes="grey", wear=["male_casualsuit03", "shoes04"], hair="bob02", pace=1.08, hairs=["#d3d1cc", "#a9a6a0", "#8d8078"]),
    "karin": dict(tall=1.68, gender=0, age=.64, muscle=.5, weight=.55, race=WHITE, skin="middleage_caucasian_female", eyes="brownlight", wear=["female_elegantsuit01", "shoes03"], hair="bob01", pace=1.3, hairs=["#3b2a20", "#5e4630", "#553226"]),
    "willi": dict(tall=1.74, gender=1, age=.84, muscle=.45, weight=.62, race=WHITE, skin="old_caucasian_male", eyes="lightblue", wear=["male_casualsuit05", "shoes01", "jujube_newsboy_cap"], hat=(.33, .30, .26), pace=1.08),
    "jan": dict(tall=1.83, gender=1, age=.5, muscle=.58, weight=.5, race=WHITE, skin="young_caucasian_male", eyes="blue", wear=["male_casualsuit02", "shoes04"], hair="short02", pace=1.3, hairs=["#5e4630", "#2b2320", "#a07c4f"]),
    "mia": dict(tall=1.36, gender=0, age=.2, muscle=.5, weight=.5, race=WHITE, skin="young_caucasian_female", eyes="brownlight", wear=["male_casualsuit02", "shoes04"], hair="long01", pace=1.02, child=True, hairs=["#b08a55", "#7a5636", "#4a3527"]),
    # Whoever roams the map, seen from close behind all the time. `figure.mjs` packs them.
    "you": dict(tall=1.76, gender=1, age=.48, muscle=.55, weight=.48, race=WHITE, skin="young_caucasian_male", eyes="brownlight", wear=["male_casualsuit05", "shoes01"], hair="short02", dyed={"coat": (.62, .11, .09), "shirt": (.86, .85, .81), "trousers": (.17, .24, .37), "hair": (.27, .18, .12)}, side=2048, faces=(16000,)),
}


def service(name, cls):
    return getattr(importlib.import_module(f"{MPFB}.services.{name}"), cls)


def luma(c):
    return c[..., 0] * .30 + c[..., 1] * .59 + c[..., 2] * .11


def smooth(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def grow(p):
    """A human with skin, clothes and joints, whose hidden skin is cut away. Gives its rig and each of its meshes with what it is."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    human, assets, export, objects = service("humanservice", "HumanService"), service("assetservice", "AssetService"), service("exportservice", "ExportService"), service("objectservice", "ObjectService")
    find = lambda name, folder: assets.find_asset_absolute_path(name, asset_subdir=folder) or sys.exit(f"Missing: {folder}/{name}. See README.md")
    race = {"asian": 0, "caucasian": 0, "african": 0, **p["race"]}
    body = human.create_human(macro_detail_dict={"gender": p["gender"], "age": p["age"], "muscle": p["muscle"], "weight": p["weight"], "proportions": .6, "height": .5, "cupsize": .45, "firmness": .6, "race": race})
    human.set_character_skin(find(p["skin"] + ".mhmat", "skins"), body, skin_type="GAMEENGINE")
    human.add_builtin_rig(body, "game_engine")
    put = lambda name, folder, kind: human.add_mhclo_asset(find(name + ".mhclo", folder), body, asset_type=kind, material_type="GAMEENGINE", subdiv_levels=0)
    put("low-poly", "eyes", "Eyes"), put("eyebrow001", "eyebrows", "Eyebrows")
    for name in p["wear"]:
        put(name, "clothes", "Clothes")
    if "hair" in p:
        put(p["hair"], "hair", "Hair")
    rig = body.parent
    # Hands that hang down are never flat.
    for bone in rig.pose.bones:
        finger, number = (bone.name.split("_") + [""])[:2]
        if finger in CURL:
            bone.rotation_mode = "QUATERNION"
            bone.rotation_quaternion = Quaternion(curl_axis(rig, bone), math.radians({"01": 14, "02": 24, "03": 18}[number] + CURL[finger]))
    bpy.context.view_layer.update()
    root = export.create_character_copy(body, name_suffix="_out")
    base = objects.find_object_of_type_amongst_nearest_relatives(root, "Basemesh")
    export.bake_modifiers_remove_helpers(base, bake_masks=True, bake_subdiv=True, remove_helpers=True, also_proxy=True)
    parts = [o for o in objects.get_list_of_children(root) if o.type == "MESH"]
    return root, parts


def curl_axis(rig, bone):
    """The line, in the bone's own directions, that a finger curls around toward the palm."""
    s = bone.name[-1]
    at = lambda n: rig.data.bones[f"{n}_{s}"].head_local
    along, across = (bone.bone.tail_local - bone.bone.head_local).normalized(), (at("pinky_01") - at("index_01")).normalized()
    palm = along.cross(across)
    # The palm of a hand that hangs in this pose looks down.
    axis = along.cross(palm if palm.z < 0 else -palm).normalized()
    return bone.bone.matrix_local.to_3x3().inverted() @ Vector(axis)


def image_of(o, wanted):
    """A picture of the material of a mesh, from bottom to top as Blender counts, or None."""
    for slot in o.material_slots:
        for node in slot.material.node_tree.nodes if slot.material else []:
            if node.type == "TEX_IMAGE" and node.image:
                normal = any(l.to_node.type == "NORMAL_MAP" for l in node.outputs["Color"].links)
                if normal == (wanted == "normal"):
                    return np.asarray(Image.open(bpy.path.abspath(node.image.filepath)).convert("RGBA"), dtype=np.uint8)[::-1]
    return None


def flat(o):
    """Applies what still moves a mesh, such as curled fingers, and puts it into the world."""
    deps = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(deps), preserve_all_data_layers=True, depsgraph=deps)
    mesh.transform(o.matrix_world)
    groups = [g.name for g in o.vertex_groups]
    fresh = bpy.data.objects.new(o.name + "_flat", mesh)
    for g in groups:
        fresh.vertex_groups.new(name=g)
    bpy.context.collection.objects.link(fresh)
    return fresh


def thin(o, faces):
    """Fewer faces, with the seams of the pictures where they were."""
    bpy.context.view_layer.objects.active = o
    o.data.calc_loop_triangles()
    have = len(o.data.loop_triangles)
    if have > faces:
        m = o.modifiers.new("thin", "DECIMATE")
        m.ratio, m.use_collapse_triangulate, m.delimit = faces / have, True, {"SEAM", "UV"}
        bpy.context.view_layer.update()
        deps = bpy.context.evaluated_depsgraph_get()
        mesh = bpy.data.meshes.new_from_object(o.evaluated_get(deps), preserve_all_data_layers=True, depsgraph=deps)
        o.modifiers.clear()
        o.data = mesh
    return o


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


def corners(o):
    v = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get("co", v)
    return v.reshape(-1, 3)


def kinds_of(o, p):
    """What the faces of a mesh are, such as skin or a coat."""
    name = o.name.lower()
    for suit, order in SUITS.items():
        if suit in name:
            label = pieces(o)
            big = [k for k in np.unique(label) if (label == k).sum() > 200]
            kinds = dict(zip(big, order))
            return [kinds.get(label[f.vertices[0]], "button") for f in o.data.polygons]
    kind = "hair" if p.get("hair") and p["hair"] in name else "eyes" if "low-poly" in name else "brows" if "eyebrow" in name else "shoes" if "shoes" in name else "cap" if "cap" in name else "skin"
    return [kind] * len(o.data.polygons)


def cap_of(head, top):
    """A plain cap that fits this head: the farthest point in each direction, and a little air."""
    middle = np.array([0, head[:, 1].mean(), top - .115])
    rel = head - middle
    far = np.linalg.norm(rel, axis=1)
    way = rel / far[:, None]
    rows, cols = 9, 28
    def reach(d):
        near = way @ d > .93
        return (far[near].max() if near.any() else .1) + .013
    ring = []
    for i in range(rows):
        # It sits above the eyes, and lower at the back.
        ring.append([middle + (d := np.array([math.cos(up) * math.sin(a), -math.cos(up) * math.cos(a), math.sin(up)])) * reach(d) for a in np.linspace(0, 2 * math.pi, cols, endpoint=False) for low in [16 + 11 * math.cos(a)] for up in [math.radians(low + (90 - low) * i / (rows - 1))]])
    # Neighbors even each other out, so the cap is smooth where the ears end.
    ring = np.array(ring)
    for _ in range(4):
        ring = (ring * 2 + np.roll(ring, 1, 1) + np.roll(ring, -1, 1)) / 4
    ring[-1] = ring[-1].mean(0)
    v, f = ring.reshape(-1, 3).tolist(), []
    for i in range(rows - 1):
        f += [(i * cols + j, i * cols + (j + 1) % cols, (i + 1) * cols + (j + 1) % cols, (i + 1) * cols + j) for j in range(cols)]
    # The peak: an arc in front that reaches out and bends down at its sides.
    arc = [j % cols for j in range(-4, 5)]
    for under in (0, -.004):
        start = len(v)
        for step in range(4):
            for n, j in enumerate(arc):
                a, t = (n - 4) / 4, step / 3
                x, y, z = ring[0][j]
                v.append([x * (1 + .04 * t), y - .068 * t * (1 - .55 * a * a), z + .004 + under - .010 * t - .016 * a * a * t])
        w = len(arc)
        f += [(start + i * w + j, start + i * w + j + 1, start + (i + 1) * w + j + 1, start + (i + 1) * w + j) for i in range(3) for j in range(w - 1)]
    mesh = bpy.data.meshes.new("cap")
    mesh.from_pydata(v, [], f)
    uv = mesh.uv_layers.new(name="flat")
    for loop in mesh.loops:
        x, y, z = mesh.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (x * 2 + .5, y * 2 + .5)
    o = bpy.data.objects.new("cap", mesh)
    o.vertex_groups.new(name="head").add(range(len(v)), 1, "REPLACE")
    bpy.context.collection.objects.link(o)
    return o


def joints_of(rig):
    """Where each joint is."""
    b, m = rig.data.bones, rig.matrix_world
    at = lambda n: np.array(m @ b[n].head_local)
    knuckles = lambda s: np.mean([at(f"{f}_01_{s}") for f in CURL], 0)
    return {n: knuckles(n[-1]) if n.startswith("fingers") else at(n) for n in NAMES}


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


def read(o):
    """Everything about a mesh as plain lists: corners, faces, what holds them, and both layouts of the pictures."""
    me = o.data
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    tri, loops = np.empty(n * 3, int), np.empty(n * 3, int)
    me.loop_triangles.foreach_get("vertices", tri), me.loop_triangles.foreach_get("loops", loops)
    layer = {}
    for u in me.uv_layers:
        a = np.empty(len(me.loops) * 2)
        u.data.foreach_get("uv", a)
        layer[u.name] = a.reshape(-1, 2)[loops].reshape(-1, 3, 2)
    held = np.zeros((len(me.vertices), len(NAMES)))
    bones = [bone_of(g.name) for g in o.vertex_groups]
    for v in me.vertices:
        for g in v.groups:
            if bones[g.group] is not None:
                held[v.index, bones[g.group]] += g.weight
    return corners(o), tri.reshape(-1, 3), held, layer


def islands(uv, tri):
    """Which faces hang together on a picture."""
    key = {}
    ids = np.array([[key.setdefault((v, round(u[0], 5), round(u[1], 5)), len(key)) for v, u in zip(t, c)] for t, c in zip(tri, uv)])
    return grouped(len(key), ids)[ids[:, 0]]


def lay(o, keen):
    """A second layout, on which every piece has as much room as people look at it."""
    v, tri, _, layer = read(o)
    uv, n = layer["own"].copy(), len(tri)
    label = islands(uv, tri)
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    real = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    e, f = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    drawn = np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]) / 2
    for k in np.unique(label):
        mine = label == k
        uv[mine] *= math.sqrt(real[mine].sum() / max(1e-9, drawn[mine].sum())) * keen[mine].mean()
    o.data.uv_layers.new(name="sheet")
    o.data.uv_layers.active = o.data.uv_layers["sheet"]
    o.data.calc_loop_triangles()
    flat_uv = np.zeros(len(o.data.loops) * 2).reshape(-1, 2)
    loops = np.empty(n * 3, int)
    o.data.loop_triangles.foreach_get("loops", loops)
    flat_uv[loops] = uv.reshape(-1, 2)
    o.data.uv_layers["sheet"].data.foreach_set("uv", flat_uv.ravel())
    bpy.context.view_layer.objects.active = o
    for other in bpy.context.selected_objects:
        other.select_set(False)
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=.0035, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")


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


def look_up(picture, uv):
    h, w = picture.shape[:2]
    x, y = (uv[:, 0] % 1) * w - .5, (uv[:, 1] % 1) * h - .5
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - i)[:, None], (y - j)[:, None]
    at = lambda a, b: picture[b % h, a % w].astype(np.float32) / 255
    return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy


def shrunk(picture, most=2048):
    """Large pictures are made smaller first, so that no pixel of them is skipped."""
    return picture if picture is None or picture.shape[0] <= most else np.asarray(Image.fromarray(picture).resize((most, most), Image.BOX))


def plain_cloth(picture):
    """Takes MakeHuman's own sign and the seams beside it off a blue shirt, and fills the place with the cloth around it."""
    c = picture[..., :3].astype(np.float32) / 255
    blue = c[..., 2] - c[..., 0]
    cloth = (blue > .18).astype(np.float32)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    size = c.shape[0]
    blur = lambda a, r: np.asarray(im(a).resize((size // 4, size // 4), Image.BOX).filter(ImageFilter.GaussianBlur(r / 4)).resize((size, size), Image.BILINEAR), dtype=np.float32) / 255
    around = np.stack([blur(c[..., i] * cloth, 28) for i in range(3)], -1) / np.maximum(blur(cloth, 28), .02)[..., None]
    keep = smooth(.10, .22, blue)[..., None]
    return np.concatenate([np.clip((c * keep + around * (1 - keep)) * 255, 0, 255).astype(np.uint8), picture[..., 3:]], -1)


def bands(at, kind, J, tall):
    """Where the clothes of a crew carry silver bands: around the shins, the trunk and the arms, and over the shoulders."""
    out = np.zeros(len(at), bool)
    trousers, coat = kind == "trousers", np.isin(kind, ["coat", "shirt"])
    along = lambda a, b: (at - J[a]) @ (J[b] - J[a]) / np.linalg.norm(J[b] - J[a])
    between = lambda t, low, wide=.052: (t > low) & (t < low + wide)
    for s, side in (("l", 1), ("r", -1)):
        mine = at[:, 0] * side > 0
        for low in (.07, .20):
            out |= trousers & mine & between(along(f"calf_{s}", f"foot_{s}"), low)
        sleeve = coat & (at[:, 0] * side > abs(J[f"upperarm_{s}"][0]) + .03)
        out |= sleeve & (between(along(f"upperarm_{s}", f"lowerarm_{s}"), .15) | between(along(f"lowerarm_{s}", f"hand_{s}"), .09))
    trunk = (coat | trousers) & (np.abs(at[:, 0]) < abs(J["upperarm_l"][0]) + .02)
    for low in (.585, .665):
        out |= trunk & between(at[:, 2], tall * low)
    return out | (coat & (at[:, 2] > tall * .665) & (np.abs(np.abs(at[:, 0]) - .105) < .024))


def paint(p, face, own, at, normal_up, kinds, pictures, J):
    """The colors of the sheet, and its last channel: where hair ends, or below 1 on clothes for what throws light back."""
    on = face >= 0
    kind, which = kinds[face[on]], pictures[1][face[on]]
    uv, spot = own[on], at[on]
    c = np.ones((on.sum(), 4), np.float32) * .8
    for n, (picture, bumps) in enumerate(pictures[0]):
        mine = which == n
        if picture is not None and mine.any():
            c[mine] = look_up(picture, uv[mine])
            if n == p.get("signed"):
                mine &= kind == "coat"
                c[mine] = look_up(plain_cloth(picture), uv[mine])
    rgb, alpha = c[:, :3], np.where((kind == "hair") | (kind == "brows"), c[:, 3], 1)
    lum = luma(rgb)
    def dye(mask, color, low=.5, high=1.45, much=1.0):
        """The folds of the cloth in another color."""
        if mask.any():
            rgb[mask] = np.asarray(color) * np.clip((lum[mask] / max(.02, np.median(lum[mask]))) ** much, low, high)[:, None]
    crew, dyed = p.get("crew"), p.get("dyed", {})
    for k in ("coat", "trousers", "shirt"):
        # A top, trousers and hair without a color of their own get it in the viewer.
        # Work clothes are of one color, not washed out like jeans.
        if crew and k in crew:
            dye(kind == k, crew[k], .78, 1.08, .5)
        else:
            dye(kind == k, dyed.get(k, (.74, .73, .70) if k == "shirt" else (.62,) * 3))
    dye(kind == "hair", (crew or dyed).get("hair", (.62,) * 3), .35, 1.5)
    dye(kind == "button", (.30, .30, .31))
    if "cap" in p:
        rgb[kind == "cap"] = p["cap"]
    elif "hat" in p:
        dye(kind == "cap", p["hat"])
    if crew:
        silver = bands(spot, kind, J, p["raw"])
        rgb[silver] = np.asarray(SILVER) * np.clip(lum[silver] / max(.02, np.median(lum[silver])), .75, 1.15)[:, None]
        alpha[silver] = .5
        for s, side in (("l", 1), ("r", -1)):
            way = J[f"hand_{s}"] - J[f"lowerarm_{s}"]
            past, arm = (spot - J[f"hand_{s}"]) @ way / np.linalg.norm(way), (kind == "skin") & (spot[:, 0] * side > .2) & (spot[:, 2] < p["raw"] * .85)
            dye(arm & (past > -.035), GLOVE)
            if "sleeve" in crew:
                dye(arm & (past <= -.035), crew["sleeve"], .85, 1.15)
    for n, (_, bumps) in enumerate(pictures[0]):
        mine = which == n
        if bumps is not None and mine.any():
            rgb[mine] *= np.clip(1 + .55 * normal_up(bumps, uv[mine], face[on][mine]), .6, 1.35)[:, None]
    sheet = np.zeros((*face.shape, 4), np.float32)
    sheet[on] = np.concatenate([rgb, alpha[:, None]], 1)
    return sheet


def shade(o, skip, side):
    """How much of the sky each spot of the sheet sees, with everything of the kinds in `skip` out of the way."""
    copy = o.copy()
    copy.data = o.data.copy()
    bpy.context.collection.objects.link(copy)
    b = bmesh.new()
    b.from_mesh(copy.data)
    bmesh.ops.delete(b, geom=[f for f in b.faces if copy.data.materials[f.material_index].name.split("|")[1] in skip], context="FACES")
    b.to_mesh(copy.data)
    b.free()
    image = bpy.data.images.new("shade", side, side, float_buffer=True)
    copy.data.materials.clear()
    m = bpy.data.materials.new("shade")
    m.use_nodes = True
    node = m.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    m.node_tree.nodes.active = node
    copy.data.materials.append(m)
    copy.data.polygons.foreach_set("material_index", np.zeros(len(copy.data.polygons), np.int32))
    copy.data.uv_layers.active = copy.data.uv_layers["sheet"]
    scene = bpy.context.scene
    scene.render.engine, scene.cycles.samples, scene.render.bake.margin = "CYCLES", 48, 6
    scene.world = scene.world or bpy.data.worlds.new("w")
    scene.world.light_settings.distance = .22
    others = [x for x in scene.objects if x is not copy]
    for x in others:
        x.hide_render = True
    for x in list(bpy.context.selected_objects):
        x.select_set(False)
    copy.select_set(True)
    bpy.context.view_layer.objects.active = copy
    bpy.ops.object.bake(type="AO", use_clear=True)
    out = np.empty(side * side * 4, np.float32)
    image.pixels.foreach_get(out)
    bpy.data.objects.remove(copy)
    return out.reshape(side, side, 4)[..., 0]


def lean(v, tri, own):
    """Turns the bumps of a picture into a light from above: how much more, or less, each spot looks up than its face does."""
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    d1, d2, e1, e2 = own[:, 1] - own[:, 0], own[:, 2] - own[:, 0], b - a, c - a
    det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
    det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
    unit = lambda x: x / np.maximum(1e-9, np.linalg.norm(x, axis=1, keepdims=True))
    right, up = unit((e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / det), unit((e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / det)
    def of(bumps, uv, face):
        n = look_up(bumps, uv)[:, :2] * 2 - 1
        return n[:, 0] * right[face, 2] + n[:, 1] * up[face, 2]
    return of


#: Faces of each kind of thing in the closest shape, as shares.
SHARES = {"skin": 34, "hair": 17, "coat": 22, "trousers": 14, "shirt": 5, "shoes": 7, "eyes": 1.5, "brows": 1.2, "cap": 5, "button": 1}
#: How much more people look at some things than at a sleeve.
KEEN = {"eyes": 2.2, "brows": 1.6, "hair": .85, "shoes": .75, "trousers": .85, "shirt": .8, "cap": .8, "button": .7}


def open_to(meshes):
    """Tells whether a face can be seen from anywhere. The inside of a mouth and skin below a coat can't."""
    v, f = [], []
    for o in meshes:
        f += [[i + len(v) for i in x.vertices] for x in o.data.polygons]
        v += [x.co.copy() for x in o.data.vertices]
    tree = BVHTree.FromPolygons(v, f)
    ways = [Vector((math.sqrt(1 - z * z) * math.cos(i * 2.4), math.sqrt(1 - z * z) * math.sin(i * 2.4), z)) for i in range(48) for z in [(i + .5) / 24 - 1]]
    def seen(face):
        spot = face.calc_center_median() + face.normal * .0015
        return any(d.dot(face.normal) > .05 and tree.ray_cast(spot, d, .4)[0] is None for d in ways)
    return seen


def joined(name, p):
    """One mesh with everything someone wears, thinned, with a layout of its own. Its materials say what each face is."""
    rig, sources = grow(p)
    joints = joints_of(rig)
    pictures, made = [], []
    for o in sources:
        f = flat(o)
        if not f.data.polygons:
            continue
        f.name = o.name
        if "casualsuit02" in o.name:
            p["signed"] = len(pictures)
        made.append((f, len(pictures)))
        color = image_of(o, "color")
        if "low-poly" in o.name:
            iris = service("assetservice", "AssetService").find_asset_absolute_path(p["eyes"] + ".mhmat", asset_subdir="eyes")
            color = np.asarray(Image.open(iris.replace(".mhmat", "_eye.png")).convert("RGBA"))[::-1]
        pictures.append((shrunk(color), shrunk(image_of(o, "normal"))))
    skin = next(corners(f) for f, _ in made if f.name.startswith("Human_out"))
    p["raw"] = skin[:, 2].max()
    if "cap" in p:
        cap = cap_of(skin[skin[:, 2] > p["raw"] - .2], p["raw"])
        made.append((cap, len(pictures)))
        pictures.append((None, None))
    todo, seen = [], open_to(f for f, _ in made)
    for f, n in made:
        kinds = kinds_of(f, p)
        names = sorted(set(kinds))
        f.data.materials.clear()
        for k in names:
            f.data.materials.append(bpy.data.materials.new(f"{n}|{k}"))
        f.data.polygons.foreach_set("material_index", np.array([names.index(k) for k in kinds], np.int32))
        b = bmesh.new()
        b.from_mesh(f.data)
        b.faces.ensure_lookup_table()
        bmesh.ops.delete(b, geom=[b.faces[i] for i, k in enumerate(kinds) if k == "skin" and not seen(b.faces[i])], context="FACES")
        if p.get("crew") and names == ["skin"]:
            # Gloves and long sleeves are thicker than the arms below them.
            b.normal_update()
            for x in b.verts:
                if abs(x.co.x) > .2 and x.co.z < p["raw"] * .85:
                    x.co += x.normal * .005
        b.to_mesh(f.data)
        b.free()
        f.data.uv_layers[0].name = "own"
        for layer in list(f.data.uv_layers)[1:]:
            f.data.uv_layers.remove(layer)
        todo.append((f, sum(SHARES[k] for k in names)))
    total = sum(x for _, x in todo)
    for f, share in todo:
        thin(f, int(p["faces"][0] * share / total))
    for x in list(bpy.context.selected_objects):
        x.select_set(False)
    for f, _ in todo:
        f.select_set(True)
    bpy.context.view_layer.objects.active = todo[0][0]
    bpy.ops.object.join()
    whole = bpy.context.view_layer.objects.active
    v, tri, *_ = read(whole)
    kinds, _ = faces_of(whole)
    face_at = v[tri].mean(1)
    keen = np.array([KEEN.get(k, 1) for k in kinds], float)
    keen[(kinds == "skin") & (face_at[:, 2] > p["raw"] * .845)] = 2.1
    lay(whole, keen)
    return whole, pictures, joints


def faces_of(o):
    """For each triangle, what it is and the number of its picture."""
    me = o.data
    me.calc_loop_triangles()
    slot = np.empty(len(me.loop_triangles), int)
    me.loop_triangles.foreach_get("material_index", slot)
    names = [m.name.split(".")[0].split("|") for m in me.materials]
    return np.array([k for _, k in names])[slot], np.array([int(n) for n, _ in names])[slot]


def shape_of(o, scale):
    """The corners of a shape as the viewer reads them: where, which way it faces, where on the sheet, what it is, and what holds it."""
    v, tri, held, layer = read(o)
    kinds, _ = faces_of(o)
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    flat_n = np.cross(b - a, c - a)
    # Corners at the same spot share their direction, so that seams don't show.
    _, same = np.unique(np.round(v, 4), axis=0, return_inverse=True)
    same = same.ravel()
    total = np.zeros((same.max() + 1, 3))
    for i in range(3):
        np.add.at(total, same[tri[:, i]], flat_n)
    n = total[same]
    n /= np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))
    role = np.array([{"coat": TOP, "trousers": LEGS, "hair": HAIR}.get(k, PLAIN) for k in kinds]).repeat(3)
    fine = np.array([k in ("hair", "brows") for k in kinds]).repeat(3)
    key = np.concatenate([tri.reshape(-1, 1), np.round(layer["sheet"].reshape(-1, 2) * 65535), role[:, None], fine[:, None]], 1).astype(np.int64)
    one, index = np.unique(key, axis=0, return_inverse=True)
    at = one[:, 0]
    four = np.argsort(-held[at], 1)[:, :4]
    weight = np.take_along_axis(held[at], four, 1)
    weight = np.round(weight / np.maximum(1e-9, weight.sum(1, keepdims=True)) * 255)
    weight[:, 0] += 255 - weight.sum(1)
    turned = lambda x: np.stack([x[:, 0], x[:, 2], -x[:, 1]], 1)
    return dict(at=turned(v[at]) * scale, normal=turned(n[at]), uv=one[:, 1:3], role=one[:, 3] + 4 * one[:, 4], bones=four, weights=weight, index=index.ravel())


def make(name):
    began, p = time.time(), {"side": SIDE, "faces": FACES, **PEOPLE[name]}
    whole, pictures, J = joined(name, p)
    v, tri, _, layer = read(whole)
    kinds, which = faces_of(whole)
    face, own, at = spread(p["side"], layer["sheet"], layer["own"], v[tri])
    sheet = paint(p, face, own, at, lean(v, tri, layer["own"]), kinds, (pictures, which), J)
    dark = shade(whole, {"hair", "brows"}, p["side"])
    on = (face >= 0) & ~np.isin(kinds[face], ["hair", "brows", "eyes"])
    sheet[on, :3] *= (.42 + .58 * np.clip(dark[on], 0, 1) ** 1.1)[:, None]
    sheet = bleed(sheet, face >= 0)
    Image.fromarray((np.clip(sheet[::-1], 0, 1) * 255).round().astype(np.uint8)).save(ROOT / "made" / f"{name}.png", compress_level=1)
    scale = p["tall"] / p["raw"]
    shapes = [shape_of(whole, scale)]
    for faces in p["faces"][1:]:
        shapes.append(shape_of(thin(whole, faces), scale))
    turned = lambda x: [round(float(q) * scale, 4) for q in (x[0], x[2], -x[1])]
    kinds_of_number = dict(at="<i2", normal="i1", uv="<u2", bones="u1", weights="u1", index="<u2")
    data = b""
    for s in shapes:
        s["at"], s["normal"] = np.concatenate([np.round(s["at"] * 10000), s["role"][:, None]], 1), np.pad(np.round(s["normal"] * 127), ((0, 0), (0, 1)))
        data += b"".join(np.asarray(s[k]).astype(t).tobytes() for k, t in kinds_of_number.items())
    (ROOT / "made" / f"{name}.bin").write_bytes(data)
    (ROOT / "made" / f"{name}.json").write_text(json.dumps({"name": name, **{k: p[k] for k in ("tall", "pace", "hairs", "child") if k in p}, **({"bands": True} if "crew" in p else {}), "shapes": [[len(s["at"]), len(s["index"])] for s in shapes], "joints": [turned(J[n]) for n in NAMES]}))
    print(name, [(len(s["at"]), len(s["index"]) // 3) for s in shapes], f"{(face >= 0).mean():.0%} of the sheet", round(time.time() - began, 1), "s", flush=True)


def bleed(sheet, on):
    """Lets the colors run a little over the edges of each piece, so that smaller copies of the picture show no seams."""
    for _ in range(6):
        total, count = np.zeros_like(sheet), np.zeros(on.shape, np.float32)
        for d, axis in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            near = np.roll(on, d, axis)
            total += np.roll(sheet, d, axis) * near[..., None]
            count += near
        new = ~on & (count > 0)
        sheet[new] = total[new] / count[new][:, None]
        on = on | new
    rest = sheet[on].mean(0)
    rest[3] = 0
    sheet[~on] = rest
    return sheet


if __name__ == "__main__":
    addon_utils.enable(MPFB, default_set=True)
    (ROOT / "made").mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or PEOPLE:
        make(name)
