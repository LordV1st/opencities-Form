import * as THREE from "three";
import type { RoadEvent } from "./road-events.ts";

/** The signs that float over the road from high above. They are drawn after the German ones, which are official works and free to use. */
const SIZE = 128, ORDER = ["works", "jam", "closed", "warning"] as const;
export const picturesIn = (kind: RoadEvent["kind"]) => ORDER.indexOf(kind);
export const PICTURES = ORDER.length;

function draw(g: CanvasRenderingContext2D, kind: (typeof ORDER)[number]) {
  const shape = (color: string, points: number[]) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]); g.closePath(); g.fill(); }, dot = (color: string, x: number, y: number, r: number) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.lineJoin = "round";
  if (kind === "closed") { dot("#fff", 64, 64, 60); dot("#c8161d", 64, 64, 56); dot("#fff", 64, 64, 39); return; }
  const triangle = (color: string, wide: number, [ax, ay, bx, by, cx, cy]: number[]) => { g.strokeStyle = g.fillStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.closePath(); g.stroke(); g.fill(); }, corners = [64, 18, 114, 106, 14, 106];
  triangle("#fff", 22, corners); triangle("#c8161d", 15, corners); triangle("#fff", 2, [64, 34, 101, 99, 27, 99]);
  const ink = "#17181a";
  if (kind === "warning") { shape(ink, [58, 50, 70, 50, 67, 80, 61, 80]); dot(ink, 64, 89, 6); }
  else if (kind === "works") {
    dot(ink, 66, 52, 5.4);
    shape(ink, [62, 58, 70, 59, 76, 77, 68, 79]); shape(ink, [62, 60, 65, 64, 57, 73, 53, 70]); shape(ink, [68, 77, 76, 76, 82, 97, 76, 97]); shape(ink, [68, 76, 73, 79, 65, 97, 59, 97]); shape(ink, [61, 64, 63, 66, 46, 91, 43, 89]); shape(ink, [33, 97, 53, 97, 43, 86]);
  } else {
    // Three cars, one behind the other.
    for (const [x, y, k] of [[64, 56, 0.72], [57, 74, 0.86], [66, 93, 1]]) { const w = 13 * k, h = 6.4 * k; shape(ink, [x - w, y + h * 0.4, x - w, y - h * 0.5, x - w * 0.8, y - h * 0.7, x - w * 0.55, y - h * 1.6, x + w * 0.55, y - h * 1.6, x + w * 0.8, y - h * 0.7, x + w, y - h * 0.5, x + w, y + h * 0.4]); shape(ink, [x - w * 0.95, y, x - w * 0.95, y + h * 0.95, x - w * 0.6, y + h * 0.95, x - w * 0.6, y]); shape(ink, [x + w * 0.95, y, x + w * 0.95, y + h * 0.95, x + w * 0.6, y + h * 0.95, x + w * 0.6, y]); shape("#fff", [x - w * 0.6, y - h * 0.72, x - w * 0.42, y - h * 1.32, x + w * 0.42, y - h * 1.32, x + w * 0.6, y - h * 0.72]); }
  }
}
/** All signs side by side in one picture. */
export function signs() {
  const canvas = typeof document === "undefined" ? null : document.createElement("canvas"), g = canvas?.getContext("2d");
  if (canvas && g) { canvas.width = SIZE * PICTURES; canvas.height = SIZE; ORDER.forEach((kind, i) => { g.save(); g.translate(i * SIZE, 0); draw(g, kind); g.restore(); }); }
  const t = canvas ? new THREE.CanvasTexture(canvas) : new THREE.DataTexture(new Uint8Array(4), 1, 1);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  return t;
}
