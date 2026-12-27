// Draws well-known buildings of Oelde after photos, written to places/de/oelde/buildings.
// Where they stand comes from OpenStreetMap. Heights and roofs are measured in the state's 0.5 m surface model (nDOM, Geobasis NRW), and everything on the walls in photos.
// Run with: node site/scripts/art/oelde.mjs, or name one of them: node site/scripts/art/oelde.mjs stadtkirche
import { mkdirSync, writeFileSync } from "node:fs";
import { bahnhof, wartehaus } from "./oelde-bahnhof.mjs";
import { alte_post } from "./oelde-post.mjs";
import { st_joseph } from "./oelde-joseph.mjs";
import { stadtkirche } from "./oelde-stadtkirche.mjs";
import { vornholz } from "./oelde-vornholz.mjs";

const OUT = "places/de/oelde/buildings", ALL = { stadtkirche, alte_post, st_joseph, vornholz, bahnhof: () => [bahnhof(), wartehaus()] }, only = process.argv[2];
if (only && !ALL[only]) throw new Error(`"${only}" is not one of ${Object.keys(ALL).join(", ")}`);
mkdirSync(OUT, { recursive: true });
for (const [name, draw] of Object.entries(ALL)) {
  if (only && only !== name) continue;
  for (const { sections, ...about } of [draw()].flat()) {
    const head = JSON.stringify({ ...about, by: "LordV1st" }, null, 2).slice(0, -2);
    writeFileSync(`${OUT}/${about.id}.json`, `${head},\n  "sections": [\n${sections.map((s) => `    ${JSON.stringify(s)}`).join(",\n")}\n  ]\n}\n`);
    console.log(`${about.name}: ${sections.length} sections, ${Math.max(...sections.map((s) => s.top))} m tall`);
  }
}
