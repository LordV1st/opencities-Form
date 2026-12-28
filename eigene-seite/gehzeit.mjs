// Reads how long people around Oelde walk to the nearest supermarket, pharmacy, drugstore and stop, and writes gehzeit.json.
//   NODE_USE_ENV_PROXY=1 node eigene-seite/gehzeit.mjs <folder with Zensus2022_Bevoelkerungszahl_100m-Gitter.csv>
// The folder comes from Zensus2022_Bevoelkerungszahl.zip at https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_inhalt.html
// IT.NRW, the statistical office of the state, publishes the walks only as pictures of a map, with one color for each span of minutes. It colors the squares of the census in which somebody lives, so this reads the color of each of those.
import sharp from "sharp";
import { getBytes, getJson, RECENT } from "../packages/opencities/src/builder/net.mjs";
import { toGrid } from "../packages/opencities/src/builder/nrw.mjs";
import { census, corner, save } from "./gitter.mjs";
import { GOALS, nearOf, SPANS } from "./seite/gehzeit.js";

const folder = process.argv[2];
if (!folder) { console.error("Name the folder that holds Zensus2022_Bevoelkerungszahl_100m-Gitter.csv."); process.exit(1); }
const PAGE = "https://www.giscloud.nrw.de/arcgis", options = { maxAge: RECENT };
/** The entry in the state's catalog for the map of each of the GOALS. */
const ENTRIES = { Supermarkt: "a310d1629dac4a75a43aa540f5e0a0c0", Apotheke: "86f3eab50d3849fba44937cc798e6c00", Drogerie: "3785c8df69854eceb10acfde7f503ef1", Haltestelle: "046ce8972c464e79b45f957ec8208e2d" };
/** What the legends of the maps say, and the place of each in SPANS. They also tell 0 to 3 minutes from 3 to 5, which is finer than a square is wide. */
const LEGEND = { "0 - 3": 0, "3 - 5": 0, "5 - 10": 1, "10 - 15": 2, "15 - 20": 3, "> 20": 4 };
/** Meters in a pixel of the pictures that are read. A square is then a good five pixels wide. */
const PIXEL = 19.1, SIDE = 256;
const pixels = (bytes) => sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

/** Opens the map of a goal: who made it and when, and which place in SPANS a spot has, or -1 where the map has none of its colors. */
async function open({ name }) {
  const { url, modified, accessInformation: by } = await getJson(`${PAGE}/sharing/rest/content/items/${ENTRIES[name]}?f=json`, options), map = encodeURI(url);
  const [{ tileInfo: { origin, lods, rows } }, { layers: [{ legend }] }] = await Promise.all(["", "/legend"].map((what) => getJson(`${map}${what}?f=json`, options))), lod = lods.find((l) => Math.abs(l.resolution - PIXEL) < 0.1), tiles = new Map();
  if (!lod || rows !== SIDE) throw new Error(`${name}: the pictures of the map have another size now.`);
  if (legend.map((l) => l.label).join() !== Object.keys(LEGEND).join()) throw new Error(`${name}: the legend changed: ${legend.map((l) => l.label).join(", ")}`);
  const colors = await Promise.all(legend.map(async ({ label, imageData }) => { const { data, info: { width, height } } = await pixels(Buffer.from(imageData, "base64")), at = ((height >> 1) * width + (width >> 1)) * 4; return [...data.subarray(at, at + 3), LEGEND[label]]; }));
  const spanAt = async ([x, y]) => {
    const across = Math.floor((x - origin.x) / lod.resolution), down = Math.floor((origin.y - y) / lod.resolution), key = `${Math.floor(down / SIDE)}/${Math.floor(across / SIDE)}`;
    if (!tiles.has(key)) tiles.set(key, getBytes(`${map}/tile/${lod.level}/${key}`, options).then(pixels));
    const at = ((down % SIDE) * SIDE + across % SIDE) * 4, [r, g, b, a] = (await tiles.get(key)).data.subarray(at, at + 4);
    // Where two colors meet, a pixel mixes them and says nothing.
    return (a ? colors.find((c) => Math.hypot(c[0] - r, c[1] - g, c[2] - b) < 4)?.[3] : null) ?? -1;
  };
  return { spanAt, by, edition: new Date(modified).toISOString().slice(0, 10) };
}

// Five by five spots in each square, away from its edge, where the next pixel may belong to its neighbor.
const WITHIN = [0.14, 0.32, 0.5, 0.68, 0.86];
const squares = (await census(folder, "Zensus2022_Bevoelkerungszahl_100m-Gitter.csv", ["Einwohner"])).map((s) => ({ ...s, spans: [], spots: WITHIN.flatMap((a) => WITHIN.map((b) => { const [lat, lon] = corner(s.i + a, s.j + b); return toGrid([lon, lat]); })) }));
const maps = await Promise.all(GOALS.map(open)), people = await Promise.all(maps.map(async ({ spanAt }, goal) => {
  const living = SPANS.map(() => 0);
  for (const { i, j, inCity, spans, spots, counts } of squares) {
    const seen = SPANS.map(() => 0);
    for (const spot of spots) { const span = await spanAt(spot); if (span >= 0) seen[span]++; }
    const most = Math.max(...seen), all = seen.reduce((a, b) => a + b, 0);
    if (!most) throw new Error(`${GOALS[goal].name}: the map has no color where somebody lives, ${corner(i + 0.5, j + 0.5)}. Does it lie elsewhere now?`);
    // Where a line between two spans runs through a square, the larger part gives it its color, and its people count for both.
    spans[goal] = seen.indexOf(most);
    if (inCity) seen.forEach((part, k) => { living[k] += counts[0] * part / all; });
  }
  return living.map(Math.round);
}));
const worst = save("gehzeit.json", { source: `${maps[0].by}, Nahversorgung in NRW`, license: "dl-de/by-2-0", url: `${PAGE}/apps/experiencebuilder/experience?id=604289a6614a42c686a4ea5f91a5e786`, edition: maps.map((m) => m.edition).sort().at(-1), people }, squares.map(({ i, j, spans }) => [i, j, ...spans]));
console.log(`${squares.length} squares, at most ${worst.toFixed(2)} m off. Of 100 people in the city, this many walk 10 minutes or less: ${GOALS.map(({ name }, k) => `${name} ${nearOf(people[k])}`).join(", ")}.`);
