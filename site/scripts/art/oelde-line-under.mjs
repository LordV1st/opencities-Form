// Where streets and paths go under the railway in Oelde: the plates that carry the tracks, and the way through below them. The ground script opens these ways, and the drawing script builds the bridges.
// The plates are OpenStreetMap's outlines, or drawn from the street and the tracks where the map only knows a tunnel. How wide each way is comes from the state's 1 m heights, or from the plate where the survey shows the plate and not the street.
import { flat, hypot, inside, links, median, nearest, nodes, osm, ringOf, segment, survey } from "./oelde-line.mjs";

const { abs, max, min } = Math, way = (id) => osm.find((w) => w.type === "way" && w.id === id);
/** Each: a name, the street on the map, the plates on the map, how high something may be to fit through, and for a way whose sides the survey doesn't show, how wide it is to each side. */
const LIST = [
  ["Wirtschaftsweg am Hohen Hagen", 28172531, [], 2.3], ["Feldweg am Landhagen", 57184445, [], 2.1], ["Weg westlich der Ennigerloher Straße", 34307840, [647867544], 3.6], ["Ennigerloher Straße", 49163831, [], 4],
  ["Fußweg", 670397543, [], 2, 1.5], ["Grüner Weg", 36915376, [1348741547, 1348741548], 3.5, 2.7], ["Werner-Habig-Straße", 1348741628, [1348741596, 1348741597], 3.7, 4.2], ["Warendorfer Straße", 129485564, [1525236978, 1525236979]], ["Zur Axt", 25019162, [1525236967]],
  ["Wiedenbrücker Straße", 569919016, [], 2.7], ["Axtbach", 0, [1349022064]], ["Weg am Axtbach", 36914906, [1349022065], 2.8], ["Feldweg", 639695787, [1352608954], 3], ["Brocker Straße", 1076422200, [1334999004], 3.5],
];
/** The way that crosses under a plate that no street on the map goes under: along the ends of the plate. */
const along = (ring) => { let best = [0]; for (let i = 0; i < ring.length; i++) for (let j = i + 1; j < ring.length; j++) { const [a, b] = [ring[i], ring[j]], l = hypot(b[0] - a[0], b[1] - a[1]), n = nearest((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).link, d = [nodes[n.b].x - nodes[n.a].x, nodes[n.b].y - nodes[n.a].y], k = abs((d[0] * (b[0] - a[0]) + d[1] * (b[1] - a[1])) / hypot(...d) / l); if (k < 0.45 && l > best[0]) best = [l, a, b]; } return best.slice(1); };

export const crossings = LIST.map(([name, id, plates, clear, known]) => {
  let rings = plates.map((p) => ringOf(way(p).geometry));
  const line = id ? way(id).geometry.map(flat) : along(rings[0]), all = rings.flat(), middle = all.length ? [0, 1].map((k) => all.reduce((s, p) => s + p[k], 0) / all.length) : [0, 1].map((k) => (line[0][k] + line.at(-1)[k]) / 2);
  let best = [Infinity];
  line.forEach((p, i) => { if (i) { const [d, t] = segment(middle, line[i - 1], p); if (d < best[0]) best = [d, line[i - 1], p, t]; } });
  const [, a, b, t] = best, long = hypot(b[0] - a[0], b[1] - a[1]), sign = b[1] < a[1] ? -1 : 1, u = [((b[0] - a[0]) / long) * sign, ((b[1] - a[1]) / long) * sign], c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // Along the way from south to north, and to the right of it.
  const at = (s, d) => [c[0] + u[0] * s + u[1] * d, c[1] + u[1] * s - u[0] * d], to = (p) => [(p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1], (p[0] - c[0]) * u[1] - (p[1] - c[1]) * u[0]];
  // The tracks that cross it.
  const tracks = [];
  for (const l of links) { const [p, q] = [nodes[l.a], nodes[l.b]].map((n) => to([n.x, n.y])); if (p[1] > 0 !== q[1] > 0 && max(abs(p[0]), abs(q[0])) < 40) { const k = p[1] / (p[1] - q[1]), d = q[1] > p[1] ? 1 : -1; tracks.push({ s: p[0] + (q[0] - p[0]) * k, up: nodes[l.a].up + (nodes[l.b].up - nodes[l.a].up) * k, slant: ((q[0] - p[0]) * d) / ((q[1] - p[1]) * d) }); } }
  tracks.sort((p, q) => p.s - q.s);
  const rail = median(tracks.map((r) => r.up));
  let [s0, s1] = rings.length ? [min(...all.map((p) => to(p)[0])), max(...all.map((p) => to(p)[0]))] : [tracks[0].s - 3.1, tracks.at(-1).s + 3.1];
  // How far it is open to each side.
  const open = survey(...at((s0 + s1) / 2, 0)) < rail - 1.6 || rings.length > 1 && known === undefined, scan = (k) => { const found = []; for (let i = 2; i <= 8; i++) { const s = s0 + ((s1 - s0) * i) / 10, low = survey(...at(s, 0)); for (let d = 0.5; d < 24; d += 0.25) if (survey(...at(s, d * k)) > low + (rail - low) * 0.4) { found.push(d); break; } } return found.length ? median(found) : 6; };
  const left = known ?? max(1.2, scan(-1) - 0.35), right = known ?? max(1.2, scan(1) - 0.35);
  if (!rings.length) { const slant = median(tracks.map((r) => r.slant)); rings = [[[s0, -left - 0.8], [s1, -left - 0.8], [s1, right + 0.8], [s0, right + 0.8]].map(([s, d]) => at(s + slant * d, d))]; }
  const kept = (d) => max(-left + 0.45, min(right - 0.45, d));
  // Where the survey shows the street, its middle says how high it is, evened out along the way: at the walls the survey is bumpy. A wide way keeps its higher sidewalks, as far above the middle as they are along most of it.
  const half = min(1.6, left - 0.45, right - 0.45), middles = new Map(), middleAt = (i) => { if (!middles.has(i)) middles.set(i, median([-1, -0.5, 0, 0.5, 1].map((f) => survey(...at(i, f * half))))); return middles.get(i); };
  const evened = (i) => [-3, -2, -1, 0, 1, 2, 3].reduce((n, j) => n + middleAt(i + j), 0) / 7, mid = (s) => { const i = Math.floor(s); return evened(i) + (evened(i + 1) - evened(i)) * (s - i); };
  const sides = new Map(), aside = (i) => { if (!sides.has(i)) sides.set(i, left + right < 12 ? 0 : median(Array.from({ length: 9 }, (_, j) => { const s = s0 + ((s1 - s0) * (j + 1)) / 10; return survey(...at(s, kept(i))) - mid(s); }))); return sides.get(i); }, sideAt = (i) => (aside(i - 1) + 2 * aside(i) + aside(i + 1)) / 4;
  const low = (s, d) => { if (open) { const i = Math.floor(kept(d)); return mid(s) + sideAt(i) + (sideAt(i + 1) - sideAt(i)) * (kept(d) - i); } const k = max(0, min(1, (s - s0 + 2.5) / (s1 - s0 + 5))), [p, q] = [survey(...at(s0 - 2.5, kept(d) * 0.6)), survey(...at(s1 + 2.5, kept(d) * 0.6))]; return p + (q - p) * k; };
  const road = id ? { ...way(id).tags } : {}, street = low((s0 + s1) / 2, 0), under = min(rail - 0.62, max(street + (clear ? clear + 0.25 : 4.6), clear && clear < 3 ? 0 : rail - 1.5));
  return { name, rings, at, to, turn: (Math.atan2(u[1], u[0]) * 180) / Math.PI, s0, s1, left, right, rail, open, low, under, road, tracks };
});
/** Whether a spot is on a plate, or within a few meters of one. */
export const onPlate = (p, more = 0) => crossings.some((c) => c.rings.some((r) => inside(r, p) || (more && r.some((q, i) => segment(p, q, r[(i + 1) % r.length])[0] < more))));
