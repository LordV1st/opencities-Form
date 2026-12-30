# City data license

This covers everything in `places/`. The code is under the [MIT License](LICENSE).

City data is made available under the [Open Database License 1.0 (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/), because it is built on OpenStreetMap. Facts, shapes and businesses that people contribute here are under the same license.

In short, you can use it for anything, including commercial work, if you:

- **Credit it.** Show "© OpenStreetMap contributors" linked to openstreetmap.org/copyright, "OpenCities", and the other sources listed in that place's `place.json`. The viewer does this for you. [ATTRIBUTION.md](ATTRIBUTION.md) has a credit to copy.
- **Share improvements.** If you publish an improved version of the data, share it under the ODbL too. Your own app and images made from the map stay yours.

This summary is not the license. Please read the full text.

## Not included: the music

The background music on opencities.dev is not in this repository and is not covered by the MIT License or the ODbL. It was made with ElevenLabs Music through Higgsfield for the site only. Please don't copy or reuse it.

## Sources under other terms

A place with sources of its own lists them in `SOURCES.md` in its folder, such as [Vancouver's](places/ca/vancouver/SOURCES.md). They are part of this license. Sources that many places share are here.

- **Some websites and links to official records** in `about.json`, and names in other languages in `place.json`: from [Wikidata](https://www.wikidata.org/), in the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Aerial photos elsewhere in the US:** USDA NAIP, public domain. Treetops in parks are found in the same photos, read through Microsoft's Planetary Computer.
- **France:** building heights and materials from IGN's [BD TOPO](https://geoservices.ign.fr/bdtopo) and aerial photos from [BD ORTHO](https://geoservices.ign.fr/bdortho), under the [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/), cropped, recolored and simplified.
- **The Netherlands:** heights and shapes of roofs from [3DBAG](https://docs.3dbag.nl/en/copyright/) by tudelft3d and 3DGI, and aerial photos from Beeldmateriaal Nederland's [Luchtfoto 2025](https://data.overheid.nl/dataset/80585-luchtfoto-beeldmateriaal-2025-25cm-rgb-open-data), both under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Trees come from the laser scan [AHN4](https://www.ahn.nl/), in the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Mainland Portugal:** aerial photos from the [Ortofotos 25 cm, 2025](https://dados.gov.pt/pt/datasets/ortofotos-25-cm-portugal-continental-2025/) by Direção-Geral do Território, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped, recolored and simplified. Treetops in parks are found in the same photos. Ground heights in Nazaré come from the same agency's [laser scan of 2024 and 2025](https://dados.gov.pt/pt/datasets/dados-lidar-de-portugal-continental/), CC BY 4.0, read through [Mapterhorn](https://mapterhorn.com/attribution) and simplified. Houses there that OpenStreetMap lacks come from the Overture Maps Foundation (Global ML Building Footprints, licensed by Microsoft under the ODbL).
- **Laser scans and US ground heights:** US Geological Survey, public domain.
- **Ground heights in places made with `npm run new`:** [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), which combines several open sources.
- **Landmark shapes** in San Francisco, Chicago, London, Itahari and Singapore come from the five MIT projects below, changed to fit this map.

## Slop San Francisco (github.com/unable12/slop-sanfrancisco)

MIT License

Copyright (c) 2026 Mr.doob
Copyright (c) 2026 Kamil (@unable0_) — San Francisco contributions

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Chicago Open World (github.com/AllStreets/Chicago-Open-World)

MIT License

Copyright (c) 2026 Connor Evans

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Boris Bikes (github.com/terminum-labs/boris-bikes)

MIT License

Copyright (c) 2026 Boris Bikes contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Streetahari (github.com/Aayush0966/Streetahari)

MIT License

Copyright (c) 2026 Aayush Budhathoki

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Singaride (github.com/rajivjc/singaride)

MIT License

Copyright (c) 2026 Rajiv Cheriyan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## The globe

The globe on the site uses NASA's Blue Marble picture, which is public domain.

## The sky

The following adaptations are under the MIT License:

- [Jetpack City](https://github.com/dannomayernotabot/jetpack-city/tree/b0eb1f9/src/scene): air, clouds, dome, light settings and drawing across frames. Copyright (c) 2026 dannomayernotabot
- [Cloud Lab](https://github.com/lovisdotio/cloud-lab/blob/ca81df1/engine/library.mjs): lighting values from alpine, dawn, gold, ember and moon. Copyright (c) 2026 Lovis Odin
- [Holo](https://github.com/andyszy/holo/tree/e1632d7/src/world): only the sky-light blend, sky rotation and Milky Way code, released under MIT for this contribution. Copyright (c) 2026 andyszy

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

The real sky on [Oelde's own page](eigene-seite/README.md) has these sources. `eigene-seite/sterne.mjs` turns them into `sterne.json` and `seite/mond.webp`:

- **Stars:** places, brightness and types from [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing) (CC0-1.0).
- **Moon:** [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) by NASA's Scientific Visualization Studio, from pictures of the Lunar Reconnaissance Orbiter (public domain).
- **Space station:** its way as [NASA](https://www.nasa.gov/spot-the-station/) publishes it (public domain), asked by `eigene-seite/live/iss.js`.
- **Lines of the constellations:** from [d3-celestial](https://github.com/ofrohn/d3-celestial) 0.7.35 (BSD-3-Clause):

Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
