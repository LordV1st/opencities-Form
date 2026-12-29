// The form for letters to whoever runs the page: a mistake on the map, an idea, or photos of a place that should be rebuilt,
// together with the spot on the map where it stands. People point at that spot with a pin, and a picture of the map goes along.
// The page loads this with the first letter. Nothing leaves the device before "Abschicken", and what goes then stands in the
// privacy notice, so keep that true. What someone has written stays in the form while the page is open, and nowhere else.
import { $, focusOn, make, spanOf } from "./bau.js";
import { cutOf, fileIn, sign, wordsFor } from "./bild.js";
import { facingOf, groundOf } from "./blick.js";
import { EMAIL, lacks, MOST, pack } from "./brief.js";

/** What the form says for each kind of letter: `about` above the fields, `text` over the field for words, and whether that one, the photos and the spot can stay empty. `idee` needs neither photos nor a spot. */
const FORMS = {
  nachbau: { about: "Viele Gebäude auf der Karte sind noch vereinfacht. Nach guten Fotos lassen sie sich genauer nachbauen, am besten von allen Seiten, mit Dach und Besonderheiten.", text: "Was ist zu sehen?", free: ["text"] },
  fehler: { about: "Etwas ist falsch, fehlt oder ist veraltet? Ein Satz genügt. Die Stelle auf der Karte hilft beim Finden.", text: "Was stimmt nicht?", free: ["photos", "spot"] },
  idee: { about: "Was gefällt, was fehlt, was ginge besser?", text: "Nachricht", free: [], bare: true },
};
/** What is still missing, and the field for it. */
const MISSING = {
  photos: ["Es fehlt noch mindestens ein Foto.", "post-file"], spot: ["Es fehlt noch die Stelle auf der Karte.", "post-place"], text: ["Es fehlt noch ein Satz dazu.", "post-text"],
  own: ["Es fehlt noch das Häkchen, dass die Fotos genutzt werden dürfen.", "post-own"], email: ["Diese E-Mail-Adresse ist nicht vollständig. Es geht auch ganz ohne.", "post-mail"],
};
/** Photos get at most so many pixels on their longer side, and as much detail as fits into a letter. */
const SIZES = [[2000, 0.85], [2000, 0.65], [1400, 0.6]];
/** The picture of the map: so many pixels, and from at most so many meters away, or nobody could tell which house the pin means. */
const PIXELS = 1_300_000, FAR = 320, NEAR = 170;
/** How steeply the pin is looked at, in radians. The steeper, the less a roof hides what stands behind it. */
const RISE = 1.2;
/** How long sending may take, in milliseconds. Photos over a slow line need a while. */
const PATIENCE = 180_000;

/** What the page gave when the form was opened. */
let page = null, kind = "nachbau", /** The photos: a file and the address that shows it. */ photos = [], /** The spot with its picture, or null. */ spot = null, /** A place that someone came from or searched for: where it is, its name and its number on the map. */ about = null;
let placing = false, working = false, sending = false, came = null;

const tell = (text = "") => { $("post-told").textContent = text; };
/** The address for e-mails, for whenever the form can't help. */
const byMail = () => (page.address ? [" Es geht auch per E-Mail an ", make("a", page.address, { href: `mailto:${page.address}` }), "."] : []);

const draw = () => {
  const { about: words, text, free, bare } = FORMS[kind];
  $("post-kinds").querySelector(`[value=${kind}]`).checked = true;
  $("post-about").textContent = words;
  $("post-ask").textContent = text;
  for (const part of ["photos", "spot", "text"]) $(`post-${part}-free`).hidden = !free.includes(part);
  $("post-with").hidden = Boolean(bare);
  $("post-photos").replaceChildren(...photos.map(({ url }, i) => {
    const li = make("li"), off = make("button", "×", { type: "button", onclick: () => { URL.revokeObjectURL(url); photos.splice(i, 1); draw(); focusOn([$("post-photos").querySelectorAll("button")[Math.min(i, photos.length - 1)], $("post-file")]); } });
    off.setAttribute("aria-label", `Foto ${i + 1} entfernen`);
    li.append(make("img", "", { src: url, alt: `Foto ${i + 1}` }), off);
    return li;
  }));
  $("post-file").disabled = photos.length >= MOST.photos;
  $("post-add").textContent = photos.length >= MOST.photos ? `Mehr als ${MOST.photos} Fotos gehen nicht` : photos.length ? "Weitere Fotos" : "Fotos auswählen";
  $("post-spot").hidden = !spot;
  if (spot) { $("post-map").src = spot.url; $("post-map").alt = `Karte mit der Nadel auf der gewählten Stelle${spot.name ? `, ${spot.name}` : ""}`; $("post-near").textContent = spot.name; }
  $("post-place").lastElementChild.textContent = spot ? "Stelle ändern" : "Stelle zeigen";
  $("post-may").hidden = bare || !(kind === "nachbau" || photos.length);
};

/** Makes a photo anew: smaller, and without what the camera wrote into it, such as where it stood. */
const develop = async (file) => {
  const url = URL.createObjectURL(file), image = make("img", "", { src: url });
  try {
    await image.decode();
    for (const [side, quality] of SIZES) {
      const { naturalWidth: w, naturalHeight: h } = image, k = Math.min(1, side / Math.max(w, h)), sheet = make("canvas", "", { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }), g = sheet.getContext("2d");
      // What is see-through would turn black.
      g.fillStyle = "#fff"; g.fillRect(0, 0, sheet.width, sheet.height);
      g.imageSmoothingQuality = "high"; g.drawImage(image, 0, 0, sheet.width, sheet.height);
      const made = await fileIn(sheet, quality);
      if (made.size <= MOST.picture) return made;
    }
    throw new Error("The photo stays too large.");
  } finally { URL.revokeObjectURL(url); }
};
const add = async (files) => {
  if (working) return;
  working = true;
  const room = MOST.photos - photos.length, bad = [];
  let done = 0;
  // One after the other, because a phone has no room for several large ones at once.
  for (const file of files.slice(0, room)) {
    tell(`Foto ${++done} von ${Math.min(room, files.length)} wird vorbereitet …`);
    try { const made = await develop(file); photos.push({ file: made, url: URL.createObjectURL(made) }); draw(); } catch (error) { console.warn(error); bad.push(file.name); }
  }
  working = false;
  tell([bad.length ? `${bad.join(", ")} ${bad.length > 1 ? "lassen" : "lässt"} sich hier nicht öffnen. JPG und PNG gehen immer.` : "", files.length > room ? `Es passen ${MOST.photos} Fotos in eine Nachricht. Die übrigen sind nicht dabei.` : ""].filter(Boolean).join(" "));
};

/** Draws the pin into the picture of the map, with its tip in the middle, as on the screen. */
const pin = (g, width, height) => {
  const size = Math.sqrt(width * height) * 0.075, k = size / 24;
  g.save();
  g.translate(width / 2 - 12 * k, height / 2 - 21.5 * k); g.scale(k, k);
  g.lineJoin = "round"; g.fillStyle = "#d4211f"; g.strokeStyle = "#fff"; g.lineWidth = 1.6;
  const shape = new Path2D("M12 21.5c4.500-4.700 6.800-8.300 6.800-11.200a6.800 6.800 0 1 0-13.600 0c0 2.900 2.300 6.500 6.800 11.200z");
  g.fill(shape); g.stroke(shape);
  g.beginPath(); g.arc(12, 10.200, 2.300, 0, 7); g.fillStyle = "#fff"; g.fill();
  g.restore();
};
const say = (text) => { $("place-told").textContent = text; };
/** Lets people move the map below the pin. */
const point = () => {
  const { city } = page;
  if (!city) return tell("Die Karte lädt noch. Bitte gleich noch einmal versuchen.");
  placing = true;
  $("post").close();
  city.rest(false);
  page.free();
  city.framing(true);
  document.body.classList.add("places");
  $("place").hidden = $("aim").hidden = false;
  const { goal } = city.gaze(), from = spot ?? about;
  say(from ? "Steht die Nadel richtig? Sonst die Karte darunter schieben." : "Die Karte schieben, bis die Nadel auf der Stelle steht.");
  page.fly({ at: from?.at ?? goal.at, facing: facingOf(goal), distance: from ? NEAR : Math.min(900, Math.max(80, goal.distance)), rise: RISE, lift: 0 });
  $("place-here").focus({ preventScroll: true });
};
/** Puts the map back as it was, and with `again` the form opens where people left it. */
const leave = (again) => {
  if (!placing) return;
  placing = false;
  page.city.framing(false);
  document.body.classList.remove("places");
  $("place").hidden = $("aim").hidden = true;
  if (again) { show(); $("post-place").focus({ preventScroll: true }); }
};
const take = async () => {
  if (working) return;
  const { city } = page;
  page.land();
  const { goal } = city.gaze();
  if (goal.distance > FAR) { say("Jetzt ist die Karte näher dran. Steht die Nadel noch richtig?"); return page.fly({ at: goal.at, facing: facingOf(goal), distance: NEAR, rise: Math.max(RISE, goal.rise), lift: 0 }); }
  working = true;
  $("place-here").setAttribute("aria-busy", true);
  try {
    // First the button shows that it was pressed, because nothing else moves while the picture is drawn.
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    if (!placing) return;
    const { width, height } = $("city").getBoundingClientRect(), print = await city.photo(cutOf(Math.round(width), Math.round(height)), PIXELS), { cam, lift } = city.gaze(), seen = { ...cam, facing: facingOf(cam) }, at = groundOf(seen, lift - city.knoll(cam.at)), g = print.getContext("2d");
    sign(g, print.width, print.height, wordsFor(page.theme, location.host));
    pin(g, print.width, print.height);
    const file = await fileIn(print, 0.85);
    if (!placing) return;
    if (spot) URL.revokeObjectURL(spot.url);
    // Whoever moved on from the place that they came for means another one.
    const known = about && spanOf([at, about.at]).across < 40 ? about : null;
    spot = { at, view: page.linkOf({ ...seen, lift }), name: known?.name ?? "", building: known?.building ?? "", file, url: URL.createObjectURL(file) };
    tell(); draw();
    leave(true);
  } catch (error) { console.error(error); say("Das Bild der Karte hat nicht geklappt. Bitte noch einmal versuchen."); } finally { working = false; $("place-here").setAttribute("aria-busy", false); }
};

/** Whether the form shows its fields, or in their place that a letter arrived or that the box is closed. */
const turn = (title, text, ...does) => {
  const fields = !title;
  $("post-fields").hidden = !fields; $("post-end").hidden = fields;
  $("post-h").textContent = title ?? "Rückmeldung und Fotos";
  if (fields) return;
  $("post-says").replaceChildren(...[text].flat());
  $("post-does").replaceChildren(...does.map(([name, press], i) => make("button", name, { type: "button", className: i ? "" : "main", onclick: press })));
  if ($("post").open) $("post-h").focus({ preventScroll: true });
};
const closed = () => turn("Das Formular macht Pause", ["Gerade nimmt es keine Nachrichten an.", ...(page.address ? byMail() : [" Bitte später noch einmal versuchen."])], ["Schließen", () => $("post").close()]);
const send = async () => {
  if (working || sending) return;
  const bare = FORMS[kind].bare, given = { kind, text: $("post-text").value.trim(), email: $("post-mail").value.trim(), own: $("post-own").checked, spot: bare ? null : spot, map: !bare && Boolean(spot) }, pictures = bare ? [] : [...photos.map((p) => p.file), ...(spot ? [spot.file] : [])];
  const missing = lacks({ ...given, sizes: pictures.map((p) => p.size) }) ?? (given.email && !EMAIL.test(given.email) ? "email" : null);
  if (missing) { const [text, field] = MISSING[missing]; tell(text); return $(field).focus(); }
  sending = true;
  $("post-send").setAttribute("aria-busy", true);
  tell(pictures.length ? "Wird gesendet … Mit Fotos kann das eine Minute dauern." : "Wird gesendet …");
  const answer = await fetch("./post/", { method: "POST", body: pack(given, pictures), headers: { "Content-Type": "application/octet-stream" }, signal: AbortSignal.timeout(PATIENCE) }).catch((error) => { console.warn(error); return null; });
  sending = false;
  $("post-send").setAttribute("aria-busy", false);
  // Whoever closed the form meanwhile hears it on the map.
  const shown = $("post").open;
  if (answer?.ok) {
    forget();
    if (!shown) return page.toast("Danke, die Nachricht ist angekommen.");
    return turn("Danke, das ist angekommen", kind === "nachbau" ? "Die Fotos werden angesehen, und was sich eignet, wird nachgebaut. Das kann eine Weile dauern, und nicht alles lässt sich umsetzen." : "Die Nachricht wird gelesen. Eine Antwort kommt nur, wenn eine E-Mail-Adresse dabei ist und es eine Frage gibt.", ["Zur Karte", () => $("post").close()], ["Noch etwas schicken", () => { turn(); draw(); focusOn([$("post-kinds").querySelector(":checked")]); }]);
  }
  if (!shown) page.toast("Die Nachricht wurde nicht gesendet. Alles Eingegebene steht noch im Formular.");
  if (answer?.status === 503) return closed();
  tell();
  $("post-told").append(answer?.status === 429 ? "Von diesem Anschluss kamen gerade schon viele Nachrichten. Bitte in einer Stunde noch einmal versuchen." : "Das Senden hat nicht geklappt. Alles Eingegebene ist noch da. Bitte noch einmal versuchen.", ...byMail());
};
/** Empties the form after a letter arrived. The address stays, for whoever sends another one. */
const forget = () => {
  for (const { url } of [...photos, ...(spot ? [spot] : [])]) URL.revokeObjectURL(url);
  photos = []; spot = about = null;
  $("post-text").value = ""; $("post-own").checked = false;
  tell(); draw();
};

/** Opens the form. The map behind it rests a moment later: after someone pointed at a spot it has another size again, and must be drawn once more. */
const show = () => { $("post").showModal(); setTimeout(() => { if ($("post").open) page.city?.rest(true); }, 600); };
$("post").addEventListener("close", () => { if (placing) return; page.city?.rest(false); focusOn([came, ...page.rest()]); });
$("post-shut").onclick = () => $("post").close();
$("post-form").onsubmit = (e) => { e.preventDefault(); void send(); };
$("post-kinds").onchange = (e) => { kind = e.target.value; tell(); draw(); };
$("post-file").onchange = (e) => { const files = [...e.target.files]; e.target.value = ""; void add(files); };
$("post-place").onclick = point;
$("place-back").onclick = () => leave(true);
$("place-here").onclick = take;
// The browser would close the form again with the same press.
addEventListener("keydown", (e) => { if (!placing || e.key !== "Escape") return; e.stopPropagation(); e.preventDefault(); leave(true); }, true);

export const post = {
  /** Whether someone points at a spot right now. */
  get on() { return placing; },
  /** Someone chose a place in the search while they point. */
  meant(place) { about = place; page.fly({ at: place.at, facing: facingOf(page.city.gaze().goal), distance: Math.min(place.far ?? NEAR, 900), rise: RISE, lift: 0 }); },
  /** Goes back to the form from the map. */
  back: () => leave(true),
  /** Ends the pointing, because the map is needed for something else. */
  stop: () => leave(false),
  /** Opens the form. `given` is what the page lends: the `city` once it is there, the `theme` on it and the `address` for e-mails, `fly` and `land` for the way to a spot, `free` to clear the map before, `linkOf` for a view as a link says it, `toast`, and `rest` for the keyboard. `as` is the kind of letter, and `of` a place that it is about. */
  open(given, { as, of } = {}) {
    page = given;
    came = document.activeElement;
    if (as) kind = as;
    if (of) { about = of; if (spot && spot.building !== of.building) { URL.revokeObjectURL(spot.url); spot = null; } }
    turn(); tell(); draw(); show();
    // Before anyone writes much, the page finds out whether it can be sent.
    fetch("./post/", { signal: AbortSignal.timeout(15_000) }).then((answer) => answer.json()).then(({ open }) => { if (!open) closed(); }).catch((error) => console.warn(error));
  },
};
