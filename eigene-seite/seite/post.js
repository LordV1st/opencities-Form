// The form for letters to whoever runs the page: a mistake on the map, an idea, or photos of a place that should be rebuilt,
// together with the spot on the map where it stands. People point at that spot with a pin, and a picture of the map goes along.
// The page loads this with the first letter. Nothing leaves the device before "Abschicken", and what goes then stands in the
// privacy notice, so keep that true. What someone has written stays in the form while the page is open, and nowhere else.
import { $, focusOn, make, refill, seen, spanOf } from "./bau.js";
import { cutOf, fileIn, printOf } from "./bild.js";
import { facingOf } from "./blick.js";
import { EMAIL, KINDS, lacks, MOST, pack } from "./brief.js";

/** What the form says for each kind of letter: `about` above the fields, and `text` over the field for words. */
const FORMS = {
  nachbau: { about: "Viele Gebäude auf der Karte sind noch vereinfacht. Nach guten Fotos lassen sie sich genauer nachbauen, am besten von allen Seiten, mit Dach und Besonderheiten.", text: "Was ist zu sehen?" },
  fehler: { about: "Etwas ist falsch, fehlt oder ist veraltet? Ein Satz genügt. Die Stelle auf der Karte hilft beim Finden.", text: "Was stimmt nicht?" },
  idee: { about: "Was gefällt, was fehlt, was ginge besser?", text: "Nachricht" },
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
let page = null, kind = "nachbau", /** The photos: a file, and a small canvas that shows it. */ photos = [], /** The spot with its picture, or null. */ spot = null, /** The house whose card led here: where it is, its name and its number on the map. */ about = null, /** A place that someone searched for while they pointed. */ sought = null;
let placing = false, taking = false, working = false, sending = false, came = null, /** Photos that still have to be prepared. */ waiting = [], /** Counts how often the form was emptied for another house, so that no late photo gets into the wrong letter. */ turned = 0;

const tell = (text = "") => { $("post-told").textContent = text; };
/** The address for e-mails, for whenever the form can't help. */
const byMail = () => (page.address ? [" Es geht auch per E-Mail an ", make("a", page.address, { href: `mailto:${page.address}` }), "."] : []);

$("post-kinds").append(...Object.entries(KINDS).map(([value, { name }]) => { const label = make("label"); label.append(make("input", "", { type: "radio", name: "kind", value }), make("span", name)); return label; }));
$("post-text").maxLength = MOST.text;
const draw = () => {
  const { about: words, text } = FORMS[kind], { needs, bare } = KINDS[kind];
  $("post-kinds").querySelector(`[value=${kind}]`).checked = true;
  $("post-about").textContent = words;
  $("post-ask").textContent = text;
  for (const part of ["photos", "spot", "text"]) $(`post-${part}-free`).hidden = needs.includes(part);
  $("post-with").hidden = Boolean(bare);
  $("post-file").disabled = photos.length >= MOST.photos;
  refill($("post-photos"), () => $("post-photos").replaceChildren(...photos.map(({ small }, i) => {
    const li = make("li"), off = make("button", "×", { type: "button", onclick: () => { photos.splice(i, 1); draw(); } });
    off.setAttribute("aria-label", `Foto ${i + 1} entfernen`);
    small.setAttribute("role", "img"); small.setAttribute("aria-label", `Foto ${i + 1}`);
    li.append(small, off);
    return li;
  })), $("post-file"));
  $("post-add").textContent = photos.length >= MOST.photos ? `Mehr als ${MOST.photos} Fotos gehen nicht` : photos.length ? "Weitere Fotos" : "Fotos auswählen";
  $("post-spot").hidden = !spot;
  if (spot) { $("post-map").src = spot.url; $("post-map").alt = `Karte mit der Nadel auf der gewählten Stelle${spot.name ? `, ${spot.name}` : ""}`; $("post-near").textContent = spot.name; } else $("post-map").removeAttribute("src");
  $("post-place").lastElementChild.textContent = spot ? "Stelle ändern" : "Stelle zeigen";
  $("post-may").hidden = bare || !(needs.includes("photos") || photos.length);
};

/** Draws a picture on a sheet of its own, with at most so many pixels on its longer side. */
const sheetOf = (image, side) => {
  const { naturalWidth: w, naturalHeight: h } = image, k = Math.min(1, side / Math.max(w, h)), sheet = make("canvas", "", { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }), g = sheet.getContext("2d");
  // What is see-through would turn black.
  g.fillStyle = "#fff"; g.fillRect(0, 0, sheet.width, sheet.height);
  g.imageSmoothingQuality = "high"; g.drawImage(image, 0, 0, sheet.width, sheet.height);
  return sheet;
};
/** Makes a photo anew: smaller, and without what the camera wrote into it, such as where it stood. */
const develop = async (file) => {
  const url = URL.createObjectURL(file), image = make("img", "", { src: url });
  try {
    await image.decode();
    for (const [side, quality] of SIZES) {
      const file = await fileIn(sheetOf(image, side), quality);
      if (file.size <= MOST.picture) return { file, small: sheetOf(image, 240) };
    }
    throw new Error("The photo stays too large.");
    // Without its address, the browser lets the large picture go right away.
  } finally { URL.revokeObjectURL(url); image.removeAttribute("src"); }
};
const add = async (files) => {
  waiting.push(...files);
  if (working) return;
  working = true;
  const bad = [];
  let done = 0, now = turned;
  // One after the other, because a phone has no room for several large ones at once. More can come meanwhile.
  while (waiting.length && photos.length < MOST.photos) {
    if (now !== turned) { now = turned; done = bad.length = 0; }
    const file = waiting.shift();
    tell(`Foto ${++done} von ${Math.min(done + waiting.length, done + MOST.photos - photos.length - 1)} wird vorbereitet …`);
    try { const made = await develop(file); if (now === turned) { photos.push(made); draw(); } } catch (error) { console.warn(error); if (now === turned) bad.push(file.name); }
  }
  working = false;
  const over = waiting.length;
  waiting = [];
  tell([bad.length ? `${bad.join(", ")} ${bad.length > 1 ? "lassen" : "lässt"} sich hier nicht öffnen. JPG und PNG gehen immer.` : "", over ? `Es passen ${MOST.photos} Fotos in eine Nachricht. Die übrigen sind nicht dabei.` : ""].filter(Boolean).join(" "));
};

/** Draws the pin of the screen into the picture of the map, with its tip in the middle. */
const pin = (g, width, height) => {
  const size = Math.sqrt(width * height) * 0.075, k = size / 24, [line, hole] = $("i-pin").children, shape = new Path2D(line.getAttribute("d"));
  g.save();
  g.translate(width / 2 - 12 * k, height / 2 - 21.5 * k); g.scale(k, k);
  g.lineJoin = "round"; g.fillStyle = "#d4211f"; g.strokeStyle = "#fff"; g.lineWidth = 1.6;
  g.fill(shape); g.stroke(shape);
  g.beginPath(); g.arc(...["cx", "cy", "r"].map((name) => Number(hole.getAttribute(name))), 0, 7); g.fillStyle = "#fff"; g.fill();
  g.restore();
};
const say = (text) => { $("place-told").textContent = text; };
/** Looks down at a spot, from the side from which people look already. */
const over = (at, distance, rise = RISE) => page.fly({ at, facing: facingOf(page.city.gaze().goal), distance, rise, lift: 0 });
/** Someone chose a place in the search while they point. */
const meant = ({ at, name, far = NEAR }) => { sought = { at, name }; over(at, Math.min(far, 900)); };
/** Has another spot from now on, or none. */
const settle = (next) => { if (spot) URL.revokeObjectURL(spot.url); spot = next; };
/** Lets people move the map below the pin. */
const point = () => {
  const { city } = page;
  if (!city) return tell("Die Karte lädt noch. Bitte gleich noch einmal versuchen.");
  placing = true;
  sought = null;
  $("post").close();
  city.rest(false);
  page.free();
  page.seek(meant);
  city.framing(true);
  document.body.classList.add("places");
  $("place").hidden = $("aim").hidden = false;
  const { goal } = city.gaze(), from = spot ?? about;
  say(from ? "Steht die Nadel richtig? Sonst die Karte darunter schieben." : "Die Karte schieben, bis die Nadel auf der Stelle steht.");
  over(from?.at ?? goal.at, from ? NEAR : Math.min(900, Math.max(80, goal.distance)));
  $("place-here").focus({ preventScroll: true });
};
/** Ends the pointing, and with `again` the form opens where people left it. */
const leave = (again) => {
  if (!placing) return;
  placing = false;
  page.seek(null);
  page.city.framing(false);
  document.body.classList.remove("places");
  $("place").hidden = $("aim").hidden = true;
  if (again) { show(); $("post-place").focus({ preventScroll: true }); }
};
const take = async () => {
  if (taking) return;
  const { city } = page;
  page.land();
  const { goal } = city.gaze();
  if (goal.distance > FAR) { say("Jetzt ist die Karte näher dran. Steht die Nadel noch richtig?"); return over(goal.at, NEAR, Math.max(RISE, goal.rise)); }
  taking = true;
  $("place-here").setAttribute("aria-busy", true);
  try {
    // First the button shows that it was pressed.
    await seen();
    if (!placing) return;
    const { width, height } = $("city").getBoundingClientRect(), found = {};
    const file = await printOf(city, cutOf(Math.round(width), Math.round(height)), page.theme, { pixels: PIXELS, quality: 0.85, mark: (...on) => {
      const { cam, lift } = city.gaze();
      Object.assign(found, city.aimsAt(), { view: page.linkOf({ ...cam, facing: facingOf(cam), lift }) });
      pin(...on);
    } });
    if (!placing) return;
    if (!found.at) return say("Hier ist die Karte zu Ende. Bitte eine andere Stelle wählen.");
    // Whoever moved on from the place that they came for means another one.
    const known = [sought, about].find((one) => one && (one.building ? one.building === found.building : spanOf([found.at, one.at]).across < 40));
    settle({ at: found.at, view: found.view, name: known?.name ?? "", building: found.building ?? "", file, url: URL.createObjectURL(file) });
    tell(); draw();
    leave(true);
  } catch (error) { console.error(error); say("Das Bild der Karte hat nicht geklappt. Bitte noch einmal versuchen."); } finally { taking = false; $("place-here").setAttribute("aria-busy", false); }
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
  if (sending) return;
  if (working) return tell("Einen Moment, die Fotos werden noch vorbereitet.");
  const { bare } = KINDS[kind], given = { kind, text: $("post-text").value.trim(), email: $("post-mail").value.trim(), own: $("post-own").checked, spot: bare ? null : spot }, sent = bare ? [] : [...photos, ...(spot ? [spot] : [])], pictures = sent.map(({ file }) => file);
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
    // What came to the form while the letter was on its way, or wasn't part of it, stays there.
    photos = photos.filter((one) => !sent.includes(one));
    if (sent.includes(spot)) settle(null);
    if ($("post-text").value.trim() === given.text) $("post-text").value = "";
    if (!photos.length) $("post-own").checked = false;
    const rest = photos.length || spot || $("post-text").value.trim();
    tell(); draw();
    if (!shown) return page.toast("Danke, die Nachricht ist angekommen.");
    return turn("Danke, das ist angekommen", [given.kind === "nachbau" ? "Die Fotos werden angesehen, und was sich eignet, wird nachgebaut. Das kann eine Weile dauern, und nicht alles lässt sich umsetzen." : "Die Nachricht wird gelesen. Eine Antwort kommt nur, wenn eine E-Mail-Adresse dabei ist und es eine Frage gibt.", ...(rest ? [" Was nicht dabei war, steht noch im Formular."] : [])], ["Zur Karte", () => $("post").close()], ["Noch etwas schicken", () => { turn(); draw(); focusOn([$("post-kinds").querySelector(":checked")]); }]);
  }
  if (!shown) page.toast("Die Nachricht wurde nicht gesendet. Alles Eingegebene steht noch im Formular.");
  if (answer?.status === 503) return closed();
  tell();
  $("post-told").append(answer?.status === 429 ? "Von diesem Anschluss kamen gerade schon viele Nachrichten. Bitte in einer Stunde noch einmal versuchen." : "Das Senden hat nicht geklappt. Alles Eingegebene ist noch da. Bitte noch einmal versuchen.", ...byMail());
};
/** Empties the form for a letter about another house. The address stays. */
const empty = () => { turned++; settle(null); photos = []; waiting = []; $("post-text").value = ""; $("post-own").checked = false; };

/** Opens the form. Behind it nobody needs the map to go on. */
const show = () => { $("post").showModal(); page.city?.rest(true); };
$("post").addEventListener("close", () => { if (placing) return; page.city?.rest(false); page.done(); focusOn([came, ...page.rest()]); });
$("post-shut").onclick = () => $("post").close();
$("post-form").onsubmit = (e) => { e.preventDefault(); void send(); };
$("post-kinds").onchange = (e) => { kind = e.target.value; tell(); draw(); };
$("post-file").onchange = (e) => { const files = [...e.target.files]; e.target.value = ""; void add(files); };
$("post-place").onclick = point;
$("place-back").onclick = () => leave(true);
$("place-here").onclick = take;
// The first press closes the list of the search, if it is open. The browser would close the form again with the same press that leads back to it.
addEventListener("keydown", (e) => { if (!placing || e.key !== "Escape" || !$("hits").hidden) return; e.stopPropagation(); e.preventDefault(); leave(true); }, true);

export const post = {
  /** Whether someone points at a spot right now. */
  get on() { return placing; },
  /** Whether something is written or chosen that would be gone if the page loaded again. */
  get begun() { return Boolean(sending || photos.length || waiting.length || spot || $("post-text").value.trim()); },
  /** Goes back to the form from the map. */
  back: () => leave(true),
  /** Ends the pointing, because the map is needed for something else. */
  stop: () => leave(false),
  /** Opens the form. `given` is what the page lends: the `city` once it is there, the `theme` on it and the `address` for e-mails, `fly` and `land` for the way to a spot, `free` to clear the map before, `seek` for whom the search tells which place someone chose, `linkOf` for a view as a link says it, `toast`, `done` for when the form closes, and `rest` for the keyboard. `house` is a building that someone has photos of: where it is, its name and its number on the map. */
  open(given, house) {
    page = given;
    came = document.activeElement;
    // Photos of one house must never end up in the letter about another.
    const before = [spot, about].map((one) => one?.building).filter(Boolean), had = photos.length + waiting.length, other = house && before.length && !before.includes(house.building);
    if (other) empty();
    if (house) { kind = "nachbau"; about = house; } else if (!had) about = null;
    turn(); tell(other && had ? "Die Fotos vom Gebäude davor sind nicht mehr dabei." : ""); draw(); show();
    // Before anyone writes much, the page finds out whether it can be sent.
    fetch("./post/", { signal: AbortSignal.timeout(15_000) }).then((answer) => answer.json()).then(({ open }) => { if (!open) closed(); }).catch((error) => console.warn(error));
  },
};
