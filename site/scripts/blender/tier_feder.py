"""Feathers for birds that no scan exists of: each one lies on the body as a small bent piece, and a picture gives it barbs, a shaft and its outline.

`Coat` finds spots on a body and lays feathers there, and `feathers()` turns them into one part that shares one picture.
"""
import bpy
import numpy as np
from mathutils import Vector

from tier_kit import mix, tones, unit
from denkmal_kit import cloud, dress, smooth
from tier_packen import cutout, numbers


class Coat:
    """Lays feathers on `ob`. A feather follows the body from its root on, and its tip stands off a little, so that the next row begins below it."""

    def __init__(self, ob, seed=1):
        self.ob, self.rows, self.rng = ob, [], np.random.default_rng(seed)

    def hit(self, a, way):
        """Where a look from `a` along `way` meets the body, and which way the skin looks there."""
        ok, at, n, _ = self.ob.ray_cast(Vector(a), Vector(unit(way)))
        return (np.array(at), np.array(n)) if ok else (None, None)

    def lay(self, root, way, long, wide, kind, lift=0.10, low=0.0010, hug=1.0, steps=4):
        """`kind` is its column in the picture, `lift` how far the tip stands off for each meter of its length, and `hug` how closely it follows the body."""
        rng, way = self.rng, np.array(unit(way))
        p, points, sides = np.array(root, float), [], []
        ok, _, n, _ = self.ob.closest_point_on_mesh(Vector(p))
        n = np.array(n)
        roll, turn = rng.normal(0, 0.05), rng.normal(0, 0.05)
        for k in range(steps + 1):
            t = k / steps
            if k:
                p = p + way * long / steps
            _, at, skin, _ = self.ob.closest_point_on_mesh(Vector(p))
            at, skin = np.array(at), np.array(skin)
            if hug > 0 and np.linalg.norm(at - p) < 0.6 * long:
                n = unit(n * (1 - 0.6 * hug) + skin * 0.6 * hug)
                p = p + (at - p) * hug
                way = np.array(unit(way - n * (way @ n) * hug))
            side = np.array(unit(np.cross(n, way)))
            points.append(p + n * (low + lift * long * t))
            sides.append(unit(side + n * roll + way * turn))
        self.rows.append((points, sides, wide, kind))


def feathers(name, coat, kinds, rough=0.72, size=1024):
    """One part of all feathers of a coat. Every one of `kinds` is `(paint, tip)`: `paint(u, v)` gives its colors, from -1 to 1 across and from 0 at the root to 1 at the tip, and `tip` says from which part of its length on it gets narrow."""
    K, co, uv, faces = len(kinds), [], [], []
    for points, sides, wide, kind in coat.rows:
        base, last = len(co), len(points) - 1
        for k, (p, s) in enumerate(zip(points, sides)):
            up = np.cross(s, unit(points[min(k + 1, last)] - points[max(k - 1, 0)]))
            for j in (-1, 0, 1):
                # A feather is bent across, too: its shaft is the ridge.
                co.append(p + s * j * wide / 2 - up * abs(j) * wide * 0.10 * -1)
                uv.append(((kind + 0.5 + j * 0.47) / K, 0.01 + 0.98 * k / last))
        for k in range(last):
            for j in (0, 1):
                a = base + 3 * k + j
                faces.append((a, a + 1, a + 4, a + 3))
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.array(co).tolist(), [], faces)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    v = numbers(me.loops, "vertex_index", 1, np.int32).reshape(-1)
    me.uv_layers.new(name="UVMap").data.foreach_set("uv", np.array(uv, np.float32)[v].ravel())
    me.shade_smooth()

    full = np.zeros((size, size, 4), np.float32)
    each = size // K
    gy, gx = np.mgrid[0:size, 0:each].reshape(2, -1).astype(np.float32)
    t, u = (gy + 0.5) / size, ((gx + 0.5) / each * 2 - 1) / 0.94
    for i, (paint, tip) in enumerate(kinds):
        a = np.abs(u)
        edge = np.minimum(1, (t / 0.16) ** 0.5) * np.sqrt(np.maximum(0, 1 - np.maximum(0, (t - tip) / (1 - tip)) ** 2.2)) * 0.97
        # Barbs run ahead and out. Here and there two of them come apart.
        barb = t * 3.2 - a * 0.42
        fringe = cloud(barb * 2, np.sign(u) * 3 + i * 9, 0 * u, 0.045, 5)
        split = np.zeros(len(u), np.float32)
        rng = np.random.default_rng(20 + i)
        for _ in range(4):
            at, half = rng.uniform(1.0, 2.9), rng.choice((-1, 1))
            split = np.maximum(split, (np.abs(barb - at) < 0.040 * np.maximum(a - 0.45, 0)) * (u * half > 0))
        on = (a < edge * (1 - 0.05 * np.maximum(fringe, 0) - 0.03)) & (split == 0)
        c = paint(u, t) * (1 + 0.10 * cloud(barb * 2, np.sign(u) * 3, 0 * u, 0.028, 7) + 0.05 * cloud(barb * 2, np.sign(u), 0 * u, 0.09, 8))[:, None]
        # The shaft, the shade of the feathers above, and the thin light rim.
        c = mix(c, c * 0.62, smooth(0.055, 0.025, a) * (t < 0.95))
        c = c * (0.50 + 0.50 * smooth(0.10, 0.62, t))[:, None]
        full[:, i * each:(i + 1) * each] = np.c_[c, on].reshape(size, each, 4)
    dress(ob, cutout(name, full, rough))
    return ob


def plain(color, rim=None, much=0.6):
    """A feather of one color, with a lighter or darker rim."""
    def paint(u, t):
        c = tones(color) * np.ones((len(u), 1), np.float32)
        return mix(c, tones(rim), much * np.maximum(smooth(0.62, 0.95, np.abs(u)), smooth(0.84, 0.99, t))) if rim else c
    return paint
