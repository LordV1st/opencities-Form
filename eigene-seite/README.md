# Oelde erkunden, die eigene Seite

Dieser Ordner macht aus der Karte von Oelde eine eigenständige Internetseite. Sie besteht aus Dateien und einem kleinen Programm für die Live-Daten und passt in das kostenlose Angebot von Cloudflare Pages. Sie setzt keine Cookies, zählt niemanden, und der Browser lädt nichts von anderen Seiten.

## Veröffentlichen

1. **Angaben eintragen.** `betreiber.beispiel.json` als `betreiber.json` kopieren und ausfüllen. Die Datei bleibt außerhalb von git. Was gebraucht wird, steht unten.
2. **Bauen:** `node eigene-seite/bauen.mjs --fertig`. Das Paket liegt danach in `.cache/eigene-seite/oelde-seite.zip`. Fehlt eine Angabe, bricht der Befehl ab und nennt sie. Er hält auch an, solange eine Quelle in `place.json` mit `unconfirmed` sagt, dass ihre Lizenz noch nicht bestätigt ist. Unter „Mehr“ steht ganz unten, welche Fassung zu sehen ist: die Nummer aus `version.json`, wann sie gebaut wurde und aus welchem Commit. Ein Plus dahinter heißt, dass noch nicht alles eingecheckt war. Für jede neue öffentliche Fassung die Nummer in `version.json` erhöhen.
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

Der Abschnitt „Standort und Blickrichtung“ im Datenschutzhinweis kam danach dazu. Er wurde am 27. Dezember 2026 mit GDPRGard geprüft und berichtigt.

Impressum und Datenschutzhinweis sind sorgfältig vorbereitete Entwürfe und keine Rechtsberatung. Vor dem Start sollte jemand mit Fachwissen darauf sehen. Betreibt die Stadt die Seite, kommen eine Erklärung zur Barrierefreiheit und die Freigabe durch ihre eigene Datenschutzstelle dazu.

## Nach einer Änderung an der Karte

1. Die scharfen Bodenkacheln müssen unter `.cache/ground/de/oelde/` liegen und die alten Karten und Luftbilder unter `.cache/past/de/oelde/`. Beides ist zu groß für git. Wie sie entstehen, steht in `BUILDING.md` unter „Sharp ground“ und „Old maps and photos“.
2. `npm run prepare-data -w site`
3. Bei neuen Straßen oder Haltestellen: `node eigene-seite/orte.mjs <Kartenauszug>.osm.pbf`. Das schreibt `orte.json`, die Liste für die Suche, und wendet `korrekturen.json` an. Danach den Befehl also auch laufen lassen, wenn sich nur dort etwas ändert. Die Tests vergleichen beide.
4. `node eigene-seite/bauen.mjs`
5. `node eigene-seite/pruefen.mjs handy`, danach dasselbe mit `quer`, `computer`, `standort`, `laden`, `tageszeit`, `tastatur`, `anhalten`, `foto`, `flug` und `himmel`. Bei neuen Ladesäulen, Bäumen oder Häusern auch `naeher`, das sagt, wo beim Entfernen von einer Säule etwas im Weg steht. `nah wind`, `nah solar` und `nah strom` sagen dasselbe für den Knopf „Heranzoomen“ jedes Windrads, jeder Solaranlage und jedes Strommasts. Der Befehl benutzt die Seite wie ein Besucher, macht Bilder und meldet Fehler, fremde Server, gespeicherte Daten und zu kleine Knöpfe. `tastatur` geht nur mit Tabulator, Eingabe und Escape über die Seite und meldet, wo jemand dabei seine Stelle verliert. Mit `GERAET=handy` davor läuft es am Smartphone, `tageszeit` auch. `mitfahren` fährt mit Zug, Bus und Auto, und `tv` sieht sich den TV-Modus an. `anhalten` prüft, ob nach „Bewegung anhalten“ wirklich nichts mehr auf der Karte weiterläuft und ob zu Fuß kurzes Tippen reicht.
6. Sieht die Innenstadt anders aus: `node eigene-seite/pruefen.mjs vorschau` und noch einmal bauen. Das erneuert das Bild, das beim Laden und bei geteilten Links erscheint.

## Live-Daten

Was sich laufend ändert, holt nicht der Browser beim Anbieter, sondern ein kleines Programm bei Cloudflare, `live/worker.js`. Es fragt jeden Anbieter für alle Besucher nur einmal, merkt sich die Antwort kurz und gibt sie unter `/live/NAME` weiter. So sieht kein Anbieter, wer die Karte benutzt. Der Datenschutzhinweis verspricht das, also darf nie etwas über einen Besucher in eine Frage an einen Anbieter.

**Eine Quelle dazunehmen:**

1. `live/NAME.js` anlegen und `{ every, keep, about, load }` ausgeben. Was die Felder bedeuten, steht in `live/quellen.js`, und `live/laden.js` ist ein Beispiel.
2. Sie in `live/quellen.js` eintragen. Der Datenschutzhinweis nennt sie dann von selbst, mit den Worten aus `about`.
3. In der Seite `follow("NAME", (stand) => …)` aus `seite/live.js` benutzen, mit `start()` beim Einschalten und `stop()` beim Ausschalten. Ist `stand.fresh` falsch, zeigt die Karte „keine aktuellen Daten“ und keine alten Werte.
4. Die Lizenz auf der Seite „Quellen“ nennen: in `sources` in `place.json` und in `USED` in `bauen.mjs`.

**Grenzen im kostenlosen Tarif** ([Cloudflare](https://developers.cloudflare.com/workers/platform/limits/), gelesen am 27. Dezember 2026): 100.000 Abfragen von Live-Daten am Tag, je Abfrage 10 Millisekunden Rechenzeit und 50 Fragen an Anbieter. Dateien zählen nicht mit, weil `_routes.json` das Programm nur für `/live/` startet. Ist die Zahl erreicht, fehlen bis Mitternacht UTC nur die Live-Daten, und es kostet nichts. Jedes Rechenzentrum von Cloudflare merkt sich seine eigene Antwort.

**Flugzeuge** kommen von [adsb.lol](https://www.adsb.lol/docs/open-data/api/), einem Netz von Freiwilligen mit eigenen Antennen (ODbL 1.0, gelesen am 28. Dezember 2026). Start und Ziel stehen in dessen offenem Verzeichnis (CC0).

- **Schlüssel:** Ohne ihn beantwortet adsb.lol je Adresse nur 500 Fragen am Tag, und die Adressen von Cloudflare teilt sich die Seite mit vielen anderen. Dann heißt es oft „Die Flugzeuge lassen sich gerade nicht abrufen.“ Der kostenlose Schlüssel von https://www.adsb.lol/mmb erlaubt 1.000, das reicht für gut 16 Stunden am Tag, in denen jemand zusieht. Er gehört bei Cloudflare unter Settings, Variables and Secrets als Secret mit dem Namen `ADSBLOL_KEY` hinein, für Production und Preview, und danach die Seite neu hochladen. Er steht nie in git, und `live/worker.js` schickt ihn nur an api.adsb.lol.
- **Wer nicht zu sehen ist:** Militärflugzeuge und alle, deren Halter das bei der US-Luftfahrtbehörde beantragt haben. Private Flugzeuge, Hubschrauber und Segelflugzeuge haben weder Namen noch Ziel, und unter 600 m Höhe fehlen sie ganz. So zeigt die Karte nicht, wohin jemand privat fliegt oder wo ein Rettungshubschrauber landet. Das steht unter „Daten und Genauigkeit“, und `flug.test.mjs` prüft es.
- **Start und Ziel** erscheinen nur, wenn das Flugzeug auch auf dieser Strecke liegt. Sonst steht dort „Ziel nicht bekannt“.
- **Fluggesellschaften:** `node eigene-seite/fluglinien.mjs` erneuert `live/fluglinien.json` (CC0). Einmal im Jahr genügt.
- **Handy zum Himmel halten:** Der Knopf steht nur auf Geräten, die man mit dem Finger bedient. Die Richtung kommt vom Kompass und kann um 10 Grad und mehr danebenliegen, die Neigung stimmt fast genau. Deshalb zählt ein Flugzeug bis 14 Grad neben der Mitte als getroffen, und ein Finger schiebt das Bild zur Seite.
- `node eigene-seite/pruefen.mjs flug` geht das Thema mit erfundenen Flügen durch, und `himmel` den Blick mit dem Handy. Ob Kompass und Neigung stimmen, zeigt nur ein echtes Handy draußen.

## Was wo steht

| Datei | Inhalt |
| --- | --- |
| `seite/index.html`, `karte.js`, `karte.css` | Die Karte mit Menü, Suche, Knöpfen, Hilfe und Spaziergang |
| `seite/blatt.js` | Das eine Blatt, in dem alles zu lesen ist: am Handy unten über der Karte, am Computer links. Es kennt den Weg zurück |
| `seite/themen.js`, `themen/` | Die Themen, die sich über die Karte legen lassen, eine Datei je Thema. Siehe „Ein neues Thema“ |
| `orte.json`, `orte.mjs` | Was die Suche findet: `[Name, Art, Breite, Länge, Abstand der Kamera]`, dahinter freiwillig `{ "until": letzter Tag, "info": Satz auf der Karte, "also": weitere Arten, etwa Altkleider, "street": Straße, wenn mehrere gleich heißen }`. Dinge ohne eigenen Namen, etwa Briefkästen und Spielplätze, heißen nach ihrer Straße, und mehrere dort nach ihrer Lage, etwa „(Nord)“. Welche Arten dazugehören, steht in `THINGS`. Parkplätze fehlen, wenn OpenStreetMap sie privat oder nur für Kunden nennt oder wenn dort nichts dazu steht und sie klein sind oder in einem Gewerbegebiet liegen. Private Leute stehen in `PRIVATE` und kommen nie hinein |
| `seite/orte.js` | Macht daraus die Einträge der Seite, sagt, in welchem Ort etwas liegt, und lässt weg, was inzwischen geschlossen ist |
| `seite/listen.js` | Welche Arten von Orten eine eigene Liste haben, etwa „Apotheken“. Jede Art aus `orte.json` braucht eine |
| `seite/ziele.js` | Die Ziele in der Liste, ihre Gruppe und ihr Blickwinkel. `words` sind weitere Namen für die Suche, und ein Ort mit so einem Namen steht dort nicht noch einmal. Mit `walk` hat ein Ziel eine eigene Stelle zum Loslaufen, wenn an der nächsten Straße ein Baum im Weg steht |
| `korrekturen.json` | Was auf der Karte nicht mehr stimmt: `geschlossen` nimmt ein Geschäft aus der Suche und sein Schild aus der Karte. Mit `until`, dem letzten Tag, geschieht das von selbst am Tag danach, und bis dahin steht der Tag auf der Karte des Geschäfts. `umbenannt` gibt einem Geschäft, einem Gebäude oder einem anderen Ort seinen richtigen Namen (`name` ist leer, wenn die Karte keinen hat; ein Gebäude braucht dann auch `kind` und `at`, damit die Suche es kennt), `umgezogen` nimmt einem Haus den alten Namen und zeigt in der Suche das neue, `neu` gibt einem nachgebauten Haus, das OpenStreetMap noch nicht kennt, Namen und Anschrift, damit es sich antippen und mit `kind` und `at` in der Suche finden lässt, `hinweise` zeigt einen Hinweis an einem Gebäude und in der Suche, `gesucht` nennt nachgebaute Gebäude, nach denen Leute suchen, die in `orte.json` aber fehlen, mit `kind`, `at` und in `words` anderen Wörtern dafür, und wenn die Karte sie nicht kennt, auch mit `address` und `website` (dafür muss `orte.mjs` nicht laufen, und ein Test sagt, wenn eines fehlt, außer bei bewohnten Denkmälern, die nicht hineindürfen), `ohneDach` nimmt ein Haus aus dem Solarpotenzial, wenn jemand das möchte, wie es der Datenschutzhinweis verspricht: nur `at` mit einer Stelle mitten auf einem farbigen Dach und `checked`, nie ein Name. Trifft die Stelle keine Fläche des Solarkatasters, bricht der Bau ab. `korrigieren.mjs` wendet die Datei an. Jeder Eintrag braucht eine Quelle und das Datum. Sagt OpenStreetMap es auch, kann er wieder weg |
| `baualter.json`, `baualter.mjs` | Alter der Wohnhäuser je 100-m-Feld aus dem Zensus 2022. Der Befehl schreibt die Datei neu, wie steht oben im Skript. Er nimmt die Felder, die die Karte zeichnet, also nach einer Änderung an `draws` in `place.json` neu laufen lassen, ebenso `wege.mjs` und `einwohner.mjs`. Die Daten gehören nur zu dieser Seite, OpenCities selbst zeigt keine solchen Angaben |
| `seite/alter.js` | Welche Zeit einem Feld die Farbe gibt, und die Farben selbst |
| `einwohner.json`, `einwohner.mjs` | Wie viele Menschen in jedem 100-m-Feld wohnen, aus dem Zensus 2022, für das Thema „Wo Oelde wohnt“. Der Befehl schreibt die Datei neu, wie steht oben im Skript. Felder mit höchstens 10 Menschen haben darin eine 0, damit die Zahl weder auf der Seite noch in der Datei steht, denn draußen ist dort oft nur ein Haus. Diese Grenze steht als `FEW` in `seite/einwohner.js` und als `few` in der Datei, also nach einer Änderung neu laufen lassen. `half` sagt, auf wie viel Prozent der Stadtfläche die Hälfte der Menschen wohnt |
| `seite/einwohner.js` | Die sechs Stufen mit ihren Farben, die Höhe der Säulen und die Worte der Infokarte |
| `wege.json`, `wege.mjs` | Wie lange der Weg zu Supermarkt, Apotheke, Drogerie, Hausarzt und Haltestelle dauert, zu Fuß, mit dem Rad, mit Bus oder Bahn und mit dem Auto, je 100-m-Feld aus der Nahversorgung von IT.NRW. Zur Haltestelle zählt das Land nur zu Fuß und mit dem Rad. Es veröffentlicht die Wege nur als farbige Karten, deshalb liest der Befehl die Farben an den Stellen, an denen laut Zensus jemand wohnt. Fehlt dort eine Farbe, bricht er ab. Wie er läuft, steht oben im Skript. `people` zählt je Ziel und Verkehrsmittel die Einwohner von Oelde in den sechs Zeiten, Einwohner einzelner Felder stehen nicht in der Datei |
| `seite/wege.js` | Die fünf Ziele, die vier Verkehrsmittel, die sechs Zeiten mit ihren Farben und der Satz mit den Anteilen |
| `gitter.mjs`, `seite/gitter.js` | Was `baualter.mjs`, `einwohner.mjs` und `wege.mjs` gemeinsam haben: die 100-m-Felder der Statistik lesen, auf die Karte legen und zeichnen |
| `plaene.json`, `plaene.mjs` | Bebauungspläne und Änderungen des Flächennutzungsplans aus den offenen Daten der Stadt, für das ganze Stadtgebiet. `NODE_USE_ENV_PROXY=1 node eigene-seite/plaene.mjs` schreibt die Datei in wenigen Sekunden neu. Sie ist ein Stand und keine Live-Abfrage, also vor jeder neuen Fassung der Seite einmal laufen lassen. Die Namen der Bearbeiter bleiben draußen. Der Browser lädt die Datei erst mit dem Thema oder der ersten Suche |
| `seite/plaene.js` | Wie ein Plan heißt, ob er gilt, was an einer Stelle übereinander liegt, und die Worte der Infokarte |
| `denkmale.json`, `denkmale.mjs` | Die 157 Denkmäler aus dem Denkmalverzeichnis des Landes mit unseren Texten, für das ganze Stadtgebiet. Der Befehl schreibt die Datei neu, wie steht oben im Skript. Der Dienst des Landes lehnt viele Rechenzentren ab, deshalb nimmt er die Antwort auch als Datei. Er meldet, was neu dazukam oder verschwunden ist. Bodendenkmäler vergröbert er. Um ein nachgebautes Denkmal liegt der Ring dort, wo sein Modell steht, deshalb nach jedem neuen oder versetzten Modell noch einmal laufen lassen. `model` in `denkmal-texte.json` nennt ein Modell, das neben dem Umriss des Landes steht, etwa eine Mauer. Dann schreibt der Befehl dazu, wo ein Tipp darauf zählt |
| `denkmal-texte.json` | Name und Text zu jedem Denkmal, **von Hand** geschrieben. Was die Felder bedeuten, steht am Anfang der Datei. Bewohnte Häuser (`home`) bekommen keinen Namen und keinen Text, der auf Menschen, eine Anschrift oder eine Straße zeigt, und stehen nicht in der Suche. Löscht die Stadt eins oder widerspricht ein Eigentümer, nimmt `"weg": true` das Denkmal von der Karte. Hat das Haus eines Eigentümers, der widerspricht, einen Namen auf der Karte, muss auch seine Anschrift aus `about.json` heraus und seine Nummer unter `private` in `place.json`, sonst zeigt die Karte die Anschrift wieder. Danach `denkmale.mjs` laufen lassen |
| `seite/denkmale.js` | Farben, Lichthöhen und Wörter der Denkmäler, und von wo die Karte auf eins schaut |
| `seite/fenster.js`, `seite/buehne.js` | Das Fenster für alles, was einzeln in 3D zu sehen ist, mit Name, Angaben und einem Satz zur Genauigkeit. Solange es offen ist, ruht die Karte. `stageIn` aus `buehne.js` gibt ihm Bild, Drehen, Zoomen und Tasten und räumt beim Schließen auf. `rundum.js` und `globus.js` stellen nur ihre Dinge hinein, und ein neues Fenster dieser Art macht es ebenso |
| `seite/rundum.js` | Zeigt in diesem Fenster ein 3D-Modell rundum, etwa ein Denkmal oder einen Fund. Es kennt nur Name, Modell und Text und lädt erst beim Öffnen. `model` ist ein Name aus `rundum/`, `file` die Adresse irgendeiner GLB-Datei, `facts` sind Zeilen aus Bezeichnung und Wert. Jedes Thema bekommt `lookAround` als dritten Wert in `card` und in den Helfern von `panel`. `spots` sind Stellen am Modell, die `punkte.js` erklärt |
| `seite/punkte.js`, `seite/fell.js` | Zwei Zugaben für `rundum.js`. `punkte.js` setzt Nummern auf ein Modell: Wer eine wählt, kommt nah heran und liest, was die Stelle kann, etwa das Geweih. `fell.js` lässt einem Säugetier Haare wachsen, wenn sein Modell sagt, wie lang sie sind und wohin sie liegen (`_FUR`) |
| `tiere.json`, `seite/tiere.js` | Zwölf Tiere zum Drehen, noch mit keinem Thema verbunden. Jede Stelle in `spots` hat einen Ort am Modell in Metern (`at`: Osten, oben, Süden), die beste Blickrichtung (`from`: Grad um das Modell und nach unten), die Breite des Ausschnitts in Metern (`wide`), einen kurzen Text und in `by` die Quellen, die ihn belegen. Was keine Quelle sagt, bleibt draußen. Kommt die Form aus einem Scan oder von einem anderen Modell, nennt `scan` dessen Urheber und Lizenz. `tiere.test.mjs` prüft, ob jede Nummer wirklich am Modell sitzt. Gebaut werden die Tiere in Blender, jedes mit einem Skript in `site/scripts/blender/`, das oben sagt, woher die Form kommt und wie es läuft: Reh, Eichhörnchen, Turmfalke, Graureiher und Hornisse von Grund auf (`tier_kit.py`, Federn aus `tier_feder.py`), Igel und Hirschkäfer aus Scans von Museen, Kohlmeise, Star und Schleiereule aus Scans (`tier_vogel.py`), das Rotkehlchen aus einem fertigen Modell und beim Tagpfauenauge nur die Flügel aus einem Scan |
| `seite/globus.js`, `seite/erdzeit.js`, `erdzeit.json`, `seite/erdzeit.webp`, `erdzeit.py` | Der Globus „Wo lag Oelde damals?“ mit Ländern und Meeren alle fünf Millionen Jahre bis vor 360 Millionen Jahren. `erdzeit.py` rechnet Bild und Weg aus dem Modell PALEOMAP und nennt oben die Quellen. `erdzeit.js` sagt in Worten, was zu einer Zeit gilt |
| `seite/tiefe.js` | Texte zum Fahrstuhl in die Tiefe: die Halte (`PARTS`), die Funde mit Herkunft und Lizenz (`FINDS`) und die Überschriften der Liste aller Schichten (`AGES`) |
| `rundum.json`, `rundum/`, `rundum.mjs` | Welche Denkmäler sich rundum ansehen lassen, je Nummer mit dem Namen des Modells, der Höhe in Metern, zu der das Heranholen im Fenster führt (`look`), der Himmelsrichtung, in die es schaut (`faces`), Breite und Höhe (`size`), der Höhe, in der es an einer Wand hängt (`up`), und einem Satz, was daran geschätzt ist. Besteht ein Denkmal aus mehreren Teilen, stehen sie unter `stations`, je mit Name, Modell und Lage, und die Karte zeigt den Teil, der angetippt wurde. `node eigene-seite/rundum.mjs <Modell aus Blender>-rundum.glb <Name>` packt ein Modell auf etwa ein Zehntel und legt es in den Ordner. Wie die Modelle in Blender entstehen, steht in `site/scripts/blender/README.md` |
| `dachsonne.json`, `dachsonne.mjs` | Wie viel Solarstrom jedes Dach in Oelde liefern könnte, aus dem Solarkataster NRW (Stand 09/2024, Laserscan von 2019). Der Befehl schreibt die Datei neu, wie steht oben im Skript. Die Kennungen der Häuser aus dem Liegenschaftskataster bleiben draußen. Lette und Sünninghausen sind schon dabei und erscheinen, sobald die Karte sie zeigt |
| `daecher.mjs` | Liest die Datei des Landes und färbt damit beim Bauen die Dächer der Karte. So passt es auch nach neuen Häusern noch. Der Bau sagt, wie viele Flächen des Landes keine Farbe bekommen, weil sie zu klein sind oder auf der Karte kein Dach haben |
| `dachseiten.mjs` | Entscheidet, welcher Teil eines Dachs welche Farbe bekommt. Eine Dachseite hat möglichst nur eine Farbe, und zwar die, die auf ihr überwiegt. Unterscheiden sich große Stücke, wird sie gerade geteilt, längs oder quer zur Traufe. Wie groß ein Stück dafür sein muss, steht oben im Skript |
| `seite/dach.js` | Die Farben für den Ertrag und die Wörter der Infokarte |
| `naturkalender.json`, `naturkalender.mjs` | Wann es rund um Oelde blüht, grünt und geerntet wird, 1976 und 2026, aus den Beobachtungen des Deutschen Wetterdienstes (CC BY 4.0). Jeder Termin ist die Mitte aller Orte im Umkreis von 60 km, denn die Notizen eines einzelnen Ortes fallen oft aus der Reihe. Der Befehl schreibt die Datei neu, wie steht oben im Skript. Beobachtet wird ehrenamtlich. Deshalb stehen weder Nummern noch Namen oder Lagen von Stationen in diesem Ordner oder auf der Seite, und das muss so bleiben |
| `seite/natur.js` | Welche Termine es gibt, wie viele Tage ein Jahr voraus war, und an welchem Tag die Karte was zeichnet. Fehlt ein Termin, zeichnet sie das Mittel der Jahre darum herum. Die Seite nennt so einen Tag nie |
| `hitze.json`, `hitze.mjs` | Wie heiß ein typischer und ein extremer Sommertag in Oelde wird und wohin nachts kühle Luft strömt, aus der Klimaanalyse NRW 2026 des Landes (Datenlizenz Zero). Der Befehl schreibt die Datei neu, wie steht oben im Skript |
| `klima.json`, `klima.mjs` | Wie warm jedes Jahr und jeder Monat seit 1881 in Oelde war, dazu Regen und ab 1951 heiße Tage, Frosttage und Tage mit Schnee, aus den Jahres- und Monatsrastern des Deutschen Wetterdienstes (CC BY 4.0). `node eigene-seite/klima.mjs` schreibt die Datei neu. Anfang Januar kommt so das letzte Jahr dazu |
| `hitze-lesen.js` | Schneidet Oelde aus den Dateien des Landes aus, die ganz Nordrhein-Westfalen enthalten. Läuft in einem Browser auf der Seite des Landes, weil dessen Server Rechenzentren nicht antwortet |
| `seite/klima.js` | Wo die Stelen auf dem Marktplatz stehen, was auf jeder zu sehen ist (Monate, Regen, Schnee, heiße Tage) und was die Seite aus den Jahren rechnet |
| `seite/hitze.js` | Stufen und Farben der Hitze, die beiden Uhrzeiten, die kühlen Orte und wie `hitze.json` gepackt ist |
| `muell-kalender.json`, `muell-lesen.mjs` | Der Entsorgungskalender der Stadt als Daten: welche Straße zu welchem Bezirk gehört und an welchen Tagen welche Tonne geleert wird. `node eigene-seite/muell-lesen.mjs <PDF> <Adresse der PDF> <Tag des Abrufs>` liest ihn aus der PDF. **Jedes Jahr neu**, sobald die Stadt den nächsten Kalender veröffentlicht. Übernommen werden nur Termine und Straßen, nicht Bilder und Texte |
| `muell.json`, `muell-fahrten.json`, `muell.mjs` | Dieselben Termine mit den Straßen der Karte, und in der zweiten Datei eine ausgedachte Fahrt je Bezirk. Sie lädt erst mit dem Thema, die erste auch für die Suche. Der Befehl schreibt beide in einer halben Minute neu, wie steht oben im Skript. Er nennt Straßen, die auf der Karte fehlen, und Häuser, die der Kalender auslässt. Hausnummern bleiben draußen |
| `seite/muell.js` | Bezirke, Tonnen, Farben und wie aus dem Kalender Termine und Sätze werden |
| `version.json` | Die Nummer der Fassung, die unter „Mehr“ steht |
| `haeuser.mjs` | Nimmt nachgebauten Häusern, die nur nach ihrer Adresse heißen, den Namen. Auf der Seite heißen sie „Haus“, wie es der Datenschutzhinweis verspricht. Weiß auch, welche Häuser bewohnte Denkmäler sind (`home` in `denkmal-texte.json`): Sie zeigen keine Anschrift, und ein Test hält sie aus der Suche. Nur Betriebe darin (`FIRM`) bleiben |
| `nachgebaut.mjs` | Sagt der Infokarte, ob ein Gebäude nachgebaut ist, und der Seite „Quellen“, wer die offenen Fotos dafür aufgenommen hat. Bei einem einzelnen Gebäude steht nie, woher die Bilder kamen. Kommt ein Foto von Wikimedia Commons dazu, dessen Fotograf in `PHOTOGRAPHERS` fehlt, bricht der Bau ab und nennt es. Er erkennt Fotografen am Titel des Fotos, deshalb bei neuen Fotos auf Commons nachsehen, ob Name und Lizenz stimmen |
| `seite/suche.js` | Wie die Suche Namen vergleicht, und wie sie Arten findet, auch zusammen mit einem Ort |
| `seite/laden.js` | Macht aus den Meldungen der Ladesäulen Sätze |
| `seite/live.js` | Fragt die Live-Daten ab, solange jemand sie ansieht |
| `live/` | Das Programm bei Cloudflare und seine Quellen, siehe „Live-Daten“ |
| `seite/wetter.js` | Macht aus den Messwerten von `live/wetter.js` das Wetter der Karte und die Wörter der Anzeige |
| `seite/wetterknopf.js` | Der Knopf unten links auf der Karte und sein Blatt: oben der Regler für die Tageszeit, darunter die Messwerte |
| `seite/foto.js` | Der Fotomodus: Rahmen über der Karte, Format, Licht, Auslöser und das fertige Bild. Er lädt erst, wenn ihn jemand öffnet |
| `seite/tv.js`, `programm.js` | Der TV-Modus: Die Karte fliegt von selbst von Halt zu Halt. `programm.js` ist die Liste der Halte mit Blick, Dauer, Thema und Licht. Siehe „TV-Modus“ |
| `seite/fahrten.js` | Womit man mitfahren kann, also die nächsten Züge und Busse ab Bahnhof und Autos auf der A2, und wie die Seite sie nennt. Das Thema „Mitfahren“ und der TV-Modus nehmen dieselbe Liste |
| `seite/bild.js` | Formate und Schrift der Fotos. Der Rahmen und das fertige Bild nehmen dieselbe |
| `seite/blick.js` | Rechnet aus, von wo die Karte auf ein Thema oder eine Liste schaut |
| `seite/licht.js` | Rechnet aus, wo die Sonne über Oelde steht, wann sie auf- und untergeht und wie dieses Licht heißt |
| `seite/tageszeit.js` | Welche Uhrzeit die Karte zeigt. Regler, Lichtknopf und Themen stellen sie nur hier um |
| `seite/unterwegs.js`, `strasse.js` | Zu Fuß: die kleine Karte und der Name der Straße |
| `seite/ortung.js` | Liest Standort, Kompass und Neigung des Handys. Alles bleibt auf dem Gerät |
| `seite/himmel.js`, `peilen.js` | Handy zum Himmel halten: Die Karte schaut, wohin das Handy zeigt, und nennt das Flugzeug dort. `peilen.js` rechnet nur. Beides lädt erst, wenn es jemand öffnet |
| `seite/impressum.html`, `datenschutz.html`, `quellen.html` | Die Texte. Angaben in doppelten Klammern füllt `bauen.mjs` |
| `figur/` | Die Figur zum Laufen, für Computer und als `figur-klein.glb` mit kleinerem Bild für Handys, und wie sie steht, läuft und springt. Sie ist selbst gemacht, weil die Figuren von opencities.dev nicht weiterverwendet werden dürfen: mit MakeHuman, wie die Passanten. Neu machen steht in `site/scripts/art/people/README.md`, ansehen geht mit `node eigene-seite/pruefen.mjs figur` |

## TV-Modus

„TV-Modus“ steht unter „Mehr“ und in der Suche. Für einen Bildschirm, den niemand bedient, etwa im Rathaus oder bei einem Fest, reicht die Adresse mit `#tv` am Ende. Dann läuft er sofort los, beginnt am Ende von vorn und lädt die Seite alle sechs Stunden neu, damit neue Fassungen ankommen. Ohne Netz versucht er es jede Minute wieder. Eine Runde dauert etwa neun Minuten.

- **Einen Halt ändern oder dazunehmen:** nur in `STOPS` in `programm.js`. Oben in der Datei steht, was die Felder bedeuten. Ein Ziel aus `ziele.js` braucht nur seinen Namen aus dem Link (`sight`) und einen Blick.
- **Für Bildschirme im Hochformat** hat ein Halt mit `tall` einen eigenen Blick, sonst nimmt er denselben.
- **Mit `ride`** steigt die Karte in den nächsten Zug (`train`), Bus (`bus`) oder ein Auto auf der A2 (`car`) und schaut nach der Hälfte vorn hinaus.
- Der Bildschirm bleibt an, solange der Browser das erlaubt. Wer weniger Bewegung eingestellt hat, sieht die Halte als stehende Bilder und ohne Mitfahrten.
- Es ist immer ein langer Sommertag, vom Morgen am ersten bis zum Abend am letzten Halt. Das Wetter von jetzt zeigt der TV-Modus nicht.

## Ein neues Thema

Neue Informationen bekommen keinen eigenen Knopf, sondern eine Kachel unter „Themen“. Es ist immer nur ein Thema an. So gehören Farben, Punkte und Legende eindeutig zusammen, und das Menü bleibt gleich, auch wenn es zwanzig Themen gibt.

1. Eine Datei `seite/themen/<id>.js` anlegen, am besten nach dem Vorbild von `wind.js`, und in `themen.js` in `THEMES` eintragen. Die Reihenfolge dort ist die Reihenfolge im Menü.
2. In `index.html` das Symbol als `<symbol>` ergänzen und den Text zu Herkunft und Genauigkeit als `<template id="about-<id>">`. Er erscheint beim Thema unter „Daten und Genauigkeit“, nicht in der Hilfe.
3. `node --test eigene-seite/*.test.mjs` sagt, was noch fehlt.

| Feld | Bedeutung |
| --- | --- |
| `id`, `name`, `short`, `line` | `id` steht auch im Link `#thema=wind`. `short` hat höchstens zehn Zeichen und steht auf dem Knopf unter der Suche, `line` in der Kachel am Computer |
| `group`, `icon`, `color` | Gruppe aus `GROUPS`, Symbol und Farbe der Kachel. Ein weißes Symbol muss darauf gut zu sehen sein |
| `words` | Andere Wörter, unter denen die Suche das Thema findet |
| `layer` | Der Teil der Karte, der dafür geladen sein muss, wie ihn `onLayer` nennt, oder `city`, wenn die Karte selbst reicht |
| `taps` | Womit die Karte sagt, dass jemand etwas davon angetippt hat, etwa `onSolar`. Dann kommt `card`. Hören mehrere Themen auf dasselbe, antwortet das eingeschaltete, und ist keines davon an, das erste im Menü |
| `live` | Freiwillig: die Quelle in `live/quellen.js`, ohne die es das Thema nicht gibt |
| `on(city)`, `off(city)` | Ein- und ausschalten. `on` darf Daten nachladen und gibt dann ein Promise zurück. `off` nimmt alles wieder von der Karte |
| `near(view, city)` | Wie gut das Thema zum Ausschnitt passt. Ab 0,5 erscheint es als Vorschlag unter der Suche, höchstens drei auf einmal |
| `panel(city, { refresh, next, visit, look })` | Der Inhalt des Blatts (`refresh({ top: true })` füllt es neu und zeigt es von oben, wenn etwas ganz anderes darin steht): `text`, `choices`, `pick` (eine Liste zum Aufklappen für eine Auswahl mit zu vielen Namen, die `choices` stehen dann daneben und brauchen ein `icon` und ein ganz kurzes Wort), `buttons`, `swatches` (kleine Knöpfe mit einer Farbe, fünf in einer Reihe, oder genau sechs), `legend` (Farbe oder Zeichen, Name, Wert), `items` (Meldungen mit Farbe, Titel und Zeile, `head` für eine Überschrift), `none` (es gibt gerade nichts, darum fehlt der Knopf zum nächsten), `note` (Text oder eine Liste mit Links) |
| Weitere Helfer von `panel` | `lookAround` zeigt ein Modell rundum, `globe(ago)` öffnet den Globus zu einer Zeit in Millionen Jahren, `open({ id, title, note, items })` legt eine Liste über das Blatt und `back()` nimmt sie weg, `hint` und `toast` sagen kurz etwas auf der Karte. Vorbild ist `tiefe.js` |
| `grab(find)` | Freiwillig: Jemand hat einen Fund in der Wand des Schachts angetippt |
| `card(thing, city, { visit })` | Die Infokarte zu etwas Angetipptem: `name`, `states` (Zeichen, Text, Wort) für das, was gerade gilt, `rows` aus Bezeichnung und Wert, `lines` für weitere Sätze, `bars` (Name, Zahl, Farbe) für einen Vergleich, `swings` (`caption`, `least` als kleinste Spanne, `list` aus `name`, `value`, `label`, `color` und `says`) für Abstände vom Üblichen, die nach oben und unten gehen, `table` (`caption`, `head`, `lines` aus `name` und `cells` mit `label` und `color`) für Werte in zwei Richtungen, `note`, `link` mit den Worten aus `linked`, `items` wie in `panel`, und klein darunter `foot`. `more` sind eigene Knöpfe wie `buttons` in `panel`. `visit(klein darunter `foot` und in `beside` die Knöpfe zum Vorigen und zum Nächsten. Mit `low: true` zeigt das Blatt am Handy zuerst nur die ersten Zeilen, wenn es auf der Karte mehr zu sehen gibt. `visit(id)` öffnet etwas anderes aus dem Thema |
| `start(city, refresh)`, `closed()` | Freiwillig, für Live-Daten: `start` läuft einmal, sobald der Teil der Karte da ist, `refresh` füllt Blatt und Infokarte neu, und `closed` sagt, dass die Infokarte zu ist. Abgefragt wird nur, solange jemand das Thema oder eine Infokarte ansieht. Vorbild ist `charge.js` |
| `close(thing)`, `visit(city, id)` | Freiwillig: das Wort für den Knopf der Infokarte, der nah heranführt, meist „Heranzoomen“, und der Blick darauf mit `pose` und `choose` wie in `next`. Gibt es bei Ladesäulen, Windrädern, Solaranlagen und Strommasten |
| `entries(city)`, `visit(city, id, room)` | Freiwillig: was die Suche im Thema findet (`name`, `kind`, `inside`), und der Blick darauf. `room()` sagt, wie viel von der Karte neben einer Infokarte mit `low: true` frei bleibt. Mit `standing` aus `seite/blick.js` zeigt der Blick dort etwas Hohes ganz. `visit` aus `panel` führt dorthin. `look()` aus `panel` zeigt nach einer Auswahl noch einmal, was auf der Karte liegt, so wie `over` beim Einschalten. `entries` darf Daten nachladen und gibt dann ein Promise zurück. Gibt `visit` statt `choose` ein `landed` zurück, läuft es erst nach dem Flug, für einen Blick, der danach mitfährt wie bei `muell.js`. Es bekommt `true`, oder `false`, wenn jemand die Karte unterwegs bewegt hat. Fährt das Ziel schon während des Flugs, ist `pose` eine Funktion, die den Blick von jetzt sagt, wie in `mit.js`. Am Handy geht das Blatt dann zu. Auch `visit` darf ein Promise zurückgeben, und nichts, wenn es nicht geht. Dann bleibt der Blick, wo er ist, und das Thema sagt mit `toast`, warum |
| `find(i, all)` | Nur für Flächen (`city.areas`): was unter der angetippten Fläche steht. `all` sind alle Flächen an dieser Stelle, die oberste zuerst. Hat die Seite selbst eine Fläche gewählt, fehlt es |
| `large(thing)` | Freiwillig, bisher nur bei einem Thema: Mitte, Breite und Höhe von etwas Großem, etwa einer Kirche. Der Knopf aus `close` zeigt es dann ganz und so nah wie möglich, und am Handy bleiben von der Infokarte so lange nur die ersten Zeilen. Sonst führt der Knopf dorthin, wohin `visit` führt |
| `things` | Freiwillig, bisher nur bei einem Thema: kleine Dinge auf der Karte, die sich auch antippen lassen, während das Thema aus ist. `start` gibt der Karte mit `city.things` ihre Orte, und `find` bekommt dann eines davon statt einer Nummer. `house(id)` sagt, ob ein angetipptes Gebäude dazugehört, und die Infokarte des Gebäudes zeigt dann beides. Vorbild ist `denkmal.js` |
| `find(tap)` | Bei Dächern (`city.roofs`): was unter dem Angetippten steht. Darf ein Promise zurückgeben |
| `panel` mit `gauge` | Freiwillig: Gläser, die sich füllen (`columns` aus `name` und `value`), mit einem Strich zum Vergleich (`line`), einem großen Text (`shown`) und einem Knopf daneben (`button`). Freiwillig sind `unit`, die Einheit statt Millimetern, `tint`, eine andere Farbe als die von Wasser, und `foot`, eine Zeile unter dem Strich. `pour` aus `panel` füllt sie weiter, ohne das Blatt neu zu machen, und schiebt mit einem zweiten Wert (`at`, `shown`) auch den Regler. Vorbilder sind `regen.js` und `tiefe.js` |
| `sky` aus `panel` | Freiwillig: zeigt Licht und Wetter eines anderen Tages (`when`, `air`, `name`, `icon`) und gibt beides mit `null` zurück. `taken` sagt, dass jemand etwas anderes gewählt hat. Beim Ausschalten des Themas geschieht das von selbst |
| `raise` | Bisher nur bei Flugzeugen: die Worte der Knöpfe, die `himmel.js` öffnen, `all` im Blatt und `one` auf der Infokarte. Sie stehen nur auf Geräten, die man in der Hand hält |
| `panel` mit `slider`, `now()` | Freiwillig, für Themen mit Stufen: `slider` ist ein Regler mit `label`, `steps` (je ein `name`), `at`, `change` und `marks`, den Stufen, die darunter stehen (je `at` und `name`). Freiwillig sind `shown`, ein genauerer Text als der Name der Stufe, `ways`, die Namen der beiden Knöpfe, `track`, die Farben der Schiene (je `at` und `color`), und `sides`, zwei Knöpfe zum Umschalten links und rechts vom Namen der Stufe statt „Früher“ und „Später“, wie im Naturkalender. Mit `below` steht er unter dem Text. `now()` gibt das Wort für den Knopf unter der Suche, solange das Thema an ist. Vorbild ist `zeit.js` |
| `over({ above, near, …Blick }, city)` | Der Blick beim Einschalten, damit das Thema gleich zu sehen ist: `above(1500)` steigt über derselben Stelle auf und schaut nach unten, `near(orte, 900)` zeigt die nächsten Orte zusammen, mit einer Höchstzahl und einer Neigung dahinter auch weniger und flacher. `null` lässt den Blick, wie er ist |
| `stays` | Freiwillig: das Thema bleibt beim Loslaufen an |
| `roomy` | Freiwillig: Am Handy bekommt das Blatt mehr Platz und bleibt immer gleich hoch, damit ein ganzer Absatz zu lesen ist, ohne es aufzuziehen. Vorbild ist `tiefe.js` |
| `moved(ride)`, `land` und `middle` aus `panel` | Nur beim Fahrstuhl: `moved` hört, wo die Kabine ist. `land()` beendet einen Flug der Karte, bevor die Kabine den Blick mitnimmt, und `middle()` sagt, wo die Mitte des freien Teils der Karte ist |
| `next(city, from, wanted)`, `more`, `mine` | Freiwillig: der Weg zum nächsten Windrad und die Beschriftung des Knopfs dafür, der von selbst im Blatt und auf der Infokarte steht. Mit `mine` zählt der Weg vom eigenen Standort, wenn er bekannt ist |

`node eigene-seite/bauen.mjs --ausblick` zeigt zusätzlich die Themen, die noch in Arbeit sind (`SOON` in `themen.js`). Für die öffentliche Seite bleibt das weg.

Am Handy öffnet das Blatt eines Themas nur mit seinen ersten Zeilen, damit die Karte zu sehen bleibt. Das Wichtigste gehört deshalb an den Anfang. Der Pfeil oder ein Wischen zieht es auf. Eine Liste aus „Orte“ verhält sich wie ein Thema: Sie löst das vorige ab, und ihre Orte stehen mit Nummern auf der Karte.

`--ohne=a2` lässt die A2 ganz weg, `--ohne=flug` die Flugzeuge und `--ohne=wetter` das Wetter: das Thema oder die Messwerte, die Abfrage bei Cloudflare und die Nennung in Hilfe, Datenschutz und Quellen. Texte, die nur dazu gehören, stehen in den Dateien zwischen `<!--nur a2-->` und `<!--/nur-->`. Das geht nur mit Quellen, bei denen `optional` steht, weil sonst nichts auf der Karte sie braucht. Ein anderer Name bricht den Bau ab. Beides zusammen heißt `--ohne=a2,wetter`.

## Texte auf der Karte

Damit neue Themen klingen wie die alten:

- **Erst der Nutzen, dann der Handgriff:** „Für Höhe, Leistung und Alter ein Windrad antippen.“ Das letzte Wort kommt als `TAP` aus `seite/bau.js`, denn am Computer heißt es „anklicken“.
- **Knöpfe sagen, was kommt:** „Nächstes Windrad“, nicht „Eins ansehen“.
- **Fehler sagen, was fehlt und was hilft:** „Dieses Thema konnte nicht geladen werden. Bitte noch einmal versuchen.“
- **Ein Wort für eine Sache:** antippen, Karte, Thema, Standort, Live-Status, Beispielfahrplan, außer Betrieb.
- **Anrede:** auf der Karte ohne „Sie“ und „du“, also „Bitte noch einmal versuchen.“ Impressum, Datenschutz und Quellen siezen.
- **Geschätztes heißt geschätzt.** Einzelheiten dazu gehören unter „Daten und Genauigkeit“ und nicht in den ersten Satz.

## Grenzen

- Cloudflare Pages nimmt 25 MiB pro Datei und 1.000 Dateien in einer Zip-Datei, mit Wrangler 20.000. Das Paket hat seit den Häusern nach Fotos und den Schulen etwa 1.100 und geht deshalb nur noch mit Wrangler.
- Cloudflare empfiehlt für neue Seiten inzwischen „Workers Static Assets“. Pages läuft weiter und ist für eine Zip-Datei der einfachere Weg.
- Die Busse fahren jeden Tag nach demselben Beispieltag. Das steht beim Thema „Busse und Bahn“, im Impressum und auf jeder Haltestellenkarte.
- Das Solarpotenzial ist eine Rechnung des Landes und keine Beratung. Das steht im Thema, auf jeder Infokarte und unter „Daten und Genauigkeit“ und muss dort bleiben. Die Seite nennt ein Dach nie „geeignet“ oder „ungeeignet“. Die Flächen liegen auf den vereinfachten Dächern der Karte. Modelle wie die Stadtkirche haben eigene Dächer, dort liegt die Farbe auf dem einfachen Dach darunter und kann verdeckt sein. Die Daten lädt die Karte erst mit dem Thema (etwa 1 MB).
- Das Wetter kommt von Stationen in 6 bis 33 km Entfernung und ist bis zu einer Stunde alt. Eine Station in Oelde gibt es nicht. Nach 75 Minuten ohne neue Meldung steht dort „Keine aktuellen Wetterdaten“, und die Karte zeigt wieder den üblichen Himmel. `node eigene-seite/pruefen.mjs wetter` zeigt die Karte in jedem Wetter mit erfundenen Werten.
- Die Flugzeuge fliegen auf der Karte in einem Fünftel ihrer Höhe und sind größer gezeichnet, damit sie zu sehen sind. Beim Loslaufen stehen sie so hoch, wie sie wirklich sind. Die Karte fragt jede Minute neu und lässt sie dazwischen geradeaus weiterfliegen. Eine Kurve erscheint deshalb erst mit der nächsten Meldung. Die Antennen hören nicht jedes Flugzeug, tief fliegende am wenigsten.
- Die Karte öffnet im Licht der Uhrzeit und geht mit der Uhr mit, bis jemand eine andere wählt: mit dem Regler hinter dem Knopf unten links in Schritten von 15 Minuten, oder mit dem Lichtknopf, der zwischen Tag, Abend und Nacht wechselt. „Jetzt“ führt zurück zur Uhr. Ein Thema oder eine Liste schaltet auf Tag, solange niemand selbst gewählt hat. Der Regler ändert nur das Licht. Das Datum ist immer heute, und Wetter, Busse, Züge und Autos bleiben bei der echten Uhrzeit. Die Sonne steht auf etwa ein halbes Grad richtig. Steht sie tiefer als etwa 45 Grad, kommen die Schatten von etwas weiter oben, sonst lägen sie bei tiefer Sonne über der ganzen Stadt. Dämmerung und Laternen sind nach Augenmaß eingestellt, und der Mond steht immer an derselben Stelle. `node eigene-seite/pruefen.mjs tageszeit` zieht den Regler und vergleicht ihn mit den Knöpfen und der Sonne.
- Die Zeitreise lädt ihre Bilder erst beim Einschalten, je Jahr und Ausschnitt etwa 0,3 bis 2 MB. Welche Jahre es gibt, steht in `places/de/oelde/past-years.json`, was die Seite dazu sagt, in `seite/themen/zeit.js`. Kommt ein Jahr dazu, gehören Tag des Flugs, Lücken und eine verlangte Nennung dort hinein. Das Luftbild von 1962 verlangt eine eigene Nennung, die am Thema, auf der Quellenseite und auf Fotos steht.
- Starkregen zeigt eine Hinweiskarte und keine Auskunft. Das Thema färbt kein Haus ein, nennt keine Gefahr für ein Haus und sagt auf jeder Infokarte, dass die Karte nur eine erste Orientierung ist. Der Haftungsausschluss des Bundesamts für Kartographie und Geodäsie ist unter „Daten und Genauigkeit“ verlinkt. All das muss dort bleiben. Am 10. August 2015 zeigt die Karte nur den Regen, weil nicht bekannt ist, wo damals Wasser stand. Die Bilder laden erst beim Einschalten, am Handy für die Innenstadt etwa 0,6 MB. `node eigene-seite/pruefen.mjs regen` geht das Thema durch.
- Der Hitzetag ist eine Rechnung des Landes und keine Messung. Der Nachmittag zeigt die gefühlte Temperatur, die Nacht die Temperatur der Luft. Beide haben eigene Farben, und kein Satz darf sie voneinander abziehen. Jede Zahl gilt für ein Feld von 25 mal 25 Metern und nie für ein Haus. Für die Nacht gibt es Zahlen nur dort, wo Häuser oder Betriebe stehen, deshalb nennt die Seite für kühle Orte nur den Nachmittag. Das Land schreibt 14 und 4 Uhr, die Seite 15 und 5 Uhr, weil im Juni Sommerzeit gilt. Die Daten lädt die Karte erst mit dem Thema (etwa 0,5 MB).
- Das Klima seit 1881 ist aus Wetterstationen ringsum berechnet und nicht in Oelde gemessen. Das steht im Thema und auf jeder Infokarte und muss dort bleiben. Jede Zahl ist das Mittel aller Felder von einem Kilometer, deren Mitte im Stadtgebiet liegt. Ein einzelner Ort kann davon abweichen, die Innenstadt liegt etwa 0,1 Grad darüber. Je Grad ist eine Stele einen Meter hoch, und der Boden steht für 6 Grad, sonst sähe man die Unterschiede kaum. Das Wasser im Glasrohr steht so hoch, wie es geregnet hat. Die Schneehaube ist nicht maßstäblich, das sagt die Seite. Die Stelen gibt es auf dem Marktplatz nicht wirklich, und wer läuft, geht durch sie hindurch. Der Ring passt zwischen den Brunnen und die Bäume. Wer dort etwas ändert, prüft ihn mit `node eigene-seite/pruefen.mjs klima`.
- Ein Foto zeigt, was der Rahmen zeigt, mit etwa 8 Millionen Bildpunkten, egal wie klein der Bildschirm ist. Es entsteht im Browser und verlässt das Gerät nicht, wie es im Datenschutzhinweis steht. Die Quellenangabe am unteren Rand muss auf jedem Bild bleiben, denn die Lizenzen der Karte verlangen sie. Namen, Nummern und Infokarten liegen über der Karte und kommen nicht mit aufs Bild. Verlangt ein neues Thema eine eigene Nennung, gibt es sie mit `onPhoto()` an, wie `seite/themen/zeit.js`.
- Der Knopf „Standort“ erscheint nur auf Geräten, die man mit dem Finger bedient, und braucht eine Adresse mit `https`. `_headers` erlaubt die Ortung nur der Seite selbst. iPhones fragen zusätzlich nach „Bewegung und Ausrichtung“, sonst dreht sich die Karte nur beim Gehen.
- Der Kompass zeigt nach magnetisch Nord. `ortung.js` rechnet 3,7 Grad dazu (World Magnetic Model 2025 für Oelde Anfang 2027). Der Wert wächst um etwa 0,15 Grad im Jahr.
- Die Bauleitpläne sind ein Stand aus den offenen Daten und keine Auskunft. Der Flächennutzungsplan selbst steht nicht darin, nur seine Änderungen, und bei wenigen kleinen Änderungen fehlt der Umriss. Die Texte und Pläne selbst sind nicht als offene Daten freigegeben, deshalb verlinkt die Karte sie nur.
- Die Denkmäler sind ein Stand aus dem Verzeichnis des Landes und keine Auskunft, rechtlich gilt die Liste der Stadt. Bodendenkmäler liegen absichtlich nur ungefähr, und das soll so bleiben. Friedhöfe und Gräber leuchten nicht, stehen nicht in der Suche und kommen beim „Nächsten Denkmal“ nicht vor. Vor jeder neuen Fassung der Seite einmal nachsehen, ob die Stadt etwas eingetragen oder gelöscht hat.
- Die Karte zeigt sechs Kilometer um die Innenstadt und alles bis 500 Meter hinter der Stadtgrenze. Dahinter liegen nur Gelände und Luftbild. Das steht unter `draws` in `place.json`.

## Kleine Änderungen

Für ein Schild, eine Bank, einen Spielplatz oder ein einzelnes Haus gibt es einen kurzen Weg. Er dauert in der Cloud ein bis zwei Minuten statt bis zu 25.

1. **Die Stelle beschreiben.** Schilder, Bänke, Zäune, Bäume und kleine Hügel kommen in eine Datei `places/de/oelde/extras/<name>.json`, siehe „Add a sign, a bench or a fence“ in `AGENTS.md`. Mit `find` lässt sich die Stelle suchen. Neue Arten dafür gehören auch in `seite/listen.js`. Ein 3D-Modell bekommt wie bisher Dateien in `models/` und `near/`. `scene.json` bleibt dabei unverändert, und kein anderes Skript muss noch einmal laufen, solange der Boden unter dem Modell gleich bleibt. Bringt es eine neue Quelle mit, braucht sie einen deutschen Eintrag in `USED` in `bauen.mjs`, sonst hält der Bau an und sagt es.
2. **Bauen, vergleichen und prüfen:**

   ```sh
   node eigene-seite/kurz.mjs --alt=/pfad/oelde-seite-vorige-fassung.zip --name=spielplatz --fertig --ohne=a2
   ```

   `--alt` ist die Fassung, die gerade veröffentlicht ist, als Zip-Datei oder ausgepackt. Kamen danach schon Änderungspakete, stehen sie mit Kommas dahinter: `--alt=voll.zip,oelde-schild.zip`. `--fertig` und `--ohne` müssen zu dieser Fassung passen. Der Befehl baut nur Oelde, vergleicht jede Datei, nennt die Stellen, an denen sich etwas geändert hat, lässt die Ortsprüfung und die Tests der Seite laufen und macht Bilder der ersten beiden Stellen, vorher und nachher. Steht ein Baum im Weg, gibt `--blick=51.8199,8.1434,0,60,0.45,2` eine andere Ansicht vor.
3. **Das Ergebnis lesen.** Der kurze Weg reicht nur, wenn das Programm der Seite gleich geblieben ist und jede Änderung zu einer bekannten Stelle gehört. Sonst sagt der Befehl, warum die volle Prüfung nötig ist, und endet mit einem Fehler. Das ist auch so, wenn ein Modell eines der knapp 600 Häuser ersetzt, von denen es keine amtliche Dachform gibt: Die Dachfarben der anderen kleinen Häuser dieser Art werden dann neu ausgelost, weil sie von ihrer Nummer in der Liste abhängen. Von den übrigen 97 Prozent hängt nichts anderes ab. Die Bilder schaut sich trotzdem jemand an.
4. **Das Änderungspaket** liegt als `.cache/eigene-seite/oelde-<name>.zip` bereit, mit seiner Prüfsumme daneben. Es enthält nur die neuen Dateien, dazu die Liste aller Dateien der fertigen Fassung mit SHA-256, die umbenannten und die wegfallenden Dateien und die Summe der Fassung, auf die es aufbaut. `LIESMICH.txt` darin beschreibt, wie man beides zusammensetzt. Ein Skript ist absichtlich nicht dabei.

Auch ein kleines Paket braucht vor dem Veröffentlichen eine eigene Freigabe.
