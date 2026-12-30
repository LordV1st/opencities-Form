// What the zoning plan of the quarter Weitkamp II (Bebauungsplan Nr. 143) allows, in our own words, and the colors of the model houses on it. The page, the tests and bauland.mjs, which lays the houses on the plots, all read the same numbers. It works without the page.
import { inWords, number, spanOf, together } from "./bau.js";

export const LINKS = {
  plan: "https://www.o-sp.de/oelde/plan?pid=44122",
  town: "https://www.oelde.de/de/bauen-wohnen-umwelt/bauen-mieten-wohnen/wohnbaugrundstuecke/weitkamp-ii/",
  /** Every plot with its size and the lines of the building fields, drawn by surveyors in September 2024. */ survey: "https://www.oelde.de/medien/bauen-wohnen-umwelt/bauen-mieten-wohnen/wohnbaugrundstuecke/12192-240911-bauplatzgroessengrenzmasse.pdf",
  /** What the town tells builders about soil and water, from July 2024. */ soil: "https://www.oelde.de/medien/bauen-wohnen-umwelt/bauen-mieten-wohnen/wohnbaugrundstuecke/weitkampweg-merkblatt-fuer-bauherren-ergaenzt-2024.pdf",
  /** How the streets will look once they are finished, drawn by engineers in September 2025. */ streets: "https://www.oelde.de/medien/bauen-wohnen-umwelt/bauen-mieten-wohnen/wohnbaugrundstuecke/strassenausbau-weitkamp-ii-update-sep-2025.pdf",
};
const TWINS = ["Doppelhäuser", "Beide Hälften gleich in Traufhöhe, Dachneigung und Material"], ROW = ["Gestaltung", "Alle Häuser einer Reihe gleich in Traufhöhe, Dachneigung und Material"], GREEN = ["Flachdach", "Muss begrünt sein, bis 5 Grad Neigung"];
const HIPPED = ["Walmdach", "Nur als Ausnahme. Der First ist dann höchstens ein Drittel so lang wie die Traufe"], THIRD = ["Drittes Geschoss", "Muss zurückspringen, auf drei Seiten 1 m und auf einer 2 m"];
/** The rules of each zone, as the tables of the plan give them. `share` is how much of a plot the house itself may cover. `eaves` and `top` count in meters from the finished street. `extras` are what only holds there, and `flats` stands for apartment houses. */
export const ZONES = {
  1: { name: "Häuser mit Satteldach", homes: "Einfamilien- oder Doppelhaus", storeys: 2, share: 0.3, roofs: ["Satteldach"], pitch: [35, 40], eaves: [0, 4.8], top: 9.5, units: 2, per: "je Haus oder Haushälfte", color: "#d55e00", extras: [["Höhere Traufe", "Als Ausnahme 2 m mehr, auf höchstens zwei Fünfteln der Firstlänge"], HIPPED, TWINS] },
  2: { name: "Flachere Dächer", homes: "Einfamilien- oder Doppelhaus", storeys: 2, share: 0.3, roofs: ["Flachdach", "Zeltdach", "Pultdach"], pitch: [0, 25], eaves: [6, 7], top: 10.5, units: 2, per: "je Haus oder Haushälfte", color: "#0072b2", extras: [GREEN, TWINS] },
  3: { name: "Reihenhäuser", homes: "Reihenhaus", storeys: 2, share: 0.4, roofs: ["Pultdach"], pitch: [5, 15], top: 7.5, units: 2, per: "je Haus", color: "#e69f00", extras: [ROW] },
  4: { name: "Kettenhäuser", homes: "Kettenhaus", storeys: 1, share: 0.4, roofs: ["Flachdach", "Pultdach"], pitch: [0, 15], top: 5.5, units: 2, per: "je Haus", color: "#cc79a7", extras: [["Bauweise", "Haus und Garage wechseln sich ab. Die Garage reicht bis an das Nachbarhaus"], GREEN, ROW] },
  5: { name: "Mehrfamilienhäuser", homes: "Mehrfamilienhaus", storeys: 3, share: 0.4, roofs: ["Satteldach", "Zeltdach"], pitch: [10, 20], eaves: [0, 10], top: 12.5, units: 6, per: "je Haus", color: "#6a5f8f", flats: true, extras: [THIRD, HIPPED] },
  6: { name: "Mehrfamilienhäuser", homes: "Mehrfamilienhaus", storeys: 3, share: 0.4, roofs: ["Satteldach", "Zeltdach"], pitch: [10, 20], eaves: [0, 10], top: 12.5, units: 10, per: "je Haus", color: "#6a5f8f", flats: true, extras: [THIRD, HIPPED] },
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
/** Walls that the plan allows, each with the color that sets off a part of it. */
export const WALLS = [
  { short: "Weiß", name: "Putz in Weiß", color: "#efece4", accent: "#c9c6be" },
  { short: "Beige", name: "Putz in Hellbeige", color: "#e2d6be", accent: "#f0ebe0" },
  { short: "Rot", name: "Klinker in Rot bis Rotbraun", color: "#95523f", accent: "#e8e3d8", brick: true },
  { short: "Bunt", name: "Klinker in Rot-Blau-Bunt", color: "#774b48", accent: "#dcd8cf", brick: true },
  { short: "Hell", name: "Klinker in Hellbeige bis Hellgrau", color: "#c9bda7", accent: "#efece4", brick: true },
];
/** Roof tiles that the plan allows. */
export const TILES = [{ name: "Anthrazit", color: "#46494d" }, { name: "Rot", color: "#9c4f3b" }, { name: "Rotbraun", color: "#754538" }, { name: "Schwarz", color: "#33353a" }];
/** Plants that the plan names for hedges, as the map calls them and as people do. */
export const PLANTS = { hornbeam: "Hainbuche", beech: "Buche", hawthorn: "Weißdorn" };
export const DOORS = ["#4a4f54", "#5d6f63", "#7a4a3c", "#3f5266"];

/** What people call the model houses, and what else to know about each. */
export const HOUSES = {
  sattel: "Haus mit Satteldach und Gaube", zwerch: "Haus mit Satteldach und Zwerchhaus", giebel: "Haus mit Giebel zur Straße", doppel: "Doppelhaushälfte mit Satteldach",
  villa: "Stadtvilla mit Zeltdach", kubus: "Haus mit begrüntem Flachdach", klein: "Kleines Haus mit begrüntem Flachdach", pult: "Haus mit Pultdach",
  reihe: "Reihenhaus mit Pultdach", reiheEnde: "Reihenhaus mit Pultdach am Ende der Reihe", kette: "Kettenhaus mit Pultdach und Garage", mfhSattel: "Mehrfamilienhaus mit Satteldach", mfhZelt: "Mehrfamilienhaus mit Zeltdach",
};

const meters = (n) => `${number(n, 2)}${Number.isInteger(n) ? "" : (n * 10) % 1 ? "" : "0"} m`, span = ([low, high]) => (low ? `${low} bis ${high} Grad` : `bis ${high} Grad`), anyOf = (list) => new Intl.ListFormat("de-DE", { type: "disjunction" }).format(list);
const roofOf = ({ roofs, pitch }) => `${anyOf(roofs)}, ${span(pitch)}`, floorsOf = ({ storeys }) => (storeys === 1 ? "1 Vollgeschoss" : `höchstens ${storeys} Vollgeschosse`), eavesOf = ({ eaves: [low, high] }) => (low ? `${meters(low)} bis ${meters(high)}` : `höchstens ${meters(high)}`);
/** The shares of a plot that the house alone and everything together may cover, in square meters. */
export const coverOf = ({ area, zone }) => { const own = area * ZONES[zone].share; return [Math.floor(own), Math.floor(own * EXTRA)]; };
export const priceOf = ({ area, euro }) => area * euro;

/** An outline of the file, in meters from its spot, in latitude and longitude. */
const ringAt = ([lat, lon]) => { const wide = 111320 * Math.cos((lat * Math.PI) / 180); return (flat) => { const out = []; for (let i = 0; i < flat.length; i += 2) out.push([lat + flat[i + 1] / 111320, lon + flat[i] / wide]); return out; }; };
/** The outline of the whole quarter in bauland.json. */
export const frameOf = ({ at, frame }) => ringAt(at)(frame);
/** Reads bauland.json for the map: every plot with its outline, the part of it where a house may stand, and the spot in the street before it where a walk starts, in latitude and longitude. */
export function plotsOf({ at, plots }) {
  const ring = ringAt(at);
  return plots.map((p) => { const outline = ring(p.ring); return { ...p, id: p.nr, ring: outline, room: ring(p.room), walk: ring(p.walk)[0], ...spanOf(outline) }; });
}
/** The houses in one color of `WALLS`, or in the mix of the file without `wall`. */
export const paintedOf = (houses, wall) => houses.map(({ nr, wall: own, tile, door, ...house }) => { const w = WALLS[wall ?? own]; return { ...house, paint: { [PAINT.wall]: w.color, [PAINT.accent]: w.accent, [PAINT.tile]: TILES[tile].color, [PAINT.door]: DOORS[door] }, ...(w.brick && { brick: [PAINT.wall] }) }; });
/** The plan for the 3D map: the streets of bauland-strassen.json, and with `built`, which is bauland-haeuser.json, the houses and gardens beside them. */
export const draftOf = ({ at, streets }, built, wall) => ({ at, kinds: {}, hedges: [], trees: [], ...built, floors: [...streets, ...(built?.floors ?? [])], houses: paintedOf(built?.houses ?? [], wall) });

const NOISE = { III: "III", IV: "IV, der lautere", "III und IV": "teils III, teils IV" };
/** The card of a plot: what may be built there, and whether the town still sells it. On a phone it opens low, so that the plot stays in view, and the rules of the zone say the rest. `shown` is whether the model house stands there. */
export function cardOf(p, free, shown) {
  const zone = ZONES[p.zone], [own, all] = coverOf(p);
  return {
    name: `Grundstück ${p.nr}`, low: true,
    ...(p.euro && { notice: `Am ${inWords(free)} frei.` }),
    rows: [
      ...(p.euro ? [["Preis", `${number(p.euro)} € je m², zusammen ${number(priceOf(p))}\u00a0€`]] : []),
      ["Größe", `${number(p.area)} m², ${p.street}`], ["Haus", `${zone.homes}, ${floorsOf(zone)}`], ["Dach", roofOf(zone)],
      ["Höhe", `${zone.eaves ? `Traufe ${eavesOf(zone)}, ` : ""}First höchstens ${meters(zone.top)}`],
      ["Grundfläche", `höchstens ${number(own)} m², mit Garage und Wegen ${number(all)} m²`], ["Lärmbereich", NOISE[p.noise]],
      ...(p.fill ? [["Aufschütten", `etwa ${p.fill.map((v) => number(v, 1)).join(" bis ")} m, nachdem der Mutterboden weg ist`]] : []),
    ],
    lines: [...(shown ? [`Hier als Beispiel: ${HOUSES[p.kind]}.`] : []), ...(p.sixty ? ["Terrasse und Balkon dürfen hier nicht zur Wiedenbrücker Straße zeigen."] : []), ...(p.strip ? ["Im Süden bleibt ein Streifen für Leitungen frei, ohne Gebäude und tief wurzelnde Bäume. An der Grenze zum Bergeler Bach muss das Gelände so hoch sein wie der Uferstreifen dort."] : []), ...(p.funded ? ["Die Hälfte der bebauten Fläche ist hier Häusern vorbehalten, die mit Mitteln der sozialen Wohnraumförderung gefördert werden könnten."] : [])],
    link: p.euro ? LINKS.town : LINKS.plan, linked: p.euro ? "Freie Grundstücke bei der Stadt" : "Plan bei der Stadt",
    foot: `${p.euro ? "Ob es noch frei ist und was es kostet, weiß die Stadt Oelde." : `Steht nicht in der Liste der freien Grundstücke vom ${inWords(free)}.`} Alles hier ist nicht verbindlich.`,
  };
}

/** The rules of one zone, as a list. Zones with the same name share a list. */
export function zoneRules(name) {
  const own = Object.values(ZONES).filter((z) => z.name === name), [zone] = own, { color } = zone, row = (name, line) => ({ color, name, line });
  return [
    row("Haus", `${zone.homes}, ${floorsOf(zone)}`), row("Dach", roofOf(zone)),
    ...(zone.eaves ? [row("Traufe", `${eavesOf(zone)} über der Straße`)] : []), row("First", `höchstens ${meters(zone.top)} über der Straße${zone.roofs.includes("Flachdach") && zone.eaves ? ". Beim Flachdach zählt nur die Traufe" : ""}`),
    row("Grundfläche", `Das Haus darf ${zone.share * 100} Prozent des Grundstücks bedecken, mit Garage und Wegen ${number(zone.share * EXTRA * 100)} Prozent`),
    row("Wohnungen", own.length > 1 ? own.map((z) => `höchstens ${z.units}`).join(" oder ") + ` ${zone.per}, je nach Baufeld` : `höchstens ${zone.units} ${zone.per}`),
    ...[...new Set(own.flatMap((z) => z.extras))].map(([name, line]) => row(name, line)),
  ];
}
/** What holds for every plot, in the order in which people plan a house. */
export const RULES = [
  { head: "Das Haus" },
  { name: "Außenwände", line: "Klinker in Rot bis Rotbraun, Rot-Blau-Bunt, Rot-Braun-Blau-Bunt oder Hellbeige bis Hellgrau. Putz in Weiß oder Hellbeige bis Hellgrau. Anderes nur für kleinere Teile" },
  { name: "Dachziegel", line: "Rot bis Rotbraun oder Anthrazit bis Schwarz, nicht glänzend" },
  { name: "Gauben und Zwerchgiebel", line: `Auf jeder Dachseite zusammen höchstens zwei Fünftel der Firstlänge, jede einzeln ein Drittel. Abstand untereinander und zum Dachrand am Giebel ${meters(LIMITS.verge)}` },
  { name: "Höhe des Erdgeschosses", line: `${LIMITS.floor.map((v) => v * 100).join(" bis ")} cm über der fertigen Straße` },
  { name: "Breite zur Straße", line: `Höchstens ${LIMITS.wide} m, breiter nur mit gegliederter Fassade` },
  { name: "Solaranlage", line: `Pflicht auf jedem Haus. Sie darf ${LIMITS.panels * 100} cm über das Dach ragen` },
  { name: "Schallschutz", line: "Fenster und Wände nach Lärmbereich. Schlaf- und Kinderzimmer zur lauten Seite brauchen eine Lüftung, die ohne offenes Fenster auskommt" },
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
  { name: "Abstand zum Nachbarn", line: `Regelt die Landesbauordnung, meist mindestens ${LIMITS.apart} m und bei hohen Wänden mehr` },
].map((rule) => (rule.head ? rule : { color: "#1f4f9e", ...rule }));
