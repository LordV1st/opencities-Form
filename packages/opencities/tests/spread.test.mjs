import assert from "node:assert/strict";
import test from "node:test";
import { MARK, spread } from "../src/engine/spread.ts";

const ROOM = { left: 8, right: 382, top: 8, bottom: 700 }, WIDE = 150, sign = (x, y) => ({ x, y, wide: WIDE, tall: MARK });
const boxes = (signs, puts) => puts.map((p, i) => { const w = p.small ? MARK : signs[i].wide; return { left: p.x - w / 2, right: p.x + w / 2, top: p.y - MARK, bottom: p.y }; });
const apart = (all) => { for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom, JSON.stringify([a, b])); };
const inRoom = (all) => { for (const b of all) assert.ok(b.left >= ROOM.left - 0.1 && b.right <= ROOM.right + 0.1 && b.top >= ROOM.top - 0.1 && b.bottom <= ROOM.bottom + 0.1, JSON.stringify(b)); };

test("a sign with room stands right over its place", () => {
  assert.deepEqual(spread([sign(200, 300)], ROOM, []), [{ x: 200, y: 300, small: false, turn: 0 }]);
});

test("seven signs over one spot all show, and none hides another", () => {
  const signs = Array.from({ length: 7 }, (_, i) => sign(200 + i * 3, 350 + i * 2)), puts = spread(signs, ROOM, []);
  assert.ok(puts.every(Boolean)); assert.ok(puts.filter((p) => !p.small).length >= 6);
  apart(boxes(signs, puts)); inRoom(boxes(signs, puts));
});

test("nothing lies below what covers the map", () => {
  const sheet = { left: 0, right: 390, top: 450, bottom: 708 }, button = { left: 320, right: 382, top: 100, bottom: 160 }, signs = [sign(200, 600), sign(330, 130), sign(300, 470)], puts = spread(signs, ROOM, [sheet, button]);
  apart([...boxes(signs, puts), sheet, button]); assert.deepEqual(puts.map((p) => p.small), [true, true, true]);
});

test("one whose place is out of the picture waits at the edge, with room for its arrow, and points there", () => {
  const [right, below, up] = spread([sign(2000, 354), sign(195, 9000), sign(195, -9000)], ROOM, []);
  assert.deepEqual([right.small, Math.round(right.x + MARK / 2), Math.round(right.turn)], [true, ROOM.right - 10, 90]);
  assert.equal(Math.round(below.y), ROOM.bottom - 10); assert.equal(Math.abs(Math.round(below.turn)), 180);
  assert.equal(Math.round(up.y - MARK), ROOM.top + 10); assert.equal(Math.round(Math.abs(up.turn)), 0);
});

test("one that goes aside waits at the nearer side at its own height, although its place is in sight", () => {
  const [left, right] = spread([{ ...sign(180, 300), aside: true }, { ...sign(210, 400), aside: true }], ROOM, []);
  assert.deepEqual([left.small, left.x - MARK / 2, left.y - MARK / 2], [true, ROOM.left + 10, 300]);
  assert.deepEqual([right.small, right.x + MARK / 2, right.y - MARK / 2], [true, ROOM.right - 10, 400]);
});

test("a sign says all that it can where that hides nothing, and keeps to it until something is in the way", () => {
  const one = { ...sign(195, 300), long: 260 }, beside = { ...sign(195, 380) };
  assert.equal(spread([one], ROOM, [])[0].long, true);
  const both = spread([one, beside], ROOM, []); assert.deepEqual(both.map((p) => Boolean(p.long)), [true, false]);
  apart([{ left: both[0].x - 130, right: both[0].x + 130, top: both[0].y - MARK, bottom: both[0].y }, boxes([beside], [both[1]])[0]]);
  // 280 pixels are enough to stay, but not to begin.
  const wall = [{ left: 288, right: 390, top: 0, bottom: 708 }]; assert.deepEqual([false, true].map((grown) => Boolean(spread([{ ...one, x: 150, grown }], ROOM, wall)[0].long)), [false, true]);
  assert.equal(spread([{ ...one, x: 5000 }], ROOM, [])[0].long, undefined, "at the edge there is only its icon");
});

test("without any room there is no sign", () => {
  assert.deepEqual(spread([sign(200, 300)], ROOM, [{ left: 0, right: 390, top: 0, bottom: 708 }]), [null]);
});
