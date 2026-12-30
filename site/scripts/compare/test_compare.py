"""python3 -m unittest discover site/scripts/compare       # about 15 seconds, because the last ones really draw"""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cameras
import measure
from draw import Shot

BOX = np.array([(x, y, z) for x in (-1, 1) for y in (0, 3) for z in (-2, 2)], float)
MORE = np.r_[BOX, [(0.3, 1.2, 0.5), (-0.6, 2.1, -1.4), (0.8, 0.4, 1.1)]]


DRAW = """import { writeFileSync } from "node:fs";
import { glb, rect, shape } from "./site/scripts/art/tools.mjs";
const [file, out, open, loose] = process.argv.slice(1), s = shape(), wall = "paint #b0a898";
s.skin(wall, [0, 2].map((y) => rect(0, 0, 2, 2, y)), { cap: !open, base: true });
s.box(wall, 0, 1, 0.4, 2 * out, 0.8, 1.2);
if (loose) s.box(wall, 0, 0, 0.5, 0.5, 2.3, 2.6);
writeFileSync(file, glb(s));"""


def box(file, out, open_top="", loose=""):
    """Draws a box of 2 m with a knob that sticks out in the south. Without its top, one can look into it. A `loose` stone floats 30 cm over it."""
    subprocess.run(["node", "--input-type=module", "-e", DRAW, file, str(out), open_top, loose], cwd=Path(__file__).resolve().parents[3], check=True)


class Cameras(unittest.TestCase):
    def test_a_camera_in_the_south_has_east_on_its_right(self):
        cam = cameras.around(180, 0, BOX, 400, 300)
        west, east, high = cameras.onto(cam, np.array([(-1, 0, 0), (1, 0, 0), (1, 3, 0)]))
        self.assertGreater(east[0], west[0])
        self.assertLess(high[1], east[1])

    def test_a_pixel_leads_back_to_its_spot(self):
        for cam in (cameras.around(200, 25, BOX, 400, 300), self.photo()[0]):
            for spot in MORE:
                (x, y), far = cameras.onto(cam, spot[None])[0], -(cam["view"] @ np.r_[spot, 1])[2]
                np.testing.assert_allclose(cameras.back(cam, x, y, far), spot, atol=1e-6)

    def photo(self):
        """What a camera at a known spot sees of the box, and the camera that is found from it."""
        turned, at, f = cameras.turn(150, 12), np.array([5.0, 3.0, 9.0]), 900
        q = (MORE - at) @ turned.T
        pixels = np.c_[400 + f * q[:, 0] / -q[:, 2], 300 - f * q[:, 1] / -q[:, 2]]
        return *cameras.of_photo({"name": "a", "pairs": [[s.tolist(), p.tolist()] for s, p in zip(MORE, pixels)]}, BOX, 800, 600), at

    def test_a_photo_gives_away_where_it_was_taken(self):
        cam, off, at = self.photo()
        self.assertLess(off, 0.05)
        np.testing.assert_allclose(-cam["view"][:3, :3].T @ cam["view"][:3, 3], at, atol=0.02)

    def test_a_drawing_needs_two_pairs(self):
        cam, off = cameras.of_photo({"name": "a", "from": [180, 0], "pairs": [[[-1, 0, 0], [100, 200]], [[1, 0, 0], [300, 220]]]}, BOX, 400, 300)
        self.assertLess(off, 1e-6)
        # Turned a little in the picture, and as large as the pairs say.
        self.assertAlmostEqual(cameras.pixels_per_meter(cam), np.hypot(200, 20) / 2, places=6)
        with self.assertRaises(SystemExit):
            cameras.of_photo({"name": "a", "from": [180, 0], "pairs": [[[1, 0, -2], [100, 200]], [[1, 0, 2], [300, 220]]]}, BOX, 400, 300)

    def test_a_photo_needs_pairs_all_around(self):
        wall = [[[x, y, 0.01 * x * y], [100 * x, 300 - 100 * y]] for x in (0, 1, 2) for y in (0, 1, 2)]
        for pairs in (wall, wall[:5]):
            with self.assertRaisesRegex(SystemExit, "at least six"):
                cameras.of_photo({"name": "a", "pairs": pairs}, BOX, 400, 300)


class Measures(unittest.TestCase):
    def shot(self, far):
        far = far.astype(np.float32)
        return Shot(cameras.around(180, 0, BOX, *far.shape[::-1]), np.full((*far.shape, 3), 120, np.uint8), far, np.zeros_like(far), *[np.full(far.shape, 255, np.uint8)] * 2)

    def test_a_dent_counts_and_a_slope_that_shifts_by_a_pixel_does_not(self):
        slope = np.tile(np.linspace(5, 9, 100), (80, 1))
        dent = slope.copy()
        dent[20:40, 30:50] += 0.3
        c = measure.change(self.shot(slope), self.shot(dent), 0.01)
        # Its four corners are lost with the single pixels.
        self.assertEqual((c.moved < 0).sum(), 396)
        self.assertFalse((c.moved > 0).any() or c.new.any() or c.gone.any())
        self.assertFalse(measure.change(self.shot(slope), self.shot(np.roll(slope, 1, 1)[:, 1:].repeat([2] + [1] * 98, 1)), 0.01).shape.any())

    def test_what_comes_and_goes(self):
        old, new = np.zeros((80, 100)), np.zeros((80, 100))
        old[10:60, 10:60] = new[10:60, 20:70] = 5
        c = measure.change(self.shot(old), self.shot(new), 0.01)
        self.assertEqual((c.new.sum(), c.gone.sum()), (496, 496))
        self.assertAlmostEqual(measure.overlap(old > 0, new > 0), 2000 / 3000)
        # What a tree hides doesn't count.
        hidden = np.zeros((80, 100), bool)
        hidden[:, :21] = hidden[:, 59:] = True
        self.assertEqual(measure.overlap(old > 0, new > 0, hidden), 1)
        self.assertEqual(measure.outlines(old > 0, new > 0, hidden), 0)
        self.assertGreater(measure.outlines(old > 0, new < 0), 100)

    def test_the_worst_place_comes_first(self):
        old = np.full((400, 400), 5.0)
        new = old.copy()
        new[10:20, 10:20], new[200:260, 200:260], new[380:383, 5:8] = 4.95, 5.02, 1
        old, new = self.shot(old), self.shot(new)
        # The third is too small to be a place.
        far, near = measure.places(measure.change(old, new, 0.01), old, new, 4)
        self.assertEqual((far["what"], near["what"]), ("farther", "nearer"))
        self.assertAlmostEqual(near["size"][0], 0.05, places=4)
        self.assertGreater(far["box"][0], 150)


    def test_masks_from_any_program(self):
        shape = np.zeros((30, 40), np.uint8)
        shape[5:20, 10:30] = 255
        full = np.full_like(shape, 255)
        with tempfile.TemporaryDirectory() as folder:
            for i, picture in enumerate((shape, cv2.merge([shape] * 3 + [full]), cv2.merge([255 - full] * 3 + [shape]))):
                Image.fromarray(picture).save(f"{folder}/{i}.png")
                np.testing.assert_array_equal(measure.cut_out({"name": "a", "mask": f"{folder}/{i}.png"}, np.zeros((30, 40, 3), np.uint8)), shape > 0)


class Rounds(unittest.TestCase):
    def rounds(self, model, *more, keep=None):
        """Runs the program, and reads its log."""
        keep = keep or model.parent / "rounds"
        ran = subprocess.run([sys.executable, Path(__file__).with_name("compare.py"), model, "--keep", keep, *more], capture_output=True, text=True)
        log = keep / "log.jsonl"
        return ran.stdout + ran.stderr, [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []

    def test_four_rounds(self):
        with tempfile.TemporaryDirectory() as folder:
            model, job = Path(folder) / "box.glb", Path(folder) / "job.json"
            # The box from the east with a knob of 20 cm, 100 pixels for a meter. The phone was held upright, so the picture lies on its side.
            lying = Image.Exif()
            lying[0x0112] = 6
            Image.new("RGB", (300, 400), "gray").save(Path(folder) / "east.jpg", exif=lying)
            job.write_text(json.dumps({"photos": [{"name": "east", "file": "east.jpg", "from": [90, 0], "hold": True, "pairs": [[[0, 0, 1], [100, 280]], [[0, 2, -1], [300, 80]]], "outline": [[100, 80], [300, 80], [300, 280], [100, 280], [100, 200], [80, 200], [80, 160], [100, 160]]}]}))
            box(model, 0.1)
            self.assertIn("Nothing to accept yet", self.rounds(model, "--accept")[0])
            self.assertIn("the first one", self.rounds(model, "--job", job)[0])

            box(model, 0.2)
            said, log = self.rounds(model, "--note", "longer knob")
            front = log[1]["views"]["vorn"]
            self.assertAlmostEqual(front["nearer"], 0.1, places=3)
            self.assertAlmostEqual(front["surface_moved"], 0.16 / 4, places=2)
            self.assertEqual(log[1]["views"]["hinten"]["surface_moved"], 0)
            place = next(p for p in log[1]["places"] if p["view"] == "vorn")
            self.assertTrue(abs(place["at"][0]) <= 0.2 and 0.8 <= place["at"][1] <= 1.2 and abs(place["at"][2] - 1.2) < 1e-3, place)
            self.assertEqual(log[1]["photos"], {})

            # Nobody has to name the photos again.
            said, log = self.rounds(model, "--accept")
            self.assertIn("say nothing against it", said)
            before, now = log[2]["photos"]["east"]["shared"]
            self.assertAlmostEqual(now - before, 0.01, places=2, msg=said)
            self.assertGreater(now, 0.98)

            box(model, 0.2, "open")
            said, log = self.rounds(model, "--accept")
            self.assertIn("NOT ACCEPTED", said)
            self.assertIn("open", [p["what"] for p in log[3]["places"]])
            self.assertEqual([(r["round"], r["against"], r["note"]) for r in log], [(1, None, ""), (2, "round 1", "longer knob"), (3, "round 1", ""), (4, "round 3", "")])
            self.assertTrue(all((model.parent / "rounds" / f"{n:02}" / "views.jpg").exists() for n in (1, 2, 3, 4)))

    def test_a_stone_that_floats(self):
        with tempfile.TemporaryDirectory() as folder:
            model = Path(folder) / "box.glb"
            box(model, 0.1)
            self.assertNotIn("Hangs in the air", self.rounds(model)[0])
            box(model, 0.1, loose="loose")
            said, log = self.rounds(model, "--accept")
            self.assertIn("Hangs in the air: box.glb: a piece of 0.50 by 0.30 by 0.50 m is 30 cm away from everything", said)
            self.assertIn("NOT ACCEPTED: 1 instead of 0 pieces hang in the air", said)
            self.assertEqual(len(log[1]["loose"]), 1)

            # What hung there before the work began doesn't stop anybody.
            old = Path(folder) / "old" / "box.glb"
            old.parent.mkdir()
            box(old, 0.1, loose="loose")
            self.assertIn("Hangs in the air", self.rounds(old)[0])
            self.assertIn("say nothing against it", self.rounds(old, "--accept")[0])

            # Rounds from before anybody looked don't say what hung there, and then somebody has to look.
            keep = Path(folder) / "older"
            self.rounds(old, keep=keep)
            entry = json.loads((keep / "log.jsonl").read_text())
            del entry["loose"]
            (keep / "log.jsonl").write_text(json.dumps(entry) + "\n")
            said = self.rounds(old, "--accept", keep=keep)[0]
            self.assertNotIn("NOT ACCEPTED", said)
            self.assertIn("look at that yourself", said)

    def test_a_place_that_is_broken_elsewhere(self):
        with tempfile.TemporaryDirectory() as folder:
            place = Path(folder) / "place"
            (place / "buildings").mkdir(parents=True)
            (place / "place.json").write_text(json.dumps({"center": [51.82, 8.14]}))
            model = place / "buildings" / "w1.json"
            model.write_text(json.dumps({"id": "w1", "sections": [{"outline": [[51.82, 8.14], [51.82, 8.1402], [51.8201, 8.1402], [51.8201, 8.14]], "top": 8}]}))
            said, log = self.rounds(model)
            self.assertIn("Can't tell whether something hangs in the air", said)
            self.assertIsNone(log[0]["loose"])
            self.assertIn("look at that yourself", self.rounds(model, "--accept")[0])

    def test_a_building_that_moves_on_the_map(self):
        with tempfile.TemporaryDirectory() as folder:
            model = Path(folder) / "w1.json"
            for east in (0, 1e-5):
                corners = [[51.82 + a, 8.14 + east + b] for a, b in ((0, 0), (0, 2e-4), (1e-4, 2e-4), (1e-4, 0))]
                model.write_text(json.dumps({"id": "w1", "sections": [{"outline": corners, "top": 8}]}))
                said, log = self.rounds(model)
            meters = 1e-5 * 111320 * np.cos(np.radians(51.82))
            self.assertAlmostEqual(log[1]["views"]["Seite"]["farther"], meters, delta=0.02, msg=said)
            self.assertIn("on the map 51.82", said)


if __name__ == "__main__":
    unittest.main()
