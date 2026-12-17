import { readFileSync, mkdirSync, lstatSync, copyFileSync } from "node:fs";
import type { Snapshot } from "../../packages/core/index.ts";
import { validAudio } from "../../packages/player/media.ts";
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

const snapshot: Snapshot = JSON.parse(
  readFileSync("apps/site/dist/data.json", "utf8"),
);
for (const tour of snapshot.tours) {
  for (const name of [
    ...(tour.mixClips || []).map((c) => c.file),
    ...tour.steps.flatMap((step) => [step.audioZh, step.audioEn, step.music]),
  ]) {
    if (!name) continue;
    if (
      !validAudio(name) ||
      !lstatSync("content/audio").isDirectory() ||
      !lstatSync("content/audio/" + name).isFile()
    )
      throw Error("Missing approved audio");
    mkdirSync("apps/site/dist/audio", { recursive: true });
    copyFileSync("content/audio/" + name, "apps/site/dist/audio/" + name);
  }
}
