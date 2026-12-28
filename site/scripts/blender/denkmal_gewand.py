"""Carved people in long robes, as they stand in shrines and in the stations of the Way of the Cross.

Everything is measured in the height of the person: 1 is from the sole to the top of the head. `Person` turns that into meters and puts it in its place, facing south.
"""
import math

import numpy as np

import denkmal_kit as kit


class Person:
    """Someone who stands, kneels or sits in a lump of clay. `lean` bows the upper body forward, and `sway` to the left, in heights at the head."""

    def __init__(self, clay, x, y, z, high, turn=0.0, lean=0.0, sway=0.0, foot=0.0, flat=1.0):
        self.c, self.at, self.high, self.lean, self.sway, self.foot, self.drop = clay, np.array((x, y, z), float), high, lean, sway, foot, 0.0
        a = math.radians(turn)
        # In a relief, people are only a part as deep as they are.
        self.m = np.diag((1.0, flat, 1.0)) @ np.array(((math.cos(a), -math.sin(a), 0), (math.sin(a), math.cos(a), 0), (0, 0, 1)))

    def p(self, x, y, z):
        """A spot on the person in the frame of the clay. x is to the viewer's right, -y ahead, z up."""
        up = max(0.0, z - self.foot - 0.35) / 0.65
        # Someone who kneels or sits keeps the upper body, and only comes closer to the ground.
        z -= self.drop * min(1.0, max(0.0, (z - 0.35) / 0.15))
        return tuple(self.at + self.m @ (np.array((x + self.sway * up ** 1.3, y - self.lean * up ** 1.3, z - 0.35 * self.lean ** 2 * up)) * self.high))

    def run(self, points, radii, k=0.012, away=False, n=6):
        self.c.run([self.p(*q) for q in points], [r * self.high for r in radii], k * self.high, n, away)
        return self

    def egg(self, at, r, k=0.008, away=False, turn=None):
        t = self.m if turn is None else self.m @ turn
        self.c.add(kit.egg(self.p(*at), tuple(v * self.high for v in r), t), k * self.high, away)
        return self

    def robe(self, waist=0.60, hem=0.0, wide=0.150, folds=9, seed=1, chest=0.105, belt=False, deep=0.012, spread=160):
        """The body in a robe that falls to the ground, with its folds."""
        rng = np.random.default_rng(seed)
        for s in (-1, 1):
            self.run([(s * 0.050, 0.010, waist + 0.02), (s * 0.048, 0.006, (waist + hem) / 2), (s * wide * 0.42, 0, hem + 0.02)], [0.072, 0.085, wide * 0.66], 0.03)
            self.run([(s * 0.046, 0.004, waist), (s * 0.052, 0.0, 0.74), (s * 0.060, 0.006, 0.795)], [0.066, 0.070, 0.050], 0.03)
        self.run([(-0.105, 0.010, 0.800), (0, 0.004, 0.822), (0.105, 0.010, 0.800)], [0.040, 0.044, 0.040], 0.03)
        if belt:
            self.run([(math.sin(a) * 0.122, 0.008 - math.cos(a) * 0.085, waist + 0.01) for a in np.linspace(-1.6, 1.6, 7)], [0.010] * 7, 0.004)
        for i in range(folds):
            a = math.radians(-spread / 2 + spread * (i + 0.5 + rng.uniform(-0.2, 0.2)) / folds)
            top, low = (math.sin(a) * 0.110, 0.008 - math.cos(a) * 0.076, waist + rng.uniform(-0.10, 0.03)), (math.sin(a) * wide * 1.02, -math.cos(a) * wide * 0.70, hem + 0.015)
            mid = ((top[0] + low[0]) / 2 + rng.uniform(-0.018, 0.018), (top[1] + low[1]) / 2, (top[2] + low[2]) / 2)
            self.run([top, mid, low], [0.004, deep, deep * 1.25], 0.012)
        for i in range(max(3, folds // 2)):
            x = -0.07 + 0.14 * i / max(1, folds // 2 - 1)
            self.run([(x * 0.7, -0.070, 0.775), (x * 0.95, -0.082, 0.70), (x * 1.05, -0.080, waist + 0.02)], [0.004, 0.007, 0.004], 0.010)
        return self

    def chest(self, belt=False):
        """The upper body alone, for someone who doesn't stand."""
        for s in (-1, 1):
            self.run([(s * 0.050, 0.010, 0.53), (s * 0.048, 0.004, 0.62), (s * 0.052, 0.0, 0.74), (s * 0.060, 0.006, 0.795)], [0.082, 0.070, 0.070, 0.050], 0.03)
            self.run([(s * 0.050, -0.066, 0.775), (s * 0.058, -0.078, 0.69), (s * 0.040, -0.074, 0.60)], [0.004, 0.007, 0.004], 0.010)
        self.run([(-0.105, 0.010, 0.800), (0, 0.004, 0.822), (0.105, 0.010, 0.800)], [0.040, 0.044, 0.040], 0.03)
        if belt:
            self.run([(math.sin(a) * 0.122, 0.008 - math.cos(a) * 0.085, 0.60) for a in np.linspace(-1.6, 1.6, 7)], [0.010] * 7, 0.004)
        return self

    def tunic(self, hem=0.30, folds=9, stride=0.04, seed=1, boots=False):
        """A short robe with a belt, as soldiers and workmen wear it, over bare legs. `stride` sets one foot ahead."""
        rng = np.random.default_rng(seed)
        self.chest(belt=True)
        for s in (-1, 1):
            self.run([(s * 0.050, 0.008, 0.56), (s * 0.062, 0.002 - s * stride * 0.3, 0.44), (s * 0.072, -s * stride * 0.5, hem + 0.03)], [0.084, 0.080, 0.082], 0.03)
            self.run([(s * 0.055, 0.0, 0.42), (s * 0.060, -s * stride * 0.8 - 0.012, 0.27), (s * 0.062, -s * stride + 0.012, 0.055)], [0.046, 0.037, 0.024 if not boots else 0.030], 0.015)
            self.run([(s * 0.062, -s * stride + 0.012, 0.030), (s * 0.072, -s * stride - 0.085, 0.016)], [0.026, 0.017], 0.008)
        for i in range(folds):
            a = math.radians(-85 + 170 * (i + 0.5 + rng.uniform(-0.2, 0.2)) / folds)
            self.run([(math.sin(a) * 0.112, 0.008 - math.cos(a) * 0.082, 0.575), (math.sin(a) * 0.150, -math.cos(a) * 0.098, hem + 0.015)], [0.004, 0.013], 0.010)
        return self

    def kneel(self, folds=7, seed=1, one=False, back=0.30, belt=False):
        """On both knees, or with `one` on the knee at the viewer's left, with the robe spread around."""
        self.drop, rng = 0.27, np.random.default_rng(seed)
        self.chest(belt)
        for s in (-1, 1):
            if one and s > 0:
                self.run([(0.05, 0.0, 0.52), (0.085, -0.20, 0.27), (0.085, -0.205, 0.05)], [0.080, 0.062, 0.050], 0.03)
            else:
                self.run([(s * 0.050, 0.0, 0.52), (s * 0.075, -0.075, 0.055), (s * 0.075, back * 0.6, 0.050), (s * 0.06, back, 0.035)], [0.085, 0.068, 0.055, 0.030], 0.03)
        for i in range(folds):
            a = math.radians(-100 + 200 * (i + 0.5 + rng.uniform(-0.25, 0.25)) / folds)
            self.run([(math.sin(a) * 0.09, -math.cos(a) * 0.075, 0.55), (math.sin(a) * 0.135, -0.03 - math.cos(a) * 0.105, 0.20), (math.sin(a) * 0.185, -0.03 - math.cos(a) * 0.150, 0.015)], [0.005, 0.014, 0.017], 0.014)
        return self

    def sit(self, seat=0.28, ahead=0.20, apart=0.075, folds=6, seed=1, feet=0.0):
        """On something `seat` high, in a long robe. The knees reach `ahead`, and the feet stand at `feet`."""
        self.drop, rng = 0.52 - seat, np.random.default_rng(seed)
        self.chest()
        for s in (-1, 1):
            self.run([(s * 0.055, 0.0, 0.53), (s * apart, -ahead, 0.35 + (seat - 0.28)), (s * apart * 0.95, -ahead - 0.015, feet + 0.03)], [0.080, 0.060, 0.050], 0.02)
        self.run([(0, -0.05, seat), (0, -ahead + 0.03, seat - 0.02), (0, -ahead + 0.02, feet + 0.03)], [0.06, 0.055, 0.055], 0.03)
        for i in range(3):
            z = seat + 0.02 - 0.075 * i
            self.run([(-apart, -ahead - 0.045, z), (0, -ahead - 0.02, z - 0.055), (apart, -ahead - 0.045, z)], [0.008, 0.011, 0.008], 0.010)
        for i in range(folds):
            x = (-1 + 2 * (i + 0.5) / folds) * (apart + 0.055)
            self.run([(x * 0.9, -ahead - 0.035, seat - 0.02 - 0.03 * rng.random()), (x, -ahead - 0.055, seat * 0.5), (x * 1.15, -ahead - 0.060, feet + 0.012)], [0.005, 0.011, 0.014], 0.012)
        return self

    def arm(self, side, hand, elbow=None, cuff=0.030, bare=False, sleeve=0.036):
        """One arm: `side` is -1 for the one at the viewer's left, and `hand` is where it reaches."""
        a, h = np.array((side * 0.112, 0.008, 0.785)), np.array(hand, float)
        e = np.array(elbow, float) if elbow is not None else (a + h) / 2 + np.array((side * 0.045, 0.030, -0.055))
        w = e + (h - e) * 0.78
        r = (0.022, 0.018, 0.013) if bare else (sleeve, sleeve * 0.95, cuff)
        self.run([a, e, w], [r[0] * 1.05, r[1], r[2]], 0.012)
        if not bare:
            for i in range(3):
                q = a + (e - a) * (0.35 + 0.28 * i)
                self.run([q + (side * -0.026, -0.026, 0.008), q + (0, -0.036, -0.012), q + (side * 0.028, -0.024, -0.004)], [0.004, 0.007, 0.004], 0.008)
        self.run([w, h], [0.0125, 0.0135], 0.004)
        self.egg(h + (h - w) * 0.35, (0.014, 0.014, 0.018), 0.008)
        return self

    def head(self, nod=0.0, turn=0.0, tilt=0.0, hair="short", beard=False, veil=False, crown=False, helmet=False, halo=False, scale=1.0, at=None):
        """The head on its neck. `nod` looks down, `turn` to the viewer's left, and `tilt` sinks to the side, in degrees."""
        t = kit.turned(0, tilt, 0) @ kit.turned(0, 0, turn) @ kit.turned(nod, 0, 0)
        o = np.array(at if at is not None else (0, -0.012, 0.925)) + np.array((math.sin(math.radians(tilt)) * 0.03, -math.sin(math.radians(nod)) * 0.03, 0))
        if at is None:
            self.run([(0, 0.004, 0.815), (0, -0.002, 0.870), tuple(o)], [0.040, 0.031, 0.032], 0.012)
        q = lambda x, y, z: tuple(o + t @ (np.array((x, y, z)) * scale))
        ball = lambda at, r, k=0.004, away=False: self.egg(q(*at), tuple(v * scale for v in r), k, away, t)
        ball((0, 0, 0.012), (0.046, 0.052, 0.056)).egg(q(0, -0.012, -0.022), (0.034 * scale, 0.038 * scale, 0.040 * scale), 0.012, False, t)
        self.run([q(0, -0.050, 0.012), q(0, -0.063, -0.010)], [0.0045 * scale, 0.0075 * scale], 0.006)
        for s in (-1, 1):
            ball((s * 0.017, -0.055, 0.010), (0.011, 0.010, 0.0075), 0.006, True)
            ball((s * 0.017, -0.045, 0.009), (0.007, 0.006, 0.0045), 0.002)
        ball((0, -0.052, -0.028), (0.013, 0.006, 0.004), 0.003)
        if beard:
            ball((0, -0.036, -0.055), (0.026, 0.024, 0.034), 0.010)
            for x in (-0.012, 0.0, 0.012):
                self.run([q(x, -0.055, -0.045), q(x * 1.2, -0.054, -0.070), q(x * 0.6, -0.042, -0.092)], [0.005 * scale, 0.006 * scale, 0.003 * scale], 0.004)
        if hair == "long":
            ball((0, 0.012, 0.022), (0.054, 0.054, 0.056), 0.004)
            for s in (-1, 1):
                for i in range(3):
                    self.run([q(s * 0.036, -0.036 + 0.022 * i, 0.040), q(s * 0.055, -0.020 + 0.018 * i, -0.010), q(s * (0.052 + 0.006 * i), -0.012 + 0.018 * i, -0.075), q(s * 0.058, -0.006 + 0.02 * i, -0.115)], [0.010 * scale, 0.013 * scale, 0.012 * scale, 0.006 * scale], 0.006)
        elif hair == "short":
            ball((0, 0.014, 0.024), (0.052, 0.050, 0.052), 0.003)
            for i in range(9):
                a = -1.9 + 3.8 * i / 8
                ball((math.sin(a) * 0.044, 0.010 - math.cos(a) * 0.042, 0.048 - 0.02 * abs(math.sin(a))), (0.013, 0.013, 0.012), 0.004)
        if veil:
            ball((0, 0.014, 0.020), (0.060, 0.058, 0.062), 0.006)
            ball((0, -0.060, -0.006), (0.034, 0.030, 0.052), 0.004, True)
            ball((0, -0.022, -0.004), (0.036, 0.036, 0.050), 0.003)
            self.run([q(0, -0.052, 0.006), q(0, -0.061, -0.012)], [0.004 * scale, 0.0065 * scale], 0.004)
            for s in (-1, 1):
                ball((s * 0.015, -0.057, 0.008), (0.009, 0.007, 0.006), 0.004, True)
                self.run([q(s * 0.040, -0.030, 0.035), q(s * 0.052, -0.026, -0.030), (s * 0.075, -0.040, 0.820), (s * 0.100, -0.040, 0.740)], [0.012, 0.015, 0.018, 0.012], 0.010)
            self.run([q(0, 0.040, 0.02), (0, 0.062, 0.86), (0, 0.075, 0.72), (0, 0.075, 0.55)], [0.045, 0.055, 0.060, 0.045], 0.02)
        if crown:
            n = 18
            for w in range(2):
                self.run([q(math.sin(a) * 0.054, 0.006 - math.cos(a) * 0.056, 0.040 + 0.008 * math.sin(5 * a + 3 * w)) for a in np.linspace(0, 2 * math.pi, n)], [0.0062 * scale] * n, 0.002, n=2)
        if helmet:
            ball((0, 0.004, 0.030), (0.057, 0.062, 0.050), 0.003)
            self.run([q(0, -0.058, 0.062), q(0, -0.02, 0.092), q(0, 0.045, 0.080), q(0, 0.070, 0.020)], [0.010, 0.013, 0.013, 0.010], 0.004)
            self.run([q(math.sin(a) * 0.060, 0.004 - math.cos(a) * 0.066, 0.020) for a in np.linspace(-1.7, 1.7, 9)], [0.007] * 9, 0.002)
        if halo:
            for a in np.linspace(0, 2 * math.pi, 25)[:-1]:
                self.run([q(math.cos(a) * 0.085, 0.045, 0.012 + math.sin(a) * 0.085), q(math.cos(a + 0.27) * 0.085, 0.045, 0.012 + math.sin(a + 0.27) * 0.085)], [0.006, 0.006], 0.001, n=1)
        return self

    def cloak(self, side=0, low=0.12, wide=0.130):
        """A cloak over the shoulders that falls down the back, and with `side` also across the front. `wide` is half its width at the hem."""
        for s in (-1, 1):
            self.run([(s * 0.085, 0.020, 0.812), (s * 0.125, 0.042, 0.66), (s * (0.075 + wide * 0.4), 0.050, 0.40), (s * wide, 0.050, low)], [0.030, 0.032, 0.034, 0.036], 0.02)
        self.run([(0, 0.040, 0.82), (0, 0.062, 0.6), (0, 0.060, low)], [0.050, 0.064, 0.045 + wide * 0.3], 0.03)
        if side:
            for i in range(4):
                self.run([(-side * 0.090, -0.050 - 0.004 * i, 0.790 - 0.03 * i), (0.0, -0.092, 0.660 - 0.055 * i), (side * 0.110, -0.070, 0.560 - 0.045 * i)], [0.008, 0.011, 0.008], 0.010)
        return self

    def feet(self, ahead=0.10, bare=True):
        for s in (-1, 1):
            self.run([(s * 0.045, -0.05, 0.022), (s * 0.055, -ahead - 0.03, 0.014)], [0.022, 0.014], 0.006)
        return self


def rough(clay, lo, hi, much=0.0012, size=0.02, seed=5):
    """The marks of the chisel and of the weather."""
    clay.press(lo, hi, lambda x, y, z: much * kit.cloud(x, y, z, size, seed) + much * 0.6 * kit.cloud(x, y, z, size * 0.3, seed + 1))
    return clay


def dead(clay, head, hip, feet, high, arm=None, cloth=True, up=(0, 0, 1)):
    """A dead man who lies on his back with his `head`, `hip` and `feet` at these spots. `arm` is where the hand in front hangs."""
    head, hip, feet = (np.array(v, float) for v in (head, hip, feet))
    a, front = (head - hip) / np.linalg.norm(head - hip), np.array((0, -1.0, 0))
    up = np.array(up, float)
    run = lambda pts, radii, k=0.010, n=6: clay.run([tuple(p) for p in pts], [r * high for r in radii], k * high, n)
    egg = lambda at, r, k=0.006, away=False: clay.add(kit.egg(tuple(at), tuple(v * high for v in r)), k * high, away)
    chest, neck = hip + a * 0.24 * high, hip + a * 0.33 * high
    for s in (-1, 1):
        run([hip + front * s * 0.040 * high, chest + front * s * 0.050 * high + up * 0.012 * high, neck + front * s * 0.055 * high], [0.062, 0.070, 0.045], 0.02)
    for i in range(3):
        run([hip + a * (0.13 + 0.035 * i) * high + front * 0.105 * high, hip + a * (0.15 + 0.035 * i) * high + front * 0.08 * high + up * 0.06 * high], [0.004, 0.005], 0.004)
    run([neck, head], [0.032, 0.030])
    egg(head, (0.056, 0.048, 0.048)); egg(head + up * 0.040 * high + a * 0.002 * high, (0.008, 0.007, 0.014)); egg(head - a * 0.045 * high + up * 0.012 * high, (0.028, 0.022, 0.024), 0.008)
    for i in range(6):
        run([head + a * 0.030 * high + front * (0.040 - 0.016 * i) * high, head + a * (0.055 - 0.004 * i) * high + front * (0.045 - 0.018 * i) * high - up * 0.045 * high, head + a * 0.03 * high + front * (0.03 - 0.014 * i) * high - up * 0.10 * high], [0.013, 0.014, 0.007], 0.006)
    for s in (-1, 1):
        o = front * s * 0.048 * high
        knee = (hip + feet) / 2 + o + up * (0.055 if s > 0 else 0.030) * high
        run([hip + o * 0.9, knee, feet + o * 0.6], [0.060, 0.042, 0.024], 0.012)
        run([feet + o * 0.6, feet + o * 0.6 + up * 0.055 * high - a * 0.02 * high], [0.022, 0.013], 0.006)
    shoulder = neck + front * 0.105 * high
    hand = np.array(arm, float) if arm is not None else hip + front * 0.12 * high + up * 0.02 * high
    elbow = (shoulder + hand) / 2 + front * 0.03 * high - up * 0.02 * high
    run([shoulder, elbow, hand], [0.030, 0.024, 0.015], 0.012)
    egg(hand + (hand - elbow) * 0.12, (0.018, 0.016, 0.018), 0.008)
    if cloth:
        for i in range(6):
            t = -0.06 + 0.035 * i
            run([hip + a * t * high + front * 0.095 * high - up * 0.02 * high, hip + a * (t - 0.02) * high + front * 0.03 * high + up * 0.066 * high, hip + a * (t - 0.01) * high - front * 0.07 * high + up * 0.03 * high], [0.010, 0.013, 0.010], 0.010)
    return clay


def bird(clay, x, y, z, long, side=1, up=0.0):
    """A small bird that looks to the side `side`, with its wings folded or, with `up`, spread."""
    clay.add(kit.egg((x, y, z), (long * 0.42, long * 0.22, long * 0.22)), 0.002).add(kit.egg((x + side * long * 0.42, y, z + long * 0.18), (long * 0.15, long * 0.14, long * 0.14)), long * 0.1)
    clay.add(kit.limb((x + side * long * 0.52, y, z + long * 0.18), (x + side * long * 0.68, y, z + long * 0.14), long * 0.05, long * 0.02), 0.001).add(kit.limb((x - side * long * 0.35, y, z), (x - side * long * 0.8, y, z - long * 0.1), long * 0.12, long * 0.05), long * 0.1)
    if up:
        clay.add(kit.limb((x, y, z + long * 0.1), (x - side * long * 0.45, y, z + long * 0.7), long * 0.14, long * 0.04), long * 0.08)
    return clay


def timber(clay, foot, top, arm=0.30, wide=0.055, thick=0.045, at=0.76, lean=0.0):
    """A cross from `foot` to `top`, whose arms reach `arm` to both sides at the part `at` of its length. `lean` turns the arms out of the picture, in degrees."""
    foot, top = np.array(foot, float), np.array(top, float)
    d = (top - foot) / np.linalg.norm(top - foot)
    a = np.cross(d, (0, 1.0, 0))
    a = a / np.linalg.norm(a)
    n = np.cross(a, d)
    r = math.radians(lean)
    a, n = a * math.cos(r) + n * math.sin(r), n * math.cos(r) - a * math.sin(r)
    m = np.column_stack((a, n, d)).astype(np.float32)
    clay.add(kit.slab(tuple((foot + top) / 2), (wide / 2, thick / 2, np.linalg.norm(top - foot) / 2), m, 0.003), 0.002)
    if arm:
        clay.add(kit.slab(tuple(foot + (top - foot) * at), (arm, thick / 2, wide / 2), m, 0.003), 0.002)
    return clay
