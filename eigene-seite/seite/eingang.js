// The inbox at /eingang, for whoever runs the page: the letters that visitors sent, each with its photos and the spot on the map.
// Nothing on the map leads here. The password goes along with every question and is kept nowhere. What strangers wrote is only
// ever shown as text, and their pictures only as JPEG.
import { $, link, make } from "./bau.js";
import { keyOf, KINDS, noteOf, unpack } from "./brief.js";
import { zipOf } from "./zip.js";

let key = "";
const tell = (text) => { $("told").textContent = text; };
const ask = async (path, method = "GET") => {
  const answer = await fetch(`/post/${path}`, { method, headers: { Authorization: key } });
  if (!answer.ok) throw Object.assign(new Error(`${answer.status}`), { status: answer.status });
  return answer;
};
/** Why something didn't work, in words that help. */
const WHY = {
  401: "Dieses Passwort stimmt nicht.", 404: "Diese Nachricht ist nicht mehr da.", 429: "Zu viele falsche Versuche. In einer Stunde geht es wieder.",
  503: "Der Eingang ist noch nicht eingerichtet, oder der Speicher bei Cloudflare antwortet gerade nicht. Wie man ihn einrichtet, steht in README.md unter „Der Eingang für Nachrichten“.",
};
const failed = (error) => { console.warn(error); tell(WHY[error.status] ?? "Keine Verbindung. Bitte noch einmal versuchen."); };
const when = (time) => `${new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Berlin" }).format(time)} Uhr`;
const count = (n) => (n === 1 ? "1 Foto" : `${n} Fotos`);

const show = (list) => {
  const have = $("letters").childElementCount;
  tell(list.length || have ? "" : "Noch keine Nachrichten.");
  $("letters").replaceChildren(...[...list].sort((a, b) => b.at - a.at).map((it) => {
    const li = make("li"), inside = make("div"), open = make("button", "Öffnen", { onclick: () => unfold(it, li, inside, open) });
    li.append(make("h2", KINDS[it.kind]), make("p", [when(it.at), ...(it.photos ? [count(it.photos)] : []), it.spot].filter(Boolean).join(" · "), { className: "when" }), ...(it.start ? [make("p", it.start.length < 100 ? it.start : `${it.start} …`, { className: "start" })] : []), open, inside);
    return li;
  }));
};
/** Fetches a letter and shows all of it. */
const unfold = async (it, li, inside, open) => {
  open.disabled = true;
  try {
    const letter = unpack(new Uint8Array(await (await ask(it.id)).arrayBuffer())), { words: { text, email, spot }, photos, map } = letter;
    const pictures = [...photos.map((bytes, i) => [`foto-${i + 1}.jpg`, bytes, `Foto ${i + 1}`]), ...(map ? [["karte.jpg", map, "Bild der Karte mit der Stelle"]] : [])], shots = make("div", "", { className: "shots" }), row = make("div", "", { className: "row" });
    for (const [, bytes, alt] of pictures) { const href = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" })), a = make("a", "", { href, target: "_blank" }); a.append(make("img", "", { src: href, alt })); shots.append(a); }
    const load = make("button", "Herunterladen", { className: "lead", onclick: () => {
      const file = zipOf([["Angaben.txt", noteOf(letter, { time: it.at, home: location.origin })], ...pictures.map(([name, bytes]) => [name, bytes])], it.at), href = URL.createObjectURL(file);
      make("a", "", { href, download: `oelde-post-${it.id}.zip` }).click();
      setTimeout(() => URL.revokeObjectURL(href), 60_000);
    } });
    row.append(load);
    if (spot) row.append(Object.assign(link("Stelle auf der Karte", `/#${spot.view || `blick=${spot.at.join()},0,170,1.20,0`}`), { className: "button" }));
    if (email) row.append(make("a", `Antworten an ${email}`, { className: "button", href: `mailto:${email}` }));
    // The first press only asks, so that no letter is gone by mistake.
    const drop = make("button", "Löschen", { onclick: async () => {
      if (drop.textContent === "Löschen") { drop.textContent = "Wirklich löschen?"; return void setTimeout(() => { drop.textContent = "Löschen"; }, 5000); }
      drop.disabled = true;
      try { await ask(it.id, "DELETE"); li.remove(); tell("Gelöscht. In der Liste kann die Nachricht noch bis zu einer Minute auftauchen."); } catch (error) { drop.disabled = false; failed(error); }
    } });
    row.append(drop);
    li.querySelector(".start")?.remove(); open.remove();
    inside.replaceChildren(...(text ? [make("p", text, { className: "text" })] : []), ...(pictures.length ? [shots] : []), row);
    load.focus();
    tell("");
  } catch (error) { open.disabled = false; failed(error); }
};
$("enter").onsubmit = async (e) => {
  e.preventDefault();
  key = keyOf($("key").value);
  tell("Wird geöffnet …");
  try { const { letters } = await (await ask("alle")).json(); $("enter").hidden = true; $("key").value = ""; show(letters); } catch (error) { failed(error); }
};
