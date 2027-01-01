import type { HedgeKind } from "./hedge-kinds.ts";

/** A hedge as `street-things.json` has it, in meters: its line east and south of the middle of the map. `loose` is for shrubs that nobody clips. They make a mound of uneven height instead of a wall. */
export type Hedge = { kind: number; wide: number; tall: number; loose?: boolean; line: [x: number, z: number][] };
/** A round bush. `foot` is how far its leaves start above the ground, on a stem. */
export type Bush = { kind: number; x: number; z: number; wide: number; tall: number; foot: number };
/** Corners with their spot, the way out, where on the picture of leaves they lie, and how high the ground under them is. */
export type Shell = { spots: number[]; outs: number[]; uvs: number[]; feet: number[]; index: number[] };
type Vec = [x: number, y: number, z: number];
/** One corner of a cross section: how far out and how high it is, and the way out of the skin there. */
type Row = [aside: number, high: number, out: number, up: number];

const { PI, abs, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math;
const length = (x: number, y: number, z: number) => sqrt(x * x + y * y + z * z);
const mix = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (t: number) => t * t * (3 - 2 * t);
/** A number between 0 and 1 for three whole ones, the same every time. A sine would take twice as long, and every corner of a hedge asks 16 times. */
const speck = (x: number, y: number, z: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Soft bumps between -1 and 1 that depend only on the spot, so that two hedges that meet fit together. */
export function bumps(x: number, y: number, z: number) {
  const [i, j, k] = [x, y, z].map(floor), [u, v, w] = [smooth(x - i), smooth(y - j), smooth(z - k)], at = (a: number, b: number, c: number) => speck(i + a, j + b, k + c);
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w) * 2 - 1;
}
/** How deep the fold between two plants is there. `along` is how far along the hedge it is. */
const foldAt = (kind: HedgeKind, along: number) => kind.fold * (1 - abs(sin((PI * along) / kind.plant + 0.8 * bumps(along * 0.4, 3, 7)))) ** 2;
/** How far the leaves at a spot lie outside the plain shape. */
const swell = (kind: HedgeKind, [x, y, z]: Vec, fold: number) => kind.rough * (0.65 * bumps(x * 1.7, y * 1.7, z * 1.7) + 0.35 * bumps(x * 4.1 + 9, y * 4.1, z * 4.1)) - fold;

/** Half of a hedge's cross section, from its foot up to the middle of its top, as [how far out, how high, out, up]. It gets a little narrower toward its top, and its shoulder is round. */
function sectionOf(wide: number, tall: number) {
  const half = wide / 2, r = min(0.14, half * 0.6, tall * 0.3), up = max(1, ceil((tall - r) / 0.42)), rows: Row[] = [[half, -0.25, 1, 0]];
  for (let i = 0; i <= up; i++) { const h = ((tall - r) * i) / up; rows.push([half - 0.05 * h, h, 1, 0.05]); }
  const top = half - 0.05 * (tall - r);
  for (const a of [PI / 4, PI / 2]) rows.push([top - r + r * cos(a), tall - r + r * sin(a), cos(a), sin(a)]);
  if (top - r > 0.12) rows.push([0, tall, 0, 1]);
  return rows;
}
/** How long one piece of the skin of loose shrubs is in meters. Tall thickets beside fields run on for kilometers, and nobody misses the small bumps on them. */
const fineOf = (tall: number) => max(0.42, tall * 0.22);
/** The same for loose shrubs, whose top is as round as a mound. */
function moundOf(wide: number, tall: number) {
  const half = wide / 2, n = max(3, ceil((half + tall) / fineOf(tall))), rows: Row[] = [[half, -0.25, 1, 0]];
  for (let i = 0; i < n; i++) { const a = (PI / 2) * (i / n); rows.push([half * cos(a) ** 0.8, tall * sin(a) ** 0.8, cos(a), sin(a)]); }
  return [...rows, [0, tall, 0, 1] as Row];
}

/** The leaves of a hedge as one skin over its whole line. It follows the ground without steps, and goes around its corners. */
export function hedgeShell({ line: given, wide, tall, loose = false }: Hedge, kind: HedgeKind, ground: (x: number, z: number) => number, into: Shell = { spots: [], outs: [], uvs: [], feet: [], index: [] }) {
  // A spot that comes twice in a row has no way from one to the other.
  const line = given.filter(([x, z], i) => !i || x !== given[i - 1][0] || z !== given[i - 1][1]);
  if (line.length < 2) return into;
  const half = (loose ? moundOf : sectionOf)(wide, tall), flat = half.at(-1)![0] === 0, rows = [...half, ...half.slice(0, flat ? -1 : undefined).reverse().map(([o, h, n, u]): Row => [-o, h, -n, u])], step = kind.fold > 0.03 ? kind.plant / 3 : loose ? fineOf(tall) : 0.42;
  // Where the hedge is cut across, with the way to its right side there. On a corner the cut is slanted, and longer. Where the line turns right back, it is cut straight.
  const cuts: { x: number; z: number; rx: number; rz: number; along: number; slim: number; fold: number }[] = [], ways = line.slice(1).map(([x, z], i) => { const [a, b] = line[i], l = hypot(x - a, z - b); return { x: (x - a) / l, z: (z - b) / l, l }; });
  let along = 0;
  ways.forEach((w, i) => {
    const n = max(1, ceil(w.l / step)), [a, b] = line[i], after = ways[i + 1];
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = (w.l * k) / n, turn = k === n && after && w.x * after.x + w.z * after.z > -0.999 ? after : w, sx = w.x + turn.x, sz = w.z + turn.z, l = hypot(sx, sz) || 1, wider = min(2, 1 / max(0.35, (w.x * sx + w.z * sz) / l));
      cuts.push({ x: a + w.x * t, z: b + w.z * t, rx: (-sz / l) * wider, rz: (sx / l) * wider, along: along + t, slim: 1, fold: 0 });
    }
    along += w.l;
  });
  // Both ends are a little round too.
  const round = min(0.12, wide * 0.3, along / 4), [first, last] = [cuts[0], cuts.at(-1)!], [w0, w1] = [ways[0], ways.at(-1)!], slim = 1 - round / wide;
  cuts.splice(1, 0, { ...first, x: first.x + w0.x * round, z: first.z + w0.z * round, along: round }); cuts.splice(-1, 0, { ...last, x: last.x - w1.x * round, z: last.z - w1.z * round, along: along - round }); first.slim = last.slim = slim;
  for (const c of cuts) c.fold = foldAt(kind, c.along);
  // Loose shrubs get lower and narrower over the last of them.
  if (loose) for (const c of cuts) { const t = max(0, min(1, min(c.along, along - c.along) / (wide / 2))); c.slim = max(0.12, sqrt(t * (2 - t))); }
  const put = (spot: Vec, out: Vec, u: number, v: number, foot: number) => { into.spots.push(...spot); into.outs.push(...out); into.uvs.push(u, v); into.feet.push(foot); return into.feet.length - 1; };
  const spotOf = (c: (typeof cuts)[number], [o, h, n, u]: Row, low: number): [Vec, Vec] => {
    // Loose shrubs are wider and taller here and there, and end almost on the ground.
    const at = o * c.slim * (loose ? 1 + 0.3 * bumps(c.along * 0.6, 4, n * 2) : 1), high = h <= 0 ? h : h * (1 - (1 - c.slim) * (loose ? 0.95 : 0.35)) * (loose ? 1 + 0.45 * bumps(c.x * 0.7 + o * 0.5, 8, c.z * 0.7 - o * 0.5) : 1), l = hypot(c.rx, c.rz), out: Vec = [(c.rx / l) * n, u, (c.rz / l) * n], p: Vec = [c.x + c.rx * at, low + high, c.z + c.rz * at], far = h < 0 ? 0 : swell(kind, p, c.fold);
    return [[p[0] + out[0] * far, p[1] + out[1] * far, p[2] + out[2] * far], out];
  };
  // A clipped hedge is level across. Wide shrubs on a bank follow it to both sides.
  const start = into.feet.length, lows = cuts.map((c) => { if (loose) return rows.map(([o]) => ground(c.x + c.rx * o * c.slim, c.z + c.rz * o * c.slim)); const low = ground(c.x, c.z); return rows.map(() => low); });
  cuts.forEach((c, i) => { let v = 0; rows.forEach((r, j) => { if (j) v += hypot(r[0] - rows[j - 1][0], r[1] - rows[j - 1][1]); put(...spotOf(c, r, lows[i][j]), c.along, v, lows[i][j]); }); });
  for (let i = 0; i < cuts.length - 1; i++) for (let j = 0; j < rows.length - 1; j++) { const a = start + i * rows.length + j, b = a + rows.length; into.index.push(a, b, a + 1, b, b + 1, a + 1); }
  // A face at each end, between the left and the right half
  for (const [c, i, s, w] of [[first, 0, -1, w0], [last, cuts.length - 1, 1, w1]] as const) {
    const from = into.feet.length, n = rows.length;
    rows.forEach((r, j) => put(spotOf(c, r, lows[i][j])[0], [w.x * s, 0, w.z * s], r[0] + c.along, r[1], lows[i][j]));
    for (let j = 0; j < floor((n - 1) / 2); j++) { const [a, b, d, e] = [from + j, from + j + 1, from + n - 1 - j, from + n - 2 - j]; into.index.push(...(s < 0 ? [a, b, d, b, e, d] : [a, d, b, b, d, e])); }
  }
  return into;
}

/** The leaves of a round bush. A tall one is a column, and a low and wide one is flat on top like a cushion. */
export function bushShell({ x, z, wide, tall, foot }: Bush, kind: HedgeKind, ground: (x: number, z: number) => number, into: Shell = { spots: [], outs: [], uvs: [], feet: [], index: [] }) {
  const r = wide / 2, e = 2 / (tall > wide * 1.6 ? 4 : tall < wide * 0.7 ? 3.2 : 2.3), low = ground(x, z), start = into.feet.length, sides = max(8, min(20, ceil((wide * PI) / 0.42))), rings = max(4, min(14, ceil((tall + r) / 0.4))), pow = (v: number) => Math.sign(v) * abs(v) ** e;
  // Without a stem it reaches a little into the ground.
  const from = foot ? -PI / 2 : -PI / 5, u = max(1, Math.round((wide * PI) / 1.2)) * 1.2, half = tall / (1 - pow(sin(from))), middle = low + foot + tall - half;
  for (let i = 0; i <= rings; i++) for (let k = 0; k <= sides; k++) {
    const a = mix(from, PI / 2, i / rings), b = ((k % sides) / sides) * 2 * PI, o = pow(cos(a)) * r, h = pow(sin(a)) * half, out: Vec = [cos(b) * cos(a), sin(a), sin(b) * cos(a)], p: Vec = [x + cos(b) * o, middle + h, z + sin(b) * o], far = kind.rough * 1.4 * bumps(p[0] * 2.3, p[1] * 2.3, p[2] * 2.3);
    into.spots.push(p[0] + out[0] * far, p[1] + out[1] * far, p[2] + out[2] * far); into.outs.push(...out); into.uvs.push((k / sides) * u, h + half); into.feet.push(low);
  }
  for (let i = 0; i < rings; i++) for (let k = 0; k < sides; k++) { const a = start + i * (sides + 1) + k, b = a + sides + 1; into.index.push(a, b, a + 1, b, b + 1, a + 1); }
  return into;
}

/** The numbers of one shoot: its foot and length, the way it grows with the picture it shows, and its side with a number that varies it. */
export const SHOOT_NUMBERS = 12;
/** Shoots all over a skin, `many` for each square meter. More of them stand on top, where people see the edge of a hedge against the sky. */
export function shootsOn({ spots: s, outs: o, index, feet }: Shell, kind: HedgeKind, many: number, chance: () => number) {
  // Written out number by number, without a list for each spot, because there are thousands of them and someone is walking meanwhile.
  const list: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3], px = s[b] - s[a], py = s[b + 1] - s[a + 1], pz = s[b + 2] - s[a + 2], qx = s[c] - s[a], qy = s[c + 1] - s[a + 1], qz = s[c + 2] - s[a + 2];
    const area = length(py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx) / 2, top = (o[a + 1] + o[b + 1] + o[c + 1]) / 3;
    for (let n = floor(area * many * (1 + 1.2 * max(0, top)) + chance()); n > 0; n--) {
      let u = chance(), v = chance(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const x = s[a] + px * u + qx * v, y = s[a + 1] + py * u + qy * v, z = s[a + 2] + pz * u + qz * v;
      let ox = o[a] + (o[b] - o[a]) * u + (o[c] - o[a]) * v, oy = o[a + 1] + (o[b + 1] - o[a + 1]) * u + (o[c + 1] - o[a + 1]) * v, oz = o[a + 2] + (o[b + 2] - o[a + 2]) * u + (o[c + 2] - o[a + 2]) * v;
      const l = length(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l;
      if (y < feet[index[i]] + 0.06) continue;
      // It grows upward along the skin, or any way on top, and leans out by as much as its kind is untidy.
      const size = kind.shoot * (0.7 + 0.45 * chance()), lean = min(1, (kind.stray * (0.7 + 0.9 * chance())) / size + 0.1), sx = -oz + (chance() - 0.5) * 0.9, sy = (chance() - 0.5) * 0.3, sz = ox + (chance() - 0.5) * 0.9, sl = length(sx, sy, sz);
      const free = oy > 0.7 ? 1.6 : 0.9, wx = (chance() - 0.5) * free, wy = oy > 0.7 ? 0 : 1, wz = (chance() - 0.5) * free, dot = wx * ox + wy * oy + wz * oz, tx = wx - ox * dot, ty = wy - oy * dot, tz = wz - oz * dot, k = sqrt(1 - lean * lean) / (length(tx, ty, tz) || 1), sunk = size * lean * 0.45;
      list.push(x - ox * sunk, y - oy * sunk, z - oz * sunk, size, tx * k + ox * lean, ty * k + oy * lean, tz * k + oz * lean, floor(chance() * 4), sx / sl, sy / sl, sz / sl, chance());
    }
  }
  return Float32Array.from(list);
}
