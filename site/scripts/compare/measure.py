"""What is different between two shots of draw.py, and how an outline fits a photo, with OpenCV."""
from dataclasses import dataclass

import cv2
import numpy as np
from PIL import Image, ImageOps

import cameras

ROUND = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))


def edge(mask):
    """The pixels along the outline of a mask."""
    m = mask.astype(np.uint8)
    return (m - cv2.erode(m, ROUND, borderValue=0)) > 0


def overlap(a, b, skip=None):
    """How much two masks share, from 0 to 1."""
    keep = True if skip is None else ~skip
    either = ((a | b) & keep).sum()
    return float((a & b & keep).sum() / either) if either else 1.0


def off(a, b, skip=None):
    """How far each spot of the outline of `a` is from the outline of `b`, in pixels, as a picture. Elsewhere it is -1."""
    on, line = edge(a) if skip is None else edge(a) & ~skip, edge(b)
    # Without another outline, everything is as far off as it can be.
    far = cv2.distanceTransform((~line).astype(np.uint8), cv2.DIST_L2, 5) if line.any() else np.float32(np.hypot(*a.shape))
    return np.where(on, far, np.float32(-1))


def outlines(a, b, skip=None):
    """How far two outlines are apart, in pixels: 95 of 100 spots of both stay below it."""
    both = np.concatenate([q[q >= 0] for q in (off(a, b, skip), off(b, a, skip))])
    return float(np.percentile(both, 95)) if len(both) else 0.0


@dataclass
class Change:
    moved: np.ndarray    # meters out of the surface toward the camera, or into it below 0, where both versions show something
    new: np.ndarray      # where only the new version shows something
    gone: np.ndarray     # where only the old one does
    painted: np.ndarray  # where only the color changed

    @property
    def shape(self):
        return self.new | self.gone | (self.moved != 0)


def change(old, new, least):
    """What is different between two shots from the same camera. `least` is the smallest move in meters that counts."""
    both = old.mask & new.mask
    # A steep face that shifts by less than a pixel seems to move a lot. So a spot counts only by how far it leaves what its neighbors were, and only at right angles to its surface.
    low = cv2.erode(np.where(old.mask, old.far, np.inf).astype(np.float32), ROUND)
    high = cv2.dilate(old.far, ROUND)
    moved = np.select([both & (new.far < low), both & (new.far > high)], [low - new.far, high - new.far], 0) * (new.square / np.float32(255))
    moved[np.abs(moved) < least] = 0
    # Single pixels are only the way an edge falls on the picture.
    clean = lambda m: cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, ROUND) > 0
    moved *= clean(moved != 0)
    fresh, gone = clean(new.mask & ~old.mask), clean(old.mask & ~new.mask)
    lab = [cv2.cvtColor(cv2.GaussianBlur(s.look, (5, 5), 0).astype(np.float32) / 255, cv2.COLOR_RGB2LAB) for s in (old, new)]
    painted = clean((np.linalg.norm(lab[0] - lab[1], axis=2) > 7) & both & (moved == 0) & ~edge(both))
    return Change(moved.astype(np.float32), fresh, gone, painted)


def places(change, old, new, size):
    """Where the most is different, the worst first. Each place says what happened there, how far it moved in meters or how wide and high it is, the spot of the model, its box in pixels, and how much it weighs."""
    # A spot that came or went weighs as much as a move by a fiftieth of the whole, and none weighs more: beside a new edge, the next thing behind it may be far away.
    top, zoom = size / 50, cameras.pixels_per_meter(new.cam)
    weights = {"nearer": change.moved.clip(0, top), "farther": (-change.moved).clip(0, top), "new": change.new * np.float32(top), "gone": change.gone * np.float32(top), "open": (new.inside & ~old.inside) * np.float32(top), "repainted": change.painted * np.float32(top / 100)}
    weight, found = sum(weights.values()), []
    # What lies close together is one place, and a few pixels are none.
    wide = max(3, min(weight.shape) // 40) | 1
    _, labels, stats, _ = cv2.connectedComponentsWithStats(cv2.dilate((weight > 0).astype(np.uint8), np.ones((wide, wide), np.uint8)))
    for label, (x, y, w, h, _) in enumerate(stats.tolist()):
        box = np.s_[y:y + h, x:x + w]
        own = labels[box] == label
        if not label or (weight[box][own] > 0).sum() < 25:
            continue
        what, much = max(((k, q[box] * own) for k, q in weights.items()), key=lambda k: k[1].sum())
        far = {"gone": old.far, "open": new.hole}.get(what, new.far)
        row, col = np.unravel_index(much.argmax(), much.shape)
        long = [float(np.median(np.abs(change.moved[box][much > 0])))] if what in ("nearer", "farther") else [float(np.ptp(np.flatnonzero(much.any(k))) + 1) / zoom for k in (0, 1)]
        spot = cameras.back(new.cam, x + col + 0.5, y + row + 0.5, far[y + row, x + col])
        found.append(dict(what=what, size=long, at=[round(float(v), 4) for v in spot], box=(x, y, w, h), weight=float(weight[box][own].sum())))
    return sorted(found, key=lambda p: -p["weight"])


def cut_out(photo, image):
    """What a photo shows of the thing itself: from a picture of its `mask`, white or not transparent where it is, from the corners of its `outline`, or by itself within `box`, [x, y, width, height]. The last needs a calm background."""
    high, wide = image.shape[:2]
    if "mask" in photo:
        given = ImageOps.exif_transpose(Image.open(photo["mask"])).convert("RGBA")
        clear = given.getchannel("A")
        return np.asarray((clear if clear.getextrema()[0] < 255 else given.convert("L")).resize((wide, high), Image.BOX)) > 127
    if "outline" in photo:
        return within(photo["outline"], (high, wide))
    if "box" not in photo:
        raise SystemExit(f"{photo['name']}: say what belongs to it, with `mask`, `outline` or `box`")
    mask = np.zeros((high, wide), np.uint8)
    cv2.setRNGSeed(1)
    cv2.grabCut(image[..., ::-1].copy(), mask, [round(v) for v in photo["box"]], np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_RECT)
    found = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    # The largest piece, without the holes that a highlight leaves.
    lines, _ = cv2.findContours(cv2.morphologyEx(found, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not lines:
        raise SystemExit(f"{photo['name']}: nothing stands out within its box. Give its `outline` instead")
    return cv2.drawContours(np.zeros_like(found), [max(lines, key=cv2.contourArea)], -1, 1, -1) > 0


def within(rings, size):
    """The area within rings of corners."""
    return cv2.fillPoly(np.zeros(size, np.uint8), [np.round(r).astype(np.int32) for r in rings], 1) > 0
