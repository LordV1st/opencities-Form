// Builds Oelde's own page as a folder of plain files, and as a zip for Cloudflare Pages. See README.md.
//   node eigene-seite/bauen.mjs            a draft, with gaps marked where the operator's details are missing
//   node eigene-seite/bauen.mjs --fertig   for the public page. It stops when a detail is missing
//   node eigene-seite/bauen.mjs --vorschau for a preview, which names no address. Goes together with the others
//   node eigene-seite/bauen.mjs --ausblick a preview that also lists the themes that are still being made
//   node eigene-seite/bauen.mjs --ohne=a2  leaves out live data and what shows it, here the A2. Also "wetter", "warnung" and "flug". Goes together with the others
//   node eigene-seite/bauen.mjs --vorschau --wolken=50  a preview that opens with half the sky in clouds whatever the weather is, to look at their shadows
//   node eigene-seite/bauen.mjs --ordner   only the folder and no zip, which is faster. Goes together with the others
// Run `npm run prepare-data -w site` first, whenever something in places/de/oelde changed.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";
import { extrasIn } from "../packages/opencities/src/builder/apart.mjs";
import { drawnIn } from "../packages/opencities/src/builder/drawn.mjs";
import { drawnRoofs } from "../packages/opencities/src/builder/solar.mjs";
import { helperBundle } from "../packages/opencities/src/helper-bundle.mjs";
import { informed, known, turned } from "./angaben.mjs";
import { layRoofs, plantsOn } from "./daecher.mjs";
import { discreet, FIRM, isHome, livedHouses, livedOf, streetsOf } from "./haeuser.mjs";
import { added, besides, correct, moved, renamed, roofless, sought } from "./korrigieren.mjs";
import { SOURCES } from "./live/quellen.js";
import { LIMITS, QUARTERS } from "./seite/bauland.js";
import { madeFrom, MONUMENT_PHOTOGRAPHERS, photographersOf, REBUILT, tappable } from "./nachgebaut.mjs";
import { schoolsOf, SITES } from "./schulen.mjs";
import { inWords, monthOf, number, together } from "./seite/bau.js";
import { EACH } from "./seite/einwohner.js";
import { shownOf } from "./seite/pendler.js";
import { GROUND, REACH, SNOW, SWING } from "./seite/klima.js";
import { TIMES as NOISE, UP } from "./seite/laerm.js";
import { wordsOf } from "./seite/natur.js";
import { LONG } from "./seite/rauschen.js";
import { FINDS } from "./seite/tiefe.js";

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, ".."), made = join(root, ".cache/eigene-seite"), out = join(made, "oelde"), final = process.argv.includes("--fertig");
/** What this page does without, by the names in live/quellen.js. */
const without = process.argv.flatMap((a) => (/^--ohne(=|$)/.test(a) ? a.slice(7).split(",") : [])), live = Object.entries(SOURCES).filter(([id, { local }]) => !local && !without.includes(id)).map(([, source]) => source);
const PLACE = "places/de/oelde", from = join(root, "site/public", PLACE), to = join(out, PLACE), source = join(root, PLACE);
const read = (f) => readFileSync(f, "utf8"), json = (f) => JSON.parse(read(f)), page = (name) => read(join(here, "seite", name));
const safe = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fail = (text) => { console.error(text); process.exit(1); };
/** The short name of the commit that this is built from, with a plus if something has changed since. */
function markOf() {
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  try { return git("rev-parse", "--short=8", "HEAD") + (git("status", "--porcelain", "--untracked-files=no") && "+"); } catch { return "ohne Git"; }
}
/** How much of the sky is cloud in a preview that shows their shadows, from 0 to 1. */
const wolken = process.argv.find((a) => a.startsWith("--wolken="))?.slice(9), trial = wolken === undefined ? null : Number(wolken) / 100;
if (trial !== null && !(trial > 0 && trial <= 1 && process.argv.includes("--vorschau"))) fail("--wolken needs a number from 1 to 100, and --vorschau, as in --vorschau --wolken=50");
for (const id of without) if (!SOURCES[id]?.optional) fail(`--ohne=${id} doesn't work. The page can do without ${Object.keys(SOURCES).filter((k) => SOURCES[k].optional).join(" or ")}, as in --ohne=a2`);
if (!existsSync(join(from, "place.json"))) fail("Oelde is not prepared yet. Run: npm run prepare-data -w site");
/** What the page says below "Mehr", so that a preview and the public page can be told apart. version.json counts up with every version that is meant for the public. */
const built = `Version ${json(join(here, "version.json")).version} · Build ${new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Berlin" }).format(new Date())} · ${markOf()}`;
const place = json(join(from, "place.json")), extras = extrasIn(source);
if (!place.ground) fail("The sharp ground is missing. Fetch it with node eigene-seite/kacheln.mjs, then run: npm run prepare-data -w site");

// Without them the page would lose the theme and nobody would notice.
if (final && !place.past) fail("The old maps and photos are missing. Fetch them with node eigene-seite/kacheln.mjs, then run: npm run prepare-data -w site");
// Older tiles would quietly take back what newer ones show.
const tiles = json(join(here, "kacheln.json"));
if (final) for (const kind of ["ground", "past"]) if (place[kind].made !== tiles[kind]) fail(`The tiles in .cache/${kind} are ${place[kind].made}, but kacheln.json names ${tiles[kind]}. If yours are newer, write their name there`);
// Nothing goes public that its owner may not have licensed.
if (final) for (const { name, unconfirmed } of place.sources) if (unconfirmed) fail(`"${name}" can't go public yet. ${unconfirmed}. Once it is confirmed, take "unconfirmed" out of that source in place.json. SOURCES.md says what was made from it`);

rmSync(out, { recursive: true, force: true });
mkdirSync(to, { recursive: true });

// The map. The page names nobody who worked on it, because the operator's name belongs in the imprint alone.
for (const name of readdirSync(from)) if (!/^(about|preview.*|place\.json|edits.*\.json)$/.test(name)) cpSync(join(from, name), join(to, name), { recursive: true });
const { maintainers: _, ...own } = place;
const edits = json(join(from, "edits.json"));
// A home that has no name but its address is only "Haus" on the page, as the privacy notice says.
const streets = streetsOf(json(join(from, "road-facts.json"))), home = (id) => isHome(edits.buildings[id]?.name ?? "", streets);
// The word for a rebuilt house also has to stand here for a 3D model, because a home is left out of `names` below.
const scene = json(join(from, "scene.json")), drawn = new Set((scene.models ?? []).map((m) => m.id));
for (const name of ["edits.json", "edits-light.json"]) { const { businesses, ...e } = discreet(json(join(from, name)), streets, (id) => (drawn.has(id) ? REBUILT : madeFrom(edits.buildings[id] ?? {}))); writeFileSync(join(to, name), JSON.stringify({ ...e, businesses: businesses.map(({ by: _, ...b }) => b) })); }
// The register's numbers lead to the names of owners, who are often private people. The page only has to tell the plants apart, so it gets plain numbers instead.
for (const [name, list] of [["turbines.json", "turbines"], ["solar.json", "plants"]]) { const { moved, ...file } = json(join(from, name)); writeFileSync(join(to, name), JSON.stringify({ ...file, [list]: file[list].map((p, i) => ({ ...p, id: String(i + 1) })) })); }
// Shops that closed lose their sign, others get their new name, and a house that people moved out of loses its name, until the map says so too.
const street = json(join(from, "street.json")), facts = json(join(from, "facts.json"));
for (const r of renamed) if (facts[r.id]) facts[r.id].name = r.now;
for (const m of moved) if (facts[m.building]?.name === m.name) delete facts[m.building].name; else console.log(`The map no longer has ${m.name} (${m.building}). Take it out of korrekturen.json.`);
writeFileSync(join(to, "street.json"), JSON.stringify({ ...street, shops: correct(street.shops) }));
// Houses that the map doesn't have yet get a name, and a tap on them opens it.
for (const a of added) facts[a.model] = { name: a.name };
for (const f of ["scene.json", ...readdirSync(join(to, "squares"), { recursive: true }).filter((f) => f.endsWith(".json")).map((f) => join("squares", f))]) { const text = read(join(to, f)), given = tappable(text, added); if (given !== text) writeFileSync(join(to, f), given); }
// How many learn at each school. A school that the map only knows by its grounds gets its name here, so that a tap on the building says which one it is.
const taught = json(join(here, "schulen.json")), schools = schoolsOf(taught);
for (const { place, houses } of SITES) for (const id of houses) if (!edits.buildings[id]?.name && !facts[id]?.name) facts[id] = { ...facts[id], name: place };
writeFileSync(join(to, "facts.json"), JSON.stringify(facts));
// Browsers keep the files of the squares for a year, so their folder gets a new name along with what was written into them.
if (added.length) {
  const made = createHash("sha256").update(place.squares.made).update(JSON.stringify(added.map(({ model }) => model))).digest("hex").slice(0, 12);
  renameSync(join(to, "squares", place.squares.made), join(to, "squares", made));
  place.squares = own.squares = { ...place.squares, made };
}
writeFileSync(join(to, "place.json"), JSON.stringify(own));
cpSync(join(here, "figur"), join(out, "figur"), { recursive: true });
mkdirSync(join(out, "drive"));
cpSync(join(root, "site/public/drive/car.bin"), join(out, "drive/car.bin"));

// Addresses, websites and opening hours of buildings that have a name on the map, and which of them are 3D models. edits.json says the same for the other rebuilt ones.
const about = json(join(source, "about.json")).buildings, list = json(join(here, "orte.json"));
// A listed monument that people live in is left out, even if the map gives it a name. One that bears the name of a firm stays.
const lived = livedHouses(scene, livedOf(json(join(here, "denkmale.json")), place.center)), firms = new Set(list.orte.filter(([, kind]) => FIRM.test(kind)).map(([name]) => name));
const secret = (id) => lived.has(id) && ![edits.buildings[id]?.name, facts[id]?.name].some((name) => firms.has(name));
const names = Object.fromEntries([...new Set([...Object.keys(edits.buildings).filter((id) => !home(id)), ...Object.keys(facts).filter((id) => facts[id].name)])].filter((id) => !secret(id)).flatMap((id) => {
  const { address, website = facts[id]?.website, hours } = about[id] ?? {}, said = known({ address: turned(address), website, made: drawn.has(id) && REBUILT, hours });
  return Object.keys(said).length ? [[id, said]] : [];
}));
for (const a of added) names[a.model] = { address: a.address, made: a.made };
// What `gesucht` knows of a building fills in what the map leaves out, but never for a home.
for (const { building, address, website } of sought) if (address && !home(building) && !secret(building)) names[building] = { ...known({ address, website }), ...names[building] };
// The card of any other 3D model only says that it is one.
for (const id of drawn) if (/^[wr]\d/.test(id)) names[id] ??= { made: REBUILT };
for (const [id, card] of Object.entries(schools.houses)) names[id] = { ...names[id], ...card };
// Where people can drive the small car, a tap on the place offers it too.
for (const [name, , , , , more] of list.orte) if (more?.drive) for (const id in names) if (facts[id]?.name === name) names[id].drive = more.drive;

// The search and its cards know the same about shops and other places.
for (const p of list.orte) if (p[1] === "Schule") p[5] = { ...p[5], ...schools.places[p[0]] };
const places = informed([...list.orte, ...besides(extras)], correct(street.shops), Object.entries(names).map(([id, it]) => ({ ...it, name: facts[id]?.name ?? edits.buildings[id]?.name })));

// How much solar power each roof could give, laid on the roofs that the map has now. Only its theme loads the file.
const potential = json(join(here, "dachsonne.json")), map = drawnRoofs(source);
const { file: roofs, lost, missed } = layRoofs({ file: potential, center: place.center, reach: place.reach, roof: map.roof, without: roofless.map((r) => r.at), plants: plantsOn(json(join(source, "solar.json")), map) });
if (missed.length) fail(`"ohneDach" in korrekturen.json names spots where the state's file has no roof, so nothing was taken out there: ${missed.map((at) => at.join(", ")).join("; ")}. Put each one in the middle of a colored roof, or take it out.`);
console.log(`Solar potential: ${roofs.pieces.filter((p) => p.length).length} roofs in ${roofs.pieces.flat().length} pieces. ${lost} are too small for a color or have no roof on the map.`);

const loud = json(join(here, "laerm.json"));
// The viewer and the page, in files that are named after what is in them.
const { metafile } = await build({
  entryPoints: { karte: join(here, "seite/karte.js") }, bundle: true, splitting: true, loader: { ".glb": "file", ".webp": "file" }, minify: true, format: "esm", target: "es2022", metafile: true, logLevel: "warning",
  define: { KARTE: JSON.stringify({ id: place.id, center: place.center, box: drawnIn(source, place)?.box ?? [-place.reach, -place.reach, place.reach, place.reach] }), AUSBLICK: String(process.argv.includes("--ausblick")), OHNE: JSON.stringify(without), WOLKEN: JSON.stringify(trial) },
  outdir: out, entryNames: "app/[name]-[hash]", chunkNames: "app/[name]-[hash]", assetNames: "app/[name]-[hash]", absWorkingDir: root,
  plugins: [helperBundle, { name: "oelde", setup(b) {
    b.onResolve({ filter: /^oelde:/ }, (a) => ({ path: `${a.path.slice(6)}.json`, namespace: "oelde" }));
    b.onLoad({ filter: /^namen/, namespace: "oelde" }, () => ({ contents: JSON.stringify(names), loader: "json" }));
    // The models that people can turn around, and the pictures of the animals: the address of each file in rundum/ and tierbilder/ by its name.
    for (const [folder, kind] of [["rundum", ".glb"], ["tierbilder", ".webp"]]) b.onLoad({ filter: new RegExp(`^${folder}`), namespace: "oelde" }, () => {
      const names = readdirSync(join(here, folder)).filter((f) => f.endsWith(kind)).map((f) => f.slice(0, -kind.length));
      return { contents: `${names.map((name, i) => `import f${i} from ${JSON.stringify(`./${folder}/${name}${kind}`)};`).join("\n")}\nexport default { ${names.map((name, i) => `${JSON.stringify(name)}: new URL(f${i}, import.meta.url).href`).join(", ")} };`, resolveDir: here, loader: "js" };
    });
    b.onLoad({ filter: /^daecher/, namespace: "oelde" }, () => ({ contents: JSON.stringify(roofs), loader: "file" }));
    b.onLoad({ filter: /^laerm/, namespace: "oelde" }, () => ({ contents: JSON.stringify(loud), loader: "file" }));
    b.onLoad({ filter: /[\\/]eigene-seite[\\/]orte\.json$/ }, () => ({ contents: JSON.stringify({ ...list, orte: places }), loader: "json" }));
  } }],
});
// The part that runs at Cloudflare, only for the live data and the letters of visitors. Requests for plain files are free without limit, so it must never run for them.
await build({ entryPoints: [join(here, "live/worker.js")], bundle: true, format: "esm", target: "es2022", logLevel: "warning", define: { OHNE: JSON.stringify(without) }, outfile: join(out, "_worker.js"), absWorkingDir: root });
// The timetable of the next days, for when GitHub has no newer one. `tagesplan.mjs` makes it.
if (existsSync(join(made, "../tagesplan/stand.json"))) cpSync(join(made, "../tagesplan"), join(out, "tagesplan"), { recursive: true });
else if (final) fail("There is no timetable for trains and buses yet. Run: node eigene-seite/tagesplan.mjs");
writeFileSync(join(out, "_routes.json"), JSON.stringify({ version: 1, include: ["/live/*", "/post/*"], exclude: [] }));
// The inbox, in a file of its own, so that nothing of it comes along with the map.
const { metafile: { outputs: inbox } } = await build({ entryPoints: { eingang: join(here, "seite/eingang.js") }, bundle: true, minify: true, format: "esm", target: "es2022", metafile: true, logLevel: "warning", outdir: out, entryNames: "app/[name]-[hash]", absWorkingDir: root });
const outputs = Object.entries(metafile.outputs), short = (f) => relative(out, join(root, f)), [entry] = outputs.find(([, o]) => o.entryPoint?.endsWith("karte.js"));
const styled = (name) => { const text = page(`${name}.css`), file = `app/${name}-${createHash("sha256").update(text).digest("hex").slice(0, 8)}.css`; writeFileSync(join(out, file), text); return file; };

// The licenses of everything that is in those files.
const packages = [...new Set(outputs.flatMap(([, o]) => Object.keys(o.inputs)).flatMap((f) => f.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1] ?? []))].filter((n) => n !== "opencities").sort();
const licenseOf = (name) => { const folder = join(root, "node_modules", name), file = readdirSync(folder).find((f) => /^licen[cs]e/i.test(f)); if (!file) fail(`${name} has no license file.`); return read(join(folder, file)).trim(); };
// The sky in the viewer has authors of its own, and its notice is a section of DATA-LICENSE.md.
const sky = read(join(root, "DATA-LICENSE.md")).split(/^## The sky$/m)[1]?.split(/^## /m)[0].trim() ?? fail("DATA-LICENSE.md has no section about the sky any more.");
writeFileSync(join(out, "lizenzen.txt"), [["OpenCities, https://opencities.dev", read(join(root, "LICENSE")).trim()], ["OpenCities, the sky", sky], ...packages.map((n) => [n, licenseOf(n)])].map(([n, text]) => `${n}\n${"=".repeat(n.length)}\n\n${text}\n`).join("\n\n"));

// The operator's details. They are kept out of git, and come from whoever runs the page, never from a guess.
const file = join(here, "betreiber.json"), example = json(join(here, "betreiber.beispiel.json")), who = { ...example, ...(existsSync(file) && json(file)) }, missing = [];
const need = (key, label) => { if (who[key]) return safe(who[key]); if (!missing.includes(label)) missing.push(label); return `<mark>[${label}]</mark>`; };
const mail = () => (who.email ? `<a href="mailto:${safe(who.email)}">${safe(who.email)}</a>` : need("email", "E-Mail-Adresse"));
const KINDS = { privat: "Diese Seite ist ein privates Projekt und kein Angebot der Stadt Oelde.", verein: "Diese Seite ist ein Angebot des genannten Vereins und kein Angebot der Stadt Oelde.", stadt: "Diese Seite ist ein Angebot der Stadt Oelde." };
if (who.betreiberart && !KINDS[who.betreiberart]) fail(`"betreiberart" can be ${Object.keys(KINDS).join(", ")}.`);
// Which law asks for the imprint. A private page without ads or income falls under the state treaty on media, the others under the Digital Services Act of Germany too.
const LAW = { privat: "Angaben nach § 18 Abs. 1 Medienstaatsvertrag (MStV)", verein: "Angaben nach § 5 Digitale-Dienste-Gesetz (DDG)", stadt: "Angaben nach § 5 Digitale-Dienste-Gesetz (DDG)" };
// Who stores the letters to the operator belongs in the privacy notice. An address elsewhere needs its own sentence in "postfach".
const MAILBOX = /@(outlook|hotmail|live|msn)\.\w+$/i.test(who.email) ? `Unser Postfach liegt bei Microsoft (Outlook.com). Anbieter für Europa ist die Microsoft Ireland Operations Limited, One Microsoft Place, South County Business Park, Leopardstown, Dublin 18, Irland. Nachrichten können dabei auch in den USA verarbeitet werden. Die Microsoft Corporation nimmt am EU-US Data Privacy Framework teil (Art. 45 DSGVO). Mehr dazu steht in der <a href="https://www.microsoft.com/de-de/privacy/privacystatement" rel="noopener">Datenschutzerklärung von Microsoft</a>.` : need("postfach", "Bei welchem Anbieter das E-Mail-Postfach liegt");
const asked = inWords(json(join(from, "turbines.json")).read), permits = inWords(json(join(source, "turbine-permits.json")).state);
const solar = json(join(from, "solar.json")), power = json(join(from, "power.json")), things = json(join(from, "street-things.json"));
// The year of the state's count, and the years of the reports for the town.
const roads = json(join(from, "traffic.json")).counts.filter((c) => !c.guess), years = roads.filter((c) => c.url).map((c) => c.year), counted = { year: Math.max(...roads.filter((c) => !c.url).map((c) => c.year)), town: `${Math.min(...years)} bis ${Math.max(...years)}` };
const charging = json(join(from, "charging.json"));
const link = (url, text) => `<a href="${safe(url)}" rel="noopener">${safe(text)}</a>`;

// What each source is called and used for, in German. A new source without an entry stops the build, so none goes missing.
const USED = {
  "OpenStreetMap contributors": ["OpenStreetMap-Mitwirkende", "Gebäude, Straßen, Gleise, Signale, Hochspannungsleitungen, Gewässer, Parks, Namen und Haltestellen, Anschriften, Öffnungszeiten und Internetseiten, dazu Laternen, Bänke, Schilder und Parkplätze, der Pflaumenwanderweg und der Rundweg Geisterholz"],
  "Terrain Tiles": ["Terrain Tiles (Mapzen, bereitgestellt über AWS)", "Hügel außerhalb der Karte. Für Europa erstellt mit Daten und Informationen von Copernicus, finanziert von der Europäischen Union (EU-DEM)"],
  "DGM1": ["Geobasis NRW, Digitales Geländemodell (DGM1), über Mapterhorn", "Geländehöhen, dazu Betten, Ufer und Wasserstände der Bäche, Teiche und Seen"],
  "GSK3E": ["Landesamt für Natur, Umwelt und Klima NRW, Gewässerstationierungskarte (GSK3E)", "Fließrichtung an fünf Stellen, an denen das Bett dafür zu eben ist"],
  "LoD2": ["Geobasis NRW, 3D-Gebäudemodelle (LoD2)", "Gebäudehöhen und Dachformen, vereinfacht und nach dem Luftbild gefärbt"],
  "nDOM50": ["Geobasis NRW, 3D-Messdaten und Oberflächenmodell (nDOM50)", "Standorte und Höhen der Bäume, dazu Form und Höhe der Hochspannungsmasten und der Verlauf ihrer Seile"],
  "Baumartenklassifikation": ["Landesbetrieb Wald und Holz Nordrhein-Westfalen, Baumartenklassifikation NRW", "Baumarten in Wäldern und vielen Hecken, vom Land aus Satellitenbildern von 2022 und 2023 berechnet, in neun Gruppen und Quadraten von zehn Metern. Kiefern und Fichten sind mit dem Luftbild vom März 2026 abgeglichen"],
  "3D-Mesh": ["Geobasis NRW, 3D-Mesh, Flüge im Mai und Juni 2024", "Farben der Hauswände, Boden der Innenstadt sowie Formen und Höhen der Schulen, nachbearbeitet"],
  "Wikimedia Commons": ["Wikimedia Commons", "Fotos als Vorlage für die nachgebauten Denkmäler. Die Namen der Fotografen stehen weiter unten"],
  "Schrägluftbilder": ["Kreis Warendorf, Schrägluftbilder von 2019 und das 3D-Mesh daraus", "Höhen und Dachformen von drei Kirchen, der Kapelle St. Georg, der Windmühle in Lette, der Burgmauer in Stromberg, von Haus Geist und fünf weiteren Gebäuden, zusammen mit Fotos und dem Luftbild vom März 2026. Dazu Fenster, Türen und Garagentore der meisten übrigen Häuser und ob sie verklinkert oder verputzt sind, von einem Programm aus den Bildern abgelesen, in der Innenstadt von Hand, dort mit einigen Wandfarben. Weder die Bilder noch das Mesh zeigt die Karte selbst"],
  "bDOM50": ["Geobasis NRW, bildbasiertes Oberflächenmodell (bDOM50), Flug im März 2026", "Formen und Höhen im Bewegungspark, ergänzt nach dem Luftbild und eigenen Fotos"],
  "Historische Karten": ["Geobasis NRW, Preußische Uraufnahme und Neuaufnahme", "Karten um 1840 und um 1900 in der Zeitreise, zugeschnitten und verkleinert"],
  "Historische Luftbilder 1962": ["Geobasis NRW, Hansa Luftbild AG (Urheber), Landesarchiv NRW (Eigentümer), Bestand RW 0230", "Luftbild von 1962 in der Zeitreise, zugeschnitten, verkleinert und an den Lücken eingefärbt"],
  "Historische Luftbilder ab 1978": ["Geobasis NRW, Historische Digitale Orthophotos", "Luftbilder von 1978 bis 2024 in der Zeitreise, zugeschnitten, verkleinert und an den Lücken aus dem nächsten Jahrgang ergänzt"],
  "Starkregengefahren": ["© BKG (2026) dl-de/by-2-0, Hinweiskarte Starkregengefahren", "Wassertiefen und Fließgeschwindigkeiten bei Starkregen, auf zwei Meter vereinfacht und auf das Gelände der Karte gelegt. Fließrichtung aus dem Gelände der Karte geschätzt. Hinter dem Link stehen die Datenquellen des Bundesamts für Kartographie und Geodäsie"],
  "Bohrungen NRW": ["© Geowissenschaftliche Daten: Bohrungen NRW @ Geologischer Dienst NRW, 2026", "Schichten der Bohrung 44356 von 1938 im Fahrstuhl in die Tiefe. Daten verändert: Farben und Muster typisch gewählt, Neigung der Schichten zwischen den genannten Tiefen angenommen"],
  "ISGK50": ["ISGK50 @Geologischer Dienst NRW, 28.12.2026", "Name und Alter der obersten Kreideschichten an der Bohrung, aus der Geologischen Karte 1 : 50.000"],
  "Geothermie": ["Auszug aus dem Fachinformationssystem Geothermie von Nordrhein-Westfalen; – Hrsg.: Geologischer Dienst NRW; Krefeld, 28.12.2026", "Temperatur im Untergrund an der Bohrung, aus einem Modell für drei Tiefen, dazwischen gerechnet"],
  "Poly Haven": ["Poly Haven", "Scans von Gestein, Metall und Holz für die Wände und den Korb beim Fahrstuhl in die Tiefe. Das Gestein stammt nicht aus Oelde"],
  "Sketchfab": ["Museen, Hochschulen und andere, veröffentlicht bei Sketchfab", "Scans der Funde beim Fahrstuhl in die Tiefe, verkleinert. Namen und Lizenz jedes Fundes stehen weiter unten"],
  "RADKLIM": ["Deutscher Wetterdienst, RADKLIM 2017.002 und KOSTRA-DWD-2020", "Regen vom 10. August 2015 alle fünf Minuten für zwei Quadratkilometer, und wie viel Regen in vier Stunden rechnerisch einmal in hundert Jahren fällt. Eigene Auswahl und Summen"],
  "Orthophotos": ["Geobasis NRW, Digitale Orthophotos, Flug im März 2026", "Luftbild am Boden, zugeschnitten und nachbearbeitet, und Linien auf Straßen und Parkplätzen. Daraus ist auch abgelesen, wo Solarmodule liegen, wie hoch viele Laternen sind und wo Autos parken"],
  "Copernicus Sentinel": ["Enthält veränderte Copernicus-Sentinel-Daten 2026", "Satellitenbild vom Umland außerhalb der Karte, Aufnahme vom 9. März 2026"],
  "ALKIS": ["Geobasis NRW, Liegenschaftskataster (ALKIS)", "Wege im Luftbild und Ränder der Straßen"],
  "Teilschläge": [`Landwirtschaftskammer Nordrhein-Westfalen, Teilschläge ${json(join(from, "fields.json")).year}`, "Felder und ihre gemeldeten Früchte, Umrisse vereinfacht. Richtung der Reihen teils aus dem Luftbild abgelesen. Farben, Wuchshöhen und einzelne Pflanzen sind typische Annahmen"],
  "Marktstammdatenregister": [`Bundesnetzagentur, Marktstammdatenregister, Stand ${asked}`, "Windräder mit Standort, Höhe, Rotor und Leistung. Acht falsche Standorte sind nach OpenStreetMap und den Daten des Kreises Warendorf berichtigt und zwei vertauschte Größen nach dem Luftbild und einem Datenblatt. Jeder Typ ist nach Datenblättern und dem Luftbild nachgebaut, wo Maße fehlen, geschätzt. Farben und Drehzahl sind Annahmen. Solaranlagen mit Leistung, Zahl der Module und Beginn, ihre Lage ist nach dem Luftbild berichtigt"],
  "Windenergieanlagen": ["Kreis Warendorf, Windenergieanlagen, abgerufen am 30. Dezember 2026", "Standorte von drei Windrädern bei Beckum, die im Marktstammdatenregister kilometerweit daneben liegen, und die Höhe von zwei davon, mit dem Luftbild vom März 2026 abgeglichen"],
  "Genehmigungsmonitoring": [`LANUK NRW, Genehmigungsmonitoring Windenergie, Stand ${permits}`, "Welche geplanten Windräder genehmigt und welche erst beantragt sind, mit Standort, Höhe und Rotor. Auf Oelde und Umgebung zugeschnitten und mit dem Marktstammdatenregister abgeglichen"],
  "Booca All Sports": ["Booca All Sports", "Bewegungen der Fußballer und Läufer im Letter Sportpark, an unsere Figuren angepasst. In manchen stecken Aufnahmen aus der CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), die mit Mitteln der NSF (EIA-0196217) entstand"],
  "Straßenverkehrszählung": [`Landesbetrieb Straßenbau Nordrhein-Westfalen (Straßen.NRW), Straßenverkehrszählung ${counted.year}`, "Wie viele Fahrzeuge auf den Hauptstraßen und der Autobahn fahren, auf die Straßen der Karte übertragen. Die Zahlen einzelner Stadtstraßen stehen in Verkehrs- und Lärmgutachten zu Bebauungsplänen der Stadt Oelde. Der Link steht jeweils auf der Karte der Straße"],
  "Radverkehrsnetz NRW": [`Radverkehrsnetz NRW, abgerufen am ${inWords(json(join(from, "trails.json")).read)}`, "Beschilderte Radwege, vier Themenrouten und die Knotenpunkte mit ihren Entfernungen. Auf die Straßen und Wege aus OpenStreetMap gelegt"],
  "TFIS": ["Geobasis NRW, Touristik- und Freizeitinformationen (TFIS)", "Verlauf der Fernwanderwege X2, X3, X22 und X23, auf die Straßen und Wege aus OpenStreetMap gelegt"],
  "Ladesäulenregister": [`Bundesnetzagentur, Ladesäulenregister, Stand ${inWords(charging.edition)}`, "Ladesäulen mit Standort, Leistung, Steckern und Beginn. Der Platz einzelner Säulen ist nach dem Luftbild berichtigt oder geschätzt. Die Modelle sind nach Datenblättern der Hersteller und Angaben bei GoingElectric nachgezeichnet, vermutete und unbekannte stehen auf der Karte dabei"],
  "MobiData BW": ["MobiData BW, OCPDB, mit Daten von Eco-Movement und EnBW", "Live-Status der Ladesäulen, auf Oelde zugeschnitten"],
  "DELFI": ["DELFI e. V., Fahrpläne über gtfs.de", "Buslinien, Haltestellen und Zeiten sowie die Zeiten der Züge, auf Oelde zugeschnitten"],
};
const LICENSES = { "Copernicus Sentinel data terms (free, full and open)": link("https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice", "Nutzungsbedingungen für Copernicus-Sentinel-Daten"), "ODbL-1.0": link("https://opendatacommons.org/licenses/odbl/1-0/", "ODbL 1.0"), "Datenlizenz Deutschland Namensnennung 2.0": link("https://www.govdata.de/dl-de/by-2-0", "Datenlizenz Deutschland Namensnennung 2.0"), "Datenlizenz Deutschland Namensnennung 2.0, as the terms of the portal say": `${link("https://www.govdata.de/dl-de/by-2-0", "Datenlizenz Deutschland Namensnennung 2.0")} nach den ${link("https://geoportal.kreis-warendorf.de/extra/nutzungsbedingungen", "Nutzungsbedingungen des Geoportals")}`, "Datenlizenz Deutschland Zero 2.0": link("https://www.govdata.de/dl-de/zero-2-0", "Datenlizenz Deutschland Zero 2.0"), "CC-BY-4.0": link("https://creativecommons.org/licenses/by/4.0/deed.de", "CC BY 4.0"), "CC-BY-SA-4.0": link("https://creativecommons.org/licenses/by-sa/4.0/deed.de", "CC BY-SA 4.0"), "CC-BY-SA-3.0": link("https://creativecommons.org/licenses/by-sa/3.0/deed.de", "CC BY-SA 3.0"), "CC-BY-3.0": link("https://creativecommons.org/licenses/by/3.0/deed.de", "CC BY 3.0"), "CC0-1.0": link("https://creativecommons.org/publicdomain/zero/1.0/deed.de", "CC0 1.0"), "BSD-3-Clause": link("https://opensource.org/license/bsd-3-clause", "BSD-3-Clause"), "LAL-1.3": link("https://artlibre.org/licence/lal/de/", "Lizenz Freie Kunst"), "GeoNutzV": link("https://www.gesetze-im-internet.de/geonutzv/", "GeoNutzV, laut Eintrag in der Mobilithek"), "Public domain": "gemeinfrei", "Various open licenses": "verschiedene offene Lizenzen" };
const termsOf = (license) => LICENSES[license] ?? fail(`Describe this license in LICENSES: ${license}`), licensed = (license) => `Lizenz: ${termsOf(license)}`;
const credit = ({ name, url, used, license }) => `<li>${link(url, name)}: ${used}. ${licensed(license)}</li>`;
// Who made the scans that the page shows. It writes their licenses in words that everybody understands.
const PLAIN = { "CC BY 4.0": "CC-BY-4.0", CC0: "CC0-1.0", gemeinfrei: "CC0-1.0" }, scanned = ({ name, by, license, link: from }) => `<li>${link(from, name)}: ${safe(by)}. ${licensed(PLAIN[license] ?? license)}</li>`;
const finds = Object.values(FINDS).map(scanned), animals = json(join(here, "tiere.json")).all, shaped = animals.filter((a) => a.scan).map(({ name, scan }) => scanned({ ...scan, name, by: scan.name }));
const german = new Map(extras.flatMap((x) => x.credit ?? []).filter((s) => s.german).map((s) => [s.name, s.german]));
const sources = place.sources.map((s) => {
  const [name, used] = german.get(s.name) ?? Object.entries(USED).find(([key]) => s.name.includes(key))?.[1] ?? fail(`Describe this source in USED, or in "german" beside its "credit" in extras: ${s.name}`);
  return credit({ ...s, name, used });
});
// What is only live says itself who it comes from.
for (const source of live) if (source.credit) sources.push(credit(source.credit));
if (Object.values(about).some((b) => b.website)) sources.push(`<li>${link("https://www.wikidata.org/wiki/Wikidata:Licensing", "Wikidata")}: Internetseiten einzelner Gebäude. ${licensed("CC0-1.0")}</li>`);
sources.push(
  credit({ name: "Wikidata", url: "https://www.wikidata.org/wiki/Wikidata:Licensing", license: "CC0-1.0", used: "Ort, Helligkeit und Farbe der Sterne am Nachthimmel. Eigene Auswahl" }),
  credit({ name: "d3-celestial, © 2015 Olaf Frohn", url: "https://github.com/ofrohn/d3-celestial", license: "BSD-3-Clause", used: "Linien der Sternbilder" }),
  credit({ name: "NASA, Scientific Visualization Studio, CGI Moon Kit", url: "https://svs.gsfc.nasa.gov/4720/", license: "Public domain", used: "Bild des Mondes nach Aufnahmen des Lunar Reconnaissance Orbiter, zugeschnitten und verkleinert. Auf der Karte ist er sechsmal so breit wie am echten Himmel" }),
);
const census = json(join(here, "baualter.json"));
sources.push(`<li>${link("https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_inhalt.html", `© ${census.source}, 2025`)}: Alter der Wohnhäuser in Feldern von 100 mal 100 Metern, Stand ${inWords(census.counted)}. Daten verändert: auf Oelde zugeschnitten, die Jahre ab 2010 zusammengefasst und je Feld die häufigste Zeit als Farbe gezeigt. Lizenz: ${LICENSES["Datenlizenz Deutschland Namensnennung 2.0"]}</li>`);
const living = json(join(here, "einwohner.json"));
sources.push(credit({ name: `© ${living.source}, 2025`, url: "https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Zensus2022/_inhalt.html", license: "Datenlizenz Deutschland Namensnennung 2.0", used: `Zahl der Menschen, die in Feldern von 100 mal 100 Metern wohnen, Stand ${inWords(living.counted)}. Daten verändert: auf Oelde zugeschnitten und Felder mit höchstens ${living.few} Menschen zu einer Stufe zusammengefasst` }));
sources.push(credit({ name: taught.source, url: taught.url, license: taught.license, used: `Wie viele Kinder und Jugendliche in den Schuljahren ${together(taught.years)} an jeder Schule lernten, abgerufen am ${inWords(taught.read)}. Daten verändert: auf Oelde und seinen Rand zugeschnitten, Zahlen der Standorte einer Schule zusammengezählt` }));
const commuters = json(join(here, "pendler.json"));
sources.push(credit({ name: commuters.source, url: "https://pendleratlas.statistikportal.de/", license: "Datenlizenz Deutschland Namensnennung 2.0", used: `Zahl der Menschen, die ${commuters.year} zwischen Oelde und den Orten ringsum zur Arbeit pendelten. Daten verändert: die Listen von Oelde und den Nachbarorten zusammengeführt und jeder Mensch als ein Licht gezeigt` }));
sources.push(`<li>${link("https://www.opengeodata.nrw.de/produkte/umwelt_klima/energie/solarkataster/photovoltaik/", potential.source)}, Stand ${monthOf(`${potential.edition}-01`)}: Wie viel Solarstrom einzelne Dächer liefern könnten, berechnet aus einem Laserscan von ${potential.scanned}. Daten verändert: Umrisse vereinfacht und auf die Dächer dieser Karte gelegt, Zahlen gerundet, Nummern der Gebäude weggelassen. Lizenz: ${LICENSES["Datenlizenz Deutschland Zero 2.0"]}</li>`);
const nature = json(join(here, "naturkalender.json")), [, , hazelThen, hazelNow] = nature.signs["hazel.bloom"];
sources.push(`<li>${link("https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/annual_reporters/", nature.source)}: Wann Pflanzen ${nature.years.join(" und ")} blühten, grün wurden und geerntet wurden, abgerufen am ${inWords(nature.read)}. Daten verändert: Orte im Umkreis von ${nature.reach} km ausgewählt, die Mitte ihrer Termine und Mittelwerte über viele Jahre berechnet. ${licensed(nature.license)}</li>`);
const ways = json(join(here, "wege.json")), waysFrom = [...new Set(ways.editions)].map(inWords).join(" bis ");
sources.push(`<li>${link(ways.url, ways.source)}, Stand ${waysFrom}: Wie lange der Weg zu Supermarkt, Apotheke, Drogerie, Hausarzt und Haltestelle in Feldern von 100 mal 100 Metern dauert, zu Fuß, mit dem Rad, mit Bus oder Bahn und mit dem Auto. Daten verändert: auf Oelde zugeschnitten, aus den Farben der Karten gelesen, je Feld die Zeit des größeren Teils gezeigt und mit den Einwohnern aus dem Zensus 2022 (© Statistische Ämter des Bundes und der Länder, 2025) zu Anteilen verrechnet. Lizenz: ${LICENSES["Datenlizenz Deutschland Namensnennung 2.0"]}</li>`);
const heat = json(join(here, "hitze.json"));
sources.push(`<li>${link(heat.url, heat.source)}, abgerufen am ${inWords(heat.read)}: Gefühlte Temperatur am Nachmittag, Temperatur der Luft am frühen Morgen und Strom der kühlen Luft an zwei Sommertagen, mit einem Modell berechnet. Daten verändert: auf Oelde zugeschnitten und gerundet, beim Strom der Luft vereinfacht. ${licensed(heat.license)}</li>`);
sources.push(`<li>${link(loud.road.url, loud.road.source)}, abgerufen am ${inWords(loud.read)}: Wie laut die A2 und die Landesstraßen mit viel Verkehr über 24 Stunden und in der Nacht sind, berechnet, und wie viele Menschen davon betroffen sind. Daten verändert: auf Oelde zugeschnitten, auf ganze Dezibel gerundet, in Felder von ${loud.field} Metern übertragen und an Häusern aus der Umgebung ergänzt. ${licensed(loud.road.license)}</li>`);
sources.push(`<li>${link(loud.rail.url, loud.rail.source)}, abgerufen am ${inWords(loud.read)}: Dasselbe für die Bahn, mit den Zügen des Jahres 2021. Daten verändert: auf Oelde zugeschnitten, in Felder von ${loud.field} Metern übertragen und zwischen den Grenzen der Stufen geschätzt. ${licensed(loud.rail.license)}</li>`);
const climate = json(join(here, "klima.json"));
sources.push(`<li>${link(climate.url, climate.source)}, abgerufen am ${inWords(climate.read)}: Temperatur in jedem Jahr und jedem Monat und Regen in jedem Jahr von ${climate.first} bis ${climate.last}, heiße Tage, Frosttage und Tage mit Schnee erst ab ${climate.hot.from}. Daten verändert: auf Oelde zugeschnitten und über das Stadtgebiet gemittelt. ${licensed(climate.license)}</li>`);
// Its own words and pictures stay with the town. Only the dates and which street belongs to which district are taken from it.
const waste = json(join(here, "muell.json"));
sources.push(`<li>${link(waste.source, `Stadt Oelde, Entsorgungskalender ${waste.year}`)}, gelesen am ${inWords(waste.read)}: An welchen Tagen welche Tonne geleert wird und welche Straße zu welchem Bezirk gehört. Übernommen sind nur diese Angaben. Die Fahrten der Müllwagen sind daraus und aus den Straßen von OpenStreetMap selbst berechnet und keine Angaben der Stadt.</li>`);
const zoning = json(join(here, "plaene.json"));
sources.push(`<li>${link(zoning.url, zoning.source)}: Umrisse, Namen, Stand und Daten der Bebauungspläne und der Änderungen des Flächennutzungsplans, abgerufen am ${inWords(zoning.read)}. Daten verändert: Schreibweise der Namen vereinheitlicht, aufgegebene Verfahren weggelassen, Flächen berechnet. Lizenz: ${LICENSES["Datenlizenz Deutschland Namensnennung 2.0"]}</li>`);
const { weitkamp: { links: LINKS }, hammelmann: { links: SITE } } = QUARTERS, estate = json(join(here, "bauland.json")), site = json(join(here, "hammelmann.json")), pavings = json(join(here, "bauland-strassen.json"));
sources.push(`<li>${link(LINKS.plan, "Stadt Oelde, Bebauungsplan Nr. 143 „Weitkamp II“")}, gelesen am ${inWords(estate.read)}: Regeln, in eigenen Worten und gekürzt. ${link(LINKS.survey, "Plan der Grundstücksgrößen")} vom 11. September 2024: Lage der Baufelder. ${link(LINKS.soil, "Merkblatt für Bauherren")} vom 5. Juli 2024: Boden, Keller und Aufschüttung. ${link(LINKS.streets, "Straßenbauplanung")} vom ${monthOf(`${pavings.plan}-01`)}, gelesen am ${inWords(pavings.read)}: Lage und Belag der Straßen und Wege, vereinfacht nachgezeichnet. ${link(LINKS.town, "Preise und freie Grundstücke")}, Stand ${inWords(estate.free)}</li>`, `<li>${link(SITE.plan, "Stadt Oelde, Bebauungsplan Nr. 137 „Goldbrink/Von-Nagel-Straße/Zum Sundern“")}, gelesen am ${inWords(site.read)}: Regeln, in eigenen Worten und gekürzt, und Lage der Baufelder, nach der Zeichnung. ${link(SITE.state, "NRW.URBAN")}: Zahl der Wohnungen. ${link(SITE.news, "Die Glocke")} vom 27. April 2026: Stand des Baus</li>`, `<li>${link("https://ogc-api.nrw.de/lika/v1", "Geobasis NRW, Liegenschaftskataster")}: Umrisse, Nummern und Größen der Grundstücke in den Baugebieten Weitkamp II und Hammelmann-Gelände, abgerufen am ${inWords(estate.read)}. Lizenz: ${LICENSES["Datenlizenz Deutschland Zero 2.0"]}</li>`);
const reported = json(join(here, "tiermeldungen.json")), sums = reported.cells.map(([, , ...counts]) => counts.reduce((a, n) => a + n));
sources.push(`<li>${link("https://www.gbif.org", "GBIF")}: Wie oft zwölf Tierarten in Oelde gemeldet wurden, abgerufen am ${inWords(reported.read)}, aus ${together(reported.from.map(({ title, link: at, license }) => `${link(at, title)} (${termsOf(license)})`))}. Daten verändert: auf das Stadtgebiet zugeschnitten und in Feldern von einem Kilometer gezählt</li>`);
const monuments = json(join(here, "denkmale.json"));
sources.push(`<li>${link("https://www.geoportal.nrw/", monuments.source)}: Umrisse, Beschreibungen und Daten der Denkmäler, abgerufen am ${inWords(monuments.read)}. Daten verändert: Texte kurz und neu geschrieben, Bodendenkmäler vergröbert, Anschriften von Wohnhäusern weggelassen. Lizenz: ${LICENSES["Datenlizenz Deutschland Zero 2.0"]}</li>`);
// The photos' licenses ask for the names of those who took them. They stand here once, and not at each building.
const { credits, unknown } = photographersOf([...Object.values(edits.buildings), ...added].flatMap((b) => b.shapeSources ?? []), MONUMENT_PHOTOGRAPHERS);
if (unknown.length) fail(`Look up at Wikimedia Commons who took these photos, and add them to PHOTOGRAPHERS in nachgebaut.mjs: ${unknown.join("; ")}`);
const photographers = Object.entries(credits).map(([license, people]) => `<li>${[...people].map(safe).join(", ")}. ${licensed(license)}</li>`);

// Who the live data comes from, and how often it is asked for. The words stand with each source in live/.
const asks = live.map(({ about, every }) => `<li>${about}. Abruf etwa ${every === 60 ? "jede Minute" : `alle ${every / 60} Minuten`}.</li>`).join("\n");

const fill = {
  NAME: need("name", "Name des Betreibers"), STRASSE: need("strasse", "Straße und Hausnummer"), ORT: need("ort", "Postleitzahl und Ort"), EMAIL: mail(),
  TELEFON: who.telefon ? `<br>Telefon: ${safe(who.telefon)}` : "",
  VERTRETEN: [who.vertreten && `Vertreten durch: ${safe(who.vertreten)}`, who.register && `Register: ${safe(who.register)}`].filter(Boolean).map((t) => `<p>${t}</p>`).join("\n"),
  VERANTWORTLICH: who.verantwortlich ? `<h2>Verantwortlich nach § 18 Abs. 2 MStV</h2>\n<p>${safe(who.verantwortlich)}</p>` : "",
  DSB: who.datenschutzbeauftragte ? `<p>Datenschutzbeauftragte Stelle: ${safe(who.datenschutzbeauftragte)}</p>` : "",
  GRUNDLAGE: LAW[who.betreiberart] ?? "Anbieter", POSTFACH: `<p>${MAILBOX}</p>`,
  HINWEIS: KINDS[who.betreiberart] ?? need("betreiberart", "Wer die Seite betreibt: privat, Verein oder Stadt Oelde"),
  LAERMHOCH: String(UP), LAERMAB: String(NOISE[0].first - 1), LAERMABNACHT: String(NOISE[1].first - 1), LAERMZUG: String(LONG.rail), LAERMSTRASSE: safe(loud.road.source), LAERMSEITE: loud.road.url, LAERMBAHN: safe(loud.rail.source), LAERMBAHNSEITE: loud.rail.url, LAERMSTAND: inWords(loud.read),
  DACHSTAND: monthOf(`${potential.edition}-01`), DACHSCAN: String(potential.scanned), FELDERJAHR: String(json(join(from, "fields.json")).year), WINDSTAND: asked, ANTRAGSTAND: permits, SOLARSTAND: inWords(solar.read), ZAEHLJAHR: String(counted.year), GUTACHTEN: counted.town, LADESTAND: inWords(charging.edition), PLANSTAND: inWords(zoning.read), BAULANDSTAND: inWords(estate.read), BAULANDFREI: inWords(estate.free), BAULANDABSTAND: String(LIMITS.apart), BAULANDABSTANDHOCH: String(LIMITS.flatsApart), BAULANDPLAN: LINKS.plan, BAULANDFELDER: LINKS.survey, BAULANDSTRASSEN: LINKS.streets, BAULANDSTRASSENSTAND: monthOf(`${pavings.plan}-01`), BAULANDBODEN: LINKS.soil, BAULANDSTADT: LINKS.town, HAMMELMANNPLAN: SITE.plan, HAMMELMANNSTAND: inWords(site.read), HAMMELMANNPROJEKT: SITE.state, DENKMALSTAND: inWords(monuments.read), WENIGE: String(living.few), SAEULENMETER: number(EACH, 1), PENDLERJAHR: String(commuters.year), PENDLERZEIGT: number(shownOf(commuters)), PENDLERALLE: number(commuters.in + commuters.out), PENDLERBLEIBEN: number(commuters.stay), WEGESTAND: waysFrom, WEGESEITE: ways.url, MUELLSEITE: waste.source, MUELLJAHR: String(waste.year), MUELLSTAND: inWords(waste.read), MUELLFEHLT: together(waste.missing), SCHADSTOFFE: together(waste.toxic.map((d) => new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`)))), NATURSTAND: inWords(nature.read), NATURUMKREIS: String(nature.reach), NATURHOEHE: String(nature.highest), NATURMINDESTENS: String(nature.few), NATURORTE1976: String(nature.stations[0]), NATURORTE2026: String(nature.stations[1]), HASELALT: wordsOf(hazelThen), HASELNEU: wordsOf(hazelNow), HITZETYPISCH: number(heat.evening[0], 1), HITZEEXTREM: number(heat.evening[1], 1), HITZEQUELLE: safe(heat.source), KLIMAFELDER: String(climate.squares), KLIMABODEN: String(GROUND), KLIMAJAHR: REACH.toLocaleString("de-DE"), KLIMAMONAT: String(SWING), KLIMASCHNEE: String(SNOW * 1000), KLIMASEITE: climate.url, KLIMAQUELLE: safe(climate.source), KLIMASTAND: inWords(climate.read), TIERSTAND: inWords(reported.read), TIERANTEIL: String(Math.round((Math.max(...sums) / sums.reduce((a, n) => a + n)) * 100)), TIERGEHEIM: together(animals.filter((a) => a.hidden).map((a) => a.name)), GRENZSTAND: inWords(json(join(source, "border.json")).checked), LUFTBILDTAG: inWords(solar.photo.flown), LATERNEN: things.lamps.length.toLocaleString("de-DE"), TYPISCH: `etwa ${(Math.round(things.usual.length / 50) * 50).toLocaleString("de-DE")}`, DINGESTAND: inWords(things.read), GEPARKT: json(join(from, "parked-cars.json")).cars.length.toLocaleString("de-DE"), STAND: new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "Europe/Berlin" }).format(new Date()),
  STROMSTAND: inWords(power.read), STROMFLUG: power.flown.map(({ on, where }) => `${where ? `${{ northeast: "im Nordosten" }[where] ?? need(where, "Himmelsrichtung auf Deutsch")} ` : ""}${on.length > 7 ? `am ${inWords(on)}` : `im ${monthOf(`${on}-01`)}`}`).join(", "),
  LIVE: asks, DATEN: sources.join("\n"), FOTOGRAFEN: photographers.join("\n"), FUNDE: finds.join("\n"), TIERE: shaped.join("\n"),
  MELDEN: who.email ? ` Es geht auch per E-Mail: ${mail()}` : "",
  VERSION: safe(built), KARTE_JS: short(entry), KARTE_CSS: styled("karte"), TEXT_CSS: styled("text"), EINGANG_JS: short(Object.keys(inbox)[0]), EINGANG_CSS: styled("eingang"),
};
// A preview must not say that it is the public page.
const preview = ["--vorschau", "--ausblick"].some((a) => process.argv.includes(a)), url = preview ? "" : (who.adresse || example.adresse).replace(/\/+$/, ""), picture = join(here, "bilder/vorschau.jpg");
fill.TEILEN = [
  `<meta property="og:title" content="Oelde erkunden">`, `<meta property="og:description" content="Oelde als 3D-Karte, von oben und zu Fuß.">`, `<meta property="og:type" content="website">`, `<meta property="og:locale" content="de_DE">`,
  ...(url ? [`<meta property="og:url" content="${safe(url)}/">`, `<meta property="og:image" content="${safe(url)}/teilen.jpg">`, `<meta name="twitter:card" content="summary_large_image">`, `<link rel="canonical" href="${safe(url)}/">`] : []),
  // The code that runs before the first picture, and what it asks for itself.
  ...[...new Set(outputs.filter(([file, o]) => file === entry || /engine\/(helper|water|flows)\.ts$/.test(o.entryPoint))
    .flatMap(([file, o]) => [file, ...o.imports.filter((i) => i.kind === "import-statement").map((i) => i.path)]))].filter((file) => file !== entry).map((file) => `<link rel="modulepreload" href="./${short(file)}">`),
  // The map waits for these. Without this line it asks for them only after its own code and place.json are here.
  ...["place.json", "edits-light.json", place.finer && "relief.json", place.squares?.packed && `squares/${place.squares.made}/base-packed.json`, place.water && "water.json", place.traffic && "traffic.json"].filter(Boolean).map((f) => `<link rel="preload" as="fetch" crossorigin href="./${PLACE}/${f}">`),
].join("\n");
const draft = missing.length > 0;
fill.ENTWURF = draft ? `<p class="draft">Entwurf. Die gelb markierten Angaben fehlen noch, deshalb ist diese Seite noch nicht für die Öffentlichkeit bestimmt.</p>` : "";
/** What stands between <!--nur a2--> and <!--/nur--> is only for a page with the A2. */
const filled = (text) => text.replace(/<!--nur (\w+)-->(.*?)<!--\/nur-->/gs, (_, id, inside) => (SOURCES[id] ? (without.includes(id) ? "" : inside) : fail(`Nothing in live/quellen.js is called ${id}.`))).replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k] ?? fail(`Nothing fills {{${k}}}.`));
writeFileSync(join(out, "index.html"), filled(page("index.html")));
for (const [name, title] of [["impressum", "Impressum"], ["datenschutz", "Datenschutz"], ["quellen", "Quellen"], ["eingang", "Eingang"], ["404", "Nicht gefunden"]]) {
  // Links on the first lines of a page belong into its head.
  const [, head, body] = page(`${name}.html`).match(/^((?:<link .*>\n)*)([\s\S]*)$/);
  writeFileSync(join(out, `${name}.html`), filled(page("rahmen.html").replace("{{TITEL}}", title).replace("{{KOPF}}", head).replace("{{INHALT}}", () => body).replace(name === "impressum" || name === "datenschutz" ? "" : "{{ENTWURF}}\n", "")));
}
cpSync(join(here, "seite/favicon.svg"), join(out, "favicon.svg"));
for (const [from, to] of [["favicon", "symbol"], ["eingang", "eingang"]]) await sharp(join(here, `seite/${from}.svg`), { density: 300 }).resize(180).flatten({ background: "#8f2f23" }).png().toFile(join(out, `${to}.png`));
// Browsers look for these at the same address again and again, so their names stay.
for (const file of ["eingang.webmanifest", "wecker.js"]) cpSync(join(here, "seite", file), join(out, file));
await sharp(picture).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 82 }).toFile(join(out, "teilen.jpg"));
await sharp(picture).resize(960, 504, { fit: "cover" }).jpeg({ quality: 60 }).toFile(join(out, "vorschau.jpg"));
writeFileSync(join(out, "robots.txt"), draft ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n");

// Only files of the page itself may load, which the browser checks. Live data comes from the page's own address too. Files named after their content can be kept for good.
const policy = ["default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self'", "img-src 'self' blob: data:", "connect-src 'self' blob: data:", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join("; ");
// The page itself may ask where someone is, once they tap the button for it.
writeFileSync(join(out, "_headers"), `/*
  Content-Security-Policy: ${policy}
  Permissions-Policy: camera=(), microphone=(), geolocation=(self)
  Referrer-Policy: strict-origin-when-cross-origin
  X-Content-Type-Options: nosniff
${draft ? "  X-Robots-Tag: noindex\n" : ""}
/eingang
  X-Robots-Tag: noindex

${["/app/*", `/${PLACE}/squares/*`, `/${PLACE}/ground/*`, `/${PLACE}/past/*`, `/${PLACE}/flood/*`].map((p) => `${p}\n  Cache-Control: public, max-age=31536000, immutable\n`).join("\n")}`);

// Cloudflare Pages takes 25 MiB a file, and 20,000 files with Wrangler. A zip dropped on its page may only hold 1,000.
const all = [], walk = (folder) => { for (const e of readdirSync(folder, { withFileTypes: true })) { const f = join(folder, e.name); if (e.isDirectory()) walk(f); else all.push([relative(out, f), statSync(f).size]); } };
walk(out);
// The operator wants no references to these two on the page. They stay as sources in the project's own files.
const named = all.map(([f]) => f).filter((f) => /\.(html|js|json|txt)$/.test(f) && /oelder[- ]?anzeiger|oelde[-. ]app\b/i.test(read(join(out, f))));
if (named.length) fail(`The page must not refer to the Oelder Anzeiger or the Oelde App. Look at: ${named.join(", ")}`);
const [largest, size] = all.reduce((a, b) => (a[1] > b[1] ? a : b)), mb = (n) => (n / 1048576).toFixed(1);
if (all.length > 20000) fail(`${all.length} files are too many for Cloudflare Pages, which takes 20,000.`);
if (all.length > 1000) console.log(`${all.length} files are too many to drop as a zip on Cloudflare's page, which takes 1,000. Upload the folder with Wrangler.`);
if (size > 25 * 1048576) fail(`${largest} has ${mb(size)} MiB. Cloudflare Pages takes 25.`);
console.log(`${all.length} files, ${mb(all.reduce((n, [, s]) => n + s, 0))} MiB. The largest is ${largest} with ${mb(size)} MiB.`);
if (draft) { console.log(`Still missing in betreiber.json: ${missing.join("; ")}`); if (final) fail("The public page needs these details."); }
console.log(preview ? "A preview: it names no address, and shared links show no picture." : `For the public page at ${url}. A preview needs --vorschau.`);
if (process.argv.includes("--ordner")) process.exit();
const zip = join(made, `oelde-seite${draft ? "-entwurf" : preview ? "-vorschau" : ""}.zip`);
rmSync(zip, { force: true });
execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: out });
console.log(`${built}\n${out}\n${zip} (${mb(statSync(zip).size)} MiB)`);
