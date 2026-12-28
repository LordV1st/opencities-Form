"""The two chapels at the wayside in Sünninghausen (no. 33) and Lette (no. 38), after photos by Ath (CC0) on Wikimedia Commons. All sizes are read from the photos."""
import math

import numpy as np

import denkmal_figur as figur
import denkmal_kit as kit
from bauen import monument
from bildstoecke import apse, keyhole
from denkmal_gewand import dead
from denkmal_gruppe import Figure
from kapellen import D, bricks, chapel, hipped, ring, slates, slope, tiles
from kleine_schaetze import at, flowers, lines
from wegekreuze import pointed


@monument("wegekapelle-suenninghausen", 2.0, 9.6)
def nr33():
    """White, with five sides behind, a room with ribs and a crucifix, and an iron gate with two wings."""
    ashlar = kit.masonry("white ashlar", ("#dcdedd", "#e4e6e5", "#d3d5d4"), "#b7bab8", (0.56, 0.27), 0.012, 0.003, "#a9ab9f", 0.25, rough=0.9, burnt=0.1)
    white = kit.stone("white lime", ["#dcdedd", "#e4e6e5", "#d0d2d0"], grain=0.0008, soot=0.25, stain="#a9ab9f")
    gray = kit.stone("gray coping", ["#69675c", "#79776b", "#59574d"], moss="#6c6f4a", grain=0.002, soot=0.5)
    foot = kit.stone("gray foot", ["#8d8b82", "#9b9990", "#7d7b72"], moss="#6c6f4a", grain=0.002, soot=0.5)
    ochre = kit.stone("ochre room", ["#cdb791", "#d6c29e", "#c2ab84"], grain=0.0006, soot=0.35, stain="#8f7a58")
    dark = kit.stone("gray floor", ["#5d5b57", "#6a6864", "#504e4a"], grain=0.0008, soot=0.3)
    hw, eaves, ridge, w, spring, rise = 1.22, 3.0, 4.05, 0.72, 1.36, 0.70
    # The front: a gable with shoulders and a small block on top.
    outline = [(hw, 0.0), (hw, eaves), (0.98, eaves), (0.15, ridge), (0.15, ridge + 0.22), (-0.15, ridge + 0.22), (-0.15, ridge), (-0.98, eaves), (-hw, eaves), (-hw, 0.0)]
    parts = D(ashlar, kit.board("front", keyhole(outline, pointed(0, 0.06, w, spring, rise, 14)), 0.36, at(0, 0), 0.0))
    parts += D(white, *[kit.block("pilaster", *sorted((s * 0.94, s * (hw + 0.005))), -0.035, 0.02, 0.0, eaves, 0.004) for s in (-1, 1)])
    parts += D(foot, *[kit.block("foot", *sorted((s * 0.73, s * (hw + 0.02))), -0.05, 0.36, -0.12, 0.09, 0.006) for s in (-1, 1)])
    for s in (-1, 1):
        parts += slope((s * 1.00, eaves), (s * 0.15, ridge), 0, 0.075, -0.05, 0.40, gray)
        parts += D(gray, kit.block("shoulder", *sorted((s * 0.92, s * (hw + 0.05))), -0.06, 0.41, eaves, eaves + 0.075, 0.006))
    parts += D(gray, kit.block("top", -0.19, 0.19, -0.05, 0.40, ridge + 0.21, ridge + 0.29, 0.006), kit.rod("cross", [(0, 0.17, ridge + 0.28), (0, 0.17, ridge + 0.56)], 0.014, 6), kit.rod("cross", [(-0.09, 0.17, ridge + 0.46), (0.09, 0.17, ridge + 0.46)], 0.013, 6))
    # The small niche over the arch, and blind arches that climb with the gable.
    shade = kit.stone("shaded lime", ["#c3c6c6", "#cdd0d0", "#b7baba"], grain=0.0008, soot=0.3)
    arch = lambda cx, z0, half, tall: [(cx - half, z0), (cx + half, z0), *[(cx + half * math.cos(a), z0 + tall - half + half * math.sin(a)) for a in np.linspace(0, math.pi, 11)]]
    parts += D(shade, kit.board("niche", arch(0, 2.44, 0.165, 0.70), 0.05, at(0, -0.012), 0.0)) + D(gray, kit.block("sill", -0.27, 0.27, -0.09, 0.02, 2.36, 2.435, 0.006))
    rib = lambda cx, z0, half, tall: kit.rod("blind arch", [(x, -0.004, z) for x, z in arch(cx, z0, half, tall)[1:]] + [(cx - half, -0.004, z0)], 0.013, 5)
    parts += D(white, *[rib(s * cx, z, 0.10, tall) for s in (-1, 1) for cx, z, tall in ((0.30, 3.05, 0.42), (0.54, 2.86, 0.36), (0.78, 2.72, 0.30))], *[rib(0, 3.30, 0.10, 0.45)])
    # The room: ochre, with painted ribs that rest on small stones.
    parts += [apse(w + 0.14, 0.10, 1.50, 0.86, 1.75, ochre, 0.30)] + D(white, kit.board("reveal", keyhole([(w + 0.2, 0.0), (w + 0.2, 2.5), (-w - 0.2, 2.5), (-w - 0.2, 0.0)], pointed(0, 0.06, w, spring, rise, 14)), 0.03, at(0, 0.33), 0.0))
    parts += D(dark, kit.block("floor", -0.9, 0.9, 0.0, 2.2, -0.05, 0.10, 0.0), kit.block("step", -0.86, 0.86, 0.80, 2.1, 0.09, 0.26, 0.004), kit.block("table", -0.86, 0.86, 1.10, 2.1, 0.25, 0.44, 0.004))
    red = kit.stone("painted rib", ["#a9886a", "#b89878", "#8f6d55"], grain=0.0005, soot=0.3)
    for t in (-0.62, -0.21, 0.21, 0.62):
        line = [(math.sin(t * 2.0) * 0.80 * math.cos(a) ** 0.8, 0.30 + 1.72 * math.cos(t * 1.6) * math.cos(a) ** 0.8, 1.50 + 0.83 * math.sin(a)) for a in np.linspace(0, 1.45, 9)]
        parts += D(red, kit.rod("rib", line, 0.026, 6)) + D(red, kit.lathe("stone under a rib", [[0.012, -0.10], [0.035, -0.05], [0.05, 0]], line[0], 10))
    stone = kit.stone("stone cross", ["#a59c8c", "#b3aa9a", "#958c7c"], grain=0.0008, soot=0.5)
    parts += D(stone, kit.block("cross", -0.065, 0.065, 1.62, 1.72, 0.44, 2.10, 0.006), kit.block("arms", -0.42, 0.42, 1.62, 1.72, 1.72, 1.86, 0.006), kit.board("title", [(-0.10, 0), (0.10, 0), (0.08, 0.13), (-0.08, 0.13)], 0.02, at(0, 1.60, 1.93), 0.004))
    parts += kit.moved(figur.corpus(figur.in_one("pale figure", "#ddd6c6", "#8b8069", 0.5, 0.6), ribs=0.7), 0, 1.62, 1.02, 0, 1.10)
    iron = kit.metal("dark candlestick", "#35302b", "#443d36", "#5d544a", 0.5, 0.5)
    for s in (-1, 1):
        parts += D(iron, kit.lathe("candlestick", [[0.09, 0], [0.09, 0.015], [0.03, 0.05], [0.016, 0.09], [0.024, 0.14], [0.014, 0.20], [0.016, 0.44], [0.028, 0.47], [0.05, 0.50], [0.05, 0.515], [0.01, 0.515]], (s * 0.44, 1.42, 0.44), 16)) + D(kit.plain("candle", "#e4dfcf", 0.5), kit.rod("candle", [(s * 0.44, 1.42, 0.95), (s * 0.44, 1.42, 1.14)], 0.013, 10))
    parts += D(kit.metal("copper bowl", "#5a4032", "#76543f", "#8f6b51", 0.5, 0.5), kit.lathe("bowl", [[0.12, 0], [0.18, 0.05], [0.185, 0.10], [0.16, 0.10]], (0.0, 0.92, 0.26), 22)) + flowers(-0.14, 0.14, 0.80, 1.04, 0.35, 0.14, ("#c1121f", "#d62839"), 60, 9)
    # The walls behind, their frieze of small arches, the windows and the roof of slate.
    base = [(-hw * 0.985, 0.34), (-hw * 0.985, 2.35), (-hw * 0.45, 3.25), (hw * 0.45, 3.25), (hw * 0.985, 2.35), (hw * 0.985, 0.34)]
    parts += hipped(base, eaves - 0.10, ridge - 0.10, 0.34, 2.25, slates(tones=("#33353a", "#404349", "#292b2f")), ashlar, 0.09)
    glass = kit.plain("dark window", "#2c3033", 0.25)
    for a, b in zip(base, base[1:]):
        long, turn = math.hypot(b[0] - a[0], b[1] - a[1]), math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
        # Seen from outside, the wall runs from b to a.
        wall = lambda *p: kit.moved(list(p), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, turn + 180)
        n = max(3, round(long / 0.27))
        parts += wall(*D(white, *[kit.rod("frieze", [(-long / 2 + long * (i + 0.5) / n + 0.105 * math.cos(t), -0.006, 2.62 + 0.105 * math.sin(t)) for t in np.linspace(0, math.pi, 7)], 0.016, 5) for i in range(n)]))
        if long > 1.6:
            for x in (-0.28, 0.28):
                parts += wall(*D(white, kit.board("window edge", arch(x, 1.62, 0.155, 0.70), 0.03, at(0, -0.020), 0.0)), *D(glass, kit.board("window", arch(x, 1.65, 0.115, 0.63), 0.02, at(0, -0.026), 0.0)), *D(iron, kit.rod("bar", [(x, -0.030, 1.65), (x, -0.030, 2.26)], 0.007, 4), *[kit.rod("bar", [(x - 0.11, -0.030, z), (x + 0.11, -0.030, z)], 0.006, 4) for z in (1.80, 1.96, 2.10)]))
            parts += wall(*D(gray, kit.block("window sill", -0.50, 0.50, -0.08, 0.02, 1.55, 1.62, 0.006)))
    # The gate: two wings with round tops.
    pale = kit.metal("white iron", "#c9cccb", "#d7dad9", "#e6e8e7", 0.2, 0.5)
    for s in (-1, 1):
        cx = s * 0.36
        parts += D(pale, kit.rod("wing", [(cx - 0.345, 0.12, 0.13), (cx - 0.345, 0.12, 1.42), *[(cx - 0.345 * math.cos(a), 0.12, 1.42 + 0.33 * math.sin(a)) for a in np.linspace(0.2, math.pi - 0.2, 9)], (cx + 0.345, 0.12, 1.42), (cx + 0.345, 0.12, 0.13), (cx - 0.345, 0.12, 0.13)], 0.013, 5), kit.rod("rail", [(cx - 0.345, 0.12, 0.90), (cx + 0.345, 0.12, 0.90)], 0.011, 5))
        for i in range(5):
            x = cx - 0.345 + 0.69 * (i + 1) / 6
            parts += D(pale, kit.rod("bar", [(x, 0.12, 0.13), (x, 0.12, 1.42 + 0.33 * math.sqrt(max(0.05, 1 - ((x - cx) / 0.345) ** 2)))], 0.0075, 4))
    return parts + D(pale, kit.block("lock", -0.05, 0.05, 0.09, 0.15, 0.80, 0.92, 0.004))


@monument("wegekapelle-zum-maibach", 1.7, 7.6)
def nr38():
    """Of brick, with a steep roof on wide boards. The plaque in it names a private person, so its writing is only lines."""
    green = kit.stone("dark green room", ["#33493d", "#3d5546", "#293b32"], grain=0.0010, soot=0.5, stain="#1f2a24")
    mossy = kit.stone("mossy boards", ["#8f927a", "#a3a68d", "#777b5f"], moss="#6f8240", grain=0.002, soot=0.5, stain="#565a40")
    sill = kit.stone("stone feet", ["#98958a", "#a7a499", "#86837a"], moss="#6f7a4c", grain=0.002, soot=0.5)
    hw, eaves, ridge, w, spring, rise = 0.94, 2.02, 2.96, 0.43, 1.36, 0.66
    brick = bricks(tones=("#8b4536", "#a35a45", "#5d3430"), joint="#a39884")
    parts = chapel(hw, eaves, ridge, (w, 0.16, spring, rise), 1.25, brick, sill, green, gable="roof", bar=0.115, foot=0.20, niche=0.55, roof=tiles("pale tiles", ("#a69a80", "#b7ab90", "#8b8068")), sill=sill)
    parts += ring(w + 0.135, spring, rise + 0.15, 0.115, -0.040, 0.06, kit.stone("arch brick", ["#8b4536", "#a35a45", "#6d3a30"], grain=0.0016, soot=0.45), kit.stone("mortar", ["#a39884", "#b3a894", "#918672"], grain=0.001))
    k = (ridge - eaves) / hw
    for s in (-1, 1):
        a, b = (0, ridge), (s * 1.42, eaves - 0.48 * k)
        parts += D(mossy, kit.board("bargeboard", [(0, a[1] - 0.17), (b[0], b[1] - 0.12), (b[0] + s * 0.02, b[1] + 0.09), (0, a[1] + 0.09)], 0.035, at(0, -0.32), 0.004))
        parts += D(kit.wood("dark rafter", "#4a4438", "#6a6352", worn="#8d8675", age=0.6), kit.block("purlin", *sorted((s * 0.90, s * 1.08)), -0.31, 0.10, eaves - 0.20, eaves - 0.06, 0.004))
    # A floor of small tiles that stand on their corners.
    light, black = kit.plain("ochre tile", "#a58a5b", 0.6), kit.plain("black tile", "#2f2d2b", 0.5)
    for i in range(-5, 6):
        for j in range(-6, 7):
            x, y = (i + j) * 0.092, 0.36 + (i - j) * 0.092
            if abs(x) < w - 0.07 and 0.08 < y < 0.78:
                parts += D(light if i % 2 else black, kit.board("tile", [(0.088, 0), (0, 0.088), (-0.088, 0), (0, -0.088)], 0.006, at(x, y, 0.168) @ kit.Matrix.Rotation(math.pi / 2, 4, "X"), 0.0))
    # The relief in its pointed frame, and the plaque under it.
    front, z0 = 0.60, 1.20
    frame = kit.stone("pale frame", ["#a9a793", "#b8b6a2", "#97957f"], moss="#77805a", grain=0.001, soot=0.5)
    parts += D(frame, kit.block("shelf", -0.42, 0.42, front - 0.06, 0.95, z0 - 0.10, z0 - 0.02, 0.012), kit.board("frame", keyhole([(0.335, z0 - 0.02), *pointed(0, z0 - 0.02, 0.335, 1.62, 0.44, 10)[2:-1], (-0.335, z0 - 0.02)], pointed(0, z0 + 0.03, 0.275, 1.62, 0.37, 10)), 0.10, at(0, front), 0.004))
    parts += D(kit.stone("painted sky", ["#7f8f8b", "#93a19a", "#5f7263"], grain=0.0006, soot=0.4), kit.board("ground of the relief", pointed(0, z0 + 0.0, 0.285, 1.62, 0.38, 10), 0.02, at(0, front + 0.085), 0.0))
    wood = kit.stone("brown cross", ["#4f3527", "#5e4131", "#3e291e"], grain=0.0005)
    parts += D(wood, kit.block("small cross", -0.024, 0.024, front + 0.055, front + 0.088, z0 + 0.30, z0 + 0.72, 0.002), kit.block("small arms", -0.165, 0.165, front + 0.055, front + 0.088, z0 + 0.555, z0 + 0.60, 0.002))
    flesh = lambda n: kit.stone(n, ["#c3a083", "#cfae92", "#b08c70"], grain=0.0003, soot=0.7, stain="#6d4f3a")
    parts += kit.moved(figur.corpus(figur.in_one("small figure", "#c3a083", "#6d4f3a", 0.6, 0.6)), 0, front + 0.058, z0 + 0.385, 0, 0.27)
    lo, hi = (-0.29, -0.14, 0.0), (0.29, 0.06, 0.52)
    lump = lambda: kit.Clay(lo, hi, 0.0030)
    m = lump()
    mary = Figure(m, 0.02, 0.0, 0.0, 0.52, -6, flat=0.55, seed=5)
    mary.sit(seat=0.34, ahead=0.20, folds=2)
    mary.cloak(low=0.05, wide=0.17).head(veil=True, nod=16, tilt=-12).arm(-1, there=(-0.12, -0.085, 0.255), wide=True).arm(1, there=(0.10, -0.10, 0.20), wide=True)
    parts += kit.moved(D(kit.stone("blue cloak", ["#4b6d8c", "#5d809f", "#3a5872"], grain=0.0004, soot=0.7, stain="#26343f"), m.mesh("Mary", 1)), 0, front + 0.06, z0 + 0.03)
    c = lump()
    dead(c, (-0.165, -0.085, 0.300), (-0.02, -0.095, 0.185), (0.235, -0.08, 0.075), 0.50, (-0.075, -0.115, 0.10))
    parts += kit.moved(D(flesh("pale skin"), c.mesh("Christ", 1)), 0, front + 0.06, z0 + 0.03)
    face = kit.Clay((-0.06, -0.12, 0.38), (0.08, 0.02, 0.52), 0.0022)
    face.add(kit.egg(mary.p(-0.015, -0.050, 0.912), (0.016, 0.012, 0.022)))
    parts += kit.moved(D(flesh("face"), face.mesh("face", 1)), 0, front + 0.06, z0 + 0.03)
    earth = lump()
    earth.run([(-0.27, 0.02, 0.01), (0.27, 0.02, 0.01)], [0.045, 0.045]).press(lo, hi, lambda x, y, z: 0.014 * kit.cloud(x, y, z, 0.05, 3))
    parts += kit.moved(D(kit.stone("green earth", ["#56663f", "#66774d", "#454f33"], grain=0.0006), earth.mesh("earth", 1)), 0, front + 0.06, z0 + 0.03)
    paper, ink = kit.plain("white plaque", "#d8d6cc", 0.5), kit.plain("black writing", "#33312d", 0.6)
    parts += D(paper, kit.block("plaque", -0.215, 0.215, 0.705, 0.73, 0.42, 1.00, 0.003)) + kit.moved(lines(10, 0.36, 0, 0.945, 0.052, ink, 0.024), 0, 0.7035)
    parts += D(green, kit.block("wall under the relief", -0.44, 0.44, 0.73, 0.90, 0.16, z0, 0.0))
    return parts
