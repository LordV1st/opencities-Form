"""A European peacock butterfly, Aglais io, on a thistle. Its wings span 56 mm.

The wings come from the scan "Inachis io: Peacock Butterfly" by the Watt Institution, CC BY 4.0: https://sketchfab.com/3d-models/inachis-io-peacock-butterfly-aa8082f3408c470093afaa8372db6787
Its left wings are the ones that dried without a dent. Here they are laid flat, and the right ones are their mirror image. The scan lost white crumbs and some of its red, which are put right.
Body, legs, feelers and the thistle are ours, drawn from descriptions. The size is estimated.

    python site/scripts/blender/tier_pfauenauge.py pfauenauge.glb pfauenauge-roh.glb       # about two minutes
    node eigene-seite/rundum.mjs pfauenauge-roh.glb tagpfauenauge
"""
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from scipy.ndimage import binary_closing, binary_opening, distance_transform_edt, gaussian_filter, label, median_filter

from tier_kit import Flesh, Frame, chain, loft, mix, tones, unit
from denkmal_kit import cloud, dress, egg, empty, path, smooth
from tier_packen import bake, ball, cutout, dressed, hairs, material, moved, numbers, save
from tier_scan import scanned

#: The part of the scan with the left wings: from here on, 6 steps wide and 6 high. And meters for one step.
LOW, SPAN, STEP = (-7.6, -1.7), 6.0, 0.0052
#: Where the wings meet the body, and the rear edge of the front wing from there on.
HINGE = (-2.35, 2.75)
EDGE = [(-1.0, 3.2), (-2.35, 2.72), (-2.75, 2.48), (-3.30, 2.00), (-3.62, 1.74), (-4.10, 1.47), (-4.75, 1.09), (-5.10, 0.86), (-5.40, 0.66), (-7.6, -0.2)]
#: How far the wings are raised, in degrees, front and rear.
RAISED = (24, 17)
#: How high the butterfly sits over the foot of the thistle's head, where that begins, and how far it leans, so that people look at the wings.
TOP, NECK, LEAN = 0.0435, (0, 0, 0.040), 50


def seen(file, size=1024):
    """The left wings from straight above: their colors, where there is any wing, and how high it lies."""
    ob = scanned(file, lambda p: p)
    x, y = LOW
    bpy.ops.mesh.primitive_plane_add(size=SPAN, location=(x + SPAN / 2, y + SPAN / 2, 8.0))
    plane = bpy.context.object
    out = []
    for kind in ("DIFFUSE", "POSITION"):
        plane.data.materials.clear()
        dress(plane, material(f"sheet-{kind}", 1)[0])
        b = bpy.context.scene.render.bake
        b.use_pass_direct, b.use_pass_indirect, b.use_pass_color = False, False, True
        node = bake(plane, ob, size, kind, 4, 4.0)
        raw = np.empty(size * size * 4, np.float32)
        node.image.pixels.foreach_get(raw)
        out.append(raw.reshape(size, size, 4)[..., :3])
    for o in (plane, ob):
        bpy.data.objects.remove(o)
    return out[0], np.abs(out[1]).sum(2) > 0, out[1][..., 2]


def cleaned(c, on):
    """Without white crumbs, and as red as a fresh butterfly."""
    calm = np.stack([median_filter(c[..., i], 17) for i in range(3)], 2)
    lum, base = c.mean(2), calm.mean(2)
    crumbs = gaussian_filter(((lum - base > 0.05) & (base < 0.16)).astype(np.float32), 1.5) > 0.12
    c = np.where(crumbs[..., None], calm, c)
    r, g, b = np.moveaxis(c, 2, 0)
    red = smooth(1.9, 3.0, r / np.maximum(g, 1e-3)) * smooth(0.04, 0.10, r)
    return np.stack([r * (1 + 0.04 * red), g * (1 - 0.36 * red), b * (1 + 0.15 * red)], 2)


def wings(file, size=1024):
    """Both wings of the left side as sheets, with the picture they share: the front one in its left half, the rear one in its right half."""
    c, on, high = seen(file, size)
    # The bake paints 16 dots beyond every edge.
    on = binary_opening(distance_transform_edt(binary_closing(on, iterations=4)) > 18, iterations=3)
    c = cleaned(c, on)
    gy, gx = np.mgrid[0:size, 0:size].astype(np.float32)
    x, y = LOW[0] + (gx + 0.5) / size * SPAN, LOW[1] + (gy + 0.5) / size * SPAN
    line = np.array(sorted(EDGE))
    ahead = y - np.interp(x, line[:, 0], line[:, 1])
    masks = []
    for k, m in enumerate((on & (ahead > 0) & (x < -2.25) & ~((x > -2.62) & (y > 3.02)), on & (ahead < 0) & (x < -2.15))):
        part, many = label(m)
        m = part == 1 + np.argmax(np.bincount(part.ravel())[1:])
        if k:
            # The rear wing goes on under the front one.
            m = m | (on & (ahead >= 0) & (ahead < 0.45) & (x < -2.35) & (x > -5.0))
        masks.append(m)
    full = np.zeros((size, size * 2, 4), np.float32)
    back = np.zeros((size // 2, size, 4), np.float32)
    for k, m in enumerate(masks):
        # Past its edge, the colors go on, so that no light seam shows. Under the front wing they come from the rear one.
        solid = m & ((ahead < -0.03) if k else True)
        i, j = distance_transform_edt(~solid, return_indices=True, return_distances=False)
        full[:, k * size:(k + 1) * size] = np.dstack([c[i, j], m])
        # Below, the wings are almost black, with fine wavy lines.
        fx, fy = x[::2, ::2], y[::2, ::2]
        r = np.hypot(fx - HINGE[0], fy - HINGE[1])
        wave = cloud(r * 1.0, np.arctan2(fy - HINGE[1], HINGE[0] - fx) * 0.8, 0 * r, 0.055, 4 + k) + 0.5 * cloud(fx, fy, 0 * r, 0.25, 3)
        edge = distance_transform_edt(m[::2, ::2]) / size * 2 * SPAN
        dark = mix(tones("#17120f"), tones("#40342b"), (0.5 + 0.5 * wave).ravel() * 0.75).reshape(*r.shape, 3)
        dark = dark * (1 + 0.5 * smooth(0.35, 0.05, edge))[..., None] * (1 - 0.35 * smooth(0.06, 0.0, np.abs(r - 2.9 + 0.25 * np.sin(5 * np.arctan2(fy - HINGE[1], HINGE[0] - fx))))[..., None])
        back[:, k * size // 2:(k + 1) * size // 2] = np.dstack([dark, m[::2, ::2]])
    # The scan bends down toward the tip. Laid flat, it is a little longer.
    col = np.arange(size)
    hill = np.array([np.median(high[:, i][masks[0][:, i]]) if masks[0][:, i].sum() > 20 else np.nan for i in col])
    good = ~np.isnan(hill)
    hill = gaussian_filter(np.interp(col, col[good], hill[good]), 25)
    long = np.sqrt(1 + (np.gradient(hill) * size / SPAN) ** 2) * SPAN / size
    flat = np.cumsum(long)
    flat = flat - np.interp((HINGE[0] - LOW[0]) / SPAN * size, col, flat)
    return masks, full, back, lambda px: -np.interp(px, col, flat)


def sheet(k, m, out, below, N=46):
    """A wing as a slightly bent net, left and right. `out` says how far a column of the picture lies from the body."""
    size = m.shape[0]
    grid = np.linspace(0, size, N + 1)
    co, uv, faces, index = [], [], [], {}

    def corner(i, j):
        if (i, j) not in index:
            index[i, j] = len(co)
            px, py = grid[i], grid[j]
            u, v = float(out(px)) * STEP, (LOW[1] + py / size * SPAN - HINGE[1]) * STEP
            r = np.hypot(u, v) / 0.029
            # Arched a little across, and the edges hang.
            h = 0.0014 * np.sin(np.pi * min(r, 1.0)) - 0.0010 * max(0, r - 0.6) + 0.00035 * np.sin(px / size * 21 + k) * np.sin(py / size * 13) * r
            a = np.radians(RAISED[k])
            co.append((v, u * np.cos(a) - h * np.sin(a) + 0.0008, u * np.sin(a) + h * np.cos(a) + (0.0004 if k == 0 else -0.0001) - (0.00012 if below else 0)))
            uv.append(((k + px / size) / 2, py / size))
        return index[i, j]
    for i in range(N):
        for j in range(N):
            if m[int(grid[j]):int(grid[j + 1]) + 1, int(grid[i]):int(grid[i + 1]) + 1].any():
                # Seen from above, the body lies at the right end of the picture.
                q = (corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1))
                faces.append(q if not below else q[::-1])
    n = len(co)
    both = [*co, *((x, -y, z) for x, y, z in co)]
    return both, [*uv, *uv], [*faces, *(tuple(n + w for w in f[::-1]) for f in faces)]


def spread(name, masks, out, picture_, below):
    co, uv, faces = [], [], []
    for k, m in enumerate(masks):
        a, b, f = sheet(k, m, out, below)
        faces += [tuple(len(co) + w for w in q) for q in f]
        co += a
        uv += b
    me = bpy.data.meshes.new(name)
    me.from_pydata(co, [], faces)
    me.uv_layers.new(name="UVMap").data.foreach_set("uv", np.array(uv, np.float32)[numbers(me.loops, "vertex_index", 1, np.int32).reshape(-1)].ravel())
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    dress(ob, cutout(name, picture_, 0.72))
    return ob


# ---- Body and thistle ----

BODY = Frame((-0.0155, 0, -0.0006), (0.0060, 0, 0.0002))
EYES = [((0.0072, 0.00105 * s, 0.0003), (0.45, 0.88 * s, 0.10)) for s in (-1, 1)]


def body(cell=0.00016):
    c = Flesh((-0.0175, -0.0045, -0.0045), (0.0105, 0.0045, 0.0045), cell)
    c.add(loft(BODY, [[0.0000, 0.0003, 0.0003, 0.0003], [0.0010, 0.0010, 0.0011, 0.0010], [0.0035, 0.0016, 0.0018, 0.0016], [0.0075, 0.0018, 0.0021, 0.0019], [0.0105, 0.0016, 0.0019, 0.0016], [0.0125, 0.0014, 0.0017, 0.0014], [0.0150, 0.0022, 0.0024, 0.0021], [0.0175, 0.0023, 0.0025, 0.0022], [0.0198, 0.0017, 0.0019, 0.0017], [0.0212, 0.0007, 0.0009, 0.0008]], 2.0))
    c.add(egg((0.0066, 0, 0.0002), (0.0013, 0.0013, 0.0013)), 0.0006)
    for s in (-1, 1):
        # The two feelers of the mouth stick out ahead like a beak.
        c.add(chain([[0.0070, 0.0004 * s, -0.0006, 0.0004], [0.0086, 0.0004 * s, -0.0002, 0.0004], [0.0099, 0.0002 * s, 0.0004, 0.0002]], 4), 0.0003)
    # Rings of the rear body.
    c.press((-0.0160, -0.004, -0.004), (-0.0040, 0.004, 0.004), lambda x, y, z: 0.00010 * smooth(0.7, 1.0, np.cos((x + 0.0045) / 0.00165 * 2 * np.pi)) + 0 * y * z)
    return c


def coat(p, n):
    """Dark brown hair, with a copper shine on the breast."""
    x, y, z = p.T
    c = mix(tones("#2e211a"), tones("#5d3f28"), smooth(-0.002, 0.004, x) * smooth(-0.3, 0.7, n[:, 2]))
    c = mix(c, tones("#1c1512"), smooth(0.0, -0.8, n[:, 2]))
    return c


def fleece(ob, N=5200):
    """The long soft hairs of the breast, and shorter ones on the head and the rear. They start at corners of the skin and lie to the back."""
    rng = np.random.default_rng(9)
    p, n = numbers(ob.data.vertices, "co", 3), numbers(ob.data.vertices, "normal", 3)
    x = p[:, 0]
    long = np.interp(x, [-0.0155, -0.0120, -0.0050, -0.0010, 0.0045, 0.0060, 0.0072, 0.0100], [0.0006, 0.0007, 0.0010, 0.0021, 0.0019, 0.0011, 0.0006, 0.0004])
    often = np.interp(x, [-0.0160, -0.0060, -0.0010, 0.0050, 0.0072, 0.0100], [0.5, 0.6, 1.6, 1.6, 0.9, 0.4])
    for e, _ in EYES:
        often = often * (np.linalg.norm((p - np.array(e)) / (0.0011, 0.0009, 0.0011), axis=1) > 1)
    i = rng.choice(len(p), N, replace=False, p=often / often.sum())
    way = n[i] * np.where(x[i] > -0.003, 0.75, 0.35)[:, None] + (-0.75, 0, 0) + rng.normal(0, 0.22, (N, 3))
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    size, breast = long[i] * (0.6 + 0.7 * rng.random(N)), x[i] > -0.0022
    rows = [(p[k] - n[k] * 0.00003, way[j], size[j], 0.000028, (-0.5, 0, -0.1)) for j, k in enumerate(i)]
    return [hairs("pelz-brust", [r for r, on in zip(rows, breast) if on], lambda u, v: mix(mix(tones("#4a3020"), tones("#7a4f2c"), u), tones("#b98a52"), 0.55 * smooth(0.45, 1.0, v)), 0.7),
            hairs("pelz-hinten", [r for r, on in zip(rows, breast) if not on], lambda u, v: mix(mix(tones("#241a14"), tones("#3d2b1e"), u), tones("#6e5238"), 0.5 * smooth(0.5, 1.0, v)), 0.7)]


FEELERS = [[[0.0074, 0.0006 * s, 0.0010, 0.00016], [0.0115, 0.0034 * s, 0.0040, 0.00012], [0.0165, 0.0068 * s, 0.0062, 0.00012], [0.0190, 0.0085 * s, 0.0068, 0.00016], [0.0203, 0.0094 * s, 0.0070, 0.00036], [0.0212, 0.0100 * s, 0.0071, 0.00028]] for s in (-1, 1)]
LEGS = [[[a, 0.0012 * s, -0.0016, 0.00040], [a + b * 0.45, 0.0048 * s, -0.0006, 0.00030], [a + b * 0.85, 0.0066 * s, -0.0034, 0.00020], [a + b, 0.0082 * s, -0.0050, 0.00016], [a + b * 1.12, 0.0096 * s, -0.0052, 0.00012]] for s in (-1, 1) for a, b in ((0.0030, 0.0052), (0.0002, -0.0060))]
TONGUE = [[0.0082, 0, -0.0008, 0.00020], [0.0094, 0, -0.0024, 0.00018], [0.0096, 0, -0.0044, 0.00016], [0.0092, 0, -0.0062, 0.00014]]


def limbs(cell=0.00013):
    c = Flesh((-0.0085, -0.0115, -0.0075), (0.0225, 0.0115, 0.0082), cell)
    for rows in (*FEELERS, *LEGS, TONGUE):
        c.add(chain(rows), 0.0001)
    return c


def horn(p, n):
    x, y, z = p.T
    ring = smooth(-0.2, 0.5, np.sin(np.hypot(x, y) / 0.00095 * 2 * np.pi))
    c = mix(tones("#1d1713"), tones("#b5a48a"), 0.55 * ring * smooth(0.0088, 0.0098, x))
    c = mix(c, tones("#a4642c"), smooth(0.0206, 0.0211, x))
    return mix(c, tones("#5e4630"), smooth(0.003, 0.007, np.abs(y)) * (z < 0))


def leaning():
    """The turn from the upright head of the thistle to the one that leans."""
    return Matrix.Translation(NECK) @ Matrix.Rotation(np.radians(-LEAN), 4, "Y")


def thistle(rng):
    """The head of a spear thistle on its stalk."""
    c = Flesh((-0.016, -0.016, -0.004), (0.016, 0.016, 0.024), 0.0005)
    c.add(chain([[0, 0, -0.0035, 0.0026], [0, 0, 0.001, 0.0042]]))
    c.add(egg((0, 0, 0.0085), (0.0112, 0.0112, 0.0125)), 0.004)
    skin = lambda p, n: mix(tones("#4a5a34"), tones("#76865a"), smooth(-0.4, 0.8, cloud(p[:, 0], p[:, 1], p[:, 2] * 0.15, 0.0018, 2)))
    stem = [[0.0230, 0.003, -0.044, 0.0027], [0.0250, 0.002, -0.026, 0.0025], [0.0205, 0.001, -0.011, 0.0024], [0.0110, 0, -0.0045, 0.0025], [0, 0, 0, 0.0027]]
    turn = leaning().to_3x3().inverted()
    stem = [[*(turn @ Vector(q[:3])), q[3]] for q in stem]
    low, high = np.array(stem)[:, :3].min(0) - 0.004, np.array(stem)[:, :3].max(0) + 0.004
    stalk = dressed(Flesh(low, high, 0.0005).add(chain(stem)).mesh("stalk", 1), 2500, 256, "stiel", skin, 0.8, reach=0.001)
    green = dressed(c.mesh("bud", 1), 5000, 512, "distel", skin, 0.8, reach=0.001)
    scales, spines, petals = [], [], []
    for row in range(11):
        t = row / 10
        a0, z = rng.random(), -0.0015 + 0.0200 * t
        r = 0.0112 * np.sqrt(max(0.05, 1 - ((z - 0.0085) / 0.0125) ** 2))
        for i in range(22):
            a = 2 * np.pi * (i + a0 + rng.normal(0, 0.08)) / 22
            out = np.array((np.cos(a), np.sin(a), 0))
            q = out * r * 0.96 + (0, 0, z)
            way = unit(out * (0.75 - 0.35 * t) + (0, 0, 0.75))
            scales.append((q, way, 0.0062 * rng.uniform(0.85, 1.15), 0.00100, out * 0.55))
            spines.append((q + way * 0.0040 + out * 0.0010, unit(out + way * 0.45), 0.0052 * rng.uniform(0.8, 1.2), 0.00016, out * 0.1))
    for i in range(1500):
        a, r = rng.random() * 2 * np.pi, 0.0092 * np.sqrt(rng.random())
        out = np.array((np.cos(a), np.sin(a), 0))
        lean = r / 0.0092
        petals.append((out * r + (0, 0, 0.0175), unit(out * (0.15 + 0.75 * lean ** 1.5) + (0, 0, 1)), (0.0225 - 0.0035 * lean) * rng.uniform(0.88, 1.06), 0.00030, out * 0.25 * lean))
    # The stalk has spines, too.
    spots = path([q[:3] for q in stem], [q[3] for q in stem], 6)
    for i in range(3, len(spots) - 2):
        for k in range(2):
            a = i * 2.4 + k * 2.9
            out = np.array((np.cos(a), np.sin(a), 0.3))
            spines.append((np.array(spots[i][0]) + out * 0.0018, unit(out), 0.0060, 0.00026, out * 0.1))
    return [green, stalk, hairs("schuppen", scales, lambda u, v: mix(tones("#4d5f38"), tones("#8c9a68"), smooth(0.5, 1.0, v) * 0.8 + 0.2 * u), 0.75),
            hairs("dornen", spines, lambda u, v: mix(tones("#7d8a55"), tones("#d9cf9a"), smooth(0.2, 0.9, v)), 0.6),
            hairs("bluete", petals, lambda u, v: mix(mix(tones("#c9b6cf"), tones("#a0408f"), smooth(0.15, 0.55, v)), tones("#7b2a78"), smooth(0.80, 1.0, v) * 0.8) * (0.8 + 0.4 * u)[:, None], 0.7)]


def build(file, out):
    empty()
    masks, above, below, away = wings(file)
    parts = [spread("fluegel-oben", masks, away, above, False), spread("fluegel-unten", masks, away, below, True)]
    skin = body().mesh("body", 1)
    parts += fleece(skin)
    parts.append(dressed(skin, 7000, 512, "leib", coat, 0.85, reach=0.0003, grit=0.00002))
    parts.append(dressed(limbs().mesh("limbs", 1), 7000, 512, "beine", horn, 0.6, 0.2, 0.0002, grit=0.00002))
    parts += [ball(f"auge-{i}", at, Frame(at, tuple(np.array(at) + way)).turn(), 0.00085, lambda u, v: mix(tones("#2a1a12"), tones("#0e0906"), smooth(0.2, 0.9, np.hypot(u, v))), 64) for i, (at, way) in enumerate(EYES)]
    moved(parts, (0.001, 0, TOP))
    parts += thistle(np.random.default_rng(6))
    for ob in parts:
        ob.data.transform(leaning())
    moved(parts, (-0.010, 0, 0.003))
    save(out, parts, 118)


if __name__ == "__main__":
    build(*sys.argv[1:3])
