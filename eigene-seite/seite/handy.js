// The phone as a window: how someone holds it, put right with a finger, on a screen that stays on. himmel.js looks around from the
// own spot with it, and whoever walks or flies through the town sees where it points, with their own eyes. The page loads this when
// someone first asks for it. How the phone is held stays on the device, so keep it that way: the privacy page says so.
import { $ } from "./bau.js";
import { feel, level, turnedBy } from "./ortung.js";

/** How long a phone may take to say where it points, in milliseconds. */
const PATIENCE = 5000;
/** What helps an iPhone to know north. */
const HELP = { unsure: ["Handy kurz flach halten", ["Hochkant, wie beim Lesen. Danach wieder", "hochhalten."]], weak: ["Kompass stellt sich ein …", ["Das Handy in der Luft wie eine", "liegende Acht bewegen."]] };

/**
 * Someone holds the phone up until `stop`. `take` hears where it points, or the word for why it doesn't know that yet, see
 * `compass` in ortung.js, and `changed` hears that it did, or that a finger on the picture `on` has pushed it to where it really
 * is, because a compass is often some degrees off. `waits` starts the time in which the phone has to say something. After that, `silent` hears that it doesn't.
 */
export const holding = ({ city, on, changed, silent }) => {
  const over = new AbortController(), { signal } = over;
  let held = null, /** How many degrees the person has pushed the picture to the right of where the compass has it. */ pushed = 0, finger = null, awake = null, wait = 0;
  /** The screen would go dark while someone holds the phone up and doesn't touch it. */
  const stayAwake = async () => { try { if (!signal.aborted && !document.hidden) { const lock = await navigator.wakeLock?.request("screen"); if (signal.aborted) void lock?.release(); else awake = lock; } } catch { /* Without it the phone keeps to its own time. */ } };
  on.addEventListener("pointerdown", (e) => { if (e.target === on || e.target.tagName === "CANVAS") finger ??= { id: e.pointerId, x: e.clientX }; }, { signal });
  on.addEventListener("pointermove", (e) => {
    if (e.pointerId !== finger?.id || !held?.ahead) return;
    // High up in the sky, the same way on the picture is a larger turn.
    const wide = (2 * Math.tan((city.gaze().fov * Math.PI) / 360)) / $("city").clientHeight, flat = Math.max(0.3, level(held.ahead));
    pushed -= (((e.clientX - finger.x) * wide) / flat) * (180 / Math.PI);
    finger.x = e.clientX;
    changed();
  }, { signal });
  for (const name of ["pointerup", "pointercancel"]) on.addEventListener(name, (e) => { if (e.pointerId === finger?.id) finger = null; }, { signal });
  document.addEventListener("visibilitychange", stayAwake, { signal });
  void stayAwake();
  return {
    /** Where it points, as `poseOf` in ortung.js gives it, or null while nobody knows. */
    get pose() { return held?.ahead ? turnedBy(held, pushed) : null; },
    /** What the person can do so that it knows, as a title and two lines, or nothing. */
    get help() { return HELP[held]; },
    take(now) { held = now; changed(); },
    waits() { wait ||= setTimeout(() => { if (!held) silent("Dieses Gerät meldet nicht, wohin es zeigt."); }, PATIENCE); },
    stop() { over.abort(); clearTimeout(wait); void awake?.release(); },
  };
};

/** Ends the look of someone who walks, or null while they look over the figure's shoulder. */
let end = null;
export const strolling = {
  get on() { return Boolean(end); },
  /** Opens it for `me`, the person who walks, right after the phone allowed to read its compass. `done` hears when it ends. */
  start({ city, me, hint, toast, done }) {
    let told = false;
    const how = holding({
      city, on: $("walk"),
      changed() {
        const { pose, help } = how;
        if (pose) {
          me.hold(pose);
          if (!told) hint("Das Handy drehen und neigen. Passt die Richtung nicht, das Bild zur Seite schieben.", 9000);
        } else if (help) {
          // A thumb on the pad takes every hint away, but this one still counts.
          const text = `${help[0]}${help[0].endsWith("…") ? "" : "."} ${help[1].join(" ")}`;
          if ($("hint").textContent !== text) hint(text);
        }
        told = Boolean(pose);
      },
      silent(why) { strolling.stop(); toast(why); },
    });
    const quit = feel({ onPose: how.take });
    how.waits();
    end = () => { quit(); how.stop(); me.hold(null); done(); };
  },
  stop() { const last = end; end = null; last?.(); },
};
