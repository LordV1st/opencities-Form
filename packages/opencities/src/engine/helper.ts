import type { Jobs, Site } from "./jobs.ts";
import { openWorkshop } from "./open-workshop.ts";
import { unpacked } from "./parcel.ts";

/** How long the helper may take to start, and how long it may say nothing while it has work, in milliseconds. A browser that is short of memory can end a worker without a word. */
const START = 5000, SILENT = 12_000;

/** Asks the helper for a job. The answer is null when it can't do it, and then the page does it itself. */
export type Ask = <J extends keyof Jobs>(job: J, ...args: Parameters<Jobs[J]>) => Promise<ReturnType<Jobs[J]> | null>;
/** What the helper gives a city: its ground, that ground's first shapes, and a way to ask for more. */
export type Beside = { ask: Ask; land: ReturnType<Jobs["land"]>; laid: Promise<ReturnType<Jobs["laid"]> | null> };

/** A worker that makes shapes beside the page, so the page keeps answering meanwhile. Null where the browser or the page's rules allow none. */
export function helperOf(life?: AbortSignal, open: () => Worker = openWorkshop) {
  let worker: Worker | null, heard = false, last = 0, timer: ReturnType<typeof setTimeout> | undefined;
  try { worker = life?.aborted ? null : open(); } catch { return null; }
  if (!worker) return null;
  const waiting = new Map<number, (value: unknown) => void>();
  /** Ends it. The page does by itself whatever it still waits for. */
  const end = () => { clearTimeout(timer); worker?.terminate(); worker = null; for (const give of waiting.values()) give(null); waiting.clear(); };
  const watch = () => { clearTimeout(timer); if (waiting.size) timer = setTimeout(end, heard ? SILENT : START); };
  worker.onmessage = ({ data: [id, value] }: MessageEvent<[id: number, value?: unknown]>) => { heard = true; waiting.get(id)?.(unpacked(value)); waiting.delete(id); watch(); };
  worker.onerror = worker.onmessageerror = end;
  life?.addEventListener("abort", end);
  const ask: Ask = (job, ...args) => new Promise((give) => {
    if (!worker) return give(null);
    waiting.set(++last, give as (value: unknown) => void);
    worker.postMessage([last, job, args]);
    if (waiting.size === 1) watch();
  });
  return {
    ask, end,
    /** Tells it which map this is. Everything else that it makes stands on this ground, so without an answer it ends. */
    async start(site: Site): Promise<Beside | null> {
      const asked = ask("land", site), laid = ask("laid"), land = await asked;
      if (!land) end();
      return land && { ask, land, laid };
    },
  };
}
