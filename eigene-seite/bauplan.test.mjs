// node --test eigene-seite/bauplan.test.mjs
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { covers, differs, dueAfter, plan, problemsOf, programsOf, trace, written } from "./bauplan.mjs";

const root = fileURLToPath(new URL("..", import.meta.url)), read = (path) => readFileSync(new URL(path, import.meta.url), "utf8"), ids = (due) => due.map(({ step }) => step.id);

test("Der Plan stimmt in sich: Jeder Schritt liest nur, was vor ihm fertig ist, und jede Datei der Karte hat eine Herkunft", () => assert.deepEqual(problemsOf(), []));

test("Der Plan merkt eine falsche Reihenfolge und eine Datei, die niemand kennt", () => {
  const turned = { ...plan, steps: [...plan.steps].reverse() };
  assert.ok(problemsOf(turned).some((p) => p.includes("„relief“ liest water.json, aber „water“ schreibt es erst danach")));
  assert.deepEqual(problemsOf(plan, ["places/de/oelde/neu.json"]), ["Woher neu.json kommt, steht weder bei einem Schritt noch unter byHand"]);
});

test("Jeder Befehl und jedes Skript, das Daten schreibt, steht im Plan", () => {
  const all = `${plan.steps.map((s) => s.run).join("\n")}\n${Object.keys(plan.others).join("\n")}`, builder = [...read("../packages/opencities/bin/opencities.mjs").matchAll(/command === "([\w-]+)"/g)].map(([, name]) => name);
  assert.ok(builder.length > 30);
  for (const name of new Set(builder)) assert.match(all, new RegExp(`npm run ${name}(?![\\w-])`), `npm run ${name} fehlt in bauplan.json`);
  // A script that no other one takes something from is a command of its own.
  const art = readdirSync(new URL("../site/scripts/art/", import.meta.url)).filter((f) => /^oelde.*\.mjs$/.test(f)), taken = new Set([...art.map((f) => `../site/scripts/art/${f}`), "bauland.mjs"].flatMap((f) => [...read(f).matchAll(/from "[^"]*\/(oelde[\w-]*\.mjs)"/g)].map(([, name]) => name)));
  for (const f of art) if (!taken.has(f)) assert.ok(all.includes(`site/scripts/art/${f}`), `site/scripts/art/${f} fehlt in bauplan.json`);
  // These write no data: they build, compare or check the page, or belong to its server.
  const tools = ["bauplan.mjs", "bauplan-spur.mjs", "gitter.mjs", "kurz.mjs", "mischen.mjs", "pruefen.mjs", "tagesplan.mjs", "vergleich.mjs", "vergleichen.mjs"];
  for (const f of readdirSync(new URL(".", import.meta.url)).filter((f) => /\.mjs$/.test(f) && !/\.test\.mjs$/.test(f) && !tools.includes(f))) if (/\b(writeFileSync|save)\(/.test(read(f))) assert.ok(all.includes(`eigene-seite/${f}`), `eigene-seite/${f} fehlt in bauplan.json`);
});

test("Nach einer Änderung am Gelände laufen die Schritte, die davon abhängen, und in der richtigen Reihenfolge", () => {
  const due = ids(dueAfter(["places/de/oelde/scene.json#hills"]));
  for (const [first, then] of [["line-ground", "park-ground"], ["park-ground", "water"], ["water", "relief"], ["relief", "flood"], ["relief", "stall"], ["stall", "pack"], ["stall", "solar"], ["solar", "fauna"], ["strolls", "fauna"]]) assert.ok(due.includes(first) && due.indexOf(first) < due.indexOf(then), `${first} vor ${then}`);
  for (const free of ["new", "rim", "turbines", "charging", "klima"]) assert.ok(!due.includes(free), free);
});

test("Eine kleine Änderung löst wenig aus", () => {
  assert.deepEqual(ids(dueAfter(["places/de/oelde/traffic-counts.json"])), ["traffic"]);
  // Who is credited changes nothing that a step works out.
  assert.deepEqual(dueAfter(["places/de/oelde/place.json#sources"]).length, 0);
  assert.deepEqual(ids(dueAfter(["site/scripts/art/oelde-wehr.mjs"])).slice(0, 1), ["wehr"]);
});

test("Auch Handarbeit in einer fertigen Datei und ein Programm der Seite lösen ihren Schritt aus", () => {
  assert.equal(ids(dueAfter(["places/de/oelde/turbines.json#moved"]))[0], "turbines");
  assert.ok(!ids(dueAfter(["places/de/oelde/turbines.json#turbines"])).includes("turbines"));
  assert.deepEqual(ids(dueAfter(["eigene-seite/orte.mjs"])), ["orte"]);
  assert.ok(ids(dueAfter(["eigene-seite/gitter.mjs"])).includes("einwohner"));
});

test("Ein Name im Plan meint die Teile, die er nennt", () => {
  assert.ok(covers("scene.json", "places/de/oelde/scene.json#hills") && covers("scene.json#hills", "places/de/oelde/scene.json"));
  assert.ok(!covers("scene.json#hills", "places/de/oelde/scene.json#roads"));
  assert.ok(covers("extras/*#ground", "places/de/oelde/extras/haus.json#ground") && !covers("extras/*#ground", "places/de/oelde/extras/haus.json#lamps"));
  assert.ok(covers("cache:ground", ".cache/ground/de/oelde/60653416/index.json") && !covers("near/*.bin", "places/de/oelde/near/a.ktx2"));
  assert.ok(programsOf(plan.steps.find((s) => s.id === "wehr")).has("site/scripts/art/oelde-park-kit.mjs"));
});

// The quick ones that need nothing from outside. The others can be measured by hand, as BAUPLAN.md says.
for (const id of ["traffic", "walls", "park-ground"]) test(`„${id}“ liest und schreibt wirklich, was im Plan steht`, () => {
  const step = plan.steps.find((s) => s.id === id), got = trace(step.run);
  assert.equal(got.status, 0);
  assert.deepEqual(differs(step, got), []);
});

test("Die Messung findet, was im Plan fehlt", () => {
  const step = { ...plan.steps.find((s) => s.id === "traffic"), reads: ["traffic-counts.json", "fields.json"], writes: [] };
  const wrong = differs(step, { reads: ["places/de/oelde/road-facts.json", "places/de/oelde/traffic-counts.json"], parts: ["places/de/oelde/scene.json#roads"], writes: ["places/de/oelde/traffic.json"] });
  assert.deepEqual(wrong, ["liest road-facts.json, und im Plan fehlt es", "liest scene.json#roads, und im Plan fehlt es", "schreibt traffic.json, und im Plan fehlt es", "liest fields.json nicht, obwohl es im Plan steht"]);
});

test("Die Messung prüft auch, welcher Teil einer Datei geschrieben wurde, und lässt fertige Kacheln in Ruhe", () => {
  const step = plan.steps.find((s) => s.id === "park-ground"), tiles = join(root, ".cache/ground/bauplan-test"), change = "const f='places/de/oelde/scene.json',s=JSON.parse(fs.readFileSync(f));s.roads=[];fs.writeFileSync(f,JSON.stringify(s));fs.rmSync('.cache/ground',{recursive:true})";
  mkdirSync(tiles, { recursive: true });
  try {
    const got = trace(`node -e "${change}"`);
    assert.equal(got.status, 0);
    assert.deepEqual(differs({ ...step, reads: [] }, got).filter((w) => w.startsWith("schreibt")), ["schreibt scene.json#roads, und im Plan fehlt es"]);
    assert.ok(existsSync(tiles));
  } finally {
    rmSync(tiles, { recursive: true });
    // Empty only if it came from this test.
    for (const folder of [".cache/ground", ".cache"]) try { rmdirSync(join(root, folder)); } catch { break; }
  }
});

test("BAUPLAN.md zeigt den Plan, wie er ist", () => assert.equal(read("BAUPLAN.md"), written(), "node eigene-seite/bauplan.mjs schreiben"));
