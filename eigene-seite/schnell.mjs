// Runs every quick check that belongs to Oelde at the same time, in a minute or two and without a browser. GitHub does the same
// after every push, and `mischen.mjs` after every merge. The long checks in a browser are in pruefen.mjs.
//   node eigene-seite/schnell.mjs
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "esbuild";
import { run } from "../site/scripts/pull-request.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), start = performance.now();
const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 2 ** 26 }).stdout;
/** Files of the repository, and new ones that aren't in it yet. Git also lists some that were just deleted. */
const files = (...names) => git("ls-files", "--cached", "--others", "--exclude-standard", "--deduplicate", "--", ...names).split("\n").filter((name) => name && existsSync(join(root, name)));
/** Tests list what failed at their end, so that it is easy to find. */
const npm = (...args) => run("npm", args, { cwd: root, env: { NODE_OPTIONS: "--test-reporter=spec" } });

/** Conflicts that someone committed by mistake. */
function markers() {
  const out = git("grep", "-InE", "^(<{7}|>{7}|[|]{7})( |$)");
  return { ok: !out, out };
}
/** Programs that can't be read, such as one that names something twice. */
async function syntax() {
  const wrong = [];
  for (const name of files("*.js", "*.mjs", "*.ts", "*.tsx")) {
    await transform(readFileSync(join(root, name), "utf8"), { loader: extname(name).replace(/^\.m?/, ""), logLevel: "silent" })
      .catch(({ errors }) => { for (const { text, location: at } of errors) wrong.push(`${name}:${at.line}:${at.column + 1}: ${text}\n  ${at.lineText.trim()}`); });
  }
  return { ok: !wrong.length, out: wrong.join("\n") };
}

const CHECKS = {
  "Keine Reste von Konflikten": markers,
  "Jede Programmdatei lässt sich lesen": syntax,
  "Tests der Seite": () => run(process.execPath, ["--test", "--test-reporter=spec", ...files("eigene-seite/*.test.mjs")], { cwd: root }),
  "Tests der 3D-Ansicht und des Baus": () => npm("test", "-w", "opencities"),
  "Tests des Live-Servers": () => npm("test", "-w", "opencities-live"),
  "Tests von opencities.dev": () => npm("test", "-w", "site"),
  "Typen der 3D-Ansicht": () => npm("run", "typecheck", "-w", "site"),
  "Nichts hängt in der Luft": () => run(process.execPath, ["site/scripts/floating.mjs", "places/de/oelde"], { cwd: root }),
  "Karte von Oelde": () => npm("run", "check", "--", "places/de/oelde"),
};
/** What went wrong, without the hundreds of tests that passed. */
const short = (out) => out.split("\n").filter((line) => !/^\s*(✔|ℹ)/.test(line)).slice(0, 200).join("\n").trim();
const failed = [];
let summary = "";
const say = (text) => { console.log(text); summary += `${text}\n`; };
await Promise.all(Object.entries(CHECKS).map(async ([name, check]) => {
  const { ok, out } = await check();
  say(`- ${ok ? "✓" : "✗"} ${name}, nach ${((performance.now() - start) / 1000).toFixed(0)} s`);
  if (!ok) failed.push([name, out]);
}));
for (const [name, out] of failed) say(`\n### ${name}\n\n\`\`\`text\n${short(out)}\n\`\`\``);
say(failed.length ? `\n${failed.length} von ${Object.keys(CHECKS).length} Prüfungen sind durchgefallen.` : `\nAlle ${Object.keys(CHECKS).length} Prüfungen bestanden.`);
// GitHub shows this on the page of the run.
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
process.exitCode = failed.length ? 1 : 0;
