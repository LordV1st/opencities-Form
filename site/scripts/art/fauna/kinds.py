"""What fauna.py has to know about each animal. All spots are in meters in the animal's own frame: x to its left, y up, z ahead. `base` is the spot between its feet, which becomes the middle.

Twelve joints turn every animal, and each means the same for all that have it:
0 the foot of the neck, 1 the middle of the neck (or the tail of small animals), 2 the head up and down, 3 the head to the sides,
4 to 7 the upper legs (front left, front right, back left, back right), 8 to 11 the lower ones. With a bird 4 and 5 are its legs, 8 and 9 the lower ones, 6 and 7 its wings and 10 and 11 their outer halves.
"""
import numpy as np

#: The order in which joints turn a corner: the outermost first, so that the next one takes along what it did.
ORDER = [3, 2, 1, 0, 8, 9, 10, 11, 4, 5, 6, 7]
X, Y = (1, 0, 0), (0, 1, 0)
KINDS = {}


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def turned(p, degrees):
    """Where a spot of the model lies in the frame of the animal."""
    c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
    return (p[0] * s - p[2] * c, p[1], p[0] * c + p[2] * s)


# ---- Roe deer ----

def roe(p, part):
    x, y, z = p.T
    along = (y - 0.58) * 0.907 + (z - 0.24) * 0.42
    head = np.maximum(smooth(0.27, 0.33, along), smooth(0.395, 0.425, z) * (y > 0.76))
    neck = smooth(0.12, 0.22, z)
    out = {0: smooth(0.0, 0.13, along) * neck, 1: smooth(0.10, 0.24, along) * neck, 2: head, 3: head}
    apart = smooth(0.0, 0.025, np.abs(x))
    for front, joints in ((True, (4, 5, 8, 9)), (False, (6, 7, 10, 11))):
        here = (z > 0.02) if front else (z < -0.02)
        for i, side in enumerate((1, -1)):
            on = here * (x * side > 0)
            out[joints[i]] = on * apart * (smooth(0.50, 0.40, y) if front else smooth(0.54, 0.40, y) * smooth(-0.08, -0.14, z))
            out[joints[2 + i]] = on * (smooth(0.285, 0.235, y) if front else smooth(0.33, 0.275, y))
    return out


KINDS["reh"] = dict(
    **{"from": "reh"}, parts=[0, 1, 2, 3], turn=35, base=(0, 0, 0), step=0.0022, cell=0.0032, close=0.007, triangles=(7000, 1700, 280), sides=(430, 160, 48), box=[1.1, 0.95],
    hold=roe,
    joints={0: ((0, 0.61, 0.23), X), 1: ((0, 0.75, 0.30), X), 2: ((0, 0.885, 0.355), X), 3: ((0, 0.885, 0.355), Y),
            4: ((0.05, 0.49, 0.215), X), 5: ((-0.05, 0.49, 0.215), X), 6: ((0.06, 0.53, -0.20), X), 7: ((-0.06, 0.53, -0.20), X),
            8: ((0.05, 0.26, 0.245), X), 9: ((-0.05, 0.26, 0.19), X), 10: ((0.06, 0.30, -0.345), X), 11: ((-0.06, 0.30, -0.265), X)},
    spots=[((0, 0.58, -0.25), None), ((0, 0.55, 0.20), None), ((0, 0.62, 0.27), None), ((0, 0.90, 0.37), None), ((0, 0.81, 0.51), None), ((0.05, 0.27, 0.24), None), ((0.05, 0.02, 0.26), None), ((-0.05, 0.27, 0.20), None), ((-0.05, 0.02, 0.20), None),
           ((0.06, 0.31, -0.35), None), ((0.06, 0.02, -0.31), None), ((-0.06, 0.31, -0.29), None), ((-0.06, 0.02, -0.21), None), ((0, 1.09, 0.42), None)],
    limbs=[(0, 1, 0.105), (2, 3, 0.05), (3, 4, 0.036), (1, 5, 0.030), (5, 6, 0.014), (1, 7, 0.030), (7, 8, 0.014), (0, 9, 0.034), (9, 10, 0.014), (0, 11, 0.034), (11, 12, 0.014), (3, 13, 0.022)],
)


# ---- Hedgehog ----

def nose(low, high, up=9.0):
    """Holds a head by how far ahead a corner is."""
    def hold(p, part):
        w = smooth(low, high, p[:, 2]) * smooth(up + 0.02, up, p[:, 1])
        return {2: w, 3: w}
    return hold


KINDS["igel"] = dict(
    **{"from": "igel"}, parts=[0, 1, 2, 3, 4, 5], turn=33, base=(0, 0.001, 0), step=0.0009, cell=0.0015, close=0.004, triangles=(2800, 700, 130), sides=(240, 96, 32), sure=0, box=[0.14, 0.26],
    hold=nose(0.045, 0.085), joints={2: ((0, 0.062, 0.055), X), 3: ((0, 0.062, 0.055), Y)},
    spots=[((0, 0.06, -0.07), None), ((0, 0.065, 0.03), None), ((0, 0.045, 0.115), None)], limbs=[(0, 1, 0.075), (1, 2, 0.028)],
)


# ---- Squirrel ----

def squirrel(p, part):
    x, y, z = p.T
    tail = np.isin(part, [4, 5]) & (z < -0.03 + 0.25 * np.maximum(0, y - 0.05)) if part.max() >= 0 else z < -0.035
    head = smooth(0.158, 0.178, y) * ~tail
    return {1: tail * smooth(0.045, 0.16, y), 2: head, 3: head}


KINDS["eichhoernchen"] = dict(
    **{"from": "eichhoernchen"}, parts=[1, 2, 3, 4, 5, 6, 7], turn=40, base=(0, 0.036, 0.01), step=0.0012, cell=0.0019, close=0.0028, triangles=(4600, 1100, 180), sides=(224, 88, 32), box=[0.22, 0.23], soft=(lambda x, y, z: z < -0.022 + 0.25 * np.maximum(0, y - 0.05), 2.6),
    hold=squirrel, joints={1: ((0, 0.05, -0.05), X), 2: ((0, 0.165, 0.025), X), 3: ((0, 0.165, 0.025), Y)},
    spots=[((0, 0.07, 0.01), None), ((0, 0.14, 0.02), None), ((0, 0.19, 0.05), None), ((0, 0.05, -0.05), None), ((0, 0.17, -0.055), None), ((0, 0.22, -0.11), None), ((0, 0.042, 0.055), None)],
    limbs=[(0, 1, 0.034), (1, 2, 0.022), (0, 3, 0.022), (3, 4, 0.026), (4, 5, 0.024), (0, 6, 0.030)],
)


# ---- Birds ----

ROUND = ([0, 0.35, 0.7, 1], [0, 0.10, 0.06, -0.16]), ([0, 0.4, 0.8, 1], [1, 1.02, 0.86, 0.36])
POINTED = ([0, 0.35, 0.6, 1], [0, 0.22, 0.10, -0.75]), ([0, 0.35, 0.65, 1], [1, 0.95, 0.72, 0.10])
STEEL, HORNY = (150, 128, 110), (72, 58, 52)


def bird(name, neck, legs, spread, tilt, **more):
    """What all birds share. `neck` is the spot around which the head turns, `legs` where they leave the body, and `spread` the shoulder, half the width there, the length of a wing and its depth."""
    shoulder, half, span, chord = spread
    tilt = np.radians(tilt)
    ahead = (0, np.sin(tilt), np.cos(tilt))
    # A wing rises when it turns around the body, and the right one turns the other way.
    joints = {2: (neck, X), 3: (neck, Y), 4: (legs[0], X), 5: (legs[1], X)}
    for side, inner, outer in ((1, 6, 10), (-1, 7, 11)):
        axis = tuple(side * a for a in ahead)
        joints[inner] = ((shoulder[0] + side * half, *shoulder[1:]), axis)
        joints[outer] = ((shoulder[0] + side * (half + span * 0.45), *shoulder[1:]), axis)
    KINDS[name] = {**more, "from": name, "tilt": tilt, "joints": {**joints, **more.get("joints", {})}, "wing": {**more["wing"], "root": shoulder, "half": half, "span": span, "chord": chord}}


def perched(neck, slope, tail):
    """The head above a slanted line through the neck, and the tail behind a spot."""
    def hold(p, part):
        x, y, z = p.T
        w = smooth(-0.006, 0.010, (y - neck[1]) * np.cos(slope) + (z - neck[2]) * np.sin(slope))
        return {1: smooth(tail[2], tail[2] - 0.03, z), 2: w, 3: w}
    return hold


def trail(rump, chest, head, tail, thick, wings, inner):
    """The spots of a bird's shadow. Lines less than 0 wide are wings, which are tucked in until it flies."""
    left, right = [(wings[0] + s * w, *wings[1:]) for s, w in ((1, inner[0] + inner[1]), (-1, inner[0] + inner[1]))]
    return dict(spots=[(rump, None), (chest, None), (head, None), (tail, None), ((wings[0] + inner[0], *wings[1:]), None), (left, {10: 1, 6: 1}), ((wings[0] - inner[0], *wings[1:]), None), (right, {11: 1, 7: 1})],
                limbs=[(0, 1, thick), (1, 2, thick * 0.75), (0, 3, thick * 0.45), (4, 5, -inner[2] * 0.42), (6, 7, -inner[2] * 0.42)])


bird("kohlmeise", (-0.017, 0.086, 0.036), [(-0.010, 0.054, 0.004), (-0.024, 0.054, 0.004)], ((-0.017, 0.087, 0.020), 0.014, 0.092, 0.046), 8,
     parts=[1, 2, 3], turn=-159, base=(-0.017, 0.032, 0.008), step=0.0005, cell=0.0008, close=0.0012, triangles=(3000, 700, 140), sides=(216, 84, 28), box=[0.075, 0.13],
     keep=lambda p: (p[:, 1] > 0.0495) & (p[:, 0] > -0.042) & ~((p[:, 1] < 0.056) & (np.abs(p[:, 0] + 0.017) > 0.012)),
     rods=[a for s in (-0.010, -0.024) for a in [((s, 0.056, 0.002), (s, 0.0335, 0.008), 0.0011, 0.0010, HORNY), ((s, 0.0335, 0.008), (s + 0.004, 0.0325, 0.017), 0.0009, 0.0006, HORNY), ((s, 0.0335, 0.008), (s - 0.004, 0.0325, 0.017), 0.0009, 0.0006, HORNY), ((s, 0.0335, 0.008), (s, 0.0325, 0.001), 0.0009, 0.0006, HORNY)]],
     hold=perched((-0.017, 0.086, 0.036), 1.0, (0, 0.07, -0.015)), joints={1: ((-0.017, 0.074, -0.015), X)}, fold=lambda p, part: np.where(p[:, 1] < 0.050, 2, 0),
     wing=dict(lead=ROUND[0], wide=ROUND[1], cover=(82, 98, 110), arm=(70, 78, 88), hand=(50, 54, 62), stripe=(214, 218, 208)),
     **trail((-0.017, 0.068, -0.005), (-0.017, 0.074, 0.025), (-0.017, 0.092, 0.048), (-0.017, 0.072, -0.070), 0.021, (-0.017, 0.087, 0.010), (0.010, 0.085, 0.046)))

bird("rotkehlchen", (0, 0.094, 0.004), [(0.008, 0.052, -0.012), (-0.008, 0.052, -0.012)], ((0, 0.092, -0.006), 0.015, 0.088, 0.045), 38,
     parts=[1, 2, 3, 4], turn=135, base=(0, 0.0325, -0.006), step=0.0005, cell=0.0008, close=0.0016, triangles=(3000, 700, 140), sides=(216, 84, 28), box=[0.087, 0.12],
     hold=perched((0, 0.094, 0.004), 0.25, (0, 0.055, -0.045)), joints={1: ((0, 0.058, -0.045), X)}, fold=lambda p, part: np.where((p[:, 1] < 0.052) & (p[:, 2] > -0.034), 2, 0),
     wing=dict(lead=ROUND[0], wide=ROUND[1], cover=(112, 98, 72), arm=(98, 86, 66), hand=(82, 72, 58)),
     **trail((0, 0.062, -0.018), (0, 0.080, 0.004), (0, 0.108, 0.006), (0, 0.036, -0.090), 0.020, (0, 0.090, -0.010), (0.010, 0.085, 0.045)))

bird("star", (-0.014, 0.262, 0.032), [(0.000, 0.168, -0.022), (-0.028, 0.168, -0.022)], ((-0.010, 0.246, 0.012), 0.020, 0.165, 0.066), 43,
     parts=[0, 1, 2], turn=-5, base=(-0.014, 0.1325, -0.002), step=0.0009, cell=0.0012, close=0.0018, triangles=(3000, 700, 140), sides=(224, 84, 28), box=[0.17, 0.19],
     keep=lambda p: (p[:, 1] > 0.139) & ~((p[:, 2] > 0.030) & (p[:, 1] < 0.160)) & ~((p[:, 0] < -0.045) & (p[:, 1] < 0.150)),
     rods=[a for s in (0.001, -0.030) for a in [((s, 0.150, -0.022), (s, 0.1350, -0.004), 0.0021, 0.0018, (120, 78, 66)), ((s, 0.1350, -0.004), (s + 0.007, 0.1335, 0.016), 0.0016, 0.0010, (120, 78, 66)), ((s, 0.1350, -0.004), (s - 0.007, 0.1335, 0.016), 0.0016, 0.0010, (120, 78, 66)), ((s, 0.1350, -0.004), (s, 0.1335, -0.016), 0.0016, 0.0010, (120, 78, 66))]],
     hold=perched((-0.014, 0.262, 0.032), 0.45, (0, 0.16, -0.055)), joints={1: ((-0.014, 0.17, -0.055), X)}, fold=lambda p, part: np.where((p[:, 1] < 0.160) & (p[:, 2] > -0.046), 2, 0),
     wing=dict(lead=POINTED[0], wide=POINTED[1], cover=(44, 52, 50), arm=(58, 54, 50), hand=(48, 44, 42), dots=0.5, dot=(150, 134, 110)),
     **trail((-0.012, 0.185, -0.035), (-0.012, 0.225, 0.012), (-0.012, 0.283, 0.045), (-0.012, 0.135, -0.105), 0.032, (-0.010, 0.246, 0.005), (0.014, 0.16, 0.060)))

bird("turmfalke", (0, 0.322, 0.040), [(0.014, 0.182, 0.020), (-0.014, 0.182, 0.020)], ((0, 0.300, 0.018), 0.030, 0.320, 0.115), 62,
     parts=[1, 2, 3, 4, 5, 6], turn=43, base=(0, 0.1515, 0.018), step=0.0011, cell=0.0017, close=0.0034, triangles=(4200, 950, 180), sides=(264, 100, 34), box=[0.21, 0.17],
     hold=perched((0, 0.322, 0.040), 0.25, (0, 0.14, -0.030)), joints={1: ((0, 0.18, -0.030), X)}, fold=lambda p, part: np.where((p[:, 1] < 0.178) & (p[:, 2] > -0.012), 2, 0),
     wing=dict(lead=POINTED[0], wide=POINTED[1], cover=(166, 92, 56), arm=(96, 70, 56), hand=(66, 56, 54), dots=0.45, dot=(58, 42, 36)),
     **trail((0, 0.215, -0.012), (0, 0.27, 0.030), (0, 0.345, 0.055), (0, 0.06, -0.075), 0.045, (0, 0.300, 0.010), (0.020, 0.31, 0.110)))

bird("schleiereule", (0.075, 0.440, 0.020), [(0.050, 0.315, -0.025), (0.100, 0.315, -0.025)], ((0.075, 0.440, -0.020), 0.050, 0.390, 0.165), 48,
     parts=[0, 1, 2], turn=57, base=(0.075, 0.2785, -0.012), step=0.0018, cell=0.0026, close=0.0040, triangles=(4000, 900, 170), sides=(256, 100, 34), box=[0.31, 0.38],
     keep=lambda p: ((p[:, 1] > 0.312) | ((p[:, 2] < -0.085) & (p[:, 1] > 0.2))) & (p[:, 0] < np.where(p[:, 1] < 0.36, 0.146, 0.165)) & (p[:, 0] > -0.012),
     rods=[a for s in (0.050, 0.100) for a in [((s, 0.335, -0.030), (s, 0.293, -0.014), 0.0150, 0.0085, (196, 170, 130)), ((s, 0.288, -0.014), (s + 0.013, 0.282, 0.022), 0.0055, 0.0030, STEEL), ((s, 0.288, -0.014), (s - 0.013, 0.282, 0.022), 0.0055, 0.0030, STEEL), ((s, 0.288, -0.014), (s, 0.282, -0.040), 0.0055, 0.0030, STEEL)]],
     hold=perched((0.075, 0.440, 0.020), 0.35, (0, 0.30, -0.16)), joints={1: ((0.075, 0.32, -0.15), X)}, fold=lambda p, part: np.where((p[:, 1] < 0.308) & (p[:, 2] > -0.075), 2, 0),
     wing=dict(lead=ROUND[0], wide=ROUND[1], cover=(188, 148, 98), arm=(206, 176, 132), hand=(196, 166, 124), bars=[0.55, 0.72, 0.88], dots=0.35, dot=(120, 108, 100)),
     **trail((0.075, 0.36, -0.080), (0.075, 0.40, 0.0), (0.075, 0.49, 0.030), (0.075, 0.26, -0.27), 0.070, (0.075, 0.440, -0.020), (0.035, 0.38, 0.150)))


def heron(p, part):
    x, y, z = p.T
    crest = (y > 0.755) & (z < 0.085)
    neck = smooth(0.06, 0.12, z) * (y > 0.5) + crest
    head = np.maximum(smooth(0.795, 0.835, y), crest)
    out = {0: smooth(0.52, 0.63, y) * np.minimum(neck, 1), 1: smooth(0.655, 0.765, y), 2: head, 3: head}
    leg = np.abs(z) < 0.16
    for side, upper, lower in ((1, 4, 8), (-1, 5, 9)):
        on = leg * (x * side > 0) * ((np.abs(z) < 0.075) | (y < 0.05))
        out[upper], out[lower] = on * smooth(0.385, 0.325, y), on * smooth(0.215, 0.165, y)
    return out


bird("graureiher", (0, 0.845, 0.115), [(0.034, 0.385, 0.0), (-0.034, 0.385, 0.0)], ((0, 0.515, 0.085), 0.050, 0.830, 0.300), 24,
     parts=[0, 1, 2, 3, 4, 5, 6, 7], turn=33, base=(0, 0, 0), step=0.0022, cell=0.0030, close=0.0055, triangles=(5200, 1300, 230), sides=(330, 128, 40), box=[0.87, 0.6],
     hold=heron, joints={0: ((0, 0.55, 0.165), X), 1: ((0, 0.71, 0.155), X), 8: ((0.034, 0.19, -0.02), X), 9: ((-0.034, 0.19, -0.02), X)},
     wing=dict(lead=ROUND[0], wide=ROUND[1], cover=(128, 142, 160), arm=(96, 106, 122), hand=(44, 48, 58)),
     spots=[((0, 0.40, -0.22), None), ((0, 0.47, 0.10), None), ((0, 0.62, 0.19), None), ((0, 0.75, 0.12), None), ((0, 0.85, 0.13), None), ((0, 0.84, 0.30), None), ((0.034, 0.36, 0), None), ((0.034, 0.02, 0), None), ((-0.034, 0.36, 0), None), ((-0.034, 0.02, 0), None),
            ((0.04, 0.515, 0.03), None), ((0.80, 0.515, 0.0), {10: 1, 6: 1}), ((-0.04, 0.515, 0.03), None), ((-0.80, 0.515, 0.0), {11: 1, 7: 1})],
     limbs=[(0, 1, 0.075), (1, 2, 0.045), (2, 3, 0.022), (3, 4, 0.020), (4, 5, 0.013), (6, 7, 0.009), (8, 9, 0.009), (10, 11, -0.125), (12, 13, -0.125)])


# ---- Insects ----

BEETLE = 128
#: Where each leg of the beetle leaves its body.
HIPS = {1: (0.008, 0.019, 0.006), 2: (0.014, 0.018, -0.002), 3: (0.016, 0.022, -0.005), 4: (-0.007, 0.020, -0.002), 5: (-0.005, 0.021, -0.011), 6: (0.003, 0.019, -0.020)}
KINDS["hirschkaefer"] = dict(
    **{"from": "hirschkaefer"}, parts=[1, 2, 3, 4, 5, 6, 7], turn=BEETLE, base=(0, 0.004, 0), step=0.00035, cell=0.0005, close=0.0008, unit=1e-5, triangles=(3000, 700, 110), sides=(176, 68, 24), box=[0.03, 0.055],
    hold=lambda p, part: {2: smooth(0.004, 0.009, p[:, 2]) * (part == 7), **{i + 3: 1.0 * (part == i) for i in HIPS}},
    joints={2: ((0, 0.022, 0.004), X), **{i + 3: (turned(q, BEETLE), Y) for i, q in HIPS.items()}},
    spots=[((0, 0.022, -0.018), None), ((0, 0.024, 0.008), None), ((0, 0.022, 0.028), None)], limbs=[(0, 1, 0.010), (1, 2, 0.006)],
)


def butterfly(p, moved=1):
    """Lays the butterfly flat: its head ahead and its back up. Directions aren't `moved`."""
    ahead = np.array([-0.226, 0.837, -0.498])
    up = np.array([0.62, 0.52, 0.59])
    up -= ahead * (up @ ahead)
    up /= np.linalg.norm(up)
    return (p - np.array([0.0210, 0.0705, 0.0390]) * moved) @ np.stack([np.cross(up, ahead), up, ahead], 1)


FLAPS = {6: ((0.001, 0, 0), (0, 0, 1)), 7: ((-0.001, 0, 0), (0, 0, -1))}
KINDS["tagpfauenauge"] = dict(
    **{"from": "tagpfauenauge"}, parts=[0, 1, 8], lay=butterfly, rods=[((s * 0.0008, 0.0005, 0.0095), (s * 0.0095, 0.0050, 0.0230), 0.00035, 0.00035, (40, 30, 24)) for s in (-1, 1)], base=(0, 0, 0), step=0.0003, cell=0.00045, close=0.0006, unit=1e-5, triangles=(900, 260, 40), sides=(64, 28, 12), box=[0.02, 0.05],
    flat={6: [("above", True)], 7: [("below", False)]}, rise=0.0010, hold=lambda p, part: {}, joints=FLAPS,
    spots=[((0, 0, -0.010), None), ((0, 0, 0.010), None), ((0.004, 0, 0), {6: 1}), ((0.022, 0, 0), {6: 1}), ((-0.004, 0, 0), {7: 1}), ((-0.022, 0, 0), {7: 1})], limbs=[(0, 1, 0.003), (2, 3, 0.013), (4, 5, 0.013)],
)
KINDS["hornisse"] = dict(
    **{"from": "hornisse"}, parts=[1, 2], turn=28, base=(0, 0.0205, -0.003), step=0.0003, cell=0.00045, close=0.0006, unit=1e-5, triangles=(2600, 600, 100), sides=(176, 68, 22), box=[0.02, 0.035],
    flat={3: [("above", True), ("below", False)]}, rise=0.0255, hold=lambda p, part: {}, joints={6: ((0.001, 0.0245, -0.001), (0, 0, 1)), 7: ((-0.001, 0.0245, -0.001), (0, 0, -1))},
    spots=[((0, 0.021, -0.013), None), ((0, 0.022, 0.006), None)], limbs=[(0, 1, 0.005)],
)


# ---- What they sit on ----

def tube(rings, sides, picture, cap=None):
    """A round thing along a line of (x, y, z, radius), with a lid if it has a color of its own."""
    rings = np.array(rings, float)
    a = np.linspace(0, 2 * np.pi, sides + 1)
    v = np.arange(len(rings)) / max(1, len(rings) - 1)
    out = np.stack([np.cos(a), np.zeros(sides + 1), np.sin(a)], 1)
    corner = (rings[:, None, :3] + out[None] * rings[:, None, 3:]).reshape(-1, 3)
    i = np.arange((len(rings) - 1) * (sides + 1)).reshape(-1, sides + 1)[:, :-1].ravel()
    j = i + sides + 1
    pieces = [(corner, np.concatenate([np.stack([i, j, i + 1], 1), np.stack([i + 1, j, j + 1], 1)]), np.tile(out, (len(rings), 1)), np.stack([np.tile(a / 2 / np.pi, len(rings)), np.repeat(1 - v, sides + 1)], 1) * 0.94 + 0.03, picture, 0)]
    if cap is not None:
        x, y, z, r = rings[-1]
        top = np.array([[x, y, z], *([x, y, z] + out[:-1] * r)])
        k = np.arange(sides)
        pieces.append((top, np.stack([np.zeros(sides, int), 1 + (k + 1) % sides, 1 + k], 1), np.tile([0, 1.0, 0], (sides + 1, 1)), np.vstack([[0.5, 0.5], 0.5 + 0.44 * out[:-1][:, [0, 2]]]), cap, 0))
    return pieces


def grain(wide, high, color, seed, streak):
    """Weathered wood or a stalk: long streaks along the grain."""
    rng = np.random.default_rng(seed)
    across, along = rng.random((1, wide)), rng.random((max(2, high // 10), wide))
    rows = np.linspace(0, len(along) - 1, high)
    lines = along[np.floor(rows).astype(int)] * (1 - rows % 1)[:, None] + along[np.ceil(rows).astype(int)] * (rows % 1)[:, None]
    tone = 1 + streak * (0.5 * across + 0.5 * lines + 0.3 * rng.random((high, wide)) - 0.65)
    return np.dstack([np.array(color, float)[None, None] * tone[..., None], np.full((high, wide), 255.0)])


POST = 1.35
BARK, SAWN = grain(48, 128, (128, 118, 104), 3, 0.9), grain(24, 24, (150, 138, 118), 4, 0.5)
STALK, LEAF, BLOOM = grain(16, 32, (92, 112, 66), 5, 0.4), grain(16, 32, (84, 108, 62), 6, 0.5), grain(40, 24, (146, 92, 140), 7, 1.1)
KINDS["pfahl"] = dict(base=(0, 0, 0), box=[POST, 0.1], made=lambda level: tube([(0, -0.35, 0, 0.052), (0.004, 0.5, 0.003, 0.050), (0, POST, 0, 0.047)], (12, 7, 4)[level], BARK, SAWN if level < 2 else None),
                      spots=[((0, 0, 0), None), ((0, POST, 0), None)], limbs=[(0, 1, 0.045)])


def thistle(level):
    """A stalk that forks into three, each with a green cup and a violet tuft, and long leaves with teeth."""
    sides, heads = (7, 5, 3)[level], [((0, 0.80, 0), 1.0), ((0.11, 0.66, 0.05), 0.8), ((-0.09, 0.70, -0.06), 0.7)]
    out = tube([(0, -0.1, 0, 0.0055), (0.006, 0.42, 0.004, 0.0050), (0, 0.765, 0, 0.0034)], sides, STALK)
    for (x, y, z), s in heads:
        if x:
            out += tube([(0.005, 0.42, 0.004, 0.0034), (x * 0.8, y - 0.09, z * 0.8, 0.0030), (x, y - 0.03, z, 0.0026)], max(3, sides - 2), STALK)
        out += tube([(x, y - 0.036 * s, z, 0.004), (x, y - 0.024 * s, z, 0.0150 * s), (x, y - 0.008 * s, z, 0.0165 * s), (x, y, z, 0.0120 * s)], sides, STALK)
        out += tube([(x, y - 0.002, z, 0.0090 * s), (x, y + 0.010 * s, z, 0.0150 * s), (x, y + 0.015 * s, z, 0.0100 * s)], sides, BLOOM, BLOOM)
        for i in range((26, 12, 4)[level]):
            # The threads of the bloom, a fan of narrow blades that lean outwards.
            a, lean, long = i * 2.4, 0.25 + 0.75 * (i * 0.618 % 1), (0.017 + 0.004 * (i * 0.37 % 1)) * s
            d, across = np.array([np.cos(a) * lean, 1 - 0.35 * lean, np.sin(a) * lean]), np.array([-np.sin(a), 0, np.cos(a)]) * (0.0022, 0.0035, 0.008)[level] * s
            foot = np.array([x + np.cos(a) * 0.007 * s, y + 0.006 * s, z + np.sin(a) * 0.007 * s])
            out.append((np.array([foot - across, foot + across, foot + d * long]), np.array([[0, 1, 2]]), np.tile([0, 1.0, 0], (3, 1)), np.array([[0.2, 0.9], [0.8, 0.9], [0.5, 0.1]]), BLOOM, 0))
    for i in range((9, 7, 4)[level]):
        a, y, long = i * 2.4, 0.06 + 0.07 * i * (1 if level < 2 else 2), 0.20 - 0.013 * i
        d, across = np.array([np.cos(a), 0.45, np.sin(a)]), np.array([-np.sin(a), 0, np.cos(a)])
        p = np.array([[0, y, 0], [0, y, 0] + d * long * 0.45 + across * long * 0.13, [0, y, 0] + d * long * 0.45 - across * long * 0.13, [d[0] * long, y + 0.28 * long, d[2] * long]])
        out.append((p, np.array([[0, 1, 2], [1, 3, 2]]), np.tile([0, 1.0, 0], (4, 1)), np.array([[0.5, 0.05], [0.1, 0.5], [0.9, 0.5], [0.5, 0.95]]), LEAF, 0))
    return out


KINDS["distel"] = dict(base=(0, 0, 0), box=[0.82, 0.25], made=thistle, spots=[((0, 0, 0), None), ((0, 0.8, 0), None), ((0.11, 0.66, 0.05), None), ((0, 0.42, 0), None), ((-0.09, 0.70, -0.06), None)], limbs=[(0, 1, 0.012), (3, 2, 0.010), (3, 4, 0.010)])
KINDS["stamm"] = dict(
    **{"from": "hirschkaefer"}, parts=[0], turn=BEETLE, base=(0, 0.001, -0.012), size=5, step=0.0008, cell=0.0011, close=0.002, triangles=(1800, 500, 90), sides=(180, 80, 28), box=[0.06, 0.55],
    hold=lambda p, part: {}, spots=[((0, 0.004, -0.045), None), ((0, 0.004, 0.022), None)], limbs=[(0, 1, 0.020)],
)
