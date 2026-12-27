// Streets, paths and what is painted on them, for the sharp ground. The lines come from OpenStreetMap, and where a land
// register shares its streets, their real edges come from there.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { readExtract } from "./extract.mjs";
import { area, METERS, simplify } from "./geo.mjs";

/** The kinds of ways, from the ones painted first to the ones on top. The viewer has a color for each. */
export const KINDS = ["path", "track", "service", "street", "main", "motorway"];
const KIND = { path: 0, footway: 0, cycleway: 0, bridleway: 0, steps: 0, track: 1, service: 2, unclassified: 3, residential: 3, living_street: 3, tertiary: 4, tertiary_link: 4, secondary: 4, secondary_link: 4, primary: 4, primary_link: 4, trunk: 5, trunk_link: 5, motorway: 5, motorway_link: 5 };
/** Typical widths in meters, where neither the map nor the register knows better. */
const WIDE = { path: 1.6, footway: 1.8, cycleway: 2.2, bridleway: 1.6, steps: 2, track: 2.8, service: 3.5, unclassified: 3.5, residential: 5.5, living_street: 5, motorway: 15, trunk: 11 };
/** One lane, and the ring of a roundabout, where trucks need more room. */
const LANE = 3.25, ROUND = 6.5;
/** A traffic island larger than this, in square meters, is the middle of a roundabout. Those are planted, and the photo shows it. */
const PLANTED = 60;
/** Meters from the middle of a road within which the register's edges are looked for. */
const FAR = 14, CELL = 25;

const number = (t) => { const n = Number.parseFloat(String(t ?? "").replace(",", ".")); return n > 0 && n < 40 ? n : null; };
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

/** Everything painted on the ground, from the map's `ways` and `nodes`, its traffic `islands` and the register's `plots`, all in meters east and north. */
export function pave({ ways, nodes = [], islands = [], plots = [] }) {
  const edges = plots.length ? edgesOf(plots) : () => null, lines = [], marks = [], arms = new Map(), on = new Map();
  const roads = ways.filter((w) => KIND[w.tags.highway] !== undefined && w.line.length > 1 && w.tags.area !== "yes" && !/^(yes|building_passage|culvert)$/.test(w.tags.tunnel ?? ""));
  for (const w of roads) {
    const { tags: t, line } = w, free = [];
    if (KIND[t.highway] > 2) for (const [i, b] of line.entries()) { if (!i) continue; const a = line[i - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 6) continue; for (let s = 3; s < l; s += 15) { const e = edges([a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l], [(b[0] - a[0]) / l, (b[1] - a[1]) / l]); if (e && Math.abs(e[0] - e[1]) < 5) free.push(e[0] + e[1]); } }
    w.wide = widthOf(t, free.length ? middleOf(free) : null);
    w.kind = KIND[t.highway];
    if (w.kind > 2) w.nodes.forEach((n, i) => { const a = arms.get(n) ?? arms.set(n, { n: 0, main: 0, half: 0 }).get(n), k = i && i < w.nodes.length - 1 ? 2 : 1; a.n += k; if (w.kind > 3) a.main += k; a.half = Math.max(a.half, w.wide / 2); });
    w.nodes.forEach((n, i) => { if (w.kind > 2) on.set(n, [...(on.get(n) ?? []), [w, i]]); });
  }
  const mark = (wide, dash, gap, line) => { if (line.length > 1) marks.push([wide, dash, gap, line]); };
  for (const w of roads) {
    const { tags: t, line, kind, wide } = w;
    // The viewer draws bridges itself, as roads in the air.
    if (t.bridge && t.bridge !== "no" && kind > 2) continue;
    lines.push([kind, wide, line]);
    if (kind < 4 || t.lane_markings === "no" || t.junction || wide < 5.5) continue;
    // Lines stop where main roads meet, and carry on past a side street.
    const at = measured(line), cuts = [0, ...w.nodes.flatMap((n, i) => (arms.get(n)?.main > 2 ? [at[i][1] - arms.get(n).half - 1.5, at[i][1] + arms.get(n).half + 1.5] : [])), at[at.length - 1][1]];
    const lanes = Number.parseInt(t.lanes ?? "", 10) || 2, town = inTown(t), [dash, gap] = kind === 5 ? [600, 1200] : town ? [300, 600] : [400, 800];
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      if (kind === 5) {
        // A German motorway: the left edge, lanes, and a hard shoulder on the right.
        const left = -wide / 2 + 0.75, lane = Math.min(3.75, (wide - 1.5) / lanes);
        for (let k = 0; k <= lanes; k++) mark(k && k < lanes ? 15 : 22, k && k < lanes ? dash : 0, gap, part(line, a, b, left + k * lane));
      } else if (t.oneway !== "yes" || lanes > 1) for (let k = 1; k < lanes; k++) mark(12, dash, gap, part(line, a, b, (k / lanes - 0.5) * wide));
    }
  }
  /** The road at one of its nodes: the way it runs there, as a unit vector. */
  const along = ([w, i]) => { const a = w.line[Math.max(0, i - 1)], b = w.line[Math.min(w.line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const over = ([x, y], [dx, dy], from, to, on = 0) => [[x + dy * from + dx * on, y - dx * from + dy * on], [x + dy * to + dx * on, y - dx * to + dy * on]];
  for (const { id, tags: t, at } of nodes) {
    const road = (on.get(id) ?? []).sort((a, b) => b[0].kind - a[0].kind)[0];
    if (!road || road[0].line.length < 2) continue;
    const [w, i] = road, d = along(road), half = w.wide / 2;
    if (t.highway === "crossing") {
      const signals = t.crossing === "traffic_signals", painted = t["crossing:markings"];
      if (painted === "no" || (!painted && !/^(traffic_signals|zebra|marked|uncontrolled)$/.test(t.crossing ?? "") && t.crossing_ref !== "zebra") || painted === "surface") continue;
      if (signals) for (const s of [-2, 2]) mark(12, 50, 20, over(at, d, -half, half, s));
      else mark(400, 50, 50, over(at, d, -half + 0.25, half - 0.25));
    } else if (/^(give_way|stop|traffic_signals)$/.test(t.highway) && arms.get(id)?.n === 2) {
      // Whoever has to wait comes toward the nearest junction, and keeps to the right.
      const said = t.direction ?? t["traffic_signals:direction"], near = (step) => { let s = 0; for (let k = i; k + step >= 0 && k + step < w.line.length; k += step) { s += Math.hypot(w.line[k + step][0] - w.line[k][0], w.line[k + step][1] - w.line[k][1]); if ((arms.get(w.nodes[k + step])?.n ?? 0) > 2) return s; } return Infinity; };
      const way = said === "forward" ? 1 : said === "backward" ? -1 : near(1) <= near(-1) ? 1 : -1, toward = [d[0] * way, d[1] * way];
      mark(50, t.highway === "give_way" ? 50 : 0, 25, over(at, toward, w.tags.oneway === "yes" ? 0.2 - half : 0.15, half - 0.2));
    }
  }
  return { plots, lines, marks, islands };
}

const deltas = (line) => { let [x, y] = [0, 0]; return line.flatMap((p) => { const [a, b] = p.map((v) => Math.round(v * 10)), d = [a - x, b - y]; [x, y] = [a, b]; return d; }); };

/** Writes `paving.json`. `extract` is a downloaded map, and `land` a GeoJSON file with the streets of the land register, if there is one. */
export async function addPaving(folder, say, { extract, land }) {
  if (!extract) throw new Error("Say where the map is: --extract map.osm.pbf");
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { center: [lat0, lon0], reach } = place, kx = METERS * Math.cos((lat0 * Math.PI) / 180), far = reach * 1.05;
  const xy = (lat, lon) => [(lon - lon0) * kx, (lat - lat0) * METERS], near = (line) => line.some(([x, y]) => Math.abs(x) < far && Math.abs(y) < far);
  const [ways, nodes, areas] = readExtract(extract, [[`way["highway"~"^(${Object.keys(KIND).join("|")})$"]`], ['node["highway"~"^(crossing|give_way|stop|traffic_signals)$"]'], ['way["area:highway"="traffic_island"]']], [lat0 - far / METERS, lon0 - far / kx, lat0 + far / METERS, lon0 + far / kx]);
  const lineOf = (w) => { const kept = w.geometry.map((p, i) => [p, w.nodes?.[i]]).filter(([p]) => p); return { tags: w.tags, line: kept.map(([p]) => xy(p.lat, p.lon)), nodes: kept.map(([, n]) => n) }; };
  let plots = [];
  if (land) {
    const file = readFileSync(land), list = JSON.parse(land.endsWith(".gz") ? gunzipSync(file) : file).features;
    // Verges, squares and pedestrian zones have a note of their own, and the photo shows them best.
    plots = list.filter((f) => f.properties.nutzart === "Straßenverkehr" && !f.properties.bez).flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)).map((rings) => rings.map((r) => r.slice(0, -1).map(([lon, lat]) => xy(lat, lon)))).filter(([outer]) => near(outer));
  }
  const got = pave({ ways: ways.map(lineOf), nodes: nodes.map((n) => ({ id: n.id, tags: n.tags, at: xy(n.lat, n.lon) })), islands: areas.map((w) => lineOf(w).line).filter((l) => l.length > 3 && Math.abs(area(l)) * 4 < PLANTED), plots });
  const thin = (l) => simplify(l, 0.12), out = {
    plots: got.plots.map((rings) => rings.map((r) => deltas(simplify([...r, r[0]], 0.12).slice(0, -1)))),
    lines: got.lines.filter(([, , l]) => near(l)).sort((a, b) => a[0] - b[0]).map(([k, w, l]) => [k, Math.round(w * 10), ...deltas(thin(l))]),
    islands: got.islands.filter(near).map((l) => deltas(thin(l).slice(0, -1))),
    marks: got.marks.filter(([, , , l]) => near(l)).map(([w, a, b, l]) => [w, a, b, ...deltas(thin(l))]),
  };
  writeFileSync(join(folder, "paving.json"), JSON.stringify(out));
  say(`${place.name}: ${out.lines.length} streets and paths, ${out.plots.length} areas from the land register, ${out.marks.length} markings and ${out.islands.length} traffic islands.`);
}
