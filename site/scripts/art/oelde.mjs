// Draws buildings of Oelde after photos: five well-known ones and the old houses around the market square. They are written to places/de/oelde/buildings.
// Where they stand comes from OpenStreetMap. Heights and roofs are measured in the state's 0.5 m surface model or its 3D mesh (Geobasis NRW), and everything on the walls in photos.
// Run with: node site/scripts/art/oelde.mjs, or name some of them: node site/scripts/art/oelde.mjs stadtkirche am_markt_1
import { mkdirSync, writeFileSync } from "node:fs";
import { settle } from "./oelde-ground.mjs";
import { bahnhof, wartehaus } from "./oelde-bahnhof.mjs";
import { alte_post } from "./oelde-post.mjs";
import { st_joseph } from "./oelde-joseph.mjs";
import { stadtkirche } from "./oelde-stadtkirche.mjs";
import { vornholz } from "./oelde-vornholz.mjs";
import * as bahnhofstrasse from "./oelde-bahnhofstrasse.mjs";
import * as geiststrasse from "./oelde-geiststrasse.mjs";
import * as geiststrasseSued from "./oelde-geiststrasse-sued.mjs";
import * as geiststrasseAussen from "./oelde-geiststrasse-aussen.mjs";
import * as langestrasseSued from "./oelde-langestrasse-sued.mjs";
import * as estinghauserhof from "./oelde-estinghauserhof.mjs";
import * as ruggestrasse from "./oelde-ruggestrasse.mjs";
import * as eickhoff from "./oelde-eickhoff.mjs";
import * as ennigerloher from "./oelde-ennigerloher.mjs";
import * as nordstadt from "./oelde-nordstadt.mjs";
import * as warendorfer from "./oelde-warendorfer.mjs";
import * as daudenstrasse from "./oelde-stromberg-daudenstrasse.mjs";
import * as burg from "./oelde-stromberg-burg.mjs";
import * as langestrasse from "./oelde-langestrasse.mjs";
import * as markt from "./oelde-markt.mjs";
import * as polterkuhle from "./oelde-polterkuhle.mjs";
import * as schraegbilder from "./oelde-schraegbilder.mjs";
import { SCHOOLS } from "./oelde-schulen.mjs";
import { tribuene, vereinsheim } from "./oelde-sportpark-lette.mjs";

const OUT = new URL("../../../places/de/oelde/buildings", import.meta.url).pathname, ALL = { stadtkirche, alte_post, st_joseph, vornholz, bahnhof: () => [bahnhof(), wartehaus()], ...markt, ...bahnhofstrasse, ...geiststrasse, ...geiststrasseSued, ...langestrasse, ...geiststrasseAussen, ...langestrasseSued, ...estinghauserhof, ...ruggestrasse, ...eickhoff, ...ennigerloher, ...nordstadt, ...warendorfer, ...daudenstrasse, ...burg, ...polterkuhle, ...schraegbilder, ...SCHOOLS, sportpark_vereinsheim: vereinsheim, sportpark_tribuene: tribuene }, only = process.argv.slice(2);
for (const name of only) if (!ALL[name]) throw new Error(`"${name}" is not one of ${Object.keys(ALL).join(", ")}`);
mkdirSync(OUT, { recursive: true });
for (const [name, draw] of Object.entries(ALL)) {
  if (only.length && !only.includes(name)) continue;
  for (const { sections: drawn, zero, brick, ...about } of [draw()].flat()) {
    // `zero` is how high above the sea the heights of a house count from.
    // Plain walls in the color `brick` show their bricks and joints up close.
    const sections = (zero ? settle(drawn, zero) : drawn).map((s) => (s.wall === brick && s.windows === "none" ? { ...s, windows: "brick" } : s));
    const head = JSON.stringify({ ...about, by: "LordV1st" }, null, 2).slice(0, -2);
    writeFileSync(`${OUT}/${about.id}.json`, `${head},\n  "sections": [\n${sections.map((s) => `    ${JSON.stringify(s)}`).join(",\n")}\n  ]\n}\n`);
    console.log(`${about.name}: ${sections.length} sections, ${Math.max(...sections.map((s) => s.top))} m tall`);
  }
}
