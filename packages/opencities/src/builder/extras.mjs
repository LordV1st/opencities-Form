// Small things that someone adds to a spot by hand, in extras/<name>.json: signs, benches, fences, trees, a mound of earth.
// Each file holds everything about one spot, in latitude and longitude, and no command writes over it. `apart.mjs` puts them on the map
// when the site is built, so nothing that a command made has to be changed for them. See "Add a sign, a bench or a fence" in AGENTS.md.
import { groundOf } from "../engine/hills.ts";
import { handmade, PARTS } from "../engine/relief.ts";
import { FENCES } from "../engine/fences.ts";
import { faceOf, SIGNS } from "../engine/street-signs.ts";
import { LOOKS, SHAPES, shapeIn, tallOf, withShape } from "../engine/tree-shapes.mjs";
import { boxOf, inside, METERS } from "./geo.mjs";

/** Meters east and north of the middle of a place. */
export const metersFrom = ([lat0, lon0]) => { const kx = METERS * Math.cos((lat0 * Math.PI) / 180); return ([lat, lon]) => [(lon - lon0) * kx, (lat - lat0) * METERS]; };
const modulo = (n, by) => ((n % by) + by) % by, tenths = (p) => p.map((v) => Math.round(v * 10)), turned = (facing = 0) => modulo(Math.round(facing), 360);

/** How each kind of thing is written in `street-things.json`, from its spot in tenths of a meter and its entry. */
const ROWS = {
  lamps: (at, { facing, tall = 4 }) => [...at, turned(facing), tall],
  benches: (at, { facing, back = true }) => [...at, turned(facing), back ? 1 : 0],
  tables: (at, { facing }) => [...at, turned(facing)],
  bins: (at) => at,
  letters: (at, { facing }) => [...at, turned(facing)],
  bollards: (at, { striped }) => [...at, striped ? 1 : 0],
  boards: (at, { facing, name = "" }) => [...at, turned(facing), name],
  signs: (at, { facing, plates }) => [...at, turned(facing), ...plates],
};
export const THINGS = Object.keys(ROWS);
/** The lists that `street-things.json` has besides, and an empty file for a place without one. */
const OTHERS = ["usual", "guides", "signals"];
export const NOTHING = Object.fromEntries([...THINGS, ...OTHERS].map((k) => [k, []]));
/** The file `street-things.json` with the things of all extras. Its own things stay, except inside the outlines of `clear.things`. */
export function thingsWith(file, extras, center) {
  const to = metersFrom(center), out = { ...file }, holes = extras.flatMap((x) => x.clear?.things ?? []).map((r) => r.map((p) => to(p).map((v) => v * 10)));
  if (holes.length) for (const k of [...THINGS, "usual", "guides"]) out[k] = file[k].filter((t) => !holes.some((r) => inside(t, r)));
  for (const k of THINGS) { const mine = extras.flatMap((x) => x[k] ?? []); if (mine.length) out[k] = [...out[k], ...mine.map((t) => ROWS[k](tenths(to(t.at)), t))]; }
  const fences = extras.flatMap((x) => x.fences ?? []);
  return fences.length ? { ...out, fences: fences.map(({ line, kind = "wires", tall = 1.2 }) => [Object.keys(FENCES).indexOf(kind), Math.round(tall * 10), ...line.flatMap((p) => tenths(to(p)))]) } : out;
}

/**
 * The trees of `trees.bin` without those inside `clear.trees`, and with those of `trees`. One that stands there already, within `near` meters, only gets the shape.
 * A tree looks the way it does because of its number in the list. So one that goes leaves a gap, and a new one takes the next free number that has the
 * look of its spot. This way no tree anywhere in the city changes because of another one.
 */
export function treesWith(trees, extras, center) {
  const to = metersFrom(center), holes = extras.flatMap((x) => x.clear?.trees ?? []).map((r) => r.map((p) => to(p))), out = [...trees], first = trees.length / 3;
  for (let i = 0; i < out.length; i += 3) if (holes.some((r) => inside([out[i] / 2, out[i + 1] / 2], r))) out.fill(0, i, i + 3);
  for (const { at, tall, shape = "usual", near = 1 } of extras.flatMap((x) => x.trees ?? [])) {
    const [e, n] = to(at).map((v) => Math.round(v * 2)), kind = SHAPES.indexOf(shape);
    let i = 0;
    while (i < out.length && (!out[i + 2] || Math.hypot(out[i] - e, out[i + 1] - n) > near * 2)) i += 3;
    if (i < out.length) { if (shapeIn(out[i + 2]) !== kind) out[i + 2] = withShape(tallOf(out[i + 2]), kind); continue; }
    let k = first + modulo(modulo(e * 31 + n, LOOKS) - first, LOOKS);
    while (out[k * 3 + 2]) k += LOOKS;
    while (out.length < k * 3) out.push(0);
    out.splice(k * 3, 3, e, n, withShape(Math.round(tall * 10), kind));
  }
  return Int16Array.from(out);
}

/** How far a point is from an outline, or 0 inside it. */
function apartFrom(p, ring) {
  if (inside(p, ring)) return 0;
  return Math.min(...ring.map(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - p[0], ay + dy * t - p[1]); }));
}
/**
 * The ground of `scene.json` with what the extras raise, lower or level. `drawn` is the same ground with its finer heights, from `hillsIn`.
 * Only the squares that change get heights of their own, one every 2 meters, which the viewer already knows from embankments.
 */
export function groundWith(hills, extras, center, drawn = hills) {
  const patches = extras.flatMap((x) => x.ground ?? []);
  if (!patches.length) return hills;
  const { half, across, fine } = hills, step = (2 * half) / (across - 1) / PARTS, to = metersFrom(center), own = handmade(hills), touched = new Set();
  if (fine && fine.across !== PARTS) throw new Error(`Extras can't change the ground here, because its fine squares have ${fine.across} heights along a side and not ${PARTS}.`);
  let up = groundOf(drawn);
  for (const { outline, by = 0, level, over = 2 } of patches) {
    const ring = outline.map(to), was = up, middle = level ? ring.reduce((s, [x, y]) => s + was(x, -y), 0) / ring.length : 0, [x0, y0, x1, y1] = boxOf(ring);
    up = (x, z) => { const h = was(x, z), off = Math.min(1, apartFrom([x, -z], ring) / over), much = 1 - off * off * (3 - 2 * off); return off < 1 ? h + ((level ? middle - h : 0) + by) * much : h; };
    // A square takes its east and south side from its neighbors, so the ones to the west and north of a change get their own heights too.
    const [p0, p1] = [x0 - over, x1 + over].map((x) => (x + half) / step), [q0, q1] = [-y1 - over, -y0 + over].map((z) => (z + half) / step);
    for (let j = Math.floor(q0 / PARTS) - 1; j <= Math.floor(q1 / PARTS); j++) for (let i = Math.floor(p0 / PARTS) - 1; i <= Math.floor(p1 / PARTS); i++) if (i >= 0 && j >= 0 && i < across - 1 && j < across - 1) touched.add(j * across + i);
  }
  // The corners of the large squares stay in the list for the whole map. They only move by as much as the extras say, because relief.json counts from them.
  const seen = groundOf(drawn), corners = [];
  hills.steps.reduce((sum, v, k) => (corners[k] = sum + v), 0);
  for (const k of touched) {
    const [x, z] = [k % across, Math.floor(k / across)].map((v) => v * PARTS * step - half);
    corners[k] += Math.round((up(x, z) - seen(x, z)) * 10);
    own.set(k, Float32Array.from({ length: PARTS * PARTS }, (_, n) => (n ? up(x + (n % PARTS) * step, z + Math.floor(n / PARTS) * step) : corners[k] / 10)));
  }
  const squares = [], heights = [], changes = (list) => list.map((v, i) => v - (list[i - 1] ?? 0));
  for (const [k, list] of [...own].sort((a, b) => a[0] - b[0])) { squares.push(k); heights.push(...Array.from(list, (h) => Math.round(h * 10))); }
  return { ...hills, steps: changes(corners), fine: { across: PARTS, squares: changes(squares), steps: changes(heights) } };
}

const KEYS = ["id", "name", "by", "checked", "sources", "notes", "credit", "find", "clear", "trees", "ground", "fences", ...THINGS];
/** What is wrong with a file of extras, in words that say how to put it right. */
export function checkExtras(x, file, { center, reach }) {
  const bad = [], to = metersFrom(center), text = (v, most) => typeof v === "string" && v.length > 0 && v.length <= most, link = (v) => text(v, 500) && /^https:\/\/\S+$/.test(v);
  const on = (at) => Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && to(at).every((v) => Math.abs(v) < reach), between = (v, a, b) => typeof v === "number" && v >= a && v <= b, ring = (r) => Array.isArray(r) && r.length > 2 && r.every(on);
  const each = (name, list, wrong) => { if (list === undefined) return; if (!Array.isArray(list)) return void bad.push(`"${name}" must be a list`); list.forEach((t, i) => { const m = wrong(t ?? {}); if (m) bad.push(`"${name}" ${i + 1} ${m}`); }); };
  if (`${x.id}.json` !== file) bad.push('"id" must match the name of the file');
  for (const k of Object.keys(x)) if (!KEYS.includes(k)) bad.push(`"${k}" isn't something extras can have. They have ${KEYS.join(", ")}`);
  if (!text(x.name, 80)) bad.push('needs a "name", so people know which spot it is');
  if (!text(x.by, 39)) bad.push('needs "by", the GitHub username of whoever added it');
  if (!/^\d{4}-\d\d-\d\d$/.test(x.checked ?? "")) bad.push('needs the day it was "checked", such as "2026-12-28"');
  if (!(Array.isArray(x.sources) && x.sources.length && x.sources.every(link)) && !text(x.notes, 1000)) bad.push('needs "sources" with links to pages that say so, or "notes" about the own photo or visit that shows it');
  for (const k of THINGS) each(k, x[k], (t) => !on(t.at) ? 'needs "at" with a latitude and longitude on the map' : ["bins", "bollards"].includes(k) || between(t.facing, 0, 359) ? "" : 'needs "facing", the compass direction it looks at, from 0 to 359');
  each("lamps", x.lamps, (t) => (t.tall === undefined || between(t.tall, 2.5, 16) ? "" : "can be 2.5 to 16 meters \"tall\""));
  each("signs", x.signs, (t) => (!Array.isArray(t.plates) || !t.plates.length ? 'needs its "plates" from top to bottom, such as ["274-30"]' : t.plates.filter((p) => !text(p, 120) || !SIGNS[faceOf(p)[0]]).map((p) => `has the plate ${JSON.stringify(p)}, which can't be drawn yet. Add it to engine/street-signs.ts`).join(", ")));
  each("fences", x.fences, (t) => (!Array.isArray(t.line) || t.line.length < 2 || !t.line.every(on) ? 'needs a "line" of two or more spots on the map' : t.kind !== undefined && !Object.hasOwn(FENCES, t.kind) ? `can be of these kinds: ${Object.keys(FENCES).join(", ")}` : t.tall !== undefined && !between(t.tall, 0.3, 6) ? 'can be 0.3 to 6 meters "tall"' : ""));
  each("trees", x.trees, (t) => (!on(t.at) ? 'needs "at" with a latitude and longitude on the map' : !between(t.tall, 1, 60) ? 'needs to be 1 to 60 meters "tall"' : t.shape !== undefined && !SHAPES.includes(t.shape) ? `can have these shapes: ${SHAPES.join(", ")}` : t.near !== undefined && !between(t.near, 0, 10) ? 'can be 0 to 10 meters "near" the tree that stands there already' : ""));
  each("ground", x.ground, (t) => (!ring(t.outline) ? 'needs an "outline" of three or more spots on the map' : !t.level && !t.by ? 'needs "by", how many meters it goes up, or "level" to make it flat' : (t.by !== undefined && !between(t.by, -10, 10)) || (t.over !== undefined && !between(t.over, 0.5, 30)) ? 'can go up or down 10 meters "by", "over" 0.5 to 30 meters' : ""));
  for (const [k, list] of Object.entries(x.clear ?? {})) if (["trees", "things"].includes(k)) each(`clear.${k}`, list, (r) => (ring(r) ? "" : "needs an outline of three or more spots on the map")); else bad.push(`"clear" can only hold "trees" and "things"`);
  each("credit", x.credit, (s) => (text(s.name, 200) && link(s.url) && text(s.license, 100) && text(s.used, 400) && (s.german === undefined || (Array.isArray(s.german) && s.german.length === 2 && s.german.every((v) => text(v, 400)))) ? "" : 'needs "name", "url", "license" and "used", as in "sources" of place.json. "german" can add the name and the use in German'));
  if (x.find && !(text(x.find.kind, 40) && on(x.find.at) && (x.find.far === undefined || between(x.find.far, 50, 2000)))) bad.push('"find" needs the "kind" of place, such as "Spielplatz", and "at". "far" can say from how many meters people look at it, 50 to 2000');
  return bad;
}
