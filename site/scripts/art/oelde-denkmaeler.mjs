// Puts Oelde's small monuments on the map: wayside crosses, shrines, chapels, a pump and other things that OpenStreetMap doesn't count as buildings.
//   node site/scripts/art/oelde-denkmaeler.mjs <folder with the .glb files> [name ...]
// The models come from Blender, see site/scripts/blender/README.md. Each .glb faces south, stands on height 0 and holds one picture with its colors and shade.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { checkModel, lowestOf } from "../../../packages/opencities/src/check.mjs";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { moved, putModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundIn } from "../../../packages/opencities/src/builder/apart.mjs";
import { MONUMENTS } from "./oelde-denkmaeler-liste.mjs";
import { CENTER, FOLDER, KX, KY, parkOf, SCENE } from "./oelde-park-data.mjs";
import { ground, model } from "./oelde-park-kit.mjs";

const read = (f) => JSON.parse(readFileSync(f, "utf8")), scene = read(SCENE), place = read(`${FOLDER}place.json`), hills = groundIn(FOLDER).drawn, { cos, hypot, max, min, PI, round, sin } = Math;

/** What stands there from far away: a few plain blocks. `blocks` are [color, left, right, front, back, low, high], in meters as the model faces us, and a ninth number makes a roof with its ridge from front to back that begins at this height. */
function lightOf(blocks, turn, by) {
  const corners = [], faces = [], a = (turn * PI) / 180, put = ([x, y, z]) => corners.push([x * cos(a) + y * sin(a) + by[0], z + by[1], y * cos(a) - x * sin(a) - by[2]].map((v) => round(v * 10))) - 1;
  for (const [color, l, r, f, b, low, high, eaves = high] of blocks) {
    // Seen from the front: left is west and the front is south, and `put` turns them.
    const [p, q] = [[f, 1], [b, -1]].map(([y]) => [[l, y, low], [r, y, low], [r, y, eaves], ...(eaves < high ? [[(l + r) / 2, y, high]] : []), [l, y, eaves]].map(put)), n = p.length, own = [];
    for (let i = 1; i + 1 < n; i++) own.push(p[0], p[i], p[i + 1], q[0], q[i + 1], q[i]);
    for (let i = 1; i < n; i++) { const j = (i + 1) % n; own.push(p[i], q[i], q[j], p[i], q[j], p[j]); }
    faces.push([color, "plain", ...own]);
  }
  return { corners: corners.flatMap((c, i) => (i ? c.map((v, j) => v - corners[i - 1][j]) : c)), faces };
}

const [folder, ...only] = process.argv.slice(2);
if (!folder) { console.error("Name the folder with the .glb files from Blender."); process.exit(1); }
for (const { id, name, at: [lat, lon], faces, light, notes, source, license = "ODbL-1.0", open, up = 0 } of MONUMENTS) {
  if (only.length && !only.includes(id)) continue;
  const file = join(folder, `${id}-karte.glb`);
  if (!existsSync(file)) { console.log(`${id}: no ${file}, so it stays as it is.`); continue; }
  const { soup, sheet, spots } = await readGlb(readFileSync(file)), spot = parkOf([(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY]), { at, foot } = model(spot), [x0, y0] = parkOf([(at[1] - CENTER[1]) * KX, (at[0] - CENTER[0]) * KY]);
  // It stands on the lowest ground around its foot, or a corner would float.
  const feet = soup.position.reduce((r, _, i, p) => (i % 3 === 0 && p[i + 1] < 0.1 ? max(r, hypot(p[i], p[i + 2])) : r), 0.1), low = min(...Array.from({ length: 12 }, (_, i) => ground(spot[0] + feet * 0.8 * cos((i * PI) / 6), spot[1] + feet * 0.8 * sin((i * PI) / 6))), ground(...spot));
  const turn = faces - 180, by = [spot[0] - x0, low - foot + up, spot[1] - y0], made = { id, name, by: "LordV1st", at, source, license, near: true, ...(open && { open: true }), notes, ...lightOf(light, turn, by) };
  const bad = checkModel(made, `${id}.json`, { center: place.center, reach: scene.reach, outlines: new Map(), low: lowestOf(scene.hills) });
  if (bad.length) throw new Error(bad.join("\n"));
  const near = await packNear(moved(soup, { turn, by }), { sheet: await sharp(sheet).png().toBuffer(), spots, thin: true, fine: 0.004 });
  putModel(FOLDER, scene, made, near, place.center, hills);
  console.log(`${name}: ${near.faces} triangles and ${round(near.full.length / 1024)} KB, on a phone ${near.smallFaces} and ${round(near.small.length / 1024)} KB, from far away ${made.faces.reduce((n, f) => n + (f.length - 2) / 3, 0)}`);
}
