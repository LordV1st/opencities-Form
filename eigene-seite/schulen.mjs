// How many children learn at each school, from the state's map of schools. This writes schulen.json, and `bauen.mjs` puts the numbers onto the cards of the schools.
//   node eigene-seite/schulen.mjs
// The state adds a service for each new school year. Then put it into YEARS in place of the oldest one, and run this again.
// Behind a proxy, Node needs NODE_USE_ENV_PROXY=1.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { getJson } from "../packages/opencities/src/builder/net.mjs";
import { number, together } from "./seite/bau.js";

/** Each school year with its service, and what the service calls the number of the school, its street and its pupils. */
const YEARS = [["2023/24", "Daten_Schulen_23_24", "schulnr", "str", "summe_von_adrschueli"], ["2024/25", "Schulen_24_25_Daten", "schulnr", "str", "summe_von_adrschueli"], ["2025/26", "Schulen_25_26_Daten", "schulnummer", "adresse", "anz_schueler"]];
const HOSTED = "https://www.arcgishostedserver.nrw.de/arcgis/rest/services/Hosted";
/**
 * The sites of the schools. `place` is what orte.json calls one and `houses` are its buildings, both by hand. `nr` and `street` are the state's words for it.
 * A `site` is one of several of its school. `young` says that only children learn there. `beside` is for a building of a school whose pupils count at its other sites. What lies `outside` doesn't belong to Oelde.
 */
export const SITES = [
  { nr: 168075, street: "Zur Dicken Linde 29", place: "Thomas-Morus-Gymnasium", houses: ["r153897", "w35594009", "w35594014", "w35594017", "w35594019", "w35594021", "w1110227435", "w1110227436", "w1110227437"] },
  { nr: 198201, street: "Bultstr. 20", place: "Gesamtschule Oelde (Standort 2)", site: "Bultstraße", houses: ["w323952194", "w1115962928", "w348383669", "w348383654", "w1347049516"] },
  { nr: 198201, street: "Düdingsweg 9", place: "Gesamtschule Oelde (Standort 1)", site: "Düdingsweg", houses: ["w35585214", "w685822366"] },
  { nr: 198201, beside: "Das Ganztagszentrum gehört zur Gesamtschule Oelde", place: "Gesamtschule Oelde (Ganztagszentrum)", houses: ["w35670993", "w348385479"] },
  { nr: 120832, street: "Marienstr. 13", place: "Overbergschule", young: true, houses: ["w35584408", "w348396562", "w355671399", "w355671400"] },
  { nr: 120844, street: "Schulstr. 2", place: "Lambertus-Schule Stromberg", young: true, houses: ["w193561821", "w193561843", "w193561886"] },
  { nr: 120819, street: "Zur Axt 24", place: "Albert-Schweitzer-Grundschule", young: true, houses: ["w35575479"] },
  { nr: 187550, street: "Hans-Böckler-Str. 14", place: "Erich Kästner-Schule", houses: ["r9177879"] },
  { nr: 120807, street: "Zum Drostenholz 43", place: "Edith-Stein-Schule", young: true, houses: ["w135706867", "w135706874", "w1107378800"] },
  { nr: 120790, street: "Von-Ketteler-Str. 6", place: "Von-Ketteler-Schule - Standort Oelde", site: "Oelde", young: true, houses: ["r2323934", "w174000362", "w873068687"] },
  { nr: 120790, street: "Kolpingstr. 7", place: "Von-Ketteler-Schule - Standort Lette", site: "Lette", young: true, houses: ["w41551950"] },
  { nr: 120583, street: "Elsterbergweg 50", place: "Kardinal-von-Galen-Schule", outside: true, young: true, houses: ["w116806301"] },
  { nr: 195261, street: "Am Schulplatz 1", place: "Mosaikschule Ennigerloh, Standort Ostenfelde", site: "Ostenfelde", outside: true, young: true, houses: ["w239783138"] },
];
const counted = SITES.filter((s) => !s.beside);

/** The state rounds every number to a multiple of five, so two years that lie this close may be the same. */
const CLOSE = 5, FOOT = "Zahlen des Statistischen Landesamts (IT.NRW), auf Fünfer gerundet.";
const about = (n) => `etwa ${number(n)}`;
const since = ([now, before]) => (Math.abs(now - before) <= CLOSE ? "etwa so viele wie im Jahr davor" : `rund ${number(Math.abs(now - before))} ${now > before ? "mehr" : "weniger"} als im Jahr davor`);
/** What the page says about the schools, by the `houses` and by the `places` of orte.json: what a card in karte.js needs, with a row for each year before, and `short` for a list. `total` is for all of Oelde. */
export function schoolsOf({ years, pupils }) {
  const [year, ...past] = years.toReversed(), houses = {}, places = {};
  /** How many learn at these sites, the newest year first. */
  const sum = (sites) => sites.map(({ place }) => pupils[place]).reduce((a, b) => a.map((n, i) => n + b[i])).toReversed();
  for (const s of SITES) {
    const others = counted.filter((o) => o.nr === s.nr && o !== s), named = together(others.map((o) => o.site)), counts = sum(s.beside ? others : [s]);
    const many = `${about(counts[0])} ${s.young ? "Kinder" : "Kinder und Jugendliche"}`, where = s.beside ? `ihren Standorten ${named} zusammen` : s.site ? "diesem Standort" : "dieser Schule";
    const text = [`Im Schuljahr ${year} lernten an ${where} ${many}, ${since(counts)}.`];
    if (s.beside) text.unshift(`${s.beside}.`);
    else if (others.length) text.push(`Zusammen mit dem Standort ${named} waren es ${about(sum([s, ...others])[0])}.`);
    places[s.place] = { lines: [text.join(" ")], rows: past.map((y, i) => [`Schuljahr ${y}`, about(counts[i + 1])]), foot: FOOT, ...(!s.beside && { short: many }) };
    for (const id of s.houses) houses[id] = places[s.place];
  }
  return { houses, places, total: `Im Schuljahr ${year} lernten an den Oelder Schulen zusammen ${about(sum(counted.filter((s) => !s.outside))[0])} Kinder und Jugendliche.` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const numbers = [...new Set(SITES.map((s) => s.nr))].join(",");
  const byYear = await Promise.all(YEARS.map(async ([year, service, nr, street, count]) => {
    const { features, error } = await getJson(`${HOSTED}/${service}/FeatureServer/0/query?${new URLSearchParams({ where: `${nr} in (${numbers})`, outFields: [nr, street, count].join(), returnGeometry: false, f: "json" })}`, { maxAge: 0 });
    if (error) throw new Error(`${service} answers: ${error.message}`);
    return counted.map((s) => {
      const found = features.map((f) => f.attributes).filter((a) => a[nr] === s.nr && a[street] === s.street);
      if (found.length !== 1 || !(found[0][count] > 0)) throw new Error(`${service} has no single number for ${s.nr}, ${s.street}. Look at how it writes that street in ${year}.`);
      return found[0][count];
    });
  }));
  const pupils = Object.fromEntries(counted.map(({ place }, i) => [place, byYear.map((all) => all[i])]));
  const file = { source: "© Landesbetrieb Information und Technik Nordrhein-Westfalen (IT.NRW), Schulkarte", url: "https://www.giscloud.nrw.de/arcgis/apps/experiencebuilder/experience?id=f1dc5c9e0b104068b161d426b7000434", license: "Datenlizenz Deutschland Namensnennung 2.0", read: new Date().toISOString().slice(0, 10), years: YEARS.map(([year]) => year), pupils };
  writeFileSync(new URL("schulen.json", import.meta.url), `${JSON.stringify(file).replace(/("pupils":\{|\],)"/g, '$1\n"')}\n`);
  console.log(schoolsOf(file).total);
}
