// Draws the silo truck that is parked at 51.81397, 8.12323, beside the road to the padel hall: a green tractor with a white cement silo.
// Its shape and colors follow three photos that LordV1st took there in January 2027. Its names and logos are made up: models here never show those of real companies. The sizes come from its wheels, which are 1 m tall, and from what such trucks usually measure.
// The photos are not in the repository, and its number plates stay blank on purpose.
// Run with: node site/scripts/art/oelde-silozug.mjs
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { groundIn } from "../../../packages/opencities/src/builder/apart.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { putModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { writing } from "./road-letters.mjs";
import { blend, both, cut, join, lighten, mesh, outline, step } from "./sculpt.mjs";
import { cross, dot, plus, sub, unit } from "./tools.mjs";

const { PI, abs, cos, hypot, max, min, round, sin } = Math, ID = "silozug-heidelbaer";
const folder = new URL("../../../places/de/oelde/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8"));
const place = read("place.json"), scene = read("scene.json"), CENTER = place.center, KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);

/* The truck's own grid, in meters: x to its left, y up from the street, z forward. Its front bumper is at z = 0 and its back at about -13.2. */
const GREEN = "paint #1c9450", BLACK = "paint #1d1f21", GRAY = "paint #4b4f53", WHITE = "paint #e9e8e3", GLASS = "glass #20272c", TIRE = "dull #1b1c1d", ALU = "metal #b9bdbf", STEEL = "metal #8e9498", FRAME = "dull #242628", AMBER = "paint #e0761c", RED = "paint #a81d22", RUBBER = "dull #26282a";
const FRONT_AXLE = -1.4, DRIVE_AXLE = -5.1, TRAILER_AXLES = [-9.6, -10.91, -12.22], WHEEL = 0.5;

/* Loose triangles with a material, a smooth direction for each corner and, for a picture, where on it each corner lies. */
const all = [];
const add = (mat, p, n = null, more = {}) => { const flat = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))); if (hypot(...cross(sub(p[1], p[0]), sub(p[2], p[0]))) > 1e-9) all.push({ mat, p, n: n ?? [flat, flat, flat], ...more }); };
const quad = (mat, a, b, c, d, n) => { add(mat, [a, b, c], n && [n[0], n[1], n[2]]); add(mat, [a, c, d], n && [n[0], n[2], n[3]]); };
/** A block between two corners. */
const block = (mat, [x0, x1], [y0, y1], [z0, z1]) => {
  const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
  quad(mat, p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)); quad(mat, p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)); quad(mat, p(0, 1, 0), p(0, 1, 1), p(1, 1, 1), p(1, 1, 0));
  quad(mat, p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)); quad(mat, p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)); quad(mat, p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), p(1, 0, 0));
};
/** The same block on both sides of the truck. */
const blocks = (mat, [x0, x1], y, z) => { block(mat, [x0, x1], y, z); block(mat, [-x1, -x0], y, z); };
/** A round tube along a line of points, closed at both ends. */
function tube(mat, line, r, n = 8) {
  let side = null;
  const rings = line.map((p, i) => {
    const d = unit(sub(line[min(i + 1, line.length - 1)], line[max(i - 1, 0)]));
    // Each ring starts where the last one did, so that the tube doesn't twist.
    side = unit(side ? plus(side, d, -dot(side, d)) : cross(abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
    const up = cross(d, side);
    return Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * PI, o = plus(side.map((v) => v * cos(a)), up, sin(a)); return { o, p: plus(p, o, r) }; });
  });
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) { const [a, b, c, d] = [rings[i - 1][k], rings[i - 1][(k + 1) % n], rings[i][(k + 1) % n], rings[i][k]]; quad(mat, a.p, b.p, c.p, d.p, [a.o, b.o, c.o, d.o]); }
  for (let k = 1; k + 1 < n; k++) { const [a, b] = [rings[0], rings.at(-1)]; add(mat, [a[0].p, a[k + 1].p, a[k].p]); add(mat, [b[0].p, b[k].p, b[k + 1].p]); }
}
/** A smooth line through points, for hoses. */
const bent = (points, steps = 6) => points.slice(1).flatMap((b, i) => { const a = points[i], p = points[i - 1] ?? a, q = points[i + 2] ?? b; return Array.from({ length: steps }, (_, k) => { const t = (k + (i ? 1 : 0)) / (steps - (i ? 0 : 1)), u = t * t, v = u * t; return a.map((_, j) => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * u + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * v)); }); });
/** Something turned on a lathe around a line across the truck. Each point of `profile` is [how far out from `x`, radius, material of the part that follows]. */
function lathe(x, y, z, out, profile, n = 28) {
  for (let i = 0; i + 1 < profile.length; i++) {
    const [d0, r0, mat] = profile[i], [d1, r1] = profile[i + 1], l = hypot(d1 - d0, r1 - r0), nx = -(r1 - r0) / l, nr = (d1 - d0) / l, spot = (d, r, a) => [x + out * d, y + r * sin(a), z + r * cos(a)], way = (a) => [out * nx, nr * sin(a), nr * cos(a)];
    for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI, b = ((k + 1) / n) * 2 * PI, c = [spot(d0, r0, a), spot(d0, r0, b), spot(d1, r1, b), spot(d1, r1, a)], w = [way(a), way(b), way(b), way(a)]; if (out > 0) quad(mat, c[3], c[2], c[1], c[0], [w[3], w[2], w[1], w[0]]); else quad(mat, ...c, w); }
  }
}
/** A wheel whose outside is at `x` meters from the middle. The rim of a front wheel bulges out, and that of twin wheels is hollow. */
function wheels(z, x, wide, kind) {
  const R = WHEEL, RIM = "metal #d3d7d9", DARK = "dull #202224", hub = { front: [[-0.02, 0.27, RIM], [0.03, 0.22, RIM], [0.04, 0.13, RIM], [0.07, 0.11, DARK], [0.08, 0, DARK]], twin: [[-0.15, 0.25, RIM], [-0.17, 0.15, DARK], [-0.05, 0.12, DARK], [-0.04, 0, DARK]], trailer: [[-0.09, 0.26, RIM], [-0.08, 0.15, RIM], [-0.01, 0.12, STEEL], [0.02, 0, DARK]] }[kind];
  for (const s of [1, -1]) {
    lathe(s * x, R, z, s, [[-wide, 0.2, TIRE], [-wide, R - 0.05, TIRE], [-wide + 0.04, R, TIRE], [-0.05, R, TIRE], [-0.005, R - 0.05, TIRE], [0, R - 0.13, TIRE], [-0.02, 0.305, RIM], [-0.03, 0.285, RIM], ...hub]);
    // Ten nuts, or the holes between them.
    const [d, r, size] = { front: [0.035, 0.175, 0.016], twin: [-0.155, 0.2, 0.024], trailer: [-0.075, 0.205, 0.02] }[kind];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI, y = R + r * sin(a), q = z + r * cos(a); tube(kind === "twin" ? DARK : ALU, [[s * (x + d - 0.03), y, q], [s * (x + d + (kind === "twin" ? 0.002 : 0.02)), y, q]], size, 6); }
  }
  tube(FRAME, [[-x + 0.1, R, z], [x - 0.1, R, z]], 0.09, 8);
}
/** A mudguard around a wheel, from one angle to another in degrees, where 90 is the top. */
function guard(z, r, x0, x1, from, to, n = 14) {
  const mat = BLACK, at = (x, a, q = r) => [x, WHEEL + q * sin(a), z + q * cos(a)], turn = (i) => ((from + ((to - from) * i) / n) * PI) / 180;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const [a, b] = [turn(i), turn(i + 1)], [u, v] = s > 0 ? [x0, x1] : [-x1, -x0], q = r + 0.03, edge = s > 0 ? v : u;
    quad(mat, at(v, a, q), at(v, b, q), at(u, b, q), at(u, a, q)); quad(mat, at(u, a), at(u, b), at(v, b), at(v, a));
    const lip = [at(edge, a, r - 0.06), at(edge, b, r - 0.06), at(edge, b, q), at(edge, a, q)]; quad(mat, ...(s > 0 ? lip.reverse() : lip));
  }
}
/** A bent shell from a distance function, as loose triangles. */
async function shell(mat, f, bounds) {
  const m = mesh(f, bounds, 0.045, 0.008), light = await lighten({ name: "", ...m, color: Array.from({ length: m.position.length / 3 }, () => [1, 1, 1]) }, 0.003), at = (list, i) => list.slice(i * 3, i * 3 + 3), from = all.length;
  for (let i = 0; i < light.index.length; i += 3) { const k = light.index.slice(i, i + 3); add(mat, k.map((j) => at(light.position, j)), k.map((j) => at(light.normal, j))); }
  return all.splice(from);
}

/* Painting: cuts the triangles of a shell along an outline that is seen from one side, so that the line between two colors is sharp and nothing lies on top of anything. */
const SIDES = { left: { on: (n) => n[0] > 0.45, flat: ([x, y, z]) => [z, y] }, right: { on: (n) => n[0] < -0.45, flat: ([x, y, z]) => [z, y] }, front: { on: (n) => n[2] > 0.3 && abs(n[0]) < 0.93, flat: ([x, y]) => [x, y] }, back: { on: (n) => n[2] < -0.5, flat: ([x, y]) => [x, y] }, top: { on: (n) => n[1] > 0.5, flat: ([x, y, z]) => [x, z] } };
function paint(list, side, ring, mat = "paint #0d4a28", more) {
  const { on, flat } = SIDES[side], area = ring.reduce((t, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return t + x * q - p * y; }, 0), turn = area < 0 ? [...ring].reverse() : ring, out = [];
  const between = (a, b, t) => ({ p: blend(a.p, b.p, t), n: unit(blend(a.n, b.n, t)) });
  for (const t of list) {
    const face = unit(cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0])));
    if (!on(face)) { out.push(t); continue; }
    let inner = t.p.map((p, i) => ({ p, n: t.n[i] }));
    const rest = [], keep = (poly, made) => { for (let i = 1; i + 1 < poly.length; i++) made.push([poly[0], poly[i], poly[i + 1]]); };
    for (let i = 0; i < turn.length && inner.length; i++) {
      const [a, b] = [turn[i], turn[(i + 1) % turn.length]], l = hypot(b[0] - a[0], b[1] - a[1]), far = inner.map((v) => { const [x, y] = flat(v.p); return ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / l; }), yes = [], no = [];
      inner.forEach((v, k) => { const j = (k + 1) % inner.length, d = far[k], e = far[j]; if (d >= -1e-7) yes.push(v); if (d <= 1e-7) no.push(v); if ((d > 1e-7 && e < -1e-7) || (d < -1e-7 && e > 1e-7)) { const c = between(v, inner[j], d / (d - e)); yes.push(c); no.push(c); } });
      if (far.some((d) => d < -1e-7)) keep(no, rest);
      inner = far.some((d) => d > 1e-7) ? yes : [];
    }
    if (!inner.length) { out.push(t); continue; }
    const made = []; keep(inner, made);
    for (const k of rest) out.push({ ...t, p: k.map((v) => v.p), n: k.map((v) => v.n) });
    for (const k of made) out.push({ ...t, ...more, mat, p: k.map((v) => v.p), n: k.map((v) => v.n), ...(more?.picture !== undefined && { uv: k.map((v) => more.uv(flat(v.p))) }) });
  }
  return out;
}
/** A rectangle from its edges. */
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Lays a picture that is clear around its words a centimeter over a shell, so that the paint shows between them. */
const sticker = (list, side, ring, more) => { const made = paint(list, side, ring, WHITE, { ...more, fresh: true }).filter((t) => t.fresh); return [...list, ...made.map(({ fresh, ...t }) => ({ ...t, p: t.p.map((v, i) => plus(v, t.n[i], 0.012)) }))]; };
/** A thin line from one point to another. */
const seam = ([x0, y0], [x1, y1], w = 0.012) => { const l = hypot(x1 - x0, y1 - y0), a = (-(y1 - y0) / l) * (w / 2), b = ((x1 - x0) / l) * (w / 2); return [[x0 - a, y0 - b], [x1 - a, y1 - b], [x1 + a, y1 + b], [x0 + a, y0 + b]]; };

/* Pictures: the words and signs, each drawn in pixels. */
const HEX = (mat) => mat.split(" ")[1], svg = (w, h, back, body) => ({ w, h, back, body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${back}"/>${body}</svg>` });
/** The logo of the made-up Heidelbär Materialien: a bear with a hard hat, and the name beside it. */
const logo = (back, fur, snout, hat, ink) => ({ ...svg(640, 260, "none", `<g transform="translate(14 12)"><circle cx="34" cy="92" r="27" fill="${fur}"/><circle cx="146" cy="92" r="27" fill="${fur}"/><circle cx="34" cy="92" r="13" fill="${snout}"/><circle cx="146" cy="92" r="13" fill="${snout}"/><ellipse cx="90" cy="146" rx="76" ry="82" fill="${fur}"/><ellipse cx="90" cy="180" rx="40" ry="32" fill="${snout}"/><path d="M73,162H107L90,181Z" fill="#3a2618" stroke="#3a2618" stroke-width="6" stroke-linejoin="round"/><path d="M90,181V190M68,190A11,10 0 0 0 90,190A11,10 0 0 0 112,190" fill="none" stroke="#3a2618" stroke-width="6" stroke-linecap="round"/><circle cx="57" cy="130" r="9" fill="#3a2618"/><circle cx="123" cy="130" r="9" fill="#3a2618"/><path d="M26,92A64,74 0 0 1 154,92Z" fill="${hat}"/><rect x="8" y="88" width="164" height="17" rx="8" fill="${hat}"/><path d="M90,20V84M58,32V84M122,32V84" stroke="#3a2618" stroke-opacity="0.35" stroke-width="6"/></g>${writing("Heidelbär", 215, 612, 112, 74, ink)}${writing("Materialien", 215, 612, 212, 74, ink)}`), back });
const plain = (text, w, h, back, ink, tall, x0 = 0.06) => svg(w, h, back, writing(text, w * x0, w * (1 - x0), (h + tall) / 2, tall, ink));
const stripes = Array.from({ length: 22 }, (_, i) => { const x = 20 + i * 44, left = i < 11; return left ? `<path d="M${x},120 l60,-90 h18 l-60,90Z" fill="#dfe1df"/>` : `<path d="M${x},30 l60,90 h18 l-60,-90Z" fill="#dfe1df"/>`; }).join("");
const PICTURES = {
  tank: logo(HEX(WHITE), "#8a5a34", "#e3c39a", "#f0b429", "#3a2618"),
  door: logo(HEX(GREEN), "#8a5a34", "#e3c39a", "#f0b429", "#f6f4ec"),
  power: { ...plain("460", 160, 60, "none", "#dfe3e2", 40), back: HEX(GREEN) },
  wolfo: plain("WOLFO", 400, 80, "#b5bbc0", "#9aa1a7", 50),
  // The tractor's made-up maker: the head of a wolf over its name.
  badge: { ...svg(420, 160, "none", `<path d="M162,8L184,40H236L258,8L264,68L210,112L156,68Z" fill="#d5d9db" stroke="#d5d9db" stroke-width="4" stroke-linejoin="round"/><path d="M176,58L200,68L182,72ZM244,58L220,68L238,72ZM201,92H219L210,103Z" fill="${HEX(BLACK)}"/>${writing("WOLFO", 110, 310, 156, 32, "#e9ecee")}`), back: HEX(BLACK) },
  grille: svg(512, 256, "#17191a", Array.from({ length: 8 }, (_, r) => Array.from({ length: 17 }, (_, c) => `<path d="M${c * 32 - (r % 2) * 16},${r * 32 + 24}l16,-14l16,14" fill="none" stroke="#34383a" stroke-width="5"/>`).join("")).join("")),
  maker: plain("Feldfinder", 900, 90, "#1b1c1d", "#df6a28", 46, 0.28),
  rail: plain("Feldfinder", 700, 70, HEX(WHITE), "#c4473a", 30, 0.37),
  panel: svg(1040, 150, "#1b1c1d", `${stripes}<circle cx="75" cy="75" r="50" fill="#1d6db5" stroke="#eceeed" stroke-width="5"/><path d="M42,75L72,48V66H108V84H72V102Z" fill="#eceeed"/><circle cx="965" cy="75" r="50" fill="#c22a2b" stroke="#eceeed" stroke-width="5"/><rect x="932" y="65" width="66" height="20" fill="#eceeed"/>`),
  plate: svg(260, 60, "#eceeed", `<rect width="26" height="60" fill="#1f4fa3"/><rect x="1" y="1" width="258" height="58" fill="none" stroke="#222" stroke-width="3"/>`),
  lamp: svg(300, 100, "#8f1519", `<path d="M95,82L150,18L205,82Z" fill="#c9272b"/><circle cx="48" cy="50" r="30" fill="#c9272b"/><circle cx="250" cy="28" r="20" fill="#e5a04a"/><circle cx="250" cy="74" r="20" fill="#e9eaea"/>`),
};
const NAMES = Object.keys(PICTURES);
/** What `paint` needs to lay a picture into a rectangle. `way` -1 is for a side that is seen from the truck's left or front, where x or z runs to the left. */
const shown = (name, x0, x1, y0, y1, way = 1) => ({ picture: NAMES.indexOf(name), uv: ([x, y]) => [way > 0 ? (x - x0) / (x1 - x0) : (x1 - x) / (x1 - x0), (y1 - y) / (y1 - y0)] });
/** A flat picture by its corners: bottom left, bottom right, top right and top left, for whoever looks at it. */
function board(name, a, b, c, d) { const more = { picture: NAMES.indexOf(name) }; add("dull #808080", [a, b, c], null, { ...more, uv: [[0, 1], [1, 1], [1, 0]] }); add("dull #808080", [a, c, d], null, { ...more, uv: [[0, 1], [1, 0], [0, 0]] }); }
/** The same on both sides of the truck, `x` from its middle. Words run from left to right on both. */
const boards = (name, x, [y0, y1], [z0, z1]) => { board(name, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]); board(name, [-x, y0, z0], [-x, y0, z1], [-x, y1, z1], [-x, y1, z0]); };

/* The cab, with a high roof. */
const profile = outline([[-0.06, 0.3], [0, 0.5], [0, 1.72], [-0.05, 2.15], [-0.36, 3.02], [-0.5, 3.35], [-0.78, 3.62], [-1.2, 3.76], [-1.7, 3.76], [-2.3, 3.64], [-2.3, 1.02], [-1.9, 1.02], [-1.9, 0.9], [-0.72, 0.3]]);
const halfAt = (y) => 1.235 - 0.11 * step(2.95, 3.76, y) - 0.02 * step(0.9, 0.4, y), sweep = (x) => 0.05 * (x / 1.2) ** 2 + 0.16 * (abs(x) / 1.24) ** 7;
const arch = (y, z, r) => hypot(y - WHEEL, z - FRONT_AXLE) - r;
const body = (x, y, z) => cut(both(profile(z + sweep(x), y + 0.05 * (x / 1.2) ** 2 * step(3.2, 3.7, y)), abs(x) - halfAt(y), 0.13), max(arch(y, z, 0.6), 0.4 - abs(x)), 0.02);
async function cab() {
  let s = await shell(GREEN, body, [-1.4, 0.15, -2.5, 1.4, 3.95, 0.2]);
  const on = (side, ring, mat, more) => { s = paint(s, side, ring, mat, more); }, mirrored = (ring) => ring.map(([x, y]) => [-x, y]);
  // From the front: the black band around the windshield, the visor panel over it, the grilles, the lamps and the gray bumper.
  on("front", rect(-1.3, 1.3, 1.72, 3.05), BLACK); on("front", [[-1.08, 2.2], [1.08, 2.2], [1.02, 3.0], [-1.02, 3.0]], GLASS); on("front", [[-1.12, 3.05], [1.12, 3.05], [1.0, 3.48], [-1.0, 3.48]], BLACK);
  on("front", rect(-1.05, 1.05, 2.135, 2.15), ALU); on("front", rect(-1.05, 1.05, 1.745, 1.765), ALU); s = sticker(s, "front", rect(-0.5, 0.5, 1.78, 2.12), shown("badge", -0.5, 0.5, 1.78, 2.12));
  on("front", rect(-0.9, 0.9, 1.22, 1.58), BLACK, shown("grille", -0.9, 0.9, 1.22, 1.58)); on("front", [[-0.68, 0.5], [0.68, 0.5], [0.86, 1.16], [-0.86, 1.16]], BLACK, shown("grille", -0.9, 0.9, 0.5, 1.16));
  on("front", rect(-1.3, 1.3, 0.2, 0.5), GRAY);
  for (const k of [(r) => r, mirrored]) { on("front", k([[0.76, 0.56], [1.15, 0.6], [1.15, 0.86], [0.92, 0.86]]), "metal #ccd2d5"); on("front", k([[0.92, 0.86], [1.15, 0.86], [1.2, 1.28], [1.11, 1.28]]), "metal #dfe4e6"); on("front", k([[0.84, 0.61], [1.08, 0.63], [1.08, 0.79], [0.93, 0.79]]), GLASS); on("front", k(rect(0.84, 1.04, 3.3, 3.37)), "paint #c5cacc"); }
  // From both sides: the window of the door, black down to the corner of the front, the gaps around the door, the bed's panel and the steps.
  for (const side of ["left", "right"]) {
    on(side, [[-0.66, 3.04], [-0.3, 2.06], [-0.2, 1.72], [0.1, 1.72], [0.1, 3.05]], BLACK);
    on(side, [[-1.31, 2.24], [-0.42, 1.98], [-0.27, 2.08], [-0.56, 3.02], [-1.31, 3.02]], BLACK); on(side, [[-1.27, 2.29], [-0.44, 2.06], [-0.37, 2.12], [-0.64, 2.97], [-1.27, 2.97]], GLASS);
    on(side, seam([-2.3, 3.07], [-0.5, 3.07])); on(side, seam([-1.37, 1.12], [-1.37, 3.07])); on(side, seam([-2.3, 2.0], [-1.37, 2.0])); on(side, seam([-2.3, 1.42], [-1.37, 1.36])); on(side, seam([-0.34, 0.9], [-0.3, 1.72]));
    for (const [a, b] of [[[-2.12, 2.42], [-1.95, 2.86]], [[-1.95, 2.86], [-1.5, 2.9]], [[-1.5, 2.9], [-1.5, 2.4]], [[-1.5, 2.4], [-2.12, 2.42]]]) on(side, seam(a, b));
    on(side, rect(-0.78, 0.1, 0.2, 0.5), GRAY); on(side, [[-0.76, 0.5], [-0.3, 0.5], [-0.3, 0.9], [-0.66, 0.9]], BLACK); on(side, seam([-0.6, 1.17], [-0.84, 1.25], 0.07), "metal #e3e6e7");
    const way = side === "left" ? -1 : 1; s = sticker(s, side, rect(-1.0, -0.42, 1.38, 1.62), shown("door", -1.0, -0.42, 1.38, 1.62, way)); s = sticker(s, side, rect(-1.72, -1.46, 1.55, 1.65), shown("power", -1.72, -1.46, 1.55, 1.65, way));
  }
  on("top", rect(-0.62, 0.62, -1.5, -0.95), GLASS);
  all.push(...s);
  // Inside the lower front, and the visor, which stands out over the windshield.
  block(FRAME, [-0.95, 0.95], [0.4, 1.1], [-2.1, -0.2]);
  for (let i = 0, n = 10, at = (k, y, out) => { const x = -1.14 + (2.28 * k) / n; return [x, y, -0.36 - sweep(x) + out]; }; i < n; i++) { const ring = [[2.98, 0.13], [3.12, 0.1], [3.16, -0.1], [2.98, -0.02]]; ring.forEach(([y, d], k) => { const [y2, d2] = ring[(k + 1) % 4]; quad(BLACK, at(i, y, d), at(i + 1, y, d), at(i + 1, y2, d2), at(i, y2, d2)); }); if (!i || i === n - 1) { const c = ring.map(([y, d]) => at(i ? n : 0, y, d)); quad(BLACK, ...(i ? c : c.reverse())); quad(BLACK, ...[...c].reverse()); } }
  // Three bars across the lower grille, two wipers and the mirror over the near corner of the windshield.
  for (const y of [0.66, 0.84, 1.0]) block(BLACK, [-0.72, 0.72], [y, y + 0.045], [-0.08, 0.03]);
  for (const x of [0.85, -0.1]) tube(BLACK, [[x, 2.16, 0.01], [x - 0.06, 2.24, 0], [x - 0.75, 2.3, -0.04]], 0.014, 5);
  tube(BLACK, [[-0.62, 3.0, -0.28], [-0.62, 2.9, 0.06]], 0.03, 6); block(BLACK, [-0.78, -0.5], [2.66, 2.92], [0.02, 0.12]);
  board("plate", [-0.26, 0.4, 0.016], [0.26, 0.4, 0.016], [0.26, 0.51, 0.016], [-0.26, 0.51, 0.016]);
  block(BLACK, [-0.3, 0.3], [0.38, 0.53], [-0.08, 0.01]);
  quad("paint #c9cccb", [-0.86, 1.24, 0.005], [-0.62, 1.24, 0.016], [-0.62, 1.56, 0.016], [-0.86, 1.56, 0.005]);
  for (const e of [1, -1]) {
    // Mirrors on their arms, the handle of the door, a warning light and an antenna on the roof, and the black lip of the wheel arch.
    const [x0, x1] = e > 0 ? [1.3, 1.53] : [-1.53, -1.3];
    block(BLACK, [x0, x1], [2.5, 2.9], [-0.42, -0.26]); block(BLACK, [x0, x1], [2.16, 2.46], [-0.42, -0.27]); quad("metal #6f7c84", ...[[x0 + 0.02, 2.52, -0.424], [x0 + 0.02, 2.88, -0.424], [x1 - 0.02, 2.88, -0.424], [x1 - 0.02, 2.52, -0.424]]);
    tube(BLACK, bent([[e * 1.15, 2.98, -0.5], [e * 1.4, 2.97, -0.36], [e * 1.5, 2.8, -0.28], [e * 1.5, 2.2, -0.28], [e * 1.36, 2.04, -0.32], [e * 1.17, 2.0, -0.38]], 3), 0.035, 6);
    tube(BLACK, [[e * 0.82, 3.55, -1.0], [e * 0.82, 3.79, -1.0]], 0.07, 10); tube("lamp #e07a1a", [[e * 0.82, 3.78, -1.0], [e * 0.82, 3.89, -1.0]], 0.085, 12); tube(BLACK, [[e * 0.98, 3.5, -1.3], [e * 0.98, 4.05, -1.4]], 0.012, 5);
  }
  blocks(BLACK, [1.2, 1.262], [1.47, 1.53], [-1.3, -1.06]);
  guard(FRONT_AXLE, 0.58, 0.85, 1.255, -6, 184, 18);
}
/** Everything of the truck that is behind and under the cab. */
function chassis() {
  blocks(FRAME, [0.36, 0.45], [0.72, 1.0], [-6.1, -0.9]);
  for (const z of [-2.6, -3.6, -4.4, -6.05]) block(FRAME, [-0.4, 0.4], [0.75, 0.95], [z - 0.05, z + 0.05]);
  // The silver box with the maker's name on both sides, the catwalk over it, tanks, and the plate that carries the trailer.
  blocks("paint #b5bbc0", [0.62, 1.2], [0.42, 0.98], [-3.0, -2.2]); boards("wolfo", 1.203, [0.66, 0.78], [-2.95, -2.35]); blocks(AMBER, [1.1, 1.212], [0.58, 0.63], [-2.36, -2.28]); blocks(FRAME, [0.4, 0.64], [0.7, 0.9], [-2.9, -2.3]);
  block(ALU, [-0.6, 0.6], [1.0, 1.03], [-3.9, -2.3]);
  for (const e of [1, -1]) { tube(BLACK, [[e * 0.78, 0.74, -3.75], [e * 0.78, 0.74, -3.15]], 0.2, 12); }
  blocks(FRAME, [0.4, 0.7], [0.68, 0.8], [-3.6, -3.3]);
  block(FRAME, [-0.45, 0.45], [1.0, 1.14], [-5.3, -4.1]); block(FRAME, [-0.5, 0.5], [1.12, 1.2], [-5.35, -4.05]);
  blocks(BLACK, [0.62, 1.24], [0.55, 1.02], [-4.53, -4.36]); blocks(AMBER, [1.2, 1.25], [0.72, 0.78], [-4.48, -4.4]); blocks(FRAME, [0.42, 0.7], [0.8, 0.9], [-4.5, -4.4]);
  guard(DRIVE_AXLE, 0.56, 0.62, 1.24, 2, 178); blocks(FRAME, [0.42, 0.66], [0.98, 1.05], [DRIVE_AXLE - 0.05, DRIVE_AXLE + 0.05]);
  // The back of the frame, with lamps and the maker's name on the flaps.
  block(BLACK, [-1.2, 1.2], [0.56, 0.72], [-6.16, -6.06]); blocks(RED, [0.85, 1.15], [0.58, 0.7], [-6.17, -6.15]);
  // The exhaust: a tube with a silver shield, which ends in a rusty bend over the roof's edge.
  tube("metal #a9afb2", [[-1.02, 1.0, -2.45], [-1.02, 2.72, -2.45]], 0.085, 12); tube("metal #6b5647", bent([[-1.02, 2.7, -2.45], [-1.02, 3.35, -2.45], [-1.03, 3.62, -2.47], [-1.1, 3.76, -2.58]], 5), 0.065, 12); block(FRAME, [-1.08, -0.96], [1.6, 1.66], [-2.45, -2.25]); block(FRAME, [-1.1, -0.62], [0.95, 1.02], [-2.55, -2.3]);
  // Two cables in spirals to the trailer.
  for (const [x, y] of [[0.12, 1.95], [-0.18, 1.72]]) tube(RUBBER, Array.from({ length: 97 }, (_, i) => { const t = i / 96, a = i * 1.1, sag = y - 0.32 * sin(t * PI); return [x + 0.045 * cos(a), sag + 0.045 * sin(a), -2.28 - t * 1.52]; }), 0.011, 3);
}

/* The silo. Its middle line is 2.45 m over the street, and its ends are cut off below, where the slanted floors inside lead down to the outlets. */
const MID = 2.44, R = 1.25, BACK = -12.95, AHEAD = -4.25;
const skirtSide = outline([[-3.62, 1.2], [-3.62, 1.5], [-3.95, 1.72], [-4.9, 3.3], [-5.6, 3.3], [-5.6, 2.3], [-6.4, 1.76], [-7.5, 1.6], [-7.5, 1.28], [-5.7, 1.28], [-5.45, 1.16]]), rear = outline([[-13.02, 1.02], [-12.9, 3.02], [-12.2, 3.1], [-11.2, 2.2], [-10.6, 1.35], [-10.6, 1.02]]);
const silo = (x, y, z) => {
  const r = hypot(x, y - MID), long = max(z - AHEAD, BACK - z);
  // Round ends: the front is a deep dome that leans back, the rear nearly flat.
  let d = both(r - R + 0.11 * step(-6.3, -4.2, z) ** 2, long + (z > -8 ? 0.95 * (max(0, r) / R) ** 3 * step(-0.2, 0.9, y - MID) + 0.25 * (r / R) ** 2 : 0.14 * (r / R) ** 2), z > -8 ? 0.5 : 0.16);
  // Both ends are cut off flat below the middle, and from there a slanted floor leads down toward the outlets.
  for (const off of [z + 5.85, -12.35 - z]) d = cut(d, max(y - MID, (y - MID - off * 0.62) * 0.85), 0.05);
  // Outlets in the shape of cones.
  for (const [c, low] of [[-7.15, 0.74], [-8.75, 0.78]]) d = join(d, both(hypot(x, z - c) * 0.74 - 0.1 - (y - low) * 0.66, max(low - y, y - 1.6), 0.03), 0.06);
  // What holds both ends: a narrow skirt behind, and one in front that grows wider toward the plate of the truck.
  d = join(d, both(rear(z, y), abs(x) - 0.62 - 0.1 * step(1.6, 1.0, y), 0.09), 0.05);
  return join(d, both(skirtSide(z, y), abs(x) - 0.6 - 0.44 * step(2.6, 1.55, y), 0.07), 0.04);
};
async function trailer() {
  let s = await shell(WHITE, silo, [-1.4, 0.6, -13.2, 1.4, 3.85, -3.45]);
  // The name, the gray dashes along both sides and the red ones around the back.
  for (const side of ["left", "right"]) {
    const way = side === "left" ? -1 : 1, [z0, z1] = side === "left" ? [-11.15, -8.15] : [-12.15, -9.15];
    s = sticker(s, side, rect(z0, z1, 2.06, 3.28), shown("tank", z0, z1, 2.06, 3.28, way));
    for (let z = -12.6; z < -4.3; z += 0.19) s = paint(s, side, rect(z, z + 0.12, 1.72, 1.78), "paint #9ba0a1");
  }
  const around = (x, y, a) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * 0.13 * cos(a) - j * 0.055 * sin(a)) / 2, y + (i * 0.13 * sin(a) + j * 0.055 * cos(a)) / 2]);
  // Only the outer face gets the red ones, not the slanted floor that can be seen behind it.
  const inside = s.filter((t) => t.p.some((p) => p[2] > -12.5)); s = s.filter((t) => t.p.every((p) => p[2] <= -12.5));
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * PI; s = paint(s, "back", around(1.1 * cos(a), MID + 1.1 * sin(a), a + PI / 2), RED); }
  for (const e of [1, -1]) { for (const x of [0.78, 0.96]) s = paint(s, "back", around(e * x, MID + 0.04, 0), RED); for (let y = 1.15; y < 2.45; y += 0.19) s = paint(s, "back", around(e * (0.56 + 0.04 * step(1.6, 1.1, y)), y, PI / 2), RED); }
  s = sticker(s, "back", rect(-0.34, 0.34, 2.28, 2.56), shown("tank", -0.34, 0.34, 2.28, 2.56, -1));
  all.push(...inside, ...s);

  // The hood over the valves, its flap, and the frame under everything.
  block(WHITE, [-0.47, 0.47], [1.18, 2.02], [-13.1, -12.9]); block(GRAY, [0.22, 0.44], [1.22, 1.5], [-13.108, -13.09]); tube(BLACK, [[0.02, 1.33, -13.12], [0.02, 1.33, -13.08]], 0.06, 12);
  blocks(FRAME, [0.42, 0.52], [0.84, 1.08], [-13.0, -8.9]); block(FRAME, [-1.1, 1.1], [0.84, 1.02], [-13.0, -12.86]);
  for (const z of TRAILER_AXLES) { block(FRAME, [-0.45, 0.45], [0.86, 1.1], [z - 0.06, z + 0.06]); blocks(FRAME, [0.42, 0.5], [0.45, 0.9], [z - 0.08, z + 0.08]); blocks(FRAME, [0.48, 0.9], [1.0, 1.05], [z - 0.05, z + 0.05]); }
  board("maker", [0.85, 0.88, -13.004], [-0.75, 0.88, -13.004], [-0.75, 1.02, -13.004], [0.85, 1.02, -13.004]);
  // The bar with the lamps and the plate, and the striped panel under it.
  block(ALU, [-1.24, 1.24], [0.6, 0.83], [-13.12, -12.96]); block(BLACK, [-1.22, 1.22], [0.26, 0.6], [-13.1, -13.02]); board("panel", [1.18, 0.29, -13.104], [-1.18, 0.29, -13.104], [-1.18, 0.58, -13.104], [1.18, 0.58, -13.104]); tube(STEEL, [[0.35, 0.56, -13.2], [0.35, 0.56, -13.04]], 0.06, 12);
  blocks(FRAME, [0.5, 0.6], [0.3, 0.9], [-13.04, -12.94]);
  for (const e of [1, -1]) board("lamp", ...(e > 0 ? [[1.22, 0.64], [0.8, 0.64], [0.8, 0.79], [1.22, 0.79]] : [[-0.8, 0.64], [-1.22, 0.64], [-1.22, 0.79], [-0.8, 0.79]]).map(([x, y]) => [x, y, -13.124]));
  board("plate", [0.28, 0.66, -13.124], [-0.24, 0.66, -13.124], [-0.24, 0.78, -13.124], [0.28, 0.78, -13.124]);
  // The work light and the broom at the right corner.
  block(FRAME, [-0.84, -0.72], [1.02, 1.14], [-13.04, -12.94]); block("lamp #e8e6da", [-0.83, -0.73], [1.04, 1.13], [-13.05, -13.04]); block("dull #8a6a45", [-1.12, -0.84], [1.22, 1.32], [-12.92, -12.84]); tube(FRAME, [[-0.98, 1.27, -12.86], [-0.98, 1.34, -12.5]], 0.02, 6);
  // Mudguards, and the black tubes for the hoses on both sides, in their holders.
  for (const z of TRAILER_AXLES) guard(z, 0.56, 0.84, 1.24, 20, 160);
  for (const e of [1, -1]) {
    for (const [x, y] of [[1.1, 1.38], [1.1, 1.58], [0.9, 1.38]]) tube(RUBBER, [[e * x, y, -12.85], [e * x, y, -9.15]], 0.095, 12);
  }
  for (const z of [-12.3, -11.3, -10.3, -9.4]) { blocks(ALU, [0.5, 1.205], [1.255, 1.28], [z - 0.02, z + 0.02]); blocks(ALU, [1.196, 1.21], [1.26, 1.69], [z - 0.02, z + 0.02]); blocks(ALU, [0.5, 1.205], [1.675, 1.69], [z - 0.02, z + 0.02]); }
  blocks(BLACK, [0.8, 1.22], [1.27, 1.7], [-12.93, -12.84]);
  // The rail that keeps others from getting under it, and the leg that carries the trailer when it stands alone.
  for (const y of [[0.92, 1.03], [0.42, 0.52]]) blocks(WHITE, [1.17, 1.22], y, [-9.0, -6.95]);
  for (const z of [-9.0, -7.08]) blocks(WHITE, [1.17, 1.22], [0.52, 0.92], [z, z + 0.13]);
  for (const z of [-8.9, -7.1]) blocks(FRAME, [0.3, 1.18], [0.94, 1.0], [z, z + 0.06]);
  blocks(WHITE, [0.78, 0.92], [0.55, 1.4], [-6.42, -6.28]); blocks(FRAME, [0.81, 0.89], [0.3, 0.56], [-6.39, -6.31]); blocks(FRAME, [0.73, 0.97], [0.27, 0.31], [-6.47, -6.23]);
  boards("rail", 1.224, [0.925, 1.025], [-8.95, -7.55]);
  for (const [z, y] of [[-7.15, 0.74], [-8.75, 0.78]]) { tube(STEEL, [[0, y + 0.04, z], [0, y - 0.18, z]], 0.16, 16); tube(WHITE, [[0, y - 0.1, z], [-0.5, y - 0.1, z + 0.35]], 0.06, 10); }
  tube(STEEL, [[0.3, 0.6, -9.2], [0.3, 0.6, -6.9]], 0.06, 10); tube(STEEL, [[0, 0.6, -8.75], [0.3, 0.6, -8.75]], 0.06, 10); tube(STEEL, [[0, 0.6, -7.15], [0.3, 0.6, -7.15]], 0.06, 10);
  // The walkway on top with its lids, the platform at the back and the ladder up to it, on the left.
  const roof = (z) => { let y = 3.9; while (silo(0.3, y, z) > 0 && y > 3) y -= 0.005; return y; };
  for (const e of [0.18, 0.5]) { const Z = [-12.6, -11, -9.5, -8, -6.6, -5.9]; for (let i = 1; i < Z.length; i++) tube(ALU, [[e, roof(Z[i - 1]) + 0.03, Z[i - 1]], [e, roof(Z[i]) + 0.03, Z[i]]], 0.03, 6); } 
  block(ALU, [0.18, 0.5], [3.69, 3.71], [-12.6, -6.7]);
  for (const z of [-7.2, -9.2, -11.2]) { tube(WHITE, [[-0.12, 3.6, z], [-0.12, 3.76, z]], 0.25, 18); tube(STEEL, [[-0.34, 3.75, z], [0.1, 3.8, z]], 0.02, 6); }
  const foot = [-13.3, 1.0], head = [-12.98, 3.72];
  for (const x of [0.62, 1.0]) tube(ALU, bent([[x, foot[1] - 0.05, foot[0]], [x, head[1], head[0]], [x, 4.02, -12.85], [x, 4.02, -12.45], [x, 3.6, -12.35]], 4), 0.022, 6);
  for (let i = 1; i <= 10; i++) { const t = i / 10.5, z = foot[0] + (head[0] - foot[0]) * t, y = foot[1] + (head[1] - foot[1]) * t; tube(ALU, [[0.62, y, z], [1.0, y, z]], 0.016, 6); }
  for (const y of [1.2, 2.9]) { const z = foot[0] + ((head[0] - foot[0]) * (y - foot[1])) / (head[1] - foot[1]); for (const x of [0.62, 1.0]) tube(ALU, [[x, y, z], [x - 0.05, y, -12.8]], 0.015, 5); }
  block(ALU, [0.25, 1.02], [3.58, 3.61], [-12.85, -12.3]); tube(STEEL, [[0.95, 3.58, -12.6], [0.7, 3.3, -12.6]], 0.02, 6);
  for (const x of [0.66, 1.16]) block(STEEL, [x, x + 0.04], [0.8, 1.55], [-13.16, -13.12]); for (const y of [0.95, 1.2, 1.5]) block(STEEL, [0.66, 1.2], [y, y + 0.035], [-13.16, -13.12]);
  // The air hose: up from the truck on its right side, over the dome to the walkway.
  tube(STEEL, [[-0.68, 0.45, -3.98], [-0.68, 1.0, -3.98]], 0.09, 12); block(FRAME, [-0.7, -0.4], [0.75, 0.85], [-4.02, -3.94]);
  tube(RUBBER, bent([[-0.68, 0.98, -3.98], [-0.7, 1.5, -3.92], [-0.66, 2.05, -3.82], [-0.45, 2.28, -3.82], [-0.25, 2.05, -3.84], [-0.15, 1.8, -3.8]], 6), 0.06, 10);
  const over = (y) => { let z = -3; while (silo(-0.1, y, z) > 0 && z > -8) z -= 0.01; return z; };
  tube(RUBBER, [...[1.7, 2.0, 2.3, 2.6, 2.9, 3.15, 3.35, 3.5].map((y) => [-0.12, y, over(y) + 0.05]), ...[-5.6, -6.1, -6.6, -7.0].map((z) => [-0.12, roof(z) + 0.05, z])], 0.05, 10);
  // The box for the cables at the front.
  block(STEEL, [-0.4, 0.4], [1.52, 1.75], [-3.95, -3.68]);
}
/** What people see from far away. It keeps the colors, and little else. */
function simple() {
  const plainly = (m) => `dull ${HEX(m)}`, W = plainly(WHITE), G = plainly(GREEN), D = "dull #1d1f20", prism = (mat, ring, x) => { for (let i = 1; i + 1 < ring.length; i++) { add(mat, [ring[0], ring[i], ring[i + 1]].map(([z, y]) => [x, y, z])); add(mat, [ring[0], ring[i + 1], ring[i]].map(([z, y]) => [-x, y, z])); } ring.forEach(([z, y], i) => { const [q, h] = ring[(i + 1) % ring.length]; quad(mat, [x, y, z], [-x, y, z], [-x, h, q], [x, h, q]); }); };
  // Outlines run from the front over the bottom to the back, and return along the top.
  prism(G, [[0, 0.5], [-2.3, 1.0], [-2.3, 3.65], [-1, 3.75], [-0.4, 3.1], [0, 2.1]], 1.2); block(D, [-1.05, 1.05], [2.0, 3.05], [-0.3, 0.03]); block(D, [-0.85, 0.85], [0.4, 1.5], [-0.3, 0.06]);
  blocks(D, [1.1, 1.25], [2.1, 3.0], [-1.25, -0.45]);
  const n = 10, ring = (z, r, low = -9) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [r * cos(a), max(low, MID + r * sin(a)), z]; }), rings = [ring(-12.95, 1.2, 2.3), ring(-11.5, 1.25), ring(-5.9, 1.25), ring(-4.6, 0.85, 2.3)];
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) quad(W, rings[i - 1][k], rings[i - 1][(k + 1) % n], rings[i][(k + 1) % n], rings[i][k]);
  for (let k = 1; k + 1 < n; k++) { add(W, [rings[0][0], rings[0][k + 1], rings[0][k]]); add(W, [rings[3][0], rings[3][k], rings[3][k + 1]]); }
  block(W, [-0.65, 0.65], [1.0, 2.6], [-13.05, -12.0]); block(W, [-0.9, 0.9], [1.1, 1.9], [-7.0, -3.8]); block(D, [-1.2, 1.2], [0.3, 0.9], [-13.1, -12.9]); block(D, [-0.5, 0.5], [0.6, 1.1], [-12.9, -1]);
  for (const z of [FRONT_AXLE, DRIVE_AXLE]) blocks(D, [0.8, 1.22], [0, 1.0], [z - 0.45, z + 0.45]);
  blocks(D, [0.8, 1.22], [0, 1.0], [-12.7, -9.1]); blocks(D, [0.85, 1.2], [1.28, 1.68], [-12.9, -9.1]);
}
async function full() { await cab(); chassis(); await trailer(); wheels(FRONT_AXLE, 1.2, 0.32, "front"); wheels(DRIVE_AXLE, 1.22, 0.6, "twin"); for (const z of TRAILER_AXLES) wheels(z, 1.22, 0.38, "trailer"); }

/* Where it stands: on the left edge of the asphalt, as its driver sees it, facing southwest toward the town. Its wheels follow the ground, so it leans with it. */
const MIDDLE = [-1449, -1295.05], FACING = (237.5 * PI) / 180, LONG = 13.15;
const hills = groundIn(folder).drawn, seen = groundOf(hills), smooth = groundFrom(hills);
const ahead = [sin(FACING), cos(FACING)], left = [-ahead[1], ahead[0]], onMap = (x, z) => [0, 1].map((k) => MIDDLE[k] + ahead[k] * (z + LONG / 2) + left[k] * x);
const height = (x, z) => { const [e, n] = onMap(x, z); return seen(e, -n); }, mean = (list) => list.reduce((t, v) => t + v, 0) / list.length;
const AXLES = [FRONT_AXLE, DRIVE_AXLE, ...TRAILER_AXLES], z0 = mean(AXLES), mid = mean(AXLES.flatMap((z) => [height(1, z), height(-1, z)])), lean = mean(AXLES.map((z) => (height(1, z) - height(-1, z)) / 2)), climb = AXLES.reduce((t, z) => t + (z - z0) * ((height(1, z) + height(-1, z)) / 2), 0) / AXLES.reduce((t, z) => t + (z - z0) ** 2, 0);
const at = [CENTER[0] + MIDDLE[1] / KY, CENTER[1] + MIDDLE[0] / KX].map((v) => round(v * 1e6) / 1e6), X0 = (at[1] - CENTER[1]) * KX, Y0 = (at[0] - CENTER[0]) * KY, FOOT = round(10 * smooth([X0 * 2, Y0 * 2])) / 10;
// The tires sink in by a centimeter, so that no light shows below them.
const point = ([x, y, z]) => { const [e, n] = onMap(x, z); return [e - X0, mid + lean * x + climb * (z - z0) + y - 0.01 - FOOT, Y0 - n]; }, turned = ([x, y, z]) => unit([ahead[0] * z + left[0] * x, y - lean * x - climb * z, -(ahead[1] * z + left[1] * x)]);

/** Turns what was drawn into loose triangles on the map. */
function looseOf(list) {
  const out = soup();
  for (const { mat, p, n, uv, picture } of list) {
    const [what, hex] = mat.split(" "), kind = surfaceOf({ name: what }), pictured = picture !== undefined;
    p.forEach((c, i) => { out.position.push(...point(c)); out.normal.push(...turned(n[i])); out.uv.push(...(uv?.[i] ?? [0, 0])); out.color.push(pictured ? 0xffffff : parseInt(hex.slice(1), 16)); });
    out.kind.push(pictured ? 11 : kind); out.under.push(pictured ? 4 : min(kind, 9)); out.picture.push(picture ?? 0); out.flat.push(pictured ? parseInt(PICTURES[NAMES[picture]].back.slice(1), 16) : 0);
  }
  return out;
}
/** What one of the two versions draws. */
const drawn = async (draw) => { await draw(); return all.splice(0); };
const { corners, faces } = await lightShape(looseOf(await drawn(simple))), detailed = looseOf(await drawn(full)), model = {
  id: ID, name: "Silozug von Heidelbär Materialien", by: "LordV1st", at, source: "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0", license: "CC0-1.0", near: true,
  notes: "A parked silo truck, drawn after three photos by LordV1st from January 2027. Its spot is the one LordV1st marked on the map, at the edge of the asphalt in the state's aerial photo of March 2026, where the truck isn't yet. The sizes follow from the wheels and from what such trucks usually measure, so they can be off by some centimeters, and the left side is assumed to match the right one. The names and logos on it are made up, and its letters are drawn for this map. The number plates are blank on purpose.",
  corners, faces,
};
const bad = checkModel(model, `${ID}.json`, { center: CENTER, reach: scene.reach, outlines: outlinesOf(scene) });
if (bad.length) throw new Error(bad.join("\n"));
const { sheet, spots } = await sheetOf(await Promise.all(Object.values(PICTURES).map(async ({ w, h, body }) => ({ w, h, data: await sharp(Buffer.from(body)).png().toBuffer() })))), packed = await packNear(detailed, { sheet, spots, thin: true, fine: 0.002 });
putModel(folder, scene, model, packed, CENTER, hills);
console.log(`${detailed.kind.length} triangles drawn, ${packed.faces} kept, ${round(packed.full.length / 1024)} KB, on a phone ${packed.smallFaces} and ${round(packed.small.length / 1024)} KB`);
