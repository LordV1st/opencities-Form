// What is different between two finished versions of the page, file by file and spot by spot. `kurz.mjs` uses it for small changes.
import { createHash } from "node:crypto";
import { constants, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HEADS } from "../packages/opencities/src/builder/extras.mjs";
import { boxOf, METERS, metersFrom } from "../packages/opencities/src/builder/geo.mjs";
import { cornersOf } from "../packages/opencities/src/builder/models.mjs";
import { LOOKS } from "../packages/opencities/src/engine/tree-shapes.mjs";

const PLACE = "places/de/oelde/", hash = (data) => createHash("sha256").update(data).digest("hex");
/** Every file of a folder with its SHA-256, in the order of `LC_ALL=C sort`. */
export function filesOf(folder) {
  const found = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(folder.length + 1).replaceAll("\\", "/"));
  return new Map(found.sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b))).map((f) => [f, hash(readFileSync(join(folder, f)))]));
}
/** The files as `find . -type f | LC_ALL=C sort | xargs shasum -a 256` lists them, and the SHA-256 of that list, which names a version of the page. */
const listOf = (files) => [...files].map(([f, sum]) => `${sum}  ./${f}\n`).join("");
export const sumOf = (files) => hash(listOf(files));
const readList = (text) => new Map(text.split("\n").filter(Boolean).map((l) => [l.slice(68), l.slice(0, 64)]));

/** How to make the new version from the old one: files with new content, files that only got another name or are needed twice, and files that go. */
export function stepsFrom(before, after) {
  const where = new Map([...before].map(([f, sum]) => [sum, f])), fresh = [], renamed = [];
  for (const [f, sum] of after) if (before.get(f) !== sum) { if (where.has(sum)) renamed.push([where.get(sum), f]); else fresh.push(f); }
  return { fresh, renamed, gone: [...before.keys()].filter((f) => !after.has(f)) };
}
/** Puts a version together from the one before and a package of changes, into a new folder, and stops unless every file is as the package says. */
export function putTogether(before, parcel, into) {
  if (existsSync(into)) throw new Error(`${into} is there already`);
  const text = (f) => readFileSync(join(parcel, f), "utf8"), { from, to } = JSON.parse(text("stand.json")), old = filesOf(before), list = readList(text("alle-dateien.sha256"));
  if (sumOf(old) !== from) throw new Error(`These changes are for the version ${from}, and not for ${sumOf(old)}`);
  const renamed = new Map(text("umbenannt.tsv").split("\n").filter(Boolean).map((l) => l.split("\t").reverse()));
  // Under its real name only once it is whole and checked, so nobody takes half a version for a finished one.
  const waiting = `${into}-neu`;
  rmSync(waiting, { recursive: true, force: true });
  for (const f of list.keys()) {
    const fresh = join(parcel, "dateien", f), target = join(waiting, f);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(existsSync(fresh) ? fresh : join(before, renamed.get(f) ?? f), target, constants.COPYFILE_FICLONE);
  }
  const made = filesOf(waiting);
  if (listOf(made) !== listOf(list) || sumOf(made) !== to) { rmSync(waiting, { recursive: true, force: true }); throw new Error("The files are not what the package says"); }
  renameSync(waiting, into);
  return made;
}

/** The page says when it was built, and the names of built files hold a mark of what is in them. Without it, a file that only loads another one under a new name stays the same. */
const plain = (text) => text.replace(/ data-version="[^"]*"/, "").replace(/<(?:meta (?:property="og:(?:url|image)"|name="twitter:card")|link rel="canonical")[^>]*>\n?/g, "").replace(/-(?:[0-9A-Z]{8}(?=\.js(?:on)?\b)|[0-9a-f]{8}(?=\.css\b))/g, "").replace(/(?<=squares\/)[0-9a-f]{12}(?=\/)/g, "").replace(/\d{1,2}\. (?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) \d{4}/g, "");
/** The lists for the search, for the cards of buildings and for the solar power of roofs are built like code, but they are data. */
const LISTS = /^app\/(orte|namen|daecher)-/, TEXT = /\.(js|css|html|json|txt)$|^_/, READ = /^(quellen|impressum|datenschutz|404)\.html$|^lizenzen\.txt$/;
const kindOf = (f) => (f.startsWith(PLACE) ? "map" : LISTS.test(f) ? "lists" : READ.test(f) ? "words" : "program");
/** What the program is made of, without the marks in its names. Several files are only called "chunk", so they are told apart by what is in them. */
function programOf(folder, files, other) {
  const out = new Map();
  for (const [f, sum] of files) if (kindOf(f) === "program") { const key = `${plain(f)} ${other.get(f) === sum || !TEXT.test(f) ? sum : hash(plain(readFileSync(join(folder, f), "utf8")))}`; out.set(key, f); }
  return out;
}

const count = (list) => { const n = new Map(); for (const x of list) { const k = JSON.stringify(x); n.set(k, (n.get(k) ?? 0) + 1); } return n; };
/** The entries that only one of two lists has. */
const only = (a, b) => { const n = count(b); return a.filter((x) => { const k = JSON.stringify(x), left = n.get(k) ?? 0; if (left) n.set(k, left - 1); return !left; }); };
const either = (a = [], b = []) => [...only(a, b), ...only(b, a)];
const pairs = (list) => Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2], list[i * 2 + 1]]);
const sums = (list) => { let s = 0; return list.map((v) => (s += v)); };
/** The height of each large square of the ground, with its finer heights where it has some. */
function squaresOf({ across, steps, fine }) {
  const up = sums(steps), own = new Map(up.map((h, k) => [k, `${h}`]));
  if (fine) { const heights = sums(fine.steps), n = fine.across ** 2; sums(fine.squares).forEach((k, i) => own.set(k, `${up[k]} ${heights.slice(i * n, (i + 1) * n)}`)); }
  return own;
}
/**
 * Where two versions of the map differ, in meters east and north of its middle, with what is there. What can't be put down to a spot is in
 * `anywhere`, and then nobody can say that only a few spots changed.
 */
function spotsOf(before, after, changed) {
  const spots = [], anywhere = [], notes = [], load = (folder, f) => (existsSync(join(folder, f)) ? JSON.parse(readFileSync(join(folder, f), "utf8")) : null), both = (f) => [before, after].map((folder) => load(folder, PLACE + f) ?? {});
  const [was, now] = both("place.json"), { center: [lat0, lon0] } = now, meters = metersFrom(now.center);
  const add = (what, points) => { for (const p of points) spots.push({ at: p, what }); };
  const scenes = both("scene.json"), keysOf = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /** Where a building of the map is, by its id. */
  const known = new Map(scenes.flatMap((s) => [...(s.buildings ?? []).map(([id, , x, y]) => [id, [x / 2, y / 2]]), ...(s.parts ?? []).map((p) => [p[9], [p[10] / 2, p[11] / 2]]), ...(s.models ?? []).flatMap((m) => [[m.name, middleOf(m)], ...(m.id ? [[m.id, middleOf(m)]] : [])])]));
  function middleOf(m) { return m.near ? m.near.map((v) => v / 10) : [m.corners[0] / 10, m.corners[2] / 10]; }
  const byId = (what, ids, f) => { for (const id of ids) if (known.has(id)) add(what, [known.get(id)]); else anywhere.push(`${f}: ${id}`); };
  const READERS = {
    "place.json"() {
      byId("Modell", either(was.astc, now.astc), "place.json: astc");
      for (const k of keysOf(was, now)) if (!["squares", "counts", "sources", "astc"].includes(k) && !same(was[k], now[k])) anywhere.push(`place.json: ${k}`);
      if (!same(was.sources, now.sources)) notes.push("Die Liste der Quellen ist anders.");
    },
    "scene.json"() {
      const [a, b] = scenes, HALF = { buildings: 2, parts: 10, stadiums: 1 };
      for (const k of keysOf(a, b)) {
        if (k === "gone" || same(a[k], b[k])) continue;
        if (HALF[k] !== undefined) add("Haus", either(a[k], b[k]).flatMap((r) => pairs(r.slice(HALF[k])).map((p) => p.map((v) => v / 2))));
        else if (k === "models") for (const m of either(a[k], b[k])) { const [x0, y0, x1, y1] = boxOf(cornersOf(m).map(([x, , y]) => [x / 10, y / 10])); add("Modell", [[x0, y0], [x1, y1]]); }
        else if (k === "hills" && a[k].half === b[k].half && a[k].across === b[k].across && a[k].low === b[k].low) {
          const { half, across } = b[k], cell = (2 * half) / (across - 1), [p, q] = [a[k], b[k]].map(squaresOf);
          add("Boden", [...q].filter(([n, h]) => p.get(n) !== h).map(([n]) => [((n % across) + 0.5) * cell - half, half - (Math.floor(n / across) + 0.5) * cell]));
        } else anywhere.push(`scene.json: ${k}`);
      }
    },
    // A tree is also another one when it got another look, because its number in the list says how it looks.
    "trees.bin"() {
      const [a, b] = [before, after].map((folder) => { const t = readFileSync(join(folder, `${PLACE}trees.bin`)), all = new Int16Array(t.buffer.slice(t.byteOffset, t.byteOffset + t.length)); return Array.from({ length: all.length / 3 }, (_, i) => [...all.subarray(i * 3, i * 3 + 3), i % LOOKS]).filter((t) => t[2]); });
      add("Baum", either(a, b).map(([x, y]) => [x / 2, y / 2]));
    },
    "street-things.json"() {
      const [a, b] = both("street-things.json");
      for (const k of keysOf(a, b)) if (same(a[k], b[k])) continue; else if (Array.isArray(b[k] ?? a[k]) && !["source", "skip"].includes(k)) add(k === "fences" ? "Zaun" : ["hedges", "shrubs", "bushes"].includes(k) ? "Hecke" : k === "signs" ? "Schild" : "Straßenrand", either(a[k], b[k]).flatMap((r) => (HEADS[k] ? pairs(r.slice(HEADS[k])) : [r.slice(0, 2)]).map((p) => p.map((v) => v / 10)))); else if (k !== "read") anywhere.push(`street-things.json: ${k}`);
    },
    "edits.json"() {
      const [a, b] = both("edits.json");
      for (const id of keysOf(a.buildings, b.buildings)) if (!same(a.buildings[id], b.buildings[id])) { const drawn = [a, b].flatMap((e) => e.buildings[id]?.sections ?? []); if (drawn.length) add("Haus", drawn.flatMap((s) => s.outline.map(meters))); else byId("Haus", [id], "edits.json"); }
      add("Geschäft", either(a.businesses, b.businesses).map((x) => meters(x.at)));
    },
    "facts.json"() { const [a, b] = both("facts.json"); byId("Name", keysOf(a, b).filter((id) => !same(a[id], b[id])), "facts.json"); },
    "street.json"() {
      const [a, b] = both("street.json");
      add("Geschäft", either(a.shops, b.shops).map((s) => meters(s.at)));
      for (const k of keysOf(a, b)) if (!["shops", "read"].includes(k) && !same(a[k], b[k])) anywhere.push(`street.json: ${k}`);
    },
  };
  const squares = [], done = new Set();
  for (const f of changed) {
    if (LISTS.test(f)) continue;
    const name = f.slice(PLACE.length), base = name.replace(/^edits-light\.json$/, "edits.json");
    if (name.startsWith("squares/")) squares.push(name.split("/").at(-1));
    else if (name.startsWith("near/")) byId("Modell", [name.slice(5).replace(/(-small|-astc)?\.bin$/, "")], name);
    else if (!READERS[base]) anywhere.push(name);
    else if (!done.has(base)) { done.add(base); READERS[base](); }
  }
  // Where the ground is cut open is written only into the first file of the map. A cut is told by its edge and the heights of its floor.
  const [cuts, others] = [[before, was], [after, now]].map(([folder, { squares: s }]) => load(folder, `${PLACE}squares/${s?.made}/base.json`)?.hills?.pits ?? []);
  add("Boden", either(cuts, others).flatMap(({ edge }) => edge.map(([x, z]) => [x, -z])));
  // A square of the map may only change where something in it did.
  const boxes = new Map([was, now].flatMap((p) => (p.squares?.spots ?? []).map((s) => [s.key, s.box.map((v) => v / 2)])));
  for (const name of squares) {
    if (/^base/.test(name)) continue;
    const key = name.replace(/(-(small|tight))?\.json$/, ""), house = known.get(key), box = boxes.get(key) ?? (house && [house[0], house[1], house[0], house[1]]);
    if (!box || !spots.some(({ at: [x, y] }) => x > box[0] - 60 && y > box[1] - 60 && x < box[2] + 60 && y < box[3] + 60)) anywhere.push(`squares/${name}`);
  }
  return { spots, anywhere, notes, place: ([x, y]) => [lat0 + y / METERS, lon0 + x / (METERS * Math.cos((lat0 * Math.PI) / 180))] };
}
/** Spots that lie close together, as one area with its middle and how far it reaches. */
export function areasOf(spots, apart = 120) {
  const areas = [];
  for (const { at: [x, y], what } of spots) {
    const near = areas.filter(({ box: b }) => x > b[0] - apart && y > b[1] - apart && x < b[2] + apart && y < b[3] + apart), own = { box: [x, y, x, y], what: { [what]: 1 } };
    for (const a of near) { areas.splice(areas.indexOf(a), 1); own.box = own.box.map((v, i) => (i < 2 ? Math.min : Math.max)(v, a.box[i])); for (const [k, n] of Object.entries(a.what)) own.what[k] = (own.what[k] ?? 0) + n; }
    areas.push(own);
  }
  return areas.map(({ box: [x0, y0, x1, y1], what }) => ({ at: [(x0 + x1) / 2, (y0 + y1) / 2], far: Math.hypot(x1 - x0, y1 - y0) / 2, what }));
}

/** Everything that is different, and why that would need the full check. */
export function differencesOf(before, after) {
  const files = [filesOf(before), filesOf(after)], [a, b] = files, steps = stepsFrom(a, b), full = [];
  const old = programOf(before, a, b), own = programOf(after, b, a), program = [...[...own].filter(([k]) => !old.has(k)), ...[...old].filter(([k]) => !own.has(k))].map(([, f]) => plain(f));
  if (program.length) full.push(`Das Programm der Seite ist anders: ${[...new Set(program)].join(", ")}`);
  // Squares lie in a folder that is named after all of them, so the same file has a new path after every change.
  const [past, next] = files.map((list) => new Map([...list].map(([f, sum]) => [plain(f), [f, sum]])));
  const changed = [...next].filter(([k, [, sum]]) => kindOf(k) === "map" && past.get(k)?.[1] !== sum).map(([, [f]]) => f).concat([...past].filter(([k]) => kindOf(k) === "map" && !next.has(k)).map(([, [f]]) => f));
  const { spots, anywhere, notes, place } = spotsOf(before, after, changed);
  if (anywhere.length) full.push(`Geändert, ohne dass eine Stelle dazu bekannt ist: ${anywhere.slice(0, 12).join(", ")}${anywhere.length > 12 ? ` und ${anywhere.length - 12} weitere` : ""}`);
  const areas = areasOf(spots).map((s) => ({ ...s, at: place(s.at) }));
  if (areas.length > 6) full.push(`${areas.length} Stellen sind zu viele für den kurzen Weg.`);
  for (const s of areas) if (s.far > 300) full.push(`Die Änderung um ${s.at.map((v) => v.toFixed(5))} reicht ${Math.round(s.far)} m weit.`);
  for (const [k, [f, sum]] of next) if (kindOf(f) === "words" && past.get(k)?.[1] !== sum && (!past.has(k) || plain(readFileSync(join(before, past.get(k)[0]), "utf8")) !== plain(readFileSync(join(after, f), "utf8")))) notes.push(`Der Text von ${f} ist anders.`);
  if ([...new Set([...past.keys(), ...next.keys()])].some((k) => LISTS.test(k) && past.get(k)?.[1] !== next.get(k)?.[1])) notes.push("Die Suche oder die Namen der Häuser sind anders.");
  const [was, now] = [before, after].map((folder) => readFileSync(join(folder, "index.html"), "utf8").match(/<link rel="canonical" href="([^"]*)"/)?.[1]);
  if (was !== now) notes.push(now ? `Die Seite nennt jetzt ${now} als ihre Adresse${was ? ` und nicht mehr ${was}` : ""}.` : "Die Seite nennt keine Adresse mehr. So gehört sie nur in eine Vorschau und nicht auf die öffentliche Seite.");
  return { files, steps, areas, full, notes };
}
/** Writes a package of changes: new files, what stays under another name, what goes, and the list of all files that the finished version has. */
export function writeParcel(after, folder, { files: [a, b], steps: { fresh, renamed, gone }, full, areas, notes }, more = {}) {
  for (const f of fresh) { mkdirSync(dirname(join(folder, "dateien", f)), { recursive: true }); copyFileSync(join(after, f), join(folder, "dateien", f)); }
  const put = (f, text) => writeFileSync(join(folder, f), text);
  put("alle-dateien.sha256", listOf(b));
  put("umbenannt.tsv", renamed.map((r) => `${r.join("\t")}\n`).join(""));
  put("weg.txt", gone.map((f) => `${f}\n`).join(""));
  put("stand.json", `${JSON.stringify({ from: sumOf(a), to: sumOf(b), files: b.size, fresh: fresh.length, renamed: renamed.length, gone: gone.length, check: full.length ? "voll" : "kurz", why: full, areas, notes, ...more }, null, 2)}\n`);
  put("LIESMICH.txt", `Änderungspaket für die Seite „Oelde erkunden“

Es enthält nur, was gegenüber der vorigen Fassung neu ist. Ein Skript ist nicht dabei.${more.draft ? "\n\nENTWURF: Angaben in betreiber.json fehlen. Dieses Paket darf nicht öffentlich werden." : ""}

1. Prüfen, dass die vorige Fassung stimmt. In ihrem Ordner muss
   find . -type f | LC_ALL=C sort | tr '\\n' '\\0' | xargs -0 shasum -a 256 | shasum -a 256
   diese Summe ergeben: ${sumOf(a)}
2. In einem neuen Ordner jede Datei aus alle-dateien.sha256 anlegen:
   - steht sie in dateien/, dann von dort,
   - steht sie in umbenannt.tsv (alter Pfad, Tabulator, neuer Pfad), dann aus der vorigen Fassung unter dem alten Pfad,
   - sonst aus der vorigen Fassung unter demselben Pfad.
   Die Dateien in weg.txt fallen weg.
3. Prüfen: shasum -a 256 -c alle-dateien.sha256, und der Ordner hat genau ${b.size} Dateien. Die Summe wie in Schritt 1 ist dann
   ${sumOf(b)}

Geprüft wurde ${full.length ? `NOCH NICHT VOLL. Vor dem Veröffentlichen ist die volle Prüfung nötig, denn:\n- ${full.join("\n- ")}` : "auf dem kurzen Weg: Das Programm ist gleich geblieben, und geändert haben sich nur die Stellen in stand.json."}
`);
}
