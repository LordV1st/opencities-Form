// node --test eigene-seite/bauland.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { away, inside, squareMeters } from "../packages/opencities/src/builder/geo.mjs";
import { FLOORS } from "../packages/opencities/src/engine/draft-shapes.ts";
import { HEDGES } from "../packages/opencities/src/engine/hedge-kinds.ts";
import { KINDS, FLOOR, partsOf } from "../site/scripts/art/oelde-musterhaeuser.mjs";
import { edgesOf, HIGH, isPaved, LOW, within } from "./bauland.mjs";
import { bauland } from "./seite/themen/bauland.js";
import { cardOf, coverOf, draftOf, EXTRA, frameOf, HOUSES, LIMITS, PAINT, paintedOf, PLANTS, plotsOf, RULES, TILES, WALLS, ZONES, zoneRules } from "./seite/bauland.js";

const json = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8")), data = { ...json("bauland.json"), ...json("bauland-haeuser.json") }, plan = json("bauland-plan.json"), paved = json("bauland-strassen.json");
const pairs = (flat) => flat.flatMap((x, i) => (i % 2 ? [] : [[x, flat[i + 1]]])), area = (ring) => Math.abs(squareMeters(ring)), homes = Object.entries(KINDS).filter(([, k]) => k.storeys);
/** The outline of a house on the map, without a garage that belongs to it. The file rounds, so everything here may be off by a few centimeters. */
const boxOf = ({ kinds: [kind], at, turn, flip }, { whole = false, less = 0 } = {}) => {
  const { wide, deep, garage } = KINDS[kind], a = (turn * Math.PI) / 180, end = whole ? wide : garage?.x0 ?? wide, side = flip ? -1 : 1;
  const ring = [[less, less], [end - less, less], [end - less, deep - less], [less, deep - less]].map(([x, y]) => [at[0] + side * x * Math.cos(a) - y * Math.sin(a), at[1] + side * x * Math.sin(a) + y * Math.cos(a)]);
  return flip ? ring.reverse() : ring;
};
const homeOf = new Map(data.houses.filter((h) => KINDS[h.kinds[0]].storeys).map((h) => [h.nr, h])), extraOf = new Map(data.houses.filter((h) => !KINDS[h.kinds[0]].storeys).map((h) => [h.nr, h]));
/** The ground of each plot: its lawn comes first, and then everything that lies on it. */
const groundOf = new Map(); { let i = -1; for (const f of data.floors) { if (f.kind === "lawn") groundOf.set(data.plots[++i].nr, []); else groundOf.get(data.plots[i].nr).push(f); } }

test("every model house follows the rules of its zone", () => {
  for (const [name, { zones, roof, eaves, top, pitch, storeys, wide }] of homes) for (const n of zones) {
    const zone = ZONES[n], [low, high] = zone.eaves ?? [0, zone.top];
    assert.ok(zone.roofs.includes(roof), `${name}: ${roof}`); assert.ok(storeys <= zone.storeys, `${name}: ${storeys} storeys`);
    assert.ok(eaves >= low && eaves <= high, `${name}: eaves at ${eaves}`); assert.ok(top <= zone.top, `${name}: ${top} high`);
    assert.ok(pitch >= zone.pitch[0] && pitch <= zone.pitch[1], `${name}: ${pitch} degrees`); assert.ok(wide <= LIMITS.wide, `${name}: ${wide} wide`);
  }
  const [low, high] = LIMITS.floor; assert.ok(FLOOR >= low && FLOOR <= high);
});

test("the model houses are as high and as steep as they say", () => {
  const all = partsOf();
  for (const [name, { top, pitch, wide, deep }] of homes) {
    const tiled = all[name].filter((p) => p[7] === PAINT.tile), highest = Math.max(...tiled.map((p) => p[0]), ...(pitch ? [] : all[name].filter((p) => p[8] <= 0.2).map((p) => p[0])));
    assert.ok(Math.abs(highest - top) < 0.45, `${name}: ${highest} instead of ${top}`);
    // A slope rises by its height over how far it reaches along its way.
    for (const [, , roof, rise, turn, , , , ...ring] of tiled) if (roof === "slope" && rise > 0.8) {
      const a = (turn * Math.PI) / 180, along = pairs(ring).map(([x, y]) => x * Math.sin(a) + y * Math.cos(a)), slope = (Math.atan(rise / (Math.max(...along) - Math.min(...along))) * 180) / Math.PI;
      assert.ok(Math.abs(slope - pitch) < 2.5, `${name}: a roof with ${slope.toFixed(1)} instead of ${pitch} degrees`);
    }
    // Nothing but eaves, steps and little roofs over doors reaches past its outline.
    for (const [z, base, , , , , wall, , ...ring] of all[name]) if (wall === PAINT.wall && z - base > 1) for (const [x, y] of pairs(ring)) assert.ok(x > -0.2 && x < wide + 0.2 && y > -0.2 && y < deep + 0.2, `${name}: a wall at ${x}, ${y}`);
  }
});

test("the third floor of the apartment houses stands back, and dormers and second gables stay small", () => {
  for (const [name, { setBack }] of homes) if (setBack) { const [first, ...rest] = [...setBack].sort((a, b) => b - a); assert.ok(first >= 2 && rest.every((v) => v >= 1), `${name}: ${setBack}`); }
  const all = partsOf();
  /** What stands out of a roof, after its measures were held against the plan. */
  const narrow = (name, is) => {
    const { wide } = KINDS[name], out = all[name].filter(is), xs = out.flatMap((p) => pairs(p.slice(8)).map(([x]) => x)), [from, to] = [Math.min(...xs), Math.max(...xs)];
    assert.ok(out.length, name); assert.ok(to - from <= wide * LIMITS.gable, `${name}: ${(to - from).toFixed(2)} of ${wide} m`); assert.ok(from >= LIMITS.verge && wide - to >= LIMITS.verge, `${name}: from ${from} to ${to}, too close to the end of the roof`);
    return out;
  };
  // A dormer starts on the roof, and a second gable on the ground.
  for (const name of ["sattel", "doppel"]) narrow(name, (p) => p[6] === PAINT.accent && p[1] > 1);
  const { eaves } = KINDS.zwerch; assert.ok(narrow("zwerch", (p) => p[6] === PAINT.wall && p[1] === 0 && p[0] > eaves + 0.5).every((p) => p[0] <= eaves + LIMITS.up), "its walls are too high");
});

test("flat roofs have plants on them, and panels stay low", () => {
  const all = partsOf();
  for (const name of ["kubus", "klein", "garage", "carport", "kette"]) assert.ok(all[name].some((p) => p[7] === "#7f8a5c"), name);
  for (const name of ["kubus", "klein"]) assert.ok(Math.max(...all[name].map((p) => p[0])) - KINDS[name].top <= LIMITS.panels, name);
});

test("every plot has one house that its zone allows", () => {
  assert.equal(data.plots.length, homeOf.size); assert.equal(groundOf.size, data.plots.length);
  for (const { nr, kind, zone } of data.plots) { assert.equal(homeOf.get(nr).kinds[0], kind); assert.ok(KINDS[kind].zones.includes(zone), `${nr}: ${kind}`); assert.ok(HOUSES[kind], kind); }
});

test("every house stands in its building field, away from its neighbors", () => {
  for (const p of data.plots) assert.ok(within(boxOf(homeOf.get(p.nr), { less: 0.2 }), pairs(p.room)), `${p.nr}: ${p.kind}`);
  const joined = [...plan.twins, ...Object.values(plan.rows)], boxes = data.plots.map((p) => ({ ...p, box: boxOf(homeOf.get(p.nr)) }));
  const far = (a, b) => Math.min(...a.map((p) => away(p, b)), ...b.map((p) => away(p, a)));
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) if (!joined.some((j) => j.includes(a.nr) && j.includes(b.nr))) assert.ok(far(a.box, b.box) > 2 * LIMITS.apart - 0.1, `${a.nr} and ${b.nr}: ${far(a.box, b.box).toFixed(2)} m`);
});

test("a building field starts 3 m behind the street of its plot, so the two drawings lie on each other", () => {
  for (const { nr, ring, room, walk } of data.plots) {
    // One plot in the second row has only a way to its street.
    if (nr === 691) continue;
    const { a, b } = edgesOf(pairs(ring)).sort((e, f) => away(walk, [e.a, e.b]) - away(walk, [f.a, f.b]))[0], back = Math.min(...pairs(room).map((q) => away(q, [a, b])));
    assert.ok(Math.abs(back - LIMITS.front) < 0.25, `${nr}: ${back.toFixed(2)} m`);
  }
});

test("house, garage and everything paved cover no more of a plot than allowed", () => {
  for (const p of data.plots) {
    const [own, all] = coverOf(p), house = area(boxOf(homeOf.get(p.nr))), extra = extraOf.get(p.nr), { garage, wide } = KINDS[p.kind];
    assert.ok(house <= own + 1, `${p.nr}: a house of ${house.toFixed(0)} m² where ${own} are allowed`);
    const paved = groundOf.get(p.nr).filter((f) => f.kind !== "bed").reduce((sum, f) => sum + area(pairs(f.ring)), 0), built = house + (extra && extra.kinds[0] !== "carport" ? area(boxOf(extra)) : 0) + (garage ? (wide - garage.x0) * garage.deep : 0);
    assert.ok(built + paved <= all * 1.001, `${p.nr}, zone ${p.zone}: ${(built + paved).toFixed(0)} m² where ${all} are allowed`);
  }
});

test("a garage stands far enough behind the street, and on the plot", () => {
  for (const [nr, extra] of extraOf) {
    const [p, q] = pairs(groundOf.get(nr).find((f) => f.kind === "stones").ring), long = Math.hypot(q[0] - p[0], q[1] - p[1]), back = Math.abs((q[0] - p[0]) * (extra.at[1] - p[1]) - (q[1] - p[1]) * (extra.at[0] - p[0])) / long;
    assert.ok(back >= LIMITS.garage - 0.05, `${nr}: ${back.toFixed(2)} m`);
    assert.ok(boxOf(extra, { less: 0.2 }).every((c) => inside(c, pairs(data.plots.find((d) => d.nr === nr).ring))), `${nr}: the garage leaves its plot`);
  }
});

test("everything on the ground of a plot stays on it", () => {
  for (const p of data.plots) for (const f of groundOf.get(p.nr)) for (const q of pairs(f.ring)) assert.ok(away(q, pairs(p.ring)) < 0.4, `${p.nr}: ${f.kind} at ${q}`);
});

test("a walk to a house starts in its street", () => {
  for (const p of data.plots) { assert.ok(!data.plots.some((q) => inside(p.walk, pairs(q.ring))), `${p.nr}`); assert.ok(away(p.walk, pairs(p.ring)) < 4, `${p.nr}`); }
});

test("the halves of a double house and the houses of a row match", () => {
  for (const group of [...plan.twins, plan.rows.reihe, plan.rows.kette]) {
    const [first, ...rest] = group.map((nr) => homeOf.get(nr));
    for (const h of rest) { assert.deepEqual([h.wall, h.tile, h.door], [first.wall, first.tile, first.door]); assert.ok(Math.abs(h.turn - first.turn) < 0.05); }
  }
  for (const [a, b] of plan.twins) assert.notEqual(Boolean(homeOf.get(a).flip), Boolean(homeOf.get(b).flip), `${a} and ${b} touch with the wrong sides`);
});

/** The terrace of a plot is the slabs that touch the house and are wider than a path. */
const terraceOf = (nr) => groundOf.get(nr).filter((f) => f.kind === "slabs").map((f) => pairs(f.ring)).find((ring) => edgesOf(ring).every((e) => e.long > 2));
test("every house has a terrace, and none of the loudest looks to the Wiedenbrücker Straße", () => {
  for (const p of data.plots) {
    const ring = terraceOf(p.nr); assert.ok(ring, `${p.nr} has no terrace`);
    if (!p.sixty) continue;
    const [[x, y], [hx, hy]] = [ring, boxOf(homeOf.get(p.nr))].map((ring) => ring.reduce(([x, y], [a, b]) => [x + a / ring.length, y + b / ring.length], [0, 0])), a = (plan.road * Math.PI) / 180;
    assert.ok(((x - hx) * Math.sin(a) + (y - hy) * Math.cos(a)) / Math.hypot(x - hx, y - hy) < 0.5, `${p.nr}: the terrace looks to the loud road`);
  }
});

test("no more of a front garden is paved than allowed", () => {
  for (const p of data.plots) {
    const floors = groundOf.get(p.nr).filter((f) => f.kind !== "bed").map((f) => pairs(f.ring)), ring = pairs(p.ring), a = (homeOf.get(p.nr).turn * Math.PI) / 180, [u, v] = [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]];
    const { at } = homeOf.get(p.nr), way = floors[0], line = Math.min(...way.map(([x, y]) => (x - at[0]) * v[0] + (y - at[1]) * v[1]));
    let all = 0, paved = 0;
    for (let x = -40; x < 40; x += 0.1) for (let y = line + 0.05; y < line + LIMITS.front; y += 0.1) { const q = [at[0] + u[0] * x + v[0] * y, at[1] + u[1] * x + v[1] * y]; if (inside(q, ring)) { all++; if (floors.some((f) => inside(q, f))) paved++; } }
    // A narrow way to a plot in the second row has no room for a garden beside it.
    if (all * 0.01 < 15) continue;
    assert.ok(paved <= all * (LIMITS.paved + 0.005), `${p.nr}, zone ${p.zone}: ${((100 * paved) / all).toFixed(0)} % of ${(all * 0.01).toFixed(0)} m²`);
  }
});

test("hedges are of plants that the plan names and the map can draw, and as low as the plan asks", () => {
  assert.ok(LOW <= LIMITS.hedge && HIGH <= LIMITS.high);
  for (const { kind } of [...data.hedges, ...data.trees]) assert.ok(HEDGES[kind] && PLANTS[kind], kind);
  for (const { tall, line } of data.hedges) { assert.ok(tall === LOW || tall === HIGH); assert.equal(line.length, 4); }
});

test("bauland.json and bauland-haeuser.json were made after the last change to the houses, the plan and the rules", () => {
  assert.deepEqual(data.kinds, JSON.parse(JSON.stringify(partsOf())), "run node eigene-seite/bauland.mjs");
  assert.equal(data.free, plan.free.day); assert.deepEqual(Object.fromEntries(data.plots.filter((p) => p.euro).map((p) => [p.nr, p.euro])), plan.free.plots);
  for (const h of data.houses) for (const kind of h.kinds) assert.ok(data.kinds[kind], kind);
});

test("the frame holds every plot, and neither the roundabout nor the rain basin", () => {
  const frame = pairs(data.frame), ring = frameOf(data);
  for (const p of data.plots) for (const [i, at] of pairs(p.ring).entries()) assert.ok(away(at, frame) < 0.5, `corner ${i} of plot ${p.nr} is outside`);
  const own = data.plots.reduce((sum, p) => sum + area(pairs(p.ring)), 0); assert.ok(own / area(frame) > 0.6 && own < area(frame), `${own} of ${area(frame)} m²`);
  assert.equal(ring.length, frame.length); for (const spot of [[51.83053, 8.16995], [51.8290, 8.1725]]) assert.ok(!inside(spot, ring));
  // The opening view knows it by its corners, before the file is here.
  let shown; bauland.over({ all: (spots) => { shown = spots; return { distance: 1 }; } });
  for (const k of [0, 1]) { const own = ring.map((at) => at[k]); for (const [i, end] of [Math.min(...own), Math.max(...own)].entries()) assert.ok(Math.abs(shown[i][k] - end) < 1e-5, `the view ends at ${shown[i][k]} instead of ${end}`); }
});

test("nobody is led to a free plot before the list is here", () => {
  assert.equal(bauland.next({}, () => 0), null); assert.equal(bauland.panel({}, {}).none, true); assert.equal(bauland.front(() => 0), undefined);
});

test("a house is painted in the colors that the plan allows", () => {
  const houses = paintedOf(data.houses), one = paintedOf(data.houses, 0);
  for (const h of houses) { assert.ok(WALLS.some((w) => w.color === h.paint[PAINT.wall])); assert.ok(TILES.some((t) => t.color === h.paint[PAINT.tile])); }
  assert.ok(one.every((h) => h.paint[PAINT.wall] === WALLS[0].color && !h.brick));
  const known = new Set(Object.values(PAINT)); for (const parts of Object.values(data.kinds)) for (const p of parts) for (const c of [p[6], p[7]]) assert.ok(known.has(c) || !c.startsWith("#fe00"), c);
});

test("the card of a plot says what it costs, what is allowed, and that it isn't binding", () => {
  const plots = plotsOf(data), text = (c) => JSON.stringify(c), free = plots.find((p) => p.nr === 626), card = cardOf(free, data.free, true);
  assert.match(text(card), /Am 4\. August 2026 frei/); assert.match(text(card), /240 € je m², zusammen 105\.120/); assert.match(text(card), /Satteldach, 35 bis 40 Grad/); assert.match(text(card), /Traufe höchstens 4,80 m, First höchstens 9,50 m/); assert.match(text(card), /etwa 1 bis 1,2 m, nachdem/);
  assert.match(text(card), /Beispiel/); assert.doesNotMatch(text(cardOf(free, data.free, false)), /Beispiel/);
  for (const p of plots) { const c = cardOf(p, data.free, true); assert.match(c.foot, /nicht verbindlich/); assert.doesNotMatch(text(c), /undefined|null|NaN/); assert.ok(p.euro || !/Preis/.test(text(c))); }
  for (const { name } of Object.values(ZONES)) assert.doesNotMatch(text(zoneRules(name)), /undefined|NaN|\d\.\d{3}\d/); assert.ok(RULES.every((r) => r.head || r.line)); assert.equal(EXTRA, 1.5);
  const by = plan.fill.flatMap((f) => f.by), say = (n) => String(n).replace(".", ","); assert.match(text(RULES), new RegExp(`etwa ${say(Math.min(...by))} bis ${say(Math.max(...by))} m auf`));
  const known = new Set(plots.map((p) => p.nr)); for (const nr of [...plan.fill.flatMap((f) => f.plots), ...plan.strip, ...plan.funded]) assert.ok(known.has(nr), `There is no plot ${nr}`);
});

test("the streets lie between the plots, and one leads to each of them", () => {
  assert.deepEqual(paved.at, data.at); assert.deepEqual(draftOf(paved, null).floors, paved.streets); assert.deepEqual(draftOf(paved, data).floors, [...paved.streets, ...data.floors]);
  const rings = data.plots.map((p) => pairs(p.ring));
  for (const { kind, ring } of paved.streets) { assert.ok(FLOORS.includes(kind), kind); for (const q of pairs(ring)) for (const r of rings) assert.ok(!inside(q, r) || away(q, r) < 0.3, `${kind} lies on a plot at ${q}`); }
  // Plot 662 only touches the green strip beside the road in the east.
  assert.deepEqual(data.plots.filter((p) => !isPaved(p.walk)).map((p) => p.nr), [662]);
});

test("no gap shows between the lawns of two gardens", () => {
  const rings = data.plots.map((p) => pairs(p.ring)), lawns = data.floors.filter((f) => f.kind === "lawn").map((f) => pairs(f.ring));
  let many = 0;
  for (const [i, ring] of rings.entries()) for (const { a, u, v, long } of edgesOf(ring)) for (let t = 0.5; t < long - 0.5; t += 0.5) {
    const at = (by) => [a[0] + u[0] * t + v[0] * by, a[1] + u[1] * t + v[1] * by];
    if (!rings.some((r, k) => k !== i && inside(at(-0.4), r))) continue;
    many++; for (const by of [-0.1, -0.05, 0, 0.05]) assert.ok(lawns.some((l) => inside(at(by), l)), `A gap beside plot ${data.plots[i].nr} at ${at(by)}`);
  }
  assert.ok(many > 1000, `${many}`);
});
