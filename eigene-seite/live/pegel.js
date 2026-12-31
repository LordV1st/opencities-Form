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
 * How many centimeters an Apollon-Q of Sentinum looks down to the water, null when it saw none. This reads the message itself, in which
 * the distance stands at byte 7 and whether it is valid at byte 9: https://docs.sentinum.de/en/apollon-q-t/r/tr-dataconverter-en. What
 * The Things Network made of ours in December 2026 was off by one byte, 12288 instead of 304 mm.
 */
export const apollon = ({ frm_payload: raw }) => {
  if (typeof raw !== "string" || !/^[A-Za-z0-9+/]{14,}={0,2}$/.test(raw) || raw.length % 4) return undefined;
  const bytes = [...atob(raw)].map((c) => c.charCodeAt(0));
  return bytes[9] ? null : (bytes[7] * 256 + bytes[8]) / 10;
};

/**
 * The gauges by the ids that seite/pegel.js knows them by.
 *   device  the "End device ID" in The Things Network
 *   read    takes the centimeters out of its `uplink_message`, null when the sensor says that it couldn't measure
 *   hangs   only for a sensor that measures down to the water: how many centimeters it hangs over the bed. Null while nobody has measured that. Then none of its messages is kept
 *   range   the lowest and the highest water in centimeters that the sensor can measure. What lies on these two or beyond is no height, but it does say that the last height no longer holds
 * The first one is a Dragino PS-LB, a probe that lies in the water and feels its pressure, up to 5 m deep and by 1 cm wrong, so that one that lies dry may say a little more than 0.
 * It sends once an hour. https://wiki.dragino.com/docs/LoRaWAN-End-Node/flow-pressure-weight-sensors/ps-lb-ps-ls/
 * The second one looks down into a cistern. Both are known from real messages of 31 December 2026.
 */
export const DEVICES = {
  "klipp-klapp": { device: "oelde-dragino-ps-01", read: ({ decoded_payload: said }) => said?.Water_deep_cm ?? undefined, range: [2, 500] },
  zisterne: { device: "apollon-q-01", read: apollon, hangs: null, range: [0, 1000] },
};

/** The height of the water in centimeters, null when the sensor can't measure it, or undefined when the message has none. `up` is its `uplink_message`. */
export function levelOf({ read, hangs, range: [least, most] }, up) {
  // While nobody has measured how high it hangs, its messages say nothing about the water.
  const said = up && hangs !== null ? read(up) : undefined;
  if (said === null) return null;
  if (typeof said !== "number") return undefined;
  const level = Math.round((hangs === undefined ? said : hangs - said) * 10) / 10;
  return level > least && level < most ? level : null;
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
  const [id, device] = Object.entries(DEVICES).find(([, d]) => d.device === name) ?? [];
  if (!id) return left("not a gauge of the map");
  const level = levelOf(device, up);
  if (level === undefined) return left(device.hangs === null ? `nobody has measured how high ${name} hangs` : `no measurement of ${name}`);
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
  every: 300, keep: 900, optional: true,
  unconfirmed: "Nobody has said yet whether the values may be shown and how high the one in the cistern hangs",
  about: `Wasserstand: eigene Sensoren an Bächen und in einer Zisterne in Oelde. Sie senden über das Funknetz <a href="https://www.thethingsnetwork.org/" rel="noopener">The Things Network</a> an diese Seite. Ihr Browser fragt nur diese Seite, das Funknetz erfährt nichts von Ihnen`,
  take,
  /** The last day of each gauge by its id: `[time, centimeters]`, the oldest first, with null from when on the sensor could not measure. Nobody else is asked, because the values lie here already. */
  load: async (get, now, notes, stored) => Object.fromEntries(await Promise.all(Object.keys(DEVICES).map(async (id) => [id, (await stored(id)) ?? []]))),
};
