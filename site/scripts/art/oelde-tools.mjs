// Helpers for the buildings of Oelde that are drawn after photos, in oelde.mjs.
// A building has its own grid: x runs along it, y to the left of that, both in meters from a spot on the state's grid. Heights are meters above the ground around it.
import { fromGrid } from "../../../packages/opencities/src/builder/nrw.mjs";

const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math, INTO = -0.1;
const fine = (v) => round(v * 1e8) / 1e8, cm = (v) => round(v * 100) / 100;

/** The page of a photo on Wikimedia Commons, and the state's surface model, which heights and roofs are measured in. */
export const commons = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
export const MODEL = "https://www.wcs.nrw.de/geobasis/wcs_nw_ndom?SERVICE=WCS&REQUEST=GetCapabilities";
/** The four corners between two x and two y. */
export const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** `turn` is how far the building's x axis is turned from east toward north, in degrees. */
export function building(east, north, turn) {
  const out = [], c = cos((turn * PI) / 180), s = sin((turn * PI) / 180);
  // fromGrid rounds to a centimeter, too coarse for window bars. Across a building the state's grid is straight, so its two directions are read from spots a kilometer apart.
  const middle = fromGrid(east, north), across = (de, dn) => { const [p, q] = [fromGrid(east - de, north - dn), fromGrid(east + de, north + dn)]; return [(q[0] - p[0]) / 1000, (q[1] - p[1]) / 1000]; }, E = across(500, 0), N = across(0, 500);
  const spot = ([x, y]) => { const e = x * c - y * s, n = x * s + y * c; return [fine(middle[1] + e * E[1] + n * N[1]), fine(middle[0] + e * E[0] + n * N[0])]; };
  /** The compass direction of a direction on the building's own grid. The state's grid isn't turned quite like the map, so it is read from two spots. */
  const bearing = ([dx, dy]) => { const l = hypot(dx, dy) / 50, [p, q] = [spot([0, 0]), spot([dx / l, dy / l])]; return (round((atan2((q[1] - p[1]) * cos((p[0] * PI) / 180), q[0] - p[0]) * 180) / PI) + 360) % 360; };

  // The checks refuse anything under 0.02 square meters, so a very thin rod is drawn a little thicker.
  const LEAST = 0.0206, areaOf = (ring) => abs(ring.reduce((n, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return n + x * q - p * y; }, 0)) / 2;
  const add = (ring, base, top, wall, { roof, rise = 0, toward, ridge, roofColor = wall, windows = "none" } = {}) => {
    const size = areaOf(ring), [mx, my] = [0, 1].map((k) => ring.reduce((n, p) => n + p[k], 0) / ring.length), grow = size < LEAST ? sqrt(LEAST / size) : 1;
    const own = ring.map(([x, y]) => [mx + (x - mx) * grow, my + (y - my) * grow]), section = { outline: own.map(spot), ...(base > 0 && { base: cm(base) }), top: cm(top), wall, roofColor, windows };
    // Where it starts below zero, for a site that counts its heights from somewhere above the ground, and its corners and the way it slopes in meters on the building's own grid. None of this is written to the file.
    Object.defineProperties(section, { from: { value: base }, ring: { value: own }, toward: { value: toward } });
    if (roof) Object.assign(section, { roof, roofHeight: min(cm(rise), floor((section.top - (section.base ?? 0)) * 100 + 1e-6) / 100, section.top - (section.base ?? 0)), ...(toward && { slopeToward: bearing(toward) }), ...(ridge && { ridge }) });
    out.push(section);
  };
  const block = (x0, x1, y0, y1, base, top, wall, more) => add(rect(x0, x1, y0, y1), base, top, wall, more);
  /** A flat sloping roof over any outline. `up` gives its height at a spot. */
  const plane = (ring, base, up, wall, roofColor) => {
    const [x, y] = [0, 1].map((k) => ring.reduce((n, p) => n + p[k], 0) / ring.length), o = up([x, y]), g = [up([x + 0.01, y]) - o, up([x, y + 0.01]) - o], ups = ring.map(up), top = max(...ups), rise = top - min(...ups);
    add(ring, base ?? top - rise - 0.15, top, wall, rise > 0.02 ? { roof: "slope", rise, toward: [-g[0], -g[1]], roofColor } : { roofColor });
  };
  /** A round or many-sided shape. */
  const ring = (x, y, r, sides = 8, from = PI / sides) => Array.from({ length: sides }, (_, i) => [x + r * cos(from + (i * 2 * PI) / sides), y + r * sin(from + (i * 2 * PI) / sides)]);

  /** A wall from `a` to `b`, as seen from outside with `a` on the left. u runs to the right along it, z is the height and d is how far something stands out. */
  const wall = (a, b) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [t[1], -t[0]];
    const at = (u, d) => [a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d], deep = (u0, u1, d, back) => (back === INTO ? min(back, max(-0.6, d - LEAST / (u1 - u0))) : back);
    // A strip on the wall reaches a little way into it, and a narrow one reaches farther.
    const thin = (u0, u1, d, set) => { const back = deep(u0, u1, d, set); return [at(u0, d), at(u1, d), at(u1, back), at(u0, back)]; };
    const f = {
      long, at,
      box(u0, u1, z0, z1, d, color, { back = INTO, ...more } = {}) {
        if (u1 - u0 <= 0.02 || z1 - z0 <= 0.02) return;
        // A rod that stands free stays as narrow as it can when seen from the front.
        const w = max(u1 - u0, 0.075), deeper = max(0, LEAST / w - (d - back)) / 2, wider = (w - (u1 - u0)) / 2;
        if (back !== INTO && (u1 - u0) * (d - back) < LEAST) add(thin(u0 - wider, u1 + wider, d + deeper, back - deeper), z0, z1, color, more);
        else add(thin(u0, u1, d, back), z0, z1, color, more);
      },
      /** A strip whose top runs from `zl` on the left to `zr` on the right. */
      lean(u0, u1, z0, zl, zr, d, color, { back = INTO, windows } = {}) {
        if (abs(zl - zr) < 0.015) return f.box(u0, u1, z0, (zl + zr) / 2, d, color, { back, windows });
        add(thin(u0, u1, d, back), min(z0, zl, zr), max(zl, zr), color, { roof: "slope", rise: abs(zl - zr), toward: zl > zr ? t : [-t[0], -t[1]], windows });
      },
      /** A top that slopes away from the wall, such as the cap of a buttress or a window ledge. */
      cap(u0, u1, z0, z1, d, color, { back = 0, ...more } = {}) { add(thin(u0, u1, d, back), z0 - 0.02, z1, color, { roof: "slope", rise: z1 - z0, toward: n, ...more }); },
      /** A straight bar at any angle, `thick` from edge to edge, in steps too small to see. */
      bar(u0, z0, u1, z1, thick, d, color, { step = 0.3, back } = {}) {
        const du = u1 - u0, dz = z1 - z0, l = hypot(du, dz);
        if (abs(du) < 0.02) return f.box(u0 - thick / 2, u0 + thick / 2, min(z0, z1), max(z0, z1), d, color, { back });
        if (abs(du) < thick * 0.8 || abs(dz / du) > 2.2) {
          const k = max(1, ceil(l / step)), w = (thick * l) / max(abs(dz), 0.01) / 2;
          for (let i = 0; i < k; i++) { const u = u0 + (du * (i + 0.5)) / k; f.box(u - w, u + w, min(z0 + (dz * i) / k, z0 + (dz * (i + 1)) / k), max(z0 + (dz * i) / k, z0 + (dz * (i + 1)) / k), d, color, { back }); }
          return;
        }
        if (du < 0) return f.bar(u1, z1, u0, z0, thick, d, color, { step, back });
        const k = max(1, ceil(l / step)), h = (thick * l) / du / 2;
        for (let i = 0; i < k; i++) { const [p, q] = [i / k, (i + 1) / k], [zl, zr] = [z0 + dz * p + h, z0 + dz * q + h]; f.lean(u0 + du * p, u0 + du * q, (zl + zr) / 2 - h * 2, zl, zr, d, color, { back }); }
      },
      /** Anything under a curve: `up` gives its height at u. */
      under(u0, u1, z0, up, n, d, color, more) { for (let i = 0; i < n; i++) { const [p, q] = [u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n]; f.lean(p, q, z0, up(p), up(q), d, color, more); } },
      /** An opening with a round or pointed top. The sides are straight up to `spring`, and `apex` is its highest point. */
      arch(u, w, z0, spring, apex, d, color, { n = 8, ...more } = {}) {
        if (spring > z0) f.box(u - w / 2, u + w / 2, z0, spring, d, color, more);
        f.under(u - w / 2, u + w / 2, spring, (x) => spring + archUp(x - u, w / 2, apex - spring), n, d, color, more);
      },
      /** Circles inside each other, from the widest to the smallest, as [radius, color]. Over the middle the smaller ones lie in front. Under it the wider ones do, each cut out along its curve, because a section can only slope along its top. */
      circles(u, z, list, around, d, { n = 16 } = {}) {
        const step = 0.02;
        list.forEach(([r, color], i) => f.under(u - r, u + r, z, (x) => z + sqrt(max(0, r * r - (x - u) ** 2)), n, d + step * (i + 1), color));
        const last = list.at(-1);
        f.box(u - last[0], u + last[0], z - last[0], z, d + step, last[1]);
        for (let i = list.length - 1; i >= 0; i--) {
          const r = list[i][0], [out, color] = i ? list[i - 1] : [r, around], at = d + step * (list.length - i + 1);
          f.under(u - r, u + r, z - out, (x) => z - sqrt(max(0, r * r - (x - u) ** 2)), n, at, color);
          for (const s of [-1, 1]) f.box(u + (s * (r + out)) / 2 - (out - r) / 2, u + (s * (r + out)) / 2 + (out - r) / 2, z - out, z, at, color);
        }
      },
      /** A round disc: slopes over its middle and small steps under it. */
      disc(u, z, r, d, color, n = 8) {
        f.under(u - r, u + r, z, (x) => z + sqrt(max(0, r * r - (x - u) ** 2)), n, d, color);
        for (let i = 0; i < n; i++) { const x = -r + ((i + 0.5) * 2 * r) / n; f.box(u - r + (i * 2 * r) / n, u - r + ((i + 1) * 2 * r) / n, z - sqrt(r * r - x * x), z, d, color); }
      },
      /** A ring of straight bars. */
      hoop(u, z, r, thick, d, color, n = 24) { for (let i = 0; i < n; i++) { const [p, q] = [(i * 2 * PI) / n, ((i + 1) * 2 * PI) / n]; f.bar(u + r * cos(p), z + r * sin(p), u + r * cos(q), z + r * sin(q), thick, d, color, { step: 0.4 }); } },
      triangle(u0, u1, z0, z1, d, color, { back = INTO } = {}) { add(thin(u0, u1, d, back), z0, z1, color, { roof: "gable", rise: z1 - z0 - 0.02, ...(u1 - u0 > d - back && { ridge: "short" }) }); },
    };
    return f;
  };
  return { out, add, block, plane, ring, wall };
}

/** How high an arch stands over its springing line, `x` from its middle. It is round when `rise` is half its width, pointed when it is higher and flat when it is lower. */
export function archUp(x, half, rise) {
  const a = min(abs(x), half);
  if (rise < half) { const r = (half * half + rise * rise) / (2 * rise); return sqrt(max(0, r * r - a * a)) - (r - rise); }
  const r = (half * half + rise * rise) / (2 * half);
  return sqrt(max(0, r * r - (a + r - half) ** 2));
}
