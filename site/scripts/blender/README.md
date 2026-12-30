# How the small monuments are made

Wayside crosses, shrines, chapels, pumps and the stations of the Way of the Cross in Oelde are modeled in Blender 5.3 by the scripts in this folder, never while someone looks at the map. You only need this folder to change one or to add another. Larger buildings, such as churches, are drawn by `site/scripts/art/` instead.

1. **Copy the scripts** into a folder on the computer with Blender. Everything they make lands there too.
2. **Start them inside a running Blender,** in its Python console or through its MCP server:

   ```python
   import sys; sys.path.insert(0, "/path/to/folder")
   import bauen
   bauen.fresh("/path/to/folder")
   bauen.start("/path/to/folder", ["nr20", "k1"])
   ```

   `fresh` reads every script in the folder, so run it again after a change. `start` comes back at once, and Blender works through the line by itself. `bauen.log` says what is done. Add `steps=("pictures",)` for a first look: three pictures in under a minute.
3. **Put it on the map:** `node site/scripts/art/oelde-denkmaeler.mjs /path/to/folder wegekreuz-ennigerloher-strasse`. Where it stands, which way it faces and what it looks like from far away is in `oelde-denkmaeler-liste.mjs`. Then run `npm run pack -- places/de/oelde`.
4. **Let people turn it around:** `node eigene-seite/rundum.mjs /path/to/folder/<name>-rundum.glb <name>`, and an entry in `eigene-seite/rundum.json`.

| File | What it does |
| --- | --- |
| `bauen.py` | The line of work: builds one monument after another, takes its pictures and writes its files |
| `denkmal_kit.py` | Clay from distance functions, boards, rods, paint, wood, metal and stone, and the shapes that several monuments share, such as arches, niches and letters |
| `denkmal_figur.py`, `denkmal_gewand.py`, `denkmal_gruppe.py` | A carved Christ for a cross, people in long robes, and groups of them |
| `kapellen.py` | Brick chapels as a kit: front, arch, gable, niche, roof, columns and gate |
| `denkmal_packen.py` | Makes two light files from the pieces: `-rundum.glb` for turning around, and `-karte.glb` for the map |
| `tier_*.py`, `haltung/` | Not monuments but the twelve animals of the theme "Tiere", see below |
| all others | The monuments themselves, one function for each. `nr20` is number 20 of the town's list, and `k1` the first station |

- **A monument stands on height 0 and faces south,** toward -y, in meters.
- **Shapes come from openly licensed photos, and sizes are estimated** from what stands beside them. Each function says so. Never trace a photo, and never put one on a model.
- **Measure what a change did,** with `npm run compare`, before you look at it again. It shows the old and the new version from four sides on one picture, says where the model changed, and names pieces that hang in the air. See `site/scripts/compare/README.md`.
- **Names of private people are only hinted at,** as lines that nobody can read.
- **A finished light copy lies exactly on its original.** `denkmal_packen.py` hides it, or it would shade the next picture black.
- **Packing the picture's pieces can take longer than all the rest.** Fine carving and letters break into thousands of small pieces, and fitting their outlines into each other took a quarter of an hour. Above 3,000 triangles only their boxes are fitted, which takes seconds.

## The animals

Each `tier_*.py` that names an animal builds it, in one to four minutes and without a window. It runs in Python 3.13 with `pip install bpy==5.3.1 scipy` and not inside Blender, so `fresh` leaves these files out. The first lines of each say how to start it, and which scan or model it needs. The others are shared: `tier_kit.py` for bodies and coats, `tier_feder.py` for feathers, `tier_ast.py` for branches, `tier_scan.py` for scans and `tier_packen.py` for light copies with pictures and hair. `haltung/` turns one moment of a model that moves into one that stands still. Then `node eigene-seite/rundum.mjs <file> <animal>` packs it. What the page says about it is in `eigene-seite/tiere.json`.

- **Muscles come before the coat.** On the deer, `FORMS` presses lines and hollows into the clay, such as ribs, shoulder and the edge of the thigh. They fade out at both ends, or the animal looks starved.
- **A coat looks real when its hairs are baked, not painted.** `groomed` lays up to half a million single hairs on the fine model, in tufts that lie over each other, and `coated` bakes their colors, shade and direction into the pictures of the light one. The light copy has as many triangles as before. Its pictures grow, by 250 KB for the deer and 440 KB for the squirrel. Feathers and shells gain nothing from it.
