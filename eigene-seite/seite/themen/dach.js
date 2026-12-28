import { monthOf, number, powerOf, TAP } from "../bau.js";
import { facingOf, openRoofs, roughly, YIELDS } from "../dach.js";

let roofs = null, /** The place in YIELDS of the one color that is on the map, or null for all of them. */ only = null, on = false;
// `bauen.mjs` lays the roofs on the map and puts them in a file of their own, which only this theme loads.
const wanted = () => (roofs ??= import("oelde:daecher").then(({ default: file }) => fetch(new URL(file, import.meta.url))).then((r) => { if (!r.ok) throw new Error(`The roofs could not be loaded (${r.status}).`); return r.json(); }).then(openRoofs).catch((error) => { roofs = null; throw error; }));
const lay = async (city) => { const { pieces, houses, kinds } = await wanted(); if (on) await city.roofs({ pieces, houses, colors: kinds.map((k) => (only === null || only === k ? YIELDS[k].color : null)) }); };
const kilowatts = (kw) => powerOf(kw, kw < 100 ? 1 : 0), hours = (year) => `etwa ${roughly(year)} Kilowattstunden`;

/** How much solar power each roof could give. The state works it out from a laser scan, so nothing here says that a roof is good or bad. */
export const dach = {
  id: "dach", name: "Solarpotenzial", short: "Dächer", group: "energie", icon: "i-roof", color: "#1d6f6a",
  line: "Wie viel Solarstrom ein Dach liefern könnte", words: ["Photovoltaik", "PV", "Solardach", "Solarkataster", "Dachfläche", "Sonne", "Strom"], layer: "city", taps: "onRoof",
  on(city) { on = true; return lay(city); },
  // The list takes a lot of memory. Browsers keep the file, so it is soon back.
  off(city) { on = false; only = roofs = null; void city.roofs(null); },
  near: ({ within, distance }) => (distance > 60 && distance < 1500 ? within("Straße") / 12 : 0),
  // People ask for their own roof, so the view stays close to the one they had.
  over: ({ above }) => above(300),
  panel: (city, { refresh }) => ({
    text: only === null ? "Die Farbe zeigt, wie viel Strom ein Kilowatt Solarmodule auf einem Dach im Jahr liefern könnte. Nach Süden ist es mehr, nach Norden und im Schatten weniger." : `Zu sehen sind nur Dächer, auf denen ein Kilowatt Module im Jahr ${YIELDS[only].name} Kilowattstunden liefern könnte. Dieselbe Farbe noch einmal ${TAP}, um alle Dächer zu sehen.`,
    swatches: YIELDS.map(({ label, name, color }, k) => ({ color, name: label, title: `${name} Kilowattstunden im Jahr je Kilowatt`, pressed: only === k, press: () => { only = only === k ? null : k; void lay(city); refresh(); } })),
    note: `Kilowattstunden im Jahr je Kilowatt Module. Für mehr ein Haus ${TAP}. Dächer ohne Farbe sind zu klein, zu schattig oder neuer als die Messung. Das ist eine Rechnung des Landes und ersetzt keine Beratung.`,
  }),
  /** The map only gets the outlines, and says which roof and building someone tapped. */
  find: async (tap) => (await wanted()).cardOf(tap),
  card({ scanned, name, plant, roof, roofs: all }) {
    const there = plant ? [["Schon da", `${powerOf(plant[0])}, seit ${monthOf(plant[1])}${plant[2] ? ", zusammen mit anderen Gebäuden" : ""}`]] : [];
    // The register may know the roof all the same: some don't fit the roofs of the map, and some people asked to leave theirs out.
    if (!roof) return { name, note: `Für dieses Haus zeigt die Karte keine Zahlen aus dem Solarkataster. Das Dach kann zu klein oder zu schattig sein, das Haus kann neuer sein als die Messung von ${scanned}, oder die Fläche passt nicht zur Karte.`, rows: there };
    const sum = (key) => all.reduce((n, r) => n + r[key], 0), one = all.length === 1;
    return {
      name, note: `Rechnerisch passen hier bis zu ${number(sum("modules"))} Module hin.`,
      rows: [
        ["Leistung", `bis zu ${kilowatts(sum("kw"))}`], ["Strom im Jahr", hours(sum("year"))],
        [one ? "Dachfläche" : "Diese Fläche", `${facingOf(roof)}, ${number(roof.size)} m²`],
        ...(one ? [] : [["Davon hier", `${kilowatts(roof.kw)}, ${hours(roof.year)}`]]),
        ...there,
      ],
      foot: `Berechnet vom Land aus einem Laserscan von ${scanned}. Das ersetzt keine Beratung: Ob das Dach die Module trägt, muss eine Fachfirma prüfen.${plant ? "" : " Ob hier schon Module liegen, weiß die Karte nur bei großen Anlagen."}`,
    };
  },
};
