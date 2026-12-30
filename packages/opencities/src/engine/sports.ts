import * as THREE from "three";
import { crowdLater } from "./crowd.ts";
import type { Ground } from "./hills.ts";
import type { PeopleHost } from "./people.ts";
import { fog, sunlight } from "./shaders.ts";
import { passed, personFragment } from "./people-shaders.ts";
import { athleteAt, BALL, ballAt, farFrom, laid, movesOf, type Moves, type Session, type SportsFile } from "./sports-plan.ts";

export type Sports = ReturnType<typeof sportsOf>;
type Host = Omit<PeopleHost, "group" | "most"> & { file: SportsFile; scene: THREE.Scene; ground: Ground; spot: (at: [lat: number, lon: number]) => [x: number, z: number] };
type Triple = [number, number, number];

/** Meters from the eye within which people are drawn, and within which they are loaded. */
const FAR = 330, LOADS = 420;
/** Seconds that people take to come or go. */
const FADES = 0.6;
const rgb = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace).toArray() as Triple;

const ballVertex = /* glsl */ `
  ${passed}
  void main() {
    mat4 all = modelMatrix * instanceMatrix; vec4 at = all * vec4(position, 1.0);
    vUv = uv; vCut = 0.0; vTint = vec3(1.0); vShow = 1.0; vUp = 1.0; vOut = mat3(all) * normal; vWorld = at.xyz;
    vec4 mv = viewMatrix * at; vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** The shadow of a ball: as far away from below it as it is high, and darkest where it touches the ground. `instanceMatrix` holds where it is, and the height of the ground there. */
const spotVertex = /* glsl */ `
  uniform vec3 uSun; varying vec2 vAt; varying float vHigh; varying vec3 vWorld; varying float vDist;
  void main() {
    vec3 ball = instanceMatrix[3].xyz; float floor_ = instanceMatrix[0].x;
    vHigh = ball.y - floor_; vAt = position.xz * 2.2;
    vec2 away = -uSun.xz / max(uSun.y, 0.25) * vHigh;
    vWorld = vec3(ball.x + away.x + vAt.x * ${BALL}, floor_ + 0.012, ball.z + away.y + vAt.y * ${BALL});
    vec4 mv = viewMatrix * vec4(vWorld, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const spotFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; varying vec2 vAt; varying float vHigh; varying vec3 vWorld; varying float vDist;
  void main() {
    float sun = uDark * 1.25 * (1.0 - uStorm * 0.85), r = length(vAt), soft = 0.15 + vHigh * 0.25;
    #ifdef PHOTO
    if (sun > 0.0) sun *= reached(vWorld, vec3(0.0, 1.0, 0.0));
    #endif
    float touch = 0.5 * (1.0 - smoothstep(0.0, 1.3, r)) * (1.0 - smoothstep(${BALL}, 0.4, vHigh)), a = max(touch, min(0.6, sun) * (1.0 - smoothstep(1.0 - soft, 1.0 + soft, r)));
    gl_FragColor = vec4(vec3(0.03, 0.035, 0.05), a * (1.0 - smoothstep(uFar * 0.25, uFar * 0.8, vDist)));
  }`;
/** White with twelve dark fields, as balls have had since television was black and white. */
function leather() {
  const [w, h] = [128, 64], data = new Uint8Array(w * h * 4), t = (1 + Math.sqrt(5)) / 2, fields = [-1, 1].flatMap((a) => [-t, t].flatMap((b) => [[0, a, b], [a, b, 0], [b, 0, a]])).map((v) => new THREE.Vector3(...(v as Triple)).normalize()), at = new THREE.Vector3();
  for (let i = 0; i < w * h; i++) {
    at.setFromSphericalCoords(1, Math.PI * (1 - (Math.floor(i / w) + 0.5) / h), 2 * Math.PI * (((i % w) + 0.5) / w) - Math.PI / 2);
    const light = Math.max(...fields.map((f) => f.dot(at))) > 0.94 ? 40 : 236;
    data.set([light, light, light, 255], i * 4);
  }
  const sheet = new THREE.DataTexture(data, w, h);
  sheet.wrapS = THREE.RepeatWrapping; sheet.magFilter = THREE.LinearFilter; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.generateMipmaps = true; sheet.needsUpdate = true;
  return sheet;
}

/** The balls of everybody who trains: they roll as far as they go. */
function ballsOf({ uniforms, defines }: Pick<Host, "uniforms" | "defines">, group: THREE.Object3D, most: number) {
  const sheet = leather(), round = new THREE.SphereGeometry(BALL, 20, 14), flat = new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2);
  const paint = new THREE.ShaderMaterial({ vertexShader: ballVertex, fragmentShader: personFragment, defines, uniforms: { ...uniforms, uSheet: { value: sheet } } });
  const dark = new THREE.ShaderMaterial({ vertexShader: spotVertex, fragmentShader: spotFragment, defines, uniforms, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const [balls, spots] = [new THREE.InstancedMesh(round, paint, most), new THREE.InstancedMesh(flat, dark, most)], turns = Array.from({ length: most }, () => new THREE.Quaternion()), was = Array.from({ length: most }, () => new THREE.Vector3()), roll = new THREE.Quaternion(), axis = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4(), now = new THREE.Vector3();
  for (const mesh of [balls, spots]) { mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); }
  spots.renderOrder = 10;
  return {
    begin() { balls.count = spots.count = 0; },
    /** Puts the ball with a number where its middle is, over ground of a height. */
    put(i: number, x: number, y: number, z: number, floor: number) {
      now.set(x, y, z);
      const far = Math.hypot(x - was[i].x, z - was[i].z);
      if (far > 1e-5 && far < 2) turns[i].premultiply(roll.setFromAxisAngle(axis.set(z - was[i].z, 0, was[i].x - x).divideScalar(far), far / BALL)).normalize();
      was[i].copy(now);
      balls.setMatrixAt(balls.count++, m.compose(now, turns[i], one));
      m.makeTranslation(x, y, z); m.elements[0] = floor; spots.setMatrixAt(spots.count++, m);
    },
    end() { for (const mesh of [balls, spots]) mesh.instanceMatrix.needsUpdate = true; },
    dispose() { for (const mesh of [balls, spots]) { mesh.removeFromParent(); mesh.dispose(); } for (const t of [sheet, round, flat, paint, dark]) t.dispose(); },
  };
}

/** People who play and train on sports grounds. They are made up. Their shapes and movements come only when someone looks at such a ground from close by. */
export function sportsOf({ file, scene, ground, spot, ...host }: Host) {
  const group = new THREE.Group(), { uNight, uStorm } = host.uniforms, sessions = file.places.flatMap((place) => {
    const at = spot(place.at as [number, number]), { onMap, steps } = laid(place, at);
    return place.sessions.map((s: Session) => ({
      ...s, at: { x: at[0], z: at[1] }, over: place.high, people: s.people.map((p) => ({ ...p, does: steps(p, s.takes), colors: [p.top, p.legs, p.hair].map((c) => (c ? rgb(c) : undefined)) })),
      balls: (s.balls ?? []).map((moments) => moments.map(([t, x, y, high]) => [t, ...onMap(x, y), high] as const)), /** How much of them shows. Whether they are there is settled when nobody looks, or by and by. */ there: -1,
    }));
  });
  const most = sessions.reduce((n, s) => n + s.people.length, 0), later = crowdLater({ shapes: () => import("./people/passers.ts"), close: () => import("./people/passers-close.ts"), sheets: () => (host.small ? import("./people/passers-small.ts") : import("./people/passers-large.ts")) }, { ...host, group, most });
  let clock = 0, moves: Moves | null = null, asked = false, balls: ReturnType<typeof ballsOf> | null = null, gone = false;
  scene.add(group);
  return {
    /** Moves everybody on by `flow` seconds, seen from `eye` toward `look`. */
    step(flow: number, eye: THREE.Vector3, look: THREE.Vector3) {
      clock += flow;
      const near = Math.min(...sessions.map((s) => farFrom(s.at.x, s.at.z, eye))), crowd = later.here;
      if (near < LOADS) {
        later.call();
        if (!asked) { asked = true; void import("./people/sports.ts").then((m) => { if (!gone) { moves = movesOf(m); host.wake(); } }, () => { asked = false; }); }
      }
      group.visible = near < FAR && !!crowd && !!moves;
      if (!crowd || !moves || !group.visible) return;
      balls ??= ballsOf(host, group, sessions.reduce((n, s) => n + s.balls.length, 0));
      // In the dark and in bad weather most of them stay at home, as people in the streets do.
      const usual = (1 - 0.8 * uNight.value) * (1 - 0.6 * uStorm.value);
      crowd.begin(eye, look); balls.begin();
      let n = 0;
      for (const s of sessions) {
        const wants = s.rank < usual ? 1 : 0;
        s.there = s.there < 0 ? wants : Math.max(0, Math.min(1, s.there + (wants ? 1 : -1) * (flow / FADES)));
        for (const { who, size, seed, late = 0, does, colors: [top, legs, hair] } of s.there ? s.people : []) {
          const figure = crowd.figures.findIndex((f) => f.name === who), body = crowd.bodies[figure], now = athleteAt(does, s.takes, clock + late, moves, { body, size, seed }), { turn, held: { hips: [left, ahead], ...held } } = now;
          // A movement can carry someone meters away from where it starts, and their shadow starts below their hips.
          const c = Math.cos(turn) * size, d = Math.sin(turn) * size, x = now.x + left * c + ahead * d, z = now.z + ahead * c - left * d;
          crowd.put({ who: figure, x, y: ground(x, z) + s.over, z, turn, size, show: s.there, held: { ...held, hips: [0, 0] }, top, legs, hair });
        }
        for (const b of s.balls) { const i = n++, [x, z, high] = ballAt(b, s.takes, clock), floor = ground(x, z) + s.over; if (s.there === 1) balls.put(i, x, floor + BALL + high, z, floor); }
      }
      crowd.end(); balls.end();
    },
    /** After the graphics chip lost everything. */
    again() { later.again(); balls?.dispose(); balls = null; },
    dispose() { gone = true; later.dispose(); balls?.dispose(); group.removeFromParent(); },
  };
}
