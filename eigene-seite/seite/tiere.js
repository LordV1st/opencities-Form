// What the page says about the animals of tiere.json. It draws nothing, so the tests can read it.
import { make } from "./bau.js";

/** Where the words about an animal come from, as links. */
export const sourcesOf = ({ sources }) => ["Quellen: ", ...Object.values(sources).flatMap(({ name, link }, i) => [i ? ", " : "", make("a", name, { href: link, target: "_blank", rel: "noopener" })]), "."];
