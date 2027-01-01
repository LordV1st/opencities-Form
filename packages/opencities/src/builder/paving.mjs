// Streets, paths and what is painted on them, for the sharp ground. The lines come from OpenStreetMap, and where a land
// register shares its streets, their real edges come from there.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { ringsOf } from "./areas.mjs";
import { drawnIn } from "./drawn.mjs";
import { readExtract } from "./extract.mjs";
import { area, inside, METERS, simplify } from "./geo.mjs";
import { edgeLines, paintAlong, photoOf, ZEBRA } from "./markings.mjs";

/** The kinds of ways, from the ones painted first to the ones on top. The viewer has a color for each. */
export const KINDS = ["path", "track", "service", "street", "main", "motorway"];
const KIND = { path: 0, footway: 0, cycleway: 0, bridleway: 0, steps: 0, track: 1, service: 2, unclassified: 3, residential: 3, living_street: 3, tertiary: 4, tertiary_link: 4, secondary: 4, secondary_link: 4, primary: 4, primary_link: 4, trunk: 5, trunk_link: 5, motorway: 5, motorway_link: 5 };
/** Typical widths in meters, where neither the map nor the register knows better. */
const WIDE = { path: 1.6, footway: 1.8, cycleway: 2.2, bridleway: 1.6, steps: 2, track: 2.8, service: 3.5, unclassified: 3.5, residential: 5.5, living_street: 5, motorway: 15, trunk: 11 };
/** One lane, and the ring of a roundabout, where trucks need more room. */
const LANE = 3.25, FAST = 3.75, ROUND = 6.5;
/** A traffic island larger than this, in square meters, is the middle of a roundabout. Those are planted, and the photo shows it. */
const PLANTED = 60;
/** How sure the photo has to be of a zebra crossing where the map has a crossing of some kind. */
const MAYBE = 0.3;
/** The longest gap in a line, in meters, that trees and shade explain. */
const HIDDEN = 60;
/** Meters from the middle of a road within which the register's edges are looked for. */
const FAR = 14, CELL = 25;

/** What the ground is made of, by number. The viewer draws a surface for each, and 0 is left to the photo. `CURB` is added for a street with a curb on both sides. */
export const MADE = { asphalt: 1, stones: 2, gravel: 3, pavers: 4, setts: 5 }, CURB = 10;
const SURFACE = { asphalt: 1, chipseal: 1, concrete: 1, "concrete:plates": 1, "concrete:lanes": 1, paving_stones: 2, bricks: 2, compacted: 3, gravel: 3, fine_gravel: 3, pebblestone: 3, unpaved: 3, grass_paver: 4, sett: 5, cobblestone: 5, unhewn_cobblestone: 5, grass: 0, dirt: 0, ground: 0, earth: 0, mud: 0, sand: 0, wood: 0, woodchips: 0 };
/** How many ways of a kind have to say what they are made of before the others are taken to be the same, and within how many meters the nearest one is asked first. */
const SURE = 8, NEAREST = 400;

/** A width in meters. Some are given in feet, as 20' or 20 ft. */
const number = (t) => { const text = String(t ?? ""), n = Number.parseFloat(text.replace(",", ".")) * (/'|ft|feet/.test(text) ? 0.3048 : 1); return n > 0 && n < 40 ? n : null; };
const inTown = (t) => /^(50|30|20|10|7|5|walk)$/.test(t.maxspeed ?? "") || /urban|zone/i.test(`${t["maxspeed:type"]} ${t["source:maxspeed"]} ${t["zone:traffic"]}`) || /^(residential|living_street)$/.test(t.highway);
const middleOf = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

/** Answers how far the register's street reaches to both sides of a spot, or null. `plots` are lists of rings in meters. */
export function edgesOf(plots) {
  const cells = new Map();
  for (const rings of plots) for (const r of rings) r.forEach((a, i) => {
    const b = r[(i + 1) % r.length];
    for (let x = Math.floor(Math.min(a[0], b[0]) / CELL); x <= Math.floor(Math.max(a[0], b[0]) / CELL); x++) for (let y = Math.floor(Math.min(a[1], b[1]) / CELL); y <= Math.floor(Math.max(a[1], b[1]) / CELL); y++) { const k = `${x},${y}`, l = cells.get(k); if (l) l.push([a, b]); else cells.set(k, [[a, b]]); }
  });
  const reach = ([x, y], [dx, dy]) => {
    let best = Infinity, crossed = 0;
    const seen = new Set();
    for (let i = Math.floor((x - FAR) / CELL); i <= Math.floor((x + FAR) / CELL); i++) for (let j = Math.floor((y - FAR) / CELL); j <= Math.floor((y + FAR) / CELL); j++) for (const s of cells.get(`${i},${j}`) ?? []) {
      if (seen.has(s)) continue;
      seen.add(s);
      const [a, b] = s, ex = b[0] - a[0], ey = b[1] - a[1], det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-9) continue;
      const t = ((a[0] - x) * ey - (a[1] - y) * ex) / det, u = ((a[0] - x) * dy - (a[1] - y) * dx) / det;
      if (t > 0 && u >= 0 && u < 1) { best = Math.min(best, t); crossed++; }
    }
    return best <= FAR ? best : null;
  };
  return (at, way) => { const l = reach(at, [-way[1], way[0]]), r = reach(at, [way[1], -way[0]]); return l && r ? [l, r] : null; };
}

/** How wide a road is, in meters. `free` is the register's width around it, which in a town holds the sidewalks too. */
export function widthOf(t, free) {
  const own = number(t.width);
  if (own) return own;
  if (t.junction === "roundabout" && KIND[t.highway] > 2) return ROUND;
  const kind = KIND[t.highway], lanes = Number.parseInt(t.lanes ?? "", 10) || 0;
  if (kind < 3) return WIDE[t.highway];
  if (kind === 3) {
    const typical = t.highway !== "unclassified" ? WIDE[t.highway] : lanes > 1 || inTown(t) ? 5.5 : WIDE.unclassified;
    return free ? Math.max(3, Math.min(typical, free > 6.5 ? free - 2 : free)) : typical;
  }
  const typical = kind === 5 ? (/_link$/.test(t.highway) ? 6 : WIDE[t.highway]) : Math.max(1, lanes || (t.oneway === "yes" ? 1 : 2)) * LANE + (t.oneway === "yes" ? 1 : 0);
  // Outside a town, the register draws the asphalt itself.
  return free && Math.abs(free - typical) < (kind === 5 ? 4 : 1.6) ? free : typical;
}

/** A line's points with how far along each is. */
const measured = (line) => { let s = 0; return line.map((p, i) => [p, (s += i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0)]); };
/** The part of a line between two distances, moved `off` meters to its right. */
export function part(line, from, to, off = 0) {
  const all = measured(line), out = [], long = all[all.length - 1][1];
  const at = (s) => { const i = Math.max(1, all.findIndex(([, d]) => d >= s)), [[a, d0], [b, d1]] = [all[i - 1], all[i]], t = d1 > d0 ? (s - d0) / (d1 - d0) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  [from, to] = [Math.max(0, from), Math.min(long, to)];
  if (to - from < 0.5) return [];
  out.push(at(from), ...all.filter(([, d]) => d > from + 0.01 && d < to - 0.01).map(([p]) => p), at(to));
  if (!off) return out;
  return out.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + ((b[1] - a[1]) / l) * off, p[1] - ((b[0] - a[0]) / l) * off]; });
}

/** What the map says a way is made of, or null. "Paved" alone is asphalt on a street and stones on a path. */
export function madeOf(t) {
  if (t.surface === "paved") return KIND[t.highway] > 2 ? MADE.asphalt : MADE.stones;
  if (t.surface !== undefined) return SURFACE[t.surface] ?? null;
  return { grade1: MADE.asphalt, grade2: MADE.gravel, grade3: 0, grade4: 0, grade5: 0 }[t.tracktype] ?? null;
}
/** Answers what a way with its `tags` and its `line` in meters is made of. Where the map doesn't say, it is the same as the nearest way of its kind, then what most of its kind in this place are, and streets are asphalt. */
export function madeIn(ways) {
  const kindOf = (t) => (t.highway === "service" && t.service ? `service ${t.service}` : t.highway), kinds = new Map();
  for (const { tags, line } of ways) {
    const made = madeOf(tags);
    if (made === null || !line.length) continue;
    for (const kind of new Set([kindOf(tags), tags.highway])) { const own = { made, at: line[line.length >> 1] }, l = kinds.get(kind); if (l) l.push(own); else kinds.set(kind, [own]); }
  }
  const nearest = (kind, line) => { const [x, y] = line[line.length >> 1]; let best = null, near = NEAREST; for (const { made, at } of kinds.get(kind) ?? []) { const far = Math.hypot(at[0] - x, at[1] - y); if (far < near) { near = far; best = made; } } return best; };
  const usual = (kind) => { const own = new Map(), all = kinds.get(kind) ?? []; for (const { made } of all) own.set(made, (own.get(made) ?? 0) + 1); return all.length >= SURE ? [...own].sort((a, b) => b[1] - a[1])[0][0] : null; };
  return ({ tags: t, line }) => madeOf(t) ?? (KIND[t.highway] > 3 ? MADE.asphalt : nearest(kindOf(t), line) ?? nearest(t.highway, line) ?? (KIND[t.highway] === 3 && t.highway !== "living_street" ? MADE.asphalt : usual(kindOf(t)) ?? usual(t.highway) ?? (KIND[t.highway] === 1 ? 0 : MADE.stones)));
}

/** The ways that are painted, each with its `kind` and how `wide` it is. */
export function measureRoads({ ways, plots = [] }) {
  const edges = plots.length ? edgesOf(plots) : () => null;
  const roads = ways.filter((w) => KIND[w.tags.highway] !== undefined && w.line.length > 1 && w.tags.area !== "yes" && !/^(yes|building_passage|culvert)$/.test(w.tags.tunnel ?? ""));
  for (const w of roads) {
    const { tags: t, line } = w, free = [];
    if (KIND[t.highway] > 2) for (const [i, b] of line.entries()) { if (!i) continue; const a = line[i - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 6) continue; for (let s = 3; s < l; s += 15) { const e = edges([a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l], [(b[0] - a[0]) / l, (b[1] - a[1]) / l]); if (e && Math.abs(e[0] - e[1]) < 5) free.push(e[0] + e[1]); } }
    w.wide = widthOf(t, free.length ? middleOf(free) : null);
    w.kind = KIND[t.highway];
  }
  return roads;
}

export const isBridge = (t) => Boolean(t.bridge && t.bridge !== "no");
const lanesOf = (t) => Number.parseInt(t.lanes ?? "", 10) || (t.oneway === "yes" ? 1 : 2);
const isZebra = (t) => t.highway === "crossing" && (t.crossing === "zebra" || t.crossing_ref === "zebra" || /^zebra/.test(t["crossing:markings"] ?? ""));
/** Whether the map says that a crossing has paint, but not which. It can be a zebra crossing, or just a spot to cross. */
const isUnclear = (t) => t.highway === "crossing" && !isZebra(t) && t.crossing !== "traffic_signals" && !/^(no|surface)$/.test(t["crossing:markings"] ?? "") && (Boolean(t["crossing:markings"]) || /^(marked|uncontrolled)$/.test(t.crossing ?? ""));
/** The way a road runs at one of its points, as a unit vector. */
const along = (line, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const isRound = (t) => t.junction === "roundabout";
/** Whether a road can have lines along it. Quiet streets rarely do, so there the map or the photo has to say so. */
const lined = ({ tags: t, kind, wide }) => !isBridge(t) && wide >= 3 && (isRound(t) ? kind > 2 && kind < 5 : t.lane_markings !== "no" && (kind === 4 || (kind === 3 && (t.lane_markings === "yes" || TURNS.some(([k]) => t[k]) || (t.highway === "unclassified" && lanesOf(t) > 1)))));

/** The tags with the arrows of each lane, and whether they are for the way along the line (1) or against it (-1). */
const TURNS = [["turn:lanes", 1], ["turn:lanes:forward", 1], ["turn:lanes:backward", -1]];
/** An arrow's directions as one number: 1 for left, 2 for straight on and 4 for right. */
const turnsOf = (text) => text.split(";").reduce((n, d) => n | (/^(slight_|sharp_)?left$/.test(d) ? 1 : d === "through" ? 2 : /^(slight_|sharp_)?right$/.test(d) ? 4 : 0), 0);

/** The lanes with arrows on them: how far each is to the right of the middle line, which way it goes, and its arrow. */
export function arrowLanes({ tags: t, wide }) {
  const all = lanesOf(t);
  return TURNS.flatMap(([key, way]) => {
    if (!t[key] || (key === "turn:lanes" && t.oneway !== "yes")) return [];
    const own = t[key].split("|"), whole = Math.max(all, own.length);
    // Whoever drives keeps to the right, so the lanes of the other way come first.
    return own.map((d, i) => ({ way, turns: turnsOf(d), off: way * ((whole - own.length + i + 0.5) / whole - 0.5) * wide })).filter((l) => l.turns);
  });
}

/** The lines of a German motorway, in meters to the right of the map's line: from `left` one for each lane, up to `right`. The map draws the middle of the lanes that go on, so a lane that only leads in or out lies to their right. */
function fastLanes(t) {
  const lanes = lanesOf(t), through = Math.max(1, lanes - (t["turn:lanes"] ?? "").split("|").filter((d) => /merge_to|right|left/.test(d) && !/through/.test(d)).length), left = (-through * FAST) / 2;
  return { left, right: left + lanes * FAST };
}

/** How far a spot is from a line. */
const gapTo = ([x, y], line) => { let least = Infinity; for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); least = Math.min(least, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } return least; };

/** The parts of a line that lie beside the asphalt of all these motorways, to about 3 m. */
function beside(line, fast) {
  const at = measured(line), long = at.at(-1)?.[1] ?? 0, near = fast.filter((w) => gapTo(line[0] ?? [0, 0], w.line) < long + 20).map((w) => [w.line, Math.max(w.wide / 2, fastLanes(w.tags).right) + 0.5]);
  if (!near.length || long < 1) return [line];
  const steps = Math.ceil(long / 3), free = Array.from({ length: steps }, (_, i) => { const [a, b] = part(line, (i * long) / steps, ((i + 1) * long) / steps); return near.every(([l, half]) => gapTo([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l) > half); }), out = [];
  for (let i = 0; i < steps; i++) if (free[i]) { let to = i; while (free[to + 1]) to++; out.push(part(line, (i * long) / steps, ((to + 1) * long) / steps)); i = to; }
  return out;
}

/** Whether one of a city's `decks`, as scene.json has them in half meters, carries a line from end to end. */
export function carried(decks, line) {
  const all = decks.map(([, ...d]) => Array.from({ length: d.length / 3 }, (_, i) => [d[i * 3] / 2, d[i * 3 + 1] / 2]));
  const off = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y); };
  return all.some((deck) => line.every((p) => deck.some((b, i) => i && off(p, deck[i - 1], b) < 3)));
}

/** Everything painted on the ground, from the map's `ways` and `nodes`, its traffic `islands` and the register's `plots`, all in meters east and north. `paint` answers what a photo shows on a road: the `lines` along it, which share of it was `seen`, and how far out its `edges` are, and `raised` whether the city has a bridge in the air along a line. */
export function pave({ ways, nodes = [], islands = [], plots = [], paint = () => null, raised = () => true }) {
  const lines = [], marks = [], arrows = [], arms = new Map(), on = new Map(), roads = measureRoads({ ways, plots }), made = madeIn(ways);
  for (const w of roads) {
    if (w.kind > 2) w.nodes.forEach((n, i) => { const a = arms.get(n) ?? arms.set(n, { n: 0, main: 0, half: 0 }).get(n), k = i && i < w.nodes.length - 1 ? 2 : 1; a.n += k; if (w.kind > 3) a.main += k; a.half = Math.max(a.half, w.wide / 2); });
    w.nodes.forEach((n, i) => { if (w.kind > 2) on.set(n, [...(on.get(n) ?? []), [w, i]]); });
  }
  const fast = roads.filter((w) => /^(motorway|trunk)$/.test(w.tags.highway) && !isBridge(w.tags));
  const mark = (wide, dash, gap, line) => { if (line.length > 1) marks.push([wide, dash, gap, line]); };
  // Two roads side by side see the same line. It is painted once.
  const known = new Set(), spots = (line, near) => measured(line).flatMap(([p, d], i, all) => { if (!i) return []; const [a, d0] = all[i - 1], n = Math.max(1, Math.round((d - d0) / 0.5)); return Array.from({ length: n }, (_, k) => [a[0] + ((p[0] - a[0]) * (k + 0.5)) / n, a[1] + ((p[1] - a[1]) * (k + 0.5)) / n]); }).map(([x, y]) => near(Math.floor(x / 0.5), Math.floor(y / 0.5)));
  const twice = (line) => { const l = spots(line, (x, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (known.has(`${x + a},${y + b}`)) return 1; return 0; }); return l.reduce((n, v) => n + v, 0) > l.length / 2; };
  const hints = [], zebras = nodes.filter((n) => isZebra(n.tags)).map((n) => n.at);
  const waits = new Set(nodes.filter((n) => /^(give_way|stop|traffic_signals)$/.test(n.tags.highway)).map((n) => n.id));
  for (const w of roads) {
    const { tags: t, line, kind, wide } = w;
    // The viewer draws raised bridges itself, as roads in the air. A road over a pipe or a ditch lies on the ground, though the map calls it a bridge.
    if (isBridge(t) && kind > 2 && raised(line)) continue;
    lines.push([kind, wide, line, made(w) + ((kind === 3 || kind === 4) && inTown(t) && t.highway !== "living_street" ? CURB : 0)]);
    const at = measured(line), long = at[at.length - 1][1], stops = (least, room) => [0, ...w.nodes.flatMap((n, i) => (least(arms.get(n)) ? [at[i][1] - arms.get(n).half - room, at[i][1] + arms.get(n).half + room] : [])), long];
    // Lines stop where main roads meet, and carry on past a side street.
    const cuts = kind > 2 ? stops((a) => a?.main > 2, 1.5) : [], lanes = lanesOf(t), town = inTown(t);
    if (kind === 5 && t.lane_markings !== "no" && !t.junction && wide >= 5.5) {
      // The left edge, lanes, and a hard shoulder on the right. A ramp's own lines start where it leaves the asphalt of the motorway, though the map leads it to the middle.
      const { left } = fastLanes(t), ramp = /_link$/.test(t.highway);
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let k = 0; k <= lanes; k++) { const l = part(line, cuts[i], cuts[i + 1], left + k * FAST), inner = k && k < lanes; for (const p of ramp ? beside(l, fast) : [l]) mark(inner ? 15 : 22, inner ? 600 : 0, 1200, p); }
    }
    const seen = paint(w);
    for (const [s, sure] of isRound(t) ? [] : (seen?.zebras ?? [])) {
      const [a, b] = part(line, s - 0.5, s + 0.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], h = wide / 2 - 0.25;
      hints.push([m, sure]);
      if (sure < ZEBRA) continue;
      // The map may know it already. The one on the other half of a divided road is another.
      if (zebras.some((z) => { const [x, y] = [z[0] - m[0], z[1] - m[1]]; return Math.abs(x * d[0] + y * d[1]) < 6 && Math.abs(x * d[1] - y * d[0]) < wide / 2; })) continue;
      zebras.push(m);
      mark(400, 50, 50, [[m[0] - d[1] * h, m[1] + d[0] * h], [m[0] + d[1] * h, m[1] - d[0] * h]]);
    }
    if (!lined(w)) continue;
    const shown = seen?.seen > 0.9, turns = arrowLanes(w), strokes = [];
    // The dashes around a roundabout are on its outer edge, which is on the right. The curb of its middle isn't paint.
    let read = shown ? seen.lines.filter((l) => isRound(t) ? l.off > 1.8 && l.to - l.from < 2.7 : town ? Math.abs(l.off) < wide / 2 - 0.3 : Math.abs(l.off) < wide / 2 + 0.3) : [];
    // A short line in the middle of a lane with arrows is the shaft of one.
    if (turns.length) read = read.filter((l) => { const own = l.to - l.from < 7 && turns.find((a) => Math.abs(a.off - l.off) < 0.75); if (own) strokes.push([own, (l.from + l.to) / 2]); return !own; });
    read = read.filter((l) => { const m = l.line[l.line.length >> 1]; return l.to - l.from > 9 || !zebras.some((z) => Math.hypot(z[0] - m[0], z[1] - m[1]) < 4.5); });
    for (const l of read) if (!twice(l.line)) { mark(isRound(t) ? 25 : 12, 0, 0, l.line); spots(l.line, (x, y) => known.add(`${x},${y}`)); }
    const [dash, gap] = town ? [300, 600] : [400, 800];
    for (let k = 1; k < lanes && !t.junction; k++) {
      const off = (k / lanes - 0.5) * wide;
      if (kind !== 4 && t.lane_markings !== "yes") continue;
      if (!shown) { if (wide >= 5.5) for (let i = 0; i + 1 < cuts.length; i += 2) mark(12, dash, gap, part(line, cuts[i], cuts[i + 1], off)); continue; }
      // Trees and shade hide some of the paint. A gap in a line that the photo does show gets typical dashes. Where it shows none for longer, there is none.
      const own = read.filter((l) => Math.abs(l.off - off) < 1.3);
      // The map's road can lie beside the real one, so the line is followed to where it goes.
      for (const a of own) for (const b of read) { const apart = Math.max(0, a.from - b.to, b.from - a.to); if (!own.includes(b) && apart < 25 && Math.abs(a.off - b.off) < 0.4 + apart * 0.02) own.push(b); }
      if (own.reduce((n, l) => n + l.to - l.from, 0) < long * 0.1 && t.lane_markings !== "yes") continue;
      // Beside a turning lane or an area closed to cars, the lines are farther out, and there is none in between.
      const near = read.filter((l) => own.includes(l) || Math.abs(l.off - off) < 2.3).sort((a, b) => a.from - b.from);
      let from = 0, last = near.find((l) => own.includes(l))?.off ?? off;
      for (const l of [...near, { from: long, to: long }]) {
        const next = own.includes(l) ? l.off : last;
        if (l.from - from > 18 && (l.from - from <= HIDDEN || t.lane_markings === "yes")) for (let i = 0; i + 1 < cuts.length; i += 2) mark(12, dash, gap, part(line, Math.max(cuts[i], from + (from ? gap / 100 : 0)), Math.min(cuts[i + 1], l.from - (l.from < long ? gap / 100 : 0)), (last + next) / 2));
        from = Math.max(from, l.to); last = next;
      }
    }
    if (!shown && !town && !t.junction && seen?.edges) { const all = stops((a) => a?.n > 2, 1); for (let i = 0; i + 1 < all.length; i += 2) { mark(12, 0, 0, part(line, all[i], all[i + 1], -seen.edges[0])); mark(12, 0, 0, part(line, all[i], all[i + 1], seen.edges[1])); } }
    for (const lane of turns) {
      // Behind the line where people wait, on the junction itself, there are no arrows.
      const first = lane.way > 0 ? 0 : w.nodes.length - 1, stop = w.nodes.map((n, i) => [n, at[i][1], i]).filter(([n, , i]) => waits.has(n) && i !== first).map(([, s]) => s);
      if (waits.has(w.nodes[first])) continue;
      // Arrows lie where the photo shows their shafts, and otherwise in front of the junction, as is usual.
      const own = strokes.filter(([l]) => l === lane).map(([, s]) => s).sort((a, b) => a - b).filter((s, i, l) => !i || s - l[i - 1] > 7);
      const free = cuts.flatMap((c, i) => (i % 2 || cuts[i + 1] - c < 1 ? [] : [[Math.max(0, c), Math.min(long, cuts[i + 1])]]));
      if (!free.length) continue;
      let [a, b] = free[lane.way > 0 ? free.length - 1 : 0];
      // On the way there may be other lines, such as the one for whoever comes from the junction behind. The last one counts.
      if (stop.length) { if (lane.way > 0) b = Math.min(b, Math.max(...stop)); else a = Math.max(a, Math.min(...stop)); }
      const usual = [7.5, 27.5, 47.5].map((d) => (lane.way > 0 ? b - d : a + d)).filter((s) => s > a + 4 && s < b - 4);
      for (const s of own.length ? own.filter((s) => s > a + 3.5 && s < b - 3.5) : usual) { const p = part(line, s - 0.5, s + 0.5, lane.off); if (p.length < 2) continue; const [q, r] = [p[0], p[p.length - 1]]; arrows.push([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2, (Math.atan2((r[0] - q[0]) * lane.way, (r[1] - q[1]) * lane.way) * 180) / Math.PI, lane.turns]); }
    }
  }
  const over = ([x, y], [dx, dy], from, to, on = 0) => [[x + dy * from + dx * on, y - dx * from + dy * on], [x + dy * to + dx * on, y - dx * to + dy * on]];
  for (const { id, tags: t, at } of nodes) {
    const road = (on.get(id) ?? []).sort((a, b) => b[0].kind - a[0].kind)[0];
    if (!road || road[0].line.length < 2 || isBridge(road[0].tags)) continue;
    const [w, i] = road, d = along(w.line, i), half = w.wide / 2;
    if (t.highway === "crossing") {
      if (t.crossing === "traffic_signals" && !/^(no|surface)$/.test(t["crossing:markings"] ?? "")) for (const s of [-2, 2]) mark(12, 50, 20, over(at, d, -half, half, s));
      // Without a word from the map, only the photo can tell. One that it shows clearly is painted already.
      else if (isZebra(t) || (isUnclear(t) && !zebras.some((z) => Math.hypot(z[0] - at[0], z[1] - at[1]) < 5) && Math.max(paint(w)?.crossings?.get(id) ?? 0, ...hints.filter(([m]) => Math.hypot(m[0] - at[0], m[1] - at[1]) < 5).map(([, sure]) => sure)) > MAYBE)) mark(400, 50, 50, over(at, d, -half + 0.25, half - 0.25));
    } else if (/^(give_way|stop|traffic_signals)$/.test(t.highway) && arms.get(id)?.n === 2) {
      // Whoever has to wait comes toward the nearest junction, and keeps to the right.
      const said = t.direction ?? t["traffic_signals:direction"], near = (step) => { let s = 0; for (let k = i; k + step >= 0 && k + step < w.line.length; k += step) { s += Math.hypot(w.line[k + step][0] - w.line[k][0], w.line[k + step][1] - w.line[k][1]); if ((arms.get(w.nodes[k + step])?.n ?? 0) > 2) return s; } return Infinity; };
      const way = said === "forward" ? 1 : said === "backward" ? -1 : near(1) <= near(-1) ? 1 : -1, toward = [d[0] * way, d[1] * way];
      mark(50, t.highway === "give_way" ? 50 : 0, 25, over(at, toward, w.tags.oneway === "yes" ? 0.2 - half : 0.15, half - 0.2));
    }
  }
  return { plots, town: inTowns(plots, roads), lines, marks, arrows, islands };
}

/** For each plot, 1 where most of its streets are in a town, so there are sidewalks beside them, and 0 where there are verges. */
function inTowns(plots, roads) {
  const middles = roads.filter((w) => w.kind > 2).flatMap((w) => w.line.slice(1).map((b, i) => { const a = w.line[i]; return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], much: Math.hypot(b[0] - a[0], b[1] - a[1]) * (inTown(w.tags) ? 1 : -1) }; }));
  return plots.map(([outer]) => {
    const xs = outer.map(([x]) => x), ys = outer.map(([, y]) => y), [west, east, south, north] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return Number(middles.reduce((n, { at, much }) => n + (at[0] > west && at[0] < east && at[1] > south && at[1] < north && inside(at, outer) ? much : 0), 0) > 0);
  });
}

/** Whether a line along a road is usual at `off` meters to the right of its middle: between two lanes, on the edges of a country road and around a roundabout. */
export function usualLine({ tags: t, wide }, off) {
  if (isRound(t)) return off > 1.8;
  if (!inTown(t) && Math.abs(off) > wide / 2 - 0.7) return true;
  const lanes = lanesOf(t);
  for (let k = 1; k < lanes; k++) if (Math.abs(off - (k / lanes - 0.5) * wide) < 0.7) return true;
  return false;
}

export const deltas = (line) => { let [x, y] = [0, 0]; return line.flatMap((p) => { const [a, b] = p.map((v) => Math.round(v * 10)), d = [a - x, b - y]; [x, y] = [a, b]; return d; }); };

/** Reads what the sharp photos in `tiles` show on every road that can have lines, and at the `unclear` crossings of all of them. */
async function readPaint(roads, tiles, unclear) {
  const near = photoOf(tiles), wider = photoOf(tiles, 1), found = new Map(), main = new Set(roads.flatMap((w) => (w.kind === 4 || (w.kind === 3 && isRound(w.tags)) ? w.nodes : [])));
  for (const w of roads) {
    if (w.kind < 3 || isBridge(w.tags)) continue;
    let got = { lines: [], zebras: [], seen: 0 };
    if (lined(w)) {
      const half = w.wide / 2 + (isRound(w.tags) ? 2.2 : 0.8);
      await near.around(w.line, half + 1);
      got = paintAlong(w.line, half, near.bright, w.wide / 2 - 0.2, (off) => usualLine(w, off));
      if (got.seen <= 0.9 && !inTown(w.tags)) { await wider.around(w.line, half + 3); got.edges = edgeLines(w.line, w.wide / 2, wider.bright); }
    } else if (w.kind === 3) {
      // Quiet streets have no lines, but often a zebra crossing where they meet a main road.
      const long = measured(w.line).at(-1)[1];
      for (const [n, from, to] of [[0, 0, Math.min(30, long)], [w.nodes.length - 1, Math.max(0, long - 30), long]]) {
        const l = main.has(w.nodes[n]) ? part(w.line, from, to) : [];
        if (l.length < 2) continue;
        await near.around(l, w.wide / 2 + 2);
        const end = paintAlong(l, w.wide / 2 + 0.8, near.bright, w.wide / 2 - 0.2);
        if (end.seen > 0.9) got.zebras.push(...end.zebras.map(([s, sure]) => [s + from, sure]));
      }
    }
    // The map's line often bends at a crossing, where the road splits around an island. So each one is read once more, straight across its middle.
    got.crossings = new Map();
    for (const [i, n] of w.nodes.entries()) if (unclear.has(n)) {
      const [x, y] = w.line[i], [dx, dy] = along(w.line, i), l = [[x - dx * 6, y - dy * 6], [x + dx * 6, y + dy * 6]];
      await near.around(l, w.wide / 2 + 2);
      const { zebras } = paintAlong(l, w.wide / 2 + 0.8, near.bright, w.wide / 2 - 0.2);
      got.crossings.set(n, Math.max(0, ...zebras.map(([, sure]) => sure)));
    }
    found.set(w, got);
  }
  return found;
}

/** What several maps say, each thing once. A way that crosses the border between two of them is taken from the one that holds more of it. */
export function together(maps) {
  const by = new Map(), much = (e) => e.geometry?.filter(Boolean).length ?? 1;
  for (const e of maps.flat()) if (!by.has(e.id) || much(e) > much(by.get(e.id))) by.set(e.id, e);
  return [...by.values()];
}

/** Writes `paving.json`. `extract` is a downloaded map, or several with a comma between them, `land` a GeoJSON file with the streets of the land register, and `tiles` the folder with the sharp photos, if there are any. */
export async function addPaving(folder, say, { extract, land, tiles }) {
  if (!extract) throw new Error("Say where the map is: --extract map.osm.pbf");
  if (tiles && !existsSync(join(tiles, "index.json"))) throw new Error(`There are no tiles in ${tiles}. Give the folder that "ground" made, with its index.json, such as .cache/ground/de/oelde/884bad3f`);
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { center: [lat0, lon0], reach } = place, kx = METERS * Math.cos((lat0 * Math.PI) / 180), far = reach * 1.05, drawn = drawnIn(folder, place);
  const xy = (lat, lon) => [(lon - lon0) * kx, (lat - lat0) * METERS], near = (line) => line.some(drawn?.on ?? (([x, y]) => Math.abs(x) < far && Math.abs(y) < far));
  const box = [lat0 - far / METERS, lon0 - far / kx, lat0 + far / METERS, lon0 + far / kx], wanted = [[`way["highway"~"^(${Object.keys(KIND).join("|")})$"]`], ['node["highway"~"^(crossing|give_way|stop|traffic_signals)$"]'], ['way["area:highway"="traffic_island"]'], ['way["highway"~"^(pedestrian|footway|service|path)$"]["area"="yes"]', 'relation["highway"~"^(pedestrian|footway)$"]["type"="multipolygon"]']];
  const maps = extract.split(",").map((file) => readExtract(file, wanted, box)), [ways, nodes, areas, open] = wanted.map((_, i) => together(maps.map((m) => m[i])));
  const lineOf = (w) => { const kept = w.geometry.map((p, i) => [p, w.nodes?.[i]]).filter(([p]) => p); return { tags: w.tags, line: kept.map(([p]) => xy(p.lat, p.lon)), nodes: kept.map(([, n]) => n) }; };
  // Squares: what they are made of, and their rings, the outer one first.
  const squares = open.flatMap((e) => {
    const rings = e.type === "way" ? [lineOf(e).line] : [false, true].flatMap((inner) => ringsOf(e.members.filter((m) => (m.role === "inner") === inner).map((m) => ({ ...m, role: "outer" })))).map((r) => r.map(([lon, lat]) => xy(lat, lon)));
    return rings.length && near(rings[0]) ? [[madeOf(e.tags) ?? MADE.stones, rings]] : [];
  });
  let plots = [];
  if (land) {
    const file = readFileSync(land), list = JSON.parse(land.endsWith(".gz") ? gunzipSync(file) : file).features;
    // Verges, squares and pedestrian zones have a note of their own, and the photo shows them best.
    const those = (test) => list.filter((f) => test(f.properties)).flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)).map((rings) => rings.map((r) => r.slice(0, -1).map(([lon, lat]) => xy(lat, lon)))).filter(([outer]) => near(outer));
    plots = those((p) => p.nutzart === "Straßenverkehr" && !p.bez);
    // The map knows best what a square is made of, so its own ones lie on top.
    squares.unshift(...those((p) => p.bez === "Fußgängerzone" || (p.nutzart === "Platz" && !p.bez)).map((rings) => [MADE.stones, rings]));
    if (!plots.length) throw new Error(`There are no streets of this place in ${land}. They need "nutzart": "Straßenverkehr", as in North Rhine-Westphalia`);
  }
  const own = ways.map(lineOf), found = tiles ? await readPaint(measureRoads({ ways: own, plots }), tiles, new Set(nodes.filter((n) => isUnclear(n.tags)).map((n) => n.id))) : new Map();
  const { decks = [] } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), got = pave({ paint: (w) => found.get(w), raised: (line) => carried(decks, line), ways: own, nodes: nodes.map((n) => ({ id: n.id, tags: n.tags, at: xy(n.lat, n.lon) })), islands: areas.map((w) => lineOf(w).line).filter((l) => l.length > 3 && Math.abs(area(l)) * 4 < PLANTED), plots });
  const thin = (l) => simplify(l, 0.12), rounded = (rings) => rings.map((r) => deltas(simplify([...r, r[0]], 0.12).slice(0, -1))), lines = got.lines.filter(([, , l]) => near(l)).sort((a, b) => a[0] - b[0]), out = {
    plots: got.plots.map(rounded),
    lines: lines.map(([k, w, l]) => [k, Math.round(w * 10), ...deltas(thin(l))]),
    made: lines.map(([, , , m]) => m), town: got.town, squares: squares.map(([m, rings]) => [m, ...rounded(rings)]),
    islands: got.islands.filter(near).map((l) => deltas(thin(l).slice(0, -1))),
    marks: got.marks.filter(([, , , l]) => near(l)).map(([w, a, b, l]) => [w, a, b, ...deltas(thin(l))]),
    arrows: got.arrows.filter(([x, y]) => near([[x, y]])).map(([x, y, a, t]) => [Math.round(x * 10), Math.round(y * 10), Math.round((a + 360) % 360), t]),
  };
  writeFileSync(join(folder, "paving.json"), JSON.stringify(out));
  say(`${place.name}: ${out.lines.length} streets and paths, ${out.plots.length} areas from the land register, ${out.marks.length} markings, ${out.arrows.length} arrows, ${out.squares.length} squares and ${out.islands.length} traffic islands.`);
}
