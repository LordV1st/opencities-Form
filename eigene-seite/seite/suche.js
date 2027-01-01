// Finds streets, places, shops and bus stops by name. Works without the page, so it can be tested.

/** The same letters for every way to write a name: "Straße", "strasse" and "Str." are one word, and so are "Möhler" and "Moehler", and "Pott’s" and "Potts". "Nr." before a number says nothing. */
export const plain = (text) => text.toLowerCase()
  .replace(/[äæ]/g, "ae").replace(/[öø]/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/['’`´](?=s( |$))/g, "").replace(/['’`´.]/g, " ").replace(/[^a-z0-9]+/g, " ").trim()
  .replace(/(^| )nr (?=\d)/g, "$1").replace(/str(asse)?(?=\s|$)/g, "strasse").replace(/^(st|sankt) /, "st ");

/** What people also call something, and the one word that the map has for it: the names to find before their last letter is there too, from how many letters on, and how they look inside a longer text. "Kinder" alone may still become "Kinderarzt". */
const CALLED = [
  ["ladesaeule", 6, ["ladestationen", "ladepunkte", "ladeparks", "stromtankstellen"], /(^| )(?:lade(?:saeulen|station(?:en)?|punkte?|parks?)|(?:strom|elektro|e )tankstellen?)(?= |$)/g],
  ["buecherei", 6, ["bibliotheken"], /(^| |stadt)bibliothek(?:en)?(?= |$)/g],
  ["kita", 7, ["kindertagesstaetten"], /(^| )kindertagesstaetten?(?= |$)/g],
  ["friseur", 5, ["frisoere", "friseure", "frisoersalons", "friseursalons"], /(^| )fris(?:oer|eur)(?:e|salons?)?(?= |$)/g],
  ["bank", 4, ["geldautomaten", "bankautomaten", "banken"], /(^| )(?:(?:geld|bank)automaten?|banken)(?= |$)/g],
];
const synonym = (text) => CALLED.find(([, least, names]) => text.length >= least && names.some((n) => n.startsWith(text)))?.[0] ?? CALLED.reduce((t, [word, , , inside]) => t.replace(inside, `$1${word}`), text);

/** For people who type "Mohler" or "Wiedenbruck", without the dots. */
// Written without looking behind, which Safari can't before version 16.4. It would refuse the whole page.
const bare = (text) => text.replace(/(^|[^aeiou])([aou])e/g, "$1$2");

/** The map doesn't know house numbers, so a number at the end of an address is left out. */
export const street = (text) => text.replace(/\s+\d+\s*[a-zA-Z]?\s*$/, "");

/** The same for words that stay, such as the kinds of places. They are asked for with every letter that people type. */
const KNOWN = new Map(), once = (text) => { let is = KNOWN.get(text); if (is === undefined) KNOWN.set(text, (is = plain(text))); return is; };

/** How well a name fits, lower is better, or null. */
function matching(asked) {
  // Prepare the question once for all names, kinds and synonyms.
  const numbered = /\d[a-z]?$/.test(asked), joined = asked.replaceAll(" ", ""), parts = asked.split(" ").map((w) => ` ${w}`);
  return (name) => {
    if (name === asked) return 0;
    // "Bebauungsplan 4" means number 4 and not 42.
    if (numbered && ` ${name} `.includes(` ${asked} `)) return 0.9;
    if (name.startsWith(asked)) return 1;
    // "Langestraße" and "Bahnhof Straße" are often written the other way.
    if (joined.length > 5 && (name.includes(" ") ? name.replaceAll(" ", "") : name).startsWith(joined)) return 1.2;
    const words = ` ${name}`;
    if (parts.every((part) => words.includes(part))) return 2;
    return asked.length > 2 && name.includes(asked) ? 3 : null;
  };
}
/** Places people mean most often come first when names fit equally well. */
const FIRST = { Thema: 0, Stadt: 0, Ort: 0, Ziel: 0, Liste: 1, Ortsteil: 1, Rathaus: 1, Haltestelle: 4 };
/** Kinds that are too many to list, or that say nothing about what is there. */
export const PLAIN = /^(Straße|Ort|Ortsteil|Stadt|Flur|Thema|Liste|Ziel)(,|$)/;
/** What a place is, and what it is `also`, such as a container for glass that takes clothes too. */
const kindsOf = ({ kind, also = [] }) => [kind, ...also];
/** How well someone asks for everything of this kind, such as every "Spielplatz". The whole word counts more than its beginning, so "Park" finds parks before car parks. */
function kindsMatching(fit) {
  const scores = new Map();
  return (kind) => {
    if (!scores.has(kind)) {
      const is = fit(once(kind));
      scores.set(kind, is === 0 ? 1 : is === 1 || is === 1.2 ? 1.95 : 9);
    }
    return scores.get(kind);
  };
}

/** What else someone may mean: "Zahnarzt in Stromberg" is "Zahnarzt Stromberg". "Bus nach Stromberg" asks for the buses and for Stromberg, and "Weg zum Bahnhof" for the station. */
const meant = (list, text, most, off, known) => {
  const [, what, to, where] = text.match(/^(.+?) (?:(nach|zum|zur)|in|im|am|beim?) (.+)$/) ?? [];
  if (!what) return [];
  return to ? [...(/^(fuss|lauf)?wege?$/.test(what) ? [] : search(list, what, most, off, known).filter((entry) => entry.kind === "Thema")), ...search(list, where, most, off, known)] : search(list, `${what} ${where}`, most, off, known);
};

/** Whether two words differ by a single slip: a letter that is wrong, missing or too many, or two that changed places. With `begun` the first is enough if it is the beginning of the second, for people who are still typing. */
const slipped = (asked, word, begun) => {
  let i = 0;
  while (i < asked.length && asked[i] === word[i]) i++;
  const [a, w] = [asked.slice(i), word.slice(i)], same = (x, y) => (begun ? y.startsWith(x) : x === y);
  return same(a.slice(1), w) || same(a, w.slice(1)) || same(a.slice(1), w.slice(1)) || (a.length > 1 && a[0] === w[1] && a[1] === w[0] && same(a.slice(2), w.slice(2)));
};
/** An umlaut is one letter for whoever leaves it out, as in "Bürgerbro", even though it is compared as two. */
const WHOLE = new Map(), whole = (word) => { let is = WHOLE.get(word); if (is === undefined) WHOLE.set(word, (is = word.replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/ue/g, "ü"))); return is; };
/** Every word that finds an entry. */
const wordsIn = (entry) => (entry.all ??= [...new Set([(entry.plain ??= plain(entry.name)), ...kindsOf(entry).map(once), ...(entry.words ?? []).map(once), once(entry.town ?? "")].flatMap((t) => t.split(" ")).filter((w) => w.length > 3))]);
/** What someone most likely meant who made a slip in a word, such as "Rathhaus", or null. A word that begins like one from the list is right as it is, and a short one or a number could become anything. */
const mended = (list, asked) => {
  const many = new Map();
  for (const word of [...CALLED.flatMap(([, , names]) => names), ...list.flatMap(wordsIn)]) many.set(word, (many.get(word) ?? 0) + 1);
  const known = [...many.keys()].sort((a, b) => many.get(b) - many.get(a));
  const now = asked.split(" ").map((w) => {
    if (w.length < 4 || /\d/.test(w) || known.some((k) => k.startsWith(w))) return w;
    const slips = (k, begun) => slipped(w, k, begun) || (whole(k) !== k && slipped(whole(w), whole(k), begun));
    return known.find((k) => slips(k)) ?? known.find((k) => w.length > 4 && slips(k, true)) ?? w;
  }).join(" ");
  return now === asked ? null : now;
};

/** Finds what people type, and what they meant if that finds nothing. `off` says how far away an entry is, in meters. It sorts what fits by its kind, such as every "Apotheke", or by the first word of its name, such as every "Ladesäule", streets that begin alike, and places of the same name. */
export function search(list, text, most = 8, off = () => 0, /** What it found for parts of the same text, which come up again and again in a long one. */ known = new Map()) {
  if (known.has(text)) return known.get(text);
  const found = find(list, text, most, off, known), better = found.length ? null : mended(list, plain(street(text.trim()))), all = better ? find(list, better, most, off, known) : found;
  known.set(text, all);
  return all;
}
function find(list, text, most, off, known) {
  // A name may have a number itself, such as "Knotenpunkt 73" or "Bebauungsplan Stromberg Nr. 5".
  const full = plain(text), named = full && list.some((entry) => (entry.plain ??= plain(entry.name)) === full || (/(^| )\d+[a-z]?$/.test(full) && (entry.plain.startsWith(full) || ` ${entry.plain} `.includes(` ${full} `)))), asked = named ? full : synonym(plain(street(text.trim())) || full);
  if (!asked) return [];
  const rough = bare(asked), fit = matching(asked), looseFit = rough === asked ? fit : matching(rough), kindFit = kindsMatching(fit);
  const found = list.flatMap((entry) => {
    const name = (entry.plain ??= plain(entry.name)), exact = fit(name), loose = exact === null ? looseFit(entry.bare ??= bare(name)) : null;
    // Three letters without their dots are in the middle of many words, such as "SØR" in "Versorgung".
    // A stop is called after what stands there, and people mean that.
    const near = exact === 0 && entry.kind === "Haltestelle" ? 1 : exact ?? (loose === null || (loose === 3 && rough.length < 4) ? 9 : loose + 0.5);
    const road = entry.kind.startsWith("Straße"), first = FIRST[entry.kind] ?? (road ? 2 : 3);
    // Other words for a theme or a list, such as "Strom" for the wind turbines, and then what a place is.
    const word = asked.length > 1 ? Math.min(...(entry.words ?? []).map((w) => fit(once(w)) ?? 9)) : 9, called = word < 2 ? (word ? 1.5 : 0.5) : 9;
    // Whoever asks for a kind gets the nearest first. It doesn't matter whether the name begins with that word too, as in "Parkplatz Lange Straße".
    // What there is only one of, such as the town hall, the station or the police, stays ahead of its list and of streets and stops named after it.
    const kind = asked.length <= 2 || PLAIN.test(entry.kind) ? 9 : entry.also?.length ? Math.min(kindFit(entry.kind), ...entry.also.map(kindFit)) : kindFit(entry.kind);
    const begins = kind < 9 && name.startsWith(once(entry.kind)), alone = begins && !list.some((e) => e !== entry && kindsOf(e).includes(entry.kind)), best = alone ? (kind === 1 ? 0 : near) : begins ? kind : Math.min(near, called, kind);
    // "Parkplatz Stromberg" means those in Stromberg, and not the one at "Stromberger Tor" in Oelde.
    if (entry.town && exact !== 0 && !PLAIN.test(entry.kind) && kindsOf(entry).some((kind) => asked === `${once(kind)} ${once(entry.town)}`)) return [[0.9, 0, off(entry), entry]];
    if (best <= 2) return [[best, alone ? 0.5 : best === kind ? 1 : first, (best !== called && (entry.inside || kind < 9 || road)) || best === 0 ? off(entry) : 0, entry]];
    // "Zahnarzt Stromberg": what it is, and the town it is in, or the street that tells it from others of its name. "E-Auto tanken": several words for one theme.
    if ((entry.town || entry.street || entry.words) && asked.includes(" ") && (fit(entry.wide ??= [...(entry.words ?? kindsOf(entry)), entry.town ?? "", entry.street ?? "", name].map(once).join(" ")) ?? 9) <= 2) return [[entry.town || entry.street ? 2.3 : 2.4, 0, off(entry), entry]];
    return near < 9 ? [[near, first, 0, entry]] : [];
  });
  const best = found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3].name.length - b[3].name.length || a[3].name.localeCompare(b[3].name, "de")).map(([, , , entry]) => entry);
  return [...new Set([...best, ...(named ? [] : meant(list, asked, most, off, known))])].slice(0, most);
}
