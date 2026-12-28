// The faces of road signs, drawn as the German road traffic act shows them. Everything is drawn here, so there is nothing to download.
// A face is 100 units wide and high, whatever its real shape: `SIGNS` holds how wide and high it is in meters.
type Pen = CanvasRenderingContext2D;
const RED = "#c1121c", BLUE = "#0a56a4", YELLOW = "#f5c400", WHITE = "#f7f7f4", BLACK = "#17181a", BROWN = "#6d3b1e", DIN = "\"DIN Alternate\", \"Bahnschrift\", \"DIN 1451 Std\", \"Roboto Condensed\", \"Arial Narrow\", Arial, sans-serif";

const path = (g: Pen, points: readonly (readonly [number, number])[], close = true) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const disc = (g: Pen, x: number, y: number, r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill(); };
const line = (g: Pen, wide: number, color: string, ...points: [number, number][]) => { g.lineWidth = wide; g.strokeStyle = color; g.lineJoin = "round"; g.lineCap = "round"; path(g, points, false); g.stroke(); };
const words = (g: Pen, text: string, x: number, y: number, size: number, room: number, color = BLACK, weight = 600, tall = 1) => {
  g.save(); g.translate(x, y); g.scale(1, tall); g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${weight} ${size}px ${DIN}`;
  const wide = g.measureText(text).width;
  // Words that are too long get smaller, and a little narrower too.
  if (wide > room) g.scale(room / wide, (room / wide) ** 0.6);
  g.fillText(text, 0, 0); g.restore();
};
/** A shape with soft corners: its outline is filled and drawn once more, a little thicker. */
const soft = (g: Pen, points: readonly (readonly [number, number])[], color: string, round: number) => { g.fillStyle = g.strokeStyle = color; g.lineWidth = round * 2; g.lineJoin = "round"; path(g, points); g.fill(); g.stroke(); };
const triangle = (g: Pen, down: boolean) => { const y = (v: number) => (down ? 100 - v : v); soft(g, [[6, y(93)], [94, y(93)], [50, y(8)]], RED, 5); soft(g, [[20, y(84.5)], [80, y(84.5)], [50, y(27)]], WHITE, 2.4); };
const ring = (g: Pen) => { disc(g, 50, 50, 49.5, WHITE); disc(g, 50, 50, 48, RED); disc(g, 50, 50, 36, WHITE); };
const plate = (g: Pen, color: string, edge: string, wide = 100, high = 100) => { const s = 100 / wide, t = 100 / high; g.save(); g.scale(s, t); g.fillStyle = color; g.beginPath(); g.roundRect(0.5, 0.5, wide - 1, high - 1, 5); g.fill(); g.strokeStyle = edge; g.lineWidth = 2.2; g.beginPath(); g.roundRect(3.4, 3.4, wide - 6.8, high - 6.8, 3.4); g.stroke(); g.restore(); };

/** A bicycle from the side, `s` units long. */
function bike(g: Pen, x: number, y: number, s: number, color: string) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
  g.strokeStyle = color; g.lineWidth = 6;
  for (const c of [-31, 31]) { g.beginPath(); g.arc(c, 12, 19, 0, 2 * Math.PI); g.stroke(); }
  line(g, 6, color, [-31, 12], [-13, -20], [17, -20], [-2, 12], [-31, 12]); line(g, 6, color, [-2, 12], [-17, -29]); line(g, 6, color, [31, 12], [15, -33], [26, -37]); line(g, 8, color, [-26, -30], [-9, -30]);
  g.restore();
}
/** Someone who walks. */
function walker(g: Pen, x: number, y: number, s: number, color: string) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
  disc(g, 3, -41, 9, color); line(g, 17, color, [2, -22], [-1, 6]); line(g, 9.5, color, [2, 6], [13, 26], [17, 47]); line(g, 9.5, color, [-3, 6], [-9, 28], [-23, 45]); line(g, 7, color, [4, -24], [17, -8], [25, 3]); line(g, 7, color, [-2, -24], [-15, -10], [-18, 6]);
  g.restore();
}
/** A car from the front. */
function auto(g: Pen, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = BLACK;
  path(g, [[-34, -2], [-24, -28], [24, -28], [34, -2]]); g.fill(); g.beginPath(); g.roundRect(-44, -4, 88, 27, 6); g.fill(); g.fillRect(-39, 20, 15, 12); g.fillRect(24, 20, 15, 12);
  g.fillStyle = WHITE; path(g, [[-25, -4], [-19, -22], [19, -22], [25, -4]]); g.fill(); disc(g, -31, 8, 5.5, WHITE); disc(g, 31, 8, 5.5, WHITE);
  g.restore();
}
/** A truck from the side. */
function truck(g: Pen, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = BLACK;
  g.fillRect(-20, -31, 68, 46); path(g, [[-25, 15], [-48, 15], [-48, -3], [-41, -20], [-25, -20]]); g.fill();
  g.fillStyle = WHITE; path(g, [[-42, -3], [-37, -15], [-30, -15], [-30, -3]]); g.fill();
  for (const c of [-36, 34]) { disc(g, c, 17, 11.5, WHITE); disc(g, c, 17, 9, BLACK); }
  g.restore();
}
/** A motorcycle with someone on it, from the side. */
function moto(g: Pen, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
  g.strokeStyle = BLACK; g.lineWidth = 7;
  for (const c of [-31, 31]) { g.beginPath(); g.arc(c, 22, 14, 0, 2 * Math.PI); g.stroke(); }
  g.fillStyle = BLACK; path(g, [[-30, 20], [-34, 2], [-6, 2], [16, -6], [24, 4], [10, 24], [-14, 26]]); g.fill(); line(g, 7, BLACK, [31, 22], [18, -10], [10, -14]);
  line(g, 13, BLACK, [-14, -4], [-3, -28]); line(g, 7, BLACK, [-2, -26], [13, -12]); line(g, 9, BLACK, [-14, -1], [5, 4], [2, 21]); disc(g, 2, -39, 9, BLACK);
  g.restore();
}
const arrow = (g: Pen, color: string, wide: number, from: [number, number], to: [number, number], head: number) => {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / l, dy = (to[1] - from[1]) / l, neck: [number, number] = [to[0] - dx * head, to[1] - dy * head];
  g.lineCap = "butt"; g.lineWidth = wide; g.strokeStyle = g.fillStyle = color; path(g, [from, [neck[0] + dx, neck[1] + dy]], false); g.stroke();
  path(g, [to, [neck[0] - dy * head * 0.72, neck[1] + dx * head * 0.72], [neck[0] + dy * head * 0.72, neck[1] - dx * head * 0.72]]); g.fill();
};
const said = (g: Pen, high: number, ...lines: string[]) => { plate(g, WHITE, BLACK, 100, high); lines.forEach((text, i) => words(g, text, 50, 50 + ((i - (lines.length - 1) / 2) * 84) / lines.length, (high * 0.74) / lines.length, 86, BLACK, 600, 100 / high)); };
const town = (g: Pen, [name, ...more]: string[], over: boolean) => {
  plate(g, YELLOW, BLACK, 100, 66);
  const t = 100 / 66;
  if (over) { words(g, name, 50, 50, 24, 84, BLACK, 600, t); line(g, 3.2, RED, [6, 94], [94, 6]); return; }
  words(g, name, 50, more.length > 1 ? 34 : 40, 25, 84, BLACK, 600, t); more.forEach((text, i) => words(g, text, 50, (more.length > 1 ? 63 : 72) + i * 19, 10.5, 84, BLACK, 600, t));
};

/** Every sign that can be drawn: its size in meters, and its face. `text` holds the words of a sign that has some, such as the name of a town, and `low` is how far above the ground one begins that doesn't stand over people's heads. One with two `posts` hangs between them. */
export const SIGNS: Record<string, { size: [wide: number, high: number]; low?: number; posts?: 2; draw(g: Pen, text: string[]): void }> = {
  "138-10": { size: [0.9, 0.79], draw(g) { triangle(g, false); bike(g, 50, 65, 42, BLACK); } },
  "205": { size: [0.9, 0.79], draw(g) { triangle(g, true); } },
  "206": { size: [0.9, 0.9], draw(g) { const eight = (r: number) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (Math.PI / 4) * (i + 0.5); return [50 + (r * Math.cos(a)) / Math.cos(Math.PI / 8), 50 + (r * Math.sin(a)) / Math.cos(Math.PI / 8)] as [number, number]; }); g.fillStyle = WHITE; path(g, eight(49.5)); g.fill(); g.fillStyle = RED; path(g, eight(46.5)); g.fill(); words(g, "STOP", 50, 52, 34, 78, WHITE, 700, 1.25); } },
  "215": { size: [0.6, 0.6], draw(g) { disc(g, 50, 50, 49.5, WHITE); disc(g, 50, 50, 48, BLUE); for (let k = 0; k < 3; k++) { g.save(); g.translate(50, 50); g.rotate((k * 2 * Math.PI) / 3); g.strokeStyle = g.fillStyle = WHITE; g.lineWidth = 9; g.lineCap = "butt"; g.beginPath(); g.arc(0, 0, 27, -0.25, 1.15); g.stroke(); g.rotate(-0.25); path(g, [[27 - 13, 1], [27 + 13, 1], [27, -17]]); g.fill(); g.restore(); } } },
  "222": { size: [0.6, 0.6], draw(g) { disc(g, 50, 50, 49.5, WHITE); disc(g, 50, 50, 48, BLUE); arrow(g, WHITE, 14, [27, 27], [76, 76], 30); } },
  "240": { size: [0.6, 0.6], draw(g) { disc(g, 50, 50, 49.5, WHITE); disc(g, 50, 50, 48, BLUE); walker(g, 41, 30, 40, WHITE); walker(g, 60, 33, 30, WHITE); line(g, 2.4, WHITE, [8, 54], [92, 54]); bike(g, 50, 73, 46, WHITE); } },
  "250": { size: [0.6, 0.6], draw: ring },
  "251": { size: [0.6, 0.6], draw(g) { ring(g); auto(g, 50, 50, 50); } },
  "253": { size: [0.6, 0.6], draw(g) { ring(g); truck(g, 50, 53, 56); } },
  "254": { size: [0.6, 0.6], draw(g) { ring(g); bike(g, 50, 54, 58, BLACK); } },
  "260": { size: [0.6, 0.6], draw(g) { ring(g); moto(g, 50, 36, 38); auto(g, 50, 64, 40); } },
  "267": { size: [0.6, 0.6], draw(g) { disc(g, 50, 50, 49.5, WHITE); disc(g, 50, 50, 48, RED); g.fillStyle = WHITE; g.fillRect(12, 40, 76, 20); } },
  "274": { size: [0.6, 0.6], draw(g, [speed]) { ring(g); words(g, speed, 50, 53, 46, 58, BLACK, 700, 1.12); } },
  "274.1": { size: [0.75, 0.75], draw(g) { plate(g, WHITE, BLACK); g.save(); g.translate(18, 6); g.scale(0.64, 0.64); ring(g); words(g, "30", 50, 53, 46, 58, BLACK, 700, 1.12); g.restore(); words(g, "ZONE", 50, 84, 22, 76, BLACK, 700); } },
  "306": { size: [0.84, 0.84], draw(g) { soft(g, [[50, 3], [97, 50], [50, 97], [3, 50]], WHITE, 1.6); g.strokeStyle = BLACK; g.lineWidth = 1; path(g, [[50, 5], [95, 50], [50, 95], [5, 50]]); g.stroke(); soft(g, [[50, 19], [81, 50], [50, 81], [19, 50]], YELLOW, 1); } },
  "350": { size: [0.63, 0.63], draw(g) { plate(g, BLUE, WHITE); g.fillStyle = WHITE; path(g, [[50, 13], [90, 84], [10, 84]]); g.fill(); walker(g, 50, 53, 43, BLACK); for (const x of [23, 37, 51, 65]) { g.fillStyle = BLACK; path(g, [[x, 82], [x + 3, 75], [x + 10, 75], [x + 9, 82]]); g.fill(); } } },
  "310": { size: [1.05, 0.7], low: 1.7, posts: 2, draw(g, text) { town(g, text, false); } },
  "386.3": { size: [3.2, 2.2], low: 1.5, posts: 2, draw(g, [name = ""]) { plate(g, BROWN, WHITE, 100, 69); const parts = name.split(" "), rows = parts.length > 1 ? [parts.slice(0, -1).join(" "), parts.at(-1)!] : [name]; rows.forEach((r, i) => words(g, r, 50, 50 + (i - (rows.length - 1) / 2) * 26, 15, 80, WHITE, 600, 100 / 69)); } },
  /** The small striped beacon on an island in the roadway, which people pass on its right. */
  "605": { size: [0.25, 0.5], low: 0.45, draw(g) { g.fillStyle = WHITE; g.beginPath(); g.roundRect(0, 0, 100, 100, [16, 8]); g.fill(); g.save(); g.beginPath(); g.roundRect(4, 2, 92, 96, [14, 7]); g.clip(); g.fillStyle = RED; path(g, [[16, 0], [100, 0], [100, 47]]); g.fill(); path(g, [[0, 53], [84, 100], [0, 100]]); g.fill(); g.restore(); } },
  "1020-30": { size: [0.6, 0.33], draw(g) { said(g, 55, "Anlieger", "frei"); } },
  "1026-36": { size: [0.6, 0.45], draw(g) { said(g, 75, "Landwirt-", "schaftlicher", "Verkehr", "frei"); } },
  /** Panels of the signposts for cyclists and walkers, with nothing written on them, because the map doesn't have the words. */
  bikes: { size: [0.9, 0.2], draw(g) { guide(g, true, false); } }, bikesBack: { size: [0.9, 0.2], draw(g) { guide(g, true, true); } },
  walks: { size: [0.62, 0.14], draw(g) { guide(g, false, false); } }, walksBack: { size: [0.62, 0.14], draw(g) { guide(g, false, true); } },
  /** The back of a town sign, for those who leave. */
  out: { size: [1.05, 0.7], draw(g, text) { town(g, text, true); } },
  board: { size: [1.2, 0.9], draw(g, [name = ""]) {
    g.fillStyle = "#e9e6da"; g.fillRect(0, 0, 100, 100); g.fillStyle = "#3f5a44"; g.fillRect(0, 0, 100, 19); words(g, name, 50, 10, 11, 90, WHITE, 600, 1.33);
    g.fillStyle = "#b9c2ae"; g.fillRect(6, 27, 40, 38); g.fillStyle = "#a9a89d"; for (let y = 0; y < 8; y++) g.fillRect(53, 28 + y * 8, y % 4 === 3 ? 22 : 41, 2.4); for (let y = 0; y < 3; y++) g.fillRect(6, 73 + y * 8, 40, 2.4);
  } },
};
function guide(g: Pen, bikes: boolean, back: boolean) {
  const ink = bikes ? RED : "#2f5d3a", tip = back ? (x: number) => 100 - x : (x: number) => x;
  g.fillStyle = ink; path(g, [[tip(0.5), 2], [tip(91), 2], [tip(99.5), 50], [tip(91), 98], [tip(0.5), 98]]); g.fill();
  g.fillStyle = WHITE; path(g, [[tip(1.8), 9], [tip(90), 9], [tip(97.4), 50], [tip(90), 91], [tip(1.8), 91]]); g.fill();
  g.save(); g.translate(tip(13), 50); g.scale(0.222, 1); if (bikes) bike(g, 0, 4, 62, ink); else walker(g, 0, 0, 66, ink); g.restore();
}

/** Draws the faces of a list such as "310|Oelde|Kreis Warendorf" side by side, and says where each one is. */
export function sheetOf(list: string[], pixels: number) {
  const across = Math.max(1, Math.ceil(Math.sqrt(list.length))), down = Math.max(1, Math.ceil(list.length / across)), canvas = document.createElement("canvas"), g = (canvas.width = across * pixels, canvas.height = down * pixels, canvas.getContext("2d")!);
  list.forEach((entry, i) => {
    const [kind, text] = faceOf(entry);
    g.save(); g.translate((i % across) * pixels, Math.floor(i / across) * pixels); g.beginPath(); g.rect(0, 0, pixels, pixels); g.clip(); g.scale(pixels / 100, pixels / 100); SIGNS[kind].draw(g, text); g.restore();
  });
  return { canvas, across, down };
}
/** The kind of a sign and its words: "274-70" is a speed limit with "70" on it. */
export function faceOf(entry: string): [kind: string, text: string[]] {
  const [kind, ...text] = entry.split("|"), speed = kind.match(/^274-(\d+)$/);
  return speed ? ["274", [speed[1]]] : [kind, text];
}
