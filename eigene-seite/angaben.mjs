// What the map knows about shops and other places beside their name: address, website and opening hours. `bauen.mjs` puts it
// into the list for the search and onto the cards of buildings.

/** "2 Lange Straße" is written the other way round here. */
export const turned = (address) => address?.replace(/^(\d+\s?[a-z]?(?:(?:[-–]|, )\d+\s?[a-z]?)*) (.+)$/i, "$2 $1");
const apart = ([a, b], [c, d]) => Math.hypot(a - c, (b - d) * Math.cos((a * Math.PI) / 180)) * 111320;
/** Only what is known. */
const known = (all) => Object.fromEntries(Object.entries(all).filter(([, value]) => value));

/** Gives the places of `orte.json` what the map says about the shop of the same name at the same spot, or about the building that bears the name. A name that fits twice says nothing. */
export function informed(orte, shops, buildings) {
  const only = (list) => (list.length === 1 ? list[0] : {});
  return orte.map((entry) => {
    const [name, kind, lat, lon, far, more] = entry, called = (it) => it.name === name;
    const shop = only(shops.filter((s) => called(s) && apart(s.at, [lat, lon]) < 30)), house = orte.filter(([other]) => other === name).length === 1 ? only(buildings.filter(called)) : {};
    const found = known({ address: turned(shop.address ?? house.address), website: shop.website ?? house.website, hours: shop.hours ?? house.hours });
    return Object.keys(found).length ? [name, kind, lat, lon, far, { ...more, ...found }] : entry;
  });
}
