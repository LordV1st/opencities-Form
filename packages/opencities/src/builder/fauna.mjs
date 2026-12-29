// Homes for animals on the map: deer where a meadow meets the woods, herons beside streams, hedgehogs in gardens. Every spot is made up. It only has to suit the
// kind and to have room, so the file says nothing about where a real animal lives, and `engine/fauna.ts` draws who lives there.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { flightOf } from "../engine/fauna-life.ts";
import { holds, KIND, readFields } from "../engine/field-shapes.ts";
import { GREEN, SHARP_LEVELS, unpackTiles } from "../engine/sharp-format.mjs";
import { OAK, shapeIn, tallOf } from "../engine/tree-shapes.mjs";
import { beside, undo, UNITS } from "../engine/water-shapes.ts";
import { wholeOf } from "./apart.mjs";
import { drawnIn } from "./drawn.mjs";
import { HEADS, LINES, NOTHING } from "./extras.mjs";
import { away, boxOf, dice, inside, metersFrom, tallHomesIn } from "./geo.mjs";
import { cornersOf } from "./models.mjs";
import { savedIn } from "./sharp-ground.mjs";
import { gridOf } from "./water.mjs";

const SOURCE = "OpenStreetMap contributors", { PI, hypot, min, max, floor, round, sin, cos, atan2 } = Math, TAU = PI * 2;
/** Fields that are open: grass, meadows, flowers and what lies fallow. In some of them the plants are so low that they don't hide an animal, and in a meadow not even a small one. */
const GRASS = new Set([KIND.ley, KIND.meadow, KIND.flowers, KIND.fallow]), LOW = new Set([KIND.ley, KIND.meadow]);
/** How many homes of each kind a place gets at most, and how many meters they are apart. */
const WANTED = {
  reh: [180, 280], igel: [500, 60], eichhoernchen: [500, 60], kohlmeise: [700, 50], rotkehlchen: [700, 50], star: [120, 280], turmfalke: [70, 480], schleiereule: [30, 800], graureiher: [80, 300], hirschkaefer: [90, 200], tagpfauenauge: [700, 70], hornisse: [90, 240],
};
/**
 * Kinds that also live beside the ways where people walk, so that whoever sets out on foot meets some: near houses, out in the country and, near houses again, in the dark. `apart` is how many meters lie between two such homes.
 * Each kind says how often it comes, compared with the others there, and how many meters it keeps from its own.
 */
const MET = [
  { town: true, apart: 12, kinds: { eichhoernchen: [6, 22], star: [4, 60], kohlmeise: [4, 24], rotkehlchen: [2, 36] } },
  { town: false, apart: 60, kinds: { reh: [9, 280], star: [3, 250], eichhoernchen: [2, 150], kohlmeise: [2, 120], rotkehlchen: [1, 150] } },
  { town: true, apart: 70, kinds: { igel: [1, 70] } },
];
/** Meters from a house up to which a way belongs to a town, how far it is from one spot that is tried to the next, and half the width of a way that is only for cars. */
const TOWN = 60, EVERY = 4, FAST = 5.5;
/** The first kind of line in `paving.json` that cars drive on, as in `engine/paving.ts`. */
const STREET = 3;
/** Spots tried for each home, before a kind has as many as the place has room for. */
const TRIES = 90;
/** Meters around a tree within which others make it a grove, and how many of them it takes. */
const GROVE = 35, TREES = 5;

/** What a map holds, ready to be asked about any spot. Everything is in meters east and north of the center: `solids` are rings, lines with half a width, or spots with a radius, each with what it is, and houses with how high they are (`tall`). `on` says whether the map draws houses at a spot, and `green` whether plants grow there. */
export function landOf({ solids, trees, fields, on = () => true, green = () => true }) {
  const span = (s) => { const [a, b, c, d] = boxOf(s.ring ?? (s.to ? [s.at, s.to] : [s.at])), r = s.r ?? 0; return [a - r, b - r, c + r, d + r]; };
  const solidsIn = gridOf(solids, span), treesIn = gridOf(trees, ({ at: [x, y] }) => [x, y, x, y]), fieldsIn = gridOf(fields, (f) => f.box), around = ([x, y], r) => [x - r, y - r, x + r, y + r];
  const off = ([x, y], { ring, at, to, r = 0 }) => { if (ring) return away([x, y], ring); if (!to) return hypot(x - at[0], y - at[1]) - r; const dx = to[0] - at[0], dy = to[1] - at[1], t = max(0, min(1, ((x - at[0]) * dx + (y - at[1]) * dy) / (dx * dx + dy * dy || 1))); return hypot(x - at[0] - dx * t, y - at[1] - dy * t) - r; };
  /** Meters from a spot to the closest solid of some kinds, up to `most`. Houses lower than `up` don't count. */
  const room = (p, most, kinds, up = 0) => { let free = most; for (const s of solidsIn(around(p, most))) if ((!kinds || kinds.includes(s.is)) && !(s.tall < up)) free = min(free, max(0, off(p, s))); return free; };
  const treesNear = (p, r) => [...treesIn(around(p, r))].map((t) => ({ ...t, far: hypot(t.at[0] - p[0], t.at[1] - p[1]) })).filter((t) => t.far < r).sort((a, b) => a.far - b.far);
  const wood = (p, r) => max(0, min(r, ...treesNear(p, r).map((t) => t.far)) - 0.5);
  /** The field at a spot, and how far its edge is. */
  const fieldAt = (p) => { const f = [...fieldsIn(around(p, 0.1))].find((f) => holds(f, ...p)); return f ? { ...f, deep: min(...f.rings.map((r) => beside(r, ...p))) } : null; };
  /** Whether nothing stands in the way from one spot to another. */
  const clear = ([ax, ay], [bx, by], wide, kinds) => { const n = Math.ceil(hypot(bx - ax, by - ay) / wide); for (let i = 1; i < n; i++) if (room([ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n], wide, kinds) < wide) return false; return true; };
  return { on, green, trees, fields, room, wood, treesNear, fieldAt, clear, grove: (t) => treesNear(t.at, GROVE).length >= TREES };
}

const HOUSES = ["wall", "model"], STREETS = ["road", "rail"], /** What stands in the way even of those who hop about on a path. */ HARD = [...HOUSES, ...STREETS, "lot", "water", "thing", "mast"], /** Where they can't stay either. */ BUSY = [...HARD, "stroll"], degrees = (dx, dy) => (round((atan2(dx, dy) * 180) / PI) + 360) % 360;
/**
 * Homes for every kind, as rows of `COLUMNS` in meters and degrees. `banks` are spots beside water: where to stand, and where the water is. `lawns` are outlines of parks and other grass, and `ways` lines with half a width that people walk along. `start` is where they set out, and which way they look there in degrees.
 * @returns {Record<string, number[][]>}
 */
export function homesFor(land, { banks = [], lawns = [], ways = [], start = null }, wanted = WANTED) {
  const { on, green, trees, fields, room, wood, treesNear, fieldAt, clear, grove } = land, grass = fields.filter((f) => GRASS.has(f.kind)), low = fields.filter((f) => LOW.has(f.kind)), meadows = fields.filter((f) => f.kind === KIND.meadow), tall = trees.filter((t) => t.tall >= 9), oaks = trees.filter((t) => t.oak && t.tall >= 14);
  let chance;
  const one = (list) => list[floor(chance() * list.length)], between = (a, b) => a + (b - a) * chance(), by = ([x, y], a, b) => { const turn = chance() * TAU, r = between(a, b); return [x + cos(turn) * r, y + sin(turn) * r]; };
  const within = (ring) => { const [a, b, c, d] = boxOf(ring); for (let i = 0; i < 12; i++) { const p = [between(a, c), between(b, d)]; if (inside(p, ring)) return p; } return null; };
  /** A spot at the edge of a field, `deep` meters inside it. */
  const atEdge = (f, deep) => { const r = f.rings[0], i = floor(chance() * r.length), a = r[i], b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]), t = chance(); if (l < 6) return null; const n = [((a[1] - b[1]) / l) * deep, ((b[0] - a[0]) / l) * deep], m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [1, -1].map((s) => [m[0] + n[0] * s, m[1] + n[1] * s]).find((p) => inside(p, r)) ?? null; };
  /** The way in which a bird can fly its round: over nothing that is as high as it flies. */
  const roundFrom = (kind, p, ways) => ways.find((way) => flightOf(kind, { x: p[0], y: p[1], room: 1, many: 1, up: 0, way: (way * PI) / 180, far: 0, high: 0 }).every(({ x, z, up }) => { const q = [x, -z]; return room(q, 5, HOUSES, up - 2) >= 5 && room(q, 12, ["mast"]) >= 12 && treesNear(q, 6).every((t) => t.tall + 1 < up); }));
  const allWays = () => { const from = floor(chance() * 12); return Array.from({ length: 12 }, (_, i) => ((i * 5 + from) % 12) * 30); };
  /** The room on a green spot outside the fields, or 0 where it is less than `least`. With `paths`, those who live there also hop about on paths and squares where no cars drive. */
  const small = (p, least, most, paths) => { if (fieldAt(p)) return 0; const r = min(room(p, most, paths && BUSY), wood(p, most)); return r >= least && softAround(p, r, paths) ? r : 0; };
  const softAround = ([x, y], r, paths) => [[x, y], ...[0, 1, 2, 3].map((i) => [x + cos((i * PI) / 2) * r * 0.8, y + sin((i * PI) / 2) * r * 0.8])].every((p) => green(p) || (paths && room(p, 1, ["path"]) === 0));
  /** A home for little ones on the ground whose cover is a tree, `high` meters up, if nothing of some kinds is in between. */
  const byTree = (p, { at }, paths, least, many, high, kinds) => { const r = small(p, least, 4, paths), dx = at[0] - p[0], dy = at[1] - p[1]; return r && clear(p, at, 0.4, kinds) && { p, room: r, many: many(), way: degrees(dx, dy), far: max(0.3, hypot(dx, dy) - 0.35), high }; };

  /** The home of each kind at a spot, if it suits: for deer in a field, for some birds and squirrels below a tree, and for starlings on grass. */
  const suits = {
    reh(p, streets) {
      const at = fieldAt(p);
      if (!at || !LOW.has(at.kind) || at.deep < 9 || room(p, 110, HOUSES) < 110 || room(p, streets, STREETS) < streets) return null;
      const r = min(at.deep - 2, room(p, 24) - 1, wood(p, 24) - 1);
      if (r < 8) return null;
      const cover = treesNear(p, 130).filter((t) => t.far > 14).slice(0, 12).find((t) => grove(t) && clear(p, t.at, 1.5));
      return cover && { p, room: r, many: one([1, 1, 2, 2, 3, 3, 4, 5]), way: degrees(cover.at[0] - p[0], cover.at[1] - p[1]), far: cover.far, high: 0 };
    },
    eichhoernchen: (p, t, paths) => byTree(p, t, paths, 0.9, () => one([1, 1, 1, 2]), 3, paths && HARD),
    kohlmeise: (p, t, paths) => byTree(p, t, paths, 0.8, () => one([1, 2, 2, 3]), min(5, t.tall * 0.6), HOUSES),
    rotkehlchen: (p, t, paths) => byTree(p, t, paths, 0.8, () => 1, min(2.5, t.tall * 0.5), HOUSES),
    star(p, least, many, paths) {
      const at = fieldAt(p);
      if (at ? at.kind !== KIND.meadow : !softAround(p, least, paths)) return null;
      const r = min(room(p, 16, paths && BUSY) - 0.5, wood(p, 16) - 0.5, at ? at.deep - 1 : 16), way = r >= least ? roundFrom("star", p, allWays()) : undefined;
      return way !== undefined && { p, room: r, many, way };
    },
    igel(p) { const r = small(p, 1.2, 6); return r && { p, room: r, many: 1 }; },
  };
  /** One try for each kind: a home, or nothing. */
  const tries = {
    reh() { const f = one(low), p = f && within(f.rings[0]); return p && suits.reh(p, 40); },
    igel() { const t = one(trees), p = t && by(t.at, 0.9, 3), house = p && room(p, 40, HOUSES); return house > 2 && house < 40 && room(p, 4, STREETS) >= 4 && suits.igel(p); },
    eichhoernchen() { const t = one(tall), p = t && by(t.at, 2, 4.5); return p && room(p, 5, STREETS) >= 5 && (room(p, 120, HOUSES) < 120 || grove(t)) && suits.eichhoernchen(p, t); },
    kohlmeise() { const t = one(trees), p = t && by(t.at, 2, 6); return p && t.tall > 3 && room(p, 80, HOUSES) < 80 && room(p, 2, STREETS) >= 2 && suits.kohlmeise(p, t); },
    rotkehlchen() { const t = one(trees), p = t && by(t.at, 1.4, 4); return p && (room(p, 60, HOUSES) < 60 || grove(t)) && room(p, 3, STREETS) >= 3 && suits.rotkehlchen(p, t); },
    star() { const lawn = lawns.length && chance() < 0.4, p = lawn ? within(one(lawns)) : meadows.length ? within(one(meadows).rings[0]) : null; return p && Boolean(fieldAt(p)) === !lawn && suits.star(p, 5, round(between(8, 24))); },
    turmfalke: () => onPost("turmfalke", 90, Infinity),
    schleiereule: () => onPost("schleiereule", 40, 260),
    graureiher() {
      const b = one(banks);
      if (!b || room(b.at, 45, HOUSES) < 45 || room(b.at, 12, STREETS) < 12 || room(b.at, 1, ["path", "lot", "thing"]) < 1 || wood(b.at, 3) < 2.5) return null;
      const f = fieldAt(b.at), way = degrees(b.water[0] - b.at[0], b.water[1] - b.at[1]);
      return (!f || f.kind === KIND.meadow) && roundFrom("graureiher", b.at, [way]) !== undefined && { p: b.at, room: max(0.8, min(4, room(b.at, 4))), many: 1, way };
    },
    hirschkaefer() {
      const t = one(oaks), p = t && by(t.at, 1.4, 4), r = p && small(p, 0.8, 3);
      return r && room(p, 40, HOUSES) >= 40 && { p, room: r, many: 1, way: floor(chance() * 360) };
    },
    tagpfauenauge() {
      const lawn = lawns.length && chance() < 0.3, f = lawn ? { rings: [one(lawns)] } : one(grass), p = f && atEdge(f, between(1, 6)), r = p && min(room(p, 4), wood(p, 4));
      return r >= 0.9 && room(p, 8, HOUSES) >= 8 && fieldAt(p)?.index === f.index && green(p) && { p, room: r, many: 1, way: floor(chance() * 360) };
    },
    hornisse() {
      const t = one(tall), p = t && by(t.at, 1.3, 2);
      return p && t.tall >= 12 && !fieldAt(p) && room(p, 60, HOUSES) >= 60 && { p, room: 1.1, many: one([1, 2, 2, 3]), up: between(1.8, 2.6), way: degrees(t.at[0] - p[0], t.at[1] - p[1]) };
    },
  };
  /** The same beside a way. `out` gives a spot so many meters from its edge, and on a way without cars a little of it lies on the way. */
  const below = (kind, most, least, far, high) => (out) => { const p = out(0.5, most), t = treesNear(p, far).find((t) => t.far >= least && t.tall >= high); return t && suits[kind](p, t, true); }, beside = {
    reh: (out) => suits.reh(out(26, 55), 26),
    igel: (out) => suits.igel(out(1.3, 4)),
    eichhoernchen: below("eichhoernchen", 4, 1.6, 12, 7),
    kohlmeise: below("kohlmeise", 3, 1.6, 15, 3),
    rotkehlchen: below("rotkehlchen", 3, 1.2, 12, 2),
    star: (out) => suits.star(out(1.5, 8), 1.6, round(between(4, 9)), true),
  };
  function onPost(kind, near, far) {
    const f = one(grass), p = f && atEdge(f, 1.3);
    if (!p || !green(p) || room(p, 1) < 1 || wood(p, 5) < 4 || room(p, near, HOUSES) < near || room(p, 5, STREETS) < 5 || (far < Infinity && room(p, far, HOUSES) >= far)) return null;
    const way = roundFrom(kind, p, allWays());
    return way !== undefined && { p, room: 1, many: 1, way };
  }

  /** The homes of each kind, and where they are. */
  const all = Object.fromEntries(Object.keys(wanted).map((kind) => [kind, []])), taken = gridOf([], ({ p }) => [...p, ...p]);
  /** Whether nobody of some kinds lives within so many meters. */
  const alone = ([x, y], apart, kinds) => { for (const { kind, p } of taken([x - apart, y - apart, x + apart, y + apart])) if (kinds.includes(kind) && hypot(p[0] - x, p[1] - y) < apart) return false; return true; };
  const take = (kind, h) => { all[kind].push(h); taken.add({ kind, p: h.p }); };
  // Whoever sets out where most people do sees somebody right away: some steps ahead, and beside the way so that they don't hide it themselves.
  chance = dice(3000);
  if (start) ahead: for (const kind of ["eichhoernchen", "kohlmeise", "rotkehlchen", "star"]) for (let n = 0; all[kind] && n < TRIES * 4; n++) {
    const way = (start.facing * PI) / 180 + between(0.13, 0.33) * one([1, -1]), far = between(10, 15), h = beside[kind](() => [start.at[0] + sin(way) * far, start.at[1] + cos(way) * far]);
    if (h && on(h.p) && clear(start.at, h.p, 0.5, [...HOUSES, "thing"])) { take(kind, h); break ahead; }
  }
  Object.entries(wanted).forEach(([kind, [most, apart]], i) => {
    // Every kind has numbers of its own, so a change to one leaves the others where they are.
    chance = dice(1000 + i);
    for (let n = 0; n < most * TRIES && all[kind].length < most; n++) {
      const h = tries[kind]();
      if (h && on(h.p) && alone(h.p, apart, [kind])) take(kind, h);
    }
  });
  chance = dice(2000);
  /** Somebody of one of the kinds beside a way at a spot, unless others live close by. The first that finds what it needs there gets it, and the kinds take their turn by how often each should come. */
  const settle = ([x, y], n, { is, r }, { town, apart, kinds }) => {
    if (!alone([x, y], apart, Object.keys(kinds)) || room([x, y], TOWN, HOUSES) < TOWN !== town) return;
    const turns = Object.entries(kinds).filter(([kind]) => all[kind]).map(([kind, [often]]) => [kind, chance() ** (1 / often)]).sort((a, b) => b[1] - a[1]);
    for (const [kind] of turns) if (alone([x, y], kinds[kind][1], [kind])) for (const side of chance() < 0.5 ? [1, -1] : [-1, 1]) {
      const h = beside[kind]((least, most) => { const far = r + between(least - (is === "path" ? min(r, 2) : 0), most); return [x + n[0] * side * far, y + n[1] * side * far]; });
      if (h && on(h.p)) return take(kind, h);
    }
  };
  let left = 0;
  for (const w of ways) {
    const { at: [ax, ay], to: [bx, by] } = w, l = hypot(bx - ax, by - ay), n = [(ay - by) / l, (bx - ax) / l];
    for (; left < l; left += EVERY) for (const met of MET) settle([ax + ((bx - ax) * left) / l, ay + ((by - ay) * left) / l], n, w, met);
    left -= l;
  }
  return Object.fromEntries(Object.entries(all).map(([kind, homes]) => [kind, homes.map(({ p, room, many, up = 0, way = 0, far = 0, high = 0 }) => [p[0], p[1], room, many, up, way, far, high])]));
}

/** Rows as the file holds them: tenths of a meter, and places as the change from the row before. */
export const packed = (rows) => { let x = 0, y = 0; return [...rows].sort((a, b) => a[0] - b[0]).flatMap(([e, n, room, many, up, way, far, high]) => { const [a, b] = [e, n].map((v) => round(v * 10)), row = [a - x, b - y, floor(room * 10), many, round(up * 10), way, round(far * 10), round(high * 10)]; [x, y] = [a, b]; return row; }); };

/** Pairs of numbers from a flat list, as `by` of them make a meter. `undo` does it for lists where each is the change from the one before. */
const pairs = (flat, by) => Array.from({ length: floor(flat.length / 2) }, (_, i) => [flat[i * 2] / by, flat[i * 2 + 1] / by]);
const along = (line, is, r) => line.slice(1).map((to, i) => ({ is, at: line[i], to, r }));

/** Everything on a place's map that an animal has to mind, for `landOf` and `homesFor`. */
export function mapOf(folder) {
  const { place, scene, files } = wholeOf(folder), raw = (name) => files[name] ?? (existsSync(join(folder, name)) ? readFileSync(join(folder, name)) : null), read = (name) => JSON.parse(raw(name) ?? "null"), to = metersFrom(place.center);
  const solids = [...tallHomesIn(scene).map((home) => ({ is: "wall", ...home })), ...scene.water.map((r) => ({ is: "water", ring: pairs(r, 2) })), ...scene.roads.flatMap(([wide, ...line]) => along(pairs(line, 2), "road", wide / 2)), ...(scene.decks ?? []).flatMap(([wide, ...line]) => along(Array.from({ length: line.length / 3 }, (_, i) => [line[i * 3] / 2, line[i * 3 + 1] / 2]), "road", wide / 2))], banks = [];
  // A model often has ground of its own around it, so its whole box counts.
  for (const m of scene.models ?? []) { const [a, b, c, d] = boxOf(cornersOf(m).map(([x, , y]) => [x / 10, y / 10])); solids.push({ is: "model", ring: [[a, b], [c, b], [c, d], [a, d]] }); }
  const stands = read("street-things.json") ?? NOTHING, spots = (list, is, r) => { for (const at of list ?? []) solids.push({ is, at, r }); };
  for (const k of Object.keys(NOTHING)) spots(stands[k]?.map(([x, y]) => [x / 10, y / 10]), "thing", 0.4);
  for (const k of LINES) for (const row of stands[k] ?? []) solids.push(...along(pairs(row.slice(HEADS[k]), 10), "thing", 0.6));
  const paving = read("paving.json"), rails = read("rails.json"), power = read("power.json");
  // Its streets are among the roads already.
  for (const [kind, wide, ...line] of paving?.lines ?? []) if (kind < STREET) solids.push(...along(undo(line, [10, 10]), "path", wide / 20));
  for (const r of paving?.squares ?? []) solids.push({ is: "path", ring: undo(r[1], [10, 10]) });
  // Where made-up people walk up and down all day. The room around a home comes on top.
  for (const line of read("strolls.json")?.ways ?? []) solids.push(...along(undo(line, [10, 10]), "stroll", 0.6));
  for (const [, ...line] of read("parking.json")?.lots ?? []) solids.push({ is: "lot", ring: undo(line, [10, 10]) });
  for (const [, ...line] of rails?.tracks ?? []) solids.push(...along(undo(line, [10, 10, 100]), "rail", 3));
  spots(power?.pylons.map((p) => to(p.at)), "mast", 6);
  for (const [a, b] of power?.spans ?? []) solids.push({ is: "mast", at: to(power.pylons[a].at), to: to(power.pylons[b].at), r: 8 });
  for (const t of read("turbines.json")?.turbines ?? []) solids.push({ is: "mast", at: to(t.at), r: t.rotor / 2 });
  // On roofs the house counts already. In a field each row of modules is in the way.
  for (const { mount, at, turn, pieces } of read("solar.json")?.areas ?? []) if (mount === "table" || mount === "carport") {
    const [x, y] = to(at), c = cos((turn * PI) / 180), s = sin((turn * PI) / 180);
    for (const [a, b, d, e] of pieces) solids.push({ is: "thing", ring: [[a, b], [d, b], [d, e], [a, e]].map(([u, v]) => [x + (u * c - v * s) / 10, y + (u * s + v * c) / 10]) });
  }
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
  const walk = place.walk ?? place.view;
  return { place, solids, trees, banks, start: walk && { ...walk, at: to(walk.at) }, ways: solids.filter(({ is, to, r }) => to && (is === "path" || is === "stroll" || (is === "road" && r < FAST))), lawns: scene.green.map((r) => pairs(r, 2)).filter((r) => { const [a, b, c, d] = boxOf(r); return c - a > 25 && d - b > 25; }), fields: fields ? readFields(fields).map(({ index, kind, rings, box: [w, n, e, s] }) => ({ index, kind, rings: rings.map(north), box: [w, -s, e, -n] })) : [], ...(place.draws && { on: drawnIn(folder, place).on }) };
}

/** Whether plants grow at a spot, from the infrared photo that `npm run ground` leaves in `.cache/`, or null where a place has none. */
export async function greenOf(folder) {
  const from = savedIn("ground", folder.split(/[\\/]/).slice(-2));
  if (!from) return null;
  const { size, side, across, level, lawn } = GREEN, many = SHARP_LEVELS[level].across ** 2, { files } = JSON.parse(readFileSync(join(from, "index.json"), "utf8")), tiles = new Map();
  for (const name of files.filter((n) => n.startsWith(`${level}_`))) {
    const [, x, z] = name.split("_").map(Number), bytes = readFileSync(join(from, `${name}.bin`)), all = unpackTiles(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)).slice(many);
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
  const { place, banks, lawns, ways, start, ...map } = mapOf(folder), green = await greenOf(folder), homes = homesFor(landOf({ ...map, ...(green && { green }) }), { banks, lawns, ways, start }), list = Object.entries(homes).filter(([, rows]) => rows.length);
  if (!list.length) return say(`${place.name} has no spot that suits an animal, so none lives there.`);
  writeFileSync(join(folder, "fauna.json"), `{\n "source": ${JSON.stringify(SOURCE)}, "license": "ODbL-1.0", "read": "${new Date().toISOString().slice(0, 10)}",\n "homes": {\n${list.map(([kind, rows]) => `  ${JSON.stringify(kind)}: ${JSON.stringify(packed(rows))}`).join(",\n")}\n }\n}\n`);
  if (!green) say("There is no infrared photo from `npm run ground --plants`, so some animals may stand on asphalt.");
  say(`${place.name}: ${list.map(([kind, rows]) => `${rows.length} ${kind}`).join(", ")}.`);
}
