"""Draws the guide for a painted head: four views without perspective, in even light. Whoever paints it keeps every head where it is.

    python guide.py karin      writes karin-guide.png into the folder `PEOPLE`, and karin-hair.png, which shows where the hair is
"""
import sys

import bpy
import addon_utils
from mathutils import Vector
from PIL import Image

import people
from faces import WIDE, frame, middle_of
from views import VIEWS

SIDE = 640


def draw(name):
    # As MakeHuman paints it, with brows and lashes, and without clothes or what is done to them. Only children keep their shirt.
    p = people.PEOPLE[name]
    rig, parts, _ = people.grow({**{k: x for k, x in p.items() if k not in ("short", "takes")}, "wear": p["wear"][:p["age"] < .3]})
    middle, scene = Vector(middle_of(rig)), bpy.context.scene
    for o in scene.objects:
        o.hide_render = o not in parts
    for o in parts:
        for f in o.data.polygons:
            f.use_smooth = True
    scene.world = world = bpy.data.worlds.new("even")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (1, .985, .96, 1)
    sun, cam = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")), bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sun.data.energy, sun.data.angle, sun.rotation_euler = .5, 1.2, (.5, 0, 0)
    cam.data.type, cam.data.ortho_scale = "ORTHO", WIDE
    scene.collection.objects.link(sun), scene.collection.objects.link(cam)
    scene.camera, scene.render.engine, scene.view_settings.view_transform = cam, "CYCLES", "Standard"
    scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.max_bounces = 16, True, 2
    scene.render.resolution_x = scene.render.resolution_y = SIDE
    render(cam, middle, people.ROOT / f"{name}-guide.png")
    # Once more, with nothing to see but white hair.
    world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
    sun.data.energy, scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.max_bounces = 0, 4, False, 0
    for o in parts:
        for slot in o.material_slots:
            tree = slot.material.node_tree
            skin = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED").inputs
            for link in [*skin["Emission Color"].links, *skin["Emission Strength"].links]:
                tree.links.remove(link)
            skin["Emission Color"].default_value = (1, 1, 1, 1)
            skin["Emission Strength"].default_value = "hair" in p and p["hair"] in o.name.lower()
    render(cam, middle, people.ROOT / f"{name}-hair.png")


def render(cam, middle, path):
    """Draws all views on one sheet."""
    sheet, one, scene = Image.new("RGB", (2 * SIDE, 2 * SIDE)), path.with_suffix(".view.png"), bpy.context.scene
    for k, view in enumerate(VIEWS):
        cam.location = middle + Vector(frame(view)[2]) * 2
        cam.rotation_euler = (middle - cam.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(one)
        bpy.ops.render.render(write_still=True)
        sheet.paste(Image.open(one).convert("RGB"), (k % 2 * SIDE, k // 2 * SIDE))
    one.unlink()
    sheet.save(path)


if __name__ == "__main__":
    addon_utils.enable(people.MPFB, default_set=True)
    people.ROOT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:]:
        draw(name)
