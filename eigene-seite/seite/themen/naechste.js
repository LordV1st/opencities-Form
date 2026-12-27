/** Goes from one thing to the nearest that hasn't been shown yet, and starts over after the last. `from` says how many meters away a spot is. */
export const nearest = () => {
  let seen = [];
  return (list, from) => {
    if (list.every((t) => seen.includes(t.id))) seen = [];
    const next = list.filter((t) => !seen.includes(t.id)).sort((a, b) => from(a.at) - from(b.at))[0];
    seen.push(next.id, ...(next.shared ?? []).map((t) => t.id));
    return next;
  };
};
