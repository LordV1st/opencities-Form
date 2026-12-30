// What the zoning plans of two new quarters allow, in our own words, and the colors of the model houses on them: Weitkamp II (Bebauungsplan Nr. 143) and the Hammelmann site (Nr. 137). The page, the tests and bauland.mjs, which lays the houses on the plots, all read the same numbers. It works without the page.
import { inWords, number, spanOf, together } from "./bau.js";

const TWINS = ["Doppelhäuser", "Beide Hälften gleich in Traufhöhe, Dachneigung und Material"], ROW = ["Gestaltung", "Alle Häuser einer Reihe gleich in Traufhöhe, Dachneigung und Material"], GREEN = ["Flachdach", "Muss begrünt sein, bis 5 Grad Neigung"];
const HIPPED = ["Walmdach", "Nur als Ausnahme. Der First ist dann höchstens ein Drittel so lang wie die Traufe"], THIRD = ["Drittes Geschoss", "Muss zurückspringen, auf drei Seiten 1 m und auf einer 2 m"];
const LOWER = ["Dachneigung", "Sattel- und Walmdach 20 bis 25 Grad, Zeltdach 10 bis 20 Grad"], AHEAD = ["Dach zur Straße", "Der First steht senkrecht zur Straße Zum Sundern"], SHOPS = ["Erdgeschoss", "Keine Wohnungen, sondern zum Beispiel Läden, Büros oder Cafés"], SIGNS = ["Werbung", "Nur am eigenen Haus, nicht grell und ohne bewegtes Licht"], LAST = ["Staffelgeschoss", "Muss zurückspringen, auf drei Seiten 1 m und auf einer 2 m"];
/** The rules of each zone of both plans, as their tables give them. A quarter lists its own in `zones`, so no two may have the same id. `share` is how much of a plot the house itself may cover. `eaves` and `top` count in meters from the finished street, and a flat roof has only the `top`. `extras` are what only holds there, `flats` stands for apartment houses, and `last` for one more floor that stands back. The zones with a number are those of Weitkamp II. */
export const ZONES = {
  1: { name: "Häuser mit Satteldach", homes: "Einfamilien- oder Doppelhaus", storeys: 2, share: 0.3, roofs: ["Satteldach"], pitch: [35, 40], eaves: [0, 4.8], top: 9.5, units: 2, per: "je Haus oder Haushälfte", color: "#d55e00", extras: [["Höhere Traufe", "Als Ausnahme 2 m mehr, auf höchstens zwei Fünfteln der Firstlänge"], HIPPED, TWINS] },
  2: { name: "Flachere Dächer", homes: "Einfamilien- oder Doppelhaus", storeys: 2, share: 0.3, roofs: ["Flachdach", "Zeltdach", "Pultdach"], pitch: [0, 25], eaves: [6, 7], top: 10.5, units: 2, per: "je Haus oder Haushälfte", color: "#0072b2", extras: [GREEN, TWINS] },
  3: { name: "Reihenhäuser", homes: "Reihenhaus", storeys: 2, share: 0.4, roofs: ["Pultdach"], pitch: [5, 15], top: 7.5, units: 2, per: "je Haus", color: "#e69f00", extras: [ROW] },
  4: { name: "Kettenhäuser", homes: "Kettenhaus", storeys: 1, share: 0.4, roofs: ["Flachdach", "Pultdach"], pitch: [0, 15], top: 5.5, units: 2, per: "je Haus", color: "#cc79a7", extras: [["Bauweise", "Haus und Garage wechseln sich ab. Die Garage reicht bis an das Nachbarhaus"], GREEN, ROW] },
  5: { name: "Mehrfamilienhäuser", homes: "Mehrfamilienhaus", storeys: 3, share: 0.4, roofs: ["Satteldach", "Zeltdach"], pitch: [10, 20], eaves: [0, 10], top: 12.5, units: 6, per: "je Haus", color: "#6a5f8f", flats: true, extras: [THIRD, HIPPED] },
  6: { name: "Mehrfamilienhäuser", homes: "Mehrfamilienhaus", storeys: 3, share: 0.4, roofs: ["Satteldach", "Zeltdach"], pitch: [10, 20], eaves: [0, 10], top: 12.5, units: 10, per: "je Haus", color: "#6a5f8f", flats: true, extras: [THIRD, HIPPED] },
  wa1: { name: "Reihenhäuser", homes: "Reihenhaus", storeys: 2, share: 0.4, roofs: ["Flachdach"], pitch: [0, 10], top: 7.5, units: 2, per: "je Haus", color: "#e69f00", extras: [GREEN, ROW] },
  wa2: { name: "Mehrfamilienhäuser", homes: "Mehrfamilienhaus", storeys: 2, last: true, share: 0.4, roofs: ["Satteldach", "Walmdach", "Zeltdach"], pitch: [10, 25], eaves: [0, 10], top: 12.5, units: 6, per: "je Haus", color: "#6a5f8f", flats: true, extras: [LOWER, LAST] },
  wa3: { name: "Kleinere Häuser", homes: "Einfamilien- oder Doppelhaus", storeys: 2, share: 0.3, roofs: ["Satteldach", "Walmdach", "Zeltdach"], pitch: [10, 25], eaves: [0, 7], top: 10.5, units: 2, per: "je Haus oder Haushälfte", color: "#d55e00", extras: [LOWER, TWINS] },
  wa4: { name: "Häuser im Südosten", homes: "Mehrfamilienhaus", storeys: 2, share: 0.4, roofs: ["Satteldach", "Walmdach"], pitch: [20, 25], eaves: [0, 7], top: 10.5, units: 10, per: "je Haus", color: "#cc79a7", flats: true, extras: [AHEAD] },
  wa5: { name: "Neben dem Eckhaus", homes: "Mehrfamilienhaus", storeys: 2, last: true, share: 0.4, roofs: ["Satteldach", "Walmdach"], pitch: [20, 25], eaves: [0, 10], top: 12.5, units: 10, per: "je Haus", color: "#009e73", flats: true, extras: [LAST, AHEAD] },
  mu2: { name: "Wohnen über Läden", homes: "Haus für Wohnen und Gewerbe", storeys: 2, last: true, share: 0.4, roofs: ["Flachdach"], pitch: [0, 10], top: 10.75, color: "#0072b2", flats: true, extras: [SHOPS, LAST, GREEN, SIGNS] },
  mu3: { name: "Eckhaus", homes: "Haus für Wohnen und Gewerbe", storeys: 3, last: true, share: 0.4, roofs: ["Flachdach"], pitch: [0, 10], top: 14, color: "#56b4e9", flats: true, extras: [SHOPS, LAST, GREEN, SIGNS] },
  hof: { name: "Garagen und Stellplätze", homes: "Garagen, Carports und Stellplätze für die Reihenhäuser", share: 0.4, roofs: ["Flachdach"], pitch: [0, 5], top: 3, color: "#7a7f86", extras: [["Gestaltung", "Alle Garagen, Carports und Stellplätze einheitlich"]] },
};
/** Together with garages, parking and paths, buildings may cover half as much ground again. */
export const EXTRA = 1.5;
/** What holds for every plot, in meters. */
export const LIMITS = {
  /** From where to where the ground floor may lie above the street. */ floor: [0.2, 0.6], /** How wide a plain front may be. */ wide: 15, /** How far panels may stand out over a roof. */ panels: 0.8,
  /** How far a garage stands back from the street. */ garage: 5, /** Hedges to the street, and to any other public way. */ hedge: 1, high: 2,
  /** How deep the garden before a house is, and how much of it may be paved. */ front: 3, paved: 0.5, /** The part of the ridge that one dormer or second gable may take, how far it stays from the end of the roof, and how much higher its walls may be. */ gable: 1 / 3, verge: 1.5, up: 2,
  /** What stays free beside a neighbor, for an ordinary house and for one with many homes. The plan leaves this to the building law of the state. */ apart: 3, flatsApart: 4,
};

/** What a model house names a color of its own, for `paintOf` to fill in: its wall, what sets off a part of it, its tiles and its door. */
export const PAINT = { wall: "#fe0001", accent: "#fe0002", tile: "#fe0003", door: "#fe0004" };
/** Walls that both plans allow, each with the color that sets off a part of it. */
export const WALLS = [
  { short: "Weiß", name: "Putz in Weiß", color: "#efece4", accent: "#c9c6be" },
  { short: "Beige", name: "Putz in Hellbeige", color: "#e2d6be", accent: "#f0ebe0" },
  { short: "Rot", name: "Klinker in Rot bis Rotbraun", color: "#95523f", accent: "#e8e3d8", brick: true },
  { short: "Bunt", name: "Klinker in Rot-Blau-Bunt", color: "#774b48", accent: "#dcd8cf", brick: true },
  { short: "Hell", name: "Klinker in Hellbeige bis Hellgrau", color: "#c9bda7", accent: "#efece4", brick: true },
];
/** Roof tiles that both plans allow. */
export const TILES = [{ name: "Anthrazit", color: "#46494d" }, { name: "Rot", color: "#9c4f3b" }, { name: "Rotbraun", color: "#754538" }, { name: "Schwarz", color: "#33353a" }];
/** Plants that both plans name for hedges, as the map calls them and as people do. */
export const PLANTS = { hornbeam: "Hainbuche", beech: "Buche", hawthorn: "Weißdorn" };
export const DOORS = ["#4a4f54", "#5d6f63", "#7a4a3c", "#3f5266"];

/** What people call the model houses, and what else to know about each. */
export const HOUSES = {
  sattel: "Haus mit Satteldach und Gaube", zwerch: "Haus mit Satteldach und Zwerchhaus", giebel: "Haus mit Giebel zur Straße", doppel: "Doppelhaushälfte mit Satteldach",
  villa: "Stadtvilla mit Zeltdach", kubus: "Haus mit begrüntem Flachdach", klein: "Kleines Haus mit begrüntem Flachdach", pult: "Haus mit Pultdach",
  reihe: "Reihenhaus mit Pultdach", reiheEnde: "Reihenhaus mit Pultdach am Ende der Reihe", kette: "Kettenhaus mit Pultdach und Garage", mfhSattel: "Mehrfamilienhaus mit Satteldach", mfhZelt: "Mehrfamilienhaus mit Zeltdach",
  stadt: "Reihenhäuser mit begrüntem Flachdach", stadtEnde: "Reihenhäuser mit begrüntem Flachdach", halb: "Doppelhaushälfte mit Satteldach", breit: "Haus mit Satteldach", stadtvilla: "Stadtvilla mit Zeltdach", mfhSteil: "Mehrfamilienhaus mit Satteldach", mfhZwei: "Mehrfamilienhaus mit Satteldach",
  laden: "Läden und Büros unten, Wohnungen oben", ladenBreit: "Läden und Büros unten, Wohnungen oben", ecke: "Läden an der Ecke, Wohnungen oben", garage: "Garagen mit begrüntem Dach und Stellplätze mit Bäumen",
};

const meters = (n) => `${number(n, 2)}${Number.isInteger(n) ? "" : (n * 10) % 1 ? "" : "0"} m`, span = ([low, high]) => (low ? `${low} bis ${high} Grad` : `bis ${high} Grad`), anyOf = (list) => new Intl.ListFormat("de-DE", { type: "disjunction" }).format(list);
const roofOf = ({ roofs, pitch }) => `${anyOf(roofs)}, ${span(pitch)}`, floorsOf = ({ storeys, last }) => (storeys === 1 ? "1 Vollgeschoss" : `höchstens ${storeys} Vollgeschosse${last ? " und ein Staffelgeschoss" : ""}`), eavesOf = ({ eaves: [low, high] }) => (low ? `${meters(low)} bis ${meters(high)}` : `höchstens ${meters(high)}`);
/** Whether a zone has only flat roofs, which have no ridge. */
const isFlat = ({ roofs }) => roofs.every((r) => r === "Flachdach"), /** What a zone says about what stands there. A zone for cars has no storeys. */ homesOf = (zone) => (zone.storeys ? `${zone.homes}, ${floorsOf(zone)}` : zone.homes);
/** The shares of a plot that the house alone and everything together may cover, in square meters. */
export const coverOf = ({ area, zone }) => { const own = area * ZONES[zone].share; return [Math.floor(own), Math.floor(own * EXTRA)]; };
export const priceOf = ({ area, euro }) => area * euro;

/** An outline of the file, in meters from its spot, in latitude and longitude. */
const ringAt = ([lat, lon]) => { const wide = 111320 * Math.cos((lat * Math.PI) / 180); return (flat) => { const out = []; for (let i = 0; i < flat.length; i += 2) out.push([lat + flat[i + 1] / 111320, lon + flat[i] / wide]); return out; }; };
/** The outline of the whole quarter in its file, such as bauland.json. */
export const frameOf = ({ at, frame }) => ringAt(at)(frame);
/** Reads the file of a quarter for the map: every plot with its outline, the part of it where a house may stand, and the spot in the street before it where a walk starts, in latitude and longitude. */
export function plotsOf({ at, plots }) {
  const ring = ringAt(at);
  return plots.map((p) => { const outline = ring(p.ring); return { ...p, id: p.nr, ring: outline, room: ring(p.room), walk: ring(p.walk)[0], ...spanOf(outline) }; });
}
/** The houses in one color of `WALLS`, or in the mix of the file without `wall`. */
export const paintedOf = (houses, wall) => houses.map(({ nr, wall: own, tile, door, ...house }) => { const w = WALLS[wall ?? own]; return { ...house, paint: { [PAINT.wall]: w.color, [PAINT.accent]: w.accent, [PAINT.tile]: TILES[tile].color, [PAINT.door]: DOORS[door] }, ...(w.brick && { brick: [PAINT.wall] }) }; });
/** The plan for the 3D map: the streets of a quarter, as in bauland-strassen.json, and with `built`, such as bauland-haeuser.json, the houses and gardens beside them. `yards` lie on more than one plot, such as shared parking. */
export const draftOf = ({ at, streets }, built, wall) => ({ at, kinds: {}, hedges: [], trees: [], ...built, floors: [...streets, ...(built?.floors ?? []), ...(built?.yards ?? [])], houses: paintedOf(built?.houses ?? [], wall) });

/** The card of a plot: what may be built there, and where the town sells plots, whether it still has this one. On a phone it opens low, so that the plot stays in view, and the rules of the zone say the rest. The second part is the entry of its quarter in `QUARTERS`, `free` is the day of the town's list, and `shown` is whether the model house stands there. */
export function cardOf(p, { links, noise, loud, sold }, free, shown) {
  const zone = ZONES[p.zone], [own, all] = coverOf(p), homes = Boolean(zone.storeys);
  return {
    name: `Grundstück ${p.nr}`, low: true,
    ...(p.euro && { notice: `Am ${inWords(free)} frei.` }),
    rows: [
      ...(p.euro ? [["Preis", `${number(p.euro)} € je m², zusammen ${number(priceOf(p))}\u00a0€`]] : []),
      ["Größe", `${number(p.area)} m², ${p.street}`], [homes ? "Haus" : "Nutzung", homesOf(zone)], ["Dach", roofOf(zone)],
      ["Höhe", `${zone.eaves ? `Traufe ${eavesOf(zone)}, ` : ""}${isFlat(zone) ? "" : "First "}höchstens ${meters(zone.top)}`],
      ...(homes ? [["Grundfläche", `höchstens ${number(own)} m², mit Garage und Wegen ${number(all)} m²`], ["Lärmbereich", noise[p.noise]]] : []),
      ...(p.fill ? [["Aufschütten", `etwa ${p.fill.map((v) => number(v, 1)).join(" bis ")} m, nachdem der Mutterboden weg ist`]] : []),
    ],
    lines: [...(shown ? [`Hier als Beispiel: ${[p.kind, ...(p.also ?? [])].map((kind) => HOUSES[kind]).join(" und ")}.`] : []), ...(p.sixty ? [loud] : []), ...(p.strip ? ["Im Süden bleibt ein Streifen für Leitungen frei, ohne Gebäude und tief wurzelnde Bäume. An der Grenze zum Bergeler Bach muss das Gelände so hoch sein wie der Uferstreifen dort."] : []), ...(p.funded ? ["Die Hälfte der bebauten Fläche ist hier Häusern vorbehalten, die mit Mitteln der sozialen Wohnraumförderung gefördert werden könnten."] : [])],
    link: p.euro ? links.town : links.plan, linked: p.euro ? "Freie Grundstücke bei der Stadt" : "Plan bei der Stadt",
    foot: `${p.euro ? "Ob es noch frei ist und was es kostet, weiß die Stadt Oelde." : sold ?? `Steht nicht in der Liste der freien Grundstücke vom ${inWords(free)}.`} Alles hier ist nicht verbindlich.`,
  };
}

/** The rules of one zone, as a list. Zones of a quarter with the same name share a list. */
export function zoneRules(name, { zones }) {
  const own = zones.map((z) => ZONES[z]).filter((z) => z.name === name), [zone] = own, { color } = zone, row = (name, line) => ({ color, name, line }), flat = isFlat(zone);
  return [
    row(zone.storeys ? "Haus" : "Nutzung", homesOf(zone)), row("Dach", roofOf(zone)),
    ...(zone.eaves ? [row("Traufe", `${eavesOf(zone)} über der Straße`)] : []), row(flat ? "Höhe" : "First", `höchstens ${meters(zone.top)} über der Straße${!flat && zone.roofs.includes("Flachdach") && zone.eaves ? ". Beim Flachdach zählt nur die Traufe" : ""}`),
    ...(zone.storeys ? [row("Grundfläche", `Das Haus darf ${zone.share * 100} Prozent des Grundstücks bedecken, mit Garage und Wegen ${number(zone.share * EXTRA * 100)} Prozent`)] : []),
    ...(zone.units ? [row("Wohnungen", own.length > 1 ? own.map((z) => `höchstens ${z.units}`).join(" oder ") + ` ${zone.per}, je nach Baufeld` : `höchstens ${zone.units} ${zone.per}`)] : []),
    ...[...new Set(own.flatMap((z) => z.extras))].map(([name, line]) => row(name, line)),
  ];
}
/** What both plans say in the same way about a house, and what stands in neither. */
const HOUSE = [
  { head: "Das Haus" },
  { name: "Außenwände", line: "Klinker in Rot bis Rotbraun, Rot-Blau-Bunt, Rot-Braun-Blau-Bunt oder Hellbeige bis Hellgrau. Putz in Weiß oder Hellbeige bis Hellgrau. Anderes nur für kleinere Teile" },
  { name: "Dachziegel", line: "Rot bis Rotbraun oder Anthrazit bis Schwarz, nicht glänzend" },
  { name: "Gauben und Zwerchgiebel", line: `Auf jeder Dachseite zusammen höchstens zwei Fünftel der Firstlänge, jede einzeln ein Drittel. Abstand untereinander und zum Dachrand am Giebel ${meters(LIMITS.verge)}` },
  { name: "Höhe des Erdgeschosses", line: `${LIMITS.floor.map((v) => v * 100).join(" bis ")} cm über der fertigen Straße` },
  { name: "Breite zur Straße", line: `Höchstens ${LIMITS.wide} m, breiter nur mit gegliederter Fassade` },
  { name: "Solaranlage", line: `Pflicht auf jedem Haus. Sie darf ${LIMITS.panels * 100} cm über das Dach ragen` },
  { name: "Schallschutz", line: "Fenster und Wände nach Lärmbereich. Schlaf- und Kinderzimmer zur lauten Seite brauchen eine Lüftung, die ohne offenes Fenster auskommt" },
], APART = { name: "Abstand zum Nachbarn", line: `Regelt die Landesbauordnung, meist mindestens ${LIMITS.apart} m und bei hohen Wänden mehr` };
const ruled = (list) => list.map((rule) => (rule.head ? rule : { color: "#1f4f9e", ...rule }));
/** The quarters: `short` for a button, the number of the plan, how the model houses differ from what is `built`, the zones, where to read more, how the cards say how loud it is, and in `rules` what holds for every plot, in the order in which people plan a house. Where the town sells no plots, `sold` says who to turn to. */
export const QUARTERS = {
  weitkamp: {
    name: "Weitkamp II", short: "Weitkamp II", nr: 143, built: "Die Häuser sind Beispiele, gebaut wird dort anderes.", zones: [1, 2, 3, 4, 5, 6], noise: { III: "III", IV: "IV, der lautere", "III und IV": "teils III, teils IV" }, loud: "Terrasse und Balkon dürfen hier nicht zur Wiedenbrücker Straße zeigen.",
    links: {
      plan: "https://www.o-sp.de/oelde/plan?pid=44122",
      town: "https://www.oelde.de/de/bauen-wohnen-umwelt/bauen-mieten-wohnen/wohnbaugrundstuecke/weitkamp-ii/",
      /** Every plot with its size and the lines of the building fields, drawn by surveyors in September 2024. */ survey: "https://www.oelde.de/medien/bauen-wohnen-umwelt/bauen-mieten-wohnen/wohnbaugrundstuecke/12192-240911-bauplatzgroessengrenzmasse.pdf",
      /** What the town tells builders about soil and water, from July 2024. */ soil: "https://www.oelde.de/medien/bauen-wohnen-umwelt/bauen-mieten-wohnen/wohnbaugrundstuecke/weitkampweg-merkblatt-fuer-bauherren-ergaenzt-2024.pdf",
      /** How the streets will look once they are finished, drawn by engineers in September 2025. */ streets: "https://www.oelde.de/medien/bauen-wohnen-umwelt/bauen-mieten-wohnen/wohnbaugrundstuecke/strassenausbau-weitkamp-ii-update-sep-2025.pdf",
    },
    rules: ruled([
      ...HOUSE,
      { head: "Garage und Garten" },
      { name: "Garage und Carport", line: `Mindestens ${LIMITS.garage} m Abstand zur Straße an der Einfahrt, Traufe höchstens 3 m, Dach begrünt` },
      { name: "Stellplätze", line: "Je angefangene 4 Stellplätze ein großer Laubbaum oder ein Pflanzstreifen von 5 m². Empfohlen ist Pflaster, das Wasser durchlässt" },
      { name: "Hecken", line: `Zur Erschließungsstraße nur heimische Hecken bis ${LIMITS.hedge} m Höhe, zu anderen öffentlichen Wegen bis ${LIMITS.high} m. Der Plan nennt ${together(Object.values(PLANTS))}. Ein Zaun steht innen und ist nicht höher` },
      { name: "Vorgarten", line: "Mindestens zur Hälfte bepflanzt. Kies und Steine höchstens auf einem Viertel der Beete, ohne dichte Folie darunter" },
      { head: "Boden und Wasser" },
      { name: "Gelände aufschütten", line: "Die Straßen liegen höher als die Grundstücke. Wer baut, trägt den Mutterboden ab und füllt danach etwa 0,7 bis 1,6 m auf. Wie viel es ist, steht beim Grundstück" },
      { name: "Keller", line: "Steht ständig im Grundwasser. Die Stadt rät zu einer Abdichtung gegen drückendes Wasser, und für den Bau muss das Grundwasser abgesenkt werden" },
      { name: "Baugrund", line: "Die Stadt rät dringend zu einem eigenen Gutachten" },
      { name: "Regenwasser", line: "Versickern ist nicht möglich, der Anschluss an den Regenkanal ist Pflicht. Empfohlen ist eine Zisterne mit 20 Litern je m² versiegelter Fläche" },
      { name: "Starkregen", line: "Der Plan verlangt im ganzen Gebiet Vorsorge, etwa dichte Lichtschächte und Kellertreppen. Kein Wasser darf zu den Nachbarn laufen" },
      { head: "Was nicht im Bebauungsplan steht" },
      { name: "Preis und freie Grundstücke", line: "Stehen auf der Seite der Stadt und ändern sich" },
      { name: "Bauen und selbst wohnen", line: "Laut Infoabend der Stadt vom Mai 2024: innerhalb von 3 Jahren bauen. Private Bauherren wohnen in ihrem Einfamilienhaus mindestens 5 Jahre selbst" },
      { name: "Heizung", line: "Die Stadtwerke Ostmünsterland bieten ein kaltes Nahwärmenetz an" },
      APART,
    ]),
  },
  hammelmann: {
    name: "Hammelmann-Gelände", short: "Hammelmann", nr: 137, built: "Die Häuser sind Beispiele. Gebaut wird dort seit 2026, und das kann anders aussehen.", zones: ["wa1", "wa2", "wa3", "wa4", "wa5", "mu2", "mu3", "hof"], noise: { IV: "IV", V: "V, der lautere", "IV und V": "teils IV, teils V" }, loud: "Terrasse oder Balkon zur Straße Zum Sundern ist hier nur erlaubt, wenn die Wohnung noch einen anderen Platz im Freien hat oder Glas davor schützt.",
    sold: "Das Gelände entwickelt die Alpha 1984 GmbH, nicht die Stadt.",
    links: { plan: "https://www.o-sp.de/oelde/plan?pid=45828", /** Who develops the site and how many homes are planned, from the company of the state that helped with the first idea. */ state: "https://nrw-urban.de/projekte/oelde-ehemaliges-hammelmann-gelaende/", /** How far they were in April 2026. */ news: "https://www.die-glocke.de/kreis-warendorf/oelde/artikel/hammelmann-areal-sieben-jahre-geplant-jetzt-wird-gebaut-1777042596" },
    rules: ruled([
      ...HOUSE,
      { head: "Garage und Garten" },
      { name: "Gemeinsame Stellplätze", line: "Wo der Plan Flächen für gemeinsame Garagen oder Stellplätze zeigt, darf auf dem übrigen Grundstück niemand parken" },
      { name: "Garage und Carport", line: `Sonst mindestens ${LIMITS.garage} m Abstand zur Straße an der Einfahrt. Traufe höchstens 3 m, Dach begrünt` },
      { name: "Zufahrt", line: "Von der Straße Zum Sundern führt keine Einfahrt auf die neuen Grundstücke" },
      { name: "Bäume auf Stellplätzen", line: "Je angefangene 4 Stellplätze ein großer Laubbaum oder ein Pflanzstreifen von 5 m². Nach höchstens 6 Stellplätzen folgt ein Baum" },
      { name: "Tiefgarage", line: "Mit ihr darf mehr vom Grundstück bebaut sein, insgesamt bis zu 80 Prozent. Auf ihr wächst ein Garten" },
      { name: "Hecken", line: `Zur Erschließungsstraße und seitlich bis zum Haus nur heimische Hecken bis ${LIMITS.hedge} m Höhe. In der Pflanzliste stehen auch ${together(Object.values(PLANTS))}. Ein Zaun steht innen und ist nicht aus Kunststoff` },
      { name: "Vorgarten", line: "Höchstens zur Hälfte befestigt. Flächen aus Schotter oder Kies sind im ganzen Garten verboten" },
      { name: "Mülltonnen", line: "Nicht im Vorgarten, und von der Straße aus nicht zu sehen" },
      { head: "Boden und Wasser" },
      { name: "Frühere Fabrik", line: "Der Boden ist laut Gutachten vom Februar 2024 vollständig saniert. Das Grundwasser wird noch gereinigt, Brunnen und Messstellen müssen so lange zugänglich bleiben" },
      { name: "Grundwasser", line: "Niemand darf es entnehmen oder nutzen, auch nicht für den Garten. Bohrungen für Erdwärme müssen dicht sein" },
      { name: "Keller", line: "Nach dem Ende der Reinigung steigt das Grundwasser. Beim Bau kann es nötig werden, Wasser abzupumpen" },
      { name: "Regenwasser", line: "Empfohlen ist ein Speicher mit 1,5 m³ je 100 m² zulässiger Grundfläche, und Pflaster, das Wasser durchlässt" },
      { name: "Starkregen", line: "Empfohlen ist ein Erdgeschoss mindestens 30 cm über der Straße. Kein Wasser darf zu den Nachbarn laufen" },
      { head: "Was nicht im Bebauungsplan steht" },
      { name: "Wer baut", line: "Die Alpha 1984 GmbH entwickelt das Gelände. Geplant sind rund 160 Wohnungen" },
      { name: "Stand", line: "Gebaut wird seit 2026. Im April war der erste Rohbau fertig, berichtete Die Glocke" },
      APART,
    ]),
  },
};
