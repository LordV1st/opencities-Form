import { clockOf, secondsIn, departuresAt, NO_PICKUP, until } from "./bus-times.ts";
import { colorOf, type Buses, type What } from "./buses.ts";

const node = (tag: string, css: string, text = "") => { const n = document.createElement(tag); n.style.cssText = css; n.textContent = text; return n; };
const chipCss = (line: number, on = true) => `display:inline-block;min-width:38px;box-sizing:border-box;padding:2px 6px;border-radius:5px;border:0;background:${on ? colorOf(line) : "#c9cfd2"};color:#000;font:700 13px/1.35 system-ui,sans-serif;text-align:center`;

/** What a page does when someone wants to ride in the bus of the card. `trip` is what `board` on the running city takes. */
export type BusRide = { name: string; press: (trip: string) => void };

/**
 * The small card over a stop or a bus: what leaves next, or where it goes. It holds only names, numbers and times, so it
 * needs no translation. Tapping a line's number shows only the way of that line. `note` is a line of the page's own words at the
 * bottom, such as that these times aren't live, and `shut` what screen readers call its ×. With `aboard`, the card
 * of a bus has a button with that name to ride in it.
 */
export function busCard(box: HTMLElement, buses: Buses, wake: () => void, gone: () => void, note = "", shut = "×", aboard?: BusRide & { /** Whether they could get in, which nobody can who walks. */ free: () => boolean }) {
  const { file } = buses, card = node("div", "position:absolute;left:0;top:0;width:264px;max-width:calc(100% - 16px);box-sizing:border-box;padding:10px 12px 8px;border-radius:12px;background:rgba(255,255,255,.96);color:#17211c;font:500 13px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.32);visibility:hidden;z-index:3;user-select:none;-webkit-user-select:none;outline:none");
  card.setAttribute("role", "dialog");
  card.tabIndex = -1;
  box.append(card);
  /** Where the keyboard was before it came into the card. */
  let came: HTMLElement | null = null;
  card.addEventListener("focusin", (e) => { const from = e.relatedTarget; if (from instanceof HTMLElement && !card.contains(from)) came = from; });
  let what: What | null = null, /** The trip of the bus, whose key changes with every new forecast. */ id: string | undefined, only: number | null = null, written = "", pressed = false, entering = false;
  // On a phone the tap that opens the card also ends as a click, on whatever part of the card is under the finger by then.
  card.addEventListener("pointerdown", () => { pressed = true; });
  card.addEventListener("click", (e) => { if (e.detail && !pressed) { e.stopPropagation(); e.preventDefault(); } pressed = false; }, true);
  const language = document.documentElement.lang || undefined, day = new Intl.DateTimeFormat(language, { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${file.day}T12:00:00Z`));
  // The lines that people can board there. Where all of them end, it is those that arrive.
  const linesOf = (stop: number) => { const here = new Set(buses.together(stop)), all = [...here].flatMap((s) => file.stops[s].lines), board = file.routes.filter((r) => r.calls.some(([s, , , , due]) => here.has(s) && due !== NO_PICKUP)).map((r) => r.line); return [...new Set(board.length ? board : all)].sort((a, b) => a - b); };
  const light = () => {
    if (!what) return buses.showLines();
    const trip = "bus" in what ? buses.trip(what.bus) : null;
    if (trip) buses.showLines([file.routes[trip.route].line], (r) => r === trip.route);
    // Every way that passes this stop, or all ways of the one line that was tapped.
    else if ("stop" in what) { const here = new Set(buses.together(what.stop)); buses.showLines(only === null ? linesOf(what.stop) : [only], only === null ? (r) => file.routes[r].calls.some(([s]) => here.has(s)) : undefined); }
  };
  const close = () => {
    if (!what) return;
    if (card.contains(document.activeElement)) came?.focus({ preventScroll: true });
    came = null;
    what = null; only = null; written = ""; card.style.visibility = "hidden"; card.replaceChildren(); light(); gone(); wake();
  };
  card.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } });
  /** Fills the card anew. A button that someone is on with the keyboard keeps its place. */
  const put = (...parts: HTMLElement[]) => { const all = () => [...card.querySelectorAll("button")], i = all().findIndex((b) => b === document.activeElement); card.replaceChildren(...parts); all()[i]?.focus({ preventScroll: true }); };
  const head = (title: string, first: HTMLElement) => {
    const top = node("div", "display:flex;align-items:center;gap:8px;margin-bottom:6px"), name = node("div", "flex:1;min-width:0;font:700 15px/1.25 system-ui,sans-serif;overflow-wrap:anywhere", title), x = node("button", "flex:none;width:44px;height:44px;min-width:0;min-height:0;padding:0;margin:-12px -12px -12px 0;border:0;border-radius:22px;background:transparent;color:#55605b;font:400 20px/1 system-ui,sans-serif;cursor:pointer", "×");
    x.setAttribute("aria-label", shut);
    card.setAttribute("aria-label", title);
    x.addEventListener("click", close);
    top.append(first, name, x);
    return top;
  };
  const badge = () => node("span", "flex:none;width:24px;height:24px;box-sizing:border-box;border-radius:12px;border:3px solid #0f7a43;background:#f7d322;color:#0f7a43;font:800 13px/18px system-ui,sans-serif;text-align:center", "H");
  const row = (line: number | null, text: string, time: string) => {
    const r = node("div", "display:flex;align-items:center;gap:8px;padding:2px 0");
    if (line !== null) r.append(node("span", chipCss(line), file.lines[line].ref));
    r.append(node("span", "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", text), node("span", "flex:none;font-variant-numeric:tabular-nums;font-weight:700", time));
    return r;
  };
  const ride = (trip: string) => { const b = node("button", "display:block;width:100%;min-height:44px;margin-top:8px;padding:4px 10px;border:0;border-radius:10px;background:#17211c;color:#fff;font:700 15px/1.2 system-ui,sans-serif;cursor:pointer", aboard!.name); b.addEventListener("click", () => { close(); aboard!.press(trip); }); return b; };
  const foot = (text: string) => { const f = node("div", "margin-top:6px;padding-top:5px;border-top:1px solid #e2e6e4;color:#66716c;font-size:11px", text); if (note) f.append(node("div", "margin-top:2px;color:#17211c;font-size:12px", note)); return f; };
  const display = (at: number) => clockOf(file.rolling ? secondsIn(file.timeZone, new Date(at * 1000)) : at);
  const fill = () => {
    if (!what) return;
    if ("bus" in what) {
      const bus = (id !== undefined && buses.keyOfId(id)) || what.bus;
      // It is drawn again with the next step of the map.
      if (bus !== what.bus) { what = { bus }; if (!buses.trip(bus)) return; light(); }
    }
    const now = buses.clock(), minute = display(now), trip = "bus" in what ? buses.trip(what.bus) : null;
    const left = trip ? file.routes[trip.route].calls.filter(([, , , go]) => trip.start + go + trip.late > now) : [], same = `${buses.revision} ${JSON.stringify(what)} ${minute} ${only} ${trip?.route} ${left.length}`;
    if (same === written) return;
    const shownDay = file.rolling ? new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: file.timeZone }).format(new Date()) : day;
    if ("bus" in what) {
      if (!trip) return close();
      const r = file.routes[trip.route], line = file.lines[r.line];
      put(head(r.to, node("span", chipCss(r.line), line.ref)), ...left.slice(0, 5).map(([s, , , go, due]) => row(null, file.stops[s].name, display(trip.start + (!file.rolling && due !== NO_PICKUP ? due : go)))), ...(aboard?.free() ? [ride(what.bus)] : []), foot([line.by?.split(";")[0], shownDay].filter(Boolean).join(" · ")));
    } else {
      const here = buses.together(what.stop), s = file.stops[what.stop], next = here.flatMap((i) => departuresAt(file, i, now, 5000).map((d) => ({ ...d, letter: file.stops[i].letter }))).filter((d) => only === null || d.line === only), wait = (t: number) => until(t, Math.floor(now / 60) * 60);
      const chips = node("div", "display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 6px");
      for (const l of linesOf(what.stop)) { const b = node("button", `${chipCss(l, only === null || only === l)};cursor:pointer`, file.lines[l].ref); b.setAttribute("aria-pressed", String(only === l)); b.addEventListener("click", () => { only = only === l ? null : l; written = ""; light(); fill(); wake(); }); chips.append(b); }
      put(head(s.name, badge()), chips, ...next.sort((a, b) => wait(a.at) - wait(b.at)).slice(0, 6).map((d) => row(d.line, d.letter ? `${d.letter} · ${d.to}` : d.to, display(d.at))), foot(`${minute} · ${shownDay}`));
    }
    written = same;
  };
  return {
    get what() { return what; },
    open(next: What) { pressed = entering = false; what = next; id = "bus" in next ? buses.idOf(next.bus) : undefined; only = null; written = ""; light(); fill(); wake(); },
    close,
    /** Takes the keyboard into the card as soon as it is to be seen, for whoever opened it without a mouse. It says whether there is one. */
    enter() { entering = what !== null; wake(); return entering; },
    /** Keeps the card over its bus or stop, inside the picture. */
    follow(x: number, y: number, visible: boolean, width: number, height: number) {
      if (!what) return;
      fill();
      if (!what) return;
      const w = card.offsetWidth, h = card.offsetHeight, left = Math.min(width - w - 8, Math.max(8, x - w / 2)), above = y - h - 12, top = Math.min(height - h - 8, Math.max(8, above > 60 ? above : y + 18));
      card.style.visibility = visible ? "visible" : "hidden";
      card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      if (entering && visible) { entering = false; card.focus({ preventScroll: true }); }
    },
    dispose() { card.remove(); },
  };
}
