"""Moves the heads of a painted sheet onto those of its guide, because a painter never keeps to the lines exactly.

    python match.py guide.png painted.png faces/<name>.webp
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.optimize import minimize

from views import FACES, VIEWS, plain, someone_in

VIEW = 664


def halves(sheet):
    return [sheet[r * VIEW:(r + 1) * VIEW, c * VIEW:(c + 1) * VIEW] for r in (0, 1) for c in (0, 1)]


def person(view):
    """1 where someone is, 0 on the plain background."""
    out = cv2.morphologyEx(someone_in(view, 30).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return cv2.morphologyEx(out, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))


def closest(guide, painted):
    """How far to move and stretch a painted head so that its outline covers that of the guide."""
    small, half = 4, VIEW / 2
    blur = lambda m: cv2.GaussianBlur(cv2.resize(m.astype(np.float32), None, fx=1 / small, fy=1 / small, interpolation=cv2.INTER_AREA), (0, 0), 1.5)
    a, b = blur(guide), blur(painted)
    # The shoulders say little, and painters like to change them.
    low = int(len(a) * .84)
    a[low:] = 0

    def matrix(q):
        wide, tall, x, y = q
        return np.float32([[wide, 0, half * (1 - wide) + 40 * x], [0, tall, half * (1 - tall) + 40 * y]])

    def off(q):
        c = cv2.warpAffine(b, matrix(q) / [1, 1, small], b.shape[::-1])
        c[low:] = 0
        return float(np.abs(a - c).sum() / a.sum())

    # Left, right and top of both heads, in pixels from the middle of the view.
    (l, r, t), (l2, r2, t2) = ((x.min() * small - half, x.max() * small - half, y.min() * small - half) for y, x in (np.nonzero(m[:low] > .5) for m in (a, b)))
    wide = (r - l) / (r2 - l2)
    first = [wide, wide, (l + r - wide * (l2 + r2)) / 80, (t - wide * t2) / 40]
    best = min((minimize(off, start, method="Nelder-Mead", options=dict(initial_simplex=np.array([start] + [np.add(start, d) for d in np.diag([.05, .05, .3, .3])]), maxiter=400, xatol=1e-4, fatol=1e-5)) for start in (first, [1, 1, 0, 0])), key=lambda r: r.fun)
    return matrix(best.x), best.fun, off([1, 1, 0, 0])


def features(outline, painted, move, points):
    """Where each pixel of the guide lies in the painted view: the fitted outline, and in between the marked points of the face, such as pupils and the corners of the mouth."""
    back = cv2.invertAffineTransform(move)
    line = max(cv2.findContours(outline, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[::30, 0].astype(float)
    at, goal = np.array(points["guide"], float), np.array(points["painted"], float)
    line = line[np.linalg.norm(line[:, None] - at, axis=2).min(1) > 60]
    off = goal - (at @ back[:, :2].T + back[:, 2])
    spline = RBFInterpolator(np.concatenate([at, line]), np.concatenate([off, 0 * line]), smoothing=20)
    y, x = np.mgrid[:VIEW:8, :VIEW:8]
    coarse = np.stack([x, y], -1).reshape(-1, 2).astype(float)
    where = coarse @ back[:, :2].T + back[:, 2] + spline(coarse)
    y, x = np.mgrid[:VIEW, :VIEW].astype(np.float32)
    whole = cv2.remap(where.reshape(VIEW // 8, VIEW // 8, 2).astype(np.float32), x / 8, y / 8, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.remap(painted, whole[..., 0], whole[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def matched(guide, painted, points):
    """The painted sheet with every head where the guide has it."""
    out = []
    for name, a, b in zip(VIEWS, halves(guide), halves(painted)):
        seen, behind = person(a), [int(x) for x in plain(b)]
        move, now, before = closest(seen, person(b))
        b = b.copy()
        b[:6] = behind
        moved = features(seen, b, move, points[name]) if name in points else cv2.warpAffine(b, move, (VIEW, VIEW), flags=cv2.INTER_CUBIC, borderValue=behind)
        print(f"{name}: {move[0, 0]:.3f} x {move[1, 1]:.3f}, outline off by {before:.3f}, now {now:.3f}")
        out.append(moved)
    return np.vstack([np.hstack(out[:2]), np.hstack(out[2:])])


if __name__ == "__main__":
    read = lambda path: cv2.resize(cv2.imread(path), (2 * VIEW, 2 * VIEW), interpolation=cv2.INTER_AREA)
    guide, painted = read(sys.argv[1]), read(sys.argv[2])
    points = json.loads((FACES / "points.json").read_text()).get(Path(sys.argv[3]).stem, {})
    sheet = matched(guide, painted, points)
    cv2.imwrite(sys.argv[3], sheet, [cv2.IMWRITE_WEBP_QUALITY, 94])
    if len(sys.argv) > 4:
        cv2.imwrite(sys.argv[4], cv2.addWeighted(guide, .5, sheet, .5, 0))
