import { make } from "../bau.js";
import { cardOf, found, here, KINDS, kinOf, PAGE, plansOf, stateOf, stepOf } from "../plaene.js";

/** Blue counts, orange is still being made. The two stay apart without color vision too, because orange is much lighter. */
const LOOKS = { valid: { color: "#2f6fd6", much: 0.26, line: "#174a9c" }, running: { color: "#ff9a1f", much: 0.62, line: "#a34700" }, repeal: { color: "#2f6fd6", much: 0 } };
let file = null, /** All plans on this map, once they are here. */ plans = [], on = false, kind = "b", /** The plan of each area on the map. */ owners = [], read = "";
// `bauen.mjs` puts the map's center and reach into KARTE.
const wanted = () => (file ??= import("../../plaene.json").then(({ default: all }) => { read = all.read; return (plans = plansOf(all, KARTE)); }, (error) => { file = null; throw error; }));
const lay = (city) => {
  owners = plans.flatMap((p) => (p.kind === kind ? p.rings.map(() => p) : []));
  return city.areas({ list: plans.flatMap((p) => (p.kind === kind ? p.rings.map((ring) => ({ ring, ...LOOKS[p.state], of: p.id })) : [])), choose: null });
};
const by = (id) => plans.find((p) => p.id === Number(id));
const line = ({ plan, gone }, visit) => ({ color: LOOKS[plan.state].color, faint: Boolean(gone) || plan.state === "repeal", name: plan.title, line: plan.state === "running" ? stepOf(plan) : stateOf(plan, gone), press: () => visit(plan.id) });
/** In the list, a change of the land-use plan says where it is by the zoning plan for the same ground. */
const listed = (plan, visit) => { const twin = by(plan.twin), one = line({ plan }, visit); return plan.kind === "f" ? { ...one, name: `${plan.change}${twin ? ` mit Nr. ${twin.nr} „${twin.name}“` : ""}` } : one; };

/** Where the town has made land-use plans, and where it makes new ones. */
export const bplan = {
  id: "bplan", name: "Bauleitpläne", short: "Baupläne", group: "stadt", icon: "i-plan", color: "#1f4f9e",
  line: "Was wo gebaut werden darf", words: ["Bebauungsplan", "Bebauungspläne", "B-Plan", "Flächennutzungsplan", "Baugebiet", "Neubaugebiet", "Bauplatz", "Bauland", "Bauleitplanung", "Stadtplanung"], layer: "city", taps: "onArea",
  // Once the plans are here they lie on the map right away, because people may be on their way to one of them.
  on(city) { on = true; return plans.length ? lay(city) : wanted().then(() => (on ? lay(city) : undefined)); },
  off(city) { on = false; owners = []; void city.areas({ list: null }); },
  near: ({ within, distance }) => (distance > 250 && distance < 4000 ? within("Straße") / 30 : 0),
  /** Houses hide the lines on the ground from the side, so the view rises over the same spot. */
  over: ({ at, distance, rise, angle }) => (rise < 0.8 ? { at, facing: (-angle * 180) / Math.PI, distance: Math.max(1400, distance), rise: 0.95, lift: 5 } : null),
  panel(city, { refresh, visit }) {
    const own = plans.filter((p) => p.kind === kind), running = own.filter((p) => p.state === "running" && p.at), valid = own.filter((p) => p.state === "valid" && p.at), everywhere = own.find((p) => p.everywhere);
    const town = make("a", "Seite der Stadt", { href: `${PAGE}index`, target: "_blank", rel: "noopener" });
    return {
      text: kind === "b" ? "Ein Bebauungsplan legt fest, was auf einem Grundstück gebaut werden darf. Eine Fläche antippen zeigt ihren Plan." : "Der Flächennutzungsplan zeigt in groben Zügen, wofür die Stadt ihre Flächen vorsieht. Die Karte zeigt nur seine Änderungen, weil der Plan selbst nicht in den offenen Daten steht.",
      choices: Object.entries(KINDS).map(([key, { short }]) => ({ name: short, pressed: key === kind, press: () => { if (key === kind) return; kind = key; city.select(null); void lay(city); refresh(); } })),
      legend: plans.length ? [{ color: LOOKS.valid.color, name: kind === "b" ? "in Kraft, mit Änderungen" : "wirksame Änderungen", value: String(valid.length) }, { color: LOOKS.running.color, name: "im Verfahren", value: String(running.length) }] : [],
      items: running.length ? [{ head: "Daran arbeitet die Stadt" }, ...running.map((p) => listed(p, visit))] : [],
      note: plans.length ? [`Stand ${new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${read}T12:00:00Z`))}, nicht verbindlich.`, ...(kind === "f" && everywhere ? [` Die ${everywhere.change} gilt für das ganze Stadtgebiet und ist nicht eingezeichnet.`] : []), " Pläne, Texte und Neues stehen auf der ", town, "."] : "Die Pläne werden geladen …",
    };
  },
  /** The map says which areas lie at the spot that people tapped. A plan that they chose from a list comes alone, with what belongs to it. */
  find(i, all) {
    if (all) { const [first, ...beside] = here([...new Set(all.map((k) => owners[k]))]); return { ...first, beside }; }
    return { plan: owners[i], kin: kinOf(owners[i], plans) };
  },
  card(thing, city, { visit }) {
    const { told, ...card } = cardOf({ ...thing, twin: by(thing.plan.twin) });
    return { ...card, linked: "Plan und Begründung bei der Stadt", items: told ? [{ head: told[0] }, ...told[1].map((x) => line(x, visit))] : [] };
  },
  entries: async () => found(await wanted()),
  /** All of a plan, with a little around it. */
  visit(city, id) {
    const p = by(id), high = globalThis.innerWidth < globalThis.innerHeight;
    if (p.kind !== kind) { kind = p.kind; if (on) void lay(city); }
    return { pose: { at: p.at, facing: 0, distance: Math.max(320, p.across * (high ? 2.3 : 1.7)), rise: 1.05, lift: 5 }, choose: () => city.areas({ choose: owners.indexOf(p) }) };
  },
};
