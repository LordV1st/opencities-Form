// What the yards and gardens of Oelde's schools and kindergartens are made of: sand and paint on the ground, benches, tables, fences, climbing frames, swings, slides, sails and seats of stone.
// Everything is given in the grid of the site that the buildings are drawn in (oelde-schule-kit.mjs): [x, y] in meters, and a height above the ground of the map at that spot.
import { cell, chances, cloud, cut, DULL, fromSvg, ground, leaves, METAL, PAINT, painted, paving, PICTURE, putOnMap, STONE, tuft, wires, wood } from "./oelde-park-kit.mjs";
import { CENTER, inside, KX, KY, parkOf } from "./oelde-park-data.mjs";

const { PI, abs, ceil, cos, hypot, max, min, round, sin } = Math;
const rad = (a) => (a * PI) / 180, rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * max(0, min(1, t)));
/** The aerial photos that say where everything stands. */
const PHOTOS = "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0";

// Loose ground: many small spots of two colors, and soft patches over them.
const loose = (a, b, k, fine, wide = 0.5) => painted(256, 256, (u, v) => mix(rgb(a), rgb(b), (cloud(u, v, fine, k, 2) - 0.5) * 2.6 + 0.5 + (cloud(u, v, 3, k + 7, 3) - 0.5) * wide));
// Leaves without a gap between them, for clipped hedges and bushes. `leaves` of the park has gaps, and a hedge made of it showed through.
const leafy = (a, b, dark, k) => painted(256, 256, (u, v) => { const n = cloud(u, v, 10, k, 4), fine = cloud(u, v, 64, k + 9, 2); return mix(mix(rgb(a), rgb(b), n * 2.4 - 0.7), rgb(dark), 1.5 - fine * 2.6).map((c) => c + (fine - 0.5) * 60); });
const words = (w, h, back, lines) => fromSvg(w, h, `<rect width="${w}" height="${h}" fill="${back}"/>${lines.map(([x, y, size, color, text, more = ""]) => `<text x="${x}" y="${y}" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="${size}" fill="${color}" ${more}>${text}</text>`).join("")}`);
// Flat stones that lie on each other without mortar, from the darkest joint to the lightest stone.
const stacked = (w, h, k) => {
  const c = chances(k), out = [];
  for (let y = 0; y < h; ) {
    const high = min(h - y, 9 + c() * 17);
    for (let x = -c() * 40; x < w; ) {
      const long = 26 + c() * 74, v = 120 + c() * 110, warm = c() * 14, ring = [[2, 2 + c() * 2], [long - 2, 1 + c() * 3], [long - 1 - c() * 5, high - 2], [1 + c() * 5, high - 1 - c() * 2]];
      // One that leaves the picture on the right comes in again on the left.
      for (const o of x + long > w ? [0, -w] : [0]) out.push(`<polygon points="${ring.map(([u, t]) => `${x + o + u},${y + t}`).join(" ")}" fill="rgb(${[v + warm, v, v - warm].map(round)})"/>`);
      x += long;
    }
    y += high;
  }
  const made = fromSvg(w, h, `<rect width="${w}" height="${h}" fill="#3b3a38"/>${out.join("")}`);
  return async () => ({ ...(await made()), repeats: true });
};
/** The pictures, by number. A model's file holds only those it shows. */
const P = { wire: 0, sand: 1, chips: 2, log: 3, hedge: 4, slabs: 5, red: 6, ketteler: 7, clay: 8, grass: 9, strumpf: 10, asphalt: 11, setts: 12, paint: 13, turf: 14, sedum: 15, straw: 16, twigs: 17, stones: 18 };
const pictures = {
  [P.wire]: Object.assign(wires(), { cutout: true }), [P.sand]: loose("#d9c8a2", "#c2ac82", 3, 48), [P.chips]: loose("#a9835a", "#6f5138", 11, 26, 0.3), [P.log]: wood("#b08a62", "#c7a47c", "#7a5a3e"), [P.asphalt]: loose("#969490", "#82807c", 23, 64, 0.4), [P.paint]: loose("#ffffff", "#e6e6e6", 51, 40, 0.3), [P.setts]: paving("#a9a7a0", "#8a8881", 12, 16, { spread: 30 }), [P.clay]: loose("#b9694a", "#a55b40", 41, 60, 0.4),
  // Tall dry grass, and a shrub in winter with hardly a leaf on it
  [P.straw]: tuft(320, 320, 190, 14, 23, ["#b7a56c", "#6f6a3a", "#c9b083"], 1.1), [P.twigs]: tuft(320, 320, 170, 0, 37, ["#94735a", "#4b392e", "#94735a"], 1.5),
  [P.stones]: stacked(512, 512, 83), [P.turf]: loose("#4d7447", "#40643d", 61, 64, 0.3), [P.sedum]: loose("#7a6a45", "#59492f", 71, 30, 0.8),
  [P.hedge]: leafy("#4d6436", "#6d8449", "#2c3b22", 2), [P.slabs]: paving("#a7a5a0", "#7d7b76", 6, 10), [P.red]: paving("#a35f4b", "#7e4e40", 6, 12), [P.grass]: loose("#6f8a45", "#8a9c58", 19, 40, 0.5),
  [P.ketteler]: words(1024, 256, "#2f3a44", [[512, 118, 74, "#f2f2ee", "Von-Ketteler-", 'text-anchor="middle"'], [512, 208, 74, "#f2f2ee", "Grundschule", 'text-anchor="middle"']]), [P.strumpf]: words(1024, 160, "#574f4b", [[512, 118, 118, "#f4f2ee", "Langstrümpfe", 'text-anchor="middle"']]),
};
const pic = (n, usual, under = DULL, tint = "#ffffff") => [PICTURE, tint, n, usual, under];
/** Surfaces and paints that the yards share. */
export const LOOK = {
  sand: pic(P.sand, "#cfbb93"), chips: pic(P.chips, "#8d6a49"), slabs: pic(P.slabs, "#9d9b96", STONE), red: pic(P.red, "#96604f", STONE), clay: pic(P.clay, "#b06247"), asphalt: pic(P.asphalt, "#8c8a86", STONE), setts: pic(P.setts, "#a19f98", STONE), grass: pic(P.grass, "#7c9250"), hedge: pic(P.hedge, "#56693c"), turf: pic(P.turf, "#466c42"), sedum: pic(P.sedum, "#6a5a3b"), straw: pic(P.straw, "#94894f"), twigs: pic(P.twigs, "#6e5646"), ketteler: pic(P.ketteler, "#2f3a44", PAINT), strumpf: pic(P.strumpf, "#574f4b", PAINT),
  timber: pic(P.log, "#b7926a"), wood: [DULL, "#a9835c"], dark: [DULL, "#6b5442"], gray: [STONE, "#a9a7a1"], pale: [STONE, "#c9c4b8"], concrete: [STONE, "#b4b2ac"], curb: [STONE, "#94928d"], steel: [METAL, "#a7adb0"], zinc: [METAL, "#8f9598"], white: [PAINT, "#ecebe5"], green: [PAINT, "#2f6b45"], red_: [PAINT, "#b8332f"], blue: [PAINT, "#2c5f9e"], yellow: [PAINT, "#e4b62c"], rope: [DULL, "#8c2f2b"], line: [DULL, "#e9e8e2"], soil: [DULL, "#6f5b46"],
};
/** A plain color as a picture. Plain surfaces lose corners when a model is packed, and paint would sink into the floor under it. */
const firm = (look) => (look[0] === PICTURE ? look : pic(P.paint, look[1], look[0], look[1]));
/** Flat stones on top of each other in one color, for a dry wall or a cage of steel wire that is filled with them. */
export const stones = (tint, usual) => pic(P.stones, usual, STONE, tint);
/** Wire mesh or a net in one color. */
export const wire = (color) => pic(P.wire, color, METAL, color);

/** Corners along a part of a circle, from one angle to another in degrees. */
export const arc = (x, y, r, from, to, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = rad(from + ((to - from) * i) / n); return [x + r * cos(a), y + r * sin(a)]; });
/** An outline around a spot with `n` corners. */
export const disc = (x, y, r, n = 20, from = 0) => Array.from({ length: n }, (_, i) => { const a = rad(from + (i * 360) / n); return [x + r * cos(a), y + r * sin(a)]; });
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A small grid of its own around a spot, turned from the site's x axis toward its y axis, in degrees. */
export const turned = (x, y, turn = 0) => { const c = cos(rad(turn)), s = sin(rad(turn)); return ([u, v, ...h]) => [x + u * c - v * s, y + u * s + v * c, ...h]; };

/** The parts, for one model `m` on one site. `fine` is the size of the squares that everything on the ground is cut into. */
function yard(site, m, fine) {
  const spot = (p) => { const [lat, lon] = site.earth(p); return parkOf([(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY]); }, [w, e, s, n] = [[-500, 0], [500, 0], [0, -500], [0, 500]].map(spot);
  const flat = ([x, y]) => [0, 1].map((j) => (w[j] + e[j]) / 2 + ((e[j] - w[j]) * x + (n[j] - s[j]) * y) / 1000), high = (p) => ground(...flat(p)), at = ([x, y, h = 0]) => [...flat([x, y]), high([x, y]) + h];
  // From the site's own level, which the buildings use, to the map's zero.
  const zero = high([0, 0]) - site.ground([0, 0]), level = ([x, y, z]) => [...flat([x, y]), z + zero];
  const split = (a, b, long) => { const k = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / long)); return Array.from({ length: k }, (_, i) => [i / k, (i + 1) / k].map((t) => a.map((v, j) => v + (b[j] - v) * t))); };
  const rod = (look, list, r, o) => m.tube(look, list.map(at), r, { sides: 6, ...o });
  /** A box on a small grid `q`, from [u0, v0, low] to [u1, v1, high] above the ground in its middle. */
  const box = (look, q, [u0, v0, z0], [u1, v1, z1], o) => { const h = high(q([0, 0])); m.box(look, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((c) => flat(q(c))), h + z0, h + z1, { base: z0 > 0.1, ...o }); };
  /** A long box that follows the ground, such as a curb, a wall or a hedge. */
  const row = (look, list, wide, tall, { deep = 0.2, long = 2.5, closed = false, top, over = 0 } = {}) => (closed ? [...list, list[0]] : list).slice(1).forEach((b, i) => {
    const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = wide / 2, from = a.map((v, j) => v - t[j] * over), to = b.map((v, j) => v + t[j] * over);
    for (const [p, q] of split(from, to, long)) { const ring = [[p, 1], [q, 1], [q, -1], [p, -1]].map(([c, k]) => [c[0] - t[1] * e * k, c[1] + t[0] * e * k]), h = [high(p), high(q), high(q), high(p)]; m.box(look, ring.map(flat), h.map((v) => v - deep), h.map((v) => v + tall), { top }); }
  });
  const Y = {
    m, at, high, flat, level, rod, box, row, zero,
    area: (look, ring, lift = 0.03, { holes = [], ...o } = {}) => m.lay(firm(look), ring.map(flat), lift, { holes: holes.map((h) => h.map(flat)), size: 1.6, fine, ...o }),
    stripe: (look, list, wide = 0.1, lift = 0.055) => m.line(firm(look), list.map(flat), wide, lift, { size: 1.6, fine }),
    ringed: (look, x, y, r, wide = 0.1, lift = 0.055, n = 28) => Y.area(look, disc(x, y, r + wide / 2, n), lift, { holes: [disc(x, y, r - wide / 2, n)] }),
    dots: (look, x, y, r, n, size = 0.22, lift = 0.055) => { for (const p of disc(x, y, r, n)) Y.area(look, disc(...p, size, 7), lift); },
    /** Sand or wood chips in a low edge. */
    pit: (look, ring, { edge = LOOK.dark, wide = 0.12, tall = 0.1 } = {}) => { Y.area(look, ring, 0.055); if (edge) row(edge, ring, wide, tall, { closed: true }); },
    /** Paving in light and dark bands across the way `turn`. */
    bands: (ring, turn, { step = 0.9, light = [STONE, "#c4c2ba"], dark = LOOK.slabs, lift = 0.025 } = {}) => { Y.area(dark, ring, lift); const q = turned(0, 0, turn), back = turned(0, 0, -turn), r = ring.map(back), us = r.map((p) => p[0]); for (let u = ceil(min(...us) / step) * step; u < max(...us); u += step) { const clip = cut(cut(r, (p) => p[0] - u), (p) => u + step / 2 - p[0]); if (clip.length > 2) Y.area(light, clip.map(q), lift + 0.012); } },
    /** A pencil as tall as a person and more. */
    pencil: (x, y, color, tall = 2.3, r = 0.17) => { rod([PAINT, color], [[x, y, -0.1], [x, y, tall - 0.42]], r, { sides: 6 }); rod(LOOK.wood, [[x, y, tall - 0.42], [x, y, tall - 0.12]], [r, r * 0.3], { sides: 6 }); rod([PAINT, color], [[x, y, tall - 0.12], [x, y, tall]], [r * 0.3, 0.01], { sides: 6 }); },
    /** A board to rock on. */
    seesaw: (x, y, turn, long = 3) => { const q = turned(x, y, turn); rod(LOOK.zinc, [[0, -0.2, 0.45], [0, 0.2, 0.45]].map(q), 0.06); rod(LOOK.timber, [[0, 0, -0.1], [0, 0, 0.45]].map(q), 0.09, { sides: 8, size: 1.3 }); rod(LOOK.timber, [[-long / 2, 0, 0.3], [long / 2, 0, 0.75]].map(q), 0.08, { sides: 8, size: 1.3 }); for (const k of [-1, 1]) { const u = k * (long / 2 - 0.4), z = 0.75 + k * 0.17; rod(LOOK.steel, [[u, 0, 0.525 + (u / long) * 0.45], [u, 0, z]].map(q), 0.02, { sides: 5 }); rod(LOOK.steel, [[u, -0.2, z], [u, 0.2, z]].map(q), 0.02, { sides: 5 }); } },
    pole: (look, x, y, tall, r = 0.05, o) => rod(look, [[x, y, -0.1], [x, y, tall]], r, o),
    /** A cut block of stone. */
    block: (look, x, y, w, d, tall, turn = 0) => { const q = turned(x, y, turn), h = high([x, y]); m.rock(look, [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map((c) => flat(q(c))), h - 0.15, h + tall, { rough: 0.02, top: 0.02, step: 0.7 }); },
    boulder: (look, x, y, r, tall, k = 1) => { const c = chances(round(abs(x * 97 + y * 31) * 10) + k + 5), h = high([x, y]); m.rock(look, disc(x, y, r, 6, k * 23).map((p) => flat(p.map((v, j) => v + ([x, y][j] - v) * c() * 0.35))), h - 0.15, h + tall, { rough: 0.07, top: 0.3, step: 0.45 }); },
    stump: (look, x, y, r = 0.18, tall = 0.42) => rod(look, [[x, y, -0.1], [x, y, tall]], r, { sides: 9, end: [DULL, "#cdab7f"] }),
    bench: (x, y, turn, { long = 1.8, back = true, slats = [DULL, "#a07c55"], legs = LOOK.zinc } = {}) => {
      const q = turned(x, y, turn), e = long / 2 - 0.25;
      for (const u of [-e, e]) { box(legs, q, [u - 0.03, -0.2, -0.1], [u + 0.03, 0.2, 0.42]); if (back) box(legs, q, [u - 0.03, 0.2, -0.1], [u + 0.03, 0.26, 0.82]); }
      for (const v of [-0.16, 0, 0.16]) box(slats, q, [-long / 2, v - 0.065, 0.42], [long / 2, v + 0.065, 0.46]);
      if (back) for (const z of [0.56, 0.72]) box(slats, q, [-long / 2, 0.17, z], [long / 2, 0.2, z + 0.11]);
    },
    /** A table with a bench on both long sides. */
    picnic: (x, y, turn, { long = 1.9, look = LOOK.wood, legs = LOOK.zinc } = {}) => { const q = turned(x, y, turn); box(look, q, [-long / 2, -0.38, 0.7], [long / 2, 0.38, 0.75]); for (const v of [-0.78, 0.78]) box(look, q, [-long / 2, v - 0.15, 0.42], [long / 2, v + 0.15, 0.46]); for (const u of [-long / 2 + 0.3, long / 2 - 0.3]) { box(legs, q, [u - 0.04, -0.3, -0.1], [u + 0.04, 0.3, 0.7]); for (const v of [-0.78, 0.78]) box(legs, q, [u - 0.03, v - 0.1, -0.1], [u + 0.03, v + 0.1, 0.42]); } },
    /** Table tennis on concrete legs, with a net of steel. */
    pingpong: (x, y, turn, top = LOOK.blue) => { const q = turned(x, y, turn); for (const u of [-0.75, 0.75]) box(LOOK.concrete, q, [u - 0.12, -0.5, -0.1], [u + 0.12, 0.5, 0.7]); box(LOOK.concrete, q, [-1.37, -0.76, 0.68], [1.37, 0.76, 0.76], { top }); for (const [a, b] of [[[-1.35, -0.74], [1.35, -0.72]], [[-1.35, 0.72], [1.35, 0.74]], [[-1.35, -0.01], [1.35, 0.01]], [[-1.36, -0.74], [-1.33, 0.74]], [[1.33, -0.74], [1.36, 0.74]]]) box(LOOK.white, q, [...a, 0.755], [...b, 0.765]); box(LOOK.zinc, q, [-0.015, -0.8, 0.76], [0.015, 0.8, 0.91]); },
    /** Arches of steel tube to lean bicycles on. */
    racks: (x, y, turn, n, { step = 0.9, long = 0.8, tall = 0.8 } = {}) => { for (let i = 0; i < n; i++) { const q = turned(x, y, turn), u = (i - (n - 1) / 2) * step, e = long / 2; rod(LOOK.steel, [[u, -e, -0.1], [u, -e, tall - 0.12], [u, -e + 0.12, tall], [u, e - 0.12, tall], [u, e, tall - 0.12], [u, e, -0.1]].map(q), 0.024, { sides: 5, caps: false }); } },
    /** Welded wire mesh between posts. */
    fence: (list, { high: tall = 1.4, color = "#2f5e4a", every = 2.5, posts = true } = {}) => list.slice(1).forEach((b, i) => { for (const [k, [p, q]] of split(list[i], b, every).entries()) { const l = hypot(q[0] - p[0], q[1] - p[1]), [g, h] = [high(p), high(q)]; m.sheet(wire(color), flat(p), flat(q), [g + 0.04, h + 0.04], [g + tall, h + tall], [[0, 0], [l, 0], [l, tall], [0, tall]]); if (posts) { rod([METAL, color], [[...p, -0.1], [...p, tall + 0.05]], 0.03, { sides: 4 }); if (k === ceil(hypot(b[0] - list[i][0], b[1] - list[i][1]) / every) - 1) rod([METAL, color], [[...q, -0.1], [...q, tall + 0.05]], 0.03, { sides: 4 }); } } }),
    /** A goal. Its posts stand on the x axis of its own grid, and it reaches `deep` toward y, with `top` of that at full height. `net` is the color of its net. */
    goal: (x, y, turn, { wide = 3, tall = 2, deep = 1, top = 0, look = LOOK.white, frame = LOOK.zinc, net, r = 0.05, sides = 6 } = {}) => {
      const q = turned(x, y, turn), e = wide / 2, h = high([x, y]), A = (u, v, z) => [...flat(q([u, v])), h + z], n = ceil(wide / 2.5), w = wide / n, s = hypot(deep - top, tall);
      rod(look, [[-e, 0, -0.1], [-e, 0, tall], [e, 0, tall], [e, 0, -0.1]].map(q), r, { sides });
      for (const u of [-e, e]) rod(frame, [[u, 0, tall], ...(top ? [[u, top, tall]] : []), [u, deep, 0.05], [u, 0, 0.05]].map(q), 0.025, { sides: 5 });
      rod(frame, [[-e, deep, 0.05], [e, deep, 0.05]].map(q), 0.025, { sides: 5 });
      if (!net) return;
      for (const u of [-e, e]) m.quad(wire(net), [A(u, 0, 0.05), A(u, deep, 0.05), A(u, top, tall), A(u, 0, tall)], { uv: [[0, 0], [deep, 0], [top, tall], [0, tall]], out: A(0, 0, 1) });
      for (let i = 0; i < n; i++) { const a = i * w - e, b = a + w; m.quad(wire(net), [A(a, deep, 0.05), A(b, deep, 0.05), A(b, top, tall), A(a, top, tall)], { uv: [[0, 0], [w, 0], [w, s], [0, s]], out: A((a + b) / 2, 0, 1) }); if (top) m.quad(wire(net), [A(a, 0, tall), A(b, 0, tall), A(b, top, tall), A(a, top, tall)], { uv: [[0, 0], [w, 0], [w, top], [0, top]], out: A((a + b) / 2, 0, 1) }); }
    },
    /** A basket on a pole. `turn` is the way the board looks. */
    basket: (x, y, turn, { reach = 1.2, tall = 3.05 } = {}) => { const q = turned(x, y, turn - 90); rod(LOOK.zinc, [[0, 0, -0.1], [0, 0, tall - 0.5], [0, reach, tall + 0.35]].map(q), 0.06, { sides: 7 }); box(LOOK.white, q, [-0.9, reach, tall - 0.15], [0.9, reach + 0.04, tall + 0.9]); box(LOOK.red_, q, [-0.3, reach + 0.04, tall + 0.05], [0.3, reach + 0.05, tall + 0.5]); rod(LOOK.red_, disc(0, reach + 0.32, 0.23, 9).concat([[0.23, reach + 0.32]]).map((p) => q([...p, tall])), 0.012, { sides: 4, caps: false }); },
    /** A frame of two crossed pairs of posts with a beam. `seats` hang from it, or one round net to lie in. */
    swing: (x, y, turn, { wide = 3.2, tall = 2.4, seats = 2, nest, look = LOOK.timber, seat = [DULL, "#23272a"] } = {}) => {
      const q = turned(x, y, turn), e = wide / 2, s = look[0] === PICTURE ? { sides: 8, size: 1.3 } : { sides: 7 };
      for (const u of [-e, e]) for (const v of [-0.75, 0.75]) rod(look, [[u * 1.06, v, -0.1], [u, v * 0.06, tall]].map(q), 0.07, s);
      rod(look, [[-e - 0.12, 0, tall], [e + 0.12, 0, tall]].map(q), 0.075, s);
      if (nest) { rod(nest, disc(0, 0, 0.55, 12).concat([[0.55, 0]]).map((p) => q([...p, 0.5])), 0.05, { sides: 6, caps: false }); for (const p of [-0.3, 0, 0.3]) { rod(LOOK.rope, [[p, -hypot(0.55, 0) * 0.84, 0.48], [p, 0.46, 0.48]].map(q), 0.012, { sides: 4 }); rod(LOOK.rope, [[-0.46, p, 0.48], [0.46, p, 0.48]].map(q), 0.012, { sides: 4 }); } for (const [u, v] of [[-0.4, -0.38], [0.4, -0.38], [0.4, 0.38], [-0.4, 0.38]]) rod(LOOK.steel, [[u, v, 0.5], [u * 1.6, 0, tall - 0.06]].map(q), 0.01, { sides: 4 }); }
      else for (let i = 0; i < seats; i++) { const u = ((i + 0.5) / seats - 0.5) * wide * 0.86; for (const k of [-0.22, 0.22]) rod(LOOK.steel, [[u + k, 0, 0.45], [u + k, 0, tall - 0.06]].map(q), 0.01, { sides: 4 }); box(seat, q, [u - 0.24, -0.09, 0.42], [u + 0.24, 0.09, 0.46]); }
    },
    /** Six posts with nets of rope between them and to the middle. */
    nets: (x, y, { r = 1.9, tall = 2.3, look = LOOK.timber, rope = LOOK.rope, posts = 6, from = 0, inner = true } = {}) => {
      const ring = disc(x, y, r, posts, from), t = 0.014, s = { sides: 4, caps: false };
      for (const p of ring) rod(look, [[...p, -0.1], [...p, tall]], 0.075, { sides: 8, size: look[0] === PICTURE ? 1.3 : undefined });
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % posts], P = (k) => p.map((v, j) => v + (q[j] - v) * k);
        for (let z = 0.35; z < tall - 0.1; z += 0.42) rod(rope, [[...p, z], [...P(0.5), z - 0.05], [...q, z]], t, s);
        for (const k of [0.2, 0.4, 0.6, 0.8]) rod(rope, [[...P(k), 0.35], [...P(k), 0.35 + floorTo(tall - 0.45, 0.42)]], t, s);
        if (inner) for (const z of [0.55, 1.2, 1.85]) rod(rope, [[...p, z], [x, y, z + 0.15]], t, s);
      });
      if (inner) for (const z of [0.7, 1.35, 2]) for (const k of [0.33, 0.66]) rod(rope, disc(x, y, r * k, posts, from).concat([disc(x, y, r * k, posts, from)[0]]).map((p) => [...p, z - k * 0.12]), t, s);
    },
    /** A net of rope that hangs from one mast, like a pointed tent. */
    web: (x, y, { r = 3.2, tall = 4, arms = 6, rope = LOOK.rope } = {}) => { const top = [x, y, tall], ring = disc(x, y, r, arms), t = 0.016, s = { sides: 4, caps: false }, on = (p, k) => [0, 1, 2].map((j) => top[j] + ([...p, 0.25][j] - top[j]) * k); rod(LOOK.steel, [[x, y, -0.1], [x, y, tall + 0.1]], 0.07, { sides: 8 }); for (const p of ring) { rod(rope, [top, on(p, 1)], 0.022, s); rod(LOOK.steel, [[...p, -0.1], [...p, 0.3]], 0.05, { sides: 6 }); } for (let k = 0.2; k < 1.01; k += 0.16) ring.forEach((p, i) => { const q = ring[(i + 1) % arms]; rod(rope, [on(p, k), on(q, k)], t, s); if (k > 0.3) rod(rope, [on(p, k).map((v, j) => (v + on(q, k)[j]) / 2), on(p, k - 0.16).map((v, j) => (v + on(q, k - 0.16)[j]) / 2)], t, s); }); },
    /** Half a pipe of ribbed steel to crawl through. */
    tunnel: (x, y, turn, long, r, look = LOOK.zinc) => { const q = turned(x, y, turn), h = high([x, y]), n = 10, ribs = ceil(long / 0.4), A = (i, k, d = 0) => { const a = PI * (k / n), w = r + d + (i % 2 ? 0.05 : 0); return [...flat(q([(i / ribs - 0.5) * long, cos(a) * w])), h - 0.05 + sin(a) * w]; }; for (let i = 0; i < ribs; i++) for (let k = 0; k < n; k++) { m.quad(look, [A(i, k), A(i + 1, k), A(i + 1, k + 1), A(i, k + 1)], { out: [...flat(q([0, 0])), h] }); m.quad(look, [A(i, k, -0.04), A(i + 1, k, -0.04), A(i + 1, k + 1, -0.04), A(i, k + 1, -0.04)], { out: A(i, k, 9) }); } },
    /** A slide that runs down from a spot `tall` above the ground, `turn` its way. */
    slide: (x, y, turn, { tall = 1.5, long = 2.9, wide = 0.5, side = LOOK.steel, bed = LOOK.steel } = {}) => {
      const q = turned(x, y, turn), h = high([x, y]), n = 8, line = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [t * long, t < 0.12 ? tall : t > 0.86 ? 0.28 : tall - ((t - 0.12) / 0.74) * (tall - 0.28)]; }), e = wide / 2, A = ([u, z], v, up = 0) => [...flat(q([u, v])), h + z + up];
      for (let i = 0; i < n; i++) { const [a, b] = [line[i], line[i + 1]]; m.quad(bed, [A(a, -e), A(b, -e), A(b, e), A(a, e)]); m.quad(bed, [A(a, -e, -0.03), A(b, -e, -0.03), A(b, e, -0.03), A(a, e, -0.03)], { out: A(a, 0, 1) }); for (const v of [-e, e]) for (const k of [0.02, -0.02]) m.quad(side, [A(a, v + k, -0.08), A(b, v + k, -0.08), A(b, v + k, 0.17), A(a, v + k, 0.17)], { out: A(a, v - k * 4, 0) }); }
      for (const v of [-e, e]) rod(LOOK.steel, [q([long * 0.93, v * 0.7, -0.1]), q([long * 0.93, v * 0.7, 0.28])], 0.03, { sides: 5 });
    },
    /** A platform on four posts, with rails and, if `roof` is given, a small gabled roof. `open` names the sides without a rail: 0 for +x, 1 for +y, 2 for -x and 3 for -y. */
    tower: (x, y, turn, { w = 1.4, d = 1.4, floor = 1.4, tall = floor + 1.9, roof, rail = LOOK.green, look = LOOK.timber, open = [0], solid = false, ladder } = {}) => {
      const q = turned(x, y, turn), [a, b] = [w / 2, d / 2], c = [[a, -b], [a, b], [-a, b], [-a, -b]];
      for (const p of c) rod(look, [[...p, -0.1], [...p, roof ? tall : floor + 1]].map(q), 0.065, { sides: 8, size: look[0] === PICTURE ? 1.3 : undefined });
      box(LOOK.wood, q, [-a, -b, floor - 0.1], [a, b, floor]);
      c.forEach((p, i) => { if (open.includes(i)) return; const r = c[(i + 1) % 4], n = solid ? 1 : 5; if (solid) { const s = [min(p[0], r[0]) - 0.02, min(p[1], r[1]) - 0.02], t = [max(p[0], r[0]) + 0.02, max(p[1], r[1]) + 0.02]; box(rail, q, [...s, floor + 0.08], [...t, floor + 0.85]); } else { rod(rail, [[...p, floor + 0.85], [...r, floor + 0.85]].map(q), 0.03, { sides: 5 }); for (let k = 1; k < n; k++) { const o = p.map((v, j) => v + ((r[j] - v) * k) / n); rod(rail, [[...o, floor], [...o, floor + 0.85]].map(q), 0.018, { sides: 4 }); } } });
      if (roof) { const h = high([x, y]), A = (u, v, z) => [...flat(q([u, v])), h + z], e = 0.22; for (const s of [-1, 1]) { m.quad(roof, [A(s * (a + e), -b - e, tall - 0.1), A(s * (a + e), b + e, tall - 0.1), A(0, b + e, tall + 0.6), A(0, -b - e, tall + 0.6)]); m.quad(LOOK.wood, [A(s * (a + e), -b - e, tall - 0.14), A(s * (a + e), b + e, tall - 0.14), A(0, b + e, tall + 0.56), A(0, -b - e, tall + 0.56)], { out: A(0, 0, 90) }); } }
      if (ladder !== undefined) { const g = turned(...q([0, 0]), turn + ladder * 90), far = ladder % 2 ? b : a; for (const v of [-0.25, 0.25]) rod(look, [[far + 0.5, v, -0.1], [far, v, floor]].map(g), 0.04, { sides: 6, size: look[0] === PICTURE ? 1.3 : undefined }); for (let z = 0.3; z < floor; z += 0.28) rod(LOOK.steel, [[far + 0.5 * (1 - z / floor), -0.25, z], [far + 0.5 * (1 - z / floor), 0.25, z]].map(g), 0.018, { sides: 4 }); }
    },
    /** Planks from one spot to another, with a handrail of rope on both sides. */
    planks: (a, b, { wide = 0.8, rails = true, sag = 0, look = LOOK.wood } = {}) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, ceil(l / 0.5)), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], [ha, hb] = [at(a)[2], at(b)[2]], A = (k, v, up = 0) => [...flat([a[0] + (b[0] - a[0]) * k - t[1] * v, a[1] + (b[1] - a[1]) * k + t[0] * v]), ha + (hb - ha) * k - 4 * sag * k * (1 - k) + up], e = wide / 2;
      for (let i = 0; i < n; i++) { const [p, q] = [(i + 0.04) / n, (i + 0.96) / n], ring = [A(p, -e), A(q, -e), A(q, e), A(p, e)]; m.box(look, ring.map((c) => c.slice(0, 2)), ring.map((c) => c[2] - 0.07), ring.map((c) => c[2]), { base: true }); }
      if (rails) for (const v of [-e, e]) { m.tube(LOOK.rope, Array.from({ length: 5 }, (_, i) => A(i / 4, v, 0.8)), 0.02, { sides: 5 }); for (const k of [0.02, 0.5, 0.98]) m.tube(LOOK.timber, [A(k, v, -0.1), A(k, v, 0.85)], 0.035, { sides: 6, size: 1.3 }); }
    },
    /** A log on short posts, to balance on. */
    beam: (a, b, { tall = 0.35, r = 0.1, look = LOOK.timber, posts = [0.12, 0.88] } = {}) => { rod(look, [[...a.slice(0, 2), a[2] ?? tall], [...b.slice(0, 2), b[2] ?? tall]], r, { sides: 8, size: 1.3, end: [DULL, "#cdab7f"] }); for (const t of posts) { const p = [0, 1].map((j) => a[j] + (b[j] - a[j]) * t); rod(look, [[...p, -0.1], [...p, (a[2] ?? tall) + ((b[2] ?? tall) - (a[2] ?? tall)) * t - r * 0.5]], 0.07, { sides: 7, size: 1.3 }); } },
    /** Cloth between corners [x, y, height], each on a leaning pole if `poles` is set. */
    sail: (corners, color, { poles = LOOK.steel, sag = 0.35 } = {}) => {
      const p = corners.map(at), mid = [0, 1, 2].map((j) => p.reduce((t, c) => t + c[j], 0) / p.length - (j === 2 ? sag : 0)), n = 4;
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], S = (u, v) => { const k = u + v || 1e-9, s = v / k, edge = a.map((c, j) => c + (b[j] - c) * s), pull = 0.16 * 4 * s * (1 - s), o = edge.map((c, j) => c + (mid[j] - c) * pull), t = k; return mid.map((c, j) => c + (o[j] - c) * t + (j === 2 ? sag * 0.35 * 4 * t * (1 - t) * 0.5 : 0)); }; for (let g = 0; g < n; g++) for (let h = 0; h < n - g; h++) { const T = [[[g, h], [g + 1, h], [g, h + 1]], ...(h < n - g - 1 ? [[[g + 1, h], [g + 1, h + 1], [g, h + 1]]] : [])]; for (const t of T) { const q = t.map(([c, d]) => S(c / n, d / n)); m.tri([DULL, color], q); m.tri([DULL, color], q.map(([x, y, z]) => [x, y, z - 0.01]), { out: [mid[0], mid[1], mid[2] + 50] }); } } });
      if (poles) for (const c of corners) { const cx = corners.reduce((t, q) => t + q[0], 0) / corners.length, cy = corners.reduce((t, q) => t + q[1], 0) / corners.length, l = hypot(c[0] - cx, c[1] - cy); rod(poles, [[c[0] + ((c[0] - cx) / l) * 0.45, c[1] + ((c[1] - cy) / l) * 0.45, -0.1], [c[0] + ((c[0] - cx) / l) * 0.12, c[1] + ((c[1] - cy) / l) * 0.12, c[2] + 0.12]], 0.06, { sides: 8 }); }
    },
    /** Seats of cut stone in an arc, in one or more steps that rise outward. */
    tiers: (look, x, y, radii, { from = 0, to = 360, tall = 0.42, wide = 0.45, long = 1.1, gap = 0.06 } = {}) => radii.forEach((r, k) => { const n = max(3, round((rad(to - from) * r) / long)), h = high([x, y]); for (let i = 0; i < n; i++) { const a = from + ((to - from) * (i + gap)) / n, b = from + ((to - from) * (i + 1 - gap)) / n, C = (d, g) => flat([x + d * cos(rad(g)), y + d * sin(rad(g))]), ring = [C(r, a), C(r + wide, a), C(r + wide, b), C(r, b)]; m.box(look, ring, min(h, high([x + r * cos(rad(a)), y + r * sin(rad(a))])) - 0.2, h + tall * (k + 1)); } }),
    /** Steps between two heights of the site: `a` and `b` are the ends of the lowest step, and they rise by `run` meters to its left. */
    stairs: (look, a, b, run, z0, z1, { steps = max(2, round((z1 - z0) / 0.16)), rail } = {}) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], C = (u, v) => [a[0] + t[0] * u - t[1] * v, a[1] + t[1] * u + t[0] * v];
      for (let i = 0; i < steps; i++) m.box(look, [C(0, (run * i) / steps), C(l, (run * i) / steps), C(l, run + 0.1), C(0, run + 0.1)].map(flat), z0 + zero - 0.4, z0 + zero + ((z1 - z0) * (i + 1)) / steps);
      if (rail) for (const u of [rail].flat()) { const L = (v, z) => level([...C(u, v), z]); m.tube(LOOK.steel, [L(-0.25, z0 - 0.1), L(-0.25, z0 + 0.9), L(run + 0.2, z1 + 0.9), L(run + 0.2, z1 - 0.1)], 0.024, { sides: 6 }); m.tube(LOOK.steel, [L(run / 2, (z0 + z1) / 2 - 0.1), L(run / 2, (z0 + z1) / 2 + 0.9)], 0.02, { sides: 5 }); }
    },
    /** A wall with its top at one height of the site. */
    retain: (look, list, wide, z) => list.slice(1).forEach((b, i) => { const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = wide / 2; for (const [p, q] of split(a, b, 4)) m.box(look, [[p, 1], [q, 1], [q, -1], [p, -1]].map(([c, k]) => flat([c[0] - t[1] * e * k, c[1] + t[0] * e * k])), min(high(p), high(q)) - 0.4, max(z + zero, min(high(p), high(q)) + 0.12)); }),
    /** A clipped hedge, or a wall in another `look`. The picture on it covers `size` meters. */
    hedge: (list, { wide = 0.8, tall = 1.1, closed = false, look = LOOK.hedge, rough = 0.1, top = 0.06, size = 1.2 } = {}) => (closed ? [...list, list[0]] : list).slice(1).forEach((b, i) => { const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = wide / 2; for (const [p, q] of split(a, b, 2.4)) { const h = (high(p) + high(q)) / 2; m.rock(look, [[p, 1], [q, 1], [q, -1], [p, -1]].map(([c, k]) => flat([c[0] - t[1] * e * k, c[1] + t[0] * e * k])), h - 0.25, h + tall, { rough, top, step: 0.8, size }); } }),
    /** A small house, such as a shed or a den, with a gabled roof whose ridge runs along its u axis. */
    hut: (x, y, turn, w, d, { tall = 1.5, top = tall + 0.6, wall = LOOK.wood, roof = [DULL, "#7c4a3c"], door = true, eaves = 0.2 } = {}) => { const q = turned(x, y, turn), [a, b] = [w / 2, d / 2], h = high([x, y]), A = (u, v, z) => [...flat(q([u, v])), h + z], inner = A(0, 0, tall / 2); box(wall, q, [-a, -b, -0.2], [a, b, tall]); for (const u of [-a, a]) m.tri(wall, [A(u, -b, tall), A(u, b, tall), A(u, 0, top)], { out: inner }); const drop = (top - tall) / b; for (const s of [-1, 1]) { m.quad(roof, [A(-a - eaves, 0, top + 0.03), A(a + eaves, 0, top + 0.03), A(a + eaves, s * (b + eaves), tall - eaves * drop + 0.03), A(-a - eaves, s * (b + eaves), tall - eaves * drop + 0.03)]); m.quad(roof, [A(-a - eaves, 0, top - 0.02), A(a + eaves, 0, top - 0.02), A(a + eaves, s * (b + eaves), tall - eaves * drop - 0.02), A(-a - eaves, s * (b + eaves), tall - eaves * drop - 0.02)], { out: A(0, 0, 90) }); } if (door) box([DULL, "#3f3a35"], q, [-0.4, b, 0], [0.4, b + 0.02, min(1.95, tall - 0.12)]); },
    bin: (x, y, look = LOOK.green) => rod(look, [[x, y, -0.05], [x, y, 0.9]], 0.2, { sides: 9 }),
    /** A square of soil around a tree in a paved yard. */
    treeSpot: (x, y, size = 1.6, turn = 0, edge = LOOK.curb) => { const q = turned(x, y, turn), e = size / 2, ring = [[-e, -e], [e, -e], [e, e], [-e, e]].map(q); Y.area(LOOK.soil, ring, 0.07); row(edge, ring, 0.1, 0.1, { closed: true }); },
    /** A sign between two posts. `a` and `b` are its left and right ends, seen from the front. */
    sign: (look, a, b, low, tall, posts = LOOK.zinc) => { const h = (high(a) + high(b)) / 2; m.board(look, flat(a), flat(b), h + low, h + low + tall, undefined, posts); if (posts) for (const p of [a, b]) rod(posts, [[...p, -0.1], [...p, low + tall + 0.05]], 0.035, { sides: 6 }); },
    /** A bed with shrubs of about this height. */
    shrubs: (ring, { tall = 0.7, many, look = LOOK.hedge, k = 1, bed = true } = {}) => { if (bed) Y.area(LOOK.soil, ring, 0.03); const c = chances(k * 977 + 13); for (const [x, y] of scattered(ring, many, c)) { const r = 0.42 + c() * 0.25, h = high([x, y]), t = tall * (0.7 + c() * 0.6); m.rock(look, disc(x, y, r, 6, c() * 60).map(flat), h - 0.1, h + t, { rough: 0.12, top: 0.35, step: 0.6, size: 1.2 }); } },
    /** Three upright pictures that cross in the middle, such as a tuft of tall grass or a bare shrub. The top of the picture is left out, because its foot would show there as dark dashes. */
    tuft: ([x, y], tall, wide, { look = LOOK.twigs, turn = 0 } = {}) => { for (const a of [0, 60, 120]) { const q = turned(x, y, turn + a), h = high([x, y]) - 0.05; m.sheet(look, flat(q([-wide / 2, 0])), flat(q([wide / 2, 0])), h, h + tall, [[0, 0.999], [0.999, 0.999], [0.999, 0.04], [0, 0.04]]); } },
    /** A bed with such tufts. */
    tufts: (ring, { tall = 0.9, many, look, k = 1 } = {}) => { Y.area(LOOK.soil, ring, 0.03); const c = chances(k * 977 + 13); for (const p of scattered(ring, many, c, 0.6)) { const t = tall * (0.75 + c() * 0.5); Y.tuft(p, t, t * (1 + c() * 0.4), { look, turn: c() * 60 }); } },
    round: (look, list, r, o) => rod(look, list, r, { sides: 10, ...o }),
  };
  return Y;
}
/** Spots inside a ring that keep `apart` meters from each other. */
const scattered = (ring, many, c, apart = 0.75) => {
  const [xs, ys] = [0, 1].map((j) => ring.map((p) => p[j])), [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)], want = many ?? ceil(((x1 - x0) * (y1 - y0)) / 1.6), spots = [];
  for (let i = 0; i < want * 30 && spots.length < want; i++) { const p = [x0 + c() * (x1 - x0), y0 + c() * (y1 - y0)]; if (inside(ring, p) && spots.every((q) => hypot(q[0] - p[0], q[1] - p[1]) > apart)) spots.push(p); }
  return spots;
};
const floorTo = (v, step) => Math.floor(v / step) * step;

/** Puts a yard on the map. `draw(Y, light)` draws it on its site; with `light` only what can be seen from far away. Where the ground is flat, `squares` makes the squares it is cut into that many times larger, and the file smaller. */
export async function putYard(id, { site, spot, name, notes, source = PHOTOS, open, squares = 1, draw }) {
  const [lat, lon] = site.earth(spot);
  await putOnMap(id, { name, spot: parkOf([(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY]), source, notes, open, thin: true, draw: (m, light, phone) => draw(yard(site, m, squares * cell), light, phone) }, pictures);
}
