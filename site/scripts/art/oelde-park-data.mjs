// What the drawings of the Bewegungspark in Oelde share: its measured outlines, the heights of its ground, and a way between its own meters and the map's.
// Park meters run east and south from a point 1100 m east and 400 m south of the city's center, so that the numbers stay short.
import { readFileSync } from "node:fs";

const { floor, hypot, max, min } = Math;
export const DATA = JSON.parse(readFileSync(new URL("oelde-park.json", import.meta.url), "utf8"));
export const FOLDER = new URL("../../../places/de/oelde/", import.meta.url).pathname, SCENE = `${FOLDER}scene.json`, CENTER = [51.8256, 8.1443], KY = 111320, KX = KY * Math.cos((CENTER[0] * Math.PI) / 180);
const [EAST, SOUTH] = [1100, 400];
/** Between park meters and meters east and north of the city's center. */
export const mapOf = ([x, y]) => [x + EAST, -y - SOUTH], parkOf = ([e, n]) => [e - EAST, -n - SOUTH];

const G = DATA.ground, high = [];
G.heights.reduce((s, v, i) => (high[i] = s + v), 0);
/** The measured ground in meters above the map's zero. */
export function heights(x, y) {
  const c = max(0, min(G.across - 1.001, (x - G.x) / G.step)), r = max(0, min(high.length / G.across - 1.001, (y - G.y) / G.step)), i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * G.across + i;
  return ((high[k] * (1 - u) + high[k + 1] * u) * (1 - v) + (high[k + G.across] * (1 - u) + high[k + G.across + 1] * u) * v) / 100;
}
export const inside = (p, [x, y]) => { let is = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) is = !is; return is; };
/** How far a spot is from an outline. */
export const edgeOf = (p, [x, y]) => min(...p.map(([a, b], i) => { const [c, d] = p[(i + 1) % p.length], t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return hypot(x - a - (c - a) * t, y - b - (d - b) * t); }));
/** The surfaces with a shape of their own, which are drawn over the ground: the yellow parkour floor and the asphalt of the pump track. Each is an outline and its holes. */
export const AREAS = [[DATA.areas.yellow], [DATA.areas.asphalt, ...DATA.areas.islands]];
export const within = ([ring, ...holes], p) => inside(ring, p) && !holes.some((h) => inside(h, p));
