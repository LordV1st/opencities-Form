"""Cameras for compare.py. Models are in meters: x east or ahead, y up, z south. A bearing is a direction of the compass, seen from the model to the camera.

A camera is `view`, which turns and moves the model in front of it, `project`, which puts that on the picture, and `width` and `height` in pixels.
"""
import cv2
import numpy as np


def turn(bearing, up):
    """The rotation of a camera that looks at the model from there: its right, its up, and the way back to the camera."""
    b, u = np.radians(bearing), np.radians(up)
    right, back = np.array([-np.cos(b), 0, -np.sin(b)]), np.array([np.sin(b) * np.cos(u), np.sin(u), -np.cos(b) * np.cos(u)])
    return np.array([right, np.cross(back, right), back])


def camera(turned, move, project, width, height):
    view = np.eye(4)
    view[:3, :3], view[:3, 3] = turned, move
    return dict(view=view, project=np.array(project, float), width=width, height=height)


def flat(turned, spots, width, height, plane):
    """A camera without perspective, so everything can be measured. `plane` takes meters to its right and up to pixels, and `spots` are the corners of what must fit between near and far."""
    back = spots @ turned[2]
    near, long = back.max(), max(np.ptp(back), 1e-6)
    (a, b, c), (d, e, f) = plane
    # The nearest spot is one length away and the farthest two, and what is drawn starts half a length before and ends half a length behind.
    return camera(turned, (0, 0, -near - long), [[2 * a / width, 2 * b / width, 0, 2 * c / width - 1], [-2 * d / height, -2 * e / height, 0, 1 - 2 * f / height], [0, 0, -1 / long, -1.5], [0, 0, 0, 1]], width, height)


def around(bearing, up, corners, width, height):
    """Looks at everything between `corners` from a bearing."""
    turned = turn(bearing, up)
    q = corners @ turned[:2].T
    low, high = q.min(0), q.max(0)
    scale, middle = 0.9 * min(width / (high - low)[0], height / (high - low)[1]), (low + high) / 2
    return flat(turned, corners, width, height, [[scale, 0, width / 2 - scale * middle[0]], [0, -scale, height / 2 + scale * middle[1]]])


def of_photo(photo, corners, width, height):
    """The camera of a photo or drawing, from spots that are known in both: `pairs` of [x, y, z] and [pixel to the right, pixel down].

    With `from`, a bearing and how far up, it is seen from there without perspective, and two pairs are enough. That suits drawings, and photos of animals from the side. Without it, everything comes from at least six pairs that don't lie in one plane.
    Returns the camera and how many pixels the pairs miss by.
    """
    spots, pixels = (np.array([p[i] for p in photo["pairs"]], float) for i in (0, 1))
    if "from" in photo:
        turned = turn(*photo["from"])
        x, y = turned[0] @ spots.T, turned[1] @ spots.T
        if len(spots) < 2 or max(np.ptp(x), np.ptp(y)) < 0.01 * np.ptp(corners, 0).max():
            raise SystemExit(f"{photo['name']}: with `from`, name at least two pairs that lie apart, seen from there")
        # Turned in the picture, scaled and moved, but never stretched. The picture counts down, and the model up. So far off that no pair is left out.
        cam = flat(turned, corners, width, height, cv2.estimateAffinePartial2D(np.c_[x, -y], pixels, ransacReprojThreshold=1e9)[0] * (1, -1, 1))
    else:
        # Spots of one wall fit a camera at nearly any distance, and still miss by less than a pixel.
        spread = np.linalg.svd(spots - spots.mean(0), compute_uv=False)
        if len(spots) < 6 or spread[2] < 0.1 * spread[1]:
            raise SystemExit(f"{photo['name']}: without `from`, name at least six pairs that don't lie in one plane")
        best = None
        for wide in (0.6, 1, 1.6, 2.6, 4.5):
            guess = np.array([[wide * max(width, height), 0, width / 2], [0, wide * max(width, height), height / 2], [0, 0, 1]])
            try:
                off, k, _, (r,), (t,) = cv2.calibrateCamera([spots.astype(np.float32)], [pixels.astype(np.float32)], (width, height), guess, None, flags=cv2.CALIB_USE_INTRINSIC_GUESS | cv2.CALIB_FIX_PRINCIPAL_POINT | cv2.CALIB_FIX_ASPECT_RATIO | cv2.CALIB_ZERO_TANGENT_DIST | cv2.CALIB_FIX_K1 | cv2.CALIB_FIX_K2 | cv2.CALIB_FIX_K3)
            except cv2.error:
                continue
            if best is None or off < best[0]:
                best = off, k, cv2.Rodrigues(r)[0], t.ravel()
        if best is None:
            raise SystemExit(f"{photo['name']}: no camera fits these pairs")
        _, k, r, t = best
        # OpenCV looks along z with y down, and three.js against z with y up.
        turned, move, (fx, fy, cx, cy) = np.diag([1, -1, -1]) @ r, t * (1, -1, -1), (k[0, 0], k[1, 1], k[0, 2], k[1, 2])
        depth = -(corners @ turned.T + move)[:, 2]
        near, far = max(0.05, depth.min() * 0.9), depth.max() * 1.1
        cam = camera(turned, move, [[2 * fx / width, 0, 1 - 2 * cx / width, 0], [0, 2 * fy / height, 2 * cy / height - 1, 0], [0, 0, -(far + near) / (far - near), -2 * far * near / (far - near)], [0, 0, -1, 0]], width, height)
    return cam, float(np.sqrt(((onto(cam, spots) - pixels) ** 2).sum(1).mean()))


def onto(cam, spots):
    """The pixels of spots of the model."""
    q = np.c_[spots, np.ones(len(spots))] @ (cam["project"] @ cam["view"]).T
    return np.c_[(q[:, 0] / q[:, 3] + 1) * cam["width"] / 2, (1 - q[:, 1] / q[:, 3]) * cam["height"] / 2]


def back(cam, x, y, far):
    """The spot of the model that a pixel shows, `far` meters from the camera."""
    p, z = cam["project"], -far
    w = p[3, 2] * z + p[3, 3]
    q = np.linalg.solve(p[:2, :2], np.array([(2 * x / cam["width"] - 1) * w, (1 - 2 * y / cam["height"]) * w]) - p[:2, 2] * z - p[:2, 3])
    return cam["view"][:3, :3].T @ (np.r_[q, z] - cam["view"][:3, 3])


def pixels_per_meter(cam):
    """How large a meter is in the picture of a camera without perspective."""
    return float(np.hypot(*cam["project"][0, :2]) * cam["width"] / 2)
