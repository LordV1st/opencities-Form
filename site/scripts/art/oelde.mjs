// Draws buildings of Oelde after photos: five well-known ones and the old houses around the market square. They are written to places/de/oelde/buildings.
// Where they stand comes from OpenStreetMap. Heights and roofs are measured in the state's 0.5 m surface model or its 3D mesh (Geobasis NRW), and everything on the walls in photos.
// Run with: node site/scripts/art/oelde.mjs, or name some of them: node site/scripts/art/oelde.mjs stadtkirche am_markt_1
import { mkdirSync, writeFileSync } from "node:fs";
import { bahnhof, wartehaus } from "./oelde-bahnhof.mjs";
import { alte_post } from "./oelde-post.mjs";
import { st_joseph } from "./oelde-joseph.mjs";
import { stadtkirche } from "./oelde-stadtkirche.mjs";
import { vornholz } from "./oelde-vornholz.mjs";
import * as bahnhofstrasse from "./oelde-bahnhofstrasse.mjs";
import * as geiststrasse from "./oelde-geiststrasse.mjs";
import * as langestrasse from "./oelde-langestrasse.mjs";
import * as markt from "./oelde-markt.mjs";
import { SCHOOLS } from "./oelde-schulen.mjs";

const OUT = "places/de/oelde/buildings", ALL = { stadtkirche, alte_post, st_joseph, vornholz, bahnhof: () => [bahnhof(), wartehaus()], ...markt, ...bahnhofstrasse, ...geiststrasse, ...langestrasse, ...SCHOOLS }, only = process.argv.slice(2);
for (const name of only) if (!ALL[name]) throw new Error(`"${name}" is not one of ${Object.keys(ALL).join(", ")}`);
mkdirSync(OUT, { recursive: true });
for (const [name, draw] of Object.entries(ALL)) {
  if (only.length && !only.includes(name)) continue;
  for (const { sections, ...about } of [draw()].flat()) {
    const head = JSON.stringify({ ...about, by: "LordV1st" }, null, 2).slice(0, -2);
    writeFileSync(`${OUT}/${about.id}.json`, `${head},\n  "sections": [\n${sections.map((s) => `    ${JSON.stringify(s)}`).join(",\n")}\n  ]\n}\n`);
    console.log(`${about.name}: ${sections.length} sections, ${Math.max(...sections.map((s) => s.top))} m tall`);
  }
}
