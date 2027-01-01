// The railway from Hamm to Bielefeld, on which Oelde lies, and the trains that pass through without a stop.

/** Where a train stops before or after it passes through Oelde. The page shows nothing of these stations. */
export const AROUND = ["Hamm", "Gütersloh", "Bielefeld"];
const FROM_WEST = ["Hamm", "Oelde", "Clarholz", "Gütersloh", "Bielefeld"];
/** Whether a train goes east, from the names of the stations it comes to, one after the other. Unknown when there is only one. */
export const goesEast = (stations) => { const by = FROM_WEST.indexOf(stations.at(-1)) - FROM_WEST.indexOf(stations[0]); return by ? by > 0 : undefined; };

/** When a train passes through Oelde, from its times in Hamm and in Gütersloh or Bielefeld. */
export function passageOf(a, b) {
  // Distances along the line from Hamm to Minden, which has the number 1700: 176.4, 146.2, 126.9 and 109.5 km.
  const fraction = 30.2 / (b.station === "Gütersloh" ? 49.5 : 66.9);
  const plan = Math.round(a.plan + fraction * (b.plan - a.plan));
  const da = a.at - a.plan, db = b.at - b.plan;
  const delay = a.predicted && b.predicted ? da + fraction * (db - da) : da || db;
  return { line: a.line, east: !a.arrival, plan, at: plan + Math.round(delay), predicted: a.predicted || b.predicted };
}
/** The same for the events of a single train. */
export function between(events) {
  const at = (...names) => names.map((name) => events.filter((e) => e.station === name)).find((found) => found.length) ?? [];
  const hamm = at("Hamm"), other = at("Gütersloh", "Bielefeld");
  if (!hamm.length || !other.length) return null;
  const east = hamm[0].plan < other[0].plan, a = hamm.find((e) => e.arrival !== east), b = other.find((e) => e.arrival === east);
  return a && b ? passageOf(a, b) : null;
}
/** Adds a train to those that pass through. Two parts of one train, which go on to different towns, are in a timetable as two. */
export function couple(list, passage) {
  const same = list.find((p) => p.east === passage.east && p.plan === passage.plan);
  if (!same) list.push(passage);
  else if (!same.line.split(" / ").includes(passage.line)) same.line += ` / ${passage.line}`;
}
