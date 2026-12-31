// What the drawings of the Bewegungspark in Oelde share: its measured outlines, the heights of its ground, and a way between its own meters and the map's.
// Park meters run east and south from a point 1100 m east and 400 m south of the city's center, so that the numbers stay short.
import { readFileSync } from "node:fs";

const { ceil, floor, hypot, max, min } = Math;
export const DATA = JSON.parse(readFileSync(new URL("oelde-park.json", import.meta.url), "utf8"));
export const FOLDER = new URL("../../../places/de/oelde/", import.meta.url).pathname, SCENE = `${FOLDER}scene.json`, CENTER = [51.8256, 8.1443], KY = 111320, KX = KY * Math.cos((CENTER[0] * Math.PI) / 180);
const [EAST, SOUTH] = [1100, 400];
/** Between park meters and meters east and north of the city's center. */
export const mapOf = ([x, y]) => [x + EAST, -y - SOUTH], parkOf = ([e, n]) => [e - EAST, -n - SOUTH];

/** Heights are kept as changes from one spot to the next, in centimeters above the map's zero. */
const grid = (g) => { let sum = 0; return { ...g, high: g.heights.map((step) => (sum += step)) }; };
const read = ({ high, x: x0, y: y0, step, across }, x, y) => {
  const c = max(0, min(across - 1.001, (x - x0) / step)), r = max(0, min(high.length / across - 1.001, (y - y0) / step)), i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i;
  return ((high[k] * (1 - u) + high[k + 1] * u) * (1 - v) + (high[k + across] * (1 - u) + high[k + across + 1] * u) * v) / 100;
};
/** The pump track, measured more finely than the rest of the park (oelde-pump.json). */
export const PUMP = JSON.parse(readFileSync(new URL("oelde-pump.json", import.meta.url), "utf8"));
const wide = grid(DATA.ground), track = grid(PUMP.ground), far = [track.x + (track.across - 1) * track.step, track.y + (track.high.length / track.across - 1) * track.step];
/** The same, but flat in both halves of every square, as the drawn asphalt is. So a line painted on it never sinks in, not even on the sharp edge of a bank. */
const flat = ({ high, x: x0, y: y0, step, across }, x, y) => {
  const c = max(0, min(across - 1.001, (x - x0) / step)), r = max(0, min(high.length / across - 1.001, (y - y0) / step)), i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i;
  return (u + v <= 1 ? high[k] * (1 - u - v) + high[k + 1] * u + high[k + across] * v : high[k + across + 1] * (u + v - 1) + high[k + 1] * (1 - v) + high[k + across] * (1 - u)) / 100;
};
const on = (g) => (x, y) => (x > track.x && y > track.y && x < far[0] && y < far[1] ? flat(g, x, y) : read(wide, x, y));
/** The measured ground in meters above the map's zero. */
export const heights = on(track);
/** The pump track with every second height, for phones. */
export const COARSE = { step: track.step * 2, heights: on({ ...track, step: track.step * 2, across: ceil(track.across / 2), high: track.high.filter((_, i) => i % track.across % 2 === 0 && floor(i / track.across) % 2 === 0) }) };
export const inside = (p, [x, y]) => { let is = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) is = !is; return is; };
/** How far a spot is from an outline. */
export const edgeOf = (p, [x, y]) => min(...p.map(([a, b], i) => { const [c, d] = p[(i + 1) % p.length], t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return hypot(x - a - (c - a) * t, y - b - (d - b) * t); }));
/** Flat outlines: the light paving, the dark one in the east and west, gray pads, strips of grass pavers, the red floor for exercises, both streetball courts, the wood chips under the boulders, the pads beside them, and the beds with how many tufts of grass each holds and the share of tall ones. */
export const KHAKI = [[41, 68.6], [43.7, 62.2], [54.8, 63.3], [56, 69.1], [56, 75.2], [41, 75.2]], BLUE = [[41, 75.2], [56, 75.2], [56, 80], [55.3, 87], [43.3, 86.8], [41, 80.3]];
export const FITNESS = [[60.5, 69.2], [68.4, 71.4], [70.9, 74], [66.4, 79.4], [58.5, 79.5], [58.1, 72.1]];
export const LIGHT = [[43.7, 62], [41.6, 61.5], [38.5, 65.5], [37.3, 68.5], [38.8, 75], [37.7, 81.5], [41.9, 89.4], [48.2, 89.2], [58.1, 93.4], [59, 99.4], [61.3, 101.7], [62.3, 93.8], [58.2, 88.9], [58.8, 81], [58.3, 79.5], [58.1, 72.1], [60.5, 69.2], [68.4, 71.4], [71.1, 73.7], [75.8, 76.8], [80.1, 76], [85.5, 78], [85.3, 79], [94, 82], [94.6, 83.3], [92, 96.1], [97.1, 92.1], [97.3, 81.7], [100.8, 80.2], [105.7, 84.9], [105.4, 87.1], [110.8, 91.7], [116.4, 87.2], [103.8, 76.3], [105.4, 72], [103.1, 71.4], [100, 74], [99, 76.6], [97, 79], [88.6, 76.2], [86, 74.9], [60.4, 65.4], [55.8, 64.1], [54.8, 63.4], [56, 69.1], [56, 80], [55.3, 87], [43.3, 86.8], [41, 80.3], [41, 68.6]];
export const EASTERN = [[85.3, 79], [94, 82], [94.6, 83.3], [92, 96.1], [91, 100], [86.5, 103.7], [83.5, 102.5], [83, 94.6], [86.6, 93.7], [87.3, 85], [84.8, 81.4]], WESTERN = [[62.4, 93.8], [66.2, 89.7], [68.6, 91.2], [67.8, 92.6], [66.2, 97.2], [72.8, 104.3], [72.3, 106.8], [71.7, 108.1], [61.3, 104.2]];
export const GRAY = [[[87.4, 71.2], [89.1, 71.7], [88.5, 76.1], [86.1, 74.9]], [[56.7, 59.8], [60.7, 61.1], [60.3, 65.4], [55.8, 64.1]], [[43.7, 52.9], [46.5, 54.6], [44.1, 61.9], [41.6, 61.4], [40.9, 58.6]]];
export const VERGE = [[[105.4, 87.1], [106.1, 86.7], [111.4, 91.2], [110.8, 91.8]], [[103.8, 76.3], [104.3, 75.8], [117, 86.7], [116.4, 87.2]], [[110.8, 91.8], [116.4, 87.2], [115.8, 86.7], [110.3, 91.2]]];
export const CHIPS = [[115.8, 54.6], [120.5, 58], [122.2, 60.5], [112.9, 70.1], [107.6, 68.3], [109.5, 63.5]], REST = [[107.6, 68.3], [112.9, 70.1], [116.8, 66.8], [118.5, 69.2], [115.7, 73.2], [107.8, 70.6]], PING = [[114.4, 78.8], [118.2, 75.2], [121.9, 78.1], [117.7, 81.9]];
export const BEDS = [
  { ring: [[58.9, 81], [66.4, 80.6], [71.2, 74.5], [75.1, 76.9], [73.3, 81], [67.6, 89], [66.2, 89.3], [62.3, 93.4], [58.5, 88.6]], many: 170, tall: 0.12 },
  { ring: [[89.5, 72.4], [97.4, 75], [98.4, 76.6], [97, 78.4], [89.2, 75.8]], many: 46, tall: 0.1 },
  { ring: [[97.8, 91.2], [97.8, 82.1], [100.8, 80.8], [104.8, 84.6], [104.4, 88], [101.8, 90.6]], many: 100, tall: 0.14 },
  { ring: [[43.8, 89.8], [48.3, 89.7], [57.8, 93.9], [58.7, 99.8], [55, 99.8], [49, 98], [45, 94]], many: 100, tall: 0.1 },
];
/** Young trees that are held by three stakes. The trees themselves stand in extras/bewegungspark-oelde.json, so change both. */
export const YOUNG = [[63, 83.6], [61.7, 87.7], [66.1, 86.4], [71, 78.6], [101.3, 87.4], [47.5, 59], [53.3, 60.3]];
/** The surfaces with a shape of their own, which are drawn over the ground: the yellow parkour floor, and the pump track with the grass between and around its lanes. Each is an outline and its holes. */
export const AREAS = [[DATA.areas.yellow], [PUMP.around]];
/** Every other floor. The ground goes under these too, so that they meet the yellow floor without a step. */
export const FLOORS = [LIGHT, EASTERN, WESTERN, ...GRAY, ...VERGE, FITNESS, KHAKI, BLUE, CHIPS, REST, PING, ...BEDS.map((b) => b.ring)].map((ring) => [ring]);
export const within = ([ring, ...holes], p) => inside(ring, p) && !holes.some((h) => inside(h, p));
/** The fences around the ball court, from corner to corner, and how far along its last side the open gate begins and ends, and the closed one ends. Then those between and beside the streetball courts. */
export const PITCH = { corners: [[51, 50.4], [65.4, 12], [112, 29.8], [97.4, 67.8]], gates: [0.826, 0.862, 0.899], high: 3 }, COURTS = { lines: [[[40.95, 75.15], [56.1, 75.15]], [[40.95, 63.4], [40.95, 80.1]], [[56.15, 63.3], [56.15, 80]]], high: 4.4 };
/** A spot between two others. */
export const partWay = ([a, b], t) => [0, 1].map((j) => a[j] + (b[j] - a[j]) * t);
