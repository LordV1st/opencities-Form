// The aircraft that airlines fly, by the short name of the international list: what to call it and which shape the map draws.
// Whatever isn't here counts as someone's own aircraft and stays without a name on the map, so leave business jets out.
const jet = "jet", wide = "wide", four = "four", prop = "prop";
export const TYPES = {
  A19N: ["Airbus A319neo", jet], A20N: ["Airbus A320neo", jet], A21N: ["Airbus A321neo", jet], A318: ["Airbus A318", jet], A319: ["Airbus A319", jet], A320: ["Airbus A320", jet], A321: ["Airbus A321", jet],
  A306: ["Airbus A300", wide], A30B: ["Airbus A300", wide], A3ST: ["Airbus Beluga", wide], A337: ["Airbus Beluga XL", wide], A310: ["Airbus A310", wide], A332: ["Airbus A330-200", wide], A333: ["Airbus A330-300", wide], A338: ["Airbus A330-800neo", wide], A339: ["Airbus A330-900neo", wide],
  A342: ["Airbus A340-200", four], A343: ["Airbus A340-300", four], A345: ["Airbus A340-500", four], A346: ["Airbus A340-600", four], A359: ["Airbus A350-900", wide], A35K: ["Airbus A350-1000", wide], A388: ["Airbus A380", four],
  BCS1: ["Airbus A220-100", jet], BCS3: ["Airbus A220-300", jet],
  B733: ["Boeing 737-300", jet], B734: ["Boeing 737-400", jet], B735: ["Boeing 737-500", jet], B736: ["Boeing 737-600", jet], B737: ["Boeing 737-700", jet], B738: ["Boeing 737-800", jet], B739: ["Boeing 737-900", jet], B37M: ["Boeing 737 MAX 7", jet], B38M: ["Boeing 737 MAX 8", jet], B39M: ["Boeing 737 MAX 9", jet], B3XM: ["Boeing 737 MAX 10", jet],
  B741: ["Boeing 747", four], B742: ["Boeing 747", four], B743: ["Boeing 747", four], B744: ["Boeing 747-400", four], B748: ["Boeing 747-8", four], B752: ["Boeing 757-200", jet], B753: ["Boeing 757-300", jet], B762: ["Boeing 767-200", wide], B763: ["Boeing 767-300", wide], B764: ["Boeing 767-400", wide],
  B772: ["Boeing 777-200", wide], B77L: ["Boeing 777-200LR", wide], B773: ["Boeing 777-300", wide], B77W: ["Boeing 777-300ER", wide], B778: ["Boeing 777-8", wide], B779: ["Boeing 777-9", wide], B788: ["Boeing 787-8", wide], B789: ["Boeing 787-9", wide], B78X: ["Boeing 787-10", wide], MD11: ["McDonnell Douglas MD-11", wide],
  CRJ1: ["Bombardier CRJ100", jet], CRJ2: ["Bombardier CRJ200", jet], CRJ7: ["Bombardier CRJ700", jet], CRJ9: ["Bombardier CRJ900", jet], CRJX: ["Bombardier CRJ1000", jet],
  E135: ["Embraer 135", jet], E145: ["Embraer 145", jet], E170: ["Embraer 170", jet], E75S: ["Embraer 175", jet], E75L: ["Embraer 175", jet], E190: ["Embraer 190", jet], E195: ["Embraer 195", jet], E290: ["Embraer 190-E2", jet], E295: ["Embraer 195-E2", jet],
  F70: ["Fokker 70", jet], F100: ["Fokker 100", jet], RJ85: ["Avro RJ85", four], RJ1H: ["Avro RJ100", four], B461: ["BAe 146", four], B462: ["BAe 146", four], B463: ["BAe 146", four], SU95: ["Suchoi Superjet 100", jet], C919: ["Comac C919", jet],
  AT43: ["ATR 42", prop], AT45: ["ATR 42", prop], AT46: ["ATR 42", prop], AT72: ["ATR 72", prop], AT75: ["ATR 72", prop], AT76: ["ATR 72", prop], DH8A: ["Dash 8-100", prop], DH8B: ["Dash 8-200", prop], DH8C: ["Dash 8-300", prop], DH8D: ["Dash 8-400", prop], SF34: ["Saab 340", prop], SB20: ["Saab 2000", prop], JS41: ["Jetstream 41", prop], D328: ["Dornier 328", prop], AN26: ["Antonow An-26", prop], ATP: ["BAe ATP", prop],
  A124: ["Antonow An-124", four], IL76: ["Iljuschin Il-76", four],
};
