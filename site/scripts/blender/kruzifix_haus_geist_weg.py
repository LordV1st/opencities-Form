"""The crucifix at Haus-Geist-Weg in Oelde, listed monument no. 16, after a photo by LordV1st of December 2026.

Measured in the photo: every height, width and the scallops of the boards. Not seen in it, so estimated: the back, the sides, and how deep the roof, the wood and the foot are.
"""
import math

from mathutils import Matrix, Vector

import denkmal_figur as figur
import denkmal_kit as kit
from bauen import monument

NAIL = 1.137  # How high the nail in the feet is over the ground.
APEX, END, EAVE = 2.37, 0.72, 1.59  # The roof: its top, and how far out and how high its two ends are.
DEEP = 0.36
POST = 0.05  # Half of the post's width.


def slope(side):
    """A frame along one side of the roof: x from the top down, y back, z out of the roof."""
    a = math.atan2(APEX - EAVE, END)
    x = Vector((side * math.cos(a), 0, -math.sin(a)))
    z = Vector((side * math.sin(a), 0, math.cos(a)))
    m = Matrix((x, Vector((0, 1, 0)), z)).transposed().to_4x4()
    m.translation = Vector((0, 0, APEX))
    return m, math.hypot(APEX - EAVE, END)


def scallops(long, first=0.055, step=0.127):
    """The lower edge of a bargeboard: a sharp tip, a round lobe, and an arch up to the next tip."""
    n, spots = 18, []
    count = int((long - 0.04 - first) / step)
    for k in range(count):
        for i in range(n):
            t = i / n
            deep = 0.090 + 0.013 * math.sin(math.pi * t / 0.52) ** 0.8 if 0 < t < 0.52 else 0.090 - 0.0055 * math.sin(math.pi * (t - 0.52) / 0.48) ** 0.7 if t else 0.0945
            spots.append((first + (k + t) * step, -deep))
    end = first + count * step
    return [*spots, *((end + 0.045 * math.sin(a), -0.045 - 0.050 * math.cos(a)) for a in (0.0, 0.35, 0.7, 1.05, 1.4))]


@monument("kruzifix-haus-geist-weg", 1.2)
def nr16():
    looks = {
        "skin": kit.paint("skin", dirt="#75674f", rough=0.5, wear=0.8),
        "hair": kit.paint("hair", dirt="#2b211c", rough=0.6, wear=0.8),
        "crown": kit.paint("crown", dirt="#231713", rough=0.6, wear=0.8),
        "cloth": kit.paint("cloth", dirt="#83686a", rough=0.55, wear=0.6),
        "nail": kit.plain("nail", "#2a2726", 0.45, 0.6),
    }
    dark = kit.wood("dark wood", "#2a211c", "#40342c", worn="#71655a", age=0.30)
    boards = kit.wood("boards", "#2e2520", "#46392f", worn="#6b5f54", age=0.35)
    sheet = kit.metal("sheet", "#6f7e71", "#8b988a", "#a3aa9b", 0.66, 0.25)
    shoe = kit.metal("shoe", "#4a5358", "#3a4246", "#6c7478", 0.55, 0.35)
    base = kit.stone("concrete", ["#8f8c80", "#a7a394", "#6f6d62"], moss="#5d6a34", lichen="#b3b04a", grain=0.004)
    sign = kit.wood("sign", "#5e3d22", "#8a6038", worn="#a07a50", age=0.25)
    gold = kit.plain("gold", "#d9b676", 0.5, 0.35)

    parts = [*figur.corpus(looks)]
    for p in parts:
        p.matrix_world = Matrix.Translation((0, 0, NAIL))

    # The post ends a little over the ground, inside a shoe of two iron angles.
    parts.append(kit.dress(kit.block("post", -POST, POST, 0, 0.08, 0.77, 2.29, 0.003), dark))
    parts.append(kit.dress(kit.block("post foot", -POST + 0.002, POST - 0.002, 0.002, 0.078, 0.13, 0.772, 0.002), dark))
    parts.append(kit.dress(kit.board("beam", [(-0.436, 0.0), (0.436, 0.0), (0.372, 0.12), (-0.372, 0.12)], 0.080, Matrix.Translation((0, -0.001, 1.79)), 0.003), dark))
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.034, s * 0.080))
        flat = [(x0, 0.03), (x1, 0.03), (x1, 0.735), (x1 - 0.026, 0.772), (x0, 0.772)] if s > 0 else [(x0, 0.03), (x1, 0.03), (x1, 0.772), (x0 + 0.026, 0.772), (x0, 0.735)]
        for y in (-0.010, 0.080):
            parts.append(kit.dress(kit.board("shoe", flat, 0.010, Matrix.Translation((0, y, 0)), 0.0012), shoe))
        a, b = sorted((s * 0.070, s * 0.080))
        parts.append(kit.dress(kit.block("shoe side", a, b, -0.004, 0.086, 0.03, 0.735, 0.0012), shoe))
        for z in (0.24, 0.62):
            for y in (-0.0125, 0.0905):
                parts.append(kit.dress(kit.rod("bolt", [(s * 0.057, y, z), (s * 0.057, y + 0.004, z)], 0.008, 6), shoe))
    for y in (-0.0095, 0.0795):
        parts.append(kit.dress(kit.block("shoe foot", -0.080, 0.080, y, y + 0.010, 0.028, 0.066, 0.0012), shoe))
    parts.append(kit.dress(kit.block("shoe plate", -0.082, 0.082, -0.012, 0.092, 0.048, 0.060, 0.0012), shoe))
    clay = kit.Clay((-0.17, -0.12, -0.12), (0.17, 0.20, 0.08), 0.003)
    clay.add(kit.slab((0, 0.04, -0.03), (0.146, 0.130, 0.085), None, 0.014))
    clay.press((-0.17, -0.12, -0.12), (0.17, 0.20, 0.08), lambda x, y, z: 0.005 * kit.cloud(x, y, z, 0.045, 3) + 0.0025 * kit.cloud(x, y, z, 0.014, 5))
    parts.append(kit.dress(clay.mesh("base", 1), base))

    # The roof: boards along the slope, a bargeboard with scallops at both ends, and sheet metal over it all.
    y0, y1 = 0.04 - DEEP / 2, 0.04 + DEEP / 2
    for s in (-1, 1):
        m, long = slope(s)
        lean = math.tan(math.atan2(APEX - EAVE, END))
        outline = [(max(x, -z * lean), z) for x, z in [(0.0, -0.012), (long - 0.02, -0.012), *scallops(long)[::-1], (0.0, -0.088)]]
        for y in (y0 + 0.004, y1 - 0.026):
            b = kit.board("bargeboard", outline, 0.022, m @ Matrix.Translation((0, y, 0)), 0.0015)
            parts.append(kit.dress(b, dark))
        for i in range(4):
            w = (DEEP - 0.05) / 4
            a = y0 + 0.025 + i * w
            b = kit.block("roof board", 0.02, long - 0.006, a + 0.001, a + w - 0.001, -0.030, -0.012, 0.001)
            b.matrix_world = m @ b.matrix_world
            parts.append(kit.dress(b, boards))
        a = math.atan2(APEX - EAVE, END)
        cover = kit.board("cover", [(0.0, 0.0), (long, 0.0), (long, -0.042), (long - 0.0025, -0.042), (long - 0.0025, -0.0025), (0.0025 * math.tan(a), -0.0025)], DEEP + 0.012, m @ Matrix.Translation((0, y0 - 0.006, 0)), 0.0008)
        parts.append(kit.dress(cover, sheet))
        for y in (y0 - 0.006, y1 + 0.003):
            fold = kit.board("fold", [(0.0, 0.0), (long, 0.0), (long, -0.042), (0.042 * math.tan(a), -0.042)], 0.003, m @ Matrix.Translation((0, y, 0)), 0.0008)
            parts.append(kit.dress(fold, sheet))
    ridge = kit.rod("ridge", [(0, y0 - 0.004, APEX - 0.001), (0, y1 + 0.004, APEX - 0.001)], 0.006, 10)
    parts.append(kit.dress(ridge, sheet))

    # The board with INRI, rolled at its top, and its letters cut and gilded.
    clay = kit.Clay((-0.06, -0.034, 1.85), (0.06, 0.004, 2.11), 0.0016)
    clay.add(kit.slab((0, -0.011, 1.970), (0.0515, 0.0065, 0.098), None, 0.002))
    clay.press((-0.06, -0.034, 1.85), (0.06, 0.004, 2.072), lambda x, y, z: 1.1 * x * x)
    clay.add(kit.limb((-0.043, -0.015, 2.078), (0.043, -0.015, 2.078), 0.0105, 0.0105), 0.003)
    parts.append(kit.dress(clay.mesh("sign", 1), sign))
    for word, z in (("IN", 1.976), ("RI", 1.906)):
        for letter, x in zip(word, (-0.036, -0.004) if word == "IN" else (-0.030, 0.026)):
            for line in LETTERS[letter]:
                line = [(x + u * 0.040, -0.0182 + 1.1 * (x + u * 0.04) ** 2, z + v * 0.052) for u, v in line]
                parts.append(kit.dress(kit.rod("letter", line, 0.0014, 6, 6 if len(line) > 3 else 1), gold))
    parts.append(kit.dress(kit.rod("nail", [(0.002, -0.021, 2.052), (0.002, -0.012, 2.052)], 0.0055, 12), looks["nail"]))
    return parts


LETTERS = {
    "I": [[(0.0, 0.0), (0.0, 1.0)], [(-0.09, 0.0), (0.09, 0.0)], [(-0.09, 1.0), (0.09, 1.0)]],
    "N": [[(0.05, 0.0), (0.05, 1.0)], [(0.05, 1.0), (0.75, 0.0)], [(0.75, 0.0), (0.75, 1.0)]],
    "R": [[(0.05, 0.0), (0.05, 1.0)], [(0.05, 1.0), (0.42, 0.97), (0.60, 0.77), (0.44, 0.55), (0.05, 0.52)], [(0.30, 0.52), (0.70, 0.0)]],
}
