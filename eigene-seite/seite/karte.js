import { stationCard, atStation } from "./bahnhof.js";
import { transitNote, prepareTransit, startTransit, updateTransit } from "./fahrplan.js";
// The page around the map: search, places, themes, hints, walking and sharing. It keeps nothing on the visitor's device and
// asks no other site for anything, not even for live data. The privacy page says so, so keep it true.
import { mountCity } from "opencities/engine";
import { $, about, badge, beyondOf, farOf, focusOn, heldDown, hostOf, icon, inWords, lazy, link as linkTo, loadAgain, make, mouse, number, refill } from "./bau.js";
import { bars, beside, buttons, curve, details, gauge, items, legend as legendOf, picker, pictures, pour, rows, sheet, slider, states, swings, table, values, wide } from "./blatt.js";
import { LISTS, OFFERED } from "./listen.js";
import { entriesOf, isSight, placesOf } from "./orte.js";
import { SIGHTS } from "./ziele.js";
import { search } from "./suche.js";
import { answering, GROUPS, hearsOf, MENU, THEMES, fitting } from "./themen.js";
import { mit } from "./themen/mit.js";
import { sensors } from "./sensoren.js";
import { busNow } from "./fahrten.js";
import { warning } from "./warnstreifen.js";
import { weather } from "./wetterknopf.js";
import { opening, routeTo } from "./zeiten.js";
import { keep, left, recover, SPARING } from "./neustart.js";
import { saving } from "./ruhe.js";
import { wayBack } from "./zurueck.js";
import { askCompass, canLocate, follow, HELP, inOneGo, NO_SPOT } from "./ortung.js";
import { above, around as over, closest, facingOf, nearer, poseOf, viewOf, wayTo, whole } from "./blick.js";
import { daytime } from "./tageszeit.js";
import { guide } from "./unterwegs.js";
import { bringMenu } from "./falten.js";
import { hinweise as NOTES } from "../korrekturen.json";

const WAYS = [["walk", "Gehen"], ["coupe", "Auto"], ["broom", "Besen"], ["balloons", "Ballons"], ["carpet", "Teppich"], ["duck", "Ente"], ["bird", "Großer Vogel"], ["rc", "RC-Car"]];
// `bauen.mjs` puts the map's id, its center and what it draws here, in meters west, south, east and north.
const { id: PLACE, center: CENTER } = KARTE, WIDE = 111320 * Math.cos((CENTER[0] * Math.PI) / 180), /** Meters east and south of the center. */ flat = ([lat, lon]) => [(lon - CENTER[1]) * WIDE, (CENTER[0] - lat) * 111320];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Only something that people carry around needs to show where they are. */
const fingers = matchMedia("(pointer: coarse)").matches, carried = fingers && canLocate();
let city = null, me = null, flight = 0, /** The flight that is on its way. */ flies = null, bound = null, names = {}, /** Tells the way back of the browser that something opened or closed, see zurueck.js. */ changed = () => {};
/** Where people were before the page had to start again by itself, see neustart.js. */
const was = left();
/** The TV mode often runs where nobody is. Once the address says it, as a link does, it finds its way back by itself. */
const nameTv = () => history.replaceState(history.state, "", "#tv");
if (was?.hash === "tv") nameTv();

// Messages.
let slow = 0, trying = 0;
/** With `retry` it has a button that loads the page again, and `first` runs right before that. */
const say = (text, { wait = false, retry = false, first } = {}) => {
  clearTimeout(slow); clearInterval(trying); trying = 0;
  $("msg").hidden = !text;
  $("msg").replaceChildren(...(wait ? [make("span", "", { className: "wheel" })] : []), make("p", text ?? ""));
  if (retry) $("msg").append(make("button", "Neu laden", { className: "main", onclick: () => { first?.(); location.reload(); } }));
  // On a screen in a hall nobody presses it.
  if (retry && (tv?.on || location.hash === "#tv")) keepTrying(first);
};
/** Loads the page again as soon as that works, for a screen that nobody looks after. */
const keepTrying = (first) => { trying ||= setInterval(() => loadAgain(first), 60_000); };
/** The page comes with the first message, and says what it is, because on a phone nothing else does. */
const loading = () => { slow = setTimeout(() => { $("msg").lastElementChild.textContent = "Oelde wird geladen … Mit langsamem Internet dauert es etwas länger."; }, 9000); };
let toasted = 0;
/** Longer texts stay longer. */
const toast = (text) => { clearTimeout(toasted); $("toast").textContent = text; toasted = setTimeout(() => { $("toast").textContent = ""; }, Math.max(3500, text.length * 80)); };
let hinted = 0;
const hint = (text, long = 0) => { clearTimeout(hinted); $("hint").textContent = text ?? ""; if (long) hinted = setTimeout(hint, long); };
/** Says that the map has stopped to save the battery. What is open at the top goes, so that the words can be read. The cover goes a moment after the touch, so that this only wakes the map. */
const halted = (on) => { clearTimeout(uncovers); if (on) { hint(); showLooks(false); shut(); $("rest").hidden = false; } else uncovers = setTimeout(() => { if (document.activeElement === $("rest")) toMap(); $("rest").hidden = true; }, 300); };
let uncovers = 0;
/** The map itself, for the keyboard. */
const canvas = () => $("city").querySelector("canvas"), toMap = () => canvas()?.focus({ preventScroll: true });
// A browser takes the Enter of a phone's own keyboard for steering with the keys. After a search the map then had its two rings, and no touch
// took them away. So the rings go with every touch and click, and come back with the first key outside of the search.
const pointed = (on) => document.documentElement.classList.toggle("pointed", on);
addEventListener("pointerdown", () => pointed(true), true);
addEventListener("keydown", (e) => { if (e.key === "Tab" || (e.target !== $("q") && !e.repeat)) pointed(false); }, true);
const canDraw = () => { try { const gl = document.createElement("canvas").getContext("webgl2"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return Boolean(gl); } catch { return false; } };

// What stands there. Every card has the same shape: a name, a notice if something changed, rows of a label and a value, a note and a link.
/** `theme` puts its sign on the card, with an `icon` of its own where one theme has several, `values` are numbers beside each other to choose from, `states` says what several things do right now, `lines` are more sentences, `bars` compares numbers by their length, `swings` shows how far some lie from what is usual, `curve` shows how something went over the last day, `table` crosses them, `low` lets the card open with its first lines on a phone when the map has more to show, `linked` is what the link says, `items` lists other things to open, `foot` is small print, `spot` is a place that people can share or walk to, and a phone shows the way there, `website` is its own page, `hours` when it is open and `from` who says so, `beside` the buttons to the ones before and after it, which stand around those of the spot, or without one around `more`, and `more` a row of buttons below, such as for the next one of its kind. A function in place of the words is asked again each time, for what changes while people read. */
/** The way to a spot, for a phone that people carry with them. */
const routes = (at, name) => { const way = carried && routeTo({ at, name }, navigator.userAgent); return way ? [{ name: "Route", icon: "i-route", href: way, lead: true }] : []; };
/** What people can do with every spot. */
const offers = (spot) => [{ name: "Teilen", icon: "i-share", press: () => share(spot) }, { name: "Loslaufen", icon: "i-walk", press: () => setOut(spot) }];
/** The buttons to the sights before and after this one. */
const neighbors = (i) => { const n = SIGHTS.length; return [["i-back", "Zurück", (i + n - 1) % n], ["i-next", "Weiter", (i + 1) % n]].map(([sign, way, k]) => ({ icon: sign, label: `${way}: ${SIGHTS[k].name}`, press: () => visit(k) })); };
const STATION = SIGHTS.findIndex((s) => s.slug === "bahnhof-oelde");
/** The station has a board instead of a card. */
const openStation = () => {
  const { at, name } = SIGHTS[STATION], [before, after] = neighbors(STATION);
  stationCard(city, (ride) => {
    if (calm) return toast("Bei reduzierter Bewegung ist die Mitfahrt ausgeschaltet.");
    if (me) leave();
    void visitIn(mit, ride);
    // Whoever walks here already would have to leave the street for any of these.
  }, buttons(me ? [] : [before, ...routes(at, name), ...offers({ at, i: STATION }), after]));
};
const inform = (words) => {
  const say = typeof words === "function" ? words : () => words, { name, theme, icon: sign, low, station } = say();
  if (station) return openStation();
  sheet.push({ id: "card", card: true, low, gone: () => city?.select(null), title: name, theme, sign, tab: theme ? "themen" : "orte", body: () => { const { notice, what = "", lines = [], states: now = [], rows: list = [], bars: many = [], swings: far, values: measured = [], curve: line, table: crossed, link, linked, items: told = [], foot, spot, website, hours, from, beside: [before, after] = [], more = [] } = say(), open = opening({ hours, from }), ways = [...(spot ? routes(spot.at, name) : []), ...(/^https?:/.test(website ?? "") ? [{ name: "Website", icon: "i-globe", href: website }] : [])], between = spot ? offers(spot) : before || after ? more : [], own = [before, ...between, after].filter(Boolean), below = between === more ? [] : more; return [
    ...(notice || what ? [make("p", "", { className: "what" })].map((p) => { p.append(...(notice ? [make("strong", notice)] : []), what); return p; }) : []),
    ...(measured.length ? [values(measured)] : []), ...(line ? [curve(line)] : []), ...[...(open ? [open.line] : []), ...lines].map((line) => make("p", line)), ...(now.length ? [states(now)] : []), ...(list.length ? [rows(list)] : []), ...(many.length ? [bars(many)] : []), ...(far ? [swings(far)] : []), ...(crossed ? [table(crossed)] : []),
    ...(/^https?:/.test(link ?? "") ? [make("p", "", { className: "link" })].map((p) => { p.append(make("a", linked ?? `Mehr auf ${hostOf(link)}`, { href: link, target: "_blank", rel: "noopener" })); return p; }) : []),
    ...(told.length ? [items(told)] : []), ...[foot, open?.foot].filter(Boolean).map(small), ...(ways.length ? [buttons(ways)] : []), ...(own.length ? [buttons(own)] : []), ...(below.length ? [buttons(below, true)] : []),
  ]; } });
  hint();
};
/** Small print, as text or with links in it. */
const small = (parts) => { const p = make("p", "", { className: "note" }); p.append(...[parts].flat()); return p; };
const quiet = () => sheet.drop();
/** The button for the small car, at places that say where it starts. */
const driven = (drive) => (drive ? [{ name: "RC-Car fahren", icon: "i-car", press: () => setOut(drive, "rc") }] : []);
/** Tells what changed at a building that people may still expect to be open. */
const warn = ({ name, notice, text, source }) => inform({ name, notice, what: text, link: source });
const picked = (it) => {
  const note = it && NOTES.find((n) => n.building === it.id);
  if (note) return warn(note);
  if (!it) return quiet();
  const known = it.edit?.name ?? it.facts?.name ?? it.business?.name, i = SIGHTS.findIndex((s) => s.ids.includes(it.id)), sight = SIGHTS[i], { address, website: page, made, hours, lines, rows: numbers = [], foot: print, drive } = names[it.id] ?? {}, height = it.edit?.facts?.height?.value;
  // A theme may know more about it, such as why it is a monument.
  const thing = knowing.house(it.id), { name, note: text, rows = [], foot } = thing ? knowing.card(thing, city, {}) : {};
  const built = made ?? it.edit?.made, at = it.at ?? it.business?.at;
  // Most houses have no name, and who lives there is nobody's business. How high they are answers the tap all the same.
  inform({
    station: i === STATION,
    name: known ?? name ?? (it.edit ? "Haus" : "Gebäude"), what: sight?.text ?? sight?.line ?? text, link: sight?.link, website: sight?.link ? null : page, hours, lines, foot: foot ?? print,
    rows: [...(address ? [["Adresse", address]] : []), ...(height ? [["Höhe", `${number(height, 1)} m`]] : it.tall > 1.5 ? [["Höhe", `etwa ${number(it.tall)} m`]] : []), ["Form", built ?? "vereinfacht"], ...rows, ...numbers],
    ...(known && { spot: { at, i } }),
    // Whoever has photos of a plain building can send them. It stands last and plain, because on a phone every line hides more of what the card is about.
    more: [...driven(drive), ...(thing ? [closer(knowing, thing)] : []), ...(!built && it.type === "building" ? [{ name: "Fotos zum Nachbauen schicken", quiet: true, press: () => write({ at, name: known ?? name ?? "", building: it.id }) }] : [])],
  });
};

// The themes. One at most is on, and it stays on while people look around, until they switch it off or choose another.
const ready = new Set();
let active = null, /** Until the active theme lies on the map. */ laying = null;
/** The pages with nothing but text: name, what they tell and address. */
const PAGES = [["Quellen", "Woher die Daten kommen", "./quellen"], ["Impressum", "Wer die Seite betreibt", "./impressum"], ["Datenschutz", "Ohne Cookies, ohne Anmeldung", "./datenschutz"]];
const ORTE = { id: "orte", tab: "orte", title: "Orte", full: true }, THEMEN = { id: "themen", tab: "themen", title: "Themen", full: true }, MEHR = { id: "mehr", tab: "mehr", title: "Mehr", full: true };
/** How the map sits on the screen, for a view that has to show something whole. On a phone that is the part between the search and the open sheet, and `down` brings its middle there, as in `raised`: the camera looks at a spot that stands at 60 % of the height. `ahead` counts on a card that is about to open low, and on the name over what the view shows. On a computer the middle stays free even where the sheet lies over the map. */
const frame = (ahead) => {
  const { width: w, height: h, top } = $("city").getBoundingClientRect(), { fov } = city.gaze(), sees = { wide: w / h, up: fov };
  if (wide.matches) return { ...sees, free: 0.8, down: 0 };
  const high = ($("over").getBoundingClientRect().bottom + (ahead ? 46 : 0) - top) / h, low = 1 - ((ahead ? parseFloat(getComputedStyle($("sheet")).getPropertyValue("--low")) : sheet.high) + 8) / h;
  return { ...sees, free: low - high, down: (0.6 - (high + low) / 2) * 2 * Math.tan((fov * Math.PI) / 360) };
};
/** Where the middle of what nothing covers is, from the top of the map, as a share of its height. */
const middle = () => { if (wide.matches) return 0.5; const { height: h, top } = $("city").getBoundingClientRect(); return (($("over").getBoundingClientRect().bottom - top) / h + 1 - (sheet.high + 8) / h) / 2; };
const standsAt = () => [CENTER[0] - me.at.z / 111320, CENTER[1] + me.at.x / WIDE];
/** The spot that a theme tells about while people move on, and whether they are on foot: where they walk, or what lies in a ring in the middle of what nothing covers. Without `on`, the ring goes. `covered` says that something else fills the screen right now. */
const ear = (on) => {
  const covered = Boolean(busy());
  $("ear").hidden = !on || Boolean(me);
  if (me) return { at: standsAt(), afoot: true, covered };
  if (!on) return { at: null, afoot: false, covered };
  const middling = middle();
  $("ear").style.top = `${middling * 100}%`;
  return { at: city.aimsAt(middling, true)?.at ?? null, afoot: false, covered };
};
/** From so high that all of the city is in sight, nobody looks at one spot, so it is the middle of the town. */
const inTown = (goal) => (goal.distance > 15_000 ? { ...goal, at: CENTER } : goal);
/** Where people look. After the view rose for a theme that is still where they looked before, so that it doesn't wander off when they go straight on to the next one. Once the view has moved on from where it landed, such as to a house opened with the keyboard, that counts. */
const looksAt = () => {
  const { goal } = city.gaze();
  if (bound?.turn !== flight || !bound.from) return inTown(goal);
  const { from, landed } = bound, moved = landed && (apart(goal.at, landed.at) > 5 || Math.abs(goal.distance / landed.distance - 1) > 0.02 || Math.abs(goal.rise - landed.rise) > 0.02);
  return moved ? inTown(goal) : from;
};
/** Takes a theme that couldn't load what it needs off the map again, and says so. */
const fails = (theme) => (error) => { console.error(error); if (active !== theme) return; leaveTheme(); toast("Dieses Thema konnte nicht geladen werden. Bitte noch einmal versuchen."); };
/** Lays a theme on the map in place of the last one, and answers when it is there. With null, the last one only goes. */
const wear = (theme) => {
  leaveTheme(); active = theme;
  if (!theme) return null;
  // Its colors are hard to tell apart in the dark.
  daytime.brighten();
  // Some themes fetch their numbers only now.
  return (laying = Promise.resolve(theme.on(city)).then(() => { sheet.fresh(theme.id); listens(); if (theme.now) showChips(); }).catch(fails(theme)));
};
/** `still` leaves the view as it is, such as the one of a link. */
const showTheme = (theme, still = false) => {
  if (!city || !(theme.list || ready.has(theme.id))) return toast("Dieses Thema lädt noch. Bitte gleich noch einmal versuchen.");
  const goal = looksAt(), anew = active !== theme;
  // The search and the map no longer name the place that people were at before.
  // A theme that comes by itself, because its data took a while, leaves them to whoever is typing.
  if (anew && document.activeElement !== $("q")) { $("q").value = ""; city.point(null); }
  if (anew) wear(theme);
  reopen(theme);
  showChips();
  if (anew && !still) overlook(theme, goal);
};
/** Shows what a theme lays on the map, near where people looked before, or from where the theme asks for. */
const overlook = (theme, goal, asked) => {
  // Every theme shows itself: from the side, houses and trees hide most of what it lays on the map. How much room there is for it shows only now.
  const room = frame(), all = (spots, least, rise) => (spots.length ? over(spots, room, least, rise) : null), near = (spots, least, many, rise) => all(closest(spots, (spot) => apart(goal.at, spot), many), least, rise);
  const pose = asked ?? theme.over({ ...goal, above: (least) => above(goal, least), near, all }, city), { lift } = city.gaze();
  // A theme that is content with where they looked before gets exactly that view back, and not the one of the last theme.
  const to = pose ? raised({ down: room.down, ...pose }) : goal === bound?.from ? { ...goal, facing: facingOf(goal) } : null;
  if (to) { glide(to, () => { bound.landed = city.gaze().goal; }); mark(-1); bound.from = { lift, ...goal }; }
};
/** Aims at a theme once more, as soon as it knows what it could only guess before. Whoever moved the map since then keeps their view. */
const relook = (theme) => { if (active === theme && bound?.turn === flight && bound.from) overlook(theme, bound.from); };
/** Opens the page of the theme that is on, or the list whose places are on the map. */
const reopen = (theme) => sheet.open(...(theme.list ? [ORTE, theme.list] : [THEMEN, panelOf(theme)]));
const leaveTheme = () => {
  if (!active) return;
  const theme = active;
  active = null;
  city.select(null); theme.off(city);
  if (daytime.lent && !daytime.lent.stays) sky(null);
  sheet.remove(theme.id);
  sheet.fresh("themen");
  showChips();
};
/** Flies to something of a theme and opens its card. With `landed`, the view belongs to the theme from then on. It is called with true once the view is there, and with false if someone moved it on the way. */
const goTo = ({ pose, choose, landed: then }) => {
  // Whoever rides along wants to see things move.
  if (then && frozen) freeze(false);
  // Up close it counts how high the ground is right there.
  const aimed = (pose) => raised({ ground: city.knoll(pose.at), ...pose }), drives = typeof pose === "function", free = drives ? null : city.clear(pose);
  // Houses and trees around a far spot only load on the way there. So a moment later the view may have to go around them, unless people have moved it by then.
  glide(drives ? pose : aimed(free), then ? () => then(true) : () => { /* A card that offers the way there doesn't need to any more. */ sheet.fresh("card"); const turn = flight, landed = heading(); setTimeout(() => {
    if (turn !== flight || me || heading() !== landed) return;
    const { facing, rise } = city.clear(pose);
    if (facing !== free.facing || rise !== free.rise) glide(aimed({ ...pose, facing, rise }));
  }, 800); }, then && (() => then(false)));
  mark(-1); choose?.();
  // On a phone, or beside a folded menu, the sheet would lie over what the view follows. The button below the search brings it back.
  if (then) sheet.clear();
};
/** The button on a card that goes close to what the card is about, and never farther away if it says so. Something large needs more room than a card leaves on a phone. */
const closer = (theme, thing) => { const name = theme.close(thing); return { name, press: () => {
  const large = theme.large?.(thing), { distance: now } = city.gaze().goal;
  if (!large) return come(theme, thing.id, { most: name === "Heranzoomen" ? now : Infinity });
  sheet.lower();
  const room = frame(), pose = nearer(whole(large, room), now);
  goTo({ pose: { ...pose, down: room.down, lift: city.knoll(large.at) + pose.lift }, choose() {} });
} }; };
/** Flies to the next one of a theme and opens its card. */
const nextOf = (theme, wanted) => { const to = theme.next(city, theme.mine && mine?.at ? (at) => apart(mine.at, at) : farFrom, wanted); if (to) goTo(to); else toast("Das lädt noch. Bitte gleich noch einmal versuchen."); };
/** Flies to something of a theme and opens its card, unless `still` says that this has passed, and from at most so many meters away. The theme can ask how much of the map stays free beside it. What the map itself can't choose, such as an animal, comes as `opens`, the way `card` of the theme takes it. Then its card opens first, and `poseIn` gives the view for the room that it leaves. */
const come = async (theme, id, { still = () => true, most = Infinity } = {}) => {
  const to = await theme.visit(city, id, () => frame(true));
  if (!to || !still()) return;
  if (to.opens) {
    answer = null; cardFor(theme, to.opens);
    // On a small phone the whole card would leave hardly anything of the map.
    if (frame().free < 0.25) sheet.lower();
    const room = frame();
    return goTo({ pose: { down: room.down, ...to.poseIn(room) } });
  }
  goTo(to.pose?.distance > most ? { ...to, pose: { ...to.pose, distance: most } } : to);
};
/** The same for what people chose from a list. `aim` tells a theme that isn't on yet what they will look at. */
const visitIn = async (theme, id) => { if (active !== theme) theme.aim?.(id); showTheme(theme, true); await laying; const still = () => active === theme; if (still()) void come(theme, id, { still }); };
/** Shows the light and the weather of another day, or gives them back with null. */
const lend = (day) => { daytime.lend(day); weather.blow(); }, glance = (day) => { daytime.glance(day); weather.blow(); };
/** The same for a theme or the TV mode. The day on which people look at the sun makes room for theirs, and stays when they are done. */
const sky = (day) => { if (sun?.on) { if (!day) return; sun.stop(); } lend(day); };
/** Where the sun stands on a day that people choose, once they asked for it. */
let sun = null;
const sunlight = async () => {
  try { if (!sun) { const { sun: made } = await import("./sonne.js"); made.mount({ city, lend, free: () => ({ middle: middle(), room: frame().free }), toast }); sun = made; } }
  catch (error) { console.error(error); return toast("Der Sonnenstand konnte nicht geladen werden. Bitte noch einmal versuchen."); }
  // What still explains the map would lie over the way of the sun.
  hint(); sun.open();
};
/** The page of a theme. It says the same things in the same order for every theme: what changes the map, what its colors mean, what there is to know, and where the data comes from. A phone shows only the first lines, and whoever sees colors on the map needs those first. */
const panelOf = (theme) => ({ id: theme.id, tab: "themen", title: theme.name, theme, low: true, roomy: theme.roomy, body: () => {
  const { lead, slider: steps, gauge: glasses, curve: line, text, pick, choices, pictures: shots, swatches, legend = [], items: told = [], buttons: own = [], none, note } = theme.panel(city, { refresh: (how) => { sheet.fresh(theme.id, how); if (theme.now) showChips(); }, next: (wanted) => nextOf(theme, wanted), visit: (id) => visitIn(theme, id), look: (pose) => overlook(theme, looksAt(), pose), sky, pour, middle, ear, land, toast, fails: fails(theme), hint: (text) => hint(text, 7000), lookAround, sunlight, globe: (ago) => openGlobe(ago), open: ({ note: words, items: list, ...page }) => sheet.push({ tab: "themen", theme, ...page, body: () => [small(words), items(list())] }), back: () => sheet.back() }), about = $(`about-${theme.id}`);
  const more = [...(theme.next && !none ? [{ name: theme.more, press: () => nextOf(theme) }] : []), ...raises(theme), ...own];
  // `pick` is a choice with too many names for buttons. Where there is room, the others stand beside it. `whole` takes some of theirs, so that a name isn't cut off.
  const times = make("div", "", { className: "swatches" }), picks = make("div", "", { className: pick?.whole ? "picks whole" : "picks" }), chosen = choices ? [buttons(choices)] : [];
  if (pick) picks.append(picker(pick), ...chosen);
  for (const { color, name, title, press, pressed } of swatches ?? []) { const b = make(press ? "button" : "span", name, { onclick: press, title }), dot = make("i"); dot.style.background = color; b.prepend(dot); if (press) b.setAttribute("aria-pressed", pressed); times.append(b); }
  const pulls = steps ? slider(steps) : [], asks = pick ? [picks] : chosen, colors = swatches ? [times] : [];
  // Beside a slider there is no room for more choices, and buttons that only lead somewhere never come first.
  const asksFirst = !steps && (pick || choices?.some((c) => c.pressed !== undefined)), colorsLast = steps && swatches?.some((s) => s.press);
  return [...(lead ? [lead] : []), ...(steps?.below ? [] : pulls), ...(glasses ? [gauge(glasses)] : []), ...(line ? [curve(line)] : []), ...(asksFirst ? asks : []), ...(colorsLast ? [] : colors), ...(text ? [make("p", text)] : []), ...(steps?.below ? pulls : []), ...(asksFirst ? [] : asks), ...(colorsLast ? colors : []), ...(shots ? [pictures(shots)] : []), ...(more.length ? [buttons(more)] : []), ...(legend.length ? [legendOf(legend)] : []), ...(told.length ? [items(told)] : []), ...(note ? [small(note)] : []), ...(about ? [details(about)] : [])];
} });
/** Opens a window with something in 3D on its own, and says so when it can't be loaded. An open window says by itself what is wrong. */
const view3d = async (load, what) => { try { await (await load())({ ...what, city, calm: calm || frozen }); } catch (error) { console.error(error); if (!$("round").open) toast("Die Ansicht konnte nicht geladen werden. Bitte noch einmal versuchen."); } };
/** A 3D model to turn around. rundum.js says what it needs. */
const lookAround = (what) => view3d(async () => (await import("./rundum.js")).lookAround, what);
/** The globe, with Oelde where it was that many million years ago. */
const openGlobe = (ago) => view3d(async () => (await import("./globus.js")).openGlobe, { ago });
/** The real stars, planets and moon. They come with the first night on the map, once it had so many milliseconds for its houses, or as soon as someone looks around. Without them the sky has stars of its own. */
const SOON = 3000;
let stars = null;
const starry = lazy(async () => { const { starSky } = await import("./sternhimmel.js"); await starSky.mount(city); return (stars = starSky); }), withStars = () => starry().catch((error) => { console.error(error); return null; });
/** The phone as a window, from himmel.js for the map and from handy.js for whoever walks: the view goes where it points. */
let skies = null, stroll = null;
const forSky = async () => { [{ heaven: skies }] = await Promise.all([import("./himmel.js"), import("./handy.js")]); }, forWalk = async () => { ({ strolling: stroll } = await import("./handy.js")); };
/** Gets one of them ready, right after a tap on its button, and says whether it may open. */
const windowed = async (load) => {
  // iPhones only ask for the compass right after a tap, so nothing may come before it.
  const asked = askCompass(), who = me;
  try { await load(); } catch (error) { console.error(error); return toast("Der Blick durch das Handy konnte nicht geladen werden. Bitte noch einmal versuchen."); }
  if (!(await asked)) return toast("Ohne Zugriff auf Bewegung und Ausrichtung weiß die Karte nicht, wohin das Handy zeigt. Wer den Browser schließt und neu öffnet, wird noch einmal gefragt.");
  return !(busy() || me !== who || $("go").disabled);
};
/** The button for the look at the sky, on devices that people carry. */
const raises = (theme, id) => (theme.raise && carried ? [{ name: theme.raise[id ? "one" : "all"], icon: "i-raise", press: () => raise(theme, id) }] : []);
/** The same window as the sky finder, without needing a phone or location permission. */
const boardFlight = async (theme, id, name) => {
  try { await forSky(); } catch { return toast("Der Fensterblick konnte nicht geladen werden."); }
  if (busy() || me || $("go").disabled || active !== theme || city.planeStatus()?.chosen !== id) return;
  awaited = null;
  stopHere(); clear(); flight++; sheet.close();
  skies.board({ city, toast, id, name, done: (back) => {
    if (back) return void visitIn(theme, back);
    showTheme(theme, true); overlook(theme, looksAt());
  } });
};
/** Someone holds the phone up to the sky, to see what flies there, or to find one that they have chosen. */
const raise = async (theme, id) => {
  if (!(await windowed(forSky))) return;
  // Whoever does this no longer waits for the theme of a link.
  awaited = null;
  stopHere(); showTheme(theme, true); clear(); flight++; sheet.close();
  skies.start({ city, hint, toast, beyond, planes: true, id, done: (then) => { hint(); if (then) return void visitIn(theme, then); showTheme(theme, true); overlook(theme, looksAt()); } });
};
/** What a theme finds out about the last tap, or null where it knows right away. */
let answer = null;
/** Someone tapped something of a theme on the map, or let go of it. */
const tapped = async (theme, found, ...more) => {
  const mine = answer = theme.find && found !== null ? (async () => theme.find(found, ...more))() : null, thing = mine ? await mine : found;
  // Someone has tapped elsewhere since.
  if (mine !== answer) return;
  if (!thing) { quiet(); return theme.closed?.(city); }
  cardFor(theme, thing);
};
/** Opens the card for something of a theme. */
const cardFor = (theme, thing) => {
  // The button below the search may name what it is, such as a year.
  if (active === theme && theme.now) showChips();
  inform(() => { const { note, more = [], ...card } = theme.card(thing, city, { visit: (id) => visitIn(theme, id), refresh: () => sheet.fresh("card"), lookAround, sunlight, board: (name) => boardFlight(theme, thing, name) }); return { ...card, what: note, theme, more: [...more, ...(theme.close?.(thing) ? [closer(theme, thing)] : []), ...raises(theme, thing), ...(active === theme && theme.next ? [{ name: theme.more, press: () => nextOf(theme) }] : [])] }; });
};
/** What the map tells about taps, and who answers. */
const hears = Object.fromEntries(THEMES.flatMap(hearsOf).map((taps) => [taps, (...told) => tapped(answering(taps, active), ...told)]));
/** The theme that knows small things on the map which people tap while it is off. */
const knowing = THEMES.find((t) => t.things);
hears.onThing = (i) => tapped(knowing, knowing.things[i]);
/** When people last tapped the map, unless they have touched something else since. */
let onMap = -Infinity;
for (const kind of ["pointerdown", "pointerup"]) document.addEventListener(kind, (e) => { onMap = $("city").contains(e.target) ? e.timeStamp : -Infinity; }, true);
// A tap on the map can open a card right under the finger. The click that the browser sends after it must not press a button there.
document.addEventListener("click", (e) => { if (e.detail && e.timeStamp - onMap < 500 && !$("city").contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }, true);
THEMEN.body = () => [...(active && !active.list ? [buttons([{ name: `${active.name} ausschalten`, press: leaveTheme }])] : []), ...GROUPS.flatMap(([group, title]) => {
  const own = MENU.filter((t) => t.group === group), grid = make("div", "", { className: "tiles" });
  for (const theme of own) {
    const b = make("button", "", { onclick: () => (theme.soon ? toast(`„${theme.name}“ ist noch in Arbeit.`) : showTheme(theme)) }), words = make("span", theme.name), on = active === theme;
    words.append(theme.soon || on || !ready.has(theme.id) ? make("small", theme.soon ? "in Arbeit" : on ? "eingeschaltet" : "lädt noch …") : make("small", theme.line, { className: "line" }));
    b.append(badge(theme), words);
    b.classList.toggle("soon", Boolean(theme.soon) || !ready.has(theme.id));
    b.setAttribute("aria-pressed", on);
    grid.append(b);
  }
  return own.length ? [make("h3", title), grid] : [];
}), small("Es ist immer nur ein Thema eingeschaltet.")];

// The streets whose traffic was counted. Cars drive all the time, so a tap opens the numbers without a theme.
const ROADS = { A: "Autobahn", B: "Bundesstraße", L: "Landesstraße", K: "Kreisstraße" };
const onStreet = (s) => {
  if (!s) return quiet();
  inform({ name: s.name ? `${s.name}${s.road ? ` (${s.road})` : ""}` : `${ROADS[s.road?.[0]] ?? "Straße"} ${s.road ?? ""}`.trim(), link: s.url, rows: [["Am Tag", `${about(s.day)} Fahrzeuge`], ...(s.heavy ? [["Darunter", `${about(s.heavy)} Lkw und Busse`]] : []), ...(s.week ? [["Werktags", about(s.week)]] : []), ...(s.sunday ? [["Sonntags", about(s.sunday)]] : []), ["Gezählt", String(s.year)]] });
};

// The row below the search: the theme that is on, and the ones that fit what the map shows.
const apart = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * WIDE), farFrom = (spot) => apart(city.gaze().goal.at, spot);
let fits = [], judged = "", rested = "";
/** A theme goes by the same name everywhere, and only a long one has a shorter one for its button. */
const shortOf = (theme) => theme.short ?? theme.name;
const showChips = () => {
  const chips = [];
  if (active) {
    const both = make("span", "", { className: "on" }), name = make("button", "", { onclick: () => (sheet.page?.id === active.id ? sheet.close() : reopen(active)) }), off = make("button", "", { onclick: leaveTheme });
    name.append(icon(active.icon), active.now?.() ?? shortOf(active));
    off.append(icon("i-close"));
    off.setAttribute("aria-label", `${active.name} ${active.list ? "ausblenden" : "ausschalten"}`);
    both.append(name, off);
    chips.push(both);
    // Whatever plays can be turned off while the page of its theme is closed, too.
    const plays = active.sound?.(city);
    if (plays?.on) { const b = make("button", "", { className: "plays", onclick: plays.press }); b.append(icon(plays.icon), plays.name); chips.push(b); }
  }
  for (const theme of fits) if (theme !== active) { const b = make("button", "", { onclick: () => showTheme(theme) }); b.append(icon(theme.icon), shortOf(theme)); chips.push(b); }
  // Only as many as fit in one row.
  refill($("chips"), () => {
    $("chips").replaceChildren(...chips.slice(0, 3));
    while ($("chips").lastElementChild?.matches(":not(:first-child,.plays)") && $("chips").scrollWidth > $("chips").clientWidth + 1) $("chips").lastElementChild.remove();
  }, canvas());
};
/** Looks what fits once the map has come to rest, not while it moves, rides along or shows no buttons for it. */
const judge = async () => {
  if (!city || me || document.hidden || busy() || !$("ride").hidden || flies === flight) return;
  const { at, distance } = city.gaze().goal, now = [at[0].toFixed(3), at[1].toFixed(3), Math.round(Math.log2(distance) * 2), ready.size].join();
  if (now === judged) return;
  if (now !== rested) { rested = now; return; }
  judged = now;
  // The list names a place only while the map still shows it. Some views aim well beside the place itself.
  if (sight >= 0 && Math.min(farFrom(SIGHTS[sight].at), farFrom(cameraOf(SIGHTS[sight]).at)) > Math.max(150, distance * 0.6)) mark(-1);
  const places = await wanted().catch(() => []), reach = distance * 0.6 + 120, step = (distance * 0.5) / 111320;
  // All suggestions refer to the same view. Reading the camera for every single place creates two poses each time.
  const view = {
    at, distance,
    /** How many of these stand within so many meters of the middle of the map. */
    count: (list, meters) => list.reduce((n, t) => apart(at, t.at) < meters ? n + 1 : n, 0),
    /** How many places of a kind are in sight. */
    within: (kind) => places.reduce((n, p) => p.kind === kind && apart(at, [p.lat, p.lon]) < reach ? n + 1 : n, 0),
    /** Which share of nine spots in sight has something. */
    sample: (what) => [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => what([at[0] + y * step, at[1] + x * step * 1.6]))).filter(Boolean).length / 9,
  };
  fits = fitting(THEMES.filter((t) => ready.has(t.id)), view, city, 3);
  showChips();
};
setInterval(judge, 700);
let room = 0;
// The row is wider without the menu beside the map.
new ResizeObserver(([{ contentRect: { width } }]) => { if (!width || width === room) return; room = width; setTimeout(showChips); }).observe($("over"));

/** Closes what belongs to the spot people were looking at: its card, its name on the map and the word in the search. */
const clear = () => { quiet(); $("q").value = ""; city.select(null); city.point(null); if (active?.places) aim(-1); };

// Glides from the current view to another. A drag on the map takes over.
/** On a phone the sheet covers the lower part of the map. There the view aims a little below what it shows, so that this stands above the sheet. It never aims under the ground, so it goes back a bit for what is small. `down` is how far, as a share of the distance, and `ground` how high the ground is there, counted as `lift` is. */
const raised = (pose) => {
  if (wide.matches) return pose;
  const { at: [lat, lon], facing, distance, rise, lift, down: share = 0.15, ground = 0 } = pose, down = distance * share, low = Math.max(Math.min(ground, lift), lift - down * Math.cos(rise)), way = (facing * Math.PI) / 180;
  const back = down * Math.sin(rise) + Math.min(distance * 0.6, (low - lift + down * Math.cos(rise)) / Math.tan(rise));
  return { ...pose, at: [lat - (Math.cos(way) * back) / 111320, lon - (Math.sin(way) * back) / WIDE], lift: low };
};
/** Ends a flight where it was going to, before something else takes the view along. */
const land = () => { if (bound?.turn === flight) city.setCamera(bound.pose); flight++; };
/** Flies there, and says when it has landed, or that someone moved the view on the way. For something that drives, `asked` says each time where it is by then. */
const glide = (asked, done, cut) => {
  letGo();
  // Whoever shares a view had the camera there by hand. A view of the page itself stays higher over the houses.
  const pose = typeof asked === "function" ? () => city.settled(asked()) : asked.free ? asked : city.settled(asked);
  const turn = ++flight, { cam, lift } = city.gaze(), way = wayTo({ ...cam, facing: facingOf(cam), lift }, pose), long = calm ? 0 : Math.min(3200, 900 + way.far * 0.6), start = performance.now();
  flies = turn;
  bound = { turn, get pose() { return way.at(1); } };
  const step = (now) => {
    if (turn !== flight || me) return cut?.();
    const t = long ? Math.min(1, Math.max(0, (now - start) / long)) : 1;
    city.setCamera(way.at(t));
    if (t < 1) return void requestAnimationFrame(step);
    // It drives on, so the view doesn't stay there.
    if (typeof asked === "function") bound = null;
    flies = null;
    done?.();
  };
  requestAnimationFrame(step);
};

// The places. The sights come first, and below them everything else by its kind.
let sight = -1;
const mark = (i) => { if (sight === i) return; sight = i; sheet.fresh("orte"); };
/** Marks a sight in the list and says what it is. From its card people go on to the ones beside it. */
const introduce = (i) => {
  const { name, line, text = line, link } = SIGHTS[i];
  mark(i); sheet.base(ORTE);
  if (i === STATION) return openStation();
  inform({ name, what: text, link, spot: { at: SIGHTS[i].at, i }, beside: neighbors(i) });
};
/** A phone held upright shows less from side to side, so some sights have a view of their own for it. */
const cameraOf = ({ camera, tall = camera }) => raised(poseOf(wide.matches ? camera : tall));
const visit = (i) => { if (!city) return; clear(); glide(cameraOf(SIGHTS[i])); introduce(i); };
ORTE.body = () => {
  const kinds = make("div", "", { className: "kinds" });
  for (const list of LISTS) kinds.append(make("button", list.name, { onclick: () => showList(list) }));
  return [...[...new Set(SIGHTS.map((s) => s.group))].flatMap((group) => {
    const box = make("div", "", { className: "list two" });
    SIGHTS.forEach((s, i) => { if (s.group !== group) return; const b = make("button", s.name, { onclick: () => visit(i) }); b.append(make("small", s.line)); b.setAttribute("aria-pressed", i === sight); box.append(b); });
    return [make("h3", group), box];
  }), make("h3", "Alle Orte nach Art"), kinds];
};
/** Everything of one kind, the nearest first. On the map each has the number that it has in the list. It takes the place of a theme, so that nobody has to tell the two apart. */
const showList = async (list) => {
  let all;
  try { all = await wanted(); } catch { return toast("Die Liste konnte nicht geladen werden. Bitte noch einmal versuchen."); }
  const from = city && looksAt().at, near = all.filter((p) => list.kinds.includes(p.kind)).map((p) => [from ? apart(from, [p.lat, p.lon]) : 0, p]).sort((a, b) => a[0] - b[0]), shown = near.slice(0, 60);
  const box = () => { const l = make("div", "", { className: "list many" }); for (const [i, [far, p]] of shown.entries()) { const b = make("button", "", { onclick: () => city && choose(p) }); b.append(make("i", String(i + 1)), make("span", p.name), make("small", [p.label ?? p.kind, p.short, city && farOf(far)].filter(Boolean).join(" · "))); l.append(b); } return l; };
  const page = { id: `liste-${list.id}`, tab: "orte", title: list.name, low: true, body: () => [make("p", near.length > 60 ? "Die 60 nächsten, von der Mitte der Karte aus." : "Das Nächste zuerst, von der Mitte der Karte aus.", { className: "note" }), box(), ...(list.hint ? [small([list.hint, ...(list.link ? [" ", linkTo(hostOf(list.link), list.link)] : [])])] : [])] };
  if (!city) return sheet.open(ORTE, page);
  clear();
  showTheme({
    id: page.id, name: list.name, icon: "i-pin", list: page, places: shown.map(([, p]) => p),
    on: () => aim(-1), off: () => city.tour([]),
    over: ({ near: view }) => view(shown.map(([, p]) => [p.lat, p.lon]), 500),
  });
};
/** Puts the places of the list on the map, 9 meters over the ground, with the name of the n-th one or, for -1, of none. */
const aim = (n) => city.tour(active.places.map((place, i) => ({ id: `ort-${i}`, place, name: place.name, at: [place.lat, place.lon] })), [], n < 0 ? null : `ort-${n}`, 9);
/** Someone tapped a number on the map. */
const onStop = ({ place }) => { choose(place); return true; };
/** Whether someone holds everything still that moves by itself. A device that asks for less motion does so anyway. */
let frozen = false;
const freeze = (on) => { frozen = on; city?.pause(on); if (!on) daytime.tick(); sheet.fresh("mehr"); };
/** Whether the names of the streets lie on them. They stay with every theme until someone takes them off. */
let named = false;
/** What of the page lies over the map. */
const COVERS = [...document.querySelectorAll("[data-covers]")];
/** Tells the map about it, so that no street name hides there and the signs of the commuters move beside it. A photo shows none of it. */
const coverMap = () => city?.covered(document.body.classList.contains("shoots") ? [] : COVERS.filter((part) => { const { visibility, opacity } = getComputedStyle(part); return visibility !== "hidden" && opacity > 0; }).map((part) => part.getBoundingClientRect()));
let uncovered = 0;
/** Waits until a panel has slid into its place. */
const uncover = () => { clearTimeout(uncovered); uncovered = setTimeout(() => { coverMap(); sun?.fit(); }, 300); }, covering = new ResizeObserver(uncover);
// The card of the TV mode comes, goes and moves without another size.
$("tells").addEventListener("transitionend", uncover);
// The sheet comes up with a move of its own, which a slow phone ends later than that.
$("sheet").addEventListener("animationend", uncover);
const nameStreets = async (on = !named) => {
  if (!city) return;
  const show = (now) => { named = now; $("names").setAttribute("aria-pressed", now); sheet.fresh("mehr"); };
  show(on);
  const { year = null } = on ? (await city.past()) ?? {} : {};
  // Almost from the side, houses hide the streets, so the view goes up a little.
  if (on && !year && !me && $("ride").hidden && city.gaze().goal.rise < 0.5) { hurry(); city.tilt(); }
  if (on) coverMap();
  let there = null;
  try { there = await city.streetNames({ on }); } catch (error) { console.error(error); }
  if (on && !there) { show(false); return toast("Die Straßennamen konnten nicht geladen werden. Bitte noch einmal versuchen."); }
  if (year) return toast("Auf alten Karten und Luftbildern stehen keine Straßennamen. Sie erscheinen, sobald die Zeitreise aus ist.");
  // From far away no street is wide enough for its name, and from the ground nobody could read it.
  if (on) setTimeout(async () => { if (named && !(await city.streetNames()).shown.length) toast("Von hier aus ist kein Straßenname zu lesen. Näher heran und von oben erscheinen sie."); }, 1500);
};
$("names").onclick = () => nameStreets();
const showSensors = () => { sensors.draw(city); sheet.fresh("card"); };
/** The button for the signs of our own sensors, with what they measure right now. They stay with every theme until someone takes them off, and the theme about them brings them too. A page without sensors has no such button. */
const senseMap = (on = !sensors.shown) => {
  if (!city) return;
  if (!on) {
    sensors.leave(showSensors); sensors.hide(city);
    // Without the theme, nothing keeps the card of a sensor up to date any more.
    const theme = sheet.page?.card && sheet.page.theme;
    if (theme?.taps?.includes("onReading") && active !== theme) quiet();
    return;
  }
  sensors.use(showSensors); sensors.want(city, "button", true); sheet.fresh("card");
  setTimeout(async () => { if ((await city.past())?.year && sensors.shown) toast("Auf alten Karten und Luftbildern stehen keine Messwerte. Sie erscheinen, sobald die Zeitreise aus ist."); }, 1500);
};
if ($("sensors")) { $("sensors").onclick = () => senseMap(); sensors.watch((on) => { $("sensors").setAttribute("aria-pressed", on); sheet.fresh("mehr"); }); }
MEHR.body = () => {
  const box = make("div", "", { className: "list" });
  const add = (name, line, press) => { const b = make("button", name, { onclick: press }); b.append(make("small", line)); box.append(b); return b; };
  add("Hilfe", "Bedienung, Standort und Genauigkeit", () => $("help").showModal()).id = "ask";
  add("Rückmeldung und Fotos", "Fehler melden, Ideen schicken, Fotos zum Nachbauen einreichen", () => write()).id = "write";
  add("Ansicht teilen", "Ein Link zu genau diesem Blick", () => share()).id = "share";
  const signs = add("Straßennamen", "Liegen auf der Fahrbahn und folgen jeder Kurve", () => nameStreets());
  signs.id = "signs"; signs.setAttribute("aria-pressed", named);
  if ($("sensors")) { const senses = add("Sensoren auf der Karte", "Was sie gerade messen, auch von weit weg", () => senseMap()); senses.id = "senses"; senses.setAttribute("aria-pressed", sensors.shown); }
  add("Foto machen", "Ausschnitt und Licht wählen, Bild sichern oder teilen", () => snap());
  add("TV-Modus", "Die Karte fliegt von selbst durch Oelde", () => watch());
  if (!calm) {
    const hold = add("Bewegung anhalten", "Autos und Wolken stehen still, Busse und Züge rücken nur jede halbe Minute weiter", () => freeze(!frozen));
    hold.id = "hold"; hold.setAttribute("aria-pressed", frozen);
  }
  for (const [name, line, href] of PAGES) { const a = make("a", name, { href }); a.append(make("small", line)); box.append(a); }
  const made = make("p", "Ein privates Projekt, kein Angebot der Stadt Oelde. Die Karte ist gebaut mit ", { className: "note" });
  made.append(make("a", "OpenCities", { href: "https://opencities.dev", target: "_blank", rel: "noopener" }), ".");
  return [box, made, small(document.body.dataset.version)];
};
/** Where the keyboard goes on after something that opened from the menu, even if that is folded away. */
const toMenu = () => [$("t-mehr"), $("unfold")];
const TABS = [["t-orte", ORTE], ["t-themen", THEMEN], ["t-mehr", MEHR]];
sheet.start(ORTE, (root) => { for (const [id, page] of TABS) { const open = root?.tab === page.tab; $(id).setAttribute("aria-expanded", open); } document.body.classList.toggle("reads", Boolean(root) && !wide.matches); changed(); }, () => [$("chips").querySelector(".on button"), canvas()]);
$("skip").onclick = () => { bringMenu(); $("t-orte").focus(); };
for (const [id, page] of TABS) $(id).onclick = () => { hint(); if (sheet.page === page && !beside()) sheet.close(); else sheet.open(page); };

const taken = () => { flight++; hint(); };

// Where the visitor is, on a phone or a tablet. The map stays with them and turns, so that up is where they look.
/** Null while it is off. `at` stays null until the phone knows where it is, and `follows` says whether the map goes along. */
let mine = null;
const STATES = { off: "Standort zeigen", seeks: "Standort wird gesucht. Antippen zum Ausschalten", follows: "Standort ausschalten", free: "Zurück zum Standort" };
const showMine = () => { const state = !mine ? "off" : !mine.at ? "seeks" : mine.follows ? "follows" : "free"; $("here").dataset.state = state; $("here").setAttribute("aria-label", STATES[state]); $("peek").hidden = !mine?.at; };
/** Tells the map what the phone knows by now. */
const tell = () => city.here(mine && { at: mine.at, accuracy: mine.accuracy, facing: mine.facing ?? mine.course }, mine?.follows);
const letGo = () => { if (mine) mine.arrive = null; if (!mine?.follows) return; mine.follows = false; tell(); showMine(); };
const stopHere = (why) => { if (!mine) return; mine.stop?.(); clearTimeout(mine.wait); mine = null; tell(); hint(); showMine(); skies?.stop(); if (why) toast(why); };
/** Close enough to see the houses around, or as far away as the reading may be off, in meters. */
const around = (accuracy) => Math.min(2500, Math.max(260, accuracy * 4));
/** Whether the page still chooses how far away the view is, because nobody has zoomed since. */
const chooses = ({ shown, chosen }) => !shown || Boolean(chosen && Math.abs(city.gaze().goal.distance / chosen - 1) < 0.02);
const goHere = () => {
  const self = mine, { cam } = city.gaze(), again = self.shown, free = chooses(self), facing = self.facing ?? self.course ?? facingOf(cam), distance = free ? around(self.accuracy) : Math.min(900, Math.max(60, cam.distance));
  clear(); mark(-1);
  const arrive = () => {
    if (mine !== self) return;
    Object.assign(self, { follows: true, shown: true, arrive: null, chosen: free ? distance : null });
    bound = null;
    tell(); showMine();
    const explain = () => { if (self.follows) hint(self.facing !== null ? "Die Karte dreht sich mit. „Umsehen“ zeigt, was vor dem Handy liegt." : HELP[self.pose] ? inOneGo(HELP[self.pose]) : self.compass ? "Dieses Gerät meldet keine Himmelsrichtung. Die Karte dreht sich nur beim Gehen." : "Ohne Zugriff auf Bewegung und Ausrichtung dreht sich die Karte nur beim Gehen.", 7000); };
    // The compass may need a moment longer than the first spot.
    clearTimeout(self.wait);
    if (self.facing !== null) explain(); else self.wait = setTimeout(explain, 2500);
  };
  glide({ at: self.at, facing, distance, rise: again ? cam.rise : 0.9, lift: 4 }, arrive);
  self.arrive = arrive;
};
/** A button that zooms or tilts works on the way to the spot too: the view is there at once, instead of stopping halfway. */
const hurry = () => { if (mine?.arrive && bound?.turn === flight) { city.setCamera(bound.pose); mine.arrive(); } flight++; };
/** How far outside the map a spot is, in meters, or below 0 on the map. */
const beyond = beyondOf(KARTE);
$("here").onclick = async () => {
  if (!city) return;
  if (mine?.at && !mine.follows) return goHere();
  if (mine) return stopHere();
  const self = (mine = { at: null, accuracy: 0, facing: null, course: null, /** Where the phone points, or the word for why it doesn't know that yet, see `compass` in ortung.js. */ pose: null, compass: true, /** Who else hears where it is and where it points: the look through the phone. */ viewer: null, follows: false, shown: false, stop: null, /** Ends the way to the spot early. */ arrive: null, /** The distance that the page chose, until someone zooms. */ chosen: null, wait: 0 });
  showMine();
  hint("Standort wird gesucht …");
  self.compass = await askCompass();
  if (mine !== self) return;
  self.stop = follow({
    onSpot: ({ at, accuracy, course }) => {
      const past = beyond(at), first = !self.at;
      if (past > accuracy) return stopHere("Dieser Standort liegt außerhalb der Karte. Sie zeigt Oelde mit allen Ortsteilen.");
      // A rough first reading may lie outside although the person doesn't. The next one is better.
      if (past > 0) { if (first) hint("Der Standort ist noch zu ungenau …"); return; }
      Object.assign(self, { at, accuracy, course: course ?? self.course });
      tell(); showMine();
      self.viewer?.onSpot(self);
      if (first) {
        goHere();
        setTimeout(() => { if (mine === self && self.accuracy > 400) toast(`Der Standort ist nur auf etwa ${number(self.accuracy / 1000, 1)} km genau. Genauer wird er mit „Genauer Standort“ in den Einstellungen des Geräts.`); }, 10_000);
      }
      // The first reading is often rough. Once a better one comes, the view comes closer, unless someone has zoomed.
      else if (self.follows && chooses(self) && around(accuracy) < self.chosen / 1.5) { city.zoom(around(accuracy) / self.chosen); self.chosen = around(accuracy); }
    },
    onFacing: (facing) => { self.facing = facing; if (self.at) tell(); },
    onPose: (pose) => { self.pose = pose; self.viewer?.onPose(pose); },
    onError: (what) => stopHere(NO_SPOT[what]),
  });
};
/** Looks around from the own spot, with the phone as a window. The spot stays on, and so does the theme: whoever has the aircraft on hears which one is there. */
$("peek").onclick = async () => {
  const self = mine, opens = windowed(forSky);
  // The sky loads meanwhile.
  if (!active?.raise) void withStars();
  if (!(await opens) || mine !== self) return;
  const theme = active?.raise ? active : null;
  clear(); flight++; letGo();
  skies.start({
    city, hint, toast, beyond, planes: Boolean(theme), glance, stars: theme ? null : withStars(), live: () => daytime.live, now: () => { if (!daytime.live) daytime.choose(null); },
    behind: () => (daytime.live && weather.clouds > 0.6 ? "Über Oelde sind gerade Wolken. Die Karte zeigt, was dahinter steht." : ""),
    // The compass has learned north by now, so the view is there at once.
    phone: (viewer) => { self.viewer = viewer; viewer.onSpot(self); if (self.pose) viewer.onPose(self.pose); return () => { self.viewer = null; }; },
    done: (id) => {
      hint();
      // Whoever asks for a flight no longer waits for the theme of a link.
      if (id) { awaited = null; return void visitIn(theme, id); }
      if (mine === self) goHere();
      expected();
    },
  });
};
$("here").hidden = $("where").hidden = !carried;
showMine();
/** Fingers that push or turn the map take it away from the spot. Zooming and tilting don't. */
const touch = { down: new Set(), most: 0, /** This one took a find in the shaft into the hands. */ held: false, x: 0, y: 0, angle: 0 };
$("city").addEventListener("pointerdown", (e) => { if (e.target.tagName !== "CANVAS") return; if (!touch.down.size) Object.assign(touch, { most: 0, held: false, x: e.clientX, y: e.clientY, angle: city?.gaze().goal.angle }); touch.down.add(e.pointerId); touch.most = Math.max(touch.most, touch.down.size); });
$("city").addEventListener("pointermove", (e) => { if (touch.most === 1 && touch.down.has(e.pointerId) && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 10 && !city?.gesture) letGo(); });
for (const name of ["pointerup", "pointercancel"]) $("city").addEventListener(name, (e) => { if (touch.down.delete(e.pointerId) && touch.most > 1 && !touch.down.size && mine?.follows && Math.abs(city.gaze().goal.angle - touch.angle) > 0.35) letGo(); });
// A tap on the map frees it on a phone, or beside a folded menu, unless it opened a card or a window. A theme stays on, and its button below the search opens its page again.
const onTap = async () => { const { page } = sheet, mine = answer; if (touch.held || beside() || !page || page.card) return; await mine?.catch(() => {}); if (mine === answer && sheet.page === page) sheet.close(); };
$("city").addEventListener("pointerdown", taken);
$("city").addEventListener("wheel", taken, { passive: true });
$("city").addEventListener("keydown", (e) => { if (/^Arrow|^[+=-]$/.test(e.key)) taken(); if (/^Arrow/.test(e.key)) letGo(); });
$("city").addEventListener("keydown", (e) => {
  if (!city || busy() || e.target.tagName !== "CANVAS") return;
  if (e.key === "Escape" && sheet.page?.card) sheet.close();
  if (e.key !== "Enter" || e.repeat) return;
  // What the view aims at stands in the ring that karte.css draws.
  if (city.tap()) city.buses()?.enter(); else toast("Hier gibt es nichts zu öffnen.");
});

// Fingers zoom by themselves, so on a phone the two buttons wait among those of the view and leave the map more room. Whoever can't do that still finds them there.
if (fingers) $("looks").prepend($("in"), $("out"));
$("in").onclick = () => { hurry(); city?.zoom(0.7); };
$("out").onclick = () => { hurry(); city?.zoom(1.4); };
$("turn").onclick = () => { flight++; letGo(); city?.turn(); };
$("tilt").onclick = () => { hurry(); city?.tilt(); };
/** Opens what belongs to "Ansicht", or closes it. */
const showLooks = (on) => { $("tools").classList.toggle("open", on); $("look").setAttribute("aria-expanded", on); };
$("look").onclick = () => showLooks(!$("tools").classList.contains("open"));
const shine = () => { $("light").querySelector("span").textContent = daytime.word; $("light").setAttribute("aria-label", `Licht: ${daytime.word}. Umschalten auf ${daytime.next}`); weather.show(); if (stars) stars.fresh(); else if (city && daytime.word === "Nacht") setTimeout(withStars, SOON); };
$("light").onclick = () => daytime.turn();
shine();
// Whoever held the map still doesn't want its shadows to move either.
setInterval(() => { if (!frozen) daytime.tick(); }, 60_000);

// Photos. Most people come without taking one, so the code for it is fetched with the first.
let fotos = null;
const snap = async () => {
  // Whoever is about to walk takes it in the street.
  if (!city || busy() || $("go").disabled) return;
  try { ({ fotos } = await import("./foto.js")); } catch (error) { console.error(error); return toast("Der Fotomodus konnte nicht geladen werden. Bitte noch einmal versuchen."); }
  if (busy() || $("go").disabled) return;
  // Nobody should pass on where they are without knowing it. On a phone, the open buttons would stand in the picture.
  stopHere(); clear();
  showLooks(false);
  // Whoever looks through the phone while they walk keeps that view, and turns it with a finger from now on.
  const through = Boolean(stroll?.on);
  if (through) { me.eyes(true); stroll.stop(); }
  fotos.start({ city, me, reads, alone: reads || through, theme: active, still: calm, get held() { return frozen; }, hold: freeze, hint, toast, done: () => { hint(); if (active && !me && wide.matches) { reopen(active); sheet.clear(); } expected(); }, rest: () => [$("snap"), $("look"), ...toMenu()] });
};
$("photos").onclick = $("snap").onclick = snap;

// The TV mode, in which the map flies by itself. Its code comes with the first time too. `alone` says that a link opened it, so nobody may be there to press a button.
let tv = null;
const watch = async (alone = false) => {
  if (!city || me || busy() || $("go").disabled) return;
  try { ({ tv } = await import("./tv.js")); } catch (error) { console.error(error); if (alone) keepTrying(); return toast("Der TV-Modus konnte nicht geladen werden. Bitte noch einmal versuchen."); }
  if (me || busy() || $("go").disabled) return;
  stopHere(); clear(); leaveTheme(); mark(-1); flight++;
  sheet.clear();
  // A touch while it loaded may have changed the address.
  if (alone) nameTv();
  tv.start({ city, themes: THEMES, fits: ({ theme, ride }) => (!theme || ready.has(theme)) && !(ride && calm), wear, sky, alone, still: calm, get held() { return frozen; }, hold: freeze, done: (there) => { showChips(); expected(); if (there) glide(there); }, rest: toMenu });
};
// Letters to whoever runs the page, with photos and a spot on the map. Most people never write one, so the form comes with the first.
let post = null;
/** The address for e-mails, if the build knows one. It stands in the help. */
const address = $("help").querySelector("[href^='mailto:']")?.textContent;
/** Opens the form, with a `house` for photos of it. */
const write = async (house) => {
  // Before the map is there nobody can walk yet, but a letter can be written.
  const may = () => !me && !busy() && !(city && $("go").disabled);
  if (!may()) return;
  try { ({ post } = await import("./post.js")); } catch (error) { console.error(error); return toast(`Das Formular konnte nicht geladen werden. Bitte noch einmal versuchen${address ? ` oder an ${address} schreiben` : ""}.`); }
  if (!may()) return;
  post.open({
    get city() { return city; }, get theme() { return active; }, address, toast, land, rest: toMenu,
    // Nobody should pass on where they are without knowing it, and in the dark nobody sees which house the pin means.
    free() { stopHere(); clear(); hint(); mark(-1); daytime.brighten(); sheet.clear(); },
    fly: (pose) => glide({ ...pose, free: true }), linkOf: seen, done: () => expected(),
    seek(pick) { picks = pick; if (!pick) { shut(); $("q").value = ""; } },
  }, house);
};
/** Whether something fills the screen that has its own keys. */
const busy = () => fotos?.on || tv?.on || skies?.on || post?.on;

// Search. It knows the themes, the sights and the kinds of places too, and not only names.
const ENTRIES = [...entriesOf(THEMES), { name: "Tageszeit", kind: "Licht", words: ["Uhrzeit", "Abend", "Nacht"], open: weather.open }, { name: "Sonnenstand", kind: "Licht", words: ["Sonne", "Sonnenbahn", "Sonnenverlauf", "Sonnenaufgang", "Sonnenuntergang", "Schatten", "Terrasse", "Himmelsrichtung"], open: sunlight }, ...($("about-weather") ? [{ name: "Wetter", kind: "Jetzt", words: ["Wetterbericht", "Temperatur", "Regen", "Schnee"], open: weather.open }] : []), ...(warning.there ? [{ name: "Wetterwarnung", kind: "Jetzt", words: ["Unwetter", "Warnung", "Amtliche Warnung", "Sturm", "Sturmwarnung", "Gewitter", "Glatteis", "Glätte", "Hitzewarnung", "Deutscher Wetterdienst", "DWD"], open: warning.open }] : []), { name: "Straßennamen", kind: "Karte", words: ["Straßenname", "Straßenschilder", "Beschriftung"], open: () => nameStreets(true) }, ...($("sensors") ? [{ name: "Sensoren auf der Karte", kind: "Karte", words: ["Messwerte", "Sensordaten", "LoRaWAN", "The Things Network"], open: () => senseMap(true) }] : []), { name: "Foto machen", kind: "Karte", words: ["Fotomodus", "Kamera", "Bild", "Screenshot", "Bildschirmfoto"], open: snap }, { name: "TV-Modus", kind: "Karte", words: ["Fernseher", "Rundflug", "Vorführung", "Präsentation", "Diashow", "Film", "Bildschirm", "Automatisch"], open: watch }, { name: "Rückmeldung und Fotos", kind: "Mehr", words: ["Fehler melden", "Feedback", "Kontakt", "E-Mail", "Hinweis", "Kritik", "Lob", "Idee", "Vorschlag", "Fotos einreichen", "Nachbauen", "Nachbau"], open: () => write() }, { name: "Hilfe", kind: "Mehr", words: ["Bedienung", "Anleitung"], open: () => $("help").showModal() }, ...PAGES.map(([name, , href]) => ({ name, kind: "Mehr", open: () => location.assign(href) })), ...(carried ? [{ name: "Standort zeigen", kind: "Karte", words: ["Mein Standort", "Wo bin ich", "Ortung", "GPS"], open: () => { if (!mine || (mine.at && !mine.follows)) $("here").click(); } }] : [])];
/** What the empty field offers, so that nobody has to guess which words it knows. */
const OFFERS = OFFERED.map((id) => ENTRIES.find((entry) => (entry.theme ?? entry.list)?.id === id));
let list = null, hits = [], at = -1, /** What the search finds inside a theme, such as a route, by the theme's id. */ inside = {}, /** What the open list answers. */ answered = null, /** Who wants a place from the search and nothing else, such as the form for letters. */ picks = null;
/** Asks the themes for what the search finds inside them. Some fetch it only now. The search doesn't wait for them, and looks again when they are here. */
const delve = () => { for (const theme of THEMES) if (theme.entries && ready.has(theme.id) && !inside[theme.id]) { inside[theme.id] = []; Promise.resolve(theme.entries(city)).then((all) => { inside[theme.id] = all.map((e) => Object.assign(e, { theme })); if (answered !== null) again(); }, (error) => { console.warn(error); delete inside[theme.id]; }); } };
const wanted = () => (list ??= import("../orte.json").then(({ default: { orte } }) => placesOf(orte), (error) => { list = null; throw error; }));
const point = (i) => {
  at = i;
  [...$("hits").children].forEach((li, k) => { if (li.id) li.setAttribute("aria-selected", k === i); if (k === i) li.scrollIntoView({ block: "nearest" }); });
  if (i < 0) $("q").removeAttribute("aria-activedescendant"); else $("q").setAttribute("aria-activedescendant", `hit-${i}`);
};
const unfold = (open) => { $("hits").hidden = !open; $("q").setAttribute("aria-expanded", open); $("over").classList.toggle("seeks", open); };
let counted = 0, /** How often people asked, so that late answers don't open the list again. */ asked = 0;
const shut = () => { asked++; clearTimeout(counted); $("found").textContent = ""; answered = null; unfold(false); point(-1); };
const look = async () => {
  const text = $("q").value, offers = !text.trim(), turn = ++asked;
  if (offers && picks) return shut();
  if (offers) { hits = OFFERS; city?.point(null); } else {
    let all;
    delve();
    try { all = await wanted(); } catch { return toast("Die Suche konnte nicht geladen werden. Bitte noch einmal versuchen."); }
    if (turn !== asked || text !== $("q").value) return;
    // A sight stands for the entry of the same name.
    const center = city.gaze().goal.at;
    hits = search(picks ? all : [...ENTRIES, ...THEMES.flatMap((theme) => inside[theme.id] ?? []), ...all.filter((p) => !isSight(p))], text, 8, (p) => (p.lat === undefined ? 0 : apart(center, [p.lat, p.lon])));
  }
  const rows = hits.map((h, i) => { const li = make("li", "", { id: `hit-${i}`, onclick: () => choose(h) }); li.setAttribute("role", "option"); if (h.theme) li.append(badge(h.theme)); li.append(make("b", h.name), make("span", h.label ?? h.kind)); return li; });
  const none = rows.length ? "" : "Nichts gefunden. Vielleicht hilft ein anderes Wort oder nur ein Teil des Namens.";
  if (none) { const li = make("li", none, { className: "none" }); li.setAttribute("role", "option"); li.setAttribute("aria-disabled", true); rows.push(li); }
  $("hits").replaceChildren(...rows);
  $("hits").classList.toggle("offers", offers);
  $("hits").setAttribute("aria-label", offers ? "Vorschläge" : "Treffer");
  unfold(true);
  point(offers || !hits.length ? -1 : 0);
  answered = text;
  // Screen readers hear how much there is once people stop typing.
  clearTimeout(counted);
  counted = setTimeout(() => { $("found").textContent = none || `${hits.length} ${offers ? "Vorschläge" : "Treffer"}`; }, 800);
};
/** Looks once more, and keeps the line that people went to with the arrow keys. */
const again = async () => { const kept = at > 0 ? hits[at] : null; await look(); const i = kept ? hits.indexOf(kept) : -1; if (i > 0 && answered !== null) point(i); };
const choose = (h) => {
  if (picks) { shut(); $("q").value = h.name; $("q").blur(); return picks({ at: [h.lat, h.lon], name: h.name, far: h.far }); }
  if (h.open) { shut(); $("q").value = ""; $("q").blur(); return h.open(); }
  if (h.theme || h.list || h.i !== undefined) { shut(); if (h.inside) clear(); $("q").value = ""; $("q").blur(); return h.inside ? visitIn(h.theme, h.inside) : h.theme ? showTheme(h.theme) : h.list ? showList(h.list) : visit(h.i); }
  // The map calls it a castle, and the theme knows more about it.
  const same = knowing.same(h);
  if (same) { shut(); clear(); $("q").value = ""; $("q").blur(); return visitIn(knowing, same.id); }
  clear(); shut(); hint(); mark(-1);
  $("q").value = h.name; $("q").blur();
  const n = active?.places?.indexOf(h) ?? -1;
  if (n >= 0) aim(n);
  const halt = h.kind === "Haltestelle", bare = halt || /^Straße/.test(h.kind), note = NOTES.find((n) => n.name === h.name && n.kind === h.kind);
  city.point(halt || n >= 0 ? null : [h.lat, h.lon], h.name);
  const spot = { at: [h.lat, h.lon], far: h.far }, pose = viewOf(spot);
  // The card of a stop hangs over the map, and a street has nothing to tell, so the map stays free.
  if (bare && !note) { sheet.clear(); toMap(); } else {
    // What people searched for belongs to the places, even if a theme was open before.
    sheet.base(ORTE);
    if (note) warn(note); else inform({ station: h.name === SIGHTS[STATION].name, name: h.name, spot, notice: h.until && `Nur noch bis ${inWords(h.until)}`, what: [h.what ?? h.kind, h.info].filter(Boolean).join(". "), website: h.website, hours: h.hours, from: h.from, lines: h.lines, rows: h.rows, foot: h.foot, more: driven(h.drive) });
  }
  // By now the card says how much room is left above it.
  glide(bare ? pose : raised({ down: frame().down, ...pose }), () => { if (!halt) return; const all = city.buses(), [found] = closest(all?.stops.filter((s) => s.name === h.name) ?? [], (s) => apart(s.at, [h.lat, h.lon]), 1); if (!found) return; all.open({ stop: found.stop }); if ([document.body, canvas()].includes(document.activeElement)) all.enter(); });
};
$("q").addEventListener("focus", () => { hint(); delve(); wanted().catch(() => {}); $("q").select(); void look(); });
$("q").addEventListener("input", look);
$("q").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!hits.length) return; e.preventDefault(); if (answered === null) look(); else point(e.key === "ArrowDown" ? (at + 1) % hits.length : at > 0 ? at - 1 : hits.length - 1); }
  // Some browsers empty the field with Escape by themselves, and it would offer something again.
  else if (e.key === "Escape") { e.preventDefault(); if ($("q").value) { $("q").value = ""; city?.point(null); } shut(); }
  else if (e.key === "Tab") shut();
});
$("find").onsubmit = async (e) => { e.preventDefault(); if (answered !== $("q").value) await look(); if (at >= 0) choose(hits[at]); };
document.addEventListener("pointerdown", (e) => { if (!$("find").contains(e.target)) shut(); });

/** How close people come to a bench, a sign or a charging station, in meters. */
const NEAR = 2;
// Links to a place or to a view, such as #burg-stromberg #blick=51.82550,8.14350,62,270,0.20,40
// and #thema=wind. A view and a theme go together with "&". #tv starts the TV mode, for a screen that nobody touches.
const linked = (hash = location.hash.slice(1)) => {
  // A link that was cut off in the middle of a sign, such as "%2", still opens the page.
  try { hash = decodeURIComponent(hash); } catch { return null; }
  if (hash === "tv") return { i: -1, tv: true };
  const i = SIGHTS.findIndex((s) => s.slug === hash), theme = THEMES.find((t) => t.id === hash.match(/(?:^|&)thema=([^&]+)/)?.[1]);
  if (i >= 0) return { i, pose: cameraOf(SIGHTS[i]) };
  const v = hash.match(/(?:^|&)blick=([^&]+)/)?.[1].split(",").map(Number);
  if (v?.length !== 6 || !v.every(Number.isFinite)) return theme ? { i: -1, theme } : null;
  const [lat, lon, facing, distance, rise, lift] = v;
  if (beyond([lat, lon]) > 500) return theme ? { i: -1, theme } : null;
  return { i: -1, theme, pose: { at: [lat, lon], facing, distance: Math.min(30_000, Math.max(NEAR, distance)), rise: Math.min(1.45, Math.max(0.07, rise)), lift: Math.min(300, Math.max(-80, lift)), free: true } };
};
/** A theme from a link may still be loading. It opens once it is there. */
let awaited = null;
/** Where the view is going, to tell whether people have moved it since. */
const heading = () => JSON.stringify(city.gaze().goal);
const openTheme = (theme, still) => { if (ready.has(theme.id)) showTheme(theme, still); else awaited = { theme, from: still ? null : heading() }; };
const visitLink = () => { const to = linked(); if (!city || !to) return; fotos?.stop(); tv?.stop(); post?.stop(); if (skies?.on) { skies.stop(); flight++; } if (me) leave(); if (to.tv) return watch(true); if (to.i >= 0) visit(to.i); else { clear(); mark(-1); if (to.pose) glide(to.pose); if (to.theme) openTheme(to.theme, Boolean(to.pose)); } };
/** A view as a link says it. Up close every hand's width counts. */
const seen = ({ at, facing, distance, rise, lift }) => { const fine = distance < 100 ? 1 : 0; return `blick=${at.map((n) => n.toFixed(5 + fine)).join()},${Math.round(((facing % 360) + 360) % 360)},${distance.toFixed(fine)},${rise.toFixed(2 + fine)},${lift.toFixed(fine)}`; };
/** What a link says about the theme that is on. */
const themeOf = () => (active && !active.list ? `thema=${active.id}` : "");
/** A view together with that theme. */
const withTheme = (view) => [seen(view), themeOf()].filter(Boolean).join("&");
/** What a link to this view, or to a place from its card, says behind the "#". */
const hashOf = (spot) => {
  const { goal, lift } = city.gaze(), still = bound?.turn === flight, i = spot ? spot.i : still && !themeOf() ? sight : -1;
  return i >= 0 ? SIGHTS[i].slug : withTheme(spot && farFrom(spot.at) > goal.distance * 0.4 ? viewOf(spot) : { ...goal, facing: facingOf(goal), lift });
};
/** Shares what the map shows, or a place from its card, even if the map has moved on since. */
const share = async (spot) => {
  if (!city) return;
  const url = `${location.origin}${location.pathname}#${hashOf(spot)}`;
  if (!mouse && navigator.share) { try { await navigator.share({ title: "Oelde erkunden", url }); return; } catch (error) { if (error.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url); toast("Link zu dieser Ansicht kopiert"); } catch { prompt("Link zu dieser Ansicht:", url); }
};
/** Whether the map has shown where someone is. Browsers keep the address of a page in their history, so from then on it names no view. */
let shy = false;
/** Each thing that is open, with what closes it. The TV mode changes the themes by itself, so it counts as one. */
const layers = () => {
  if (tv?.on) return [["tv", tv.stop]];
  const bus = city?.busCard(), dialog = document.querySelector("dialog[open]");
  return [
    active && ["theme", () => { leaveTheme(); sheet.clear(); }], me && ["walk", leave], stroll?.on && ["gaze", stroll.stop], me && guide.large && ["plan", guide.shrink], fotos?.on && ["photo", fotos.stop], skies?.on && ["sky", skies.leave], sun?.on && ["sun", sun.stop], post?.on && ["place", post.back],
    // The page of a theme and the one of the sun go together with what they show.
    ...sheet.steps.filter(({ id }) => ![active?.id, sun?.id].includes(id)).map((page) => [page, sheet.leave]), bus && ["bus", bus], !$("hits").hidden && ["hits", shut], dialog && [dialog, () => dialog.close()],
  ].filter(Boolean);
};
changed = wayBack({ layers, visit: visitLink, address: () => {
  shy ||= Boolean(mine);
  // Until someone has done something, the address stays the one they came with.
  if (!city || me || busy() || navigator.userActivation?.hasBeenActive === false) return null;
  return shy ? themeOf() : hashOf();
} });
$("shut").onclick = () => $("help").close();
$("help").onclick = (e) => { if (e.target === $("help")) $("help").close(); };

// The time of day and the weather, which the whole map follows.
weather.start();
$("weather").onclick = () => { hint(); weather.toggle(); };

// Walking.
/** The button for a theme that people can listen to. Its page is out of sight while they walk. */
const listens = () => { const b = me && active?.sound?.(city); $("hear").hidden = !b; if (b) { $("hear").lastChild.data = b.name; $("hear").onclick = b.press; } };
const roaming = (on) => {
  for (const id of ["walk", "leave", "pad", "moves", "ways"]) $(id).hidden = !on;
  for (const id of ["menu", "over", "tools"]) $(id).hidden = on;
  document.body.classList.toggle("roams", on);
  weather.walking(on);
  if (!active?.stays) leaveTheme();
  listens();
  active?.roams?.(city, on);
  sheet.close();
};
/** Whether someone walks with nothing to ride and near the ground, and whether they stand right before something of the theme. Then they see it through their own eyes, because their figure would stand in front of it. */
let afoot = true, reads = false, reader = 0;
const read = () => {
  if (fotos?.on) return;
  const seen = { at: standsAt(), facing: (-me.facing() * 180) / Math.PI };
  // Whoever walks past keeps seeing themselves. The slowest step is 1.2 meters a second.
  const now = Boolean(afoot && (reads || me.speed() < 0.6) && active?.reads?.(city, seen));
  // Whoever looks through their phone does so anyway, and this catches up afterwards.
  if (now === reads || stroll?.on) return;
  reads = now;
  document.body.classList.toggle("before", now);
  me.eyes(now); me.look(0, now ? -40 : 40);
};
/** Puts someone on the street in the middle of the map, or beside a place from its card. Then they look at that place. With `walk` it says itself where they stand, `turn` is how they look from there instead, and `way` is how they get around from there. Whoever sets out near the `front` of a theme starts right there, and whoever looks at an animal starts beside it. */
const setOut = async (spot, way = "walk") => {
  if ($("go").disabled) return;
  stopHere();
  // Whoever is still on the way to a sight starts there, not halfway.
  land();
  // An animal that people look at waits until they stand beside it.
  const close = (s, far = 60) => (s && farFrom(s.at) < far ? s : null), animal = spot ? null : close(city.animal({}));
  if (animal) city.animal({ keep: animal.id });
  // None of them works while the street loads, or the map would pull away someone who is about to walk.
  $("go").disabled = $("here").disabled = $("photos").disabled = true;
  hint(); clear(); sheet.clear();
  say("Die Straße wird geladen …", { wait: true });
  try {
    guide.names(city);
    // From high up the middle of the map can lie beside all of the theme, above all on a phone, where the sheet covers it.
    const { goal } = city.gaze(), front = spot || animal ? null : close(active?.front?.(farFrom), Math.max(60, goal.distance * 0.4)), aim = spot ?? animal ?? front, from = spot ? SIGHTS[spot.i] : SIGHTS.find((s) => s.walk && farFrom(cameraOf(s).at) < 25), walker = await city.explore("./figur", mouse ? "figur" : "figur-klein", from?.walk ?? spot?.walk ?? spot?.at ?? goal.at, facingOf(goal));
    if (!walker) throw new Error("No street here.");
    me = walker;
    // Just too far away to scare it.
    const exact = front?.walk ?? spot?.walk, to = animal ? me.beside(...flat(animal.at), animal.lets * 1.15 + 1.6, (animal.facing * Math.PI) / 180) : exact && flat(exact);
    if (to) await me.go(...to, true);
    const near = (aim ? [aim] : SIGHTS).map(({ at }) => { const [x, z] = flat(at); return [x - me.at.x, z - me.at.z]; }).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
    // Whoever wants to know where the sun is looks there first, unless they chose something to look at.
    const { up, toward } = daytime.sun, sunward = sun?.on && up > 0 && !spot && !animal, facing = spot?.turn ?? (sunward ? (-toward * Math.PI) / 180 : Math.hypot(...near) < 400 ? Math.atan2(-near[0], -near[1]) + (animal ? 0.15 : 0) : null);
    // Nor do they turn to something they didn't ask for when a tree behind them would then hide them.
    if (facing !== null && (sunward || aim || me.shows(facing))) { const off = facing - me.facing(); me.look(-Math.atan2(Math.sin(off), Math.cos(off)) * TURN, sunward ? -4 * up : 0); }
    pressWay("walk");
    me.watch((now) => {
      remote = now.remote; rides = now.driving || remote; steers = rides && !now.hovering; afoot = !rides && !now.high;
      $("hover").setAttribute("aria-pressed", now.hovering); $("down").hidden = !now.high;
      // Whoever drives the small car stands still, so one button is enough: the one that puts the car back on its wheels.
      $("hover").hidden = remote; $("gaze").hidden = remote || !carried;
      $("jump").textContent = remote ? "Auf die Räder" : "Springen";
    });
    roaming(true);
    void guide.start(city, me);
    read(); reader = setInterval(read, 300);
    say();
    if (way !== "walk") void goBy(way);
    else hint(mouse ? "Mit den Pfeiltasten gehen, mit Umschalt rennen, mit der Maus ziehen zum Umsehen, Leertaste zum Springen" : "Links steuern, ganz außen rennt die Figur. Rechts ziehen zum Umsehen", 9000);
    $(mouse ? "walk" : "away").focus({ preventScroll: true });
  } catch (error) { console.error(error); say("Hier hat das Loslaufen nicht geklappt. Bitte an einer anderen Stelle versuchen."); setTimeout(() => say(), 3500); }
  city.animal({ keep: null });
  $("go").disabled = $("here").disabled = $("photos").disabled = false;
};
$("go").onclick = () => setOut();
const leave = () => { stroll?.stop(); me = null; reads = false; document.body.classList.remove("before"); clearInterval(reader); guide.stop(); city.leave(); roaming(false); showChips(); mark(-1); hint(); focusOn([$("go"), $("unfold")]); };
$("away").onclick = leave;
const pressWay = (way) => [...$("ways").children].forEach((b) => {
  const now = b.dataset.way === way;
  b.setAttribute("aria-pressed", now);
  // On a phone the row is longer than the screen.
  if (now) $("ways").scrollLeft = b.offsetLeft - $("ways").offsetLeft - ($("ways").clientWidth - b.offsetWidth) / 2;
});
/** The way that is chosen now. */
const chosen = () => $("ways").querySelector("[aria-pressed=true]")?.dataset.way ?? "walk";
/** Changes how someone gets around, right where they are. */
const goBy = async (way) => {
  const who = me, before = chosen(), small = way === "rc", undo = () => { if (me === who && chosen() === way) pressWay(before); };
  pressWay(way);
  // What the last way needed doesn't help any more.
  hint();
  if (small) stroll?.stop();
  try { await who?.use(way, "red", "./drive/car.bin"); } catch (error) { console.error(error); undo(); return toast(`„${WAYS.find(([w]) => w === way)[1]}“ konnte nicht geladen werden. Bitte noch einmal versuchen.`); }
  // They may have left or chosen something else while it loaded.
  if (!small || me !== who || chosen() !== way) return;
  if (!remote) return undo();
  // From now on the space bar is for the car, and not for the button that was just pressed.
  $("walk").focus({ preventScroll: true });
  hint(mouse ? "Mit den Pfeiltasten fahren, mit Umschalt Vollgas, Leertaste stellt das Auto auf die Räder. Noch einmal „RC-Car“ holt es zurück" : "Links steuern, ganz oben ist Vollgas. „Auf die Räder“ hilft nach einem Überschlag. Noch einmal „RC-Car“ holt es zurück", 9000);
};
WAYS.forEach(([way, name]) => { const b = make("button", name, { onclick: () => goBy(way) }); b.dataset.way = way; $("ways").append(b); });
$("jump").onclick = () => me?.jump();
/** Whoever walks sees with their own eyes where the phone points, until the next press. */
$("gaze").onclick = async () => {
  if (stroll?.on) return stroll.stop();
  const opens = windowed(forWalk);
  void withStars();
  if (!(await opens) || stroll.on) return;
  $("gaze").setAttribute("aria-pressed", true);
  // The sky over them has its names until they look over their shoulder again.
  void withStars().then((sky) => { if (stroll.on) sky?.look(true); });
  stroll.start({ city, me, hint, toast, done: () => { stars?.look(false); $("gaze").setAttribute("aria-pressed", false); hint(); } });
};
$("gaze").hidden = !carried;
$("hover").onclick = () => me?.hover();
// Each press on the keyboard goes down a bit.
heldDown($("down"), { down: () => me?.dive(true), up: () => me?.dive(false), press() { me?.dive(true); setTimeout(() => me?.dive(false), 600); } });

/** Whether left and right turn a wheel, as in a car on the ground. */
let steers = false, /** Whether they sit on or in something, on the ground or in the air. */ rides = false, /** Whether they drive the small car from where they stand. */ remote = false;
/** How many pixels of dragging turn the view by one radian. */
const TURN = 200;
/** Turns the view 30 degrees to the side, or a bit up or down, for whoever can't drag. The next one waits until it is done, so a key can be held down too. */
let turning = false;
const lookOver = (dx, dy) => {
  if (turning) return;
  turning = true;
  const start = performance.now(), far = (TURN * Math.PI) / 6;
  let done = 0;
  const go = (now) => {
    const t = Math.min(1, Math.max(0, now - start) / 300), next = calm ? 1 : t;
    me?.look(dx * far * (next - done), dy * far * (next - done));
    done = next;
    if (t < 1) requestAnimationFrame(go); else turning = false;
  };
  requestAnimationFrame(go);
};
// The round pad: dragging steers, holding an arrow goes on, and a short tap on one goes a bit ahead or back, or looks to the side. In a car it drives a bit of a curve instead.
const STEPS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
/** The finger on the pad and the arrow that it may be tapping, when the last one went up, and what comes a moment later. */
let stick = null, lifted = 0, soon = 0;
/** How far the button on the pad moves, in pixels. A thumb that steers the figure has the whole pad for it, so that there is room between walking and running, and the button then follows it more slowly. */
const FAR = 44, WHOLE = 60;
const lean = (e) => {
  // A small screen shows it smaller than it is.
  const r = $("pad").getBoundingClientRect(), wide = $("pad").offsetWidth, [x, y] = [e.clientX - r.left, e.clientY - r.top].map((n) => (n * wide) / r.width - wide / 2), far = Math.max(Math.hypot(x, y), rides ? FAR : WHOLE), dx = x / far, dy = y / far;
  $("pad").firstElementChild.style.transform = `translate(${dx * FAR}px,${dy * FAR}px)`;
  me?.push(dx, -dy);
};
/** Lets go of the arrows. */
const loose = () => { clearTimeout(soon); for (const way in STEPS) me?.held.delete(way); };
const upright = () => { loose(); stick = null; $("pad").firstElementChild.style.transform = ""; me?.push(0, 0); };
/** Whether an arrow turns the view instead of going there. While the phone does that, it is a step to the side. */
const looks = (way) => STEPS[way][0] !== 0 && !steers && !stroll?.on;
/** Goes where an arrow points, as the arrow keys do. A car only turns while it drives. A tap on it lasts 400 ms, which is one step on foot. */
const walk = (way) => { me?.held.add(way); if (steers && STEPS[way][0]) me?.held.add("up"); };
const step = (way) => { if (looks(way)) return lookOver(STEPS[way][0], 0); loose(); walk(way); soon = setTimeout(upright, 400); };
/** The finger stays longer than a tap, or moves away, so it isn't one. */
const drags = (e) => { loose(); stick.way = null; lean(e); };
$("pad").onpointerdown = (e) => {
  hint();
  loose();
  const way = e.target.closest("button")?.dataset.way;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, way };
  $("pad").setPointerCapture(e.pointerId);
  if (!way) return lean(e);
  if (!looks(way)) walk(way);
  soon = setTimeout(drags, 250, e);
};
$("pad").onpointermove = (e) => { if (e.pointerId === stick?.id && (!stick.way || Math.hypot(e.clientX - stick.x, e.clientY - stick.y) > 10)) drags(e); };
$("pad").onpointercancel = upright;
$("pad").onpointerup = (e) => { if (e.pointerId !== stick?.id) return; const { way } = stick; upright(); lifted = e.timeStamp; if (way) step(way); };
// The keyboard and some screen readers only click, without a finger before it. Others send a finger too, and then this click comes right after it.
$("pad").onclick = (e) => { const way = e.target.closest("button")?.dataset.way; if (way && e.timeStamp - lifted > 100) step(way); };

let drag = null;
$("walk").tabIndex = -1;
$("walk").onpointerdown = (e) => { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; $("walk").setPointerCapture(e.pointerId); };
$("walk").onpointermove = (e) => { if (drag?.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); me?.look(dx, dy); drag.x = e.clientX; drag.y = e.clientY; };
$("walk").onpointerup = (e) => { if (drag?.id !== e.pointerId) return; const tap = drag.far < 8, r = $("walk").getBoundingClientRect(); drag = null; if (tap) city.tap(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
$("walk").onpointercancel = () => { drag = null; };
const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ShiftLeft: "fast", ShiftRight: "fast" };
const LOOKS = { KeyQ: [-1, 0], KeyE: [1, 0], PageUp: [0, -1], PageDown: [0, 1] };
addEventListener("keydown", (e) => {
  // The slider for the time needs the arrow keys itself.
  if (!me || document.querySelector("dialog[open]") || e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
  if (KEYS[e.code]) {
    e.preventDefault(); hint(); me.held.add(KEYS[e.code]);
    if (KEYS[e.code] === "fast") me.dive(true);
    // On a touch screen „Zurück zur Karte“ has the focus at first. Whoever walks with keys wants to jump with the space bar, and not to leave. Shift alone also goes back through the buttons, together with Tab.
    else if (e.target === $("away")) $("walk").focus({ preventScroll: true });
  }
  else if (LOOKS[e.code]) { e.preventDefault(); hint(); lookOver(...LOOKS[e.code]); }
  else if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) me.jump(); }
  else if (e.code === "Escape") { if (guide.large) guide.shrink(); else if (stroll?.on) stroll.stop(); else leave(); }
});
addEventListener("keyup", (e) => { if (me && KEYS[e.code]) { me.held.delete(KEYS[e.code]); if (KEYS[e.code] === "fast") me.dive(false); } });
addEventListener("blur", () => { me?.held.clear(); me?.dive(false); });

// The start.
/** The next try still goes back to where people were before the page started again by itself. */
const failed = (error) => {
  console.error(error);
  say(navigator.onLine === false ? "Keine Verbindung zum Internet. Sobald sie wieder da ist, bitte neu laden." : "Die Karte konnte nicht geladen werden. Bitte noch einmal versuchen.", { retry: true, first: was ? () => keep(was) : undefined });
};
// Phones take the memory of a page back when it runs short. Then it starts again by itself, at the same spot and with fewer pixels.
/** What people see and do right now. Once the map has shown where someone is, it names no spot, as in `address`. */
const doing = () => {
  if (!city) return was ?? { hash: location.hash.slice(1) };
  if (tv?.on) return { hash: "tv" };
  const nowhere = shy || Boolean(mine), at = me && !nowhere ? standsAt() : null, walk = at && { at, walk: at, turn: me.facing(), way: chosen() };
  return {
    hash: nowhere ? themeOf() : walk ? withTheme({ at, facing: facingOf({ angle: walk.turn }), distance: 150, rise: 0.5, lift: 0 }) : hashOf(),
    walk, minutes: daytime.live || daytime.lent ? null : daytime.minutes, frozen: frozen && !fotos?.on,
  };
};
/** The windows with something that would be lost: a letter that someone has begun, and a photo that they haven't saved yet. */
const unfinished = () => [post?.begun && $("post"), fotos?.on && $("shot")].filter(Boolean);
recover({
  box: $("city"), before: was, load: loadAgain, note: doing,
  may: () => !unfinished().length,
  tell(what, leave) {
    // Nothing else can be seen or used beside an open window, such as the board of the station.
    if (what) for (const dialog of document.querySelectorAll("dialog[open]")) if (!unfinished().includes(dialog)) dialog.close();
    if (what === "soon") say("Dem Gerät ist der Grafikspeicher ausgegangen. Die Karte startet gleich neu …", { wait: true });
    else if (what) {
      // The sheet could lie over the button.
      sheet.clear();
      const to = linked(doing().hash);
      // The letter can still be sent while this waits under its form.
      say(`Dem Gerät ist der Grafikspeicher ausgegangen. Nach dem Neuladen ${to?.pose || to?.tv ? "geht es an derselben Stelle weiter" : "beginnt die Karte von vorn"}.${post?.begun ? " Schicken Sie Ihre angefangene Nachricht vorher ab, sonst geht sie verloren." : ""}`, { retry: true, first: leave });
    } else say();
  },
});
// A phone that lies there with the map open should last. Whoever asked for less motion has a map that only draws when something happens.
if (fingers) saving({
  busy: () => !city || (busy() && !skies?.seated) || stroll?.on || $("go").disabled || !$("msg").hidden || (calm && !me),
  // They watch or listen, or carry the phone along.
  goes: () => city.gaze().follows || active?.sound?.(city)?.on,
  pace(fps) { city?.pace(fps); halted(!fps); },
});
/** Part of the map has loaded, so its theme can be chosen. */
const arrived = (layer) => { for (const t of THEMES) if (t.layer === layer) { ready.add(t.id); t.start?.(city, () => { sheet.fresh(t.id); sheet.fresh("card"); listens(); if (t.sound) showChips(); }, () => relook(t)); } if (layer === "buses" || layer === "rails") sheet.fresh(mit.id); sheet.fresh("themen"); expected(); };
/** Shows the theme of the link, once it is there and nobody frames a photo or watches the TV mode. The view stays where it is if people have gone elsewhere meanwhile. */
const expected = () => { if (!awaited || !ready.has(awaited.theme.id) || busy()) return; const { theme, from } = awaited; awaited = null; showTheme(theme, from !== heading()); };
/** The parts of the city that have a name of their own on a view from far away. */
const TEILE = [{ name: "Oelde", at: [51.82607, 8.1455], main: true }, { name: "Stromberg", at: [51.80321, 8.1957] }, { name: "Lette", at: [51.88318, 8.15931] }, { name: "Sünninghausen", at: [51.76925, 8.15125] }];
if (!canDraw()) say("Dieser Browser kann die 3D-Karte nicht zeigen. Meist hilft ein aktueller Browser. Am Computer muss darin die Hardwarebeschleunigung eingeschaltet sein.");
else {
  loading();
  const first = linked(was?.hash);
  mountCity("#city", {
    place: PLACE, base: "places", closest: NEAR, gentle: true, skylight: !was, sharpest: was ? SPARING : undefined, label: "3D-Karte von Oelde. Pfeiltasten verschieben, mit Umschalt drehen und neigen, Plus und Minus zoomen. Die Eingabetaste öffnet, was in der Mitte liegt.",
    groundAction: (x, z) => atStation(x, z) ? openStation : null,
    prepareTransit, preloaded: true, ownCredit: true, busNote: transitNote, busClose: "Schließen", busRide: calm ? undefined : { name: "Mitfahren", press: (trip) => { const bus = busNow(city, trip); if (bus) void visitIn(mit, bus); } }, camera: first?.pose, onPick: picked, onStreet, onStop, onTap, stopsWithLines: true, time: daytime.sun, ...hears, onShaft: (ride) => active?.moved?.(ride), onFind: (find) => { touch.held = true; active?.grab?.(find); }, onError: failed,
    onBuses: () => { updateTransit(city); arrived("buses"); }, onLayer: layer => { if (layer === "rails") updateTransit(city); arrived(layer); },
    onReady: (view) => {
      city = window.oelde = view;
      startTransit(city, () => { sheet.fresh("bus"); sheet.fresh(mit.id); });
      if (was?.frozen) freeze(true); else city.pause(frozen);
      for (const part of [$("city"), ...COVERS]) covering.observe(part);
      say();
      arrived("city");
      city.names(TEILE);
      daytime.mount(city, shine);
      weather.mount(city, sunlight);
      if (Number.isFinite(was?.minutes)) daytime.choose(was.minutes);
      // A theme from a link brings the day along.
      if (was && !first?.tv) toast("Die Karte hat neu gestartet, weil der Grafikspeicher voll war. Sie zeichnet jetzt etwas weniger fein."); else if (daytime.word === "Nacht" && !first?.theme && !first?.tv) toast(`In Oelde ist es gerade dunkel. „${$("look").getClientRects().length ? "Ansicht" : "Nacht"}“ schaltet das Licht um.`);
      $("poster").classList.add("gone");
      for (const b of [$("go"), $("q")]) b.disabled = false;
      // The board of the station would hide the map, and why it started again.
      if (first?.i >= 0) { const pose = city.settled(first.pose); bound = { turn: flight, pose }; city.setCamera(pose); if (was && first.i === STATION) mark(first.i); else introduce(first.i); }
      else if (first?.tv) void watch(true);
      else { if (!first) mark(0); if (first?.theme) openTheme(first.theme, Boolean(first.pose)); hint(mouse ? "Ziehen verschiebt die Karte, das Mausrad zoomt" : "Ein Finger verschiebt, zwei drehen und zoomen, Doppeltipp holt näher heran"); }
      if (was?.walk) void setOut(was.walk, was.walk.way);
      import("oelde:namen").then(({ default: all }) => { names = all; }, () => {});
    },
  });
}
