import { Quaternion, Vector3 } from "three";
import type { Ground, Under } from "./ground.ts";

/**
 * How a small car with a remote control drives: one stiff body on four sprung wheels. Nothing here draws, so it runs in Node too.
 * Meters, seconds, kilograms and newtons. Its sizes are typical for a car at a scale of 1 to 8 and aren't measured on a real one.
 */
export const BUILD = {
  weight: 4.6,
  /** How far the wheels are apart, along and across, and how large they are. */
  base: 0.34, track: 0.33, wheel: 0.08,
  /** The middle of its weight over the ground while it stands. Real ones carry their battery low, and with 16 cm it fell over in the first bend. */
  middle: 0.088,
  /** Each spring in newtons for a meter, its damper, and how far it can be pressed before the arm meets the chassis. */
  spring: 460, damper: 25, travel: 0.05, stop: 6000,
  /** How hard the motor pushes, its fastest speed, and how hard it holds back when nobody gives gas, as a share of its push. */
  push: 40, top: 11, drag: 0.07,
  /** How much each wheel with its part of the gears resists being spun up. Because of it, gas lifts the nose in the air and the brake lowers it, as people do on purpose with real ones. */
  spin: 0.0011,
  /** The widest the front wheels turn, in radians, how fast the servo turns them, and how hard a bend may get at speed, in m/s². It is a little more than the tires hold, so it can slide. */
  steer: 0.5, servo: 7, bend: 13,
} as const;
const G = 9.81;
/** How far each spring is pressed while it stands, and where the middle of a wheel is then, from the middle of the weight. */
export const SUNK = (BUILD.weight * G) / 4 / BUILD.spring, LOW = BUILD.wheel - BUILD.middle;
/** How well tires hold, as a share of the load, how much of that is left once they slide, and how much the ground slows them. */
const HARD = { grip: 1.04, slide: 0.86, roll: 0.02 }, LOOSE = { grip: 0.72, slide: 0.88, roll: 0.075 }, /** The front tires hold a bit better, so the tail comes around first. */ NOSE = 1.07;
/** Steps in a second. With fewer, a stiff spring starts to jump by itself. */
const RATE = 240;
/** Where the body touches the ground by itself, from the middle of its weight: under the bumpers, the outsides of the tires for when it lies on its side, and the roof. */
const SKIN: [number, number, number][] = [[-0.09, -0.045, 0.25], [0.09, -0.045, 0.25], [-0.09, -0.045, -0.25], [0.09, -0.045, -0.25], [-0.205, 0.01, 0.17], [0.205, 0.01, 0.17], [-0.205, 0.01, -0.17], [0.205, 0.01, -0.17], [-0.07, 0.125, 0.03], [0.07, 0.125, 0.03], [-0.1, 0.135, -0.22], [0.1, 0.135, -0.22]];
/** The arm of each wheel starts so far over the middle of the weight. */
const HUNG = 0.05;
/** How far over the ground a bend pulls at the body, in meters. */
const PULLS = 0.022;

export type Wheel = { /** On the left is +1, because the car looks along +z. */ side: 1 | -1; front: boolean; /** Where its arm is, from the middle of the weight. */ x: number; z: number; /** How far its spring is pressed, in meters, and how hard, in newtons. */ pressed: number; load: number; /** How fast it turns, in radians a second, and how far it has turned. */ speed: number; turned: number; /** How fast it slides over the ground, in meters a second, and whether that ground is hard. */ slides: number; hard: boolean };
const { abs, atan, hypot, max, min } = Math, clamp = (v: number, low: number, high: number) => max(low, min(high, v));

export function physicsOf(ground: Ground) {
  const { weight: m, wheel: r } = BUILD, inertia = new Vector3(0.021, 0.029, 0.012).multiplyScalar(m), long = HUNG + BUILD.middle + SUNK;
  const at = new Vector3(), speed = new Vector3(), spin = new Vector3(), turn = new Quaternion(), up = new Vector3(0, 1, 0), ahead = new Vector3(0, 0, 1), across = new Vector3(1, 0, 0);
  const wheels: Wheel[] = [true, false].flatMap((front) => ([1, -1] as const).map((side) => ({ side, front, x: (side * BUILD.track) / 2, z: (front ? BUILD.base : -BUILD.base) / 2, pressed: 0, load: 0, speed: 0, turned: 0, slides: 0, hard: true })));
  const force = new Vector3(), torque = new Vector3(), arm = new Vector3(), spot = new Vector3(), moves = new Vector3(), out = new Vector3(), way = new Vector3(), aside = new Vector3(), one = new Vector3(), back = new Quaternion(), by = new Quaternion();
  let steered = 0;
  /** How many wheels touch the ground. */
  const touching = () => wheels.reduce((n, w) => n + Number(w.pressed > 0), 0);
  const axes = () => { up.set(0, 1, 0).applyQuaternion(turn); ahead.set(0, 0, 1).applyQuaternion(turn); across.set(1, 0, 0).applyQuaternion(turn); };
  /** How fast a spot of the body moves, given from the middle of its weight. */
  const movesAt = (from: Vector3) => moves.crossVectors(spin, from).add(speed);
  const press = (from: Vector3, which: Vector3, hard: number) => { force.addScaledVector(which, hard); torque.addScaledVector(one.crossVectors(from, which), hard); };
  /** The way straight out of the ground. */
  const outOf = ({ east, south }: Under) => out.set(-east, 1, -south).normalize();

  const roll = (w: Wheel, h: number, gas: number, held: boolean, carried: number) => {
    arm.set(w.x, HUNG, w.z).applyQuaternion(turn);
    // Down along the arm to the ground, twice, which is exact enough on slopes. Lying on its side or its roof, no wheel stands on anything.
    let far = long, under: Under | null = null;
    if (up.y > 0.2) for (let i = 0; i < 2; i++) {
      spot.copy(arm).addScaledVector(up, -far).add(at);
      under = ground.under(spot.x, spot.y, spot.z);
      far = clamp(far + (spot.y - under.high) / max(0.3, up.y - under.east * up.x - under.south * up.z), 0, long);
    }
    const had = w.load;
    w.pressed = long - far; w.load = w.slides = 0;
    // The motor pulls until a wheel turns as fast as the gas asks, and holds it back when it turns faster.
    const pace = w.speed * r, asks = gas * BUILD.top, lack = asks - pace, holds = !gas ? BUILD.drag : asks * pace < 0 || abs(pace) < 0.3 || abs(asks) > abs(pace) ? 1 : 0.25;
    // The axles are locked to each other, so whichever wheel carries more also gets more of the push.
    const share = carried > 0 ? 0.1 + (0.6 * had) / carried : 0.25, pull = clamp(lack / (BUILD.top * 0.3), -holds, holds) * BUILD.push * r * share;
    w.speed += (pull * h) / BUILD.spin;
    if (held) w.speed = 0;
    // Whatever turns a wheel turns the body the other way.
    torque.addScaledVector(across, -pull);
    if (under && w.pressed > 0) {
      w.hard = ground.hard(spot.x, spot.y, spot.z);
      outOf(under);
      arm.addScaledVector(up, -far);
      movesAt(arm);
      const load = (w.load = max(0, BUILD.spring * w.pressed + BUILD.stop * max(0, w.pressed - BUILD.travel - SUNK) - BUILD.damper * clamp(moves.dot(out), -3, 2)) * max(0, up.dot(out)));
      const lean = w.front ? steered : 0;
      way.copy(ahead).multiplyScalar(Math.cos(lean)).addScaledVector(across, Math.sin(lean));
      way.addScaledVector(out, -way.dot(out)).normalize();
      aside.crossVectors(out, way);
      const { grip, slide, roll: slows } = w.hard ? HARD : LOOSE, slip = w.speed * r - moves.dot(way), drift = moves.dot(aside);
      // As much as makes the tire roll without sliding by the end of this step, and no more than it can hold.
      let along = slip / (h * ((r * r) / BUILD.spin + 4 / m)), side = (-drift * m * 0.12) / h;
      const all = hypot(along, side), most = grip * load * (w.front ? NOSE : 1);
      if (all > most) { const k = (most * slide) / all; along *= k; side *= k; w.slides = hypot(slip, drift); }
      w.speed -= (along * r * h) / BUILD.spin;
      w.speed -= clamp(w.speed, (-slows * load * r * h) / BUILD.spin, (slows * load * r * h) / BUILD.spin);
      press(arm, out, load);
      // The push ahead comes in at the axle. What a bend asks for comes in a bit over the ground, as the arms of real ones do it, so it leans and doesn't fall over right away.
      press(arm.addScaledVector(out, PULLS), aside, side);
      press(arm.addScaledVector(out, r - PULLS), way, along);
    }
    w.turned = (w.turned + w.speed * h) % (Math.PI * 2);
  };
  const scrape = (h: number) => {
    for (const s of SKIN) {
      arm.set(...s).applyQuaternion(turn);
      const under = ground.under(at.x + arm.x, at.y + arm.y, at.z + arm.z), deep = under.high - at.y - arm.y;
      if (deep <= 0) continue;
      movesAt(arm); outOf(under);
      const off = moves.dot(out), hard = clamp(4200 * deep * out.y - 42 * off, 0, 900);
      press(arm, out, hard);
      way.copy(moves).addScaledVector(out, -off);
      const slides = way.length();
      if (slides > 1e-4) press(arm, way.divideScalar(slides), -min(0.45 * hard, (slides * m * 0.1) / h));
    }
  };
  const tick = (h: number, gas: number, steer: number, held: boolean) => {
    const fast = speed.dot(ahead), most = min(BUILD.steer, atan((BUILD.base * BUILD.bend) / max(0.5, fast * fast)));
    steered += clamp(steer * most - steered, -BUILD.servo * h, BUILD.servo * h);
    force.set(0, -G * m, 0).addScaledVector(speed, -0.03 * speed.length()); torque.set(0, 0, 0);
    const carried = wheels.reduce((n, w) => n + w.load, 0);
    for (const w of wheels) roll(w, h, gas, held, carried);
    scrape(h);
    speed.addScaledVector(force, h / m);
    // Locked tires alone would still creep down a slope, by a little in every step.
    if (held && touching() > 2) speed.x = speed.z = 0;
    at.addScaledVector(speed, h);
    // Turning is worked out as the body sees it, because it resists differently around each of its axes.
    back.copy(turn).invert(); torque.applyQuaternion(back); spin.applyQuaternion(back);
    one.copy(spin).multiply(inertia); torque.sub(arm.crossVectors(spin, one)).divide(inertia);
    spin.addScaledVector(torque, h).multiplyScalar(1 - 0.35 * h).applyQuaternion(turn);
    const fastest = spin.length();
    if (fastest > 1e-6) turn.premultiply(by.setFromAxisAngle(one.copy(spin).divideScalar(fastest), fastest * h)).normalize();
    axes();
  };
  return {
    at, speed, turn, wheels, up, ahead,
    /** How many wheels touch the ground, and how far the front ones are turned. To the left is above 0. */
    get touching() { return touching(); }, get steered() { return steered; },
    /** How fast it goes the way it looks, in meters a second. */
    pace: () => speed.dot(ahead),
    /** Puts it on its wheels at a spot. `facing` is the way it looks: 0 is south, and it grows toward the east. */
    put(x: number, y: number, z: number, facing: number) {
      const under = ground.under(x, y, z);
      by.setFromUnitVectors(one.set(0, 1, 0), outOf(under));
      turn.setFromAxisAngle(one, facing).premultiply(by);
      at.set(x, under.high, z).addScaledVector(out, BUILD.middle + 0.02);
      speed.set(0, 0, 0); spin.set(0, 0, 0); steered = 0;
      for (const w of wheels) w.speed = w.pressed = w.load = w.slides = 0;
      axes();
    },
    /** Moves it on. `gas` goes from -1, which brakes and then drives back, to 1, and `steer` from -1 for left to 1. While it is `held`, its wheels are locked. */
    step(dt: number, gas: number, steer: number, held = false) { const n = max(1, Math.ceil(dt * RATE - 1e-6)); for (let i = 0; i < n; i++) tick(dt / n, clamp(gas, -1, 1), clamp(-steer, -1, 1), held); },
    /** Something solid is `by` meters in the way at a spot of the body, given from the middle of its weight, and pushes it back along `nx` and `nz`. It bounces off a little, and turns when it was hit at a corner. */
    knock(dx: number, dz: number, nx: number, nz: number, by: number) {
      at.x += nx * by; at.z += nz * by;
      arm.set(dx, 0, dz); out.set(nx, 0, nz);
      const off = movesAt(arm).dot(out);
      if (off >= 0) return;
      const lever = dz * nx - dx * nz, hard = (-1.3 * off) / (1 / m + (lever * lever) / inertia.y);
      speed.addScaledVector(out, hard / m); spin.y += (lever * hard) / inertia.y;
    },
    /** Whether it lies on its side or its roof and has come to rest. */
    lies: () => up.y < 0.35 && speed.lengthSq() < 0.05 && touching() < 3,
    /** False once a number is broken, so nobody has to look at a car that isn't there. */
    sound: () => [at, speed, spin].every((v) => Number.isFinite(v.x + v.y + v.z)) && Number.isFinite(turn.w),
  };
}
