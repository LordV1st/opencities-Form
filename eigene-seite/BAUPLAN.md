# Der Bauplan der Karte

Welcher Befehl liest welche Daten von Oelde, was schreibt er, und in welcher Reihenfolge müssen sie laufen? Bisher stand das nur verstreut in Texten. Jetzt steht es in `bauplan.json`, als Liste von 87 Schritten, und `bauplan.mjs` beantwortet damit Fragen. Der Plan baut selbst nichts und ändert nichts an der Karte.

```sh
node eigene-seite/bauplan.mjs                                # alle Schritte in ihrer Reihenfolge
node eigene-seite/bauplan.mjs nach traffic-counts.json       # was neu laufen muss, wenn sich diese Datei ändert
node eigene-seite/bauplan.mjs nach scene.json#hills          # dasselbe für einen Teil einer Datei, hier das Gelände
node eigene-seite/bauplan.mjs seit origin/main               # dasselbe für alles, was der eigene Zweig ändert
node eigene-seite/bauplan.mjs messen walls                   # führt einen Schritt in einer Kopie aus und vergleicht ihn mit dem Plan
```

## Was man darüber wissen muss

- **Die Reihenfolge der Liste ist die Reihenfolge des Baus.** Ein Test prüft, dass kein Schritt etwas liest, das erst ein späterer schreibt. Ausnahmen stehen mit ihrem Grund unter `early`.
- **`scene.json`, `place.json`, `extras/` und Dateien mit Handarbeit darin zählen in Teilen,** etwa `scene.json#roads`, weil mehrere Schritte verschiedene Teile davon schreiben.
- **Die Antwort ist vorsichtig.** Ändert sich der Boden an einer Stelle, nennt der Befehl alle Modelle, denn jedes misst seine Höhe am Boden. Meist reicht dann, was in der Nähe steht.
- **Die zwei Schritte „einmal“** nennt er nie. Sie haben die Karte angelegt, und ein neuer Lauf würde spätere Arbeit überschreiben.
- **Was er nicht sieht:** Änderungen am Programm des Baus in `packages/opencities/src/builder`. Bei den Skripten, die ein Modell zeichnen oder Daten der Seite schreiben, sieht er sie.
- **`messen`** arbeitet in einer Kopie und lässt die Karte, wie sie ist. Downloads in `.cache/` teilt sie mit dem Ordner hier, die Kacheln des Bodens und der alten Karten kopiert sie. Bilder, die ein Bildprogramm selbst öffnet, bemerkt die Messung nur, wenn sie danach anders sind.

## Einen Schritt eintragen

Ein neuer Befehl oder ein neues Skript, das Daten schreibt, braucht einen Eintrag in `bauplan.json`, sonst schlägt `bauplan.test.mjs` fehl.

| Feld | Bedeutung |
| --- | --- |
| `id`, `group`, `run`, `does` | Name, Gruppe, Befehl und ein Satz dazu |
| `reads` | Was er liest und was sein Ergebnis ändert |
| `writes` | Was er ganz neu schreibt |
| `changes` | Was er in einer Datei ändert, die ein anderer Schritt angelegt hat |
| `needs` | Was er von außen braucht, mit einem Namen aus `sources` |
| `early` | Was er mit Absicht in einem älteren Stand liest, und warum das geht |
| `keeps` | Was Menschen von Hand in seine eigene Ausgabe geschrieben haben, er stehen lässt und mit verarbeitet, als Liste |
| `credits` | Er trägt Quellen in `place.json` ein |
| `runs` | Welche Schritte er am Ende selbst startet |
| `when` | Nur bei besonderem Anlass, etwa `einmal` |

Danach `node eigene-seite/bauplan.mjs messen <schritt>` und `node eigene-seite/bauplan.mjs schreiben`. Der zweite Befehl schreibt die Tabellen unten neu.

## Wie sicher der Plan ist

Am 2. Januar 2027 liefen die meisten Schritte in einer Kopie, und eine Messung schrieb mit, welche Dateien und Teile sie anfassen. Aus dem Programm gelesen und nicht bis zum Ende gemessen sind:

- `new`, `rim`, `ground`, `past`, `fields` und `woods`, denn die Server des Landes antworten aus der Cloud nicht
- `buses`, `trails` und `denkmaeler`, denn ihre Eingaben liegen nicht im Repository
- fast alle Schritte der Gruppe „Daten der eigenen Seite“

## Was dabei auffiel

1. **Der Rathaushof lässt sich nicht neu bauen.** `node site/scripts/art/oelde-rathaus.mjs` bricht ab: „Picture 5 of rathaus-hof is on 4634 triangles. A cutout can be on 2400.“ Die Grenze steht in `oelde-park-kit.mjs`. Das fertige Modell in der Karte ist davon nicht betroffen.
2. **`oelde.mjs` würde 79 Häuser anders zeichnen,** mit glatten Dachkanten statt kleiner Stufen. Das ist gewollt und steht in `places/de/oelde/LESSONS.md`. Wer das Skript ohne Namen startet, ändert sie alle.
3. **`fauna.json` ist älter als `lines.json`.** Ein neuer Lauf setzt die Tiere an deutlich andere Stellen. Woran das liegt, ist nicht geklärt.
4. **`walls` überschreibt einen Text von Hand,** nämlich `used` bei der Quelle 3D-Mesh in `place.json`.
5. **`paving` ohne `--land` und `--photos`** verliert die echten Straßenränder und die meisten Markierungen, ohne zu warnen.

## Was für einen Bau von Grund auf fehlt

- **Die Grundkarte** entstand aus `new` und einem Rand, den `rim` einmal aus einem zweiten, größeren Bau übernahm.
- **Ein Befehl für den Kartenauszug.** Oelde liegt an der Grenze zweier Auszüge. Mehrere Befehle nehmen nur eine Datei, und die zusammengefügte entstand von Hand mit `osmium`.
- **Befehle für** `walls.json`, `fronts.json`, `power-scan.json`, `parked-cars.json` und `lamp-heights.json`. Sie kamen aus Skripten, die nicht im Repository liegen.
- **Die Modelle der Denkmäler aus Blender** und die Genehmigungen der Windräder, die nur ein Browser holen kann.

## Falls ein Werkzeug wie DVC den Bau übernimmt

Entschieden ist das nicht. DVC erlaubt je Datei nur einen Schritt, der sie schreibt, und löscht sie vor jedem Lauf ([Anleitung](https://dvc.org/doc/command-reference/stage/add)). Zu den Schritten von heute passt das an zwei Stellen nicht:

- **Mehrere Schritte ändern dieselbe Datei:** `scene.json`, `place.json`, `trees.bin` und `facts.json`. Jeder Schritt bräuchte eine eigene Datei, und einer am Ende setzt sie zusammen.
- **Von Hand Geschriebenes liegt in der Ausgabe:** `street-things.json`, `parking.json`, `lines.json` und `turbines.json`. Es müsste vorher in eigene Dateien.

Beides hilft auch ohne DVC, weil ein Schritt dann nichts mehr von einem anderen überschreiben kann.

<!-- Ab hier schreibt `node eigene-seite/bauplan.mjs schreiben`. Änderungen gehören in bauplan.json. -->

### Grundkarte

| Nr. | Schritt | Liest | Schreibt | Von außen |
| --- | --- | --- | --- | --- |
| 1 | **new**: Baut die Grundkarte aus OpenStreetMap, 3D-Gebäuden, Gelände und Bäumen.<br>`npm run new -- "Oelde" --reach 9000 --extract <karte>`<br>Läuft nur einmal. Die heutige Karte kommt nicht aus einem Lauf: Der Rand von 6 auf 9 km wurde mit `rim` angesetzt, und danach haben viele Schritte `scene.json` geändert. Ein neuer Lauf ersetzt sie alle. | `place.json`, `border.json`, `walls.json`, `buildings/`, `models/`, `facts.json` | `scene.json`, `place.json`, `facts.json`, `trees.bin`, `border.json`, `street.json`, `road-facts.json`, `about.json`, `near.webp`, `near-small.webp`, `mid.webp`, `mid-small.webp`, `far.webp`, `far-small.webp` | Kartenauszug (eine `.osm.pbf`), Geobasis NRW und andere Dienste des Landes, Laserscan des Bodens über Mapterhorn, Abfragedienste von OpenStreetMap |
| 2 | **rim**: Setzt den Rand eines größeren zweiten Baus an die alte Karte.<br>`node site/scripts/art/oelde-rim.mjs <zweiter Bau> <Fotos>`<br>Läuft nur einmal. Lehnt eine Karte ab, die schon groß ist. | `scene.json`, `place.json`, `facts.json`, `trees.bin` | ändert `scene.json`, `place.json`, `facts.json`, `trees.bin`, `far.webp`, `far-small.webp` | Ein zweiter, größerer Bau und Luftbilder |
| 3 | **border**: Liest die Stadtgrenze.<br>`npm run border -- places/de/oelde` | `place.json#osm`, `place.json#center`, `place.json#reach` | `border.json` | Abfragedienste von OpenStreetMap |
| 4 | **languages**: Ergänzt Namen in anderen Sprachen.<br>`npm run languages -- places/de/oelde` | `place.json#osm`, `facts.json` | ändert `place.json#names`, `place.json#landmarks`, `facts.json` | Abfragedienste von OpenStreetMap, Wikidata |
| 5 | **walls**: Malt die gemessenen Wandfarben auf die Häuser.<br>`npm run walls -- places/de/oelde` | `walls.json`, `scene.json#parts` | ändert `scene.json#parts`; ergänzt Quellen | – |
| 6 | **roads**: Liest Straßen und Brücken neu, samt ihren Angaben.<br>`npm run roads -- places/de/oelde --extract <eine karte>`<br>`scene.json#hills` liest er vor dessen letztem Schritt: Brücken zählen vom Boden. `line-ground` gräbt danach entlang der Straßen, die hier entstehen. `models/` liest er vor dessen letztem Schritt: Nur die Höhe der Fahrbahn auf Brückenmodellen zählt, und die steht im Modell. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `scene.json#reach`, `scene.json#land`, `scene.json#inland`, `scene.json#islands`, `scene.json#water` | `road-facts.json`; ändert `scene.json#roads`, `scene.json#decks`, `scene.json#deckColors`, `scene.json#banks`, `scene.json#posts`, `scene.json#deckPaths`, `scene.json#oneWay`, `place.json#counts` | Kartenauszug (eine `.osm.pbf`) |
| 7 | **beaches**: Liest Sandstrände.<br>`npm run beaches -- places/de/oelde --extract <eine karte>`<br>Oelde hat keine. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `scene.json#reach` | ändert `scene.json#sand` | Kartenauszug (eine `.osm.pbf`) |

### Gelände

| Nr. | Schritt | Liest | Schreibt | Von außen |
| --- | --- | --- | --- | --- |
| 8 | **line-ground**: Formt Bahndamm, Unterführungen und Einschnitte, nimmt Masten aus den Bäumen.<br>`node site/scripts/art/oelde-line-ground.mjs`<br>Behält nur die eigenen feinen Felder. Danach muss `park-ground` laufen. | `scene.json#roads`, `scene.json#hills`, `place.json#pits`, `place.json#counts`, `trees.bin` | ändert `scene.json#hills`, `place.json#pits`, `place.json#counts`, `trees.bin` | `.cache/oelde/oelde.osm.pbf`, Laserscan des Bodens über Mapterhorn |
| 9 | **park-ground**: Formt den Boden des Bewegungsparks.<br>`node site/scripts/art/oelde-park-ground.mjs` | `site/scripts/art/oelde-park.json`, `site/scripts/art/oelde-pump.json`, `scene.json#hills` | ändert `scene.json#hills` | – |
| 10 | **umland**: Legt das Land rund um die Karte an.<br>`node site/scripts/art/oelde-umland.mjs` | `place.json#center`, `scene.json#hills`, `far.webp` | `beyond.webp`, `beyond-small.webp`, `scene.json#beyond`; ergänzt Quellen | Terrain Tiles bei AWS, Sentinel-2 |
| 11 | **elevation**: Rechnet aus, wie hoch der Nullpunkt der Karte über dem Meer liegt.<br>`npm run elevation -- places/de/oelde`<br>Ändert in Oelde nichts, weil die Höhen schon vom Meer zählen. | `place.json#center`, `place.json#reach`, `scene.json#hills` | ändert `place.json#elevation` | Terrain Tiles bei AWS |
| 12 | **ground**: Schneidet die scharfen Luftbilder in Kacheln, mit `--plants` auch das Grün.<br>`npm run ground -- places/de/oelde --from <fotos>`<br>Zu groß für git. `node eigene-seite/kacheln.mjs` holt die fertigen Kacheln von der Seite. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#landmarks`, `place.json#view`, `place.json#walk`, `place.json#sharp`, `scene.json#buildings`, `scene.json#parts`, `scene.json#roads` | `cache:ground` | Geobasis NRW und andere Dienste des Landes |
| 13 | **past**: Schneidet alte Karten und Luftbilder in Kacheln.<br>`npm run past -- places/de/oelde` | `past-years.json`, `place.json#center`, `place.json#reach`, `cache:ground` | `cache:past` | Geobasis NRW und andere Dienste des Landes |
| 14 | **water**: Liest Bäche und Seen mit Bett und Ufer.<br>`npm run water -- places/de/oelde --extract <eine karte>`<br>`models/` liest er vor dessen letztem Schritt: Nur `deck` in den Brückenmodellen zählt, also wo die Brücke liegt. `rails.json` liest er vor dessen letztem Schritt: Nur ob es die Datei gibt, denn dann zeichnet sie die Bahnbrücken selbst. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#currents`, `scene.json#hills`, `cache:ground` | `water.json` | Kartenauszug (eine `.osm.pbf`), Laserscan des Bodens über Mapterhorn |
| 15 | **relief**: Verfeinert das Gelände auf bis zu 2 m.<br>`npm run relief -- places/de/oelde` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `scene.json`, `water.json` | `relief.json` | Laserscan des Bodens über Mapterhorn |
| 16 | **flood**: Liest, wie hoch das Wasser nach Starkregen steht.<br>`npm run flood -- places/de/oelde`<br>`npm run check` vergleicht `scene.json`, `water.json` und `relief.json` mit der Prüfsumme in `flood.json`. | `place.json#center`, `place.json#reach`, `place.json#region`, `place.json#apart`, `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground` | `flood.json`, `flood/` | Starkregenkarte des BKG |

### Natur und Energie

| Nr. | Schritt | Liest | Schreibt | Von außen |
| --- | --- | --- | --- | --- |
| 17 | **fields**: Liest Felder und ihre Früchte.<br>`npm run fields -- places/de/oelde` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#region`, `cache:ground` | `fields.json`; ergänzt Quellen | Geobasis NRW und andere Dienste des Landes |
| 18 | **woods**: Gibt den Bäumen im Wald ihre Art.<br>`npm run woods -- places/de/oelde --from <fotos>` | `place.json#region`, `place.json#center`, `trees.bin` | ändert `trees.bin`; ergänzt Quellen | Geobasis NRW und andere Dienste des Landes |
| 19 | **turbines**: Liest Windräder, gebaut und geplant.<br>`npm run turbines -- places/de/oelde`<br>Behält `turbines.json#moved`, von Hand geschrieben. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#country`, `turbine-permits.json` | `turbines.json`; ergänzt Quellen | Marktstammdatenregister |
| 20 | **power**: Verbindet die gemessenen Strommasten mit der Karte.<br>`npm run power -- places/de/oelde --extract <eine karte>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `power-scan.json` | `power.json`; ergänzt Quellen | Kartenauszug (eine `.osm.pbf`) |
| 21 | **charging**: Liest Ladesäulen mit Leistung und Steckern.<br>`npm run charging -- places/de/oelde` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#country`, `charging-spots.json` | `charging.json`; ergänzt Quellen | Ladesäulenregister der Bundesnetzagentur, MobiData BW |

### Straßen und Wege

| Nr. | Schritt | Liest | Schreibt | Von außen |
| --- | --- | --- | --- | --- |
| 22 | **road-facts**: Liest Namen, Spuren und Tempo der Straßen.<br>`npm run road-facts -- places/de/oelde --extract <eine karte>`<br>`models/` liest er vor dessen letztem Schritt: Nur die Fahrbahn auf Brückenmodellen zählt. Die Angaben hängen an der Reihenfolge der Straßen in `scene.json`. `roads` ruft den Schritt selbst auf. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `scene.json#roads`, `scene.json#decks` | `road-facts.json` | Kartenauszug (eine `.osm.pbf`) |
| 23 | **buses**: Liest Haltestellen, Linien und Fahrplan.<br>`npm run buses -- places/de/oelde --gtfs <ordner> --extract <eine karte> --day <tag> …` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#busStation`, `scene.json#roads` | `buses.json` | Fahrplan von gtfs.de, Kartenauszug (eine `.osm.pbf`) |
| 24 | **traffic**: Legt Verkehrszählungen auf die Hauptstraßen.<br>`npm run traffic -- places/de/oelde` | `traffic-counts.json`, `road-facts.json`, `place.json#center`, `scene.json#roads`, `scene.json#decks` | `traffic.json`; ergänzt Quellen | – |
| 25 | **trails**: Legt Rad- und Wanderwege auf Straßen und Wege.<br>`npm run trails -- places/de/oelde --routes <routen> --extract <karten>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json` | `trails.json` | Kartenauszüge Münster und Detmold, Radverkehrsnetz NRW |
| 26 | **paving**: Liest Beläge, Ränder und Markierungen.<br>`npm run paving -- places/de/oelde --extract <karten> --land <kataster> --photos <kacheln>`<br>Ohne `--land` und `--photos` fehlen die echten Ränder und die meisten Markierungen, und niemand warnt davor. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `scene.json#decks`, `cache:ground` | `paving.json` | Kartenauszüge Münster und Detmold, Geobasis NRW und andere Dienste des Landes |
| 27 | **things**: Liest Lampen, Bänke, Schilder und Parkplätze.<br>`npm run things -- places/de/oelde --extract <karten>`<br>Behält `street-things.json#skip`, `street-things.json#usual`, `parking.json#rows`, `parking.json#whole`, von Hand geschrieben. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#country`, `scene.json`, `paving.json`, `buses.json`, `lamp-heights.json` | `street-things.json`, `parking.json` | Kartenauszüge Münster und Detmold |
| 28 | **rails**: Zeichnet Gleise, Bahnsteige und Züge mit Fahrplan.<br>`node site/scripts/art/oelde-rails.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#decks`, `site/scripts/art/oelde-trains.json` | `rails.json` | `.cache/oelde/oelde.osm.pbf`, Kartenauszüge Münster und Detmold, Laserscan des Bodens über Mapterhorn |

### Häuser

| Nr. | Schritt | Liest | Schreibt | Von außen |
| --- | --- | --- | --- | --- |
| 29 | **street**: Liest Geschäfte und erhöhte Häuser.<br>`npm run street -- places/de/oelde --extract <eine karte>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#private`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `street.json` | Kartenauszug (eine `.osm.pbf`) |
| 30 | **oelde**: Zeichnet die Häuser aus Abschnitten, etwa 100 in den alten Straßen.<br>`node site/scripts/art/oelde.mjs [namen]` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart` | `buildings/` | – |
| 31 | **about**: Liest Anschrift, Öffnungszeiten und Websites der Häuser.<br>`npm run about -- places/de/oelde --extract <eine karte>` | `place.json#center`, `place.json#apart`, `place.json#private`, `scene.json#hills`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach`, `facts.json`, `extras/`, `models/` | `about.json` | Kartenauszug (eine `.osm.pbf`), Wikidata |
| 32 | **solar**: Legt Solarmodule auf Dächer und Felder, nimmt Bäume unter Hallen weg.<br>`npm run solar -- places/de/oelde` | `solar-areas.json`, `place.json#country`, `place.json#reach`, `place.json#style`, `scene.json`, `buildings/`, `models/`, `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `extras/` | `solar.json`; ändert `trees.bin`; ergänzt Quellen | Marktstammdatenregister |

### Modelle

| Nr. | Schritt | Liest | Schreibt | Von außen |
| --- | --- | --- | --- | --- |
| 33 | **stall**: Zeichnet den Stall am Bergelerweg.<br>`node site/scripts/art/oelde-stall.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `place.json#reach` | `models/stall-bergelerweg.json`, `models/stall-bergelerweg-hof.json`, `models/stall-bergelerweg-lager.json`, `models/stall-bergelerweg-silos.json`, `near/stall-bergelerweg*.bin`, `near/stall-bergelerweg-hof*.bin`, `near/stall-bergelerweg-lager*.bin`, `near/stall-bergelerweg-silos*.bin` | – |
| 34 | **weitkampweg**: Zeichnet Brücke, Ortsschild und zwei Häuser am Weitkampweg.<br>`node site/scripts/art/oelde-weitkampweg.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/bruecke-weitkampweg.json`, `models/flachbau-weitkampweg.json`, `models/haus-dunkelrotes-dach.json`, `models/ortsschild-weitkampweg.json`, `near/bruecke-weitkampweg*.bin`, `near/flachbau-weitkampweg*.bin`, `near/haus-dunkelrotes-dach*.bin`, `near/ortsschild-weitkampweg*.bin` | – |
| 35 | **wegweiser**: Zeichnet den Wegweiser an der A2.<br>`node site/scripts/art/oelde-wegweiser.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/wegweiser-a2-abfahrt.json`, `near/wegweiser-a2-abfahrt*.bin` | – |
| 36 | **wehr**: Zeichnet das Wehr an der Küttelbecke.<br>`node site/scripts/art/oelde-wehr.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/wehr-kuettelbecke.json`, `near/wehr-kuettelbecke*.bin` | – |
| 37 | **park**: Zeichnet den Bewegungspark.<br>`node site/scripts/art/oelde-park.mjs`<br>Startet am Ende selbst `bumps`. | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach`, `site/scripts/art/oelde-park.json`, `site/scripts/art/oelde-pump.json` | 5 Einträge in `models/`, 5 Einträge in `near/` | – |
| 38 | **brennerei**: Zeichnet die Brennerei Schwarze.<br>`node site/scripts/art/oelde-brennerei.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach`, `site/scripts/art/oelde-brennerei-letters.json` | 5 Einträge in `models/`, 5 Einträge in `near/` | – |
| 39 | **buecherei**: Zeichnet die Stadtbücherei.<br>`node site/scripts/art/oelde-buecherei.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/stadtbuecherei-oelde.json`, `near/stadtbuecherei-oelde*.bin` | – |
| 40 | **buecherei-platz**: Zeichnet den Platz vor der Bücherei.<br>`node site/scripts/art/oelde-buecherei-platz.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach`, `scene.json#green`, `scene.json#roads`, `scene.json#water` | `models/stadtbuecherei-platz.json`, `near/stadtbuecherei-platz*.bin` | – |
| 41 | **burgmauer**: Zeichnet die Burgmauer in Stromberg.<br>`node site/scripts/art/oelde-burgmauer.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/burgmauer-stromberg.json`, `near/burgmauer-stromberg*.bin` | – |
| 42 | **carporthaus**: Zeichnet ein Haus mit Carport und Garten.<br>`node site/scripts/art/oelde-carporthaus.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach`, `site/scripts/art/oelde-rathaus-letters.json` | `models/garten-mit-carport.json`, `models/haus-mit-carport.json`, `near/garten-mit-carport*.bin`, `near/haus-mit-carport*.bin` | – |
| 43 | **haus-geist**: Zeichnet Haus Geist.<br>`node site/scripts/art/oelde-haus-geist.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/haus-geist.json`, `models/haus-geist-bruecke.json`, `models/haus-geist-mauer.json`, `near/haus-geist*.bin`, `near/haus-geist-bruecke*.bin`, `near/haus-geist-mauer*.bin` | – |
| 44 | **johannes**: Zeichnet die Kirche St. Johannes.<br>`node site/scripts/art/oelde-johannes.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/st-johannes.json`, `near/st-johannes*.bin` | – |
| 45 | **kapelle-georg**: Zeichnet die Kapelle St. Georg.<br>`node site/scripts/art/oelde-kapelle-georg.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/kapelle-st-georg-stromberg.json`, `near/kapelle-st-georg-stromberg*.bin` | – |
| 46 | **kita-langstruempfe**: Zeichnet die Kita Die Langstrümpfe.<br>`node site/scripts/art/oelde-kita-langstruempfe.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/garten-kita-langstruempfe.json`, `models/kita-langstruempfe.json`, `near/garten-kita-langstruempfe*.bin`, `near/kita-langstruempfe*.bin` | – |
| 47 | **lambertus**: Zeichnet die Kirche St. Lambertus.<br>`node site/scripts/art/oelde-lambertus.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/st-lambertus-stromberg.json`, `near/st-lambertus-stromberg*.bin` | – |
| 48 | **marienhospital**: Zeichnet das Marienhospital.<br>`node site/scripts/art/oelde-marienhospital.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/marienhospital-oelde.json`, `models/marienhospital-platz.json`, `near/marienhospital-oelde*.bin`, `near/marienhospital-platz*.bin` | – |
| 49 | **padelhalle**: Zeichnet die Padelhalle.<br>`node site/scripts/art/oelde-padelhalle.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/padelhalle-hof.json`, `models/padelhalle-oelde.json`, `models/padelhalle-plaetze.json`, `near/padelhalle-hof*.bin`, `near/padelhalle-oelde*.bin`, `near/padelhalle-plaetze*.bin` | – |
| 50 | **polterkuhle-gaerten**: Zeichnet die Gärten Zur Polterkuhle.<br>`node site/scripts/art/oelde-polterkuhle-gaerten.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/gaerten-otfried-preussler-strasse.json`, `models/gaerten-zur-polterkuhle.json`, `near/gaerten-otfried-preussler-strasse*.bin`, `near/gaerten-zur-polterkuhle*.bin` | – |
| 51 | **rathaus**: Zeichnet das Rathaus.<br>`node site/scripts/art/oelde-rathaus.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach`, `site/scripts/art/oelde-rathaus-letters.json` | `models/rathaus-altbau.json`, `models/rathaus-hof.json`, `models/rathaus-neubau.json`, `near/rathaus-altbau*.bin`, `near/rathaus-hof*.bin`, `near/rathaus-neubau*.bin` | – |
| 52 | **schulhoefe**: Zeichnet die Schulhöfe.<br>`node site/scripts/art/oelde-schulhoefe.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | 10 Einträge in `models/`, 10 Einträge in `near/` | – |
| 53 | **sportpark-platz**: Zeichnet den Sportplatz in Lette.<br>`node site/scripts/art/oelde-sportpark-platz.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/sportpark-lette-grillhuette.json`, `models/sportpark-lette-platz.json`, `models/sportpark-lette-tennis.json`, `models/sportpark-lette-terrasse.json`, `near/sportpark-lette-grillhuette*.bin`, `near/sportpark-lette-platz*.bin`, `near/sportpark-lette-tennis*.bin`, `near/sportpark-lette-terrasse*.bin` | – |
| 54 | **stadtwerke**: Zeichnet die Stadtwerke.<br>`node site/scripts/art/oelde-stadtwerke.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/stadtwerke-hof.json`, `models/stadtwerke-oelde.json`, `near/stadtwerke-hof*.bin`, `near/stadtwerke-oelde*.bin` | – |
| 55 | **vitus-lette**: Zeichnet die Kirche St. Vitus in Lette.<br>`node site/scripts/art/oelde-vitus-lette.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/st-vitus-lette.json`, `near/st-vitus-lette*.bin` | – |
| 56 | **vitus-suenninghausen**: Zeichnet die Kirche St. Vitus in Sünninghausen.<br>`node site/scripts/art/oelde-vitus-suenninghausen.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/st-vitus-suenninghausen.json`, `near/st-vitus-suenninghausen*.bin` | – |
| 57 | **windmuehle-lette**: Zeichnet die Windmühle in Lette.<br>`node site/scripts/art/oelde-windmuehle-lette.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/windmuehle-lette.json`, `near/windmuehle-lette*.bin` | – |
| 58 | **workout**: Zeichnet Workout Fitness.<br>`node site/scripts/art/oelde-workout.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | `models/workout-fitness-hof.json`, `models/workout-fitness-oelde.json`, `near/workout-fitness-hof*.bin`, `near/workout-fitness-oelde*.bin`, `extras/workout-fitness-parkplatz.json` | – |
| 59 | **denkmaeler**: Stellt die Bildstöcke, Wegekreuze und anderen kleinen Denkmäler auf.<br>`node site/scripts/art/oelde-denkmaeler.mjs <ordner mit .glb>` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `scene.json#buildings`, `scene.json#parts`, `scene.json#reach` | 38 Einträge in `models/`, 38 Einträge in `near/` | Modelle aus Blender |
| 60 | **bumps**: Notiert Wellen und Kanten des Bewegungsparks für Füße und kleine Räder.<br>`node site/scripts/art/oelde-bumps.mjs`<br>`park` ruft den Schritt am Ende selbst auf. | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `site/scripts/art/oelde-park.json`, `site/scripts/art/oelde-pump.json` | `bumps.json`, `extras/bewegungspark-oelde-zaeune.json` | – |
| 61 | **pack**: Packt die Bilder der Modelle für Handys.<br>`npm run pack -- places/de/oelde` | `near/*.bin` | `near/*.ktx2` | Programm `astcenc` von ARM |

### Auf der fertigen Karte

| Nr. | Schritt | Liest | Schreibt | Von außen |
| --- | --- | --- | --- | --- |
| 62 | **lines**: Liest Zäune, Mauern, Hecken und Treppen.<br>`npm run lines -- places/de/oelde --extract <karten>`<br>Behält `lines.json#skip`, von Hand geschrieben. | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `scene.json` | `lines.json` | Kartenauszüge Münster und Detmold |
| 63 | **strolls**: Findet Wege für Passanten in der Fußgängerzone.<br>`npm run strolls -- places/de/oelde --extract <karten>` | `scene.json`, `place.json#center`, `place.json#reach`, `place.json#apart`, `place.json#pits`, `extras/`, `models/`, `relief.json`, `water.json`, `fields.json`, `trees.bin`, `lines.json`, `paving.json`, `street-things.json`, `power.json`, `turbines.json`, `fronts.json`, `street.json` | `strolls.json` | Kartenauszüge Münster und Detmold |
| 64 | **fauna**: Findet Plätze für die Tiere.<br>`npm run fauna -- places/de/oelde`<br>Ohne die Kacheln mit `--plants` stehen Tiere auf Asphalt, und der Befehl meldet es nur in einer Zeile. | `scene.json`, `place.json#center`, `place.json#reach`, `place.json#apart`, `place.json#pits`, `extras/`, `models/`, `relief.json`, `water.json`, `fields.json`, `trees.bin`, `lines.json`, `paving.json`, `street-things.json`, `power.json`, `turbines.json`, `fronts.json`, `strolls.json`, `parking.json`, `solar.json`, `rails.json`, `border.json`, `cache:ground` | `fauna.json` | – |
| 65 | **sport**: Plant Training und Spiel auf dem Sportplatz in Lette.<br>`node site/scripts/art/oelde-sport.mjs` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `site/scripts/art/people/sports-balls.json` | `sports.json` | – |
| 66 | **bore**: Liest die Schichten der Bohrung für den Fahrstuhl.<br>`node site/scripts/art/oelde-bore.mjs [antwort]` | – | `bore.json` | Bohrungen NRW |

### Daten der eigenen Seite

| Nr. | Schritt | Liest | Schreibt | Von außen |
| --- | --- | --- | --- | --- |
| 67 | **orte**: Sammelt alles für die Suche.<br>`node eigene-seite/orte.mjs <eine karte>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `place.json#private`, `street.json`, `facts.json`, `buses.json`, `eigene-seite/korrekturen.json` | `eigene-seite/orte.json` | Kartenauszug (eine `.osm.pbf`) |
| 68 | **baualter**: Alter der Wohnhäuser je 100 m.<br>`node eigene-seite/baualter.mjs <ordner>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json` | `eigene-seite/baualter.json` | Zensus 2022 |
| 69 | **einwohner**: Einwohner je 100 m.<br>`node eigene-seite/einwohner.mjs <ordner>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json` | `eigene-seite/einwohner.json` | Zensus 2022 |
| 70 | **wege**: Wege zu Supermarkt, Arzt und Haltestelle.<br>`node eigene-seite/wege.mjs <ordner>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json` | `eigene-seite/wege.json` | Zensus 2022, Geobasis NRW und andere Dienste des Landes |
| 71 | **pendler**: Wer wohin zur Arbeit fährt.<br>`node eigene-seite/pendler.mjs <eine karte>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `eigene-seite/einwohner.json` | `eigene-seite/pendler.json` | Pendleratlas, Kartenauszug (eine `.osm.pbf`) |
| 72 | **pendlerwege**: Die Straßen der Pendler.<br>`node eigene-seite/pendlerwege.mjs <eine karte>` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `eigene-seite/pendler.json` | `eigene-seite/pendlerwege.json` | Kartenauszug (eine `.osm.pbf`), Abfragedienste von OpenStreetMap |
| 73 | **muell-lesen**: Liest den Müllkalender aus dem PDF der Stadt.<br>`node eigene-seite/muell-lesen.mjs <kalender.pdf> <adresse> <tag>` | – | `eigene-seite/muell-kalender.json` | Müllkalender der Stadt |
| 74 | **muell**: Plant die Touren der Müllwagen.<br>`node eigene-seite/muell.mjs <eine karte>` | `place.json#center`, `border.json`, `eigene-seite/muell-kalender.json` | `eigene-seite/muell.json`, `eigene-seite/muell-fahrten.json` | Kartenauszug (eine `.osm.pbf`) |
| 75 | **plaene**: Bebauungspläne der Stadt.<br>`node eigene-seite/plaene.mjs` | `place.json#center` | `eigene-seite/plaene.json` | Bauleitpläne der Stadt bei o-sp.de |
| 76 | **bauland**: Musterhäuser auf den Grundstücken der Neubaugebiete.<br>`node eigene-seite/bauland.mjs` | `place.json#center`, `eigene-seite/plaene.json`, `eigene-seite/bauland-plan.json`, `eigene-seite/bauland-strassen.json`, `eigene-seite/hammelmann-plan.json`, `eigene-seite/hammelmann-strassen.json` | `eigene-seite/bauland.json`, `eigene-seite/bauland-haeuser.json`, `eigene-seite/hammelmann.json`, `eigene-seite/hammelmann-haeuser.json` | Geobasis NRW und andere Dienste des Landes |
| 77 | **denkmale**: Die Denkmäler mit unseren Texten.<br>`node eigene-seite/denkmale.mjs` | `place.json#center`, `models/`, `eigene-seite/denkmal-texte.json`, `eigene-seite/rundum.json` | `eigene-seite/denkmale.json` | Geobasis NRW und andere Dienste des Landes |
| 78 | **dachsonne**: Solarertrag der Dächer.<br>`node eigene-seite/dachsonne.mjs <ordner>` | `place.json#center` | `eigene-seite/dachsonne.json` | Geobasis NRW und andere Dienste des Landes |
| 79 | **hitze**: Wie heiß ein Sommertag wird.<br>`node eigene-seite/hitze.mjs <datei aus hitze-lesen.js> <tag>` | `place.json#center`, `place.json#reach` | `eigene-seite/hitze.json` | Geobasis NRW und andere Dienste des Landes |
| 80 | **laerm**: Lärm von Straßen und Bahn.<br>`node eigene-seite/laerm.mjs <straßen> <bahn> <tag>` | `scene.json#hills`, `water.json`, `relief.json`, `extras/*#ground`, `place.json#center`, `place.json#apart`, `place.json#reach`, `scene.json#buildings`, `scene.json#parts`, `extras/`, `models/` | `eigene-seite/laerm.json` | Geobasis NRW und andere Dienste des Landes, Lärmkarte des Eisenbahn-Bundesamts |
| 81 | **klima**: Wetter seit 1881.<br>`node eigene-seite/klima.mjs` | `border.json` | `eigene-seite/klima.json` | Deutscher Wetterdienst |
| 82 | **naturkalender**: Wann es blüht und grünt.<br>`node eigene-seite/naturkalender.mjs` | `place.json#center` | `eigene-seite/naturkalender.json` | Deutscher Wetterdienst |
| 83 | **tiermeldungen**: Gemeldete Tiere.<br>`node eigene-seite/tiermeldungen.mjs` | `place.json#center`, `place.json#reach`, `place.json#draws`, `border.json`, `eigene-seite/tiere.json` | `eigene-seite/tiermeldungen.json` | GBIF |
| 84 | **schulen**: Schülerzahlen.<br>`node eigene-seite/schulen.mjs` | – | `eigene-seite/schulen.json` | Geobasis NRW und andere Dienste des Landes |
| 85 | **sterne**: Sterne, Sternbilder und Mond.<br>`node eigene-seite/sterne.mjs` | – | `eigene-seite/sterne.json`, `eigene-seite/seite/mond.webp` | Wikidata, Mondbild der NASA und d3-celestial |
| 86 | **fluglinien**: Namen der Fluglinien.<br>`node eigene-seite/fluglinien.mjs` | – | `eigene-seite/live/fluglinien.json` | Verzeichnis der Fluglinien auf GitHub |
| 87 | **erdzeit**: Wo Oelde in der Erdgeschichte lag.<br>`python3 -I eigene-seite/erdzeit.py <ordner> <way.json>` | – | `eigene-seite/erdzeit.json`, `eigene-seite/seite/erdzeit.webp` | PALEOMAP |

## Was von außen kommt

| Quelle | Aus der Cloud, am 2. Januar 2027 | Hinweis |
| --- | --- | --- |
| Kartenauszug (eine `.osm.pbf`) | antwortet | Münster und Detmold liegen bei [openstreetmap.fr](https://download.openstreetmap.fr/extracts/europe/germany/nordrhein_westfalen/). Diese Befehle nehmen nur eine Datei, Oelde liegt aber an der Grenze. Die zusammengefügte Datei entstand bisher von Hand mit `osmium`, dafür gibt es keinen Befehl |
| Kartenauszüge Münster und Detmold | antwortet | Mit Komma dazwischen |
| `.cache/oelde/oelde.osm.pbf` | nur von Hand gemacht | Der zusammengefügte Auszug. Der Name steht fest im Skript |
| Abfragedienste von OpenStreetMap | teils | Nominatim und `overpass.private.coffee` antworten, `overpass-api.de` nicht |
| Geobasis NRW und andere Dienste des Landes | antwortet nicht | `wfs`, `wms`, `wcs`, `gis` und `opengeodata` auf `nrw.de`. Bisher nur im Browser oder am eigenen Rechner |
| Bohrungen NRW | antwortet | `www.bml3.nrw.de` antwortet als einziger geprüfter Dienst des Landes |
| Laserscan des Bodens über Mapterhorn | antwortet |  |
| Terrain Tiles bei AWS | antwortet |  |
| Sentinel-2 | antwortet | Das Skript nennt einen festen Tag |
| Starkregenkarte des BKG | antwortet |  |
| Marktstammdatenregister | antwortet |  |
| Ladesäulenregister der Bundesnetzagentur | antwortet |  |
| MobiData BW | antwortet |  |
| Fahrplan von gtfs.de | antwortet | Vorher herunterladen und entpacken |
| Radverkehrsnetz NRW | antwortet nicht | Die Datei mit den Routen wird vorher von Hand zusammengestellt |
| Wikidata | antwortet |  |
| Zensus 2022 | antwortet | Vorher herunterladen |
| Pendleratlas | antwortet |  |
| Bauleitpläne der Stadt bei o-sp.de | antwortet |  |
| Müllkalender der Stadt | lehnt ab (403) | Das PDF vorher im Browser laden |
| Lärmkarte des Eisenbahn-Bundesamts | antwortet |  |
| Deutscher Wetterdienst | antwortet |  |
| GBIF | antwortet |  |
| Mondbild der NASA und d3-celestial | nicht geprüft |  |
| Verzeichnis der Fluglinien auf GitHub | nicht geprüft |  |
| PALEOMAP | nicht geprüft | Dateien vorher herunterladen |
| Modelle aus Blender | liegen nicht im Repository | Die `.glb` der Denkmäler. Die Skripte dazu stehen in `site/scripts/blender/` |
| Ein zweiter, größerer Bau und Luftbilder | nur am eigenen Rechner |  |
| Programm `astcenc` von ARM | nur wenn neue Bilder zu packen sind |  |

## Was kein Befehl schreibt

| Datei | Woher |
| --- | --- |
| `place.json` | Entsteht mit `new`, danach von Hand: Blick, Wahrzeichen, Bäche, Quellen und mehr |
| `scene.json` | Entsteht mit `new` und `rim` |
| `buildings/` | 199 der 234 Häuser zeichnet `oelde`, die anderen sind von Hand geschrieben oder gehören zu einem Modell |
| `extras/` | Von Hand geschrieben, bis auf die Zäune des Bewegungsparks (`bumps`) und `workout-fitness-parkplatz.json` (`workout`) |
| `past-years.json` | Von Hand geschrieben |
| `charging-spots.json` | Von Hand geschrieben, nach dem Luftbild |
| `solar-areas.json` | Von Hand geschrieben, nach dem Luftbild |
| `traffic-counts.json` | Von Hand geschrieben |
| `turbine-permits.json` | Aus `builder/turbine-permits.js`, das nur in einem Browser auf der Seite des Landes läuft |
| `walls.json` | Mit eigenen Skripten gemessen, die nicht im Repository liegen, aus dem 3D-Mesh |
| `fronts.json` | Mit eigenen Skripten gemessen, die nicht im Repository liegen, aus den Schrägbildern, in der Innenstadt von Hand |
| `power-scan.json` | Mit eigenen Skripten gemessen, die nicht im Repository liegen, aus dem Laserscan |
| `parked-cars.json` | Mit eigenen Skripten gemessen, die nicht im Repository liegen, aus dem Luftbild |
| `lamp-heights.json` | Mit eigenen Skripten gemessen, die nicht im Repository liegen, aus den Schatten im Luftbild |
| `shaft/` | Mit den Skripten in `site/scripts/blender/shaft/` |
| `preview.jpg` | `node site/scripts/pictures.mjs de/oelde` |
| `preview-small.webp` | `node site/scripts/pictures.mjs de/oelde` |
| `LESSONS.md` | Von Hand geschrieben |
| `SOURCES.md` | Von Hand geschrieben |
| `eigene-seite/bauland-plan.json` | Von Hand geschrieben |
| `eigene-seite/bauland-strassen.json` | Mit eigenen Skripten aus den Deckenhöhenplänen gelesen, dafür gibt es keinen Befehl |
| `eigene-seite/hammelmann-plan.json` | Von Hand geschrieben |
| `eigene-seite/hammelmann-strassen.json` | Aus dem Kataster, dafür gibt es keinen Befehl |
| `eigene-seite/denkmal-texte.json` | Von Hand geschrieben |
| `eigene-seite/rundum.json` | Von Hand geschrieben |
| `eigene-seite/tiere.json` | Von Hand geschrieben |
| `eigene-seite/korrekturen.json` | Von Hand geschrieben |
| `eigene-seite/kacheln.json` | Von Hand geschrieben |
| `eigene-seite/version.json` | Von Hand geschrieben |
| `eigene-seite/betreiber.beispiel.json` | Von Hand geschrieben |
| `eigene-seite/iss-probe.json` | Gespeicherte Antwort für einen Test |
| `eigene-seite/bauplan.json` | Von Hand geschrieben |

## Befehle, die nicht im Plan stehen

| Befehl | Warum |
| --- | --- |
| `npm run measure` | Nur für Orte in den USA, Turku und Dublin |
| `npm run sights` | Nur für Parks |
| `npm run areas` | Nur wo Straßen keine Namen haben |
| `npm run tree-shapes` | Oelde hat kein eigenes Baumkataster. Die Arten kommen mit `woods` |
| `npm run landmark` | Setzt bei Bedarf ein einzelnes Modell auf die Karte. Schreibt `models/`, `near/`, `facts.json` und die Quelle |
| `npm run apart` | Nur nach einer Zusammenführung, die Modelle in `scene.json` zurückgebracht hat |
| `npm run check` | Prüft nur |
| `npm run neighbors` | Prüft nur |
| `npm run speed` | Misst nur |
| `npm run tiles` | Nur für die Testseite `/shared-map` |
| `npm run ready, review, finish, thank` | Für Beiträge zum Original |
| `npm run dev, npm test, npm install` | Bauen keine Daten |
| `node site/scripts/prepare.mjs de/oelde` | Liest alles und schreibt `site/public/`, nichts davon in git. Kommt nach allen Schritten |
| `node eigene-seite/bauen.mjs` | Baut die Seite aus `site/public/` und den Daten der eigenen Seite. Kommt zuletzt |
| `node eigene-seite/kacheln.mjs` | Holt fertige Kacheln, statt `ground` und `past` laufen zu lassen |
| `node eigene-seite/rundum.mjs` | Verkleinert ein einzelnes Denkmal aus Blender für `rundum/` |
