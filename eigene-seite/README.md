# Oelde erkunden, die eigene Seite

Dieser Ordner macht aus der Karte von Oelde eine eigenständige Internetseite. Sie besteht nur aus Dateien, braucht keinen Server und passt in das kostenlose Angebot von Cloudflare Pages. Sie setzt keine Cookies, zählt niemanden und lädt nichts von anderen Seiten.

## Veröffentlichen

1. **Angaben eintragen.** `betreiber.beispiel.json` als `betreiber.json` kopieren und ausfüllen. Die Datei bleibt außerhalb von git. Was gebraucht wird, steht unten.
2. **Bauen:** `node eigene-seite/bauen.mjs --fertig`. Das Paket liegt danach in `.cache/eigene-seite/oelde-seite.zip`. Fehlt eine Angabe, bricht der Befehl ab und nennt sie.
3. **Prüfen:** `node eigene-seite/zeigen.mjs` öffnet die Seite auf dem eigenen Rechner unter http://localhost:4100.
4. **Hochladen,** am besten am Computer:
   - Bei [Cloudflare](https://dash.cloudflare.com/sign-up) kostenlos anmelden.
   - „Workers & Pages“ öffnen, dann „Create application“, „Get started“ und „Drag and drop your files“.
   - Einen Namen eingeben. Aus `oelde-erkunden` wird die Adresse `oelde-erkunden.pages.dev`, wenn sie noch frei ist.
   - Die Zip-Datei in das Feld ziehen und „Deploy site“ wählen.
5. **Adresse eintragen.** Die fertige Adresse kommt als `adresse` in `betreiber.json`. Nach einem zweiten Bauen und Hochladen zeigt ein geteilter Link auch ein Bild der Stadt. Wer den Namen schon kennt, trägt die Adresse vor dem ersten Bauen ein und spart sich das.

Für eine neue Fassung im Projekt „Create a new deployment“ wählen und „Production“ einstellen. Ältere Fassungen bleiben bei Cloudflare erhalten, und ein Klick holt sie zurück.

Mit der Kommandozeile geht es auch: `npx wrangler pages project create` und danach `npx wrangler pages deploy .cache/eigene-seite/oelde`.

**„Web Analytics“ bei Cloudflare ausgeschaltet lassen.** Der Datenschutzhinweis sagt, dass die Seite keine Analysedienste nutzt.

## Szenen zum Eintauchen

Von der Karte geht es in einzelne 3D-Szenen: anfliegen, eintauchen, umhergehen, Dinge anstoßen und zurück. Die Umgebung ist eine Aufnahme aus Fotos (Gaussian Splatting, gezeichnet mit [Spark](https://github.com/sparkjsdev/spark)), und was sich bewegt, ist ein gewöhnliches 3D-Modell.

- **Liste:** `szenen.json`. `at`, `camera` und `facing` liegen auf der Karte. `start`, `room` (wo man gehen kann), `blocks` (was im Weg steht) und `swing` sind Meter in der Szene, als `[x, z]`.
- **Dateien:** `.cache/szenen/<files>/`, zu groß für git. `szene-lod.bin` und ihre Teile sind höchstens etwa 1,4 MB groß, weil Cloudflare keine Teilabrufe beantwortet. Dazu kommen `rasen.jpg` und `himmel.jpg`.
- **Testszenen** tragen `"sample": true`. Nur `node eigene-seite/bauen.mjs --probe` nimmt sie mit. Die öffentliche Seite bekommt sie nie, und ohne Szene lädt sie auch das Programm dafür nicht.
- **Speicher:** Solange eine Szene offen ist, ruht die Karte und gibt ihre großen Bilder frei. Beim Zurückgehen gibt die Szene alles zurück.
- Wer auf einem Gerät zu wenige Bilder pro Sekunde bekommt, sieht nach ein paar Sekunden weniger Bildpunkte und weniger Einzelheiten. In einer Testszene steht oben rechts, wie schnell es läuft.

## Angaben zum Betreiber

| Feld | Bedeutung |
| --- | --- |
| `name`, `strasse`, `ort`, `email` | Pflicht. Eine Anschrift, unter der Post ankommt, kein Postfach |
| `betreiberart` | Pflicht: `privat`, `verein` oder `stadt`. Daraus wird der Satz, ob es ein Angebot der Stadt ist |
| `postfach` | Ein Satz, bei wem das E-Mail-Postfach liegt, etwa „Unser Postfach liegt bei der Beispiel GmbH, Beispielstadt.“ Bei Outlook.com setzt `bauen.mjs` ihn selbst ein |
| `telefon` | Freiwillig, solange die Seite privat, kostenlos und ohne Werbung ist. Sonst gilt § 5 DDG, und neben der E-Mail braucht es einen zweiten schnellen Weg, etwa eine Telefonnummer |
| `vertreten`, `register` | Für einen Verein oder die Stadt: wer sie vertritt, und wo sie eingetragen ist |
| `datenschutzbeauftragte` | Für die Stadt, und für einen Verein, der eine solche Stelle hat |
| `verantwortlich` | Nur wenn später eigene Berichte oder Nachrichten dazukommen (§ 18 Abs. 2 MStV): Name und Anschrift |
| `adresse` | Die Internetadresse der Seite, etwa `https://oelde-erkunden.pages.dev` |

**Wann die Rechtstexte zu ändern sind:**

- Es kommen Werbung, Spenden, Verkauf, ein Formular, ein Zähler oder eingebundene Inhalte dazu.
- Die Seite zieht zu einem anderen Hoster, oder das Postfach zu einem anderen Anbieter.
- Die Karte zeigt neue Angaben zu Betrieben oder Personen, etwa Telefonnummern.
- Sie bekommt eine eigene Adresse statt `pages.dev`. Dann lässt sich „Network Error Logging“ bei Cloudflare ausschalten, und der Abschnitt dazu im Datenschutzhinweis entfällt.
- Cloudflare ändert seinen Vertrag oder seine Datenschutzerklärung, oder der Europäische Gerichtshof hebt das EU-US Data Privacy Framework auf (Rechtssache C-703/25 P).

Zuletzt geprüft am 27. Dezember 2026 gegen § 5 DDG, § 18 MStV, Art. 13 und 14 DSGVO, § 25 TDDDG und den Vertrag von Cloudflare zur Auftragsverarbeitung (Fassung 6.4).

Impressum und Datenschutzhinweis sind sorgfältig vorbereitete Entwürfe und keine Rechtsberatung. Vor dem Start sollte jemand mit Fachwissen darauf sehen. Betreibt die Stadt die Seite, kommen eine Erklärung zur Barrierefreiheit und die Freigabe durch ihre eigene Datenschutzstelle dazu.

## Nach einer Änderung an der Karte

1. Die scharfen Bodenkacheln müssen unter `.cache/ground/de/oelde/` liegen. Sie sind zu groß für git. Wie sie entstehen, steht in `BUILDING.md` unter „Sharp ground“.
2. `npm run prepare-data -w site`
3. Bei neuen Straßen oder Haltestellen: `node eigene-seite/orte.mjs <Kartenauszug>.osm.pbf`. Das schreibt `orte.json`, die Liste für die Suche.
4. `node eigene-seite/bauen.mjs`
5. `node eigene-seite/pruefen.mjs handy`, danach dasselbe mit `quer` und `computer`. Der Befehl benutzt die Seite wie ein Besucher, macht Bilder und meldet Fehler, fremde Server, gespeicherte Daten und zu kleine Knöpfe.
6. Sieht die Innenstadt anders aus: `node eigene-seite/pruefen.mjs vorschau` und noch einmal bauen. Das erneuert das Bild, das beim Laden und bei geteilten Links erscheint.

## Was wo steht

| Datei | Inhalt |
| --- | --- |
| `seite/index.html`, `karte.js`, `karte.css` | Die Karte mit Suche, Knöpfen, Hilfe und Spaziergang |
| `seite/ziele.js` | Die Ziele in der Liste und ihr Blickwinkel |
| `seite/suche.js` | Wie die Suche Namen vergleicht |
| `seite/impressum.html`, `datenschutz.html`, `quellen.html` | Die Texte. Angaben in doppelten Klammern füllt `bauen.mjs` |
| `figur/` | Die Figur zum Laufen. Sie ist selbst gemacht, weil die Figuren von opencities.dev nicht weiterverwendet werden dürfen |

## Grenzen

- Cloudflare Pages nimmt 25 MiB pro Datei und 1.000 Dateien in einer Zip-Datei, mit Wrangler 20.000. Das Paket hat etwa 890.
- Cloudflare empfiehlt für neue Seiten inzwischen „Workers Static Assets“. Pages läuft weiter und ist für eine Zip-Datei der einfachere Weg.
- Die Busse fahren jeden Tag nach demselben Beispieltag. Das steht in der Hilfe, im Impressum und auf jeder Haltestellenkarte.
- Lette und Sünninghausen liegen knapp außerhalb der Karte. Die Suche sagt das.
