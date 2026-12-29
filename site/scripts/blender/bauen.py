"""Builds monuments one after another inside a running Blender, without blocking whoever asked for it.

    import bauen
    bauen.fresh("/path/to/folder")
    bauen.start("/path/to/folder", ["nr20", "nr22"])

Each one gets three pictures, a .blend file and the two .glb files of denkmal_packen. `steps` may name fewer: "pictures" for a first look, "pack" for both files, or "map" for the one on the map. What is done stands in <folder>/bauen.log.
"""
import importlib
import pathlib
import sys
import time
import traceback

import bpy

FILES = {}


def monument(name, look=None, distance=None):
    """Marks a function that gives back the pieces of a monument. `name` is what its files are called."""
    def mark(f):
        FILES[f.__name__] = (name, f, look, distance)
        return f
    return mark


def say(folder, text):
    with open(f"{folder}/bauen.log", "a") as log:
        log.write(f"{time.strftime('%H:%M:%S')} {text}\n")


def build(folder, name, make, look, distance, steps):
    import denkmal_kit as kit
    import denkmal_packen as packen
    began = time.time()
    kit.empty()
    parts = make()
    corners = [p.matrix_world @ v.co for p in parts for v in [p.data.vertices[i] for i in range(0, len(p.data.vertices), max(1, len(p.data.vertices) // 500))]]
    top, wide = max(c.z for c in corners), max(max(abs(c.x), abs(c.y)) for c in corners)
    look, far = look or top * 0.55, distance or max(top, wide * 1.8) * 2.3
    if "pictures" in steps:
        kit.stage()
        for i, (x, y, z) in enumerate(((0.12, -1, 0.05), (0.75, -0.8, 0.22), (-0.8, 0.8, 0.25))):
            kit.picture(f"{folder}/{name}-{i + 1}.jpg", (x * far, y * far, look + z * far), (0, 0, look), 800, 1000, 55, 24)
        bpy.ops.wm.save_as_mainfile(filepath=f"{folder}/{name}.blend", check_existing=False, copy=True)
    if "pack" in steps or "map" in steps:
        soft = [p for p in parts if len(p.data.vertices) > 12000]
        hard = [p for p in parts if p not in soft]
        groups = [g for g in (soft, hard) if g]
        # A figure alone gets the finer picture, and so does whatever has no figure.
        said = packen.pack(folder, name, groups, [0.6 if g is soft else 0.8 for g in groups], sizes=(1536, 1024) if len(groups) == 2 and sum(len(p.data.vertices) for p in hard) < 60000 else (1536, 1536), budgets=(30000, 24000) if len(groups) == 2 else (40000,), turning="pack" in steps)
        say(folder, f"{name}: {said}")
    say(folder, f"{name} fertig in {time.time() - began:.0f} s, {top:.2f} m hoch")


def start(folder, keys, steps=("pictures", "pack")):
    """Puts monuments into the line. The line lives in Blender itself, so it goes on after our files were read again."""
    line = bpy.app.driver_namespace.setdefault("monuments", [])
    idle = not line
    line.extend((folder, *FILES[key], steps) for key in keys)

    def one():
        if not line:
            return None
        try:
            build(*line[0])
        except Exception:
            say(line[0][0], f"{line[0][1]} FEHLER\n{traceback.format_exc()}")
        line.pop(0)
        if not line:
            say(folder, "alles fertig")
        return 0.5
    if idle:
        bpy.app.timers.register(one, first_interval=0.5)


def fresh(folder):
    """Reads our files in `folder` again after a change. The animals (`tier_*.py`) are built on their own and need more than Blender has."""
    sys.dont_write_bytecode = True
    if folder not in sys.path:
        sys.path.insert(0, folder)
    ours = [file.stem for file in pathlib.Path(folder).glob("*.py") if file.stem != "bauen" and not file.stem.startswith("tier_")]
    for m in ours:
        sys.modules.pop(m, None)
    FILES.clear()
    for m in ours:
        importlib.import_module(m)
