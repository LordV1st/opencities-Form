# Compare a new version of a model with the one before

Looking at a picture again and again doesn't show what a change did to the other side of a model. This program measures it. It draws the old and the new version from the same cameras, says in numbers what moved and where, and puts everything on one picture. With a photo or a drawing, it also says how well the outline fits. It uses OpenCV, and nothing leaves the computer.

```sh
pip install opencv-python-headless numpy pillow                     # once, for Python 3.13
npm run compare -- hai.glb --front 90 --note "as it was"            # before the first change
npm run compare -- hai.glb --note "shorter tail"                    # after every change
npm run compare -- hai.glb --accept                                 # at the end
npm run compare -- places/de/oelde/buildings/w115432776.json --before main --front 270
```

It takes `.glb` files, and `buildings/*.json`, `models/*.json` and `near/*.bin` of a place. One run takes about five seconds. `--front` is the bearing that the front of the model faces: 180 for a monument, 90 for an animal, and the real one for a building. Add `--below` for something that people see from below as well, such as an animal in the water. The next rounds keep `--front`, `--below` and `--job`. Only the map's own shader draws windows that belong to a wall, so they are left out, and a picture in a `.bin` file, such as a sign, is only a plain area in its average color.

## How to work with it

1. **Run it before the first change.** Every round is kept in a folder in `.cache/compare/`, named after the model, and compared with the one before. `--before` takes another file, a version of git or the number of a round. Files in a container are lost, so name a folder with `--keep` if they matter.
2. **Read the numbers first,** and then open `views.jpg`, once for each round. In the first round, it only shows the model. After that, it shows the front, the front at an angle, the side and the back, before and after, the difference, and the four places that changed most from close up. The numbers name these places with their spot in the model, so nobody has to guess where to change it. In Blender, that spot is x, -z, y. For a building, it is also given as latitude and longitude.
3. **Expect changes only where you made one.** Anything else that has a color is a mistake, or the noise of a model that was made again from clay. That noise is a few scattered dots.
4. **Change the model, never the camera.** The program says so when a photo's entry isn't the one that the work began with.
5. **Stop after about ten rounds,** or when three rounds in a row bring nothing. Then the shape isn't the problem, and someone should look at it.
6. **Finish with `--accept`.** It compares the first round with now, or the last one that was accepted, from two directions and in another light that nobody has seen while working, and in the photos marked with `hold`. Afterward these directions move on, because whoever has seen them would work toward them.

| Number | What it says |
| --- | --- |
| outline shared | How much of both outlines covers the other. The same shape has 100 % |
| outline moved | What 95 of 100 spots of the outline stay below |
| surface moved | How much of what is seen moved, came or went. Less than a five-hundredth of the model's length doesn't count |
| nearer, farther | How far, measured at right angles to the surface. 95 of 100 spots stay below it. Where something new stands in front of the rest, it is the way to what was seen there before |
| inside seen | How much shows the inside of a surface, through a hole or because a face is turned around. On the page, such spots are holes. Surfaces with two sides have none, and everything in `buildings/`, `models/` and `near/` has two |

## Does something hang in the air?

A sign without its arm, or a hatch above the roof, is easy to miss in a picture. So every round also looks for pieces that touch neither the ground nor anything that stands on it, and names them with their size, how far they are from the nearest thing, and where to change them. `--accept` doesn't accept when there are more of them than before the work began. For a file of a place, the ground, the houses and the other models around it count too. A `.glb` file stands on its lowest spot. While the place can't be put together, for example because `relief.json` waits to be made again, a round says so and goes on without this check, and `--accept` asks you to look yourself.

```sh
npm run floating -- places/de/oelde                       # everything that people added, both versions of every model, in a quarter of a minute
npm run floating -- places/de/oelde kita-langstruempfe    # only this
```

- **What counts as touching:** 5 cm for a building made of sections, 10 cm for a model, and 15 cm for its version for phones, because packing moves the corners a little. The numbers are in `TOUCH` in `site/scripts/floating.mjs`. Buildings are measured as the viewer draws them, with their sloping roofs.
- **What is left out:** pieces shorter than 30 cm, leaves and wire mesh, which are pictures with holes, and what is hidden on all sides.
- **What it can't see:** a beam that is held at only one of its ends counts as held. Look at the picture for that.
- **When it finds something:** let the piece reach what holds it, or add the arm, the post or the rail that is there in reality. On phones, thin ropes and rails may have been lost when the model was packed. `thin: true` for `packNear` keeps them, and `putOnMap` in `site/scripts/art/oelde-park-kit.mjs` always does.
- **When something slips through,** improve the check and add it to `site/tests/floating.test.mjs`, so that it is found the next time.

## Photos and drawings

They are named in a file for `--job`. Paths start at that file, and pixels count from the top left corner of the photo.

```json
{
  "front": 90,
  "photos": [
    { "name": "drawing", "file": "drawing.png", "from": [0, 0], "box": [40, 40, 1580, 280], "pairs": [[[0.225, 0, 0], [60, 172]], [[-0.225, 0.04, 0], [1596, 108]]] },
    { "name": "street", "file": "street.jpg", "outline": [[210, 900], [215, 300], [640, 120], [1100, 310], [1090, 905]], "ignore": [[[900, 700], [1090, 700], [1090, 905], [900, 905]]], "pairs": ["at least six"], "hold": true }
  ]
}
```

- **`pairs`** says where known spots of the model are in the photo: `[x, y, z]` in the model's meters, x east, y up and z south, and `[right, down]` in pixels. Take the spots from a laser scan, a plan or another source, never from the model, or its mistakes end up in the camera. Files from `buildings/` and `models/` count from the `at` in them, or else from the first corner of their first section, as it was in the first round.
- **`from`** is for a drawing, or a photo from far away: the bearing where it was taken from and how far up. Two pairs are enough then. Without it, the camera is worked out from at least six pairs all around the thing. Spots of one wall aren't enough, because they fit a camera at any distance. The program says by how many pixels they miss. More than a few mean that a pair is wrong.
- **What belongs to the thing** comes from `outline`, its corners in the photo, from `mask`, a picture that is white there, or not transparent, or from `box`, [left, top, width, height] around it. With a box, OpenCV finds the outline by itself, which only works before a calm background.
- **`ignore`** leaves out areas where a tree or a car stands in front of it.
- **`hold`** keeps a photo back for `--accept`. Keep one of three.
- **`views`** can replace the four directions: `"views": { "Dach": [45, 60] }`, in degrees from the front and up. `"below": true` is the same as `--below`.

The numbers of a photo are only as good as the photo. An animal that bends its tail, or a drawing with a deeper belly, doesn't fit a straight model, and that is no mistake. For the size of a building, the laser scan and the state's 3D data are better than any photo.

Only use photos as `AGENTS.md` allows, and never put a photo of someone's home or a private one in the repository.

## What is in this folder

| File | What it does |
| --- | --- |
| `compare.py` | The program: keeps the rounds, works out the numbers and says them |
| `cameras.py` | The cameras, also those of photos |
| `measure.py` | What is different between two pictures, and how an outline fits |
| `sheets.py` | The pictures with everything on them |
| `draw.py`, `render.mjs`, `page.js` | Draw the models in a browser without a window, with the map's own code for its files |
| `../floating.mjs` | Finds what hangs in the air, also without the rest |
| `test_compare.py` | `python3 -m unittest discover site/scripts/compare` |
