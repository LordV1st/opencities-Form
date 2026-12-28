// Which street someone stands on, for whoever walks through the city. Works without the page, so it can be tested.

/** The streets that have a name. `facts` is what `city.roadFacts()` gives: lines in half meters from the middle of the map, bridges with a height too. */
export function named(facts) {
  const of = (lines, about, step) => lines.flatMap(([wide, ...line], i) => {
    const name = about(i)?.name;
    if (!name) return [];
    const points = [];
    for (let k = 0; k + 1 < line.length; k += step) points.push([line[k] / 2, -line[k + 1] / 2]);
    return [{ name, half: wide / 2, points }];
  });
  return facts ? [...of(facts.roads, facts.road, 2), ...of(facts.decks, facts.deck, 3)] : [];
}

/** The name of the street at a spot, in meters east and south of the middle, or the nearest one up to so many meters beside it. */
export function streetAt(streets, { x, z }, most = 30) {
  let best = "", near = most;
  for (const { name, half, points } of streets) for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], dx = points[i][0] - ax, dz = points[i][1] - az;
    if (Math.min(ax, ax + dx) - x > near + half || x - Math.max(ax, ax + dx) > near + half) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), far = Math.hypot(ax + dx * t - x, az + dz * t - z) - half;
    if (far < near) { near = far; best = name; }
  }
  return best;
}
