"""More wayside crosses, and small things of stone and iron. Numbers are those of the town's list. See kleine_schaetze.py for where shapes and sizes come from."""
import math

import numpy as np
from mathutils import Matrix, Vector

import denkmal_figur as figur
import denkmal_kit as kit
from bauen import monument
from denkmal_gruppe import Figure
from denkmal_gewand import Person, rough
from kleine_schaetze import at, chamfered, flowers, gable_roof, lantern, letters, lines

D = lambda look, *parts: [kit.dress(p, look) for p in parts]


def wooden(post, beam, arm, high, top, out, eave, deep, dark, sheet, foot=0.0, waves=0, board=0.09, edge=None, thick=0.12, beam_high=0.12):
    """A plain wooden cross under a gabled roof. `post` is half its width, `beam` the height of its arms, `arm` how far they reach."""
    parts = D(dark, kit.block("post", -post, post, 0, thick, foot, high, 0.005), kit.block("beam", -arm, arm, -0.012, thick * 0.8, beam - beam_high / 2, beam + beam_high / 2, 0.005))
    return parts + gable_roof(top, out, eave, deep, dark, sheet, thick / 2 - 0.02, board, waves, edge)


def scroll(x, y, z, wide, high, look, word="INRI", ink=None, two=False):
    """A small board with its title, rolled at both ends."""
    c = kit.Clay((x - wide * 0.7, y - 0.03, z - high * 0.8), (x + wide * 0.7, y + 0.012, z + high * 0.8), 0.0022)
    c.add(kit.slab((x, y - 0.006, z), (wide / 2, 0.006, high / 2), None, 0.002))
    for s in (-1, 1):
        c.add(kit.limb((x - wide / 2, y - 0.010, z + s * high / 2), (x + wide / 2, y - 0.010, z + s * high / 2), 0.009, 0.009), 0.003)
    parts = D(look, c.mesh("scroll", 1))
    ink = ink or kit.plain("letters", "#2c2925", 0.8)
    if two:
        return parts + letters(word[:2], x, y - 0.0135, z + 0.004, high * 0.34, ink, 0.002) + letters(word[2:], x, y - 0.0135, z - high * 0.40, high * 0.34, ink, 0.002)
    return parts + letters(word, x, y - 0.0135, z - high * 0.25, high * 0.5, ink, 0.002)


@monument("wegekreuz-stromberger-strasse", 1.75)
def nr21():
    """After a photo by Ath (CC0). A laurel hides its foot, so its height is estimated."""
    dark = kit.wood("dark brown wood", "#2c1d15", "#432d20", worn="#6d5a49", age=0.25, rough=0.6)
    sheet = kit.metal("dark sheet", "#3e3a36", "#4b4641", "#5d5750", 0.6, 0.4)
    parts = wooden(0.070, 2.58, 0.545, 3.18, 3.30, 0.81, 2.40, 0.36, dark, sheet, waves=9, board=0.13, beam_high=0.17)
    parts += D(dark, *[kit.rod("rail", [(s * 0.015, -0.19, 3.235), (s * 0.80, -0.19, 2.37)], 0.030, 4) for s in (-1, 1)])
    parts += kit.moved(figur.corpus(figur.in_one("brown figure", "#5d3f2a", "#21150e", 0.5, 0.45), ribs=0.6), 0, 0, 1.65, 0, 1.27)
    parts += scroll(0, -0.002, 2.84, 0.23, 0.095, dark, ink=kit.plain("dark letters", "#120d0a", 0.8))
    iron = kit.metal("foot iron", "#3a3a3a", "#4a4845", "#5c5751", 0.6, 0.5)
    parts += D(iron, *[kit.block("iron", s * 0.068 - 0.003, s * 0.068 + 0.003, 0.03, 0.09, -0.05, 0.42, 0.001) for s in (-1, 1)])
    return parts


@monument("wegekreuz-rhedaer-strasse", 1.5)
def nr24():
    """After a photo by Ath (CC0). The figure is of dark wood, as fine as the register says."""
    dark = kit.wood("black-brown wood", "#1f1612", "#35261d", worn="#5b4a3d", age=0.2, rough=0.55)
    sheet = kit.metal("dark sheet", "#2f2d2c", "#3b3937", "#4a4744", 0.6, 0.4)
    stone = kit.stone("gray sandstone", ["#77746a", "#8a867a", "#5f5c53"], moss="#5e6a3d", lichen="#9a9886", grain=0.0026, soot=0.6)
    parts = D(stone, kit.stack("base", [(0.46, 0.26, -0.12), (0.45, 0.25, 0.62), (0.42, 0.22, 0.68)], 0.012), kit.stack("foot", [(0.17, 0.15, 0.67), (0.16, 0.14, 0.75)], 0.008))
    parts += wooden(0.068, 2.28, 0.58, 2.80, 2.95, 0.77, 2.20, 0.42, dark, sheet, foot=0.74, board=0.10, thick=0.13, beam_high=0.125)
    parts += kit.moved(figur.corpus(figur.in_one("dark figure", "#4a3226", "#140d0a", 0.35, 0.40), ribs=1.0), 0, 0, 1.47, 0, 1.12)
    parts += D(kit.wood("title", "#4a2f20", "#66432e"), kit.block("title", -0.075, 0.075, -0.022, 0, 2.50, 2.66, 0.004))
    cut = kit.plain("cut letters", "#4d4a42", 0.95)
    for word, z in (("HERR", 0.515), ("DEIN WILLE", 0.425), ("GESCHEHE", 0.335)):
        parts += letters(word, 0, -0.252 - (0.62 - z) * 0.013, z, 0.062, cut, 0.0045)
    bowl = kit.stone("clay bowl", ["#9b5f3f", "#b0714e", "#7f4a30"], grain=0.001, soot=0.4)
    parts += kit.moved(D(bowl, kit.lathe("bowl", [[0.09, 0], [0.10, 0.012], [0.165, 0.10], [0.175, 0.105], [0.175, 0.125], [0.155, 0.125]], (0, 0, 0), 32)) + flowers(-0.12, 0.12, -0.12, 0.12, 0.11, 0.15, ("#c22b45", "#e9dfe2"), 46, 2), -0.34, -0.46)
    parts += D(stone, kit.block("small stone", -0.06, 0.08, -0.56, -0.42, -0.05, 0.10, 0.01)) + lantern(0.01, -0.49, 0.10, 1.0, "#d8d4c6")
    c = kit.Clay((0.12, -0.60, -0.02), (0.36, -0.36, 0.40), 0.0028)
    child = Person(c, 0.24, -0.48, 0.04, 0.33, 12)
    child.robe(folds=6, wide=0.15).arm(-1, (-0.02, -0.10, 0.62)).arm(1, (0.02, -0.105, 0.60)).head(hair="short", nod=8, scale=1.25)
    c.add(kit.slab((0.24, -0.48, 0.02), (0.06, 0.055, 0.025), None, 0.01), 0.01)
    return parts + D(kit.stone("white figure", ["#cfcbc0", "#bdb8ab", "#dedad0"], grain=0.0006, soot=0.5), c.mesh("child", 1))


@monument("wegekreuz-forthbachweg", 1.4)
def nr28():
    """After a photo by Ath (CC0): oak, wider at its foot, on a boulder."""
    oak = kit.wood("brown oak", "#4b3322", "#6b4a31", worn="#8d7a66", age=0.35, rough=0.7)
    sheet = kit.metal("roof sheet", "#4b4038", "#5a4d43", "#6d5f53", 0.6, 0.35)
    parts = D(oak, kit.board("post", [(-0.10, 0.10), (0.10, 0.10), (0.092, 0.95), (0.068, 1.12), (0.068, 2.42), (-0.068, 2.42), (-0.068, 1.12), (-0.092, 0.95)], 0.13, None, 0.005), kit.block("beam", -0.47, 0.47, -0.012, 0.10, 1.96, 2.08, 0.005))
    parts += gable_roof(2.58, 0.64, 1.95, 0.30, oak, sheet, 0.045, 0.07)
    parts += kit.moved(figur.corpus(figur.in_one("brown figure", "#7b5436", "#2c1c11", 0.5, 0.45), ribs=0.5), 0, 0, 1.30, 0, 0.98)
    white = kit.plain("white letters", "#d9d2c0", 0.7)
    red = kit.plain("red letters", "#a5362a", 0.7)
    parts += letters("INRI", 0, -0.002, 2.24, 0.045, white, 0.0028) + letters("STERBE", 0, -0.003, 0.86, 0.036, red, 0.0026) + letters("DEM", 0, -0.003, 0.78, 0.036, red, 0.0026) + letters("HERRN", 0, -0.003, 0.70, 0.036, red, 0.0026)
    iron = kit.metal("brackets", "#33302d", "#48403a", "#5c4f45", 0.7, 0.5)
    parts += D(iron, *[kit.block("bracket", s * 0.104 - 0.004, s * 0.104 + 0.004, 0.03, 0.10, 0.02, 0.62, 0.001) for s in (-1, 1)])
    c = kit.Clay((-0.55, -0.42, -0.20), (0.55, 0.52, 0.30), 0.008)
    c.add(kit.egg((0, 0.05, -0.02), (0.46, 0.34, 0.20))).add(kit.egg((-0.14, 0.0, 0.03), (0.26, 0.24, 0.15)), 0.08)
    c.press((-0.55, -0.42, -0.20), (0.55, 0.52, 0.30), lambda x, y, z: 0.025 * kit.cloud(x, y, z, 0.16, 3) + 0.010 * kit.cloud(x, y, z, 0.05, 4))
    return parts + D(kit.stone("boulder", ["#8b8478", "#a39c8e", "#6b655a"], moss="#64703f", lichen="#b5b09c", grain=0.004), c.mesh("boulder", 1))


@monument("hohes-wegekreuz-forthbachweg", 2.4)
def nr30():
    """After a photo by Ath (CC0): cast stone, about 4 m tall."""
    cast = kit.stone("off-white cast stone", ["#cfcabb", "#bdb7a6", "#dcd8cb"], moss="#7d8459", lichen=None, grain=0.0014, soot=0.55, stain="#5f5b4c")
    parts = D(cast, kit.stack("step", [(0.62, 0.50, -0.12), (0.62, 0.50, 0.14), (0.58, 0.46, 0.17)], 0.008), kit.stack("plinth", [(0.50, 0.38, 0.16), (0.50, 0.38, 0.30), (0.455, 0.335, 0.36), (0.44, 0.32, 0.38), (0.42, 0.30, 1.16), (0.44, 0.32, 1.19), (0.50, 0.38, 1.26), (0.50, 0.38, 1.32), (0.36, 0.26, 1.40)], 0.006))
    parts += lines(7, 0.62, -0.3165, 1.06, 0.085, kit.plain("writing", "#7f7867", 0.9), 0.026)
    # The part with the small glazed niche.
    n, r = 16, 0.105
    arch = [(r * math.cos(math.pi * i / n), 1.66 + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    front = [(-0.24, 1.38), (-0.105, 1.45)]
    shape = [(-0.24, 1.38), (0.24, 1.38), (0.22, 1.86), (-0.22, 1.86)]
    parts += D(cast, kit.board("niche back", shape, 0.26, at(0, -0.09), 0.004))
    for s in (-1, 1):
        half = [(s * 0.24, 1.38), (s * 0.22, 1.86), (0, 1.86), (0, 1.765), *([p for p in arch[n // 2:]] if s < 0 else arch[: n // 2 + 1][::-1]), (s * 0.105, 1.45), (0, 1.45), (0, 1.38)]
        parts += D(cast, kit.board("niche front", half, 0.08, at(0, -0.17), 0.002))
    dark, white = kit.plain("dark niche", "#2a2c33", 0.6), kit.stone("white relief", ["#d8d4ca", "#c6c1b4", "#e5e2da"], grain=0.0005, soot=0.6)
    parts += D(dark, kit.block("niche ground", -0.12, 0.12, -0.094, -0.088, 1.44, 1.78, 0.0005))
    c = kit.Clay((-0.10, -0.17, 1.44), (0.10, -0.088, 1.74), 0.0022)
    Person(c, 0.0, -0.115, 1.42, 0.31, 0).robe(folds=6, wide=0.24).head(veil=True, nod=14)
    c.run([(-0.075, -0.145, 1.535), (-0.02, -0.150, 1.525), (0.05, -0.148, 1.55)], [0.013, 0.017, 0.016], 0.003).run([(-0.075, -0.145, 1.535), (-0.082, -0.14, 1.47)], [0.011, 0.008], 0.003).add(kit.egg((0.068, -0.145, 1.572), (0.015, 0.015, 0.018)), 0.004)
    parts += D(white, c.mesh("sorrowful mother", 1))
    parts += D(cast, kit.stack("cornice", [(0.25, 0.20, 1.86), (0.30, 0.25, 1.90), (0.30, 0.25, 1.94), (0.17, 0.14, 2.04), (0.14, 0.12, 2.06), (0.14, 0.12, 2.12), (0.105, 0.09, 2.16)], 0.005))
    parts += D(cast, chamfered("shaft", -0.095, 0.095, 0.075, 2.14, 4.02, 0.018), chamfered("arms", -0.46, 0.46, 0.073, 3.33, 3.52, 0.018))
    parts += kit.moved(figur.corpus(figur.in_one("white figure", "#dedbd0", "#77725f", 0.5, 0.5), ribs=0.4), 0, -0.075, 2.60, 0, 1.10) + scroll(0, -0.076, 3.74, 0.15, 0.13, cast, two=True)
    steel = kit.metal("brace", "#777d80", "#8d9396", "#a2a7a9", 0.45, 0.6)
    return parts + D(steel, kit.rod("brace", [(0, 0.09, 3.1), (0, 0.55, 0.9), (0, 0.62, -0.05)], 0.018, 8))


@monument("wegekreuz-bergelerweg", 2.6)
def nr74():
    """After a photo by Ath (CC0): about 4.2 m tall. The names on it are only hinted at."""
    pale = kit.stone("pale paint on stone", ["#cfcfc3", "#c2c3b6", "#dadacf"], moss=None, grain=0.0010, soot=0.35, stain="#7c7b69")
    foot = kit.stone("pale foot", ["#cdc6bb", "#bfb8ab", "#d9d3c9"], grain=0.0012, soot=0.35, stain="#837b6b")
    sand = kit.stone("sandstone panel", ["#b7ab90", "#a89b80", "#c4b99f"], grain=0.0012, soot=0.4)
    parts = D(foot, kit.stack("step", [(0.86, 0.70, -0.15), (0.86, 0.70, 0.57), (0.80, 0.64, 0.66), (0.78, 0.62, 0.66), (0.78, 0.62, 0.76), (0.60, 0.46, 0.90)], 0.006))
    parts += D(pale, kit.stack("base", [(0.53, 0.40, 0.80), (0.53, 0.40, 0.97), (0.475, 0.345, 1.07), (0.465, 0.335, 1.09), (0.460, 0.330, 1.24), (0.435, 0.305, 1.30), (0.405, 0.28, 2.05), (0.42, 0.295, 2.08), (0.425, 0.30, 2.13), (0.515, 0.39, 2.15), (0.52, 0.395, 2.20), (0.24, 0.20, 2.27), (0.215, 0.175, 2.28), (0.205, 0.165, 2.39), (0.175, 0.14, 2.42), (0.165, 0.13, 2.46), (0.13, 0.11, 2.50)], 0.004))
    n, w, z0, z1 = 20, 0.27, 1.36, 1.78
    lean = lambda x, z: (x, z)
    arch = [(w, z0), *[(w * math.cos(math.pi * i / n), z1 + 0.20 * math.sin(math.pi * i / n)) for i in range(n + 1)], (-w, z0)]
    inner = [(x * 0.87, z0 + 0.03 + (z - z0) * 0.92) for x, z in arch]
    tip = lambda dy: Matrix.Translation((0, -0.303 + dy, 1.30)) @ Matrix.Rotation(-0.0333, 4, "X") @ Matrix.Translation((0, 0, -1.30))
    parts += D(sand, kit.board("frame", arch, 0.03, tip(-0.012), 0.004)) + D(pale, kit.board("panel", inner, 0.02, tip(-0.016), 0.002))
    parts += kit.moved(lines(6, 0.42, 0, 0, 0.062, kit.plain("writing", "#8d7f5f", 0.9), 0.026), 0, -0.312, 1.80)
    parts += lines(3, 0.62, -0.3335, 1.225, 0.055, kit.plain("writing", "#8d7f5f", 0.9), 0.030)
    parts += D(pale, kit.block("shaft", -0.12, 0.12, -0.10, 0.10, 2.48, 4.17, 0.006), kit.block("arms", -0.48, 0.48, -0.098, 0.098, 3.50, 3.76, 0.006))
    white = figur.in_one("white figure", "#e9e8e2", "#9a988c", 0.4, 0.45)
    return parts + kit.moved(figur.corpus(white, ribs=0.6), 0, -0.10, 2.80, 0, 1.18) + scroll(0, -0.102, 3.92, 0.11, 0.17, kit.stone("white scroll", ["#e4e3dc", "#d8d7cf", "#efeee8"], grain=0.0004, soot=0.3), two=True)


@monument("wegekreuz-wiedenbruecker-strasse", 1.3)
def nr77():
    """After photos by Ath (CC0): weathered wood on a renewed foot."""
    old = kit.wood("weathered wood", "#2b231c", "#463a2f", worn="#8f8475", age=0.6, rough=0.85)
    foot = kit.wood("gray foot", "#6b6257", "#8d8375", worn="#aaa294", age=0.6, rough=0.9)
    edge = kit.wood("flaking boards", "#5a4336", "#7b6353", worn="#c0b6a8", age=0.95, rough=0.85)
    sheet = kit.metal("dark roof", "#3b3f42", "#474b4e", "#565a5d", 0.55, 0.4)
    parts = D(foot, kit.stack("foot", [(0.10, 0.10, -0.08), (0.10, 0.10, 0.60)], 0.030)) + D(kit.metal("collar", "#8b8d8c", "#9fa1a0", "#b3b5b4", 0.5, 0.6), kit.stack("collar", [(0.108, 0.108, 0.59), (0.108, 0.108, 0.605)], 0.002))
    parts += kit.moved(wooden(0.075, 1.69, 0.46, 2.26, 2.45, 0.91, 1.60, 0.56, old, sheet, foot=0.60, waves=11, board=0.10, edge=edge, thick=0.15, beam_high=0.13), 0, -0.075)
    parts += D(old, *[kit.rod("strut", [(s * 0.05, 0.0, 1.98), (s * 0.30, 0.0, 2.10)], 0.03, 4) for s in (-1, 1)])
    parts += kit.moved(figur.corpus(figur.in_one("gray-brown figure", "#5c4e41", "#1c1611", 0.8, 0.8), ribs=0.7), 0, -0.075, 0.93, 0, 1.02)
    parts += scroll(0, -0.077, 1.92, 0.15, 0.055, old, ink=kit.plain("pale letters", "#9b8f7e", 0.8))
    parts += D(kit.wood("plate", "#3a3029", "#54483d"), kit.block("plate", -0.055, 0.055, -0.085, -0.073, 0.64, 0.80, 0.002)) + lines(3, 0.085, -0.0865, 0.785, 0.045, kit.plain("carved", "#a89d8b", 0.8), 0.022)
    glass = kit.plain("glass bowl", "#9dbfc4", 0.2)
    return parts + kit.moved(D(glass, kit.stack("bowl", [(0.10, 0.07, 0.0), (0.13, 0.09, 0.11)], 0.01)) + flowers(-0.12, 0.12, -0.08, 0.08, 0.10, 0.17, ("#d84f7c", "#e58aa6"), 44, 5), 0.06, -0.24, 0.10)


def pointed(cx, z0, w, spring, rise, n=9):
    """The outline of a pointed arch, against the clock from its lower right corner."""
    r = (w * w + rise * rise) / (2 * w)
    a = math.asin(min(1, rise / r))
    right = [(cx + w - r + r * math.cos(a * i / n), spring + r * math.sin(a * i / n)) for i in range(n + 1)]
    return [(cx + w, z0), *right, *[(2 * cx - x, z) for x, z in right[::-1][1:]], (cx - w, z0)]


@monument("hofkreuz-zum-himmelreich", 1.9)
def nr139():
    """After photos on Wikimedia Commons (CC0): 1910, gray sandstone with a figure of pale limestone. The iron fence stands in extras."""
    gray = kit.stone("gray-brown sandstone", ["#948b7a", "#a39a88", "#7f7767"], moss="#7d7c55", grain=0.0016, soot=0.5, stain="#524c40")
    parts = D(gray, kit.stack("foot", [(0.47, 0.40, -0.10), (0.47, 0.40, 0.10), (0.40, 0.33, 0.19), (0.385, 0.315, 0.20), (0.375, 0.305, 0.44), (0.325, 0.255, 0.48)], 0.005))
    parts += D(gray, kit.stack("die", [(0.315, 0.245, 0.47), (0.305, 0.235, 1.06), (0.33, 0.26, 1.09), (0.385, 0.315, 1.115), (0.39, 0.32, 1.165), (0.19, 0.16, 1.235), (0.175, 0.145, 1.24), (0.150, 0.12, 1.46), (0.165, 0.135, 1.475), (0.165, 0.135, 1.50), (0.085, 0.07, 1.545)], 0.004))
    for s in (-1, 1):
        a, b = pointed(s * 0.132, 0.78, 0.118, 0.90, 0.13), pointed(s * 0.132, 0.78, 0.100, 0.90, 0.112)
        parts += D(gray, kit.board("arch", [*a, *b[::-1]], 0.02, at(0, -0.249), 0.003))
    c = kit.Clay((-0.06, -0.27, 0.86), (0.06, -0.23, 0.99), 0.002)
    c.add(kit.egg((-0.012, -0.242, 0.935), (0.018, 0.012, 0.022))).add(kit.egg((0.012, -0.242, 0.935), (0.018, 0.012, 0.022)), 0.004).add(kit.limb((0, -0.242, 0.93), (0, -0.242, 0.895), 0.016, 0.004), 0.006)
    parts += D(gray, c.mesh("heart", 1)) + lines(4, 0.46, -0.2425, 0.83, 0.075, kit.plain("writing", "#6b6353", 0.95), 0.030) + lines(3, 0.52, -0.314, 0.41, 0.075, kit.plain("writing", "#6b6353", 0.95), 0.030)
    parts += letters("1910", 0, -0.137, 1.315, 0.062, kit.plain("cut numbers", "#5d5546", 0.95), 0.0045)
    parts += D(gray, chamfered("shaft", -0.080, 0.080, 0.060, 1.53, 3.17, 0.012, ("top",)), chamfered("arms", -0.42, 0.42, 0.058, 2.655, 2.835, 0.012, ("left", "right")))
    parts += kit.moved(figur.corpus(figur.in_one("limestone figure", "#cbc5b6", "#6f6857", 0.55, 0.6), ribs=0.5), 0, -0.060, 2.02, 0, 1.03) + scroll(0, -0.061, 3.02, 0.10, 0.15, kit.stone("scroll", ["#c2bcab", "#b3ac9a", "#d0cabb"], grain=0.0006), two=True)
    iron = kit.metal("braces", "#2d3240", "#3a4050", "#4a5060", 0.5, 0.5)
    parts += D(iron, *[kit.rod("brace", [(s * 0.13, 0.065, 2.66), (s * 0.075, 0.075, 2.1), (s * 0.06, 0.09, 1.60)], 0.007, 6, 4) for s in (-1, 1)])
    curb = kit.stone("curb", ["#a9a799", "#98968a", "#b8b6a9"], moss="#737a4b", grain=0.0014)
    e = 1.45
    parts += D(curb, *[kit.block("curb", *b, -0.12, 0.05, 0.004) for b in ((-e, e, -e, -e + 0.12), (-e, e, e - 0.12, e), (-e, -e + 0.12, -e + 0.12, e - 0.12), (e - 0.12, e, -e + 0.12, e - 0.12))])
    return parts + D(kit.stone("gravel", ["#6f7078", "#8c8d94", "#55565d"], grain=0.012, soot=0.8), kit.block("gravel", -e + 0.1, e - 0.1, -e + 0.1, e - 0.1, -0.12, 0.02, 0.0))


# ---- Statues and other things ----

@monument("marienstatue-lette", 1.55)
def nr36():
    """After a photo by Ath (CC0): Mary on the globe with the crescent and the snake, about 2.4 m with her pedestal."""
    sand = kit.stone("light sandstone", ["#b7ad97", "#c6bda8", "#a0967f"], moss="#8a854f", lichen="#a8923f", grain=0.0012, soot=0.65, stain="#5a5546")
    base = kit.stone("pedestal", ["#a5a592", "#b3b3a0", "#93937f"], moss="#6f7a4c", lichen="#8f8c70", grain=0.0014, soot=0.5, stain="#6a5f49")
    parts = D(base, kit.stack("block", [(0.295, 0.28, -0.10), (0.290, 0.275, 0.50), (0.31, 0.295, 0.52), (0.31, 0.295, 0.55)], 0.006)) + D(sand, kit.stack("slab", [(0.38, 0.365, 0.55), (0.385, 0.37, 0.585), (0.36, 0.345, 0.625), (0.185, 0.17, 0.80)], 0.006))
    parts += kit.moved(D(sand, kit.lathe("foot", [[0.19, 0.78], [0.19, 0.86], [0.175, 0.875], [0.175, 0.93]], (0, 0, 0), 8)), turn=22.5)
    c = kit.Clay((-0.26, -0.24, 0.90), (0.26, 0.22, 2.42), 0.0036)
    c.add(kit.egg((0, 0, 0.985), (0.165, 0.150, 0.085)))
    c.run([(-0.225, -0.06, 1.175), (-0.215, -0.085, 1.07), (-0.11, -0.130, 0.975), (0.09, -0.135, 0.975), (0.205, -0.085, 1.06), (0.215, -0.06, 1.155)], [0.006, 0.026, 0.036, 0.036, 0.026, 0.006], 0.004)
    c.run([(-0.13, -0.10, 1.05), (-0.05, -0.155, 1.035), (0.03, -0.16, 1.00), (0.10, -0.135, 0.97), (0.14, -0.10, 0.99)], [0.013, 0.018, 0.017, 0.013, 0.007], 0.003).add(kit.egg((-0.135, -0.105, 1.055), (0.026, 0.020, 0.015)), 0.004)
    own = kit.Clay((-0.26, -0.24, 0.90), (0.26, 0.22, 2.42), 0.0036)
    m = Figure(own, 0, 0, 1.03, 1.335, 0, sway=0.012, seed=6)
    m.robe(wide=0.100).cloak(1, low=0.08, wide=0.085)
    m.arm(-1, (0.045, -0.106, 0.735), (-0.135, -0.030, 0.655), wide=True, fingers=(1, 0, 0.35)).arm(1, (-0.035, -0.116, 0.755), (0.135, -0.025, 0.655), wide=True, fingers=(-1, 0, 0.35))
    m.head(hair="long", nod=12, tilt=-6)
    c.f = np.minimum(c.f, own.f)
    rough(c, (-0.26, -0.24, 0.90), (0.26, 0.22, 2.42), 0.0010)
    return parts + D(sand, c.mesh("Mary", 1))


@monument("strassenpumpe-muensterstrasse", 1.15)
def nr72():
    """After photos on Wikimedia Commons (CC0): the pump stands in the gap of a rendered wall. Heights estimated from the stones beside it."""
    oak = kit.wood("brown oak", "#5f4630", "#7f6143", worn="#a8916f", age=0.5, rough=0.75)
    iron, steel = kit.metal("black iron", "#26282a", "#33363a", "#44484c", 0.45, 0.6), kit.metal("steel edge", "#8f9293", "#a3a6a7", "#b7babb", 0.35, 0.8)
    n = 18
    head = [(0.15 * math.cos(math.pi * i / n), 2.15 + 0.15 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    rim = [(0.158 * math.cos(math.pi * i / n), 2.15 + 0.158 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    parts = D(oak, kit.board("post", [(0.15, -0.05), *head, (-0.15, -0.05)], 0.11, at(0, 0, 0), 0.004), kit.block("side board", 0.155, 0.27, 0.01, 0.10, -0.05, 1.36, 0.004), kit.block("side board", -0.27, -0.155, 0.01, 0.10, -0.05, 1.05, 0.004))
    parts += D(steel, kit.board("rim", [(0.158, 1.55), *rim, (-0.158, 1.55), (-0.150, 1.55), *head[::-1], (0.150, 1.55)], 0.112, at(0, -0.001), 0.001))
    # The box in front with the tap.
    for b in ((-0.24, 0.04, -0.27, -0.235), (-0.24, 0.04, -0.035, 0.0), (-0.24, -0.205, -0.235, -0.035), (0.005, 0.04, -0.235, -0.035)):
        parts += D(oak, kit.block("box", *b, -0.05, 1.05, 0.004))
    parts += D(kit.plain("dark inside", "#1d1712", 0.9), kit.block("inside", -0.21, 0.01, -0.24, -0.03, 0.2, 0.97, 0))
    parts += D(iron, kit.lathe("pipe", [[0.055, 0.9], [0.055, 1.045], [0.035, 1.055], [0.022, 1.075]], (-0.10, -0.135, 0), 20))
    parts += D(kit.metal("tap", "#6d5f52", "#83756a", "#9a8e84", 0.4, 0.7), kit.rod("spout", [(-0.10, -0.265, 0.86), (-0.10, -0.35, 0.865), (-0.10, -0.40, 0.83), (-0.10, -0.415, 0.765)], [0.022, 0.022, 0.021, 0.023], 14, 6))
    parts += D(iron, kit.rod("tap lever", [(-0.19, -0.33, 0.915), (-0.02, -0.33, 0.925)], 0.012, 10), kit.rod("tap stem", [(-0.10, -0.33, 0.87), (-0.10, -0.33, 0.925)], 0.014, 10))
    # The lever with its ball, and the rod that it lifts.
    parts += D(iron, kit.board("plate", [(-0.02, 1.90), (0.035, 1.90), (0.06, 2.10), (0.085, 2.14), (0.03, 2.16), (-0.03, 2.12)], 0.012, at(0.03, -0.012), 0.002), kit.board("plate", [(0.02, 1.52), (0.075, 1.50), (0.06, 1.62), (0.03, 1.68)], 0.012, at(0.03, -0.012), 0.002))
    parts += D(iron, kit.rod("lever", [(-0.11, -0.055, 1.97), (0.02, -0.075, 2.02), (0.075, -0.09, 1.93), (0.065, -0.10, 1.4), (0.055, -0.12, 0.80), (0.075, -0.15, 0.56), (0.095, -0.17, 0.52)], [0.013, 0.018, 0.017, 0.014, 0.013, 0.013, 0.013], 12, 7), kit.rod("axle", [(0.03, 0.0, 2.02), (0.03, -0.10, 2.02)], 0.018, 12))
    parts += D(iron, kit.rod("pull", [(-0.11, -0.05, 1.98), (-0.115, -0.04, 1.80), (-0.12, -0.04, 1.52)], 0.010, 10, 4), kit.lathe("knob", [[0.001, 1.47], [0.02, 1.48], [0.022, 1.50], [0.012, 1.53]], (-0.12, -0.04, 0), 14))
    c = kit.Clay((0.03, -0.24, 0.43), (0.17, -0.11, 0.57), 0.0025)
    c.add(kit.egg((0.10, -0.175, 0.50), (0.045, 0.045, 0.045)))
    parts += D(iron, c.mesh("ball", 1))
    bronze = kit.metal("bronze plate", "#6f3f22", "#8a5230", "#a06a45", 0.45, 0.7)
    parts += D(bronze, kit.board("plate", [(0.075, 1.15), *[(0.075 * math.cos(math.pi * i / 12), 1.42 + 0.05 * math.sin(math.pi * i / 12)) for i in range(13)], (-0.075, 1.15)], 0.008, at(-0.02, -0.009), 0.001)) + kit.moved(lines(5, 0.12, 0, 1.42, 0.05, kit.plain("raised letters", "#c08a5f", 0.5), 0.02), -0.02, -0.0105)
    # The trough on its two pale blocks.
    trough, block = kit.stone("trough", ["#8d897b", "#9f9b8c", "#757164"], moss="#6e7452", grain=0.003, soot=0.6), kit.stone("pale blocks", ["#c6b79f", "#d1c4ae", "#b7a78f"], grain=0.002, soot=0.3)
    X, Y = -0.47, -0.42
    parts += D(block, kit.block("block", X - 0.33, X - 0.005, Y - 0.15, Y + 0.15, -0.05, 0.255, 0.006), kit.block("block", X + 0.005, X + 0.33, Y - 0.15, Y + 0.15, -0.05, 0.255, 0.006))
    c = kit.Clay((X - 0.42, Y - 0.24, 0.24), (X + 0.42, Y + 0.24, 0.56), 0.005)
    c.add(kit.slab((X, Y, 0.40), (0.37, 0.185, 0.135), None, 0.02)).cut(kit.slab((X - 0.16, Y, 0.52), (0.13, 0.12, 0.14), None, 0.03)).cut(kit.slab((X + 0.15, Y, 0.52), (0.14, 0.12, 0.14), None, 0.03))
    parts += D(trough, rough(c, (X - 0.42, Y - 0.24, 0.24), (X + 0.42, Y + 0.24, 0.56), 0.003, 0.03).mesh("trough", 0))
    # The wall it stands in, with dark stones on top.
    wall, cap = kit.stone("white render", ["#dcdcd5", "#cfcfc7", "#e8e8e2"], grain=0.006, soot=0.25, stain="#8b8a80"), kit.stone("dark coping", ["#5f5d5a", "#6f6d69", "#4c4a47"], grain=0.0024)
    for x0, x1 in ((-0.98, -0.275), (0.275, 0.98)):
        parts += D(wall, kit.block("wall", x0, x1, 0.02, 0.22, -0.10, 1.35, 0.004)) + D(cap, kit.block("coping", x0, x1, -0.02, 0.26, 1.35, 1.42, 0.005))
    for s in (-1, 1):
        a, b = sorted((s * 0.98, s * 1.30))
        parts += D(wall, kit.block("pier", a, b, -0.12, 0.24, -0.10, 1.62, 0.004)) + D(cap, kit.block("coping", a - 0.03, b + 0.03, -0.15, 0.27, 1.62, 1.70, 0.005))
    parts += D(kit.stone("concrete lid", ["#55544f", "#64635d", "#474640"], grain=0.003), kit.lathe("lid", [[0.44, -0.05], [0.44, 0.022], [0.40, 0.026], [0.02, 0.028]], (0.20, -0.86, 0), 48)) + D(kit.metal("rusty ring", "#5c4030", "#6f4d39", "#805a43", 0.8, 0.3), kit.lathe("ring", [[0.355, 0.02], [0.355, 0.031], [0.335, 0.031], [0.335, 0.02]], (0.20, -0.86, 0), 48))
    return parts


@monument("hoehenmarke-kreuzkirche", 0.20)
def nr84():
    """After a photo by Ath (CC0): 13 cm wide, says the register. The piece of wall behind it is only for the view that turns."""
    rust = kit.metal("rusty iron", "#4b3b36", "#5f4b44", "#76605a", 0.85, 0.35)
    parts = kit.moved(D(rust, kit.lathe("disc", [[0.065, 0], [0.065, 0.008], [0.061, 0.011], [0.055, 0.011], [0.043, 0.0105], [0.040, 0.005], [0.001, 0.005]], (0, 0, 0), 64), kit.lathe("plate", [[0.0265, 0.003], [0.0265, 0.0085], [0.0255, 0.0095], [0.001, 0.0095]], (0, 0, 0), 40), *[kit.lathe("screw", [[0.0032, 0.008], [0.0032, 0.0115], [0.0015, 0.012], [0.0015, 0.0105], [0.0003, 0.0105]], (0, y, 0), 12) for y in (0.0205, -0.0205)]))
    ring = "KONIGL PREUSS LANDES AUFNAHME "
    for i, ch in enumerate(ring):
        for p in letters(ch, 0, 0, 0, 0.0105, rust, 0.0011):
            a = -2 * math.pi * i / len(ring)
            # Upright letters are laid flat on the disc and turned to their place on the ring.
            p.matrix_world = Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((0, 0.0440, 0.0106)) @ Matrix.Rotation(-math.pi / 2, 4, "X") @ p.matrix_world
            parts.append(p)
    up = Matrix.Translation((0, 0, 0.20)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    for p in parts:
        p.matrix_world = up @ p.matrix_world
    wall = kit.stone("pale render", ["#cfc9b8", "#c2bba8", "#dad5c6"], grain=0.0016, soot=0.3)
    block = kit.block("rundum wall", -0.16, 0.16, 0.0, 0.06, 0, 0.36, 0.004)
    return parts + D(wall, block)


@monument("burgbrunnen-stromberg", 0.45, 6.6)
def nr94():
    """After a photo by Ath (CC0): 3.3 m wide as measured on the map, and about 0.95 m tall."""
    gray, pale = kit.stone("gray basalt lava", ["#5b5955", "#6c6964", "#494743"], moss="#6b6b4b", grain=0.0045, soot=0.4), kit.stone("pale stone", ["#b3ab9b", "#c5beaf", "#9a9282"], moss="#7b7c5a", grain=0.004, soot=0.5, stain="#4f7d72")
    bronze = kit.metal("green bronze", "#44706a", "#639389", "#93b8ad", 0.75, 0.25)
    parts = D(pale, kit.lathe("wall", [[1.60, -0.15], [1.60, 0.42], [1.30, 0.42]], (0, 0, 0), 96)) + D(gray, kit.lathe("coping", [[1.58, 0.66], [1.66, 0.67], [1.67, 0.86], [1.63, 0.92], [1.36, 0.95], [1.33, 0.92], [1.30, 0.70]], (0, 0, 0), 96))
    # The band of cast bronze, with ridges that bend and cross like writing.
    lo, hi, rng = (-1.74, -1.74, 0.41), (1.74, 1.74, 0.675), np.random.default_rng(11)
    c = kit.Clay(lo, hi, 0.008)
    c.add((lambda x, y, z: np.maximum(np.maximum(np.hypot(x, y) - 1.605, 1.52 - np.hypot(x, y)), np.abs(z - 0.5425) - 0.122), lo, hi))
    n = 92
    for i in range(n):
        a, h, bend = 2 * math.pi * (i + rng.uniform(-0.35, 0.35)) / n, rng.uniform(0.6, 1.0), rng.uniform(-0.05, 0.07)
        q = lambda d, z, r: ((1.612 + r) * math.cos(a + d), (1.612 + r) * math.sin(a + d), 0.5425 + z)
        c.run([q(-0.055, -0.10 * h, 0.0), q(-0.012 + bend, -0.055, 0.022), q(0.020 - bend, 0.045, 0.026), q(0.062, 0.095 * h, 0.004)], [0.007, 0.017, 0.016, 0.007], 0.014)
        if i % 3 == 0:
            c.run([q(0.0, 0.02, 0.01), q(0.035, -0.045, 0.024), q(0.075, -0.085, 0.004)], [0.008, 0.013, 0.006], 0.010)
    parts += D(bronze, rough(c, lo, hi, 0.0025, 0.05).mesh("frieze", 1))
    # Three stepped blocks hold it.
    for turn in (35, 155, 275):
        block = kit.board("block", [(1.52, -0.15), (1.86, -0.15), (1.95, 0.50), (1.70, 0.97), (1.40, 0.985), (1.40, 0.90), (1.56, 0.86)], 0.46, at(0, -0.23), 0.012)
        parts += kit.moved(D(gray, block), turn=turn - 90)
    # The cover: plates of bronze with gaps between them.
    parts += D(kit.plain("dark shaft", "#0d1112", 0.95), kit.lathe("shaft", [[1.31, 0.70], [0.01, 0.70]], (0, 0, 0), 64))
    rng = np.random.default_rng(6)
    for ring, (r0, r1, n) in enumerate(((0.10, 0.52, 5), (0.56, 0.92, 9), (0.95, 1.29, 13))):
        for i in range(n):
            a0, a1 = 2 * math.pi * (i + 0.05 + 0.03 * ring) / n + ring * 0.4, 2 * math.pi * (i + 0.93) / n + ring * 0.4
            m = 7
            edge = lambda r, a: (r + 0.03 * math.sin(5 * a + ring), a)
            pts = [edge(r1, a0 + (a1 - a0) * j / m) for j in range(m + 1)] + [edge(r0, a1 - (a1 - a0) * j / m) for j in range(m + 1)]
            plate = kit.board("cover", [(q * math.cos(b), q * math.sin(b)) for q, b in pts], 0.03, Matrix.Translation((0, 0, 0.80 + 0.02 * rng.random())) @ Matrix.Rotation(-math.pi / 2, 4, "X") @ Matrix.Scale(-1, 4, (0, 0, 1)), 0.004)
            parts += D(bronze, plate)
    return parts


@monument("doppelbildstock-suenninghausen", 0.7)
def nr31():
    """After a photo by Ath (CC0): a slab with a round top, worn almost beyond recognition. Its size is estimated."""
    c = kit.Clay((-0.42, -0.22, -0.14), (0.42, 0.22, 1.42), 0.006)
    c.add(kit.slab((0, 0, 0.50), (0.285, 0.115, 0.52), None, 0.03)).add(kit.egg((0, 0, 1.0), (0.30, 0.118, 0.33)), 0.05)
    c.add(kit.slab((0, 0, 0.02), (0.37, 0.17, 0.12), None, 0.04), 0.03)
    # What is left of the niches on both sides, and the kneeling shape on the back.
    for s in (-1, 1):
        c.cut(kit.egg((0, s * 0.150, 0.86), (0.19, 0.075, 0.33)), 0.04)
    c.add(kit.egg((0.0, -0.085, 0.76), (0.062, 0.030, 0.19)), 0.03).add(kit.egg((0.005, -0.090, 1.0), (0.036, 0.028, 0.045)), 0.02).add(kit.limb((-0.10, -0.085, 0.90), (0.10, -0.085, 0.91), 0.022, 0.020), 0.02)
    c.add(kit.egg((0.03, 0.085, 0.72), (0.07, 0.032, 0.13)), 0.03).add(kit.egg((-0.02, 0.092, 0.92), (0.034, 0.026, 0.042)), 0.02)
    lo, hi = (-0.42, -0.22, -0.14), (0.42, 0.22, 1.42)
    c.press(lo, hi, lambda x, y, z: 0.012 * kit.cloud(x, y, z * 0.35, 0.09, 4) + 0.009 * np.abs(kit.cloud(x, y, z * 0.22, 0.035, 5)) + 0.004 * np.clip(kit.cloud(x, y, z, 0.018, 6), 0, 1))
    # One edge has broken away more than the other.
    c.press(lo, hi, lambda x, y, z: 0.050 * np.clip((-x - 0.14) / 0.12, 0, 1) * np.clip(0.35 + kit.cloud(x * 0.3, y * 0.5, z, 0.10, 8), 0, 1) * np.clip((z - 0.16) / 0.1, 0, 1))
    worn = kit.stone("worn sandstone", ["#7d8870", "#97a18a", "#85684e"], moss="#6b7d45", lichen="#b4bba6", grain=0.003, soot=0.55, stain="#46503a")
    return D(worn, c.mesh("slab", 1))
