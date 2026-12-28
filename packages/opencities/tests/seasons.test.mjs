import assert from "node:assert/strict";
import { test } from "node:test";
import { KIND, KINDS } from "../src/engine/field-shapes.ts";
import { SEASONS, STUBBLE } from "../src/engine/field-shaders.ts";
import { between, dressOn, inOrder, leavesOn, lookOn, seasonsOf } from "../src/engine/seasons.ts";

const EVERY = Array.from({ length: 365 }, (_, i) => i + 1);
const look = (kind, day, stages) => { const [main, other, tall, cover, carries, leaf, top, bare] = dressOn({ day, ...(stages && { crops: { [kind]: stages } }) })[kind]; return { main, other, tall, cover, carries, leaf, top, bare }; };
/** How yellow a color is: rape in bloom has much more red and green than blue. */
const yellow = (color) => parseInt(color.slice(1, 3), 16) - parseInt(color.slice(5, 7), 16);

test("every crop has a look on every day, with real colors and numbers in their limits", () => {
  for (const day of EVERY) {
    const looks = dressOn({ day });
    assert.deepEqual(Object.keys(looks).sort(), [...KINDS].sort());
    for (const [kind, [main, other, tall, cover, carries, leaf, top, bare]] of Object.entries(looks)) {
      for (const color of [main, other, leaf, top]) assert.match(color, /^#[0-9a-f]{6}$/, `${kind} on day ${day}`);
      assert.ok(tall >= 0 && tall <= 3.5 && cover >= 0 && cover <= 1 && carries >= 0 && carries <= 2 && (bare ?? 0) >= 0 && (bare ?? 0) <= 1, `${kind} on day ${day}: ${[tall, cover, carries, bare]}`);
    }
  }
});

test("nothing jumps from New Year's Eve to New Year, and only a harvest changes a field in a day", () => {
  const CROPPED = new Set(["wheat", "barley", "rye", "oats", "cut", "maize", "rape", "beet", "potato", "bean", "vegetable", "meadow", "ley"]);
  for (const kind of Object.keys(KIND)) {
    if (kind === "other") continue;
    let falls = 0;
    for (const day of EVERY) {
      const [a, b] = [look(kind, day), look(kind, (day % 365) + 1)], step = Math.abs(a.tall - b.tall);
      if (day === 365) assert.ok(step < 0.02 && Math.abs(yellow(a.main) - yellow(b.main)) < 6, `${kind} over New Year`);
      if (b.tall < a.tall - 0.15) falls++; else assert.ok(step < 0.15, `${kind} grows ${step} m after day ${day}`);
    }
    assert.ok(falls <= (CROPPED.has(kind) ? 2 : 0), `${kind} falls ${falls} times`);
  }
});

test("rape turns yellow after its first flower opens, whenever that is", () => {
  for (const bloom of [96, 140]) {
    const stages = { sown: 260, bloom, cut: bloom === 96 ? 213 : 181 }, open = yellow(SEASONS.spring.rape[0]);
    assert.ok(yellow(look("rape", bloom - 4, stages).main) < open * 0.5);
    assert.ok(yellow(look("rape", bloom + 8, stages).main) > open * 0.95);
    assert.ok(yellow(look("rape", bloom + 40, stages).main) < open * 0.7);
  }
});

test("a day that a calendar names counts, also where none is usual", () => {
  const rape = (over) => yellow(look("rape", 150, { bloom: 108, over }).main);
  assert.ok(rape(160) > rape(undefined) * 1.5, "it blooms until the day that the calendar says");
  assert.notDeepEqual(look("beet", 170, { shoot: 150, ear: 160 }), look("beet", 170));
});

test("grain stands until the day of its harvest, and is stubble from then on", () => {
  for (const kind of ["wheat", "barley", "rye", "oats"]) {
    const before = look(kind, 199, { cut: 200 }), after = look(kind, 200, { cut: 200 });
    assert.ok(before.tall > 0.5 && !before.bare, kind);
    assert.deepEqual([after.main, after.tall, after.bare], [STUBBLE[0], STUBBLE[2], 1], kind);
    // Winter grain is green again before Christmas, and oats wait for spring.
    const winter = look(kind, 350, { cut: 200 });
    assert.equal(winter.cover > 0.4, kind !== "oats", kind);
  }
  // The barley that gets bales is harvested with the rest, and they lie there as long as its stubble does.
  assert.deepEqual([199, 202, 226, 234].map((day) => dressOn({ day, crops: { barley: { cut: 200 } } }).cut[7] > 0.5), [false, true, true, false]);
});

test("frames stay in order, also when a stage came early or stands twice on one day", () => {
  const one = SEASONS.summer.wheat, frames = inOrder([[250, one], [300, one], [20, one], [18, one], [240, one], [260, one]]);
  const days = frames.map(([day]) => day);
  days.forEach((d, i) => assert.ok(!i || d > days[i - 1], `${days}`));
  assert.ok(days.at(-1) < days[0] + 365);
  // Rape may be sown in late September after a harvest in early July, and in 2026 on the first of October.
  for (const sown of [229, 242, 274]) assert.ok(look("rape", 20, { sown, cut: 181 }).tall > 0.05);
});

test("halfway between two looks every color and number is halfway", () => {
  assert.deepEqual(between(["#000000", "#102030", 1, 0, 2, "#ffffff", "#000000"], ["#ffffff", "#102030", 3, 1, 0, "#ffffff", "#0a0a0a", 1], 0.5), ["#808080", "#102030", 2, 0.5, 1, "#ffffff", "#050505", 0.5]);
  const [a, b] = [SEASONS.spring.rye, SEASONS.summer.rye];
  assert.equal(lookOn([[10, a], [20, b]], 15)[2], (a[2] + b[2]) / 2);
});

test("trees take the dates that are known, and usual ones for the rest", () => {
  const { day, trees } = leavesOn({ day: 40, trees: { birch: { leaf: 92, color: 280, fall: 292 } } });
  assert.equal(day, 40);
  assert.deepEqual(trees.birch, { leaf: 92, color: 280, fall: 292 });
  assert.equal(Object.keys(trees).length, 9);
  // Whoever knows only one day gets the others around it, and no tree loses its leaves before they turn.
  const some = leavesOn({ day: 40, trees: { oak: { leaf: 120 }, beech: { color: 300 }, birch: { fall: 270 }, lime: { leaf: undefined } } }).trees;
  assert.deepEqual([some.oak, some.beech, some.lime], [{ ...trees.oak, leaf: 120 }, { ...trees.beech, color: 300, fall: 300 + trees.beech.fall - trees.beech.color }, trees.lime]);
  const birch = leavesOn({ day: 40 }).trees.birch;
  assert.deepEqual([some.birch.color, some.birch.fall], [270 + birch.color - birch.fall, 270]);
  for (const { leaf, color, fall } of Object.values(trees)) assert.ok(leaf > 60 && leaf < 140 && color > 240 && fall > color && fall < 340);
});

test("trees move to a new day step by step, the short way over New Year, and the fields hear of it once", () => {
  const shown = { fields: [], trees: [] }, s = seasonsOf({ fields: (d) => shown.fields.push(d), trees: (y) => shown.trees.push(y && structuredClone(y)) });
  assert.equal(s.step(0.1), false, "nothing to do before the first day");
  s.show({ day: 360 });
  assert.deepEqual([shown.fields.length, shown.trees.length, shown.trees[0].day], [1, 1, 360], "the first day is there at once");
  s.show({ day: 5 });
  let steps = 0;
  while (s.step(0.05)) { assert.ok(++steps < 200); const { day } = shown.trees.at(-1); assert.ok(day >= 360 || day <= 5.01, `on its way at day ${day}`); }
  assert.equal(shown.trees.at(-1).day, 5);
  assert.equal(shown.fields.length, 2);
  const many = shown.trees.length;
  assert.equal(s.step(0.05), false);
  assert.equal(shown.trees.length, many, "a tree that is there isn't told again");
  // Whoever wants less movement gets the new day at once.
  s.show({ day: 200 });
  assert.equal(s.step(0), false);
  assert.equal(shown.trees.at(-1).day, 200);
  s.show(null);
  assert.deepEqual([shown.fields.at(-1), shown.trees.at(-1), s.step(0.05)], [null, null, false]);
});
