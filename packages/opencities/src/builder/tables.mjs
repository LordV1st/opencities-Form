// The tables of a GTFS feed: their lines, times and days. Needs no packages, so a script can use it without installing any.

/** One line of a CSV file. */
export function cells(line) {
  if (!line.includes('"')) return line.split(",");
  const out = [];
  let word = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) { if (c !== '"') word += c; else if (line[i + 1] === '"') { word += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ",") { out.push(word); word = ""; } else word += c;
  }
  return [...out, word];
}
/** Seconds after midnight, null where the feed names no time and NaN where it isn't one. Some feeds leave out the seconds. */
export function seconds(t) {
  if (!t) return null;
  if (!/^\d{1,2}:[0-5]\d(:[0-5]\d)?$/.test(t)) return NaN;
  const [h, m, s = 0] = t.split(":").map(Number);
  return h * 3600 + m * 60 + s;
}

/** The services that run on a day such as 2027-01-12. */
export function runsOn(day, weeks, exceptions) {
  const date = day.replaceAll("-", ""), name = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date(`${day}T12:00:00Z`).getUTCDay()], runs = new Set();
  for (const w of weeks) if (w[name] === "1" && w.start_date <= date && date <= w.end_date) runs.add(w.service_id);
  for (const e of exceptions) if (e.date === date) { if (e.exception_type === "1") runs.add(e.service_id); else runs.delete(e.service_id); }
  return runs;
}
