// Runs every quick check that belongs to Oelde at the same time, in a minute or two and without a browser. GitHub does the same
// after every push, and `mischen.mjs` after every merge. The long checks in a browser are in pruefen.mjs.
//   node eigene-seite/schnell.mjs
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), npm = (...args) => ["npm", ...args], start = performance.now();
const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 2 ** 26 }).stdout;
/** Files of the repository, and new ones that aren't in it yet. */
const files = (...names) => git("ls-files", "--cached", "--others", "--exclude-standard", "--deduplicate", "--", ...names).split("\n").filter(Boolean);

/** Conflicts that someone committed by mistake. */
function markers() {
  const text = git("grep", "-InE", "^(<{7}|>{7}|[|]{7})( |$)");
  return { ok: !text, text };
}
/** Programs that a browser or Node couldn't read, such as one that names something twice. */
async function syntax() {
  const left = files("*.js", "*.mjs"), wrong = [];
  await Promise.all(Array.from({ length: availableParallelism() }, async () => { for (let name; (name = left.pop()); ) { const { ok, text } = await run([process.execPath, "--check", name]); if (!ok) wrong.push(text); } }));
  return { ok: !wrong.length, text: wrong.join("\n") };
}
function run([command, ...args]) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd: root, shell: process.platform === "win32" }), out = [];
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (d) => out.push(d));
    child.on("error", (error) => done({ ok: false, text: error.message }));
    child.on("close", (code) => done({ ok: code === 0, text: Buffer.concat(out).toString("utf8").trim() }));
  });
}

const CHECKS = {
  "Keine Reste von Konflikten": markers,
  "Jede Programmdatei lässt sich lesen": syntax,
  "Tests der Seite": () => run([process.execPath, "--test", ...files("eigene-seite/*.test.mjs")]),
  "Tests der 3D-Ansicht und des Baus": () => run(npm("test", "-w", "opencities")),
  "Tests des Live-Servers": () => run(npm("test", "-w", "opencities-live")),
  "Tests von opencities.dev": () => run(npm("test", "-w", "site")),
  "Typen der 3D-Ansicht": () => run(npm("run", "typecheck", "-w", "site")),
  "Karte von Oelde": () => run(npm("run", "check", "--", "places/de/oelde")),
};
const results = await Promise.all(Object.entries(CHECKS).map(async ([name, check]) => {
  const { ok, text } = await check(), line = `${ok ? "✓" : "✗"} ${name}, nach ${((performance.now() - start) / 1000).toFixed(0)} s`;
  console.log(line);
  return { ok, name, line, text };
}));
/** What went wrong, without the hundreds of tests that passed. */
const short = (text) => { const lines = text.split("\n"), from = lines.findIndex((l) => /failing tests:|^not ok/.test(l)); return (from < 0 ? lines : lines.slice(from)).slice(0, 200).join("\n"); };
const bad = results.filter((r) => !r.ok);
for (const { name, text } of bad) console.log(`\n${name}:\n${short(text)}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${results.map((r) => `- ${r.line}`).join("\n")}\n${bad.map((r) => `\n### ${r.name}\n\n\`\`\`text\n${short(r.text)}\n\`\`\`\n`).join("")}`);
console.log(bad.length ? `\n${bad.length} von ${results.length} Prüfungen sind durchgefallen.` : `\nAlle ${results.length} Prüfungen bestanden.`);
process.exit(bad.length ? 1 : 0);
