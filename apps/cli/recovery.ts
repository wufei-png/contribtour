import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  publish,
  type Config,
  type Snapshot,
} from "../../packages/core/index.ts";

const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export function backup(root: string, output: string) {
  const files = ["content/config.json", "content/tours.json"].map((f) =>
    readFileSync(join(root, f), "utf8"),
  );
  files.forEach((s) => JSON.parse(s));
  const payload = JSON.stringify(files);
  writeFileSync(
    output,
    JSON.stringify({ format: 1, payload, sha256: digest(payload) }),
    { flag: "wx", mode: 0o600 },
  );
}
export function restore(input: string, target: string) {
  const data = JSON.parse(readFileSync(input, "utf8"));
  if (data.format !== 1 || digest(data.payload) !== data.sha256)
    throw Error("Backup checksum mismatch");
  const files = JSON.parse(data.payload);
  if (
    !Array.isArray(files) ||
    files.length !== 2 ||
    !Array.isArray(JSON.parse(files[1]))
  )
    throw Error("Invalid content");
  const config = JSON.parse(files[0]);
  if (typeof config?.user !== "string") throw Error("Invalid config");
  mkdirSync(target);
  // A restored config is for comparison only. Never roll back current visibility rules.
  for (const [i, name] of ["config.review.json", "tours.json"].entries())
    writeFileSync(join(target, name), files[i], { mode: 0o600, flag: "wx" });
}
export function emergency(previous: Snapshot, cfg: Config) {
  const { version, at, ...body } = previous;
  if (digest(JSON.stringify(body)) !== version || !at)
    throw Error("Not an intact public snapshot");
  if (!cfg.withdraw.length) throw Error("Set withdraw first");
  const items = publish(previous.items, cfg);
  if (JSON.stringify(items) === JSON.stringify(previous.items))
    throw Error("No matching withdrawal");
  const next = {
    demo: previous.demo,
    user: previous.user,
    network: false,
    ask: "",
    partial: ["Emergency snapshot: refresh pending"],
    items,
    tours: [],
  };
  return { ...next, version: digest(JSON.stringify(next)), at };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [, , cmd, file, target] = process.argv;
  if (cmd === "backup" && file) backup(".", file);
  else if (cmd === "restore" && file && target) restore(file, target);
  else if (cmd === "withdraw" && file && target)
    writeFileSync(
      target,
      JSON.stringify(
        emergency(
          JSON.parse(readFileSync(file, "utf8")),
          JSON.parse(readFileSync("content/config.json", "utf8")),
        ),
      ),
      { flag: "wx" },
    );
  else
    throw Error(
      "backup FILE | restore FILE NEW_DIR | withdraw TRUSTED_PUBLIC_SNAPSHOT NEW_FILE",
    );
}
