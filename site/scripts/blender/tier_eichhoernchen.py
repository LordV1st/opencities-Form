"""A red squirrel, Sciurus vulgaris, sitting up with a hazelnut, in its winter coat with long tufts on the ears. 17 cm high as it sits.

Sizes: body 19 to 25 cm from the nose to the rump, tail 15 to 20 cm. Form and colors are estimated from such sizes and descriptions, not measured on one animal.

    python site/scripts/blender/tier_eichhoernchen.py eichhoernchen-roh.glb       # about two minutes
    node eigene-seite/rundum.mjs eichhoernchen-roh.glb eichhoernchen
"""
import sys

import numpy as np
from scipy.ndimage import gaussian_filter

from tier_kit import Flesh, Frame, chain, follow, loft, mix, near, strands, tones, unit, units
from denkmal_kit import cloud, egg, empty, limb, path, smooth, turned
from tier_ast import branch
from tier_packen import ball, dressed, hairs, moved, numbers, save

#: The trunk stands almost upright. Its `up` is the back.
TRUNK = Frame((-0.028, 0, 0.000), (0.014, 0, 0.130), up=(-1, 0, 0))
YAW = 0.32
HEAD = Frame((0.012, 0, 0.153), (0.012 + 0.052 * np.cos(YAW) * 0.98, 0.052 * np.sin(YAW) * 0.98, 0.153 - 0.052 * 0.20))
#: The middle of an eye in the head's frame, and its size.
EYE, BALL = (0.0275, 0.0128, 0.0048), 0.0053
NUT, WIDE = np.array((0.0655, 0.002, 0.113)), 0.0100
TAIL = [[-0.040, 0, 0.012, 0.0070], [-0.064, 0, 0.013, 0.0085], [-0.084, 0, 0.034, 0.0105], [-0.085, 0, 0.078, 0.0120], [-0.075, 0, 0.120, 0.0120], [-0.080, 0, 0.158, 0.0110], [-0.100, 0, 0.180, 0.0095], [-0.121, 0, 0.176, 0.0060], [-0.130, 0, 0.168, 0.0020]]
#: How high the stump is.
HIGH = 0.034


def arm(s):
    return [[0.008, 0.023 * s, 0.112, 0.0135], [0.007, 0.031 * s, 0.090, 0.0105], [0.013, 0.033 * s, 0.072, 0.0082], [0.031, 0.026 * s, 0.082, 0.0068], [0.047, 0.0155 * s, 0.099, 0.0048], [0.0535, 0.0115 * s, 0.107, 0.0050]]


def fingers(s):
    """Four on each hand, around the nut, each as rows of [x, y, z, radius] and with a claw."""
    for i in range(4):
        up = 0.0062 - 0.0040 * i
        r = np.sqrt(max(WIDE ** 2 - up ** 2, 1e-6))
        spots = []
        for k, a in enumerate(np.radians([-24, 0, 24, 44])):
            out = r + (0.0022, 0.0021, 0.0014, 0.0011)[k]
            spots.append([NUT[0] + out * np.sin(a), NUT[1] + s * out * np.cos(a), NUT[2] + up * (1 - 0.25 * k / 3) - 0.001, (0.0021, 0.0017, 0.0016, 0.0013)[k]])
        yield spots, [spots[-1][:3], [NUT[0] + (r + 0.0014) * np.sin(0.93), NUT[1] + s * (r + 0.0014) * np.cos(0.93), spots[-1][2] - 0.0002], [NUT[0] + (r + 0.0002) * np.sin(1.08), NUT[1] + s * (r + 0.0002) * np.cos(1.08), spots[-1][2] - 0.0010]]


def foot(s):
    return [[-0.016, 0.037 * s, 0.0075, 0.0068], [0.004, 0.0385 * s, 0.0062, 0.0060], [0.022, 0.0405 * s, 0.0058, 0.0064], [0.032, 0.0415 * s, 0.0050, 0.0058]]


def toes(s):
    """Five on each hind foot, the three in the middle the longest."""
    for i, (long, spread) in enumerate(((0.0090, -0.42), (0.0150, -0.16), (0.0165, 0.02), (0.0150, 0.20), (0.0095, 0.48))):
        a = np.array((0.030 - 0.004 * (i in (0, 4)), (0.0415 + (i - 2) * 0.0031) * s, 0.0040))
        way = np.array((np.cos(spread), np.sin(spread) * s, 0))
        b, c = a + way * long * 0.55 + (0, 0, 0.0016), a + way * long + (0, 0, -0.0010)
        yield [[*a, 0.0027], [*b, 0.0022], [*c, 0.0021]], [c, c + way * 0.0030 + (0, 0, 0.0008), c + way * 0.0054 + (0, 0, -0.0022)]


def body(cell=0.0008):
    c = Flesh((-0.090, -0.070, -0.002), (0.090, 0.070, 0.205), cell)
    c.add(loft(TRUNK, [[0.000, 0.018, 0.018, 0.016], [0.004, 0.028, 0.028, 0.026], [0.012, 0.037, 0.035, 0.034], [0.028, 0.042, 0.039, 0.0375], [0.048, 0.0425, 0.039, 0.0370], [0.070, 0.040, 0.036, 0.0335], [0.092, 0.035, 0.032, 0.0290], [0.112, 0.028, 0.027, 0.0250], [0.128, 0.019, 0.021, 0.0200], [0.138, 0.008, 0.010, 0.0100]]))
    c.add(limb((0.004, 0, 0.115), (0.022, 0.002, 0.143), 0.0215, 0.0165), 0.014)
    for s in (-1, 1):
        # Thigh and knee, folded beside the belly, and the lower leg that leads back to the heel.
        c.add(egg((-0.004, 0.0310 * s, 0.040), (0.036, 0.0165, 0.032), turned(0, -18, 6 * s)), 0.010)
        c.add(limb((0.024, 0.0345 * s, 0.046), (-0.014, 0.0380 * s, 0.012), 0.0105, 0.0070), 0.010)
        c.add(chain(foot(s)), 0.006)
        c.add(egg((0.004, 0.022 * s, 0.108), (0.016, 0.0125, 0.024), turned(0, 12, 0)), 0.012)
        c.add(chain(arm(s)), 0.007)
    c.add(chain([[-0.026, 0, 0.016, 0.017], *TAIL[:2], [-0.072, 0, 0.018, 0.006]]), 0.010)
    soft = gaussian_filter(c.f, 0.0022 / cell)
    c.f += (soft - c.f) * smooth(0.010, 0.022, c.ax[2])[None, None, :]
    face(c)
    for s in (-1, 1):
        c.add(egg((0.0535, 0.0112 * s, 0.1075), (0.0056, 0.0036, 0.0062), turned(0, 35, 0)), 0.003)
        for spots, claw in (*fingers(s), *toes(s)):
            c.add(chain(spots), 0.0016)
            c.add(chain([[*q, r] for q, r in zip(claw, (0.0011, 0.0008, 0.0003))], 4), 0.0006)
    c.f[:, :, c.ax[2] < 0.0] = 0.02
    return c


def gaze(s):
    """The middle of the opening between the lids and the way an eye looks."""
    e, way = np.array(HEAD.at(EYE[0], EYE[1] * s, EYE[2])), HEAD.d * 0.34 + HEAD.side * 0.93 * s + HEAD.up * 0.16
    return e + unit(way) * 0.0046, Frame(tuple(e), tuple(e + way)).turn()


#: Half the size of the opening between the lids: into the head, along it, and up.
OPEN = (0.0036, 0.0045, 0.0040)


def lids(p, s):
    """How far spots are from the middle of an eye: 1 is the edge of the lids."""
    out, look = gaze(s)
    q = (p - out) @ look / np.array(OPEN)
    return np.where(np.abs(q[:, 0]) < 1.7, np.hypot(q[:, 1], q[:, 2]), 9)


def face(c):
    m = HEAD.turn()
    c.add(loft(HEAD, [[-0.0065, 0.004, 0.006, 0.004], [-0.004, 0.0095, 0.011, 0.0095], [0.004, 0.0150, 0.0152, 0.0145], [0.014, 0.0178, 0.0170, 0.0172], [0.025, 0.0172, 0.0172, 0.0168], [0.033, 0.0146, 0.0158, 0.0142], [0.0400, 0.0112, 0.0136, 0.0116], [0.0455, 0.0084, 0.0108, 0.0094], [0.0500, 0.0054, 0.0076, 0.0068], [0.0525, 0.0016, 0.0030, 0.0026]], 2.1), 0.009)
    for s in (-1, 1):
        c.add(egg(HEAD.at(0.027, 0.0095 * s, -0.0075), (0.0125, 0.0080, 0.0095), m), 0.006)
        c.add(egg(HEAD.at(*EYE[:1], EYE[1] * s, EYE[2]), (0.0078, 0.0056, 0.0068), m), 0.004)
        out, look = gaze(s)
        c.cut(egg(out, OPEN, look), 0.0010)
        # The lip hangs in two halves below the nose, and the mouth runs back between them and the chin.
        c.add(egg(HEAD.at(0.0462, 0.0036 * s, -0.0046), (0.0058, 0.0042, 0.0044), m), 0.0022)
        c.run([HEAD.at(0.0512, 0.0006 * s, -0.0080), HEAD.at(0.0478, 0.0045 * s, -0.0092), HEAD.at(0.0425, 0.0080 * s, -0.0092)], [0.0005, 0.0006, 0.0003], 0.001, away=True)
        c.cut(egg(HEAD.at(0.0522, 0.0021 * s, 0.0012), (0.0013, 0.0011, 0.0009), m @ turned(0, 0, 35 * s)), 0.0005)
    c.add(egg(HEAD.at(0.0504, 0, 0.0014), (0.0028, 0.0034, 0.0025), m), 0.0014)
    c.cut(limb(HEAD.at(0.0530, 0, -0.0062), HEAD.at(0.0534, 0, -0.0008), 0.0004, 0.0003), 0.0006)
    for s in (-1, 1):
        f = ear(s)
        outer = loft(f, [[-0.004, 0.0042, 0.0050, 0.0062], [0.004, 0.0040, 0.0052, 0.0082], [0.011, 0.0034, 0.0046, 0.0088], [0.018, 0.0026, 0.0034, 0.0068], [0.0235, 0.0016, 0.0022, 0.0036], [0.0265, 0.0008, 0.0010, 0.0011]], 2.0)
        inner = loft(f, [[0.0035, 0.0090, 0.0020, 0.0052], [0.010, 0.0100, 0.0032, 0.0072], [0.017, 0.0090, 0.0020, 0.0053], [0.0225, 0.0070, 0.0008, 0.0024], [0.0245, 0.0060, 0.0003, 0.0008]], 2.0)
        c.bowl(outer, inner, 0.0010, 0.0030)


def ear(s):
    """The frame of an ear: along it, across, and out of its opening, which looks ahead and to the side."""
    root = np.array(HEAD.at(0.0050, 0.0105 * s, 0.0125))
    return Frame(tuple(root), tuple(root + 0.026 * (HEAD.up * 0.90 + HEAD.side * 0.34 * s - HEAD.d * 0.16)), up=tuple(HEAD.d * 0.66 + HEAD.side * 0.70 * s))


def brush(cell=0.0008):
    p = np.array(TAIL)
    c = Flesh(p[:, :3].min(0) - 0.022, p[:, :3].max(0) + 0.022, cell)
    c.add(chain(TAIL[1:]))
    return c


# ---- Coat ----

BACK, FLANK, LIMB, WHITE = "#6b3118", "#8a4a26", "#9a4c20", "#efe8dc"
CROWN, CHEEK, RING, NOSE, HORN = "#74391d", "#9b6540", "#cfa782", "#4a342d", "#2a1f1a"


def coat(p, n):
    """What grows at the spots `p` with the outward directions `n`: the color, the length of the hair in meters, and the way it lies."""
    x, y, z = p.T
    N = len(p)
    s, u, v = TRUNK.into(x, y, z)
    rough = cloud(x, y, z, 0.005, 4)
    color = mix(tones(FLANK), tones(BACK), smooth(-0.004, 0.026, v))
    long, way = np.full(N, 0.0090, np.float32), np.empty((N, 3), np.float32)
    way[:] = -TRUNK.d
    # Lower arms, legs and feet are the brightest red.
    legs = np.maximum(smooth(0.030, 0.012, z) * smooth(-0.045, -0.030, x), smooth(0.018, 0.034, x) * smooth(0.125, 0.115, z))
    color = mix(color, tones(LIMB), 0.8 * legs)
    # White from the chin down to the belly, with a clear edge.
    front = smooth(0.0015, -0.0015, v + 0.012 - 0.55 * np.maximum(np.abs(u) - 0.013, 0) + 0.0016 * rough) * smooth(0.0255, 0.0225, np.abs(u) + 0.0012 * rough) * smooth(0.035, 0.0, x - 0.034) * smooth(0.012, 0.020, z)
    # The arms before it stay red.
    q = [w for t in (-1, 1) for w in (arm(t)[1:],)]
    arms = np.maximum.reduce([smooth(1.80, 1.45, np.linalg.norm(p - a - np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)[:, None] * (b - a), axis=1) / (ra + (rb - ra) * np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1))) for w in q for (a, ra), (b, rb) in zip([(np.array(e[:3]), e[3]) for e in w], [(np.array(e[:3]), e[3]) for e in w[1:]])])
    front = front * (1 - arms)
    color = mix(color, tones(LIMB), arms)
    color = mix(color, tones(WHITE), front)
    long = mix(long, 0.0075, front)
    for t in (-1, 1):
        q = np.array(arm(t))
        for a, b in zip(q[:, :3], q[1:, :3]):
            d = b - a
            k = np.clip((p - a) @ d / (d @ d), 0, 1)
            on = smooth(0.016, 0.009, np.linalg.norm(p - a - k[:, None] * d, axis=1))
            way = mix(way, unit(d), on)
        paw = np.maximum(smooth(0.040, 0.050, x) * smooth(0.090, 0.098, z) * smooth(0.130, 0.124, z), smooth(0.0140, 0.0110, z) * smooth(-0.030, -0.018, x))
        long = mix(long, 0.0011, paw)
        way = mix(way, np.array([1.0, 0, -0.1]), smooth(0.016, 0.012, z) * smooth(-0.030, -0.018, x))
        thigh = near(p, (0.002, 0.036 * t, 0.040), (0.050, 0.030, 0.045))
        way = mix(way, np.array([-0.35, 0, -0.9]), 0.7 * thigh)
    # Head: the hair runs from the nose to the back.
    hs, hu, hv = HEAD.into(x, y, z)
    head = smooth(-0.012, 0.004, hs - 0.25 * np.minimum(hv, 0)) * smooth(0.030, 0.026, np.hypot(hu, hv)) * (z > 0.120) * (np.linalg.norm(p - NUT, axis=1) > 0.0135)
    f = mix(tones(CHEEK), tones(CROWN), smooth(-0.004, 0.010, hv + 0.0010 * rough))
    f = mix(f, tones("#8b5836"), smooth(0.036, 0.048, hs))
    f = mix(f, tones(WHITE), smooth(-0.0072, -0.0092, hv + 0.0006 * rough) * smooth(0.0530, 0.0500, hs) * smooth(0.002, -0.006, v))
    f = mix(f, tones("#c99a72"), 0.6 * near(p, HEAD.at(0.0460, 0, -0.0045), (0.0075, 0.0088, 0.0042)))
    for t in (-1, 1):
        l = lids(p, t)
        f = mix(f, tones(RING), 0.80 * smooth(1.75, 1.45, l + 0.12 * rough))
        f = mix(f, tones("#1b120e"), smooth(1.34, 1.18, l))
    tip = near(p, HEAD.at(0.0526, 0, 0.0014), (0.0042, 0.0046, 0.0038))
    f = mix(f, tones(NOSE), tip)
    color = mix(color, f, head)
    way = mix(way, -HEAD.d, head)
    long = mix(long, mix(mix(np.full(N, 0.0046, np.float32), 0.0024, smooth(0.018, 0.036, hs)), 0.0011, smooth(0.038, 0.050, hs)), head)
    bald = tip * head
    for t in (-1, 1):
        l = lids(p, t)
        long = mix(long, 0.0012, smooth(2.6, 1.6, l))
        bald = np.maximum(bald, smooth(1.42, 1.25, l))
        g = ear(t)
        es, eu, ev = g.into(x, y, z)
        on = smooth(0.0015, 0.0045, es) * smooth(0.0115, 0.0098, np.abs(eu)) * smooth(0.0085, 0.0068, np.abs(ev))
        within = smooth(0.10, 0.55, n @ g.up) * smooth(0.003, 0.008, es)
        color = mix(color, mix(mix(tones("#5d2c18"), tones("#3f2016"), smooth(0.012, 0.025, es)), tones("#a97c62"), 0.75 * within), on)
        long = mix(long, mix(np.full(N, 0.0032, np.float32), 0.0012, within), on)
        way = mix(way, g.d, on)
    # Claws, and the bare pads of the hands around the nut.
    for t in (-1, 1):
        for _, claw in (*fingers(t), *toes(t)):
            a, b = np.array(claw[0]), np.array(claw[-1])
            horn = smooth(0.0021, 0.0014, np.linalg.norm(p - a - np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0.15, 1)[:, None] * (b - a), axis=1)) * smooth(0.0002, 0.0010, (p - a) @ unit(b - a))
            color, bald = mix(color, tones(HORN), horn), np.maximum(bald, horn)
    # Hair lies in small locks, which still show from farther away.
    locks = strands(p, units(way - n * (way * n).sum(1, keepdims=True)), np.full(N, 0.011), 0.0022, 8)
    color = color * (1 + 0.20 * locks * smooth(0.0015, 0.0040, long))[:, None]
    return color, long * (1 - bald), way


def tail(p, n):
    """The long hair of the tail, darker along its back."""
    t, way, off = follow(p, TAIL, 8)
    out = units(off * (1, 2.2, 1))
    lock = cloud(*p.T, 0.007, 6)
    color = mix(tones("#7d3a1b"), tones("#5b2712"), smooth(-0.3, 0.7, n @ np.array((-0.8, 0, 0.6), np.float32)))
    color = mix(color, tones("#96512a"), 0.5 * smooth(0.55, 1.0, t)) * (1 + 0.22 * lock)[:, None]
    long = np.interp(t, [0.0, 0.10, 0.25, 0.75, 0.88, 1.0], [0.007, 0.013, 0.021, 0.022, 0.014, 0.008]).astype(np.float32) * (1 + 0.12 * lock)
    return color, long, way * 0.66 + out * 0.75


def bristles(rng, N=2600):
    """The hairs of the tail that stand out from all others."""
    spots = path([r[:3] for r in TAIL], [r[3] for r in TAIL], 8)
    q = np.array([w for w, _ in spots], np.float32)
    i = rng.integers(8, len(q) - 1, N)
    run = units(np.gradient(q, axis=0)[i])
    left = np.array((0, 1, 0), np.float32)
    back = units(np.cross(run, left))
    a = rng.normal(0, 0.75, N) + np.pi * (rng.random(N) < 0.5)
    out = left * np.cos(a)[:, None] + back * np.sin(a)[:, None]
    p = q[i] + out * np.array([r for _, r in spots])[i][:, None] * 0.8
    t = i / (len(q) - 1)
    long = np.interp(t, [0.0, 0.15, 0.3, 1.0], [0.010, 0.018, 0.030, 0.036]) * (0.7 + 0.45 * rng.random(N))
    way = units(run * 0.55 + out * 0.80 + rng.normal(0, 0.13, (N, 3)))
    return [(p[k], way[k], long[k], 0.00022, run[k] * 0.8) for k in range(N)]


def fine(p):
    """How finely the light model has to follow each spot."""
    s, u, v = HEAD.into(*p.T)
    eyes = np.minimum(lids(p, 1), lids(p, -1))
    return np.maximum.reduce([0.6 * smooth(-0.006, 0.006, s) * (p[:, 2] > 0.130), smooth(3.0, 2.0, eyes), 0.9 * near(p, NUT, (0.020, 0.020, 0.018)), 0.5 * smooth(0.010, 0.006, p[:, 2])])


def nut(p, n):
    """A hazelnut: brown, with fine stripes from its pale foot to its tip."""
    q = p - NUT
    a, h = np.arctan2(q[:, 1], q[:, 0]), q[:, 2] / WIDE
    c = tones("#a8703a") * (1 + 0.22 * cloud(np.cos(a) * 3, np.sin(a) * 3, h * 0.15, 0.22, 5) + 0.10 * cloud(*q.T, 0.0016, 2))[:, None]
    c = mix(c, tones("#7a4a22"), smooth(0.55, 1.0, h))
    return mix(c, tones("#d8c096") * (1 + 0.10 * cloud(*q.T, 0.0008, 3))[:, None], smooth(-0.52, -0.62, h))


def build(file, size=2048):
    empty()
    skin = dressed(body(0.0007).mesh("body", 2), 42000, size, "fell", coat, 0.85, reach=0.0012, fine=fine, grit=0.0001)
    bush = dressed(brush().mesh("brush", 1), 9000, 512, "schwanz", tail, 0.85, reach=0.0012)
    # On the tail the hair stands off to all sides.
    _, long, way = tail(numbers(bush.data.vertices, "co", 3), numbers(bush.data.vertices, "normal", 3))
    bush.data.attributes["_FUR"].data.foreach_set("color", np.c_[units(way), long / long.max()].astype(np.float32).ravel())
    shell = Flesh(NUT - 0.013, NUT + 0.013, 0.0004)
    shell.add(egg(NUT, (WIDE, WIDE, WIDE * 1.02)))
    shell.add(limb(NUT + (0, 0, WIDE * 0.8), NUT + (0, 0, WIDE * 1.12), 0.0030, 0.0005), 0.004)
    kernel = dressed(shell.mesh("nut", 1), 1500, 256, "nuss", nut, 0.45, 0.2, 0.0008)
    rng, tufts = np.random.default_rng(2), []
    for s in (-1, 1):
        f = ear(s)
        for i in range(150):
            t = rng.random() ** 0.6
            q = np.array(f.at(0.014 + 0.0115 * t, rng.normal(0, 0.0034) * (1.25 - t), -0.0012 - 0.0010 * rng.random()))
            way = unit(f.d + f.side * rng.normal(0, 0.13) - f.up * (0.10 + 0.12 * rng.random()))
            tufts.append((q, way, (0.012 + 0.014 * t) * (0.75 + 0.35 * rng.random()), 0.00026, -f.up * 0.6 + f.side * rng.normal(0, 0.5)))
    pencils = hairs("pinsel", tufts, lambda u, v: mix(tones("#3a1c12"), tones("#6a3118"), 0.5 * u + 0.5 * v), 0.8)
    mane = hairs("grannen", bristles(rng), lambda u, v: mix(tones("#5b2712"), tones("#a8602f"), 0.6 * smooth(0.2, 1.0, v) + 0.4 * u), 0.7)
    beard = []
    for s in (-1, 1):
        for i in range(12):
            q = np.array(HEAD.at(0.0440 - 0.0016 * (i % 4), (0.0066 + 0.0006 * (i % 4)) * s, -0.0022 - 0.0016 * (i // 4)))
            way = unit(HEAD.side * s * (0.90 + 0.1 * rng.random()) - HEAD.d * (0.10 + 0.13 * (i % 4)) + HEAD.up * (0.22 - 0.22 * (i // 4)))
            beard.append((q, way, 0.030 + 0.012 * rng.random(), 0.00010, -HEAD.d - HEAD.up * 0.7))
    whiskers = hairs("tasthaare", beard, lambda u, v: tones("#1d1512") * np.ones((len(u), 1), np.float32), 0.5)
    eyes = [ball(f"auge-{name}", HEAD.at(EYE[0], EYE[1] * s, EYE[2]), gaze(s)[1], BALL, iris) for s, name in ((-1, "rechts"), (1, "links"))]
    parts = [skin, bush, mane, kernel, pencils, whiskers, *eyes]
    moved(parts, (0.016, 0, HIGH))
    stump = branch([[[-0.004, 0, -0.02, 0.066], [-0.004, 0, 0.0, 0.063], [-0.004, 0, 0.018, 0.061], [-0.004, 0, HIGH - 0.0005, 0.060]]], 14000, 1024, 12, 0.0010, 0.9, 0.0024, "#6b5a48", 0.9, 0.0, (0.036, 0.0095), 0.0)
    save(file, [*parts, stump], -40)


def iris(u, v):
    """Almost black, with a brown rim."""
    r = np.hypot(u, v)
    return np.clip(mix(mix(tones("#0a0706"), tones("#23130a"), smooth(0.50, 0.72, r)), tones("#0d0907"), smooth(0.80, 0.92, r)), 0, 1)


if __name__ == "__main__":
    build(sys.argv[1])
