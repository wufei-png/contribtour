import { addReleases } from "./releases.ts";
import { reconcile } from "./index-store.ts";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { collect } from "./github.ts";
import { demo } from "./demo.ts";
import {
  publish,
  stats,
  type Tour,
  type Config,
} from "../../packages/core/index.ts";
import { available, project } from "../../packages/player/index.ts";
const cfg: Config = JSON.parse(readFileSync("content/config.json", "utf8"));
if (cfg.ask) {
  const endpoint = new URL(cfg.ask);
  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  )
    throw Error("Use an HTTPS Ask URL without credentials, query or fragment");
}
const repository = process.env.GITHUB_REPOSITORY;
const user =
  process.env.ATLAS_USER ||
  (cfg.user === "auto"
    ? repository && repository.toLowerCase() !== "wufei-png/contribtour"
      ? repository.split("/")[0]
      : "demo"
    : cfg.user);
const sample = user === "demo";
if (!user) throw Error("Missing user");
const result = sample ? demo() : collect(user);
const selected = publish(result.items, cfg);
if (!sample && cfg.releases) addReleases(selected, cfg.releases, result.partial);
const items = publish(selected, cfg);
const tours: Tour[] = JSON.parse(readFileSync("content/tours.json", "utf8"));
const data = {
  demo: sample,
  user: result.user,
  network: cfg.network === true,
  ask: cfg.ask,
  partial:
    cfg.withdraw.length || cfg.repos
      ? [
          "Filtered coverage",
          ...result.partial.filter((n) =>
            items.some((i) => n.startsWith(i.repo + "#" + i.number + " ")),
          ),
        ]
      : result.partial,
  items,
  tours: [
    ...(sample
      ? demo().tours.filter((t) => items.some((i) => i.id === t.id))
      : []),
    ...tours
      .filter((t) => !t.previewOnly)
      .filter((t) =>
        t.steps.every((s) => {
          const it = items.find((i) => i.id === s.ref);
          return !!it && available(s, it);
        }),
      )
      .map((t) => project(t, items)),
  ],
};
const tourIds = data.tours.map((t) => t.id + "@" + t.version);
if (
  new Set(tourIds).size !== tourIds.length ||
  data.tours.some((t) => t.id === "overview")
)
  throw Error("Duplicate or reserved tour version");
data.tours.sort((a, b) => b.version - a.version);
const version = createHash("sha256").update(JSON.stringify(data)).digest("hex");
mkdirSync(".atlas", { recursive: true });
const db = new DatabaseSync(
  ".atlas/" +
    (sample ? "fixture" : "github-" + result.user.toLowerCase()) +
    ".sqlite",
);
const at = new Date().toISOString();
try {
  console.log("Index changes", reconcile(db, items, version, at));
} finally {
  db.close();
}
const dest = process.env.ATLAS_OUTPUT || "apps/site/public/data.json";
writeFileSync(dest + ".tmp", JSON.stringify({ ...data, version, at }));
renameSync(dest + ".tmp", dest);
console.log(
  "Snapshot",
  version.slice(0, 10),
  "repos, PRs, merged, issues, reviews, confirmed community closures",
  stats(items),
  "coverage notes",
  data.partial.length,
);
