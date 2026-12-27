// The station of Oelde for its rails.json: platforms 2/4 and 5, their roofs, stairs, lifts and furniture, the passage under the tracks with its northern exit, and the platform that is out of use.
// Where things stand is read from the state's aerial photo of March 2026 (Geobasis NRW, 10 cm) and from OpenStreetMap. How they look comes from open photos on Wikimedia Commons, listed in places/de/oelde/SOURCES.md. Heights of roofs, lamps and signs are estimates.
import { FLIGHTS, HALL, nearest, OLD_PLATFORM, PASSAGE, PLATFORM, platforms, survey } from "./oelde-line.mjs";
import { cutAt, frameOf } from "./rail-kit.mjs";

const { abs, ceil, cos, max, min, PI, sin } = Math;
/** Everything stands in one frame that runs along the platforms: u along them toward the east, v across toward the north. */
export const FRAME = frameOf([-100, 396], 14.6);
const { from, to } = FRAME, railAt = (u, v) => nearest(...from([u, v]), (l) => l.main).up, topAt = (u, v = 8) => railAt(u, v) + PLATFORM;
const LIGHT = ["#cfccc3", "slabs"], DARK = ["#8a8b8c", "slabs"], HATCH = ["#ebe8df", "hatch"], GROOVES = ["#ece7d8", "grooves"], PLANTS = ["#7c7355", "plants"], WALL = ["#aeaaa1", "blocks"], ASPHALT = "#74736f";
const STEEL = "#5d4f47", GRAY = "#8c9094", BLUE = "#17295c", TILES = ["#ddd8ca", "slabs"], CONCRETE = "#b3b0a8", RAILING = ["#6c7074", "railing"], PANE = ["#b8ced2", "pane"], LAMP = ["#f3efe2", "lamp"];
const word = (text, size) => ({ text, size, paint: "#ffffff", back: BLUE });

/** Paves something long in pieces from west to east. `lanes(u)` lists the strips across it as [from, to, paint, how much higher], each side a function of u or a number. */
function pave(s, breaks, high, lanes) {
  const at = (v, u) => (typeof v === "function" ? v(u) : v);
  for (let i = 0; i + 1 < breaks.length; i++) {
    const n = max(1, ceil((breaks[i + 1] - breaks[i]) / 14));
    for (let k = 0; k < n; k++) {
      const a = breaks[i] + ((breaks[i + 1] - breaks[i]) * k) / n, b = breaks[i] + ((breaks[i + 1] - breaks[i]) * (k + 1)) / n;
      for (const [low, top, paint, more = 0] of lanes((a + b) / 2)) { const [p, q, r, t] = [at(low, a), at(low, b), at(top, b), at(top, a)]; if (max(t - p, r - q) > 0.02) s.face(paint, [a, p, high(a) + more], [b, q, high(b) + more], [b, r, high(b) + more], [a, t, high(a) + more]); }
    }
  }
}
const sorted = (list) => [...new Set(list.map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b);

export function station(k) {
  const put = (name, u, v, up, turn = 0) => k.put(name, ...from([u, v]), up, FRAME.turn + turn), floors = [], packed = [];
  const rings = Object.fromEntries(platforms.map((p) => [p.name, p.outer.map(to)])), P = PASSAGE;
  // The passage in this frame: it runs almost straight across.
  const [sa, sb] = [to(P.at(HALL.from)), to(P.at(P.long))], middle = (sa[0] + sb[0]) / 2, W = middle - P.half, E = middle + P.half, south = sa[1], north = sb[1] - 0.4;
  // Its walls stand a little inside the opening that is cut into the ground.
  const WI = W + 0.16, EI = E - 0.16;
  const flights = Object.fromEntries(FLIGHTS.map((f) => { const [u, v] = to(P.at(f.t, -f.to)); return [f.name, { top: u, v0: v - f.half, v1: v + f.half }]; }));

  // 1. The platforms.
  const deck = k.shape("platforms", { to: 2600, shade: true }), beds = [[-123, -87.5], [-84.5, -49.5], [-46.5, -10], [21, 54], [57.5, 91.5]], crossings = [-86, -48, 55.8];
  {
    const ring = rings["2/4"], us = ring.map((p) => p[0]), [west, east] = [min(...us) + 0.02, max(...us) - 0.02], S = (u) => cutAt(ring, min(east, max(west, u)))[0], N = (u) => cutAt(ring, min(east, max(west, u))).at(-1), stairs = flights["2/4"], hole = [stairs.top, W - 2.2];
    pave(deck, sorted([west, west + 1.2, ...us.slice(0), ...beds.flat(), ...hole, east]).filter((u) => u >= west && u <= east), (u) => topAt(u, 3), (u) => {
      const edge = [[S, (x) => S(x) + 1, LIGHT], [(x) => S(x) + 1, (x) => S(x) + 1.6, DARK], [(x) => S(x) + 1.6, (x) => S(x) + 1.95, GROOVES], [(x) => N(x) - 1.75, (x) => N(x) - 1.5, GROOVES], [(x) => N(x) - 1.5, (x) => N(x) - 0.28, HATCH], [(x) => N(x) - 0.28, N, LIGHT]];
      const low = (x) => S(x) + 1.95, high = (x) => N(x) - 1.75, bed = beds.some(([a, b]) => u > a && u < b);
      if (bed) return [...edge, [low, (x) => S(x) + 3.7, DARK], [(x) => S(x) + 3.7, (x) => N(x) - 3.25, PLANTS, 0.03], [(x) => N(x) - 3.25, high, DARK]];
      if (u > hole[0] && u < hole[1]) return [...edge, [low, stairs.v0, DARK], [stairs.v1, high, DARK]];
      return [...edge, [low, high, DARK]];
    });
    for (const u of [west + 1.1, ...crossings, east - 1.6]) deck.face(GROOVES, [u - 0.22, S(u) + 1.9, topAt(u, 3) + 0.015], [u + 0.22, S(u) + 1.9, topAt(u, 3) + 0.015], [u + 0.22, N(u) - 1.7, topAt(u, 3) + 0.015], [u - 0.22, N(u) - 1.7, topAt(u, 3) + 0.015]);
    for (const [a, b] of beds) for (const [v, w] of [[S, 3.7], [N, -3.25]]) deck.wall([CONCRETE], 0, -0.05, 0.07, [a, b].map((u) => [u, v(u) + w, topAt(u, 3)]));
    // The white guide lines from the roof to the southern track.
    for (const u of [-3.7, 2.4, 9.2]) deck.face(GROOVES, [u - 0.16, S(u) + 1.9, topAt(u, 3) + 0.015], [u + 0.16, S(u) + 1.9, topAt(u, 3) + 0.015], [u + 0.16, -5, topAt(u, 3) + 0.015], [u - 0.16, -5, topAt(u, 3) + 0.015]);
    floors.push([ring.map((p) => [...p, topAt(p[0], 3)]), [[hole[0], stairs.v0], [hole[1], stairs.v0], [hole[1], stairs.v1], [hole[0], stairs.v1]].map((p) => [...p, 0])]);
  }
  {
    const ring = rings["5"], us = ring.map((p) => p[0]), [west, east] = [min(...us) + 0.02, max(...us) - 0.02], S = (u) => cutAt(ring, min(east, max(west, u)))[0], N = (u) => cutAt(ring, min(east, max(west, u))).at(-1), stairs = flights["5"], hole = [stairs.top, W - 2.2];
    pave(deck, sorted([...us, ...hole]), (u) => topAt(u, 9), (u) => {
      const edge = [[S, (x) => S(x) + 0.28, LIGHT], [(x) => S(x) + 0.28, (x) => S(x) + 1.5, HATCH], [(x) => S(x) + 1.5, (x) => S(x) + 1.75, GROOVES]], low = (x) => S(x) + 1.75;
      return u > hole[0] && u < hole[1] ? [...edge, [low, stairs.v0, DARK], [stairs.v1, N, DARK]] : [...edge, [low, N, DARK]];
    });
    floors.push([ring.map((p) => [...p, topAt(p[0], 9)]), [[hole[0], stairs.v0], [hole[1], stairs.v0], [hole[1], stairs.v1], [hole[0], stairs.v1]].map((p) => [...p, 0])]);
  }
  for (const [name, v] of [["2/4", 3], ["5", 9]]) { const ring = rings[name], line = [...ring, ring[0]].map((p) => [...p, topAt(p[0], v)]); deck.wall(WALL, 0, -1.35, 0, line); }
  // A railing closes the western end of platform 5 and its back.
  { const ring = rings["5"], v = 9, back = ring.filter((p) => p[1] > 13).sort((a, b) => a[0] - b[0]); for (const [a, b] of back.slice(0, -1).map((p, i) => [p, back[i + 1]])) if (b[0] - a[0] > 0.5) deck.wall(RAILING, 0, 0, 1.05, [a, b].map((p) => [p[0], p[1] - 0.12, topAt(p[0], v)])); }
  put("platforms", 0, 0, 0);

  // The platform out of use south of the freight tracks, with its white line.
  {
    const ring = OLD_PLATFORM.map(to), us = ring.map((p) => p[0]), [west, east] = [min(...us) + 0.02, max(...us) - 0.02], S = (u) => cutAt(ring, min(east, max(west, u)))[0], N = (u) => cutAt(ring, min(east, max(west, u))).at(-1), high = (u) => survey(...from([u, (S(u) + N(u)) / 2])) + 0.1, s = k.shape("old-platform", { to: 1500 });
    pave(s, sorted(us), high, () => [[S, (x) => N(x) - 1.3, ASPHALT], [(x) => N(x) - 1.3, (x) => N(x) - 1.18, "#d9d7cf"], [(x) => N(x) - 1.18, (x) => N(x) - 0.3, ASPHALT], [(x) => N(x) - 0.3, N, LIGHT]]);
    s.wall(WALL, 0, -1.2, 0, [...ring, ring[0]].map((p) => [...p, high(p[0])]));
    put("old-platform", 0, 0, 0);
    floors.push([ring.map((p) => [...p, high(p[0])])]);
  }

  // 2. Two roofs that slope down to a gutter in their middle, on one row of posts.
  const roof = k.shape("station-roofs", { to: 2600, shade: true });
  for (const [v0, v1, valley, near, posts, name] of [[-4.65, 3.05, -0.75, 3, [-5.8, 6.55, 12.7, 19.3], "2/4"], [11.7, 20.6, 16.35, 9, [-5.8, 1.5, 8.4, 13.4, 19.3], "5"]]) {
    const u0 = -7.2, u1 = 20.9, z = topAt(7, near), edge = z + 4.35, low = z + 3.62, thick = 0.24;
    for (const [a, b, za, zb] of [[v0, valley, edge, low], [valley, v1, low, edge]]) {
      roof.face(["#8d9196", "ribs"], [u0, a, za], [u1, a, za], [u1, b, zb], [u0, b, zb]);
      roof.face("#d5d3cc", [u0, a, za - thick], [u1, a, za - thick], [u1, b, zb - thick], [u0, b, zb - thick]);
      for (const u of [u0, u1]) roof.face("#6b6f73", [u, a, za - thick], [u, b, zb - thick], [u, b, zb], [u, a, za]);
    }
    for (const [v, h] of [[v0, edge], [v1, edge]]) roof.bar("#5f6367", [u0, v, h - 0.13], [u1, v, h - 0.13], 0.1, 0.34);
    roof.bar("#4d5154", [u0, valley, low + 0.03], [u1, valley, low + 0.03], 0.42, 0.05);
    for (const u of posts) {
      roof.bar(STEEL, [u, valley, z], [u, valley, low - thick], 0.26, 0.26).bar(CONCRETE, [u, valley, z - 0.05], [u, valley, z + 0.12], 0.5, 0.5);
      for (const [v, h] of [[v0 + 0.25, edge], [v1 - 0.25, edge]]) roof.bar(STEEL, [u, valley, low - thick - 0.16], [u, v, h - thick - 0.12], 0.16, 0.26);
    }
    for (const v of [valley - 2, valley + 2]) { roof.bar(STEEL, [u0 + 0.2, v, low + 0.02], [u1 - 0.2, v, low + 0.02], 0.1, 0.16); for (let u = u0 + 2.5; u < u1 - 1; u += 4.6) roof.bar(LAMP, [u, v + 0.35, low - 0.06], [u + 1.5, v + 0.35, low - 0.06], 0.16, 0.07); }
    // Signs that hang from the roof.
    const sides = name === "5" ? [["5", v0 + 1.9]] : [["4", v1 - 1.6], ["2", v0 + 1.6]];
    for (const [text, v] of sides) for (const u of [u0 + 1.2, u1 - 1.2]) { roof.board(word(text, [0.62, 0.62]), [u, v, z + 2.95], 0.62, 0.62, 0); for (const d of [-0.22, 0.22]) roof.bar(GRAY, [u, v + d, z + 3.2], [u, v + d, low + 0.35], 0.03); }
    for (const v of [v0 + 0.9, v1 - 0.9]) roof.board(word("Oelde", [2.4, 0.5]), [7, v, z + 3.05], 2.4, 0.5, 90);
    // A clock that looks both ways.
    const cu = 10.2, cv = name === "5" ? v0 + 1.7 : v1 - 1.6; roof.tube("#f4f4f0", [cu - 0.09, cv, z + 2.95], [cu + 0.09, cv, z + 2.95], 0.36, 0.36, 20).bar(GRAY, [cu, cv, z + 3.3], [cu, cv, low + 0.3], 0.05);
    for (const d of [-0.1, 0.1]) roof.bar("#1b1d20", [cu + d, cv, z + 2.95], [cu + d, cv + 0.2, z + 3.08], 0.035).bar("#1b1d20", [cu + d, cv, z + 2.95], [cu + d, cv - 0.02, z + 3.25], 0.025);
  }
  put("station-roofs", 0, 0, 0);

  // 3. The passage, its stairs and lifts.
  const way = k.shape("passage", { to: 700 }), F = P.floor, head = F + 2.45, lidded = (v) => survey(...from([middle, v])) + 0.03;
  way.face(["#908f8b", "slabs"], [W, south, F + 0.02], [E, south, F + 0.02], [E, north + 0.4, F + 0.02], [W, north + 0.4, F + 0.02]);
  for (const v of [middle - 0.2]) way.face(GROOVES, [v, south, F + 0.03], [v + 0.4, south, F + 0.03], [v + 0.4, north + 0.6, F + 0.03], [v, north + 0.6, F + 0.03]);
  const gaps = Object.values(flights).map((f) => [f.v0, f.v1]).sort((a, b) => a[0] - b[0]), stops = [south, ...gaps.flat(), north];
  for (let i = 0; i < stops.length; i += 2) way.face(TILES, [WI, stops[i], F], [WI, stops[i + 1], F], [WI, stops[i + 1], head], [WI, stops[i], head]);
  way.face(TILES, [EI, south, F], [EI, north, F], [EI, north, head], [EI, south, head]);
  way.face("#c9c7bf", [W, south, head], [E, south, head], [E, north, head], [W, north, head]);
  // The hall of the station building.
  { const [h0, h1] = [to(P.at(HALL.to))[1], south], right = middle + HALL.right - 0.1, G = HALL.floor + 0.03, over = F + 2.95;
    way.face(LIGHT, [WI, h0 - 0.4, G], [right, h0 - 0.4, G], [right, h1, F + 0.02], [WI, h1, F + 0.02]).face("#dedad0", [WI, h0, over], [right, h0, over], [right, h1, over], [WI, h1, over]);
    for (const [a, b] of [[[right, h0 + 0.5], [right, h1]], [[right, h1], [E, h1]], [[WI, h1], [WI, h0 + 0.5]]]) way.face("#e6ddca", [...a, F - 0.1], [...b, F - 0.1], [...b, over], [...a, over]);
    way.face("#e6ddca", [WI, h1 - 0.02, head], [E, h1 - 0.02, head], [E, h1 - 0.02, over], [WI, h1 - 0.02, over]);
    way.face(GROOVES, [middle - 0.2, h1 - 2.6, F + 0.05], [middle + 0.2, h1 - 2.6, F + 0.05], [middle + 0.2, h1, F + 0.05], [middle - 0.2, h1, F + 0.05]).face(GROOVES, [middle - 0.2, h1 - 3, F + 0.1], [15.6, h1 - 3, F + 0.1], [15.6, h1 - 2.6, F + 0.1], [middle - 0.2, h1 - 2.6, F + 0.1]);
    for (const u of [9.5, 13, 16.5]) for (const v of [h1 - 1.4, h1 - 4]) way.bar(LAMP, [u - 0.6, v, over - 0.05], [u + 0.6, v, over - 0.05], 0.3, 0.06);
    way.board({ text: "Gleise 2 4 5", size: [2.6, 0.42], paint: "#ffffff", back: BLUE }, [middle, h1 - 0.1, head + 0.28], 2.6, 0.42, -90, 0.04); }
  for (let v = south + 2; v < north; v += 4.5) way.bar(LAMP, [middle - 0.7, v, head - 0.06], [middle + 0.7, v, head - 0.06], 0.18, 0.08);
  for (const f of Object.values(flights)) for (const [v, w] of [[f.v0, 1], [f.v1, -1]]) way.wall(["#9aa0a4"], 0.0, 0.88, 0.94, [[W + 0.1, v + 0.1 * w, F], [f.top, v + 0.1 * w, topAt(0, 3)]]);
  // What covers it between the tracks: stones on a slab, at the height of the ground beside it.
  const cover = k.shape("passage-cover", { to: 1600, shade: true });
  for (let v = -24; v < north - 0.1; v += 2) { const w = min(v + 2, north); if (v > gaps[0][0] - 4 && v < gaps[0][1] + 2.6) continue; const [a, b] = [min(lidded(v), railAt(middle, v) - 0.36), min(lidded(w), railAt(middle, w) - 0.36)].map((h) => max(h, head + 0.25)); cover.face(["#85807a", "stones"], [W - 0.35, v, a], [E + 0.35, v, a], [E + 0.35, w, b], [W - 0.35, w, b]); }
  put("passage-cover", 0, 0, 0);
  for (const [name, f] of Object.entries(flights)) {
    const near = name === "5" ? 9 : 3, high = topAt(f.top, near), run = W - f.top, n = 25;
    for (let i = 0; i < n; i++) { const a = W - (run * i) / n, z = F + ((high - F) * (i + 1)) / n; way.box(i % 12 === 11 ? "#c9c5ba" : "#b2afa7", a - run / n, a, f.v0 + 0.03, f.v1 - 0.03, z - 0.3, z - 0.02); }
    for (const v of [f.v0 + 0.02, f.v1 - 0.02]) way.face(TILES, [f.top, v, high - 0.3], [W, v, F], [W, v, high - 0.45], [f.top, v, high]);
    way.block(CONCRETE, head, high - 0.06, [[W - 2.2, f.v0], [W + 0.1, f.v0], [W + 0.1, f.v1], [W - 2.2, f.v1]]);
    // The railing around the opening.
    const s = k.shape(`stairs-${name}`, { to: 420 });
    s.wall(RAILING, 0, 0.02, 1.05, [[f.top, f.v0 - 0.06, high], [W - 2.1, f.v0 - 0.06, high], [W - 2.1, f.v1 + 0.06, high], [f.top, f.v1 + 0.06, high]]);
    s.board({ text: name === "5" ? "Gleis 5" : "Gleis 2 4", size: [1.7, 0.42], paint: "#ffffff", back: BLUE }, [f.top - 0.3, (f.v0 + f.v1) / 2, high + 2.55], 1.7, 0.42, 0);
    put(`stairs-${name}`, 0, 0, 0);
    // The lift.
    const l0 = 14.1, l1 = 17.3, m0 = (f.v0 + f.v1) / 2 - 1.2, m1 = m0 + 2.45, t = high + 3.1, lift = k.shape(`lift-${name}`, { to: 900, shade: true });
    for (const [u, v] of [[l0, m0], [l1, m0], [l1, m1], [l0, m1]]) lift.bar(GRAY, [u, v, high], [u, v, t], 0.14);
    for (const z of [high + 0.08, high + 1.1, high + 2.3, t - 0.08]) for (const [a, b] of [[[l0, m0], [l1, m0]], [[l1, m0], [l1, m1]], [[l1, m1], [l0, m1]], [[l0, m1], [l0, m0]]]) lift.bar(GRAY, [...a, z], [...b, z], 0.09);
    for (const [a, b] of [[[l0, m0], [l1, m0]], [[l1, m0], [l1, m1]], [[l1, m1], [l0, m1]]]) lift.face(PANE, [...a, high], [...b, high], [...b, t], [...a, t]);
    lift.box("#a8acb0", l0 - 0.02, l0 + 0.06, m0 + 0.55, m1 - 0.55, high, high + 2.15).box("#7d8286", l0 - 0.15, l1 + 0.15, m0 - 0.15, m1 + 0.15, t, t + 0.22);
    put(`lift-${name}`, 0, 0, 0);
    way.face("#a4a8ab", [EI - 0.03, m0 + 0.6, F], [EI - 0.03, m1 - 0.6, F], [EI - 0.03, m1 - 0.6, F + 2.1], [EI - 0.03, m0 + 0.6, F + 2.1]);
  }
  put("passage", 0, 0, 0);
  // The northern exit: a wall with the opening, and two walls that curve away from it as the bank gets lower.
  const portal = k.shape("north-exit", { to: 1500, shade: true }), T = 28.75;
  portal.box(["#a9a69e", "blocks"], -3.5, W, north, north + 0.4, F - 1, T).box(["#a9a69e", "blocks"], E, 22, north, north + 0.4, F - 1, T).box(["#a9a69e", "blocks"], W, E, north, north + 0.4, head, T).box("#bdbab2", -3.6, 22.1, north - 0.08, north + 0.5, T, T + 0.14);
  portal.wall(RAILING, 0, 0, 1.05, [[-3.5, north + 0.2, T + 0.12], [22, north + 0.2, T + 0.12]]);
  for (const line of [[[W - 0.1, north + 0.4], [W - 0.4, north + 2.4], [W - 1.4, north + 4.6], [W - 3.2, north + 6.6], [W - 6, north + 8]], [[E + 0.1, north + 0.4], [E + 0.4, north + 2.6], [E + 1.5, north + 5], [E + 3.4, north + 7], [E + 6, north + 8.2]]]) line.slice(0, -1).forEach((a, i) => {
    const b = line[i + 1], high = (j) => T - 0.1 - ((T - F - 0.7) * j) / 4;
    portal.face(["#a9a69e", "blocks"], [...a, F - 0.6], [...b, F - 0.6], [...b, high(i + 1)], [...a, high(i)]).bar("#bdbab2", [...a, high(i) + 0.05], [...b, high(i + 1) + 0.05], 0.34, 0.12);
  });
  // The path to the car park, between the walls.
  { const wide = [[0.4, 0.1], [2.5, 0.5], [4.8, 1.4], [6.8, 3.2], [8.2, 5.8]]; wide.slice(0, -1).forEach(([d, o], i) => { const [e, q] = wide[i + 1]; portal.face(["#97958f", "slabs"], [W - o, north + d, F + 0.1 + d * 0.012], [E + o, north + d, F + 0.1 + d * 0.012], [E + q, north + e, F + 0.1 + e * 0.012], [W - q, north + e, F + 0.1 + e * 0.012]); }); }
  portal.face(GROOVES, [middle - 0.2, north + 0.4, F + 0.13], [middle + 0.2, north + 0.4, F + 0.13], [middle + 0.2, north + 8.2, F + 0.22], [middle - 0.2, north + 8.2, F + 0.22]);
  portal.board({ text: "Oelde  Gleise 2 4 5", size: [3.6, 0.5], paint: "#ffffff", back: BLUE }, [middle, north + 0.5, head + 0.55], 3.6, 0.5, 90);
  put("north-exit", 0, 0, 0);
  floors.push([[[W - 0.4, -23.6], [E + 0.4, -23.6], [E + 0.4, north], [W - 0.4, north]].map((p) => [...p, lidded(-20)])]);

  // 4. Furniture.
  const lamp = k.shape("lamp", { to: 900, shade: true });
  lamp.tube("#8b8f92", [0, 0, 0], [0, 0, 5.2], 0.07, 0.05, 6).bar("#7c8083", [0, -0.45, 5.22], [0, 0.45, 5.22], 0.28, 0.09).bar(LAMP, [0, -0.4, 5.16], [0, 0.4, 5.16], 0.22, 0.03);
  const N24 = -0.25, S24 = -6.7;
  for (const u of [-118.5, -103.5, -88.7, -73.8, -59, -43.9, -28.7, -13.2, 27, 42, 57, 72, 87]) for (const v of [N24, S24]) put("lamp", u, v, topAt(u, 3));
  for (const u of [-119, -99, -79.2, -59.5, -40, -30, 26, 46, 66, 86]) put("lamp", u, 14.05, topAt(u, 9));
  const name = k.shape("name-sign", { to: 700 });
  for (const v of [-1.1, 1.1]) name.bar(GRAY, [0, v, 0], [0, v, 3.1], 0.08);
  name.board(word("Oelde", [2.5, 0.62]), [0, 0, 2.7], 2.5, 0.62, 0);
  for (const u of [-108, -66, 35, 76]) put("name-sign", u, u < 0 ? -3.2 : -3.4, topAt(u, 3), 90);
  for (const u of [-108, -66, 36, 74]) put("name-sign", u, 14.1, topAt(u, 9), 90);
  const bench = k.shape("bench", { to: 260 });
  for (const x of [-0.75, 0.75]) bench.bar("#6f7376", [x, 0, 0], [x, 0, 0.42], 0.07).bar("#6f7376", [x, 0.22, 0.42], [x, 0.3, 0.86], 0.05);
  for (const y of [-0.18, -0.02, 0.14]) bench.bar("#55595c", [-0.95, y, 0.45], [0.95, y, 0.45], 0.12, 0.04); for (const z of [0.62, 0.78]) bench.bar("#55595c", [-0.95, 0.27, z], [0.95, 0.27, z], 0.03, 0.12);
  const bin = k.shape("bins", { to: 260 });
  for (const [x, c] of [[-0.5, "#3d6fb0"], [0, "#d6b21f"], [0.5, "#6d7073"]]) bin.box("#a9adb0", x - 0.22, x + 0.22, -0.2, 0.2, 0.12, 0.95).box(c, x - 0.22, x + 0.22, -0.21, 0.21, 0.95, 1.08);
  const board = k.shape("timetable", { to: 300 });
  for (const x of [-0.95, 0.95]) board.bar(GRAY, [x, 0, 0], [x, 0, 2.2], 0.08);
  board.bar(BLUE, [-0.95, 0, 2.13], [0.95, 0, 2.13], 0.1, 0.24).bar("#eceae2", [-0.9, 0, 1.4], [0.9, 0, 1.4], 0.06, 1.15); for (const x of [-0.45, 0.45]) for (const y of [-0.04, 0.04]) board.box(x < 0 ? "#f0d64a" : "#fbfaf5", x - 0.36, x + 0.36, y - 0.005, y + 0.005, 0.9, 1.88);
  const machine = k.shape("ticket-machine", { to: 300 });
  machine.box("#d9dbdc", -0.42, 0.42, -0.28, 0.28, 0, 1.9).box("#c1272d", -0.43, 0.43, -0.29, 0.29, 1.62, 1.92).box("#27333d", -0.3, 0.3, -0.3, -0.27, 1.05, 1.5);
  for (const u of [-1.5, 9.3, 14]) put("bench", u, u > 0 ? -3.5 : -3.6, topAt(u, 3)); for (const u of [-100, -70, -60, -35, 30, 48, 66]) put("bench", u, S24 - 0.7, topAt(u, 3), 180);
  for (const u of [9.4, 13]) put("bench", u, 18.4, topAt(u, 9)); for (const [u, v] of [[-8.6, -1.2], [19.6, 1.2], [-55, -7.4], [52, -7.4]]) put("bins", u, v, topAt(u, 3), 90);
  put("bins", -8, 14.6, topAt(-8, 9), 90); for (const [u, v] of [[-8.9, -2.8], [21.6, -2.6]]) put("ticket-machine", u, v, topAt(u, 3), 90); put("ticket-machine", -7.8, 17.6, topAt(-8, 9), 90);
  for (const [u, v] of [[-9.2, -4.6], [20.2, -3.8]]) put("timetable", u, v, topAt(u, 3), 90); put("timetable", 18.6, 18.6, topAt(18, 9), 90);
  // The white cabinet, and the shaft with a railing around it.
  // The shelter itself is a building of its own, w1067671347.
  put("bench", -13.6, 17.4, topAt(-12, 9)); put("bench", -11, 17.4, topAt(-12, 9));
  const box = k.shape("cabinet", { to: 500, shade: true }); box.box("#eceeec", -1.45, 1.45, -0.32, 0.32, 0.1, 1.5).box("#c9cccb", -1.5, 1.5, -0.36, 0.36, 1.5, 1.57).box(CONCRETE, -1.5, 1.5, -0.36, 0.36, -0.4, 0.1);
  put("cabinet", 26.8, 17.3, survey(...from([26.8, 17.3])));
  const shaft = k.shape("shaft", { to: 500, shade: true });
  for (const [x0, x1, y0, y1] of [[-2.45, 2.45, -1.6, -1.4], [-2.45, 2.45, 1.4, 1.6], [-2.45, -2.25, -1.4, 1.4], [2.25, 2.45, -1.4, 1.4]]) shaft.box(CONCRETE, x0, x1, y0, y1, -0.1, 0.42);
  shaft.box("#3b3d3f", -2.25, 2.25, -1.4, 1.4, -0.1, 0.06).box("#7d8285", -1.2, 0.8, -0.6, 0.7, 0.05, 1.0).tube("#f1f1ee", [1.5, 0.1, 0.05], [1.5, 0.1, 0.7], 0.35, 0.35, 12).wall(RAILING, 0, 0, 1, [[-2.35, -1.5, 0.42], [2.35, -1.5, 0.42], [2.35, 1.5, 0.42], [-2.35, 1.5, 0.42], [-2.35, -1.5, 0.42]]);
  put("shaft", 36.2, -1.6, topAt(36, 3));
  // Loudspeakers and a mirror would be guesses, so they are left out.
  return { floors: floors.map((rings) => rings.map((r) => r.map(([u, v, z]) => [...from([u, v]), z]))) };
}
