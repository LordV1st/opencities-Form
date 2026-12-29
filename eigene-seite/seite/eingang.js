// The inbox at /eingang, for whoever runs the page: the letters that visitors sent, each with its photos and the spot on the map.
// Nothing on the map leads here. The password goes along with every question and is kept nowhere. What strangers wrote is only
// ever shown as text, and their pictures only as JPEG.
import { $, link, make } from "./bau.js";
import { keyOf, KINDS, noteOf, unpack, whenOf } from "./brief.js";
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
const count = (n) => (n === 1 ? "1 Foto" : `${n} Fotos`);

const show = (list) => {
  tell(list.length ? "" : "Noch keine Nachrichten.");
  $("letters").replaceChildren(...list.sort((a, b) => b.at - a.at).map((it) => {
    const li = make("li"), open = make("button", "Öffnen", { onclick: () => unfold(it, li, open) });
    li.append(make("h2", KINDS[it.kind].name), make("p", [whenOf(it.at), ...(it.photos ? [count(it.photos)] : []), it.spot].filter(Boolean).join(" · "), { className: "when" }), ...(it.start ? [make("p", it.start.length < 100 ? it.start : `${it.start} …`, { className: "start" })] : []), open);
    return li;
  }));
};
/** Takes a letter apart into its words and its pictures, each with its name, what it shows and its file. Nothing else of it stays in memory. */
const fetched = async (id) => {
  const { words, photos, map } = unpack(new Uint8Array(await (await ask(id)).arrayBuffer())), file = (bytes) => new Blob([bytes], { type: "image/jpeg" });
  return { words, photos: photos.length, pictures: [...photos.map((bytes, i) => [`foto-${i + 1}.jpg`, `Foto ${i + 1}`, file(bytes)]), ...(map ? [["karte.jpg", "Bild der Karte mit der Stelle", file(map)]] : [])] };
};
/** Shows all of a letter in place of its button. */
const unfold = async (it, li, open) => {
  open.disabled = true;
  try {
    const { words, photos, pictures } = await fetched(it.id), { text, email, spot } = words, links = pictures.map(([, , file]) => URL.createObjectURL(file)), row = make("div", "", { className: "row" }), shots = make("div", "", { className: "shots" });
    shots.append(...pictures.map(([, alt], i) => { const a = make("a", "", { href: links[i], target: "_blank" }); a.append(make("img", "", { src: links[i], alt })); return a; }));
    const load = make("button", "Herunterladen", { className: "lead", onclick: async () => {
      const files = await Promise.all(pictures.map(async ([name, , file]) => [name, new Uint8Array(await file.arrayBuffer())])), href = URL.createObjectURL(zipOf([["Angaben.txt", noteOf(words, { photos, time: it.at, home: location.origin })], ...files], it.at));
      make("a", "", { href, download: `oelde-post-${it.id}.zip` }).click();
      setTimeout(() => URL.revokeObjectURL(href), 60_000);
    } });
    row.append(load);
    if (spot?.view) row.append(Object.assign(link("Stelle auf der Karte", `/#${spot.view}`), { className: "button" }));
    if (email) row.append(make("a", `Antworten an ${email}`, { className: "button", href: `mailto:${email}` }));
    // The first press only asks, so that no letter is gone by mistake.
    const drop = make("button", "Löschen", { onclick: async () => {
      if (drop.textContent === "Löschen") { drop.textContent = "Wirklich löschen?"; return void setTimeout(() => { drop.textContent = "Löschen"; }, 5000); }
      drop.disabled = true;
      try { await ask(it.id, "DELETE"); li.remove(); links.forEach((href) => URL.revokeObjectURL(href)); tell("Gelöscht. In der Liste kann die Nachricht noch bis zu einer Minute auftauchen."); } catch (error) { drop.disabled = false; failed(error); }
    } });
    row.append(drop);
    li.querySelector(".start")?.remove();
    open.replaceWith(...(text ? [make("p", text, { className: "text" })] : []), ...(pictures.length ? [shots] : []), row);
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
