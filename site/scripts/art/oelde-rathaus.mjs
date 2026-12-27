// Draws the town hall of Oelde with everything around it, and puts it on the map as detailed models. Run it from the main folder:
//   node site/scripts/art/oelde-rathaus.mjs           all of it
//   node site/scripts/art/oelde-rathaus.mjs klinker   only one model, as named in MODELS below
// The heights come from the state's laser scan and 3D mesh. The walls follow photos that were only looked at and measured: every picture on them is drawn by code.
import { fileURLToPath } from "node:url";
import { arcs, boards, bricks, copper, folds, pantiles, pavers, relief, rgb, rooms, sandstone, slats } from "./oelde-rathaus-kit.mjs";
import { fromSvg, painted, putOnMap } from "./oelde-park-kit.mjs";
import { oldBuilding } from "./oelde-rathaus-alt.mjs";
import { courtyard, forecourt } from "./oelde-rathaus-hof.mjs";
import { rough, signs as boardsOf, twigs } from "./oelde-rathaus-things.mjs";
import { A, B, brickBuilding, copperBuilding } from "./oelde-rathaus-neu.mjs";

const SOURCE = "https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer";
const grit = (light, dark, k) => painted(256, 256, (u, v, i, j) => { const n = Math.sin(i * 12.9 + j * 78.2 + k) * 43758.5, r = n - Math.floor(n), m = Math.sin(((i >> 2) * 41.3 + (j >> 2) * 17.7 + k) * 3.1) * 9137.1, q = m - Math.floor(m), t = r * 0.5 + q * 0.5; return [...rgb(dark).map((c, e) => c + (rgb(light)[e] - c) * t), 110 + 140 * t]; });

/** Posters, signs and stickers. None copies a real one, and none shows a person. */
const signs = () => {
  const poster = (i, paper, ink, art) => `<g transform="translate(${i * 128})"><rect width="128" height="181" fill="${paper}"/>${art}<path d="M12 ${i % 2 ? 24 : 148}h${84 - i * 6}M12 ${i % 2 ? 36 : 160}h${60 + i * 5}" stroke="${ink}" stroke-width="6"/></g>`, wave = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="50" fill="#fff"/><path d="M-32 0a32 32 0 0 1 64 0" fill="none" stroke="#f2b233" stroke-width="16"/><path d="M-32 0a32 32 0 0 0 32 32" fill="none" stroke="#2f7fb8" stroke-width="16"/><path d="M32 0a32 32 0 0 1-32 32" fill="none" stroke="#5ea54a" stroke-width="16"/></g>`;
  const text = (x, y, size, words, color = "#26282a", more = "") => `<text x="${x}" y="${y}" font-family="Fira Sans, DejaVu Sans, sans-serif" font-size="${size}" fill="${color}" ${more}>${words}</text>`;
  return fromSvg(1024, 512, `<rect width="1024" height="512" fill="#cfd2cf"/>
  ${poster(0, "#f4f3ee", "#30353a", '<path d="M20 30h88v90H20z" fill="#c8d6c0"/><path d="M20 120l30-44 22 26 16-18 20 36z" fill="#5f8a5a"/><circle cx="86" cy="52" r="11" fill="#eec75a"/>')}
  ${poster(1, "#23272b", "#e9e4d6", '<circle cx="64" cy="104" r="42" fill="#c4472f"/><circle cx="64" cy="104" r="22" fill="#23272b"/>')}
  ${poster(2, "#fbfbf8", "#1f5f8a", '<path d="M16 26h96v28H16z" fill="#1f7fb0"/><path d="M16 66h96M16 80h80M16 94h92M16 108h70M16 122h88" stroke="#9aa3a8" stroke-width="5"/>')}
  ${poster(3, "#8c2431", "#f6efe2", '<path d="M64 62l16 34 36 4-27 25 8 36-33-18-33 18 8-36-27-25 36-4z" fill="#f0c454"/>')}
  ${poster(4, "#e9e4d2", "#3a3a34", '<path d="M18 128V66l46-34 46 34v62z" fill="#a4553f"/><path d="M34 128V84h18v44M76 84h18v24H76z" fill="#f4efe0"/><path d="M12 68l52-40 52 40" fill="none" stroke="#54443a" stroke-width="7"/>')}
  <g transform="translate(640)"><rect width="180" height="180" fill="#e6eef0"/><path d="M90 6v168M6 90h168M48 48l84 84M132 48l-84 84" stroke="#a9bcc2" stroke-width="5"/><circle cx="90" cy="90" r="34" fill="none" stroke="#9fb4bb" stroke-width="6"/><circle cx="90" cy="90" r="12" fill="#b9cad0"/></g>
  <g transform="translate(0 190)"><rect width="256" height="128" fill="#e8e5da"/>${text(128, 56, 25, "EINGANG ZU DEN", "#3a3c3c", 'text-anchor="middle" font-weight="600"')}${text(128, 94, 25, "SITZUNGSSÄLEN", "#3a3c3c", 'text-anchor="middle" font-weight="600"')}</g>
  <g transform="translate(256 190)"><rect width="128" height="128" fill="#d5d8d6"/>${wave(64, 64, 1.1)}</g>
  <g transform="translate(384 190)"><rect width="86" height="172" fill="#4b4d45"/><path d="M14 20q26 14 20 44t24 40M66 16q-30 30-14 60t-34 52M20 150q24-22 48 0M30 40l30 14M24 96l40 10" fill="none" stroke="#7d8073" stroke-width="7"/><path d="M16 22q26 14 20 44t24 40" fill="none" stroke="#2c2e29" stroke-width="3"/></g>
  <g transform="translate(470 190)"><rect width="128" height="172" fill="#f6f5f0"/><path d="M10 12h108v22H10z" fill="#275d86"/>${[52, 66, 80, 94, 108, 122, 136, 150].map((y, i) => `<path d="M12 ${y}h${70 + ((i * 37) % 34)}" stroke="#8c9296" stroke-width="5"/>`).join("")}</g>
  <g transform="translate(700 190)"><rect width="90" height="120" fill="#ece9df"/><path d="M10 14h70v36H10z" fill="#2a4f74"/><path d="M12 64h64M12 78h54M12 92h60" stroke="#777d80" stroke-width="5"/></g>`);
};

const CLAY = ["#c5784f", "#cb8159", "#bf704a", "#d08b63", "#b86a47", "#c17553"];
export const PICTURES = [
  bricks({ w: 1024, h: 768, across: 12, rows: 24, tones: CLAY, joint: "#cdc5b5" }),
  copper({ base: "#6c776e", light: "#97a499", dark: "#565f57" }),
  copper({ base: "#a6b8ad", light: "#c9d6cd", dark: "#8c9f94", drips: 0.7, k: 23 }),
  boards({ colors: ["#86603f", "#9c7049", "#54381f"] }),
  rooms(),
  slats({ color: "#837d75" }),
  folds("#f3f5f8", "#b9c3d0"),
  signs(),
  grit("#aaa294", "#6d675c", 3),
  boards({ colors: ["#d6d0c3", "#cdc6b8", "#c4bdae"], n: 6, groove: 0.008, strong: 0.22, k: 31 }),
];

/** Those of the old building, which has its own bricks. */
const OLD = [
  bricks({ w: 960, h: 768, across: 10, rows: 24, tones: ["#c0745a", "#c67c62", "#b86b53", "#cb8569", "#b06450", "#a55f4c"], joint: "#c2a58f", gap: 0.09, pits: 0.35, k: 19 }),
  pantiles({ tones: ["#7d5c4d", "#745547", "#846254", "#6d4f43"] }),
  PICTURES[4],
  bricks({ w: 768, h: 384, across: 6, rows: 4, tones: ["#d8c09a", "#d0b78f", "#dfc9a6", "#c9ae86"], joint: "#b39c78", gap: 0.03, pits: 0.6, k: 27 }),
  sandstone({ base: "#e8d5bd" }),
];

/** A flag in white with bows in the colors of the town. */
const FLAG = fromSvg(256, 768, `<rect width="256" height="768" fill="#f1f3f2"/><g fill="none" stroke-width="62"><path d="M40 470A120 120 0 0 1 205 350" stroke="#2f7fb8"/><path d="M212 372A120 120 0 0 1 172 560" stroke="#7fb23c"/><path d="M150 575A120 120 0 0 1 38 492" stroke="#e8b52c"/></g><rect x="52" y="636" width="152" height="16" fill="#5d666b"/><rect x="52" y="664" width="98" height="12" fill="#9aa2a6"/>`);
/** Those of the ground, the plants and the stones outside. */
const { sin, PI } = Math, OUTSIDE = [
  arcs({ colors: ["#a59682", "#92877a", "#b0a08a", "#837d73", "#9b897b", "#b8a994"], joint: "#7d705a", moss: "#767544" }),
  pavers({ colors: ["#9c6654", "#8e5a4b", "#a56f5b", "#85564a", "#95604c"], joint: "#5f4a3f", across: 4, rows: 8 }),
  pavers({ colors: ["#8c8b88", "#807f7d", "#969592", "#7a7977"], joint: "#565451", across: 4, rows: 8, k: 9 }),
  relief(256, 256, (u, v) => { const rib = sin(v * 8 * PI) > -0.2 ? 1 : 0, dirt = ((u * 97 + v * 57) % 1) * 6; return [...rgb(rib ? "#e2e0d9" : "#c3c0b7").map((c) => c - dirt), rib ? 0.9 : 0.3]; }),
  rough({ base: "#a39885", light: "#d5cfc1", dark: "#7a7060" }),
  twigs({ tones: ["#7d9c3f", "#6a8a35", "#8fae52", "#58752d"], dark: "#4a6327" }),
  twigs({ tones: ["#4a6733", "#587a3c", "#3c552d", "#6d8f49"], dark: "#30451f", count: 420, long: 26, thin: 0.16, k: 8 }),
  boardsOf(["Volkshochschule", "Marktplatz", "Stadtbücherei", "Marienhospital", "Vier-Jahreszeiten-Park", "Bahnhof"]),
  PICTURES[0],
  FLAG,
];

export const MODELS = {
  klinker: { id: "rathaus-klinkerbau", name: "Rathaus Oelde", building: "w323958644", replaces: ["w685816276", "w685644484"], spot: B.park([10, 10]), open: true, phone: true, draw: brickBuilding,
    notes: "Drawn by code after photos that were only looked at and measured. Heights and roofs follow the laser scan and the 3D mesh of Geobasis NRW, and the walls the outline on OpenStreetMap. No picture of a real wall is used. Estimated: rooms, blinds and plants behind the windows, posters and small signs, the parts of the northern wing that no photo shows, and the color of the copper, which turns greener every year." },
  kupfer: { id: "rathaus-ratssaal", name: "Ratssaal des Rathauses", building: "w323958644", partly: true, spot: A.park([12, 8]), open: true, phone: true, draw: copperBuilding,
    notes: "Drawn by code after photos that were only looked at and measured. Heights and the outline of the hall follow the laser scan and the 3D mesh of Geobasis NRW. No picture of a real wall is used. Estimated: the seams of the copper one by one, the lamps in the ceiling, the plaque beside the entrance, which only has a plain pattern, and the side toward the northwest, which the photos show from far away." },
  altbau: { id: "rathaus-altbau", name: "Rathaus Oelde, Altbau", building: "w346630533", replaces: ["w350177283"], spot: B.park([36, -12]), open: false, phone: true, pictures: OLD, draw: oldBuilding,
    notes: "Drawn by code after photos that were only looked at and measured. Heights and roofs follow the laser scan and the 3D mesh of Geobasis NRW. No picture of a real wall is used. Estimated: the back and the sides that trees or the newer wings hide, the windows of the glass building that no photo shows, and the finest carving of the balcony and the middle gable, which is simplified." },
  hof: { id: "rathaus-hof", name: "Rathaushof Oelde", spot: B.park([14, -8]), open: true, phone: true, pictures: OUTSIDE, draw: courtyard,
    notes: "Drawn by code after photos that were only looked at and measured, on the ground of Geobasis NRW. Nothing is copied from a photo. Estimated: the shape of each stone of the fountain, each shrub, the bicycles, the exact spots of the racks and drains, and the wording of the signpost apart from the places it can point to." },
  vorplatz: { id: "rathaus-vorplatz", name: "Vorplatz am Rathaus Oelde", spot: A.park([10, -5]), open: true, phone: true, pictures: OUTSIDE, draw: forecourt,
    notes: "Drawn by code after photos that were only looked at and measured, on the ground of Geobasis NRW. Nothing is copied from a photo. Estimated: each shrub and stone, the plain pattern on the board with the town plan, and the colors on the flags, which stand for the town's sign and don't copy it." },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chosen = process.argv.slice(2);
  for (const [name, { id, pictures = PICTURES, ...o }] of Object.entries(MODELS)) if (!chosen.length || chosen.includes(name)) await putOnMap(id, { source: SOURCE, ...o }, pictures);
}
