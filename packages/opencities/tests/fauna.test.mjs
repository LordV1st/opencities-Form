import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { homesFor, landOf, packed } from "../src/builder/fauna.mjs";
import { checkFauna } from "../src/check.mjs";
import { flightOf, homesOf, letsOf, live, LIVES, restOf, settled, unwatch, watch } from "../src/engine/fauna-life.ts";
import { JOINTS } from "../src/engine/fauna-shaders.ts";
import { BYTES, CLOSE, KINDS } from "../src/engine/fauna/kinds.ts";
import { KIND } from "../src/engine/field-shapes.ts";
import { bytesOf } from "../src/engine/pictures.ts";
import { shapeOf, sizeOf } from "../src/engine/skins.ts";

const DAY = { foes: [], night: 0, snow: 0, storm: 0 }, STEP = 1 / 30, home = { x: 40, y: -20, room: 9, many: 3, up: 0, way: Math.PI / 2, far: 30, high: 0 }, apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Whether those of a kind move about on the ground, instead of having one spot of their own. */
const walks = (kind) => ["walks", "hops"].includes(LIVES[kind].moves);
/** Lets an animal live for some seconds, and looks at it after every step. */
const lives = (b, seconds, world, look = () => {}) => { for (let t = 0; t < seconds; t += STEP) { live(b, typeof world === "function" ? world(b) : world, STEP); look(b, t); } return b; };

test("each animal unpacks into three whole shapes that stand on the ground, and is as large as its life says", async () => {
  const others = bytesOf(BYTES), on = new Set(Object.values(LIVES).flatMap((l) => l.on ?? []));
  let end = 0;
  for (const { id, box, joints, shapes, tilt } of KINDS) {
    assert.ok(LIVES[id] || on.has(id), `${id} is drawn but never lives anywhere`);
    if (LIVES[id]) assert.deepEqual(LIVES[id].size, [box[0], Math.max(...box)], `${id}: its size in fauna-life.ts is not that of its shape`);
    if (LIVES[id]?.flaps) assert.equal(LIVES[id].flaps[3], tilt, `${id}: it leans forward in the air by something else than in kinds.py`);
    assert.ok(joints.length <= JOINTS, id);
    const close = bytesOf((await CLOSE[id]()).BYTES);
    shapes.forEach((size, i) => {
      const g = shapeOf(i ? others : close, i ? end : 0, size);
      if (i) end += sizeOf(size); else assert.equal(close.length, sizeOf(size), `${id}: something is left over`);
      assert.ok(i === 0 || size[1] < shapes[i - 1][1], `${id}: each shape is plainer than the one before`);
      assert.equal(new Set(g.index.array).size, size[0], `${id}: every corner is in use`);
    });
  }
  assert.equal(end, others.length, "nothing is left over");
  for (const id of [...Object.keys(LIVES), ...on]) assert.ok(KINDS.some((k) => k.id === id), `${id} has no shape`);
});

test("a home keeps its animals apart, and each lives on without a jump", () => {
  for (const kind of Object.keys(LIVES)) {
    // The builder gives a butterfly 4 m at most, and hornets a spot up in the air.
    const all = settled(kind, { ...home, ...(!walks(kind) && { room: 4 }), ...(kind === "hornisse" && { room: 1.1, up: 2 }) }, 4);
    assert.equal(all.length, 3);
    if (walks(kind)) for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(apart(a, b) > LIVES[kind].size[1] * 0.5, `${kind}: two stand in each other`);
    const fastest = Math.max(LIVES[kind].runs, LIVES[kind].walks) * 2.6 + 1.5;
    let was = null;
    lives(all[0], 240, DAY, (b, t) => {
      assert.ok([b.x, b.z, b.up, b.turn, b.pitch, b.roll, b.show, ...b.bends].every(Number.isFinite), `${kind} got lost after ${t.toFixed(1)} s`);
      assert.ok(b.up > -0.01, `${kind} is in the ground after ${t.toFixed(1)} s`);
      if (was) assert.ok(apart(b, was) < fastest * STEP, `${kind} jumps ${apart(b, was).toFixed(2)} m after ${t.toFixed(1)} s`);
      was = { x: b.x, z: b.z };
    });
  }
});

test("a deer runs into the woods when someone comes close, and is back once they have left", () => {
  const [deer] = settled("reh", home, 1), foe = { x: deer.x - 10, z: deer.z, up: 0 };
  lives(deer, 1, { ...DAY, foes: [foe] });
  assert.equal(deer.doing, "flees");
  lives(deer, 12, { ...DAY, foes: [foe] });
  assert.equal(deer.doing, "hides"); assert.equal(deer.show, 0);
  assert.ok(Math.abs(deer.x - 70) < 2, "it hides where its cover is, 30 m to the east");
  lives(deer, 80, DAY);
  assert.ok(deer.show === 1 && apart(deer, { x: 40, z: 20 }) < home.room, "it is back in its meadow");
});

test("a squirrel runs to its tree before it climbs, and comes down there again", () => {
  const [b] = settled("eichhoernchen", { ...home, room: 3, many: 1, far: 3, high: 3 }, 1), trunk = { x: 43, z: 20 }, foe = { x: b.x - 2, z: b.z, up: 0 };
  let top = 0;
  const holds = (b) => { top = Math.max(top, b.up); assert.ok(b.up < 0.12 || apart(b, trunk) < 0.1, `it is ${b.up.toFixed(1)} m up in the air, ${apart(b, trunk).toFixed(1)} m from its tree`); };
  lives(b, 8, { ...DAY, foes: [foe] }, holds);
  assert.equal(b.doing, "hides"); assert.ok(top > 2.9);
  lives(b, 45, DAY, holds);
  assert.ok(b.show === 1 && b.up < 0.12 && ["rests", "goes"].includes(b.doing) && apart(b, trunk) > 1, `${b.doing}, ${apart(b, trunk).toFixed(1)} m from its tree`);
});

test("a starling flies up from someone and comes down where it was, once they are gone", () => {
  const [bird] = settled("star", home, 1), stood = { x: bird.x, z: bird.z, up: 0 };
  let high = 0;
  lives(bird, 40, (b) => ({ ...DAY, foes: [stood] }), (b) => { high = Math.max(high, b.up); });
  assert.ok(high > 6, `it only rises ${high.toFixed(1)} m`);
  assert.equal(bird.doing, "rounds", "it stays in the air as long as they are there");
  let landed = null;
  lives(bird, 35, DAY, (b, t) => { if (b.doing === "rests" && t > 1) landed ??= { x: b.x, z: b.z, up: b.up }; });
  assert.ok(landed && apart(landed, stood) < 0.05 && landed.up < 0.01, JSON.stringify(landed));
});

test("a bird stays in the air above someone and never jumps, even if they come while it lands", () => {
  for (const kind of Object.keys(LIVES).filter((k) => LIVES[k].round)) {
    const [bird] = settled(kind, home, 1), foe = { x: bird.x, z: bird.z, up: 0 }, fastest = LIVES[kind].runs * 1.6;
    let was = null, landed = 0;
    // It hunts first, and at the end of that round someone comes.
    bird.since = bird.lasts;
    lives(bird, 150, (b) => ({ ...DAY, foes: b.doing === "rounds" && b.since > b.lasts * 0.9 || was?.foe ? [foe] : [] }), (b, t) => {
      if (was) assert.ok(Math.hypot(apart(b, was), b.up - was.up) < fastest * STEP + 0.02, `${kind} jumps ${Math.hypot(apart(b, was), b.up - was.up).toFixed(2)} m after ${t.toFixed(1)} s`);
      const came = was?.foe || (b.doing === "rounds" && b.since > b.lasts * 0.9);
      if (came && b.doing === "rests") landed++;
      was = { x: b.x, z: b.z, up: b.up, foe: came };
    });
    assert.ok(landed < 3 / STEP, `${kind} sits beside someone for ${(landed * STEP).toFixed(1)} s`);
  }
});

test("a deer doesn't come back to someone who still stands in its meadow, and is there for whoever is led to it", () => {
  const [deer] = settled("reh", { ...home, far: 70 }, 1), foe = { x: deer.x - 10, z: deer.z, up: 0 };
  lives(deer, 90, { ...DAY, foes: [foe] }, (b, t) => { if (t > 20) assert.equal(b.show, 0, `it comes out after ${t.toFixed(0)} s`); });
  const { x, z } = restOf(deer);
  assert.ok(apart({ x, z }, { x: 40, z: 20 }) < home.room, "people are led to its meadow and not to the woods");
  watch(deer, false);
  assert.ok(deer.show === 1 && apart(deer, { x, z }) < 0.01);
  // One that people tap while it runs stops where it is.
  const [other] = settled("reh", { ...home, far: 70 }, 1);
  lives(other, 3, { ...DAY, foes: [foe] });
  const at = { x: other.x, z: other.z };
  assert.equal(other.doing, "flees"); watch(other, true);
  assert.ok(apart(restOf(other), at) < 0.01); lives(other, 5, { ...DAY, foes: [foe] }); assert.ok(apart(other, at) < 0.01 && other.show === 1);
});

test("a kestrel stands still in the air when it hunts, but not when it gets away from someone", () => {
  const [bird] = settled("turmfalke", home, 1), stood = (world) => { let was = null, still = 0; lives(bird, 45, world, (b) => { if (b.doing === "rounds" && b.up > 5 && was && apart(b, was) < 1e-6) still += STEP; was = { x: b.x, z: b.z }; }); return still; };
  const away = stood({ ...DAY, foes: [{ x: bird.x, z: bird.z, up: 0 }] });
  assert.equal(bird.doing, "rounds"); assert.ok(away < 0.1, `it stands still for ${away.toFixed(1)} s above someone`);
  lives(bird, 30, DAY); Object.assign(bird, { since: bird.lasts });
  const hunts = stood(DAY);
  assert.ok(Math.abs(hunts - LIVES.turmfalke.hovers) < 1, `it only stands still for ${hunts.toFixed(1)} s`);
});

test("a scared bird climbs and lands as steeply as on the round that the builder looks over", () => {
  for (const kind of Object.keys(LIVES).filter((k) => LIVES[k].round)) {
    const at = { ...home, many: 1 }, [bird] = settled(kind, at, 0), checked = flightOf(kind, at), foe = { x: bird.x, z: bird.z, up: 0 };
    // Someone scares it and walks off, and it comes down again.
    lives(bird, 60, (b) => ({ ...DAY, foes: b.doing === "rests" && !b.turnNo ? [foe] : [] }), (b, t) => {
      if (b.doing !== "rounds" || b.up > 8 || b.up < 1) return;
      const low = Math.min(...checked.filter((c) => apart(b, c) < LIVES[kind].runs * 0.45).map((c) => c.up));
      assert.ok(low === Infinity || b.up > low - 3.5, `${kind} is ${b.up.toFixed(1)} m high after ${t.toFixed(1)} s, where the builder thinks of ${low.toFixed(1)} m`);
    });
  }
});

test("an animal that people looked at for long stays for another while", () => {
  const [deer] = settled("reh", home, 1);
  watch(deer, false); lives(deer, 90, DAY); unwatch(deer);
  const { x, z } = deer;
  lives(deer, LIVES.reh.rests[0] - 1, DAY);
  assert.ok(apart(deer, { x, z }) < 0.01);
});

test("whoever stands still or steals up to an animal gets closer than someone who runs", () => {
  for (const [kind, life] of Object.entries(LIVES).filter(([, { shy }]) => shy)) {
    const flees = (far, pace) => { const [b] = settled(kind, { ...home, many: 1, high: 3 }, 1); return lives(b, STEP * 2, { ...DAY, foes: [{ x: b.x - far, z: b.z, up: b.up, pace }] }).doing !== "rests"; };
    // A butterfly has nowhere to flee to.
    if (!life.round && !walks(kind)) continue;
    assert.deepEqual([flees(life.shy * 0.7, 6), flees(life.shy * 0.7), flees(life.shy * 0.7, 0), flees(letsOf(life, 0) * 0.95, 0), flees(life.shy * 1.05, 6)], [true, true, false, true, false], kind);
  }
});

test("someone high up in the air scares nobody", () => {
  const [deer] = settled("reh", home, 1), over = (up) => lives(settled("reh", home, 1)[0], 2, { ...DAY, foes: [{ x: deer.x, z: deer.z, up }] }).doing;
  assert.deepEqual([over(60) === "flees", over(10)], [false, "flees"]);
});

test("whoever is watched keeps still, even beside someone or when it should sleep", () => {
  for (const kind of Object.keys(LIVES)) {
    const [b] = settled(kind, home, 2), { x, z } = restOf(b);
    b.watched = true;
    lives(b, 60, { foes: [{ x, z, up: 0 }], night: 1, snow: 1, storm: 0 });
    assert.ok(apart(b, { x, z }) < 0.01 && b.show === 1, `${kind} left`);
    // People see it from the front and a little from the side, 145 degrees from the way that it looks.
    const off = restOf(b).view - (Math.PI - b.turn) - (145 * Math.PI) / 180;
    assert.ok(Math.hypot(Math.sin(off), Math.cos(off) - 1) < 0.05, `${kind} looks elsewhere`);
  }
});

test("who sleeps at night or in winter is gone then", () => {
  const after = (kind, world) => lives(settled(kind, home, 3)[0], 5, { ...DAY, ...world }).show;
  assert.deepEqual(["reh", "igel", "kohlmeise", "tagpfauenauge"].map((k) => after(k, { night: 1 })), [1, 1, 0, 0]);
  assert.deepEqual(["reh", "igel", "kohlmeise", "tagpfauenauge"].map((k) => after(k, { snow: 1 })), [1, 0, 1, 0]);
});

// A meadow of 400 by 300 m with a wood to its north, a house with trees to its south, and a stream to its west.
const square = (x, y, a, b) => [[x, y], [x + a, y], [x + a, y + b], [x, y + b]], WOOD = Array.from({ length: 160 }, (_, i) => ({ at: [-190 + (i % 32) * 12, 175 + Math.floor(i / 32) * 12], tall: 18, oak: i % 2 === 0 })), YARD = Array.from({ length: 24 }, (_, i) => ({ at: [-40 + (i % 8) * 11, -245 - Math.floor(i / 8) * 11], tall: 12, oak: false }));
const map = { solids: [{ is: "wall", ring: square(-10, -230, 14, 10) }, { is: "road", at: [-300, -210], to: [300, -210], r: 3 }, { is: "water", at: [-240, -150], to: [-240, 170], r: 2 }], trees: [...WOOD, ...YARD], fields: [{ index: 0, kind: KIND.meadow, rings: [square(-200, -150, 400, 300)], box: [-200, -150, 200, 150] }] };
const banks = Array.from({ length: 30 }, (_, i) => ({ at: [-237, -140 + i * 10], water: [-240, -140 + i * 10] })), wanted = Object.fromEntries(Object.keys(LIVES).map((kind) => [kind, [4, 20]]));

test("every kind finds a home that suits it, and none stands in a house, on a street or in a tree", () => {
  const land = landOf(map), homes = homesFor(land, { banks }, wanted);
  for (const [kind, rows] of Object.entries(homes)) {
    // Owls hunt where a farm is close, and here is only one house.
    if (kind !== "schleiereule") assert.ok(rows.length, `no home for ${kind}`);
    for (const [x, y, room] of rows) { assert.ok(land.room([x, y], 3) > 0 && land.wood([x, y], 3) > 0, `${kind} at ${x}, ${y} stands in something`); assert.ok(room > 0); }
  }
  for (const [x, y, room, , , way, far] of homes.reh) {
    assert.ok(land.fieldAt([x, y]) && land.room([x, y], 110, ["wall"]) >= 110, "deer stay in the meadow, away from houses");
    const to = [x + Math.sin((way * Math.PI) / 180) * far, y + Math.cos((way * Math.PI) / 180) * far];
    assert.ok(land.wood(to, 5) < 1, "the way to their cover ends at a tree");
    assert.ok(room < 25);
  }
  assert.ok(homes.graureiher.every(([x]) => x === -237), "herons stand at the stream");
});

test("some live beside the ways that people walk on, close enough to meet and never on a street", () => {
  // A path between trees, from the house into the meadow, and a street in front of the house.
  const path = { is: "path", at: [40, -260], to: [40, 160], r: 1 }, solids = [...map.solids, path], land = landOf({ ...map, solids }), ways = solids.filter(({ is }) => is === "path" || is === "road");
  const none = Object.fromEntries(Object.keys(LIVES).map((kind) => [kind, [0, 20]])), homes = homesFor(land, { banks, ways }, none), rows = Object.entries(homes).flatMap(([kind, list]) => list.map((row) => ({ kind, at: row })));
  assert.ok(new Set(rows.map(({ kind }) => kind)).size > 3, `only ${rows.map(({ kind }) => kind)}`);
  for (const { kind, at } of rows) {
    const far = land.room(at, 70, ["path", "road"]);
    assert.ok(far <= (kind === "reh" ? 55 : 8), `${kind} lives ${far.toFixed(0)} m from any way`);
    assert.ok(land.room(at, 3, ["wall", "road", "water"]) > 0.5, `${kind} at ${at.slice(0, 2)} stands in something`);
  }
  assert.ok(homes.reh.every((at) => land.room(at, 26, ["road"]) >= 26 && land.room(at, 110, ["wall"]) >= 110));
  assert.deepEqual(homesFor(land, { banks }, none), Object.fromEntries(Object.keys(none).map((kind) => [kind, []])), "without ways nobody is added");
});

test("whoever sets out where most people do sees somebody ahead, who keeps out of the way of others", () => {
  const start = { at: [-55, -272], facing: 90 }, stroll = { is: "stroll", at: [-60, -274], to: [40, -274], r: 0.6 }, none = Object.fromEntries(Object.keys(LIVES).map((kind) => [kind, [0, 20]]));
  const homes = homesFor(landOf({ ...map, solids: [...map.solids, stroll] }), { banks, start }, none), rows = Object.values(homes).flat();
  assert.equal(rows.length, 1);
  const [x, y] = [rows[0][0] - start.at[0], rows[0][1] - start.at[1]], far = Math.hypot(x, y), off = Math.abs(Math.atan2(y, x));
  assert.ok(far >= 10 && far <= 15 && off > 0.12 && off < 0.34, `${far.toFixed(1)} m ahead and ${off.toFixed(2)} aside`);
  assert.ok(Math.abs(rows[0][1] + 274) >= 0.6 + rows[0][2], "it sits where others walk");
});

test("little ones stay on green ground, and nobody lives where the map ends", () => {
  const homes = homesFor(landOf({ ...map, green: ([, y]) => y < -255, on: ([x]) => x < 0 }), { banks }, wanted);
  assert.ok(homes.igel.length && homes.igel.every(([x, y]) => y < -255 && x < 0));
  assert.ok(Object.values(homes).flat().every(([x]) => x < 0));
});

test("birds only take off where their round leads over nothing high", () => {
  const land = landOf(map), rows = homesFor(land, { banks }, wanted).turmfalke;
  for (const [x, y, room, many, up, way] of rows) for (const p of flightOf("turmfalke", { x, y, room, many, up, way: (way * Math.PI) / 180, far: 0, high: 0 })) assert.ok(land.treesNear([p.x, -p.z], 6).every((t) => t.tall < p.up), "it would fly into a tree");
});

test("homes keep their numbers in the file, and the check finds what is wrong with one", () => {
  const rows = [[12.34, -5, 2, 3, 0, 90, 4.2, 1], [-7, 80.06, 9, 1, 2.1, 359, 0, 0]], [first, second] = homesOf(packed(rows));
  assert.deepEqual([first.x, first.y, first.room, first.many, first.high], [-7, 80.1, 9, 1, 0]);
  assert.deepEqual([second.x, second.y, second.far, Math.round((second.way * 180) / Math.PI)], [12.3, -5, 4.2, 90]);
  const file = { source: "OpenStreetMap contributors", license: "ODbL-1.0", read: "2026-12-29", homes: { reh: packed(rows) } }, place = { reach: 6000, sources: [{ name: "OpenStreetMap contributors", license: "ODbL-1.0" }] }, wrong = (homes, more) => checkFauna({ ...file, ...more, homes }, place).join("\n");
  assert.equal(wrong(file.homes), "");
  assert.match(wrong({ fuchs: packed(rows) }), /fuchs isn't an animal/);
  assert.match(wrong({ reh: packed(rows).slice(1) }), /need 8 numbers/);
  assert.match(wrong({ reh: packed([[7000, 0, 1, 1, 0, 0, 0, 0]]) }), /off the map/);
  assert.match(wrong({ reh: packed([[0, 0, 1, 0, 0, 0, 0, 0]]) }), /number that doesn't fit/);
  assert.match(wrong({}), /needs "homes"/);
});

test("Oelde's homes lie on its map, and nobody is told of a real one", () => {
  const folder = fileURLToPath(new URL("../../../places/de/oelde/", import.meta.url)), file = JSON.parse(readFileSync(`${folder}fauna.json`, "utf8"));
  assert.deepEqual(Object.keys(file.homes).sort(), Object.keys(LIVES).sort());
  // They come from the map alone, never from reports of animals.
  assert.equal(file.source, "OpenStreetMap contributors");
});
