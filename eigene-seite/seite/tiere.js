// What the page says about the animals of tiere.json. It draws nothing, so the tests can read it.
import { make } from "./bau.js";

const link = ({ name, link }) => make("a", name, { href: link, target: "_blank", rel: "noopener" });

/** How the model of an animal was made and where the words about it come from, folded up so that the animal itself has the room. If its shape comes from a scan, whoever made that one stands first, as the license asks. */
export const aboutModel = ({ note, scan, sources }) => {
  const box = make("details"), list = make("ul");
  for (const source of Object.values(sources)) { const line = make("li"); line.append(link(source)); list.append(line); }
  box.append(make("summary", "Modell und Quellen"), make("p", note));
  if (scan) { const by = make("p", "3D-Scan: "); by.append(link(scan), `, ${scan.license}, bearbeitet.`); box.append(by); }
  box.append(make("p", "Quellen der Texte:"), list);
  return box;
};
