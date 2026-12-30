# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

This file adds what `AGENTS.md`, loaded above, leaves out.

## Run one test, and check types

```sh
node --test packages/opencities/tests/grid.test.mjs    # one file
node --test --test-name-pattern="date line" packages/opencities/tests/grid.test.mjs    # by name. The pattern goes before the file
npm test -w opencities           # one workspace. Also opencities-live, and site, the slowest
npm run typecheck -w site        # npm test doesn't check types. This covers the viewer too, and needs no build
npm start -w site                # show the last build again, without preparing every place first
```

- There is no linter or formatter. GitHub also runs the build and the site's type check.
- The tests and `npm run check` load the viewer's `.ts` files straight into Node, which only strips the types. So write no `enum`, `namespace` or parameter properties, and end every import with the file's extension. It needs Node 22.18 or later.

## How a place gets onto the screen

1. **Build.** `packages/opencities/src/builder` runs in Node, reads open data and writes `places/<country>/<place>/`, which is in git. Downloads stay in `.cache/`.
2. **Prepare.** `site/scripts/prepare.mjs` turns every place into `site/public/places/`: it puts contributed buildings in, cuts the map into squares and writes the lists of places. It also bundles the viewer as `site/public/opencities.js` and `site/public/viewer/`. `npm run dev` and `npm run build` do this first, or run `npm run prepare-data -w site`. Git ignores the result, so never edit it.
3. **Show.** `mountCity` in `engine/view.ts` loads the squares, and `build.ts` and `shaders.ts` draw them. "Speed" in `BUILDING.md` explains the order.

Keep in mind:

- **The viewer's own code cuts the map.** `prepare.mjs` bundles a few engine files, such as `squares.ts` and `data.ts`, and runs them in Node. After changing one, prepare again. Any engine file that the builder, the checks, the tests or `prepare.mjs` import must load without a browser.
- **Some contributed files need a command.** Step 2 adds `buildings/` and `businesses/` by itself. `bridges/` and `models/` are part of `scene.json`: `npm run landmark` puts a model there, and `npm run new` reads both folders again after an edit by hand. It refuses places without `built` in `place.json`, such as Chicago, so run `npm run landmark` again there.
- **The viewer has two users.** The site imports its TypeScript through `exports` in `packages/opencities/package.json`. Other people's sites load `opencities.js`, so what `engine/index.ts` exports is a public interface.
- **What the first view doesn't need comes in through `import()`,** such as `near.ts`, `buses.ts` and `explore/index.ts`. A plain import would add it to everyone's first visit.
- **`world.ts` isn't the city viewer.** It draws only the test page at `/shared-map`. On the site, `beside.ts` draws the neighboring maps, and `regions.ts` opens the next one when someone roams into it.

Units differ, and mixing them up puts things in the wrong spot:

| Where | Unit |
| --- | --- |
| Outlines and roads in `scene.json` and the squares | Half meters east and north of the place's center |
| Contributed `buildings/`, `bridges/` and `businesses/` | Latitude and longitude, heights in meters |
| The three.js scene | Meters: x east, y up, z **south** |
| Anything else, such as ground heights, models and buses | Often decimeters. The comment on its type in `engine/` says which |

`flatten` in `engine/data.ts` goes from latitude and longitude to half meters. Heights don't all start at the same level. In `buildings/`, `base` and `top` count from the average ground around the building, and a bridge's `deck` from the water. Ground heights count from the map's own zero. To turn those into meters above the sea, use `zeroOf` in `engine/sea.mjs`, as "Keep every place ready for the shared map" in `BUILDING.md` explains.

## This fork

- It is a fork of `william-wei-zhu/opencities`, and its `main` differs from the original's. Start a contribution to the original from the original's `main`, and leave this file out of it.
- Oelde's own website, in German and for Cloudflare Pages, is the folder `eigene-seite/`. If it is missing, you are on `main` or an older branch. Ask which branch is current before you change anything about Oelde, and follow `eigene-seite/README.md` there. `npm test` leaves its tests out, and `node eigene-seite/schnell.mjs` runs them with everything else that is quick. GitHub does that too after a push, and then uses the page in a browser: see „Automatisch prüfen“ there.
- Merge another branch of Oelde with `node eigene-seite/mischen.mjs origin/<branch>`. It leaves fewer conflicts than `git merge`.
- Whoever changes the shape of a building, an animal or another model compares it with the version before, with `npm run compare`. It also says when a piece hangs in the air, and `npm run floating -- places/de/oelde` looks through the whole place. `site/scripts/compare/README.md` explains both.
- The newest of those branches keep Oelde in parts, with `apart` in its `place.json`. Its models aren't in `scene.json` there, and step 2 adds them. "Add a sign, a bench or a fence" in that branch's `AGENTS.md` explains it.

## In a cloud container

The scripts that take pictures or measure speed may ask for a browser version that isn't installed. Don't download it. Make a folder of links to the ones in `/opt/pw-browsers`, named as the error message asks, and set `PLAYWRIGHT_BROWSERS_PATH` to that folder. Without a graphics card, pictures are slow and the numbers from `npm run speed` say nothing about real devices.
