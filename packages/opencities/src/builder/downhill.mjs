// Which way streams run. The map draws a stream from its source to its mouth, but many ditches were drawn the other way around,
// or in one line over a hill. The bed in the laser scan decides, and where it is too flat to tell, the map does.

/** By how many meters the water has to climb less before a whole line is turned around, or only a part of it. */
const WHOLE = 0.25, PART = 0.6;
/** The same for a part that begins where the map's own lines run against each other. */
const KNOWN = 0.25;
/** Fewer steps than this go with their neighbors, such as a pipe between two heights that don't fit. */
const CLOSE = 4;

/** Which end of a way a node is: 0 for its start, 1 for its end, or null in between. */
const endOf = (way, i) => (i === 0 ? 0 : i === way.nodes.length - 1 ? 1 : null);
/** The ways that touch at each node. */
function meetings(ways) {
  const met = new Map();
  for (const way of ways) way.nodes.forEach((n, i) => { const l = met.get(n), one = { way, end: endOf(way, i) }; if (l) l.push(one); else met.set(n, [one]); });
  return met;
}

/** Lines that carry on from each other, whichever way each was drawn, as lists of { way, along }. Where several meet, only two with the same name do. */
export function strandsOf(ways) {
  const next = new Map(ways.map((w) => [w, [null, null]])), used = new Set(), out = [];
  for (const all of meetings(ways).values()) for (const name of all.length === 2 ? [null] : new Set(all.map(({ way }) => way.tags.name).filter(Boolean))) {
    const [a, b, more] = name ? all.filter(({ way }) => way.tags.name === name) : all;
    if (b && !more && a.way !== b.way && a.end !== null && b.end !== null) { next.get(a.way)[a.end] = b; next.get(b.way)[b.end] = a; }
  }
  // Rings have no first line, so they come last and begin anywhere.
  for (const way of [...ways.filter((w) => next.get(w).includes(null)), ...ways]) {
    const strand = [];
    for (let at = { way, end: next.get(way)[0] ? 1 : 0 }; at && !used.has(at.way); at = next.get(at.way)[1 - at.end]) { used.add(at.way); strand.push({ way: at.way, along: at.end === 0 }); }
    if (strand.length) out.push(strand);
  }
  return out;
}

/**
 * Says for each step along a strand whether the water runs against the map there. `rise` is how much higher the bed is after the step, `along` whether
 * the map's line runs the same way as the strand, and `sure` whether the map is known to be right (true) or wrong (false).
 * The water climbs as little as it can, but every doubt about the map costs something too.
 */
export function against(steps) {
  const doubt = WHOLE / steps.length, back = [];
  let cost = [0, 0], was;
  // Two ways to run: along the strand, and back.
  for (const { rise, along, sure } of steps) {
    const turn = was === undefined || was === along ? PART : KNOWN, from = [0, 1].map((k) => (cost[1 - k] + turn < cost[k] ? 1 - k : k));
    cost = [rise, -rise].map((climb, k) => { const wrong = (k === 0) !== along; return cost[from[k]] + (from[k] === k ? 0 : turn) + Math.max(0, climb) + (wrong ? doubt : 0) + (sure === wrong ? 1e6 : 0); });
    back.push(from);
    was = along;
  }
  let k = cost[1] < cost[0] ? 1 : 0;
  const out = [];
  for (let i = back.length - 1; i >= 0; i--) { out.unshift((k === 0) !== steps[i].along); k = back[i][k]; }
  return out;
}

/** Lets a few steps that run apart from the others go with what comes before them, or after them at the start. */
function settle(steps) {
  const runs = [];
  for (const s of steps) { const down = s.along !== s.wrong; if (runs.at(-1)?.down === down) runs.at(-1).steps.push(s); else runs.push({ down, steps: [s] }); }
  runs.forEach((run, i) => {
    const near = runs[i - 1] ?? runs[i + 1];
    if (!near || run.steps.length >= CLOSE || run.steps.some((s) => s.sure !== undefined)) return;
    run.down = near.down;
    for (const s of run.steps) s.wrong = s.along !== near.down;
  });
}

/** A way as one or more pieces that each run downhill. `parts` lists { to, wrong }: how far along the way a piece reaches, from 0 to 1, and whether the map has it the wrong way around. */
function pieces(way, parts) {
  const { nodes, geometry } = way, flat = Math.cos((geometry[0].lat * Math.PI) / 180), far = [0];
  geometry.slice(1).forEach((p, i) => far.push(far[i] + Math.hypot(p.lat - geometry[i].lat, (p.lon - geometry[i].lon) * flat)));
  const out = [];
  let from = { n: nodes[0], p: geometry[0], at: 0 };
  for (const [k, { to, wrong }] of parts.entries()) {
    const at = to * far.at(-1), i = Math.max(1, far.findIndex((f) => f >= at - 1e-12)), t = (at - far[i - 1]) / (far[i] - far[i - 1] || 1), a = geometry[i - 1], b = geometry[i];
    const end = k === parts.length - 1 ? { n: nodes.at(-1), p: b, at: far.at(-1) } : { n: `${way.id}/${k}`, p: { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t }, at };
    const inner = far.flatMap((f, j) => (f > from.at && f < end.at && j < far.length - 1 ? [{ n: nodes[j], p: geometry[j] }] : [])), all = [from, ...inner, end];
    if (wrong) all.reverse();
    out.push({ ...way, nodes: all.map(({ n }) => n), geometry: all.map(({ p }) => p) });
    from = end;
  }
  return out;
}

/** Whether the map draws a way toward a compass direction. */
const heads = ({ geometry: g }, toward) => Math.cos(((toward - (Math.atan2((g.at(-1).lon - g[0].lon) * Math.cos((g[0].lat * Math.PI) / 180), g.at(-1).lat - g[0].lat) * 180) / Math.PI) * Math.PI) / 180) > 0;

/**
 * Turns the map's ways around where the water runs the other way, and cuts one in two at the top of a hill or the bottom of a dip.
 * `beds` holds the height of the open bed at spots along each way, as [how far along from 0 to 1, height]. A pipe has none.
 * `currents` lists { id, toward } from place.json: the compass direction in which the water runs, where neither the scan nor the map gets it right.
 * `stuck` are the nodes where three or more meet and the water of all of them runs in, or of none.
 */
export function downhill(ways, beds, currents = []) {
  const known = new Map(currents.map(({ id, toward }) => [id, toward])), parts = new Map();
  for (const strand of strandsOf(ways)) {
    let last;
    const steps = strand.flatMap(({ way, along }) => {
      const own = beds.get(way.id) ?? [], sure = known.has(`w${way.id}`) ? heads(way, known.get(`w${way.id}`)) : undefined;
      if (!own.length) return [{ way, along, sure, rise: 0 }];
      return (along ? own : [...own].reverse()).map(([at, high], i) => { const step = { way, along, sure, rise: high - (last ?? high), /** Where on the way the step begins. */ at: i ? (along ? own[i - 1] : own[own.length - i])[0] : along ? 0 : 1 }; last = high; return step; });
    });
    against(steps).forEach((wrong, i) => { steps[i].wrong = wrong; });
    settle(steps);
    for (const { way, along } of strand) {
      const own = steps.filter((s) => s.way === way);
      settle(own);
      if (!along) own.reverse();
      // A piece ends where the next one begins, which against the strand is where the step before it began.
      parts.set(way, own.flatMap((s, i) => (i + 1 < own.length && own[i + 1].wrong === s.wrong ? [] : [{ to: i + 1 === own.length ? 1 : along ? own[i + 1].at : s.at, wrong: s.wrong }])));
    }
  }
  const stuck = [...meetings(ways)].filter(([, all]) => all.length > 2 && all.every(({ end }) => end !== null) && new Set(all.map(({ way, end }) => (end ? parts.get(way).at(-1) : parts.get(way)[0]).wrong === (end === 1))).size === 1).map(([node]) => node);
  return { ways: ways.flatMap((w) => pieces(w, parts.get(w))), turned: ways.filter((w) => parts.get(w).every((p) => p.wrong)).length, parted: ways.filter((w) => parts.get(w).length > 1).length, stuck };
}
