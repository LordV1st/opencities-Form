// Which way streams run. The map draws a stream from its source to its mouth, but many ditches were drawn the other way around,
// or in one line over a hill. The bed in the laser scan decides, and where it is too flat to tell, the map does.

import { metersFrom } from "./geo.mjs";

/** By how many meters the water has to climb less before a whole line is turned around, or only a part of it. */
const WHOLE = 0.25, PART = 0.6;
/** The same for a part that begins where the map's own lines run against each other. */
const KNOWN = 0.25;
/** Fewer steps than this go with their neighbors, such as a pipe between two heights that don't fit. */
const CLOSE = 4;
/** How far a cut moves along its line to a spot where another line joins, in meters. The water runs out there, or in. */
const JOINT = 12;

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
 * Says for each step along a strand whether the water runs `down` the strand there, or back. `rise` is how much higher the bed is after the step,
 * `along` whether the map's line runs the same way as the strand, and `sure` whether the map is known to be right (true) or wrong (false).
 * The water climbs as little as it can, but every doubt about the map costs something too.
 */
function steer(steps) {
  const doubt = WHOLE / steps.length, back = [];
  // What it costs to run along the strand so far, and back.
  let cost = [0, 0];
  steps.forEach(({ rise, along, sure }, i) => {
    const turn = steps[i - 1]?.along === along ? PART : KNOWN;
    back.push([0, 1].map((k) => (cost[1 - k] + turn < cost[k] ? 1 - k : k)));
    cost = [rise, -rise].map((climb, k) => { const wrong = (k === 0) !== along; return Math.min(cost[k], cost[1 - k] + turn) + Math.max(0, climb) + (wrong ? doubt : 0) + (sure === wrong ? 1e6 : 0); });
  });
  let k = cost[1] < cost[0] ? 1 : 0;
  for (let i = steps.length - 1; i >= 0; i--) { steps[i].down = k === 0; k = back[i][k]; }
}

/** Lets a few steps that run apart from the others go with the longer run before them, or with the first one at the start. */
function settle(steps) {
  const runs = [], long = (run) => run.length >= CLOSE || run.some((s) => s.sure !== undefined);
  for (const s of steps) if (runs.at(-1)?.[0].down === s.down) runs.at(-1).push(s); else runs.push([s]);
  let { down } = (runs.find(long) ?? runs.reduce((a, b) => (b.length > a.length ? b : a)))[0];
  for (const run of runs) if (long(run)) ({ down } = run[0]); else for (const s of run) s.down = down;
}

/** A way as one or more pieces that each run downhill. `parts` lists { to, wrong }: how far along the way a piece reaches, from 0 to 1, and whether the map has it the wrong way around. `joined` says whether other ways meet at a node. */
function pieces(way, parts, joined) {
  const { geometry: g } = way, flat = metersFrom([g[0].lat, g[0].lon]), points = [];
  let long = 0;
  g.map(({ lat, lon }) => flat([lat, lon])).forEach(([x, y], i, all) => { if (i) long += Math.hypot(x - all[i - 1][0], y - all[i - 1][1]); points.push({ n: way.nodes[i], p: g[i], at: long }); });
  let from = points[0];
  return parts.map(({ to, wrong }, k) => {
    let end = points.at(-1);
    if (k < parts.length - 1) {
      const at = to * long, i = Math.max(1, points.findIndex((q) => q.at >= at)), a = points[i - 1], b = points[i], t = (at - a.at) / (b.at - a.at || 1);
      const [joint] = points.slice(1, -1).filter((q) => q.at > from.at && Math.abs(q.at - at) < JOINT && joined(q.n)).sort((p, q) => Math.abs(p.at - at) - Math.abs(q.at - at));
      end = joint ?? { n: `${way.id}/${k}`, p: { lat: a.p.lat + (b.p.lat - a.p.lat) * t, lon: a.p.lon + (b.p.lon - a.p.lon) * t }, at };
    }
    const all = [from, ...points.filter(({ at }) => at > from.at && at < end.at), end];
    if (wrong) all.reverse();
    from = end;
    return { ...way, nodes: all.map(({ n }) => n), geometry: all.map(({ p }) => p) };
  });
}

/** Whether the map draws a way toward a compass direction. */
const heads = ({ geometry: g }, toward) => { const [east, north] = metersFrom([g[0].lat, g[0].lon])([g.at(-1).lat, g.at(-1).lon]), turn = (toward * Math.PI) / 180; return east * Math.sin(turn) + north * Math.cos(turn) > 0; };

/**
 * Turns the map's ways around where the water runs the other way, and cuts one in two at the top of a hill or the bottom of a dip.
 * `beds` holds the height of the open bed at spots along each way, as [how far along from 0 to 1, height]. A pipe has none.
 * `currents` lists { id, toward } from place.json: the compass direction in which the water runs, where neither the scan nor the map gets it right.
 * `stuck` lists { at, ways } for each spot where all the water runs in, or where three or more meet and it runs away to all of them.
 */
export function turnDownhill(ways, beds, currents = []) {
  const known = new Map(currents.map(({ id, toward }) => [id, toward])), parts = new Map();
  for (const strand of strandsOf(ways)) {
    let last;
    const steps = strand.flatMap(({ way, along }) => {
      const id = `w${way.id}`, sure = known.has(id) ? heads(way, known.get(id)) : undefined, run = [...(beds.get(way.id) ?? [])];
      if (!run.length) return [{ way, along, sure, rise: 0, to: 1 }];
      if (!along) run.reverse();
      return run.map(([at, high], i) => { const rise = high - (last ?? high); last = high; return { way, along, sure, rise, /** How far along the way the step reaches, as the map draws it. */ to: along ? at : (run[i - 1]?.[0] ?? 1) }; });
    });
    steer(steps);
    settle(steps);
    for (const { way, along } of strand) {
      const own = steps.filter((s) => s.way === way);
      settle(own);
      if (!along) own.reverse();
      parts.set(way, own.flatMap(({ to, down }, i) => (own[i + 1]?.down === down ? [] : [{ to, wrong: down !== along }])));
    }
  }
  const met = meetings(ways), found = ways.flatMap((w) => pieces(w, parts.get(w), (n) => met.get(n).length > 1));
  const stuck = [...meetings(found).values()].filter((all) => all.every(({ end }) => end !== null && end === all[0].end) && all.length > (all[0].end ? 1 : 2));
  return {
    ways: found, turned: ways.filter((w) => parts.get(w).every((p) => p.wrong)).length, parted: ways.filter((w) => parts.get(w).length > 1).length,
    stuck: stuck.map((all) => { const { way, end } = all[0], { lat, lon } = way.geometry.at(end ? -1 : 0); return { at: [lat, lon], ways: [...new Set(all.map((m) => `w${m.way.id}`))] }; }),
  };
}
