import { inWords, lazy, link, spanOf, TAP, upright } from "../bau.js";
import { around } from "../blick.js";
import { nearest } from "./naechste.js";

/** What the town still sells stands out from everything else on the map. */
const FREE = "#12a06e", seen = nearest();
/** Light around the whole quarter, so that people see from anywhere where it starts and ends. */
const FRAME = { color: "#ffb52e", much: 0, line: "#ffd980", outlined: true, glow: 10, through: true, yields: true };
const file = (load) => lazy(() => load().then(({ default: all }) => all));
/** The quarters by their id in `QUARTERS` of ../bauland.js. The frame reaches from one of the `corners` to the other, which the view needs before the file with the frame is here. `walls` is a view down some of the streets, where people see walls and not only roofs. The houses with their gardens are many times as large as the plots, and the search doesn't need them. The streets lie there in both views. */
export const PLACES = {
  weitkamp: {
    corners: [[51.82685, 8.16407], [51.82957, 8.17141]], walls: { at: [51.8285, 8.1665], facing: 300 }, words: ["Weitkamp", "Bebauungsplan 143", "Zur Alten Eiche", "An den Weiden"],
    plots: file(() => import("../../bauland.json", { with: { type: "json" } })), houses: file(() => import("../../bauland-haeuser.json", { with: { type: "json" } })), streets: file(() => import("../../bauland-strassen.json", { with: { type: "json" } })),
  },
  hammelmann: {
    corners: [[51.83297, 8.15231], [51.83503, 8.15743]], walls: { at: [51.8339, 8.1547], facing: 300 }, words: ["Hammelmann-Areal", "Hammelmanngelände", "Bebauungsplan 137", "Eschenweg"],
    plots: file(() => import("../../hammelmann.json", { with: { type: "json" } })), houses: file(() => import("../../hammelmann-haeuser.json", { with: { type: "json" } })), streets: file(() => import("../../hammelmann-strassen.json", { with: { type: "json" } })),
  },
};
const IDS = Object.keys(PLACES);
let /** Which of them shows. */ now = IDS[0], /** The one that someone chose in the search, until it shows. */ aimed = null, /** What the files say about each, once they are here, and `../bauland.js`, which knows the rules. */ files = null, code = null, on = false, /** Whether someone walks. The light of the frame would shine through the walls of the houses then. */ afoot = false, /** Whether the model houses stand, or only the room for them. */ houses = true, /** The wall that all houses have, or null for a mix. */ wall = null, /** What the page of the theme offers, once it was open. */ page = null;
const wanted = lazy(async () => {
  const [made, ...all] = await Promise.all([import("../bauland.js"), ...IDS.map((id) => PLACES[id].plots())]);
  code = made; files = Object.fromEntries(IDS.map((id, i) => [id, { free: all[i].free, plots: made.plotsOf(all[i]), frame: made.frameOf(all[i]) }]));
});
const plots = () => files?.[now].plots ?? [], free = () => plots().filter((p) => p.euro), middleOf = ({ corners }) => spanOf(corners).at;
const wallsView = () => ({ ...PLACES[now].walls, distance: upright() ? 230 : 190, rise: 0.35, lift: 3 });
/** How many meters a spot is from the middle of a quarter. */
const farFrom = (id, [lat, lon]) => { const middle = middleOf(PLACES[id]); return Math.hypot((lat - middle[0]) * 111_320, (lon - middle[1]) * 68_800); };
/** The quarter that people look at, if they look at one. */
const seenIn = ({ at, distance }) => (distance < 1500 ? IDS.find((id) => farFrom(id, at) < 500) : null);
/** Whether someone who looks from there can tell the color of the walls: close enough, not from straight above, and in the quarter. */
const seesWalls = ({ at, distance, rise }) => distance < 400 && rise < 0.9 && farFrom(now, at) < 400;
/** One area for each plot, and in the other view one more for the room in it. Those of one plot are chosen together. */
const areasOf = () => plots().flatMap((p) => [
  { ring: p.ring, of: p.nr, ...(p.euro ? { color: FREE, much: houses ? 0.14 : 0.3, line: FREE, dot: 12, yields: true } : { color: "#ffffff", much: 0, line: "#ffffff", outlined: !houses }) },
  ...(houses ? [] : [{ ring: p.room, of: p.nr, color: code.ZONES[p.zone].color, much: 0, tall: code.ZONES[p.zone].top, free: 0 }]),
]).concat(afoot ? [] : { ring: files[now].frame, ...FRAME });
/** Which plot each area belongs to. */
const ownerOf = (i) => plots()[houses ? i : i >> 1], placeOf = (p) => plots().indexOf(p) * (houses ? 1 : 2);
/** Lays the streets on the map, and stands the model houses with their gardens beside them. It waits for the files, and not until every house stands, because the view may set out before. */
const stand = async (city) => { const id = now, [streets, all] = await Promise.all([PLACES[id].streets(), houses ? PLACES[id].houses() : null]); if (on && id === now && houses === Boolean(all)) void city.draft({ plan: code.draftOf(streets, all, wall) }).catch((error) => page?.fails(error)); };
const lay = (city) => Promise.all([city.areas({ list: areasOf(), choose: null }), stand(city)]);
/** The names of the zones, with how many plots each has. Some of them differ only in the number of homes. */
const groups = () => { const zones = code.QUARTERS[now].zones.map((z) => code.ZONES[z]); return [...new Set(zones.map((z) => z.name))].map((name) => ({ name, color: zones.find((z) => z.name === name).color, many: plots().filter((p) => code.ZONES[p.zone].name === name).length })); };
const many = (n) => (n === 1 ? "1 Grundstück" : `${n} Grundstücke`);

/** The plots of the new quarters Weitkamp II and Hammelmann-Gelände, what the zoning plan allows on each, and model houses that follow it. */
export const bauland = {
  id: "bauland", name: "Neubaugebiet", group: "alltag", icon: "i-plot", color: "#b4531f",
  line: "Weitkamp II und Hammelmann-Gelände", words: ["Baugebiet", "Bauplatz", "Bauplätze", "Bauland", "Baugrundstück", "Grundstück", "Grundstücke", "Hausbau", "Haus bauen", "Musterhaus", "Musterhäuser", "Baufeld"], layer: "city", taps: "onArea", stays: true,
  async on(city) { on = true; now = aimed ?? seenIn(city.gaze().goal) ?? now; aimed = null; const { streets, houses: built } = PLACES[now]; void streets().catch(() => {}); if (houses) void built().catch(() => {}); await wanted(); if (on) await lay(city); },
  off(city) { on = afoot = false; void city.areas({ list: null }); void city.draft({ plan: null }); },
  near: ({ count, distance }) => (files && distance < 1500 ? count(IDS.flatMap((id) => files[id].plots), 200) / 10 : 0),
  roams(city, to) { afoot = to; if (files) void city.areas({ list: areasOf() }); },
  // The map knows no streets here yet, so a walk would start in the next quarter.
  front: (from) => { const [p] = [...plots()].sort((a, b) => from(a.at) - from(b.at)); return p && { walk: p.walk, at: p.at }; },
  /** The whole quarter, a little from the side, so that roofs and heights can be told apart. On a phone held upright its near edge hardly looks wider than the far one, so the view can be closer. */
  over: ({ all }) => { const view = all(PLACES[now].corners, 0, 0.72); return { ...view, facing: 340, distance: view.distance * (upright() ? 0.8 : 1) }; },
  onPhoto: () => { if (!code) return { theme: bauland.name }; const { name, nr } = code.QUARTERS[now]; return { theme: `Neubaugebiet ${name}, ${houses ? "Musterhäuser" : "Baufelder"}`, credit: `Musterhäuser nach Bebauungsplan Nr. ${nr} der Stadt Oelde, nicht gebaut` }; },
  panel(city, helpers) {
    page = helpers;
    const { refresh, open, look, fails, sunlight } = helpers;
    const change = () => { city.select(null); lay(city).catch(fails); refresh(); };
    const paint = (to) => {
      if (wall !== to) { wall = to; const id = now; void PLACES[id].houses().then((all) => (id === now ? city.draft({ houses: code.paintedOf(all.houses, wall) }) : null)); refresh(); }
      if (!seesWalls(city.gaze().goal)) look(wallsView());
    };
    if (!files) return { none: true, text: "Die Grundstücke werden geladen …" };
    const { QUARTERS, WALLS, zoneRules } = code, quarter = QUARTERS[now], { links, nr } = quarter, { length: count } = free();
    const rules = (id, title, items, note) => () => open({ id: `bauland-${id}`, title, note, items: () => items }), show = (to) => ({ pressed: houses === to, press: () => { if (houses !== to) { houses = to; change(); } } });
    return {
      pick: { label: "Neubaugebiet", names: IDS.map((id) => QUARTERS[id].short), at: IDS.indexOf(now), whole: true, change: (i) => { now = IDS[i]; change(); look(); } },
      choices: [{ name: "Musterhäuser", icon: "i-house", ...show(true) }, { name: "Baufelder", icon: "i-border", ...show(false) }, { name: "Sonne", icon: "i-light", press: sunlight }],
      ...(houses && { swatches: [{ name: "Mix", title: "Alle erlaubten Farben gemischt", color: "linear-gradient(135deg, #efece4 45%, #95523f 45%)", pressed: wall === null, press: () => paint(null) }, ...WALLS.map(({ short, name, color }, i) => ({ name: short, title: name, color, pressed: wall === i, press: () => paint(i) }))] }),
      text: houses ? `So könnte das neue Viertel aussehen, wenn sich alle an den Bebauungsplan halten. ${quarter.built} Für Größe, Dach und Höhen ein Grundstück ${TAP}.` : `Jeder Kasten zeigt, wo auf dem Grundstück ein Haus stehen darf und wie hoch es höchstens wird. Für die Regeln ein Grundstück ${TAP}.`,
      legend: [...(count ? [{ color: FREE, name: `Frei am ${inWords(files[now].free)}`, value: String(count) }] : []), { color: FRAME.color, name: "Rand des Baugebiets" }],
      items: [
        { head: "Regeln im Bebauungsplan" }, { color: "#1f4f9e", name: "Für alle Grundstücke", line: "Farben, Garage, Garten, Boden und Keller", press: rules("alle", "Regeln für alle", quarter.rules, ["Kurz gefasst und nicht verbindlich. Es gilt der ", link(`Bebauungsplan Nr. ${nr}`, links.plan), ".", ...(links.soil ? [" Boden und Wasser stehen im ", link("Merkblatt der Stadt für Bauherren", links.soil), " vom Juli 2024."] : [])]) },
        ...groups().map(({ name, color, many: n }) => ({ color, name, line: many(n), press: rules(name, name, zoneRules(name, quarter), `Gilt für ${many(n)}. Kurz gefasst und nicht verbindlich.`) })),
      ],
      note: ["Nicht verbindlich, Auskunft gibt die Stadt Oelde. ", link(`Bebauungsplan Nr. ${nr}`, links.plan), " und ", links.town ? link("Preise und freie Grundstücke", links.town) : link("Beschreibung des Projekts", links.state), "."],
    };
  },
  find: ownerOf,
  card: (p, city, { sunlight }) => ({ ...code.cardOf(p, code.QUARTERS[now], files[now].free, houses), more: [{ name: "Sonnenstand", icon: "i-light", press: sunlight }] }),
  get more() { return free().length ? "Nächstes freies Grundstück" : "Nächstes Grundstück"; },
  entries: async () => {
    await wanted();
    return IDS.flatMap((id) => {
      const { name } = code.QUARTERS[id], { free: day, plots: all } = files[id], [lat, lon] = middleOf(PLACES[id]);
      return [{ name, kind: "Neubaugebiet", words: [...PLACES[id].words, bauland.name, ...bauland.words], inside: id, lat, lon }, ...all.filter((p) => p.euro).map((p) => ({ name: `Grundstück ${p.nr}, ${name}`, kind: `frei am ${inWords(day)}`, inside: `${id}|${p.nr}`, lat: p.at[0], lon: p.at[1] }))];
    });
  },
  /** Whoever comes from the search gets their quarter right away, and not the last one first. */
  aim(inside) { [aimed] = inside.split("|"); },
  /** One of the quarters, or a plot in it, as `entries` names them. */
  async visit(city, inside, room) {
    const [id, nr] = inside.split("|");
    if (id !== now) { now = id; page?.refresh(); try { await lay(city); } catch (error) { return page?.fails(error); } }
    return nr ? viewOf(city, plots().find((p) => p.nr === Number(nr))) : { pose: bauland.over({ all: (spots, least, rise) => around(spots, room(), least, rise) }) };
  },
  next: (city, from) => { const some = free(), list = some.length ? some : plots(); return list.length ? viewOf(city, seen(list, from)) : null; },
};
/** A plot from its street, a little from above, so that the house and its garden can be seen. */
const viewOf = (city, p) => ({ pose: { at: p.at, facing: p.facing + 24, distance: Math.max(60, p.across * (upright() ? 3.4 : 2.4)), rise: 0.62, lift: 3 }, choose: () => city.areas({ choose: placeOf(p) }) });
