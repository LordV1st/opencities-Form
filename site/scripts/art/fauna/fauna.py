"""Makes light versions of the twelve animals for the map: one closed skin each, in three levels, with joints, wings for the birds and a picture for all of them.

    pip install scipy scikit-image xatlas meshoptimizer pillow
    node site/scripts/art/fauna/parts.mjs
    python site/scripts/art/fauna/fauna.py            # about 20 seconds. With names it makes only those, in .cache/fauna/try/, to look at
    node site/scripts/art/fauna/write.mjs

The animals in eigene-seite/rundum have up to 90,000 triangles, single feathers and hair, and stand on a stump or a branch. Here every surface becomes a cloud of colored spots.
A skin is laid around them, simplified, and painted with the colors of the spots next to it.
"""
import json
import os
import sys
from multiprocessing import Pool

import meshoptimizer
import numpy as np
import xatlas
from PIL import Image, ImageDraw
from scipy.ndimage import binary_fill_holes, distance_transform_edt, gaussian_filter, label, map_coordinates
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

from kinds import KINDS, ORDER, smooth

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../.cache/fauna")
#: How wide and high the picture of all animals is, in pixels.
WIDE, HIGH = 1280, 1536


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


# ---- From an animal to a cloud of spots ----

def parts(name):
    """Its parts, with every spine of the hedgehog where it stands."""
    folder = os.path.join(ROOT, name)
    read = lambda what, wide, kind=np.float32: np.fromfile(f"{folder}/{what}.bin", kind).reshape(-1, wide)
    for m in json.load(open(f"{folder}/parts.json")):
        i = m["i"]
        p, n, uv, t = read(f"{i}-pos", 3), read(f"{i}-nrm", 3), read(f"{i}-uv", 2), read(f"{i}-idx", 3, np.uint32)
        if m["many"]:
            at, size, turn = read(f"{i}-TRANSLATION", 3), read(f"{i}-SCALE", 3), read(f"{i}-ROTATION", 4)
            q, w = turn[:, None, :3], turn[:, None, 3:]

            def turned(v):
                c = 2 * np.cross(np.broadcast_to(q, v.shape), v)
                return v + w * c + np.cross(np.broadcast_to(q, v.shape), c)
            k, corners = len(at), len(p)
            p, n = (turned(p[None] * size[:, None]) + at[:, None]).reshape(-1, 3), turned(np.broadcast_to(n[None], (k, corners, 3))).reshape(-1, 3)
            uv, t = np.tile(uv, (k, 1)), (t[None] + np.arange(k)[:, None, None] * corners).reshape(-1, 3)
        picture = np.asarray(Image.open(f"{folder}/{i}.png").convert("RGBA")) if m["picture"] else None
        yield i, p, n, uv, t, picture, np.array(m["color"]) * 255, m["alpha"] != "OPAQUE"


def spots(p, n, uv, t, picture, color, cut, step, rng):
    """Spots all over a part, about one for each square of `step`, with the way out and the color there. Holes in feathers have none."""
    a, b, c = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]
    many = np.maximum(1, np.floor(np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2 / step ** 2 + rng.random(len(t))).astype(int))
    j, r = np.repeat(np.arange(len(t)), many), rng.random((many.sum(), 2))
    s = np.sqrt(r[:, :1])
    w = np.hstack([1 - s, s * (1 - r[:, 1:]), s * r[:, 1:]])
    at = lambda v: np.einsum("ij,ijk->ik", w, v[t[j]])
    P, N, U = at(p), unit(at(n)), at(uv)
    if picture is None:
        C = np.tile(color, (len(P), 1))
    else:
        high, wide = picture.shape[:2]
        C = picture[(U[:, 1] % 1 * high).astype(int) % high, (U[:, 0] % 1 * wide).astype(int) % wide].astype(float)
    keep = C[:, 3] > 100 if cut else slice(None)
    return P[keep], N[keep], C[keep, :3]


def facing(P, turn):
    """Turns an animal so that it looks along z, with its left side at positive x."""
    if turn is None:
        return P
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
    return np.stack([P[:, 0] * s - P[:, 2] * c, P[:, 1], P[:, 0] * c + P[:, 2] * s], 1)


def rod(a, b, ra, rb, color, step, rng):
    """Spots on a thin round limb, for legs that a perch covered."""
    a, b = np.array(a, float), np.array(b, float)
    many = int(np.linalg.norm(b - a) * 6.3 * max(ra, rb) / step ** 2) + 40
    t, w = rng.random(many)[:, None], rng.random(many) * 2 * np.pi
    d = unit(b - a)
    u = unit(np.cross(d, [0.3, 0.9, 0.2]))
    out = np.cos(w)[:, None] * u + np.sin(w)[:, None] * np.cross(d, u)
    return a + (b - a) * t + out * (ra + (rb - ra) * t), out, np.tile(np.array(color, float), (many, 1)) * (0.85 + 0.3 * rng.random((many, 1)))


def cloud(k, rng):
    """All spots of an animal, already turned: where, the way out, the color and the part they belong to."""
    P, N, C, Q = [], [], [], []
    for i, p, n, uv, t, picture, color, cut in parts(k["from"]):
        if i in k["parts"]:
            a, b, c = spots(p, n, uv, t, picture, color, cut, k["step"], rng)
            P.append(facing(a, k.get("turn"))), N.append(facing(b, k.get("turn"))), C.append(c), Q.append(np.full(len(a), i))
    P, N, C, Q = map(np.concatenate, (P, N, C, Q))
    if "keep" in k:
        on = k["keep"](P)
        P, N, C, Q = P[on], N[on], C[on], Q[on]
    if "lay" in k:
        P, N = k["lay"](P), k["lay"](N, 0)
    for a, b, ra, rb, color in k.get("rods", []):
        p, n, c = rod(a, b, ra, rb, color, k["step"], rng)
        P, N, C, Q = np.vstack([P, p]), np.vstack([N, n]), np.vstack([C, c]), np.append(Q, np.full(len(p), -1))
    return P, N, C, Q


# ---- From spots to a skin ----

def skin(P, N, h, close, soft=None, sure=0.7):
    """One closed skin around the spots, on a grid of `h`. Gaps narrower than twice `close` are filled. `soft` says where the skin should be smoother, as over a bushy tail, and by how many cells. `sure` is how much of a room must look like the inside to be filled, less where spines point everywhere."""
    lo, room = P.min(0) - 4 * h - close, 8 * h + 2 * close
    size = np.ceil((P.max(0) - P.min(0) + room) / h).astype(int) + 1
    free = np.ones(size, bool)
    spot = np.round((P - lo) / h).astype(int)
    free[tuple(spot.T)] = False
    here = np.zeros(size, int)
    here[tuple(spot.T)] = np.arange(len(P))
    far = distance_transform_edt(free) * h
    solid = binary_fill_holes(far < close)
    # Where a perch was cut away the skin is open. A wider shell closes there, and what it encloses then grows back until it meets the skin from within. The space between two legs isn't inside: the spots around it look into it.
    near = distance_transform_edt(free, return_distances=False, return_indices=True)
    for wide in close * np.array([1.4, 2, 2.8, 4, 5.6, 8, 11, 15]):
        shell = far < wide
        rooms, many = label(binary_fill_holes(shell) & ~shell)
        if not many:
            continue
        cells = np.argwhere(rooms)
        p = here[tuple(near[:, cells[:, 0], cells[:, 1], cells[:, 2]])]
        within = np.einsum("ij,ij->i", cells * h + lo - P[p], N[p]) < 0
        room = rooms[tuple(cells.T)]
        # A room of a few cells looks like the inside by chance, as between a tail and an ear, and would grow into a ball that hangs in the air.
        large = np.bincount(room, minlength=many + 1)
        inner = (np.bincount(room, within, many + 1) > sure * large) & (large >= 100)
        if inner.any():
            solid |= distance_transform_edt(~inner[rooms]) * h < wide
    # Slits and caves that can't be reached from outside, with some room around, belong to the inside too.
    rooms, _ = label(distance_transform_edt(~solid) * h > close)
    solid = distance_transform_edt(rooms != rooms[0, 0, 0]) * h > close
    inside = (distance_transform_edt(solid) - distance_transform_edt(~solid)) * h - close
    # Whatever is thinner than the grid keeps the width of one cell.
    f = gaussian_filter(np.maximum(inside, 0.62 * h - far), 0.6)
    if soft:
        where, cells = soft
        corner = [lo[i] + np.arange(n) * h for i, n in enumerate(size)]
        w = gaussian_filter(where(corner[0][:, None, None], corner[1][None, :, None], corner[2][None, None, :]).astype(float) * np.ones(size), 2.0)
        f = f * (1 - w) + (gaussian_filter(f, cells) + 0.25 * h) * w
    pieces, _ = label(f > 0)
    count = np.bincount(pieces.ravel())
    f[(pieces > 0) & (count[pieces] < count[1:].max() * 0.004)] = -h
    v, t, _, _ = marching_cubes(f, 0)
    slope = np.stack([gaussian_filter(f, 1.4, order=[int(a == b) for b in range(3)]) for a in range(3)])
    return v * h + lo, t[:, ::-1].astype(np.int64), lambda p: unit(-np.stack([map_coordinates(s, ((p - lo) / h).T, order=1) for s in slope], 1))


def fewer(v, t, many):
    """The same skin with about so many triangles."""
    index = np.zeros(t.size, np.uint32)
    long = meshoptimizer.simplify(index, t.astype(np.uint32).ravel(), v.astype(np.float32, order="C"), target_index_count=many * 3, target_error=0.3)
    used, index = np.unique(index[:long], return_inverse=True)
    return v[used], index.reshape(-1, 3).astype(np.int64)


def painted(v, t, n, spots_, side):
    """Spreads the triangles over a picture about `side` pixels wide, and gives every pixel the colors of the spots next to it."""
    P, N, C = spots_
    # The atlas measures in the units of the skin, so every animal gets the same size first.
    whole = np.sqrt(np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum() / 2)
    a = xatlas.Atlas()
    a.add_mesh((v / whole).astype(np.float32), t.astype(np.uint32), n.astype(np.float32))
    charts, pack = xatlas.ChartOptions(), xatlas.PackOptions()
    charts.max_cost, charts.normal_deviation_weight, charts.normal_seam_weight, charts.max_iterations = 9.0, 1.0, 0.0, 4
    pack.texels_per_unit, pack.padding, pack.bilinear, pack.create_image = side * 0.7, 1 if side < 100 else 2, True, False
    a.generate(charts, pack)
    old, index, uv = a[0]
    wide, high = a.width, a.height
    xy, corner, out = uv * [wide, high], v[old], n[old]
    where, look = np.zeros((high, wide, 3)), np.zeros((high, wide, 3))
    seen = np.zeros((high, wide), bool)
    for tri in index:
        q = xy[tri]
        x0, y0 = np.maximum(np.floor(q.min(0) - 0.6).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(q.max(0) + 0.6).astype(int), [wide, high])
        if x1 <= x0 or y1 <= y0:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        (ax, ay), (bx, by), (cx, cy) = q
        area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(area) < 1e-9:
            continue
        w1, w2 = ((gx - ax) * (cy - ay) - (cx - ax) * (gy - ay)) / area, ((bx - ax) * (gy - ay) - (gx - ax) * (by - ay)) / area
        w = np.stack([1 - w1 - w2, w1, w2], -1)
        slack = 0.75 * np.abs(q - np.roll(q, 1, 0)).max() / abs(area)
        on = (w > -slack).all(-1)
        sure = (w > -1e-3).all(-1)
        write = on & (sure | ~seen[y0:y1, x0:x1])
        w = np.clip(w, 0, 1)
        w /= w.sum(-1, keepdims=True)
        where[y0:y1, x0:x1][write], look[y0:y1, x0:x1][write] = (w @ corner[tri])[write], (w @ out[tri])[write]
        seen[y0:y1, x0:x1] |= on
    # A pixel takes in the spots of about its own size.
    size = whole / np.sqrt(max(1, seen.sum()))
    far, near = cKDTree(P).query(where[seen], k=24, workers=1)
    w = np.exp(-(np.maximum(0, far - far[:, :1]) / (0.65 * size)) ** 2) * np.clip(np.abs(np.einsum("ijk,ik->ij", N[near], unit(look[seen]))) + 0.25, 0.02, 1)
    image = np.zeros((high, wide, 4))
    image[seen] = np.hstack([(w[..., None] * C[near]).sum(1) / w.sum(1, keepdims=True), np.full((seen.sum(), 1), 255)])
    _, (iy, ix) = distance_transform_edt(~seen, return_indices=True)
    return corner, index.astype(np.int64), out, uv, image[iy, ix]


# ---- Wings and other flat things ----

def quads(across, along):
    """The triangles of a grid of corners."""
    i = np.arange(across * (along + 1)).reshape(across, along + 1)[:-1, :-1].ravel()
    j = i + along + 1
    return np.concatenate([np.stack([i, j, i + 1], 1), np.stack([i + 1, j, j + 1], 1)])


def wing(k, side, level):
    """A wing as a bird spreads it: corners, triangles, ways out, spots on its picture, and how far out each corner is, from 0 to 1."""
    w = k["wing"]
    many, deep = [(8, 3), (4, 2), (2, 1)][level]
    u, v = np.meshgrid(np.linspace(0, 1, many + 1), np.linspace(0, 1, deep + 1), indexing="ij")
    lead = np.interp(u, *w["lead"]) * w["chord"]
    chord = np.interp(u, *w["wide"]) * w["chord"]
    ahead = np.array([0, np.sin(k["tilt"]), np.cos(k["tilt"])])
    above = np.array([0, np.cos(k["tilt"]), -np.sin(k["tilt"])])
    bulge = 0.10 * chord * np.sin(np.pi * np.clip(v * 0.8 + 0.1, 0, 1)) - 0.05 * w["span"] * u ** 2
    p = np.array(w["root"]) + (w["half"] + u * w["span"])[..., None] * [side, 0, 0] + (lead - v * chord)[..., None] * ahead + bulge[..., None] * above
    t = quads(many + 1, deep)
    return p.reshape(-1, 3), t if side > 0 else t[:, ::-1], np.tile(above, (u.size, 1)), np.stack([u.ravel(), v.ravel()], 1), u.ravel()


def plumage(w, wide=128, high=64):
    """The picture of a wing: root on the left, front edge on top."""
    im = Image.new("RGB", (wide * 4, high * 4), w["cover"])
    d, rng = ImageDraw.Draw(im), np.random.default_rng(5)
    W, H = im.size
    # Long feathers from the middle to the back edge, those of the hand darker, then rows of small ones over them.
    for i in range(20, -1, -1):
        x, hand = W * i / 20, i > 10
        tone = np.array(w["hand"] if hand else w["arm"]) * (0.88 + 0.2 * rng.random())
        d.polygon([(x - W * 0.045, H * 0.32), (x + W * 0.03, H * 0.32), (x + W * 0.035, H), (x - W * 0.04, H)], tuple(int(c) for c in np.clip(tone, 0, 255)))
        d.line([(x + W * 0.03, H * 0.32), (x + W * 0.035, H)], tuple(int(c * 0.72) for c in tone), 5)
        for y in w.get("bars", []):
            d.rectangle([x - W * 0.04, H * y, x + W * 0.03, H * (y + 0.05)], tuple(int(c * 0.7) for c in tone))
    for row in range(5):
        for i in range(34):
            x, y = W * (i + 0.5 * (row % 2)) / 33, H * (0.40 - row * 0.09)
            tone = np.array(w["cover"]) * (0.86 + 0.26 * rng.random())
            d.ellipse([x - W * 0.022, y - H * 0.10, x + W * 0.022, y + H * 0.06], tuple(int(c) for c in np.clip(tone, 0, 255)))
            if rng.random() < w.get("dots", 0):
                d.ellipse([x - W * 0.008, y - H * 0.02, x + W * 0.008, y + H * 0.05], tuple(w["dot"]))
    if "stripe" in w:
        d.rectangle([W * 0.08, H * 0.40, W * 0.62, H * 0.46], tuple(w["stripe"]))
    out = np.asarray(im.resize((wide, high), Image.LANCZOS)).astype(float)
    return np.dstack([out, np.full(out.shape[:2], 255.0)])


def leaflets(k, rng):
    """The wings of an insect, laid flat: for each side and each part a picture from above and the four corners it belongs to."""
    out = []
    for i, p, n, uv, t, picture, color, cut in parts(k["from"]):
        for name, up in k["flat"].get(i, []):
            a, _, c = spots(p, n, uv, t, picture, color, True, k["step"] / 3, rng)
            a = k.get("lay", np.asarray)(facing(a, k.get("turn")))
            for side in (-1, 1):
                on = a[:, 0] * side > 0
                q, tone = a[on], c[on]
                lo, hi = q[:, [0, 2]].min(0), q[:, [0, 2]].max(0)
                wide = 96
                high = max(8, int(wide * (hi[1] - lo[1]) / (hi[0] - lo[0])))
                x, y = ((q[:, 0] - lo[0]) / (hi[0] - lo[0]) * (wide - 5) + 2).astype(int), ((q[:, 2] - lo[1]) / (hi[1] - lo[1]) * (high - 5) + 2).astype(int)
                total, count = np.zeros((high, wide, 3)), np.zeros((high, wide))
                np.add.at(total, (y, x), tone), np.add.at(count, (y, x), 1)
                got = count > 0
                _, (iy, ix) = distance_transform_edt(~got, return_indices=True)
                body = binary_fill_holes(gaussian_filter(got.astype(float), 0.8) > 0.35)
                total[got] /= count[got][:, None]
                image = np.dstack([total[iy, ix], np.where(body, 255.0, 0.0)])
                tall = k["rise"] if up else k["rise"] - 0.0003
                corners = np.array([[lo[0], tall, lo[1]], [hi[0], tall, lo[1]], [lo[0], tall, hi[1]], [hi[0], tall, hi[1]]])
                pad = 2 / wide
                spot = np.array([[pad, 2 / high], [1 - pad, 2 / high], [pad, 1 - 2 / high], [1 - pad, 1 - 2 / high]])
                out.append((corners, np.array([[0, 2, 1], [1, 2, 3]] if up else [[0, 1, 2], [1, 3, 2]]), np.tile([0, 1.0 if up else -1.0, 0], (4, 1)), spot, image, side))
    return out


# ---- One animal ----

def made(name):
    """Three levels of an animal, each a list of pieces: corners, triangles, ways out, spots on a picture, the picture, what kind of piece it is and the joints that hold it."""
    k, rng = KINDS[name], np.random.default_rng(7)
    levels, base = [[], [], []], np.array(k["base"], float)
    if "parts" in k:
        P, N, C, Q = cloud(k, rng)
        v, t, way = skin(P, N, k["cell"], k["close"], k.get("soft"), k.get("sure", 0.7))
        tree = cKDTree(P)
        for level, (many, side) in enumerate(zip(k["triangles"], k["sides"])):
            a, b = fewer(v, t, many)
            corner, index, out, uv, image = painted(a, b, way(a), (P, N, C), side)
            part = Q[tree.query(corner)[1]]
            levels[level].append((corner - base, index, out, uv, image, k["fold"](corner, part) if "fold" in k else 0, k["hold"](corner, part)))
    for level, pieces in enumerate(levels):
        for corner, index, out, uv, image, kind in k["made"](level) if "made" in k else []:
            pieces.append((corner - base, index, out, uv, image, kind, {}))
        if "wing" in k:
            picture = plumage(k["wing"], *[(128, 64), (64, 32), (16, 8)][level])
            for side in (1, -1):
                corner, index, out, uv, far = wing(k, side, level)
                pieces.append((corner - base, index, out, 0.02 + 0.96 * uv, picture, 1, {(6 if side > 0 else 7): np.ones(len(corner)), (10 if side > 0 else 11): smooth(0.25, 0.75, far)}))
    if "flat" in k:
        for corner, index, out, uv, image, side in leaflets(k, rng):
            for level, pieces in enumerate(levels):
                s = [1, 2, 6][level]
                pieces.append((corner - base, index, out, uv, image[::s, ::s], 4, {(6 if side > 0 else 7): np.ones(4)}))
    return levels


def held(holds, many):
    """The four joints of each corner that turn it, the outermost first, and by how much."""
    all_ = np.zeros((many, 12))
    for j, w in holds.items():
        all_[:, j] = w
    joints, hold = np.zeros((many, 4), np.uint8), np.zeros((many, 4), np.uint8)
    amounts = np.round(np.clip(all_, 0, 1) * 255).astype(np.uint8)[:, ORDER]
    rank = np.argsort(amounts == 0, axis=1, kind="stable")[:, :4]
    hold[:] = np.take_along_axis(amounts, rank, 1)
    joints[:] = np.where(hold > 0, np.array(ORDER)[rank], 0)
    return joints, hold


def main(names):
    # All share one picture, so only a run with all of them can be packed.
    folder = os.path.join(ROOT, "try" if names else "made")
    os.makedirs(folder, exist_ok=True)
    names_ = names or list(KINDS)
    with Pool(min(4, os.cpu_count())) as pool:
        all_ = dict(zip(names_, pool.map(made, names_, chunksize=1)))
    # All pictures side by side on one sheet, the highest first.
    pictures = {}
    for levels in all_.values():
        for pieces in levels:
            for piece in pieces:
                pictures.setdefault(piece[4].tobytes(), piece[4])
    x, y, row, spot = 0, 0, 0, {}
    for key, image in sorted(pictures.items(), key=lambda i: -i[1].shape[0]):
        high, wide = image.shape[:2]
        if x + wide > WIDE:
            x, y, row = 0, y + row, 0
        spot[key], x, row = (x, y), x + wide, max(row, high)
    print(f"the sheet is filled to {y + row} of {HIGH} rows")
    if y + row > HIGH:
        raise SystemExit("The pictures don't fit on the sheet.")
    sheet = np.zeros((HIGH, WIDE, 4), np.uint8)
    for key, image in pictures.items():
        (x, y), (high, wide) = spot[key], image.shape[:2]
        sheet[y:y + high, x:x + wide] = np.clip(image, 0, 255)
    Image.fromarray(sheet).save(f"{folder}/sheet.png")
    for name, levels in all_.items():
        k, shapes, data = KINDS[name], [], b""
        size = k.get("unit", 1e-4)
        for pieces in levels:
            lists, index, start = [[] for _ in range(5)], [], 0
            for corner, tri, out, uv, image, kind, holds in pieces:
                (x, y), (high, wide) = spot[image.tobytes()], image.shape[:2]
                joints, hold = held(holds, len(corner))
                rows = [np.column_stack([np.round(corner * k.get("size", 1) / size), np.broadcast_to(kind, len(corner))]).astype(np.int16), np.column_stack([np.round(unit(out) * 127), np.zeros(len(out))]).astype(np.int8),
                        np.round(np.clip([0, 1] + (uv * [wide, high] + [x, y]) / [WIDE, -HIGH], 0, 1) * 65535).astype(np.uint16), joints, hold]
                for into, more in zip(lists, rows):
                    into.append(more)
                index.append(tri + start)
                start += len(corner)
            index = np.concatenate(index).astype(np.uint16).ravel()
            shapes.append([start, len(index)])
            data += b"".join(np.concatenate(l).tobytes() for l in lists) + index.tobytes()
        s, base = k.get("size", 1), np.array(k["base"], float)
        points = np.array([p for p, _ in k["spots"]], float).reshape(-1, 3)
        joints, hold = held(k["hold"](points, np.full(len(points), -2)) if "hold" in k else {}, len(points))
        for i, (_, own) in enumerate(k["spots"]):
            for slot, (j, w) in enumerate((own or {}).items()):
                joints[i, slot], hold[i, slot] = j, round(w * 255)
        figure = {"id": name, "unit": size, "tilt": round(k.get("tilt", 0), 3), "box": k["box"], "joints": [[round(float(v), 4) for v in (*((np.array(k["joints"][j][0]) - base) * s), *unit(np.array(k["joints"][j][1], float)))] if j in k.get("joints", {}) else [0, 0, 0, 1, 0, 0] for j in range(12)],
                  "spots": [[*(round(float(v), 4) for v in (p - base) * s), *(int(v) for v in np.column_stack([joints[i], hold[i]]).ravel())] for i, p in enumerate(points)], "limbs": [[a, b, r * s] for a, b, r in k["limbs"]], "shapes": shapes}
        json.dump(figure, open(f"{folder}/{name}.json", "w"))
        open(f"{folder}/{name}.bin", "wb").write(data)
        print(f"{name}: {', '.join(str(n // 3) for _, n in shapes)} triangles, {', '.join(str(c) for c, _ in shapes)} corners, {len(data) // 1024} KB")


if __name__ == "__main__":
    main(sys.argv[1:])
