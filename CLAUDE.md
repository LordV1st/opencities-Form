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
2. **Prepare.** `site/scripts/prepare.mjs` turns every place in `places/`, here only Oelde, into `site/public/places/`: it puts contributed buildings in, cuts the map into squares and writes the lists of places. It also bundles the viewer as `site/public/opencities.js` and `site/public/viewer/`. `npm run dev` and `npm run build` do this first, or run `npm run prepare-data -w site`. `node site/scripts/prepare.mjs de/oelde` prepares the place without the lists, which is enough for `eigene-seite/` but not for opencities.dev. Git ignores the result, so never edit it.
3. **Show.** `mountCity` in `engine/view.ts` loads the squares, and `build.ts` and `shaders.ts` draw them. "Speed" in `BUILDING.md` explains the order.

Keep in mind:

- **The viewer's own code cuts the map.** `prepare.mjs` bundles a few engine files, such as `squares.ts` and `data.ts`, and runs them in Node. After changing one, prepare again. Any engine file that the builder, the checks, the tests or `prepare.mjs` import must load without a browser.
- **Some contributed files need a command.** Step 2 adds `buildings/` and `businesses/` by itself. `bridges/` and `models/` are part of `scene.json`: `npm run landmark` puts a model there, and `npm run new` reads both folders again after an edit by hand. Places with `apart` in `place.json`, such as Oelde, are the exception: their models aren't in `scene.json`, and step 2 adds them and `extras/`. See "Add a sign, a bench or a fence" in `AGENTS.md`.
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
- **It holds only Oelde.** The other places, `examples/`, and the scripts in `site/scripts/` that only drew or checked them were taken out. `AGENTS.md` and `BUILDING.md` come from the original and still name them, such as `places/gb/london` or `warsaw-rails.mjs`: look those up in the original. Where a command there names another place, use `de/oelde`. Add no other place here. Work on one belongs in the original.
- **The viewer and the builder are whole,** with `packages/opencities/src/builder/cities/` for every place, so that a change from the original still fits. Tests use Oelde, and the few shapes that Oelde lacks are in `packages/opencities/tests/shapes/`.
- **Take an improvement from the original by its commit or patch,** limited to the paths you need, such as `git diff A B -- packages/opencities/src | git apply --3way`. Merging its whole `main` would bring the places back. If a test from there reads a place that isn't here, move it to Oelde or add a small file to `tests/shapes/`.
- The test page at `/shared-map` shows Philadelphia and Camden, so it is empty here.
- Whoever changes the shape of a building, an animal or another model compares it with the version before, with `npm run compare`. It also says when a piece hangs in the air, and `npm run floating -- places/de/oelde` looks through the whole place. `site/scripts/compare/README.md` explains both.

### Oelde's own website

`eigene-seite/` is a second site, in German and for Cloudflare Pages, and most work in this fork is about it. Read the parts of its `README.md` that fit your task before you change anything there. „Was wo steht“ lists the files, and „Ein neues Thema“ and „Kleine Änderungen“ are the ways for the most common changes.

- `seite/` is the page, in plain JavaScript. `karte.js` starts the viewer with `mountCity`, and each theme is a file in `seite/themen/`. It uses the engine and the prepared map, but none of the pages and components in `site/`.
- `live/` is the small server for live data and letters. The browser never asks another site for anything, because the privacy page promises that. A new source goes there.

```sh
node eigene-seite/schnell.mjs                     # every quick check, before a push. npm test leaves out the tests in this folder
node --test eigene-seite/suche.test.mjs           # one file of them
node eigene-seite/kacheln.mjs                     # once: fetch the ground photos and old maps, which are too large for git
node site/scripts/prepare.mjs de/oelde            # once, and after a change to the map or the engine files that cut it. No other place is needed
node eigene-seite/bauen.mjs --ordner --ohne=a2    # build a draft, without the live data of the motorway A2. It needs no betreiber.json
node eigene-seite/zeigen.mjs                      # show it at http://localhost:4100 until you stop it
node eigene-seite/bauplan.mjs seit origin/main    # which commands for the map's data have to run again after a change, and in which order. BAUPLAN.md there explains it
node eigene-seite/pruefen.mjs strom               # one check of the built page in a browser. It starts its own server. The top of the file lists all
```

- GitHub runs `schnell.mjs` after a push to `claude/**` that changes code or Oelde's map. The long checks in a browser follow only after a merge, or with `[browser]` in the last commit's message. They leave out `gehen` and `foto`, so run those yourself after a change to walking or the photo mode. See „Automatisch prüfen“ in the README. Nothing on GitHub publishes the page.
- Merge another branch of Oelde with `node eigene-seite/mischen.mjs origin/<branch>`. It leaves fewer conflicts than `git merge`, and runs `schnell.mjs` itself if none are left.

## In a cloud container

Chromium is installed already, in `/opt/pw-browsers`. If a script still asks for another version, don't download it. Make a folder of links to the ones there, named as the error message asks, and set `PLAYWRIGHT_BROWSERS_PATH` to that folder. Without a graphics card, pictures are slow and the numbers from `npm run speed` say nothing about real devices.
