// Draws what stands beside a railway, for the `shapes` and `things` of a place's rails.json. packages/opencities/src/engine/rail-parts.ts describes the format and draws it.
// Everything here is in meters. In a shape, x runs along the track, y to the left of it and z up.
const { abs, cos, hypot, max, min, PI, round, sin } = Math, cm = (v) => round(v * 100);

export function kit() {
  const paints = [], shapes = {}, stands = {}, words = [];
  const paint = (color, look = "plain") => { const p = look === "plain" ? color : `${color} ${look}`, i = paints.indexOf(p); return i < 0 ? paints.push(p) - 1 : i; };
  /** A new shape, and the ways to add to it. */
  const shape = (name, more = {}) => {
    const parts = [], put = (p, kind, ...m) => { parts.push([paint(...[p].flat()), kind, ...m.map(cm)]); return s; };
    const s = {
      bar: (p, a, b, w, h = w) => put(p, 0, ...a, ...b, w, h),
      block: (p, low, high, ring) => put(p, 1, low, high, ...ring.flat()),
      box: (p, x0, x1, y0, y1, z0, z1) => put(p, 1, z0, z1, x0, y0, x1, y0, x1, y1, x0, y1),
      face: (p, ...spots) => put(p, 2, ...spots.flat()),
      tube: (p, a, b, r0, r1 = r0, sides = 8) => { put(p, 3, ...a, ...b, r0, r1); parts.at(-1).push(sides); return s; },
      strip: (p, from, to, up, line) => put(p, 4, from, to, up, ...line.flat()),
      wall: (p, off, low, high, line) => put(p, 5, off, low, high, ...line.flat()),
      /** A bent skin over rows of corners. Every row has as many. */
      skin: (p, rows) => { put(p, 7, ...rows.flat(2)); parts.at(-1).splice(2, 0, rows[0].length); return s; },
      sign: (w, size, ...corners) => { const i = words.findIndex((q) => JSON.stringify(q) === JSON.stringify({ ...w, size })); parts.push([paint("#ffffff"), 6, i < 0 ? words.push({ ...w, size }) - 1 : i, ...corners.flat().map(cm)]); return s; },
      /** A sign that hangs across the way people walk: its middle, how wide and high it is, and which way it faces, in degrees from x. It has a back too. */
      board: (w, [x, y, z], wide, high, turn, thick = 0.06) => {
        const c = cos((turn * PI) / 180), d = sin((turn * PI) / 180), at = (u, out, v) => [x + c * out - d * u, y + d * out + c * u, z + v];
        for (const k of [1, -1]) s.sign(w, [wide, high], at((-k * wide) / 2, (k * thick) / 2 + k * 0.01, -high / 2), at((k * wide) / 2, (k * thick) / 2 + k * 0.01, -high / 2), at((k * wide) / 2, (k * thick) / 2 + k * 0.01, high / 2), at((-k * wide) / 2, (k * thick) / 2 + k * 0.01, high / 2));
        return s.bar(w.back, at(0, -thick / 2, 0), at(0, thick / 2, 0), wide, high);
      },
      /** A mast of four corner posts with braces, narrower toward its top. */
      lattice: (p, [x, y], low, high, wide, narrow, thick = 0.06, step = 0.95) => {
        const n = max(2, round((high - low) / step)), half = (z) => (wide + ((narrow - wide) * (z - low)) / (high - low)) / 2, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = ([i, j], z) => [x + i * half(z), y + j * half(z), z];
        for (const c of corners) s.bar(p, at(c, low), at(c, high), thick);
        for (let k = 0; k < n; k++) corners.forEach((c, i) => { const d = corners[(i + 1) % 4], a = low + ((high - low) * k) / n, b = low + ((high - low) * (k + 1)) / n; s.bar(p, at(k % 2 ? c : d, a), at(k % 2 ? d : c, b), thick * 0.6); });
        return s;
      },
    };
    shapes[name] = { ...more, parts };
    return s;
  };
  /** Stands a shape somewhere: meters east and north of the city's middle, the height above the map's zero, and how far it is turned from east toward north, in degrees. */
  const put = (name, x, y, up, turn = 0) => { if (!shapes[name]) throw new Error(`There is no shape ${name}`); (stands[name] ??= []).push([cm(x), cm(y), cm(up), round(turn * 10)]); };
  const out = () => ({
    paints, shapes, words,
    things: Object.fromEntries(Object.entries(stands).map(([name, list]) => [name, [...list].sort((a, b) => a[0] - b[0]).flatMap((s, i, all) => [...s.slice(0, 3).map((v, j) => v - (all[i - 1]?.[j] ?? 0)), s[3]])])),
  });
  return { paint, shape, put, out, has: (name) => Boolean(shapes[name]), count: () => Object.entries(stands).map(([n, l]) => `${l.length} ${n}`).join(", ") };
}

/** A frame that runs along something: from a spot, turned from east toward north. `to` gives a frame's own meters for a spot on the map, and `from` the other way round. */
export const frameOf = ([x, y], turn) => { const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180); return { turn, to: ([a, b]) => [(a - x) * c + (b - y) * s, (b - y) * c - (a - x) * s], from: ([u, v]) => [x + u * c - v * s, y + u * s + v * c] }; };
/** Where a line at one end's x crosses the outline, from the lowest y up. */
export const cutAt = (ring, x) => { const all = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (a[0] > x !== b[0] > x) all.push(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])); }); return all.sort((p, q) => p - q); };
export { abs, hypot, max, min };
