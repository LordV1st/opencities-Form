// Finds streets, places, shops and bus stops by name. Works without the page, so it can be tested.

/** The same letters for every way to write a name: "Straße", "strasse" and "Str." are one word, and so are "Möhler" and "Moehler". */
export const plain = (text) => text.toLowerCase()
  .replace(/[äæ]/g, "ae").replace(/[öø]/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/['’`´.]/g, " ").replace(/[^a-z0-9]+/g, " ").trim()
  .replace(/str(asse)?(?=\s|$)/g, "strasse").replace(/^(st|sankt) /, "st ");

/** For people who type "Mohler" or "Wiedenbruck", without the dots. */
// Written without looking behind, which Safari can't before version 16.4. It would refuse the whole page.
const bare = (text) => text.replace(/(^|[^aeiou])([aou])e/g, "$1$2");

/** The map doesn't know house numbers, so a number at the end of an address is left out. */
export const street = (text) => text.replace(/\s+\d+\s*[a-zA-Z]?\s*$/, "");

/** How well a name fits, lower is better, or null. */
function fit(name, asked) {
  if (name === asked) return 0;
  if (name.startsWith(asked)) return 1;
  // "Langestraße" and "Bahnhof Straße" are often written the other way.
  const joined = asked.replaceAll(" ", "");
  if (joined.length > 5 && name.replaceAll(" ", "").startsWith(joined)) return 1.2;
  const words = name.split(" "), want = asked.split(" ");
  if (want.every((w) => words.some((n) => n.startsWith(w)))) return 2;
  return asked.length > 2 && name.includes(asked) ? 3 : null;
}
/** Places people mean most often come first when names fit equally well. */
const FIRST = { Stadt: 0, Ort: 0, Ortsteil: 1, Rathaus: 1 };

export function search(list, text, most = 8) {
  // A name may end in a number itself, such as "Knotenpunkt 73".
  const full = plain(text), named = full && list.some((entry) => (entry.plain ??= plain(entry.name)) === full || (/ \d+$/.test(full) && entry.plain.startsWith(full))), asked = named ? full : plain(street(text.trim())) || full;
  if (!asked) return [];
  const rough = bare(asked);
  return list.flatMap((entry) => {
    const name = (entry.plain ??= plain(entry.name)), exact = fit(name, asked), near = exact ?? (fit((entry.bare ??= bare(name)), rough) ?? NaN) + 0.5;
    return Number.isNaN(near) ? [] : [[near, FIRST[entry.kind] ?? (entry.kind.startsWith("Straße") ? 2 : 3), entry]];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].name.length - b[2].name.length || a[2].name.localeCompare(b[2].name, "de")).slice(0, most).map(([, , entry]) => entry);
}
