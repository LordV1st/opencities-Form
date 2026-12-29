"""A roebuck in its summer coat, Capreolus capreolus, standing and watching. 67 cm high at the shoulder.

Sizes: shoulder 60 to 75 cm, the croup a little higher, trunk and head 95 to 135 cm. Antlers of an adult buck: three points on each side, 20 to 23 cm.
Form and colors are estimated from such sizes and descriptions, not measured on one animal.

    python site/scripts/blender/tier_reh.py reh-roh.glb       # about four minutes
    node eigene-seite/rundum.mjs reh-roh.glb reh
"""
import sys

import numpy as np
from scipy.ndimage import gaussian_filter

from tier_kit import Flesh, Frame, chain, leaning, loft, mix, near, tones
from denkmal_kit import Clay, cloud, egg, empty, limb, path, smooth, turned
from tier_packen import ball, dressed, save

#: The trunk, from the rump to the shoulder: along, height of the back, height of the belly, half of its width.
TRUNK = [[-0.357, 0.586, 0.566, 0.008], [-0.354, 0.606, 0.548, 0.024], [-0.346, 0.628, 0.520, 0.040], [-0.330, 0.652, 0.494, 0.054], [-0.300, 0.673, 0.474, 0.067], [-0.24, 0.693, 0.458, 0.077], [-0.18, 0.698, 0.457, 0.081], [-0.10, 0.689, 0.441, 0.086], [-0.01, 0.674, 0.417, 0.094],
         [0.08, 0.667, 0.402, 0.094], [0.15, 0.674, 0.396, 0.085], [0.205, 0.680, 0.402, 0.075], [0.240, 0.670, 0.413, 0.067], [0.270, 0.655, 0.428, 0.059], [0.296, 0.632, 0.449, 0.049], [0.314, 0.605, 0.474, 0.037], [0.324, 0.578, 0.502, 0.024], [0.328, 0.555, 0.525, 0.009]]
#: The head turns a little to its left, as if it had heard something.
NECK = Frame((0.222, 0, 0.560), (0.366, 0.014, 0.880), up=(-1, 0, 0))
YAW = 0.30
HEAD = Frame((0.346, 0.010, 0.900), (0.346 + 0.21 * np.cos(YAW) * 0.89, 0.010 + 0.21 * np.sin(YAW) * 0.89, 0.900 - 0.21 * 0.456))
FACE = [[-0.016, 0.004, 0.008, 0.006], [-0.011, 0.016, 0.020, 0.017], [0.0, 0.026, 0.030, 0.027], [0.026, 0.038, 0.044, 0.036], [0.055, 0.0415, 0.052, 0.0395], [0.082, 0.0385, 0.0525, 0.0385], [0.106, 0.0335, 0.047, 0.0330], [0.132, 0.0275, 0.0385, 0.0265], [0.158, 0.0235, 0.0315, 0.0225], [0.182, 0.0212, 0.0262, 0.0212], [0.197, 0.0172, 0.0215, 0.0188], [0.206, 0.0090, 0.0135, 0.0120]]
#: The middle of an eye in the head's frame, and its size.
EYE, BALL = (0.084, 0.0300, 0.0130), 0.0152

FORE = [[0.190, 0.064, 0.440, 0.030], [0.194, 0.063, 0.385, 0.0245], [0.200, 0.060, 0.325, 0.0178], [0.205, 0.057, 0.275, 0.0138], [0.209, 0.056, 0.252, 0.0152], [0.206, 0.055, 0.226, 0.0121], [0.203, 0.054, 0.160, 0.0100], [0.202, 0.053, 0.095, 0.0105], [0.203, 0.053, 0.070, 0.0126], [0.213, 0.053, 0.047, 0.0104], [0.222, 0.053, 0.030, 0.0118]]
HIND = [[-0.150, 0.070, 0.465, 0.040], [-0.190, 0.070, 0.405, 0.0335], [-0.245, 0.066, 0.348, 0.0225], [-0.295, 0.061, 0.303, 0.0165], [-0.318, 0.058, 0.276, 0.0165], [-0.318, 0.056, 0.240, 0.0130], [-0.310, 0.054, 0.165, 0.0108], [-0.303, 0.053, 0.095, 0.0113], [-0.301, 0.053, 0.072, 0.0132], [-0.289, 0.053, 0.048, 0.0108], [-0.279, 0.053, 0.030, 0.0122]]
#: How far each foot stands ahead, and which side it is on.
STAND = {"fore": ((1, 0.045), (-1, -0.035)), "hind": ((1, -0.050), (-1, 0.050))}


def legs():
    """Every leg as rows of [x, y, z, radius], from the body to the hoof."""
    for kind, rows, top in (("fore", FORE, 0.47), ("hind", HIND, 0.56)):
        for side, by in STAND[kind]:
            yield kind, side, leaning([[x, y * side, z, r] for x, y, z, r in rows], by, top)


def body(cell=0.003):
    c = Flesh((-0.42, -0.17, -0.004), (0.60, 0.20, 1.08), cell)
    c.add(loft(Frame((0, 0, 0), (1, 0, 0)), [[x, hi, -lo, w] for x, hi, lo, w in TRUNK]))
    c.add(loft(NECK, [[-0.110, 0.020, 0.030, 0.020], [-0.095, 0.048, 0.060, 0.038], [-0.065, 0.075, 0.086, 0.055], [-0.03, 0.088, 0.098, 0.063], [0.04, 0.078, 0.094, 0.059], [0.10, 0.062, 0.077, 0.050], [0.165, 0.050, 0.058, 0.0415], [0.235, 0.043, 0.049, 0.0365], [0.295, 0.041, 0.044, 0.034], [0.345, 0.030, 0.034, 0.029]], 2.0), 0.05)
    # The breast between neck and forelegs.
    c.add(egg((0.245, 0, 0.525), (0.060, 0.050, 0.100), turned(0, 14, 0)), 0.04)
    for s in (-1, 1):
        # Shoulder blade, upper arm and the muscle behind it.
        c.add(limb((0.200, 0.040 * s, 0.640), (0.272, 0.052 * s, 0.515), 0.027, 0.031), 0.04)
        c.add(limb((0.272, 0.053 * s, 0.508), (0.200, 0.061 * s, 0.452), 0.031, 0.030), 0.035)
        c.add(egg((0.205, 0.054 * s, 0.530), (0.062, 0.031, 0.082), turned(0, -25, 0)), 0.035)
        # Croup, thigh and the muscle that runs down the back of it.
        c.add(egg((-0.225, 0.048 * s, 0.575), (0.112, 0.042, 0.100), turned(0, -18, 0)), 0.035)
        c.add(egg((-0.205, 0.056 * s, 0.500), (0.092, 0.038, 0.104), turned(0, 30, 0)), 0.035)
        c.add(limb((-0.318, 0.040 * s, 0.560), (-0.262, 0.056 * s, 0.425), 0.034, 0.022), 0.035)
        c.add(egg((-0.150, 0.060 * s, 0.482), (0.048, 0.028, 0.055), turned(0, 30, 0)), 0.035)
        # The point of the hip under the skin, and the hollow flank behind the ribs.
        c.add(egg((-0.150, 0.052 * s, 0.655), (0.030, 0.018, 0.018)), 0.03)
        c.press((-0.20, -0.17, 0.44), (-0.02, 0.17, 0.66), lambda x, y, z, s=s: 0.0055 * np.exp(-((x + 0.108 + 0.25 * (z - 0.56)) / 0.030) ** 2 - ((z - 0.565) / 0.055) ** 2) * (y * s > 0))
    for kind, s, rows in legs():
        c.add(chain(rows), 0.042 if kind == "hind" else 0.032)
    # Skin and hair even out what lies below, on the trunk and the neck. The legs stay lean.
    soft = gaussian_filter(c.f, 0.009 / cell)
    c.f += (soft - c.f) * smooth(0.40, 0.47, c.ax[2])[None, None, :]
    muscles(c)
    c.add(loft(HEAD, FACE, 2.15), 0.022)
    for kind, s, rows in legs():
        p = np.array(rows)
        if kind == "hind":
            # The heel bone and the tendon above it, with the hollow in front.
            heel = p[4, :3] + (-0.024, 0, 0.030)
            c.add(limb(p[4, :3] + (-0.004, 0, 0), heel, 0.0125, 0.0088), 0.012)
            c.add(chain([[*heel, 0.0072], [*(p[2, :3] + (-0.044, 0, 0.022)), 0.0085], [*(p[1, :3] + (-0.052, 0, 0.030)), 0.0190]]), 0.014)
            # The skin spans the hollow between bone and tendon.
            c.add(egg((heel + p[2, :3]) / 2 + (-0.006, 0, 0.010), (0.062, 0.0062, 0.024), turned(0, -50, 0)), 0.012)
        else:
            c.add(egg(p[4, :3] + (0.004, 0, 0.0), (0.0116, 0.0122, 0.024)), 0.012)
            c.add(egg(p[4, :3] + (-0.011, 0, 0.006), (0.009, 0.0085, 0.012)), 0.008)
        # Dewclaws behind the fetlock.
        for t in (-1, 1):
            q = p[8, :3] + (-0.0125, 0.0070 * t, -0.006)
            c.add(limb(q, q + (-0.004, 0.001 * t, -0.012), 0.0046, 0.0026), 0.003)
    hooves(c)
    face(c)
    ears(c)
    # What makes him a buck.
    c.add(chain([[-0.115, 0, 0.440, 0.010], [-0.070, 0, 0.422, 0.0120], [-0.040, 0, 0.404, 0.0075]]), 0.035)
    return c


#: What shows under a summer coat, seen from the side: a line through spots of [along, up], how wide it is and how deep. Less than 0 is a ridge.
FORMS = [
    # The shoulder: the edge behind it, the ridge of the blade, the hollow before it, and its point.
    ([[0.108, 0.640], [0.112, 0.560], [0.142, 0.480], [0.168, 0.445]], 0.015, 0.0060), ([[0.150, 0.655], [0.190, 0.605], [0.236, 0.545]], 0.009, -0.0032),
    ([[0.205, 0.672], [0.250, 0.605], [0.280, 0.545]], 0.012, 0.0045), ([[0.176, 0.560], [0.206, 0.505], [0.232, 0.470]], 0.008, 0.0030), ([[0.268, 0.520], [0.276, 0.508]], 0.018, -0.0035),
    # The elbow, and the long muscles of the forearm.
    ([[0.152, 0.462], [0.158, 0.446]], 0.012, -0.0045), ([[0.206, 0.425], [0.206, 0.325]], 0.0045, 0.0018),
    # The end of the ribs, and the fold of skin from the belly to the knee.
    ([[-0.092, 0.610], [-0.062, 0.520], [-0.005, 0.455]], 0.011, 0.0022), ([[-0.140, 0.462], [-0.098, 0.470], [-0.055, 0.452]], 0.010, -0.0055), ([[-0.120, 0.505], [-0.085, 0.500]], 0.018, 0.0040),
    # The thigh: its front edge, the furrow between its two large muscles, the knee, and the furrow down the shank.
    ([[-0.190, 0.640], [-0.172, 0.560], [-0.178, 0.490]], 0.012, 0.0042), ([[-0.312, 0.610], [-0.292, 0.520], [-0.252, 0.415]], 0.0095, 0.0052), ([[-0.250, 0.600], [-0.236, 0.520], [-0.205, 0.450]], 0.012, 0.0024),
    ([[-0.132, 0.470], [-0.140, 0.448]], 0.014, -0.0045), ([[-0.192, 0.432], [-0.240, 0.372], [-0.285, 0.318]], 0.0055, 0.0024), ([[-0.150, 0.662], [-0.156, 0.650]], 0.013, -0.0040),
    # The furrow along the windpipe, and the one that parts the neck above it.
    ([[0.352, 0.848], [0.330, 0.760], [0.300, 0.660], [0.292, 0.590]], 0.0095, 0.0040), ([[0.312, 0.850], [0.268, 0.760], [0.222, 0.690]], 0.014, 0.0030),
]


def muscles(c):
    """Presses the forms of `FORMS` into both flanks. The ribs only hint at themselves, and the spine lies between two long muscles."""
    for spots, wide, deep in FORMS:
        line = np.array([q[0] for q in path([(x, 0, z) for x, z in spots], [wide] * len(spots), 6)])[:, [0, 2]]
        lo, hi = line.min(0) - 3 * wide, line.max(0) + 3 * wide

        def field(x, y, z, line=line, wide=wide, deep=deep):
            best, along = np.full(np.broadcast_shapes(x.shape, z.shape), 9.0, np.float32), 0.0
            for i, (a, b) in enumerate(zip(line, line[1:])):
                d = b - a
                t = np.clip(((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d @ d), 0, 1)
                off = (x - a[0] - t * d[0]) ** 2 + (z - a[1] - t * d[1]) ** 2
                along = np.where(off < best, (i + t) / (len(line) - 1), along)
                best = np.minimum(best, off)
            # A line runs out softly at both ends. A short one is only a bump.
            ends = 1 if len(spots) < 3 else np.sin(np.pi * np.clip(along, 0.04, 0.96)) ** 0.7
            return 1.35 * deep * ends * np.exp(-best / (1.35 * wide) ** 2) * smooth(0.006, 0.022, np.abs(y))
        c.press((lo[0], -0.17, lo[1]), (hi[0], 0.17, hi[1]), field)
    c.press((-0.12, -0.17, 0.44), (0.13, 0.17, 0.66), lambda x, y, z: 0.0006 * np.cos((x + 0.32 * (z - 0.54)) * 2 * np.pi / 0.027) * smooth(-0.095, -0.05, x) * smooth(0.115, 0.075, x) * smooth(0.455, 0.49, z) * smooth(0.635, 0.59, z) * smooth(0.02, 0.05, np.abs(y)))
    c.press((-0.28, -0.05, 0.60), (0.16, 0.05, 0.74), lambda x, y, z: (0.0026 * np.exp(-((np.abs(y) - 0.017) / 0.008) ** 2) - 0.0022 * np.exp(-(y / 0.007) ** 2)) * smooth(-0.27, -0.20, x) * smooth(0.15, 0.08, x))


def hooves(c):
    for kind, s, rows in legs():
        x, y, z, r = rows[-1]
        for t in (-1, 1):
            # Each claw is a wedge: steep in front, long below, pointed ahead.
            for i in range(9):
                u = i / 8
                high = 0.0185 - 0.0128 * u ** 0.9
                c.add(egg((x - 0.005 + 0.033 * u, y + t * (0.0078 - 0.0038 * u ** 2), high * 0.94), (0.0100, 0.0080 - 0.0043 * u ** 1.5, high)), 0.003)
        c.cut(limb((x + 0.004, y, 0.004), (x + 0.045, y, 0.006), 0.0010, 0.0020), 0.002)
        # Flat below.
    c.f[:, :, c.ax[2] < 0.0] = 0.05


#: Half the size of the opening between the lids: into the head, along it, and up.
OPEN = (0.0085, 0.0128, 0.0082)


def gaze(s):
    """The middle of the opening between the lids and the way an eye looks: a pointed oval that leans down toward the nose."""
    e, way = np.array(HEAD.at(EYE[0], EYE[1] * s, EYE[2])), HEAD.d * 0.36 + HEAD.side * 0.93 * s + HEAD.up * 0.08
    return e + way * 0.0135, Frame(tuple(e), tuple(e + way)).turn() @ turned(-14 * s, 0, 0)


def lids(p, s):
    """How far spots are from the middle of an eye: 1 is the edge of the lids."""
    out, look = gaze(s)
    q = (p - out) @ look / np.array(OPEN)
    return np.where(np.abs(q[:, 0]) < 1.6, np.hypot(q[:, 1], q[:, 2]), 9)


def face(c):
    m = HEAD.turn()
    for s in (-1, 1):
        # Cheek, brow and the bone below the eye.
        c.add(egg(HEAD.at(0.066, 0.027 * s, -0.018), (0.030, 0.014, 0.026), m), 0.014)
        e = HEAD.at(EYE[0], EYE[1] * s, EYE[2])
        c.add(egg(e, (0.0205, 0.0140, 0.0170), m @ turned(0, 12, -14 * s)), 0.013)
        c.run([HEAD.at(0.070, 0.036 * s, 0.021), HEAD.at(0.086, 0.0385 * s, 0.0265), HEAD.at(0.103, 0.032 * s, 0.0225)], [0.0030, 0.0040, 0.0025], 0.010)
        out, look = gaze(s)
        c.cut(egg(out, OPEN, look), 0.0025)
        c.cut(limb(HEAD.at(0.1010, 0.0385 * s, 0.0062), HEAD.at(0.1085, 0.0345 * s, 0.0015), 0.0018, 0.0008), 0.004)
        # Nostrils: round in front, with a slit that curls back and up.
        c.add(egg(HEAD.at(0.199, 0.0095 * s, 0.0030), (0.0115, 0.0085, 0.0095), m), 0.005)
        c.cut(egg(HEAD.at(0.2070, 0.0100 * s, 0.0055), (0.0070, 0.0038, 0.0048), m @ turned(0, -25, 30 * s)), 0.0015)
        c.run([HEAD.at(0.2060, 0.0120 * s, 0.0060), HEAD.at(0.2020, 0.0160 * s, 0.0070), HEAD.at(0.1965, 0.0184 * s, 0.0050)], [0.0024, 0.0016, 0.0007], 0.001, away=True)
        # The mouth runs back along the muzzle and turns down a little at its corner.
        c.run([HEAD.at(0.2085, 0.0015 * s, -0.0090), HEAD.at(0.2010, 0.0125 * s, -0.0095), HEAD.at(0.1850, 0.0185 * s, -0.0098), HEAD.at(0.1650, 0.0205 * s, -0.0095), HEAD.at(0.1520, 0.0225 * s, -0.0115)], [0.0011, 0.0013, 0.0013, 0.0012, 0.0006], 0.0025, away=True)
    c.add(egg(HEAD.at(0.190, 0, -0.0165), (0.015, 0.0125, 0.0070), m), 0.006)
    c.cut(limb(HEAD.at(0.2125, 0, -0.0085), HEAD.at(0.2110, 0, 0.0010), 0.0010, 0.0007), 0.002)
    # The two stumps the antlers stand on.
    for s in (-1, 1):
        c.add(limb(HEAD.at(0.044, 0.017 * s, 0.030), HEAD.at(0.036, 0.021 * s, 0.052), 0.0135, 0.0115), 0.010)


def ear(s):
    """The frame of an ear: along it, across, and out of its opening."""
    root = np.array(HEAD.at(0.022, 0.027 * s, 0.016))
    tip = root + 0.142 * (HEAD.up * 0.80 + HEAD.side * 0.60 * s - HEAD.d * 0.12)
    # The opening looks ahead and a little out.
    return Frame(tuple(root), tuple(tip), up=tuple(HEAD.d * 0.86 + HEAD.side * 0.42 * s))


def ears(c):
    for s in (-1, 1):
        f = ear(s)
        c.add(limb(HEAD.at(0.030, 0.022 * s, 0.006), f.at(0.012, 0, -0.004), 0.017, 0.0125), 0.014)
        outer = loft(f, [[0.002, 0.012, 0.015, 0.0130], [0.024, 0.012, 0.0200, 0.0205], [0.055, 0.010, 0.0205, 0.0285], [0.080, 0.007, 0.0175, 0.0302], [0.105, 0.005, 0.0127, 0.0248], [0.128, 0.003, 0.0078, 0.0140], [0.142, 0.0015, 0.004, 0.0040]], 2.0)
        inner = loft(f, [[0.014, 0.030, 0.0100, 0.0100], [0.032, 0.036, 0.0165, 0.0180], [0.055, 0.040, 0.0170, 0.0252], [0.080, 0.038, 0.0140, 0.0268], [0.105, 0.034, 0.0092, 0.0214], [0.126, 0.028, 0.0045, 0.0108], [0.137, 0.024, 0.0016, 0.0030]], 2.0)
        c.bowl(outer, inner, 0.004, 0.008)


def antlers(cell=0.0012):
    """Three points on each side: the beam, a point ahead halfway up and one back near the top. Pearls grow on the lower half, and a ruffled ring sits at the foot."""
    lo, hi = np.array(HEAD.at(0.04, 0, 0.04)) - (0.13, 0.13, 0.03), np.array(HEAD.at(0.04, 0, 0.04)) + (0.13, 0.13, 0.25)
    c = Clay(lo, hi, cell)
    rng = np.random.default_rng(4)
    for s in (-1, 1):
        # `v` runs along the antler, which leans back from the forehead by 22 degrees.
        def at(s_, u, v): return HEAD.at(s_ - 0.40 * (v - 0.05), u * s, 0.05 + 0.93 * (v - 0.05))
        beam = [at(0.036, 0.021, 0.050), at(0.040, 0.026, 0.085), at(0.050, 0.035, 0.125), at(0.054, 0.043, 0.165), at(0.044, 0.046, 0.205), at(0.036, 0.044, 0.248 - 0.004 * s)]
        thick = [0.0125, 0.0108, 0.0098, 0.0082, 0.0060, 0.0014]
        c.run(beam, thick, 0.004, 8)
        front = [at(0.054, 0.040, 0.148), at(0.072, 0.045, 0.168), at(0.086, 0.048, 0.200)]
        c.run(front, [0.0078, 0.0058, 0.0012], 0.006, 8)
        back = [at(0.046, 0.046, 0.194), at(0.026, 0.050, 0.206), at(0.006, 0.053, 0.226 + 0.003 * s)]
        c.run(back, [0.0060, 0.0044, 0.0011], 0.005, 8)
        # The ring at the foot.
        ring, up = np.array(beam[0]) + HEAD.up * 0.004, HEAD.up
        for i in range(26):
            a = 2 * np.pi * i / 26
            q = ring + (HEAD.d * np.cos(a) + HEAD.side * np.sin(a)) * (0.0142 + 0.0034 * rng.random())
            c.add(limb(q - up * (0.001 + 0.003 * rng.random()), q + up * (0.002 + 0.004 * rng.random()), 0.0026 + 0.0022 * rng.random(), 0.0018), 0.0012)
        # Pearls, thickest on the inner side near the foot.
        spots = path(beam, thick, 40)
        for i in range(330):
            t = rng.random() ** 1.6 * 0.66
            q, r = spots[int(t * (len(spots) - 1))]
            a = rng.random() * 2 * np.pi
            q = np.array(q) + (HEAD.d * np.cos(a) + HEAD.side * np.sin(a)) * r * 1.02
            c.add(egg(q, np.full(3, (0.0011 + 0.0016 * rng.random()) * (1.15 - t))), 0.0008)
    # Long grooves between the pearls.
    c.f += 0.0005 * np.abs(cloud(c.ax[0][:, None, None], c.ax[1][None, :, None], c.ax[2][None, None, :] * 0.16, 0.0036, 3))
    return c


# ---- Coat ----

#: Colors of the coat in daylight, as they appear in descriptions of the summer coat: fox red to yellowish red, the face grayish, the patch on the rump yellowish white.
BACK, FLANK, LIMB, BELLY, PATCH = "#774a30", "#956544", "#a87e5a", "#c4a888", "#ded0b4"
BROW, CHEEK, SNOUT, LIP, WHITE = "#64493a", "#9c7859", "#7f624c", "#241d1a", "#ddd5c8"
EAR, RIM, INSIDE, HORN, SKIN = "#77593f", "#33271f", "#d8c4a6", "#2b2320", "#1b1615"


def coat(p, n):
    """What grows at the spots `p` with the outward directions `n`: the color, the length of the hair in meters, and the way it lies. Bare spots have no hair."""
    x, y, z = p.T
    N = len(p)
    color, long, way = np.empty((N, 3), np.float32), np.full(N, 0.013, np.float32), np.empty((N, 3), np.float32)
    # Trunk and neck: darker along the spine, lighter toward the belly.
    top = smooth(-0.35, 0.85, n[:, 2])
    color[:] = mix(tones(FLANK), tones(BACK), top)
    color[:] = mix(color, tones(LIMB), smooth(0.50, 0.36, z))
    under = smooth(-0.35, -0.85, n[:, 2]) * smooth(0.52, 0.44, z) * smooth(0.36, 0.40, z)
    inner = smooth(0.25, 0.8, -n[:, 1] * np.sign(y)) * smooth(0.50, 0.42, z) * smooth(0.10, 0.20, z) * smooth(0.012, 0.03, np.abs(y))
    color[:] = mix(color, tones(BELLY), np.maximum(under, 0.85 * inner))
    way[:] = [-1, 0, -0.28]
    long += 0.006 * under
    # Neck: the hair runs down it, with a lighter throat.
    ns, nu, nv = NECK.into(x, y, z)
    neck = smooth(-0.02, 0.16, ns) * smooth(0.150, 0.080, np.hypot(nu, nv))
    way[:] = mix(way, np.array([-0.45, 0, -1.0]), neck)
    color[:] = mix(color, tones("#a88466"), 0.55 * neck * smooth(0.1, -1.1, nv / np.maximum(np.hypot(nu, nv), 1e-4)))
    # Legs: short hair that runs down, and a dark tuft outside on the hind legs, over a scent gland.
    leg = smooth(0.46, 0.37, z)
    way[:] = mix(way, np.array([-0.12, 0, -1.0]), leg)
    long = mix(long, 0.0065, leg)
    for kind, s, rows in legs():
        q = np.array(rows)
        if kind == "hind":
            g = q[5, :3] * 0.72 + q[6, :3] * 0.28 + (-0.004, 0.011 * s, 0)
            tuft = near(p, g, (0.010, 0.010, 0.020))
            color[:] = mix(color, tones("#4b2f1e"), 0.8 * tuft)
            long = mix(long, 0.010, tuft)
        color[:] = mix(color, tones("#8d6644"), 0.45 * smooth(0.10, 0.05, z) * near(p, q[8, :3], (0.05, 0.03, 0.06)))
    # The patch on the rump, shaped like a kidney, with longer hair that stands out.
    patch = smooth(1.15, 0.85, np.sqrt((y / 0.066) ** 2 + ((z - 0.566 - 7.5 * y ** 2) / 0.041) ** 2)) * smooth(-0.30, -0.325, x) * smooth(-0.05, 0.3, -n[:, 0])
    color[:] = mix(color, tones(PATCH), patch)
    long = mix(long, 0.021, patch)
    way[:] = mix(way, np.stack([np.full(N, -0.6), np.sign(y) * 0.45, np.full(N, -0.55)], 1), patch)
    # The brush of a buck.
    brush = near(p, (-0.050, 0, 0.408), (0.045, 0.022, 0.022))
    color[:], long = mix(color, tones("#b98d5e"), brush), mix(long, 0.026, brush)
    way[:] = mix(way, np.array([0.25, 0, -1.0]), brush)
    # Head: the hair runs from the nose to the back.
    hs, hu, hv = HEAD.into(x, y, z)
    head = smooth(-0.030, 0.012, hs) * smooth(0.085, 0.070, np.hypot(hu, hv)) * (z > 0.74)
    face_ = tones(CHEEK) * np.ones((N, 1), np.float32)
    face_ = mix(face_, tones(BROW), smooth(0.004, 0.030, hv) * smooth(0.135, 0.09, hs))
    face_ = mix(face_, tones(SNOUT), smooth(0.10, 0.15, hs) * smooth(-0.012, 0.006, hv))
    face_ = mix(face_, tones("#c9a57c"), smooth(-0.012, -0.032, hv) * smooth(0.02, 0.05, hs))
    for s in (-1, 1):
        e = np.array(HEAD.at(EYE[0], EYE[1] * s * 1.25, EYE[2]))
        r = np.linalg.norm(p - e, axis=1)
        face_ = mix(face_, tones("#c0a07c"), 0.35 * smooth(0.027, 0.019, r))
        face_ = mix(face_, tones(SKIN), smooth(1.62, 1.34, lids(p, s)))
        # The scent gland ahead of the eye.
        face_ = mix(face_, tones("#4a362a"), 0.6 * near(p, HEAD.at(0.105, 0.035 * s, 0.004), (0.009, 0.007, 0.005)))
    # A black nose, a dark band from it to the corner of the mouth, white beside the nose and on the chin.
    chin = smooth(0.150, 0.170, hs) * smooth(-0.0105, -0.0150, hv)
    side = smooth(0.176, 0.186, hs) * smooth(0.0115, 0.0145, np.abs(hu)) * smooth(-0.004, 0.0, hv) * smooth(0.016, 0.010, hv)
    band = smooth(0.158, 0.172, hs) * smooth(0.0060, 0.0030, np.abs(hv + 0.0085)) * smooth(0.202, 0.195, hs)
    # Below the nose the lip is white too.
    chin = np.maximum(chin, smooth(0.180, 0.188, hs) * smooth(-0.0055, -0.0085, hv))
    face_ = mix(face_, tones(WHITE), np.maximum(chin, 0.42 * side))
    face_ = mix(face_, tones(LIP), 0.9 * band)
    nose = smooth(0.1885, 0.1925, hs + 0.35 * np.minimum(hv - 0.004, 0.004) - 0.18 * np.abs(hu)) * smooth(-0.0095, -0.0075, hv)
    face_ = mix(face_, tones("#241f1e"), nose)
    color[:] = mix(color, face_, head * smooth(-0.045, 0.045, hs + 0.6 * np.minimum(hv + 0.02, 0) + 0.010 * cloud(x, y, z, 0.012, 5)))
    way[:] = mix(way, -HEAD.d, head * smooth(0.012, 0.04, hs))
    bald = nose
    short = mix(mix(np.full(N, 0.0085, np.float32), 0.0045, smooth(0.05, 0.11, hs)), 0.0028, smooth(0.13, 0.17, hs))
    long = mix(long, short, head)
    # Around the lids it is very short.
    for s in (-1, 1):
        long = mix(long, 0.0024, smooth(2.8, 1.5, lids(p, s)))
    for s in (-1, 1):
        bald = np.maximum(bald, smooth(1.52, 1.36, lids(p, s)))
    # Ears: gray-brown outside with a dark rim, long light hair inside.
    for s in (-1, 1):
        f = ear(s)
        es, eu, ev = f.into(x, y, z)
        on = smooth(0.012, 0.030, es) * smooth(0.040, 0.034, np.abs(eu)) * smooth(0.036, 0.028, np.abs(ev)) * smooth(0.156, 0.150, es)
        within = smooth(0.15, 0.55, n @ f.up) * smooth(0.020, 0.042, es)
        wide = np.interp(es, [0.024, 0.055, 0.080, 0.105, 0.128, 0.142], [0.0205, 0.0285, 0.0302, 0.0248, 0.0140, 0.0040])
        edge = smooth(0.0060, 0.0010, wide - np.abs(eu)) * smooth(0.034, 0.060, es)
        shell = mix(mix(tones(EAR), tones(INSIDE), within[:, None] * np.ones((1, 3))), tones("#b08d77"), 0.35 * within * smooth(0.6, 0.0, np.abs(eu) / wide))
        color[:] = mix(color, mix(shell, tones(RIM), 0.85 * edge), on)
        long = mix(long, mix(np.full(N, 0.0055, np.float32), 0.016, within * smooth(0.11, 0.05, es)), on)
        out = f.d[None, :] + within[:, None] * np.sign(eu)[:, None] * -0.35 * f.side[None, :]
        way[:] = mix(way, out, on)
        bald = bald * (1 - on)
    # Hooves and dewclaws are bare horn.
    for kind, s, rows in legs():
        fx, fy, fz, fr = rows[-1]
        line = 0.0305 - 0.30 * (x - fx + 0.006)
        hoof = smooth(0.0022, -0.0010, z - line) * (np.abs(y - fy) < 0.03) * (np.abs(x - fx - 0.01) < 0.06)
        q = np.array(rows[8][:3])
        for t in (-1, 1):
            hoof = np.maximum(hoof, near(p, q + (-0.0160, 0.0078 * t, -0.0140), (0.0062, 0.0050, 0.0080)))
        color[:] = mix(color, tones(HORN), hoof)
        bald = np.maximum(bald, hoof)
    stump = np.zeros(N, np.float32)
    for s in (-1, 1):
        stump = np.maximum(stump, near(p, HEAD.at(0.038, 0.021 * s, 0.047), (0.016, 0.016, 0.014)))
    color[:] = mix(color, tones(BROW), stump)
    way[:] = mix(way, HEAD.up, 0.8 * stump)
    return color, long * (1 - bald), way


def fine(p):
    """How finely the light model has to follow each spot: 1 on the face and the ears, 0.35 on the feet, and 0 on the trunk."""
    s, u, v = HEAD.into(*p.T)
    eyes = np.minimum(lids(p, 1), lids(p, -1))
    return np.maximum.reduce([0.5 * smooth(-0.03, 0.02, s) * (p[:, 2] > 0.74), 0.8 * smooth(0.16, 0.19, s) * (p[:, 2] > 0.7), smooth(3.0, 2.0, eyes), 0.35 * smooth(0.10, 0.07, p[:, 2])])


def horn(p, n):
    """The color of the antlers: dark brown in the grooves and at the foot, polished light at the tips."""
    s, u, v = HEAD.into(*p.T)
    tip = smooth(0.13, 0.25, v)
    c = mix(tones("#43352a"), tones("#84715a"), smooth(0.05, 0.17, v))
    c = mix(c, tones("#d9cba9"), tip ** 1.6)
    streak = cloud(p[:, 0], p[:, 1], p[:, 2] * 0.12, 0.0022, 7)
    return c * (1 + 0.22 * streak[:, None] * (1 - tip[:, None]))


def iris(u, v):
    """Dark brown with a wide pupil that lies flat, as deer have it."""
    r, a = np.hypot(u, v), np.arctan2(v, u)
    ray = cloud(np.cos(a) * 3, np.sin(a) * 3, r * 0.6, 0.22, 3)
    c = mix(tones("#24150b"), tones("#120b07"), smooth(0.40, 0.75, r)) * (1 + 0.35 * ray[:, None])
    pupil = smooth(1.12, 0.92, (np.abs(u / 0.58) ** 2.6 + np.abs(v / 0.34) ** 2.6) ** (1 / 2.6))
    c = mix(c, tones("#05060a"), pupil)
    return np.clip(mix(c, tones("#0d0907"), smooth(0.80, 0.92, r)), 0, 1)


def build(file, cell=0.0016, size=2048):
    empty()
    coat_ = dressed(body(cell).mesh("body", 2), 60000, size, "fell", coat, 0.85, fine=fine, groom=1)
    horns = dressed(antlers(0.0007).mesh("antlers", 0), 12000, size // 2, "gehoern", horn, 0.66, reach=0.0015)
    eyes = [ball(f"auge-{name}", HEAD.at(EYE[0], EYE[1] * s, EYE[2]), gaze(s)[1], BALL, iris) for s, name in ((-1, "rechts"), (1, "links"))]
    save(file, [coat_, horns, *eyes], -35)


if __name__ == "__main__":
    build(sys.argv[1])
