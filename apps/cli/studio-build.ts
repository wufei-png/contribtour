import { build } from "vite";
import { resolve } from "node:path";
await build({
  root: "apps/studio",
  base: "./",
  define: { __PORTABLE__: "false" },
});
await build({
  root: "apps/studio",
  base: "./",
  define: { __PORTABLE__: "true" },
  build: { outDir: resolve("apps/site/dist/studio"), emptyOutDir: true },
});
