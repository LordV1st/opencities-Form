"""Builds monuments one after another inside a running Blender, without blocking whoever asked for it.

    import bauen
    bauen.start("/path/to/folder", ["nr20", "nr22"])

Each one gets three pictures, a .blend file and the two .glb files of denkmal_packen. What is done stands in <folder>/bauen.log.
"""
import importlib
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


def build(folder, key, steps):
    import denkmal_kit as kit
    import denkmal_packen as packen
    name, make, look, distance = FILES[key]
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
    if "pack" in steps:
        soft = [p for p in parts if len(p.data.vertices) > 12000]
        hard = [p for p in parts if p not in soft]
        groups = [g for g in (soft, hard) if g]
        # A figure alone gets the finer picture, and so does whatever has no figure.
        said = packen.pack(folder, name, groups, [0.6 if g is soft else 0.8 for g in groups], sizes=(1536, 1024) if len(groups) == 2 and sum(len(p.data.vertices) for p in hard) < 60000 else (1536, 1536), budgets=(30000, 24000) if len(groups) == 2 else (40000,))
        say(folder, f"{name}: {said}")
    say(folder, f"{name} fertig in {time.time() - began:.0f} s, {top:.2f} m hoch")


def start(folder, keys, steps=("pictures", "pack")):
    todo = list(keys)

    def one():
        if not todo:
            say(folder, "alles fertig")
            return None
        key = todo.pop(0)
        try:
            build(folder, key, steps)
        except Exception:
            say(folder, f"{key} FEHLER\n{traceback.format_exc()}")
        return 0.5
    bpy.app.timers.register(one, first_interval=0.5)


def fresh(folder, modules):
    """Reads our files again after a change."""
    import sys
    sys.dont_write_bytecode = True
    if folder not in sys.path:
        sys.path.insert(0, folder)
    for m in ("denkmal_kit", "denkmal_figur", "denkmal_packen", *modules):
        sys.modules.pop(m, None)
    FILES.clear()
    for m in modules:
        importlib.import_module(m)
