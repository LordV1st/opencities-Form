"""Sharks as a kit, on top of tier_kit.py: a body from its outline, fins as thin plates, a head with eyes, mouth, spiracles and gill slits, and skin.

A shark swims along x with its nose at +0.5 and its tail at -0.5 of its length, its back up, and its axis at height 0. `s` runs from 0 at the nose to 1 at the tip of the tail.
All proportions are shares of the whole length, so one table describes a shark of any size. The body is straight: the viewer bends it (engine/inside/swim.ts).
"""
import bpy
import numpy as np
from scipy.interpolate import PchipInterpolator

from tier_kit import Flesh, Frame, chain, loft, mix, tones, unit, units
from denkmal_kit import cloud, dress, egg, empty, path, rod, smooth
from tier_packen import ball, dressed, numbers, paper, save


class Fin:
    """A fin: a thin plate between the edge that cuts the water, `lead`, and the one behind it, `trail`. Spots are [toward the head, away from the body] as shares of the length, from the front of its root to its tip, and on to the end of its root."""

    def __init__(self, root, out, lead, trail, thick, fore=(1, 0, 0), edge=0.0016, foot=0.0):
        self.root, self.thick, self.rim, self.foot = np.array(root, float), thick, edge, foot
        self.out = unit(np.array(out, float) - unit(fore) * np.dot(unit(fore), out))
        self.fore, self.side = unit(fore), unit(np.cross(unit(fore), self.out))
        line = lambda spots: np.array([q for q, _ in path([(a, b, 0) for a, b in spots], [0] * len(spots), 9)])[:, :2]
        self.lead, self.trail = line(lead), line(trail)
        self.ring = np.r_[self.lead, self.trail[1:]]
        self.high = self.ring[:, 1].max()

    def into(self, p):
        """Spots of the shark in the fin's own frame: toward the head, away from the body, and out of the plate."""
        q = p - self.root
        return q @ self.fore, q @ self.out, q @ self.side

    def edge(self, p):
        """Moves corners that lie on the rounded rim out to one clean line. A light copy has too few of them there for a round rim, and its outline would look frayed."""
        f, w, v = self.into(p)
        best, near = np.full(len(p), 9.0), np.zeros((len(p), 2))
        for a, b in zip(self.ring, self.ring[1:]):
            d = b - a
            t = np.clip(((f - a[0]) * d[0] + (w - a[1]) * d[1]) / max(d @ d, 1e-12), 0, 1)
            q = a + t[:, None] * d
            far = np.hypot(f - q[:, 0], w - q[:, 1])
            best, near = np.minimum(far, best), np.where((far < best)[:, None], q, near)
        rim = ~self.within(f, w) & (best < 2.2 * self.rim) & (np.abs(v) < 1.6 * self.rim) & (np.abs(w) > self.foot + 2 * self.rim) & (best > 1e-6)
        out = (np.c_[f, w] - near)[rim] / best[rim][:, None]
        f[rim], w[rim] = (near[rim] + out * self.rim).T
        v[rim] *= 0.12
        return self.root + f[:, None] * self.fore + w[:, None] * self.out + v[:, None] * self.side

    @staticmethod
    def off(f, w, line):
        """How far spots of the plate are from a line."""
        best = np.full(f.shape, 9.0)
        for a, b in zip(line, line[1:]):
            d = b - a
            t = np.clip(((f - a[0]) * d[0] + (w - a[1]) * d[1]) / max(d @ d, 1e-12), 0, 1)
            best = np.minimum(best, (f - a[0] - t * d[0]) ** 2 + (w - a[1] - t * d[1]) ** 2)
        return np.sqrt(best)

    def within(self, f, w):
        inside, ring = np.zeros(f.shape, bool), self.ring
        for a, b in zip(ring, np.roll(ring, -1, 0)):
            if a[1] != b[1]:
                inside ^= ((a[1] > w) != (b[1] > w)) & (f < (b[0] - a[0]) * (w - a[1]) / (b[1] - a[1]) + a[0])
        return inside

    def shape(self, long):
        """The plate as clay, for a shark this long. It is thickest near its front and its root."""
        spots = np.array([self.root + self.fore * f + self.out * w + self.side * s for f, w in self.ring for s in (-self.thick, self.thick)]) * long

        def far(x, y, z):
            x, y, z = np.broadcast_arrays(x, y, z)
            p = np.stack([x.ravel(), y.ravel(), z.ravel()], 1) / long
            f, w, v = self.into(p)
            front, back, v = self.off(f, w, self.lead), self.off(f, w, self.trail), np.abs(v)
            inside, wide = self.within(f, w), self.high * 0.55
            half = self.rim + self.thick * (1 - 0.8 * np.clip(w / self.high, 0, 1)) * smooth(0, 0.35 * wide, front) ** 0.7 * smooth(0, 1.5 * wide, back) ** 0.8
            d = np.where(inside, v - half, np.hypot(v, np.minimum(front, back)) - self.rim)
            return (d * long).reshape(x.shape).astype(np.float32)
        return far, spots.min(0), spots.max(0)

    def seen(self, p):
        """How much a spot belongs to this fin, from 0 to 1, how far it is on the way from the skin, at `foot`, to the tip, and how near the trailing edge it lies, in shares of the shark's length."""
        f, w, v = self.into(p)
        on = self.within(f, w) | (np.minimum(self.off(f, w, self.lead), self.off(f, w, self.trail)) < 2.5 * self.rim)
        return on * smooth(self.thick * 2.2 + 0.004, self.thick * 1.3 + 0.002, np.abs(v)), np.clip((w - self.foot) / (self.high - self.foot), 0, 1), self.off(f, w, self.trail)


class Shark:
    """`rows` are [s, up to the back, down to the belly, half of the width]. The tables of the fins say where the skin is by themselves: `fin` puts each on it."""

    def __init__(self, long, rows, tail, eye, spiracle, gills, mouth, nostril):
        self.long, self.rows, self.tail = long, np.array(rows, float), tail
        self.eye, self.spiracle, self.gills, self.mouth, self.nostril = eye, spiracle, gills, mouth, nostril
        self.line = [PchipInterpolator(self.rows[:, 0], self.rows[:, i]) for i in (1, 2, 3)]
        self.fins, self.spines = {}, []

    def skin(self, s, turn, deep=0.0):
        """A spot of the skin: `turn` is 0 on the back, 90 on its left side and 180 on the belly. `deep` goes in. All in shares of the length."""
        up, down, wide = (float(f(s)) for f in self.line)
        a, tall = np.radians(turn), (up + down) / 2
        p = np.array([0.5 - s, wide * np.sin(a), (up - down) / 2 + tall * np.cos(a)])
        return p - self.way(s, turn) * deep

    def way(self, s, turn):
        """The way out of the skin at a spot."""
        up, down, wide = (float(f(s)) for f in self.line)
        a, e = np.radians(turn), 0.004
        grow = np.mean([(float(f(min(1, s + e))) - float(f(max(0, s - e)))) / (2 * e if s > e else s + e) for f in self.line])
        return unit((grow, np.sin(a) / wide * (up + down) / 2, np.cos(a)))

    def body(self, cell):
        L, c = self.long, None
        lo, hi = np.array([-0.54, -0.21, -0.12]) * L, np.array([0.52, 0.21, 0.13]) * L
        c = Flesh(lo, hi, cell)
        # The body runs out within the plate of the tail, without a step.
        s, up, down, wide = self.rows[-1]
        rows = np.r_[self.rows, [(s + 0.035, 0.62 * up, 0.62 * down, 0.55 * wide), (s + 0.075, 0.25 * up, 0.25 * down, 0.22 * wide)]]
        rows = [[(0.5 - s) * L, up * L, down * L, wide * L] for s, up, down, wide in rows[::-1]]
        c.add(loft(Frame((0, 0, 0), (1, 0, 0)), rows, 2.0))
        # The spine goes on into the upper half of the tail.
        c.add(chain([[(0.5 - s) * L, 0, z * L, r * L] for s, z, r in self.tail]), 0.012 * L)
        for name, fin in self.fins.items():
            c.add(fin.shape(L), (0.020 if name.startswith("breast") else 0.012) * L)
        self.head(c)
        return c

    def head(self, c):
        L = self.long
        at = lambda s, turn, deep=0.0: self.skin(s, turn, deep) * L
        for side in (1, -1):
            # The eye: a low bulge, and the opening between the lids, a long oval.
            s, turn, wide, high = self.eye["s"], self.eye["turn"] * side, self.eye["wide"], self.eye["high"]
            m = self.look(side)
            c.add(egg(at(s, turn, 0.26 * wide), np.array([0.36, 0.80, 0.50]) * wide * L, m), 0.016 * L)
            c.cut(egg(at(s, turn), np.array([0.34, 0.50, 0.5 * high]) * wide * L, m), 0.0016 * L)
            # The hole behind it, through which it breathes when its mouth is busy.
            s, turn, size = self.spiracle
            c.add(egg(at(s - 0.008, turn * side, 0.003), np.array([0.011, 0.007, 0.007]) * L), 0.008 * L)
            c.cut(egg(at(s, turn * side, 0.0), np.array([size * 1.2, size * 0.8, size * 0.55]) * L), 0.0015 * L)
            # Five slits, each behind a flap of skin.
            first, last, top, low = self.gills
            for i in range(5):
                s = first + (last - first) * i / 4
                grow = 1 - 0.10 * abs(i - 1.5)
                arc = [top + (low - top) * t for t in np.linspace(0.5 - 0.5 * grow, 0.5 + 0.5 * grow, 6)]
                lean = [s + 0.007 * np.sin(np.pi * t) for t in np.linspace(0, 1, 6)]
                c.run([at(a - 0.0042, t * side, 0.0012) for a, t in zip(lean, arc)], np.array([0.6, 1.9, 2.5, 2.5, 1.9, 0.6]) * 0.001 * L, 0.0040 * L)
                c.run([at(a, t * side, 0.0004) for a, t in zip(lean, arc)], np.array([0.3, 1.0, 1.4, 1.4, 1.0, 0.3]) * 0.001 * L, 0.0012 * L, away=True)
            # The nostril under the snout, with its small flap.
            s, turn, size = self.nostril
            c.cut(egg(at(s, turn * side, 0.0006), np.array([size * 0.45, size, size * 0.6]) * L, np.array([[0.8, 0.6 * side, 0], [-0.6 * side, 0.8, 0], [0, 0, 1]], np.float32)), 0.0012 * L)
            c.add(egg(at(s + size * 0.25, (turn - 3) * side, 0.0008), np.array([size * 0.20, size * 0.42, size * 0.5]) * L), 0.0010 * L)
        # The mouth lies across the underside. Its corners run out into a furrow each.
        front, corner, wide, lip = self.mouth
        bow = np.linspace(-1, 1, 13)
        spots = [at(front + (corner - front) * abs(t) ** 2.2, 180 - wide * t, 0.0006) for t in bow]
        c.run([at(front + (corner - front) * abs(t) ** 2.2 + 0.010, 180 - wide * 0.9 * t, 0.0035) for t in bow[1:-1]], [lip * 1.9 * L] * 11, 0.010 * L)
        c.run(spots, [lip * L * (1 - 0.55 * abs(t) ** 3) for t in bow], 0.0014 * L, away=True)
        for side in (1, -1):
            a = [at(corner + ds, (180 - wide * side) - side * dt, 0.0004) for ds, dt in ((-0.012, 6), (0.0, 3), (0.012, 5))]
            c.run(a, np.array([0.4, 1.0, 0.4]) * lip * 0.75 * L, 0.0014 * L, away=True)
        # The sense line along the flank, a fine furrow.
        for side in (1, -1):
            c.run([at(s, 72 * side + 1.2 * np.sin(23 * s), -0.0005) for s in np.linspace(0.16, 0.71, 40)], np.r_[np.full(34, 0.0009), np.linspace(0.0008, 0.0002, 6)] * L, 0.0012 * L, away=True)

    def look(self, side):
        """Where an eye looks: its rotation, whose first column points out of it and whose second runs toward the nose."""
        out = self.way(self.eye["s"], self.eye["turn"] * side)
        fore = unit(np.array([1.0, 0, 0]) - out * out[0])
        return np.stack([out, fore, np.cross(out, fore)], 1).astype(np.float32)

    def eyes(self, paint):
        """The eyes are flatter than balls. They fill the opening between the lids and stand out of it a little."""
        L, wide, high, both = self.long, self.eye["wide"], self.eye["high"], []
        for side, name in ((1, "links"), (-1, "rechts")):
            m = self.look(side)
            ob = ball(f"auge-{name}", (0, 0, 0), m, 0.58 * wide * L, paint)
            at, flat = self.skin(self.eye["s"], self.eye["turn"] * side, 0.155 * wide) * L, m @ np.diag([0.54, 1, 1.18 * high]).astype(np.float32) @ m.T
            co = numbers(ob.data.vertices, "co", 3) @ flat.T + at
            ob.data.vertices.foreach_set("co", co.astype(np.float32).ravel())
            ob.data.update()
            both.append(ob)
        return both

    def thorns(self):
        """The spines before the fins, of the same stuff as teeth."""
        L, look = self.long, bpy.data.materials.new("dorn")
        look.use_nodes = True
        main = next(n for n in look.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        main.inputs["Base Color"].default_value, main.inputs["Roughness"].default_value = (*tones("#5a5044"), 1), 0.6
        return [dress(rod(f"dorn-{i}", [(x * L, 0, z * L) for x, z, r in spine], [r * L for x, z, r in spine], 10, 5), look) for i, spine in enumerate(self.spines)]

    def trim(self, low):
        """Gives the fins of a light copy clean edges."""
        p = numbers(low.data.vertices, "co", 3) / self.long
        for fin in self.fins.values():
            p = fin.edge(p)
        low.data.vertices.foreach_set("co", (p * self.long).astype(np.float32).ravel())
        low.data.update()

    def round(self, p):
        """Where spots of the skin lie: `s`, and 1 on the back, 0 at the side and -1 on the belly. In shares of the length."""
        s = 0.5 - p[:, 0]
        up, down = (f(np.clip(s, 0, self.rows[-1, 0])) for f in self.line[:2])
        return s, np.clip((p[:, 2] - (up - down) / 2) / ((up + down) / 2), -1.5, 1.5)


def upright(lead, trail, thick, foot=0.0):
    """A fin on the back, or the tail. Its spots are [s, height] of the shark, which is easier to read. `foot` is how high the back is there."""
    return Fin((0, 0, 0), (0, 0, 1), [(0.5 - a, b) for a, b in lead], [(0.5 - a, b) for a, b in trail], thick, foot=foot)


def leather(p, n, color, long, seed=1):
    """What time does to a skin: soft patches, fine specks, and a few pale scratches."""
    q = p * long
    patch, fine = cloud(*q.T, 0.045, seed), cloud(*q.T, 0.0042, seed + 1)
    speck = cloud(*q.T, 0.0016, seed + 2)
    color = color * (1 + 0.13 * patch + 0.07 * fine + 0.06 * speck)[:, None]
    return np.clip(color, 0.0004, 1)


def scars(p, long, many, rng, size=(0.012, 0.05)):
    """Fine pale lines, as rubbing and mating leave them. From 0 to 1."""
    out = np.zeros(len(p), np.float32)
    q = p * long
    spots = q[rng.integers(0, len(q), many)]
    for at in spots:
        way = unit(rng.normal(size=3) * (1, 0.6, 0.6))
        half = rng.uniform(*size) * long / 2
        near = np.flatnonzero(np.abs(q - at).max(1) < half + 0.003)
        d = q[near] - at
        t = np.clip(d @ way, -half, half)
        bow = np.cross(way, (0, 0, 1)) * (0.18 * half * (1 - (t / half) ** 2))[:, None]
        off = np.linalg.norm(d - t[:, None] * way - bow, axis=1)
        out[near] = np.maximum(out[near], smooth(0.0011, 0.0003, off) * (1 - (np.abs(t) / half) ** 2) * rng.uniform(0.3, 1))
    return out


def shining(iris, rim="#0b0d0f", pupil=(0.60, 0.68)):
    """An eye for the deep: a large pupil, and a narrow iris around it."""
    def paint(u, v):
        r = np.hypot(u, v)
        ray = cloud(u * 3, v * 3, r, 0.16, 4)
        c = tones(iris) * (1 + 0.4 * ray[:, None])
        c = mix(c, tones("#030406"), smooth(pupil[1], pupil[0], r))
        return np.clip(mix(c, tones(rim), smooth(0.86, 0.95, r)), 0, 1)
    return paint


def glowing(low, size, shine):
    """A picture of where the skin gives light of its own. `shine(p, n)` says how much, from 0 to 1."""
    p, n, at = paper(low, size)
    body = low.data.materials[0].node_tree.nodes
    g = np.clip(shine(p, n), 0, 1)[:, None] * np.ones((1, 3), np.float32)
    full = np.zeros((size, size, 4), np.float32)
    full[..., 3] = 1
    full[at] = np.c_[g, np.ones(len(g))]
    im = bpy.data.images.new(f"{low.name}-glow", size, size, alpha=False)
    im.pixels.foreach_set(full.ravel())
    im.update()
    im.pack()
    node = body.new("ShaderNodeTexImage")
    node.image = im
    main = next(q for q in body if q.type == "BSDF_PRINCIPLED")
    low.data.materials[0].node_tree.links.new(node.outputs[0], main.inputs["Emission Color"])
    main.inputs["Emission Strength"].default_value = 1.0


def build(shark, file, cell, paint, iris, shine=None, budget=42000, size=2048, rough=0.62, fine=None):
    """Models a shark, makes its light copy with pictures, and writes it. `paint`, `shine` and `fine` get spots as shares of the length."""
    empty()
    L = shark.long
    own = lambda f: (lambda p, *n: f(p / L, *n))
    high = shark.body(cell).mesh("body", 1)
    low = dressed(high, budget, size, "haut", own(paint), rough, shade=0.45, reach=0.004 * L, fine=own(fine) if fine else None, grit=0.00012, trim=shark.trim)
    if shine:
        glowing(low, size, own(shine))
    save(file, [low, *shark.eyes(iris), *shark.thorns()])
    return high, low
