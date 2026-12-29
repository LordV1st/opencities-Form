// Runs the long checks of pruefen.mjs one after the other. One that fails gets a second try, because a slow moment is no mistake.
// GitHub does this after every push, on several computers with a part each.
//   node eigene-seite/browser.mjs                  all of them, which takes hours without a graphics card
//   node eigene-seite/browser.mjs 2/4              the second of four parts
//   node eigene-seite/browser.mjs quer tastatur    only these
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** What to check, and how many minutes it takes on a Mac of GitHub, so that the parts take equally long. One that takes far longer hangs. */
export const KINDS = { handy: 10, quer: 10, computer: 10, standort: 5, laden: 3, tageszeit: 1, tastatur: 2, anhalten: 5, foto: 5, eingang: 1, post: 2, strassen: 2, flug: 3, himmel: 3, gehen: 5, tiere: 4, strom: 2, wetter: 5, zeit: 3, regen: 2, tiefe: 3, hitze: 2, einwohner: 2, klima: 2, muell: 2, mitfahren: 4, figur: 5, tv: 5, orte: 5, rundum: 5 };
/** These only take pictures or measure something, or are a part of another check. They run when someone wants them. */
export const ON_REQUEST = ["saeulen", "vorschau", "tempo", "baeume", "messen", "zoom", "naeher", "nah", "blick", "schliessen"];

/** Splits everything into parts: the longest first, each into the part that has the least so far. */
export function partsOf(count) {
  const parts = Array.from({ length: count }, () => ({ minutes: 0, kinds: [] }));
  for (const [kind, minutes] of Object.entries(KINDS).sort((a, b) => b[1] - a[1])) {
    const part = parts.reduce((least, p) => (p.minutes < least.minutes ? p : least));
    part.minutes += minutes;
    part.kinds.push(kind);
  }
  return parts.map((p) => p.kinds);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [, , ...asked] = process.argv, [, part, count] = asked[0]?.match(/^(\d+)\/(\d+)$/) ?? [], failed = [];
  const say = (text) => { console.log(`\n${text}`); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${text}\n`); };
  for (const kind of count ? partsOf(Number(count))[part - 1] : asked.length ? asked : Object.keys(KINDS)) {
    const start = performance.now(), timeout = process.env.GITHUB_ACTIONS ? (10 + 3 * KINDS[kind]) * 60_000 : undefined;
    const look = () => spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "pruefen.mjs"), kind], { stdio: "inherit", timeout }).status === 0;
    const first = look(), ok = first || look();
    if (!ok) {
      failed.push(kind);
      // Only the pictures of these are kept, because GitHub has little room for free. The last list counts, also when time runs out.
      if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `bilder<<ENDE\n${failed.map((name) => `.cache/eigene-seite/bilder/${name}-*\n`).join("")}ENDE\n`);
    }
    say(`${ok ? "✓" : "✗"} ${kind}${ok && !first ? ", erst beim zweiten Versuch" : ""}, ${((performance.now() - start) / 60_000).toFixed(1)} Minuten`);
  }
  say(failed.length ? `Durchgefallen: ${failed.join(", ")}. Die Bilder dazu hängen am Lauf.` : "Alles bestanden.");
  process.exitCode = failed.length ? 1 : 0;
}
