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
from scipy.spatial import cKDTree

from drape import drape
from faces import WIDE, filled, fringe, laid, lifted, middle_of, off_skin, sheet_of, shell, slimmed, sunk, tree_in, tree_of
from mesh import CURL, NAMES, applied, corners, grouped, holds, look_up, loosen, luma, only, pieces, smooth, spread, strongest, triangles, unit
from views import FACES as PAINTED

ROOT = Path(os.environ.get("PEOPLE", "/tmp/people-made"))
MPFB = "bl_ext.user_default.mpfb"
#: How wide the picture of someone is, and the triangles of each shape, from the closest to the farthest. Whoever is always close has their own numbers in `PEOPLE`.
SIDE = 1024
FACES = (6400, 1500, 340)
#: What a corner belongs to. The viewer gives tops, trousers and hair a color of their own.
PLAIN, TOP, LEGS, HAIR = range(4)

#: How far the corners of a mouth go up, from 0 to 1.
SMILE = .35

ORANGE, NAVY, SILVER, GLOVE = (0.93, 0.36, 0.07), (0.10, 0.13, 0.20), (0.80, 0.83, 0.84), (0.17, 0.18, 0.20)
WHITE = {"caucasian": 1}
#: The loose pieces of MakeHuman's clothes, in the order of its files. Buttons and buckles come after them.
SUITS = {
    "male_worksuit01": ["shirt", "trousers"], "male_casualsuit05": ["coat", "coat", "shirt", "trousers"], "male_casualsuit03": ["coat", "trousers"],
    "male_casualsuit02": ["trousers", "coat"], "female_elegantsuit01": ["trousers", "coat"], "male_casualsuit04": ["coat", "trousers"],
    "female_casualsuit01": ["coat", "trousers"],
}
#: Blue shirts with MakeHuman's own sign on them: whether they keep the stripes on their shoulders and hems, and where that sign is on their pictures: its middle from the left and from below, and half its width.
SIGNED = {"male_casualsuit02": (False, .558, .833, .062), "male_casualsuit04": (True, .558, .833, .062), "female_casualsuit01": (False, .795, .768, .08)}
#: The suits whose top is a shirt that is closed in front.
BUTTONED = {"male_casualsuit03", "female_elegantsuit01"}
#: The suits that lie close to the skin.
NARROW = {"female_casualsuit01"}
#: Makes a skin that is pale in its picture as warm as the others.
WARMER = {"young_caucasian_female": (.97, .90, .84)}
#: What athletes wear: a shirt with short sleeves, trousers that end above the knee, high socks and black shoes.
KIT = dict(lifts=True, plain=True, short=.16, wear=["male_casualsuit04", "joepal_crude_high_socks", "shoes04"])
#: What makes a face of MakeHuman's friendlier: larger eyes, a narrower nose, fuller lips and a slimmer neck. Everybody adds something of their own.
MAN = {"eyes/l-eye-scale-incr": .3, "eyes/l-eye-height2-incr": .3, "nose/nose-scale-horiz-decr": .2, "nose/nose-width3-decr": .2, "mouth/mouth-upperlip-volume-incr": .2, "mouth/mouth-lowerlip-volume-incr": .2, "neck/neck-scale-horiz-decr": .3, "eyebrows/eyebrows-trans-up": .2, "cheek/l-cheek-bones-incr": .25}
WOMAN = {"eyes/l-eye-scale-incr": .45, "eyes/l-eye-height2-incr": .4, "eyes/l-eye-corner2-up": .2, "nose/nose-scale-horiz-decr": .4, "nose/nose-scale-vert-decr": .2, "nose/nose-width3-decr": .3, "mouth/mouth-upperlip-volume-incr": .35, "mouth/mouth-lowerlip-volume-incr": .35, "mouth/mouth-cupidsbow-incr": .3, "chin/chin-width-decr": .3, "neck/neck-scale-horiz-decr": .5, "eyebrows/eyebrows-trans-up": .3, "cheek/l-cheek-bones-incr": .3}
#: Nobody here is a real person. `wear` lists MakeHuman's own clothes (CC0), and `takes` which parts of a suit someone wears, and as what, if not all of it. `tall` is in meters. Who `lifts` an arm higher than the shoulder, for balloons or the buttons of a lift, needs softer armpits, and so does Anna, whose jacket is not from the suit of her shirt. The others only walk.
#: The viewer reads how fast passers like to walk, in meters a second, which colors of hair suit them, who is a child, and whose clothes have silver bands. It also colors their tops, trousers and hair, except where `dyed` says how they are.
PEOPLE = {
    "loader": dict(lifts=True, tall=1.80, gender=1, age=.68, muscle=.62, weight=.62, race=WHITE, skin="middleage_caucasian_male", eyes="blue", wear=["male_worksuit01", "shoes03"], hair="short04", shell=True, face={**MAN, "head/head-square": .3, "nose/nose-hump-incr": .3, "chin/chin-width-incr": .3}, crew={"trousers": ORANGE, "shirt": ORANGE, "sleeve": NAVY, "hair": (.36, .28, .20)}, cap=NAVY),
    "mate": dict(lifts=True, tall=1.77, gender=1, age=.52, muscle=.62, weight=.5, race={"african": .55, "caucasian": .45}, skin="young_african_male", eyes="brown", wear=["male_casualsuit05", "shoes03"], hair="culturalibre_hair_02", shell=True, face={**MAN, "nose/nose-scale-horiz-decr": .1, "head/head-oval": .4, "chin/chin-prominent-incr": .2}, crew={"trousers": ORANGE, "coat": ORANGE, "shirt": NAVY, "hair": (.10, .085, .075)}),
    "anna": dict(lifts=True, tall=1.70, gender=0, age=.5, muscle=.5, weight=.46, race=WHITE, skin="young_caucasian_female", eyes="green", wear=["female_casualsuit01", "male_casualsuit05", "shoes01"], takes={"female_casualsuit01": {"coat": "shirt", "trousers": "trousers"}, "male_casualsuit05": {"coat": "coat"}}, hair="ponytail01", face={**WOMAN, "nose/nose-point-up": .35, "head/head-oval": .3, "chin/chin-triangle": .3}, pace=1.3, hairs=["#4d3626", "#6a4c33", "#3a2a1f"]),
    "helga": dict(tall=1.63, gender=0, age=.84, muscle=.42, weight=.6, race=WHITE, skin="old_caucasian_female", eyes="grey", wear=["female_casualsuit01", "female_elegantsuit01", "shoes04"], takes={"female_casualsuit01": {"trousers": "trousers"}, "female_elegantsuit01": {"coat": "coat"}}, hair="littleright_bobcut_hair", shell=True, slim=.4, fringe=True, face={**WOMAN, "nose/nose-scale-horiz-decr": .2, "nose/nose-hump-incr": .2, "head/head-round": .4, "chin/chin-width-decr": .1}, pace=1.08, hairs=["#797067", "#a09890", "#736a61"]),
    "karin": dict(face={**WOMAN, "nose/nose-point-up": .25, "nose/nose-hump-decr": .3, "mouth/mouth-upperlip-height-incr": .25, "mouth/mouth-lowerlip-height-incr": .2, "chin/chin-triangle": .2, "head/head-oval": .4, "cheek/l-cheek-bones-incr": .4, "forehead/forehead-scale-vert-decr": .5}, tall=1.68, gender=0, age=.58, muscle=.48, weight=.50, race=WHITE, skin="middleage_caucasian_female", eyes="brownlight", wear=["female_elegantsuit01", "shoes03"], hair="toigo_blunt_bob", pace=1.3, hairs=["#3b2a20", "#5e4630", "#553226"]),
    "willi": dict(tall=1.74, gender=1, age=.84, muscle=.45, weight=.62, race=WHITE, skin="old_caucasian_male", eyes="lightblue", wear=["male_casualsuit05", "shoes01", "jujube_newsboy_cap"], hat=(.33, .30, .26), face={**MAN, "head/head-rectangular": .3, "nose/nose-hump-incr": .4, "ears/l-ear-scale-incr": .3}, pace=1.08),
    "jan": dict(tall=1.83, gender=1, age=.5, muscle=.58, weight=.5, race=WHITE, skin="young_caucasian_male", eyes="blue", wear=["male_casualsuit02", "shoes04"], hair="short02", shell=True, face={**MAN, "head/head-diamond": .35, "chin/chin-cleft-incr": .3, "nose/nose-greek-incr": .2}, pace=1.3, hairs=["#4e3a2d", "#5b452f", "#3d2f27"]),
    "mia": dict(tall=1.36, gender=0, age=.2, muscle=.5, weight=.5, race=WHITE, skin="young_caucasian_female", eyes="brownlight", wear=["male_casualsuit02", "shoes04"], hair="long01", face={"eyes/l-eye-scale-incr": .25, "eyes/l-eye-height2-incr": .3, "nose/nose-scale-horiz-decr": .2, "nose/nose-point-up": .3, "cheek/l-cheek-volume-incr": .3, "mouth/mouth-upperlip-volume-incr": .2, "head/head-round": .2}, pace=1.02, child=True, hairs=["#674d3b", "#826349", "#513c2d"]),
    # Whoever plays and trains on a sports ground. `short` is where their trousers end, as a share of the way from the knee to the hip, and `plain` says that they are of plain cloth with a stripe. `face` shapes a face with MakeHuman's own numbers, so that no two look the same.
    "ben": dict(KIT, tall=1.82, gender=1, age=.5, muscle=.7, weight=.47, race=WHITE, skin="young_caucasian_male", eyes="blue", hair="short01", shell=True, hairs=["#543f2f", "#40302a"], face={**MAN, "head/head-oval": .5, "nose/nose-hump-incr": .5, "chin/chin-width-incr": .4}),
    "sami": dict(KIT, tall=1.78, gender=1, age=.47, muscle=.72, weight=.44, race={"african": .8, "caucasian": .2}, skin="young_african_male", eyes="brown", hair="afro01", shell=True, hairs=["#25221e"], face={**MAN, "nose/nose-scale-horiz-decr": .1, "head/head-diamond": .4, "chin/chin-prominent-incr": .3}),
    "emre": dict(KIT, tall=1.75, gender=1, age=.56, muscle=.64, weight=.54, race={"caucasian": .75, "asian": .25}, skin="middleage_caucasian_male", eyes="brown", hair="short04", shell=True, hairs=["#23201c", "#3a2f28"], face={**MAN, "head/head-square": .5, "nose/nose-curve-convex": .5, "chin/chin-height-decr": .3}),
    "ole": dict(KIT, wear=["male_casualsuit02", "joepal_crude_high_socks", "shoes04"], gloves=(.80, .82, .80), tall=1.90, gender=1, age=.54, muscle=.68, weight=.56, race=WHITE, skin="toigo_light_skin_male_ginger", eyes="green", hair="culturalibre_hair_02", shell=True, hairs=["#57321e"], face={**MAN, "head/head-rectangular": .6, "nose/nose-greek-incr": .5, "chin/chin-cleft-incr": .5}),
    "lea": dict(KIT, tall=1.71, gender=0, age=.47, muscle=.62, weight=.44, race=WHITE, skin="young_caucasian_female2", eyes="brownlight", hair="ponytail01", hairs=["#4e3728", "#6b4e35"], face={**WOMAN, "head/head-oval": .4, "cheek/l-cheek-bones-incr": .4}),
    "yuna": dict(KIT, tall=1.64, gender=0, age=.5, muscle=.6, weight=.46, race={"asian": .9, "caucasian": .1}, skin="young_asian_female", eyes="brown", hair="rehmanpolanski_hair_bun_brown", hairs=["#211e19", "#33261f"], face={**WOMAN, "eyes/l-eye-corner2-up": .3, "head/head-diamond": .3}),
    "nele": dict(KIT, tall=1.38, gender=0, age=.2, muscle=.55, weight=.48, race=WHITE, skin="young_caucasian_female", eyes="green", hair="braid01", fringe=True, slim=.35, hairs=["#8b6d51"], face={"eyes/l-eye-scale-incr": .25, "eyes/l-eye-height2-incr": .3, "nose/nose-scale-horiz-decr": .3, "cheek/l-cheek-volume-incr": .2, "head/head-round": .4}),
    "udo": dict(plain=True, tall=1.77, gender=1, age=.8, muscle=.5, weight=.68, race=WHITE, skin="old_caucasian_male", eyes="grey", wear=["male_casualsuit02", "shoes04"], hair="short01", shell=True, hairs=["#7e7369"], face={**MAN, "head/head-round": .5, "nose/nose-hump-incr": .4}),
    # Whoever roams the map, seen from close behind all the time. `figure.mjs` packs them.
    "you": dict(lifts=True, tall=1.76, gender=1, age=.48, muscle=.55, weight=.48, race=WHITE, skin="young_caucasian_male", eyes="brownlight", wear=["male_casualsuit05", "shoes01"], hair="culturalibre_hair_05", shell=True, fringe=True, face={"eyes/l-eye-scale-incr": .3, "eyes/l-eye-height2-incr": .35, "eyes/l-eye-eyefold-up": .3, "nose/nose-scale-horiz-decr": .25, "nose/nose-width3-decr": .2, "nose/nose-hump-decr": .2, "mouth/mouth-upperlip-volume-incr": .2, "mouth/mouth-lowerlip-volume-incr": .2, "mouth/mouth-scale-horiz-incr": .2, "chin/chin-bones-incr": .25, "chin/chin-prominent-incr": .25, "head/head-oval": .3, "neck/neck-scale-horiz-decr": .4, "eyebrows/eyebrows-trans-up": .2, "cheek/l-cheek-bones-incr": .35}, dyed={"coat": (.62, .11, .09), "shirt": (.86, .85, .81), "trousers": (.17, .24, .37), "hair": (.27, .18, .12)}, side=2048, faces=(16000,)),
}


def service(name, cls):
    return getattr(importlib.import_module(f"{MPFB}.services.{name}"), cls)


def grow(p):
    """A human with skin, clothes and joints, whose hidden skin is cut away. Gives its rig, each of its meshes with what it is, and its skin before anything was cut away."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    human, assets, export, objects = service("humanservice", "HumanService"), service("assetservice", "AssetService"), service("exportservice", "ExportService"), service("objectservice", "ObjectService")
    find = lambda name, folder: assets.find_asset_absolute_path(name, asset_subdir=folder) or sys.exit(f"Missing: {folder}/{name}. See README.md")
    race = {"asian": 0, "caucasian": 0, "african": 0, **p["race"]}
    body = human.create_human(macro_detail_dict={"gender": p["gender"], "age": p["age"], "muscle": p["muscle"], "weight": p["weight"], "proportions": .6, "height": .5, "cupsize": .45, "firmness": .6, "race": race})
    # Without a smile, everybody looks a little grim. What `face` says of the left eye or cheek holds for the right one too.
    for name, weight in {"expression/units/caucasian/mouth-corner-puller": SMILE, **p.get("face", {})}.items():
        for one in dict.fromkeys((name, name.replace("/l-", "/r-"))):
            service("targetservice", "TargetService").load_target(body, str(Path(importlib.import_module(MPFB).__file__).parent / f"data/targets/{one}.target.gz"), weight=weight)
    human.set_character_skin(find(p["skin"] + ".mhmat", "skins"), body, skin_type="GAMEENGINE")
    human.add_builtin_rig(body, "game_engine")
    bpy.context.view_layer.update()
    whole = flat(body)
    put = lambda name, folder, kind: human.add_mhclo_asset(find(name + ".mhclo", folder), body, asset_type=kind, material_type="GAMEENGINE", subdiv_levels=0)
    put("low-poly", "eyes", "Eyes")
    # A painted face has its brows and lashes in the picture.
    if "views" not in p:
        put("eyebrow001", "eyebrows", "Eyebrows"), put("eyelashes01", "eyelashes", "Eyelashes")
    for name in p["wear"]:
        put(name, "clothes", "Clothes")
    if "hair" in p:
        hair = put(p["hair"], "hair", "Hair")
        if "fringe" in p:
            fringe(hair, middle_of(body.parent))
        if "slim" in p:
            slimmed(hair, whole, p["slim"])
    if "short" in p:
        # MakeHuman leaves out the skin below a suit, and with it the knees that show once its trousers are cut.
        body.modifiers.remove(body.modifiers[f"Delete.{next(name for name in p['wear'] if name in SUITS and 'trousers' in order_of(name, p))}"])
    for suit in p.get("takes", {}):
        uncover(body, whole, suit, p)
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
    return root, parts, whole


def uncover(body, whole, suit, p):
    """Gives back the skin below the parts of a suit that someone leaves off. The rest stays away, or it would poke through narrow clothes."""
    cloth = flat(next(o for o in bpy.data.objects if suit in o.name.lower() and o.type == "MESH"))
    worn = parts_at(cloth, order_of(suit, p)) != ""
    # `whole` lacks only MakeHuman's helpers, which come after the skin, so its corners have the same numbers as those of the body.
    body.vertex_groups[f"Delete.{suit}"].remove(np.flatnonzero(~worn[cKDTree(corners(cloth)).query(corners(whole))[1]]).tolist())
    bpy.data.objects.remove(cloth)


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
    mesh = applied(o)
    mesh.transform(o.matrix_world)
    groups = [g.name for g in o.vertex_groups]
    fresh = bpy.data.objects.new(o.name + "_flat", mesh)
    for g in groups:
        fresh.vertex_groups.new(name=g)
    bpy.context.collection.objects.link(fresh)
    return fresh


def thin(o, faces, middle=None):
    """Fewer faces, with the seams of the pictures where they were. Around the `middle` of a head they keep more than their share, most of all in the face and at the lips, or the mouth breaks open."""
    bpy.context.view_layer.objects.active = o
    o.data.calc_loop_triangles()
    have = len(o.data.loop_triangles)
    if have > faces:
        was = tree_in(o)
        m = o.modifiers.new("thin", "DECIMATE")
        m.ratio, m.use_collapse_triangulate, m.delimit = faces / have, True, {"SEAM", "UV"}
        if middle is not None:
            x, y, z = (corners(o) - middle).T
            head = (np.abs(x) < .1) & (z > -.21) & (z < .06)
            face = head & (np.abs(x) < .07) & (y < -.03) & (z > -.125)
            m.vertex_group, m.vertex_group_factor, m.invert_vertex_group = o.vertex_groups.new(name="dear").name, .2, True
            for on, much in ((head, .2), (face, .5), (face & (np.abs(x) < .04) & (z > -.105) & (z < -.045), .97)):
                o.vertex_groups["dear"].add(np.flatnonzero(on).tolist(), much, "REPLACE")
        bpy.context.view_layer.update()
        o.data = applied(o)
        o.modifiers.clear()
        if middle is not None:
            o.vertex_groups.remove(o.vertex_groups["dear"])
        unfold(o, was)
    return o


def unfold(o, was):
    """Turns the edges at which a simpler shape lies folded over itself, because no light gets to such a spot. `was` is the shape before, as a tree."""
    b = bmesh.new()
    b.from_mesh(o.data)
    layers = b.loops.layers.uv.values()

    def folded(f):
        around = sum((g.normal * g.calc_area() for e in f.edges for g in e.link_faces if g is not f), Vector())
        return f.normal.dot(around) < 0 and f.normal.dot(was.find_nearest(f.calc_center_median())[1]) < 0

    def smooth_across(e):
        """Whether the pictures and the material go on across an edge."""
        if not e.is_manifold or e.link_faces[0].material_index != e.link_faces[1].material_index:
            return False
        a, c = e.link_loops
        return all((x[u].uv - y[u].uv).length < 1e-5 for u in layers for x, y in ((a, c.link_loop_next), (a.link_loop_next, c)))

    for _ in range(4):
        b.normal_update()
        for f in [f for f in b.faces if folded(f)]:
            # One of its corners has crossed the edge on the other side.
            if f.is_valid and smooth_across(across := max(f.edges, key=lambda e: e.calc_length())):
                bmesh.utils.edge_rotate(across)
    b.to_mesh(o.data)
    b.free()


def order_of(suit, p):
    """What each loose piece of a suit is to someone, or nothing if they leave it off."""
    return [p["takes"][suit].get(k, "") for k in SUITS[suit]] if suit in p.get("takes", {}) else SUITS[suit]


def suit_of(name):
    return next((suit for suit in SUITS if suit in name.lower()), None)


def parts_at(o, order):
    """Which part of a suit each of its corners belongs to, or nothing where someone leaves that part off, with its buttons."""
    label, v = pieces(o), corners(o)
    kinds = dict(zip([k for k in np.unique(label) if (label == k).sum() > 200], order))
    large = np.isin(label, list(kinds))
    for k in set(np.unique(label)) - set(kinds):
        kinds[k] = "button" if kinds[label[large][np.linalg.norm(v[large] - v[label == k].mean(0), axis=1).argmin()]] else ""
    return np.array([kinds[k] for k in label])


def parts_of(o, name, p):
    """A mesh with what it is, such as skin or shoes. A suit comes apart into its coat, its trousers and so on."""
    name, suit = name.lower(), suit_of(name)
    if not suit:
        return [(o, "hair" if p.get("hair") and p["hair"] in name else "eyes" if "low-poly" in name else "brows" if "eyebrow" in name or "eyelash" in name else "shoes" if "shoes" in name else "socks" if "socks" in name else "cap" if "cap" in name else "skin")]
    at = parts_at(o, order_of(suit, p))
    each = np.array([at[f.vertices[0]] for f in o.data.polygons])
    parts = [(only(o, each == k), str(k)) for k in np.unique(each) if k]
    bpy.data.objects.remove(o)
    return parts


def shorn(o, z):
    """Cuts off what of a mesh lies below a height, in a straight line."""
    b = bmesh.new()
    b.from_mesh(o.data)
    bmesh.ops.bisect_plane(b, geom=[*b.verts, *b.edges, *b.faces], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_inner=True)
    b.to_mesh(o.data)
    b.free()


def less(o, stays):
    """Leaves only some faces of a mesh: `stays` says for each whether it does."""
    some = only(o, stays)
    o.data = some.data
    bpy.data.objects.remove(some)


def lowered(o, z):
    """Takes out every loose piece of a mesh that rises above a height, such as the thin socks that come with shoes."""
    label = pieces(o)
    tall = set(label[corners(o)[:, 2] > z])
    less(o, [label[f.vertices[0]] not in tall for f in o.data.polygons])


def cap_of(body, hair, top):
    """A plain cap that fits this head and its hair: the farthest point in each direction, and a little air. Also gives the hair without what lies deep in the cap."""
    head = corners(body)
    head = head[head[:, 2] > top - .2]
    middle = np.array([0, head[:, 1].mean(), top - .115])
    # It sits above the eyes, and lower at the back. In degrees over the middle of the head.
    edge = lambda a: 16 + 11 * np.cos(a)
    def seen(v):
        x, y, z = np.moveaxis(v - middle, -1, 0)
        return np.degrees(np.arctan2(z, np.hypot(x, y))) < edge(np.arctan2(x, -y)) + 4
    out = seen(corners(hair))
    hair = only(hair, [any(out[v] for v in f.vertices) for f in hair.data.polygons])
    head = np.concatenate([head, corners(hair)])
    rel = head - middle
    far = np.linalg.norm(rel, axis=1)
    way = rel / far[:, None]
    rows, cols = 9, 28
    def reach(d):
        near = way @ d > .97
        return (far[near].max() if near.any() else .1) + .006
    ring = []
    for i in range(rows):
        ring.append([middle + (d := np.array([math.cos(up) * math.sin(a), -math.cos(up) * math.cos(a), math.sin(up)])) * reach(d) for a in np.linspace(0, 2 * math.pi, cols, endpoint=False) for low in [edge(a)] for up in [math.radians(low + (90 - low) * i / (rows - 1))]])
    # Neighbors even each other out, so the cap is smooth where the ears end. It never gets tighter by that, or hair comes through.
    ring = np.array(ring)
    for _ in range(4):
        even = (ring * 2 + np.roll(ring, 1, 1) + np.roll(ring, -1, 1)) / 4
        wide, was = (np.linalg.norm(x - middle, axis=-1, keepdims=True) for x in (even, ring))
        ring = middle + (even - middle) * np.maximum(1, was / wide)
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
    # The hair turns with the cap, or the neck would pull it out at the back.
    for x in (o, hair):
        x.vertex_groups.clear()
        x.vertex_groups.new(name="head").add(range(len(x.data.vertices)), 1, "REPLACE")
    bpy.context.collection.objects.link(o)
    return o, hair


def joints_of(rig):
    """Where each joint is."""
    b, m = rig.data.bones, rig.matrix_world
    at = lambda n: np.array(m @ b[n].head_local)
    knuckles = lambda s: np.mean([at(f"{f}_01_{s}") for f in CURL], 0)
    return {n: knuckles(n[-1]) if n.startswith("fingers") else at(n) for n in NAMES}


def islands(uv, tri):
    """Which faces hang together on a picture."""
    key = {}
    ids = np.array([[key.setdefault((v, round(u[0], 5), round(u[1], 5)), len(key)) for v, u in zip(t, c)] for t, c in zip(tri, uv)])
    return grouped(len(key), ids)[ids[:, 0]]


def lay(o, keen):
    """A second layout, on which every piece has as much room as people look at it."""
    v, (tri, layer) = corners(o), triangles(o)
    uv, n = layer["own"].copy(), len(tri)
    # Skin that shows and the scalp below hair come apart, so that a face doesn't share its room with what nobody sees.
    label = islands(uv + np.round(keen * 20)[:, None, None] * 4, tri)
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    real = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    e, f = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    drawn = np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]) / 2
    for k in np.unique(label):
        mine = label == k
        # A piece without any width on its own picture would grow across the whole sheet and leave no room for the others.
        uv[mine] *= math.sqrt(real[mine].sum() / drawn[mine].sum()) * keen[mine].mean() if drawn[mine].sum() > 1e-7 else 0
    o.data.uv_layers.new(name="sheet")
    o.data.uv_layers.active = o.data.uv_layers["sheet"]
    o.data.calc_loop_triangles()
    flat_uv = np.zeros(len(o.data.loops) * 2).reshape(-1, 2)
    loops = np.empty(n * 3, int)
    o.data.loop_triangles.foreach_get("loops", loops)
    flat_uv[loops] = uv.reshape(-1, 2)
    bpy.context.view_layer.objects.active = o
    for other in bpy.context.selected_objects:
        other.select_set(False)
    o.select_set(True)
    o.data.uv_layers["sheet"].data.foreach_set("uv", flat_uv.astype(np.float32).ravel())
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=.0035, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")


def shrunk(picture, most=2048):
    """Large pictures are made smaller first, so that no pixel of them is skipped."""
    return picture if picture is None or picture.shape[0] <= most else np.asarray(Image.fromarray(picture).resize((most, most), Image.BOX))


def plain_cloth(picture, striped, left, low, half):
    """Takes MakeHuman's own sign off a blue shirt, and all that isn't blue unless it is `striped`. Fills the place with the cloth around it."""
    c = picture[..., :3].astype(np.float32) / 255
    blue = c[..., 2] - c[..., 0]
    cloth = (blue > .18).astype(np.float32)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    size = c.shape[0]
    blur = lambda a, r: np.asarray(im(a).resize((size // 4, size // 4), Image.BOX).filter(ImageFilter.GaussianBlur(r / 4)).resize((size, size), Image.BILINEAR), dtype=np.float32) / 255
    around = np.stack([blur(c[..., i] * cloth, 28) for i in range(3)], -1) / np.maximum(blur(cloth, 28), .02)[..., None]
    x, y = np.meshgrid(*(np.arange(size) / size,) * 2)
    keep = ((1 if striped else smooth(.10, .22, blue)) * (np.hypot(x - left, y - low) > half))[..., None]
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
    signs = [SIGNED.get(suit) for *_, suit in pictures[0]]
    for n, (picture, *_) in enumerate(pictures[0]):
        mine = which == n
        if picture is not None and mine.any():
            c[mine] = look_up(picture, uv[mine])
            if signs[n] and (mine := mine & np.isin(kind, ["coat", "shirt"])).any():
                c[mine] = look_up(plain_cloth(picture, *signs[n]), uv[mine])
    rgb, alpha = c[:, :3], np.where((kind == "hair") | (kind == "brows"), c[:, 3], 1)
    lum = luma(rgb)
    # The stripes on the shoulders and hems of a shirt are orange in its picture.
    stripes = (kind == "coat") & (rgb[:, 0] - rgb[:, 2] > .15) & np.isin(which, [n for n, sign in enumerate(signs) if sign and sign[0]])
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
    if p.get("plain"):
        # No pockets and no seams, only a stripe along the outside of each leg. Socks have two rings.
        leg, sock = kind == "trousers", kind == "socks"
        rgb[leg | sock] = .62
        for s, side in (("l", 1), ("r", -1)):
            hip, knee = J[f"thigh_{s}"], J[f"calf_{s}"]
            off = spot - hip - ((spot - hip) @ (knee - hip) / ((knee - hip) @ (knee - hip)))[:, None] * (knee - hip)
            stripes |= leg & (off[:, 0] * side > .03) & (np.abs(off[:, 1]) < .013)
        top = spot[sock, 2].max(initial=0)
        stripes |= sock & np.any([np.abs(top - spot[:, 2] - low) < .007 for low in (.022, .048)], 0)
    rgb[stripes] = .97
    # Where hair is see-through, its picture may be white, which would shine through at its ends.
    hair, clear = kind == "hair", (kind == "hair") & (alpha < .3)
    lum[clear] = np.median(lum[hair & ~clear]) if hair.any() else 0
    # Some pictures of hair are nearly even and others full of highlights. All get the same streaks.
    tint = np.asarray((crew or dyed).get("hair", (.62,) * 3))
    dye(hair, tint, .5, 1.4, .22 / max(.1, np.log(lum[hair & (lum > .02)]).std()) if hair.any() else 1)
    rgb[kind == "scalp"] = tint * .55
    dye(kind == "brows", tint * .6, .8, 1.2)
    rgb[kind == "skin"] *= WARMER.get(p["skin"], 1)
    dye(kind == "button", (.30, .30, .31))
    if "cap" in p:
        rgb[kind == "cap"] = p["cap"]
    elif "hat" in p:
        dye(kind == "cap", p["hat"])
    if crew:
        silver = bands(spot, kind, J, p["raw"])
        rgb[silver] = np.asarray(SILVER) * np.clip(lum[silver] / max(.02, np.median(lum[silver])), .75, 1.15)[:, None]
        alpha[silver] = .5
    gloves = GLOVE if crew else p.get("gloves")
    if gloves:
        for s, side in (("l", 1), ("r", -1)):
            way = J[f"hand_{s}"] - J[f"lowerarm_{s}"]
            past, arm = (spot - J[f"hand_{s}"]) @ way / np.linalg.norm(way), (kind == "skin") & (spot[:, 0] * side > .2) & (spot[:, 2] < J["neck_01"][2])
            dye(arm & (past > -.035) & (np.linalg.norm(spot - J[f"hand_{s}"], axis=1) < .25), gloves)
            if crew and "sleeve" in crew:
                dye(arm & (past <= -.035), crew["sleeve"], .85, 1.15)
    for n, (_, bumps, _) in enumerate(pictures[0]):
        mine = which == n
        if p.get("plain"):
            mine &= kind != "trousers"
        if bumps is not None and mine.any():
            rgb[mine] *= np.clip(1 + .55 * normal_up(bumps, uv[mine], face[on][mine]), .6, 1.35)[:, None]
    for k, light in p["folds"].items():
        mine = kind == k
        rgb[mine] *= look_up(light[..., None] * 255, uv[mine])
    sheet = np.zeros((*face.shape, 4), np.float32)
    sheet[on] = np.concatenate([rgb, alpha[:, None]], 1)
    return sheet


def portray(p, sheet, face, at, out, v, tri, kinds, J):
    """Lays the painted views of a head over its skin, eyes and hair. The skin keeps the color of the rest of the body, and hair that gets its color in the viewer only how bright it is."""
    middle, neck, short = p["middle"], J["neck_01"][2], "shell" in p
    on = (face >= 0) & (np.isin(kinds, ["skin", "hair", "eyes", "scalp"]) & (v[tri].mean(1)[:, 2] > neck - .02))[face]
    spot, kind, out = at[on], kinds[face[on]], unit(out[on])
    skins, hairs, _ = p["views"]
    locks, eyes = np.isin(kind, ["hair", "scalp"]), kind == "eyes"
    rgb, sure = np.zeros(spot.shape), np.ones(len(spot))
    rgb[~locks], sure[~locks] = laid(skins, middle, spot[~locks], out[~locks], tree_of(v, tri[kinds != "hair"]), front=3)
    was = sheet[on]
    # The painter saw other light than MakeHuman's photographers.
    cheeks = (kind == "skin") & (sure > .3) & (out[:, 1] < -.6) & (np.abs(spot[:, 2] - middle[2]) < .09)
    light = np.clip(np.median(was[cheeks, :3], 0) / np.median(rgb[cheeks], 0), .7, 1.4)
    rgb[~locks] *= light
    rgb[eyes] = filled(rgb[eyes], sure[eyes], spot[eyes])
    # Hair takes its color straight through from the closest cameras. Strands below others then match them, and none stands out as a block.
    way = unit(spot[locks] - middle)
    rgb[locks] = laid(hairs, middle, spot[locks], way, front=1 if short else .15)[0]
    if short and locks.any():
        # Where hair meets the skin, both show the same spot of the same picture, so that its edge can't be seen.
        close = smooth(.010, .003, off_skin(v, tri[np.isin(kinds, ["skin", "scalp"])], spot[locks]))[:, None]
        rgb[locks] += (laid(skins, middle, spot[locks], way)[0] * light - rgb[locks]) * close
    if locks.any() and "hair" not in (p.get("crew") or p.get("dyed", {})):
        lum = luma(rgb[locks])
        rgb[locks] = .62 * np.clip(lum / np.median(lum), .35, 1.6)[:, None]
    # The painted skin ends softly on the neck, and a ponytail goes on below the pictures in the colors it had.
    much = np.where(kind == "skin", smooth(neck + .005, neck + .045, spot[:, 2]) * smooth(0, .02, sure), np.where(locks, smooth(.005, .09, spot[:, 2] - middle[2] + WIDE / 2), 1))[:, None]
    was[:, :3] += (rgb - was[:, :3]) * much
    sheet[on] = was


def shade(o, skip, side):
    """How much of the sky each spot of the sheet sees, with everything of the kinds in `skip` out of the way."""
    kinds = [m.name.split(".")[0].split("|")[1] for m in o.data.materials]
    copy = only(o, [kinds[f.material_index] not in skip for f in o.data.polygons])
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
    right, up = unit((e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / det), unit((e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / det)
    def of(bumps, uv, face):
        n = look_up(bumps, uv)[:, :2] * 2 - 1
        return n[:, 0] * right[face, 2] + n[:, 1] * up[face, 2]
    return of


#: Faces of each kind of thing in the closest shape, as shares.
SHARES = {"skin": 34, "hair": 17, "coat": 22, "trousers": 14, "shirt": 5, "shoes": 7, "socks": 4, "eyes": 1.5, "brows": 1.2, "cap": 5, "button": 1}
#: How much more people look at some things than at a sleeve.
KEEN = {"eyes": 2.2, "brows": 1.6, "hair": 1.3, "shoes": .75, "trousers": .85, "shirt": .8, "socks": .8, "cap": .8, "button": .7, "scalp": .4}


def open_to(meshes):
    """Tells whether a face can be seen from anywhere. The inside of a mouth and skin below a coat can't."""
    v, f = [], []
    for o in meshes:
        f += [[i + len(v) for i in x.vertices] for x in o.data.polygons]
        v += [x.co.copy() for x in o.data.vertices]
    tree = BVHTree.FromPolygons(v, f)
    ways = [Vector((math.sqrt(1 - z * z) * math.cos(i * 2.4), math.sqrt(1 - z * z) * math.sin(i * 2.4), z)) for i in range(48) for z in [(i + .5) / 24 - 1]]
    def seen(face):
        spot = face.center + face.normal * .0015
        return any(d.dot(face.normal) > .05 and tree.ray_cast(spot, d, .4)[0] is None for d in ways)
    return seen


def bareness(body, made, neck):
    """What the faces of the body are, as MakeHuman's clothes lie on it: skin that shows, the scalp below hair, or hidden. Also gives the corners of those that show."""
    seen, bald = open_to(o for o, *_ in made), open_to(o for o, kind, _ in made if kind != "hair")
    out = [f for f in body.data.polygons if seen(f)]
    # A few faces alone aren't an opening in the clothes. The body only touches them there, such as at a shoulder.
    near = grouped(len(body.data.vertices), np.array([(f.vertices[0], v) for f in out for v in f.vertices]))
    many = np.bincount([near[f.vertices[0]] for f in out], minlength=len(near))
    # Skin goes on a little below clothes and hair, so that no gap opens. Farther in, hair has gaps too, and what shows in them is a scalp in its color.
    rim = {v for f in out if f.center.z > neck or many[near[f.vertices[0]]] > 20 for v in f.vertices}
    return ["skin" if rim & set(f.vertices) else "scalp" if f.center.z > neck and bald(f) else "hidden" for f in body.data.polygons], rim


def cut(body, kinds, rim, neck, sleeve, coat=None):
    """Takes the hidden faces off a body. What goes on below clothes stays below them, and gloves and long sleeves, which start `sleeve` meters from the middle, are thicker than the arms in them. Skin that shows but touches `coat`, such as below its collar, goes in a little."""
    cloth = coat and BVHTree.FromPolygons(corners(coat).tolist(), [list(f.vertices) for f in coat.data.polygons])
    b = bmesh.new()
    b.from_mesh(body.data)
    b.normal_update()
    for v in b.verts:
        if v.co.z < neck and (v.index not in rim or abs(v.co.x) > sleeve):
            v.co += v.normal * (.005 if v.index in rim else -.006)
        elif cloth and cloth.find_nearest(v.co, .012)[0]:
            v.co -= v.normal * .01
    bmesh.ops.delete(b, geom=[f for f in b.faces if kinds[f.index] == "hidden"], context="FACES")
    b.to_mesh(body.data)
    b.free()


def joined(name, p):
    """One mesh with everything someone wears, thinned, with a layout of its own. Its materials say what each face is."""
    rig, sources, whole = grow(p)
    joints = joints_of(rig)
    p["middle"] = middle_of(rig)
    neck = joints["neck_01"][2]
    pictures, made = [], []
    for o in sources:
        f = flat(o)
        if not f.data.polygons:
            continue
        made += [(part, kind, len(pictures)) for part, kind in parts_of(f, o.name, p)]
        color = image_of(o, "color")
        if "low-poly" in o.name:
            iris = service("assetservice", "AssetService").find_asset_absolute_path(p["eyes"] + ".mhmat", asset_subdir="eyes")
            color = np.asarray(Image.open(iris.replace(".mhmat", "_eye.png")).convert("RGBA"))[::-1]
        pictures.append((shrunk(color), shrunk(image_of(o, "normal")), suit_of(o.name)))
    body = next(o for o, kind, _ in made if kind == "skin")
    p["raw"] = corners(body)[:, 2].max()
    if "views" in p and "hair" in p:
        i, hair = next((i, o) for i, (o, kind, _) in enumerate(made) if kind == "hair")
        if "shell" in p:
            made[i] = (shell(hair, whole, p["middle"], *p["views"][1:]), "hair", len(pictures))
            pictures.append((None, None, None))
        else:
            lifted(hair, whole, p["middle"][1] - .03)
    if "cap" in p:
        i = next(i for i, (_, kind, _) in enumerate(made) if kind == "hair")
        cap, hair = cap_of(body, made[i][0], p["raw"])
        made[i] = (hair, *made[i][1:])
        made.append((cap, "cap", len(pictures)))
        pictures.append((None, None, None))
    parts, (hip, knee, ankle) = {kind: o for o, kind, _ in made}, (joints[k][2] for k in ("thigh_l", "calf_l", "foot_l"))
    suits = {kind: pictures[n][2] for _, kind, n in made}
    narrow = {kind for kind, suit in suits.items() if suit in NARROW}
    if "coat" in suits and suits.get("shirt", suits["coat"]) != suits["coat"]:
        # The sleeves of the coat shall not fall onto those of the shirt.
        less(parts["shirt"], [abs(f.center.x) < joints["upperarm_l"][0] for f in parts["shirt"].data.polygons])
    if "short" in p:
        shorn(parts["trousers"], knee + p["short"] * (hip - knee))
    if "socks" in parts or "trousers" in narrow:
        lowered(parts["shoes"], ankle + .08)
    if "socks" in parts:
        shorn(parts["socks"], ankle - .02)
    # Before the clothes fall, because MakeHuman's lie farther off the skin, and less of it pokes through.
    bare, rim = bareness(body, made, neck)
    if "views" in p:
        # A cheek below a lock of hair is no scalp. The top of a head is one wherever hair lies over it, or its skin shows as bright dots from farther away.
        (_, y, z), cover = p["middle"], "hair" in p and tree_in(parts["hair"])
        below = lambda f: cover and all(cover.ray_cast(v.co, v.normal, .03)[0] for v in (body.data.vertices[i] for i in f.vertices))
        bare = [kind if kind == "hidden" else ("scalp" if below(f) else kind) if f.center.z > z + .04 else "skin" if f.center.y < y else kind for kind, f in zip(bare, body.data.polygons)]
        if cover:
            sunk(body, cover, neck)
    if p.get("lifts"):
        loosen([o for o, kind, _ in made if kind != "hair"], whole, joints)
    bpy.data.objects.remove(whole)
    p["folds"] = drape(made, joints, suits.get("coat") in BUTTONED, "short" in p, narrow)
    todo = []
    for f, kind, n in made:
        kinds = bare if f == body else [kind] * len(f.data.polygons)
        names = sorted(set(kinds))
        f.data.materials.clear()
        for k in names:
            f.data.materials.append(bpy.data.materials.new(f"{n}|{k}"))
        f.data.polygons.foreach_set("material_index", np.array([names.index(k) for k in kinds], np.int32))
        if f == body:
            cut(body, bare, rim, neck, .2 if "crew" in p else .3 if "gloves" in p else math.inf, parts["coat"] if narrow and "coat" in parts else None)
        f.data.uv_layers[0].name = "own"
        for layer in list(f.data.uv_layers)[1:]:
            f.data.uv_layers.remove(layer)
        todo.append((f, SHARES[kind]))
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
    kinds, _ = faces_of(whole)
    face_at = corners(whole)[triangles(whole)[0]].mean(1)
    keen = np.array([KEEN.get(k, 1) for k in kinds], float)
    keen[(kinds == "skin") & (face_at[:, 2] > neck)] = 2.1
    if "views" in p:
        # A painted face is worth more room than a neck.
        keen[(kinds == "skin") & (face_at[:, 2] > p["middle"][2] - .125) & (face_at[:, 1] < p["middle"][1] + .02)] = 3.4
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


def tucked(o):
    """Takes away skin and trousers below a shirt, and all of it below a coat, because they come through it in the simpler shapes. Some of it stays along the edge, for the steps, and goes in."""
    v, (tri, _), (kinds, _) = corners(o), triangles(o), faces_of(o)
    normals, stays = np.array([c.normal for c in o.data.vertices]), np.ones(len(tri), bool)
    # The corners of a large face can all lie below, and its middle not.
    parts = np.concatenate([np.eye(3), (1 - np.eye(3)) / 2, np.full((1, 3), 1 / 3)])
    for kind, over, near in ("skin", ("shirt", "coat", "trousers"), .03), ("trousers", ("shirt", "coat"), .08), ("shirt", ("coat",), .08):
        cover, own = tree_of(v, tri[np.isin(kinds, over)]), kinds == kind
        spots, out = (np.einsum("ij,fjk->fik", parts, x[tri[own]]).reshape(-1, 3) for x in (v, normals))
        shows = np.array([cover.ray_cast(Vector(s), Vector(n), near)[0] is None for s, n in zip(spots, out)], bool)
        if shows.any() and not shows.all():
            far = cKDTree(spots[shows])
            stays[own] = (far.query(spots)[0].reshape(-1, len(parts)) < .045).any(1)
            for i in np.unique(tri[own]):
                o.data.vertices[i].co -= Vector(normals[i]) * min(far.query(v[i])[0] * .4, .015)
    # A face can have more than three corners.
    keep = {t.polygon_index for t, one in zip(o.data.loop_triangles, stays) if one}
    less(o, [f.index in keep for f in o.data.polygons])


def outward(v, tri):
    """Which way each corner faces. Corners at the same spot share their direction, so that seams don't show."""
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    flat_n = np.cross(b - a, c - a)
    _, same = np.unique(np.round(v, 4), axis=0, return_inverse=True)
    same = same.ravel()
    total = np.zeros((same.max() + 1, 3))
    for i in range(3):
        np.add.at(total, same[tri[:, i]], flat_n)
    n = total[same]
    return n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))


def shape_of(o, scale):
    """The corners of a shape as the viewer reads them: where, which way it faces, where on the sheet, what it is, and what holds it."""
    v, held, (tri, layer) = corners(o), holds(o), triangles(o)
    kinds, _ = faces_of(o)
    n = outward(v, tri)
    role = np.array([{"coat": TOP, "socks": TOP, "trousers": LEGS, "hair": HAIR, "scalp": HAIR, "brows": HAIR}.get(k, PLAIN) for k in kinds]).repeat(3)
    fine = np.array([k in ("hair", "brows") for k in kinds]).repeat(3)
    key = np.concatenate([tri.reshape(-1, 1), np.round(layer["sheet"].reshape(-1, 2) * 65535), role[:, None], fine[:, None]], 1).astype(np.int64)
    one, index = np.unique(key, axis=0, return_inverse=True)
    at = one[:, 0]
    four, weight = strongest(held[at])
    weight = np.round(weight * 255)
    weight[:, 0] += 255 - weight.sum(1)
    turned = lambda x: np.stack([x[:, 0], x[:, 2], -x[:, 1]], 1)
    return dict(at=turned(v[at]) * scale, normal=turned(n[at]), uv=one[:, 1:3], role=one[:, 3] + 4 * one[:, 4], bones=four, weights=weight, index=index.ravel())


def make(name):
    began, p, heads = time.time(), {"side": SIDE, "faces": FACES, **PEOPLE[name]}, PAINTED / f"{name}.webp"
    if heads.exists():
        # The painted views of their head.
        p["views"] = sheet_of(heads, "shell" in p)
    whole, pictures, J = joined(name, p)
    v, (tri, layer) = corners(whole), triangles(whole)
    kinds, which = faces_of(whole)
    face, own, at, out = spread(p["side"], layer["sheet"], layer["own"], v[tri], outward(v, tri)[tri])
    sheet = paint(p, face, own, at, lean(v, tri, layer["own"]), kinds, (pictures, which), J)
    if "views" in p:
        portray(p, sheet, face, at, out, v, tri, kinds, J)
    dark = shade(whole, {"hair", "brows"}, p["side"])
    on = (face >= 0) & ~np.isin(kinds[face], ["hair", "brows", "eyes"])
    sheet[on, :3] *= (.42 + .58 * np.clip(dark[on], 0, 1) ** 1.1)[:, None]
    sheet = bleed(sheet, face >= 0)
    Image.fromarray((np.clip(sheet[::-1], 0, 1) * 255).round().astype(np.uint8)).save(ROOT / "made" / f"{name}.png", compress_level=1)
    scale = p["tall"] / p["raw"]
    shapes = [shape_of(whole, scale)]
    tucked(whole)
    for k, faces in enumerate(p["faces"][1:]):
        # Whoever is only seen in the last one has a head of a few pixels, and needs the faces for the clothes.
        shapes.append(shape_of(thin(whole, faces, None if k else p["middle"]), scale))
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
