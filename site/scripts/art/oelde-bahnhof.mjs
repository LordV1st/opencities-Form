// The station building of Oelde, and the glass shelter on platform 5. oelde.mjs writes both.
// The state's 3D model (LoD2, Geobasis NRW) gives the outlines and the heights of eaves and ridges, its aerial photo of March 2026 how the roofs meet, and open photos the walls. The hall on the ground floor is open, so people can walk from the forecourt to the passage under the tracks. Where its rooms begin is an estimate.
import { toGrid } from "../../../packages/opencities/src/builder/nrw.mjs";
import { building } from "./oelde-tools.mjs";

const { atan2, max, min, PI, round } = Math;
// The same frame as the platforms: u runs along them toward the east, v across toward the north. See FRAME in oelde-station.mjs.
const KY = 111320, KX = KY * Math.cos((51.8256 * PI) / 180), TURN = (14.6 * PI) / 180, gridAt = (u) => toGrid([8.1443 + (-100 + u * Math.cos(TURN)) / KX, 51.8256 + (396 + u * Math.sin(TURN)) / KY]);
const own = () => { const [a, b] = [gridAt(0), gridAt(200)]; return building(a[0], a[1], (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI); };
const APRICOT = "#efc391", WHITE = "#f0eee8", SHADE = "#d5d1c7", PLINTH = "#b9b3a7", TILE = "#5a4c45", LEAD = "#a9aeb2", SLATE = "#868b90", PANE = "#47525b", SASH = "#f6f5f1", BRICK = "#8d4a3b", GRAVEL = "#8f8d88", SHUTTER = "#e6e6df", DOOR = "#6d7378";
/** The state's model counts from 25.82 m above the map's zero. The first section below stands on ground this high, and the site counts from there. */
const GROUND = 25.84, LIFT = 25.82 - GROUND;

export function bahnhof() {
  const b = own(), { block, plane, add } = b, up = (z) => max(0.03, z + LIFT);
  // One strip of plinth stands on the lowest ground. All else is counted from it, though the bank behind the house is three meters higher.
  block(42.2, 43.15, -31.95, -31.66, 0, up(0.9), PLINTH);
  const body = (u0, u1, v0, v1, z0, z1, color = APRICOT, more) => block(u0, u1, v0, v1, up(z0), up(z1), color, more);
  body(23.7, 31, -48.2, -23.5, 0, 8.2); body(31, 43.15, -31.66, -23.5, 0, 7.5); body(0.2, 7.42, -48.2, -44.9, 0, 7.6); body(-7.4, 1.4, -44.3, -33.5, 0, 7.4); body(1.4, 7.42, -44.9, -33.5, 0, 7.6); body(1.4, 7.42, -33.5, -23.8, 0, 3.2);
  body(-9.5, 0.2, -47.8, -44.3, 0, 3.5, APRICOT, { roofColor: "#dedcd6" }); body(-12.6, -9.5, -47.8, -41.6, 0, 3.5, "#c9c5bb", { roofColor: "#9b9d9d" });
  // Over the hall and the way to the passage.
  body(7.42, 23.7, -44.9, -33.5, 3.1, 7.7); body(1.2, 23.7, -33.5, -23.7, 3.1, 4.0, "#d9d2c4", { roofColor: GRAVEL });
  body(18.5, 23.7, -44.9, -23.8, 0, 3.1); body(11.95, 18.5, -39.6, -23.8, 0, 3.1, "#e9e2d3"); body(7.42, 13.9, -44.9, -44.5, 0, 3.1); body(17.3, 18.5, -44.9, -44.5, 0, 3.1);
  for (const u of [9, 11.2]) for (const v of [-27.5, -30.8]) { body(u - 0.55, u + 0.55, v - 0.55, v + 0.55, 4.0, 4.28, "#cfd2d2"); body(u - 0.44, u + 0.44, v - 0.44, v + 0.44, 4.28, 4.38, "#b9ccd4", { windows: "glass" }); }

  /** A flat piece of roof through three or more corners, each with its height. */
  const roof = (color, ...spots) => {
    const [p, q, r] = spots, d1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], d2 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
    plane(spots.map((s) => [s[0], s[1]]), up(min(...spots.map((s) => s[2])) - 0.16), ([x, y]) => up(p[2] - (n[0] * (x - p[0]) + n[1] * (y - p[1])) / n[2]), WHITE, color);
  };
  // The east wing along the forecourt, the wing of the old signal box, the hall, and the west side with its own short wing.
  { const [a, c, e, f] = [[23.2, -48.7, 8.2], [31.5, -48.7, 8.2], [31.5, -22.95, 8.2], [23.2, -22.95, 8.2]], [s, n] = [[27.3, -44.5, 11.5], [27.3, -27.55, 11.5]]; roof(TILE, a, c, s); roof(TILE, c, e, n, s); roof(TILE, e, f, n); roof(TILE, f, a, s, n); }
  { const [s0, s1, n1, n0] = [[27.3, -32.2, 7.5], [43.65, -32.2, 7.5], [43.65, -22.95, 7.5], [27.3, -22.95, 7.5]], [r0, r1] = [[27.3, -27.57, 11.5], [39.55, -27.57, 11.5]]; roof(TILE, s0, s1, r1, r0); roof(TILE, n1, n0, r0, r1); roof(TILE, s1, n1, r1); }
  { const [r0, r1] = [[5.6, -39.1, 13.9], [25, -39.1, 13.9]]; roof(TILE, [0.3, -44.4, 7.7], [30.3, -44.4, 7.7], r1, r0); roof(TILE, [30.3, -33.8, 7.7], [5.6, -33.8, 7.7], r0, r1); roof(TILE, [30.3, -44.4, 7.7], [30.3, -33.8, 7.7], r1); }
  { const [r0, r1] = [[-3.2, -38.7, 13.4], [5.6, -38.7, 13.4]]; roof(TILE, [-8, -44.6, 7.4], [5.6, -44.6, 7.4], r1, r0); roof(TILE, [5.6, -33.1, 7.6], [-8, -33.1, 7.4], r0); roof(TILE, [5.6, -33.1, 7.6], r0, r1); roof(TILE, [-8, -33.1, 7.4], [-8, -44.6, 7.4], r0); }
  { const [a, c, s, n] = [[-0.2, -48.7, 7.6], [7.9, -48.7, 7.6], [3.85, -44.5, 11.3], [3.85, -41.2, 11.3]]; roof(TILE, a, c, s); roof(TILE, c, [7.9, -41.2, 7.6], n, s); roof(TILE, [-0.2, -41.2, 7.6], a, s, n); }
  // The corner between the two eastern wings has a roof of lead.
  add([[31, -34.2], [31.8, -34.2], [33.6, -32.4], [33.6, -31.6], [31, -31.6]], up(0), up(7.3), APRICOT); roof(LEAD, [30.2, -34.6, 7.4], [32, -34.6, 7.4], [34, -32.6, 7.4]); plane([[28.6, -28.9], [32, -34.7], [34.1, -32.5]], up(7.2), ([x, y]) => up(7.35 + max(0, (y + 34.7) * 0.42 + (34.1 - x) * 0.3)), LEAD, LEAD);
  // The chimney, and the roof lights.
  body(23.25, 24.15, -36, -35.1, 8, 13.4, BRICK); body(23.1, 24.3, -36.15, -34.95, 13.4, 13.55, "#6d6a66"); body(23.35, 24.05, -35.9, -35.2, 13.8, 13.9, "#4c4a48"); for (const x of [23.4, 23.94]) for (const y of [-35.85, -35.31]) body(x, x + 0.06, y, y + 0.06, 13.55, 13.8, "#4c4a48");
  // The porch over the entrance: a low hipped roof of slate on four posts, and a strip to both sides of it.
  { const e = 3.55, apex = [15.4, -46.1, 4.5], back = [15.4, -44.6, 4.5]; roof(SLATE, [12, -48.6, e], [18.8, -48.6, e], apex); roof(SLATE, [18.8, -48.6, e], [18.8, -44.6, e], back, apex); roof(SLATE, [12, -44.6, e], [12, -48.6, e], apex, back); body(12.05, 18.75, -48.55, -44.95, 3.3, 3.42, WHITE); for (const u of [12.4, 14.5, 16.3, 18.4]) body(u - 0.14, u + 0.14, -48.4, -48.12, 0, 3.32, WHITE); }
  body(7.9, 12, -45.6, -44.9, 3.25, 3.4, "#cfcfca"); body(18.8, 23.3, -45.6, -44.9, 3.25, 3.4, "#cfcfca");

  // The walls.
  const sash = (f, u, w, z0, z1, bars = w > 0.7) => {
    f.box(u - w / 2 - 0.16, u + w / 2 + 0.16, up(z0 - 0.02), up(z1 + 0.18), 0.05, WHITE); f.box(u - w / 2, u + w / 2, up(z0), up(z1), 0.07, SASH);
    const split = z0 + (z1 - z0) * 0.66, p = 0.07; for (const s of bars ? [-1, 1] : [0]) for (const [a, c] of [[z0 + p, split - 0.03], [split + 0.03, z1 - p]]) f.box(u + (s < 0 || !bars ? -w / 2 + p : 0.035), u + (s > 0 || !bars ? w / 2 - p : -0.035), up(a), up(c), 0.09, PANE, { windows: "glass" });
    f.box(u - w / 2 - 0.22, u + w / 2 + 0.22, up(z0 - 0.12), up(z0 - 0.02), 0.13, SHADE);
  };
  const door = (f, u, w, z1, glass = true) => { f.box(u - w / 2 - 0.2, u + w / 2 + 0.2, up(0.2), up(z1 + 0.22), 0.05, WHITE); f.box(u - w / 2, u + w / 2, up(0.2), up(z1), 0.07, glass ? SASH : DOOR); if (glass) for (const s of [-1, 1]) for (const [a, c] of [[0.75, z1 - 0.75], [z1 - 0.65, z1 - 0.08]]) f.box(u + (s < 0 ? -w / 2 + 0.08 : 0.05), u + (s < 0 ? -0.05 : w / 2 - 0.08), up(a), up(c), 0.09, PANE, { windows: "glass" }); };
  /** A base, a band between the floors, and a white cornice with small blocks under the eaves. */
  const bands = (f, eave, { low = true, belt = true, from = 0, to = f.long } = {}) => { if (low) f.box(from, to, up(0), up(0.95), 0.05, PLINTH); if (belt) f.box(from, to, up(3.85), up(4.08), 0.06, WHITE); f.box(from, to, up(eave - 0.62), up(eave - 0.3), 0.07, WHITE); f.box(from, to, up(eave - 0.14), up(eave), 0.3, WHITE); for (let u = from + 0.2; u < to - 0.1; u += 0.55) f.box(u, u + 0.2, up(eave - 0.3), up(eave - 0.14), 0.22, WHITE); };
  const upper = (f, list, w = 1.05) => { for (const u of list) sash(f, u, w, 4.85, 6.55); }, lower = (f, list, w = 1.05) => { for (const u of list) sash(f, u, w, 1.3, 3.2); };
  const even = (long, n, edge = 1.3) => Array.from({ length: n }, (_, i) => edge + ((long - 2 * edge) * (n === 1 ? 0.5 : i / (n - 1))));
  const front = b.wall([23.7, -48.2], [31, -48.2]); bands(front, 8.2); upper(front, even(front.long, 3)); door(front, 1.45, 1.5, 3.1); door(front, 3.65, 1.5, 3.1); lower(front, [5.95]);
  const court = b.wall([31, -48.2], [31, -34.2]); bands(court, 8.2); upper(court, even(court.long, 5)); lower(court, [1.3, 4.15, 9.8, 12.7]); door(court, 7, 1.5, 3.1);
  const south = b.wall([33.6, -31.66], [43.15, -31.66]); bands(south, 7.5); upper(south, even(south.long, 4)); lower(south, even(south.long, 4), 1.15);
  const east = b.wall([43.15, -31.66], [43.15, -23.5]); bands(east, 7.5); upper(east, even(east.long, 3)); lower(east, [1.3, 4.1]);
  // The side toward the tracks, where the signal box was: six windows of three widths, and a bay behind white shutters.
  const tracks = b.wall([43.15, -23.5], [23.7, -23.5]); bands(tracks, 7.5, { low: false, belt: false, to: 12.1 }); bands(tracks, 8.2, { low: false, belt: false, from: 12.1 }); tracks.box(0, 13.7, up(4.12), up(4.3), 0.07, WHITE);
  for (const [u, w] of [[2.4, 0.95], [4.9, 0.5], [6.4, 0.5], [8.15, 0.95], [10.1, 0.95], [12.2, 0.95]]) sash(tracks, u, w, 4.45, 6.1);
  tracks.box(13.8, 19.2, up(4.0), up(6.7), 0.55, SHUTTER); tracks.box(13.7, 19.3, up(6.7), up(6.95), 0.65, WHITE); for (let z = 4.15; z < 6.6; z += 0.3) tracks.box(13.9, 19.1, up(z), up(z + 0.04), 0.57, "#cfcfc7");
  const west = b.wall([0.2, -48.2], [7.42, -48.2]); bands(west, 7.6); upper(west, even(west.long, 3)); lower(west, even(west.long, 3));
  const nook = b.wall([7.42, -48.2], [7.42, -44.9]); bands(nook, 7.6); upper(nook, [1.65]); lower(nook, [1.65]); const other = b.wall([23.7, -44.9], [23.7, -48.2]); bands(other, 8.2); upper(other, [1.65]); lower(other, [1.65]);
  const hall = b.wall([7.42, -44.9], [23.7, -44.9]); bands(hall, 7.7, { low: false }); upper(hall, even(hall.long, 6)); lower(hall, [1.2, 3.2, 13.1, 15.1]); hall.box(0, 6.4, up(0), up(0.95), 0.05, PLINTH); hall.box(11.1, hall.long, up(0), up(0.95), 0.05, PLINTH); for (const u of [6.48, 8.2, 9.88]) hall.box(u - 0.06, u + 0.06, up(2.55), up(3.1), 0.04, SASH); hall.box(6.45, 9.9, up(2.5), up(2.6), 0.05, SASH);
  const gable = b.wall([-7.4, -33.5], [-7.4, -44.3]); bands(gable, 7.4); upper(gable, even(gable.long, 3)); lower(gable, [1.6, 9]);
  const flat = b.wall([-9.5, -47.8], [0.2, -47.8]); flat.box(0, flat.long, up(0), up(0.95), 0.05, PLINTH); flat.box(0, flat.long, up(3.2), up(3.5), 0.12, WHITE); lower(flat, [1.6, 3.9, 6.2, 8.4]); const above = b.wall([-7.4, -44.3], [0.2, -44.3]); bands(above, 7.4, { low: false, belt: false }); upper(above, even(above.long, 3));
  const back = b.wall([23.7, -33.5], [-7.4, -33.5]); bands(back, 7.6, { low: false, belt: false }); upper(back, even(back.long, 9));
  return {
    id: "r1583589", name: "Bahnhof Oelde",
    shapeSources: ["https://www.opengeodata.nrw.de/produkte/geobasis/3dg/lod2_gml/lod2_gml/", "https://www.opengeodata.nrw.de/produkte/geobasis/lusat/akt/dop/dop_jp2_f10/", "https://www.openstreetmap.org/relation/1583589", "https://www.openstreetmap.org/way/112964080", ...["Bushaltestelle_Bahnhof,_1,_Oelde,_Landkreis_Warendorf.jpg", "Bahnhof,_1,_Oelde,_Landkreis_Warendorf.jpg", "Bahnhof_Oelde.jpg"].map((f) => `https://commons.wikimedia.org/wiki/File:${f}`)],
    notes: "No published height was found, so none is given as a fact. Eaves and ridges follow the state's 3D model (LoD2), counted from the forecourt, and the way the roofs meet its aerial photo of March 2026. The side toward the tracks, the colors and the white cornice are read from open photos. The windows of the other sides, the depth of the hall and its open entrance are estimates.",
    sections: b.out,
  };
}

/** The shelter on platform 5. The map has its outline, and without this it would stand there as a small house. */
export function wartehaus() {
  const b = own(), { block } = b, u0 = -15.45, u1 = -9.3, v0 = 15.95, v1 = 17.95, GLASS = "#b9cbd0", POST = "#8c9094";
  block(u0, u1, v0, v1, 0, 0.04, "#8a8b8c");
  for (const u of [u0, (u0 + u1) / 2 - 0.08, u1 - 0.16]) for (const v of [v0, v1 - 0.16]) block(u, u + 0.16, v, v + 0.16, 0.04, 2.45, POST);
  block(u0, u1, v1 - 0.09, v1 - 0.03, 0.2, 2.4, GLASS, { windows: "glass" }); for (const u of [u0 + 0.03, u1 - 0.09]) block(u, u + 0.06, v0, v1, 0.2, 2.4, GLASS, { windows: "glass" });
  for (const [a, c] of [[u0, u0 + 2.1], [u1 - 2.1, u1]]) block(a, c, v0 + 0.03, v0 + 0.09, 0.2, 2.4, GLASS, { windows: "glass" });
  block(u0 - 0.2, u1 + 0.2, v0 - 0.25, v1 + 0.2, 2.45, 2.65, "#eef0f0");
  return { id: "w1067671347", name: "Wartehaus Gleis 5", shapeSources: ["https://www.openstreetmap.org/way/1067671347", "https://commons.wikimedia.org/wiki/File:Bahnhof,_2,_Oelde,_Landkreis_Warendorf.jpg"], notes: "The outline is OpenStreetMap's. The height, the posts and the glass are estimated from an open photo of the platform.", sections: b.out };
}
