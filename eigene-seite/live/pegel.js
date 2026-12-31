// What our own sensors measure: how high the water stands, what the weather is like and how wet the soil is. They send over The Things Network, a radio network for sensors, and that
// hands on each message to /post/pegel right away (a webhook). Its own storage isn't meant for what is happening right now, says
// https://www.thethingsindustries.com/docs/integrations/storage/. README.md says how to set it up, under "Live-Daten".
//
// Of a message only the time and what was measured stay, in the storage BRIEFKASTEN that also holds the letters of
// post.js. Which device it was, who received it and where, is not kept.
import { same } from "./merken.js";
import { reply } from "./antwort.js";
import { plainOf } from "../seite/brief.js";

/** What The Things Network calls itself here. The password is what the operator stored as PEGEL_PASSWORT at Cloudflare, and it has at least so many signs, because nothing else stops someone who tries many. */
const NAME = "pegel", LONG = 20;
/** At most so many bytes of a message are read. A real one has about two thousand. */
const MOST = 50_000;
const MINUTE = 60_000;
/** How far back the values go, in milliseconds. The page shows as much, see SPAN in seite/pegel.js. */
export const SPAN = 86_400_000;
/** A gauge that says nothing for so many seconds is forgotten. */
const KEPT = 7 * 86400;

/** The bytes of a message, or nothing when it has fewer than `least`. The decoder that someone set in The Things Network can be wrong or missing, so what we know how to read is read here. */
const bytesOf = ({ frm_payload: raw }, least) => {
  if (typeof raw !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw) || raw.length % 4) return null;
  const bytes = [...atob(raw)].map((c) => c.charCodeAt(0));
  return bytes.length < least ? null : bytes;
};
/** Takes numbers out of a message bit by bit: how many bits the next one has, or a minus for bits that nobody needs. */
const bitsOf = (bytes, sizes) => {
  const all = bytes.map((b) => b.toString(2).padStart(8, "0")).join(""), found = [];
  let from = 0;
  for (const size of sizes) { if (size > 0) found.push(parseInt(all.slice(from, from + size), 2)); from += Math.abs(size); }
  return found;
};

/**
 * How many centimeters an Apollon-Q of Sentinum looks down to the water, null when it saw none. The distance stands at byte 7 and whether
 * it is valid at byte 9: https://docs.sentinum.de/en/apollon-q-t/r/tr-dataconverter-en. What The Things Network made of ours in December
 * 2026 was off by one byte, 12288 instead of 304 mm. Ours is still being tried out, so DEVICES leaves it out until it hangs where it belongs.
 */
export const apollon = (up) => { const bytes = bytesOf(up, 10); return bytes ? (bytes[9] ? null : (bytes[7] * 256 + bytes[8]) / 10) : undefined; };

/**
 * How many centimeters an LDDS75 of Dragino looks down to the water, by sound and by some 1.4 cm wrong at this height. It sees nothing closer than 28 cm or farther than 7.5 m, and says 20 mm then, or 0 without its probe:
 * https://wiki.dragino.com/xwiki/bin/view/Main/User%20Manual%20for%20LoRaWAN%20End%20Nodes/LDDS75%20-%20LoRaWAN%20Distance%20Detection%20Sensor%20User%20Manual/
 */
export const ldds = (up) => { const bytes = up?.f_port === 2 ? bytesOf(up, 5) : null, mm = bytes && bytes[2] * 256 + bytes[3]; return bytes ? (mm < 280 || mm > 7500 ? null : mm / 10) : undefined; };

/** How often the bucket of a MeteoRain Gen2 of Barani has tipped so far, from 0 to 4095 and around again. https://www.baranidesign.com/faq-articles/2026/6/23/barani-meteox-iot-pro-gen2-gt-allmeteo-via-akenza-master-guide */
export const meteorain = (up) => { const bytes = bytesOf(up, 6); return bytes ? bitsOf(bytes, [-9, 12])[0] : undefined; };

/**
 * The air around a MeteoHelix of Barani over ten minutes: degrees, percent of humidity, pressure at its own height in hectopascals and sunlight in
 * watts per square meter. A number whose bits are all 1 is one that it couldn't measure, and then it is null here:
 * https://www.baranidesign.com/meteohelix-message-decoder. Its counter of rain stays at 0, because no rain gauge hangs on ours.
 */
export const helix = (up) => {
  const bytes = bytesOf(up, 11);
  if (!bytes || bytes[0] >> 6 !== 1) return undefined;
  const [warm, wet, heavy, sunny] = bitsOf(bytes, [-7, 11, -12, 9, 14, 10]), known = (n, bits, of) => (n === 2 ** bits - 1 ? null : tenth(of));
  return [known(warm, 11, warm / 10 - 100), known(wet, 9, wet / 5), known(heavy, 14, heavy / 20 + 500), known(sunny, 10, sunny * 2)];
};

/**
 * How many percent of the soil around a Dragino SE01 are water, null when it says exactly 0, as one that has lost its probe does (`oelde-dragino-se01-02` in December 2026). Only messages on
 * port 2 have numbers of right now: https://wiki.dragino.com/docs/LoRaWAN-End-Node/soil-agriculture-sensors/se01-lb/
 */
export const soil = (up) => { const bytes = up?.f_port === 2 ? bytesOf(up, 11) : null, wet = bytes && (bytes[4] * 256 + bytes[5]) / 100; return !bytes || wet > 100 ? undefined : wet ? tenth(wet) : null; };

const tenth = (n) => Math.round(n * 10) / 10;
/**
 * The wind of a MeteoWind of Barani over ten minutes: how fast on average, its strongest gust of three seconds, both in meters a second, and
 * from which direction in degrees. The first kind sends 10 bytes with speeds: https://www.baranidesign.com/iot-wind-open-message-format.
 * The second kind sends how often its cups turn in a second, and the speed comes from the calibration of cups made since 2023. Its guide
 * shows 14 bytes: https://www.baranidesign.com/faq-articles/2026/6/23/meteowind-gen2-gt-allmeteo-via-akenza-integration-guide. Ours sends 12
 * that begin the same way. That is DEDUCED from five messages of 31 December 2026, in which every number made sense. The decoder in The
 * Things Network took them for something else and said 161 km/h.
 * Between buildings the wind can turn so much that its mean direction says nothing. Each message also says by how many degrees it varied, and
 * from where the strongest gust came, which stays much the same. So beyond `VARIES` degrees that one counts.
 */
const VARIES = 60, steady = (from, gust, varied) => (varied > VARIES ? gust : from) % 360;
export const meteowind = (up) => {
  const bytes = bytesOf(up, 10);
  if (bytes?.length === 10) { const [mean, more, ...ways] = bitsOf(bytes, [-11, 9, 9, -17, 9, 9, 7]); return [tenth(mean / 10), tenth((mean + more) / 10), steady(...ways)]; }
  if (bytes?.length !== 12 && bytes?.length !== 14) return undefined;
  const [mean, more, ...ways] = bitsOf(bytes, [-9, 12, 9, -25, 9, 9, 8]), speed = (turns) => (turns ? tenth(-0.00065 * turns * turns + 0.675 * turns + 0.2) : 0);
  return [speed(mean * 0.02), speed(mean * 0.02 + more * 0.1), steady(...ways)];
};

/**
 * The sensors by the ids that seite/pegel.js knows them by.
 *   device  the "End device ID" in The Things Network
 *   read    takes what it measured out of its `uplink_message`: centimeters of water, for a sensor that hangs over it centimeters down to it, or whatever seite/pegel.js can read. Null when the sensor says that it couldn't measure, undefined when the message has nothing
 *   apart   what comes sooner after the last one is left out, in milliseconds. The free plan writes a thousand times a day for all sensors together, and the letters of visitors need some of that. So each one gets as much as it needs: every message of the wind, because each has a gust of its own, but only every third one of the rain, which is counted up, so nothing of it gets lost
 *   range   only for a probe in the water: the lowest and the highest in centimeters that it can measure. What lies on these two or beyond is no height, but it does say that the last height no longer holds
 * The first one is a Dragino PS-LB, a probe that lies in the water of the cistern and feels its pressure, up to 5 m deep and by 1 cm wrong, so that one that lies dry may say a little more than 0.
 * It sends once an hour. https://wiki.dragino.com/docs/LoRaWAN-End-Node/flow-pressure-weight-sensors/ps-lb-ps-ls/
 * All are known from real messages of 31 December 2026.
 */
export const DEVICES = {
  arena: { device: "oelde-dragino-ps-01", read: ({ decoded_payload: said }) => said?.Water_deep_cm ?? undefined, range: [2, 500], apart: 54.5 * MINUTE },
  wehr: { device: "ldds75-001", read: ldds, apart: 29.5 * MINUTE },
  "luft-1": { device: "meteohelix001", read: helix, apart: 29.5 * MINUTE },
  "regen-1": { device: "meteorain-002", read: meteorain, apart: 29.5 * MINUTE },
  "wind-1": { device: "meteowind-001", read: meteowind, apart: 9.5 * MINUTE },
  "luft-2": { device: "meteohelix002", read: helix, apart: 29.5 * MINUTE },
  "regen-2": { device: "meteorain-003", read: meteorain, apart: 29.5 * MINUTE },
  "wind-2": { device: "meteowind-002", read: meteowind, apart: 9.5 * MINUTE },
  eiswiese: { device: "oelde-dragino-se01-03", read: soil, apart: 59.5 * MINUTE },
  benningloh: { device: "oelde-dragino-se01-04", read: soil, apart: 59.5 * MINUTE },
  moorwiese: { device: "oelde-dragino-se01-05", read: soil, apart: 59.5 * MINUTE },
};

/** What a sensor measured, null when it couldn't, or undefined when the message has nothing. `up` is its `uplink_message`. */
export function measured({ read, range }, up) {
  const said = up && read(up);
  if (said === null || !range) return said;
  if (typeof said !== "number") return undefined;
  return said > range[0] && said < range[1] ? tenth(said) : null;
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
  const value = measured(device, up);
  if (value === undefined) return left(`no measurement of ${name}`);
  // The network says when it heard the message. A repeated one can come late, and none comes from the future.
  const heard = Date.parse(up.received_at ?? said.received_at), at = Number.isFinite(heard) ? Math.min(heard, now) : now;
  try {
    const list = (await env.BRIEFKASTEN.get(keyFor(id), "json")) ?? [];
    if (at - (list.at(-1)?.[0] ?? -Infinity) < device.apart) return reply({ taken: false, why: "too soon after the last one" });
    // One of them says that the sensor can't measure any more, and more would only use up the storage.
    if (value === null && list.at(-1)?.[1] === null) return reply({ taken: false, why: "still out of reach" });
    await env.BRIEFKASTEN.put(keyFor(id), JSON.stringify([...list.filter(([t]) => t > at - SPAN), [at, value]]), { expirationTtl: KEPT });
  } catch (error) {
    // The storage says no when the free plan has nothing left for today. The next message comes soon.
    return left(error.message);
  }
  return reply({ taken: true });
}

export const pegel = {
  every: 300, keep: 900, optional: true,
  about: `Messstellen: eigene Sensoren für Wasserstand, Wetter und Bodenfeuchte in Oelde. Sie senden über das Funknetz <a href="https://www.thethingsnetwork.org/" rel="noopener">The Things Network</a> an diese Seite. Ihr Browser fragt nur diese Seite, das Funknetz erfährt nichts von Ihnen`,
  take,
  /** The last day of each gauge by its id: `[time, what it measured]`, the oldest first, with null from when on the sensor could not measure. Nobody else is asked, because the values lie here already. */
  load: async (get, now, notes, stored) => Object.fromEntries(await Promise.all(Object.keys(DEVICES).map(async (id) => [id, (await stored(id)) ?? []]))),
};
