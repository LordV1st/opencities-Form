// Keeps how late the trains and buses of Oelde were, on a small server of its own. It asks every five minutes, writes into one file
// (SQLite, which Node brings along) and makes a copy of it every day. It opens no port, so nobody can reach it. README.md says how to set it up.
//   node eigene-seite/verspaetung/sammeln.mjs FOLDER             runs until it is stopped
//   node eigene-seite/verspaetung/sammeln.mjs FOLDER --einmal    asks once
//   node eigene-seite/verspaetung/sammeln.mjs FOLDER --stand     says what it has and where gaps are
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { dayOf } from "../live/gtfs.js";
import { ask } from "./abfragen.js";

const EVERY = 5 * 60_000, NAME = "verspaetung.db";
/** How many daily copies stay. */
const COPIES = 7;
/** A gap is longer than this between two answers, in milliseconds. */
const GAP = 3 * EVERY;

export function open(folder) {
  mkdirSync(folder, { recursive: true });
  const db = new DatabaseSync(join(folder, NAME));
  // With a log beside the file, a power cut harms nothing and someone can read while the program writes.
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  db.exec(readFileSync(new URL("schema.sql", import.meta.url), "utf8"));
  return db;
}

/** What was said for a call itself is never replaced by what is carried on from an earlier one, or by nothing. */
const PUT = `INSERT INTO halt (tag, linie, ziel, ort, plan, nr, plan_an, plan_ab, spaet_an, spaet_ab, genau, entfaellt, gemeldet)
  VALUES (:tag, :linie, :ziel, :ort, :plan, :nr, :plan_an, :plan_ab, :spaet_an, :spaet_ab, :genau, :entfaellt, :gemeldet)
  ON CONFLICT DO UPDATE SET plan_an = excluded.plan_an, plan_ab = excluded.plan_ab, entfaellt = excluded.entfaellt, gemeldet = excluded.gemeldet,
    spaet_an = CASE WHEN ifnull(excluded.genau, -1) >= ifnull(genau, -1) THEN excluded.spaet_an ELSE spaet_an END,
    spaet_ab = CASE WHEN ifnull(excluded.genau, -1) >= ifnull(genau, -1) THEN excluded.spaet_ab ELSE spaet_ab END,
    genau = nullif(max(ifnull(excluded.genau, -1), ifnull(genau, -1)), -1)
  WHERE excluded.gemeldet IS NOT NULL`;
/** Writes one answer, all of it or nothing. */
export function write(db, { lines, stand, fahrten, gemeldet }, now) {
  db.exec("BEGIN");
  try {
    const put = db.prepare(PUT);
    for (const line of lines) put.run(line);
    db.prepare("INSERT OR REPLACE INTO abruf (zeit, stand, fahrten, gemeldet) VALUES (?, ?, ?, ?)").run(now, stand, fahrten, gemeldet);
    db.exec("COMMIT");
  } catch (error) { db.exec("ROLLBACK"); throw error; }
}

/** Asks once and writes what came. A failure is written down too, and the next try comes in five minutes. */
export async function once(db, { plans, now = Date.now(), fetch }) {
  try { const answer = await ask({ plans, now, fetch }); write(db, answer, now); return answer; }
  catch (error) {
    console.error(`${new Date(now).toISOString()} ${error.message}`);
    db.prepare("INSERT OR REPLACE INTO abruf (zeit, fehler) VALUES (?, ?)").run(now, error.message.slice(0, 300));
    return null;
  }
}

/** Makes the copy of a day, unless it is there. It is a whole database that can take the place of the other one. */
export function copy(db, folder, now = Date.now()) {
  const to = join(folder, "sicherung"), file = join(to, `verspaetung-${dayOf(now)}.db`), half = `${file}.neu`;
  if (existsSync(file)) return null;
  mkdirSync(to, { recursive: true });
  rmSync(half, { force: true });
  db.prepare("VACUUM INTO ?").run(half);
  renameSync(half, file);
  for (const old of readdirSync(to).filter((name) => /^verspaetung-\d{8}\.db$/.test(name)).sort().slice(0, -COPIES)) rmSync(join(to, old));
  return file;
}

/** What there is, in words. */
export function report(db, now = Date.now()) {
  const when = (at) => new Date(at).toLocaleString("de-DE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "short" });
  const { n, first, last, bad } = db.prepare("SELECT count(*) n, min(zeit) first, max(CASE WHEN fehler IS NULL THEN zeit END) last, count(fehler) bad FROM abruf").get();
  if (!n) return "Noch keine Abfrage.";
  const good = db.prepare("SELECT zeit FROM abruf WHERE fehler IS NULL ORDER BY zeit").all().map((r) => r.zeit), edges = [first, ...good, now];
  const gaps = edges.slice(1).flatMap((to, i) => (to - edges[i] > GAP ? [`  ${when(edges[i])} bis ${when(to)}`] : []));
  const days = db.prepare("SELECT tag, count(*) halte, count(genau) bekannt, sum(entfaellt) weg, sum(max(ifnull(spaet_an, 0), ifnull(spaet_ab, 0)) >= 360) spaet FROM halt GROUP BY tag ORDER BY tag DESC LIMIT 14").all();
  return [`${n} Abfragen seit ${when(first)}, davon ${bad} ohne Antwort. Letzte Antwort: ${last ? when(last) : "keine"}.`,
    gaps.length ? `Lücken von mehr als ${GAP / 60_000} Minuten:\n${gaps.slice(-20).join("\n")}` : `Keine Lücke von mehr als ${GAP / 60_000} Minuten.`,
    ...days.map((d) => `${d.tag}: ${d.halte} Halte, von ${d.bekannt} ist etwas bekannt, ${d.spaet} mindestens 6 Minuten zu spät, ${d.weg} entfallen`)].join("\n");
}

async function main([folder, way]) {
  if (!folder || folder.startsWith("--") || (way && !["--einmal", "--stand"].includes(way))) { console.error("node sammeln.mjs FOLDER [--einmal | --stand]"); process.exitCode = 1; return; }
  const db = open(folder), plans = new Map();
  if (way === "--stand") console.log(report(db));
  else if (way === "--einmal") { const answer = await once(db, { plans }); if (answer) console.log(`${answer.lines.length} Halte von ${answer.fahrten} Fahrten, ${answer.gemeldet} davon mit Echtzeit`); else process.exitCode = 1; }
  else {
    const stop = new AbortController();
    for (const name of ["SIGTERM", "SIGINT"]) process.once(name, () => stop.abort());
    console.log(`Sammelt in ${join(folder, NAME)}`);
    while (!stop.signal.aborted) {
      await once(db, { plans });
      // A full disk must not end the program, because it could still write later.
      try { const file = copy(db, folder); if (file) console.log(`Kopie: ${file}`); } catch (error) { console.error(`Keine Kopie: ${error.message}`); }
      await new Promise((done) => { const timer = setTimeout(end, EVERY - (Date.now() % EVERY)); function end() { clearTimeout(timer); stop.signal.removeEventListener("abort", end); done(); } stop.signal.addEventListener("abort", end); if (stop.signal.aborted) end(); });
    }
  }
  db.close();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
