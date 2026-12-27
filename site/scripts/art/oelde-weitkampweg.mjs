// Draws the small road bridge over the Bergeler Bach at the edge of Oelde, the town sign beside it, and the two houses behind them.
// Where things stand is read in the state's 10 cm aerial photo and in two photos that LordV1st took on the bridge. Heights come from the same photos, checked against the shadows in the aerial photo and against the state's 3D model (LoD2).
// Run with: node site/scripts/art/oelde-weitkampweg.mjs, or name one of them: node site/scripts/art/oelde-weitkampweg.mjs bridge
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, repeated, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { hillsIn } from "../../../packages/opencities/src/builder/relief.mjs";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { shape } from "./tools.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math;
const folder = new URL("../../../places/de/oelde/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8"));
const CENTER = read("place.json").center, KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
const hills = hillsIn(folder), viewed = groundOf(hills), smooth = groundFrom(hills);
/** The ground as the viewer draws it, in meters above the map's zero. Points are [east, north] in meters from the map's center. */
const ground = (x, y) => viewed(x, -y);
const spotted = ([x, y]) => [CENTER[0] + y / KY, CENTER[1] + x / KX].map((v) => round(v * 1e6) / 1e6);
/** The same numbers in every run, so a second run changes no file. */
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const toward = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return { l, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
/** A spot on a line of points, `at` meters from its start, and the way the line runs there. */
const onLine = (line, at) => { for (let i = 1; ; i++) { const { l, t } = toward(line[i - 1], line[i]); if (at <= l || i === line.length - 1) return { p: [line[i - 1][0] + t[0] * at, line[i - 1][1] + t[1] * at], t }; at -= l; } };
const longOf = (line) => line.slice(1).reduce((n, b, i) => n + toward(line[i], b).l, 0);

/* The pictures. All are drawn here, and none is a photo. */
const svg = async (w, h, body) => ({ w, h, data: await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`)).png().toBuffer() });
/** A picture from a rule for every pixel. `f` gives red, green, blue and how solid it is, from 0 to 255. */
async function pixels(w, h, f) { const b = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f(x, y).forEach((v, k) => { b[(y * w + x) * 4 + k] = max(0, min(255, round(v))); }); return { w, h, data: await sharp(b, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer() }; }
/** Soft patches that go on at the other edge, `n` by `m` of them over the picture. */
function patches(w, h, n, m, seed) { const r = dice(seed), v = Array.from({ length: n * m }, r), s = (t) => t * t * (3 - 2 * t); return (x, y) => { const a = (x / w) * n, b = (y / h) * m, i = floor(a), j = floor(b), u = s(a - i), q = s(b - j), g = (p, o) => v[((o + m) % m) * n + ((p + n) % n)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - q) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * q; }; }
const mixed = (a, b, t) => a.map((v, k) => v + (b[k] - v) * max(0, min(1, t)));

/** The letters of German road signs are lines of one thickness with round ends, on a grid where a capital is 7 high. Each has its width first. */
const LETTERS = {
  O: [3.8, "M0,-1.9 V-5.1 A1.9,1.9 0 0 1 3.8,-5.1 V-1.9 A1.9,1.9 0 0 1 0,-1.9 Z"], K: [3.8, "M0,-7 V0 M3.6,-7 L0,-2.9 M1.3,-4.3 L3.8,0"], W: [5.8, "M0,-7 L1.45,0 L2.9,-6.4 L4.35,0 L5.8,-7"],
  Z: [3.6, "M0.1,-7 H3.5 L0,0 H3.6"], N: [3.8, "M0,0 V-7 L3.8,0 V-7"], E: [3.2, "M3.2,-7 H0 V0 H3.2 M0,-3.6 H2.8"],
  a: [3.2, "M0.3,-4.3 A1.6,1.3 0 0 1 3.2,-3.6 V0 M3.2,-2.9 H1.5 A1.45,1.45 0 0 0 1.5,0 C2.5,0 3.2,-0.7 3.2,-1.6"], d: [3.3, "M3.3,-7 V0 M3.3,-1.65 A1.65,1.65 0 0 1 0,-1.65 V-3.35 A1.65,1.65 0 0 1 3.3,-3.35"],
  e: [3.3, "M0,-2.6 H3.3 V-3.35 A1.65,1.65 0 0 0 0,-3.35 V-1.65 A1.6,1.6 0 0 0 3.1,-1"], f: [2.2, "M0.8,0 V-5.7 A1.3,1.3 0 0 1 2.2,-7 M0,-4.9 H2.1"], i: [0.1, "M0,-4.9 V0 M0,-7 V-6.7"], l: [1.1, "M0,-7 V-1.1 A1.1,1.1 0 0 0 1.1,0"],
  n: [3.2, "M0,-4.9 V0 M0,-3.3 A1.6,1.6 0 0 1 3.2,-3.3 V0"], o: [3.3, "M0,-1.65 V-3.35 A1.65,1.65 0 0 1 3.3,-3.35 V-1.65 A1.65,1.65 0 0 1 0,-1.65 Z"], r: [2.1, "M0,-4.9 V0 M0,-3.1 A1.8,1.8 0 0 1 2.1,-4.8"],
  s: [3, "M2.9,-4.1 A1.5,1.1 0 0 0 1.5,-5 C-0.5,-5 -0.4,-2.8 1.5,-2.6 C3.5,-2.4 3.4,0 1.5,0 A1.6,1.2 0 0 1 0,-1"], 3: [3.5, "M0.1,-5.6 A1.65,1.6 0 1 1 1.6,-3.8 A1.85,1.9 0 1 1 0,-1.6"], 0: [3.6, "M0,-1.8 V-5.2 A1.8,1.8 0 0 1 3.6,-5.2 V-1.8 A1.8,1.8 0 0 1 0,-1.8 Z"],
};
/** A line of text around `x`, standing on `y`, with capitals `tall` pixels high. */
function writing(text, x, y, tall, color = "#16160f") {
  const k = tall / 7, gap = 1.75; let at = 0; const out = [];
  for (const c of text) { if (c === " ") { at += 2.6; continue; } const [w, d] = LETTERS[c]; out.push(`<path transform="translate(${at} 0)" d="${d}"/>`); at += w + gap; }
  return `<g transform="translate(${x - ((at - gap) * k) / 2} ${y}) scale(${k})" fill="none" stroke="${color}" stroke-width="1" stroke-linejoin="round" stroke-linecap="butt">${out.join("")}</g>`;
}
const PICTURES = {
  /** Place name sign, sign 310 of the German road traffic regulations. */
  town: () => svg(768, 500, `<rect x="3" y="3" width="762" height="494" rx="34" fill="#f3b60c"/><rect x="16" y="16" width="736" height="468" rx="24" fill="none" stroke="#16160f" stroke-width="13"/>${writing("Oelde", 384, 268, 128)}${writing("Kreis Warendorf", 384, 392, 56)}`),
  /** Start of a 30 km/h zone, sign 274.1. */
  zone: () => svg(512, 512, `<rect x="2" y="2" width="508" height="508" rx="30" fill="#e9ebea"/><rect x="12" y="12" width="488" height="488" rx="22" fill="none" stroke="#c9cdcc" stroke-width="5"/><circle cx="256" cy="206" r="170" fill="#c4161c"/><circle cx="256" cy="206" r="130" fill="#f1f2f1"/>${writing("30", 256, 266, 122)}${writing("ZONE", 256, 474, 66)}`),
  /** The trunk of an old pole: gray and brown, with long cracks. */
  wood: () => { const a = patches(128, 512, 26, 3, 3), b = patches(128, 512, 60, 5, 4), c = patches(128, 512, 5, 6, 5); return pixels(128, 512, (x, y) => [...mixed(mixed([118, 92, 64], [158, 128, 92], a(x, y)), [70, 52, 36], b(x, y) > 0.8 ? 0.6 : 0).map((v) => v * (0.84 + c(x, y) * 0.3)), 255]); },
  /** Concrete with moss, which grows from the top edge down. */
  moss: () => { const a = patches(512, 128, 9, 3, 11), b = patches(512, 128, 40, 12, 12), c = patches(512, 128, 170, 44, 13); return pixels(512, 128, (x, y) => { const green = a(x, y) * 0.75 + b(x, y) * 0.4 - 0.46; return [...mixed(mixed([148, 141, 120], [172, 165, 143], b(x, y)), mixed([96, 104, 44], [132, 138, 66], c(x, y)), green * 3).map((v) => v * (0.88 + c(x, y) * 0.22)), 255]; }); },
  /** Asphalt with fine stones and paler, driven patches. */
  asphalt: () => { const a = patches(512, 512, 5, 5, 21), b = patches(512, 512, 200, 200, 22), c = patches(512, 512, 24, 24, 23); return pixels(512, 512, (x, y) => [...[141, 136, 127].map((v) => v * (0.88 + a(x, y) * 0.12 + b(x, y) * 0.16 + c(x, y) * 0.04)), 255]); },
  /** Dark crushed stone with soil and some grass in it. */
  gravel: () => { const a = patches(512, 512, 7, 7, 31), b = patches(512, 512, 90, 90, 32), c = patches(512, 512, 210, 210, 33), d = patches(512, 512, 12, 12, 34); return pixels(512, 512, (x, y) => [...mixed(mixed([86, 84, 80], [150, 147, 141], b(x, y) * 0.6 + c(x, y) * 0.5), mixed([98, 84, 62], [92, 104, 58], d(x, y)), (a(x, y) - 0.5) * 0.9).map((v) => v * (0.82 + c(x, y) * 0.3)), 255]); },
  /** Thin shoots with small leaves, for a young hedge. */
  shoots: () => { const r = dice(41), out = []; for (let i = 0; i < 34; i++) { const x = 20 + r() * 472, lean = (r() - 0.5) * 130, tall = 300 + r() * 200, at = (t) => [x + lean * t * t, 510 - tall * t]; out.push(`<path d="M${at(0)} Q${x} ${510 - tall * 0.5} ${at(1)}" fill="none" stroke="${r() < 0.5 ? "#7a5d42" : "#8f7354"}" stroke-width="${3 + r() * 2.4}"/>`); for (let k = 0; k < 15; k++) { const [u, v] = at(0.25 + r() * 0.75), a = r() * 360; out.push(`<ellipse cx="${u + (r() - 0.5) * 22}" cy="${v}" rx="${8 + r() * 6}" ry="${4.5 + r() * 2.5}" transform="rotate(${a} ${u} ${v})" fill="${["#6f8440", "#7f9148", "#5f7438", "#8f8a4c"][floor(r() * 4)]}"/>`); } } return svg(512, 512, out.join("")); },
  /** Blades of grass. */
  grass: () => { const r = dice(51), out = []; for (let i = 0; i < 120; i++) { const x = r() * 512, lean = (r() - 0.5) * 120, tall = 90 + r() * 160, w = 5 + r() * 6; out.push(`<path d="M${x - w} 256 Q${x} ${256 - tall * 0.6} ${x + lean} ${256 - tall} Q${x + w * 0.6} ${256 - tall * 0.5} ${x + w} 256 Z" fill="${["#8b9c52", "#9ca962", "#7b8d47", "#aeae76"][floor(r() * 4)]}"/>`); } return svg(512, 256, out.join("")); },
  /** Dark red roof tiles, four by four of them. */
  tiles: () => { const r = dice(61), one = Array.from({ length: 16 }, () => 0.9 + r() * 0.2); return pixels(256, 256, (x, y) => { const u = (x % 64) / 64, v = (y % 64) / 64, wave = 0.78 + 0.34 * sin(PI * min(1, u * 1.35)) - (u > 0.86 ? 0.22 : 0), edge = v > 0.88 ? 0.55 : 1 - v * 0.08; return [...[86, 50, 49].map((c) => c * wave * edge * one[floor(y / 64) * 4 + floor(x / 64)] * 1.12), 255]; }); },
  /** Upright brown boards with dark gaps between them, sixteen to a picture. */
  slats: () => { const r = dice(71), one = Array.from({ length: 16 }, () => 0.86 + r() * 0.28), a = patches(256, 256, 48, 4, 72); return pixels(256, 256, (x, y) => { const u = (x % 16) / 16; return [...(u > 0.72 ? [38, 32, 29] : [112, 92, 78].map((c) => c * one[floor(x / 16)] * (0.86 + a(x, y) * 0.28) * (u > 0.62 ? 0.8 : 1))), 255]; }); },
};
/** Pictures that repeat. Each gets a frame of its own far edges, or its smaller copies would mix in the picture beside it and draw a dark line at every seam. */
const TILED = new Set(["wood", "moss", "asphalt", "gravel", "tiles", "slats"]);
async function framed({ w, h, data }, edge = 32) {
  const b = await sharp(data).ensureAlpha().raw().toBuffer();
  return { ...(await pixels(w + 2 * edge, h + 2 * edge, (x, y) => { const i = (((y - edge + h) % h) * w + ((x - edge + w) % w)) * 4; return [...b.subarray(i, i + 4)]; })), edge };
}
/** Pictures that can be seen through between their shapes. Each gets an empty frame, or the picture beside it on the sheet would draw a thin line along its edge. Its foot and sides are empty too, because just past its top the picture starts again from below. The empty parts keep a trace of its own color, because browsers forget the color of what can't be seen at all. */
const OPEN = new Set(["shoots", "grass"]);
async function cleared({ w, h, data }, color, edge = 32) {
  const b = await sharp(data).ensureAlpha().raw().toBuffer(), empty = [color >> 16, (color >> 8) & 255, color & 255, 10], rim = round(h * 0.05);
  return { ...(await pixels(w + 2 * edge, h + 2 * edge, (x, y) => { const i = ((y - edge) * w + x - edge) * 4; return x < edge + rim || y < edge || x >= w + edge - rim || y >= h + edge - rim || b[i + 3] < 10 ? empty : [...b.subarray(i, i + 4)]; })), edge };
}
/** The color that stands in for a picture from far away. */
const PLAIN = { town: 0xe0ab18, zone: 0xdcdcda, wood: 0x857058, moss: 0x96906c, asphalt: 0x8d887f, gravel: 0x77736a, shoots: 0x78803f, grass: 0x939f5c, tiles: 0x583433, slats: 0x5c4b40 };

/** A model on its own spot. `P` turns a place east and north of the map's center, and a height above the map's zero, into the model's own meters. */
function model(spot) {
  const at = spotted(spot), x0 = (at[1] - CENTER[1]) * KX, y0 = (at[0] - CENTER[0]) * KY, foot = round(10 * smooth([x0 * 2, y0 * 2])) / 10, s = shape(), names = [], drawn = [];
  const P = ([x, y], h) => [x - x0, h - foot, y0 - y];
  const m = {
    at, s, P, names,
    /** A straight bar between two places with heights. */
    bar(color, a, ha, b, hb, w, h = w) { s.bar(color, P(a, ha), P(b, hb), w, h); },
    /** An upright block over an outline. `mat` can be one color, or one each for the sides, the top and the underside. */
    block(mat, ring, h0, h1) {
      const [side, top = side, under] = [mat].flat(), r = ShapeUtils.area(ring.map((p) => new Vector2(...p))) < 0 ? [...ring].reverse() : ring;
      r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad(side, P(p, h0), P(q, h0), P(q, h1), P(p, h1)); });
      for (const t of ShapeUtils.triangulateShape(r.map((p) => new Vector2(...p)), [])) { s.tri(top, ...t.map((i) => P(r[i], h1))); if (under !== null) s.tri(under ?? side, ...[...t].reverse().map((i) => P(r[i], h0))); }
    },
    /** A round post or pole, `r0` thick at its foot and `r1` at its top. With a picture its bark goes around it. */
    pole(mat, a, h0, b, h1, r0, r1 = r0, { n = 10, high = 2 } = {}) {
      const on = (c, r, i) => [c[0] + r * cos((i * 2 * PI) / n), c[1] + r * sin((i * 2 * PI) / n)], steps = PICTURES[mat] ? ceil((h1 - h0) / high) : 1;
      for (let k = 0; k < steps; k++) {
        const [p, q] = [k / steps, (k + 1) / steps], mid = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], up = (t) => h0 + (h1 - h0) * t, r = (t) => r0 + (r1 - r0) * t;
        for (let i = 0; i < n; i++) { const c = [P(on(mid(p), r(p), i), up(p)), P(on(mid(p), r(p), i + 1), up(p)), P(on(mid(q), r(q), i + 1), up(q)), P(on(mid(q), r(q), i), up(q))]; if (PICTURES[mat]) m.picture(mat, c, [[i / n, 1], [(i + 1) / n, 1], [(i + 1) / n, 0], [i / n, 0]]); else s.quad(mat, ...c); }
      }
      for (let i = 1; i + 1 < n; i++) s.tri(PICTURES[mat] ? "dull #8d7a60" : mat, P(on(b, r1, 0), h1), P(on(b, r1, i), h1), P(on(b, r1, i + 1), h1));
    },
    /** A picture on a triangle or a four-sided piece. */
    picture(name, corners, uv, kind = 11) {
      if (!names.includes(name)) names.push(name);
      for (let i = 1; i + 1 < corners.length; i++) { const three = [0, i, i + 1]; drawn.push({ name, kind, c: three.map((k) => corners[k]), uv: repeated(three.map((k) => uv[k])) }); }
    },
    /** An upright card with a picture on it that can be seen through between its shapes. */
    card(name, a, b, h0a, h0b, tall, u0 = 0, u1 = 1) { m.picture(name, [P(a, h0a), P(b, h0b), P(b, h0b + tall), P(a, h0a + tall)], [[u0, 1], [u1, 1], [u1, 0], [u0, 0]]); },
    /** A covering on the ground, cut where the ground itself bends, so it follows every slope and no corner of it stands out. `size` is how many meters one picture covers. It lies lower than the 3 cm at which the viewer draws a street around people who walk, or it would come through there. */
    sheet(name, ring, size) {
      // A corner this close to a line lies on it and stays on both sides, or every second piece would lose a corner.
      const LINE = 1e-7, areaOf = (r) => abs(ShapeUtils.area(r.map((p) => new Vector2(...p))));
      let laid = 0;
      const cell = (2 * hills.half) / (hills.across - 1) / (hills.fine?.across ?? 1), u = (p) => (p[0] + hills.half) / cell, v = (p) => (hills.half - p[1]) / cell;
      const cut = (list, f) => list.flatMap((p, i) => { const q = list[(i + 1) % list.length], a = f(p), b = f(q), t = a / (a - b); return [...(a > -LINE ? [p] : []), ...((a > LINE && b < -LINE) || (a < -LINE && b > LINE) ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])]; });
      for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), []).map((t) => t.map((i) => ring[i]))) for (let i = floor(min(...t.map(u))); i < max(...t.map(u)); i++) for (let j = floor(min(...t.map(v))); j < max(...t.map(v)); j++) for (const side of [1, -1]) {
        let c = ShapeUtils.area(t.map((p) => new Vector2(...p))) < 0 ? [...t].reverse() : t;
        for (const f of [(p) => u(p) - i, (p) => i + 1 - u(p), (p) => v(p) - j, (p) => j + 1 - v(p), (p) => side * (1 - (u(p) - i) - (v(p) - j))]) c = c.length ? cut(c, f) : c;
        if (c.length < 3 || areaOf(c) < 1e-4) continue;
        laid += areaOf(c);
        m.picture(name, c.map((p) => P(p, ground(...p) + 0.02)), c.map(([x, y]) => [x / size, -y / size]));
      }
      if (abs(laid - areaOf(ring)) > 0.1) throw new Error(`The ${name} has holes: ${laid.toFixed(1)} of ${areaOf(ring).toFixed(1)} square meters are covered.`);
    },
    soup() {
      const out = soup(), add = (c, uv, color, kind, more) => {
        const u = c[1].map((v, j) => v - c[0][j]), w = c[2].map((v, j) => v - c[0][j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n);
        if (l < 1e-7) return;
        c.forEach((p, k) => { out.position.push(...p); out.normal.push(...n.map((v) => v / l)); out.uv.push(...uv[k]); out.color.push(color); });
        out.kind.push(kind); out.under.push(more?.under ?? min(kind, 7)); out.picture.push(more?.picture ?? 0); out.flat.push(more?.flat ?? 0);
      };
      for (const [name, list] of s.sets) { const [what, hex] = name.split(" "), kind = surfaceOf({ name: what }), color = parseInt(hex.slice(1), 16); for (let i = 0; i < list.length; i += 9) add([0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), [[0, 0], [0, 0], [0, 0]], color, kind); }
      for (const { name, kind, c, uv } of drawn) add(c, uv, 0xffffff, kind, { picture: names.indexOf(name), flat: PLAIN[name], under: 7 });
      return out;
    },
  };
  return m;
}
/** Draws a model and puts it on the map. `draw(m, true)` draws the light shape for the view from far away. */
async function putOnMap(id, { spot, draw, ...about }) {
  const near = model(spot), far = model(spot);
  draw(near, false); draw(far, true);
  const full = near.soup(), { corners, faces } = await lightShape(far.soup()), scene = read("scene.json"), place = read("place.json"), outlines = outlinesOf(scene);
  if (!outlines.has(about.building)) outlines.set(about.building, []);
  const made = { id, name: about.name, building: about.building, by: "LordV1st", at: near.at, source: SOURCE, license: "ODbL-1.0", ...(about.open && { hollow: true }), near: true, ...(about.open && { open: true }), ...(about.deck && { deck: about.deck }), notes: about.notes, corners, faces };
  const bad = checkModel(made, `${id}.json`, { center: place.center, reach: scene.reach, outlines });
  if (bad.length) throw new Error(bad.join("\n"));
  const pictures = await Promise.all(near.names.map(async (n) => (TILED.has(n) ? framed(await PICTURES[n]()) : OPEN.has(n) ? cleared(await PICTURES[n](), PLAIN[n]) : PICTURES[n]()))), { sheet, spots } = await sheetOf(pictures), wide = max(...pictures.map((p) => p.x + p.w), pictures.length > 1 ? 2048 : 1), high = max(...pictures.map((p) => p.y + p.h));
  const packed = await packNear(full, { sheet, thin: true, spots: spots.map((s, i) => { const { x, y, w, h, edge } = pictures[i]; return edge ? [(x + edge) / wide, (y + edge) / high, (w - 2 * edge) / wide, (h - 2 * edge) / high] : s; }) });
  for (const f of ["models", "near"]) mkdirSync(`${folder}${f}`, { recursive: true });
  writeFileSync(`${folder}near/${id}.bin`, packed.full); writeFileSync(`${folder}near/${id}-small.bin`, packed.small);
  saveModel(folder, made);
  writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, made, place.center, hills)));
  console.log(`${about.name}: ${full.kind.length} triangles drawn, ${packed.faces} kept, ${round(packed.full.length / 1024)} KB, on a phone ${packed.smallFaces} and ${round(packed.small.length / 1024)} KB, from far away ${faces.reduce((n, f) => n + (f.length - 2) / 3, 0)}`);
}
const SOURCE = "https://www.openstreetmap.org/copyright";

/* 1. The bridge. Its two railings stand on concrete kerbs. */
const SOUTH = [[1319.9, -132.6], [1326.7, -137.07]], NORTH = [[1332.3, -132.93], [1325.5, -128.6]];
const KERB = 0.32, KERB_UP = 0.27, TOP = 1.26, PAST = 0.25;
const ZINC = "metal #a9afae", ZINC_DARK = "metal #969d9d";
/** One side, seen with the road on its left: the kerb, the railing and the leaves that gather along it. */
function side(m, [a, b], far, r) {
  const { l, t } = toward(a, b), out = [t[1], -t[0]], at = (u, d = 0) => [a[0] + t[0] * u + out[0] * d, a[1] + t[1] * u + out[1] * d], road = (ground(...a) + ground(...b)) / 2 + 0.05;
  const kerb = (u0, u1) => [at(u0, -KERB / 2), at(u1, -KERB / 2), at(u1, KERB / 2), at(u0, KERB / 2)], [h0, h1] = [road - 0.75, road + KERB_UP];
  if (far) m.block("dull #96906c", kerb(-PAST, l + PAST), h0, h1);
  else {
    const n = 5, w = (l + 2 * PAST) / n;
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [-PAST + i * w, -PAST + (i + 1) * w], f = 0.45;
      for (const d of [-KERB / 2, KERB / 2]) { const [p, q] = d > 0 ? [u0, u1] : [u1, u0]; m.picture("moss", [m.P(at(p, d), h0), m.P(at(q, d), h0), m.P(at(q, d), h1), m.P(at(p, d), h1)], [[p / 3.6 + d, 1.02 * f + 0.4], [q / 3.6 + d, 1.02 * f + 0.4], [q / 3.6 + d, 0], [p / 3.6 + d, 0]].map(([e, v]) => [e + 1, v])); }
      m.picture("moss", [m.P(at(u0, KERB / 2), h1), m.P(at(u1, KERB / 2), h1), m.P(at(u1, -KERB / 2), h1), m.P(at(u0, -KERB / 2), h1)], [[u0 / 3.6 + 1.3, 0.05], [u1 / 3.6 + 1.3, 0.05], [u1 / 3.6 + 1.3, 0.55], [u0 / 3.6 + 1.3, 0.55]]);
    }
    for (const [u, k] of [[-PAST, 1], [l + PAST, -1]]) m.picture("moss", [m.P(at(u, (-k * KERB) / 2), h0), m.P(at(u, (k * KERB) / 2), h0), m.P(at(u, (k * KERB) / 2), h1), m.P(at(u, (-k * KERB) / 2), h1)].reverse(), [[0.62, 0.8], [0.75, 0.8], [0.75, 0], [0.62, 0]].reverse());
  }
  const low = h1 + 0.06, high = road + TOP, flat = (mat, u0, u1, d0, d1, y0, y1) => m.block(mat, [at(u0, d0), at(u1, d0), at(u1, d1), at(u0, d1)], y0, y1);
  // The handrail stands out over the end posts, with a lower lip on both edges.
  flat(ZINC, -0.07, l + 0.07, -0.055, 0.055, high - 0.02, high);
  if (!far) for (const d of [-0.055, 0.047]) flat(ZINC_DARK, -0.07, l + 0.07, d, d + 0.008, high - 0.055, high - 0.02);
  flat(ZINC_DARK, 0, l, -0.03, 0.03, low, low + (far ? 0.06 : 0.014));
  if (!far) flat(ZINC_DARK, 0, l, -0.02, 0.02, high - 0.05, high - 0.036);
  // Two halves meet in the middle, each with its own post.
  const half = l / 2;
  for (const [u, w] of [[0, 0.08], [half - 0.07, 0.04], [half + 0.03, 0.04], [l - 0.08, 0.08]]) flat(ZINC, u, u + w, -0.035, 0.035, low - 0.01, high - 0.02);
  if (far) { for (let i = 1; i < 16; i++) if (i !== 8) flat(ZINC_DARK, (i * l) / 16 - 0.05, (i * l) / 16 + 0.05, -0.05, 0.05, low, high - 0.02); return; }
  for (const from of [0.06, half + 0.09]) { const long = half - 0.15, n = round(long / 0.128); for (let i = 1; i < n; i++) { const u = from + (i * long) / n; flat(ZINC, u - 0.006, u + 0.006, -0.015, 0.015, low + 0.014, high - 0.036); } }
  for (let i = 0; i < 6; i++) { const u = 0.12 + (i * (l - 0.24)) / 5; flat(ZINC_DARK, u - 0.05, u + 0.05, -0.035, 0.035, h1, low); flat(ZINC_DARK, u - 0.08, u + 0.08, -0.06, 0.06, h1, h1 + 0.01); }
  const leaf = ["dull #5f4a38", "dull #75604a", "dull #8a785f", "dull #4d4033"];
  for (let i = 0; i < 130; i++) { const u = -0.4 + r() * (l + 0.9), d = -KERB / 2 - 0.02 - r() * r() * 0.55, p = at(u, d), a0 = r() * 2 * PI, s = 0.03 + r() * 0.035, c = [0, 1.9, PI, 4.6].map((e, k) => [p[0] + cos(a0 + e) * s * (k % 2 ? 0.55 : 1), p[1] + sin(a0 + e) * s * (k % 2 ? 0.55 : 1)]), up = road + 0.012 + r() * 0.03; m.s.quad(leaf[floor(r() * 4)], ...c.map((q, k) => m.P(q, up + (k % 2 ? 0 : r() * 0.03)))); }
}
const tuft = (m, p, wide, tall, r) => { const a = r() * PI; for (const e of [0, PI / 2]) { const [dx, dy] = [(cos(a + e) * wide) / 2, (sin(a + e) * wide) / 2], [q, s] = [[p[0] - dx, p[1] - dy], [p[0] + dx, p[1] + dy]]; m.card("grass", q, s, ground(...q) - 0.03, ground(...s) - 0.03, tall); } };
const bridge = {
  spot: [1326.1, -132.8], building: "w569912304", name: "Brücke am Weitkampweg", open: true,
  deck: { ends: [[1321.7, -129.9], [1330.5, -135.7]].map(spotted), width: 7 },
  notes: "Measured in the state's 10 cm aerial photo of March 2026 and in two photos by LordV1st from December 2026: 8 m long railings, 6.5 m apart, 1.26 m high over the road, on mossy concrete kerbs. The thickness of the bars, the plates under them and the edge of the slab under the kerbs are estimates. A red and white barrier that hung on the railing is left out.",
  draw(m, far) {
    const r = dice(7);
    side(m, SOUTH, far, r); side(m, NORTH, far, r);
    if (far) return;
    // The asphalt widens from the street to the kerbs.
    m.sheet("asphalt", [[1310, -121.75], [1318, -125.95], [1322.8, -128.2], [1325.35, -128.7], [1332.25, -133.05], [1333.4, -134.4], [1336.8, -137.1], [1341, -140.5], [1338, -142.7], [1333.4, -139.9], [1329.6, -137.9], [1326.7, -137], [1319.9, -132.55], [1318.4, -131.1], [1316.4, -129.7], [1312.4, -127.3], [1308, -125]], 4);
    const along = (line, n, wide, tall, off) => { const l = longOf(line); for (let i = 0; i < n; i++) { const { p, t } = onLine(line, r() * l), d = (r() - 0.5) * off; tuft(m, [p[0] - t[1] * d, p[1] + t[0] * d], wide * (0.7 + r() * 0.6), tall * (0.6 + r() * 0.7), r); } };
    along([[1311.5, -128.6], [1315.5, -130.9], [1319, -133]], 44, 0.5, 0.16, 2);
    along([[1328, -138.4], [1332, -140.4]], 26, 0.5, 0.17, 1.4); along([[1333.6, -133.2], [1338, -136.6]], 26, 0.5, 0.18, 1.2); along([[1319, -125.2], [1324.4, -127.7]], 22, 0.5, 0.18, 1);
  },
};

/* 2. The signs, the telephone poles, the young hedge and its strip of gravel. */
const POLES = [[1293.1, -110.1, 6.3], [1326.9, -127.75, 6.1, 0.3], [1355.2, -146.9, 6.2], [1393.2, -175.7, 6.4]], HEDGE = [[1307.5, -128.2], [1296.4, -122.9], [1286.4, -118], [1274, -111.7], [1263, -105.9], [1252, -100.3]];
/** A sign: a plate with a picture on a post. `facing` is the direction people read it from, and `lean` turns it in its own plane, in degrees. */
function plate(m, name, p, facing, w, h, mid, lean = 0) {
  const l = hypot(...facing), f = facing.map((v) => v / l), t = [-f[1], f[0]], c = cos((lean * PI) / 180), d = sin((lean * PI) / 180), up = ground(...p) + mid, on = (u, v, out) => { const e = u * c - v * d, y = u * d + v * c; return m.P([p[0] + t[0] * e + f[0] * out, p[1] + t[1] * e + f[1] * out], up + y); }, ring = (g, out) => [[-w / 2 + g, -h / 2 + g], [w / 2 - g, -h / 2 + g], [w / 2 - g, h / 2 - g], [-w / 2 + g, h / 2 - g]].map(([u, v]) => on(u, v, out));
  m.picture(name, ring(0, 0.075), [[0, 1], [1, 1], [1, 0], [0, 0]]);
  const back = ring(0.012, 0.07), rear = ring(0.012, 0.055);
  m.s.quad("metal #9da3a3", rear[1], rear[0], rear[3], rear[2]);
  back.forEach((q, i) => { const n = (i + 1) % 4; m.s.quad("metal #8d9494", rear[i], rear[n], back[n], q); });
}
const signs = {
  spot: [1304.9, -116.1], building: "n5479992766", name: "Ortsschild Oelde", open: true,
  notes: "Measured in two photos by LordV1st from December 2026, and against shadows in the state's aerial photo of March 2026: the town sign, the sign of the 30 km/h zone, four wooden telephone poles with their wire, a bush, a young hedge between stakes and a strip of gravel. The words are those of the signs, in letters drawn for this map. The backs of the signs, the two poles beyond the bridge and the leaves are estimates. Cars, people and a sculpture farther along the street are left out.",
  draw(m, far) {
    const r = dice(9), g = (p) => ground(...p), town = [1304.9, -116.1], zone = [1275.4, -100.8];
    // Poles, each a little thinner at its top, and the wire that sags between them.
    const tops = POLES.map(([x, y, tall, lean = 0]) => { const a = [x, y], b = [x + lean * 0.55, y + lean * 0.8]; if (far) m.block("dull #857058", [[x - 0.1, y - 0.1], [x + 0.1, y - 0.1], [x + 0.1, y + 0.1], [x - 0.1, y + 0.1]], g(a) - 0.3, g(a) + tall); else { m.pole("wood", a, g(a) - 1.6, b, g(a) + tall, 0.115, 0.085); m.pole("dull #4a4541", b, g(a) + tall, b, g(a) + tall + 0.05, 0.06, 0.04, { n: 8 }); m.pole("paint #d9d6cb", [b[0] + 0.1, b[1] - 0.06], g(a) + tall - 0.22, [b[0] + 0.1, b[1] - 0.06], g(a) + tall - 0.1, 0.03, 0.03, { n: 6 }); } return [[b[0] + 0.1, b[1] - 0.06], g(a) + tall - 0.14]; });
    if (!far) for (let i = 1; i < tops.length; i++) { const [[a, ha], [b, hb]] = [tops[i - 1], tops[i]], n = 14, at = (k) => { const t = k / n; return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ha + (hb - ha) * t - 0.75 * 4 * t * (1 - t)]; }; for (let k = 0; k < n; k++) m.bar("dull #2e2e2e", ...at(k), ...at(k + 1), 0.016); }
    // The town sign on its post, and the back of a small sign under it.
    const post = (p, tall, w = 0.038) => (far ? m.block("dull #9da3a3", [[p[0] - 0.05, p[1] - 0.05], [p[0] + 0.05, p[1] - 0.05], [p[0] + 0.05, p[1] + 0.05], [p[0] - 0.05, p[1] + 0.05]], g(p) - 0.3, g(p) + tall) : m.pole("metal #9da3a3", p, g(p) - 0.4, p, g(p) + tall, w, w, { n: 12 }));
    post(town, 2.92); post(zone, 3.18);
    if (far) for (const [p, w, h, mid, mat] of [[town, 1, 0.65, 2.57, "dull #e0ab18"], [zone, 0.84, 0.84, 2.78, "dull #dcdcda"]]) m.block(mat, [[p[0] - w * 0.24, p[1] - w * 0.44], [p[0] + w * 0.24, p[1] + w * 0.44], [p[0] + w * 0.24 - 0.1, p[1] + w * 0.44 + 0.05], [p[0] - w * 0.24 - 0.1, p[1] - w * 0.44 + 0.05]], g(p) + mid - h / 2, g(p) + mid + h / 2);
    else {
      plate(m, "town", town, [0.86, -0.51], 1, 0.65, 2.57); plate(m, "zone", zone, [0.87, -0.49], 0.84, 0.84, 2.78, 2.5);
      const t = [0.51, 0.86], back = (u0, u1, h0, h1) => m.block("metal #a3a8a7", [[u0, -0.05], [u1, -0.05], [u1, -0.065], [u0, -0.065]].map(([u, d]) => [town[0] + t[0] * u + 0.86 * d, town[1] + t[1] * u - 0.51 * d]), g(town) + h0, g(town) + h1);
      back(-0.16, 0.17, 1.72, 2.2);
      // Clamps hold the plates to their posts.
      for (const [p, hs] of [[town, [2.36, 2.78]], [zone, [2.5, 3.06]]]) for (const h of hs) m.pole("metal #838a8a", p, g(p) + h, p, g(p) + h + 0.03, 0.052, 0.052, { n: 10 });
      // A thin post with a white box beside the first pole.
      const box = [1293.35, -109.9]; m.pole("metal #b9bdbb", box, g(box) - 0.2, box, g(box) + 1.58, 0.022, 0.022, { n: 8 }); m.block("paint #e8e9e6", [[box[0] - 0.05, box[1] - 0.09], [box[0] + 0.05, box[1] - 0.09], [box[0] + 0.05, box[1] + 0.09], [box[0] - 0.05, box[1] + 0.09]], g(box) + 1.56, g(box) + 1.8);
    }
    // A bush with many stems beside the second sign.
    const bush = [1286, -105];
    for (let i = 0; i < (far ? 9 : 90); i++) {
      const a = r() * 2 * PI, out = 0.35 + r() * 1.05, tall = 2 + r() * 1.5, a0 = [bush[0] + cos(a) * 0.3 * r(), bush[1] + sin(a) * 0.3 * r()], a1 = [a0[0] + cos(a) * out * 0.35, a0[1] + sin(a) * out * 0.35], a2 = [a0[0] + cos(a) * out, a0[1] + sin(a) * out], mat = ["dull #6d4a38", "dull #7c5741", "dull #5d4032"][i % 3], w = far ? 0.16 : 0.03, h = g(bush);
      m.bar(mat, a0, h - 0.1, a1, h + tall * 0.55, w); m.bar(mat, a1, h + tall * 0.55, a2, h + tall, w * 0.7);
      if (!far && i % 3 === 0) { const e = r() * PI, d = [cos(e) * 0.6, sin(e) * 0.6], c = [(a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2]; m.card("shoots", [c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], h + tall * 0.35, h + tall * 0.35, tall * 0.68, 0.1, 0.9); }
    }
    // The hedge: pairs of stakes about 2 m apart, and thin shoots between them.
    const long = longOf(HEDGE), at = (u, d) => { const { p, t } = onLine(HEDGE, u); return [p[0] - t[1] * d, p[1] + t[0] * d]; };
    for (let i = 0; i * 2.1 < long; i++) for (const d of [-0.18, 0.2]) {
      const u = max(0, i * 2.1 + (r() - 0.5) * 0.3 + (d > 0 ? 0.35 : 0)), p = at(u, d), tall = 0.82 + r() * 0.16, white = d > 0 && (i === 6 || i === 19);
      if (far) m.block("dull #a08a66", [[p[0] - 0.05, p[1] - 0.05], [p[0] + 0.05, p[1] - 0.05], [p[0] + 0.05, p[1] + 0.05], [p[0] - 0.05, p[1] + 0.05]], g(p) - 0.2, g(p) + tall);
      else if (white) m.block("paint #dfe1dc", [at(u - 0.05, d - 0.02), at(u + 0.05, d - 0.02), at(u + 0.05, d + 0.02), at(u - 0.05, d + 0.02)], g(p) - 0.2, g(p) + tall);
      else m.pole("wood", p, g(p) - 0.2, [p[0] + (r() - 0.5) * 0.05, p[1] + (r() - 0.5) * 0.05], g(p) + tall, 0.034, 0.03, { n: 7 });
    }
    if (far) return;
    for (const d of [-0.12, 0.12]) for (let u = 0; u < long - 0.6; u += 0.85) { const [a, b] = [at(u + r() * 0.1, d + (r() - 0.5) * 0.16), at(u + 0.95, d + (r() - 0.5) * 0.16)], flip = r() < 0.5; m.card("shoots", a, b, g(a) - 0.04, g(b) - 0.04, 0.95 + r() * 0.3, flip ? 1 : 0, flip ? 0 : 1); }
    for (let u = 0.4; u < long; u += 1.3) { const [a, b] = [at(u, -0.4), at(u + 0.1, 0.4)]; m.card("shoots", a, b, g(a) - 0.04, g(b) - 0.04, 0.9 + r() * 0.25); }
    for (let i = 0; i < 120; i++) tuft(m, at(r() * long, -0.55 + r() * 0.95), 0.4 + r() * 0.3, 0.1 + r() * 0.12, r);
    for (const p of [town, zone, [1293.1, -110.1], bush]) for (let i = 0; i < 9; i++) tuft(m, [p[0] + (r() - 0.5) * 0.7, p[1] + (r() - 0.5) * 0.7], 0.4, 0.14 + r() * 0.12, r);
    m.sheet("gravel", [[1312.4, -127.4], [1308, -124.9], [1303, -122.2], [1297, -119.3], [1291, -116], [1283, -112.2], [1275, -108.1], [1267, -103.9], [1262, -101.2], [1252, -96.2], [1251.6, -99.4], [1263, -105.1], [1274, -110.9], [1286.4, -117.2], [1296.4, -122.1], [1303, -125.4], [1308.6, -127.7]], 4);
  },
};

/* 3. The long, low building behind the bridge. */
const LONG = [[1229.4, -108.4], [1287.6, -130.5], [1283.4, -142.1], [1254, -130.3], [1255.8, -125], [1249.8, -122.6], [1248, -128], [1224.8, -118.7]];
/** An outline moved inward. */
const inset = (ring, d) => ring.map((p, i) => { const a = toward(ring.at(i - 1), p).t, b = toward(p, ring[(i + 1) % ring.length]).t, k = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] + ((a[1] + b[1]) * -d * TURN) / k, p[1] + ((a[0] + b[0]) * d * TURN) / k]; });
const TURN = -1;
/** A wall from `a` to `b`, seen from outside with `a` on the left. u runs along it and d stands out. */
function face(m, a, b) { const { l, t } = toward(a, b), at = (u, d = 0) => [a[0] + t[0] * u + t[1] * d, a[1] + t[1] * u - t[0] * d]; return { l, at, box: (mat, u0, u1, h0, h1, d0, d1) => m.block(mat, [at(u0, d0), at(u1, d0), at(u1, d1), at(u0, d1)], h0, h1), pane: (mat, u0, u1, h0, h1, d = 0) => m.s.quad(mat, m.P(at(u0, d), h0), m.P(at(u1, d), h0), m.P(at(u1, d), h1), m.P(at(u0, d), h1)), picture: (name, u0, u1, h0, h1, wide, tall, d = 0) => m.picture(name, [m.P(at(u0, d), h0), m.P(at(u1, d), h0), m.P(at(u1, d), h1), m.P(at(u0, d), h1)], [[u0 / wide, (h1 - h0) / tall], [u1 / wide, (h1 - h0) / tall], [u1 / wide, 0], [u0 / wide, 0]]) }; }
const long = {
  spot: [1257, -122], building: "w749434334", name: "Flachbau am Weitkampweg",
  notes: "Outline from OpenStreetMap and the state's aerial photo of March 2026. The height of 3.3 m, the pale edge of the roof, the brown boards, the low concrete base and the white walls and dark windows of the front are read from a photo by LordV1st, partly between trees. The back and the far end of the front are estimates.",
  draw(m, far) {
    const g = min(...LONG.map((p) => ground(...p))) - 0.05, foot = max(...LONG.map((p) => ground(...p))), roof = foot + 3.3, under = roof - 0.3, base = foot + 0.3, walls = inset(LONG, 0.4);
    const EDGE = "paint #d3d8d9", SOFFIT = "dull #4c443e", TOPPING = "dull #b7a998", WHITE = "stone #e6e6e1", BASE = "stone #aaa69c", GLASS = "glass #20282d", FRAME = "paint #3c3f41", GRAY = "stone #8f8f8a";
    m.block([EDGE, EDGE, SOFFIT], LONG, under, roof); m.block(TOPPING, inset(LONG, 0.18), roof, roof + 0.02);
    m.block(BASE, inset(LONG, 0.34), g - 0.3, base);
    if (far) { m.block("dull #5c4b40", walls, base, under); return; }
    /** What each wall shows: from, to, and b boards, w a white wall, g windows or c concrete. */
    const show = (i, list) => {
      const f = face(m, walls[(i + 1) % walls.length], walls[i]);
      for (const [from, to, what] of list) {
        const u0 = max(0, from), u1 = min(f.l, to); if (u1 - u0 < 0.05) continue;
        if (what === "w" || what === "c") f.box(what === "w" ? WHITE : GRAY, u0, u1, base - 0.3, under, -0.1, 0.1);
        else if (what === "b") f.picture("slats", u0, u1, base, under, 1.6, 2.7);
        else { f.pane(GLASS, u0, u1, base, under, -0.08); const n = max(1, round((u1 - u0) / 1.6)); for (let k = 0; k <= n; k++) { const u = u0 + ((u1 - u0 - 0.07) * k) / n; f.box(FRAME, u, u + 0.07, base, under, -0.12, 0.02); } f.box(FRAME, u0, u1, base, base + 0.07, -0.12, 0.02); f.box(FRAME, u0, u1, under - 0.08, under, -0.12, 0.02); }
      }
    };
    // Walls are named by the corner they start at, going around from the front. Each is seen from outside, from its right end to its left.
    show(0, [[0, 3, "g"], [3, 10.7, "w"], [10.7, 18.3, "b"], [18.3, 24.8, "g"], [24.8, 28, "c"], [28, 31, "b"], [31, 37, "w"], [37, 45, "b"], [45, 49, "g"], [49, 70, "b"]]);
    show(1, [[0, 10.6, "b"], [10.6, 13, "g"]]);
    show(2, [[0, 4, "b"], [4, 13, "g"], [13, 17, "w"], [17, 26, "g"], [26, 40, "b"]]);
    show(3, [[0, 8, "g"]]); show(4, [[0, 8, "g"]]); show(5, [[0, 8, "g"]]);
    show(6, [[0, 3, "b"], [3, 13, "g"], [13, 16, "w"], [16, 30, "b"]]); show(7, [[0, 14, "b"]]);
    // Two small chimneys and a skylight, as in the aerial photo.
    for (const [x, y, w, tall] of [[1276.6, -129.7, 0.45, 0.9], [1253.2, -121.8, 0.5, 0.35]]) { m.block("metal #c9cdcc", [[x - w, y - w], [x + w, y - w], [x + w, y + w], [x - w, y + w]].map(([a, b]) => [x + (a - x) * 0.6, y + (b - y) * 0.6]), roof, roof + tall); }
  },
};

/* 4. The house with the dark red roof. Its grid runs from the north end of the ridge: u south along it, n to the southeast. */
const RIDGE = [1251.1, -58.4], U = [-0.461, -0.887], N = [0.887, -0.461];
const red = {
  spot: [1249, -63.5], building: "w348362674", name: "Haus mit dunkelrotem Dach",
  notes: "Outline from OpenStreetMap. The ridge height follows the state's 3D model (LoD2), and the roof edges, the two gables across the ridge and the chimney follow its aerial photo of March 2026. The side toward the meadow, with its bay, windows, bricks and tiles, is read from a photo by LordV1st. The lower floor behind the hedge and the side toward the street are estimates.",
  draw(m, far) {
    const Q = (u, n) => [RIDGE[0] + U[0] * u + N[0] * n, RIDGE[1] + U[1] * u + N[1] * n], g = ground(1249, -63.5), P = (u, n, h) => m.P(Q(u, n), g + h), TOP_H = 8.62, pitch = 0.985, on = (n) => TOP_H - abs(n) * pitch, [NORTH_U, SOUTH_U, MEADOW, STREET] = [-0.75, 11.9, 5.7, -4.75];
    const BRICK = "brick #b17a5e", PALE = "paint #cbb79c", RIM = "paint #4b2b2b", WHITE = "paint #eeeeea", GLASS = "glass #27323a", GUTTER = "metal #9aa0a0";
    /** A flat piece of roof with tiles above and boards below. Corners go around as seen from above, and the first two lie on its lower edge. */
    const slope = (c) => {
      const [a, b] = [P(...c[0]), P(...c[1])], l = hypot(...b.map((v, i) => v - a[i])), t = b.map((v, i) => (v - a[i]) / l), pts = c.map((p) => P(...p)), uv = pts.map((p) => { const d = p.map((v, i) => v - a[i]), e = d[0] * t[0] + d[1] * t[1] + d[2] * t[2]; return [e / 1.2 + 20, -hypot(...d.map((v, i) => v - t[i] * e)) / 1.4 + 20]; });
      if (far) for (let i = 1; i + 1 < pts.length; i++) m.s.tri("dull #583433", pts[0], pts[i], pts[i + 1]); else m.picture("tiles", pts, uv);
      const low = pts.map(([x, y, z]) => [x, y - 0.16, z]); for (let i = 1; i + 1 < low.length; i++) m.s.tri(PALE, low[0], low[i + 1], low[i]);
      pts.forEach((p, i) => { const j = (i + 1) % pts.length; m.s.quad(RIM, low[i], low[j], pts[j], p); });
    };
    slope([[SOUTH_U, MEADOW, on(MEADOW)], [NORTH_U, MEADOW, on(MEADOW)], [NORTH_U, 0, TOP_H], [SOUTH_U, 0, TOP_H]]); slope([[NORTH_U, STREET, on(STREET)], [SOUTH_U, STREET, on(STREET)], [SOUTH_U, 0, TOP_H], [NORTH_U, 0, TOP_H]]);
    if (!far) for (const n of [MEADOW + 0.06, STREET - 0.06]) m.block(GUTTER, [Q(NORTH_U, n - 0.07), Q(SOUTH_U, n - 0.07), Q(SOUTH_U, n + 0.07), Q(NORTH_U, n + 0.07)], g + on(n) - 0.12, g + on(n));
    m.block(RIM, [Q(NORTH_U, -0.09), Q(SOUTH_U, -0.09), Q(SOUTH_U, 0.09), Q(NORTH_U, 0.09)], g + TOP_H - 0.06, g + TOP_H + 0.05);
    // The brick walls, a little inside the edge of the roof, with a pointed end on each side.
    const [u0, u1, n0] = [0, 11.2, 4.05], s0 = on(n0) - 0.18;
    m.block(BRICK, [Q(u0, -n0), Q(u1, -n0), Q(u1, n0), Q(u0, n0)], g - 0.3, g + s0);
    m.s.tri(BRICK, P(u1, -n0, s0), P(u1, n0, s0), P(u1, 0, TOP_H - 0.18)); m.s.tri(BRICK, P(u0, n0, s0), P(u0, -n0, s0), P(u0, 0, TOP_H - 0.18));
    // The gable across the ridge toward the street.
    const mid = 5.85, half = 2.9, up = 7.4, side2 = 3.95, out = -5.7;
    slope([[mid - half, out, side2], [mid - half, -4.6, side2], [mid, -1.1, up], [mid, out, up]]); slope([[mid + half, -4.6, side2], [mid + half, out, side2], [mid, out, up], [mid, -1.1, up]]);
    m.block(BRICK, [Q(mid - half + 0.4, -5.3), Q(mid + half - 0.4, -5.3), Q(mid + half - 0.4, -3), Q(mid - half + 0.4, -3)], g - 0.3, g + side2 + 0.2);
    m.s.tri(BRICK, P(mid - half + 0.4, -5.3, side2 + 0.2), P(mid + half - 0.4, -5.3, side2 + 0.2), P(mid, -5.3, up - 0.25));
    // The bay toward the meadow, with a roof of its own that ends in a point.
    const plan = [[8, 2.6], [7.85, 3.97], [7.82, 5.72], [6.63, 7], [4.95, 6.98], [3.7, 5.85], [3.45, 2.6]], eave = 5.55, apex = [5.8, 4.3, 8.2], wide = plan.map(([u, n]) => [5.75 + (u - 5.75) * 1.13, n + (n > 3 ? 0.28 : 0)]);
    m.block(BRICK, plan.map((p) => Q(...p)), g - 0.3, g + eave - 0.05);
    wide.forEach((p, i) => { const q = wide[(i + 1) % wide.length]; slope([[...p, eave], [...q, eave], apex]); });
    if (!far) m.block(WHITE, wide.map((p) => Q(...p)), g + eave - 0.22, g + eave - 0.1);
    const pane = (a, b, h0, h1, share = 0.62, d = 0.02) => {
      const f = face(m, Q(...a), Q(...b)), w = f.l * share, x0 = (f.l - w) / 2, x1 = x0 + w; if (far) return f.pane(GLASS, x0, x1, g + h0, g + h1, d + 0.03);
      f.pane(GLASS, x0, x1, g + h0, g + h1, d); for (const [a0, a1, b0, b1] of [[x0, x1, h0, h0 + 0.09], [x0, x1, h1 - 0.09, h1], [x0, x0 + 0.09, h0, h1], [x1 - 0.09, x1, h0, h1], [x0, x1, h0 + 0.5, h0 + 0.57]]) f.box(WHITE, a0, a1, g + b0, g + b1, 0, d + 0.05);
    };
    for (let i = 1; i < 5; i++) { pane(plan[i], plan[i + 1], 3.35, 5.05); pane(plan[i], plan[i + 1], 0.85, 2.35); }
    // Windows in the walls and in the roof, and the chimney.
    pane([u1, -0.2], [u1, 1.2], 3.4, 5.4, 0.6); pane([u1, -3.2], [u1, -1.4], 0.9, 2.3, 0.8); pane([u1, 1.4], [u1, 3.4], 0.2, 2.35, 0.8); pane([u0, 2.6], [u0, 0.8], 3.5, 4.9, 0.8); pane([u0, -0.8], [u0, -2.6], 3.5, 4.9, 0.8);
    pane([u1, n0], [8.3, n0], 0.2, 2.35, 0.75); pane([3, n0], [u0, n0], 0.9, 2.35, 0.75);
    pane([mid - 1.4, -5.3], [mid + 1.4, -5.3], 3.8, 5.2, 0.8); pane([mid - 2.4, -5.3], [mid - 1, -5.3], 0, 2.15, 0.8); pane([mid + 0.4, -5.3], [mid + 2.4, -5.3], 0.9, 2.3, 0.8);
    if (!far) for (const [u, wall] of [[8.9, 1], [2.3, 1], [2, -1]]) { const at = (a, n, d) => P(u + a, wall * n, on(n) + d), ring = (e, d) => { const c = [at(-0.42 - e, 4.25 + e * 0.7, d), at(0.42 + e, 4.25 + e * 0.7, d), at(0.42 + e, 3.45 - e * 0.7, d), at(-0.42 - e, 3.45 - e * 0.7, d)]; return wall > 0 ? c.reverse() : c; }; m.s.quad("metal #7f8587", ...ring(0.09, 0.07)); m.s.quad("glass #52616c", ...ring(0, 0.09)); }
    m.block("brick #7a4a3c", [Q(3.5, -0.3), Q(4.2, -0.3), Q(4.2, 0.5), Q(3.5, 0.5)], g + 7.6, g + 9.35); m.block("metal #b9bdbd", [Q(3.65, -0.1), Q(4.05, -0.1), Q(4.05, 0.3), Q(3.65, 0.3)], g + 9.35, g + 9.55);
  },
};

const ALL = { bridge: ["bruecke-weitkampweg", bridge], signs: ["ortsschild-weitkampweg", signs], long: ["flachbau-weitkampweg", long], red: ["haus-dunkelrotes-dach", red] }, only = process.argv[2];
if (only && !ALL[only]) throw new Error(`"${only}" is not one of ${Object.keys(ALL).join(", ")}`);
for (const [name, [id, o]] of Object.entries(ALL)) if (!only || only === name) await putOnMap(id, o);
