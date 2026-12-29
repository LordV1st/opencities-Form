// node --test eigene-seite/flug.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { apart, MIDDLE } from "./live/erde.js";
import { cityOf, flug as source, legOf, planeOf, portOf } from "./live/flug.js";
import { TYPES } from "./live/flugzeugtypen.js";
import { answer } from "./live/worker.js";
import { drawnOf, factsOf, poseOf, signOf, titleOf, whereOf } from "./seite/themen/flug.js";
import { planeShape } from "../packages/opencities/src/engine/plane-shapes.ts";

/** An aircraft as the network describes it, and the airports of its flight as the directory does. */
const raw = (more) => ({ hex: "3c6444", flight: "DLH2V   ", r: "D-AILA", t: "A319", category: "A3", alt_baro: 18_000, alt_geom: 18_350, gs: 413, track: 174, baro_rate: 2870, lat: 51.83921, lon: 8.21693, seen_pos: 1.2, ...more });
const port = (iata, location, lat, lon) => ({ iata, location, lat, lon }), HAJ = port("HAJ", "Hannover", 52.461, 9.685), FRA = port("FRA", "Frankfurt-am-Main", 50.033, 8.57), IST = port("IST", "Istanbul", 41.275, 28.752), MUC = port("MUC", "Munich", 48.354, 11.786), DTM = port("DTM", "Dortmund", 51.518, 7.612);
/** Somebody's own aircraft. */
const own = { hex: "3d1234", flight: "DEKFL", r: "D-EKFL", t: "C172", category: "A1", alt_geom: 3500, gs: 100 };

test("a flight of an airline has its name, its height in meters and its speed", () => {
  assert.deepEqual(planeOf(raw()), { at: [51.8392, 8.2169], ago: 1.2, high: 5547, speed: 765, way: 174, climb: 14.6, shape: "jet", line: "Lufthansa", call: "DLH2V", type: "Airbus A319" });
});

test("nothing says who flies in someone's own aircraft", () => {
  const p = planeOf(raw(own));
  assert.deepEqual([p.name, p.shape, p.call, p.line, p.type], ["Kleinflugzeug", "light", undefined, undefined, undefined]);
  // Police, rescue, a company's jet, a flying school with the letters of an airline, and an airliner without a flight.
  const others = [{ hex: "3e0001", flight: "CHX76", r: "D-HXAA", t: "EC45", category: "A7" }, { hex: "3e0002", flight: "HUMMEL6", r: "D-HNWA", t: "H145", category: "A7" }, { hex: "3e0003", flight: "NJE123X", r: "CS-CHA", t: "CL35", category: "A2", gs: 420 }, { hex: "3e0004", flight: "DLH1TR", r: "D-GLFT", t: "DA42", category: "A1" }, { hex: "3e0005", flight: "DAILA", r: "D-AILA", t: "A319" }].map(raw);
  assert.deepEqual(others.map((o) => planeOf(o).name), ["Hubschrauber", "Hubschrauber", "Flugzeug", "Flugzeug", "Flugzeug"]);
  for (const o of [raw(own), ...others]) assert.doesNotMatch(JSON.stringify(planeOf(o)), new RegExp([o.hex, o.flight.trim(), o.r, o.t].join("|")), o.flight);
});

test("private ones near the ground, the military and those who asked for it aren't shown", () => {
  assert.equal(planeOf(raw({ ...own, alt_geom: 1500 })), null); assert.ok(planeOf(raw({ alt_geom: 1500 })), "an airliner that lands may be seen");
  for (const [why, more] of Object.entries({ military: { dbFlags: 1 }, private: { dbFlags: 4 }, limited: { dbFlags: 8 }, "both, and interesting": { dbFlags: 10 }, "on the ground": { alt_baro: "ground" }, drone: { category: "B6" }, parachutist: { category: "B3" }, car: { category: "C2" }, "not heard lately": { seen_pos: 45 }, "without a spot": { lat: undefined }, "without a height": { alt_geom: undefined, alt_baro: undefined } })) assert.equal(planeOf(raw(more)), null, why);
  assert.equal(planeOf(raw({ flight: "N800XP", t: "H25B", category: "A2", gs: 430 })).name, "Flugzeug", "a jet by Hawker is no helicopter");
  assert.ok(planeOf(raw({ dbFlags: 2 })), "an interesting one is only interesting");
  assert.equal(planeOf(raw({ alt_geom: undefined })).high, 5486, "without the height of the satellites, the one of the air pressure counts");
});

test("a route counts only where the aircraft is and flies", () => {
  const at = [51.839, 8.2169], legs = (list, p) => { const leg = legOf(list.map(portOf), { at, way: 174, climb: 0, ...p }); return leg && `${leg.from.code} ${leg.to.code}`; };
  assert.equal(legs([HAJ, FRA]), "HAJ FRA"); assert.equal(legs([FRA, HAJ]), null, "the other way");
  assert.equal(legs([FRA, HAJ, FRA]), "HAJ FRA"); assert.equal(legs([FRA, HAJ, FRA], { way: 20 }), "FRA HAJ");
  assert.equal(legs([MUC, IST]), null, "far away from its route"); assert.equal(legs([]), null); assert.equal(legs([HAJ]), null);
  // Close to an airport it turns.
  const near = { at: [52.3, 9.5], way: 300 };
  assert.equal(legs([HAJ, FRA], { ...near, climb: 9 }), "HAJ FRA"); assert.equal(legs([FRA, HAJ], { ...near, way: 200, climb: -6 }), "FRA HAJ"); assert.equal(legs([HAJ, FRA], near), null);
});

test("cities have their German names and no country", () => {
  assert.deepEqual([MUC, FRA, port("LPA", "Gran Canaria Island"), port("VDE", "El Hierro Island"), port("KTT", "Kittila"), port("BIQ", "Biarritz/Anglet/Bayonne"), port("XYZ", "")].map(cityOf), ["München", "Frankfurt", "Gran Canaria", "El Hierro", "Kittila", "Biarritz", "XYZ"]);
});

/** The network and the directory, with what was asked. */
const provider = (ac, routes = {}) => {
  const asked = [], get = async (url, options) => { asked.push([url, options]); if (/point/.test(url)) return { ac }; const call = url.match(/(\w+)\.json$/)[1]; if (routes[call] instanceof Error) throw routes[call]; if (!routes[call]) throw new Error("404 from x"); return { _airports: routes[call] }; };
  return { asked, get };
};

test("the nearest are shown, airlines first, each with its route, and a missing route is no failure", async () => {
  const { asked, get } = provider([raw({ hex: "a", flight: "KLM96C", lat: 52, lon: 7.7, track: 296 }), raw(own), raw({ hex: "b" })], { DLH2V: [HAJ, FRA], KLM96C: new Error("no connection") });
  const notes = {}, list = await source.load(get, 0, notes);
  assert.deepEqual(list.map((p) => [p.call ?? p.name, p.from?.name, p.to?.name]), [["DLH2V", "Hannover", "Frankfurt"], ["KLM96C", undefined, undefined], ["Kleinflugzeug", undefined, undefined]]);
  assert.match(asked[0][0], /^https:\/\/api\.adsb\.lol\/v2\/point\/51\.8256\/8\.1443\/33$/); assert.deepEqual(asked[0][1], { key: ["x-api-key", "ADSBLOL_KEY"] }); assert.ok(asked.slice(1).every(([, options]) => !options.key));
  assert.equal(asked.length, 3, "nobody looks up where a small aircraft goes");
  // What it knows it doesn't ask again. What had no answer it does.
  const next = await source.load(get, 0, notes);
  assert.deepEqual(asked.slice(3).map(([url]) => url.match(/([\w.]+)$/)[1]), ["33", "KLM96C.json"]);
  assert.deepEqual(next.map((p) => p.id), list.map((p) => p.id), "each keeps its id"); assert.equal(new Set(next.map((p) => p.id)).size, 3);
  await assert.rejects(source.load(async () => ({ message: "busy" }), 0));
});

test("even a full sky stays within 40 questions", async () => {
  const { asked, get } = provider(Array.from({ length: 90 }, (_, i) => raw({ hex: `x${i}`, flight: `RYR${i}Z`, lat: 51.4 + i / 100 })));
  const list = await source.load(get, 0);
  assert.equal(list.length, 36); assert.ok(asked.length <= 40);
  assert.ok(list.every((p) => apart(p.at, MIDDLE) < 40), "the far ones are left out");
});

test("a flight that turns out to fly another part of its route says so", async () => {
  const notes = {}, load = (more) => source.load(provider([raw({ flight: "DLH9ZZ", lat: 51.7, lon: 8, ...more })], { DLH9ZZ: [MUC, DTM, MUC] }).get, 0, notes);
  assert.equal((await load({ track: 250, baro_rate: -900 }))[0].to.name, "Dortmund"); assert.equal((await load({ track: 160, baro_rate: 1500 }))[0].to.name, "München");
  // One that has left is forgotten.
  assert.deepEqual(Object.keys(notes.routes), ["DLH9ZZ"]); await source.load(provider([]).get, 0, notes); assert.deepEqual(notes, { ids: {}, routes: {} });
});

test("nothing that leaves the server says which private aircraft it is", async () => {
  const kept = new Map(), keep = { match: async (key) => kept.get(key)?.clone(), put: async (key, r) => void kept.set(key, r) }, ask = async () => Response.json({ ac: [raw(own)] });
  const load = async (now) => (await answer(new Request("https://example.org/live/flug"), { keep, ask, now })).text(), first = await load(1e12), second = await load(1e12 + 1e5);
  for (const text of [first, second]) assert.doesNotMatch(text, /3d1234|DEKFL|D-EKFL|notes|ids/);
  assert.equal(JSON.parse(first).data[0].id, JSON.parse(second).data[0].id); assert.match(await kept.values().next().value.text(), /3d1234/);
});

test("the key goes only to the network, and nobody else hears of it", async () => {
  const asked = [], keep = { match: async () => undefined, put: async () => {} };
  const ask = async (url, { headers }) => { asked.push([new URL(url).host, headers]); return url.includes("point") ? Response.json({ ac: [raw({ flight: "DLH2VX" })] }) : new Response("", { status: 404 }); };
  const reply = await answer(new Request("https://example.org/live/flug"), { env: { ADSBLOL_KEY: "secret" }, keep, ask, now: 1e12 }), text = await reply.text();
  assert.equal(JSON.parse(text).data.length, 1); assert.doesNotMatch(text, /secret/);
  assert.deepEqual(asked.map(([host, headers]) => [host, headers["x-api-key"]]), [["api.adsb.lol", "secret"], ["vrs-standing-data.adsb.lol", undefined]]);
});

test("a key that is refused leaves the page with what it gets without one", async (t) => {
  const keep = { match: async () => undefined, put: async () => {} }, said = t.mock.method(console, "warn", () => {});
  const load = async (refusal, plain = () => Response.json({ ac: [raw(own)] })) => {
    const asked = [], ask = async (url, { headers }) => { asked.push(headers["x-api-key"]); return headers["x-api-key"] ? new Response("secret is not for this address", { status: refusal }) : plain(); };
    return { asked, reply: await (await answer(new Request("https://example.org/live/flug"), { env: { ADSBLOL_KEY: "secret" }, keep, ask, now: 1e12 })).json() };
  };
  for (const refusal of [401, 403]) { const { asked, reply } = await load(refusal); assert.deepEqual([asked, reply.failed, reply.data.length], [["secret", undefined], false, 1]); }
  assert.deepEqual(said.mock.calls.map((c) => c.arguments[0]), [401, 403].map((s) => `ADSBLOL_KEY: ${s} … is not for this address`));
  // A key that is only used up for today is still the right one, and asking without it would only spend what others share.
  assert.deepEqual(await load(429).then(({ asked, reply }) => [asked, reply.failed]), [["secret"], true]);
  assert.equal((await load(403, () => new Response("", { status: 429 }))).reply.failed, true);
});

test("every type of aircraft has a shape in the viewer", () => {
  for (const shape of new Set([...Object.values(TYPES).map(([, s]) => s), "light", "small", "glider", "helicopter", "balloon"])) assert.ok(planeShape(shape).attributes.position.count > 100, shape);
});

const HERE = 1.8e12, flight = { id: "f1", at: [51.8392, 8.2169], ago: 2, high: 5547, speed: 720, way: 180, climb: 14.6, shape: "jet", line: "Lufthansa", call: "DLH2V", type: "Airbus A319", from: { name: "Hannover", code: "HAJ", at: [52.461, 9.685] }, to: { name: "Frankfurt", code: "FRA", at: [50.033, 8.57] } };

test("the map lets it fly on from when it was heard", () => {
  assert.equal(drawnOf(flight, HERE).since, HERE - 2000); assert.equal(drawnOf(flight, HERE).speed, 200);
});

test("the card names flight, height and destination, as far as they are known", () => {
  assert.deepEqual([titleOf(flight), signOf(flight)], ["Lufthansa DLH2V", "DLH2V nach Frankfurt"]);
  assert.deepEqual(factsOf(flight, flight.at), [["Von", "Hannover (HAJ)"], ["Nach", "Frankfurt (FRA), noch etwa 200 km"], ["Höhe", "etwa 5.500 m, steigt"], ["Tempo", "720 km/h"], ["Richtung", "Süd"], ["Gerade", "5 km östlich von Oelde"], ["Flugzeug", "Airbus A319"]]);
  assert.match(factsOf({ ...flight, to: { name: "Tokio", code: "HND", at: [35.55, 139.78] } }, flight.at)[1][1], /noch etwa 9\.\d\d0 km/, "the earth is round");
  const { from, to, type, ...lost } = flight;
  assert.ok(from && to && type); assert.deepEqual(factsOf({ ...lost, climb: 0 }, flight.at).slice(0, 2), [["Nach", "Ziel nicht bekannt"], ["Höhe", "etwa 5.500 m"]]);
  const small = { id: "f2", at: [51.82, 8.15], ago: 0, high: 912, speed: 0, way: 0, climb: 0, shape: "helicopter", name: "Hubschrauber" };
  assert.deepEqual([titleOf(small), signOf(small), ...factsOf(small, small.at)], ["Hubschrauber", "Hubschrauber", ["Höhe", "etwa 910 m"], ["Gerade", "über Oelde"]]);
  assert.deepEqual([[52.2, 8.1443], [51.6, 7.8]].map(whereOf), ["42 km nördlich von Oelde", "35 km südwestlich von Oelde"]);
});

test("the view of an aircraft has it in the sky over the town, wherever it is", () => {
  const RAD = Math.PI / 180, wide = Math.cos(MIDDLE[0] * RAD), was = [globalThis.innerWidth, globalThis.innerHeight];
  // How the camera sees up and down from the spot it looks at, which is at 60 % of the height: the picture ends so many radians above it.
  for (const [w, h, end] of [[1200, 750, 0.4], [390, 844, 0.52]]) {
    Object.assign(globalThis, { innerWidth: w, innerHeight: h });
    for (const far of [0.5, 2.9, 3.1, 8, 25, 60]) for (const side of [0, 75, 190, 300]) for (const high of [150, 700, 2300]) {
      const at = [MIDDLE[0] + (far / 111.32) * Math.cos(side * RAD), MIDDLE[1] + (far / 111.32 / wide) * Math.sin(side * RAD)], { at: spot, facing, distance, rise, lift } = poseOf({ at, way: 40 }, high);
      // The camera, in meters north, east and up, and the way to the aircraft.
      const back = distance * Math.cos(rise), eye = [(spot[0] - MIDDLE[0]) * 111_320 - back * Math.cos(facing * RAD), (spot[1] - MIDDLE[1]) * 111_320 * wide - back * Math.sin(facing * RAD), lift + distance * Math.sin(rise)];
      const [n, e] = [(at[0] - MIDDLE[0]) * 111_320 - eye[0], (at[1] - MIDDLE[1]) * 111_320 * wide - eye[1]], up = Math.atan2(high - eye[2], Math.hypot(n, e)) + rise, off = Math.abs(((Math.atan2(e, n) / RAD - facing + 540) % 360) - 180);
      assert.ok(off < 2 && up > 0 && up < end - 0.05, `${w}: ${far} km, ${side}°, ${high} m: ${off.toFixed(1)}° beside and ${up.toFixed(2)} up`);
    }
  }
  [globalThis.innerWidth, globalThis.innerHeight] = was;
});

test("the page says who gives the data, and what it leaves out", () => {
  const html = readFileSync(new URL("./seite/index.html", import.meta.url), "utf8"), about = html.split('<template id="about-flug">')[1].split("</template>")[0];
  for (const word of [/adsb\.lol/, /Militär/, /privaten Flugzeugen/, /Fünftel/]) assert.match(about, word);
  assert.equal(source.credit.license, "ODbL-1.0"); assert.match(source.about, /adsb\.lol/);
});
