/** Starts the page's helper. Bundlers follow `new URL` in here and make a file of its own of the workshop. For esbuild, helper-bundle.mjs does that. */
export const openWorkshop = () => new Worker(new URL("./workshop.ts", import.meta.url), { type: "module" });
