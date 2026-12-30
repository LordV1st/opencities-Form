"""Pictures of models, drawn by render.mjs in a browser without a window."""
import json
import subprocess
from dataclasses import dataclass
from pathlib import Path

import numpy as np


@dataclass
class Shot:
    """What a camera sees of a model."""
    cam: dict
    look: np.ndarray    # its colors, RGB
    far: np.ndarray     # meters from the camera, 0 where nothing is
    hole: np.ndarray    # the same to the inside of a surface, where that shows because a part is missing or a face is turned around
    clay: np.ndarray    # how bright it would be as grey clay, up to 255
    square: np.ndarray  # how squarely it faces the camera, from 0 for a surface seen from its edge to 255

    @property
    def mask(self):
        return self.far > 0

    @property
    def inside(self):
        return self.hole > 0


class Drawing:
    """`with Drawing(files, folder, origin) as drawing` opens models, the size of each in `boxes`. For files that say where they are on the map, `origin` is the spot that everything is measured from."""

    def __init__(self, files, folder, origin):
        self.many, self.folder, self.taken = len(files), folder, 0
        self.run = subprocess.Popen(["node", Path(__file__).with_name("render.mjs"), folder, json.dumps(origin), *files], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)

    def __enter__(self):
        self.run.__enter__()
        try:
            self.boxes = json.loads(self.answer())
        except BaseException:
            self.run.__exit__(None, None, None)
            raise
        return self

    def __exit__(self, *why):
        return self.run.__exit__(*why)

    def answer(self):
        line = self.run.stdout.readline()
        if not line:
            raise SystemExit("The model couldn't be drawn, see above")
        return line

    def take(self, cams, light):
        """Shots of every model through each camera, by the names of the cameras. The light comes from there as the camera sees it: right, up and back."""
        jobs, shots = [], {}
        for name, cam in cams.items():
            plain = {k: v.ravel("F").tolist() if isinstance(v, np.ndarray) else v for k, v in cam.items()}
            jobs += [dict(model=i, camera=plain, light=light, name=f"{self.taken}-{i}") for i in range(self.many)]
            shots[name] = self.taken
            self.taken += 1
        self.run.stdin.write(json.dumps(jobs) + "\n")
        self.run.stdin.flush()
        self.answer()
        return {name: [self.read(f"{n}-{i}", cams[name]) for i in range(self.many)] for name, n in shots.items()}

    def read(self, name, cam):
        """A picture that page.js sent. Its rows run from the bottom up."""
        get = lambda kind, sort, *more: np.fromfile(f"{self.folder}/{name}.{kind}", sort).reshape(cam["height"], cam["width"], *more)[::-1].copy()
        return Shot(cam, get("look", np.uint8, 4)[..., :3], *(get(kind, np.float32) for kind in ("far", "hole")), *(get(kind, np.uint8) for kind in ("clay", "square")))
