// The land-use plans of Oelde, from the town's open data, and the words for them. It works without the page, so it can be tested.
import { number } from "./bau.js";

export const PAGE = "https://www.o-sp.de/oelde/";
/** What the two kinds are called, and how the town says that one of them counts. */
export const KINDS = { b: { name: "Bebauungsplan", short: "Bebauung", counts: "in Kraft" }, f: { name: "Flächennutzungsplan", short: "Flächennutzung", counts: "wirksam" } };
/** What a step means. Only the ones that say little by themselves. */
const STEPS = [
  [/^(Aufstellungs|Einleitungs)beschluss/, "Damit hat das Verfahren begonnen. Was am Ende gilt, steht noch nicht fest."],
  [/^Landesplanerische Anfrage/, "Die Stadt lässt prüfen, ob die Änderung zu den Zielen des Landes passt."],
  [/^(Frühzeitige |Erneute )?Beteiligung der Öffentlichkeit/, "In diesem Schritt können alle den Entwurf ansehen und sich dazu äußern."],
];

const day = (d) => new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
const base = (p) => (p.kind === "f" ? "Flächennutzungsplan" : `${p.village ? `${p.village} ` : ""}Nr. ${p.nr} „${p.name}“`);
/** What a plan is called: "Nr. 42 „Unterführung Warendorfer Straße“", with the change after it. */
export const titleOf = (p) => (/Flächennutzungsplan/.test(p.change) ? p.change : [base(p), p.change].filter(Boolean).join(", "));
/** Plans and their changes belong together. */
const family = (p) => `${p.kind} ${p.village ?? ""} ${p.nr}`;
/** The newest first. The few that count without a date are from the last years. */
const younger = (a, b) => (b.since ?? "9999").localeCompare(a.since ?? "9999") || b.id - a.id;

/** The map goes on a little beyond its reach, in meters. */
const BEYOND = 300;
/** A few changes have parts at both ends of the town. Then people see the largest part, and not the whole town from the sky. In meters. */
const SCATTERED = 2500;
const sizeOf = (hectares) => (hectares < 1 ? `etwa ${number(hectares * 1e4)} m²` : `etwa ${number(hectares, hectares < 10 ? 1 : 0)} Hektar`);

/** Reads plaene.json for a map: only what lies on it, in the order in which plans count where they lie over each other. What the town still works on comes first, and what takes back a part of another plan last. */
export function plansOf({ plans }, { center, reach }) {
  const wide = 111320 * Math.cos((center[0] * Math.PI) / 180), order = { running: 0, valid: 1, repeal: 2 };
  return plans.flatMap(({ rings = [], ...plan }) => {
    plan.parts = rings.length;
    const drawn = rings.map((steps) => { const ring = []; let [n, e] = [0, 0]; for (let i = 0; i < steps.length; i += 2) ring.push([center[0] + (n += steps[i]) / 1e6, center[1] + (e += steps[i + 1]) / 1e6]); return ring; })
      .filter((ring) => ring.every(([lat, lon]) => Math.max(Math.abs(lat - center[0]) * 111320, Math.abs(lon - center[1]) * wide) <= reach + BEYOND));
    if (!drawn.length) return plan.everywhere ? [{ ...plan, title: titleOf(plan), rings: [] }] : [];
    const boxOf = (points) => { const [s, n, w, e] = [[0, Math.min], [0, Math.max], [1, Math.min], [1, Math.max]].map(([k, pick]) => points.reduce((m, p) => pick(m, p[k]), points[0][k])); return { at: [(s + n) / 2, (w + e) / 2], across: Math.max((n - s) * 111320, (e - w) * wide) }; };
    const whole = boxOf(drawn.flat()), seen = whole.across > SCATTERED ? drawn.map(boxOf).reduce((a, b) => (b.across > a.across ? b : a)) : whole;
    return [{ ...plan, title: titleOf(plan), rings: drawn, ...seen }];
  }).sort((a, b) => order[a.state] - order[b.state] || younger(a, b));
}

/** In a few words, whether a plan counts. `gone` is the one that took it back at the spot people ask about. */
export const stateOf = (p, gone) => (p.state === "running" ? "im Verfahren" : p.state === "repeal" ? `hier aufgehoben seit ${day(p.since)}` : gone ? `hier aufgehoben seit ${day(gone.since)}` : `${KINDS[p.kind].counts}${p.since ? ` seit ${day(p.since)}` : ""}`);
/** The last step of a plan that the town still works on. */
export const stepOf = (p) => (p.begun ? (/beschluss$/.test(p.step) ? `${p.step} vom ${day(p.begun)}` : `${p.step}, begonnen am ${day(p.begun)}`) : p.step);
const meaning = (p) => STEPS.find(([step]) => step.test(p.step))?.[1];

/** What people read about the plans at one spot: the one that counts first there, and what else lies there. Older plans go below newer ones, and those that no longer count come last. */
export function here(found) {
  const repeals = found.filter((p) => p.state === "repeal"), goneBy = (p) => (p.state === "valid" && !p.change ? repeals.find((r) => family(r) === family(p) && r.since >= p.since) : undefined);
  // The plan it takes a part of back says it already.
  const all = found.filter((p) => p.state !== "repeal" || !found.some((q) => goneBy(q) === p)).map((plan) => ({ plan, gone: goneBy(plan) }));
  return [...all.filter((x) => !x.gone && x.plan.state !== "repeal"), ...all.filter((x) => x.gone || x.plan.state === "repeal")];
}
/** The changes of a plan, or for a change the plan it belongs to and its other changes. */
export const kinOf = (plan, plans) => (plan.kind === "f" ? [] : plans.filter((p) => p !== plan && family(p) === family(plan)));

/** The card of a plan. `beside` is what else lies there, `kin` what belongs to it, and `twin` the zoning plan for the same ground. */
export function cardOf({ plan: p, gone, beside = [], kin = [], twin }) {
  const kind = p.kind === "f" ? (/^Berichtigung/.test(p.change) ? "Berichtigung des Flächennutzungsplans" : "Änderung des Flächennutzungsplans") : `${p.own ? "Vorhabenbezogener " : ""}Bebauungsplan${p.change ? ", Änderung" : ""}`, state = stateOf(p, gone);
  return {
    name: p.title, note: p.state === "running" ? meaning(p) : undefined,
    rows: [["Art", kind], ["Stand", state], ...(p.state === "running" ? [["Schritt", stepOf(p)]] : []), ["Fläche", `${sizeOf(p.hectares)}${p.parts > 1 ? ` in ${p.parts} Teilen` : ""}`], ...(twin ? [["Zusammen mit", titleOf(twin)]] : [])],
    link: `${PAGE}plan?pid=${p.id}`, told: beside.length ? ["Hier liegen auch", beside] : kin.length ? ["Dazu gehören", kin.map((plan) => ({ plan }))] : null,
    foot: `Nur zur Information, nicht verbindlich. ${beside.some((b) => b.plan.state === "valid" && !b.gone) ? "Wo Pläne übereinander liegen, gilt in der Regel der neueste. " : ""}Auskunft gibt die Stadt Oelde.`,
  };
}

/** What the search finds: every plan once, and what the town works on. Its changes are on its card. */
export const found = (plans) => plans.filter((p) => p.at && (p.state === "running" || (p.kind === "b" && p.state === "valid" && !p.change))).map((p) => ({ name: `${p.kind === "b" ? "Bebauungsplan " : ""}${p.title}`, kind: p.state === "running" ? "im Verfahren" : KINDS[p.kind].counts, inside: String(p.id), lat: p.at[0], lon: p.at[1] }));
