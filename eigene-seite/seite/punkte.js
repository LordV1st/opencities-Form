// What makes something special, explained on its 3D model: numbers stand on the parts, and whoever chooses one gets close to it and reads what it is for. It loads only with the window of rundum.js.
import { Vector3 } from "three";
import { make } from "./bau.js";
import { buttons } from "./blatt.js";

const RAD = Math.PI / 180;
/** Numbers closer to each other than this many pixels would cover each other. Then only the first shows, and the others when people come closer. */
const APART = 32;

/** The way from a spot to whoever looks at it. `side` goes around the model in degrees, from its first view to the right, and `up` is how far they look down. */
const wayOf = ([side, up]) => new Vector3().setFromSphericalCoords(1, (90 - up) * RAD, side * RAD);

/** Puts numbers on the model in a window of fenster.js, and what they mean below it. The two arrows go from one to the next, and between the last and the first back to the whole model. A spot is `at` some meters east, up and south in the model, and people see it best `from` a side and a height in degrees. `aim(spot)` goes there, and without a spot back to the whole model. What comes back moves the numbers along with the `camera`, and with a model that moves: `now(spot)` turns a spot into where it is by then. `rest` chooses none. */
export function explain(frame, spots, aim) {
  const list = spots.map(({ at, from }) => ({ at: new Vector3(...at), way: wayOf(from) })), to = new Vector3();
  let chosen = -1;
  const pins = make("div", "", { className: "pins" }), dots = spots.map(({ name }, i) => make("button", i + 1, { title: name, tabIndex: -1, onclick: () => choose(i) }));
  // The two buttons below reach every spot too, and unlike the numbers they stay where they are.
  pins.setAttribute("aria-hidden", "true");
  pins.append(...dots);
  const row = make("div", "", { className: "step" }), title = make("b"), text = make("p"), around = spots.length + 1, next = (by) => () => choose(((chosen + 1 + by + around) % around) - 1);
  const [back, on] = buttons([{ label: "Vorherige Besonderheit", icon: "i-back", press: next(-1) }, { label: "Nächste Besonderheit", icon: "i-next", press: next(1) }]).children;
  for (const part of [title, text]) part.setAttribute("aria-live", "polite");
  row.append(back, title, on);
  const say = () => {
    const spot = spots[chosen];
    title.textContent = spot ? `${chosen + 1}. ${spot.name}` : `${spots.length} Besonderheiten`;
    text.textContent = spot ? spot.text : "Eine Nummer antippen oder mit den Pfeilen blättern. Ziehen dreht das Modell.";
    dots.forEach((dot, i) => dot.setAttribute("aria-pressed", i === chosen));
  };
  const choose = (i) => { chosen = i; say(); aim(spots[i]); };
  say();
  frame.box.append(pins);
  frame.more.append(row, text);
  return {
    place(camera, now = (spot) => spot) {
      const { clientWidth: w, clientHeight: h } = frame.box, taken = [];
      camera.updateMatrixWorld();
      const show = (i) => {
        const { way } = list[i], at = now(list[i].at), front = to.copy(camera.position).sub(at).normalize().dot(way) > 0.12;
        to.copy(at).project(camera);
        const x = ((to.x + 1) / 2) * w, y = ((1 - to.y) / 2) * h, free = front && taken.every(([a, b]) => Math.hypot(a - x, b - y) > APART);
        if (free) taken.push([x, y]);
        dots[i].classList.toggle("off", !free);
        dots[i].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      };
      if (chosen >= 0) show(chosen);
      for (let i = 0; i < dots.length; i++) if (i !== chosen) show(i);
    },
    rest() { if (chosen >= 0) choose(-1); },
  };
}
