import * as THREE from "three";
import { crowdLater, FADES, FAR, LOADS, rgb, usualOf } from "./crowd.ts";
import type { Ground } from "./hills.ts";
import { later } from "./later.ts";
import type { PeopleHost } from "./people.ts";
import { shadePaint } from "./people-shade.ts";
import { ink, passed, personFragment } from "./people-shaders.ts";
import { athleteAt, BALL, ballAt, laid, movesOf, type SportsFile } from "./sports-plan.ts";

export type Sports = ReturnType<typeof sportsOf>;
type Host = Omit<PeopleHost, "group" | "most"> & { file: SportsFile; scene: THREE.Scene; ground: Ground; spot: (at: [lat: number, lon: number]) => [x: number, z: number] };
type Triple = [number, number, number];

/** Meters from the eye beyond which the people are let go again, because each of their pictures takes some megabytes. */
const LEAVES = 3 * LOADS;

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
  ${ink}
  varying vec2 vAt; varying float vHigh;
  void main() {
    float r = length(vAt), soft = 0.15 + vHigh * 0.25;
    gl_FragColor = ink(1.0 - smoothstep(1.0 - soft, 1.0 + soft, r), (1.0 - smoothstep(0.0, 1.3, r)) * (1.0 - smoothstep(${BALL}, 0.4, vHigh)), 1.0);
  }`;
/** White with twelve dark fields, as balls have had since television was black and white. */
function leather() {
  const [w, h] = [128, 64], data = new Uint8Array(w * h * 4), t = (1 + Math.sqrt(5)) / 2, fields = [-1, 1].flatMap((a) => [-t, t].flatMap((b) => [[0, a, b], [a, b, 0], [b, 0, a]])).map((v) => new THREE.Vector3(...(v as Triple)).normalize()), at = new THREE.Vector3();
  for (let i = 0; i < w * h; i++) {
    at.setFromSphericalCoords(1, Math.PI * (1 - (Math.floor(i / w) + 0.5) / h), 2 * Math.PI * (((i % w) + 0.5) / w) - Math.PI / 2);
    const light = fields.some((f) => f.dot(at) > 0.94) ? 40 : 236;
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
  const dark = shadePaint(defines, uniforms, [spotVertex, spotFragment]);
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
  const group = new THREE.Group(), spots = file.places.map(({ at }) => spot([at[0], at[1]])), sessions = file.places.flatMap((place, i) => {
    const { onMap, steps } = laid(place, spots[i]);
    return place.sessions.map((s) => ({
      ...s, over: place.high, people: s.people.map((p) => ({ ...p, does: steps(p, s.takes), colors: [p.top, p.legs, p.hair].map((c) => (c ? rgb(c) : undefined)) })),
      balls: (s.balls ?? []).map((moments) => moments.map(([t, x, y, high]) => [t, ...onMap(x, y), high] as const)), /** How much of them shows. Whether they are there is settled when nobody looks, or by and by. */ there: -1,
    }));
  });
  const count = (of: "people" | "balls") => sessions.reduce((n, s) => n + s[of].length, 0);
  const people = crowdLater({ shapes: () => import("./people/athletes.ts"), close: () => import("./people/athletes-close.ts"), sheets: () => (host.small ? import("./people/athletes-small.ts") : import("./people/athletes-large.ts")) }, { ...host, group, most: count("people") });
  /** What they do, and what they do it with. */
  const training = later(async () => { const moves = movesOf(await import("./people/sports.ts")), balls = ballsOf(host, group, count("balls")); return { moves, balls, dispose: balls.dispose }; }, host.wake);
  const again = () => { people.again(); training.again(); };
  let clock = 0;
  scene.add(group);
  return {
    /** Moves everybody on by `flow` seconds, seen from `eye` toward `look`. */
    step(flow: number, eye: THREE.Vector3, look: THREE.Vector3) {
      clock += flow;
      const near = Math.min(...spots.map(([x, z]) => Math.hypot(x - eye.x, ground(x, z) - eye.y, z - eye.z)));
      if (near < LOADS) { people.call(); training.call(); } else if (near > LEAVES && people.here) again();
      const crowd = people.here, now = training.here;
      group.visible = near < FAR && !!crowd && !!now;
      if (!crowd || !now || !group.visible) return;
      const { moves, balls } = now, usual = usualOf(host.uniforms);
      crowd.begin(eye, look); balls.begin();
      let n = 0;
      for (const s of sessions) {
        const wants = s.rank < usual ? 1 : 0;
        s.there = s.there < 0 ? wants : Math.max(0, Math.min(1, s.there + (wants ? 1 : -1) * (flow / FADES)));
        for (const { who: name, size, seed, does, colors: [top, legs, hair] } of s.there ? s.people : []) {
          const who = crowd.figures.findIndex((f) => f.name === name), { x, z, turn, held } = athleteAt(does, s.takes, clock, moves, { body: crowd.bodies[who], size, seed });
          crowd.put({ who, x, y: ground(x, z) + s.over, z, turn, size, show: s.there, held, top, legs, hair });
        }
        for (const b of s.balls) { const i = n++, [x, z, high] = ballAt(b, s.takes, clock), floor = ground(x, z) + s.over; if (s.there === 1) balls.put(i, x, floor + BALL + high, z, floor); }
      }
      crowd.end(); balls.end();
    },
    /** After the graphics chip lost everything. */
    again,
    dispose() { people.dispose(); training.dispose(); group.removeFromParent(); },
  };
}
