# How the trees are made

The trees in `packages/opencities/src/engine/trees/` are grown and photographed in Blender, never while someone looks at the map. Only the twigs of trees without leaves grow there, from the branches that `wood.py` writes down. You only need this folder to change them.

1. **Get what is scanned** from [ambientCG](https://ambientcg.com) (CC0): LeafSet001, 004, 009, 010, 014, 016 and 024 as 1K PNG, and Bark001 as 1K JPG. Unpack each into its own folder, such as `/tmp/trees-made/leaves/LeafSet016/`.
2. **Set up Python:** `pip install bpy numpy scipy pillow OpenEXR`. That is all of Blender, so nothing has to be installed on the computer, and it needs no graphics card.
3. **Make each tree:** `python shoot.py oak`, then `python close.py oak`. The names are oak, lime, maple, young, beech, birch, alder, poplar, spruce and pine. One takes one to two and a half minutes.
4. **Put them together:** `python pack.py`, then `node write.mjs`. There are three sheets: `broadleaf` for ordinary places, `conifers` for places full of them, and `woods` with the trees that only a wood needs, for places whose `trees.bin` names them (see `npm run woods`). `python pack.py woods` packs one alone. `write.mjs` also needs ARM's `astcenc`, for the sheets that stay packed on a phone's graphics chip. See "Pictures that stay packed" in `BUILDING.md`. `node write.mjs astc` makes only those.

`TREES` names another folder than `/tmp/trees-made`.

| File | What it does |
| --- | --- |
| `grow.py` | Grows a tree from a few numbers: how wide, how lumpy, which leaves. `ART` lists them all |
| `shoot.py` | Takes its picture from 64 sides, with the color and the light of every leaf kept apart |
| `close.py` | Makes the version for up close: boughs on flat cards, trunk and branches, and a grid of the light in the crown |
| `pack.py` | Lays everything on sheets, in a size for computers and one for phones |
| `write.mjs` | Packs the sheets into files the viewer can import |
| `wood.py` | Writes down all branches of the trees that lose their leaves, for a day in winter. It needs only numpy and scipy, so it also runs without Blender and without the other steps. Run it again after a change to `grow.py` |

After a change, look at one tree just before and after it turns from a picture into cards. Both must be equally bright. `.79` in `pack.py` sets that.
