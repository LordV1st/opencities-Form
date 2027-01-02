// Runs the long checks of pruefen.mjs one after the other. One that fails gets a second try, because a slow moment is no mistake.
// GitHub does this after a merge, on several computers with a part each.
//   node eigene-seite/browser.mjs                  all of them, which takes hours without a graphics card
//   node eigene-seite/browser.mjs 2/4              the second of four parts, without what is too slow for GitHub
//   node eigene-seite/browser.mjs quer tastatur    only these
//   node eigene-seite/browser.mjs --teile          what GitHub should do for the message of a commit in TEXT
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** What to check, and how many minutes it takes on a computer of GitHub, so that the parts take equally long. Some of those are half as fast, and one that takes even longer hangs. */
export const KINDS = { computer: 130, handy: 105, figur: 48, tageszeit: 30, sonne: 24, anhalten: 32, rundum: 20, tv: 16, laden: 15, standort: 13, orte: 11, quer: 10, wetter: 9, mitfahren: 9, tiere: 13, himmel: 9, nachthimmel: 26, strassen: 6, muell: 6, tastatur: 6, falten: 18, klima: 5, flug: 20, zeit: 5, einwohner: 4, sonnenplaetze: 4, strom: 3, tiefe: 3, post: 3, hitze: 3, laerm: 5, warnung: 5, bauland: 3, schulen: 2, regen: 2, titel: 2, ziehen: 2, schonen: 13, ortsteile: 4, pendler: 4, eingang: 1, gehen: 5, foto: 10 };
/** So many computers of GitHub share the work. More of them wouldn't be done sooner, because the longest check takes as long as each of these parts. */
const COMPUTERS = 4;
/** GitHub leaves these out. Its free computers have no graphics card and need several seconds for each picture of the fields up close, and many minutes for a large photo. */
export const TOO_SLOW = ["gehen", "foto"];
/** These only take pictures or measure something, or are a part of another check. They run when someone wants them. */
export const ON_REQUEST = ["saeulen", "vorschau", "tempo", "baeume", "messen", "zoom", "naeher", "nah", "blick", "schliessen"];

/** Splits everything that GitHub checks into parts: the longest first, each into the part that has the least so far. */
export function partsOf(count) {
  const parts = Array.from({ length: count }, () => ({ minutes: 0, kinds: [] }));
  for (const [kind, minutes] of Object.entries(KINDS).filter(([kind]) => !TOO_SLOW.includes(kind)).sort((a, b) => b[1] - a[1])) {
    const part = parts.reduce((least, p) => (p.minutes < least.minutes ? p : least));
    part.minutes += minutes;
    part.kinds.push(kind);
  }
  return parts.map((p) => p.kinds);
}

/** What GitHub does for a commit, one entry for each computer: everything after a merge or with [browser] in the message, only two kinds with [browser tv flug], and otherwise nothing. */
export function partsFor(message) {
  const [, asked] = message.match(/\[browser((?: \w+)*)\]/) ?? [], kinds = (asked ?? "").split(" ").filter((kind) => Object.hasOwn(KINDS, kind));
  if (kinds.length) return [kinds.join(" ")];
  return asked === "" || message.startsWith("Merge") ? Array.from({ length: COMPUTERS }, (_, i) => `${i + 1}/${COMPUTERS}`) : [];
}

const run = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
if (run && process.argv[2] === "--teile") console.log(JSON.stringify(partsFor(process.env.TEXT ?? "")));
else if (run) {
  const [, , ...asked] = process.argv, [, part, count] = asked[0]?.match(/^(\d+)\/(\d+)$/) ?? [], failed = [];
  const say = (text) => { console.log(`\n${text}`); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${text}\n`); };
  for (const kind of count ? partsOf(Number(count))[part - 1] : asked.length ? asked : Object.keys(KINDS)) {
    const start = performance.now(), timeout = process.env.GITHUB_ACTIONS ? (10 + 2.5 * KINDS[kind]) * 60_000 : undefined;
    const look = () => spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "pruefen.mjs"), kind], { stdio: "inherit", timeout });
    // One that ran out of time would only do so again.
    const first = look(), late = first.error?.code === "ETIMEDOUT", ok = first.status === 0 || (!late && look().status === 0);
    if (!ok) {
      failed.push(kind);
      // Only the pictures of these are kept, because GitHub has little room for free. The last list counts, also when time runs out.
      if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `bilder<<ENDE\n${failed.map((name) => `.cache/eigene-seite/bilder/${name}-*\n`).join("")}ENDE\n`);
    }
    say(`${ok ? "✓" : "✗"} ${kind}${late ? " wurde nicht fertig" : ok && first.status ? ", erst beim zweiten Versuch" : ""}, ${((performance.now() - start) / 60_000).toFixed(1)} Minuten`);
  }
  say(failed.length ? `Durchgefallen: ${failed.join(", ")}. Die Bilder dazu hängen am Lauf.` : "Alles bestanden.");
  process.exitCode = failed.length ? 1 : 0;
}
