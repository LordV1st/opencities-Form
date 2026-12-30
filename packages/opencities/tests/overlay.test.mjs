import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { overlayOf } from "../src/engine/overlay.ts";

const uniforms = { uFar: { value: 5000 }, uNight: { value: 0 } };
const laid = (scene = new THREE.Scene(), ground = (x) => x / 10) => overlayOf({ ground, surface: ground, scene, uniforms, scale: { value: 800 }, dense: () => 1, spot: ([lat, lon]) => [lon, -lat], still: true, wake: () => {} });
/** A square whose south-west corner is this far north and east. */
const square = (lat, lon, wide = 98) => [[lat, lon], [lat, lon + wide], [lat + wide, lon + wide], [lat + wide, lon]];
const volume = (g) => { const p = g.getAttribute("position"), [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()); let sum = 0; for (let i = 0; i < p.count; i += 3) sum += a.fromBufferAttribute(p, i).dot(b.fromBufferAttribute(p, i + 1).cross(c.fromBufferAttribute(p, i + 2))) / 6; return sum; };
const layers = (scene) => scene.children[0].children.map((whole) => whole.children);

test("a column faces out on every side, whichever way its outline runs", () => {
  for (const ring of [square(0, 0), square(0, 0).reverse()]) {
    const scene = new THREE.Scene();
    laid(scene, () => 50).show([{ ring, color: "#8c2981", much: 0.6 }]);
    const [[mesh]] = layers(scene);
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox;
    // Seen from the front, the corners of a triangle run counterclockwise, so a closed shape has all of its volume above zero.
    assert.ok(Math.abs(volume(mesh.geometry) - 98 * 98 * (max.y - min.y)) < 1, `${volume(mesh.geometry)}`);
    assert.ok(min.y < 50 && max.y > 100, "it holds the streams and the church towers");
  }
});

test("areas of one color are drawn together, and the three steps follow each other", () => {
  const scene = new THREE.Scene(), sheet = laid(scene);
  sheet.show([{ ring: square(0, 0), color: "#8c2981", much: 0.6 }, { ring: square(0, 100), color: "#fcfdbf", much: 0.6 }, { ring: square(100, 0), color: "#8c2981", much: 0.6 }, { ring: square(100, 100), color: "#fcfdbf", much: 0 }]);
  assert.equal(sheet.status().layers, 2);
  const orders = layers(scene).flat().map((m) => m.renderOrder);
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b));
  assert.equal(new Set(orders).size, orders.length);
});

test("a tap finds the area, also in the gap beside it and when nobody sees it", () => {
  const sheet = laid();
  sheet.show([{ ring: square(0, 0), color: "#8c2981", much: 0.6 }, { ring: square(0, 100), color: "#8c2981", much: 0 }]);
  assert.deepEqual(sheet.at(50, -50), [0]);
  assert.deepEqual(sheet.at(150, -50), [1]);
  assert.deepEqual(sheet.at(98.5, -50), [0]);
  assert.deepEqual(sheet.at(99.5, -50), [1]);
  assert.deepEqual(sheet.at(50, 50), []);
});

test("a tap goes through a frame to what lies in it", () => {
  const sheet = laid();
  sheet.show([{ ring: square(10, 10, 20), color: "#8c2981", much: 0.6 }, { ring: square(0, 0), color: "#ffb52e", much: 0, line: "#ffb52e", outlined: true, through: true }]);
  assert.deepEqual(sheet.at(20, -20), [0]);
  assert.deepEqual(sheet.at(60, -60), []);
  assert.ok(sheet.status().lined > 0);
});

test("the lines are drawn again after the graphics chip lost them", () => {
  const scene = new THREE.Scene(), sheet = laid(scene), corners = () => scene.children[1].children[0].geometry.getAttribute("position");
  sheet.show([{ ring: square(0, 0), color: "#8c2981", much: 0.3, line: "#8c2981" }]);
  // The page lets go of its own copy once the chip has one.
  corners().onUploadCallback();
  assert.ok(!corners().array);
  sheet.again();
  assert.ok(corners().array.length);
});

test("a frame stands around the chosen area until it is let go or the areas are gone", () => {
  const scene = new THREE.Scene(), sheet = laid(scene), list = [{ ring: square(0, 0), color: "#8c2981", much: 0.6 }];
  sheet.show(list);
  sheet.choose(0);
  assert.equal(sheet.status().layers, 2);
  const frame = layers(scene)[1][0].geometry;
  frame.computeBoundingBox();
  assert.ok(volume(frame) > 0);
  assert.ok(frame.boundingBox.max.y < 98 / 10 + 2, "houses stand on the frame");
  sheet.show(list.map((a) => ({ ...a, much: 0.3 })));
  assert.equal(sheet.chosen, 0);
  sheet.choose(null);
  assert.equal(sheet.status().layers, 1);
  sheet.choose(0);
  sheet.show(null);
  sheet.step(0);
  assert.equal(sheet.chosen, null);
  assert.equal(scene.children[0].visible, false);
  sheet.dispose();
  assert.equal(scene.children.length, 0);
});

/** An L, 98 meters long on its two outer sides. */
const bent = [[0, 0], [0, 98], [40, 98], [40, 40], [98, 40], [98, 0]];

test("an area may bend inward, whichever way its outline runs", () => {
  for (const ring of [bent, [...bent].reverse()]) {
    const scene = new THREE.Scene(), sheet = laid(scene, () => 50);
    sheet.show([{ ring, color: "#1f5fbf", much: 0.3 }]);
    const g = layers(scene)[0][0].geometry, p = g.getAttribute("position");
    g.computeBoundingBox();
    const high = g.boundingBox.max.y - g.boundingBox.min.y;
    assert.ok(Math.abs(volume(g) - (98 * 40 + 58 * 40) * high) < 1);
    // The stencil counts how often the lid covers a spot, and takes away what faces the other way.
    const covered = (x, z) => { let sum = 0; for (let i = 0; i < p.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k)); if (Math.min(a.y, b.y, c.y) < g.boundingBox.max.y) continue; const turn = (u, v) => Math.sign((v.x - u.x) * (z - u.z) - (v.z - u.z) * (x - u.x)), [r, s, t] = [turn(a, b), turn(b, c), turn(c, a)]; if (r === s && s === t) sum -= r; } return sum; };
    assert.deepEqual([[20, -81], [81, -19], [21, -18], [70, -72]].map(([x, z]) => covered(x, z)), [1, 1, 1, 0]);
    assert.deepEqual([sheet.at(20, -80), sheet.at(70, -70)], [[0], []]);
  }
});

test("areas with a line lie over each other, and choosing one marks all of its parts", () => {
  const scene = new THREE.Scene(), sheet = laid(scene), look = { color: "#1f5fbf", much: 0.3, line: "#123f8c" };
  sheet.show([{ ring: square(0, 0), ...look }, { ring: square(20, 20, 30), ...look, of: 7 }, { ring: square(300, 0), ...look, of: 7 }, { ring: square(0, 0), ...look, much: 0 }]);
  assert.deepEqual(sheet.at(30, -30), [0, 1, 3]);
  assert.equal(sheet.status().layers, 1);
  const mesh = scene.children[1].children[0], routes = mesh.geometry.getAttribute("aRoute").array;
  assert.deepEqual([...new Set(routes)], [0, 7], "nobody sees the last one, so it has no line");
  // Each line comes back to where it began.
  const at = mesh.geometry.getAttribute("position"), last = routes.indexOf(7) - 1;
  assert.deepEqual([at.getX(last), at.getZ(last)], [at.getX(0), at.getZ(0)]);
  sheet.choose(2);
  assert.equal(mesh.material.uniforms.uChosen.value, 7);
  assert.equal(sheet.status().layers, 1, "a line needs no frame");
  const lined = sheet.status().lined;
  sheet.choose(3);
  assert.ok(sheet.status().lined > lined, "the one that nobody sees shows its line while it is chosen");
  sheet.choose(null);
  assert.equal(sheet.status().lined, lined);
  assert.equal(mesh.material.uniforms.uChosen.value, -1);
  sheet.dispose();
  assert.equal(scene.children.length, 0);
});

test("light rises from the outline and a dot stands over what is small, until the areas are gone", () => {
  const scene = new THREE.Scene(), sheet = overlayOf({ ground: () => 50, surface: () => 50, scene, uniforms, scale: { value: 800 }, dense: () => 1, spot: ([lat, lon]) => [lon, -lat], still: false, wake: () => {} });
  const list = [{ ring: square(0, 0, 20), color: "#ff5a1f", much: 0.4, line: "#c23a00", glow: 30, dot: 12, of: 4 }, { ring: square(0, 900, 20), color: "#5f7386", much: 0.4, line: "#3f5060" }, { ring: square(0, 300, 400), color: "#ff5a1f", much: 0.4, line: "#c23a00", dot: 12 }];
  sheet.show(list);
  assert.equal(sheet.status().dots, 2);
  assert.ok(sheet.status().glow.corners >= 10, "two corners at each point of the outline");
  sheet.step(0.05, 0);
  const risen = sheet.status().glow.risen;
  assert.ok(risen > 0 && risen < 0.1);
  for (let i = 0; i < 100; i++) sheet.step(0.05, 0.05);
  assert.equal(sheet.status().glow.risen, 1);
  // From above and south, 1,000 meters away: the small one shows its dot, and the large one doesn't need its own yet.
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 1e4), over = (x) => { camera.position.set(x, 1080, 0); camera.lookAt(x, 0, -10); camera.updateMatrixWorld(); return sheet.under(500, 500, camera, 1000, 1000)?.area ?? null; };
  assert.equal(over(10), 0);
  assert.equal(over(500), null);
  sheet.choose(0);
  assert.equal(sheet.chosen, 0);
  const golden = () => { const { array } = scene.children.at(-1).geometry.getAttribute("aDot"); return [array[1], array[5]]; };
  assert.deepEqual(golden(), [1, 0]);
  // The same areas rise again when they come back.
  sheet.show(null);
  for (let i = 0; i < 20; i++) sheet.step(0.05, 0);
  assert.equal(over(10), null);
  sheet.show(list);
  assert.equal(sheet.status().glow.risen, 0);
  sheet.dispose();
  assert.equal(scene.children.length, 0);
});

test("a column stands on the ground, a tap meets the nearest one, and the chosen one gets no frame", () => {
  const scene = new THREE.Scene(), sheet = overlayOf({ ground: (x) => x / 10, surface: () => 0, scene, uniforms, scale: { value: 800 }, dense: () => 1, spot: ([lat, lon]) => [lon, -lat], still: false, wake: () => {} });
  const list = [{ ring: square(0, 0), color: "#ae1a74", much: 0, tall: 100 }, { ring: square(100, 0).reverse(), color: "#fbd5e0", much: 0, tall: 20 }, { ring: square(200, 0), color: "#fbd5e0", much: 0.5 }];
  sheet.show(list);
  assert.equal(sheet.status().bars.many, 2);
  // Risen, every wall and the lid face out: a ray from the middle of the column meets the back of each triangle.
  const g = scene.children.flatMap((c) => c.children).find((m) => m.geometry?.getAttribute("aEdge")).geometry, at = g.getAttribute("position"), edge = g.getAttribute("aEdge"), corner = (i) => new THREE.Vector3(at.getX(i), at.getY(i) + edge.getW(i), at.getZ(i)), middles = [[49, -49, 50], [49, -149, 10]], { index } = g;
  const half = index.count / 2;
  for (let k = 0; k < index.count; k += 3) {
    const [a, b, c] = [0, 1, 2].map((n) => corner(index.getX(k + n))), [x, z, y] = middles[k < half ? 0 : 1], out = b.clone().sub(a).cross(c.clone().sub(a));
    assert.ok(out.dot(a.clone().sub(new THREE.Vector3(x, y, z))) > 0, `triangle ${k / 3}`);
  }
  // The lid follows the slope of the land.
  const tops = [...Array(at.count).keys()].filter((i) => edge.getW(i) > 0 && at.getZ(i) > -100).map(corner);
  for (const { x, y } of tops) assert.ok(Math.abs(y - x / 10 - 100) < 0.01, `${y} at ${x}`);
  const ray = (from, to) => new THREE.Ray(new THREE.Vector3(...from), new THREE.Vector3(...to).sub(new THREE.Vector3(...from)).normalize());
  const tapped = (from, to, spot) => sheet.tapped(0, 0, null, 1, 1, ray(from, to), () => spot);
  assert.deepEqual(tapped([49, 60, 500], [49, 50, -49], { x: 49, z: -249, far: 749 }), [0], "the one in front hides the lower one, and the ground behind both");
  assert.deepEqual(tapped([49, 60, 500], [49, 50, -49], { x: 49, z: 200, far: 300 }), [], "a house stands in front of it");
  assert.deepEqual(tapped([49, 400, -900], [49, 20, -149], null), [1], "toward the sky behind it");
  assert.deepEqual(tapped([49, 400, -249], [49, 0, -249], { x: 49, z: -249, far: 400 }), [2], "that one has no column, so its ground counts");
  assert.deepEqual(tapped([49, 60, -49], [49, 5, -149], { x: 49, z: -149, far: 114 }), [1], "whoever is inside a column looks out of it");
  const columns = scene.children.find((c) => c.children.some((m) => m.geometry?.getAttribute("aEdge")));
  sheet.without(() => assert.ok(!columns.visible));
  assert.ok(columns.visible);
  sheet.choose(0);
  assert.equal(sheet.status().layers, 1, "only the color of the one without a column");
  sheet.step(0.1, 0);
  const { risen } = sheet.status().bars;
  assert.ok(risen > 0 && risen < 0.2);
  for (let i = 0; i < 40; i++) sheet.step(0.1, 0);
  assert.equal(sheet.status().bars.risen, 1);
  sheet.show(null);
  assert.deepEqual(tapped([49, 60, 500], [49, 50, -49], null), []);
  sheet.dispose();
  assert.equal(scene.children.length, 0);
});

test("a tap on something small that an area holds, or on its light, counts for the area", () => {
  const sheet = laid(), look = (from, at) => new THREE.Ray(new THREE.Vector3(...from), new THREE.Vector3(...at).sub(new THREE.Vector3(...from)).normalize());
  sheet.show([{ ring: square(-200, -200, 400), color: "#f5a623", much: 0.4 }, { ring: square(0, 0, 8), color: "#0fb8b2", much: 0.6, line: "#00706e", glow: 20, holds: true }]);
  // From the side, the ray meets the ground only far behind the cross.
  assert.deepEqual(sheet.held(look([4, 2, 26], [4, 2, -4]), 0).all, [1, 0]);
  assert.equal(sheet.held(look([40, 2, 26], [40, 2, -4]), 0), null);
  // The light has given way to whoever is close, so nobody taps it there.
  assert.equal(sheet.held(look([4, 15, 26], [4, 15, -4]), 0), null);
  assert.deepEqual(sheet.held(look([4, 15, 296], [4, 15, -4]), 0).all, [1, 0]);
});

test("only marks that yield give way up close", () => {
  const signs = (yields) => {
    const scene = new THREE.Scene();
    laid(scene).show([{ ring: square(0, 0, 8), color: "#0fb8b2", much: 0.6, line: "#00706e", glow: 20, yields }]);
    const [, lines, light] = scene.children;
    return [...[lines, light].map((g) => Math.sign(g.children[0].geometry.getAttribute("aPlace").getZ(0))), layers(scene)[0][2].material.uniforms.uYields.value];
  };
  assert.deepEqual(signs(true), [-1, -1, 1]);
  assert.deepEqual(signs(false), [1, 1, 0]);
});

test("a wide area gives way to whoever comes close to any spot of it, and not only to its middle", () => {
  const scene = new THREE.Scene();
  // The ground rises by 100 m from its west to its east.
  laid(scene).show([{ ring: square(0, 0, 1000), color: "#ffc04d", much: 0.5, yields: true }, { ring: square(0, 1000, 1000), color: "#ffc04d", much: 0.5, yields: true }]);
  const [[mesh]] = layers(scene), box = (name, i) => new THREE.Vector3().fromBufferAttribute(mesh.geometry.getAttribute(name), i);
  // The stencil counts whole columns, so all corners of one have to give way together.
  const boxes = Array.from({ length: mesh.geometry.getAttribute("position").count }, (_, i) => new THREE.Box3(box("aLeast", i), box("aMost", i))), each = [...new Set(boxes.map((b) => JSON.stringify(b)))];
  assert.equal(each.length, 2);
  const [west, east] = [boxes[0], boxes.at(-1)], away = (b, ...at) => Math.round(b.distanceToPoint(new THREE.Vector3(...at)));
  assert.deepEqual([away(west, 990, 101, -10), away(west, 10, 2, -990), away(west, 500, 200, -500)], [1, 0, 100]);
  assert.deepEqual([away(east, 990, 101, -10), away(east, 10, 101, -990)], [10, 990]);
  assert.match(mesh.material.vertexShader, /clamp\(cameraPosition, aLeast\.xyz, aMost\)/);
});
