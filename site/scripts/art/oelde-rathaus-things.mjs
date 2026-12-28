// What stands and grows around the town hall of Oelde: lanterns, signposts, bicycles and their racks, benches, shrubs with leaves, and rough stones.
// Each part takes the tools `P` from `pen` in oelde-rathaus-kit.mjs, a grid `F`, and a spot [x, y] on it. It stands on the map's own ground there, so other places in Oelde can use the parts too.
import { chances, grid, rad, relief, rgb, tone } from "./oelde-rathaus-kit.mjs";
import { cloud, EMPTY, fromSvg, hash } from "./oelde-park-kit.mjs";
import { turned } from "./oelde-schulhof-kit.mjs";
import { mesh, noise } from "./sculpt.mjs";
import sharp from "sharp";

const { PI, abs, atan2, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
const IRON = { kind: 4, color: "#2f3236" }, ZINC = { kind: 5, color: "#a3a8aa" }, PANE = { kind: 9, color: "#e9ebe4" }, DARK = { kind: 7, color: "#232527" };
/** A small grid of its own around a spot, turned by `turn` degrees. */
export const around = (F, spot, turn = 0) => { const at = turned(...spot, turn); return (p) => F(at(p)); };

/** A lantern of cast iron on a mast with rings, as they stand in the old town. */
export function lantern(P, F, spot, { turn = 20, tall = 4.25 } = {}) {
  const z = F.ground(spot), G = around(F, spot, turn), k = tall / 4.25, T = (list, o) => P.turned(G, IRON, [0, 0], list.map(([r, h]) => [r, z + h * k]), o), top = 3.3 * k, box = (w0, w1, h0, h1, look) => { for (let i = 0; i < 4; i++) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], [p, q] = [c[i], c[(i + 1) % 4]], v = (o, w, h) => G([o[0] * w, o[1] * w, z + h]); P.quad(look, [v(p, w0, h0), v(q, w0, h0), v(q, w1, h1), v(p, w1, h1)]); } };
  if (P.light) return P.rod(G, IRON, [[0, 0, z], [0, 0, z + top + 0.6]], 0.08, { sides: 4 });
  T([[0.17, -0.1], [0.17, 0.1], [0.145, 0.13], [0.145, 0.2], [0.16, 0.22], [0.16, 0.27], [0.125, 0.31], [0.115, 0.36], [0.135, 0.42], [0.14, 0.5], [0.12, 0.57], [0.085, 0.66], [0.085, 0.84], [0.1, 0.86], [0.1, 0.9], [0.078, 0.93], [0.074, 1.5], [0.088, 1.52], [0.088, 1.56], [0.064, 1.6], [0.05, 2.86], [0.064, 2.88], [0.064, 2.94], [0.045, 2.98], [0.045, 3.12], [0.07, 3.16], [0.05, 3.22], [0.09, 3.3], [0, 3.3]], { sides: P.phone ? 8 : 16 });
  if (!P.phone) for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; P.rod(G, IRON, [[0.082 * cos(a), 0.082 * sin(a), z + 0.95 * k], [0.074 * cos(a), 0.074 * sin(a), z + 1.49 * k]], 0.009, { sides: 4, ends: false }); }
  P.rod(G, IRON, [[-0.2, 0, z + 3.05 * k], [0.2, 0, z + 3.05 * k]], 0.014, { sides: 5 }); for (const s of [-1, 1]) P.turned(G, IRON, [s * 0.21, 0], [[0, z + 3.02 * k], [0.026, z + 3.05 * k], [0, z + 3.08 * k]], { sides: 6 });
  // The head: four panes that widen upward, bars along their edges, and a roof with a chimney.
  box(0.125, 0.285, top + 0.03, top + 0.5, PANE); box(0.135, 0.125, top, top + 0.03, IRON); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.rod(G, IRON, [[a * 0.128, b * 0.128, z + top], [a * 0.29, b * 0.29, z + top + 0.51]], 0.013, { sides: 4 });
  box(0.315, 0.315, top + 0.5, top + 0.535, IRON); box(0.315, 0.29, top + 0.5, top + 0.5, IRON); box(0.315, 0.16, top + 0.535, top + 0.66, IRON); box(0.16, 0.085, top + 0.66, top + 0.72, IRON);
  P.turned(G, IRON, [0, 0], [[0.085, z + top + 0.72], [0.075, z + top + 0.8], [0.11, z + top + 0.81], [0.09, z + top + 0.86], [0.03, z + top + 0.9], [0.035, z + top + 0.93], [0.012, z + top + 0.97], [0, z + top + 1.05]], { sides: P.phone ? 6 : 12 });
}
/** A lamp on a steel mast with a disc for a roof. */
export function discLamp(P, F, spot, { tall = 3.9 } = {}) {
  const z = F.ground(spot);
  if (P.light) return P.rod(F, ZINC, [[...spot, z], [...spot, z + tall]], 0.06, { sides: 3 });
  const T = (look, list) => P.turned(F, look, spot, list.map(([r, h]) => [r, z + h]), { sides: P.plain ? 8 : 20 });
  T(ZINC, [[0.075, -0.1], [0.075, 1.0], [0.05, 1.04], [0.05, tall - 0.55]]); T(PANE, [[0.1, tall - 0.55], [0.115, tall - 0.5], [0.115, tall - 0.12], [0.1, tall - 0.08]]); T(ZINC, [[0.1, tall - 0.08], [0.36, tall - 0.1], [0.37, tall - 0.08], [0.12, tall], [0, tall + 0.02]]); T(ZINC, [[0.06, tall - 0.62], [0.13, tall - 0.58], [0.1, tall - 0.55]]);
}
/** A steel arch to lean a bicycle on. It stands along `turn`. */
export function hoop(P, F, spot, turn = 0, { wide = 0.8, tall = 0.82 } = {}) {
  if (P.light) return;
  const z = F.ground(spot), G = around(F, spot, turn), e = wide / 2, r = 0.13, bend = (s) => [15, 45, 75].map((a) => [s * (e - r + r * cos(rad(a))), 0, z + tall - r + r * sin(rad(a))]);
  P.rod(G, { ...ZINC, color: "#b4b8ba" }, [[-e, 0, z - 0.1], [-e, 0, z + tall - r], ...(P.plain ? [[-e + 0.08, 0, z + tall - 0.02]] : bend(-1)), ...(P.plain ? [[e - 0.08, 0, z + tall - 0.02]] : bend(1).reverse()), [e, 0, z + tall - r], [e, 0, z - 0.1]], 0.024, { sides: P.phone ? 4 : 8, ends: false });
}
/** A bicycle that stands along `turn`, front wheel ahead. It leans by `lean` degrees. */
export function bicycle(P, F, spot, turn, color, { lean = 6, basket = false } = {}) {
  if (P.light) return;
  const z = F.ground(spot), base = around(F, spot, turn), t = Math.tan(rad(lean)), G = ([u, v, h]) => base([u, v + (h - z) * t, h]), H = ([u, v, h]) => [u, v, z + h], tube = (look, list, r, sides = 7) => P.rod(G, look, list.map(H), r, { sides: P.phone ? 4 : sides }), frame = { kind: 4, color }, n = P.phone ? 12 : 26, R = 0.34, [rear, front, crank, seat, head] = [[-0.53, 0, R], [0.55, 0, R], [-0.07, 0, 0.29], [-0.24, 0, 0.78], [0.33, 0, 0.8]];
  for (const [u] of [rear, front]) {
    const ring = (r, v) => Array.from({ length: n + 1 }, (_, i) => [u + r * cos((i / n) * 2 * PI), v, R + r * sin((i / n) * 2 * PI)]);
    P.rod(G, DARK, ring(R - 0.018, 0).map(H), 0.019, { sides: P.phone ? 4 : 6, ends: false });
    if (P.phone) continue;
    P.rod(G, ZINC, ring(R - 0.042, 0).map(H), 0.01, { sides: 4, ends: false }); for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI, s = i % 2 ? 1 : -1; tube(ZINC, [[u + 0.02 * cos(a + s), s * 0.025, R + 0.02 * sin(a + s)], [u + (R - 0.045) * cos(a), 0, R + (R - 0.045) * sin(a)]], 0.0016, 3); } tube(ZINC, [[u, -0.05, R], [u, 0.05, R]], 0.02, 8);
    P.rod(G, DARK, Array.from({ length: 9 }, (_, i) => { const a = rad((u < 0 ? 40 : 5) + i * 17); return H([u + (R + 0.03) * cos(a), 0, R + (R + 0.03) * sin(a)]); }), 0.016, { sides: 4 });
  }
  tube(frame, [crank, seat], 0.016); tube(frame, [crank, [0.36, 0, 0.7]], 0.019); tube(frame, [[-0.2, 0, 0.66], head], 0.015); tube(frame, [[0.38, 0, 0.62], [0.31, 0, 0.9]], 0.019); for (const s of [-1, 1]) { tube(frame, [[crank[0], s * 0.03, crank[2]], [rear[0], s * 0.05, R]], 0.01, 5); tube(frame, [[-0.2, s * 0.02, 0.7], [rear[0], s * 0.05, R]], 0.009, 5); tube(frame, [[0.38, s * 0.04, 0.64], [0.45, s * 0.05, 0.5], [front[0], s * 0.05, R]], 0.012, 5); }
  tube(ZINC, [seat, [-0.27, 0, 0.92]], 0.013, 6); tube(ZINC, [[0.31, 0, 0.9], [0.29, 0, 1.02]], 0.013, 6); tube(ZINC, [[0.1, -0.29, 1.03], [0.24, -0.26, 1.06], [0.31, -0.1, 1.02], [0.31, 0.1, 1.02], [0.24, 0.26, 1.06], [0.1, 0.29, 1.03]], 0.011, 6); for (const s of [-1, 1]) tube(DARK, [[0.18, s * 0.275, 1.047], [0.07, s * 0.292, 1.028]], 0.017, 6);
  const saddle = [[-0.4, 0.085], [-0.34, 0.085], [-0.24, 0.045], [-0.12, 0.02]]; for (let i = 0; i < 3; i++) { const [a, b] = [saddle[i], saddle[i + 1]], S = ([u, w], s, h) => G(H([u, s * w, h])); P.quad(DARK, [S(a, -1, 0.95), S(b, -1, 0.94), S(b, 1, 0.94), S(a, 1, 0.95)]); for (const s of [-1, 1]) P.quad(DARK, [S(a, s, 0.91), S(b, s, 0.9), S(b, s, 0.94), S(a, s, 0.95)]); }
  if (P.phone) return;
  tube(DARK, [[crank[0], -0.06, crank[2]], [crank[0], 0.06, crank[2]]], 0.022, 8); P.rod(G, ZINC, Array.from({ length: 15 }, (_, i) => H([crank[0] + 0.09 * cos((i / 14) * 2 * PI), 0.05, crank[2] + 0.09 * sin((i / 14) * 2 * PI)])), 0.006, { sides: 4 }); tube(DARK, [[crank[0], 0.05, crank[2] + 0.09], [rear[0], 0.05, R + 0.035]], 0.004, 4); tube(DARK, [[crank[0], 0.05, crank[2] - 0.09], [rear[0], 0.05, R - 0.035]], 0.004, 4);
  for (const s of [-1, 1]) { tube(ZINC, [[crank[0], s * 0.07, crank[2]], [crank[0] + s * 0.12, s * 0.085, crank[2] - s * 0.12]], 0.008, 5); tube(DARK, [[crank[0] + s * 0.12, s * 0.09, crank[2] - s * 0.12], [crank[0] + s * 0.12, s * 0.17, crank[2] - s * 0.12]], 0.018, 5); tube(ZINC, [[-0.3, s * 0.06, 0.72], [-0.74, s * 0.06, 0.72], [rear[0], s * 0.06, R]], 0.006, 4); }
  tube(ZINC, [[-0.4, -0.06, 0.72], [-0.4, 0.06, 0.72]], 0.005, 4); tube(ZINC, [[-0.74, -0.06, 0.72], [-0.74, 0.06, 0.72]], 0.005, 4); tube({ kind: 4, color: "#a82a24" }, [[-0.76, -0.03, 0.66], [-0.76, 0.03, 0.66]], 0.025, 6); tube({ kind: 9, color: "#eef0ec" }, [[0.42, 0, 0.85], [0.46, 0, 0.85]], 0.032, 8);
  if (basket) for (let j = 0; j < 4; j++) { const h = 0.76 + j * 0.075, w = 0.13 + j * 0.013; tube(DARK, [[-0.72, -w, h], [-0.42, -w, h], [-0.42, w, h], [-0.72, w, h], [-0.72, -w, h]], 0.006, 4); if (!j) for (const [u, v] of [[-0.72, -1], [-0.62, -1], [-0.52, -1], [-0.42, -1], [-0.72, 1], [-0.62, 1], [-0.52, 1], [-0.42, 1], [-0.72, 0], [-0.42, 0]]) tube(DARK, [[u, v * 0.13, 0.76], [u, v * 0.17, 0.99]], 0.005, 4); }
}
/**
 * A signpost with boards that point both ways along `turn`. `boards` are [row on the sheet, side, height], where the side is -1 for boards that point back.
 * The sheet from `signs` has two columns: the left one with arrows to the left, the other one with arrows to the right.
 */
export function signpost(P, F, spot, turn, look, boards, { tall = 3.45, rows = 6 } = {}) {
  const z = F.ground(spot), G = around(F, spot, turn), [w, h] = [0.68, 0.15];
  P.rod(G, { ...ZINC, color: "#c3c7c9" }, [[0, 0, z - 0.1], [0, 0, z + tall]], 0.038, { sides: P.plain ? 6 : 12 }); if (P.light) return;
  for (const [row, s, high] of boards) {
    const [u0, u1] = s < 0 ? [-w - 0.03, -0.035] : [0.035, w + 0.03], [f, b] = [P.wall(G, [u0, -0.016], [u1, -0.016]), P.wall(G, [u1, 0.016], [u0, 0.016])], v = [row / rows, (row + 1) / rows];
    f.pane(look, 0, u1 - u0, z + high, z + high + h, 0, { part: s < 0 ? [0, v[0], 0.5, v[1]] : [0.5, v[0], 1, v[1]] }); b.pane(look, 0, u1 - u0, z + high, z + high + h, 0, { part: s < 0 ? [0.5, v[0], 1, v[1]] : [0, v[0], 0.5, v[1]] });
    if (!P.phone) for (const e of [z + high, z + high + h]) f.box(ZINC, 0, u1 - u0, e - 0.006, e + 0.006, -0.026, 0.002, { skip: "lr" });
  }
}
/** The sheet for `signpost`: white words on blue boards with an arrow. */
export const signs = (words, { blue = "#1d3f70" } = {}) => {
  const [w, h] = [340, 75], x = (s) => s.replace("&", "&amp;"), one = (text, i, right) => { const [ox, oy] = [right ? w : 0, i * h], tip = right ? [[0, 0], [w - 30, 0], [w - 8, h / 2], [w - 30, h], [0, h]] : [[w, 0], [30, 0], [8, h / 2], [30, h], [w, h]]; return `<g transform="translate(${ox} ${oy})"><polygon points="${tip.map((p) => p.join()).join(" ")}" fill="${blue}" stroke="#f4f5f3" stroke-width="5"/><path d="${right ? `M${w - 46} ${h / 2 - 14}l15 14l-15 14` : `M46 ${h / 2 - 14}l-15 14l15 14`}" fill="none" stroke="#f4f5f3" stroke-width="6"/><text x="${right ? 22 : w - 22}" y="${h / 2 + 12}" text-anchor="${right ? "start" : "end"}" font-family="DejaVu Sans" font-weight="700" font-size="${min(36, 430 / text.length)}" textLength="${min(236, text.length * 21)}" lengthAdjust="spacingAndGlyphs" fill="#f7f8f6">${x(text)}</text></g>`; };
  return Object.assign(fromSvg(w * 2, h * words.length, `<rect width="${w * 2}" height="${h * words.length}" fill="${blue}" fill-opacity="${EMPTY / 255}"/>${words.map((t, i) => one(t, i, false) + one(t, i, true)).join("")}`), { cutout: true });
};

// ---- What grows ----

/** A handful of leaves on a clear ground, from many small leaves with a middle rib. `thin` and `long` shape one leaf. */
export const twigs = ({ tones, dark, count = 190, long = 34, thin = 0.42, k = 3, px = 256 }) => Object.assign(async () => {
  const c = chances(k), leaf = [];
  for (let i = 0; i < count; i++) { const a = c() * 2 * PI, r = sqrt(c()) * px * 0.4, [x, y] = [px / 2 + r * cos(a), px / 2 + r * sin(a)], l = long * (0.7 + c() * 0.6), w = l * thin, turn = (a * 180) / PI + (c() - 0.5) * 110, color = tone(tones[Math.floor(c() * tones.length)], 0.55 + 0.6 * (i / count)); leaf.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})"><path d="M${-l / 2} 0Q0 ${-w} ${l / 2} 0Q0 ${w} ${-l / 2} 0" fill="${color}"/><path d="M${-l / 2} 0L${l / 2} 0" stroke="${tone(color, 1.25)}" stroke-width="1.1"/></g>`); }
  const { data } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}">${leaf.join("")}</svg>`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), back = rgb(dark);
  // The clear ground keeps a leaf's color, or the edges would turn black.
  for (let i = 0; i < data.length; i += 4) { const a = data[i + 3] / 255; if (a < 0.99) { for (let j = 0; j < 3; j++) data[i + j] = round(data[i + j] * a + back[j] * (1 - a)); data[i + 3] = max(EMPTY, data[i + 3]); } }
  return { w: px, h: px, data: await sharp(data, { raw: { width: px, height: px, channels: 4 } }).png().toBuffer() };
}, { cutout: true });
/** Cards of leaves over a soft shape around `at`. `out` gives a point on it, and which way it faces, for a turn and a height from 0 to 1. */
function leafy(P, F, look, core, out, { cards, size, k, tint = 0.24 }) {
  const c = chances(k), n = P.light ? [5, 2] : [7, P.plain ? 3 : 5];
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => out(a / n[0], b / n[1], 0.8)); P.quad(core, q.map((e) => F(e.at)), { normals: q.map((e) => e.n) }); }
  if (P.light) return;
  leaves(P, F, look, cards, size, c, (i) => { const h = ((i + c()) / cards) ** 0.8; return { ...out((i * 0.618 + c() * 0.08) % 1, h, 0.93), dark: 0.2 * (1 - h) }; }, { lean: 0.7, tint });
}
/** `n` cards of leaves that stand out all over a shape. `pick` gives a point on it, the way it faces there and how much darker it is. `lean` is how far the cards tip, and `tint` how much their brightness varies. */
export function leaves(P, F, look, n, size, c, pick, { lean: tip = 0.8, tint = 0.28 } = {}) {
  for (let i = 0; i < n; i++) {
    const { at, n: d, dark = 0 } = pick(i), s = size * (0.75 + c() * 0.5), roll = c() * 2 * PI, l = hypot(d[0], d[1]), side = l > 0.05 ? [-d[1] / l, d[0] / l, 0] : [1, 0, 0], up = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]], lean = (c() - 0.5) * tip;
    const e = side.map((v, j) => v * cos(roll) + up[j] * sin(roll)), g = side.map((v, j) => up[j] * cos(roll) - v * sin(roll) + d[j] * lean), soft = [d[0], d[1], d[2] + 0.45];
    P.quad(look, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => F(at.map((o, j) => o + (e[j] * u + g[j] * v) * s * 0.5))), { uv: [[0.002, 0.998], [0.998, 0.998], [0.998, 0.002], [0.002, 0.002]], normals: [soft, soft, soft, soft], tint: tone("#ffffff", 1 - tint + c() * tint - dark) });
  }
}
/** A clipped hedge between [x0, x1, y0, y1] with a solid `core`. Its top is even, and leaves with the look `leaf` stand out all over it, `many` on each square meter. */
export function hedge(P, F, core, leaf, [x0, x1, y0, y1], tall, { k = 1, many = 13, size = 0.34 } = {}) {
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z = min(...corners.map((p) => F.ground(p))), top = corners.reduce((s, p) => s + F.ground(p), 0) / 4 + tall;
  P.block(F, core, x0, x1, y0, y1, z - 0.1, top);
  if (P.plain) return;
  const c = chances(k * 71 + 3), [w, d] = [x1 - x0, y1 - y0], faces = [[w * d, () => [x0 + c() * w, y0 + c() * d, top], [0, 0, 1]], [w * tall, () => [x0 + c() * w, y0, z + c() * (top - z)], [0, -1, 0]], [w * tall, () => [x0 + c() * w, y1, z + c() * (top - z)], [0, 1, 0]], [d * tall, () => [x0, y0 + c() * d, z + c() * (top - z)], [-1, 0, 0]], [d * tall, () => [x1, y0 + c() * d, z + c() * (top - z)], [1, 0, 0]]];
  for (const [area, spot, n] of faces) leaves(P, F, leaf, round(area * many), size, c, () => ({ at: spot(), n }));
}
/** A shrub `tall` meters high with the radius `r`. */
export function shrub(P, F, [x, y], r, tall, look, { k = 1 } = {}) {
  const z = F.ground([x, y]) - 0.05, bump = (a) => 1 + 0.13 * sin(a * 2 * PI * 2 + k) + 0.09 * sin(a * 2 * PI * 3 + k * 2.3);
  leafy(P, F, look, { kind: 7, color: P.phone ? "#435a28" : "#2c3a1f" }, (a, h, s) => { const t = h * PI * 0.5, w = r * s * bump(a) * (0.72 + 0.28 * sin(min(1, h * 2.2) * PI * 0.5)) * cos(t) ** 0.55, g = a * 2 * PI, up = sin(t) ** 0.8; return { at: [x + w * cos(g), y + w * sin(g), z + tall * s * up], n: [cos(g) * cos(t), sin(g) * cos(t), sin(t) + 0.1] }; }, { cards: round((P.phone ? 20 : 44) * max(0.6, min(1.6, r * tall * 1.3))), size: (P.phone ? 1.5 : 0.95) * max(0.45, min(0.85, r * 0.75)), k: 977 * k + 13 });
}
/** An evergreen that narrows toward its tip, with `cards` of leaves that are `size` meters wide. */
export function evergreen(P, F, [x, y], r, tall, look, { k = 1, cards = P.phone ? 60 : 300, size = P.phone ? 1.05 : 0.72 } = {}) {
  const z = F.ground([x, y]) - 0.05;
  leafy(P, F, look, { kind: 7, color: "#1f2b1c" }, (a, h, s) => { const g = a * 2 * PI, w = r * s * (1 - h ** 2.4) ** 0.75 * (1 + 0.2 * sin(g * 3 + h * 9 + k)) * (0.75 + 0.25 * min(1, h * 6)); return { at: [x + w * cos(g), y + w * sin(g), z + tall * h * (s < 0.9 ? 0.96 : 1)], n: [cos(g) * 0.95, sin(g) * 0.95, 0.32] }; }, { cards, size, k: 311 * k + 7, tint: 0.34 });
}

// ---- Stones ----

/** Weathered stone with small pits and pale spots of lichen. One copy covers what the look says. */
export const rough = ({ base, light, dark, k = 41, spots = 0.5 }) => {
  const fine = grid(256, (u, v) => cloud(u, v, 70, k, 3)), wide = grid(128, (u, v) => cloud(u, v, 4, k + 5, 4)), c = chances(k), rings = Array.from({ length: 46 }, () => [c(), c(), 0.006 + c() ** 2 * 0.026, c()]);
  return relief(512, 512, (u, v) => {
    const grain = fine(u, v) - 0.5, broad = wide(u, v), pit = max(0, fine(v, u) - 0.66) * 3; let moss = 0;
    for (const [a, b, r, s] of rings) { const x = abs(u - a), y = abs(v - b), d = hypot(min(x, 1 - x), min(y, 1 - y)) + grain * 0.02; if (d < r) moss = max(moss, s < spots ? 1 - 0.4 * (d / r) ** 4 : 0.35); }
    const [a, b, e] = [rgb(base), rgb(dark), rgb(light)]; return [...a.map((q, j) => { const m = q + (b[j] - q) * max(0, min(1, (broad - 0.42) * 2.6)); return (m + (e[j] - m) * moss * 0.75) * (1 + grain * 0.5) * (1 - pit * 0.5); }), 0.6 + grain * 0.35 - pit * 0.6 + moss * 0.08];
  });
};
/** A soft shape in stone, from a distance function around the spot, in meters: x and y on the grid, and the height above the ground. `paint` can darken it from spot to spot. */
export function stone(P, F, [x, y], look, f, [x0, y0, z0, x1, y1, z1], cell, { turn = 0, paint } = {}) {
  const z = F.ground([x, y]), G = around(F, [x, y], turn), g = mesh((a, b, c) => f(a, -c, b), [x0, z0, -y1, x1, z1, -y0], cell), [w, h] = look.size ?? [1, 1];
  for (let i = 0; i < g.index.length; i += 3) {
    const t = [0, 1, 2].map((q) => { const o = g.index[i + q] * 3; return { p: [g.position[o], -g.position[o + 2], g.position[o + 1]], n: [g.normal[o], -g.normal[o + 2], g.normal[o + 1]] }; }), m = [0, 1, 2].map((j) => abs(t[0].n[j] + t[1].n[j] + t[2].n[j])), on = m[2] >= max(m[0], m[1]) ? [0, 1] : m[0] > m[1] ? [1, 2] : [0, 2], [a, b, c] = t.map((e) => e.p), nn = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], order = nn[0] * t[0].n[0] + nn[1] * t[0].n[1] + nn[2] * t[0].n[2] >= 0 ? t : [t[0], t[2], t[1]], o0 = G([0, 0, 0]);
    P.tri(look, order.map((e) => G([e.p[0], e.p[1], z + e.p[2]])), { uv: order.map((e) => [e.p[on[0]] / w + 20, 20 - e.p[on[1]] / h]), normals: order.map((e) => G(e.n).map((v, j) => v - o0[j])), tint: paint && tone("#ffffff", paint(...[0, 1, 2].map((j) => (a[j] + b[j] + c[j]) / 3))) });
  }
}
/** A boulder about as wide as `r` says and `tall` meters high. */
export const boulder = (P, F, spot, [rx, ry], tall, look, { k = 1, turn = 0 } = {}) => {
  // The stone has to end a whole cell before the box around it, or it would have holes.
  const cell = P.light ? 0.4 : P.phone ? 0.2 : 0.09, edge = cell + 0.15;
  stone(P, F, spot, look, (a, b, h) => { const q = hypot(a / rx, b / ry, (h - tall * 0.3) / (tall * 0.7)); return (q - 1) * min(rx, ry, tall * 0.7) + noise(a * 2.1 + k, b * 2.1, h * 2.1) * 0.09 + noise(a * 5 + k, b * 5, h * 5) * 0.025; }, [-rx - edge, -ry - edge, -0.15, rx + edge, ry + edge, tall + edge], cell, { turn });
};

// ---- On the ground ----

/** Small pieces that lie close together, such as gravel, bark or leaves: `n` across, `long` times as long as wide, with `gap` between them. */
export const pieces = ({ colors, dark, n, long = 1, gap = 0.16, k = 5 }) => {
  const rows = n * long, tones = colors.map(rgb), low = rgb(dark), wide = grid(64, (u, v) => cloud(u, v, 3, k, 3)), wrap = (i, m) => ((i % m) + m) % m;
  return relief(256, 256, (u, v) => {
    const [x, y] = [u * n, v * rows], [i, j] = [floor(x), floor(y)]; let d1 = 9, d2 = 9, own = 0;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const [p, q] = [wrap(a, n), wrap(b, rows)], d = hypot(x - a - 0.15 - 0.7 * hash(p, q, k), y - b - 0.15 - 0.7 * hash(p, q, k + 1)); if (d < d1) { d2 = d1; d1 = d; own = hash(p, q, k + 2); } else if (d < d2) d2 = d; }
    const t = min(1, max(0, (d2 - d1) / gap)), c = tones[floor(own * tones.length)], shade = 0.86 + (hash(floor(own * 997), 3, k) - 0.5) * 0.3 + (wide(u, v) - 0.5) * 0.3 + (1 - d1) * 0.14;
    return [...c.map((e, q) => low[q] + (e * shade - low[q]) * t), 0.15 + 0.75 * t * (1 - d1 * 0.5)];
  });
};
/** Lays a surface over the map's own ground, or over the heights that `up` gives above the sea. */
export function pave(P, F, look, ring, lift, { turn = 0, up, holes = [] } = {}) {
  const [o, e] = [F.park([0, 0]), F.park([1, 0])], base = (atan2(e[1] - o[1], e[0] - o[0]) * 180) / PI, back = up && backOf(F);
  P.m.lay([look.kind, look.color, look.picture, look.flat, look.under], ring.map(F.park), lift, { size: look.size, turn: base + turn, smooth: true, holes: holes.map((h) => h.map(F.park)), ...(up && { up: (x, y) => up(back([x, y])) - P.zero }) });
}
/** From the park's meters back into a grid. */
const backOf = (F) => { const [o, a, b] = [[0, 0], [1, 0], [0, 1]].map(F.park), e = [a[0] - o[0], a[1] - o[1]], n = [b[0] - o[0], b[1] - o[1]], d = e[0] * n[1] - e[1] * n[0]; return ([x, y]) => { const [u, v] = [x - o[0], y - o[1]]; return [(u * n[1] - v * n[0]) / d, (e[0] * v - e[1] * u) / d]; }; };
/** A cover of cast iron with slots, for the rain. */
export const gully = (P, F, [x, y], iron, dark) => { const z = F.ground([x, y]) + 0.06; P.block(F, iron, x - 0.22, x + 0.22, y - 0.22, y + 0.22, z - 0.1, z); if (!P.plain) for (let i = 0; i < 6; i++) P.block(F, dark, x - 0.17, x + 0.17, y - 0.165 + i * 0.06, y - 0.135 + i * 0.06, z - 0.01, z + 0.012, { sides: false }); };
/** Small pieces that lie close together, such as gravel, bark or leaves: `n` across, `long` times as long as wide, with `gap` between them. */
export const pieces = ({ colors, dark, n, long = 1, gap = 0.16, k = 5 }) => {
  const rows = n * long, tones = colors.map(rgb), low = rgb(dark), wide = grid(64, (u, v) => cloud(u, v, 3, k, 3)), wrap = (i, m) => ((i % m) + m) % m;
  return relief(256, 256, (u, v) => {
    const [x, y] = [u * n, v * rows], [i, j] = [floor(x), floor(y)]; let d1 = 9, d2 = 9, own = 0;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const [p, q] = [wrap(a, n), wrap(b, rows)], d = hypot(x - a - 0.15 - 0.7 * hash(p, q, k), y - b - 0.15 - 0.7 * hash(p, q, k + 1)); if (d < d1) { d2 = d1; d1 = d; own = hash(p, q, k + 2); } else if (d < d2) d2 = d; }
    const t = min(1, max(0, (d2 - d1) / gap)), c = tones[floor(own * tones.length)], shade = 0.86 + (hash(floor(own * 997), 3, k) - 0.5) * 0.3 + (wide(u, v) - 0.5) * 0.3 + (1 - d1) * 0.14;
    return [...c.map((e, q) => low[q] + (e * shade - low[q]) * t), 0.15 + 0.75 * t * (1 - d1 * 0.5)];
  });
};
/** A low curb along a line of points. */
export const edging = (P, F, look, list, { high = 0.1, wide = 0.12 } = {}) => list.slice(1).forEach((b, i) => {
  const a = list[i], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2.5)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let k = 0; k < n; k++) { const [p, q] = [at(k / n), at((k + 1) / n)], f = P.wall(F, p, q), z = [F.ground(p), F.ground(q)]; f.solid(look, [[0, z[0] - 0.1], [f.long, z[1] - 0.1], [f.long, z[1] + high], [0, z[0] + high]], -wide / 2, wide / 2); }
});
