"""A European hornet, Vespa crabro, a worker, 25 mm long, on a piece of a fallen apple.

Sizes: workers 18 to 25 mm, queens up to 35 mm. Form and colors are estimated from such sizes and descriptions, not measured on one animal.

    python site/scripts/blender/tier_hornisse.py hornisse-roh.glb       # about two minutes
    node eigene-seite/rundum.mjs hornisse-roh.glb hornisse
"""
import sys

import bpy
import numpy as np
from scipy.ndimage import map_coordinates

from tier_kit import Flesh, Frame, chain, loft, mix, near, tones, unit, units
from denkmal_kit import cloud, dress, egg, empty, limb, path, smooth, turned
from tier_packen import cutout, dressed, hairs, moved, numbers, save

#: Half the size of the apple. Its middle lies that far below the hornet, and only what is above `CUT` is there.
ROUND, CUT = 0.0235, -0.0150
#: The way to its stalk.
STALK = unit((0.30, -0.80, 0.55))
REAR = Frame((-0.0172, 0, 0.0038), (-0.0030, 0, 0.0068))
RINGS = np.array((0.0000, 0.0024, 0.0046, 0.0068, 0.0092, 0.0118, 0.0140))


def bulge(up):
    """How far the peel is from the apple's middle. `up` is 1 at the stalk and -1 at the other end: it is hollow at both, and a little narrower below."""
    return ROUND * (1.0 - 0.30 * np.exp(-(np.maximum(1 - up, 0) / 0.050) ** 0.9) - 0.20 * np.exp(-(np.maximum(1 + up, 0) / 0.045) ** 0.9) - 0.03 * smooth(-0.2, -0.9, up))


def ground(x, y):
    """How high the apple lies at a spot."""
    r = np.asarray(ROUND)
    for _ in range(12):
        z = np.sqrt(np.maximum(r ** 2 - x ** 2 - y ** 2, 1e-9))
        r = bulge((x * STALK[0] + y * STALK[1] + z * STALK[2]) / np.sqrt(x ** 2 + y ** 2 + z ** 2))
    return z - ROUND


def body(cell=0.00013):
    c = Flesh((-0.0185, -0.0045, 0.0005), (0.0095, 0.0045, 0.0120), cell)
    c.add(loft(REAR, [[0.0000, 0.0001, 0.0001, 0.0001], [0.0007, 0.0006, 0.0006, 0.0006], [0.0024, 0.0016, 0.0017, 0.0017], [0.0048, 0.0024, 0.0026, 0.0027], [0.0074, 0.0028, 0.0031, 0.0032], [0.0098, 0.0028, 0.0030, 0.0031], [0.0118, 0.0024, 0.0025, 0.0026], [0.0132, 0.0015, 0.0015, 0.0016], [0.0140, 0.0005, 0.0005, 0.0006]], 2.0))

    def shingles(x, y, z):
        s, _, _ = REAR.into(x, y, z)
        # Every ring lies over the next one behind it.
        i = np.clip(np.searchsorted(RINGS, s) - 1, 0, len(RINGS) - 2)
        t = (s - RINGS[i]) / (RINGS[i + 1] - RINGS[i])
        return 0.00020 * t * smooth(0.0140, 0.0125, s) * (s > 0) - 0.00004
    c.press((-0.0180, -0.004, 0.0005), (-0.0034, 0.004, 0.0110), shingles)
    # The breast, with a groove around its middle part.
    b = Flesh((-0.0045, -0.0045, 0.0030), (0.0060, 0.0045, 0.0120), cell)
    b.add(loft(Frame((-0.0036, 0, 0.0068), (0.0046, 0, 0.0074)), [[0.0000, 0.0004, 0.0004, 0.0004], [0.0008, 0.0016, 0.0014, 0.0016], [0.0024, 0.0026, 0.0024, 0.0024], [0.0044, 0.0029, 0.0027, 0.0027], [0.0062, 0.0024, 0.0024, 0.0026], [0.0074, 0.0012, 0.0014, 0.0016], [0.0082, 0.0004, 0.0004, 0.0004]], 2.1))
    b.run([(-0.0004, -0.0026, 0.0080), (-0.0008, -0.0015, 0.0096), (-0.0009, 0, 0.0100), (-0.0008, 0.0015, 0.0096), (-0.0004, 0.0026, 0.0080)], [0.00012] * 5, 0.0003, away=True)
    # Joined without melting, so that the groove stays.
    cut, at = c.part(b.lo, [a[-1] for a in b.ax], 0)
    grid = np.stack(np.meshgrid(*[(a.ravel() - l) / cell for a, l in zip(at, b.lo)], indexing="ij"))
    c.f[cut] = np.minimum(c.f[cut], map_coordinates(b.f, grid, order=1, cval=0.01))
    c.add(limb((-0.0040, 0, 0.0066), (-0.0026, 0, 0.0068), 0.0007, 0.0008), 0.0003)
    c.add(limb((0.0040, 0, 0.0074), (0.0056, 0, 0.0076), 0.0010, 0.0008), 0.0004)
    head(c)
    for s in (-1, 1):
        # The scale over the root of the wings.
        c.add(egg((0.0018, 0.0024 * s, 0.0089), (0.0008, 0.0005, 0.0005)), 0.0002)
    return c


HEAD = np.array((0.0064, 0, 0.0074))
EYE = [(HEAD + (0.0004, 0.0021 * s, 0.0004), (0.0012, 0.0008, 0.0021), turned(8 * s, 12, 0)) for s in (-1, 1)]


def head(c):
    c.add(egg(HEAD, (0.0016, 0.0027, 0.0029), turned(0, 8, 0)), 0.0002)
    # The top of the head bulges far behind the eyes. That sets it apart from other wasps.
    c.add(egg(HEAD + (-0.0004, 0, 0.0016), (0.0014, 0.0025, 0.0015)), 0.0006)
    c.add(egg(HEAD + (0.0011, 0, -0.0010), (0.0007, 0.0014, 0.0015)), 0.0003)
    for at, size, turn in EYE:
        c.add(egg(at, size, turn), 0.0001)
    for s in (-1, 1):
        # The jaws cross in front, with teeth.
        c.add(chain([[*(HEAD + (0.0006, 0.0017 * s, -0.0022)), 0.0006], [*(HEAD + (0.0012, 0.0014 * s, -0.0031)), 0.0006], [*(HEAD + (0.0017, 0.0002 * s, -0.0036)), 0.0003]]), 0.0002)
    c.cut(limb(HEAD + (0.0019, 0, -0.0040), HEAD + (0.0019, 0, -0.0027), 0.00006, 0.00006), 0.0001)


def shell(p, n):
    """Its colors: red brown and black on the breast, and a yellow rear with black drops."""
    x, y, z = p.T
    N = len(p)
    rough = cloud(x, y, z, 0.0009, 3)
    s, u, v = REAR.into(x, y, z)
    a = np.arctan2(u, v)
    i = np.clip(np.searchsorted(RINGS, s) - 1, 0, len(RINGS) - 2)
    # From the front edge of a ring to its rear one, from 0 to 1.
    t = 1 - (s - RINGS[i]) / (RINGS[i + 1] - RINGS[i])
    yellow, black, red = tones("#dfa21c"), tones("#1f120c"), tones("#6b2a14")
    edge = np.array((0.0, 0.14, 0.24, 0.32, 0.54, 0.92))[i] + 0.20 * np.exp(-(a / 0.16) ** 2) + 0.10 * np.exp(-((np.abs(a) - 1.75) / 0.25) ** 2) - 0.12 * smooth(1.7, 2.6, np.abs(a)) + 0.03 * rough
    dark = smooth(0.05, -0.05, t - edge)
    drop = smooth(1.15, 0.85, np.hypot((np.abs(a) - 0.72) / 0.21, (t - np.array((9, 0.48, 0.55, 0.60, 0.72, 9))[i]) / 0.19))
    neck = smooth(0.09, 0.05, np.abs(np.abs(a) - 0.72)) * (t < np.array((0, 0.48, 0.55, 0.60, 0.72, 0))[i]) * (t > 0)
    dark = np.maximum.reduce([dark, drop, neck])
    rear = mix(yellow * (1 + 0.08 * rough)[:, None], mix(black, red, np.where(i >= 4, 0.55, 0.10)), dark)
    rear = mix(rear, red * 1.1, (i == 5) * smooth(0.55, 0.25, t) * 0.8)
    c = rear
    # The breast.
    breast = smooth(-0.0040, -0.0037, x) * smooth(0.0052, 0.0048, x)
    q = mix(black, red, smooth(0.0, 0.5, 0.4 * rough + 0.9 * np.maximum(smooth(0.0030, 0.0040, x), smooth(-0.0008, -0.0012, x) * smooth(-0.0030, -0.0024, x))))
    q = mix(q, red * 1.1, smooth(0.00035, 0.0002, np.abs(np.abs(y) - 0.0009 - 0.10 * (x + 0.001))) * smooth(-0.0002, 0.0006, x) * smooth(0.0030, 0.0022, x) * (z > 0.008))
    for k in (-1, 1):
        q = mix(q, tones("#a05222"), near(p, (0.0018, 0.0026 * k, 0.0090), (0.0011, 0.0009, 0.0008)))
    c = mix(c, q, breast)
    # The head: yellow in front, orange red on top and behind the eyes.
    h = p - HEAD
    on = smooth(0.0047, 0.0050, x)
    f = mix(tones("#b8541a"), tones("#d99a24"), smooth(0.0004, 0.0011, h[:, 0] - 0.10 * h[:, 2]))
    f = mix(f, tones("#7c3014"), 0.7 * smooth(0.0010, 0.0024, h[:, 2]) * smooth(0.0010, 0.0002, h[:, 0]))
    f = mix(f, tones("#e5b02a"), near(p, HEAD + (0.0016, 0, -0.0010), (0.0014, 0.0017, 0.0018)))
    f = mix(f, black, 0.9 * near(p, HEAD + (0.0018, 0, 0.0007), (0.0012, 0.0011, 0.00035)))
    for k in (-1, 0, 1):
        f = mix(f, black, near(p, HEAD + (0.0007 - 0.0003 * abs(k), 0.00045 * k, 0.0029 + 0.0001 * (k == 0)), (0.0006, 0.00030, 0.0007)))
    f = mix(f, tones("#3a1a0c"), smooth(-0.0032, -0.0036, h[:, 2]))
    for at, size, turn in EYE:
        w = (p - at) @ np.array(turn) / np.array(size)
        r = np.linalg.norm(w, axis=1)
        # The eyes are bent like a kidney around the root of the feelers.
        notch = smooth(1.0, 0.7, np.hypot((h[:, 1] * np.sign(at[1]) - 0.0010) / 0.0007, (h[:, 2] - 0.0006) / 0.0006)) * (h[:, 0] > 0.0004)
        f = mix(f, tones("#2b140d") * (1 + 0.3 * cloud(*p.T, 0.00013, 9))[:, None], smooth(1.16, 1.06, r) * (1 - notch))
    c = mix(c, f, on)
    long = np.where(x > -0.0036, 0.0010, 0.0005) * (1 - 0.6 * on)
    for at, size, turn in EYE:
        long = long * smooth(1.05, 1.25, np.linalg.norm((p - at) @ np.array(turn) / np.array(size), axis=1))
    return c, long.astype(np.float32), np.tile(np.array((-0.8, 0, 0.0), np.float32), (N, 1)) + n * 0.5


def legs(s):
    """Three on each side: hip, knee, the end of the shin and the foot."""
    out = []
    for hip, knee, ankle, foot in (((0.0032, 0.0013, 0.0052), (0.0068, 0.0046, 0.0066), (0.0092, 0.0066, 0.0016), (0.0128, 0.0074, 0.0003)), ((0.0008, 0.0015, 0.0048), (0.0014, 0.0064, 0.0072), (0.0006, 0.0100, 0.0014), (-0.0008, 0.0138, 0.0003)), ((-0.0014, 0.0014, 0.0048), (-0.0058, 0.0058, 0.0080), (-0.0098, 0.0088, 0.0016), (-0.0140, 0.0104, 0.0003))):
        hip, knee, ankle, foot = (np.array(q) * (1, s, 1) for q in (hip, knee, ankle, foot))
        for q in (ankle, foot):
            q[2] += ground(q[0], q[1])
        out.append((hip, knee, ankle, foot))
    return out


FEELER = [[0.0081, 0.0005, 0.0079, 0.00024], [0.0086, 0.0010, 0.0098, 0.00026], [0.0092, 0.0014, 0.0103, 0.00024], [0.0116, 0.0024, 0.0100, 0.00028], [0.0138, 0.0036, 0.0088, 0.00028], [0.0152, 0.0045, 0.0074, 0.00020]]


def limbs(cell=0.00011):
    c = Flesh((-0.0160, -0.0150, -0.0095), (0.0165, 0.0150, 0.0112), cell)
    for s in (-1, 1):
        c.add(chain([[x, y * s, z, r] for x, y, z, r in FEELER], 8), 0.0001)
        for hip, knee, ankle, foot in legs(s):
            mid = hip + (knee - hip) * 0.45
            c.add(chain([[*hip, 0.0008], [*mid, 0.00072], [*knee, 0.00042]]), 0.0002)
            c.add(chain([[*knee, 0.00042], [*(knee + (ankle - knee) * 0.5 + (0, 0, 0.0002)), 0.00040], [*ankle, 0.00046]]), 0.0001)
            for k in (-1, 1):
                c.add(limb(ankle, ankle + unit(foot - ankle) * 0.0008 + (0, 0.0003 * k, -0.0001), 0.00014, 0.00003), 0.0001)
            a = ankle
            for j, t in enumerate((0.42, 0.60, 0.75, 0.87, 1.0)):
                b = ankle + (foot - ankle) * t
                b[2] = ground(b[0], b[1]) + 0.0003
                c.add(limb(a, a + (b - a) * 0.93, 0.00020, 0.00030), 0.00005)
                a = b
            for k in (-1, 1):
                way = unit((foot - ankle) * (1, 1, 0))
                c.add(limb(a, a + way * 0.0005 + np.cross(way, (0, 0, 1)) * 0.0003 * k + (0, 0, -0.0002), 0.00013, 0.00003), 0.00005)
    return c


def horn(p, n):
    x, y, z = p.T
    up = z - ground(x, y)
    c = mix(tones("#7a3214"), tones("#c98a2c"), smooth(0.0035, 0.0008, up))
    c = mix(c, tones("#5c2410"), smooth(0.004, 0.002, np.abs(y)) * (up > 0.003))
    feeler = smooth(0.0078, 0.0082, x) * (z > 0.006)
    c = mix(c, mix(tones("#a5501c"), tones("#5e2a14"), smooth(0.0095, 0.0110, x)), feeler)
    return c * (1 + 0.12 * cloud(x, y, z, 0.0006, 4))[:, None]


#: The veins of a front wing: from 0 at the root to 1 at the tip, and from 0 at the front edge to 1 at the rear one.
VEINS = [[(0, 0.10), (0.30, 0.05), (0.62, 0.05), (0.85, 0.06), (1.0, 0.45)], [(0, 0.22), (0.30, 0.14), (0.60, 0.09)], [(0, 0.40), (0.34, 0.46)], [(0.34, 0.46), (0.44, 0.24), (0.50, 0.12)], [(0.34, 0.46), (0.50, 0.62), (0.60, 0.66), (0.67, 0.46), (0.58, 0.30), (0.44, 0.24)],
         [(0.60, 0.09), (0.66, 0.28), (0.76, 0.34), (0.92, 0.10)], [(0.58, 0.30), (0.66, 0.28)], [(0.67, 0.46), (0.76, 0.34)], [(0.67, 0.46), (0.80, 0.50), (0.94, 0.56)], [(0.80, 0.50), (0.82, 0.30)], [(0.60, 0.66), (0.74, 0.74), (0.88, 0.80)], [(0, 0.62), (0.30, 0.84), (0.44, 0.92)], [(0.34, 0.46), (0.36, 0.86)]]


def wing_picture(size=512):
    gy, gx = np.mgrid[0:size, 0:size].astype(np.float32)
    t, s = ((gx + 0.5) / size).ravel(), ((gy + 0.5) / size).ravel()
    far = np.full(size * size, 9, np.float32)
    for line in VEINS:
        spots = np.array([q for q, _ in path([(*q, 0) for q in line], [1] * len(line), 6)])[:, :2]
        for a, b in zip(spots, spots[1:]):
            d = (b - a) * (1, 0.30)
            w = np.stack([t - a[0], (s - a[1]) * 0.30], 1)
            k = np.clip(w @ d / (d @ d), 0, 1)
            far = np.minimum(far, np.linalg.norm(w - k[:, None] * d, axis=1) * (1.0 + 0.6 * a[0]))
    vein = smooth(0.0085, 0.0050, far)
    front = smooth(0.22, 0.02, s) * smooth(0.98, 0.5, t)
    mark = smooth(1.2, 0.8, np.hypot((t - 0.60) / 0.05, (s - 0.05) / 0.06))
    c = mix(tones("#b98a4a"), tones("#8a5520"), 0.8 * front)
    c = mix(c, tones("#4a2410"), np.maximum(vein, mark)) * (1 + 0.08 * cloud(t, s, 0 * t, 0.05, 2))[:, None]
    alpha = np.maximum.reduce([0.42 + 0.30 * front, 0.92 * vein, 0.92 * mark])
    return np.c_[c, alpha].reshape(size, size, 4)


def wings():
    """Two on each side, as thin sheets with folds."""
    co, uv, faces = [], [], []
    for long, wide, root, out, lift, v0 in ((0.0195, 0.0058, (0.0014, 0.0025, 0.0093), 27, 7, 0.0), (0.0128, 0.0046, (-0.0002, 0.0024, 0.0088), 43, 3, 0.25)):
        for side in (-1, 1):
            a, b = np.radians(out), np.radians(lift)
            along = np.array((-np.cos(a) * np.cos(b), np.sin(a) * np.cos(b) * side, np.sin(b)))
            back = np.array((-np.sin(a), -np.cos(a) * side, -0.10))
            back = back - along * (along @ back)
            back /= np.linalg.norm(back)
            up = np.cross(along, back) * -side
            base, n, m = len(co), 22, 9
            for i in range(n + 1):
                t = i / n
                chord = wide * np.interp(t, [0, 0.08, 0.30, 0.55, 0.78, 0.90, 0.97, 1.0], [0.16, 0.30, 0.62, 0.90, 1.0, 0.84, 0.52, 0.22])
                lead = wide * np.interp(t, [0, 0.5, 0.85, 1.0], [0.0, -0.06, 0.02, 0.36])
                for j in range(m + 1):
                    s = j / m
                    bend = 0.00030 * np.sin(s * 9.0 + 1.0) * (1 - 0.5 * t) - 0.0016 * t * t + 0.0005 * np.sin(np.pi * t)
                    co.append(np.array(root) * (1, side, 1) + along * long * t + back * (lead + chord * s) + up * bend)
                    uv.append((t, v0 + s * (1 - v0)))
            for i in range(n):
                for j in range(m):
                    q = base + i * (m + 1) + j
                    f = (q, q + 1, q + m + 2, q + m + 1)
                    faces.append(f if side > 0 else f[::-1])
    me = bpy.data.meshes.new("fluegel")
    me.from_pydata(np.array(co).tolist(), [], faces)
    me.uv_layers.new(name="UVMap").data.foreach_set("uv", np.array(uv, np.float32)[numbers(me.loops, "vertex_index", 1, np.int32).reshape(-1)].ravel())
    me.shade_smooth()
    ob = bpy.data.objects.new("fluegel", me)
    bpy.context.scene.collection.objects.link(ob)
    dress(ob, cutout("fluegel", wing_picture(), 0.25, True))
    return ob


HOLE = np.array((0.0150, 0.0010, ground(0.0150, 0.0010) + 0.0002))


def apple():
    middle, k = np.array((0, 0, -ROUND)), ROUND
    c = Flesh((-k * 1.15, -k * 1.15, CUT - 0.002), middle + k * 1.15, 0.0005)

    def far(x, y, z):
        q = np.stack(np.broadcast_arrays(x - middle[0], y - middle[1], z - middle[2]), -1)
        r = np.linalg.norm(q, axis=-1)
        return np.maximum((r - bulge(q @ STALK / np.maximum(r, 1e-6))) * 0.8, CUT - z)
    c.add((far, middle * (1, 1, 0) + (-k * 1.05, -k * 1.05, CUT - 0.001), middle + k * 1.05))
    # What the hornet has eaten.
    c.cut(egg(HOLE, (0.0050, 0.0062, 0.0042)), 0.0012)
    c.cut(egg(HOLE + (0.0040, 0.0030, -0.0020), (0.0040, 0.0040, 0.0036)), 0.0012)
    return c


def peel(p, n):
    q = p - (0, 0, -ROUND)
    r = np.linalg.norm(q, axis=1)
    up = q @ STALK / r
    a1 = unit(np.cross(STALK, (0, 0, 1)))
    a = np.arctan2(q @ np.cross(STALK, a1), q @ a1)
    stripe = cloud(np.cos(a) * 4, np.sin(a) * 4, up * 0.35, 0.16, 5) + 0.6 * cloud(np.cos(a) * 9, np.sin(a) * 9, up * 0.5, 0.16, 6)
    sun = smooth(-0.6, 0.7, q[:, 2] / r + 0.4 * cloud(*p.T, 0.016, 2))
    c = mix(tones("#c2a63a"), tones("#8f1f1a"), np.clip(0.35 + 0.65 * sun + 0.30 * stripe, 0, 1))
    c = mix(c, tones("#d8c27a"), 0.7 * smooth(0.45, 0.62, cloud(*p.T, 0.0016, 7)) * smooth(0.3, 0.8, cloud(*p.T, 0.0011, 8)))
    c = mix(c, tones("#7b6a3a"), smooth(0.90, 0.98, np.abs(up)))
    eaten = np.maximum(smooth(1.22, 1.06, np.linalg.norm((p - HOLE) / (0.0050, 0.0062, 0.0042), axis=1)), smooth(1.22, 1.06, np.linalg.norm((p - HOLE - (0.0040, 0.0030, -0.0020)) / (0.0040, 0.0040, 0.0036), axis=1)))
    pulp = mix(tones("#c99a55"), tones("#7a4a22"), smooth(-0.3, 0.6, 0.7 * cloud(*p.T, 0.0007, 11) + 0.6 * cloud(*p.T, 0.0030, 12)))
    c = mix(c, tones("#5b3216"), smooth(1.40, 1.18, np.minimum(np.linalg.norm((p - HOLE) / (0.0050, 0.0062, 0.0042), axis=1), 9)))
    return mix(c, pulp, np.maximum(eaten, (p[:, 2] < CUT + 0.0004)))


def bristles(ob, N=1700):
    """Its hairs: long and brown on the breast, short on the head and the rear. They start at corners of the skin."""
    rng = np.random.default_rng(5)
    p, n = numbers(ob.data.vertices, "co", 3), numbers(ob.data.vertices, "normal", 3)
    x = p[:, 0]
    long = np.where(x > 0.0050, 0.0005, np.where(x > -0.0034, 0.0010, 0.0006))
    often = np.where(x > 0.0050, 0.7, np.where(x > -0.0034, 1.6, 0.6)) * (x > -0.0168)
    for at, size, turn in EYE:
        often = often * (np.linalg.norm((p - at) @ np.array(turn) / np.array(size), axis=1) > 1.25)
    i = rng.choice(len(p), N, replace=False, p=often / often.sum())
    way = units(n[i] + (-0.35, 0, 0) + rng.normal(0, 0.25, (N, 3)))
    size = long[i] * (0.6 + 0.7 * rng.random(N))
    return [(p[k] - n[k] * 0.00002, way[j], size[j], 0.0000085, (-0.6, 0, -0.2)) for j, k in enumerate(i)]


def build(file):
    empty()
    skin = body().mesh("body", 1)
    hair = hairs("haare", bristles(skin), lambda u, v: mix(tones("#8a5a2c"), tones("#d9b070"), 0.6 * u + 0.4 * v), 0.6)
    parts = [hair, dressed(skin, 24000, 1024, "fell", shell, 0.38, 0.4, 0.0003, grit=0.00002), dressed(limbs().mesh("limbs", 1), 15000, 1024, "beine", horn, 0.42, 0.3, 0.0002, grit=0.00002), wings()]
    parts.append(dressed(apple().mesh("apple", 1), 9000, 1024, "apfel", peel, 0.35, 0.3, 0.0012))
    top = np.array((0, 0, -ROUND)) + STALK * ROUND * 0.70
    stalk = Flesh(np.minimum(top, top + STALK * 0.012) - 0.004, np.maximum(top, top + STALK * 0.012) + 0.004, 0.00025)
    stalk.add(chain([[*top, 0.0009], [*(top + STALK * 0.006 + (0.0006, 0, 0.0004)), 0.0007], [*(top + STALK * 0.0115 + (0.0020, 0, 0.0012)), 0.0011]]))
    parts.append(dressed(stalk.mesh("stalk", 1), 700, 256, "stiel", lambda p, n: tones("#5a4128") * (1 + 0.3 * cloud(*p.T, 0.0010, 2))[:, None], 0.8, reach=0.0006))
    moved(parts, (0, 0, -CUT))
    save(file, parts, -24)


if __name__ == "__main__":
    build(sys.argv[1])
