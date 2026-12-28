"""Shrines, a memorial chapel and a war memorial. Numbers are those of the town's list. See kleine_schaetze.py for where shapes and sizes come from."""
import math

import numpy as np
from mathutils import Matrix

import denkmal_kit as kit
from bauen import monument
from denkmal_gewand import Person, bird, dead, rough
from kleine_schaetze import at, letters, lines
from wegekreuze import D, pointed


def keyhole(outer, hole):
    """One outline with an opening in it: a way leads from the nearest corner of `outer` to `hole` and back."""
    i, j = min(((a, b) for a in range(len(outer)) for b in range(len(hole))), key=lambda t: math.dist(outer[t[0]], hole[t[1]]))
    around = [*hole[j:], *hole[: j + 1]]
    turns = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, [*p[1:], p[0]]))
    if turns(outer) * turns(hole) > 0:
        around = around[::-1]
    return [*outer[: i + 1], *around, *outer[i:]]


def apse(hw, z0, spring, rise, deep, look, y=0.0, n=12, rings=9, name="niche"):
    """The inside of a niche with a round back, seen from the front, whose mouth is an arch."""
    import bmesh
    bm, rows, mouth = bmesh.new(), [], pointed(0, z0, hw, spring, rise, n)
    for j in range(rings):
        t = math.pi / 2 * j / (rings - 1)
        s = max(0.02, math.cos(t))
        rows.append([bm.verts.new((x * s, y + deep * math.sin(t), spring + (z - spring) * s if z > spring else z)) for x, z in mouth])
    for a, b in zip(rows, rows[1:]):
        for i in range(len(mouth) - 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    ob = kit.link(name, bm, soft=True)
    return kit.dress(ob, look)


def cherub(c, x, y, z, r, wings=True):
    """The head of an angel between two small wings."""
    c.add(kit.egg((x, y, z), (r * 0.85, r * 0.9, r)), 0.004).add(kit.egg((x, y - r * 0.85, z - r * 0.12), (r * 0.16, r * 0.2, r * 0.18)), 0.003).add(kit.egg((x, y - r * 0.75, z - r * 0.5), (r * 0.25, r * 0.12, r * 0.08)), 0.002)
    for s in (-1, 1):
        c.cut(kit.egg((x + s * r * 0.34, y - r * 0.86, z + r * 0.10), (r * 0.17, r * 0.16, r * 0.11)), 0.003).add(kit.egg((x + s * r * 0.48, y - r * 0.55, z - r * 0.3), (r * 0.32, r * 0.3, r * 0.3)), 0.006)
        if wings:
            for i in range(4):
                c.run([(x + s * r * 0.7, y + r * 0.3, z - r * 0.4), (x + s * r * (1.4 + 0.25 * i), y, z + r * (0.35 - 0.35 * i)), (x + s * r * (2.1 - 0.05 * i), y + r * 0.2, z + r * (0.55 - 0.62 * i))], [r * 0.18, r * 0.2, r * 0.08], 0.004)
    for i in range(7):
        a = math.pi * (0.02 + 0.96 * i / 6)
        c.add(kit.egg((x + math.cos(a) * r * 0.75, y - r * 0.2, z + r * 0.15 + math.sin(a) * r * 0.75), (r * 0.27, r * 0.4, r * 0.27)), 0.004)
    return c


@monument("bildstock-overbergstrasse", 1.0, 5.6)
def nr15():
    """After photos by Ath (CC0). Sizes estimated from the paving stones and the wall."""
    gray = kit.stone("pale gray stone", ["#b7b4a9", "#c6c3b9", "#a3a095"], moss="#8b8e6c", grain=0.0016, soot=0.5, stain="#6b685c")
    render = kit.stone("rendered foot", ["#b2ada0", "#c2bdb1", "#9c978a"], moss="#7e8458", grain=0.0030, soot=0.6, stain="#5e6048")
    ochre = kit.stone("ochre relief", ["#cdbb9b", "#dccdb2", "#b89d74"], grain=0.0008, soot=0.95, stain="#7b5f3b")
    mossy = kit.stone("mossy ledge", ["#a5875c", "#b89b6e", "#8c6f49"], moss="#6c7340", lichen="#777d52", grain=0.0030, soot=0.8, stain="#4f4a30")
    sheet = kit.metal("sheet", "#4f5456", "#5c6163", "#6c7173", 0.5, 0.5)
    parts = D(render, kit.stack("foot", [(0.80, 0.36, -0.10), (0.785, 0.345, 0.30), (0.755, 0.315, 0.35)], 0.010))
    n, top = 18, lambda w, low, high: [(w * (1 - 2 * i / 18), high - (high - low) * (1 - 2 * i / 18) ** 2) for i in range(19)]
    outer = [(-0.70, 0.34), (0.70, 0.34), *top(0.70, 1.86, 2.10)]
    parts += D(gray, kit.board("front", keyhole(outer, pointed(0, 0.42, 0.46, 1.47, 0.46, 14)), 0.10, at(0, -0.29), 0.0))
    parts += D(gray, kit.board("body", outer, 0.30, at(0, -0.01), 0.004))
    inner = lambda w, low, high: top(w, low, high)[::-1]
    band = [(0.70, 1.86), *top(0.70, 1.86, 2.10)[1:], *inner(0.63, 1.79, 2.02)]
    parts += D(gray, kit.board("rim", band, 0.05, at(0, -0.33), 0.004))
    parts += D(sheet, kit.board("sheet", [*top(0.735, 1.862, 2.125), *inner(0.735, 1.850, 2.110)], 0.70, at(0, -0.36), 0.0))
    for s in (-1, 1):
        a, b = sorted((s * 0.475, s * 0.60))
        parts += D(gray, kit.block("pilaster", a, b, -0.315, -0.285, 0.80, 1.66, 0.003), kit.block("impost", a - 0.025, b + 0.025, -0.335, -0.285, 1.66, 1.745, 0.004), kit.block("pilaster foot", a - 0.015, b + 0.015, -0.325, -0.285, 0.72, 0.81, 0.004))
        a, b = sorted((s * 0.62, s * 0.70))
        parts += D(gray, kit.block("edge", a, b, -0.33, -0.285, 0.34, 1.80, 0.004))
    ring, wide = pointed(0, 1.47, 0.46, 1.47, 0.46, 14)[1:-1], pointed(0, 1.47, 0.53, 1.47, 0.53, 14)[1:-1]
    parts += D(gray, kit.board("arch", [*wide, *ring[::-1]], 0.03, at(0, -0.315), 0.003))
    # The ledge between two scrolls.
    parts += D(mossy, kit.block("ledge ground", -0.455, 0.455, -0.10, 0.0, 0.42, 0.80, 0.004), kit.block("ledge", -0.47, 0.47, -0.36, 0.0, 0.70, 0.79, 0.014), kit.block("ledge under", -0.40, 0.40, -0.30, 0.0, 0.62, 0.71, 0.014))
    c = kit.Clay((-0.50, -0.36, 0.40), (0.50, -0.08, 0.74), 0.005)
    for s in (-1, 1):
        for j in range(26):
            t = j / 25
            a, r = 0.6 + 9.5 * t, 0.105 * (1 - 0.82 * t)
            p = (s * (0.345 - r * math.cos(a)), 0.555 + r * math.sin(a))
            c.add(kit.limb((p[0], -0.30 - 0.02 * t, p[1]), (p[0], -0.12, p[1]), 0.026 - 0.008 * t, 0.026 - 0.008 * t), 0.006)
        c.run([(s * 0.24, -0.20, 0.64), (s * 0.12, -0.20, 0.55), (0, -0.20, 0.53)], [0.045, 0.05, 0.05], 0.02)
    parts += D(mossy, rough(c, (-0.50, -0.36, 0.40), (0.50, -0.08, 0.74), 0.004, 0.03).mesh("scrolls", 1))
    # The carving: a disc in rays and clouds, with the heads of angels.
    lo, hi = (-0.47, -0.27, 0.77), (0.47, 0.0, 1.94)
    c, rng = kit.Clay(lo, hi, 0.0048), np.random.default_rng(4)
    c.add(kit.slab((0, -0.045, 1.12), (0.46, 0.045, 0.36), None, 0.01)).add(kit.limb((0, -0.045, 1.47), (0, -0.044, 1.47), 0.045, 0.045))
    for r in (0.12, 0.22, 0.32, 0.40):
        for a in np.linspace(0, math.pi, 14):
            c.add(kit.egg((r * math.cos(a), -0.045, 1.47 + r * math.sin(a)), (0.075, 0.045, 0.075)), 0.01)
    for i in range(44):
        a = 2 * math.pi * i / 44 + rng.uniform(-0.05, 0.05)
        far = 0.31 + 0.09 * rng.random() if math.sin(a) > -0.3 else 0.36 + 0.10 * abs(math.cos(a))
        q = lambda r, b: (max(-0.44, min(0.44, r * math.cos(a + b))), -0.105 - 0.03 * math.sin(9 * r + i), 1.43 + r * math.sin(a + b) * 1.05)
        c.run([q(0.19, 0), q((0.19 + far) / 2, 0.05 * (-1) ** i), q(far, -0.03)], [0.011, 0.017, 0.007], 0.008)
    c.add(kit.egg((0, -0.115, 1.43), (0.185, 0.062, 0.185)), 0.008)
    for a in np.linspace(0, 2 * math.pi, 29)[:-1]:
        c.add(kit.egg((0.196 * math.cos(a), -0.125, 1.43 + 0.196 * math.sin(a)), (0.016, 0.016, 0.016)), 0.006)
    for x, z, r in ((-0.17, 1.76, 0.050), (0.02, 1.83, 0.052), (0.19, 1.75, 0.050), (-0.34, 1.55, 0.042), (0.35, 1.53, 0.042)):
        cherub(c, x, -0.115, z, r, r > 0.045)
    cherub(c, 0, -0.145, 1.165, 0.052)
    for s in (-1, 1):
        for i in range(5):
            c.run([(s * 0.03, -0.11, 1.08 - 0.03 * i), (s * (0.12 + 0.05 * i), -0.135, 1.02 - 0.030 * i), (s * (0.20 + 0.055 * i), -0.12, 1.06 - 0.045 * i), (s * (0.23 + 0.05 * i), -0.10, 1.00 - 0.040 * i)], [0.016, 0.024, 0.017, 0.007], 0.010)
        c.run([(s * 0.42, -0.10, 0.84), (s * 0.28, -0.13, 0.87), (s * 0.13, -0.13, 0.83), (0, -0.13, 0.88)], [0.020, 0.028, 0.026, 0.022], 0.012)
    parts += D(ochre, rough(c, lo, hi, 0.0016, 0.03).mesh("carving", 1))
    # The low wall with its railing, and a pier at each end.
    iron = kit.metal("gray-blue railing", "#6f7f88", "#80909a", "#93a2aa", 0.5, 0.4)
    wall = kit.stone("low wall", ["#8f8c7c", "#a19e8d", "#77745f"], moss="#69704a", grain=0.004, soot=0.8, stain="#4b4b38")
    brick = kit.stone("brick of the pier", ["#8b4a37", "#9e5a44", "#74392a"], grain=0.002, soot=0.5)
    for s in (-1, 1):
        a, b = sorted((s * 0.76, s * 2.62))
        parts += D(wall, kit.block("low wall", a, b, -0.10, 0.14, -0.10, 0.35, 0.02))
        a, b = sorted((s * 2.60, s * 2.90))
        parts += D(wall, kit.block("pier", a, b, -0.14, 0.12, -0.10, 1.16, 0.012)) + D(brick, kit.block("pier behind", a + 0.02, b - 0.02, 0.12, 0.26, -0.10, 1.14, 0.004))
        parts += D(iron, *[kit.rod("rail", [(s * 0.70, 0.02, z), (s * 2.62, 0.02, z)], 0.013, 6) for z in (0.45, 0.93)])
        parts += D(iron, *[kit.rod("bar", [(s * (0.80 + 0.088 * i), 0.02, 0.45), (s * (0.80 + 0.088 * i), 0.02, 0.93)], 0.0065, 5) for i in range(21)])
        parts += D(iron, *[kit.rod("post", [(s * x, 0.02, 0.33), (s * x, 0.02, 1.0), (s * x, 0.02, 1.06)], [0.013, 0.013, 0.002], 6) for x in (0.95, 2.15)])
    return parts


@monument("bildstock-stromberger-strasse", 1.2)
def nr27():
    """After a photo by Ath (CC0). Sizes estimated: 2.4 m tall."""
    old = kit.stone("weathered sandstone", ["#b0a68f", "#c0b7a1", "#978d77"], lichen="#c9c5b2", grain=0.0030, soot=0.65, stain="#6d6350")
    new = kit.stone("mended sandstone", ["#c2b496", "#cdc0a5", "#b3a486"], grain=0.0012, soot=0.3, stain="#8b7a5b")
    iron = kit.metal("gray iron", "#53565a", "#5f6266", "#70747a", 0.5, 0.5)
    S = lambda look, name, *p: D(look, kit.stack(name, p, 0.006))
    parts = S(new, "base", (0.61, 0.47, -0.10), (0.605, 0.465, 0.42)) + S(old, "slab", (0.565, 0.43, 0.42), (0.57, 0.435, 0.62), (0.56, 0.425, 0.64))
    z0, z1 = 0.64, 1.63
    parts += D(new, kit.block("back", -0.50, 0.50, 0.28, 0.40, z0, z1, 0.003))
    for s in (-1, 1):
        a, b = sorted((s * 0.34, s * 0.50))
        parts += D(old, kit.block("side", a, b, -0.36, 0.30, z0, z1, 0.004))
        x = s * 0.43
        pier = [(0.135, 0.07, z0), (0.135, 0.07, z0 + 0.20), (0.115, 0.055, z0 + 0.26), (0.092, 0.045, z0 + 0.36), (0.092, 0.045, z1 - 0.10), (0.105, 0.055, z1 - 0.07), (0.105, 0.055, z1)]
        for y in (-0.37, 0.36):
            parts += kit.moved(D(old, kit.stack("pier", pier, 0.008)), x, y)
    parts += D(new, kit.block("lintel", -0.345, 0.345, -0.365, -0.24, z1 - 0.045, z1, 0.002), *[kit.block("jamb", *sorted((s * 0.315, s * 0.345)), -0.365, -0.24, z0, z1, 0.002) for s in (-1, 1)])
    parts += S(old, "cornice", (0.545, 0.44, z1), (0.545, 0.44, z1 + 0.09), (0.60, 0.50, z1 + 0.13), (0.60, 0.50, z1 + 0.18), (0.665, 0.56, z1 + 0.22), (0.665, 0.56, z1 + 0.27))
    g = z1 + 0.27
    slope = lambda x: (x, g + 0.50 * (1 - abs(x) / 0.72))
    parts += D(new, kit.board("gable", [(-0.62, g - 0.01), (0.62, g - 0.01), (0, g + 0.45)], 0.94, at(0, -0.47), 0.002))
    parts += D(old, kit.board("gable rim", [(-0.72, g), (-0.66, g - 0.002), (-0.48, g + 0.055), (0, g + 0.385), (0.48, g + 0.055), (0.66, g - 0.002), (0.72, g), slope(0)], 0.09, at(0, -0.545), 0.005), kit.board("gable rim", [(-0.72, g), (0.72, g), slope(0)], 0.05, at(0, 0.47), 0.005), kit.block("gable foot", -0.56, 0.56, -0.53, -0.45, g - 0.005, g + 0.045, 0.003))
    for s in (-1, 1):
        roof = kit.board("roof", [(0, 0), (0.90, 0), (0.90, 0.022), (0, 0.022)], 1.16, Matrix.Translation((0, -0.585, g + 0.505)) @ (Matrix.Identity(4) if s > 0 else Matrix.Scale(-1, 4, (1, 0, 0))) @ Matrix.Rotation(math.atan2(0.50, 0.72), 4, "Y"), 0.001)
        foot = kit.board("roof foot", [(0, 0), (0.10, 0), (0.10, 0.022), (0, 0.022)], 1.16, Matrix.Translation((s * 0.735, -0.585, g - 0.01)) @ (Matrix.Identity(4) if s > 0 else Matrix.Scale(-1, 4, (1, 0, 0))), 0.001)
        parts += D(iron, roof, foot)
    # The iron door, whose flat bars cross.
    W, H, y = 0.300, 0.94, -0.375
    X = lambda x: x
    parts += D(iron, kit.board("door", keyhole([(-W - 0.035, z0 + 0.005), (W + 0.035, z0 + 0.005), (W + 0.035, z0 + H + 0.03), (-W - 0.035, z0 + H + 0.03)], [(-W + 0.03, z0 + 0.07), (W - 0.03, z0 + 0.07), (W - 0.03, z0 + H - 0.03), (-W + 0.03, z0 + H - 0.03)]), 0.016, at(0, y), 0.0))
    step, k = 0.125, 1.25
    for s, dy in ((-1, 0.004), (1, 0.010)):
        for i in range(-12, 13):
            ends = []
            for t in np.linspace(-W + 0.02, W - 0.02, 60):
                z = z0 + 0.5 * H + s * k * t + i * step
                if z0 + 0.06 <= z <= z0 + H - 0.02:
                    ends.append((t, z))
            if len(ends) > 4:
                (xa, za), (xb, zb) = ends[0], ends[-1]
                m = Matrix.Translation(((xa + xb) / 2, y + dy, (za + zb) / 2)) @ Matrix.Rotation(-math.atan2(zb - za, xb - xa), 4, "Y")
                half = math.hypot(xb - xa, zb - za) / 2 + 0.01
                parts += D(iron, kit.board("lattice", [(-half, -0.009), (half, -0.009), (half, 0.009), (-half, 0.009)], 0.005, m, 0.0))
    parts += D(iron, kit.block("bolt", -W - 0.09, -W + 0.09, y - 0.018, y - 0.002, z0 + 0.44, z0 + 0.475, 0.002), *[kit.block("hinge", W - 0.05, W + 0.045, y - 0.012, y, z0 + z, z0 + z + 0.05, 0.002) for z in (0.20, 0.68)])
    # The saint inside.
    c = kit.Clay((-0.22, -0.20, z0), (0.22, 0.20, z0 + 0.86), 0.0036)
    m = Person(c, 0, 0.02, z0 + 0.03, 0.74, 6)
    m.robe(folds=9, wide=0.125, belt=True, seed=8).cloak(low=0.06, wide=0.13).head(nod=10, beard=True).arm(1, (0.03, -0.135, 0.68), (0.135, -0.05, 0.63)).arm(-1, (-0.02, -0.12, 0.60), (-0.14, -0.05, 0.62))
    child = Person(c, 0.075, -0.075, z0 + 0.50, 0.25, -14)
    child.robe(folds=5, wide=0.15).head(scale=1.4, at=(0, -0.02, 0.98)).arm(-1, (-0.17, -0.10, 0.80)).arm(1, (0.16, -0.08, 0.84))
    c.add(kit.slab((0, 0.0, z0 + 0.015), (0.16, 0.13, 0.02), None, 0.01), 0.01)
    parts += D(kit.stone("figure", ["#a08a69", "#b49e7c", "#86704f"], grain=0.0006, soot=0.8, stain="#4f412c"), c.mesh("saint", 1))
    return parts


@monument("doppelbildstock-ernstingweg", 1.25)
def nr39():
    """After photos by Ath (CC0): two niches back to back. Sizes estimated: 2.4 m tall."""
    green = kit.stone("green-gray sandstone", ["#7f8069", "#92937b", "#6b6b55"], moss="#697340", lichen="#a7a88d", grain=0.0026, soot=0.75, stain="#424431")
    pale = kit.stone("relief stone", ["#8d876d", "#9f997e", "#7a745c"], grain=0.0010, soot=0.85, stain="#4a4633")
    S = lambda name, *p: D(green, kit.stack(name, p, 0.006))
    parts = S("foot", (0.52, 0.33, -0.12), (0.51, 0.32, 0.56)) + S("slab", (0.535, 0.345, 0.56), (0.55, 0.36, 0.60), (0.55, 0.36, 0.69), (0.53, 0.34, 0.72))
    z0, z1 = 0.72, 1.62
    parts += D(green, kit.block("middle", -0.47, 0.47, -0.05, 0.05, z0, z1, 0.002))
    for s in (-1, 1):
        for t in (-1, 1):
            a, b = sorted((s * 0.30, s * 0.485))
            q, r = sorted((t * 0.04, t * 0.285))
            parts += D(green, kit.block("pier", a, b, q, r, z0, z1, 0.010))
            q, r = sorted((t * 0.27, t * 0.315))
            parts += D(green, kit.block("impost", a - 0.012, b + 0.012, q, r, z0 + 0.37, z0 + 0.44, 0.006), kit.block("pier foot", a - 0.010, b + 0.010, q, r - 0.008 * (t > 0), z0, z0 + 0.10, 0.008))
    parts += S("cornice", (0.50, 0.31, z1), (0.52, 0.33, z1 + 0.05), (0.52, 0.33, z1 + 0.08), (0.60, 0.41, z1 + 0.13), (0.65, 0.46, z1 + 0.17), (0.65, 0.46, z1 + 0.225), (0.55, 0.36, z1 + 0.255))
    g = z1 + 0.25
    crown = lambda w, h: [(-w, g - 0.01), (w, g - 0.01), *[(w * math.cos(a) ** 0.75 if math.cos(a) > 0 else -w * abs(math.cos(a)) ** 0.75, g + 0.12 + (h - 0.12) * math.sin(a) ** 0.85) for a in np.linspace(0, math.pi, 23)]]
    parts += D(green, kit.board("crown", crown(0.365, 0.53), 0.30, at(0, -0.15), 0.012))
    cut = kit.plain("cut letters", "#4d4e3a", 0.95)
    for turn in (0, 180):
        sign = letters("IHS", 0, -0.1515, g + 0.17, 0.17, cut, 0.008) + D(cut, kit.rod("cross", [(0, -0.1515, g + 0.34), (0, -0.1515, g + 0.46)], 0.008, 6), kit.rod("cross", [(-0.045, -0.1515, g + 0.42), (0.045, -0.1515, g + 0.42)], 0.008, 6))
        parts += kit.moved(sign, turn=turn)
    parts += kit.moved(letters("17", -0.24, -0.3225, 0.22, 0.12, cut, 0.007) + letters("73", 0.24, -0.3225, 0.22, 0.12, cut, 0.007), turn=180)
    # In front: Jesus who shows his heart.
    lo, hi = (-0.31, -0.24, z0), (0.31, -0.03, z1)
    c = kit.Clay(lo, hi, 0.0036)
    c.add(kit.slab((0, -0.045, (z0 + z1) / 2), (0.30, 0.02, 0.45), None, 0.003))
    m = Person(c, 0.0, -0.085, z0 - 0.62, 1.42, 0)
    for s in (-1, 1):
        m.run([(s * 0.050, 0.02, 0.38), (s * 0.052, 0.02, 0.52), (s * 0.055, 0.012, 0.66), (s * 0.060, 0.01, 0.785)], [0.085, 0.082, 0.074, 0.046], 0.03)
        # The cloak that hangs from both shoulders, and its folds.
        m.run([(s * 0.085, 0.01, 0.800), (s * 0.135, 0.005, 0.68), (s * 0.150, 0.0, 0.52), (s * 0.155, 0.0, 0.38)], [0.034, 0.038, 0.044, 0.046], 0.02)
        for i in range(5):
            m.run([(s * (0.050 + 0.014 * i), -0.046, 0.815 - 0.012 * i), (s * (0.066 + 0.020 * i), -0.066 + 0.004 * i, 0.68), (s * (0.052 + 0.028 * i), -0.074 + 0.006 * i, 0.54), (s * (0.044 + 0.032 * i), -0.074 + 0.006 * i, 0.38)], [0.004, 0.008, 0.009, 0.010], 0.010)
    for i in range(4):
        m.run([(-0.05, -0.070, 0.62 - 0.045 * i), (0.0, -0.086, 0.585 - 0.045 * i), (0.05, -0.070, 0.62 - 0.045 * i)], [0.004, 0.007, 0.004], 0.008)
    m.run([(-0.105, 0.015, 0.795), (0, 0.010, 0.815), (0.105, 0.015, 0.795)], [0.038, 0.042, 0.038], 0.03)
    m.arm(-1, (-0.030, -0.100, 0.690), (-0.140, -0.050, 0.615), sleeve=0.034, cuff=0.026).arm(1, (0.045, -0.100, 0.610), (0.145, -0.050, 0.575), sleeve=0.034, cuff=0.026)
    for s, x, z in ((-1, -0.030, 0.690), (1, 0.045, 0.610)):
        for i in range(4):
            m.run([(x, -0.108, z + 0.010 - 0.007 * i), (x - s * 0.040, -0.106, z + 0.018 - 0.010 * i)], [0.0055, 0.0035], 0.002)
    m.egg((0.0, -0.092, 0.690), (0.016, 0.010, 0.018), 0.003)
    for a in np.linspace(0, 2 * math.pi, 15)[:-1]:
        m.run([(0.020 * math.cos(a), -0.083, 0.690 + 0.022 * math.sin(a)), (0.040 * math.cos(a), -0.078, 0.690 + 0.042 * math.sin(a))], [0.003, 0.0015], 0.002)
    m.head(hair="long", beard=True, nod=4)
    for i, r in enumerate((0.150, 0.168)):
        ring = [(r * math.cos(a), -0.066, z0 - 0.62 + 1.42 * 0.94 + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 41)]
        for p, q in zip(ring, ring[1:]):
            if p[2] < z1 - 0.01 and q[2] < z1 - 0.01:
                c.add(kit.limb(p, q, 0.005, 0.005), 0.002)
    parts += D(pale, rough(c, lo, hi, 0.0014).mesh("sacred heart", 1))
    # On the back: the crucifixion with Mary and John.
    c = kit.Clay(lo, hi, 0.0036)
    c.add(kit.slab((0, -0.045, (z0 + z1) / 2), (0.30, 0.02, 0.45), None, 0.003)).add(kit.slab((0, -0.075, z0 + 0.45), (0.022, 0.022, 0.42), None, 0.003), 0.003).add(kit.slab((0, -0.075, z0 + 0.68), (0.20, 0.022, 0.022), None, 0.003), 0.003)
    m = Person(c, 0, -0.105, z0 + 0.20, 0.58, 0)
    for s in (-1, 1):
        m.run([(s * 0.030, 0, 0.02), (s * 0.034, -0.03, 0.27), (s * 0.045, 0, 0.50), (s * 0.045, 0, 0.62), (s * 0.055, 0, 0.78)], [0.016, 0.034, 0.050, 0.050, 0.050], 0.02)
        m.run([(s * 0.08, 0, 0.80), (s * 0.18, 0.01, 0.82), (s * 0.29, 0.015, 0.84)], [0.028, 0.020, 0.014], 0.012)
    for i in range(4):
        m.run([(-0.08, -0.03, 0.52 - 0.02 * i), (0, -0.06, 0.50 - 0.025 * i), (0.08, -0.03, 0.53 - 0.02 * i)], [0.010, 0.013, 0.010], 0.008)
    m.head(hair="long", beard=True, nod=24, tilt=-10)
    for s, veil in ((-1, True), (1, False)):
        w = Person(c, s * 0.185, -0.09, z0 + 0.03, 0.52, -s * 18)
        w.robe(folds=7, wide=0.14, seed=3 + s).head(veil=veil, hair="long", nod=6 if s < 0 else -8).arm(1, (0.02, -0.11, 0.72)).arm(-1, (-0.02, -0.115, 0.71))
    c.press(lo, hi, lambda x, y, z: -0.012 * np.clip(1 - (z - z0) / 0.07, 0, 1) * (1 + kit.cloud(x, y, z, 0.05, 3)))
    parts += kit.moved(D(pale, rough(c, lo, hi, 0.0014).mesh("crucifixion", 1)), turn=180)
    return parts


@monument("gedaechtniskapelle-lueringsweg", 1.45, 6.2)
def nr14():
    """After a photo by Ath (CC0). Names on it are only hinted at. Sizes estimated: 3.1 m tall."""
    render = kit.stone("gray scraped render", ["#a09c8c", "#aeaa9a", "#8c8878"], moss="#7c7f5c", lichen="#b9b6a4", grain=0.0040, soot=0.55, stain="#5e5b4e")
    inside = kit.stone("gray plaster", ["#7f7b6d", "#8d897a", "#6d695c"], grain=0.0012, soot=0.6, stain="#4c4a40")
    clay = kit.stone("terracotta", ["#c58a6e", "#d29a7e", "#b27559"], grain=0.0005, soot=0.6, stain="#8a4f37")
    sheet = kit.metal("dark edge", "#4b4f50", "#585c5d", "#696e6f", 0.5, 0.5)
    bell = [(0.985, 1.80), (0.985, 1.905), (0.955, 1.925), (0.90, 2.02), (0.845, 2.13), (0.80, 2.24), (0.755, 2.37), (0.70, 2.49), (0.62, 2.60), (0.52, 2.69), (0.42, 2.755), (0.33, 2.80), (0.22, 2.88), (0.11, 2.97), (0.0, 3.05)]
    side = [*bell, *[(-x, z) for x, z in bell[::-1][1:]]]
    shape = [(-0.95, 0.0), (0.95, 0.0), (0.95, 1.80), *side, (-0.95, 1.80)]
    mouth = pointed(0, 0.10, 0.575, 1.74, 0.575, 14)
    parts = D(render, kit.board("front", keyhole(shape, mouth), 0.28, at(0, -0.62), 0.0))
    parts += D(render, kit.board("body", [(-0.90, -0.05), (0.90, -0.05), (0.90, 1.80), *[(x * 0.95, z - 0.03) for x, z in side], (-0.90, 1.80)], 0.45, at(0, 0.25), 0.004))
    parts += D(render, *[kit.board("body side", [(s * 0.60, -0.05), (s * 0.90, -0.05), (s * 0.90, 1.80), *[(s * x * 0.95, z - 0.03) for x, z in bell], (0, 2.45), *[(s * 0.60 * math.sin(a), 1.76 + 0.62 * math.cos(a)) for a in np.linspace(0.1, math.pi / 2, 9)]], 0.60, at(0, -0.35), 0.0) for s in (-1, 1)])
    parts += D(sheet, kit.board("edge", [*[(x * 1.012, z + 0.018) for x, z in side], *[(x, z) for x, z in side[::-1]]], 1.36, at(0, -0.65), 0.0))
    # The scratched line that follows the gable.
    line = [(x * 0.80, 1.72 + (z - 1.80) * 0.80) for x, z in bell[1:-4]]
    parts += D(kit.plain("scratched line", "#6f6b5e", 0.95), *[kit.rod("line", [(s * x, -0.6215, z) for x, z in line], 0.005, 4) for s in (-1, 1)])
    parts += [apse(0.565, 0.02, 1.74, 0.565, 0.62, inside, -0.345)]
    # The relief: Saint Francis speaks to the birds.
    lo, hi = (-0.30, -0.12, -0.44), (0.30, 0.045, 0.46)
    c = kit.Clay(lo, hi, 0.0036)
    plate = pointed(0, -0.42, 0.285, 0.155, 0.285, 10)
    c.add(kit.slab((0, 0.02, -0.13), (0.285, 0.022, 0.29), None, 0.004))
    for a in np.linspace(0, math.pi, 25):
        for r in (0.06, 0.13, 0.20, 0.262):
            c.add(kit.limb((r * math.cos(a), 0.021, 0.155 + r * math.sin(a)), (r * math.cos(a), 0.0215, 0.155 + r * math.sin(a)), 0.0235, 0.0235))
    for p, q in zip([*plate, plate[0]], [*plate[1:], plate[0], plate[0]]):
        c.add(kit.limb((p[0] * 0.965, -0.002, p[1] * 0.975), (q[0] * 0.965, -0.002, q[1] * 0.975), 0.009, 0.009), 0.003)
    m = Person(c, 0.075, 0.004, -0.345, 0.76, -52, lean=0.03, flat=0.42)
    m.sit(seat=0.33, ahead=0.20, apart=0.055, folds=8).arm(1, (0.02, -0.22, 0.56), (0.13, -0.07, 0.62), sleeve=0.045).arm(-1, (-0.07, -0.33, 0.80), (-0.14, -0.15, 0.72), sleeve=0.045).head(nod=6, beard=True, hair="short")
    m.run([(-0.06, 0.0, 0.83), (0.0, -0.05, 0.80), (0.07, 0.0, 0.83)], [0.022, 0.024, 0.022], 0.01)
    c.run([(0.21, 0.02, -0.39), (0.18, 0.02, -0.25), (0.15, 0.02, -0.12)], [0.055, 0.055, 0.04], 0.03)
    o = m.p(0, 0.0, 0.935)
    ring = [(o[0] + 0.078 * math.cos(a), 0.0, o[2] + 0.078 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)]
    for p, q in zip(ring, ring[1:]):
        c.add(kit.limb(p, q, 0.0055, 0.0055), 0.002)
    c.run([(-0.23, 0.0, -0.35), (-0.20, -0.005, 0.0), (-0.22, 0.0, 0.17), (-0.08, 0.0, 0.33)], [0.013, 0.011, 0.010, 0.006], 0.004)
    rng = np.random.default_rng(2)
    for i in range(34):
        a = rng.uniform(0.35, 2.9)
        r = rng.uniform(0.17, 0.245)
        c.add(kit.egg((r * math.cos(a), -0.004, 0.155 + r * math.sin(a)), (0.024, 0.012, 0.015), kit.turned(0, rng.uniform(0, 180), 0)), 0.004)
    for x, z, s, up in ((-0.14, 0.10, 1, 1), (-0.17, -0.10, 1, 0), (-0.13, -0.19, 1, 1), (-0.19, -0.28, 1, 0), (-0.09, -0.35, 1, 0), (0.03, -0.375, -1, 0), (0.20, -0.36, -1, 0), (0.21, -0.12, -1, 1)):
        bird(c, x, -0.018, z, 0.075, s, up)
    parts += kit.moved(D(clay, rough(c, lo, hi, 0.0008).mesh("Saint Francis", 1)), 0, 0.205, 1.70)
    parts += kit.moved(letters("ST FRANZISKUS", 0, 0, 0, 0.032, clay, 0.0025), 0, 0.197, 1.292)
    # The two plaques, with what is private only as lines.
    red, white, ink = kit.plain("red frame", "#8d4436", 0.5), kit.plain("white enamel", "#dcdad0", 0.35), kit.plain("black writing", "#2f2e2b", 0.6)
    plaque = lambda w, h, n, wide, step, tall: D(red, kit.block("frame", -w, w, -0.004, 0.012, -h, h, 0.002)) + D(white, kit.block("plaque", -w + 0.014, w - 0.014, -0.007, 0.010, -h + 0.014, h - 0.014, 0.001)) + lines(n, wide, -0.0085, h - 0.055, step, ink, tall)
    parts += kit.moved(plaque(0.30, 0.215, 6, 0.50, 0.066, 0.030), 0, 0.205, 0.99) + kit.moved(plaque(0.175, 0.125, 2, 0.24, 0.10, 0.055), 0, -0.623, 2.52)
    # The gate, with tips like spears and hanging bows between them.
    iron = kit.metal("dark iron", "#3b3632", "#4d4640", "#645b53", 0.7, 0.5)
    y = -0.40
    parts += D(iron, *[kit.rod("rail", [(-0.565, y, z), (0.565, y, z)], 0.010, 6) for z in (0.17, 0.74, 0.86)])
    for i in range(10):
        x = -0.545 + 1.09 * i / 9
        top = 0.93 if i % 2 == 0 else 0.90
        parts += D(iron, kit.rod("bar", [(x, y, 0.12), (x, y, 0.86), (x, y, top - 0.02), (x, y, top + 0.035)], [0.0085, 0.0085, 0.016, 0.001], 6))
        if i < 9:
            parts += D(iron, kit.rod("bow", [(x + 0.121 * t, y, 0.845 - 0.09 * math.sin(math.pi * t)) for t in (0, 0.2, 0.4, 0.6, 0.8, 1)], 0.005, 5))
    brick = kit.stone("brick step", ["#8f4c39", "#a35d47", "#783b2b"], moss="#6a6b43", grain=0.002, soot=0.6)
    parts += D(brick, *[kit.block("step", -0.60 + 0.122 * i, -0.49 + 0.122 * i, -0.86, -0.62, -0.06, 0.07, 0.004) for i in range(10)]) + D(inside, kit.block("floor", -0.60, 0.60, -0.62, 0.28, -0.06, 0.10, 0.003))
    return parts


@monument("kriegerehrenmal-oelde", 2.3, 8.2)
def nr26():
    """After photos by Ath (CC0). The names of the fallen on its sides are only hinted at. Sizes estimated: 4.5 m tall."""
    red = kit.stone("reddish sandstone", ["#8f7467", "#9f8475", "#7c6358"], grain=0.0014, soot=0.45, stain="#4f4037")
    band = kit.stone("red band", ["#74473a", "#855648", "#613a2f"], grain=0.0014, soot=0.5)
    dark = kit.stone("dark mossy stone", ["#5e554c", "#726860", "#4a433c"], moss="#78744a", lichen="#c2bfa9", grain=0.0026, soot=0.6, stain="#36312a")
    ochre = kit.stone("figures", ["#81705a", "#93816a", "#6c5d49"], moss="#a08a3f", lichen="#a8914a", grain=0.0014, soot=0.85, stain="#3d352a")
    parts = D(dark, kit.stack("step", [(1.42, 1.42, -0.15), (1.42, 1.42, 0.16), (1.40, 1.40, 0.18)], 0.010), kit.stack("step", [(1.13, 1.13, 0.17), (1.13, 1.13, 0.34), (1.11, 1.11, 0.36)], 0.010))
    parts += D(dark, kit.stack("foot", [(0.80, 0.80, 0.35), (0.80, 0.80, 0.70), (0.73, 0.73, 0.76)], 0.010), kit.stack("foot", [(0.72, 0.72, 0.75), (0.72, 0.72, 1.14), (0.625, 0.625, 1.24), (0.60, 0.60, 1.26)], 0.010))
    parts += D(red, kit.stack("die", [(0.585, 0.585, 1.25), (0.545, 0.545, 2.36)], 0.006)) + D(band, kit.stack("band", [(0.555, 0.555, 2.35), (0.555, 0.555, 2.52)], 0.006))
    parts += D(dark, kit.stack("cornice", [(0.57, 0.57, 2.51), (0.60, 0.60, 2.55), (0.67, 0.67, 2.62), (0.74, 0.74, 2.65), (0.74, 0.74, 2.73), (0.60, 0.60, 2.79)], 0.006), kit.stack("ground of the group", [(0.56, 0.50, 2.78), (0.56, 0.50, 2.86), (0.52, 0.46, 2.88)], 0.008))
    ink = kit.plain("dark letters", "#3a302b", 0.9)
    y = lambda z: -0.587 + (z - 1.25) * 0.036
    for word, z, h in (("STADT UND KIRCHSPIEL", 2.13, 0.058), ("OELDE", 1.99, 0.085), ("IHREN IN DEN FELDZUGEN", 1.86, 0.058), ("1864 1866 1870 71", 1.73, 0.062), ("GEBLIEBENEN SOHNEN", 1.60, 0.062)):
        parts += letters(word, 0, y(z), z, h, ink, 0.0042)
    for turn in (90, 270):
        parts += kit.moved(lines(9, 0.86, -0.572, 2.24, 0.085, ink, 0.032), turn=turn)
    parts += kit.moved(lines(2, 0.70, -0.572, 1.95, 0.12, ink, 0.045), turn=180)
    parts += D(kit.metal("hook", "#4a3a30", "#5e4a3c", "#73604f", 0.8, 0.3), kit.rod("hook", [(-0.14, y(1.47) - 0.03, 1.47), (0.10, y(1.47) - 0.03, 1.48)], 0.008, 6))
    # The group: a winged woman behind a dying soldier, with a wreath in her raised hand.
    lo, hi, b = (-0.66, -0.52, 2.84), (0.62, 0.52, 4.72), 2.88
    c = kit.Clay(lo, hi, 0.0075)
    c.run([(0.02, 0.05, b - 0.02), (0.02, 0.08, b + 0.20), (0.0, 0.10, b + 0.36)], [0.30, 0.25, 0.19], 0.08).run([(0.26, 0.0, b), (0.24, 0.02, b + 0.18)], [0.18, 0.13], 0.06)
    c.press(lo, (0.62, 0.52, b + 0.5), lambda x, y, z: 0.03 * kit.cloud(x, y, z, 0.13, 4) + 0.012 * kit.cloud(x, y, z, 0.05, 5))
    w = Person(c, -0.10, 0.17, b + 0.02, 1.52, -14, lean=0.05, sway=0.03)
    w.robe(folds=11, wide=0.135, belt=True, seed=6, deep=0.013).cloak(1, low=0.10, wide=0.12)
    w.arm(-1, (-0.150, -0.060, 1.040), (-0.200, -0.02, 0.900), sleeve=0.026, cuff=0.022).arm(1, (0.155, -0.175, 0.655), (0.175, -0.045, 0.690), sleeve=0.040)
    w.head(hair="long", nod=16, turn=-14, tilt=-8)
    o = np.array(w.p(-0.145, -0.065, 1.105))
    for i in range(26):
        a = 2 * math.pi * i / 26
        c.add(kit.egg((o[0] + 0.072 * math.cos(a), o[1], o[2] - 0.02 + 0.105 * math.sin(a)), (0.036, 0.026, 0.024), kit.turned(0, 35 * (-1) ** i - math.degrees(a), 0)), 0.010)
    # Her wings: long feathers that hang from an arm, in two rows.
    for s, spread in ((-1, 1.0), (1, 0.62)):
        p = lambda u, v: (-0.10 + s * (0.10 + 0.33 * u * spread), 0.30 + 0.10 * u, b + 1.17 + v)
        c.run([p(0, 0), p(0.45, 0.20), p(0.95, 0.24), p(1.12, 0.12)], [0.060, 0.055, 0.045, 0.030], 0.02)
        for i in range(9):
            u = 0.10 + 0.115 * i
            c.run([p(u, 0.10 + 0.14 * math.sin(2.4 * u)), p(u * 0.97 + 0.02, -0.10), p(u * 0.86, -0.26 - 0.30 * math.sin(2.6 * u))], [0.030, 0.036, 0.018], 0.010)
            c.run([(q[0], q[1] - 0.030, q[2]) for q in (p(u, 0.12 + 0.12 * math.sin(2.4 * u)), p(u * 0.98, 0.0), p(u * 0.95, -0.10))], [0.026, 0.028, 0.014], 0.010)
    # The soldier sits on the rock and leans back into her arm.
    m = Person(c, 0.16, -0.06, b + 0.02, 1.48, -28, lean=-0.10, sway=0.05)
    m.drop = 0.24
    m.chest(belt=True)
    for i in range(6):
        m.egg((-0.012, -0.082 + 0.002 * i, 0.60 + 0.032 * i), (0.007, 0.006, 0.007), 0.002)
    m.run([(-0.045, 0.0, 0.52), (-0.110, -0.215, 0.325), (-0.150, -0.290, 0.055)], [0.072, 0.050, 0.036], 0.02).run([(-0.150, -0.285, 0.050), (-0.165, -0.375, 0.030)], [0.032, 0.022], 0.01)
    m.run([(0.050, 0.0, 0.52), (0.070, -0.185, 0.335), (0.045, -0.140, 0.055)], [0.072, 0.052, 0.036], 0.02).run([(0.045, -0.140, 0.050), (0.040, -0.225, 0.030)], [0.032, 0.022], 0.01)
    for s, x in ((-1, -0.045), (1, 0.05)):
        for i in range(3):
            m.run([(x + s * 0.045, -0.05 - 0.04 * i, 0.47 - 0.02 * i), (x + s * 0.01, -0.09 - 0.045 * i, 0.50 - 0.035 * i), (x - s * 0.04, -0.06 - 0.04 * i, 0.47 - 0.03 * i)], [0.006, 0.009, 0.006], 0.008)
    m.arm(-1, (-0.095, -0.205, 0.560), (-0.165, -0.070, 0.610), sleeve=0.036, cuff=0.030).arm(1, (0.205, -0.055, 0.430), (0.180, 0.0, 0.600), sleeve=0.036, cuff=0.030)
    m.head(nod=-14, tilt=12, beard=True)
    k = kit.turned(-14, 12, 0)
    m.egg((0.012, -0.005, 0.985), (0.060, 0.062, 0.030), 0.004).egg((0.014, -0.060, 0.968), (0.040, 0.030, 0.007), 0.004)
    a, z = np.array(m.p(-0.18, -0.325, 0.050)), np.array(m.p(0.03, -0.115, 0.925))
    g = lambda t, d=0.0: tuple(a + (z - a) * t + np.array((0, 0, d)))
    c.run([g(0), g(0.22)], [0.036, 0.026], 0.01).run([g(0.2), g(0.55)], [0.024, 0.018], 0.008).run([g(0.5), g(1.0)], [0.013, 0.011], 0.004).add(kit.limb(g(0.30, -0.03), g(0.36, -0.03), 0.010, 0.010), 0.006)
    return parts + D(ochre, rough(c, lo, hi, 0.0022, 0.04).mesh("group", 1))
