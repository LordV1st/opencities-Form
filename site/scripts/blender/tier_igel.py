"""A European hedgehog, Erinaceus europaeus, from the scan of a mounted one in a museum. 27 cm long from its nose to its rump.

The scan is "Hedgehog (Erinaceinae)" by The Watt Institution, CC BY 4.0: https://sketchfab.com/3d-models/hedgehog-erinaceinae-6d05b26e7a974c4cb1a0542cc7d97ea0
Shape, face, feet and colors come from it. It has no scale, so the size is estimated. The scan melts the spines into lumps, so they are replaced by single ones,
22 mm long and pale with a dark band, as many as a grown hedgehog has. The hair is drawn by the viewer.

    python site/scripts/blender/tier_igel.py hedgehog_erinaceinae.glb igel-roh.glb       # about four minutes
    node eigene-seite/rundum.mjs igel-roh.glb igel
"""
import sys

import bpy
import numpy as np

from tier_kit import combed, mix, near, tones, unit
from denkmal_kit import cloud, dress, empty, smooth
from tier_packen import ball, material, numbers, picture, save
from tier_scan import cut, hues, place, reskinned, scanned, smoothed, spread

#: Meters for one step of the scan, and how high the top of its stand lies.
STEP, STAND = 0.076, -0.5352685 + 0.025
#: Where the spines begin on its side: how far ahead, and how high.
RIM = [[-0.140, 0.026], [-0.100, 0.030], [-0.070, 0.036], [-0.040, 0.044], [0.000, 0.053], [0.020, 0.060], [0.040, 0.075], [0.060, 0.088], [0.075, 0.095], [0.085, 0.098], [0.090, 0.103], [0.100, 0.125]]
#: The middle of the front of each eye, and which way it looks.
EYES = (((0.1084, -0.0060, 0.0615), (0.50, -0.86, 0.12)), ((0.1052, 0.0252, 0.0615), (0.28, 0.95, 0.12)))
BALL = 0.0034
NOSE, MUZZLE = (0.1318, 0.0140, 0.0400), (0.118, 0.013, 0.045)
EARS = ((0.0825, 0.0400, 0.0720), (0.0835, -0.0225, 0.0850))
TAIL = (-0.1190, -0.0100, 0.0120)
FEET = ((0.082, -0.047, 0.004), (0.082, 0.036, 0.004))
SKIN, SPOT = "#231a15", "#0b0908"


def among(p):
    """How far inside the coat of spines a spot lies: 0 at its rim, and 1 from a centimeter on."""
    rim = np.interp(p[:, 0], *np.array(RIM).T) + 0.0022 * cloud(*p.T, 0.007, 3)
    return np.clip((p[:, 2] - rim) / 0.010, 0, 1)


def bare(p):
    """1 where it has no hair: nose, eyes, ears, claws and the soles."""
    out = near(p, NOSE, (0.0066, 0.0070, 0.0066))
    for e, _ in EYES:
        out = np.maximum(out, near(p, e, (0.0052, 0.0052, 0.0050)))
    for f in FEET:
        out = np.maximum(out, near(p, f, (0.026, 0.020, 0.012)) * smooth(0.0085, 0.0050, p[:, 2]))
    return out


def ears(p):
    return np.maximum(*(near(p, e, (0.0125, 0.0135, 0.0165)) for e in EARS))


def hair(p, n):
    """The length and the way of the hair at every spot."""
    x, y, z = p.T
    ahead = smooth(0.060, 0.115, x)
    long = mix(np.full(len(p), 0.0100, np.float32), 0.0052, smooth(0.045, 0.092, x))
    long = mix(long, 0.0024, smooth(0.108, 0.126, x))
    # Legs, belly and tail are covered sparsely.
    long = mix(long, 0.0035, smooth(0.020, 0.008, z))
    long = mix(long, 0.0022, near(p, TAIL, (0.012, 0.012, 0.016)))
    long = mix(long, 0.0010, ears(p))
    long = long * (1 - bare(p)) * smooth(0.75, 0.25, among(p))
    # From the nose to the back, and down along the sides.
    way = np.stack([np.full(len(p), -1.0), 0.35 * np.sign(y - 0.012) * ahead, -0.15 - 0.50 * (1 - ahead)], 1).astype(np.float32)
    return long, way


def coat(scan_warm):
    """Gives `paint` for the skin: the colors of the scan, lighter, without the yellow lamp behind the animal, and dark skin under the spines."""
    def paint(p, n, color):
        long, way = hair(p, n)
        x, y, z = p.T
        c = color * 1.02
        # A warm lamp shone on its back half.
        c = c * mix(np.ones(3, np.float32), scan_warm, 0.85 * smooth(-0.045, -0.100, x) * smooth(0.075, 0.045, z))
        # The shade under the belly is part of the photos. Some of it is taken out, because the viewer makes its own.
        c = c * (1 + 0.6 * smooth(0.045, 0.012, z) * smooth(0.075, 0.055, x))[:, None]
        # The light in the museum was partly blue and partly pink. Hedgehog hair is a grayish brown.
        plain = (c @ np.array([0.21, 0.72, 0.07], np.float32))[:, None] * np.array([1.15, 0.98, 0.75], np.float32)
        c = mix(c, plain, 0.66 * (1 - np.maximum(0.7 * bare(p), 0.2 * ears(p))))
        under = tones(SKIN) * (1 + 0.35 * cloud(x, y, z, 0.004, 6))[:, None]
        return mix(c, under, smooth(0.15, 0.55, among(p))), long, way
    return paint


def spines(skin, light):
    """Every spine: where it stands, which way it points and how long it is, in three kinds from dark to pale. `light(p)` says how pale the scan is at a spot, from 0 to 1."""
    p, n = spread(skin, 0.00214, lambda q: among(q) > 0.12)
    rng, k = np.random.default_rng(5), len(p)
    deep = among(p)
    front = smooth(0.060, 0.085, p[:, 0])
    # They lie toward the back, those on the sides also downward, and cross each other.
    way = combed(np.stack([np.full(k, -1.0), np.zeros(k), np.full(k, -0.42)], 1).astype(np.float32), n)
    side = np.cross(n, way)
    turn, lift = rng.normal(0, 0.36, k) + 0.30 * cloud(*p.T, 0.016, 8), np.clip(rng.normal(0.62, 0.17, k) + 0.22 * front - 0.22 * (1 - deep), 0.2, 1.25)
    flat = way * np.cos(turn)[:, None] + side * np.sin(turn)[:, None]
    up = flat * np.cos(lift)[:, None] + n * np.sin(lift)[:, None]
    long = 0.0225 * (1 - 0.30 * front) * (0.80 + 0.20 * deep) * rng.normal(1, 0.07, k)
    a = np.cross(up, rng.normal(0, 1, (k, 3)))
    a /= np.linalg.norm(a, axis=1, keepdims=True)
    m = np.zeros((k, 4, 4))
    m[:, 3, 3] = 1
    size = (long / 0.0225)[:, None]
    m[:, :3, 0], m[:, :3, 1], m[:, :3, 2], m[:, :3, 3] = a * size, np.cross(up, a) * size, up * size, p - 0.0012 * n
    pale = light(p) + rng.normal(0, 0.16, k)
    kind = np.digitize(pale, np.quantile(pale, (0.30, 0.72)))
    return [m[kind == i] for i in range(3)]


def spine(name, column, mat, wide=0.00068, long=0.0225):
    """One spine along z: thin at its root, a little bent above it, and pointed. `column` is its strip in the picture."""
    rows = [(0.00, 0.42), (0.10, 1.0), (0.45, 1.0), (0.78, 0.74), (1.0, 0.0)]
    bend = lambda t: 0.0011 * (1 - t) ** 2
    co, uv, faces = [], [], []
    for t, r in rows[:-1]:
        for i in range(4):
            a = np.pi / 2 * i
            co.append((np.cos(a) * r * wide + bend(t), np.sin(a) * r * wide, t * long))
            uv.append(((column + 0.5) / 3, t))
    co.append((bend(1), 0, long))
    uv.append(((column + 0.5) / 3, 0.999))
    for j in range(len(rows) - 2):
        for i in range(4):
            a, b = j * 4 + i, j * 4 + (i + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    faces += [((len(rows) - 2) * 4 + i, (len(rows) - 2) * 4 + (i + 1) % 4, len(co) - 1) for i in range(4)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(co, [], faces)
    layer = me.uv_layers.new(name="uv")
    layer.data.foreach_set("uv", np.array([uv[v] for v in numbers(me.loops, "vertex_index", 1, np.int32).ravel()], np.float32).ravel())
    me.shade_smooth()
    return dress(bpy.data.objects.new(name, me), mat)


def bands():
    """The colors of a spine from its root to its tip, for the three kinds beside each other."""
    size = 96
    gy, gx = np.mgrid[0:size, 0:size]
    t, which = (gy.ravel() + 0.5) / size, np.minimum(gx.ravel() * 3 // size, 2)
    color = np.zeros((size * size, 3), np.float32)
    for i, (root, dark, tip, lo, hi) in enumerate((("#8d7660", "#1d130e", "#a68b6d", 0.34, 0.93), ("#a68d70", "#2a1b13", "#c4a988", 0.44, 0.90), ("#b89f80", "#49311f", "#d8c09d", 0.54, 0.86))):
        c = mix(tones(root) * np.ones((size * size, 1), np.float32), tones(dark), smooth(lo - 0.05, lo + 0.05, t) * smooth(hi + 0.04, hi - 0.03, t))
        c = mix(c, tones(tip), smooth(hi - 0.01, hi + 0.05, t))
        color[which == i] = c[which == i]
    return size, (gy.ravel(), gx.ravel()), color


def whiskers(mat):
    """Long touching hairs beside the nose, as places for one thin spine."""
    rng, out = np.random.default_rng(11), []
    for s in (-1, 1):
        for i in range(13):
            root = np.array([0.1225 - 0.0011 * i + rng.normal(0, 0.0006), 0.0138 + s * (0.0046 + 0.00035 * i), 0.0415 + rng.uniform(-0.0020, 0.0032)])
            up = unit((rng.uniform(-0.15, 0.55), s * 1.0, rng.uniform(-0.45, 0.35)))
            a = unit(np.cross(up, (0, 0, 1)))
            m, size = np.eye(4), rng.uniform(0.55, 1.0)
            m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = a * size, np.cross(up, a) * size, up * size, root
            out.append(m)
    return np.array(out)


def main(scan, file):
    empty()
    high = scanned(scan, lambda q: np.stack([0.2 - q[:, 0], 0.2 - q[:, 1], q[:, 2] - STAND], 1) * STEP)
    p = numbers(high.data.vertices, "co", 3)
    feet = np.maximum(*(near(p, f, (0.034, 0.030, 0.05)) for f in FEET)) > 0
    # The stand, with a label on it that is 2 mm thick.
    cut(high, (p[:, 2] < 0.0002) | (p[:, 2] < 0.0030) & ~feet)
    tint = hues(high)
    p = numbers(high.data.vertices, "co", 3)
    print(len(p), "corners without the stand", flush=True)

    # Spines and long hair are ironed away, and grow again later. The face, the ears and the feet stay as they are.
    soft = smooth(0.0, 0.25, among(p))
    furry = np.clip(smooth(0.090, 0.060, p[:, 0]) * smooth(0.010, 0.020, p[:, 2]) - ears(p), 0, 1)
    place(high, smoothed(high, np.maximum(soft, 0.75 * furry), 260))
    n = numbers(high.data.vertices, "normal", 3)
    q = numbers(high.data.vertices, "co", 3)
    place(high, q - n * (0.0085 * smooth(0.0, 0.8, among(q)) + 0.0045 * furry * (1 - soft))[:, None])
    place(high, smoothed(high, soft, 60))

    lum = tint @ np.array([0.21, 0.72, 0.07], np.float32)
    rear, flank = ((q[:, 0] > lo) & (q[:, 0] < hi) & (among(q) == 0) & (q[:, 2] > 0.02) & (q[:, 2] < 0.05) for lo, hi in ((-0.12, -0.08), (-0.02, 0.05)))
    warm = tint[flank].mean(0) / np.maximum(tint[rear].mean(0), 1e-4)
    warm = (warm / warm.mean() * 1.12).astype(np.float32)
    print("the lamp:", warm, flush=True)

    fine = lambda c: np.maximum.reduce([0.75 * smooth(0.075, 0.095, c[:, 0]), smooth(0.120, 0.128, c[:, 0]), ears(c), 0.8 * bare(c), 0.6 * near(c, TAIL, (0.016, 0.016, 0.02)), 0.7 * np.maximum(*(near(c, f, (0.03, 0.026, 0.03)) for f in FEET))])
    skin = reskinned(high, 46000, 2048, "igel", coat(warm), 0.92, 0.004, fine)

    from scipy.spatial import cKDTree
    tree = cKDTree(p[::3])
    shade = lum[::3]

    def light(at):
        _, i = tree.query(at, 40)
        v = shade[i].mean(1)
        return (v - v.mean()) / v.std() * 0.28

    mat, body = material("stachel", 0.42)
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    size, at, color = bands()
    node.image = picture("stachel-color", size, at, color)
    mat.node_tree.links.new(node.outputs[0], body.inputs["Base Color"])
    places = spines(skin, light)
    print(sum(map(len, places)), "spines", flush=True)
    many = [(spine(f"stachel-{i}", i, mat), m) for i, m in enumerate(places)]
    thin, look = material("tasthaar", 0.5)
    node = thin.node_tree.nodes.new("ShaderNodeTexImage")
    gy, gx = np.mgrid[0:8, 0:8]
    node.image = picture("tasthaar-color", 8, (gy.ravel(), gx.ravel()), np.tile(tones("#3b332c"), (64, 1)))
    thin.node_tree.links.new(node.outputs[0], look.inputs["Base Color"])
    many.append((spine("tasthaar", 1, thin, 0.00011, 0.021), whiskers(thin)))

    def pupil(u, v):
        # Its eyes are nearly black, with a brown ring that only shows in the light.
        r = np.hypot(u, v)
        return mix(mix(tones("#070505") * np.ones((len(u), 1), np.float32), tones("#2a1a10"), smooth(0.45, 0.62, r)), tones(SPOT), smooth(0.78, 0.92, r))

    eyes = []
    for i, (e, out) in enumerate(EYES):
        d = unit(out)
        s = unit(np.cross((0, 0, 1), d))
        eyes.append(ball(f"auge-{i}", np.array(e) - d * BALL * 0.72, np.stack([d, s, np.cross(d, s)], 1), BALL, pupil, 128))
    bpy.data.objects.remove(high)
    save(file, [skin, *eyes], -38, many)


if __name__ == "__main__":
    main(*sys.argv[1:3])
