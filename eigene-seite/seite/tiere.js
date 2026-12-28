// What the page says about the animals of tiere.json. It draws nothing, so the tests can read it.
import { make } from "./bau.js";

const link = ({ name, link }) => make("a", name, { href: link, target: "_blank", rel: "noopener" });

/** Where the words about an animal come from, as links. If its shape comes from a scan, whoever made that one stands first, as the license asks. */
export const sourcesOf = ({ scan, sources }) => [...(scan ? ["3D-Scan: ", link(scan), `, ${scan.license}, bearbeitet. `] : []), "Quellen: ", ...Object.values(sources).flatMap((source, i) => [i ? ", " : "", link(source)]), "."];
