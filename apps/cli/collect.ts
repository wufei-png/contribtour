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
import { project } from "../../packages/player/index.ts";
const cfg: Config = JSON.parse(readFileSync("content/config.json", "utf8"));
const repository = process.env.GITHUB_REPOSITORY;
const user =
  process.env.ATLAS_USER ||
  (cfg.user === "auto"
    ? repository && repository.toLowerCase() !== "wufei-png/contribtour"
      ? repository.split("/")[0]
      : "demo"
    : cfg.user);
const sample = user === "demo";
const result = sample ? demo() : collect(user);
const items = publish(result.items, cfg);
const tours: Tour[] = JSON.parse(readFileSync("content/tours.json", "utf8"));
const data = {
  demo: sample,
  user: result.user,
  network: cfg.network === true,
  ask: cfg.ask,
  partial:
    cfg.withdraw.length || cfg.repos ? ["Filtered coverage"] : result.partial,
  items,
  tours: [
    ...(sample
      ? demo().tours.filter((t) => items.some((i) => i.id === t.id))
      : []),
    ...tours
      .filter((t) => t.steps.every((s) => items.some((i) => i.id === s.ref)))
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
const db = new DatabaseSync(".atlas/index.sqlite");
db.exec(
  "BEGIN; DROP TABLE IF EXISTS activity;CREATE TABLE activity(id TEXT PRIMARY KEY, body TEXT);DROP TABLE IF EXISTS search;",
);
const fts = db
  .prepare("select sqlite_compileoption_used('ENABLE_FTS5') as enabled")
  .get()?.enabled;
if (fts)
  db.exec("CREATE VIRTUAL TABLE search USING fts5(id UNINDEXED,title,repo)");
for (const x of items) {
  db.prepare("INSERT INTO activity VALUES(?,?)").run(x.id, JSON.stringify(x));
  if (fts)
    db.prepare("INSERT INTO search VALUES(?,?,?)").run(x.id, x.title, x.repo);
}
db.exec("COMMIT");
db.close();
const dest = process.env.ATLAS_OUTPUT || "apps/site/public/data.json";
writeFileSync(
  dest + ".tmp",
  JSON.stringify({ ...data, version, at: new Date().toISOString() }),
);
renameSync(dest + ".tmp", dest);
console.log(
  "Snapshot",
  version.slice(0, 10),
  "repos, PRs, merged, issues, reviews, confirmed community closures",
  stats(items),
  "coverage notes",
  data.partial.length,
);
