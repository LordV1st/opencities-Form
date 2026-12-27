// The shapes of trees up close: branches and cards for leaves, grown with EZ-Tree by Daniel Greenheck (MIT,
// https://github.com/dgreenheck/ez-tree) and thinned until a phone can draw hundreds. From farther away the viewer draws
// pictures that it takes of these same shapes, so there is nothing else to make. See engine/trees.ts.
//   npm install --no-save @dgreenheck/ez-tree@1.1.0
//   node site/scripts/art/trees.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as THREE from "three";

// EZ-Tree asks for its own pictures when it starts. Only its shapes are needed here.
globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(_) {} }) };
const { Tree } = await import("@dgreenheck/ez-tree");
const root = join(dirname(fileURLToPath(import.meta.url)), "../../.."), assets = join(dirname(createRequire(import.meta.url).resolve("@dgreenheck/ez-tree")), "..");

const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Each shape: the preset it grows from, what is changed, how wide its crown is for a height of 1, how many cards of leaves stay and how much larger they get, and the leaves it wears. */
const SHAPES = [
  { name: "oak", preset: "Oak Large", seed: 11, wide: 0.42, cards: 700, size: 0.118, leaf: 0 },
  { name: "lime", preset: "Ash Large", seed: 5, wide: 0.36, cards: 700, size: 0.112, leaf: 1 },
  { name: "ash", preset: "Ash Medium", seed: 21, wide: 0.35, cards: 640, size: 0.112, leaf: 1 },
  { name: "young", preset: "Aspen Medium", seed: 8, wide: 0.33, cards: 420, size: 0.14, leaf: 0 },
  { name: "spruce", preset: "Pine Medium", seed: 4, wide: 0.19, cards: 640, size: 0.11, leaf: 2 },
  { name: "pine", preset: "Pine Large", seed: 9, wide: 0.24, cards: 560, size: 0.12, leaf: 2 },
];

const TAU = Math.PI * 2, clamp = (v, low, high) => Math.min(high, Math.max(low, v)), at = (list, share) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * share)];
const small = (v) => clamp(Math.round(v * 127), -127, 127), exact = (v) => clamp(Math.round(v * 25000), -32767, 32767);

/** Splits spots into bunches that lie together, so light can fall on each bunch of leaves as on a small cloud. */
function bunches(spots, count, next) {
  let middles = Array.from({ length: count }, () => spots[Math.floor(next() * spots.length)].clone()), own = [];
  for (let round = 0; round < 12; round++) {
    own = spots.map((p) => middles.reduce((best, m, i) => (m.distanceToSquared(p) < middles[best].distanceToSquared(p) ? i : best), 0));
    middles = middles.map((m, i) => { const mine = spots.filter((_, k) => own[k] === i); return mine.length ? mine.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(mine.length) : m; });
  }
  return own.map((i) => middles[i]);
}

const files = [], list = [];
for (const { name, preset, seed, wide, cards, size, leaf } of SHAPES) {
  const tree = new Tree(), next = random(seed * 7919), grown = [];
  // Which corners belong to which branch, and how far from the trunk that branch is.
  const grow = tree.generateBranch.bind(tree);
  tree.generateBranch = (branch) => { const from = tree.branches.indices.length; grow(branch); grown.push({ level: branch.level, radius: branch.radius, from, to: tree.branches.indices.length }); };
  const { loadFromJson } = tree;
  tree.loadFromJson = (json) => {
    json.seed = seed * 1001;
    // Thin twigs are hardly seen behind the leaves, so branches have few sides.
    json.branch.segments = { 0: 6, 1: 4, 2: 3, 3: 3 };
    json.branch.sections = { 0: 5, 1: 3, 2: 2, 3: 1 };
    if (json.type === "evergreen") Object.assign(json.branch, { segments: { 0: 6, 1: 3 }, sections: { 0: 8, 1: 2 } });
    loadFromJson.call(tree, json);
  };
  tree.loadPreset(preset);

  const v = (from, i) => new THREE.Vector3(from[i * 3], from[i * 3 + 1], from[i * 3 + 2]), raw = [];
  for (let i = 0; i < tree.leaves.verts.length / 3; i += 4) { const [a, b, c] = [v(tree.leaves.verts, i), v(tree.leaves.verts, i + 1), v(tree.leaves.verts, i + 2)]; raw.push({ foot: b.clone().add(c).divideScalar(2), side: c.sub(b), up: a.sub(b) }); }
  const middles = raw.map(({ foot, up }) => foot.clone().addScaledVector(up, 0.5)), tall = at(middles.map((p) => p.y), 0.997) + raw[0].up.length() * 0.3;
  const away = at(middles.map((p) => Math.hypot(p.x, p.z)), 0.94), fit = new THREE.Vector3(wide / away, 1 / tall, wide / away);
  middles.forEach((p) => p.multiply(fit));

  // The crown's surface, as how far leaves reach in each direction, tells which leaves the light finds first.
  const heart = new THREE.Vector3(0, middles.reduce((n, p) => n + p.y, 0) / middles.length, 0), reach = new Map();
  const toward = (p) => { const d = p.clone().sub(heart); return `${Math.round((Math.atan2(d.z, d.x) / TAU) * 10)},${Math.round((Math.atan2(d.y, Math.hypot(d.x, d.z)) / Math.PI) * 7)}`; };
  middles.forEach((p) => { const k = toward(p); reach.set(k, Math.max(reach.get(k) ?? 0, p.distanceTo(heart))); });
  const out = middles.map((p) => p.distanceTo(heart) / Math.max(reach.get(toward(p)), 0.12)), clouds = bunches(middles, 11, next);

  // The outer leaves hide the inner ones, so more of them stay. The order decides which go first with distance.
  const kept = raw.map((_, i) => ({ i, rank: next() ** (1 / (0.12 + out[i] ** 2)) })).sort((a, b) => b.rank - a.rank).slice(0, cards).map(({ i }) => i), rows = Buffer.alloc(kept.length * 16);
  kept.forEach((i, k) => {
    const n = middles[i].clone().sub(heart).normalize().multiplyScalar(0.55).add(middles[i].clone().sub(clouds[i]).normalize().multiplyScalar(0.6)).add(new THREE.Vector3(0, 0.15, 0)).normalize();
    const own = size * (0.8 + 0.45 * next()), side = raw[i].side.clone().normalize(), up = raw[i].up.clone().normalize();
    // Real leaves turn toward the light. Two cards in three face outward, a little askew, so a crown is full from every side.
    if (leaf < 2 && next() < 0.66) {
      const face = n.clone().add(new THREE.Vector3(next() - 0.5, next() - 0.5, next() - 0.5).multiplyScalar(0.9)).normalize();
      up.addScaledVector(face, -up.dot(face)).normalize(); side.crossVectors(up, face);
    }
    side.multiplyScalar(own); up.multiplyScalar(own);
    const foot = middles[i].clone().addScaledVector(up, -0.5);
    // Light comes from above, so the underside and the inside are darker.
    const open = clamp(0.28 + 0.62 * clamp((out[i] - 0.35) / 0.6, 0, 1) + 0.16 * n.y, 0.12, 1);
    [foot.x, foot.y, foot.z].forEach((x, j) => rows.writeInt16LE(exact(x), k * 16 + j * 2));
    // Cards are never wider than a quarter of the tree, so their sides are kept as quarters.
    [side, up].forEach((d, j) => [d.x, d.y, d.z].forEach((x, m) => rows.writeInt8(small(x * 4), k * 16 + 6 + j * 3 + m)));
    [n.x, n.y, n.z].forEach((x, j) => rows.writeInt8(small(x), k * 16 + 12 + j));
    rows.writeUInt8(Math.round(open * 255), k * 16 + 15);
  });

  // Branches that can be seen, each corner once.
  const trunk = tree.options.branch.radius[0], index = [], corners = new Map(), wood = [];
  for (const { level, radius, from, to } of grown) if (level === 0 || (level === 1 && radius > trunk * 0.08 && tree.options.type !== "evergreen")) for (let i = from; i < to; i++) {
    const own = tree.branches.indices[i];
    if (!corners.has(own)) { corners.set(own, corners.size); const p = v(tree.branches.verts, own).multiply(fit), n = v(tree.branches.normals, own); wood.push([p, n]); }
    index.push(corners.get(own));
  }
  const bark = Buffer.alloc(wood.length * 9 + index.length * 2);
  wood.forEach(([p, n], i) => { [p.x, p.y, p.z].forEach((x, j) => bark.writeInt16LE(exact(x), i * 9 + j * 2)); [n.x, n.y, n.z].forEach((x, j) => bark.writeInt8(small(x), i * 9 + 6 + j)); });
  index.forEach((n, i) => bark.writeUInt16LE(n, wood.length * 9 + i * 2));
  files.push(rows, bark);
  list.push({ name, leaf, wide, cards: kept.length, corners: wood.length, index: index.length });
  console.log(`${name}: ${kept.length * 2} triangles of leaves, ${index.length / 3} of wood, ${((rows.length + bark.length) / 1024).toFixed(1)} KB`);
}

// One sheet with three bunches of leaves: lobed like an oak's, plain like a lime's, and needles. They are drawn here, because nobody
// knows where the leaf pictures inside EZ-Tree come from (https://github.com/dgreenheck/ez-tree/issues/30). Red holds how bright a leaf is.
const SIDE = 256, CONTRAST = 1.2, sheet = [], num = (v) => v.toFixed(1), gray = (v) => { const g = Math.round(clamp(v, 0, 255)); return `rgb(${g},${g},${g})`; };
/** Half a leaf's width along its length, from its foot to its tip. */
const HALVES = [(t) => 0.31 * Math.sin(Math.PI * t ** 0.75) ** 0.8 * (0.82 + 0.26 * Math.sin(t * 17 - 1)), (t) => 0.33 * Math.sin(Math.PI * t ** 0.62)];
/** One leaf, folded a little along its middle, so one half is darker. */
const leaf = (kind, x, y, turn, long, light) => {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => `${num(x + (u * c + v * s) * long)} ${num(y + (u * s - v * c) * long)}`, steps = Array.from({ length: 25 }, (_, i) => i / 24);
  const half = (sign) => `M${at(0, 0)}L${steps.map((t) => at(sign * HALVES[kind](t), t)).join("L")}L${at(0, 1)}Z`;
  return `<path d="${half(1)}" fill="${gray(light * 1.12)}"/><path d="${half(-1)}" fill="${gray(light * 0.86)}"/><path d="M${at(0, -0.12)}L${at(0, 0.92)}" stroke="${gray(light * 1.3)}" stroke-width="1.6"/>`;
};
for (const [k, twigs, sprays] of [[0, 32, 7], [1, 34, 9], [2, 34, 26]]) {
  const next = random(k * 31 + 5), big = SIDE * 2, drawn = [];
  // Twigs start near the middle and point outward. The lower ones are drawn first and lie in the shade of the others.
  for (let i = 0; i < twigs; i++) {
    const turn = (i * 0.618 + next() * 0.06) * TAU, long = big * (0.2 + 0.1 * next()), bend = (next() - 0.5) * 1.1, light = 84 + (i / twigs) * 70, foot = big * 0.15 * (i % 3), spot = (t) => [big / 2 + Math.sin(turn) * foot + Math.sin(turn + bend * t) * long * t, big / 2 - Math.cos(turn) * foot - Math.cos(turn + bend * t) * long * t].map((v) => clamp(v, big * 0.07, big * 0.93));
    drawn.push(`<path d="M${Array.from({ length: 9 }, (_, n) => spot(n / 8).map(num).join(" ")).join("L")}" fill="none" stroke="${gray(light * 0.6)}" stroke-width="${k === 2 ? 5 : 3}"/>`);
    for (let n = 0; n <= sprays; n++) {
      const t = 0.12 + 0.88 * (n / sprays), [x, y] = spot(t), out = turn + bend * t * 1.6, side = n === sprays ? 0 : n % 2 ? 1 : -1, bright = light * (0.82 + 0.36 * next());
      if (k < 2) drawn.push(leaf(k, x, y, out + side * (0.75 + 0.4 * next()), big * (k ? 0.078 : 0.1) * (0.8 + 0.4 * next()), bright));
      else for (const s of [-1, 1, 0]) { const a = out + s * (0.5 + 0.35 * next()), l = big * 0.05 * (0.75 + 0.5 * next()); drawn.push(`<path d="M${num(x)} ${num(y)}l${num(Math.sin(a) * l)} ${num(-Math.cos(a) * l)}" stroke="${gray(bright)}" stroke-width="3" stroke-linecap="round"/>`); }
    }
  }
  sheet.push({ input: await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${big}" height="${big}">${drawn.join("")}</svg>`)).resize(SIDE, SIDE, { kernel: "lanczos3" }).png().toBuffer(), left: k * SIDE, top: 0 });
}
const { data } = await sharp({ create: { width: SIDE * 3, height: SIDE, channels: 4, background: "#0000" } }).composite(sheet).raw().toBuffer({ resolveWithObject: true });
for (let k = 0; k < 3; k++) {
  let sum = 0, count = 0;
  const spots = [];
  for (let y = 0; y < SIDE; y++) for (let x = k * SIDE; x < (k + 1) * SIDE; x++) { const i = (y * SIDE * 3 + x) * 4; if (data[i + 3] > 128) { sum += data[i] * 0.3 + data[i + 1] * 0.6 + data[i + 2] * 0.1; count++; } spots.push(i); }
  // The same middle brightness for all three, and what is under a gap is filled with it, so edges never turn dark.
  const mean = sum / count;
  for (const i of spots) { const light = data[i + 3] > 40 ? clamp(((data[i] * 0.3 + data[i + 1] * 0.6 + data[i + 2] * 0.1) / mean) ** CONTRAST, 0.2, 1.95) * 128 : 128; data[i] = data[i + 1] = data[i + 2] = light; }
  console.log(`leaves ${k}: ${((count / SIDE / SIDE) * 100).toFixed(0)}% covered`);
}
const picture = await sharp(data, { raw: { width: SIDE * 3, height: SIDE, channels: 4 } }).webp({ quality: 60, alphaQuality: 70, effort: 6 }).toBuffer();
if (process.env.LOOK) { writeFileSync(join(process.env.LOOK, "sheet.webp"), picture); await sharp(picture).flatten({ background: "#4a7a9a" }).png().toFile(join(process.env.LOOK, "sheet.png")); }

const notice = `/*! The shapes are grown with EZ-Tree, https://github.com/dgreenheck/ez-tree

${readFileSync(join(assets, "LICENSE"), "utf8").trim()}
*/`;
const text = `// Made by site/scripts/art/trees.mjs from shapes of EZ-Tree. Never edit it by hand.
${notice}
/** \`cards\` counts cards of leaves, 16 bytes each. \`corners\` and \`index\` count the wood's. */
export const SHAPES = ${JSON.stringify(list)} as const;
export const LEAVES = "data:image/webp;base64,${picture.toString("base64")}";
export const BYTES = "${Buffer.concat(files).toString("base64")}";
`;
writeFileSync(join(root, "packages/opencities/src/engine/tree-shapes.ts"), text);
console.log(`${(text.length / 1024).toFixed(0)} KB in all, ${(picture.length / 1024).toFixed(0)} KB of it the picture of leaves`);
