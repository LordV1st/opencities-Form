// The fields of a place and what grows on them, as farmers report it each year for the European farm payments.
// Only North Rhine-Westphalia so far: the state publishes every field with its crop, under the Datenlizenz Deutschland Namensnennung 2.0.
// Its servers refuse connections from many data centers, so run this from a computer at home. The download is kept in .cache/fields.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { drawnIn } from "./drawn.mjs";
import { area, boxOf, METERS, simplify } from "./geo.mjs";
import { cacheDir, getJson } from "./net.mjs";
import { rowsFrom } from "./field-rows.mjs";
import { fromGrid, toGrid } from "./nrw.mjs";

const SERVICE = "https://www.wfs.nrw.de/umwelt/lwk_eufoerderung", LAYER = "umwelt_lwk_eufoerderung:Beantragte_und_als_foerderfaehig_festgestellte_Teilschlaege_in_NRW";
export const FIELD_SOURCE = { name: "Landwirtschaftskammer NRW, Teilschläge", license: "Datenlizenz Deutschland Namensnennung 2.0", url: "https://www.opengeodata.nrw.de/produkte/umwelt_klima/bodennutzung/landwirtschaft/", used: "Fields and their crops" };

/** What the viewer can draw. A field of another kind keeps the photo of the ground, and still says what it is. */
export const KINDS = ["other", "wheat", "barley", "rye", "oats", "maize", "rape", "beet", "potato", "bean", "ley", "meadow", "flowers", "vegetable", "orchard", "berries", "nursery", "firs", "coppice", "fallow", "asparagus"];
/** The state's number for a crop, with the kind it is drawn as, its everyday name, and 1 when it is usually harvested before the middle of July. The state's own names are cut off or meant for its forms. */
const CROPS = {
  112: ["wheat", "Hartweizen"], 114: ["wheat", "Dinkel"], 115: ["wheat", "Winterweizen"], 116: ["wheat", "Sommerweizen"], 121: ["rye", "Winterroggen"], 122: ["rye", "Sommerroggen"], 125: ["rye", "Wintermenggetreide"],
  131: ["barley", "Wintergerste", 1], 132: ["barley", "Sommergerste"], 142: ["oats", "Winterhafer"], 143: ["oats", "Sommerhafer"], 156: ["rye", "Wintertriticale"], 157: ["rye", "Sommertriticale"],
  171: ["maize", "Körnermais"], 411: ["maize", "Silomais"], 852: ["maize", "Chinaschilf"], 210: ["bean", "Futtererbsen"], 220: ["bean", "Ackerbohnen"], 230: ["bean", "Lupinen"], 330: ["bean", "Sojabohnen"],
  311: ["rape", "Winterraps"], 312: ["rape", "Sommerraps"], 413: ["beet", "Futterrüben"], 603: ["beet", "Zuckerrüben"], 602: ["potato", "Kartoffeln"],
  422: ["ley", "Kleegras"], 423: ["ley", "Luzerne"], 424: ["ley", "Ackergras"], 433: ["ley", "Luzernegras"], 912: ["ley", "Gras für Saatgut"], 459: ["meadow", "Wiese oder Weide"], 480: ["meadow", "Streuobstwiese"], 592: ["fallow", "Stillgelegtes Grünland"], 93: ["fallow", "Altgrasstreifen"],
  88: ["fallow", "Stillgelegte Fläche"], 90: ["flowers", "Blühfläche"], 560: ["fallow", "Brache für den Naturschutz"], 573: ["fallow", "Uferrandstreifen"], 591: ["fallow", "Stillgelegter Acker"], 871: ["flowers", "Wildpflanzen"], 910: ["flowers", "Wildacker"], 915: ["fallow", "Randstreifen"], 918: ["flowers", "Mehrjährige Buntbrache"], 924: ["fallow", "Naturschutzfläche"],
  613: ["vegetable", "Kohl"], 630: ["vegetable", "Kürbis"], 634: ["vegetable", "Möhren"], 707: ["vegetable", "Erdbeeren"], 718: ["vegetable", "Zierpflanzen"], 739: ["vegetable", "Tagetes"], 860: ["asparagus", "Spargel"],
  825: ["orchard", "Kernobst, etwa Äpfel und Birnen"], 826: ["orchard", "Steinobst, etwa Kirschen und Pflaumen"], 827: ["berries", "Beerenobst"], 838: ["nursery", "Baumschule"], 841: ["coppice", "Schnellwachsende Hölzer"], 983: ["firs", "Weihnachtsbäume"], 995: ["other", "Wald"], 996: ["other", "Lagerplatz"],
};
/** For a crop that isn't in that list: the kind its group is drawn as. */
const GROUPS = { GT: "wheat", AF: "ley", GL: "meadow", HF: "beet", OE: "rape", EW: "bean", GM: "vegetable", ZP: "vegetable", PA: "fallow", SL: "fallow", DA: "orchard" };

/** Corners are kept to `STEP` meters. Rings smaller than `TINY` square meters are left out. */
export const STEP = 0.2;
const TINY = 60;

/** Every field that touches a box on the state's grid: [the crop's number, hectares, polygons], each polygon as rings of meters east and north. It also says the year, and how each crop is called. */
async function download([w, s, e, n]) {
  const got = new Map(), codes = {}, x = (w + e) / 2, y = (s + n) / 2;
  let year = 0;
  // One answer holds 5,000 fields at most.
  for (const box of [[w, s, x, y], [x, s, e, y], [w, y, x, n], [x, y, e, n]]) {
    const { features } = await getJson(`${SERVICE}?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: LAYER, SRSNAME: "urn:ogc:def:crs:EPSG::25832", BBOX: `${box.join(",")},urn:ogc:def:crs:EPSG::25832`, OUTPUTFORMAT: "GEOJSON", COUNT: "5000" })}`, { maxAge: 0 });
    if (features.length >= 5000) throw new Error("Too many fields for one answer. Cut the box into smaller ones.");
    for (const { properties: p, geometry: g } of features) {
      codes[p.CODE] = [p.CODE_TXT, p.USE_CODE];
      year = Math.max(year, p.VALIDFROM);
      got.set(p.ID, [p.CODE, p.AREA_HA, (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((rings) => rings.map((r) => r.slice(0, -1)))]);
    }
  }
  return { year, codes, fields: [...got.values()] };
}

/** Turns the state's fields into what `fields.json` holds. `on` answers which spots in meters are drawn, for a place that doesn't draw its whole square. It holds the year, the crops as [name, number of the kind], and each field as [crop, hundredths of a hectare, rings]. A ring is steps east and north of the center, each as the change from the corner before it. */
export function fieldsOf({ year, codes, fields }, [lat0, lon0], reach, on = null) {
  const crops = [], known = new Map(), rows = [], edge = (reach + 300) / STEP, wide = METERS * Math.cos((lat0 * Math.PI) / 180);
  const cropOf = (code) => {
    if (!known.has(code)) { const [name, group] = codes[code], [kind, own, early] = CROPS[code] ?? [GROUPS[group] ?? "other", name]; known.set(code, crops.push([own, KINDS.indexOf(kind), ...(early ? [1] : [])]) - 1); }
    return known.get(code);
  };
  const place = (at) => { const [lon, lat] = fromGrid(...at); return [Math.round(((lon - lon0) * wide) / STEP), Math.round(((lat - lat0) * METERS) / STEP)]; };
  for (const [code, hectares, polygons] of fields) for (const rings of polygons) {
    // `area` takes half meters.
    const made = rings.map((r) => simplify([...r, r[0]].map(place), 2).slice(0, -1)).filter((r) => r.length > 2 && Math.abs(area(r)) * (2 * STEP) ** 2 > TINY);
    if (!made.length) continue;
    const [w, s, e, n] = boxOf(made[0]);
    if (e < -edge || w > edge || n < -edge || s > edge || (on && !made[0].some(([x, y]) => on([x * STEP, y * STEP])))) continue;
    rows.push([cropOf(code), Math.round(hectares * 100), made.map((r) => r.flatMap(([x, y], i) => [x - (r[i - 1]?.[0] ?? 0), y - (r[i - 1]?.[1] ?? 0)]))]);
  }
  return { year, crops, fields: rows };
}

/** Writes `fields.json` for a place in North Rhine-Westphalia. */
export async function addFields(folder, say) {
  const file = join(folder, "place.json"), place = JSON.parse(readFileSync(file, "utf8")), { id, center: [lat, lon], reach } = place;
  if (place.region !== "North Rhine-Westphalia") throw new Error("Only North Rhine-Westphalia publishes its fields in a form that this command reads.");
  const [east, north] = toGrid([lon, lat]), half = reach * 1.02 + 300, kept = join(cacheDir, "fields", `${id}.json.gz`);
  if (!existsSync(kept)) {
    const got = await download([east - half, north - half, east + half, north + half]);
    mkdirSync(dirname(kept), { recursive: true });
    writeFileSync(kept, gzipSync(JSON.stringify(got)));
  } else say(`Reading the fields that were downloaded before. For a new year, delete ${kept} first.`);
  const out = fieldsOf(JSON.parse(gunzipSync(readFileSync(kept))), place.center, reach, drawnIn(folder, place)?.on);
  // Where the place has sharp photos of the ground, they show which way each field is worked.
  const ways = await rowsFrom(join(cacheDir, "ground", id), out.fields.map(([, , rings]) => rings.map((r) => { let x = 0, y = 0; return Array.from({ length: r.length / 2 }, (_, i) => [(x += r[i * 2]) * STEP, -(y += r[i * 2 + 1]) * STEP]); })));
  if (ways) ways.forEach((w, i) => { if (w) out.fields[i].push(w.way); });
  else say("Their rows follow the long sides, because there are no sharp photos of the ground. Run \"npm run ground\" first to read them from there.");
  writeFileSync(join(folder, "fields.json"), `${JSON.stringify({ source: FIELD_SOURCE.name, license: FIELD_SOURCE.license, year: out.year, step: STEP, crops: out.crops }).slice(0, -1)},"fields":[\n${out.fields.map((f) => JSON.stringify(f)).join(",\n")}\n]}\n`);
  if (!place.sources.some((s) => s.name === FIELD_SOURCE.name)) { place.sources.push(FIELD_SOURCE); writeFileSync(file, `${JSON.stringify(place, null, 2)}\n`); }
  say(`Fields: ${out.fields.length} of ${out.year}, with ${out.crops.length} crops.${ways ? ` The photos show which way ${ways.filter(Boolean).length} of them are worked.` : ""}`);
}
