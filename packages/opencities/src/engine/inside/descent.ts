import * as THREE from "three";
import { BACK, EYE, ROUND } from "../shaft-shapes.ts";
import { type Bore, kindOf, layerAt, rideAt, SCANS, SEEN, type Stop, stopAt, valueAt } from "./bore.ts";
import { LAYERS, type Rock, rockWall, SLOTS } from "./rock.ts";
import { type Host, roomOf } from "./room.ts";

type Way = Host & { bore: Bore; /** Whether someone holds the city still. Then a ride only goes to its next stop, at once. */ held: () => boolean; /** Asks for another picture, once something has loaded. */ wake: () => void; /** The light of the day above. */ sky: () => THREE.Color };

/** After how many meters the rails of the shaft repeat, how many pieces of them are drawn, and how many of those near the cabin throw shadows. */
const RAIL = 3, RAILS = 24, SHADED = 7;
/** How high the middle of a hollow is over the cabin's floor when it stands there, how deep the hollow is, and how far out what stands in it is. */
const SHELF = { high: 1.5, deep: 1.35, out: 4.2 };
/** The longest and shortest ride between two stops, in seconds, how fast the cabin goes in between, in meters a second, and how long it waits. */
const RIDE = { least: 2.8, most: 11, speed: 42, waits: 9 };
/** From how many meters away what stands at the next stop loads. */
const NEAR = 140;
/** How long something that couldn't be loaded waits for its next try, in milliseconds. */
const AGAIN = 5000;
/** The lens: the least across and along, in degrees, on the way and in front of a find. */
const LENS = { ride: [46, 62], find: [30, 36] } as const;
/** How far below the cabin's floor the shaft ends, once it is all the way down. */
const UNDER = 2.4;
const { clamp, degToRad, lerp, smoothstep } = THREE.MathUtils;
/** What has come of several files, while others may have failed. */
const loaded = <T>(all: PromiseSettledResult<T>[]) => all.flatMap((one) => (one.status === "fulfilled" ? [one.value] : []));
const linear = (c: string, to = new THREE.Color()) => to.setStyle(c, THREE.LinearSRGBColorSpace).convertSRGBToLinear();

/** The numbers of a depth on a plate, as beside the shafts of a mine. */
function plate() {
  const sheet = Object.assign(document.createElement("canvas"), { width: 320, height: 128 }), g = sheet.getContext("2d")!, map = Object.assign(new THREE.CanvasTexture(sheet), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.008), new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.1 }));
  mesh.castShadow = mesh.receiveShadow = true;
  let says = NaN;
  return {
    mesh,
    say(depth: number) {
      if (depth === says) return;
      says = depth;
      Object.assign(g, { fillStyle: "#d8d3c4", textAlign: "center", textBaseline: "middle" });
      g.fillRect(0, 0, 320, 128);
      Object.assign(g, { fillStyle: "#23262a", font: "700 76px system-ui, sans-serif" });
      g.fillText(`${depth.toLocaleString("de-DE")} m`, 160, 68, 290);
      for (const [x, y] of [[14, 14], [306, 14], [14, 114], [306, 114]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
      map.needsUpdate = true;
    },
  };
}
/** Small grains that float in the light of the lamps. */
function dust(many: number) {
  const at = new Float32Array(many * 3), sheet = Object.assign(document.createElement("canvas"), { width: 32, height: 32 }), g = sheet.getContext("2d")!, soft = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  for (let i = 0; i < many; i++) { const a = Math.random() * Math.PI * 2, r = 0.7 + Math.random() * 2.6; at.set([Math.sin(a) * r, Math.random() * 4 - 0.6, Math.cos(a) * r], i * 3); }
  for (const [t, c] of [[0, "#fff"], [0.3, "#fffa"], [1, "#fff0"]] as const) soft.addColorStop(t, c);
  g.fillStyle = soft; g.fillRect(0, 0, 32, 32);
  const material = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(sheet), size: 0.012, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  material.color.setRGB(0.5, 0.42, 0.34);
  return new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(at, 3)), material);
}

/** A ride down a borehole: people stand in the cage of a mine and look at the layers of the record, on walls of scanned rock. At some depths a scan of what lies there stands in a hollow of the wall. */
export async function descentOf({ bore, held, wake, sky, ...host }: Way) {
  const room = roomOf(host);
  try { return await furnished(room, { bore, held, wake, sky }); } catch (error) { room.dispose(); throw error; }
}
async function furnished(room: ReturnType<typeof roomOf>, { bore, held, wake, sky: daylight }: Omit<Way, keyof Host>) {
  const { scene, eye, still, small, keep } = room, u = <T>(value: T) => ({ value });
  const blank = keep(new THREE.Texture()), slots: string[] = Array(SLOTS).fill(""), many = <T>(make: () => T) => Array.from({ length: LAYERS }, make);
  const rock: Rock = {
    uDepth: u(0), uSpeed: u(0), uEnd: u(many(() => 1e6)), uTint: u(many(() => new THREE.Color())), uLook: u(many(() => new THREE.Vector3())), uScan: u(slots.map(() => new THREE.Vector4(8, 0, 1, 0))),
    uColor: u(slots.map(() => blank)), uNormal: u(slots.map(() => blank)), uMore: u(slots.map(() => blank)),
    uFall: u(new THREE.Vector4(degToRad(bore.toward), 0, 0, bore.gap)), uHollow: u([new THREE.Vector3(1e3, 1, 0), new THREE.Vector3(1e3, 1, 0)]), uRound: u(ROUND),
  };
  const wall = keep(rockWall(rock, small)), tints = bore.layers.map(([, , color]) => linear(color)), turn = bore.dips.findLastIndex(([d]) => d === bore.gap), young = bore.dips.slice(0, turn), old = bore.dips.slice(turn);
  const scanAt = (i: number) => kindOf(bore.layers[i][1]);
  scene.add(wall.group);
  scene.fog = new THREE.FogExp2(0x050505, 0.03);

  // Light. The large lamp hangs at the edge of the roof and turns with whoever looks, the small ones go around the cabin, and one shines on what stands at a stop.
  const lamp = room.lamp([1, 0.94, 0.86], 1, 40), spot = room.lamp([1, 0.95, 0.88], 0.46, 7), day = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.05), point = (color: [number, number, number], power: number, x: number, y: number, z: number) => { const l = new THREE.PointLight(0xffffff, power, 16, 2); l.color.setRGB(...color); l.position.set(x, y, z); scene.add(l); return l; };
  day.color.setRGB(0.8, 0.9, 1); day.groundColor.setRGB(0.4, 0.4, 0.42);
  for (const a of [0.785, 2.356, 3.927, 5.498]) point([1, 0.78, 0.52], 5, Math.sin(a) * 1.7, 2.55, -Math.cos(a) * 1.7);
  point([0.75, 0.86, 1], 6, 0, -1.2, 0);
  scene.add(day);
  {
    const around = new THREE.Scene(), glow = (r: number, g: number, b: number, side: THREE.Side = THREE.FrontSide) => { const m = new THREE.MeshBasicMaterial({ side }); m.color.setRGB(r, g, b); return m; }, bulb = new THREE.SphereGeometry(0.22);
    around.add(new THREE.Mesh(new THREE.SphereGeometry(5), glow(0.035, 0.032, 0.03, THREE.BackSide)));
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(bulb, glow(14, 9.5, 6)); m.position.setFromCylindricalCoords(2.2, (i * Math.PI) / 4, 1.3); around.add(m); }
    room.mirror(around, 0.8);
  }

  const cage = new THREE.Group(), shaft = new THREE.Group(), shelves = new THREE.Group(), grains = dust(small ? 160 : 420), plates = Array.from({ length: 5 }, plate);
  scene.add(cage, shaft, shelves, grains);
  // They hang beside the right rail of the front, where a glance finds them.
  for (const { mesh } of plates) { const a = degToRad(58); mesh.position.set(Math.sin(a) * (ROUND - 0.32), 0, -Math.cos(a) * (ROUND - 0.32)); mesh.rotation.y = -a; scene.add(mesh); }
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 60, 10).translate(0, 33.6, 0), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5, metalness: 0.8 }));
  // The day above, which gets smaller and smaller.
  const sky = new THREE.Mesh(new THREE.CircleGeometry(ROUND, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ fog: false }));
  // The end of the borehole, in the last rock of the record.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(ROUND + 0.6, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: blank, normalMap: blank, roughnessMap: blank, aoMap: blank }));
  floor.receiveShadow = true;
  { const at = floor.geometry.getAttribute("position"), uv = floor.geometry.getAttribute("uv"); for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 2.8, at.getZ(i) / 2.8); }
  scene.add(rope, sky, floor);
  const steel = keep(new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.9, roughness: 0.35 })), rod = keep(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 14).translate(0, -0.25, 0));

  /** The scans of rock that are wanted right now: those in sight, and then those where a ride goes. */
  let wanted: string[] = [], told = "", depth = 0, leg: { from: number; to: number; time: number; long: number } | null = null;
  /** Whether something new throws or takes shadows, and what couldn't be loaded and may be tried again from when on. */
  let fresh = true;
  const loading = new Set<string>(), later = new Map<string, number>(), waiting = (name: string) => performance.now() < (later.get(name) ?? 0);
  const fetchRock = async (kind: string) => {
    if (loading.has(kind) || slots.includes(kind) || waiting(kind)) return;
    loading.add(kind);
    const scans = loaded(await Promise.allSettled([room.picture(`rock-${kind}-color`, true), room.picture(`rock-${kind}-normal`, false), room.picture(`rock-${kind}-more`, false)])), i = slots.findIndex((s) => !wanted.includes(s));
    loading.delete(kind);
    // Without all three the rock beside it shows instead.
    if (scans.length < 3) later.set(kind, performance.now() + AGAIN);
    // The cabin may have gone on, and then the rock around it needs all the room.
    if (room.gone || i < 0 || scans.length < 3) return scans.forEach(room.forget);
    [rock.uColor, rock.uNormal, rock.uMore].forEach(({ value }, k) => { if (slots[i]) room.forget(value[i]!); value[i] = scans[k]; });
    slots[i] = kind; rock.uScan.value[i].set(...SCANS[kind]);
    fresh = true; wake();
  };
  const around = (depth: number) => { const from = layerAt(bore, Math.max(0, depth - 14)), to = layerAt(bore, depth + 18); return bore.layers.slice(from, to + 1).map((_, i) => scanAt(from + i)); };
  /** Hands the layers around the cabin to the wall. */
  const layers = (depth: number) => {
    wanted = [...new Set([scanAt(layerAt(bore, depth)), ...around(depth), ...(leg ? around(leg.to) : [])])].slice(0, SLOTS);
    for (const kind of wanted) void fetchRock(kind);
    const first = layerAt(bore, Math.max(0, depth - 16)), key = [first, ...slots].join(), has = Math.max(0, slots.findIndex(Boolean));
    if (key === told) return;
    told = key;
    for (let i = 0; i < LAYERS; i++) {
      const n = Math.min(first + i, bore.layers.length - 1), [to, , , , special = 0] = bore.layers[n], slot = slots.indexOf(scanAt(n));
      rock.uEnd.value[i] = first + i < bore.layers.length - 1 ? to : 1e6;
      rock.uTint.value[i].copy(tints[n]);
      rock.uLook.value[i].set(slot < 0 ? has : slot, special ? 0.12 : 0, special === 2 ? 1 : 0);
    }
  };

  /** What stands at the stops nearby. */
  const stands = new Map<Stop, { group: THREE.Group; ready: boolean }>();
  const furnish = (stop: Stop) => {
    const stand = { group: new THREE.Group(), ready: false };
    stands.set(stop, stand);
    void Promise.allSettled(stop.items.map(async ({ model: name, wide, turn: t = [0, 0, 0], x = 0 }) => {
      const model = await room.model(`find-${name}`), item = new THREE.Group(), box = new THREE.Box3(), size = new THREE.Vector3(), middle = new THREE.Vector3();
      model.rotation.set(...(t.map(degToRad) as [number, number, number]));
      box.setFromObject(model).getSize(size); box.getCenter(middle);
      model.scale.setScalar(wide / Math.max(size.x, size.y, size.z));
      box.setFromObject(model); box.getCenter(middle); model.position.sub(middle);
      const holder = new THREE.Mesh(rod, steel);
      holder.position.y = box.min.y - middle.y + 0.04; holder.castShadow = true;
      item.add(model, holder); item.position.set(x, 0, 0); item.userData.find = name;
      stand.group.add(item);
    })).then((made) => {
      if (loaded(made).length < made.length) { stands.delete(stop); later.set(String(stop.at), performance.now() + AGAIN); }
      if (room.gone || !stands.has(stop)) return room.drop(stand.group);
      shelves.add(stand.group); stand.ready = fresh = true; wake();
    });
  };
  /** Loads the stops in sight, the next one each way, and the one where a ride goes. A phone has no room for more. */
  const stops = (depth: number) => {
    const below = bore.finds.findIndex((s) => s.at > depth), i = below < 0 ? bore.finds.length : below, near = new Set(bore.finds.filter((s, k) => s.at === leg?.to || Math.abs(s.at - depth) < (k === i || k === i - 1 ? NEAR : SEEN)));
    for (const stop of near) if (!stands.has(stop) && !waiting(String(stop.at))) furnish(stop);
    for (const [stop, { group, ready }] of stands) if (ready && !near.has(stop)) { shelves.remove(group); room.drop(group); stands.delete(stop); }
  };

  await Promise.all([
    fetchRock(scanAt(0)),
    room.model("kit").then((m) => {
      // The bulbs are brighter than anything else, so they glow.
      m.traverse((o) => { if (o instanceof THREE.Mesh && o.material.name === "glass") { o.material.dispose(); o.material = new THREE.MeshBasicMaterial(); o.material.color.setRGB(9, 6.2, 3.6); o.castShadow = false; } });
      const at = new THREE.Matrix4(), fittings = m.getObjectByName("fittings")!, rows = Array.from({ length: RAILS }, (_, i) => i - 15), shaded = (row: number) => Math.abs(row) <= SHADED >> 1;
      fittings.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const near of [true, false]) {
          const own = rows.filter((row) => shaded(row) === near), all = new THREE.InstancedMesh(o.geometry, o.material, own.length);
          own.forEach((row, i) => all.setMatrixAt(i, at.makeTranslation(0, row * RAIL, 0).multiply(o.matrixWorld)));
          all.castShadow = near; all.receiveShadow = true; all.frustumCulled = false;
          shaft.add(all);
        }
      });
      fittings.removeFromParent();
      cage.add(m);
    }),
  ]);

  let goal = 0, speed = 0, focus = 0, shone = "", at: Stop | null = null, line: number[] | null = null, waits = 0, time = 0;
  /** Ends a ride where the cabin is. */
  const halt = () => { line = leg = null; waits = 0; };
  const set = (next: number) => { speed = 0; depth = goal = clamp(next, 0, bore.deep); };
  const next = () => {
    const to = line?.shift();
    if (to === undefined) { line = null; return; }
    if (still || held()) { set(to); line = null; return; }
    leg = { from: depth, to, time: 0, long: clamp(Math.abs(to - depth) / RIDE.speed, RIDE.least, RIDE.most) };
  };

  /** Puts everything where it is at this depth. */
  const settle = (flow: number) => {
    const far = (s: Stop) => Math.abs(s.at - depth), rush = smoothstep(speed, 6, 90), near = bore.finds.filter((s) => far(s) < SEEN).sort((a, b) => far(a) - far(b)), here = stopAt(bore, depth);
    layers(depth); stops(depth);
    rock.uDepth.value = depth; rock.uSpeed.value = still ? 0 : speed;
    rock.uFall.value.y = Math.tan(degToRad(valueAt(young, Math.min(depth, bore.gap)))); rock.uFall.value.z = Math.tan(degToRad(valueAt(old, Math.max(depth, bore.gap))));
    wall.step();
    // The hollows are part of the wall, so they are there before anything stands in them.
    const hollows = near.filter((s) => s.items.length);
    rock.uHollow.value.forEach((h, i) => { const s = hollows[i]; if (s) h.set(depth - s.at + SHELF.high, s.items.length > 1 ? 0.62 : 0.85, SHELF.deep); else h.set(1e3, 1, 0); });
    for (const [s, { group }] of stands) { group.visible = near.includes(s); group.position.set(0, depth - s.at + SHELF.high, -SHELF.out); }
    shaft.position.y = depth % RAIL;
    // Each number keeps its plate as long as it is near, so only one is painted at a time.
    const tens = Math.round(depth / 10);
    plates.forEach((p, i) => { const says = (tens + ((((i - tens + 2) % 5) + 5) % 5) - 2) * 10; p.mesh.visible = says > 0 && says < bore.deep && speed < 70; p.mesh.position.y = depth - says + EYE; if (p.mesh.visible) p.say(says); });
    const up = depth + 1.5, high = Math.min(up, 120);
    sky.position.y = high; sky.scale.setScalar(high / up); (sky.material as THREE.MeshBasicMaterial).color.copy(daylight()).multiplyScalar(2.6);
    day.intensity = 0.05 + 1.6 * Math.exp(-depth / 5) * daylight().g;
    floor.visible = bore.deep - depth < 100;
    if (floor.visible) {
      const m = floor.material, i = Math.max(0, slots.indexOf(scanAt(bore.layers.length - 1))), map = rock.uColor.value[i];
      floor.position.y = depth - bore.deep - UNDER;
      if (m.map !== map) { Object.assign(m, { map, normalMap: rock.uNormal.value[i], roughnessMap: rock.uMore.value[i], aoMap: rock.uMore.value[i] }); m.color.copy(tints[tints.length - 1]).multiplyScalar(1 / rock.uScan.value[i].z); }
    }
    // In front of a find the large lamp steps back, and also where the wall itself is what there is to see. Pale rock needs less light than black slate.
    const bright = Math.max(...[0, 1.6, 3.2].map((up) => { const { r, g, b } = tints[layerAt(bore, Math.max(0, depth - up))]; return r * 0.2126 + g * 0.7152 + b * 0.0722; })), first = hollows.find((s) => stands.get(s)?.ready), bare = near.find((s) => s.facing !== undefined && far(s) < 8);
    lamp.intensity = 21 * Math.max(bright, 0.03) ** -0.48 * lerp(1, 0.5, focus) * (bare ? lerp(0.36, 1, smoothstep(far(bare), 1, 8)) : 1);
    spot.intensity = first ? 26 * (1 - smoothstep(far(first), 1, 6)) : 0;
    if (first) { const y = depth - first.at; spot.position.set(0.6, y + 2.75, -2.2); spot.target.position.set(0, y + SHELF.high, -SHELF.out); }
    // Someone who arrives looks at the find, unless they are looking around by themselves.
    if (here !== at) { at = here; if (here && room.rest > 1.5) room.look(degToRad(here.facing ?? 0), -0.07); }
    const facing = here?.items.length && Math.cos(eye.yaw) > 0.72 ? 1 : 0;
    focus = still ? facing : focus + (facing - focus) * Math.min(1, flow * 2.2);
    const out = lerp(BACK, 1.12, focus), shake = still ? 0 : rush * 0.006, e = eye.yaw;
    eye.at.set(Math.sin(e) * out + Math.sin(time * 61) * shake, EYE + Math.sin(time * 47) * shake, -Math.cos(e) * out);
    eye.wide = lerp(LENS.ride[0], LENS.find[0], focus); eye.high = lerp(LENS.ride[1], LENS.find[1], focus);
    lamp.position.set(Math.sin(e) * 1.45 - Math.cos(e) * 0.9, 2.45, -Math.cos(e) * 1.45 - Math.sin(e) * 0.9);
    lamp.target.position.set(Math.sin(e) * 4, 1 + eye.pitch * 3, -Math.cos(e) * 4);
    // Shadows move only with the cabin, and those of the large lamp also with the eye.
    const place = `${depth},${first?.at}`, seen = `${place},${e.toFixed(4)},${eye.pitch.toFixed(4)}`;
    if (fresh || seen !== shone) { lamp.shadow.needsUpdate = true; if (fresh || !shone.startsWith(`${place},`)) spot.shadow.needsUpdate = true; shone = seen; fresh = false; }
    // Dust sinks slowly, and the cabin falls past it.
    const all = grains.geometry.getAttribute("position") as THREE.BufferAttribute, fall = flow * 0.02 - clamp(speed, 0, 8) * flow * 0.5;
    for (let i = 0; i < all.count; i++) { let y = all.getY(i) - fall; if (y > 3.4) y -= 4; else if (y < -0.6) y += 4; all.setY(i, y); }
    all.needsUpdate = true;
    (grains.material as THREE.PointsMaterial).opacity = 0.35 * (1 - rush);
  };

  settle(0); room.step(0); room.aim(1, 1);
  await room.ready();

  return {
    turn: room.turn, drag: room.drag, zoom: room.zoom, place: room.place, sleep: room.sleep, camera: room.camera,
    get depth() { return depth; },
    now: () => rideAt(bore, depth, Boolean(line)),
    /** Starts at a depth, without a way there, and loads what is around it. */
    start(at: number) { halt(); set(at); settle(0); },
    /** Goes to a depth right away, and ends a ride. */
    go(to: number) { halt(); goal = clamp(to, 0, bore.deep); if (still) set(goal); },
    /** Rides from stop to stop and waits at each. With null it stays where it is. */
    ride(to: number[] | null) { halt(); if (to?.length) { line = [...to]; next(); } else goal = depth; },
    /** Looks down, and then up. */
    tilt() { const p = eye.pitch; room.turn(0, (p < -0.7 ? 0.9 : p > 0.5 ? -0.05 : -1.05) - p); },
    /** The find at a spot of the view, from -1 to 1 both ways. */
    find(x: number, y: number): string | null { for (let o: THREE.Object3D | null = room.hit(x, y, shelves.children.filter((s) => s.visible)); o; o = o.parent) if (o.userData.find) return o.userData.find; return null; },
    /** Moves the cabin and the eye on. `dt` runs always, and `flow` only while the city moves. */
    step(dt: number, flow: number) {
      const before = depth;
      time += flow;
      if (held() && line) { halt(); goal = depth; }
      if (leg) {
        leg.time += flow;
        const t = clamp(leg.time / leg.long, 0, 1);
        depth = goal = lerp(leg.from, leg.to, t * t * t * (t * (6 * t - 15) + 10));
        if (t === 1) { leg = null; if (line?.length) waits = RIDE.waits; else line = null; }
      } else if (waits > 0) { waits -= flow; if (waits <= 0) next(); }
      else if (depth !== goal) { depth += (goal - depth) * (1 - Math.exp(-dt * 4.5)); if (Math.abs(goal - depth) < 0.01) depth = goal; }
      speed = dt > 0 ? lerp(speed, Math.abs(depth - before) / dt, Math.min(1, dt * 10)) : 0;
      room.step(dt); settle(dt);
    },
    aim: room.aim,
    /** `ms` is how long the last picture took, or 0 for a photo. */
    draw: room.draw,
    dispose: room.dispose,
  };
}
export type Descent = Awaited<ReturnType<typeof descentOf>>;
