// What the schools and kindergartens of Oelde share. Each site has its own grid, in meters from one spot, and every building on it is drawn in that grid.
// Heights are meters above one level of the site, given as meters above the sea. Before a building is saved, they are moved to the level that the viewer puts it on, so a building, its neighbors and the yard fit together on a slope.
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { fromGrid } from "../../../packages/opencities/src/builder/nrw.mjs";
import { house, MESH, PANE } from "./oelde-altstadt.mjs";

const { PI, abs, ceil, cos, hypot, max, min, round, sin } = Math;
const FOLDER = new URL("../../../places/de/oelde/", import.meta.url).pathname, CENTER = [51.8256, 8.1443], KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
// The finer ground of relief.json, where the place and the builder have it.
const finer = await import("../../../packages/opencities/src/builder/relief.mjs").catch(() => null);
let level;
/** The ground as the viewer draws it, in meters above the sea, at a latitude and longitude. */
export const seaLevel = ([lat, lon]) => { if (!level) { const hills = finer ? finer.hillsIn(FOLDER) : JSON.parse(readFileSync(`${FOLDER}scene.json`, "utf8")).hills, ground = groundOf(hills); level = (e, n) => hills.low + ground(e, -n); } return level((lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY); };
const cm = (v) => round(v * 100) / 100;

export const WHITE = "#eeeeea", GLASS = PANE, GRAVEL = "#a3a19b", FELT = "#5c5e5f", STEEL = "#8f9497", LAWN = "#7f8f55";
/** What every drawing here says about its heights. */
export const HEIGHTS = "No published height was found, so none is given as a fact. Heights, roofs and the places of the windows are measured in the state's 3D mesh of June 2024 and its aerial photos (Geobasis NRW).";

/** An outline moved `by` meters inward. Its corners run counterclockwise. */
export const inset = (ring, by) => ring.map((p, i) => {
  const a = ring.at(i - 1), b = ring[(i + 1) % ring.length], side = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]), t = [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; return { t, at: [u[0] - t[1] * by, u[1] + t[0] * by] }; }, [q, r] = [side(a, p), side(p, b)], turn = q.t[0] * r.t[1] - q.t[1] * r.t[0];
  if (abs(turn) < 0.05) return r.at;
  const k = ((r.at[0] - q.at[0]) * r.t[1] - (r.at[1] - q.at[1]) * r.t[0]) / turn;
  return [q.at[0] + q.t[0] * k, q.at[1] + q.t[1] * k];
});

/** A site: `east`, `north` on the state's grid (UTM 32), the turn of its x axis from east toward north in degrees, and the level that heights count from, in meters above the sea. */
export function site(east, north, turn, sea) {
  const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), spot = ([x, y]) => [east + x * c - y * s, north + x * s + y * c];
  return {
    spot,
    /** Latitude and longitude of a spot on the site. */
    earth: (p) => fromGrid(...spot(p)).reverse(),
    ground: (p) => seaLevel(fromGrid(...spot(p)).reverse()) - sea,
    draw: () => drawing(spot, turn, sea),
  };
}

function drawing(spot, turn, sea) {
  const outs = [];
  /** A grid inside the site's grid, turned by `by` degrees around a spot, for wings that stand at an angle or have their ridge along x. */
  const grid = (x = 0, y = 0, by = 0) => {
    const b = house(...spot([x, y]), turn + by);
    outs.push(b.out);
    const walls = b.wall;
    const wall = (p, q) => {
      const f = walls(p, q);
      /** The same window at several places. */
      f.wins = (us, w, z0, z1, o) => { for (const u of us) f.win(u, w, z0, z1, o); };
      /** A flat field, such as a panel, a band of plaster or a fascia. */
      f.panel = (u0, u1, z0, z1, color, d = 0.03, more) => f.box(u0, u1, z0, z1, d, color, more);
      /** A pillar that stands free in front of the wall. */
      f.post = (u, d, z0, z1, color, r = 0.12, sides = 8) => b.add(b.ring(...f.at(u, d), r, sides), z0, z1, color);
      /** A canopy: a flat slab in front of the wall, with a fascia. */
      f.canopy = (u0, u1, z, out, color, { thick = 0.22, top = color } = {}) => b.add([f.at(u0, out), f.at(u1, out), f.at(u1, -0.1), f.at(u0, -0.1)], z - thick, z, color, { roofColor: top });
      /** Steps up to a door, `high` meters in all. */
      f.steps = (u0, u1, high, n, color, { deep = 0.32, landing = 1.2, from = 0 } = {}) => { for (let i = 0; i < n; i++) f.box(u0, u1, from, from + (high * (n - i)) / n, landing + deep * i, color); };
      f.rail = (u0, d0, u1, d1, z0, z1, high, color, { every = 1.4 } = {}) => {
        const [p, q] = [f.at(u0, d0), f.at(u1, d1)], long = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, ceil(long / every)), t = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
        for (let i = 0; i <= n; i++) { const k = i / n, x = p[0] + (q[0] - p[0]) * k, y = p[1] + (q[1] - p[1]) * k, z = z0 + (z1 - z0) * k; b.block(x - 0.08, x + 0.08, y - 0.08, y + 0.08, z, z + high, color); }
        const g = wall(p, q); g.bar(0, z0 + high, long, z1 + high, 0.08, 0.04, color, { back: -0.24, step: 2 }); void t;
      };
      /** Words in plain capital letters, as they hang on many of these walls. */
      f.words = (text, u, z, high, color, { d = 0.05, back, wide = 0.6, thick = high * 0.14, gap = 0.28 } = {}) => {
        let x = u;
        for (const c of text) { for (const [a, b, e, g] of CAPITALS[c] ?? []) f.bar(x + a * high * wide, z + b * high, x + e * high * wide, z + g * high, thick, d, color, { step: 1, back }); x += high * wide * (c === " " ? 0.7 : c === "I" ? 0.35 + gap : 1 + gap); }
        return x - high * wide * gap;
      };
      return f;
    };
    /** The walls of a building with a flat roof and a raised edge around it. */
    const flat = (ring, top, color, { base = 0, roof = GRAVEL, edge = color, high = 0.3, fascia = high + 0.08, out = 0.04, thick = 0.3 } = {}) => {
      b.add(ring, base, top - high, color, { roofColor: roof });
      if (edge) ring.forEach((p, i) => { const f = walls(p, ring[(i + 1) % ring.length]); f.box(-out, f.long + out, top - fascia, top, out, edge, { back: -thick }); });
    };
    /** Roof lights: a white curb with a pane on top. */
    const lights = (spots, w, d, z, { curb = "#d9dad8", glass = "#a9b6bd", high = 0.28 } = {}) => { for (const [x, y] of spots) { b.block(x - w / 2, x + w / 2, y - d / 2, y + d / 2, z - 0.1, z + high, curb); b.add([[x - w / 2 + 0.1, y - d / 2 + 0.1], [x + w / 2 - 0.1, y - d / 2 + 0.1], [x + w / 2 - 0.1, y + d / 2 - 0.1], [x - w / 2 + 0.1, y + d / 2 - 0.1]], z + high - 0.05, z + high + 0.06, glass, { windows: "glass" }); } };
    /** Walls under a roof with its ridge along y. `left` and `right` are the heights of its two eaves at the walls x0 and x1, `eaves` is how far it reaches past them, and `out` how far past the gables at y0 and y1, or 0 where another part of the building goes on. */
    const saddle = ({ x0, x1, y0, y1, wall: color, tile, tileRight = tile, left, right = left, top, ridge = (x0 + x1) / 2, eaves = 0.4, out = [0.25, 0.25], base = 0, gable = color, board = tile, step = 0.25 }) => {
      const fall = [(top - left) / (ridge - x0), (top - right) / (x1 - ridge)], L = (x) => left + (x - x0) * fall[0], R = (x) => right + (x1 - x) * fall[1];
      if (abs(left - right) < 0.3) b.block(x0, x1, y0, y1, base, min(left, right) - 0.1, color); else { b.block(x0, ridge, y0, y1, base, left - 0.1, color); b.block(ridge, x1, y0, y1, base, right - 0.1, color); }
      const side = (from, to, up, low, c) => b.plane([[min(from, to), y0], [max(from, to), y0], [max(from, to), y1], [min(from, to), y1]], low, ([x]) => up(x), gable, c);
      side(x0 - eaves, ridge, L, left - fall[0] * eaves - 0.18, tile); side(ridge, x1 + eaves, R, right - fall[1] * eaves - 0.18, tileRight);
      const spots = [[x0 - eaves, left - eaves * fall[0]], [ridge, top], [x1 + eaves, right - eaves * fall[1]]];
      if (out[0]) walls([0, y0], [1, y0]).verge(spots, out[0], board, tile, { step, thick: 0.2 });
      if (out[1]) walls([0, y1], [-1, y1]).verge(spots.map(([x, z]) => [-x, z]).reverse(), out[1], board, tile, { step, thick: 0.2 });
      return (x) => (x < ridge ? L(x) : R(x));
    };
    /** A grid inside this one. */
    const inner = (x2 = 0, y2 = 0, turned = 0) => { const a = (by * PI) / 180; return grid(x + x2 * cos(a) - y2 * sin(a), y + x2 * sin(a) + y2 * cos(a), by + turned); };
    return { ...b, wall, flat, lights, saddle, grid: inner };
  };
  return {
    ...grid(),
    /** The finished building. The viewer puts it on the mean ground under everything that starts on the ground, which on a slope would bury the lower doors. So only one small post, hidden in the wall at the lowest spot, starts there, and all heights are moved to fit it. */
    done({ id, name, photos = [], notes, facts }) {
      const all = outs.flat(), low = { h: Infinity };
      for (const { base, outline } of all) if (!base) outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length], n = ceil(hypot((q[1] - p[1]) * KX, (q[0] - p[0]) * KY) / 2); for (let k = 0; k < n; k++) { const at = p.map((v, j) => v + ((q[j] - v) * k) / n), h = seaLevel(at); if (h < low.h) Object.assign(low, { h, at, outline }); } });
      const mid = [0, 1].map((j) => low.outline.reduce((t, p) => t + p[j], 0) / low.outline.length), away = hypot((mid[1] - low.at[1]) * KX, (mid[0] - low.at[0]) * KY), foot = low.at.map((v, j) => v + ((mid[j] - v) * min(0.5, away)) / (away || 1)), r = 0.1;
      const post = { outline: [[-r, -r], [-r, r], [r, r], [r, -r]].map(([n, e]) => [foot[0] + n / KY, foot[1] + e / KX].map((v) => round(v * 1e8) / 1e8)), top: 0.6, wall: "#8a8a86", roofColor: "#8a8a86", windows: "none" };
      const shift = sea - post.outline.reduce((t, p) => t + seaLevel(p), 0) / 4;
      // A sill below zero stays where it is. Doors, posts and pipes reach the ground, because the map's ground can lie a little lower than the real one.
      const under = (s) => (s.from < 0 && (s.top - s.from < 2 || s.from + sea - seaLevel([0, 1].map((j) => s.outline.reduce((t, p) => t + p[j], 0) / s.outline.length)) > 0.75) ? s.from : -9);
      const sections = all.map((s) => ({ ...s, base: max(0.01, cm((s.base ?? under(s)) + shift)), top: cm(s.top + shift) })).filter((s) => s.top > s.base + 0.015).map((s) => { const room = s.top - s.base; return s.roofHeight > room ? { ...s, roofHeight: Math.floor(room * 100) / 100 } : s; });
      if (process.env.SHIFTS) console.log(`SHIFT ${id} ${sea - shift}`);
      return { id, name, ...(facts && { facts }), shapeSources: [...photos, `https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, MESH], notes: `${notes} ${HEIGHTS}`, sections: [post, ...sections] };
    },
  };
}

/** Capital letters as strokes [x0, y0, x1, y1], one high and one wide. */
const O = [[0.07, 0.08, 0.07, 0.92], [0.93, 0.08, 0.93, 0.92], [0.07, 0.93, 0.93, 0.93], [0.07, 0.07, 0.93, 0.07]];
const CAPITALS = {
  A: [[0.07, 0, 0.07, 0.92], [0.93, 0, 0.93, 0.92], [0.07, 0.93, 0.93, 0.93], [0.07, 0.45, 0.93, 0.45]], B: [...O, [0.07, 0.52, 0.93, 0.52]], C: [O[0], O[2], O[3]], D: O, E: [O[0], O[2], O[3], [0.07, 0.5, 0.75, 0.5]],
  G: [O[0], O[2], O[3], [0.93, 0.08, 0.93, 0.48], [0.5, 0.48, 0.93, 0.48]], H: [[0.07, 0, 0.07, 1], [0.93, 0, 0.93, 1], [0.07, 0.5, 0.93, 0.5]], I: [[0.12, 0, 0.12, 1]], K: [[0.07, 0, 0.07, 1], [0.12, 0.45, 0.9, 1], [0.35, 0.6, 0.95, 0]], L: [[0.07, 0, 0.07, 1], [0.07, 0.07, 0.9, 0.07]],
  M: [[0.07, 0, 0.07, 1], [0.93, 0, 0.93, 1], [0.07, 0.93, 0.93, 0.93], [0.5, 0.4, 0.5, 0.93]], N: [[0.07, 0, 0.07, 1], [0.1, 1, 0.9, 0], [0.93, 0, 0.93, 1]], O, R: [[0.07, 0, 0.07, 1], O[2], [0.07, 0.48, 0.93, 0.48], [0.93, 0.48, 0.93, 0.92], [0.4, 0.48, 0.95, 0]],
  S: [O[2], O[3], [0.07, 0.5, 0.93, 0.5], [0.07, 0.5, 0.07, 0.93], [0.93, 0.07, 0.93, 0.5]], T: [[0.5, 0, 0.5, 0.93], [0, 0.93, 1, 0.93]], U: [[0.07, 0.07, 0.07, 1], [0.93, 0.07, 0.93, 1], O[3]], V: [[0.05, 1, 0.5, 0], [0.5, 0, 0.95, 1]], "-": [[0.15, 0.5, 0.85, 0.5]],
};
