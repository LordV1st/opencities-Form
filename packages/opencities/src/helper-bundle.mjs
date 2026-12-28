import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Lets esbuild bundle the viewer's helper, the worker that engine/open-workshop.ts starts. Other bundlers follow `new URL` by themselves. The helper becomes one file, in the folder of `assetNames`. */
export const helperBundle = {
  name: "helper",
  setup({ onLoad, onResolve, initialOptions: { minify, target, banner }, esbuild }) {
    onLoad({ filter: /[\\/]engine[\\/]open-workshop\.ts$/ }, () => ({ contents: 'import file from "workshop:file";\nexport const openWorkshop = () => new Worker(new URL(file, import.meta.url));' }));
    onResolve({ filter: /^workshop:file$/ }, ({ importer }) => ({ path: join(dirname(importer), "workshop.js"), namespace: "workshop" }));
    onLoad({ filter: /./, namespace: "workshop" }, async ({ path }) => {
      // The helper only makes shapes, so it goes without the half of three.js that draws.
      const three = join(dirname(fileURLToPath(import.meta.resolve("three"))), "three.core.js");
      const { outputFiles: [file] } = await esbuild.build({ entryPoints: [path.replace(/\.js$/, ".ts")], bundle: true, format: "iife", minify, target, banner, write: false, logLevel: "warning", alias: { three } });
      return { contents: file.contents, loader: "file" };
    });
  },
};
