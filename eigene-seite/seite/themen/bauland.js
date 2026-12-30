import { inWords, lazy, link, TAP, upright } from "../bau.js";
import { nearest } from "./naechste.js";

/** What the town still sells stands out from everything else on the map. */
const FREE = "#12a06e", seen = nearest();
/** Light around the whole quarter, so that people see from anywhere where it starts and ends. */
const FRAME = { color: "#ffb52e", much: 0, line: "#ffd980", outlined: true, glow: 10, through: true, yields: true };
/** The frame reaches from one of these to the other. The view needs them before the file with the frame is here. */
const CORNERS = [[51.82685, 8.16407], [51.82957, 8.17141]];
/** The middle of the quarter, and a view down some of its streets, where people see walls and not only roofs. */
const MIDDLE = [0, 1].map((k) => (CORNERS[0][k] + CORNERS[1][k]) / 2), wallsView = () => ({ at: [51.8285, 8.1665], facing: 300, distance: upright() ? 230 : 190, rise: 0.35, lift: 3 });
/** Whether someone who looks from there can tell the color of the walls: close enough, not from straight above, and in the quarter. */
const seesWalls = ({ at: [lat, lon], distance, rise }) => distance < 400 && rise < 0.9 && Math.hypot((lat - MIDDLE[0]) * 111_320, (lon - MIDDLE[1]) * 68_800) < 400;
let /** The file with the plots, once it is here, and `../bauland.js`, which knows the rules. */ data = null, code = null, plots = [], /** The outline of the whole quarter. */ frame = [], on = false, /** Whether someone walks. Its light would shine through the walls of the houses then. */ afoot = false, /** Whether the model houses stand, or only the room for them. */ houses = true, /** The wall that all houses have, or null for a mix. */ wall = null;
const wanted = lazy(() => Promise.all([import("../../bauland.json", { with: { type: "json" } }), import("../bauland.js")]).then(([{ default: all }, made]) => { data = all; code = made; plots = made.plotsOf(all); frame = made.frameOf(all); }));
/** The houses with their gardens, which are seven times as large and which the search doesn't need. */
const drawn = lazy(() => import("../../bauland-haeuser.json", { with: { type: "json" } }).then(({ default: all }) => all));
/** The streets as the town will finish them, which lie there in both views. */
const paved = lazy(() => import("../../bauland-strassen.json", { with: { type: "json" } }).then(({ default: all }) => all));
const free = () => plots.filter((p) => p.euro);
/** One area for each plot, and in the other view one more for the room in it. Those of one plot are chosen together. */
const areasOf = () => plots.flatMap((p) => [
  { ring: p.ring, of: p.nr, ...(p.euro ? { color: FREE, much: houses ? 0.14 : 0.3, line: FREE, dot: 12, yields: true } : { color: "#ffffff", much: 0, line: "#ffffff", outlined: !houses }) },
  ...(houses ? [] : [{ ring: p.room, of: p.nr, color: code.ZONES[p.zone].color, much: 0, tall: code.ZONES[p.zone].top, free: 0 }]),
]).concat(afoot ? [] : { ring: frame, ...FRAME });
/** Which plot each area belongs to. */
const ownerOf = (i) => plots[houses ? i : i >> 1], placeOf = (p) => plots.indexOf(p) * (houses ? 1 : 2);
/** Lays the streets on the map, and stands the model houses with their gardens beside them. */
const stand = async (city) => { const [streets, all] = await Promise.all([paved(), houses ? drawn() : null]); if (on && houses === Boolean(all)) await city.draft({ plan: code.draftOf(streets, all, wall) }); };
const lay = (city) => Promise.all([city.areas({ list: areasOf(), choose: null }), stand(city)]);
/** The names of the zones, with how many plots each has. Two of them differ only in the number of homes. */
const groups = () => { const zones = Object.values(code.ZONES); return [...new Set(zones.map((z) => z.name))].map((name) => ({ name, color: zones.find((z) => z.name === name).color, many: plots.filter((p) => code.ZONES[p.zone].name === name).length })); };

/** The plots of the new quarter Weitkamp II, what the zoning plan allows on each, and model houses that follow it. */
export const bauland = {
  id: "bauland", name: "Neubaugebiet", group: "alltag", icon: "i-plot", color: "#b4531f",
  line: "Weitkamp II: was Bauherren dürfen", words: ["Weitkamp II", "Weitkamp", "Baugebiet", "Bauplatz", "Bauplätze", "Bauland", "Baugrundstück", "Grundstück", "Grundstücke", "Hausbau", "Haus bauen", "Musterhaus", "Musterhäuser", "Baufeld", "Bebauungsplan 143", "Zur Alten Eiche", "An den Weiden"], layer: "city", taps: "onArea", stays: true,
  async on(city) { on = true; void paved().catch(() => {}); if (houses) void drawn().catch(() => {}); await wanted(); if (on) await lay(city); },
  off(city) { on = afoot = false; void city.areas({ list: null }); void city.draft({ plan: null }); },
  near: ({ count, distance }) => (data && distance < 1500 ? count(plots, 200) / 10 : 0),
  roams(city, to) { afoot = to; if (data) void city.areas({ list: areasOf() }); },
  // The map knows no streets here yet, so a walk would start in the next quarter.
  front: (from) => { const [p] = [...plots].sort((a, b) => from(a.at) - from(b.at)); return p && { walk: p.walk, at: p.at }; },
  // The whole quarter, a little from the side, so that roofs and heights can be told apart.
  // On a phone held upright its near edge hardly looks wider than the far one, so the view can be closer.
  over: ({ all }) => { const view = all(CORNERS, 0, 0.72); return { ...view, facing: 340, distance: view.distance * (upright() ? 0.8 : 1) }; },
  onPhoto: () => ({ theme: houses ? "Neubaugebiet Weitkamp II, Musterhäuser" : "Neubaugebiet Weitkamp II, Baufelder", credit: "Musterhäuser nach Bebauungsplan Nr. 143 der Stadt Oelde, nicht gebaut" }),
  panel(city, { refresh, open, look, sunlight }) {
    const show = (to) => { if (houses === to) return; houses = to; city.select(null); void lay(city); refresh(); };
    const paint = (to) => {
      if (wall !== to) { wall = to; void drawn().then((all) => city.draft({ houses: code.paintedOf(all.houses, wall) })); refresh(); }
      if (!seesWalls(city.gaze().goal)) look(wallsView());
    };
    if (!data) return { none: true, text: "Die Grundstücke werden geladen …" };
    const { LINKS, RULES, WALLS, zoneRules } = code;
    const page = (id, title, items, note) => () => open({ id: `bauland-${id}`, title, note, items: () => items }), count = free().length;
    return {
      none: !count,
      choices: [{ name: "Musterhäuser", pressed: houses, press: () => show(true) }, { name: "Baufelder", pressed: !houses, press: () => show(false) }, { name: "Sonne", icon: "i-light", press: sunlight }],
      ...(houses && { swatches: [{ name: "Mix", title: "Alle erlaubten Farben gemischt", color: "linear-gradient(135deg, #efece4 45%, #95523f 45%)", pressed: wall === null, press: () => paint(null) }, ...WALLS.map(({ short, name, color }, i) => ({ name: short, title: name, color, pressed: wall === i, press: () => paint(i) }))] }),
      text: houses ? `So könnte das neue Viertel aussehen, wenn sich alle an den Bebauungsplan halten. Die Häuser sind Beispiele, gebaut wird dort anderes. Für Größe, Dach und Höhen ein Grundstück ${TAP}.` : `Jeder Kasten zeigt, wo auf dem Grundstück ein Haus stehen darf und wie hoch es höchstens wird. Für die Regeln ein Grundstück ${TAP}.`,
      legend: [{ color: FREE, name: `Frei am ${inWords(data.free)}`, value: String(count) }, { color: FRAME.color, name: "Rand des Baugebiets" }],
      items: [
        { head: "Regeln im Bebauungsplan" }, { color: "#1f4f9e", name: "Für alle Grundstücke", line: "Farben, Garage, Garten, Boden und Keller", press: page("alle", "Regeln für alle", RULES, ["Kurz gefasst und nicht verbindlich. Es gilt der ", link("Bebauungsplan Nr. 143", LINKS.plan), ". Boden und Wasser stehen im ", link("Merkblatt der Stadt für Bauherren", LINKS.soil), " vom Juli 2024."]) },
        ...groups().map(({ name, color, many }) => ({ color, name, line: `${many} Grundstücke`, press: page(name, name, zoneRules(name), `Gilt für ${many} Grundstücke. Kurz gefasst und nicht verbindlich.`) })),
      ],
      note: ["Nicht verbindlich, Auskunft gibt die Stadt Oelde. ", link("Bebauungsplan Nr. 143", LINKS.plan), " und ", link("Preise und freie Grundstücke", LINKS.town), "."],
    };
  },
  find: ownerOf,
  card: (p, city, { sunlight }) => ({ ...code.cardOf(p, data.free, houses), more: [{ name: "Sonnenstand", icon: "i-light", press: sunlight }] }),
  more: "Nächstes freies Grundstück",
  entries: async () => { await wanted(); return free().map((p) => ({ name: `Grundstück ${p.nr}, Weitkamp II`, kind: `frei am ${inWords(data.free)}`, inside: p.nr, lat: p.at[0], lon: p.at[1] })); },
  visit(city, nr) { return viewOf(city, plots.find((p) => p.nr === nr)); },
  next: (city, from) => { const list = free(); return list.length ? viewOf(city, seen(list, from)) : null; },
};
/** A plot from its street, a little from above, so that the house and its garden can be seen. */
const viewOf = (city, p) => ({ pose: { at: p.at, facing: p.facing + 24, distance: Math.max(60, p.across * (upright() ? 3.4 : 2.4)), rise: 0.62, lift: 3 }, choose: () => city.areas({ choose: placeOf(p) }) });
