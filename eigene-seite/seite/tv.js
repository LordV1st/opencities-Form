// The TV mode: the map flies through Oelde by itself, stops where there is something to see and switches themes on. It is made
// for a screen in the town hall or at a fair, and for whoever would rather watch. The page loads it when someone asks for it.
// What it shows, and in which order, is in programm.js.
import { $, badge, focusOn, loadAgain, make, refill, upright } from "./bau.js";
import { buttons } from "./blatt.js";
import { facingOf, wayTo } from "./blick.js";
import { board, ridesOf } from "./fahrten.js";
import { momentOf } from "./licht.js";
import { DAY, flightOf, lightOf, PROGRAM, pullsOf, viewsOf } from "./programm.js";

/** How long the buttons stay after the last touch, key or move of the mouse, in milliseconds. */
const AWAKE = 4000;
/** What a theme lays on the map may still be loading when the view arrives. Then the stop waits, but no longer than this, in milliseconds. */
const PATIENT = 8000;
/** A screen that nobody ever touches loads the page anew after so many milliseconds, so that it gets new versions and starts fresh. */
const FRESH = 6 * 3_600_000;

/** What the page gave when the mode was opened, or null while it is off. */
let page = null, /** The place in the program. */ at = 0, stop = PROGRAM[0], /** The way that the view is on, and how many milliseconds it takes. */ way = null, long = 0, /** How much of it is over. */ spent = 0, /** Whether the view is still on its way to the stop. */ flies = false;
let /** Whether what the stop shows is on the map. */ laid = true, /** The steps of the theme's slider that the stop goes through, the one that is on, and the one that it stood at before. */ pulls = [], pulled = 0, before = 0, /** The time of the light. */ light = -1, /** What the view rides along with at this stop: how it is called, and the map's side of it. */ trip = null;
let paused = false, /** Whether someone went on while everything stood still. Then the view goes there and stands still again. */ moves = false, last = 0, idle = 0, /** Where the keyboard was. */ came = null, /** Whether the city was held still before. */ held = false, /** What keeps the screen from going dark. */ lock = null;

const themeOf = () => page.themes.find((t) => t.id === stop.theme), panel = () => themeOf().panel(page.city, { refresh: tell, next() {}, visit() {}, look() {}, sky() {}, pour() {} });

/** Says what there is to see. */
function tell() {
  if (!page || flies) return;
  const theme = stop.theme ? themeOf() : null, { slider, swatches = [], text } = theme ? panel() : {}, credit = theme?.onPhoto?.().credit, colors = make("ul");
  for (const { color, name } of swatches) { const li = make("li", name), dot = make("i"); dot.style.background = color; li.prepend(dot); colors.append(li); }
  const kind = make("p", "", { className: "kind" });
  // With a slider, the large words are the step that it stands at, and the name of the theme stands above them.
  if (theme) kind.append(badge(theme), !slider && theme.name === stop.name ? "Thema" : theme.name);
  $("tells").replaceChildren(...(theme ? [kind] : []), make("h2", trip ? trip.name : slider ? theme.now() : stop.name), make("p", trip ? trip.foot ?? trip.line : stop.line ?? text), ...(swatches.length ? [colors] : []), ...(credit ? [make("small", credit)] : []));
  $("tv").classList.add("tells");
}
/** Brings the light of the stop. With each new sun the map draws all shadows again, so it goes in steps. */
const shine = (share) => {
  const minutes = lightOf(stop, share);
  if (minutes === light) return;
  light = minutes;
  page.sky({ when: momentOf(minutes, Date.UTC(new Date().getUTCFullYear(), DAY.month, DAY.day, 12)), air: null, name: "TV-Modus", icon: "i-tv", stays: true, taken() {} });
};
/** Sets the view on its way to another one, for so many milliseconds. If nobody says how many, it flies there. */
const set = (from, to, ms) => { way = wayTo(from, to); long = ms ?? (page.still ? 0 : flightOf(way.far)); spent = 0; };
const here = () => { const { cam, lift } = page.city.gaze(); return { ...cam, facing: facingOf(cam), lift }; };
/** Takes the words of the stop away. Some themes keep the last step of their slider for whoever opens them next, so it goes back. */
const leave = () => { $("tv").classList.remove("tells"); flies = true; if (pulls.length) pull(before); pulls = []; const its = trip; trip = null; its?.map.leave(); };
/** Gets into the first train, bus or car that leaves. The view flies after it, as it may be under way by then. If there is none, the stop shows its own view. */
const getIn = async () => {
  const mine = stop, to = ridesOf(page.city).find(({ kind }) => kind === stop.ride), map = to && (await board(page.city, to, () => { if (trip?.map === map) { trip = null; go(at + 1); } }));
  if (!map) return;
  if (!page || stop !== mine || !flies) return map.leave();
  trip = { ...to, map };
  // The words stand at the lower left, where the end of a train would be. So it drives higher up, and the view may look at it from its other side.
  set(here(), () => { const pose = map.pose(); return page.city.settled({ ...pose, facing: pose.facing + (stop.turn ?? 0), lift: pose.lift - pose.distance * 0.15 }); });
};
/** Goes to a stop of the program, or to the next one in this direction that the map can show. */
const go = (to, step = 1) => {
  const many = PROGRAM.length;
  for (let n = 0; n < many; n++, to += step) if (page.fits(PROGRAM[(to + many) % many])) break;
  if (to >= many) renew();
  leave();
  at = (to + many) % many; stop = PROGRAM[at];
  light = -1;
  shine(0);
  laid = !stop.theme;
  const mine = stop;
  page.wear(stop.theme ? themeOf() : null)?.then(() => { if (stop === mine) laid = true; });
  set(here(), page.city.settled(viewsOf(stop, upright())[0]));
  if (stop.ride) void getIn();
};
/** Pulls the theme's slider to a step. */
const pull = (to) => { if (to === pulled) return; pulled = to; panel().slider.change(to); };
/** The view has arrived. */
const land = () => {
  flies = moves = false;
  const [first, then] = viewsOf(stop, upright()), { slider } = stop.pull ? panel() : {};
  if (slider) { pulls = pullsOf(stop.pull, slider.steps); pulled = before = slider.at; }
  set(page.city.settled(first), page.city.settled(then), stop.long * 1000);
  if (trip && !trip.map.ride()) trip = null;
  tell();
};
/** Goes on by so many milliseconds. */
const drive = (ms) => {
  spent += ms;
  // Whoever asked for less motion gets one view after the other, without the ways between them, and each stands still.
  const share = long ? Math.min(1, spent / long) : 1;
  if (flies || !(page.still || trip)) page.city.setCamera(way.at(share));
  if (flies) { if (share === 1 && (laid || spent > long + PATIENT)) land(); return; }
  shine(share);
  if (pulls.length) pull(pulls[Math.min(pulls.length - 1, Math.floor(share * pulls.length))]);
  if (trip && share > stop.front && !trip.map.front) trip.map.ride(true);
  if (share === 1) go(at + 1);
};
const frame = (now) => {
  if (!page) return;
  requestAnimationFrame(frame);
  // Nobody misses a stop while they look at another tab, or because the map had to load.
  const ms = Math.min(100, now - last);
  last = now;
  if (!paused || moves) drive(ms);
};
/** Someone wants to see the next stop, or the one before. */
const skip = (step) => { moves = paused; go(at + step, step); };
/** After hours without anybody, the page starts anew between two rounds. Only a screen that opened with the TV mode does, and only while the page can be reached. */
const renew = () => { if (page.alone && performance.now() > FRESH && !document.fullscreenElement) void loadAgain(); };

const stayOn = () => { if (page && !document.hidden) navigator.wakeLock?.request("screen").then((got) => { if (page) lock = got; else void got.release(); }, () => {}); };
document.addEventListener("visibilitychange", stayOn);
const full = () => Boolean(document.fullscreenElement);
/** The buttons. They hide by themselves, and any touch, key or move of the mouse brings them back. */
const show = () => refill($("remote"), () => $("remote").replaceChildren(...buttons([
  { label: "Vorheriger Halt", icon: "i-back", press: () => skip(-1) },
  { label: paused ? "Weiter" : "Anhalten", icon: paused ? "i-play" : "i-pause", press: hold },
  { label: "Nächster Halt", icon: "i-next", press: () => skip(1) },
  ...(document.fullscreenEnabled ? [{ label: full() ? "Vollbild beenden" : "Vollbild", icon: "i-full", press: () => (full() ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}) }] : []),
  { name: "Beenden", label: "TV-Modus beenden", icon: "i-close", press: end },
]).children));
const stir = () => { $("tv").classList.add("awake"); clearTimeout(idle); if (!paused) idle = setTimeout(() => $("tv").classList.remove("awake"), AWAKE); };
/** Holds everything still, the city too, or goes on. */
const hold = () => { paused = !paused; moves = false; if (!page.still) page.hold(paused); show(); stir(); };
$("tv").addEventListener("pointermove", stir);
$("tv").addEventListener("pointerdown", stir);
document.addEventListener("fullscreenchange", () => { if (page) show(); });
addEventListener("keydown", (e) => {
  if (!page || e.metaKey || e.ctrlKey || e.altKey) return;
  stir();
  const press = { Escape: end, ArrowRight: () => skip(1), ArrowLeft: () => skip(-1), " ": e.target.closest("button, a") ? null : hold }[e.key];
  if (press) { e.preventDefault(); e.stopPropagation(); press(); }
}, true);

const end = () => {
  if (!page) return;
  // On the way between two stops the view is high up. It flies on to the next one, so that people stand in front of something.
  const { city, hold: still, done, rest } = page, there = flies ? viewsOf(stop, upright())[0] : null;
  if (page.held !== held) still(held);
  leave();
  page.wear(null); page.sky(null);
  city.framing(false);
  page = null; paused = moves = false;
  clearTimeout(idle);
  void lock?.release(); lock = null;
  if (full()) document.exitFullscreen().catch(() => {});
  $("tv").hidden = true;
  $("tv").classList.remove("awake");
  document.body.classList.remove("watches");
  done(there);
  focusOn([came, ...rest()]);
};

export const tv = {
  get on() { return Boolean(page); },
  /** Opens the TV mode. `themes` are all of the page, `fits` says whether the map can show a stop yet, `wear` lays a theme on it and `sky` a light, `held` and `hold` tell and change whether the city stands still, `still` that it does so anyway, `alone` that nobody may be there to press a button, `done` hears when the mode ends, and where the view was going to if it was on its way, and `rest` says where the keyboard goes then if it can't go back to where it was. */
  start(given) {
    page = given;
    held = page.held;
    if (held) page.hold(false);
    came = document.activeElement;
    page.city.framing(true);
    document.body.classList.add("watches");
    $("tv").hidden = false;
    $("host").textContent = location.host;
    show(); stir(); stayOn();
    $("remote").children[1].focus({ preventScroll: true });
    go(0);
    last = performance.now();
    requestAnimationFrame(frame);
  },
  /** For a page that shows something else now. The view stays where it is. */
  stop() { flies = false; end(); },
};
