import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const engine = new URL("../src/engine/", import.meta.url), files = readdirSync(engine, { recursive: true }).filter((f) => f.endsWith(".ts")).map((f) => [f, readFileSync(new URL(f, engine), "utf8")]);
/** What stands between a bracket that has just opened and the one that closes it. */
const inside = (text, from) => { let i = from, deep = 1; while (deep) { const c = text[i++]; if ("([{".includes(c)) deep++; else if (")]}".includes(c)) deep--; } return text.slice(from, i - 1); };

test("what lies on the ground without a depth of its own stays off the houses", () => {
  const loose = files.flatMap(([f, text]) => [...text.matchAll(/new THREE\.\w+Material\(/g)].map((m) => [f, inside(text, m.index + m[0].length)]))
    .filter(([, paint]) => /depthWrite: (?!true)/.test(paint) && !/transparent: true|depthTest: false|BESIDE_HOUSES/.test(paint)).map(([f, paint]) => `${f} ${/vertexShader: (\w+)/.exec(paint)?.[1]}`);
  // These need none: the sky and the ground of a flat map come before the houses there, and water keeps its distance.
  assert.deepEqual(loose.sort(), ["build.ts flatVertex", "build.ts skyVertex", "water.ts holeVertex", "world.ts flatVertex", "world.ts skyVertex"], "Houses are drawn before the ground. Spread BESIDE_HOUSES from turns.ts into the material, or add it here if it needs none.");
  assert.deepEqual(files.filter(([f, text]) => f !== "turns.ts" && text.includes("LATE_BESIDE_HOUSES")).map(([f]) => f), ["counted.ts"], "LATE_BESIDE_HOUSES is only for what has a renderOrder after NEW_LAND.usual. Anything earlier would cover the new ground of a draft.");
});
test("whoever draws houses early leaves their mark", () => {
  assert.deepEqual(files.filter(([f, text]) => f !== "turns.ts" && /renderOrder[^;]*(turnOf|HOUSES)/.test(text) && !text.includes("HOUSE_MARK")).map(([f]) => f), []);
});
test("the shadows of the sun are read in one way", () => {
  assert.deepEqual(files.filter(([, text]) => /new (THREE\.)?DepthTexture\(/.test(text)).map(([f]) => f).sort(), ["aside.ts", "closer.ts"], "use sunPicture from aside.ts");
  assert.deepEqual(files.filter(([, text]) => /sampler2D u(Sun|Wide|Own)Map/.test(text)).map(([f]) => f), [], "they are sampler2DShadow, and sunOn in shaders.ts reads them");
});
