"""A grey heron, Ardea cinerea, standing on the bank and watching the water. 87 cm high as it stands.

Sizes: 84 to 102 cm from the bill to the tail, bill 10 to 13 cm, the lower part of the leg 13 to 17 cm. Form and colors are estimated from such sizes and descriptions, not measured on one animal.

    python site/scripts/blender/tier_graureiher.py graureiher-roh.glb       # about two minutes
    node eigene-seite/rundum.mjs graureiher-roh.glb graureiher
"""
import sys

import numpy as np

from tier_kit import Flesh, Frame, chain, follow, loft, mix, near, tones, unit, units
from denkmal_kit import cloud, egg, empty, limb, path, smooth, turned
from tier_feder import Coat, feathers, plain
from tier_packen import ball, dressed, hairs, save

BODY = Frame((-0.215, 0, 0.375), (0.145, 0, 0.520))
TRUNK = [[0.000, 0.012, 0.012, 0.012], [0.020, 0.030, 0.028, 0.028], [0.060, 0.048, 0.046, 0.045], [0.130, 0.066, 0.068, 0.062], [0.210, 0.073, 0.080, 0.071], [0.280, 0.068, 0.082, 0.070], [0.340, 0.054, 0.070, 0.058], [0.380, 0.034, 0.050, 0.040], [0.402, 0.010, 0.020, 0.016]]
NECK = [[0.090, 0, 0.495, 0.054], [0.142, 0, 0.525, 0.046], [0.176, 0, 0.575, 0.0360], [0.174, 0, 0.638, 0.0285], [0.142, 0, 0.695, 0.0240], [0.112, 0, 0.750, 0.0218], [0.108, 0, 0.802, 0.0210], [0.130, 0.002, 0.842, 0.0190]]
YAW = 0.22
HEAD = Frame((0.112, 0, 0.850), (0.112 + 0.1 * np.cos(YAW), 0.1 * np.sin(YAW), 0.850 - 0.1 * 0.06))
EYE, BALL = (0.0600, 0.0112, 0.0040), 0.0068
#: Each leg from the feathers down: how far ahead it stands, and which side it is on.
LEGS = ((1, 0.030), (-1, -0.030))


def leg(s, by):
    return [[-0.012, 0.034 * s, 0.400, 0.032], [0.000, 0.035 * s, 0.340, 0.0215], [-0.008 + 0.3 * by, 0.036 * s, 0.285, 0.0115], [-0.026 + 0.6 * by, 0.036 * s, 0.215, 0.0066], [-0.032 + 0.75 * by, 0.036 * s, 0.178, 0.0084], [-0.026 + 0.8 * by, 0.036 * s, 0.150, 0.0060], [-0.010 + 0.95 * by, 0.037 * s, 0.060, 0.0054], [-0.004 + by, 0.037 * s, 0.018, 0.0068]]


def toes(s, by):
    root = np.array((-0.002 + by, 0.037 * s, 0.0100))
    for long, a in ((0.074, 0.50 * s), (0.086, 0.04 * s), (0.070, -0.42 * s), (0.056, np.pi - 0.15 * s)):
        way = np.array((np.cos(a), np.sin(a), 0))
        spots = [[*(root + way * long * t + (0, 0, h - 0.0100)), r] for t, h, r in ((0, 0.0100, 0.0062), (0.30, 0.0072, 0.0046), (0.36, 0.0062, 0.0040), (0.62, 0.0056, 0.0040), (0.70, 0.0048, 0.0034), (1.0, 0.0044, 0.0030))]
        end = root + way * long
        yield spots, [[*(end + way * d + (0, 0, h - 0.0100)), r] for d, h, r in ((-0.002, 0.0050, 0.0026), (0.007, 0.0052, 0.0018), (0.014, 0.0012, 0.0005))]


def body(cell=0.0019):
    c = Flesh((-0.26, -0.13, 0.20), (0.25, 0.13, 0.90), cell)
    c.add(loft(BODY, TRUNK, 2.1))
    c.add(chain(NECK, 8), 0.030)
    for s, by in LEGS:
        # The feathers end above the bare part of the leg, a little wider than it.
        rows = np.array(leg(s, by))
        c.add(chain([*rows[:3].tolist(), (rows[2] + (rows[3] - rows[2]) * 0.55 + (0, 0, 0, 0.0008)).tolist(), (rows[2] + (rows[3] - rows[2]) * 0.68 - (0, 0, 0, 0.0040)).tolist()]), 0.022)
        # The bend of the folded wing, and the wing itself along the side.
        c.add(egg(BODY.at(0.315, 0.056 * s, 0.006), (0.050, 0.020, 0.040), BODY.turn()), 0.018)
        c.add(egg(BODY.at(0.175, 0.056 * s, 0.012), (0.165, 0.022, 0.050), BODY.turn() @ turned(0, 0, 7 * s)), 0.018)
    return c


def legs(cell=0.0009):
    c = Flesh((-0.10, -0.10, -0.001), (0.15, 0.10, 0.31), cell)
    for s, by in LEGS:
        rows = leg(s, by)
        c.add(chain([[*rows[2][:3], 0.0070], *rows[3:]], 8))
        c.add(egg((rows[4][0] - 0.0015, rows[4][1], rows[4][2]), (0.0092, 0.0078, 0.0150)), 0.004)
        for spots, claw in toes(s, by):
            c.add(chain(spots), 0.004)
            c.add(chain(claw, 4), 0.001)
        # Scales: rings on the front, and a net behind.
        x0, y0 = rows[6][0], rows[6][1]
        c.press((-0.1, y0 - 0.03, 0.012), (0.15, y0 + 0.03, 0.27), lambda x, y, z: 0.00035 * smooth(0.55, 0.95, np.sin(z / 0.0052 * 2 * np.pi)) + 0 * x)
    c.f[:, :, c.ax[2] < 0.0] = 0.02
    return c


def head(cell=0.0007):
    c = Flesh((0.075, -0.045, 0.800), (0.330, 0.090, 0.885), cell)
    m = HEAD.turn()
    c.add(loft(HEAD, [[-0.012, 0.006, 0.010, 0.007], [-0.004, 0.0135, 0.0165, 0.0135], [0.016, 0.0185, 0.0190, 0.0178], [0.040, 0.0180, 0.0170, 0.0168], [0.060, 0.0145, 0.0142, 0.0138], [0.078, 0.0108, 0.0118, 0.0102], [0.096, 0.0076, 0.0092, 0.0072], [0.104, 0.0020, 0.0030, 0.0020]], 2.05))
    c.add(chain([[*NECK[-2][:3], 0.0195], [*NECK[-1][:3], 0.0180], [*HEAD.at(0.010, 0, -0.002), 0.0170]]), 0.010)
    # The bill is a dagger, 12 cm long.
    c.add(loft(HEAD, [[0.074, 0.0098, 0.0104, 0.0084], [0.092, 0.0092, 0.0102, 0.0078], [0.125, 0.0066, 0.0088, 0.0060], [0.160, 0.0038, 0.0062, 0.0040], [0.188, 0.0012, 0.0030, 0.0020], [0.200, -0.0006, 0.0010, 0.0006]], 1.8), 0.002)
    for s in (-1, 1):
        out, look = gaze(s)
        c.add(egg(HEAD.at(EYE[0], EYE[1] * s, EYE[2]), (0.0105, 0.0052, 0.0090), m), 0.005)
        c.cut(egg(out, OPEN, look), 0.0008)
        # The line between both halves of the bill, and the slit of the nostril.
        c.run([HEAD.at(0.066, 0.0130 * s, -0.0045), HEAD.at(0.092, 0.0082 * s, -0.0036), HEAD.at(0.130, 0.0060 * s, -0.0026), HEAD.at(0.170, 0.0036 * s, -0.0018), HEAD.at(0.196, 0.0012 * s, -0.0008)], [0.0006, 0.0009, 0.0008, 0.0006, 0.0003], 0.0008, away=True)
        c.run([HEAD.at(0.094, 0.0062 * s, 0.0034), HEAD.at(0.108, 0.0054 * s, 0.0024)], [0.0010, 0.0005], 0.0006, away=True)
    return c


OPEN = (0.0050, 0.0062, 0.0060)


def gaze(s):
    e, way = np.array(HEAD.at(EYE[0], EYE[1] * s, EYE[2])), HEAD.d * 0.30 + HEAD.side * 0.95 * s - HEAD.up * 0.02
    return e + unit(way) * 0.0052, Frame(tuple(e), tuple(e + way)).turn()


def lids(p, s):
    out, look = gaze(s)
    q = (p - out) @ look / np.array(OPEN)
    return np.where(np.abs(q[:, 0]) < 1.6, np.hypot(q[:, 1], q[:, 2]), 9)


# ---- Plumage ----

GREY, PALE, WHITE, BLACK, SLATE = "#7f8a93", "#c4cacd", "#ecebe6", "#17181b", "#3c4349"


def down(p, n):
    """Trunk and neck. The wings and the back are covered by feathers of their own."""
    N = len(p)
    s, u, v = BODY.into(*p.T)
    t, run, off = follow(p, NECK)
    lock = cloud(*p.T, 0.012, 3)
    on = smooth(0.22, 0.34, t) * (p[:, 2] > 0.55)
    color = mix(tones(WHITE), tones(GREY), smooth(-0.030, -0.005, v + 0.006 * lock))
    # A black band runs from the bend of the wing along the flank.
    flank = smooth(0.030, 0.012, np.abs(v + 0.040 - 0.30 * (s - 0.30) + 0.004 * lock)) * smooth(0.10, 0.17, s) * smooth(0.022, 0.034, np.abs(u))
    color = mix(color, tones(BLACK), flank)
    ahead = units(np.cross(run, np.array((0, 1, 0), np.float32)))
    front = (off * -ahead).sum(1) / np.maximum(np.linalg.norm(off, axis=1), 1e-5)
    front = front * np.sign(-ahead[:, 0] + 1e-6)
    neck = mix(tones("#d9dbda"), tones(WHITE), smooth(-0.2, 0.6, front))
    neck = mix(neck, tones("#a9afb3"), 0.6 * smooth(0.1, -0.8, front) * smooth(0.95, 0.75, t))
    # Two rows of dark streaks down the front of the neck, each as long as a feather and pointed at both ends.
    size, side = np.linalg.norm(off, axis=1), np.sign(off[:, 1])
    fine = cloud(p[:, 0], p[:, 1], p[:, 2] * 0.25, 0.0022, 3)
    lane = np.abs(np.abs(off[:, 1]) - 0.30 * size - 0.0015 + 0.0010 * cloud(p[:, 0] * 0, side * 0.1, t * 0.6, 0.012, 2))
    turn = t * 12.5 + 0.41 * side + 0.30 * cloud(p[:, 0] * 0, side * 0.1, t * 0.6, 0.030, 2)
    leaf = 1 - np.abs(turn - np.floor(turn) - 0.5) / 0.36 + 0.30 * fine
    dash = smooth(0.0, 0.0010, 0.0038 * np.sqrt(np.maximum(leaf, 0)) - lane - 0.0004 + 0.0006 * fine) * smooth(0.55, 0.75, front) * smooth(0.90, 0.80, t) * smooth(0.10, 0.18, t)
    neck = mix(neck, tones(BLACK), 0.92 * dash)
    color = mix(color, neck, np.maximum(on, smooth(0.10, 0.22, t) * smooth(-0.3, 0.3, front)))
    way = mix(np.stack([np.full(N, -0.92), np.zeros(N), np.full(N, -0.42)], 1).astype(np.float32), -run, on)
    long = mix(np.full(N, 0.013, np.float32), 0.0065, on)
    thigh = smooth(0.38, 0.33, p[:, 2])
    way, long, color = mix(way, np.array((0.0, 0, -1.0)), thigh), mix(long, 0.007, thigh), mix(color, tones("#d5d6d3"), 0.7 * thigh)
    # Below the feathers of the wings and the back there is none.
    under = smooth(0.375, 0.345, s) * smooth(0.02, 0.05, s) * smooth(-0.034, -0.024, v + 0.4 * np.maximum(s - 0.30, 0))
    long = long * smooth(0.268, 0.285, p[:, 2]) * (1 - under) * (1 - flank * smooth(0.27, 0.30, s))
    return color, long, way


def crown(p, n):
    """The head, with the bare bill."""
    s, u, v = HEAD.into(*p.T)
    rough = cloud(*p.T, 0.004, 4)
    c = tones(WHITE) * np.ones((len(p), 1), np.float32)
    # The black stripe begins above the eye and leads into the long feathers on the neck.
    stripe = smooth(0.0032, 0.0048, v - 0.0012 * rough + 0.05 * np.minimum(0.050 - s, 0) + 0.18 * np.maximum(0.03 - s, 0)) * smooth(0.0048, 0.0070, np.abs(u) + 0.10 * np.maximum(0.03 - s, 0) + 0.0005 * rough) * smooth(0.075, 0.066, s)
    c = mix(c, tones("#dcdedd"), 0.6 * smooth(0.004, -0.012, s))
    c = mix(c, tones(BLACK), stripe)
    bill = smooth(0.0, 0.004, s - 0.078 + 0.9 * np.maximum(np.abs(v) - 0.004, 0) + 0.0006 * rough)
    streak = cloud(s * 0.15, u, v, 0.0022, 6)
    horn = mix(tones("#b98f3e"), tones("#6d5a35"), smooth(0.0000, 0.0060, v + 0.0008 * streak)) * (1 + 0.12 * streak)[:, None]
    horn = mix(horn, tones("#8f7434"), 0.5 * smooth(0.15, 0.20, s))
    c = mix(c, horn, bill)
    bare = bill
    for t in (-1, 1):
        l = lids(p, t)
        # Bare yellow skin between the eye and the bill.
        lore = near(p, HEAD.at(0.073, 0.0110 * t, 0.0010), (0.0110, 0.0070, 0.0052))
        c = mix(c, tones("#b9a24a"), lore)
        c = mix(c, tones("#8d7f3c"), smooth(1.55, 1.25, l))
        c = mix(c, tones("#1a1712"), smooth(1.16, 1.04, l))
        bare = np.maximum(bare, np.maximum(lore, smooth(1.7, 1.4, l)))
    long = 0.0036 * smooth(0.085, 0.045, s) + 0.0010
    return c, long * (1 - bare), np.tile(-HEAD.d.astype(np.float32), (len(p), 1))


def shank(p, n):
    """Legs and feet: brown, a little greenish, with dark claws."""
    c = mix(tones("#7d7050"), tones("#5b5238"), smooth(-0.3, 0.6, 0.6 * cloud(*p.T, 0.010, 2) + 0.5 * cloud(*p.T, 0.0022, 3)))
    c = mix(c, tones("#8d7f5c"), 0.5 * smooth(0.20, 0.27, p[:, 2]))
    for s, by in LEGS:
        for _, claw in toes(s, by):
            a, b = np.array(claw[0][:3]), np.array(claw[-1][:3])
            c = mix(c, tones("#2a251d"), smooth(0.0045, 0.0030, np.linalg.norm(p - a - np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0.1, 1)[:, None] * (b - a), axis=1)) * smooth(0.0, 0.002, (p - a) @ unit(b - a)))
    return c


def iris(u, v):
    """Yellow around a round pupil."""
    r, a = np.hypot(u, v), np.arctan2(v, u)
    c = mix(tones("#e0b51f"), tones("#c78f16"), smooth(0.45, 0.80, r)) * (1 + 0.20 * cloud(np.cos(a) * 3, np.sin(a) * 3, r * 0.4, 0.20, 3))[:, None]
    c = mix(c, tones("#060606"), smooth(0.40, 0.35, r))
    return np.clip(mix(c, tones("#15110a"), smooth(0.74, 0.82, r)), 0, 1)


def plumes(ob):
    """The back, the folded wings and the tail."""
    c = Coat(ob, 5)
    rng, back = c.rng, -BODY.d
    # The tail: twelve feathers, the outer ones below.
    for i in range(6):
        for s in (-1, 1):
            c.lay(BODY.at(0.055, s * (0.004 + 0.0045 * i), 0.018 - 0.0022 * i), back + BODY.side * s * 0.035 * i - BODY.up * 0.04, 0.165 - 0.004 * i, 0.038, 1, 0.0, 0.0002, 0.0, 3)
    for s in (-1, 1):
        # Flight feathers, dark, from under the coverts to beside the tail.
        for i in range(9):
            q, n = c.hit(BODY.at(0.205 - 0.012 * i, 0.3 * s, -0.030 + 0.0045 * i), -BODY.side * s)
            if q is None:
                continue
            aim = np.array(BODY.at(-0.055 - 0.006 * i, s * (0.026 - 0.0012 * i), 0.012 + 0.0024 * i))
            c.lay(q + n * 0.0012 * i, aim - q, np.linalg.norm(aim - q), 0.034, 2, 0.0, 0.0010, 0.22)
        # Coverts, row by row from the back to the front, so that each row lies over the one behind it.
        for row in range(17):
            along_ = 0.115 + 0.0142 * row
            size = np.interp(row, [0, 5, 16], [0.052, 0.040, 0.019])
            for a in np.arange(-24, 64, np.degrees(size * 0.42 / 0.075)):
                a = np.radians(a + rng.uniform(-2, 2) + (row % 2) * np.degrees(size * 0.21 / 0.075))
                far = np.array(BODY.at(along_ + rng.uniform(-0.003, 0.003), 0.3 * s * np.cos(a), 0.3 * np.sin(a)))
                q, n = c.hit(far, np.array(BODY.at(along_, 0, 0)) - far)
                if q is None:
                    continue
                c.lay(q, back - BODY.up * 0.10 * np.cos(a), size * rng.uniform(0.92, 1.08), size * 0.62, 0 if rng.random() < 0.6 else 3, 0.085)
        # Long pale feathers that hang from the shoulder over the wing.
        for i in range(26):
            a = np.radians(rng.uniform(34, 78))
            at = rng.uniform(0.15, 0.27)
            far = np.array(BODY.at(at, 0.3 * s * np.cos(a), 0.3 * np.sin(a)))
            q, n = c.hit(far, np.array(BODY.at(at, 0, 0)) - far)
            c.lay(q, back + BODY.side * s * 0.12, rng.uniform(0.10, 0.15), 0.0095, 4, 0.05, 0.0035)
    # The middle of the back.
    for row in range(-4, 16):
        for k in range(-3, 4) if row < 3 else range(-2, 3):
            q, n = c.hit(BODY.at(0.10 + 0.0155 * row, 0.013 * k + 0.0065 * (row % 2), 0.3), -BODY.up)
            if q is not None:
                c.lay(q, back, 0.046 - 0.0012 * row, 0.027, 0, 0.085)
    # The black bend of the wing.
    for s in (-1, 1):
        for i in range(34):
            q, n = c.hit(BODY.at(rng.uniform(0.300, 0.350), 0.3 * s, rng.uniform(-0.040, 0.022)), -BODY.side * s)
            if q is not None:
                c.lay(q, back - BODY.up * 0.35, rng.uniform(0.020, 0.030), 0.015, 5, 0.09, 0.0016)
    # Pale ones hang from the foot of the neck over the breast.
    spots = path([r[:3] for r in NECK], [r[3] for r in NECK], 10)
    for i in range(70):
        q, r = spots[int(rng.uniform(3, 19))]
        a = rng.normal(0, 0.5)
        far = np.array(q) + np.array((np.cos(a), np.sin(a), -0.15)) * 0.2
        q, n = c.hit(far, np.array(q) - far)
        c.lay(q, (0.10, 0.25 * np.sin(a), -1.0), rng.uniform(0.07, 0.13), 0.0062, 6, 0.10, 0.004, 0.35)
    return feathers("federn", c, [(plain(GREY, "#a3adb4"), 0.62), (plain("#77828b", "#8f99a1"), 0.80), (plain("#2b3035", "#4f575e", 0.5), 0.72), (plain("#8a959d", "#b0b8bd"), 0.62), (plain("#cfd4d6", "#e2e4e3"), 0.12), (plain(BLACK), 0.55), (plain(WHITE, "#d3d6d6"), 0.10)])


def threads(rng):
    """The long feathers on the head and the breast, as thin as threads."""
    crest, breast = [], []
    # Three of the feathers on the head are much longer than the others.
    for s, long in ((-1, (0.165,)), (1, (0.175, 0.150))):
        for i in range(5):
            q = np.array(HEAD.at(rng.uniform(-0.004, 0.014), s * rng.uniform(0.006, 0.012), rng.uniform(0.006, 0.011)))
            way = unit(-HEAD.d + HEAD.side * s * rng.uniform(0.02, 0.10) - HEAD.up * rng.uniform(0.18, 0.30))
            crest.append((q, way, long[i] if i < len(long) else rng.uniform(0.040, 0.065), 0.0016 if i < len(long) else 0.0010, np.array((0, 0, -0.75))))
    spots = path([r[:3] for r in NECK], [r[3] for r in NECK], 10)
    for i in range(50):
        q, r = spots[int(rng.uniform(4, 20))]
        a = rng.normal(0, 0.42)
        q = np.array(q) + np.array((np.cos(a), np.sin(a), -0.10)) * r * 1.0
        breast.append((q, unit((0.22, 0.30 * np.sin(a), -1.0) + rng.normal(0, 0.05, 3)), rng.uniform(0.055, 0.115), 0.0009, np.array((-0.55, 0, -0.2))))
    dark = lambda u, v: tones(BLACK) * np.ones((len(u), 1), np.float32)
    light = lambda u, v: mix(tones(WHITE), tones("#c3c8cb"), smooth(0.5, 0.9, u))
    return [hairs("schopf", crest, dark, 0.5, rings=np.linspace(0, 1, 13)), hairs("brustfedern", breast, light, 0.75)]


def fine(p):
    s, u, v = HEAD.into(*p.T)
    return np.maximum(smooth(3.0, 2.0, np.minimum(lids(p, 1), lids(p, -1))), 0.5 * smooth(0.06, 0.08, s))


def build(file, size=2048):
    empty()
    whole = body().mesh("body", 2)
    parts = [dressed(whole, 22000, size, "fell", down, 0.85), plumes(whole)]
    parts += [dressed(head().mesh("head", 1), 16000, size // 2, "kopf", crown, 0.55, reach=0.0015, fine=fine, grit=0.0001), dressed(legs().mesh("legs", 1), 14000, size // 2, "beine", shank, 0.6, reach=0.0015)]
    parts += threads(np.random.default_rng(3))
    parts += [ball(f"auge-{name}", HEAD.at(EYE[0], EYE[1] * s, EYE[2]), gaze(s)[1], BALL, iris) for s, name in ((-1, "rechts"), (1, "links"))]
    save(file, parts, -35)


if __name__ == "__main__":
    build(sys.argv[1])
