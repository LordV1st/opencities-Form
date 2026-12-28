# Sources for Oelde

These parts of the map are under other terms than the rest of the city data. See [DATA-LICENSE.md](../../../DATA-LICENSE.md).

- **Oelde:** aerial photos of March 4 and 5, 2026, from the [digital orthophotos](https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0) of Geobasis NRW, cropped, recolored and simplified, with paths from its [land register (ALKIS)](https://ckan.open.nrw.de/dataset/alkis-nw-grundrissdaten-geo-nrw) painted in and the edges of its streets, heights and roofs of buildings from its [3D building models (LoD2)](https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/3d-gebaeudemodelle), simplified and colored after the photos, ground heights from its terrain model (DGM1), read through [Mapterhorn](https://mapterhorn.com/attribution/), and trees found in its [laser scan (3DM)](https://www.opengeodata.nrw.de/produkte/geobasis/hm/3dm_l_las/3dm_l_las/) and checked with its [surface model (nDOM50)](https://www.opengeodata.nrw.de/produkte/geobasis/hm/ndom50_tiff/ndom50_tiff/), all under the [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). Bus lines, stops and times come from the timetables of DELFI e.V. through [gtfs.de](https://gtfs.de/en/feeds/de_nv/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cut to the map and evened out between stops, along lines from OpenStreetMap.
- **Where lawns and other plants grow, for the ground close by:** the infrared photos of the same flight, layer `nw_dop_cir` of the [photo service](https://www.wms.nrw.de/geobasis/wms_nw_dop) of Geobasis NRW, Datenlizenz Deutschland Zero 2.0. The surfaces themselves are typical and come from scans that are free for any use (CC0): asphalt, paving stones and grass from [ambientCG](https://ambientcg.com), and gravel from [Poly Haven](https://polyhaven.com). Which street has which surface comes from OpenStreetMap, and where it doesn't say, from what is usual in Oelde.
- **The land around the map:** a photo by Sentinel-2 of March 9, 2026, recolored to match the aerial photo. Contains modified Copernicus Sentinel data 2026, free and open under its [terms](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice). Its heights come from [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), which for Europe were produced using Copernicus data and information funded by the European Union (EU-DEM).
- **Water after heavy rain:** the [Hinweiskarte Starkregengefahren](https://gdz.bkg.bund.de/index.php/default/wms-hinweiskarte-starkregengefahren-wms-starkregen.html), © BKG (2026) [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), with its [sources](https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_hwk_srg.pdf), read on December 28, 2026. Simplified to squares of 2 m and laid on the ground of this map. How high its surface stands is estimated from the classes. Its [disclaimer](https://sgx.geodatenzentrum.de/web_public/gdz/dokumentation/deu/starkregengefahrenhinweiskarte_haftungsausschluss.pdf) holds here too.
- **The rain of August 10, 2015:** Deutscher Wetterdienst, [RADKLIM 2017.002](https://opendata.dwd.de/climate_environment/CDC/grids_germany/5_minutes/radolan/reproc/2017_002/), every five minutes for two squares of one kilometer, and [KOSTRA-DWD-2020](https://opendata.dwd.de/climate_environment/CDC/grids_germany/return_periods/precipitation/KOSTRA/KOSTRA_DWD_2020/) for the rain that falls once in a hundred years. Both CC BY 4.0. A radar estimates, and stations on the ground correct it.
- **The lift into the ground:** the layers of the public borehole [44356](https://www.bohrungen.nrw.de/?bnum=44356) of 1938, © Geowissenschaftliche Daten: Bohrungen NRW @ Geologischer Dienst NRW, 2026, the age of the uppermost chalk from the geological map, ISGK50 @Geologischer Dienst NRW, 28.12.2026, and temperatures from a model, Auszug aus dem Fachinformationssystem Geothermie von Nordrhein-Westfalen; – Hrsg.: Geologischer Dienst NRW; Krefeld, 28.12.2026, all [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0). Changed: colors chosen after the names in the record, and how much the strata lean between the three depths for which it says so. The look of the rock is typical and comes from scans of [Poly Haven](https://polyhaven.com) that are free for any use (CC0): excavated_soil_wall, quarry_wall_02, cliff_side, dark_rock_02 and rock_face_03. The cabin has the metal and wood of its scans green_metal_rust, metal_plate_02 and oak_wood_planks. The shaft and the cabin are made up.
- **The finds in the wall of the shaft:** scans of real pieces, none of them from this borehole, made lighter for the web. [Baltic flint with a belemnite](https://sketchfab.com/3d-models/3d-scanned-baltic-flint-with-enclosed-belemite-bf05f40126b143fc93732c48b0d0a748) by praehist3d (CC BY 4.0), [a wall of the quarry in Beckum](https://sketchfab.com/3d-models/steinbruch-beckum-3e04f0b053b1442fb11f3bcb6c152637) by meyerub (CC BY 4.0), [the ammonite Hoplites dentatus](https://sketchfab.com/3d-models/ammonites-hoplites-dentatus-b2feb4738420453a81a012fca70efe7c) by Museo [UV] Historia Natural (CC BY 4.0), [the shell Inoceramus barabina (PRI 76764)](https://sketchfab.com/3d-models/bivalve-inoceramus-barabina-pri-76764-6bede74b83e34884bb7ebeeb0c14cf5b) by Digital Atlas of Ancient Life (CC0), [the seed fern Eusphenopteris](https://sketchfab.com/3d-models/seed-fern-eusphenopteris-sp-cornell-univ-26162cd18f6747c69d3353aae7274c2f) by Digital Atlas of Ancient Life (CC0), [a trunk of Lepidodendron](https://sketchfab.com/3d-models/lycopod-lepidodendron-sp-cornell-university-93d8fa089bc748f18fc7ea543475cd80) by Digital Atlas of Ancient Life (CC0), [pyrite](https://sketchfab.com/3d-models/pyrite-41ec3f43cbc34843a5a55621a5faf8f8) by RISD Nature Lab (CC BY 4.0), [coal with prints of plants](https://sketchfab.com/3d-models/charbon-avec-empreinte-de-plante-aee82ed37c66484684afa891e3cab831) by Ecole Nationale Supérieure de Géologie (CC BY 4.0), [sphalerite](https://sketchfab.com/3d-models/sphalerite-22e7da6b9aea43ebb2437a9fb463b5cf) by Virtual Museums of Małopolska (CC0), [calcite](https://sketchfab.com/3d-models/calcite-druse-c8484fd6e4ba483b844e843be31971fd) by Virtual Museums of Małopolska (CC0), [a goniatite](https://sketchfab.com/3d-models/goniatites-sp-1-b2e82f13ac304060b5296cbcd60b7e01) by Paleo3d (CC BY 4.0), [a box of drill cores](https://sketchfab.com/3d-models/drilling-core-box-num85-a73ec61c977847f294deae7d6802522f) by ljbordehore (CC BY 4.0), [the trilobite Eldredgeops rana](https://sketchfab.com/3d-models/trilobite-eldredgeops-phacops-rana-ouct-25a7c343e9544d0688a40921c0694b4d) by WitmerLab at Ohio University (CC BY 4.0) and [quartzite](https://sketchfab.com/3d-models/deformed-quartzite-spain-824925fe803049bf83ec8e69ac6de1a5) by Sara Carena (CC BY 4.0). Checked on December 28, 2026. The trilobite is an X-ray scan without color, and its color is made up.
- **Old maps and photos:** the services [Uraufnahme](https://www.wms.nrw.de/geobasis/wms_nw_uraufnahme?SERVICE=WMS&REQUEST=GetCapabilities) (1836 to 1850), [Neuaufnahme](https://www.wms.nrw.de/geobasis/wms_nw_neuaufnahme?SERVICE=WMS&REQUEST=GetCapabilities) (1891 to 1912) and [historical photos](https://www.wms.nrw.de/geobasis/wms_nw_hist_dop?SERVICE=WMS&REQUEST=GetCapabilities) of Geobasis NRW, read on December 27, 2026. The maps and the photos from 1978 on are under Datenlizenz Deutschland Zero 2.0. The photo of 1962 is under Datenlizenz Deutschland Namensnennung 2.0 and needs the credit "Geobasis NRW, Hansa Luftbild AG (Urheber), Landesarchiv NRW (Eigentümer), Bestand RW 0230". The town center was flown on June 8, 1962, August 15, 1980, June 13, 1986, August 5, 1992, June 9, 2000, May 28, 2005, May 8, 2008, March 8, 2011, July 3, 2014, March 11, 2017, May 21, 2020, March 3, 2022, and June 29, 2024, as the layer `nw_hist_dop_info` says.
- **Fields and wind turbines:** the fields and their crops come from the [Teilschläge](https://www.opengeodata.nrw.de/produkte/umwelt_klima/bodennutzung/landwirtschaft/) of Landwirtschaftskammer NRW, simplified, and the wind turbines from the [Marktstammdatenregister](https://www.marktstammdatenregister.de/MaStR/Einheit/Einheiten/OeffentlicheEinheitenuebersicht) of Bundesnetzagentur, with five places corrected after OpenStreetMap and two swapped sizes put right, both under the [Datenlizenz Deutschland Namensnennung 2.0](https://www.govdata.de/dl-de/by-2-0).
- **What each type of wind turbine looks like:** houses and blades of the Nordex N133, N149 and N163 from the maker's sheet [Abmessungen Maschinenhaus und Rotorblätter](https://www.uvp-verbund.de/documents-ige-ng/igc_ni/8B698455-61DF-454F-AE2D-2E6127674AE3/02.8%20Abmessungen%20Maschinenhaus%20und%20Rotorbl%C3%A4tter.pdf) (E0004289528), the house of the GE Cypress from its "Technische Beschreibung und Daten 5.5-158", and the blades of the Vestas V52 from its General Specification 946506. How long and wide the other houses are, and the feet of all towers, are read in the aerial photo of March 2026. Shapes and colors were compared with photos on Wikimedia Commons, such as those of the [Enercon E-115](https://commons.wikimedia.org/wiki/Category:Enercon_E-115), [E-53](https://commons.wikimedia.org/wiki/Category:Enercon_E-53), [E-82](https://commons.wikimedia.org/wiki/Category:Enercon_E-82) and [Nordex Delta4000](https://commons.wikimedia.org/wiki/Category:Nordex_Delta4000_Class), which were only looked at. The makers' names are written in an ordinary typeface. Estimates are the heights of the older houses, the necks and blades of the older types, small things on the roofs, and the whole house of the Vestas V172.
- **Kinds of trees in the woods:** the [Baumartenklassifikation NRW](https://www.opengeodata.nrw.de/produkte/umwelt_klima/wald_forst/fernerkundung/) of Landesbetrieb Wald und Holz NRW, from satellite pictures of 2022 and 2023, compared with the aerial photo of March 2026, [Datenlizenz Deutschland Namensnennung 2.0](https://www.govdata.de/dl-de/by-2-0).
- **Colors of walls, and the paving of the town center:** the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) of Geobasis NRW from May and June 2024, corrected for light and shadow, Datenlizenz Deutschland Zero 2.0.
- **Beds, banks and water levels of streams and lakes:** Geobasis NRW, DGM1, through [Mapterhorn](https://mapterhorn.com/attribution/), Datenlizenz Deutschland Zero 2.0. Their places and names come from OpenStreetMap. The water runs the way the measured beds fall. Where a bed is too level to tell, it runs the way OpenStreetMap draws it, and at five places the way of the [Gewässerstationierungskarte GSK3E](https://www.opengeodata.nrw.de/produkte/umwelt_klima/wasser/oberflaechengewaesser/gsk3e/) of Landesamt für Natur, Umwelt und Klima NRW, Datenlizenz Deutschland Zero 2.0. `currents` in `place.json` lists them, and a sixth one that only the ditches around it decide.
- **The barn beside Bergelerweg:** drawn by `site/scripts/art/oelde-stall.mjs`. The place, roof, chimneys, silos and store are measured in the 3D mesh and the aerial photo of Geobasis NRW, and the walls and the fence in a photo that LordV1st took from the road, which isn't in this repository.
- **Cycling and walking routes:** the signposted cycling network, its themed routes and its numbered junctions come from the [Radverkehrsnetz NRW](https://radverkehrsnetz.nrw.de/) of November 16, 2026, and X2, X3, X22 and X23 from the [Touristik- und Freizeitinformationen](https://ckan.open.nrw.de/dataset/465c84cc-ad2a-4556-bc5d-750acbe03fb7) of Geobasis NRW, edition 2026_2, both under the Datenlizenz Deutschland Zero 2.0. The Pflaumenwanderweg and the Geisterholz walk come from OpenStreetMap. `npm run trails` laid all of them onto the streets and paths of OpenStreetMap. The state's data doesn't name its themed routes, so their names were found by comparing them with the tours of the Radroutenplaner NRW, whose own lines aren't used.

## How many cars drive where

`traffic-counts.json` holds the counts, and `npm run traffic` lays them on the streets. All pages were read on December 27, 2026:

- **The motorway, state roads and district roads:** Landesbetrieb Straßenbau Nordrhein-Westfalen (Straßen.NRW), [Straßenverkehrszählung 2021](https://www.opengeodata.nrw.de/produkte/transport_verkehr/strassennetz/), Datenlizenz Deutschland Namensnennung 2.0. Vehicles on an average day, on a workday and on a Sunday, and by day, in the evening and at night for cars, trucks and trucks with trailers, from the tables of each [counting point](https://opendata.strassen.nrw.de/Verkehrsdaten/Strassenverkehrszaehlung/).
- **Streets of the town,** from reports for the town's development plans: [Warendorfer Straße in the north](https://www.o-sp.de/download/oelde/211038) (table 22, 2017), [Warendorfer Straße, Konrad-Adenauer-Allee, Berliner Ring and Lindenstraße](https://www.o-sp.de/download/oelde/102022) (2012 to 2014), [Zur Axt](https://www.o-sp.de/download/oelde/344854) (figure 7, 2019) and [Am Landhagen](https://www.o-sp.de/download/oelde/540650) (table 3, 2024). Only the numbers are used.

Estimates are the hours of the town's counts except Am Landhagen, which follow the usual course on the state roads nearby, seven streets that go on from a counted one and get its number, and 1,000 vehicles a day on every other main street. The site shows no number for any of these streets. A permanent counter at Stromberg found 2,436 vehicles a day in 2021 and 2,506 in 2025, so the count of 2021 still holds. Speeds follow the limits in OpenStreetMap.

## Beside the streets

- **Lamps, benches, bins, letter boxes, bollards, signposts, boards, signs and the outlines of parking lots:** [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, read on December 27, 2026. Signs at roundabouts and zebra crossings follow the rule that every one has them.
- **Heights of 470 lamps, the lines between parked cars, and the 4,297 cars on parking lots:** measured in the aerial photo of Geobasis NRW, March 2026, Datenlizenz Deutschland Zero 2.0.
- **The signpost at the exit of the A2, for traffic from the lanes toward Dortmund:** drawn by `site/scripts/art/oelde-wegweiser.mjs`. Its words, boards, mast, guard rail and marker post come from a photo that LordV1st took from the exit in December 2026, which isn't in this repository. Its spot is measured in the aerial photo of Geobasis NRW, March 2026. The back, the depth of the mast and the ends of the guard rail are estimates.

Other estimates are the lamps in the list `usual`, the heights of the other lamps, and how everything looks.

## Power lines

`power-scan.json` holds what was measured, and `npm run power` joins it with the map:

- **Pylons, arms and wires:** measured in the [3D-Messdaten](https://www.opengeodata.nrw.de/produkte/geobasis/hm/3dm_l_las/3dm_l_las/) of Geobasis NRW, flown on March 16, 2024, and in the northeast in December 2022, Datenlizenz Deutschland Zero 2.0.
- **Voltage, operators, connections and numbers of pylons:** [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, read on December 28, 2026.
- **The insulators of the railway's line** follow photos that LordV1st took beside the Stadtwerke in December 2026, which aren't in this repository.

Estimates are the color of the steel, the bars between the corners of a pylon, and the insulators of the other lines. Missing are lines below 110 kilovolts, cables in the ground and what stands inside the substations.

## The railway

`rails.json` is drawn by `site/scripts/art/oelde-rails.mjs`:

- **Tracks, switches, signals, mileposts and platforms:** [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
- **Heights of the rails and the bank, and the way under each bridge:** Geobasis NRW, DGM1, through [Mapterhorn](https://mapterhorn.com/attribution/), Datenlizenz Deutschland Zero 2.0.
- **Masts, platform surfaces, roofs and lamps from the freight yard to the eastern end of the station:** measured in the aerial photo of Geobasis NRW, March 2026.
- **Trains of RE 6 and RB 69:** the regional timetable of DELFI e.V. through [gtfs.de](https://gtfs.de/en/feeds/de_rv/), CC BY 4.0, for Tuesday, January 12, 2027. It names no tracks and no train types, so the side each train stops on and its length are estimates.
- **Trains of RB 67 past Lette:** the same timetable. [eurobahn](https://www.eurobahn.de/en/line-information/rb-67/) runs them with Talent trains, read on December 28, 2026. How long they are here and their colors are estimates.
- **How things look** comes from open photos, which were looked at and not copied: [Bahnhof Oelde](https://commons.wikimedia.org/wiki/File:Bahnhof_Oelde.jpg) (Stefan Flöper, CC BY-SA 4.0), [Bahnhof, 1](https://commons.wikimedia.org/wiki/File:Bahnhof,_1,_Oelde,_Landkreis_Warendorf.jpg) and [Bahnhof, 2](https://commons.wikimedia.org/wiki/File:Bahnhof,_2,_Oelde,_Landkreis_Warendorf.jpg) (GeorgDerReisende, CC BY-SA 4.0), [Bahnstrecke Hamm-Minden, Oelde](https://commons.wikimedia.org/wiki/File:Bahnstrecke_Hamm-Minden,_Oelde.JPG) (Andreas Vogel, CC BY-SA 3.0), [Regio-Train Oelde](https://commons.wikimedia.org/wiki/File:Regio-Train_Oelde.jpg) (Optimist4343, CC BY-SA 3.0) and [RRX 462 012](https://commons.wikimedia.org/wiki/File:RRX_462_012_Bielefeld_2309061459.jpg) (CC BY-SA 4.0).
- **The trains:** Lengths, widths, doors, windows and wheels are from the makers' data sheets: Siemens, [Desiro HC RRX](https://assets.new.siemens.com/siemens/assets/api/uuid:2796af61a57ec120cde0a6a6264f94b06c31156f/desiro-hc-rrx-data-sheet-de.pdf), and Stadler Pankow, [FLIRT types 427 and 428](https://documents.epfl.ch/users/a/al/allenbac/www/documents/FLIRT34.pdf). The height, pivots and wheel sizes of the Desiro HC are from [Wikipedia](https://de.wikipedia.org/wiki/Siemens_Desiro_HC). Colors, letters and what is on the roof come from open photos, which were looked at and not copied: [RRX 462 013 in Hamm](https://commons.wikimedia.org/wiki/File:RRX_462_013_Hamm_2507240942.jpg), ET 5.15 in Bielefeld, [one](https://commons.wikimedia.org/wiki/File:Eurobahn_ET515_Bielefeld_2507240837.jpg) and [two](https://commons.wikimedia.org/wiki/File:Eurobahn_ET515_Bielefeld_2507240855.jpg) (Clic, CC BY 4.0), [462 083 at Düsseldorf airport](https://commons.wikimedia.org/wiki/File:Siemens_Desiro_HC_462_083_Ddorf_Flughafen.jpg) (MercedesPtcg, CC BY-SA 4.0) and [482 031 in Haldern](https://commons.wikimedia.org/wiki/File:Haldern_Siemens_Desiro_HC_Nationalexpress_482_031-462_021_(48090462668).jpg) (Rob Dammers, CC BY 2.0). Estimated: seats and rooms inside, the gear under the floor, the bogies' details, and how far the doors slide. Every RE 6 shows the number 462 013 and every RB 69 the number ET 5.15, from the photos.

Estimates are the masts outside that stretch (one row every 62 m), the size of barriers and crosses at level crossings, the thickness of the bridges and their walls, the heights of roofs, lamps and signs, and what the signals show.

## The Bewegungspark

The five models named `bewegungspark-oelde*` and `pumptrack-oelde` are drawn by `site/scripts/art/oelde-park.mjs`, with the track itself in `oelde-pump.mjs`, and the finer ground there by `oelde-park-ground.mjs`. All pages were checked on December 27, 2026:

- **Outlines and spots of paving, floors, stones, walls and fences:** measured in the aerial photo of Geobasis NRW, March 2026, Datenlizenz Deutschland Zero 2.0. Where the park is, and which parts belong to it, comes from [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0.
- **Heights of the ground, the mounds and the pump track:** the [image-based surface model bDOM50](https://www.opengeodata.nrw.de/produkte/geobasis/hm/bdom50_las/bdom50_las/) of Geobasis NRW from the same flight, without its trees and stones, Datenlizenz Deutschland Zero 2.0.
- **Heights of stones, bars, logs and signs, and all colors:** four photos taken on site on December 27, 2026, which are not in this repository. Their viewpoints were worked out from the outlines.
- **Lines and waves of the pump track:** the lines are measured in the same aerial photo. Their heights come from a fifth photo of the same day, which is not in this repository either, and they sharpen the waves of the surface model. `oelde-pump.json` holds the result.
- **The shelter at the pump track:** 6.30 by 2.80 m and 2.50 m high, from [its maker, Thieme](https://www.thieme-stadtmobiliar.com/en/street-furniture/shelters/cycle-shelters/cycle-shelter-freiburg/oelde-pumptrack-bewegungspark-am-bergelerweg).

Estimates are the baskets and goals, which have usual sizes, how high the second lamp at the pump track is and how wide its lines are, the bars and logs that the stones hide in the photos, the hollows and holds of the climbing boulders, the small drawings on the boards, and how thick the plants on the fence of the ball court grow.

## The schools and kindergartens

The city's seven schools and two kindergartens are drawn by the scripts that `site/scripts/art/oelde-schulen.mjs` lists, their yards by `oelde-schulhoefe.mjs`, and the new kindergarten by `oelde-kita-langstruempfe.mjs`. All pages were checked on December 27, 2026:

- **Outlines:** [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, made finer where the state's 3D mesh shows more.
- **Heights, roofs, walls and windows:** measured in the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) of Geobasis NRW, flights in May and June 2024, Datenlizenz Deutschland Zero 2.0.
- **Yards, painted lines, sand and paths:** the aerial photos of Geobasis NRW, March 2026, 10 cm to a dot, and the same 3D mesh, both Datenlizenz Deutschland Zero 2.0.
- **What things look like, such as climbing frames, sails and signs:** the schools' own pages, which were only looked at: [Overbergschule](https://www.overbergschule-oelde.de/unsere-schule/), [Edith-Stein-Schule](https://www.edith-stein-grundschule.de/), [Lambertus-Schule](https://www.lambertus-schule.de/unsere-schule/wir-stellen-uns-vor/), [Von-Ketteler-Schule](https://www.von-ketteler-schule-oelde.de/) and [Albert-Schweitzer-Schule](https://www.ass-oelde.de/unsere-schule/). None of their photos are in this repository, and no child is drawn.
- **The new house of Die Langstrümpfe:** its outline is in the aerial photo of March 2026. The front, the roof and the round path follow the draft by tab Architektur, as shown by [Die Glocke](https://www.die-glocke.de/kreis-warendorf/oelde/artikel/investor-ralf-haske-stellt-plaene-fuer-kita-neubau-vor-1758550810). That it opened there in September 2026 says [the city's app](https://www.oelde.app/news/aktuelles-der-stadt-oelde-/kita-die-langstruempfe-eroeffnet-am-neuen-standort-in-oelde).

Estimates are what trees or shade hide from above, the exact shape of climbing frames and nets, benches and bins, and the garden of Die Sprösslinge, for which there is no open photo. The height of Die Langstrümpfe comes from its shadow, and its sides, back and garden are estimates. The `notes` of each file say more.

## The sports ground in Lette

The clubhouse, the stand and the four models named `sportpark-lette-*` are drawn by `site/scripts/art/oelde-sportpark-lette.mjs` and `oelde-sportpark-platz.mjs`. All pages were checked on December 27, 2026:

- **Outlines, paving, painted lines, goals, hedges and masts:** measured in the aerial photo of Geobasis NRW, March 2026, 10 cm to a dot, Datenlizenz Deutschland Zero 2.0. The outlines of the two buildings come from [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0.
- **Heights and roofs:** measured in the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) of Geobasis NRW, flights in May and June 2024, Datenlizenz Deutschland Zero 2.0.
- **Walls, windows, doors, seats, fences and colors:** the photos on [the club's own page](https://www.vfb-lette.de/), which were only looked at. None of them are in this repository.
- **What was built when:** the city on [the groundbreaking of June 2022](https://www.oelde.de/de/rathaus/veroeffentlichungen/pressemitteilungen/2019-2023/2022/juni-2022/spatenstich-in-lette/), and Die Glocke on [the opening of September 1, 2024](https://www.die-glocke.de/kreis-warendorf/oelde/artikel/lettes-treffpunkt-um-freunde-und-freude-zu-finden-1725204368).
- **The solar plant on the clubhouse:** its size, its 232 modules and its start come from the Marktstammdatenregister, like all others.

Estimates are the wall under the porch, the tables, planters and shrubs, the boards for the score, and the tennis lines, which have the sizes of the rules. The boards of the sponsors and the crest are plain, without names.

## The town hall

The three models named `rathaus-*` are drawn by `site/scripts/art/oelde-rathaus.mjs` and the files beside it. All pages were checked on December 27, 2026:

- **Outlines:** [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, with walls set straight after the 3D mesh.
- **Heights, roofs and the ground:** the laser scan and the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) of Geobasis NRW, Datenlizenz Deutschland Zero 2.0.
- **Paving, beds and the spots of the fountain, racks and lamps:** the aerial photos of Geobasis NRW, March 2026, Datenlizenz Deutschland Zero 2.0.
- **Walls, windows, copper, doors, signs and the fountain:** the photos listed under `shapeSources` in `buildings/w323958644.json` and `buildings/w346630533.json`, which were only looked at and measured. Their licenses don't allow copies, so none is in this repository, and every picture on the models is drawn by code.
- **The letters over the entrance:** outlines of the font [Fira Sans](https://github.com/mozilla/Fira), SIL Open Font License 1.1.

Estimates are the rooms, blinds and plants behind the windows, the posters, the wording of small signs, each stone and shrub, the bicycles, and the sides that trees hide. The `notes` of each model name its own.

## The library

The Stadtbücherei and the square around it are drawn by `site/scripts/art/oelde-buecherei.mjs` and `oelde-buecherei-platz.mjs`. All pages were checked on December 27, 2026:

- **Outline:** [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0.
- **Roof, eaves and heights:** measured in the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) of Geobasis NRW, 2024, Datenlizenz Deutschland Zero 2.0.
- **Where things stand on the square:** the aerial photos of Geobasis NRW, March 2026, 10 cm to a dot, Datenlizenz Deutschland Zero 2.0.
- **Windows, moldings, porches, portal, steps, stones and street furniture:** measured in photos on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Stadtb%C3%BCcherei_Oelde) by Ath (CC0), in three photos that LordV1st sent, and in the views of the [Architektur-Bildarchiv](https://www.architektur-bildarchiv.de/), which were only looked at. None of these photos are in this repository, and no person is drawn.

Every surface, sign and picture is drawn by the scripts. The `notes` of each file say what is assumed.

## St. Johannes

The model `st-johannes` is drawn by `site/scripts/art/oelde-johannes.mjs`. All pages were checked on December 27, 2026:

- **The plan:** [OpenStreetMap](https://www.openstreetmap.org/way/37421696), ODbL 1.0.
- **Roofs, eaves, buttresses and the ground:** measured in the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) of Geobasis NRW, flights in May and June 2024, Datenlizenz Deutschland Zero 2.0. The height of the tower is from the [Heimatverein Oelde](https://heimatverein-oelde.de/oelder-wasser/).
- **Windows, ledges, tracery, clocks and colors:** measured in photos, whose viewpoints were worked out from the plan and the mesh. The free ones are on Wikimedia Commons: [Oelde - St. Johannes - 3](https://commons.wikimedia.org/wiki/File:Oelde_-_St._Johannes_-_3.jpg) (Ath, CC0) and [St. Johannes der Täufer](https://commons.wikimedia.org/wiki/File:St._Johannes_der_T%C3%A4ufer_(Kirche_in_Oelde).JPG) (Kanada2000, CC BY-SA 3.0). For the choir, the chapel, the sacristy and the northern side, pictures of the [Architektur-Bildarchiv](https://www.architektur-bildarchiv.de/s/index0.html?q=&c=1366) were only looked at. They are under license, so none of them may go into this repository.

Every stone, tile, pane and door is drawn by code, and nothing is copied from a photo. Estimates are the patterns and colors of the stained glass, single stones, the southern side of the nave and its wing, where trees hide much of the photos, the figure at the main door, and the parts of the tower that no photo shows close up. The `notes` of each file say more.

## The Marienhospital

The hospital and what stands around it are drawn by `site/scripts/art/oelde-marienhospital.mjs` and the files beside it. All pages were checked on December 28, 2026:

- **Outline:** [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, with walls set straight after the state's buildings.
- **Heights:** the [3D buildings (LoD2)](https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/3d-gebaeudemodelle) of Geobasis NRW, Datenlizenz Deutschland Zero 2.0, and photos whose cameras were worked out.
- **Where things stand and grow:** the aerial photo of Geobasis NRW, March 2026, 10 cm to a dot, Datenlizenz Deutschland Zero 2.0.
- **Windows, joints, balconies, stairs, signs and plants:** 13 views in the [Architektur-Bildarchiv](https://www.architektur-bildarchiv.de/), which were only looked at and measured. They are not free, so none is in this repository, and every surface and sign is drawn by the scripts.

Estimates are the northern side of the eastern building, the side of the tower that no photo shows, the rooms, the position of each shutter, the antennas, each shrub, and the small print on signs. The `notes` of both models name them.

## The Schwarze distillery

The five models named `brennerei-*` are drawn by `site/scripts/art/oelde-brennerei.mjs` and the files beside it: the brick hall with the wings around the courtyard, the white brewhouse with its tower and chimney, Herrenstraße 9, the Volkshochschule at the corner, and the beds and old stills. All pages were checked on December 28, 2026:

- **Outlines:** [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, with walls set straight after the 3D mesh.
- **Heights and roofs:** measured in the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) of Geobasis NRW, 2024, Datenlizenz Deutschland Zero 2.0.
- **Walls, windows, signs, stills and beds:** the 21 views of the [Architektur-Bildarchiv](https://www.architektur-bildarchiv.de/), a photo by GeorgDerReisende on [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Herrenstra%C3%9Fe_9%2C_1%2C_Oelde%2C_Landkreis_Warendorf.jpg) (CC BY-SA 4.0), and for the inside of the hall the floor plan and photos on [heinze.de](https://www.heinze.de/architekturobjekt/anno-1664-barschule-oelde/13145614/). They were only looked at and measured. None of them are in this repository, and every picture on the models is drawn by code.
- **The black letters on the walls:** outlines of the fonts [UnifrakturMaguntia and UnifrakturCook](https://unifraktur.sourceforge.net/), Copyright (c) 2010 j. 'mach' wust and (c) 2009 Peter Wiegel, SIL Open Font License 1.1.

Estimates are the paving of the courtyard and the sides of the brewhouse and the corner house toward it, which were a building site in the photos, the rooms behind most windows, the bottles, the plants, and the wording of small signs. The company's mark shows a head. The models show a still in its place, because no people are drawn. The `notes` of each model name its own.

## The Stadtwerke Ostmünsterland

The house at Albert-Einstein-Straße 14 and its yard are drawn by `site/scripts/art/oelde-stadtwerke.mjs` and the files beside it. All pages were checked on December 28, 2026:

- **Outline:** [OpenStreetMap](https://www.openstreetmap.org/way/1110220701), ODbL 1.0, with walls set straight after the aerial photo.
- **The plan, the roof, and where things stand and grow:** the aerial photo of Geobasis NRW, March 2026, 10 cm to a dot, Datenlizenz Deutschland Zero 2.0.
- **Heights:** the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) and the height models of Geobasis NRW, Datenlizenz Deutschland Zero 2.0, and photos whose cameras were worked out.
- **Bricks, windows, the entrance, signs, flags, lamps, dogwood and the public charging column:** ten photos that LordV1st took in December 2026. They were only looked at and measured. None of them is in this repository, and every surface and sign is drawn by the scripts.

Estimates are the side toward the garden, whose windows follow the 3D mesh, the rooms, what is under the shelter's roof, the back of the sign, the tables, the shrubs in the garden and the small print on signs. The `notes` of both models name them.

## Workout Fitness, Wellness & Spa

The gym at Albert-Einstein-Straße 1 with its terrace, stairs and parking lot is drawn by `site/scripts/art/oelde-workout.mjs` and the files beside it. All of it was checked on December 28, 2026:

- **Outline:** [OpenStreetMap](https://www.openstreetmap.org/way/884651787), ODbL 1.0, with walls set straight after the aerial photo.
- **The plan, the roof, and where things stand and grow:** the aerial photo of Geobasis NRW, March 2026, 10 cm to a dot, Datenlizenz Deutschland Zero 2.0. The parking lot was still being paved then, so its edges and bays also follow the photos.
- **Heights:** the height models of Geobasis NRW, Datenlizenz Deutschland Zero 2.0, and photos whose cameras were worked out.
- **Walls, windows, signs, the railing, lamps and shrubs:** ten photos that LordV1st took in December 2026. They were only looked at and measured. None of them is in this repository, and every surface and sign is drawn by the scripts.

Estimates are the rooms behind the windows, the first window of the hall behind the conifer, how far the solar panels are tilted, which signs shine at night, some of the bays, and the kinds of the shrubs. The `notes` of both models and of `extras/workout-fitness-oelde.json` name them.

## The padel hall of the Motions Racket Club

The hall at Albert-Einstein-Straße 4 and its yard are drawn by `site/scripts/art/oelde-padelhalle.mjs` and the files beside it. All pages were checked on December 28, 2026:

- **Outline:** [OpenStreetMap](https://www.openstreetmap.org/way/1110220707), ODbL 1.0, with walls set straight after the aerial photo.
- **The roof, its 722 solar modules, the retaining wall and the hedges:** the aerial photo of Geobasis NRW, March 2026, 10 cm to a dot, Datenlizenz Deutschland Zero 2.0. The register of power plants counts 722 modules too.
- **Heights:** the [surface model bDOM50](https://www.opengeodata.nrw.de/produkte/geobasis/hm/bdom50_las/bdom50_las/) of the same flight, the height model of the ground and the [3D mesh](https://www.gis.nrw.de/geobasis/3D_mesh/SceneServer) of Geobasis NRW, Datenlizenz Deutschland Zero 2.0.
- **The north and west side, signs, gates, windows, wall, fence, lamps, stands for bicycles and containers:** four photos that LordV1st took in December 2026, whose cameras were worked out. They were only looked at and measured. None of them is in this repository, cars and number plates were left out, and every surface and sign is drawn by the scripts.
- **Name, address, and how many courts there are:** the [club's own page](https://motions-racket.club/padel-courts/oelde), seven inside and two in the open.

Estimates are the south and the east side, which follow the 3D mesh, what shows through the windows, how deep the porch is, the place of the two courts in the open to about a meter, their cages, which follow the usual measures, and the low plants at the corner. The `notes` of the models name them.

## Twelve homes between Zur Polterkuhle and Otfried-Preußler-Straße

Twelve ordinary homes with six garages are drawn by `site/scripts/art/oelde-polterkuhle.mjs`, and the fences, walls and beds in front of them by `oelde-polterkuhle-gaerten.mjs`. Lamps and young trees are in `extras/polterkuhle-oelde.json`, and hedges in the three files `extras/hecken-*.json`. All of it was checked on December 28, 2026:

- **Outlines:** [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0.
- **Heights and roofs:** the [3D buildings (LoD2)](https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/3d-gebaeudemodelle) of Geobasis NRW, Datenlizenz Deutschland Zero 2.0.
- **Chimneys, roof windows, solar panels, hedges and the islands in the roadway:** the aerial photo of Geobasis NRW, March 2026, 10 cm to a dot, Datenlizenz Deutschland Zero 2.0.
- **Walls, windows, doors, colors and fences:** a private recording from the street, December 2026. It was only looked at and measured. It isn't published, and nothing of it is in this repository.

Estimates are every wall that can't be seen from the street, what cars and hedges hide, and each single shrub. So are the kinds of most hedges: only beech and ivy could be told for sure. The `notes` of each building name its own. These are private homes: they are only called "Haus", and house numbers, cars, decorations and what people left outside are left out.

## Three buildings after the district's oblique photos

The Jugendamt beside the town hall, the shops on Ruggestraße and the hall beside the Kreuzkirche in Stromberg are drawn by `site/scripts/art/oelde-schraegbilder.mjs`. Nobody published a free photo that shows them well. All of it was checked on December 28, 2026:

- **Outlines:** [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0.
- **Heights, roofs, walls, windows, the canopy and the pergola:** the oblique aerial photos of 2019 on the [map portal](https://geoportal.kreis-warendorf.de/) of the district, "Kreis Warendorf", and the 3D mesh made from them. They were only looked at and measured. None of them is in this repository, and the page never shows them, because they show homes and gardens. The portal's [terms](https://geoportal.kreis-warendorf.de/extra/nutzungsbedingungen) name the Datenlizenz Deutschland Namensnennung for the district's own maps. **The district was not asked whether this includes these photos,** and it has not confirmed it. On December 28, 2026, the page's operator decided to show the three buildings without asking. If the district objects, take out `w257514879`, `w346630577`, `w931362193` and `w931362194` in `buildings/`.
- **Colors of the roofs, and whether they still look like that:** the aerial photo of Geobasis NRW, March 2026, Datenlizenz Deutschland Zero 2.0.

Estimates are the shop windows under the canopy, how windows are divided, the door of the Jugendamt and its canopy, the posts of the pergola and of the roofed way, and the walls of the small wing between hall and church. The `notes` of each building name its own.

## The listed monuments

24 small monuments and the 14 stations of the Großer Kreuzweg were built in Blender with the scripts in `site/scripts/blender/` and put on the map by `site/scripts/art/oelde-denkmaeler.mjs`. St. Vitus in Lette, St. Vitus in Sünninghausen, St. Lambertus and the Kapelle St. Georg in Stromberg, the castle wall there, the windmill in Lette and Haus Geist are drawn by scripts of their own in `site/scripts/art/`. All pages were checked on December 28, 2026:

- **What each looks like:** photos on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Cultural_heritage_monuments_in_Oelde) by Ath and Creosoph (CC0 1.0), GeorgDerReisende, Michael Schmalenstroer, W.Strickling and Wik FGK (CC BY-SA 4.0), Andreas Vogel and Kateer (CC BY-SA 3.0), smial (Free Art License 1.3) and Chris06 (public domain), and for the cross on Haus-Geist-Weg one by LordV1st. They were only looked at and measured. None of them is in this repository, and every surface is drawn by code. The `notes` of each model say whose photos it follows.
- **Plans of two churches:** Albert Ludorff, Bau- und Kunstdenkmäler von Westfalen, Kreis Beckum, 1897, in the public domain, from the same place.
- **Outlines:** [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0.
- **Heights and roofs of the seven large ones:** the 3D mesh that the district, "Kreis Warendorf", made from its oblique aerial photos of 2019, on its [map portal](https://geoportal.kreis-warendorf.de/). It was only measured, and the page never shows it. The portal's [terms](https://geoportal.kreis-warendorf.de/extra/nutzungsbedingungen) name the Datenlizenz Deutschland Namensnennung for the district's own maps. **The district was not asked whether this includes the mesh,** and it has not confirmed it. On December 28, 2026, the page's operator decided to go on without asking. If the district objects, revert the commit "Bring back the seven large monuments".
- **Where things stand, and whether they still look like that:** the aerial photo of Geobasis NRW, March 2026, 10 cm to a dot, Datenlizenz Deutschland Zero 2.0.

Nobody publishes how tall the small ones are, so all their sizes but those of the cross on Haus-Geist-Weg are estimated from what stands beside them in the photos. So are the backs that no photo shows. Names of private people on plinths and plaques are only hinted at, as lines that nobody can read.
