// The photo mode: a frame over the map, its shape, the light, and a picture that is much sharper than the screen. The page loads
// it with the first photo. The picture is made in the browser and stays on the device. Nothing is sent, so keep it that way: the
// privacy page says so.
import { $, focusOn, make, mouse, refill } from "./bau.js";
import { fileOf, frameOf, SHAPES, sign, wordsOf } from "./bild.js";
import { buttons, sheet, wide } from "./blatt.js";
import { weather } from "./wetterknopf.js";

/** How many pixels a photo gets on a device that has no room for the usual size. */
const SMALLER = 2_400_000;
/** What the page gave when the mode was opened, or null while it is off. */
let page = null, shape = SHAPES[0], part = null, /** Where the keyboard was. */ came = null, /** Whether the city was held still before. */ held = false, /** Whether the person who walks is left out. */ alone = false, busy = false, /** The words on the frame, and what looks whether they still hold. */ said = "", watch = 0;

/** What stands on the picture: where the map comes from, and what lies on it right now. */
const words = () => { const { theme } = page; return wordsOf({ host: location.host, ...(theme && !theme.list ? theme.onPhoto?.() ?? { theme: theme.now?.() ?? theme.name } : {}) }); };
/** The same words on the frame. */
const paper = $("frame").firstElementChild, spoken = () => JSON.stringify(words());
const place = () => {
  if (!page) return;
  const { width, height } = $("city").getBoundingClientRect(), dense = Math.min(devicePixelRatio, 2);
  part = frameOf(shape, Math.round(width), Math.round(height));
  Object.assign($("frame").style, { left: `${part.x}px`, top: `${part.y}px`, width: `${part.width}px`, height: `${part.height}px` });
  Object.assign(paper, { width: part.width * dense, height: part.height * dense });
  said = spoken();
  sign(paper.getContext("2d"), paper.width, paper.height, words());
};
const shapes = () => refill($("shapes"), () => $("shapes").replaceChildren(...buttons(SHAPES.map((one) => ({ name: one.name, pressed: one === shape, press: () => { shape = one; shapes(); place(); } }))).children));
/** The light, and what else belongs in the picture. */
const LIGHT = {
  id: "foto", shows: ["weather", "mehr"], title: "Foto einstellen", gone: () => $("adjust").setAttribute("aria-expanded", false),
  body: () => {
    const more = [
      ...(page.still ? [] : [{ name: "Bewegung anhalten", pressed: page.held, press: () => page.hold(!page.held) }]),
      ...(page.me ? [{ name: "Ohne Figur", pressed: alone, press: () => { alone = !alone; page.me.eyes(alone); sheet.fresh("foto"); } }] : []),
    ];
    return [...weather.light(), ...(more.length ? [buttons(more)] : [])];
  },
};
const adjust = () => { sheet.open(LIGHT); $("adjust").setAttribute("aria-expanded", true); };
/** On a computer the light stands beside the map all the time, and on a phone only when someone asks for it. */
const arrange = () => (wide.matches ? adjust() : sheet.close());

const develop = async (pixels) => {
  const print = await page.city.photo(part, pixels);
  sign(print.getContext("2d"), print.width, print.height, words());
  const file = await new Promise((done) => print.toBlob(done, "image/jpeg", 0.92));
  // A phone keeps the room for a canvas until it is empty.
  print.width = print.height = 0;
  if (!file) throw new Error("The browser made no file of the photo.");
  return new File([file], fileOf(Date.now()), { type: file.type });
};
const shoot = async () => {
  if (busy) return;
  busy = true;
  $("shoot").setAttribute("aria-busy", true);
  try {
    // First the button shows that it was pressed, because nothing else moves while the photo is drawn.
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    if (page) show(await develop().catch((error) => { console.warn(error); return develop(SMALLER); }));
  } catch (error) { console.error(error); page?.toast("Das Foto hat nicht geklappt. Bitte noch einmal versuchen."); }
  busy = false;
  $("shoot").setAttribute("aria-busy", false);
};
/** Shows the finished picture, and what people can do with it. */
const show = (file) => {
  if (!page) return;
  const link = URL.createObjectURL(file), { city } = page;
  $("print").src = link;
  $("told").textContent = "Das Foto bleibt auf diesem Gerät. Bitte die Quellenangabe auf dem Bild lassen.";
  const load = { name: "Herunterladen", press: () => make("a", "", { href: link, download: file.name }).click() };
  // On an iPhone, "Teilen" is also the way to the other photos.
  const send = navigator.canShare?.({ files: [file] }) ? [{ name: mouse ? "Teilen" : "Teilen oder sichern", icon: "i-share", press: () => navigator.share({ files: [file] }).catch((error) => { if (error.name !== "AbortError") $("told").textContent = "Das Teilen hat nicht geklappt. „Herunterladen“ sichert das Foto auf diesem Gerät."; }) }] : [];
  $("does").replaceChildren(...buttons([...(mouse ? [load, ...send] : [...send, load]), { name: "Noch ein Foto", press: () => $("shot").close() }]).children);
  $("does").firstElementChild.className = "main";
  // Behind the picture nobody needs the map to go on.
  city.rest(true);
  $("shot").addEventListener("close", () => {
    city.rest(false);
    $("print").removeAttribute("src"); $("does").replaceChildren();
    // A download may still be reading it.
    setTimeout(() => URL.revokeObjectURL(link), 60_000);
  }, { once: true });
  $("shot").showModal();
};

const stop = () => {
  if (!page) return;
  const { city, me, hold, done, rest } = page;
  $("shot").close();
  if (alone !== page.reads) me.eyes(page.reads);
  if (page.held !== held) hold(held);
  city.framing(false);
  clearInterval(watch);
  page = null;
  paper.width = paper.height = 0;
  $("photo").hidden = $("frame").hidden = true;
  document.body.classList.remove("shoots");
  sheet.close();
  done();
  focusOn([came, ...rest()]);
};
$("ready").onclick = stop;
$("shoot").onclick = shoot;
$("adjust").onclick = () => (sheet.page === LIGHT ? sheet.close() : adjust());
$("shot").onclick = (e) => { if (e.target === $("shot")) $("shot").close(); };
new ResizeObserver(place).observe($("city"));
wide.addEventListener("change", () => { if (page) arrange(); });
// Escape first closes the light on a phone, then the photo mode, and only after that what lies below it.
addEventListener("keydown", (e) => {
  if (!page || e.key !== "Escape") return;
  e.stopPropagation();
  if ($("shot").open) return;
  if (!wide.matches && sheet.page) sheet.close(); else stop();
}, true);

export const fotos = {
  get on() { return Boolean(page); },
  /** Opens the photo mode. `me` is the person who walks, `alone` whether they see through their own eyes already, `reads` whether they should afterwards, `theme` what lies on the map, `held` and `hold` tell and change whether the city stands still, `still` that it does so anyway, `done` hears when the mode ends, and `rest` says where the keyboard goes then if it can't go back to where it was. */
  start(given) {
    const { city, hint } = page = given;
    held = page.held; alone = page.alone;
    came = document.activeElement;
    city.framing(true);
    document.body.classList.add("shoots");
    $("photo").hidden = $("frame").hidden = false;
    arrange(); shapes(); place();
    // An old map may still be loading, and the evening of a cloudburst goes on.
    watch = setInterval(() => { if (spoken() !== said) place(); }, 500);
    hint(page.me ? "Zum Umsehen ziehen, dann auslösen" : "Karte zurechtrücken, Format und Licht wählen, dann auslösen", 7000);
    $("shoot").focus({ preventScroll: true });
  },
  stop,
};
