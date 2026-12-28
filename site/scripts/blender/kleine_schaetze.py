"""Small listed monuments of Oelde and its villages, each a function that gives back its pieces. The number is that of the town's list.

Shapes and proportions come from openly licensed photos on Wikimedia Commons, and each function names them. No source gives sizes, so they are estimated from what stands beside a monument.
Names of private people on the stones are only hinted at as lines.
"""
import math

import numpy as np
from mathutils import Matrix, Vector

import denkmal_figur as figur
import denkmal_kit as kit
from bauen import monument

at = lambda x=0.0, y=0.0, z=0.0: Matrix.Translation((x, y, z))

STROKES = {
    "H": [[(0, 0), (0, 1)], [(0.6, 0), (0.6, 1)], [(0, 0.5), (0.6, 0.5)]], "E": [[(0.55, 1), (0, 1), (0, 0), (0.55, 0)], [(0, 0.52), (0.45, 0.52)]], "D": [[(0, 0), (0, 1)], [(0, 1), (0.42, 0.9), (0.6, 0.5), (0.42, 0.1), (0, 0)]],
    "W": [[(0, 1), (0.18, 0)], [(0.18, 0), (0.35, 0.8)], [(0.35, 0.8), (0.52, 0)], [(0.52, 0), (0.7, 1)]], "L": [[(0, 1), (0, 0), (0.5, 0)]], "S": [[(0.55, 0.88), (0.3, 1), (0.03, 0.8), (0.3, 0.52), (0.57, 0.25), (0.3, 0), (0, 0.12)]], "C": [[(0.6, 0.85), (0.3, 1), (0, 0.5), (0.3, 0), (0.6, 0.15)]],
    "G": [[(0.6, 0.85), (0.3, 1), (0, 0.5), (0.3, 0), (0.6, 0.15), (0.6, 0.45), (0.35, 0.45)]], "T": [[(0.3, 0), (0.3, 1)], [(0, 1), (0.6, 1)]], "B": [[(0, 0), (0, 1)], [(0, 1), (0.45, 0.95), (0.45, 0.58), (0, 0.52)], [(0, 0.52), (0.58, 0.45), (0.55, 0.05), (0, 0)]],
    "M": [[(0, 0), (0, 1)], [(0, 1), (0.33, 0.35)], [(0.33, 0.35), (0.66, 1)], [(0.66, 1), (0.66, 0)]], "V": [[(0, 1), (0.3, 0)], [(0.3, 0), (0.6, 1)]], "X": [[(0, 0), (0.6, 1)], [(0, 1), (0.6, 0)]], "A": [[(0, 0), (0.3, 1)], [(0.3, 1), (0.6, 0)], [(0.12, 0.38), (0.48, 0.38)]], "O": [[(0.3, 1), (0, 0.5), (0.3, 0), (0.6, 0.5), (0.3, 1)]], "U": [[(0, 1), (0, 0.3), (0.3, 0), (0.6, 0.3), (0.6, 1)]], "Z": [[(0, 1), (0.6, 1)], [(0.6, 1), (0, 0)], [(0, 0), (0.6, 0)]], "K": [[(0, 0), (0, 1)], [(0.55, 1), (0, 0.45)], [(0.18, 0.6), (0.6, 0)]], "F": [[(0, 0), (0, 1)], [(0, 1), (0.55, 1)], [(0, 0.52), (0.45, 0.52)]], "P": [[(0, 0), (0, 1)], [(0, 1), (0.5, 0.95), (0.5, 0.5), (0, 0.45)]],
    "0": [[(0.3, 1), (0, 0.5), (0.3, 0), (0.6, 0.5), (0.3, 1)]], "1": [[(0.3, 0), (0.3, 1)], [(0.3, 1), (0.12, 0.8)]], "7": [[(0, 1), (0.6, 1)], [(0.6, 1), (0.2, 0)]], "3": [[(0.02, 0.9), (0.3, 1), (0.52, 0.76), (0.25, 0.53), (0.58, 0.26), (0.3, 0), (0, 0.1)]], "8": [[(0.3, 0.53), (0.05, 0.77), (0.3, 1), (0.55, 0.77), (0.3, 0.53), (0, 0.25), (0.3, 0), (0.6, 0.25), (0.3, 0.53)]], "6": [[(0.52, 0.95), (0.1, 0.55), (0.05, 0.2), (0.3, 0), (0.58, 0.25), (0.3, 0.5), (0.07, 0.3)]], "9": [[(0.08, 0.05), (0.5, 0.45), (0.55, 0.8), (0.3, 1), (0.02, 0.75), (0.3, 0.5), (0.53, 0.7)]], "4": [[(0.45, 0), (0.45, 1)], [(0.45, 1), (0, 0.3)], [(0, 0.3), (0.62, 0.3)]],
    "I": [[(0.3, 0), (0.3, 1)]], "N": [[(0, 0), (0, 1)], [(0, 1), (0.62, 0)], [(0.62, 0), (0.62, 1)]],
    "R": [[(0, 0), (0, 1)], [(0, 1), (0.4, 0.96), (0.56, 0.76), (0.4, 0.55), (0, 0.52)], [(0.25, 0.52), (0.6, 0)]], "J": [[(0.45, 1), (0.45, 0.2), (0.2, 0), (0, 0.15)]],
}


def letters(word, x, y, z, high, look, thick=0.0016):
    """A short word from strokes, centered on `x`, with its foot at `z`."""
    parts, wide = [], high * 0.86
    for i, c in enumerate(word):
        for line in STROKES.get(c, []):
            u = x + (i - len(word) / 2) * wide + 0.1 * high
            parts.append(kit.dress(kit.rod("letter", [(u + a * high, y, z + b * high) for a, b in line], thick, 6, 5 if len(line) > 3 else 1), look))
    return parts


def lines(rows, wide, y, top, step, look, high=0.018):
    """Rows of writing that nobody can read: names of private people stay out of the map."""
    parts, rng = [], np.random.default_rng(3)
    for i in range(rows):
        x, end = -wide / 2 * (0.75 + 0.25 * rng.random()), wide / 2 * (0.75 + 0.25 * rng.random())
        while x < end - 0.02:
            w = min(end - x, high * (1.2 + 3 * rng.random()))
            parts.append(kit.dress(kit.block("line", x, x + w, y, y + 0.002, top - i * step - high, top - i * step, 0.0005), look))
            x += w + high * 0.8
    return parts


# ---- No. 20: wooden cross at Bergelerweg ----

def trefoil(cx, cz, turn, half, r=0.082, off=0.066, n=30):
    """The end of an arm: three round lobes. Its points run against the clock from one side of the arm to the other."""
    lobes = [(off * math.cos(a), off * math.sin(a)) for a in (-math.pi / 2, 0, math.pi / 2)]
    out, first = [], math.atan2(-half, -math.sqrt(r * r - (half - off) ** 2))
    for i in range(n + 1):
        a = first * (1 - 2 * i / n)
        u = (math.cos(a), math.sin(a))
        reach = max(d + math.sqrt(max(0, r * r - (x * x + y * y) + d * d)) for x, y in lobes for d in [x * u[0] + y * u[1]])
        x, y = u[0] * reach, u[1] * reach
        out.append((cx + x * math.cos(turn) - y * math.sin(turn), cz + x * math.sin(turn) + y * math.cos(turn)))
    return out


def gable_roof(top, out, eave, deep, dark, sheet, back=0.045, board=0.09, waves=0, edge=None):
    """A plain roof of two sloping boards under sheet metal, open at both ends, with a board along its edges: straight, or with so many round lobes in `waves`."""
    parts, a = [], math.atan2(top - eave, out)
    long, lean = math.hypot(top - eave, out), math.tan(a)
    for s in (-1, 1):
        x, z = Vector((s * math.cos(a), 0, -math.sin(a))), Vector((s * math.sin(a), 0, math.cos(a)))
        m = Matrix((x, Vector((0, 1, 0)), z)).transposed().to_4x4()
        m.translation = Vector((0, back, top))
        cut = lambda lo, hi, far: [(-hi * lean, hi), (far, hi), (far, lo), (-lo * lean, lo)]
        parts.append(kit.dress(kit.board("sheet", cut(-0.012, 0.0, long), deep, m @ at(0, -deep / 2)), sheet))
        parts.append(kit.dress(kit.board("roof", cut(-0.034, -0.012, long - 0.01), deep - 0.03, m @ at(0, -deep / 2 + 0.015)), dark))
        for y in (-deep / 2, deep / 2 - 0.022):
            outline = cut(-board, -0.012, long - 0.004)
            if waves:
                n = waves * 8
                low = [(board * lean + (long - 0.004 - board * lean) * i / n, -board + 0.55 * board * abs(math.cos(math.pi * waves * i / n)) ** 1.6) for i in range(n + 1)]
                outline = [outline[0], outline[1], *low[::-1]]
            parts.append(kit.dress(kit.board("edge", outline, 0.022, m @ at(0, y)), edge or (sheet if board < 0.07 else dark)))
    return parts


@monument("wegekreuz-ennigerloher-strasse")
def nr20():
    """After photos by Ath (CC0)."""
    dark = kit.wood("red-brown wood", "#33191a", "#4a2624", worn="#6b4a42", age=0.18, rough=0.5)
    sheet = kit.metal("dark sheet", "#3b4047", "#4a5057", "#5a6067", 0.5, 0.5)
    p, h, top = 0.085, 0.085, 3.10
    beam, arm = 2.27, 0.56
    right = trefoil(arm, beam, 0, h)
    up = trefoil(0, 2.86, math.pi / 2, p)
    left = trefoil(-arm, beam, math.pi, h)
    upright = [(p, 0.0), *up, (-p, 0.0)]
    parts = [kit.dress(kit.board("post", [(z, -x) for x, z in upright], 0.14, Matrix.Rotation(-math.pi / 2, 4, "Y"), 0.006), dark)]
    parts.append(kit.dress(kit.board("beam", [*right, *left], 0.142, at(0, -0.001, 0), 0.006), dark))
    parts += [kit.dress(kit.block("post top", -0.05, 0.05, 0.02, 0.12, 2.9, top - 0.05, 0.002), dark)]
    parts += gable_roof(top, 0.98, 2.09, 0.56, dark, sheet, 0.05, 0.06)
    christ = figur.corpus(figur.in_one("white figure", "#e9ebe8", "#8d9088", 0.45, 0.45), ribs=0.4)
    parts += kit.moved(christ, 0, 0, 1.17, 0, 1.42)
    white = kit.plain("white board", "#dfe2de", 0.5)
    parts.append(kit.dress(kit.board("sign", [(-0.055, 0.13), (-0.045, 0.02), (-0.028, -0.10), (0.0, -0.045), (0.028, -0.10), (0.045, 0.02), (0.055, 0.13), (0.035, 0.150), (0, 0.142), (-0.035, 0.150)], 0.012, at(0, -0.013, 2.47)), white))
    parts += letters("INRI", 0, -0.0145, 2.53, 0.034, kit.plain("black", "#23262a", 0.5), 0.0022)
    zinc = kit.metal("zinc", "#8d9294", "#a2a7a8", "#b5b9b9", 0.45, 0.6)
    for s in (-1, 1):
        parts.append(kit.dress(kit.block("foot iron", s * 0.088 - 0.003, s * 0.088 + 0.003, 0.03, 0.11, -0.02, 0.46, 0.001), zinc))
        for z in (0.14, 0.36):
            parts.append(kit.dress(kit.rod("bolt", [(s * 0.088, 0.07, z), (s * 0.101, 0.07, z)], 0.012, 6), zinc))
    return parts


# ---- What stands in front of a cross ----

def flowers(x0, x1, y0, y1, z, high, colors, n=60, seed=1):
    """Leaves and blossoms in a bed, as tufts of small balls."""
    rng, parts = np.random.default_rng(seed), []
    c = kit.Clay((x0 - 0.04, y0 - 0.04, z - 0.03), (x1 + 0.04, y1 + 0.04, z + high * 1.5), 0.006)
    for _ in range(n):
        x, y, h, r = rng.uniform(x0, x1), rng.uniform(y0, y1), high * rng.uniform(0.35, 1), rng.uniform(0.016, 0.030)
        c.add(kit.egg((x, y, z + h * 0.6), (r, r, r * 0.8)), 0.006)
    c.press((x0 - 0.04, y0 - 0.04, z - 0.03), (x1 + 0.04, y1 + 0.04, z + high * 1.5), lambda a, b, d: 0.010 * kit.cloud(a, b, d, 0.018, 4))
    parts.append(kit.dress(c.mesh("leaves", 0), kit.stone("leaves", ["#3f5a2a", "#5a7a38", "#2d4420"], grain=0.001, soot=0.4, stain="#1c2a14")))
    for i, color in enumerate(colors):
        c = kit.Clay((x0 - 0.05, y0 - 0.05, z), (x1 + 0.05, y1 + 0.05, z + high * 1.6), 0.005)
        for _ in range(n // 3):
            x, y, h = rng.uniform(x0, x1), rng.uniform(y0, y1), high * rng.uniform(0.75, 1.1)
            c.add(kit.egg((x, y, z + h), (0.017, 0.017, 0.012)))
        c.press((x0 - 0.05, y0 - 0.05, z), (x1 + 0.05, y1 + 0.05, z + high * 1.6), lambda a, b, d: 0.007 * kit.cloud(a, b, d, 0.010, 7 + i))
        parts.append(kit.dress(c.mesh("blossoms", 0), kit.plain(f"blossoms {i}", color, 0.7)))
    return parts


def trough(x, y, colors=("#c9d0ee", "#8d7bd0")):
    """A white flower box on two clay pots."""
    white, clay = kit.stone("white box", ["#dcdcd6", "#c9c9c1", "#e9e9e4"], grain=0.0008, soot=0.4), kit.stone("clay", ["#a35f3f", "#b87452", "#8b4d33"], grain=0.001, soot=0.4)
    parts = [kit.dress(kit.lathe("pot", [[0.075, 0], [0.095, 0.13], [0.105, 0.13], [0.105, 0.17]], (x + d, y, 0), 28), clay) for d in (-0.28, 0.28)]
    parts.append(kit.dress(kit.stack("box", [(0.42, 0.085, 0.17), (0.45, 0.105, 0.34), (0.465, 0.115, 0.345), (0.465, 0.115, 0.375)], 0.004), white))
    kit.moved(parts[-1], x, y)
    return parts + flowers(x - 0.42, x + 0.42, y - 0.09, y + 0.09, 0.35, 0.16, colors, 70)


def lantern(x, y, z=0.0, size=1.0, glass="#a33a2c"):
    """A small grave light with a lid."""
    brass, red = kit.metal("lantern", "#6d5a35", "#8a7343", "#a58d57", 0.4, 0.8), kit.plain("red glass", glass, 0.25)
    parts = [kit.dress(kit.lathe("foot", [[0.055, 0], [0.055, 0.012], [0.040, 0.03]], (0, 0, 0), 24), brass), kit.dress(kit.lathe("glass", [[0.040, 0.03], [0.046, 0.05], [0.046, 0.15], [0.040, 0.16]], (0, 0, 0), 24), red)]
    parts += [kit.dress(kit.rod("bar", [(0.049 * math.cos(a), 0.049 * math.sin(a), 0.02), (0.049 * math.cos(a), 0.049 * math.sin(a), 0.165)], 0.004, 6), brass) for a in (0.8, 2.37, 3.94, 5.51)]
    parts.append(kit.dress(kit.lathe("lid", [[0.058, 0.16], [0.055, 0.17], [0.030, 0.205], [0.012, 0.215], [0.010, 0.235], [0.002, 0.24]], (0, 0, 0), 24), brass))
    return kit.moved(parts, x, y, z, 0, size)


# ---- No. 22: stone cross of 1885 ----

def chamfered(name, x0, x1, half_y, z0, z1, cut=0.03, tips=()):
    """A stone bar with cut-off edges. `tips` may hold "left", "right" and "top" for ends that run to a blunt point."""
    along = (x1 - x0) > (z1 - z0)
    long, wide = ((x1 - x0), (z1 - z0) / 2) if along else ((z1 - z0), (x1 - x0) / 2)
    ring = lambda w, d, c: [(-w + c, -d), (w - c, -d), (w, -d + c), (w, d - c), (w - c, d), (-w + c, d), (-w, d - c), (-w, -d + c)]
    ends = [("left" if along else "foot") in tips, ("right" if along else "top") in tips]
    spots = [(0, 0.55 if ends[0] else 1), *([(wide * 0.75, 1)] if ends[0] else []), *([(long - wide * 0.75, 1)] if ends[1] else []), (long, 0.55 if ends[1] else 1)]
    import bmesh
    bm, rings = bmesh.new(), []
    for s, k in spots:
        pts = ring(wide * k, half_y * (0.75 + 0.25 * k), cut * k)
        rings.append([bm.verts.new((x0 + s, d, (z0 + z1) / 2 + w) if along else ((x0 + x1) / 2 + w, d, z0 + s)) for w, d in pts])
    for a, b in zip(rings, rings[1:]):
        for j in range(8):
            bm.faces.new((a[j], a[(j + 1) % 8], b[(j + 1) % 8], b[j]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return kit.link(name, bm, 0.004)


@monument("wegekreuz-gresshoffweg")
def nr22():
    """After photos by Ath (CC0). The year 1885 is on its side, with a name that stays out."""
    red = kit.stone("red sandstone", ["#7a564b", "#8f6a5c", "#5f4540"], moss="#6b6a45", lichen=None, grain=0.0022, stain="#3a2c29", soot=0.55)
    gray = kit.stone("rough foot", ["#7b776a", "#8f8a7b", "#5c594f"], moss="#5d6b38", grain=0.004)
    parts = [kit.dress(kit.stack("foot", [(0.60, 0.52, -0.10), (0.60, 0.52, 0.05), (0.575, 0.495, 0.075)], 0.012), gray)]
    parts.append(kit.dress(kit.stack("base", [(0.47, 0.41, 0.07), (0.47, 0.41, 0.25), (0.455, 0.395, 0.275), (0.42, 0.36, 0.32), (0.40, 0.34, 0.35), (0.40, 0.34, 0.96), (0.415, 0.355, 0.975), (0.415, 0.355, 1.0), (0.50, 0.44, 1.05), (0.50, 0.44, 1.105), (0.145, 0.125, 1.27)], 0.004), red))
    # A panel that lies a little deeper on every side, seen as its frame.
    for turn, w, d in ((0, 0.40, 0.34), (180, 0.40, 0.34), (90, 0.34, 0.40), (270, 0.34, 0.40)):
        frame = [kit.dress(kit.block("frame", -w + 0.02, w - 0.02, -d - 0.012, -d + 0.004, a, b, 0.004), red) for a, b in ((0.355, 0.42), (0.90, 0.958))]
        frame += [kit.dress(kit.block("frame", x - 0.0325, x + 0.0325, -d - 0.012, -d + 0.004, 0.41, 0.91, 0.004), red) for x in (-w + 0.0525, w - 0.0525)]
        parts += kit.moved(frame, turn=turn)
    parts += lines(4, 0.42, -0.3415, 0.80, 0.07, kit.plain("cut letters", "#4a332d", 0.9), 0.026)
    parts.append(kit.dress(kit.stack("block", [(0.135, 0.115, 1.25), (0.135, 0.115, 1.395), (0.098, 0.085, 1.44)], 0.005), red))
    parts.append(kit.dress(chamfered("shaft", -0.095, 0.095, 0.082, 1.42, 3.20, 0.022, ("top",)), red))
    parts.append(kit.dress(chamfered("arms", -0.52, 0.52, 0.080, 2.56, 2.77, 0.024, ("left", "right")), red))
    parts.append(kit.dress(kit.board("sign", [(-0.105, 0), (0.105, 0), (0.105, 0.135), (-0.105, 0.135)], 0.03, at(0, -0.105, 2.87), 0.004), red))
    parts += letters("INRI", 0, -0.107, 2.90, 0.062, kit.plain("cut letters", "#40302a", 0.9), 0.0045)
    parts += kit.moved(figur.corpus(figur.in_one("cast figure", "#dcd8cd", "#6f6c60", 0.6, 0.55), ribs=0.12), 0, -0.083, 1.80, 0, 1.24)
    iron = kit.metal("iron", "#33302e", "#4a3b33", "#5c4a40", 0.7, 0.5)
    parts.append(kit.dress(kit.rod("brace", [(-0.02, 0.09, 2.45), (-0.10, 0.30, 1.6), (-0.16, 0.50, 0.75), (-0.17, 0.53, 0.0)], 0.011, 8, 6), iron))
    return parts + trough(0, -0.86) + lantern(0.52, -0.62)


# ---- No. 35: shrine with the sorrowful mother ----

def pieta(cell=0.0026):
    """Mary with her dead son on her lap, as a relief before a cross with the sun and the moon. The foot is at z = 0, and the wall at y = 0."""
    limb, egg = kit.limb, kit.egg
    c = kit.Clay((-0.31, -0.17, -0.02), (0.31, 0.02, 0.94), cell)
    c.add(kit.slab((0.014, 0.0, 0.50), (0.046, 0.014, 0.36), None, 0.003)).add(kit.slab((0.0, 0.0, 0.812), (0.232, 0.014, 0.047), None, 0.003))
    c.run([(-0.085, -0.004, 0.905), (-0.03, -0.010, 0.893), (0.04, -0.010, 0.893), (0.10, -0.004, 0.908)], [0.010, 0.017, 0.017, 0.010], 0.003)
    c.add(egg((-0.18, 0.0, 0.690), (0.046, 0.013, 0.046)), 0.002).cut(egg((-0.18, -0.020, 0.690), (0.040, 0.014, 0.040)), 0.002).add(egg((-0.18, 0.0, 0.690), (0.030, 0.013, 0.034)), 0.002)
    c.add(egg((0.190, 0.0, 0.695), (0.034, 0.013, 0.044)), 0.002).cut(egg((0.176, -0.012, 0.703), (0.031, 0.024, 0.040)), 0.002)
    # The halo with its rays.
    c.add(egg((0.043, 0.0, 0.555), (0.090, 0.010, 0.090)))
    for i in range(40):
        a = 2 * math.pi * i / 40
        c.add(limb((0.043 + 0.060 * math.cos(a), -0.009, 0.555 + 0.060 * math.sin(a)), (0.043 + 0.086 * math.cos(a), -0.004, 0.555 + 0.086 * math.sin(a)), 0.0022, 0.0022), 0.002)
    # Mary: her body under the veil, which opens over her breast, and her face.
    c.add(egg((0.030, -0.030, 0.42), (0.135, 0.048, 0.120)))
    c.run([(0.046, -0.040, 0.575), (-0.020, -0.040, 0.505), (-0.140, -0.036, 0.440)], [0.044, 0.040, 0.016], 0.012)
    c.run([(0.050, -0.040, 0.575), (0.105, -0.040, 0.500), (0.185, -0.034, 0.425)], [0.044, 0.038, 0.016], 0.012)
    c.cut(egg((0.049, -0.092, 0.548), (0.034, 0.034, 0.050)), 0.003).cut(egg((0.050, -0.090, 0.475), (0.028, 0.020, 0.040)), 0.006)
    c.add(egg((0.047, -0.064, 0.550), (0.029, 0.034, 0.043), kit.turned(0, 8, 0)), 0.002)
    c.add(limb((0.050, -0.094, 0.562), (0.052, -0.102, 0.544), 0.0035, 0.0050), 0.003).add(egg((0.049, -0.094, 0.527), (0.010, 0.005, 0.004)), 0.002)
    for d in (-1, 1):
        c.cut(egg((0.049 + d * 0.012, -0.097, 0.562), (0.0085, 0.006, 0.0045)), 0.002)
        c.run([(0.049 + d * 0.036, -0.074, 0.585), (0.049 + d * 0.046, -0.080, 0.540), (0.049 + d * 0.034 + 0.01, -0.082, 0.480), (0.049 + d * 0.050, -0.074, 0.430)], [0.007, 0.009, 0.008, 0.005], 0.004)
        for i in range(3):
            c.run([(0.049 + d * (0.050 + 0.012 * i), -0.074 + 0.006 * i, 0.535 - 0.012 * i), (0.049 + d * (0.085 + 0.018 * i), -0.066 + 0.004 * i, 0.475 - 0.004 * i), (0.049 + d * (0.115 + 0.022 * i), -0.050, 0.432 + 0.004 * i)], [0.004, 0.006, 0.004], 0.005)
    for i in range(4):
        z = 0.500 - 0.014 * i
        c.run([(0.022 - 0.004 * i, -0.076, z + 0.012), (0.050, -0.086, z - 0.008), (0.080 + 0.004 * i, -0.076, z + 0.012)], [0.0035, 0.0045, 0.0035], 0.003)
    # Her wide sleeve at the left, and both of her knees with the skirt between them.
    c.run([(-0.125, -0.045, 0.425), (-0.205, -0.055, 0.370), (-0.195, -0.065, 0.300)], [0.026, 0.036, 0.030], 0.012)
    for i in range(4):
        c.run([(-0.150 - 0.012 * i, -0.072, 0.420 - 0.012 * i), (-0.215 + 0.012 * i, -0.086, 0.372 - 0.016 * i), (-0.165 + 0.012 * i, -0.090, 0.325 - 0.010 * i)], [0.006, 0.008, 0.005], 0.005)
    c.run([(0.170, -0.045, 0.415), (0.215, -0.050, 0.370), (0.190, -0.055, 0.320)], [0.024, 0.030, 0.026], 0.012)
    c.add(kit.slab((0.0, -0.030, 0.15), (0.17, 0.035, 0.12), None, 0.02), 0.02)
    c.run([(-0.090, -0.050, 0.235), (-0.098, -0.090, 0.205), (-0.058, -0.095, 0.060)], [0.050, 0.048, 0.046], 0.010)
    c.run([(0.095, -0.050, 0.245), (0.112, -0.092, 0.205), (0.095, -0.090, 0.060)], [0.052, 0.050, 0.046], 0.010)
    for a, b, d in (((-0.066, 0.235), (0.010, 0.165), (0.085, 0.225)), ((-0.052, 0.205), (0.014, 0.125), (0.078, 0.195)), ((-0.040, 0.165), (0.016, 0.085), (0.070, 0.150)), ((-0.022, 0.110), (0.018, 0.050), (0.062, 0.100))):
        c.run([(a[0], -0.094, a[1]), (b[0], -0.082, b[1]), (d[0], -0.094, d[1])], [0.0075, 0.0100, 0.0075], 0.007)
    for x, u in ((-0.128, -0.108), (-0.100, -0.080), (-0.060, -0.036), (0.075, 0.066), (0.112, 0.104), (0.145, 0.142)):
        c.run([(x, -0.128, 0.190), ((x + u) / 2, -0.136, 0.115), (u, -0.128, 0.040)], [0.004, 0.007, 0.008], 0.007)
    # Her son: his body lies over her knees, his head falls back at the right.
    c.run([(0.150, -0.100, 0.372), (0.065, -0.120, 0.330), (-0.035, -0.120, 0.270)], [0.042, 0.043, 0.036], 0.005)
    c.add(egg((0.110, -0.142, 0.358), (0.040, 0.018, 0.026), kit.turned(0, -28, 0)), 0.008)
    for i in range(3):
        c.run([(0.050 + 0.026 * i, -0.160, 0.350 + 0.010 * i), (0.066 + 0.026 * i, -0.158, 0.322 + 0.010 * i), (0.072 + 0.026 * i, -0.148, 0.300 + 0.010 * i)], [0.0026, 0.0028, 0.0020], 0.004, away=True)
    c.run([(0.165, -0.100, 0.372), (0.205, -0.098, 0.340)], [0.020, 0.018], 0.006)
    c.add(egg((0.232, -0.098, 0.318), (0.044, 0.036, 0.032), kit.turned(0, 28, 0)), 0.005)
    c.add(limb((0.222, -0.132, 0.334), (0.232, -0.138, 0.326), 0.004, 0.005), 0.003)
    for i in range(6):
        c.run([(0.245 + 0.004 * i, -0.105 + 0.012 * (i % 3), 0.300 - 0.004 * i), (0.262 + 0.003 * i, -0.085, 0.262 - 0.006 * i), (0.232 + 0.010 * i, -0.060, 0.215 - 0.004 * i)], [0.010, 0.008, 0.004], 0.003)
    c.run([(0.120, -0.128, 0.392), (0.040, -0.140, 0.378), (-0.040, -0.135, 0.368), (-0.095, -0.130, 0.366)], [0.020, 0.016, 0.013, 0.009], 0.005)
    for i in range(4):
        c.run([(-0.090, -0.134, 0.374 - 0.007 * i), (-0.120, -0.134, 0.366 - 0.009 * i), (-0.138, -0.124, 0.352 - 0.009 * i)], [0.0052, 0.0048, 0.0034], 0.002)
        c.run([(-0.130, -0.110, 0.385 - 0.006 * i), (-0.095, -0.146, 0.378 - 0.010 * i), (-0.066, -0.142, 0.362 - 0.009 * i)], [0.0050, 0.0050, 0.0036], 0.002)
    c.run([(0.168, -0.110, 0.345), (0.186, -0.118, 0.255), (0.192, -0.120, 0.175), (0.172, -0.120, 0.100)], [0.021, 0.018, 0.015, 0.010], 0.005)
    for i in range(4):
        c.run([(0.176 - 0.007 * i, -0.120, 0.095), (0.170 - 0.008 * i, -0.126, 0.072), (0.160 - 0.008 * i, -0.122, 0.050)], [0.0050, 0.0046, 0.0032], 0.002)
    c.run([(-0.030, -0.120, 0.275), (-0.120, -0.128, 0.288), (-0.190, -0.112, 0.272), (-0.192, -0.100, 0.165), (-0.188, -0.092, 0.070)], [0.036, 0.029, 0.024, 0.019, 0.012], 0.006)
    c.run([(-0.030, -0.105, 0.255), (-0.110, -0.132, 0.262), (-0.150, -0.128, 0.240), (-0.150, -0.112, 0.150), (-0.140, -0.102, 0.070)], [0.034, 0.027, 0.023, 0.019, 0.012], 0.005)
    c.run([(-0.188, -0.092, 0.070), (-0.205, -0.112, 0.052)], [0.014, 0.012], 0.003).run([(-0.140, -0.102, 0.070), (-0.160, -0.124, 0.050)], [0.014, 0.012], 0.003)
    # His loincloth with its knot.
    for i in range(5):
        c.run([(0.020 - 0.012 * i, -0.158, 0.318 - 0.012 * i), (-0.010 - 0.010 * i, -0.166, 0.270 - 0.010 * i), (-0.005 + 0.004 * i, -0.150, 0.215 - 0.006 * i)], [0.0055, 0.0075, 0.0050], 0.004)
    c.add(egg((-0.005, -0.160, 0.215), (0.016, 0.012, 0.014)), 0.004)
    # The rough ground they rest on.
    c.add(kit.slab((0, -0.055, 0.012), (0.275, 0.075, 0.022), None, 0.012), 0.012)
    c.press((-0.31, -0.17, -0.02), (0.31, 0.02, 0.075), lambda x, y, z: 0.006 * kit.cloud(x, y, z, 0.035, 5) + 0.003 * kit.cloud(x, y, z, 0.013, 6))
    c.cut(kit.slab((0, 0.02, 0.45), (0.4, 0.02, 0.6)))
    return c.mesh("relief", 1)


def arms(cell=0.0035):
    """The coat of arms in the round gable: a shield between curled leaves, with a head over it."""
    c = kit.Clay((-0.27, -0.08, -0.02), (0.27, 0.02, 0.38), cell)
    c.add(kit.egg((0, 0.0, 0.135), (0.088, 0.034, 0.105)))
    for s in (-1, 1):
        c.add(kit.egg((s * 0.040, -0.026, 0.135), (0.028, 0.012, 0.050)), 0.006)
        for i, (x, z, r) in enumerate(((0.135, 0.075, 0.052), (0.150, 0.170, 0.050), (0.105, 0.245, 0.044))):
            curl = [(s * (x + r * (1 - t * 0.7) * math.cos(a)), -0.022 + 0.008 * math.sin(3 * a), z + r * (1 - t * 0.7) * math.sin(a)) for t in [j / 9 for j in range(10)] for a in [2.4 + 5.6 * t]]
            c.run(curl, [0.016 - 0.0008 * j for j in range(10)], 0.006, 4)
        c.run([(s * 0.05, -0.015, 0.03), (s * 0.13, -0.012, 0.015), (s * 0.205, -0.010, 0.030)], [0.012, 0.014, 0.006], 0.008)
    c.add(kit.egg((0, -0.024, 0.285), (0.034, 0.030, 0.042)), 0.008)
    for i in range(7):
        a = math.pi * (0.12 + 0.76 * i / 6)
        c.run([(0.025 * math.cos(a), -0.02, 0.305 + 0.015 * math.sin(a)), (0.058 * math.cos(a), -0.014, 0.312 + 0.045 * math.sin(a))], [0.010, 0.006], 0.005)
    c.cut(kit.slab((0, 0.02, 0.2), (0.4, 0.02, 0.4)))
    return c.mesh("arms", 1)


def ball(x, y, z, r, look, name="ball"):
    c = kit.Clay((x - r * 1.2, y - r * 1.2, z - r * 1.2), (x + r * 1.2, y + r * 1.2, z + r * 1.2), r / 16)
    c.add(kit.egg((x, y, z), (r, r, r)))
    c.press((x - r * 1.2, y - r * 1.2, z - r * 1.2), (x + r * 1.2, y + r * 1.2, z + r * 1.2), lambda a, b, d: 0.03 * r * kit.cloud(a, b, d, r * 0.4, 8) + 0.02 * r * kit.cloud(a, b, d, r * 0.13, 2))
    return kit.dress(c.mesh(name, 1), look)


@monument("bildstock-b-61")
def nr35():
    """After photos on Wikimedia Commons (CC0). The foot is hidden by bushes in all of them, so its height is estimated."""
    gray = kit.stone("gray sandstone", ["#a5a398", "#8d8b80", "#b8b5a8"], moss="#77785a", lichen="#c3c1ae", grain=0.0022, stain="#47463f", soot=0.7)
    dark = kit.stone("rough ball", ["#76746a", "#8a887c", "#54534b"], moss="#5f6047", grain=0.004, stain="#33322d", soot=0.8)
    S = lambda name, *p, y=0.0: kit.moved(kit.dress(kit.stack(name, p, 0.004), gray), y=y)
    parts = [S("plinth", (0.56, 0.36, -0.10), (0.56, 0.36, 0.16), (0.52, 0.32, 0.20), (0.49, 0.29, 0.22), (0.49, 0.29, 0.86), (0.515, 0.315, 0.89))]
    parts.append(S("slab", (0.545, 0.345, 0.89), (0.575, 0.375, 0.925), (0.575, 0.375, 0.965), (0.555, 0.355, 0.985)))
    z0, z1 = 0.985, 1.99
    parts.append(kit.dress(kit.block("back", -0.52, 0.52, 0.18, 0.29, z0, z1, 0.004), gray))
    for s in (-1, 1):
        a, b = sorted((s * 0.315, s * 0.52))
        parts.append(kit.dress(kit.block("side", a, b, -0.24, 0.20, z0, z1, 0.004), gray))
        # The pilaster in front: its foot, its shaft with a band, and its capital.
        pier = [(0.118, 0.052, z0), (0.118, 0.052, z0 + 0.075), (0.098, 0.034, z0 + 0.105), (0.084, 0.026, z0 + 0.12), (0.084, 0.026, z0 + 0.46), (0.112, 0.048, z0 + 0.475), (0.112, 0.048, z0 + 0.53), (0.084, 0.026, z0 + 0.545), (0.090, 0.030, z0 + 0.78), (0.108, 0.046, z0 + 0.81), (0.108, 0.046, z0 + 0.845), (0.092, 0.032, z0 + 0.86), (0.092, 0.032, z0 + 0.90), (0.122, 0.056, z0 + 0.95), (0.122, 0.056, z1)]
        parts += kit.moved([kit.dress(kit.stack("pilaster", pier, 0.003), gray)], s * 0.4175, -0.245)
        for u in (-0.045, 0.0, 0.045):
            parts.append(kit.dress(kit.block("flute", s * 0.4175 + u - 0.010, s * 0.4175 + u + 0.010, -0.279, -0.268, z0 + 0.15, z0 + 0.43, 0.004), gray))
    parts.append(kit.dress(kit.block("ceiling", -0.52, 0.52, -0.24, 0.20, z1 - 0.001, z1 + 0.02, 0.002), gray))
    parts.append(S("cornice", (0.55, 0.33, z1 + 0.02), (0.55, 0.33, z1 + 0.08), (0.60, 0.38, z1 + 0.10), (0.60, 0.38, z1 + 0.125), (0.665, 0.445, z1 + 0.175), (0.735, 0.515, z1 + 0.19), (0.735, 0.515, z1 + 0.235), (0.70, 0.48, z1 + 0.255), (0.52, 0.30, z1 + 0.29)))
    top, n = z1 + 0.262, 28
    arc = lambda r, h: [(r * math.cos(math.pi * i / n), h + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    parts.append(kit.dress(kit.board("gable", [(0.40, -0.01), *arc(0.40, 0.10), (-0.40, -0.01)], 0.28, at(0, -0.17, top), 0.003), gray))
    parts.append(kit.dress(kit.board("arch", [(0.455, -0.01), *arc(0.455, 0.10), (-0.455, -0.01), (-0.365, -0.01), *arc(0.365, 0.10)[::-1], (0.365, -0.01)], 0.36, at(0, -0.23, top), 0.005), gray))
    parts.append(kit.dress(kit.block("sill", -0.46, 0.46, -0.24, 0.14, top - 0.02, top + 0.035, 0.004), gray))
    parts += kit.moved([kit.dress(arms(), gray)], 0, -0.168, top + 0.05, 0, 1.12)
    parts.append(kit.dress(kit.lathe("neck", [[0.10, 0], [0.10, 0.02], [0.06, 0.04], [0.055, 0.06]], (0, -0.05, top + 0.545), 24), gray))
    parts.append(ball(0, -0.05, top + 0.70, 0.115, dark))
    for s in (-1, 1):
        parts.append(kit.dress(kit.lathe("neck", [[0.075, 0], [0.075, 0.02], [0.045, 0.045]], (s * 0.575, -0.05, top - 0.02), 20), gray))
        parts.append(ball(s * 0.575, -0.05, top + 0.095, 0.082, dark))
    parts += kit.moved([kit.dress(pieta(), gray)], 0, 0.182, z0 + 0.005, 0, 1.03)
    return parts


# ---- No. 71: old street pump ----

@monument("strassenpumpe-estinghauserhof")
def nr71():
    """After photos on Wikimedia Commons (CC0)."""
    oak = kit.wood("old oak", "#3a2f26", "#5a4a3c", worn="#8b8072", age=0.55, rough=0.88)
    iron = kit.metal("lever", "#34373a", "#43474a", "#5a5e60", 0.5, 0.7)
    steel = kit.metal("tap", "#7c8284", "#969c9d", "#b0b5b5", 0.35, 0.85)
    rust = kit.metal("grate", "#4a352a", "#5d4031", "#6e4d3a", 0.85, 0.4)
    parts = [kit.dress(kit.block("post", -0.17, 0.17, 0.02, 0.32, -0.05, 1.72, 0.006), oak), kit.dress(kit.block("short post", -0.155, 0.155, -0.26, 0.016, -0.05, 1.18, 0.006), oak)]
    parts.append(kit.dress(kit.block("lid", -0.168, 0.168, -0.275, 0.015, 1.18, 1.215, 0.004), oak))
    # A flat roof with a small scalloped edge.
    parts.append(kit.dress(kit.block("cap", -0.40, 0.40, -0.12, 0.44, 1.765, 1.80, 0.004), iron))
    parts.append(kit.dress(kit.block("under cap", -0.30, 0.30, -0.04, 0.37, 1.72, 1.765, 0.004), oak))
    n = 9
    edge = [(-0.36 + 0.72 * (i / (n * 6)), -0.022 - 0.022 * abs(math.sin(math.pi * i / 6))) for i in range(n * 6 + 1)]
    for y in (-0.095, 0.405):
        parts.append(kit.dress(kit.board("trim", [(0.36, 0.0), (-0.36, 0.0), *edge][::-1], 0.014, at(0, y, 1.768), 0.001), oak))
    # The lever hangs at the right, on a fork at the front of the tall post.
    parts.append(kit.dress(kit.block("plate", -0.055, 0.055, 0.008, 0.022, 1.36, 1.62, 0.002), iron))
    for z in (1.39, 1.59):
        parts.append(kit.dress(kit.rod("bolt", [(0, 0.010, z), (0, -0.004, z)], 0.013, 6), iron))
    parts.append(kit.dress(kit.rod("axle", [(-0.02, -0.035, 1.56), (0.20, -0.035, 1.56)], 0.013, 12), iron))
    parts.append(kit.dress(kit.rod("bracket", [(0.0, 0.012, 1.54), (0.0, -0.035, 1.56)], 0.016, 10), iron))
    parts.append(kit.dress(kit.rod("pull", [(0.02, -0.035, 1.56), (0.0, -0.09, 1.50), (-0.02, -0.10, 1.36), (-0.02, -0.10, 1.20)], [0.012, 0.012, 0.010, 0.010], 10, 5), iron))
    parts.append(kit.dress(kit.rod("lever", [(0.20, -0.035, 1.57), (0.215, -0.045, 1.42), (0.235, -0.07, 1.05), (0.285, -0.11, 0.62), (0.32, -0.15, 0.50)], [0.018, 0.017, 0.015, 0.014, 0.013], 12, 7), iron))
    parts.append(kit.dress(kit.lathe("knob", [[0.0, -0.034], [0.022, -0.026], [0.034, 0.0], [0.022, 0.026], [0.0, 0.034]], (0.325, -0.156, 0.485), 20), iron))
    # The tap.
    parts.append(kit.dress(kit.rod("collar", [(0, -0.26, 0.86), (0, -0.272, 0.86)], 0.034, 20), steel))
    parts.append(kit.dress(kit.rod("spout", [(0, -0.26, 0.86), (0, -0.34, 0.862), (0, -0.395, 0.845), (0, -0.41, 0.79), (0, -0.411, 0.755)], [0.017, 0.019, 0.017, 0.016, 0.019], 16, 6), steel))
    parts.append(kit.dress(kit.rod("stem", [(0, -0.325, 0.87), (0, -0.325, 0.915)], 0.012, 12), steel))
    for a in (0, 90):
        w = Vector((math.cos(math.radians(a + 20)), math.sin(math.radians(a + 20)), 0)) * 0.05
        parts.append(kit.dress(kit.rod("handle", [(-w.x, -0.325 - w.y, 0.918), (w.x, -0.325 + w.y, 0.918)], 0.008, 10), steel))
    # The grate where the water runs off.
    for i in range(9):
        x = -0.20 + 0.05 * i
        parts.append(kit.dress(kit.block("bar", x - 0.011, x + 0.011, -0.66, -0.36, -0.02, 0.006, 0.002), rust))
    for y in (-0.68, -0.345):
        parts.append(kit.dress(kit.block("frame", -0.235, 0.235, y, y + 0.024, -0.02, 0.008, 0.002), rust))
    for x in (-0.235, 0.211):
        parts.append(kit.dress(kit.block("frame", x, x + 0.024, -0.68, -0.32, -0.02, 0.008, 0.002), rust))
    return parts
