# How the people are made

The people in `packages/opencities/src/engine/people/` are grown and dressed with [MakeHuman](https://static.makehumancommunity.org), in Blender, never while someone looks at the map. You only need this folder to change them.

1. **Set up Python 3.13:** `pip install bpy numpy pillow`. That is all of Blender, so nothing has to be installed on the computer, and it needs no graphics card.
2. **Get MPFB,** MakeHuman's plugin for Blender, from [its repository](https://github.com/makehumancommunity/mpfb2) and install it. It is a Blender extension: `bpy.ops.extensions.package_install_files(repo='user_default', filepath='mpfb.zip', enable_on_install=True, overwrite=True)`. Set `BLENDER_USER_RESOURCES` to a folder of its own first, and keep it set for step 4.
3. **Get what people wear:** the packs [makehuman_system_assets](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip) and [hats01](https://files.makehumancommunity.org/asset_packs/hats01/hats01_cc0.zip). Unpack both into `extensions/.user/user_default/mpfb/data/` in that folder.
4. **Make them:** `python people.py`, or `python people.py loader mate` for some. Each takes about a minute.
5. **Pack them:** `node write.mjs`.

`PEOPLE` names another folder than `/tmp/people-made`.

| File | What it does |
| --- | --- |
| `people.py` | Grows each person from the numbers in `PEOPLE`, dresses them, cuts away what clothes hide, lays skin and clothes on one picture with the light in their folds, and makes three shapes, from 6,400 triangles to 340 |
| `write.mjs` | Packs shapes and pictures into files the viewer can import, with the most detailed shapes in a file of their own, and the pictures in a size for computers and one for phones |

**What may go in.** MakeHuman's program is under the AGPL and MPFB under the GPL, but neither is part of this repository. Everything that ends up in the files comes from their shapes, skins, hair and clothes, which are [CC0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md), and MakeHuman claims nothing on what its programs put out. We checked that on December 28, 2026, in the list of licenses inside each pack. Other packs on that site have other licenses, so read the list first. `people.py` leaves out logos: MakeHuman's own on a sweater, and shoes that look like a brand's.

**Nobody here is a real person.** Don't model one after a photo.
