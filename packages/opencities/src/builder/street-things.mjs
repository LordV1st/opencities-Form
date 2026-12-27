// The small things beside the streets of a place: lamps, benches, litter bins, letter boxes, bollards and signs, and where cars park.
// Their spots come from OpenStreetMap. Where it has no lamps along a street that is lit, usual ones are set at usual distances, in a list of their own,
// so that nobody mistakes them for real ones. Nothing else is guessed: a sign without a known side or text is left out.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { drawnIn } from "./drawn.mjs";
import { METERS, inside } from "./geo.mjs";
import { readExtract } from "./extract.mjs";
import { faceOf, SIGNS } from "../engine/street-signs.ts";
import { together } from "./paving.mjs";

/** Half the width of a street in meters, where the measured streets of paving.json don't say. */
const HALF = { residential: 2.75, living_street: 2.5, unclassified: 2.3, tertiary: 3.1, tertiary_link: 2.3, secondary: 3.4, secondary_link: 2.3, primary: 3.6, primary_link: 2.3, trunk: 5.5, trunk_link: 3, motorway: 7.5, motorway_link: 3, service: 1.75, track: 1.4, pedestrian: 2.5 };
const CARS = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$/, SIDE = 0.7;
/** How tall a lamp is where its shadow couldn't be measured, by the street it lights. The middle of 470 that could, in Oelde. */
const TALL = { path: 4, service: 4, residential: 5, main: 6 };
/** Usual lamps stand this far apart, and only where the map has none within `NONE` meters. */
const APART = 36, NONE = 48;
/** The second and third line of a town sign, for the places around Oelde. A town sign without an entry shows its name alone. */
const within = { Oelde: ["Kreis Warendorf"], Stromberg: ["Stadt Oelde", "Kreis Warendorf"], Lette: ["Stadt Oelde", "Kreis Warendorf"], Sünninghausen: ["Stadt Oelde", "Kreis Warendorf"], Ostenfelde: ["Stadt Ennigerloh", "Kreis Warendorf"], Vellern: ["Stadt Beckum", "Kreis Warendorf"], Möhler: ["Gemeinde Herzebrock-Clarholz", "Kreis Gütersloh"], Herzebrock: ["Gemeinde Herzebrock-Clarholz", "Kreis Gütersloh"] };
const WORDS = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 }, QUESTIONS = [
  [`way["highway"]`], [`node["highway"~"^(street_lamp|give_way|stop|traffic_signals)$"]`, `node["amenity"~"^(bench|waste_basket|post_box|charging_station)$"]`, `node["leisure"="picnic_table"]`, `node["barrier"="bollard"]`, `node["tourism"="information"]`, `node["traffic_sign"]`], [`way["amenity"="parking"]`, `way["amenity"="charging_station"]`],
];

const unit = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** The compass direction of a line east and north, in whole degrees. */
export const compass = ([x, y]) => (Math.round((Math.atan2(x, y) * 180) / Math.PI) + 360) % 360;
const headingOf = (t) => { const v = t.direction ?? "", n = WORDS[v] ?? (/^\d+(\.\d+)?$/.test(v) ? Number(v) : NaN); return Number.isFinite(n) ? Math.round(n) % 360 : null; };
const alongOf = (deg) => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
/** The nearest spot on a line, with the way the line runs there and how far along it is. */
export function onLine([x, y], line) {
  let best = null, s = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, long = Math.hypot(dx, dy);
    if (!long) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long ** 2)), at = [ax + dx * t, ay + dy * t], off = Math.hypot(x - at[0], y - at[1]);
    if (!best || off < best.off) best = { off, at, way: [dx / long, dy / long], s: s + t * long };
    s += long;
  }
  return best;
}

/** Finds what lies near a spot: boxes of 50 meters with whatever touches them. */
function gridOf(list, boxOf, size = 50) {
  const cells = new Map();
  for (const o of list) {
    const [w, s, e, n] = boxOf(o);
    for (let i = Math.floor(w / size); i <= Math.floor(e / size); i++) for (let j = Math.floor(s / size); j <= Math.floor(n / size); j++) { const k = `${i} ${j}`, c = cells.get(k); if (c) c.push(o); else cells.set(k, [o]); }
  }
  return ([x, y], far) => {
    const out = new Set();
    for (let i = Math.floor((x - far) / size); i <= Math.floor((x + far) / size); i++) for (let j = Math.floor((y - far) / size); j <= Math.floor((y + far) / size); j++) for (const o of cells.get(`${i} ${j}`) ?? []) out.add(o);
    return out;
  };
}
const boxOfLine = (l) => l.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);

/** Everything beside the streets, in meters from the middle of the place. `roads` are { id, tags, line, nodes }, `nodes` { id, tags, at }, `homes` outlines of buildings and `zebras` lines across a street. */
export function thingsOf({ roads, nodes, homes = [], widths = [], zebras = [], stops = [], heights = {}, skip = {} }) {
  const wideNear = gridOf(widths, (w) => boxOfLine(w.line)), homeNear = gridOf(homes, boxOfLine);
  const indoors = (p) => [...homeNear(p, 0.1)].some((r) => inside(p, r));
  for (const r of roads) {
    const mid = r.line[r.line.length >> 1], prev = r.line[(r.line.length >> 1) - 1], at = prev ? [(mid[0] + prev[0]) / 2, (mid[1] + prev[1]) / 2] : mid;
    let best = null;
    for (const w of wideNear(at, 3)) { const o = onLine(at, w.line); if (o && o.off < 1.5 && (!best || o.off < best.off)) best = { off: o.off, half: w.wide / 2 }; }
    r.half = best?.half ?? HALF[r.tags.highway] ?? 1;
    r.cars = CARS.test(r.tags.highway);
  }
  const paved = roads.filter((r) => HALF[r.tags.highway]), roadNear = gridOf(paved, (r) => boxOfLine(r.line)), byNode = new Map();
  for (const r of roads) r.nodes.forEach((n, i) => { const l = byNode.get(n); if (l) l.push([r, i]); else byNode.set(n, [[r, i]]); });
  /** The nearest street a car can use, or any other one if `any`. Its edge counts, so that a wide street isn't farther away than it is. */
  const nearest = (p, far, any = false) => { let best = null; for (const r of roadNear(p, far)) if (any || r.cars) { const o = onLine(p, r.line); if (o && o.off - r.half < (best ? best.gap : far)) best = { ...o, gap: o.off - r.half, road: r }; } return best; };
  /** How much room a spot has to the edge of the nearest street, less than nothing on it. */
  const room = (p) => { let least = 9; for (const r of roadNear(p, 12)) { const o = onLine(p, r.line); if (o) least = Math.min(least, o.off - r.half); } return least; };
  const of = (test) => nodes.filter((n) => !skip[`n${n.id}`] && test(n.tags)), out = { lamps: [], usual: [], benches: [], tables: [], bins: [], letters: [], bollards: [], guides: [], boards: [], signs: [], signals: [] };

  // Lamps. Their arm, if they have one, points at the street they light.
  const lamps = of((t) => t.highway === "street_lamp"), streetOf = (hit) => (!hit ? "path" : hit.road.tags.highway === "service" || !hit.road.cars ? "service" : /residential|living|unclassified/.test(hit.road.tags.highway) ? "residential" : "main"), known = new Map(), middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  const hits = lamps.map((n) => { const hit = nearest(n.at, 12) ?? nearest(n.at, 12, true), h = heights[`n${n.id}`], name = hit?.road.tags.name; if (h && name) { const l = known.get(name); if (l) l.push(h); else known.set(name, [h]); } return hit; });
  const tallOf = (n, hit) => { const mine = heights[`n${n.id}`], street = known.get(hit?.road.tags.name), usual = TALL[streetOf(hit)]; return Math.round((street?.length > 2 ? middle(street) : mine ?? usual) * 2) / 2; };
  lamps.forEach((n, i) => { const hit = hits[i], toward = hit && hit.off > 0.3 ? compass([hit.at[0] - n.at[0], hit.at[1] - n.at[1]]) : 0; out.lamps.push([...n.at, toward, tallOf(n, hit)]); });
  // Usual lamps, along streets that are lit, where nobody has mapped any. Streets in the fields have none.
  const real = gridOf(lamps, (n) => [...n.at, ...n.at]), usual = [];
  const free = (p, list, far) => !list.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < far);
  for (const r of roads) {
    if (!r.cars || /motorway|trunk|_link/.test(r.tags.highway) || r.tags.lit === "no" || r.tags.tunnel || !(r.tags.lit === "yes" || /^(residential|living_street)$/.test(r.tags.highway))) continue;
    let next = APART / 2, side = 1;
    for (let i = 1; i < r.line.length; i++) {
      const [ax, ay] = r.line[i - 1], dx = r.line[i][0] - ax, dy = r.line[i][1] - ay, long = Math.hypot(dx, dy);
      for (; next < long; next += APART) {
        const mid = [ax + (dx * next) / long, ay + (dy * next) / long], way = [dx / long, dy / long];
        if (!free(mid, usual, APART * 0.75) || [...real(mid, NONE)].some((n) => Math.hypot(n.at[0] - mid[0], n.at[1] - mid[1]) < NONE)) continue;
        // Out in the fields a street called residential has no lamps, unless the map says so.
        if (r.tags.lit !== "yes" && [...homeNear(mid, 45)].length < 4) continue;
        for (const s of [side, -side]) {
          const o = r.half + SIDE, p = [mid[0] + way[1] * o * s, mid[1] - way[0] * o * s];
          if (room(p) < SIDE - 0.15 || indoors(p)) continue;
          usual.push(mid);
          out.usual.push([...p, compass([mid[0] - p[0], mid[1] - p[1]]), TALL[/residential|living|unclassified/.test(r.tags.highway) ? "residential" : "main"]]);
          break;
        }
      }
      next -= long;
    }
  }

  // Benches look at the nearest path or street, unless the map says where they look. Those of a bus stop are drawn with the stop.
  const paths = gridOf(roads, (r) => boxOfLine(r.line));
  const facing = (n, far = 25) => { const said = headingOf(n.tags); if (said !== null) return said; let best = null; for (const r of paths(n.at, far)) { const o = onLine(n.at, r.line); if (o && o.off > 0.4 && o.off < (best?.off ?? far)) best = o; } return best ? compass([best.at[0] - n.at[0], best.at[1] - n.at[1]]) : 0; };
  const atStop = (n, what) => stops.some((s) => (s[what] || s.shelter) && Math.hypot(s.at[0] - n.at[0], s.at[1] - n.at[1]) < 9);
  for (const n of of((t) => t.amenity === "bench")) if (!indoors(n.at) && !atStop(n, "bench")) out.benches.push([...n.at, facing(n), n.tags.backrest === "no" ? 0 : 1]);
  for (const n of of((t) => t.leisure === "picnic_table")) if (!indoors(n.at)) out.tables.push([...n.at, facing(n)]);
  for (const n of of((t) => t.amenity === "waste_basket")) if (!indoors(n.at) && !atStop(n, "bin")) out.bins.push(n.at);
  for (const n of of((t) => t.amenity === "post_box")) if (!indoors(n.at)) out.letters.push([...n.at, facing(n)]);
  for (const n of of((t) => t.barrier === "bollard")) out.bollards.push([...n.at, /rot|red/i.test(n.tags.colour ?? "") ? 1 : 0]);
  for (const n of of((t) => t.information === "guidepost")) {
    // Its panels point down the paths that meet beside it.
    const ways = [];
    for (const r of paths(n.at, 25)) { const o = onLine(n.at, r.line); if (!o || o.off > 18) continue; for (const s of [1, -1]) { const far = [o.at[0] + o.way[0] * s * 12, o.at[1] + o.way[1] * s * 12]; if (onLine(far, r.line).off < 4) { const c = compass(o.way.map((v) => v * s)); if (ways.every((w) => Math.abs(((c - w + 540) % 360) - 180) > 35)) ways.push(c); } } }
    if (ways.length) out.guides.push([...n.at, n.tags.bicycle === "yes" ? 1 : 0, ...ways.slice(0, 4)]);
  }
  for (const n of of((t) => /^(board|map)$/.test(t.information) && t.traffic_sign !== "DE:386.3")) if (!indoors(n.at)) out.boards.push([...n.at, facing(n), n.tags.information === "map" ? "" : (n.tags.name ?? "")]);
  out.signals = of((t) => t.highway === "traffic_signals").map((n) => n.at);

  // Signs. `turn` is where a sign looks, against the drivers it speaks to.
  const signs = [], put = (at, turn, plates) => { if (plates.length && plates.every((p) => SIGNS[faceOf(p)[0]])) signs.push({ at, turn, plates }); };
  /** The right edge of a street for someone who drives `way` along it, a few steps back if another street is there. */
  const edge = (r, from, way, back = 0) => {
    const rev = onLine(from, r.line), sign = rev.way[0] * way[0] + rev.way[1] * way[1] < 0 ? 1 : -1, total = r.line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - r.line[i - 1][0], p[1] - r.line[i - 1][1]) : 0), 0);
    for (let b = back; b <= back + 9; b += 0.75) {
      const s = rev.s + sign * b;
      if (s < 0 || s > total) return null;
      let left = s, i = 1;
      while (i < r.line.length - 1 && left > Math.hypot(r.line[i][0] - r.line[i - 1][0], r.line[i][1] - r.line[i - 1][1])) { left -= Math.hypot(r.line[i][0] - r.line[i - 1][0], r.line[i][1] - r.line[i - 1][1]); i++; }
      const d = unit([r.line[i][0] - r.line[i - 1][0], r.line[i][1] - r.line[i - 1][1]]), go = d.map((v) => -v * sign), p = [r.line[i - 1][0] + d[0] * left + go[1] * (r.half + SIDE), r.line[i - 1][1] + d[1] * left - go[0] * (r.half + SIDE)];
      if (room(p) > SIDE - 0.25 && !indoors(p)) return { at: p, way: go };
    }
    return null;
  };
  /** How many homes stand around a spot. More of them stand inside a town than outside. */
  const homesAt = (p) => [...homeNear(p, 150)].filter((r) => Math.hypot(r[0][0] - p[0], r[0][1] - p[1]) < 150).length;
  const speedOf = (r, forward) => r.tags[`maxspeed:${forward ? "forward" : "backward"}`] ?? r.tags.maxspeed;
  const codesOf = (t) => { const own = [t.traffic_sign, t["traffic_sign:2"]].filter(Boolean).join(",").split(/[,;]/).map((c) => c.trim().replace(/^DE:/, "")).filter(Boolean); return own.map((c) => (c === "maxspeed" ? `274-${t.maxspeed}` : c === "city_limit" ? (t.name ? `310|${[t.name, ...(within[t.name] ?? [])].join("|")}` : "") : c === "386.3" ? `386.3|${t.name ?? ""}` : c)); };
  for (const n of of((t) => t.traffic_sign !== undefined && !/^(give_way|stop)$/.test(t.highway))) {
    const plates = codesOf(n.tags), on = (byNode.get(n.id) ?? []).filter(([r]) => r.cars), said = headingOf(n.tags), town = plates[0]?.startsWith("310");
    if (!on.length) {
      // Beside the street: it stands on the right of those who read it.
      const hit = nearest(n.at, 14) ?? nearest(n.at, 14, true);
      if (said !== null) put(n.at, said, plates);
      else if (hit && hit.off > 0.5) { const o = unit([n.at[0] - hit.at[0], n.at[1] - hit.at[1]]); put(n.at, compass([o[1], -o[0]]), plates); }
      continue;
    }
    // On the middle of the street: which way it speaks to comes from its tag, or from what begins there.
    const ways = [];
    for (const [r, i] of on) for (const s of [1, -1]) if (r.line[i + s]) ways.push({ r, forward: s > 0, way: unit([r.line[i + s][0] - r.line[i][0], r.line[i + s][1] - r.line[i][1]]) });
    const tag = /^(forward|backward)$/.test(n.tags.direction ?? "") ? ways.filter((w) => w.forward === (n.tags.direction === "forward")) : ways;
    let go = tag.length === 1 ? tag[0] : null;
    if (!go && town) { const l = tag.map((w) => [homesAt([n.at[0] + w.way[0] * 160, n.at[1] + w.way[1] * 160]), w]).sort((a, b) => b[0] - a[0]); if (l.length > 1 && l[0][0] > l[1][0]) go = l[0][1]; }
    if (!go && /^274-/.test(plates[0])) { const l = tag.filter((w) => `274-${speedOf(w.r, w.forward)}` === plates[0]); if (l.length === 1) go = l[0]; }
    const p = go && edge(go.r, n.at, go.way);
    if (p) put(p.at, compass(p.way.map((v) => -v)), plates);
  }
  // Give way and stop are on the middle of their street, a little before the line.
  const ringed = (r) => /^(roundabout|circular)$/.test(r.tags.junction ?? ""), rings = roads.filter((r) => r.cars && ringed(r));
  const mouth = (p, far) => rings.some((r) => { const o = onLine(p, r.line); return o && o.off - r.half < far; }), entered = [];
  for (const n of of((t) => /^(give_way|stop)$/.test(t.highway))) {
    const on = (byNode.get(n.id) ?? []).find(([r]) => r.cars || r.tags.highway === "service");
    if (!on) continue;
    const [r, i] = on, last = r.line.length - 1, tag = n.tags.direction, forward = tag === "forward" || (tag !== "backward" && (r.tags.oneway === "yes" || last - i < i)), a = r.line[forward ? Math.min(i, last - 1) : Math.max(i, 1)], b = r.line[forward ? Math.min(i, last - 1) + 1 : Math.max(i, 1) - 1];
    const p = edge(r, n.at, unit([b[0] - a[0], b[1] - a[1]])), into = n.tags.highway === "give_way" && !ringed(r) && mouth(n.at, 22);
    if (into) entered.push({ r, forward, at: n.at });
    if (p) put(p.at, compass(p.way.map((v) => -v)), [n.tags.highway === "stop" ? "206" : "205", ...(into ? ["215"] : [])]);
  }
  // Every way into a roundabout has both signs, also where nobody mapped them.
  for (const ring of rings) for (const id of new Set(ring.nodes)) for (const [r, i] of byNode.get(id) ?? []) {
    if (!r.cars || ringed(r) || (i > 0 && i < r.line.length - 1)) continue;
    const forward = i > 0;
    if ((r.tags.oneway === "yes" && !forward) || (r.tags.oneway === "-1" && forward) || entered.some((e) => Math.hypot(e.at[0] - r.line[i][0], e.at[1] - r.line[i][1]) < 30 && (e.r === r || onLine(e.at, r.line).off < 6))) continue;
    const next = r.line[forward ? i - 1 : 1], p = edge(r, r.line[i], unit([r.line[i][0] - next[0], r.line[i][1] - next[1]]), ring.half + 2);
    if (p) { entered.push({ r, forward, at: r.line[i] }); put(p.at, compass(p.way.map((v) => -v)), ["205", "215"]); }
  }
  // A crossing with stripes has its blue sign on both sides.
  for (const line of zebras) {
    const [a, b] = [line[0], line.at(-1)], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const end of [a, b]) {
      const o = unit([end[0] - mid[0], end[1] - mid[1]]), go = [-o[1], o[0]];
      for (let back = 2.4; back < 7; back += 0.6) { const p = [end[0] + o[0] * SIDE - go[0] * back, end[1] + o[1] * SIDE - go[1] * back]; if (room(p) > 0.3 && !indoors(p)) { put(p, compass(go.map((v) => -v)), ["350"]); break; } }
    }
  }
  // Two signs for the same drivers on the same spot share a post, and a sign that the map has twice stands once.
  for (const s of signs) {
    const twin = out.signs.find(([x, y, turn]) => Math.hypot(x - s.at[0], y - s.at[1]) < 6 && Math.abs(((turn - s.turn + 540) % 360) - 180) < 50);
    if (!twin) out.signs.push([...s.at, s.turn, ...s.plates]);
    else for (const p of s.plates) if (!twin.includes(p, 3) && twin.length < 6 && !(p === "205" && twin.includes("206"))) twin.push(p);
  }
  return out;
}

const SOURCE = "OpenStreetMap contributors", rounded = (l) => l.map((v, i) => (i < 2 ? Math.round(v * 10) : v));
/** Reads the lots where cars park, each with its paving. Garages and lots below the ground can't be seen. */
export function lotsOf(ways) {
  const PAVING = { asphalt: 1, concrete: 1, paved: 0, paving_stones: 2, sett: 2, "concrete:plates": 2, cobblestone: 2, compacted: 3, gravel: 3, fine_gravel: 3, pebblestone: 3, unpaved: 3, ground: 3, dirt: 3, grass_paver: 4 };
  return ways.filter((w) => w.line.length > 3 && !/^(underground|multi-storey|rooftop|carports|garage_boxes|sheds)$/.test(w.tags.parking ?? "") && !(Number(w.tags.layer) < 0) && !(w.tags.building && w.tags.building !== "no")).map((w) => ({ surface: PAVING[w.tags.surface] ?? 0, ring: w.line }));
}

/** Writes `street-things.json` and the lots of `parking.json`. `skip` in the first keeps a thing out that is drawn elsewhere, and `rows` and `whole` in the second hold the lines that were measured in the photo. They stay when it runs again. */
export async function addStreetThings(folder, say, { extract }) {
  if (!extract) throw new Error("Say where the map is: --extract map.osm.pbf");
  const read = (name) => (existsSync(join(folder, name)) ? JSON.parse(readFileSync(join(folder, name), "utf8")) : null), place = read("place.json"), { center: [lat0, lon0], reach } = place, kx = METERS * Math.cos((lat0 * Math.PI) / 180);
  if (place.country !== "Germany") throw new Error("This command draws German road signs, so it only works for places there so far.");
  const xy = (p) => [(p.lon - lon0) * kx, (p.lat - lat0) * METERS], far = reach + 100, drawn = drawnIn(folder, place), near = drawn?.on ?? (([x, y]) => Math.max(Math.abs(x), Math.abs(y)) < far), box = [lat0 - far / METERS, lon0 - far / kx, lat0 + far / METERS, lon0 + far / kx];
  const maps = extract.split(",").map((file) => readExtract(file, QUESTIONS, box)), [ways, spots, lots] = QUESTIONS.map((_, i) => together(maps.map((m) => m[i])));
  const lineOf = (w) => { const kept = w.geometry.map((p, i) => [p, w.nodes?.[i]]).filter(([p]) => p); return { id: w.id, tags: w.tags, line: kept.map(([p]) => xy(p)), nodes: kept.map(([, n]) => n) }; };
  const paving = read("paving.json"), scene = read("scene.json"), old = read("street-things.json"), parked = read("parking.json"), undo = (d) => { let x = 0, y = 0; const l = []; for (let i = 0; i < d.length; i += 2) l.push([(x += d[i]) / 10, (y += d[i + 1]) / 10]); return l; };
  const ring = (c) => { const l = []; for (let i = 0; i + 1 < c.length; i += 2) l.push([c[i] / 2, c[i + 1] / 2]); return l; };
  const nodes = spots.map((n) => ({ id: n.id, tags: n.tags, at: xy(n) })).filter((n) => near(n.at)), skip = old?.skip ?? {};
  const got = thingsOf({
    roads: ways.map(lineOf).filter((r) => r.line.length > 1), nodes, skip,
    homes: [...scene.parts.map((p) => [p, p.findIndex((v) => typeof v === "string" && /^[wr]\d/.test(v))]).filter(([, i]) => i > 0).map(([p, i]) => ring(p.slice(i + 1))), ...scene.buildings.map((b) => ring(b.slice(2)))],
    widths: (paving?.lines ?? []).filter(([kind]) => kind > 1).map(([, wide, ...d]) => ({ wide: wide / 10, line: undo(d) })),
    zebras: (paving?.marks ?? []).filter(([wide]) => wide === 400).map(([, , , ...d]) => undo(d)),
    stops: (read("buses.json")?.stops ?? []).map((s) => ({ ...s, at: s.at.map((v) => v / 10) })), heights: read("lamp-heights.json")?.heights ?? {},
  });
  // The ground ends at the edge of the map, so nothing stands beyond it, and nothing where a place draws only the ground.
  for (const k of Object.keys(got)) got[k] = got[k].filter(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) < reach - 5 && (!drawn || drawn.on([x, y])));
  const row = (l) => JSON.stringify(rounded(l)), head = { source: SOURCE, license: "ODbL-1.0", read: new Date().toISOString().slice(0, 10) }, list = (o) => Object.entries(o).map(([k, l]) => ` ${JSON.stringify(k)}: [${l.map(row).join(",")}]`).join(",\n");
  writeFileSync(join(folder, "street-things.json"), `{\n "source": ${JSON.stringify(head.source)}, "license": "${head.license}", "read": "${head.read}",\n "skip": ${JSON.stringify(skip)},\n${list(got)}\n}\n`);
  const deltas = (line) => { let [x, y] = [0, 0]; return line.flatMap((p) => { const [a, b] = p.map((v) => Math.round(v * 10)), d = [a - x, b - y]; [x, y] = [a, b]; return d; }); };
  const areas = lotsOf(lots.filter((w) => w.tags.amenity === "parking").map(lineOf)).filter((l) => l.ring.some(near)).map((l) => [l.surface, ...deltas(l.ring.slice(0, -1))]);
  writeFileSync(join(folder, "parking.json"), `{\n "source": ${JSON.stringify(head.source)}, "license": "${head.license}", "read": "${head.read}",\n "lots": [${areas.map((a) => JSON.stringify(a)).join(",")}],\n ${["rows", ...(parked?.whole ? ["whole"] : [])].map((k) => `"${k}": [${(parked?.[k] ?? []).map((r) => JSON.stringify(r)).join(",\n  ")}]`).join(",\n ")}\n}\n`);
  say(`${place.name}: ${got.lamps.length} lamps from the map and ${got.usual.length} usual ones, ${got.benches.length} benches, ${got.tables.length} picnic tables, ${got.bins.length} litter bins, ${got.letters.length} letter boxes, ${got.bollards.length} bollards, ${got.signs.length} signs, ${got.guides.length} signposts, ${got.boards.length} boards and ${areas.length} places to park.`);
}
