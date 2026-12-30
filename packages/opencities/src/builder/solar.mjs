// The solar plants of a place: which ones there are comes from Germany's register of power plants, the Marktstammdatenregister, and where their modules lie from the state's aerial photo.
// The register gives the spot only for plants of 30 kW and more. Names in it can be those of private people, so none is read. Only Germany so far.
// People read the photo and keep what they saw in `solar-areas.json`. This lays those areas on the roofs of the map, or on the ground, and writes `solar.json`.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { applyEdits, flatten } from "../engine/data.ts";
import { pairs } from "../engine/facades.ts";
import { footing, groundOf } from "../engine/hills.ts";
import { pitched } from "../engine/parts.ts";
import { roofsOf } from "../engine/roof-planes.ts";
import { STYLES } from "../engine/styles.ts";
import { METERS } from "./geo.mjs";
import { groundIn, sceneIn } from "./apart.mjs";
import { ask, dayOf } from "./register.mjs";

export const SOLAR_SOURCE = { name: "Marktstammdatenregister, Bundesnetzagentur", license: "Datenlizenz Deutschland Namensnennung 2.0", url: "https://www.marktstammdatenregister.de/MaStR/Einheit/Einheiten/OeffentlicheEinheitenuebersicht", used: "Solar plants" };
const SUN = "Energieträger~eq~'2495'";
/** The lowest edge of a table in a solar park, in meters above the ground. */
const LOW = 0.8;
const read = (file) => JSON.parse(readFileSync(file, "utf8"));

/** The register's plants as `solar.json` holds them, the oldest first. Only those with an area to draw. */
export function plantsOf(units, areas, moved) {
  const drawn = new Set(areas.flatMap((a) => a.plants)), guess = new Set(areas.filter((a) => a.guess).flatMap((a) => a.plants)), ground = new Set(areas.filter((a) => a.mount === "table").flatMap((a) => a.plants)), out = [];
  for (const u of units) {
    const id = u.MaStRNummer, built = u.BetriebsStatusName === "In Betrieb", at = moved[id]?.at ?? [u.Breitengrad, u.Laengengrad];
    if (!drawn.has(id) || (!built && u.BetriebsStatusName !== "In Planung") || !(at[0] && at[1]) || !(u.Bruttoleistung > 0)) continue;
    out.push({ id, at: at.map((v) => Number(v.toFixed(6))), kw: u.Bruttoleistung, ...(u.AnzahlSolarModule > 0 && { modules: u.AnzahlSolarModule }), ...(built ? { since: dayOf(u.InbetriebnahmeDatum) } : { planned: dayOf(u.GeplantesInbetriebsnahmeDatum) ?? true }), ...(ground.has(id) && { ground: true }), ...(guess.has(id) && { guess: true }) });
  }
  return out.sort((a, b) => (a.since ?? "9").localeCompare(b.since ?? "9") || a.id.localeCompare(b.id));
}

/** A hall that the photo shows and the map doesn't have, as a section of a building. Its corners are a `rect` in meters around `at`, or an `outline` in latitude and longitude. */
export function hallOf({ at, turn = 0, rect, outline, height, rise = 0, roof = "flat", toward, windows = "none", wall, roofColor }, i, to) {
  const a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), from = (u, v) => { const [x, y] = to(at); return [x + 2 * (u * c - v * s), y + 2 * (u * s + v * c)]; };
  const ring = outline ? outline.map(to) : [[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]].map(([u, v]) => from(u, v));
  // A slope faces down along v, which is south before the turn.
  const down = roof === "slope" ? Math.round(((toward === "v" ? 0 : 180) - turn + 720) % 360) : roof === "gable" && toward === "short" ? 1 : 0;
  return [height * 2, 0, { flat: 0, gable: 3, slope: 4 }[roof], rise * 2, down, windows === "none" ? 3 : 4, wall, roofColor, 900_000 + i, 0, ...ring.flat().map((q) => Math.round(q * 10) / 10)];
}

/** The roof of a contributed model, as a hall that only carries modules. Its height counts from the model's own foot, so it is moved to where the map would stand such a hall. */
export function underModel(hall, about, models, ground) {
  const m = models.find((q) => q.name === about.model);
  if (!m) throw new Error(`"model" ${about.model} isn't on this map. Draw it first, then run this command again.`);
  const { foot, rise } = footing(ground, pairs(hall.slice(10)));
  return hall.with(0, (m.foot / 10 + about.height - foot - rise) * 2);
}

/** Lays one area on what is under it. Each piece is a rectangle in decimeters from `at`, then the height of its first corner in centimeters, and how much higher its other end and its other side are. */
export function layOut(area, to, roof, ground) {
  const { turn, mount, tilt = 0, stand, strips } = area, [x0, y0] = to(area.at).map((v) => v / 2), a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const spot = (u, v) => [x0 + u * c - v * s, y0 + u * s + v * c], up = (u, v) => { const [x, y] = spot(u, v); return ground(x, -y); }, pieces = [];
  let lost = 0;
  const put = (u0, v0, u1, v1, z, du, dv) => pieces.push([...[u0, v0, u1, v1].map((q) => Math.round(q * 10)), Math.round(z * 100), Math.round(du * 100), Math.round(dv * 100)]);
  if (mount === "table" || mount === "carport") {
    for (const [u0, v0, u1, v1] of strips) {
      const n = mount === "table" ? Math.max(1, Math.round((u1 - u0) / 12)) : 1, rise = mount === "table" ? Math.tan((tilt * Math.PI) / 180) * (v1 - v0) : stand[1] - stand[0];
      // The table follows the ground from post to post, and its lower edge and its higher one both stay clear of it.
      const low = (u) => (mount === "table" ? Math.max(up(u, v0) + LOW, up(u, v1) + LOW - rise * 0.6) : up((u0 + u1) / 2, (v0 + v1) / 2) + stand[0]);
      for (let i = 0; i < n; i++) { const p = u0 + ((u1 - u0) * i) / n, q = u0 + ((u1 - u0) * (i + 1)) / n; put(p, v0, q, v1, low(p), low(q) - low(p), rise); }
    }
    return { pieces, lost };
  }
  /** The roof at a spot, in the directions of the area. Modules may reach a little past a wall, where the outline on the map is too small. */
  const under = (u, v) => {
    for (const [i, j] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) {
      const p = roof(...spot(u + i, v + j));
      if (p) { const [x, y] = spot(u, v); return { z: p.up + p.east * x + p.north * y, du: p.east * c + p.north * s, dv: p.north * c - p.east * s }; }
    }
    return null;
  };
  for (const [u0, v0, u1, v1] of strips) {
    const long = u1 - u0 >= v1 - v0, wide = long ? v1 - v0 : u1 - u0, far = long ? u1 - u0 : v1 - v0, across = mount === "flush" ? Math.max(1, Math.round(wide / 1.7)) : 1, along = Math.max(1, Math.round(far / 1.1)), rows = [];
    for (let j = 0; j < across; j++) {
      let run = null;
      for (let i = 0; i <= along; i++) {
        const m = ((i + 0.5) * far) / along, k = ((j + 0.5) * wide) / across, u = u0 + (long ? m : k), v = v0 + (long ? k : m), p = i < along ? under(u, v) : null;
        if (i < along && !p) lost += (wide / across) * (far / along);
        // A cell goes on with the ones before it while the roof does.
        if (run && p && Math.abs(run.p.z + run.p.du * (u - run.u) + run.p.dv * (v - run.v) - p.z) < 0.12 && Math.abs(run.p.du - p.du) < 0.04 && Math.abs(run.p.dv - p.dv) < 0.04) { run.to = i + 1; continue; }
        if (run) rows.push(run);
        run = p && { p, u, v, from: i, to: i + 1, j0: j, j1: j + 1 };
      }
    }
    // Rows with the same ends on the same side of the roof become one piece.
    const joined = [];
    for (const r of rows) {
      const same = joined.find((q) => q.j1 === r.j0 && q.from === r.from && q.to === r.to && Math.abs(q.p.z + q.p.du * (r.u - q.u) + q.p.dv * (r.v - q.v) - r.p.z) < 0.12 && Math.abs(q.p.du - r.p.du) < 0.04 && Math.abs(q.p.dv - r.p.dv) < 0.04);
      if (same) same.j1 = r.j1; else joined.push({ ...r });
    }
    for (const { p, u, v, from, to: end, j0, j1 } of joined) {
      const [l0, l1] = [(from * far) / along, (end * far) / along], [w0, w1] = [(j0 * wide) / across, (j1 * wide) / across], box = long ? [u0 + l0, v0 + w0, u0 + l1, v0 + w1] : [u0 + w0, v0 + l0, u0 + w1, v0 + l1];
      // Single cells on a chimney or beside a wall are noise.
      if ((box[2] - box[0]) * (box[3] - box[1]) < 1.6) { lost += (box[2] - box[0]) * (box[3] - box[1]); continue; }
      put(...box, p.z + p.du * (box[0] - u) + p.dv * (box[1] - v), p.du * (box[2] - box[0]), p.dv * (box[3] - box[1]));
    }
  }
  // A strip goes on past the edge of the roof where the outline on the map is too small. The few modules that then lie on a lower roof, or on the ground beside it, are left out.
  const size = (p) => (p[2] - p[0]) * (p[3] - p[1]), clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi), high = ([a, b, c, d, z, du, dv], u, v) => z + (du * (clamp(u, a, c) - a)) / (c - a) + (dv * (clamp(v, b, d) - b)) / (d - b);
  const kept = pieces.filter((p) => size(p) > 1500 || !pieces.some((q) => {
    if (size(q) <= 1.5 * size(p) || q[0] > p[2] + 5 || q[2] < p[0] - 5 || q[1] > p[3] + 5 || q[3] < p[1] - 5) return false;
    // They are compared where they meet, because a roof may fall to both sides of its ridge.
    const u = clamp((p[0] + p[2]) / 2, q[0], q[2]), v = clamp((p[1] + p[3]) / 2, q[1], q[3]);
    return Math.abs(high(q, u, v) - high(p, u, v)) > 250;
  }));
  return { pieces: kept, lost: lost + pieces.reduce((sum, p) => sum + size(p) / 100, 0) - kept.reduce((sum, p) => sum + size(p) / 100, 0) };
}

/** The trees of a place, without the ones that stand where a hall is. The list has three numbers for each: half meters east and north, and its height. */
export function clearing(trees, halls) {
  const rings = halls.map((h) => h.slice(10)), kept = [];
  const inside = (x, y, r) => { let on = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) on = !on; return on; };
  for (let i = 0; i < trees.length; i += 3) if (!rings.some((r) => inside(trees[i], trees[i + 1], r))) kept.push(trees[i], trees[i + 1], trees[i + 2]);
  return Int16Array.from(kept);
}

/** The roof over any spot of a map, as people see it there. `tiles` are the colors of guessed roofs, if the place's style has them, and `extra` are sections that the map itself doesn't have. */
function roofsFor(scene, ground, tiles, extra = []) {
  const { flat, tiled } = tiles ? pitched(scene.buildings, tiles) : { flat: scene.buildings, tiled: [] };
  // Houses with a guessed roof get numbers of their own here, because the map's own sections may have the same ones.
  return roofsOf({ buildings: flat, parts: [...(scene.parts ?? []), ...tiled.map((p, i) => p.with(8, 800_000 + i)), ...extra] }, ground);
}

/** Everything `solar.json` holds besides its sources. `roofed` also has the halls that a contributed model draws, and stays out of the file. */
export function solarOf({ units, read: { moved = {}, halls = [], areas }, scene, hills = scene.hills, center, tiles, tell = () => {} }) {
  const to = flatten(center), ground = groundOf(hills), extra = halls.map((h, i) => { const hall = hallOf(h, i, to); return h.model ? underModel(hall, h, scene.models ?? [], ground) : hall; }), roof = roofsFor(scene, ground, tiles, extra), plants = plantsOf(units, areas, moved), place = new Map(plants.map((p, i) => [p.id, i]));
  const laid = areas.flatMap((a) => {
    const own = a.plants.flatMap((id) => (place.has(id) ? [place.get(id)] : []));
    if (!own.length) { tell(`${a.plants.join(", ")} isn't in the register any more, so its area is left out.`); return []; }
    const { pieces, lost } = layOut(a, to, roof, ground);
    if (lost > 25) tell(`${a.plants.join(", ")}: ${Math.round(lost)} m² have no roof under them on the map.`);
    return pieces.length ? [{ plants: own, at: a.at, turn: a.turn, mount: a.mount, ...(a.ridge && { ridge: a.ridge }), ...(a.tilt && { tilt: a.tilt }), module: a.module, pieces }] : [];
  });
  return { plants: plants.map((p, i) => ({ ...p, at: middleOf(i, laid, center) ?? p.at })), halls: extra.filter((_, i) => !halls[i].model), roofed: extra, areas: laid };
}

/** Where the modules of a plant are, over one of its pieces near the middle. The register often names the house instead, up to 130 meters away. Plants that share an area stand side by side. */
export function middleOf(i, areas, center) {
  const own = areas.filter((a) => a.plants.includes(i)), to = flatten(center);
  if (!own.length) return null;
  const spots = own.flatMap(({ at, turn, pieces }) => { const [x, y] = to(at).map((v) => v / 2), t = (turn * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return pieces.map(([a, b, d, e]) => { const u = (a + d) / 20, v = (b + e) / 20; return { x: x + u * c - v * s, y: y + u * s + v * c, size: (d - a) * (e - b) }; }); });
  const mean = (key) => spots.reduce((sum, p) => sum + p[key] * p.size, 0) / spots.reduce((sum, p) => sum + p.size, 0), mid = { x: mean("x"), y: mean("y") }, spread = (key) => spots.reduce((sum, p) => sum + p.size * (p[key] - mid[key]) ** 2, 0);
  const mates = own[0].plants, k = mates.indexOf(i), way = spread("x") > spread("y") ? "x" : "y";
  if (mates.length > 1) { spots.sort((p, q) => p[way] - q[way]); let left = (spots.reduce((sum, p) => sum + p.size, 0) * (k + 0.5)) / mates.length; const here = spots.find((p) => (left -= p.size) <= 0) ?? spots.at(-1); mid[way] = here[way]; }
  const { x, y } = spots.reduce((best, p) => (Math.hypot(p.x - mid.x, p.y - mid.y) < Math.hypot(best.x - mid.x, best.y - mid.y) ? p : best));
  return [center[0] + y / 111320, center[1] + x / (111320 * Math.cos((center[0] * Math.PI) / 180))].map((v) => Number(v.toFixed(6)));
}

/** The map of a place with the `buildings` that contributors wrote, its ground, and the colors of guessed roofs, if its style has them. */
export function mapOf(folder) {
  const ground = groundIn(folder), place = read(join(folder, "place.json")), shapes = join(folder, "buildings"), buildings = Object.fromEntries((existsSync(shapes) ? readdirSync(shapes).filter((f) => f.endsWith(".json")) : []).map((f) => { const b = read(join(shapes, f)); return [b.id, b]; }));
  return { center: place.center, buildings, scene: applyEdits(sceneIn(folder, undefined, ground), { buildings, businesses: [] }, place.center), hills: ground.drawn, tiles: STYLES[place.style]?.tiles };
}
/** A map as `mapOf` gives it, and the roof over any spot of it, with the halls of `solar.json`. For whoever lays something else on the roofs. */
export function drawnRoofs(folder) {
  const drawn = mapOf(folder), solar = join(folder, "solar.json");
  return { ...drawn, roof: roofsFor(drawn.scene, groundOf(drawn.hills), drawn.tiles, existsSync(solar) ? read(solar).halls : []) };
}

/** Writes `solar.json` for a place in Germany. */
export async function addSolar(folder, say) {
  const file = join(folder, "place.json"), place = read(file), { center: [lat, lon], reach } = place, from = join(folder, "solar-areas.json");
  if (place.country !== "Germany") throw new Error("This command reads the German register of power plants, so it only works for places there.");
  if (!existsSync(from)) throw new Error("It needs solar-areas.json, with what the aerial photo shows. See \"Solar panels\" in BUILDING.md.");
  const areas = read(from);
  const high = (reach * 1.05) / METERS, long = high / Math.cos((lat * Math.PI) / 180), between = (name, v, by) => `Koordinate: ${name} (WGS84)~gt~${(v - by).toFixed(4)}~and~Koordinate: ${name} (WGS84)~lt~${(v + by).toFixed(4)}`;
  const units = await ask([SUN, between("Breitengrad", lat, high), between("Längengrad", lon, long)].join("~and~"));
  for (const id of new Set(areas.areas.flatMap((a) => a.plants))) if (!units.some((u) => u.MaStRNummer === id)) units.push(...await ask(`MaStR-Nr. der Einheit~eq~'${id}'`));
  const out = solarOf({ units, read: areas, ...mapOf(folder), tell: say }), built = out.plants.filter((p) => p.since).length;
  const list = (rows) => `[\n${rows.map((r) => `    ${JSON.stringify(r)}`).join(",\n")}\n  ]`;
  writeFileSync(join(folder, "solar.json"), `{\n  "source": ${JSON.stringify(SOLAR_SOURCE.name)},\n  "license": ${JSON.stringify(SOLAR_SOURCE.license)},\n  "read": "${new Date().toISOString().slice(0, 10)}",\n  "photo": ${JSON.stringify(areas.photo)},\n  "plants": ${list(out.plants)},\n  "halls": ${list(out.halls)},\n  "areas": ${list(out.areas)}\n}\n`);
  // The laser scan of the trees is older than some halls.
  const forest = join(folder, "trees.bin"), raw = existsSync(forest) ? readFileSync(forest) : Buffer.alloc(0), trees = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), kept = clearing(trees, out.roofed);
  if (kept.length < trees.length) { writeFileSync(forest, Buffer.from(kept.buffer)); say(`${(trees.length - kept.length) / 3} trees stood where a hall is now, so they are gone.`); }
  const named = place.sources.find((s) => s.name === SOLAR_SOURCE.name);
  if (!named) place.sources.push(SOLAR_SOURCE);
  else if (!/solar/i.test(named.used)) named.used += ". Solar plants";
  writeFileSync(file, JSON.stringify(place, null, 2) + "\n");
  say(`Solar plants: ${built} at work and ${out.plants.length - built} planned, in ${out.areas.reduce((n, a) => n + a.pieces.length, 0)} pieces.`);
}
