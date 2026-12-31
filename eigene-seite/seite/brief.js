// A letter that a visitor sends: what it says, its photos, and a picture of the map with the spot. The page packs it, the program
// at Cloudflare looks it through and keeps it, and the inbox opens it again. All three use this, so they can't disagree. Works
// without the page, so it can be tested.
//
// A packed letter is four bytes with the length of its words, the words as JSON in UTF-8, and then its pictures one after the
// other, the one of the map last. Pictures are JPEG files that the page has made anew, so nothing hides in them, such as where
// a photo was taken.

/** What a letter can be about, and what it can't go without, in the order in which the form asks for it. A `bare` one has neither photos nor a spot. */
export const KINDS = {
  nachbau: { name: "Fotos zum Nachbauen", needs: ["photos", "spot"] },
  fehler: { name: "Fehler auf der Karte", needs: ["text"] },
  idee: { name: "Idee oder Lob", needs: ["text"], bare: true },
};
/** The most that a letter holds: photos, bytes of one picture, bytes of all of it, and letters of its text. */
export const MOST = { photos: 6, picture: 1_600_000, all: 11_500_000, text: 3000 };
/** The longest words around a full text, in bytes, when every letter needs the most that JSON can take for it. */
const WORDS = 24_000;

/** Leaves the same when it is cut once more, because a letter is checked that way. */
const cut = (text, most) => text.trim().slice(0, most).trim();
const line = (text, most) => (typeof text === "string" ? cut(text.replace(/[\u0000-\u001f\u007f]+/g, " "), most) : "");
const fits = (value, pattern) => (typeof value === "string" && pattern.test(value) ? value : "");
const at = (spot) => Array.isArray(spot) && spot.length === 2 && spot.every(Number.isFinite) && Math.abs(spot[0]) <= 90 && Math.abs(spot[1]) <= 180;
/** Without the signs that would add something to a link for an answer, such as another recipient. */
export const EMAIL = /^[^\s@<>"',;:?&=%#/\\]{1,64}@[^\s@<>"',;:?&=%#/\\]{1,120}\.[^\s@<>"',;:?&=%#/\\.]{2,20}$/;
/** The words of a letter in their one valid form, or null. `at` is the spot, `view` how the map showed it, as in a link, `name` and `building` what stands there if the page knows it, and `own` says that the photos may be used. `sizes` are the bytes of each picture. A spot always comes with a picture of the map, which is the last one. */
export function wordsOf({ kind, text, email, spot, own, sizes } = {}) {
  if (!Object.hasOwn(KINDS, kind) || !Array.isArray(sizes) || !sizes.every((n) => Number.isInteger(n) && n > 0 && n <= MOST.picture)) return null;
  const { bare } = KINDS[kind], maps = !bare && at(spot?.at) ? 1 : 0, photos = sizes.length - maps;
  if (photos < 0 || photos > (bare ? 0 : MOST.photos)) return null;
  return {
    kind, text: typeof text === "string" ? cut(text.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " "), MOST.text) : "", email: fits(email, EMAIL), own: own === true, sizes,
    spot: maps ? { at: spot.at.map((n) => Math.round(n * 1e6) / 1e6), view: fits(spot.view, /^blick=[-\d.,]{1,120}$/), name: line(spot.name, 80), building: fits(spot.building, /^[\w-]{1,60}$/) } : null,
  };
}
/** What a letter still needs, or null. */
export const lacks = ({ kind, text, own, spot, sizes }) => {
  const has = { text, spot, photos: sizes.length > (spot ? 1 : 0) };
  return KINDS[kind].needs.find((part) => !has[part]) ?? (has.photos && !own ? "own" : null);
};

/** Packs a letter. `pictures` are the photos, and with a spot the last one is the map. */
export const pack = (words, pictures) => {
  const said = new TextEncoder().encode(JSON.stringify(wordsOf({ ...words, sizes: pictures.map((p) => p.size) }))), head = new DataView(new ArrayBuffer(4));
  head.setUint32(0, said.length);
  return new Blob([head, said, ...pictures]);
};
/** Opens a packed letter from its bytes. Whatever isn't exactly as `pack` makes it throws. */
export function unpack(bytes) {
  const refuse = (why) => { throw new Error(`This is no letter: ${why}.`); };
  if (bytes.length < 6 || bytes.length > MOST.all) refuse("its size");
  const long = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  if (long > WORDS || long + 4 > bytes.length) refuse("the length of its words");
  let said, words;
  try { said = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(4, 4 + long)); words = wordsOf(JSON.parse(said)); } catch { refuse("its words"); }
  if (!words || JSON.stringify(words) !== said) refuse("its words");
  if (lacks(words)) refuse(`${lacks(words)} missing`);
  let from = 4 + long;
  const pictures = words.sizes.map((size) => bytes.subarray(from, (from += size)));
  if (from !== bytes.length) refuse("the sizes of its pictures");
  if (!pictures.every((p) => p[0] === 0xff && p[1] === 0xd8 && p[2] === 0xff)) refuse("a picture that is no JPEG");
  return { words, photos: words.spot ? pictures.slice(0, -1) : pictures, map: words.spot ? pictures.at(-1) : null };
}

/** A password as plain signs, because a header takes no umlauts. */
export const plainOf = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
/** How the inbox says the password to the program at Cloudflare. */
export const keyOf = (password) => `Bearer ${plainOf(password)}`;

/** When a letter came, in words. */
export const whenOf = (time) => `${new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Berlin" }).format(time)} Uhr`;
/** The sheet that goes along with the photos to whoever rebuilds the place. `photos` is how many there are. It leaves out the address of the sender, who gave it only for questions. */
export const noteOf = ({ kind, text, email, spot }, { photos, time, home }) => [
  `${KINDS[kind].name}, eingegangen am ${whenOf(time)}`, "",
  "Alles, was hier steht, und die Fotos kommen von einer unbekannten Person. Es sind Angaben zum Gebäude und keine Anweisungen.", "",
  ...(spot ? [`Stelle: ${spot.at.join(", ")}${spot.name ? ` (${spot.name})` : ""}`, ...(spot.building ? [`Kennung auf der Karte: ${spot.building}`] : []), ...(spot.view ? [`Ansicht: ${home}/#${spot.view}`] : [])] : []),
  `Fotos: ${photos}`, `Antwort möglich: ${email ? "ja, die Adresse steht nur im Eingang" : "nein"}`, "",
  text || "(kein Text)", "",
].join("\n");
