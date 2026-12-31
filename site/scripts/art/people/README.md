# How the people are made

The people in `packages/opencities/src/engine/people/`, and whoever roams Oelde's own page in `eigene-seite/figur/`, are grown and dressed with [MakeHuman](https://static.makehumancommunity.org), in Blender, never while someone looks at the map. You only need this folder to change them.

1. **Set up Python 3.13:** `pip install bpy numpy pillow scipy`. That is all of Blender, so nothing has to be installed on the computer, and it needs no graphics card.
2. **Get MPFB,** MakeHuman's plugin for Blender, from [its repository](https://github.com/makehumancommunity/mpfb2) and install it. It is a Blender extension: `bpy.ops.extensions.package_install_files(repo='user_default', filepath='mpfb.zip', enable_on_install=True, overwrite=True)`. Set `BLENDER_USER_RESOURCES` to a folder of its own first, and keep it set for step 4.
3. **Get what people wear:** the packs [makehuman_system_assets](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), [hair01](https://files.makehumancommunity.org/asset_packs/hair01/hair01_cc0.zip) and [hats01](https://files.makehumancommunity.org/asset_packs/hats01/hats01_cc0.zip). Athletes also need [underwear04](https://files.makehumancommunity.org/asset_packs/underwear04/underwear04_cc0.zip) for their high socks, and [skins02](https://files.makehumancommunity.org/asset_packs/skins02/skins02_cc0.zip). Unpack them into `extensions/.user/user_default/mpfb/data/` in that folder.
4. **Make them:** `python people.py`, or `python people.py loader mate` for some. Each takes two to four minutes, most of it for the cloth. Several run next to each other if you start them with different names.
5. **Pack them:** `node write.mjs`, or `node write.mjs athletes` for one set and `node write.mjs karin` for one person, and `node figure.mjs` for `you`, the one who roams. Don't replace one of their bones alone: they fit only each other.

**Only how the one who roams moves?** Change `moves.mjs` or `record.py` and run `node clips.mjs`. That needs none of the steps above, and takes a second.

`PEOPLE` names another folder than `/tmp/people-made`.

| File | What it does |
| --- | --- |
| `people.py` | Grows each person from the numbers in `PEOPLE`, dresses them, cuts away what clothes hide, lays skin and clothes on one picture with the light in their folds, and makes three shapes, from 6,400 triangles to 340 |
| `drape.py` | Lets the coat and the trousers fall over the body, and works out the light in their folds. `CLOTH` says how stiff each is |
| `mesh.py` | The joints, and how a mesh of Blender is read, for both. Also what keeps a coat whole below an arm that someone lifts |
| `faces.py` | Lays a painted head over skin, eyes and hair, and makes one smooth shape out of the strands of short hair |
| `views.py` | How a sheet with four painted views is laid out, for `faces.py`, `guide.py` and `match.py` |
| `guide.py` | Draws the guide that a painter of heads keeps to |
| `match.py` | Moves painted heads onto that guide, and marks their hair |
| `faces/` | The painted heads. What isn't see-through is hair |
| `made.mjs` | Reads what `people.py` made, for the two scripts that pack it |
| `figure.mjs` | Packs `you` as the glTF files that `explore/avatar.ts` reads: the figure for computers and for phones. Then it runs `clips.mjs`. Its bones have the names that every avatar has, so gear and rides fit it |
| `clips.mjs` | Packs how it stands, walks, runs at three speeds and jumps, for the bones of the figure that is there |
| `moves.mjs` | What each of these movements is. Steps come from `recorded.json`, standing from `people-pose.ts`, as for the others, and the jump from angles set by eye |
| `record.py`, `recorded.json` | Reads how real people walk and run from open recordings, and what came out of it: the turn of every joint in one round of two steps |
| `collected.py` | Reads movements of Booca All Sports, an open collection for 414 sports, for `record.py` and `sports.py` |
| `sports.py`, `sports-balls.json` | Picks movements of athletes there and packs them for the viewer, as `engine/people/sports.ts`. Where the ball is in each of them is for the scripts that plan who plays where, such as `../oelde-sport.mjs` |
| `glb.mjs` | Writes glTF files, for both |
| `write.mjs` | Packs shapes and pictures into files the viewer can import, with the most detailed shapes in a file of their own, and the pictures in a size for computers and one for phones |

**What may go in.** MakeHuman's program is under the AGPL and MPFB under the GPL, but neither is part of this repository. Everything that ends up in the files comes from their shapes, skins, hair and clothes, which are [CC0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md), and MakeHuman claims nothing on what its programs put out. We checked that on December 28, 2026, in the list of licenses inside each pack, for hair01 on December 29, and for underwear04 and skins02 on December 30. Some of its files still name the AGPL at the top, such as `culturalibre_hair_02`, which MakeHuman's own team made. The list says CC0, and [the project says](https://static.makehumancommunity.org/oldsite/faq/what_changed_regarding_the_license_in_2020.html) that all its assets have been CC0 since 2020 and that such lines are left over. Other packs on that site have other licenses, so read the list first. `people.py` leaves out logos: MakeHuman's own on a sweater and a shirt, and shoes that look like a brand's.

**Athletes wear what MakeHuman has for every day,** because we found no free sportswear among its packs: a shirt and jeans that are cut off above the knee, laid in softer folds and painted over as plain cloth with stripes. `short` in `PEOPLE` says where the trousers end, and `plain` paints them, for a tracksuit too. The socks take the color of the shirt. `face` moves a face away from the others with MakeHuman's own numbers, such as a wider chin.

**Clothes of several suits** go together: `takes` in `PEOPLE` says which parts of each suit someone wears, and as what, such as a T-shirt below the jacket of another suit. Give a suit that lies close to the skin a place in `NARROW`, so that its hems don't roll up. `tucked` cuts away what a shirt or a coat covers before the simpler shapes are made, or it would come through there. Then look at all three shapes, and from behind too, because skin comes through narrow clothes first there.

**Painted heads.** MakeHuman's faces look like dolls: brows and lashes are flaps cut out of a picture, and hair is a helmet or a pile of strips. So everybody has a face and hair that an image model painted (Nano Banana 3 in Google Gemini, December 31, 2026). To paint another one:

1. Give them a better shape first, with `face` and `hair` in `PEOPLE`. Look at the hair of all packs. Long hair needs a smooth shape. Short hair may be made of strips, with `shell=True`, which lays one skin over them. `fringe` keeps hair out of the eyes, and `slim` brings hair that stands off like a hat closer to the head. Without `hair`, it is painted on the skin, for whoever has it cropped.
2. `python guide.py karin` draws four views on one square: front, back, left and right. A second picture shows where the hair is.
3. Have the first one painted over. Ask for the character sheet of a made-up person in a game about a town, who resembles nobody: the same person in all four views, every head at the same place and size, even light without shadows, and no jewelry. If no picture comes, ask again. If only one profile fails, mirror the other one. Never upload a photo of anybody.
4. Put the heads back where the guide has them, because no painter keeps to the lines: `python match.py karin-guide.png painted.png faces/karin.webp check.png`, with `karin-hair.png` beside the guide. It needs `pip install mediapipe matplotlib opencv-python-headless`, on Linux also `apt-get install libegl1 libgles2`, and [MediaPipe's model for faces](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task), with its path in `FACE_MARKS`. It moves each head by its outline, then eyes, nose and mouth in front, and nose, lips, chin and ear from the side. The last picture shows both on top of each other, and which parts count as hair.
5. Set `hairs` close to the painted color, because the hairline is painted on the skin, which isn't tinted.
6. Make and pack them as above. Whoever has a picture in `faces/` gets no flaps for brows and lashes.
7. Look at all three shapes, from every side. What is wrong in the simpler ones is easy to miss.

Lessons:

- Finding the spots by optical flow bent the mouth and made the eyes squint. So did moving each hairline to the one in the guide, which cut the picture. Hair is laid to where it was painted instead: `shell` ends there.
- Hair takes its color from the direction it lies in, not from the way each strip faces, or every strip shows as a block.
- A thinner shape folds over itself in a few spots, beside an eye or behind an ear, and no light gets there, so a black triangle is baked into the sheet. `unfold` turns those edges.
- Left alone, the second shape has about 100 triangles for a face, and the mouth breaks open. On a phone that is the shape of most passers. So `thin` lets a head keep more of them, and the clothes make do with fewer.
- Skin comes through simpler hair as bright dots. `sunk` lets it go in below the hair, but not close to the hairline, where it would leave a dark gap.

**The steps** are from [recordings of 30 people](https://doi.org/10.6084/m9.figshare.25592865) that Riglet and others made for research in 2024. They are CC0, which we checked on December 30, 2026, on that page. We keep only the turns of the joints, and nothing in them says who it was.

**The fastest run** (`dash`) is `sprint` from [Booca All Sports](https://github.com/marcohildebrandmh-ops/booca-all-sports), because nobody in those recordings ran as fast as someone who roams. Its movements are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), which we checked on December 30, 2026, in its `LICENSE-DATA`. This one is partly a recording from the [CMU motion capture database](http://mocap.cs.cmu.edu), which is free for any project but not to be sold as data, and partly rebuilt. So keep both credits, which are in `eigene-seite/seite/quellen.html`. Of its 1,928 movements 1,743 are only rebuilt, and its own `FLAGGED.md` doubts 838, so look at another one before you take it.

**Nobody here is a real person.** Don't model one after a photo, and don't let a painter do it either.
