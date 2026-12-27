// What the networks report about each charging point on the map, through MobiData BW. The times are those of the reports.
import { FEEDS, numberOf } from "../../packages/opencities/src/builder/charging-feeds.mjs";

/** The whole of Oelde with a little around it, wider than the map so far. A test compares it with the stations. */
export const EDGES = { lat_min: 51.7536, lat_max: 51.9042, lon_min: 8.0571, lon_max: 8.2671 };
const HOME = "https://api.mobidata-bw.de/ocpdb/api";
const SAYS = { AVAILABLE: "free", CHARGING: "busy", BLOCKED: "busy", RESERVED: "busy", OUTOFORDER: "off", INOPERATIVE: "off" };
/** A feed that heard nothing for an hour is stuck. A point that said nothing for 30 days may have lost its connection. Milliseconds. */
const STUCK = 3_600_000, SILENT = 30 * 86_400_000;

/** Each point's last report by its number: what it said, when, and why it no longer counts, if so. */
export function reportsOf(locations, sources, now) {
  const heard = new Map(sources.items.map((s) => [s.uid, Date.parse(s.realtime_data_updated_at)])), out = {};
  for (const l of locations.items) for (const pool of l.charging_pool ?? []) for (const e of pool.evses ?? []) {
    const said = SAYS[e.status], at = Date.parse(e.status_last_updated), feed = heard.get(l.source);
    if (!said || !Number.isFinite(at)) continue;
    out[numberOf(e.evse_id)] = { said, at, ...(!(now - feed < STUCK) ? { old: "feed" } : now - at > SILENT ? { old: "point" } : {}) };
  }
  return out;
}

export const laden = {
  every: 60, keep: 600,
  about: `Ladesäulen: <a href="https://mobidata-bw.de/pages/datenschutz" rel="noopener">MobiData BW</a>, betrieben von der NVBW – Nahverkehrsgesellschaft Baden-Württemberg mbH, Rosensteinstraße 37B, 70191 Stuttgart`,
  async load(get, now) {
    // One after the other, and fewer than 500 entries at once. The service turns away whoever asks for more every minute.
    const locations = await get(`${HOME}/ocpi/3.0/locations?${new URLSearchParams({ ...EDGES, limit: "400", source_uids: FEEDS.join(",") })}`), sources = await get(`${HOME}/public/v1/sources`);
    return reportsOf(locations, sources, now);
  },
};
