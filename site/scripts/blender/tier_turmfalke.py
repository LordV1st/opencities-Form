"""A kestrel, Falco tinnunculus, a male on a fence post. 33 cm from the bill to the tip of the tail.

Sizes: 31 to 37 cm long, of which the tail is 15 to 18 cm. Form and colors are estimated from such sizes and descriptions, not measured on one animal.

    python site/scripts/blender/tier_turmfalke.py turmfalke-roh.glb       # about two minutes
    node eigene-seite/rundum.mjs turmfalke-roh.glb turmfalke
"""
import sys

import numpy as np

from tier_kit import Flesh, Frame, chain, loft, mix, near, tones, unit, units
from denkmal_kit import cloud, egg, empty, smooth, turned
from tier_ast import branch
from tier_feder import Coat, feathers, plain
from tier_packen import ball, dressed, moved, save

#: The feet stand on z = 0 here, and the post is put below them at the end.
HIGH = 0.150
BODY = Frame((-0.046, 0, 0.040), (0.030, 0, 0.165))
TRUNK = [[-0.004, 0.006, 0.006, 0.007], [0.012, 0.015, 0.018, 0.018], [0.040, 0.0235, 0.030, 0.029], [0.075, 0.0290, 0.0365, 0.0365], [0.105, 0.0290, 0.0360, 0.0370], [0.130, 0.0245, 0.0300, 0.0310], [0.150, 0.0190, 0.0225, 0.0235], [0.162, 0.0080, 0.0100, 0.0100]]
YAW = -0.55
HEAD = Frame((0.034, 0, 0.196), (0.034 + 0.1 * np.cos(YAW), 0.1 * np.sin(YAW), 0.196 - 0.1 * 0.08))
EYE, BALL = (0.0135, 0.0126, 0.0030), 0.0058
LEGS = (1, -1)


def leg(s):
    return [[-0.012, 0.019 * s, 0.066, 0.0200], [0.004, 0.021 * s, 0.050, 0.0135], [0.008, 0.021 * s, 0.036, 0.0066], [0.004, 0.0205 * s, 0.022, 0.0033], [0.002, 0.020 * s, 0.0100, 0.0036]]


def toes(s):
    """Three toes ahead and one behind, each a row of spots, and its claw."""
    root = np.array((0.002, 0.020 * s, 0.0068))
    for long, a in ((0.022, 0.62 * s), (0.029, 0.05 * s), (0.021, -0.55 * s), (0.014, np.pi - 0.2 * s)):
        way = np.array((np.cos(a), np.sin(a), 0))
        spots = [[*(root + way * long * t + (0, 0, h - 0.0068)), r] for t, h, r in ((0, 0.0068, 0.0036), (0.25, 0.0058, 0.0028), (0.45, 0.0050, 0.0031), (0.62, 0.0042, 0.0026), (0.82, 0.0040, 0.0029), (1.0, 0.0044, 0.0021))]
        end = root + way * long
        yield spots, [[*(end + way * d + (0, 0, h - 0.0068)), r] for d, h, r in ((-0.001, 0.0050, 0.0017), (0.0035, 0.0062, 0.0014), (0.0070, 0.0044, 0.0009), (0.0082, 0.0008, 0.0003))]


def body(cell=0.0010):
    c = Flesh((-0.075, -0.060, 0.012), (0.085, 0.060, 0.225), cell)
    c.add(loft(BODY, TRUNK, 2.1))
    c.add(chain([[*BODY.at(0.135, 0, -0.002), 0.0235], [*HEAD.at(-0.010, 0, -0.022), 0.0193], [*HEAD.at(-0.001, 0, -0.004), 0.0160]], 8), 0.013)
    for s in LEGS:
        c.add(chain(leg(s)[:3]), 0.012)
        # The bend of the folded wing, and the wing itself along the side.
        c.add(egg(BODY.at(0.122, 0.0290 * s, 0.004), (0.024, 0.0105, 0.020), BODY.turn()), 0.010)
        c.add(egg(BODY.at(0.060, 0.0290 * s, 0.009), (0.070, 0.0110, 0.024), BODY.turn() @ turned(0, 0, 8 * s)), 0.010)
    return c


def legs(cell=0.00045):
    c = Flesh((-0.024, -0.050, -0.001), (0.048, 0.050, 0.046), cell)
    for s in LEGS:
        rows = leg(s)
        c.add(chain([[*rows[2][:3], 0.0036], *rows[3:]], 8))
        for spots, claw in toes(s):
            c.add(chain(spots), 0.0016)
            c.add(chain(claw, 4), 0.0004)
        # Scales: rings on the front of the leg and on every toe.
        c.press((-0.004, 0.020 * s - 0.008, 0.010), (0.012, 0.020 * s + 0.008, 0.034), lambda x, y, z: 0.00018 * smooth(0.5, 0.95, np.sin(z / 0.0021 * 2 * np.pi)) + 0 * x)
    c.f[:, :, c.ax[2] < 0.0] = 0.02
    return c


def head(cell=0.00042):
    lo, hi = np.array(HEAD.at(0.004)) - (0.036, 0.034, 0.040), np.array(HEAD.at(0.004)) + (0.042, 0.034, 0.028)
    c, m = Flesh(lo, hi, cell), HEAD.turn()
    c.add(loft(HEAD, [[-0.0205, 0.0030, 0.0060, 0.0050], [-0.0160, 0.0105, 0.0130, 0.0125], [-0.0060, 0.0168, 0.0175, 0.0180], [0.0040, 0.0178, 0.0170, 0.0180], [0.0130, 0.0152, 0.0145, 0.0152], [0.0200, 0.0104, 0.0110, 0.0108], [0.0250, 0.0062, 0.0082, 0.0070], [0.0275, 0.0020, 0.0040, 0.0030]], 2.1))
    c.add(chain([[*BODY.at(0.135, 0, -0.002), 0.0238], [*HEAD.at(-0.010, 0, -0.022), 0.0198], [*HEAD.at(-0.001, 0, -0.004), 0.0165]], 8), 0.013)
    # The short bill bends down from its root on and ends in a hook.
    c.add(chain([[*HEAD.at(0.0215, 0, 0.0008), 0.0058], [*HEAD.at(0.0258, 0, 0.0004), 0.0050], [*HEAD.at(0.0298, 0, -0.0018), 0.0038], [*HEAD.at(0.0322, 0, -0.0052), 0.0024], [*HEAD.at(0.0326, 0, -0.0086), 0.0010], [*HEAD.at(0.0321, 0, -0.0106), 0.0004]], 6), 0.0014)
    c.add(chain([[*HEAD.at(0.0205, 0, -0.0060), 0.0044], [*HEAD.at(0.0262, 0, -0.0066), 0.0030], [*HEAD.at(0.0292, 0, -0.0070), 0.0016]], 6), 0.0008)
    for s in (-1, 1):
        out, look = gaze(s)
        # A bony edge over the eye gives a falcon its stern look.
        c.add(egg(HEAD.at(EYE[0] - 0.0010, (EYE[1] + 0.0004) * s, EYE[2] + 0.0056), (0.0078, 0.0030, 0.0020), m @ turned(0, 10, -18 * s)), 0.0022)
        c.add(egg(HEAD.at(EYE[0], (EYE[1] - 0.0016) * s, EYE[2]), (0.0078, 0.0046, 0.0072), m), 0.003)
        c.cut(egg(out, OPEN, look), 0.0006)
        # The gape, and the round nostril.
        c.run([HEAD.at(0.0215, 0.0072 * s, -0.0056), HEAD.at(0.0262, 0.0046 * s, -0.0050), HEAD.at(0.0285, 0.0032 * s, -0.0064), HEAD.at(0.0303, 0.0020 * s, -0.0068)], [0.0003, 0.0005, 0.0004, 0.0003], 0.0005, away=True)
        c.cut(egg(HEAD.at(0.0252, 0.0046 * s, 0.0018), (0.0009, 0.0012, 0.0009), m), 0.0003)
    return c


OPEN = (0.0036, 0.0047, 0.0046)


def gaze(s):
    e, way = np.array(HEAD.at(EYE[0], EYE[1] * s, EYE[2])), HEAD.d * 0.42 + HEAD.side * 0.90 * s - HEAD.up * 0.02
    return e + unit(way) * 0.0044, Frame(tuple(e), tuple(e + way)).turn()


def lids(p, s):
    out, look = gaze(s)
    q = (p - out) @ look / np.array(OPEN)
    return np.where(np.abs(q[:, 0]) < 1.8, np.hypot(q[:, 1], q[:, 2]), 9)


# ---- Plumage ----

RUST, CREAM, GREY, BLACK, DARK = "#a15a33", "#e6c79a", "#7d8a98", "#15140f", "#3a2c22"


def down(p, n):
    """What shows between the feathers: cream below, rust above, and the fine feathers of the thighs."""
    N = len(p)
    s, u, v = BODY.into(*p.T)
    c = mix(tones(CREAM), tones(RUST), smooth(-0.004, 0.006, v + 0.003 * cloud(*p.T, 0.006, 3)))
    thigh = smooth(0.062, 0.052, p[:, 2]) * smooth(-0.030, -0.020, p[:, 0])
    c = mix(c, tones("#dfb780"), thigh)
    way = mix(np.tile(-BODY.d.astype(np.float32), (N, 1)), np.array((-0.1, 0, -1.0), np.float32), thigh)
    long = 0.0060 * thigh * smooth(0.034, 0.040, p[:, 2]) + 0.0045 * (1 - thigh) * smooth(0.004, -0.010, v)
    long = long * smooth(0.165, 0.150, s)
    return c * (1 + 0.10 * cloud(*p.T, 0.0024, 5))[:, None], long, way


def crown(p, n):
    """The head: gray blue with a dark stripe below the eye, and pale cheeks and throat."""
    s, u, v = HEAD.into(*p.T)
    a, rough = np.abs(u), cloud(*p.T, 0.0022, 4)
    shaft = smooth(0.30, 0.75, cloud(s * 0.22, u, v, 0.0011, 6))
    grey = mix(tones(GREY), tones("#5a6673"), 0.55 * shaft)
    c = grey
    cheek = smooth(0.0040, -0.0010, v + 0.0008 * rough - 0.10 * (s - 0.005)) * smooth(-0.014, -0.006, s) * smooth(0.024, 0.018, s)
    c = mix(c, mix(tones("#cfc4b2"), tones("#a9a9a6"), smooth(0.004, -0.010, s)), cheek * 0.85)
    throat = smooth(-0.0085, -0.0125, v + 0.0006 * rough - 0.22 * (s - 0.010) + 0.20 * np.maximum(a - 0.006, 0))
    c = mix(c, tones("#ead9bb"), throat)
    # Below, the head goes over into the cream of the breast and the rust of the back.
    low = smooth(0.189, 0.178, p[:, 2] + 0.0035 * rough + 0.003 * shaft)
    c = mix(c, mix(tones(CREAM), mix(tones(GREY), tones(RUST), smooth(0.184, 0.177, p[:, 2] + 0.003 * rough)), smooth(-0.003, 0.007, BODY.into(*p.T)[2] + 0.002 * rough)), low)
    # The stripe runs from the eye down.
    for k in (-1, 1):
        line = np.abs(s - (EYE[0] + 0.0028 + 0.16 * (v + 0.003)) + 0.0005 * rough)
        wide = np.interp(v, [-0.0175, -0.0140, -0.0040, 0.0020], [0.0002, 0.0022, 0.0028, 0.0026])
        c = mix(c, tones("#2b2d31"), 0.92 * smooth(1.35, 0.70, line / wide) * (v < 0.002) * smooth(-0.0180, -0.0150, v) * (u * k > 0.003))
    brow = smooth(0.0020, 0.0004, np.abs(v - (EYE[2] + 0.0068) - 0.15 * (s - EYE[0]) + 0.0005 * rough)) * smooth(0.010, 0.003, np.abs(s - EYE[0] - 0.001)) * smooth(0.006, 0.010, a)
    c = mix(c, tones("#d6cdbb"), 0.45 * brow)
    # The bill: yellow skin at its root, then blue gray, and black at the tip.
    bill = smooth(0.0, 0.0010, s - 0.0222 - 0.10 * np.abs(v) - 0.0010 * smooth(-0.004, -0.007, v) + 0.0003 * rough) * (v < 0.0078)
    horn = mix(tones("#8d99a5"), tones("#1b1c1f"), smooth(0.0275, 0.0312, s - 0.25 * (v + 0.004)))
    horn = mix(tones("#e0b42e"), horn, smooth(0.0250, 0.0262, s - 0.12 * v + 0.0003 * rough))
    horn = mix(horn, tones("#d9b23a"), smooth(-0.0045, -0.0058, v) * smooth(0.0262, 0.0246, s))
    c = mix(c, horn, bill)
    bare = bill
    for t in (-1, 1):
        l = lids(p, t)
        c = mix(c, tones("#e3b82f"), smooth(1.62, 1.42, l))
        c = mix(c, tones("#1a1408"), smooth(1.14, 1.04, l))
        bare = np.maximum(bare, smooth(1.8, 1.5, l))
        bare = np.maximum(bare, near(p, HEAD.at(0.0252, 0.0046 * t, 0.0018), (0.002, 0.002, 0.002)))
        c = mix(c, tones("#3a2d10"), near(p, HEAD.at(0.0252, 0.0048 * t, 0.0018), (0.0009, 0.0012, 0.0009)))
    long = np.interp(s, [-0.018, 0.000, 0.012, 0.020], [0.0042, 0.0030, 0.0018, 0.0010]) + 0.0012 * low
    way = units(-HEAD.d - HEAD.up * smooth(0.004, -0.010, v)[:, None] * 0.9)
    return c, (long * (1 - bare)).astype(np.float32), way.astype(np.float32)


def shank(p, n):
    """Yellow legs and black claws."""
    c = mix(tones("#e2ad2c"), tones("#b97f1c"), smooth(-0.2, 0.7, 0.6 * cloud(*p.T, 0.004, 2) + 0.5 * cloud(*p.T, 0.0011, 3)))
    for s in LEGS:
        for _, claw in toes(s):
            a, b = np.array(claw[0][:3]), np.array(claw[-1][:3])
            c = mix(c, tones("#17130f"), smooth(0.0036, 0.0026, np.linalg.norm(p - a - np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0.15, 1)[:, None] * (b - a), axis=1)) * smooth(0.0002, 0.0012, (p - a) @ unit(b - a)))
    return c


def iris(u, v):
    r = np.hypot(u, v)
    c = mix(tones("#2c1a10"), tones("#120b07"), smooth(0.65, 0.5, r)) * (1 + 0.15 * cloud(u, v, 0 * u, 0.12, 3))[:, None]
    return np.clip(mix(c, tones("#0b0806"), smooth(0.80, 0.90, r)), 0, 1)


def spotted(color, rim, wide, high, at, dark=BLACK, drop=0.0):
    """A feather with one dark spot near its tip: like an arrowhead on the back, and with `drop` like a drop on the breast."""
    def paint(u, t):
        c, a = plain(color, rim, 0.45)(u, t), np.abs(u)
        # Its edge follows the barbs, so it is never quite straight.
        rough = 0.13 * cloud((t * 3.2 - a * 0.42) * 2, np.sign(u) * 3, 0 * u, 0.05, 11)
        v = (t - at) / high
        half = np.where(v < 0, np.maximum(1 + v, 0) ** (0.8 + drop), np.sqrt(np.maximum(1 - v * v, 0)) * (1 - 0.35 * (1 - drop) * v))
        return mix(c, tones(dark), 0.92 * smooth(0.10, -0.06, a / wide - half + rough) * (v > -1) * (v < 1))
    return paint


def flight(u, t):
    """The long feathers of the hand: dark brown, with pale bars on the inner half."""
    c = tones(DARK) * np.ones((len(u), 1), np.float32)
    return mix(c, tones("#8d6b4c"), 0.75 * np.maximum(smooth(0.90, 0.99, np.abs(u)), 0.8 * smooth(0.975, 0.995, t)))


def rudder(u, t):
    """A tail feather: gray, a broad black band before the tip, and a white rim."""
    c = mix(tones("#8592a1"), tones("#66727f"), smooth(0.2, 0.9, np.abs(u)))
    c = mix(c, tones(BLACK), smooth(0.795, 0.805, t + 0.006 * np.abs(u)))
    return mix(c, tones("#ece6d8"), smooth(0.945, 0.955, t + 0.012 * np.abs(u)))


def plumes(ob):
    """Everything that lies like tiles: breast, back, wings and tail."""
    c = Coat(ob, 7)
    rng, back = c.rng, -BODY.d

    def around(at, a, s=1):
        """A spot on the skin, `a` degrees up from the side, looking from outside."""
        far = np.array(BODY.at(at, 0.2 * s * np.cos(a), 0.2 * np.sin(a)))
        return c.hit(far, np.array(BODY.at(at, 0, 0)) - far)
    # The tail: twelve feathers, the outer ones below.
    root = np.array(BODY.at(0.016, 0, 0.004))
    aim = unit(np.array((-0.36, 0, -0.93)))
    for i in range(6):
        for s in (-1, 1):
            c.lay(root + (0, s * (0.0015 + 0.0021 * i), 0) + BODY.up * (0.0052 - 0.0011 * i), aim + np.array((0, s * 0.030 * i, 0)), 0.170 - 0.0035 * i, 0.0225, 4, 0.0, 0.0002, 0.0, 3)
    # Below the tail, plain ones cover its root.
    for row in range(5):
        for k in range(-2, 3):
            q, n = around(0.006 + 0.010 * row, np.radians(-90 + 17 * k + 8 * (row % 2)))
            if q is not None:
                c.lay(q, aim * 0.8 + back * 0.3, 0.032 - 0.001 * row, 0.013, 2, 0.02, 0.0010, 0.5)
    # Breast and belly, from the tail up to the neck and from wing to wing: rows that lie over each other, with drops that get smaller toward the throat.
    for row in range(27):
        at = np.interp(row, [0, 12, 26], [0.022, 0.118, 0.180])
        size = np.interp(row, [0, 6, 13, 26], [0.021, 0.0185, 0.0135, 0.0090])
        step = np.degrees(size * 0.44 / 0.036)
        many = round(np.interp(row, [0, 5, 10, 20, 26], [70, 80, 105, 105, 100]) / step)
        for k in range(-many, many + 1):
            a = -90 + k * step + rng.uniform(-2, 2) + (row % 2) * step / 2
            q, n = around(at + rng.uniform(-0.001, 0.001), np.radians(a))
            if q is None or q[2] < 0.052 and q[0] > -0.02:
                continue
            drop = rng.random() < np.interp(row, [0, 3, 13, 20, 24], [0.1, 0.60, 0.50, 0.35, 0.0])
            c.lay(q, back, size * rng.uniform(0.92, 1.08), size * 0.62, 3 if drop else 2, 0.055, 0.0007)
    # The wings.
    for s in (-1, 1):
        # Hand feathers: long, dark and narrow. They cross over the root of the tail.
        for i in range(9):
            q, n = c.hit(BODY.at(0.074 - 0.0055 * i, 0.2 * s, -0.014 + 0.0024 * i), -BODY.side * s)
            if q is None:
                continue
            goal = np.array(BODY.at(-0.078 + 0.0085 * i, s * (0.0105 + 0.0008 * i), 0.0140 + 0.0018 * i))
            c.lay(q + n * 0.0007 * (i + 1), goal - q, np.linalg.norm(goal - q), 0.0165, 5, 0.0, 0.0008, 0.12)
        # Arm feathers above them, rust with dark bars.
        for i in range(7):
            q, n = c.hit(BODY.at(0.070 - 0.002 * i, 0.2 * s, 0.002 + 0.0034 * i), -BODY.side * s)
            if q is None:
                continue
            goal = np.array(BODY.at(-0.022 + 0.006 * i, s * (0.0165 - 0.0010 * i), 0.0170 + 0.0020 * i))
            c.lay(q + n * (0.0006 + 0.0004 * i), goal - q, np.linalg.norm(goal - q), 0.0185, 6, 0.0, 0.0010, 0.25)
        # The dark coverts of the hand at the lower edge of the wing.
        for row in range(3):
            for k in range(3):
                q, n = c.hit(BODY.at(0.066 + 0.0085 * row, 0.2 * s, -0.019 + 0.0042 * k + 0.001 * row), -BODY.side * s)
                if q is not None:
                    c.lay(q, back + BODY.up * 0.06, 0.026, 0.0105, 5, 0.03, 0.0006)
        # Rust ones with a black diamond, row by row from the back to the front.
        for row in range(18):
            at = np.interp(row, [0, 9, 17], [0.052, 0.1195, 0.157])
            size = np.interp(row, [0, 4, 11, 17], [0.032, 0.0225, 0.0130, 0.0100])
            step = np.degrees(size * 0.44 / 0.037)
            for a in np.arange(np.interp(row, [0, 4, 12, 17], [-2, -14, -20, 14]), 72, step):
                a += rng.uniform(-2, 2) + (row % 2) * step / 2
                q, n = around(at + rng.uniform(-0.001, 0.001), np.radians(a), s)
                if q is not None:
                    c.lay(q, back - BODY.up * 0.10 * np.cos(np.radians(a)), size * rng.uniform(0.94, 1.06), size * 0.66, 0 if rng.random() < 0.6 else 1, 0.070, 0.0022)
    # The rump is gray like the tail, the back rust like the wings.
    for row in range(20):
        for k in range(-2, 3):
            at = 0.010 + 0.0082 * row
            q, n = c.hit(BODY.at(at, 0.0078 * k + 0.0039 * (row % 2), 0.2), -BODY.up)
            if q is not None:
                c.lay(q, (aim * 0.7 + back * 0.3) if row < 3 else back, 0.0265 - 0.0008 * row, 0.0145 - 0.0003 * row, 7 if row < 5 else 0 if rng.random() < 0.55 else 1, 0.065)
    bars = lambda u, t: mix(plain(RUST, "#c98a5a", 0.4)(u, t), tones(BLACK), 0.92 * smooth(0.25, 0.55, np.sin(t * 34 + 1.2 * np.abs(u))) * smooth(0.08, 0.2, t) * smooth(0.96, 0.92, t))
    return feathers("federn", c, [(spotted(RUST, "#b9764c", 0.60, 0.17, 0.77), 0.60), (plain(RUST, "#b9764c", 0.45), 0.60), (plain(CREAM, "#f2e2c4", 0.5), 0.50), (spotted(CREAM, "#f2e2c4", 0.34, 0.24, 0.72, "#3a281b", 0.7), 0.50), (rudder, 0.90), (flight, 0.70), (bars, 0.72), (plain("#8793a0", "#a3adb7", 0.5), 0.60)])


def fine(p):
    s, u, v = HEAD.into(*p.T)
    return np.maximum(smooth(3.0, 2.0, np.minimum(lids(p, 1), lids(p, -1))), 0.7 * smooth(0.018, 0.022, s))


def build(file, size=1024):
    empty()
    whole = body().mesh("body", 2)
    parts = [dressed(whole, 14000, size, "fell", down, 0.85, reach=0.002), plumes(whole)]
    parts += [dressed(head().mesh("head", 1), 18000, size, "kopf", crown, 0.6, reach=0.0010, fine=fine, grit=0.00006), dressed(legs().mesh("legs", 1), 12000, size, "beine", shank, 0.5, reach=0.0008)]
    parts += [ball(f"auge-{name}", HEAD.at(EYE[0], EYE[1] * s, EYE[2]), gaze(s)[1], BALL, iris) for s, name in ((-1, "rechts"), (1, "links"))]
    moved(parts, (0.018, 0, HIGH))
    post = branch([[[-0.003, 0.002, -0.02, 0.0400], [0.000, 0.001, 0.0, 0.0390], [0.002, 0, 0.060, 0.0380], [0.002, 0, 0.110, 0.0370], [0.002, 0, HIGH - 0.0004, 0.0365]]], 12000, 1024, 14, 0.0010, 0.55, 0.0011, "#6f6455", 0.95, 0.0, (0.060, 0.0060), 0.0)
    save(file, [*parts, post], -40)


if __name__ == "__main__":
    build(sys.argv[1])
