// Sagt, welcher Befehl welche Daten der Karte liest und schreibt, in welcher Reihenfolge sie laufen, und was nach einer Änderung neu laufen muss.
//   node eigene-seite/bauplan.mjs                                   alle Schritte in ihrer Reihenfolge
//   node eigene-seite/bauplan.mjs nach water.json scene.json#hills  was neu laufen muss, wenn sich diese Daten ändern
//   node eigene-seite/bauplan.mjs seit origin/main                  dasselbe für alles, was sich seit einem Stand in git geändert hat
//   node eigene-seite/bauplan.mjs messen walls                      führt einen Schritt in einer Kopie aus und vergleicht, was er liest und schreibt, mit dem Plan
//   node eigene-seite/bauplan.mjs messen water -- npm run water -- places/de/oelde --extract .cache/munster.osm.pbf
//   node eigene-seite/bauplan.mjs schreiben                         schreibt BAUPLAN.md neu
// Der Plan steht in bauplan.json, und BAUPLAN.md erklärt ihn. Der Befehl baut nichts an der Karte selbst.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, ".."), PLACE = "places/de/oelde/", CACHE = ".cache/", TILES = ["ground", "past"];
export const plan = JSON.parse(readFileSync(join(here, "bauplan.json"), "utf8"));
/** Files whose parts belong to different steps, or that hold something written by hand beside what a step makes. */
const PARTED = /^places\/de\/oelde\/((place|scene|turbines|street-things|parking|lines)\.json|extras\/[^/]+\.json)$/;
const git = (...args) => { const { status, stdout, stderr } = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 2 ** 28 }); if (status) throw new Error(stderr.trim()); return stdout; };

/** The full path of a name in the plan. Names without a folder of their own lie in the folder of the place, and `cache:` is what is too large for git. */
export const pathOf = (name) => (name.startsWith("cache:") ? `${CACHE}${name.slice(6)}/` : /^(eigene-seite|site|places)\//.test(name) ? name : PLACE + name);
/** Short again, as the plan writes it. */
export const nameOf = (path) => (path.startsWith(PLACE) ? path.slice(PLACE.length) : path.startsWith(CACHE) ? `cache:${path.slice(CACHE.length).split("/")[0]}` : path);

const patterns = new Map();
/** Whether a path, such as `places/de/oelde/scene.json#hills`, is what a name in the plan means. Without `#`, either side stands for the whole file. */
export function covers(name, path) {
  if (!patterns.has(name)) {
    const [file, part] = pathOf(name).split("#"), all = file.endsWith("/") ? `${file}*` : file;
    patterns.set(name, { file: new RegExp(`^${all.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`), part });
  }
  const { file, part } = patterns.get(name), [own, piece] = path.split("#");
  return file.test(own) && (!part || !piece || part === piece);
}
const anyOf = (names, path) => names.some((name) => covers(name, path));
/** Everything that a step writes, whole or in part. */
export const madeBy = (step) => [...step.writes, ...(step.changes ?? [])];
/** Everything that a step may look at, and why it may: also what it reads in an older state on purpose, what people wrote into its own file by hand, and `loads`, which the shared kit of the drawing scripts opens without most of them using it. */
const seenBy = (step) => [...step.reads, ...madeBy(step), ...Object.keys(step.early ?? {}), ...(step.keeps ?? []), ...plan.loads, ...(step.credits ? ["place.json#sources"] : [])];

/** All files of the map and of the page's data, and the parts of those that several steps share. */
export function everything() {
  const files = git("ls-files", "--cached", "--others", "--exclude-standard", "--deduplicate", "--", PLACE, "eigene-seite/*.json").split("\n").filter((f) => f && existsSync(join(root, f)));
  return files.flatMap((f) => (PARTED.test(f) ? Object.keys(JSON.parse(readFileSync(join(root, f), "utf8"))).map((key) => `${f}#${key}`) : [f]));
}

const imports = new Map();
/** The programs in this repository that a step's own script is made of. What the builder itself is made of doesn't count, or every small change there would make everything due. */
export function programsOf({ run }) {
  const first = run.match(/\b(site\/scripts\/art|eigene-seite)\/[\w-]+\.(mjs|py)\b/)?.[0], all = new Set(first ? [first] : []);
  for (const file of all) {
    if (!imports.has(file)) imports.set(file, existsSync(join(root, file)) ? [...readFileSync(join(root, file), "utf8").matchAll(/\bfrom "(\.[^"]+)"/g)].map(([, to]) => join(dirname(file), to)).filter((f) => /^(site\/scripts\/art|eigene-seite)\//.test(f)) : []);
    for (const f of imports.get(file)) all.add(f);
  }
  return all;
}

/** What has to run again, in order, after these paths changed. Each step comes with what made it necessary. */
export function dueAfter(changed, { steps } = plan) {
  const stale = new Map(changed.map((path) => [path, null])), due = [];
  for (const step of steps) {
    // What a step only adds to, such as the trees, makes it due too: whoever wrote it again has lost that. So does what people wrote by hand into its own file, because the step works it in.
    const because = step.when ? [] : [...stale].filter(([path]) => anyOf([...step.reads, ...(step.changes ?? []), ...(step.keeps ?? [])], path) || programsOf(step).has(path));
    if (!because.length) continue;
    due.push({ step, because: [...new Set(because.map(([path]) => nameOf(path)))] });
    for (const name of madeBy(step)) for (const path of pathsOf(name)) if (!stale.has(path)) stale.set(path, step.id);
  }
  return due;
}
let known;
/** The paths that a name in the plan stands for now. One that isn't there yet stands for itself. */
function pathsOf(name) { known ??= everything(); const found = known.filter((path) => covers(name, path)); return found.length ? found : [pathOf(name)]; }

/** Mistakes in the plan itself, as sentences. */
export function problemsOf({ steps, sources, byHand } = plan, all = everything()) {
  const bad = [], ids = new Set(), usual = steps.filter((s) => !s.when);
  for (const s of steps) {
    if (ids.has(s.id)) bad.push(`„${s.id}“ steht zweimal im Plan`);
    ids.add(s.id);
    for (const n of s.needs) if (!sources[n]) bad.push(`„${s.id}“ braucht „${n}“, das nicht unter sources steht`);
  }
  for (const path of all) {
    const writers = usual.filter((s) => anyOf(s.writes, path)), changers = usual.filter((s) => anyOf(s.changes ?? [], path)), last = Math.max(-1, ...[...writers, ...changers].map((s) => steps.indexOf(s)));
    for (const s of steps) if (!s.when && anyOf(s.reads, path) && steps.indexOf(s) < last && !anyOf(Object.keys(s.early ?? {}), path) && !anyOf(madeBy(s), path)) bad.push(`„${s.id}“ liest ${nameOf(path)}, aber „${steps[last].id}“ schreibt es erst danach`);
    for (const s of changers) if (writers.some((w) => steps.indexOf(w) > steps.indexOf(s))) bad.push(`„${s.id}“ ändert ${nameOf(path)}, bevor es geschrieben ist`);
    if (!steps.some((s) => anyOf(madeBy(s), path)) && !Object.keys(byHand).some((name) => covers(name, path))) bad.push(`Woher ${nameOf(path)} kommt, steht weder bei einem Schritt noch unter byHand`);
  }
  return [...new Set(bad)];
}

/** The parts of a JSON file that differ between two texts of it. */
function partsChanged(before, after) {
  const parsed = (text) => { try { return JSON.parse(text); } catch { return {}; } }, old = parsed(before), now = parsed(after);
  return [...new Set([...Object.keys(old), ...Object.keys(now)])].filter((key) => JSON.stringify(old[key]) !== JSON.stringify(now[key]));
}
/** The paths that differ between a state in git and the files here. Of files with parts, only the parts that differ. */
export function changedSince(state) {
  // Of the page itself, only what its data is made with counts.
  const programs = new Set(plan.steps.flatMap((s) => [...programsOf(s)]));
  const files = git("diff", "--name-only", "--no-renames", state, "--", PLACE, "eigene-seite", "site/scripts/art").split("\n").filter((f) => f && (/^(places|site)\/|^eigene-seite\/[^/]+\.json$/.test(f) || programs.has(f)));
  return files.flatMap((f) => {
    if (!PARTED.test(f)) return [f];
    const now = existsSync(join(root, f)) ? readFileSync(join(root, f), "utf8") : "", { stdout } = spawnSync("git", ["show", `${state}:${f}`], { cwd: root, encoding: "utf8", maxBuffer: 2 ** 28 });
    return partsChanged(stdout, now).map((key) => `${f}#${key}`);
  });
}

const sums = (folder) => new Map(readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => { const path = join(f.parentPath, f.name); return [path.slice(folder.length + 1), createHash("sha1").update(readFileSync(path)).digest("hex")]; }));
/** Runs a command in a copy of the repository and says what it read and wrote. Files that a picture program opens by itself show only once they changed. */
export function trace(command, { say = false } = {}) {
  const copy = mkdtempSync(join(tmpdir(), "bauplan-")), notes = join(copy, "spur.txt");
  try {
    for (const name of ["package.json", "packages", "live", "eigene-seite", "site/package.json", "site/scripts", "site/src", "places"]) cpSync(join(root, name), join(copy, name), { recursive: true, filter: (f) => !f.endsWith("/node_modules") });
    symlinkSync(join(root, "node_modules"), join(copy, "node_modules"));
    // Downloads are shared. The tiles of the ground and the old maps are not, because `ground` and `past` delete them before they write new ones.
    mkdirSync(join(copy, CACHE));
    for (const name of existsSync(join(root, CACHE)) ? readdirSync(join(root, CACHE)) : []) {
      if (TILES.includes(name)) cpSync(join(root, CACHE, name), join(copy, CACHE, name), { recursive: true, dereference: true, mode: constants.COPYFILE_FICLONE }); else symlinkSync(join(root, CACHE, name), join(copy, CACHE, name));
    }
    writeFileSync(notes, "");
    const before = sums(join(copy, "places")), { status } = spawnSync(command, { cwd: copy, shell: true, stdio: say ? "inherit" : "ignore", env: { ...process.env, SPUR: notes, SPUR_ORDNER: copy, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import ${join(here, "bauplan-spur.mjs")}` } });
    const lines = readFileSync(notes, "utf8").trim().split("\n").map((l) => [l.slice(0, l.indexOf(" ")), l.slice(l.indexOf(" ") + 1)]), of = (kind) => lines.filter(([k]) => k === kind).map(([, p]) => p);
    const changed = [...sums(join(copy, "places"))].filter(([f, sum]) => before.get(f) !== sum).map(([f]) => `places/${f}`);
    // Of a file with parts, the parts that are different now say more than its name.
    const inParts = (f) => { if (!PARTED.test(f) || !changed.includes(f) || !existsSync(join(root, f))) return [f]; const parts = partsChanged(readFileSync(join(root, f), "utf8"), readFileSync(join(copy, f), "utf8")); return parts.length ? parts.map((key) => `${f}#${key}`) : [f]; };
    return { status, reads: of("liest"), parts: of("teil"), whole: of("ganz"), writes: [...new Set([...of("schreibt"), ...changed].flatMap(inParts))], changed };
  } finally { rmSync(copy, { recursive: true, force: true }); }
}
/** Files that count: the map, the data of the page, what the drawing scripts keep as JSON, and the large tiles. Programs, downloads and maps of OpenStreetMap don't. */
const counts = (path) => path.startsWith(PLACE) || /^eigene-seite\/[^/]+\.json$/.test(path) || /^site\/scripts\/art\/.*\.json$/.test(path) || /^\.cache\/(ground|past)\//.test(path);
/** Where what a command did differs from what the plan says about its step. */
export function differs(step, { reads, parts, whole = [], writes }) {
  const called = plan.steps.filter((s) => step.runs?.includes(s.id)), may = [step, ...called].flatMap(seenBy), made = [step, ...called].flatMap((s) => [...madeBy(s), ...(s.credits ? ["place.json#sources"] : [])]), short = (list) => [...new Set(list.map((p) => (/^places\/de\/oelde\/(extras|models|near|buildings|flood|shaft)\/|^\.cache/.test(p) && !p.includes("#") ? `${nameOf(p).split("/")[0]}/`.replace(/^(cache:\w+)\/$/, "$1") : nameOf(p))))];
  return [
    ...short(reads.filter((p) => counts(p) && !anyOf(may, p))).map((p) => `liest ${p}, und im Plan fehlt es`), ...short(parts.filter((p) => !anyOf(may, p))).map((p) => `liest ${p}, und im Plan fehlt es`),
    ...[...new Set(writes.filter((p) => counts(p) && !anyOf(made, p)).map(nameOf))].map((p) => `schreibt ${p}, und im Plan fehlt es`),
    ...step.reads.filter((name) => !name.startsWith("cache:") && !name.endsWith(".webp") && !(name.includes("#") ? [...parts, ...whole] : reads).some((p) => covers(name, p))).map((name) => `liest ${name} nicht, obwohl es im Plan steht`),
  ];
}

/** Names as code. More than four files of one folder are only counted, because bauplan.json lists them. */
const code = (names) => {
  const folder = (n) => n.match(/^(models|near|buildings)\/./)?.[1], many = (n) => folder(n) && names.filter((m) => folder(m) === folder(n)).length;
  return [...new Set(names.map((n) => (many(n) > 4 ? `${many(n)} Einträge in \`${folder(n)}/\`` : `\`${n}\``)))].join(", ");
};
/** The tables of BAUPLAN.md. */
export function tables({ steps, sources, byHand, others } = plan) {
  const out = [], cell = (text) => text.replaceAll("|", "\\|");
  let n = 0;
  for (const group of new Set(steps.map((s) => s.group))) {
    out.push(`### ${group}`, "", "| Nr. | Schritt | Liest | Schreibt | Von außen |", "| --- | --- | --- | --- | --- |");
    for (const s of steps.filter((s) => s.group === group)) {
      const more = [s.when && `Läuft nur ${s.when}.`, ...Object.entries(s.early ?? {}).map(([name, why]) => `\`${name}\` liest er vor dessen letztem Schritt: ${why}.`), s.keeps && `Behält ${code(s.keeps)}, von Hand geschrieben.`, s.runs && `Startet am Ende selbst ${code(s.runs)}.`, s.note && `${s.note}.`].filter(Boolean);
      out.push(`| ${++n} | **${s.id}**: ${cell(s.does)}.<br>\`${cell(s.run)}\`${more.length ? `<br>${cell(more.join(" "))}` : ""} | ${code(s.reads) || "–"} | ${[code(s.writes), s.changes && `ändert ${code(s.changes)}`, s.credits && "ergänzt Quellen"].filter(Boolean).join("; ")} | ${s.needs.map((k) => sources[k].name).join(", ") || "–"} |`);
    }
    out.push("");
  }
  out.push("## Was von außen kommt", "", "| Quelle | Aus der Cloud, am 2. Januar 2027 | Hinweis |", "| --- | --- | --- |", ...Object.values(sources).map((s) => `| ${s.name} | ${s.cloud} | ${s.note ?? ""} |`), "");
  out.push("## Was kein Befehl schreibt", "", "| Datei | Woher |", "| --- | --- |", ...Object.entries(byHand).map(([name, from]) => `| \`${name}\` | ${cell(from)} |`), "");
  out.push("## Befehle, die nicht im Plan stehen", "", "| Befehl | Warum |", "| --- | --- |", ...Object.entries(others).map(([name, why]) => `| \`${name}\` | ${cell(why)} |`), "");
  return out.join("\n");
}
const MARK = "<!-- Ab hier schreibt `node eigene-seite/bauplan.mjs schreiben`. Änderungen gehören in bauplan.json. -->";
export const written = () => { const text = readFileSync(join(here, "BAUPLAN.md"), "utf8"); return `${text.slice(0, text.indexOf(MARK) + MARK.length)}\n\n${tables()}`; };

function list(changed) {
  if (!changed.length) return console.log("Nichts hat sich geändert.");
  const due = dueAfter(changed), made = new Set(changed), names = [...new Set(changed.map(nameOf))];
  console.log(`Geändert: ${names.slice(0, 12).join(", ")}${names.length > 12 ? ` und ${names.length - 12} weitere` : ""}\n`);
  if (!due.length) return console.log("Kein Schritt liest das. Nur die Seite muss neu gebaut werden.");
  due.forEach(({ step, because }, i) => {
    const fresh = madeBy(step).some((name) => [...made].some((p) => covers(name, p)));
    console.log(`${String(i + 1).padStart(2)}. ${step.id}, wegen ${because.slice(0, 4).join(", ")}${because.length > 4 ? " …" : ""}${fresh ? " (seine Ausgabe ist in der Änderung schon dabei)" : ""}\n    ${step.run}${step.needs.length ? `\n    braucht ${step.needs.map((k) => plan.sources[k].name).join(", ")}` : ""}`);
  });
  console.log("\nDanach die Karte vorbereiten und die Seite bauen, siehe README.md unter „Nach einer Änderung an der Karte“.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, ...rest] = process.argv.slice(2);
  if (!what) plan.steps.forEach((s, i) => console.log(`${String(i + 1).padStart(2)}. ${s.id}: ${s.does}${s.when ? ` (nur ${s.when})` : ""}\n    ${s.run}`));
  else if (what === "nach" && rest.length) {
    const wrong = rest.filter((name) => !pathsOf(name).some((p) => everything().includes(p)) && !name.startsWith("cache:"));
    if (wrong.length) { console.error(`Das gibt es nicht: ${wrong.join(", ")}. Namen stehen in BAUPLAN.md, etwa water.json, scene.json#hills oder extras/.`); process.exitCode = 1; } else list(rest.flatMap((name) => (name.startsWith("cache:") ? [pathOf(name)] : pathsOf(name))));
  } else if (what === "seit" && rest.length === 1) list(changedSince(rest[0]));
  else if (what === "messen" && rest.length) {
    const step = plan.steps.find((s) => s.id === rest[0]), command = rest[1] === "--" ? rest.slice(2).join(" ") : step?.run;
    if (!step || /[<[…]/.test(command)) { console.error(step ? `„${step.id}“ braucht Angaben. Schreib den ganzen Befehl dahinter: messen ${step.id} -- ${step.run}` : `Einen Schritt „${rest[0]}“ gibt es nicht.`); process.exitCode = 1; } else {
      const got = trace(command, { say: true }), wrong = differs(step, got);
      console.log(`\n${got.status ? `Der Befehl brach ab (${got.status}), also fehlt vielleicht etwas. ` : ""}${wrong.length ? `Anders als im Plan: Der Schritt „${step.id}“\n${wrong.map((w) => `- ${w}`).join("\n")}` : "Stimmt mit dem Plan überein."}\nDanach anders als vorher: ${got.changed.map(nameOf).join(", ") || "nichts"}`);
      process.exitCode = wrong.length || got.status ? 1 : 0;
    }
  } else if (what === "schreiben") writeFileSync(join(here, "BAUPLAN.md"), written());
  else { console.error("Das kennt der Befehl nicht. Oben in bauplan.mjs steht, was er kann."); process.exitCode = 1; }
}
