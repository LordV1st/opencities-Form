"""A branch to sit on, for the birds that stand on turned wood or a board in their museum.

Bark and wood are drawn by code. A branch comes up from the ground, bends over and ends where it broke off.
"""
import bmesh
import bpy
import numpy as np

from tier_kit import Flesh, combed, mix, strands, tones
from denkmal_kit import cloud, egg, limb, path, smooth
from tier_packen import dressed, numbers

BARK, GROOVE, MOSS, LICHEN, WOOD = "#7d6a55", "#3d3128", "#6f7a3a", "#a9ad97", "#c9ab7e"


def along(p, spots):
    """Which way the branch runs at every spot, how far it is from its middle, and how thick it is there."""
    a, b = (np.array([s[0] for s in spots[i]], np.float32) for i in (slice(0, -1), slice(1, None)))
    ra, rb = (np.array([s[1] for s in spots[i]], np.float32) for i in (slice(0, -1), slice(1, None)))
    d = b - a
    best, way, r = np.full(len(p), 9, np.float32), np.zeros((len(p), 3), np.float32), np.zeros(len(p), np.float32)
    for q, w, s, e in zip(a, d, ra, rb):
        t = np.clip(((p - q) @ w) / (w @ w), 0, 1)
        far = np.linalg.norm(p - q - t[:, None] * w, axis=1)
        on = far - (s + (e - s) * t) < best - r
        best[on], r[on], way[on] = far[on], (s + (e - s) * t)[on], w / np.linalg.norm(w)
    return way, best, r


def plates(p, way, long, wide, seed):
    """Thick bark, as on an old oak: plates that lie along the trunk, with cracks between them. From -1 deep in a crack to 1 in the middle of a plate."""
    from scipy.spatial import cKDTree
    q = p + 0.35 * wide * np.stack([cloud(*p.T, wide * 0.7, seed + i) for i in range(3)], 1)
    q = q + np.outer(q @ way, way) * (wide / long - 1)
    lo, hi = q.min(0) / wide - 1, q.max(0) / wide + 2
    grid = np.stack(np.meshgrid(*(np.arange(np.floor(a), np.ceil(b)) for a, b in zip(lo, hi)), indexing="ij"), -1).reshape(-1, 3)
    d, _ = cKDTree((grid + np.random.default_rng(seed).random(grid.shape)) * wide).query(q, 2)
    return (2 * smooth(0.02, 0.42, (d[:, 1] - d[:, 0]) / wide) - 1).astype(np.float32)


def crooked(spots, seed, still, wander):
    """No branch is a pipe: it swells, thins and wanders a little. Under the feet of the bird, at `still` of its length, it stays as it was drawn."""
    q, r = np.array([s[0] for s in spots]), np.array([s[1] for s in spots])
    long = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    much = wander * np.minimum(1, np.abs(long - long[-1] * still) / (0.2 * long[-1])) ** 2
    zero = np.zeros(len(q))
    for i in range(3):
        q[:, i] += much * r * (0.55 * cloud(long, zero + i, zero, 0.021, seed) + 0.22 * cloud(long, zero + i, zero, 0.008, seed + 1))
    r = r * (1 + much * (0.11 * cloud(long, zero + 7, zero, 0.017, seed) + 0.10 * cloud(long, zero + 9, zero, 0.006, seed)))
    return list(zip(q, r))


def branch(lines, budget=9000, size=1024, seed=3, cell=0.0007, moss=0.5, groove=0.0007, bark=BARK, still=0.62, wander=1.0, thick=None, slant=0.12):
    """Every line is a list of [x, y, z, radius] in meters. The first is the branch, and the others are twigs that start inside it. `thick` is how long and how wide the plates of old bark are, and `groove` how deep the cracks go. Ends that aren't thin show their wood."""
    runs = [crooked(path([p[:3] for p in line], [p[3] for p in line], 6), seed + i, still, wander) for i, line in enumerate(lines)]
    all_p = np.array([p for line in lines for p in line], np.float32)
    lo, hi = (all_p[:, :3] - all_p[:, 3:]).min(0) - 0.006, (all_p[:, :3] + all_p[:, 3:]).max(0) + 0.006
    lump = Flesh(lo, hi, cell)
    for i, spots in enumerate(runs):
        for (a, ra), (b, rb) in zip(spots, spots[1:]):
            lump.add(limb(a, b, ra, rb), 0.0 if not i else 0.6 * max(ra, rb))
    # Where a branch or a twig broke off. The foot of the first one goes into the ground, and the twigs start inside it.
    ends = []
    for spots in runs:
        (q, r), (inner, _) = spots[-1], spots[-2]
        if r > 0.0016:
            d = np.array(q, float) - np.array(inner, float)
            d = d / np.linalg.norm(d) + np.random.default_rng(seed + len(ends)).normal(0, slant, 3)
            ends.append((np.array(q, np.float32), (d / np.linalg.norm(d)).astype(np.float32), r))
    # Knots where a side branch once was.
    rng, main = np.random.default_rng(seed), runs[0]
    for _ in range(round(wander * max(2, len(main) // 6))):
        q, r = main[rng.integers(1, len(main) - 1)]
        v = rng.normal(0, 1, 3)
        v /= np.linalg.norm(v)
        lump.add(egg(tuple(np.array(q) + v * r * 0.72), (r * 0.5,) * 3), r * 0.4)
    high = lump.mesh("ast", 1)
    # What lies under the ground is never seen.
    b = bmesh.new()
    b.from_mesh(high.data)
    bmesh.ops.bisect_plane(b, geom=[*b.verts, *b.edges, *b.faces], plane_co=(0, 0, -0.004), plane_no=(0, 0, -1), clear_outer=True)
    b.to_mesh(high.data)
    b.free()
    p, n = numbers(high.data.vertices, "co", 3), numbers(high.data.vertices, "normal", 3)

    trunk = (np.array(runs[0][-1][0]) - np.array(runs[0][0][0])).astype(np.float32)
    trunk /= np.linalg.norm(trunk)

    def at(p, n):
        way = np.zeros_like(p)
        best = np.full(len(p), 9, np.float32)
        for spots in runs:
            w, far, r = along(p, spots)
            on = far - r < best
            best[on], way[on] = (far - r)[on], w[on]
        way = combed(way, n)
        if thick:
            rough = 0.85 * plates(p, trunk, *thick, seed) + 0.25 * cloud(*p.T, 0.0024, seed + 1) + 0.12 * strands(p, way, np.full(len(p), 0.02), 0.0011, seed)
        else:
            rough = 0.75 * strands(p, way, np.full(len(p), 0.018), 0.0011, seed) + 0.4 * cloud(*p.T, 0.0035, seed + 1)
        cut = np.zeros(len(p), np.float32)
        ring = np.zeros(len(p), np.float32)
        for q, d, r in ends:
            s = (p - q) @ d
            c = smooth(-0.0006, 0.0, s) * (np.linalg.norm(p - q - s[:, None] * d, axis=1) < r * 1.35)
            cut = np.maximum(cut, c)
            ring = np.where(c > 0, np.linalg.norm(p - q - s[:, None] * d, axis=1) / r, ring)
        return rough, cut, ring

    rough, cut, _ = at(p, n)
    p = p - n * (groove * np.maximum(0, -rough) * 2.2)[:, None] * (1 - cut)[:, None]
    for q, d, r in ends:
        s = (p - q) @ d
        near = (s > 0) & (np.linalg.norm(p - q, axis=1) < 2.2 * r)
        p[near] -= (s[near] * 0.96)[:, None] * d
    high.data.vertices.foreach_set("co", p.astype(np.float32).ravel())
    high.data.update()

    def paint(p, n):
        rough, cut, ring = at(p, n)
        fine, spots = cloud(*p.T, 0.0007, seed + 6), cloud(*p.T, 0.0016, seed + 9)
        c = mix(tones(bark) * np.ones((len(p), 1), np.float32), tones(GROOVE), smooth(0.25, -0.55, rough))
        c = c * (1 + 0.22 * cloud(*p.T, 0.018, seed + 5) + 0.16 * fine + 0.12 * spots)[:, None]
        # Lichen in small crusts, with a ragged edge, and moss where rain stays longest.
        crust = cloud(*p.T, 0.0062, seed + 7) + 0.45 * spots + 0.22 * fine + 0.25 * cloud(*p.T, 0.030, seed + 3)
        c = mix(c, tones(LICHEN) * (1 + 0.22 * fine)[:, None], 0.70 * smooth(0.52, 0.72, crust))
        green = smooth(0.30, 0.75, 0.55 * n[:, 2] + 0.5 * cloud(*p.T, 0.012, seed + 8) + 0.3 * spots + 0.2 * fine) * moss
        c = mix(c, tones(MOSS) * (0.85 + 0.4 * fine)[:, None], green)
        wood = tones(WOOD) * (1 + 0.16 * np.sin(ring * 26 + 2 * cloud(*p.T, 0.006, 3)) - 0.35 * smooth(0.78, 0.95, ring))[:, None]
        return mix(c, wood, cut)

    out = dressed(high, budget, size, "ast", paint, 0.93, 0.5, 0.0015)
    bpy.data.objects.remove(high)
    return out
