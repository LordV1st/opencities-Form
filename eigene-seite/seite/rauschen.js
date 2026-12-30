// What the numbers of the noise map sound like. The browser works the sounds out by itself, so there is nothing to load: a motorway that never stops, and trains that come and go.
// `soundOf` works without the page, so it can be tested.

/** How many numbers make up a second. Nothing in these sounds is so high that it would need more. */
const RATE = 24_000;
/** How long each sound is until it begins again, in seconds. */
export const LONG = { road: 12, rail: 24 };
/** The decibels that sound as loud as `FULL` of what a loudspeaker can do, from 0 to 1. Everything else follows from it as in the open: 20 decibels less are a tenth. */
const REFERENCE = 75, FULL = 0.2;
/** Nothing gets louder than this, so that nobody is startled. */
const MOST = 80;

/** The same numbers every time, from -1 to 1. */
const dice = (n) => () => ((n = (n * 16807) % 2147483647) / 1073741823.5) - 1;
/** Lets through what lies around a pitch, in hertz. The smaller `q`, the more of what is beside it. */
const band = (pitch, q) => {
  const w = (2 * Math.PI * pitch) / RATE, a = Math.sin(w) / (2 * q), c = Math.cos(w);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = (a * (x - x2) + 2 * c * y1 - (1 - a) * y2) / (1 + a); x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
};
/** A slow rise and fall that ends as it began. Each wave is how often it comes in the whole sound, and how strong it is. */
const swell = (share, waves) => waves.reduce((sum, [times, much], k) => sum + much * Math.sin(2 * Math.PI * (times * share + k * 0.37)), 1);
/** From 0 to 1 between two numbers, without an edge. */
const ease = (from, to, x) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };

/** Each kind has two parts: how strong its sounds are at a share of the whole, which changes slowly, and the next number with that. */
const KINDS = {
  // Tires on asphalt, around 900 hertz, over the deep hum of trucks.
  road() {
    const tires = band(900, 0.55), hum = band(110, 0.7), roll = dice(7), low = dice(11);
    return [(share) => [swell(share, [[3, 0.16], [7, 0.12], [13, 0.07]]), 1.5 * swell(share, [[2, 0.3], [5, 0.25]])], ([rolls, hums]) => tires(roll()) * rolls + hum(low()) * hums];
  },
  // A train fades in and out again. Its wheels hiss, and each pair knocks as it passes.
  rail() {
    const hiss = band(1500, 0.7), rumble = band(240, 0.6), one = dice(23), other = dice(29);
    return [(share) => {
      const t = share * LONG.rail, passes = (ease(1, 7, t) * (1 - ease(15, 22, t))) ** 1.6, beat = (t * 2.4) % 1, knock = Math.exp(-beat * 16) + 0.7 * Math.exp(-((beat + 0.78) % 1) * 16);
      return [passes, passes * (1.1 + 1.6 * knock)];
    }, ([hisses, rumbles]) => hiss(one()) * hisses + rumble(other()) * rumbles];
  },
};
/** So many numbers in a row are equally strong, which nobody hears. A phone is done with them in half the time. */
const ALIKE = 32;
/** One of the two sounds, as numbers from about -5 to 5. Over its whole length it is as loud as a 1, so that a train that passes is louder than the mean, as it is in the open. */
export function soundOf(kind) {
  const many = RATE * LONG[kind], [strong, next] = KINDS[kind](), blend = RATE / 2, all = new Float32Array(many + blend);
  for (let i = 0, now; i < all.length; i++) { if (i % ALIKE === 0) now = strong(i / many); all[i] = next(now); }
  // The end fades into what would come after it, which is where the sound begins again.
  for (let i = 0; i < blend; i++) { const k = i / blend; all[i] = all[i] * Math.sqrt(k) + all[many + i] * Math.sqrt(1 - k); }
  const sound = all.slice(0, many), loud = Math.sqrt(sound.reduce((sum, v) => sum + v * v, 0) / many);
  return sound.map((v) => v / loud);
}
/** How strong a loudspeaker has to be for so many decibels, from 0 to 1. Null is silence. */
export const strengthOf = (decibels) => (decibels === null ? 0 : FULL * 10 ** ((Math.min(MOST, decibels) - REFERENCE) / 20));

/** Opens the loudspeaker. It has to be called right after a tap, or the browser stays silent. `set` takes the decibels of each sound and `stop` ends them all. */
export function play() {
  // An iPhone that is set to silent would play nothing.
  if (navigator.audioSession) navigator.audioSession.type = "playback";
  const speaker = new AudioContext(), limit = new DynamicsCompressorNode(speaker, { threshold: -9, ratio: 12 }), away = () => { void (document.hidden ? speaker.suspend() : speaker.resume()); };
  limit.connect(speaker.destination);
  document.addEventListener("visibilitychange", away);
  void speaker.resume();
  /** What plays, by its kind, or null while it is worked out. */
  const sounds = {};
  let wanted = {}, over = false;
  const tune = () => {
    for (const kind of Object.keys(KINDS)) {
      const it = sounds[kind], loud = wanted[kind] ?? null;
      // It takes a phone a moment to work one out, so it does so only for what people hear, and the page goes on first.
      if (it === undefined && loud !== null) { sounds[kind] = null; setTimeout(make, 30, kind); }
      if (!it || it.loud === loud) continue;
      it.loud = loud;
      it.gain.gain.setTargetAtTime(strengthOf(loud), speaker.currentTime, 0.35);
      // On a long way, the air takes the high sounds first.
      if (loud !== null) it.air.frequency.setTargetAtTime(700 * 2 ** ((loud - 45) / 10), speaker.currentTime, 0.35);
    }
  };
  const make = (kind) => {
    if (over) return;
    const numbers = soundOf(kind), buffer = speaker.createBuffer(1, numbers.length, RATE);
    buffer.copyToChannel(numbers, 0);
    const source = new AudioBufferSourceNode(speaker, { loop: true, buffer }), air = new BiquadFilterNode(speaker, { type: "lowpass", frequency: 800 }), gain = new GainNode(speaker, { gain: 0 });
    source.connect(air).connect(gain).connect(limit);
    // The first train is on its way already.
    source.start(0, kind === "rail" ? 4 : 0);
    sounds[kind] = { air, gain };
    tune();
  };
  return {
    set(decibels) { wanted = decibels; tune(); },
    /** Fades out first, because an end without that would click. */
    stop() {
      over = true;
      document.removeEventListener("visibilitychange", away);
      for (const it of Object.values(sounds)) it?.gain.gain.setTargetAtTime(0, speaker.currentTime, 0.08);
      setTimeout(() => void speaker.close(), 500);
    },
  };
}
