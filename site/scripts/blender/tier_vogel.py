"""Birds from scans of mounted ones in museums: without stand, label and string, on a branch, and with eyes that shine again.

    python site/scripts/blender/tier_vogel.py kohlmeise great_tit.glb kohlmeise-roh.glb       # about two minutes each
    node eigene-seite/rundum.mjs kohlmeise-roh.glb kohlmeise

Where a scan comes from and what is estimated stands at each bird below. Feathers aren't drawn anew: they are the photos of the scan, on its fine shapes.
"""
import sys

import numpy as np

from tier_kit import mix, near, tones, unit
from denkmal_kit import cloud, empty, smooth
from tier_ast import branch
from tier_packen import ball, numbers, save
from tier_scan import cut, place, reskinned, scanned, smoothed

import bpy


LIGHT = np.array([0.21, 0.72, 0.07], np.float32)


def axis(p, a, b):
    """How far a spot is from the line through `a` and `b`, and how far along it, from 0 to 1."""
    a, d = np.array(a, np.float32), np.array(b, np.float32) - np.array(a, np.float32)
    t = ((p - a) @ d) / (d @ d)
    return np.linalg.norm(p - a - t[:, None] * d, axis=1), t


def eye(name, at, out, size, iris, pupil):
    """A ball whose front stands at `at` and looks to `out`. `iris` is its color around the black pupil, which reaches `pupil` of the way out."""
    d = unit(out)
    s = unit(np.cross((0, 0, 1), d))

    def paint(u, v):
        r = np.hypot(u, v)
        c = mix(tones("#050404") * np.ones((len(u), 1), np.float32), tones(iris) * (1 + 0.25 * cloud(u, v, 0 * u, 0.09, 4))[:, None], smooth(pupil - 0.04, pupil + 0.04, r))
        return mix(c, tones("#0b0908"), smooth(0.86, 0.95, r))
    return ball(name, np.array(at) - d * size, np.stack([d, s, np.cross(d, s)], 1), size, paint, 128)


class Kohlmeise:
    """Parus major. "Great Tit" by The Watt Institution, CC BY 4.0: https://sketchfab.com/3d-models/great-tit-4198c027860544d2bf84989b3106cef8
    It has no scale: 14 cm from beak to tail are assumed. Branch and eyes are ours."""
    step, turn, budget = 0.0262, 153, 60000
    #: The middle of the turned stick under its feet, in steps of the scan, and how thick it is.
    stick, thick = ((0.30, -1.2, 0.335), (0.661, 1.2, 0.422)), 0.286
    ground = -1.10
    eyes = (((1.985, -0.185, 2.585), (-0.62, 0.72, 0.22)), ((2.415, -0.527, 2.448), (0.90, 0.30, 0.10)))
    ball, iris = 0.078, "#1c120c"

    def away(self, q):
        far, _ = axis(q, *self.stick)
        return (q[:, 2] < 0.10) | (far < self.thick + 0.012)

    def paint(self, q, n, c):
        # Between wings, tail and legs the scan saw nothing, and left a bright gray there.
        lum, spare = c @ LIGHT, c.max(1) - c.min(1)
        lost = smooth(0.10, 0.20, lum) * smooth(0.10, 0.05, spare) * smooth(1.15, 0.95, q[:, 0]) * smooth(-1.3, -1.1, q[:, 0]) * smooth(2.02, 1.90, q[:, 2])
        return mix(c, tones("#3a3531"), lost) * 1.22

    def fine(self, q):
        return np.maximum(0.9 * smooth(1.2, 1.7, q[:, 0]) * smooth(1.7, 2.1, q[:, 2]), 0.8 * smooth(0.95, 0.8, q[:, 2]))

    def branches(self):
        a, b = (np.array(v) for v in self.stick)
        d = b - a
        r = self.thick + 0.006
        way = [a + d * 1.33 + (0.10, 0, -1.65), a + d * 1.36 + (0.06, 0, -1.0), a + d * 1.32 + (0, 0, -0.45), a + d * 1.14 + (0, 0, -0.06), b * 1.0, a + d * 0.5, a, a - d * 0.28 + (0, 0, 0.05), a - d * 0.50 + (0.06, 0, 0.13)]
        thick = [r * 1.30, r * 1.12, r * 1.10, r * 1.02, r, r, r, r * 0.90, r * 0.78]
        twig = [[*(a - d * 0.10), r * 0.5], [*(a - d * 0.24 + (0.35, 0, 0.30)), r * 0.38], [*(a - d * 0.30 + (0.80, 0, 0.62)), r * 0.28], [*(a - d * 0.52 + (1.10, 0, 1.15)), r * 0.20], [*(a - d * 0.60 + (1.45, 0, 1.45)), r * 0.13]]
        return [[[*p, t] for p, t in zip(way, thick)], twig]


class Star:
    """Sturnus vulgaris in its winter plumage. "Szpak" by Wirtualne Muzea Małopolski, CC0: https://sketchfab.com/3d-models/starling-2aefae6ec2e84abe83d4710c47515c85
    The size is the scan's own. It keeps the twig it sits on, without the board below. The gloss of the feathers can't be scanned, so a trace of violet and green is painted into the black."""
    step, turn, budget, rough, reach = 1, -78, 105000, 0.55, 0.0020
    ground = 0.0232
    eyes = (((0.01290, 0.05340, 0.30895), (-0.62, 0.77, 0.14)), ((0.02850, 0.03690, 0.30812), (0.78, -0.60, 0.16)))
    ball, iris = 0.0026, "#2a1a10"

    def away(self, q):
        return q[:, 2] < 0.0240

    def paint(self, q, n, c):
        bird = smooth(0.172, 0.182, q[:, 2])
        lum = c @ LIGHT
        dark = bird * smooth(0.13, 0.05, lum)
        gloss = mix(tones("#231a35"), tones("#12302a"), smooth(0.285, 0.262, q[:, 2] + 0.006 * cloud(*q.T, 0.02, 3)))
        c = mix(c, c * 0.45 + gloss * 0.45, 0.9 * dark)
        light = bird * smooth(0.20, 0.38, lum)
        return mix(c * mix(1.0, 1.12, bird)[:, None], c * np.array([1.16, 1.13, 1.04], np.float32), light)

    def fine(self, q):
        return np.maximum(0.8 * smooth(0.286, 0.298, q[:, 2]), 0.7 * smooth(0.137, 0.145, q[:, 2]) * smooth(0.180, 0.172, q[:, 2]))


class Schleiereule:
    """Tyto alba. "Płomykówka" by Wirtualne Muzea Małopolski, CC0: https://sketchfab.com/3d-models/barn-owl-0e65de5934db4f0eae02835ba7227dcc
    Size, branch and stump are the scan's own."""
    step, turn, budget, rough, reach = 1, -22, 118000, 0.88, 0.0045
    ground = 0.0
    eyes = (((0.0632, -0.0125, 0.4980), (0.12, -0.98, -0.05)), ((0.1062, 0.0142, 0.5005), (0.93, -0.36, -0.05)))
    ball, iris, pupil = 0.0082, "#17100c", 0.80
    feet = ((0.022, 0.085, 0.240), (0.052, 0.150, 0.315))

    def away(self, q):
        return q[:, 2] < 0.0008

    def paint(self, q, n, c):
        # The claws shone in the scanner's light, and those spots stayed white.
        lum, spare = c @ LIGHT, c.max(1) - c.min(1)
        shine = np.maximum(*(near(q, f, (0.05, 0.05, 0.045)) for f in self.feet)) * smooth(0.22, 0.36, lum) * smooth(0.12, 0.06, spare)
        # The lamps of the viewer are warm, so its yellow is taken back a little.
        c = mix(c, tones("#4b433c"), shine)
        return mix(c, (c @ LIGHT)[:, None] * np.ones(3, np.float32), 0.22) * np.array([1.08, 1.07, 1.08], np.float32)

    def fine(self, q):
        face = near(q, (0.095, -0.005, 0.490), (0.085, 0.085, 0.075))
        twig = smooth(0.150, 0.165, q[:, 0]) + smooth(0.36, 0.38, q[:, 2]) * smooth(0.18, 0.20, q[:, 1])
        return np.maximum.reduce([0.8 * face, *(0.6 * near(q, f, (0.05, 0.05, 0.045)) for f in self.feet), np.minimum(twig, 1)])


ALL = {k.__name__.lower(): k for k in (Kohlmeise, Star, Schleiereule)}


def main(name, scan, file):
    it = ALL[name]()
    k, up = it.step, np.array([0, 0, it.ground], np.float32)
    into, back = (lambda q: (q - up) * k), (lambda p: p / k + up)
    empty()
    high = scanned(scan, into)
    cut(high, it.away(back(numbers(high.data.vertices, "co", 3))))
    p = numbers(high.data.vertices, "co", 3)
    print(len(p), "corners without the stand", flush=True)
    if hasattr(it, "soft"):
        place(high, smoothed(high, it.soft(back(p)), 40))
    skin = reskinned(high, it.budget, 2048, name, lambda p, n, c: it.paint(back(p), n, c), getattr(it, "rough", 0.85), getattr(it, "reach", 0.0012), lambda p: it.fine(back(p)), 0.0001)
    bpy.data.objects.remove(high)
    parts = [skin, *(eye(f"auge-{i}", into(np.array(at)), out, it.ball * k, it.iris, getattr(it, "pupil", 0.62)) for i, (at, out) in enumerate(it.eyes))]
    if hasattr(it, "branches"):
        parts.append(branch([[[*into(np.array(p[:3])), p[3] * k] for p in line] for line in it.branches()]))
    save(file, parts, it.turn)


if __name__ == "__main__":
    main(*sys.argv[1:4])
