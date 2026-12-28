// The aircraft in the sky around Oelde, from the open network adsb.lol, and where scheduled flights come from and go to, from the
// open directory of the Virtual Radar Server project. The question is always for the same circle around the town.
//
// An aircraft sends who it is, and with a small one that can be a private person. So only airlines get a name here. All others leave
// this file as "Kleinflugzeug", "Hubschrauber" and so on, without what they are called, and not at all close to the ground, where
// anyone could see whose field or roof they land on. Military ones, and those whose owners asked not to be shown, are left out.
import AIRLINES from "./fluglinien.json" with { type: "json" };
import { apart, MIDDLE, toward } from "./erde.js";
import { TYPES } from "./flugzeugtypen.js";

const HOME = "https://api.adsb.lol/v2/point", ROUTES = "https://vrs-standing-data.adsb.lol/routes";
/** How far the circle reaches, in nautical miles, which are about 60 km. */
const REACH = 33;
/** At most so many aircraft, the nearest first. Each may ask for its route once, and a source may ask 40 questions. */
const MOST = 36;
/** Who isn't an airline shows only from this height over the sea, in meters. The hills here end at 330. */
const LOWEST = 600;
/** A position older than this says little about where an aircraft is now, in seconds. */
const STALE = 30;
/** Satellites measure the height over an even ellipsoid. The sea lies about this many meters higher here. */
const SEA = 46;
const FOOT = 0.3048, KNOT = 1.852;

/** How the directory writes cities that have another name in German, or that need fewer words, by the code of the airport. */
const CITIES = {
  MUC: "München", CGN: "Köln/Bonn", FRA: "Frankfurt", FMO: "Münster/Osnabrück", LEJ: "Leipzig/Halle", PAD: "Paderborn/Lippstadt", FKB: "Karlsruhe/Baden-Baden", GWT: "Sylt",
  VIE: "Wien", KLU: "Klagenfurt", GVA: "Genf", EAP: "Basel", LUX: "Luxemburg", LGG: "Lüttich", ANR: "Antwerpen", BRU: "Brüssel", CRL: "Charleroi", OST: "Ostende",
  CPH: "Kopenhagen", GOT: "Göteborg", NYO: "Stockholm-Skavsta", VST: "Västerås", TRF: "Oslo-Torp", KEF: "Reykjavik",
  WAW: "Warschau", WMI: "Warschau-Modlin", GDN: "Danzig", KRK: "Krakau", KTW: "Kattowitz", POZ: "Posen", WRO: "Breslau", SZZ: "Stettin", RZE: "Rzeszow", LCJ: "Lodz", PRG: "Prag", BRQ: "Brünn",
  FCO: "Rom", CIA: "Rom-Ciampino", MXP: "Mailand", LIN: "Mailand-Linate", VCE: "Venedig", NAP: "Neapel", FLR: "Florenz", TRN: "Turin", GOA: "Genua", TRS: "Triest",
  ATH: "Athen", CFU: "Korfu", RHO: "Rhodos", JTR: "Santorin", CHQ: "Chania", LCA: "Larnaka", MLA: "Malta",
  LIS: "Lissabon", FNC: "Madeira", PDL: "Azoren", AGP: "Malaga", PMI: "Palma", TFS: "Teneriffa", TFN: "Teneriffa-Nord", SPC: "La Palma", XRY: "Jerez", VIT: "Vitoria", LEI: "Almeria",
  ORY: "Paris-Orly", BVA: "Paris-Beauvais", LBG: "Paris-Le Bourget", NCE: "Nizza", SXB: "Straßburg", LGW: "London-Gatwick", STN: "London-Stansted", LTN: "London-Luton", LCY: "London-City", SEN: "London-Southend", EMA: "East Midlands",
  OTP: "Bukarest", BBU: "Bukarest", IAS: "Iasi", PRN: "Pristina", RMO: "Chisinau", KBP: "Kiew", IEV: "Kiew",
  SAW: "Istanbul-Sabiha", ADB: "Izmir", EVN: "Eriwan", TBS: "Tiflis", BGW: "Bagdad", EBL: "Erbil", IKA: "Teheran",
  CAI: "Kairo", SSH: "Scharm el-Scheich", ALG: "Algier", TNG: "Tanger", RAK: "Marrakesch", ADD: "Addis Abeba", CPT: "Kapstadt",
  DWC: "Dubai-Al Maktoum", RUH: "Riad", JED: "Dschidda", KWI: "Kuwait", DEL: "Neu-Delhi", BLR: "Bengaluru", MLE: "Malediven", TAS: "Taschkent", BSZ: "Bischkek",
  PEK: "Peking", PKX: "Peking-Daxing", HKG: "Hongkong", TPE: "Taipeh", HND: "Tokio", NRT: "Tokio-Narita", SIN: "Singapur", SGN: "Ho-Chi-Minh-Stadt",
  EWR: "New York-Newark", MEX: "Mexiko-Stadt", CUN: "Cancun", HAV: "Havanna", GRU: "Sao Paulo", GIG: "Rio de Janeiro",
};
/** The city of an airport in a few words. */
export const cityOf = ({ iata, location, name }) => CITIES[iata] ?? ((location ?? name ?? "").split(/[/,(]/)[0].replace(/ Island$/, "").trim() || iata);

const turned = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/** Which part of its route an aircraft is on, or null when none fits where it is and where it goes. The directory is kept by volunteers, so some of its routes are old. */
export function legOf(airports, { at, way, climb }) {
  let best = null, least = Infinity;
  for (const [i, to] of airports.entries()) {
    const from = airports[i - 1];
    if (!from) continue;
    const [a, b] = [from, to].map((p) => [p.lat, p.lon]), whole = apart(a, b), left = apart(at, b), done = apart(a, at);
    if (done + left > whole * 1.2 + 100) continue;
    // Around an airport it turns, and then only up or down says whether it leaves or arrives.
    const off = turned(toward(at, b), way), fits = (done < 80 && climb > 1.5) || (left < 80 && climb < -1.5) || off < 80;
    if (fits && off < least) { least = off; best = { from, to }; }
  }
  return best;
}

/** What an aircraft without a name is called, and its shape. */
const plain = ({ category = "", t = "", gs = 0 }) => {
  if (category === "A7" || /^(H\d|EC\d|AS[356]\d|R[246]6$|R44|R22|B06|B4[02]|A1[06]9|A139|BK17|EH10|S76|S92|G2CA)/.test(t)) return ["Hubschrauber", "helicopter"];
  if (category === "B1") return ["Segelflugzeug", "glider"];
  if (category === "B2") return ["Ballon oder Luftschiff", "balloon"];
  // Fast ones have jet engines, and the others a propeller.
  return gs > 300 ? ["Flugzeug", "small"] : ["Kleinflugzeug", "light"];
};
/** A number that stays the same for an aircraft and names nobody. */
const numberOf = (hex) => { let h = 2166136261; for (const c of `oelde ${hex}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return `f${(h >>> 0).toString(36)}`; };
const round = (n, digits) => Number(n.toFixed(digits));

/** What the page may know of one aircraft, or null for one that it doesn't show. `call` is how an airline's flight calls itself on the radio. */
export function planeOf(a) {
  // What stands on the ground says "ground" for its height. B3 are parachutists, B6 drones, and C things that aren't aircraft.
  const up = Number.isFinite(a.alt_geom) ? a.alt_geom * FOOT - SEA : Number.isFinite(a.alt_baro) ? a.alt_baro * FOOT : null;
  if (!a.hex || up === null || a.alt_baro === "ground" || !Number.isFinite(a.lat) || !Number.isFinite(a.lon) || !(a.seen_pos <= STALE) || /^(B[36]|C)/.test(a.category ?? "")) return null;
  // The network marks military aircraft with 1, and with 4 and 8 those whose owners asked for privacy.
  if (a.dbFlags & (1 | 4 | 8)) return null;
  const call = (a.flight ?? "").trim(), line = /^[A-Z]{3}\d[0-9A-Z]{0,4}$/.test(call) ? AIRLINES.names[call.slice(0, 3)] : undefined, type = TYPES[a.t] ?? (!a.t && /^A[345]$/.test(a.category ?? "") ? [undefined, "jet"] : undefined);
  const known = Boolean(line && type), [name, shape] = type ? ["Flugzeug", type[1]] : plain(a);
  if (!known && up < LOWEST) return null;
  return {
    id: numberOf(a.hex), at: [round(a.lat, 4), round(a.lon, 4)], ago: round(a.seen_pos, 1), high: Math.round(up), speed: Math.round((a.gs ?? 0) * KNOT), way: Math.round(a.track ?? a.true_heading ?? 0), climb: round(((a.baro_rate ?? a.geom_rate ?? 0) * FOOT) / 60, 1), shape,
    ...(known ? { line, call, type: type[0] } : { name }),
  };
}

/** The routes that this server asked for lately, by call sign, also those that the directory doesn't have. They hardly ever change, and it forgets them when it rests. */
const asked = new Map();
async function routeOf(get, call) {
  if (!asked.has(call)) {
    if (asked.size > 2000) asked.clear();
    // Without an answer the flight has no destination this time. That is no reason to show no aircraft at all.
    try { asked.set(call, (await get(`${ROUTES}/${call.slice(0, 2)}/${call}.json`, { patience: 2000 }))._airports ?? []); }
    catch (error) { if (!error.message.startsWith("404")) return []; asked.set(call, []); }
  }
  return asked.get(call);
}
const place = (airport) => ({ name: cityOf(airport), code: airport.iata, at: [round(airport.lat, 3), round(airport.lon, 3)] });

export const flug = {
  every: 60, keep: 150, optional: true,
  about: `Flugzeuge: <a href="https://www.adsb.lol/docs/privacy-license" rel="noopener">adsb.lol</a>, ein offenes Netz von Freiwilligen, die mit eigenen Antennen die Funksignale von Flugzeugen empfangen. Von dort kommt auch das Verzeichnis der Strecken`,
  credit: { name: "adsb.lol", url: "https://www.adsb.lol/", license: "ODbL-1.0", used: `Standort, Höhe, Tempo und Rufzeichen der Flugzeuge im Umkreis von etwa 60 Kilometern, vereinfacht. Strecken und Fluglinien stammen aus dem gemeinfreien Verzeichnis von <a href="https://github.com/vradarserver/standing-data" rel="noopener">Virtual Radar Server</a>` },
  async load(get, now, last) {
    // Whoever has no key of their own shares the few questions a day of everyone at the same address, and Cloudflare's addresses are shared by many.
    const { ac } = await get(`${HOME}/${MIDDLE.join("/")}/${REACH}`, { key: ["x-api-key", "ADSBLOL_KEY"] });
    if (!Array.isArray(ac)) throw new Error("No list of aircraft");
    const planes = ac.map(planeOf).filter(Boolean).sort((a, b) => apart(a.at, MIDDLE) - apart(b.at, MIDDLE)).slice(0, MOST);
    // Most of them were there a minute ago, so few routes are new, also for a server that just woke up.
    const known = new Map((last ?? []).filter((p) => p.to).map((p) => [p.call, p]));
    const list = await Promise.all(planes.map(async (p) => {
      if (known.has(p.call)) { const { from, to } = known.get(p.call); return { ...p, from, to }; }
      const leg = p.call && legOf(await routeOf(get, p.call), p);
      return leg ? { ...p, from: place(leg.from), to: place(leg.to) } : p;
    }));
    // The flights of airlines come first, because they have more to tell.
    return list.sort((a, b) => Boolean(b.call) - Boolean(a.call));
  },
};
