// Routes for cycling and walking: the panel with a line for each one, the card of a route or a numbered junction, and
// their entries in the search. Everything of this layer is in this file, and it works without the page, so it can be tested.

const make = (tag, text = "", set = {}) => Object.assign(document.createElement(tag), { textContent: text }, set);
const km = (n, digits = 1) => `${n.toLocaleString("de-DE", { maximumFractionDigits: digits })}\u00a0km`;
export const KINDS = [["bike", "Rad"], ["foot", "Wandern"]];

/** What a route is called: "X22 Münster–Lippstadt". */
export const nameOf = (t) => (t.ref ? `${t.ref} ${t.name}` : t.name);
/** What kind of route it is, in the words of the search. */
const kindOf = (t) => (t.kind === "bike" ? "Radroute" : t.kind === "net" ? "Radwege" : t.whole ? "Rundwanderweg" : t.ref ? "Fernwanderweg" : "Wanderweg");
/** How long a route is. Most go on beyond the map, and only the part on it is known. */
export const lengthOf = (t) => (t.whole ? `${km(t.km)} lang` : `${km(t.km, 0)} auf dieser Karte`);

/** The card of a route or a junction. */
export function card(t, routes) {
  if (t.next) return { name: `Knotenpunkt ${t.ref}`, what: `Nummeriertes Schild im Radnetz. Die nächsten: ${t.next.map(([ref, far, town]) => `${ref}${town === "Oelde" ? "" : ` in ${town}`} (${km(far)})`).join(", ")}` };
  if (t.kind === "net") return { name: t.name, what: `Mit roten Pfeilen beschildert, alle zusammen ${lengthOf(t)}` };
  const along = t.beside.map((id) => nameOf(routes.find((r) => r.id === id)));
  return { name: nameOf(t), what: `${kindOf(t)}, ${lengthOf(t)}${along.length ? ` · Hier auf demselben Weg: ${along.join(", ")}` : ""}` };
}

/** What the search finds. Each entry has the id that the map knows it by. */
export const found = ({ routes, nodes }) => [
  ...routes.filter((t) => t.kind !== "net").map((t) => ({ name: nameOf(t), kind: kindOf(t), trail: t.id })),
  ...nodes.map((n) => ({ name: `Knotenpunkt ${n.ref}`, kind: "Radnetz", trail: n.ref })),
];

/**
 * The button, the panel and the card. The page lends what it has: `city` gives the map, `inform` fills the card, `quiet`
 * closes it, `others` closes every other layer, and `glide` flies to a view.
 */
export function toursOf({ button, panel, city, inform, quiet, others, glide, hint }) {
  let kind = "bike";
  const close = () => { panel.hidden = true; button.setAttribute("aria-expanded", "false"); };
  /** Flies to all of a route, or to a junction, and lifts it out. */
  const visit = (id) => {
    const { routes, nodes, on } = city().trails(), t = routes.find((r) => r.id === id), n = nodes.find((x) => x.ref === id), is = t?.kind === "foot" ? "foot" : "bike";
    if (!t && !n) return;
    others();
    kind = is;
    if (on !== is) city().trails({ show: is });
    button.setAttribute("aria-pressed", "true");
    if (n) glide({ at: n.at, facing: 0, distance: 420, rise: 0.8, lift: 5 }); else glide({ at: t.at, facing: 0, distance: Math.max(1200, t.across * (innerWidth < innerHeight ? 1.75 : 1.15)), rise: 1.05, lift: 5 });
    city().trails({ choose: id });
  };
  const show = (next = kind) => {
    kind = next;
    quiet(); others();
    const { routes, nodes, chosen } = city().trails({ show: kind }), list = routes.filter((t) => (kind === "foot") === (t.kind === "foot"));
    panel.querySelector(".two").replaceChildren(...KINDS.map(([key, name]) => { const b = make("button", name, { onclick: () => { city().trails({ choose: null }); show(key); } }); b.setAttribute("aria-pressed", key === kind); return b; }));
    panel.querySelector("ul").replaceChildren(...list.map((t) => {
      const li = make("li"), b = make("button", "", { onclick: () => visit(t.id) }), dot = make("i");
      dot.style.background = t.color;
      b.setAttribute("aria-pressed", t.id === chosen);
      b.append(dot, make("span", nameOf(t)), make("small", km(t.km, t.whole ? 1 : 0)));
      li.append(b);
      return li;
    }));
    panel.querySelector("p").textContent = kind === "bike" ? `Länge auf dieser Karte. Rote Schilder sind die ${nodes.length} Knotenpunkte.` : "Länge auf dieser Karte.";
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-pressed", "true");
    hint();
  };
  /** Takes all lines and signs away again. */
  const dim = () => { close(); city()?.trails({ show: null }); button.setAttribute("aria-pressed", "false"); };
  button.onclick = () => {
    if (!panel.hidden) return dim();
    // Houses hide the ground from the side, so the view rises over the same spot.
    if (!city().trails().on) { const { at, distance, rise, angle } = city().gaze().goal; if (rise < 0.8) glide({ at, facing: (-angle * 180) / Math.PI, distance: Math.max(1500, distance), rise: 0.95, lift: 5 }); }
    show();
  };
  panel.querySelector(":scope > button").onclick = close;
  return { show, visit, close, dim, /** Someone tapped a route or a junction, or let it go. */ onTrail: (t) => { if (t) inform(card(t, city().trails().routes)); else quiet(); } };
}
