"""A European robin, Erithacus rubecula, standing on an old stump. 14 cm long.

The bird is "Eurasian Robin" by Nestaeric, CC BY 4.0, modeled by hand feather by feather: https://sketchfab.com/3d-models/eurasian-robin-free-download-1fe1c2ba2c854eaca7703cce3c296b57
It is no scan. Its breast was a bright yellow orange, and here it has the rust of a real one. The size is estimated, and the stump is ours.

It comes with movements, and Blender can't read them well. So first a browser writes down one moment of it:
    cd site/scripts/blender/haltung && node haltung.mjs eurasian_robin__free_download.glb land_idle_A0 0.4 rotkehlchen-steht.glb
    python site/scripts/blender/tier_rotkehlchen.py rotkehlchen-steht.glb rotkehlchen-roh.glb
    node eigene-seite/rundum.mjs rotkehlchen-roh.glb rotkehlchen
"""
import sys

import bpy
import bmesh
import numpy as np

from tier_kit import mix
from denkmal_kit import empty, loose, smooth
from denkmal_packen import looks, only
from tier_ast import branch
from tier_packen import numbers, save
from tier_scan import place

STEP, HIGH, LIFT = 0.0665, 0.030, 0.0018
#: The middles of four brown feathers that lie across the orange in front of its left eye. They are left out.
STRAY = np.array([[0.01368, 0.00683, 0.10868], [0.01424, 0.00655, 0.10866], [0.01390, 0.00671, 0.10821], [0.01323, 0.00703, 0.10785]], np.float32)


def rust(im):
    """Turns yellow orange into rust, in the picture itself."""
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(-1, 4)
    r, g, b = a[:, :3].T
    orange = smooth(0.22, 0.45, r - b) * smooth(0.10, 0.25, r - g) * smooth(0.0, 0.10, g - b)
    a[:, :3] = mix(a[:, :3], np.stack([r * 0.90, g * 0.72, b * 0.70], 1), orange)
    im.pixels.foreach_set(a.ravel())
    im.update()
    im.pack()


def tidy(ob):
    """Takes the feathers of `STRAY` away. Every feather is a loose piece of the mesh."""
    b = bmesh.new()
    b.from_mesh(ob.data)
    away = [v for piece in loose(b) if len(piece) < 12 and np.linalg.norm(STRAY - np.mean([v.co for v in piece], axis=0), axis=1).min() < 0.00012 for v in piece]
    print(ob.name, len(away), "corners of stray feathers", flush=True)
    bmesh.ops.delete(b, geom=away, context="VERTS")
    b.to_mesh(ob.data)
    b.free()


def main(bird, file):
    empty()
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=bird)
    parts = [o for o in set(bpy.data.objects) - before if o.type == "MESH" and not o.name.startswith("Icosphere")]
    for o in parts:
        world, o.parent = o.matrix_world.copy(), None
        o.data.transform(world)
        o.matrix_world.identity()
        p = numbers(o.data.vertices, "co", 3)
        place(o, np.stack([-p[:, 1] * STEP, p[:, 0] * STEP, p[:, 2] * STEP + HIGH + LIFT], 1))
    kinds = {}
    for o in parts:
        kinds.setdefault(o.data.materials[0].name, []).append(o)
    whole = []
    for name, some in kinds.items():
        only(some, some[0])
        if len(some) > 1:
            bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        ob.name = name
        if name.startswith("feather"):
            tidy(ob)
        whole.append(ob)
        looks(ob.data.materials[0]).inputs["Roughness"].default_value = 0.08 if name.startswith("eyes") else 0.85
        print(name, len(ob.data.polygons), flush=True)
    for im in bpy.data.images:
        if im.packed_file or im.has_data and im.source == "FILE":
            rust(im)
    stump = branch([[[-0.004, 0, -0.02, 0.043], [-0.004, 0, 0.0, 0.040], [-0.005, 0, 0.015, 0.038], [-0.005, 0, HIGH, 0.0375]]], 14000, 1024, 8, 0.0007, 0.9, 0.0020, "#6b5a48", 0.9, 0.0, (0.030, 0.0080), 0.0)
    save(file, [*whole, stump], 235)


if __name__ == "__main__":
    main(*sys.argv[1:3])
