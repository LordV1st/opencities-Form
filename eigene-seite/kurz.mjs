// The short way for a small change, such as a sign or a playground: it builds only Oelde, shows that everything else stayed the same,
// checks the spots that changed, and packs only the files that are new. See "Kleine Änderungen" in README.md.
//   node eigene-seite/kurz.mjs --alt=/path/oelde-seite.zip                 compares with that version, as a zip or an unpacked folder
//   node eigene-seite/kurz.mjs --alt=voll.zip,aenderung-1.zip              the same after a package of changes that this command made
//   node eigene-seite/kurz.mjs --alt=… --blick=51.8199,8.1434,0,60,0.45,2  looks from there, as in a shared link. Without it, from the south
// Also --name=spielplatz for the package, --ohne-bild for no pictures, and --fertig, --vorschau, --ohne=a2 as for bauen.mjs.
// It ends with an error when something is wrong, and says when a change needs the full check after all.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { differencesOf, putTogether, sumOf, writeParcel } from "./vergleichen.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), made = join(root, ".cache/eigene-seite"), start = performance.now();
const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3), flag = (name) => process.argv.includes(`--${name}`);
const say = (text) => console.log(`${((performance.now() - start) / 1000).toFixed(0).padStart(4)} s  ${text}`), fail = (text) => { console.error(text); process.exit(1); };
const unknown = process.argv.slice(2).filter((a) => !/^--((alt|name|blick|ohne)=.*|ohne-bild|fertig|vorschau)$/.test(a));
if (unknown.length) fail(`${unknown.join(" ")} isn't something this command knows. It takes --alt=, --name=, --blick=, --ohne=, --ohne-bild, --fertig and --vorschau.`);
const from = option("alt")?.split(",").filter(Boolean).map((f) => resolve(f)) ?? [], name = option("name") ?? "aenderung";
if (!from.length) fail("Say which version to compare with: node eigene-seite/kurz.mjs --alt=/path/oelde-seite.zip");
if (!/^[a-z0-9-]+$/.test(name)) fail("--name can have small letters, digits and dashes.");
for (const f of from) if (!existsSync(f)) fail(`${f} doesn't exist.`);
// Whatever this command writes over can't be what it compares with.
const marked = `${name}${flag("vorschau") ? "-vorschau" : ""}`, parcel = join(made, `paket-${marked}`), zip = join(made, `oelde-${marked}.zip`);
if (from.includes(join(made, "oelde"))) fail(`${join(made, "oelde")} is the folder that is built again now. Copy it first, and compare with the copy.`);
if ([parcel, zip].some((f) => from.includes(f))) fail(`The new package would take the place of ${name}, which it is compared with. Give it another name, such as --name=${name}-2`);
// When something goes wrong below, no package of an earlier try may be left that looks like the new one.
for (const f of [parcel, zip, `${zip}.sha256`]) rmSync(f, { recursive: true, force: true });
/** Runs a command of the project and gives what it said. Several can run at once, and none goes on when this one stops. */
const running = new Set(), run = (args, env = {}) => new Promise((done) => {
  const child = spawn(process.execPath, args, { cwd: root, env: { ...process.env, ...env } }), out = [];
  running.add(child);
  for (const s of [child.stdout, child.stderr]) s.on("data", (d) => out.push(d));
  // One that was stopped, such as for lack of memory, has no code.
  child.on("close", (code) => { running.delete(child); done({ code: code ?? 1, text: Buffer.concat(out).toString("utf8").trim() }); });
});
process.on("exit", () => { for (const child of running) child.kill(); });
const must = async (args) => { const { code, text } = await run(args); if (code) fail(`node ${args.join(" ")}\n${text}`); return text; };

/** The version before, unpacked once and kept for the next time. */
function unpacked(file, mark = "") {
  if (statSync(file).isDirectory()) return file;
  const { size, mtimeMs } = statSync(file), folder = join(made, `alt-${createHash("sha256").update(`${file} ${size} ${mtimeMs} ${mark}`).digest("hex").slice(0, 10)}`);
  if (existsSync(folder)) return folder;
  const waiting = `${folder}-neu`;
  rmSync(waiting, { recursive: true, force: true });
  mkdirSync(waiting, { recursive: true });
  try { execFileSync("unzip", ["-q", file, "-d", waiting], { stdio: "pipe" }); } catch { rmSync(waiting, { recursive: true }); fail(`${file} can't be unpacked. It has to be a zip file or a folder.`); }
  renameSync(waiting, folder);
  return folder;
}
const build = (async () => {
  await must(["site/scripts/prepare.mjs", "de/oelde"]);
  await must(["eigene-seite/bauen.mjs", "--ordner", ...process.argv.slice(2).filter((a) => /^--(fertig|vorschau|ohne=.*)$/.test(a))]);
  say("Oelde ist gebaut.");
})();
let before = unpacked(from[0]);
if (!existsSync(join(before, "places/de/oelde/scene.json"))) fail(`${from[0]} isn't a whole version of the page.${existsSync(join(before, "stand.json")) ? " It is a package of changes, so the version that it is for comes first: --alt=voll.zip,aenderung.zip" : ""}`);
// Each version is kept under its own sum, so one that was put together from other files is never taken for it.
for (const f of from.slice(1)) {
  const changes = unpacked(f), stand = join(changes, "stand.json");
  if (!existsSync(stand)) fail(`${f} isn't a package of changes that this command made.`);
  const into = join(made, `alt-${JSON.parse(readFileSync(stand, "utf8")).to.slice(0, 10)}`);
  if (!existsSync(into)) try { putTogether(before, changes, into); } catch (e) { fail(`${f}: ${e.message}`); }
  before = into;
}
await build;

const after = join(made, "oelde"), found = differencesOf(before, after), { files, steps, areas, full, notes } = found, [a, b] = files, same = [...b].filter(([f, sum]) => a.get(f) === sum).length + steps.renamed.length;
say(`${same} von ${b.size} Dateien sind Byte für Byte gleich geblieben. Neu: ${steps.fresh.length}.`);
for (const s of areas) say(`Geändert um ${s.at.map((v) => v.toFixed(5)).join(", ")}, bis ${Math.max(1, Math.round(s.far))} m weit: ${Object.entries(s.what).map(([k, n]) => `${k} ${n}`).join(", ")}`);
for (const n of notes) say(n);

// All that checks can go at once. The browser takes longest, so it looks at the first spots only, before and after.
const views = [...(option("blick") ? [option("blick")] : []), ...areas.map(({ at, far }) => [...at.map((v) => v.toFixed(6)), 0, Math.round(Math.min(400, Math.max(55, far * 2.4))), 0.55, 2].join(","))].slice(0, option("blick") ? 1 : 2);
const pictures = flag("ohne-bild") ? [] : views.flatMap((view, i) => [["vorher", before], ["nachher", after]].filter(([, folder]) => dirname(folder) === made).map(([when, folder]) => [`Bild ${i + 1} ${when}`, ["eigene-seite/pruefen.mjs", "blick", view, `${name}-${i + 1}-${when}`], { SEITE: basename(folder), GERAET: "stelle" }]));
const checks = [["Ortsprüfung", ["packages/opencities/bin/opencities.mjs", "check", "places/de/oelde"]], ["Prüfungen der Seite", ["--test", ...readdirSync(join(root, "eigene-seite")).filter((f) => f.endsWith(".test.mjs")).map((f) => `eigene-seite/${f}`), "packages/opencities/tests/apart.test.mjs"]], ...pictures];
const wrong = [];
await Promise.all(checks.map(async ([what, args, env]) => { const { code, text } = await run(args, env); say(`${what}: ${code ? "FEHLER" : "in Ordnung"}`); if (code) wrong.push(`${what}\n${text}`); }));
if (pictures.length) say(`Die Bilder liegen in ${join(made, "bilder")}.`);
if (wrong.length) fail(`\n${wrong.join("\n\n")}`);

const draft = /name="robots"|class="draft"/.test(readFileSync(join(after, "impressum.html"), "utf8"));
mkdirSync(parcel, { recursive: true });
writeParcel(after, parcel, found, { commit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(), draft });
execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: parcel });
writeFileSync(`${zip}.sha256`, `${createHash("sha256").update(readFileSync(zip)).digest("hex")}  ${basename(zip)}\n`);
say(`${zip} (${(statSync(zip).size / 1048576).toFixed(1)} MB), von ${sumOf(a).slice(0, 16)} zu ${sumOf(b).slice(0, 16)}`);
if (draft) say("Das ist ein ENTWURF, weil Angaben in betreiber.json fehlen. Er darf nicht öffentlich werden.");
if (full.length) { console.log(`\nDer kurze Weg reicht hier NICHT. Vor dem Veröffentlichen ist die volle Prüfung nötig (README.md, „Prüfen“):\n- ${full.join("\n- ")}`); process.exit(2); }
if (!areas.length && !notes.length) console.log("\nEs hat sich NICHTS geändert. Ist die Datei gespeichert, und liegt sie im richtigen Ordner?");
else console.log("\nDer kurze Weg reicht: Das Programm ist gleich geblieben, und geändert haben sich nur die genannten Stellen.");
