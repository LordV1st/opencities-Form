// Riding along in a train, a bus or a car that drives by itself. Each of them says where its seat is, and this file how the ride looks:
// from behind, or through the windshield. Loaded only when someone gets in.
import type { vehicleFrame } from "./vehicle.ts";

/** Where a vehicle is that people ride in. `x`, `y` and `z` are its middle on the street or the rails, for a train that of its first car. `heading` is a compass direction and `slope` how steeply it climbs, both in radians. */
export type Seat = { x: number; y: number; z: number; heading: number; slope: number; /** How many meters its windshield is in front of its middle, and how high above the street the driver's eyes are. */ front: number; eyes: number };
/** What a train, a bus or a car gives whoever gets in: `seat` is where it will be in so many seconds, or null once it has left the map, and `leave` lets it go on without them. */
export type Boarded = { preview?: boolean; seat(ahead?: number): Seat | null; leave(): void };
/** What people can ride in: a train or a bus by its trip, as `rides` lists them, or a car on one of its motorways. */
export type Wish = { train: string | import("./rails.ts").ScheduledTrain; track?: boolean } | { bus: string; departure?: number; track?: boolean } | { car: number };

/** From where people see what they ride in, while they don't look out of its front: how far away, how far down they look, and how far beside its back they are, in radians. A page can come this close to the ground. */
export const BEHIND = { train: { distance: 62, rise: 0.3, beside: 0.42 }, bus: { distance: 27, rise: 0.46, beside: 0.1 }, car: { distance: 17, rise: 0.3, beside: 0.34 } };
/** Someone in the vehicle can look around this far to each side, and up and down. */
const AROUND = 2.6, UP = 0.5;

/** The view through the windshield of what someone rides in. */
export function windshield() {
  let turn = 0, up = 0, y: number | null = null;
  return {
    /** A finger or the mouse that pulls the picture by so many pixels turns the head. */
    look(dx: number, dy: number) { turn = Math.max(-AROUND, Math.min(AROUND, turn - dx * 0.005)); up = Math.max(-UP, Math.min(UP, up + dy * 0.004)); },
    /** The view from a seat, `dt` seconds after the last one. The body of a car swallows the small bumps of the ground. */
    frame({ x, y: now, z, heading, slope, front, eyes }: Seat, dt: number): ReturnType<typeof vehicleFrame> {
      y = y === null || Math.abs(now - y) > 3 ? now : y + (now - y) * Math.min(1, dt * 8);
      const fx = Math.sin(heading), fz = -Math.cos(heading), steep = Math.tan(slope), way = heading + turn, down = slope - 0.05 + up, flat = Math.cos(down) * 12;
      const eye: [number, number, number] = [x + fx * (front + 0.25), y + eyes + steep * front, z + fz * (front + 0.25)];
      return { x, y, z, eye, look: [eye[0] + Math.sin(way) * flat, eye[1] + Math.sin(down) * 12, eye[2] - Math.cos(way) * flat], heading: Math.PI - heading, slope, facing: -way };
    },
  };
}
