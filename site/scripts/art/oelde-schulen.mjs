// The city's schools and kindergartens, one file for each. oelde.mjs draws them with the other buildings.
import * as albertSchweitzer from "./oelde-albert-schweitzer.mjs";
import * as edithStein from "./oelde-edith-stein-schule.mjs";
import * as gesamtschule from "./oelde-gesamtschule.mjs";
import * as bultstrasse from "./oelde-gesamtschule-bultstrasse.mjs";
import * as gymnasium from "./oelde-gymnasium.mjs";
import * as sproesslinge from "./oelde-kita-sproesslinge.mjs";
import * as lambertus from "./oelde-lambertus-schule.mjs";
import * as overbergschule from "./oelde-overbergschule.mjs";
import * as vonKetteler from "./oelde-von-ketteler-schule.mjs";

/** Everything in those files that draws a building. What is written in capitals is a site's grid, which its yard shares. */
export const SCHOOLS = Object.fromEntries([albertSchweitzer, edithStein, gesamtschule, bultstrasse, gymnasium, lambertus, overbergschule, sproesslinge, vonKetteler].flatMap((file) => Object.entries(file)).filter(([, draw]) => typeof draw === "function"));
