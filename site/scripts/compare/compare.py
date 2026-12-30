"""Compares a new version of a model with the one before, and with photos, in numbers and on one or two pictures. README.md explains it.

    python3 site/scripts/compare/compare.py hai.glb --front 90 --note "longer tail"      # against the last time
    python3 site/scripts/compare/compare.py places/de/oelde/buildings/w1.json --before main
    python3 site/scripts/compare/compare.py hai.glb --accept                             # the views and photos held back until now
"""
import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

try:
    import cv2
    import numpy as np
    from PIL import Image, ImageOps
except ModuleNotFoundError as e:
    raise SystemExit(f"{e.name} is missing. Run: pip install opencv-python-headless numpy pillow")

import cameras
import measure
import sheets
from draw import Drawing

ROOT = Path(__file__).resolve().parents[3]
# Where the camera stands: degrees clockwise from the front, and how far up. The light comes from the upper left.
VIEWS, LIGHT = {"vorn": (0, 0), "schräg": (45, 25), "Seite": (90, 0), "hinten": (180, 0)}, (-0.45, 0.65, 0.6)
# Kept back while someone works on a model, with light from the right. Every time they were used they move on, because whoever has seen them would work toward them.
HELD, ON, LAMP = {"Abnahme 1": (215, 40), "Abnahme 2": (305, 12)}, 50, (0.7, 0.25, 0.65)
SIZE, PHOTO = (1200, 900), 1600
# So many pieces that hang in the air are named after a round.
FEW = 10


def asked():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("model", type=Path, help="a .glb file, or one from buildings/, models/ or near/ of a place")
    a.add_argument("--before", help="what to compare with: a file, a version of git such as HEAD, or the number of a round. Without it, the last round")
    a.add_argument("--front", type=float, help="the bearing its front faces: 180 for +z, as a monument, and 90 for +x, as an animal. As in the last round, or 180")
    a.add_argument("--below", action="store_true", help="it can be seen from below, as an animal, so one of the views held back looks from there. As in the last round")
    a.add_argument("--job", type=Path, help="a .json file with its photos, see README.md. As in the last round")
    a.add_argument("--note", default="", help="what changed in this round, for the log")
    a.add_argument("--accept", action="store_true", help="compares the first round, or the last that was accepted, with now, in the views and photos held back until now")
    a.add_argument("--keep", type=Path, help="where the rounds are kept. A folder in .cache/compare/ unless named")
    return a.parse_args()


def earlier(before, model, keep, work):
    """The older version: what to call it, and its file."""
    if before.isdigit():
        found = sorted((keep / f"{int(before):02}").glob("model.*"))
        if not found:
            raise SystemExit(f"There is no round {before} in {keep}")
        return f"round {before}", found[0]
    if Path(before).is_file():
        return before, Path(before)
    try:
        inside = model.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        raise SystemExit(f"{before} isn't a file, and {model} isn't in this repository, so there is no version of it in git")
    got = subprocess.run(["git", "-C", ROOT, "show", f"{before}:{inside}"], capture_output=True)
    if got.returncode:
        raise SystemExit(f"{before} is neither a file nor a version with {inside}: {got.stderr.decode().strip()}")
    old = work / f"before{model.suffix}"
    old.write_bytes(got.stdout)
    return before, old


def origin_of(model):
    """The spot on the map that a file from buildings/ or models/ is measured from: its own, or its first corner. Other files don't say where they are."""
    if model.suffix != ".json":
        return None
    made = json.loads(model.read_text())
    if not ("at" in made or made.get("sections")):
        raise SystemExit(f"{model} has no shape of its own")
    return made.get("at") or made["sections"][0]["outline"][0]


def hanging(model):
    """A line for each piece of a model that hangs in the air. A file of a place is looked at where it stands. None if nobody can tell: any other .json file doesn't say where the ground is."""
    place = model.resolve().parent.parent
    what = [model] if model.suffix == ".glb" else [place, model.name] if (place / "place.json").is_file() else None
    if not what:
        return None
    ran = subprocess.run(["node", ROOT / "site/scripts/floating.mjs", *what], capture_output=True, text=True)
    if ran.stdout:
        return ran.stdout.splitlines()[:-1]
    # A place that can't be put together right now, such as one whose ground was changed, says nothing against this model.
    print(f"Can't tell whether something hangs in the air:\n{ran.stderr.strip()}")
    return None


def photos_of(job, folder, corners, held, pool):
    """The photos of a job, with their cameras, and with what they show. That takes seconds, so `pool` works it out while the models are drawn. Those held back are only checked unless `held`."""
    out = {}
    for p in job.get("photos", []):
        # A phone keeps a photo the way it was held, and says how to turn it.
        image = np.asarray(ImageOps.exif_transpose(Image.open(folder / p["file"])).convert("RGB"))
        by = min(1, PHOTO / max(image.shape[:2]))
        image = cv2.resize(image, None, fx=by, fy=by, interpolation=cv2.INTER_AREA)
        high, wide = image.shape[:2]
        rings = lambda k: [np.array(r) * by for r in (p[k] if isinstance(p[k][0][0], list) else [p[k]])]
        small = {**p, "pairs": [(spot, np.array(pixel) * by) for spot, pixel in p["pairs"]], **({"outline": rings("outline")} if "outline" in p else {}), **({"box": np.array(p["box"]) * by} if "box" in p else {}), **({"mask": folder / p["mask"]} if "mask" in p else {})}
        cam, misses = cameras.of_photo(small, corners, wide, high)
        if held or not p.get("hold"):
            out[p["name"]] = dict(cam=cam, misses=misses, image=image, skip=measure.within(rings("ignore") if "ignore" in p else [], (high, wide)), theirs=pool.submit(measure.cut_out, small, image))
    return out


def first_look(shots):
    """The sheet for a model that has nothing to be compared with yet."""
    rows = [[sheets.Cell(Image.fromarray(s.look), name, cameras.pixels_per_meter(s.cam)) for name, (s,) in shots.items()], [sheets.Cell(sheets.heat(s)) for (s,) in shots.values()]]
    return sheets.table(rows, [(sheets.OPEN, "Innenseite sichtbar")])


def look_at_views(shots, size):
    """Numbers, the places that changed most and the sheet for shots of the old and the new version."""
    numbers, changes, found = {}, {}, []
    for name, (old, new) in shots.items():
        # Less than this isn't seen, or is the noise of a model that was made again.
        c = changes[name] = measure.change(old, new, size / 500)
        share = lambda what: float(what.sum() / max(1, new.mask.sum()))
        far = lambda moves: float(np.percentile(moves, 95)) if len(moves) else 0.0
        numbers[name] = dict(outline_shared=measure.overlap(old.mask, new.mask), outline_moved=measure.outlines(old.mask, new.mask) / cameras.pixels_per_meter(new.cam), surface_moved=share(c.shape), nearer=far(c.moved[c.moved > 0]), farther=far(-c.moved[c.moved < 0]), repainted=share(c.painted), inside_seen=[share(s.inside) for s in (old, new)])
        found += [dict(view=name, **p) for p in measure.places(c, old, new, size)]
    found = sorted(found, key=lambda p: -p["weight"])[:4]

    moves = np.concatenate([np.abs(c.moved[c.moved != 0]) for c in changes.values()])
    full = min(size / 50, float(np.percentile(moves, 98))) if len(moves) else 0
    pictures = {n: [Image.fromarray(old.look), Image.fromarray(new.look), sheets.heat(new, changes[n], full)] for n, (old, new) in shots.items()}
    closer, frames = [], {n: [] for n in shots}
    for i, place in enumerate(found, 1):
        cut = sheets.around(place.pop("box"), SIZE, SIZE[1] / 10)
        frames[place["view"]].append((str(i), cut))
        closer += [sheets.Cell(p.crop(cut), f"{i}. {words}") for p, words in zip(pictures[place["view"]], ("vorher", "nachher", "Unterschied"))]
    rows = [[sheets.Cell(pictures[n][0], f"{n}, vorher") for n in shots], [sheets.Cell(pictures[n][1], f"{n}, nachher", cameras.pixels_per_meter(shots[n][1].cam)) for n in shots], [sheets.Cell(pictures[n][2], "Unterschied", frames=frames[n]) for n in shots]]
    # Two places in a row, and nothing where one is missing.
    closer += [None] * (-len(closer) % 6)
    rows += [closer[i:i + 6] for i in range(0, len(closer), 6)]
    foot = [(sheets.OUT, f"steht weiter vor oder ist neu, volle Farbe ab {sheets.length(full)}"), (sheets.IN, "liegt weiter zurück oder fehlt"), (sheets.PAINT, "nur andere Farbe"), (sheets.OPEN, "Innenseite sichtbar")]
    return numbers, found, sheets.table(rows, foot)


def look_at_photos(shots, photos):
    """How well the outline of each version fits the photos, and the sheet for them."""
    numbers, rows = {}, []
    for name, versions in shots.items():
        image, skip, theirs = photos[name]["image"], photos[name]["skip"], photos[name]["theirs"].result()
        if not all((k & ~skip).any() for k in (theirs, *(s.mask for s in versions))):
            raise SystemExit(f"Photo {name}: there is nothing to compare. Either the model lies outside of it, because its pairs or `from` are wrong, or `ignore` hides everything")
        high, wide = skip.shape
        long = max(1, *cv2.boundingRect(theirs.astype(np.uint8))[2:])
        numbers[name] = dict(misses=photos[name]["misses"], shared=[measure.overlap(theirs, s.mask, skip) for s in versions], off=[measure.outlines(theirs, s.mask, skip) / long for s in versions])
        cells = [sheets.Cell(sheets.beside_photo(image, theirs, s.mask, skip), f"{name}, {when}: {100 * shared:.1f} %".replace(".", ",")) for s, shared, when in zip(versions, numbers[name]["shared"], ("vorher", "nachher")[-len(versions):])]
        wrong = np.maximum(measure.off(versions[-1].mask, theirs, skip), measure.off(theirs, versions[-1].mask, skip))
        y, x = np.unravel_index(wrong.argmax(), wrong.shape)
        cut = sheets.around((x, y, 1, 1), (wide, high), high / 2.5)
        cells[-1].frames.append(("", cut))
        cells.append(sheets.Cell(cells[-1].picture.crop(cut), "größte Abweichung"))
        # Pictures of long things lie below each other.
        rows += [[c] for c in cells] if wide > 2.5 * high else [cells]
    return numbers, sheets.table(rows, [(sheets.OUT, "Modell ragt über"), (sheets.IN, "Modell fehlt"), (None, "Prozent: so viel der Fläche deckt sich")])


def worse_in(entry, start):
    """What speaks against the new version. What hung in the air when the work began is no reason, or some models could never be accepted. Neither is it when nobody knows, as with rounds from before anybody looked."""
    before, now = (start or {}).get("loose"), entry["loose"]
    loose = [f"{len(now)} instead of {len(before)} pieces hang in the air"] if None not in (before, now) and len(now) > len(before) else []
    photos = [f"photo {n} fits less well" for n, p in entry["photos"].items() if p["shared"][-1] < p["shared"][0] - 0.005]
    return loose + photos + [f"{n} shows more of the inside" for n, v in entry["views"].items() if v["inside_seen"][1] > v["inside_seen"][0] + 0.0005]


def main():
    o = asked()
    # Models in different folders may have the same name, and so may the light and the full version of a landmark.
    keep = o.keep or ROOT / ".cache" / "compare" / f"{o.model.name}-{hashlib.sha1(str(o.model.resolve()).encode()).hexdigest()[:6]}"
    # The log is the only list of rounds.
    log = [json.loads(line) for line in (keep / "log.jsonl").read_text().splitlines()] if (keep / "log.jsonl").exists() else []
    if o.accept and not (log or o.before):
        raise SystemExit("Nothing to accept yet: run it once without --accept, before the first change")
    # What was asked for once holds for the next rounds, or a photo held back would be forgotten in the end.
    last = log[-1] if log else {}
    path = o.job.resolve() if o.job else last.get("job")
    job, folder = (json.loads(Path(path).read_text()), Path(path).parent) if path else ({}, None)
    front = next(v for v in (o.front, job.get("front"), last.get("front"), 180) if v is not None)
    below = o.below or job.get("below") or last.get("below", False)
    # Work begins with the first round, and anew after each one that was accepted.
    start = next((r for r in reversed(log) if r["accept"] and not r["worse"]), log[0]) if log else None
    before = o.before or (str((start if o.accept else last)["round"]) if log else None)
    if o.accept:
        ups = {"Abnahme 2": -30} if below else {}
        views, light = {n: (a + ON * sum(r["accept"] for r in log), ups.get(n, up)) for n, (a, up) in HELD.items()}, LAMP
    else:
        views, light = job.get("views", VIEWS), LIGHT

    with tempfile.TemporaryDirectory() as work, ThreadPoolExecutor() as pool:
        work, made = Path(work), Path(work) / "round"
        made.mkdir()
        # That takes about as long as drawing the model.
        loose = pool.submit(hanging, o.model)
        against, old = earlier(before, o.model, keep, work) if before else (None, None)
        files = [*([old] if old else []), o.model]
        spots = [origin_of(f) for f in files]
        # From the first round on, everything is measured from the same spot, or a wing that moved would go unnoticed.
        origin = log and log[0]["origin"] or spots[-1]
        with Drawing(files, work, origin) as drawing:
            low, high = np.min([b["low"] for b in drawing.boxes], 0), np.max([b["high"] for b in drawing.boxes], 0)
            size, corners = float((high - low).max()), np.array(np.meshgrid(*zip(low, high))).reshape(3, -1).T
            photos = photos_of(job, folder, corners, o.accept, pool)
            shots = drawing.take({n: cameras.around(front + a, up, corners, *SIZE) for n, (a, up) in views.items()}, light)
            photo_shots = drawing.take({n: p["cam"] for n, p in photos.items()}, light)
        entry = dict(round=last.get("round", 0) + 1, against=against, accept=o.accept, note=o.note, origin=origin, size=size, front=front, below=below, job=path and str(path), entries=job.get("photos", []), views={}, places=[], photos={}, loose=loose.result())
        if old:
            entry["views"], entry["places"], sheet = look_at_views(shots, size)
        else:
            sheet = first_look(shots)
        sheet.save(made / "views.jpg", quality=88)
        if photos:
            entry["photos"], sheet = look_at_photos(photo_shots, photos)
            sheet.save(made / "photos.jpg", quality=88)
        entry["worse"] = worse_in(entry, start)
        shutil.copy(o.model, made / f"model{o.model.suffix}")
        into = keep / f"{entry['round']:02}"
        shutil.copytree(made, into, dirs_exist_ok=True)
        with open(keep / "log.jsonl", "a") as f:
            f.write(json.dumps(entry) + "\n")
    tell(entry, log, start, into)


def tell(now, log, start, into):
    """Says what came out, short enough to read after every round."""
    size, on_map = sheets.length, now["origin"] and (lambda x, z: f", on the map {now['origin'][0] - z / 111320:.6f}, {now['origin'][1] + x / 111320 / np.cos(np.radians(now['origin'][0])):.6f}")
    print(f"Round {now['round']}, " + (f"compared with {now['against']}" if now["against"] else "the first one. From now on, each is compared with the one before") + f". The model is {size(now['size'])} long at most.")
    if now["views"]:
        print(f"{'View':<11}{'outline shared':>15}{'outline moved':>15}{'surface moved':>15}{'nearer':>10}{'farther':>10}{'repainted':>11}{'inside seen':>20}")
    for name, v in now["views"].items():
        print(f"{name:<11}{v['outline_shared']:>15.2%}{size(v['outline_moved']):>15}{v['surface_moved']:>15.1%}{size(v['nearer']):>10}{size(v['farther']):>10}{v['repainted']:>11.1%}{v['inside_seen'][0]:>11.2%} ->{v['inside_seen'][1]:>6.2%}")
    for i, p in enumerate(now["places"], 1):
        x, y, z = p["at"]
        print(f"{i}. {p['view']}: {p['what']}, {' by '.join(map(size, p['size']))}, at x {x}, y {y}, z {z}{on_map(x, z) if on_map else ''}")
    loose, known = now["loose"] or [], None not in (now["loose"], (start or {}).get("loose"))
    for line in loose[:FEW]:
        print(f"Hangs in the air: {line}")
    if len(loose) > FEW:
        print(f"... and {len(loose) - FEW} more. `npm run floating` names them all.")
    first = {p["name"]: p for p in start["entries"]} if start else {}
    for name, p in now["photos"].items():
        so_far = [r["photos"][name]["shared"][-1] for r in log if name in r["photos"]] + p["shared"][-1:]
        print(f"Photo {name}: {p['shared'][-1]:.1%} of the area is shared, and 95 of 100 spots of the outline are off by less than {p['off'][-1]:.1%} of its length. Shared so far: {' > '.join(f'{s:.1%}' for s in so_far)}. Its pairs miss by {p['misses']:.1f} pixels.")
        if name in first and first[name] not in now["entries"]:
            print(f"  Its entry in the job isn't the one from round {start['round']}, so these numbers can't be compared with the ones before.")
    if now["accept"]:
        print("NOT ACCEPTED: " + ", and ".join(now["worse"]) if now["worse"] else "The numbers say nothing against it. Whether it looks better, only the sheet can say.")
        if not known:
            print("Nobody could compare what hangs in the air with the start of the work, so look at that yourself.")
    else:
        print("Held back until --accept: " + ", ".join(["two views", *(f"photo {p['name']}" for p in now["entries"] if p.get("hold"))]))
    print("Look at " + " and ".join(str(p) for p in sorted(into.glob("*.jpg"), reverse=True)))


if __name__ == "__main__":
    main()
