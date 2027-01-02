// Notes which files a command reads and writes, and which parts of place.json, scene.json and extras/ it looks at. Node loads it before the command, see `messen` in bauplan.mjs.
// SPUR names the file for the notes, and SPUR_ORDNER the folder that counts. Each line is `liest`, `schreibt`, `teil` or `ganz`, a space and a path from there, with #part behind it for a part.
// A copy of a whole file, such as `{ ...scene }`, is noted as `ganz`, because nobody can say then which parts were used.
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const { SPUR: notes, SPUR_ORDNER: root } = process.env, append = fs.appendFileSync, there = fs.existsSync, seen = new Set(), texts = new Map();
const PARTED = /^places\/de\/oelde\/((place|scene)\.json|extras\/[^/]+\.json)$/;
const note = (line) => { if (!seen.has(line)) { seen.add(line); append(notes, `${line}\n`); } };
/** The path from the folder that counts, or null for anything outside of it. Node asks for files by number too. */
const pathOf = (p) => { if (typeof p === "number" || p === null || p === undefined || typeof p.fd === "number") return null; const full = resolve(p instanceof URL ? fileURLToPath(p) : String(p)); return full.startsWith(root + sep) ? full.slice(root.length + 1).split(sep).join("/") : null; };
const log = (what, p) => { const path = pathOf(p); if (path) note(`${what} ${path}`); };
/** A file that isn't there was only looked for. */
const read = (p) => { const path = pathOf(p); if (path && there(join(root, path))) note(`liest ${path}`); };
const opened = (p, flags = "r") => (/[wa+]/.test(String(flags)) ? log("schreibt", p) : read(p));
const before = (on, name, then) => { const own = on[name]; on[name] = function (...given) { then(...given); return own.apply(this, given); }; };

for (const on of [fs, fs.promises]) { before(on, "readFile", read); before(on, "writeFile", (p) => log("schreibt", p)); before(on, "open", opened); before(on, "copyFile", (a, b) => { read(a); log("schreibt", b); }); }
before(fs, "openSync", opened);
before(fs, "createReadStream", read);
for (const name of ["writeFileSync", "appendFileSync", "createWriteStream"]) before(fs, name, (p) => log("schreibt", p));
for (const name of ["copyFileSync", "renameSync", "cpSync"]) before(fs, name, (a, b) => { read(a); log("schreibt", b); });
const readSync = fs.readFileSync;
fs.readFileSync = function (p, ...rest) {
  read(p);
  const got = readSync.call(this, p, ...rest), path = pathOf(p);
  if (path && PARTED.test(path)) texts.set(String(got), path);
  return got;
};
syncBuiltinESMExports();

let writing = 0;
const parse = JSON.parse, stringify = JSON.stringify;
JSON.stringify = (...given) => { writing++; try { return stringify(...given); } finally { writing--; } };
JSON.parse = (text, ...rest) => {
  const made = parse(text, ...rest), path = texts.size ? texts.get(String(text)) : undefined;
  if (!path || !made || typeof made !== "object") return made;
  // `{ ...all }` asks what a part is like right before it takes it.
  let copied = null;
  return new Proxy(made, {
    ownKeys(on) { if (!writing) note(`ganz ${path}`); return Reflect.ownKeys(on); },
    getOwnPropertyDescriptor(on, key) { copied = key; return Reflect.getOwnPropertyDescriptor(on, key); },
    get(on, key) { if (typeof key === "string" && !writing && copied !== key && Object.hasOwn(on, key)) note(`teil ${path}#${key}`); copied = null; return on[key]; },
  });
};
