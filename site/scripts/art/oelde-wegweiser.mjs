// Draws the signpost at the exit of the A2 near Oelde, for traffic that comes from the lanes toward Dortmund, with its guard rail and marker post.
// Words, sizes and heights are measured in a photo that LordV1st took from the exit in December 2026. The boards are 60 cm wide by the rules, which gives the scale.
// Its spot follows from the lines on the road and the marker post, which are in that photo and in the state's 10 cm aerial photo of March 2026.
// Run with: node site/scripts/art/oelde-wegweiser.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { mended } from "../../../packages/opencities/src/engine/water-shapes.ts";
import { writing } from "./road-letters.mjs";
import { shape } from "./tools.mjs";

const { PI, cos, hypot, max, round, sin } = Math, ID = "wegweiser-a2-abfahrt";
const folder = new URL("../../../places/de/oelde/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8"));
const place = read("place.json"), scene = read("scene.json"), CENTER = place.center, KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
const viewed = groundOf(mended(scene.hills, read("water.json"))), smooth = groundFrom(scene.hills), ground = ([x, y]) => viewed(x, -y);

/* Where it stands. The road runs 19 degrees east of south here. `u` is meters along it to the right, as drivers at the exit see it, `d` meters from the boards toward them, and `h` the height above the ground. */
const MIDDLE = [-779.4, -1933.4], ALONG = [sin((19 * PI) / 180), -cos((19 * PI) / 180)], AWAY = [-ALONG[1], ALONG[0]];
const spot = (u, d) => [MIDDLE[0] + ALONG[0] * u - AWAY[0] * d, MIDDLE[1] + ALONG[1] * u - AWAY[1] * d];
const at = [CENTER[0] + MIDDLE[1] / KY, CENTER[1] + MIDDLE[0] / KX].map((v) => round(v * 1e6) / 1e6), X0 = (at[1] - CENTER[1]) * KX, Y0 = (at[0] - CENTER[0]) * KY, FOOT = round(10 * smooth([X0 * 2, Y0 * 2])) / 10, FLAT = ground(MIDDLE);
const point = (u, d, h, base = FLAT) => { const [x, y] = spot(u, d); return [x - X0, base + h - FOOT, Y0 - y]; };

/* The boards. Each is drawn in the units in which it was measured: x0, y0, width and height of its picture, then its place in meters. */
const YELLOW = "#f3b60c", BLUE = "#0b57a8", BLACK = "#16160f", WHITE = "#eceeed";
const poly = (points, color) => `<path d="M${points.map((p) => p.join(",")).join("L")}Z" fill="${color}"/>`;
const frame = (x, y, w, h, r, line, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${color}" stroke-width="${line}"/>`;
/** An arrow to the right, by its tip, how far its head reaches back and up, how thick its shaft is and where that starts, and how wide the ends of its head are. `way` -1 turns it around. */
const arrow = ([x, y], back, up, thick, from, cut, color, way = 1) => { const t = thick / 2, k = back / up, px = (v) => x - way * v; return poly([[x, y], [px(back), y - up], [px(back + cut), y - up], [px(cut + k * t), y - t], [from, y - t], [from, y + t], [px(cut + k * t), y + t], [px(back + cut), y + up], [px(back), y + up]], color); };
const kilometers = (text, x0, x1, base) => writing(text, x0, x1, base, 95) + writing("km", 1063, 1195, base + 1, 70);
const BOARDS = {
  oelde: { box: [28, 22, 1550, 358], wide: 2.25, low: 4.41, high: 4.92, round: 0.065, color: YELLOW, draw: () => frame(59, 57, 1484, 290, 20, 15, BLACK) + arrow([155, 203], 90, 97, 35, 347, 48, BLACK, -1) + writing("Oelde", 418, 757, 250, 95) + writing("2", 826, 885, 250, 95) + writing("km", 922, 1055, 251, 70) },
  south: { box: [33, 384, 1554, 604], wide: 2.25, low: 3.53, high: 4.4, round: 0.065, color: YELLOW, draw: () => frame(64, 419, 1485, 532, 20, 15, BLACK) + writing("Wadersloh", 195, 840, 577, 95) + kilometers("14", 908, 1020, 577) + writing("Sünninghausen", 160, 840, 731, 95) + kilometers("5", 965, 1020, 731) + writing("Stromberg", 195, 840, 885, 95) + kilometers("7", 965, 1020, 885) + arrow([1455, 684], 90, 97, 35, 1262, 48, BLACK) },
  detour: { box: [42, 18, 488, 732], wide: 0.6, low: 2.62, high: 3.52, round: 0.035, color: BLUE, rim: WHITE, draw: () => writing("U", 105, 210, 283, 143, WHITE) + writing("3", 258, 345, 283, 143, WHITE) + writing("4", 368, 462, 283, 143, WHITE) + arrow([424, 557], 79, 75, 32, 143, 33, WHITE) },
  parking: { box: [42, 765, 488, 493], wide: 0.6, low: 2, high: 2.6, round: 0.035, color: BLUE, rim: WHITE, draw: () => `<path d="M162,833H300A108,108 0 0 1 300,1049H220V1187H162Z M220,887V995H298A54,54 0 0 0 298,887Z" fill="${WHITE}" fill-rule="evenodd"/>` },
  cars: { box: [40, 1290, 498, 272], wide: 0.6, low: 1.62, high: 1.945, round: 0.035, color: WHITE, draw: () => frame(58, 1308, 462, 236, 14, 5, BLACK) + poly([[105, 1482], [105, 1440], [180, 1372], [322, 1372], [372, 1424], [468, 1441], [471, 1482]], BLACK) + poly([[152, 1427], [188, 1383], [238, 1383], [238, 1427]], WHITE) + poly([[250, 1383], [316, 1383], [352, 1422], [344, 1427], [250, 1427]], WHITE) + [160, 412].map((x) => `<circle cx="${x}" cy="1484" r="36" fill="${WHITE}"/><circle cx="${x}" cy="1484" r="27" fill="${BLACK}"/>`).join("") },
  right: { box: [38, 1575, 502, 270], wide: 0.6, low: 1.265, high: 1.6, round: 0.035, color: WHITE, draw: () => frame(56, 1592, 466, 236, 14, 5, BLACK) + arrow([458, 1708], 63, 69, 23, 115, 33, BLACK) },
};
async function pictureOf({ box: [x, y, w, h], color, rim, draw }) {
  const body = rim ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${rim}"/><rect x="${x + 13}" y="${y + 13}" width="${w - 26}" height="${h - 26}" rx="16" fill="${color}"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
  return { w, h, data: await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${body}${draw()}</svg>`)).png().toBuffer() };
}

const ZINC = "paint #999d9b", DARK = "paint #858a88", RAIL = "paint #a3a6a3", CONCRETE = "concrete #9c9a92";
/** The guard rail from the side: heights over the ground, and how far it stands out toward the road. */
const WAVE = [[0.44, 0.005], [0.455, 0.025], [0.49, 0.083], [0.535, 0.083], [0.575, 0.012], [0.615, 0.012], [0.655, 0.083], [0.7, 0.083], [0.735, 0.025], [0.75, 0.005]];
/** The rail is 60 cm in front of the boards. Its last 4 m on each side go down into the ground. */
const FRONT = 0.6, ENDS = [-8, -4, 4, 8], POSTS = [-4, 0, 4], sunk = (u) => max(0, (Math.abs(u) - 4) / 4) * 0.8;

function drawn(far) {
  const s = shape(), pictures = [], names = Object.keys(BOARDS);
  const block = (mat, u0, u1, d0, d1, h0, h1) => { const c = [[u0, d1], [u1, d1], [u1, d0], [u0, d0]], low = c.map(([u, d]) => point(u, d, h0)), high = c.map(([u, d]) => point(u, d, h1)); c.forEach((_, i) => { const n = (i + 1) % 4; s.quad(mat, low[i], low[n], high[n], high[i]); }); s.quad(mat, ...high); s.quad(mat, ...[...low].reverse()); };
  const tube = (mat, a, b, r) => { const n = 8, p = point(...a), q = point(...b), l = hypot(...q.map((v, i) => v - p[i])), w = q.map((v, i) => (v - p[i]) / l), side = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], cross = (e, f) => [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], unit = (v) => { const k = hypot(...v); return v.map((c) => c / k); }, e = unit(cross(side, w)), f = cross(w, e), on = (o, i) => o.map((v, k) => v + r * (cos((i * 2 * PI) / n) * e[k] + sin((i * 2 * PI) / n) * f[k])); for (let i = 0; i < n; i++) s.quad(mat, on(p, i), on(p, i + 1), on(q, i + 1), on(q, i)); for (let i = 1; i + 1 < n; i++) s.tri(mat, on(q, 0), on(q, i), on(q, i + 1)); };

  if (far) {
    for (const { wide, low, high, color } of Object.values(BOARDS)) { block(`dull ${color}`, -wide / 2, wide / 2, -0.02, 0.1, low, high); block("dull #8b9292", -wide / 2, wide / 2, -0.12, -0.02, low, high); }
    block("dull #a0a6a5", -0.18, 0.18, -0.3, -0.12, -0.3, 5.1); block("dull #b4b9b8", -6, 6, FRONT - 0.1, FRONT, 0.45, 0.75); for (const u of POSTS) block("dull #8b9292", u - 0.05, u + 0.05, FRONT - 0.2, FRONT - 0.1, -0.2, 0.7);
    return { s, pictures, names };
  }
  // Each board has round corners, an edge and a plain back.
  names.forEach((name, k) => {
    const { wide, low, high, round: r } = BOARDS[name], w = wide / 2, corners = [[w - r, low + r, -90], [w - r, high - r, 0], [-w + r, high - r, 90], [-w + r, low + r, 180]].flatMap(([u, h, turn]) => [0, 30, 60, 90].map((a) => { const b = ((turn + a) * PI) / 180; return [u + r * cos(b), h + r * sin(b)]; }));
    const uv = ([u, h]) => [(u + w) / wide, (high - h) / (high - low)], face = corners.map(([u, h]) => point(u, 0, h)), back = corners.map(([u, h]) => point(u, -0.02, h));
    for (let i = 1; i + 1 < corners.length; i++) { pictures.push({ k, c: [face[0], face[i], face[i + 1]], uv: [corners[0], corners[i], corners[i + 1]].map(uv) }); s.tri(ZINC, back[0], back[i + 1], back[i]); }
    corners.forEach((_, i) => { const n = (i + 1) % corners.length; s.quad(ZINC, back[i], back[n], face[n], face[i]); });
    // Two bars across the back hold it to the mast.
    for (const h of high - low > 0.3 ? [low + 0.1, high - 0.1] : [(low + high) / 2]) block(DARK, -w + 0.06, w - 0.06, -0.05, -0.02, h - 0.02, h + 0.02);
  });
  // The mast: three tubes, held together by thin bars that go up in a zigzag on each side.
  const TUBES = [[-0.175, -0.08], [0.175, -0.08], [0, -0.38]], TOP = 5.13, STEP = 0.49;
  for (const p of TUBES) tube(ZINC, [...p, -0.05], [...p, TOP], 0.028);
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) for (let i = 0, h = 0.35; h < TOP - 0.2; i++, h += STEP) { const [p, q] = i % 2 ? [TUBES[b], TUBES[a]] : [TUBES[a], TUBES[b]]; if (i % 3 === 0) tube(ZINC, [...p, h], [...q, h], 0.014); if (h + STEP < TOP) tube(ZINC, [...p, h], [...q, h + STEP], 0.012); }
  block(CONCRETE, -0.45, 0.42, -0.55, 0.1, -0.4, 0.1);
  // The guard rail, with a post every 4 m, as the photo shows, and the dark slots of its screws.
  const rail = (u, i, back = 0) => point(u, FRONT - 0.083 + WAVE[i][1] - back, WAVE[i][0] - sunk(u));
  for (let i = 1; i < WAVE.length; i++) for (let j = 1; j < ENDS.length; j++) { const [a, b] = [ENDS[j - 1], ENDS[j]]; s.quad(RAIL, rail(a, i - 1), rail(b, i - 1), rail(b, i), rail(a, i)); s.quad(DARK, rail(b, i - 1, 0.004), rail(a, i - 1, 0.004), rail(a, i, 0.004), rail(b, i, 0.004)); }
  for (const u of POSTS) { block(ZINC, u - 0.05, u + 0.05, FRONT - 0.2, FRONT - 0.145, -0.4, 0.72); block(ZINC, u - 0.03, u + 0.03, FRONT - 0.145, FRONT - 0.075, 0.56, 0.63); }
  for (let u = -3.67; u < 4; u += 0.667) block("dull #2b2f30", u - 0.02, u + 0.02, FRONT - 0.075, FRONT - 0.068, 0.59, 0.6);
  marker(s);
  return { s, pictures, names };
}

/** The white marker post in front of it leans to the left. A black band slants around it, with two round reflectors for traffic from the left and a long one for traffic from the right. */
function marker(s) {
  const TALL = 1.12, foot = [0.12, 0.88], lean = 0.12, WHITES = "paint #e9eae6", RING = [[-0.05, -0.05], [0.05, -0.05], [0.06, -0.01], [0.025, 0.06], [-0.025, 0.06], [-0.06, -0.01]];
  /** How much lower the band and the top are toward the road. */
  const slant = (d) => (0.06 - d) * 1.1, on = ([u, d], h, grow = 1) => point(foot[0] + u * grow - (lean * h) / TALL, foot[1] + d * grow, h), edges = [() => -0.3, (d) => TALL - 0.47 + slant(d) - 0.06, (d) => TALL - 0.22 + slant(d) - 0.06, (d) => TALL + slant(d) * 0.6 - 0.06];
  [WHITES, "paint #191a1a", WHITES].forEach((mat, k) => RING.forEach((p, i) => { const q = RING[(i + 1) % RING.length]; s.quad(mat, on(q, edges[k](q[1])), on(p, edges[k](p[1])), on(p, edges[k + 1](p[1])), on(q, edges[k + 1](q[1]))); }));
  for (let i = 1; i + 1 < RING.length; i++) s.tri(WHITES, ...[0, i + 1, i].map((k) => on(RING[k], edges[3](RING[k][1]))));
  /** A flat reflector on one side, `v` along that side and `h` up. */
  const lens = (side, around) => { const flat = around.map(([v, h]) => { const p = [side * (0.064 - (0.03 + v) * 0.5), 0.02 + v]; return on(p, h + slant(p[1])); }); for (let i = 1; i + 1 < flat.length; i++) s.tri("paint #e4e8ea", flat[0], ...(side < 0 ? [flat[i], flat[i + 1]] : [flat[i + 1], flat[i]])); };
  const circle = (h) => Array.from({ length: 10 }, (_, i) => [0.02 * cos((i * PI) / 5), h + 0.03 * sin((i * PI) / 5)]);
  lens(-1, circle(0.63)); lens(-1, circle(0.77)); lens(1, [[-0.02, 0.62], [0.02, 0.62], [0.02, 0.79], [-0.02, 0.79]]);
}

/** Loose triangles with their colors and pictures. */
function looseOf({ s, pictures, names }) {
  const out = soup(), add = (c, uv, color, kind, { picture = 0, flat = 0, under = Math.min(kind, 7) } = {}) => {
    const [a, b] = [1, 2].map((k) => c[k].map((v, j) => v - c[0][j])), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = hypot(...n);
    if (l < 1e-9) return;
    c.forEach((p, k) => { out.position.push(...p); out.normal.push(...n.map((v) => v / l)); out.uv.push(...uv[k]); out.color.push(color); });
    out.kind.push(kind); out.under.push(under); out.picture.push(picture); out.flat.push(flat);
  };
  for (const [name, list] of s.sets) { const [what, hex] = name.split(" "), kind = surfaceOf({ name: what }), color = parseInt(hex.slice(1), 16); for (let i = 0; i < list.length; i += 9) add([0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), [[0, 0], [0, 0], [0, 0]], color, kind); }
  for (const { k, c, uv } of pictures) add(c, uv, 0xffffff, 11, { picture: k, flat: parseInt(BOARDS[names[k]].color.slice(1), 16), under: 7 });
  return out;
}

const full = looseOf(drawn(false)), { corners, faces } = await lightShape(looseOf(drawn(true)));
const model = {
  id: ID, name: "Wegweiser an der A2-Abfahrt Oelde", by: "LordV1st", at, source: "https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0", license: "CC0-1.0", near: true, open: true,
  notes: "Words, sizes and heights are measured in a photo by LordV1st from December 2026. The spot follows from the lines on the road and the marker post, which are in that photo and in the state's 10 cm aerial photo of March 2026. The signpost isn't in the aerial photo yet. Its letters are drawn for this map. The back of the boards, the mast behind them and the ends of the guard rail beyond the photo are estimates. Dirt, a sticker and another sign at the edge of the photo are left out.",
  corners, faces,
};
const bad = checkModel(model, `${ID}.json`, { center: CENTER, reach: scene.reach, outlines: outlinesOf(scene) });
if (bad.length) throw new Error(bad.join("\n"));
const { sheet, spots } = await sheetOf(await Promise.all(Object.values(BOARDS).map(pictureOf))), packed = await packNear(full, { sheet, spots, thin: true });
for (const f of ["models", "near"]) mkdirSync(`${folder}${f}`, { recursive: true });
writeFileSync(`${folder}near/${ID}.bin`, packed.full); writeFileSync(`${folder}near/${ID}-small.bin`, packed.small);
saveModel(folder, model);
writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, model, CENTER)));
console.log(`${full.kind.length} triangles drawn, ${packed.faces} kept, ${round(packed.full.length / 1024)} KB, on a phone ${packed.smallFaces} and ${round(packed.small.length / 1024)} KB`);
