// Lets Oelde's map reach the whole city, with Lette in the north and Sünninghausen in the south, and leaves everything that is there already as it is.
// The new rim comes from a second build of the place, 9 km to each side, with "draws" in its place.json (see LESSONS.md for how to make it).
// Run with: node site/scripts/art/oelde-rim.mjs <the second build's folder> [<folder with far9_<column>_<row>.jpg, the aerial photo in 6 by 6 pieces from the southwest>]
// It runs once on a map that reaches 6 km. Then come the commands that read the whole place again, in LESSONS.md.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { boxOf, insideOf, middle } from "../../../packages/opencities/src/builder/geo.mjs";
import { paintRoads } from "../../../packages/opencities/src/builder/ground.mjs";
import { nrwPaths } from "../../../packages/opencities/src/builder/nrw.mjs";

const HOME = "places/de/oelde", [from, photos] = process.argv.slice(2), read = (folder, name) => JSON.parse(readFileSync(join(folder, name), "utf8")), save = (name, text) => writeFileSync(join(HOME, name), text);
if (!from) throw new Error("Say where the second build is.");
const place = read(HOME, "place.json"), scene = read(HOME, "scene.json"), wide = read(from, "scene.json"), plan = read(from, "place.json");
if (scene.reach !== 6000 || wide.reach !== 9000) throw new Error("It needs the map that reaches 6 km here, and one that reaches 9 km to take the rim from.");
if (scene.hills.low !== wide.hills.low) throw new Error("The two maps count their heights from different zeros. Build the second one in a copy of this folder, so it keeps the zero.");

/** The side of the old map in half meters, and how close to it the old map still drew buildings. */
const EDGE = scene.hills.half * 2, LAST = EDGE * 0.985;
const past = ([x, y], edge = EDGE) => Math.max(Math.abs(x), Math.abs(y)) > edge, pairs = (l, step = 2) => Array.from({ length: l.length / step }, (_, i) => l.slice(i * step, i * step + step));

// 1. The ground. The old heights fall on every spot of the new grid, so they stay as they are.
const heights = ({ steps }) => { let sum = 0; return steps.map((s) => (sum += s)); };
{
  const A = scene.hills.across, B = wide.hills.across, off = (B - A) / 2;
  if (!Number.isInteger(off) || Math.abs(scene.hills.half / (A - 1) - wide.hills.half / (B - 1)) > 1e-6) throw new Error("The two grids of heights don't fall on each other.");
  const own = heights(scene.hills), all = heights(wide.hills);
  for (let j = 0; j < A; j++) for (let i = 0; i < A; i++) all[(j + off) * B + i + off] = own[j * A + i];
  const { fine } = scene.hills;
  let square = 0, before = 0, last = 0;
  scene.hills = {
    ...scene.hills, half: wide.hills.half, across: B, steps: all.map((v) => { const s = v - before; before = v; return s; }),
    ...(fine && { fine: { ...fine, squares: fine.squares.map((s) => { square += s; const k = (Math.floor(square / A) + off) * B + (square % A) + off, step = k - last; last = k; return step; }) } }),
  };
}

// 2. Buildings. The new ones get numbers that nobody has yet.
const outside = (ring) => past(middle(pairs(ring)), LAST), known = new Set([...scene.buildings.map((b) => b[0]), ...scene.parts.map((p) => p[9])]);
const blocks = wide.buildings.filter(([id, , ...ring]) => !known.has(id) && outside(ring)), added = new Map();
let next = Math.max(0, ...scene.parts.map((p) => p[8]));
// All the pieces of a building go along, also one that lies on the other side of the line.
const rim = new Set(wide.parts.filter((p) => !known.has(p[9]) && outside(p.slice(10))).map((p) => p[9])), pieces = wide.parts.filter((p) => rim.has(p[9])).map((p) => { if (!added.has(p[8])) added.set(p[8], ++next); const row = [...p]; row[8] = added.get(p[8]); return row; });
scene.buildings.push(...blocks);
scene.parts.push(...pieces);
const fresh = new Set([...blocks.map((b) => b[0]), ...rim]);

// 3. Roads, from where the old ones end.
/** The parts of a line outside the old map. Points have `size` numbers, east and north first. */
function beyond(line, size) {
  const points = pairs(line, size), out = [];
  let now = null;
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i], points[i + 1]], cuts = [0, 1];
    for (const k of [0, 1]) for (const side of [-EDGE, EDGE]) { const t = (side - a[k]) / (b[k] - a[k]); if (t > 0 && t < 1) cuts.push(t); }
    cuts.sort((p, q) => p - q);
    for (let c = 0; c + 1 < cuts.length; c++) {
      const at = (t) => (t === 0 ? a : t === 1 ? b : a.map((v, k) => { const w = v + (b[k] - v) * t; return k < 2 ? Math.round(w) : Math.round(w * 10) / 10; })), [t, u] = [cuts[c], cuts[c + 1]];
      if (!past(a.map((v, k) => v + (b[k] - v) * ((t + u) / 2)))) { now = null; continue; }
      if (!now) out.push((now = [at(t)]));
      now.push(at(u));
    }
  }
  return out.filter((l) => l.length > 1 && Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) > 0);
}
const ends = scene.roads.flatMap(([, ...l]) => [l.slice(0, 2), l.slice(-2)]).filter(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) >= EDGE - 1), oneWay = { roads: new Set(wide.oneWay?.roads), decks: new Set(wide.oneWay?.decks) };
let joined = 0;
wide.roads.forEach(([width, ...line], n) => {
  for (const l of beyond(line, 2)) {
    // Rounding can leave a gap of half a meter at the old edge.
    for (const i of [0, l.length - 1]) { const end = ends.find((e) => Math.hypot(e[0] - l[i][0], e[1] - l[i][1]) < 8); if (end) { l[i] = end; joined++; } }
    if (oneWay.roads.has(n)) scene.oneWay.roads.push(scene.roads.length);
    scene.roads.push([width, ...l.flat()]);
  }
});
const banks = new Set(wide.banks);
let bridges = 0;
wide.decks.forEach(([width, ...line], n) => {
  for (const l of beyond(line, 3)) {
    if (oneWay.decks.has(n)) scene.oneWay.decks.push(scene.decks.length);
    if (banks.has(n)) scene.banks.push(scene.decks.length);
    scene.decks.push([width, ...l.flat()]);
    scene.deckColors.push(wide.deckColors[n]);
    bridges++;
  }
});
scene.posts.push(...wide.posts.filter((p) => past(p)));

// 4. Woods, meadows, water and piers. One that the old edge cut off is taken whole from the new map.
const crossed = (ring) => pairs(ring).some((p) => Math.max(Math.abs(p[0]), Math.abs(p[1])) >= EDGE - 1);
for (const kind of ["green", "water", "islands", "piers"]) scene[kind] = [...scene[kind].filter((r) => !crossed(r)), ...wide[kind].filter((r) => pairs(r).some((p) => past(p)))];
scene.land = wide.land;
scene.peaks = [...scene.peaks, ...wide.peaks.filter(([, x, y]) => past([x, y]))].sort((a, b) => b[4] - a[4] || b[3] - a[3]);

// 5. Trees. The old ones keep their order, except where a building at the old edge now stands.
const treesOf = (folder) => { const b = readFileSync(join(folder, "trees.bin")); return pairs([...new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))], 3); };
const homes = [...blocks.map((b) => b.slice(2)), ...pieces.map((p) => p.slice(10))].map((l) => pairs(l)).filter((r) => boxOf(r).some((v) => Math.abs(v) < EDGE)).map((r) => insideOf(r));
const old = treesOf(HOME), stood = old.filter((t) => !past(t, LAST - 400) || !homes.some((on) => on([t[0], t[1]]))), grown = treesOf(from).filter((t) => past(t));
save("trees.bin", Buffer.from(Int16Array.from([...stood, ...grown].flat()).buffer));
scene.reach = wide.reach;
save("scene.json", JSON.stringify(scene));

// 6. What is known about the new buildings, and their shops.
const facts = read(HOME, "facts.json"), more = read(from, "facts.json");
for (const [id, f] of Object.entries(more)) if (fresh.has(id)) facts[id] ??= f;
save("facts.json", `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
const about = read(HOME, "about.json"), told = read(from, "about.json");
for (const [id, a] of Object.entries(told.buildings)) if (fresh.has(id)) about.buildings[id] ??= a;
save("about.json", `{"source":${JSON.stringify(about.source)},"license":${JSON.stringify(about.license)},"read":${JSON.stringify(about.read)},\n"buildings":{\n${Object.entries(about.buildings).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}}\n`);
const street = read(HOME, "street.json"), stalls = read(from, "street.json"), [lat, lon] = place.center, kx = 111320 * Math.cos((lat * Math.PI) / 180), had = new Set(street.shops.map((s) => s.id));
const opened = stalls.shops.filter((s) => !had.has(s.id) && Math.max(Math.abs(s.at[0] - lat) * 111320, Math.abs(s.at[1] - lon) * kx) > 6000);
for (const [id, v] of Object.entries(stalls.raised)) if (fresh.has(id)) street.raised[id] ??= v;
street.buried.push(...stalls.buried.filter((id) => fresh.has(id)));
const { shops, ...rest } = street;
save("street.json", `${JSON.stringify(rest).slice(0, -1)},"shops":[\n${[...shops, ...opened].map((s) => JSON.stringify(s)).join(",\n")}\n]}\n`);

// 7. The widest photo, as bright as before in the middle.
if (photos) {
  const N = 6, SIDE = 1024, all = N * SIDE, half = wide.hills.half, input = await Promise.all(Array.from({ length: N * N }, async (_, k) => ({ input: await sharp(join(photos, `far9_${k % N}_${Math.floor(k / N)}.jpg`)).resize(SIDE, SIDE).png({ compressionLevel: 0 }).toBuffer(), left: (k % N) * SIDE, top: (N - 1 - Math.floor(k / N)) * SIDE })));
  const whole = await sharp({ create: { width: all, height: all, channels: 3, background: "#000" } }).composite(input).png({ compressionLevel: 0 }).toBuffer(), core = Math.round((EDGE / 2 / half) * all), cut = Math.round((all - core) / 2);
  const { channels } = await sharp(await sharp(whole).extract({ left: cut, top: cut, width: core, height: core }).toBuffer()).stats(), lift = Math.min(1.25, 118 / ((channels[0].mean + channels[1].mean + channels[2].mean) / 3));
  const lit = await sharp(whole).linear([lift * 1.03, lift, lift * 0.95], [4, 3, 0]).png({ compressionLevel: 0 }).toBuffer(), painted = await paintRoads(lit, scene.roads, { half, paths: await nrwPaths(place.center, half) });
  await sharp(painted).resize(3584).webp({ quality: 60 }).toFile(join(HOME, "far.webp"));
  await sharp(painted).resize(2048).webp({ quality: 66 }).toFile(join(HOME, "far-small.webp"));
}

// 8. What the place says about itself.
place.reach = wide.reach;
if (place.photos) place.photos[2] = wide.hills.half;
place.counts = { ...place.counts, ...Object.fromEntries(["mapped", "drawn", "recorded", "floors", "guessed", "mappedTrees", "surveyed"].map((k) => [k, plan.counts[k]])), sections: scene.parts.length, bridges: scene.decks.length, trees: stood.length + grown.length };
const text = {};
// "draws" stands beside "reach", because the two belong together. People look at the two villages up close too.
for (const [k, v] of Object.entries(place)) { text[k] = v; if (k === "reach") { text.draws = plan.draws; text.borderLine = true; if (plan.private) text.private = [...new Set([...(place.private ?? []), ...plan.private])]; } if (k === "photoSpots") text.sharp = plan.sharp; }
save("place.json", `${JSON.stringify(text, null, 2)}\n`);
console.log(`${fresh.size} buildings, ${wide.roads.length} roads in the second build of which ${scene.roads.length} stretches are drawn now (${joined} ends meet the old ones), ${bridges} bridges, ${grown.length} trees (${old.length - stood.length} old ones made room), ${opened.length} shops.`);
