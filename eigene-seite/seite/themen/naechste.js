/** Goes from one thing to the nearest that hasn't been shown yet, and starts over after the last. `from` says how many meters away a spot is. */
export const nearest = () => {
  let seen = [];
  return (list, from) => {
    if (list.every((t) => seen.includes(t.id))) seen = [];
    // Some lists have thousands of things, so each is only measured once.
    let next, least = Infinity;
    for (const t of list) if (!seen.includes(t.id)) { const far = from(t.at); if (far < least) { next = t; least = far; } }
    seen.push(next.id, ...(next.shared ?? []).map((t) => t.id));
    return next;
  };
};
