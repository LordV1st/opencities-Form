// node --test eigene-seite/post.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { DEVICES } from "./live/melden.js";
import { HOUR, KEPT, letters, ROOM, TRIES } from "./live/post.js";
import { cutOf } from "./seite/bild.js";
import { EMAIL, keyOf, lacks, MOST, noteOf, pack, unpack } from "./seite/brief.js";
import { crcOf, zipOf } from "./seite/zip.js";
import { box, cache } from "./zeigen.mjs";

const HOME = "https://example.org", PASSWORD = "ein langes Pässwort", NOW = Date.UTC(2026, 11, 29, 12, 30, 5);
const photo = (size = 40, fill = 7) => { const bytes = new Uint8Array(size).fill(fill); bytes.set([0xff, 0xd8, 0xff]); return new Blob([bytes]); };
const spot = { at: [51.8262123456, 8.1437], view: "blick=51.82621,8.14370,0,170,1.20,0", name: "Haus am Markt", building: "w123" };
const house = { kind: "nachbau", text: " Ein Tor\r\nlinks ", email: "jemand@example.org", own: true, spot };
const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer());
/** The box with its cache, as at Cloudflare. */
const service = (env = {}, more = {}, home = HOME) => {
  const keep = cache(), all = { BRIEFKASTEN: box(), EINGANG_PASSWORT: PASSWORD, ...env };
  const ask = (path, { headers, ...rest } = {}) => letters(new Request(`${home}/post/${path}`, { ...rest, headers: { Origin: home, "CF-Connecting-IP": "192.0.2.1", ...headers } }), { env: all, keep, now: NOW, ...more });
  return { keep, env: all, ask, send: async (letter, more) => ask("", { method: "POST", body: await bytesOf(letter), ...more }), read: (path, method = "GET", password = PASSWORD, body) => ask(path, { method, body, headers: { Authorization: keyOf(password) } }) };
};

test("a letter comes out as it went in", async () => {
  const { words, photos, map } = unpack(await bytesOf(pack(house, [photo(40, 1), photo(50, 2), photo(60, 3)])));
  assert.deepEqual(words, { kind: "nachbau", text: "Ein Tor\nlinks", email: "jemand@example.org", own: true, sizes: [40, 50, 60], spot: { ...spot, at: [51.826212, 8.1437] } });
  assert.deepEqual([photos.length, photos[1][10], map.length, map[10]], [2, 2, 60, 3]);
  const plain = unpack(await bytesOf(pack({ kind: "idee", text: "Schön 🙂" }, [])));
  assert.deepEqual([plain.words.text, plain.words.spot, plain.photos.length, plain.map], ["Schön 🙂", null, 0, null]);
  // Whatever someone types, the program at Cloudflare must take what the form packs.
  for (const text of ["x".repeat(5000), `${"x".repeat(MOST.text - 1)} y`, "\u0007a\tb\u0000", "🙂".repeat(MOST.text), "\"\\\n".repeat(900) + "."]) assert.ok(unpack(await bytesOf(pack({ kind: "idee", text }, []))).words.text.length <= MOST.text);
});

test("the form and the box agree on what is missing", () => {
  const full = { ...house, sizes: [40, 40] };
  assert.equal(lacks(full), null);
  assert.equal(lacks({ ...full, sizes: [40] }), "photos", "the picture of the map is no photo");
  assert.equal(lacks({ ...full, sizes: [40], spot: null }), "spot");
  assert.equal(lacks({ ...full, own: false }), "own");
  assert.equal(lacks({ kind: "fehler", text: "", sizes: [] }), "text");
  assert.equal(lacks({ kind: "fehler", text: "Falsch", sizes: [40], own: false }), "own");
  assert.equal(lacks({ kind: "idee", text: "Mehr", sizes: [] }), null);
});

test("an address can't put anything into the answer", () => {
  for (const good of ["jemand@example.org", "vor.nach+karte@mail.example.de"]) assert.ok(EMAIL.test(good), good);
  for (const bad of ["a@b.de?cc=c", "a@b.de?cc=x%40y.zz", "a&b@c.de", "a@b", "a b@c.de", "a@b.de/x", "a@b.de,c@d.de"]) assert.ok(!EMAIL.test(bad), bad);
});

test("nothing else than a letter gets in", async () => {
  const good = await bytesOf(pack(house, [photo(), photo()])), changed = (change) => { const copy = good.slice(); change(copy); return copy; };
  const raw = (words, ...pictures) => { const said = new TextEncoder().encode(JSON.stringify(words)), head = new DataView(new ArrayBuffer(4)); head.setUint32(0, said.length); return bytesOf(new Blob([head, said, ...pictures])); };
  assert.ok(unpack(good));
  const long = new DataView(good.buffer).getUint32(0);
  for (const [what, bytes] of Object.entries({
    empty: new Uint8Array(), short: good.subarray(0, -1), long: new Uint8Array([...good, 0]), "a wrong length": changed((b) => { b[0] = 200; }), "no JPEG": changed((b) => { b[4 + long] = 0x3c; }), "broken words": changed((b) => { b[4] = 0; }),
    "something more": await raw({ ...unpack(good).words, extra: 1 }, photo(), photo()), "another kind": await raw({ ...unpack(good).words, kind: "constructor" }, photo(), photo()), "no words": await raw(null), "a list": await raw([]),
    "too many photos": await raw({ ...unpack(good).words, sizes: Array(MOST.photos + 2).fill(40) }, ...Array(MOST.photos + 2).fill(photo())), "no photo": await raw({ ...unpack(good).words, sizes: [40] }, photo()), "a spot without its map": await raw({ ...unpack(good).words, kind: "fehler", sizes: [] }),
    "an idea with photos": await raw({ ...unpack(good).words, kind: "idee", spot: null }, photo(), photo()),
  })) assert.throws(() => unpack(bytes), /no letter/, what);
  // What can't be right stays out, and the rest gets through.
  const { words } = unpack(await bytesOf(pack({ ...house, email: "x@y\" onclick", spot: { at: [51.8, 8.1], view: "blick=1&thema=x", name: `${"Haus\n".repeat(15)}${"x".repeat(80)}`, building: "../x" } }, [photo(), photo()])));
  assert.deepEqual([words.email, words.spot.view, words.spot.building, words.spot.name.length], ["", "", "", 80]);
});

test("a letter lies in the box, for whoever has the password", async () => {
  const { ask, send, read, env } = service();
  assert.deepEqual(await (await ask("")).json(), { open: true });
  const letter = pack(house, [photo(), photo(90)]), answer = await send(letter);
  assert.equal(answer.status, 201);
  assert.equal((await ask("alle")).status, 401);
  assert.equal((await read("alle", "GET", "ein langes Passwort")).status, 401);
  const { letters: [it, ...more] } = await (await read("alle")).json();
  assert.equal(more.length, 0);
  assert.match(it.id, /^20261229123005-[0-9a-f]{8}$/);
  assert.deepEqual({ ...it, id: "" }, { id: "", at: NOW, kind: "nachbau", photos: 1, bytes: letter.size, spot: "Haus am Markt", start: "Ein Tor links" });
  assert.ok(!JSON.stringify(it).includes("jemand@"));
  assert.equal((await ask(it.id)).status, 401);
  const back = await read(it.id);
  assert.equal(back.headers.get("content-type"), "application/octet-stream");
  assert.deepEqual(new Uint8Array(await back.arrayBuffer()), await bytesOf(letter));
  assert.equal((await read("20261229123005-00000000")).status, 404);
  assert.equal((await read("room")).status, 404);
  assert.equal((await ask(it.id, { method: "DELETE" })).status, 401);
  assert.equal((await read(it.id, "DELETE")).status, 200);
  assert.equal((await env.BRIEFKASTEN.list()).keys.length, 0);
});

test("letters go away by themselves after half a year", async () => {
  const put = [], { send } = service({ BRIEFKASTEN: { ...box(), put: async (...all) => { put.push(all); } } });
  assert.equal((await send(pack({ kind: "idee", text: "x\n".repeat(1400) }, []))).status, 201);
  assert.equal(put[0][2].expirationTtl, KEPT);
  assert.ok(new TextEncoder().encode(JSON.stringify(put[0][2].metadata)).length < 1024, "Cloudflare takes a kilobyte of it");
});

test("the box stays closed until it is set up, and while it is full", async () => {
  const letter = pack({ kind: "idee", text: "x" }, []);
  for (const env of [{ BRIEFKASTEN: undefined }, { EINGANG_PASSWORT: undefined }, { EINGANG_PASSWORT: "zu kurz" }]) {
    const { ask, send, read } = service(env);
    assert.deepEqual([await (await ask("")).json(), (await send(letter)).status, (await read("alle", "GET", env.EINGANG_PASSWORT ?? "")).status], [{ open: false }, 503, 503]);
  }
  const filled = (n, bytes, name = "20261229123005-0123abcd") => ({ BRIEFKASTEN: { ...box(), list: async ({ prefix }) => ({ keys: prefix ? [] : Array(n).fill({ name, metadata: { bytes } }) }) } });
  for (const [n, bytes] of [[ROOM.letters, 1], [1, ROOM.bytes]]) assert.equal((await service(filled(n, bytes)).send(letter)).status, 503);
  // Devices in the same storage take no room from the letters.
  assert.equal((await service(filled(ROOM.letters, 1, "geraet-0123")).send(letter)).status, 201);
});

test("the free plan has nothing left for today", async (t) => {
  t.mock.method(console, "warn", () => {});
  const no = async () => { throw new Error("KV put() limit exceeded for the day."); };
  assert.equal((await service({ BRIEFKASTEN: { ...box(), put: no } }).send(pack({ kind: "idee", text: "x" }, []))).status, 503);
  assert.equal((await service({ BRIEFKASTEN: { ...box(), list: no } }).ask("")).status, 503);
});

test("nobody floods the box, and nobody guesses the password", async () => {
  const { ask, send, read, keep } = service(), letter = pack({ kind: "idee", text: "x" }, []);
  for (let i = 0; i < TRIES.letters; i++) assert.equal((await send(letter)).status, 201);
  assert.equal((await send(letter)).status, 429);
  assert.equal((await send(letter, { headers: { "CF-Connecting-IP": "192.0.2.2" } })).status, 201);
  // One home has many addresses of the new kind.
  for (let i = 0; i < TRIES.letters; i++) assert.equal((await send(letter, { headers: { "CF-Connecting-IP": `2001:db8:1:2::${i}` } })).status, 201);
  assert.equal((await send(letter, { headers: { "CF-Connecting-IP": "2001:db8:1:2:9:9:9:9" } })).status, 429);
  for (let i = 0; i < TRIES.passwords; i++) assert.equal((await read("alle", "GET", `falsch ${i}`)).status, 401);
  assert.equal((await read("alle")).status, 429, "also with the right one, or the last guess would tell");
  assert.equal((await ask("alle", { headers: { Authorization: keyOf(PASSWORD), "CF-Connecting-IP": "192.0.2.3" } })).status, 200);
  // The privacy notice says that no address is kept.
  for (const [key, value] of keep.all) assert.ok(!/192\.0\.2|2001/.test(key + (await value.clone().text())), key);
});

/** A device as seite/melden.js hands it over, with the maker that it belongs to. `knocks` are the requests that the maker got, and `says` is what it answers. */
const gadget = async (endpoint = "https://push.example/abc") => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]), knocks = [], work = [];
  const it = { says: 201, knocks, open: pair.publicKey, body: JSON.stringify({ endpoint, key: await crypto.subtle.exportKey("jwk", pair.privateKey) }) };
  it.more = { later: (job) => work.push(job), ask: async (url, how) => { knocks.push({ url, ...how }); if (it.says instanceof Error) throw it.says; return new Response(null, { status: it.says }); } };
  it.done = () => Promise.all(work);
  return it;
};
/** What the pass of a knock says. */
const saidIn = ({ headers }) => JSON.parse(Buffer.from(headers.Authorization.split(".")[1], "base64url"));
const devicesIn = async (env) => (await env.BRIEFKASTEN.list({ prefix: "geraet-" })).keys.length, idea = () => pack({ kind: "idee", text: "Ein Geheimnis" }, []);

test("a device hears of a new letter, and nothing about it", async () => {
  const it = await gadget(), { read, send, env } = service({}, it.more);
  assert.equal((await read("geraet", "POST", PASSWORD, it.body)).status, 201);
  assert.equal(it.knocks.length, 1, "it knocks once to try");
  assert.equal((await send(idea())).status, 201);
  await it.done();
  assert.equal(it.knocks.length, 2);
  const { url, method, body, headers } = it.knocks[1], [, pass, open] = headers.Authorization.match(/^vapid t=([\w.-]+), k=([\w-]+)$/);
  assert.deepEqual([url, method, body, Number(headers.TTL) > 0, headers.Topic.length <= 32], ["https://push.example/abc", "POST", undefined, true, true]);
  // The maker checks the pass against the key that the device named when it asked for its address.
  assert.equal(open, Buffer.from(await crypto.subtle.exportKey("raw", it.open)).toString("base64url"));
  const [head, said, signed] = pass.split(".");
  assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, it.open, Buffer.from(signed, "base64url"), Buffer.from(`${head}.${said}`)));
  const { aud, exp, sub } = JSON.parse(Buffer.from(said, "base64url"));
  assert.deepEqual([aud, sub, exp > NOW / 1000 && exp <= NOW / 1000 + 86400], ["https://push.example", HOME, true]);
  assert.equal(headers.Authorization, it.knocks[0].headers.Authorization, "Apple wants the same pass again within an hour");
  assert.ok(!/Geheimnis|192\.0\.2/.test(JSON.stringify(it.knocks)));
  assert.deepEqual(await Promise.all(["https://push.example/abc", "https://push.example/other", ""].map(async (endpoint) => (await (await read(`geraet?${new URLSearchParams({ endpoint })}`)).json()).joined)), [true, false, false]);
  // The entry of a device is no letter.
  assert.deepEqual((await (await read("alle")).json()).letters.map(({ kind }) => kind), ["idee"]);
  assert.equal((await read("geraet", "DELETE", PASSWORD, it.body)).status, 200);
  assert.equal(await devicesIn(env), 0);
});

test("only a device that can be reached joins, and only with the password", async (t) => {
  t.mock.method(console, "warn", () => {});
  const it = await gadget(), { ask, read, env } = service({}, it.more), { endpoint, key } = JSON.parse(it.body);
  assert.equal((await ask("geraet", { method: "POST", body: it.body })).status, 401);
  for (const bad of ["", "{", "null", "{}", JSON.stringify({ endpoint: "http://push.example/abc", key }), JSON.stringify({ endpoint: "abc", key }), JSON.stringify({ endpoint }), JSON.stringify({ endpoint, key: { ...key, d: "x" } })]) assert.equal((await read("geraet", "POST", PASSWORD, bad)).status, 400, bad);
  assert.equal(it.knocks.length, 0);
  for (const says of [403, 302, new Error("no line")]) { it.says = says; assert.equal((await read("geraet", "POST", PASSWORD, it.body)).status, 502); }
  assert.equal((await read("geraet", "PUT", PASSWORD, it.body)).status, 405);
  assert.equal(await devicesIn(env), 0);
  // One more than all of them would never hear anything, so it has to know. One that is in already may come again.
  it.says = 201;
  const nth = (i) => read("geraet", "POST", PASSWORD, JSON.stringify({ endpoint: `${endpoint}/${i}`, key }));
  for (let i = 0; i < DEVICES; i++) assert.equal((await nth(i)).status, 201);
  assert.deepEqual([(await nth(DEVICES)).status, (await nth(0)).status, await devicesIn(env)], [409, 201, DEVICES]);
});

test("a device that is gone leaves, and none of them keeps a letter out", async (t) => {
  t.mock.method(console, "warn", () => {});
  const it = await gadget(), { read, send, env } = service({}, it.more);
  await read("geraet", "POST", PASSWORD, it.body);
  for (const [says, left] of [[503, 1], [new Error("no line"), 1], [410, 0]]) {
    it.says = says;
    assert.equal((await send(idea())).status, 201);
    await it.done();
    assert.equal(await devicesIn(env), left);
  }
  assert.equal((await (await read("alle")).json()).letters.length, 3);
});

test("a pass is made anew before it runs out, however many letters come", async () => {
  const it = await gadget(), kept = new Map(), { env } = service({}, it.more);
  let now = NOW;
  // This cache forgets like the real one, and starts the time anew with each put.
  const keep = { match: async (key) => (kept.get(key)?.until > now ? kept.get(key).answer.clone() : undefined), put: async (key, answer) => { kept.set(key, { answer, until: now + Number(answer.headers.get("Cache-Control").match(/\d+/)) * 1000 }); } };
  const go = (path, how) => letters(new Request(`${HOME}/post/${path}`, how), { env, keep, now, ...it.more });
  await go("geraet", { method: "POST", headers: { Authorization: keyOf(PASSWORD) }, body: it.body });
  for (let i = 0; i < 30; i++) {
    now += 1800_000;
    await go("", { method: "POST", headers: { Origin: HOME, "CF-Connecting-IP": `192.0.2.${i}` }, body: idea() });
    await it.done();
    const { exp } = saidIn(it.knocks.at(-1));
    assert.ok(exp * 1000 > now, `after ${i / 2 + 0.5} hours`);
  }
  assert.equal(it.knocks.length, 31);
});

test("only the form of this page sends letters", async () => {
  const { send, ask, env } = service(), letter = pack({ kind: "idee", text: "x" }, []);
  assert.equal((await send(letter, { headers: { Origin: "https://evil.example" } })).status, 403);
  assert.equal((await ask("", { headers: { "Sec-Fetch-Site": "cross-site" } })).status, 403);
  assert.equal((await send(new Blob(["<html>"]))).status, 400);
  assert.equal((await send(letter, { headers: { "Content-Length": String(MOST.all + 1) } })).status, 413);
  assert.equal((await ask("", { method: "PUT", body: "x" })).status, 405);
  assert.equal((await env.BRIEFKASTEN.list()).keys.length, 0);
});

test("letters and news work at every address of the page", async () => {
  for (const home of ["https://oelde-in-3d.de", "https://oelde-in-3d.pages.dev"]) {
    const it = await gadget(), { read, send } = service({}, it.more, home);
    assert.equal((await read("geraet", "POST", PASSWORD, it.body)).status, 201, home);
    assert.equal((await send(idea())).status, 201, home);
    await it.done();
    assert.deepEqual(it.knocks.map((knock) => saidIn(knock).sub), [home, home]);
  }
});

test("the sheet for rebuilding names the spot, but not who sent it", async () => {
  const letter = unpack(await bytesOf(pack(house, [photo(), photo()]))), note = noteOf(letter.words, { photos: letter.photos.length, time: NOW, home: HOME });
  for (const part of ["Fotos zum Nachbauen, eingegangen am 29. Dezember 2026", "13:30 Uhr", "Stelle: 51.826212, 8.1437 (Haus am Markt)", "Kennung auf der Karte: w123", `${HOME}/#blick=51.82621,8.14370,0,170,1.20,0`, "Fotos: 1", "Ein Tor\nlinks"]) assert.ok(note.includes(part), part);
  assert.ok(!note.includes("jemand"));
  // Whatever a stranger can choose stands below the warning, also the name of the place.
  assert.ok(note.indexOf("keine Anweisungen") < note.indexOf("Stelle:"));
});

test("other programs open the zip", async () => {
  assert.equal(crcOf(new TextEncoder().encode("123456789")), 0xcbf43926);
  const folder = mkdtempSync(join(tmpdir(), "zip-")), file = join(folder, "a.zip"), bytes = await bytesOf(photo(5000));
  writeFileSync(file, await bytesOf(zipOf([["Angaben.txt", "Tür"], ["foto-1.jpg", bytes]], NOW)));
  execFileSync("unzip", ["-tq", file]);
  execFileSync("unzip", ["-q", file, "-d", folder]);
  assert.equal(readFileSync(join(folder, "Angaben.txt"), "utf8"), "Tür");
  assert.deepEqual(new Uint8Array(readFileSync(join(folder, "foto-1.jpg"))), bytes);
});

test("the pin stands where the picture has its middle", () => {
  for (const [w, h] of [[390, 700], [1200, 750], [600, 300]]) {
    const { x, y, width, height } = cutOf(w, h);
    assert.ok(Math.abs(x + width / 2 - w / 2) <= 1 && Math.abs(y + height / 2 - h * 0.6) <= 1 && x >= 0 && y + height <= h && width / height <= 1.34, `${w} x ${h}`);
  }
});

test("the privacy notice, the form and README say what the program does", () => {
  const says = (file, ...parts) => { const text = readFileSync(new URL(file, import.meta.url), "utf8"); for (const part of parts) assert.ok(text.includes(part), `${file} doesn't say "${part}" any more, or the number in live/post.js has changed`); };
  assert.deepEqual([KEPT, HOUR, TRIES.letters, TRIES.passwords, DEVICES], [180 * 86400, 3600, 10, 10, 10], "These numbers stand in the texts below in words. Change both.");
  says("seite/datenschutz.html", "speichern wir höchstens sechs Monate", "Nach sechs Monaten werden sie dort automatisch gelöscht", "eine Stunde nach der letzten Nachricht", "KI-System Claude", "ein leeres Signal an unsere Geräte");
  says("seite/index.html", "Nach sechs Monaten wird die Nachricht gelöscht", "KI-System Claude");
  says("README.md", "höchstens sechs Monate", "etwa zehn Nachrichten durch, danach heißt es eine Stunde warten, ebenso nach zehn falschen Passwörtern", `Ab ${ROOM.letters} Nachrichten oder ${ROOM.bytes / 1e6} MB`, "höchstens zehn Geräte");
  says("seite/melden.js", "schon zehn Geräte");
});
