# How the animals of the map are made

The animals in `packages/opencities/src/engine/fauna/` are light versions of those in `eigene-seite/rundum/`, which people can turn on Oelde's own page. Each of those has a script in `site/scripts/blender/` and its source and license in `eigene-seite/tiere.json`. You only need this folder to change what lives on the map.

1. **Set up Python 3.13:** `pip install numpy scipy scikit-image xatlas meshoptimizer pillow`. It needs no graphics card.
2. **Take the animals apart:** `node site/scripts/art/fauna/parts.mjs`. It writes their triangles and pictures to `.cache/fauna/`.
3. **Make the light ones:** `python site/scripts/art/fauna/fauna.py`, about 20 seconds. With names, such as `fauna.py reh igel`, it makes only those, in `.cache/fauna/try/`, where you can look at their picture. All animals share one, so only a run with all of them can be packed.
4. **Pack them:** `node site/scripts/art/fauna/write.mjs`.

`kinds.py` says for each animal how many triangles it gets, where its joints are, which part each of them holds, and how large its wings are when they are open.

**To add an animal,** put it into `kinds.py`, say how it lives in `LIVES` in `engine/fauna-life.ts`, and say where it could live in `packages/opencities/src/builder/fauna.mjs`. Then run `npm run fauna -- places/de/oelde`. The tests in `packages/opencities/tests/fauna.test.mjs` let every kind live for a while and look for jumps.
