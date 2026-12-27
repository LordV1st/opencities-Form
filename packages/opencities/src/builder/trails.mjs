// Signposted routes for cycling and walking, and the numbered junctions between them. Where they run comes from a GeoJSON
// file, because every region shares its routes in its own way. Such lines lie some meters beside the streets on the map,
// so each route is laid onto the streets and paths that it follows there.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { drawnIn } from "./drawn.mjs";
import { readExtract } from "./extract.mjs";
import { METERS, simplify } from "./geo.mjs";
import { together } from "./paving.mjs";

/** Nobody cycles or walks along these. */
const WAYS = 'way["highway"~"^(path|footway|cycleway|bridleway|steps|track|service|unclassified|residential|living_street|pedestrian|tertiary|tertiary_link|secondary|secondary_link|primary|primary_link|trunk|trunk_link|road)$"]';
/** Meters between two points of the streets, and between two points of a route that look for one. */
const STEP = 10;
/** How far beside its street a route may lie, in meters. */
const BESIDE = 22;
/** What it costs to leave the streets, as much as a route that lies this many meters beside one. */
const ALONE = 30;
/** A side branch shorter than this, in meters, is where the source cut its lines, not a way to go. */
const STUB = 45;

const long = (line) => line.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);
/** The points of a line, and more between them, so that no two are further apart than `step`. */
const dense = (line, step) => line.flatMap((p, i) => {
  if (!i) return [p];
  const q = line[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / step));
  return Array.from({ length: n }, (_, k) => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]);
});

/** The parts of a line inside a square that reaches `far` meters each way. */
export function within(line, far) {
  const out = [];
  let run = [];
  const end = () => { if (run.length > 1) out.push(run); run = []; };
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    let from = 0, to = 1;
    for (const k of [0, 1]) {
      const d = b[k] - a[k];
      if (!d) { if (Math.abs(a[k]) > far) to = -1; continue; }
      const [s, t] = [(-far - a[k]) / d, (far - a[k]) / d].sort((x, y) => x - y);
      from = Math.max(from, s); to = Math.min(to, t);
    }
    if (from >= to) { end(); continue; }
    const at = (t) => (t <= 0 ? a : t >= 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    if (from > 0) end();
    if (!run.length) run.push(at(from));
    run.push(at(to));
    if (to < 1) end();
  }
  end();
  return out;
}

/** The streets and paths as points that know their neighbors. Each way has its `line` in meters and the `nodes` of the map along it, which streets share where they meet. */
export function netOf(ways) {
  const at = [], next = [], known = new Map(), cells = new Map();
  const add = (p) => { const i = at.push(p) - 1, k = `${Math.floor(p[0] / BESIDE)},${Math.floor(p[1] / BESIDE)}`, l = cells.get(k); next.push([]); if (l) l.push(i); else cells.set(k, [i]); return i; };
  const link = (a, b) => { const l = Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]); if (a !== b && !next[a].some(([n]) => n === b)) { next[a].push([b, l]); next[b].push([a, l]); } };
  for (const { line, nodes } of ways) {
    let last = -1;
    line.forEach((p, i) => {
      const id = nodes?.[i] ?? `${p}`, here = known.get(id) ?? known.set(id, add(p)).get(id);
      if (last >= 0) { for (const q of dense([line[i - 1], p], STEP).slice(1, -1)) { const n = add(q); link(last, n); last = n; } link(last, here); }
      last = here;
    });
  }
  return {
    at, next, add,
    /** The points around a spot, the nearest first. */
    near([x, y], most = 14) {
      const found = [], [u, v] = [Math.floor(x / BESIDE), Math.floor(y / BESIDE)];
      for (let a = u - 1; a <= u + 1; a++) for (let b = v - 1; b <= v + 1; b++) for (const i of cells.get(`${a},${b}`) ?? []) { const d = Math.hypot(at[i][0] - x, at[i][1] - y); if (d <= BESIDE) found.push([i, d]); }
      return found.sort((a, b) => a[1] - b[1]).slice(0, most);
    },
    /** The shortest ways from a point to all others within some meters: how far each is, and the point before it. */
    from(start, most) {
      const far = new Map([[start, 0]]), before = new Map(), open = [start], done = new Set();
      while (open.length) {
        let k = 0;
        for (let i = 1; i < open.length; i++) if (far.get(open[i]) < far.get(open[k])) k = i;
        const [here] = open.splice(k, 1);
        if (done.has(here)) continue;
        done.add(here);
        for (const [n, l] of next[here]) { const d = far.get(here) + l; if (d <= most && d < (far.get(n) ?? Infinity)) { far.set(n, d); before.set(n, here); open.push(n); } }
      }
      return { far, before };
    },
  };
}

/** The parts of a line where a place draws more than the ground, with the end of each to within `STRIDE` meters. */
const STRIDE = 10;
export function onlyOn(line, on) {
  const out = [];
  let run = [], last = null;
  for (const [i, p] of line.entries()) {
    const q = line[i - 1], n = q ? Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / STRIDE)) : 1;
    for (let k = 1; k <= n; k++) {
      const at = q && k < n ? [q[0] + ((p[0] - q[0]) * k) / n, q[1] + ((p[1] - q[1]) * k) / n] : p;
      if (!on(at)) { if (last && run.at(-1) !== last) run.push(last); if (run.length > 1) out.push(run); run = []; last = null; continue; }
      if (!run.length || k === n) run.push(at);
      last = at;
    }
  }
  if (run.length > 1) out.push(run);
  return out;
}

/** Lays a line onto the streets: the points of the net that it passes, in order. Where no street is near, the line keeps its own points, which are added to the net. */
export function follow(line, net) {
  const steps = dense(line, STEP);
  let last = [];
  const rows = steps.map((p, i) => {
    const away = i ? Math.hypot(p[0] - steps[i - 1][0], p[1] - steps[i - 1][1]) : 0, trips = last.map((c) => (c.own ? null : net.from(c.id, away * 3 + 30)));
    const row = [...net.near(p).map(([id, d]) => ({ id, own: false, off: (d / 5) ** 2 })), { id: -1, at: p, own: true, off: ALONE }].map((c) => {
      let best = i ? Infinity : 0, by = -1;
      last.forEach((o, k) => {
        // Between a street and the open ground, only the straight way counts.
        const path = c.own || o.own ? Math.hypot((c.at ?? net.at[c.id])[0] - (o.at ?? net.at[o.id])[0], (c.at ?? net.at[c.id])[1] - (o.at ?? net.at[o.id])[1]) + (c.own === o.own ? 0 : 6) : trips[k].far.get(c.id);
        if (path === undefined) return;
        const cost = o.cost + Math.abs(path - away) / 2.5;
        if (cost < best) { best = cost; by = k; }
      });
      return { ...c, cost: best + c.off, by, trips };
    });
    return (last = row);
  });
  const chosen = [];
  let k = last.reduce((b, c, i) => (c.cost < last[b].cost ? i : b), 0);
  for (let i = rows.length - 1; i >= 0; i--) { chosen.unshift(rows[i][k]); k = rows[i][k].by; }
  const out = [];
  let alone = 0;
  chosen.forEach((c, i) => {
    const id = c.own ? net.add(c.at) : c.id, was = out[out.length - 1];
    if (c.own) alone++;
    if (i && !c.own && !chosen[i - 1].own) { const { before } = c.trips[c.by], back = []; for (let n = id; n !== was; n = before.get(n)) back.unshift(n); out.push(...back); } else if (id !== was) out.push(id);
  });
  return { path: out, alone: alone / chosen.length };
}

/** Joins the paths of all routes into ways that never overlap. Each knows which routes run along it, and neighbors point the same way, so that lines beside each other don't change sides. */
export function waysOf(paths, net, far) {
  const edges = new Map(), key = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`), size = (a, b) => Math.hypot(net.at[a][0] - net.at[b][0], net.at[a][1] - net.at[b][1]);
  paths.forEach((list, route) => {
    const own = new Map(), at = new Map(), put = (a, b) => { const l = at.get(a); if (l) l.add(b); else at.set(a, new Set([b])); };
    for (const path of list) for (let i = 1; i < path.length; i++) if (path[i] !== path[i - 1]) { own.set(key(path[i - 1], path[i]), [path[i - 1], path[i]]); put(path[i - 1], path[i]); put(path[i], path[i - 1]); }
    // Short dead ends go, unless they end at the edge of the map.
    for (const [start, l] of [...at]) {
      if (l.size !== 1 || Math.max(...net.at[start].map(Math.abs)) > far - 30) continue;
      const branch = [start];
      let sum = 0, here = start, was = -1;
      while (sum < STUB) { const to = [...at.get(here)].find((n) => n !== was); if (to === undefined) break; sum += size(here, to); was = here; here = to; branch.push(here); if (at.get(here).size !== 2) break; }
      if (sum >= STUB || at.get(here).size < 3) continue;
      for (let i = 1; i < branch.length; i++) { own.delete(key(branch[i - 1], branch[i])); at.get(branch[i - 1]).delete(branch[i]); at.get(branch[i]).delete(branch[i - 1]); }
    }
    for (const [k, ends] of own) { const e = edges.get(k); if (e) e.of.push(route); else edges.set(k, { of: [route], ends }); }
  });
  const around = new Map();
  for (const e of edges.values()) { e.kind = e.of.join(); for (const n of e.ends) { const l = around.get(n); if (l) l.push(e); else around.set(n, [e]); } }
  // A way goes on until the routes on it change or another path branches off.
  const chains = [], used = new Set(), through = (n, e) => { const l = around.get(n); return l.length === 2 && l[0].kind === l[1].kind ? l.find((o) => o !== e) : null; };
  const walk = (e, from) => { const path = [from]; let here = from, now = e; while (now && !used.has(now)) { used.add(now); here = now.ends[0] === here ? now.ends[1] : now.ends[0]; path.push(here); now = through(here, now); } return path; };
  for (const [n, l] of around) for (const e of l) if (!used.has(e) && !through(n, e)) chains.push({ of: e.of, path: walk(e, n) });
  for (const e of edges.values()) if (!used.has(e)) chains.push({ of: e.of, path: walk(e, e.ends[0]) });
  // From each way on, its neighbors turn so that they go on where it ends.
  const ends = new Map(), set = new Set(), first = (c) => c.path[0], tail = (c) => c.path[c.path.length - 1];
  for (const c of chains) for (const n of [first(c), tail(c)]) { const l = ends.get(n); if (l) l.push(c); else ends.set(n, [c]); }
  for (const start of [...chains].sort((a, b) => b.of.length - a.of.length || b.path.length - a.path.length)) {
    if (set.has(start)) continue;
    set.add(start);
    for (const open = [start]; open.length; ) {
      const c = open.shift();
      for (const [n, onward] of [[tail(c), true], [first(c), false]]) for (const o of ends.get(n)) {
        if (set.has(o) || !o.of.some((r) => c.of.includes(r))) continue;
        if (onward ? first(o) !== n : tail(o) !== n) o.path.reverse();
        set.add(o); open.push(o);
      }
    }
  }
  return chains.map(({ of, path }) => ({ of, line: path.map((n) => net.at[n]) }));
}

/** From points in meters to decimeters, each as the change from the one before it. */
const deltas = (line) => { let x = 0, y = 0; return line.flatMap(([a, b]) => { const u = Math.round(a * 10), v = Math.round(b * 10), d = [u - x, v - y]; x = u; y = v; return d; }); };

/** Everything `trails.json` holds, from the features of a GeoJSON file and the streets of the map. `on` says whether a spot, in meters east and north of the center, belongs to what the place draws. */
export function trailsOf({ features, ways, xy, reach, on = () => true, say = () => {} }) {
  const lines = (g) => (g.type === "LineString" ? [g.coordinates] : g.coordinates).map((l) => l.map(([lon, lat]) => xy(lat, lon))), net = netOf(ways), routes = [], paths = [];
  for (const { properties: p, geometry } of features) {
    if (p.kind === "node") continue;
    const parts = lines(geometry).flatMap((l) => within(l, reach)).flatMap((l) => onlyOn(l, on)), km = parts.reduce((s, l) => s + long(l), 0) / 1000;
    if (km < 0.1) continue;
    const laid = parts.map((l) => follow(l, net)), alone = laid.reduce((s, { alone: a }, i) => s + a * long(parts[i]), 0);
    paths.push(laid.map((l) => l.path));
    routes.push({ id: p.id, name: p.name, kind: p.kind, ...(p.ref && { ref: p.ref }), km: Math.round(km * 10) / 10, ...(p.whole && { whole: true }), source: p.source });
    say(`${p.name}: ${km.toFixed(1)} km on the map${alone > 20 ? `, ${Math.round(alone)} m of them where the map has no street or path` : ""}.`);
  }
  const drawn = waysOf(paths, net, reach).flatMap(({ of, line }) => within(line, reach).flatMap((l) => onlyOn(l, on)).map((l) => ({ of, line: deltas(simplify(l, 0.4)) })));
  const nodes = features.filter((f) => f.properties.kind === "node").map(({ properties: p, geometry: { coordinates: [lon, lat] } }) => ({ ref: String(p.ref), at: [lat, lon].map((v) => Number(v.toFixed(6))), next: p.next, source: p.source })).filter(({ at }) => xy(...at).every((v) => Math.abs(v) < reach) && on(xy(...at))).sort((a, b) => Number(a.ref) - Number(b.ref));
  return { routes, nodes, ways: drawn };
}

/** Writes `trails.json`. `routes` is the GeoJSON file, and `extract` a downloaded map, or several with a comma between them. */
export async function addTrails(folder, say, { routes, extract }) {
  if (!routes || !extract) throw new Error("Say where the routes and the map are: --routes routes.geojson --extract map.osm.pbf");
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { center: [lat0, lon0], reach } = place, kx = METERS * Math.cos((lat0 * Math.PI) / 180), far = reach * 1.05;
  const xy = (lat, lon) => [(lon - lon0) * kx, (lat - lat0) * METERS], box = [lat0 - far / METERS, lon0 - far / kx, lat0 + far / METERS, lon0 + far / kx];
  const ways = together(extract.split(",").map((file) => readExtract(file, [[WAYS]], box)[0])).flatMap((w) => {
    const runs = [[]];
    w.geometry.forEach((p, i) => { if (p) runs[runs.length - 1].push([p, w.nodes?.[i]]); else if (runs[runs.length - 1].length) runs.push([]); });
    return runs.filter((r) => r.length > 1).map((r) => ({ line: r.map(([p]) => xy(p.lat, p.lon)), nodes: r.map(([, n]) => n) }));
  });
  const { read, features } = JSON.parse(readFileSync(routes, "utf8")), got = trailsOf({ features, ways, xy, reach, on: drawnIn(folder, place)?.on, say }), rows = (l) => l.map((o) => `    ${JSON.stringify(o)}`).join(",\n");
  writeFileSync(join(folder, "trails.json"), `{\n  "read": ${JSON.stringify(read ?? new Date().toISOString().slice(0, 10))},\n  "routes": [\n${rows(got.routes)}\n  ],\n  "nodes": [\n${rows(got.nodes)}\n  ],\n  "ways": [\n${rows(got.ways)}\n  ]\n}\n`);
  for (const name of new Set([...got.routes, ...got.nodes].map((r) => r.source))) if (!place.sources.some((s) => s.name === name)) say(`Credit "${name}" in "sources" in place.json.`);
  say(`${place.name}: ${got.routes.length} routes, ${got.nodes.length} numbered junctions and ${got.ways.length} stretches.`);
}
