"""Groups of carved people, as they stand in the stations of the Way of the Cross. Each one is formed in clay of its own, with cloth that falls in folds.

Spots on a person are in heights of that person, as in denkmal_gewand. Spots that are called `there` are in meters in the group.
"""
import math

import numpy as np

import denkmal_kit as kit
from denkmal_gewand import Person, rough


def eased(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def drape(clay, at, turn, high, deep=0.013, size=0.050, along=(0, 0, 1), seed=1, low=-1.0, top=0.80):
    """Carves the folds of cloth into everything in this lump: narrow valleys that run `along` the cloth, `size` apart, in heights of the person."""
    spots = np.nonzero(np.abs(clay.f) < 0.035)
    if not len(spots[0]):
        return
    q = np.stack([clay.ax[i][spots[i]] for i in range(3)], 1) - np.array(at, np.float32)
    q = (q @ np.asarray(turn, np.float32)) / high
    d = np.array(along, np.float32) / np.linalg.norm(along)
    s = q @ d
    # The cloth doesn't fall quite straight.
    q = q + np.stack([0.045 * kit.cloud(q[:, 0], q[:, 1], q[:, 2], 0.16, seed + 9), 0.045 * kit.cloud(q[:, 0], q[:, 1], q[:, 2], 0.16, seed + 17), 0 * s], 1)
    flat = q - s[:, None] * d
    fold = lambda size, seed: kit.cloud(*(flat / size + (s / (size * 7))[:, None] * d + 40).T, 1.0, seed)
    a, b = fold(size, seed), fold(size * 0.5, seed + 3)
    cut = 1.25 * np.clip(1 - np.abs(a) / 0.34, 0, 1) ** 1.4 - 0.55 * np.clip(np.abs(a), 0, 1) + 0.45 * np.clip(1 - np.abs(b) / 0.30, 0, 1) ** 1.5
    fade = np.clip((top - q[:, 2]) / 0.22, 0.0, 1.0) * np.clip((q[:, 2] - low) / 0.05, 0, 1) * (0.55 + 0.45 * np.clip((0.62 - q[:, 2]) / 0.25, 0, 1))
    clay.f[spots] += (deep * high * cut * fade).astype(np.float32)


class Figure(Person):
    """Someone in a group. `bow` bends the upper body forward and `side` to the viewer's right, in degrees."""

    def __init__(self, clay, x, y, z, high, turn=0.0, bow=0.0, side=0.0, seed=1, **more):
        super().__init__(clay, x, y, z, high, turn, **more)
        self.bow, self.side, self.seed, self.draped = bow, side, seed, False

    def p(self, x, y, z):
        if self.bow or self.side:
            t, h = eased((z - 0.44) / 0.20), z - 0.52
            a, b = math.radians(self.bow) * t, math.radians(self.side) * t
            y, h = y * math.cos(a) - h * math.sin(a), h * math.cos(a) + y * math.sin(a)
            x, h = x * math.cos(b) + h * math.sin(b), h * math.cos(b) - x * math.sin(b)
            z = 0.52 + h
        return super().p(x, y, z)

    def body(self, waist=0.56):
        for s in (-1, 1):
            self.run([(s * 0.042, 0.010, waist), (s * 0.040, 0.006, 0.63), (s * 0.044, 0.0, 0.73), (s * 0.052, 0.006, 0.785)], [0.066, 0.058, 0.062, 0.044], 0.02)
        return self.run([(-0.092, 0.010, 0.792), (0, 0.004, 0.815), (0.092, 0.010, 0.792)], [0.033, 0.036, 0.033], 0.02)

    def girdle(self, z=0.60):
        """A belt, with the cloth that swells over it."""
        self.run([(math.sin(a) * 0.102, 0.006 - math.cos(a) * 0.074, z + 0.018) for a in np.linspace(-1.9, 1.9, 9)], [0.013] * 9, 0.014)
        return self.run([(math.sin(a) * 0.100, 0.006 - math.cos(a) * 0.072, z - 0.004) for a in np.linspace(-1.9, 1.9, 9)], [0.007] * 9, 0.004)

    def robe(self, wide=0.13, hem=0.0, trail=0.0, belt=False, waist=0.58):
        """A robe to the ground. `trail` lets it run out behind."""
        self.body(waist)
        for s in (-1, 1):
            self.run([(s * 0.042, 0.010, waist + 0.02), (s * 0.046, 0.004, (waist + hem) / 2), (s * wide * 0.46, 0.004, hem + 0.02)], [0.062, 0.070, wide * 0.58], 0.02)
        self.run([(0, -0.02, waist), (0, -0.024, (waist + hem) / 2), (0, -0.030, hem + 0.02)], [0.055, 0.062, wide * 0.52], 0.02)
        if trail:
            self.run([(0, 0.03, 0.40), (0, 0.08, 0.16), (0, 0.10 + trail, 0.03)], [0.07, 0.085, 0.055], 0.03)
        for s in (-1, 1):
            self.run([(s * 0.048, -0.055, 0.018), (s * 0.058, -0.112, 0.012)], [0.020, 0.013], 0.004)
        if belt:
            self.belted = True
        return self

    def tunic(self, hem=0.32, stride=0.05, boots=False, wide=0.076):
        """A short robe with a belt over the legs. `stride` sets the foot at the viewer's right ahead."""
        self.body()
        self.belted, self.legs = True, (stride, boots)
        for s in (-1, 1):
            self.run([(s * 0.042, 0.006, 0.57), (s * 0.050, -s * stride * 0.4, 0.46), (s * 0.060, -s * stride * 0.7, hem + 0.02)], [0.064, 0.070, wide], 0.02)
        return self

    def kneel(self, one=0, back=0.26, wide=0.10, trail=0.06):
        """On both knees, or with one foot ahead: `one` is its side. The robe lies around on the ground."""
        self.drop = 0.27
        self.body()
        for s in (-1, 1):
            if s == one:
                self.run([(s * 0.045, 0.0, 0.53), (s * 0.075, -0.19, 0.285), (s * 0.075, -0.195, 0.05)], [0.070, 0.056, 0.050], 0.02).run([(s * 0.075, -0.19, 0.03), (s * 0.085, -0.27, 0.016)], [0.024, 0.015], 0.006)
            else:
                self.run([(s * 0.045, 0.0, 0.53), (s * 0.065, -0.060, 0.065), (s * 0.070, back * 0.6, 0.055), (s * 0.05, back, 0.035)], [0.070, 0.060, 0.052, 0.030], 0.02)
            self.run([(s * 0.05, 0.02, 0.36), (s * wide, 0.05, 0.12), (s * (wide + trail), 0.08, 0.020)], [0.07, 0.055, 0.030], 0.03)
        return self.run([(0, -0.02, 0.50), (0, -0.045, 0.25), (0, -0.085, 0.03)], [0.060, 0.060, 0.045], 0.03)

    def cloth(self, deep=0.013, size=0.050, along=(0, 0, 1)):
        """The folds of everything so far. Arms and head come after it, and call it if nobody did."""
        if not self.draped:
            self.draped = True
            drape(self.c, self.at, self.m, self.high, deep, size, along, self.seed)
            if getattr(self, "belted", False):
                self.girdle()
            if getattr(self, "legs", None):
                stride, boots = self.legs
                for s in (-1, 1):
                    self.run([(s * 0.048, 0.0, 0.40), (s * 0.055, -s * stride * 0.9 - 0.014, 0.27), (s * 0.054, -s * stride + 0.014, 0.17), (s * 0.056, -s * stride + 0.012, 0.05)], [0.040, 0.034, 0.032 if not boots else 0.036, 0.020 if not boots else 0.028], 0.010)
                    self.run([(s * 0.056, -s * stride + 0.014, 0.022), (s * 0.066, -s * stride - 0.088, 0.013)], [0.022, 0.014], 0.006)
                    if boots:
                        self.run([(s * 0.055 + math.sin(a) * 0.036, -s * stride - 0.002 - math.cos(a) * 0.036, 0.245) for a in np.linspace(-1.8, 1.8, 7)], [0.008] * 7, 0.004)
        return self

    def cloak(self, side=0, low=0.10, wide=0.115):
        """A cloak down the back, and with `side` a wide cloth from that shoulder to the other hip."""
        for s in (-1, 1):
            self.run([(s * 0.080, 0.020, 0.800), (s * 0.108, 0.045, 0.66), (s * (0.065 + wide * 0.4), 0.055, 0.40), (s * wide, 0.055, low)], [0.028, 0.030, 0.034, 0.038], 0.02)
        self.run([(0, 0.040, 0.80), (0, 0.062, 0.6), (0, 0.062, low)], [0.045, 0.058, 0.045 + wide * 0.3], 0.03)
        self.cloth()
        if side:
            line = lambda i, d=0.0: [(-side * 0.092, -0.030 - d, 0.800 - 0.012 * i), (-side * 0.030, -0.074 - d, 0.700 - 0.034 * i), (side * 0.050, -0.076 - d, 0.600 - 0.044 * i), (side * 0.112, -0.030 - d, 0.545 - 0.048 * i)]
            for i in (0, 1, 2):
                self.run(line(i), [0.024, 0.028, 0.030, 0.026], 0.016)
            for i in (0.35, 1.2, 2.1):
                self.run(line(i, 0.030), [0.006, 0.010, 0.010, 0.006], 0.008, True)
            # What hangs over the arm and down the side.
            self.run([(side * 0.112, -0.030, 0.50), (side * 0.122, -0.040, 0.36), (side * 0.118, -0.045, 0.24)], [0.030, 0.026, 0.012], 0.014)
        return self

    def arm(self, side, hand=None, elbow=None, there=None, bare=False, sleeve=0.030, cuff=0.027, fingers=(0, 0, 0), wide=False):
        """One arm: `side` is -1 for the one at the viewer's left. Its hand is at `hand` on the person or `there` in the group. `wide` lets the sleeve hang open."""
        self.cloth()
        h = self.high
        a, b = np.array(self.p(side * 0.096, 0.008, 0.785)), np.array(there if there is not None else self.p(*hand), float)
        if elbow is not None:
            e = np.array(self.p(*elbow))
        else:
            # The elbow hangs below the line from shoulder to hand, as far as the length of the arm says.
            line, out = b - a, np.array(self.m @ np.array((side * 0.75, 0.25, 0.0))) + np.array((0, 0, -1.0))
            far = np.linalg.norm(line)
            out -= line * (out @ line) / max(1e-6, far * far)
            e = (a + b) / 2 + out / max(1e-6, np.linalg.norm(out)) * math.sqrt(max(0.0004, (0.165 * h) ** 2 - (far / 2) ** 2))
        w = e + (b - e) * 0.80
        r = [v * h for v in ((0.0215, 0.0185, 0.0125) if bare else (sleeve, sleeve * 0.94, cuff))]
        run = lambda pts, radii, k=0.010, away=False: self.c.run([tuple(p) for p in pts], radii, k * h, 6, away)
        run([a, (a + e) / 2, e, (e + w) / 2, w], [r[0], r[0] * 0.97, r[1], (r[1] + r[2]) / 2, r[2]])
        if not bare:
            # Folds across the sleeve, closest where it bends.
            for p, q, spots in ((a, e, (0.45, 0.68, 0.88)), (e, w, (0.12, 0.34, 0.62))):
                d = (q - p) / max(1e-6, np.linalg.norm(q - p))
                u = np.cross(d, (0, 1.0, 0.2))
                u = u / np.linalg.norm(u)
                v = np.cross(d, u)
                for i, t in enumerate(spots):
                    o, bias = p + (q - p) * t, 0.55 * (-1) ** i
                    run([o + (u * math.cos(f) + v * math.sin(f)) * r[0] * 1.02 + d * r[0] * bias * math.cos(f) for f in np.linspace(0, 2 * math.pi, 9)], [0.0045 * h] * 9, 0.006, True)
            if wide:
                run([w, w + np.array((0, 0, -0.05 * h)), w + np.array((0, 0, -0.10 * h)) + (e - w) * 0.25], [r[2], 0.020 * h, 0.010 * h], 0.012)
            run([w - (w - e) * 0.10, w + (b - w) * 0.35], [r[2] * 0.62, r[2] * 0.62], 0.004, True)
        # The hand: a palm, fingers and a thumb.
        d = (b - w) / max(1e-6, np.linalg.norm(b - w))
        tip = np.array(fingers, float) if any(fingers) else d
        tip = tip / np.linalg.norm(tip)
        run([w - d * 0.02 * h, b], [0.0115 * h, 0.0140 * h], 0.004)
        run([b, b + tip * 0.030 * h, b + tip * 0.052 * h + np.array((0, 0, -0.008 * h))], [0.0125 * h, 0.0100 * h, 0.0065 * h], 0.004)
        thumb = np.cross(d, (0, 0, 1.0)) * -side
        thumb = thumb / max(1e-6, np.linalg.norm(thumb))
        run([b, b + thumb * 0.016 * h + tip * 0.020 * h + np.array((0, 0, 0.012 * h))], [0.0070 * h, 0.0055 * h], 0.003)
        return self

    def head(self, nod=0.0, turn=0.0, tilt=0.0, scale=1.12, turban=False, cap=False, **more):
        self.cloth()
        super().head(nod=nod, turn=turn, tilt=tilt, scale=scale, **more)
        if turban or cap:
            t = kit.turned(0, tilt, 0) @ kit.turned(0, 0, turn) @ kit.turned(nod, 0, 0)
            o = np.array((0, -0.012, 0.925)) + np.array((math.sin(math.radians(tilt)) * 0.03, -math.sin(math.radians(nod)) * 0.03, 0))
            for i in range(4 if turban else 1):
                r = 0.058 - 0.007 * i
                self.run([tuple(o + t @ (np.array((math.sin(a) * r, 0.006 - math.cos(a) * r, 0.030 + 0.015 * i + 0.010 * math.sin(a + i))) * scale)) for a in np.linspace(0, 2 * math.pi, 13)], [0.0125 * scale] * 13, 0.004)
            self.egg(tuple(o + t @ (np.array((0, 0.008, 0.055)) * scale)), (0.046 * scale, 0.046 * scale, 0.034 * scale), 0.006)
        return self


class Group:
    """People of plaster on one plate. It reaches `wide` meters to both sides, and stands on height 0."""

    def __init__(self, wide=0.70, high=1.35, back=0.34, front=-0.36, cell=0.0045, plate=0.05, rocky=0.018):
        self.lo, self.hi, self.cell, self.lumps, self.seed = (-wide - 0.03, front - 0.02, -0.02), (wide + 0.03, back + 0.02, high), cell, [], 10
        self.c = kit.Clay(self.lo, self.hi, cell)
        self.c.add(kit.slab((0, (front + back) / 2, plate / 2), (wide, (back - front) / 2, plate / 2), None, 0.012))
        if rocky:
            self.c.press((self.lo[0], self.lo[1], plate - 0.015), (self.hi[0], self.hi[1], plate + 0.05), lambda x, y, z: -rocky * np.clip(kit.cloud(x, y, 0 * z, 0.16, 4) + 0.4 * kit.cloud(x, y, 0 * z, 0.05, 5), -0.2, 1))
        self.plate = plate

    def lump(self, x=0.0, reach=9.0):
        """Clay of its own for one person, on the same grid."""
        at = lambda v: int(np.clip(round((v - self.lo[0]) / self.cell), 0, len(self.c.ax[0]) - 1))
        i, j = at(x - reach), at(x + reach) + 1
        c = object.__new__(kit.Clay)
        c.cell, c.lo, c.ax = self.cell, self.c.lo, [self.c.ax[0][i:j], self.c.ax[1], self.c.ax[2]]
        c.f = np.full([len(a) for a in c.ax], kit.FAR, np.float32)
        self.lumps.append((i, j, c))
        return c

    def one(self, x, y, turn=0.0, high=1.03, z=None, reach=0.62, **more):
        self.seed += 7
        return Figure(self.lump(x, reach), x, y, self.plate - 0.005 if z is None else z, high, turn, seed=self.seed, **more)

    def done(self, look, z=0.0, y=0.0, size=1.0, x=0.0):
        for i, j, c in self.lumps:
            self.c.f[i:j] = np.minimum(self.c.f[i:j], c.f)
        self.lumps.clear()
        rough(self.c, self.lo, self.hi, 0.0006)
        return kit.moved([kit.dress(self.c.mesh("figures", 1), look)], x, y, z, 0, size)


def fallen(clay, hip, shoulder, head, knees, feet, hands, high, seed=3, robe=0.0):
    """Someone in a robe who went down on hands and knees. All spots are in meters, `knees`, `feet` and `hands` with the one closer to us first."""
    hip, shoulder, head = (np.array(v, float) for v in (hip, shoulder, head))
    near, a = np.array((0, -1.0, 0)), (shoulder - hip) / np.linalg.norm(shoulder - hip)
    run = lambda pts, radii, k=0.015, away=False: clay.run([tuple(p) for p in pts], [r * high for r in radii], k * high, 6, away)
    for s, knee, foot in ((1, knees[0], feet[0]), (-1, knees[1], feet[1])):
        o = near * s * 0.045 * high
        run([hip + o, (hip + shoulder) / 2 + o + np.array((0, 0, 0.02 * high)), shoulder + o], [0.075, 0.066, 0.056], 0.025)
        run([hip + o, np.array(knee, float), np.array(foot, float)], [0.072, 0.062, 0.040], 0.03)
    # The robe hangs from the body to the ground.
    mid = (hip + np.array(knees[0], float)) / 2
    run([hip + near * 0.05 * high, mid + near * 0.05 * high, np.array((mid[0], knees[0][1] - 0.05 * high, 0.05 + robe))], [0.06, 0.06, 0.04], 0.03)
    drape(clay, (hip[0], hip[1], 0.0), np.eye(3), high, 0.014, 0.050, (0.45 * (1 if a[0] < 0 else -1), 0, 1), seed, top=2.0)
    for s, hand in ((1, hands[0]), (-1, hands[1])):
        p, h = shoulder + near * s * 0.085 * high, np.array(hand, float)
        e = (p + h) / 2 + np.array((-a[0] * 0.025, -s * 0.02, 0.0)) * high
        run([p, e, e + (h - e) * 0.8], [0.034, 0.030, 0.024], 0.012)
        run([e + (h - e) * 0.75, h, h + np.array((a[0] * 0.05 * high, 0, 0))], [0.013, 0.014, 0.008], 0.005)
    # The neck and the head, seen from its side.
    me = Person(clay, *(head - np.array((0, 0, 0.925 * high))), high, 90 if a[0] > 0 else -90)
    run([shoulder, (shoulder + head) / 2, head], [0.040, 0.030, 0.030], 0.012)
    return me


def tree(clay, foot, top, a, b, wide=0.075, thick=0.055):
    """A cross of two beams: one from `foot` to `top`, and one from `a` to `b`, each flat toward us."""
    for p, q in ((foot, top), (a, b)):
        p, q = np.array(p, float), np.array(q, float)
        d = (q - p) / np.linalg.norm(q - p)
        s = np.cross(d, (0, 1.0, 0))
        s = s / np.linalg.norm(s)
        clay.add(kit.slab(tuple((p + q) / 2), (wide / 2, thick / 2, float(np.linalg.norm(q - p)) / 2), np.column_stack((s, np.cross(s, d) * -1, d)).astype(np.float32), 0.003), 0.002)
    return clay
