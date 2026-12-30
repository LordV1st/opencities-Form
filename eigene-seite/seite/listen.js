// Kinds of places that people browse, in the list of places and in the search. `kinds` are the words of orte.json, and `words` are others that people type for them.
// A `mixed` list holds things that have little in common, so whoever searches for one of its kinds finds the places and not the list. `hint` stands below the places, with the page behind `link`.
export const LISTS = [
  { id: "essen", name: "Essen und Trinken", kinds: ["Restaurant", "Imbiss", "Gaststätte", "Café", "Bar", "Bäckerei"] },
  { id: "einkaufen", name: "Einkaufen", kinds: ["Supermarkt", "Getränkemarkt", "Drogerie", "Fleischerei", "Kiosk", "Mode", "Schuhe", "Juwelier", "Parfümerie", "Blumen", "Schreibwaren", "Spielwaren", "Elektronik", "Möbel", "Baumarkt", "Gartenmarkt", "Tierbedarf", "Fahrräder", "Optiker", "Wochenmarkt", "Geschäft"] },
  { id: "banken", name: "Banken", kinds: ["Bank"], words: ["Bargeld", "Geld abheben"] },
  { id: "apotheken", name: "Apotheken", kinds: ["Apotheke"], words: ["Notapotheke", "Notdienst", "Apothekennotdienst", "Medikamente"], hint: "Welche Apotheke nachts und am Wochenende Notdienst hat:", link: "https://www.aponet.de/apotheke/notdienstsuche" },
  { id: "aerzte", name: "Ärzte und Therapie", kinds: ["Arzt", "Zahnarzt", "Physiotherapie", "Ergotherapie"], words: ["Zahnärzte", "Praxis", "Praxen", "Arztpraxis", "Hausarzt", "Krankengymnastik", "Notdienst", "Bereitschaftsdienst"], hint: "Außerhalb der Sprechzeiten hilft der ärztliche Bereitschaftsdienst unter 116117, in Lebensgefahr der Notruf 112." },
  { id: "tanken", name: "Tankstellen", kinds: ["Tankstelle", "Waschanlage"], words: ["Tanken", "Benzin", "Diesel", "Autowäsche"] },
  { id: "parken", name: "Parkplätze", kinds: ["Parkplatz", "Fahrradständer"], words: ["Parken", "Fahrradparkplatz"] },
  { id: "toiletten", name: "Toiletten", kinds: ["Toilette"], words: ["WC", "Klo"] },
  { id: "post", name: "Post und Pakete", kinds: ["Post", "Briefkasten", "Paketautomat"], words: ["Briefkästen", "Paketautomaten", "Packstation", "Packstationen"] },
  { id: "wertstoffe", name: "Altglas und Altkleider", kinds: ["Altglas", "Altkleider", "Wertstoffe"], words: ["Glascontainer", "Container", "Recycling", "Flaschencontainer"] },
  { id: "spielplaetze", name: "Spielplätze", kinds: ["Spielplatz"] },
  { id: "schulen", name: "Schulen und Kitas", kinds: ["Schule", "Kita", "Volkshochschule", "Musikschule", "Nachhilfe", "Fahrschule"], words: ["Kindergarten", "Kindergärten", "Schüler", "Schülerzahlen"], hint: "Im Schuljahr 2025/26 lernten an den Oelder Schulen zusammen etwa 3.370 Kinder und Jugendliche." },
  { id: "freizeit", name: "Freizeit und Kultur", kinds: ["Sport", "Park", "Schwimmbad", "Kino", "Museum", "Bücherei", "Bücherschrank", "Bühne", "Kultur", "Treffpunkt", "Veranstaltungen", "Sehenswürdigkeit", "Naturschutzgebiet", "Tiergehege", "Minigolf", "Bowling", "Golf", "Reiten", "Fitness", "Verein"] },
  { id: "geschichte", name: "Kunst und Geschichte", kinds: ["Kunstwerk", "Denkmal", "Schloss", "Historisches Gebäude", "Bodendenkmal"], words: ["Skulptur", "Statue", "Ehrenmal"] },
  { id: "unterkunft", name: "Übernachten", kinds: ["Hotel", "Pension", "Wohnmobilstellplatz"], words: ["Unterkunft", "Gästehaus", "Camping"] },
  { id: "service", name: "Rathaus und Service", mixed: true, kinds: ["Rathaus", "Amt", "Polizei", "Feuerwehr", "Hilfsdienst", "Defibrillator", "Tierarzt", "Stadtwerke", "Hochwasserschutzbecken", "Soziales", "Pflegeheim", "Friedhof", "Friseur", "Reisebüro", "Zeitung", "Werkstatt", "Autohaus"], words: ["Tierärzte", "Defi"] },
  { id: "firmen", name: "Büros und Handwerk", mixed: true, kinds: ["Versicherung", "Kanzlei", "Immobilien", "Finanzberatung", "Gärtnerei", "Brauerei", "Brennerei", "Dachdecker", "Elektriker", "Heizung und Klima", "Tischlerei", "Steinmetz", "Orgelbau", "Druckerei", "Firma"], words: ["Rechtsanwalt", "Notar", "Handwerker"] },
  { id: "kirchen", name: "Kirchen", kinds: ["Kirche", "Pfarrbüro"] },
  { id: "halte", name: "Haltestellen", kinds: ["Haltestelle", "Bahnhof"] },
];
/** The themes and lists that the empty search offers first, by their ids. */
export const OFFERED = ["bus", "muell", "essen", "einkaufen", "apotheken", "parken"];
