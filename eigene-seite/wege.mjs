// Reads how long people around Oelde take to the nearest supermarket, pharmacy, drugstore, doctor and stop, on foot, by bike, by bus and by car, and writes wege.json.
//   NODE_USE_ENV_PROXY=1 node eigene-seite/wege.mjs <folder with Zensus2022_Bevoelkerungszahl_100m-Gitter.csv>
// The folder comes from Zensus2022_Bevoelkerungszahl.zip at https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_inhalt.html
// IT.NRW, the statistical office of the state, publishes the ways only as pictures of a map, with one color for each span of minutes. It colors the squares of the census in which somebody lives, so this reads the color of each of those.
import sharp from "sharp";
import { getBytes, getJson, RECENT } from "../packages/opencities/src/builder/net.mjs";
import { toGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { census, corner, save } from "./gitter.mjs";
import { GOALS, nearOf, SPANS, WAYS } from "./seite/wege.js";

const folder = process.argv[2];
if (!folder) { console.error("Name the folder that holds Zensus2022_Bevoelkerungszahl_100m-Gitter.csv."); process.exit(1); }
const PAGE = "https://www.giscloud.nrw.de/arcgis", options = { maxAge: RECENT };
/** The entries in the state's catalog for the maps of each of the GOALS, in the order of WAYS. */
const ENTRIES = {
  Supermarkt: ["a310d1629dac4a75a43aa540f5e0a0c0", "7ee5c9ff4ed545b6baeb609c356e7432", "6f22c07772fd4686825548827cca029f", "e3bdedd974c64586ac90b61b60f5017c"],
  Apotheke: ["86f3eab50d3849fba44937cc798e6c00", "ada2615f16cf4b27a3bb01c4a5576e7d", "3c33de809f1748a2b406d02dbbb8a41e", "4641dabeb43e4ec286b2a0f3bfb5d563"],
  Drogerie: ["3785c8df69854eceb10acfde7f503ef1", "a03cff55f904400bb96c02056e32f91c", "f5ab6eb6b3fb499ab513353f15e46a9e", "2de9484e84324bf4bf9dffb8f8675216"],
  Hausarzt: ["0cb2750da4954a3f81c8f0d55c36d24e", "55234779ec944e3bb110cb8064a14665", "c116c919f6494ae69a18444107896e5c", "894d1cbf9b2a4ccb9f22a3774e91bf0f"],
  Haltestelle: ["046ce8972c464e79b45f957ec8208e2d", "ff6b61bc38ab4dd3a326321001160746"],
};
/** What the legends of the maps say, without the gaps. These are the SPANS. */
const LEGEND = "0-3,3-5,5-10,10-15,15-20,>20";
/** Meters in a pixel of the pictures that are read. A square is then a good five pixels wide. */
const PIXEL = 19.1, SIDE = 256;
const pixels = (bytes) => sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

/** Opens a map: who made it and when, and which place in SPANS a spot has, or -1 where the map has none of its colors. */
async function open({ name, entry }) {
  const { url, modified, accessInformation: by } = await getJson(`${PAGE}/sharing/rest/content/items/${entry}?f=json`, options), map = encodeURI(url);
  const [{ tileInfo: { origin, lods, rows } }, { layers: [{ legend }] }] = await Promise.all(["", "/legend"].map((what) => getJson(`${map}${what}?f=json`, options))), lod = lods.find((l) => Math.abs(l.resolution - PIXEL) < 0.1), tiles = new Map();
  if (!lod || rows !== SIDE) throw new Error(`${name}: the pictures of the map have another size now.`);
  const labels = legend.map((l) => l.label.replaceAll(" ", "")).join();
  if (labels !== LEGEND) throw new Error(`${name}: the legend changed: ${labels}`);
  const colors = await Promise.all(legend.map(async ({ imageData }, span) => { const { data, info: { width, height } } = await pixels(Buffer.from(imageData, "base64")), at = ((height >> 1) * width + (width >> 1)) * 4; return [...data.subarray(at, at + 3), span]; }));
  const spanAt = async ([x, y]) => {
    const across = Math.floor((x - origin.x) / lod.resolution), down = Math.floor((origin.y - y) / lod.resolution), key = `${Math.floor(down / SIDE)}/${Math.floor(across / SIDE)}`;
    if (!tiles.has(key)) tiles.set(key, getBytes(`${map}/tile/${lod.level}/${key}`, options).then(pixels));
    const at = ((down % SIDE) * SIDE + across % SIDE) * 4, [r, g, b, a] = (await tiles.get(key)).data.subarray(at, at + 4);
    // Where two colors meet, a pixel mixes them and says nothing.
    return (a ? colors.find((c) => Math.hypot(c[0] - r, c[1] - g, c[2] - b) < 4)?.[3] : null) ?? -1;
  };
  return { name, spanAt, by, edition: new Date(modified).toISOString().slice(0, 10) };
}

// Five by five spots in each square, away from its edge, where the next pixel may belong to its neighbor.
const WITHIN = [0.14, 0.32, 0.5, 0.68, 0.86];
const squares = (await census(folder, "Zensus2022_Bevoelkerungszahl_100m-Gitter.csv", ["Einwohner"])).map((s) => ({ ...s, spans: [], spots: WITHIN.flatMap((a) => WITHIN.map((b) => { const [lat, lon] = corner(s.i + a, s.j + b); return toGrid([lon, lat]); })) }));
const maps = await Promise.all(GOALS.flatMap(({ name }) => ENTRIES[name].map((entry, way) => open({ name: `${name}, ${WAYS[way].name}`, entry })))), people = await Promise.all(maps.map(async ({ name, spanAt }, place) => {
  const living = SPANS.map(() => 0);
  for (const { i, j, inCity, spans, spots, counts } of squares) {
    const seen = SPANS.map(() => 0);
    for (const spot of spots) { const span = await spanAt(spot); if (span >= 0) seen[span]++; }
    const most = Math.max(...seen), all = seen.reduce((a, b) => a + b, 0);
    if (!most) throw new Error(`${name}: the map has no color where somebody lives, ${corner(i + 0.5, j + 0.5)}. Does it lie elsewhere now?`);
    // Where a line between two spans runs through a square, the larger part gives it its color, and its people count for both.
    spans[place] = seen.indexOf(most);
    if (inCity) seen.forEach((part, k) => { living[k] += counts[0] * part / all; });
  }
  return living.map(Math.round);
}));
const editions = maps.map((m) => m.edition).sort();
const worst = save("wege.json", { source: `${maps[0].by}, Nahversorgung in NRW`, license: "dl-de/by-2-0", url: `${PAGE}/apps/experiencebuilder/experience?id=604289a6614a42c686a4ea5f91a5e786`, editions: [editions[0], editions.at(-1)], people }, squares.map(({ i, j, spans }) => [i, j, ...spans]));
console.log(`${squares.length} squares, at most ${worst.toFixed(2)} m off. Of 100 people in the city, this many take 10 minutes or less:\n${maps.map(({ name }, place) => `${name}: ${nearOf(people[place]).toFixed(1)}`).join("\n")}`);
