# What we learned building Oelde

## Heights, roofs and trees

- **North Rhine-Westphalia shares its whole 3D model (LoD2), roof by roof.** `builder/nrw.mjs` reads one file for each square kilometer, and the color of every roof comes from the state's aerial photo. In Oelde, 20,633 of 21,240 buildings have a recorded height, and about 20,000 have their real roof. Another town in the state only needs a file of its own in `builder/cities/`, like Oelde's. The state's server resets connections from many data centers, so run this from a computer at home.
  - **Draw a mixed roof slope by slope.** One in six houses there has a roof of several shapes (types 4000, 5000 and 9999), such as a house with a cross gable. `facesOf` turns each slope into a section of its own with `roof:shape` `skillion`, which stands exactly as measured. Each roof takes 14 at most, and `joinFlat` first joins the triangles that a survey cuts a slope into. A plain gable or hip needs the same when its ridge is off the middle or its gutters differ, which was true of one in three. Drawn as an even roof over an uneven house, it looks folded, so `isPlain` decides.
  - **A computer fitted these roofs, so look for odd ones.** It put one steep roof of 30 m over Oelde's hospital, whose blocks are flat, and a few slopes reach far below the ground. `readHouses` draws a wide, tall building flat unless it is a church, and leaves out slopes that are buried.
  - **Take a roof's color from its sunny side, and its brightness from all of it.** The photo is from March, when half of each roof lies in blue shade. `roofColor` picks a calm shade of clay, brown or gray, in small steps, so neighbors differ as they do in the photo. A flat roof over 120 m² gets no color, and shows the photo itself. Most of Oelde turned out gray, where typical tiles had made it red.
  - **Compare the ground that the new shapes cover with the old outlines.** At first 1,200 of Oelde's buildings had lost a tenth of their area or more: small houses in a long row fell through the samples, and the survey has no new wings. `addRoofs` now samples every 4 m and closes a gap up to the lowest gutter.
  - **Heights count from the lowest ground beside a building.** In a flat town that is within 10 cm of the average for half of the buildings, but a mill beside a stream read 1 m too high.
  - **Compare landmarks shaped from photos.** Most agreed within 1 m, but a gatehouse was 1.6 m too low, a glass house 2.4 m, and St. Johannes had a red roof that is really gray.
  - **[EUBUCCO](https://doi.org/10.5281/zenodo.7225259) is no substitute here.** Its v0.1 has the state's walls only up to the gutter, and the heights of v0.2 are estimates, marked `estimated` in `height_source`. The heights in the vector tiles of basemap.de, always a multiple of 3 m, are typical values too.
  - **Its laser scan holds every tree, though nothing in it is marked as one.** `builder/nrw-trees.mjs` looks for spots where a pulse came back several times, which twigs do and roofs don't, and takes each highest point as a treetop. Oelde's map has about 434,000 trees from 3 m up, where OpenStreetMap had 1,297.
    - **Ask a second survey.** To the laser, a wire frame over a field looked like 800 trees. The state's height model from summer photos (nDOM50) has nothing there, so `isTree` wants both to agree. Of the treetops in town, 96% did.
    - **Pylons and masts pass both.** `withoutMasts` drops anything over 25 m with nothing half as tall around it. Around Oelde that was 116 of them, and 57 stood at a pylon, mast or power line on the map.
    - **Beside a railway, believe the railway.** The scan had 159 more trees within 6.8 m of a track, about 12 m tall: masts and wires. The railway [keeps that strip free](https://www.bundestag.de/resource/blob/838950/WD-5-020-21-pdf.pdf), so `site/scripts/art/oelde-line-ground.mjs` leaves them out.
    - **Leave out what nobody can see.** `builder/standing.mjs` skips a small tree inside the crown drawn for a taller one, and then moves all of them apart by their height until 90,000 are left. A wood thins evenly, and gardens, avenues and hedges keep their trees. Leaving trees out by chance made holes in the woods.
    - **Read it at home.** Both surveys together are 17 GB for Oelde, and the state's server refuses many data centers. It took under 10 minutes there, and only the small `.cache/nrw-trees-1-*.bin` files are needed afterwards. Another town in the state gets its trees with the same `trees` line in its file in `builder/cities/`.
    - **The state knows what grows in the woods.** See "Kinds of trees in the woods" in `BUILDING.md`. The scripts that change `trees.bin` keep the kinds, but `npm run new` doesn't, so run `npm run woods -- places/de/oelde` after it.
  - **Mapterhorn has the state's laser scan of the ground,** and `mapterhornGround` in `builder/portugal.mjs` reads it for any region.
  - **Download the map from [OpenStreetMap France](https://download.openstreetmap.fr/extracts/)** when Geofabrik can't be reached. A town near the edge of two files needs both, cut to its box and merged with `osmium`, with only the newest version of each object kept.

## Making the map larger

The map began as a square of 6 km around the market square, and the villages of Lette and Sünninghausen lay just past its edge. By then many buildings, bridges, trees and heights had been worked on by hand, and `npm run new` would have lost some of that. So only the rim is new:

1. **Build the wider place in another worktree,** with the same center, `--reach 9000`, and `draws` in its `place.json`. Copy this place's `scene.json` there first: its `low` keeps the map's zero, or every height would move.
2. **Attach the rim:** `node site/scripts/art/oelde-rim.mjs ../wide/places/de/oelde photos`. It keeps every building, road, tree and height inside the old square as it is, and adds what lies outside. Roads are cut at the edge and go on from the same point.
3. **Run the commands for the rest,** in this order: `road-facts`, `ground --from`, `water`, `fields`, `turbines`, `buses`, `paving`, `things`, `trails`, `charging`, `traffic`, `woods`, `solar`. All of them make their file again, and inside the old square it comes out the same.

- **Look at the difference afterwards.** Compare each file with the one from before inside the old square. That showed a zero that had moved by 6 m, and nature reserves that the smaller map file had dropped, because OpenStreetMap stores them as boundaries.
- **Look at the rim from close by, too.** The state's 3D buildings had come in a newer form that gives each ring its own id, and the builder skipped 500 farms until it could read it. And 2,300 roofs were nearly black, because the photos kept from the smaller map were empty past its edge.
- **Read the 3D mesh for the rim too.** Its tiles come from the same server that refuses data centers, so they were fetched at home: 875 of them, chosen by which houses stand on them. 1,664 of the 2,280 houses got the color of their own walls, and the rest that of a house like them close by. The same reading of 2,620 walls inside the old square gave the same colors as before, which showed that it could be trusted.
- **Two flights meet at Lette and Sünninghausen.** East of 442 km in the state's grid the mesh is from another day with other light, so each side has its own correction.
- **The land around comes from a satellite:** `node site/scripts/art/oelde-umland.mjs`. The photo is from the same month as the state's, so the edge of the map hardly shows. Run it again after `npm run new`, which leaves this land out, and after the map's edge or its lowest ground changes.
- **`oelde-rim.mjs` runs once.** It refuses a map that is already wide.

## Ground, photos and trees

- **Paint the roads into a photo of a wide map.** Oelde's widest photo has 3.5 m to a pixel, so lanes vanished between the fields, and trees and their shadows hid the streets in town. `roads: true` in `PHOTOS` lets `paintRoads` draw the map's own roads over the photo at three quarters of their strength. Footways and farm tracks aren't in `scene.json`, so for North Rhine-Westphalia they come from the state's land register, as areas with their real width. Check one crossing up close: the photo, the map and the register agreed within a pixel.
- **Some photos can only be fetched from home.** North Rhine-Westphalia's servers (`*.nrw.de`) refuse many data centers, so run `npm run new` there on a computer at home. The state flies in March, when the trees are bare. Fields and streets look right, but woods are brown from above, and the infrared photo can't show where trees stand.
- **A country town needs sharper photos far from its middle.** Oelde's castle stands 4 km from the market square. `fine: true` in `PHOTOS` doubles the photos of a place, and `--mid` puts one of them on the castle.

## A barn that the map doesn't have

`site/scripts/art/oelde-stall.mjs` draws a new barn beside Bergelerweg, with its silos, chimneys, store and fence.

- **Measure from above, and read the walls from a photo.** The state's 3D mesh gave the roof, chimneys and silos. Eleven corners of them were then enough to work out where one phone photo was taken, to within 4 pixels. After that, any spot in the photo on a known wall has a place and a height, so doors, windows and posts needed no guessing.
- **Compare the drawing with the photo before it goes on the map.** Drawn from the same spot, it showed at once that a gate was missing, that the window frames were too thick, and that the fence posts stood half a gap too far along.
- **The map's ground can lack a rise that the photo shows.** The meadow hides the lowest meter of this barn in the photo, and on the map it doesn't. So the walls, doors and posts go on down to the map's ground, and that part is estimated.
- **Leave names off.** The maker's name on the silos is a blank band, and nothing says who runs the barn.
- **Draw the path under wide eaves.** The aerial photo shows the roof there, so without it a red strip lay on the ground beside the wall.
- **Keep a light model whole on phones.** Thinned out, its narrow grooves tore open and the wires were gone, and all of it has only 28,000 triangles.

## How many cars drive where

- **The state counts are open, but only by browser.** The servers of the state didn't answer our cloud computer. The streets lie on opengeodata.nrw.de, and the hours for each kind of vehicle in the tables on opendata.strassen.nrw.de, in a folder for each year.
- **Reports for development plans are the best source for town streets.** Search the town's plans for "DTV". One of them left the trucks out of the hours, so add the hours up and compare the sum with the number for the day.
- **A count holds between two junctions, not for a whole street.** The L 793 carries 11,400 vehicles a day in the south of the town, and 6,500 in the north of the map.
- **The counts reach beyond the map.** `npm run traffic` names those that lie on no street here, and leaves them out.
- **Nordring, Am Bahnhof and Weitkampweg were counted too,** but they are narrower than 9 m on the map, so no cars drive there.

## The finer ground

- **The order of all scripts that touch the ground:** `oelde-line-ground.mjs`, `oelde-park-ground.mjs`, `npm run water`, `npm run relief`, and then `oelde-park.mjs`, `oelde-stall.mjs`, `npm run solar`, `oelde-weitkampweg.mjs` and `oelde-wegweiser.mjs`. After merging a branch that changed the ground in `scene.json` or `water.json`, `npm run check` says whether `relief.json` still fits. The models themselves go on the map when the site is built, so a merge that leaves the ground alone needs none of these.
- **What it shows:** the ramps over the A2 and its cuttings, earth walls beside the roads, and the quarry. The fields around the town are nearly flat, so little changes there.
- **The largest differences that are left** are underpasses, where the scan sees the bridge, and slopes steeper than the 2 m between two heights.

## The railway

- **Run four scripts in this order,** and again after `npm run new`: `oelde-line-ground.mjs`, `npm run road-facts -- places/de/oelde --extract .cache/oelde/oelde.osm.pbf`, `oelde.mjs bahnhof`, `oelde-rails.mjs`, all in `site/scripts/art/` and with `NODE_USE_ENV_PROXY=1` behind a proxy. They can run again and again, because each starts from the survey. The last one also needs `.cache/munster.osm.pbf` and `.cache/detmold.osm.pbf` from [openstreetmap.fr](https://download.openstreetmap.fr/extracts/europe/germany/nordrhein_westfalen/), for the tracks beyond the old square.
- **The city's 16 m ground hides an underpass.** The state's heights, one a meter, show every street under the line, except where the plate itself is in the survey, as at Grüner Weg and Werner-Habig-Straße. `oelde-line-under.mjs` finds how far each one is open and fills those gaps from the street on both sides. The ground stays low for two meters behind each wall, or its corners would come through.
- **Mapterhorn's level 16 has the 1 m survey,** also from where the state's own server refuses connections.
- **OpenStreetMap has no level crossing with barriers on this line in Oelde.** Trains go through at up to 200 km/h, and all streets pass under or over.
- **A shelter tagged `building=yes` is drawn as a house.** A file in `buildings/` with posts and glass replaces it.
- **The site counts a building's height from the average ground under the sections without a `base`.** The station stands at the foot of the bank, so only one small strip at its lowest corner has none.
- **A train up close is worth its own shapes.** `oelde-wagons.mjs` draws both trains from the makers' side drawings, and the plain cars stay for the view from afar. A detailed RE 6 has 29,000 triangles in 24 draw calls, so only trains within 420 meters use it.
- **Look into each way under the line, from its street.** The survey is bumpy along the walls, so the ground came up through the drawn street in eight of them. Their height now follows the middle of the street, evened out along the way.
- **The end of a bridge is rarely square to the street.** Measured right at its corner, four bridges came out up to 17 m too short, so their walls were missing and the bank beside the track lay over the sidewalk. `spanOf` in `oelde-rails.mjs` now also measures farther in. Near a bridge the viewer's own banks stop, and the script draws the bank behind each wall.
- **Look into the open doors.** A picture through the open door shows the closed ones behind it, and there a strip was missing that no test had noticed.
- **The regional trains are in another file than the buses:** gtfs.de's `rv_free`, not `nv_free`.
- **Beyond the old square the tracks lie on the ground, and the ground stays as it is.** The larger map had no railway in its new part, but the main line ended in a field, and trains of RB 67 pass 1.5 km from Lette. `oelde-line-land.mjs` adds these lines up to 9.4 km from the center. The ground there has a height only every 16 m, and streams and finer ground are made for just these heights. So the rails follow the survey, but stay at least 0.45 m above what the map draws. No street goes under them there.
- **Level crossings come from the map, with their barriers.** They always stand open, because nothing in the viewer closes them for a train yet. Where a street crosses two tracks as two crossings, the crosses stand only on the outer sides.
- **Draw a thing that stands in many spots once.** With both its towers in every row of masts, and a post for every crossing, the lines in the land around made `rails.json` 40% larger. Now there is one tower and one post, and only the cables between two towers differ. Kilometer signs are left out there, because every new word makes the picture with all signs larger on every phone.

## The Bewegungspark

- **Run two scripts in this order,** and again after `npm run new`: `oelde-park-ground.mjs` after `oelde-line-ground.mjs`, and then `oelde-park.mjs`. Both can run again, and `oelde-park.mjs parkour` draws only one part. Whoever changes the ground nearby runs the second one again, because its floors follow the ground.
- **A photo without a position can still be placed.** Phones often strip the GPS data when a photo is shared. Eight to twelve corners that show both in the photo and in the 10 cm aerial photo are enough to work out where the camera stood, within about 30 cm. Heights can then be read from the photo.
- **The state's ground model can be older than the place.** The one of 2024 leaves the pump track out. The surface model from the aerial photos (bDOM50) is as new as the photos, but it has the trees and stones in it, which have to come out first.
- **Painted lines give heights too.** The surface model is too soft for the waves of the pump track: along some crests it is 20 cm too low, or more. A line whose spot is known from the aerial photo, and which also shows in a photo from the ground, has only one height that fits both. With more than 500 m of lines that made the banks sharp. Where a bank throws a shadow, the edge of the shadow is its crest, and gives a height the same way. The numbers are in `oelde-pump.json`.
- **Trace only what the sharpest photo shows.** The first lines in the eastern half of the pump track came from an aerial photo with 40 cm to a dot, and some were a meter off. With 10 cm to a dot they are right to about 5 cm.
- **Thin things on top of others need a picture, not a plain color.** Plain surfaces lose corners when the model is packed, and a line 1 cm above the asphalt then sinks into it in places. A surface with a picture keeps every corner.
- **Paint on a wavy surface must share its triangles.** The lines lie a centimeter above the asphalt, so any corner that is taken away on its own lets them sink in or tear. Lines and asphalt are cut on the same grid, and phones get their own drawing on a grid twice as wide (`phone` in `putOnMap`), not a thinned-out copy.
- **Keep the ground under a floor of its own.** The map stores heights in whole decimeters, two meters apart, so it comes up through anything laid on it by hand. `oelde-park-ground.mjs` lowers the corners around each floor just enough.
- **Compare before the whole city is drawn.** A page with only the new model, seen from the photo's viewpoint and put above the photo, takes 20 seconds without a graphics card. The whole map takes some minutes.
- **Paint broken stone softly.** Veins and cracks that look right on a flat picture look like marble on a block. Soft patches, a little grain and a third color for rust look like the real sandstone.
- **Let the lawn rise to the paving.** With the ground lowered, paving ends in an upright edge of up to 25 cm, which looks dark from the street. `bank` in `oelde-park-kit.mjs` lays a strip of lawn up to it.
- **Birches have the usual crowns here.** The `slender` shape has no leaves up close yet, so it looks like plain lumps beside the leafy trees. The woods have a birch with leaves since then, as one of the two trees of `softwood`.
- **`oelde-park-kit.mjs` has parts for other places too:** fences, benches, bins, signs, logs, steel tubes, tall grass, paving and rough blocks.

## The bridge at Weitkampweg

`site/scripts/art/oelde-weitkampweg.mjs` draws a small bridge, the town sign, telephone poles, a young hedge and two houses from two photos. Run it again after `npm run new` or when the ground changed there, and then `npm run water`.

- **A photo without a position still says where it was taken.** Once the street was known, things seen in both the photo and the state's aerial photo, such as the ends of the railings, gave the camera's spot. After that, a line through any pixel measures a height or a width.
- **Shadows find what is too thin to see from above.** The poles and the town sign don't show in a 10 cm aerial photo, but their shadows do.
- **Give a picture that repeats a frame of its own far edges.** On the shared sheet, the smaller copies of a picture mix in the one beside it, and every seam in the asphalt was a dark dotted line. `framed` in that script takes care of it.
- **Two blocks were wrong without anyone noticing.** A flat building of one storey stood 9 m tall, and a house with a steep roof was a cube. The photos showed both.
- **Look at it as a figure on the street too, and in the size of a phone.** The file for phones had lost the thin bars of the railing, so `packNear` takes `thin` now. And the street that is drawn around people had a gap at each end of the bridge, where the map cuts it in two.
- **Left out on purpose:** a barrier that hung on the railing, people, cars with their plates, and a red sculpture at the end of the street, whose artist has the rights to it.

## Lamps, signs and parking lots

- **Read both districts:** `npm run things -- places/de/oelde --extract .cache/munster.osm.pbf,.cache/detmold.osm.pbf`. The map crosses their border.
- **Not every number of a sign can be drawn.** `252`, no motorcycles, was left out. Add it to `engine/street-signs.ts` first.
- **Many signs are missing.** Volunteers mapped about 250, with "give way" and "stop", and the rules for roundabouts and zebra crossings add about 100. So the map can't tell anyone which speed or right of way holds on a street.
- **Finding the spot of a sign from one photo:** the signpost at the exit of the A2 isn't in the aerial photo of March 2026. The lines on the road and the marker post beside it are in both photos, and lead to its spot. The blue boards are 60 cm wide by the rules, which gives the scale. Two exits have boards with the same words, so compare the lines on the road first: only the northern one ends at a T junction.
- **Letters of road signs** are in `site/scripts/art/road-letters.mjs`, drawn for this project. It has only the letters that the signpost needs, so add others there.
- **Run `node site/scripts/art/oelde-wegweiser.mjs` again** after the ground was made new. It can run as often as you like.
- **After a new aerial photo,** look at the rows in `parking.json` again. Lots are often repainted. The cars in `parked-cars.json` belong to the photo of March 2026 too: with new tiles, find them again, or old cars stand on the picture of new ones.

## The schools and their yards

- **Run the scripts in this order,** and again after the ground or the trees change: `oelde.mjs` for the buildings, `oelde-schulhoefe.mjs`, `oelde-kita-langstruempfe.mjs`, and then `npm run solar`, because two of the roofs carry panels. The yards stand on the map's ground, so they come after everything that changes it.
- **Draw a building in its own grid.** `oelde-schule-kit.mjs` turns a site until its walls run along x and y, and counts heights above the sea. Walls, windows and yards then share round numbers, and a photo from above, turned the same way, can be read like a plan.
- **Heights are counted from the average ground below a building,** which on a slope buries the lower doors. The kit hides one small post in the wall at the lowest spot, and only that post starts on the ground.
- **Give a yard its own paving.** In the photo of March the asphalt is as pale as the painted lines, so games and pitches disappeared on it. With asphalt or slabs drawn over the whole yard they show, also from far away.
- **Look below the shade of tall walls.** There the photo is dark blue and looks like water between two houses. Paving over it helps here too.
- **A covered way between two houses may belong to neither.** `npm run check` refuses parts more than 15 m from the outline, so each house draws the half beside it.
- **Look into every court.** `wall(p, q)` faces to the right of its direction, so the walls of a court run the other way around than those outside. Drawn the wrong way, its windows lay inside the wall and flickered.
- **Keep more than 3 cm between layers on the ground, and 5 cm under painted lines.** The file for phones rounds heights to 3 cm. Soil 5 mm above the paving sank in, and lines 2 cm above a pitch broke into dashes from far away.
- **Trees on a roof are often its edge.** The laser scan took a white parapet for three trees. `clearTrees` in `oelde-schulhof-kit.mjs` takes them out, and has to run again after the trees are read again.
- **A new house can be on the map before OpenStreetMap has it.** Die Langstrümpfe is a model without a `building`, so a click opens no page yet. Its garden is a model of its own: people then walk through the garden but not through the walls, and a click on the lawn isn't a click on the house. When the map has the house, add its id.
- **`oelde-schulhof-kit.mjs` has parts for other yards:** painted games, sand, climbing towers, nets, slides, swings, seesaws, sails, goals, baskets, tables, bicycle stands, steps and hedges.

## Whole streets after photos

`site/scripts/art/oelde.mjs` draws about 100 houses along the old streets of Oelde and Stromberg, one file for each street. Run it again after anything that changes the ground, and then `npm run solar -- places/de/oelde`.

- **Say how high above the sea a house's own zero lies.** The viewer counts a building's heights from the average ground under everything that stands on it, so steps and garden walls lift the whole house. Two houses stood 1.3 m too high. `zero` and `settle` in `oelde-ground.mjs` put that right.
- **The state's 3D model gives the floor of a house as its lowest ground, which can be a cellar stair.** At Poststraße 6 that was 0.7 m too low. The photo showed it.
- **Stand where the photographer stood.** Once the spot, direction and lens of a photo are worked out from a few corners of the house, a picture of the finished map from there fits beside the photo, and every wrong height or window shows. It also shows if the spot is right: the eye came out 1.5 to 2 m above the street almost every time.
- **Check in a new aerial photo that a house still stands.** Three houses from photos of 2021 were gone in 2024.

## Kept in parts

- **Oelde's models and small things are not in `scene.json`.** Many branches changed Oelde at the same time, and their merges kept colliding in that one line of 7 MB. Now each spot has its own files in `models/`, `near/` and `extras/`, and `builder/apart.mjs` puts them on the map when the site is built. The finished files are the same to the last byte.
- **After a merge with a conflict in `scene.json`,** take either version whole, with `git checkout --ours` or `--theirs`: the one whose ground, streets or roofs are newer. Then run `npm run apart -- places/de/oelde`, which takes out models that came along. If both changed the ground, streets or roofs, run the commands of one of them again, as before.
- **A plain block stays in `scene.json` under a model.** It is left out while the model is there, and comes back when someone takes the model away.
- **A new model gets its number from its name,** and only the first 26 keep the numbers they had, in `apart` in `place.json`. The number picks the shade of walls, so a new house no longer repaints its neighbors.
- **How a tree looks depends on its number in `trees.bin`.** Taking three trees out of the list repainted three quarters of the town's trees. So `clear` in `extras/` leaves gaps there, and a script that changes the file should put zeros in place of a tree instead of cutting it out.
- **Things that scripts did to `trees.bin` belong in `extras/`,** such as young trees that the laser scan is too old for. `npm run new` and `npm run woods` write that file again, and then nobody has to remember the scripts.

## The sports ground in Lette

`site/scripts/art/oelde-sportpark-lette.mjs` draws the clubhouse and the stand of the Letter Sportpark, and `oelde-sportpark-platz.mjs` the pitch, the tennis courts, the hut and the terrace.

- **Run them in this order,** and again after the ground changes: `oelde.mjs sportpark_vereinsheim sportpark_tribuene`, `oelde-sportpark-platz.mjs`, and then `npm run solar`, because the clubhouse carries 232 modules.
- **Use one grid for the whole site.** Pitch, stand, clubhouse and courts all stand in line, so one grid that follows the pitch turns almost every number into a round one.
- **Measure a mast by its shadow.** The floodlights are too thin for the 3D mesh. Their shadows in the aerial photo, compared with the shadow of a roof whose height is known, gave 15.3 m, and a photo agreed.
- **Lay the modules after the roof is right.** `npm run solar` had put them on the old, simple roof. The register knows how many there are, so count them: the strips in `solar-areas.json` now give exactly 232.
- **Cut flat ground into larger squares.** The map is flat under the pitch in squares of 8 m, so `squares: 4` in `putYard` made its file a third smaller, and on phones the turf kept its picture. Check first that the ground is flat there: under the tennis courts it isn't.
- **Look at a detailed house from far away too.** Above 5,000 triangles the site joins small pieces, and the fine steps of the white gable became large ones. With fewer, wider strips the clubhouse stays whole, and `trim` lays smooth boards over them up close.
- **Give a pitch no id of its own.** A model with an id is solid up to its highest point, so people could neither walk on the pitch nor tap the stand behind its floodlights. Only the hut has one, in `eigene-seite/korrekturen.json`.

## The town hall

`node site/scripts/art/oelde-rathaus.mjs` draws it as three models, `neubau`, `altbau` and `hof`. Name one of them to draw only that, and run them side by side to save time.

- **Few models that share their pictures are lighter than many.** Every model that is open keeps its own copy of its pictures in memory. Three models instead of five halved what a phone loads.
- **Keep 1.6 cm between surfaces that lie on each other,** and 3 cm between a sign and its letters. Corners are rounded to 8 mm, so anything closer flickers.
- **Draw a letter as one outline with a hole.** Made of several small pieces, a P turned into an F when the model was simplified for phones.
- **A building on pillars needs `gates`.** With `open`, people walk through every wall and stand in an empty shell. Gates along the ways under it, listed in `WAYS`, leave the walls solid. On an open side they reach 0.9 m past the wall, and at a wall they end 0.35 m before it.
- **Close every court and passage from all sides.** What only shows from one side is black or missing from the other. Walk through each passage both ways and look back.
- **Windows close together get nearly the same tint,** and so light up together after dark. The council hall's curtain has a lit tint of its own, so its window glows as a whole.
- **Read pictures back from `sharp` with only their width, height and channels.** Passing on everything it reports washed the colors out on phones.

## The library and its square

`site/scripts/art/oelde-buecherei.mjs` draws the Stadtbücherei and `oelde-buecherei-platz.mjs` the square around it. Run both again after the ground was made new. `extras/stadtbuecherei-oelde.json` takes two lamps off the map that the laser scan took for trees.

- **Work in the grid of the house.** x runs along the front, y into the house, and z up from the average ground, all in meters. A photo from above turned the same way reads like a plan, and every window has round numbers. `oelde-buecherei-kit.mjs` turns the grid into the map.
- **Set up the camera of each photo, then put the drawing beside it.** Six corners of the house are enough for the spot, direction and lens. The same camera then says where a lamp, a pot or a sunshade stands, from the spot where it touches the ground.
- **Cut the holes for windows a millimeter off each other.** When three holes lie on one line, an edge of a triangle runs through the corner of the next hole, and the sky shines through as a dotted line.
- **Things on a square stand on a slope.** The terrace falls 2 cm on every meter, so a table drawn at the height of the middle hung 8 cm in the air. Ask for the ground at each thing's own spot, and lay a drain cover as steep as the paving.
- **Let paving go on below a curb.** Then no gap shows between its stones, and none at its corners.
- **Paving in arcs needs an even number of rows in its picture.** Every second row is moved by half a stone, so with an odd number a seam of half stones runs through the square.
- **Look at the file for phones by itself.** It can use pictures that the full one doesn't. The roof was white on phones until each file got the pictures of its own drawing.
- **A lamp behind glass doesn't glow.** Glass is drawn solid, so give the glass cylinder itself the kind `LAMP`.
- **Look for the trees of the laser scan before placing furniture.** One stands on the terrace, and a table was first drawn around its trunk.
- **Give a model a file in `buildings/` when the map has no name for the house.** Without one, a tap on the library opened nothing.
- **Two benches of OpenStreetMap are in the model,** so the same file in `extras/` clears them.

## St. Johannes, and other Gothic churches

- **`site/scripts/art/oelde-gotik-kit.mjs` has the parts:** pointed arches and their tracery, moldings that follow an arch, buttresses with sloping caps, ledges, pinnacles, crockets, finials, and stones of several sizes as pictures. Everything is in the church's own grid, in meters, with heights above the sea.
- **The mesh cuts the tips off roofs.** The ridge of the choir was half a meter too low in it, and the photos gave the real height.
- **Draw a church as one model.** As two, the tower and the nave each brought their own pictures of the same stone, and took half as much memory again on a phone.

## The Marienhospital

`node site/scripts/art/oelde-marienhospital.mjs haus` draws the building and `platz` the square, the drive and the garden. They can run at the same time, and need to only after the ground was made new. `extras/marienhospital-oelde.json` changes five trees and takes two off the map that the laser scan took for trees, one of them the old bell turret.

- **Read a whole building from a few photos with solved cameras.** Two photos of the same corner give its spot in the grid and its height. The drawing then lay within a few dots of every photo, and nine views were enough for a building with twelve roofs.
- **White metal along the roofs is dull.** Drawn as paint, it mirrors the sky from above, and every edge turned light blue.
- **Compare the colors on the map and not in a preview.** Exposed concrete had to be 8 percent darker than the white parapets, and the paving much lighter than in the photos, before they fitted what the map draws around them.
- **Lay paving over the shade in the aerial photo.** In March the building throws its shade over half of its own square.
- **A word on a wall is a picture with holes.** It needs `part`, or it repeats like bricks. Check that no window stands behind it: the lowest row on the northern side ends where the letters begin.
- **Give long strips a picture.** A plain surface is cut every 5 meters when it is packed, and window sills run for 60. With a picture on sills, gaps and roof edges, the building has 9,300 triangles on a phone instead of 23,000 and looks the same.
- **Cut long walls for phones too.** Soft shade is kept only at corners. One corner that stands inside another wing is dark, and it darkened whole stripes of the tower on a phone. `bays` in the kit now cuts a wall every 3.8 meters there.
- **Punched sheet metal is one sheet.** The viewer shows every triangle of a detailed model from both sides.

## The Schwarze distillery

`node site/scripts/art/oelde-brennerei.mjs` draws it as five models: `halle`, `brauhaus`, `villa`, `eckhaus` and `hof`. Name one of them to draw only that, and run them side by side to save time. `extras/brennerei-schwarze.json` clears a tree that is a silver tank beside the brewhouse.

- **There are kits for the next house.** `pen` in `oelde-brennerei-kit.mjs` has windows with rooms behind them, tiled and flat roofs, ridges, gutters, railings, doors and gates that roll up. `oelde-rathaus-things.mjs` has lamps, bicycles, shrubs, paving that follows the ground, and drain covers.
- **Give each sign a picture of its own.** A sheet with all signs went into every one of the five models. With one picture for each sign, and the viewer's own bricks on small pillars, the corner house became half as heavy on phones.
- **Say `fine: 0.004` when signs stand 6 mm in front of a wall.** Without it, corners are rounded to 8 mm in the full file too.
- **A bottle on a shelf needs only its front.** `turned` takes `from` and `sweep` for that. Half bottles and open ridge tiles saved a third of the triangles.
- **Draw a house in scaffolding as it will be,** and say in `notes` which sides no photo shows.
- **Give a gate to every model whose outline covers it.** A model's outline has no dents, so the one around the hall and its wings also covers the bridge with the sign. Only the bridge's own model had `gates` at first, and people stopped at a wall that nobody could see. Walk through each way once, from both sides.
- **Add up what a group of models takes on a phone.** The five needed 45.2 MB of its 45 MB, so whoever came from the other street saw the courtyard and the stills without detail. `phone: 640` makes the sheet of pictures 640 pixels wide there instead of 1024, which saved 3.7 MB. Then open the page in the size of a phone, come from each side, and look at all of them.

## Ordinary homes from a drive past them

`node site/scripts/art/oelde.mjs polterkuhle_1` draws one of eleven homes between Zur Polterkuhle and Otfried-Preußler-Straße, up to `polterkuhle_11`, with the garage beside it. `oelde-polterkuhle-gaerten.mjs` draws the hedges and fences in front of them. Run it again after the ground was made new, or after a young tree in `extras/polterkuhle-oelde.json` was moved.

- **`oelde-siedlung.mjs` is the kit for the next street.** It has flush windows with or without their shutters down, front doors, pyramid roofs with wide eaves, solar panels in rows and flat garages. `oelde-garten-kit.mjs` has the hedges, bushes, beds and board fences. `oelde-polterkuhle-plan.mjs` holds each house's grid, which its garden uses too.
- **Work out the camera of each still from the state's 3D building.** Six corners of eaves, ridge and walls are enough, although the car moves and the still is blurred. Windows were then right to about 20 cm, and the same camera put on the map shows at once what is off.
- **A drive shows two walls of a house at most.** The aerial photo has the whole roof. Leave the other walls plain and say so in `notes`.
- **Tiles are drawn on every slope that rises by more than 0.7 m.** `panels` cuts solar panels into pieces that rise less, or they would look like tiles.
- **The board along a sloping roof edge goes in steps.** Steps of 10 cm show from the sidewalk under wide eaves, and 5 cm hardly do. Where the eaves are slim, `ridge` draws a smooth band instead, which also saves hundreds of sections.
- **Buildings cost nothing before the map opens, and gardens little.** Shapes made of sections load with their square. A light model with only the tall hedges is enough from far away.
- **Never write down who lives where.** Such a home is called "Haus", in the project too.

## A home and its garden in full detail

`node site/scripts/art/oelde-carporthaus.mjs` draws the twelfth home there with its carport and its garden, as two models, and `haus` or `garten` only one of them. Its clipped hedges and the level ground of its plot are entries in `extras/haus-mit-carport.json`. Run the garden again after the ground was made new.

- **Turn photos of the ground into maps.** Once the camera of a photo is known, its picture of a flat driveway or terrace can be laid out from above, at so many pixels a meter. Slabs, beds and covers of drains can then be read to a few centimeters, and the aerial photo shows whether it fits.
- **Level a plot in `extras` before drawing its garden.** The map's ground has a height every 2 m, so a slope beyond the fence began in the middle of the lawn. A `ground` with `level` puts that right. `by` counts from the average of the corners, so work it out again after the ground or the outline changed.
- **Take corners from the kit of the house.** The garden first had a wall of the store typed in from an older drawing, and a strip of 20 cm in the carport had no paving.
- **A picture from `fromSvg` that repeats needs `repeats: true`,** or a dark line shows wherever it begins again.
- **Look at what the phone's file holds.** Pictures made up 78% of the garden's. `phone: 768` and smaller pictures of gravel and leaves took a third off, and nothing looked different.
