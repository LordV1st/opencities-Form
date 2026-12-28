"""A carved Christ for a wayside cross, as they hang on the crosses around Oelde: slender, the head sunk to one side, a loincloth with folds, and the feet over each other.

The figure hangs in front of y = 0, which is the front of the cross. x = 0 is the middle of the post, and z = 0 the nail in the feet. It is 0.74 m from there to the hands.
"""
import numpy as np

from denkmal_kit import Clay, cloud, dress, egg, limb, rgb, slab, smooth, tint, turned

#: The head: its middle, its size (half of its height), and how it leans to the side and forward.
HEAD, SIZE, LEAN = np.array([-0.026, -0.083, 0.627]), 0.049, turned(24, 0, 0)
TILT = turned(0, -17, 0) @ LEAN @ turned(0, 0, -14)


def head(p):
    """A spot of the head's own frame in the figure's: x to its left, -y ahead, z up, and 1 is half of its height."""
    return HEAD + TILT @ (np.array(p, float) * SIZE)


def _egg(c, r, turn=None):
    return egg(head(c), [v * SIZE for v in r], TILT if turn is None else TILT @ turn)


def _limb(a, b, ra, rb):
    return limb(head(a), head(b), ra * SIZE, rb * SIZE)


def _curve(points):
    return [head(p) for p in points]


#: Both legs from the hip to the knee: the one behind first.
LEGS = ((0.030, -0.052, 0.370), (0.001, -0.090, 0.213)), ((-0.031, -0.052, 0.370), (-0.0465, -0.093, 0.207))


def skin(bones=1.0, cell=0.0014):
    c = Clay((-0.335, -0.135, -0.06), (0.335, 0.006, 0.76), cell)
    # The trunk hangs from the arms: a wide chest, a sunken belly, and flanks that taper.
    c.add(egg((0, -0.047, 0.535), (0.058, 0.040, 0.078)))
    c.add(egg((0.001, -0.046, 0.455), (0.046, 0.033, 0.062)), 0.03)
    c.add(egg((0.001, -0.048, 0.392), (0.057, 0.040, 0.05)), 0.03)
    c.add(limb((-0.062, -0.046, 0.578), (0.060, -0.046, 0.590), 0.023, 0.023), 0.02)
    for s in (-1, 1):
        c.add(egg((s * 0.029, -0.077, 0.561), (0.030, 0.0125, 0.021), turned(0, s * -14, 0)), 0.010)
        c.add(limb((s * 0.040, -0.074, 0.566), (s * 0.072, -0.058, 0.588), 0.012, 0.012), 0.012)
        c.run([(s * 0.078, -0.040, 0.578), (s * 0.063, -0.036, 0.525), (s * 0.049, -0.040, 0.465)], [0.013, 0.013, 0.008], 0.02)
        c.add(limb((s * 0.008, -0.079, 0.598), (s * 0.062, -0.060, 0.606), 0.0045, 0.005), 0.007)
    c.run([(0.000, -0.0905, 0.556), (0.0, -0.090, 0.500), (0.001, -0.083, 0.42)], [0.0028, 0.003, 0.0024], 0.010, away=True)
    c.run([(-0.050, -0.078, 0.470), (-0.030, -0.088, 0.505), (0, -0.093, 0.524), (0.030, -0.088, 0.505), (0.050, -0.078, 0.470)], [0.006, 0.006, 0.005, 0.006, 0.006], 0.012, away=True)
    for s in (-1, 1):
        for i in range(2):
            c.add(egg((s * 0.0125, -0.0775, 0.472 - 0.026 * i), (0.012, 0.005, 0.011)), 0.007)
    c.cut(egg((0.001, -0.083, 0.418), (0.0035, 0.006, 0.0045)), 0.004)

    def ribs(x, y, z):
        side, up = np.abs(x), z + 0.42 * np.abs(x)
        where = smooth(0.012, 0.026, side) * smooth(0.478, 0.492, up) * (1 - smooth(0.558, 0.575, up)) * smooth(-0.030, -0.062, y)
        return 0.0011 * bones * np.sin(up * 2 * np.pi / 0.0165) * where
    c.press((-0.08, -0.12, 0.44), (0.08, -0.02, 0.60), ribs)

    # The arms rise to the nails, each with its muscles.
    for s, a, e, w, p in ((-1, (-0.071, -0.048, 0.583), (-0.166, -0.040, 0.640), (-0.256, -0.022, 0.708), (-0.284, -0.016, 0.722)), (1, (0.065, -0.048, 0.594), (0.163, -0.038, 0.646), (0.254, -0.022, 0.712), (0.283, -0.016, 0.725))):
        a, e, w, p = (np.array(v) for v in (a, e, w, p))
        c.add(egg(a + [0, 0, 0.002], (0.026, 0.022, 0.023)), 0.014)
        c.run([a, a + (e - a) * 0.45 + [0, -0.001, 0.001], e], [0.0205, 0.0195, 0.0145], 0.012)
        c.add(egg(a + (e - a) * 0.5 + [0, -0.006, 0.006], (0.030, 0.012, 0.012), turned(0, s * -31, 0)), 0.010)
        c.add(egg(a + (e - a) * 0.5 + [0, 0.004, -0.008], (0.034, 0.011, 0.010), turned(0, s * -31, 0)), 0.010)
        c.run([e, e + (w - e) * 0.28 + [0, -0.002, 0.0], e + (w - e) * 0.68, w], [0.0145, 0.0168, 0.0118, 0.0088], 0.008)
        c.add(egg(e + [0, -0.012, 0.004], (0.008, 0.005, 0.006)), 0.006)
        for d in (-0.0035, 0.0035):
            c.add(limb(w + (e - w) * 0.35 + [0, -0.008, d], w + [0, -0.0065, d * 0.6], 0.0022, 0.0018), 0.004)
        # The hands: a hollow palm, fingers that curl around nothing, and the thumb.
        t = (p - w) / np.linalg.norm(p - w)
        n = np.array([0, -1.0, 0])
        o = np.cross(t, n) * s
        c.add(limb(w, w + t * 0.012, 0.0088, 0.0098), 0.005)
        for i, (off, long, bend) in enumerate(((0.0105, 0.030, 0.30), (0.0040, 0.034, 0.38), (-0.0030, 0.032, 0.46), (-0.0095, 0.025, 0.58))):
            root = w + t * 0.027 + o * off
            c.add(limb(w + t * 0.006 + o * off * 0.55, root, 0.0062, 0.0056), 0.004)
            mid = root + t * long * 0.45 + n * long * bend * 0.35
            tip = mid + t * long * 0.36 + n * long * bend * 0.75
            c.run([root, mid, tip], [0.0044, 0.0040, 0.0032], 0.002, 3)
        c.run([w + t * 0.008 + o * 0.010, w + t * 0.020 + o * 0.018 + n * 0.006, w + t * 0.034 + o * 0.016 + n * 0.012], [0.0055, 0.0050, 0.0036], 0.004, 3)
        c.cut(egg(w + t * 0.020 + n * 0.011, (0.008, 0.005, 0.007)), 0.004)

    # The neck and the head, which has sunk forward to one side.
    c.run([(0.004, -0.046, 0.590), (-0.006, -0.056, 0.608), head((0, 0.25, -0.35))], [0.024, 0.019, 0.018], 0.014)
    c.add(limb((0.030, -0.062, 0.598), head((0.55, 0.15, -0.30)), 0.0065, 0.007), 0.008)
    face(c)

    # Legs under the cloth, bent at the knees, and the feet over each other with one nail.
    for (hip, knee), calf, ankle, ball, toe, over in ((LEGS[0], (0.011, -0.074, 0.150), (0.017, -0.033, 0.048), (0.021, -0.032, -0.010), (0.024, -0.036, -0.034), 0), (LEGS[1], (-0.0445, -0.078, 0.146), (-0.0165, -0.048, 0.044), (0.000, -0.0585, -0.014), (0.0055, -0.061, -0.038), 1)):
        hip, knee, calf, ankle, ball, toe = (np.array(v) for v in (hip, knee, calf, ankle, ball, toe))
        c.run([hip, hip + (knee - hip) * 0.55 + [0, -0.006, 0], knee], [0.032, 0.0275, 0.0205], 0.004)
        c.run([knee, calf, calf + (ankle - calf) * 0.55, ankle], [0.0190, 0.0218, 0.0158, 0.0112], 0.004)
        c.add(egg(knee + [0, -0.011, 0.002], (0.0115, 0.0085, 0.0135)), 0.006)
        c.add(egg(knee + [0, -0.013, -0.016], (0.008, 0.006, 0.007)), 0.005)
        c.add(limb(knee + [-0.001, -0.014, -0.022], ankle + [-0.001, -0.008, 0.022], 0.0045, 0.0035), 0.006)
        c.add(egg(calf + [0.012 if over == 0 else -0.012, 0.004, 0.006], (0.0125, 0.014, 0.034)), 0.010)
        for s in (-1, 1):
            c.add(egg(ankle + [s * 0.0095, 0.001, -0.001], (0.0055, 0.006, 0.0065)), 0.004)
        c.run([ankle, ankle + (ball - ankle) * 0.5 + [0, -0.002, 0], ball], [0.0125, 0.0135, 0.0128], 0.005)
        c.add(egg(ball, (0.0180, 0.0085, 0.014)), 0.006)
        for i in range(5):
            off = (i - 2) * 0.0068
            big = i == (4 if over else 0)
            c.run([ball + [off * 0.95, -0.002, -0.006], toe + [off, -0.004, 0.006 - abs(i - 2) * 0.0008], toe + [off, -0.001, -0.003 + (0 if big else abs(i - 2) * 0.0010)]], [0.0046 if big else 0.0036, 0.0046 if big else 0.0036, 0.0040 if big else 0.0030], 0.0018, 3)
            c.add(limb(ankle + [off * 0.3, -0.011, -0.012], ball + [off * 0.9, -0.0078, -0.002], 0.0014, 0.0016), 0.004)
    # Nobody sees what the cloth covers.
    c.cut(slab((0, -0.055, 0.319), (0.075, 0.062, 0.061)))
    ob = c.mesh("skin", 1)

    def color(x, y, z):
        p = (np.stack([x, y, z], 1) - HEAD) @ TILT / SIZE
        base = rgb("#efe8d6") * (1 + 0.05 * cloud(x, y, z, 0.03, 3))[:, None]

        def spot(c, r, col, k, base):
            d = np.sqrt((((p - np.array(c)) / np.array(r)) ** 2).sum(1))
            w = (1 - smooth(0.6, 1.1, d)) * k
            return base * (1 - w[:, None]) + rgb(col) * w[:, None]
        for s in (-1, 1):
            base = spot((s * 0.42, -0.72, -0.16), (0.2, 0.3, 0.16), "#e3b9a2", 0.45, base)
            base = spot((s * 0.27, -0.80, 0.20), (0.20, 0.25, 0.045), "#5a463b", 0.85, base)
            base = spot((s * 0.25, -0.80, -0.045), (0.15, 0.2, 0.028), "#4c3a31", 0.9, base)
        base = spot((0, -0.9, -0.545), (0.17, 0.2, 0.085), "#b8746a", 0.8, base)
        return base
    tint(ob, color)
    return ob


def face(c):
    c.add(_egg((0, 0.10, 0.28), (0.66, 0.78, 0.68)), 0.004)
    c.add(_egg((0, -0.24, -0.20), (0.53, 0.55, 0.70)), 0.006)
    c.add(_egg((0, -0.46, -0.76), (0.25, 0.25, 0.20)), 0.007)
    c.add(_limb((-0.34, -0.66, 0.17), (0.34, -0.66, 0.17), 0.11, 0.11), 0.006)
    for s in (-1, 1):
        c.cut(_egg((s * 0.26, -0.86, 0.02), (0.18, 0.17, 0.11)), 0.005)
        c.add(_egg((s * 0.26, -0.685, 0.005), (0.145, 0.115, 0.10)), 0.0015)
        c.add(_egg((s * 0.37, -0.57, -0.17), (0.17, 0.15, 0.12)), 0.006)
        c.add(_egg((s * 0.095, -0.88, -0.27), (0.075, 0.09, 0.07)), 0.003)
        c.run(_curve([(s * 0.12, -0.80, -0.045), (s * 0.26, -0.815, -0.06), (s * 0.39, -0.74, -0.035)]), [0.018 * SIZE] * 3, 0.0008, 4, away=True)
        c.add(_egg((s * 0.63, 0.02, -0.02), (0.07, 0.16, 0.20)), 0.002)
    c.add(_limb((0, -0.76, 0.16), (0, -1.00, -0.22), 0.075, 0.095), 0.004)
    c.add(_egg((0, -1.00, -0.25), (0.085, 0.085, 0.075)), 0.003)
    c.add(_egg((0, -0.800, -0.505), (0.16, 0.07, 0.040)), 0.002)
    c.add(_egg((0, -0.785, -0.590), (0.13, 0.08, 0.045)), 0.002)
    c.run(_curve([(-0.18, -0.80, -0.56), (0, -0.875, -0.545), (0.18, -0.80, -0.56)]), [0.014 * SIZE] * 3, 0.0006, 4, away=True)


def hair(cell=0.0010):
    c = Clay((-0.10, -0.150, 0.535), (0.062, -0.010, 0.700), cell)
    c.add(_egg((0, 0.16, 0.34), (0.76, 0.86, 0.74)))
    c.cut(_egg((0, -0.82, -0.10), (0.56, 0.74, 0.62)), 0.004)
    # Locks fall from the parting over both shoulders, longer on the side that hangs free.
    rng = np.random.default_rng(5)
    for s, drop in ((-1, 0.95), (1, 1.45)):
        for i in range(9):
            t = i / 8
            y0, w = -0.55 + 1.05 * t, 0.10 + 0.03 * rng.random()
            sway = (rng.random() - 0.5) * 0.22
            c.run(_curve([(s * 0.05, y0 * 0.7, 0.98 - 0.25 * abs(y0)), (s * 0.52, y0 * 0.95, 0.66), (s * 0.74, y0 + 0.05, 0.12), (s * (0.70 + sway * 0.4), y0 + 0.10 + sway, -0.40), (s * (0.72 + sway), y0 + 0.06 + sway * 0.5, -drop * (0.72 + 0.28 * t))]), [w * SIZE * k for k in (0.5, 0.95, 1.0, 0.95, 0.35)], 0.0016, 7)
    # The beard in two points, and the moustache.
    for s in (-1, 1):
        for i in range(5):
            t = i / 4
            c.run(_curve([(s * (0.56 - 0.44 * t), -0.24 - 0.36 * t, -0.28 - 0.30 * t), (s * (0.44 - 0.32 * t), -0.38 - 0.30 * t, -0.62 - 0.18 * t), (s * (0.24 - 0.12 * t), -0.52 - 0.12 * t, -1.02 - 0.10 * t)]), [0.09 * SIZE, 0.105 * SIZE, 0.030 * SIZE], 0.0016, 6)
        c.run(_curve([(s * 0.03, -0.90, -0.41), (s * 0.18, -0.85, -0.47), (s * 0.31, -0.70, -0.66)]), [0.040 * SIZE, 0.050 * SIZE, 0.025 * SIZE], 0.001, 6)
    c.cut(_egg((0, -0.98, -0.55), (0.15, 0.17, 0.060)), 0.0015)

    def strands(x, y, z):
        px, py, pz = ((np.array(TILT, np.float32)[0, i] * (x - HEAD[0]) + TILT[1, i] * (y - HEAD[1]) + TILT[2, i] * (z - HEAD[2])) / SIZE for i in range(3))
        turn = np.arctan2(px, -(py - 0.1)) + 0.12 * cloud(px, py, pz, 0.35, 9)
        return (0.0006 * np.sin(turn * 46) + 0.0004 * np.sin(turn * 103)) * smooth(1.10, 0.85, pz)
    c.press((-0.10, -0.150, 0.535), (0.062, -0.010, 0.700), strands)
    ob = c.mesh("hair", 0)
    tint(ob, lambda x, y, z: rgb("#64503f") * (1 + 0.16 * cloud(x, y, z, 0.006, 4))[:, None] + rgb("#3a3a3a") * (0.30 * np.clip(cloud(x, y, z, 0.012, 7), 0, 1))[:, None])
    return ob


def crown(cell=0.0010):
    """Three twigs, wound around each other, with thorns."""
    c = Clay((-0.10, -0.150, 0.600), (0.050, -0.010, 0.715), cell)
    rng = np.random.default_rng(11)
    for j in range(3):
        ring = []
        for i in range(37):
            a = 2 * np.pi * i / 36
            wave = a * 5 + j * 2 * np.pi / 3
            ring.append(((0.80 + 0.075 * np.cos(wave)) * np.sin(a), 0.12 - (0.93 + 0.075 * np.cos(wave)) * np.cos(a), 0.50 + 0.10 * np.sin(wave) + 0.03 * np.sin(2 * a)))
        ring[-1] = ring[0]
        c.run(_curve(ring), [0.058 * SIZE] * 37, 0.0008, 2)
    for i in range(22):
        a = 2 * np.pi * (i + rng.random() * 0.6) / 22
        out = np.array([np.sin(a), -np.cos(a), (rng.random() - 0.35) * 1.3])
        root = np.array([0.82 * np.sin(a), 0.12 - 0.95 * np.cos(a), 0.50 + (rng.random() - 0.5) * 0.12])
        c.add(_limb(root, root + out * (0.20 + 0.10 * rng.random()), 0.034, 0.008), 0.0008)
    ob = c.mesh("crown", 0)
    tint(ob, lambda x, y, z: rgb("#5e3f33") * (1 + 0.22 * cloud(x, y, z, 0.008, 6))[:, None])
    return ob


def cloth(cell=0.0011):
    """The loincloth: a band rolled around the hips, folds that fall across from one hip, and its end that hangs down at the other."""
    c = Clay((-0.125, -0.140, 0.185), (0.085, 0.004, 0.425), cell)

    def skirt(inner):
        def far(x, y, z):
            t = np.clip((0.405 - z) / 0.170, 0, 1)
            cx, cy = -0.001 - 0.006 * t, -0.047 - 0.020 * t
            a, b = 0.0625 + 0.0075 * t - inner, 0.0445 + 0.0050 * t - inner
            k = np.sqrt(((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 + 1e-9)
            d = (k - 1) * np.minimum(a, b)
            # Folds fan out from the hip on the right.
            ang = np.arctan2(z - 0.425, x - 0.085)
            reach = np.hypot(z - 0.425, x - 0.085)
            fold = np.sin(ang * 21 + 1.6 * cloud(x, y, z, 0.05, 2)) * smooth(0.03, 0.11, reach) * 0.0028
            fold = fold + 0.0016 * np.sin(ang * 43 + 2.0 * cloud(x, y, z, 0.03, 8)) * smooth(0.05, 0.12, reach)
            low = 0.236 + 0.006 * np.sin(x * 62 + 0.8) + 0.004 * np.sin(x * 150)
            return np.maximum(d - fold, np.maximum(z - 0.402, low - z))
        return far, np.array([-0.08, -0.13, 0.20]), np.array([0.08, 0.002, 0.41])
    c.add(skirt(0.0))
    c.cut(skirt(0.0085))
    # The wood holds the cloth from behind.
    c.cut(slab((0, 0.012, 0.3), (0.2, 0.0125, 0.2)))
    # It lies on both thighs.
    for hip, knee in LEGS:
        hip, knee = np.array(hip), np.array(knee)
        far, lo, hi = limb(hip + [0, -0.001, 0], knee, 0.0395, 0.0325)
        c.add((lambda x, y, z, far=far: np.maximum(far(x, y, z) - 0.0014 * np.sin(np.arctan2(z - 0.425, x - 0.085) * 30), 0.244 + 0.004 * np.sin(x * 90) - z), lo, hi), 0.007)
    c.cut(limb((0, -0.045, 0.20), (0, -0.045, 0.250), 0.030, 0.026), 0.004)
    # The rolled band sags across the front, and winds once more around it.
    for lift, out, r in ((0.0, 0.0, 0.0075), (-0.010, 0.002, 0.0062), (0.0085, -0.002, 0.0052)):
        c.run([(-0.058, -0.030, 0.404 + lift), (-0.052, -0.072 - out, 0.392 + lift), (-0.018, -0.0925 - out, 0.374 + lift * 1.2), (0.022, -0.0915 - out, 0.379 + lift), (0.052, -0.070 - out, 0.394 + lift * 0.6), (0.061, -0.034, 0.400 + lift * 0.3)], [r * 0.9, r, r * 1.1, r * 1.05, r * 0.95, r * 0.8], 0.003, 8)
    c.run([(-0.060, -0.060, 0.400), (-0.030, -0.090, 0.368), (0.015, -0.097, 0.336), (0.050, -0.080, 0.330)], [0.0050, 0.0052, 0.0042, 0.0020], 0.005, 8)
    c.run([(-0.062, -0.058, 0.392), (-0.040, -0.090, 0.340), (-0.004, -0.102, 0.292), (0.036, -0.096, 0.262)], [0.0045, 0.0050, 0.0042, 0.0020], 0.006, 8)
    c.run([(-0.064, -0.058, 0.380), (-0.050, -0.088, 0.312), (-0.026, -0.102, 0.262), (0.000, -0.105, 0.242)], [0.0042, 0.0046, 0.0036, 0.0018], 0.006, 8)
    # The knot, its short end that stands up, and the long end that hangs.
    c.add(egg((-0.066, -0.056, 0.394), (0.012, 0.012, 0.013)), 0.004)
    c.run([(-0.066, -0.058, 0.396), (-0.070, -0.060, 0.409), (-0.074, -0.058, 0.419)], [0.0065, 0.0075, 0.0030], 0.003)
    for i, (x, z, r) in enumerate(((-0.076, 0.206, 0.0085), (-0.088, 0.222, 0.0090), (-0.100, 0.246, 0.0085), (-0.108, 0.268, 0.0055))):
        c.run([(-0.068, -0.056, 0.388), (-0.072 - 0.004 * i, -0.060 + 0.004 * (i % 2), 0.345), (x + 0.004, -0.058 + 0.007 * (i % 2), 0.290), (x, -0.056 + 0.008 * (i % 2), z)], [0.0065, 0.0075, r, r * 0.55], 0.005, 8)
    
    def folds(x, y, z):
        turn, reach = np.arctan2(z - 0.425, x - 0.085), np.hypot(z - 0.425, x - 0.085)
        wave = np.sin(turn * 24 + 2.2 * cloud(x, y, z, 0.055, 2))
        where = smooth(0.045, 0.10, reach) * smooth(-0.074, -0.062, x) * smooth(0.385, 0.360, z)
        return 0.0021 * np.sign(wave) * np.abs(wave) ** 0.7 * where + 0.0004 * cloud(x, y, z, 0.006, 21)
    c.press((-0.125, -0.14, 0.185), (0.085, 0.004, 0.425), folds)
    ob = c.mesh("cloth", 1)

    def color(x, y, z):
        t = smooth(-0.062, -0.076, x)[:, None]
        base = rgb("#dcc0b0") * (1 - t) + rgb("#c79aa6") * t
        k = (0.5 + 0.5 * cloud(x, y, z, 0.030, 5))[:, None]
        return base * (0.93 + 0.10 * k) + (rgb("#cda0a4") - base) * 0.35 * (1 - k)
    tint(ob, color)
    return ob


def nails():
    """One nail with a square head for both feet, and one in each palm."""
    parts = []
    for at, r in (((-0.0035, -0.0745, 0.001), 0.0062), ((-0.2745, -0.0275, 0.7165), 0.0036), ((0.2735, -0.0275, 0.7200), 0.0036)):
        n = Clay([v - 0.014 for v in at], [v + 0.014 for v in at], 0.0009)
        n.add(slab(at, (r * 0.8, 0.0028, r * 0.8), turned(0, 45, 0), 0.0012))
        n.add(limb(at, (at[0], at[1] + 0.012, at[2]), r * 0.35, r * 0.35), 0.001)
        parts.append(n.mesh("nail", 0))
    return parts


def corpus(looks, ribs=1.0):
    """The whole figure as a list of pieces. `looks` gives a material for skin, hair, crown, cloth and nail, and `ribs` says how much the ribs stand out."""
    return [dress(skin(ribs), looks["skin"]), dress(hair(), looks["hair"]), dress(crown(), looks["crown"]), dress(cloth(), looks["cloth"]), *[dress(n, looks["nail"]) for n in nails()]]


def in_one(kind, base, dirt="#6d6558", wear=0.8, rough=0.6):
    """Looks for a figure in one color, such as cast stone, or wood without paint."""
    import denkmal_kit as kit
    all = kit.paint(kind, dirt=dirt, base=base, wear=wear, rough=rough)
    return {"skin": all, "hair": all, "crown": all, "cloth": all, "nail": kit.plain(kind + " nail", "#2a2726", 0.45, 0.6)}
