// Writes places/de/oelde/bore.json: the rock below Oelde, layer by layer, for the shaft that `city.shaft()` opens.
//   node site/scripts/art/oelde-bore.mjs [saved answer of the service]
// The layers are the record of a borehole of 1938 from the Geologischer Dienst NRW. It is public and the only deep one in Oelde. The many shallow ones around it are private, so never add one of those.
// Only what this script says in words of its own is a choice: the colors, how strata lie between the depths where the record says so, and which finds are shown.
import { readFileSync, writeFileSync } from "node:fs";

const FOLDER = new URL("../../../places/de/oelde/", import.meta.url).pathname;
const RECORD = "https://www.bml3.nrw.de/service/bml?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=bml:Borehole&SRSNAME=EPSG:25832&BBOX=442749,5742973,442849,5743073,EPSG:25832";

/** The words for colors in the record, as colors. Where the record has no color, the kind of rock decides. */
const COLORS = { h4: "#80603f", h8: "#97958b", h9: "#3b3b3e", "v1&h8": "#bbb8ab", "v2&h8": "#6d6e6b", "c3&h8": "#998b75", "h8&h9": "#4c4d50", v2: "#58595a" };
/** The kinds of rock in the record: how they look, and their color when the record has none. */
const ROCKS = { S: ["soil", "#8d7450"], MEZ: ["marl", "#97958b"], TMZ: ["marl", "#7e7e79"], MTZ: ["marl", "#7e7e79"], FSZ: ["beds", "#a3a28f"], KSZ: ["beds", "#a3a28f"], TLF: ["shale", "#4c4d50"], TLS: ["shale", "#5a5a59"], SWZ: ["beds", "#7f7d75"], QZ: ["massive", "#a5a29a"], Z: ["marl", "#97958b"], KV: ["lost", "#6d6e6b"] };
/** How steeply the strata lie, in degrees: "5-8" at 793 m, 30 at 1,164 to 1,176 m and 10 at 1,578 m are in the record. In between they change evenly, and the direction is a guess. */
const DIPS = [[0, 0], [475, 0], [792.9, 6.5], [1160.1, 6.5], [1160.1, 30], [1180.3, 30], [1577.6, 10], [1734.6, 10]];
/** Where younger rock lies on worn down older rock. */
const GAP = 1160.1;
/** The compass direction toward which they fall: north by northwest, toward the middle of the Münsterland basin for the young ones. It is a guess for all of them. */
const TOWARD = 338;
/** Scans of real stones and fossils, at depths where the record names something like them or where rock of that age lies. None of them is from this borehole. The page says where each is from, in `eigene-seite/seite/tiefe.js`. `wide` is how large it is shown, in meters. */
const FINDS = [
  { at: 2.5, items: [{ model: "flint", wide: 0.75, turn: [0, 262, 0] }] },
  { at: 110, items: [{ model: "quarry", wide: 1.55 }] },
  { at: 600, items: [{ model: "ammonite", wide: 0.85, turn: [0, 262, 0] }] },
  { at: 905, items: [{ model: "inoceramus", wide: 0.8, turn: [0, 190, 0] }] },
  { at: 1161.7, items: [], facing: 248 },
  { at: 1240, items: [{ model: "fern", wide: 0.62, x: -0.42 }, { model: "bark", wide: 0.72, x: 0.42 }] },
  { at: 1470, items: [{ model: "pyrite", wide: 0.78, turn: [0, 12, 0] }] },
  { at: 1532, items: [{ model: "coal", wide: 0.8, turn: [-8, 14, 0] }] },
  { at: 1585, items: [{ model: "sphalerite", wide: 0.66, turn: [30, 0, 0], x: -0.42 }, { model: "calcite", wide: 0.66, turn: [45, 0, 0], x: 0.42 }] },
  { at: 1605, items: [{ model: "goniatite", wide: 0.85, turn: [0, 196, 0] }] },
  { at: 1644, items: [{ model: "cores", wide: 1.5, turn: [-12, 0, 0] }] },
  { at: 1706, items: [{ model: "trilobite", wide: 0.8, turn: [0, 205, 0] }] },
  { at: 1734.6, items: [{ model: "quartzite", wide: 0.8 }] },
];
/** The state's model of the temperatures at this spot: degrees at three depths, and an average year at the top, which is assumed. */
const HEAT = [[0, 10], [921, 37.6], [1559, 56.8], [1990, 69.7]];

const xml = process.argv[2] ? readFileSync(process.argv[2], "utf8") : await (async () => { const r = await fetch(RECORD); if (!r.ok) throw new Error(`${r.status}: the service of the Geologischer Dienst`); return r.text(); })();
const one = (from, tag) => new RegExp(`<bml:${tag}[^>]*>([^<]*)<`).exec(from)?.[1].replaceAll("&amp;", "&").trim();
const record = xml.split("<bml:boreholeWebLink>").find((part) => part.includes("<bml:Interval>"));
if (!record) throw new Error("The service gave no layers");

const layers = [...record.matchAll(/<bml:Interval>([\s\S]*?)<\/bml:Interval>/g)].map(([, from]) => {
  const rock = one(from, "rockCode").split(/[,(]/)[0], [kind, plain] = ROCKS[rock] ?? [];
  if (!kind) throw new Error(`A kind of rock without a look: ${one(from, "rockCode")}`);
  const text = /<bml:rockNameText>\s*<gmd:LocalisedCharacterString[^>]*>([^<]*)</.exec(from)?.[1].replace(/\s+/g, " ").replaceAll("&amp;", "&").trim() ?? "", named = one(from, "rockColor");
  if (named && !COLORS[named]) throw new Error(`A color without a look: ${named}`);
  // Glauconite is a green mineral. Beds show where the record says that the rock lies in thin ones.
  const color = /glaukonit/i.test(text) ? "#a0a48f" : COLORS[named] ?? plain;
  return { from: Number(one(from, "from")), to: Number(one(from, "to")), kind: kind === "marl" && /geschichtet|gebankt/.test(text) ? "beds" : kind, color, text };
}).sort((a, b) => a.from - b.from);

let deep = 0;
for (const l of layers) { if (l.from !== deep) throw new Error(`Nothing between ${deep} and ${l.from} m`); deep = l.to; }
const bore = {
  // The record gives its spot in meters of UTM zone 32. This is the same in degrees.
  at: [51.835094, 8.169825], year: Number(one(record, "drillingDate").slice(0, 4)), deep,
  heat: HEAT, gap: GAP, dips: DIPS, toward: TOWARD,
  // Thin beds show where the record speaks of them, and seams where it names coal.
  layers: layers.map(({ to, kind, color, text }) => [to, kind, color, text, ...(/Kohle/.test(text) ? [2] : /gebändert|geschichtet|plattig|gebankt/.test(text) ? [1] : [])]),
  finds: FINDS,
};
writeFileSync(`${FOLDER}bore.json`, `${JSON.stringify(bore)}\n`);
console.log(`${layers.length} layers down to ${deep} m, drilled in ${bore.year}`);
