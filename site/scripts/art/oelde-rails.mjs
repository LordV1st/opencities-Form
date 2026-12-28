// Draws the railway through Oelde for the site: tracks, bridges, masts and wires, signals, level crossings, the station and the trains by their timetable, and the lines in the land around. It writes places/de/oelde/rails.json.
// Run with: NODE_USE_ENV_PROXY=1 node site/scripts/art/oelde-rails.mjs, after oelde-line-ground.mjs and with the two extracts that oelde-line-land.mjs names. The packed form is described in packages/opencities/src/engine/rails.ts and rail-parts.ts.
// Tracks, signals, switches and mileposts come from OpenStreetMap, heights from the state's 1 m ground model (Geobasis NRW), masts between the freight yard and the eastern end of the station from the state's aerial photo of March 2026. Farther out, masts stand every 62 m, which is an estimate. What nobody could read from these is an estimate too, such as the thickness of a bridge.
import { writeFileSync } from "node:fs";
import { widthOf } from "../../../packages/opencities/src/builder/paving.mjs";
import { flat, FOLDER, hypot, inCore, inside, links, median, nearest, nodes, osm, OVER, PLATFORM, scene, segment, survey, tracksBy } from "./oelde-line.mjs";
import { crossings, onPlate } from "./oelde-line-under.mjs";
import { crossed, drawn, landPlatforms } from "./oelde-line-land.mjs";
import { cutAt, frameOf, kit } from "./rail-kit.mjs";
import { station } from "./oelde-station.mjs";
import { trains } from "./oelde-trains.mjs";

const { abs, atan2, ceil, cos, floor, max, min, PI, round, sin } = Math, k = kit(), degrees = (x, y) => (atan2(y, x) * 180) / PI;
const DARK = "#5b5f58", STEEL = "#767b72", CONCRETE = "#aba79d", STONE = ["#a39d91", "blocks"], GRAVEL = ["#837d76", "stones"], BANK = ["#7b7663", "plain"], RAILING = ["#6c7074", "railing"], POT = "#5d3a2a", ASPHALT = ["#6d6c69", "plain"], PAVING = ["#a09c93", "slabs"], WHITE = "#ececea", BLACK = "#17181a", RED = "#b3262b";

// 1. The tracks, in long pieces with only the points that matter.
const thin = (line, off) => { if (line.length < 3) return line; const [a, b] = [line[0], line.at(-1)], long = hypot(b.x - a.x, b.y - a.y); let most = 0, which = 0; for (let i = 1; i + 1 < line.length; i++) { const p = line[i], [d, t] = long < 0.01 ? [hypot(p.x - a.x, p.y - a.y), 0] : segment([p.x, p.y], [a.x, a.y], [b.x, b.y]), e = max(d, abs(p.up - a.up - (b.up - a.up) * t) * 0.7); if (e > most) { most = e; which = i; } } return most <= off ? [a, b] : [...thin(line.slice(0, which + 1), off).slice(0, -1), ...thin(line.slice(which), off)]; };
const packed = (line) => { let last = [0, 0, 0]; return line.flatMap((p) => { const v = [round(p.x * 10), round(p.y * 10), round(p.up * 10)], d = v.map((q, i) => q - last[i]); last = v; return d; }); };
/** Follows the straightest track from one end of a piece on. */
const grow = (from, to, ok, used) => { const out = [from, to]; for (;;) { const n = nodes[out.at(-1)], p = nodes[out.at(-2)]; let best = -1, straight = 0.97, next; for (const l of n.links) { if (used?.has(l) || !ok(links[l])) continue; const o = links[l].a === out.at(-1) ? links[l].b : links[l].a; if (o === out.at(-2)) continue; const q = nodes[o], c = ((n.x - p.x) * (q.x - n.x) + (n.y - p.y) * (q.y - n.y)) / (hypot(n.x - p.x, n.y - p.y) * hypot(q.x - n.x, q.y - n.y) || 1); if (c > straight) { straight = c; best = l; next = o; } } if (best < 0) return out; used?.add(best); out.push(next); } };
const chains = (ok) => { const used = new Set(), all = []; links.forEach((l, i) => { if (used.has(i) || !ok(l)) return; used.add(i); all.push([...grow(l.b, l.a, ok, used).slice(2).reverse(), ...grow(l.a, l.b, ok, used)].map((n) => nodes[n])); }); return all; };
/** How thick the block behind each wall of a bridge is. */
const BEHIND = 3.6;
/** From where to where the plates reach along the way under them, seen at a spot to the right of its middle. The end of a plate is rarely square to the way, so it is also read a little farther in and moved along the tracks. */
const spanOf = (c, d, slant) => { const all = c.rings.flatMap((r) => { const local = r.map(c.to).map(([s, q]) => [q, s - slant * (q - d)]), qs = local.map((p) => p[0]), kept = (q) => max(min(...qs) + 0.05, min(max(...qs) - 0.05, q)); return [0, 0.5, 1, 1.5, 2, 2.5, 3].flatMap((o) => cutAt(local, kept(kept(d) - Math.sign(d) * o))); }); return [min(...all), max(...all)]; };
/** How far the walls beside a way lead away from its bridge, where the ground drops this much. */
const wingOf = (drop) => max(1.6, min(6.5, drop * 1.15));
const boxes = crossings.map((c) => {
  const slant = median(c.tracks.map((t) => t.slant)), [a0, a1] = spanOf(c, -c.left, slant), [b0, b1] = spanOf(c, c.right, slant), drop = c.rail - 0.42 - c.low((c.s0 + c.s1) / 2, 0);
  // The viewer lets the bank beside a track fall to the ground, and next to a bridge that is the street. So the bank starts only where it stays clear of the walls.
  const free = max(BEHIND + 1, 0.42 * wingOf(drop) + 4 + ((1.9 + 1.5 * drop) * abs(slant)) / hypot(1, slant)), ring = (o) => [[a0 - slant * o, -c.left - o], [b0 + slant * o, c.right + o], [b1 + slant * o, c.right + o], [a1 - slant * o, -c.left - o]].map((p) => c.at(...p));
  return { a: [a0, a1], b: [b0, b1], slant, ring: ring(BEHIND), wide: ring(free) };
});
/** Which bridge carries a track at a spot, or -1 for none and -2 for the land around, where only a photo shows the ground. */
const carried = (p) => (inCore([p.x, p.y]) ? boxes.findIndex((b) => inside(b.wide, [p.x, p.y])) : -2);
const tracks = [], shoulders = boxes.map(() => []);
for (const [ok, kind] of [[(l) => l.used && l.main, 0], [(l) => l.used && !l.main, 1], [(l) => !l.used, 3]]) for (const line of chains(ok)) {
  // Cut where a bridge or the land around starts and ends.
  const fine = [line[0]]; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], near = boxes.some((q) => hypot(q.ring[0][0] - a.x, q.ring[0][1] - a.y) < 90), n = near ? ceil(hypot(b.x - a.x, b.y - a.y) / 0.5) : 1; for (let j = 1; j <= n; j++) fine.push({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n, up: a.up + ((b.up - a.up) * j) / n }); }
  let piece = [fine[0]], on = carried(fine[0]);
  const end = () => { if (piece.length < 2) return; tracks.push([on >= 0 ? 4 : on < -1 ? 5 : kind, ...packed(thin(piece, 0.1))]); if (on >= 0 && kind < 3) shoulders[on].push(piece); };
  for (const p of fine.slice(1)) { piece.push(p); const now = carried(p); if (now !== on) { end(); piece = [p]; on = now; } }
  end();
}

// 2. The bridges that carry the line.
const floors = [];
crossings.forEach((c, i) => {
  const { a, b, slant, ring } = boxes[i], s = k.shape(`bridge-${i + 1}`, { to: 2600, shade: true }), P = (q, d, z) => [q, -d, z], top = c.rail - 0.42, low = c.low((c.s0 + c.s1) / 2, 0), massive = c.rail - c.under > 2.4, tall = c.name === "Warendorfer Straße";
  // Two blocks of stone, and walls that lead away from them down the bank.
  for (const [k0, d, [s0, s1]] of [[-1, -c.left, a], [1, c.right, b]]) {
    const o = d + k0 * BEHIND, t = k0 * slant * BEHIND, ground = min(c.low(s0, d), c.low(s1, d)) - 0.7, more = 1.4; // The stones on top reach past the block, over the gap to the ground.
    s.block(STONE, ground, top, [[s0, -d], [s1, -d], [s1 + t, -o], [s0 + t, -o]]).face(GRAVEL, P(s0, d, top + 0.02), P(s1, d, top + 0.02), P(s1 + t * more, d + k0 * BEHIND * more, top + 0.02), P(s0 + t * more, d + k0 * BEHIND * more, top + 0.02));
    for (const [e, way] of [[s0, -1], [s1, 1]]) {
      const drop = max(0.6, top - c.low(e, d)), long = wingOf(drop), n = 3, spots = Array.from({ length: n + 1 }, (_, j) => { const f = j / n, q = e + way * long * f, r = d + k0 * 0.42 * long * f * f, g = c.low(e + way * min(long * f, 1), d); return { q, r, g: g - 0.7, h: max(g + 0.5, top + 0.25 - (drop - 0.4) * f) }; });
      for (let j = 0; j < n; j++) { const [p, q] = [spots[j], spots[j + 1]]; for (const w of [0, 0.4 * k0]) s.face(STONE, P(p.q, p.r + w, p.g), P(q.q, q.r + w, q.g), P(q.q, q.r + w, q.h), P(p.q, p.r + w, p.h)); s.bar(CONCRETE, P(p.q, p.r + 0.2 * k0, p.h + 0.05), P(q.q, q.r + 0.2 * k0, q.h + 0.05), 0.5, 0.12); }
      // The bank behind the wall, down to where the ground is as high as the survey says.
      const back = (p, w) => { const r = p.r + k0 * w; return P(p.q, r, w > 1 ? survey(...c.at(p.q, r)) - 0.08 : p.h - 0.05); };
      for (let j = 0; j < n; j++) s.face(BANK, back(spots[j], 0.4), back(spots[j + 1], 0.4), back(spots[j + 1], 4.6), back(spots[j], 4.6));
      const l = spots.at(-1); s.face(STONE, P(l.q, l.r, l.g), P(l.q, l.r + 0.4 * k0, l.g), P(l.q, l.r + 0.4 * k0, l.h), P(l.q, l.r, l.h));
      s.wall(RAILING, 0, 0, 1.05, [P(e - way * 0.2, d, top + 0.1), P(e - way * 0.2 + t, o, top + 0.1)]);
    }
  }
  // The stones beside the tracks, from behind the walls to where the viewer draws the bank.
  for (const all of shoulders[i]) for (let j = 0, line = all.filter((_, n) => n % 4 === 0 || n === all.length - 1); j + 1 < line.length; j++) {
    const [p, q] = [line[j], line[j + 1]], l = hypot(q.x - p.x, q.y - p.y);
    if (l < 0.01 || inside(boxes[i].ring, [p.x, p.y]) || inside(boxes[i].ring, [q.x, q.y])) continue;
    for (const e of [-1, 1]) { const spot = (n, off, down) => { const [a, b] = c.to([n.x + (e * off * (q.y - p.y)) / l, n.y - (e * off * (q.x - p.x)) / l]); return P(a, b, n.up - down); }; s.face(GRAVEL, spot(p, 1.9, 0.2), spot(q, 1.9, 0.2), spot(q, 3.2, 0.8), spot(p, 3.2, 0.8)); }
  }
  // The plates.
  for (const r of c.rings) {
    const local = r.map(c.to), mine = c.tracks.filter((t) => t.s > min(...local.map((p) => p[0])) - 1 && t.s < max(...local.map((p) => p[0])) + 1), up = median((mine.length ? mine : c.tracks).map((t) => t.up)) - 0.3, corners = local.map(([q, d]) => [q, -d]);
    s.block(massive ? STONE : tall ? "#b7b2a7" : "#8f8c84", c.under, up, corners).face(GRAVEL, ...corners.map((p) => [...p, up + 0.02]));
    local.forEach((p, j) => {
      const q = local[(j + 1) % local.length];
      if (abs(q[1] - p[1]) < abs(q[0] - p[0]) || abs(q[1] - p[1]) < 1) return;
      if (tall) s.wall([CONCRETE], 0, 0, 1.0, [P(...p, up), P(...q, up)]).bar("#c3bfb5", P(...p, up + 0.72), P(...q, up + 0.72), 0.24, 0.62);
      else s.bar(CONCRETE, P(...p, up + 0.06), P(...q, up + 0.06), 0.34, 0.36).wall(RAILING, 0, 0.2, 1.25, [P(...p, up), P(...q, up)]);
      if (!massive) s.bar("#6f736e", P(...p, (c.under + up) / 2 - 0.1), P(...q, (c.under + up) / 2 - 0.1), 0.12, max(0.2, up - c.under - 0.35));
    });
    floors.push([r.map(([x, y]) => [x, y, up + 0.05])]);
  }
  for (const [k0, d, [s0, s1]] of [[-1, -c.left, a], [1, c.right, b]]) floors.push([[[s0, d], [s1, d], [s1 + k0 * slant * BEHIND, d + k0 * BEHIND], [s0 + k0 * slant * BEHIND, d + k0 * BEHIND]].map((p) => [...c.at(...p), top + 0.05])]);
  // The street below. The aerial photo only shows the tracks over it.
  if (c.road.highway) {
    const wide = { secondary: 3.6, tertiary: 3.4 }[c.road.highway] ?? 9, sides = [...new Set([-c.left, ...Array.from({ length: 40 }, (_, j) => -20 + j).filter((d) => d > -c.left + 0.3 && d < c.right - 0.3), c.right])], rows = ceil((c.s1 - c.s0 + 2) / 2);
    const lift = c.left + c.right < 12 ? 0.1 : 0.17, g = (q, d) => c.low(q, d) + lift, q = (j) => c.s0 - 1 + ((c.s1 - c.s0 + 2) * j) / rows, soft = ["path", "track", "footway"].includes(c.road.highway);
    for (let j = 0; j < rows; j++) for (let e = 0; e + 1 < sides.length; e++) { const [d0, d1] = [sides[e], sides[e + 1]], m = (d0 + d1) / 2, walk = !soft && abs(m) > wide; s.face(soft ? ["#8d8779", "plain"] : walk ? PAVING : ASPHALT, P(q(j), d1, g(q(j), d1)), P(q(j + 1), d1, g(q(j + 1), d1)), P(q(j + 1), d0, g(q(j + 1), d0)), P(q(j), d0, g(q(j), d0))); }
  }
  // How high something may be to fit through, where the map says so.
  const most = c.road.maxheight ?? (c.name.startsWith("Weg westlich") ? "3.6" : undefined);
  if (most) for (const [e, turn, d] of [[c.s0 - 0.35, 180, c.right * 0.5], [c.s1 + 0.35, 0, -c.left * 0.5]]) { const [z0] = [c.under + 0.45]; s.board({ text: `${String(most).replace(".", ",")} m`, paint: BLACK, back: "#ffffff", round: true, line: "#c1121f" }, P(e + (turn ? (d / c.right) * (b[0] - c.s0) : 0), d, z0), 0.62, 0.62, turn, 0.04); }
  k.put(`bridge-${i + 1}`, ...c.at(0, 0), 0, c.turn);
});

// The four roads over the line. The city draws their decks; here they get walls at both ends, kerbs, railings, and screens over the wires.
scene.decks.slice(-Object.keys(OVER).length).forEach((deck, i) => {
  const [a, b] = [deck.slice(1, 4), deck.slice(-3)].map((p) => p.map((v) => v / 2)), long = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], half = deck[0] / 2 + 0.8, name = `road-bridge-${i + 1}`, s = k.shape(name, { to: 2600, shade: true });
  const ground = (q, d = 0) => survey(a[0] + u[0] * q - u[1] * d, a[1] + u[1] * q + u[0] * d), top = (q) => a[2] + ((b[2] - a[2]) * q) / long, wires = [];
  for (const l of links) { const [p, q] = [nodes[l.a], nodes[l.b]].map((n) => [(n.x - a[0]) * u[0] + (n.y - a[1]) * u[1], (n.y - a[1]) * u[0] - (n.x - a[0]) * u[1]]); if (p[1] > 0 !== q[1] > 0) { const at = p[0] + ((q[0] - p[0]) * p[1]) / (p[1] - q[1]); if (at > 0 && at < long) wires.push(at); } }
  // Where the bank ends on each side.
  let s0 = 0, s1 = long; while (s0 < long / 2 && ground(s0) > top(s0) - 1.6) s0 += 0.25; while (s1 > long / 2 && ground(s1) > top(s1) - 1.6) s1 -= 0.25;
  const foot = median(wires.map((q) => ground(q)));
  for (const [q, way] of [[min(s0 + 0.5, min(...wires) - 3), -1], [max(s1 - 0.5, max(...wires) + 3), 1]]) {
    s.box(["#a5a198", "blocks"], ...(way < 0 ? [q - 2.4, q] : [q, q + 2.4]), -half, half, foot - 1, top(q) - 0.5).box(CONCRETE, ...(way < 0 ? [q - 2.4, q + 0.25] : [q - 0.25, q + 2.4]), -half - 0.1, half + 0.1, top(q) - 1.95, top(q) - 1.75);
    for (const e of [-1, 1]) for (let j = 0; j < 3; j++) {
      const L = 5.5, at = (f) => [q + way * 1.4 * f * f, e * (half + L * f)], h = (f) => max(ground(q + way * 2.6, e * (half + L * f)) + 0.35, foot + 0.6) * f + (top(q) - 0.2) * (1 - f), [f0, f1] = [j / 3, (j + 1) / 3], [p, r] = [at(f0), at(f1)];
      s.face(["#a5a198", "blocks"], [...p, foot - 1], [...r, foot - 1], [...r, h(f1)], [...p, h(f0)]).bar(CONCRETE, [...p, h(f0) + 0.05], [...r, h(f1) + 0.05], 0.45, 0.12);
    }
  }
  for (const e of [-1, 1]) {
    s.bar("#bbb7ad", [-1, e * (half - 0.16), top(-1) + 0.08], [long + 1, e * (half - 0.16), top(long + 1) + 0.08], 0.36, 0.24).wall(RAILING, 0, 0.18, 1.2, [[-1, e * (half - 0.16), top(-1)], [long + 1, e * (half - 0.16), top(long + 1)]]);
    // Screens keep people away from the wires.
    const [w0, w1] = [min(...wires) - 2.6, max(...wires) + 2.6], y = e * (half + 0.03);
    s.wall(["#9aa19c", "mesh"], 0, 0.2, 2.0, [[w0, y, top(w0)], [w1, y, top(w1)]]); for (let q = w0; q <= w1 + 0.1; q += (w1 - w0) / 6) s.bar("#7d837e", [q, y, top(q)], [q, y, top(q) + 2.02], 0.07); s.bar("#7d837e", [w0, y, top(w0) + 2.02], [w1, y, top(w1) + 2.02], 0.06);
  }
  k.put(name, a[0], a[1], 0, degrees(...u));
});

// 3. Masts. In the freight yard and the station they hold wires over every track, elsewhere each holds one or two.
const wired = (l) => l.wired && l.used, home = nearest(-100, 397, (l) => l.main).link, axis = [...grow(home.b, home.a, (l) => l.main).slice(2).reverse(), ...grow(home.a, home.b, (l) => l.main)].map((n) => nodes[n]);
if (axis[0].x > axis.at(-1).x) axis.reverse();
const far = [0]; for (let i = 1; i < axis.length; i++) far.push(far[i - 1] + hypot(axis[i].x - axis[i - 1].x, axis[i].y - axis[i - 1].y));
const along = (s) => { let i = 1; while (i < axis.length - 1 && far[i] < s) i++; const [a, b] = [axis[i - 1], axis[i]], t = (s - far[i - 1]) / (far[i] - far[i - 1]), l = far[i] - far[i - 1]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, c: (b.x - a.x) / l, s: (b.y - a.y) / l }; };
const offAxis = ([x, y]) => { let best = [Infinity]; axis.forEach((p, i) => { if (i) { const a = axis[i - 1], [d, t] = segment([x, y], [a.x, a.y], [p.x, p.y]); if (d < best[0]) best = [d, far[i - 1] + (far[i] - far[i - 1]) * t]; } }); return best[1]; };
/** The tracks that a line across the axis meets, from the right to the left. */
const cut = ({ x, y, c, s }) => { const out = []; for (const l of new Set(tracksBy(x, y))) { if (!wired(l)) continue; const [p, q] = [nodes[l.a], nodes[l.b]].map((n) => [(n.x - x) * c + (n.y - y) * s, (n.y - y) * c - (n.x - x) * s, n.up]); if (p[0] > 0 !== q[0] > 0) { const t = p[0] / (p[0] - q[0]); out.push({ off: p[1] + (q[1] - p[1]) * t, up: p[2] + (q[2] - p[2]) * t }); } } return out.sort((p, q) => p.off - q.off).filter((t, i, all) => !i || t.off - all[i - 1].off > 1.2); };
// Read from the aerial photo, along a line of its own and to the left of it.
const PHOTO = [[-898, 170], [-400, 303], [-225, 349], [-90, 384], [60, 428], [250, 479], [468, 535], [700, 597]], spotOf = (s, o) => { for (let i = 1; i < PHOTO.length; i++) { const [a, b] = [PHOTO[i - 1], PHOTO[i]], l = hypot(b[0] - a[0], b[1] - a[1]); if (s <= l || i === PHOTO.length - 1) return [a[0] + ((b[0] - a[0]) * s - (b[1] - a[1]) * o) / l, a[1] + ((b[1] - a[1]) * s + (b[0] - a[0]) * o) / l]; s -= l; } };
const SOUTH = [[232, -15], [288, -17], [342, -20], [411, -11], [464, -18], [523, -18], [587, -16], [650, -20], [703, -17], [762, -13], [823, -10], [888, -11], [958, -12], [1019, -15], [1055, -14], [1100, -10], [1163, -10], [1221, -10], [1260, -10], [1320, -10], [1376, -9]], NORTH = { 232: 18, 288: 19, 703: 40, 762: 40, 823: 40, 888: 40, 1163: 15, 1221: 13, 1260: 14, 1320: 13, 1376: 13 };
const seen = SOUTH.map(([s, o]) => ({ s: offAxis(spotOf(s, o)), right: spotOf(s, o), left: NORTH[s] !== undefined ? spotOf(s, NORTH[s]) : null, span: s > 330 && s < 1000 }));
const rows = [], SPACE = 62;
for (let s = seen[0].s - SPACE; s > 6; s -= SPACE) rows.unshift({ s });
rows.push(...seen);
for (let s = seen.at(-1).s + SPACE; s < far.at(-1) - 6; s += SPACE) rows.push({ s });
const masts = [], shapeAt = (v) => round(v * 4) / 4;
/** The arm that holds a wire over a track `d` away from its post, which stands at `y`. */
const arm = (s, y, d, way) => { const a = y + way * 0.18; s.bar(STEEL, [0, a, 5.75], [0, d, 7.2], 0.055).bar(STEEL, [0, a, 7.05], [0, d, 7.22], 0.045).bar(STEEL, [0, a + (d - a) * 0.3, 6.22], [0, d + way * 0.75, 6.0], 0.045).bar(STEEL, [0, d + way * 0.75, 5.98], [0, d - way * 0.1, 5.53], 0.03); for (const z of [5.78, 7.05]) s.tube(POT, [0, a, z], [0, a + way * 0.42, z + (z < 6 ? 0.16 : 0.02)], 0.075, 0.075, 6); };
const near = { to: 520 }, distant = { from: 520, to: 3200 };
function single(ds) {
  const name = `mast-${ds.map((d) => round(d * 100)).join("-")}`;
  if (k.has(name)) return name;
  const s = k.shape(name, { ...near, shade: true }), f = k.shape(`${name}~`, distant), reach = ds[1] !== undefined ? (ds[0] + ds[1]) / 2 : 0;
  s.block(CONCRETE, -1.6, -0.35, [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]]).lattice(DARK, [0, 0], -0.4, reach ? 8.3 : 7.8, 0.5, 0.3, 0.07);
  f.bar(DARK, [0, 0, -1], [0, 0, 8], 0.26);
  arm(s, 0, ds[0], 1);
  if (reach) {
    for (const z of [7.75, 8.2]) s.bar(DARK, [0, 0, z], [0, reach + 0.15, z], 0.09);
    for (let y = 0, j = 0; y < reach - 0.3; y += 0.6, j++) s.bar(DARK, [0, y, j % 2 ? 8.2 : 7.75], [0, min(reach, y + 0.6), j % 2 ? 7.75 : 8.2], 0.045);
    s.bar(DARK, [0, reach, 8.25], [0, reach, 5.4], 0.12); arm(s, reach, ds[1], 1);
    f.bar(DARK, [0, 0, 8], [0, reach, 8], 0.12, 0.3).bar(DARK, [0, reach, 8], [0, reach, 5.4], 0.1);
  }
  for (const [y, d] of [[0, ds[0]], ...(reach ? [[reach, ds[1]]] : [])]) f.bar(STEEL, [0, y, 5.8], [0, d, 7.2], 0.06);
  return name;
}
let spans = 0;
const HIGH = 12.4;
k.shape("span-tower", { to: 700, shade: true }).block(CONCRETE, -1.8, -0.3, [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]).lattice(DARK, [0, 0], -0.4, HIGH, 0.95, 0.4, 0.1, 1.15);
k.shape("span-tower~", { ...distant, from: 700 }).bar(DARK, [0, 0, -1], [0, 0, HIGH], 0.42);
/** The cable between two such towers, which holds the wires over every track in between. */
function wide(ds, W) {
  const name = `span-${++spans}`, s = k.shape(name, { to: 700, shade: true }), f = k.shape(`${name}~`, { ...distant, from: 700 }), sag = (y) => HIGH - 0.2 - 3.4 * 4 * (y / W) * (1 - y / W), n = 14;
  for (let j = 0; j < n; j++) { const [p, q] = [(W * j) / n, (W * (j + 1)) / n]; for (const x of [-0.12, 0.12]) s.bar(DARK, [x, p, sag(p)], [x, q, sag(q)], 0.035); f.bar(DARK, [0, p, sag(p)], [0, q, sag(q)], 0.06); }
  for (const z of [7.35, 5.75]) { s.bar(DARK, [0, 0, z], [0, W, z], 0.03); f.bar(DARK, [0, 0, z], [0, W, z], 0.05); for (const y of [0.6, W - 0.9]) s.tube(POT, [0, y, z], [0, y + 0.35, z], 0.07, 0.07, 6); }
  for (const d of ds) { s.bar(DARK, [0, d, sag(d)], [0, d, 7.35], 0.03).tube(POT, [0, d, 7.36], [0, d, 7.7], 0.07, 0.07, 6).bar(STEEL, [0, d, 7.35], [0, d, 7.15], 0.05).bar(STEEL, [0, d + 0.8, 5.95], [0, d, 5.53], 0.03).bar(STEEL, [0, d + 0.8, 5.75], [0, d + 0.8, 5.98], 0.03); }
  return name;
}
const place = (name, x, y, up, turn) => { k.put(name, x, y, up, turn); k.put(`${name}~`, x, y, up, turn); };
for (const row of rows) {
  let at = along(row.s), t = cut(at);
  const free = () => t.length > 1 && [t[0].off - 3.3, t.at(-1).off + 3.3].every((o) => !boxes.some((b) => { const p = [at.x - at.s * o, at.y + at.c * o]; return inside(b.ring, p) || b.ring.some((q, i) => segment(p, q, b.ring[(i + 1) % 4])[0] < 1.6); }));
  if (!row.right) for (const j of [0, 6, -6, 12, -12, 18, -18]) { at = along(max(2, min(far.at(-1) - 2, row.s + j))); t = cut(at); if (free()) break; }
  if (t.length < 2) continue;
  const turn = degrees(at.c, at.s), sideOf = (p) => (p[1] - at.y) * at.c - (p[0] - at.x) * at.s, spot = (o) => [at.x - at.s * o, at.y + at.c * o], right = min(row.right ? sideOf(row.right) : Infinity, t[0].off - 2.9), left = max(row.left ? sideOf(row.left) : -Infinity, t.at(-1).off + 3.3), up = median(t.map((q) => q.up));
  const seat = isFinite(right) && row.right ? right : t[0].off - 3.3;
  if (row.span || t.length > 4) { place(wide(t.map((q) => q.off - seat), left - seat), ...spot(seat), up, turn); for (const o of [seat, left]) place("span-tower", ...spot(o), up, turn); }
  else {
    const mid = t.length / 2, lower = t.slice(0, ceil(mid)), upper = t.slice(ceil(mid)).reverse();
    place(single(lower.map((q) => shapeAt(q.off - seat))), ...spot(seat), lower[0].up, turn);
    if (upper.length) place(single(upper.map((q) => shapeAt(left - q.off))), ...spot(left), upper[0].up, turn + 180);
  }
  masts.push([spot(t[0].off - 1), spot(t.at(-1).off + 1)]);
}
// The wires hang where the masts hold them.
const wires = [];
for (const line of chains(wired)) {
  const held = [line[0]];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], here = [];
    for (const [p, q] of masts) { if (abs(p[0] - a.x) > 60) continue; const d = (b.x - a.x) * (q[1] - p[1]) - (b.y - a.y) * (q[0] - p[0]); if (abs(d) < 1e-6) continue; const t = ((p[0] - a.x) * (q[1] - p[1]) - (p[1] - a.y) * (q[0] - p[0])) / d, u = ((p[0] - a.x) * (b.y - a.y) - (p[1] - a.y) * (b.x - a.x)) / d; if (t >= 0 && t < 1 && u >= -0.01 && u <= 1.01) here.push([t, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, up: a.up + (b.up - a.up) * t }]); }
    held.push(...here.sort((p, q) => p[0] - q[0]).map((h) => h[1]));
  }
  held.push(line.at(-1));
  wires.push(packed(held.filter((p, i) => !i || hypot(p.x - held[i - 1].x, p.y - held[i - 1].y) > 2)));
}

// 4. Signals, mileposts, switches and the ends of tracks. A train that a signal is for runs along x and sees its front.
const FACE = 180;
const pole = (s, high, r = 0.07) => s.tube("#9a9d9f", [0, 0, -0.6], [0, 0, high], r, r, 8).block(CONCRETE, -0.9, -0.3, [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]]);
const screen = (s, z0, z1, half, lights) => { s.box(BLACK, -0.12, 0.05, -half, half, z0, z1).box(WHITE, -0.105, 0.03, -half - 0.05, half + 0.05, z0 - 0.05, z1 + 0.05); for (const [y, z, c, look = "lamp"] of lights) s.tube([c, look], [-0.2, y, z], [-0.13, y, z], 0.085, 0.085, 10).tube(BLACK, [-0.3, y, z + 0.09], [-0.12, y, z + 0.09], 0.05, 0.08, 6); };
const ladder = (s, high) => { for (const y of [-0.17, 0.17]) s.bar("#8a8d8f", [0.22, y, 0], [0.22, y, high], 0.03); for (let z = 0.3; z < high; z += 0.45) s.bar("#8a8d8f", [0.22, -0.17, z], [0.22, 0.17, z], 0.025); };
{
  const main = k.shape("signal-main", { to: 1100, shade: true }); pole(main, 5.4); ladder(main, 4.2); screen(main, 3.95, 5.45, 0.48, [[0.25, 5.1, "#ff2a1c", "red"], [-0.25, 5.1, "#2b4a35", "plain"], [0.25, 4.3, "#4d4420", "plain"], [0, 4.7, "#3a3a38", "plain"]]);
  for (const [z, c] of [[2.5, WHITE], [2.8, RED], [3.1, WHITE]]) main.box(c, -0.12, -0.09, -0.11, 0.11, z, z + 0.3);
  const pre = k.shape("signal-distant", { to: 1100, shade: true }); pole(pre, 4.6); ladder(pre, 3.4); screen(pre, 3.45, 4.6, 0.5, [[0.28, 3.75, "#ffbf2e"], [-0.24, 4.3, "#ffbf2e"], [0.28, 4.3, "#2b4a35", "plain"], [-0.24, 3.75, "#2b4a35", "plain"]]);
  const low = k.shape("signal-shunt", { to: 500 }); low.box(CONCRETE, -0.25, 0.25, -0.25, 0.25, -0.5, 0.02).tube("#8a8d8f", [0, 0, 0], [0, 0, 0.35], 0.06); screen(low, 0.35, 0.95, 0.3, [[-0.13, 0.65, "#ff2a1c", "red"], [0.13, 0.65, "#ff2a1c", "red"]]);
  const cross = k.shape("signal-board", { to: 600 }); pole(cross, 2.3, 0.04); cross.box(WHITE, -0.07, -0.04, -0.3, 0.3, 1.2, 2.3); cross.face(BLACK, [-0.08, 0.28, 2.28], [-0.08, -0.28, 2.28], [-0.08, 0, 1.76]).face(BLACK, [-0.08, 0.28, 1.22], [-0.08, 0, 1.74], [-0.08, -0.28, 1.22]);
  const power = k.shape("signal-power", { to: 600 }); pole(power, 2.6, 0.04); power.face("#1f4fa3", [-0.06, 0, 2.05], [-0.06, 0.38, 2.43], [-0.06, 0, 2.81], [-0.06, -0.38, 2.43]).face(WHITE, [-0.07, 0, 2.23], [-0.07, 0.2, 2.43], [-0.07, 0, 2.63], [-0.07, -0.2, 2.43]);
  const stop = k.shape("signal-halt", { to: 500 }); pole(stop, 2.6, 0.04); stop.board({ text: "H", paint: BLACK, back: "#ffffff" }, [-0.05, 0, 2.4], 0.42, 0.55, FACE, 0.03);
  const motor = k.shape("switch-motor", { to: 380 }); motor.box("#7b7e7c", -0.35, 0.35, 1.25, 1.75, -0.35, -0.02).bar("#5a5c5a", [0, -0.7, -0.12], [0, 1.3, -0.12], 0.05).box("#7b7e7c", 2.2, 2.7, 1.3, 1.65, -0.35, -0.08);
  const end = k.shape("buffer-stop", { to: 700, shade: true }); for (const y of [-0.72, 0.72]) end.bar(STEEL, [0, y, 0], [0, y, 1.15], 0.14).bar(STEEL, [1.5, y, 0], [0.05, y, 0.95], 0.12); for (let j = 0; j < 7; j++) end.box(j % 2 ? "#f1f1ee" : "#c1272d", -0.22, -0.04, -1.26 + j * 0.36, -0.9 + j * 0.36, 0.9, 1.22);
  const lamp = k.shape("yard-lamp", { to: 1100, shade: true }); lamp.tube("#9a9d9f", [0, 0, -0.6], [0, 0, 9.5], 0.1, 0.06, 8).box("#eceeee", -0.35, 0.35, 0.2, 0.7, 9.3, 9.5).bar("#9a9d9f", [0, 0, 9.4], [0, 0.4, 9.4], 0.06).box(["#f3efe2", "lamp"], -0.3, 0.3, 0.25, 0.65, 9.26, 9.3);
}
const words = osm.filter((e) => e.type === "node" && e.tags.railway), ofNode = new Map(nodes.map((n, i) => [n.id, i]).filter(([id]) => id !== undefined));
const wayOf = (n) => { const l = links[nodes[n].links[0]], w = osm.find((q) => q.type === "way" && q.id === l.way), i = w.nodes.indexOf(nodes[n].id), [p, q] = [flat(w.geometry[max(0, i - 1)]), flat(w.geometry[min(w.geometry.length - 1, i + 1)])]; return degrees(q[0] - p[0], q[1] - p[1]); };
const count = {};
for (const e of words) {
  const n = ofNode.get(e.id); if (n === undefined) continue;
  const { x, y, up } = nodes[n], turn = wayOf(n), t = e.tags, sig = (key) => t[`railway:signal:${key}`] ?? "";
  /** Beside the track, or in the middle between two. */
  const aside = (way, dir, most = 2.7) => { const a = ((dir + 90) * PI) / 180, w = [cos(a) * way, sin(a) * way]; let gap = 9; for (let d = 2.5; d < 6.6; d += 0.25) if (nearest(x + w[0] * d, y + w[1] * d).d < 0.4) { gap = d; break; } const d = min(most, gap / 2); return [x + w[0] * d, y + w[1] * d]; };
  const add = (name, spot, z, dir) => { if (onPlate(spot, 0.5) && name.startsWith("switch")) return; k.put(name, ...spot, z, dir); count[name] = (count[name] ?? 0) + 1; };
  if (t.railway === "signal") {
    const back = sig("direction") === "backward", dir = turn + (back ? 180 : 0), spot = aside((sig("position") === "left" ? 1 : -1) * (back ? -1 : 1), dir);
    if (sig("main").includes("hp")) add("signal-main", spot, up, dir); else if (sig("distant").includes("ne2")) add("signal-board", spot, up, dir); else if (sig("distant")) add("signal-distant", spot, up, dir);
    else if (sig("minor")) add("signal-shunt", spot, up, dir); else if (sig("electricity")) add("signal-power", spot, up, dir); else if (sig("stop")) add("signal-halt", spot, up, dir);
    else if (sig("speed_limit") && t["railway:signal:speed_limit:speed"]) { const text = String(parseInt(t["railway:signal:speed_limit:speed"], 10) / 10 | 0), name = `signal-speed-${text}`; if (!k.has(name)) { const s = k.shape(name, { to: 600 }); pole(s, 2.6, 0.04); s.board({ text, paint: BLACK, back: "#ffffff", line: BLACK }, [-0.05, 0, 2.35], 0.5, 0.62, FACE, 0.03); } add(name, spot, up, dir); }
  } else if (t.railway === "milestone" && t["railway:position"] && inCore([x, y])) { // Farther out, nobody comes close enough to read one.
    const text = t["railway:position"].replace(".", ","), name = `km-${text}`; if (!k.has(name)) { const s = k.shape(name, { to: 420 }); s.bar("#8a8d8f", [0, 0, -0.4], [0, 0, 2.3], 0.06); s.board({ text, paint: BLACK, back: "#f4f4f1" }, [0, 0, 2.1], 0.62, 0.36, FACE, 0.03); } add(name, aside(-1, turn, 2.9), up, turn);
  } else if (t.railway === "switch") add("switch-motor", [x, y], up, turn);
  else if (t.railway === "buffer_stop") { const l = links[nodes[n].links[0]], o = nodes[l.a === n ? l.b : l.a]; add("buffer-stop", [x, y], up, degrees(x - o.x, y - o.y)); }
}
for (const [s, o] of [[334, -11], [384, -11], [434, -12], [483, -12], [533, -12], [1047, 6], [1096, 5], [1144, 4], [1206, 2]]) { const p = spotOf(s, o), n = nearest(...p, (l) => l.used); k.put("yard-lamp", ...p, survey(...p), degrees(nodes[n.link.b].x - nodes[n.link.a].x, nodes[n.link.b].y - nodes[n.link.a].y)); }

// 5. The station, the level crossings, the platforms in the land around, and the trains.
floors.push(...station(k).floors);
/** The cross at a level crossing, for someone who comes against x. */
const cross = k.shape("crossing-post", { to: 900 }).tube("#9a9d9f", [0, 0, -2], [0, 0, 3.1], 0.05, 0.05, 6);
for (const w of [-1, 1]) { cross.bar(WHITE, [0.08, -0.55 * w, 2.35], [0.08, 0.55 * w, 3.05], 0.03, 0.14); for (const r of [-1, 1]) cross.bar(RED, [0.1, r * w * 0.38, 2.7 + r * 0.242], [0.1, r * w * 0.56, 2.7 + r * 0.356], 0.03, 0.145); }
/** The lights below it, and beside it half a barrier for a street that is `half` as wide to each side. It always stands open. */
const gate = (half) => {
  const name = `crossing-gate-${round(half * 10)}`; if (k.has(name)) return name;
  const s = k.shape(name, { to: 900 }).bar(BLACK, [0.06, 0, 1.75], [0.06, 0, 2.2], 0.28).bar("#8a8d8f", [0, 0.35, -2], [0, 0.35, 1], 0.4);
  for (const [z, color] of [[2.08, "#4b1512"], [1.87, "#5c4a12"]]) s.tube(color, [0.2, 0, z], [0.23, 0, z], 0.08, 0.08, 10);
  for (let j = 0, long = half / 3.4; j < 5; j++) s.bar(j % 2 ? WHITE : RED, [0, 0.35, 1 + j * long], [0, 0.35, 1 + (j + 1) * long], 0.05, 0.1);
  return name;
};
crossed.forEach((c, i) => {
  const turn = wayOf(c.node), f = frameOf([c.x, c.y], turn), half = widthOf(c.road.tags, null) / 2, street = c.road.tags.name ?? c.road.id;
  // The street in the track's own frame, always toward its left side.
  let [p, q] = f.to([c.x + c.way[0], c.y + c.way[1]]); if (q < 0) { p = -p; q = -q; }
  const s = k.shape(`level-crossing-${i + 1}`, { to: 900 }), at = (o, y) => { const t = (y - p * o) / q; return [p * t - q * o, y]; }, down = (u) => [...u, drawn(...f.from(u)) - c.up + 0.05], flush = (u) => [...u, 0.02], sides = [-half, half];
  s.face(ASPHALT, ...[[-half, -2.1], [half, -2.1], [half, 2.1], [-half, 2.1]].map((u) => flush(at(...u))));
  for (const y of [-1, 1]) s.face(ASPHALT, ...sides.map((o) => flush(at(o, y * 2.1))), ...sides.toReversed().map((o) => down(at(o, y * 8))));
  for (const y of [-0.75, 0.75]) s.bar(STEEL, [...at(half, y), 0.02], [...at(-half, y), 0.02], 0.07, 0.05);
  // Whoever comes along the street sees a cross to the right of it, with lights and half a barrier where the map says so. Where the street crosses another track right behind, there is none between the two.
  for (const e of [-1, 1]) {
    if (crossed.some((d) => { const [x, y] = f.to([d.x, d.y]); return d !== c && hypot(x, y) < 25 && y * e > 1 && (d.road.tags.name ?? d.road.id) === street; })) continue;
    const stand = [...f.from(at(e * (half + 0.9), e * 4.4)), c.up, turn + degrees(e * p, e * q)];
    k.put("crossing-post", ...stand);
    if ((c.tags["crossing:barrier"] ?? "no") !== "no") k.put(gate(half), ...stand);
  }
  k.put(`level-crossing-${i + 1}`, c.x, c.y, c.up, turn);
});
const flats = landPlatforms.map((ring) => ring.map(([x, y]) => ({ x, y, up: nearest(x, y, (l) => l.used).up + PLATFORM })));
floors.push(...flats.map((ring) => [ring.map((p) => [p.x, p.y, p.up])]));
const route = (spot, east, ok = (q) => q.main) => { const l = nearest(...spot, ok).link, line = [...grow(l.b, l.a, ok).slice(2).reverse(), ...grow(l.a, l.b, ok)].map((n) => nodes[n]); if (line[0].x < line.at(-1).x !== east) line.reverse(); return line; };
const run = trains({ k, route, packed: (line) => packed(thin(line, 0.06)) });
const data = { timeZone: "Europe/Berlin", ...run, tracks, platforms: flats.map(packed), wires, floors: floors.map((rings) => rings.map((r) => packed(r.map(([x, y, up]) => ({ x, y, up }))))), ...k.out() };
writeFileSync(`${FOLDER}rails.json`, JSON.stringify(data));
console.log(`${tracks.length} tracks, ${masts.length} rows of masts, ${wires.length} wires, ${floors.length} floors, ${run.trips.length} trips; ${JSON.stringify(count)}; ${round(JSON.stringify(data).length / 1e3)} KB`);
console.log(k.count().slice(0, 900));
