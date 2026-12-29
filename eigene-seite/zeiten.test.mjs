import assert from "node:assert/strict";
import test from "node:test";
import { informed, turned } from "./angaben.mjs";
import { holiday, hoursNow, opening, routeTo } from "./seite/zeiten.js";

/** A moment in Oelde, in winter. */
const at = (day, time) => Date.parse(`${day}T${time}:00+01:00`);
test("a card says today's hours, and when a shop opens again", () => {
  const shop = "Mo,Tu,Th,Fr 08:00-13:00,14:00-18:30; We 08:00-13:00; Sa 08:30-13:00";
  assert.equal(hoursNow(shop, at("2026-12-29", "10:00")), "Dienstag 8:00 bis 13:00 und 14:00 bis 18:30 Uhr");
  assert.equal(hoursNow(shop, at("2026-12-29", "19:00")), "Jetzt geschlossen, morgen ab 8:00 Uhr");
  assert.equal(hoursNow(shop, at("2027-01-10", "12:00")), "Heute geschlossen, morgen ab 8:00 Uhr");
  assert.equal(hoursNow(shop, at("2027-01-09", "15:00")), "Jetzt geschlossen, Montag ab 8:00 Uhr");
  // Hours that touch are one, and past midnight they belong to the evening before.
  assert.equal(hoursNow("Sa 10:30-15:00, 15:00-16:00, 16:00-23:00", at("2027-01-09", "12:00")), "Samstag 10:30 bis 23:00 Uhr");
  const bar = "Mo-Th 10:00-23:00; Fr 09:00-03:00; Sa 10:00-03:00; Su 10:00-23:00";
  assert.equal(hoursNow(bar, at("2027-01-09", "01:30")), "Noch bis 3:00 Uhr geöffnet");
  assert.equal(hoursNow(bar, at("2027-01-09", "04:00")), "Samstag 10:00 bis 3:00 Uhr");
  assert.equal(hoursNow("Su 09:00-13:00", at("2027-01-10", "14:00")), "Jetzt geschlossen, nächsten Sonntag ab 9:00 Uhr");
  assert.equal(hoursNow("24/7", at("2026-12-25", "12:00")), "Rund um die Uhr geöffnet");
  assert.equal(hoursNow("Mo-Fr 07:00-24:00", at("2027-01-08", "12:00")), "Freitag 7:00 bis 24:00 Uhr");
});
test("on holidays a card doesn't claim the hours of an ordinary day", () => {
  assert.equal(hoursNow("Mo-Sa 08:00-20:00", at("2027-01-01", "12:00")), "Heute ist Neujahr. Dann gelten oft andere Zeiten.");
  assert.equal(hoursNow("Mo-Sa 08:00-20:00", at("2026-12-31", "10:00")), "Donnerstag 8:00 bis 20:00 Uhr. An Silvester schließen viele früher.");
  assert.equal(hoursNow("Mo-Sa 08:00-20:00", at("2026-12-31", "21:00")), "Jetzt geschlossen, Samstag ab 8:00 Uhr");
  // As the calendars of 2026 and 2027 have them.
  for (const [day, name] of [["2026-04-03", "Karfreitag"], ["2026-04-06", "Ostermontag"], ["2027-03-26", "Karfreitag"], ["2027-03-29", "Ostermontag"], ["2027-05-06", "Christi Himmelfahrt"], ["2027-05-17", "Pfingstmontag"], ["2027-05-27", "Fronleichnam"], ["2027-11-01", "Allerheiligen"]]) assert.equal(holiday(day), name, day);
  assert.equal(holiday("2027-01-04"), undefined);
});
test("hours that nobody can be sure of are left out", () => {
  for (const text of [undefined, "09:00+", "Mo-Fr", "Tu-Fr 10:00-17:00; Sa[1] 09:00-13:00"]) assert.equal(opening({ hours: text }), null);
  assert.equal(opening({ hours: "24/7", from: "oelde.de" }).foot, "Zeiten laut oelde.de, vielleicht veraltet");
});
test("the way to a place opens the map app of the phone", () => {
  const spot = { at: [51.8256, 8.14338], name: "Pott's (Brauhaus) & Co" }, iphone = (os) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${os} like Mac OS X) AppleWebKit/605.1.15`;
  assert.equal(routeTo(spot, iphone("18_7")), "https://maps.apple.com/directions?destination=51.825600,8.143380");
  assert.equal(routeTo(spot, iphone("17_6")), "https://maps.apple.com/?daddr=51.825600,8.143380");
  assert.equal(routeTo(spot, iphone("18_3")), "https://maps.apple.com/?daddr=51.825600,8.143380");
  assert.match(routeTo(spot, "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15"), /directions/);
  assert.equal(routeTo(spot, "Mozilla/5.0 (Linux; Android 16; Pixel 9)"), "geo:51.825600,8.143380?q=51.825600,8.143380(Pott's%20Brauhaus%20%26%20Co)");
  assert.equal(routeTo(spot, "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), null);
});
test("places get the address, website and hours of the shop at the same spot", () => {
  const orte = [["Bäcker", "Bäckerei", 51.82, 8.14, 130], ["Bäcker", "Bäckerei", 51.86, 8.08, 130, { street: "Dorfstraße" }], ["Bad", "Schwimmbad", 51.83, 8.14, 190], ["Halle", "Sport", 51.81, 8.12, 190]];
  const [first, second, bath, hall] = informed(orte, [{ name: "Bäcker", at: [51.86001, 8.08001], address: "2a Lange Straße", hours: "Mo 08:00-12:00" }], [{ name: "Bad", address: "Weitkampweg 1", website: "https://example.org" }, { name: "Halle", address: null }]);
  assert.deepEqual(first, orte[0]);
  assert.deepEqual(second[5], { street: "Dorfstraße", address: "Lange Straße 2a", hours: "Mo 08:00-12:00" });
  assert.deepEqual(bath[5], { address: "Weitkampweg 1", website: "https://example.org" });
  assert.deepEqual(hall, orte[3]);
  assert.deepEqual(["9-15 Industriestraße", "Am Markt 3", undefined].map(turned), ["Industriestraße 9-15", "Am Markt 3", undefined]);
});
