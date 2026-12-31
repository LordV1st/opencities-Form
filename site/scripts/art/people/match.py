"""Moves the heads of a painted sheet onto those of its guide, because a painter never keeps to the lines exactly, and marks its hair.

    python match.py karin-guide.png painted.png faces/karin.webp

`guide.py` draws the guide, and karin-hair.png beside it. The last channel of the result is 255 where the painter drew hair.
"""
import os
import sys

import cv2
import mediapipe
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision
from PIL import Image
from scipy.interpolate import RBFInterpolator
from scipy.optimize import minimize

from views import VIEWS, halves, plain, someone_in, whole

VIEW = 664
#: Spots of a face that both pictures share, by the numbers of MediaPipe's face landmarker: pupils, corners and lids of the eyes, brows, nose, mouth and chin.
SPOTS = [468, 473, 33, 133, 362, 263, 159, 145, 386, 374, 70, 105, 107, 336, 334, 300, 4, 2, 98, 327, 61, 291, 0, 13, 14, 17, 152]
#: The middle of the ear in a profile that looks to the left, and how far it reaches from there. Every head hangs from the same joint, so it is at the same spot in every guide.
EAR, ROUND_EAR = (357, 432), (45, 55)
#: The model that finds them. See README.md.
MARKS = os.environ.get("FACE_MARKS", "face_landmarker.task")


def spots(finder, view):
    """Where those spots are in a picture of a face from the front."""
    faces = finder.detect(mediapipe.Image(image_format=mediapipe.ImageFormat.SRGB, data=cv2.cvtColor(view, cv2.COLOR_BGR2RGB))).face_landmarks
    if not faces:
        sys.exit("No face in the view from the front.")
    return [[faces[0][k].x * VIEW, faces[0][k].y * VIEW] for k in SPOTS]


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


def unmoved(at, move):
    """Where spots lay in a painted view before its `move`."""
    back = cv2.invertAffineTransform(move)
    return at @ back[:, :2].T + back[:, 2]


def profile(guide, painted, move, rows):
    """Pairs of spots along two profiles that look to the left: the same nose, lips and chin in both. `rows` says from where to where the guide has its face."""
    def line(mask):
        edge = np.where(mask.any(1), mask.argmax(1), VIEW).astype(float)
        bell = np.hanning(27)[1:-1]
        return edge, np.gradient(np.convolve(np.pad(edge, 12, mode="edge"), bell / bell.sum(), "valid"))

    (a, slope), (b, slope2) = line(guide), line(cv2.warpAffine(painted, move, (VIEW, VIEW)))
    here, there = np.arange(*rows), np.arange(max(0, rows[0] - 70), min(VIEW, rows[1] + 70))
    # The way down both at once along which their slopes differ least. Each row of the guide goes on by none, one or two rows of the other.
    cost = np.abs(slope[here, None] - slope2[there]) + .02 * np.abs(a[here, None] - b[there]) + .004 * np.abs(here[:, None] - there)
    total, steps = cost[0], []
    for row in cost[1:]:
        ways = [np.concatenate([np.full(k, np.inf), total[:len(total) - k]]) + .12 * (k != 1) for k in range(3)]
        steps.append(np.argmin(ways, 0))
        total = np.min(ways, 0) + row
    way = [int(total.argmin())]
    for step in steps[::-1]:
        way.append(way[-1] - step[way[-1]])
    there = there[way[::-1]]
    return np.stack([np.stack([a[here], here], 1), unmoved(np.stack([b[there], there], 1), move)])[:, ::12]


def ear(guide, painted, move):
    """The corners around the ear in both profiles. They move as one, by as much as makes the two ears look alike."""
    (x, y), (w, h), reach = EAR, ROUND_EAR, 46
    gray = lambda view: cv2.GaussianBlur(cv2.cvtColor(view, cv2.COLOR_BGR2GRAY), (0, 0), 3)
    there = gray(cv2.warpAffine(painted, move, (VIEW, VIEW)))[y - h - reach:y + h + reach, x - w - reach:x + w + reach]
    alike = cv2.matchTemplate(there, gray(guide)[y - h:y + h, x - w:x + w], cv2.TM_CCOEFF_NORMED)
    # Farther away, the hair around some other spot looks like that around an ear. Of two spots that look much alike, the closer one is right.
    far = np.hypot(*np.mgrid[-reach:reach + 1, -reach:reach + 1])
    down, along = np.unravel_index(np.where(far <= reach, alike - .001 * far, -1).argmax(), far.shape)
    print(f"ear: {along - reach}, {down - reach}, alike {alike[down, along]:.2f}")
    corners = np.array([[x + a * w, y + b * h] for a in (-1, 0, 1) for b in (-1, 0, 1)], float)
    return np.stack([corners, unmoved(corners + (along - reach, down - reach), move)])


def features(outline, painted, move, at, goal):
    """Where each pixel of the guide lies in the painted view: the fitted outline, and in between the spots `at` which the guide has what lies at `goal` in the painted view, such as pupils and the corners of the mouth."""
    line = max(cv2.findContours(outline, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[::30, 0].astype(float)
    line = line[np.linalg.norm(line[:, None] - at, axis=2).min(1) > 60]
    off = goal - unmoved(at, move)
    spline = RBFInterpolator(np.concatenate([at, line]), np.concatenate([off, 0 * line]), smoothing=20)
    y, x = np.mgrid[:VIEW:8, :VIEW:8]
    coarse = np.stack([x, y], -1).reshape(-1, 2).astype(float)
    where = unmoved(coarse, move) + spline(coarse)
    y, x = np.mgrid[:VIEW, :VIEW].astype(np.float32)
    each = cv2.remap(where.reshape(VIEW // 8, VIEW // 8, 2).astype(np.float32), x / 8, y / 8, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.remap(painted, each[..., 0], each[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def hair_in(sheet, guess):
    """Which pixels of a painted sheet show hair. `guess` is where the guide has it, and at its edges a painter takes some liberty, so there the color decides."""
    if not guess.any():
        return guess
    round_ = lambda wide: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (wide, wide))
    someone, near = whole([person(view) for view in halves(sheet)]).astype(bool), lambda mask, wide: cv2.dilate(mask.astype(np.uint8), round_(wide)).astype(bool)
    lab = cv2.GaussianBlur(cv2.cvtColor(sheet, cv2.COLOR_BGR2LAB), (0, 0), 1.5).astype(float)
    sure, never = ~near(~(guess & someone), 61), ~near(guess | ~someone, 61)
    # The direction of colors that tells the two apart best, whatever the color of the hair and the skin.
    hair, skin = lab[sure], lab[never]
    a, b = np.median(hair, 0), np.median(skin, 0)
    way = np.linalg.solve(np.cov(hair.T) + np.cov(skin.T) + np.eye(3), a - b)
    # A pale rim of light on dark skin has no more color than hair, but it is brighter.
    low, high = np.percentile(hair[:, 0], (1, 99))
    low, high = low - .3 * (high - low), high + .3 * (high - low)
    out = (((lab - (a + b) / 2) @ way > 0) & (lab[..., 0] > low) & (lab[..., 0] < high) & someone & near(guess, 61)).astype(np.uint8)
    # Neither single strands nor bright locks inside of it are pieces of their own.
    for how, wide in ((cv2.MORPH_OPEN, 7), (cv2.MORPH_CLOSE, 15)):
        out = cv2.morphologyEx(out, how, round_(wide))
    number, label, size, _ = cv2.connectedComponentsWithStats(out)
    return np.isin(label, [k for k in range(1, number) if size[k, cv2.CC_STAT_AREA] > .05 * size[1:, cv2.CC_STAT_AREA].max()]) & someone


def matched(guide, painted, hair):
    """The painted sheet with every head where the guide has it, and its hair too."""
    finder = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=MARKS), min_face_detection_confidence=.2))
    front, out = np.array([spots(finder, halves(sheet)[0]) for sheet in (guide, painted)]), []
    # From the brows to just above the bottom of the chin.
    rows = (front[0, [SPOTS.index(105), SPOTS.index(152)], 1] + (0, -10)).astype(int)
    for name, a, b, locks in zip(VIEWS, halves(guide), halves(painted), halves(hair)):
        a, b, locks = (np.ascontiguousarray(x[:, ::-1] if name == "right" else x) for x in (a, b, locks))
        seen, someone, behind = person(a), person(b), [int(x) for x in plain(b)]
        move, now, before = closest(seen, someone)
        b[:6] = behind
        if name == "back":
            moved = cv2.warpAffine(b, move, (VIEW, VIEW), flags=cv2.INTER_CUBIC, borderValue=behind)
        elif name == "front":
            moved = features(seen, b, move, *front)
        else:
            pairs, (x, y), (w, h) = [profile(seen, someone, move, rows)], EAR, ROUND_EAR
            if locks[y - h:y + h, x - w:x + w].mean() < .5:
                pairs.append(ear(a, b, move))
            moved = features(seen, b, move, *np.concatenate(pairs, 1))
        print(f"{name}: {move[0, 0]:.3f} x {move[1, 1]:.3f}, outline off by {before:.3f}, now {now:.3f}")
        out.append(moved[:, ::-1] if name == "right" else moved)
    return whole(out)


if __name__ == "__main__":
    if not sys.argv[1].endswith("-guide.png"):
        sys.exit("The guide has to be called NAME-guide.png, with NAME-hair.png beside it, as guide.py writes them.")
    read = lambda path: cv2.resize(cv2.imread(path), (2 * VIEW, 2 * VIEW), interpolation=cv2.INTER_AREA)
    guide, painted, hair = (read(path) for path in (sys.argv[1], sys.argv[2], sys.argv[1].removesuffix("-guide.png") + "-hair.png"))
    hair = hair[..., 0] > 127
    sheet = matched(guide, painted, hair)
    locks = hair_in(sheet, hair)
    Image.fromarray(np.dstack([sheet[..., ::-1], locks * np.uint8(255)])).save(sys.argv[3], quality=94, method=6, exact=True)
    if len(sys.argv) > 4:
        cv2.imwrite(sys.argv[4], np.hstack([cv2.addWeighted(guide, .5, sheet, .5, 0), np.where(locks[..., None], sheet, sheet // 4)]))
