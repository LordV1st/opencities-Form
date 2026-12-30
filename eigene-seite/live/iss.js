// The way of the International Space Station for the next day and a half, as NASA itself works it out for everybody, with every push
// of its engines. The page finds out from it when the station goes over Oelde, so nobody has to say where they are.

const HOME = "https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt";
/** How far ahead the page can look, and how far back, in milliseconds. */
const AHEAD = 36 * 3_600_000, BACK = 15 * 60_000;
/** The time as the file writes it, up to the minute. Its lines stand in the order of time. */
const stamp = (when) => new Date(when).toISOString().slice(0, 16);

/** The spots of the station between two moments, see `stationFrom` in seite/gestirne.js. The file has two weeks of them, so this looks only at the lines that it needs. */
export function trackOf(text, now) {
  if (!/REF_FRAME\s*=\s*EME2000/.test(text) || !/TIME_SYSTEM\s*=\s*UTC/.test(text)) throw new Error("not the file that it was");
  const first = text.lastIndexOf("COMMENT"), last = stamp(now + AHEAD), day = text.indexOf(`\n${stamp(now - BACK).slice(0, 13)}`, first);
  const spots = [];
  let from = 0;
  for (let at = day; at >= 0 && at < text.length - 1;) {
    const end = text.indexOf("\n", at + 1), line = text.slice(at + 1, end < 0 ? undefined : end).trim();
    at = end;
    if (line.slice(0, 16) > last) break;
    const [time, ...n] = line.split(/\s+/), when = Date.parse(`${time}Z`), values = n.map(Number);
    if (values.length !== 6 || !Number.isFinite(when) || !values.every(Number.isFinite)) continue;
    from ||= when;
    // At a push of the engines the same moment can be there twice.
    if (spots.length && (when - from) / 1000 <= spots.at(-1)[0]) spots.pop();
    spots.push([(when - from) / 1000, ...values.map((v, i) => Math.round(v * (i < 3 ? 10 : 10_000)))]);
  }
  if (spots.length < 60) throw new Error("no spots for now");
  return { from, spots };
}

export const iss = {
  // NASA writes a new file every few days, and the answer reaches a day and a half ahead.
  every: 3 * 3600, keep: 24 * 3600,
  about: `Internationale Raumstation: ihre Bahn für die nächsten anderthalb Tage, veröffentlicht von der <a href="https://www.nasa.gov/" rel="noopener">NASA</a>. Abgefragt wird immer dieselbe Datei, nie Ihr Standort. Die Karte fragt danach erst, wenn jemand „Umsehen“ öffnet`,
  credit: { name: "NASA, Bahndaten der Internationalen Raumstation", url: "https://www.nasa.gov/spot-the-station/", license: "Public domain", used: "Wo die Raumstation am Himmel über Oelde steht und wann sie darüber zieht" },
  load: async (get, now) => trackOf(await get(HOME, { as: "text" }), now),
};
