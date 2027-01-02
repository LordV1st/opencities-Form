// The one sheet of the page. On a phone it comes up over the map, on a computer it is the list beside it. Whatever there
// is to read opens here, so there is never more than one card, and it is always in the same spot.
//
// A page of the sheet is { id, tab, title, theme, card, low, gone, body }: `tab` is the button of the menu it belongs to, `theme`
// gives it a colored sign, `card` marks what belongs to something on the map, `gone` lets go of that once people close the
// card, and `body` makes its content anew each time. `low` is for what people read together with the map: on a phone it
// opens only as high as its first lines, and `tall` is true once someone pulled it up. A list to choose from is `full`: it
// takes all the room below the search. `shows` names other pages whose news
// belong on it too.
import { $, badge, calm, focusOn, icon, link, make, number, refill, signed } from "./bau.js";
import { age, clock } from "./laden.js";
import { EASING, heightFor, REACH, restOf, ROLLS, SLOPS, speedOf, stepAt, timeFor } from "./ziehen.js";

/** The same widths as in karte.css. */
export const wide = matchMedia("(min-width:900px),(orientation:landscape) and (max-height:520px) and (min-width:560px)");
/** The same limits as in karte.css: in a window this large, the menu can fold. */
const large = matchMedia("(min-width:900px) and (min-height:521px)");
/** Whether the sheet has a place of its own beside the map. It loses that while the menu is folded, and what opens then lies over the map. The photo mode needs all of the menu, and brings it back for that long. */
export const beside = () => wide.matches && !(large.matches && document.body.matches("[data-menu]:not(.shoots)"));
/** Whether what there is to read covers the menu, as in a window that someone zoomed in to 400 %. karte.css has the same limits. */
const tight = matchMedia("(max-width:559px) and (max-height:420px)");
/** The open page is the last one, and the way back leads through the others. On a phone they may wait out of sight. */
let stack = [], out = false, home = null, /** Whether it was beside the map until now. */ stood = false, /** The page that is on the screen. */ drawn = null, tell = () => {}, /** Where people came from who opened the sheet with the keyboard, and where they go if that is gone. */ came = null, rest = () => [], /** Where the buttons of its top row were until a moment ago. */ was = null;

/** On a phone the sheet grows upward when its live data arrives, and its top row goes along. Whoever was just about to tap the × or the way back, within this many milliseconds, still means that. */
const LATE = 700;
/** So many milliseconds a phone has for the click after a tap, until the page presses the button by itself. */
const OWED = 350;
/** What scrolls sideways on a page. */
const ASIDE = "#finds, .curve>div";

/** On a phone: the glide of the sheet to the height `to`, the finger that is on it, and whether the click that comes next isn't one, because the finger has moved the sheet. Once the finger has `stops`, the sheet follows it. */
let glides = null, finger = null, dragged = false, /** Until a tap counts even without its click. */ owed = 0;
/** What holds the sheet at a height, whatever its page needs. */
const held = (high) => ({ height: `${high}px`, maxHeight: "none", alignSelf: "end" });
/** Leaves the height of the sheet to its page again. */
const loosen = () => { glides?.motion.cancel(); glides = null; for (const name in held(0)) $("sheet").style[name] = ""; };
/** Lets the sheet glide from a height to the one that its page needs, or `away`. */
const glide = (from, speed, away = false) => {
  loosen();
  const to = away ? 0 : $("sheet").offsetHeight;
  if (from === to || calm()) return;
  const motion = $("sheet").animate([held(from), held(to)], { duration: timeFor(to - from, speed), easing: EASING, fill: "forwards" });
  motion.onfinish = () => { loosen(); if (away) draw(); };
  glides = { motion, to };
};
/** Shows all of a page or only its first lines, and the arrow that changes that. */
const shape = (page) => {
  const low = Boolean(page?.low) && !wide.matches;
  $("sheet").classList.toggle("low", low && !page.tall);
  $("pull").hidden = !low;
  $("pull").setAttribute("aria-expanded", Boolean(page?.tall));
};
/** Changes how much of a page shows, and glides there from the height that the sheet has. The page itself stays as it is. */
const settle = (page, now, speed) => {
  const from = $("sheet").offsetHeight, read = $("page").scrollTop;
  Object.assign(page, now); shape(page); was = null; glide(from, speed);
  if (page.tall) return;
  // The first lines take the place of what people read further down.
  $("page").scrollTop = page.scroll = 0;
  if (read && !calm()) $("page").animate({ opacity: [0, 1] }, 250);
};

/** Puts the new parts in place of the old, around those that stay and never leave the page. `stays` holds pairs of an old part and the new one that it stands in for, in the order of the page. */
const around = (old, fresh, stays) => {
  for (const part of [...old.childNodes]) if (!stays.some(([kept]) => kept === part)) part.remove();
  let next = old.firstChild;
  for (const part of [...fresh.childNodes]) { const kept = stays.find(([, it]) => it === part)?.[0]; if (kept) next = kept.nextSibling; else old.insertBefore(part, next); }
};
/** Puts new content in place of the old, if it is different. A slider and a list to choose from stay the same ones, so that they aren't lost under the finger that pulls them, and don't close while people choose. What they call when someone changes them stays the first one too, so it has to look up what holds by then. */
export const put = (el, ...parts) => {
  const next = el.cloneNode();
  next.append(...parts);
  if (next.innerHTML === el.innerHTML) return;
  refill(el, () => {
    const stays = [".slider", ".picks"].flatMap((kind) => {
      const [kept, fresh] = [el, next].map((box) => box.querySelector(`:scope > ${kind}`)), [now, then] = [kept, fresh].map((box) => box?.querySelector("input, select"));
      // `max` tells sliders apart, and `length` lists.
      if (!now || !then || now.max !== then.max || now.length !== then.length) return [];
      if (now.value !== then.value) now.value = then.value;
      for (const { name, value } of then.attributes) if (name !== "style" && now.getAttribute(name) !== value) now.setAttribute(name, value);
      // The page's own rules in _headers block a style that comes as an attribute, and the slider would lose its colors.
      if (now.style.cssText !== then.style.cssText) now.style.cssText = then.style.cssText;
      around(now.parentNode, then.parentNode, [[now, then]]);
      return [[kept, fresh]];
    });
    around(el, next, stays);
  }, $("title"));
};
/** Whoever was in the sheet with the keyboard goes back to where they came from. It waits a moment, because another card often takes the place of the one that went. */
const goBack = () => {
  const at = document.activeElement;
  if ($("sheet").hidden && (at === document.body || $("sheet").contains(at))) focusOn([came, ...rest()]);
};
const draw = (focus) => {
  // Beside the map something always shows.
  if (beside() && !stack.length) stack = [home];
  const page = stack.at(-1), seen = Boolean(page) && (out || beside()), at = document.activeElement, inside = $("sheet").contains(at);
  // A finger has put the sheet away. It counts as closed, and only its picture still glides out. Then this comes again.
  if (!seen && glides?.to === 0) return tell(null);
  // Another page has a height of its own. New data on the same one leaves the finger and the glide alone.
  if (!seen || page !== drawn || wide.matches || glides?.to === 0) { finger = null; loosen(); }
  if (seen && !inside && (focus || $("sheet").hidden)) came = at === document.body ? null : at;
  $("sheet").hidden = !seen;
  $("sheet").classList.toggle("card", Boolean(page?.card));
  $("sheet").classList.toggle("roomy", Boolean(page?.roomy));
  $("sheet").classList.toggle("full", Boolean(page?.full));
  shape(page);
  if (page) {
    const before = stack.at(-2);
    // On a phone the menu stands right below, so its own pages need no way back, and the title keeps the row for itself.
    $("back").hidden = !before || (before.full && !wide.matches && !tight.matches);
    $("back").querySelector("span").textContent = before?.title ?? "";
    $("back").setAttribute("aria-label", `Zurück: ${before?.title ?? ""}`);
    // Beside the map the first list always stays, so there is nothing to close.
    $("close").hidden = beside() && stack.length === 1;
    // What stays the same is left alone, so that nobody hears it twice or loses their place in it, and what they unfolded stays open.
    const same = drawn === page, like = drawn?.id === page.id, open = same && $("page").querySelector("details")?.open, row = like ? ["back", "close"].map((id) => [$(id), $(id).getBoundingClientRect()]).filter(([, r]) => r.width) : [];
    // Whoever was in the sheet, or nowhere, goes on from the title of another page. On a phone, a card in place of a card leaves them on its buttons, such as the one to the next.
    const moves = seen && (focus || (!like && (inside || (page.card && at === document.body))));
    // Screen readers say the title when people get to it, so it isn't news as well.
    $("title").setAttribute("aria-live", moves ? "off" : "polite");
    drawn = page;
    put($("title"), ...(page.theme ? [badge({ ...page.theme, ...(page.sign && { icon: page.sign }) })] : []), page.title);
    const parts = page.body();
    if (open) for (const part of parts) if (part.tagName === "DETAILS") part.open = true;
    if (same) put($("page"), ...parts); else refill($("page"), () => $("page").replaceChildren(...parts), $("title"));
    if (row.some(([el, r]) => r.top - el.getBoundingClientRect().top > 8)) was = { row, until: performance.now() + LATE };
    $("page").scrollTop = page.scroll ?? 0;
    if (moves) $("title").focus({ preventScroll: true });
  }
  tell(seen ? stack[0] : null);
  if (inside && !seen) setTimeout(goBack);
};
/** Puts other pages in place of the ones that are open. What belongs to a card that goes away is let go on the map. */
const swap = (pages) => { const old = stack; stack = pages; return () => { for (const page of old) if (!pages.includes(page)) page.gone?.(); }; };
/** The sheet got its place beside the map or lost it. What people opened goes along, but not the first list, which only fills that place. */
const stand = () => {
  const now = beside();
  if (stood && !now) { if (stack.length === 1 && stack[0] === home) stack = []; out = stack.length > 0; }
  stood = now;
  draw();
};
/** Takes the sheet off the map. A card goes, and the other pages wait out of sight. */
const rests = () => { const free = swap(stack.filter((page) => !page.card)); out = stood = false; draw(); free(); };
/** Remembers how far people have read the page on the screen. After `base` the last one may not be on it yet, and keeps its own place. */
const keep = () => { const page = stack.at(-1); if (page && page === drawn && !$("sheet").hidden) page.scroll = $("page").scrollTop; };

export const sheet = {
  /** Sets the page that a computer shows when nothing else is open, who hears when the pages change, and where the keyboard may go when the sheet is put away and the button that opened it is gone. */
  start(page, onChange, onRest) { home = page; tell = onChange; rest = onRest; stand(); },
  get page() { return out || beside() ? stack.at(-1) ?? null : null; },
  /** How much of a phone the sheet takes once it has come to rest. */
  get high() { return glides?.to ?? finger?.from ?? $("sheet").offsetHeight; },
  /** The open pages that people can close one after the other, the one on the screen last. Beside the map the first list always stays, and on a phone it is gone once something covers it. */
  get steps() { return out || beside() ? stack.filter((page, i) => (beside() ? i > 0 : !page.full || i === stack.length - 1)) : []; },
  /** Closes the last of them, as the way back of the browser does. */
  leave() { if (sheet.steps.length > 1 || beside()) sheet.back(); else sheet.close(); },
  /** Opens a page of the menu, or one below it with its way back. */
  open(...pages) { keep(); const free = swap(pages); out = true; draw(true); free(); },
  /** Opens a page on top of the others. A card takes the place of the card before. */
  push(page, focus = false) {
    keep();
    if (stack.at(-1)?.id === page.id || (page.card && stack.at(-1)?.card)) stack.pop();
    stack.push(page);
    out = true;
    draw(focus);
  },
  /** Puts the open pages back to one of the menu, for something that belongs there and not to what was open before. */
  base(page) { if (stack[0] === page) return; const free = swap([page]); free(); },
  back() { if (stack.length < 2) return; const free = swap(stack.slice(0, -1)); draw(true); free(); },
  close() { const free = swap([]); out = false; draw(); free(); },
  /** Puts it away only where it lies over the map, so that nothing hides what comes there. Its pages come back with a menu that is folded. */
  clear() { if (beside()) return; if (wide.matches) { keep(); rests(); } else sheet.close(); },
  /** Something on the map is no longer chosen, so its card goes. On a phone the map is free again, and the page below waits. */
  drop() {
    if (!stack.some((p) => p.card)) return;
    keep();
    // Below another page, such as the weather, the card only leaves the way back.
    if (stack.at(-1).card) out = false;
    stack = stack.filter((p) => !p.card);
    draw();
  },
  /** Takes a page out, wherever it is. */
  remove(id) { if (!stack.some((p) => p.id === id)) return; stack = stack.filter((p) => p.id !== id); if (!stack.length) out = false; draw(); },
  /** The menu folds or opens again, once the page has `changed` for that. Folded, the map is free, and the menu brings its pages back. */
  fold(change) {
    keep(); change();
    if (beside()) stand(); else rests();
  },
  /** On a phone: leaves only the first lines of the open page, so that the map has room for what it is about. People pull it up again. */
  lower() { const { page } = sheet; if (!page || wide.matches) return; settle(page, { low: true, tall: false }); if ($("page").contains(document.activeElement)) $("title").focus({ preventScroll: true }); },
  /** Fills the page anew if it is open, and a page that shows the same things. `top` brings its first line back, for a page that says something else now. */
  fresh(id, { top = false } = {}) { const page = stack.at(-1); if (page && (page.id === id || page.shows?.includes(id))) { keep(); if (top) page.scroll = 0; if (sheet.page) draw(); } },
};

$("back").onclick = () => sheet.back();
$("close").onclick = () => sheet.close();
/** On a phone: pulls the sheet up to read all of it, or down again to its first lines, because nobody can scroll in the low one. A finger may let go of it with some speed. */
const pull = (tall, speed) => { const { page } = sheet; if (!page?.low || wide.matches || Boolean(page.tall) === tall) return false; settle(page, { tall }, speed); return true; };
$("pull").onclick = () => pull(!sheet.page?.tall);
$("sheet").addEventListener("click", (e) => {
  if (e.detail) clearTimeout(owed);
  if (dragged && e.detail) { e.stopPropagation(); e.preventDefault(); return; }
  const meant = was && e.timeStamp < was.until && was.row.find(([, r]) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)?.[0];
  if (!meant) return;
  was = null; e.stopPropagation(); e.preventDefault(); meant.click();
}, true);
$("sheet").addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (stack.length > 1) sheet.back(); else sheet.close(); });
tight.addEventListener("change", () => draw());
for (const limit of [wide, large]) limit.addEventListener("change", stand);
// The sheet follows a finger from any spot on it, and from just above it. Only a page that people read scrolls instead, until they are back at its start. Then the sheet glides to the next stop: all of it, its first lines, or away.
/** The heights at which a page can rest that is `now` so high, and 0 for away. */
const stopsOf = (page, now) => {
  if (!page.low) return [0, now];
  $("sheet").classList.toggle("low"); const other = $("sheet").offsetHeight; $("sheet").classList.toggle("low");
  const [low, tall] = page.tall ? [other, now] : [now, other];
  // A short page has nothing more to show.
  return tall > low + 8 ? [0, low, tall] : [0, now];
};
const follow = (e) => {
  if (e.pointerId !== finger?.id) return;
  const { x, slop, spots } = finger, { y } = spots[0], down = e.clientY - y, aside = Math.abs(e.clientX - x);
  spots.push({ y: e.clientY, at: e.timeStamp });
  if (finger.reads) return;
  if (!finger.stops) {
    if (Math.max(aside, Math.abs(down)) < slop) return;
    // A thumb often starts sideways, so its way counts anew from here. On the map that is a pull of its own.
    if (aside > Math.abs(down)) { if (finger.map) finger = null; else Object.assign(finger, { x: e.clientX, spots: [spots.at(-1)], on: null }); return; }
    if (finger.map) { const mine = finger; finger = null; mine.map.dispatchEvent(new PointerEvent("pointercancel", { pointerId: e.pointerId, bubbles: true })); finger = mine; }
    const high = $("sheet").offsetHeight, read = finger.inside ? $("page").scrollTop : 0;
    loosen();
    const from = $("sheet").offsetHeight;
    Object.assign(finger, { from, read, stops: stopsOf(sheet.page, from), base: high + read + y + Math.sign(down) * slop });
    // The map gets nothing of it, even if a mouse leaves the sheet.
    $("sheet").setPointerCapture(e.pointerId);
  }
  const asked = finger.base - e.clientY, top = finger.stops.at(-1);
  finger.high = heightFor(finger.inside ? Math.min(asked, top) : asked, top);
  // The way of the sheet goes on in its page, so whoever turns around there reads on.
  if (finger.inside && (finger.read || asked > top)) $("page").scrollTop = finger.read = Math.max(0, asked - top);
  Object.assign($("sheet").style, held(finger.high));
};
/** A finger lets go. To do so is never what starts a pull. If the phone takes it away, the sheet goes back to where it was. */
const release = (e) => {
  if (e.pointerId !== finger?.id) return;
  if (finger.stops && e.type === "pointerup") follow(e);
  const { stops, from, high, spots, inside, reads, read, on } = finger;
  finger = null;
  if (!stops) {
    // Safari may keep the click of a finger that slipped back, once `hold` has told it not to scroll. A long press has none.
    const button = inside && !reads && e.type === "pointerup" && e.timeStamp - spots[0].at < 500 && on?.closest("button, a, summary");
    if (button) owed = setTimeout(() => { dragged = true; button.click(); }, OWED);
    return;
  }
  dragged = true;
  const speed = speedOf(spots, e.timeStamp), to = e.type === "pointerup" ? restOf({ stops, from, high, speed }) : from;
  if (read && speed > 0 && !calm()) $("page").scrollBy({ top: speed * ROLLS, behavior: "smooth" });
  if (!to) { glide(high, speed, true); sheet.close(); } else if (to === from || !pull(to > from, speed)) glide(high, speed);
};
/** Whether a finger that comes down may pull the sheet. The first one there keeps it, while another may rest on the map, as that of the hand that holds the phone. */
const may = (e) => { if (finger && !e.isPrimary) return false; dragged = false; clearTimeout(owed); return !e.button && !wide.matches && Boolean(sheet.page); };
/** It has come down, maybe `inside` a page that scrolls. There it `reads` until it is clear that it means the sheet, except on a slider, where the browser does nothing, see `grab`. */
const take = (e, slop, inside = false) => { finger = { id: e.pointerId, on: e.target, x: e.clientX, slop, inside, reads: inside && !e.target.closest("input"), spots: [{ y: e.clientY, at: e.timeStamp }] }; };
$("sheet").addEventListener("pointerdown", (e) => {
  if (!may(e)) return;
  // Where the sheet covers the whole page, people scroll in the low one too.
  const top = $("top").contains(e.target), inside = !top && (tight.matches || !$("sheet").classList.contains("low"));
  // A mouse pulls a slider, opens a list to choose from and marks words by itself.
  if (e.pointerType === "mouse" && (inside || e.target.closest("input, select"))) return;
  take(e, (top && !e.target.closest("button")) || e.target.closest("input") ? SLOPS.top : SLOPS.page, inside);
});
// Just above the sheet a finger may mean the map as well, so that keeps it until the sheet follows. Two fingers there always mean the map.
$("city").addEventListener("pointerdown", (e) => {
  if (finger?.map && !finger.stops) finger = null;
  if (e.pointerType === "mouse" || !e.isPrimary || e.target.tagName !== "CANVAS" || !may(e)) return;
  const { left, right, top } = $("sheet").getBoundingClientRect();
  if (e.clientY < top - REACH || e.clientX < left || e.clientX > right) return;
  take(e, SLOPS.top); finger.map = e.target;
});
/** On its way down from the start of a page the finger takes the sheet along. Safari wants to know that with the first move, or it scrolls. */
const hold = (e) => {
  if (!finger?.inside) return;
  // Two fingers on the sheet make the page larger.
  if (!finger.stops && [...e.touches].filter((t) => $("sheet").contains(t.target)).length > 1) { finger = null; return; }
  if (finger.reads) {
    const down = e.targetTouches[0].clientY - finger.spots[0].y;
    if ($("page").scrollTop > 0 || down < -2) { finger = null; return; }
    if (down < 0 || (e.target.closest(ASIDE) && Math.abs(e.targetTouches[0].clientX - finger.x) > down)) return;
    finger.reads = false;
  }
  if (e.cancelable) e.preventDefault();
};
// Each scroll waits for that answer, so only a sheet that a finger can pull asks for it.
const asks = () => $("sheet")[wide.matches ? "removeEventListener" : "addEventListener"]("touchmove", hold, { passive: false });
asks(); wide.addEventListener("change", asks);
// Before the map hears of it, which has nothing to do any more once the sheet follows.
addEventListener("pointermove", follow, true);
addEventListener("pointerup", release);
addEventListener("pointercancel", release);
/** Whoever comes by keyboard to something that the low sheet hides or fades out needs all of it. */
$("page").addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible") && e.target.getBoundingClientRect().bottom > $("page").getBoundingClientRect().bottom - 30) pull(true); });
$("sheet").addEventListener("wheel", (e) => { if (e.deltaY > 0) pull(true); }, { passive: true });

/** What a card says, one under the other: a label and its value. */
export const rows = (list) => { const dl = make("dl", "", { className: "rows" }); for (const [label, value] of list) dl.append(make("dt", label), make("dd", value)); return dl; };
/** What the colors on the map mean, each with a `mark` instead of its dot, a value or something to press where there is one. */
export const legend = (list) => {
  const box = make("ul", "", { className: "legend" });
  for (const { color, mark: sign, name, value, press, pressed } of list) {
    const li = make("li"), row = press ? make("button", "", { onclick: press }) : li, dot = sign ?? make("i");
    dot.style.background = color;
    row.append(dot, make("span", name), ...(value ? [make("small", value)] : []));
    if (press) { row.setAttribute("aria-pressed", pressed); li.append(row); }
    box.append(li);
  }
  return box;
};
/** What several things say about themselves: a sign, the thing with a note below it, and one word. */
export const states = (list) => { const box = make("ul", "", { className: "states" }); for (const { mark, text, note, word } of list) { const li = make("li"), what = make("span", text); if (note) what.append(make("small", note)); li.append(mark, what, make("b", word)); box.append(li); } return box; };
/** Messages with a color, a title and a line below it, some of them to open. A `slice` gives a part of the dot, from 0 to 1, another color. `head` stands above those that follow it. */
export const items = (list) => {
  const box = make("ul", "", { className: "items" });
  for (const { head, color, slice, faint, name, line, press } of list) {
    const li = make("li", head ?? "", { className: head ? "head" : "" });
    if (!head) { const body = make(press ? "button" : "div", "", { onclick: press ?? null }), dot = make("i", "", { className: faint ? "faint" : "" }), words = make("span", name); dot.style.backgroundColor = color; if (slice) dot.style.backgroundImage = `conic-gradient(${slice.color} ${slice.part * 100}%, transparent 0)`; words.append(make("small", line)); body.append(dot, words); li.append(body); }
    box.append(li);
  }
  return box;
};
/** Things to choose from by what they look like: a picture, and the name below it. */
export const pictures = (list) => {
  const box = make("ul", "", { className: "pictures" });
  for (const { name, picture, pressed, press } of list) { const li = make("li"), b = make("button", "", { onclick: press }); b.setAttribute("aria-pressed", pressed); b.append(make("img", "", { src: picture, alt: "", width: 320, height: 320, loading: "lazy", decoding: "async" }), make("span", name)); li.append(b); box.append(li); }
  return box;
};
/** Numbers beside each other: a name, a bar as long as the number and the number itself. */
export const bars = (list) => { const box = make("ul", "", { className: "bars" }), most = Math.max(...list.map((b) => b.value)); for (const { name, value, color } of list) { const li = make("li"), bar = make("b"); bar.style.cssText = `width:${(value / most) * 100}%;background:${color}`; li.append(make("span", name), bar, make("small", number(value))); box.append(li); } return box; };
/** How much room the bars of `swings` have, up and down together, in pixels. */
const BARS = 72;
/** How far each of a few things beside each other lies above or below what is usual, such as the months of a year: a bar that goes up or down from a line, with its `color`, a `label` at its end and a letter, its `name`. The bars never seem larger than for a range of `least`. `says` tells all of it to people who hear the page. */
export const swings = ({ caption, least = 0, list }) => {
  const box = make("figure", "", { className: "swings" }), row = make("ul"), up = Math.max(...list.map((b) => b.value), 0), down = Math.max(...list.map((b) => -b.value), 0), each = BARS / (Math.max(up + down, least) || 1);
  row.style.setProperty("--up", `${up * each}px`); row.style.setProperty("--down", `${down * each}px`);
  for (const { name, value, label, color, says } of list) {
    const li = make("li"), bar = make("div", "", { className: value < 0 ? "below" : "above" }), body = make("b"), letter = make("i", name);
    bar.style.setProperty("--far", `${Math.abs(value) * each}px`); body.style.backgroundColor = color;
    bar.append(body, make("small", label));
    for (const it of [bar, letter]) it.setAttribute("aria-hidden", "true");
    li.append(bar, letter, make("span", says, { className: "vh" })); row.append(li);
  }
  box.append(make("figcaption", caption), row);
  return box;
};
/** Numbers for things in two directions: `head` names the columns, and each line has a name and a cell for each column, with a `label` and maybe a `color`, or nothing where nobody knows. */
export const table = ({ caption, head, lines }) => {
  const box = make("table", "", { className: "cross" }), row = (...cells) => box.insertRow().append(...cells);
  box.append(make("caption", caption));
  row(make("td"), ...head.map((name) => make("th", name, { scope: "col" })));
  for (const { name, cells } of lines) row(make("th", name, { scope: "row" }), ...cells.map((it) => { if (!it) return make("td", "–"); const cell = make("td", it.label); if (it.color) { const dot = make("i"); dot.style.background = it.color; cell.prepend(dot); } return cell; }));
  return box;
};
/** What stands behind the numbers, folded away: the words of some templates of the page. */
export const details = (...templates) => { const box = make("details"); box.append(make("summary", "Daten und Genauigkeit"), ...templates.map((t) => t.content.cloneNode(true))); return box; };
/** What one place measures, as numbers beside each other, each with its `name`, its `value`, maybe a `unit` and a `note`. The one that is `pressed` shows more below them, so on a phone the low sheet opens for that. With `heading`, an arrow points there, on a page whose top is north. */
export const values = (list) => {
  const box = make("ul", "", { className: "values" });
  for (const { name, value, unit, note, heading, pressed, press } of list) { const li = make("li"), b = make("button", "", { onclick: () => { press(); pull(true); } }), said = make("span", name); b.setAttribute("aria-pressed", pressed); if (heading !== undefined) { const arrow = icon("i-flow"); arrow.style.transform = `rotate(${heading}deg)`; said.append(arrow); } const big = make("strong", value); if (unit) big.append(" ", make("small", unit)); b.append(said, big, ...(note ? [make("small", note)] : [])); li.append(b); box.append(li); }
  return box;
};
/** So many milliseconds the number under a finger stays after a tap, long enough to read it. */
const LINGERS = 4000;
/** How something went over time, such as the last day, as a line, with the number of right now above it. `shown` is that number and `title` the words beside it, `points` have a time and a value, the oldest first, or null as the value from when on nobody knows it, which breaks the line, `unit` is what the values are in, `now` is the time, and the line ends at `to`, which can be a little later, and goes back for `span`. Two points further apart than `gap` aren't joined, because nobody knows what was in between. All of these are milliseconds. `scale` holds the ends of the scale, for what has a lowest and a highest, such as percent, and `digits` how many of them the numbers have behind the comma. With `bars` there is a bar for each value instead, so many milliseconds wide, for what adds up, such as rain. A finger or the mouse on the line tells the number of any time. */
export const curve = ({ title, shown, unit, points, now, to, span, gap, color, scale, digits = 0, bars: broad }) => {
  const from = to - span, known = points.filter(([, n]) => n !== null), values = known.map(([, n]) => n), low = Math.min(...values), high = Math.max(...values), [least, most] = scale ?? [Math.floor(low / 10) * 10, Math.max(Math.floor(low / 10) * 10 + 20, Math.ceil(high / 10) * 10)];
  const x = (t) => ((t - from) / span) * 100, y = (n) => ((most - n) / (most - least)) * 100, box = make("figure", "", { className: "curve" }), head = make("figcaption"), big = make("strong"), small = make("span");
  const plot = make("div"), line = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path"), dot = make("i"), foot = make("p");
  const flat = (t) => Math.min(100, Math.max(0, x(t))).toFixed(2);
  path.setAttribute("d", broad ? known.map(([t, n]) => `M${flat(t - broad * 0.42)} ${y(0)}V${y(n).toFixed(2)}H${flat(t + broad * 0.42)}V${y(0)}Z`).join("") : points.map(([t, n], i) => n === null ? "" : `${i && points[i - 1][1] !== null && t - points[i - 1][0] <= gap ? "L" : "M"}${x(t).toFixed(2)} ${y(n).toFixed(2)}`).join(""));
  line.setAttribute("viewBox", "0 0 100 100"); line.setAttribute("preserveAspectRatio", "none"); line.append(path);
  box.style.setProperty("--tint", color); box.classList.toggle("fills", Boolean(broad));
  const mark = ([t, n]) => { plot.style.setProperty("--at", `${flat(t)}%`); dot.style.top = `${y(n)}%`; };
  plot.setAttribute("role", "img"); plot.setAttribute("aria-label", `Verlauf seit ${clock(Math.max(from, known[0][0] - (broad ?? 0) / 2))} Uhr, zwischen ${signed(low, digits)} und ${signed(high, digits)} ${unit}`);
  for (const n of [most, (most + least) / 2, least]) { const level = make("small", signed(n)); level.style.top = `${y(n)}%`; plot.append(level); }
  plot.append(line, dot);
  let leaves = 0;
  const rest = () => { big.textContent = shown; small.textContent = title; box.classList.remove("asked"); mark(known.at(-1)); };
  const ask = (e) => {
    clearTimeout(leaves);
    const { left, width } = line.getBoundingClientRect(), t = from + ((e.clientX - left) / width) * span, near = known.reduce((a, b) => (Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a));
    big.textContent = `${signed(near[1], digits)} ${unit}`; small.textContent = broad ? `${clock(near[0] - broad / 2)} bis ${clock(near[0] + broad / 2)} Uhr` : age(near[0], now); box.classList.add("asked"); mark(near);
  };
  plot.addEventListener("pointerdown", ask); plot.addEventListener("pointermove", ask);
  for (const kind of ["pointerleave", "pointercancel"]) plot.addEventListener(kind, (e) => { clearTimeout(leaves); leaves = setTimeout(rest, e.pointerType === "mouse" ? 0 : LINGERS); });
  foot.setAttribute("aria-hidden", "true");
  foot.append(...[from, from + span / 2].map((t) => make("span", clock(t))), make("span", "jetzt"));
  head.append(big, small); box.append(head, plot, foot);
  rest();
  return box;
};
/** Glasses side by side that fill up, such as with rain. `shown` is the large text beside them and `title` the small one, `foot` a third one below them, `columns` have a `name` and a `value`, `unit` is what those are in, `most` is what fits into a glass, `tint` is their color if it isn't water, `line` is a value to compare them with (`at` and `name`), and `button` stands beside the text (`label`, `icon`, `press`). */
export const gauge = ({ title, shown, foot, columns, unit = "mm", most, tint, line, button }) => {
  const box = make("div", "", { className: "gauge", id: "gauge" }), glasses = make("ul"), said = make("div"), limit = make("p");
  for (const { name } of columns) { const li = make("li"), glass = make("i"); glass.append(make("b")); li.append(glass, make("span", name), make("small")); glasses.append(li); }
  limit.append(make("b", `${number(line.at)} ${unit}`), ` ${line.name}`);
  box.style.setProperty("--line", line.at / most);
  if (tint) box.style.setProperty("--tint", tint);
  said.append(make("strong", shown), make("span", title), buttons([button]), limit, ...(foot ? [make("b")] : []));
  box.append(glasses, said);
  fill(box, { shown, foot, columns, unit, most });
  return box;
};
const fill = (box, { shown, foot, columns, unit = "mm", most }) => {
  box.querySelector("strong").textContent = shown;
  if (foot) box.querySelector("div>b").textContent = foot;
  [...box.querySelectorAll("li")].forEach((li, i) => { li.querySelector("b").style.height = `${((columns[i].value / most) * 100).toFixed(1)}%`; li.querySelector("small").textContent = `${number(columns[i].value)} ${unit}`; });
};
/** Fills the glasses on the page, if they are to be seen. They stay the same ones, so that the water in them rises softly. `to` moves the slider above them too, with its `at` and what is `shown`, and `note` is what the small print below the glasses then says. */
export const pour = (now, to, note) => {
  const box = $("gauge"), input = to && $("page").querySelector(".slider input");
  if (box) fill(box, now);
  if (input) { input.value = to.at; input.setAttribute("aria-valuetext", to.shown); $("page").querySelector(".step b").textContent = to.shown; }
  const foot = box && note && $("page").querySelector(":scope > .note");
  if (foot && foot.textContent !== note) foot.textContent = note;
};
/** How wide the thumb of a slider is, as in karte.css, and how close to its middle a finger still means the thumb itself. */
const THUMB = 30, ON_THUMB = 22;
/** Safari on a phone moves a slider only by its thumb, and a finger often misses that. Other browsers move it as soon as a finger comes down, even if that means the sheet. So here a finger pulls it from any spot once it goes sideways, and a tap brings the thumb there. */
const grab = (input) => {
  const last = Number(input.max);
  /** The finger, how far `off` the middle of the thumb it holds that, and the step where it was last. The page may move the thumb meanwhile, as in `pour`. */
  let hand = null;
  const go = (x) => { const to = stepAt(x - hand.left - hand.off, { width: hand.width, thumb: THUMB, last }); if (to === hand.at) return; input.value = hand.at = to; input.dispatchEvent(new Event("input")); };
  input.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    const { left, width } = input.getBoundingClientRect(), at = Number(input.value), off = e.clientX - left - THUMB / 2 - (at / last) * (width - THUMB);
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, pulls: false, left, width, at, off: Math.abs(off) < ON_THUMB ? off : 0 };
  });
  input.addEventListener("pointermove", (e) => {
    if (e.pointerId !== hand?.id) return;
    if (!hand.pulls) {
      const aside = Math.abs(e.clientX - hand.x), down = Math.abs(e.clientY - hand.y);
      if (Math.max(aside, down) < SLOPS.top) return;
      // A steep way is that of the sheet, if a finger can pull it here.
      if (aside <= down) { if (finger?.id === hand.id) hand = null; return; }
      hand.pulls = true; finger = null;
    }
    go(e.clientX);
  });
  input.addEventListener("pointerup", (e) => { if (e.pointerId !== hand?.id) return; if (hand.pulls || Math.abs(e.clientY - hand.y) < SLOPS.top) go(e.clientX); hand = null; });
  input.addEventListener("pointercancel", () => { hand = null; });
  // Keeps the browser from moving the thumb too.
  input.addEventListener("touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
};
/** A slider over steps such as years, with a button on each side for the next one. Each step has a `name`, and `marks` name some of them below it, each with `at` and `name`. `at` can lie between two of them, as a time does that isn't on the quarter hour. `shown` stands above it instead of the name of its step, and `track` colors what it runs on, with `at` and `color` like `marks`. Two `sides`, like those of `buttons`, take the place of the buttons for the next step where a single step says little, such as a day. Answers the row with the name, and the slider itself. */
export const slider = ({ label, steps, at, shown = steps[at].name, change, marks, track, ways = ["Früher", "Später"], sides }) => {
  const last = steps.length - 1, row = make("div", "", { className: "step" }), one = (to, name, sign) => { const b = make("button", sign, { onclick: () => change(to), disabled: to < 0 || to > last }); b.setAttribute("aria-label", name); return b; };
  const [left, right] = sides ? buttons(sides).children : [one(Math.ceil(at) - 1, ways[0], "‹"), one(Math.floor(at) + 1, ways[1], "›")];
  row.append(left, make("b", shown), right);
  const box = make("div", "", { className: "slider" }), input = make("input", "", { type: "range", min: 0, max: last, step: 1 }), names = make("div");
  input.setAttribute("aria-label", label);
  input.value = Math.min(last, Math.round(at)); input.setAttribute("aria-valuetext", shown);
  // The middle of the thumb never reaches the ends of the track, so its colors keep the same distance from them.
  if (track) input.style.setProperty("--track", `linear-gradient(90deg,${track.map(({ at: i, color }) => `${color} calc(${THUMB / 2}px + (100% - ${THUMB}px)*${(i / last).toFixed(3)})`)})`);
  grab(input);
  input.oninput = () => { input.setAttribute("aria-valuetext", steps[input.value].name); change(Number(input.value)); };
  names.setAttribute("aria-hidden", "true");
  for (const { at: i, name } of marks) { const mark = make("span", name); mark.style.left = `${(i / last) * 100}%`; mark.className = i === 0 ? "first" : i === last ? "last" : ""; names.append(mark); }
  box.append(input, names);
  return [row, box];
};
/** One of several names to choose from, for more than fit beside each other. `at` is the place of the one that is chosen. */
export const picker = ({ label, names, at, change }) => { const box = make("select", "", { onchange: () => change(box.selectedIndex) }); box.setAttribute("aria-label", label); box.append(...names.map((name) => make("option", name))); box.selectedIndex = box.dataset.at = at; return box; };
/** A row of buttons of the same width, or with `wrap` two in each row once there are more. One without a name is only as wide as its icon, and `label` says what it does. One with an `href` is a link, `lead` marks the one that most people want, and `quiet` one that few do. */
export const buttons = (list, wrap = false) => { const box = make("div", "", { className: wrap && list.length > 2 ? "pair wrap" : "pair" }); for (const { name, label, icon: sign, press, pressed, href, lead, quiet, disabled = false } of list) { const b = href ? link(name, href) : make("button", name, { onclick: press, disabled }); if (lead || quiet) b.className = lead ? "lead" : "quiet"; if (sign) b.prepend(icon(sign)); if (label) { b.title = label; b.setAttribute("aria-label", label); b.className = "slim"; } if (pressed !== undefined) b.setAttribute("aria-pressed", pressed); box.append(b); } return box; };
