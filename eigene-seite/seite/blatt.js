// The one sheet of the page. On a phone it comes up over the map, on a computer it is the list beside it. Whatever there
// is to read opens here, so there is never more than one card, and it is always in the same spot.
//
// A page of the sheet is { id, tab, title, theme, card, low, gone, body }: `tab` is the button of the menu it belongs to, `theme`
// gives it a colored sign, `card` marks what belongs to something on the map, `gone` lets go of that once people close the
// card, and `body` makes its content anew each time. `low` is for what people read together with the map: on a phone it
// opens only as high as its first lines, and `tall` is true once someone pulled it up.
import { $, badge, icon, make, number } from "./bau.js";

/** The same widths as in karte.css. */
export const wide = matchMedia("(min-width:900px),(orientation:landscape) and (max-height:520px) and (min-width:560px)");
/** The open page is the last one, and the way back leads through the others. On a phone they may wait out of sight. */
let stack = [], out = false, home = null, /** The page that is on the screen. */ drawn = null, tell = () => {}, /** Where the buttons of its top row were until a moment ago. */ was = null;

/** On a phone the sheet grows upward when its live data arrives, and its top row goes along. Whoever was just about to tap the × or the way back, within this many milliseconds, still means that. */
const LATE = 700;

const put = (el, ...parts) => { const next = el.cloneNode(); next.append(...parts); if (next.innerHTML !== el.innerHTML) el.replaceChildren(...next.childNodes); };
const draw = (focus) => {
  const page = stack.at(-1), seen = Boolean(page) && (out || wide.matches);
  $("sheet").hidden = !seen;
  $("sheet").classList.toggle("card", Boolean(page?.card));
  const low = Boolean(page?.low) && !wide.matches;
  $("sheet").classList.toggle("low", low && !page.tall);
  $("pull").hidden = !low;
  $("pull").setAttribute("aria-expanded", Boolean(page?.tall));
  if (page) {
    const before = stack.at(-2);
    $("back").hidden = !before;
    $("back").querySelector("span").textContent = before?.title ?? "";
    // Beside the map the first list always stays, so there is nothing to close.
    $("close").hidden = wide.matches && stack.length === 1;
    // What stays the same is left alone, so that nobody hears it twice or loses their place in it, and what they unfolded stays open.
    const same = drawn === page, open = same && $("page").querySelector("details")?.open, row = drawn?.id === page.id ? ["back", "close"].map((id) => [$(id), $(id).getBoundingClientRect()]).filter(([, r]) => r.width) : [];
    drawn = page;
    put($("title"), ...(page.theme ? [badge(page.theme)] : []), page.title);
    const parts = page.body();
    if (open) for (const part of parts) if (part.tagName === "DETAILS") part.open = true;
    if (same) put($("page"), ...parts); else $("page").replaceChildren(...parts);
    if (row.some(([el, r]) => r.top - el.getBoundingClientRect().top > 8)) was = { row, until: performance.now() + LATE };
    $("page").scrollTop = page.scroll ?? 0;
    if (focus && seen) $("title").focus({ preventScroll: true });
  }
  tell(seen ? stack[0] : null);
};
/** Puts other pages in place of the ones that are open. What belongs to a card that goes away is let go on the map. */
const swap = (pages) => { const old = stack; stack = pages; return () => { for (const page of old) if (!pages.includes(page)) page.gone?.(); }; };
const keep = () => { const page = stack.at(-1); if (page) page.scroll = $("page").scrollTop; };

export const sheet = {
  /** Sets the page that a computer shows when nothing else is open, and who hears when the pages change. */
  start(page, onChange) { home = page; tell = onChange; if (wide.matches) stack = [home]; draw(); },
  get page() { return out || wide.matches ? stack.at(-1) ?? null : null; },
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
  base(page) { if (!stack.length || stack[0] === page) return; const free = swap([page]); free(); },
  back() { if (stack.length < 2) return; const free = swap(stack.slice(0, -1)); draw(true); free(); },
  close() { const free = swap(wide.matches ? [home] : []); out = false; draw(); free(); },
  /** Something on the map is no longer chosen, so its card goes. On a phone the map is free again, and the page below waits. */
  drop() {
    if (!stack.some((p) => p.card)) return;
    keep();
    // Below another page, such as the weather, the card only leaves the way back.
    if (stack.at(-1).card) out = false;
    stack = stack.filter((p) => !p.card);
    if (wide.matches && !stack.length) stack = [home];
    draw();
  },
  /** Takes a page out, wherever it is. */
  remove(id) { if (!stack.some((p) => p.id === id)) return; stack = stack.filter((p) => p.id !== id); if (wide.matches && !stack.length) stack = [home]; if (!stack.length) out = false; draw(); },
  /** Fills the page anew if it is open. */
  fresh(id) { if (stack.at(-1)?.id === id) { keep(); draw(); } },
};

$("back").onclick = () => sheet.back();
$("close").onclick = () => sheet.close();
/** On a phone: pulls the sheet up to read all of it, or down again. */
const pull = (tall) => { const page = sheet.page; if (!page?.low || wide.matches || Boolean(page.tall) === tall) return false; page.tall = tall; draw(); return true; };
$("pull").onclick = () => pull(!sheet.page?.tall);
$("sheet").addEventListener("click", (e) => {
  const meant = was && e.timeStamp < was.until && was.row.find(([, r]) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)?.[0];
  if (!meant) return;
  was = null; e.stopPropagation(); e.preventDefault(); meant.click();
}, true);
$("sheet").addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (stack.length > 1) sheet.back(); else sheet.close(); });
wide.addEventListener("change", () => { if (wide.matches) { if (!stack.length) stack = [home]; } else if (stack.length === 1 && stack[0] === home) { stack = []; out = false; } else out = stack.length > 0; draw(); });
// A finger pulls the sheet up, by its top or, while it is low, by any part of it. By its top it goes down too, and in the end away.
let from = null;
$("sheet").addEventListener("pointerdown", (e) => { const top = $("top").contains(e.target); from = top ? (e.target.closest("button") ? null : { y: e.clientY, top }) : $("sheet").classList.contains("low") ? { y: e.clientY, top } : null; });
addEventListener("pointerup", (e) => {
  const far = from ? e.clientY - from.y : 0;
  if (far < -30) pull(true); else if (far > 45 && from.top && !wide.matches && !pull(false)) sheet.close();
  from = null;
});
$("page").addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) pull(true); });
$("sheet").addEventListener("wheel", (e) => { if (e.deltaY > 0) pull(true); }, { passive: true });
addEventListener("pointercancel", () => { from = null; });

/** What a card says, one under the other: a label and its value. */
export const rows = (list) => { const dl = make("dl", "", { className: "rows" }); for (const [label, value] of list) dl.append(make("dt", label), make("dd", value)); return dl; };
/** What several things say about themselves: a sign, the thing with a note below it, and one word. */
export const states = (list) => { const box = make("ul", "", { className: "states" }); for (const { mark, text, note, word } of list) { const li = make("li"), what = make("span", text); if (note) what.append(make("small", note)); li.append(mark, what, make("b", word)); box.append(li); } return box; };
/** Messages with a color, a title and a line below it, some of them to open. `head` stands above those that follow it. */
export const items = (list) => {
  const box = make("ul", "", { className: "items" });
  for (const { head, color, faint, name, line, press } of list) {
    const li = make("li", head ?? "", { className: head ? "head" : "" });
    if (!head) { const body = make(press ? "button" : "div", "", { onclick: press ?? null }), dot = make("i", "", { className: faint ? "faint" : "" }), words = make("span", name); dot.style.backgroundColor = color; words.append(make("small", line)); body.append(dot, words); li.append(body); }
    box.append(li);
  }
  return box;
};
/** Numbers beside each other: a name, a bar as long as the number and the number itself. */
export const bars = (list) => { const box = make("ul", "", { className: "bars" }), most = Math.max(...list.map((b) => b.value)); for (const { name, value, color } of list) { const li = make("li"), bar = make("b"); bar.style.cssText = `width:${(value / most) * 100}%;background:${color}`; li.append(make("span", name), bar, make("small", number(value))); box.append(li); } return box; };
/** A row of buttons of the same width. */
export const buttons = (list) => { const box = make("div", "", { className: "pair" }); for (const { name, icon: sign, press, pressed, disabled = false } of list) { const b = make("button", name, { onclick: press, disabled }); if (sign) b.prepend(icon(sign)); if (pressed !== undefined) b.setAttribute("aria-pressed", pressed); box.append(b); } return box; };
