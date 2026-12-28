"""A male stag beetle, Lucanus cervus, from the scan of a pinned one in a museum, walking over an oak log. 6 cm long with its mandibles.

The scan is "YPM ENT.626276 - Coleoptera - Lucanus cervus" by the Yale Peabody Museum, CC BY 4.0: https://sketchfab.com/3d-models/ypm-ent626276-coleoptera-lucanus-cervus-6a1f1940e235484d86284b6e75b84edb
It is in real size. Its lower legs were folded under the body, so they are built anew, as long as those of the scan, and set down on the log. The hole of the pin is closed and the dust is gone.

    python site/scripts/blender/tier_hirschkaefer.py ypm_ent.626276_coleoptera_lucanus_cervus.glb hirschkaefer-roh.glb       # about two minutes
    node eigene-seite/rundum.mjs hirschkaefer-roh.glb hirschkaefer
"""
import sys

import bpy
import numpy as np

from tier_kit import Flesh, chain, mix, near, strands, tones, unit
from denkmal_kit import cloud, egg, empty, limb, smooth
from tier_ast import branch
from tier_packen import dressed, numbers, save
from tier_scan import cut, reskinned, scanned

#: Its middle in the scan, how far its head is lifted, in degrees, and how high it stands.
MIDDLE, LIFT, HIGH = np.array([0.0667, -0.1040, 0.1490], np.float32), np.radians(9), 0.0158
#: Where the lower legs begin in the scan: front, middle and back, on its left and on its right.
KNEES = ((0.0781, -0.1036, 0.1517), (0.0766, -0.0932, 0.1512), (0.0779, -0.0918, 0.1583), (0.0556, -0.1031, 0.1528), (0.0553, -0.0998, 0.1560), (0.0560, -0.0869, 0.1553))
#: Where the pin went in through its right wing, and out below.
PIN = ((0.0625, -0.0989, 0.1630), (0.0645, -0.0999, 0.1500))
#: The folded shins and the one foot that touch the body, from spot to spot in the scan.
FOLDED = (((0.0777, -0.0905, 0.1578), (0.0757, -0.0822, 0.1510)), ((0.0757, -0.0822, 0.1512), (0.0715, -0.0800, 0.1525)), ((0.0715, -0.0800, 0.1525), (0.0665, -0.0765, 0.1530)),
          ((0.0764, -0.0935, 0.1505), (0.0685, -0.0965, 0.1460)), ((0.0560, -0.1036, 0.1520), (0.0655, -0.1080, 0.1460)), ((0.0776, -0.1040, 0.1505), (0.0680, -0.1075, 0.1430)),
          ((0.0554, -0.0988, 0.1552), (0.0577, -0.0940, 0.1475)), ((0.0567, -0.0864, 0.1545), (0.0640, -0.0850, 0.1475)))
#: Where each foot stands: how far ahead of the knee, and how far outside. And the length of the lower leg and the foot.
STEPS = ((0.0052, 0.0056), (-0.0030, 0.0072), (-0.0082, 0.0040), (0.0062, 0.0040), (-0.0010, 0.0076), (-0.0088, 0.0032))
SHIN, FOOT = 0.0108, 0.0078
LIGHT = np.array([0.21, 0.72, 0.07], np.float32)


def into(q):
    """From the scan to the beetle's own frame: x ahead, y to its left, z up."""
    q = np.asarray(q, np.float32) - MIDDLE
    x, y, z = -q[..., 1], q[..., 0], q[..., 2]
    c, s = np.cos(LIFT), np.sin(LIFT)
    return np.stack([x * c - z * s, y, x * s + z * c + HIGH], -1).astype(np.float32)


def scan_z(p):
    """How high a spot of the beetle's own frame was in the scan."""
    return (p[:, 2] - HIGH) * np.cos(LIFT) - p[:, 0] * np.sin(LIFT) + MIDDLE[2]


def wood():
    """The log, and how high its bark is over a spot."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    log = branch([[[-0.040, 0.004, -0.0150, 0.0250], [-0.016, 0.001, -0.0145, 0.0258], [0.010, -0.002, -0.0145, 0.0250], [0.034, -0.004, -0.0150, 0.0240]]], 24000, 2048, 5, 0.0007, 0.55, 0.0016, "#6f5d4b", 0.5, 0.12, (0.046, 0.0088))
    tree = BVHTree.FromPolygons([v.co[:] for v in log.data.vertices], [p.vertices[:] for p in log.data.polygons])
    return log, lambda x, y: tree.ray_cast(Vector((float(x), float(y), 0.1)), Vector((0, 0, -1)))[0].z


def leg(i, knee, ground):
    """A lower leg with its thorns, and a foot of five links with two claws."""
    ahead, out = STEPS[i]
    s = 1 if i < 3 else -1
    way = unit((ahead, s * out, 0))
    # As far out as the leg reaches with its end on the bark.
    far = 0.007
    for _ in range(20):
        end = knee + way * far
        drop = knee[2] - (ground(end[0], end[1]) + 0.0009)
        far = np.sqrt(max(SHIN ** 2 - drop ** 2, 1e-6))
    end = knee + way * far
    end[2] = ground(end[0], end[1]) + 0.0009
    d = unit(end - knee)
    up = unit(np.cross(np.cross(d, (0, 0, 1)), d))
    side = np.cross(d, up)
    spots = [knee + way * 0.0001, knee + (end - knee) * 0.33 + up * 0.00025, knee + (end - knee) * 0.70 + up * 0.0002, end]
    toes = [end]
    turn = unit(way + np.array([0.35 * (1 if i % 3 == 0 else -1), 0, 0]))
    for j in range(1, 6):
        q = end + turn * FOOT * (0.17 * j if j < 5 else 1.0) * 1.0 + np.cross(turn, (0, 0, 1)) * 0.0004 * np.sin(j * 1.3)
        q[2] = ground(q[0], q[1]) + (0.00055 if j < 5 else 0.0007)
        toes.append(q)
    all_p = np.array([*spots, *toes])
    lump = Flesh(all_p.min(0) - 0.0026, all_p.max(0) + 0.0026, 0.000095)
    lump.add(chain([[*p, r] for p, r in zip(spots, (0.00068, 0.00055, 0.00062, 0.00082))]))
    lump.add(egg(tuple(knee), (0.00085,) * 3), 0.0004)
    # Thorns along the outer edge, longer toward the foot, and two spurs at the end.
    for t, long in (((0.42, 0.0005), (0.58, 0.0007), (0.74, 0.0009), (0.88, 0.0011)) if i % 3 == 0 else ((0.50, 0.0006), (0.72, 0.0008))):
        q = knee + (end - knee) * t + up * 0.0002
        lump.add(limb(tuple(q), tuple(q + unit(up * 0.8 + d * 0.5) * (0.0006 + long)), 0.00034, 0.00005), 0.0003)
    for k in (-1, 1):
        lump.add(limb(tuple(end), tuple(end + unit(d + side * 0.55 * k - up * 0.25) * 0.0019), 0.00036, 0.00006), 0.0003)
    # Every link of the foot is thin at its root and thick at its end.
    for a, b in zip(toes, toes[1:]):
        lump.add(limb(tuple(a), tuple(a + (b - a) * 0.92), 0.00020, 0.00036), 0.00008)
    tip = toes[-1]
    for k in (-1, 1):
        out = unit(np.cross(turn, (0, 0, 1))) * k
        lump.add(chain([[*tip, 0.00024], [*(tip + turn * 0.0009 + out * 0.0007 + (0, 0, 0.0002)), 0.00017], [*(tip + turn * 0.0014 + out * 0.0010 - (0, 0, 0.0006)), 0.00004]]), 0.0001)
    ob = lump.mesh(f"bein-{i}", 1)
    pale = unit(d)

    def paint(p, n):
        grain = 0.6 * strands(p, np.tile(pale, (len(p), 1)).astype(np.float32), np.full(len(p), 0.002), 0.00012, i) + 0.4 * cloud(*p.T, 0.0008, i)
        c = mix(tones("#1b110f") * np.ones((len(p), 1), np.float32), tones("#4a1f1a"), smooth(0.0, 0.9, 0.5 + 0.5 * grain))
        # Short golden hair at the soles.
        return mix(c, tones("#8a5a24"), 0.6 * smooth(-0.4, -0.8, n[:, 2]) * smooth(0.0022, 0.0012, p[:, 2] - toes[2][2]))
    out = dressed(ob, 3600, 512, f"bein-{i}", paint, 0.38, 0.4, 0.0002)
    bpy.data.objects.remove(ob)
    return out


def paint(p, n, c):
    """The colors of the scan, without dust and without the shine of the lamps."""
    lum = c @ LIGHT
    gold = smooth(1.35, 1.8, c[:, 0] / np.maximum(lum, 1e-4)) * smooth(0.02, 0.06, lum)
    jaw = smooth(0.0165, 0.0195, p[:, 0])
    # Dust is bright, and so was a lamp on the smooth wings.
    most = 0.050 + 0.020 * jaw
    c = c * np.where(gold > 0.3, 1, np.minimum(1, (most + 0.3 * np.maximum(0, lum - most)) / np.maximum(lum, 1e-4)))[:, None]
    # The scan lost the tips of the mandibles and the spot where the pin was. They get the color beside them.
    chestnut = tones("#4a1c1a") * (1 + 0.25 * cloud(*p.T, 0.0012, 3) + 0.12 * cloud(*p.T, 0.0003, 4))[:, None]
    c = mix(c, chestnut, jaw * np.maximum(smooth(1.7, 1.3, c[:, 0] / np.maximum(c[:, 2], 1e-4)), 0.2))
    c = mix(c, chestnut, near(p, into(np.array(PIN[0])), (0.0017, 0.0017, 0.003)))
    return c * 1.3


def main(scan, file):
    empty()
    log, ground = wood()
    high = scanned(scan, into)
    knees = [into(np.array(k)) for k in KNEES]
    p = numbers(high.data.vertices, "co", 3)
    # Each knee sits a little inside of the farthest corner there.
    # Shins and feet hang below the belly. Only the mandibles reach down as far.
    away = (scan_z(p) < 0.1494) & (p[:, 0] < 0.0160)
    for a, b, r in (*((a, b, 0.0012) for a, b in FOLDED), (*PIN, 0.00085)):
        a, d = into(np.array(a)), into(np.array(b)) - into(np.array(a))
        t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
        away |= np.linalg.norm(p - a - t[:, None] * d, axis=1) < r
    for i, k in enumerate(knees):
        s = 1 if i < 3 else -1
        close = np.linalg.norm(p - k, axis=1) < 0.0022
        out = p[close][np.argsort(-s * p[close][:, 1])[:60]].mean(0)
        knees[i] = out - np.array([0, s * 0.0005, 0], np.float32)
        away |= np.linalg.norm(p - knees[i], axis=1) < 0.00095
        print("knee", i, k.round(4), knees[i].round(4), flush=True)
    before = len(p)
    cut(high, away)
    print(before, "corners,", len(high.data.vertices), "without the lower legs", flush=True)
    import bmesh
    b = bmesh.new()
    b.from_mesh(high.data)
    bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=0)
    bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3])
    b.to_mesh(high.data)
    b.free()
    skin = reskinned(high, 52000, 2048, "hirschkaefer", paint, 0.40, 0.00025)
    bpy.data.objects.remove(high)
    save(file, [skin, log, *(leg(i, k, ground) for i, k in enumerate(knees))], -128)


if __name__ == "__main__":
    main(*sys.argv[1:3])
