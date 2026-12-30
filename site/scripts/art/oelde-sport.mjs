// Plans a training session on the pitch of the Letter Sportpark and writes places/de/oelde/sports.json: who plays where and when, and where the balls are.
//   node site/scripts/art/oelde-sport.mjs
// Everybody there is made up. The movements come from people/sports.py.
import { readFileSync, writeFileSync } from "node:fs";
import { bodyOf } from "../../../packages/opencities/src/engine/people-pose.ts";
import { FIGURES } from "../../../packages/opencities/src/engine/people/athletes.ts";
import * as sports from "../../../packages/opencities/src/engine/people/sports.ts";
import { wayThrough } from "../../../packages/opencities/src/engine/bus-times.ts";
import { athleteAt, keysAt, laid, legsOf, movesOf, secondsFor } from "../../../packages/opencities/src/engine/sports-plan.ts";
import { PITCH, SPORTPARK } from "./oelde-sportpark-lette.mjs";

const { atan2, cos, hypot, max, min, PI, round, sin } = Math, RAD = PI / 180;
const BALLS = JSON.parse(readFileSync(new URL("people/sports-balls.json", import.meta.url), "utf8")), MOVES = movesOf(sports), RATE = BALLS.rate;
/** Meters on the pitch: x across it and y along it, toward the goal in the northeast. */
const [ZERO, NORTH] = [[0, 0], [0, 50]].map(SPORTPARK.earth), FACING = (atan2((NORTH[1] - ZERO[1]) * cos(ZERO[0] * RAD), NORTH[0] - ZERO[0]) / RAD + 360) % 360, { left: LEFT, right: RIGHT, middle: MIDDLE, goal: GOAL } = PITCH;
/** With the place at 0, the scene's x and z are the pitch's when it faces north. */
const LAID = laid({ facing: 0 }, [0, 0]);
const short = (v, n = 2) => round(v * 10 ** n) / 10 ** n, spot = ([x, y]) => [short(x), short(y)];

const GREEN = "#1f7a4d", ORANGE = "#d9662b", BLACK = "#26292e", GRAY = "#8f969b", YELLOW = "#d8c23a", NAVY = "#2b3447", WHITE = "#e4e4df";
const figureOf = (who) => FIGURES.find((f) => f.name === who);
/** Someone in a shirt with socks of its color. Whoever looks like someone else on the pitch has the second color of their hair and another size. */
const person = (who, top, legs, seed, { look = 0, size = 1 } = {}) => ({ who, size, seed, top, legs, hair: figureOf(who).hairs[look] });
const PEOPLE = {
  juggler: person("lea", ORANGE, BLACK, 0.2), kid: person("nele", GREEN, WHITE, 0.6),
  passers: [person("yuna", GREEN, WHITE, 0.4), person("emre", GREEN, WHITE, 0.8)],
  shooters: [person("ben", GREEN, WHITE, 0.1), person("sami", ORANGE, BLACK, 0.55)],
  keeper: person("ole", YELLOW, BLACK, 0.3), coach: person("udo", NAVY, NAVY, 0.7),
  runners: [person("lea", GRAY, BLACK, 0.15, { look: 1, size: 0.98 }), person("ben", ORANGE, BLACK, 0.45, { look: 1, size: 0.97 }), person("yuna", ORANGE, BLACK, 0.65, { look: 1, size: 1.02 }), person("emre", GRAY, BLACK, 0.9, { look: 1, size: 1.03 })],
};
const selfOf = ({ who, size, seed }) => ({ body: bodyOf(figureOf(who)), size, seed });
/** Length of someone's legs on the map. */
const legs = (p) => legsOf(selfOf(p).body) * p.size;
/** A spot that is so far to the left of and ahead of someone who stands at `at`, in lengths of their legs or in meters. */
const beside = ([x, y, facing], [left, ahead], k = 1) => { const c = cos(facing * RAD), s = sin(facing * RAD); return [x + (ahead * s - left * c) * k, y + (ahead * c + left * s) * k]; };
/** Where the ball of a movement is, `t` seconds into it, in lengths of a leg from where the movement starts. */
const ballIn = (move, t) => { const list = BALLS[move], [i, next, share] = keysAt(sports.MOVES[move], list.length, t); return list[i].map((v, j) => v + (list[next][j] - v) * share); };
/** Where the ball is that someone has at their feet, `t` seconds into a movement at `at`. */
const ballAt = (move, t, at, p) => { const [left, high, ahead] = ballIn(move, t), k = legs(p); return [...beside(at, [left, ahead], k), max(0, high * k)]; };
/** Where someone's hips are at a moment of a movement, seen from where it starts, in meters. */
const hipsAt = (move, t, p) => MOVES.at(move, t, legs(p)).hips;
/** A soft line through some spots, about 0.6 m from one of its spots to the next. */
function curve(spots) {
  const out = [];
  for (let i = 0; i + 1 < spots.length; i++) {
    const [a, b, c, d] = [spots[max(0, i - 1)], spots[i], spots[i + 1], spots[min(spots.length - 1, i + 2)]], n = max(1, round(hypot(c[0] - b[0], c[1] - b[1]) / 0.6));
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  }
  return [...out, spots.at(-1)].map(spot);
}
/** Seconds that someone takes for a way with a movement that repeats, starting and stopping softly. */
const takes = (way, move, p) => secondsFor(wayThrough(way).long, sports.MOVES[move], legs(p));
/** The moments of a ball without those that lie on a straight line between their neighbors, give or take 6 mm. */
function plain(list) {
  const out = [list[0]];
  for (let i = 0; i + 1 < list.length;) {
    let j = i + 1;
    while (j + 1 < list.length && list.slice(i + 1, j + 1).every((m) => { const [a, b] = [list[i], list[j + 1]], k = (m[0] - a[0]) / (b[0] - a[0]); return hypot(...[1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k - m[n])) < 0.006; })) j++;
    out.push(list[(i = j)]);
  }
  return out.map(([t, x, y, high]) => [short(t, 4), short(x), short(y), short(max(0, high))]);
}
const moments = (from, to, of, rate = RATE) => { const n = max(1, round((to - from) * rate)); return Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n; return [t, ...of(t)]; }); };
/** A ball that flies or rolls from one spot to another. `up` is how high it flies in between, and `slows` how much of its speed it loses. */
const flies = (from, to, a, b, up = 0, slows = 0) => moments(from, to, (t) => { const k = (t - from) / (to - from), s = k * (1 + slows / 2) - (slows / 2) * k * k, [x, y, high] = a.map((v, j) => v + (b[j] - v) * (j < 2 ? s : k)); return [x, y, high + 4 * up * k * (1 - k)]; }, 15);

/** The moments of a ball over one whole session, from whichever second they start, `by` seconds later and from 0 on. */
function around(list, takes, by = 0) {
  const all = [-1, 0, 1].flatMap((n) => list.slice(n < 0 ? 0 : 1).map(([t, ...spot]) => [t + by + n * takes, ...spot])).sort((a, b) => a[0] - b[0]), next = all.findIndex(([t]) => t > 1e-6), [a, b] = [all[next - 1], all[next]], seam = a.map((v, j) => v + ((b[j] - v) * -a[0]) / (b[0] - a[0])).slice(1);
  return [[0, ...seam], ...all.filter(([t]) => t > 1e-6 && t < takes - 1e-6), [takes, ...seam]];
}

/** Someone who keeps a ball in the air at a spot. */
const juggles = (id, move, p, at, rank) => ({ id, takes: sports.MOVES[move].long, rank, people: [{ ...p, does: [{ from: 0, move, at }] }], balls: [plain(moments(0, sports.MOVES[move].long, (t) => ballAt(move, t, at, p)))] });

/** Two who pass a ball back and forth with one touch, and step back before it returns. */
function passing([a, b], from, to, takes) {
  const facing = atan2(to[0] - from[0], to[1] - from[1]) / RAD, HIT = 1.05, long = sports.MOVES.pass.long, half = takes / 2, at = [[...from, facing], [...to, facing + 180]], hits = [a, b].map((p, i) => ballAt("pass", HIT, at[i], p));
  const does = (p, at, late) => [{ from: late, move: "pass", at: [...spot(at), short(at[2])] }, { from: short(late + long), move: "walk", back: true, way: [long, 0].map((t) => spot(beside(at, hipsAt("pass", t, p)))) }];
  const roll = [flies(HIT, HIT + half, hits[0], hits[1], 0.12, 0.35), flies(HIT + half, HIT + takes, hits[1], hits[0], 0.12, 0.35)].flatMap((part, i) => part.slice(i));
  return { id: "passen", takes, rank: 0.35, people: [{ ...a, does: does(a, at[0], 0) }, { ...b, does: does(b, at[1], half) }], balls: [plain(around(roll, takes))] };
}

/** Two who shoot at the goal by turns, fetch their ball and dribble back, and the keeper, who stops each shot with the foot. */
function shooting(takes_, spots) {
  const { keeper, coach, shooters } = PEOPLE, stands = [MIDDLE, GOAL - 0.9, 180], KICK = 0.9, STOP = 0.58, FLY = 0.85, half = takes_ / 2, block = ballAt("save", STOP, stands, keeper), rest = [-9.2, 41.8, 0], begins = KICK + FLY - STOP;
  const plan = shooters.map((p, i) => {
    // The ball leaves the foot a little to one side of where the movement looks.
    const [ball, k] = [spots[i], legs(p)], [out, later] = [ballIn("shot", KICK), ballIn("shot", KICK + 0.4)], off = atan2(later[0] - out[0], later[2] - out[2]) / RAD, facing = atan2(block[0] - ball[0], block[1] - ball[1]) / RAD + off;
    const lies = ballIn("shot", 0), at = [...beside([0, 0, facing], [lies[0], lies[2]], -k).map((v, j) => v + ball[j]), facing], end = beside(at, hipsAt("shot", 9, p)), start = beside(at, hipsAt("shot", 0, p));
    const dribbles = ballIn("dribble", 0), reach = (dribbles[2] * k), fetch = curve([end, beside([...end, facing], [0, 1.6]), [(end[0] + rest[0]) / 2 - 0.6, (end[1] + rest[1]) / 2 + 1], [rest[0] + reach, rest[1] + 0.1]]);
    // Back on the free side, and the last steps toward the goal, so that the ball lies where the next shot starts.
    const stops = beside([...ball, facing], [-dribbles[0] * k, -reach]), home = curve([fetch.at(-1), [rest[0] - 0.4, rest[1] - 1.6], [rest[0] + 0.3, ball[1] + 1], [rest[0] + 3.2, ball[1] - 5.2 - i * 1.4], [ball[0] - 3.4, ball[1] - 5.4 - i * 1.6], beside([...stops, facing], [0, -2]), stops]);
    const t1 = sports.MOVES.shot.long, t2 = short(t1 + takes(fetch, "jog", p)), t3 = short(t2 + takes(home, "dribble", p)), t4 = short(t3 + 1.7);
    if (t4 > takes_) throw new Error(`shooter ${i + 1} needs ${t4} s`);
    const does = [{ from: 0, move: "shot", at: [...spot(at), short(at[2])] }, { from: t1, move: "jog", way: fetch }, { from: t2, move: "dribble", way: home }, { from: t3, move: "walk", back: true, way: [stops, start].map(spot) }, { from: t4, move: "stand", at: [...spot(start), short(facing)] }];
    const steps = LAID.steps({ does }, takes_), self = selfOf(p), led = (t) => { const { x, z, turn, into } = athleteAt(steps, takes_, t, MOVES, self); return ballAt("dribble", into, [x, -z, 180 - turn / RAD], p); };
    // In the last second it goes to where it has to lie.
    const last = led(t3 - 1e-3), dribbled = (t) => { const k = max(0, min(1, t - t3 + 1)); return led(min(t, t3 - 1e-3)).map((v, j) => v + ([...ball, 0][j] - last[j]) * k * k); };
    const kick = ballAt("shot", KICK, at, p), hits = KICK + FLY, lands = short(hits + 3.1), first = dribbled(t2 + 0.4);
    const list = [...moments(0, KICK, (t) => ballAt("shot", t, at, p)), ...flies(KICK, hits, kick, block, 0.35).slice(1), ...flies(hits, lands, block, rest, 0, 2).slice(1), [t2, ...rest], ...moments(t2 + 0.4, t3, dribbled, 24), [takes_, ...ballAt("shot", 0, at, p)]];
    if (lands > t2) throw new Error(`the ball of shooter ${i + 1} still rolls`);
    console.log(`shooter ${i + 1}: fetches until ${t2}, back at ${t3}, ready at ${t4} of ${takes_} s; the ball moves ${short(hypot(first[0] - rest[0], first[1] - rest[1]))} m to their feet, and ${short(hypot(last[0] - ball[0], last[1] - ball[1]))} m aside where the next shot starts`);
    return { does, balls: list };
  });
  // The second one does the same half a session later.
  const late = (does) => does.map((d) => ({ ...d, from: short(d.from + half) }));
  const saves = [0, half].flatMap((t) => [{ from: short(begins + t), move: "save", at: stands }, { from: short(begins + sports.MOVES.save.long + t), move: "ready", at: stands }]);
  const [by, walks] = [[11.5, 29.5], [12.8, 34.5]];
  return { id: "torschuss", takes: takes_, rank: 0.5, people: [{ ...shooters[0], does: plan[0].does }, { ...shooters[1], does: late(plan[1].does) }, { ...keeper, does: saves },
    { ...coach, does: [{ from: 0, move: "stand", at: [...by, -35] }, { from: takes_ * 0.35, move: "walk", way: [by, walks] }, { from: takes_ * 0.35 + 5, move: "stand", at: [...walks, -50] }, { from: takes_ * 0.8, move: "walk", way: [walks, by] }] }], balls: plan.map(({ balls }, i) => plain(around(balls, takes_, i * half))) };
}

/** Four who run around the pitch, two and two, behind the nets of its goals, which are 2 m deep. */
function laps() {
  const lap = (out, r) => { const [w, e, s, n] = [LEFT - 1 - out, RIGHT + 0.9 + out, -GOAL - 2.6 - out, GOAL + 2.6 + out], bend = (x, y, from) => Array.from({ length: 7 }, (_, i) => { const a = (from + i * 15) * RAD; return [x + r * cos(a), y + r * sin(a)]; }); return [[e, 0], ...bend(e - r, n - r, 0), ...bend(w + r, n - r, 90), ...bend(w + r, s + r, 180), ...bend(e - r, s + r, 270), [e, 0]].map(spot); };
  const ways = [lap(0.75, 2.9), lap(0, 2.2)], takes = short(wayThrough(ways[0]).long / 2.65);
  return { id: "runden", takes, rank: 0.12, people: PEOPLE.runners.map((p, i) => ({ ...p, does: [{ from: short(takes - [40, 39.7, 38.9, 38.4][i]), move: "jog", way: ways[i % 2] }] })) };
}

const file = {
  source: "Booca All Sports", license: "CC-BY-4.0", read: "2026-12-30",
  notes: "Everybody here is made up, and so is when they train. The movements are from Booca All Sports, and the pitch with its lines and goals is the real one.",
  places: [{ id: "sportpark-lette", name: "Training im Letter Sportpark", at: ZERO.map((v) => short(v, 7)), facing: short(FACING, 3), high: 0.04, sessions: [
    laps(), shooting(22, [[-1, 33], [4.4, 32.4]]), passing(PEOPLE.passers, [-9, -26], [5, -23], 3.8), juggles("jonglieren", "juggle", PEOPLE.juggler, [15, -12, -140], 0.25), juggles("oberschenkel", "thighs", PEOPLE.kid, [11, -16, 40], 0.6),
  ] }],
};
const to = new URL("../../../places/de/oelde/sports.json", import.meta.url), text = `${JSON.stringify(file)}\n`;
writeFileSync(to, text);
console.log(`sports.json: ${(text.length / 1024).toFixed(0)} KB`);
