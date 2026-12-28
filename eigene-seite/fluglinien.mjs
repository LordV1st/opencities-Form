// Lists the airlines whose flights the map may name, from the open directory of the Virtual Radar Server project.
//   node eigene-seite/fluglinien.mjs
// The directory is in the public domain (CC0). Run it now and then, because airlines come and go. In a cloud container it needs NODE_USE_ENV_PROXY=1.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cells } from "../packages/opencities/src/builder/buses.mjs";
import { getBytes, RECENT } from "../packages/opencities/src/builder/net.mjs";

const FROM = "https://raw.githubusercontent.com/vradarserver/standing-data/main/airlines/schema-01/airlines.csv", TO = join(dirname(fileURLToPath(import.meta.url)), "live/fluglinien.json");
const [head, ...rows] = (await getBytes(FROM, { maxAge: RECENT })).toString().replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean).map((line) => cells(line).map((c) => c.trim())), [name, icao, iata] = ["Name", "ICAO", "IATA"].map((k) => head.indexOf(k));
// Whoever sells tickets has both codes. Flying schools, companies and authorities with aircraft of their own mostly have only the longer one, and stay without a name.
const lines = rows.filter((r) => /^[A-Z]{3}$/.test(r[icao]) && r[iata]).map((r) => [r[icao], r[name]]).sort(([a], [b]) => (a < b ? -1 : 1));
if (lines.length < 1000) throw new Error(`Only ${lines.length} airlines. Has the table changed?`);
writeFileSync(TO, `${JSON.stringify({ source: FROM, license: "CC0-1.0", read: new Date().toISOString().slice(0, 10), names: Object.fromEntries(lines) }, null, 0).replaceAll('","', '",\n"')}\n`);
console.log(`${lines.length} airlines in ${TO}`);
