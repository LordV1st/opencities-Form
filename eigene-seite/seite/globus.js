// The globe that shows where Oelde was while the rock below it formed: the heights of the earth every five million years, and Oelde's way across them. This file and its picture load only when someone opens it. erdzeit.py makes both files.
import { ACESFilmicToneMapping, BackSide, CatmullRomCurve3, DataArrayTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, PerspectiveCamera, RedFormat, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import file from "../erdzeit.json";
import picture from "./erdzeit.webp";
import { make } from "./bau.js";
import { buttons, slider } from "./blatt.js";
import { openWindow } from "./fenster.js";
import { agoOf, eraAt, placeAt, rockAt, SPANS } from "./erdzeit.js";

const { abs, exp, min, PI, round } = Math, { step, wide, high, across, way } = file, LAST = way.length - 1, RAD = PI / 180;
/** How many steps of time pass in a second while time runs, and at most when someone pulls the slider. */
const RUNS = 3.2, LEAPS = 26;
const spot = ([lat, lon], far = 1) => new Vector3(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)).multiplyScalar(far);

const vertex = `
varying vec3 vAt; varying vec3 vNormal2; varying vec3 vView;
void main() { vAt = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vNormal2 = normalMatrix * position; vView = -p.xyz; gl_Position = projectionMatrix * p; }`;
const fragment = `
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uHeights; uniform float uTime; uniform vec2 uSize;
varying vec3 vAt; varying vec3 vNormal2; varying vec3 vView;
// Four soft looks at the picture instead of one, so that no squares show in the shading.
float soft(vec2 uv, float layer) {
  vec2 p = uv * uSize - 0.5, f = fract(p), w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3;
  p = floor(p);
  vec4 at = vec4(p - 0.5 + w1 / a, p + 1.5 + w3 / b) / uSize.xyxy;
  return mix(mix(texture(uHeights, vec3(at.zw, layer)).r, texture(uHeights, vec3(at.xw, layer)).r, a.x), mix(texture(uHeights, vec3(at.zy, layer)).r, texture(uHeights, vec3(at.xy, layer)).r, a.x), a.y);
}
// The root of the height, from -1 at the bottom of the sea to 1 on the highest mountains, and 0 at the shore.
float rise(vec2 uv) { float i = floor(uTime); return (mix(soft(uv, i), soft(uv, i + 1.0), uTime - i) * 255.0 - 128.0) / 127.0; }
void main() {
  vec3 n = normalize(vAt); float lat = asin(clamp(n.y, -1.0, 1.0)), lon = atan(n.x, n.z);
  vec2 uv = vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.14159265), d = 1.3 / uSize;
  float h = rise(uv), across = rise(uv + vec2(d.x, 0.0)) - rise(uv - vec2(d.x, 0.0)), along = rise(uv - vec2(0.0, d.y)) - rise(uv + vec2(0.0, d.y));
  float lit = max(0.0, h), deep = max(0.0, -h);
  vec3 land = mix(vec3(0.42, 0.50, 0.30), vec3(0.72, 0.64, 0.42), smoothstep(0.12, 0.34, lit));
  land = mix(land, vec3(0.50, 0.36, 0.26), smoothstep(0.38, 0.62, lit)); land = mix(land, vec3(0.95, 0.94, 0.92), smoothstep(0.70, 0.92, lit));
  vec3 sea = mix(vec3(0.45, 0.74, 0.74), vec3(0.13, 0.41, 0.56), smoothstep(0.05, 0.32, deep)); sea = mix(sea, vec3(0.035, 0.14, 0.27), smoothstep(0.35, 0.85, deep));
  float edge = fwidth(h) + 0.004; vec3 color = mix(sea, land, smoothstep(-edge, edge, h));
  color *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 2.2 * edge, abs(h)));
  // The slopes, as if the sun shone from the upper left.
  float steep = h > 0.0 ? 2.4 : 0.9;
  vec3 view = normalize(vView), flat0 = normalize(vNormal2), east = normalize(cross(vec3(0.0, 1.0, 0.0), flat0) + 1e-4), north = cross(flat0, east);
  vec3 bent = normalize(flat0 - steep * (east * across / max(0.25, cos(lat)) + north * along)); vec3 sun = normalize(vec3(-0.55, 0.62, 0.66));
  float light = max(0.0, dot(bent, sun)), base = max(0.0, dot(flat0, sun));
  color *= 0.30 + 0.95 * mix(base, light, 0.85);
  color += (h < 0.0 ? 0.22 : 0.0) * pow(max(0.0, dot(reflect(-sun, flat0), view)), 34.0);
  // The equator, dashed, and a faint line every 30 degrees.
  float w = fwidth(lat), line = 1.0 - smoothstep(w * 0.7, w * 1.7, abs(lat)); color = mix(color, vec3(1.0, 0.86, 0.5), line * step(0.42, fract(lon * 14.0)) * 0.9);
  vec2 net = vec2(abs(fract(lon / 0.5235988 + 0.5) - 0.5) * 0.5235988 * cos(lat), abs(fract(lat / 0.5235988 + 0.5) - 0.5) * 0.5235988);
  color = mix(color, vec3(1.0), 0.13 * (1.0 - smoothstep(w * 0.4, w * 1.4, min(net.x, net.y))) * (1.0 - line) * smoothstep(1.5, 1.3, abs(lat)));
  color = mix(color, vec3(0.45, 0.70, 0.95) * (0.25 + base), 0.75 * pow(1.0 - max(0.0, dot(flat0, view)), 2.6));
  gl_FragColor = vec4(color, 1.0);
}`;
const haze = `
varying vec3 vAt; varying vec3 vNormal2; varying vec3 vView;
void main() { float edge = max(0.0, -dot(normalize(vNormal2), normalize(vView))); gl_FragColor = vec4(0.42, 0.68, 0.98, 1.0) * pow(edge, 3.2) * 1.5 * (0.35 + 0.65 * smoothstep(-0.7, 0.8, dot(normalize(vNormal2), vec3(-0.55, 0.62, 0.3)))); }`;

/** Reads the heights: one layer for each step of time. Each dot needs one byte, so all ages take 9 MB on the graphics chip. */
async function heights() {
  const image = new Image();
  image.src = new URL(picture, import.meta.url).href;
  await image.decode();
  const sheet = Object.assign(document.createElement("canvas"), { width: wide, height: high }), pen = sheet.getContext("2d", { willReadFrequently: true }), all = new Uint8Array(wide * high * way.length);
  for (let i = 0; i <= LAST; i++) {
    pen.drawImage(image, -(i % across) * wide, -Math.floor(i / across) * high);
    const { data } = pen.getImageData(0, 0, wide, high);
    for (let k = 0, at = i * wide * high; k < wide * high; k++) all[at + k] = data[k * 4];
  }
  const texture = new DataArrayTexture(all, wide, high, way.length);
  Object.assign(texture, { format: RedFormat, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, needsUpdate: true });
  return texture;
}

/** Opens the globe at a time, in millions of years ago. `city` is the map behind it, and `calm` is true for people who want nothing to move by itself. */
export async function openGlobe({ ago, city, calm = false }) {
  const frame = openWindow({ name: "Wo lag Oelde damals?", told: "Die Erde wird geladen …", city, note: "Die Lage der Länder und Meere und ihre Höhen stammen aus einem Modell der Erdgeschichte. Andere Modelle weichen um einige Grad ab. Die Farben zeigen Höhe und Tiefe, nicht den Bewuchs. Quelle: Scotese und Wright 2018, PALEOMAP (CC BY 4.0), vereinfacht." });
  if (!frame) return;
  let texture;
  try { texture = await heights(); } catch (error) {
    console.error(error);
    if (frame.open) frame.tell("Die Erde konnte nicht geladen werden. Bitte das Fenster schließen und noch einmal öffnen.");
    return;
  }
  if (!frame.open) return;
  frame.tell("Ziehen dreht den Globus. Zwei Finger oder das Mausrad holen ihn näher heran.");
  const { box } = frame, renderer = new WebGLRenderer({ antialias: true, alpha: true }), canvas = renderer.domElement, scene = new Scene(), camera = new PerspectiveCamera(28, 1, 0.1, 20), globe = new Group(), label = make("span", "Oelde", { className: "where" });
  const uniforms = { uHeights: { value: texture }, uTime: { value: 0 }, uSize: { value: [wide, high] } };
  const ball = new SphereGeometry(1, 128, 96), earth = new Mesh(ball, new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment })), air = new Mesh(ball, new ShaderMaterial({ vertexShader: vertex, fragmentShader: haze, side: BackSide, transparent: true, depthWrite: false }));
  air.scale.setScalar(1.13);
  // From the oldest spot to today's, so that the line can grow along with time.
  const curve = new CatmullRomCurve3(way.map((at) => spot(at, 1.006)).reverse()), trace = new Mesh(new TubeGeometry(curve, LAST * 4, 0.0065, 6), new MeshBasicMaterial({ color: "#ffd66b" })), whole = trace.geometry.index.count;
  const pin = new Mesh(new SphereGeometry(0.024, 24, 16), new MeshBasicMaterial({ color: "#e2432c" })), ring = new Mesh(new SphereGeometry(0.033, 24, 16), new MeshBasicMaterial({ color: "#fff", side: BackSide }));
  globe.add(earth, trace, pin, ring); scene.add(globe, air);

  const steer = new OrbitControls(camera, canvas), start = spot([14, 0]);
  Object.assign(steer, { enablePan: false, enableDamping: !calm, rotateSpeed: 0.6 });
  let time = min(LAST, round(ago / step)), goal = time, runs = false, frames = 0, last = 0, fresh = true, shown = -1;
  const wake = () => { if (!frames) { last = performance.now(); frames = requestAnimationFrame(draw); } };
  const at = new Vector3(), here = () => { const i = Math.floor(time), t = time - i, [a, b] = [way[i], way[min(LAST, i + 1)]]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  function draw(now) {
    frames = 0;
    const dt = min(0.05, (now - last) / 1000 || 0), left = goal - time, most = (runs ? RUNS : LEAPS) * dt;
    last = now;
    time = calm || abs(left) < 0.002 ? goal : time + (runs ? Math.sign(left) * min(abs(left), most) : Math.sign(left) * min(most, abs(left) * (1 - exp(-7 * dt))));
    if (runs && time === goal) run(false);
    const spotNow = here(), seen = round(time);
    // Nobody knows for sure how far east or west a land was. So the globe turns along with Oelde, and only the way north shows.
    globe.rotation.y = -spotNow[1] * RAD;
    uniforms.uTime.value = min(time, LAST - 0.001);
    trace.geometry.setDrawRange(0, Math.max(6, whole * (1 - time / LAST)));
    pin.position.copy(ring.position.copy(spot(spotNow, 1.008)));
    if (seen !== shown) say(seen);
    const moved = steer.update();
    renderer.render(scene, camera);
    pin.getWorldPosition(at);
    const front = at.dot(camera.position) > 1.02; at.project(camera);
    label.style.transform = `translate(${((at.x + 1) / 2) * box.clientWidth}px,${((1 - at.y) / 2) * box.clientHeight}px) translate(-50%,-160%)`;
    label.hidden = !front;
    if (runs || time !== goal || moved) wake();
  }

  const steps = way.map((_, i) => ({ name: agoOf((LAST - i) * step) })), go = (i) => { run(false); goal = min(LAST, Math.max(0, i)); wake(); };
  const track = SPANS.flatMap(({ from, to, color }) => [{ at: LAST - from / step, color }, { at: LAST - to / step, color }]);
  const [row, pull] = slider({ label: "Zeit", steps, at: LAST - time, track, change: (i) => go(LAST - i), marks: [[360, "Devon"], [225, "Trias"], [90, "Kreide"], [0, "Heute"]].map(([t, name]) => ({ at: LAST - t / step, name })), sides: [{ label: "Früher", icon: "i-back", press: () => go(round(goal) + 1) }, { label: "Später", icon: "i-next", press: () => go(round(goal) - 1) }] });
  const play = buttons([{ name: "Zeit laufen lassen", icon: "i-play", pressed: false, press: () => run(!runs) }]).firstChild, input = pull.querySelector("input"), bar = make("div", "", { id: "round-time" });
  bar.append(row, pull);
  function run(on) {
    if (runs === on) return;
    runs = on;
    // From today it starts over, at the oldest rock of the borehole.
    if (on) { if (time < 0.5) { time = LAST; } goal = 0; } else goal = round(time);
    play.setAttribute("aria-pressed", on);
    wake();
  }
  /** Says what holds for a step of time. */
  function say(i) {
    shown = i;
    const ago = i * step, [lat] = way[i], text = agoOf(ago);
    row.querySelector("b").textContent = text;
    if (Number(input.value) !== LAST - i) input.value = LAST - i;
    input.setAttribute("aria-valuetext", `${text}, ${placeAt(lat)}`);
    frame.facts([["Erdzeitalter", eraAt(ago)], ["Lage", placeAt(lat)], ["Unter Oelde", rockAt(ago)]]);
  }
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setPixelRatio(min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const far = 1.13 / Math.sin(Math.atan(Math.tan((camera.fov * RAD) / 2) * min(1, w / h)));
    steer.minDistance = far * 0.42; steer.maxDistance = far * 1.3;
    if (fresh) { camera.position.copy(start).setLength(far); fresh = false; }
    wake();
  };
  steer.addEventListener("change", wake);
  const watch = new ResizeObserver(fit);
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Globus der Erde mit der Lage von Oelde. Der Regler darunter stellt die Zeit ein.");
  box.classList.add("space");
  box.append(canvas, label);
  frame.does.replaceChildren(play);
  frame.does.before(bar);
  watch.observe(box);
  frame.shut = () => {
    cancelAnimationFrame(frames); watch.disconnect(); steer.dispose(); texture.dispose();
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); label.remove(); bar.remove(); box.classList.remove("space");
  };
}
