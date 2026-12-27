# Sources for Oelde

These parts of the map are under other terms than the rest of the city data. See [DATA-LICENSE.md](../../../DATA-LICENSE.md).

- **Oelde:** aerial photos of March 4 and 5, 2026, from the [digital orthophotos](https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/luftbild-und-satellitenbildinformationen/aktuelle-luftbild-und-0) of Geobasis NRW, cropped, recolored and simplified, with paths from its [land register (ALKIS)](https://ckan.open.nrw.de/dataset/alkis-nw-grundrissdaten-geo-nrw) painted in, heights and roofs of buildings from its [3D building models (LoD2)](https://www.bezreg-koeln.nrw.de/geobasis-nrw/produkte-und-dienste/3d-gebaeudemodelle), simplified and colored after the photos, ground heights from its terrain model (DGM1), read through [Mapterhorn](https://mapterhorn.com/attribution/), and trees found in its [laser scan (3DM)](https://www.opengeodata.nrw.de/produkte/geobasis/hm/3dm_l_las/3dm_l_las/) and checked with its [surface model (nDOM50)](https://www.opengeodata.nrw.de/produkte/geobasis/hm/ndom50_tiff/ndom50_tiff/), all under the [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). Bus lines, stops and times come from the timetables of DELFI e.V. through [gtfs.de](https://gtfs.de/en/feeds/de_nv/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cut to the map and evened out between stops, along lines from OpenStreetMap.

## The railway

`rails.json` is drawn by `site/scripts/art/oelde-rails.mjs`:

- **Tracks, switches, signals, mileposts and platforms:** [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
- **Heights of the rails and the bank, and the way under each bridge:** Geobasis NRW, DGM1, through [Mapterhorn](https://mapterhorn.com/attribution/), Datenlizenz Deutschland Zero 2.0.
- **Masts, platform surfaces, roofs and lamps from the freight yard to the eastern end of the station:** measured in the aerial photo of Geobasis NRW, March 2026.
- **Trains of RE 6 and RB 69:** the regional timetable of DELFI e.V. through [gtfs.de](https://gtfs.de/en/feeds/de_rv/), CC BY 4.0, for Tuesday, January 12, 2027. It names no tracks and no train types, so the side each train stops on and its length are estimates.
- **How things look** comes from open photos, which were looked at and not copied: [Bahnhof Oelde](https://commons.wikimedia.org/wiki/File:Bahnhof_Oelde.jpg) (Stefan Flöper, CC BY-SA 4.0), [Bahnhof, 1](https://commons.wikimedia.org/wiki/File:Bahnhof,_1,_Oelde,_Landkreis_Warendorf.jpg) and [Bahnhof, 2](https://commons.wikimedia.org/wiki/File:Bahnhof,_2,_Oelde,_Landkreis_Warendorf.jpg) (GeorgDerReisende, CC BY-SA 4.0), [Bahnstrecke Hamm-Minden, Oelde](https://commons.wikimedia.org/wiki/File:Bahnstrecke_Hamm-Minden,_Oelde.JPG) (Andreas Vogel, CC BY-SA 3.0), [Regio-Train Oelde](https://commons.wikimedia.org/wiki/File:Regio-Train_Oelde.jpg) (Optimist4343, CC BY-SA 3.0) and [RRX 462 012](https://commons.wikimedia.org/wiki/File:RRX_462_012_Bielefeld_2309061459.jpg) (CC BY-SA 4.0).

Estimates are the masts outside that stretch (one row every 62 m), the thickness of the bridges and their walls, the heights of roofs, lamps and signs, and what the signals show.
