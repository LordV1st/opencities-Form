"""Small brick chapels as a kit: a front with an arch and a gable, a white niche, a roof, buttresses, columns and a gate.

Everything is in meters. A chapel stands on height 0, faces south (-y), and its front wall begins at y = 0.
"""
import math

import bmesh
import numpy as np
from mathutils import Matrix

import denkmal_kit as kit
from bildstoecke import apse, keyhole
from kleine_schaetze import at, letters
from wegekreuze import D, pointed


def faded(color, gray=0.24, dark=0.90):
    """A color of a photo as the paint needs it: the light of our pictures makes red stronger than it is."""
    rgb = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    level = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2]
    return "#" + "".join(f"{round((v + (level - v) * gray) * dark):02x}" for v in rgb)


def arch_brick(tones=("#8d4433", "#a35641", "#713629")):
    """For bricks that are built one by one."""
    return kit.stone("arch brick", [faded(t) for t in tones], grain=0.0016, soot=0.4)


def bricks(name="brick", tones=("#8a4030", "#a0523d", "#6f3328"), joint="#b9ab96", on_map=None, **more):
    tones = [faded(t) for t in tones]
    return kit.masonry(name, tones, joint, on_map=f"brick {on_map or tones[0]}", **more)


def tiles(name="tiles", tones=("#8f4b34", "#a65d42", "#74402f")):
    return kit.masonry(name, tones, "#3b2a22", (0.19, 0.17), 0.014, 0.012, "#4c4a35", 0.6, on_map=f"tiles {tones[0]}")


def slates(name="slates", tones=("#474b51", "#5a5f66", "#393c41")):
    return kit.masonry(name, tones, "#1f2124", (0.20, 0.14), 0.009, 0.007, "#4a4c42", 0.5, on_map=f"slate {tones[0]}")


def ends(w, rise):
    """The middle and the radius of the right half of an arch with half the width `w`."""
    r = (w * w + rise * rise) / (2 * w)
    return w - r, r


def height_at(x, w, spring, rise):
    m, r = ends(w, rise)
    return spring + math.sqrt(max(0.0, r * r - (abs(x) - m) ** 2))


def ring(w, spring, rise, out, y, thick, look, joint, brick=0.078, key=0.0):
    """Bricks that stand around an arch, one by one, over a ring of mortar. `key` leaves room for a keystone, half as wide as this."""
    m, r = ends(w, rise)
    top = math.acos(max(-1, min(1, -m / r)))
    inner, outer = pointed(0, spring, w, spring, rise, 16)[1:-1], []
    parts = []
    for x, z in inner:
        s = 1 if x >= 0 else -1
        a = math.atan2(z - spring, abs(x) - m)
        # The outer line keeps its distance, and both halves meet in the middle.
        px, pz = m + (r + out) * math.cos(a), spring + (r + out) * math.sin(a)
        outer.append((s * max(0.0, px), pz))
    peak = spring + math.sqrt(max(0, (r + out) ** 2 - m * m))
    outer[len(outer) // 2] = (0, peak)
    parts += D(joint, kit.board("mortar", [*outer, *inner[::-1]], thick - 0.008, at(0, y + 0.008), 0.0))
    n = max(3, round(top * (r + out / 2) / brick))
    for s in (-1, 1):
        for i in range(n):
            a0, a1 = top * i / n + 0.006 / r, top * (i + 1) / n - 0.006 / r
            p = [(m + q * math.cos(a), spring + q * math.sin(a)) for q, a in ((r, a0), (r + out, a0), (r + out, a1), (r, a1))]
            # At the peak a brick is cut where the other half begins.
            if min(x for x, _ in p) < key:
                p = [(max(x, key + 0.003), z) for x, z in p]
                if max(x for x, _ in p) - (key + 0.003) < 0.012:
                    continue
            parts += D(look, kit.board("voussoir", [(s * x, z) for x, z in p], thick, at(0, y), 0.0))
    return parts


def slope(shape_from, shape_to, wide, thick, y0, y1, look, name="coping", lift=0.0):
    """A long flat stone along the slope of a gable, from the point `shape_from` = (x, z) up to `shape_to`."""
    (xa, za), (xb, zb) = shape_from, shape_to
    long, a = math.hypot(xb - xa, zb - za), math.atan2(zb - za, xb - xa)
    m = Matrix.Translation((xa, y0, za)) @ Matrix.Rotation(-a, 4, "Y")
    up = 1 if xb > xa else -1
    return D(look, kit.board(name, [(0, up * lift), (long, up * lift), (long, up * (lift + thick)), (0, up * (lift + thick))], y1 - y0, m, 0.004))


def saddle(hw, eaves, ridge, y0, y1, look, out=0.10, thick=0.06):
    """Two slopes of a roof from y0 back to y1, `out` meters past the walls."""
    parts, k = [], (ridge - eaves) / hw
    for s in (-1, 1):
        a, b = (0, ridge), (s * (hw + out), eaves - k * out)
        parts += D(look, kit.board("roof", [a, b, (b[0], b[1] + thick * 1.3), (0, ridge + thick * 1.3)], y1 - y0, at(0, y0), 0.0))
    return parts


def hipped(base, eaves, ridge, y0, y1, look, wall, out=0.10, low=0.0):
    """The back of a chapel with many corners, and its roof that leans to one spot. `base` goes from the front at the left around to the front at the right: [(x, y), ...]."""
    parts = []
    bm = bmesh.new()
    foot, top = [bm.verts.new((x, y, low)) for x, y in base], [bm.verts.new((x, y, eaves)) for x, y in base]
    for i in range(len(base) - 1):
        bm.faces.new((foot[i], foot[i + 1], top[i + 1], top[i]))
    parts += D(wall, kit.link("wall behind", bm))
    grow = lambda x, y: (x + math.copysign(out, x) * (abs(x) > 0.01), y + (out if y > y1 else 0))
    drop = out * (ridge - eaves) / max(abs(x) for x, _ in base)
    bm = bmesh.new()
    edge = [bm.verts.new((*grow(x, y), eaves - drop + 0.05)) for x, y in base]
    front, back = bm.verts.new((0, y0, ridge)), bm.verts.new((0, y1, ridge))
    under = [bm.verts.new((v.co.x, v.co.y, v.co.z - 0.06)) for v in edge]
    n = len(edge)
    bm.faces.new((edge[0], edge[1], back, front))
    for i in range(1, n - 2):
        bm.faces.new((edge[i], edge[i + 1], back))
    bm.faces.new((edge[n - 2], edge[n - 1], front, back))
    for i in range(n - 1):
        bm.faces.new((edge[i], under[i], under[i + 1], edge[i + 1]))
    bm.faces.new(under[::-1])
    parts += D(look, kit.link("hipped roof", bm))
    return parts


def buttress(hw, steps, y0, y1, look, stone, foot=None):
    """Two-step piers on both sides. `steps` are [(how far out, how high), ...] from the lowest one up, and each ends in a sloping stone."""
    parts = []
    for s in (-1, 1):
        low = 0.0
        for i, (out, high) in enumerate(steps):
            rest = steps[i + 1][0] if i + 1 < len(steps) else 0.0
            a, b = sorted((s * hw, s * (hw + out)))
            parts += D(look, kit.block("buttress", a, b, y0, y1, low, high, 0.0))
            cap = [(hw + rest - 0.01, high), (hw + out + 0.035, high), (hw + out + 0.035, high + 0.045), (hw + rest - 0.01, high + 0.05 + (out - rest) * 1.35)]
            parts += D(stone, kit.board("buttress cap", [(s * x, z) for x, z in cap], y1 - y0 + 0.05, at(0, y0 - 0.025), 0.005))
            low = high
        if foot:
            a, b = sorted((s * hw, s * (hw + steps[0][0] + 0.03)))
            parts += D(stone, kit.block("buttress foot", a, b, y0 - 0.03, y1 + 0.03, -0.12, foot, 0.006))
    return parts


def column(x, y, z0, z1, r, look, leaves=True):
    """A round column with a base and a capital of curled leaves."""
    parts = kit.moved(D(look, kit.stack("column foot", [(r * 1.75, r * 1.75, z0), (r * 1.75, r * 1.75, z0 + 0.14), (r * 1.55, r * 1.55, z0 + 0.17)], 0.006)), x, y)
    a, b = z0 + 0.17, z1 - 0.07
    parts += D(look, kit.lathe("column", [[r * 1.55, a], [r * 1.6, a + 0.03], [r * 1.3, a + 0.05], [r * 1.35, a + 0.08], [r * 1.05, a + 0.11], [r, a + 0.13], [r * 0.96, b - 0.25], [r * 1.12, b - 0.24], [r * 1.12, b - 0.215], [r * 0.95, b - 0.20], [r * 1.05, b - 0.09], [r * 1.45, b]], (x, y, 0), 28))
    parts += kit.moved(D(look, kit.stack("capital plate", [(r * 1.5, r * 1.5, b), (r * 1.75, r * 1.75, b + 0.025), (r * 1.75, r * 1.75, z1)], 0.004)), x, y)
    if leaves:
        c = kit.Clay((x - r * 2, y - r * 2, b - 0.22), (x + r * 2, y + r * 2, b + 0.02), 0.005)
        for i in range(8):
            t = 2 * math.pi * (i + 0.5) / 8
            q = lambda f, z: (x + math.cos(t) * r * f, y + math.sin(t) * r * f, z)
            c.run([q(1.0, b - 0.20), q(1.12, b - 0.12), q(1.45, b - 0.035), q(1.70, b - 0.03), q(1.62, b - 0.065)], [r * 0.32, r * 0.30, r * 0.25, r * 0.20, r * 0.14], 0.01)
        c.add(kit.limb((x, y, b - 0.21), (x, y, b - 0.01), r * 0.95, r * 1.1), 0.01)
        parts += D(look, c.mesh("leaves of the capital", 1))
    return parts


def gate(w, z0, spring, rise, y, look, bars=11, circles=None, scrolls=True, frame=0.014, thin=0.0065):
    """An iron gate that fills a pointed arch: a frame, twisted bars, a row of circles at the height `circles`, and scrolls along its edge."""
    line = pointed(0, z0, w, spring, rise, 10)
    parts = D(look, kit.rod("gate frame", [(x, y, z) for x, z in [*line, line[0]]], frame, 5))
    xs = [-w + 2 * w * (i + 1) / (bars + 1) for i in range(bars)]
    parts += D(look, *[kit.rod("bar", [(x, y, z0), (x, y, height_at(x, w, spring, rise) - 0.01)], thin, 4) for x in xs])
    parts += D(look, kit.rod("rail", [(-w, y, z0 + 0.10), (w, y, z0 + 0.10)], thin * 1.4, 4))
    wheel = lambda cx, cz, r, n=10: kit.rod("ring", [(cx + r * math.cos(2 * math.pi * i / n), y - 0.006, cz + r * math.sin(2 * math.pi * i / n)) for i in range(n + 1)], thin, 4)
    if circles:
        gap = xs[1] - xs[0]
        parts += D(look, *[wheel(x, circles + (gap * 0.5 if i % 2 else 0), gap * 0.72) for i, x in enumerate(xs) if i % 2 == 0 or i % 4 == 1])
    if scrolls:
        m, r = ends(w, rise)
        for s in (-1, 1):
            for a in (0.18, 0.50, 0.82):
                q = r - 0.055
                parts += D(look, wheel(s * (m + q * math.cos(a)), spring + q * math.sin(a), 0.036, 8))
    parts += D(look, kit.block("lock", w - 0.10, w - 0.01, y - 0.02, y + 0.02, z0 + (spring - z0) * 0.55, z0 + (spring - z0) * 0.55 + 0.13, 0.004), *[kit.rod("hinge", [(-w - 0.03, y - 0.012, z), (-w + 0.20, y - 0.012, z), (-w + 0.235, y - 0.012, z + 0.03)], thin * 1.6, 4) for z in (z0 + 0.22, z0 + (spring - z0) * 0.95)])
    return parts


def grille(w, z0, high, y, look, bars=13, tips=True, row=True):
    """A low iron fence between two walls, with tips like spears."""
    parts = D(look, *[kit.rod("rail", [(-w, y, z), (w, y, z)], 0.010, 5) for z in (z0 + 0.09, z0 + high * 0.82, *((z0 + high * 0.70,) if row else ()))])
    for i in range(bars):
        x = -w + 2 * w * (i + 0.5) / bars
        top = z0 + high
        parts += D(look, kit.rod("bar", [(x, y, z0), (x, y, top - 0.075), (x, y, top - 0.055), (x, y, top)] if tips else [(x, y, z0), (x, y, top)], [0.0075, 0.0075, 0.017, 0.001] if tips else 0.0075, 4))
    return parts


def chapel(hw, eaves, ridge, arch, deep=1.5, wall=None, stone=None, white=None, gable="coped", steps=4, coping=0.07, thick=0.34, niche=None, table=None, table_look=None, table_top=None, bar=0.23, key=None, key_look=None, foot=0.14, roof=None, base=None, piers=None, columns=None, sill=None, kneelers=False, front_step=None, narrow=None):
    """The whole chapel without its figures.

    `arch` is (half the width, floor, where the curve begins, its rise). `gable` is "coped" (a slope with stones on it), "steps" or "roof" (the roof reaches over it).
    `niche` is how deep the white room is, and `table` how high its shelf stands over the ground. `base` gives the corners of a back with many sides, and `columns` the half width at which two columns stand.
    """
    w, z0, spring, rise = arch
    joint = kit.stone("mortar", ["#b5a893", "#c4b8a4", "#a29580"], grain=0.001, soot=0.4)
    wall, stone, white = wall or bricks(), stone or kit.stone("pale stone", ["#b0aa9b", "#c0baac", "#9b9586"], moss="#72754f", grain=0.0016, soot=0.55, stain="#57544a"), white or kit.stone("white lime", ["#dedfdd", "#d3d5d4", "#e9eae8"], grain=0.0008, soot=0.25, stain="#a9aaa2")
    if gable == "steps":
        # From the eaves up to the top piece, in even steps.
        side, half = [(hw, 0.0), (hw, eaves)], hw * 0.17
        for i in range(steps):
            x = hw - (hw - half) * (i + 1) / steps
            z = eaves + (ridge - eaves) * (i + 1) / steps
            side += [(x, side[-1][1]), (x, z)]
        outline = [*side, *[(-x, z) for x, z in side[::-1]]]
    else:
        outline = [(hw, 0.0), (hw, eaves), (0, ridge), (-hw, eaves), (-hw, 0.0)]
    parts = D(wall, kit.board("front", keyhole(outline, pointed(0, z0, w, spring, rise, 14)), thick, at(0, 0), 0.0))
    # The white reveal of the arch, and the room behind it.
    room = niche or deep - 0.25
    reveal = pointed(0, z0, w + 0.001, spring, rise, 14)
    bm, rows = bmesh.new(), []
    for y in (0.02 if narrow is None else narrow, thick + 0.01):
        rows.append([bm.verts.new((x, y, z)) for x, z in reveal])
    for i in range(len(reveal) - 1):
        bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
    parts += D(white, kit.link("reveal", bm))
    parts += [apse(w, z0, spring, rise, room, white, thick)]
    parts += D(stone if sill is None else sill, kit.block("floor", -w, w, 0.0, thick + room, z0 - 0.10, z0 + 0.002, 0.0))
    if table:
        front = 0.16 if table_look is not None else 0.20
        parts += D(table_look or wall, kit.block("shelf", -w * 0.998, w * 0.998, front, thick + room * 0.8, z0, table - 0.05, 0.0))
        parts += D(table_top or stone, kit.block("shelf top", -w * 0.998, w * 0.998, front - 0.02, thick + room * 0.9, table - 0.055, table, 0.004))
    parts += ring(w, spring, rise, bar, -0.014, 0.05, arch_brick(), joint, key=0.075 if key else 0.0)
    if key:
        m, r = ends(w, rise)
        top = spring + math.sqrt(max(0, (r + bar) ** 2 - m * m))
        low = spring + rise
        parts += D(key_look or stone, kit.board("keystone", [(-0.062, low - 0.02), (0.062, low - 0.02), (0.115, top + 0.04), (-0.115, top + 0.04)], 0.07, at(0, -0.04), 0.004))
        parts += letters(key, 0, -0.0415, low + (top - low) * 0.32, 0.075, kit.plain("numeral", "#6e675a", 0.8), 0.004)
    # Stones on the gable, or a roof that covers it.
    back = deep + thick
    if gable == "coped":
        k = (ridge - eaves) / hw
        for s in (-1, 1):
            parts += slope((s * (hw + 0.05), eaves - 0.05 * k), (0, ridge), 0, coping, -0.05, thick + 0.03, stone)
            if kneelers:
                a, b = sorted((s * (hw - 0.13), s * (hw + 0.10)))
                parts += D(stone, kit.block("kneeler", a, b, -0.06, thick + 0.03, eaves - 0.24, eaves + 0.05, 0.012))
    elif gable == "steps":
        flat = [(x0, x1, z) for (x0, z), (x1, z1) in zip(side[1:], side[2:]) if abs(z - z1) < 1e-6]
        for x0, x1, z in flat:
            for s in (-1, 1):
                a, b = sorted((s * (x1 - 0.0), s * (x0 + 0.03)))
                parts += D(stone, kit.block("step stone", a, b, -0.035, thick + 0.03, z, z + coping, 0.006))
        parts += D(stone, kit.block("top stone", -half - 0.03, half + 0.03, -0.035, thick + 0.03, ridge, ridge + coping, 0.006))
    low, high = (eaves - 0.06, ridge - 0.16) if gable != "roof" else (eaves, ridge)
    if gable == "steps":
        low, high = eaves - 0.10, ridge - (ridge - eaves) * 0.28
    if base:
        parts += hipped([(-hw * 0.985, thick), *base, (hw * 0.985, thick)], low, high, thick, base[len(base) // 2][1] * 0.45 + thick * 0.55, roof or slates(), wall)
    else:
        parts += D(wall, *[kit.block("side wall", *sorted((s * (hw - 0.20), s * (hw - 0.004))), thick, back, -0.10, low + 0.02, 0.0) for s in (-1, 1)])
        parts += D(wall, kit.board("back wall", [(hw - 0.005, -0.10), (hw - 0.005, low), (0, high), (-hw + 0.005, low), (-hw + 0.005, -0.10)], 0.20, at(0, back - 0.20), 0.0))
        parts += saddle(hw, low, high, thick * 0.5 if gable != "roof" else -0.28, back + 0.10, roof or tiles(), 0.10 if gable != "roof" else 0.26)
    if foot:
        for s in (-1, 1):
            a, b = sorted((s * (w + 0.002), s * (hw + 0.03)))
            parts += D(stone, kit.block("foot stone", a, b, -0.03, thick * 0.6, -0.12, foot, 0.008))
    if piers:
        parts += buttress(hw, piers, 0.06, 0.40, wall, stone, foot)
    if columns:
        x, y, a, b, r = columns
        for s in (-1, 1):
            parts += column(s * x, y, a, b, r, kit.stone("column stone", ["#c4c2ba", "#d2d0c9", "#b2b0a7"], grain=0.0012, soot=0.45, stain="#716e62"))
    if front_step:
        for i, (half, y, high) in enumerate(front_step):
            parts += D(stone, kit.block("step", -half, half, y, 0.05, -0.10, high, 0.010))
    return parts


def iron_cross(z, high, arm, look, y=0.15, scrolls=True):
    """A thin iron cross on top of a gable."""
    parts = D(look, kit.rod("cross", [(0, y, z), (0, y, z + high)], 0.014, 6), kit.rod("cross", [(-arm, y, z + high * 0.66), (arm, y, z + high * 0.66)], 0.013, 6))
    parts += D(look, *[kit.lathe("tip", [[0.004, -0.022], [0.022, 0], [0.004, 0.022]], (x, y, h), 8) for x, h in ((-arm, z + high * 0.66), (arm, z + high * 0.66), (0, z + high))])
    if scrolls:
        for s in (-1, 1):
            parts += D(look, kit.rod("scroll", [(s * (0.02 + 0.055 * (1 - math.cos(a)) * (1 - a / 12)), y, z + 0.02 + 0.060 * math.sin(a) + 0.045) for a in np.linspace(0, 5.2, 12)], 0.007, 4))
    return parts


def stone_cross(z, high, arm, look, y=0.17, wide=0.05):
    return D(look, kit.block("cross foot", -wide * 1.5, wide * 1.5, y - wide * 1.4, y + wide * 1.4, z, z + 0.07, 0.006), kit.block("cross", -wide, wide, y - wide * 0.8, y + wide * 0.8, z + 0.06, z + high, 0.006), kit.block("cross arms", -arm, arm, y - wide * 0.8, y + wide * 0.8, z + high * 0.60, z + high * 0.60 + wide * 1.9, 0.006))
