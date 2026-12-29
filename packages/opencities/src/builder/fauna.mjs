// Homes for animals on the map: deer where a meadow meets the woods, herons beside streams, hedgehogs in gardens. Every spot is made up. It only has to suit the
// kind and to have room, so the file says nothing about where a real animal lives, and `engine/fauna.ts` draws who lives there.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { COLUMNS, flightOf } from "../engine/fauna-life.ts";
import { KIND, readFields } from "../engine/field-shapes.ts";
import { GREEN, SHARP_LEVELS, unpackTiles } from "../engine/sharp-format.mjs";
import { OAK, shapeIn, tallOf } from "../engine/tree-shapes.mjs";
import { undo, UNITS } from "../engine/water-shapes.ts";
import { wholeOf } from "./apart.mjs";
import { drawnIn } from "./drawn.mjs";
import { HEADS, LINES, NOTHING } from "./extras.mjs";
import { away, boxOf, dice, homesIn, metersFrom } from "./geo.mjs";
import { cacheDir } from "./net.mjs";
import { gridOf } from "./water.mjs";

const SOURCE = "OpenStreetMap contributors", { PI, hypot, min, max, floor, round, sin, cos, atan2 } = Math, TAU = PI * 2;
/** Fields that are open: grass, meadows, flowers and what lies fallow. In some of them the plants are so low that they don't hide an animal, and in a meadow not even a small one. */
const GRASS = new Set([KIND.ley, KIND.meadow, KIND.flowers, KIND.fallow]), LOW = new Set([KIND.ley, KIND.meadow]);
/** How many homes of each kind a place gets at most, and how many meters they are apart. */
const WANTED = {
  reh: [180, 280], igel: [500, 60], eichhoernchen: [500, 60], kohlmeise: [700, 50], rotkehlchen: [700, 50], star: [120, 280], turmfalke: [70, 480], schleiereule: [30, 800], graureiher: [80, 300], hirschkaefer: [90, 200], tagpfauenauge: [700, 70], hornisse: [90, 240],
};
/** Spots tried for each home, before a kind has as many as the place has room for. */
const TRIES = 90;
/** Meters around a tree within which others make it a grove, and how many of them it takes. */
const GROVE = 35, TREES = 5;

/** What a map holds, ready to be asked about any spot. Everything is in meters east and north of the center: `solids` are rings, lines with half a width, or spots with a radius, each with what it is. `on` says whether the map draws houses at a spot, and `green` whether plants grow there. */
export function landOf({ solids, trees, fields, on = () => true, green = () => true }) {
  const span = (s) => { const [a, b, c, d] = boxOf(s.ring ?? (s.to ? [s.at, s.to] : [s.at])), r = s.r ?? 0; return [a - r, b - r, c + r, d + r]; };
  const solidsIn = gridOf(solids, span), treesIn = gridOf(trees, ({ at: [x, y] }) => [x, y, x, y]), fieldsIn = gridOf(fields, (f) => f.box), around = ([x, y], r) => [x - r, y - r, x + r, y + r];
  const off = ([x, y], { ring, at, to, r = 0 }) => { if (ring) return away([x, y], ring); if (!to) return hypot(x - at[0], y - at[1]) - r; const dx = to[0] - at[0], dy = to[1] - at[1], t = max(0, min(1, ((x - at[0]) * dx + (y - at[1]) * dy) / (dx * dx + dy * dy || 1))); return hypot(x - at[0] - dx * t, y - at[1] - dy * t) - r; };
  /** Meters from a spot to the closest solid of some kinds, up to `most`. */
  const room = (p, most, kinds) => { let free = most; for (const s of solidsIn(around(p, most))) if (!kinds || kinds.includes(s.is)) free = min(free, max(0, off(p, s))); return free; };
  const treesNear = (p, r) => [...treesIn(around(p, r))].map((t) => ({ ...t, far: hypot(t.at[0] - p[0], t.at[1] - p[1]) })).filter((t) => t.far < r).sort((a, b) => a.far - b.far);
  const wood = (p, r) => max(0, min(r, ...treesNear(p, r).map((t) => t.far)) - 0.5);
  /** The field at a spot, and how far its edge is. */
  const fieldAt = (p) => { for (const f of fieldsIn(around(p, 0.1))) if (away(p, f.rings[0]) === 0 && !f.rings.slice(1).some((r) => away(p, r) === 0)) return { ...f, deep: min(...f.rings.map((r) => edgeOf(p, r))) }; return null; };
  const edgeOf = (p, ring) => min(...ring.map((at, i) => off(p, { at, to: ring[(i + 1) % ring.length] })));
  /** Whether nothing stands in the way from one spot to another. */
  const clear = ([ax, ay], [bx, by], wide, kinds) => { const n = Math.ceil(hypot(bx - ax, by - ay) / wide); for (let i = 1; i < n; i++) if (room([ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n], wide, kinds) < wide) return false; return true; };
  return { on, green, trees, fields, room, wood, treesNear, fieldAt, clear, grove: (t) => treesNear(t.at, GROVE).length >= TREES };
}

const HOUSES = ["wall", "model"], STREETS = ["road", "rail"], degrees = (dx, dy) => (round((atan2(dx, dy) * 180) / PI) + 360) % 360;
/**
 * Homes for every kind, as rows of `COLUMNS` in meters and degrees. `banks` are spots beside water: where to stand, and where the water is. `lawns` are outlines of parks and other grass.
 * @returns {Record<string, number[][]>}
 */
export function homesFor(land, { banks = [], lawns = [] }, wanted = WANTED, seed = 1) {
  const { on, green, trees, fields, room, wood, treesNear, fieldAt, clear, grove } = land, grass = fields.filter((f) => GRASS.has(f.kind)), low = fields.filter((f) => LOW.has(f.kind)), meadows = fields.filter((f) => f.kind === KIND.meadow), tall = trees.filter((t) => t.tall >= 9), oaks = trees.filter((t) => t.oak && t.tall >= 14);
  let chance = dice(seed);
  const one = (list) => list[floor(chance() * list.length)], between = (a, b) => a + (b - a) * chance(), beside = ([x, y], a, b) => { const turn = chance() * TAU, r = between(a, b); return [x + cos(turn) * r, y + sin(turn) * r]; };
  const within = (ring) => { const [a, b, c, d] = boxOf(ring); for (let i = 0; i < 12; i++) { const p = [between(a, c), between(b, d)]; if (away(p, ring) === 0) return p; } return null; };
  /** A spot at the edge of a field, `by` meters inside it. */
  const atEdge = (f, by) => { const r = f.rings[0], i = floor(chance() * r.length), a = r[i], b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]), t = chance(); if (l < 6) return null; const n = [((a[1] - b[1]) / l) * by, ((b[0] - a[0]) / l) * by], m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [1, -1].map((s) => [m[0] + n[0] * s, m[1] + n[1] * s]).find((p) => away(p, r) === 0) ?? null; };
  /** The way in which a bird can fly its round: over nothing that is as high as it flies. */
  const roundFrom = (kind, p, ways) => ways.find((way) => flightOf(kind, { x: p[0], y: p[1], room: 1, many: 1, up: 0, way: (way * PI) / 180, far: 0, high: 0 }).every(({ x, z, up }) => { const q = [x, -z]; return room(q, 5, HOUSES) >= 5 && room(q, 12, ["mast"]) >= 12 && treesNear(q, 6).every((t) => t.tall + 1 < up); }));
  const allWays = () => { const from = floor(chance() * 12); return Array.from({ length: 12 }, (_, i) => ((i * 5 + from) % 12) * 30); };
  /** Beside a tree, with the tree as cover. */
  const byTree = (t, near, far, high) => { const p = beside(t.at, near, far), dx = t.at[0] - p[0], dy = t.at[1] - p[1]; return { p, cover: { way: degrees(dx, dy), far: max(0.3, hypot(dx, dy) - 0.35), high } }; };
  /** The room on a green spot outside the fields, or 0 where it is less than `least`. */
  const small = (p, least, most) => { if (fieldAt(p)) return 0; const r = min(room(p, most), wood(p, most)); return r >= least && greenAround(p, r) ? r : 0; };
  const greenAround = ([x, y], r) => green([x, y]) && [0, 1, 2, 3].every((i) => green([x + cos((i * PI) / 2) * r * 0.8, y + sin((i * PI) / 2) * r * 0.8]));

  /** One try for each kind: a home, or nothing. */
  const tries = {
    reh() {
      const f = one(low), p = f && within(f.rings[0]), at = p && fieldAt(p);
      if (!at || at.deep < 9 || room(p, 110, HOUSES) < 110 || room(p, 40, STREETS) < 40) return null;
      const r = min(at.deep - 2, room(p, 24) - 1, wood(p, 24) - 1);
      if (r < 8) return null;
      const cover = treesNear(p, 130).filter((t) => t.far > 14).slice(0, 12).find((t) => grove(t) && clear(p, t.at, 1.5));
      return cover && { p, room: r, many: one([1, 1, 2, 2, 3, 3, 4, 5]), way: degrees(cover.at[0] - p[0], cover.at[1] - p[1]), far: cover.far, high: 0 };
    },
    igel() {
      const t = one(trees), p = t && beside(t.at, 0.9, 3), house = p && room(p, 40, HOUSES), r = p && small(p, 1.2, 6);
      return r && house > 2 && house < 40 && room(p, 4, STREETS) >= 4 && { p, room: r, many: 1 };
    },
    eichhoernchen() {
      const t = one(tall), { p, cover } = t ? byTree(t, 2, 4.5, 3) : {}, r = p && small(p, 0.9, 4);
      return r && room(p, 5, STREETS) >= 5 && (room(p, 120, HOUSES) < 120 || grove(t)) && clear(p, t.at, 0.4) && { p, room: r, many: one([1, 1, 1, 2]), ...cover };
    },
    kohlmeise() {
      const t = one(trees), { p, cover } = t ? byTree(t, 2, 6, min(5, t.tall * 0.6)) : {}, r = p && small(p, 0.8, 4);
      return r && t.tall > 3 && room(p, 80, HOUSES) < 80 && room(p, 2, STREETS) >= 2 && { p, room: r, many: one([1, 2, 2, 3]), ...cover };
    },
    rotkehlchen() {
      const t = one(trees), { p, cover } = t ? byTree(t, 1.4, 4, min(2.5, t.tall * 0.5)) : {}, r = p && small(p, 0.8, 4);
      return r && (room(p, 60, HOUSES) < 60 || grove(t)) && room(p, 3, STREETS) >= 3 && { p, room: r, many: 1, ...cover };
    },
    star() {
      const lawn = lawns.length && chance() < 0.4, p = lawn ? within(one(lawns)) : meadows.length ? within(one(meadows).rings[0]) : null, at = p && fieldAt(p);
      if (!p || (lawn ? at || !greenAround(p, 5) : at?.kind !== KIND.meadow)) return null;
      const r = min(room(p, 16) - 0.5, wood(p, 16) - 0.5, at ? at.deep - 1 : 16), way = r >= 5 ? roundFrom("star", p, allWays()) : undefined;
      return way !== undefined && { p, room: r, many: round(between(8, 24)), way };
    },
    turmfalke: () => onPost("turmfalke", 90, Infinity),
    schleiereule: () => onPost("schleiereule", 40, 260),
    graureiher() {
      const b = one(banks);
      if (!b || room(b.at, 45, HOUSES) < 45 || room(b.at, 12, STREETS) < 12 || room(b.at, 1, ["path", "thing"]) < 1 || wood(b.at, 3) < 2.5) return null;
      const f = fieldAt(b.at), way = degrees(b.water[0] - b.at[0], b.water[1] - b.at[1]);
      return (!f || f.kind === KIND.meadow) && roundFrom("graureiher", b.at, [way]) !== undefined && { p: b.at, room: max(0.8, min(4, room(b.at, 4))), many: 1, way };
    },
    hirschkaefer() {
      const t = one(oaks), p = t && beside(t.at, 1.4, 4), r = p && small(p, 0.8, 3);
      return r && room(p, 40, HOUSES) >= 40 && { p, room: r, many: 1, way: floor(chance() * 360) };
    },
    tagpfauenauge() {
      const lawn = lawns.length && chance() < 0.3, f = lawn ? { rings: [one(lawns)] } : one(grass), p = f && atEdge(f, between(1, 6)), r = p && min(room(p, 4), wood(p, 4));
      return r >= 0.9 && room(p, 8, HOUSES) >= 8 && fieldAt(p)?.index === f.index && green(p) && { p, room: r, many: 1, way: floor(chance() * 360) };
    },
    hornisse() {
      const t = one(tall), p = t && beside(t.at, 1.3, 2);
      return p && t.tall >= 12 && !fieldAt(p) && room(p, 60, HOUSES) >= 60 && { p, room: 1.1, many: one([1, 2, 2, 3]), up: between(1.8, 2.6), way: degrees(t.at[0] - p[0], t.at[1] - p[1]) };
    },
  };
  function onPost(kind, near, far) {
    const f = one(grass), p = f && atEdge(f, 1.3);
    if (!p || !green(p) || room(p, 1) < 1 || wood(p, 5) < 4 || room(p, near, HOUSES) < near || room(p, 5, STREETS) < 5 || (far < Infinity && room(p, far, HOUSES) >= far)) return null;
    const way = roundFrom(kind, p, allWays());
    return way !== undefined && { p, room: 1, many: 1, way };
  }

  return Object.fromEntries(Object.entries(wanted).map(([kind, [most, apart]], i) => {
    // Every kind has numbers of its own, so a change to one leaves the others where they are.
    chance = dice(seed * 1000 + i);
    const homes = [];
    for (let n = 0; n < most * TRIES && homes.length < most; n++) {
      const h = tries[kind]();
      if (h && on(h.p) && homes.every(({ p }) => hypot(p[0] - h.p[0], p[1] - h.p[1]) >= apart)) homes.push(h);
    }
    return [kind, homes.map(({ p, room, many, up = 0, way = 0, far = 0, high = 0 }) => [p[0], p[1], room, many, up, way, far, high])];
  }));
}

/** Rows as the file holds them: tenths of a meter, and places as the change from the row before. */
export const packed = (rows) => { let x = 0, y = 0; return [...rows].sort((a, b) => a[0] - b[0]).flatMap(([e, n, room, many, up, way, far, high]) => { const [a, b] = [e, n].map((v) => round(v * 10)), row = [a - x, b - y, floor(room * 10), many, round(up * 10), way, round(far * 10), round(high * 10)]; [x, y] = [a, b]; return row; }); };

/** Pairs of numbers from a flat list, as `by` of them make a meter. With `steps`, each is the change from the one before. */
const pairs = (flat, by, steps = false) => { let x = 0, y = 0; return Array.from({ length: floor(flat.length / 2) }, (_, i) => { const [a, b] = [flat[i * 2] / by, flat[i * 2 + 1] / by]; [x, y] = steps ? [x + a, y + b] : [a, b]; return [x, y]; }); };
const along = (line, is, r) => line.slice(1).map((to, i) => ({ is, at: line[i], to, r }));

/** Everything on a place's map that an animal has to mind, for `landOf` and `homesFor`. */
export function mapOf(folder) {
  const { place, scene, files } = wholeOf(folder), raw = (name) => files[name] ?? (existsSync(join(folder, name)) ? readFileSync(join(folder, name)) : null), read = (name) => JSON.parse(raw(name) ?? "null"), to = metersFrom(place.center);
  const solids = [...homesIn(scene).map((ring) => ({ is: "wall", ring })), ...scene.water.map((r) => ({ is: "water", ring: pairs(r, 2) })), ...scene.roads.flatMap(([wide, ...line]) => along(pairs(line, 2), "road", wide / 2)), ...(scene.decks ?? []).flatMap(([wide, ...line]) => along(Array.from({ length: line.length / 3 }, (_, i) => [line[i * 3] / 2, line[i * 3 + 1] / 2]), "road", wide / 2))], banks = [];
  // A model often has ground of its own around it, so its whole box counts.
  for (const { corners } of scene.models ?? []) { let x = 0, y = 0; const box = boxOf(Array.from({ length: corners.length / 3 }, (_, i) => [(x += corners[i * 3]) / 10, (y += corners[i * 3 + 2]) / 10])), [a, b, c, d] = box; solids.push({ is: "model", ring: [[a, b], [c, b], [c, d], [a, d]] }); }
  const stands = read("street-things.json") ?? NOTHING, spots = (list, is, r) => { for (const at of list ?? []) solids.push({ is, at, r }); };
  for (const k of Object.keys(NOTHING)) spots(stands[k]?.map(([x, y]) => [x / 10, y / 10]), "thing", 0.4);
  for (const k of LINES) for (const row of stands[k] ?? []) solids.push(...along(pairs(row.slice(HEADS[k]), 10), "thing", 0.6));
  const paving = read("paving.json"), rails = read("rails.json"), power = read("power.json");
  for (const [, wide, ...line] of paving?.lines ?? []) solids.push(...along(pairs(line, 10, true), "path", wide / 20));
  for (const r of paving?.squares ?? []) solids.push({ is: "path", ring: pairs(r[1], 10, true) });
  for (const [, ...line] of read("parking.json")?.lots ?? []) solids.push({ is: "path", ring: pairs(line, 10, true) });
  for (const [, ...line] of rails?.tracks ?? []) solids.push(...along(undo(line, [10, 10, 100]).map(([x, y]) => [x, y]), "rail", 3));
  spots(power?.pylons.map((p) => to(p.at)), "mast", 6);
  for (const [a, b] of power?.spans ?? []) solids.push({ is: "mast", at: to(power.pylons[a].at), to: to(power.pylons[b].at), r: 8 });
  for (const t of read("turbines.json")?.turbines ?? []) solids.push({ is: "mast", at: to(t.at), r: t.rotor / 2 });
  for (const a of read("solar.json")?.areas ?? []) solids.push({ is: "thing", at: to(a.at), r: 45 });
  const water = read("water.json");
  for (const { kind, cuts } of water?.streams ?? []) {
    const rows = undo(cuts, UNITS);
    for (const [i, a] of rows.entries()) {
      const b = rows[i + 1];
      if (!b) break;
      const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
      solids.push({ is: "water", at: [a[0], a[1]], to: [b[0], b[1]], r: max(a[5], a[6]) });
      if (kind > 0) for (const [side, reach] of [[1, a[5]], [-1, a[6]]]) banks.push({ at: [a[0] + n[0] * side * (reach + 0.9), a[1] + n[1] * side * (reach + 0.9)], water: [a[0], a[1]] });
    }
  }
  for (const { basin, shore } of water?.lakes ?? []) {
    const rows = undo(shore, [10, 10, 10, 10]), top = rows.map(([x, y, a, b]) => [x + a, y + b]);
    solids.push({ is: "water", ring: top });
    if (!basin) rows.forEach(([x, y, a, b], i) => { const l = hypot(a, b); if (l > 0.2) banks.push({ at: [x + a + (a / l) * 0.9, y + b + (b / l) * 0.9], water: [x, y] }); });
  }
  const forest = raw("trees.bin") ?? Buffer.alloc(0), flat = new Int16Array(forest.buffer.slice(forest.byteOffset, forest.byteOffset + forest.length)), trees = [];
  for (let i = 0; i < flat.length; i += 3) if (flat[i + 2]) trees.push({ at: [flat[i] / 2, flat[i + 1] / 2], tall: tallOf(flat[i + 2]) / 10, oak: shapeIn(flat[i + 2]) === OAK });
  // The viewer counts south, and this file north.
  const fields = read("fields.json"), north = (r) => r.map(([x, z]) => [x, -z]);
  return { place, solids, trees, banks, lawns: scene.green.map((r) => pairs(r, 2)).filter((r) => { const [a, b, c, d] = boxOf(r); return c - a > 25 && d - b > 25; }), fields: fields ? readFields(fields).map(({ index, kind, rings, box: [w, n, e, s] }) => ({ index, kind, rings: rings.map(north), box: [w, -s, e, -n] })) : [], ...(place.draws && { on: drawnIn(folder, place).on }) };
}

/** Whether plants grow at a spot, from the infrared photo that `npm run ground` leaves in `.cache/`, or null where a place has none. */
export async function greenOf(folder) {
  const id = folder.split(/[\\/]/).slice(-2).join("/"), from = join(cacheDir, "ground", id), made = existsSync(from) && readdirSync(from).find((n) => existsSync(join(from, n, "index.json")));
  if (!made) return null;
  const { size, side, across, level, lawn } = GREEN, many = SHARP_LEVELS[level].across ** 2, { files } = JSON.parse(readFileSync(join(from, made, "index.json"), "utf8")), tiles = new Map();
  for (const name of files.filter((n) => n.startsWith(`${level}_`))) {
    const [, x, z] = name.split("_").map(Number), bytes = readFileSync(join(from, made, `${name}.bin`)), all = unpackTiles(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)).slice(many);
    await Promise.all(all.map(async (t, i) => {
      if (!t.size) return;
      const { data, info } = await sharp(Buffer.from(await t.arrayBuffer())).raw().toBuffer({ resolveWithObject: true }), own = new Uint8Array(side * side / 8);
      for (let k = 0; k < side * side; k++) if (data[k * info.channels] >= lawn) own[k >> 3] |= 1 << (k & 7);
      tiles.set(`${x * across + (i % across)},${z * across + floor(i / across)}`, own);
    }));
  }
  return tiles.size ? ([x, y]) => { const e = x / size, s = -y / size, i = floor(e / side), j = floor(s / side), own = tiles.get(`${i},${j}`); if (!own) return true; const k = (floor(s) - j * side) * side + floor(e) - i * side; return Boolean((own[k >> 3] >> (k & 7)) & 1); } : null;
}

/** Writes `fauna.json`. */
export async function addFauna(folder, say) {
  const { place, banks, lawns, ...map } = mapOf(folder), green = await greenOf(folder), homes = homesFor(landOf({ ...map, ...(green && { green }) }), { banks, lawns }), list = Object.entries(homes).filter(([, rows]) => rows.length);
  if (!list.length) return say(`${place.name} has no spot that suits an animal, so none lives there.`);
  writeFileSync(join(folder, "fauna.json"), `{\n "source": ${JSON.stringify(SOURCE)}, "license": "ODbL-1.0", "read": "${new Date().toISOString().slice(0, 10)}",\n "homes": {\n${list.map(([kind, rows]) => `  ${JSON.stringify(kind)}: ${JSON.stringify(packed(rows))}`).join(",\n")}\n }\n}\n`);
  if (!green) say("There is no infrared photo from `npm run ground --plants`, so some animals may stand on asphalt.");
  say(`${place.name}: ${list.map(([kind, rows]) => `${rows.length} ${kind}`).join(", ")}. Each home has ${COLUMNS.length} numbers.`);
}
