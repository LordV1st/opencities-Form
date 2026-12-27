// The well-known places in the list. `camera` is latitude, longitude, compass direction, meters away, how far it looks
// down, and how many meters above the ground around it. `at` is where the place stands, so that people who start walking
// there face it.
export const SIGHTS = [
  { slug: "innenstadt", name: "Innenstadt", line: "Marktplatz mit St. Johannes", camera: [51.8255, 8.1435, 62, 270, 0.2], at: [51.825687, 8.143786], ids: ["w37421696"], link: "https://de.wikipedia.org/wiki/St._Johannes_(Oelde)" },
  { slug: "stadtkirche", name: "Stadtkirche", line: "Evangelische Kirche, Lange Straße", camera: [51.82468, 8.1443, 48, 46, 0.36, 11], at: [51.824685, 8.14432], ids: ["w85446206"] },
  { slug: "alte-post", name: "Alte Post", line: "Bahnhofstraße", camera: [51.82806, 8.14269, 215, 44, 0.4, 8], at: [51.828061, 8.142689], ids: ["w257514880"] },
  { slug: "busbahnhof", name: "Busbahnhof", line: "Mit Bahnhof und Bussen nach Fahrplan", camera: [51.82897, 8.14405, 335, 150, 0.6, 1], at: [51.829, 8.14415], ids: ["r1583589"] },
  { slug: "st-joseph", name: "St. Joseph", line: "Katholische Kirche, Wibbeltstraße", camera: [51.83442, 8.1467, 48, 95, 0.3, 14], at: [51.834445, 8.147122], ids: ["w115432776"], link: "https://www.katholischinoelde.de/st-joseph" },
  { slug: "potts-brauerei", name: "Pott’s Brauerei", line: "Brauerei an der Straße In der Geist", camera: [51.8104, 8.1338, 308, 75, 0.2, 5], at: [51.811361, 8.132205], ids: ["w692051091", "w692051090", "w692051089", "w692051088", "w1039998762"], link: "https://www.potts.de/" },
  { slug: "axtbach-arena", name: "Axtbach-Arena", line: "Sporthalle, Wiedenbrücker Straße", camera: [51.82777, 8.15616, 28, 66, 0.13, 6], at: [51.82776, 8.15624], ids: ["w1357178817"], link: "https://www.oelde.de/de/oelde-erleben/sport/sportanlagen/" },
  { slug: "klipp-klapp", name: "Klipp Klapp", line: "Kindermuseum im Vier-Jahreszeiten-Park", camera: [51.8188, 8.1424, 125, 60, 0.25, 8], at: [51.81846, 8.143326], ids: ["w209792318", "w35216919"], link: "https://www.vier-jahreszeiten-park.de/de/kindermuseum-klipp-klapp/" },
  { slug: "burg-stromberg", name: "Burg Stromberg", line: "Paulusturm und Mallinckrodthaus", camera: [51.8011, 8.2028, 150, 110, 0.28, 20], at: [51.800829, 8.203399], ids: ["w378717156", "w193031468"], link: "https://www.burgdorf-stromberg.de/de/kultur-geschichte/mallinckrodthaus-und-paulusturm/" },
  { slug: "kreuzkirche", name: "Kreuzkirche", line: "Wallfahrtskirche in Stromberg", camera: [51.8004, 8.2027, 160, 70, 0.22, 28], at: [51.79971, 8.20313], ids: ["w37998693"], link: "https://www.baukunst-nrw.de/objekte/2761-wallfahrtskirche-zum-hl-kreuz-in-stromberg" },
  { slug: "haus-nottbeck", name: "Haus Nottbeck", line: "Museum für Westfälische Literatur", camera: [51.8206, 8.2296, 20, 120, 0.5, 8], at: [51.820543, 8.229135], ids: ["w64591079", "w64591072", "w64591105"], link: "https://de.wikipedia.org/wiki/Haus_Nottbeck" },
  { slug: "haus-vornholz", name: "Haus Vornholz", line: "Schloss mit Wassergräben bei Ostenfelde", camera: [51.86853, 8.08543, 262, 84, 0.3, 8], at: [51.868535, 8.085408], ids: ["w38000528", "w159109237", "w46677593"], link: "https://de.wikipedia.org/wiki/Haus_Vornholz" },
  { slug: "lette", name: "Lette", line: "Ort im Norden mit der Kirche St. Vitus", camera: [51.88485, 8.1586, 20, 170, 0.32, 6], at: [51.88484, 8.15866], ids: ["w289395113"] },
  { slug: "suenninghausen", name: "Sünninghausen", line: "Ort im Süden mit der Kirche St. Vitus", camera: [51.7679, 8.149, 330, 170, 0.32, 8], at: [51.767897, 8.149031], ids: ["w360022642"] },
];
