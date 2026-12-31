"""How a sheet with the painted views of a head is laid out. `match.py` reads this too, which needs no Blender."""
from pathlib import Path

import numpy as np

FACES = Path(__file__).parent / "faces"
#: The views of a sheet, line by line: the turn around the head and the height of each camera, in degrees.
VIEWS = {"front": (0, 0), "back": (180, 25), "left": (90, 0), "right": (-90, 0)}


def plain(view):
    """The color of the background, from a strip above the head."""
    return np.median(view[8:24].reshape(-1, 3), 0)


def someone_in(view, least):
    """Which pixels differ from the background by more than `least`. The rim belongs to the picture next to it."""
    out = np.abs(view - plain(view)).max(2) > least
    out[:8] = False
    return out
