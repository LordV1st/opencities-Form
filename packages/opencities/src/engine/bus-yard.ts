import * as THREE from "three";
import type { BusFile } from "./bus-times.ts";
import type { Ground } from "./hills.ts";
import { clouds } from "./floor-shader.ts";
import { FLOOR_FAR } from "./floors.ts";
import { heaven } from "./heaven-shader.ts";
import { puddleShader } from "./puddle-shader.ts";
import { sunlight } from "./shaders.ts";

/** How wide a bus lane is where the map doesn't say, and how many pixels a meter of it gets. */
const LANE = 6, DENSE = 12, STEP = 2, FADE = 9;

const vertex = /* glsl */ `
  varying vec2 vUv; varying vec3 vPos; varying float vDist;
  void main() { vUv = uv; vPos = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
const fragment = /* glsl */ `
  uniform vec3 uHorizon, uGround, uShade, uBeam, uSun; uniform float uNight, uDark, uSnow, uWet, uFar;
  ${sunlight}
  ${heaven}
  #ifdef PUDDLES
  ${clouds}
  ${puddleShader}
  #endif
  uniform sampler2D uYard;
  varying vec2 vUv; varying vec3 vPos; varying float vDist;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
  void main() {
    vec4 own = texture2D(uYard, vUv);
    if (own.a < 0.02) discard;
    float close = 1.0 - smoothstep(25.0, 90.0, vDist);
    vec3 c = own.rgb * (1.0 + 0.16 * (soft(vPos.xz * 9.0) - 0.5) * close + 0.14 * (soft(vPos.xz * 0.35) - 0.5));
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.55);
    #ifndef PUDDLES
    c *= 1.0 - 0.18 * uWet * (1.0 - uSnow);
    #endif
    // The lamps of the station after dark.
    c = onGround(c, vPos, unblocked(vPos, vec3(0.0, 1.0, 0.0), vDist), uStorm, uNight * vec3(0.24, 0.18, 0.11));
    #ifdef PUDDLES
    // As wet as the streets that lead here, except for its lawns.
    c = rained(c, vPos, vec3(0.0, 1.0, 0.0), 1.0 - smoothstep(0.0, 0.03, own.g - own.r), 1.0 - smoothstep(${(FLOOR_FAR * 0.55).toFixed(1)}, ${FLOOR_FAR.toFixed(1)}, vDist), vDist);
    #endif
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), own.a);
  }`;

/** The cloth itself. A cell is left out where nothing is painted. It stands outside `yardOf`, so that the 11 MB of pixels it reads are let go again. */
function clothOf(g: CanvasRenderingContext2D, ground: Ground, x0: number, y0: number, x1: number, y1: number, dense: number) {
  const { width, height } = g.canvas, alpha = g.getImageData(0, 0, width, height).data, nx = Math.ceil((x1 - x0) / STEP), ny = Math.ceil((y1 - y0) / STEP), at: number[] = [], uv: number[] = [], index: number[] = [], corner = new Map<number, number>();
  const used = (i: number, j: number) => { for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) { const px = Math.min(width - 1, Math.floor((i + a / 4) * STEP * dense)), py = Math.min(height - 1, Math.floor((j + b / 4) * STEP * dense)); if (alpha[(py * width + px) * 4 + 3]) return true; } return false; };
  const point = (i: number, j: number) => { const k = j * (nx + 1) + i, old = corner.get(k); if (old !== undefined) return old; const x = x0 + i * STEP, z = -(y1 - j * STEP), n = at.length / 3; at.push(x, ground(x, z) + 0.03, z); uv.push((i * STEP * dense) / width, 1 - (j * STEP * dense) / height); corner.set(k, n); return n; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (used(i, j)) { const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]; index.push(a, d, b, b, d, c); }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setIndex(index);
}

/** The ground of a bus station: asphalt with a curb around it, the cycle paths across, and the streets and squares around it. It lies on the ground like a cloth. */
export function yardOf(yard: NonNullable<BusFile["yard"]>, ground: Ground, uniforms: Record<string, THREE.IUniform>, defines: Record<string, unknown>, order: number) {
  const all = [...yard.lanes, ...yard.fills, ...yard.crossings.map((c) => c.line), ...yard.beside.filter((b) => b.kind !== "green").map((b) => b.line)], xs = all.flatMap((l) => l.map((p) => p[0] / 10)), ys = all.flatMap((l) => l.map((p) => p[1] / 10));
  const x0 = Math.min(...xs) - LANE, x1 = Math.max(...xs) + LANE, y0 = Math.min(...ys) - LANE, y1 = Math.max(...ys) + LANE, dense = Math.min(DENSE, 2048 / Math.max(x1 - x0, y1 - y0));
  const sheet = document.createElement("canvas"), g = sheet.getContext("2d", { willReadFrequently: true })!;
  /** Someone who roams sees the streets that are drawn around them, so then only their sidewalks are painted here. */
  const paint = (roaming: boolean) => {
    // Setting the size also wipes the sheet.
    sheet.width = Math.ceil((x1 - x0) * dense); sheet.height = Math.ceil((y1 - y0) * dense);
    const to = ([x, y]: readonly [number, number]) => [(x / 10 - x0) * dense, (y1 - y / 10) * dense] as const;
    const trace = (line: [number, number][]) => { g.beginPath(); line.forEach((p, i) => (i ? g.lineTo(...to(p)) : g.moveTo(...to(p)))); };
    // Lanes that meet need a round joint, and one that ends at the street a straight edge.
    const met = new Map<string, number>(); for (const l of yard.lanes) for (const p of [l[0], l[l.length - 1]]) met.set(String(p), (met.get(String(p)) ?? 0) + 1);
    const streets = yard.beside.filter((b) => b.kind === "street"), area = (line: [number, number][], color: string) => { trace(line); g.closePath(); g.fillStyle = color; g.fill(); };
    const cover = (color: string, more: number) => {
      g.fillStyle = g.strokeStyle = color; g.lineJoin = "round"; g.lineCap = "round";
      if (!roaming) for (const b of streets) { trace(b.line); g.lineWidth = (b.wide! + more * 2) * dense; g.stroke(); }
      g.lineCap = "butt";
      for (const l of yard.fills) { trace(l); g.closePath(); g.fill(); g.lineWidth = more * 2 * dense; if (more) g.stroke(); }
      for (const l of yard.lanes) { trace(l); g.lineWidth = (LANE + more * 2) * dense; g.stroke(); }
      for (const l of yard.lanes) for (const p of [l[0], l[l.length - 1]]) if (met.get(String(p))! > 1) { g.beginPath(); g.arc(...to(p), (LANE / 2 + more) * dense, 0, Math.PI * 2); g.fill(); }
    };
    // From the ground up: planted beds, squares, sidewalks, the asphalt with its curb, then what is painted on it.
    for (const b of yard.beside) if (b.kind === "green") area(b.line, "#6f7a50");
    for (const b of yard.beside) if (b.kind === "square") area(b.line, "#b4ada2");
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#aca69c";
    for (const b of streets) { trace(b.line); g.lineWidth = (b.wide! + 6) * dense; g.stroke(); }
    for (const b of yard.beside) if (b.kind === "path") { trace(b.line); g.lineWidth = (b.wide! + 3.4) * dense; g.stroke(); }
    g.lineCap = "butt";
    for (const b of yard.beside) if (b.kind === "path") { trace(b.line); g.lineWidth = b.wide! * dense; g.strokeStyle = b.red ? "#a67668" : "#a19c94"; g.stroke(); }
    for (const b of yard.beside) if (b.kind === "parking") area(b.line, "#8f8c88");
    cover("#c3c0b7", 0.16);
    cover(roaming ? "#4e5054" : "#6b6d70", 0);
    for (const c of yard.crossings) {
      if (c.red) { trace(c.line); g.lineWidth = 2.4 * dense; g.strokeStyle = "#a5493f"; g.stroke(); }
      if (!c.dashed) continue;
      g.strokeStyle = "#e4e3dc"; g.lineWidth = 0.25 * dense; g.setLineDash([0.5 * dense, 0.3 * dense]);
      for (const side of [-1.32, 1.32]) {
        const a = c.line[0], b = c.line[c.line.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * side * 10, ny = ((b[0] - a[0]) / l) * side * 10;
        trace(c.line.map(([x, y]) => [x + nx, y + ny])); g.stroke();
      }
      g.setLineDash([]);
    }
    // It fades out at its edges, where the photo of the ground takes over.
    g.globalCompositeOperation = "destination-out";
    for (const [ax, ay, bx, by] of [[0, 0, 1, 0], [sheet.width, 0, -1, 0], [0, 0, 0, 1], [0, sheet.height, 0, -1]]) {
      const fade = g.createLinearGradient(ax, ay, ax + bx * FADE * dense, ay + by * FADE * dense);
      fade.addColorStop(0, "#000"); fade.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = fade; g.fillRect(0, 0, sheet.width, sheet.height);
    }
  };
  paint(false);
  const texture = new THREE.CanvasTexture(sheet), geometry = clothOf(g, ground, x0, y0, x1, y1, dense);
  texture.anisotropy = 8;
  let walked = false;
  const material = new THREE.ShaderMaterial({ defines: { ...defines, ...(uniforms.uMirrorRoofs && { PUDDLES: 1 }) }, vertexShader: vertex, fragmentShader: fragment, uniforms: { ...uniforms, uYard: { value: texture } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = order; mesh.frustumCulled = false;
  /** The posts look at whoever comes in from the street. */
  const signs = yard.signs.map(([x, y, turn]) => { const h = (turn * Math.PI) / 180; return { x: x / 10, z: -y / 10, turn: Math.atan2(-Math.sin(h), Math.cos(h)) }; });
  return {
    mesh, signs,
    roam(on: boolean) { if (on === walked) return; walked = on; paint(on); texture.needsUpdate = true; },
    dispose() { geometry.dispose(); material.dispose(); texture.dispose(); },
  };
}
