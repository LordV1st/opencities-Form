// How high the water stands, from gauges of our own. They send over The Things Network, a radio network for sensors, and that
// hands on each message to /post/pegel right away (a webhook). Its own storage isn't meant for what is happening right now, says
// https://www.thethingsindustries.com/docs/integrations/storage/. README.md says how to set it up, under "Live-Daten".
//
// Of a message only the time and the height of the water stay, in the storage BRIEFKASTEN that also holds the letters of
// post.js. Which device it was, who received it and where, is not kept.
import { same } from "./merken.js";
import { reply } from "./antwort.js";
import { plainOf } from "../seite/brief.js";

/** What The Things Network calls itself here. The password is what the operator stored as PEGEL_PASSWORT at Cloudflare, and it has at least so many signs, because nothing else stops someone who tries many. */
const NAME = "pegel", LONG = 20;
/** At most so many bytes of a message are read. A real one has about two thousand. */
const MOST = 50_000;
/** Values that come sooner after the last one are left out, in milliseconds. The free plan writes a thousand times a day, and the letters need some of that. A sensor that sends every five minutes may be a little early. */
export const APART = 4.5 * 60_000;
/** How far back the values go, in milliseconds. The page shows as much, see SPAN in seite/pegel.js. */
export const SPAN = 86_400_000;
/** A gauge that says nothing for so many seconds is forgotten. */
const KEPT = 7 * 86400;

/**
 * The gauges by the ids that seite/pegel.js knows them by.
 *   device  the "End device ID" in The Things Network
 *   field   the name of the value in `decoded_payload`
 *   scale   how many centimeters one of its units is, such as 0.1 for millimeters
 *   hangs   only for a sensor that measures down to the water: how many centimeters it hangs over the bed of the stream. Null while nobody has measured that. Then no value is taken, because every one of them would be made up
 *   reach   the nearest and the farthest that the sensor can measure, in its own unit. It says the same for whatever is nearer or farther, so these two are no height, but they do say that the last height no longer holds
 *   range   the lowest and the highest water in centimeters that can be true. Sensors send odd numbers when they fail
 * The first one is an ELSYS ELT Ultrasonic. Device and field are from a real message of 31 December 2026, which comes every 20 minutes.
 * It measures from 300 to 5000 mm: https://cdn.shopify.com/s/files/1/0067/0249/7890/files/ELT_Ultrasonic_datasheet.pdf. Water that rises to 30 cm below it is out of its reach.
 */
export const DEVICES = {
  "klipp-klapp": { device: "elsys-elt-ultrasonic-01", field: "distance", scale: 0.1, hangs: null, reach: [300, 5000], range: [0, 400] },
};

/** The height of the water in centimeters, null when it is out of the sensor's reach, or undefined when the message has none that can be true. */
export function levelOf({ field, scale, hangs, reach: [near, far] = [-Infinity, Infinity], range: [least, most] }, decoded) {
  const said = decoded?.[field];
  if (typeof said !== "number") return undefined;
  if (said <= near || said >= far) return null;
  const level = Math.round((hangs === undefined ? said * scale : hangs - said * scale) * 10) / 10;
  return level >= least && level <= most ? level : undefined;
}

/** What a gauge is called in the storage. worker.js lets `load` read only what begins with the name of its source. */
const keyFor = (id) => `pegel-${id}`;
/** What the network has to say with each message. */
export const keyOf = (password) => `Basic ${plainOf(`${NAME}:${password}`)}`;
const ready = (env) => Boolean(env.BRIEFKASTEN && env.PEGEL_PASSWORT?.length >= LONG);

/**
 * Takes one message of The Things Network. Whoever knows the password always hears 200, also when there is nothing to keep: after
 * a few other answers the network stops sending for a while, and an application may have sensors that the map doesn't show.
 */
async function take(request, { env, now = Date.now() }) {
  if (request.method !== "POST") return reply({ error: "Only POST" }, 405);
  if (!ready(env)) return reply({ error: "Not set up" }, 503);
  if (!(await same(request.headers.get("Authorization") ?? "", keyOf(env.PEGEL_PASSWORT)))) return reply({ error: "Wrong password" }, 401);
  const left = (why) => { console.warn(`pegel: ${why}`); return reply({ taken: false, why }); };
  if (Number(request.headers.get("Content-Length")) > MOST) return left("too large");
  const said = await request.json().catch(() => null), name = said?.end_device_ids?.device_id, up = said?.uplink_message;
  const [id, known] = Object.entries(DEVICES).find(([, d]) => d.device === name) ?? [];
  if (!id) return left("not a gauge of the map");
  // PEGEL_PROBE is only there when somebody tries the page on a computer of their own, see zeigen.mjs.
  const device = { ...known, hangs: known.hangs === null ? env.PEGEL_PROBE ?? null : known.hangs };
  if (device.hangs === null) return left("nobody has measured yet how high the sensor hangs");
  const level = levelOf(device, up?.decoded_payload);
  if (level === undefined) return left(`no height in "${device.field}" that can be true`);
  // The network says when it heard the message. A repeated one can come late, and none comes from the future.
  const heard = Date.parse(up.received_at ?? said.received_at), at = Number.isFinite(heard) ? Math.min(heard, now) : now;
  try {
    const list = (await env.BRIEFKASTEN.get(keyFor(id), "json")) ?? [];
    if (at - (list.at(-1)?.[0] ?? -Infinity) < APART) return reply({ taken: false, why: "too soon after the last one" });
    // One of them says that the sensor can't measure any more, and more would only use up the storage.
    if (level === null && list.at(-1)?.[1] === null) return reply({ taken: false, why: "still out of reach" });
    await env.BRIEFKASTEN.put(keyFor(id), JSON.stringify([...list.filter(([t]) => t > at - SPAN), [at, level]]), { expirationTtl: KEPT });
  } catch (error) {
    // The storage says no when the free plan has nothing left for today. The next message comes soon.
    return left(error.message);
  }
  return reply({ taken: true });
}

export const pegel = {
  every: 120, keep: 900, optional: true,
  unconfirmed: "Nobody has said yet who owns the sensor, whether its values may be shown, and how high it hangs over the bed",
  about: `Wasserstand: eigene Sensoren an Bächen in Oelde. Sie senden über das Funknetz <a href="https://www.thethingsnetwork.org/" rel="noopener">The Things Network</a> an diese Seite. Ihr Browser fragt nur diese Seite, das Funknetz erfährt nichts von Ihnen`,
  take,
  /** The last day of each gauge by its id: `[time, centimeters]`, the oldest first, with null from when on the sensor could not measure. Nobody else is asked, because the values lie here already. */
  load: async (get, now, notes, stored) => Object.fromEntries(await Promise.all(Object.keys(DEVICES).map(async (id) => [id, (await stored(id)) ?? []]))),
};
