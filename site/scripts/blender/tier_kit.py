"""Tools for modeling animals in Blender, on top of the clay in denkmal_kit.py: bodies whose outline is given at a few spots, legs, claws, and quick pictures.

An animal is modeled in its own frame, in meters: x ahead, y to its left, z up, standing on z = 0.
Everything is drawn by code from known proportions. Nothing is traced, and no photo is part of a model.
It runs without a window, in Python 3.13 with `pip install bpy==5.3.1 scipy`.
"""
import math

import bpy
import numpy as np
from scipy.interpolate import PchipInterpolator

# Outside of Blender, its own openvdb has to be let in before denkmal_kit asks for it.
bpy.utils.expose_bundled_modules()

from denkmal_kit import Clay, cloud, limb, path, smooth


def unit(v):
    v = np.array(v, float)
    return v / np.linalg.norm(v)


class Flesh(Clay):
    """Clay for a body. Its shapes melt into each other over centimeters, so each of them reaches farther than its own box: without that, a crease would show where the box ends."""

    def add(self, shape, k=0.0, away=False):
        far, lo, hi = shape
        return super().add((far, lo - 1.5 * k, hi + 1.5 * k), k, away)

    def bowl(self, outer, inner, edge, join):
        """Adds a hollow shape such as an ear, `outer` without `inner`. It is made on its own, so that hollowing it out leaves the head alone. `edge` rounds its rim, and `join` its foot."""
        cut, at = self.part(outer[1], outer[2], 0.4 * edge + join)
        a, b = outer[0](*at), inner[0](*at)
        h = np.clip(0.5 - 0.5 * (a + b) / edge, 0, 1)
        shell = a + (-b - a) * h + edge * h * (1 - h)
        old = self.f[cut]
        h = np.clip(0.5 + 0.5 * (old - shell) / join, 0, 1)
        self.f[cut] = old + (shell - old) * h - join * h * (1 - h)


class Frame:
    """An axis from `a` to `b` through a part of the body. A spot has three numbers in it: how far along, in meters, how far to the left, and how far up from the axis."""

    def __init__(self, a, b, up=(0, 0, 1)):
        self.a, self.d = np.array(a, float), unit(np.array(b, float) - np.array(a, float))
        self.side = unit(np.cross(up, self.d))
        self.up = np.cross(self.d, self.side)
        self.long = float(np.linalg.norm(np.array(b, float) - self.a))

    def at(self, s, u=0.0, v=0.0):
        """A spot of this frame in the animal's own."""
        return tuple(self.a + self.d * s + self.side * u + self.up * v)

    def turn(self):
        """The rotation that takes x along the axis, y to the left and z up."""
        return np.array([self.d, self.side, self.up], np.float32).T

    def into(self, x, y, z):
        q = (x - self.a[0], y - self.a[1], z - self.a[2])
        return tuple(sum(q[i] * float(w[i]) for i in range(3)) for w in (self.d, self.side, self.up))


def loft(frame, rows, power=2.2):
    """A body around an axis whose outline is known at a few spots: rows of [along, up to the back, down to the belly, half of its width]. In between it runs smoothly."""
    rows = np.array(rows, float)
    s0, s1 = rows[0, 0], rows[-1, 0]
    fine = np.linspace(s0, s1, 400)
    hi, lo, wide = (PchipInterpolator(rows[:, 0], rows[:, i])(fine).astype(np.float32) for i in (1, 2, 3))
    # The widest spot lies halfway between back and belly.
    mid, tall = (hi - lo) / 2, (hi + lo) / 2

    # How fast the outline grows along the axis, so that steep ends such as the breast stay soft too.
    grow = [np.gradient(w, fine).astype(np.float32) for w in (mid, tall, wide)]
    long = s1 - s0

    def flat(t, u, v, steep=False):
        """How far a spot is from the outline at `t`, within its own slice."""
        m, b, a = (np.interp(t, fine, w).astype(np.float32) for w in (mid, tall, wide))
        p, q = np.abs(u) / a + 1e-4, np.abs(v - m) / b + 1e-4
        rho = (p ** power + q ** power) ** (1 / power)
        gp, gq = (p / rho) ** (power - 1), (q / rho) ** (power - 1)
        slope = (gp / a) ** 2 + (gq / b) ** 2
        if steep:
            dm, db, da = (np.interp(t, fine, w).astype(np.float32) for w in grow)
            slope = slope + (gp * p * da / a + gq * (q * db + np.sign(v - m) * dm) / b) ** 2
        return np.maximum((rho - 1) / np.sqrt(slope), -np.minimum(a, b))

    def far(x, y, z):
        s, u, v = (np.broadcast_to(w, np.broadcast_shapes(x.shape, y.shape, z.shape)) for w in frame.into(x, y, z))
        t = np.clip(s, s0, s1)
        d, end = flat(t, u, v, True), np.abs(s - (s0 + s1) / 2) - long / 2
        inside = (d < 0) & (end < 0)
        out = np.where(inside, np.maximum(d, end), 0).astype(np.float32)
        # From outside, the nearest spot may lie in another slice.
        s, u, v = s[~inside], u[~inside], v[~inside]
        near = np.full(s.shape, 9, np.float32)
        for by in (0, 0.012, 0.028, 0.05, 0.08, 0.12, 0.17, -0.012, -0.028, -0.05, -0.08, -0.12, -0.17):
            t = np.clip(s + by * long, s0, s1)
            near = np.minimum(near, np.sqrt(np.maximum(flat(t, u, v), 0) ** 2 + (s - t) ** 2))
        out[~inside] = near
        return out
    corners = np.array([frame.at(s, u, v) for s in (s0, s1) for u in (-wide.max(), wide.max()) for v in (-lo.max(), hi.max())])
    return far, corners.min(0), corners.max(0)


def chain(points, n=6):
    """A leg, a tine or a tendon in one piece: a smooth curve through rows of [x, y, z, radius]."""
    spots = path([p[:3] for p in points], [p[3] for p in points], n)
    parts = [limb(p, q, rp, rq) for (p, rp), (q, rq) in zip(spots, spots[1:])]
    return lambda x, y, z: np.minimum.reduce([far(x, y, z) for far, _, _ in parts]), np.min([lo for _, lo, _ in parts], 0), np.max([hi for _, _, hi in parts], 0)


def leaning(points, by, top, side=0.0):
    """A leg whose foot stands `by` meters farther ahead, turned around its joint at height `top`."""
    out = []
    for x, y, z, r in points:
        t = max(0.0, (top - z) / top)
        out.append([x + by * t, y + side * t, z, r])
    return out


# ---- Coat: colors, and hair along the body ----

def follow(p, rows, n=10):
    """Where spots lie along a neck or a tail, given as rows of [x, y, z, radius]: from 0 at its foot to 1 at its end, the way it runs there, and how far they are from its middle, as a direction."""
    q = np.array([w for w, _ in path([r[:3] for r in rows], [r[3] for r in rows], n)], np.float32)
    i = np.linalg.norm(p[:, None] - q[None], axis=2).argmin(1)
    run = units(np.gradient(q, axis=0))
    step = np.linalg.norm(np.diff(q, axis=0), axis=1).mean()
    # Between two of its spots, everything changes smoothly.
    t = np.clip(i + np.clip(((p - q[i]) * run[i]).sum(1) / step, -0.5, 0.5), 0, len(q) - 1)
    at, way = (np.stack([np.interp(t, np.arange(len(q)), w[:, k]) for k in range(3)], 1).astype(np.float32) for w in (q, run))
    return (t / (len(q) - 1)).astype(np.float32), units(way), p - at


def units(v):
    """Many directions, each 1 long."""
    return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6)


def tones(color):
    """#rrggbb as light, in three numbers."""
    c = np.array([int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


def mix(a, b, t):
    """From `a` to `b` by `t`, for one number, or a color or direction, at each spot."""
    a, b, t = np.asarray(a, np.float32), np.asarray(b, np.float32), np.asarray(t, np.float32)
    if t.ndim == 1 and max(a.ndim, b.ndim) == 2 or t.ndim == 1 and (a.shape == (3,) or b.shape == (3,)) and len(t) != 3:
        t = t[:, None]
    return a + (b - a) * t


def near(p, at, size):
    """1 in the middle of an egg-shaped area around `at`, and 0 outside of it."""
    r = np.sqrt((((p - np.array(at, np.float32)) / np.array(size, np.float32)) ** 2).sum(1))
    return smooth(1.0, 0.55, r)


def combed(way, n):
    """The way the hair lies, along the skin."""
    w = way - n * (way * n).sum(1, keepdims=True)
    return w / np.maximum(np.linalg.norm(w, axis=1, keepdims=True), 1e-6)


def strands(p, way, long, thick=0.0008, seed=1):
    """Noise that is smeared along the hair, from -1 to 1. It lies in space, so no seam shows on the model."""
    total, steps = np.zeros(len(p), np.float32), 9
    reach = np.maximum(long, 0.003)[:, None]
    for i in range(steps):
        q = p + way * reach * ((i / (steps - 1)) - 0.5) * 1.3
        total += cloud(q[:, 0], q[:, 1], q[:, 2], thick, seed)
    return np.clip(total / steps * 2.2, -1, 1)


# ---- Quick pictures while modeling ----

def studio(size=(1100, 900), samples=24):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples, s.cycles.use_denoising = samples, True
    s.render.resolution_x, s.render.resolution_y = size
    s.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.8, 0.88, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy, sun.data.angle = 3.2, 0.25
    s.collection.objects.link(sun)
    return sun


def snap(file, sun, at, facing, rise, wide):
    """A picture of the spot `at` from the compass direction `facing` in the animal's frame: 0 looks at its face, 90 at its left side."""
    from mathutils import Vector
    s = bpy.context.scene
    cam = s.camera
    if cam is None:
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(cam)
        s.camera = cam
    cam.data.lens = 85
    a, r = math.radians(facing), math.radians(rise)
    way = Vector((math.cos(a) * math.cos(r), math.sin(a) * math.cos(r), math.sin(r)))
    far = wide * cam.data.lens / cam.data.sensor_width
    cam.location = Vector(at) + way * far
    cam.rotation_euler = way.to_track_quat("Z", "Y").to_euler()
    b = a + 0.75
    sun.rotation_euler = Vector((math.cos(b) * 0.7, math.sin(b) * 0.7, 0.9)).to_track_quat("Z", "Y").to_euler()
    s.render.filepath = file
    bpy.ops.render.render(write_still=True)
