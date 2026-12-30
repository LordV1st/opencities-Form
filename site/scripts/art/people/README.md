# How the people are made

The people in `packages/opencities/src/engine/people/`, and whoever roams Oelde's own page in `eigene-seite/figur/`, are grown and dressed with [MakeHuman](https://static.makehumancommunity.org), in Blender, never while someone looks at the map. You only need this folder to change them.

1. **Set up Python 3.13:** `pip install bpy numpy pillow`. That is all of Blender, so nothing has to be installed on the computer, and it needs no graphics card.
2. **Get MPFB,** MakeHuman's plugin for Blender, from [its repository](https://github.com/makehumancommunity/mpfb2) and install it. It is a Blender extension: `bpy.ops.extensions.package_install_files(repo='user_default', filepath='mpfb.zip', enable_on_install=True, overwrite=True)`. Set `BLENDER_USER_RESOURCES` to a folder of its own first, and keep it set for step 4.
3. **Get what people wear:** the packs [makehuman_system_assets](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), [hair01](https://files.makehumancommunity.org/asset_packs/hair01/hair01_cc0.zip) and [hats01](https://files.makehumancommunity.org/asset_packs/hats01/hats01_cc0.zip). Unpack them into `extensions/.user/user_default/mpfb/data/` in that folder.
4. **Make them:** `python people.py`, or `python people.py loader mate` for some. Each takes two to four minutes, most of it for the cloth. Several run next to each other if you start them with different names.
5. **Pack them:** `node write.mjs`, and `node figure.mjs` for `you`, the one who roams. Don't replace one of their bones or clips alone: they fit only each other.

`PEOPLE` names another folder than `/tmp/people-made`.

| File | What it does |
| --- | --- |
| `people.py` | Grows each person from the numbers in `PEOPLE`, dresses them, cuts away what clothes hide, lays skin and clothes on one picture with the light in their folds, and makes three shapes, from 6,400 triangles to 340 |
| `drape.py` | Lets the coat and the trousers fall over the body, and works out the light in their folds. `CLOTH` says how stiff each is |
| `mesh.py` | The joints, and how a mesh of Blender is read, for both. Also what keeps a coat whole below an arm that someone lifts |
| `made.mjs` | Reads what `people.py` made, for the two scripts that pack it |
| `figure.mjs` | Packs `you` as the glTF files that `explore/avatar.ts` reads: the figure for computers and for phones, and how it stands, walks, runs and jumps. Its bones have the names that every avatar has, so gear and rides fit it |
| `moves.mjs` | How it runs and jumps, as angles of hips, knees, ankles and arms over time. Standing and walking come from `people-pose.ts`, as for the others |
| `write.mjs` | Packs shapes and pictures into files the viewer can import, with the most detailed shapes in a file of their own, and the pictures in a size for computers and one for phones |

**What may go in.** MakeHuman's program is under the AGPL and MPFB under the GPL, but neither is part of this repository. Everything that ends up in the files comes from their shapes, skins, hair and clothes, which are [CC0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md), and MakeHuman claims nothing on what its programs put out. We checked that on December 28, 2026, in the list of licenses inside each pack, and for hair01 on December 29. Some of its files still name the AGPL at the top, such as `culturalibre_hair_02`, which MakeHuman's own team made. The list says CC0, and [the project says](https://static.makehumancommunity.org/oldsite/faq/what_changed_regarding_the_license_in_2020.html) that all its assets have been CC0 since 2020 and that such lines are left over. Other packs on that site have other licenses, so read the list first. `people.py` leaves out logos: MakeHuman's own on a sweater, and shoes that look like a brand's.

**Nobody here is a real person.** Don't model one after a photo.
